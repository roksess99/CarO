"use server";

import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import {
  expectedDelivery,
  SUPPLIER_DELIVERY_DATES,
} from "@/lib/catalog/delivery";
import { familyFromSlug } from "@/lib/catalog/families";
import { loadPartBySlug } from "@/lib/catalog/lookup";
import { formatDeliveryDay } from "@/lib/format";
import { callerKey, withinLimit } from "@/lib/rate-limit";
import { TYPICAL_DELIVERY_WORKDAYS } from "@/lib/shipping";

/**
 * De verwachte leverdatum van één artikel, **op verzoek van de bezoeker**.
 *
 * ---------------------------------------------------------------------------
 * WAAROM DIT EEN KNOP IS GEWORDEN — WINKELKEUZE 2026-12-10
 * ---------------------------------------------------------------------------
 *
 * De datum stond tot vandaag gewoon op de productpagina. Dat kostte één cent
 * per paginaweergave: `distributors` is het enige adres van de groothandel
 * waar per verzoek voor betaald wordt (@docs/DECISIONS.md #47). Zolang er
 * alleen klanten kwamen viel dat weg tegen de omzet; de botaanval van 8 en 9
 * december liep 's nachts urenlang door de catalogus en betaalde niets.
 *
 * **Een crawler voert geen JavaScript uit en drukt dus nooit op deze knop.**
 * Dat is wat de keuze doet werken: de kosten volgen de belangstelling van een
 * mens in plaats van het verkeer.
 *
 * Wat eraan vastzit en wat het kost: de klant ziet de datum pas na een klik.
 * Daarom staat de gebruikelijke levertijd er meteen, en vervangt de datum die
 * regel zodra hij binnen is — twee levertijden naast elkaar laten de klant
 * kiezen welke klopt (#42).
 *
 * ---------------------------------------------------------------------------
 * WAT HIER NIET UIT DE BROWSER MAG KOMEN
 * ---------------------------------------------------------------------------
 *
 * **Alleen de slug.** Het `sellerId` meesturen zou één leveranciersaanroep
 * schelen, maar dan bepaalt de browser van wélke groothandel de datum komt —
 * en de hele regel is dat de datum bij dezelfde groothandel hoort als de
 * prijs (@docs/DECISIONS.md #27). Daarom zoekt de server het artikel zelf op,
 * met exact dezelfde aanroep als de pagina er net voor deed: dezelfde URL,
 * dus hetzelfde antwoord uit de cache van Next en geen extra verkeer.
 */

/**
 * Een mens klikt hier één of twee keer per artikel. Dertig per uur is daar
 * ruim boven en ver onder wat een script interessant maakt — en de echte
 * grens staat er toch achter (`lib/catalog/budget.ts`).
 */
const LIMIT = { bucket: "leverdatum", max: 30, windowMs: 60 * 60_000 };

export interface DeliveryAnswer {
  /** De zin die op de pagina komt */
  text: string;
  /**
   * Of dit een échte datum van de groothandel is.
   *
   * **Dit veld bestaat omdat de knop anders kan lijken te haperen.** Komt er
   * geen datum terug, dan is het antwoord dezelfde zin die er al stond —
   * en een knop die verdwijnt zonder dat er iets verandert leest als een
   * storing (.claude/rules/frontend.md). Met deze vlag kan de pagina zeggen
   * dát er gekeken is.
   */
  exact: boolean;
}

/**
 * Altijd een zin terug, nooit `null`.
 *
 * De zin wordt op de server opgemaakt en niet in de browser, en dat is geen
 * smaak: de teksten van de productpagina gaan bewust niet mee naar de browser
 * (@docs/DECISIONS.md #34). Eén afgemaakte zin terugsturen is goedkoper dan
 * een namespace erbij.
 */
export async function requestDelivery(
  familySlug: unknown,
  partSlug: unknown,
  locale: unknown,
): Promise<DeliveryAnswer> {
  const taal =
    typeof locale === "string" &&
    (routing.locales as ReadonlyArray<string>).includes(locale)
      ? locale
      : routing.defaultLocale;

  const t = await getTranslations({ locale: taal, namespace: "product" });
  const geen: DeliveryAnswer = {
    text: t("deliveryTypical", TYPICAL_DELIVERY_WORKDAYS),
    exact: false,
  };

  // **Eerst de schakelaar, vóór het opzoeken.** De knop die deze actie
  // aanroept staat er niet meer zolang `SUPPLIER_DELIVERY_DATES` uit staat,
  // maar een Server Action is een eigen ingang: wie het adres kent roept hem
  // alsnog aan. Zonder deze regel zou dat `loadPartBySlug` kosten — een
  // verzoek bij de groothandel voor een antwoord dat toch de vaste termijn
  // wordt. Precies het soort overgebleven pad dat deze winkel al eens geld
  // heeft gekost (@docs/DECISIONS.md #47, #49).
  if (!SUPPLIER_DELIVERY_DATES) return geen;

  if (typeof familySlug !== "string" || typeof partSlug !== "string") {
    return geen;
  }
  const family = familyFromSlug(familySlug, taal);
  if (!family) return geen;

  if (!withinLimit(await callerKey(), LIMIT)) return geen;

  try {
    const part = await loadPartBySlug(family, partSlug);
    if (!part || part.family !== family) return geen;

    const datum = await expectedDelivery(part, 1);
    if (!datum) return geen;
    return {
      text: t("deliveryExpected", { date: formatDeliveryDay(datum, taal) }),
      exact: true,
    };
  } catch {
    // Een levertijd is prettig om te weten, geen reden om iets te laten
    // mislukken. De gebruikelijke termijn blijft dan gewoon staan.
    return geen;
  }
}
