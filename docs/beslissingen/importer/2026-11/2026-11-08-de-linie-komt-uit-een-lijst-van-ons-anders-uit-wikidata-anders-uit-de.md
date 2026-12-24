# De linie komt uit een lijst van ons, anders uit Wikidata, anders uit de selectielijst

- **Datum:** 8 november 2026
- **Besluit:** de linie (`doelman`, `verdediger`, `middenvelder`, `aanvaller`) komt uit `personLines`, anders uit de eerste positie van Wikidata die in `wikidataPositionLines` staat, anders uit de linie die het vaakst in de rijen van `players` van de persoon staat (bij gelijkstand die van het laatste seizoen).
  `line_source` zegt welke het was: `manual`, `wikidata` of `squad`.
  Zonder een van de drie blijft de linie leeg.
  De lijst `personLines` wordt bij elke run toegepast, ook op personen die al gelezen zijn, en wordt nooit vervangen.
- **Waarom:** Wikidata zegt wat de speler is, de selectielijst vult de gaten voor onze eigen spelers, en een handmatige lijst herstelt fouten, zoals bij de namen.
  De negen posities in de lijst zijn gecontroleerd op hun label in Wikidata op 8 november 2026; een andere positie telt niet mee tot iemand hem toevoegt.
- **Alternatieven:** alleen Wikidata (meer gaten); alleen de selectielijst (een veld van de rij van een seizoen, geen feit over de persoon).
- **Later:** sinds 10 november 2026 bepaalt de importer de linie uit de selectielijst bij elke run opnieuw, en niet alleen bij de eerste lezing.
  Ook het beheer zet de bron `manual`, naast `personLines` (#1051, zie _De linie van een persoon volgt de posities van zijn seizoenen_).
- **Later:** sinds 10 november 2026 (#1052) staat de tabel van de oude fansite tussen Wikidata en de selectielijst, met de bron `old-site`; zie _De bronnen van de linie en het land hebben een vaste volgorde_.
