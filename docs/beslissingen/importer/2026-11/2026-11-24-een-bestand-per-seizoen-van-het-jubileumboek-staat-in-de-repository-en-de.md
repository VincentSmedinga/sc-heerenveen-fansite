# Een bestand per seizoen van het jubileumboek staat in de repository, en de importer leest het

- **Datum:** 24 november 2026
- **Besluit:** de wedstrijden uit het jubileumboek "100 jaar vv & sc Heerenveen" (2020) komen in een bestand per seizoen in `apps/importer/data/jubileumboek/`, en de importer zet ze in de database.
- **Waarom:** een bestand is te reviewen en te testen, het is in elke omgeving gelijk, en het kan voor meer seizoenen.
- **Alternatieven:** alles met de hand in het beheer (foutgevoelig, en een nieuwe database begint weer leeg).
  Het bestand van het archief verbeteren (mengt twee bronnen in een bestand dat van het archief is).
  Wikipedia verbeteren met het boek als bron (Wikipedia heeft voor deze seizoenen geen opstellingen, en wij lezen ze daar niet).
- **Later:** zie _De bestanden van het jubileumboek staan buiten de repository_ (26 december 2026).
  Een bestand per seizoen dat de importer leest, blijft gelden.
