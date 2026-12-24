# De kaart heet Doelpuntenmakers, met het aantal spelers onder de kop

- **Datum:** 26 oktober 2026
- **Besluit:** de kaart "Topscorers" op `/wedstrijden` heet "Doelpuntenmakers", en het aantal spelers staat direct onder de kop, boven de tabel.
- **Waarom:** de kaart toont alle spelers die scoorden, niet alleen de beste, en "Topscorers" belooft een top.
  Het aantal onder de kop is dezelfde plek en stijl als bij "De nul gehouden", zodat de kaarten op elkaar lijken.
- **Hoe:** de kop heeft het anker `doelpuntenmakers`, dat in `src/anchors.ts` staat.
  Het oude anker `topscorers` blijft staan als oud anker (`aliases`) op de kop, zoals `nul-gehouden` bij de nul gehouden, en staat ook nog in `src/anchors.ts`, zodat de rooktest het blijft toetsen.
  De regel met het aantal is gewone tekst en geen kleine tekst (`meta`) meer, net als bij de nul gehouden.
  Het bijschrift van de tabel zegt "Doelpuntenmakers van sc Heerenveen in het seizoen …".
  De namen in de code (`TopScorers`, `topScorersOf`, `TopScorersTable`) blijven, omdat bezoekers ze niet zien.
- **Alternatieven:** "Topscorers" houden (kort en bekend, maar niet meer waar); "Wie scoorde" (dichter bij de spreektaal, maar minder netjes als kop).
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): de kaart en zijn ankers `doelpuntenmakers` en `topscorers` staan straks op `/statistieken`.
- **Later:** zie _Statistieken toont de top 5 van de doelpuntenmakers, en de volledige lijst staat op Spelers_ (31 oktober 2026): de kaart staat met zijn ankers op `/statistieken` als top 5 en op `/statistieken/spelers` met alle spelers.
