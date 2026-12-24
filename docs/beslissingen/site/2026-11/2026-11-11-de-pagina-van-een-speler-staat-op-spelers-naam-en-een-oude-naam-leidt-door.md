# De pagina van een speler staat op `/spelers/<naam>`, en een oude naam leidt door

- **Datum:** 11 november 2026
- **Besluit:** het adres is de naam van de persoon in kleine letters, zonder accenten en met streepjes, zoals `/spelers/jan-de-vries` (#1079).
  Elke naam die een persoon ooit had, blijft bewaard en leidt door naar zijn adres van nu.
  Bij het samenvoegen van twee personen gaan de namen van de persoon die verdwijnt mee naar de persoon die blijft, zoals de titels in `person_pages`.
  Krijgen twee personen dezelfde naam, dan krijgt de tweede zijn geboortejaar erachter, of zonder geboortejaar zijn nummer.
- **Waarom:** een adres met alleen de naam is te lezen en te raden, net als de adressen van wedstrijden en clubs.
  Een speler kan van naam veranderen en twee personen kunnen in Beheer samengaan (#977); een link van elders moet dan blijven werken.
- **Alternatieven:** de naam met het vaste nummer van de persoon, zoals `/spelers/jan-de-vries-75` (eenvoudiger, maar minder mooi); alleen het nummer (niet te lezen).
