# De commit-hook draait Prettier twee keer

- **Datum:** 30 december 2026
- **Besluit:** `lint-staged.config.js` draait `prettier --write` twee keer achter elkaar, voor elk soort bestand (#2958).
- **Waarom:** bij sommige ketens van aanroepen is de uitkomst pas na de tweede keer stabiel, en dan faalde `prettier --check` in CI.
  Zo is de commit goed zonder dat de maker iets hoeft te doen.
- **Alternatieven:** na het schrijven `prettier --check` draaien, waarna de commit faalt en de maker opnieuw moet.
