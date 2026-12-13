# Openstaande beslissingen — CarO

Zolang een beslissing hier op OPEN staat: **niet gokken, vragen.**

---

## 1. Onderdelen-catalogus API — VASTGESTELD → Tyre24/ALZURA

Besloten 2026-08-06: **Tyre24 / ALZURA**. Sinds 2026-09-06 zijn dat twee API's
van dezelfde leverancier, elk met een eigen token:

| API | Families | Documentatie |
|---|---|---|
| Products v1.3 | banden, velgen, toebehoren | docs/api/TYRE24.md |
| Wearparts v1.6 | onderdelen, kenteken → auto | docs/api/WEARPARTS.md |

Beide zijn marketplaces met groothandels; bestellen via de API (dropship) kan
bij allebei.

**Afgerond 2026-08-07** — de adapter draait op de live API:
- [x] API-token geregeld → `TYRE24_API_TOKEN`
- [x] NL base path geverifieerd: `/nl/nl/rest/v13/products`
- [x] `productAreaId` bepaald via `GET /areas` — zie beslissing #7 hieronder

---

## 7. Welk assortiment verkopen we? — GROTENDEELS OPGELOST 2026-09-06

**Onderdelen draaien niet langer op product area 3.** Die area kon alleen
exacte OE-nummers zoeken en was niet actief op het NL-platform; de
Wearparts-API v1.6 kan wél bladeren én zoeken op naam, in het Nederlands.
Zie docs/api/WEARPARTS.md.

| Familie | Bron |
|---|---|
| Onderdelen | Wearparts v1.6, `TYRE24_WEARPARTS_TOKEN` |
| Banden, velgen, toebehoren | Products v1.3, `TYRE24_API_TOKEN` |

De drie blokkades die hieronder bij area 3 staan (niet actief op nl, alleen
OE-zoeken, `agreementNeeded`) gelden daarmee niet meer voor de catalogus. Voor
het plaatsen van bestellingen is de overeenkomstenvraag nog wel open — dat is
fase 4.

### Oorspronkelijke analyse (2026-08-07)

Gemeten op het echte account (docs/api/TYRE24.md): **er is geen area met nieuwe
auto-onderdelen.** Beschikbaar is:

| Optie | Wat | Voordeel | Nadeel |
|---|---|---|---|
| **Banden** (area 6, NL) | 11 categorieën, 1.567 items in Auto/SUV, 191 merken | Direct werkend op het NL-platform, nieuw product, goede marges | De shop heet "CarO Onderdelen" en is als onderdelenshop opgezet |
| **Gebruikte onderdelen** (area 10, DE) | 31 categorieën met OEN-nummers en foto's | Echte auto-onderdelen, past bij het merkverhaal | Tweedehands (andere garantie/herroeping), Duitse categorienamen, `stock: 1` per artikel |
| **Beide** | Banden + gebruikte onderdelen | Breedste aanbod | Twee areas betekent twee provider-instanties en gemengde UX |
| **Nieuwe onderdelen** | area 3 (`oe`) laten activeren, of andere leverancier | Wat oorspronkelijk bedoeld was | Vereist actie van Tyre24 of een tweede leverancier |

**Achterhaald**: er stond hier een tijdelijke `TYRE24_PRODUCT_AREA_ID`. De
areas staan sinds 2026-08-07 in `src/lib/catalog/families.ts` en onderdelen
komen sinds 2026-09-06 helemaal niet meer uit een productArea.

### Vastgesteld 2026-09-05: toebehoren-categorieën beperkt

Area 1 had geen allowlist en toonde daardoor **"LKW Ausstattung & Zubehör"**
— vrachtwagen, terwijl dat hierboven expliciet is uitgesloten — plus de
werkplaats-, gereedschap- en werkkledingcategorieën, vlak nadat gereedschap uit
het assortiment is gehaald. De lijst staat nu in `assortment.ts`:

| Wel | Niet |
|---|---|
| Wiel- en bandenaccessoires, auto-uitrusting, tweewieler, accu's, verlichting, oliën, autoverzorging, smart repair, bevestiging, schuren/lakken | LKW, Rund um die Werkstatt, Werkzeuge & Maschinen, Arbeitsbekleidung, Arbeitsschutz |

**Let op bij het uitbreiden van de allowlist:** area 1 heeft een categorieboom van drie niveaus. Een artikel draagt zijn blad-categorie ("Reifenreparaturkörper", id 944), niet de hoofdcategorie uit de navigatie. Toetsen op de hoofd-id alleen liet daar élk artikel afvallen — de toebehoren-pagina stond een dag leeg. `allowedCategoryIds()` in de provider loopt de boom af en verzamelt ook alle onderliggende ids.

**Categorienamen worden vertaald.** Tyre24 levert ze in de taal van het
platform (Nederlands voor banden en velgen, Duits voor toebehoren), dus een
Engelse bezoeker las "Rad & Reifenzubehör". De koppeling area+id → vertaalsleutel
staat in `src/lib/catalog/category-labels.ts`, en `localizeCategories()` past
hem toe vlak achter de provider — zo zijn navigatie, kruimelpad, tegels en
koppen overal gelijk.

### Vastgesteld 2026-09-11: geen filters op eigenschap bij onderdelen

De Wearparts-API kan het wél — `/articles` geeft facetten per eigenschap en
`filter[attr_100]=Vooras` werkt (meetreeks in @docs/api/WEARPARTS.md). Het
heeft een dag in de shop gestaan en is er bewust uit gehaald:

- de koppen zijn leveranciersjargon ("Schokdemper bevestigingstype: Oog
  bovenaan"), een keuze voor een monteur en niet voor wie een onderdeel voor
  zijn eigen auto zoekt — en de lijst past sowieso al op die auto;
- filteren verbergt artikelen die wél passen. Van 261 remblokken hebben er
  116 een `Inbouwplaats`; filteren op "Vooras" toont er 82 en laat de 145
  zonder waarde weg. Dat is ontbrekende fabrikantsdata, maar het leest als
  "meer is er niet".

**De eigenschappen blijven bij de artikelgegevens op de productpagina staan.**
Vergelijken kan dus nog steeds, voorselecteren niet.

### Uitzondering 2026-09-17: motorolie krijgt wél drie filters

De eigenaar vroeg om filters op **inhoud, merk en viscositeit** bij motorolie.
Dat botst met de regel hierboven, dus eerst gemeten of de twee bezwaren daar
ook gelden — vier auto's, 57 tot 389 flessen per auto:

| Filter | Bron | Dekking |
|---|---|---|
| Merk | `brandName` | 100% |
| Inhoud | `attr_423` "Inhoud [liter]" | 100% |
| Viscositeit | `attr_2467` + `attr_1054` | 99% |

**Geen van beide bezwaren houdt hier stand.** Het tweede (filteren verbergt
artikelen zonder waarde) verdwijnt bij honderd procent dekking. Het eerste
(leveranciersjargon) ook: 1 liter, 5W-30 en het merk staan letterlijk op de
fles die de klant in zijn hand heeft. En de nood is groter dan elders —
zonder filter liggen er 389 flessen door elkaar, van 1 liter tot een vat van
208 liter, en dan is er niet in te winkelen.

De regel blijft dus staan; motorolie is een gemeten uitzondering. Wil je er
een groep bij zetten, dan is de volgorde: eerst de dekking meten, dan pas het
id in `FILTERABLE_GROUPS` (`src/lib/catalog/part-filters.ts`).

**Het filteren gebeurt in de shop, niet bij de leverancier**, en dat is geen
luiheid. Viscositeit zit onder twee attribuut-ids waarvan er één niet in de
facetten voorkomt; filteren via de API laat die artikelen stil vallen (op één
auto 21 van de 297). Bijkomend voordeel: één ongefilterde vraag bedient élke
filtercombinatie, dus het kost geen extra verzoeken en de aantallen achter de
opties kloppen. Meetreeks in @docs/api/WEARPARTS.md.

### TERUGGEDRAAID 2026-09-21: filters bij onderdelen komen terug

De eigenaar kreeg de melding dat er op `/nl/onderdelen/oliefilter-543` en
`/nl/onderdelen/remschijf-569` geen filters meer stonden, en vroeg om merk en
passing (vooras/achteras) terug — **overal waar het kan**, niet alleen bij
motorolie. Dat draait de keuze van 2026-09-11 hierboven terug.

**Welke filters verschijnen bepaalt nu de data, niet een lijst met groep-ids.**
Een allowlist werkt niet: elk artikeltype heeft eigen attributen. De regels
staan in `usable()` in `src/lib/catalog/part-filters.ts`:

| Regel | Waarom |
|---|---|
| dekking ≥ 35% | Onder die grens is het leveranciersadministratie |
| alleen tekstwaarden | Getallen zijn maatvoering en horen bij de artikelgegevens |
| 2 tot 8 waarden | Eén optie filtert niets; meer is een lijst, geen keuze |
| merk en de bekende filters: geen bovengrens | Zie hieronder |

GEMETEN 2026-09-21 op carId 128598, en de grens valt precies in het gat:

| Remschijf (192 artikelen) | Dekking | Waarden | |
|---|---|---|---|
| Remschijftype | 100% | 5 | wel |
| Oppervlakte | 73% | 5 | wel |
| **Inbouwplaats** | **43%** | Vooras / Achteras | **wel** |
| Controleteken | 31% | 18 | niet |
| Remschijfdikte, Hoogte, Gewicht | 100–28% | getallen | niet |

**Het bezwaar van 2026-09-11 is niet verdwenen, het is zichtbaar gemaakt.**
Van 192 remschijven dragen er 82 een `Inbouwplaats`; wie op "Vooras" filtert
ziet er 42 en mist de 110 waarvoor de fabrikant het veld leeg liet. Elke
filtergroep telt nu hoeveel artikelen de eigenschap **niet** hebben
(`missingCount`) en het paneel zegt dat eronder: *"110 artikelen hebben dit
niet ingevuld en vallen weg als je hier filtert."* Verbergen doen we nog
steeds — anders filtert het filter niet — maar niet meer stilletjes.

Twee dingen die bij het bouwen bleken en allebei een regressie waren:

- **Merk viel weg.** GEMETEN: 124 oliefilters van 77 merken, 192 remschijven
  van 67 merken. Met een bovengrens van acht (en ook van veertig) verdween
  juist het filter waar de eigenaar als eerste om vroeg. Merk is geen
  eigenschap maar een naam en heeft daarom géén bovengrens — bij banden staan
  er 191 in de lijst.
- **"Inhoud" bij motorolie viel weg**, want die heeft elf waarden (1 tot 208
  liter). De filters die we bij naam kennen (viscositeit, inhoud) vallen nu
  ook buiten de bovengrens.

**Wat het kost, en wat dat weer oplost.** Elke onderdelencategorie haalt nu
300 artikelen op in plaats van 20, want zonder de hele lijst kloppen de
aantallen achter de filteropties niet. GEMETEN in het serverlog: zo'n antwoord
is 2,4 MB (motorolie) tot 4,0 MB (remblokken) — en **Next weigert alles boven
2 MB** ("items over 2MB can not be cached"). Elke paginaweergave haalde de
categorie dus opnieuw op, en juist filteren maakt veel weergaves: elke klik op
een optie is een nieuwe pagina.

Daarom houdt `wearparts-provider.ts` die lijsten vijf minuten in het geheugen
van de server, hoogstens drie categorieën tegelijk. GEMETEN op een koud
gestarte server: vier weergaven van dezelfde categorie met verschillende
filters kostten **één** call (5,8 s koud, daarna 0,7–1,0 s).

#### De passing staat boven het merk — winkelkeuze 2026-11-01

De eigenaar: *"bij remblokken, remschijven etc. waarbij je op inbouwplaats kan
filteren wil ik de inbouwplaats-filter als eerst tonen, daarna de merkfilter.
Pas de volgorde overal waar het kan."*

Dat is ook de volgorde waarin je een onderdeel kiest: eerst wélk onderdeel je
nodig hebt — vooras of achteras, en kies je daar verkeerd dan past het niet —
en pas daarna van wie. Het merk stond er alleen vooraan omdat het als eerste
in de lijst werd opgebouwd, niet omdat iemand dat zo bedacht had.

**De sortering gaat op de kop, niet op het attribuutnummer**, en dat is geen
voorkeur maar een meting. GEMETEN 2026-11-01 over alle 5410 koppen van
`/attributeNames`:

| Kop | Attribuut-ids |
|---|---|
| Inbouwplaats | **100, 9019, 9067, 9164, 9165** |
| Inbouwzijde | 9072 |
| Aspositie | 453, 9283 |

Op nummer toetsen zou dus vier van de vijf `Inbouwplaats`-varianten missen.
`part-filters.ts` groepeerde sowieso al op kop, precies omdat dezelfde
eigenschap bij de leverancier onder meerdere nummers binnenkomt.

Drie rangen, meer niet: **passing, dan merk, dan de rest in de volgorde die er
al was** (`panelRank`, stabiele sortering). Een volledige volgorde uitschrijven
zou betekenen dat elke nieuwe eigenschap van de leverancier er een plek bij
moet krijgen — en dat is precies wat dit hoofdstuk nergens doet: de data
bepaalt welke filters er zijn, niet een lijst.

GEMETEN in de browser op carId 128136, desktop én het uitklappaneel op 375px:

| Categorie | Volgorde |
|---|---|
| Remschijf | **Inbouwplaats** · Merk · Remschijftype · Oppervlakte |
| Remblok | **Inbouwplaats** · Merk |
| Schokdemper | **Inbouwplaats** · Merk · Inbouwtype · Bevestigingstype |
| Oliefilter | Merk — ongewijzigd, die heeft geen inbouwplaats |
| motorolie | Merk · Viscositeit · Inhoud · … — ongewijzigd |

**Waar het nog niet geldt, en dat is een vraag voor de eigenaar:** bij velgen
staat het merk ook bovenaan terwijl **Velgverbinding, Velgmaat en ET** bepalen
of een velg past. Dezelfde redenering zou daar dus dezelfde volgorde geven.
Dat is een aparte lijst (`filter-groups.ts`, een allowlist per area met de
volgorde erin) en het is niet gevraagd, dus het staat er nog zoals het stond.

---

### GEVONDEN 2026-09-25: een groep-id van de leverancier is geen sleutel

De eigenaar meldde vier dingen die op één oorzaak bleken te staan: in "meest
gezocht" stond een tegel **"Onderdelen 81"** waar de accu hoorde, bougie en
schokdemper heetten "Ontstekingsspoel- /eenheid" en "Vering", er stonden
tegels `Filter` en `smeermiddelen` die naar een tussenscherm leiden in plaats
van naar artikelen, en de knoppen **Olie** en **Filters** in de header gaven
op zijn auto **pagina niet gevonden**.

`src/lib/catalog/quick-links.ts` hield elf `assemblyGroupNodeId`s vast, met de
aantekening dat die op drie auto's gemeten en identiek waren. Dat laatste
klopt nog steeds — het zijn dezelfde nummers voor elke auto — maar **ze wijzen
niet meer naar wat er stond**. GEMETEN 2026-09-25, tien van de elf zitten er
één naast:

| In de lijst | Wat daar vandaag staat | Waar de groep nu staat |
|---|---|---|
| 543 Oliefilter | `Filter` (hoofdgroep) | 544 |
| 544 Luchtfilter | `Oliefilter` | 545 |
| 546 Interieurfilter | `Brandstoffilter` | 547 |
| 568 Remblok | `Schijfrem` (hoofdgroep) | 569 |
| 569 Remschijf | `Remblok` | 570 |
| 1371 motorolie | `smeermiddelen` (hoofdgroep) | 1372 |
| 653 Batterij Accu | `Onderdelen` | 654 |
| 947 Wisserblad / Rubber | `Wisserbladen / Toebehoren` (hoofdgroep) | 948 |
| 634 Bougie | `Ontstekingsspoel- /eenheid` | 635 |
| 774 Schokdempers | `Vering` | 775 |
| 269 Distributieriem | `Distributieriem` | 269 — de enige die klopt |

**Waarom niemand het zag.** De boom staat een dag in de cache. Op een auto die
al eens bezocht was stond de oude nummering er nog en klopte het scherm; op
een verse auto sloeg alles één op. Zelfde carId (115566), zelfde sessie, twee
verschillende antwoorden — de pagina las de gecachte boom, de controle een
verse.

Dit is het gevaarlijke soort fout: er gaat niets stuk, er komt geen
foutmelding, de tegel wijst gewoon naar een ander onderdeel. Alleen de
hoofdgroepen vielen op, want die hebben geen telling en leiden naar een
tussenscherm.

**De regel die eruit volgt: een nummer van de leverancier is een verwijzing,
geen sleutel.** De rij wordt nu op naam opgezocht in de boom die we tóch al
ophalen (`POPULAR_PART_GROUPS`), dus het kost geen verzoek extra en hij kan
niet meer stilletjes verschuiven. Hetzelfde geldt voor de hoofdgroepen achter
Olie en Filters.

**Let op het verschil met `src/lib/admin/part-kinds.ts`.** Díe nummers zijn
`genericArticleId`s — het soort artikel, niet de plek in de boom — en die zijn
wél stabiel. De prijsregels en de kortingen op soort onderdeel (#14, #17)
raakt dit dus niet.

Meegenomen, want het was dezelfde rij: de vier filtersoorten en de drie
vloeistoffen staan er nu los in, op verzoek van de eigenaar. Op een VW Polo 6
zijn dat dertien tegels (oliefilter, luchtfilter, brandstoffilter,
interieurfilter, remblok, remschijf, motorolie, remvloeistof, koelvloeistof,
accu, wisserblad, bougie, schokdemper) en geen enkele leidt nog naar een
tussenscherm.

### Vastgesteld 2026-09-17: een productgroep is een link, geen menu

Banden, velgen en toebehoren klapten op drie plekken uit naar hun
categorieën: de tegels op de homepage, de knoppen in de headerrij en de
lade onderaan op mobiel. Winkelkeuze van de eigenaar: **weg ermee**, een klik
opent meteen de familiepagina — zoals Onderdelen dat altijd al deed.

Dat kost niets, want de categorieën stáán op die pagina als filterrij, met de
producten er meteen onder. Het paneel zette de klant voor een tweede keuze
terwijl hij er al één had gemaakt.

Twee dingen die eraan vastzitten:

- **Olie en Filters blijven wél menu's.** Hun subgroepen hangen aan de
  gekozen auto (een Citroën C3 heeft er zeven onder `Filter`, een McLaren
  720S twee) en bestaan niet als pagina; er valt dus niets om naar door te
  linken.
- **Het scheelt vier categorielijsten per paginaweergave.** De layout haalde
  ze voor élke pagina op, alleen om die panelen te kunnen vullen. Dat is er
  nu uit — de homepage is de drukste pagina van de winkel.

### Vastgesteld 2026-09-05: welke filters de shop toont

De filterrespons van Tyre24 bevat tientallen groepen per categorie, waarvan het
merendeel onbruikbaar is voor een consument: "DA", "systeem", "RFID",
"aanwijzing" en "Inzet 2" hebben waarden als `1 | 3` — codes zonder betekenis
buiten hun eigen database. Daarom een allowlist per area in
`src/lib/catalog/filter-groups.ts`, in dezelfde geest als het assortimentsfilter.

| Area | Filters |
|---|---|
| 6 banden | merk, laadindex |
| 7 velgen | merk, steekcirkel, velgmaat, ET, max. draagvermogen, wielmontage |
| 1 toebehoren | merk, kleur, materiaal, maat |

Twee dingen die hiermee samenhangen:

- **Filterkoppen worden nu vertaald.** Behalve `manufacturer` gebruikt Tyre24
  de attribuutnáám als sleutel, in de taal van het platform — Nederlands voor
  banden en velgen, Duits voor toebehoren. Een Engelse bezoeker zag dus "Merk"
  en "Velgverbinding". De allowlist koppelt elke groep aan een vertaalsleutel
  onder `filters.labels`; onbekende groepen vallen terug op het API-label.
- **De filterwáárden blijven leveranciertaal.** "kegel", "kugel",
  "anthrazit matt": dat is vrije tekst van de groothandel en niet te vertalen
  zonder een eigen woordenlijst. Bij velgen zijn de waarden gelukkig maten en
  getallen.

Het merkveld bevat ook omschrijvingen in plaats van merken
("STAHLRAD OE QUALITÄT: ALCAR,KPZ,SÜDRAD,MWD"). Die worden eruit gefilterd:
een merknaam bevat geen dubbele punt of opsomming.

### Vastgesteld 2026-09-05: gereedschap en gebruikte onderdelen eruit

Winkelkeuze: CarO verkoopt **geen gereedschap (area 9) en geen gebruikte
onderdelen (area 10)** meer. Beide families zijn uit
`src/lib/catalog/families.ts` verwijderd, met hun tegels en vertalingen. De
URL's geven nu 404.

Er blijven vier families over: onderdelen (3), banden (6), velgen (7) en
toebehoren (1). Dat maakt het assortiment uitsluitend nieuw, wat het verhaal
over garantie en herroeping eenvoudiger houdt — bij tweedehands weegt de staat
waarin verkocht is mee, en dat vroeg om aparte voorwaardenteksten.

Beide areas waren hoe dan ook alleen op het DE-platform gevuld, dus met Duitse
categorienamen. De foto's in `public/categorieen/` voor deze twee zijn blijven
staan maar worden nergens meer gebruikt.

### Vastgesteld 2026-08-07: alleen auto's en tweewielers

CarO verkoopt uitsluitend voor personenauto's en tweewielers. Geen vrachtwagens,
landbouw, grondverzet of industrie. Afgedwongen in
`src/lib/catalog/assortment.ts` als **allowlist** — nieuwe categorieën uit de API
verschijnen dus niet automatisch in de shop.

| Verkopen we | Niet |
|---|---|
| Auto / SUV, Offroad, Transporter, Tweewieler, Quad / ATV, Kleine banden | Vrachtwagen, Landbouw, Grondverzet / MPT, Industrie, Overige |

"Overige" staat erbuiten omdat onbekend is wat erin zit. Wil je die erbij: eerst
de inhoud bekijken, dan toevoegen aan de allowlist.

Het filter zit in de provider (`fetchCategories` én `toPart`), zodat uitgesloten
categorieën ook niet via een directe URL bereikbaar zijn.

**Uitgezocht 2026-08-07 — nieuwe onderdelen bestaan wél**: area 3 heet
"Original-Ersatzteile" en levert echte artikelen (bewijs in docs/api/TYRE24.md).
Drie concrete blokkades, alle drie bij Tyre24:

1. **Area 3 is niet actief op het NL-platform** (wel op DE, deels AT).
2. **Zoeken kan alleen op OE-nummer** (`searchPrefix: "OEN"`,
   `searchableByCategory: false`) — de huidige categorie-navigatie werkt hier
   dus niet. Onderdelen vragen een zoek-gedreven winkelmodel.
3. **`agreementNeeded: true`** — B2B-overeenkomst per groothandel vereist
   voordat je kunt bestellen.

**Actie bij Tyre24**: (a) area 3 activeren op NL, (b) documentatie van de
TecDoc-voertuigzoek-API opvragen — die ontbreekt in de swagger en is de
ontbrekende schakel voor zowel onderdelen-navigatie als beslissing #6,
(c) uitzoeken welke overeenkomsten nodig zijn.

---

De adapter staat achter `src/lib/catalog/provider.ts`; zonder token valt hij terug
op de mock. Geen enkele andere plek in de code weet waar de data vandaan komt.

---

## 5. Prijsstrategie — VASTGESTELD 2026-08-07

**Btw**: `ek` (inkoop) is **exclusief** btw, `evp` (advies) is **inclusief**
btw. Wij tellen 21% op bij wat uit de inkoopprijs volgt, en laten de
adviesprijs ongemoeid.

**RECHTGEZET 2026-09-19.** Hier stond sinds 2026-08-07 dat allebei exclusief
btw waren en dat de klant dat bevestigd had. Dat klopte maar half, en de
eigenaar ving het zelf: *"wil je bij Alzura controleren of hun prijzen al
incl. btw zijn? anders doen we 2 keer btw."* De shop telde er inderdaad
nogmaals 21% bij op, dus elke prijs zonder prijsregel stond 21% te hoog.

Bewijs is een schermafdruk van het platform met de prijsdetails open: "Uw
netto EC € 23,38" en "marge € 11,62 **netto**" aan de inkoopkant, en aan de
verkoopkant "€ 76,00 voor 2 stuks / € 152,00 voor 4 stuks" onder het
onderschrift **"Prijs incl. BTW"**. Die € 38,00 per stuk is precies wat de API
als `evp_3` teruggeeft en waar onze shop € 45,98 van maakte. Het artikel is
herkenbaar aan de inkoopprijs van € 20,39 — exact het bedrag dat met 10%
opslag uit de shop kwam. Meetreeks in docs/api/TYRE24.md.

Een marktvergelijking leek het eerder nog de andere kant op te wijzen (onze
€ 45,98 tegen € 47 bij de goedkoopste Nederlandse concurrent), maar die test
kan de twee gevallen niet scheiden: € 38,00 is óók een normale winkelprijs.
**Een plausibiliteitstoets is geen meting** — dat is de les die hier hoort.

**Marge**: gemeten over 100 artikelen per familie ligt de adviesverkoopprijs
(`evp`) structureel boven de inkoopprijs (`ek`), en élk artikel heeft er een:

| Familie | Opslag evp t.o.v. ek (mediaan) | p25 – p75 |
|---|---|---|
| Banden | +66% | 64% – 69% |
| Velgen | +71% | 69% – 77% |
| Gebruikte onderdelen | +85% | 81% – 86% |
| Toebehoren | +395% | kleine artikelen, inkoop ~€1 |

**Gekozen regel**: we volgen de adviesprijs en zetten daar géén eigen opslag
bovenop. Die prijs is marktconform én levert al 66–85% brutomarge; er nog een
marge bovenop doen zou ons boven de markt prijzen. Als vangnet geldt een
**ondergrens van 25% op de inkoopprijs** (`CARO_MIN_MARGIN_PERCENT`), voor het
geval een adviesprijs ontbreekt of te dicht op de inkoop ligt.

Implementatie: `src/lib/pricing.ts`.

**ACHTERHAALD 2026-09-19 zodra de eigenaar een prijsregel instelt — zie #17.**
Hij bepaalt de opslag op de inkoopprijs nu zelf, per groep. De regel hierboven
blijft wél het gedrag zolang er voor een artikel géén regel staat, en de
meting van 66–85% blijft de maatstaf waar zijn percentage tegen afgezet
wordt.

---

## 8. Verzendkosten — VASTGESTELD 2026-08-07

| Wat | Waarde |
|---|---|
| Verzendkosten | **€ 7,45** |
| Gratis vanaf | **€ 100** |

Onderbouwing: onderzocht bij bekende NL/EU onderdelenshops — Winparts € 6,95,
Autodoc € 9,95 (gratis vanaf € 120). Gemiddelde € 8,45, wij gaan daar € 1
onder zitten. Tyre24 rekent óns € 6,90 per zending (gratis boven € 60
inkoopwaarde), dus het tarief dekt de kosten.

Implementatie: `src/lib/shipping.ts`. Zichtbaar in winkelwagen en checkout,
met "nog € X tot gratis verzending".

**Nog te doen bij livegang**: verzendkosten voor België/EU en eventuele
toeslagen voor pallets (banden/velgen kunnen als pallet verzonden worden —
de API heeft daar een `isPalletDelivery`-vlag voor die we nog niet gebruiken).

---

## 6. Fitment-koppeling: kenteken → passende onderdelen — OPGELOST 2026-09-06

**De Wearparts-API v1.6 levert de koppeling die hieronder als ontbrekend staat
beschreven.** `GET /vehicleByKey?keySystemType=1` zet een Nederlands kenteken
rechtstreeks om in een TecDoc-voertuig-id; `/category?carId=` geeft de
categorieboom van díe auto en `/articles?filter[carId]=` de onderdelen die
erop passen. Gemeten en werkend, zie docs/api/WEARPARTS.md.

Wat daarmee vervalt:

- de zoekbrug op merk en model voor onderdelen (die blijft voor velgen en
  toebehoren, want die families draaien nog op de Products-API);
- de RDW-omweg als *koppeling*. overheid.io blijft wel de bron voor wat de
  klant ziet — merk, model, brandstof, vermogen, APK — want dat leest
  vertrouwder dan de TecDoc-typenaam;
- de eerlijke melding "filteren werkt nog niet". Die is vervangen door
  `vehicle.fitmentReady`.

De oude analyse hieronder blijft staan als achtergrond bij de keuze.

---

### Deelbesluit 2026-09-17: de autokiezer staat nu óók op /mijn-auto

De eigenaar merkte op dat er bij het zelf kiezen van een auto nergens een
auto-id in de URL verscheen, en vroeg of merk en model niet via ALZURA
opgehaald konden worden.

**Dat gebeurde al.** De kiezer in de hero loopt sinds 2026-09-07 door dezelfde
TecDoc-boom als de kentekenzoeker (`/manufacturers` → `/modelSeries` →
`/vehicles`) en levert een echte `carId` — nagekeken in de browser: na een
keuze staat er `/nl/onderdelen?auto=115566` in de links.

**Waar het wél misging: `/nl/mijn-auto`.** Die pagina is de landingsplek van
de merkenlijst in de voettekst (`?merk=Audi`) en had helemaal geen kiezer. Wie
daar binnenkwam kreeg alleen een zoekopdracht op naam — geen `carId`, dus geen
passendheidscontrole en niets in de URL waar de onderdelencatalogus iets mee
kan. Een doodlopende weg, precies de klacht.

De kentekenzoeker én de merk/model/uitvoering-kiezer staan er nu bovenaan. De
tekstzoekresultaten blijven eronder staan voor velgen en toebehoren: die
families draaien op de Products-API en kennen geen `carId`.

### Oorspronkelijke analyse (2026-08-07) — kenteken → passende onderdelen

De kentekenzoeker (overheid.io/RDW, docs/api/OVERHEID-IO.md) levert merk, model,
motorgegevens en bouwjaar. Dat is **geen** koppeling naar passende onderdelen.

Om "past op jouw auto" echt waar te maken is een brug nodig van RDW-voertuig
naar TecDoc-voertuig-id. Opties:

| Optie | Voordeel | Nadeel |
|---|---|---|
| **Tyre24 TecDoc-velden** (`tecDocData`, `linkedTargetId`, `showTecDocVehicleSearch`) | Zit al in de API die we gebruiken | Onduidelijk of er een RDW→TecDoc-mapping bestaat; token nodig om uit te zoeken |
| **Tyre24 Alloys carID-flow** (merk → model → type) | Gedocumenteerd en werkend | Handmatige keuze door de klant, geen automatische match op kenteken; geldt voor velgen |
| **Losse TecDoc-licentie** met kenteken-lookup | Meest compleet | Kosten en contract |

**Actie zodra het Tyre24-token er is**: uitzoeken of `/items` te filteren is op
een TecDoc-voertuig-id, en of dat id uit RDW-gegevens (merk + type + variant +
uitvoering) te herleiden is.

**Tot dat vaststaat**: de gekozen auto wordt bewaard en getoond, met een
eerlijke melding dat filteren nog niet werkt. Niet doen alsof het al kan.

### Deelbesluit 2026-09-05: zoeken op merk en model — VASTGESTELD

Zolang de TecDoc-koppeling er niet is, voeden we de vrije-tekstzoekfunctie van
Tyre24 met merk en model. Staalvelgen dragen de auto in hun artikelnaam
("SF OPEL CORSA D, 6.0X15 ET39 5/110/65"), dus daar levert dat echte treffers.

De pagina `/nl/mijn-auto` (`/en/my-car`) toont het resultaat per familie, met
een terugvalladder van specifiek naar breed:

| Familie | Niveau | Waarom |
|---|---|---|
| Velgen | merk + model | Naam bevat merk én model |
| Toebehoren | alleen merk | "Autoschlüssel-Hülle für Opel" |
| Banden | geen | Geen voertuigrelatie; maat staat niet in RDW |
| Onderdelen | geen | Area 3 doorzoekt alleen exacte OE-nummers |

Drie dingen die je moet weten voor je dit uitbreidt:

- **De groothandel schrijft merken korter op.** "VOLKSWAGEN GOLF" geeft nul
  treffers, "VW GOLF" wel. De aliassen staan in
  `src/lib/catalog/vehicle-match.ts`; een ontbrekend alias is een stille
  lege pagina.
- **Bouwjaar is een verfijning, geen zeef.** Alleen namen met een leesbare
  periode ("(2011-)", "08.13-") worden erop gefilterd. Een naam als
  "SF VW GOLF VIII" heeft geen jaartal, dus die blijft staan — ook voor een
  Golf 7. Vandaar de disclaimer op de pagina.
- **Dit is geen fitment-garantie** en de UI zegt dat ook. Wordt de echte
  koppeling alsnog geleverd, dan vervangt die deze zoekbrug.

### Deelbesluit 2026-08-11: auto kiezen zonder kenteken — VASTGESTELD

De klant kan zijn auto nu ook opgeven via merk → model → bouwjaar, uit een
catalogus geoogst uit RDW open data (docs/api/VOERTUIGCATALOGUS.md). Dat is
dezelfde bron als de kentekenzoeker, dus beide routes leveren identieke merk-
en modelteksten op.

Twee commerciële voertuig-API's zijn hiervoor gemeten en afgevallen omdat het
Noord-Amerikaanse databases zijn: **carapi.dev** (advertentiefeed, 100
requests/maand gratis, geen foto's, geen NL-kenteken→VIN) en **carapi.app**
(echte catalogus, maar zonder Peugeot, Renault, Citroën, Opel, Škoda, SEAT en
Dacia). Bewijs staat in docs/api/VOERTUIGCATALOGUS.md.

**Dit lost #6 niet op.** De catalogus zegt wélke auto de klant heeft, niet
welke onderdelen erop passen. Ook bandenmaat zit er niet in: RDW open data
heeft die niet — gecontroleerd, de enige band-datasets gaan over rupsbanden.

**Autofoto's blijven onmogelijk** met de onderzochte bronnen: er is geen route
van een Nederlands kenteken naar een VIN, en de foto's van carapi.dev zijn
opnames van individuele advertentievoertuigen, niet van het model.

---

## 9. Beeldrechten categoriefoto's — OPGELOST 2026-10-13

**De vier previews zijn vervangen.** Het categorieraster draait sinds
2026-10-13 op vier CC0-foto's, met de herkomst per bestand in
`public/categorieen/BRONNEN.md`. Daarmee is het laatste stuk van dit hoofdstuk
dicht; de rij "meest gezocht" en het rooster eronder waren dat al.

**Wat de doorbraak was: de eerdere conclusie klopte niet voor dit geval.**
Hieronder staat, gemeten op 2026-10-11, dat vrije stockfotografie hier een dood
spoor is. Dat gold voor **specifieke onderdelen** — Openverse geeft nul
treffers voor interieurfilter, remblok en koelvloeistof. Deze vier tegels zijn
**generieke** onderwerpen (banden, velgen, een motorruimte, een auto-interieur)
en die zijn juist ruim voorzien: honderden CC0-treffers, 3000 tot 6000 px.
Dezelfde zoekmachine, een andere vraag. Hou dat onderscheid vast voordat je de
oude conclusie opnieuw citeert.

Drie dingen die bij de keuze de doorslag gaven, en die geen van alle over
auteursrecht gaan:

- **Geen handelsmerk in beeld.** Er kwamen genoeg CC0-foto's langs met een
  winkelpui van O'Reilly of een Hyundai-naaf. Auteursrechtelijk mag dat; een
  merk prominent in de hero van een webshop is een eigen risico.
- **Controleerbaarheid boven kwaliteit, tot op zekere hoogte.** Wikimedia
  Commons geeft de licentie rechtstreeks via zijn API terug en is daarmee de
  betere bron; het aanbod daar was voor drie van de vier onderwerpen te mager
  en de velgen droegen allemaal een merk. Het is rawpixel geworden.
- **Bij rawpixel kon de licentie niet bij de bron zelf nagekeken worden**: die
  pagina's staan achter een botcontrole en daar gaan we niet omheen. De
  licentie rust op het machineleesbare record van Openverse plus de
  landingspagina, en die vier links staan in BRONNEN.md om in een gewone
  browser af te tekenen. Dat is het resterende gaatje, en het is er een van
  dertig seconden.

### Wat er stond (de oorspronkelijke melding)

Het categorieraster op de homepage draaide op foto's in `public/categorieen/`.
Ze zijn aangeleverd als `istockphoto-{id}-612x612.jpg` — het **gratis
previewformaat** van iStock, bedoeld om te bladeren, niet voor publicatie.
Getty/iStock treedt hier actief tegen op.

De bestanden zijn inmiddels hernoemd naar `banden.jpg` en dergelijke, dus aan
de naam is de herkomst niet meer te zien. Aan de afmetingen wél — GEMETEN
2026-09-12:

| Bestand | Formaat |
|---|---|
| `banden.jpg` | 612 × 408 |
| `onderdelen.jpg` | 612 × 398 |
| `toebehoren.jpg` | 612 × 408 |
| `velgen.jpg` | 452 × 445 (bijgesneden) |

Drie van de vier zijn nog exact 612 px breed. Dat is het previewformaat, dus
het probleem staat er nog.

**Dit stond hier als "vóór livegang" en dat moment is gepasseerd**: de winkel
draait sinds 2026-09-10 op caroparts.nl, met deze previews op de homepage. Het
is daarmee geen openstaande voorbereiding meer maar een lopend risico, en het
is het enige punt in dit bestand dat geld kan kosten zonder dat er iets stuk
gaat.

Vervangen door gelicentieerde versies, of door beeld van Pexels, Unsplash of
Pixabay (die staan commercieel gebruik toe). De code verandert niet mee; het
zijn alleen vier bestanden. Noteer de herkomst per foto in
`public/categorieen/BRONNEN.md`.

Het raster heeft nu vier tegels — één per familie — en alle vier hebben een
foto. De losse categoriefoto's die nergens meer gebruikt werden (filters,
motor, remmen, verlichting, gereedschap, gebruikte onderdelen) zijn
2026-09-07 verwijderd. Een tegel toevoegen is één regel in
`src/lib/catalog/category-tiles.ts` plus een bestand.

### Beeld bij de onderdeelgroepen: eigen tekeningen — VASTGESTELD 2026-09-17

De eigenaar vroeg om een foto per categorie in de rij "meest gezocht". Die
bestaat niet: GEMETEN 2026-09-07 en opnieuw 2026-09-17 dragen **alleen de 33
hoofdgroepen** een `icon` van de leverancier; eindgroepen als Oliefilter,
Remblok, motorolie en Accu geen enkele.

Elf foto's inkopen zou elf licenties vragen, en dit punt staat hierboven juist
open omdat er al een licentieprobleem ligt. Daarom **lijntekeningen in
`currentColor`** (`src/components/catalog/group-icon.tsx`): eigen werk, dus
geen rechtenvraag, één bestand voor beide thema's, en leesbaar op de 24 pixels
die zo'n rij ervoor heeft — een foto van een remblok is op dat formaat een
grijze vlek. Een groep zonder tekening valt terug op de moer uit het
merkteken, zodat de rijen uitgelijnd blijven.

Wil de eigenaar er alsnog foto's in, dan is dat één map met bestanden en één
component; de keuze hierboven over beeldrechten geldt dan onverkort.

#### TERUGGEDRAAID 2026-10-11: er staan nu wél foto's

De eigenaar vroeg er opnieuw om, en de reden om het niet te doen bleek te
vervallen. **"Elf licenties" kost namelijk niets**: het zijn de productfoto's
van de groothandel, dezelfde die al op elke productkaart in deze winkel staan.
Ze komen niet uit het `icon`-veld van de categorie (dat bestaat bij eindgroepen
nog steeds niet) maar uit de artikelen zelf.

Alle veertien groepen hebben er een, in `public/onderdelen/` met de
koppeling in `lib/catalog/group-photos.ts`; de herkomst per bestand staat in
`public/onderdelen/BRONNEN.md`. De lijntekeningen blijven als terugval voor
een groep die er geen heeft.

**De schokdemper was de lastigste en leverde de bruikbaarste les op.** Vijf
wegen door de API gaven niets — zoeken geeft alleen beschermkappen,
`filter[genericArticleId]=854` geeft HTTP 500, en een directe vraag om knoop
775 gaf nul artikelen terwijl de tegel er 86 toonde. De categoriepagina van
diezelfde knoop toonde ze wél. **De adapter van de winkel krijgt uit deze API
dus iets wat een rechtstreekse vraag met dezelfde parameters niet krijgt**;
dat verschil staat open, maar de werkwijze die eruit volgt niet: bevraag bij
twijfel de winkel, niet de leverancier.

**En één ding dat wél de winkel in had gekund.** De eigenaar leverde zelf een
foto aan voor deze groep; dat bleek een preview van Alamy, met hun logo en
"Image ID: E9FC17" zichtbaar in beeld. Niet gebruikt. Dat is exact dezelfde
fout als de vier iStock-previews hieronder, en hij zou er deze keer letterlijk
op staan.

**Vrije stockfoto's waren de eerste gedachte en die weg is dood.** GEMETEN
2026-10-11: Openverse (CC0 en publiek domein) geeft **nul** treffers voor
interieurfilter, remblok, koelvloeistof en wisserblad; "motorolie" geeft er
240 die allemaal reclameplaten uit 1934-1953 zijn. Pexels geeft bij "brake
pads" motorfietsremklauwen en monteurs in garages. Deze categorieën zijn te
specifiek voor stockfotografie — zoek daar niet opnieuw.

**Twee dingen die het beeld pas bruikbaar maakten**, allebei gevonden door te
kijken in plaats van te vertrouwen:

- **Een gevuld `image`-veld is geen foto.** De YUASA-accu levert een plaatje
  met de tekst "NO IMAGE"; DELPHI en TEXTAR leveren bij remschijf een
  technische maattekening. Een script dat op "veld gevuld" toetst, laat die
  er alledrie door.
- **Het witte vlak moest een rand krijgen.** In lichte modus valt een witte
  beeldtegel samen met de witte kaart eromheen, en dan verdwijnt een licht
  onderwerp volledig — de bougie was er letterlijk niet meer. Van de dertien
  foto's beslaat het onderwerp 10% (wisserblad) tot 44% (accu) van het vlak,
  dus dat raakt de halve rij.

#### Wat de eigenaar zelf aanleverde — 2026-10-13

Hij plakte twee bestanden in `public/onderdelen/` met het verzoek ze te
gebruiken. Geen van beide staat in de winkel, en de twee redenen zijn
verschillend genoeg om ze allebei te noteren.

**De lijntekening van een wielwissel** (bus op een krik, met Krik, Wieldop,
Wielmoeren, Reservewiel en Kruissleutel erbij geschreven) viel af op een
meting: op tegelformaat, 80×56, is het een lichtgrijze vlek en zijn de labels
streepjes. Er staat bovendien **Nederlandse tekst in het beeld** en de winkel
is tweetalig.

**De compressor-accessoireset** leest op dat formaat juist prima. Die is
afgewezen op herkomst: het is een productfoto van Autojack, een merk dat deze
winkel niet verkoopt, van een pagina waar geen leveranciersrelatie mee is.
**Geen watermerk is geen licentie** — dat is precies het verschil met de
Alamy-preview van de schokdemper hierboven, waar de waarschuwing wél in beeld
stond. De foto's die er wél in staan komen uit de catalogus van onze eigen
groothandel en staan al op elke productkaart in deze winkel.

Wat de aanlevering wél opleverde: de aanwijzing dat er aanbod móést zijn voor
die twee groepen. Dat is via een zoekopdracht op naam alsnog gevonden, en
daarmee staat er nu een gelicentieerd beeld op allebei de plekken.

Beide bestanden zijn uit `public/` gehaald. Alles daar is publiek opvraagbaar
zodra het meegaat in een deploy.

#### UITGEBREID 2026-10-12: ook het rooster eronder

De eigenaar vroeg dezelfde foto's bij **"Categorieen voor jouw auto"** - het
rooster met de 35 hoofdgroepen onder de rij "meest gezocht". Daar stond het
pictogram van de leverancier: een lijntekening van het systeem.

**Eenendertig van de 35 hebben er nu een**, waarvan tien een foto lenen die er
al stond (de accu bij Elektrische systemen, de remschijf bij Remsysteem, de
motorolie bij smeermiddelen). Tweeëntwintig zijn nieuw, samen 266 kB. Vier
houden de lijntekening van de leverancier.

**Twee daarvan kwamen er 2026-10-13 alsnog bij, en dat leverde een werkregel
op.** Persluchtsysteem en Wielen/Banden stonden op "geen aanbod": de
categorieboom gaf nul artikelen langs vier eindgroepen. Die boom hangt aan een
`carId`. Een **zoekopdracht op naam** werkt zonder auto, en die gaf wél
treffers — `luchtdrukpistool` 50, `wielmoersleutel` 34, terwijl `bandenpomp`,
`kruissleutel` en `reservewiel` nul geven. Blijft een groep leeg, zoek dan op
naam in plaats van nog een eindgroep te proberen.

Dat herziet meteen iets wat hier stond. Bij Wielen/Banden was het argument dat
de lijntekening beter was — een wiel zegt meer dan de wielbout die de catalogus
aandroeg. Dat klopte voor wat er toen lag; met een kruissleutel erbij is het
argument weg.

**De koppeling gaat op naam, niet op nummer** (`MAIN_PHOTOS` in
`lib/catalog/group-photos.ts`). Dat is rechtstreeks de les van #7 hierboven:
een `assemblyGroupNodeId` is een verwijzing en geen sleutel, en toen die hier
wel als sleutel gebruikt werd wezen tien van de elf een jaar later naar de
groep ernaast - stil, want de tegel werkte gewoon, hij toonde een ander
onderdeel.

**Eerlijk over wat dit kost aan informatie.** Bij een eindgroep als
"Oliefilter" is de foto beter dan de tekening: de klant ziet het ding dat hij
zoekt. Bij een systeemgroep als Carrosserie of Comfortsystemen toont de foto
een enkel onderdeel (een spiegel, een parkeersensor) waar de lijntekening het
hele systeem aanduidt. Dat is een keuze van de eigenaar en hij is uitgevoerd;
wie hem ooit terugdraait, draait een rij regels in `group-photos.ts` terug en
verder niets - de tekening staat er nog als terugval.

De werkwijze en wat er afviel staan in `public/onderdelen/BRONNEN.md`. Twee
dingen daaruit zijn het herhalen waard: **de kandidaten komen uit de winkel en
niet uit de API** (zelfde reden als bij de schokdemper hierboven), en elk vel
is met het oog bekeken - een script dat op "veld is gevuld" toetst laat
maattekeningen, verpakkingsdozen en watermerken er gewoon door.

Wat dit toen niet veranderde: de vier familietegels op de homepage. Die zijn
2026-10-13 alsnog vervangen — zie de kop van dit hoofdstuk.

---

## 2. Hosting — VASTGESTELD 2026-09-10: Hostinger

De winkel draait bij Hostinger, waar ook de mailbox `info@caroparts.nl` staat.
Daarmee vervalt de afweging Vercel versus VPS, en dat heeft één concreet
gevolg: **er is een schijf die blijft bestaan.** De orderopslag (#10) kan
daardoor blijven zoals hij is; op Vercel had er eerst een database onder
gemoeten.

Nog uit te zoeken bij de eerste echte deploy: bewaart het platform bestanden
die de app zelf wegschrijft over een nieuwe deploy heen? Bij een VPS wel, bij
een beheerd Node-pakket wordt de projectmap vaak vervangen. Zet
`ORDER_DATA_DIR` daarom op een pad **buiten** de projectmap — bijvoorbeeld
`/home/<gebruiker>/caro-orders` — dan staat het antwoord op die vraag los van
de bestellingen.

### Environment variables bij een deploy

Gemeten 2026-09-06: een deploy zonder deze variabelen draait gewoon door, maar
op **mockdata** — de site ziet er dan compleet uit terwijl er geen enkel echt
product in staat. Dat kostte een dag zoeken naar een verkeerd vermoeden
("mijn deploy is niet doorgekomen"), dus hier de checklist.

**Bijgewerkt 2026-10-09**, en niet uit het hoofd: de lijst hieronder is
afgezet tegen `grep -r process.env` over `src/`, `scripts/` en
`instrumentation.ts`. Er stond nog `MOLLIE_API_KEY` in (die bestaat niet meer,
#30), de vijf `DATABASE_*` ontbraken volledig terwijl de winkel zonder database
geen bestelling kan opslaan, en `ORDER_DATA_DIR` stond erin als vereiste terwijl
alleen het eenmalige migratiescript hem nog leest.

| Variabele | Waarvoor | Zonder |
|---|---|---|
| `TYRE24_API_TOKEN` | Products v1.3: banden, velgen, toebehoren | Hele catalogus valt terug op de mock |
| `TYRE24_WEARPARTS_TOKEN` | Wearparts v1.6: onderdelen, kenteken → auto | Onderdelen leeg, geen fitment |
| `DATABASE_HOST`, `_PORT`, `_NAME`, `_USER`, `_PASSWORD` | Bestellingen, facturen, kortingen, beheerders (#13) | Geen bestelling op te slaan, geen paneel, geen factuurnummer |
| `STRIPE_SECRET_KEY` | Betalingen (@docs/STRIPE.md) | Afrekenscherm meldt dat betalen niet kan |
| `STRIPE_WEBHOOK_SECRET` | De webhook die betalingen bevestigt | De webhook weigert élk bericht; afhandeling hangt dan aan de terugkeerpagina |
| `OVERHEID_IO_API_KEY` | RDW-gegevens bij het kenteken | "Tijdelijk niet beschikbaar" |
| `NEXT_PUBLIC_SITE_URL` | Canonical, hreflang én de terugkeer-URL na betalen | Verkeerde URL's in de SEO-tags, en de klant keert terug op het verkeerde domein |
| `SMTP_*` (vier) | Contactformulier en orderbevestiging | Geen mail, en bestellen wordt geweigerd |
| `ADMIN_TOTP_KEY` | Versleutelt het 2FA-geheim van beheerders (#12) | Inloggen op het paneel werkt niet |
| `ORDER_ADMIN_EMAIL` | Waar de inkoopmail heen gaat | Valt terug op het adres in `src/lib/company.ts` |
| `CARO_JOB_TOKEN` | De dagelijkse taak via `/api/jobs/prices` (#14, #18) | De cron-taak krijgt 401; prijsmeting en beoordelingsuitnodigingen blijven liggen |

Optioneel: `CARO_MIN_MARGIN_PERCENT` en `CARO_USE_RECOMMENDED_PRICE` (#5),
`TYRE24_BASE_URL_NL`/`_DE` als noodknop, `ADMIN_SETUP_TOKEN` voor de allereerste
beheerder. `TYRE24_ALLOYS_TOKEN` wordt nog nergens gelezen (fase 6), en
`ORDER_DATA_DIR` alleen door `scripts/migrate-orders.mjs` — de bestellingen
staan sinds #13 in de database.

Het automatisch invullen van het adres (#11) heeft **geen** variabele: die
dienst vraagt geen sleutel. Valt hij weg, dan vult de klant straat en plaats
zelf in en gaat de bestelling gewoon door.

Twee dingen die misgaan als je ze niet weet:

- **Zet ze in élke omgeving die je draait**, niet alleen in productie. Een
  test- of previewomgeving zonder tokens draait op mockdata en ziet er
  compleet uit.
- **Een env-wijziging werkt niet door in een bestaande build.** Na het
  toevoegen opnieuw bouwen en herstarten.

De waarden staan in `.env` (gitignored) en in het wachtwoordbeheer van de
eigenaar — bewust niet hier, want dit bestand staat in Git.

## 3. Bedrijfsvorm en betaalaccount — GEDEELTELIJK VASTGESTELD 2026-08-20

De inschrijving is rond. Vastgelegd in `src/lib/company.ts` — één bron voor
de orderbevestiging, de factuur en de footer.

| Gegeven | Waarde |
|---|---|
| Rechtsvorm | Eenmanszaak |
| Handelsnaam | **CaroParts** (was Car Parts A-Z, zie hieronder) |
| KvK-nummer | 93396252 |
| Vestigingsnummer | 000058945644 |
| Btw-nummer | NL005015784B71 |
| Adres | Gildebongerd 2, 7038 DE Zeddam |

**Bedrijfs-e-mailadres vastgesteld 2026-09-09: `info@caroparts.nl`.** Dat is
tegelijk de mailbox waar het contactformulier op uitkomt (`src/lib/mail.ts`,
vier `SMTP_*`-variabelen in `.env`).

**Bewust géén telefoonnummer.** Art. 6:230m BW vraagt om een doeltreffend
communicatiemiddel, niet om een telefoonlijn; het e-mailadres plus het
contactformulier voldoen daaraan. Een nummer publiceren dat niet wordt
opgenomen is slechter dan geen nummer. Komt er later wel een, dan is het één
veld in `src/lib/company.ts` en één rij in `components/company-details.tsx`.

**Zakelijke rekening ingevuld 2026-09-10:** `NL37 KNAB 0775 4708 80`, staat in
`src/lib/company.ts` en daarmee op de orderbevestiging. Mollie bleek hem niet
nodig te hebben — die rekening zit in hun eigen onboarding. Wat een échte
factuur nu nog mist is alleen het oplopende factuurnummer (#10).

De melding "een paar gegevens ontbreken nog" en de testwaarschuwing op de
orderbevestiging zijn 2026-09-09 weggehaald. Ze keken naar élke placeholder in
`COMPANY`, terwijl alles wat een klant te zien krijgt inmiddels bekend is; het
enige ontbrekende veld staat nergens in de winkel. Ontbreekt een waarde toch,
dan valt die regel gewoon weg (`companyValue()`) in plaats van dat er
"volgt nog" komt te staan.

### De shop heet CaroParts — VASTGESTELD 2026-10-08

Hier stond: *"de shop heet anders dan het bedrijf. Bij de KvK staat Car Parts
A-Z; de webshop heet overal CarO. Een factuur moet de geregistreerde
handelsnaam dragen (…) Wil je onder CarO factureren, dan moet die naam als
(extra) handelsnaam ingeschreven worden."*

Dat verschil is weg. De eigenaar koos **CaroParts** als naam van de winkel en
meldde dat die handelsnaam bij de KvK is ingeschreven; daarmee mag hij ook op
de factuur. `COMPANY.name` én `COMPANY.legalName` staan er nu allebei op.

Drie dingen die erbij horen:

- **De naam staat op één plek**: `COMPANY.name` in `src/lib/company.ts`.
  `SITE_NAME` (lib/site.ts) leest hem, en de elf paginatitels die hem apart
  ingetypt hadden lezen nu die constante. Zo kan een volgende naamswijziging
  geen half doorgevoerde boel opleveren.
- **Oude facturen houden de oude naam**, en dat hoort zo. De PDF wordt
  getekend uit de bevroren momentopname van de bestelling (#12), dus een
  factuur van september blijft "Car Parts A-Z" dragen. Een document achteraf
  omschrijven zou de administratie laten afwijken van wat de klant ontving.
- **Het beeldmerk blijft CarO** — de moer als O (keuze van de eigenaar,
  2026-10-08). Alleen de geschreven naam is om. In de code blijft het
  voorvoegsel `caro` staan: CSS-variabelen, de sleutels in localStorage en de
  bestandsnamen van het logo. Dat zijn geen namen maar sleutels, en
  `caro-cart` hernoemen zou elke openstaande winkelwagen legen.

**Deze regel stond hier tot 2026-10-09:** *"Bouw de checkout eerst tegen
Mollie test mode."* Mollie bestaat niet meer in deze winkel (#30); wat ervoor
in de plaats komt staat in @docs/STRIPE.md.

## 4. Voorraadbeheer — OPEN, richting bekend

Tyre24 maakt dropshipping mogelijk: voorraad live opvragen (`stock` per item,
`/distributors` per artikel) en inkooporders via `POST /order`. Definitieve keuze
(alles dropship, of deels eigen voorraad) staat nog open, maar de API dekt beide.

### Bestellen is technisch vrij — GEMETEN 2026-09-10

De overeenkomstenvraag die hierboven bij #7 als open stond, is beantwoord:
`agreementNeeded` staat alleen op `true` bij area 3, die we niet gebruiken.
Voor banden, velgen, toebehoren én onderdelen geeft `GET /order` een complete
offerte terug op het echte account (bewijs in TYRE24.md en WEARPARTS.md).
`POST /order` is bewust nooit aangeroepen: dat plaatst een echte bestelling.

### Annuleren kan tien minuten — bedrijfsrisico

De ALZURA API-B2B (docs/api/ALZURA-B2B.md) laat een inkooporder alleen binnen
**tien minuten** annuleren, en alleen als de groothandel dat toestaat. Onze
klant heeft **veertien dagen** bedenktijd.

Zegt een klant op dag drie af, dan zit de inkoop er al. Dat wordt dan een
retour bij de groothandel, onder díens voorwaarden — met mogelijk
retourkosten of een artikel dat helemaal niet retour mag. Dat verschil is voor
onze rekening.

Twee dingen om vóór livegang te beslissen:

1. Wachten we met inkopen tot de bedenktijd voorbij is? Dat kan niet: dan duurt
   levering meer dan twee weken.
2. Nemen we het verschil voor lief, of beperken we het assortiment tot
   artikelen die de groothandel wél terugneemt? Dat laatste vraagt gegevens die
   we nu niet hebben.

Voorlopig: de eigenaar bestelt met de hand in, dus hij ziet elk geval
afzonderlijk. Zodra dat geautomatiseerd wordt is dit een blokkade.

---

## 10. Betaling en orderopslag — VASTGESTELD 2026-09-10

De klant bestelt en betaalt via Mollie. Is de betaling bevestigd, dan gaan er
twee mails uit met dezelfde PDF: één naar de klant als bevestiging en één naar
de beheerder. **De beheerder koopt de artikelen met de hand in bij de
groothandel.** Dat is bewust: bij dit volume ziet hij elke bestelling langs,
en dat is precies wat besluit #4 vraagt zolang de annuleertermijn van tien
minuten tegenover veertien dagen bedenktijd staat. Wordt het drukker, dan gaat
de inkoop alsnog via `POST /order` — de gegevens die daarvoor nodig zijn
(artikel-id en familie per regel) worden nu al bij de bestelling bewaard.

### Het inkoopbriefje is een HTML-tabel — 2026-09-28

De beheerder las de mail en moest de kolommen zelf uit elkaar halen. De tabel
was uitgevuld met spaties, en dat staat alléén recht in een vaste-breedte
lettertype. Zodra een bericht een HTML-deel heeft toont een mailclient dát, in
een proportioneel lettertype — en op een telefoon breken de regels van ~78
tekens middenin een artikelnummer af.

Het briefje is nu een echte tabel (`src/lib/orders/admin-mail.ts`): aantal,
product, artikelnummer, OE-nummer en catalogus, om en om grijs, nummers in een
vaste breedte. De platte tekst in `notify.ts` blijft eronder meegaan als
alternatief — tekstclients en spamfilters lezen die.

Twee dingen die eruit volgden:

- **De regels staan op catalogus gesorteerd**, en bij twee catalogussen staat
  er met zoveel woorden bij dat het twee aparte inkooporders worden. Dat volgt
  uit #4 en stond eerder alleen als kolomwaarde in de tabel.
- **Geen logo in deze mail.** De klantmail stuurt er één mee via `cid:`; hier
  zou dat alleen de bijlagelijst naast de PDF vervuilen.

Bekijken zonder te bestellen: `/api/dev/order-mail?ref=<nummer>&view=beheer`
(alleen in ontwikkeling).

### Mollie zonder eigen client-library

`@mollie/api-client` is niet toegevoegd. Er worden drie dingen gedaan —
betaling aanmaken, status opvragen, webhook afhandelen — en dat past in
`src/lib/mollie/client.ts` met `fetch`. Eén bestand vervangen is genoeg als dat
ooit anders moet.

### De terugkeer van de klant is geen bewijs van betaling

De `redirectUrl` van Mollie wordt ook geopend door een klant die het
betaalscherm afbreekt, en de URL is te typen. Alleen de **webhook** telt, en
zelfs die draagt niets meer dan een betaal-id: de status wordt altijd bij
Mollie opgehaald met onze eigen sleutel.

De terugkeerpagina roept dezelfde afhandeling aan als de webhook
(`lib/orders/settle.ts`), om twee redenen: de klant ziet meteen de juiste
status, en op een ontwikkelmachine kan Mollie geen webhook bezorgen — localhost
is niet publiek bereikbaar. Dubbele bevestigingsmails worden voorkomen door
`notifiedAt` op de bestelling plus een slot per proces.

### Orders als JSON-bestand — bewust tijdelijk

Bestellingen staan als JSON in `.data/orders/` (`src/lib/orders/store.ts`), niet
in PostgreSQL. Wat de opslag moet kunnen is een bestelling terugvinden als
Mollie zich meldt en onthouden dat de mails eruit zijn; een ORM met migraties
voegt daar bij dit volume niets aan toe.

**Dit werkt alleen op één server met een schijf die blijft bestaan.** Dat is
sinds 2026-09-10 het geval: de winkel draait bij Hostinger (#2). Op een
serverless platform als Vercel was het bestandssysteem per aanroep leeg geweest
en was de bestelling tussen het aanmaken en de webhook verdwenen.

Twee dingen om bij de deploy op te letten:

- Zet `ORDER_DATA_DIR` op een pad **buiten** de projectmap, zodat een nieuwe
  deploy de bestellingen niet meeneemt in de opruiming.
- Die map hoort in de back-up. Er staan NAW-gegevens in en het is de enige
  plek waar een bestelling volledig staat.

Moet het later toch een database worden, dan raakt dat alleen `store.ts`: de
rest van de code praat uitsluitend met `saveOrder`, `readOrder` en
`updateOrder`.

**Dat moment is in zicht.** Het beheerpaneel (#12) vraagt een factuurnummer, een
teller op kortingscodes en een mailinglijst, en die drie hebben alle drie iets
nodig wat een bestand niet kan: een transactie. Zie #13.

De map bevat NAW-gegevens en staat daarom in `.gitignore`, buiten `public/`.

### Wat nog niet klopt voor de boekhouding

Het kenmerk op de PDF (`CARO-20260910-4K2P`) is géén factuurnummer. Een
NL-factuur vraagt een aaneengesloten oplopende reeks, en die ontstaat pas in
een database. Zolang dat er niet is heet het document "orderbevestiging" en
niet "factuur". Ook de IBAN in `src/lib/company.ts` staat nog op een
plaatshouder; die regel valt daardoor van het document af.

---

## 11. Adres automatisch invullen — VASTGESTELD 2026-09-12

De klant typt postcode en huisnummer; straat en plaats worden opgezocht bij
**gratis-postcodedata.nl** (BAG-data van het Kadaster, CC0). Geen registratie,
geen sleutel, geen contract — meetreeks en valkuilen in docs/api/POSTCODE.md.

Drie dingen die bij die keuze horen:

- **Het is een gemak, geen voorwaarde.** Gratis dienst zonder uptimegarantie,
  dus elke fout eindigt in "niet gevonden" en dan vult de klant de twee velden
  gewoon zelf. Een checkout die vastloopt omdat een adressendienst offline is,
  is erger dan een checkout zonder automatisch invullen.
- **De vraag loopt via onze server**, niet vanuit de browser. Anders geeft de
  klant zijn IP-adres én zijn adres af aan een partij waar hij niets mee te
  maken heeft. Zelfde regel als bij het kenteken.
- **Er komt een partij bij die gegevens ontvangt**, dus de privacyverklaring
  moest mee. Daarbij bleek Mollie er nooit in te hebben gestaan — die pagina
  dateerde van vóór de betaalkoppeling. Beide staan er nu in.

Alleen Nederland. Het land ligt in de checkout vast op NL, dus dat valt nu
samen; komt er een tweede land bij, dan moet de opzoekactie overgeslagen worden
in plaats van een foutmelding te tonen.

---

## 12. Beheerpaneel — GEDEELTELIJK VASTGESTELD 2026-09-14

De eigenaar wil een afgeschermd paneel waarin hij vijf dingen kan: het aantal
bestellingen zien, de facturatie bekijken, artikelen in de korting zetten met
een eigen percentage, kortingscodes maken met een minimum bestedingsbedrag, en
met één klik een aanbiedingsmail sturen aan zijn klanten.

**Beslist 2026-09-14 door de eigenaar:**

| Vraag | Antwoord |
|---|---|
| Inloggen | Een **eigen inlogpagina**, geen browserpopup |
| Facturatie | **Allebei**: een factuurdocument per bestelling én een omzetoverzicht |
| Opslag | Er komt een database (#13) |
| Kortingen | Zie #14 — vier keuzes gemaakt |
| Reclamemail | **Geparkeerd** (#15) |
| Tweestapsverificatie | Nog open — de eigenaar vroeg wat het kost; antwoord staat hieronder |

Eén ding vooraf, want het scheelt een verkeerde verwachting: **vier van de vijf
kunnen vandaag niet gebouwd worden zonder eerst iets anders op te lossen.**

| Wens | Wat het nodig heeft | Kan dat nu? |
|---|---|---|
| Aantal orders zien | een lijstfunctie over `.data/orders` + een inlog | **ja**, zodra er een inlog is |
| Facturatie bekijken | doorlopend factuurnummer, zeven jaar bewaren | nee — een nummerreeks vraagt een transactie (#13) |
| Artikel in de korting | kortingsregel per artikel, marge-ondergrens, 30-dagenprijs | nee — vraagt opslag én prijsgeschiedenis (#14) |
| Kortingscode | code met teller, server-side gekeurd | nee — de teller vraagt een transactie (#13) |
| Mailadressen + aanbiedingsmail | toestemming, uitschrijflink, aparte verzenddienst | nee — en dit raakt de bezorging van de orderbevestiging (#15) |

### Toegang: dit is de eerste inlog van de hele winkel

Er zit nu **nergens** authenticatie in de code. Het paneel is dus niet "een
pagina erbij" maar een nieuw stuk beveiliging, en het kan straks prijzen
veranderen en alle klanten mailen. Fout hierin is duurder dan waar ook.

| Optie | Voordeel | Nadeel |
|---|---|---|
| **GEKOZEN — eigen inlogpagina + ondertekende cookie** | Klein en te overzien: één wachtwoordhash in `.env`, `timingSafeEqual`, HttpOnly-cookie. Geen library. Een echte pagina in de huisstijl, met uitloggen | Zelf bouwen aan beveiliging; sessies intrekken en wachtwoord herstellen moeten we zelf bedenken |
| Auth-library (Auth.js, better-auth) | Doordacht, meer gebruikers en 2FA later makkelijk | Een library erbij, en dat vraagt toestemming (CLAUDE.md). Zwaar voor één gebruiker |
| HTTP Basic bij de hostingpartij | Kost geen regel code | Lelijke browserpopup, geen uitloggen, wachtwoord bij elke aanvraag mee |

Wat er hoe dan ook bij hoort: `noindex` en uit `app/sitemap.ts`, **buiten**
`[locale]` (een beheerpaneel hoeft niet tweetalig), een limiet op
inlogpogingen, en het wachtwoord alleen als hash in `.env` — nooit in de repo.

### Tweestapsverificatie: kost geen geld, wel werk

De eigenaar vroeg of 2FA geld kost. Dat hangt van de vorm af:

| Vorm | Kosten | Oordeel |
|---|---|---|
| **Code uit een app** (Google Authenticator, Authy, 1Password) | **€ 0** — het is een open standaard (TOTP, RFC 6238), en de rekensom staat in Node zelf (`node:crypto`, HMAC-SHA1). Geen dienst, geen abonnement, geen account | Dit is wat we zouden bouwen |
| Code per sms | Per bericht, via een sms-dienst | Onnodig, en sms is de zwakste van de drie |
| Passkey / vingerafdruk | € 0, maar een zwaardere bouw (WebAuthn) | Later, als er meer gebruikers komen |

Wat het wél kost is werk: een geheim aanmaken, dat één keer tonen zodat je het
in je telefoon zet, en bij het inloggen zes cijfers extra controleren. Plus
**herstelcodes**, want een verloren telefoon zonder herstelcode sluit je
permanent buiten je eigen winkel.

**Advies: doen.** Dit scherm kan prijzen veranderen en straks de klantenlijst
raken; een uitgelekt wachtwoord is dan genoeg om schade aan te richten.

### Waar het paneel niet over gaat

Inkopen bij de groothandel blijft handwerk (#4). `POST /order` plaatst een
echte, factureerbare bestelling en hoort niet achter een knop in een paneel dat
verder over kortingen gaat.

### Facturatie: allebei — VASTGESTELD 2026-09-14

Het worden twee schermen, want het zijn twee verschillende dingen:

1. **Per bestelling een factuurdocument** dat je kunt openen en opsturen. Het
   ontbrekende stuk is het doorlopende factuurnummer (#10 noemt dat al); daarmee
   gaat het document van "orderbevestiging" naar "factuur".
2. **Een omzetoverzicht** voor de boekhouding: wat is er deze maand
   binnengekomen, hoeveel btw zit erin, wat is er per bestelling verkocht.

Twee dingen die bij keuze 1 horen en die je niet terug kunt draaien:

- **Een factuurnummer is voor altijd.** Zodra er een factuur met nummer 1 de
  deur uit is, moet de reeks aaneengesloten blijven — ook als een bestelling
  later geannuleerd wordt. Een geannuleerde factuur verdwijnt niet, die krijgt
  een creditfactuur met een eigen nummer.
- **Zeven jaar bewaren** (fiscale bewaarplicht). Dat is meteen het antwoord op
  een vraag die nog nergens beantwoord was: hoe lang bewaren we bestellingen?
  Voor de factuurgegevens is dat dus zeven jaar, en niet korter.

De bestellingen die er nu al liggen krijgen géén factuurnummer met terugwerkende
kracht. De reeks begint bij de eerste bestelling ná de invoering; alles daarvóór
houdt zijn kenmerk `CARO-…` en blijft een orderbevestiging.

---

## 19. Rollen in het beheerpaneel — VASTGESTELD 2026-09-21

Tot nu toe gaf elke uitnodiging volledige toegang. De eigenaar wil dat kunnen
beperken: *"voor boekhouder alleen toegang tot omzet data en facturatie, een
marketing medewerker krijgt alleen toegang tot beoordelingen."*

**Drie vaste rollen, geen vinkjes per persoon.** Ook zijn keuze. Vinkjes
klinken flexibeler maar leveren combinaties op die niemand nodig heeft en die
niemand test — "mag prijzen wijzigen maar geen facturen zien" is geen functie,
dat is een ongeluk.

| | Eigenaar | Boekhouder | Marketing |
|---|---|---|---|
| Bestellingen + klantgegevens | ✓ | | |
| Facturen en omzet | ✓ | ✓ | |
| Prijzen | ✓ | | |
| Kortingen en kortingscodes | ✓ | | ✓ |
| Beoordelingen | ✓ | | ✓ |
| Beheerders | ✓ | | |

De matrix staat op één plek: `src/lib/admin/roles.ts`. Dat bestand praat geen
database aan, zodat ook een client component hem mag importeren (#17).

### Drie dingen die niet onderhandelbaar zijn

1. **Prijzen en Beheerders blijven bij de eigenaar.** Het eerste zet in één
   formulier de verkoopprijs van de hele winkel om; het tweede kan rechten
   uitdelen en daarmee élk ander recht.
2. **De laatste eigenaar blijft staan.** `setAdminRole()` en `disableAdmin()`
   weigeren allebei zodra het de laatste actieve eigenaar zou zijn. Zonder dat
   kan de eigenaar zichzelf tot boekhouder maken en is het paneel alleen nog
   met toegang tot de database te repareren.
3. **De rol zit op de rij, niet in de sessie.** `currentAdmin()` leest de
   beheerder elke keer opnieuw, dus een gewijzigde rol geldt meteen — ook in
   een tabblad dat al open stond.

### Waar klantgegevens heen mogen (AVG)

Gekozen: *alleen wie het nodig heeft*. De bestellijst met naam, adres en
mailadres is voor de eigenaar. De boekhouder ziet die gegevens alsnog — ze
staan op de factuur — maar via zijn eigen scherm en met een grondslag erachter.
Marketing ziet ze nergens.

Dat is ook in de code zo: het dashboard **haalt** de bestellingen niet op voor
wie ze niet mag zien. Afschermen in de weergave en niet ophalen zijn twee
verschillende dingen.

### Twee gaten die bij het testen bovenkwamen

**De factuur-PDF toetste alleen of je ingelogd was.** `/beheer/facturen/
<nummer>/pdf` is een route handler zonder layout eromheen, en factuurnummers
lopen op (`2026-0001`). Een marketingmedewerker had de hele klantenlijst
kunnen binnenhalen door te tellen, terwijl hij de facturenpagina niet eens mag
openen. Nu 403.

**`findAdminById()` haalde de nieuwe kolom niet op.** De SELECT noemt zijn
kolommen met de hand, en `queryOne<AdminRow>` is een cast en geen controle —
dus TypeScript zweeg. Iedereen werd stilletjes marketing, ook de eigenaar.
GEMETEN: boekhouder en marketing gaven exact dezelfde antwoorden op alle zeven
schermen. De terugval op de minste rechten was goed gekozen (fail closed), maar
hij was stil; hij logt nu een fout.

### Hoe het getest is

Twee tijdelijke sessies rechtstreeks in de database gezet (geen wachtwoorden),
alle schermen opgevraagd, daarna de rijen weer verwijderd:

| Pad | Boekhouder | Marketing |
|---|---|---|
| `/beheer` | 200 | 200 |
| `/beheer/facturen` | 200 | 307 |
| `/beheer/prijzen` | 307 | 307 |
| `/beheer/kortingen` | 307 | 200 |
| `/beheer/kortingscodes` | 307 | 200 |
| `/beheer/beoordelingen` | 307 | 200 |
| `/beheer/beheerders` | 307 | 307 |
| factuur-PDF | 200 | **403** |

Plus een telling over élke Server Action onder `/beheer`: alle acties die een
controle nodig hebben, hebben er één. De vier zonder controle zijn inloggen,
uitloggen, de eerste beheerder aanmaken en een uitnodiging accepteren — die
draaien per definitie vóór er een sessie is.

---

## 13. Opslag: MySQL — VASTGESTELD 2026-09-16

Tot nu toe stonden bestellingen als JSON-bestand en was dat verdedigbaar (#10):
wat de opslag moest kunnen was een bestelling terugvinden en onthouden dat de
mail eruit was. Dat argument houdt geen stand meer zodra het paneel erbij komt.
Drie dingen uit #12 vragen iets wat een bestand niet kan:

- **Een factuurnummerreeks moet aaneengesloten en uniek zijn.** Twee
  bestellingen tegelijk mogen nooit hetzelfde nummer krijgen, en er mag geen gat
  vallen. `store.ts` zegt zelf al: "dit is geen slot".
- **De teller van een kortingscode** ("nog vijftig keer geldig") heeft precies
  hetzelfde probleem, met geld eraan vast.
- **De mailinglijst** moet doorzoekbaar zijn en per adres onthouden of iemand
  zich heeft uitgeschreven. Dat mag geen map met bestandjes worden waar één
  mislukte schrijfactie een uitschrijving laat verdwijnen — dat is een
  AVG-overtreding, geen bugje.

Fase 4 stond al in CLAUDE.md als "PostgreSQL + Prisma". Dat is nooit tegen een
alternatief afgewogen; het volume-argument uit #10 geldt nog steeds.

**BESLOTEN 2026-09-14: er komt een database.** Welke, dat hangt aan één ding dat
we nog niet weten — zie de blokkade hieronder.

Het pakket is **Unlimited Web Hosting** van Hostinger, dus gedeelde hosting en
geen eigen server. In het paneel staan **Supabase** en **MongoDB Atlas** als
koppeling. Dat verandert de keuzelijst:

| Optie | Voordeel | Nadeel |
|---|---|---|
| **GEKOZEN — MySQL** (zit bij het pakket) | Zit er al bij, geen extra dienst, geen derde partij. InnoDB geeft transacties, en dat is het enige wat we misten | Ouder gereedschap dan Postgres |
| Supabase (gehoste PostgreSQL) | Echte Postgres, precies wat fase 4 bedoelde | Aanmaken lukte niet (`Unrecognized client_id`). En het zet klantgegevens bij een derde: EU-regio, verwerkersovereenkomst, privacyverklaring bijwerken |
| SQLite (bestand naast de bestellingen) | Geen tweede dienst, geen wachtwoorden, geen netwerk. Snelst | Staat of valt met een schijf die een deploy overleeft — en dat weten we niet |
| MongoDB Atlas | — | **Afgeraden.** Een documentdatabase voor bedragen, factuurreeksen en tellers vraagt om precies de problemen die we juist willen oplossen. Orders, regels en codes zijn tabellen met verbanden; dat is een SQL-vorm |

### De blokkade: blijft de schijf bestaan over een deploy heen?

Dit stond al als vraag in #2 en is nooit beantwoord. Het is nu dringend, en om
twee redenen tegelijk:

1. Het bepaalt of SQLite kan.
2. **Het raakt de bestellingen die er nu al liggen.** Die staan als JSON-bestand
   in `.data/orders`. Wordt de projectmap bij een deploy vervangen, dan zijn ze
   weg — met NAW-gegevens en al, en dat is de enige plek waar een bestelling
   volledig staat. `ORDER_DATA_DIR` op een pad búiten de projectmap zetten is
   daar de afspraak voor (#10), en het is het controleren waard of dat er ook
   echt staat.

**Uit te zoeken**: staat `ORDER_DATA_DIR` op de server ingevuld, en overleeft
een bestand op dat pad een nieuwe deploy?

### VASTGESTELD 2026-09-16: MySQL bij Hostinger

Supabase is geprobeerd en strandde op `{"message":"Unrecognized client_id"}` bij
het aanmaken van een project. Niet verder uitgezocht, want de hostingpartij
biedt zelf een MySQL-database aan en die is er meteen.

**Dat is geen concessie.** Alles wat deze wensen vragen kan MySQL met InnoDB:
transacties, een unieke sleutel voor "deze code is al door dit adres gebruikt",
en een aaneengesloten factuurreeks. Bovendien vervalt er een partij: geen
gegevens bij een derde, dus ook geen verwerkersovereenkomst en geen extra regel
in de privacyverklaring.

Twee dingen om bij het bouwen niet te vergeten:

- **Gebruik geen `AUTO_INCREMENT` voor het factuurnummer.** Die laat gaten
  vallen zodra een transactie terugdraait, en een factuurreeks moet
  aaneengesloten zijn. Het nummer komt uit een tellerrij die met
  `SELECT … FOR UPDATE` binnen de transactie wordt opgehoogd.
- **De winkel verbindt via `localhost`, niet via Remote MySQL.** De app draait
  op hetzelfde Hostinger-account als de database; dan hoeft er niets over het
  internet. Remote MySQL is er voor verbindingen van búiten (een laptop, een
  andere server) en vraagt om een IP-adres op de witte lijst.

  **Zet daar nooit `%` neer.** Dat betekent "vanaf elk IP-adres ter wereld" en
  zet je database met alleen een wachtwoord ervoor op het open internet. Voor
  ontwikkelen zet je tijdelijk je eigen IP op de lijst, of je draait een MySQL
  op je eigen machine.

### Twee dingen die bij het bouwen misgingen — GEVONDEN 2026-09-20

**`next build` mag de database nooit nódig hebben.** De eigenaar wisselde van
wifi, zijn IP stond niet meer op de witte lijst, en de build viel om met
`Error occurred prerendering page "/en"`. Alle databaselezers van de winkel
vingen dat netjes af — behalve het gemiddelde van de beoordelingen, en dat
strookje staat op de homepage, die wordt voorgerenderd. Één uitzondering daar
nekt dus de hele build. `publishedReviews()` en `reviewSummary()` vangen hem
nu af, net als de kortingsregels: geen database betekent geen beoordelingen,
geen kapotte winkel.

De regel die eruit volgt: **elke lezer die op een voorgerenderde pagina
terechtkomt valt terug op leeg.** Schrijvers niet — die horen luid te falen.

**Een verbinding op afstand gaat altijd over IPv4.** In hetzelfde logboek stond
dezelfde laptop één keer als `77.173.210.20` en één keer als
`2a02:a46e:...`: Node koos per verbinding tussen het A- en het AAAA-record.
De witte lijst van Remote MySQL kent alleen IPv4, dus dat tweede adres kan er
nooit op staan — en de "Access denied" kwam en ging daardoor willekeurig.
`src/lib/db/client.ts` en `scripts/check-db.mjs` dwingen nu `family: 4` af
zodra de host niet `localhost` is. Op de server zelf verandert er niets.

De vraag over de schijf hierboven blijft staan, maar hij blokkeert niets meer:
de bestellingen verhuizen naar de database en die staat niet in de projectmap.

### Hoe dan ook

De bestaande bestellingen moeten mee: `.data/orders/*.json` inlezen en
wegschrijven. Dat is een eenmalig script, geen handwerk.

En de opzet van `store.ts` blijft: alle databasecode achter functies, zodat de
rest van de winkel niet weet waar de gegevens staan. Dan is wisselen van
Supabase naar SQLite (of andersom) een migratie en geen herbouw.

---

## 14. Kortingen en kortingscodes — GROTENDEELS VASTGESTELD 2026-09-14

### Waar een korting toegepast moet worden

Niet in de componenten. Prijzen komen bij elke paginaweergave vers uit de
catalogus en worden in `src/lib/pricing.ts` berekend; een korting die alleen op
de productpagina staat maar niet in het bedrag dat naar Mollie gaat, is een
prijsfout die geld kost.

**De korting hoort in de adapter, vlak achter `consumerPriceCents()`.** Daar is
de inkoopprijs nog in beeld — `Part` draagt alleen `priceCents` en verder niets
over inkoop, dus buiten de adapter is de ondergrens niet meer te berekenen. Eén
plek aanpassen dekt dan meteen de productkaart, de productpagina, de
zoekfunctie, de winkelwagen én het orderdocument.

`Part` heeft er een veld bij nodig voor de oude prijs (de doorgestreepte
"van"-prijs). Dat is een wijziging in `src/lib/catalog/types.ts` — de route die
CLAUDE.md daarvoor voorschrijft, niet een los veld erbij verzinnen.

### Twee dingen die geld of een boete kosten als ze fout gaan

**De ondergrens mag niet doorbroken worden. BESLIST: weigeren.**
`consumerPriceCents()` garandeert nu minimaal 25% marge op de inkoopprijs. Zet
de eigenaar er 40% korting op een artikel waar de adviesprijs toevallig dicht op
de inkoop ligt, dan verkoopt hij met verlies zonder dat iets hem tegenhoudt.

Het paneel **weigert** zo'n percentage en zegt erbij wat er wél kan ("maximaal
18% op dit artikel"). Bewust niet stilletjes afkappen: dan staat er 40% in het
paneel terwijl de klant 18% ziet, en dat verschil merk je pas als je je omzet
narekent.

Let op het gevolg voor een korting op een hele categorie: bij honderd artikelen
tegelijk zullen er altijd een paar onder de grens vallen. Het paneel moet die
dus kunnen aanwijzen ("94 artikelen aangepast, 6 overgeslagen omdat de marge te
krap is") en niet de hele actie weigeren.

**"Van € 100 voor € 80" mag niet zomaar. BESLIST: we houden prijsgeschiedenis
bij.** Sinds de Omnibus-richtlijn (in NL het Besluit prijsaanduiding producten,
de ACM handhaaft erop) moet bij een aangekondigde prijsverlaging de **laagste
prijs van de afgelopen dertig dagen** vermeld worden — niet de prijs van
gisteren. Onze prijzen volgen een leveranciersfeed die beweegt, dus die laagste
prijs weten we alleen als we hem bijhouden.

Wat dat concreet betekent:

- Eén keer per dag de prijs per artikel wegschrijven, met datum. Alleen van
  artikelen die we tonen, niet van de hele catalogus — dat zijn er miljoenen.
- De doorgestreepte prijs op de kaart is dan **de laagste prijs van de
  afgelopen dertig dagen**, niet de adviesprijs van vandaag. Dat is precies
  waar de wet om vraagt en het is ook het eerlijkste getal.
- **De eerste dertig dagen na invoering is er nog geen geschiedenis.** Tot die
  gevuld is tonen we geen doorgestreepte prijs, alleen de nieuwe. Anders staat
  er een "van"-prijs die we niet kunnen onderbouwen.

### Wat die prijsgeschiedenis kost — GEMETEN 2026-09-16

De eigenaar vroeg of dit niet te veel opslag en te veel API-verzoeken kost.
Twee metingen op het echte account, en de uitkomst is geruststellend zolang we
één regel aanhouden.

**Een API-verzoek draagt honderden prijzen tegelijk.** Gemeten op remblokken
voor carId 128136 (groep 568):

| `limit` | Teruggekregen | Tijd |
|---|---|---|
| 100 | 100 van 261 | 1,1 s |
| 300 | **261 van 261** | 2,4 s |
| 500 | 261 (alles) | 1,0 s |
| 1000 | 261 (alles) | 1,3 s |

Er zit geen plafond op dat we raken: een hele categorie komt in één verzoek
binnen. Een actie van vijfhonderd artikelen kost dus een handvol verzoeken per
dag, niet vijfhonderd — op een limiet van 100 per minuut voor de hele winkel.

**Eén artikel per verzoek opvragen kan níet gebundeld worden.** Ook gemeten:

| Zoekopdracht | `numFound` |
|---|---|
| `search=ID<a>` | 1 |
| `search=ID<a>,ID<b>,ID<c>` (komma) | **0** |
| `search=ID<a> ID<b> ID<c>` (spatie) | **0** |

De dagelijkse opfrisbeurt moet dus **per categorie** lopen, met een hoge
`limit`, en niet artikel voor artikel. Dat scheelt een factor honderd.

**De opslag is verwaarloosbaar.** Een regel is een artikel-id, een datum en een
bedrag: ruim honderd bytes met index en al.

| Wat | Rekensom | Opslag |
|---|---|---|
| 500 artikelen in de aanbieding, 40 dagen bewaard | 20.000 regels | ~2 MB |
| 5.000 artikelen, 40 dagen | 200.000 regels | ~20 MB |
| De zes bestellingen die er nu liggen | gemeten: 2.086 bytes per stuk | 1.000 bestellingen ≈ 2 MB |

Dat blijft ook zo: regels ouder dan veertig dagen gaan weg, want we hebben er
dertig nodig. Het groeit dus niet door. Ter vergelijking: de gratis laag van
Supabase is een halve gigabyte (controleer dat zelf even, tarieven veranderen).

**De regel die dit alles draagt: nooit de hele catalogus opslaan.** De
leverancier heeft er miljoenen; `remschijf` alleen al geeft 7.127 treffers.
Bijhouden doen we uitsluitend voor artikelen die in een actie zitten of er kort
geleden in zaten. De wet vraagt de dertigdagenprijs alleen bij een *aangekondigde
verlaging* — geen actie, geen verplichting, dus ook geen reden om iets te bewaren.

Nog zuiniger kan: **alleen wegschrijven als de prijs verandert.** De
leveranciersprijzen bewegen niet elke dag, dus dat scheelt het merendeel van de
regels zonder dat het antwoord verandert.

### En de gewone bezoeker? Die kost geen extra verzoek

Belangrijk om apart te noemen, want het is de helft van de zorg: **een korting
tonen kost geen enkele API-call extra.** De kortingsregels staan in ónze
database, niet bij de leverancier. De productpagina haalt het artikel toch al
op; er gaat alleen een percentage overheen.

Die regels zijn bovendien klein en veranderen zelden, dus ze passen in het
geheugen van de server met een verversing van een minuut. Dat maakt ook het
lezen uit de database bijna gratis.

Eén vormkeuze die daarbij hoort: een kortingsregel moet een **categorie** kunnen
aanwijzen, niet alleen losse artikelen. "15% op alle remschijven" is dan één
regel in plaats van tweehonderd.

### Waar de klant de aanbiedingen ziet — VASTGESTELD 2026-09-16

De afgeprijsde artikelen komen in de **bannerkolom van de hero**, rechts naast
het zoekpaneel, als een blok dat vanzelf doorschuift. Met de productfoto's van
de leverancier; die komen al mee met het artikel.

Die plek stond er eigenlijk al voor klaar. In `components/home/hero.tsx` staat
sinds de bouw:

> "Geen fotobanner met aanbiedingen zoals de concurrent: wij hebben nog geen
> acties, en een verzonnen korting tonen zou misleidend zijn. Dit blok verkoopt
> wat wél waar is."

Die reden vervalt zodra er echte kortingen zijn. Wat er stond blijft dus geen
principe, het was een plaatshouder.

**Zonder lopende actie blijft de banner zoals hij nu is.** Geen lege carrousel
en geen "binnenkort aanbiedingen": dan is het blok met de drie voordelen nog
steeds het eerlijkste wat we kunnen tonen.

Vier dingen die eraan vastzitten:

- **De drie voordelen mogen niet verdwijnen.** "Gratis verzending vanaf € 100"
  en "14 dagen bedenktijd" zijn precies de zinnen die twijfelaars overhalen, en
  de verzendgrens is ook een verkoopargument op zichzelf. Ze verhuizen naar een
  smalle strook onder de hero, niet naar de prullenbak.
- **Vanzelf doorschuiven vraagt een pauzeknop.** WCAG 2.2 (succescriterium
  2.2.2) eist dat bewegende inhoud die langer dan vijf seconden doorloopt te
  stoppen is. Daar hoort ook bij: stilstaan zodra de muis erop staat of iemand
  er met het toetsenbord in komt, en helemaal niet bewegen bij
  `prefers-reduced-motion` — die regel staat al in `.claude/rules/frontend.md`.
- **Dit is het grootste beeld van de pagina en dus de LCP.** Het eerste artikel
  moet in de HTML staan die de server stuurt, niet pas door JavaScript worden
  opgehaald, met `priority`, vaste afmetingen en een `sizes`. Anders ruilen we
  omzet uit aanbiedingen in tegen een tragere homepage.
- **De homepage is de drukste pagina**, dus de lijst met aanbiedingen wordt
  gecacht. Niet per bezoeker de catalogus bevragen voor een rijtje dat een dag
  hetzelfde blijft.

Vijf tot acht artikelen is genoeg. Niemand ziet dia negen.

**Let op de eerste maand.** De doorgestreepte "van"-prijs mag pas getoond worden
als er dertig dagen prijsgeschiedenis is (zie hierboven). Tot die tijd toont het
blok de nieuwe prijs met een kortingsvlag, zonder oude prijs ernaast. Dat is
geen tekortkoming maar de wet.

### GEBOUWD 2026-09-17 — wat er staat en wat er níet in kan

De carrousel staat er, met pauzeknop, stilstand bij muis en toetsenbord en géén
beweging bij `prefers-reduced-motion` (alle drie gemeten in de browser). De drie
voordelen zijn verhuisd naar een strook onder de hero, zoals hierboven
afgesproken. Daarnaast is er `/nl/aanbiedingen` voor wie ze allemaal wil zien.

Twee dingen die bij het bouwen bleken en die je moet weten voordat je een actie
aanzet:

- **Een categoriekorting op onderdelen kan niet**, en het paneel biedt hem
  daarom niet aan. De categorieboom van Wearparts hangt aan een auto
  (`/category` zonder `carId` geeft ERR_MISSING_MANDATORY_PARAMETER), en een
  artikel dat via het zoekveld binnenkomt draagt helemaal geen categorie maar
  `zoekresultaat`. Dezelfde korting zou dus op de ene pagina wél gelden en op
  de andere niet. Wat wél kan: de hele groep onderdelen, of één artikel —
  **en sinds 2026-09-22 ook één soort onderdeel, zie hieronder.**
- **Familie- en categorieacties op onderdelen komen niet in de carrousel.** Ze
  werken gewoon in de winkel — daar wordt per artikel gekeken — maar de
  aanbiedingenlijst redeneert andersom (van regel naar artikelen) en kan die
  catalogus niet bevragen zonder gekozen auto. Eén artikel aanwijzen kan wel.
  **Bijgesteld 2026-10-01:** het artikel komt er nog steeds niet in, maar de
  actie zelf wél — als aankondiging met een knop naar de autokeuze. Zie
  "OPGELOST 2026-10-01" hieronder.

De kortingsvlag ("-15%") staat er ook, zonder doorgestreepte van-prijs. Dat is
geen tussenoplossing maar de wet: tot er dertig dagen prijsgeschiedenis is mag
die tweede prijs er niet bij.

### UITGEBREID 2026-09-22: korting op één soort onderdeel

Gevraagd door de eigenaar: bij onderdelen zat er niets tussen "alle
onderdelen" en "dit ene artikel", terwijl bij de prijsregels wél een soort te
kiezen was. Dat gat is gedicht met dezelfde sleutel als daar — het
TecDoc-soortnummer uit `src/lib/admin/part-kinds.ts` (#17).

**Waarom dat wél mag en een categorie niet.** Het soortnummer staat op het
artikel zelf en komt met elk artikel mee, ongeacht hoe de klant erop uitkomt.
De hierboven beschreven fout — op de ene pagina wel, op de andere niet — kan
hier dus niet optreden.

GEMETEN 2026-09-22 met een tijdelijke actie van 12% op soort 7 (Oliefilter),
naast een lopende actie van 3% op de hele groep onderdelen:

| Waar | Artikel | Korting |
|---|---|---|
| Categoriepagina oliefilter | BOSCH F 026 407 143 | −8% |
| Productpagina van datzelfde artikel | idem | −8% |
| **Zoekresultaat, dus zonder categorie** | FEBI BILSTEIN Oliefilter 172139 | **−9%** |
| Zoekresultaat, pakking oliefilterhuis | ELRING 763.260 | −3% |
| Categoriepagina remschijf | — | −3% |

Twee dingen staan daarmee vast. De korting volgt het artikel tot in het
zoekresultaat (en dus tot in de winkelwagen, die langs dezelfde `partById`
loopt), en hij raakt alleen het gekozen soort: een pakking vóór een
oliefilterhuis houdt gewoon de 3% van de groep.

Dat het geen 12% is maar 8 of 9 is geen fout maar de marge-ondergrens: op
oliefilters staat een prijsregel van 10% opslag, en daar past hoogstens 9%
korting in (#17). De actie wordt dus per artikel getrimd in plaats van
geweigerd.

**Wat het niet verandert:** zo'n actie komt nog steeds niet met artikelen in
de carrousel (sinds 2026-10-01 wel met een aankondiging, zie hieronder) en
krijgt geen doorgestreepte van-prijs. Beide om dezelfde reden als bij een
familieactie op onderdelen — die catalogus is niet te bevragen zonder gekozen
auto, dus de nachtelijke prijsmeting heeft er geen artikelen van. De
kortingsvlag zelf staat er wel.

De database kent de waarde sinds `db/migrations/0008_discount_kind.sql`.

### OPGELOST 2026-10-01: de actie op onderdelen stáát nu in de hero

De eigenaar had twee acties lopen — 10% op banden, 2% op onderdelen — en zag op
zijn homepage alleen banden. Terecht de vraag of die tweede wel werkte.

**Hij werkte.** GEMETEN 2026-10-01 op de live winkel, zoeken op "oliefilter":

| Artikel | Prijs | Vlag |
|---|---|---|
| ELRING pakking 816.965 | € 1,85 | −2% |
| FEBI oliefilter 172139 | € 1,70 | −1% |
| FEBI afdichtring 35618 | € 0,28 | −3% |

Dat gewiebel tussen 1 en 3 procent is afronding en geen fout in de regel: de
prijs gaat in hele centen en het getal op de vlag wordt naar beneden afgerond.
Bij € 1,11 is twee procent twee cent, en 2 van 111 is 1,8% → er staat −1%. Bij
€ 0,28 is één cent al 3,5%. Boven een euro of twee staat er altijd netjes −2%.
Het alternatief is een percentage tonen dat de klant niet terugziet in het
bedrag, en dat is precies wat we bij de "van"-prijs ook niet doen.

**Wat er wél ontbrak was de aankondiging.** De regel hierboven ("komt niet in
de carrousel") klopte technisch, maar het gevolg was dat een actie op de
grootste productgroep van de winkel nergens te zien was. Daarom is een dia
voortaan een artikel **óf** een aankondiging: foto uit `public/categorieen/`,
de kortingsvlag, "Nu tot 2% korting op alle onderdelen" en een knop. Zo'n
aankondiging staat vooraan, want hij is het enige dat anders onzichtbaar
blijft, en zijn beeld staat op onze eigen server — dat scheelt de LCP een
verbinding met de media-servers van de leverancier.

**Drie keuzes die erin zitten en een reden hebben:**

- **"Nu tot 2%", niet "2%".** De marge-ondergrens kan een korting per artikel
  kleiner maken dan de actie zegt (zie de meting van 2026-09-22 hierboven: 12%
  werd 8). Bij twee procent gebeurt dat praktisch nooit, maar deze zin moet ook
  kloppen als er ooit veertig procent staat.
- **De knop hangt af van wat we van de klant weten.** Heeft hij een auto
  gekozen, dan gaat het TecDoc-nummer mee (`/nl/onderdelen?auto=128136`) en
  staat hij meteen in de categorieën. Zo niet, dan naar "Mijn auto", want dáár
  staat het kentekenveld — de onderdelenpagina zonder auto zegt alleen dát je
  er een moet kiezen. Die auto staat in localStorage, dus de dia is een
  clientcomponent.
- **Een soortregel zonder naam wordt géén dia.** Staat het soortnummer niet
  (meer) in `PART_KINDS`, dan is er niets te noemen, en "korting op alle
  onderdelen" zou meer beloven dan de regel geeft.

**Wat dit níet oplost:** de doorgestreepte van-prijs. De nachtelijke
prijsmeting loopt op dezelfde grens vast (`lib/prices/snapshot.ts`) en heeft
van zo'n actie geen artikelen om te meten. Een actie op onderdelen houdt dus
alleen de vlag. Wil je dat ook dichten, dan is de weg die er ligt: zoeken op
naam werkt wél zonder auto (`searchParts`), dus een handvol veelgezochte
termen zou een lijst opleveren. Daar hoort dan wel een prijsondergrens bij —
zoeken zonder auto bracht hierboven een afdichtring van € 0,28 naar boven, en
dat is geen aanbieding om mee te adverteren.

### GEBOUWD 2026-09-17: de prijsmeting, en wat hij kost

De eigenaar vroeg of dit niet te veel API-verzoeken kost, en of het niet met een
SQL-trigger kon. Allebei beantwoord met een meting op het echte account.

**Wat het kost.** De eerste echte meting van zijn winteractie:

| | |
|---|---|
| Acties | 1 (25% op Auto / SUV) |
| Artikelen gemeten | **1.603** |
| API-verzoeken | **4** |
| Tijd | 110 seconden |

Eén verzoek draagt 500 prijzen, dus de rekening gaat over het aantal acties en
niet over het aantal artikelen. De leverancier staat 100 verzoeken per minuut
toe voor de héle winkel; dit kost er vier per dag. **Zonder lopende actie kost
het nul.**

**Waarom geen SQL-trigger of stored procedure.** Gemeten op de database:
`event_scheduler` staat op `OFF` en de winkelgebruiker heeft alleen
`GRANT USAGE ON *.*` — hij mag hem niet aanzetten. Maar de doorslaggevende
reden is een andere: **de prijzen staan niet in de database maar achter de API
van de leverancier, en MariaDB kan geen HTTP-verzoek doen.** Een trigger vuurt
op een tabelwijziging, een procedure alleen als iemand hem aanroept; geen van
beide kan iets ophalen.

Het hostingpakket toont geen taakplanner in hPanel. Daarom drie ingangen die
allemaal dezelfde dag claimen in `job_runs`:

1. een cron-taak die `GET /api/jobs/prices` aanroept met `CARO_JOB_TOKEN`;
2. de klok in de server zelf (`instrumentation.ts`), die elk uur kijkt;
3. de knop **Nu meten** in het beheerpaneel.

De eerste die de dag claimt draait; de rest krijgt "overgeslagen" terug. De
cron-taak mag dus gerust elk uur lopen.

### Het venster ligt vóór de actie — GEVONDEN BIJ HET NAREKENEN

De eerste opzet nam de laagste prijs van de dertig dagen vóór **vandaag**. Dat
werkt niet: dan zit de actieprijs zelf in dat venster, is de laagste prijs
altijd gelijk aan wat het artikel nu kost, en verschijnt er nooit een
van-prijs. Het venster hoort te liggen vóór de **startdatum van de actie** —
dat is ook wat de richtlijn zegt ("voorafgaand aan de toepassing van de
prijsvermindering").

Daar volgt een werkregel uit die de beheerder moet kennen:

> **Plan een actie een maand vooruit en de doorgestreepte van-prijs mag.
> Begin je hem vandaag, dan ziet de klant alleen het percentage.**

Bewezen met dertig dagen geplante geschiedenis op één band, waarvan één dag
lager stond: de winkel toonde **€ 44,00** (die laagste dag) en niet de € 45,98
van de dag ervoor. De verzonnen geschiedenis is daarna verwijderd.

### Kortingscodes

Gekeurd op de server, in `startPayment()` vlak voordat de betaling wordt
aangemaakt — daar wordt het bedrag al opnieuw uitgerekend en dat blijft de enige
plek waar het bedrag ontstaat (CLAUDE.md: een bedrag dat naar een betaaldienst
gaat komt nooit uit de browser).

**Vastgesteld 2026-09-14:**

| Keuze | Besluit |
|---|---|
| Soort korting | **Alleen een percentage.** Geen vaste bedragen — dat scheelt een halve rekenmachine aan randgevallen |
| Minimum bestedingsbedrag | **Zonder verzendkosten.** De grens kijkt naar de artikelen, niet naar het verzendtarief |
| Looptijd | **Startdatum én einddatum**, allebei door de beheerder in te vullen. Een actie kan dus vooruit gepland worden |
| Maximaal aantal keer | **Optioneel.** Leeg = onbeperkt |

Twee dingen die hieruit volgen en die nog niemand heeft beslist — mijn voorstel
erbij, zeg het als je er anders over denkt:

- **Telt de korting mee voor gratis verzending (€ 100)?** Een code van 20% op
  een bestelling van € 110 maakt daar € 88 van. *Voorstel: de grens kijkt naar
  het bedrag ná de korting.* De klant betaalt dan immers € 88, en gratis
  verzending weggeven op geld dat niet binnenkomt kost twee keer.
- **Mag een code op een artikel dat al in de aanbieding is?** *Voorstel: nee.*
  Anders stapelen twee kortingen tot onder de ondergrens en moet de winkel de
  code bij het afrekenen alsnog weigeren — precies op het moment dat de klant
  wil betalen. Een regel vooraf ("geldt niet op afgeprijsde artikelen") is
  eerlijker dan een weigering achteraf.

Een code die de bestelling op nul zet kan niet: Mollie weigert een betaling van
nul. Dat is een randgeval om bewust af te vangen, geen theoretisch probleem.

### BEANTWOORD 2026-09-17 door de eigenaar, en gebouwd

Allebei de voorstellen hierboven zijn akkoord:

- **de gratis-verzendgrens kijkt naar het bedrag ná de korting**;
- **een code geldt niet op artikelen die al in de aanbieding zijn** — hij telt
  alleen over de rest van de wagen, en het minimumbedrag kijkt naar datzelfde
  bedrag zodat drempel en korting over hetzelfde geld gaan.

Bij het bouwen kwam er een derde regel bij, die niemand had bedacht maar die
uit de eerste twee volgt. **Een korting mag een bestelling nooit duurder
maken.** GEMETEN: € 100 aan artikelen is gratis verzonden; met een code van 5%
werd dat € 95 + € 7,45 verzendkosten = € 102,45. De klant betaalde dus méér
mét zijn code. Nu houdt hij in dat geval de verzending die hij zonder code ook
had gekregen. In alle normale gevallen — een korting groter dan het
verzendtarief — verandert er niets: 10% op € 110 kost nog steeds € 7,45
verzending en komt uit op € 106,45.

**Één keer per klant hangt aan de database, niet aan een controle in code.** De
unieke sleutel `(code_id, email_key)` is wat het afdwingt; twee bestellingen
tegelijk lezen allebei "nog niet gebruikt" en de tweede ketst af. Aftekenen
gebeurt pas als er betaald is, dus een afgebroken checkout kost de klant zijn
enige kans niet. Ketst het af terwijl het geld al binnen is, dan gaat de
bestelling gewoon door en komt het in de log — een betaalde klant zijn
bevestiging onthouden om een teller is de verkeerde afweging.

---

## 17. Eigen prijzen — VASTGESTELD 2026-09-19

De eigenaar wil zelf bepalen wat een artikel kost, per groep in plaats van per
artikel. Zijn woorden: *"de huidige prijzen marge op de webshop mag weg, vanaf
het beheerderportaal vult de beheerder een procent, bijv. 10%, dus inkoopprijs
van Alzura verhogen met 10%."*

Dat vervangt de strategie uit #5 (de adviesprijs van de leverancier volgen),
en het is een grotere ingreep dan het klinkt. **GEMETEN op de echte
catalogus:** een GOODYEAR UG9+ 195/65 R15 kost € 38,00 met de adviesprijs en
**€ 27,14** met een opslag van 10% — bijna dertig procent lager. De
adviesprijs ligt netto gemeten zo'n 37–55% boven de inkoop (#5), dus een
opslag van 10% is een heel ander winkelmodel: scherp zitten en het van volume
hebben.

(Die € 38,00 stond hier eerst als € 45,98. Dat was de btw-fout uit #5, die op
19 september is rechtgezet; het verschil tussen de twee regimes is dus kleiner
dan het eerst leek, maar nog altijd fors.)

Dat is de keuze van de eigenaar en hij is gebouwd. Wel met de kanttekening die
hij bij het invullen ziet: van 10% op een inkoop van € 50 blijft € 5 over,
vóór de betaalkosten van Mollie (~€ 0,29 per iDEAL-transactie), de € 6,90 die
Tyre24 per zending rekent en de retouren binnen de bedenktijd.

### Drie regels die het veilig houden

1. **Zonder regel staat de prijs van de leverancier er onaangeroerd.** Geldt
   er voor een artikel geen enkele prijsregel, dan is de verkoopprijs de
   adviesprijs van Alzura — die al inclusief btw is (#5), dus óók daar tellen
   we niets bij op. Een leeg veld mag niet
   betekenen dat de winkel ineens bijna op inkoopprijs verkoopt (dat zou het
   bij een lege tabel wél doen), maar het mag er evenmin toe leiden dat wij
   een bedrag tonen dat de leverancier niet vraagt.

   **AANGESCHERPT 2026-09-19** op verzoek van de eigenaar: de ondergrens van
   25% lag hier eerst nog overheen (`max(advies, inkoop x 1,25)`). Dat tilde
   artikelen waar de adviesprijs krap boven de inkoop zit stilletjes omhoog,
   en dan is het niet meer de prijs van de leverancier. De grens geldt nu nog
   alleen als er **geen** adviesprijs bij een artikel staat; élk gemeten
   artikel had er een, dus dat is een noodgreep en geen strategie.
2. **De ondergrens van 25% geldt niet mét een opslag.** Dat lijkt tegendraads
   maar is precies het punt: die grens zou een opslag van 10% naar 25% tillen
   en dus negeren wat de eigenaar invulde. Wat er in álle gevallen wél geldt
   is dat we nooit onder de inkoopprijs verkopen — ook niet als een
   adviesprijs daar ooit onder zou duiken.

   Voor een korting zónder prijsregel blijft de bodem 25% marge, maar nooit
   hoger dan de prijs zelf. Zonder die aftopping zou een artikel waarvan de
   adviesprijs onder die bodem ligt elke korting stil laten wegvallen.
3. **Een korting kan nooit groter zijn dan de opslag.** Bij 10% opslag past er
   hoogstens 9% korting (1 − 1/1,10 = 9,09%); het kortingsformulier weigert
   meer en zegt wat er wél kan — dezelfde regel als in #14.

### De sleutel verschilt per familie, en dat is geen willekeur

| Familie | Waarop een regel kan |
|---|---|
| Banden, velgen, toebehoren | hele winkel, familie, **categorie**, artikel |
| Onderdelen | hele winkel, familie, **soort onderdeel**, artikel |

**Bij onderdelen kan een categorieregel niet.** De categorieboom van Wearparts
hangt aan een auto en een artikel dat via het zoekveld binnenkomt draagt
helemaal geen categorie maar `zoekresultaat` (#7). Bij een korting was dat al
verwarrend; bij een prijs is het onacceptabel, want het afrekenen zoekt het
artikel op id en zou dan een ánder bedrag uitrekenen dan de klant zag.

Daarvoor in de plaats komt het **TecDoc-soortnummer**, dat op het artikel zelf
staat en dus overal hetzelfde is. GEMETEN 2026-09-19 op twee auto's, identiek
in beide bomen: oliefilter 7, luchtfilter 8, interieurfilter 424, remblok 402,
remschijf 82, motorolie 3224, accu 1, wisserblad 298, bougie 686, schokdemper
854, distributieriem 1123. Die elf staan in `src/lib/admin/part-kinds.ts` en
zijn precies de rij "meest gezocht" die de klant ziet.

**Een prijsregel is geen aanbieding.** Zet de eigenaar een prijs lager, dan is
dat zijn nieuwe prijs: geen kortingsvlag, geen doorgestreepte van-prijs, niet
op de aanbiedingenpagina. Voor een tijdelijke verlaging zijn de kortingsregels
er (#14). Dat onderscheid is niet cosmetisch — een "van"-prijs mag alleen bij
een *aangekondigde* verlaging en vraagt dertig dagen prijsgeschiedenis.

### Bij het bouwen: dezelfde valkuil als bij de kortingscodes

Het formulier in het paneel is een client component en importeerde
`maxDiscountPercent` uit `lib/prices/markup.ts` — dat bestand praat met de
database, dus de MySQL-driver belandde in de browserbundel en de hele pagina
gaf HTTP 500 met "Can't resolve net". Precies wat er 2026-09-17 met
`discounts/codes.ts` gebeurde. Het rekenwerk staat nu in `markup-math.ts`,
zonder database eromheen.

**Typecheck en lint zien dit geen van beide.** De enige controle die het vangt
is de pagina openen of `pnpm build` draaien.

---

## 18. Beoordelingen van klanten — VASTGESTELD 2026-09-19

De eigenaar wil beoordelingen ophalen per mail, ze bewaren en op de webshop
tonen. Zijn keuzes: **twee soorten in één formulier** — één cijfer voor de
webshopervaring en één voor de bestelling — plus optioneel een cijfer per
artikel.

### Wanneer de uitnodiging uitgaat

We weten niet wanneer een pakket bezorgd is; er komt geen statusbericht van de
vervoerder. Wat er wél is, is `purchased_at`: het moment waarop de eigenaar bij
de groothandel inkocht (#10, dat blijft handwerk).

> **Zeven dagen na de inkoop.** Heeft hij die niet afgetekend, dan veertien
> dagen na de betaling.

Die tweede termijn is laat en met opzet: te vroeg vragen om een oordeel over
een pakket dat er nog niet is, is erger dan te laat vragen. In het paneel zit
een knop **Nu uitnodigen** voor als hij weet dat het bezorgd is.

De taak hangt aan dezelfde klok en dezelfde dagclaim als de prijsmeting
(`job_runs`), en aan hetzelfde cron-adres — één cron-taak dekt nu beide.
Hoogstens 25 mails per keer: de bevestigingsmails van bestellingen gaan over
dezelfde mailbox en die mogen nooit achter een stapel verzoeken blijven staan.

### Wat de wet hier vraagt, en wat dat betekent voor de knoppen

**Negatieve beoordelingen wegfilteren mag niet.** Sinds de Omnibus-richtlijn
is selectief publiceren een oneerlijke handelspraktijk, en de ACM handhaaft
erop. Daar volgt de hele opzet van het paneel uit:

- een beoordeling staat **meteen** op de site, er is geen goedkeuringsstap;
- **verbergen kan alleen mét een reden**, die in de database én in het logboek
  komt. Dat is het bewijs dat je verbergt om misbruik en niet om een cijfer;
- wat je bij een klacht doet is er **openbaar op antwoorden**. Dat leest voor
  een volgende klant beter dan vijf keer vijf sterren.

**"Geverifieerde aankoop" mag je alleen zeggen als het waar is.** Daarom komt
de uitnodiging per mail, werkt de link één keer, en komen de artikelen waar
een cijfer op kan uit de bestelling zelf — niet uit het formulier. Met een
geldige link kun je dus geen cijfer plakken op iets wat je nooit kocht.

**De markering voor Google komt er pas met echte beoordelingen.**
`aggregateRating` telt alleen wat zichtbaar is, dus wat de bezoeker kan
nalezen. Dat stond al als regel in `.claude/rules/frontend.md` en blijft
staan; alleen de reden om hem leeg te laten vervalt.

### GEVONDEN 2026-09-25: "Nu uitnodigen" kon niet uitnodigen

De eigenaar drukte op de knop en er gebeurde niets. Nagelopen in de database:
de knop had gedraaid en netjes `invited: 0, errors: 0` gemeld. Dat klopte ook
— zijn twee betaalde bestellingen (20 en 24 september, geen `purchased_at`)
zijn pas op 4 en 8 oktober aan de beurt.

**Maar dat is niet wat de knop belooft.** Hierboven staat: *"In het paneel zit
een knop Nu uitnodigen voor als hij weet dat het bezorgd is."* Wat hij deed
was alleen de **dagclaim** overslaan (`force: true`), niet de wachttermijn van
zeven of veertien dagen. Hij verstuurde dus wat tóch al aan de beurt was, en
dat is precies het geval waarin je niet hoeft te drukken.

Rechtgezet met twee dingen op de beoordelingenpagina:

1. **Een lijst "nog niet uitgenodigd"** met per bestelling de datum waarop het
   vanzelf gebeurt. Alleen al daarmee is het antwoord zichtbaar in plaats van
   een stille nul.
2. **Een knop per bestelling** die de wachttermijn wél overslaat, met een
   bevestiging ertussen. Per bestelling en niet in bulk, want de belofte gaat
   over déze zending waarvan de beheerder weet dat hij bezorgd is.

Wat er niet verandert: betaald zijn, nog geen uitnodiging hebben, en de unieke
sleutel die een tweede mail tegenhoudt. Die drie bewaakt de handmatige weg
net zo goed als de dagelijkse taak.

**De lijst toont geen naam en geen mailadres**, alleen het ordernummer. Deze
pagina mag ook een marketingmedewerker openen en klantgegevens horen daar niet
(#19).

### Wat er niet in zit

- **Geen mailinglijst en geen uitschrijflink.** Dit is één bericht per
  bestelling over een bestelling die de klant net kreeg; dat valt onder de
  klantrelatie. Een uitschrijflink zou misleidend zijn, want er is geen lijst
  (#15 blijft geparkeerd).
- **Geen gemiddelde per product op de productpagina.** De gegevens liggen er
  wél klaar (`review_products` draagt het artikelnummer), maar met dit
  ordervolume zou er maandenlang "1 beoordeling" bij een artikel staan en dat
  zegt niets. Zodra er genoeg zijn is het een query, geen verbouwing.

---

## 16. Privacyverklaring en cookiebanner — VASTGESTELD 2026-09-17

De eigenaar vroeg: nu we mailadressen in een database bewaren, moet de
privacyverklaring dan aangepast worden, en is er een cookiebanner nodig?

**Privacyverklaring: ja, en dat is gebeurd.** Er stond alleen in wat er op het
apparaat van de bezoeker terechtkomt. Wat er op ónze server staat — naam,
adres, mailadres, telefoon, wat er besteld is, de factuur — ontbrak, terwijl
dat juist het stuk is dat de AVG wil zien: welke gegevens, waarvoor, op welke
grondslag en hoe lang. Er staat nu een tweede tabel op `/nl/privacy` met vier
regels, en de bewaartermijn van zeven jaar (fiscale bewaarplicht) staat er
eindelijk expliciet bij.

Eén regel was echt nieuw en niet af te leiden uit de oude tekst: bij een
kortingscode met "één keer per klant" bewaren we het **mailadres apart van de
bestelling**, in kleine letters en niet gehasht (`discount_code_uses`). Het
moet daar blijven staan óók als de bestelling ooit verdwijnt, anders is de
code opnieuw te gebruiken. Dat is de enige plek in het schema waar een
mailadres buiten een bestelling om bewaard wordt.

**Cookiebanner: nee.** De toestemmingsplicht van art. 11.7a Telecommunicatiewet
gaat uitsluitend over het plaatsen van of lezen van gegevens **op het apparaat
van de bezoeker**. Wat een server in zijn eigen database zet valt daar niet
onder — dat is een AVG-vraag, en die is hierboven beantwoord. De vijf sleutels
in de browser zijn onveranderd en alle vijf noodzakelijk of zelfgekozen; de
uitzondering van lid 3 blijft dus gelden.

### Er staat nu wél een strook — maar hij vraagt niets — 2026-10-14

De eigenaar vroeg alsnog om een cookiebanner in de webshop. Dat botst met het
besluit hierboven, dus eerst wat er precies niet mag en wat wel.

**Toestemming vragen kan hier niet eerlijk.** Een banner met een weigerknop
belooft een keuze. Wat de bezoeker hier zou weigeren is zijn eigen
winkelwagen, zijn bezorggegevens, zijn taal, zijn thema en de auto die hij
koos — klikt hij "weigeren", dan moet de wagen leeg blijven. Toestemming
vragen voor iets dat je niet kunt weigeren is misleidend, en de ACM ziet dat
net zo.

**Wat wél kan is het vertellen.** Er staat sinds vandaag een strook onderaan
het scherm (`components/cookie-notice.tsx`): wat er op het apparaat komt en
waarom, geen tracking, geen derden, een link naar de privacyverklaring en één
knop om hem weg te doen. Hij vraagt niets en blokkeert niets, dus hij is geen
toestemmingsbanner — en voor de bezoeker ziet het eruit als wat de eigenaar
vroeg.

Vier dingen die eraan vastzitten:

- **De strook onthoudt zelf iets**, namelijk dat je hem weggeklikt hebt
  (`caro-cookie-notice` in localStorage). Die sleutel staat daarom in de
  tabel op `/nl/privacy` en in @docs/PRIVACY.md. Een melding over opslag die
  zijn eigen sleutel verzwijgt zou een rare zijn.
- **Hij staat niet in de HTML van de server.** Of iemand hem al weggeklikt
  heeft staat in zijn browser, en de server weet dat niet; meesturen zou hem
  laten flitsen bij iedereen die hem allang kent. Daarom
  `useSyncExternalStore` met "weggeklikt" als serverantwoord, en geen
  `useState` in een effect — dat laatste weigert de lintregel
  `react-hooks/set-state-in-effect` ook.
- **Zonder opslag blijft hij werken.** In een privévenster kan `localStorage`
  gooien; dan verschijnt de strook bij elke verse paginalading opnieuw, maar
  de knop doet het wel (het weggeklikt-zijn staat eerst in het geheugen, dan
  pas in de opslag).
- **De kop op de privacypagina is omgezet** van "Waarom je geen cookiebanner
  ziet" naar "Waarom we geen toestemming vragen", met één zin erbij over de
  strook. Een pagina die zegt dat je niets ziet terwijl er iets staat, klopt
  niet meer.

**Dit is niet de banner die je nodig hebt zodra er een derde partij bij komt.**
Vervang hem dan door een echte, mét voorafgaande blokkering — weigeren net zo
makkelijk als accepteren, en niets laden voordat er geklikt is. Hergebruik de
strook daar niet voor: hij heeft geen toestemmingsopslag en blokkeert niets.

**De banner komt er wél** zodra er iets bijkomt dat geen van beide is:
analytics, een advertentiepixel, een ingesloten YouTube-speler of een
chatwidget van een derde. Dan moet het een banner **mét voorafgaande
blokkering** zijn: weigeren net zo makkelijk als accepteren, en niets laden
voordat er geklikt is. Een banner die nu al zou vragen om toestemming voor de
winkelwagen is misleidend — je kunt er geen nee tegen zeggen.

Onderbouwing en de bijwerkinstructie staan in @docs/PRIVACY.md.

---

## 20. Retourneren — VASTGESTELD 2026-09-28

De eigenaar: *"we benoemen nergens retourneren in de webshop. Klanten krijgen
al een retourticket per post in hun bestellingen, maar het moet natuurlijk
bekend gemaakt worden bij de beheerder om vervolgens geld terug te storten."*

Dat klopte half. Retourneren **stond** er wel — in de voorwaarden, bij de
veelgestelde vragen en op elke productpagina ("14 dagen bedenktijd") — maar er
was geen **weg om het te doen**: geen formulier, geen retouradres, en niet het
modelformulier voor herroeping dat art. 6:230m BW verplicht stelt.

### Ja, een ordernummer is te controleren — maar nooit alleen

De vraag was of de shop kan nakijken of een ordernummer bestaat en betaald is
voordat het formulier verstuurd wordt. Dat kan, en het gebeurt ook. **Maar
niet op het nummer alleen.**

Een kenmerk is `CARO-20260924-G5QG`: de datum is te raden en er blijven vier
tekens over. Een formulier dat op een kaal nummer antwoordt "deze bestelling
bestaat en is betaald" is een raadmachine — je leest ermee af dat er op een
bepaalde dag besteld is. De winkel wist dat al: de statuslink draagt sinds de
bouw een apart toegangsteken, juist omdat *"iemand anders zijn bestelling kan
opvragen door het kenmerk te raden"* (lib/orders/types.ts).

Daarom twee ingangen, allebei met twee gegevens:

| Waar vandaan | Bewijs |
|---|---|
| Link in de bevestigingsmail (`?ref=…&t=…`) | het toegangsteken van de bestelling |
| `/nl/retour` met de hand | ordernummer **+** het mailadres van de bestelling |

En één antwoord als het paar niet klopt: "niet gevonden". Nooit "het nummer
bestaat maar het adres klopt niet" — dat is precies de mededeling die het
raden weer mogelijk maakt. GEMETEN 2026-09-28: goed nummer met een vreemd
mailadres geeft dezelfde melding als een verzonnen nummer.

### Wat de wet bepaalt, en wat dat in code werd

Drie regels zitten in `lib/returns/eligibility.ts` en zijn geen keuze:

1. **Verzendkosten gaan alleen mee terug bij een volledige herroeping**
   (art. 6:230r lid 2 BW). Houdt de klant één artikel, dan is er verzonden en
   blijven de kosten staan. Eerdere retouren tellen mee: wie eerst het ene en
   later het andere artikel terugstuurt, heeft uiteindelijk alles herroepen.
2. **Terugbetalen binnen veertien dagen na de melding**, maar wachten mag tot
   het pakket binnen is (art. 6:230s lid 3 BW). Vandaar de tussenstap "pakket
   ontvangen" in het paneel, en een melding op het dashboard zodra er iets
   openstaat — dit is het enige scherm in het paneel waar een klok op staat.
3. **De reden is een keuze en geen vrij tekstveld**, want het zijn vier
   verschillende rechten: bedenktijd loopt veertien dagen, een defect valt
   onder garantie en loopt twee jaar. Het formulier **weigert daarom niets op
   de datum**. Het rekent de bedenktijd wel uit en zet hem in de melding aan
   de beheerder, met erbij dat hij vanaf de betaling gerekend is en niet vanaf
   ontvangst — die datum weten we niet, er komt geen bericht van de vervoerder
   (#18).

Een kortingscode wordt naar rato verrekend. Zonder dat krijgt iemand die met
20% korting kocht en één artikel terugstuurt de volle prijs terug, en verdient
hij aan zijn retour.

### Terugbetalen via Mollie, niet met de hand

Keuze van de eigenaar, en het scheelt een persoonsgegeven: een terugbetaling
op de oorspronkelijke betaling gaat naar dezelfde rekening als waarmee betaald
is, dus we vragen geen IBAN en bewaren geen bankgegevens. Wat we opslaan is
het `re_…`-kenmerk dat Mollie teruggeeft.

Vier dingen zitten met opzet zo in `app/beheer/retouren/actions.ts`:

- **Het bedrag komt uit de database**, niet uit het formulier. Lager mag
  (waardevermindering, art. 6:230s lid 3), hoger weigert de server.
- **Mollie eerst, de database daarna.** Andersom zou een mislukte terugboeking
  als "terugbetaald" in de administratie staan, en dan wacht de klant op geld
  dat nooit komt.
- **Het retournummer gaat als idempotentiesleutel mee**, zodat twee tabbladen
  samen één terugboeking opleveren. De database kan een dubbele klik ook
  tegenhouden, maar pas nádat het geld al weg zou zijn.
- **Lukt Mollie wél en de database niet**, dan zegt het scherm dat met zoveel
  woorden en staat het `re_…`-kenmerk in het logboek. Dat is de enige plek
  waar het dan nog staat.

`retouren` is een eigen recht en staat **alleen bij de eigenaar** (#19): er
gaat geld naar buiten én de aanvraag draagt naam en mailadres.

### Nagelopen 2026-09-29: vier dingen die geld raakten

Een codereview over dit werk leverde zes punten op; drie ervan konden geld
kosten. Wat eruit kwam en waarom het zo is opgelost:

**Twee aanvragen tegelijk gaven twee retouren.** `hasOpenReturn()` las eerst en
schreef daarna, en daartussen past een tweede verzoek: twee tabbladen leverden
twee retouren op dezelfde artikelen, en dus twee terugbetalingen voor één
pakket. Precies de fout die bij de kortingscodes met een unieke sleutel is
dichtgezet (#14).

Een unieke sleutel kon hier niet. Hij zou op een gegenereerde kolom moeten
staan ("het ordernummer zolang het retour openstaat, anders NULL"), en
**MariaDB 11.8 weigert op dit account élke uitdrukking in een
GENERATED ALWAYS AS-clausule** — errno 1901, ook op `CONCAT(kolom)`, zowel
STORED als in een CREATE TABLE. Gemeten met een wegwerptabel.

Daarom begint `createReturn()` nu met `SELECT … FOR UPDATE` op de orderrij en
doet de controle *binnen* die transactie. Het tweede verzoek wacht tot het
eerste klaar is, ziet dan het lopende retour en schrijft niets. Dat is geen
controle in code maar een serialisatiepunt van de database. GEMETEN 2026-09-29
met twee verbindingen tegelijk: één retour aangemaakt, de tweede kreeg
"loopt al" — en de klant krijgt die melding ook te zien.

**Een negatief bedrag werd één cent.** Het paneel kapte het bedrag af met
`Math.max(1, …)`. Een getypte "-5" werd daardoor een terugboeking van € 0,01
die het retour meteen op 'terugbetaald' zette — en dan kon de rest er niet meer
doorheen. Buiten bereik wordt nu geweigerd met een melding, niet afgekapt.
Zelfde regel als bij een te diepe korting (#14): liever een melding dan een
bedrag dat stilletjes iets anders wordt.

**De administratie volgde het formulier in plaats van de bank.** We schreven
weg wat er gevraagd was, niet wat Mollie zei te hebben teruggeboekt. Omdat het
retournummer als idempotentiesleutel meegaat, krijgt een tweede poging met een
ánder bedrag de éérste terugboeking terug — en dan klopt de rij niet meer met
het bankafschrift. `refunded_cents` komt nu uit het antwoord van Mollie, en het
scherm zegt het als de twee verschillen.

**Een verdwenen familie kon de bevestigingsmail laten herhalen.** Het
inkoopbriefje sloeg de familie op in `FAMILIES` om de catalogus te bepalen, en
dat gooit op een familie die daar niet meer in staat — er zijn er al twee
verdwenen (#7). Die mail gaat uit vanuit `settle.ts`, dat een fout daar bewust
niet afvangt, dus `notifiedAt` zou leeg blijven en Mollie zou het een dag lang
opnieuw proberen — met elke keer een nieuwe bevestiging naar de klant, want die
gaat als eerste de deur uit. Nu staat er "?" in de kolom in plaats van een
uitzondering.

### Wat er niet in zit

- **Geen creditfactuur.** Een terugbetaling hoort er een te krijgen, met een
  eigen oplopend nummer (#12). De tellertabel en de PDF liggen er klaar voor;
  dit is de eerstvolgende stap en hij is nu nog handwerk voor de boekhouding.
- **Geen retourlabel uit de shop.** De klant krijgt er al een per post bij zijn
  bestelling; de pagina verwijst daarnaar en noemt het retouradres voor wie het
  kwijt is.
- **Geen automatische retour bij de groothandel.** Inkopen is handwerk (#4) en
  terugsturen dus ook.

---

## 21. De productiebouw draait op webpack, niet op Turbopack — VASTGESTELD 2026-09-29

De eerste deploy bij Hostinger viel om, en niet op onze code:

```
FATAL: An unexpected Turbopack error occurred.
Error [TurbopackInternalError]: [project]/src/app/globals.css [app-client] (css)
Caused by:
- creating new process
- node process exited before we could connect to it with exit status: 0
- Execution of evaluate_webpack_loader failed
```

Wat daar gebeurt: Tailwind v4 draait als PostCSS-plugin, en **Turbopack voert
een PostCSS-loader uit in een apart node-proces** dat het via een socket
aanspreekt. Dat proces start op de bouwmachine van Hostinger en stopt meteen
weer — status 0, geen uitvoer, geen foutmelding. Op gedeelde hosting is dat te
verwachten: het aantal processen is er begrensd. Wij kunnen dat niet instellen
en Turbopack heeft er geen schakelaar voor.

**Dus bouwt productie met webpack:** `next build --webpack`. Webpack draait
PostCSS *in* het bouwproces — geen tweede proces, geen socket, dus ook niets dat
de hostingpartij kan weigeren. GEMETEN 2026-09-29 met
`next build --webpack --experimental-build-mode compile`: "Compiled successfully
in 6,5s", zonder waarschuwingen, en `experimental.inlineCss` werkt er ook (de
webpack-CSS-loaders kennen die optie, nagekeken in de Next-bron).

Alleen de bouw gaat om. `pnpm dev` blijft Turbopack, want daar is niets mis: het
probleem zit in de bouwmachine van de hostingpartij, niet in Turbopack zelf.

Twee andere wegen, en waarom niet:

- **Tailwind vooraf naar gewone CSS draaien** met de Tailwind-CLI, en
  `postcss.config.mjs` weggooien. Dan hoeft Turbopack geen loader te starten.
  Kost een extra pakket en een extra stap vóór elke bouw — meer bewegende
  delen dan één woord op de bouwregel.
- **Lokaal bouwen en `.next` uploaden.** Werkt altijd, maar dan bouwt niemand
  meer wat er in Git staat, en dat is precies het soort verschil waar je later
  een uur aan kwijt bent.

Blijft staan als risico: webpack vraagt meer geheugen dan Turbopack. Valt de
bouw straks opnieuw om, maar dan met een geheugenmelding (of een proces dat op
signaal 9 sneuvelt), dan is dát het volgende spoor — niet de CSS.

---

## 22. Voorraad hoort bij de aanbieding, niet bij het artikel — VASTGESTELD 2026-10-01

De eigenaar meldde dat de voorraad van banden niet klopte met wat hij bij de
groothandel zag. Dat klopte, en het zat dieper dan een verkeerd getal.

**De winkel toonde twee dingen uit twee bronnen.** De prijs kwam van de
goedkoopste groothandel, de voorraad uit `item.stock` — een veld bovenin het
artikel. Bij onderdelen ging het altijd al goed: daar komen prijs en voorraad
uit dezelfde aanbieding.

GEMETEN 2026-10-01 over 605 artikelen uit de drie areas van de Products-API:
`item.stock` komt bij ongeveer de helft niet overeen met de groothandels in
hetzelfde antwoord (banden 156/300, velgen 40/100, toebehoren 117/205).

```
DUNLOP BLURES 195/65 R15 91 H      item.stock = 41
  groothandel 205345   voorraad  1   inkoop € 29,70   ← deze prijs toonden wij
  groothandel 206616   voorraad 20   inkoop € 46,08
                                 ──
                        samen    21

SF VW GOLF VII 6,0X15              item.stock = 2741
  20 groothandels, samen 981 stuks, de goedkoopste heeft er 1
```

`GET /distributors` geeft dezelfde groothandels als `/items`, dus de lijst is
niet afgekapt. Wat dat getal dan wél telt weten we niet, en dat is precies de
reden om het niet te gebruiken.

**Eén geruststelling vooraf:** het vlaggetje stond nooit verkeerd om. Over alle
605 artikelen was er geen enkel geval waarin "op voorraad" stond terwijl er bij
geen enkele groothandel iets lag, en ook niet andersom. Alleen het aantal op de
productpagina was fout.

### Waarom dit geld kost en niet alleen slordig is

Een klant koopt banden per vier. Van 300 banden:

| Voorraad bij de goedkoopste groothandel | Aantal |
|---|---|
| 1 stuk | **154** |
| 2 of 3 | 18 |
| 4 of meer | 128 |

Bij 172 van de 300 kan een set van vier dus niet bij de groothandel wiens prijs
op de pagina staat, en bij 155 is zo'n set zelfs bij alle groothandels samen
niet bij elkaar te krijgen. Waar het wél kan kost die set gemiddeld **€ 60,36**
meer dan vier keer de getoonde prijs — en dat verschil betaalt de winkel, want
de klant heeft de lage prijs al afgerekend. De winkelwagen liet er 99 toe.

### Wat er nu staat

**Eén aanbieding bepaalt alles.** `sellableOffer()` kiest de goedkoopste
inkoopprijs **met voorraad**; prijs, vlaggetje en aantal komen daar allemaal
vandaan. Een lege groothandel is geen aanbieding: zijn prijs tonen belooft iets
dat niet te koop is. Heeft niemand voorraad, dan blijft de goedkoopste staan en
klopt "uitverkocht" wél. Dezelfde regel is in de onderdelen-adapter gezet, waar
de goedkoopste aanbieding tot nu toe werd gekozen zonder naar voorraad te
kijken.

**Het aantal is begrensd op wat er bij die groothandel ligt**
(`lib/cart/stock.ts`). De plusknop stopt daar, met een regel erbij die zegt
waarom — "er is er nog één tegen deze prijs" is ook gewoon een koopargument.

In de winkelwagen is die knop bewust **niet** `disabled` (opmerking van de
eigenaar, 2026-10-01: "lijkt me handig om te melden wanneer de gebruiker op de
plus klikt"). Een knop die niets doet én niets zegt leest als een storing, en
met `disabled` krijgt hij ook geen klik meer om op te antwoorden — ook niet van
het toetsenbord. Hij blijft dus bereikbaar, meldt zich met `aria-disabled` aan
hulpsoftware als uitgeschakeld, en zegt bij een klik waarom het niet gaat
(`role="status"`, dus een schermlezer leest het voor zonder de focus te
verplaatsen). Op de productpagina staat die zin er al zodra het aantal de grens
raakt; daar is geen klik voor nodig.
Draagt een artikel geen voorraadgetal (de mock-catalogus bijvoorbeeld), dan
geldt de oude bovengrens: niets weten is geen reden om de verkoop te blokkeren.

**Het afrekenen weigert een wagen die eroverheen gaat.** Niet stilletjes
verlagen: de klant zag een andere bestelling, net als bij een kortingscode die
tussen invullen en betalen vervalt (#14). De winkelwagen zegt per regel wat er
aan de hand is en biedt één knop om het recht te zetten.

GEMETEN 2026-10-01 in de browser, op de GISLAVED SPEED2 (`item.stock` 2,
groothandel 1): de pagina zegt nu "1 stuk", de plusknop stopt op één en een
wagen met vijf stuks toont "Hier is er nog maar één van. Zet op 1" en zet hem
daarmee op één. Een band met veertig stuks bij de goedkoopste groothandel
gedraagt zich ongewijzigd.

### Wat er niet in zit

- **Bijkopen bij de tweede groothandel.** Vier banden verkopen waar de
  goedkoopste er één heeft kán, maar dan moet de prijs over die vier worden
  uitgerekend in plaats van per stuk. Dat is een prijsbeslissing van de
  eigenaar, geen fout, en hij hoort bij #17.
- **Voorraad reserveren.** Tussen afrekenen en inkopen zit handwerk (#4); een
  band kan in die tijd weg zijn. Dat is niet op te lossen zonder de API van de
  leverancier te laten reserveren, en dat kan niet.
- **De voorraad van de aanbieding is vijf minuten gecacht**, net als de prijs.
  Dat is bewust: de leverancier staat 100 verzoeken per minuut toe voor de hele
  winkel.

---

## 23. Zeventien kwetsbaarheden uit de scan van Hostinger — OPGELOST 2026-10-01

De scan van de hostingpartij meldde zeventien kwetsbaarheden, drie ervan
kritiek. `pnpm audit` gaf exact dezelfde zeventien, dus die is voortaan de
maat: hij draait hier en niet pas op de server.

Ze kwamen uit vier pakketten, en de helft van het werk zat in de vraag of we
ze wel zélf kozen.

| Pakket | Wat | Hoe opgelost |
|---|---|---|
| `next` 16.3.0 → **16.3.8** | 3× kritiek: code-uitvoering via `next/og`, via AVIF-optimalisatie en een padfout op Windows-hosting | gewone opwaardering, zelfde hoofdnummer |
| `nodemailer` → **10.0.13** | parser die op een geprepareerd mailadres seconden lang de hele server blokkeert | gewone opwaardering |
| `sharp` | code-uitvoering bij het omzetten van AVIF (libheif) | kwam mee met Next; `sharp` is een optionele afhankelijkheid van Next, niet van ons |
| `brace-expansion`, `js-yaml`, `nanoid` | stapeloverloop en voorspelbare id's | **overrides**, want ze zitten onder `eslint` en onder `next` |

Die laatste drie zijn het punt. Ze staan nergens in onze `package.json`: ze
hangen vier tot acht lagen diep onder pakketten die wij wél kiezen. `pnpm add`
helpt daar niet — dan zou je een afhankelijkheid van iemand anders bovenin je
eigen lijst zetten. Een override in `pnpm-workspace.yaml` dwingt de
gerepareerde versie af binnen hetzelfde hoofdnummer, dus zonder breuk.

**Een override is schuld, geen oplossing.** Hij zegt: wij weten het beter dan
de maker van het tussenliggende pakket. Dat klopt zolang de reparatie een
patch is, en niet langer. Bij het bijwerken van `eslint` of `next` hoort dus de
vraag of die regels nog nodig zijn; de uitleg staat erbij in het bestand zelf.

**Hoe het nagekeken is.** `pnpm audit` gaf na afloop nul meldingen op alle
niveaus. Typecheck en lint zijn groen, en de bundelstap is apart gedraaid met
`next build --webpack --experimental-build-mode compile` — die bouwt wél maar
haalt geen pagina's op, dus hij belt de leverancier niet. "Compiled
successfully in 41s" op Next 16.3.8. Daarna de winkel zelf nagelopen in de
browser: homepage met de carrousel, een productpagina met voorraad en knop.

**Wat de scan níet zei en wij wel moeten weten:** van de drie kritieke fouten
in Next raakte er precies één ons echt. `next/og` gebruiken we voor de
deelplaatjes, maar zonder tekst uit de URL. De AVIF-fout zat wél op onze weg:
`next.config.ts` zet AVIF als eerste formaat voor productfoto's van de
leverancier. De Windows-padfout raakt alleen wie op Windows host; Hostinger
draait Linux.

---

## 24. Eigen bezoekcijfers, geen analysedienst — VASTGESTELD 2026-10-02

De eigenaar wil op zijn dashboard zien hoeveel mensen er komen en waar ze
afhaken. De voor de hand liggende weg is Google Analytics. Die is bewust niet
genomen.

**Wat Analytics zou kosten.** Een script van een derde partij op de site maakt
een toestemmingsbanner verplicht — mét voorafgaande blokkering, en weigeren
moet net zo makkelijk zijn als accepteren. Daarmee verdwijnt de positie die
deze winkel nu heeft: geen enkele derde in de browser, geen banner, en een
privacyverklaring van één scherm (#16). En het meet dan nog maar de helft van
de bezoekers, want wie weigert wordt niet geteld — en dat is geen willekeurige
groep.

Wat de winkel nodig had was bovendien iets anders dan Analytics goed doet:
niet "hoeveel bezoekers", maar **waar in het afrekenen het misgaat**. Dat is
met vijf tellers te beantwoorden.

### Wat er geteld wordt

```
bezoek → paginaweergave → in winkelwagen → afrekenen → betaling → betaald
```

De laatste komt uit `orders` en niet uit een eigen teller: dat is de waarheid,
en twee tellingen naast elkaar lopen vroeg of laat uit de pas.

Daarnaast per paginaweergave het **soort** pagina (home, familie, categorie,
product) en per bezoek de **herkomst** (google, bing, direct, overig). Niet het
hele pad: dan zou de tabel meegroeien met de catalogus, en het soort pagina is
wat de eigenaar wil weten.

### Wat een "bezoek" is, en wat het niet is

**Een paginaweergave zonder verwijzer van onze eigen site.** Dus de eerste
pagina van iemand die binnenkomt.

Dat is een keuze, en de eigenaar heeft hem bewust gemaakt (optie A tegenover
een dagelijks wisselende vingerafdruk van IP en browser). De prijs:

- wie 's ochtends en 's avonds terugkomt telt twee keer;
- twee tabbladen tellen twee keer;
- wie een uur op één pagina blijft en dan doorklikt telt één keer.

Wat het oplevert: **er wordt niets over een persoon vastgelegd.** Geen cookie,
geen localStorage, geen IP-adres, geen afdruk — niets op het apparaat van de
bezoeker en niets in de database dat naar iemand wijst. Daarom is er geen
toestemmingsbanner nodig, en daarom telt dit élke bezoeker.

Voor de vraag waar het om gaat — de verhóuding tussen de stappen — maakt de
onnauwkeurigheid niets uit. Het dashboard zegt er bovendien bij wat een bezoek
is, zodat niemand het getal voor iets anders aanziet.

### Drie dingen in de bouw die een reden hebben

**Tellen mag nooit een verzoek laten mislukken.** `bump()` vangt zijn eigen
fout af en logt hem — de enige plek in deze winkel waar dat zo is. Een
bezoeker die een pagina opent heeft niets te maken met onze boekhouding.
GEMETEN 2026-10-02 door de tabel nog niet aan te maken: de drie tellingen gaan
de deur uit, het antwoord is 204, de serverlog zegt `ER_NO_SUCH_TABLE`, en de
winkel merkt er niets van. Hetzelfde geldt aan de leeskant: valt de database
weg, dan verdwijnt het blok van het dashboard en blijven de bestellingen
staan.

**Per dag opgeteld, niet per gebeurtenis een rij.** Ophogen gaat met
`ON DUPLICATE KEY UPDATE`, dus zonder eerst te lezen — twee bezoekers tegelijk
kunnen elkaars telling niet overschrijven. Een jaar winkel is een paar duizend
rijen.

**De betaalstap wordt op de server geteld**, in `startPayment`, en niet in de
browser. Dat is het moment dat er werkelijk een betaling wordt aangemaakt, en
het is niet te spammen. De rest komt wel uit de browser, met de snelheidsrem
van `lib/rate-limit.ts` eroverheen en een vaste lijst toegestane namen; het
antwoord is altijd 204, ook op onzin, zodat de telader niet vertelt wat hij
accepteert.

### Wat er niet in zit

- **Geen uurverdeling.** Bij deze aantallen zegt dat niets en het
  verdrievoudigt de rijen.
- **Geen losse pagina's**, alleen soorten.
- **Geen terugkerende bezoekers, geen sessieduur, geen bouncepercentage.** Dat
  kan niet zonder iets op het apparaat te zetten, en dat is precies wat we niet
  doen.
- **Nog geen koppeling met Search Console.** Die kan erbij (klikken,
  vertoningen en zoekwoorden via een serviceaccount, ook server-side en zonder
  banner) en is een eigen beslissing. De twee vullen elkaar aan: Search Console
  zegt hóe mensen de winkel vinden, deze tellers zeggen wat ze er daarna doen.

---

## 25. Migraties draaien met een commando, niet met de hand — VASTGESTELD 2026-10-02

De eerste negen migraties zijn met de hand toegepast, in phpMyAdmin. Dat ging
negen keer goed en leverde precies het probleem op dat je ervan verwacht: op
2026-10-01 stonden 0005 tot en met 0009 wél op de productiedatabase terwijl de
drááiende code ze niet kende, en nergens stond welke er nu wel en niet in zat.
De database en de code konden alleen uit elkaar lopen, niet naar elkaar toe.

**`pnpm db:migrate` lost dat op.** Hij leest `db/migrations/`, kijkt in de
tabel `schema_migrations` wat er al gedraaid is, en voert alleen de rest uit.

```bash
pnpm db:migrate                      # laat zien wat er zou gebeuren
pnpm db:migrate --write              # voert de openstaande migraties uit
pnpm db:migrate --baseline <bestand> # tekent af zonder te draaien
```

### Vier keuzes die erin zitten

**Niets draaien tenzij je `--write` zegt.** Zelfde afspraak als
`orders:migrate`. Een script dat zomaar DDL op de productiedatabase loslaat is
een script dat je een keer per ongeluk aanroept.

**De boekhouding staat in de database, niet in een bestand hier.** Alleen de
database weet wat er écht in zit; een lijstje in Git is een kopie die achter
kan lopen.

**`--baseline` voor wat er al stond.** De negen bestaande migraties opnieuw
draaien zou stuklopen op de eerste `ALTER` die al gedaan was. Met
`--baseline 0009_returns.sql --write` zijn ze afgetekend zonder uitvoeren. Die
schakelaar blijft bestaan voor het volgende geval waarin iemand toch met de
hand iets heeft gedaan — en niet om er gewoonte van te maken.

**Geen transactie eromheen, en dat kan ook niet.** MySQL en MariaDB sluiten een
lopende transactie stilletjes af bij elke `CREATE` of `ALTER`; terugdraaien
bestaat hier niet. Daarom één migratie per keer, pas aftekenen als hij geslaagd
is, en stoppen bij de eerste fout. **Schrijf migraties dus zo dat ze alleen
toevoegen** (`IF NOT EXISTS`), want een half gedraaide migratie moet je met de
hand kunnen afmaken.

GEMETEN 2026-10-02 op de productiedatabase: eerst de negen bestaande afgetekend
(`9 al afgetekend`), daarna gaf een droge aanroep één openstaande migratie, en
`--write` zette `stats_daily` erin. `pnpm db:check` daarna: "Database in orde".

### Wat er niet in zit

- **Geen terugdraaien.** Zie hierboven: dat kan niet met DDL. Een vergissing
  herstel je met een nieuwe migratie.
- **Geen automatisch draaien bij de deploy.** De hostingpartij kopieert bij
  elke deploy naar een nieuwe map; een migratie die daar vanzelf meeloopt zou
  draaien op een moment dat niemand kijkt. Eerst de migratie, dan de deploy —
  in die volgorde, en met de hand aangezet.
- **`schema_migrations` hoort niet bij een migratiebestand.** Het script maakt
  hem zelf aan; `scripts/check-db.mjs` kent hem daarom apart.

---

## 26. Een geweigerde sleutel is een melding, geen lege categorie — VASTGESTELD 2026-10-03

De adapter vangt een fout van de leverancier af met een lege lijst. Dat is
bewust: een kapotte categorie bij de groothandel mag geen foutpagina in onze
winkel opleveren, en de klant krijgt een eerlijke lege staat.

**De keerzijde bleek 2026-10-03.** Het token voor de onderdelen-API was
verlopen, en daardoor zag een dode sleutel er precies zo uit als een categorie
zonder aanbod. Wat de klant zag op caroparts.nl:

| Zoekterm | Resultaat |
|---|---|
| remblokken | "Niets gevonden voor remblokken" |
| oliefilter | wél resultaten |
| banden | normaal |

Dat verschil verraadt hoe het werkt: "oliefilter" stond nog in de cache van de
server en werd geserveerd terwijl het verversen stilletjes mislukte;
"remblokken" zat er niet in en gaf dus niets. **De grootste productgroep van de
winkel verdween zo geleidelijk**, zonder één melding, en wat er nog stond werd
elke dag ouder.

### Wat er nu staat

- **`pnpm catalog:check`** doet één goedkope aanroep per API en zegt welke
  sleutel werkt. Zelfde soort script als `db:check` en `mail:check`: los van de
  site, zodat je binnen tien seconden weet of het aan de winkel ligt of aan de
  koppeling. Hij eindigt met een foutcode, dus hij is ook in een cron-taak te
  hangen.
- **Het beheerpaneel zet er een rode melding bij** zodra een API onze sleutel
  weigert, met de productgroepen erbij die daardoor leeg staan.

Drie keuzes die erin zitten:

**De controle gaat buiten de provider om.** Die cachet zijn antwoorden een uur;
een geslaagde aanroep van vanmorgen zou een dode sleutel van nu verbergen.
Daarom het goedkoopste endpoint per API, zonder cache, vijf minuten in het
geheugen — kort genoeg om het te merken, ruim binnen de limiet van honderd
verzoeken per minuut.

**401 en 403 zijn iets anders dan "geen antwoord".** Een geweigerde sleutel
lost zichzelf nooit op en vraagt om een handeling; een 500 bij de leverancier
gaat vanzelf over. De melding zegt daarom wélk van de twee het is.

**Iedereen in het paneel ziet hem, ongeacht rol.** Een catalogus die leeg staat
is geen rechtenkwestie maar een winkel die niet verkoopt.

### Wat we erbij leerden over de tokens

**Elk token hoort bij één API.** GEMETEN 2026-10-03: het Products-token geeft
401 op Wearparts, en het Alloys-token komt op zijn eigen API wél langs de
controle. Een "algemeen" token bestaat niet; bij het aanmaken moet de juiste
API gekozen worden. En uit de specificatie van de leverancier zelf: *"Once the
token expires, you will need to log in again to refresh it."* Verlopen sleutels
zijn dus geen incident maar iets dat terugkomt.

---

## 27. Verwachte leverdatum op de productpagina — VASTGESTELD 2026-10-03

De leverancier geeft per groothandel een `estimatedDelivery`. Omdat de
groothandel **rechtstreeks bij de klant bezorgt** (#4) is dat de datum van de
klant, en niet die van een magazijn dat we niet hebben.

```
leverdatum van de groothandel waar wij inkopen
= wat de klant leest
```

### De extra werkdag is eraf — TERUGGEDRAAID 2026-10-09

Hier stond tot die dag een opslag van één werkdag, met als reden: *"de beheerder
koopt met de hand in, één keer per werkdag. Zonder die dag beloven we een
levering die pas begint zodra hij besteld heeft."*

De eigenaar heeft dat teruggedraaid: *"wij doen +1 dag erbij voor bezorgen, je
mag de leverdatum van de api gewoon overnemen."* De datum van de groothandel
gaat nu onveranderd naar de klant.

**Wat daarmee verdwijnt, zodat niemand het opnieuw hoeft te ontdekken:** de
rekenaar voor werkdagen is weg, en daarmee ook de lijst vaste Nederlandse
feestdagen (`01-01`, `04-27`, `12-25`, `12-26`; beweegbare dagen zaten er
bewust niet in). Komt de opslag ooit terug, dan is dat tien regels in
`lib/catalog/delivery.ts` — niet iets om voor te bewaren.

**Het risico dat ermee terugkomt is het risico dat er altijd al was**, alleen
nu zonder marge: koopt de beheerder in nadat de groothandel zijn dag heeft
afgesloten, dan is de datum die de klant las een dag te vroeg. Dat is een
afweging tussen een scherpere belofte en de kans hem niet te halen, en die
afweging is aan de eigenaar.

**Bestellingen van vóór deze wijziging houden hun oude datum.** Die staat
bevroren op het orderdocument (`deliveryExpected`), en een bevroren waarde
herschrijf je niet omdat de regel erna veranderde — dezelfde reden waarom een
factuur van september nog "Car Parts A-Z" draagt (#3).

De datum wordt nog wel **gekeurd** voordat hij doorgaat: de vorm met een regex,
en of het een bestaande dag is met een datumcontrole. Een onzindatum zou
anders in de mail en op de factuur belanden, want hij wordt bij het afrekenen
bevroren.

**GEMETEN 2026-10-09 na de wijziging**, met een lege fetch-cache zodat het
leveranciersantwoord vers was:

| Bron | Datum |
|---|---|
| `/distributors` voor artikel 697011, groothandel 205345 | `2026-10-14` |
| De productpagina van datzelfde artikel | “rond **woensdag 14 oktober**” |

Gelijk, dus er komt niets meer bij. De eerste poging gaf nog 13 oktober — dat
was Next die het antwoord van gisteren uit zijn cache serveerde, en het is
meteen het bewijs dat de pagina de leveranciersdatum onbewerkt doorgeeft in
plaats van er iets bij te rekenen.

### Drie metingen die de vorm bepaalden

**De datum hoort bij één groothandel, en dat moet dezelfde zijn als waar de
prijs vandaan komt.** Daarvoor draagt `Part` nu een `sellerId`. Het `sellerId`
uit de aanbieding blijkt hetzelfde nummer als het `distributorId` in de
leverancierslijst (GEMETEN 2026-10-03). Mengen van twee verkopers levert een
belofte op die bij niemand hoort — dezelfde fout als bij de voorraad (#22).

**De postcode doet niets.** Vier postcodes verspreid over Nederland
(Amsterdam, Heerlen, Groningen, Breda), bij beide API's: identieke
groothandels, identieke datums, identieke verzendkosten. De parameter bestaat
en wordt genegeerd. Het oorspronkelijke plan was de datum bij het afrekenen te
hercontroleren op het adres van de klant; dat heeft dus geen zin en is
geschrapt.

**Het aantal doet alles.** Bij één band: twee groothandels, snelste 7 oktober.
Bij twee: de goedkoopste heeft er maar één, valt weg, en het wordt 9 oktober
bij de volgende. Daar hoort de hercontrole dus wel — en die zit in de
winkelwagen, niet pas op het afrekenscherm, zodat de klant het ziet voordat hij
zijn adres invult.

Bij onderdelen filtert dat aantal overigens niet: tien groothandels, ook bij
vijftig stuks terwijl er vier op voorraad liggen. Nog een parameter die
geaccepteerd en genegeerd wordt.

### Wat er gebeurt als er niets te zeggen valt

**Dan staat er niets.** Geen "levertijd onbekend", geen foutmelding. Een
levertijd is een toezegging; een die je niet kunt onderbouwen doe je niet. Dat
geldt ook als de gekozen groothandel het gevraagde aantal niet heeft — dan
klopt onze príjs al niet meer voor dat aantal, en begrenst de winkelwagen het
sowieso (#22).

Bij meerdere artikelen telt **de laatste datum**: het pakket is pas compleet
als de laatste regel er is. Ontbreekt de datum van één regel, dan is er over
het geheel niets te beloven en verdwijnt de regel.

### Wat het kost

Eén extra aanroep bij de leverancier per productpagina en per regel in de
winkelwagen, een uur gecacht per artikel-en-aantal. Bewust **niet** in de
productrasters: daar zou het tientallen aanroepen per bezoeker worden, en de
limiet is honderd per minuut voor de hele winkel.

GEMETEN 2026-10-03 in de browser: productpagina van een band (voorraad 1)
"rond donderdag 8 oktober", winkelwagen met datzelfde artikel hetzelfde, en een
onderdeel met twee stuks "rond vrijdag 9 oktober".

### UITGEBREID 2026-10-03: de datum gaat mee met de bestelling

De eigenaar miste hem op het afrekenscherm en vroeg hem ook op de factuur en
in de mail aan de klant. Dat laatste is geen tweede weergave van hetzelfde: de
factuur en de mail worden **later** getekend dan de bestelling, en als ze de
datum opnieuw zouden ophalen staat er iets anders in de mail dan wat de klant
bij het afrekenen las.

**Daarom wordt de datum bevroren**, net als de bedragen (#10). `startPayment`
rekent hem één keer uit en zet hem als `deliveryExpected` op het
orderdocument; de factuur, de mail en de statuspagina lezen alleen dat veld en
bellen de leverancier niet meer.

Waar hij nu staat:

| Waar | Wat |
|---|---|
| Productpagina | "Besteld vandaag, bij je rond donderdag 8 oktober." |
| Winkelwagen | "Verwachte levering: rond donderdag 8 oktober." |
| Afrekenen, **onder het bezorgadres** | zelfde regel, vlak boven de betaalknop |
| Statuspagina na betalen | regel in het bestelblok, zie hieronder |
| Factuur en orderbevestiging (PDF) | onder BEZORGADRES |
| Bevestigingsmail | eigen blok onder het ordernummer, en in de tekstversie |

**Op het afrekenscherm staat hij nu bij het bezorgadres** en niet alleen
onderaan het besteloverzicht ernaast. Daar is het de laatste regel onder de
btw-vermelding, en dat is precies waar niemand kijkt — vandaar de melding dat
hij er "niet" stond. Hij hangt níet aan het ingevulde adres (de postcode doet
niets, zie hierboven) maar wél aan het aantal, en dat staat vast zodra de
klant daar is.

**De statuspagina toont sindsdien de hele bestelling.** De knop "Bekijk je
bestelling" leidde naar een scherm met alleen een ordernummer en een bedrag;
daar staan nu ook het **factuurnummer**, de verwachte leverdatum en de
**bestelde artikelen** met aantal en regelbedrag. Drie dingen die daarbij
horen:

- **Alles komt uit de bevroren momentopname**, niet uit de winkelwagen (die is
  op dat moment net geleegd) en niet uit de catalogus van vandaag. Dezelfde
  bron als de factuur en de mail, en met hetzelfde label (`productLabel`), dus
  de klant leest tweemaal exact hetzelfde.
- **Het factuurnummer staat niet op de bestelling** maar in de factuurreeks, en
  ontstaat pas bij betaling (#12). Het kenmerk `CARO-…` erboven blijft dus wat
  het is: een kenmerk, geen factuurnummer.
- **Valt de database weg, dan vervalt alleen die ene regel.** Een lezer op het
  scherm dat de klant direct na zijn betaling opent mag de pagina nooit laten
  vallen (#13).

In de bevestigingsmail stonden de artikelen al — met naam, aantal en bedrag,
onder "Je bestelling". Daar hoefde niets bij.

**De betaalknop wacht hoogstens 2,5 seconde.** Een schatting van een derde
partij mag een betaling niet ophouden; duurt het langer, dan gaat de
bestelling door zonder datum en staat er nergens een. In de praktijk kost het
niets: de winkelwagen en het afrekenscherm hebben dezelfde vraag al gesteld en
het antwoord staat een uur in het geheugen van de server.

Twee kleinigheden die erbij horen:

- **Eén vlucht per winkelwagen.** Op het afrekenscherm staan nu twee
  componenten die de datum tonen; `use-cart-delivery.ts` deelt de lopende
  aanvraag, zodat het één Server Action blijft.
- **De voorvertoning kan hem tonen.** `/api/dev/order-mail?ref=…&levering=2026-10-09`
  zet een datum op de kopie die getekend wordt, en `&view=pdf` geeft de
  bijlage. Alleen in ontwikkeling, en het raakt de database niet — zonder dat
  is de regel alleen te zien door een echte bestelling te plaatsen.

GEMETEN 2026-10-03: mail en PDF getekend met `levering=2026-10-09` →
"Verwachte levering: rond vrijdag 9 oktober" in de mail en
"Verwachte levering: rond 9 oktober 2026" op de factuur, en het afrekenscherm
toont de regel boven de knop.

### Wat er niet in zit

- **Niet op de beheerdersmail.** Het inkoopbriefje zegt nog niet welke datum
  aan de klant beloofd is, terwijl de beheerder degene is die hem waarmaakt.
  Eén regel werk, maar het raakt een mail die hij elke bestelling leest — dus
  apart te beslissen.
- **Beweegbare feestdagen.** Pasen, Hemelvaart en Pinksteren zitten niet in de
  werkdagberekening; vaste feestdagen en weekenden wel. Dat scheelt een
  paasberekening voor één dag verschil op een datum die "rond" heet.
- **Expreslevering.** De API geeft prijzen voor pakket- en vrachtexpres
  (`price_package_tomorrow` en vier andere). Dat is een eigen beslissing: het
  kost geld en het vraagt een keuze in het afrekenscherm.
- **Een harde datum.** Er staat "rond", en dat blijft zo zolang het de
  schatting van een derde is.

---

## 28. Merkfilter en de maat op de flank — VASTGESTELD 2026-10-08

Twee dingen die de eigenaar op dezelfde pagina meldde.

### De tekening van de band toonde iets anders dan de velden

Op de maatkiezer staat een tekening van een bandflank met "205/55 R16" erin.
Die stond er **vast**: de eigenaar had 265/80/24 gekozen en las er nog steeds
205/55 R16. Een voorbeeld dat iets anders aanwijst dan de keuze eronder is
erger dan geen voorbeeld.

De tekening volgt nu de keuzelijsten, met twee toestanden en het verschil zit
in de kleur:

| Toestand | Wat er staat |
|---|---|
| Niets gekozen | grijs **205/55 R16** — het voorbeeld, want dáár is de tekening voor |
| Iets gekozen | het gekozen getal wit, de andere vakken grijs `––` |

Zo staat er nooit een getal dat de klant niet zelf heeft ingevuld. Daarvoor is
`tyre-size-form.tsx` een clientcomponent geworden; het blijft een gewoon
GET-formulier dat **zonder JavaScript werkt** — de maat hoort in de URL
(deelbaar en bookmarkbaar), en dat verandert niet.

### Zoeken op maat gaf 200 banden zonder filter

De filters van de leverancier horen bij een **categorie**, en bij een
zoekopdracht op maat komt de lijst juist niet uit een categorie: `/items`
accepteert `search` óf `parentNodeId`, nooit allebei (#7). Daarom vielen merk
en laadindex weg zodra er een maat stond — technisch juist, maar het gevolg
was eindeloos scrollen.

**De merken worden nu geteld over de treffers zelf**
(`lib/catalog/brand-facets.ts`). Dat is geen omweg maar een betere bron:

- de aantallen achter de merknamen zijn **echt**. Het `count`-veld van Tyre24
  staat bij élk merk op 1 (GEMETEN 2026-08-16), dus daarmee valt niet te
  sorteren en niets te tonen;
- er verschijnt alleen wat er in deze maat échte te koop is. Een merkknop die
  nul treffers geeft kan hier niet bestaan.

GEMETEN 2026-10-08 op 205/55 R16 in Auto/SUV: 76 merken over de treffers,
twaalf als tegel (ROTALLA 4, WINDFORCE 4, BRIDGESTONE 3 …) en de rest achter
"Nog 64 merken tonen" — bereikbaar, niet alleen geteld. Klikken op BRIDGESTONE
geeft "3 banden in maat 205/55 R16".

Drie keuzes die erin zitten:

- **De maat blijft in elke link staan.** Zonder dat valt de zoekopdracht weg
  en staat de klant terug in de ongefilterde categorie.
- **`?merk=` staat in `robots.txt` op disallow**, net als de andere filters:
  het zijn varianten van een pagina die al in de index staat.
- **Sorteren op aantal, niet op de lijst met bekende merken.** Die lijst
  (`PROMINENT_BRANDS`) stuurt de tegels op de categoriepagina’s, waar er geen
  aantallen zijn. Hier wél, en dan is het grootste aanbod de eerlijkste
  volgorde.

### UITGEBREID 2026-10-12: de filters staan ook op de familiepagina

De eigenaar: *"de filters bij banden verschijnen alleen als de gebruiker
auto/suv, offroad etc. selecteert — laat de filter altijd verschijnen."*

Dat klopte, en het waren twee verschillende gaten op dezelfde pagina:

1. **Met een maat in de URL** stond er op `/nl/banden` niets om honderd
   treffers mee terug te brengen, terwijl dezelfde zoekopdracht binnen
   Auto/SUV wél het merkfilter van hierboven kreeg.
2. **Zonder maat** stond er helemaal geen merk- of laadindexfilter, want die
   komen uit het filterblok van een categorie.

Allebei gedicht met de bestaande componenten. Het eerste met hetzelfde
`TyreBrandFilter`, geteld over de treffers; daarvoor haalt de familiepagina er
nu 120 op in plaats van 30 — **precies de aanroep die de categoriepagina ook
doet**, dus de twee delen één antwoord uit de cache in plaats van er twee op te
halen.

Het tweede met `ProductFilters` en `BrandTiles` van de eerste categorie. Dat
klinkt als een halve waarheid maar is het niet: **het rijtje onder de
categorieknoppen kwam altijd al uit precies die ene categorie.** `getParts`
zonder categorie valt terug op de eerste met aanbod (`tyre24-provider.ts`), dus
de filters filteren letterlijk wat eronder staat. Wie de hele familie wil
doorlopen heeft de categorieknoppen erboven.

**Het kost geen verzoek extra**, en dat is geen geluk maar een afgestemd getal:
`getFilters` vraagt `items?parentNodeId=<eerste>&limit=20` (FILTER_SAMPLE_SIZE)
en de artikelen op die pagina vragen nu hetzelfde aantal. Eén URL, één
antwoord, en het warmrondje van #32 heeft hem na een deploy al staan.

### Een filterklik springt niet meer naar boven — 2026-10-12

Zelfde melding, los gevonden: *"op alle pagina's op alle filters als je een
waarde selecteert springt de pagina naar boven."*

Dat is de standaard van Next: een filter is hier een `<Link>` en dus een
navigatie, en bij een navigatie scrolt hij naar de bovenkant. Bij "meer laden"
was dat allang opgelost (`components/load-more.tsx`) en bij het merkfilter van
dit hoofdstuk ook; de gewone filters hadden het niet.

`scroll={false}` staat nu op élke filterlink: de opties en de wis-knop in
`product-filters.tsx`, de merktegels in `brand-tiles.tsx`, en de drie
schakelaars in `parts-category-page.tsx` ("alles tonen", "alleen dit type",
"alles wissen"). Op mobiel is dat het verschil tussen filteren en opnieuw
zoeken waar je was: het paneel is daar een uitklap, en na de sprong stond de
klant boven de kop in plaats van in zijn eigen filterlijst.

**Niet overal.** De categorieknoppen en het kruimelpad houden de sprong: dat
zijn andere pagina's, en daar hoort de bovenkant.

### Het merkfilter stond er twee keer — OPGERUIMD 2026-11-01

De eigenaar stuurde twee schermafdrukken van dezelfde pagina:

1. op mobiel stond **"Filters" twee keer onder elkaar** — de samenvatting van
   het uitklappaneel (`filters.toggle`) en de kop ín dat paneel
   (`filters.title`), allebei letterlijk "Filters";
2. op een categoriepagina stond **het merkfilter twee keer**: als uitklapgroep
   in het paneel én als tegelrij boven de producten.

Allebei weggenomen, en het tweede is een terugdraaiing van een keuze die hier
nooit expliciet stond.

**De tegelrij (`brand-tiles.tsx`) is weg.** Die bestond om twee redenen: de
zijbalk is 256px breed en kapte "MERCEDES-BENZ" af tot "MERCEDES-…", en merk
is waar de meeste klanten op filteren. Het eerste is opgelost waar het hoorde
— de filterlabels **breken nu af in plaats van afgekapt te worden** — en het
tweede weegt niet op tegen hetzelfde filter twee keer op één scherm.

Wat er met die rij verdwijnt en wat je moet weten als je hem ooit terugzet:
`PROMINENT_BRANDS`, de handgeschreven lijst van 38 merken die bepaalde welke
twaalf vooraan stonden. Die lijst was nodig omdat het `count`-veld van Tyre24
bij **elk** merk op 1 staat (GEMETEN 2026-08-16), dus sorteren op populariteit
kan niet. In het filterpaneel speelt dat niet: daar staan ze alfabetisch, met
een scrollvak zodra het er meer dan tien zijn.

**`TyreBrandFilter` blijft staan en is géén dubbeling.** Die verschijnt alleen
bij een zoekopdracht op bandenmaat, en juist dán vervalt het filterblok van de
categorie (`/items` accepteert `search` óf `parentNodeId`, nooit allebei).
Waar de een staat, staat de ander er niet — GEMETEN 2026-11-01 op
`?breedte=205&hoogte=55&diameter=16`: één "Merk", met "Nog 64 merken tonen".

**De dubbele kop is één regel CSS.** De `<h2>` van het paneel staat nu op
`hidden lg:block`: op mobiel ís de samenvatting van de uitklap al de kop, op
desktop is er geen uitklap en hoort hij er wel. Het paneel zelf staat twee keer
in de HTML (een `<details>` voor mobiel, een `<aside>` voor desktop) en de
breakpoint laat er precies één zien — op `offsetParent` tellen dus, niet op het
aantal elementen in de DOM.

GEMETEN 2026-11-01, zichtbare koppen op `/nl/banden/auto-suv-1`:

| Breedte | Koppen |
|---|---|
| 375px | Filters · Merk · Laadindex |
| 1280px | Filters · Merk · Laadindex |
| 1280px, remschijf | Filters · Inbouwplaats · Merk · Remschijftype · Oppervlakte |

---

## 29. Een werkende sleutel is geen werkende kassa — VASTGESTELD 2026-10-08

De eigenaar meldde dat betalen niet werkte en vroeg of dat aan de
naamswijziging bij de KvK kon liggen. GEMETEN met `pnpm mollie:check` en twee
leesaanroepen bij Mollie:

| Wat | Uitkomst |
|---|---|
| De live sleutel | werkt, Mollie antwoordt netjes |
| iDEAL/Wero, kaart, Klarna, Riverty, paybybank | allemaal **`pending-boarding`** |
| Actieve methodes | **nul** |
| Laatste betaling bij Mollie | 24 september, `paid`, iDEAL |
| Mislukte pogingen sindsdien | **geen enkele** |

Die laatste twee regels zijn het bewijs dat het niet aan de winkel ligt: als
een klant afhaakt of een betaling weigert, staat er een `expired` of `failed`
bij Mollie. Er komt helemaal geen betaling meer tot stand — zonder actieve
methode weigert Mollie het aanmaken al.

`pending-boarding` betekent dat Mollie de gegevens (opnieuw) wil verifiëren.
Hij toetst die tegen het KvK-register, dus een gewijzigde handelsnaam (#3) is
een plausibele aanleiding. Zeker weten doet alleen het Mollie-dashboard; de
winkel kan dat niet uitlezen (`/onboarding/me` en `/profiles` geven 403 op een
profielsleutel).

### Wat de winkel verkeerd deed: alleen kijken of er een sleutel is

`mollieIsConfigured()` toetst of `MOLLIE_API_KEY` gevuld is, en daarmee was de
betaalknop er. **Twee weken lang** stond er dus een knop die niets kon, en de
klant liep er pas tegenaan nádat hij zijn naam en adres had ingevuld — met een
algemene "er ging iets mis". Niemand kreeg een melding.

Dit is exact hetzelfde gat als bij de catalogus (#26): een afgevangen fout ziet
eruit als een lege toestand. Daarom dezelfde oplossing.

- **`lib/mollie/health.ts`** doet één goedkope aanroep (`GET /methods`), buiten
  de gewone betaalcode om, vijf minuten in het geheugen, en gooit nooit. Hij
  onderscheidt vier gevallen: geen sleutel, sleutel geweigerd, Mollie
  onbereikbaar, en — het geval dat we hadden — **sleutel in orde maar geen
  methode actief**.
- **Het beheerpaneel zet er een rode melding bij**, voor iedereen ongeacht
  rol, net als bij de catalogus: een winkel waar niemand kan betalen is geen
  rechtenkwestie.
- **Het afrekenscherm zegt het vóóraf.** Boven het formulier, met de
  betaalknop op `disabled` en een `aria-describedby` die naar die melding
  wijst. Dat is de uitzondering op de regel in `.claude/rules/frontend.md`
  ("een knop die niet kan, zegt waarom"): de reden staat hier al op het scherm,
  dus er valt bij de klik niets uit te leggen.
- **`pnpm mollie:check` eindigt nu met een foutcode** als er geen methode
  aanstaat. Hij meldde het al wel, maar eindigde met 0 — een cron-taak liep er
  tevreden overheen.

### De melding stond een dag vast in de cache — GEMETEN 2026-10-09

Na de overstap naar Stripe meldde de eigenaar dat caroparts.nl nog steeds
"Checkout is unavailable" toonde. Nagemeten, tien keer per taal:

| Pagina | Dicht |
|---|---|
| `/nl/afrekenen` | 0 van de 10 |
| `/en/checkout` | **10 van de 10** |

Zelfde code, zelfde sleutel, zelfde account. Het verschil zat in de
antwoordkoppen:

```
x-nextjs-cache: HIT
x-nextjs-prerender: 1
cache-control: s-maxage=86400, stale-while-revalidate=31449600
```

De afrekenpagina werd **bewaard**. De Engelse versie was één keer gerenderd op
een moment dat er niet betaald kon worden, en dat antwoord werd een etmaal lang
uitgeserveerd — met een jaar verouderd-antwoord erachteraan. De twee talen
liepen uiteen omdat hun cache-regels op verschillende momenten zijn gevuld. Een
`?x=`-cachebuster hielp niet: de regel hangt aan het pad.

De bouwuitvoer zei `ƒ (Dynamic)`, en dat was precies de val — dynamisch
gerenderd is niet hetzelfde als niet bewaard.

**Het gevaar zit in de andere richting.** Een verouderde melding is hinderlijk;
een verouderde áfwezigheid van die melding is erger. Een pagina die gerenderd is
terwijl betalen kón, blijft een werkende betaalknop tonen nádat de betaaldienst
eruit ligt — exact de stille storing waarvoor dit hoofdstuk bestaat.

`export const dynamic = "force-dynamic"` op `app/[locale]/checkout/page.tsx`,
met de meting als comment erboven zodat niemand hem later "voor de snelheid"
terugzet. Nagemeten op een volledige productiebuild: beide talen
`private, no-store, must-revalidate`, geen `x-nextjs-prerender`, en nul van de
zes keer dicht.

### Wat het niet doet

- **Het zegt niet wáárom Mollie wil verifiëren.** Dat staat in hun dashboard;
  wij lezen alleen of er iets te kiezen valt.
- **Het kijkt niet per bedrag.** Mollie kan een methode weigeren voor een
  specifiek bedrag (iDEAL heeft een maximum); dit is de vraag "staat er
  überhaupt iets aan", niet "mag deze bestelling".
- **Het blokkeert de winkelwagen niet.** De klant kan gewoon verder winkelen en
  zijn wagen blijft staan; alleen het afrekenen is dicht.

---

## 30. Een tweede kassa, en een naad ertussen — VASTGESTELD 2026-10-09

Mollie wees de aanvraag af met "product of dienst niet geaccepteerd", en na een
tweede aanvraag definitief. De winkel moest dus naar een andere betaaldienst, en
toen bleek hoe duur de koppeling eigenlijk vastzat: **acht aanroepen in vier
bestanden**, allemaal rechtstreeks op `lib/mollie/client.ts`.

Daarom eerst een naad en pas daarna Stripe. `lib/payments/` kent precies vijf
bewerkingen — `isConfigured`, `createPayment`, `getPayment`, `createRefund`,
`health` — en dat is niet toevallig het aantal: het is wat de winkel gébruikt.
Een naad die alles van beide diensten doorlaat is geen naad.

| Keuze | Waarom |
|---|---|
| De naad blijft, ook nu er één dienst is | Dat is de hele les van deze dag. Een naad met één aanbieder kost niets; die er niet is kost een dag |
| Geen `PAYMENT_PROVIDER`-schakelaar | Een keuzeschakelaar met één keuze is geen keuze — hij suggereert dat de andere kant nog werkt |
| Geen `stripe`-pakket | Vier endpoints, form-encoded HTTP, en de webhookhandtekening is HMAC-SHA256 uit `node:crypto`. Zelfde afweging als destijds bij Mollie |

### Mollie is er diezelfde dag helemaal uit — op verzoek van de eigenaar

De eerste opzet liet Mollie als standaard staan, met Stripe ernaast. De eigenaar
koos ervoor hem meteen te verwijderen: definitief afgewezen is definitief, en
code voor een dienst die je niet meer kunt gebruiken is alleen maar iets om
langs te lezen.

Weg zijn: `lib/mollie/`, `app/api/mollie/webhook/`, `scripts/check-mollie.mjs`,
`lib/payments/mollie-provider.ts`, de twee `mollie-*.svg` uit
`public/betaalmethodes/` en `MOLLIE_API_KEY` uit `.env.example`.

**Vier dingen die daarbij geen comment maar een handeling vroegen:**

1. **De footer.** Daar stond het blok "Veilige betalingen mogelijk gemaakt door
   mollie". Het logo van een betaaldienst die je niet gebruikt is een onwaarheid
   tegenover de klant, niet alleen een verouderd plaatje. Er is **niets** voor
   in de plaats gekomen: een "Powered by Stripe"-badge mag pas als het
   officiële bestand er is, en natekenen mag van geen enkele merkkit.
2. **De privacyverklaring.** Mollie stond in de lijst "Partijen die gegevens van
   ons ontvangen". Daar hoort nu Stripe te staan, en `privacy.lastUpdated` is in
   beide talen bijgewerkt. Een verklaring die een verwerker noemt die je niet
   meer gebruikt is net zo onjuist als een die er één verzwijgt.
3. **`lib/payment-methods.ts` is van meting naar voornemen gegaan**, en dat
   staat er nu ook zo boven. De lijst kwam uit `pnpm mollie:check` op het live
   account; voor Stripe is er nog niets gemeten omdat het account nog
   geverifieerd wordt. Zodra dat rond is geeft `pnpm stripe:check --create` het
   echte rijtje (`payment_method_types`). Klarna stond hier ooit maandenlang in
   na een meting op een testsleutel — precies de fout die dit label voorkomt.
4. **Oude bestellingen kunnen niet meer terugbetaald worden vanuit het paneel.**
   Hun `payment_id` is een `tr_…` en dat kenmerk bestaat alleen bij Mollie.
   `isLegacyMolliePayment()` vangt dat af en `/beheer/retouren` zegt het met
   zoveel woorden: terugboeken kan voor die bestellingen alleen nog in het
   Mollie-dashboard. Zonder die controle was het "No such payment_intent"
   geweest — een melding waar de beheerder niets aan heeft op het moment dat
   een klant zijn geld terug wil.

**De migraties zijn niet aangepast.** In `0001`, `0002` en `0009` staat Mollie
in commentaar. Die bestanden zijn al uitgevoerd en vormen het verslag van wat er
toen gold; een verslag herschrijf je niet omdat de werkelijkheid erna veranderde.

### Wat er onderweg stuk zou zijn gegaan

**`orders.payment_id` stond op `VARCHAR(32)`.** Een Mollie-kenmerk (`tr_…`) past
daar ruim in; een Stripe Checkout Session (`cs_test_…`) is ruim zestig tekens.
Gevonden door de kolom op te zoeken vóór de eerste betaling, niet erna —
migratie `0011`. Zonder die verbreding was de eerste echte betaling niet aan de
bestelling te koppelen geweest, ook niet bij een terugbetaling.

**Een sessie met `status: "complete"` is niet hetzelfde als betaald.** Bij een
methode die na de terugkeer nog verwerkt wordt staat er
`payment_status: "unpaid"`. Twee velden samen bepalen de status; één ervan lezen
zou een onbetaalde bestelling als betaald wegzetten.

### Wat de generator van Stripe voorschreef en niet is overgenomen

Checkout Studio levert een kant-en-klare opdracht aan. Drie dingen daaruit zijn
bewust anders gedaan; de redenen staan in @docs/STRIPE.md.

1. **Geen `Price`-objecten maar het bevroren totaalbedrag in één regel.** De
   prijs van een artikel is hier een berekening (opslag, korting,
   marge-ondergrens), geen vast object in een dashboard.
2. **Geen apart `/api/create-checkout-session`.** Dat eindpunt zou regels en
   bedragen aannemen, en een bedrag dat naar een betaaldienst gaat komt nooit
   uit de browser. De bestaande Server Action blijft de enige ingang.
3. **`ui_mode`, `integration_identifier` en `origin_context` gaan niet mee.**
   Niet te controleren zonder sleutel, en Stripe wijst een onbekende parameter
   met een harde fout af — dan werkt de kassa helemaal niet. Na te kijken met
   `pnpm stripe:check --create` zodra er een sandbox-sleutel is.

### De eerste meting — GEMETEN 2026-10-09 met de testsleutel

De eigenaar zette de testsleutel en het webhookgeheim in `.env`. Daarmee is het
geen doordenking meer:

| Wat | Uitkomst |
|---|---|
| De sleutel | werkt, testmodus |
| `charges_enabled` | **false** — de verificatie loopt nog |
| Checkout-sessie aanmaken | **lukt gewoon** |
| Lengte van het sessiekenmerk | **66 tekens** |
| Methodes op die sessie | `card, bancontact, eps, klarna, link, mb_way, amazon_pay, satispay` |

**Twee dingen die alleen een meting kon opleveren.**

**1. `charges_enabled: false` blokkeert een testbetaling niet.** De
gezondheidscontrole zette `ready` gelijk aan die vlag — overgenomen uit de
Mollie-situatie, waar een account zonder actieve methode het aanmaken van een
betaling wél weigert. Bij Stripe in testmodus gaat er geen geld om, dus zegt die
vlag daar niets. Had dit zo gestaan, dan had het afrekenscherm precies dichtgezeten
op het moment dat de eigenaar het wilde uitproberen — een melding die klopt
("het account neemt geen betalingen aan") met een gevolg dat niet klopt.

`ready` is nu `live ? charges_enabled : true`, en `pnpm stripe:check` geeft om
dezelfde reden alleen op een live sleutel een foutcode. De bewaking op de live
kant blijft dus volledig overeind; dat is waar hij voor bedoeld is.

**2. iDEAL staat er niet bij.** Acht methodes, en de enige die er voor een
Nederlandse webshop toe doet ontbreekt — terwijl `bancontact`, `eps`, `mb_way`
en `satispay` er ongevraagd in zitten. Dat is geen code maar een instelling in
het dashboard (Settings → Payment methods), mogelijk pas beschikbaar na de
verificatie. **Zolang dit zo is, is de winkel niet open te doen**, hoe goed de
koppeling verder ook werkt.

En het bewijs voor migratie `0011`: 66 tekens tegen een kolom van 32.

### De afkapping is geen theorie gebleken — GEMETEN 2026-10-09

Bij het nakijken van de database stonden er twee Stripe-bestellingen die er niet
hoorden te zijn:

| Bestelling | Status bij ons | Status bij Stripe | Kenmerk in de database |
|---|---|---|---|
| `CARO-20261009-VSD1` | `awaiting_payment` | **`complete` / `paid`**, € 112,27 | `cs_…`, **32 tekens** |
| `CARO-20261009-B9XJ` | `awaiting_payment` | **`complete` / `paid`**, € 112,27 | `cs_…`, **32 tekens** |

Ze zijn aangemaakt vóórdat de migratie draaide. **En daarmee staat vast wat
hierboven nog een aanname was: deze server weigert de rij niet, hij kapt hem
stil af.** In `0011` stond letterlijk dat de strikte modus de rij zou weigeren
— dat is onjuist en is daar gecorrigeerd.

Het gevolg is het ergste soort fout: er komt geen foutmelding. De klant betaalt,
Stripe zegt `paid`, en bij ons blijft de bestelling op "wacht op betaling" staan
omdat `getPayment` een afgekapt kenmerk nooit terugvindt. Geen afhandeling, geen
factuurnummer, geen mail — en niemand die het merkt behalve de klant.

Dat dit in testmodus gebeurde is geluk, geen ontwerp. Met een live sleutel waren
dit twee klanten geweest die betaald hadden en niets hoorden.

**Wat eruit te leren valt:** een kolombreedte is geen opmaak maar een
aanname over de buitenwereld. De vorige leverancier gebruikte 24 tekens, de
nieuwe 66, en niets in de code sprak dat tegen — de database deed dat ook niet,
hij paste de werkelijkheid gewoon aan het veld aan.

### Nog steeds niet aan

De winkel kan niet betalen zolang `charges_enabled` false is op de live sleutel,
en dat zegt hij ook: rood in het beheerpaneel, en op het afrekenscherm vóórdat de
klant zijn gegevens invult (#29). Wat nog niet gemeten is: een betaling die
werkelijk tot `paid` komt, en de webhook die ondertekend binnenkomt.

---

## 31. Facturen zoeken en splitsen per jaar en maand — VASTGESTELD 2026-10-09

De eigenaar vroeg om een zoekfunctie in het paneel ("naam klant, email of
bedrag") en om een duidelijke splitsing per jaar en per maand, op de
facturenpagina én op het dashboard.

### Zoeken gaat over de orderrij, niet over de momentopname

Naam en mailadres staan ook in `invoices.snapshot_json`. Daar zoeken kan geen
index gebruiken en levert bij een afwijking in het document stil niets op. De
orderrij is de bron waar die gegevens vandaan komen en staat er met een `JOIN`
toch al naast.

Gezocht wordt op factuurnummer, ordernummer, naam, mailadres **en bedrag**. Dat
laatste is de reden dat `centsFromSearch()` bestaat: de beheerder typt wat hij
op zijn bankafschrift ziet (`37,71`, `37.71`, `€ 37,71` of `37`), en dat is
altijd in euro's. Een getal zonder scheidingsteken is dus hele euro's — niemand
zoekt op "3771" als hij € 37,71 bedoelt.

**Het mailadres is doorzoekbaar terwijl het niet in de lijst staat**, en dat is
geen inconsistentie: wie deze pagina mag openen, mag de factuur zelf ook openen,
en daar staat het adres op (#19).

### De filters staan in de URL

Zelfde keuze als bij de bandenmaatkiezer in de winkel: deelbaar, bookmarkbaar,
de terugknop werkt, en zonder JavaScript doet een GET-formulier het gewoon.

**Dat zet een zoekterm in het serverlog, en die kan een naam of mailadres zijn.**
Afgewogen en geaccepteerd om één verifieerbare reden: het paneel laadt geen
enkele bron van derden (@docs/PRIVACY.md), dus de URL kan niet via een
`Referer` naar buiten lekken. Hij staat in ons eigen log en in de browser van de
beheerder — die de klantnaam op datzelfde scherm toch al leest. Moet dat ooit
anders, dan wordt het een POST en vervalt de deelbare link.

Een jaar dat niet bestaat valt terug op het nieuwste jaar met facturen, een
maand buiten 1–12 wordt genegeerd. Niet met een foutmelding: een URL die iemand
heeft bijgewerkt hoort een bruikbare pagina te geven, geen scherm met een klacht.

### Eén query voor jaren én maanden

De eerste opzet had er twee: `invoiceTotalsByYear()` en
`invoiceTotalsByMonth(year)`. Dat is een heenreis naar de database te veel voor
een uitkomst van hooguit twaalf rijen per jaar. `invoiceBreakdown()` haalt ze in
één `GROUP BY` op; `totalsByYear()` telt ze op in geheugen. De facturenpagina
doet daarmee twee queries in plaats van drie, en het dashboard één extra in
plaats van twee.

Op het dashboard staat alleen het nieuwste jaar uitgeklapt. Oudere jaren zijn
één regel met een link naar het facturenscherm; dat scherm is er voor de
volledige lijst.

### Hoe het getoetst is

**De SQL tegen de echte database**, los van de pagina: de telling per maand, en
acht zoekopdrachten — niets, jaar, jaar+maand, achternaam, deel van het
mailadres, factuurnummer, bedrag met komma, en twee die niets mogen vinden.

**De schermen met een tijdelijke sessie**, dezelfde methode als bij de
rollentest (#19): tien URL's opgevraagd, alle tien 200 en geen fout in de HTML,
daarna de sessierij weer verwijderd. Inclusief `maand=13` en `jaar=1999` (vallen
terug) en `?zoek='; DROP TABLE invoices; --` (nul treffers, want de query draait
op parameters).

---

## 32. Waar de tijd en de API-verzoeken heen gaan — GEMETEN 2026-10-09

De eigenaar vroeg of de winkel sneller kan en of er op API-verzoeken te
bezuinigen valt. Eerst gemeten, daarna pas iets veranderd.

### De server is snel; het wachten zit bij de leverancier

Op caroparts.nl, twee keer per pagina:

| Pagina | TTFB | Totaal koud | Totaal warm | HTML (brotli) |
|---|---|---|---|---|
| `/nl` | 0,13 s | 0,19 s | 0,17 s | 107 kB |
| `/nl/banden` | 0,18 s | **7,6 s** | 0,22 s | — |
| `/nl/banden/auto-suv-1` | 0,12 s | **6,4 s** | 0,42 s | 143 kB |
| `/nl/onderdelen` | 0,12 s | 0,18 s | 0,18 s | 72 kB |

**De eerste byte is er binnen twee tienden**, overal. Wat erna komt is de
leverancier: de kop, het formulier en de uitleg staan meteen in de HTML en de
producten streamen na (dat was de bedoeling van de `<Suspense>`-opzet). Maar de
eerste bezoeker na een lege cache wacht dus zes tot zeven seconden op de
producten, en dat is de echte traagheid.

Brotli staat aan. 143 kB voor een categoriepagina is aan de ruime kant maar
niet het probleem; de zes seconden wel.

### Een paginaweergave kost vijf tot tien verzoeken, en er zaten dubbele bij

GEMETEN met `logging.fetches` tijdelijk aan, per verzoek geteld:

| Pagina | Calls vóór | Dubbel | Calls ná |
|---|---|---|---|
| `/nl` | 10 | `categories` area 6 ×2, area 1 ×2, `manufacturers` ×2 | **9** |
| `/nl/banden/auto-suv-1` | 6 | `categories` area 6 **×3**, `items` ×2 | **5** |
| `/nl/banden` | 5 | — | 5 |
| `/nl/onderdelen` | 1 | — | 1 |

Op een categoriepagina was dus de **helft** van de verzoeken dubbel werk.

De oorzaak is geen fout maar een eigenschap van de opzet: `generateMetadata`,
de pagina zelf en het kruimelpad stellen alledrie dezelfde vraag, en Next voegt
die niet samen. De TTL-cache in de provider werkt over verzoeken héén en zegt
niets over dubbel werk binnen één render.

`cache()` van React doet dat wél. Hij zit nu om de categorieboom
(`lib/catalog/provider.ts`) en om `vehicleMakes()` (`lib/catalog/wearparts.ts`).

**Waarom dit telt terwijl de log "cache hit" meldde:** op een warme cache gaat
er niets de deur uit, maar op een koude zíjn het echte verzoeken — en de
leverancier staat er honderd per minuut toe voor de héle winkel. Tien per
homepageweergave is dan tien bezoekers per minuut.

### Wat er bewust blíjft staan

- **De categorieboom gaat nog steeds twee keer.** `cache()` haalde er één weg;
  de laatste zit tussen `generateMetadata` en de pagina, en die twee deelt Next
  niet. Dichten vraagt dat de metadata de boom niet meer nodig heeft, en dat is
  een verbouwing van de titelopbouw — geen opruimactie.
- **`getFilters()` en `getParts()` halen op een categoriepagina dezelfde URL op**
  (`items?parentNodeId=1&limit=20`). Ze zijn twee methodes met twee
  verschillende antwoordvormen; één call laten delen vraagt een gezamenlijke
  laag in de provider. Dat is te doen, maar het raakt de adapter die élke
  pagina gebruikt, en dat hoort een eigen wijziging te zijn.
- **De vier `items?limit=4`-verzoeken op de homepage** vullen de familietegels.
  Die zijn echt nodig; ze staan los van elkaar en zijn niet te bundelen (de API
  accepteert één `parentNodeId` per verzoek).

### Wat dit niet is

Geen micro-optimalisatie aan rendertijd: de server doet er 120 ms over. Alles
wat hier te winnen valt zit in het aantal en de duur van de verzoeken aan de
leverancier, en die duur is niet van ons.

### VERVOLG 2026-10-11: een tweede audit, en wat eruit kwam

De eigenaar vroeg om een volledige performance-audit. Die bevestigde het
bovenstaande — koud `/nl/banden/auto-suv-1` opnieuw gemeten op **6,19 s** en
**6,38 s** — en leverde één inzicht op dat de aanpak omdraait.

#### Een verlopen cache-ingang is niet koud

De aanname was dat de zes seconden elke vijf minuten terugkomen, want zo lang
blijft een `/items`-antwoord goed. **Dat klopt niet.** GEMETEN met
`PARTS_REVALIDATE` tijdelijk op 10 seconden, zodat het vervallen binnen een
testronde paste:

| Aanroep | Tijd |
|---|---|
| koud, geen ingang in de cache | **7,7 s** |
| meteen daarna | 0,085 s |
| **na 14 s, de ingang is dus verlopen** | **0,091 s** |
| nog eens 14 s later | 0,096 s |

Next serveert een verlopen ingang gewoon uit en ververst hem op de
achtergrond. De zes seconden treffen dus alleen een categorie die **nog nooit**
is opgehaald, en dat is precies één situatie: een verse `.next/cache`, dus na
elke deploy.

Dat scheelt een factor vijftien in de oplossing. Er is geen warmhoudronde
nodig die elke paar minuten langsgaat; één rondje volstaat.

#### Het warmrondje

`lib/catalog/warm.ts`, aangeroepen door de klok in de server (45 seconden na
het opstarten en daarna elk uur) én door `/api/jobs/prices`, zodat je hem na
een handmatige deploy meteen kunt aanzetten.

GEMETEN: **17 categorieën** (banden 6, velgen 1, toebehoren 10) plus drie
homepagerijen en drie categoriebomen = **23 aanroepen, ongeveer 46 seconden**
met twee seconden rust ertussen. Dat is 30 per minuut tegen een limiet van 100
voor de hele winkel, dus er blijft ruimte voor bezoekers.

Drie dingen die erin zitten en een reden hebben:

- **Dezelfde aantallen als de pagina's zelf** (`limit: 20` voor een categorie,
  `limit: 4` voor de homepagerij). Next sleutelt zijn cache op de volledige
  URL, dus warmen met een ander aantal warmt niets.
- **Onderdelen doen niet mee.** Die catalogus hangt aan een gekozen auto (#7)
  en die kennen we niet; de familiepagina is daar ook niet traag (1 call).
- **Een eigen, vroegere tik dan de andere taken.** De prijsmeting is
  boekhouding en mag wachten; warmen bestaat juist voor de bezoeker die nú
  binnenkomt.

#### De drie tellers zijn er één geworden

De eerste pagina van een bezoek stuurde **drie** POSTs naar `/api/stats`
(weergave, bezoek, herkomst) en deed dus drie keer de snelheidsrem, drie keer
een verbinding uit de pool en drie `INSERT`s. Nu is het één beacon met een
lijst en één statement met meerdere rijen (`bumpMany`).

Twee dingen die daarbij hoorden en die je makkelijk vergeet:

1. **De oude vorm blijft werken.** Tijdens een deploy staat de winkel bij
   mensen al open; hun JavaScript stuurt nog een los object. De route
   accepteert allebei.
2. **Bundelen maakt een gat in de snelheidsrem.** Die telt verzoeken, niet
   gebeurtenissen — één POST met duizend elementen zou duizend regels ophogen
   en er gewoon langs komen. Daarom een grens van vier per verzoek.

GEMETEN na de bouw, met een label dat in het echt niet voorkomt: een lijst van
tien dezelfde gebeurtenissen wordt **4**, de oude losse vorm telt als 1, en
onbekende namen schrijven niets. Daarna end-to-end in de browser: één
`sendBeacon` met `[{"e":"pageview","l":"familie"}]`, en bij een verse
paginalading gingen `pageview`, `visit` en `source` alle drie precies één
omhoog. De testrijen zijn weer verwijderd.

#### Wat de audit nakeek en goed bevond

Dit hoort erbij, want het zijn de plekken waar je anders tijd in steekt:
**geen** server-only code in de browserbundel (`mysql2`, `pdf-lib` en
`nodemailer` komen in nul chunks voor — de val van #17 is dicht), acht
dependencies zonder UI-kit of state-manager, debouncing op de zoekbalk (350 ms,
minimaal 3 tekens, plus een request-id tegen een laat antwoord van een oudere
toetsaanslag), `sizes` overal waar beeld meeschaalt en `priority` op precies
de drie LCP-kandidaten, en geen enkele derde partij in de browser.

Eén aanname uit de opdracht klopte niet: de prefetch van `/nl/zoeken` kost
géén leveranciersaanroep, want zonder zoekterm is `results = []`.

#### Nog open

- **De dubbele `/items`-aanroep.** `fetchFilterBlock` en `fetchParts` halen op
  een categoriepagina exact dezelfde URL op. Het verschil zat in de
  `revalidate` (3600 tegen 300) en die is gelijkgetrokken via één constante,
  maar **of dat de tweede aanroep echt wegneemt is niet gemeten**: de
  fetch-cache op schijf schrijft in beide gevallen één bestand voor die URL,
  en `logging.fetches` werkt alleen in `next dev` — waar er al een draaide op
  deze map. Gelijktrekken is hoe dan ook juist.
- **De categorieboom gaat nog steeds twee keer** (`generateMetadata` en de
  pagina), zoals hierboven beschreven.
- **Testen schrijft in de echte cijfers.** `stats_daily` staat in de
  productiedatabase, dus elke pagina die je lokaal opent telt mee in het
  dashboard van de eigenaar. Dat is bekend en nog niet opgelost.

---

## 33. Track & trace naar de klant — VASTGESTELD 2026-10-14

De eigenaar: *"laatste wat we nog gaan toevoegen is de track and trace naar de
klant versturen, maak een pagina hiervoor in het beheerderpaneel waarbij de
beheerder een lijst krijgt van bestellingen en een invoerveld voor de track
and trace link."*

Gebouwd als `/beheer/verzending`: de betaalde bestellingen onder elkaar, per
bestelling een vervoerder, een veld en één knop. De klant krijgt een mail in
de taal waarin hij bestelde.

**De kolom stond er al.** `orders.tracking_code` zit sinds `0001_init.sql` in
de tabel, met het commentaar *"de track & trace die hij van de vervoerder
krijgt"* — en er heeft nooit iets in gestaan: geen enkele regel code schreef
of las hem. Dat is het soort dode voorziening dat je bij het bouwen bijna
vertrouwt; de breedte was namelijk op een códe gezet, niet op een link.

### Een link of een code, en de link wint

De beheerder krijgt van de vervoerder een mail met een lijn erin. Die mag hij
plakken, en dan gaat hij onveranderd naar de klant. Heeft hij alleen een
barcode, dan bouwen wij de link uit de vervoerder plus het bezorgadres —
PostNL wil barcode, land én postcode, en die drie staan op de bestelling.

| Invoer | Wat de klant krijgt |
|---|---|
| `https://jouw.postnl.nl/…` | precies die link, achter de knop |
| `3SDFC1234567890` + PostNL | de knop, opgebouwd uit code + `NL` + postcode |
| `3SDFC1234567890` + "andere vervoerder" | alleen de code, géén knop |

Drie dingen zitten er met opzet zo in:

- **De URL-sjablonen van de vervoerders zijn niet gemeten tegen een echte
  zending**, en dat kan ook niet zonder een echt pakket. Ze staan in
  `lib/orders/tracking.ts` en zijn één regel per vervoerder. Klopt er een niet
  meer, dan is de uitwijk er al: de lijn uit de eigen mail van de vervoerder
  plakken, want die gaat niet langs het sjabloon.
- **Geen knop verzinnen die we niet kunnen onderbouwen.** Bij "andere
  vervoerder" krijgt de klant de code zonder link. Een knop die op "zending
  niet gevonden" uitkomt is onze schuld en niet die van de vervoerder.
- **Het formulier toont de link terwijl je typt.** Daarom is het een
  clientcomponent: `tracking.ts` bouwt in de browser dezelfde link die de
  server straks in de mail zet, dus een tikfout in de barcode zie je vóór het
  versturen. Dat bestand praat geen database aan, en dat is geen detail (#17).

**Afkappen mag niet, weigeren wel.** 64 tekens is te krap voor een link —
`jouw.postnl.nl/track-and-trace/3SDFC1234567890-NL-7038DE` is er 72 — dus
`0012_tracking.sql` verbreedt de kolom naar 255. Daarbovenop weigert het
formulier wat niet past, met de melding erbij. Dat is dezelfde les als #30:
**deze server weigert een te lange waarde niet, hij kapt hem stil af**, en een
afgekapte link geeft de klant een 404 bij zijn vervoerder.

### De volgorde: eerst naar buiten, dan aftekenen

Dezelfde opbouw als bij een terugbetaling (#20), en om dezelfde reden.

```
keuren  →  code opslaan  →  mail naar de klant  →  tracking_sent_at zetten
```

`tracking_sent_at` is wat het scherm leest, niet de code. Zou de datum vóór de
mail gezet worden en de verzending daarna mislukken, dan staat de bestelling
als "bericht verstuurd" in de lijst terwijl de klant niets weet — en dan kijkt
niemand er ooit nog naar. Nu staat de code er al wél, en is één klik genoeg
voor een tweede poging.

Twee sloten, want een mail aan een klant is niet terug te draaien:

1. **Alleen betaalde bestellingen.** Een verzendbericht over een onbetaalde
   bestelling zegt iets dat niet waar is. Het scherm toont ze niet en de
   Server Action weigert ze.
2. **Een tweede bericht vraagt een bevestiging.** Een verkeerd overgetypte
   code moet te herstellen zijn, maar niet met één klik: de knop heet dan
   "opnieuw versturen" en vraagt daarna "ja, nog een bericht".

En één ding dat bij het bouwen bleek: **`affectedRows` is geen antwoord op "is
het gelukt"**. MySQL geeft bij een UPDATE het aantal *gewijzigde* rijen terug,
niet het aantal gevonden rijen. Dezelfde code nog eens opslaan — precies wat
er gebeurt na een mislukte mail — geeft dus 0, en dat zou als fout gelezen
worden. `saveTracking` toetst er daarom niet op; `markTrackingSent` kijkt
achteraf of het veld werkelijk gevuld staat, want `DATETIME` bewaart hele
seconden en twee pogingen binnen één seconde wijzigen niets.

### Het recht zit bij `bestellingen`

Dus bij de eigenaar (#19). Het scherm toont naam en mailadres van de klant en
stuurt hem een bericht; dat is geen marketing- en geen boekhoudwerk.

### Wat er niet in zit

- **Geen statusupdates van de vervoerder.** Wij sturen één bericht met een
  code; of het pakket aankomt weten we niet. Dat is dezelfde grens als bij de
  beoordelingsuitnodiging (#18): er komt geen bericht van de vervoerder, en
  daarom hangt die uitnodiging aan de betaaldatum en niet aan de bezorging.
- **`purchased_at` wordt hier niet gezet**, en dat is een openstaande vraag
  voor de eigenaar. Dat veld bepaalt wanneer de beoordelingsuitnodiging
  uitgaat (zeven dagen ná de inkoop, anders veertien dagen na de betaling) en
  **er schrijft vandaag niets in** — het staat sinds `0001` in de tabel en
  alleen de uitnodiging leest het. Het verzendbericht is het moment waarop de
  beheerder weet dat het pakket onderweg is, dus dit is de plek waar die datum
  vanzelf zou kunnen meekomen. Het verschuift dan wel de uitnodiging naar
  zeven dagen daarna in plaats van veertien dagen na de betaling, en dat is
  een keuze van de eigenaar en niet van mij.
- **Geen bericht bij het inkopen.** Tussen betalen en verzenden zit handwerk
  bij de groothandel (#4); de klant hoort daar niets over, en dat hoeft ook
  niet — hij heeft een verwachte leverdatum (#27).
- **Geen retourlabel in deze mail.** Dat zit al bij de bestelling in het
  pakket (#20).

De mail is te bekijken zonder er een te versturen:
`/api/dev/order-mail?ref=<nummer>&view=verzending&code=3SDFC1234567890&vervoerder=postnl`
(alleen in ontwikkeling). GEMETEN 2026-10-14 op twee bestaande bestellingen:
de Nederlandse geeft `jouw.postnl.nl/track-and-trace/3SDFC1234567890-NL-6707BV`
— let op de postcode zonder spatie, die staat met spatie in de database — en
de Engelse geeft dezelfde mail in het Engels, met **"Netherlands"** in het
adres. Dat laatste is nieuw: de bevestigingsmail zet daar nog `Nederland` in
een Engelse mail (`country === "NL" ? "Nederland" : …`). Deze mail vraagt het
aan `Intl`, dus het kost geen vertaalsleutel. Het is daarmee ook een gemeten
foutje in de bevestigingsmail dat nog openstaat.

## 34. Wat de browser aan teksten en aan wachttijd meekrijgt — GEMETEN 2026-11-01

Een doorloop langs alle pagina's op twee vragen: staan er aanroepen in de rij
die naast elkaar konden, en draait er iets in de browser dat op de server hoort?
Dit is het vervolg op #32, dat over het aantal API-verzoeken ging; hier gaat het
over de bytes en over de volgorde.

### De clientbundel bevatte geen onnodige `"use client"`

Zevenenvijftig bestanden dragen de directive, en met hun imports erbij zijn dat
165 bestanden in de bundel. Nagelopen op wat ze daar doen: **ze hebben hem alle
zevenenvijftig nodig** — `useActionState` in de formulieren van het paneel,
`useLinkStatus` in "Meer laden", `useSyncExternalStore` in de winkelwagen en de
cookiestrook, `useRef`/`useState` in de lades. Er valt dus niets terug te zetten
naar de server.

De grootste brokken in `.next/static/chunks` zijn ook niet van ons: 236 kB
router van Next, 200 kB + 188 kB React, 132 kB `main`, 112 kB polyfills (die
een moderne browser niet laadt). De eigen componenten zitten in de staart.

**Waar het wél misging is de laag ertussen.** `useTranslations` staat in negen
bestanden zónder de directive — `product-card`, `product-grid`, `site-footer`,
`trust-badges`, `company-details`, `availability-badge`, `not-found` en twee
badges. Dat is toegestaan en goed: next-intl laat de hook ook in een
servercomponent lezen. Twee ervan (`old-price`, `discount-badge`) worden door
een clientcomponent geïmporteerd en staan daarom alsnog in de bundel; de andere
zeven niet. Dat onderscheid is nagerekend met een script en niet geschat.

### De hele berichtenboom ging mee naar de browser — 58 van 218 kB

`NextIntlClientProvider` stond zonder `messages` in de layout. Dan erft hij de
boom van de server, en die gaat in de RSC-payload mee de deur uit. GEMETEN op
de voorgerenderde `/nl/cart`:

| Wat | Sleutels | Bytes | Op de cart-pagina te zien? |
|---|---|---|---|
| `privacy` | 61 | 7.755 | nee |
| `family` | 61 | 7.080 | ja (tabbalk) |
| `returns` | 58 | 5.220 | ja (retourformulier is client) |
| `faq` | 25 | 3.771 | nee |
| `terms` | 21 | 3.188 | nee |
| `filters` | 73 | 2.876 | nee |
| `orderMail` + `trackingMail` | 58 | 3.572 | **nooit — dit zijn maileksten** |
| … 31 andere | | | |
| **totaal** | **794** | **59.498** | **27% van de HTML** |

De teksten van de bevestigingsmail en het verzendbericht staan dus in de
browser van elke bezoeker. Ze worden daar nooit gerenderd — een mail wordt op
de server opgebouwd en met SMTP verstuurd.

**Opgelost door de provider alleen te geven wat een clientcomponent opvraagt.**
Welke dat zijn is uitgerekend over de sluiting van de bundel, niet geraden:
negentien van de achtendertig namespaces. De lijst staat in
`src/i18n/client-messages.ts`.

| | vóór | ná |
|---|---|---|
| `/nl/cart` | 223.284 B | **196.396 B** |
| teksten in de payload | 51.756 B (100%) | 26.165 B (51%) |

Dat is 26 kB minder op **elke** pagina, in beide talen, en er verdwijnt geen
letter uit de winkel: een servercomponent leest zijn teksten rechtstreeks uit
de request-config en ziet nog steeds alles.

**De prijs is een lijst die kan verlopen**, en die prijs is betaald in plaats
van genegeerd: `pnpm messages:check` loopt de bundel opnieuw af en faalt als er
een namespace opgevraagd wordt die niet meegaat. Zonder die controle zou een
nieuw clientonderdeel stilletjes `cart.title` in beeld zetten in plaats van
"Winkelwagen" — next-intl rendert dan de sleutel.

### Eén echte waterval, op de productpagina

De rest van de winkel bleek al parallel te staan: de categoriepagina start zijn
lijst, filters en producten tegelijk (met een reden in het commentaar), de
familiepagina hangt elk blok in zijn eigen `<Suspense>`, en `articleCounts`
heeft een eigen pool van zes. Wat eroverheen gekeken was:

```
findPart            → artikel bij de leverancier
expectedDelivery    → leverdatum, hangt aan het artikel      ✓ moet wachten
getCategories       → categorielijst, hangt aan de famílie   ✗ stond erachter
```

De derde aanroep weet niets van het artikel en stond toch achter twee aanroepen
in de rij. Hij start nu meteen en wordt onderaan opgehaald, net als op de
categoriepagina. Eén heenweg naar de leverancier minder, op elke productpagina.

Dat de uitkomst gelijk blijft is nagekeken in de browser: de JSON-LD van de
APOLLO-band houdt `"category":"Auto / SUV"`, dus de vertaalde categorienaam komt
nog net zo goed binnen.

### Wat bewust blijft staan

**De merkenlijst in de layout.** `await vehicleMakeNames()` staat vóór de
`<html>` en houdt dus de hele schil op. Dat kán weg door de belofte door te
geven en hem met `use()` in de drie clientonderdelen op te halen, elk achter een
`<Suspense>`. Niet gedaan, en de reden is een meting uit #32: een verlopen
cache-ingang serveert in 0,09 s en de lijst staat een etmaal. Het kost dus
alleen iets op de eerste weergave na een deploy, en daarvoor is er al een
warmrondje. Drie clientonderdelen verbouwen voor dat ene geval is de
ingewikkeldheid niet waard.

**De vijf `getTranslations` achter elkaar** op de categoriepagina. Dat ziet uit
als een waterval en is er geen: de eerste laadt het berichtenbestand, de andere
vier komen uit dezelfde gecachte config en wachten op niets.

**De twee queries op `/beheer/facturen`.** `searchInvoices` heeft het jaar nodig
dat uit `invoiceBreakdown` komt — een echte afhankelijkheid, geen vergeten
`Promise.all`.

---

## 35. Vindbaarheid: wat Google van de winkel kon zien — GEMETEN 2026-11-23

Een SEO-audit op caroparts.nl, met `curl` op de live site. De techniek stond
grotendeels goed (canonical, hreflang, echte 404's, `Product`-markering); wat
misging zat in wat een crawler kón bereiken.

| Gemeten | Gevolg | Wat er nu staat |
|---|---|---|
| 20 productlinks per categorie, daarna alleen `?toon=40` — en die staat op disallow | Van elke categorie zag Google twintig producten, van de ~1.600 in Auto / SUV | `?pagina=N` met eigen artikelen, eigen canonical en titel (`components/pagination.tsx`) |
| `www.caroparts.nl` gaf een eigen 200 | Een tweede kopie van de winkel | 301 naar het domein zonder www in `proxy.ts` |
| `<title>Auto / SUV — CaroParts</title>` | Het zoekwoord "banden" stond er niet in | "Auto / SUV-banden kopen", ook als `<h1>` |
| Nul links met `breedte=` op de hele site | Geen enkele bandenmaat vindbaar | Twaalf gangbare maten als link op de homepage, `/banden` en in de sitemap, met eigen titel en canonical |
| x-default `/` in de HTTP-header, `/nl` in de HTML | Twee bronnen die elkaar tegenspreken | `alternateLinks: false`; alleen de HTML telt |
| Geen `Organization` op de homepage, geen HSTS | — | Allebei toegevoegd, uit `COMPANY` |
| `APOLLO AL-4GW … — APOLLO — CaroParts` | Merk dubbel in de titel | Merk valt weg als het al in de naam staat |

**Onderdelen vallen hier bewust buiten.** Bladeren kan alleen met een auto
(`?auto=`), en een categorie per auto is precies de variant die robots.txt
uitsluit (#7). De onderdelenpagina's houden dus hun titel en canonical maar
krijgen geen paginering.

### Drie keuzes die erin zitten

**Hoogstens vijftig pagina's per categorie** (`MAX_PAGES`). Elke pagina is een
eigen verzoek bij de leverancier (`limit=20&page=N`), en een crawler die alles
afloopt betaalt dat per pagina. Duizend artikelen per categorie is ruim
genoeg om gevonden te worden; de rest blijft voor de klant bereikbaar.

**Een pagina voorbij het eind is een 404, geen lege lijst.** Door de
`loading.tsx` van de categorieroute wordt dat in de praktijk status 200 met
`noindex` — dezelfde grens als bij een onbekende bandencategorie. Onschadelijk,
maar het is geen echte 404.

**De twaalf bandenmaten zijn een voornemen, geen meting.** Ze zijn niet
afgezet tegen de catalogus of de verkoop, want lokaal is bewust niet bij de
leverancier gevraagd. Valt er een tegen, dan toont de pagina een lege staat en
hoort hij uit `lib/catalog/popular-tyre-sizes.ts`.

### Ook gevonden

**Next escapet een `&` in de sitemap niet.** Een maat-URL met drie parameters
maakte de héle sitemap ongeldige XML. De sitemap zet nu zelf `&amp;` neer.

**Lokaal testen zonder de leverancier** kan met lege tokens:
`TYRE24_WEARPARTS_TOKEN` gaf met `??` een lege string door en kostte toch een
(geweigerd) verzoek per pagina; dat is nu `||`.

### Nog niet gemeten

Core Web Vitals en Lighthouse: de runtime van het auditgereedschap stond niet
klaar. De HTML van een categoriepagina is 766 kB, met 386 filterlinks omdat het
filterpaneel voor mobiel en desktop twee keer in de HTML staat — dat is het
volgende spoor als de LCP tegenvalt.

---

## 36. Indeling homepage, afgezet tegen Autodoc en Winparts — 2026-11-23

Gevraagd door de eigenaar: de homepage verbeteren *"obv een vergelijking met
andere soortgelijke webshops zoals autodoc, winparts"*. Beide sites geven een
403 aan een gewone fetch; ze zijn in de browser bekeken, met alle niet-nodige
cookies geweigerd.

| Blok | Autodoc | Winparts | CaroParts vóór | Nu |
|---|---|---|---|---|
| Kenteken + merk/model/motor boven de vouw | links, met bannercarrousel rechts | rechts, met categoriemenu links en banner in het midden | ja, links | ongewijzigd |
| Onderdelen op het oog, met foto | "Nu heel populair" en een raster van 12 hoofdgroepen | "Populaire productgroepen", plus een vaste categoriekolom | **ontbrak** | 8 fototegels direct onder de hero |
| Productgroepen | banden, accessoires, gereedschap in het menu | idem | 4 familietegels | ongewijzigd, nu na de onderdelen |
| Automerken | raster van 16 merken + "meer automerken" | alleen in de footer | alleen in de footer | 8 merken naast de bandenmaten |
| Productrijen | bestsellers en aanbiedingen | tips en weekaanbieding | per familie | ongewijzigd |
| USP's | strook halverwege | balk in de header | in de hero-banner | ongewijzigd |
| Tekst onderaan | lang SEO-blok | geen | sinds #35 | ongewijzigd |

**Vervolg, dezelfde dag: de banden staan in de hero.** Winparts heeft in zijn
zoekpaneel een tweede tab "Autobanden"; Autodoc zet banden in het hoofdmenu.
Bij ons stond rechts een tekstbanner die de kop links in andere woorden
herhaalde. Daar staat nu de bandenmaatkiezer — een gewoon GET-formulier naar
/banden, dus de maat komt in de URL en de klant landt op de maatpagina uit
#35.

**Met een lopende actie staan ze er allebei** (keuze van de eigenaar, ook
2026-11-23). De carrousel blijft bovenaan, want een actie is tijdelijk en
hoort het opvallendst te zijn; daaronder staat de bandenmaat op één regel —
breedte, hoogte, diameter en de knop, zonder tekening en zonder seizoen
(`layout="compact"` in `tyre-size-form.tsx`). Het seizoen kiest de klant op de
maatpagina. Eerst verdween de bandenzoeker bij een actie helemaal uit de hero;
dat was de vraag die dit opleverde.

GEZIEN in de browser met een tijdelijke nepactie in een mockbuild (daarna
weggehaald): de rechterkolom komt met carrousel en strook ongeveer even hoog
uit als het kentekenpaneel links.

Twee dingen die daarbij moesten:

- **De drie voordelen staan nu altijd in een strook onder de hero**, niet meer
  in de banner. Ze mogen niet wegvallen (#14), en zo is er één plek in plaats
  van twee varianten.
- **De knop van de bandenkiezer is omlijnd**, niet oranje (`submitStyle` in
  `tyre-size-form.tsx`). De kentekencheck is de enige primaire actie in de
  hero; twee oranje knoppen naast elkaar laten de klant kiezen waar niets te
  kiezen valt.

De `<h1>` werd "Auto-onderdelen die op jouw auto passen" in plaats van "Het
juiste onderdeel, zonder gedoe": dezelfde toon (docs/BRAND.md: "past op jouw
auto"), maar mét het woord waar op gezocht wordt.

**Wat bewust níet is overgenomen:**

- **Een reclamebanner in de hero.** Beide sites draaien daar een Black
  Friday-carrousel. Bij ons komt daar alleen een carrousel als er een echte
  actie loopt (#14); een verzonnen actie tonen is misleidend.
- **Sterren en "veilig bestellen 200 dagen" bij elk product.** Wij tonen
  alleen echte beoordelingen (#18) en onze eigen voorwaarden.
- **Zestien merken.** De acht in de footer zijn gemeten op treffers; Citroën
  gaf er drie en staat er niet in. Zonder meting komen er geen merken bij.
- **Een vaste categoriekolom links (Winparts).** Onderdelencategorieën hangen
  bij ons aan een auto (#7); een vaste lijst zou naar lege pagina's wijzen.

**De onderdeeltegels zoeken op naam** (`/zoeken?q=Remblokken`), net als
"Veelgezocht" in de footer: dat werkt zonder auto en de termen zijn gemeten.
Ze dragen dus geen SEO-waarde (`q=` staat op disallow); het zijn ingangen voor
de klant. De merkknoppen ook niet: `merk=` staat op disallow.

**De nieuwe teksten staan in de namespace `homeInfo` en niet in `home`.**
`home` gaat mee naar de browser (de hero is een clientcomponent); deze blokken
zijn servercomponenten en hebben dat niet nodig. GEMETEN met
`pnpm messages:check`: 28.999 bytes met de teksten in `home`, 27.710 in
`homeInfo` (#34).

### Tweede ronde, dezelfde dag: wat er nog mis was

Op verzoek van de eigenaar nog eens nagelopen, nu ook op 375px (de pagina in
een `srcdoc`-iframe van 375px breed, op een mockbuild) en tegen mister-auto.nl
en banden.nl. Wat eruit kwam en wat ermee gebeurd is:

| Gevonden | Gevolg | Nu |
|---|---|---|
| De kentekenknop stond op `disabled` zolang het veld leeg was | Bij elk eerste bezoek was hij grijs; de hero had dan **geen enkele oranje knop**, en de omlijnde bandenknop trok de aandacht | Altijd oranje. Leeg indienen geeft de melding "Een Nederlands kenteken heeft 6 tekens" en zet de cursor terug in de plaat, zonder serververzoek |
| Het familieraster stond in een `<Suspense>` zonder iets om op te wachten | In de HTML stond het ná de footer, en de koppen in de broncode in de verkeerde volgorde | Zonder grens; nu op zijn plek |
| De productrijen toonden de eerste vier artikelen van de eerste categorie per familie | Live: Duitstalige toebehoren ("Madenschraube", "Inbusschlüssel") en stalen velgen voor een Daewoo Leganza | Twee rijen: **Nu in de aanbieding** (uit de lijst van de carrousel, dus zonder verzoek extra) en **Banden in maat 205/55 R16** (exact de aanroep van de maatpagina). Eén verzoek in plaats van vier |
| De pagina was op 375px **9.300px** lang | — | Zie hieronder |
| `X-Powered-By: Next.js` in elk antwoord | Vertelt een scanner welk framework hier draait | `poweredByHeader: false` |
| De kop boven de familietegels was "Auto-onderdelen vinden in de catalogus" | Er staan ook banden, velgen en toebehoren onder | "Winkelen per productgroep" |

GEMETEN op 375px, voor en na:

| Blok | Voor | Na | Hoe |
|---|---|---|---|
| Hero | 1.370px | 1.140px | De bandenkiezer zonder tekening en seizoenen onder `lg` (`mobile="lean"`); op `/banden` blijft hij volledig |
| Populaire onderdelen | 1.043px | 481px | Vier kolommen met kleine foto's in plaats van twee; lange namen breken op een lettergreep (`lang="nl"` + `hyphens-auto`) |
| Populaire bandenmaten | 694px | 329px | Drie per rij met alleen de maat zichtbaar. "Banden" staat er als `sr-only` bij, dus de linktekst is voor een schermlezer en een zoekmachine nog steeds "Banden 205/55 R16" |

**Een valkuil die daarbij opdook:** een `sr-only`-span rechtstreeks in een
flex-link is een eigen flex-item, en dan valt de spatie aan zijn rand weg —
op desktop stond er "Banden205/55 R16". De tekst staat nu in één omhullende
span.

**Niet gemeten op mockdata:** de bandenrij. De mockbanden dragen geen
maatblok, dus de rij blijft daar leeg (ook de maatpagina zelf vindt er
niets). Live is het dezelfde aanroep als `/nl/banden?breedte=205&hoogte=55&diameter=16`;
zonder treffers valt de rij weg in plaats van leeg te staan.

### Winterbanden krijgen een eigen pagina — 2026-11-23

Banden.nl zet in november "Winterbanden" voorgeselecteerd bovenaan. Bij ons
telde `seizoen` niet mee in de canonical (#35), dus "winterbanden kopen" — in
het najaar een van de grootste zoektermen in de branche — had geen pagina.
De eigenaar gaf akkoord voor één meting bij de leverancier en daarna voor de
bouw.

**GEMETEN, één verzoek:** `/items?productAreaId=6&search=winter&limit=120`
gaf **120 van de 120** banden met `Inzet: Winterreifen`, in tientallen maten
door elkaar. De zoekfunctie filtert dus ook zonder maat netjes op seizoen.
**Koud duurde het 19 seconden.**

Wat er nu staat:

- **`/nl/banden?seizoen=winter`** (en `/en/tyres?seizoen=winter`): titel
  "Winterbanden kopen", `<h1>` "Winterbanden", canonical en hreflang **mét**
  `?seizoen=winter`, en de winterbanden eronder met een merkfilter geteld over
  de treffers. De maatkiezer staat bovenaan met "Winter" al gekozen, dus wie
  zijn maat invult komt op de maatpagina met het seizoen erin.
- **Met een maat erbij verandert er niets**: dan blijft het seizoen een
  variant van de maatpagina, zoals in #35.
- **Eerst alleen winter, dezelfde dag ook zomer en all-season.**
  `SEASON_LANDINGS` in `lib/catalog/tyre-size.ts` is de lijst. Op verzoek van
  de eigenaar zijn de andere twee net zo gemeten, met één verzoek per stuk:
  `search=zomer` gaf **120 van de 120** `Sommerreifen` (koud 24 s),
  `search=all season` **120 van de 120** `Ganzjahresreifen` (koud 14 s).
  "zomer" had in een productnaam iets anders kunnen betekenen; dat bleek niet
  zo.
- **De seizoenslink volgt de datum** (`seasonLinksForDate`): van oktober
  tot en met maart "Alle winterbanden", van april tot en met september "Alle
  zomerbanden", en "Alle all-season banden" het hele jaar ernaast — die zijn
  niet aan een seizoen gebonden (keuze van de eigenaar). Ze staan onder de
  populaire maten, dus op de homepage én op `/banden`. Alle drie de pagina's
  staan in de sitemap, ook als hun link even niet op de homepage staat.
  `seizoen` stond al niet op disallow.
- **De homepage heeft daarvoor `revalidate = 86400`.** Op de mockbuild was
  hij volledig statisch (geen enkele fetch), en dan blijft de datum staan op
  de dag van de bouw. Live houdt de cache van de leverancier hem al korter,
  dus dit is een bovengrens die geen verzoek extra kost.
- **Het warmrondje raakt hem na elke deploy aan** (`lib/catalog/warm.ts`),
  samen met de bandenrij van de homepage. Zonder dat wacht de eerste bezoeker
  19 seconden. De vier oude homepagerijen zijn daar tegelijk uit gehaald:
  die bestaan niet meer.

Op mockdata nagekeken: titel, canonical, hreflang, `<h1>`, de sitemap, de
link vanaf de homepage, de voorgekozen seizoensknop, en dat `?seizoen=zomer`
en maat+winter onveranderd zijn. Dat er echte winterbanden in het raster
komen kan alleen live: de mockbanden dragen geen seizoen, dus daar staat de
lege staat.

---

## 37. Over CaroParts en gidsen per zoekvraag — VASTGESTELD 2026-11-23

De eigenaar vroeg om vergelijkingspagina's tegen Autodoc en Winparts. Het
advies was: **nog niet**. Op beoordelingen verliezen we die vergelijking
(Winparts.be heeft er ruim 6.600 op Trustpilot), iDEAL staat bij Stripe nog
niet aan (#30), en de concurrentcijfers in `lib/shipping.ts` zijn van augustus.
Vergelijkende reclame moet objectief en controleerbaar zijn (art. 6:194a BW).
Komt het terug, dan pas na drie dingen: iDEAL live, een stuk of vijftig echte
beoordelingen, en Search Console die vertoningen toont op zoektermen met een
concurrentnaam erin.

Wat er in plaats daarvan staat, met akkoord van de eigenaar:

- **`/nl/over-caroparts`** (`/en/about`): wie de winkel is en hoe hij werkt.
  Elke zin is terug te voeren op dit bestand — rechtstreekse levering door de
  groothandel (#4), prijs en voorraad van dezelfde groothandel (#22), zijn
  leverdatum (#27), passendheid via TecDoc (#6), beoordelingen alleen van echte
  bestellingen (#18). `AboutPage`-markering met de `Organization` erin.
- **`/nl/gids/<onderwerp>`** (`/en/guides/<topic>`), plus een overzicht op
  `/nl/gids`. Drie gidsen: bandenmaat aflezen, winterbanden, motorolie kiezen.
  Elke gids eindigt bij de plek in de winkel waar je het antwoord gebruikt: de
  maatkiezer, de winterpagina of de autokeuze. `Article`- en
  `BreadcrumbList`-markering, een eigen titel en canonical, in de sitemap. De
  uitklapper "hoe lees ik mijn maat" onder elke maatkiezer linkt ernaar.

Drie keuzes die erin zitten:

- **Geen naam van de eigenaar en geen adres** op de over-pagina (keuze van de
  eigenaar). Het adres is een woonadres en staat om die reden ook niet in de
  footer; de voorwaarden en de privacyverklaring tonen het wel. Auteur van de
  gidsen is daarom de winkel, niet een persoon.
- **Wat er níet in staat:** een land van herkomst (de groothandels zitten niet
  allemaal in Nederland en per artikel weten we het niet), en betaalmethodes
  bij naam (`lib/payment-methods.ts` is een voornemen, geen meting).
- **De gidsen geven alleen wat op de band, de fles of in het instructieboekje
  staat**, plus een paar regels met bron (1,6 mm profiel, de Duitse
  winterbandenregel met het alpinesymbool sinds 1 oktober 2024, het advies
  van de ANWB voor 3 en 4 mm). Geen advies dat een monteur hoort te geven.

**De slug verschilt per taal**, net als bij de families (`lib/guides.ts`).
Daarvoor moest de taalknop mee: die hield de Nederlandse slug vast en stuurde
`/nl/gids/winterbanden` naar `/en/guides/winterbanden`, een 404. GEZIEN in de
browser en rechtgezet in `locale-switcher.tsx`.

**De gidsen staan ook waar de vraag opkomt** (verzoek van de eigenaar):

| Waar | Welke gids |
|---|---|
| Productpagina van een band | Bandenmaat aflezen |
| Productpagina van een winterband | daarnaast Winterbanden |
| Productpagina van motorolie | Motorolie kiezen |
| Elke bandenmaatkiezer, onder "Waar vind ik mijn bandenmaat?" | Bandenmaat aflezen |
| `/banden?seizoen=winter` | Winterbanden |

Bij de rest staat er niets: een gids die niet over het artikel gaat is
reclame. Motorolie wordt herkend aan het TecDoc-soortnummer 3224, dat nu als
`kinds` op `Part` staat — dat nummer is stabiel en zit ook op een
zoekresultaat, anders dan de categorie (#7, #17). De regel staat in
`guidesForPart()` in `lib/guides.ts`. Op mockdata is alleen de bandenlink na
te kijken: de mockartikelen dragen geen seizoen en geen soortnummer.

Een gids toevoegen is één regel in `GUIDES` plus de tekst onder
`guides.<key>` in beide talen. De alinea's staan als lijst in messages/, zodat
elke gids zijn eigen lengte heeft.

Op een mockbuild nagekeken: status 200 voor alle pagina's in beide talen, 404
voor een onbekende gids en voor een Nederlandse slug onder `/en/`, titel,
canonical, hreflang en markering, de sitemap, en op 375px geen horizontale
overloop (een brede tabel scrolt binnen zijn eigen kader). Geen verzoek bij de
leverancier, geen consolefout.

---

## 15. Mailadressen bewaren en marketingmail — GEPARKEERD 2026-09-14

**De eigenaar parkeert dit**; misschien komt er later een apart mailadres voor.
De analyse hieronder blijft staan voor als het weer opgepakt wordt.

Wat parkeren concreet betekent, en dat is geen formaliteit:

- **We gaan nu géén mailadressen apart bewaren voor marketing.** Ze staan al bij
  de bestelling, want daar zijn ze voor nodig. Een aparte lijst aanleggen voor
  een doel dat je nog niet hebt, mag niet onder de AVG — je verzamelt voor een
  doel, niet voor de zekerheid.
- **De bezwaarmelding in de checkout komt er nu ook niet.** Die hoort bij het
  moment dat je adressen voor marketing gaat verzamelen (zie hieronder), en
  eerder iets aankondigen wat je niet doet is verwarrend.
- **Beslist voor later: bewaartermijn twee jaar** na de laatste bestelling.

Wanneer dit terugkomt, is de eerste stap dus niet de knop maar de melding in de
checkout — zonder die melding is de rest niet toegestaan.

De wens was: de mailadressen van klanten bewaren en er met één klik een
aanbiedingenmail naartoe sturen. Dat kan, maar niet zoals het nu zou gaan.

### Toestemming is niet vrijblijvend

De Telecommunicatiewet (art. 11.7) staat toe dat je **eigen klanten** mailt over
**eigen, soortgelijke producten** zonder dat ze daar vooraf ja op zeggen — de
klantrelatie-uitzondering. Twee voorwaarden zitten eraan vast:

1. Je moet de mogelijkheid om bezwaar te maken aanbieden **op het moment dat je
   het adres krijgt**, dus in de checkout. Dat staat er nu niet. Zonder die
   melding geldt de uitzondering niet.
2. In **elke** mail moet een werkende afmeldlink staan, gratis en zonder
   inloggen.

Wie niets besteld heeft — bijvoorbeeld iemand die zich op de site inschrijft —
valt niet onder die uitzondering en moet actief toestemming geven.

Omdat er een nieuw doel bij komt voor gegevens die we al hebben, moet de
privacyverklaring mee: waarvoor, op welke grondslag, hoe lang bewaard, en hoe je
je uitschrijft. Bewaar per adres **hoe en wanneer** het binnenkwam en of iemand
zich heeft uitgeschreven — zonder die vastlegging kun je bij een klacht niet
laten zien dat je het goed deed.

### De aanbiedingsmail mag niet over dezelfde mailbox

Dit is de zwaarste van de twee, en het is een technisch risico, geen juridisch:

**De orderbevestiging en de reclamemail delen nu dezelfde afzender**
(`info@caroparts.nl` via de Hostinger-mailbox, `src/lib/mail.ts`). Reputatie bij
Gmail en Outlook hangt aan het domein. Eén campagne met te veel spamklachten — en
reclame krijgt altijd klachten — sleurt daarmee ook de **orderbevestigingen** de
spamfolder in. Dan betaalt een klant en hoort hij niets meer.

Gmail en Yahoo stellen sinds 2024 eisen aan afzenders van grote hoeveelheden
mail: SPF, DKIM én DMARC, uitschrijven in één klik (`List-Unsubscribe-Post`) en
een klachtpercentage onder 0,3%. Onder hun volumegrens zijn dat geen harde
eisen, maar de filters kijken naar dezelfde signalen.

**Voorstel**: marketing via een aparte verzenddienst op een **apart subdomein**
(bijvoorbeeld `nieuws.caroparts.nl`), zodat een misgelopen campagne de
transactionele mail niet meeneemt. Welke dienst dat wordt is een aparte keuze;
wat telt is de scheiding.

### "Eén klik" is precies het gevaar

Een knop die direct naar alle klanten verstuurt, is onomkeerbaar. Een typefout,
een verkeerd artikel of een verkeerde prijs staat dan bij iedereen in de inbox,
en een rectificatie is een tweede mail — met opnieuw klachten. Wat het wel kan
zijn: een concept opstellen, naar jezelf testen, en dan pas versturen met het
aantal ontvangers in beeld en een bevestiging erop. Dat zijn drie klikken in
plaats van één, en dat is de bedoeling.

### Open vragen voor als dit terugkomt

- Wat gaat er in die mail? Artikelen die in de aanbieding staan (#14) volgen
  automatisch uit de kortingsregels — of stelt de eigenaar de lijst zelf samen?
- Komt er ook een inschrijfmogelijkheid voor bezoekers die nog niet besteld
  hebben? Dan is expliciete toestemming en een bevestigingsmail nodig.

De bewaartermijn is al beslist: twee jaar na de laatste bestelling.

---

## Vastgesteld

| Datum | Beslissing | Reden |
|---|---|---|
| 2026-08-06 | Tyre24/ALZURA als catalogus- en inkoop-API | Swagger-docs beschikbaar, TecDoc-data inbegrepen, dropship via API mogelijk |
| 2026-08-06 | Velgen komen in het assortiment | Tyre24 Alloys-API dekt matching (carID-flow) én 3D-beelden; zelfde leverancier en token. Eigen fase, na fase 3 |
| — | Next.js + TypeScript + Tailwind | Grootste community, snelste iteratie met een agent, sterke SEO-ondersteuning |
| — | PostgreSQL + Prisma | Type-safe, migraties, past bij bestaande SQL-kennis |
| 2026-09-05 | Geen gereedschap en geen gebruikte onderdelen meer | Winkelkeuze; alleen nieuw assortiment houdt garantie- en herroepingsteksten eenduidig. Beide areas waren alleen op DE gevuld |
| 2026-08-20 | Eenmanszaak Car Parts A-Z, KvK 93396252 | Inschrijving rond; deblokkeert de factuurgegevens, niet de betaalkoppeling |
| — | Mollie boven Stripe | iDEAL is ~60% van NL online betalingen; Mollie is hier de standaard |
| — | Prijzen in eurocenten (integer) | Voorkomt afrondingsfouten |
| 2026-09-10 | Betalen via Mollie, inkoop met de hand | Beheerder ziet elke bestelling langs zolang annuleren maar tien minuten kan (#4) |
| 2026-09-10 | Orders als JSON-bestand, geen database | Genoeg voor terugvinden en niet dubbel mailen; kan bij Hostinger omdat de schijf blijft bestaan (#10) |
| 2026-09-10 | Hosting bij Hostinger | Staat er al, mailbox draait er ook; levert een blijvende schijf voor de orderopslag |
| 2026-09-12 | Adres invullen via gratis-postcodedata.nl | Geen sleutel en geen contract nodig, CC0-data van het Kadaster; scheelt de klant twee velden (#11) |
| 2026-09-14 | Beheerpaneel met eigen inlogpagina | De winkel had nog geen enkele inlog; een browserpopup kent geen uitloggen en geen huisstijl (#12) |
| 2026-09-14 | Er komt een database | Factuurnummers, een codeteller en een uitschrijving kunnen niet veilig in losse bestanden (#13) |
| 2026-09-14 | Facturatie wordt factuur én omzetoverzicht | Twee verschillende vragen: één voor de klant, één voor de boekhouding (#12) |
| 2026-09-14 | Korting alleen als percentage, met prijsgeschiedenis | "Van/voor" mag alleen met de laagste prijs van 30 dagen erbij (#14) |
| 2026-09-14 | Te diepe korting wordt geweigerd, niet afgekapt | Anders staat er 40% in het paneel terwijl de klant 18% ziet (#14) |
| 2026-09-14 | Marketingmail geparkeerd | Eigenaar pakt het later op, mogelijk met een apart mailadres (#15) |
| 2026-09-16 | MySQL bij Hostinger, geen Supabase | Supabase aanmaken lukte niet; MySQL zit bij het pakket, kan transacties en zet geen klantgegevens bij een derde (#13) |
| 2026-09-16 | Aanbiedingen in de hero-banner, vanzelf doorschuivend | Die plek stond al als plaatshouder in de code; met echte kortingen vervalt de reden om hem leeg te laten (#14) |
| 2026-09-17 | Motorolie krijgt filters op inhoud, merk en viscositeit | De twee bezwaren tegen eigenschapsfilters gelden daar niet: dekking is 99–100% en het is geen jargon maar wat er op de fles staat (#7) |
| 2026-09-17 | Productgroepen zijn links, geen uitklapmenu's | De categorieën staan al op de familiepagina; het menu voegde een klik toe en kostte vier API-lijsten per paginaweergave (#7) |
| 2026-09-17 | Accu's in de rij "meest gezocht", met eigen tekeningen | Groep 653 staat in elke gemeten boom; de leverancier levert geen beeld bij eindgroepen, dus lijntekeningen in plaats van foto's (#9) |
| 2026-09-17 | Privacyverklaring uitgebreid, geen cookiebanner | De AVG vraagt om wat er op onze server staat; de banner gaat alleen over het apparaat van de bezoeker (#16) |
| 2026-09-19 | Eigen prijs: opslag op de inkoopprijs, per groep | De eigenaar bepaalt zijn marge zelf; de adviesprijs blijft staan waar hij niets invult (#17) |
| 2026-09-19 | Prijs bij onderdelen hangt aan het soortnummer, niet aan de categorie | De categorie ontbreekt bij een zoekresultaat, en dan zou het afrekenen een ander bedrag uitrekenen dan de klant zag (#17) |
| 2026-09-28 | Retour aanmelden op ordernummer + mailadres, terugbetalen via Mollie | Een ordernummer alleen is te raden; een terugbetaling op de oorspronkelijke betaling scheelt het uitvragen van een IBAN (#20) |
| 2026-09-29 | Productie bouwt met webpack (`next build --webpack`) | Turbopack start voor de Tailwind-loader een apart node-proces, en dat mag niet op de bouwmachine van Hostinger (#21) |
| 2026-10-01 | `pnpm audit` hoort bij af, en diepe kwetsbaarheden gaan met een override | De scan van Hostinger meldde zeventien stuks, drie kritiek; de helft zat vier tot acht lagen diep en is niet met een opwaardering te bereiken (#23) |
| 2026-10-11 | Catalogus warmen na een deploy, en de drie tellers samen in één verzoek | GEMETEN: een verlopen cache-ingang serveert in 0,09 s, dus alleen een categorie die nog nooit is opgehaald kost zeven seconden — één rondje van 23 aanroepen volstaat, geen warmhoudronde (#32) |
| 2026-10-14 | Een informatiestrook over opslag in de winkel, géén toestemmingsbanner | De eigenaar vroeg om een cookiebanner. Toestemming vragen kan hier niet eerlijk: wat de bezoeker zou weigeren is zijn eigen winkelwagen. De strook vertelt het dus, vraagt niets en blokkeert niets (#16) |
| 2026-10-14 | Track & trace naar de klant vanuit `/beheer/verzending` | De eigenaar wilde de code zelf kunnen versturen. De kolom stond sinds `0001` ongebruikt in de tabel en was op een code gezet, niet op een link: 64 tekens kapt een PostNL-link stil af. Eerst de mail naar buiten, dan pas aftekenen dat hij eruit is (#33) |
| 2026-10-13 | De vier iStock-previews op de homepage vervangen door CC0-beeld | Het laatste openstaande punt van #9 en het enige dat geld kon kosten. De eerdere conclusie "vrije stock dekt dit niet" gold voor spécifieke onderdelen, niet voor generieke onderwerpen als banden en velgen — daar zijn honderden CC0-treffers (#9) |
| 2026-10-12 | Filters ook op de familiepagina, en een filterklik scrolt niet meer naar boven | De klant zag bij banden pas filters nadat hij Auto/SUV had aangeklikt, en elke filterklik zette hem terug bovenaan de pagina. Het rijtje op die pagina kwam altijd al uit één categorie, dus de filters horen er (#28) |
| 2026-10-12 | Foto's in het rooster "Categorieën voor jouw auto" | De eigenaar vroeg erom; 29 van de 35 hoofdgroepen hebben er een, tien lenen een foto die er al stond en zes houden de lijntekening. De koppeling gaat op naam, want een groepnummer van de leverancier verschuift (#9, #7) |
| 2026-10-11 | Foto's in plaats van lijntekeningen bij "meest gezocht" | De eigenaar vroeg erom, en de reden om het niet te doen (elf licenties) vervalt: het zijn de productfoto's van de groothandel die we al op elke productkaart tonen. Vrije stock heeft deze categorieën niet — GEMETEN (#9) |
| 2026-10-09 | De extra werkdag op de leverdatum is eraf | Winkelkeuze van de eigenaar: de datum van de groothandel gaat onveranderd naar de klant. Scherpere belofte, kleinere marge als hij laat op de dag inkoopt (#27) |
| 2026-10-09 | Categorieboom en merkenlijst per verzoek memoïseren met `cache()` | GEMETEN: de helft van de leverancier-calls op een categoriepagina was dubbel werk tussen `generateMetadata`, de pagina en het kruimelpad; op een koude cache zijn dat echte verzoeken tegen een limiet van honderd per minuut (#32) |
| 2026-10-09 | Facturen zoeken op naam, mail of bedrag; jaar- en maandsplitsing op beide schermen | De beheerder zocht een factuur bij een klantvraag en kon alleen scrollen. De filters staan in de URL, en jaren én maanden komen uit één query in plaats van twee (#31) |
| 2026-10-09 | Mollie volledig uit de code, Stripe is de enige betaaldienst | Definitief afgewezen is definitief; het logo stond ook nog in de footer en de naam in de privacyverklaring. Oude bestellingen (`tr_…`) zijn daarmee niet meer vanuit het paneel terug te betalen (#30) |
| 2026-10-09 | Betaaldienst achter een naad (`lib/payments/`), Stripe erachter | Mollie wees de aanvraag definitief af; de koppeling zat met acht aanroepen in vier bestanden vast, en een volgende wissel mag niet opnieuw een dag kosten (#30) |
| 2026-10-08 | Een melding zodra er niet betaald kan worden, in het paneel én op het afrekenscherm | Elke betaalmethode stond twee weken op `pending-boarding` na de naamswijziging bij de KvK, en de winkel toonde gewoon een betaalknop; de klant merkte het pas na het invullen van zijn adres (#29) |
| 2026-10-08 | De winkel heet CaroParts, ook op de factuur | De eigenaar koos de naam en liet hem bij de KvK inschrijven; hij staat nu op één plek in de code (`COMPANY.name`) in plaats van in elf paginatitels. Het beeldmerk blijft CarO (#3) |
| 2026-10-08 | Merkfilter bij een zoekopdracht op bandenmaat, geteld over de treffers | De filters van de leverancier horen bij een categorie en vervallen bij een maatzoekopdracht; zonder merkfilter was 200 banden eindeloos scrollen, en de eigen telling geeft bovendien echte aantallen (#28) |
| 2026-10-03 | Verwachte leverdatum op de productpagina en in de winkelwagen | De groothandel bezorgt rechtstreeks bij de klant, dus zijn datum is de datum van de klant; er komt één werkdag bij voor het inkopen. De postcode doet niets, het aantal alles (#27) |
| 2026-10-03 | Een geweigerde sleutel bij de leverancier is een melding in het paneel | De adapter maakt van een fout een lege lijst; daardoor zag een verlopen token er precies zo uit als een categorie zonder aanbod, en verdween de grootste productgroep stil uit de winkel (#26) |
| 2026-10-02 | Migraties via `pnpm db:migrate`, met de boekhouding in de database | Negen migraties met de hand gaf een productiedatabase die vóór de code liep zonder dat iemand kon zien wat erin zat (#25) |
| 2026-10-02 | Eigen bezoekcijfers in het dashboard, geen analysedienst | Een script van een derde maakt een toestemmingsbanner verplicht en meet dan nog maar de helft van de bezoekers; vijf eigen tellers beantwoorden de vraag wáár het afrekenen stukloopt (#24) |
| 2026-10-01 | Voorraad én prijs komen van dezelfde groothandel, en het aantal is erop begrensd | `item.stock` klopt bij de helft van de artikelen niet met de groothandels eronder; vier banden kopen waar er één ligt kostte gemiddeld € 60,36 per set (#22) |
| 2026-10-01 | Een actie op onderdelen wordt een aankondiging in de carrousel | Die catalogus is niet als lijst op te vragen zonder gekozen auto, dus zonder dia stond de grootste productgroep van de winkel nergens aangekondigd (#14) |
| 2026-11-23 | Genummerde categoriepagina's, bandenmaatpagina's en een 301 van www | Google zag twintig producten per categorie en geen enkele bandenmaat, en www was een tweede kopie van de winkel (#35) |
| 2026-11-23 | Homepage herschikt naar Autodoc/Winparts, en de productrijen worden aanbiedingen en banden in 205/55 R16 | Onderdelen op het oog ontbraken; de oude rijen toonden wat de leverancier toevallig vooraan had, en op 375px was de pagina 9.300px lang. De kentekenknop stond grijs bij elk eerste bezoek (#36) |
| 2026-11-23 | Over CaroParts en drie gidsen in plaats van vergelijkingspagina's | Een vergelijking met Autodoc of Winparts verliezen we nu op beoordelingen, en iDEAL staat nog niet aan; uitleg per zoekvraag en een eerlijke over-pagina werken zonder een concurrent te noemen (#37) |
| 2026-11-01 | De browser krijgt alleen de teksten die hij rendert | GEMETEN: 27% van de HTML was de hele berichtenboom, de maileksten incluis; negentien van de achtendertig namespaces zijn genoeg, en `pnpm messages:check` houdt die lijst eerlijk (#34) |
| 2026-11-30 | Stripe live: iDEAL, creditcard, Apple Pay en Google Pay | De verificatie is rond en `charges_enabled` staat aan; de FAQ en de documentatie zeiden nog "bij de start van de shop" (#43) |
| 2026-11-30 | "Meestal binnen 2 tot 3 werkdagen bezorgd" | Opgegeven door de eigenaar; een indicatie naast de datum per artikel, die leidend blijft (#42) |
| 2026-11-30 | Kentekenzoeker en kiezers: uitweg bij een fout, lokale keuring, halve bandenmaat geweigerd, focusring in inkt | Een fout zei "kies hieronder" zonder knop, een trage lookup bood geen uitweg, en de oranje focusring haalde geen 3:1 (#41) |
| 2026-11-30 | "Zo werkt het" en "Onderhoud en APK" op de homepage, fabrikanten pas vanaf lg | Nergens stond hoe "past op jouw auto" werkt, en zes onderdeelgroepen stonden niet op de homepage. Modelreeksen en een tweede FAQPage afgeraden (#40) |
| 2026-11-30 | Kopfont Barlow Condensed, en de homepage opnieuw vormgegeven | Op verzoek van de eigenaar: een eigen letterbeeld in plaats van Inter op alles. Geen kleur erbij, geen kaarten erbij; ritme uit maatlijnen en één surfaceband (#39) |
| 2026-09-19 | Beoordelingen verschijnen meteen, verbergen alleen met reden | Selectief publiceren is een oneerlijke handelspraktijk; antwoorden werkt beter dan weghalen (#18) |

---

## 38. Een onderdeeltegel wijst een groep aan, geen zoekterm — VASTGESTELD 2026-11-24

De eigenaar klikte op de homepage op **Remschijf** en kwam uit bij schroeven.
Hij meldde er meteen bij dat de labels Nederlands bleven op de Engelse site.

### Wat er aan de hand was

De acht tegels (en hetzelfde rijtje in de voettekst) linkten naar
`/nl/zoeken?q=<naam>`. De zoekfunctie van de leverancier zoekt over meerdere
velden tegelijk, dus "Remschijf" matcht net zo goed op "Schroef, remschijf".
GEMETEN 2026-11-24 over de eerste twaalf treffers per tegel:

| Tegel | Raak | Wat er in plaats daarvan stond |
|---|---|---|
| Remblokken | 12/12 | — |
| Bougie | 11/12 | — |
| Luchtfilter | 3/12 | houder, afdichting, aanzuigslang |
| Accu | 3/12 | accuvet, accupoolklem, batterijkast |
| Oliefilter | 2/12 | afdichtring, pakking oliefilterhuis |
| Remschijf | **0/12** | schroef, schroevenset, dekplaat |
| Distributieriem | **0/12** | afscherming, spanrol, geleiderol |
| Schokdemper | **0/12** | beschermkap, ophanging |

Het was dus niet één knop maar zes van de acht. `rankByName()` in
`wearparts-provider.ts` haalt treffers naar voren waarvan de naam met de term
begint, maar die sortering kan niets doen als er in de opgehaalde acht geen
enkele remschijf zit.

### Dieper halen of bij de leverancier filteren kan geen van beide

GEMETEN, aantal artikelen van het juiste soortnummer per paginagrootte:

| Tegel | 30 | 60 | 120 | 240 |
|---|---|---|---|---|
| Remblokken (402) | 30 | 60 | 120 | 240 |
| Bougie (686) | 29 | 58 | 115 | 225 |
| Oliefilter (7) | 13 | 41 | 97 | 210 |
| Luchtfilter (8) | 16 | 41 | 95 | 214 |
| Remschijf (82) | 1 | 2 | 11 | 19 |
| **Schokdemper (854)** | **0** | **0** | **0** | **0** |
| **Distributieriem (1123)** | **0** | **0** | **0** | **0** |

Voor twee van de acht levert een zoekopdracht op naam dus **geen enkel**
artikel van het goede soort op, hoe diep je ook gaat. En zo'n antwoord is bij
`limit=240` ook nog eens megabytes groot (@docs/api/WEARPARTS.md).

Bij de leverancier afvangen kan evenmin. GEMETEN op alle elf soortnummers uit
`lib/admin/part-kinds.ts`:

| Poging | Uitkomst |
|---|---|
| `filter[genericArticleId]=82` | HTTP 400 — hij bestaat niet als filter |
| `search=…&filter[genericArticleId]=…` | HTTP 500 bij 8 van de 11 |
| `exact=1` | willekeurig HTTP 500, of juist méér ruis |
| `filter[category]=570` zonder `carId` | HTTP 400 |

De specificatie zegt het zelf, en dat was over het hoofd gezien:
`filter[genericArticleId]` is er *"to get attributes and vehicle attributes in
facets"* — het is geen filter maar een facettenschakelaar.

### Wat er nu staat

**De tegel wijst een eindgroep aan in de boom van de auto**, precies zoals de
rij "meest gezocht" op de onderdelenpagina dat al deed (#7, 2026-09-25). De
sleutels staan in `POPULAR_PART_GROUPS`; `footer-links.ts` typt zijn lijst op
`PartGroupKey`, dus een tikfout houdt de build tegen.

```
tegel → /nl/onderdelen?deel=remschijf
         ├─ auto bekend → 308 naar /nl/onderdelen/remschijf-570?auto=…
         └─ geen auto   → "Remschijf — kies eerst je auto", knop naar /mijn-auto
```

De auto komt uit localStorage; `SelectedCarInUrl` zet hem in de URL en draagt
`deel=` daarbij mee — zonder dat raakte de klant zijn keuze kwijt op precies
het moment dat de auto bekend werd. Het kost **geen verzoek extra**: de
categorieboom staat een dag in de cache en die pagina haalt hem toch al op.

GEMETEN na de wijziging op carId 128136 (Citroën C3 Aircross): alle acht
tegels komen uit op hun eigen groep met echte artikelen — ook schokdemper
(20 artikelen) en distributieriem (1, een **ketting**, want deze motor heeft
geen riem). Dat laatste is meteen het bewijs dat de boom de waarheid vertelt
en een zoekopdracht niet.

**Staat de groep niet in de boom van die auto, dan zegt de pagina dat.** Op de
McLaren 720S (140906) heeft de leverancier alleen oliefilter, motorolie,
rem- en koelvloeistof als eindgroep; daar staat nu *"Remschijf is voor deze
auto niet apart te tonen"* met het categorierooster eronder, in plaats van
een doorverwijzing naar niets.

### En daarmee mogen de labels vertaald worden

Hier stond in `footer-links.ts`: *"de labels blijven in beide talen
Nederlands, want het label ís de zoekterm en de catalogus spreekt geen
Engels."* Dat klopte zolang het een zoekterm was. Nu is de sleutel het label
niet meer, dus de tegels en het voettekstrijtje lezen **Brake disc, Brake
pads, Oil filter…** op de Engelse site (`partNames` in `messages/`).

**Bij de merken blijft het wél zo**: `CAR_MAKES` en `PART_BRANDS` zijn nog
steeds zoektermen, en een merknaam vertaal je sowieso niet.

### Nagelopen 2026-11-24: de landingspagina erkende de keuze te laat

Een ontwerpbeoordeling over dit werk leverde drie punten op die alle drie zijn
uitgevoerd.

**De klant kwam onder de vouw uit.** Op `/nl/onderdelen?deel=schokdemper` was
de leesvolgorde: eyebrow, kop "Onderdelen", generieke intro, zoekveld met knop
en drie regels helptekst, en pas als zesde blok "Schokdemper — kies eerst je
auto". Op 375px stond dat laatste half achter de tabbalk. En het blok
erbovenop was het zoekveld — precies de weg die hierboven als onbetrouwbaar
gemeten staat.

Het keuzeblok staat nu vóór het formulier, en **de pagina neemt de kop van het
onderdeel over**: "Schokdemper voor jouw auto", net zoals een bandenmaat
"205/55 R16 banden kopen" geeft (#35). De intro legt uit waarom er een auto
nodig is; de kaart eromheen verviel daarmee tot één knop, en een kaart om één
knop heen is een leeg vlak — dus staat er de knop zelf. Zonder `deel=` blijft
de kaart staan, met een oranje bovenrand omdat het de hoofdhandeling is.

**De labels braken middenin een woord.** GEMETEN op 375px: het labelvak van
een tegel is 70px en "Distributieriem" 86px, dus er stond "Distributieri /
em", "Remblokke / n" en "Schokdemp / er". Dat is `[overflow-wrap:anywhere]`
die toeslaat vóórdat `hyphens-auto` aan bod komt — en die laatste vraagt een
woordenlijst die niet elke browser heeft.

Het afbreekpunt staat nu **in de vertaling zelf**, als een zacht
afbreekstreepje (`­`) in `partNames`: `Distributie­riem`. Dat werkt
overal, is onzichtbaar waar het past, wordt door schermlezers genegeerd en
levert een echt koppelteken op bij de breuk. Deze fout stond er al vóór deze
wijziging.

**Acht kolommen op `xl` in plaats van vier.** GEMETEN op 1280px: een tegel was
292px breed om een foto van 144px heen (`max-w-36`), dus ruim de helft lege
tegel, verdeeld over twee rijen. Nu is hij 138px met een foto van 105px en
past het blok op één rij. Het label gaat daar van `text-base` naar `text-sm`.
Mobiel verandert er niets: vier kolommen, 80px per tegel.

Meegenomen omdat het dezelfde inconsistentie was: de tegels dragen nu dezelfde
omlijning als de rij "meest gezocht" (`border-caro-orange/40`, hover naar
`bg-surface`) — het zijn dezelfde onderdelen in dezelfde rol op twee schermen.
En de voettekstkolom heet geen "Veelgezocht" meer maar "Populaire onderdelen":
er wordt niet meer gezocht.

### Wat dit niet oplost

**Het zoekveld zelf.** Wie "remschijf" intypt krijgt nog steeds schroeven
boven de remschijven, want daar is geen soort bekend om op te mikken. Dat is
dezelfde ruis bij dezelfde bron; het vraagt een eigen afweging (meer ophalen
en zelf rangschikken kost megabytes per zoekopdracht) en is niet gevraagd.

---

## 44. Een actie op een productgroep meet die hele productgroep — VASTGESTELD 2026-11-30

**Dit hoofdstuk stond tot 2026-12-04 als #39 genummerd, en dat nummer was al
bezet** (door "Kopfont en een nieuwe vorm voor de homepage", hieronder). Een
verwijzing naar #39 wees dus naar twee verschillende dingen. Hernummerd naar
44; alleen `CLAUDE.md` verwees ernaar en dat is meegegaan.

De eigenaar zette een geplande actie van 10% op banden klaar om de
doorgestreepte van-prijs aan de praat te krijgen, en vroeg daarna of de meting
ook voor de andere producten en categorieën kon lopen.

**Dat was geen wens maar een gat.** `partsForRule` riep `getParts` aan zónder
categorie, en die valt dan terug op de eerste categorie mét aanbod
(`tyre24-provider.ts`). GEMETEN 2026-11-30 over de toegestane categorieën:

| Familie | Categorieën | Artikelen | Verzoeken van 500 |
|---|---|---|---|
| Banden | 6 | **30.166** | 61 |
| Velgen | 1 | 842 | 2 |
| Toebehoren | 10 | **32.244** | 65 |

Een actie op "de hele productgroep banden" mat dus 1.573 van de 30.166
artikelen — **vijf procent**. De klant zag de korting op alle banden en de
doorgestreepte van-prijs op alleen Auto / SUV. Dat is precies de halve
prijsaanduiding waar het Besluit prijsaanduiding producten over gaat: je kondigt
een verlaging aan en onderbouwt hem voor een twintigste van je aanbod.

Alle categorieën van de familie gaan er nu langs.

### Drie dingen die daarbij moesten

**Vier tegelijk in plaats van een voor een.** GEMETEN op drie
bandencategorieën met `limit=500`: na elkaar 33,5 s, met z'n drieën tegelijk
15,5 s, en de losse antwoordtijden bleven gelijk (15,1 / 8,9 / 9,5 tegen
15,5 / 8,8 / 10,6). De Products-API heeft geen moeite met gelijktijdigheid —
anders dan de Wearparts-API, die op twee gelijktijdige `limit=300`-vragen een
HTTP 500 geeft (@docs/api/WEARPARTS.md). Vier tegelijk is zo'n 24 verzoeken per
minuut, ruim binnen de honderd die de leverancier toestaat voor de héle winkel.

**`MAX_PAGES` van 10 naar 25.** Er stond bij dat 5.000 artikelen "ruim boven de
grootste categorie" lag. Dat klopte niet: Transporter telt er 11.485 en
"Rad & Reifenzubehör" 7.365, dus daar viel meer dan de helft stil buiten de
meting — en een artikel zonder geschiedenis krijgt nooit een van-prijs terwijl
de korting er wel op zit. Dit is hetzelfde soort stille fout als de
groep-ids van #7: niets gaat stuk, er klopt alleen iets niet.

**Een noodrem van 100.000 artikelen per ronde.** Geen streefgetal — alle drie
de families samen zijn er 63.252, dus er is ruimte. Hij staat er voor het geval
de leverancier een categorie opeens vertienvoudigt; dan mag de nachtelijke taak
niet tot de ochtend doorpompen.

### Wat het kost, eerlijk

De opslagraming in #14 ging uit van ~20 MB. Die klopt niet meer. Een rij is
ruim honderd bytes en gaat na veertig dagen weg, dus één lopende bandenactie is
30.166 × 40 ≈ 1,2 miljoen rijen, zo'n 120 MB; alle drie de families tegelijk
zou 2,5 miljoen rijen zijn. Dat is de prijs van een van-prijs die op élk artikel
van de actie klopt in plaats van op het eerste rijtje, en die afweging is
eenvoudig: een van-prijs die je niet kunt onderbouwen mag je niet tonen.

De tijd gaat van ~100 s naar zo'n drie en een halve minuut per familie. De
`maxDuration` van het cron-adres staat daarom op 900 in plaats van 300 — al is
dat een Vercel-afspraak die `next start` bij de hostingpartij niet afdwingt.

### De eerste volledige ronde legde nog twee dingen bloot — 2026-11-30

**De paginalus stopte te vroeg.** Er stond `if (batch.length < PAGE_SIZE) break`
met als uitleg "minder dan een volle pagina betekent: dit was de laatste". Dat
klopt voor de leverancier maar niet voor ons: `getParts` levert `Part[]` ná de
assortimentszeef en ná `sellableOffer`, dus een volle pagina van vijfhonderd
komt er als vierhonderd uit zodra er honderd afvallen — en dan stopte de lus
middenin de categorie.

GEMETEN op de eerste volledige ronde: **45 verzoeken, 20.684 artikelen**,
terwijl de zes bandencategorieën samen 30.166 artikelen in 63 pagina's tellen.
Een derde viel stil buiten de meting, zonder fout en zonder melding — hetzelfde
soort stille fout als het halve assortiment hierboven. Hij stopt nu pas op een
**lege** pagina. Dat kost één extra verzoek per categorie.

**En hij duurt lang: 631 seconden.** De pagina's bínnen een categorie gaan nog
een voor een, dus een ronde duurt zo lang als de dikste categorie plus de
golfindeling: met vier tegelijk vielen de zes categorieën in twee golven en
telden de twee dikste bij elkaar op. `CATEGORY_CONCURRENCY` staat daarom op zes
— dan passen ze in één golf en bepaalt alleen Transporter (23 pagina's) de duur.

**Wat daarbij blijft staan als risico:** `recordPrices` schrijft pas aan het
eind van de hele ronde, en de auditregel ook. Wordt een ronde onderweg
afgebroken, dan is er niets bewaard én niets te zien — precies waarom twee
pogingen eerst als "stil mislukt" oogden terwijl ze gewoon nog bezig waren.
Zolang een ronde binnen de minuten blijft is dat te dragen; wordt hij langer,
dan moet het wegschrijven per categorie.

### Wat hier niet onder valt

**Onderdelen blijven onmeetbaar in de breedte.** Die catalogus hangt aan een
`carId` en is niet als lijst op te vragen (#7, #14). Een actie op één artikel
kan wél. Alle vijftien regels die er tot vandaag waren stonden op onderdelen of
op een soort onderdeel, en de taakrun van 30 november 01:06 noteerde dan ook
`rules: 2, parts: 0, requests: 0` — hij draaide elke nacht trouw en deed niets.
`price_history` stond daardoor op nul rijen.

**En nooit de hele catalogus.** De regel uit #14 blijft staan: we meten
uitsluitend wat in een actie zit of er binnen 35 dagen in gaat. Geen actie, geen
meting.

---

## 39. Kopfont en een nieuwe vorm voor de homepage — VASTGESTELD 2026-11-30

De eigenaar vroeg om een homepage "zonder AI-slop": een karaktervol kopfont,
een duidelijk sectieritme, fabrikanten als ingang en een korte FAQ — en koos
bij vier vragen zelf: **nieuw kopfont, JSON-LD zoals het is, FAQ zonder
markering, volledig herontwerp.**

### Barlow Condensed voor h1 en h2

Dat wijkt af van BRAND.md zoals het stond (Inter 700 voor koppen), en daarom
staat het hier en is BRAND.md bijgewerkt. Barlow, omdat het getekend is naar
kentekenplaten en verkeersborden: het past bij een winkel die met een
kenteken begint, en een smalle letter houdt "Auto-onderdelen die op jouw auto
passen" op twee regels in een paneel van 30rem. Geladen via `next/font`, dus
zelf gehost — geen derde partij in de browser (@docs/PRIVACY.md).

**Het geldt voor de hele site**, via de basisregel op `h1, h2` in
`globals.css`. Ook de kleine paneelkoppen die een `<h2>` zijn krijgen het.
Eyebrows niet: de utility `eyebrow` zet Inter terug, zodat de kolomkoppen in de
voettekst blijven wat ze waren.

### Wat er op de homepage veranderde

| Was | Nu | Waarom |
|---|---|---|
| Kader om bandenmaten + merken | Drie kolommen zonder kader, met fabrikanten erbij | Een kaart om een lijst links is een leeg vlak. Fabrikanten staan bij Autodoc op de homepage; het zijn de acht gemeten merken uit de voettekst, als tekst — een merklogo vraagt toestemming |
| Eyebrow "Banden" boven "Banden zoeken op maat" | Weg | Een label dat de kop herhaalt is geen informatie |
| Drie gelijke vinkjes bij de voordelen | Bestelwagen, pijl terug, bon | Drie verschillende beloftes |
| Familietegels gecentreerd in 56rem | Volle breedte, eigen band in surface, naam in het kopfont | Lijnt uit met de rest; de band markeert het blok zonder kaart |
| Geen FAQ op de homepage | Vier vragen uit `faq.q` | Zie hieronder |

**De maatlijn** (`ruled` in `globals.css`) staat boven elke sectiekop: een fijne
liniaal met het nulpunt in oranje, zoals op een technische tekening. Het is het
enige nieuwe vormelement. Het opvallende ding op de pagina blijft de
kentekenplaat; alles eromheen is stil.

**Tokens:** `--step-h1`/`--step-h2` (typografische schaal), `rounded-control`,
`rounded-tile`, `rounded-panel` (afronding volgt de hiërarchie) en de utility
`snap` voor reacties op een handeling — alleen kleur en rand, nooit schaal.
`prefers-reduced-motion` zet de duur al op nul via de bestaande basisregel.

### Wat bewust níet veranderde

- **Geen `AutoPartsStore` en geen `SearchAction`.** Het eerste is een
  LocalBusiness en belooft een winkel om binnen te lopen, met een adres dat
  bewust niet op de site staat (#37). Het tweede gebruikt Google sinds 2024
  niet meer, en `/zoeken` staat op noindex.
- **De FAQ draagt geen `FAQPage`.** Die staat op /veelgestelde-vragen;
  dezelfde vragen op twee URL's markeren wordt ontraden, en FAQ-resultaten
  toont Google sinds 2023 alleen voor overheid en zorg. De teksten komen
  letterlijk uit `faq.q`, zodat er één antwoord blijft.
- **Geen nieuwe kleur.** Alleen het plaatgeel en -blauw, die er al waren.

### Nagekeken

Typecheck, lint, `messages:check` en een productiebuild op mockdata (geen
verzoek naar buiten). In de browser op 1536px, licht en donker, NL en EN: één
`<h1>`, de koppen in volgorde, geen consolefout, JSON-LD ongewijzigd en geen
`FAQPage` in de HTML.

**Niet gemeten: 375px.** Het Chrome-venster gaat niet smaller dan 1536px en de
extensie mag niet in een `srcdoc`-frame. Bekend gevolg op mobiel: de pagina
wordt langer door de fabrikanten (vier rijen van twee) en de FAQ (vier
dichtgeklapte vragen) — samen naar schatting 500px. Dat is het eerste om na te
kijken op een telefoon.

### Open

- **Het FAQ-antwoord over verzenden** noemt nog "de definitieve vervoerder
  maken we bekend bij de start van de shop", en dat staat nu ook op de
  homepage. De winkel draait sinds 2026-09-10; die zin is achterhaald en hoort
  in `faq.q.shipping` in beide talen bijgewerkt te worden. Niet zelf gedaan,
  want welke vervoerder het is weet alleen de eigenaar.

---

## 40. Twee secties erbij en een nieuwe volgorde — VASTGESTELD 2026-11-30

Gevraagd door de eigenaar: welke secties ontbreken, en hoe moet de volgorde.
Vijf kandidaten bekeken; twee gebouwd, de keuze is van hem.

| Kandidaat | Besluit | Waarom |
|---|---|---|
| Zo werkt bestellen op kenteken | **Gebouwd** (`how-it-works.tsx`) | Nergens stond hoe "past op jouw auto" werkt, terwijl dat de twijfel ís. Genummerd omdat het een volgorde is |
| Onderhoud en APK | **Gebouwd** (`maintenance-links.tsx`) | Een ingang per klus, en zes groepen die niet op de homepage stonden: brandstof-, interieurfilter, motorolie, rem- en koelvloeistof, wisserblad |
| OE- en passingsblok | Opgegaan in "Zo werkt het" | Twee trustblokken achter elkaar is herhaling |
| Modelreeksen (Golf, Clio …) | **Afgeraden** | De links gaan naar /mijn-auto, en die staat op noindex en zoekt op naam zonder passingscontrole. Ongemeten modellen botsen bovendien met #36 |
| FAQ mét `FAQPage` | **Afgeraden**, FAQ blijft zonder | Zie #39. De eigenaar vroeg "wat is beter"; het antwoord bleef: geen rich result voor een webshop sinds 2023, en de markering staat al op /veelgestelde-vragen |

### Drie dingen die in de teksten zitten met reden

- **Geen "gegarandeerd passend".** Dat klopt alleen voor onderdelen, via
  TecDoc op de uitvoering (#6). Stap 2 zegt erbij dat banden op maat gaan en
  velgen en toebehoren op merk en model.
- **"Geeft hij een leverdatum op, dan zie je die vóór je betaalt"** — niet
  "je ziet de leverdatum": zonder datum van de groothandel staat er niets (#27).
- **Geen belofte over wat een beurt precies inhoudt.** Dat verschilt per
  fabrikant; de intro verwijst naar het onderhoudsboekje. De APK-kolom noemt
  alleen het wettelijke minimum van 1,6 mm profiel.

### De volgorde

```
Hero                     surface   kenteken · bandenmaat · voordelen
Populaire onderdelen     wit       fototegels
Productgroepen           surface   band met beeld
Zo werkt het             wit       stappenstrook        NIEUW
Onderhoud en APK         surface   tekstkolommen        NIEUW
Maten · merken · fabr.   wit       linklijsten
Beoordelingen, rijen     wit       product
FAQ                      surface
Over CaroParts           wit       lopende tekst
```

Vlak en vorm wisselen allebei: nergens twee gelijke blokken naast elkaar.

**Fabrikanten staan pas vanaf `lg`.** Daar zijn ze de derde kolom; op een
telefoon waren het vier rijen extra onder twee andere linklijsten, en ze staan
in de voettekst. Dat houdt de twee nieuwe secties op mobiel ongeveer neutraal
in lengte. **375px is opnieuw niet gemeten** (zie #39); de pagina zelf is op
1536px nagekeken, licht en donker, NL en EN.

### Wat de links waard zijn

De onderdeellinks (`?deel=`) staan op disallow en zijn voor de klant (#38).
Voor Google telt hier de tekst. Wat wél naar een geïndexeerde pagina wijst:
de gids "Bandenmaat aflezen", /banden en /retour. Alle doelen gaven 200 op
een productiebuild.

---

## 41. Fouten, wachten en de uitweg in de zoekpanelen — VASTGESTELD 2026-11-30

Gevraagd door de eigenaar: keuzehulp tussen de drie routes, fout- en
laadtoestanden met een uitweg, mobiele ergonomie en toegankelijkheid. De
frictie zat vooral in wat er gebeurt als iets níet lukt.

| Was | Nu | Waar |
|---|---|---|
| "Kies je auto hieronder op merk en model" — alleen tekst | Een knop die naar de kiezer scrollt en het merkveld focust; valt de merkenlijst weg, dan de kiezer zelf | `vehicle-search.tsx` (`onFallback`), `vehicle-finder.tsx` |
| Trage lookup: alleen "Zoeken…" | Spinner op de plek van het vergrootglas (staat stil bij reduced motion), na 6 s een melding mét dezelfde uitweg | `vehicle-search.tsx` (`SLOW_MS`) |
| `AB12` ging naar de server om te horen dat het geen kenteken is | Dezelfde regel (`isValidPlate`) eerst in de browser; de melding verdwijnt zodra je typt; rode ring naast de tekst | `vehicle-search.tsx`, `lib/vehicle/plate.ts` |
| "Zoek auto" grijs en `disabled`, zonder uitleg | `aria-disabled`; bij een klik zegt hij welke stap ontbreekt | `vehicle-picker.tsx` |
| Alleen een breedte kiezen gaf een halve zoekopdracht | Half ingevuld wordt geweigerd, met de ontbrekende velden bij naam en de focus op de eerste. **Helemaal leeg mag wél**: dat is het overzicht, of met een seizoen de seizoenspagina (#36) | `tyre-size-form.tsx` |
| Geen zin over wánneer je merk/model kiest, of waarom banden niet op kenteken gaan | Eén zin onder elke route | `vehicle.pickerHint`, `homeInfo.tyreIntro` |

**Bij een verkeerd getypt kenteken staat er géén uitwegknop.** Dan is
overtypen de oplossing; de andere route aanbieden zou de klant van de snelste
weg afhalen.

### Toegankelijkheid

- **De focusring van de plaat en de seizoensknoppen is inkt, niet oranje.**
  Oranje haalt op wit 2,87:1 en een focusindicator moet 3:1 halen. Zelfde
  kleur als de globale `:focus-visible`.
- **De placeholder op de plaat** ging van 45% naar 60% inkt: van ~3:1 naar
  ~4,8:1 op het geel.
- Meldingen staan in een `role="status"` en hangen via `aria-describedby` aan
  het veld of de knop waar ze over gaan. Een fout is nooit alleen kleur.
- `scrollIntoView` naar de kiezer is alleen "smooth" zonder
  `prefers-reduced-motion`.

### Mobiel

Plaat 64px, knoppen 48–56px, keuzelijsten 48px en seizoensknoppen 44px
stonden al goed. De linklijsten bij Onderhoud en APK kregen een ruimer
tikvlak. 375px is opnieuw niet in de browser gemeten (#39).

### Nagekeken

Productiebuild op mockdata, zonder één verzoek naar buiten. In de browser:
`AB12` geeft meteen de melding zonder serververzoek, typen haalt hem weg,
`AB123C` zonder sleutel geeft "tijdelijk niet beschikbaar" mét uitwegknop, de
knop zet de focus in de kiezer, "Zoek auto" zegt "Kies eerst het merk.", en
alleen breedte 205 geeft "Kies ook hoogte en diameter." met de focus op
Hoogte. NL en EN, geen consolefout.

---

## 42. De gebruikelijke levertijd: meestal 2 tot 3 werkdagen — VASTGESTELD 2026-11-30

De eigenaar: *"bezorgen is binnen 2 tot 3 dagen."* Dat stond nergens; de FAQ
zei nog *"wij streven naar levering binnen dertig dagen"*, en die zin stond
sinds #39 ook op de homepage.

**Gekozen formulering: "meestal binnen 2 tot 3 werkdagen"**, keuze van de
eigenaar uit drie. Twee redenen voor "meestal" en "werkdagen":

- **De metingen halen het bovenste getal niet altijd.** In #27 lag de datum
  van de groothandel 3 à 4 werkdagen na het bestellen. Een harde toezegging
  geeft de klant bij overschrijding het recht om kosteloos te annuleren.
- **De datum per artikel blijft leidend** (#27). Waar de groothandel er een
  opgeeft staat alleen die; de 2 tot 3 werkdagen verschijnen in het koopblok
  pas als er géén datum is. Twee levertijden naast elkaar laten de klant
  kiezen welke klopt.

Het getal staat op één plek: `TYPICAL_DELIVERY_WORKDAYS` in
`lib/shipping.ts`. De teksten krijgen `{min}` en `{max}`.

| Waar | Wat |
|---|---|
| Homepage, strook onder de hero | Vierde voordeel, vooraan; de strook is nu 2×2 op tablet en 4 op desktop |
| Homepage, stap 3 van "Zo werkt het" | In de zin over de groothandel |
| FAQ-antwoord "Wat kost verzenden?" | Vervangt de dertig dagen; staat ook op de homepage |
| Koopblok op de productpagina | Alleen als de groothandel geen datum geeft |
| Voettekst, Voorwaarden | Eigen regel |

**Bewust níet aangepast: de algemene voorwaarden.** Daar staat nog *"wij
streven naar levering binnen dertig dagen"*. Dat is de wettelijke
standaardtermijn (art. 7:19a BW) en spreekt "meestal 2 tot 3 werkdagen" niet
tegen. Een voorwaarde aanscherpen is een juridische keuze van de eigenaar.

**De vervoerder verschilt per bestelling** (de eigenaar, 2026-11-30): er is
geen vaste. Het FAQ-antwoord zegt dat nu ("bijvoorbeeld PostNL, DHL of DPD"),
en de regel onder de vervoerderslogo's in de voettekst
(`footer.shippingPending`) zei nog *"definitieve vervoerder en tarieven volgen
bij livegang"* — beide in twee talen bijgewerkt. De belofte die ervoor in de
plaats kwam, track & trace per mail, is wat `/beheer/verzending` doet (#33).

Het FAQ-antwoord over betalen is diezelfde dag bijgewerkt, zie #43.

---

## 43. Stripe is live — VASTGESTELD 2026-11-30

De eigenaar: Stripe is actief, en betalen kan met **Apple Pay, Google Pay,
iDEAL en creditcard**. Daarmee is het laatste open punt van #30 dicht.

**Nagekeken, alleen lezend:** `pnpm stripe:check` op de live sleutel geeft
`Innen ja` en `Uitkeren ja` (`charges_enabled`, `payouts_enabled`). Er is
**geen** `--create` gedraaid: dat maakt een Checkout-sessie aan op het live
account, en dat is een handeling naar buiten die de eigenaar eerst moet
goedkeuren. Welke methoden er aanstaan komt dus van de eigenaar en niet uit
een meting.

**Apple Pay en Google Pay zijn geen eigen methode.** Bij Stripe zijn het
portemonnees om de kaart heen: ze verschijnen alleen op een apparaat en
browser die ze ondersteunen, en staan niet in de `payment_method_types` van
een sessie. Een meting met `--create` laat ze dus ook nooit zien; de FAQ zegt
erbij waar je ze tegenkomt.

| Waar | Wat |
|---|---|
| `lib/payment-methods.ts` | Van "voornemen, niet gemeten" naar bevestigd. Lijst ongewijzigd: hij noemde al precies deze vier |
| FAQ "Hoe kan ik betalen?" | Noemt de methoden nu, uit diezelfde lijst (`Intl.ListFormat`, "of"), plus dat kaartgegevens nooit bij ons binnenkomen. Weg is "welke methoden dat worden maken we bekend bij de start van de shop" |
| `docs/STRIPE.md`, CLAUDE.md | Status naar LIVE |

### De logo's in de voettekst — dezelfde dag

**Apple Pay en Google Pay staan er nu naast iDEAL/Wero**, onbewerkt uit de
kits op de ontwikkelaarspagina's van Apple en Google; die vragen geen inlog en
geen akkoord. Herkomst en regels per bestand in
`public/betaalmethodes/LEESMIJ.md`.

**Het Google Pay-bestand draagt zijn eigen vrije ruimte**: de pil vult maar
54% van de hoogte (GEMETEN met `getBBox`). Op dezelfde `h-12` was hij zichtbaar
de helft van de andere, en Google eist "niet kleiner dan andere merken". Hij
staat daarom op 88px met −20px marge, zodat de pil zelf 48px is. Het bestand
is niet aangeraakt.

**Visa en Mastercard staan er nog niet.** Mastercard vraagt bij het downloaden
akkoord met zijn *Artwork Download Agreement*, Visa een formulier plus akkoord
met zijn *Terms of Use*. Dat akkoord is aan de eigenaar.

---

## 45. De prijsmeting kostte geld en leverde niets — GEVONDEN 2026-12-04

De eigenaar meldde dat de groothandel **€ 10 extra op 3 december en € 5 op
4 december** in rekening bracht voor API-gebruik, en vroeg of de cron-taak bij
de hostingpartij daar iets mee te maken had.

**De cron-taak niet. De prijsmeting wel, en erger dan alleen de rekening.**

### Wat er in `job_runs` stond

| dag | `prices` gestart | `finished_at` | `detail_json` |
|---|---|---|---|
| 1 dec | 00:14:27 | **leeg** | **null** |
| 2 dec | 00:01:10 | **leeg** | **null** |
| 3 dec | 00:21:57 | **leeg** | **null** |
| 4 dec | 00:12:21 | **leeg** | **null** |

En in `price_history` stond precies één dag: 30 november. **Vier nachten
achter elkaar haalde de meting de hele bandencatalogus bij de groothandel op —
62 verzoeken, 30.166 artikelen, ruim een kwartier — en schreef nul regels
weg.** Geen eindtijd, geen detail, geen foutregel: alleen een starttijd.

Dat kon doordat `claimJob` vooraan de ronde staat en `recordPrices` plus
`finishJob` helemáál aan het eind. Alles-of-niets, en het werd niets. Het
risico stond als bekend genoteerd in #44 ("een afgebroken ronde laat geen data
en geen spoor na") en het heeft zich binnen één dag voorgedaan.

**Waarom hij omvalt staat nog open.** Er is geen foutregel, en dat past bij een
proces dat van buiten wordt afgekapt — gedeelde hosting, en de ronde duurt
zeventien minuten met op het hoogtepunt 30.166 `Part`-objecten in het geheugen
(mét specs, foto-URL's en aanbiedingen). De wijziging hieronder haalt die berg
weg én laat een spoor achter, dus de volgende ronde wijst zelf aan waar hij
valt. Eerst meten, dan de oorzaak.

### Waarom het niet de cron-taak was

Drie dingen kunnen de meting starten (#14), en ze claimen allemaal dezelfde dag
in `job_runs`. Loopt een cron-taak elk uur, dan doet de eerste het werk en
krijgen de overige 23 "overgeslagen": **nul verzoeken**. En de starttijden
hierboven — 00:01, 00:12, 00:14, 00:21 — schuiven, terwijl een cron elke dag op
dezelfde minuut vuurt. Dat schuiven is `FIRST_TICK_MS` in
`lib/prices/clock.ts`: vijf minuten na het opstarten van het proces.

### Wat de rekening verklaart

Regel 25 was een geplande actie van 10% op de productgroep **banden**,
1 t/m 14 januari, aangezet op 29 november om de van-prijs op gang te brengen.
Scope `family` betekent álle bandencategorieën, en `PLAN_AHEAD_DAYS` (35) zet
de meting al vanaf **27 november** aan. Dus 30.166 artikelen per nacht, tot
14 januari — zo'n 1,4 miljoen opgevraagde artikelen.

Daar kwam 30 november bovenop: **acht handmatige rondes** in `audit_log`, samen
114.473 artikelen in 247 verzoeken, tijdens het zoeken naar de paginalus-fout
van #44. Factureert de groothandel met een dag of twee vertraging, dan is dat
de € 10; de € 5 is dan één nacht.

**Een verzoek is niet hetzelfde als een rekening**, en die les zit in de tabel
in `snapshot.ts`: 62 verzoeken leest als niets. Het getal dat geld kost zijn de
**artikelen** erachter. De tabel staat er omdat de leverancier 100 verzoeken
per minuut toestaat — een limiet, geen tarief — en dat onderscheid was nergens
opgeschreven.

### Wat er is veranderd

1. **Elke pagina gaat meteen de database in** (`writePage` in `snapshot.ts`).
   Dat kan zonder slag om de arm: `recordPrices` is een upsert en gebruikt
   intern dezelfde blokken van 500 als `PAGE_SIZE`, dus een pagina is precies
   één INSERT. Een afgebroken ronde levert nu een halve meting op in plaats van
   niets, en het geheugen gaat van 30.166 artikelen naar 500 tegelijk. Wat
   blijft is een `Set` met alleen de id's — nodig omdat `parts` unieke
   artikelen moet tellen en twee acties elkaar kunnen overlappen.
2. **Een tussenstand per categorie** (`markJobProgress` in `history.ts`):
   alleen `detail_json`, niet `finished_at`. Een rij met alleen een starttijd
   zegt niets; "3 van 6 categorieën, 14.000 artikelen" wijst de volgende
   ochtend aan waar het omviel. Bewust stil bij `force: true` — die ronde heeft
   de dag niet geclaimd en mag de rij van de nachtelijke niet overschrijven.
3. **Het formulier zegt vooraf wat een actie kost** (`lib/prices/measure-cost.ts`,
   `beheer/kortingen/rule-form.tsx`): artikelen per nacht × nachten, met de
   eerste meetnacht erbij. Alleen bij scope `family` — per categorie loopt het
   van 1.573 (Auto / SUV) tot 11.485 (Transporter) en één getal zou daar een
   verkeerde zekerheid geven. **Geen euro's**: wat de groothandel per artikel
   rekent staat in zijn contract en niet in deze winkel, en een verzonnen
   tarief is erger dan geen tarief.

Dat bestand praat met niets — geen database, geen provider. Het formulier is
een clientcomponent, en `snapshot.ts` importeren zou de MySQL-driver de
browserbundel in trekken (#17, twee keer eerder gebeurd).

### Wat er niet in zit

- **Minder vaak meten kan niet.** `MIN_DAYS_MEASURED` is 25 van 30, dus er
  mogen hoogstens vijf nachten in het venster ontbreken.
- **Alleen bij een prijswijziging wegschrijven** scheelt databaserijen, geen
  verzoeken bij de groothandel. Lost dit niet op.
- **Een scherpere scope is een winkelkeuze, geen code.** Een actie op de hele
  productgroep *moet* de hele productgroep meten — anders klopt de van-prijs
  op een deel van de artikelen niet, en dat is precies waar het Besluit
  prijsaanduiding producten over gaat (#44). Wil je de rekening kleiner, dan
  wordt de actie kleiner. Daarom staat het getal nu in het formulier.

### Wat nog open staat

- **Waarop de groothandel precies afrekent** — per aanroep, per artikel of per
  megabyte. Dat is bij hen opgevraagd en het bepaalt of "minder vaak" of
  "minder breed" de juiste knop is.
- **Het warmrondje is tien keer zo groot als de meting en staat hier buiten.**
  `warmCatalog()` draait elk uur terwijl `PARTS_REVALIDATE` op 300 seconden
  staat, dus élke ronde is zo'n 30 **echte** aanroepen: ~720 per dag tegen de
  62 van de meting. Het commentaar in `warm.ts` gaat ervan uit dat een tweede
  ronde "bijna gratis" is omdat alles al in de cache staat, en dat klopt niet
  bij een cachetijd die korter is dan de tik. Dit loopt al weken en verklaart
  dus geen nieuwe kostenpost, maar rekent de groothandel per aanroep af, dan is
  dít de grote post. Minder vaak warmen betekent dat een bezoeker af en toe
  zeven seconden wacht (#32), dus het is een afweging en geen schoonmaak.

---

## 46. De tweede scan van Hostinger: achttien, niet acht — OPGELOST 2026-12-04

Hostinger meldde acht kwetsbaarheden, drie kritiek. `pnpm audit` gaf er
**achttien**, en dat verschil is de les van dit hoofdstuk: de lijst van de
hostingpartij is een deelverzameling, dus draai altijd ook de audit zelf. Twee
dingen stonden er niet in:

- **Next moet naar ≥ 16.4.5, niet 16.4.1.** Op 16.4.1 t/m 16.4.4 staan nog zes
  meldingen, waaronder een cachelek tussen gebruikers en een HttpOnly-cookie
  die via een interne respons uitlekt. Had ik de aanbevolen 16.4.1 genomen, dan
  was de helft blijven staan.
- **nodemailer** had er drie (adresparser), geen van alle gemeld.

Omgekeerd raakte één van de **kritieke** meldingen ons helemaal niet: de RCE in
`use cache`-functies die meerdere typed arrays teruggeven. `use cache` staat
nergens in deze codebase. Een scanner leest versienummers, niet of het codepad
bestaat — dat scheidt "moet vandaag" van "moet". (Toch bijgewerkt; het
advisory zegt zelf dat je ook zonder zo'n functie moet opwaarderen.)

### Wat de winkel raakte en wat alleen het gereedschap

| Pakket | Van → naar | Raakt |
|---|---|---|
| `next` | 16.3.8 → **16.4.6** | **de winkel**: RCE in de beeldoptimalisatie (AVIF staat vooraan in `next.config.ts`), DoS op Server Actions, cachelekken |
| `mysql2` | 3.24.4 → **3.26.1** | **de winkel**, voorwaardelijk — zie hieronder |
| `zod` | 4.4.3 → **4.6.7** | **de winkel**: geheugenuitputting op een grote array zonder lengtegrens, en wij valideren elk leveranciersantwoord met 23 `z.array()`'s zonder `.max()` |
| `nodemailer` | 10.0.13 → **10.6.3** | **de winkel**: adresparser |
| `cross-spawn` | 7.0.6 → **7.1.2** (override) | alleen de **ontwikkelmachine**: commando-injectie via `.cmd`-shims, uitsluitend op **Windows**. De server van Hostinger draait Linux |
| `flatted` | 3.4.4 → **3.5.1** (override) | alleen `pnpm lint` |
| `source-map-js` | 1.2.1 → **1.3.0** (override) | alleen de bouwstap (onder postcss, dus Tailwind) |
| `minimatch` | 10.2.6 → **11.0.10** (override) | alleen `pnpm lint` |

**`sharp` stond al op 0.35.5** en haalde daarmee de eis uit de
beeldoptimalisatie-melding; daar hoefde niets.

**De mysql2-melding is de enige die écht geld of gegevens kon kosten**, en hij
vuurt alleen als de server in `NO_BACKSLASH_ESCAPES` staat: dan escapet de
client `'` als `\'`, leest de server die backslash letterlijk, en breekt de
waarde uit zijn string — óók via het `WHERE x = ?` dat iedereen als veilig
beschouwt. GEMETEN 2026-12-04 op de productiedatabase (MariaDB 11.8.9):

```
global : NO_AUTO_CREATE_USER,NO_ENGINE_SUBSTITUTION
session: IGNORE_SPACE,NO_AUTO_CREATE_USER,NO_ENGINE_SUBSTITUTION
```

Die modus staat er dus **niet**, en de injectie kon hier niet. Dat is geen
reden om te wachten: het is een instelling van de hostingpartij, niet van ons,
en hij kan bij een serverwijziging zomaar aanstaan.

### Eén override slaat een hoofdnummer over

De regel uit #23 is dat een override binnen hetzelfde hoofdnummer blijft, zodat
hij niets kan breken. `minimatch` wijkt af: `minimatch.escape()` is pas vanaf
**11.0.8** goed en er is geen reparatie in de 10-reeks. Dat mag hier omdat het
pakket alleen onder `@typescript-eslint` hangt en dus nooit in de winkel
draait. `pnpm lint` is erna groen, dus de sprong houdt. Valt lint er ooit op
om, dan is die regel het eerste om weg te halen.

### De hercontrole van de oude overrides was ongeldig

#23 schrijft voor dat je bij een opwaardering van `next` of `eslint` nakijkt of
de bestaande overrides nog nodig zijn. Dat is gedaan: de vier regels van
2026-10-01 eruit, installeren, auditen — **nul kwetsbaarheden**. En dat bewees
niets.

De lockfile hield de al opgeloste versies vast: brace-expansion 1.1.21,
js-yaml 4.3.2, nanoid 3.3.19 — precies de versies die de overrides afdwongen.
pnpm hoefde dus niets opnieuw te bepalen en de audit was schoon *dóór* de
overrides. Ze staan terug, met de juiste toetsmethode erbij in
`pnpm-workspace.yaml`: de regels weg én de entries uit `pnpm-lock.yaml` weg, en
dán opnieuw installeren.

**Een schone audit na een wijziging is geen bewijs dat de wijziging veilig
was.** Je moet weten wat er ondertussen níet opnieuw bepaald is.

### Hoe het nagekeken is — zonder één verzoek bij de groothandel

Dat laatste is sinds #45 geen detail meer: een volledige `pnpm build` rendert
pagina's voor en bélt daarbij de leverancier, en die rekent per opgevraagd
artikel af. #23 gebruikte daarvoor
`next build --webpack --experimental-build-mode compile`, die geen pagina's
ophaalt — maar die slaat dus ook het voorrenderen over, en juist daar struikelt
een frameworkopwaardering.

**Het kan allebei.** Een `.env.local` met de twee lege leveranciertokens zet
`getCatalogProvider()` op de mock (`Boolean(process.env.TYRE24_API_TOKEN)`) en
laat `wearparts.ts` gooien vóór het verzoek, dus een vólledige build op
mockdata doet nul aanroepen bij Alzura. Dat bestand staat in `.gitignore` en is
na de build weer weggehaald.

| Controle | Uitkomst |
|---|---|
| `pnpm audit` | **18 → 0** (was 11 moderate, 4 high, 3 critical) |
| `pnpm typecheck` | ✓ |
| `pnpm lint` | ✓ — dus de minimatch-sprong houdt |
| `pnpm messages:check` | ✓ 19 van 19 |
| `pnpm build` (mockdata) | ✓ 53 pagina's voorgerenderd, geen waarschuwing |

Geen upgrade-gids nodig: er is geen `version-16.md` bij de Next-documentatie en
16.3 → 16.4 blijft binnen dezelfde hoofdversie.

### Wat open blijft

- **eslint 9.39.5 meldt zich als niet meer ondersteund** (`[WARN] deprecated
  eslint@9.39.5`). Dat is geen kwetsbaarheid en `eslint-config-next` bepaalt
  hier de pas, dus het is een eigen afweging en geen onderdeel van deze ronde.
- **pnpm zelf staat op 11.20.0 en meldt 12.26.0.** Niet aangeraakt: pnpm leest
  `nodeLinker: hoisted` uit `pnpm-workspace.yaml` en die werking is precies wat
  de deploy bij Hostinger overeind houdt. Een hoofdversie van de
  pakketbeheerder wisselen hoort niet in een veiligheidsronde.

---

## 47. De botaanval, en wat hem duur maakte — OPGELOST 2026-12-10

Op 8 en 9 december liep er een botaanval over caroparts.nl. Wat Hostinger
telde over 24 uur:

| | Gemeten | Tegenover normaal |
|---|---|---|
| Bezoekers | 58,8k | **+1045%** |
| Verzoeken | 60,3k | **+870%** |
| Bandbreedte | 2,2 GB | +625% |

De eigenaar heeft meteen zelf de CDN-instellingen bij Hostinger aangepast en
iets in `proxy.ts` gezet. Dit hoofdstuk gaat over wat er daarna in de code
moest, en vooral over wat de aanval zo duur maakte.

### Eén cent per productpagina

Alzura blokkeerde het account en schreef erbij: *"Het is niet mogelijk om een
daglimiet in te stellen. De enige oproepen die 1 cent per verzoek kosten, zijn
die van distributors Call om leveranciers te bereiken."* Ze stuurden het
logboek mee. GEMETEN over 7 t/m 9 december, uit `Customer_Distributorlistcalls`:

| Adres | Aanroepen |
|---|---|
| `/nl/nl/rest/v13/products/distributors` | 1.313 |
| `/de/de/rest/v13/products/distributors` | 324 |
| `/nl/nl/rest/V16/wearparts/distributorList` | 47 |
| **samen** | **1.684 = € 16,84** |

Alle 1.684 kwamen van één adres: `185.224.138.214`, onze eigen server. Dat is
precies de € 10 plus € 5 die de beheerder zag, met de dag vertraging die
Alzura zelf noemt.

**Het DE-adres is geen fout.** Toebehoren draait op het Duitse platform
(`families.ts`), dus die 324 horen bij die familie.

**En er is maar één plek in de code die dat adres aanroept**:
`expectedDelivery()` in `lib/catalog/delivery.ts`, aan de productpagina en aan
elke regel in de winkelwagen. Eén productpagina bekijken was dus één cent.

De klok in het logboek wijst dezelfde kant op:

| Uren | 8 dec | 9 dec |
|---|---|---|
| 02:00–08:00 | 462 | 662 |
| de rest van de dag | ~490 | ~26 |

Honderd tot honderdtachtig per uur, uren achtereen, 's nachts. Dat is geen
klant.

### Wat er níet de oorzaak was

**De cron-taak niet, en de prijsmeting niet.** Die claimen een dag in
`job_runs` en raken `distributors` helemaal niet aan; het warmrondje
(`warm.ts`) ook niet. Dat is apart nagekeken, want het lag na #45 voor de hand
om daar te zoeken.

**En het waren niet de 1.684 centen die de leverancier omver duwden.** Elke
productpagina deed daarnaast een `/items`-vraag, en die zijn gratis maar niet
gratis voor hún servers: 100 verzoeken per minuut is wat wij mogen, en
tienduizenden paginaweergaven gaan daar ver overheen. Alzura meldt dat hun
servers en database omvielen. Gratis is niet hetzelfde als kosteloos.

### Zes lagen, en maar één ervan is sluitend

| Laag | Wat | Waar |
|---|---|---|
| 1 | De leverdatum komt pas na een klik van de bezoeker | `components/catalog/delivery-on-request.tsx` |
| 2 | **Dagbudget op betaalde aanroepen, geteld in de database** | `lib/catalog/budget.ts` |
| 3 | Poortwachter: scrapers weren, alleen NL, snelheidsrem per IP | `proxy.ts`, `lib/edge/` |
| 4 | Snelheidsrem op de Server Actions van de winkelwagen | `components/cart/actions.ts` |
| 5 | AI-scrapers en SEO-crawlers expliciet uit `robots.txt` | `app/robots.ts` |
| 6 | De dagteller zichtbaar op het dashboard | `app/beheer/page.tsx` |

**Laag 2 is de enige die niet afhangt van het herkennen van een bot**, en
daarom de enige die echt telt. De poort telt in het geheugen van het proces:
die begint opnieuw bij elke herstart, en juist een aanval die de server laat
omvallen zou de teller telkens wissen. Het budget staat in `stats_daily`, dus
het overleeft een herstart. Het staat op **400 aanroepen per dag = € 4,00**.
Is dat op, dan toont de winkel tot middernacht geen verwachte leverdatum meer
en werkt de rest gewoon door.

### De leverdatum achter een knop — winkelkeuze 2026-12-10

Gekozen door de eigenaar uit drie opties (weghalen, achter een klik, of laten
staan met alleen de noodrem eromheen).

**Een crawler voert geen JavaScript uit en drukt dus nooit op een knop.** Dat
is wat deze keuze doet werken: de kosten volgen de belangstelling van een mens
in plaats van het verkeer. Wat het kost is dat de klant een handeling extra
doet voor informatie die eerst meteen zichtbaar was.

Drie dingen die erin zitten en een reden hebben:

- **De gebruikelijke levertijd staat er meteen** ("meestal 2 tot 3 werkdagen",
  #42) en wordt vervángen door de datum zodra die binnen is. Twee levertijden
  naast elkaar laten de klant kiezen welke klopt.
- **Komt er geen datum, dan zegt de pagina dat.** De zin verandert dan niet,
  en een knop die verdwijnt zonder zichtbaar gevolg leest als een storing.
- **Alleen de slug gaat naar de server, niet het `sellerId`.** Dat zou één
  aanroep schelen, maar dan bepaalt de browser van welke groothandel de datum
  komt — en de hele regel van #27 is dat de datum bij dezelfde groothandel
  hoort als de prijs. De server zoekt het artikel zelf op, met exact dezelfde
  aanroep die de pagina er net voor deed: dezelfde URL, dus hetzelfde antwoord
  uit de cache van Next en geen extra verkeer.

**In de winkelwagen en bij het afrekenen blijft de datum staan zoals hij was.**
Daar is een echte klant met een wagen, en daar wordt hij bevroren op de
bestelling (#27).

### Alleen Nederland, behalve zoekmachines — winkelkeuze 2026-12-10

Wens van de eigenaar. Het filter in het paneel van Hostinger doet het echte
werk; `proxy.ts` is de tweede sluis.

**Zoekmachines zijn uitgezonderd en dat is geen afzwakking maar de reden dat
het kan.** Googlebot en Bingbot crawlen vanuit de Verenigde Staten en Ierland;
een strikt NL-filter haalt caroparts.nl binnen enkele weken uit Google, en dan
is de winkel alleen nog te vinden door wie het adres al kent. De eigenaar is
die keuze voorgelegd en heeft voor de uitzondering gekozen.

Drie dingen om te weten voor je hieraan sleutelt:

- **Een user-agent is een bewering, geen bewijs.** Iedereen kan "Googlebot" in
  die header zetten. Daarom bepaalt de naam alleen of het landfilter geldt, en
  nooit of er geremd wordt: een verzonnen Googlebot loopt gewoon tegen de
  snelheidsrem aan, en die is per minuut zelfs strénger dan die voor een mens.
  Echt verifiëren vraagt een omgekeerde DNS-opzoeking per verzoek, en dat is
  precies de vertraging die je niet in de poort wilt.
- **Welke header het land draagt weten we niet.** Hostinger documenteert het
  niet en wij konden het hier niet meten, dus `lib/edge/guard.ts` kijkt naar de
  zes gangbare namen. **Staat er géén van, dan blokkeert de code niets** —
  fail open, want een CDN die morgen een andere naam kiest mag niet de hele
  winkel dichtzetten. **NA DE DEPLOY CONTROLEREN** en `CARO_GEO_HEADER` in
  `.env` zetten zodra het bekend is.
- **`/beheer` en `/api` staan buiten de poort** (de `matcher` van `proxy.ts`).
  Dat is geen slordigheid: zonder `beheer` zou het landfilter de eigenaar
  buitensluiten zodra hij een keer vanuit het buitenland inlogt, en zonder
  `api` zou de cron-taak stuklopen — die roept `/api/jobs/prices` aan met
  `curl`, en `curl` staat op de weigerlijst. `robots.txt` en `sitemap.xml`
  vallen er ook buiten (ze bevatten een punt), en dat hoort zo: een
  zoekmachine moet die altijd kunnen lezen.

### Hoe het nagekeken is

Dertien gevallen tegen de poortwachter zelf (land, zoekmachine, scraper,
naamloos, de drie tellers) en achttien tegen de user-agent-herkenning —
inclusief de valkuilen: Edge op Windows mag geen `adidxbot` worden, en
`Applebot-Extended` moet wél als oogster gelden terwijl `Applebot` een
zoekmachine is. Daarna op een echte productiebouw (`pnpm start`, mockdata):

| Verzoek | Antwoord |
|---|---|
| Gewone browser, geen landheader | 200 |
| Gewone browser, `cf-ipcountry: NL` | 200 |
| Gewone browser, `cf-ipcountry: US` | **403** |
| Googlebot, `cf-ipcountry: US` | 200 |
| GPTBot | **403** |
| `curl` | **403** |
| `robots.txt` en `sitemap.xml` met `curl` | 200 (buiten de poort) |
| 130 verzoeken van één IP binnen een minuut | 99 door, **31 × 429** |

Het geweigerde antwoord draagt `Cache-Control: no-store` en bij een 429
`Retry-After: 60`. Dat eerste is geen beleefdheid: zonder die header kan de
CDN een 429 bewaren en hem daarna aan een gewone bezoeker voorzetten vanaf
hetzelfde adres, en dan ligt de winkel plat voor iedereen achter die ene NAT.

### Wat er niet in zit

- **Geen bescherming op `/_next/image`.** De 2,2 GB bandbreedte liep
  grotendeels daarlangs, maar die verzoeken komen van bezoekers die aan de
  paginakant al geremd worden. `_next` in de `matcher` zetten betekent dat
  élk statisch bestand langs de poort moet, en dat kost elke bezoeker tijd.
- **Geen CAPTCHA en geen botdienst van een derde.** Dat zou een partij in de
  browser van de bezoeker zetten, en daarmee is een toestemmingsbanner
  verplicht (#16, #24). Dat is een eigen beslissing, geen bijvangst.
- **De vraag of Alzura het account weer vrijgeeft.** Dat is een gesprek met de
  leverancier, geen code. Wat wij kunnen laten zien is dit hoofdstuk: wat het
  was, en wat er nu tegen staat.

### UITGEBREID 2026-12-10: het plafond, want de poort telde het verkeerde

De eigenaar vroeg na het bouwen van de zes lagen hierboven hoe veilig het nu
was. Dat nakijken leverde een gat op dat ik eerst gemist had, en het is het
gat dat ertoe doet: **de zes lagen beschermden de rekening, niet het account.**

**De poort telt paginaverzoeken, en één verzoek is niet één aanroep.**

| Eén verzoek aan | Aanroepen bij Alzura |
|---|---|
| Een productpagina | 1 |
| **De zoeksuggesties** | **4** — hij raakt alle vier de families |
| Het Olie/Filters-menu | 3 of meer |

Honderd verzoeken per minuut mocht van de poort. Honderd zoekopdrachten zijn
vierhonderd aanroepen — **viermaal wat de leverancier toestaat, vanaf één
machine.** En zoeksuggesties zijn daarvoor een veel efficiëntere weg dan
pagina's crawlen: een POST met een willekeurige term van drie letters, geen
HTML, en de debounce van 350 ms zit in de browser waar een script hem niet
heeft. Dit is wat het account blokkeerde, niet de € 16,84.

Bovendien stonden er **zeven Server Actions zonder enige rem**: zoeken, het
kenteken (dat kost óók overheid.io, met een maandquotum, en het is een
persoonsgegeven), de autokiezer, de passingcontrole, het Olie/Filters-menu,
het adres opzoeken en het starten van een betaling.

#### Wat erbij is gekomen

**Een plafond op álle aanroepen** (`lib/catalog/throttle.ts`), op de twee
plekken waar ze zonder uitzondering langskomen: `apiGet` in
`tyre24-provider.ts` en `get()` in `wearparts.ts`. Tachtig per minuut voor de
hele winkel, met wachten in plaats van weigeren zolang dat binnen drie
seconden kan. Daarmee kán de winkel de limiet van de leverancier niet meer
overschrijden, ongeacht hoeveel IP-adressen er duwen of via welke pagina het
verkeer binnenkomt.

Plus een rem op alle zeven acties, elk met het antwoord dat daar al bestond:
een lege suggestielijst, `unavailable` bij het kenteken en het adres,
"controleer de passing" bij de fitmentbadge.

#### Drie dingen die het bouwen opleverde

**Een antwoord uit de cache mag niet meetellen, en dat is niet vanzelf zo.**
De provider roept `fetch()` aan met `next: { revalidate }`; Next serveert dat
meestal uit zijn eigen cache zonder dat er iets de deur uit gaat. Zou het
plafond die meetellen, dan remde het bij normale drukte op verkeer dat Alzura
nooit bereikt — een warme homepage zou de winkel afknijpen terwijl de
leverancier niets merkt. Een plek wordt daarom teruggegeven zodra blijkt dat
het antwoord uit de cache kwam, te zien aan de duur: een echte aanroep duurt
0,7 tot 7,7 seconden (#32), een complete gecachte pagina 0,085 s.

**Een wachter die in één blok slaapt, wacht te lang.** GEMETEN bij het testen:
plek vrij na 1 s, wachter pakte hem pas na 3,0 s — hij had uitgerekend wanneer
de oudste aanroep uit het venster zou vallen en sliep dat hele stuk. Voor de
nachtelijke prijsmeting zou élke afgeremde aanroep daardoor de volle wachttijd
kosten. Hij kijkt nu elke 50 ms; daarna 1,05 s.

**Vijf Wearparts-functies vingen niets af**, en het plafond gaf ze een reden
erbij om te gooien — juist tijdens een aanval, dus precies wanneer de winkel
niet kapot mag lijken. `assemblyGroups`, `assemblyTree`, `assemblyGroupById`,
`vehicleModels` en `vehicleTypes` lopen nu langs `getOrNull()`. Dat kostte
geen extra regels in die functies: ze laten hun antwoord toch al door een
`safeParse`, en die faalt op `null` en levert de lege waarde op die er al
stond. Dit was een **bestaand** gat — een storing bij de leverancier gaf daar
een foutpagina — dat nu meteen dicht is.

#### NL én de VS — winkelkeuze 2026-12-10

De eigenaar zet het landfilter van de CDN op Nederland **en de Verenigde
Staten**. De lijst in de code volgt dat (`CARO_ALLOWED_COUNTRIES`, standaard
`NL,US`), want twee lijsten die uiteenlopen geven het verwarrendste soort
storing: de CDN laat iemand door en de winkel weigert hem alsnog.

Wat dat kost, genoteerd omdat het de weging van de hele poort verandert:
**de grote cloudpartijen staan in de VS**, dus dit zet de deur open voor
precies de infrastructuur waar scrapers op draaien. De zoekmachine-uitzondering
op de user-agent deed hetzelfde werk voor Googlebot zonder die bijwerking. Het
gevolg is dat het landfilter weinig meer draagt en dat de snelheidsrem en het
plafond het werk doen — en dat laatste is sinds vandaag ook zo gebouwd.

#### Wat er nog steeds niet in zit

- **Een botnet blijft onder elke IP-grens.** 60.000 verzoeken over 500
  adressen is 120 per adres. De snelheidsrem doet daar niets; het plafond wél,
  en dat is precies waarom het plafond er moest komen.
- **De tellers gaan uit van één Node-proces.** Draait de hostingpartij er twee,
  dan verdubbelen alle grenzen stilzwijgend — ook het plafond. Dit is nooit
  nagekeken en het hoort bij de volgende deploy gemeten te worden.
- **Het landfilter in de code doet mogelijk niets** zolang `CARO_GEO_HEADER`
  niet bekend is (zie hierboven).

---

## 48. Zeven kwetsbaarheden die `pnpm audit` niet kent — OPGELOST 2026-12-10

Gevonden bij het nalopen van de instellingen bij Hostinger, zes dagen na de
ronde van #46. De scanner daar meldde zeven nieuwe kwetsbaarheden, allemaal
gepubliceerd tussen 6 en 10 december — dus ná die ronde.

| Pakket | Ernst | Wat |
|---|---|---|
| mysql2 3.26.1 | **Hoog** | **SQL-injectie in `query()`** als de server een andere tekenset leest dan mysql2 codeert |
| mysql2 | Hoog | `constructor` als tabelnaam in `nestTables` overschrijft `Object` |
| js-yaml 4.3.2 | Hoog | ongecontroleerd geheugengebruik |
| mysql2 | Matig | onbegrensde pakketbuffer over het gecomprimeerde protocol |
| mysql2 | Matig | ontbrekende pakketgrenscontrole in `readBuffer()` |
| nodemailer 10.6.3 | Matig | eigen inloggegevens blijven meegaan bij een redirect naar een ander domein |
| mysql2 | Onbekend | commando's worden verwerkt vóór `authCallback` de handshake goedkeurt |

### `pnpm audit` zei nul, en dat is hier geen tegenspraak

Dit is de les van dit hoofdstuk, want #23 stelde `pnpm audit` juist als maat.
**Die maat heeft een gat van enkele dagen.** `pnpm audit` leest de
npm-database; Hostinger leest GHSA rechtstreeks. Een advies van gisteren staat
wél in de ene en nog niet in de andere.

Ook via OSV nagekeken (GitHits, bron op 2026-12-10 10:08 als actueel gemeld):
**geen van de zeven GHSA-nummers was daar te vinden.** Acht andere
mysql2-adviezen wel, tot en met CVE-2026-139877 van 30 november. De pijplijn
werkt dus; hij loopt alleen achter.

**Wat het alsnog bevestigde waren de uitgiftedata van de pakketten zelf:**

| | |
|---|---|
| mysql2 3.26.2, 3.26.3, 3.26.4 | alle drie op **9 december**, binnen vijf uur |
| mysql2 3.26.5 | 10 december 00:35 |
| js-yaml 4.3.3 | 6 december — de dag van dat advies |
| nodemailer 10.6.6 | 9 december — de dag van dat advies |

Drie patches van hetzelfde pakket binnen vijf uur is geen onderhoud. Dat
patroon, plus data die exact samenvallen met de adviezen, is het bewijs dat
hier hoorde te volstaan — en het is een bruikbaardere toets dan wachten tot
`pnpm audit` bijtrekt.

**Werkregel die eruit volgt:** `pnpm audit` blijft de ondergrens vóór een
commit, maar de scan van Hostinger is de bovengrens. Meldt die iets dat
`pnpm audit` niet kent, toets het dan op de uitgiftedata van het pakket en
niet op het zwijgen van de audit.

### Wat er gedaan is

mysql2 → 3.26.5, nodemailer → 10.6.6, en de override js-yaml@4 → ^4.3.3.
Alle drie binnen hetzelfde hoofdnummer, dus zonder breuk.

**De SQL-injectie is de reden dat dit niet kon wachten.** Elke bestelling,
factuur, kortingscode en beheerderssessie van deze winkel loopt door mysql2.

**De auto-fix van Hostinger is géén oplossing.** Die herstelt wat er op de
server staat, niet `package.json` en de lockfile — de eerstvolgende deploy zet
de kwetsbare versie terug. Het hoort in de code en daarom staat het hier.

### Hoe het nagekeken is

`pnpm audit` nul, typecheck en lint groen, en een volledige build op mockdata.
Maar dat toetst de nieuwe pakketten niet; die praten met de buitenwereld.
Daarom allebei tegen de echte dienst:

| | |
|---|---|
| `pnpm db:check` (mysql2 3.26.5 → MariaDB bij Hostinger) | "Database in orde", alle tabellen geteld |
| `pnpm mail:check` (nodemailer 10.6.6 → smtp.hostinger.com:465) | "Verbinding en aanmelding gelukt" |

**Let op bij de deploy: mysql2 3.26.5 was tien uur oud toen hij hier
binnenkwam.** Een verse patch draagt zijn eigen risico. `pnpm db:check` is de
controle die dat afvangt, en die hoort ná de deploy nog een keer te draaien.

---

## 49. De leverdatum komt voorlopig niet meer van de groothandel — WINKELKEUZE 2026-12-10

De eigenaar: de verwachte datum hoeft niet meer bij Alzura opgevraagd te
worden; overal mag gewoon 2 tot 3 werkdagen staan. **Tijdelijk** — hij wil hem
later terugvragen.

Daarmee gaat het laatste betaalde verkeer naar de groothandel op nul. Dat was
het `distributors`-adres, één cent per verzoek, en de enige post op de rekening
van de leverancier (#47).

### Een schakelaar, geen opruiming

`SUPPLIER_DELIVERY_DATES` in `lib/catalog/delivery.ts` staat op `false`.
Alles eromheen blijft staan en werkt weer zodra die regel `true` wordt: de
knop op de productpagina, de Server Action erachter, het dagbudget, de
snelheidsrem en het plafond.

**Dat "tijdelijk" is precies waarom het zo gebouwd is.** De eerste opzet was
de hele keten weghalen — vijf bestanden, inclusief `budget.ts`, dat zonder
betaalde aanroep niets meer bewaakt. Dat is teruggedraaid toen bleek dat het
om een pauze ging: code die over een maand terug moet, verwijder je niet, want
dan bouw je hem opnieuw en maak je de fouten opnieuw.

De schakelaar zit **in `expectedDelivery()` zelf** en niet bij de aanroepers.
Eén plek waar dit uit kan, en geen pagina die er per ongeluk omheen gaat.

### Wat er wél moest veranderen

Elke plek die de datum toont kon al zonder — de groothandel gaf niet voor elk
artikel een datum. Maar "zonder datum" betekende daar **niets tonen**, en de
eigenaar vroeg om 2 tot 3 werkdagen *overal*. Dat is er nu:

| Waar | Zonder bevroren datum |
|---|---|
| Productpagina | "Meestal binnen 2 tot 3 werkdagen bezorgd." |
| Winkelwagen en afrekenen | "Verwachte levering: meestal binnen 2 tot 3 werkdagen." |
| Statuspagina na betalen | idem, bij het kopje Verwachte levering |
| Bevestigingsmail (HTML én tekst) | idem, in hetzelfde blok als de datum stond |
| Factuur-PDF | "Verwachte levering: meestal binnen 2 tot 3 werkdagen" |

**De knop verdwijnt mét de schakelaar**, en dat is geen cosmetica: zou hij
blijven staan, dan antwoordt hij altijd de zin die er al stond. Een knop die
niets oplevert leest als een storing (.claude/rules/frontend.md).

**De Server Action erachter stopt er ook mee, vóór het opzoeken.** Een Server
Action is een eigen ingang: wie het adres kent roept hem aan, knop of niet.
Zonder die regel zou zo'n aanroep alsnog een `loadPartBySlug` kosten — een
verzoek bij de groothandel voor een antwoord dat tóch de vaste termijn wordt.
Dat is exact het soort overgebleven pad dat deze winkel al eens geld kostte.

### Oude bestellingen houden hun datum

GEMETEN 2026-12-10: **11 van de 15 bestellingen dragen een bevroren
`deliveryExpected`**. Die blijven hem tonen op de factuur, in de mail en op
de statuspagina. Een bevroren waarde herschrijf je niet omdat de regel erna
veranderde — dezelfde reden waarom een factuur van september nog
"Car Parts A-Z" draagt (#3, #27).

Beide gevallen zijn gerenderd op een echte bestelling:

| Bestelling | Mail | Factuur |
|---|---|---|
| CARO-20260920-YRNQ (geen datum) | "meestal binnen 2 tot 3 werkdagen" | idem |
| CARO-20261111-U61E (mét datum) | "rond dinsdag 17 november" | "rond 17 november 2026" |

### Wat dit kost, eerlijk

De datum was scherper dan een termijn: hij kwam van de groothandel die wij
voor dát artikel inkopen, en hij schoof op bij een groter aantal (#27). Dat
verdwijnt. Wat ervoor terugkomt is dat de winkel de leverancier niets meer
kost en zijn limiet niet meer kan raken via deze weg.

Het dashboard zegt het er ook bij: de tegel "Leverancierskosten vandaag"
blijft op nul staan en vermeldt waarom, zodat die nul niet gelezen wordt als
een teller die stuk is.

---

## 50. Minder verzoeken, een cache die een deploy overleeft — 2026-12-13

Een bezoeker uit Nederland kreeg na drie of vier klikken "Te veel verzoeken".
De 429 droeg `x-caro-reason: tempo` op een echte paginalading
(`sec-fetch-dest: document`).

### Wat gemeten is en wat niet

GEMETEN op de live site (Chrome, 2026-12-13): een eerste paginalading van
`/nl` geeft 1 document en ongeveer 32 `_rsc`-verzoeken, de prefetch van
`next/link`. Gemiddeld ~18 per lading daarna, en dezelfde URL's komen terug.
De poort telde die op dezelfde 100 per minuut als een echte klik.

**NIET bewezen: dat dit de enige oorzaak is.** Een gedeeld IP-adres achter de
CDN van Hostinger (`x-forwarded-for`) zou hetzelfde beeld geven. Controleer na
de deploy of een 429 nog voorkomt, en met welke reden.

### Wat er veranderd is

| Wat | Waar |
|---|---|
| Achtergrondverzoeken (GET zonder `text/html` in `Accept`) tellen apart: 300 per minuut en 3.000 per uur. Paginaladingen en POST's (Server Actions) blijven op 100 per minuut en 1.500 per uur | `lib/edge/guard.ts` |
| `prefetch={false}` op 40 links: footer, homepage-linklijsten, bandenmaten, merken, productkaarten, zoeksuggesties, paginering, filters. Header, familietegels en tabbalk prefetchen nog | 15 componenten |
| Warmrondje elke zes uur in plaats van elk uur (`PARTS_REVALIDATE` is 300 s, dus elk rondje is echt verkeer: ~480–720 aanroepen per dag naar ~90) | `lib/prices/clock.ts` |
| Warmvolgorde: merkenlijst, homepagebandenrij, categorieën, dán de seizoenszoekopdrachten (14–24 s koud per stuk) | `lib/catalog/warm.ts` |
| De eerste twee productkaarten op een categoriepagina laden met `priority` (LCP) | `product-grid.tsx`, `product-card.tsx` |
| `next-intl` 4.13.5 → 4.17.2: vier adviezen van 3 december (DoS via `Accept-Language`, twee open redirects, trage padmatching) | `package.json` |

**Het Accept-signaal is een bewering van de client**, net als de user-agent:
een script kan `Accept: */*` sturen en komt dan in de achtergrondteller. Wat
de kosten werkelijk begrenst blijft het plafond in `lib/catalog/throttle.ts`
en het dagbudget (#47). Next haalt `rsc`, `next-router-prefetch` en `?_rsc=`
weg vóór `proxy.ts` het verzoek ziet (GEMETEN lokaal), dus een header-test op
prefetch werkt niet.

### De cachemap

De deploylog van Hostinger laat per deploy een nieuwe versiemap zien, dus
`.next/cache` begint leeg: de eerste bezoeker van elke categorie wacht 6–24 s
(#32). `lib/persistent-cache.ts` laat bij het opstarten `.next/cache` naar
`CARO_CACHE_DIR` wijzen. **Zonder die variabele doet het niets.** Fetch-
antwoorden ouder dan 24 uur gaan bij het opstarten weg, zodat een lange
stilstand geen prijzen van dagen oud uitserveert; het afrekenen rekent altijd
opnieuw uit. GEMETEN lokaal: oude ingang verwijderd, nieuwe bewaard, omgezette
afbeelding na een herstart als `HIT` uit de map.

**Nog niet gedaan:** `CARO_CACHE_DIR` bij Hostinger zetten (een absoluut pad
buiten de projectmap, bijvoorbeeld `/home/<gebruiker>/caro-cache`) en een
deploy om het te zien werken.

### Wat de build bij Hostinger liet zien

De `fetch failed`-meldingen in de buildlog van 11 december kwamen doordat het
account bij de leverancier toen geblokkeerd was (eigenaar, 2026-12-13); ze
zeggen niets over de bouwmachine zelf.
