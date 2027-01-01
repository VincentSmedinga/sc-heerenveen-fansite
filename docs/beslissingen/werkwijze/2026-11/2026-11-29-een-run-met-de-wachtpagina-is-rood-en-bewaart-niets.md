# Een run met de wachtpagina is rood en bewaart niets

- **Datum:** 29 november 2026
- **Besluit:** kreeg een meting van Lighthouse de wachtpagina van de host, dan is de run rood, zegt hij waarom en bewaart hij geen cijfers (#1737).
  - De samenvatting en het log noemen de pagina's, de apparaten en de tijd in UTC.
    Meldingen over budgetten en vaste controles zijn er niet.
  - De run bewaart ook de JSON-rapporten niet, want daarin staan de cijfers.
  - De run doet niets om langs de beveiliging te komen: geen andere User-Agent, niet verbergen dat de browser bestuurd wordt, niet wachten tot de controle voorbij is en niet opnieuw meten.
- **Waarom:** de run heeft de site niet gemeten.
  Groen zou dat verbergen, en cijfers van de wachtpagina maken de geschiedenis onbetrouwbaar.
  Op 29 november 2026 kregen alle 36 metingen de wachtpagina, en de run bewaarde haar cijfers als die van onze site.
- **Nadeel:** de projecteigenaar krijgt een mail op elke dag dat de runner de wachtpagina krijgt.
  Wat de host stuurde, staat niet in een rapport om later te bekijken.
- **Alternatieven:** groen met een waarschuwing; alleen de geraakte metingen weglaten (dan vergelijkt de run halve cijfers); de rapporten wel bewaren en alleen `lighthouse-metrics` niet; niets veranderen.
- **Later:** zie _Een run met de wachtpagina slaagt met een waarschuwing, en de derde op rij is rood_ (31 december 2026).
  Dat de run geen cijfers bewaart en niets doet om langs de beveiliging te komen, blijft gelden.
