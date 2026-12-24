# De afdrukregels zitten in een eigen laag, bij het component waar ze horen

- **Datum:** 14 december 2026
- **Besluit:** alle nieuwe regels voor papier zitten in de laag `hf.print`, met `@media print` eromheen (#2109).
  De algemene regels staan in `src/print.css`, de regels van een component in het CSS-bestand van dat component.
  De laag staat na `hf.flow` en voor `hf.utilities`.
  Eén uitzondering: de plaats van de teams op het veld staat in `hf.components`, omdat een containerquery ervan moet kunnen winnen.
- **Waarom:** zo regelt het designsysteem het afdrukken en heeft een pagina geen eigen regels nodig.
  Door de laag wint een regel voor papier van de regels voor het scherm, zonder zwaardere selector.
  Een hulpklasse zoals `hf-visually-hidden` blijft het sterkst.
  De oudere regels voor papier in `heading.css`, `top-link.css`, `card-share.css` en `page.css` staan nog in hun eigen laag.
- **Alternatieven:** één groot printbestand (loopt achter op de componenten); de regels in de laag van het component (dan moet elke regel voor papier zwaarder zijn dan de regel voor het scherm).
- **Later:** `TableScroll` meet een tabel voor papier terwijl de pagina nog op het scherm is, en de regel die daarbij hoort, staat daarom in `hf.components` (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.
- **Later:** een blok dat bij geen component hoort en niet op papier mag, krijgt de klasse `hf-screen-only` (14 december 2026, #2111).
  Die regel voor papier staat in `hf.utilities`, in `src/utilities/screen-only.css`; zie _Op papier staan geen knoppen of menu's, en wat je koos, staat er als tekst_.
- **Later:** een regel die alleen op papier mag, krijgt de klasse `hf-print-only` (14 december 2026, #2114).
  Die staat in `hf.utilities`, in `src/utilities/print-only.css`; zie _Elke afdruk eindigt met de naam van de site en het adres van de pagina_ in `site/`.
