# Een pagina in Storybook is kort, met het voorbeeld en een story per variant

- **Datum:** 23 oktober 2026
- **Besluit:** de pagina van een component in Storybook heeft een titel, een korte tekst, het voorbeeld met controls en de stories die nodig zijn.
  - **Tekst per component:** één alinea over waarom het component er is en wanneer je het kiest.
    Geen regels over marges, maten of afstanden: die staan in de code en in dit log.
    Een regel voor het gebruik die een bezoeker of schrijver nodig heeft, mag er staan als één zin.
  - **Stories:** per component het voorbeeld met controls, en een story per variant die er anders uitziet, niet per prop.
    Licht en donker komt van de themaknop, niet van een tweede story per component.
    Alleen een component dat zelf van thema verandert, zoals op een donker vlak, krijgt een eigen donkere story.
  - **Hover, focus en bezocht en de breedtes:** die zitten niet in de stories van elk component.
    De reviewer controleert ze op de pagina's (de checklist in `docs/toegankelijkheid.md`).
    De stories voor links en formulieren tonen ze één keer.
    Voor een smal en een breed scherm gebruiken we de werkbalk van Storybook, geen aparte stories.
  - **Controls:** een component krijgt controls zodra meer dan één prop de uitkomst verandert.
    De typen met `(typeof lijst)[number]` veranderen we niet.
    De weergave lossen we op in `ControlsDocsPage`, zodat de MCP-server de typen blijft lezen uit de code.
  - **Pagina:** `ControlsDocsPage` is de standaard voor een component (titel, beschrijving, voorbeeld, controls).
    De gedeelde `DocsPage` blijft voor hoofdstukken zonder voorbeeld, zoals Huisstijl en Redactie.
  - **Wat axe niet ziet:** de reviewer kijkt naar de pagina's van de site in licht en donker, volgens de checklist, en niet naar elke story.
    De eis "nagekeken in licht en donker" in `CONTRIBUTING.md` wordt "elk visueel component heeft een story, en de reviewer kijkt naar de pagina's".
    Dit blijft gelden voor wat axe niet ziet, ook na _Axe draait op elke story, in licht en donker_.
  - **Tokens:** de tabellen met kleuren en contrast blijven staan, want de contrasttabel is het bewijs voor `docs/toegankelijkheid.md`.
    De waarden in rem en pixels gaan uit de tekst, niet uit de tabellen die ze berekenen.
- **Waarom:** een korte pagina wordt gelezen en blijft waar.
  Wat de code of de beslissingen al zeggen, hoeft niet nog eens te staan en loopt anders uit de pas.
  De themaknop en de pagina's van de site dekken licht en donker beter dan een story per component.
- **Alternatieven:** uitgebreide pagina's met alle regels per component; dat geeft veel onderhoud en dubbel werk.
  Een story in licht en een in donker per component; dat waren 26 bestanden aan stories om bij te houden.
  Alles uit Storybook halen en alleen de code laten spreken; de MCP-server en nieuwe vrijwilligers verliezen dan hun handboek.
