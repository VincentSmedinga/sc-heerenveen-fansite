# Een kaart of wissel uit het boek zonder minuut blijft weg, en het verslag blijft `bezig`

- **Datum:** 3 december 2026
- **Besluit:** een rode of geel-rode kaart zonder minuut en een wissel zonder minuut komen niet in de database.
  Het verslag blijft dan `bezig`, met een regel in het logboek.
- **Waarom:** zo doet het archief het al, en een rode kaart bepaalt de speelminuten.
- **Alternatieven:** een migratie die een rode kaart en een wissel zonder minuut toelaat (de speelminuten van die speler worden onbekend, en dat raakt de site op veel plekken).
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026) in `site/`.
  Een verslag dat `bezig` blijft, telt sindsdien mee in de cijfers van onze spelers, zonder de kaart of wissel die wegbleef.
