# Het dagrapport is een stap van de importer

- **Datum:** 31 december 2026
- **Besluit:** de importer stuurt het rapport aan het eind van een run (#3029).
  De tabel `daily_reports` houdt per dag bij dat de mail wegging.
  `import.mjs --daily-report` stuurt het rapport van gisteren meteen, en laat die tabel zoals ze is.
- **Waarom:** de importer draait elk kwartier en stuurt al mail op vaste tijden, dus er komt geen cronjob bij.
  De proef van de eigenaar mag de mail van 07:00 niet overslaan.
- **Alternatieven:** een eigen cronjob.
  De stand in `import_alerts` of `doubtful_mails`, zonder migratie: die tabellen betekenen iets anders.
  De opdracht laten meetellen als het rapport van de dag.
