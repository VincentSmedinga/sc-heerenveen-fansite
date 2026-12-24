# Het verslag weghalen zet de doelpunten terug

- **Datum:** 7 november 2026
- **Besluit:** "Verslag weghalen" haalt de rijen van het verslag weg en zet de doelpunten terug op wat Wikipedia zei voor de eerste invoer van de doelpunten, zoals het bestaande "Weghalen" van de invoer van een wedstrijd (#829).
  Het vraagt een reden, zoals elke weghaalactie, en schrijft `match.undo` in het logboek.
  - **Zonder markering** (Wikipedia had dezelfde doelpunten al overgenomen en de import had de markering gewist) blijven de doelpunten staan zoals ze zijn, zonder spelers.
  - **Een speler die voor het verslag aan `players` werd toegevoegd,** blijft in de selectie van het seizoen: hij kan in een ander verslag staan, en de selectie is geen werk van dit scherm.
  - **Een afwijking van Wikipedia over de doelpunten** die nog wachtte, vervalt, omdat de doelpunten weer volgen wat Wikipedia zegt.
- **Waarom:** een verslag dat je weghaalt moet geen stukken van zichzelf achterlaten die de pagina's als doelpunt blijven tonen.
- **Alternatieven:** de doelpunten van het verslag laten staan met de markering (de import blijft ze dan afhouden van Wikipedia, terwijl het verslag weg is).
- **Later:** zie _De reden bij een opslag of een besluit in het beheer is optioneel_ (12 november 2026): de reden bij het weghalen mag leeg.
