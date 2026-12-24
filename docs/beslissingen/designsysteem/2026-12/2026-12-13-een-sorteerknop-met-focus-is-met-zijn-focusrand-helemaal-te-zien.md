# Een sorteerknop met focus is met zijn focusrand helemaal te zien

- **Datum:** 13 december 2026
- **Besluit:** krijgt een knop of link met het toetsenbord de focus, dan staat hij met zijn focusrand helemaal naast de vaste kolommen (#2051).
  - **`TableScroll` schuift het vlak zelf.**
    Een browser schuift niet naar een knop die binnen het vlak staat, ook al ligt er een vaste cel overheen.
    Het vlak meet waar de vaste cellen ophouden en schuift tot de knop er met zijn rand naast staat.
  - **Alleen bij focus van het toetsenbord** (`:focus-visible`): bij een druk met de muis zou de knop onder de aanwijzer wegschuiven, en dan gaat de klik verloren.
  - **Alleen in een rij met een vaste cel:** een tabel die past, een tabel zonder `stickyColumns` en de focus in een vaste cel veranderen niets.
  - **Zonder JavaScript** blijven de vaste kolommen werken, en er zijn dan geen sorteerknoppen.
    De `scroll-margin` blijft staan voor een link die buiten het vlak staat.
- **Waarom:** WCAG 2.4.11 vraagt alleen dat de knop niet helemaal verborgen is, maar een half pictogram van 24 pixels herken je niet.
  Gemeten in Chromium en WebKit op 320 en 390 pixels, met en zonder de tekstafstand van 1.4.12, krijgt zo geen sorteerknop de focus terwijl hij deels verborgen is.
- **Alternatieven:** alleen het minimum van 2.4.11; `scroll-padding` op het vlak (CSS kent de breedte van de vaste kolommen niet: bij een proef bleef met de tekstafstand van 1.4.12 2 pixels verborgen, en de tabel sprong terug naar het begin als de focus in de vaste kolom kwam).
- **Later:** het vlak schuift sinds 17 december 2026 ook naar een knop of link die half in beeld staat, in elke tabel, ook zonder vaste kolommen, en een sorteerknop is nooit breder dan het vlak.
  Zie _Een sorteerknop staat met zijn focusrand binnen het vlak van de tabel_ (#2069).
