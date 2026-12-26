# Een ranglijst die dicht maar één regel toont, heeft geen staven

- **Datum:** 26 december 2026
- **Besluit:** een ranglijst met één regel heeft geen staaf, en een lijst die voor de knop "Toon" maar één regel toont, krijgt er ook geen als hij open is (#2667).
  `TopScorersTable` krijgt daarvoor `shownRows` van de pagina; een tabel met `scaleTo` houdt haar staven.
- **Waarom:** één staaf vergelijkt niets, en staven die pas bij het openen verschijnen, laten de lijst verspringen.
- **Alternatieven:** de staven tonen zodra de lijst open is.
