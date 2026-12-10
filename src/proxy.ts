import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { RENAMED_CATEGORY_SLUGS } from "./lib/catalog/category-labels";
import { guard, readVisitor } from "./lib/edge/guard";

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

export default function proxy(request: NextRequest) {
  // **De poortwachter staat vóór alles.** Een geweigerd verzoek mag geen
  // omleiding, geen taalkeuze en geen pagina kosten — en vooral geen aanroep
  // bij de groothandel, want dat is wat de botaanval van 9 december duur
  // maakte (@docs/DECISIONS.md #47).
  const oordeel = guard(readVisitor(request.headers));
  if (oordeel.toegang === "geweigerd") {
    return weiger(oordeel.status, oordeel.reden);
  }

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
