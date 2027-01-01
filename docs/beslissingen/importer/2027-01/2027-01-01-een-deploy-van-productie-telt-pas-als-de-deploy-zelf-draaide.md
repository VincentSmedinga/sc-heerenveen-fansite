# Een deploy van productie telt pas als de deploy zelf draaide

- **Datum:** 1 januari 2027
- **Besluit:** van de runs van de workflow _Production_ telt een geslaagde alleen als zijn job _Deploy to production_ draaide (#3065).
  Een mislukte run telt altijd.
- **Waarom:** de meeste runs zijn groen zonder deploy.
  Zonder deze regel verbergt zo'n run een mislukte deploy.
- **Alternatieven:** de nieuwste run nemen, dat verbergt fouten.
  De commit op de host met `main` vergelijken, dat zegt niet of een deploy mislukte of nog loopt.
