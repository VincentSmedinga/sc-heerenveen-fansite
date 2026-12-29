# De wachtrij van de database is 1000 en een appproces heeft één pool

- **Datum:** 23 december 2026
- **Besluit:** `DATABASE_QUEUE_LIMIT` is standaard 1000 (was 50), en een appproces heeft voor pagina's en routes samen één pool (#2448).
  De pool staat op `globalThis`, want de build zet de module in meer dan één bundel.
  De pool van de migratie bij het starten blijft apart.
- **Waarom:** een spelerspagina die niet in het geheugen staat, zet tot 11 queries in de wachtrij.
  Een handvol pagina's tegelijk vulde de wachtrij van 50, en elke volgende query faalde direct.
  De tijd die een query mag wachten (3 seconden) is al de rem.
  Twee pools per proces maakten de rekensom met de 20 van de host fout.
- **Alternatieven:** geen grens (bij een database die blijft hangen groeit de wachtrij zonder eind); een grotere pool (hielp niet, en past niet in de 20 bij 6 processen); minder queries tegelijk per pagina (meer code, en bij 100 pagina's zit 50 dan nog vol); lezingen delen tussen verzoeken (gebeurt al per speler, maar een piek vraagt verschillende spelers); de som op 4 per proces zetten met `DATABASE_POOL_SIZE=1` (halveert wat pagina's krijgen).
- **Later:** sinds 29 december 2026 is die tijd standaard 10 seconden (zie _Een query wacht tot 10 seconden op een vrije verbinding_).
  De wachtrij van 1000 en de ene pool per appproces blijven.
