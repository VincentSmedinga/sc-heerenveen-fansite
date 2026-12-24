# De kaart Selectie toont de vlag van het land, en een speler zonder land krijgt een lege plek

- **Datum:** 9 november 2026
- **Besluit:** `SeasonSquadCard` geeft het land van elke speler (`listSeasonPlayers`, `players.country`, #946) door aan `PlayerName` (#947).
  Staat er in een deel van de lijst (de spelers van één positie) niemand met een land, dan krijgt dat deel geen plek voor een vlag, net als bij het rugnummer.
  Staat er wel iemand, dan krijgt een speler zonder land of zonder vlag in onze set een lege plek van dezelfde breedte.
- **Waarom:** de namen van één deel blijven zo op één lijn, en een seizoen zonder landen (de tabellen van 1990/91 tot 2005/06) verandert niet.
- **Alternatieven:** de plek altijd tonen (een lege kolom in een lijst zonder één land); de vlag overal waar een speler staat (veel componenten, en tegenstanders hebben geen land).
- **Later:** een speler met een land zonder tekening krijgt geen lege plek meer, maar de landcode in een kader van dezelfde breedte (10 november 2026, #1071); alleen een speler zonder land houdt de lege plek.
