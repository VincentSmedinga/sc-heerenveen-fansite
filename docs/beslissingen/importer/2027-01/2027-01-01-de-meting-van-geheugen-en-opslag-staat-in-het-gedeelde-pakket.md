# De meting van geheugen en opslag staat in het gedeelde pakket

- **Datum:** 1 januari 2027
- **Besluit:** de code die het geheugen en de opslag van het account meet, staat in `@fansite/shared/host-usage`.
  De bewaking van de host en het dagrapport gebruiken allebei die code (#3031).
- **Waarom:** zo meten ze hetzelfde, en de importer hoeft niets uit de site te halen.
  De grenzen en de meldingen blijven bij de bewaking.
- **Alternatieven:** de meting in de importer nog eens schrijven.
  De bewaking haar cijfers in een bestand laten zetten: die zijn dan tot tien minuten oud, en het rapport hangt aan haar cronjob.
