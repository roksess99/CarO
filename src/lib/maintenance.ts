import { timingSafeEqual } from "node:crypto";

/**
 * De onderhoudsschakelaar: `MAINTENANCE_MODE=true` zet de hele winkel dicht.
 *
 * Aanleiding 2026-12-09: de groothandel blokkeerde ons account nadat een
 * scraper duizenden productpagina's opvroeg, en elke pagina vroeg live de
 * groothandels en leverdatum op. Zonder werkend account kan er niet besteld
 * worden, dus de winkel gaat liever dicht dan dat hij fouten toont — en vooral:
 * zolang hij dicht is, gaat er **geen enkel verzoek** meer naar de leverancier.
 *
 * Wat de schakelaar dichtzet:
 * - elke winkelpagina en elke Server Action op die pagina's (`proxy.ts`);
 * - de klok in de server: warmen, prijsmeting en uitnodigingen
 *   (`lib/prices/clock.ts`);
 * - de cron-ingang `/api/jobs/prices`.
 *
 * Wat open blijft, met opzet:
 * - `/api/stripe/webhook`: een betaling die al onderweg was moet nog
 *   afgehandeld kunnen worden;
 * - `/beheer`: de eigenaar moet bij zijn bestellingen kunnen.
 *
 * Een env-wijziging werkt pas na een redeploy of herstart.
 */
export function isMaintenanceMode(): boolean {
  return process.env.MAINTENANCE_MODE?.trim() === "true";
}

/**
 * Het geheim waarmee de eigenaar de winkel tóch kan bekijken. Leeg of korter
 * dan zestien tekens telt als niet ingesteld: een kort geheim is te raden, en
 * dan is "dicht" het veiligste antwoord.
 */
export function maintenanceBypassSecret(): string | null {
  const secret = process.env.MAINTENANCE_BYPASS?.trim() ?? "";
  return secret.length >= 16 ? secret : null;
}

export function secretMatches(given: string | undefined, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
