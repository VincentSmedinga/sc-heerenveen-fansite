# De lichte pagina krijgt grijs-50 als achtergrond

- **Datum:** 25 november 2026
- **Besluit:** de lichte pagina krijgt grijs-50 als achtergrond (#1649), ook in de terugval voor browsers zonder `light-dark()` en in de eigen schil van Storybook.
  De baan achter een balk in een diagram krijgt een eigen token, `--hf-colour-background-bar-track`: in licht blijft die grijs-100, in donker de kleur van de pagina.
  Donker, de footer en de strepen aan het einde van de pagina veranderen niet.
- **Waarom:** de pagina oogt lichter en frisser, en kaarten houden toch hun vorm.
  Een baan in de kleur van de pagina is op een witte kaart bijna niet te zien.
- **Alternatieven:** grijs-100 houden; een witte pagina (witte kaarten verliezen dan hun vorm); grijs-100 rechtstreeks in `bar-list.css` zetten, wat het donkere thema niet volgt.
