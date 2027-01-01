# Een test drukt op elke openbare pagina op Tab

- **Datum:** 1 januari 2027
- **Besluit:** `apps/site/e2e/pages.spec.ts` heeft naast de controle met axe een eigen test per openbare pagina die met 200 antwoordt.
  Hij drukt op Tab en eist dat elke link en knop te bereiken is en een focusrand op zichzelf heeft (`e2e/check-focus.ts`).
  Hij draait in licht, niet in het beheer, en vraagt de link naar boven niet.
  Hij logt niet in: een pagina voor fans toetst hij zoals een bezoeker haar krijgt.
- **Waarom:** axe ziet niet of de focus zichtbaar is, en dat valt ongemerkt stuk (#25).
  Een rand verdwijnt in allebei de thema's tegelijk, dus één thema is genoeg.
  De link naar boven verschijnt pas na scrollen en heeft een eigen test.
- **Alternatieven:** de controle in de test met axe zetten (dan meet axe een pagina waar de focus doorheen is gegaan, en de melding zegt niet wat faalt); met JavaScript de focus zetten in plaats van Tab (dan ziet de test niet of het toetsenbord er komt).
