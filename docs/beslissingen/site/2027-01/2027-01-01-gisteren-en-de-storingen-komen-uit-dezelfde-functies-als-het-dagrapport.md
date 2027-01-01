# Gisteren en de storingen komen uit dezelfde functies als het dagrapport

- **Datum:** 1 januari 2027
- **Besluit:** de tellingen van een dag (`countFigures`, `yesterdayOf`) en de lijst van mislukte imports (`readFailingImports`) staan in `packages/db`.
  De importer gebruikt ze voor het dagrapport en de site voor de startpagina van Beheer.
- **Waarom:** twee tellingen die hetzelfde zeggen, gaan uit elkaar lopen.
  De site kan niets uit de importer gebruiken.
- **Alternatieven:** dezelfde queries nog eens in de site schrijven.
