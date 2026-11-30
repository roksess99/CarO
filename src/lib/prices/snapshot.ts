import {
  type ProductFamily,
  usesVehicleCatalog,
} from "@/lib/catalog/families";
import { loadPartById } from "@/lib/catalog/lookup";
import { getCatalogProvider } from "@/lib/catalog/provider";
import type { Part } from "@/lib/catalog/types";
import { type DiscountRule, rulesToMeasure } from "@/lib/discounts/rules";
import {
  claimJob,
  finishJob,
  prunePrices,
  recordPrices,
  REFERENCE_DAYS,
} from "./history";
import { forgetReferenceCache } from "./references";

/**
 * De dagelijkse prijsmeting.
 *
 * **Wat het kost — GEMETEN op het echte account.** Eén verzoek draagt
 * vijfhonderd prijzen tegelijk, dus de rekening gaat over het aantal
 * categorieën in een actie, niet over het aantal artikelen:
 *
 * | Actie | Artikelen | Verzoeken |
 * |---|---|---|
 * | Eén artikel | 1 | 1 |
 * | Eén categorie (Auto / SUV) | 1.573 | 4, samen ~100 s |
 * | Hele productgroep banden | 30.166 | 61 |
 * | Hele productgroep velgen | 842 | 2 |
 * | Hele productgroep toebehoren | 32.244 | 65 |
 * | Geen actie aan | 0 | 0 |
 *
 * De leverancier staat 100 verzoeken per minuut toe voor de héle winkel; met
 * vier categorieën tegelijk (`CATEGORY_CONCURRENCY`) komt dit op zo'n 24 per
 * minuut en blijft er ruimte voor bezoekers. Dit draait 's nachts.
 *
 * **Opslag.** Een rij is ruim honderd bytes en gaat na veertig dagen weg
 * (`KEEP_DAYS` in history.ts). Een lopende bandenactie is dus 30.166 × 40 ≈
 * 1,2 miljoen rijen, zo'n 120 MB. Alle drie de families tegelijk in de
 * aanbieding zou 2,5 miljoen rijen zijn. Dat is fors meer dan de ~20 MB waar
 * @docs/DECISIONS.md #14 van uitging, en het is de prijs van een van-prijs die
 * op élk artikel van de actie klopt in plaats van op het eerste rijtje.
 *
 * **Ook artikelen van een geplande actie worden gemeten.** Dat is het hele
 * punt: de "van"-prijs mag de laagste prijs van dertig dagen zijn, dus wie een
 * actie een maand vooruit plant heeft straks dertig dagen volle prijs staan en
 * mag het echte verschil tonen. Een actie die vandaag begint heeft niets.
 */

/** Artikelen per verzoek. GEMETEN: 500 stuks in 25,7 s; 1000 duurt 52 s. */
const PAGE_SIZE = 500;

/**
 * Meer pagina's dan dit halen we niet op per **categorie**.
 *
 * Stond op 10 (5.000 artikelen) met de aantekening dat dat ruim boven de
 * grootste categorie lag. Dat klopte niet: GEMETEN 2026-11-30 telt Transporter
 * er 11.485 en "Rad & Reifenzubehör" 7.365, dus daar viel meer dan de helft
 * stil buiten de meting — en een artikel zonder geschiedenis krijgt nooit een
 * van-prijs terwijl de korting er wel op zit.
 */
const MAX_PAGES = 25;

/**
 * Hoeveel categorieën we tegelijk ophalen.
 *
 * GEMETEN 2026-11-30 op drie bandencategorieën met `limit=500`: na elkaar
 * 33,5 s, met z'n drieën tegelijk 15,5 s, en de losse antwoordtijden bleven
 * gelijk (15,1 / 8,9 / 9,5 s tegen 15,5 / 8,8 / 10,6 s). De Products-API heeft
 * er dus geen moeite mee — anders dan de Wearparts-API, die op twee
 * gelijktijdige `limit=300`-vragen een HTTP 500 geeft (@docs/api/WEARPARTS.md).
 *
 * Vier tegelijk is ongeveer 24 verzoeken per minuut; de leverancier staat er
 * 100 toe voor de héle winkel, dus daar blijft ruimte over voor bezoekers.
 */
const CATEGORY_CONCURRENCY = 4;

/**
 * Harde bovengrens op wat één meting ophaalt.
 *
 * Een noodrem, geen streefgetal: alle drie de families samen zijn 63.252
 * artikelen (GEMETEN 2026-11-30), dus hier is ruimte. Hij staat er voor het
 * geval de leverancier een categorie opeens tienvoudig maakt — dan mag de
 * nachtelijke taak niet tot de ochtend doorpompen.
 */
const MAX_PARTS_PER_RUN = 100_000;

/** Acties die binnen dit aantal dagen beginnen tellen al mee */
const PLAN_AHEAD_DAYS = REFERENCE_DAYS + 5;

export const PRICE_JOB = "prices";

export interface SnapshotResult {
  /** Overgeslagen omdat er vandaag al gemeten is */
  skipped: boolean;
  rules: number;
  parts: number;
  requests: number;
  pruned: number;
  errors: string[];
  ms: number;
}

