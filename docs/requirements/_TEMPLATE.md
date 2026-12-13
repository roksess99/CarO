# <KEY> — <titel>

> Sjabloon voor een implementatieplan. Kopieer naar
> `docs/requirements/<key>_<titel>.md` en vul in. Het plan is wat de Engineer
> uitvoert en waar de Tester tegenaan meet, dus wat hier niet staat wordt niet
> gebouwd.

## Doel

## Acceptatiecriteria

- [ ] ...

Elk criterium is **meetbaar**: te zien in de browser, in een response of in de
database. "Werkt beter" is geen criterium.

## Analyse (samenvatting van de Analyst)

## Besluit en afgewezen opties (met reden)

Wat je níet bouwt is hier net zo belangrijk als wat je wel bouwt. Een afgewezen
optie met reden voorkomt dat dezelfde discussie over een maand terugkomt.

## Kosten bij de leverancier

Hoeveel aanroepen kost dit per paginaweergave en per dag? Raakt het het
`distributors`-adres (het enige dat per verzoek geld kost)? Loopt elke nieuwe
aanroep langs het plafond in `lib/catalog/throttle.ts`?

**Geen effect op het leveranciersverkeer? Schrijf dat op.** Dan weet de Reviewer
dat het nagedacht is en niet vergeten (@docs/DECISIONS.md #45, #47).

## Geld, AVG en recht

Alleen invullen waar van toepassing, maar wél expliciet:

- Raakt dit bedragen? (centen als integer, btw, marge-ondergrens, en: komt het
  bedrag dat naar Stripe gaat nog steeds niet uit de browser?)
- Komt er een persoonsgegeven bij? Dan moeten `docs/PRIVACY.md`, de
  privacypagina, beide messagebestanden en `privacy.lastUpdated` mee.
- Raakt dit een wettelijke termijn (14 dagen bedenktijd, 7 jaar bewaren, de
  dertigdagenprijs bij een aangekondigde verlaging)?

## Implementatieplan

| Stap | Bestand | Wijziging |
|---|---|---|
| 1 | | |

## Componenten en routes

```mermaid
graph TD
  page[src/app/[locale]/.../page.tsx] --> comp[src/components/...]
```

## Risico's en terugdraaien

Wat gaat er stuk als dit misgaat, en hoe draai je het terug? Let op wat **niet**
terug te draaien is: een migratie (die voegt alleen toe), een factuurnummer, een
verzonden mail en een bevroren waarde op een orderdocument.

## Testaanpak

Welke acceptatiecriteria toetst de Tester hoe? Vergeet niet: `pnpm build` draait
op mockdata (`.env.local` met lege tokens), en `pnpm test` bestaat hier niet.

## Status gates

- [ ] GATE 1 plan
- [ ] GATE 2 test
- [ ] GATE 3 deploy
- [ ] GATE 4 push
