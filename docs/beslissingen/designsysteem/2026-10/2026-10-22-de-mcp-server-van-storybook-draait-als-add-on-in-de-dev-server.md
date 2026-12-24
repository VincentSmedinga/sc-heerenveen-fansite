# De MCP-server van Storybook draait als add-on in de dev-server

- **Datum:** 22 oktober 2026
- **Besluit:** agents vragen het designsysteem op bij `@storybook/addon-mcp`, in de dev-server van Storybook, op `http://localhost:6006/mcp`.
  De hulpmiddelen voor documentatie en voor ontwikkelen staan aan, die voor tests uit.
  Een `.mcp.json` in de hoofdmap maakt de server bekend bij elke sessie van Claude Code.
  Storybook staat daarmee op 10.6.3, met al zijn packages.
- **Waarom:** de add-on draait in de server die we al hebben, en geeft naast de documentatie ook instructies voor stories.
  De losse `@storybook/mcp` is een bibliotheek: we zouden er een eigen server omheen moeten schrijven en draaien, en hij geeft alleen de documentatie.
  De hulpmiddelen voor tests vragen `@storybook/addon-vitest`, die we niet gebruiken (zie _Componenten testen we met Vitest en Testing Library_).
- **Let op:** de add-on stuurt zelf geen telemetrie, maar roept die van Storybook aan.
  Die staat uit met `core.disableTelemetry`.
  Zet je dat aan, dan gaan er gebeurtenissen van de add-on naar storybook.js.org, met de naam van de client die de server gebruikt.
- **Alternatieven:** de losse server `@storybook/mcp`, die de gegevens uit een gebouwde Storybook leest.
  Of geen MCP-server; dan zoeken agents alles zelf in de code, zoals nu.
- **Later:** de losse server en het publiceren bleven buiten dit besluit.
  Ze staan er nu wel, naast deze lokale server: zie _De MCP-server van het designsysteem staat op ds.heerenveen.org/mcp_.
- **Later:** zie _Axe draait op elke story, in licht en donker_.
  `@storybook/addon-vitest` komt er dan toch, voor de controle met axe op de stories.
- **Later:** sinds Storybook 11 (7 december 2026) kan de add-on geen hulpmiddelen meer uitzetten.
  Het hulpmiddel voor tests, `test-run`, staat aan omdat de Vitest-addon er is.
  Agents gebruiken het niet, zegt `AGENTS.md`: het draait de stories buiten het slot van de zware controles.
- **Later:** zie _Agents lezen het designsysteem met storybook tools, niet met de MCP-server_ in `werkwijze/` (7 december 2026): agents lezen het designsysteem met `storybook tools`, zonder draaiende Storybook.
  De add-on en `.mcp.json` blijven, voor wie Storybook laat draaien.
