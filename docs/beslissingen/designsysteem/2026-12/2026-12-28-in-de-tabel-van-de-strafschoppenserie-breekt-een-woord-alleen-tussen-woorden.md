# In de tabel van de strafschoppenserie breekt een naam alleen tussen woorden, op elke breedte

- **Datum:** 28 december 2026
- **Besluit:** de cellen van de tabel van `MatchPenaltySeries` hebben `overflow-wrap: break-word`, ook met gewone tekst op 320 pixels (#2801).
  Past de tabel niet, dan schuift ze opzij binnen haar kaart.
  De containerregel voor een kaart smaller dan 15 rem vervalt.
- **Waarom:** bij 320 pixels stond er "Heerenve / en", "Haverka / mp" en "Stellingw / erf".
  Een naam van een speler of club krijgt nooit een streepje, dus schuiven is de weg.
- **Nadeel:** op een telefoon van 320 pixels schuift de tabel een klein stukje, ook met gewone tekst.
- **Alternatieven:** een afbreekstreepje in de tabel (`hyphens: auto`), zoals in een smalle kaarttitel; dat past niet bij namen.
