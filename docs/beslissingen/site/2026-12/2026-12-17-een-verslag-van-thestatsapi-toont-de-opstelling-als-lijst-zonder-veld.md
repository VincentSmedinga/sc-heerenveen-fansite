# Een verslag van TheStatsAPI toont de opstelling als lijst, zonder veld

- **Datum:** 17 december 2026
- **Besluit:** zolang een verslag is zoals de stap het maakte (bron `TheStatsAPI`, zonder `saved_by`), toont de wedstrijdpagina de basis en de bank als lijst, met een zin dat de plaatsen op het veld niet bekend zijn (#2174).
  De formatie staat op de pagina.
  Zo een verslag telt niet mee in "Wie stond waar?".
  Het telt ook niet mee in de lijst met vaste plaatsen en de quiz over de kant van spelers in het beheer.
  De volgorde en de formaties blijven bewaard zoals het bestand ze geeft.
  Slaat een redacteur het verslag op, dan gelden de gewone regels weer.
- **Waarom:** de volgorde van de basisspelers in de bestanden zegt niet wie waar stond.
  Het veld en "Wie stond waar?" lezen die volgorde als plaatsen, dus spelers zouden zelfs in een verkeerde linie staan.
- **Alternatieven:** het veld tekenen met een opmerking dat de plaatsen niet kloppen (toont dan toch verkeerde feiten); de formaties niet bewaren.
- **Later:** sinds 17 december 2026 zet de stap onze basisspelers in een waarschijnlijke volgorde, uit de verslagen van de redactie (zie _De import zet onze basisspelers van TheStatsAPI in een waarschijnlijke volgorde_, #2175).
  De pagina toont zo'n verslag nog steeds als lijst, en het formulier in het beheer zegt dat de volgorde een schatting is.
- **Later:** zie _De kant van een speler verdwijnt uit de database en het beheer_ in `hosting-en-data/` (30 december 2026): de quiz over de kant bestaat niet meer.
  De lijst met vaste plaatsen blijft.
