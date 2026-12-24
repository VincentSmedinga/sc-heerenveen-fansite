# De strepen zijn alleen CSS: twee pseudo-elementen van de footer

- **Datum:** 25 oktober 2026
- **Besluit:** de strepen zijn alleen CSS: twee pseudo-elementen van de footer met een `repeating-linear-gradient` en een `mask-image`, onder een hoek van 35 graden.
  Ze doen geen verzoek.
  `::before` is het deel over de footer, onder de tekst en de knoppen erin (die krijgen `position: relative`); `::after` is het deel boven de footer, met `z-index: -1`.
  Beide delen hebben dezelfde gradient en dezelfde `background-size` en `background-position`, zodat de strepen zonder naad over de bovenrand van de footer doorlopen.
  `.hf-page` krijgt `isolation: isolate`.
- **Waarom:** de site doet geen verzoeken naar derden en moet snel blijven.
  Een gradient en een masker worden één keer getekend en scrollen mee met de pagina.
  De richting is die van de vlag (van linksboven naar rechtsonder, 34,695 graden).
  Er zijn twee pseudo-elementen nodig, omdat de achtergrond van de footer boven alles met een negatieve `z-index` wordt getekend: de strepen over de footer moeten boven die achtergrond en onder de tekst liggen, en de strepen erboven onder de kaarten.
  Met `isolation: isolate` op `.hf-page` liggen de strepen boven de pagina en onder de inhoud, ook binnen een element dat zelf een achtergrond tekent, zoals de themawrapper in Storybook.
- **Alternatieven:** een SVG of PNG als achtergrondafbeelding (een extra bestand en een verzoek, en het schaalt niet mee met de footer); één pseudo-element met ook de achtergrond van de footer erin (de footer wordt dan een tekening in plaats van een vlak, en de rand en de kleur van de footer hangen van het masker af); een laag in de kleur van de pagina over de strepen in plaats van een masker (zelfde uiterlijk, maar de laag moet de kleur van de pagina kennen; dit is de terugvaloptie als een masker ergens vreemd uitpakt).
