# De test van de doelpunten wijst zelf de wedstrijd aan, en de seed blijft zoals hij is

- **Datum:** 25 december 2026
- **Besluit:** de test in `packages/db/src/seed.test.ts` zoekt de bekerwedstrijd met de twee doelpunten op competitie en ronde (#2601).
  `seedMatches` krijgt geen `ORDER BY`.
- **Waarom:** de test nam aan dat het eerste doelpunt bij die wedstrijd hoort.
  De volgorde waarin de seed de wedstrijden leest, kiest de database zelf, en ze heeft voor de site geen betekenis.
- **Alternatieven:** een `ORDER BY` in de seed; dan hangt de test nog steeds aan een volgorde die je niet in de test ziet.
