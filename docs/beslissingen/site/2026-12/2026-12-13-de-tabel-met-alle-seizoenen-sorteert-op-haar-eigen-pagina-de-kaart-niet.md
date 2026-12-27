# De tabel met alle seizoenen sorteert op haar eigen pagina, de kaart niet

- **Datum:** 13 december 2026
- **Besluit:** `/wedstrijden/historie/seizoenen` heeft alle seizoenen met alle kolommen, en elke kolom sorteert (#2057).
  De kaart De seizoenen op Historie toont de 5 nieuwste, sorteert niet, en linkt onder aan naar die pagina.
  Bij het sorteren op Plek komt een plaats in de Eerste divisie na alle plaatsen in de Eredivisie, en een seizoen zonder stand achteraan.
  In de kaart Seizoen voor seizoen is "De seizoenen" een link naar de pagina.
- **Waarom:** op alle seizoenen zoek je een uiterste, en vijf seizoenen sorteren zou misleiden.
  Een eerste plaats in de Eerste divisie is geen eerste plaats van Nederland.
  De grafiek is voor een schermlezer verborgen, dus de zin eronder moet naar alle cijfers leiden (1.1.1).
- **Alternatieven:** ook op de pagina alleen de volgorde van de jaren; op het getal van de plek alleen sorteren.
- **Keuzes bij het bouwen** (13 december 2026):
  - De eerste klik op Plek zet het hoogste getal bovenaan, zoals bij elke kolom met getallen: eerst de Eerste divisie, dan de Eredivisie van 18 naar 1.
    De tweede klik geeft de ranglijst: de Eredivisie van 1 naar 18, dan de Eerste divisie.
    Zo klopt wat een schermlezer hoort ("van laag naar hoog") met wat er staat.
  - Seizoen sorteert als een datum, van oud naar nieuw.
  - De doelpunten sorteren op het doelsaldo (`scoreCell`).
  - Onder de kaart staan alleen regels over de seizoenen die ze toont.
  - De plek van een seizoen lezen de kaart en de pagina met dezelfde functie (`readFinalPlaces`).
    Lukt dat niet, dan staan beide er zonder plek.
- **Later:** zie _Records is een eigen pagina onder Wedstrijden_ en de beslissingen erbij (26 december 2026): de kaart en de pagina heten Seizoenen in cijfers (#2702).
