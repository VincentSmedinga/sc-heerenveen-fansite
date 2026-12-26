# De omgeving `productie` krijgt een verplichte reviewer

- **Datum:** 26 december 2026
- **Besluit:** een taak die de GitHub-omgeving `productie` gebruikt, wacht op de goedkeuring van de projecteigenaar.
  - De projecteigenaar is de enige reviewer, en _Prevent self-review_ staat uit.
  - Geen agent keurt zo'n run goed.
- **Waarom:** de release en de deploy naar productie komen zo los van elkaar, zonder wijziging in de workflows.
- **Nadeel:** ook een import op productie wacht op de goedkeuring.
  Zolang een deploy op goedkeuring wacht, weigert een import op productie.
- **Alternatieven:** de workflow Production tijdelijk uitzetten, maar dat laat een rode run achter.
  De release niet samenvoegen tot productie klaar is, maar dan toont Updates de versie ook op acceptatie niet.
