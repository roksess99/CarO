import { getLocale, getTranslations } from "next-intl/server";
import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { formatPriceCents } from "@/lib/format";
import { GUIDES, guideSlug } from "@/lib/guides";
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  TYPICAL_DELIVERY_WORKDAYS,
} from "@/lib/shipping";

type Href = ComponentProps<typeof Link>["href"];

/**
 * "Zo vind je het onderdeel dat past", in drie stappen.
 *
 * Het antwoord op de twijfel die bij elke bestelling meekijkt: past dit wel?
 * Nergens op de homepage stond hoe "past op jouw auto" werkt (@docs/DECISIONS.md
 * #40). **Genummerd omdat het een volgorde ís** — auto, dan artikel, dan
 * levering — en verbonden met een lijn, zoals een stappenplan in een
 * werkplaatshandboek.
 *
 * **Geen "gegarandeerd passend".** Die belofte klopt alleen voor onderdelen,
 * waar de passing via TecDoc op de uitvoering gaat (#6). Banden passen op een
 * maat en velgen en toebehoren zoeken we op naam (#6, de zoekbrug); stap 2
 * zegt dat met zoveel woorden. De OE-nummers en het retourneren staan hier
 * ook in, zodat er geen tweede trustblok nodig is.
 *
 * Elke zin is een feit uit de winkel: de RDW-gegevens (overheid.io), de
 * leverdatum van de groothandel (#27) en de voorwaarden uit `lib/shipping.ts`.
 */
export async function HowItWorks() {
  const [t, tGuides, locale] = await Promise.all([
    getTranslations("homeInfo"),
    getTranslations("guides"),
    getLocale(),
  ]);
  const tyreGuide = GUIDES.find((guide) => guide.key === "tyreSize");

  const steps: { key: string; link?: { href: Href; label: string } }[] = [
    { key: "car", link: { href: "/my-car", label: t("howCarLink") } },
    {
      key: "fit",
      link: tyreGuide && {
        href: {
          pathname: "/guides/[guide]",
          params: { guide: guideSlug(tyreGuide, locale) },
        },
        label: tGuides(`${tyreGuide.key}.title`),
      },
    },
    { key: "deliver", link: { href: "/returns", label: t("howDeliverLink") } },
  ];

  return (
    <section aria-labelledby="how-it-works" className="site-container py-12 md:py-16">
      <div className="ruled">
        <h2 id="how-it-works" className="text-step-h2">
          {t("howTitle")}
        </h2>
      </div>

      <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
        {steps.map((step, index) => (
          <li key={step.key} className="flex flex-col">
            {/* Het cijfer in een omlijnde cirkel met een lijn naar de
                volgende stap: de lijn ís de volgorde. Het cijfer zelf staat
                in de voorgrondkleur; oranje haalt als tekst geen 4,5:1 op
                licht (BRAND.md), dus oranje is hier de rand. */}
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="font-display flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-caro-orange text-2xl font-bold tabular-nums">
                {index + 1}
              </span>
              {index < steps.length - 1 && (
                <span className="hidden h-px flex-1 bg-border md:block" />
              )}
            </div>
            <h3 className="mt-4 text-lg">{t(`how.${step.key}.title`)}</h3>
            <p className="mt-2 max-w-prose text-muted">
              {t(`how.${step.key}.text`, {
                amount: formatPriceCents(FREE_SHIPPING_THRESHOLD_CENTS),
                ...TYPICAL_DELIVERY_WORKDAYS,
              })}
            </p>
            {step.link && (
              <p className="mt-3 text-sm">
                <Link
        prefetch={false}
                  href={step.link.href}
                  className="snap font-semibold underline decoration-caro-orange decoration-2 underline-offset-4"
                >
                  {step.link.label}
                </Link>
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
