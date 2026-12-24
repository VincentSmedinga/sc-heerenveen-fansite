# CI toetst de stories alleen bij wijzigingen die ze raken

- **Datum:** 27 oktober 2026
- **Besluit:** de stap `pnpm test:stories` in CI (zie _Axe draait op elke story, in licht en donker_) draait bij een pull request alleen als een gewijzigd bestand in `packages/design-system/` staat, of `pnpm-lock.yaml`, `pnpm-workspace.yaml` of `.github/workflows/ci.yml` is.
  Een push naar `main`, een handmatige run, het label `volledige controle`, een lege of onbekende lijst en een pad dat we niet vertrouwen draaien hem altijd.
  Het script `scripts/ci-changes.js` beslist, naast de controles van de site, en het log zegt er een eigen regel over.
  De regels van _CI slaat de controles van de site over bij wijzigingen die ze niet raken_ gelden voor de site en veranderen niet.
- **Waarom:** de stories staan in het designsysteem en hangen af van de versies van Storybook, Vitest, axe en de browser.
  Een wijziging in `apps/site/` of `docs/` raakt ze niet, en de stap kost lokaal ongeveer 16 seconden en in CI 44 seconden (pull request #357).
  Het lockfile en de workflow staan erbij, omdat een nieuwe versie of een gewijzigde stap de controle zelf verandert.
- **Chrome:** de controle gebruikt in CI het Google Chrome van de runner (`channel: 'chrome'`) en lokaal het Chromium van Playwright, zoals de controle van de site.
  Zo hoeft CI geen browser te installeren.
- **Alternatieven:** de stap altijd draaien (eenvoudiger, maar elke pull request betaalt ervoor); de regel van de site hergebruiken (dan draait hij ook bij elke wijziging in de site, die de stories niet raakt).
- **Later:** sinds 22 november 2026 draait een push naar `main` hem niet als de code al is getoetst door zijn pull request; zie _CI op `main` slaat controles over die de pull request al deed_.
- **Later:** sinds 30 november 2026 draait hij ook bij een wijziging in `packages/shared/`, en publiceert zo'n wijziging het designsysteem opnieuw.
  Het designsysteem gebruikt sinds #1760 de functie uit dat pakket die een getal schrijft.
- **Later:** dezelfde dag verviel dat weer, want het designsysteem hangt niet meer van `packages/shared` af (#1779); zie _Het designsysteem hangt van geen pakket van de Fansite af_ in `designsysteem/`.
