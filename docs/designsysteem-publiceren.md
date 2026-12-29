# Storybook publiceren

Storybook, het designsysteem met zijn documentatie, staat op <https://ds.heerenveen.org>.
Het is een eigen website op de gedeelde hosting van mijn.host, naast het forum en de acceptatieomgeving.
Op hetzelfde adres staat de MCP-server van het designsysteem, op <https://ds.heerenveen.org/mcp/>: openbaar en alleen-lezen, voor agents in andere repositories.
Dit bestand zegt hoe dat werkt, wat de eigenaar eenmalig zelf instelt, en hoe je controleert dat het klopt.
De keuzes erachter staan in [`beslissingen/hosting-en-data/`](beslissingen/hosting-en-data/), onder _Storybook staat op ds.heerenveen.org_ en _De MCP-server van het designsysteem staat op ds.heerenveen.org/mcp_.

## Zo werkt het

De workflow [`storybook.yml`](../.github/workflows/storybook.yml) heeft twee taken:

1. **Build Storybook** draait bij elke pull request en bij elke run op `main`.
   Hij bouwt Storybook (`pnpm --filter design-system build-storybook`), controleert dat er geen `--lightningcss` in de CSS staat en dat `index.html` en `iframe.html` `noindex` hebben, en bewaart de build als artifact `storybook`.
   Daarna bouwt hij de MCP-server tot één bestand, `server.mjs`, en bewaart dat als artifact `design-system-mcp`.
   Voor het bewaren start hij de server twee keer, naast de Storybook die hij net maakte, en vraagt beide wat een agent vraagt (zie _De MCP-server_).
   Bij een pull request kun je de artifacts downloaden om de build te bekijken.
2. **Deploy to ds.heerenveen.org** draait alleen op `main`.
   Hij haalt de artifacts van de taak ervoor op en kopieert ze met rsync over SSH, op poort 26: Storybook naar de map van het subdomein, de MCP-server naar een eigen map ernaast.
   Na de kopie van de MCP-server raakt hij diens `tmp/restart.txt` aan.
   De twee kopieën en deze herstart proberen het elk tot 15 minuten lang opnieuw (zie _Opnieuw proberen bij een haperende verbinding_).
   Zijn de 15 minuten om, dan stopt de run daar.
   Pas als beide kopieën gelukt zijn, volgen de twee controles.
   Faalt de ene, dan draait de andere toch, en de run is rood als een van beide faalt.
   - _Check ds.heerenveen.org_: het script `check-storybook.js` vraagt `https://ds.heerenveen.org/index.json` en `https://ds.heerenveen.org/manifests/components.json` op, elk tot een minuut lang.
     De controle is rood als een van beide niet met 200 antwoordt, of niet hetzelfde is als het bestand in de build.
     Faalt het eerste bestand, dan vraagt ze het tweede niet meer.
   - _Check ds.heerenveen.org/mcp_: het script `check.js` vraagt `https://ds.heerenveen.org/mcp/` om `initialize`, de lijst met gereedschappen en `docs-list`, tot anderhalve minuut lang.
     De controle is rood als de server niet antwoordt, andere gereedschappen geeft dan de drie voor de documentatie, of een component van de build uit het overzicht mist.

   Geen van beide volgt een doorverwijzing.
   Slaagt een controle niet vanaf de runner, dan toont ze de tijd in UTC en het IP-adres waarmee de runner over SSH op de host binnenkomt.
   Daarvoor stuurt ze na de fout één opdracht over SSH, die niets op de host verandert.
   Lukt dat niet, dan staat de reden in het log.
   Krijgt de runner de wachtpagina van de host tegen bots, dan controleert ze vanaf de host (zie _De controle vanaf de host_).
   Is de controle van `/mcp` rood, dan laat een laatste stap, _Show what is on the host_, zien wat er op de host staat (zie _Als het niet werkt_).
   Slaagt die controle, dan slaat de workflow die stap over.

### Opnieuw proberen bij een haperende verbinding

De runner van GitHub bereikt de host soms niet.
Daarom proberen de kopie van Storybook, de kopie van de MCP-server en de herstart daarvan het elk om de 30 seconden opnieuw, tot 15 minuten na de eerste poging.
Een poging om te verbinden stopt na 30 seconden (`ConnectTimeout=30`).
Ook een andere fout van `rsync` of `ssh` leidt tot een nieuwe poging, want deze opdrachten mogen zonder schade twee keer draaien.

