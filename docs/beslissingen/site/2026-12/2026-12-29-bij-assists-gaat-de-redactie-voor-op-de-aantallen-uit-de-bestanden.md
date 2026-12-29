# Bij assists gaat de redactie voor op de aantallen uit de bestanden

- **Datum:** 29 december 2026
- **Besluit:** per speler en per wedstrijd telt het hoogste van twee aantallen: de assists bij de doelpunten en het aantal uit de bestanden, nooit de som.
  Heeft elk doelpunt van ons dat een assist kan hebben een speler of "Geen assist", dan tellen alleen de assists bij de doelpunten.
  Een wedstrijd telt nooit meer assists dan doelpunten die er een kunnen hebben (geen strafschop, geen eigen doelpunt).
  De regel staat op één plek, `extraAssistsOf` in `packages/db`, en geldt bij het lezen.
- **Waarom:** een assist die een redacteur aan een ander geeft, telt anders twee keer.
- **Alternatieven:** de twee optellen; alleen de bestanden tellen; bij het importeren rekenen, waardoor een latere keuze van de redactie niet meetelt.
