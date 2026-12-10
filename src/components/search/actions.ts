"use server";

import { getPathname } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import {
  familySlug,
  PRODUCT_FAMILIES,
  usesVehicleCatalog,
} from "@/lib/catalog/families";
import { getCatalogProvider } from "@/lib/catalog/provider";
import { searchParts } from "@/lib/catalog/wearparts-provider";
import { callerKey, withinLimit } from "@/lib/rate-limit";

/**
 * **Dit is de duurste ingang van de winkel.** Eén aanroep raakt alle vier de
 * families, dus vier verzoeken bij de leverancier — op een limiet van honderd
 * per minuut voor de héle winkel. De debounce van 350 ms zit in de browser en
 * een script heeft die niet, dus zonder deze rem is dit een goedkopere manier
 * om de koppeling om te duwen dan pagina's crawlen (@docs/DECISIONS.md #47).
 *
 * Ruim voor een mens: dertig per minuut zijn zo'n zes zoekopdrachten, want
 * tijdens het typen gaan er een paar per term de deur uit.
 */
const PER_MINUUT = { bucket: "zoek-minuut", max: 30, windowMs: 60_000 };
const PER_UUR = { bucket: "zoek-uur", max: 300, windowMs: 60 * 60_000 };

/** Kortste term die we accepteren; korter levert alleen ruis op */
const MIN_TERM_LENGTH = 3;

/** Suggesties per familie; zes families × 3 blijft een leesbare lijst */
const PER_FAMILY = 3;

export interface SearchSuggestion {
  id: string;
  name: string;
  brand: string;
  oeNumber: string;
  priceCents: number;
  /** Productfoto; ontbreekt bij artikelen waar de leverancier er geen heeft */
  imageUrl?: string;
  /** Volledig pad naar het artikel, klaar om naartoe te navigeren */
  href: string;
}

/**
 * Suggesties voor de zoekbalk.
 *
 * Een Server Action en geen route handler: de Tyre24-token blijft dan
 * server-side (CLAUDE.md) en er ontstaat geen publiek endpoint dat iemand
 * kan leegtrekken.
 *
 * Let op de kosten: elke aanroep raakt zes productfamilies, dus zes calls
 * naar Tyre24 met een limiet van 100 per minuut. De client mag hier daarom
 * pas op typen ná een debounce en vanaf drie tekens. De adapter cachet de
 * /items-call vijf minuten, waardoor herhaalde termen gratis zijn.
 */
export async function searchSuggestionsAction(
  term: string,
  locale: string,
): Promise<SearchSuggestion[]> {
  const trimmed = term.trim();
  if (trimmed.length < MIN_TERM_LENGTH) return [];

  // Geweigerd is hetzelfde antwoord als "niets gevonden": de zoekbalk hoort
  // gewoon te blijven werken, alleen zonder suggesties — het formulier
  // eronder brengt de bezoeker nog steeds op de zoekpagina.
  const wie = await callerKey();
  if (!withinLimit(wie, PER_MINUUT) || !withinLimit(wie, PER_UUR)) return [];

  const targetLocale = routing.locales.includes(locale as Locale)
    ? (locale as Locale)
    : routing.defaultLocale;

  const provider = getCatalogProvider();
  const perFamily = await Promise.all(
    PRODUCT_FAMILIES.map(async (family) => {
      // Onderdelen komen uit de Wearparts-API; die kent de familie niet en
      // zit niet achter de provider (docs/api/WEARPARTS.md).
      const parts = usesVehicleCatalog(family)
        ? (await searchParts(trimmed, PER_FAMILY)).parts
        : await provider.getParts({
            family,
            search: trimmed,
            limit: PER_FAMILY,
          });
      return parts.map((part) => ({
        id: part.id,
        name: part.name,
        brand: part.brand,
        oeNumber: part.oeNumber,
        priceCents: part.priceCents,
        imageUrl: part.imageUrl,
        href: getPathname({
          locale: targetLocale,
          href: {
            pathname: "/[family]/[category]/[part]",
            params: {
              family: familySlug(part.family, targetLocale),
              category: part.categorySlug,
              part: part.slug,
            },
          },
        }),
      }));
    }),
  );

  return perFamily.flat();
}
