/**
 * Wie er aan de deur staat, afgelezen aan de `User-Agent`.
 *
 * **Een user-agent is een bewering, geen bewijs.** Iedereen kan "Googlebot"
 * in die header zetten. Daarom bepaalt dit bestand alleen de *soepelheid* van
 * de behandeling en nooit of er helemaal niet geremd wordt: een verzonnen
 * Googlebot komt wél langs het landfilter, maar loopt nog steeds tegen de
 * snelheidsrem aan (`lib/edge/guard.ts`). Echt verifiëren vraagt een
 * omgekeerde DNS-opzoeking per verzoek, en dat is precies het soort
 * vertraging dat je niet in de poort wilt hebben.
 *
 * Geen imports: dit bestand draait in `proxy.ts`, vóór de pagina.
 */

/**
 * Zoekmachines die de winkel mág indexeren.
 *
 * Deze mogen door het landfilter heen, want ze crawlen vanuit de Verenigde
 * Staten en Ierland. Zonder deze uitzondering verdwijnt caroparts.nl binnen
 * enkele weken uit Google — dat is de hele vindbaarheid van de winkel
 * (winkelkeuze 2026-12-10, @docs/DECISIONS.md #47).
 *
 * `Applebot-Extended` staat er met opzet **niet** bij: dat is de variant die
 * voor het trainen van taalmodellen crawlt, niet voor Siri of Spotlight. Die
 * valt hieronder onder `SCRAPERS`.
 */
const SEARCH_ENGINES =
  /(^|[^a-z])(googlebot|google-inspectiontool|storebot-google|bingbot|adidxbot|duckduckbot|applebot|slurp|baiduspider|yandexbot)([^a-z]|$)/i;

/**
 * Wie we helemaal niet binnenlaten.
 *
 * Twee soorten, en ze staan hier samen omdat ze hetzelfde antwoord krijgen:
 *
 * 1. **Crawlers die voor een ander product oogsten** — taalmodellen,
 *    SEO-gereedschap, prijsvergelijkers. Die kosten ons geld (elke
 *    productpagina was een cent bij de groothandel, #45) en leveren geen
 *    klant op. `robots.txt` vraagt het ze al netjes; dit dwingt het af voor
 *    wie zich er niets van aantrekt.
 * 2. **Kale HTTP-clients** — `curl`, `python-requests`, `Go-http-client`.
 *    Een mens winkelt niet met die gereedschappen.
 *
 * LET OP: de cron-taak van de hostingpartij roept `/api/jobs/prices` aan met
 * `curl`, en die zou hier dus op stuklopen. Dat kan niet gebeuren: `api`
 * staat in de `matcher` van `proxy.ts` en komt nooit langs deze controle.
 * Haal `api` daar weg en je zet je eigen cron-taak buiten de deur.
 */
const SCRAPERS =
  /(gptbot|oai-searchbot|chatgpt-user|claudebot|claude-web|anthropic-ai|ccbot|perplexitybot|bytespider|petalbot|amazonbot|applebot-extended|meta-externalagent|facebookbot|diffbot|semrushbot|ahrefsbot|mj12bot|dotbot|dataforseobot|blexbot|seekport|serpstatbot|zoominfobot|barkrowler|imagesiftbot|timpibot|omgilibot|magpie-crawler|scrapy|python-requests|python-urllib|go-http-client|java\/|okhttp|axios\/|node-fetch|got \(|libwww-perl|wget|curl\/|headlesschrome|phantomjs|puppeteer|playwright)/i;

export type Visitor =
  /** Een zoekmachine die mag indexeren */
  | "zoekmachine"
  /** Een oogster of kale HTTP-client: niet binnenlaten */
  | "scraper"
  /** Geen user-agent: geen mens, maar ook niet met zekerheid kwaadaardig */
  | "naamloos"
  /** Een gewone browser, voor zover wij kunnen zien */
  | "bezoeker";

export function classify(userAgent: string | null): Visitor {
  const ua = userAgent?.trim() ?? "";
  if (ua.length === 0) return "naamloos";
  if (SCRAPERS.test(ua)) return "scraper";
  if (SEARCH_ENGINES.test(ua)) return "zoekmachine";
  return "bezoeker";
}
