# ESPN NL leest ook de algemene feed

- **Datum:** 18 november 2026
- **Besluit:** de bron ESPN krijgt twee feeds, `https://www.espn.nl/espn/rss/soccer/news` en `https://www.espn.nl/espn/rss/news`, allebei met het filter `club`.
  Een bericht dat in beide staat, komt één keer in het nieuws, want de link is dezelfde.
- **Waarom:** het bericht van ESPN NL over de club van 18 november 2026 stond niet in de voetbalfeed, want die heeft 25 berichten die ESPN kiest.
  De algemene feed had het wel (72 berichten over zes dagen), maar mist op zijn beurt vier berichten van 17 november 2026 die de voetbalfeed heeft.
  Samen missen we niets.
  De algemene feed heeft ook berichten over andere sporten (1 over NBA en 1 over NFL), maar het filter kijkt naar de kop en laat ze niet door.
- **Alternatieven:** alleen de algemene feed (mist de vier berichten die alleen in de voetbalfeed staan); een regel die links buiten `/voetbal/` weglaat (extra code zonder gemeten winst).
