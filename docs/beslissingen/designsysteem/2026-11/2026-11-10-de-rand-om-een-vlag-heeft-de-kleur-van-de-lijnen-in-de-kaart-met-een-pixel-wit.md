# De rand om een vlag heeft de kleur van de lijnen in de kaart, met een pixel wit eronder

- **Datum:** 10 november 2026
- **Besluit:** een vlag en het kader met een landcode in `PlayerName` houden hun maat (1,25 rem bij 0,9375 rem, rand en pixel erbij), maar de rand is `--hf-card-line`, de rustige lijn van de kaart, zoals bij tabellen en lijsten.
  Tussen de rand en de tekening van een vlag zit een pixel wit.
- **Waarom:** het kader leek iets groter dan de vlaggen en viel op naast de lijnen van de rest van de kaart.
  Met een pixel wit om de tekening hoeft de rand een witte vlag niet meer op te vangen.
- **Nadeel:** de rand haalt geen 3:1 meer tegen de kaart.
  De vlag zelf is er ook zonder zijn rand, door de kleuren en het witte randje.
- **Later:** vervangt de rand van 3:1 (`--hf-card-line-graphic`) uit de beslissing van 9 november 2026 en het criterium van 3:1 voor het kader in #1071.
