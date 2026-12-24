# Het rondje van de tegenstander is gevuld met de clubkleur

- **Datum:** 26 november 2026
- **Besluit:** een tegenstander met een kleur heeft een gevuld rondje zonder rand, met een zwart of wit rugnummer (#1677).
  Zonder kleur blijft het rondje open.
  `MatchPitchTeam`, `PitchPlayer` en `MatchSubstitutes` krijgen daarvoor `colour`, als `#rrggbb`.
  Alleen zo'n waarde komt op de pagina, en bij sc Heerenveen doet ze niets.
  Het designsysteem kiest zwart of wit: de kleur met het meeste contrast.
  In forced colours blijft het rondje zoals het was.
- **Waarom:** de club is zo in één blik te herkennen, en zwart of wit haalt op elke kleur minstens 4,5:1.
  Gevuld of open zegt daarom niet meer welk team het is.
  De plaats op het veld en de teamnamen doen dat, ook bij een blauwe tegenstander.
  Een lichte kleur zoals geel steekt weinig af tegen het lichte veld (1,3:1).
  Dat aanvaarden we: het rugnummer blijft leesbaar en de ring toont de vorm.
- **Alternatieven:** een open rondje met een dikke rand in de clubkleur en een dunne lijn in de tekstkleur.
