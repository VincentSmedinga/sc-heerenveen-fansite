# Een pagina met cijfers uit verslagen van TheStatsAPI zegt dat in haar bronvermelding

- **Datum:** 17 december 2026
- **Besluit:** telt een pagina minstens één verslag met de bron TheStatsAPI mee in haar cijfers (speelminuten, basisplaatsen, wissels of kaarten), dan noemt de uitklap van haar bronvermelding de tweede bron in een eigen zin: "Opstellingen, wissels en kaarten komen deels van TheStatsAPI."
  De zin over de licentie noemt dan alleen wat van Wikipedia komt: "Onze uitslagen en doelpunten zijn ook CC BY-SA 4.0."
  De samenvatting blijft "Bron: Wikipedia", met of zonder "en sc Heerenveen Fansite".
  Een pagina zonder zo'n verslag houdt haar tekst (#2177).
  Eén functie, `hasStatsApiReport` in `apps/site/src/stats-api-credit.ts`, beslist dat; de pagina's vergelijken de naam van de bron niet zelf.
  `WikipediaCredit` heeft er de prop `otherSource` voor, en de site geeft de zin mee.
  Speeltijd en de pagina Spelers van een seizoen volgen de verslagen die hun kaarten tellen (klaar, in de gekozen competities).
  De pagina van een speler volgt zijn wedstrijden in een verslag, ook als dat nog bezig is, want de minuten tellen dan mee.
  De pagina Bronnen noemt TheStatsAPI bij de wedstrijden en de spelers.
  De pagina van een wedstrijd met een verslag van TheStatsAPI toont één bronvermelding: de losse regel "Bron: TheStatsAPI." vervalt, en de uitklap zegt "Opstellingen, wissels en kaarten komen van TheStatsAPI.", zonder "deels", want het gaat om één wedstrijd.
  Een verslag met een andere bron houdt zijn regel.
- **Waarom:** de gegevens van TheStatsAPI zijn niet CC BY-SA 4.0, en principe 4 van de Redactie vraagt dat de bronvermelding precies de bronnen noemt.
- **Alternatieven:** de zin over de licentie weglaten op die pagina's (dan weet de lezer niet meer wat hij mag hergebruiken); TheStatsAPI ook in de samenvatting noemen (de voorwaarden vragen het niet, en de regel wordt lang op een telefoon); niets doen (de pagina zegt dan iets wat niet waar is).
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.
- **Later:** de zin voor pagina's met veel verslagen noemt sinds 29 december 2026 ook de assists: "Opstellingen, wissels, kaarten en assists komen deels van TheStatsAPI." De cijfers tellen nu ook assists uit die bron (#2840). De zin op de wedstrijdpagina is gelijk gebleven.
