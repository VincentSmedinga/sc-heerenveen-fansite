# axe toetst de pagina's, niet de stories

- **Datum:** 22 oktober 2026
- **Besluit:** de controle met axe in CI toetst de pagina's van de site.
  De stories in Storybook toetst axe alleen in het paneel Toegankelijkheid.
- **Waarom:** een component wordt getoetst op de pagina's die het gebruiken.
  Een browsertest voor alle stories hebben we op 22 oktober al laten liggen (zie _Componenten testen we met Vitest en Testing Library_): hij is zwaarder en overlapt met deze controle.
- **Alternatieven:** de Vitest-addon van Storybook, die elke story met axe toetst in een echte browser.
  Die vangt ook hover en focus per component, maar vraagt een tweede testopzet en maakt CI langer.
  We kijken opnieuw als een component op geen enkele pagina staat.
- **Later:** zie _Axe draait op elke story, in licht en donker_.
  De controle van de pagina's van de site blijft, en de checklist van de reviewer ook.
  Alleen de stories toetst axe nu ook in CI.
