# `StatisticsCard` en `OwnPointsCard` zijn de twee kaarten voor de zijkolom naast een spel

- **Datum:** 21 december 2026
- **Besluit:** `StatisticsCard` ("In cijfers", zacht) toont kerncijfers met een label; de kop is voor het oog verborgen, en elk getal met zijn label leest als één zin (#2269).
  `OwnPointsCard` ("Je punten", sterk) toont je punten dit seizoen groot en de andere cijfers kleiner, en laat kinderen eronder toe.
  Beide kaarten staan in `Patronen`, en de site vult ze met de cijfers van het spel.
- **Waarom:** vier spellen hadden elk een eigen kaart met cijfers.
  Eén component per soort kaart houdt de kaarten gelijk en laat de volgende issues alleen de cijfers kiezen.
- **Alternatieven:** de kaarten in de site houden (dan komt het ontwerp niet in Storybook); één component met een prop voor zacht of sterk (de twee hebben een andere kop en indeling).
