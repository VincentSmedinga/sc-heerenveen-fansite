# De knop "Toon meer" staat er alleen waar een kolom verborgen is

- **Datum:** 25 december 2026
- **Besluit:** `DataTable.More` toont zijn knop per drempel (#2589).
  Onder 25rem alleen als de tabel een kolom met `more: true` heeft, onder 21rem ook voor `'narrow'` en onder 18rem ook voor `'narrowest'`.
  De CSS kijkt met `:has()` naar de koppen van de tabel.
- **Waarom:** op een telefoon hadden de kaarten Doelmannen en Leeftijd van de selectie een knop die niets deed.
  De CSS weet welke kolommen bij welke breedte weggaan, dus de knop volgt ook zonder metingen een venster dat van breedte verandert, een uitklapper en twee tabellen naast elkaar.
- **Alternatieven:** met JavaScript meten welke kolommen verborgen zijn (opnieuw meten bij elke breedte, en de knop verschijnt pas na de meting); elke pagina laten zeggen wanneer de knop komt (een tweede plek die bij de kolommen moet blijven passen).
- **Later:** sinds 27 december 2026 geldt hetzelfde onder 19,25rem voor `'narrower'`; zie _Een tabel verbergt alleen kolommen waar ze niet passen_.
