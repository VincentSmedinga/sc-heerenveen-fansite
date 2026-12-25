# Bezoekers zien de bron van een toegevoegde wedstrijd niet meer apart

- **Datum:** 25 december 2026
- **Besluit:** de pagina's noemen de bron van een wedstrijd die de redactie zelf toevoegde niet meer (#2566).
  - **De zin:** "Enkele gegevens heeft onze redactie zelf ingevuld of aangepast." in de uitklap Bronnen staat er ook voor zo'n wedstrijd, als de redactie verder niets invulde (`hasEditedMatches`).
  - **De bron:** het veld blijft verplicht, en staat in `matches.source_line` en in het beheer.
- **Waarom:** het blok met een regel voor elke wedstrijd was te opvallend voor wat het zei.
  De zin in de uitklap is genoeg.
  De vier toegevoegde wedstrijden op acceptatie komen uit bekerpagina's van Wikipedia, die de bronvermelding van hun seizoen al noemt.
- **Nadeel:** een bezoeker kan niet meer zien welke wedstrijd de redactie toevoegde en waar die vandaan komt.
  Op een pagina zonder pagina van Wikipedia is er geen uitklap Bronnen, en dus ook geen zin.
- **Alternatieven:** het blok houden (om dezelfde reden niet); de regels in de uitklap Bronnen zetten (niet nodig voor bronnen die daar al staan, en het issue laat de uitklap zoals hij is).
  Voorlopig: _Feiten uit krantenarchieven mogen, tekst niet_ vraagt de krant als bron bij de wedstrijd op de site.
  Geen wedstrijd gebruikt nu een krant.
  Hoe we een krant noemen, beslissen we voordat de eerste zo'n wedstrijd op de site komt.
