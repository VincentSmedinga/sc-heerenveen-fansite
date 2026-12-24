# De kaarten bij een wedstrijd hebben twee kleurtokens, elk met een paar voor licht en donker

- **Datum:** 7 november 2026
- **Besluit:** er komen twee nieuwe kleurtokens, `--hf-colour-card-yellow` en `--hf-colour-card-red`, elk met een paar voor licht en donker.
  Het rood is rood-600 in licht en rood-400 in donker.
  Het geel is de nieuwe reeks `yellow` met twee stappen, 400 in licht (`#f2c200`) en 300 in donker (`#f5cd2e`), want het designsysteem had geen geel.
  De bal, de pijlen en het kruis gebruiken kleuren die er al zijn: de kop, het vlak, de uitkomst winst en verlies, en de tekstkleur.
  De tokens staan in `colour.css`, met een terugval voor een browser zonder `light-dark()`, en in de documentatie van de tokens.
- **Waarom:** de kaarten zijn de enige kleuren die het ontwerp nieuw vraagt.
- **Alternatieven:** de kleuren in het onderdeel zelf zetten (dan zijn ze niet te hergebruiken en staan ze niet in de tokens die de MCP-server laat zien).
- **Later:** sinds 23 december 2026 is de rode kaart in donker rood-700 (#2470); zie _De rode kaart is in donker donkerrood, en "rood" vervalt_.
