# De zware controles delen de machine

- **Datum:** 1 november 2026
- **Besluit:** de zware controles gebruiken een vast, laag aantal processen en lopen om beurten, over alle worktrees heen.
  Het aantal processen is lokaal twee, in de configuratie en niet in een omgevingsvariabele:
  - `workers` in `apps/site/playwright.config.ts`;
  - `maxWorkers` in de zes `vitest.config.ts`-bestanden (de site, het designsysteem, de MCP-server, `@fansite/db`, de importer en `@fansite/shared`);
  - `--workspace-concurrency=2` voor `pnpm build` en `pnpm test` in de hoofdmap;
  - `--concurrent 2` voor `lint-staged` in `.husky/pre-commit`.

  In CI slaan de runs het slot over en houden Vitest en Playwright hun standaard aantal processen, want een runner heeft één taak: de caps van de configuraties gelden alleen als `CI` niet gezet is.
  `--workspace-concurrency=2` in `package.json` en de time-out van 30 seconden gelden ook in CI; de job _Migrate, seed and test_ duurde met deze wijziging ongeveer 2 minuten 40 tegen 2 minuten 46 op `main`, dus CI werd er niet trager van.
  `pnpm build`, `pnpm test:a11y`, `pnpm test:stories` en de Storybook-build nemen eerst een slot per computer (`scripts/heavy-lock.js`), een map in de temp-map van de gebruiker.
  Wie het slot niet krijgt, meldt wie het heeft en wacht.
  Een slot dat langer dan 30 minuten vastzit of waarvan het proces weg is, neemt de volgende over.
  Wacht een run langer dan 30 minuten, dan draait hij zonder slot.
  De time-out van de tests van `@fansite/db`, de importer en de site is 30 seconden, in plaats van de 5 van Vitest.

- **Reviewer:** de Reviewer draait de zware controles niet meer zelf.
  Hij draait `pnpm lint`, `pnpm typecheck` en de tests van de pakketten die de pull request raakt, en neemt `pnpm build`, `pnpm test:a11y`, `pnpm test:stories` en de build van Storybook over uit CI, vlak voordat hij zijn verslag schrijft.
  Heeft CI een controle overgeslagen die de wijziging wel kan raken, dan draait hij die zelf.
  De hook van de Reviewer laat daarvoor ook `gh run list` en `gh run view` door.
- **Waarom:** twee Builders en een Reviewer brachten de computer van de projecteigenaar (10 kernen) op een belasting van 15,9, en de tests van `packages/db` liepen dan op de time-out van 5 seconden.
  De eigen database en poorten per worktree (zie _Elke werkmap heeft een eigen database en eigen poorten_) haalden de botsingen weg, maar verdelen de processor niet.
  Elke zware controle nam een proces per kern, `pnpm -r` draaide er vier naast elkaar, en dezelfde controles liepen per pull request drie keer: bij de Builder, bij de Reviewer en in CI.
- **Nadeel:** een lokale run van `pnpm test` duurt langer, en een Builder die het slot niet krijgt, wacht.
  Dat kost minder dan een run die op een time-out faalt en opnieuw moet.
- **Alternatieven:** een omgevingsvariabele voor het aantal processen; dat moet iemand onthouden, en de configuratie laat het vanzelf gelden.
  Een snellere computer of een andere CI; dat staat buiten dit issue.
  Minder Builders; het aantal blijft twee.
  Het slot in de repository of in de database; het is een eigenschap van de computer en niet van een worktree, en de tests van de database zijn juist wat hier faalde.
- **Later:** de getallen (twee processen, 30 minuten, 30 seconden) volgen uit een meting op deze computer.
  Is de computer sneller of zijn er meer Builders, dan meten we opnieuw.
- **Later:** sinds 9 november 2026 draait een Builder bij een wijziging die alleen CSS of tokens raakt `pnpm build`, `pnpm test:a11y` en `pnpm test:stories` niet meer zelf (zie _Een wijziging die alleen CSS of tokens raakt, draait lokaal minder_).
- **Later:** sinds 25 november 2026 draait een Builder een zware controle alleen als die het eigen werk toetst of de screenshots levert, en de reviewer draait ook lint, typecheck en tests niet meer zelf (zie _Een Builder test lokaal alleen het eigen werk_ en _De Reviewer neemt de controles uit CI over_).
  Het slot en de grenzen op het aantal processen gelden nog.
- **Later:** sinds 20 december 2026 draait CI `pnpm test` niet meer maar de delen van `scripts/ci-test.js`, dus de grens van twee pakketten tegelijk geldt daar alleen nog voor `pnpm build`; zie _CI draait de tests in vier delen en de e2e-tests in vijf_.
