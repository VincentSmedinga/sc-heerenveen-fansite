# Het kleine teken is `Winner.Mark`, en een tabel krijgt het als `secondaryMark`

- **Datum:** 29 december 2026
- **Besluit:** het teken alleen is `Winner.Mark`, een onderdeel van `Winner`, en de grote vorm in `Winner` is hetzelfde onderdeel (#2913).
  Een rij van een `DataTable` met cijfers kan het voor de tweede regel zetten met `secondaryMark`; het woord blijft de tekst in `secondary`.
  De schatting van de breedte van een tabel met `stack` telt het teken mee.
- **Waarom:** als `secondary` zelf het teken en het woord bevat, telt de schatting het woord niet meer mee, en zou een smalle tabel te vroeg als tabel verschijnen.
- **Alternatieven:** het teken als deel van `secondary`; het teken met CSS voor de tekst zetten.
