import { warmCatalog } from "@/lib/catalog/warm";
import { runReviewInvites } from "@/lib/reviews/job";
import { isMaintenanceMode } from "@/lib/maintenance";
import { runPriceSnapshot } from "./snapshot";

/**
 * De klok achter het terugkerende werk: de prijsmeting, de
 * beoordelingsuitnodigingen en het warmen van de catalogus.
 *
 * Elk uur kijken of de meting van vandaag al gedaan is. Niet één keer per
 * etmaal, want dan bepaalt het toevallige moment van de laatste serverherstart
 * wanneer hij draait — en een dag overslaan kost een maand wachten op de
 * "van"-prijs.
 *
 * Het echte slot zit in de database (`job_runs`), niet hier. Deze klok mag dus
 * gerust in drie processen tegelijk lopen: er claimt er precies één de dag.
 */

/** Elk uur kijken. De meting zelf draait hooguit één keer per dag. */
const TICK_MS = 60 * 60_000;

/** Even wachten na het opstarten: eerst moet de winkel bezoekers kunnen bedienen */
const FIRST_TICK_MS = 5 * 60_000;

/**
 * Het warmen van de catalogus heeft een **eigen, vroegere** tik, en dat is
 * met opzet.
 *
 * De twee taken hierboven zijn boekhouding: ze mogen best een kwartier
 * wachten. Warmen is het tegenovergestelde — het bestaat juist voor de
 * bezoeker die nú binnenkomt, en na een deploy is de cache leeg (zie
 * `lib/catalog/warm.ts`: koud 7,7 s tegen 0,09 s warm). Elke minuut die dit
 * later begint is een minuut waarin iemand zeven seconden naar een leeg
 * productraster kijkt.
 *
 * Niet op nul: de server moet eerst kunnen opstarten en antwoorden, en een
 * rondje langs de catalogus eet van dezelfde limiet van 100 verzoeken per
 * minuut als de bezoekers.
 */
const WARM_FIRST_MS = 45_000;

/**
 * Hoe vaak het warmrondje daarna terugkomt: elke zes uur, niet elk uur.
 *
 * `PARTS_REVALIDATE` is 300 seconden, korter dan de tik, dus élk rondje is
 * echt verkeer bij de leverancier (zo'n twintig aanroepen, ~820 artikelen) —
 * het commentaar in `warm.ts` zei lang "bijna gratis" en dat klopte niet
 * (@docs/DECISIONS.md #45). Snelheid verliest de bezoeker er niet mee: een
 * verlopen ingang wordt direct uitgeserveerd en op de achtergrond ververst
 * (#32, GEMETEN 0,09 s). Het rondje vangt alleen een opgeruimde cache af.
 * Van 24 naar 4 rondjes per dag.
 */
const WARM_REPEAT_MS = 6 * 60 * 60_000;

let started = false;

export function startPriceClock(): void {
  // In productie draait `register()` één keer, maar een hot reload of een
  // tweede import mag geen tweede timer opleveren.
  if (started) return;
  started = true;

  /**
   * Ná elkaar, niet tegelijk: allebei praten ze met dezelfde database, en de
   * uitnodigingen met dezelfde mailbox als de bevestigingsmails. Er is geen
   * haast — dit draait elk uur en doet hooguit één keer per dag iets.
   *
   * Elke taak vangt zijn eigen fout op. De winkel moet blijven verkopen, ook
   * als de leverancier, de database of de mailserver even wegvalt, en een
   * mislukte prijsmeting mag de uitnodigingen niet meenemen.
   */
  const tick = () => {
    // In onderhoud geen enkel verzoek naar de leverancier (lib/maintenance.ts).
    // Per tik gekeken, niet bij het starten: zo pakt de klok het weer op
    // zodra de schakelaar uit staat en de server herstart is.
    if (isMaintenanceMode()) return;
    void (async () => {
      try {
        const result = await runReviewInvites();
        if (!result.skipped && result.invited > 0) {
          console.log(
            `Beoordelingen: ${result.invited} uitnodigingen verstuurd`,
          );
        }
        for (const error of result.errors) {
          console.error("Beoordelingen:", error);
        }
      } catch (error) {
        console.error(
          "Beoordelingsuitnodigingen mislukt:",
          error instanceof Error ? error.message : "onbekende fout",
        );
      }

      try {
        const result = await runPriceSnapshot();
        if (!result.skipped) {
          console.log(
            `Prijsmeting: ${result.parts} artikelen uit ${result.rules} acties, ${result.requests} verzoeken, ${Math.round(result.ms / 1000)} s`,
          );
        }
        for (const error of result.errors) console.error("Prijsmeting:", error);
      } catch (error) {
        console.error(
          "Prijsmeting mislukt:",
          error instanceof Error ? error.message : "onbekende fout",
        );
      }
    })();
  };

  /**
   * Het warmrondje. Eigen tik, eigen vangnet: dit mag de prijsmeting niet
   * ophouden en andersom. Het meldt zich alleen als er iets te melden is —
   * na de eerste keer staat alles in de cache en is dit een stille nulronde.
   */
  const warm = () => {
    if (isMaintenanceMode()) return;
    void (async () => {
      try {
        const result = await warmCatalog();
        if (!result.skipped) {
          console.log(
            `Catalogus warm: ${result.categories} categorieën, ${result.calls} aanroepen, ${Math.round(result.ms / 1000)} s`,
          );
        }
        for (const error of result.errors) console.error("Warmen:", error);
      } catch (error) {
        console.error(
          "Catalogus warmen mislukt:",
          error instanceof Error ? error.message : "onbekende fout",
        );
      }
    })();
  };

  const firstWarm = setTimeout(() => {
    warm();
    const repeatWarm = setInterval(warm, WARM_REPEAT_MS);
    repeatWarm.unref?.();
  }, WARM_FIRST_MS);
  firstWarm.unref?.();

  const first = setTimeout(() => {
    tick();
    const repeat = setInterval(tick, TICK_MS);
    // Houdt het proces niet wakker als Node verder niets te doen heeft
    repeat.unref?.();
  }, FIRST_TICK_MS);
  first.unref?.();
}
