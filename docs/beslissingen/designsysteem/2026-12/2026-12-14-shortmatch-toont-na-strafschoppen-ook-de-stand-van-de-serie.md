# `ShortMatch` toont na strafschoppen ook de stand van de serie

- **Datum:** 14 december 2026
- **Besluit:** na strafschoppen staat achter de uitslag van `ShortMatch` de stand van de serie, zoals "(4–5 n.s.)", in de volgorde van de clubs (#2072).
  Zo doet `Match` het ook.
  De stand heeft de kleur van de uitkomst, is niet vet en mag naar de volgende regel.
  Hij is alleen voor de ogen: een schermlezer hoort al "na strafschoppen 4 tegen 5" en de uitkomst.
  Dit geldt overal waar een `ShortMatch` staat, dus ook in `MatchNeighbours`.
- **Waarom:** anders zie je alleen een gelijke stand in groen of rood, en is de kleur het enige teken van wie won (WCAG 1.4.1).
- **Alternatieven:** alleen de kleur, zoals sinds 13 december 2026 (dat faalt WCAG 1.4.1); een woord als "gewonnen" in beeld (dat heeft geen andere uitslag); de stand alleen in de lijsten onder een speler (dan verschilt `MatchNeighbours`).
