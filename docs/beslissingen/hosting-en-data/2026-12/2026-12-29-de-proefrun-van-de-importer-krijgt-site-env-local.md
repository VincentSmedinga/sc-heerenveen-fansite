# De proefrun van de importer krijgt SITE_ENV=local

- **Datum:** 29 december 2026
- **Besluit:** de stap van een deploy die de importer op de runner probeert, draait met `SITE_ENV=local`, op acceptatie en op productie (#2861).
- **Waarom:** `local` vraagt geen mailserver, en de runner heeft geen geheim van de host nodig.
- **Alternatieven:** `acceptance` of `production` met verzonnen mailinstellingen (meer instellingen, niets extra getoetst).
