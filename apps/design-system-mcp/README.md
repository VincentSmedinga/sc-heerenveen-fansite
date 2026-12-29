# @fansite/design-system-mcp

De MCP-server van het designsysteem, op <https://ds.heerenveen.org/mcp/>.
Hij geeft de documentatie van de gepubliceerde Storybook aan agents: de gereedschappen `docs-list`, `docs-show` en `docs-show-story` van `@storybook/mcp`.
Hoe hij op de hosting draait en wat de eigenaar daarvoor instelt, staat in [`docs/designsysteem-publiceren.md`](../../docs/designsysteem-publiceren.md).
De keuzes erachter staan in [`docs/beslissingen/hosting-en-data/`](../../docs/beslissingen/hosting-en-data/), onder _De MCP-server van het designsysteem staat op ds.heerenveen.org/mcp_.

`@storybook/mcp` is een bibliotheek, geen server, en nog een voorbeeldversie ("preview") waarvan de API kan veranderen.
De versie staat daarom vast op die van Storybook en gaat pas omhoog als iemand dat bewust doet en de test hieronder nog slaagt.

## Zo werkt het

- `src/main.ts` start een `node:http`-server op `PORT` (de host zet die zelf).
  Hij leest de manifests uit `STORYBOOK_DIR`, of anders uit `../public_html` naast de map waarin `server.mjs` staat.
- `src/server.ts` beantwoordt alleen `POST` op `/mcp`, met een body tot 64 kB, en geeft voor elk verzoek een nieuwe handler van `@storybook/mcp`.
  De server houdt dus geen sessie bij: elk verzoek is los te beantwoorden, ook door een ander proces.
- `src/manifests.ts` leest `.json`-bestanden onder `manifests/` en onder `services/`, waar de manifesten naar verwijzen, bij elk verzoek opnieuw.
  Zo laat de bibliotheek nooit een verzoek naar een ander adres doen, en toont een deploy zich meteen.
- `pnpm --filter @fansite/design-system-mcp build` bundelt alles tot `dist/server.mjs`, één bestand zonder `node_modules`.

## Draaien en testen

```sh
pnpm --filter design-system build-storybook
pnpm --filter @fansite/design-system-mcp build
STORYBOOK_DIR=packages/design-system/storybook-static PORT=3124 node apps/design-system-mcp/dist/server.mjs
claude mcp add --transport http ds-local http://127.0.0.1:3124/mcp
```

- `pnpm --filter @fansite/design-system-mcp test` start de server tegen een kleine kopie van de manifests, met dezelfde vorm als die van Storybook (`src/fixtures/manifests/`), want de manifests van de hele build zijn 200 kB.
  De test toont dat `docs-list` de componenten noemt, dat `docs-show` voor `Heading` de props met hun typen geeft, dat de server weigert wat hij moet weigeren, en dat hij geen verzoek van zichzelf doet.
- `pnpm --filter @fansite/design-system-mcp smoke <map met een gebouwde Storybook>` start `dist/server.mjs` twee keer, in een map die lijkt op die van de host, en vraagt beide wat een agent vraagt.
  Het controleert dat `docs-list` elk component van die build noemt, en dat een tweede proces een client beantwoordt die op het eerste begon.
  CI draait het op de build die het gaat deployen.
- `scripts/check.js <adres> <map met een gebouwde Storybook> [seconden]` is dezelfde controle op een adres.
  De workflow draait het na een deploy tegen `https://ds.heerenveen.org/mcp/`.
  Hij volgt geen doorverwijzing.
  Faalt hij, dan zegt de melding welk antwoord hij kreeg en waar in `docs/designsysteem-publiceren.md` je moet kijken.
  Bij een antwoord zonder `200`, of met een bericht dat geen JSON is, noemt ze de status, `content-type` en `server`.
  Bij een doorverwijzing noemt ze ook het adres.
  Faalt hij, dan toont hij ook wat de runner op zijn laatste `POST` kreeg.
- `scripts/check-storybook.js <adres> <map met een gebouwde Storybook> [seconden]` controleert dat de gepubliceerde Storybook `index.json` en `manifests/components.json` van die build geeft.
  De workflow draait het na beide kopieën tegen `https://ds.heerenveen.org`, met een minuut per bestand.
  Bij een mislukte poging toont het de status en de headers van het antwoord, en als het faalt ook het begin van het laatste antwoord.
- Faalt `check.js` of `check-storybook.js`, dan toont het de tijd in UTC en het IP-adres waarmee de runner over SSH op de host binnenkomt.
  Daarvoor zijn `SSH_HOST`, `SSH_USER` en de sleutel `~/.ssh/designsystem_key` nodig.
  Zonder die twee variabelen, zoals op je eigen computer, zegt het dat het adres onbekend is.
- `scripts/wait-page.js` herkent de wachtpagina van de host tegen bots (zie _De controle vanaf de host_ in [`docs/designsysteem-publiceren.md`](../../docs/designsysteem-publiceren.md)).
  Beide controles zeggen dan dat ze die kregen.
  Is het hun laatste antwoord, dan controleren ze vanaf de host.
  `check.js` doet dat ook als zijn laatste antwoord geen `200` is en `/index.json` de wachtpagina geeft.
- `scripts/from-host.js` vraagt met `curl` over SSH vanaf de host, en herhaalt dat tot de controle slaagt of de tijd om is.
  Slaagt ze, dan krijgt de run een waarschuwing.
- `scripts/log-line.js` bevat de regels om te loggen wat de host stuurde.
  De naam van het account en cookies gaan eruit, en de rest wordt één regel die GitHub Actions niet als opdracht kan lezen.
- `scripts/host-ssh.js` voert een opdracht uit op de host over SSH, en logt het adres van de runner.
- Ook de controle van de bronnenpagina op acceptatie (`apps/site/scripts/check-sources.js`) gebruikt `from-host.js`, `wait-page.js`, `log-line.js` en `host-ssh.js`.
- De dagelijkse Lighthouse-controle (`scripts/lighthouse.js` en `scripts/response-time.js`) gebruikt `wait-page.js` en `log-line.js`.
  Ze controleert niet vanaf de host (zie _Als de host zijn wachtpagina stuurt_ in [`docs/prestaties.md`](../../docs/prestaties.md)).
