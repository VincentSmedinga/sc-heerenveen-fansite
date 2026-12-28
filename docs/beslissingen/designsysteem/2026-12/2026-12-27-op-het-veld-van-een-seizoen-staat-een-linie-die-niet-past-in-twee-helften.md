# Op het veld van een seizoen staat een linie die niet past in twee helften

- **Datum:** 27 december 2026
- **Besluit:** (#2788)
  - Is het veld van een seizoen smaller dan 24 rem, dan hebben de namen geen ruimte opzij.
    Het rondje en de letters blijven even groot.
  - Een linie van vier of meer spelers die niet past, staat als twee helften onder elkaar, de grootste boven: 2 en 2, 3 en 2, of 3 en 3.
  - Elke linie is een eigen `li` met `role="none"`, met daarin de helften.
    Een speler is een `div` met `role="listitem"`, dus een schermlezer hoort dezelfde lijst als eerst.
  - Met vijf of meer spelers in een linie staat de korte streep tussen de linies op elk veld onder 24 rem, ook als alles past.
- **Waarom:** vier en één leest als twee linies.
  Een lijst die doorloopt, breekt na de laatste die nog past en kan niet weten hoe ze eerlijk verdeelt.
  Twee helften in een eigen blok lopen als geheel door, met de echte breedte van de namen en zonder script.
  Gemeten in Chromium op 320, 360 en 390 pixels op de 19 seizoenen met een veld.
  Elke linie van vier staat op één regel.
- **Nadeel:** de namen van twee buren kunnen op een smal veld bijna tegen elkaar staan.
  Een linie van drie kan niet in helften: met heel lange namen of grote tekst staat daar 2 en 1.
  Dat geldt ook voor een helft van drie die zelf niet past.
- **Alternatieven:** een vaste breedte waarop een linie breekt (kent de namen niet, dus breekt te vroeg of laat een speler alleen staan); met een script meten (niet zonder JavaScript); een kleiner rondje (alleen niet genoeg) of kleinere letters (slechter leesbaar).
- **Later:** zie _Op een smal seizoensveld staan twee namen minstens 4 pixels uit elkaar_ (28 december 2026, #2794): twee buren staan niet meer bijna tegen elkaar.
