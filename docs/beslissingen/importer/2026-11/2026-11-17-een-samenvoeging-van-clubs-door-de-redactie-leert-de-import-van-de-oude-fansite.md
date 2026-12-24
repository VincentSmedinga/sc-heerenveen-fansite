# Een samenvoeging van clubs door de redactie leert de import van de oude fansite de naam

- **Datum:** 17 november 2026
- **Besluit:** voegt de redactie twee clubs samen onder Beheer (#1345, zie _De redactie voegt twee clubs samen op een pagina onder Beheer_ in `site/`), dan wordt de naam van de club die verdwijnt een andere naam van de club die blijft, in `club_names`.
  De import van de oude fansite (`findClub` in `apps/importer/src/old-site-clubs.ts`) zoekt een club bij een naam in `clubs.name`, `club_names` en `club_pages` en maakt alleen een club als geen van die de naam heeft.
  Dus vindt hij bij de volgende run de club die bleef, en maakt hij "VVV" niet opnieuw.
  De importer verandert niet; een test in `old-site-clubs.test.ts` houdt het vast.
- **Waarom:** dat doet `repairClubs` al voor de clubs uit zijn eigen lijsten, en de import vindt een club zo bij elke naam.
- **Alternatieven:** een eigen tabel met samenvoegingen waar de importer in kijkt.
