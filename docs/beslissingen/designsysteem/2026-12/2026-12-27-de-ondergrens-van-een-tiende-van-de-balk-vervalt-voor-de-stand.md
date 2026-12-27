# De ondergrens van een tiende van de balk vervalt voor de stand boven de balk

- **Datum:** 27 december 2026
- **Besluit:** `MatchScoreBar` zet bij elk stuk van de balk zijn stand, ook bij een stuk van minder dan een tiende (#2755).
  Of de stand te zien is, hangt alleen af van de breedte van het stuk.
- **Waarom:** de CSS kijkt al naar de echte breedte van elk stuk, en de ondergrens hield standen tegen die ruim passen.
  Op een breed scherm vielen zo stukken van 6 tot 9 procent weg.
- **Alternatieven:** een lagere ondergrens; die blijft een tweede regel naast de breedte.
