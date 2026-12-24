# De zin van de balk Wedstrijdverloop noemt de clubs

- **Datum:** 22 december 2026
- **Besluit:** de verborgen zin van `MatchScoreBar` noemt eerst beide clubs, de thuisclub voorop, en schrijft elke stand met "tegen" (#2373).
  Zoals "Stand per moment, Testdorp FC tegen sc Heerenveen: 0 tegen 0 van minuut 0 tot 47; 1 tegen 0 van minuut 47 tot 90."
  Het onderdeel krijgt daarvoor `home` en `opponent`, met dezelfde namen als `MatchHeader`.
  Een wedstrijd op neutraal terrein volgt `home`, zoals de kop.
- **Waarom:** zonder kop in beeld zegt "1 tegen 0" niet wie er voor staat.
- **Alternatieven:** "de thuisclub eerst" zonder namen (dan moet de luisteraar weten wie thuis speelde).
