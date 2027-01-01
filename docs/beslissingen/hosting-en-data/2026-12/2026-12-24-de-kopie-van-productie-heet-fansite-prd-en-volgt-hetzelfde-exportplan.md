# De kopie van productie heet `fansite_prd` en volgt hetzelfde exportplan

- **Datum:** 24 december 2026
- **Besluit:** de kopie van productie heet `fansite_prd` en staat naast `fansite_acc`.
  - `pnpm db:pull-production` en `pnpm db:pull-acceptance` delen hun code en `export-plan.ts`.
  - De instellingen `ACCEPTANCE_SSH_*` gelden voor beide; alleen `PRODUCTION_APP_PATH` komt erbij.
- **Waarom:** na de eerste kopie staan de gegevens van de redactie alleen op productie.
  Een eigen database houdt beide kopieën tegelijk bruikbaar, en één lijst zegt wat persoonlijk is.
- **Alternatieven:** `fansite_acc` met gegevens van productie vullen; een aparte, strengere lijst voor productie.
