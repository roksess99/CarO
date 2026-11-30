import { getTranslations, getLocale } from "next-intl/server";
import { HeroBackdrop } from "@/components/home/hero-backdrop";
import { OfferCarousel } from "@/components/offers/offer-carousel";
import { VehicleFinder } from "@/components/vehicle/vehicle-finder";
import { TyreSizeForm } from "@/components/tyres/tyre-size-form";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { familySlug } from "@/lib/catalog/families";
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  TYPICAL_DELIVERY_WORKDAYS,
} from "@/lib/shipping";
import { formatPriceCents } from "@/lib/format";
import { offerSlides } from "@/lib/discounts/offers";
import { vehicleMakeNames } from "@/lib/vehicle/makes";

/**
 * Startpunt van de shop, in twee kolommen.
 *
 * Links het zoekpaneel, rechts een banner. Die verhouding komt van de grote
 * onderdelenshops en werkt omdat de klant met een concrete vraag binnenkomt:
 * het invulveld hoort links boven de vouw, niet onder een lap tekst.
 *
 * Het vlak gebruikt themakleuren en geen vaste merkkleur: een hero die in
 * lichte modus donker blijft leest als een fout, niet als een accent.
 */
export async function Hero() {
  const t = await getTranslations("home");
  const tInfo = await getTranslations("homeInfo");
  const locale = await getLocale();
  // Alleen de merknamen naar de browser; modellen volgen per stap
  const [makes, offers] = await Promise.all([
    vehicleMakeNames(),
    // Vijf tot acht is genoeg; niemand ziet dia negen
    offerSlides(6),
  ]);

  const tyreAction = getPathname({
    locale: locale as Locale,
    href: {
      pathname: "/[family]",
      params: { family: familySlug("banden", locale) },
    },
  });

  // Elk voordeel zijn eigen tekening: drie dezelfde vinkjes lezen als een
  // opsomming, drie verschillende tekens als drie verschillende beloftes
  // (#39). Lijntekeningen in currentColor, zelfde stijl als group-icon.tsx.
  const usps = [
    {
      // Levertijd vooraan: dat is de vraag die een klant met een stilstaande
      // auto als eerste heeft (#42).
      text: t("uspDelivery", TYPICAL_DELIVERY_WORKDAYS),
      // Bestelwagen
      icon: "M3 6h11v9H3zM14 9h4l3 3v3h-7M7.5 18.5a1.5 1.5 0 1 0 0-.01M17.5 18.5a1.5 1.5 0 1 0 0-.01",
    },
    {
      text: t("uspShipping", {
        amount: formatPriceCents(FREE_SHIPPING_THRESHOLD_CENTS),
      }),
      // Pakket
      icon: "M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9",
    },
    {
      text: t("uspReturns"),
      // Pijl terug
      icon: "M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3",
    },
    {
      text: t("uspVat"),
      // Bon met een streep
      icon: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
    },
  ];

  // Géén overflow-hidden op de sectie: de keuzelijst van de autokiezer hangt
  // als absoluut paneel onder zijn knop, en die werd er 147px door afgesneden
  // (GEMETEN 2026-09-10). De achtergrondtekening knipt zichzelf al af — zie
  // het overflow-hidden in HeroBackdrop zelf.
  return (
    <section className="relative border-b border-border bg-surface">
      <HeroBackdrop />
      {/* relative: de inhoud moet boven de tekening blijven */}
      <div className="relative site-container py-8 md:py-12">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,30rem)_1fr]">
          {/* Oranje bovenrand en schaduw: dit paneel is waar de klant moet
              beginnen, en naast een banner van dubbele breedte viel het
              eerder weg. Oranje mag hier omdat het een vlak is en geen
              tekst (docs/BRAND.md). */}
          <div className="rounded-panel border border-border border-t-4 border-t-caro-orange bg-background p-5 shadow-xl md:p-6">
            {/* Het kopfont op de grootste stap van de schaal: dit is de enige
                h1 van de pagina en de zoekvraag waar de winkel om draait
                (#36, #39). */}
            <h1 className="text-step-h1">{t("title")}</h1>
            <div className="mt-5">
              <VehicleFinder makes={makes} />
            </div>
          </div>

          {/* Lopen er acties, dan staan die hier (docs/DECISIONS.md #14).
              Anders de bandenmaat: de tweede manier waarop iemand hier iets
              zoekt. Winparts zet die als tweede tab in hetzelfde zoekpaneel
              (bekeken 2026-11-23); hier stond tot dan een tekstbanner die
              de kop links in andere woorden herhaalde (#36). */}
          {offers.length > 0 ? (
            // Mét actie: de carrousel bovenaan, want die is tijdelijk en hoort
            // het opvallendst te zijn — en daaronder de bandenmaat op één
            // regel, zodat wie banden zoekt niet hoeft te scrollen (keuze van
            // de eigenaar 2026-11-23, #36). De carrousel blijft het grootste
            // element en dus de LCP; deze strook ernaast heeft geen beeld.
            <div className="flex flex-col gap-4">
              <OfferCarousel slides={offers} />
              <div className="rounded-panel border border-border bg-background p-4 md:p-5">
                <h2 className="text-xl md:text-2xl">{tInfo("tyreTitle")}</h2>
                <TyreSizeForm
                  action={tyreAction}
                  size={null}
                  season={null}
                  submitStyle="secondary"
                  layout="compact"
                />
              </div>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-panel border border-border bg-background p-5 md:p-8">
              <HeroBackdrop id="banner" />
              <div className="relative">
                {/* Geen eyebrow "Banden" meer boven "Banden op maat": een
                    label dat de kop herhaalt is chrome, geen informatie
                    (#39). */}
                <h2 className="text-step-h2">
                  {tInfo("tyreTitle")}
                </h2>
                <p className="mt-2 max-w-md text-muted">{tInfo("tyreIntro")}</p>
                {/* Een gewoon GET-formulier naar /banden: de maat staat dan in
                    de URL, en dat is precies de maatpagina uit #35. Werkt
                    zonder JavaScript. De knop is omlijnd, niet oranje: de
                    kentekencheck links blijft de enige primaire actie. */}
                <TyreSizeForm
                  action={tyreAction}
                  size={null}
                  season={null}
                  submitStyle="secondary"
                  mobile="lean"
                />
              </div>
            </div>
          )}
        </div>

        {/* De drie voordelen als vaste strook onder de hero, of er nu
            acties lopen of niet. Ze stonden eerst ín de banner; nu die de
            bandenmaat draagt horen ze hier — "gratis verzending vanaf
            € 100" en "14 dagen bedenktijd" zijn de zinnen die twijfelaars
            overhalen en mogen niet wegvallen (#14). Autodoc en Winparts
            zetten ze net zo los in een strook. */}
        <ul className="mt-6 grid gap-3 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
          {usps.map((usp) => (
            <li
              key={usp.text}
              className="flex items-center gap-3 text-sm font-semibold"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-6 shrink-0 text-caro-orange"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={usp.icon} />
              </svg>
              {usp.text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
