# De gegevens van een wedstrijd heten match record in de code

- **Datum:** 29 december 2026
- **Besluit:** in code en Engelse tekst heten de opstellingen, doelpunten, kaarten en wissels van een wedstrijd "match record", kortweg "record".
  Oudere beslissingen met de oude namen blijven zoals ze zijn; lees ze met deze lijst.
  - `matchReport`, `MatchReport` en `match-report` heten `matchRecord`, `MatchRecord` en `match-record`.
  - `report`, `reported` en `unreported` in de betekenis van deze gegevens heten `record`, `recorded` en `unrecorded`.
  - `matchReportedAssists` (wat een bron telde) heet `matchSourceAssists`, en `reported-assists` heet `source-assists`.
  - De uitkomst van een run van de importer heet `MatchImportReport`: dat is geen gegeven van een wedstrijd.
  - De tabellen `match_reports`, `match_unreported_cards` en `match_reported_assists`, en de opties `--match-reports`, houden hun naam tot #2919.
  - Opgeslagen waarden blijven, zoals `reports` in `player_stat_differences.compared_with`.
- **Waarom:** "report" betekent dan niet meer twee dingen, en is vrij voor de geschreven tekst.
- **Alternatieven:** "report" houden voor de gegevens en de geschreven tekst "recap" laten heten.
- **Later:** de tabellen `match_reports`, `match_unreported_cards`, `match_reported_assists` en de optie `--match-reports` kregen met #2919 hun nieuwe naam.
  Zie _De tabellen van de wedstrijdgegevens krijgen in één keer hun nieuwe naam_.
- **Later:** opgeslagen waarden krijgen sinds 30 december 2026 toch de nieuwe naam (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
