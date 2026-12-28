# Bij grote tekst op een telefoon breekt een naam in een wedstrijdregel met een koppelteken

- **Datum:** 28 december 2026
- **Besluit:** in een venster smaller dan 20em breken de clubs en de doelpuntenmakers in `Match` met een koppelteken af (`hyphens: auto`).
  In de tabel van de stand (`StandingsTable`) blijft een clubnaam heel in een blok smaller dan 14em, zoals op een telefoon met grote tekst, en schuift de tabel opzij.
  Bij gewone tekst verandert er niets (#2823).
- **Waarom:** bij 320 pixels met tekst op 200% is een wedstrijdregel 190 pixels breed, en "Helsingborgs" is daar net breder.
  De naam brak dan zonder streepje bij een willekeurige letter.
  Een wedstrijdregel kan niet opzij schuiven, een tabel wel.
- **Nadeel:** een Nederlandse lettergreep kan een buitenlandse naam verkeerd afbreken, zoals _Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst_ (#1960) al zegt.
  Een browser zet dan ook een koppelteken in een woord dat op de volgende regel had gepast.
- **Alternatieven:** de minuut en de naam los laten afbreken (helpt niet voor de clubs); kleinere tekst; de regel laten schuiven (een wedstrijdregel is geen tabel).
