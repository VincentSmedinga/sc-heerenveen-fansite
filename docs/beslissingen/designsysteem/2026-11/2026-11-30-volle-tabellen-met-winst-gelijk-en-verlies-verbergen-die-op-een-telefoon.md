# Volle tabellen met winst, gelijk en verlies verbergen die op een telefoon

- **Datum:** 30 november 2026
- **Besluit:** staat er naast gespeeld, winst, gelijk en verlies nog een cijferkolom, dan staan winst, gelijk en verlies bij weinig ruimte achter "Toon meer" (#1761).
- **Waarom:** gespeeld en de uitkomst (doelpunten of punten per wedstrijd) vertellen het meeste, en de rest is een druk op de knop weg.
- **Alternatieven:** alleen Per competitie en Resultaten per hoofdtrainer; daarnaast ook lange tabellen inkorten tot de eerste tien rijen.
- **Keuzes bij het bouwen:**
  - `RecordTable` markeert die drie kolommen zelf; een pagina zet hem in `DataTable.More`, zoals Onze uitslagen tegen een club.
  - De twee tabellen van Hoe de wedstrijden verlopen delen één knop, want ze delen hun kolommen en de legenda.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): de kaart Hoe de wedstrijden verlopen heeft geen knop meer, want alle kolommen passen op een telefoon.
