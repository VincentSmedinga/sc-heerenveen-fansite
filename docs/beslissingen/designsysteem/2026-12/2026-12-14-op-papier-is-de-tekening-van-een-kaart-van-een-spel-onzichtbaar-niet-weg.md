# Op papier is de tekening van een kaart van een spel onzichtbaar, niet weg

- **Datum:** 14 december 2026
- **Besluit:** op papier krijgt het watermerk van een kaart van een spel `visibility: hidden` en niet `display: none` (#2135).
  Er staat nog steeds geen tekening op papier, in geen enkele browser.
- **Waarom:** met `display: none` drukt Firefox een wedstrijd verkeerd af: de kop is leeg en het veld staat rechtop.
  Waarom Firefox zo op die regel reageert, weten we niet precies.
  Wat misgaat, hangt van containerqueries af, en die past Firefox op papier wel toe, maar zonder de pagina opnieuw in te delen.
  De tekening neemt geen ruimte in, dus op papier ziet de kaart er hetzelfde uit.
- **Nadeel:** Playwright drukt niet af in Firefox, dus een test houdt alleen de regel vast en ziet de afdruk niet.
- **Alternatieven:** de tekening in Firefox laten staan (dan verschillen de browsers weer); het vak houden zonder masker en achtergrond (dat hielp niet).
- **Later:** een pagina van een wedstrijd hangt op papier van 40 rem of breder niet meer van deze regel af (14 december 2026, #2138).
  De regel blijft; zie _De regel voor de tekening op een kaart van een spel blijft staan_.
