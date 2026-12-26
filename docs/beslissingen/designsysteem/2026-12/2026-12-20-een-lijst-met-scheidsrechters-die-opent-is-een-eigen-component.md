# Een lijst met scheidsrechters die opent is een eigen component

- **Datum:** 20 december 2026
- **Besluit:** `RefereeList` is een lijst met per rij een vlag, `PlayerName` met de jaren, het aantal wedstrijden en een pijl die de wedstrijden opent (#2243).
  - Zonder JavaScript is er geen pijl en staan de wedstrijden open.
    Met JavaScript verbergt CSS ze al voordat React draait (`@media (scripting: enabled)`), zodat de pagina niet verspringt.
  - De vlag is versiering; het land staat als verborgen tekst vóór de naam.
    `PlayerName` geeft de vlag anders een tekstalternatief, zonder komma.
- **Waarom:** de rij van de topscorers is een rij van een tabel en verbergt haar wedstrijden zonder JavaScript.
- **Alternatieven:** `ExpandableScorerRow` hergebruiken; `details` en `summary` (dan opent de hele rij, en de naam van de pijl staat niet vast).
- **Later:** zie _De lijsten onder De nul gehouden, een scheidsrechter en Op deze dag tonen een ShortMatch_: alleen de regel van een wedstrijd verandert.
