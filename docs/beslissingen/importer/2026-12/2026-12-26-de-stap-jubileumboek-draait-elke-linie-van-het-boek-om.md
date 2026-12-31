# De stap `jubileumboek` draait elke linie van het boek om

- **Datum:** 26 december 2026
- **Besluit:** de stap schrijft in `match_appearances.place` eerst de keeper, dan elke linie van de formatie in omgekeerde volgorde, en dan de invallers in de volgorde van het boek.
  Het bestand houdt de volgorde van het boek: alleen de import draait om.
  De stap `opstellingen` van het archief gebruikt dezelfde functie (`turnLines`).
- **Waarom:** het boek noemt een linie van rechts naar links, en de site tekent de eerste speler van een rij links.
  De projecteigenaar herkende dat aan de plaats van de vleugelverdedigers, over beide seizoenen.
- **Gevolg:** de kaart "Basisspelers per positie" telt een opstelling uit het boek nog niet mee.
  Ze sloeg die over omdat links en rechts onbekend waren.
- **Alternatieven:** de volgorde van het boek houden (dan staat elke linie gespiegeld op het veld).
  De bestanden omdraaien (dan zijn ze lastiger naast het boek te leggen).
- **Later:** sinds 30 december 2026 telt de kaart een opstelling uit het boek mee (zie de regel **Later:** bij _Wie stond waar? telt alleen de meest gespeelde formatie_ in `site/`).
