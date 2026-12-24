# Eigen doelpunten staan bij de club die ervan profiteert

- **Datum:** 26 oktober 2026
- **Besluit:** een eigen doelpunt staat bij de club die erdoor scoort, met "e.d." erachter, zoals de Nederlandse Wikipedia het schrijft.
  Een penalty heeft "pen." erachter.
  Beide zijn een `abbr` met de volle woorden in een `title` en voor een schermlezer ("eigen doelpunt", "penalty"), en onder een lijst staat wat ze betekenen, zoals bij "n.v." en "n.s.".
- **Waarom:** de uitslag telt het zo, en de controle dat de doelpunten bij de uitslag passen, werkt dan zonder uitzonderingen.
  De afkorting zegt dat het geen doelpunt van die club was.
- **Opslag:** `match_goals` (migratie `0016_add_match_goals`) heeft een rij per doelpunt: `ours` (sc Heerenveen of de tegenstander), `minute`, `stoppage_minutes`, `player`, `own_goal` en `penalty`.
  De rijen gaan weg met hun wedstrijd (`ON DELETE CASCADE`).
  De import schrijft ze op volgorde van de klok, dus de volgorde van `id` is de volgorde in de regel.
- **Alternatieven:** het bij de club van de speler zetten (klopt dan niet met de uitslag naast de regel).
- **Later:** zie _Een strafschop heet strafschop of str., nooit pen. of penalty_ (8 november 2026): op de site staat "str." met "strafschop" voor een schermlezer, niet "pen." en "penalty".
