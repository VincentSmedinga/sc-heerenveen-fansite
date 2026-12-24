# Een Builder draait lokaal niet wat de commit-hook en CI al doen

- **Datum:** 20 december 2026
- **Besluit:** een Builder draait `pnpm lint` niet meer lokaal, behalve na een wijziging aan de regels of de configuratie van ESLint, Stylelint of Prettier.
  `pnpm typecheck` draait één keer, vlak voor de eerste push, en daarna alleen na een herstel in TypeScript.
  Bij een wijziging in `apps/site` draait hij na de laatste commit `pnpm --filter site test:rules` en `vitest run --changed origin/main`, elk één keer.
  Alle tests van de site draait hij niet.
  Na een herstel draait hij alleen de testbestanden die faalden en de tests van wat het herstel raakt.
  Voor de andere pakketten blijft het bij de tests die de gewijzigde code toetsen (#2249).
  De tests van `scripts/`, `apps/site/scripts/` en de hoofdmap draait hij met `node --test`, ook bij een wijziging in de site.
  - `test:rules` draait de tests in `apps/site/src` die bestanden van het project van schijf lezen.
    Ze staan in `apps/site/rules-tests.ts`.
    `src/rules-tests.test.ts` faalt als een test die `node:fs`, `import.meta.glob` of `?raw` gebruikt daar niet in staat.
- **Waarom:** de commit-hook en CI doen lint al, en op 20 december 2026 ging 63% van de actieve tijd van twee Builders naar controles.
  `vitest --changed` volgt imports en ziet een test die een bestand leest dus niet; samen met `test:rules` dekt het wat de wijziging kan raken.
  Gemeten op die dag: de tests die bestanden lezen duurden 4,4 seconden, en bij een smalle wijziging kost dit veel minder dan alle tests.
- **Nadeel:** een fout die alleen de volledige controle van lint ziet, komt pas in CI boven.
  Een test die bestanden leest via een hulpbestand, ziet de controle van de lijst niet.
  Bij een brede wijziging scheelt `--changed` weinig: 398 van de 487 testbestanden in 170 seconden.
- **Alternatieven:** lint één keer voor de push; alleen `test:rules` en de eigen tests (sneller, maar meer rode runs in CI); alle tests één keer.
