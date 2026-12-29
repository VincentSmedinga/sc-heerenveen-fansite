# Een tabel zegt zelf dat haar rijkop context is

- **Datum:** 29 december 2026
- **Besluit:** `DataTable` heeft de keuze `contextRowHeaders`, en halfvet blijft de standaard (#2859).
  `YearCards` zet de keuze altijd, want een maand is context, en `MatchPenaltySeries` zet het nummer van een ronde in gewoon gewicht.
- **Waarom:** in de meeste tabellen is de rijkop een naam.
- **Alternatieven:** automatisch bij elke tabel met een kerngetal.
  Dan worden de clubnamen in de stand gewoon, en de meeste tabellen per seizoen hebben geen kerngetal.
  Sorteert een bezoeker op zo'n rijkop, dan is in die tabel niets halfvet.
