# Een bericht dat een feed zonder filter aanbiedt, blijft `relevant`

- **Datum:** 17 november 2026
- **Besluit:** een bericht dat een feed zonder filter (`none`) van dezelfde bron ook aanbiedt, blijft `relevant`, ongeacht de volgorde waarin de feeds draaien.
  De importer doet dat zo: een feed met `club` die een bericht ziet dat al bij een feed met `none` van die bron hoort (`items.feed_id`), beoordeelt het niet opnieuw en laat de rij zoals ze is.
  Een bericht dat alleen in de feed met `club` staat, gaat door het filter.
- **Waarom:** de rij van een bericht is er één per bron en `guid`, en de laatste feed die draait schrijft `relevance` (zie _Een feed heeft een filter, `none` of `club`, en de importer beoordeelt elk bericht opnieuw_).
  Zonder deze regel kan de sportfeed een bericht van de feed over de club tot `irrelevant` maken.
- **Later:** de regel "bij een feed met `none` is de waarde altijd `relevant`" en "elk bericht van een feed met `club` wordt bij elke run opnieuw beoordeeld" in _Een feed heeft een filter…_ gelden nog, met deze ene uitzondering.
- **Alternatieven:** de feeds altijd in een vaste volgorde draaien (breekt bij een run van één feed en is makkelijk te vergeten); de sportfeed zelf `none` maken (dan komt elk sportbericht van de LC op de site).
