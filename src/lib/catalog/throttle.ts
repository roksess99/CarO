/**
 * Het plafond op álle aanroepen bij de groothandel.
 *
 * ---------------------------------------------------------------------------
 * WAAROM DIT ER NAAST DE POORT EN HET BUDGET STAAT
 * ---------------------------------------------------------------------------
 *
 * Er waren na de botaanval van 8-9 december twee dingen kapot, en maar één
 * ervan ging over geld (@docs/DECISIONS.md #47):
 *
 * 1. **De rekening.** Elke productpagina deed een betaalde `distributors`-
 *    aanroep. Dat is dichtgezet met het dagbudget in `budget.ts`.
 * 2. **Het account.** Alzura blokkeerde ons omdat hún servers en database
 *    omvielen. Dat waren niet de betaalde aanroepen maar de gewone
 *    `/items`-vragen: wij mogen er honderd per minuut doen voor de héle
 *    winkel, en tienduizenden paginaweergaven gaan daar ver overheen.
 *
 * **De poort in `proxy.ts` lost dat tweede niet op, en dat is geen
 * tekortkoming maar een rekenfout die het waard is op te schrijven.** Die
 * telt pagináverzoeken, en één verzoek is niet één aanroep:
 *
 * | Eén verzoek aan | Aanroepen bij Alzura |
 * |---|---|
 * | Een productpagina | 1 |
 * | De zoeksuggesties (`components/search/actions.ts`) | **4** — alle vier de families |
 * | Het Olie/Filters-menu (`components/catalog/actions.ts`) | 3 of meer |
 *
 * Honderd verzoeken per minuut mag van de poort. Honderd zoekopdrachten zijn
 * vierhonderd aanroepen — viermaal wat de leverancier toestaat, vanaf één
 * machine. Dit bestand is de enige plek waar dat niet meer kan, want hier
 * komt élke aanroep langs, ongeacht welke pagina of actie hem veroorzaakte.
 *
 * ---------------------------------------------------------------------------
 * WAT HET NIET AFKNIJPT: EEN ANTWOORD UIT DE CACHE
 * ---------------------------------------------------------------------------
 *
 * Dit is de val die dit plafond onbruikbaar zou maken als je hem mist. De
 * provider roept `fetch()` aan met `next: { revalidate }`, en Next serveert
 * dat antwoord meestal uit zijn eigen cache zónder dat er een verzoek de deur
 * uit gaat. Zou het plafond die meetellen, dan remde het bij normale drukte
 * op verkeer dat de leverancier nooit bereikt — een warme homepage zou de
 * winkel afknijpen terwijl Alzura niets merkt.
 *
 * **Daarom wordt een plek eerst genomen en teruggegeven zodra blijkt dat het
 * antwoord uit de cache kwam.** Dat blijkt uit de duur: GEMETEN op het echte
 * account duurt een aanroep bij Alzura 0,7 tot 7,7 seconden (`warm.ts`,
 * @docs/DECISIONS.md #32), terwijl een complete *pagina* uit de cache 0,085 s
 * kostte — de `fetch` daarbinnen dus een fractie daarvan. Alles onder
 * `UIT_CACHE_MS` kan onmogelijk een heenweg naar Duitsland geweest zijn.
 *
 * Gaat de leverancier ooit onder die grens antwoorden, dan telt dit plafond te
 * weinig. Dat is de onveilige kant, dus die grens is laag gezet en staat
 * hier met zijn meting erbij in plaats van als rond getal.
 */

/**
 * Hoeveel aanroepen per minuut de hele winkel samen mag doen.
 *
 * Alzura staat er honderd toe. Tachtig laat ruimte voor de controle in
 * `health.ts` (die hier bewust buiten valt, zie onderaan) en voor het feit
 * dat wij en zij de minuut niet op dezelfde seconde laten beginnen.
 *
 * Dit knijpt bij normaal gebruik niets af. De nachtelijke prijsmeting loopt
 * op zo'n 36 per minuut (`snapshot.ts`), het warmrondje op 30 (`warm.ts`), en
 * een bezoeker kost er een handvol per pagina.
 */
export const MAX_PER_MINUUT = 80;

const VENSTER_MS = 60_000;

/**
 * Hoe lang een aanroep hoogstens op zijn beurt wacht.
 *
 * Wachten is beter dan weigeren: de nachtelijke taak heeft alle tijd, en een
 * bezoeker die een halve seconde langer wacht merkt er weinig van naast de
 * seconden die de leverancier zelf kost. Maar het mag niet onbegrensd, anders
 * is een trage winkel het nieuwe probleem.
 */
const MAX_WACHT_MS = 3_000;

/**
 * Hoeveel aanroepen er tegelijk mogen staan wachten.
 *
 * Zonder deze grens is het plafond zelf een aanvalsvlak: duizend verzoeken
 * die elk drie seconden wachten houden duizend verbindingen open. Daarboven
 * wordt er niet gewacht maar meteen geweigerd.
 */
const MAX_WACHTRIJ = 60;

