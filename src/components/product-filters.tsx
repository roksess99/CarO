import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  countActiveFilters,
  FILTER_PARAM,
  isFilterActive,
  toFilterParam,
  toggleFilter,
} from "@/lib/catalog/filter-params";
import { filterGroupLabel } from "@/lib/catalog/filter-label";
import { filterValueLabel } from "@/lib/catalog/filter-values";
import type { FilterGroup, SelectedFilters } from "@/lib/catalog/types";

/** Groepen met veel opties (merk!) krijgen een scrollbaar vak */
const SCROLL_AFTER_OPTIONS = 10;

type Props = {
  groups: FilterGroup[];
  selected: SelectedFilters;
  /** Route-param van de familie waar de links naartoe wijzen */
  family: string;
  /**
   * De categorie, als dit paneel bij één categorie hoort. **Zonder categorie
   * wijzen de links naar de familiepagina zelf**: die toont sinds 2026-10-12
   * dezelfde filters, want de klant die bij banden binnenkomt zag er geen
   * tot hij eerst Auto/SUV aanklikte.
   */
  category?: string;
  /**
   * Querystring die op elke filterlink mee moet. Bij onderdelen staat daar de
   * gekozen auto in (`?auto=115566`); zonder dat zou een klik op een filter de
   * hele categorie kwijtraken, want die boom hangt aan het voertuig.
   */
  extraQuery?: Record<string, string>;
};

/**
 * Filterpaneel. Bewust server-gerenderde links in plaats van checkboxes met
 * JavaScript: filteren werkt zo zonder JS, elke combinatie heeft een eigen
 * URL en is deelbaar, en de resultaten komen server-side uit de API.
 *
 * **`scroll={false}` op elke filterlink.** Een filterklik is een navigatie,
 * dus Next springt standaard naar de bovenkant van de pagina — en dan staat
 * de klant weer bij de kop terwijl hij in de filterlijst bezig was. Op
 * mobiel, waar het paneel een uitklap is, raakt hij zelfs zijn eigen
 * filterlijst kwijt. De lijst eronder ververst gewoon; dat is wat de klant
 * wil zien. Zelfde reden als bij "meer laden" (components/load-more.tsx).
 */
export async function ProductFilters({
  groups,
  selected,
  family,
  category,
  extraQuery,
}: Props) {
  const t = await getTranslations("filters");
  if (groups.length === 0) return null;

  const activeCount = countActiveFilters(selected);

  const hrefFor = (next: SelectedFilters) => {
    const query = { ...extraQuery, [FILTER_PARAM]: toFilterParam(next) };
    return category
      ? {
          pathname: "/[family]/[category]" as const,
          params: { family, category },
          query,
        }
      : { pathname: "/[family]" as const, params: { family }, query };
  };

  return (
    <div>
      {/* De kop alleen op desktop. Op mobiel zit dit paneel in een
          <details> waarvan de samenvatting óók "Filters" heet, en dan staat
          het er twee keer onder elkaar — gemeld door de eigenaar
          2026-11-01. De wis-knop blijft op beide maten staan. */}
      <div className="flex items-baseline justify-end gap-4 lg:justify-between">
        <h2 className="hidden text-lg lg:block">{t("title")}</h2>
        {activeCount > 0 && (
          <Link
        prefetch={false}
            href={hrefFor({})}
            scroll={false}
            className="text-sm text-muted underline underline-offset-4 hover:text-foreground"
          >
            {t("clearAll")}
          </Link>
        )}
      </div>

      {activeCount > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {Object.entries(selected).flatMap(([key, values]) =>
            values.map((value) => {
              // De waarde in de URL is een taalonafhankelijk id ("5"); de
              // klant hoort het label te zien ("Winterbanden").
              const raw =
                groups
                  .find((group) => group.key === key)
                  ?.options.find((option) => option.value === value)?.label ??
                value;
              const label = filterValueLabel(raw, t);
              return (
                <li key={`${key}:${value}`}>
                  <Link
        prefetch={false}
                    href={hrefFor(toggleFilter(selected, key, value))}
                    scroll={false}
                    className="inline-flex items-center gap-1 rounded-md border border-caro-orange px-2 py-1 text-xs font-medium text-foreground hover:bg-surface"
                    aria-label={t("removeFilter", { value: label })}
                  >
                    {label}
                    <span aria-hidden="true">×</span>
                  </Link>
                </li>
              );
            }),
          )}
        </ul>
      )}

      <div className="mt-4 space-y-3">
        {groups.map((group) => {
          const activeInGroup = selected[group.key]?.length ?? 0;
          return (
            // <details> geeft in- en uitklappen zonder JavaScript
            <details
              key={group.key}
              open={activeInGroup > 0}
              className="rounded-lg border border-border"
            >
              <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">
                {filterGroupLabel(group, t)}
                {activeInGroup > 0 && (
                  <span className="ms-2 rounded-full bg-caro-orange px-2 py-0.5 text-xs text-caro-ink tabular-nums">
                    {activeInGroup}
                  </span>
                )}
              </summary>
              <ul
                className={`space-y-1 px-4 pb-3 ${
                  group.options.length > SCROLL_AFTER_OPTIONS
                    ? "max-h-64 overflow-y-auto"
                    : ""
                }`}
              >
                {group.options.map((option) => {
                  const active = isFilterActive(selected, group.key, option.value);
                  return (
                    <li key={option.value}>
                      <Link
        prefetch={false}
                        href={hrefFor(
                          toggleFilter(selected, group.key, option.value),
                        )}
                        scroll={false}
                        aria-current={active ? "true" : undefined}
                        // min-h-11 op mobiel: py-1.5 gaf rijen van ~30px en
                        // die zijn met een duim niet betrouwbaar te raken
                        className={`flex min-h-11 items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface sm:min-h-0 ${
                          active
                            ? "font-semibold text-foreground"
                            : "text-muted hover:text-foreground"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {/* Vinkje: actieve staat niet alleen met kleur tonen */}
                          <span
                            aria-hidden="true"
                            className={`flex size-4 shrink-0 items-center justify-center rounded border text-xs ${
                              active
                                ? "border-caro-orange bg-caro-orange text-caro-ink"
                                : "border-border"
                            }`}
                          >
                            {active ? "✓" : ""}
                          </span>
                          {/* Afbreken in plaats van afkappen: de zijbalk is
                              256px breed en "MERCEDES-BENZ" werd daar
                              "MERCEDES-…". Dat was de reden dat de merken
                              ooit als tegelrij boven de producten stonden;
                              die rij is 2026-11-01 weggehaald omdat hij het
                              filter verdubbelde (@docs/DECISIONS.md #28). */}
                          <span className="break-words">
                            {filterValueLabel(option.label, t)}
                          </span>
                        </span>
                        {option.count !== undefined && (
                          <span className="shrink-0 text-xs text-muted tabular-nums">
                            {option.count}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {/* Eerlijk zijn over wat een filter wegneemt. De fabrikant vult
                  lang niet elk veld in: van 261 remblokken dragen er 116 een
                  Inbouwplaats. Zonder deze regel leest een gefilterde lijst
                  als "meer is er niet", en dát was de reden om de filters bij
                  onderdelen ooit helemaal uit te zetten (DECISIONS #7). */}
              {group.missingCount !== undefined && group.missingCount > 0 && (
                <p className="px-4 pb-3 text-xs text-muted">
                  {t("missingValue", { count: group.missingCount })}
                </p>
              )}
            </details>
          );
        })}
      </div>
    </div>
  );
}
