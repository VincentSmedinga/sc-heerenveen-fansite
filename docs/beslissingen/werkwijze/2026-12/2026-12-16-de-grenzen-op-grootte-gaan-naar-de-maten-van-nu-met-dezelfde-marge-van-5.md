# De grenzen op grootte gaan naar de maten van nu, met dezelfde marge van 5%

- **Datum:** 16 december 2026
- **Besluit:** `fixed.baselineKiB` in `.github/lighthouse.json` krijgt de maten van de site van nu, en `sizeMarginPercent` blijft 5 (#2156).
  Vóór de lancering maken we niets kleiner.
- **Waarom:** een controle die elke dag rood is, laat een nieuwe sprong niet zien.
  De oude grenzen kwamen uit de runs van 15 tot en met 22 november 2026, en de pagina's zijn er sinds 6 december overheen gegroeid.
- **Alternatieven:** een ruimere marge van 10%; een sprong valt dan later op.
  Eerst de pagina's kleiner maken; de controle blijft tot dan rood.
- **Later:** zie _De grenzen op grootte gaan naar de maten van productie, met dezelfde marge van 5%_ (31 december 2026): de waarden zijn vervangen, de marge van 5% blijft.
