# Verbeteringen in de geschreven verslagen staan los van de teksten

- **Datum:** 29 december 2026
- **Besluit:** de verbeteringen van spelling en namen staan per seizoen in `apps/importer/data/recap-corrections/`, met wat er stond en wat er nu staat.
  `pnpm export:old-site` past ze toe op de tekst uit de oude database en noemt elke verbetering die niet meer past.
- **Waarom:** de export schrijft de bestanden opnieuw, dus een verbetering in het bestand zelf gaat bij de volgende run verloren.
  Zo staat ook per wedstrijd bij elkaar wat we veranderden.
- **Alternatieven:** de teksten in de bestanden met de hand verbeteren en de export ze laten staan.
  Regels in de code die overal hetzelfde woord vervangen: die raken ook plekken die niemand las.
