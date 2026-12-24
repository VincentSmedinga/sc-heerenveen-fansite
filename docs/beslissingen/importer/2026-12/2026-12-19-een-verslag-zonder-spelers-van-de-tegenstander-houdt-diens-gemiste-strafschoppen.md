# Een verslag zonder spelers van de tegenstander houdt diens gemiste strafschoppen in `match_penalty_misses`

- **Datum:** 19 december 2026
- **Besluit:** de gemiste strafschop van een tegenstander blijft in `match_penalty_misses` als het verslag geen spelers van de tegenstander heeft (#2209).
  De import van de opstellingen schrijft die rijen uit de seizoenspagina, ook bij een verslag dat een ander maakte of dat een redacteur opsloeg.
  Een wedstrijd waarvan de opstelling niet te lezen is en die geen verslag heeft, krijgt er geen.
- **Waarom:** zo is er geen migratie nodig en verzinnen we geen halve opstelling.
- **Alternatieven:** een gemiste strafschop in het verslag zetten, met een losse speler van de tegenstander of zonder speler (een halve opstelling, of een migratie van `match_incidents` en het verslagformulier).
