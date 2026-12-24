# Na het einde van Cijfers heeft de site geen oude namen en ongebruikte code meer

- **Datum:** 1 december 2026
- **Besluit:** wat sinds #1817 nergens meer gebruikt wordt, gaat weg uit `apps/site`, en commentaar en namen van tests noemen de oude pagina Cijfers en de kaart Uitersten niet meer als iets dat bestaat (#1854).
  Bezoekers zien en horen niets anders, en adressen en ankers blijven.
  - **Weg:** de kaart Onze plek in de competitie (`LeaguePlaceCard`), `leaguePlaceOf` met zijn types en tests, en de eigenschap `level` van de kaarten over wedstrijden.
    Elke kaart houdt een kop van niveau 2, zoals elke pagina die ze gebruikt.
  - **Hernoemd:** `cijfers-search.ts` heet `match-links.ts`, met `matchLinksOf`, `MatchLinks` en `LinkScope`, omdat het bestand de links van de themapagina's naar Zoeken bouwt.
  - **Geen standaardwaarden meer die niemand gebruikt:** `surface` is verplicht bij elke kaart die een themapagina een eigen vlak geeft, en `ExtremesCard` heeft geen eigenschap `heading` meer, want ze heet altijd Records.
    `ScoreCountsView` houdt zijn standaardwaarde, want de kaart van een club gebruikt die.
- **Waarom:** een eigenschap of standaardwaarde die niemand gebruikt, leest als een keuze die nog open is.
  Een nieuwe pagina kiest dan het vlak van zijn kaart, zoals de bestaande pagina's, en krijgt niet stilletjes het vlak van een pagina die niet meer bestaat.
- **Gevolg:** de zin die Spelers aan de kleine kaart De nul gehouden geeft bij een afgelopen seizoen, heeft nu een paginatest.
- **Alternatieven:** `LeaguePlaceCard` laten staan voor een latere pagina (ze staat op geen enkele pagina, en een nieuwe pagina bouwt haar dan opnieuw met het ontwerp van dat moment); de standaardwaarden laten staan (elke nieuwe kaart kopieert dan een vlak dat bij geen enkele pagina hoort).
