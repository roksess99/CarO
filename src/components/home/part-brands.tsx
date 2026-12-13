import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PART_BRANDS } from "@/lib/footer-links";

/**
 * Fabrikanten van onderdelen als ingang, naast bandenmaten en automerken.
 *
 * Autodoc zet de A-merken op zijn homepage (bekeken 2026-11-23); bij ons
 * stonden ze alleen in de voettekst. **Dezelfde acht, en geen merk erbij**:
 * die lijst is gemeten op treffers (`lib/footer-links.ts`), en een merk dat op
 * een lege pagina uitkomt is erger dan een merk dat ontbreekt (#36).
 *
 * Tekst en geen logo's: een merklogo op je eigen pagina vraagt toestemming
 * van de merkhouder, en een zelf nagetekend logo mag nooit (zie de
 * betaalmethodes in de footer, #30).
 *
 * De link gaat naar de zoekpagina, net als in de voettekst. Die staat op
 * noindex, dus dit is een ingang voor de klant en geen SEO-pagina.
 */
export async function PartBrands() {
  const t = await getTranslations("homeInfo");

  return (
    <section aria-labelledby="part-brands">
      <h2 id="part-brands" className="text-xl md:text-2xl">
        {t("brandsTitle")}
      </h2>
      <p className="mt-2 max-w-2xl text-muted">{t("brandsIntro")}</p>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
        {PART_BRANDS.map((brand) => (
          <li key={brand}>
            <Link
        prefetch={false}
              href={{ pathname: "/search", query: { q: brand } }}
              className="snap flex h-full items-center rounded-control border border-border bg-background px-3 py-2 text-sm font-semibold hover:border-caro-orange hover:bg-surface"
            >
              {brand}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
