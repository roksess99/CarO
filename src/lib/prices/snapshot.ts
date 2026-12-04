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
  markJobProgress,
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
 * zes categorieën tegelijk (`CATEGORY_CONCURRENCY`) komt dit op zo'n 36 per
 * minuut en blijft er ruimte voor bezoekers. Dit draait 's nachts.
 *
 * **Let op: een verzoek is niet hetzelfde als een rekening.** Die tabel staat
 * er omdat de leverancier 100 verzoeken per minuut toestaat, en hij maakt een
 * ronde over de hele productgroep goedkoop láten lijken: 62 verzoeken is
 * niets. Het getal dat de leverancier 2026-12-04 in rekening bracht gaat over
 * de **artikelen** erachter, en dat zijn er 30.166 per nacht zolang de actie
 * loopt — bij een geplande actie vanaf 35 dagen vóór de startdatum
 * (`PLAN_AHEAD_DAYS`) tot en met de einddatum. Reken dus altijd de kolom
 * artikelen × het aantal nachten, niet de kolom verzoeken.
 *
 * **Elke pagina wordt meteen weggeschreven** (`writePage`). Dat was niet zo,
 * en dat heeft vier nachten gratis catalogus gekost — zie `markJobProgress`
 * in history.ts.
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
 * Zes tegelijk is ongeveer 30 verzoeken per minuut; de leverancier staat er
 * 100 toe voor de héle winkel, dus daar blijft ruimte over voor bezoekers.
 *
 * **Waarom zes en niet vier.** De pagina's bínnen een categorie gaan nog wél
 * een voor een, dus een ronde duurt zo lang als de dikste categorie: Transporter
 * telt 11.485 artikelen en dus 23 pagina's. Met vier tegelijk vallen de zes
 * bandencategorieën in twee golven en tellen de twee dikste bij elkaar op —
 * GEMETEN 2026-11-30: 631 seconden. Met zes passen ze in één golf en bepaalt
 * alleen Transporter de duur.
 */
const CATEGORY_CONCURRENCY = 6;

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
export const PLAN_AHEAD_DAYS = REFERENCE_DAYS + 5;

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

/**
 * Alle artikelen van één categorie, pagina voor pagina.
 *
 * **Stoppen bij een lege pagina, niet bij een halfvolle.** Hier stond
 * `if (batch.length < PAGE_SIZE) break` met als uitleg "minder dan een volle
 * pagina betekent: dit was de laatste". Dat klopt voor de leverancier maar
 * niet voor ons: `getParts` geeft `Part[]` terug ná de assortimentszeef en
 * na `sellableOffer`, dus een volle pagina van vijfhonderd artikelen komt er
 * als vierhonderd uit zodra er honderd afvallen — en dan stopte de lus
 * middenin de categorie.
 *
 * GEMETEN 2026-11-30 op de eerste volledige ronde over banden: 45 verzoeken
 * en 20.684 artikelen, terwijl de zes categorieën samen 30.166 artikelen in
 * 63 pagina's tellen. Een derde van het aanbod viel stil buiten de meting,
 * zonder fout en zonder melding.
 *
 * De prijs is één extra verzoek per categorie: de lege pagina waarop hij nu
 * stopt. Dat is zes verzoeken op een ronde van ruim zestig.
 */
async function partsInCategory(
  family: ProductFamily,
  categorySlug: string | undefined,
  state: RunState,
): Promise<void> {
  const provider = getCatalogProvider();
  for (let page = 0; page < MAX_PAGES; page += 1) {
    if (state.seen.size >= MAX_PARTS_PER_RUN) break;
    state.requests += 1;
    const batch = await provider.getParts({
      family,
      categorySlug,
      limit: PAGE_SIZE,
      page,
    });
    if (batch.length === 0) break;
    await writePage(batch, state);
  }
  state.categories += 1;
  await state.report();
}

/**
 * De staat van één ronde. Bewust een meegegeven object en geen modulevariabele:
 * de knop in het paneel kan naast de klok draaien.
 */
interface RunState {
  /** Verzoeken bij de leverancier — het getal waar de rekening over gaat */
  requests: number;
  /** Afgeronde categorieën, voor de tussenstand */
  categories: number;
  /**
   * Artikel-id's die deze ronde al zijn weggeschreven.
   *
   * Hier stond een `Map<string, number>` met álle prijzen erin, die pas aan
   * het eind werd weggeschreven. Dat kostte bij een bandenactie 30.166
   * `Part`-objecten in het geheugen — met specs, foto-URL's en de
   * aanbiedingen eraan — en dat is de reden dat hier nu alleen de id's staan:
   * zo'n set is een paar megabyte in plaats van honderden.
   *
   * Hij blijft wél nodig, om twee dingen. Het getal `parts` in het antwoord
   * moet unieke artikelen tellen en geen weggeschreven rijen, want twee acties
   * kunnen elkaar overlappen. En zonder deze set zou zo'n overlap hetzelfde
   * artikel twee keer wegschrijven — de upsert vangt dat op, maar het is
   * databasewerk voor niets.
   */
  seen: Set<string>;
  /** Tussenstand naar `job_runs`; stil als deze ronde de dag niet claimde */
  report: () => Promise<void>;
}

