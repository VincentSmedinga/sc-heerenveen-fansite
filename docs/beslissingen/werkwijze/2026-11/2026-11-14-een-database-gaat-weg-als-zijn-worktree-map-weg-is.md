# Een database gaat weg als zijn worktree-map weg is

- **Datum:** 14 november 2026
- **Besluit:** de database `fansite_<mapnaam>` gaat weg als er geen worktree-map met die naam bestaat.
  `fansite`, `fansite_acc` en `oldsite_fansitedb` blijven altijd staan.
  Een database die een test of de rooktest voor één run maakte (`fansite_test_…_<hex>`, `fansite_smoke_…_<hex>`) hoort bij geen map: die gaat pas weg als geen tabel erin de laatste twee uur is gewijzigd, en blijft staan als de leeftijd onbekend is, zodat een draaiende test niet zijn database verliest.
- **Waarom:** de naam van de database volgt de mapnaam (`scripts/worktree-env.js`), dus zonder map heeft niemand de database nog nodig.
  Op een computer stonden ruim honderd van die testdatabases over.
- **Alternatieven:** ze op leeftijd verwijderen; dat raakt een database van een map die nog bestaat.
- **Later:** zie _De kopie van productie heet `fansite_prd` en volgt hetzelfde exportplan_ in `hosting-en-data/`: ook `fansite_prd` blijft altijd staan.
