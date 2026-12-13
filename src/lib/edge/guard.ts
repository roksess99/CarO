import { classify, type Visitor } from "@/lib/edge/bots";
import { withinLimit, type RateLimit } from "@/lib/limit";

/**
 * De poortwachter: wie mag er door naar de winkel?
 *
 * ---------------------------------------------------------------------------
 * WAAROM DIT BESTAAT — GEMETEN 2026-12-09
 * ---------------------------------------------------------------------------
 *
 * Op 8 en 9 december liep er een botaanval over caroparts.nl: 60.300
 * verzoeken in 24 uur, tegen een normaal dagvolume van ruim zesduizend. Dat
 * kostte twee dingen tegelijk.
 *
 * **Geld.** Elke productpagina deed één aanroep op het `distributors`-adres
 * van de groothandel, en dat is het énige adres waar Alzura per verzoek voor
 * rekent: één cent. In het logboek van de leverancier staan 1.684 van die
 * aanroepen over 2,5 dag, allemaal vanaf ons eigen serveradres — € 16,84,
 * precies de post die de beheerder zag.
 *
 * **De koppeling zelf.** Elke productpagina deed daarnaast een `/items`-vraag.
 * Bij tienduizenden paginaweergaven gaat dat ver over de 100 verzoeken per
 * minuut die wij mogen; Alzura meldde dat hun servers en database omvielen en
 * blokkeerde het account.
 *
 * ---------------------------------------------------------------------------
 * WAT DEZE POORT WEL EN NIET IS
 * ---------------------------------------------------------------------------
 *
 * Dit is een drempel, geen muur. Hij telt in het geheugen van dit proces: bij
 * een herstart begint hij opnieuw, en op twee instanties telt elke instantie
 * apart. Wie genoeg IP-adressen heeft komt er sowieso langs.
 *
 * **Daarom is dit niet de voorziening die de kosten begrenst.** Dat doet
 * `lib/catalog/budget.ts`, met een dagteller in de database. Die staat er
 * juist omdat deze poort te omzeilen is.
 */

/**
 * Hoeveel een gewone bezoeker mag aan paginaladingen en acties (POST), **zonder**
 * de achtergrondverzoeken van `next/link` (zie hieronder). Ongewijzigd op 100:
 * de diagnose wijst naar de prefetch en niet naar deze grens.
 */
const BEZOEKER_PER_MINUUT: RateLimit = {
  bucket: "poort-minuut",
  max: 100,
  windowMs: 60_000,
};

/**
 * De prefetch van `next/link`, apart geteld. VERMOEDELIJKE OORZAAK 2026-12-13, lokaal nagebootst en nog niet
 * op de live site gemeten: een Nederlandse bezoeker kreeg na drie of vier klikken "Te veel verzoeken".
 * Elke pagina bevat tientallen links en Next haalt de zichtbare vooraf op,
 * dus één paginaweergave kan tientallen verzoeken kosten (niet geteld) — en die telden mee op
 * dezelfde 100 per minuut als een echte klik.
 *
 * Niet vrijgesteld maar ruimer: de header is door een script na te maken,
 * dus zonder eigen teller zou "prefetch" een achterdeur zijn. Wat achter de
 * poort ligt blijft beschermd door het dagbudget en het plafond op
 * leveranciersaanroepen.
 */
const PREFETCH_PER_MINUUT: RateLimit = {
  bucket: "poort-prefetch-minuut",
  max: 300,
  windowMs: 60_000,
};

const PREFETCH_PER_UUR: RateLimit = {
  bucket: "poort-prefetch-uur",
  max: 3_000,
  windowMs: 60 * 60_000,
};

/**
 * En hoeveel per uur. Dit is de grens die de aanval van 9 december gestopt
 * zou hebben (ruim 2.500 per uur) — **maar alleen voor verzoeken die om HTML
 * vragen of een POST zijn.** Een script dat een brede `Accept` stuurt valt in de
 * achtergrondteller en mag 3.000 per uur. Wat dan nog beschermt is het
 * plafond op leveranciersaanroepen en het dagbudget, niet deze poort.
 */
const BEZOEKER_PER_UUR: RateLimit = {
  bucket: "poort-uur",
  max: 1_500,
  windowMs: 60 * 60_000,
};

