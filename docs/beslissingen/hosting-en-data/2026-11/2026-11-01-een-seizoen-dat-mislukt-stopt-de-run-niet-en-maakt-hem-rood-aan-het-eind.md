# Een seizoen dat mislukt stopt de run niet, en maakt hem rood aan het eind

- **Datum:** 1 november 2026
- **Besluit:** `--from-season` gaat door met het volgende seizoen na een seizoen dat niet te lezen is of waarvan de lock bezet is.
  Hij schrijft per seizoen één regel, sluit af met een samenvatting (hoeveel seizoenen zijn gelezen en welke niet, met de reden) en geeft exitcode 1 als één of meer seizoenen mislukten, anders 0.
  De database van een mislukt seizoen blijft zoals ze was.
- **Waarom:** een seizoen dat de lezer nog niet kan lezen (de seizoenen vóór 2020/21) mag de rest niet tegenhouden, en de projecteigenaar wil in één logboek zien wat ontbreekt.
- **Alternatieven:** stoppen bij de eerste fout (de rest blijft dan ongelezen).