Het log zegt na elke mislukte poging welke het was en hoeveel seconden er nog zijn, bijvoorbeeld "Attempt 1 failed with exit code 255. Trying again in 30 seconds; 870 seconds left", en de run toont dat als waarschuwing.
Zijn de 15 minuten om, dan is de stap rood en draaien de stappen erna niet.
Start de run dan met de hand opnieuw met _Re-run failed jobs_.

De pogingen staan in `scripts/retry.sh`, dat ook de deploys van acceptatie en productie gebruiken.
De taak _Deploy to ds.heerenveen.org_ stopt na 60 minuten (`timeout-minutes`).
De taak haalt dat bestand samen met de controles op, vóór de eerste kopie.

Een push naar `main` start de workflow alleen als hij iets wijzigt waar Storybook of de MCP-server uit bestaat, of aan een script waarmee ze op de host komen: iets in `packages/design-system/` of `apps/design-system-mcp/`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.github/workflows/storybook.yml` of `scripts/retry.sh`.
Een samenvoeging die alleen `apps/site` of `docs/` raakt, zet niets neer.
Een wijziging aan alleen de MCP-server zet ook Storybook opnieuw neer; die kopie verandert niets, want rsync neemt over wat gelijk is.
Met de hand starten kan altijd: _Actions → Storybook → Run workflow_, op `main`.

Op de server bouwen we niets.
Storybook bestaat uit statische bestanden, en de MCP-server is één JavaScript-bestand zonder `node_modules`.
Er is geen database.

De twee kopieën raken elkaars bestanden niet:

- Storybook gaat naar `domains/ds.heerenveen.org/public_html` (`DEPLOY_PATH`).
  De MCP-server gaat naar `domains/ds.heerenveen.org/mcp`, ernaast en dus niet in de document root.
  `--delete` van de kopie van Storybook kan de app dus niet leegmaken.
  Voor het geval de host in de document root een map `mcp` maakt voor de app, slaat die kopie `/mcp/` over.
- De kopie van de MCP-server laat `tmp/` (het herstartbestand van de host), `stderr.log` (zijn logboek), `.htaccess` en `node_modules` staan.
- Er is geen tweede geheim voor het pad van de app.
  De workflow maakt het uit `DEPLOY_PATH`, dat al moet eindigen op `/domains/ds.heerenveen.org/public_html`, en controleert het resultaat nog eens: het moet eindigen op `/domains/ds.heerenveen.org/mcp`.
  Elk ander pad stopt de run zonder te kopiëren.

Ontbreekt een van de geheimen hieronder, dan bouwt de workflow wel en meldt hij dat het kopiëren is overgeslagen.
`main` wordt er niet rood van.
Is `DEPLOY_PATH` niet de document root van het subdomein, dan stopt de run met een fout (rood) en kopieert hij niets.
Dat is bedoeld: rsync maakt met `--delete` de doelmap leeg, dus een verkeerd pad mag nooit tot een kopie leiden.

De kopie laat `.well-known/` (voor het vernieuwen van het certificaat), `.htaccess` en `cgi-bin/` van de host staan.
Storybook doet geen verzoeken naar derden en stuurt geen telemetrie (zie `.storybook/main.ts`).
Alles wat de pagina's laden, staat in de build zelf.

### De controle vanaf de host

mijn.host stuurt een runner van GitHub soms de wachtpagina "One moment, please..." in plaats van onze site.
Dat is een controle van Imunify360 WebShield tegen bots, en mijn.host kan haar niet uitzetten.
Beide controles vragen eerst vanaf de runner, met dezelfde eisen en even lang als hierboven.
Slaagt dat, dan gaat er geen aanvraag via de host.

- **Wanneer vanaf de host:** pas als de tijd om is en het laatste antwoord de wachtpagina is: HTML met de titel "One moment, please...".
  Bij `/mcp` ook als het laatste antwoord geen `200` is en een `GET` op `https://ds.heerenveen.org/index.json` vanaf dezelfde runner de wachtpagina geeft.
  Krijgt een latere poging geen antwoord, dan blijft het antwoord daarvoor het laatste.
  Elk ander fout antwoord, en geen enkel antwoord, maakt de run rood.