/** Alle artikelen van één categorie, pagina voor pagina. */
async function partsInCategory(
  family: ProductFamily,
  categorySlug: string | undefined,
  count: { requests: number },
): Promise<Part[]> {
  const provider = getCatalogProvider();
  const found: Part[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    count.requests += 1;
    const batch = await provider.getParts({
      family,
      categorySlug,
      limit: PAGE_SIZE,
      page,
    });
    found.push(...batch);
    // Minder dan een volle pagina terug betekent: dit was de laatste
    if (batch.length < PAGE_SIZE) break;
  }
  return found;
}

/** Een handvol taken tegelijk afwerken, in volgorde van binnenkomst. */
async function inBatches<T, R>(
  items: readonly T[],
  size: number,
  run: (item: T) => Promise<R>,
): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(...(await Promise.all(items.slice(i, i + size).map(run))));
  }
  return out;
}

async function partsForRule(
  rule: DiscountRule,
  count: { requests: number },
): Promise<Part[]> {
  if (!rule.family) return [];

  if (rule.scope === "part") {
    count.requests += 1;
    const part = await loadPartById(rule.family, rule.target);
    return part ? [part] : [];
  }

  // De catalogus van onderdelen hangt aan een gekozen auto en is niet in zijn
  // geheel op te vragen. Een actie op één onderdeel kan wél (hierboven).
  if (usesVehicleCatalog(rule.family)) return [];

  if (rule.scope === "category") {
    return partsInCategory(rule.family, rule.target, count);
  }

  // **Een actie op de hele productgroep meet ook de hele productgroep.**
  //
  // Hier stond één aanroep zónder categorie, en `getParts` valt dan terug op
  // de eerste categorie mét aanbod (tyre24-provider.ts). GEMETEN 2026-11-30:
  // een actie van 10% op banden mat daardoor 1.573 van de 30.166 artikelen —
  // vijf procent. De klant zag de korting op álle banden maar de
  // doorgestreepte van-prijs op alleen Auto / SUV, en dat is precies het soort
  // halve prijsaanduiding waar het Besluit prijsaanduiding producten over
  // gaat. Nu gaan alle categorieën van de familie langs.
  //
  // GEMETEN 2026-11-30, wat dat kost aan de bovenkant:
  //
  // | Familie | Categorieën | Artikelen | Verzoeken |
  // |---|---|---|---|
  // | Banden | 6 | 30.166 | 61 |
  // | Velgen | 1 | 842 | 2 |
  // | Toebehoren | 10 | 32.244 | 65 |
  const provider = getCatalogProvider();
  count.requests += 1;
  const categories = await provider.getCategories(rule.family);
  const family = rule.family;
  const perCategory = await inBatches(
    categories,
    CATEGORY_CONCURRENCY,
    (category) => partsInCategory(family, category.slug, count),
  );
  return perCategory.flat();
}

/**
 * Meten en wegschrijven. Draait hooguit één keer per dag: de eerste die de dag
 * claimt mag, de rest krijgt `skipped` terug.
 *
 * `force` slaat die claim over — dat is de knop in het beheerpaneel, voor wie
 * wil zien dat het werkt zonder een dag te wachten.
 */
export async function runPriceSnapshot(
  options: { force?: boolean } = {},
): Promise<SnapshotResult> {
  const begin = Date.now();
  const empty: SnapshotResult = {
    skipped: true,
    rules: 0,
    parts: 0,
    requests: 0,
    pruned: 0,
    errors: [],
    ms: 0,
  };

  if (!options.force && !(await claimJob(PRICE_JOB))) return empty;

  const errors: string[] = [];
  const count = { requests: 0 };
  const prices = new Map<string, number>();

  const horizon = new Date(Date.now() + PLAN_AHEAD_DAYS * 86_400_000);
  const rules = await rulesToMeasure(horizon);

  for (const rule of rules) {
    if (prices.size >= MAX_PARTS_PER_RUN) {
      errors.push(
        `Noodrem: ${MAX_PARTS_PER_RUN} artikelen bereikt, de rest van de acties is overgeslagen`,
      );
      break;
    }
    try {
      for (const part of await partsForRule(rule, count)) {
        // Wat de klant vandaag zou betalen, inclusief een lopende actie: dát
        // is de prijs die de wet als referentie kent.
        prices.set(part.id, part.priceCents);
      }
    } catch (error) {
      // Eén actie die struikelt mag de rest niet meenemen
      errors.push(
        `${rule.scope}:${rule.target} — ${error instanceof Error ? error.message : "onbekende fout"}`,
      );
    }
  }

  const entries = [...prices].map(([partId, priceCents]) => ({
    partId,
    priceCents,
  }));
  await recordPrices(entries);
  const pruned = await prunePrices();
  forgetReferenceCache();

  const result: SnapshotResult = {
    skipped: false,
    rules: rules.length,
    parts: entries.length,
    requests: count.requests,
    pruned,
    errors,
    ms: Date.now() - begin,
  };

  await finishJob(PRICE_JOB, result);
  return result;
}
