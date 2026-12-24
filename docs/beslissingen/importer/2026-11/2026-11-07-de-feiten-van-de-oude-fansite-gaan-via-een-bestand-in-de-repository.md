# De feiten van de oude fansite gaan via een bestand in de repository

- **Datum:** 7 november 2026
- **Besluit:** een script leest de lokale kopie van de oude database en schrijft JSON naar `apps/importer/data/oude-fansite/` (#875).
  De import van de oude wedstrijden leest dat bestand en raakt de oude database nooit.
- **Waarom:** de productie kan de oude database niet bereiken, en de gegevens veranderen niet meer.
  Een bestand in de repository is te testen en te reviewen en is er voor elke omgeving.
- **Alternatieven:** de import verbinden met de oude database (kan niet op de host).
  De dump in de repository zetten (38 MB met persoonsgegevens van leden en e-mail, en ook de teksten van de oude site).
