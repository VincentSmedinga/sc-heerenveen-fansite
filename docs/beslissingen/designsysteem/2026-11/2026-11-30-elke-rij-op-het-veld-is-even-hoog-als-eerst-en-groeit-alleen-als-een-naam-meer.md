# Elke rij op het veld is even hoog als eerst, en groeit alleen als een naam meer vraagt

- **Datum:** 30 november 2026
- **Besluit:** `MatchPitch` zet elk team op een raster op zijn eigen helft, zonder vaste verhouding en zonder script dat meet (#1743).
  - Rechtop is elke rij van de formatie een spoor.
    Het is minstens zo hoog als de rij op een veld van 5 bij 11, en hoger als een naam dat vraagt.
    Liggend geldt hetzelfde met 16 bij 9, of 3 bij 2 met vijf in een rij of vijf rijen.
  - Passen alle namen, dan staan de spelers rechtop op dezelfde plek als eerst.
    Liggend staat elke speler met zijn naam in het midden van zijn eigen stuk van de kolom, en niet meer met zijn rondje op die plek.
  - De namen van de aanval van de tegenstander mogen rechtop over de middenlijn lopen, tot aan de rondjes van onze aanval.
    De middenlijn ligt tussen de twee rasters, ook als het ene hoger is dan het andere.
  - Onder 24 rem heeft een naam minder ruimte opzij (0,125 rem).
  - Met vijf rijen is een naam liggend iets smaller, zodat de merken van de spelers ernaast hem niet bedekken.
- **Waarom:** het veld wordt alleen hoger waar de namen dat nodig hebben, ook met de tekstafstand van WCAG 1.4.12 en met vijf rijen.
  Gemeten in Chromium en WebKit met 284 verschillende opstellingen uit de kopie van acceptatie van 25 november 2026: op 320 pixels is het veld in de helft van de opstellingen hoogstens 2 pixels hoger, en in het uiterste geval 76.
  Op 390 pixels is dat hoogstens 8 pixels.
  Op 320, 360 en 390 pixels is geen naam afgekapt en valt geen naam over een andere naam, een rondje of een merk, ook niet met verzonnen lange namen, zes en zeven in een rij en vijf rijen.
- **Nadeel:** twee wedstrijden hebben niet meer precies even hoge velden.
- **Alternatieven:** het veld onder 24 rem altijd 5 bij 14 maken (op 320 pixels ongeveer 150 pixels hoger bij elke opstelling, met namen over de rondjes bij de tekstafstand van WCAG 1.4.12, en vijf rijen passen niet); een vaste verhouding per formatie (houdt geen rekening met de namen en de tekstafstand); met een script meten.
- **Later:** zie _Op een te smal veld breken de rijen in regels van twee_ (13 december 2026): waar het veld te smal is voor de formaties, is een spoor geen rij van de formatie maar een regel van hoogstens twee spelers.
  Daar hebben de rijen geen vaste hoogte, en de namen van de aanval van de tegenstander lopen er niet over de middenlijn.
- **Later:** zie _Op het veld bepalen de namen hoeveel spelers naast elkaar staan_ (27 december 2026, #2765): rechtop is een team geen raster meer.
  Een linie die niet past, loopt door op een volgende regel.
  Liggend is het nog een raster.
- **Later:** zie _Het kleine veld en de staande opstelling van één team zijn vierkant_ (2 januari 2027, #3082): op een rechtop half veld van een wedstrijd verdelen de linies de hoogte van een vierkant.
