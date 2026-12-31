# Leeroy Echteld en Ali Elkhattabi krijgen de gekozen schrijfwijze, ook in de opgeslagen kopieën

- **Datum:** 31 december 2026
- **Besluit:** de site schrijft "Leeroy Echteld" en "Ali Elkhattabi", met "Elkhattabi" als achternaam (#3008).
  De naam komt uit `personNames`, en het artikel op Wikipedia blijft de titel waaraan de import de speler herkent.
  De oude naam staat in `renamedPlayers` in `apps/importer/src/old-site-names.ts`, en de stap `schrijfwijzen` van `import:old-site` werkt de database bij.
  - **De opgeslagen kopieën** (`players.sourceName`, `match_appearances.name` en `match_goals.player`) veranderen alle drie mee.
  - **De oude naam** blijft een schrijfwijze van het profiel (`person_spellings`), zodat een regel met die naam hem nog vindt.
    Bij Ali Elkhattabi geldt dat ook voor de achternaam "El Khattabi", want een doelpunt noemt vaak alleen die.
  - **Het jubileumboek:** de importer leest de bestanden en de bewaarde wedstrijden in de nieuwe schrijfwijze.
- **Waarom:** de projecteigenaar koos deze schrijfwijzen bij het nalopen van oude seizoenen.
  Een kopie met de oude naam zou bij een wedstrijd terugkomen als de regel zijn persoon verliest, en het boek zou hem niet meer herkennen.
  Er is geen migratie nodig.
- **Alternatieven:** alleen de naam van de persoon veranderen (de importer koppelt dan op twee namen door elkaar); een datamigratie (kan niet met de code van de importer werken, en er is hoogstens één migratie tegelijk onderweg).
