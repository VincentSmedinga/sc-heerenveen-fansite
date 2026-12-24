# De spelregels zijn één kolom, zonder gebieden

- **Datum:** 10 december 2026
- **Besluit:** `/fans/spelregels` heeft een `Page.Main` zonder `areas`, en zijn twee cellen noemen geen gebied (#1790).
  De kop Spelregels en de intro staan in de eerste cel, boven de kaarten in de tweede, op elke breedte.
  Een test van de pagina faalt als een cel een gebied noemt dat de pagina niet heeft.
- **Waarom:** de cellen noemden de gebieden `head` en `main`, maar de pagina had er geen.
  Dan komen beide cellen op dezelfde plek, en lag de kop achter de eerste kaart.
  De pagina heeft geen zijkolom, dus één kolom is genoeg, net als bij Contact en Privacy.
- **Alternatieven:** de `Page.Main` de gebieden `head` en `main` geven; dat geeft dezelfde kolom met meer code.
- **Later:** zie _Elk spel heeft een eigen pagina met spelregels, zonder overzichtspagina_ (21 december 2026, #2268): de pagina's met spelregels hebben een zijkolom en gebieden, en de pagina met alle regels is weg.
