import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { FILTER_PARAM } from "@/lib/catalog/filter-params";
import { SITE_URL } from "@/lib/site";

/**
 * robots.txt.
 *
 * De proxy in `src/proxy.ts` laat alles met een punt in het pad met rust, dus
 * dit bestand komt zonder taalprefix binnen — precies zoals een crawler het
 * verwacht op `/robots.txt`.
 */
/**
 * De namen waaronder de oogsters zich melden.
 *
 * Met opzet de officiële namen uit hun eigen documentatie: `robots.txt` toetst
 * op de naam van de agent, niet op een stuk van de user-agent-tekst.
 */
const SCRAPERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "anthropic-ai",
  "CCBot",
  "PerplexityBot",
  "Bytespider",
  "PetalBot",
  "Amazonbot",
  "Applebot-Extended",
  "meta-externalagent",
  "FacebookBot",
  "Diffbot",
  "SemrushBot",
  "AhrefsBot",
  "MJ12bot",
  "DotBot",
  "DataForSeoBot",
  "BLEXBot",
  "ZoominfoBot",
  "Barkrowler",
  "ImagesiftBot",
  "Omgilibot",
  "magpie-crawler",
];

export default function robots(): MetadataRoute.Robots {
  // Winkelwagen en afrekenen zijn per bezoeker en hebben in een index niets
  // te zoeken. Per taal, want de paden zijn vertaald (/nl/winkelwagen).
  const privatePaths = routing.locales.flatMap((locale) => [
    getPathname({ locale, href: "/cart" }),
    getPathname({ locale, href: "/checkout" }),
  ]);

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          ...privatePaths,
          // Het beheerpaneel. Staat ook op noindex in zijn eigen layout; dit
          // scheelt een crawler de moeite er langs te gaan.
          "/beheer",
          "/beheer/",
          // Zoekresultaten: eindeloos veel varianten van dezelfde artikelen.
          "/*?*oen=",
          "/*?*q=",
          // Elke auto geeft zijn eigen versie van dezelfde categoriepagina.
          // Zonder auto toont die pagina toch alleen een uitnodiging, dus er
          // gaat geen inhoud verloren.
          "/*?*auto=",
          // "Meer laden" en filters maken varianten van een pagina die al in
          // de index staat. `?pagina=` staat hier bewust níet: dat zijn eigen
          // pagina's met eigen artikelen, en de enige weg waarlangs een
          // zoekmachine verder komt dan de eerste twintig (#35). Hetzelfde
          // geldt voor de bandenmaat (`breedte`, `hoogte`, `diameter`) en
          // het seizoen (`seizoen=winter` is een eigen pagina, #36).
          "/*?*toon=",
          // De persoonlijke retourlink uit de bevestigingsmail
          "/*?*ref=",
          "/*?*alles=",
          // Merk + bandenmaat: dezelfde soort variant als een filter.
          "/*?*merk=",
          // De onderdeeltegels op de homepage en in de voettekst. Dit is
          // geen pagina maar een doorverwijzing: mét auto springt hij door
          // naar de groep, zonder auto staat er een uitnodiging. De groep
          // zelf hangt aan `?auto=` en staat hierboven al op disallow.
          "/*?*deel=",
          `/*?*${FILTER_PARAM}=`,
        ],
      },
      // Oogsters: crawlers die de catalogus binnenhalen voor een ander
      // product (taalmodellen, SEO-gereedschap, prijsvergelijkers). Ze
      // leveren geen klant op en kosten wél geld — tot 2026-12-10 was elke
      // productpagina een cent bij de groothandel (@docs/DECISIONS.md #47).
      //
      // **Dit is een verzoek en geen slot.** Wie zich er niets van aantrekt
      // wordt in `src/lib/edge/bots.ts` geweigerd; dáár staat dezelfde lijst
      // als hier, en de twee horen samen bijgewerkt te worden. Netjes vragen
      // staat voorop: een crawler die `robots.txt` leest en wegblijft kost
      // ons geen enkel verzoek, een geweigerde wél.
      ...SCRAPERS.map((userAgent) => ({ userAgent, disallow: "/" })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
