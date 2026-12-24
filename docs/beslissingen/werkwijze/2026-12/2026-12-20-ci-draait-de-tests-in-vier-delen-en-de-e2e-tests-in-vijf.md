# CI draait de tests in vier delen en de e2e-tests in vijf

- **Datum:** 20 december 2026
- **Besluit:** _Migrate, seed and test_ is vier delen naast elkaar, elk met een eigen MariaDB: de site, `@fansite/db`, de importer en de rest.
  De rest is elk ander pakket met een script `test` en de tests in de hoofdmap, dus een nieuw pakket valt niet buiten CI.
  De migraties en de seed op een lege database draaien in het deel van `@fansite/db`.
  De e2e-tests van `chromium` gaan van drie naar vijf delen; het deel dat artikelen schrijft, houdt zijn eigen database en de rooktest.
  `pnpm test` op je eigen computer draait nog alles.
- **Een deel zonder tests faalt:** `scripts/ci-test.js` start elk pakket en telt de geslaagde tests in de uitvoer van Vitest en `node --test`.
  Een opdracht zonder geslaagde test faalt, want `pnpm --filter` zonder treffer en `node --test` zonder bestand eindigen met exitcode 0.
- **Gemeten (20 december 2026, volledige runs, in seconden):** de klok van de eerste tot de laatste job, en de som van de seconden van alle jobs.

  | Indeling                                              | Klok, mediaan     | Som, mediaan         |
  | ----------------------------------------------------- | ----------------- | -------------------- |
  | Eén testjob, e2e in drie delen (7 runs van PR's)      | 791 (614 tot 949) | 2470 (2171 tot 2578) |
  | Vier testdelen, e2e in vijf delen (3 handmatige runs) | 409 (399 tot 418) | 2573 (2394 tot 2741) |

  Dezelfde tests draaien: 1585 e2e-tests voor en na, en 18.398 tests in de testdelen tegen 18.392 ervoor.
  Die zes erbij zijn de tests van `scripts/ci-test.js`.
  De klok is 48% korter en de som 4% hoger.
  Het deel van de site is nu het langste testdeel (254 tot 371 seconden); het verder splitsen viel buiten dit issue.
  De runs: voor [50637333382](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50637333382), [50632584977](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50632584977), [50627088130](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50627088130), [50614903306](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50614903306), [50559930944](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50559930944), [50559478545](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50559478545) en [50555490559](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50555490559); na [50645423117](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50645423117), [50645425701](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50645425701) en [50645428297](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50645428297).

- **Waarom:** de projecteigenaar wacht op de klok, niet op de minuten.
  Beide ketens moeten korter, want de langste bepaalt de run.
- **Alternatieven:** alleen de tests of alleen de e2e-tests splitsen (dan bepaalt de andere keten de tijd); meer processen per runner (hielp in een eerdere meting weinig).
