# De grenzen op grootte gaan naar de maten van productie, met dezelfde marge van 5%

- **Datum:** 31 december 2026
- **Besluit:** `fixed.baselineKiB` in `.github/lighthouse.json` gaat naar de maten van productie van nu, en `sizeMarginPercent` blijft 5 (#3032).
- **Waarom:** een controle die altijd rood is, laat een nieuwe sprong niet zien.
  De marge is ongeveer 8 KiB JavaScript.
  Groeit de site zo snel als in december, dan is de controle binnen twee weken weer rood.
  Dan kijken we wat er groter werd, binnen een week zoals afgesproken.
- **Alternatieven:** alleen de waarden verhogen die nu falen; het artikel van de redactie en `/bronnen` zitten dan binnen 1 KiB van de grens.
  Een marge van 10%; een sprong valt dan later op.
  Eerst de pagina's lichter maken; de controle blijft tot dan rood.
