import { getTranslations } from "next-intl/server";
import { FaqList } from "@/components/faq-list";
import { Link } from "@/i18n/navigation";
import { formatPriceCents } from "@/lib/format";
import { GUIDES, guideSlug } from "@/lib/guides";
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_SHIPPING_CENTS,
  TYPICAL_DELIVERY_WORKDAYS,
} from "@/lib/shipping";

/** De vier vragen die bij de eerste stap horen: welke auto, welke maat, wat kost het, kan het terug */
const HOME_FAQ_KEYS = ["fits", "tyreSize", "shipping", "returns"] as const;

/**
 * Een handvol vragen van de FAQ-pagina, onderaan de homepage.
 *
 * **Dezelfde teksten, geen eigen versie.** De vragen komen letterlijk uit
 * `faq.q`, zodat ze nooit uit de pas lopen met /veelgestelde-vragen — één
 * antwoord over verzendkosten op twee plekken is een antwoord dat ooit op
 * één plek verandert.
 *
 * **Bewust zonder `FAQPage`-markering** (keuze van de eigenaar 2026-11-30,
 * @docs/DECISIONS.md #39). Die staat al op de FAQ-pagina, en dezelfde vragen
 * op twee URL's markeren wordt ontraden; Google toont FAQ-resultaten sinds
 * 2023 bovendien alleen nog voor overheids- en zorgsites.
 */
export async function HomeFaq({ locale }: { locale: string }) {
  const [t, tFaq, tGuides] = await Promise.all([
    getTranslations("homeInfo"),
    getTranslations("faq"),
    getTranslations("guides"),
  ]);

  const values = {
    shipping: formatPriceCents(STANDARD_SHIPPING_CENTS),
    freeFrom: formatPriceCents(FREE_SHIPPING_THRESHOLD_CENTS),
    ...TYPICAL_DELIVERY_WORKDAYS,
  };
  const items = HOME_FAQ_KEYS.map((key) => ({
    key,
    question: tFaq(`q.${key}.question`),
    answer: tFaq(`q.${key}.answer`, values),
  }));

  const tyreGuide = GUIDES.find((guide) => guide.key === "tyreSize");

  return (
    <section
      aria-labelledby="home-faq"
      className="border-t border-border bg-surface"
    >
      <div className="site-container grid gap-8 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
        <div className="ruled">
          <h2 id="home-faq" className="text-step-h2">
            {t("faqTitle")}
          </h2>
          <p className="mt-3 max-w-sm text-muted">{t("faqIntro")}</p>
          <ul className="mt-6 space-y-2 text-sm">
            <li>
              <Link
        prefetch={false}
                href="/faq"
                className="snap font-semibold underline decoration-caro-orange decoration-2 underline-offset-4"
              >
                {t("faqAll")}
              </Link>
            </li>
            {tyreGuide && (
              <li>
                <Link
        prefetch={false}
                  href={{
                    pathname: "/guides/[guide]",
                    params: { guide: guideSlug(tyreGuide, locale) },
                  }}
                  className="snap font-semibold underline decoration-caro-orange decoration-2 underline-offset-4"
                >
                  {tGuides(`${tyreGuide.key}.title`)}
                </Link>
              </li>
            )}
          </ul>
        </div>
        <FaqList items={items} />
      </div>
    </section>
  );
}
