# De grijze staaf staat in licht op volle sterkte

- **Datum:** 26 december 2026
- **Besluit:** in licht neemt een staaf, deel of plak van een gelijkspel zijn hele grijs, in donker 80% (#2613).
  - Grijs-550 haalt op volle sterkte minstens 3,9:1 op elk licht vlak; op 80% 2,84:1 op het sterke vlak.
  - Grijs-300 haalt op 80% in donker minstens 4,1:1.
  - `--hf-chart-draw-strength` in `colour.css` draagt de sterkte.
    `light-dark()` kent alleen kleuren, dus de manieren om in donker te zijn staan uitgeschreven, en `data-theme` op een element telt voor alles erin.
    Op papier is het altijd 100%.
  - Een plak van een taartgrafiek heeft in licht daarom geen stappen meer tussen plakken van een gelijkspel; de omlijning en de waarden houden ze uit elkaar.
- **Waarom:** op 80% haalt de grijze staaf geen 3:1 op het sterke en het warme vlak.
- **Alternatieven:** 80% houden met een donkerder grijs (de balk is dan niet lichter dan de tekst).
