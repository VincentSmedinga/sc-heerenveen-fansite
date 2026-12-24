# De knop naar boven toont zich na één `svh`, met een scroll-gestuurde animatie die in `@supports` staat

- **Datum:** 28 oktober 2026
- **Besluit:** de animatie loopt op de scrollpositie van het document (`animation-timeline: scroll(root block)`) en heeft een bereik van `100svh` tot `calc(100svh + 1px)`.
  De sleutelbeelden zetten `visibility` van `hidden` naar `visible`, met `animation-fill-mode: both`.
  Dat is dus verborgen tot en met precies één vensterhoogte scrollen en zichtbaar zodra de pagina verder is.
  Een pagina die niet verder kan scrollen dan één vensterhoogte, haalt die grens nooit.
  De animatie staat in `@supports (animation-timeline: scroll()) and (animation-range: 1px 2px)`.
  Buiten dat blok is de knop zichtbaar, dus een browser zonder die functies toont hem altijd.
  De animatie heeft geen duur en geen overgang, dus "minder beweging" hoeft niets te stoppen.
- **Waarom:** `svh` is de hoogte van het venster als de balken van de browser op een telefoon zichtbaar zijn.
  Hij blijft gelijk tijdens het scrollen, dus de knop verspringt niet.
  `dvh` volgt de balken, waardoor de grens beweegt terwijl je scrolt.
  `lvh` is het grote venster zonder balken, waardoor een bezoeker verder moet scrollen dan hij zag.
  Het bereik van 1 pixel maakt van de animatie een omslag op één punt.
  De knop zit in de footer, onderaan de pagina, en daar is de scrollpositie het maximum.
  Hij is dus zichtbaar precies als dat maximum groter is dan één vensterhoogte, dus als de pagina hoger is dan twee vensterhoogtes.
  De animatie staat in `@supports`, omdat `animation-timeline` en `animation-range` nog niet breed beschikbaar zijn.
  De stylelint-regel `use-baseline` eist dat.
  Het issue vroeg om een terugval met `@supports not`.
  Dit is hetzelfde gedrag, omgekeerd opgeschreven: de terugval is de standaard, en alleen een browser die de functies kent, verbergt de knop.
- **Alternatieven:** `dvh` of `lvh` (zie hierboven); een animatie in tijd die door JavaScript wordt gestart; `opacity` in plaats van `visibility` (de knop blijft dan bereikbaar met Tab en wordt voorgelezen).
