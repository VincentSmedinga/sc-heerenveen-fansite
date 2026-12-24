# Twee kleurtokens voor de strepen, uit grijs-300 en blauw-800

- **Datum:** 25 oktober 2026
- **Besluit:** twee nieuwe kleurtokens, `--hf-colour-background-stripe` (boven de footer) en `--hf-colour-background-stripe-footer` (over de footer), gemaakt van grijs-300 in licht en blauw-800 in donker, met een dekking per deel (licht 30% en 30%, donker 40% en 60%).
- **Waarom:** "iets donkerder" werkt in licht, maar in donker is de pagina al bijna het donkerste blauw, dus daar is de streep iets lichter en blauwer.
  In licht is een warm grijs rustiger dan blauw en past bij de pagina en de footer, die zelf uit het grijs komen.
  Beide kleuren staan al in het palet, dus er komt geen nieuwe stap bij.
  Over de footer is de streep in licht donkerder dan de footer, dus de tekst in de footer heeft daar minder contrast dan op de footer zelf: bij 30% haalt secundaire tekst 4,53:1 tegen 4,5:1, bij het gekozen 50% niet (4,36:1).
  In donker is de streep lichter dan de footer en het contrast ruim voldoende.
  Twee tokens, omdat de dekking per deel en per thema verschilt en `light-dark()` geen getallen kiest, alleen kleuren.
- **Alternatieven:** staal (steel-200 in licht, blauwer en frisser, even licht als de footer en dus zonder contrastprobleem); zand (zand-300 en zand-700, warmer, dezelfde krappe marge); één token voor beide delen (de dekking boven en over de footer is dan gelijk, wat in donker niet gewenst was); een streep die uit de pagina en een tint gemengd wordt (geeft kleuren die in geen enkele reeks staan).
