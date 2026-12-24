# Samengevoegd komt uit de pull request, op de kop-SHA

- **Datum:** 14 november 2026
- **Besluit:** een branch geldt als samengevoegd of gesloten via de pull request (`gh`), en alleen als de tip van de branch de kop van die pull request is, of als de tip in `main` zit (gelezen uit `origin/main`).
  Staat er ook een open pull request met dezelfde kop, dan blijft de branch staan.
  Een worktree gaat weg onder dezelfde regel voor zijn HEAD, of als zijn HEAD op `origin` staat.
- **Waarom:** we voegen samen met squash, dus de commits van een branch staan niet in `main`.
  De kop-SHA bewijst dat er na de pull request niets bijkwam.
- **Alternatieven:** `git branch --merged`; dat ziet een squash-merge niet.
  Op de naam van de branch vertrouwen; die kan hergebruikt zijn.
