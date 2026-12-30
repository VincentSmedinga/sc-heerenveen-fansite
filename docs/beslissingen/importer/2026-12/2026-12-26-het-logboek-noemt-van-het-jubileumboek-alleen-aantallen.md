# Het logboek noemt van het jubileumboek alleen aantallen

- **Datum:** 26 december 2026
- **Besluit:** de stap `jubileumboek` en het controleverslag noemen standaard alleen aantallen, ook in een foutmelding.
  Met `--book-details` noemen ze elke wedstrijd en speler.
  De workflow geeft die optie niet mee.
  - Een seizoen met een wedstrijd uit het boek in de database krijgt ook bij de kruistabellen van Wikipedia alleen het aantal verschillen.
  - Een fout die we niet voorzagen, staat zonder haar tekst in het logboek, want die kan een wedstrijd of speler noemen.
- **Waarom:** het logboek en de samenvatting van de workflow zijn openbaar.
- **Alternatieven:** alles noemen, zoals de andere stappen (dan staan feiten uit het boek op GitHub).
  Niets melden (dan ziet niemand dat wedstrijdgegevens `bezig` blijven).
