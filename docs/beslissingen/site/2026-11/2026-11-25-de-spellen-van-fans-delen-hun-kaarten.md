# De spellen van Fans delen hun kaarten

- **Datum:** 25 november 2026
- **Besluit:** de spellen delen hun gekopieerde kaarten in de code (`src/fans/GameCards.tsx`: de wedstrijdregel, de kaart "Stand", de tabel van de hele stand, de kaart zonder wedstrijd en de kaart "Punten") en houden elk hun eigen teksten en kolommen (#1660).
  De kaart "Stand" zegt bij beide spellen "Nog geen stand dit seizoen." als er geen rij te tonen is.
- **Waarom:** de kopieën liepen al uiteen.
  De teksten verschillen omdat de spellen verschillen.
- **Alternatieven:** de teksten en de opbouw gelijkmaken; de kopieën laten staan.

- **Datum:** 25 november 2026
- **Besluit:** het delen van de kaarten en het inloggen op de pagina zitten in één issue.
- **Waarom:** beide veranderen dezelfde kaarten van de spellen.
- **Alternatieven:** twee issues, met het opruimen apart.
- **Later:** zie _Elk spel heeft vier kaarten in de zijkolom en dezelfde indeling_ (21 december 2026, #2269): de kaart "Punten" is "Spelregels" geworden, en `GameLayout.tsx` deelt de zijkolom.
