# De delen van een `SplitBar` met getallen gaan op een volgende regel als ze niet passen

- **Datum:** 26 december 2026
- **Besluit:** passen de getallen van een `SplitBar` niet naast elkaar, dan gaan de laatste delen op een volgende regel (`flex-wrap`, #2689).
  Passen ze wel, dan blijft de balk één regel.
- **Waarom:** met een vijfde deel voor de bank paste de balk niet in de kaart op 320 pixels met tekst op 200%: drie cijfers per deel vroegen 336 pixels, er waren er 190.
  Een balk die uitsteekt, laat de pagina zijwaarts schuiven.
- **Nadeel:** op de tweede regel zijn de lengtes niet meer met die op de eerste te vergelijken.
- **Alternatieven:** kleinere cijfers bij grote tekst, maar dan werkt het vergroten niet; een balk die zelf schuift, maar dan zie je niet alle delen.
