# De punt na een legenda hoort bij het laatste item

- **Datum:** 1 december 2026
- **Besluit:** volgt er een zin op een legenda, dan zet `tableLegend(columns, { fullStop: true })` de punt in het laatste item (#1821).
  - Zijn de laatste items verborgen achter "Toon meer", dan staat de punt achter het laatste item dat er nog is.
  - De kaart Per seizoen van een speler gebruikt het.
  - Het tweede argument van `tableLegend` is nu een object met `className` en `fullStop`.
- **Waarom:** de legenda is een eigen blok, zodat haar regels even lang zijn.
  Een punt erachter viel daardoor alleen op de volgende regel.
- **Alternatieven:** een onzichtbaar teken vóór de punt dat niet laat afbreken (dan hangt het van de browser af, en bij verborgen items staat de punt los van het laatste woord); de legenda geen blok meer maken (dan vervallen de even lange regels); de punt weglaten (dan loopt de legenda in de eerste zin over).
- **Later:** sinds 1 december 2026 doen `PlayerFiguresTable` en `TopScorersTable` met doelpunten per wedstrijd dit ook (#1850).
- **Later:** sinds 1 december 2026 staat de punt bij een kolom die pas op een smaller blok achter de knop gaat, achter het laatste item dat er op elke breedte nog is (#1851); zie _Een kolom kan pas op een smaller blok achter "Toon meer" gaan_.
- **Later:** sinds 23 december 2026 eindigt geen legenda meer op een punt; zie _Een legenda eindigt niet op een punt_.
