# Een test houdt verwijzingen naar supporters uit de kopie

- **Datum:** 21 november 2026
- **Besluit:** een test in `packages/db/src/export.test.ts` dwingt de regel af.
  Hij faalt voor een kolom die naar `supporters` verwijst en die de export meeneemt: een foreign key, of een kolom met `supporter` in de naam.
  Hij faalt ook voor een nieuwe tabel waarvan de naam met `supporter` begint en die niet in `supporterTables` staat.
- **Waarom:** de spellen komen in eigen issues, en elk brengt eigen tabellen.
  Een test valt in CI op; een regel in de documentatie vergeet iemand.
- **Alternatieven:** alleen de regel in het commentaar van het plan (niemand controleert hem); elke tabel met een kolom `supporter_id` helemaal leeg laten (dan is op de kopie niets van de spellen te zien).
