# De focusrand in een menubalk staat binnen de link

- **Datum:** 30 december 2026
- **Besluit:** in elke menubalk bovenaan de pagina staat de focusrand binnen de link of de knop: de buitenkant van de rand is de rand van de link (#2954).
  - Het gaat om het hoofdmenu (ook de knop "Meer" en de links in zijn lijst), de balk met subpagina's (ook de knop aan het eind), de balk van het beheer en de balk "Op deze pagina".
  - De dikte en de kleur van de rand, de vulling, de maten en de ruimte tussen de links veranderen niet.
  - Het menu in de footer, de knoppen en de andere links houden hun rand buiten het element.
- **Waarom:** buiten de link raakte de rand de randen van zijn balk: in de balk met subpagina's vulde hij de hele hoogte, en in het hoofdmenu kwam hij over de lijn erboven.
  Binnen de link verandert er geen maat, en raakt de rand geen balk en geen woord ernaast.
- **Hoe:** `outline-offset: -0.1875rem`, min de dikte van de rand, in `navigation.css` en `shortcuts.css`.
  De tests van die twee bestanden falen als de rand weer buiten de link staat.
  Bij 20em of minder loopt een lange link over meer regels.
  Die krijgt daar `padding-block: var(--hf-space-xs)` (0,25 rem), zodat de rand de letters niet bedekt.
  Een link op één regel blijft even hoog.
- **Nadeel:** een link die over meer regels loopt, is 0,5 rem hoger.
  Op de huidige pagina zit in de lage balken ongeveer 1 pixel tussen de rode streep en de rand.
- **Alternatieven:** hogere balken (de header wordt 12 pixels hoger); kleinere links (36 naar 30 en 44 naar 36 pixels, onder de 44 pixels die we aanhouden); een streep onder het woord (in geforceerde kleuren hetzelfde als de huidige pagina); een rand zonder vulling (raakt de balk nog steeds); de rand over de volgende balk laten lopen (zoals eerst).