- **Hoe:** de controle vraagt met `curl` over SSH hetzelfde `https`-adres, met dezelfde eisen en voor `/mcp` dezelfde aanroepen.
  Ze controleert het certificaat, volgt geen doorverwijzing en heeft opnieuw dezelfde tijd.
  De eerste aanvraag die de app bereikt, moet haar namelijk nog starten.
  De code staat in `apps/design-system-mcp/scripts/from-host.js`.
- **Niet langs de beveiliging:** de controles sturen geen User-Agent van een browser en voeren het script van de pagina niet uit.
  Ze starten ook niet vanzelf opnieuw om een andere runner te krijgen.
- **Slaagt dat:** de stap slaagt, en de run toont de waarschuwing "Checked from the host only".
  Ze zegt dat de runner de wachtpagina kreeg en dat niemand dat adres van buiten heeft gecontroleerd.
  Het log toont wat de runner kreeg (status, `content-type`, `server`), de tijd in UTC en het IP-adres van de runner.
  Bij `/mcp` is dat het antwoord op zijn `POST`.
- **Mislukt dat, of lukt SSH niet:** de stap is rood, en het log zegt waarom.

Wat je na een waarschuwing zelf nakijkt, op je eigen computer:

- Bij _Check ds.heerenveen.org_: de opdrachten met `index.json` en `manifests/components.json` onder _Controleren_.
- Bij _Check ds.heerenveen.org/mcp_: de `initialize` onder _Controleren_.

Zo weet je dat de adressen ook van buiten bereikbaar zijn, bijvoorbeeld via de DNS en de firewall.

## De MCP-server

