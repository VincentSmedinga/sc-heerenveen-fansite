# Elk aantal vanaf 1.000 krijgt een punt

- **Datum:** 30 november 2026
- **Besluit:** aantallen van 1.000 of meer staan overal met een punt, ook met vier cijfers (#1760).
  Jaartallen, seizoenen en nummers niet.
  Een plek in een stand is een aantal dat boven 999 kan komen, en krijgt de punt ook.
  Eén functie schrijft ze: `formatNumber` in `packages/shared`, die de site, het designsysteem en de database gebruiken.
- **Waarom:** de kerngetallen en de toeschouwers doen dit al, en dezelfde getallen stonden elders op de pagina zonder punt.
- **Alternatieven:** de punt pas vanaf vijf cijfers (dan verandert wat al een punt heeft); een smalle spatie (minder gebruikelijk in het Nederlands); de functie in het designsysteem (de database zou dan van het designsysteem afhangen).
- **Later:** sinds 30 november 2026 staat de functie in het designsysteem, en de database haalt haar daar op (#1779); zie _Het designsysteem hangt van geen pakket van de Fansite af_ in `designsysteem/`.
