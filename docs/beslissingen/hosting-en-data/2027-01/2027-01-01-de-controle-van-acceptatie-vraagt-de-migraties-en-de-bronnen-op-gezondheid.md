# De controle van acceptatie vraagt de migraties en de bronnen op /gezondheid

- **Datum:** 1 januari 2027
- **Besluit:** `/gezondheid` antwoordt op acceptatie met 200 als de nieuwste migratie is gedraaid, de Leeuwarder Courant in het register staat en de testbron er niet staat.
  Anders is het 503.
  Buiten acceptatie bestaat het adres niet.
- **Waarom:** de controle na de deploy las dit eerder van `/bronnen`, en die pagina zit nu achter de poort.
  Zo toetst ze nog hetzelfde, zonder iets over de site te tonen.
- **Alternatieven:** alleen antwoorden dat de server draait (dan blijft een mislukte migratie onopgemerkt); testbronnen eisen, zoals het issue zegt (acceptatie heeft sinds 26 oktober 2026 alleen echte bronnen).
