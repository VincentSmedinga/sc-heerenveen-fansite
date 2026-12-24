# De MCP-server is een eigen kleine app zonder sessies

- **Datum:** 25 oktober 2026
- **Besluit:** de server is `apps/design-system-mcp`, een Node.js-app met alleen het pad `/mcp`, die `esbuild` tot één bestand bundelt (`server.mjs`, zonder `node_modules`).
  Hij beantwoordt alleen `POST`, met een body van hoogstens 64 kB.
  Elk ander adres geeft `404 Not found`, elke andere methode `405`, en de server houdt geen sessie bij.
  Hij draait op de hosting als app in _Setup Node.js App_, in `domains/ds.heerenveen.org/mcp` met het pad `mcp` als adres.
  Dat de host een pad als adres toelaat, is niet uitgeprobeerd.
- **Waarom:** `@storybook/mcp` is een bibliotheek, dus we moeten er zelf een server omheen zetten.
  Een eigen app laat de statische bestanden van Storybook zoals ze zijn.
  De bibliotheek bewaart sessies in het geheugen van één proces en opent voor elke `GET` een stream.
  Een host die meer dan één proces kan starten, of er een herstart, breekt dan een client die een sessie vasthoudt.
  Een openbare server moet dat geheugen ook begrenzen: elke `initialize` laat iets achter, en elke `GET` houdt een verbinding open.
  Elk verzoek krijgt daarom een nieuwe handler, die weg is als het verzoek klaar is, en `GET` en `DELETE` worden geweigerd.
  De server geeft geen sessie-id en leest de sessie van een client niet.
  Het protocol staat dat toe.
  Een handler maken kost enkele milliseconden.
  De gereedschappen hebben geen stream of melding nodig.
  De test laat zien dat een tweede proces een client beantwoordt die op het eerste begon, met `initialize` op de een en `docs-list` op de ander.
- **Let op:** het logboek bevat alleen de start van de app en de naam van een fout, zonder adressen van bezoekers en zonder inhoud van verzoeken.
  De server zet geen cookies en geen CORS-headers: hij is voor agents, niet voor een pagina in een browser.
  Een limiet op het aantal verzoeken of een token valt buiten dit issue; komt er misbruik, dan volgt een nieuw issue.
- **Alternatieven:** de bibliotheek ongewijzigd gebruiken, met sessies in het geheugen (simpeler, maar breekt bij een tweede proces en laat geheugen volgroeien); de server op een eigen subdomein, als de host geen pad als adres toelaat; de app het hele subdomein laten beantwoorden en de statische bestanden zelf laten geven (een app die niets wijzigt aan Storybook is veiliger).
- **Later:** zie _De MCP-server heeft het adres met een slash_ (29 november 2026): de app antwoordt op `/mcp`, `/mcp/` en `/`, en het openbare adres is dat met de slash.
