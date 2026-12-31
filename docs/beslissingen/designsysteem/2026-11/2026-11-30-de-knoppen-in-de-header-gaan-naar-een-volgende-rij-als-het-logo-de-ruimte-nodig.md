# De knoppen in de header gaan naar een volgende rij als het logo de ruimte nodig heeft

- **Datum:** 30 november 2026
- **Besluit:** de header is een rij die kan omlopen (`flex-wrap`), geen raster met een vaste kolom per knop (#1753).
  - Het logo neemt de ruimte die de knoppen overlaten.
    Het houdt ruimte voor het schild en het langste woord naast elkaar: ongeveer acht keer de maat van het woordmerk, of de hele rij als die smaller is.
  - Passen de knoppen daar niet naast, dan gaan ze aan de rechterkant naar een volgende rij.
  - Past het langste woord ook op een eigen rij niet naast het schild, dan staat het woordmerk onder het schild.
  - Op de gewone lettergrootte blijft alles op één rij, van 320 tot 1280 pixels.
- **Waarom:** met tekst van 200 procent viel de sitenaam over de twee knoppen.
  Dat mag niet (WCAG 1.4.4 en 1.4.10).
- **Nadeel:** met flink vergrote tekst is de header hoger, en bij sommige maten staan de twee knoppen onder elkaar.
  De maat van acht keer hoort bij deze naam: met een langere naam moet je hem opnieuw meten.
- **Alternatieven:** het raster houden (de naam blijft over de knoppen vallen); de naam binnen een woord laten afbreken (slecht leesbaar); een breekpunt in pixels (volgt de lettergrootte en het aantal knoppen niet).
- **Later:** de twee knoppen staan niet meer onder elkaar, zie _De knoppen voor je account en voor licht en donker gaan samen naar de volgende rij_ (31 december 2026).
