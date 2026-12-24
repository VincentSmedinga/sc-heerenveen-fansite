# De wedstrijden onder een rij kunnen de competitie noemen, en het bijschrift is te kiezen

- **Datum:** 13 december 2026
- **Besluit:** `TopScorersTable` krijgt twee opties voor de wedstrijden onder een rij (#2060).
  Zonder de twee verandert er niets.
  - `competition` op een wedstrijd: de competitie staat achter de datum.
    Heeft een speler zo'n wedstrijd, dan staan datum en competitie op elke breedte boven de wedstrijd.
    De kolom Datum valt dan weg, en de kolomkoppen zijn alleen voor schermlezers.
  - `matchesCaption` op een speler: het verborgen bijschrift van de wedstrijden onder die rij.
    Zonder staat er "De wedstrijden waarin <naam> scoorde".
- **Waarom:** in een lijst over alle seizoenen zegt de datum niet in welke competitie de wedstrijd was.
  Een kolom ernaast past niet op een telefoon, en boven de wedstrijd past de competitie altijd.
  "Waarin hij scoorde" klopt niet bij de zeges die iemand besliste.
- **Alternatieven:** een kolom Competitie; de competitie achter de wedstrijd; een eigen component voor de matchwinnaars.
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): de competitie staat achter de datum op de tweede regel, onder de wedstrijd, en `matchesCaption` is de naam van de lijst.
  Zonder `matchesCaption` blijft die naam "De wedstrijden waarin <naam> scoorde".
