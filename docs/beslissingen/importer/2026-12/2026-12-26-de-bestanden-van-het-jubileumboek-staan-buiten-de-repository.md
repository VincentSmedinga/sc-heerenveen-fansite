# De bestanden van het jubileumboek staan buiten de repository

- **Datum:** 26 december 2026
- **Besluit:** de bestanden per seizoen staan in de map die `CENTENARY_BOOK_FOLDER` noemt, op een computer of op de host, zoals bij TheStatsAPI.
  Code, tests, documentatie en commitberichten bevatten ook geen feiten uit het boek.
  De import controleert de bestanden zelf, voordat hij iets schrijft.
- **Waarom:** wat in een openbare repository staat, blijft in de geschiedenis.
- **Nadeel:** CI en de reviewer zien de bestanden niet.
- **Gevolg:** de bestanden gaan met de hand naar de host.
- **Alternatieven:** een besloten repository die de workflow leest (meer bouwwerk).
