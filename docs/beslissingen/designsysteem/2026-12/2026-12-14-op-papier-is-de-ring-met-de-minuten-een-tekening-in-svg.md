# Op papier is de ring met de minuten een tekening in SVG

- **Datum:** 14 december 2026
- **Besluit:** `PlayerDisc` tekent de ring met de minuten ook als twee cirkels in SVG: de baan en de boog (#2127).
  Die tekening is alleen op papier te zien, en daar in elke browser.
  Op het scherm, en op papier met geforceerde kleuren, blijft de ring van CSS.
  De boog begint op zijn plek door de streepjes van de lijn, niet door de tekening te draaien.
- **Waarom:** Safari drukt geen `conic-gradient` af, en daar is de ring op het scherm van gemaakt.
  Een gedraaide tekening zette Firefox na een nieuw vel naast de schijf.
- **Nadeel:** de ring staat twee keer in het HTML.
- **Alternatieven:** de SVG ook op het scherm (dan verandert het scherm, ook met geforceerde kleuren); de SVG alleen in Safari (CSS kent daar geen nette voorwaarde voor).
