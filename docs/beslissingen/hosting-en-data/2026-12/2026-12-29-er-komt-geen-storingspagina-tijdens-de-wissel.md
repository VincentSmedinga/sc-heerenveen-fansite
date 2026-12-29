# Er komt geen storingspagina tijdens de wissel

- **Datum:** 29 december 2026
- **Besluit:** tijdens de wissel van de mappen tonen we de storingspagina niet (#2850).
- **Waarom:** de wissel duurt te kort om iets te tonen.
  Een bezoeker ziet de oude of de nieuwe site.
  De storingspagina komt er alleen als de nieuwe app niet antwoordt, zoals nu.
- **Alternatieven:** de storingspagina tonen tijdens de kopie (elke deploy een onderbreking, en een regel in `.htaccess` die aan kan blijven staan).
