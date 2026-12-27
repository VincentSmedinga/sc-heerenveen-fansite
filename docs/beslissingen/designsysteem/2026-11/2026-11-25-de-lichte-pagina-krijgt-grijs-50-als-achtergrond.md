# De lichte pagina krijgt grijs-50 als achtergrond

- **Datum:** 25 november 2026
- **Besluit:** de lichte pagina krijgt grijs-50 als achtergrond (#1649), ook in de terugval voor browsers zonder `light-dark()` en in de eigen schil van Storybook.
  De baan achter een balk in een diagram krijgt een eigen token, `--hf-colour-background-bar-track`: in licht blijft die grijs-100, in donker de kleur van de pagina.
  Donker, de footer en de strepen aan het einde van de pagina veranderen niet.
- **Waarom:** de pagina oogt lichter en frisser, en kaarten houden toch hun vorm.
  Een baan in de kleur van de pagina is op een witte kaart bijna niet te zien.
- **Alternatieven:** grijs-100 houden; een witte pagina (witte kaarten verliezen dan hun vorm); grijs-100 rechtstreeks in `bar-list.css` zetten, wat het donkere thema niet volgt.
- **Later:** zie _Een spoor achter een balk is een tint die 1,3:1 haalt, geen 3:1_ (27 december 2026, #2787): het spoor is geen grijs-100 en geen paginakleur meer; het eigen token blijft.
