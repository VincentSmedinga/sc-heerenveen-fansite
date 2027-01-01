# Het dagrapport noemt elk onderdeel van de import dat nu mislukt

- **Datum:** 1 januari 2027
- **Besluit:** het dagrapport noemt elke rij in `import_alerts`, dus ook na één mislukte keer, met sinds wanneer (#3031).
  Een feed van een bron die uit staat en een seizoen dat voorbij is, slaat het over.
- **Waarom:** die tabel zegt al wat nu mislukt en sinds wanneer, voor de feeds, de wedstrijden, de selectie, de back-up en de opschoningen.
  Wat de importer niet meer leest, houdt zijn rij voor altijd.
- **Nadeel:** een feed die één keer haperde vlak voor 07:00, staat ook in het rapport.
- **Alternatieven:** pas na drie keer, zoals de mail: dan zegt het rapport "alles gelukt" terwijl iets mislukt.
  De gezondheid per feed en per seizoen: die kent de back-up en de opschoningen niet.
