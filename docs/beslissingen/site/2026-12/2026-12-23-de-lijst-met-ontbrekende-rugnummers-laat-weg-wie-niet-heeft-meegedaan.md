# De lijst met ontbrekende rugnummers laat weg wie niet heeft meegedaan

- **Datum:** 23 december 2026
- **Besluit:** de lijst "Rugnummers die ontbreken" laat een speler weg die uit de selectie is en in dat seizoen in geen opstelling staat, geen doelpunt heeft en geen wedstrijden of doelpunten in de cijfers van de selectietabel (#2411).
  Hij telt ook niet mee voor de regel van de helft.
  De regel van een lijst staat op één plek, als voorwaarde in de query (`tookPart` in `@fansite/db/took-part`).
  `usageOf` in `apps/site/src/beheer/players.ts` houdt dezelfde regel voor één speler: wie de regel wijzigt, past beide aan.
- **Waarom:** een speler die het hele seizoen was verhuurd, heeft nooit een rugnummer gehad.
  De import haalt ook spelers uit de selectie die halverwege het seizoen vertrekken.
  Die hebben gespeeld, en hun nummer is te vinden.
- **Alternatieven:** iedereen die uit de selectie is weglaten.
