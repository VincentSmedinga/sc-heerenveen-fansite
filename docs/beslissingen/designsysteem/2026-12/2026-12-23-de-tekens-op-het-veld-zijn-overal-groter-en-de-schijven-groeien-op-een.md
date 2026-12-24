# De tekens op het veld zijn overal groter, en de schijven groeien op een middelbreed veld

- **Datum:** 23 december 2026
- **Besluit:** de tekens bij de schijf zijn 1,15 rem in plaats van 1 rem.
  Een rechtop veld dat breder is dan 25 rem heeft grotere schijven, die vloeiend groeien tot 3 rem bij 32,5 rem; de naam en het nummer groeien mee.
  Een vol veld (vijf op een rij of vijf rijen) groeit tot 2,5 rem, en met zes of meer op een rij niet.
  Op een telefoon en op het liggende veld houdt de schijf haar maat.
- **Waarom:** ze zijn dan beter te zien.
  Op het liggende veld staan de spelers te dicht op elkaar om de schijven te laten groeien.
  De maat volgt de breedte van het veld, niet die van het venster, en staat in een geregistreerde eigenschap (`@property`), omdat `cqw` anders de breedte van het vak van de speler zou zijn.
  Een browser zonder `@property` houdt de maten van een telefoon.
  Waar weinig ruimte is, zijn de tekens met een getal iets smaller, zodat ze naast de kaart passen.
- **Alternatieven:** de maten houden; ook op een telefoon grotere schijven; een sprong bij een vaste breedte; de maat van het venster (`vw`).