function createState(claimed: boolean): RunState {
  const state: RunState = {
    requests: 0,
    categories: 0,
    seen: new Set<string>(),
    report: async () => {
      if (!claimed) return;
      try {
        await markJobProgress(PRICE_JOB, {
          running: true,
          parts: state.seen.size,
          requests: state.requests,
          categories: state.categories,
        });
      } catch {
        // Een tussenstand is een hulpmiddel, geen resultaat. Valt de database
        // even weg, dan gaat de meting door — hij heeft zijn prijzen al.
      }
    },
  };
  return state;
}

/**
 * Eén pagina meteen wegschrijven.
 *
 * **Dit is het verschil tussen een afgebroken ronde en een verloren ronde.**
 * `recordPrices` stond aan het eind van `runPriceSnapshot`, ná alle acties. Een
 * ronde die halverwege sneuvelde had dan wel de hele catalogus bij de
 * leverancier opgehaald en schreef nul regels weg: op 1 t/m 4 december 2026
 * vier nachten achter elkaar, zie `markJobProgress` in history.ts.
 *
 * Per pagina kan zonder slag om de arm, want `recordPrices` is een upsert
 * (`ON DUPLICATE KEY UPDATE price_cents`) en gebruikt intern dezelfde blokken
 * van 500 als `PAGE_SIZE` hier. Een pagina is dus precies één INSERT, en twee
 * keer dezelfde pagina wegschrijven levert dezelfde rij op.
 */
async function writePage(
  batch: readonly Part[],
  state: RunState,
): Promise<void> {
  const fresh = batch.filter((part) => !state.seen.has(part.id));
  if (fresh.length === 0) return;

  // Wat de klant vandaag zou betalen, inclusief een lopende actie: dát is de
  // prijs die de wet als referentie kent.
  await recordPrices(
    fresh.map((part) => ({ partId: part.id, priceCents: part.priceCents })),
  );
  for (const part of fresh) state.seen.add(part.id);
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
  state: RunState,
): Promise<void> {
  if (!rule.family) return;

  if (rule.scope === "part") {
    state.requests += 1;
    const part = await loadPartById(rule.family, rule.target);
    if (part) await writePage([part], state);
    return;
  }

  // De catalogus van onderdelen hangt aan een gekozen auto en is niet in zijn
  // geheel op te vragen. Een actie op één onderdeel kan wél (hierboven).
  if (usesVehicleCatalog(rule.family)) return;

  if (rule.scope === "category") {
    await partsInCategory(rule.family, rule.target, state);
    return;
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
  state.requests += 1;
  const categories = await provider.getCategories(rule.family);
  const family = rule.family;
  await inBatches(categories, CATEGORY_CONCURRENCY, (category) =>
    partsInCategory(family, category.slug, state),
  );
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

  const claimed = !options.force;
  if (claimed && !(await claimJob(PRICE_JOB))) return empty;

  const errors: string[] = [];
  const state = createState(claimed);

  const horizon = new Date(Date.now() + PLAN_AHEAD_DAYS * 86_400_000);
  const rules = await rulesToMeasure(horizon);

  for (const rule of rules) {
    if (state.seen.size >= MAX_PARTS_PER_RUN) {
      errors.push(
        `Noodrem: ${MAX_PARTS_PER_RUN} artikelen bereikt, de rest van de acties is overgeslagen`,
      );
      break;
    }
    try {
      await partsForRule(rule, state);
    } catch (error) {
      // Eén actie die struikelt mag de rest niet meenemen. De prijzen die hij
      // vóór de fout ophaalde staan er al: elke pagina is meteen
      // weggeschreven, dus een halve actie levert een halve meting op in
      // plaats van niets.
      errors.push(
        `${rule.scope}:${rule.target} — ${error instanceof Error ? error.message : "onbekende fout"}`,
      );
    }
  }

  const pruned = await prunePrices();
  forgetReferenceCache();

  const result: SnapshotResult = {
    skipped: false,
    rules: rules.length,
    parts: state.seen.size,
    requests: state.requests,
    pruned,
    errors,
    ms: Date.now() - begin,
  };

  await finishJob(PRICE_JOB, result);
  return result;
}
