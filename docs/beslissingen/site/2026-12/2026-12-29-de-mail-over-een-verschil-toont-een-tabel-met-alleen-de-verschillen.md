# De mail over een verschil toont een tabel met alleen de verschillen

- **Datum:** 29 december 2026
- **Besluit:** de mail over een verschil met Wikipedia heeft een tabel met een rij per verschil, met daaronder de volledige regels van de doelpunten of de gegevens.
  De importer bewaart de invoer en Wikipedia naast elkaar in `match_changes.proposal` (`compare`), zonder migratie.
- **Waarom:** de redacteur ziet in één keer wat anders is.
  Alleen de importer beslist welke namen dezelfde speler zijn, en na een overname staat de invoer niet meer bij de wedstrijd.
- **Gevolg:** een verschil dat al wachtte, is één rij met de twee volledige waarden, tot de import het opnieuw ziet.
- **Alternatieven:** een zin per verschil (minder goed te vergelijken); de volledige regels weglaten (dan mist het verband); de rijen uit de twee regels tekst halen (breekt bij een naam met een komma).
- **Later:** een verschil dat niet in delen te splitsen is, heeft geen volledige regels meer onder de tabel; zie _Een verschil tussen twee bronnen over de gegevens krijgt een rij per gegeven_ (#2868).
