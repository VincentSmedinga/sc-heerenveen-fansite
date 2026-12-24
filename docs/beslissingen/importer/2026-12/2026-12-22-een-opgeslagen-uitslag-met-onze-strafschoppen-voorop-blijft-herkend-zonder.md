# Een opgeslagen uitslag met onze strafschoppen voorop blijft herkend, zonder migratie

- **Datum:** 22 december 2026
- **Besluit:** een uitslag in `match_changes` en `match_edits.reported_result` van vóór #2375 noemt bij een uitwedstrijd de stand na negentig minuten en de strafschoppen met onze doelpunten voorop.
  `resultReadings` (`packages/db/src/match-conflicts.ts`) leest zo'n rij in de volgorde van nu.
  De getallen in `proposal` zeggen in welke volgorde een rij staat.
  Kan `proposal` dat niet zeggen, omdat er geen ongelijke strafschoppen of stand na negentig minuten in staan, dan gelden beide lezingen.
  Ziet de import een verschil terug dat wacht, dan schrijft hij de teksten opnieuw, in de volgorde van nu.
  Een afgewezen rij blijft zoals hij is.
- **Waarom:** de teksten worden als tekst vergeleken, dus zonder dit komt een afgewezen verschil terug en komt een wachtend verschil dubbel.
- **Alternatieven:** een migratie die de teksten herschrijft (er loopt al een migratie in #2356, en oude regels zijn alleen aan `proposal` te herkennen); een kolom die de volgorde bewaart (ook een migratie).
