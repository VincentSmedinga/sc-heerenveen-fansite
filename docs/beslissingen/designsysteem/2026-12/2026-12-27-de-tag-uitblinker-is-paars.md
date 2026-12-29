# De Tag "Uitblinker" is paars

- **Datum:** 27 december 2026
- **Besluit:** `Tag` krijgt de toon `uitblinker` (#2728): lichtpaarse vulling met donkerpaarse tekst in licht, andersom in donker, met een rand in de kleur van de tekst.
  De tinten zijn `game-purple`, met twee nieuwe rollen `--hf-colour-background-tag-uitblinker` en `--hf-colour-text-tag-uitblinker`.
  De toon is alleen voor "Uitblinker", op de kaart van een speler en op de pagina met al zijn cijfers.
- **Waarom:** paars is de kleur van de Útblinker.
  De tekst haalt 9,0:1 op zijn vulling in licht en 8,5:1 in donker, en de rand 9,8:1 op de witte kaart en 10,4:1 op de donkere.
  Een test (`tag-css.test.ts`) houdt de grenzen vast.
- **Alternatieven:** de toon `highlight` houden (blauw, die niets over het spel zegt); een nieuwe kleur.
- **Later:** zie _De pagina's van een speler gebruiken het teken met het woord, en de paarse Tag gaat weg_ (29 december 2026, #2928).
