# De geschreven verslagen van de oude Fansite gaan via bestanden in de repository

- **Datum:** 29 december 2026
- **Besluit:** `pnpm export:old-site` schrijft de geschreven verslagen als gewone tekst naar `apps/importer/data/oude-fansite/recaps-<seizoen>.json`, en de import leest alleen die bestanden (#2871).
  De schrijver gaat niet mee.
- **Waarom:** dat is de weg van de andere gegevens uit het archief, en de teksten zijn zo te testen en te reviewen.
- **Nadeel:** de teksten zijn daarmee blijvend openbaar, ook als een verslag later op de site wordt verborgen.
- **Alternatieven:** een bestand buiten git dat de projecteigenaar zelf op de host zet.
