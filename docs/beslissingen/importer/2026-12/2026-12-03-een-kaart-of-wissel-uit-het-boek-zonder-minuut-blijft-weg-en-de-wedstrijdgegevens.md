# Een kaart of wissel uit het boek zonder minuut blijft weg, en de wedstrijdgegevens blijven `bezig`

- **Datum:** 3 december 2026
- **Besluit:** een rode of geel-rode kaart zonder minuut en een wissel zonder minuut komen niet in de database.
  De wedstrijdgegevens blijven dan `bezig`, met een regel in het logboek.
- **Waarom:** zo doet het archief het al, en een rode kaart bepaalt de speelminuten.
- **Alternatieven:** een migratie die een rode kaart en een wissel zonder minuut toelaat (de speelminuten van die speler worden onbekend, en dat raakt de site op veel plekken).
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026) in `site/`.
  Wedstrijdgegevens die `bezig` blijven, tellen sindsdien mee in de cijfers van onze spelers, zonder de kaart of wissel die wegbleef.
- **Later:** zie _De minuut van een rode kaart en van een wissel mag onbekend zijn_ (30 december 2026) in `hosting-en-data/`: zo'n kaart en zo'n wissel komen nu mee zonder minuut.
