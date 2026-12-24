# Schrijfwijzen staan in een eigen tabel

- **Datum:** 22 december 2026
- **Besluit:** `person_spellings` heeft een rij per persoon en schrijfwijze: de tekst zoals de redacteur haar typte, haar `nameKey` en wanneer ze weggehaald is (#2398).
- **Waarom:** de import vergelijkt op `nameKey`, net als bij de keuzes van de redactie, en een persoon kan er meer hebben.
- **Alternatieven:** een lijst in een kolom van `persons`.
