# Op papier zijn lijsten en tabellen met balken geen grid

- **Datum:** 14 december 2026
- **Besluit:** op papier zijn een lijst met regels die heel moeten blijven, en de plek van een tabel met balken, gewone blokken (#2113).
  De kop van een wedstrijd is dat ook, zodat de feiten eronder heel blijven.
  Een losse lijst, zoals op Onze bronnen, is het ook.
  De ruimte die `gap` gaf, komt daar van een marge.
  Een korte lijst met feiten naast elkaar blijft een grid en blijft in zijn geheel heel.
- **Waarom:** Safari houdt een kind van een grid of flex niet heel: het snijdt een regel van het verloop of een veld door.
  Chrome en Firefox schoven een tabel met balken in zijn geheel naar het volgende vel, omdat haar plek een grid en een container is.
- **Nadeel:** een nieuwe lijst of een nieuw blok moet dit ook doen, en geen test ziet of het ontbreekt.
  Een rij van een tabel met twee regels tekst snijdt Safari nog steeds door.
  Zeggen de cellen ook dat ze heel blijven, dan staan de cijfers niet meer op één lijn.
- **Alternatieven:** de lijsten ook op het scherm als blok (verandert het scherm); in Safari niets doen.
- **Later:** ook de helften van het verloop en de wissels van twee teams zijn op papier geen grid meer (15 december 2026, #2141).
  Zie _Op papier staan de helften van het verloop en de wissels niet in een grid_.
