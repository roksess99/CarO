import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { RENAMED_CATEGORY_SLUGS } from "./lib/catalog/category-labels";
import { guard, readVisitor } from "./lib/edge/guard";
import {
  isMaintenanceMode,
  maintenanceBypassSecret,
  secretMatches,
} from "./lib/maintenance";

const handleLocale = createMiddleware(routing);

/**
 * Een geweigerd verzoek, zo goedkoop mogelijk.
 *
 * `no-store` is hier geen beleefdheid maar noodzaak: zonder die header kan de
 * CDN een 429 bewaren en hem daarna aan een gewone bezoeker voorzetten vanaf
 * hetzelfde adres. Dan ligt de winkel plat voor iedereen achter die ene NAT.
 */
function weiger(status: 403 | 429, reden: string): NextResponse {
  const headers = new Headers({
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "no-store",
    // De reden gaat wél mee, en dat is een afweging: een oogster leest hier
    // af wat hem verraadde. Het alternatief — elk geweigerd verzoek loggen —
    // vult tijdens een aanval het logboek van de hostingpartij, en de
    // eigenaar heeft juist dít nodig als hij ooit zélf buitengesloten raakt.
    // De zichtbare tekst houdt wel zijn mond.
    "x-caro-reason": reden,
  });
  if (status === 429) headers.set("retry-after", "60");
  return new NextResponse(
    status === 429 ? "Te veel verzoeken.\n" : "Geen toegang.\n",
    { status, headers },
  );
}

/**
 * Hernoemde categorie-URL's afvangen vóór next-intl.
 *
 * Dit hoort hier en niet in de pagina: door de `loading.tsx` van de
 * categorieroute is de HTML al onderweg tegen de tijd dat de pagina draait,
 * en een omleiding daarna is een sprong in de browser met status 200. Een
 * zoekmachine leest dat niet als verhuizing. Hier komt er een echte 308 uit.
 *
 * De categorie is het derde segment: /<taal>/<familie>/<categorie>[/<artikel>].
 */
function renamedCategoryUrl(request: NextRequest): URL | null {
  const segments = request.nextUrl.pathname.split("/");
  const current = segments[3];
  if (!current) return null;

  const moved = RENAMED_CATEGORY_SLUGS[current];
  if (!moved) return null;

  segments[3] = moved;
  const url = new URL(request.nextUrl);
  url.pathname = segments.join("/");
  return url;
}

/**
 * `www.caroparts.nl` → `caroparts.nl`, met een 301.
 *
 * GEMETEN 2026-11-23: www antwoordde met een eigen 200 en dus een tweede kopie
 * van de hele winkel. De canonical wees wel naar het domein zonder www, maar
 * een zoekmachine moest daarvoor eerst beide crawlen, en links naar www
 * telden niet mee. De host komt uit de header en niet uit `nextUrl`: achter
 * de CDN van de hostingpartij is dat het adres dat de bezoeker typte.
 */
function canonicalHostUrl(request: NextRequest): URL | null {
  const host = request.headers.get("host") ?? "";
  if (!host.startsWith("www.")) return null;

  const url = new URL(request.nextUrl);
  url.host = host.slice("www.".length);
  url.protocol = "https:";
  url.port = "";
  return url;
}

const BYPASS_COOKIE = "caro-preview";

/**
 * Onderhoudspagina (`MAINTENANCE_MODE=true`, zie lib/maintenance.ts).
 *
 * **Status 503 met Retry-After**, geen 200: zo leest een zoekmachine het als
 * tijdelijk en blijven de posities staan. Kale HTML zonder React, lettertype
 * of afbeelding: deze pagina moet ook onder een stortvloed bots niets kosten.
 *
 * De eigenaar komt erlangs met `?preview=<MAINTENANCE_BYPASS>`; dat zet een
 * cookie voor een dag. Het geheim gaat daarna uit de URL, zodat het niet in
 * de geschiedenis of een gedeelde link blijft staan.
 */
