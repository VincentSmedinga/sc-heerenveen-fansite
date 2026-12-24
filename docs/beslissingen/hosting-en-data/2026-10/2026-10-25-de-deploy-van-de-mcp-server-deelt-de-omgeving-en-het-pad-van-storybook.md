# De deploy van de MCP-server deelt de omgeving en het pad van Storybook

- **Datum:** 25 oktober 2026
- **Besluit:** dezelfde workflow, `storybook.yml`, deployt de app met dezelfde omgeving (`designsystem`), dezelfde geheimen en dezelfde sleutel.
  Het pad van de app is `DEPLOY_PATH` zonder `/public_html`, plus `/mcp`.
  De stap die kopieert controleert dat pad opnieuw: het moet eindigen op `/domains/ds.heerenveen.org/mcp`, zonder `..`, anders stopt de run.
  Het filter voor een push naar `main` krijgt `apps/design-system-mcp/**`.
  Na de kopie raakt de workflow `tmp/restart.txt` aan en voert `check.js` uit: `initialize`, de lijst met gereedschappen en `docs-list` op `https://ds.heerenveen.org/mcp`, tot anderhalve minuut lang.
  De run wordt rood als de server niet antwoordt, andere gereedschappen geeft dan de drie, of een component van de build mist.
- **Waarom:** de controle van `DEPLOY_PATH` blijft zo de enige poort naar de host, en er is geen tweede geheim dat verkeerd kan staan.
  De twee kopieën raken elkaars bestanden niet.
  Storybook gaat naar `public_html` en slaat `/mcp/` over; de app gaat naast `public_html`, en slaat `tmp/`, `stderr.log`, `.htaccess` en `node_modules` over, die van de host zijn.
  Dat de build de server al start tegen de Storybook die hij net maakte, voordat iets gekopieerd wordt, houdt een kapotte app van de host.
  De controle erna vergelijkt met de build van deze run, dus ze bewijst dat de nieuwe versie live staat.
- **Let op:** de eerste deploy wordt rood als de eigenaar de app in _Setup Node.js App_ nog niet maakte.
  `docs/designsysteem-publiceren.md` zet die stap daarom voor het samenvoegen.
- **Alternatieven:** een eigen workflow voor de app (twee workflows die elkaars bestanden kunnen raken, en twee omgevingen met dezelfde geheimen); een eigen geheim voor het pad van de app (een tweede pad om te controleren); de controle overslaan als de app er nog niet is (de run blijft dan groen terwijl er niets werkt).
- **Later:** zie _De MCP-server heeft het adres met een slash_ (29 november 2026): `check.js` vraagt `https://ds.heerenveen.org/mcp/`, volgt geen doorverwijzing en maakt de run dan rood.
- **Later:** zie _Eerst allebei kopiëren, dan controleren_ (29 november 2026): na de kopie van de app controleert de workflow eerst Storybook en dan pas de app.
