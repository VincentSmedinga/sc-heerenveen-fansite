# Een beschrijvingslijst kan de naam links en de waarde rechts zetten

- **Datum:** 14 november 2026
- **Besluit:** `DescriptionList` krijgt de eigenschap `aligned`, die samen met `stacked` de naam links en de waarde rechts op één regel zet, met een lijn tussen de paren (#1261).
  Zonder `stacked` doet ze niets.
- **Waarom:** het ontwerp van de kaart "De selectie in het kort" zet de naam links en de waarde rechts, en de kaart moet dan wel een bestaand onderdeel gebruiken; de gestapelde lijst zet de naam boven de waarde, en een kort getal is zo moeilijk te vergelijken.
- **Alternatieven:** de gestapelde lijst zoals de kaart Records (de naam boven de waarde: het ontwerp wijkt dan af); een nieuw onderdeel voor zulke regels (dubbel werk naast `DescriptionList`).
- **Later:** zie _Past een waarde niet naast haar term of antwoord, dan staat ze eronder_ (13 december 2026): naast elkaar blijven ze zolang de waarde op één regel naast de naam past, anders staat ze eronder.
