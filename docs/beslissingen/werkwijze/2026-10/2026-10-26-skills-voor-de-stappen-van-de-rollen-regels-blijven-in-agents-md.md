# Skills voor de stappen van de rollen, regels blijven in AGENTS.md

- **Datum:** 26 oktober 2026
- **Besluit:** skills in `.claude/skills/` leggen de volgorde van de stappen vast.
  Voor de Builder: `builder-workflow` voor elk issue, `review-pr` voor de reviewer na het openen van de pull request, `add-source` voor een nieuwe bron, `pr-screenshots`, `write-story` voor een component met zijn stories en `record-decision`.
  Voor de Coordinator: `specify`, `weekly-coordination` en `release-notes`.
  `write-dutch` is voor iedereen die openbare tekst schrijft.
  Een skill verwijst naar `AGENTS.md` en `CONTRIBUTING.md` en herhaalt hun regels niet; hij voegt de stappen toe die eerder werden overgeslagen.
  De regels zelf blijven in die twee bestanden.
- **Waarom:** acht pull requests voegden een bron toe en raakten steeds dezelfde bestanden.
  Elke Builder moest de lijst opnieuw samenstellen uit de bronnenlijst, de README van de importer en de beslissingen.
  De stappen rond het openen van een pull request stonden verspreid over `AGENTS.md`, het sjabloon en de geheugens van de projecteigenaar, en Builders sloegen ze over: de vakjes in het issue, het openen als de GitHub-app en het plaatsen van het verslag van de reviewer vóór de verbeteringen.
  Een skill laadt alleen als hij nodig is, zodat `AGENTS.md` niet langer wordt.
- **Nadeel:** een stap staat nu in een skill en de regel erachter in `AGENTS.md`, en ze kunnen uit elkaar lopen.
  Wie een regel wijzigt, zoekt daarom ook in `.claude/skills/`.
- **Alternatieven:** alles in `AGENTS.md` laten staan; dat wordt een lang bestand dat elke sessie leest, ook als de Builder het niet nodig heeft.
  Of de stappen in de briefing van de Coordinator zetten; die moet ze dan elke keer opnieuw schrijven en vergeet er een.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026).
  `builder-workflow`, `review-pr`, `specify`, `weekly-coordination`, `record-decision`, `pr-screenshots` en `clean-up` zijn weg, want de plugin heeft die stappen; `add-source`, `write-story`, `write-dutch` en `release-notes` blijven.
