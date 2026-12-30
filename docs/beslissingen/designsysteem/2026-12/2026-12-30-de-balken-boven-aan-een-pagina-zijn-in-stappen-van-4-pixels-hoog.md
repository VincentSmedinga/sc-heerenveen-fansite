# De balken boven aan een pagina zijn in stappen van 4 pixels hoog

- **Datum:** 30 december 2026
- **Besluit:** de balken zijn in stappen van 4 pixels hoog, lijnen meegeteld (#2962).
  Op een telefoon zijn de header, het hoofdmenu, het submenu en "Op deze pagina" 60, 60, 48 en 48 pixels.
  Op een breed scherm is de header bovenaan de pagina 76 pixels, en de andere drie zijn 60, 48 en 48.
- **Waarom:** de balken staan onder elkaar, en vaste stappen ogen rustig.
  Op een breed scherm houdt de header zijn ruimte rond het grote schild.
- **Hoe:** alleen de ruimte erboven en eronder verandert, de letters en links houden hun maat.
  Het schild is 14/9 keer het woordmerk, dus precies 56 pixels vanaf 52 rem.
  In het hoofdmenu staat 7 pixels onder de lijn en 8 pixels onder de links.
  Het submenu heeft 6 pixels boven en onder, "Op deze pagina" 6 boven en 5 onder met de lijn.
  `bar-heights.test.ts` telt de maten uit de CSS op.
- **Alternatieven:** op een breed scherm de header en het menu allebei 64 of allebei 72 pixels.
