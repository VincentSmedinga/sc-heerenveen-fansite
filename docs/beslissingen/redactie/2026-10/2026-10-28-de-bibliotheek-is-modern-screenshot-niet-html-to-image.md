# De bibliotheek is `modern-screenshot`, niet `html-to-image`

- **Datum:** 28 oktober 2026
- **Besluit:** de afbeelding wordt gemaakt met `modern-screenshot` 4.7.0 (MIT, geen dependencies, geen installatiescript dat meeloopt), zonder web worker.
- **Waarom:** we probeerden eerst `html-to-image` 1.11.13.
  Die zet de berekende stijlen niet op de onderdelen van een `svg`, dus de plakken van de donut kwamen er zwart op, zonder scheidingslijn.
  `modern-screenshot` tekent de donut, de staafjes, de kleuren (`light-dark()` en `color-mix()`), de lettertypes en het donkere thema goed.
  Hij is groter dan `html-to-image`, maar laadt pas bij een klik.
- **Alternatieven:** `html-to-image` (de donut klopt niet); `dom-to-image-more` (niet geprobeerd: bijna 1 MB uitgepakt); de donut als losse afbeelding tekenen (een omweg die de eigenaar zou moeten kiezen).
