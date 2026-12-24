# De uitslag op het verslagformulier en bij Verslag plakken staat in de volgorde van de kop

- **Datum:** 22 december 2026
- **Besluit:** de regel "Uitslag" op het verslagformulier en op Verslag plakken zet de doelpunten van de thuisclub voorop, zoals de kop erboven de clubs zet, dus `0–3` bij een uitwedstrijd van ons (#2364).
  `scoreSides` in `apps/site/src/beheer/up-next.ts` geeft de volgorde uit `home` en wordt gedeeld met de startpagina van Beheer; elke plek houdt haar eigen schrijfwijze.
- **Waarom:** de kop zet de thuisclub voorop en de uitslag zette onze doelpunten voorop, zodat een uitwedstrijd de verkeerde kant op las.
- **Alternatieven:** de kop en de uitslag allebei met sc Heerenveen voorop (de kop volgt de volgorde van de wedstrijd, ook elders in Beheer).