/**
 * Een zoekmachine crawlt rustiger dan een mens klikt, maar urenlang door.
 * Daarom per minuut strenger en per uur ruimer.
 */
const ZOEKMACHINE_PER_MINUUT: RateLimit = {
  bucket: "poort-bot-minuut",
  max: 30,
  windowMs: 60_000,
};

const ZOEKMACHINE_PER_UUR: RateLimit = {
  bucket: "poort-bot-uur",
  max: 1_200,
  windowMs: 60 * 60_000,
};

/**
 * Zonder user-agent: geen mens. Niet weigeren — een monitoringdienst van de
 * hostingpartij kan er ook zo uitzien — maar wel op een handvol verzoeken
 * houden.
 */
const NAAMLOOS_PER_MINUUT: RateLimit = {
  bucket: "poort-naamloos",
  max: 10,
  windowMs: 60_000,
};

/**
 * Het land van de bezoeker, zoals de CDN het doorgeeft.
 *
 * **Welke header dat is, weten we niet van tevoren.** Hostinger documenteert
 * het niet en wij kunnen het hier niet meten; daarom staan de gangbare namen
 * allemaal in de lijst. Staat er géén van, dan blokkeert deze code niets —
 * fail open, want een CDN die morgen een andere headernaam kiest mag niet de
 * hele winkel dichtzetten. Het landfilter in het paneel van Hostinger doet
 * dan het echte werk; dit is de tweede sluis.
 *
 * **NA DE DEPLOY CONTROLEREN.** Zet `CARO_GEO_HEADER` in `.env` zodra je weet
 * welke het is; dan staat het vast in plaats van geraden.
 */
const GEO_HEADERS = [
  "cf-ipcountry",
  "x-geo-country",
  "x-country-code",
  "x-client-geo-country",
  "cloudfront-viewer-country",
  "x-vercel-ip-country",
];

/**
 * Welke landen er binnen mogen.
 *
 * **Houd dit gelijk aan het landfilter in het paneel van Hostinger.** Twee
 * lijsten die uiteenlopen geven het verwarrendste soort storing: de CDN laat
 * iemand door en de winkel weigert hem alsnog. Daarom staat het hier als
 * omgevingsvariabele — dan is bijstellen één regel in `.env` plus een
 * herstart, en hoeft er niets opnieuw gebouwd te worden.
 *
 * **Nederland en de Verenigde Staten** (winkelkeuze van de eigenaar
 * 2026-12-10). De VS staat erbij voor Googlebot en Bingbot, die vanaf
 * Amerikaanse adressen crawlen. Daar hoort één waarschuwing bij, en die is
 * geen mening maar waar het botverkeer vandaan komt: **de grote cloudpartijen
 * staan ook in de VS**, dus dit zet de deur open voor precies de
 * infrastructuur waar scrapers op draaien. De zoekmachine-uitzondering
 * hieronder deed hetzelfde werk zonder die bijwerking.
 *
 * Gevolg voor de rest van dit bestand: **het landfilter draagt nu weinig.**
 * Wat de winkel overeind houdt zijn de snelheidsrem hieronder en het plafond
 * op leveranciersaanroepen in `lib/catalog/throttle.ts`.
 */
const TOEGESTANE_LANDEN = new Set(
  (process.env.CARO_ALLOWED_COUNTRIES ?? "NL,US")
    .split(",")
    .map((land) => land.trim().toUpperCase())
    .filter((land) => land.length === 2),
);

export type Oordeel =
  | { toegang: "door" }
  | { toegang: "geweigerd"; status: 403 | 429; reden: string };

interface Verzoek {
  userAgent: string | null;
  /**
   * Een achtergrondverzoek van `next/link` (prefetch of soft-navigatie): een
   * GET zonder `text/html` in `Accept`. Een POST (Server Action) is dat nooit:
   * die kost de leverancier tot vier aanroepen en blijft op de strenge teller.
   */
  prefetch: boolean;
  /** Adres van de bezoeker; alleen om te tellen, het wordt nergens bewaard */
  adres: string;
  land: string | null;
}

