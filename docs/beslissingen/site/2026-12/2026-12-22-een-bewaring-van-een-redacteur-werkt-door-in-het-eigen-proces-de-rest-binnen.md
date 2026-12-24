# Een bewaring van een redacteur werkt door in het eigen proces, de rest binnen vijf minuten

- **Datum:** 22 december 2026
- **Besluit:** een actie van het beheer die iets opslaat wat de spelerspagina toont, voert die opslag uit met `forgettingPlayerPages`, dat daarna alle bewaarde spelersgegevens van dat proces vergeet.
  `apps/site/src/beheer/player-cache-actions.test.ts` faalt bij een actie die dat niet doet en niet met een reden is uitgezonderd.
  Een ander proces van de app en de import werken door na hoogstens 5 minuten.
- **Waarom:** alles vergeten is eenvoudig en kost weinig, want een redacteur bewaart zelden.
  De import draait in een ander proces en kan de site niet waarschuwen.
- **Alternatieven:** alleen de speler vergeten die is gewijzigd (een wedstrijd raakt veel spelers, en een vergeten speler blijft ongemerkt oud); een versienummer in de database dat elke weergave leest (een extra opdracht en een migratie).
