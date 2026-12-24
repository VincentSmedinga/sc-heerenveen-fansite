# De linie van een persoon volgt de posities van zijn seizoenen

- **Datum:** 10 november 2026
- **Besluit:** de importer bepaalt bij elke run de linie opnieuw van elke persoon zonder linie of met de bron `squad`, ook als hij al gelezen is (`refreshPersonLines`, #1051).
  De linie volgt dan de posities van zijn rijen in `players`, ook als de redactie zo'n positie zette.
  De bronnen staan van sterk naar zwak: `manual` (het beheer of `personLines`), `wikidata`, `squad`.
  Een linie met de bron `manual` of `wikidata` blijft staan.
  Heeft geen rij van de persoon nog een positie, dan verliest hij de linie van de selectie.
- **Waarom:** de selectie vulde alleen bij de eerste lezing, dus een positie die later kwam veranderde niets.
- **Eigen keuze bij het bouwen:** voor een persoon zonder linie kijkt de stap eerst naar de posities van Wikidata die we bewaren (`person_positions`), en dan pas naar de selectie.
  Maakt de redactie een linie leeg die van Wikidata kwam, dan komt dus die van Wikidata terug, zonder verzoek.
  Een positie die later in `wikidataPositionLines` komt, werkt zo ook voor personen die al gelezen zijn.
  Een linie die het beheer zette voordat de persoon gelezen is, blijft bij de eerste lezing staan.
- **Alternatieven:** alleen de selectie gebruiken bij het aanvullen (een leeggemaakte linie krijgt dan een zwakkere bron dan hij had).
- **Later:** sinds 10 november 2026 (#1052) kijkt `refreshPersonLines` ook naar een persoon met de bron `old-site`.
  Die linie wijkt voor een positie van Wikidata en blijft anders staan, ook als zijn rijen in `players` iets anders zeggen.
