# Een Brits land komt uit de plaats, met een diepte van zes stappen

- **Datum:** 15 november 2026
- **Besluit:** `wikidataCountryCodes` krijgt `Q21` (`GB-ENG`), `Q25` (`GB-WLS`), `Q22` (`GB-SCT`) en `Q26` (`GB-NIR`), de codes van #1277.
  Geeft het item van een club zo'n land zelf (`P17`), en is het er precies één, dan telt dat.
  Geeft het alleen `Q145`, dan volgt de importer het hoofdkantoor (`P159`) en de plaatsen waarin het item ligt (`P131`), en van elke plaats weer `P131`, hoogstens zes stappen diep, tot een van die vier.
  Eindigt de keten in precies één land, dan komt die code in `clubs.country` met de bron `wikidata`; eindigt ze in verschillende landen of in geen, dan blijft het `GB`, en de club komt niet op de lijst van de redactie, want hij heeft een land.
  Een persoon met `Q145` als eerste nationaliteit en precies één van de vier als land voor de sport (`P1532`) krijgt dat land: de importer zet het vooraan bij zijn nationaliteiten (`person_nationalities`), zodat `refreshPersonCountries` niets nieuws hoeft te kennen.
  Zonder `P1532` blijft hij `GB`, want zijn geboorteplaats zegt niet voor welk land hij uitkomt.
  Een persoon die al gelezen is en een datum van overlijden heeft, wordt niet opnieuw gelezen (#1147); de redactie zet zijn land in het beheer.
- **Waarom:** de eigenaar wil dat de importer het zelf kan; een plaats in Wales hoort bij Wales, een geboorteplaats bij een speler niet bij zijn land.
- **Alternatieven:** het artikel op Wikipedia lezen (zwakker en meer verzoeken); alleen handmatig (de eigenaar wil een voorstel van de importer); de geboorteplaats van een persoon (zegt niets over het elftal).
