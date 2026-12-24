# De opstelling staat als veld, uit de formatie en de volgorde van de spelers

- **Datum:** 7 november 2026
- **Besluit:** `MatchPitch` (#846) tekent de opstelling van beide teams op een veld.
  De keeper staat vooraan in de lijst, daarna komt de formatie rij voor rij, en elke rij is gelijk verdeeld.
  Een rij van vijf of meer spelers krijgt wat meer ruimte aan de zijkant.
  Een positie per speler leggen we niet vast (#855): het veld rekent de plaats uit de formatie en de volgorde van het formulier.
  Een team zonder formatie, of met een formatie die niet bij de elf spelers past, staat niet op het veld.
  Een zin zegt dat, en de lijst onder het veld noemt de spelers.
  `PitchPlayer` is één speler: een rond vlak met het rugnummer, een ring met de minuten gespeeld, merken voor een doelpunt, een kaart, eruit gewisseld en de aanvoerder, en de achternaam eronder.
  Voor een schermlezer is het veld een lijst per team, "Opstelling `<team>`, `<formatie>`", met één zin per speler in de volgorde van de formatie.
  De tekening is verborgen, en elk merk staat als woord in de zin.
- **Waarom:** de ring om een speler laat de minuten al zien, dus een aparte tijdlijn per speler voegt weinig toe.
  Het veld laat in één blik zien wie waar stond, en de lijst blijft voor wie het veld niet kan zien.
- **Alternatieven:** een minuutas met banen per team (#853) en een balk per speler (#854), uit het ontwerp "Wedstrijdpagina versie 4".
  Een positie per speler opslaan (#855) vraagt nieuwe velden in het formulier.
- **Later:** zie _Het veld is zo groot als er teams op staan_ (8 november 2026): een team zonder bruikbare gegevens staat niet meer op een leeg stuk veld.
  Het andere team staat dan op een half veld, en zonder team is er geen veld.
  Een team zonder formatie heeft een eigen zin, apart van "past de formatie niet bij de spelers".
  Zie ook _Een rij van de opstelling loopt van links naar rechts, in de richting van de aanval_ (13 november 2026): de volgorde binnen een rij is nu vastgelegd.
- **Later:** zie _Een rij van vier staat breder op het veld_ (25 november 2026): ook een rij van vier krijgt meer ruimte.
- **Later:** zie _Het rondje van de tegenstander is gevuld met de clubkleur_ (26 november 2026): een tegenstander met een kleur heeft geen open rondje meer.
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ (30 november 2026): de lijst onder het veld noemt alleen nog de spelers van een team dat niet op het veld staat.
- **Later:** sinds 13 december 2026 staat een rij niet meer overal op één lijn: zie _Op een te smal veld breken de rijen in regels van twee_.
- **Later:** 20 december 2026 (#2223): bij twee of meer doelpunten van een speler staat het aantal bij de bal op het veld.
  Eigen doelpunten tellen apart en hebben een eigen merk.
  Heeft een speler beide, dan staan de twee merken naast elkaar boven het rondje, omdat ze niet tussen de kaart en de speler ernaast passen.
  Alle spelers van zijn ploeg krijgen die ruimte, zodat de rondjes van een rij op één lijn blijven.
  Waarom: meer ballen passen niet bij de merken in de hoeken van een klein rondje, en overlappende ballen zijn niet te tellen.
  Alternatieven: een bal per doelpunt in rijen onder het rondje (de naam zakt en de rijen worden onrustig); overlappende ballen boven of onder het rondje (vanaf drie moeilijk te tellen); altijd één bal (zegt niet hoe vaak); de twee merken rechtsboven (ze bedekken dan de kaart).
