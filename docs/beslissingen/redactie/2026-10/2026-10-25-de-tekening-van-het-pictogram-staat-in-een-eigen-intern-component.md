# De tekening van het pictogram staat in een eigen intern component

- **Datum:** 25 oktober 2026
- **Besluit:** de tekening van het pictogram voor een externe link staat in `ExternalLinkIcon`, in een eigen map met een eigen CSS-bestand (`external-link-icon.css`) en een eigen test.
  `NewsItem` en `Navigation` gebruiken het.
  Het component staat niet in de uitvoer van het package en heeft geen eigen story: het pictogram is een onderdeel van die twee, en hun stories tonen het in licht en donker.
  De grootte, de ruimte ervoor en de plaats in de regel zijn voor de nieuwsregel en het menu gelijk.
- **Waarom:** één tekening betekent één plek om aan te passen, en het pictogram ziet er overal hetzelfde uit.
  Een bezoeker of een pagina heeft het niet los nodig; wie het nodig heeft, kan het later exporteren.
  Dit volgt `Pompebled` in de map van het logo, dat ook een intern onderdeel zonder eigen story is.
- **Alternatieven:** het pictogram exporteren uit het package; dat maakt er een deel van de interface van, terwijl niets op de site het los gebruikt.
  Of de tekening in beide componenten laten staan; dan lopen ze uit elkaar.
- **Later:** zie _Pictogrammen zijn zelf getekend, bij een link erachter en bij een knop ervoor_; `ExternalLinkIcon` is daarin opgegaan in `Icon`.
