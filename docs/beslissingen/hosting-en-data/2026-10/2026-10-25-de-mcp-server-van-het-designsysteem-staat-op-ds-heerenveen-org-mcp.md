# De MCP-server van het designsysteem staat op ds.heerenveen.org/mcp

- **Datum:** 25 oktober 2026
- **Besluit:** de losse MCP-server `@storybook/mcp` staat openbaar en alleen-lezen op ds.heerenveen.org/mcp, naast de lokale server voor agents in deze repository.
  Hij geeft `docs-list`, `docs-show` en `docs-show-story` uit de gepubliceerde Storybook, en niets om te ontwikkelen of te testen.
  Een agent in een andere repository voegt hem toe met `claude mcp add --transport http ds https://ds.heerenveen.org/mcp`.
- **Waarom:** agents buiten deze repository en sessies zonder draaiende Storybook kunnen zo dezelfde documentatie raadplegen.
  Storybook zelf is al openbaar en de server geeft daar alleen de documentatie uit, dus er valt niets te beschermen en er is geen login nodig.
- **Let op:** Storybook noemt de manifests en deze server nog een voorbeeldversie ("preview"), en de API kan veranderen.
  De versie staat daarom vast op 10.6.3, die van Storybook zelf, en gaat pas omhoog als iemand dat bewust doet en de test van `apps/design-system-mcp` nog slaagt.
  De licentie is MIT, net als die van wat het pakket meebrengt (`tmcp`, `valibot`), en het pakket heeft geen installatiescript.
  Dat het pakket geen telemetrie stuurt en geen verzoeken naar derden doet, is gecontroleerd in de broncode: de enige `fetch` zit in de standaardbron voor manifests, en die gebruiken we niet (zie _De server leest de manifests van schijf_).
  Het veld `telemetry` in de antwoorden van de gereedschappen is gegevens die de aanroeper krijgt; het pakket stuurt ze nergens heen.
- **Alternatieven:** een token (meer code en een geheim om uit te delen); de MCP-server van Chromatic (een derde partij, met kosten); niets publiceren en agents buiten de repository laten werken zonder.
- **Later:** zie _De MCP-server heeft het adres met een slash_ (29 november 2026): het adres is `https://ds.heerenveen.org/mcp/`, ook in de opdracht om de server toe te voegen.
  De rest van dit besluit blijft.
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026): weigert de beveiliging van de host de runner, dan vraagt `check.js` vanaf de host.
  Slaagt dat, dan is de run groen met een waarschuwing.
- **Later:** op 7 december 2026 ging `@storybook/mcp` met Storybook naar 11.0.2.
  De broncode is opnieuw nagekeken: de enige `fetch` zit nog in de standaardbron voor manifests, en `telemetry` is nog alleen gegevens in de antwoorden.
  De licentie blijft MIT, en het pakket heeft geen installatiescript.
- **Later:** zie _Agents lezen het designsysteem met storybook tools, niet met de MCP-server_ in `werkwijze/` (7 december 2026): agents in deze repository lezen de documentatie met `storybook tools`, niet met een lokale server.
  Deze openbare server blijft, voor agents in andere repositories.
