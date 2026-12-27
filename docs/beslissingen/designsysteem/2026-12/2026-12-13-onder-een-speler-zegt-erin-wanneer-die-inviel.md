# Onder een speler zegt "erin" wanneer die inviel

- **Datum:** 13 december 2026
- **Besluit:** `TopScorersTableMatch` heeft een optioneel veld `cameOn`, met de minuut en de blessuretijd van de wissel (#2098).
  Het staat na de datum als "erin 70’" of "erin 45+2’", en "erin" breekt niet los van zijn minuut.
  Een schermlezer hoort "ingevallen in minuut 70".
  Zonder `cameOn` is de regel zoals hij was.
- **Waarom:** de regel staat in een smalle zijkolom, en "erin" is kort en zegt wat er gebeurde.
  Met een veld schrijft de tabel de minuut op dezelfde manier als die van een doelpunt, ook voor een schermlezer.
- **Alternatieven:** de pagina geeft zelf een tekst mee (dan staat de schrijfwijze van een minuut op twee plekken); "ingevallen 70’" (langer dan de zijkolom aankan naast de datum).
- **Later:** zie _Onder een opengeklapte rij staat vóór elk moment zijn pictogram_: de pijl staat in plaats van het woord "erin".
  Het veld `cameOn` en wat een schermlezer hoort blijven.
