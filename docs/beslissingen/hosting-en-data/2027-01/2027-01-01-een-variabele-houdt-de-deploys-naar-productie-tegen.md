# Eén variabele houdt de deploys naar productie tegen

- **Datum:** 1 januari 2027
- **Besluit:** met de repository-variabele `PRODUCTIE_DEPLOYS` (`uit` of `aan`) zet de eigenaar de automatische deploys uit en aan.
  Een start met de hand werkt ook als ze uit staan.
- **Waarom:** `main` is één lijn, dus één wijziging overslaan kan niet.
- **Nadeel:** een run die al in de rij stond, kan de oude waarde hebben.
- **Alternatieven:** geen schakelaar, of schakelaars in de code om één wijziging te verbergen.
