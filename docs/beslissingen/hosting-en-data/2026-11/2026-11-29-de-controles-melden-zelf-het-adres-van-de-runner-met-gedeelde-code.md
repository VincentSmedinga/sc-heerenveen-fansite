# De controles melden zelf het adres van de runner, met gedeelde code

- **Datum:** 29 november 2026
- **Besluit:** `check-storybook.js` en `check.js` vragen na een fout zelf het adres van de runner, met `apps/design-system-mcp/scripts/host-ssh.js`.
  `check-sources.js` gebruikt dezelfde code.
  - De twee stappen in de workflow krijgen daarvoor `SSH_HOST` en `SSH_USER`, en gebruiken de sleutel van de deploy.
    Met de naam van het account halen ze die ook uit wat de host stuurde.
  - Van het antwoord over SSH komt alleen een geldig IP-adres in het log.
- **Waarom:** zo staan de tijd, het adres en het antwoord in het log van dezelfde stap, zoals bij acceptatie.
  Eén test toetst de code voor alle drie de controles.
- **Nadeel:** falen beide controles, dan staat het adres twee keer in de run.
- **Alternatieven:** een eigen stap in de workflow na de controles (de scripts krijgen dan toch de naam van het account, en de tijd is die van na de laatste controle); de code in de scripts kopiëren (twee versies die uit elkaar lopen).
