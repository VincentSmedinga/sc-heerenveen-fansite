# Axe draait op elke story, in licht en donker

- **Datum:** 26 oktober 2026
- **Besluit:** de Vitest-addon van Storybook draait axe op elke story in een echte browser, één keer in licht en één keer in donker.
  Dat wordt `pnpm test:stories` en een stap in CI.
  Dit keert _axe toetst de pagina's, niet de stories_ om, en neemt het alternatief over dat bij _Componenten testen we met Vitest en Testing Library_ is afgewezen.
  - **Wat blijft:** de controle van de pagina's van de site en de checklist van de reviewer.
    Axe ziet geen hover, focus, toetsenbordvolgorde, schermlezers, alt-teksten, zoom of regels voor een hele pagina.
    De regel _Wat axe niet ziet_ in _Een pagina in Storybook is kort, met het voorbeeld en een story per variant_ blijft daarom gelden.
  - **Niet nu:** geen play-tests en geen visuele regressietests.
    Er is één component met gedrag in de browser, en een dienst voor schermafbeeldingen kost meer onderhoud dan hij oplevert voor één lezer.
    We kijken opnieuw bij het eerste component met echt gedrag.
- **Waarom:** de Vitest-addon vraagt een kleine instelling, draaide alle 298 stories in ongeveer 6 seconden per thema en vangt wat de themaknop en de reviewer missen.
  De drie redenen van de oude beslissing gelden niet meer: de instelling is klein, CI wordt minder dan een minuut langer, en twee componenten (PullIndicator en RefreshButton) staan op geen enkele pagina.
- **Gevolg:** de oude beslissingen _axe toetst de pagina's, niet de stories_ en _Componenten testen we met Vitest en Testing Library_ hebben een **Later:**-regel.
  De controle zelf komt met #351.
- **Alternatieven:** een eigen script met Playwright en `@axe-core/playwright` over alle stories; dat is een script van veertig regels om te onderhouden, en het steunt geen play-tests.
  De checks laten zoals ze zijn, met alleen het paneel in Storybook.
