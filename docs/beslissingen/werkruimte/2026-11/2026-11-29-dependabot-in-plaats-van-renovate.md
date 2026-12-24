# Dependabot in plaats van Renovate

- **Datum:** 29 november 2026
- **Besluit:** Dependabot houdt de dependencies en de GitHub Actions bij, zoals in andere projecten van de projecteigenaar.
  De instellingen staan in `.github/dependabot.yml`.
  - Eén keer per week, op maandag.
    De kleine updates (minor en patch) komen in één pull request voor productie, één voor ontwikkeling en één voor de Actions.
  - Een major-update krijgt een eigen pull request; Storybook, typescript-eslint en React blijven elk bij elkaar.
  - Een nieuwe versie wacht drie dagen.
    Beveiligingsupdates wachten niet.
  - De titel is `fix(deps)` voor een dependency in productie, en anders `chore`.
  - TypeScript blijft onder 7 en `@types/node` onder 25.
- **Waarom:** de projecteigenaar wil dat zijn repositories hetzelfde werken, en Dependabot is ingebouwd.
  Een app van een andere partij heeft dan geen schrijfrechten meer nodig.
  De reden om hem niet te gebruiken is vervallen.
  GitHub leest het lockfile van pnpm 12 nu ([dependabot-core#15904](https://github.com/dependabot/dependabot-core/issues/15904), opgelost op 3 november 2026).
  De dependency graph van deze repository noemt de packages en geeft beveiligingsmeldingen.
- **Nadeel:** Dependabot ververst niet de hele lockfile, zoals Renovate deed.
  We rekenen er niet op dat hij `packageManager`, `engines` en `.nvmrc` bijwerkt.
  De image van MariaDB in `compose.yaml` en in de workflows werken we ook met de hand bij.
- **Alternatieven:** Renovate houden, ook in de andere repositories.
  Of per repository verschillen.
