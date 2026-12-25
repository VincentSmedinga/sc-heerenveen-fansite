# Productie draait al vóór de lancering, verborgen met `NOINDEX`

- **Datum:** 23 oktober 2026
- **Besluit:** productie draait al vóór de lancering, verborgen voor zoekmachines met een aparte variabele `NOINDEX`.
- **Waarom:** zo testen we de deploy, de back-ups en de bewaking op de echte host zonder dat zoekmachines iets zien.
  `SITE_ENV=acceptance` op productie zou ook de testbronnen in de database zetten.
- **Alternatieven:** productie als `acceptance` laten draaien; pas op de dag van de lancering uitrollen.
