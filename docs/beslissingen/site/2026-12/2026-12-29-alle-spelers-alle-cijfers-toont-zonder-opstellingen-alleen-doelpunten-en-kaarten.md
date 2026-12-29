# Alle spelers, alle cijfers toont zonder opstellingen alleen doelpunten en kaarten

- **Datum:** 29 december 2026
- **Besluit:** heeft de gekozen competitie van een seizoen geen enkele opstelling, dan toont de pagina de spelers met een doelpunt of een kaart, met alleen doelpunten, geel en rood (#2824).
  - **Dezelfde telling** als de kaart Spelers op de seizoenspagina's van de beker en Europa (`playersWithoutLineUps`), maar in een sorteerbare tabel.
    Ze begint op de doelpunten, de meeste eerst, en volgt `?sorteer=`.
    Kennen we bij de keuze geen enkele kaart, dan is er alleen de kolom doelpunten.
  - **Onder de tabel** staat dat we geen opstellingen hebben, van hoeveel wedstrijden we de doelpuntenmakers niet kennen, en of we niet van elke wedstrijd de kaarten kennen.
  - **Wie niet speelde** staat er niet: zonder opstellingen weten we dat niet.
  - **Zonder doelpuntenmakers en zonder kaarten** blijft de melding van eerder.
  - **De link terug** gaat naar Speeltijd: naar Kaarten of Speeltijd per speler, en zonder anker als Speeltijd geen kaarten heeft.
  - **Zoekmachines:** de omschrijving van een seizoen zonder enkele opstelling noemt alleen doelpunten en kaarten.
- **Waarom:** de andere kolommen zouden bij elke speler leeg zijn, en de seizoenspagina's doen het al zo.
  De tabel noemde bovendien alleen wie een kaart had, onder het bijschrift "alle spelers".
- **Alternatieven:** de vijftien kolommen houden en de doelpuntenmakers toevoegen; geen tabel, alleen een verwijzing naar Doelpunten.
  Seizoenen met opstellingen van een deel van de wedstrijden meenemen: dat vraagt twee soorten gegevens in één tabel, en is een eigen issue (#2834).
- **Later:** zie _Met opstellingen van een deel van de wedstrijden tellen doelpunten en kaarten elke wedstrijd_ (29 december 2026, #2834): zo'n seizoen krijgt de tabel met alle cijfers, met streepjes waar we niets weten.
