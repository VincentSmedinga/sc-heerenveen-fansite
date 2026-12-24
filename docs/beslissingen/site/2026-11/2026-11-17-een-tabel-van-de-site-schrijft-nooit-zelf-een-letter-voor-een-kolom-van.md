# Een tabel van de site schrijft nooit zelf een letter voor een kolom van `tableColumns`

- **Datum:** 17 november 2026
- **Besluit:** een tabel van de site neemt een kolom die `tableColumns` heeft uit die lijst, en schrijft er geen eigen `abbreviation` voor (#1369).
  De tabellen met eigen koppen, zoals `Gem.`, de `#` van de plaats en de kolommen van de beheerpagina's, houden hun tekst.
  Een test in `table-column-order.test.ts` zoekt in de code van de site naar zo'n letter.
- **Waarom:** één lijst houdt de tabellen gelijk, zoals het besluit van 2 november 2026 al zei, en met pictogrammen valt een afwijkende letter nog meer op.
- **Later:** vult _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ in `designsysteem/` (17 november 2026) aan voor de tabellen van de site.
