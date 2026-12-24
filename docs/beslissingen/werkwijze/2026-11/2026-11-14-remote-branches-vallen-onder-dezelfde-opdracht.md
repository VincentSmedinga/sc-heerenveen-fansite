# Remote branches vallen onder dezelfde opdracht

- **Datum:** 14 november 2026
- **Besluit:** dezelfde opdracht verwijdert de remote branch van een samengevoegde of gesloten pull request, onder dezelfde regel als de lokale branch.
  De verwijdering gaat met `--force-with-lease` op de tip die is beoordeeld, dus een branch die intussen verder is gekomen, blijft staan.
- **Waarom:** de Coördinator doet dat nu al in één stap met de lokale branches.
- **Alternatieven:** een aparte vlag `--remote`; dat is iets extra's om te onthouden.
