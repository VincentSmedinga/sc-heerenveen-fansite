# Kaarten naast elkaar kunnen even hoog zijn

- **Datum:** 8 december 2026
- **Besluit:** `CardColumns` heeft de prop `equal`: de kaarten naast elkaar zijn dan even hoog, en de hoogste bepaalt de hoogte van de rij (#2016).
  Met `equal` blijven de kaarten in rijen, ook in een browser met grid lanes.
  Onder elkaar houdt elke kaart zijn eigen hoogte.
  De rij Van de fans op de pagina van een wedstrijd gebruikt het als er drie kaarten zijn.
- **Waarom:** in grid lanes heeft een kaart geen rij om te vullen, dus even hoog en grid lanes gaan niet samen.
  Een prop houdt het standaardgedrag, zonder gaten, voor de andere pagina's.
- **Alternatieven:** een eigen regel in de site; even hoog voor elke `CardColumns`.
