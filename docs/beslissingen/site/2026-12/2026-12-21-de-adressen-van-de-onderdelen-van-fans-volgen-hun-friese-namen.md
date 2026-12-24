# De adressen van de onderdelen van Fans volgen hun Friese namen

- **Datum:** 21 december 2026
- **Besluit:** de adressen van de onderdelen van Fans volgen hun nieuwe namen, in kleine letters zonder accent of apostrof: `/fans/foarsizzing`, `/fans/utblinker`, `/fans/fankwis` en `/fans/fan-e-tribune`.
  Fjouwer blijft `/fans/fjouwer` (#2303).
  - Alles onder een adres gaat mee, zoals `/fans/foarsizzing/spelregels`, `/fans/utblinker/van-het-jaar`, `/fans/fankwis/<jaar>-<maand>` en `/fans/fan-e-tribune/wedstrijden`.
  - Van de oude adressen komen geen doorverwijzingen: ze geven een 404.
    Fans is nog niet openbaar, dus er is geen link buiten de site die kan breken.
  - De doorverwijzingen die er al waren, wijzen voortaan naar de nieuwe adressen: `/fans/spelregels` naar `/fans/foarsizzing/spelregels` en `/fans/fantest/ranglijst` naar `/fans/fankwis`.
  - De mappen onder `apps/site/src/app/fans/` volgen de adressen.
    Bestanden, functies, sleutels en de database houden hun naam.
  - Adressen buiten Fans blijven: de verhalen bij een wedstrijd of een speler (`/wedstrijden/<seizoen>/<wedstrijd>/tribune` en `/spelers/<naam>/tribune`) en de pagina's van Beheer (`/beheer/fantest` en `/beheer/tribune`).
    Ze zijn geen onderdeel van Fans, en alleen de naam op de pagina verandert.
- **Waarom:** een bezoeker die een adres deelt of leest, ziet dezelfde naam als op de pagina.
  Zonder doorverwijzing blijft de code kleiner, en na de lancering is een adres vast.
- **Alternatieven:** de adressen laten staan, met een Friese naam op de pagina en een Nederlandse in de adresbalk; doorverwijzingen van de oude adressen (later nog te zetten als er toch een link in omloop blijkt); ook de adressen onder Wedstrijden, Spelers en Beheer veranderen.
