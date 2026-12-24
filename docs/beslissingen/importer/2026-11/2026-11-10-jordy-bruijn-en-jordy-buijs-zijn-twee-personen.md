# Jordy Bruijn en Jordy Buijs zijn twee personen

- **Datum:** 10 november 2026
- **Besluit:** het zijn twee personen, Jordy Bruijn (1996) en Jordy Buijs (1988), die allebei voor ons speelden (#1027).
  Ze worden nooit samengevoegd en niet meer als gelijkend gemeld, ook niet in de controle van de oude fansite.
  Ze staan in de lijst `personsWhoDiffer`, samen met de paren die `oldSiteDistinctNames` had: Brian Tevreden en Brian Tevreden II, en Ruud Kool en Ruud Knol.
  `similarPersons` laat een groep weg waarvan alle titels in één groep van die lijst staan.
  Lijkt een derde persoon op hen, dan meldt de import de hele groep weer.
  De lijst staat in `packages/db/src/persons.ts` en niet bij `personTitleAliases` in de importer.
  De pagina Kwaliteit in het beheer leest hem ook, en de site gebruikt geen code van de importer.
  `apps/importer/src/person-names.ts` geeft de lijst door, zodat de importer hem daar vindt.
- **Waarom:** het zijn twee mensen met een verschillend geboortejaar, en samenvoegen op een gelijkende naam is een gok.
- **Alternatieven:** de waarschuwing laten staan (ze blijven dan elke run in de lijst).
  Een eigen lijst in de importer naast de lijst van de oude fansite (twee lijsten voor dezelfde vraag, en de pagina Kwaliteit kent ze niet).
