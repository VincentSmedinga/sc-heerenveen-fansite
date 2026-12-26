# De kaart met topscorers toont alle doelpuntenmakers

- **Datum:** 26 oktober 2026
- **Besluit:** de kaart "Topscorers" toont iedereen die dit seizoen voor sc Heerenveen scoorde, niet alleen de beste vijf.
- **Waarom:** een supporter wil zien wie er scoorde, ook als dat een speler met één doelpunt is.
  De selectie scoort in een seizoen met een tiental spelers, dus de lijst blijft overzichtelijk, en de balken laten het verschil tussen de eerste en de rest zien.
- **Hoe:** de grens van vijf rijen (met de gelijkstaanden tot hoogstens acht) en de code die haar toepast, `topScorersShown`, zijn vervallen: de kaart toont wat `topScorersOf` geeft.
  Het aantal spelers staat in een zichtbare regel onder de tabel ("11 spelers hebben gescoord"), en niet in het bijschrift, want alleen een schermlezer krijgt het bijschrift.
  De telling blijft op één plek, `topScorersOf`, want #333 laat haar later per speler in plaats van per naam tellen.
- **Alternatieven:** de beste vijf houden, met gelijkstaanden (korter, maar de rest blijft onzichtbaar); de beste vijf met een knop voor de rest (extra stap en meer code, terwijl de lijst kort genoeg is).
- **Later:** de kaart heet sinds 26 oktober 2026 "Doelpuntenmakers" en het aantal spelers staat sinds die dag onder de kop en niet meer onder de tabel; zie _De kaart heet Doelpuntenmakers, met het aantal spelers onder de kop_.
- **Later:** zie _Statistieken toont de top 5 van de doelpuntenmakers, en de volledige lijst staat op Spelers_ (31 oktober 2026): de kaart op `/statistieken` toont de top 5, met alle gelijke plekken; alle doelpuntenmakers staan op `/statistieken/spelers`.
- **Later:** zie _Op /wedstrijden hebben de kaarten met cijfers een zacht en een warm vlak, en de uitslagen staan in de hoofdkolom_.
  De zijbalk heet nu "De stand, de ranglijsten en de doelpunten per kwartier".

- **Later:** zie _Een ranglijst heeft alleen staven als de getallen echt verschillen_ (26 december 2026, #2650) in `designsysteem/`: een staaf staat er alleen nog als het hoogste getal 6 of meer is en het laatste getoonde hoogstens driekwart daarvan.
