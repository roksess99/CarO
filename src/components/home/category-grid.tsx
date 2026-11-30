import { getLocale, getTranslations } from "next-intl/server";
import { CategoryTiles } from "@/components/home/category-tiles";
import { FAMILY_TILE_IMAGES } from "@/lib/catalog/category-tiles";
import { familySlug, PRODUCT_FAMILIES } from "@/lib/catalog/families";

/**
 * Catalogusblok: een beeldtegel per familie, rechtstreeks naar die familie.
 *
 * Haalt sinds 2026-09-17 geen categorieën meer op. De tegels klappen niet
 * meer uit (zie category-tiles.tsx), en daarmee vervalt de reden om bij het
 * renderen van de homepage vier categorielijsten bij de leverancier op te
 * vragen — de drukste pagina van de winkel werd daar alleen maar trager van.
 */
export async function CategoryGrid() {
  const t = await getTranslations("categoryTiles");
  const tFamily = await getTranslations("family");
  const locale = await getLocale();

  const tiles = PRODUCT_FAMILIES.map((family) => ({
    family,
    slug: familySlug(family, locale),
    label: tFamily(`${family}.title`),
    image: FAMILY_TILE_IMAGES[family],
  }));

  return (
    // Een eigen band in de surfacekleur: na de onderdeeltegels de tweede
    // manier van kiezen, en het ritme licht–vlak–licht laat zien waar een
    // blok ophoudt zonder dat er een kaart omheen hoeft (#39).
    <section className="mt-12 border-y border-border bg-surface md:mt-16">
      <div className="site-container py-12 md:py-16">
        <div className="ruled">
          <h2 className="text-step-h2">{t("title")}</h2>
        </div>
        <div className="mt-8">
          <CategoryTiles tiles={tiles} />
        </div>
      </div>
    </section>
  );
}
