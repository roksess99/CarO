# CaroParts — Onderdelen webshop (NL)

Webshop voor auto-onderdelen. Markt: Nederland. UI-taal: NL primair, EN secundair.
Arabisch is 2026-09-08 verwijderd (winkelkeuze).

**De winkel heet sinds 2026-10-08 CaroParts**, ook op de factuur en in de mail
(@docs/DECISIONS.md #3). Die naam staat op **één plek**: `COMPANY.name` in
`src/lib/company.ts`, met `SITE_NAME` in `src/lib/site.ts` ervoor. Zet hem
nooit opnieuw in een paginatitel.

In de **code** blijft `caro` staan en dat is bewust: de CSS-variabelen
(`--caro-orange`), de sleutels in localStorage (`caro-cart`), `CARO_JOB_TOKEN`,
de bestandsnamen in `public/brand/` en de projectmap. Die zijn geen naam maar
een voorvoegsel; de opslagsleutels hernoemen zou bovendien elke openstaande
winkelwagen wissen. Het **beeldmerk blijft ook CarO** (de moer als O) — keuze
van de eigenaar, zie @docs/BRAND.md.

**Assortiment: alleen personenauto's en tweewielers.** Geen vrachtwagens,
landbouw, grondverzet of industrie. Afgedwongen als allowlist in
`src/lib/catalog/assortment.ts` — zie @docs/DECISIONS.md #7.

**Vier productfamilies**: onderdelen, banden, velgen en toebehoren.
Gebruikte onderdelen en gereedschap zijn 2026-09-05 uit het assortiment gehaald
(winkelkeuze, zie @docs/DECISIONS.md #7). Elke familie hangt aan één Tyre24 productArea
(`src/lib/catalog/families.ts`) en loopt door de hele site: eigen URL-tak,
eigen kolom in het assortimentsmenu en zichtbaar in het kruimelpad. Een familie
zonder aanbod toont een eerlijke lege staat, geen verzonnen producten.
Huisstijl: @docs/BRAND.md — wijk hier nooit vanaf.
Openstaande beslissingen: @docs/DECISIONS.md — niet gokken, vragen.

## Bouwvolgorde — belangrijk

We bouwen frontend-first. Database, externe productcatalogus en betaling komen **aan het eind**.

| Fase | Wat | Status |
|---|---|---|
| 1 | UI, routing, i18n, thema, componenten — op mockdata | KLAAR |
| 2 | Winkelwagen (client-side, cookie/localStorage) | KLAAR |
| 3 | Tyre24/ALZURA-API's achter de provider-interface (Products v1.3 + Wearparts v1.6) | KLAAR |
| 3b | Voertuigidentificatie: kenteken → TecDoc, autokiezer op merk/model/uitvoering | KLAAR |
| 4 | Database en inkoop via Tyre24 POST /order | Database KLAAR: **MySQL bij Hostinger**, niet PostgreSQL/Prisma (@docs/DECISIONS.md #13). Inkoop gaat nog met de hand (@docs/DECISIONS.md #10) |
| 5 | Betaling (Stripe Checkout, iDEAL) | **LIVE sinds 2026-11-30**: iDEAL, creditcard, Apple Pay en Google Pay (@docs/STRIPE.md, @docs/DECISIONS.md #43) |
| 6 | Velgen: Tyre24 Alloys-API — voertuigselectie (carID), matching, 3D-beelden | |

**Regels tijdens fase 3:**
- Het datacontract in `types.ts` is leidend. Past de echte API daar niet op,
  dan passen we de **adapter** aan — nooit de componenten.
- Componenten importeren **alleen** types uit `src/lib/catalog/types.ts`.
- Alle Tyre24-calls lopen **server-side** door `tyre24-provider.ts`; de browser
  praat nooit rechtstreeks met Tyre24 (token is een secret, rate limit 100/min).
- Zonder `TYRE24_API_TOKEN` valt `getCatalogProvider()` terug op de mock.
  De site moet altijd zonder token blijven werken.
- Nog geen Prisma-schema, en inkoop bij de groothandel (Tyre24 POST /order) blijft handwerk. Die call is fase 4 en mag nooit "even ter controle" gedraaid worden: hij plaatst een echte, factureerbare bestelling.
- Waar later serverwerk komt (ordercreatie, voorraadreservering):
  zet een functie in `src/lib/` met een `// TODO fase X` comment, geen halve implementatie.

## Wat de shop nu doet

Stand 2026-10-09. Handig bij het oppakken van werk; niet uitputtend.

| Onderdeel | Waar | Bijzonderheid |
|---|---|---|
| Hero in twee kolommen | `components/home/hero.tsx` | Links kentekenzoeker **én** merk/model-kiezer zichtbaar (geen tabs), rechts **de bandenmaatkiezer** (`TyreSizeForm`, GET naar /banden) — of, als er een actie loopt, de aanbiedingencarrousel mét daaronder de bandenmaat op één regel (`layout="compact"`). Het linkerpaneel is de primaire actie: oranje bovenrand, plaat over de volle breedte (64px hoog) met de knop eronder, dan een "of"-scheiding en pas daarna de kiezer. De bandenknop is daarom omlijnd (`submitStyle="secondary"`), geen tweede oranje vlak. De drie voordelen staan sinds 2026-11-23 **altijd** in een strook onder de hero (@docs/DECISIONS.md #36) |
| Categorieraster | `components/home/category-grid.tsx` | Vier tegels uit `lib/catalog/category-tiles.ts`, foto's beeldvullend bijgesneden. **Sinds 2026-10-13 CC0-foto's met de herkomst per bestand in `public/categorieen/BRONNEN.md`**; daarvóór stonden er iStock-previews van 612 px (@docs/DECISIONS.md #9). **Een tegel is een link, geen uitklappaneel** (winkelkeuze 2026-09-17): de categorieën staan als filterrij op de familiepagina zelf. Daarmee haalt de homepage ook geen vier categorielijsten meer op |
| Indeling homepage | `app/[locale]/page.tsx`, `components/home/` | Sinds 2026-11-23, afgezet tegen Autodoc en Winparts (@docs/DECISIONS.md #36): hero (kenteken), **8 fototegels met populaire onderdelen** (`popular-parts.tsx`; die wijzen sinds 2026-11-24 een eindgroep aan met `?deel=` en zoeken niet meer op naam — dat gaf schroeven in plaats van remschijven, @docs/DECISIONS.md #38), de vier familietegels, **bandenmaten en automerken naast elkaar**, beoordelingen, **twee productrijen — "Nu in de aanbieding" en banden in 205/55 R16** (niet meer één rij per familie: dat gaf live Duitstalige schroeven en velgen voor een Daewoo) en onderaan **lopende tekst** plus `Organization`/`WebSite`-markering (#35). Geen reclamebanner zolang er geen echte actie loopt. Geen van de blokken boven de productrijen kost een verzoek bij de leverancier. Hun teksten staan in `homeInfo`, niet in `home`: die laatste gaat mee naar de browser. **Sinds 2026-11-30** (@docs/DECISIONS.md #39): koppen in Barlow Condensed, een maatlijn (`ruled`) boven elk blok in plaats van kaders, de productgroepen als eigen band in de surfacekleur, **drie kolommen bandenmaten · automerken · fabrikanten** (`part-brands.tsx`, de gemeten acht uit de voettekst) en vier FAQ-vragen (`home-faq.tsx`) — letterlijk uit `faq.q`, **zonder `FAQPage`-markering**. Daarna (#40) **"Zo werkt het"** in drie stappen (`how-it-works.tsx`, zonder "gegarandeerd passend") en **"Onderhoud en APK"** (`maintenance-links.tsx`, 12 groepen via `?deel=`); fabrikanten pas vanaf `lg` |
| Header | `components/site-header.tsx` | Rij 1: logo, voertuigknop, zoekbalk, taal, thema, wagen. Rij 2: de vier families als **directe links** plus de twee uitklapmenu's Olie en Filters |
| Zoeken met suggesties | `components/search/` | Server Action, vanaf 3 tekens met 350 ms debounce; toont thumbnail, merk en prijs. **Elke aanroep raakt vier families, dus vier verzoeken bij de leverancier** — de duurste ingang van de winkel, en de debounce zit in de browser waar een script hem niet heeft. Daarom 30 per minuut en 300 per uur per bezoeker (@docs/DECISIONS.md #47) |
| Voertuig opgeven | `components/vehicle/` | Kenteken of merk/model/uitvoering; beide leveren een TecDoc-`carId` en dus passende onderdelen. De kiezer toont **één veld tegelijk**: de volgende stap verschijnt pas als de vorige beantwoord is (`vehicle-picker.tsx`). Drie grijze keuzelijsten naast elkaar lazen als een formulier en trokken de aandacht weg bij de kentekenzoeker. **Lukt het kenteken niet** (onbekend, onbereikbaar of na 6 s nog bezig), dan staat er een knop die naar de kiezer springt; een kenteken zonder zes tekens wordt al in de browser geweigerd (@docs/DECISIONS.md #41) |
| Mobiele navigatie | `components/bottom-nav.tsx` | Zwevende tabbalk; assortiment en autokiezer openen als paneel vanaf de onderkant |
| Voertuigbalk | `components/vehicle/vehicle-bar.tsx` | Mobiel, in de sticky header boven de zoekbalk: merk, model en motorregel van de gekozen auto. Tikken opent de autokiezer |
| Categorierijen | `components/catalog/group-list.tsx`, `lib/catalog/group-photos.ts` | Onderdelen per assemblagegroep, één rij per groep met beeld én het aantal artikelen. **Sinds 2026-10-12 een productfoto waar we er een hebben** (`MAIN_PHOTOS`, op verzoek van de eigenaar): 31 van de 35 hoofdgroepen, waarvan tien een foto lenen die al bij "meest gezocht" stond. De vier zonder houden het pictogram van de leverancier. **Blijft een groep leeg, zoek dan op naam en niet in de boom**: die hangt aan een `carId`, en zo kwamen Persluchtsysteem en Wielen/Banden er 2026-10-13 alsnog bij. **De koppeling gaat op naam, nooit op `assemblyGroupNodeId`**: die nummers verschuiven (@docs/DECISIONS.md #7). Alleen hoofdgroepen hébben een leverancierspictogram; heeft niemand in de lijst beeld, dan valt de beeldkolom weg |
| Platte categorieboom | `lib/catalog/wearparts-provider.ts` | `partLeafGroups()` slaat tussenniveaus over en verbergt lege takken: van vier klikken naar twee. Tellen kan alleen op eindgroepen — een groep met subgroepen geeft HTTP 500 |
| Olie en Filters | `lib/catalog/quick-links.ts`, `components/catalog/actions.ts` | De enige twee uitklapmenu's die er nog zijn, en met reden: hun subgroepen hangen aan de gekozen auto (Citroën C3 heeft er zeven onder `Filter`, McLaren 720S twee) en bestaan niet als pagina. **Ook de hoofdgroep zelf komt uit die boom, op naam**: als vast nummer wees `filter-542` op een VW Polo naar niets en gaf de knop een 404 (@docs/DECISIONS.md #7). Zonder auto wijst de kop naar de onderdelenpagina in plaats van naar een gok. Mobiel staan ze als directe link bovenaan het assortimentspaneel |
| Soort boven toebehoren | `wearparts.ts` → `genericArticleId` | Een eindgroep toont standaard alleen waar hij over gaat. "Oliefilter" bevat 125 artikelen waarvan 65 filters; de rest waren afsluitschroeven en afdichtringen, die bovenaan stonden. `defaultGenericArticleId` van de groep filtert; "alles tonen" haalt het filter eraf |
| Bandenmaatkiezer | `components/tyres/tyre-size-picker.tsx`, `tyre-size-form.tsx` | Breedte/hoogte/diameter + seizoen als GET-formulier; maat in de URL. Zoeklogica in `lib/catalog/tyre-size.ts`. **De tekening van de flank volgt de keuze**: wat de klant kiest staat wit op de band, een leeg vak wordt —— en zonder keuze staat er grijs het voorbeeld 205/55 R16. Daarvoor is het formulier een clientcomponent; het blijft wel een gewoon GET-formulier dat zonder JavaScript werkt |
| Contact | `app/[locale]/contact/page.tsx`, `components/contact/` | Gegevens en formulier naast elkaar. Het formulier gaat via een Server Action naar `info@caroparts.nl` (SMTP, `lib/mail.ts`); het adres staat er ook als gewone mailto-link naast. Honeypot tegen bots, vijf berichten per uur per afzender. `pnpm mail:check` test de SMTP-instellingen los van de site. Zonder de vier `SMTP_*`-variabelen meldt het formulier eerlijk dat het niet lukt — nooit een valse "verzonden" |
| Veelgestelde vragen | `app/[locale]/faq/page.tsx`, `components/faq-list.tsx` | Negen vragen in drie blokken, met `FAQPage`-markering. Elke familiepagina heeft er drie eigen onderaan, als gewone tekst |
| Categorieslugs | `lib/catalog/category-labels.ts` | Nederlandse slug per categorie, bevroren lijst. De leverancier schrijft toebehoren in het Duits; oude URL's krijgen een 308 via `proxy.ts` |
| Sitemap en robots | `app/sitemap.ts`, `app/robots.ts` | Home, families, categorieën en de statische pagina's, in twee talen met `hreflang`. Producten staan er bewust niet in |
| Deelkaart | `app/[locale]/opengraph-image.tsx` | Open Graph-beeld voor WhatsApp en social. Productpagina's zetten hun eigen foto; de rest krijgt deze merkkaart |
| Gestructureerde data | `components/json-ld.tsx`, `lib/site.ts` | `Product` op de productpagina, `BreadcrumbList` op categorie en product — ook op de onderdelencategorie. Open Graph via `socialMetadata()` |
| Productomschrijving | `lib/catalog/product-description.ts` | Drie tot vier zinnen uit de eigen velden van het artikel (merk, soort, eerste twee attributen, OE-nummer, verzending). Dezelfde tekst staat op de pagina én in de JSON-LD. Geen verkooppraat: elke zin die geen veld heeft valt weg |
| Laadschermen | `loading.tsx` per route, `<Suspense>` in de pagina | **Geen** `loading.tsx` op `/[locale]`: die liet elke pagina — ook de winkelwagen en de FAQ — met een productraster-skelet beginnen, en maakte van elke 404 een status 200. Kop, formulier en uitlegtekst staan nu meteen in de HTML; alleen wat de leverancier moet leveren streamt na |
| Echte 404 | `[family]/layout.tsx`, `[family]/[category]/layout.tsx` | Een layout staat bóven de Suspense-grens en kan de status dus nog zetten. Gekeurd wordt alleen wat synchroon kan: de familieslug, en bij onderdelen of de categorieslug een id draagt. Een onbekende categorie bij banden vraagt een API-call en blijft daarom 200 |
| Bestellen en betalen | `components/checkout/`, `lib/payments/`, `lib/orders/` | De klant betaalt via Stripe Checkout. Bedragen worden bij het starten van de betaling **opnieuw uitgerekend** uit de catalogus — de wagen staat in localStorage en is aanpasbaar. Bevestiging komt van de webhook, nooit van de terugkeer in de browser |
| Welke betaaldienst | `lib/payments/` | **Stripe, en alleen Stripe.** Mollie wees de aanvraag 2026-10-09 definitief af en is diezelfde dag uit de code gehaald (@docs/DECISIONS.md #30). Wat bleef is de naad: de winkel praat met **vijf bewerkingen** en kent de dienst erachter niet — die wissel kostte een dag, een volgende kost één bestand. Stripe draait op Checkout (gehost), met `fetch` en zonder pakket; zie @docs/STRIPE.md. **Bestellingen van vóór die datum dragen een Mollie-kenmerk (`tr_…`) en zijn niet meer op te zoeken**; terugbetalen kan voor die alleen nog in het Mollie-dashboard, en het paneel zegt dat ook |
| Kan er betaald worden? | `lib/payments/index.ts`, `app/beheer/page.tsx`, afrekenpagina | Een sleutel die werkt is niet hetzelfde als een account dat betalingen aanneemt: bij Mollie stond na de naamswijziging bij de KvK **elke methode op `pending-boarding`** en lag het afrekenen twee weken stil zonder melding (@docs/DECISIONS.md #29). Bij Stripe heet datzelfde `charges_enabled: false`. Eén goedkope aanroep (`GET /account`), vijf minuten gecacht, gooit nooit. Het paneel zet er een rode melding bij voor iedereen; het afrekenscherm zegt het **vóórdat** de klant zijn gegevens invult en zet de betaalknop uit |
| Na de betaling | `lib/orders/settle.ts`, `lib/orders/notify.ts` | Eén afhandeling voor webhook én terugkeerpagina, met `notifiedAt` tegen dubbele mail. Twee mails met dezelfde PDF. De klant krijgt een **opgemaakte HTML-mail** in de huisstijl (`lib/orders/customer-mail.ts`) met het logo als bijlage via `cid:` — geen SVG en geen webfont, want Gmail gooit beide weg — en een kale tekstversie ernaast. De beheerder krijgt een werkbriefje (`lib/orders/admin-mail.ts`): een **echte tabel** met aantal, product, artikelnummer, OE-nummer en catalogus, zodat hij direct bij de leverancier kan bestellen. Uitgevulde kolommen in platte tekst waren dat niet meer zodra de mail ook HTML bevat — dan zet de client hem in een proportioneel lettertype. Die tekstversie gaat nog wel als alternatief mee. Beide mails zijn te bekijken zonder te bestellen: `/api/dev/order-mail?ref=<nummer>`, `&view=beheer` voor het inkoopbriefje en `&view=pdf` voor de bijlage. De terugkeerpagina toont de hele bestelling: ordernummer, **factuurnummer**, verwachte leverdatum en de artikelen met aantal en bedrag — alles uit dezelfde bevroren momentopname als de factuur en de mail |
| Orderopslag | `lib/orders/store.ts`, `lib/db/client.ts` | MySQL bij Hostinger (@docs/DECISIONS.md #13). Dezelfde drie functies als toen het JSON-bestanden waren, dus de rest van de winkel merkt er niets van. Schema in `db/migrations/`, toepassen met `pnpm db:migrate --write` en nakijken met `pnpm db:check`. **Migraties voegen alleen toe**: terugdraaien kan niet, want DDL sluit elke transactie stilletjes af (@docs/DECISIONS.md #25) |
| Eigen prijzen | `lib/prices/markup.ts`, `app/beheer/prijzen/` | De beheerder zet zelf een **opslag op de inkoopprijs** per groep: hele winkel, productgroep, categorie, soort onderdeel of één artikel. De smalste regel wint, stapelen doen ze nooit. **Zonder regel staat de adviesprijs van de leverancier er onaangeroerd** — precies het bedrag van Alzura, zonder ondergrens die hem omhoog duwt en zonder btw eroverheen, want `evp` is bij hen al bruto (BESLIST 2026-09-19 door de eigenaar; zie @docs/DECISIONS.md #5). Een leeg veld mag de winkel ook niet ineens op inkoopprijs zetten; daarom is een lege tabel niet hetzelfde als 0% opslag. GEMETEN: dezelfde band kost € 38,00 met de adviesprijs en € 27,14 met 10% opslag, dus dit is een grote knop. Bij onderdelen hangt de regel aan het **TecDoc-soortnummer** en niet aan de categorie: die ontbreekt bij een zoekresultaat, en dan zou het afrekenen een ander bedrag uitrekenen dan de klant zag. Het rekenwerk voor het formulier staat in `markup-math.ts` zonder database eromheen — `markup.ts` importeren trok de MySQL-driver de browserbundel in (@docs/DECISIONS.md #17) |
| Beoordelingen | `lib/reviews/`, `app/[locale]/reviews/`, `app/beheer/beoordelingen/` | Eén uitnodiging per bestelling, zeven dagen na de inkoop of anders veertien dagen na betaling; de link werkt één keer. Het paneel toont welke bestellingen nog wachten en op welke datum ze vanzelf gaan, met **per bestelling** een knop die de wachttermijn overslaat — de knop "Nu uitnodigen" daarnaast slaat alleen de dagclaim over en verstuurt dus alleen wat tóch al aan de beurt was (@docs/DECISIONS.md #18, 2026-09-25). Die lijst toont geen naam of mailadres: marketing mag deze pagina openen. Twee cijfers (webshop en bestelling) plus optioneel een cijfer per artikel. De artikelen komen uit de bestelling zelf, niet uit het formulier — dát is wat "geverifieerde aankoop" waarmaakt. **Een beoordeling verschijnt meteen en verbergen kan alleen mét reden**, die in de database én het logboek komt: negatieve beoordelingen wegfilteren is een oneerlijke handelspraktijk. Antwoorden is het gereedschap bij een klacht. `aggregateRating` staat er pas zodra er echte beoordelingen zijn (@docs/DECISIONS.md #18) |
| Track & trace versturen | `app/beheer/verzending/`, `lib/orders/tracking.ts`, `lib/orders/tracking-mail.ts` | De beheerder zet per betaalde bestelling een vervoerder en een code **of** de hele link van de vervoerder; de klant krijgt een mail in de taal waarin hij bestelde. Bij een kale barcode bouwen wij de link (PostNL wil code + land + postcode, en die staan op de bestelling); bij "andere vervoerder" krijgt de klant de code zonder knop — een volglink verzinnen levert een 404 bij de vervoerder op. Het formulier toont de link terwijl je typt, en **de volgorde is mail eerst, aftekenen daarna**: `tracking_sent_at` is wat het scherm leest, niet de code (@docs/DECISIONS.md #33). Alleen betaalde bestellingen, en een tweede bericht vraagt een bevestiging. Bekijken zonder versturen: `/api/dev/order-mail?ref=<nummer>&view=verzending` |
| Retourneren | `lib/returns/`, `app/[locale]/returns/`, `app/beheer/retouren/` | De klant meldt zijn retour aan op `/nl/retour`, per artikel en met een reden, en krijgt meteen een retournummer `RET-…`. **Controleren of een bestelling bestaat en betaald is kan, maar nooit op het ordernummer alleen**: dat kenmerk is te raden, dus het gaat op ordernummer + mailadres, of op het toegangsteken uit de bevestigingsmail (@docs/DECISIONS.md #20). Klopt het paar niet, dan één neutrale melding. De verzendkosten gaan alleen mee terug als de héle bestelling terugkomt, en een kortingscode wordt naar rato verrekend. In `/beheer/retouren` zijn het drie stappen: aangemeld → pakket ontvangen → terugbetaald, die laatste via een terugbetaling op de oorspronkelijke betaling — geen IBAN uitvragen, geen bankgegevens bewaren. Dat is de enige knop in het paneel die geld verplaatst, dus met een bevestiging én het bedrag erbij; een bedrag buiten bereik wordt geweigerd en niet afgekapt, en wat er in de database komt is wat **de betaaldienst** zegt te hebben teruggeboekt, niet wat het formulier vroeg. **Twee aanvragen tegelijk kunnen geen twee retouren maken**: `createReturn()` zet er een `SELECT … FOR UPDATE` op de orderrij omheen, want een unieke sleutel kon hier niet — MariaDB weigert elke uitdrukking in een gegenereerde kolom (@docs/DECISIONS.md #20) |
| Kortingen op artikelen | `lib/discounts/rules.ts`, `lib/pricing.ts`, `app/beheer/kortingen/` | Een regel wijst een productgroep, categorie of artikel aan met een percentage en een looptijd. De korting wordt berekend **in de adapter**, vlak achter `consumerPriceCents()` — alleen daar is de inkoopprijs nog bekend, en zonder die waarde valt de ondergrens niet te bewaken. GEMETEN: bij 70% gevraagd komt er 30–33% uit, want de ondergrens gaat voor. Waar die ondergrens ligt hangt aan **Eigen prijzen**: mét een opslag is de inkoopprijs de bodem (bij 10% opslag past hoogstens 9% korting), zonder opslag is het 25% marge op de inkoopprijs, en de adviesprijs zelf als die lager ligt. De regels staan een minuut in het geheugen, want ze worden bij élke productweergave geraadpleegd; het paneel wist die cache na een wijziging. In het formulier is niets meer over te typen: productgroep en categorie zijn keuzelijsten uit dezelfde bron als de winkel, en een artikelnummer (of een geplakte productlink) wordt opgezocht en met naam teruggemeld — een tikfout leverde eerder een regel op die stil niets deed |
| Aanbiedingen | `lib/discounts/offers.ts`, `components/offers/offer-carousel.tsx`, `app/[locale]/offers/` | Lopen er acties, dan vervangt een doorschuivende carrousel de bannerkolom van de hero en verhuizen de drie voordelen naar een strook eronder; loopt er niets, dan blijft de banner staan. Alle dia's staan in de HTML (dit is de LCP), met een pauzeknop, stilstand bij muis en toetsenbord en géén beweging bij `prefers-reduced-motion` — alle drie GEMETEN. De lijst werkt andersom dan de rest van de winkel: van regel naar artikelen, dus hij kost API-verkeer en blijft een kwartier in het geheugen staan. Een dia is een artikel **óf een aankondiging**: onderdelen zijn niet als lijst op te vragen zonder gekozen auto, dus een actie op die groep (of op één soort) wordt een dia met de familiefoto en een knop naar de autokeuze — met `?auto=` erin zodra de klant er een gekozen heeft. Daar staat "tot" bij het percentage, want de marge-ondergrens kan een korting per artikel kleiner maken (@docs/DECISIONS.md #14) |
| Prijsgeschiedenis | `lib/prices/`, `db/migrations/0004_job_runs.sql` | Eén keer per dag de prijs wegschrijven van artikelen die in een actie zitten of er binnen 35 dagen in gaan. **Een actie op een productgroep meet sinds 2026-11-30 álle categorieën daarvan**, zes tegelijk; daarvoor was dat alleen de eerste en kreeg 5% van de banden een van-prijs (@docs/DECISIONS.md #44). GEMETEN: banden 30.166 artikelen in 61 verzoeken, toebehoren 32.244 in 65, één categorie 1.573 in 4. Geen actie = nul verzoeken. Drie dingen kunnen hem starten (cron-taak, de klok in de server, de knop in het paneel) en ze claimen allemaal dezelfde dag in `job_runs`; er draait er precies één. Ouder dan 40 dagen gaat weg. **Elke pagina gaat meteen de database in** (`writePage`), en na elke categorie komt er een tussenstand in `job_runs`; schreef hij pas aan het eind, dan leverde een afgebroken ronde vier nachten lang niets op terwijl de catalogus wél was opgevraagd — en dát is wat de groothandel in rekening bracht (@docs/DECISIONS.md #45). Het formulier in `/beheer/kortingen` zegt daarom vooraf hoeveel artikelen een actie per nacht kost (`lib/prices/measure-cost.ts`) |
| Van/voor-prijs | `lib/prices/references.ts`, `components/old-price.tsx` | De doorgestreepte prijs is **de laagste prijs van de dertig dagen vóór de startdatum van de actie**, niet vóór vandaag. Dat onderscheid is het hele punt: telde je tot vandaag, dan zit de actieprijs zelf in het venster en verschijnt er nooit een van-prijs (dat stond er eerst zo in, gevonden bij het narekenen). Gevolg voor de beheerder: **plan een actie een maand vooruit en de van-prijs mag; begin je hem vandaag, dan alleen het percentage.** Zonder dertig gemeten dagen blijft `listPriceCents` leeg en toont de winkel niets |
| Kortingsvlag | `components/discount-badge.tsx` | "-15%" op de productkaart, de productpagina en in de carrousel. Bewust zónder doorgestreepte van-prijs: die mag pas met dertig dagen prijsgeschiedenis (@docs/DECISIONS.md #14) |
| Kortingscodes | `lib/discounts/codes.ts`, `app/beheer/kortingscodes/`, `components/checkout/discount-code-field.tsx` | Percentage, minimumbedrag, looptijd, optioneel een maximum en "één keer per klant". Drie regels die geld raken: het minimum kijkt naar de artikelen (niet naar verzendkosten), de code geldt **niet** op artikelen die al in de aanbieding zijn, en de gratis-verzendgrens kijkt naar het bedrag ná de korting — met één uitzondering, want een kleine korting mag een bestelling niet duurder maken (GEMETEN: 5% op € 100 werd anders € 102,45). "Eén keer per klant" hangt aan een unieke sleutel in de database, niet aan een controle in code, en wordt pas afgetekend als er betaald is. Het rekenwerk staat in `code-base.ts` zonder database eromheen: het besteloverzicht in de browser moet hetzelfde bedrag uitrekenen als de server, en `codes.ts` importeren trok de MySQL-driver de bundel in |
| Facturen zoeken en splitsen | `app/beheer/facturen/page.tsx`, `app/beheer/page.tsx` | Zoeken op **factuurnummer, ordernummer, naam, mailadres of bedrag** (`37,71` — altijd euro's, zie `centsFromSearch`), plus een splitsing per jaar en per maand op beide schermen. De filters staan in de **URL** zodat de lijst deelbaar is en de terugknop werkt; een onbekend jaar valt terug op het nieuwste in plaats van te klagen. Jaren én maanden komen uit **één** query (`invoiceBreakdown` + `totalsByYear`), niet uit twee (@docs/DECISIONS.md #31) |
| Facturen | `lib/invoices/store.ts`, `app/beheer/facturen/` | Het nummer (`2026-0001`) wordt toegekend zodra de betaling binnen is, nooit bij het aanmaken: een afgebroken betaling zou anders een gat in de reeks slaan. Uit een tellerrij met `SELECT … FOR UPDATE` binnen dezelfde transactie, plus een unieke sleutel op (bestelling, soort) — GEMETEN: vijf gelijktijdige aanroepen gaven één nummer. De PDF wordt opnieuw getekend uit de bevroren momentopname, niet uit de catalogus van vandaag |
| Rollen in het paneel | `lib/admin/roles.ts`, `db/migrations/0007` | Drie rollen: **eigenaar** (alles), **boekhouder** (facturen en omzet), **marketing** (beoordelingen, kortingen, kortingscodes). De matrix staat alleen in `roles.ts`. `requirePermission()` hoort in de pagina **én** in elke Server Action — een actie is een eigen ingang. Prijzen en Beheerders blijven bij de eigenaar: het eerste zet de hele winkel om, het tweede kan rechten uitdelen. De laatste eigenaar kan niet gedegradeerd of uitgeschakeld worden. Klantgegevens worden niet opgehaald voor wie ze niet mag zien, dus niet alleen verborgen (@docs/DECISIONS.md #19) |
| Beheerpaneel | `app/beheer/`, `lib/admin/` | Buiten `[locale]`, dus niet tweetalig en met een eigen wortel-layout; op noindex en uit `robots.ts`. Inloggen vraagt mailadres, wachtwoord én de code uit een authenticator-app in één formulier — een tweetrapsscherm zou een half-ingelogde toestand vragen. Wachtwoorden met scrypt uit `node:crypto` (geen native module: die viel bij de deploy al eens om), het 2FA-geheim versleuteld met `ADMIN_TOTP_KEY`. De eerste beheerder komt uit `/beheer/setup`, die zichzelf sluit zodra er één is |
| Footer | `components/site-footer.tsx`, `lib/footer-links.ts` | Vijf kolommen: klantenservice, assortiment, automerken, fabrikanten en veelgezochte onderdelen, daaronder betaalmethodes en vervoerders. **Elke link is gemeten**: merken en zoektermen die niets opleveren staan er niet in (Citroën gaf drie artikelen en is eruit). Bij de **merken** is het label de zoekterm en blijft het in beide talen Nederlands; de **onderdelen** wijzen sinds 2026-11-24 een groep aan (`?deel=`) en zijn daarom wél vertaald (@docs/DECISIONS.md #38) |
| Betaalmethodes | `public/betaalmethodes/`, `lib/payment-methods.ts` | De footer toont alleen nog het officiële merkbeeld van iDEAL/Wero, onbewerkt en zonder tegel. **Het Mollie-blok is 2026-10-09 weg**: het logo van een dienst die je niet gebruikt is een onwaarheid tegenover de klant. Een "Powered by Stripe"-badge komt er pas als het officiële bestand er is — zelf natekenen mag van geen enkele merkkit. `payment-methods.ts` is **sinds 2026-11-30 bevestigd**: iDEAL, creditcard, Apple Pay en Google Pay, en Stripe staat live (@docs/DECISIONS.md #43). Zie `public/betaalmethodes/LEESMIJ.md` |
| Passendheid op de productpagina | `components/vehicle/fitment-badge.tsx`, `components/vehicle/fitment-actions.ts` | Groen "past op jouw auto", rood "past niet", of oranje "controleer de passing" — nooit een gok. De controle is één Wearparts-call en werkt **alleen** met kenteken-auto én assemblagegroep samen; met `carId` alleen filtert de API niet en zou álles passen (@docs/api/WEARPARTS.md). Zonder auto staat het kentekenveld er meteen bij. Alleen bij onderdelen: een band past op een maat, niet op een carId |
| Zwevende koopbalk | `components/cart/sticky-buy-bar.tsx` | Onder lg, zodra het koopblok uit beeld scrolt. Zweeft bóven de tabbalk in plaats van eroverheen; op 375px vervalt de artikelnaam, want die staat als kop op dezelfde pagina |
| Leverdatum | `lib/catalog/delivery.ts`, `components/catalog/delivery-on-request.tsx`, `components/cart/use-cart-delivery.ts` | **Staat sinds 2026-12-10 UIT** — `SUPPLIER_DELIVERY_DATES = false`, tijdelijke winkelkeuze van de eigenaar (@docs/DECISIONS.md #49). Overal staat nu de vaste termijn van 2 tot 3 werkdagen: productpagina, wagen, afrekenen, statuspagina, mail én factuur. **Bestellingen van vóór die dag houden hun bevroren datum** (11 van de 15). Eén regel om en opnieuw bouwen zet alles terug; de knop, de Server Action, het dagbudget en de rem blijven er met opzet voor staan. Hoe het dán werkt: **op de productpagina pas na een klik** (#47) — dit is de enige aanroep waar de groothandel per verzoek voor rekent, één cent, en een crawler drukt niet op een knop. De groothandel bezorgt rechtstreeks bij de klant, dus zijn `estimatedDelivery` **is** de datum van de klant — onveranderd overgenomen sinds 2026-10-09; de werkdag die er eerst bij kwam is eraf (@docs/DECISIONS.md #27). Van **dezelfde** groothandel als de prijs (`part.sellerId`). Valt er niets op te halen, dan staat er niets — een levertijd is een toezegging (@docs/DECISIONS.md #27). Bij het afrekenen wordt hij **bevroren** op het orderdocument (`deliveryExpected`), zodat de factuur, de bevestigingsmail en de statuspagina dezelfde dag noemen als wat de klant zag — die lezen het veld en bellen de leverancier niet opnieuw |
| Voorraad | `lib/catalog/tyre24-provider.ts` (`sellableOffer`), `lib/catalog/wearparts-provider.ts`, `lib/cart/stock.ts` | **Voorraad en prijs komen altijd van dezelfde groothandel**: de goedkoopste mét voorraad. Het veld `item.stock` van de Products-API is géén bruikbare voorraad — GEMETEN 2026-10-01 over 605 artikelen (@docs/DECISIONS.md #22). Het aantal in de winkelwagen is daarop begrensd, en het afrekenen weigert een wagen die eroverheen gaat; stilletjes verlagen mag niet, want de klant zag een andere bestelling. De plusknop in de wagen is daarom `aria-disabled` en niet `disabled`: zo kan hij bij een klik nog zeggen waarom hij stopt |
| Bots aan de poort | `proxy.ts`, `lib/edge/`, `lib/catalog/budget.ts`, `lib/catalog/throttle.ts` | Zes lagen na de botaanval van 8-9 december (60,3k verzoeken in 24 uur, @docs/DECISIONS.md #47). De poort weert scrapers, laat alleen Nederland binnen — **zoekmachines uitgezonderd, anders verdwijnt de winkel uit Google** — en remt per IP op 100 per minuut en 1.500 per uur voor paginaladingen en acties; **achtergrondverzoeken van `next/link` (GET zonder `text/html`) tellen apart** op 300 per minuut en 3.000 per uur, want één paginalading gaf er ~32 (@docs/DECISIONS.md #50). **Maar de poort is niet wat de kosten begrenst**: die telt in het geheugen en begint bij elke herstart opnieuw. Dat doet het **dagbudget** in `budget.ts`: 400 betaalde aanroepen (€ 4,00) per dag, geteld in `stats_daily` dus bestand tegen een herstart, en zichtbaar op het dashboard. Is het op, dan toont de winkel geen leverdatum meer en werkt de rest gewoon door. **Haal `api` of `beheer` niet uit de `matcher`**: dan sluit je de cron-taak of de eigenaar buiten. **En de poort telt pagináverzoeken, niet leveranciersaanroepen** — één zoekopdracht is er vier. Daarom ligt er een **plafond** van 80 aanroepen per minuut voor de hele winkel in `throttle.ts`, op de twee plekken waar élke aanroep langskomt (`apiGet` en `wearparts.get`); daarmee kan de limiet van 100/min van de leverancier niet meer overschreden worden, ook niet door een botnet. Een antwoord uit de cache van Next telt niet mee (herkend aan de duur), anders remde het plafond op verkeer dat de leverancier nooit bereikt. **Elke Server Action die de leverancier raakt heeft een eigen rem**; zet je er een bij, geef hem er dan ook een |
| Bezoekcijfers | `lib/stats/`, `app/api/stats/`, `components/stats/page-beacon.tsx` | Eigen tellers in plaats van een analysedienst: geen cookie, geen vingerafdruk, geen derde partij — en dus geen toestemmingsbanner (@docs/DECISIONS.md #24). Een bezoek is een paginaweergave zonder verwijzer van onze eigen site. `betaald` komt uit `orders` en niet uit een teller. **Tellen mag nooit een verzoek laten mislukken**: `bump()` vangt zijn eigen fout af, en valt de database weg dan verdwijnt alleen het blok van het dashboard |
| Koopblok | productpagina, `components/trust-badges.tsx` | Prijs, voorraad en verzendkosten in één omlijnd vlak, daaronder de knop over de volle breedte (h-14) met de aantalkiezer eronder, en daaronder betalen/btw/retour. Verzendkosten en bedenktijd staan niet meer óók onderaan de pagina |
| Meest gezocht | `lib/catalog/quick-links.ts`, `components/catalog/group-list.tsx`, `components/catalog/group-icon.tsx` | Rij met de gangbare onderhoudsdelen boven het categorierooster — de vier filtersoorten, remblok en remschijf, motorolie, rem- en koelvloeistof, accu, wisserblad, bougie, schokdemper — met het aantal artikelen voor die auto en een eigen lijntekening ervoor. Het zijn **eindgroepen**, dus één klik naar de artikelen, nooit naar een tussenscherm. **De groepen worden op naam opgezocht in de boom van die auto, niet op nummer** (@docs/DECISIONS.md #7, 2026-09-25): de `assemblyGroupNodeId`s die hier stonden wezen tien van de elf keer naar de verkeerde groep, en dat viel niet op omdat de boom een dag gecacht staat. Of de groep bestáát verschilt per auto — niet elke auto heeft een distributieriem. Kost geen extra boom-call: zelfde gecachte `/category` als het rooster, en beide tellen in één batch. **Sinds 2026-10-11 met een productfoto van 64px** uit `public/onderdelen/` (`lib/catalog/group-photos.ts`), op verzoek van de eigenaar — het zijn de foto's van de groothandel, dus geen licentievraag (@docs/DECISIONS.md #9). Alle veertien hebben er een; de lijntekeningen in `currentColor` blijven staan als terugval voor een groep die erbij komt, want de leverancier levert bij eindgroepen géén beeld. De schokdemper was alleen via de **categoriepagina van de winkel** te vinden: dezelfde knoop gaf via een rechtstreekse API-vraag nul artikelen (@docs/DECISIONS.md #9) |
| Onderdeeltegels | `lib/footer-links.ts`, `components/home/popular-parts.tsx`, `[family]/page.tsx` | Acht tegels op de homepage en hetzelfde rijtje in de voettekst. **Ze wijzen een eindgroep aan, geen zoekterm**: `/nl/onderdelen?deel=remschijf` springt met een gekozen auto door naar de groep en vraagt er anders eerst één. GEMETEN 2026-11-24 waarom: zoeken op "Remschijf" gaf 0 van 12 raak (schroeven, dekplaten), en bij schokdemper en distributieriem zelfs 0 van 240 — bij de leverancier is dat niet af te vangen (@docs/DECISIONS.md #38). Kost geen verzoek extra: dezelfde gecachte boom als "meest gezocht" |
| Filters op de familiepagina | `app/[locale]/[family]/page.tsx` | Sinds 2026-10-12 staan merk en laadindex ook op `/nl/banden` zelf, en bij een maatzoekopdracht het merkfilter over de treffers. Daarvóór zag de klant pas filters nadat hij Auto/SUV had aangeklikt. Ze komen uit de **eerste** categorie, en dat is geen halve waarheid: het rijtje eronder kwam daar altijd al uit (`getParts` zonder categorie valt daarop terug). Kost geen verzoek extra — `FAMILY_GRID_SIZE` is gelijk aan `FILTER_SAMPLE_SIZE`, dus filters en artikelen delen één URL |
| Bandenmaat per categorie | `app/[locale]/[family]/[category]/page.tsx` | De maatkiezer staat ook op Offroad, Transporter en de rest. `/items` accepteert `search` óf `parentNodeId`, nooit allebei, dus met een maat zoeken we over de hele bandenarea en houden we over wat in déze categorie valt. De filters van de leverancier vervallen dan — die horen bij een categorie — en daarvoor in de plaats komt een **merkfilter geteld over de treffers zelf** (`lib/catalog/brand-facets.ts`, `components/tyres/tyre-brand-filter.tsx`), met echte aantallen achter elke naam |
| Velgmaatkiezer | `lib/catalog/wheel-size.ts`, `components/wheels/` | Diameter, breedte en steekcirkel uit de samengestelde leveranciersteksten ("5,5j*14", "4*100*54"). De keuze gaat terug naar precies die teksten, zodat het gewone filterpad hem gebruikt. Verminkte en omgedraaide waarden vallen af op plausibiliteitsgrenzen |
| Filters op eigenschap bij onderdelen | `lib/catalog/part-filters.ts`, @docs/DECISIONS.md #7 | **Overal waar de data het draagt** (winkelkeuze 2026-09-21; daarvoor stond het alleen bij motorolie aan). Welke filters verschijnen bepaalt de data en niet een lijst met groep-ids: dekking ≥ 35%, alleen tekstwaarden, 2 tot 8 waarden — merk en de bij naam bekende filters (viscositeit, inhoud) hebben géén bovengrens, want 77 merken op één pagina is normaal. GEMETEN: remschijven geven Merk, Remschijftype, Oppervlakte en Inbouwplaats (Vooras/Achteras); maatvoering en `Controleteken` vallen af. **De passing staat bovenaan, vóór het merk** (winkelkeuze 2026-11-01): `Inbouwplaats`, `Inbouwzijde` en `Aspositie` eerst, dan merk, dan de rest — op de **kop** gesorteerd en niet op het nummer, want `Inbouwplaats` bestaat onder vijf attribuut-ids (@docs/DECISIONS.md #7). **Elke groep meldt hoeveel artikelen de eigenschap niet hebben**, want filteren verbergt ze — dát was de reden dat de filters er ooit uit gingen. Het filteren gebeurt in de shop en niet bij de leverancier: viscositeit zit onder twee attribuut-ids waarvan er één niet in de facetten voorkomt. Let op de kosten: een categorie haalt 300 artikelen op (2,4–4,0 MB) en dat past niet in de cache van Next, dus de provider houdt hoogstens drie lijsten vijf minuten in het geheugen |
| Adres automatisch invullen | `lib/address/postcode-data.ts`, `components/checkout/address-actions.ts` | Postcode + huisnummer → straat en plaats, via gratis-postcodedata.nl (geen sleutel nodig). De vraag loopt via een Server Action, dus de klant geeft zijn IP en adres niet aan een derde. Valt de dienst weg, dan vult de klant de velden gewoon zelf — het is een gemak, geen voorwaarde. Zie `docs/api/POSTCODE.md` |
| Meer laden | `components/load-more.tsx` | Eén knop voor alle productlijsten. Het aantal blijft in de URL (`?toon=40`), maar mét `scroll={false}`: zonder dat sprong de pagina terug naar boven en moest de klant langs de twintig artikelen die hij al gezien had. `useLinkStatus` toont "Bezig met laden…" tijdens het ophalen |
| Genummerde pagina's | `components/pagination.tsx`, `[family]/[category]/page.tsx` | `?pagina=N` onder de kale categorielijst, met eigen artikelen, canonical en titel. **De weg voor de crawler**: `?toon=` staat op disallow, dus zonder dit zag Google twintig producten per categorie. Hoogstens 50 pagina's (`MAX_PAGES`), want elke pagina is een verzoek bij de leverancier. Niet bij onderdelen (die hangen aan een auto) en niet met een filter of maat erop (@docs/DECISIONS.md #35) |
| Bandenmaatpagina's | `lib/catalog/popular-tyre-sizes.ts`, `components/tyres/popular-tyre-sizes.tsx` | Twaalf gangbare maten als link op de homepage en `/banden` en in de sitemap. `/nl/banden?breedte=205&hoogte=55&diameter=16` krijgt een eigen titel ("205/55 R16 banden kopen"), `<h1>` en canonical mét de maat; seizoen en merk tellen niet mee. De lijst is een voornemen, geen meting. **Een seizoen zónder maat is wél een eigen pagina** — winter, zomer en all-season, alle drie gemeten (`SEASON_LANDINGS` in `lib/catalog/tyre-size.ts`): `/nl/banden?seizoen=winter` heet "Winterbanden kopen", met canonical mét het seizoen, een plek in de sitemap en in het warmrondje — koud kosten die zoekopdrachten 14 tot 24 seconden. **Onder de populaire maten staat de link van het seizoen van nu** (oktober t/m maart winter, anders zomer) met all-season ernaast; daarom staat de homepage op `revalidate = 86400` (@docs/DECISIONS.md #36) |
| Over CaroParts en gidsen | `app/[locale]/about/`, `app/[locale]/guides/`, `lib/guides.ts` | `/nl/over-caroparts` zegt wie de winkel is en hoe hij werkt, zonder naam van de eigenaar en zonder adres. `/nl/gids/<onderwerp>` beantwoordt één zoekvraag (bandenmaat aflezen, winterbanden, motorolie kiezen) en eindigt bij de maatkiezer of de autokeuze. Een productpagina toont de gids die over dát artikel gaat (`guidesForPart`: band, winterband, motorolie via soortnummer 3224 in `Part.kinds`). **De gidsslug is per taal anders**, en de taalknop vertaalt hem net als de familieslug. Gekozen in plaats van vergelijkingspagina's met Autodoc/Winparts (@docs/DECISIONS.md #37) |
| Filteren springt niet | `components/product-filters.tsx`, `parts-category-page.tsx` | **`scroll={false}` hoort op élke filterlink.** Een filter is hier een `<Link>`, dus een navigatie, en Next scrolt dan naar boven — de klant stond na elke klik weer bij de kop in plaats van in zijn filterlijst, op mobiel zelfs buiten het uitklappaneel. Gemeld door de eigenaar 2026-10-12. De categorieknoppen en het kruimelpad houden de sprong wél: dat zijn andere pagina's. **De merkenrij in tegels (`brand-tiles.tsx`) is 2026-11-01 verwijderd**: die zette het merkfilter een tweede keer op dezelfde pagina (@docs/DECISIONS.md #28) |
| Productkaart | `components/product-card.tsx` | Kaal gehouden: beeld, naam, artikelnummer, voorraadbadge, prijs, twee icoonknoppen |
| Auto kiezen op /mijn-auto | `app/[locale]/my-car/page.tsx` | De kentekenzoeker én de merk/model/uitvoering-kiezer staan bovenaan die pagina. Zonder dat was het een doodlopende weg: wie via de merkenlijst in de voettekst binnenkwam (`?merk=Audi`) kreeg alleen een zoekopdracht op naam, dus geen `carId` en geen passendheidscontrole. Beide routes komen uit op `/nl/onderdelen?auto=<carId>` |
| Privacy | `app/[locale]/privacy/page.tsx`, @docs/PRIVACY.md | **Twee tabellen, twee vragen.** Wat er op het apparaat van de bezoeker staat bepaalt of er een cookiebanner moet komen (Telecommunicatiewet); wat er op onze server staat bepaalt wat de verklaring moet vermelden (AVG). Verandert `db/migrations/`, dan moeten `SERVER_ITEMS`, `privacy.server.*` in beide talen én `privacy.lastUpdated` mee. **Sinds 2026-10-14 staat er een strook onderaan de winkel** (`components/cookie-notice.tsx`) die vertelt wat er op het apparaat komt — hij **vraagt niets**, want wat de bezoeker hier zou weigeren is zijn eigen winkelwagen. Geen toestemmingsbanner dus; komt er ooit een derde partij in de browser, dan moet die er alsnog komen mét voorafgaande blokkering (@docs/DECISIONS.md #16) |

**Fitment werkt** sinds 2026-09-06: een kenteken gaat via de Wearparts-API naar
een TecDoc-voertuig-id, en daarmee toont `/nl/onderdelen?auto=<carId>` alleen
onderdelen die op die auto passen — zie @docs/api/WEARPARTS.md en
@docs/DECISIONS.md #6. `/nl/mijn-auto` blijft de zoekbrug op merk en model voor
velgen en toebehoren.

## Stack

- **Framework**: Next.js 16, App Router, TypeScript strict
- **Styling**: Tailwind CSS v4 met CSS-variabelen uit @docs/BRAND.md
- **i18n**: next-intl
- **Thema**: class-based dark mode, eigen implementatie (init-script in de
  layout + `theme-toggle.tsx`). next-themes is verwijderd: verlaten package,
  gaf een React 19-warning door zijn client-side geïnjecteerde script.
- **Package manager**: pnpm
- **Catalogus**: twee API's van dezelfde leverancier, met **elk een eigen token**.
  Banden, velgen en toebehoren komen uit **Products v1.3** (@docs/api/TYRE24.md,
  `TYRE24_API_TOKEN`); onderdelen uit **Wearparts v1.6** (@docs/api/WEARPARTS.md,
  `TYRE24_WEARPARTS_TOKEN`). Zod valideert alle API-responses aan de rand.
  Onderdelen hangen aan een gekozen auto: bladeren vereist een `carId`, zoeken
  op naam niet.
- **Kentekenzoeker**: overheid.io (RDW-voertuiggegevens) — zie @docs/api/OVERHEID-IO.md.
  Een kenteken is persoonsgegeven: nooit in een URL, nooit in een logregel.
- **Autokiezer zonder kenteken**: merk → model → uitvoering uit de
  Wearparts-boom, per stap opgehaald met een Server Action. Levert een
  `carId`, net als de kentekenzoeker. De eerder geoogste RDW-catalogus is
  2026-09-07 verwijderd: die gaf alleen merknamen en liep dus dood
  (@docs/api/VOERTUIGCATALOGUS.md beschrijft nog wel waarom RDW destijds
  boven de commerciële voertuig-API's won).
- Later: PostgreSQL + Prisma (fase 4)

Voeg geen libraries toe zonder te vragen. Geen state-manager, geen UI-kit.

**Altijd `pnpm`, nooit `npm`.** Een `npm install` hier maakt een
`package-lock.json` naast `pnpm-lock.yaml` en zet pakketten in de boom die
pnpm niet beheert; de twee lopen daarna uit elkaar. Dat is 2026-10-02 één keer
gebeurd (een pakket `migrate`, dat we niet gebruiken — het migratiescript
draait op `node:fs` en `mysql2`). `package-lock.json` staat bewust **niet** in
`.gitignore`: duikt hij op, dan hoor je dat in `git status` te zien in plaats
van stilletjes mee te slepen.

## Commands

```bash
pnpm dev          # http://localhost:3000
pnpm build        # moet slagen voor elke commit; bouwt met **webpack**,
                  # niet met Turbopack (@docs/DECISIONS.md #21)
# LET OP: `pnpm build` rendert pagina's voor en bélt daarbij de groothandel,
# die per opgevraagd artikel afrekent (@docs/DECISIONS.md #45). Wil je een
# volledige build zonder dat verkeer, zet dan een `.env.local` met lege
# `TYRE24_API_TOKEN` en `TYRE24_WEARPARTS_TOKEN` — dan bouwt hij op mockdata,
# inclusief het voorrenderen. Daarna weghalen (@docs/DECISIONS.md #46).
pnpm lint
pnpm typecheck    # tsc --noEmit
pnpm audit        # kwetsbaarheden; moet nul zijn (@docs/DECISIONS.md #23).
                  # LET OP: dit leest de npm-database en loopt dagen achter op
                  # GHSA. De scan van Hostinger meldde 2026-12-10 zeven
                  # adviezen die hier nul gaven, waaronder een SQL-injectie in
                  # mysql2. Meldt die scan iets dat de audit niet kent, toets
                  # het dan op de uitgiftedatum van het pakket en niet op het
                  # zwijgen van de audit (@docs/DECISIONS.md #48).
pnpm mail:check   # SMTP los van de site testen (--send stuurt een bericht)
pnpm stripe:check # test- of live-sleutel, `charges_enabled` en wat de
                  # verificatie nog vraagt; foutcode als er niet geïnd kan
                  # worden (@docs/STRIPE.md, @docs/DECISIONS.md #29)
pnpm catalog:check # werken de sleutels bij de leverancier nog? (@docs/DECISIONS.md #26)
pnpm messages:check # welke namespaces de browser krijgt; faalt als een
                  # clientcomponent er een opvraagt die niet meegaat (#34)
pnpm db:check     # verbinding en schema nakijken
pnpm db:migrate   # openstaande migraties tonen; --write voert ze uit (#25)
pnpm orders:migrate # JSON-bestellingen naar de database (--write om te doen)
# De terugkerende taken los aanroepen (cron-taak bij de hostingpartij): dit adres
# doet de beoordelingsuitnodigingen, het warmen van de catalogus EN de
# prijsmeting, dus één taak volstaat. Draai hem ook ná elke deploy: de
# fetch-cache is dan leeg en de eerste bezoeker van een categorie wacht
# anders zeven seconden (@docs/DECISIONS.md #32).
#   curl -fsS -H "Authorization: Bearer $CARO_JOB_TOKEN" https://caroparts.nl/api/jobs/prices
# Bedragen van een kortingscode narekenen zonder te betalen (alleen dev):
#   /api/dev/discount-check?code=WINTER10&prices=4598,5324&sale=0,1
```

Er is nog geen testrunner. Staat er `pnpm test` in een instructie: die bestaat
niet, gebruik de twee controlescripts hierboven plus de browser.

Draai `pnpm typecheck && pnpm lint` voordat je zegt dat werk af is. Raak je
een clientcomponent aan, dan ook `pnpm messages:check`: de browser krijgt niet
meer de hele berichtenboom, en een vergeten namespace rendert de sleutel in
plaats van de tekst (@docs/DECISIONS.md #34). Raak je
`package.json` aan, dan ook `pnpm audit`: de hostingpartij scant mee en meldt
wat daar blijft staan (@docs/DECISIONS.md #23).

## Structuur

URL-structuur (drie niveaus, taalafhankelijke familieslug):

```
/nl/banden                              /en/tyres
/nl/banden/auto-suv-1                   /en/tyres/auto-suv-1
/nl/banden/auto-suv-1/<product>-<id>    /en/tyres/auto-suv-1/<product>-<id>
/nl/onderdelen                          /en/parts
```

```
src/
  app/[locale]/          # routes
  app/[locale]/[family]/ # familie > categorie > product
  components/            # herbruikbare UI
  components/brand/      # logo-componenten
  components/cart/       # winkelwagenknoppen en -weergave
  components/catalog/    # categorierijen en de tekeningen ervoor
  components/checkout/   # klantgegevens en besteloverzicht
  components/home/       # hero, achtergrondtekening, categorieraster
  components/offers/     # aanbiedingencarrousel + de aankondigingsdia
  components/search/     # zoekveld met live suggesties (Server Action)
  components/vehicle/    # kentekenzoeker, autokiezer, kentekenplaat
  lib/                   # domeinlogica, geen React
  lib/address/           # postcode + huisnummer -> straat en plaats
  lib/admin/             # inloggen, 2FA, sessies, beheerders
  lib/db/                # MySQL-verbinding en transacties
  lib/discounts/         # kortingsregels, kortingscodes, aanbiedingenlijst
  lib/catalog/           # types.ts (contract) + mock-provider.ts + tyre24-provider.ts + wearparts-provider.ts
  lib/cart/              # winkelwagenlogica, framework-onafhankelijk
  lib/checkout/          # validatie, opslag van klantgegevens, order-PDF
  lib/payments/          # de naad: betaling aanmaken, status, terugbetaling
  lib/invoices/          # factuurnummers en de PDF
  lib/orders/            # opslaan, afhandelen, mailen
  lib/prices/            # prijsopslag, dagelijkse meting en de 30-dagenreferentie
  lib/reviews/           # uitnodigingen, opslag en het gemiddelde
  lib/vehicle/           # RDW-adapter, kentekenvalidatie, merkenlijst uit TecDoc
public/brand/            # logo SVG's
public/categorieen/      # foto's voor het categorieraster (zie LEESMIJ.md)
db/migrations/           # SQL, op volgorde; nakijken met pnpm db:check
docs/api/                # Tyre24 swagger + integratienotities
messages/nl.json, en.json
```

- Domeinlogica in `src/lib/`, nooit in een component.
- Één plek waar productdata vandaan komt: `src/lib/catalog/`. Nergens anders.
- Basis-URL en canonical/hreflang komen uit `src/lib/site.ts`. Nooit een
  domeinnaam hardcoden in een pagina — dat stond eerder zevenmaal gekopieerd
  met een localhost-fallback en verwees de hele site naar een dev-machine.

## Codeconventies

- TypeScript strict. Geen `any`. Geen `@ts-ignore` zonder uitleg op dezelfde regel.
- Bestandsnamen `kebab-case.ts`. Componenten exporteren `PascalCase`.
- Server Component is de default. `"use client"` alleen bij state, effects of browser-API's.
- Zod voor externe input: formulieren, API-responses, route params.
- **Bedragen als integer in eurocenten.** Nooit floats voor geld.
- Comments leggen *waarom* uit, niet *wat*.
- UI-teksten Nederlands, code en variabelen Engels.

## Geld en juridisch (NL) — ook in fase 1 al zichtbaar

- Prijzen tonen **inclusief 21% BTW**. Verplicht voor consumenten.
- Verzendkosten expliciet vóór de laatste checkoutstap.
- 14 dagen herroepingsrecht zichtbaar in de checkout-flow.
- **Een bedrag dat naar een betaaldienst gaat komt nooit uit de browser.**
  De winkelwagen leeft in localStorage; prijs en aantal worden server-side
  opnieuw uit de catalogus gehaald voordat er een betaling wordt aangemaakt.
- Het kenmerk op de orderbevestiging is géén factuurnummer: dat vraagt een
  oplopende reeks en dus de database van fase 4.

## Git-workflow

- Branches: `feature/<naam>`, `fix/<naam>`. Nooit direct op `main`.
- Conventional Commits: `feat:`, `fix:`, `chore:`, `refactor:`.
- **Vraag altijd toestemming voor commit of push. Wacht op "GO".**
- Nooit `git push --force`.

## Werkwijze

- Taak raakt meer dan één bestand: eerst een plan, dan code.
- Keuze staat niet in dit bestand: vraag het.
- Klopt een aanname hier niet meer: zeg het en werk dit bestand bij.

## Werken met agents

Er staan zeven subagents in `.claude/agents/`. Jij bent de **Lead Engineer**: je
houdt de regie, stuurt ze aan met de Task-tool en bent eindverantwoordelijk.
Zij leveren één rapport en roepen nooit zelf een subagent aan.

| Agent | Doet | Mag niet |
|---|---|---|
| `analyst` | story of bug analyseren, reproduceren, opties | wijzigen, installeren |
| `engineer` | het goedgekeurde plan uitvoeren | afwijken zonder melden, pushen, deployen |
| `reviewer` | review op geld, security, AVG, kosten, a11y, SEO | wijzigen |
| `tester` | baseline en na-meting, testrapport | applicatiecode wijzigen |
| `ux-designer` | ontwerpspec of UX-audit binnen @docs/BRAND.md | applicatiecode schrijven |
| `seo-specialist` | SEO/AEO/GEO-audit of spec | applicatiecode schrijven |
| `docs-writer` | report-out, README, klantinstructie (Haiku) | @docs/DECISIONS.md en dit bestand schrijven |

**Werkwijze per story.** Analyse (plus een UX- of SEO-spec als de story dat
raakt) → plan in `docs/requirements/<key>_<titel>.md` volgens `_TEMPLATE.md` →
**GATE 1** → baseline door de Tester → implementatie → review bij meer dan drie
bestanden of bij geld, auth of data → na-meting en testrapport → **GATE 2** →
deploy (**GATE 3**) → push (**GATE 4**). Een gate gaat open met "GO" van de
gebruiker, niet vanzelf.

Een kleine wijziging in één bestand doe je zelf; daar is een subagent duurder
dan hij oplevert. En toets het bewijs van een agent even hard als je eigen
bewijs — een rapport is geen meting.

**Wat agents hier moeten weten en elders niet:** `pnpm build` belt de
groothandel en kost geld (bouw op mockdata, @docs/DECISIONS.md #46), `pnpm test`
bestaat niet, `/api/jobs/prices` en `POST /order` zijn verboden, en elke
leveranciersaanroep hoort langs het plafond in `lib/catalog/throttle.ts`. Dat
staat voluit in elk agentbestand, want het mag niet afhangen van de vraag of ze
dit bestand echt gelezen hebben.

**Er is geen `docs/conventions.md` of `docs/project-context.md`.** De conventies
staan hier, de beslissingen met hun meting in @docs/DECISIONS.md en de
UI-regels in `.claude/rules/frontend.md`. Elk feit op één plek.

## Definition of done

1. Typecheck en lint slagen
2. Werkt op 375px en desktop
3. Toetsenbordnavigatie werkt, focus zichtbaar
4. NL en EN teksten aanwezig in `messages/`, en `pnpm messages:check` slaagt
5. Geen nieuwe console errors

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
