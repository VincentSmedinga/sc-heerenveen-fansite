# De kaart Selectie toont de positie en het land van het seizoen, en anders die van de persoon

- **Datum:** 10 november 2026
- **Besluit:** `listSeasonPlayers` geeft de positie van de rij van het seizoen, en anders de linie van de persoon (#1051).
  Het land werkt op dezelfde manier: `players.country`, en anders `persons.country`.
  Een speler zonder beide staat onder "Positie onbekend", zoals eerder, en een speler zonder land houdt een lege plek.
  Het besluit over de gegevens zelf staat in `importer/`, onder _Een persoon heeft een linie en een land, en een seizoen kan afwijken_.
- **Waarom:** een speler zonder positie in een seizoen viel weg uit de lijst per positie, terwijl we zijn linie wel kenden.
- **Alternatieven:** de linie van de persoon naar elke rij van een seizoen kopiëren (dezelfde gegevens op tientallen plekken, en een verbetering komt niet overal aan).
- **Later:** sinds 16 november 2026 (#1287) geeft `listSeasonPlayers` het land van de persoon, en anders dat van de rij; zie _Een speler heeft in elk seizoen het land van zijn persoon_ in `importer/`.
  De positie blijft zoals hier.