export function readVisitor(headers: Headers, method = "GET"): Verzoek {
  const vast = process.env.CARO_GEO_HEADER;
  const namen = vast ? [vast.toLowerCase()] : GEO_HEADERS;
  let land: string | null = null;
  for (const naam of namen) {
    const waarde = headers.get(naam)?.trim().toUpperCase();
    // "XX" en "T1" zijn wat CDN's teruggeven voor "onbekend" en Tor; die
    // tellen als geen antwoord, niet als een land dat we afwijzen.
    if (waarde && waarde.length === 2 && waarde !== "XX" && waarde !== "T1") {
      land = waarde;
      break;
    }
  }

  
  // **De RSC-headers zijn hier weg**: Next haalt `rsc`, `next-router-prefetch`
  // en `?_rsc=` eruit vóór `proxy.ts` het verzoek ziet (lokaal gemeten
  // 2026-12-13). `Accept` blijft wél staan, en dát onderscheidt de twee: een
  // paginalading vraagt om `text/html`, een prefetch of soft-navigatie van
  // `next/link` niet. Dit is een bewering van de client, net als de
  // user-agent — daarom een eigen, begrensde teller en geen vrijstelling.
  const prefetch =
    method === "GET" && !(headers.get("accept") ?? "").includes("text/html");

  return {
    userAgent: headers.get("user-agent"),
    prefetch,
    adres:
      headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      headers.get("x-real-ip") ||
      "onbekend",
    land,
  };
}

export function guard(verzoek: Verzoek): Oordeel {
  const soort: Visitor = classify(verzoek.userAgent);

  if (soort === "scraper") {
    return { toegang: "geweigerd", status: 403, reden: "scraper" };
  }

  // Het landfilter geldt niet voor zoekmachines: die crawlen vanuit de VS en
  // Ierland, en zonder hen staat de winkel niet meer in Google. Dat ze zich
  // met een verzonnen user-agent kunnen voordoen is bekend en ondervangen —
  // de snelheidsrem hieronder geldt voor hen onverkort, en is strenger per
  // minuut dan die voor een mens.
  // Een lege lijst betekent "geen landfilter" en niet "niemand mag binnen".
  // Dat is dezelfde fail-open-keuze als bij een ontbrekende landheader: een
  // tikfout in `.env` mag de winkel niet sluiten.
  if (
    soort !== "zoekmachine" &&
    verzoek.land !== null &&
    TOEGESTANE_LANDEN.size > 0 &&
    !TOEGESTANE_LANDEN.has(verzoek.land)
  ) {
    return { toegang: "geweigerd", status: 403, reden: `land:${verzoek.land}` };
  }

  if (soort === "naamloos" && !withinLimit(verzoek.adres, NAAMLOOS_PER_MINUUT)) {
    return { toegang: "geweigerd", status: 429, reden: "naamloos-tempo" };
  }

  // Een zoekmachine prefetcht niet; wie het toch meestuurt blijft op de
  // strenge zoekmachineteller.
  const bezoekerMinuut = verzoek.prefetch ? PREFETCH_PER_MINUUT : BEZOEKER_PER_MINUUT;
  const bezoekerUur = verzoek.prefetch ? PREFETCH_PER_UUR : BEZOEKER_PER_UUR;
  const perMinuut = soort === "zoekmachine" ? ZOEKMACHINE_PER_MINUUT : bezoekerMinuut;
  const perUur = soort === "zoekmachine" ? ZOEKMACHINE_PER_UUR : bezoekerUur;

  // **Beide tellers lopen altijd.** Eerst de uurteller en dan pas afwijzen:
  // zou je bij een volle minuutteller de uurteller overslaan, dan kan een
  // aanvaller zijn uurbudget eindeloos uitsmeren door hard genoeg te duwen.
  const minuutOk = withinLimit(verzoek.adres, perMinuut);
  const uurOk = withinLimit(verzoek.adres, perUur);
  const achtervoegsel = verzoek.prefetch ? "-prefetch" : "";
  if (!minuutOk) {
    return { toegang: "geweigerd", status: 429, reden: `tempo${achtervoegsel}` };
  }
  if (!uurOk) {
    return { toegang: "geweigerd", status: 429, reden: `uurtempo${achtervoegsel}` };
  }

  return { toegang: "door" };
}
