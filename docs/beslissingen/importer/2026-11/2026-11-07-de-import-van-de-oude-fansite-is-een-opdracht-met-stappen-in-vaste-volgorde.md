# De import van de oude fansite is één opdracht met stappen in vaste volgorde

- **Datum:** 7 november 2026
- **Besluit:** `import.mjs --old-site` (`pnpm import:old-site`) leest de bestanden van #875 en draait de stappen één voor één: clubs, wedstrijden, doelpunten en spelers, opstellingen en kaarten.
  Elke stap schrijft alleen wat verschilt en meldt hoeveel rijen hij maakte, wijzigde, ongewijzigd liet of oversloeg.
  Een tweede run verandert niets.
  De opdracht staat in `apps/importer/src/import-old-site.ts`; een stap is een regel in de lijst `oldSiteSteps`.
  Nu bestaan de stappen `clubs` en `matches` (#877).
  **Later:** zie _De stap `matches` leidt ronde, verlenging, strafschoppen en aftrap af uit het bestand_ hieronder (8 november 2026).
- **Waarom:** de volgorde is nodig, want een doelpunt hangt aan een wedstrijd.
  Een Builder kan een stap toevoegen zonder de rest aan te raken.
- **Alternatieven:** een opdracht per stap; dan moet de eigenaar de volgorde onthouden.
