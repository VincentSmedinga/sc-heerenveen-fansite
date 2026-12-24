# Componenten testen we met Vitest en Testing Library

- **Datum:** 22 oktober 2026
- **Besluit:** de componenten van het designsysteem hebben tests met Vitest en Testing Library, die de rol, de naam en de structuur controleren, zonder browser.
  De tests draaien in jsdom.
- **Waarom:** Vitest gebruiken we al.
  Zulke tests draaien in milliseconden, en ze vangen de fouten die bij een component horen: een ontbrekende naam, een verkeerd niveau, een kapotte structuur.
  De controle met axe in een echte browser komt apart (#79).
- **Alternatieven:** de Vitest-addon van Storybook, die de stories zelf in een echte browser draait.
  Dat is sterker, maar zwaarder, het vraagt een browser in CI en het overlapt met #79.
  Of alleen stories; dat voldoet niet aan de regel dat nieuw gedrag tests heeft.
- **Later:** zie _Axe draait op elke story, in licht en donker_.
  De tests met Vitest en Testing Library blijven; alleen de Vitest-addon van Storybook, het alternatief hierboven, is nu aangenomen voor de controle met axe op de stories.
