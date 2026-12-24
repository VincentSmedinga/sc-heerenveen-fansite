# De 58 bekerwedstrijden van de oude Fansite hebben hun ronde in een vaste lijst

- **Datum:** 2 december 2026
- **Besluit:** de rondes van de 58 bekerwedstrijden van 1990/91 tot en met 2006/07 staan in een vaste lijst in de importer, `old-site-cup-rounds.ts`, naast `oldSiteDateCorrections` (#1866).
  Elke regel heeft het seizoen, de club, thuis of uit, de datum en de ronde, en als bron de Nederlandse Wikipedia.
  De stap `matches` zet de ronde uit de lijst in plaats van `Wedstrijd N`; de andere competities van de oude Fansite houden hun nummer.
  De importer leest de pagina's van Wikipedia voor deze seizoenen niet.
  Een test houdt de lijst aan de bestanden: elke bekerwedstrijd van de bestanden staat er precies één keer in, geen regel past op twee wedstrijden, geen seizoen heeft twee keer dezelfde ronde en elke naam is een van de toegestane.
- **Waarom:** de seizoenen zijn af, en de pagina's hebben drie vormen en vier groepsfases.
  Een lezer voor alle drie kost veel meer code dan een lijst van 58 regels met een test.
  De stap `matches` van _Import old site_ vraagt zo nog steeds niemand iets.
- **Alternatieven:** een lezer die de 17 pagina's bij elke import ophaalt.
