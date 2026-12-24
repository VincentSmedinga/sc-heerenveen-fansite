# Elke kolom van de tabel met dekking heeft een eigen kort woord als kop

- **Datum:** 9 november 2026
- **Besluit:** elke kolom van de tabel met dekking heeft een eigen Engels woord van hoogstens acht tekens als kop, geen letter (#1003):
  `season`, `wiki`, `old`, `edit`, `played`, `nolist`, `reports`, `att`, `ref`, `players`, `best`, `level`, `noscorer` en `table`.
  - De koppen, de legenda en de uitlijning staan op één plek: `seasonCoverageColumns` in `@fansite/db/season-coverage`, naast `readSeasonCoverage`.
    Een pagina van de site kan ze daar ook lezen; uit `apps/importer` kan dat niet.
  - De kolom met onze doelpunten zonder speler heet `noscorer` en niet `nogoals`, het voorbeeld uit het issue: de doelpunten zijn er wel, de speler ontbreekt.
- **Waarom:** twee kolommen heetten allebei R, de wedstrijden van de redactie en de verslagen.
  Een kop als `edit` of `players` is te lezen zonder de legenda.
- **Alternatieven:** unieke letters (smaller, maar elke keer met de legenda erbij); de kolommen in `apps/importer` laten staan (de site kan ze dan niet hergebruiken).
