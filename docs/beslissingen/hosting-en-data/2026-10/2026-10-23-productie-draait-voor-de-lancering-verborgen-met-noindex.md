# Productie draait al vóór de lancering, verborgen met `NOINDEX`

- **Datum:** 23 oktober 2026
- **Besluit:** productie draait al vóór de lancering, verborgen voor zoekmachines met een aparte variabele `NOINDEX`.
- **Waarom:** zo testen we de deploy, de back-ups en de bewaking op de echte host zonder dat zoekmachines iets zien.
  `SITE_ENV=acceptance` op productie zou ook de testbronnen in de database zetten.
- **Alternatieven:** productie als `acceptance` laten draaien; pas op de dag van de lancering uitrollen.
- **Later:** sinds de lancering op 31 december 2026 is `NOINDEX` niet gezet, en vinden zoekmachines productie.
  De variabele blijft om de site weer te kunnen verbergen (zie `docs/productie.md`).
