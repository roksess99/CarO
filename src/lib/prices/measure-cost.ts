import type { ProductFamily } from "@/lib/catalog/families";

/**
 * Wat een actie aan meetwerk kost bij de leverancier, vóórdat hij aan staat.
 *
 * **Waarom dit bestaat.** Een actie op een hele productgroep laat de
 * nachtelijke prijsmeting élke nacht die hele groep bij de leverancier
 * ophalen — niet alleen tijdens de actie, maar al vanaf 35 dagen vóór de
 * startdatum (`PLAN_AHEAD_DAYS` in snapshot.ts), want dáár komt de
 * doorgestreepte van-prijs uit. Een geplande bandenactie van twee weken is zo
 * zes weken lang 30.166 artikelen per nacht.
 *
 * Dat stond nergens op het scherm. De eerste keer dat het gebeurde — een
 * geplande winteractie van 1 januari, aangezet op 29 november — bracht de
 * leverancier het op 3 en 4 december in rekening, en toen pas werd de vraag
 * gesteld. Het getal was al die tijd bekend; het stond alleen in een comment
 * in de code en niet in het formulier.
 *
 * **Dit rekent niets in euro's uit.** Wat de leverancier per artikel rekent
 * staat in zijn contract en niet in deze winkel, en een verzonnen tarief is
 * erger dan geen tarief. Wat hier staat is het aantal: artikelen per nacht ×
 * nachten. Daarmee kan de beheerder zijn eigen factuur narekenen.
 *
 * Dit bestand praat met **niets** — geen database, geen provider. Het
 * formulier in het paneel is een clientcomponent, en `snapshot.ts` of
 * `history.ts` importeren zou de MySQL-driver de browserbundel in trekken
 * (@docs/DECISIONS.md #17, twee keer eerder gebeurd).
 */

/**
 * Hoeveel artikelen een hele productgroep telt. GEMETEN 2026-11-30 op het
 * echte account, met de assortimentszeef van de winkel eroverheen.
 *
 * `null` betekent: niet in zijn geheel op te vragen. De catalogus van
 * onderdelen hangt aan een gekozen auto (`/category` zonder `carId` geeft
 * ERR_MISSING_MANDATORY_PARAMETER), dus een actie daarop wordt niet gemeten en
 * kost ook niets — zie `usesVehicleCatalog` in snapshot.ts.
 */
export const MEASURED_PARTS: Readonly<Record<ProductFamily, number | null>> = {
  banden: 30_166,
  velgen: 842,
  toebehoren: 32_244,
  onderdelen: null,
};

export interface MeasureCost {
  /** Artikelen die één nacht opvraagt */
  partsPerNight: number;
  /** Nachten dat deze actie meegemeten wordt */
  nights: number;
  /** De eerste nacht waarin hij meetelt — 35 dagen vóór de start, of vanavond */
  firstNight: Date;
  /** `partsPerNight` × `nights` */
  total: number;
}

const DAY_MS = 86_400_000;

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/** `jjjj-mm-dd` uit een datumveld; `null` als het veld nog leeg of onzin is */
function parseDay(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Het meetwerk van een geplande actie, of `null` als er niets te zeggen valt.
 *
 * Alleen voor scope `family`: bij één categorie, één soort of één artikel
 * hangt het aantal af van welke, en dat is per categorie gemeten van 1.573
 * (Auto / SUV) tot 11.485 (Transporter) — één getal noemen zou daar een
 * verkeerde zekerheid geven.
 */
export function measureCost(input: {
  family: ProductFamily;
  scope: string;
  startsAt: string;
  endsAt: string;
  /** `PLAN_AHEAD_DAYS` uit snapshot.ts, meegegeven door de serverpagina */
  planAheadDays: number;
  today?: Date;
}): MeasureCost | null {
  if (input.scope !== "family") return null;

  const partsPerNight = MEASURED_PARTS[input.family];
  if (!partsPerNight) return null;

  const starts = parseDay(input.startsAt);
  const ends = parseDay(input.endsAt);
  if (!starts || !ends) return null;

  const today = startOfDay(input.today ?? new Date());
  const planned = new Date(starts.getTime() - input.planAheadDays * DAY_MS);

  // Een actie die al begonnen is wordt vanaf vanavond gemeten; een geplande
  // begint 35 dagen vóór zijn startdatum, maar nooit in het verleden.
  const firstNight = planned > today ? planned : today;
  const lastNight = startOfDay(ends);
  if (lastNight < firstNight) return null;

  // Inclusief de eerste én de laatste nacht
  const nights =
    Math.round((lastNight.getTime() - firstNight.getTime()) / DAY_MS) + 1;

  return { partsPerNight, nights, firstNight, total: partsPerNight * nights };
}
