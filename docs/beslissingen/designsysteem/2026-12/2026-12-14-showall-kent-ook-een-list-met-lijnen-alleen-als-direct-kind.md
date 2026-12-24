# `ShowAll` kent ook een `List` met lijnen, alleen als direct kind

- **Datum:** 14 december 2026
- **Besluit:** `ShowAll` verbergt ook de regels van een `List` met `lines` na de eerste, als die lijst direct in het blok staat (#2099).
- **Waarom:** de kaart Tegen ons toont vijf wedstrijden en een knop.
  Een `TopScorersTable` heeft zelf zulke lijsten in zijn rijen, en die moeten heel blijven.
- **Alternatieven:** elke lijst met lijnen in het blok (verbergt dan ook wedstrijden in een geopende rij van een tabel); een eigen knop in de kaart (`ShowAll` doet dit al).
