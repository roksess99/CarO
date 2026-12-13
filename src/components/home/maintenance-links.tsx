import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { familySlug } from "@/lib/catalog/families";
import type { PartGroupKey } from "@/lib/catalog/quick-links";

/**
 * Onderdelen per klus: kleine beurt, grote beurt, APK.
 *
 * De fototegels erboven beantwoorden "welk onderdeel"; dit blok beantwoordt
 * "wat hoort bij wat ik ga doen" (@docs/DECISIONS.md #40). Het brengt ook de
 * zes groepen op de homepage die er nog niet stonden — brandstoffilter,
 * interieurfilter, motorolie, rem- en koelvloeistof, wisserblad — als tekst,
 * niet als het zoveelste tegelraster.
 *
 * **Elke link wijst een eindgroep aan** (`?deel=`), net als de tegels (#38):
 * met een gekozen auto springt hij door naar wat past, zonder auto vraagt hij
 * er eerst een. Alleen sleutels uit `POPULAR_PART_GROUPS`; het type houdt een
 * tikfout tegen. `?deel=` staat op disallow, dus dit zijn ingangen voor de
 * klant; wat Google hier leest is de tekst. De banden in de APK-kolom wijzen
 * wél naar een geïndexeerde pagina.
 *
 * Bewust geen belofte over wat er precies bij een beurt vervangen wordt: dat
 * verschilt per fabrikant, en de intro verwijst naar het onderhoudsboekje.
 */
const COLUMNS: { key: "small" | "large" | "apk"; parts: PartGroupKey[] }[] = [
  {
    key: "small",
    parts: ["motorolie", "oliefilter", "luchtfilter", "interieurfilter"],
  },
  {
    key: "large",
    parts: ["brandstoffilter", "bougie", "remvloeistof", "koelvloeistof"],
  },
  {
    key: "apk",
    parts: ["remblok", "remschijf", "schokdemper", "wisserblad"],
  },
];

// inline-block met py-1: een tikvlak van een regel tekst is op een telefoon
// krap, en deze lijsten staan onder elkaar waar je makkelijk misdrukt.
const LINK =
  "snap inline-block py-1 font-semibold underline decoration-border decoration-2 underline-offset-4 hover:decoration-caro-orange";

export async function MaintenanceLinks() {
  const [t, tPart, locale] = await Promise.all([
    getTranslations("homeInfo"),
    getTranslations("partNames"),
    getLocale(),
  ]);
  const parts = familySlug("onderdelen", locale);

  return (
    // De tweede surfaceband van de pagina, na de productgroepen: tekstkolommen
    // op een vlak, tussen twee witte blokken in (#40).
    <section
      aria-labelledby="maintenance"
      className="border-y border-border bg-surface"
    >
      <div className="site-container py-12 md:py-16">
        <div className="ruled">
          <h2 id="maintenance" className="text-step-h2">
            {t("maintenanceTitle")}
          </h2>
          <p className="mt-3 max-w-2xl text-muted">{t("maintenanceIntro")}</p>
        </div>

        <div className="mt-8 grid gap-8 sm:grid-cols-3 sm:gap-6 lg:gap-10">
          {COLUMNS.map((column) => (
            <div key={column.key}>
              <h3 className="text-lg">{t(`maintenance.${column.key}`)}</h3>
              <ul className="mt-2 space-y-1">
                {column.parts.map((key) => (
                  <li key={key}>
                    <Link
        prefetch={false}
                      href={{
                        pathname: "/[family]",
                        params: { family: parts },
                        query: { deel: key },
                      }}
                      className={LINK}
                    >
                      {tPart(key)}
                    </Link>
                  </li>
                ))}
                {column.key === "apk" && (
                  <li>
                    <Link
        prefetch={false}
                      href={{
                        pathname: "/[family]",
                        params: { family: familySlug("banden", locale) },
                      }}
                      className={LINK}
                    >
                      {t("maintenanceTyres")}
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