/** Onder deze duur kan het antwoord niet van de leverancier zijn gekomen */
const UIT_CACHE_MS = 100;

/**
 * Hoe vaak een wachter kijkt of er plek is.
 *
 * **Dit stond er eerst niet in, en dat was fout.** Een wachter rekende uit
 * wanneer de oudste aanroep uit het venster zou vallen en sliep dat hele
 * stuk in één keer. Een plek die ondertussen vrijkwam — doordat een ander
 * antwoord uit de cache kwam en zijn plek teruggaf — zag hij dus pas aan het
 * eind van zijn wachttijd. GEMETEN: plek vrij na 1 s, wachter pakte hem na
 * 3,0 s. Voor de nachtelijke prijsmeting zou dat betekenen dat élke
 * afgeremde aanroep de volle drie seconden kost in plaats van de paar
 * honderd milliseconden die hij echt moet wachten.
 *
 * Vijftig milliseconden is bij hoogstens `MAX_WACHTRIJ` wachters een paar
 * duizend timers over drie seconden — niets, en veel goedkoper dan een
 * wachtrij met meldingen die hetzelfde doet.
 */
const KIJK_INTERVAL_MS = 50;

/** De tijdstippen van de aanroepen in het lopende venster */
const venster: number[] = [];
let wachtend = 0;

const rust = (ms: number) => new Promise((klaar) => setTimeout(klaar, ms));

function opruimen(now: number): void {
  while (venster.length > 0 && now - venster[0] >= VENSTER_MS) venster.shift();
}

/**
 * Vraag een plek binnen het plafond. `false` betekent: niet bellen.
 *
 * De aanroeper hoort dat te behandelen als "de leverancier antwoordde niet" —
 * een lege lijst, geen foutpagina. Dat is dezelfde afspraak die de adapter al
 * had voor een kapotte categorie (@docs/DECISIONS.md #26).
 */
export async function supplierSlot(): Promise<boolean> {
  const deadline = Date.now() + MAX_WACHT_MS;

  for (;;) {
    const now = Date.now();
    opruimen(now);

    if (venster.length < MAX_PER_MINUUT) {
      venster.push(now);
      return true;
    }
    if (now >= deadline || wachtend >= MAX_WACHTRIJ) return false;

    // Wachten tot de oudste aanroep uit het venster valt, maar nooit voorbij
    // de deadline en nooit langer dan één kijkronde — zie `KIJK_INTERVAL_MS`
    // voor waarom dat laatste er moet staan. De vijf milliseconden erbij
    // voorkomen dat we precies op de grens wakker worden en nog een ronde
    // moeten draaien.
    const vrij = venster[0] + VENSTER_MS - now + 5;
    wachtend += 1;
    try {
      await rust(Math.min(vrij, deadline - now, KIJK_INTERVAL_MS));
    } finally {
      wachtend -= 1;
    }
  }
}

/**
 * Geef een plek terug omdat het antwoord uit de cache kwam.
 *
 * Welk tijdstip er uit het venster gaat maakt niet uit: dit is een teller en
 * geen boekhouding, dus één plek terug is één plek terug. Het nieuwste gaat
 * eruit, want dat is in de praktijk die van de aanroeper zelf.
 */
export function releaseSupplierSlot(): void {
  venster.pop();
}

/**
 * Bel de leverancier binnen het plafond.
 *
 * Geeft `null` als er geen plek was. Kwam het antwoord uit de cache van Next
 * — te zien aan de duur — dan gaat de plek meteen terug de pot in.
 *
 * **`health.ts` loopt hier bewust niet langs.** Dat is één goedkope aanroep
 * per API per vijf minuten, en hij moet juist kunnen antwoorden als het
 * plafond vol zit: anders meldt het dashboard "de leverancier is onbereikbaar"
 * terwijl het onze eigen rem is. Een gezondheidscontrole die meeloopt in wat
 * hij controleert, meet zichzelf.
 */
export async function throttledFetch(
  url: URL | string,
  init: RequestInit & { next?: { revalidate: number } },
): Promise<Response | null> {
  if (!(await supplierSlot())) return null;

  const begin = Date.now();
  try {
    const response = await fetch(url, init);
    if (Date.now() - begin < UIT_CACHE_MS) releaseSupplierSlot();
    return response;
  } catch (error) {
    // Dezelfde maat als hierboven, om dezelfde reden: wat binnen een
    // tiende seconde stukliep (DNS, geweigerde verbinding) is nooit bij de
    // leverancier geweest en hoeft dus geen plek te kosten. Een aanroep die
    // ná seconden sneuvelt — een time-out — telt wél: die heeft daar werk
    // gekost.
    if (Date.now() - begin < UIT_CACHE_MS) releaseSupplierSlot();
    throw error;
  }
}

/** Voor het dashboard: hoe vol zit het plafond nu? */
export function supplierLoad(): { used: number; max: number } {
  opruimen(Date.now());
  return { used: venster.length, max: MAX_PER_MINUUT };
}
