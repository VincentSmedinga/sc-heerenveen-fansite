# De bestanden staan in één platte map, buiten de repository

- **Datum:** 22 december 2026
- **Besluit:** de bestanden van alle seizoenen staan in één platte map, `THESTATSAPI_FOLDER`; de projecteigenaar zet ze één keer op de host (#2338).
  Er komt geen script om ze op te halen.
- **Waarom:** de voorwaarden verbieden publicatie in bulk, een openbare repository telt daarvoor, en het ophalen is eenmalig.
- **Alternatieven:** een script in de repository dat de API aanroept (meer bouwwerk voor iets wat na de eerste keer niet meer nodig is, en het zou een sleutel van de service vragen); de bestanden in een besloten repository.
