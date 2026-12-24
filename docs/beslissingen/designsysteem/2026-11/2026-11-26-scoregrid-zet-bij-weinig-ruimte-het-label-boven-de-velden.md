# ScoreGrid zet bij weinig ruimte het label boven de velden

- **Datum:** 26 november 2026
- **Besluit:** onder 13rem eigen breedte staan "Ruststand" en "Eindstand" op een eigen regel, zodat de kolommen van de clubs de volle breedte krijgen (#1686).
  Een veld wordt dan niet breder dan zijn kolom.
  Het raster staat in een `div` die de container is.
  De grens is 13rem, omdat het raster op de site binnen een uitklap in een kaart op 320 pixels 220 pixels heeft (13,75rem), en daar met gewone tekst vier kolommen houdt.
- **Waarom:** thuis blijft links en uit rechts, en de volgorde met het toetsenbord verandert niet.
- **Alternatieven:** een rij per club met kolommen voor ruststand en eindstand: de namen krijgen ruimte, maar de indeling en de volgorde veranderen.
