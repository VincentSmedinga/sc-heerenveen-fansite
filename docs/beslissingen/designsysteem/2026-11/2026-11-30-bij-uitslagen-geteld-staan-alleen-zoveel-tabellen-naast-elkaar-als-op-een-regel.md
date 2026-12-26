# Bij Uitslagen geteld staan alleen zoveel tabellen naast elkaar als op één regel passen

- **Datum:** 30 november 2026
- **Besluit:** hoeveel tabellen naast elkaar staan, hangt af van de ruimte die hun uitslagen en aantallen nodig hebben (#1777).
  Bij alle seizoenen zijn dat er op een telefoon twee, en met aantallen van één cijfer blijven het er drie.
  Een uitslag breekt nooit af.
- **Waarom:** een uitslag lees je alleen goed op één regel.
  Bij een seizoen is er ruimte voor drie, en dat overzicht houden we.
- **Alternatieven:** op een telefoon altijd hoogstens twee (een seizoen verliest zijn drie kolommen zonder reden); drie houden met minder ruimte, een kleiner vakje of kleinere letters (met drie cijfers past dat bijna niet, en met 11–0 niet); het aantal onder de uitslag (de kaart wordt veel hoger).
- **Keuzes bij het bouwen:**
  - De pagina geeft `DataTable.Group` met `rowLength` mee hoeveel tekens de langste uitslag en het langste aantal samen zijn.
    CSS rekent daar de breedte van een kolom uit, zonder JavaScript.
    Zelf uit de rijen tellen in het component was het alternatief; dan verandert ook elke andere groep.
  - Het label achter een merkteken staat in een eigen element, zodat het niet breekt en het vakje er bij weinig ruimte boven mag staan.
- **Later:** zie _Een `DataTable.Group` met `rowLength` zet hoogstens drie tabellen naast elkaar, op vaste plaatsen_ (26 december 2026): de plaatsen staan vast, en op een telefoon van 390 pixels staan ze ook bij alle seizoenen met drie naast elkaar.
