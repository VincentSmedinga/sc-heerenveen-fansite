# De seizoenspagina van een verslag van Wikipedia komt uit de bron van het verslag, niet uit `wikipedia_pages`

- **Datum:** 19 december 2026
- **Besluit:** de wedstrijdpagina voegt bij een verslag met de bron `Wikipedia` de pagina `Sc Heerenveen in het seizoen <seizoen> (mannen)` aan de bronvermelding toe.
  Zolang de redactie het verslag niet opsloeg, is de tijd van lezen die van het opslaan door de import, daarna die van de andere pagina's van het seizoen.
  Er staat geen regel "Bron: Wikipedia.", ook niet na het opslaan door een redacteur.
- **Waarom:** de tekst van de opstelling blijft van die pagina (CC BY-SA 4.0), ook na het opslaan.
  Een rij in `wikipedia_pages` met een eigen soort vraagt een migratie, en die soort noemt de pagina dan op elke pagina van het seizoen.
- **Alternatieven:** een nieuwe soort in `wikipedia_pages` met een migratie; de pagina als gewone regel "Bron:" noemen.
- **Later:** dat geldt ook bij een wedstrijd uit het jubileumboek die eerder van Wikipedia kwam, zie [De bronvermelding noemt de bronnen die elke wedstrijd had](../../redactie/2026-12/2026-12-30-de-bronvermelding-noemt-de-bronnen-die-elke-wedstrijd-had-geen-jaar-beslist.md).
