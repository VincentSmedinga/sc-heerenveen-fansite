# Alle mails gaan in één keer om naar het kader

- **Datum:** 29 december 2026
- **Besluit:** elke mail die de site en de importer versturen, staat in het kader van de huisstijl (#2853).
  - Alleen waar we een bezoeker om één ding vragen, staat er een knop, met het volledige adres eronder.
    De redactie en de eigenaar krijgen links.
  - De inlogmail van het beheer zegt daarom "Gebruik de link of vul de code in", en die van Fans "Gebruik de knop of vul de code in".
  - Alleen de mails die al een regel "Omgeving: …" hadden, hebben die nog, en alleen buiten productie.
  - De platte tekst komt uit dezelfde blokken.
    Waar de HTML een knop heeft, zegt een blok in platte tekst "Open deze link om …" (`plain`).
- **Waarom:** de mails delen het kader, en zo ziet niemand twee stijlen.
  Aan de ondertekening zie je het adres van de omgeving al.
- **Alternatieven:** per groep mails een eigen pull request; de regel over de omgeving in elke mail; in platte tekst "Gebruik de knop" schrijven, terwijl daar geen knop is.
