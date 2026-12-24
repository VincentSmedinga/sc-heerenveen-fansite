# Storybook wordt alleen neergezet als een samenvoeging Storybook wijzigt

- **Datum:** 25 oktober 2026
- **Besluit:** Storybook wordt alleen opnieuw neergezet als een samenvoeging bestanden raakt waar Storybook uit bestaat: iets in `packages/design-system/`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` of de workflow zelf.
  Met de hand starten (`workflow_dispatch`) zet het altijd neer.
- **Waarom:** een wijziging aan de site of aan documentatie in `docs/` verandert Storybook niet.
  Zo blijft de host rustig en laat een run in GitHub zien wat er echt veranderde.
- **Hoe:** het filter `paths` staat alleen op de trigger `push`, niet op de hele workflow.
  Op de hele workflow zou het ook de build bij een pull request stoppen, en een regel voor `main` eist de taak `Build Storybook` bij elke pull request.
  Een push naar `main` die geen van de bestanden raakt, start de workflow niet.
- **Alternatieven:** na elke samenvoeging deployen (simpeler, maar elke run zet dezelfde bestanden neer).
- **Later:** 20 december 2026 (#2263): ook een wijziging aan `scripts/retry.sh` zet Storybook neer, omdat de kopieën en de herstart dat script gebruiken (_Een deploy probeert een verbinding met de host zelf opnieuw_ in `werkwijze/`).
