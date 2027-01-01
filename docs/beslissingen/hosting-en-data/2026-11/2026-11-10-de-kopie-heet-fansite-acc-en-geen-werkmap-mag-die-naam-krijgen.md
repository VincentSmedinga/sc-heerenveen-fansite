# De kopie heet `fansite_acc`, en geen werkmap mag die naam krijgen

- **Datum:** 10 november 2026
- **Besluit:** de lokale database heet `fansite_acc`.
  `scripts/worktree-env.js` weigert een werkmap die op die naam uitkomt, en `pnpm worktree:db:drop` laat haar staan.
  De opdracht laadt alleen in `fansite_acc`, en alleen op een server op de eigen computer.
- **Waarom:** de naam past bij de andere databases.
  Een werkmap met de naam `acc` zou anders de kopie als testdatabase gebruiken en leegmaken.
- **Alternatieven:** een naam buiten het voorvoegsel `fansite_`, zoals `acceptance_copy`.
- **Later:** zie _De kopie van productie heet `fansite_prd` en volgt hetzelfde exportplan_: ook `fansite_prd` krijgt geen werkmap, en de code heet nu `database-copy.ts`.
