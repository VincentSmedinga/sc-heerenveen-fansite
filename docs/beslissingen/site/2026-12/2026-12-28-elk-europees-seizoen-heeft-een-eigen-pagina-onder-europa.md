# Elk Europees seizoen heeft een eigen pagina onder Europa

- **Datum:** 28 december 2026
- **Besluit:** `/wedstrijden/europa/<seizoen>` toont de Europese wedstrijden en de spelers van een seizoen (#2806).
  De pagina is die van de beker (zie _Elk seizoen in de beker heeft een eigen pagina onder Beker_), met een kaart per toernooi en de tabel van de groepsfase onder de wedstrijden.
  Een seizoen in Per seizoen op Europa opent die pagina.
- **Waarom:** bezoekers kennen de pagina van de beker, en in Per seizoen staat van een seizoen maar één regel.
- **Alternatieven:** de link naar de kaart op Wedstrijden houden; de tabel van de groepsfase in een eigen kaart.
- **Keuzes bij het bouwen:**
  - **De beker en Europa delen de pagina** (`src/competition-season-page.tsx`), zodat ze niet uit elkaar gaan lopen.
  - **De ronde in de kerngetallen** is die van de laatste wedstrijd, zoals Per seizoen die noemt, ook voor het seizoen van nu.
