# Agents lezen het designsysteem met storybook tools, niet met de MCP-server

- **Datum:** 7 december 2026
- **Besluit:** agents lezen de documentatie van het designsysteem met de opdracht `storybook tools` van Storybook 11, in `packages/design-system`: `docs list`, `docs show` en `docs show-story`.
  - `AGENTS.md` (onder _Reading the design system_) en de skill `write-story` zeggen dat.
  - De stap `get-storybook-story-instructions` vervalt: hij heeft geen opdracht in de terminal, en onze afspraken in `packages/design-system/README.md` winnen toch.
  - `.mcp.json` en de MCP-server in de dev-server blijven, voor wie Storybook laat draaien; agents hangen er niet van af.
  - De openbare server op `https://ds.heerenveen.org/mcp/` blijft, voor agents in andere repositories.
  - We nemen niet over: de skills van Storybook zelf, `storybook tools test run` en het gereedschap `test-run`, de pagina voor UI-review en Chromatic.
- **Waarom:** de MCP-server op poort 6006 ging op drie manieren mis.
  Draaide Storybook niet toen een sessie begon, dan bleef de server mislukt tot de projecteigenaar opnieuw verbond.
  Poort 6006 toont de Storybook van één map, vaak niet de worktree van de agent.
  En `pnpm review` stopt die Storybook.
  De opdracht leest de map waarin je hem geeft, ook wat je nog niet hebt gecommit.
  Hij heeft geen server of poort nodig en antwoordt in ongeveer een seconde.
  Hij doet geen verzoek naar een ander domein.
  Op 7 december 2026 logden we elke verbinding, DNS-vraag en `fetch` van `docs list`, `docs show` en `docs show-story`: er was er geen.
  De telemetrie die de opdracht aanroept, staat uit met `core.disableTelemetry` in `.storybook/main.ts`.
- **Alternatieven:** de MCP-server houden en Storybook bij elke sessie laten starten; dat lost de poort en het opnieuw verbinden niet op.
  Een MCP-server per worktree; dan verschilt `.mcp.json` per map, maar dat bestand staat in de repository.
  De skills van Storybook installeren; die kennen onze afspraken niet, en we hebben `write-story`.
