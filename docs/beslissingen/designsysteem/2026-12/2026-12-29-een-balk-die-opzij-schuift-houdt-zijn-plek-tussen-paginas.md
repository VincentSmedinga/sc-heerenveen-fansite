# Een balk die opzij schuift, houdt zijn plek tussen pagina's

- **Datum:** 29 december 2026
- **Besluit:** de browser bewaart per balk hoe ver hij is geschoven, in `sessionStorage` (#2933).
  Een klein script aan het einde van de rij zet hem terug vóór de eerste weergave.
  De balk schuift daarna alleen als de gemarkeerde link niet helemaal in beeld is, en dan vloeiend, of meteen bij minder beweging.
  - Een balk met een `label` heet naar dat label, de balk in het menu naar de teksten van zijn links, en het hoofdmenu naar zijn `label`.
    Een ander seizoen of een andere competitie in de adressen verandert die naam dus niet.
  - De balk komt tot rust op het begin van een link, zodat scroll snap hem niet verschuift.
  - De balk "Op deze pagina" bewaart niets.
  - Kan de browser niets bewaren, dan begint de balk links, met de gemarkeerde link in beeld.
- **Waarom:** je tikt op een link die je ziet, en dan hoort de balk niet te verspringen.
  Moet hij toch schuiven, dan zie je met een vloeiende beweging waar hij heen gaat.
- **Alternatieven:** alleen de sprong weghalen en de gekozen link links houden: de balk ziet er dan na de tik nog steeds anders uit.
  Alleen CSS met `scroll-initial-target`: voor zover bekend werkt dat niet in Safari en Firefox.
  Pagina's wisselen zonder te laden met `next/link`: een veel grotere wijziging.