`apps/design-system-mcp` is een kleine Node.js-app rond `@storybook/mcp`, de losse MCP-server van Storybook (een bibliotheek, geen server).
Hij geeft de documentatie van de gepubliceerde Storybook aan agents: `docs-list` (het overzicht van componenten en pagina's), `docs-show` (een component met zijn props, typen en stories) en `docs-show-story`.
Een agent in een andere map voegt hem toe met:

```sh
claude mcp add --transport http ds https://ds.heerenveen.org/mcp/
```

De slash aan het eind hoort bij het adres: zonder slash stuurt de host een verzoek vaak door, en dan krijg je `405` (zie _Als het niet werkt_).
Voegde je de server eerder toe zonder slash, voeg hem dan opnieuw toe, in dezelfde map als toen:

```sh
claude mcp remove ds
claude mcp add --transport http ds https://ds.heerenveen.org/mcp/
```

Agents in deze repository lezen de documentatie met `storybook tools`, zonder server (zie _Reading the design system_ in `AGENTS.md`); dat toont hun eigen worktree.

**Een beperking voor agents in datacenters:** AI-agents die in een datacenter draaien, kunnen door de beveiliging van mijn.host geweigerd worden, op <https://ds.heerenveen.org> en op de MCP-server.
Ze krijgen dan de wachtpagina "One moment, please..." of een andere weigering.
mijn.host kan op gedeelde hosting niemand toelaten.
Voor de website hebben we dit bij runners van GitHub gezien; voor `/mcp` hebben we het nog niet gemeten.
Faalt de controle van `/mcp` vanaf de runner, dan toont het log wat de runner op zijn `POST` kreeg.
Agents in deze repository houden hun lokale Storybook.

- **Openbaar en alleen-lezen:** geen login, geen cookies, geen telemetrie en geen verzoeken naar derden.
  De app leest alleen bestanden onder `manifests/` en `services/` van de document root, en alleen `.json`.
  Het logboek (`stderr.log`) bevat de start van de app en wat misging, zonder adressen van bezoekers en zonder inhoud van verzoeken.
- **Alleen `/mcp`:** de app antwoordt op `/mcp/`, `/mcp` en `/`, omdat de host het pad `mcp` kan weghalen.
  Elk ander adres geeft `404 Not found`, voor elk adres dezelfde tekst.
  Alleen `POST` wordt beantwoord; `GET`, `DELETE` en de rest krijgen `405`.
  Een verzoek van meer dan 64 kB krijgt `413`.
- **Elk verzoek staat los:** de server houdt geen sessie bij en geeft geen sessie-id.
  Een client die op het ene proces begint en op het andere verdergaat, merkt daar niets van.
  De bibliotheek bewaart sessies in het geheugen van één proces en opent voor elke `GET` een stream; dat past niet bij een host die meer dan één proces kan starten.
  De app maakt daarom voor elk verzoek een nieuwe handler en weigert `GET` en `DELETE`.
- **De manifests komen van schijf:** de app leest `manifests/components.json` en `manifests/docs.json` uit de document root, bij elk verzoek opnieuw.
  Een nieuwe deploy is dus zichtbaar zodra rsync de bestanden vervangen heeft.
  De map vindt de app zelf: `../public_html`, vanaf de map waarin `server.mjs` staat.
  Daarom moet de map van de app `domains/ds.heerenveen.org/mcp` zijn, naast `public_html`.
  Staat de document root ergens anders, zet dan de omgevingsvariabele `STORYBOOK_DIR` op die map.
  Niet via `https://ds.heerenveen.org/manifests/…` lezen, want de bibliotheek haalt dan de bestanden op van het adres uit het verzoek zelf.

## Eenmalig instellen

De eigenaar doet dit zelf, in DirectAdmin en in GitHub.
Een agent heeft daar geen toegang.

1. **Subdomein.**
   Maak in DirectAdmin onder het domein `heerenveen.org` het subdomein `ds` aan, dus `ds.heerenveen.org`.
   Kies bij _Document Root_ de map `/domains/ds.heerenveen.org/public_html`, zoals bij acceptatie, en niet een map in de `public_html` van het forum.
   Het pad van deze map is straks `DEPLOY_PATH`, en de workflow weigert elk ander pad.
   Vraag daarna een certificaat aan (Let's Encrypt), zonder wildcard (zie stap 1 in [`acceptatieomgeving.md`](acceptatieomgeving.md) voor waarom).
   Zonder certificaat geeft `https://ds.heerenveen.org` een certificaatfout.
2. **SSH-sleutel voor de deploys.**
   Maak een sleutel die alleen hiervoor dient, zonder wachtwoord (de workflow kan er geen invullen).
   Gebruik niet de sleutel van acceptatie: zo trek je ze los van elkaar in.

   ```sh
   ssh-keygen -t ed25519 -N '' -C 'fansite designsystem deploy' -f ~/.ssh/fansite-designsystem
   ```

   Zet de publieke sleutel (`fansite-designsystem.pub`) in DirectAdmin bij de SSH-sleutels van het account.
   Controleer dat inloggen werkt: `ssh -p 26 -i ~/.ssh/fansite-designsystem <gebruiker>@<host>`.
   Op de gedeelde hosting heeft elke sleutel de rechten van het hele account.
   Beperken tot één map kan met `rrsync` en een regel `command="rrsync <map>",restrict` voor de sleutel in `~/.ssh/authorized_keys`, als `rrsync` op de host staat (`ls /usr/bin/rrsync`).
   De workflow past daar nu niet bij: rrsync leest het pad van rsync vanaf die map, en de controle van `DEPLOY_PATH` in `storybook.yml` weigert zo'n pad.
   Voor die beperking moet dus ook de workflow veranderen.
   Dat is niet uitgeprobeerd, dus laat het weg tenzij je het wilt uitzoeken.

3. **Hostsleutel.**
   De workflow vertrouwt alleen de host die je hier vastlegt.
   Haal de sleutel op met `ssh-keyscan -p 26 <host>` en vergelijk de vingerafdruk met die van mijn.host.
   Het is dezelfde host als bij acceptatie, dus de uitvoer is dezelfde.
4. **GitHub.**
   Maak onder _Settings → Environments_ de omgeving `designsystem` aan en beperk _Deployment branches_ tot `main`.
   Voeg deze geheimen toe aan die omgeving:

   | Geheim            | Wat erin staat                                                                                                                              |
   | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
   | `SSH_PRIVATE_KEY` | De hele inhoud van `~/.ssh/fansite-designsystem`                                                                                            |
   | `SSH_KNOWN_HOSTS` | De uitvoer van `ssh-keyscan -p 26 <host>`                                                                                                   |
   | `SSH_HOST`        | De hostnaam van de SSH-server                                                                                                               |
   | `SSH_USER`        | De gebruikersnaam voor SSH, dezelfde als die van DirectAdmin                                                                                |
   | `DEPLOY_PATH`     | Het volledige pad van de document root van `ds`, zonder slash aan het eind, zoals `/home/<gebruiker>/domains/ds.heerenveen.org/public_html` |

5. **Eerste deploy.**
   Start de workflow met _Actions → Storybook → Run workflow_ op `main`, of voeg een wijziging in `packages/design-system/` samen met `main`.
   De deploy vervangt de plaatsvervangende pagina `index.html` van mijn.host.
6. **GitHub Pages uitzetten.**
   Doe dit pas als de eerste deploy slaagt en <https://ds.heerenveen.org> Storybook toont.
   Kies onder _Settings → Pages_ bij _Source_ voor _None_ (of haal de site daar weg), zodat de oude Storybook op GitHub Pages verdwijnt.
   De omgeving `github-pages` onder _Settings → Environments_ kun je daarna verwijderen.

7. **Node.js-app voor de MCP-server.**
   Doe dit **voordat** je de pull request met de MCP-server samenvoegt: de eerste deploy controleert `https://ds.heerenveen.org/mcp/` en wordt rood als de app er niet is.
   Maak in DirectAdmin onder _Setup Node.js App_ een app:
   - Node.js-versie: 24.
   - Modus: Production.
   - Map van de app (_Application root_): `domains/ds.heerenveen.org/mcp`.
     Dat is naast `public_html`, niet erin, en de workflow kopieert er naartoe.
   - Adres van de app (_Application URL_): het domein `ds.heerenveen.org` met het pad `mcp`.
     Dit is niet uitgeprobeerd: of _Setup Node.js App_ een pad toelaat, weten we pas als de eigenaar het probeert.
     Laat het formulier het pad niet toe, zet dan niets anders neer, maar meld het in het issue (#213).
     De alternatieven zijn een eigen subdomein voor de app, zoals `mcp.heerenveen.org`, of een app die het hele subdomein beantwoordt en de statische bestanden zelf teruggeeft.
     Beide veranderen het adres of de opzet, dus daar beslist de eigenaar over.
   - Startbestand (_Application startup file_): `server.mjs`.
   - Omgevingsvariabelen: geen.
   - Kies **niet** _Run NPM Install_: er is geen `package.json`, en `server.mjs` heeft geen `node_modules` nodig.
     Staat er in de map een `node_modules` die een symbolische link is, laat die staan: de kopie slaat hem over.

   Maakt de host de map van de app niet zelf aan en klaagt het formulier daarover, maak dan de lege map `domains/ds.heerenveen.org/mcp` aan met de bestandsbeheerder van DirectAdmin.
   Er hoeft niets in te staan: de eerste deploy zet `server.mjs` erin.

   Maak daarna, in dezelfde bestandsbeheerder en voordat je de app aanzet, twee dingen aan:
   1. De lege map `domains/ds.heerenveen.org/public_html/mcp`.
      _Setup Node.js App_ schrijft de regels voor het pad in de map van het adres van de app.
      Bestaat die map niet, dan geeft _Stop_ of _Restart_ een `FileNotFoundError`.
   2. Daarin het lege bestand `.htaccess`.
      Het paneel past dat bestand aan en maakt het zelf niet aan.

   Zet de app daarna aan.
   Het paneel zet zijn blok met regels (`PassengerBaseURI` en meer) in `public_html/mcp/.htaccess`, en niet in `public_html/.htaccess`.
   De kopie van Storybook laat `public_html/mcp/` staan (`--exclude=/mcp/` in `storybook.yml`), dus dat bestand blijft bij elke deploy bestaan.

   Twee dingen zijn normaal:
   - _Save_ blijft grijs.
     De knop wordt pas actief als je een veld wijzigt.
     _Stop_, _Start_ en _Restart_ werken ook zonder.
   - De webserver stuurt een verzoek op `/mcp`, zonder slash, vaak met `301` door naar `/mcp/`, waarschijnlijk omdat de map `public_html/mcp` bestaat.
     Dat gebeurt ook met een `POST`.
     Het adres van de server is daarom `https://ds.heerenveen.org/mcp/`, met slash.

   Verplaats de _Application root_ niet naar `public_html`.
   Die blijft `domains/ds.heerenveen.org/mcp`, naast `public_html`.
   Staat hij in `public_html`, dan zegt het paneel "Unable to find app-root folder".

8. **Eerste deploy van de MCP-server.**
   Voeg de pull request samen, of start _Actions → Storybook → Run workflow_ op `main`.
   De stap _Check ds.heerenveen.org/mcp_ moet slagen (zie _Controleren_).

## Controleren

- <https://ds.heerenveen.org> toont Storybook, met in de zijbalk de hoofdstukken van het designsysteem.
- <https://ds.heerenveen.org/?path=/docs/redactie--documentatie> opent het hoofdstuk Redactie.
  Zo wijzen de links in `CONTRIBUTING.md` en in het sjabloon van de pull request.
- `curl -s https://ds.heerenveen.org/index.json | head -c 200` toont JSON die begint met `{"v":5,"entries":`.
- `curl -s https://ds.heerenveen.org/manifests/components.json | head -c 200` toont JSON met `"components"`.
- `curl -s https://ds.heerenveen.org/ | grep -io '<meta name="robots"[^>]*>'` en hetzelfde voor `https://ds.heerenveen.org/iframe.html` tonen elk één keer `<meta name="robots" content="noindex">`.
  Zo blijft Storybook uit de zoekresultaten.
  Er is bewust geen `robots.txt`: een `Disallow` houdt ook agents en leesgereedschap tegen die zich eraan houden, en die moeten de documentatie kunnen lezen.
- `curl -sI https://ds.heerenveen.org/apple-touch-icon.png https://ds.heerenveen.org/favicon.ico https://ds.heerenveen.org/icon.svg` antwoordt drie keer met 200.
  Het zijn de iconen van Storybook, in het roze van Storybook, en `index.html` en `iframe.html` verwijzen ernaar.
  Safari toont het roze vlak met het schild in de favorieten.
- In de run van de workflow staat bij _Check ds.heerenveen.org_ twee keer "is the file of this build".
  Kreeg de runner de wachtpagina, dan staat er per bestand "From the host, … passes." met een waarschuwing.
- Een samenvoeging die alleen `apps/site` of `docs/` wijzigt, start de workflow niet: onder _Actions → Storybook_ staat er geen nieuwe run.
- Controleer in de ontwikkelaarstools van je browser, onder Network, dat de pagina's alleen verzoeken doen naar `ds.heerenveen.org`.
- In de run van de workflow slaagt de stap _Check ds.heerenveen.org/mcp_ en zegt "docs-list names all … components of the build".
- De server antwoordt op een `initialize`:

  ```sh
  curl -s -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
    -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"1"}}}' \
    https://ds.heerenveen.org/mcp/
  ```

  Het antwoord begint met `event: message` en bevat `"serverInfo"`.

- Een ander adres onder de app geeft `404`, en mag niets van de host laten zien: `curl -i https://ds.heerenveen.org/mcp/anders`.
  Storybook zelf blijft werken: <https://ds.heerenveen.org> en `index.json` zijn nog dezelfde.
- Een sessie van Claude Code in een andere map voegt de server toe met `claude mcp add --transport http ds https://ds.heerenveen.org/mcp/`.
  `/mcp` toont `ds` als verbonden, en een vraag naar de props van `Heading` wordt beantwoord met `level` en `appearance`, met hun typen.

## Als het niet werkt

- De workflow meldt "Deploy skipped": een geheim ontbreekt.
  De melding noemt welk.
- De workflow meldt "Deploy stopped" over `DEPLOY_PATH`: het pad is niet de document root van `ds.heerenveen.org`.
  Controleer het geheim.
  Het moet beginnen met een slash en eindigen op `/domains/ds.heerenveen.org/public_html`.
- De rsync-stap faalt met `Host key verification failed`: `SSH_KNOWN_HOSTS` klopt niet met de host.
  Haal de sleutel opnieuw op (stap 3).
- De rsync-stap faalt met `Permission denied (publickey)`: de publieke sleutel staat niet bij de SSH-sleutels van het account, of `SSH_PRIVATE_KEY` is niet de hele inhoud van het bestand.
- _Check ds.heerenveen.org_ of _Check ds.heerenveen.org/mcp_ zegt "the host sent its wait page against bots": de runner kreeg niet het antwoord van de site, maar een pagina met de titel "One moment, please...".
  Dit is de wachtpagina.
  Iets vóór de webserver van mijn.host stuurt haar: op 29 november 2026 kwam ze met status `200` en `server: openresty/1.31.1.1`, terwijl de host normaal als `LiteSpeed` antwoordt.
  De pagina laadt zichzelf na 5 seconden opnieuw, en een script komt er niet voorbij.
  Volgens mijn.host komt ze van Imunify360 WebShield, en op gedeelde hosting kan mijn.host haar niet uitzetten.
  De controle probeert er niet voorbij te komen.
  Ze vraagt dan vanaf de host (zie _De controle vanaf de host_): slaagt dat, dan is de stap groen met een waarschuwing.
  - Is de stap toch rood, dan zegt het log bij "From the host" waarom.
    Lukte SSH niet, start dan _Actions → Storybook → Run workflow_ op `main`.
  - Gaf de host zelf een fout antwoord, kijk dan verder zoals bij de rode controle hieronder.
  - De bestanden staan meestal wel op de host, want beide kopieën lukten voordat de controle begon.
    Kijk het na op je eigen computer, met de opdrachten onder _Controleren_.

- _Check ds.heerenveen.org_ is rood: de kopie lukte, maar het adres geeft niet de bestanden van deze build.
  Het log toont bij elke mislukte poging de reden, de status, `content-type`, `server` en het adres van een doorverwijzing.
  Aan het eind staan het begin van het laatste antwoord, hoogstens 500 tekens, de tijd in UTC en het IP-adres van de runner.
  Controleer of het certificaat er is, of `ds.heerenveen.org` naar de map van `DEPLOY_PATH` wijst (_Document Root_ in stap 1), en of `index.json` in die map staat.
- De stap _Copy the MCP server to the host_ meldt "Deploy stopped": het pad van de app is niet `domains/ds.heerenveen.org/mcp`.
  Controleer `DEPLOY_PATH`: de workflow maakt het pad van de app daaruit.
- _Check ds.heerenveen.org/mcp_ is rood met `404`: de host stuurt het pad niet naar de app.
  De melding in de run zegt waar het antwoord vandaan kwam:
  - `content-type: text/html` en `server: LiteSpeed`: de webserver van de host antwoordde met zijn eigen pagina _404 Not Found_.
    Het verzoek bereikte de app niet.
    De kopie van de bestanden slaagde dan wel, maar er is geen Node.js-app die `ds.heerenveen.org/mcp/` beantwoordt.
  - `content-type: text/plain`: de app antwoordde zelf, maar niet op dit pad.
    Controleer het adres van de app in _Setup Node.js App_.

  Zo vind je het, in deze volgorde:
  1. **Bestanden.**
     Open in DirectAdmin de bestandsbeheerder en kijk of `domains/ds.heerenveen.org/mcp/server.mjs` er staat.
     De stap _Copy the MCP server to the host_ zet het daar.
  2. **De app.**
     Open _Setup Node.js App_ en kijk of er een app is met _Application root_ `domains/ds.heerenveen.org/mcp`, _Application URL_ `ds.heerenveen.org` met pad `mcp`, _Application startup file_ `server.mjs` en Node.js 24.
     Is er geen app, maak hem dan aan zoals in stap 7 staat.
     Staat de app uit, zet hem aan en kies _Restart_.
  3. **Het pad.**
     Laat het formulier het pad `mcp` niet toe, meld dat dan in het issue (#213).
     Zet niets anders neer: de alternatieven staan in stap 7 en de eigenaar beslist.
  4. **De regels.**
     Kijk of `public_html/mcp/.htaccess` bestaat en de regels van de app bevat (`PassengerBaseURI` en meer).
     Het paneel zet ze daar als je de app aanmaakt of opnieuw opslaat, en de kopie van Storybook laat de map `public_html/mcp/` staan.
     Bestaat de map of het bestand niet, maak ze dan aan zoals in stap 7 staat, en kies _Stop_ en daarna _Start_.
  5. **Controleren.**
     Gebruik de `initialize` uit _Controleren_.
     Is de app bereikt, dan is het antwoord `200` en begint het met `event: message`.
     Een HTML-pagina met `404` is nog steeds de webserver.
  6. **Opnieuw.**
     Start _Actions → Storybook → Run workflow_ op `main`, of raak `tmp/restart.txt` aan, en lees de stap _Check ds.heerenveen.org/mcp_ opnieuw.

- Een client of _Check ds.heerenveen.org/mcp_ krijgt `301` of `405` op `/mcp`: het adres mist de slash aan het eind.
  De host stuurt een `POST` op `https://ds.heerenveen.org/mcp` vaak met `301` door naar `/mcp/`.
  Een client die de `301` volgt, stuurt daarna een `GET`, en die weigert de app met `405`.
  Gebruik `https://ds.heerenveen.org/mcp/`, met slash, en voeg de server opnieuw toe (zie _De MCP-server_).
  De controle volgt geen doorverwijzing: ze is rood en noemt de status en het adres waarheen de host verwijst.
  Verwijst de host ook `/mcp/` door, kijk dan op dat adres en in `public_html/mcp/.htaccess` wat er op de host veranderde.

- Na een rode _Check ds.heerenveen.org/mcp_ draait de stap _Show what is on the host_.
  Hij laat via SSH zien wat de eigenaar anders in verborgen bestanden zou moeten zoeken, en hij leest alleen: hij schrijft, verplaatst of verwijdert niets en start de app niet opnieuw.
  Het logboek van een run is openbaar, dus hij toont geen eigenaar of groep, geen geheimen of omgevingsvariabelen, en `/home/<naam>` staat er als `/home/…`.
  De stap kan de run niet groen maken: de run blijft rood door de controle zelf.
  Zegt hij "Host report skipped", dan klopt het pad van de app niet: controleer `DEPLOY_PATH`.
  Hij laat drie dingen zien:
  1. **De map van de app.**
     Naam, grootte, laatste wijziging en soort van elk bestand in `domains/ds.heerenveen.org/mcp`, met de verborgen bestanden en de map `tmp/`, en of `server.mjs` en `tmp/restart.txt` er staan.
     Mist `server.mjs`, dan lukte de kopie niet of staat de app in een andere map.
     Mist `tmp/restart.txt`, dan raakte de workflow hem niet aan, en dan start de host de app niet opnieuw.
  2. **Het `.htaccess` van de document root.**
     Het paneel zet zijn blok in `public_html/mcp/.htaccess` en niet in dit bestand.
     "The block of CloudLinux Passenger is missing" en "There is no .htaccess" betekenen dus niet dat de app mist.
     Kijk dan zelf in `public_html/mcp/.htaccess` (de vierde stap hierboven).
     Staat het blok er wel, dan zie je alleen de regels `PassengerBaseURI`, `PassengerStartupFile` en `PassengerAppType`.
     Ze moeten `/mcp`, `server.mjs` en `node` zeggen.
     Een ander pad of bestand betekent een verkeerd adres of startbestand in het formulier.
  3. **De laatste 20 regels van `stderr.log`.**
     "There is no stderr.log" betekent meestal dat de app nooit gestart is: het verzoek bereikte hem niet, of de host heeft hem nog niet gestart.
     "stderr.log is empty" betekent dat de app wel gestart is en niets misging, dus de fout zit in het pad.
     Staan er regels, dan zegt de laatste wat de app tegenhield.
- _Check ds.heerenveen.org/mcp_ geeft de HTML-pagina `404` van de webserver, en `public_html` heeft geen `.htaccess` en er is geen `stderr.log`: de app is nooit gestart.
  Het paneel schrijft zijn regels naar `public_html/mcp/.htaccess`, dus dat `public_html/.htaccess` ontbreekt, is niet de oorzaak.
  Maak de map `public_html/mcp` en daarin een leeg `.htaccess` aan (stap 7), en kies _Stop_ en daarna _Start_.
- _Stop_ of _Restart_ in _Setup Node.js App_ meldt `FileNotFoundError` over `…/domains/ds.heerenveen.org/public_html/mcp/.htaccess`: de map `public_html/mcp` of het bestand `.htaccess` daarin bestaat niet.
  Het paneel past dat bestand aan en maakt het niet aan.
  Maak eerst de lege map, en als de fout blijft, daarin het lege bestand `.htaccess`, en probeer het opnieuw.
- _Setup Node.js App_ meldt "Unable to find app-root folder": de _Application root_ wijst naar een map die niet bestaat, meestal omdat hij in `public_html` staat.
  Zet hem terug op `domains/ds.heerenveen.org/mcp`, naast `public_html`.
- _Check ds.heerenveen.org/mcp_ is rood met `500` of `503`, of met "fetch failed": de app start niet.
  Lees `stderr.log` in `domains/ds.heerenveen.org/mcp`, of het logboek in _Setup Node.js App_.
  Controleer dat Node 24 gekozen is, dat het startbestand `server.mjs` heet, en dat het bestand in de map staat.
- _Check ds.heerenveen.org/mcp_ meldt dat `docs-list` componenten mist, of dat een manifest niet gevonden is: de app leest een andere map dan de document root.
  De map van de app moet `domains/ds.heerenveen.org/mcp` zijn.
  Anders zet je `STORYBOOK_DIR` op de document root.
- Pagina's tonen een oude versie: de browser of de host bewaart de bestanden.
  Ververs zonder cache; Storybook laadt zijn bestanden onder een naam met een code, dus een nieuwe versie heeft nieuwe namen.
