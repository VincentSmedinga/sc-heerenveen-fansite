# Een tegenstander krijgt zijn persoon via een doelpunt of via de volledige naam bij precies één persoon

- **Datum:** 22 november 2026
- **Besluit:** `linkOpponentPersons` in `packages/db/src/opponent-persons.ts` geeft de regels van de tegenstander van een wedstrijd hun persoon (#1544).
  Eerst telt een doelpunt van dezelfde wedstrijd dat met `appearance_id` naar de regel wijst en een `person_id` heeft.
  Anders telt de volledige naam, zonder letter- of accentverschil, die gelijk is aan `persons.name` van precies één persoon.
  Past de naam bij geen of bij twee of meer personen, dan blijft de regel leeg.
  Een regel die al een persoon heeft, verandert de functie nooit.
  - **Een uitzonderingslijst** (`opponentPersonExceptions` in `packages/db/src/persons.ts`, paren van naam en club, nu leeg) houdt een naamgenoot tegen bij de regel van de naam.
    Een doelpunt blijft gelden, want dat wijst naar de pagina van de man zelf.
    Een koppeling die al is gelegd, blijft staan; de lijst stopt alleen nieuwe.
  - **Wanneer:** bij het opslaan van een verslag in het beheer, voor de regels van de tegenstander van die wedstrijd, en in de uurlijkse import voor alle regels zonder persoon (`importOpponentPersons`).
    Een verslag opnieuw opslaan maakt de regels opnieuw en koppelt ze opnieuw, dus de personen blijven.
    De import schrijft in het logboek hoeveel regels via een doelpunt, via de naam, niet (de naam past bij niemand) en niet (de naam past bij meer dan één persoon) een persoon kregen.
- **Waarom:** de projecteigenaar koos voor de ruime regel boven de voorzichtige, zodat zo veel mogelijk regels meteen een persoon hebben.
  Het risico is een naamgenoot: in de kopie van acceptatie zijn 169 namen van tegenstanders gelijk aan een persoon en 92 aan een speler van ons.
  De uitzonderingslijst en het logboek van de import vangen dat op.
- **Alternatieven:** alleen koppelen bij zekerheid (een doelpunt, of een naam die maar bij één persoon van die club past) met een controlelijst; alleen koppelen wat de redactie kiest.
- **Let op:** een foute koppeling verhelpt de redactie voorlopig via de uitzonderingslijst; een scherm om te ontkoppelen is er niet.
- **Later:** sinds 26 november 2026 zoekt de import eerst op Wikipedia naar de namen die deze regels niet kunnen koppelen, en geeft hij de passende regels direct hun persoon (#1678); zie _Een artikel past alleen als Wikidata de club in dat seizoen noemt_ in `importer/`.
- **Later:** sinds 23 november 2026 kijkt `linkOpponentPersons` eerst naar de selectie van de club (`club_squad_players`, #1542): een naam die daar precies staat, met een persoon, geeft die persoon, ook als meer personen die naam dragen.
  Staan er in de selectie twee spelers met die naam en verschillende personen, dan geldt de selectie niet en gaat het verder met de regels hierboven.
  De telling heeft er een uitkomst bij, `squad`, en de import schrijft die alleen in het logboek als ze groter is dan nul.
- **Later:** sinds 17 december 2026 geeft `linkOpponentGoals` een doelpunt van een tegenstander met een `wikipedia_page` en zonder persoon de persoon van die pagina: eerst die van `person_pages`, anders die wier artikel het is (#918).
  Dat gebeurt in de gewone import, vóór de regels van de tegenstander, en in elke `import:season`, voor elk seizoen en elke bron.
  Een doelpunt kreeg zijn persoon bij het opslaan, en daarna alleen nog in de stap van het programma van 2006/07, bij een run van dat seizoen.
  Een persoon die later ontstond in een andere stap, zoals de zoekstap van #1678, bereikte hem pas bij de volgende run van dat seizoen: zo bleven 23 doelpunten van 2006/07 zonder persoon.
  Een doelpunt met een persoon, een eigen doelpunt, een doelpunt van een wedstrijd met `goals_edited` en een titel van de Engelse Wikipedia blijven zoals ze zijn, en de regel maakt geen persoon.
  `pnpm run import:status` noemt per seizoen hoeveel doelpunten van tegenstanders geen persoon hebben, met hoeveel een pagina hebben, hoeveel alleen een achternaam.
- **Later:** sinds 19 december 2026 krijgt ook een naam die alleen in een tussennaam verschilt van precies één persoon die persoon (#2204); zie _Een tegenstander krijgt zijn persoon ook als alleen een tussennaam verschilt_.
- **Later:** sinds 22 december 2026 vouwt de naam ook leestekens, Þ en ð (`nameKey` in `@fansite/shared/player-name`), en koppelt `linkOpponentPersons` ook dezelfde naam bij dezelfde club, het begin van een naam en een naam met één letter verschil, de laatste twee alleen voor een persoon die de club kent (#2355); zie _De regels van de spelers van de tegenstander gaan niet naar afstand maar naar de club_ in `importer/`.
