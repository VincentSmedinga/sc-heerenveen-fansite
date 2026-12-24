# De keuzes van SegmentedControl en SegmentedLinks blijven één rij en schuiven zijwaarts

- **Datum:** 21 december 2026
- **Besluit:** beide onderdelen houden hun keuzes op één rij en laten die zijwaarts schuiven binnen de baan, op elke breedte; ze stapelen niet meer (#2329).
  - **Rij:** de baan is `overflow-x: auto` zonder scrollbalk, de keuzes breken niet af en krimpen niet (`white-space: nowrap`, `flex: 0 0 auto`).
    `data-stacked`, de meting die het zette en het afbreken zonder script zijn weg.
  - **Gekozen keuze:** `useSegmentedThumb` schuift de gekozen keuze naar het midden van de baan bij het laden (zonder animatie) en bij een nieuwe keuze.
    Een keuze die met het toetsenbord de focus krijgt, schuift zelf in beeld, met `scroll-padding-inline` als ruimte aan de rand.
  - **Baan:** het blok achter de gekozen keuze staat in de baan en schuift dus mee.
  - **Dat er meer is:** een afgesneden keuze aan de rand, zonder verloop of schaduw.
  - **Bewegen:** `scroll-behavior: smooth` alleen bij `prefers-reduced-motion: no-preference`.
  - **Papier:** ongewijzigd; de baan scrolt niet.
- **Waarom:** een rij onder elkaar vult een telefoon, en de lange namen die het stapelen nodig maakten (#1793) schuiven nu zonder de pagina te verbreden.
  Een rij die alleen in een eigen vak schuift, voldoet aan WCAG 1.4.10, en de toetsenbordbediening verandert niet.
- **Alternatieven:** alleen de groepen van de tabel laten schuiven (twee soorten gedrag naast elkaar); alleen `SegmentedControl`; een verloop of schaduw aan de rand (de afgesneden keuze zegt het al); een scrollbalk tonen (die maakt de baan hoger).
