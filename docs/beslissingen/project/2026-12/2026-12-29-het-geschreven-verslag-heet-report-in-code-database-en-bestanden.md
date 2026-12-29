# Het geschreven verslag heet report in code, database en bestanden

- **Datum:** 29 december 2026
- **Besluit:** nu "report" vrij is, heet het geschreven verslag uit het archief van de Fansite zo (#2920).
  Voor bezoekers en redacteuren blijft het "Verslag" en "geschreven verslag".
  Oudere beslissingen met de oude namen blijven zoals ze zijn en lees je met deze lijst:
  - de tabel `match_recaps` heet `match_reports`;
  - de acties `recap.hide` en `recap.show` in `audit_log` heten `report.hide` en `report.show`;
  - de bestanden `recaps-<seizoen>.json` en de map `recap-corrections/` heten `reports-<seizoen>.json` en `report-corrections/`;
  - de stap `recaps` van de import van de oude Fansite heet `reports`;
  - in de code heet "recap" overal "report", zoals `MatchReportCard` en `readMatchReport`;
  - in de importer heten de typen en functies `OldSiteMatchReport`, `importOldSiteMatchReports` en zo verder, omdat `OldSiteReport` al het controleverslag van de import is.
- **Waarom:** "report" is het gewone Engelse woord, en na #2919 betekent het niet meer de wedstrijdgegevens.
- **Alternatieven:** "recap" houden.
