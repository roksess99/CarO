import { execute, queryOne } from "@/lib/db/client";

/**
 * Het dagbudget voor leveranciersaanroepen die geld kosten.
 *
 * ---------------------------------------------------------------------------
 * WAAROM DIT BESTAAT — GEMETEN 2026-12-09
 * ---------------------------------------------------------------------------
 *
 * Alzura rekent per verzoek af op precies één adres: `distributors` (Products
 * v1.3) en `distributorList` (Wearparts v1.6), **één cent per aanroep**. Alle
 * andere aanroepen zijn gratis. Uit hun eigen logboek over 7 t/m 9 december:
 *
 * | | |
 * |---|---|
 * | `/nl/nl/…/products/distributors` | 1.313 |
 * | `/de/de/…/products/distributors` | 324 (toebehoren draait op het DE-platform) |
 * | `/nl/nl/…/wearparts/distributorList` | 47 |
 * | **samen** | **1.684 = € 16,84** |
 *
 * Alle 1.684 kwamen van ons eigen serveradres, en er is maar één plek in de
 * code die dat adres aanroept: `expectedDelivery()` in `delivery.ts`. Eén
 * productpagina bekijken was één cent, en een bot die 's nachts de catalogus
 * afloopt betaalde dus niets en kostte alles.
 *
 * ---------------------------------------------------------------------------
 * WAAROM IN DE DATABASE EN NIET IN HET GEHEUGEN
 * ---------------------------------------------------------------------------
 *
 * De snelheidsrem in de poort (`lib/edge/guard.ts`) telt in het geheugen en
 * begint bij elke herstart opnieuw. Dat is goed genoeg voor een drempel,
 * maar niet voor een rekening: juist een aanval die de server laat
 * omvallen zou de teller dan telkens wissen. Deze teller staat in
 * `stats_daily`, dus hij overleeft een herstart én hij is zichtbaar op het
 * dashboard van de eigenaar — twee dagen onopgemerkt doorlopen kan niet
 * nog eens (@docs/DECISIONS.md #47).
 *
 * **Het schrijven kost niets extra's dat telt.** Er gaat één `INSERT … ON
 * DUPLICATE KEY UPDATE` naar de database per betaalde aanroep, en dat zijn er
 * per definitie hoogstens `DAGBUDGET` per dag.
 */

/**
 * Hoeveel betaalde aanroepen er op een dag uit mogen.
 *
 * 400 is € 4,00 per dag en ruim boven wat deze winkel aan echte klanten
 * heeft: in de meting hierboven kwamen de normale uren niet boven de 30 per
 * uur uit, en die kwamen grotendeels van dezelfde bot. Zit de winkel hier
 * ooit tegenaan met echte klanten, dan is dat goed nieuws en mag dit getal
 * omhoog — maar bewust, en niet omdat het vanzelf gebeurde.
 */
export const DAGBUDGET = 400;

/** De naam waaronder dit in `stats_daily` staat. Zie `stats/types.ts`. */
const METRIC = "supplier_paid";

/**
 * Wat we denken dat er vandaag al verbruikt is.
 *
 * In het geheugen, zodat niet élke aanroep eerst een `SELECT` kost. De
 * waarde wordt bij de eerste aanroep van de dag uit de database gehaald —
 * dáárom overleeft de teller een herstart — en daarna hier opgehoogd.
 */
let dag = "";
let verbruikt = 0;
let geladen = false;

function isoDag(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Mag er nog een betaalde aanroep uit, en zo ja: tel hem meteen mee.
 *
 * **Eerst aftekenen, dan bellen.** Andersom zou een aanroep die vastloopt
 * ongeteld blijven terwijl hij bij de leverancier wél in de boeken staat; de
 * teller moet de rekening volgen, niet het succes.
 *
 * Valt de database weg, dan telt alleen het geheugen. Dat is bewust: de
 * winkel laten vallen omdat de teller niet schrijft zou het middel erger
 * maken dan de kwaal — maar de grens blijft dan wel gelden.
 */
export async function claimSupplierCall(): Promise<boolean> {
  const vandaag = isoDag();
  if (vandaag !== dag) {
    dag = vandaag;
    verbruikt = 0;
    geladen = false;
  }

  if (!geladen) {
    // Eén keer per dag (en één keer na een herstart) nakijken wat er al staat.
    // De vlag gaat ook omhoog als het lezen mislukt: anders probeert elke
    // aanroep het opnieuw terwijl de database eruit ligt.
    geladen = true;
    try {
      const rij = await queryOne<{ total: number }>(
        `SELECT total FROM stats_daily
          WHERE stat_date = ? AND metric = ? AND label = ''`,
        [vandaag, METRIC],
      );
      if (rij) verbruikt = Number(rij.total) || 0;
    } catch (error) {
      console.error("Leveranciersbudget kon niet gelezen worden", error);
    }
  }

  if (verbruikt >= DAGBUDGET) return false;
  verbruikt += 1;

  try {
    await execute(
      `INSERT INTO stats_daily (stat_date, metric, label, total)
       VALUES (?, ?, '', 1)
       ON DUPLICATE KEY UPDATE total = total + 1`,
      [vandaag, METRIC],
    );
  } catch (error) {
    console.error("Leveranciersbudget kon niet bijgewerkt worden", error);
  }
  return true;
}

/**
 * Wat het dashboard laat zien.
 *
 * Leest de database en niet het geheugen: de teller in dit proces staat op
 * nul tot de eerste betaalde aanroep van vandaag, en dan zou het dashboard
 * een nul tonen terwijl er wel degelijk verbruikt is. Valt de database weg,
 * dan is het antwoord `null` en toont het paneel er niets over — een
 * verzonnen nul is hier erger dan een leeg vak.
 */
export async function supplierBudgetToday(): Promise<{
  used: number;
  max: number;
} | null> {
  try {
    const rij = await queryOne<{ total: number }>(
      `SELECT total FROM stats_daily
        WHERE stat_date = ? AND metric = ? AND label = ''`,
      [isoDag(), METRIC],
    );
    return { used: rij ? Number(rij.total) || 0 : 0, max: DAGBUDGET };
  } catch {
    return null;
  }
}