function maintenanceResponse(request: NextRequest): NextResponse | null {
  if (!isMaintenanceMode()) return null;

  const secret = maintenanceBypassSecret();
  if (secret) {
    const fromQuery = request.nextUrl.searchParams.get("preview") ?? undefined;
    if (secretMatches(fromQuery, secret)) {
      const clean = new URL(request.nextUrl);
      clean.searchParams.delete("preview");
      const res = NextResponse.redirect(clean, 307);
      res.cookies.set(BYPASS_COOKIE, secret, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        maxAge: 60 * 60 * 24,
        path: "/",
      });
      return res;
    }
    if (secretMatches(request.cookies.get(BYPASS_COOKIE)?.value, secret)) {
      return null;
    }
  }

  return new NextResponse(MAINTENANCE_HTML, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Retry-After": "86400",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

// Merkkleuren uit docs/BRAND.md: oranje alleen op antraciet (6,6:1), nooit
// als tekst op licht. Tekst in beide talen, want de taal is hier nog niet
// bepaald — dat doet next-intl pas ná deze stap.
const MAINTENANCE_HTML = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>CaroParts – tijdelijk gesloten</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0E1013;color:#F5F6F7;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.6;padding:24px;box-sizing:border-box}
  main{max-width:460px;text-align:center}
  .bar{width:48px;height:4px;background:#FF6A13;margin:0 auto 24px}
  h1{font-size:1.75rem;margin:0 0 12px;color:#FF6A13}
  p{margin:0 0 12px;color:#c9ced4}
  .en{margin-top:24px;font-size:.9rem;color:#9aa1aa}
  a{color:#FF6A13}
</style>
</head>
<body>
<main>
  <div class="bar"></div>
  <h1>Tijdelijk gesloten</h1>
  <p>CaroParts is even gesloten voor onderhoud. Bestellen kan op dit moment niet.</p>
  <p>Heb je al besteld? Die bestelling loopt gewoon door. Vragen: <a href="mailto:info@caroparts.nl">info@caroparts.nl</a></p>
  <p class="en">CaroParts is temporarily closed for maintenance. Orders already placed are not affected.</p>
</main>
</body>
</html>`;

export default function proxy(request: NextRequest) {
  // **De poortwachter staat vóór alles.** Een geweigerd verzoek mag geen
  // omleiding, geen taalkeuze en geen pagina kosten — en vooral geen aanroep
  // bij de groothandel, want dat is wat de botaanval van 9 december duur
  // maakte (@docs/DECISIONS.md #47).
  const oordeel = guard(readVisitor(request.headers, request.method));
  if (oordeel.toegang === "geweigerd") {
    return weiger(oordeel.status, oordeel.reden);
  }
  // Dan pas het onderhoud: in onderhoud is er geen omleiding of taalkeuze
  // nodig, en ook geen Server Action — die posten naar het paginapad en komen
  // hier dus ook langs.
  //
  // **Deze volgorde is de goede en geen toeval van het samenvoegen.** Een
  // geweigerde bot hoort ook de onderhoudspagina niet te krijgen; die kost
  // een antwoord en vertelt hem iets over de winkel. Andersom zou de
  // onderhoudsmodus de poort uitschakelen precies wanneer hij nodig is.
  //
  // Let op wat eruit volgt voor de eigenaar: de bypass hieronder helpt hem
  // niet voorbij het landfilter. In de praktijk maakt dat niets uit, want de
  // CDN van de hostingpartij weigert hem dan al aan de rand — maar reken er
  // niet op dat je vanuit het buitenland binnenkomt (@docs/DECISIONS.md #47).
  const closed = maintenanceResponse(request);
  if (closed) return closed;

  const apex = canonicalHostUrl(request);
  if (apex) return NextResponse.redirect(apex, 301);

  const moved = renamedCategoryUrl(request);
  if (moved) return NextResponse.redirect(moved, 308);

  return handleLocale(request);
}

export const config = {
  // Alles behalve API-routes, Next-internals en statische bestanden.
  // LET OP: de punt in `\\.` moet ontsnapt blijven. Zonder die backslash
  // matcht `.*..*` bijna elk pad en slaat Next de proxy over — dan werkt
  // alleen de homepage nog (gemeten 2026-09-08).
  // `beheer` staat er bewust bij: het beheerpaneel is niet tweetalig en zou
  // anders door next-intl naar /nl/beheer verplaatst worden.
  //
  // Sinds 2026-12-10 hangt de poortwachter hier ook aan, en dat geeft deze
  // lijst een tweede betekenis — drie dingen die je moet weten voor je hem
  // aanpast (@docs/DECISIONS.md #47):
  //
  // - **`api` eruit halen zet de cron-taak buiten de deur.** Die roept
  //   `/api/jobs/prices` aan met `curl`, en `curl` staat op de weigerlijst.
  // - **`beheer` eruit halen sluit de eigenaar buiten** zodra hij een keer
  //   vanuit het buitenland inlogt: het landfilter geldt dan ook voor hem.
  // - **`.*\\..*` houdt `robots.txt` en `sitemap.xml` buiten de poort**, en
  //   dat hoort zo: een zoekmachine moet die altijd kunnen lezen.
  matcher: "/((?!api|beheer|_next|_vercel|.*\\..*).*)",
};
