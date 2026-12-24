# Code maakt de beschrijving van een speler voor zoekmachines

- **Datum:** 23 december 2026
- **Besluit:** code maakt voor elke speler, met of zonder inleiding, de `description` en `og:description` (`player-description.ts`, #2444).
  De volgorde is naam, nationaliteit en linie, geboorteplaats, seizoenen en jaren, en dan zijn doelpunten en zijn interlands of zijn clubs ervoor en erna.
  Ze is hooguit 155 tekens en bestaat uit hele zinnen; wat niet past, valt van achteren af.
  Ze zegt niets over de site, niet "we", en geen geboorteplaats die de pagina niet toont.
  - **Doelpunten** alleen als we van elk doelpunt van sc Heerenveen in zijn seizoenen de maker kennen, meer dan nul, en niet bij een doelman.
  - **Interlands of clubs** komen uit de vaste voetbalfeiten; heeft hij interlands, dan noemt ze die en geen clubs.
  - **Een speler in de selectie van nu** krijgt "sinds" in plaats van een laatste jaar.
  - **Een land** zonder bijvoeglijk naamwoord in `demonyms.ts` noemt ze niet.
- **Waarom:** ze typeert de speler, is voor elke speler gelijk van opbouw en hoeft niet nagekeken te worden.
- **Alternatieven:** een geschreven zin per tekst.
