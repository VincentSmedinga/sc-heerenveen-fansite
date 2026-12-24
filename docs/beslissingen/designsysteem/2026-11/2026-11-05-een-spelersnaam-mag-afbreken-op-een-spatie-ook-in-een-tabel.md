# Een spelersnaam mag afbreken op een spatie, ook in een tabel

- **Datum:** 5 november 2026
- **Besluit:** een spelersnaam breekt af op een spatie op elke plek waar de site hem toont, ook in de rijkop van `TopScorersTable` met meer dan één speler (#728).
  Een woord dat langer is dan de regel breekt overal (`overflow-wrap: anywhere` van `PlayerName`).
  - **Wat weg is:** het blok om elke naam met zijn komma (`hf-top-scorers-name`, `display: inline-block`) en het bestand `top-scorers-table.css`.
    De komma staat direct achter de naam, dus ze blijft bij de laatste regel van die naam.
  - **Wat blijft:** de uitslagen en getallen op één regel (`white-space: nowrap` op `td.hf-numeric` in een tabel die sorteert), en de spatie die niet afbreekt tussen de minuut en de naam in de regel met doelpuntenmakers van `Match`: een minuut hoort niet alleen aan het eind van een regel te staan.
- **Waarom:** de projecteigenaar vindt het te streng en het werkt op een telefoon niet goed: een lange naam laat de rij hoger worden of de kolom breder.
  Een naam die mag afbreken, laat de kolom met namen krimpen in plaats van de tabel te verbreden.
- **Nadeel:** een naam kan over twee regels staan, zodat "Van der" en "Meer" uit elkaar staan.
- **Alternatieven:** het blok laten staan (de rij blijft rustig, maar de naam bepaalt de breedte van de kolom); een spatie die niet afbreekt in de naam zelf (dezelfde streng als het blok, maar dan in elke tabel en lijst).
- **Later:** vervangt de regel "Het afbreken" in _Een rij van de tabel met doelpuntenmakers heeft een of meer spelers_ (4 november 2026).
- **Later:** sinds 1 december 2026 breekt een woord van een naam in de eerste kolom van een `DataTable.More` met alle kolommen alleen als het breder is dan het vlak van de tabel; zie _Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift_ (#1813).
- **Later:** sinds 6 december 2026 krijgt een naam van een speler nooit een koppelteken (`hyphens: manual` op `PlayerName`); zie _Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst_ (#1960).
  `overflow-wrap: anywhere` blijft.
