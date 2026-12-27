# De uitslagen van 2008/09 en 2009/10 komen uit het programma, alleen de uitslagen

- **Datum:** 27 december 2026
- **Besluit:** de import van 2008/09 en 2009/10 leest de tabellen onder `Programma` op de Nederlandse pagina van de Eredivisie voor de uitslagen van alle clubs, en geen wedstrijden van ons (#2727).
- **Waarom:** het is dezelfde soort pagina als die van 2007/08, met dezelfde licentie (CC BY-SA).
  Onze eigen wedstrijden komen al uit andere pagina's, met doelpunten.
- **Eigen keuzes bij het bouwen:**
  - `readProgrammeResults` is een eigen lezer naast die van 2007/08, zodat die niet verandert.
  - De tabellen moeten 34 wedstrijden van ons hebben, ook zonder uitslag, zodat een weggevallen deel van het programma een fout is.
  - Een gestaakte wedstrijd zonder uitslag die later is afgemaakt, staat niet als overgeslagen in het logboek.
  - `programmeResultsSeasons` in `@fansite/db/schema` noemt de twee seizoenen, voor de importer en voor het beheer.
- **Alternatieven:** onze wedstrijden ook uit het programma halen (dan verliezen we de doelpunten); de kruistabel (geen datums en geen rondes).
