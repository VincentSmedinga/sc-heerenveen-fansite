# Een doelpuntenmaker telt alleen doelpunten uit gespeelde wedstrijden met een uitslag

- **Datum:** 13 december 2026
- **Besluit:** `topScorersOf` en `scorerMatchesOf` gebruiken dezelfde voorwaarde, `isPlayedWithScore`: gespeeld en met een uitslag (#2035).
  Dat geldt overal waar `topScorersOf` de lijst maakt, ook op home, op de pagina van een club en bij alle seizoenen.
  Een doelpunt in een wedstrijd die nu bezig is, telt dus pas na de uitslag.
  - **Onder de rij:** een strafschop krijgt "str." met een legenda (zie _Onder een doelpuntenmaker staat een strafschop als "str.", en de wedstrijden vouwen mee met de plek_ in `designsysteem/`).
    Een strafschop zonder minuut staat er als "minuut onbekend str.".
    Een ander doelpunt zonder minuut staat er alleen als geen doelpunt van die wedstrijd een minuut heeft, en dan één keer.
- **Waarom:** een wedstrijd zonder uitslag kan niet als korte regel onder de rij staan, en het getal en de regels moeten gelijk zijn.
- **Alternatieven:** een regel zonder uitslag tonen.
- **Later:** zie _Een onbekende minuut laten we onder een doelpuntenmaker weg_ en _"str." staat onder een doelpuntenmaker achter de stand_ in `designsysteem/` (13 december 2026, #2087): "minuut onbekend" staat er niet meer.
  De voorwaarde voor welke wedstrijden meetellen blijft gelden.
