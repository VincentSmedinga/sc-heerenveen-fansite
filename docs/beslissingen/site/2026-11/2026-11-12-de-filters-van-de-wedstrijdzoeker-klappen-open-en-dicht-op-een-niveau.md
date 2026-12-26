# De filters van de wedstrijdzoeker klappen open en dicht, op één niveau

- **Datum:** 12 november 2026
- **Besluit:** de filters van `/wedstrijden/zoeken` staan op één niveau: acht rijen die elk openklappen, zonder buitenste kaart en zonder "Meer filters" (#1157).
  De volgorde is Tegenstander, Seizoenen, Competitie, Thuis of uit, Uitslag, Doelpuntenmaker, Dag, Exacte uitslag.
  Alleen Tegenstander en Seizoenen zijn bij het laden open, met en zonder zoekopdracht en op elke breedte; een rij met een foutmelding is ook open.
  De dichte rij toont de keuze: één waarde is die waarde, twee of meer is "2 gekozen", de seizoenen alleen als het bereik niet het volledige is.
- **Waarom:** twee lagen maken het formulier moeilijk te overzien en te bedienen op een telefoon.
  Tegenstander en Seizoenen worden het meest gebruikt en hebben elk één of twee keuzelijsten, dus ze nemen weinig plek in; de groepen vakjes zijn hoog en beginnen dicht.
  Eén regel voor elke breedte en voor of na een zoekopdracht houdt het zonder JavaScript werkend.
  Na een zoekopdracht nemen de filters op een telefoon ongeveer 500 pixels in, en het formulier stuurt de bezoeker al naar `#resultaten`, dus een buitenste inklapper is niet nodig.
- **Alternatieven:** de buitenste kaart houden en alleen "Meer filters" weghalen; alle rijen standaard dicht of open; open of dicht laten afhangen van de breedte of van de keuzes (kan niet zonder JavaScript).
- **Later:** vervangt de uitklapper "Filters" met "Filters · n gekozen" en de uitklapper "Meer filters" uit de beslissing over `/wedstrijden/zoeken` (#1150).
- **Later:** zie _Wedstrijden zoeken kiest wie de strafschoppen won, en de links van de standen gebruiken dat_ (26 december 2026, #2630): de rij Strafschoppen staat onder Uitslag.
