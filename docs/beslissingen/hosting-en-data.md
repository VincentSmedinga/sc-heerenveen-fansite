# Hosting en data

## Beginnen op de gedeelde hosting van mijn.host

- **Datum:** 20 oktober 2026
- **Besluit:** we beginnen op de gedeelde webhosting van mijn.host waar het forum al draait, het pakket Basic.
  We houden in de gaten hoe dat gaat.
- **Wat de hosting biedt:** volgens mijn.host:
  - Node.js 22 en 24.
    Next.js draait via Phusion Passenger, het liefst als standalone build.
  - MariaDB 10.11 als database.
    Er is geen PostgreSQL, en er zijn geen processen die blijven draaien.
    Taken lopen via cron, hooguit één keer per minuut.
  - 4 cores, 4 GB geheugen en 10 GB opslag, voor maximaal vijf websites, samen met het forum.
  - Uitrollen vanuit GitHub Actions over SSH, op poort 26.
- **Waarom:** de hosting is er al, voor het forum.
  Een eigen server kost geld en onderhoud.
- **Overstappen:** naar een VPS, zodra we tegen een grens aanlopen:
  - live-updates om de paar seconden, of WebSockets;
    **Later:** een wedstrijdpagina die live is, ververst sinds 8 november 2026 elke minuut; zie _De wedstrijdpagina haalt zichzelf elke 60 seconden opnieuw op_ in `site.md`.
    Dat valt buiten deze grens;
  - het forum wordt trager;
  - de opslag raakt op;
  - een preview per pull request, of zware statistieken.
- **Alternatieven:** een unmanaged VPS van € 12,50 tot € 25 per maand (zonder btw), met root, Docker, Postgres en workers.
  Dat doen we voorlopig niet, vanwege de kosten en het onderhoud van de server: updates, beveiliging en back-ups.

## MariaDB in plaats van Postgres

- **Datum:** 20 oktober 2026
- **Besluit:** de database is MariaDB 10.11, met Drizzle.
  Dat vervangt het eerdere plan voor Postgres.
- **Waarom:** MariaDB is de database van de hosting.
  De belangrijkste reden voor Postgres was pg-boss, en dat valt weg zonder workers (zie _Importtaken via cron_).
- **Alternatieven:** Postgres op een VPS.
  Of SQLite, één bestand op de server zonder databaseserver; maar dan regelen we de back-ups zelf, terwijl MariaDB er al staat met de back-ups van de hosting.
  En de site en de importtaken schrijven allebei, wat een databaseserver beter opvangt dan één bestand op gedeelde opslag.

## Importtaken via cron

- **Datum:** 20 oktober 2026
- **Besluit:** cron start de importtaken, in plaats van pg-boss.
  Elke taak is een gewone opdracht die zijn werk doet en stopt.
  Een lock in de database zorgt dat een taak nooit twee keer tegelijk draait.
- **Waarom:** de hosting heeft geen processen die blijven draaien, en pg-boss werkt alleen met Postgres.
  Op een VPS kan een worker later dezelfde opdrachten aanroepen.
- **Alternatieven:** pg-boss met een worker die blijft draaien, op een VPS met Postgres.

## Weergavebeleid en toestemming zitten in `sources`, met een CHECK-constraint

- **Datum:** 21 oktober 2026
- **Besluit:** de kolommen voor het weergavebeleid en de toestemming horen bij de tabel `sources`, met de strengste standaardwaarden.
  Een CHECK-constraint laat een intro, afbeelding of insluiten alleen toe als de toestemming `given` is.
- **Waarom:** de redactionele principes 1 en 2 zeggen dat we standaard alleen kop, link en bronnaam tonen, en meer alleen met toestemming.
  Zo kan een fout in een scherm, een seed of een import geen beleid opslaan dat verder gaat dan de toestemming, en krijgt elke nieuwe bron vanzelf het strengste beleid.
- **Alternatieven:** de kolommen later toevoegen met #9; dan kan er een bron bestaan zonder beleid.
  Of de regel alleen in de code toepassen; dan wordt een verkeerde rij getoond tot de code hem vangt.

## De lokale database draait met Docker Compose

- **Datum:** 21 oktober 2026
- **Besluit:** de lokale MariaDB draait met Docker Compose, met de image `mariadb:10.11`.
  CI gebruikt dezelfde versie als servicecontainer.
- **Waarom:** één commando, dezelfde versie als op de hosting, en wat in CI draait is wat lokaal draait.
- **Later:** sinds 1 november 2026 heeft elke worktree een eigen database op die ene server, `fansite_<naam van de map>`; zie _Elke werkmap heeft een eigen database en eigen poorten_.
  De database `fansite` en de server zelf zijn gelijk gebleven.
- **Alternatieven:** alleen een gids voor `mariadb@10.11` met Homebrew.
  Dat vraagt geen Docker, maar werkt alleen op macOS en is lastiger gelijk te houden met CI.

## Migraties draaien met de migrator van drizzle-orm

- **Datum:** 21 oktober 2026
- **Besluit:** `pnpm db:migrate` draait de migraties met de migrator van `drizzle-orm`.
  `drizzle-kit` dient alleen om ze te maken (`db:generate`).
- **Waarom:** op de hosting staat geen ontwikkelgereedschap, en dezelfde opdracht moet daar kunnen draaien als we migraties bij het uitrollen gaan doen (#70).
- **Alternatieven:** `drizzle-kit migrate`.
  Dat vraagt dat `drizzle-kit` en zijn dependencies op de server staan.
- **Later:** zie _De site draait de migraties als ze start_.

## Drizzle 0.45 in plaats van de 1.0-kandidaat

- **Datum:** 21 oktober 2026
- **Besluit:** we gebruiken `drizzle-orm` 0.45.4 en `drizzle-kit` 0.31.11, de versies die npm als `latest` geeft.
- **Waarom:** de migraties staan in de repository en draaien op elke omgeving.
  Dat vraagt een versie die niet meer verandert, en de 1.0 is nog een kandidaat (rc.5, van 21 oktober 2026).
- **Alternatieven:** de 1.0-kandidaat nu nemen.
  Dan zitten we straks met een overstap op een versie die nog kan veranderen.
  Renovate stelt de overstap voor zodra 1.0 uit is, in een eigen pull request (zie _Renovate in plaats van Dependabot_).
- **Later:** sinds 30 november 2026 doet Dependabot dat (zie _Dependabot in plaats van Renovate_ in `werkruimte.md`).

## Tijden in UTC en tekst in utf8mb4

- **Datum:** 21 oktober 2026
- **Besluit:** tijden slaan we op als `datetime` in UTC, met `UTC_TIMESTAMP()` als standaardwaarde.
  Elke tabel krijgt in de migratie zelf de tekenset `utf8mb4`, met de sortering `utf8mb4_unicode_ci`.
- **Waarom:** een `datetime` verandert niet met de tijdzone van de server of de sessie, en een `timestamp` stopt in MariaDB 10.11 in 2038.
  MariaDB 10.11 gebruikt zelf latin1, en wat de database op de hosting als standaard heeft, weten we niet.
  Koppen bevatten tekens die niet in latin1 passen, zoals emoji en letters als ł en ć.
  drizzle-kit laat de tekenset weg, dus zetten we hem met de hand in de migratie, en een test controleert elke tabel.
- **Alternatieven:** de tekenset van de database of van de server instellen.
  Dat staat niet in de repository, en bij een servicecontainer in CI kunnen we de instelling niet meegeven.

## Eerste versie op acceptatie: een minimale site

- **Datum:** 21 oktober 2026
- **Besluit:** de eerste versie op de acceptatieomgeving is een minimale `apps/site` met één pagina.
- **Waarom:** het grootste risico van de gedeelde hosting is dat Next.js er via Passenger niet draait.
  Dat testen we nu, met een pagina die weinig kan breken.
- **Alternatieven:** de Storybook-build uitrollen; die is statisch en test Node.js niet.
  Of wachten op het eerste issue dat de site bouwt.

## Acceptatie met noindex, zonder wachtwoord

- **Datum:** 21 oktober 2026
- **Besluit:** de acceptatieomgeving weert zoekmachines met de header `X-Robots-Tag: noindex, nofollow` en een `robots.txt` die alles weigert, en heeft voorlopig geen wachtwoord.
- **Hoe:** de site leest `SITE_ENV` (`local`, `acceptance` of `production`) als de server draait, niet bij het bouwen.
  Alleen `production` komt in zoekmachines.
  Zo kan dezelfde build later naar productie, en een omgeving die vergeet `SITE_ENV` goed te zetten, blijft uit de zoekmachines in plaats van erin.
  Productie moet dus `SITE_ENV=production` krijgen; de lanceringschecklist (#34) noemt dat.
- **Waarom:** een lege pagina bevat niets om te beschermen.
  Een wachtwoord vraagt instellingen in DirectAdmin en test de deploy niet.
- **Alternatieven:** een wachtwoord via DirectAdmin.
  Dat bekijken we zodra er testgegevens op staan.

## De map voor de host heeft geen symbolische links

- **Datum:** 21 oktober 2026
- **Besluit:** `pnpm --filter site assemble` maakt een map met één platte `node_modules` van echte mappen, zonder symbolische links.
  Het script stopt met een foutmelding als er toch een link overblijft.
- **Waarom:** de eerste deploy gaf op acceptatie een 500.
  Node laadt op de host één bestand van Next.js via het pad van de link, en zoekt de pakketten naast Next.js, zoals `@swc/helpers`, dan op de verkeerde plek.
  Lokaal en in CI gebeurt dat niet, dus de rooktest zag het niet.
  Waarom Node dat op de host doet, hebben we niet uitgezocht.
  Zonder links is er niets om verkeerd te volgen.
- **Alternatieven:** `node-linker=hoisted` in pnpm voor de hele werkruimte.
  Dat verandert de installatie van alle packages voor een probleem van één map.
  Of een startbestand dat Node de paden voorbereidt; dat hangt af van interne details van Next.js en Node.
- **Later:** sinds 7 december 2026 slaat het script een tweede versie van een pakket over als die alleen `package.json` bevat.
  De trace van Next.js nam de `package.json` van semver 6.3.2 mee, de versie die pnpm verborgen hoist, naast semver 7.8.6 van `sharp`.
  Twee versies met code blijven een fout.

## Adressen: sc.heerenveen.org voor productie, acc.sc.heerenveen.org voor acceptatie

- **Datum:** 21 oktober 2026
- **Besluit:** de site komt op `sc.heerenveen.org`, de acceptatieomgeving op `acc.sc.heerenveen.org`.
  Het forum blijft op `forum.heerenveen.org`.
- **Waarom:** `sc.heerenveen.org` was het adres van de fansite van 1999 tot 2006, dus oude links en lezers vinden de nieuwe site terug.
  Acceptatie krijgt het adres van productie met `acc.` ervoor, zodat je ziet bij welke omgeving het hoort.
- **Alternatieven:** `acceptatie.heerenveen.org`, los van het adres van productie.
  Of de site op `heerenveen.org` zelf; daar staat de doorverwijzing naar het forum.

## Eén tak: main is acceptatie, productie krijgt een release-tag

- **Datum:** 21 oktober 2026
- **Besluit:** er is één langlevende tak, `main`.
  Elke merge naar `main` gaat naar de acceptatieomgeving.
  Productie krijgt een versie na goedkeuring op acceptatie: de tag die release-please maakt als de eigenaar de release-pull request samenvoegt (zie #33).
  Elke deploy staat met zijn commit in de lijst Deployments van GitHub.
- **Waarom:** we voegen samen met squash en houden de geschiedenis lineair.
  Een tak `develop` zou bij elke release uit de pas lopen met `main`.
  Samenvoegen met een squash geeft release-please bovendien één regel in de changelog in plaats van één per wijziging.
  Een tag verandert niet meer, een tak wel.
- **Alternatieven:** `develop` voor acceptatie en `main` voor productie.
  Dat past bij samenvoegen zonder squash, en dat doen we niet.

## De site draait de migraties als ze start

- **Datum:** 22 oktober 2026
- **Besluit:** de server van de site draait de migraties die de database nog niet had als de host hem start, voordat hij verzoeken beantwoordt.
  Een slot in de database (`GET_LOCK`) voorkomt dat twee processen tegelijk migreren.
  Lukt het niet, dan schrijft de server een melding in het logboek en blijft hij draaien.
  De workflow Acceptance vraagt na het uitrollen `/bronnen` op, zodat een mislukte migratie een rode run geeft.
- **Hoe:** `register()` in `apps/site/src/instrumentation.ts` roept `prepareDatabase` aan uit `@fansite/db/prepare`, en Next.js beantwoordt geen verzoek voordat die klaar is.
  `assemble` zet de migraties in `packages/db/drizzle` van de map, want Next.js volgt alleen wat de code importeert en laat de SQL-bestanden weg.
  De rooktest maakt voor elke run een lege database aan op de server uit `DATABASE_URL`, en laat de site daar zijn tabellen maken.
  Zo bewijst hij ook dat de migraties in de map zitten.
- **Waarom:** `DATABASE_URL` staat alleen in de Node.js-app in DirectAdmin.
  Zo blijft het wachtwoord op één plek: niet in GitHub en niet in een tweede bestand op de host.
  Elke versie die start, heeft het schema dat ze nodig heeft, en productie (#33) werkt straks net zo.
- **Let op:** MariaDB kan `CREATE TABLE` en `ALTER TABLE` niet terugdraaien.
  Een migratie die halverwege mislukt, kan een half veranderd schema achterlaten.
  Productie krijgt daarom een back-up vóór een migratie (#33).
- **Later:** de back-up vóór een migratie op productie hoort sinds 26 oktober 2026 bij #347; zie _De dump bewaart 14 dagen, laat de nieuwste altijd staan, en laat tabellen zonder blijvende gegevens leeg_ en _Back-ups zijn een dagelijkse dump op de host, 14 dagen bewaard, en een terugzetting die we één keer echt testen_.
- **Later:** de database van de rooktest heet sinds 1 november 2026 `fansite_smoke_<naam van de worktree>_<hex>` in een worktree, en de poort komt uit het blok van die worktree; zie _Elke werkmap heeft een eigen database en eigen poorten_.
- **Later:** een rode run betekent sinds 29 november 2026 niet vanzelf dat de migratie mislukte: de host stuurt soms een andere pagina.
  De controle toont daarom wat de host antwoordde; zie _Eerst zien wat de host antwoordt_.
- **Alternatieven:** na het kopiëren een opdracht op de host draaien via SSH.
  Een SSH-sessie krijgt de variabelen van de app niet, dus `DATABASE_URL` moet dan ook in een bestand op de host, en we moeten Node daar zelf vinden.
  Of vanuit GitHub migreren door een SSH-tunnel; dan komt `DATABASE_URL` in de geheimen van GitHub.
  Of de server laten stoppen als het niet lukt; dan toont de host zijn eigen foutpagina, zonder uitleg en buiten onze huisstijl.

## De testbronnen staan alleen op acceptatie

- **Datum:** 21 oktober 2026
- **Besluit:** de site zet de testbronnen alleen met `SITE_ENV` `acceptance`, bij elke start.
  De seed werkt bestaande testbronnen bij op hun domein, dus er komen geen dubbele.
  `pnpm db:seed` weigert als `SITE_ENV` `production` is.
- **Waarom:** de groep moet op acceptatie een gevulde pagina kunnen nakijken, en op productie mogen nooit testbronnen komen.
- **Alternatieven:** acceptatie leeg laten en de bronnen met de hand invoeren.
  Dat kan pas met het beheer (#30), en dan vervangen de echte bronnen de testbronnen.
- **Later:** de testbronnen staan sinds 26 oktober 2026 alleen nog lokaal en in de tests; zie _Testbronnen alleen lokaal; acceptatie en productie hebben alleen echte bronnen_.

## De importer gaat als één bestand mee in de map van de site

- **Datum:** 22 oktober 2026
- **Besluit:** `esbuild` bundelt de importer met alles wat hij nodig heeft tot één JavaScript-bestand.
  `assemble` zet het in de map voor de host, dus dezelfde deploy kopieert de site en de importer.
- **Hoe:** het bestand is `apps/importer/import.mjs`.
  De map heeft geen `package.json` die zegt dat `.js` een ES-module is, dus de extensie zegt het.
- **Waarom:** op de server bouwen we niets.
  Node haalt geen typen weg uit bestanden in `node_modules`, dus `@fansite/db`, dat als TypeScript wordt geleverd, werkt daar niet zonder bouwstap.
  Eén bestand heeft geen `node_modules` en geen symbolische links nodig.
  Samen uitrollen houdt de importer gelijk met het schema, dat de site bij het starten bijwerkt.
- **Alternatieven:** een eigen map met een eigen `node_modules` via `pnpm deploy`, plat gemaakt zoals bij de site; dan moet `@fansite/db` alsnog gebouwd worden.
  Of een eigen map met een eigen stap in de workflow; dan kunnen de importer en het schema uit de pas lopen.

## Cron krijgt DATABASE_URL uit een eigen bestand op de host

- **Datum:** 22 oktober 2026
- **Besluit:** de cronjob start de importer met `node --env-file` en een bestand in de thuismap, buiten de map van de app en buiten `public_html`, dat alleen het account mag lezen.
- **Waarom:** een cronjob krijgt de variabelen van de Node.js-app in DirectAdmin niet.
  Het bestand blijft op de host en komt niet in GitHub.
- **Let op:** het wachtwoord van de database staat nu op twee plekken op de host: bij de app en in dit bestand.
  Wie het verandert, past beide aan.
  Dat wijkt af van _De site draait de migraties als ze start_, waar het op één plek bleef.
- **Alternatieven:** cron vraagt een adres van de site op, met een token, en de site draait de import met haar eigen `DATABASE_URL`.
  Dan staat het wachtwoord op één plek, maar draait de import in het webproces, en heeft de site een nieuw adres en een nieuw geheim nodig.
  Of `DATABASE_URL` in de opdracht van de cronjob; dan staat het wachtwoord leesbaar in DirectAdmin.

## Tot de jobplanner draait de import elke 15 minuten, zonder lock

- **Datum:** 22 oktober 2026
- **Besluit:** cron start de importer op acceptatie elke 15 minuten, niet op het hele kwartier.
  De lock in de database komt met de jobplanner (#13).
- **Waarom:** zo staat nieuws binnen een kwartier op de site, en de homepage bewaart de koppen vijf minuten.
  Eén feed kost een paar seconden, en de fetcher stopt na 15 seconden per verzoek, dus twee runs halen elkaar niet in.
  Op het hele kwartier starten veel cronjobs tegelijk.
- **Alternatieven:** elke 30 minuten; de Leeuwarder Courant stuurt geen `ETag`, dus elke run haalt de hele feed, maar het nieuws komt dan tot een half uur later.
  Of nu al een lock met `GET_LOCK`, zoals bij de migraties.

## Storybook staat op ds.heerenveen.org

- **Datum:** 25 oktober 2026
- **Besluit:** Storybook staat op ds.heerenveen.org op de hosting van mijn.host, en niet meer op GitHub Pages.
  De workflow `storybook.yml` zet het neer met rsync over SSH, zoals `acceptance.yml` de site neerzet, met een eigen omgeving in GitHub (`designsystem`) en eigen geheimen.
  `docs/designsysteem-publiceren.md` zegt wat de eigenaar eenmalig instelt.
- **Waarom:** één plek en één adres voor het designsysteem, ook voor de MCP-server die er in een volgend issue bij komt.
  GitHub Pages kan alleen bestanden tonen, dus daar kan geen `/mcp` op hetzelfde adres.
  We deployen al over SSH, dus er komt geen nieuw soort werk bij.
- **Alternatieven:** GitHub Pages met ds.heerenveen.org als eigen domein (geen werk op de host, maar de MCP-server moet dan op een ander adres); Chromatic (een derde partij die onze bestanden bewaart, en kosten).

## Storybook wordt alleen neergezet als een samenvoeging Storybook wijzigt

- **Datum:** 25 oktober 2026
- **Besluit:** Storybook wordt alleen opnieuw neergezet als een samenvoeging bestanden raakt waar Storybook uit bestaat: iets in `packages/design-system/`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` of de workflow zelf.
  Met de hand starten (`workflow_dispatch`) zet het altijd neer.
- **Waarom:** een wijziging aan de site of aan documentatie in `docs/` verandert Storybook niet.
  Zo blijft de host rustig en laat een run in GitHub zien wat er echt veranderde.
- **Hoe:** het filter `paths` staat alleen op de trigger `push`, niet op de hele workflow.
  Op de hele workflow zou het ook de build bij een pull request stoppen, en een regel voor `main` eist de taak `Build Storybook` bij elke pull request.
  Een push naar `main` die geen van de bestanden raakt, start de workflow niet.
- **Alternatieven:** na elke samenvoeging deployen (simpeler, maar elke run zet dezelfde bestanden neer).
- **Later:** 20 december 2026 (#2263): ook een wijziging aan `scripts/retry.sh` zet Storybook neer, omdat de kopieën en de herstart dat script gebruiken (_Een deploy probeert een verbinding met de host zelf opnieuw_ in `werkwijze.md`).

## De deploy van Storybook kopieert de geteste build en weigert een verkeerd pad

- **Datum:** 25 oktober 2026
- **Besluit:** de taak `Build Storybook` bewaart de build als artifact `storybook`, en de taak die deployt kopieert dat artifact in plaats van opnieuw te bouwen.
  Die taak stopt (rood) als `DEPLOY_PATH` niet de document root van het subdomein is, een absoluut pad dat eindigt op `/domains/ds.heerenveen.org/public_html`.
  Ze stopt ook als de build leeg is of `index.json` of `manifests/components.json` mist.
  rsync laat `.well-known/`, `.htaccess` en `cgi-bin/` van de host staan.
  Na het kopiëren moeten `https://ds.heerenveen.org/index.json` en `https://ds.heerenveen.org/manifests/components.json` met 200 antwoorden en hetzelfde zijn als in de build.
- **Waarom:** `rsync --delete` maakt de doelmap leeg.
  Een geheim met een verkeerd of leeg pad mag daarom nooit tot een kopie leiden.
  Wat live gaat, is precies wat de controle op `--lightningcss` goedkeurde.
  Het vergelijken met de build bewijst dat de nieuwe versie live staat, niet alleen dat er iets antwoordt.
- **Let op:** op de gedeelde hosting kan de sleutel van deze deploy niet tot één map beperkt worden zonder `rrsync` en een aangepast `authorized_keys`.
  De sleutel is wel eigen aan deze deploy en los in te trekken; de beperking is de controle van het pad hierboven.
- **Alternatieven:** de deploy opnieuw laten bouwen (twee builds die kunnen verschillen); alleen controleren of `index.json` antwoordt.
- **Later:** zie _De controle van de statische bestanden is een script in Node_ (29 november 2026): de controle na het kopiëren is een script, dat bij een fout toont wat de host antwoordde.
  Wat ze eist en hoe lang ze wacht, is hetzelfde.
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026): krijgt de runner de wachtpagina, dan vraagt de controle beide bestanden vanaf de host op.
  Wat ze eist, blijft gelden.

## De MCP-server van het designsysteem staat op ds.heerenveen.org/mcp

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
- **Later:** zie _Agents lezen het designsysteem met storybook tools, niet met de MCP-server_ in `werkwijze.md` (7 december 2026): agents in deze repository lezen de documentatie met `storybook tools`, niet met een lokale server.
  Deze openbare server blijft, voor agents in andere repositories.

## De MCP-server is een eigen kleine app zonder sessies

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

## De server leest de manifests van schijf

- **Datum:** 25 oktober 2026
- **Besluit:** de server leest `manifests/components.json`, `manifests/docs.json` en de bestanden waar die naar verwijzen uit de document root van het subdomein, bij elk verzoek opnieuw.
  Hij vindt die map zelf: `../public_html`, vanaf de map met `server.mjs`.
  Hij leest alleen `.json` onder `manifests/`, en `STORYBOOK_DIR` kan de map vervangen.
- **Waarom:** de standaardbron van de bibliotheek haalt de manifests op van het adres van het verzoek zelf.
  Een verzoek met een andere `Host` laat de server dan bij een andere host ophalen, en elk verzoek zou een verzoek van de server aan zichzelf kosten.
  Van schijf lezen kost niets, doet geen verzoek, en kan niet verouderen: rsync vervangt de bestanden, en het volgende verzoek leest de nieuwe.
  De map is `../public_html` omdat de workflow de app naast de document root zet, vanuit hetzelfde pad (`DEPLOY_PATH`), dus er is geen tweede pad dat gelijk moet blijven.
  Zonder cache is er niets dat langer duurt dan een deploy.
  Lezen en parsen van de manifests kost enkele milliseconden.
- **Alternatieven:** de manifests via HTTPS ophalen van `https://ds.heerenveen.org/manifests/…` (een verzoek aan zichzelf, en de server moet dan een vast adres kennen); een cache op de wijzigingstijd van de bestanden (sneller, maar meer code voor iets wat enkele milliseconden kost).

## De deploy van de MCP-server deelt de omgeving en het pad van Storybook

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

## Storybook op ds.heerenveen.org krijgt `noindex`, en geen `robots.txt` die blokkeert

- **Datum:** 25 oktober 2026
- **Besluit:** Storybook op ds.heerenveen.org krijgt `<meta name="robots" content="noindex">` in `index.html` en `iframe.html`, via `managerHead` en `previewHead` in `.storybook/main.ts`.
  Er komt geen `robots.txt` die blokkeert.
  De taak `Build Storybook` controleert bij elke build dat beide bestanden de tag hebben.
- **Waarom:** de pagina's zijn voor bijdragers en agents.
  `noindex` houdt ze uit de zoekresultaten en laat het lezen toe, terwijl `Disallow` ook agents en gereedschap tegenhoudt die zich aan robots houden.
- **Alternatieven:** indexeerbaar laten, zoals nu (zonder nut en met een nietszeggende titel); een `robots.txt` met `Disallow: /` (blokkeert ook de gereedschappen die zich aan robots houden).

## Back-ups zijn een dagelijkse dump op de host, 14 dagen bewaard, en een terugzetting die we één keer echt testen

- **Datum:** 23 oktober 2026
- **Besluit:** een dagelijkse dump op de host, 14 dagen bewaard, plus één dump vlak voor elke deploy, en een terugzetting die we één keer echt testen.
  Geen kopie buiten de host.
  De projecteigenaar splitste het issue (#171) op 26 oktober 2026: de dagelijkse dump, het opruimen, de opdrachten voor een dump en het terugzetten, de documentatie en de proef lokaal kwamen eerst.
  De dump vlak voor het kopiëren in `acceptance.yml` en `production.yml` en de proef op de host van acceptatie volgen in #347, omdat de deploy van productie (#33) nog niet in `main` staat.
- **Waarom:** de gegevens zijn klein en voor het grootste deel opnieuw op te halen.
  Wat niet opnieuw te maken is (het register, later de verborgen berichten en accounts), is klein genoeg voor een dump.
  Een kopie elders vraagt een derde partij of werk van de eigenaar.
  Een dump beschermt tegen een fout in een migratie of een verkeerde actie, niet tegen het verlies van de host zelf.
- **Nadeel:** de dumps staan op dezelfde host als de database en delen de 10 GB met het forum.
  Een dump van een database van 100.000 koppen met een volledig logboek woog 4,1 MB, dus 14 dagen kosten ongeveer 58 MB (zie `docs/back-ups.md`).
- **Gevolg:** de back-up vóór een migratie op productie, die _De site draait de migraties als ze start_ en _De migratie van de versies kan opnieuw draaien, want MariaDB maakt DDL niet ongedaan_ noemen, komt met #347.
- **Alternatieven:** een kopie buiten de host; alleen de back-ups van mijn.host, die we niet kunnen testen.
  We bekijken het opnieuw als er accounts en berichten bijkomen.

## De dump is `mysqldump` met het wachtwoord in een optiebestand, in één bestand dat cron en de eigenaar draaien

- **Datum:** 26 oktober 2026
- **Besluit:** `packages/db/backup.mjs` is één bestand zonder `node_modules` dat `assemble` maakt, zoals de importer en `admin.mjs`.
  Het heeft twee opdrachten: `backup` (dump en opruimen) en `restore <bestand>`.
  Het start `mysqldump` en `mysql` van de host, en krijgt `DATABASE_URL` uit hetzelfde bestand als de importer, met `BACKUP_FOLDER` erbij.
  Het wachtwoord gaat in een optiebestand (`--defaults-extra-file`) met rechten voor alleen het account, in een eigen tijdelijke map die na afloop weggaat.
  Een dump op aanvraag is dezelfde opdracht `backup`, die met code 1 stopt als de dump mislukt.
- **Waarom:** `mysqldump` is het gereedschap dat MariaDB zelf voor een dump levert, en een dump die het niet maakt, zouden we moeten bewijzen.
  Zelf een dump schrijven (`SHOW CREATE TABLE` en `INSERT`-regels in Node) heeft geen programma op de host nodig, maar moet binaire waarden, tekensets, `foreign keys` en tijden zelf goed krijgen.
  Een opdrachtregel met het wachtwoord (`-p…`) laat het zien aan elk account op de host (`ps`).
  De omgevingsvariabele `MYSQL_PWD` staat bij de MySQL-clients als verouderd.
  Eén bestand voor beide opdrachten houdt het laden van de instellingen en het optiebestand op één plek, en een workflow roept het zonder pnpm aan.
- **Nadeel:** de host moet `mysqldump` en `mysql` hebben.
  Dat is niet bevestigd: `docs/back-ups.md` zegt hoe de eigenaar het controleert, en `MYSQLDUMP_COMMAND` en `MYSQL_COMMAND` wijzen naar een ander pad.
- **Alternatieven:** een dump in Node zelf schrijven; `MYSQL_PWD` of `-p` voor het wachtwoord; de dump aan de host overlaten met de back-up van mijn.host (die we niet kunnen testen); een eigen bestand met instellingen voor de back-up (een tweede plek voor het wachtwoord).

## De dump bewaart 14 dagen, laat de nieuwste altijd staan, en laat tabellen zonder blijvende gegevens leeg

- **Datum:** 26 oktober 2026
- **Besluit:** het opruimen rekent met de datum in de naam van het bestand (`<database>-<datum>T<tijd>Z.sql.gz`, in UTC) en niet met de datum van het bestand.
  - Het gebeurt na een dump die lukte, en een mislukte dump laat de oude dumps staan.
  - Het raakt alleen bestanden met de naam van deze database, dus andere bestanden en de dumps van een andere database blijven.
  - De nieuwste dump gaat nooit weg, ook niet als hij oud is.
  - De dump bevat van `visitor_salts`, `visitor_hashes`, `discussions`, `admin_sessions` en `admin_login_links` alleen de structuur, in een tweede aanroep van `mysqldump` met `--no-data`.
  - De opdracht weigert een map in `public_html` en een bestaande map die andere accounts kunnen lezen, en verandert de rechten van een bestaande map niet.
  - Een dump krijgt eerst de naam `….partial` en wordt pas na de controle op de regel `-- Dump completed` omgenoemd.
- **Waarom:** de naam blijft kloppen als iemand een bestand kopieert of aanraakt.
  Als cron stopt, mag het opruimen de laatste dump niet weghalen.
  Het zout en de kenmerken van de bezoekers van de dag gooit de site aan het eind van de dag weg (zie _We tellen paginaweergaven en unieke bezoekers per dag_); in de dumps zouden ze 14 dagen blijven, en met het zout zijn de kenmerken terug te rekenen naar adressen.
  De schermnaam bij een discussie vervangt de importer bij elke run (zie _We tonen de schermnaam van de laatste reageerder, als gewone tekst_), en een teruggezette sessie of inloglink zou een toegang herstellen die na de dump is ingetrokken.
  De importer vult de discussies binnen een kwartier opnieuw, en een sessie maak je door opnieuw in te loggen.
  Een map die we zelf niet maakten, zoals de thuismap, kan de site breken als we haar rechten wijzigen.
- **Alternatieven:** `--ignore-table-data`, dat alleen de `mysqldump` van MariaDB kent; alles dumpen en deze tabellen leeg laten bij het terugzetten (de gegevens zouden dan wel in het bestand staan); de rechten van een bestaande map zelf zetten.
- **Later:** sinds _De dump laat sessies en links van supporters leeg, en houdt hun accounts_ (21 november 2026) laat de dump ook `supporter_sessions`, `supporter_login_links`, `supporter_email_changes` en `supporter_login_attempts` leeg.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie.md`): `visitor_salts` en `visitor_hashes` bestaan niet meer en staan niet meer in de lijst van tabellen zonder rijen.

## Een dump gaat alleen terug in een lege database

- **Datum:** 26 oktober 2026
- **Besluit:** `restore` weigert een database met tabellen, voordat hij iets schrijft, en meldt na afloop hoeveel tabellen er staan.
  De dump heeft geen `DROP TABLE` en geen `CREATE DATABASE` (`--skip-add-drop-table`, zonder `--databases`).
  Wie terugzet, maakt eerst een nieuwe lege database en wijst `DATABASE_URL` van de app daarheen.
- **Waarom:** terugzetten bovenop bestaande tabellen kan gegevens overschrijven of mengen zonder dat iemand het ziet.
  In een nieuwe database blijft de oude, kapotte staan om in te kijken.
  Zonder `CREATE DATABASE` kan de dump naar elke database, ook die met een andere naam van DirectAdmin.
- **Nadeel:** de eigenaar maakt een database en past `DATABASE_URL` op twee plekken aan (DirectAdmin en het bestand voor de import).
  Dat staat uitgeschreven in `docs/back-ups.md`.
- **Alternatieven:** de tabellen vooraf laten wegvallen (`DROP TABLE`, een fout met grote gevolgen); terugzetten in een niet-lege database met `--force` (kan half werk achterlaten).

## Een afgelopen seizoen wordt op acceptatie geïmporteerd met een workflow die je met de hand start

- **Datum:** 30 oktober 2026
- **Besluit:** een workflow `import-season.yml` draait `import.mjs --season <seizoen>` op de host, alleen met de hand gestart, met het seizoen als gecontroleerde invoer en dezelfde omgeving, geheimen en SSH-opzet als de deploy.
  - Het seizoen gaat door een reguliere expressie (`^[0-9]{4}/[0-9]{2}$`) voordat de workflow verbinding maakt, en gaat via een omgevingsvariabele naar de stappen en niet in de tekst van een opdracht.
  - De workflow draait de opdracht met de Node van cron (`/opt/alt/alt-nodejs24/root/usr/bin/node`) en het bestand met `DATABASE_URL` uit de thuismap (`~/fansite-acceptatie.env`).
  - Hij deelt de `concurrency`-groep `acceptance` met `acceptance.yml` en breekt geen draaiende run af, dus een import en een deploy draaien nooit tegelijk.
  - Zijn de geheimen er niet, dan slaat hij de import over met een melding en blijft hij groen.
- **Waarom:** een afgelopen seizoen wordt eenmalig gelezen, en over SSH met de hand is een fout met een pad of een bestand met variabelen snel gemaakt.
  Een workflow laat het logboek zien en laat niemand zijn sleutel gebruiken buiten GitHub.
- **Nadeel:** het pad van Node staat nu ook in de workflow, naast de cronjob.
  Verandert het, dan past de eigenaar het op twee plekken aan (`docs/acceptatieomgeving.md`, stap 9).
  GitHub houdt per `concurrency`-groep één wachtende run, dus een wachtende run kan door een nieuwere worden vervangen.
  Start je een import terwijl een deploy wacht, dan vervangt de import die deploy, en de samengevoegde wijziging komt dan niet op acceptatie: start de deploy dan opnieuw.
- **Alternatieven:** de opdracht met de hand over SSH draaien (kost elke keer de stappen en het pad).
  De seizoenen in de deploy meenemen (de deploy leest dan elke keer Wikipedia).
  Een tweede cronjob (leest een afgelopen seizoen steeds opnieuw, zonder reden).

## Alle afgelopen seizoenen vanaf een beginseizoen staan in één workflow en één opdracht

- **Datum:** 1 november 2026
- **Besluit:** een tweede workflow, `import-seasons.yml` (_Import seasons_), draait `import.mjs --from-season <seizoen>` op de host, met het beginseizoen als enige invoer.
  De lus zit in de opdracht (`runSeasonsImport` in `apps/importer/src/import-season.ts`) en niet in de workflow.
  - De opdracht leest elk afgelopen seizoen vanaf het beginseizoen tot en met het laatste afgelopen seizoen, het oudste eerst, één voor één.
    Hij weigert een beginseizoen dat geen seizoen is, een seizoen dat nog niet begonnen is en het lopende seizoen (dan is er niets te lezen), voordat hij Wikipedia iets vraagt of iets schrijft.
  - Alle seizoenen gebruiken dezelfde fetcher, dus de regels van `robots.txt` gelden over de hele run, en er loopt nooit meer dan één verzoek tegelijk.
  - Elk seizoen neemt de lock van de import en laat hem weer los, zodat de import van cron er tussendoor kan lopen.
  - De workflow heeft dezelfde omgeving, geheimen, SSH-opzet, controle van de invoer en `concurrency`-groep als `import-season.yml`, en een `timeout-minutes` van 30 in plaats van 10.
- **Waarom:** na een wijziging in de importer start de projecteigenaar nu zes keer dezelfde workflow, en de lus hoort bij de opdracht, waar hij een test krijgt.
- **Nadeel:** een lange import houdt de groep `acceptance` vast, dus een deploy wacht tot de import klaar is.
  Een run van één seizoen duurde 10 tot 15 seconden, dus de wachttijd is een paar minuten.
- **Alternatieven:** een matrix met een run per seizoen (de groep `acceptance` houdt één wachtende run vast, dus runs vervangen elkaar); een lus in bash in de workflow (zonder test); het bestaande `import-season.yml` met een tweede invoer (de workflow voor één seizoen blijft eenvoudig).

## Een seizoen dat mislukt stopt de run niet, en maakt hem rood aan het eind

- **Datum:** 1 november 2026
- **Besluit:** `--from-season` gaat door met het volgende seizoen na een seizoen dat niet te lezen is of waarvan de lock bezet is.
  Hij schrijft per seizoen één regel, sluit af met een samenvatting (hoeveel seizoenen zijn gelezen en welke niet, met de reden) en geeft exitcode 1 als één of meer seizoenen mislukten, anders 0.
  De database van een mislukt seizoen blijft zoals ze was.
- **Waarom:** een seizoen dat de lezer nog niet kan lezen (de seizoenen vóór 2020/21) mag de rest niet tegenhouden, en de projecteigenaar wil in één logboek zien wat ontbreekt.
- **Alternatieven:** stoppen bij de eerste fout (de rest blijft dan ongelezen).

## De eigen lijst van stadions van een club staat in `club_stadiums`

- **Datum:** 4 november 2026
- **Besluit:** een nieuwe tabel `club_stadiums` bewaart de eigen lijst van namen van het stadion van een club (#694, zie _Het beheer bewaart een eigen lijst per club, die de lijst van Wikipedia vervangt_ in `site.md`).
  Een rij heeft de club (`club_id`, met `ON DELETE CASCADE`), de plaats in de lijst (`position`, vanaf 0), de naam, de start als seizoen (`start_season`) of als dag (`start_day`), en een toelichting (`note`).
  - **De controles in de tabel:** de naam is 1 tot 100 tekens en de toelichting hoogstens 200; een start is een seizoen of een dag, nooit allebei; een seizoen heeft de vorm `2019/20`; alleen de rij op plaats 0 mag zonder start; `(club_id, position)` is uniek.
    Dat de starts oplopen en dat een dag bestaat, controleert het beheer op de server (`stadium-form.ts`), want een controle daarvoor zou de rij met zijn buren moeten vergelijken.
  - **Het logboek:** de acties `stadium.save` en `stadium.reset` met het nummer van de club als `item_id` en in `detail` alleen de aantallen, nooit de tekst van een toelichting.
    Opslaan en logboek zijn één transactie (`replaceClubStadiums` en `removeClubStadiums` in `@fansite/db/club-stadiums`), en de rij van de club is vergrendeld, zodat twee redacteuren die tegelijk opslaan hun regels niet mengen.
  - **De back-up:** de tabel gaat mee met haar rijen en staat niet in `structureOnlyTables`, want het is werk van de redactie dat we niet opnieuw kunnen lezen.
  - **De migratie:** `0038_add_club_stadiums` maakt de tabel leeg en zet geen echte gegevens: de redactie vult AZ in via het beheer.
- **Waarom:** de namen uit de wedstrijden kunnen niet zeggen waarom een club tijdelijk elders speelde, en een lijst per club is de kleinste vorm die dat kan.
  Een `position` houdt de volgorde vast die de redactie ziet, ook voor een naam die terugkomt (A, B, A), waar sorteren op de start niet genoeg is voor de eerste regel zonder start.
- **Alternatieven:** een tabel met stadions los van clubs, met een stadion dat van naam verandert of door meer clubs wordt gebruikt (#549 vroeg erom en is gesloten omdat de namen uit de wedstrijden volstonden; een lijst per club heeft zo'n tabel niet nodig); een lijst als tekst of JSON in `clubs` (geen controles in de database, en de back-up en het logboek hebben er dan geen aandacht voor).
- **Later:** zie _De tabel `club_stadiums` gaat weg, en de naam van de dag komt uit `stadium_names`_ (16 november 2026): de tabel is weg, en de kaart leest de velden en namen uit de tabellen van de stadions.

## De namen van een club staan in `club_name_periods`, naast de schrijfwijzen in `club_names`

- **Datum:** 4 november 2026
- **Besluit:** een nieuwe tabel `club_name_periods` bewaart per club de namen die hij droeg, met een start (een seizoen of een dag) en een toelichting (#705).
  `club_names` blijft wat het is: de schrijfwijzen die de import gebruikt om een club te vinden.
  De redactie beheert de lijst in `/beheer/clubs`, en alleen daar (zie _De namen van een club hebben een eigen scherm_ in `site.md`).
  - **De rij en de controles:** zoals `club_stadiums` (zie _De eigen lijst van stadions van een club staat in `club_stadiums`_): `club_id` met `ON DELETE CASCADE`, `position`, de naam (1 tot 100 tekens), `start_season` of `start_day` en de toelichting (hoogstens 200 tekens), met dezelfde CHECK-constraints en `(club_id, position)` uniek.
  - **Het logboek:** de acties `club-name.save` en `club-name.reset` met het nummer van de club als `item_id` en in `detail` de aantallen (de regels, hoeveel een toelichting hebben, hoeveel namen erbij kwamen in `club_names`), nooit de tekst van een toelichting.
    Opslaan en logboek zijn één transactie (`replaceClubNamePeriods` en `removeClubNamePeriods` in `@fansite/db/club-name-periods`).
  - **De back-up:** de tabel gaat mee met haar rijen, want het is werk van de redactie dat we niet opnieuw kunnen lezen.
  - **De migratie:** `0039_add_club_name_periods` maakt de tabel leeg en zet geen echte gegevens: de redactie vult PEC Zwolle (FC Zwolle t/m 2011/12, PEC Zwolle vanaf 2012/13) en andere clubs in via het beheer.
- **Waarom:** de gegevens van Wikipedia kennen alleen schrijfwijzen, geen jaren, en kunnen een naamswijziging niet van een andere schrijfwijze onderscheiden (`N.E.C.` en `NEC`, `V.V. IJsselmeervogels` en `IJsselmeervogels`).
  Een naamswijziging met een jaar is een feit dat iemand moet opzoeken.
- **Nadeel:** een club zonder lijst heeft geen regel "Eerder" meer, en de redactie moet de lijst invullen.
- **Alternatieven:** jaren in `club_names` zetten (dat zijn schrijfwijzen voor de import, en de meeste rijen zijn geen naamswijziging); de jaren uit de wedstrijden afleiden (we zien alleen de spelling van Wikipedia, niet wanneer de naam veranderde, en voor FC Zwolle toonde Wikipedia al PEC Zwolle); een vaste lijst in de code zoals `clubFullNames` (elke naamswijziging is dan een wijziging van de code).
- **Later:** zie _De namen per periode komen één keer uit een vaste tabel, en daarna van de redactie_ (6 december 2026): de migratie zet nog steeds geen echte gegevens, maar een stap erna vult de lijsten van 14 clubs één keer.

## Een speler is een persoon met een eigen `id`, en elke titel van zijn artikel hoort erbij

- **Datum:** 4 november 2026
- **Besluit:** de tabel `persons` heeft een rij per speler die een doelpunt maakte of in de selectie stond, van ons en van de tegenstander, met een eigen `id` dat nooit verandert (#714).
  De titel van het artikel na de doorverwijzingen is uniek op de persoon (`wikipedia_page`), met de toevoeging tussen haakjes als die er is: `Johnny Jansen (1975)`.
  `person_pages` houdt elke titel die naar het artikel verwijst bij de persoon, de titel van het artikel zelf ook, zoals `club_pages` dat voor clubs doet.
  `match_goals.person_id` en `players.person_id` wijzen naar `persons` (leeg toegestaan, `ON DELETE SET NULL`).
  De rijen van `players` blijven één per speler en seizoen.
  - **De tabellen:** `persons` heeft `id` en `wikipedia_page`; `person_pages` heeft `page` (de sleutel) en `person_id` (`ON DELETE CASCADE`).
    Beide titels staan in `utf8mb4_bin`, zodat `Alfred` en `Alfreð` twee titels zijn.
  - **`match_goals.wikipedia_page`** blijft de titel zoals de wedstrijdpagina hem schrijft.
  - **De migratie:** `0040_add_persons` voegt alleen toe (twee tabellen en twee kolommen) en kan opnieuw draaien.
    De tabellen en de kolommen zijn leeg tot de import ze vult.
    Op de host terugdraaien kan door de drie foreign keys, de twee kolommen en de twee tabellen weg te halen: dat verliest geen gegevens, want de import vult ze opnieuw.
  - **De back-up:** de tabellen gaan mee met hun rijen, want de nachtelijke dump neemt alles; ze zijn ook opnieuw te maken uit Wikipedia.
- **Waarom:** twee titels die naar hetzelfde artikel verwijzen waren twee spelers in de lijst met doelpuntenmakers, en 954 van de 976 doelpunten van ons hebben geen `player_id`, dus de titel was de enige sleutel.
  Een eigen `id` blijft gelijk als een pagina een andere titel krijgt, en een titel die doorverwijst is dezelfde persoon.
  Het onderzoek van #676 koos voor een rij per speler en seizoen en liet de tabel per persoon (keuze b) voor later; dit besluit haalt keuze b naar voren, naast `players`, zonder die rijen te veranderen.
- **Alternatieven:** de titel van het artikel als sleutel (geen nieuw nummer, maar een andere titel breekt elke verwijzing).
  Het Q-nummer van Wikidata (het stabielste, maar de `robots.txt` van Wikidata weert ons).
  `players` omvormen tot een rij per persoon (een grotere migratie, en `player_season_stats` en het koppelen per seizoen moeten mee).
- **Later:** zie ook _Een titel wordt één keer opgevraagd, en een mislukt verzoek is een waarschuwing_ in `importer.md`.
- **Later:** de rij heeft sinds #715 ook een naam in delen; zie _De voor- en achternaam komen uit de sorteersleutel van Wikipedia, en bij een gok staat dat erbij_ hieronder.
- **Later:** zie _Een persoon krijgt het Q-nummer en het paginanummer van het Nederlandse artikel_.
  De titel blijft de sleutel voor de import; het Q-nummer staat er nu naast, omdat de `robots.txt` van Wikidata het item per persoon toelaat.
- **Later:** een persoon die de redactie in het beheer maakt, mag sinds 10 november 2026 zonder titel bestaan; zie _Een persoon van de redactie mag zonder Wikipedia-pagina, en `redactie` is de laatste bron van een speler_.

## De voor- en achternaam komen uit de sorteersleutel van Wikipedia, en bij een gok staat dat erbij

- **Datum:** 5 november 2026
- **Besluit:** de import bewaart per persoon `name`, `given_name`, `family_name_prefix`, `family_name` en `name_source` (#715).
  De bron is de sorteersleutel van het artikel (`{{DEFAULTSORT:…}}`), toegepast op de titel.
  Zonder sleutel, of als de sleutel niet op de titel past, raadt de import één keer volgens vaste regels en schrijft dat in het logboek.
  Een lijst `personNames` in de importer gaat voor.
  De site raadt niets meer (#716).
  - **De kolommen:** `name` is de titel zonder de toevoeging tussen haakjes ("Joost van Aken").
    `given_name` is leeg voor een persoon met één naam ("Dinho"), `family_name_prefix` is leeg zonder "van", "van der" en dergelijke, en `family_name` is de achternaam zonder voorvoegsel ("Aken").
    De drie delen met een spatie ertussen geven `name`.
    `name_source` is `sort_key`, `guess` of `manual`.
    Alle vijf zijn leeg tot de import ze vult.
  - **Het voorvoegsel is een eigen veld**, zodat een lijst op de rest van de achternaam kan sorteren: Joost van Aken hoort onder de A.
    Bij het tonen blijft het voorvoegsel bij de achternaam, zoals nu.
  - **De migratie:** `0041_add_person_names` voegt alleen vijf kolommen toe en kan opnieuw draaien.
    Terugdraaien op de host kan door de vijf kolommen weg te halen.
- **Waarom:** de pagina Spelers toont nu "Ramon Zomer" helemaal vet, omdat de site bij het tonen raadt en de gok faalt als de korte naam de titel is.
  De sleutel is een vaste uitspraak van de schrijvers van het artikel en staat in het artikel dat we toch al opvragen.
  Wat de import raadt, wordt één keer geraden, is zichtbaar en kan met de lijst worden verbeterd, en dat is beter dan een gok bij elk bezoek.
- **Nadeel:** een sleutel kan fout zijn, en dan is de naam fout tot iemand het in de lijst zet.
- **Alternatieven:** blijven raden bij het tonen (de huidige fout).
  Een naam zonder sleutel ongesplitst laten.
  Wikidata (voornaam en achternaam als gegevens; de `robots.txt` weert ons).
  Een vaste lijst voor alle spelers (loopt achter bij elke transfer).
  Het voorvoegsel bij de achternaam bewaren (dan kan een lijst er niet op sorteren).
- **Later:** zie _Wikidata is de bron voor de gegevens van een persoon_ in `importer.md`.
  De naam blijft uit de sorteersleutel komen; Wikidata is nu wel bereikbaar voor andere gegevens van een persoon.
- **Later:** `name_source` kent sinds 10 november 2026 ook `redactie`, voor een naam die de redactie in het beheer invulde; zie _Een persoon van de redactie mag zonder Wikipedia-pagina, en `redactie` is de laatste bron van een speler_.

## Een rij in `players` blijft een speler in een seizoen, met een bron en soms zonder positie

- **Datum:** 5 november 2026
- **Besluit:** `players` blijft één rij per speler en seizoen.
  Rijen van dezelfde speler horen bij elkaar door `person_id` (#714).
  Een rij heeft een `source` die zegt hoe volledig de bron was, en een positie die leeg mag zijn.
  - **De bronnen:** de lijst `playerSources` in `packages/db` loopt van volledig naar minder volledig: `selectie` (tabel met de hele selectie), `statistieken` (tabel van wie speelde), `engels` (selectie of transfers op de Engelse Wikipedia), `transfers`, `doelpunten` en `wikidata`.
  - **De migratie:** `0042_add_player_source` maakt `position` leeg-toegestaan en voegt `source` toe, verplicht, met `selectie` als standaard.
    Bestaande rijen krijgen `selectie`: dat zijn ze.
    Ze voegt alleen toe of verruimt, en kan opnieuw draaien.
    Terugdraaien op de host: de kolom `source` weghalen, en `position` weer verplicht maken kan alleen zolang geen rij leeg is.
  - **De pagina's:** een speler zonder positie staat niet in de lijst per positie.
    Wat de site met `source` doet, is aan latere issues (#739 en volgende).
- **Waarom:** de projecteigenaar koos dit op 5 november 2026 uit het onderzoek (#676, keuze a).
  Doelpunten en cijfers wijzen al naar `players`, en `person_id` legt de seizoenen aan elkaar.
  Een bron per rij is nodig om te zeggen hoe volledig een seizoen is.
- **Alternatieven:** een rij per persoon met een tabel voor seizoenen (een grotere migratie die `match_goals` en `player_season_stats` raakt).
  De positie verplicht houden en bij een transfer gokken (een gok is erger dan leeg).
- **Later:** zie _Een speler van ons mist soms in `players`, een speler van de tegenstander is alleen een naam_: `playerSources` heeft sinds 7 november 2026 ook `verslag`.
- **Later:** de oude wedstrijden (1990 tot 2007) maken sinds 8 november 2026 rijen met de bron `verslag` zonder rugnummer, positie, pagina en persoon; zie _Een oude speler is een rij in `players`, nog zonder persoon_.
- **Later:** `playerSources` heeft sinds 10 november 2026 ook `redactie`, voor een speler die de redactie in het beheer toevoegt; zie _Een persoon van de redactie mag zonder Wikipedia-pagina, en `redactie` is de laatste bron van een speler_.
- **Later:** `players` heeft sinds 9 november 2026 ook `country`, de landcode van twee letters van de vlag in de selectietabel (migratie `0054_add_player_country`); zie _Het land van een speler komt als landcode uit de vlag in de selectietabel_ in `importer.md`.
- **Later:** de bron `doelpunten` krijgt sinds 10 november 2026 ook een doelpuntenmaker met een eigen pagina die de import van de wedstrijden als speler maakt; zie _Een doelpuntenmaker met een eigen pagina wordt een speler van het seizoen_ in `importer.md`.

## De volledigheid van de selectie staat in een tabel `squad_completeness`

- **Datum:** 6 november 2026
- **Besluit:** migratie `0043_add_squad_completeness` voegt een tabel toe met het seizoen als sleutel: de kans (0 tot en met 100), het niveau, het aantal spelers, de beste bron, de som van de wedstrijden en de doelpunten van de tabel (leeg als de pagina ze niet had), de controles als JSON en het moment van berekenen (UTC) (#746).
  Een seizoen zonder spelers heeft geen rij.
  - **De migratie:** ze voegt alleen een tabel toe en kan opnieuw draaien.
    De deploy volgt `docs/back-ups.md`: een dump vooraf, zoals bij elke migratie.
  - **Terugdraaien:** de tabel weghalen (`DROP TABLE squad_completeness`) verliest geen gegevens.
    De importer rekent de rijen opnieuw uit `players` en `match_goals`.
    Alleen de som van de tabel komt pas terug bij de volgende lezing van de selectie.
- **Waarom:** de site moet de kans alleen lezen, en de som van de tabel bestaat nergens anders dan tijdens het lezen (zie _De importer berekent de volledigheid en bewaart hem, de site rekent niet_ in `importer.md`).
- **Alternatieven:** kolommen in `squad_imports` (die tabel is de gezondheid van de import, en een seizoen zonder lezing heeft er geen rij).
  De kans bij elk verzoek uit `players` rekenen (de som is dan weg).

## Welke clubs een kop noemt staat in een tabel `item_clubs`

- **Datum:** 6 november 2026
- **Besluit:** migratie `0044_add_item_clubs` voegt een tabel toe met een rij per kop en club: `item_id` (verwijst naar `items`, de rijen gaan weg met de kop) en `club` (de naam zoals `matches.opponent` hem heeft), samen de sleutel, met een index op `club` (#794).
  sc Heerenveen zelf staat er niet in.
  - **De migratie:** ze voegt alleen een tabel toe, begint leeg en kan opnieuw draaien.
    De deploy volgt `docs/back-ups.md`: een dump vooraf, zoals bij elke migratie.
  - **Op acceptatie:** na de deploy draait `import.mjs --item-clubs` één keer, zodat ook de koppen die al in de database staan hun rijen krijgen.
    De volgende uurlijkse import houdt ze bij.
  - **Terugdraaien:** de tabel weghalen (`DROP TABLE item_clubs`) verliest geen gegevens.
    `import:item-clubs` maakt de rijen weer uit de titels.
- **Waarom:** de kaart "Nieuws over <club>" (#777) moet de koppen van een club kunnen opvragen zonder de titels bij elke lading te doorzoeken, en een kop kan meer clubs noemen (zie _Een kop onthoudt welke clubs hij noemt, in een eigen tabel_ in `importer.md`).
- **Alternatieven:** een kolom in `items` (één club per kop).
  Een tabel die naar `clubs.id` verwijst (de importer leest de clubs bij het bewaren van koppen niet, en de naam is wat `matches.opponent` ook heeft).

## Het verslag van een wedstrijd staat in eigen tabellen, en elke minuut staat één keer

- **Datum:** 7 november 2026
- **Besluit:** de opstelling, de wissels, de kaarten en de gemiste strafschoppen van een wedstrijd staan in vijf tabellen, en de assists staan bij de doelpunten (#828).
  - `match_reports`: één rij per wedstrijd, met `status` (`bezig` of `klaar`), `opponent_complete` (de kant van de tegenstander is ook af), `source` (vrije tekst van hoogstens 100 tekens: de naam van wat we overtypen), `saved_by` en `saved_at`.
  - `match_appearances`: één rij per speler in de opstelling of op de bank, voor beide teams: `ours`, `player_id` (alleen voor onze spelers), `name` (altijd gevuld), `shirt_number`, `starter` en `captain`.
    Een speler van de bank die niet inviel, heeft alleen deze rij.
  - `match_substitutions`, `match_cards` en `match_incidents`: wie eruit en erin gaat, een kaart (`geel`, `geel-rood` of `rood`) en een gemiste of gestopte strafschop (`strafschop-gemist` of `strafschop-gestopt`, bij de nemer), elk met minuut en blessuretijd.
    Een soort kost geen tabel.
  - `match_goals` krijgt `appearance_id` (de speler die scoorde) en `assist_appearance_id` (de assist), leeg bij een doelpunt zonder verslag.
  - Er is geen kolom voor de minuten die een speler speelde.
    Ze volgen uit de wissels en de rode kaarten, zodat ze nooit afwijken van de gebeurtenissen.
- **Keuzes bij het bouwen** (7 november 2026):
  - **Wat de database afdwingt:** een wissel, een kaart en een strafschop wijzen met `match_id`, `ours` en de speler naar één rij van `match_appearances` (een samengestelde sleutel), dus naar een speler van dezelfde wedstrijd en hetzelfde team.
    De twee kolommen van `match_goals` zijn gewone foreign keys, omdat `match_goals.ours` het team van het doelpunt is en niet dat van de speler; dat de speler van dezelfde wedstrijd is, controleren de regels (`unknown-player`).
    Een rugnummer staat één keer in een team van een wedstrijd, een speler van ons één keer in een verslag, en een speler gaat één keer eruit en komt één keer binnen.
    Een speler heeft elke soort kaart één keer.
    Een minuut ligt tussen 1 en 120, en blessuretijd (1 tot en met 15) hoort bij 45, 90, 105 of 120.
  - **Wat de database niet kan:** MariaDB staat geen check toe op een kolom die een verwijderde rij op leeg zet (`player_id`, `appearance_id` en `assist_appearance_id`).
    Dat een tegenstander geen `player_id` heeft en dat een assist niet van de scorer is, controleren de regels van het verslag (zie hieronder).
  - **Wat verdwijnt waarmee:** een verslag gaat met zijn wedstrijd weg, de spelers met hun verslag en de gebeurtenissen met hun speler.
    De doelpunten van de wedstrijd blijven, zonder speler.
    Een verwijderde rij in `players` laat de speler in het verslag staan met zijn naam.
  - **De back-up:** de vijf tabellen staan niet in `structureOnlyTables`, want hun rijen zijn ons eigen werk.
  - **De migratie:** `0045_add_match_reports` voegt alleen toe en kan opnieuw draaien.
    Terugdraaien kan zonder gegevens van bestaande tabellen te verliezen: de foreign keys, de indexen en de twee kolommen van `match_goals` weghalen, dan de vijf tabellen.
- **Waarom:** de import en alle pagina's lezen `match_goals` al, en de invoer van de redactie gebruikt die tabel met een markering.
  Een tweede lijst met doelpunten zou op elke plek bijgehouden moeten worden.
  Eén bron per feit houdt een cijfer en de pagina gelijk.
- **Alternatieven:** één tabel met gebeurtenissen met veel lege kolommen (een wissel, een kaart en een doelpunt hebben elk andere velden, en de database kan dan weinig afdwingen); minuten opslaan naast de wissels (twee plekken die uit elkaar kunnen lopen).
- **Later:** zie _De formatie van een team staat in het verslag, en de regel ervoor staat bij de regels van het verslag_ (7 november 2026): #828 liet de formatie buiten het verslag, en dat deed #840 erbij.
  `match_reports` heeft sindsdien `formation_ours` en `formation_opponent`.
- **Later:** zie _De strafschoppenserie van een wedstrijd staat in een eigen tabel, en wordt gecontroleerd tegen de uitslag van de serie_ (7 november 2026): het verslag heeft sindsdien een zesde tabel, `match_shootout_kicks`, met de schoten van de serie.
- **Later:** zie _Een rugnummer mag ontbreken_ (8 november 2026): `match_appearances.shirt_number` mag sinds `0050_make_shirt_number_optional` leeg zijn, en dan telt de sleutel op wedstrijd, team en rugnummer niet voor die spelers.
- **Later:** zie _De minuut van een doelpunt of een gele kaart mag onbekend zijn, die van een rode kaart niet_ (8 november 2026): `minute` van `match_goals` en `match_cards` mag sinds `0051_make_goal_and_card_minute_optional` leeg zijn, en dan ook de blessuretijd.
  De minuut van een wissel en van een gemiste strafschop blijft verplicht, en een minuut ligt dus niet meer bij elke gebeurtenis tussen 1 en 120.

## De regels voor een verslag staan op één plek, in `packages/shared`

- **Datum:** 7 november 2026
- **Besluit:** `checkMatchReport` in `@fansite/shared/match-report` neemt een verslag met de gegevens van de wedstrijd, zonder database, en geeft de fouten en de waarschuwingen terug, elk met een code, de plek en een Nederlandse tekst (#828).
  Het beheer (#829), het plakken (#830) en de pagina (#831) gebruiken dezelfde functie.
  - **De fouten:**
    - een kant die af is, heeft precies 11 spelers in de opstelling, en rugnummers die binnen de kant verschillend zijn;
    - hoogstens één aanvoerder per kant;
    - een wissel haalt iemand eruit die op dat moment op het veld staat (in de opstelling of eerder ingevallen, nog niet gewisseld of van het veld gestuurd), en brengt iemand in van de bank die nog niet speelde;
    - niemand komt twee keer binnen of gaat twee keer eruit;
    - een kaart gaat naar iemand die op het veld staat of op de bank zit; wie een rode of geel-rode kaart kreeg, krijgt er daarna geen meer, en geel-rood volgt op precies één gele kaart;
    - wie scoort, een assist geeft of een strafschop mist, staat op dat moment op het veld; een eigen doelpunt is van een speler van het andere team dan het team dat het doelpunt krijgt;
    - een assist komt van een andere speler uit hetzelfde team als de scorer, en niet bij een strafschop of een eigen doelpunt;
    - een minuut ligt tussen 1 en 90 (45+x en 90+x zijn blessuretijd van een helft), of tussen 91 en 120 als de wedstrijd een verlenging had; de blessuretijd is 1 tot en met 15 minuten;
    - de doelpunten per kant komen samen op de uitslag, op dezelfde manier als het formulier van de wedstrijd dat nu al controleert;
    - alleen een gespeelde wedstrijd heeft een verslag.
      Later gaat dit ook op voor een wedstrijd die nog wordt gespeeld (zie de **Later:**-regel onder dit besluit).
  - **De waarschuwingen** (ze houden "klaar" niet tegen): meer dan vijf wissels van één team in de reguliere tijd, en een kant die af is met een bank van minder dan vijf spelers.
  - **Bezig en klaar:** een verslag met status `bezig` mag fouten hebben, zodat iemand het in meerdere keren kan invullen; alleen de opbouw van de gegevens moet kloppen (`blockingIssues`).
    Status `klaar` kan alleen zonder fouten.
- **Keuzes bij het bouwen** (7 november 2026):
  - Onze kant is altijd af.
    De kant van de tegenstander is af als `opponent_complete` aan staat, en dan telt voor hem alles mee.
  - Een doelpunt heeft een speler die scoorde: altijd voor onze kant, en voor de tegenstander als zijn kant af is.
    De regel staat niet in de lijst van het issue; zonder hem telt een speler te weinig doelpunten in een verslag dat "klaar" heet.
  - Binnen dezelfde minuut maakt het niet uit wat eerst kwam: wie in minuut 60 wordt gewisseld, mag in minuut 60 nog scoren, en wie in minuut 60 binnenkomt ook.
    Blessuretijd van de eerste helft (45+3) komt vóór minuut 46.
  - De regels zijn de lijst hierboven; de codes staan in `packages/shared/src/match-report.ts`.
- **Waarom:** precisie is het doel van deze bron, en een regel die op drie plekken staat, wordt op één ervan vergeten.
- **Alternatieven:** de regels in het beheer en nog eens in de database en de pagina (drie plekken om bij te houden); alles wat kan als check in de database (MariaDB kan een check niet op een kolom die op leeg gaat, en een verslag dat `bezig` is moet fouten mogen hebben).
- **Later:** zie _De strafschoppenserie van een wedstrijd staat in een eigen tabel, en wordt gecontroleerd tegen de uitslag van de serie_ (7 november 2026): de lijst van fouten en waarschuwingen hierboven heeft er sindsdien de regels van de serie bij, en `ReportMatch` de uitslag van de serie.
- **Later:** zie _Een wedstrijd die nog wordt gespeeld blijft "gepland", met een verslag dat `bezig` is_ (8 november 2026): "Alleen een gespeelde wedstrijd heeft een verslag" geldt nog voor een uitgestelde en een afgelaste wedstrijd, maar een wedstrijd met status `scheduled` mag vanaf zijn dag een verslag hebben dat `bezig` is.
  De rest van de regels blijft.

## Minuten gespeeld tellen op de klok, in hele minuten

- **Datum:** 7 november 2026
- **Besluit:** `minutesPlayed` geeft de minuten van een speler (#828).
  Wie begint en niet wordt gewisseld of weggestuurd, speelt 90 minuten (120 bij een verlenging).
  Wie erin of eruit gaat, telt van of tot de minuut op de klok; blessuretijd telt als de laatste minuut van de helft (45+2 is 45, 90+3 is 90).
  Wie in de blessuretijd van de tweede helft binnenkomt, krijgt minstens 1 minuut.
  Wie op de bank bleef, speelde 0 minuten en telt niet als optreden (`playedMatch`).
  - **Een speler die in minuut 90 invalt,** krijgt ook 1 minuut en telt als optreden.
    Dat geldt voor iedereen die binnenkomt: wie binnenkomt, heeft gespeeld.
  - **De totalen per speler** (`readPlayerReportStats`) tellen alleen verslagen met status `klaar` van gespeelde wedstrijden.
    Een eigen doelpunt telt niet als doelpunt van de speler, en een speler die niet meer in `players` staat heeft geen totaal, want zijn rijen wijzen niet meer naar hem.
- **Waarom:** de echte duur van de blessuretijd slaan we niet op, en een cijfer in hele minuten dat iedereen kan narekenen is beter dan een schatting die precies lijkt.
- **Alternatieven:** de blessuretijd meetellen (we kennen het einde niet); wie invalt in de 90e minuut 0 minuten geven (hij staat dan wel in het verslag, maar niet in de optredens).
- **Later:** zie _Gespeelde minuten komen uit één functie in `packages/shared`, en een verslag dat niet af is heeft er geen_ (22 november 2026): `playerMinutes` geeft de minuten alleen voor een verslag dat af is, en de pagina van een wedstrijd gebruikt `minutesPlayed` in plaats van een eigen berekening.

## Een speler van ons mist soms in `players`, een speler van de tegenstander is alleen een naam

- **Datum:** 7 november 2026
- **Besluit:** `match_appearances.player_id` verwijst naar `players` van het seizoen van de wedstrijd (#828).
  `playerSources` krijgt de waarde `verslag`, achteraan de lijst, voor een speler die het beheer toevoegt omdat de selectie van Wikipedia hem nog niet heeft.
  Een speler van de tegenstander krijgt geen rij in `players` of `persons`.
  - **De migratie** zet `verslag` ook in de lijst van `squad_completeness.best_source`, want die kolom gebruikt dezelfde lijst.
    De importer kiest als beste bron de eerste uit de lijst die spelers heeft, dus `verslag` wint nooit van een echte lijst.
    Het plafond van `verslag` in `sourceCeilings` (de kans dat een lijst de hele selectie is) is 30, zoals dat van `doelpunten`: een speler uit een verslag zegt niets over de rest van de selectie.
- **Waarom:** de selectie van Wikipedia loopt achter (zie de volledigheid van de selectie, #745), en een verslag mag daar niet op wachten.
  De tegenstander heeft elk seizoen dezelfde spelers niet, en we tonen geen pagina's of cijfers van hen.
- **Later:** vult de beslissing _Een rij in `players` blijft een speler in een seizoen, met een bron en soms zonder positie_ aan: `playerSources` heeft nu `verslag` als laatste bron.
- **Later:** sinds 10 november 2026 staat `redactie` achter `verslag` in `playerSources`; zie _Een persoon van de redactie mag zonder Wikipedia-pagina, en `redactie` is de laatste bron van een speler_.
- **Later:** `verslag` wint nog steeds nooit van een echte lijst, maar is sinds 9 november 2026 wel de beste bron van een seizoen zonder andere lijst: de import van de oude site bewaart dan een rij in `squad_completeness`, en de kaart Selectie toont die spelers met de zin dat ze uit de verslagen komen (#935); zie _De importer bewaart ook de volledigheid van een seizoen met alleen spelers uit verslagen_ in `importer.md`.
- **Later:** sinds 22 november 2026 kan de rij van een speler van de tegenstander een persoon hebben (`match_appearances.person_id`, #1544): hij krijgt nog steeds geen rij in `players`, maar wel een rij in `persons` als zijn naam bij precies één persoon past; zie _Een regel van de tegenstander in een verslag kan een persoon hebben_.

## Wikipedia houdt de uitslag, het verslag houdt de rest

- **Datum:** 7 november 2026
- **Besluit:** de score, de status en de aftrap blijven van de import van Wikipedia (of van de redactie, zoals nu) (#828).
  De doelpunten van een wedstrijd met een verslag zijn die van het verslag: opslaan van een verslag zet `goals_edited`, zodat de import ze niet overschrijft, en een verschil met Wikipedia gaat naar de redacteuren zoals nu.
  De minuten, basisplaatsen, kaarten, assists en wissels bestaan alleen hier.
  - **Dit issue** legt alleen de tabellen en de lezers; het opslaan van een verslag en het zetten van `goals_edited` zijn voor het beheer (#829).
    De verzonnen wedstrijd van de seed krijgt geen rij in `match_edits`, want de import vervangt de verzonnen wedstrijden bij de eerste lezing.
- **Waarom:** de import en de mail over een afwijking werken al, en een verslag heeft meer precisie dan de lijst van Wikipedia.
  Wikipedia blijft de bron van wat zij wel heeft, met de bronvermelding van de pagina's die haar tonen.
- **Alternatieven:** de doelpunten van Wikipedia houden en die van het verslag erbij (twee lijsten die kunnen afwijken); de uitslag ook uit het verslag halen (de import en de stand per club lezen haar al).

## De formatie van een team staat in het verslag, en de regel ervoor staat bij de regels van het verslag

- **Datum:** 7 november 2026
- **Besluit:** het verslag bewaart per team een formatie, zoals `4-3-3`, in `match_reports.formation_ours` en `match_reports.formation_opponent` (#840).
  Beide mogen leeg zijn: een verslag kan klaar zijn zonder formatie.
  - **Wat een formatie is:** getallen van minstens 1 met een koppelteken ertussen, zonder spaties en zonder koppelteken aan het begin of einde, en de getallen zijn samen tien.
    De projecteigenaar koos tien, de veldspelers zonder de keeper, op 7 november 2026.
    Goed zijn `4-1-2-1-2` en `3-4-2-1`; fout zijn `4-3-4` (elf), `4--3-3`, `4-3-3-` en `4 3 3`.
  - **De regel:** `formationProblem` in `@fansite/shared/match-report` geeft een zin bij een formatie die niet klopt, en niets bij een goede of lege.
    Het formulier, het plakscherm en de regels van het verslag (`checkMatchReport`, voor de pagina van de wedstrijd) gebruiken dezelfde functie.
    `formationChoices` is de lijst met de gebruikelijke formaties.
  - **De database:** twee kolommen `varchar(20)`, leeg toegestaan, en per kolom een check die alleen de vorm vasthoudt (getallen met een koppelteken ertussen).
    Dat de getallen samen tien zijn, is een regel van het verslag en geen check, zoals bij de minuten en de aantallen in #828.
  - **De migratie:** `0047_add_report_formations` voegt alleen toe en kan opnieuw draaien.
    Bestaande verslagen krijgen geen formatie.
    Terugdraaien op de host kan zonder andere gegevens te verliezen: de twee checks en de twee kolommen weghalen, zoals de opmerking in het bestand zegt.
  - **De seed:** het verzonnen verslag heeft `4-3-3` voor sc Heerenveen en `4-4-2` voor de tegenstander.
- **Waarom:** de formatie hoort bij de opstelling van het team en niet bij een speler, en het verslag is de plek waar die ene bron voor de pagina en de cijfers staat.
  Eén functie voor de regel houdt het formulier, het plakscherm en de pagina gelijk.
- **Alternatieven:** de formatie als aparte tabel (een rij per team voor één tekst); elf als som, met de keeper (de projecteigenaar koos tien); de regel in de database als check (MariaDB rekent geen som uit een tekst).

## De strafschoppenserie van een wedstrijd staat in een eigen tabel, en wordt gecontroleerd tegen de uitslag van de serie

- **Datum:** 7 november 2026
- **Besluit:** het verslag bewaart de schoten van een strafschoppenserie in een tabel `match_shootout_kicks` (#844).
  De uitslag van de serie blijft in `penalties_for` en `penalties_against` van de wedstrijd staan, en de regels van het verslag controleren de schoten daartegen.
  - **De serie bepaalt de uitslag niet:** een verslag met een serie is alleen klaar als het aantal raak geschoten ballen per team gelijk is aan de uitslag van de serie.
    De import en alle cijfers lezen die uitslag al, en Wikipedia houdt de uitslag terwijl het verslag de rest houdt.
  - **Een serie is niet verplicht:** een bekerwedstrijd met een uitslag van de serie maar zonder bekende schoten kan toch klaar zijn.
    De pagina toont dan alleen de regel in de kop.
  - **Een schot in een serie is geen doelpunt:** het telt niet bij de doelpunten van de wedstrijd of van de speler, en niet bij de minuten.
    In de statistiek tellen strafschoppen in de serie nergens als doelpunt, en de uitslag van de wedstrijd staat zonder de serie.
- **Keuzes bij het bouwen** (7 november 2026):
  - **De tabel:** één rij per schot, met `match_id`, `ours`, `round` (1 is het eerste schot van elk team), `appearance_id` en `outcome` (`raak`, `naast` of `gestopt`).
    Een team schiet één keer per ronde (`unique` op wedstrijd, team en ronde), en de ronde ligt tussen 1 en 50.
    De speler wijst met `match_id`, `ours` en `appearance_id` naar één rij van `match_appearances`, zoals een kaart.
    De speler mag leeg zijn, voor een tegenstander wiens kant niet af is.
    Een samengestelde sleutel met een lege kolom wordt niet gecontroleerd, dus leeg kan.
    De volgorde waarin de teams schoten, bewaren we niet.
  - **De regels:** `checkMatchReport` en `blockingIssues` krijgen `shootout` in het verslag, en `ReportMatch` krijgt `penaltiesFor` en `penaltiesAgainst`.
    Fouten (alleen bij een verslag met schoten): `shootout-without-score`, `shootout-differs-from-score`, `shootout-rounds-not-in-order`, `shootout-teams-differ`, `shootout-player-twice`, `shootout-kick-without-player`, `shootout-player-other-team` en `unknown-player`.
    Waarschuwing: `shootout-player-not-on-pitch`, voor een speler die aan het einde niet op het veld stond.
    Alleen `unknown-player` is structureel: een verslag dat nog bezig is, mag de andere fouten hebben.
  - **De lezers:** `readMatchReport` en de lezers van de pagina geven `shootout` mee, op volgorde van de rondes en in een ronde ons schot voor dat van de tegenstander.
    De naam van de speler staat bij `appearances` en in `names`, zoals bij de rest van het verslag.
    `readPlayerReportStats` leest de schoten niet.
  - **Opslaan:** het formulier en het plakscherm kennen de serie nog niet (#852), dus een nieuw opslaan van het verslag bewaart de schoten van het oude verslag.
    Een schot wijst naar zijn speler op team en rugnummer, want de rijen van de spelers zijn nieuw; staat het rugnummer er niet meer, dan is het schot zonder speler en zegt de regel dat.
    Het formulier controleert de bewaarde schoten nog niet mee; de lijst met wedstrijden zegt wel "Controleer" bij een verslag dat niet meer klopt.
    **Later:** het formulier kent de serie sinds #852 en schrijft de schoten zelf; zie _De strafschoppenserie staat in het formulier van het verslag, en alleen bij een wedstrijd met een uitslag van de serie_ in `site.md`.
    Het opslaan bewaart de schoten van het oude verslag niet meer.
  - **Verwijderen en de back-up:** het verslag weghalen haalt de schoten mee weg, en een wedstrijd die verdwijnt ook.
    De tabel staat niet in `structureOnlyTables`, want de rijen zijn ons eigen werk.
  - **De migratie:** `0048_add_shootout_kicks` voegt alleen toe en kan opnieuw draaien.
    Terugdraaien kan door de tabel weg te halen; alleen de schoten gaan dan verloren.
  - **De seed:** het tweede verzonnen verslag hoort bij de bekerwedstrijd van de achtste finale, die al een verlenging en een uitslag van de serie had (4–3).
    Het heeft wissels en kaarten tot minuut 120 en tien schoten.
    Een nieuwe verzonnen wedstrijd was niet nodig en had de cijfers van de andere pagina's veranderd.
- **Waarom:** de pagina van een wedstrijd (#848, #850) toont wie schoot en wat er van kwam, en het formulier (#852) moet het kunnen invullen.
  Eén uitslag van de serie, die van de wedstrijd, houdt de import, de cijfers en het verslag gelijk.
- **Alternatieven:** de serie bepaalt de uitslag (minder typen, maar dan bezit het verslag een uitslag die de rest van de site leest); de serie verplicht stellen (dan kan een wedstrijd waarvan we de schoten niet kennen geen verslag krijgen); de schoten in `match_incidents` zetten (een schot heeft een ronde en geen minuut); de volgorde van de teams bewaren (de pagina heeft haar niet nodig).

## De wedstrijden van de oude fansite komen in `matches`, met een eigen bron, zes nieuwe competities en een tabel voor de statistieken

- **Datum:** 7 november 2026
- **Besluit:** de database kan de wedstrijden van 1990 tot 2007 uit de database van de oude fansite bewaren (#873).
  - **Zes nieuwe competities, met de namen van toen:** de lijst `competitions` krijgt `Eerste divisie` (1991/92 en 1992/93), `Champions League` (2000/01), `Europacup II` (1998/99), `UEFA Cup` (2002/03 tot en met 2006/07), `Intertoto Cup` (1995 tot en met 2003) en `Play-offs UEFA Cup` (2005/06, tegen Roda JC en FC Twente).
    De codes zijn gelezen uit de tegenstanders en de data (#875): code 5 is de Intertoto Cup en niet de UEFA Cup, want die wedstrijden zijn in juni en juli.
    Verlenging kan bij elke competitie behalve `Eredivisie` en `Eerste divisie`.
    `statsCompetitions` blijft zoals hij is.
  - **Elke wedstrijd weet uit welke bron hij komt:** `matches.data_source` is `wikipedia` of `oude-fansite`, niet leeg, met `wikipedia` als standaard.
    De import van Wikipedia leest, schrijft en haalt alleen weg waar de bron `wikipedia` is.
    Komt een wedstrijd van Wikipedia op dezelfde sleutel (seizoen, competitie, ronde) als een rij van de oude fansite, dan slaat de import hem over en meldt dat.
  - **Een oude wedstrijd mag een datum zonder tijd hebben:** voor de bron `oude-fansite` mogen `kickoff_at` en `date_text` allebei leeg zijn.
    Voor `wikipedia` blijft de eis staan.
  - **Hoekschoppen, buitenspel en overtredingen staan in een eigen tabel:** `match_statistics` heeft per wedstrijd één rij, alleen als ten minste één van de zes cijfers boven 0 is (0-0-0 betekent in de oude database "niet bekend").
  - **Oefenwedstrijden komen niet in de database.**
    Ze gaan naar een Markdown-bestand (#875).
- **Keuzes bij het bouwen** (8 november 2026):
  - **De migratie:** `0049_add_old_fansite_matches` voegt alleen toe en kan opnieuw draaien.
    Ze haalt de twee checks van `matches` weg en zet ze terug, want beide veranderen.
    Terugdraaien staat in de kop van het bestand.
  - **De statistieken:** de tabel staat niet in `structureOnlyTables`, want deze cijfers staan nergens anders.
    Er is nog geen lezer en geen pagina.
  - **Wat al op de competitie schakelt:** de beheerders-formulieren (`match-form.ts`) laten verlenging toe bij elke competitie behalve de twee competities in de lijst, net als de check.
    De kaarten van Uitslagen (`matchShortcuts.ts`) hebben een eigen anker voor elke nieuwe competitie.
    De namen in de bijschriften van de cijfers (`competitionNames`) en de keuze tussen alle wedstrijden en alleen de competitie laten de nieuwe waarden bewust ongemoeid: de site toont de oude wedstrijden pas na #874.
  - **De andere lezers van de import:** de controle op een lege bekerpagina en de vraag of een seizoen play-offs heeft, tellen alleen wedstrijden van Wikipedia.
- **Waarom:** een wedstrijd heet zoals hij toen heette, want de Europa League bestond nog niet.
  Wikipedia vult later aan wat de oude database mist (#414), en geen van beide imports mag de rijen van de ander wijzigen of weghalen.
  Een datum als "25 augustus 1990" in `date_text` zou een wedstrijd laten lijken alsof de aftrap nog moet worden aangekondigd, terwijl 12 wedstrijden de tijd `00:00` hebben, wat "onbekend" betekent.
  Een eigen tabel houdt `matches` smal, en de import van Wikipedia en de formulieren van de redactie schrijven die tabel zonder dit te weten.
- **Alternatieven:** alles onder een naam "Europees voetbal" zetten (dan verdwijnt het verschil tussen een zomertoernooi en de UEFA Cup); de bron afleiden uit het seizoen (breekt zodra Wikipedia een oud seizoen aanvult); een tekst als "25 augustus 1990" in `date_text` zetten; zes kolommen op `matches`; de cijfers niet bewaren.
- **Later:** sinds 22 december 2026 heeft `match_statistics` een kolom `source` en mogen de zes cijfers leeg zijn, want ook TheStatsAPI vult de tabel (#2344); zie _De statistieken per wedstrijd staan in `match_statistics`, met een kolom voor de bron_.
  Bij de bron `Oude fansite` betekent 0-0-0 nog steeds "niet bekend".

## Een rugnummer mag ontbreken

- **Datum:** 8 november 2026
- **Besluit:** `match_appearances.shirt_number` mag leeg zijn (#871).
  De oude fansite bewaarde geen rugnummers, en een verzonnen nummer zet een onwaarheid in de database.
  - **De opslag:** de kolom is niet meer verplicht, en de migratie `0050_make_shirt_number_optional` verandert alleen dat.
    De sleutel op wedstrijd, team en rugnummer blijft: MariaDB telt lege waarden niet als gelijk, dus een team kan meer spelers zonder nummer hebben, en twee spelers met hetzelfde nummer blijven onmogelijk.
    De check van 1 tot en met 99 laat een leeg nummer door.
    Terugdraaien kan alleen als geen rij een leeg nummer heeft; de migratie zegt hoe, en kan opnieuw draaien.
  - **De regels:** `shirtNumber` van een speler is `number | null` in `@fansite/shared/match-report`.
    `shirt-number-out-of-range` en `shirt-number-twice` slaan een leeg nummer over, en een leeg nummer geeft geen fout of waarschuwing.
  - **Het formulier:** een leeg veld geeft de speler van de selectie zijn eigen nummer, en iedereen anders geen nummer.
    Een verkeerd nummer (geen getal, 0 of boven 99) blijft een fout.
    Het plakscherm leest een regel onder `Opstelling` of `Bank` zonder getal vooraan als een speler zonder rugnummer.
    Een speler zonder rugnummer heeft in de rest van de tekst en in de serie van strafschoppen zijn naam als aanwijzing.
  - **De pagina:** het vlak van de speler (`PlayerDisc`) blijft, zonder cijfer, met hetzelfde contrast.
    De zin voor een schermlezer heeft de naam en niets over het rugnummer, en de lijst onder het veld heeft geen kolom voor rugnummers als niemand er een heeft.
  - **Een beperking:** een speler van de selectie met een eigen rugnummer die in een bewaard verslag geen nummer heeft, krijgt bij het opnieuw opslaan het nummer van de selectie.
    Het formulier kan geen leeg nummer onderscheiden van het nummer van de selectie.
  - **De seed:** het tweede verzonnen verslag heeft vier spelers van ons zonder rugnummer, twee in de basis en twee op de bank, zodat de pagina, de toegankelijkheidscontrole en de screenshots het tonen.
- **Waarom:** de opstellingen in de database van de oude fansite (566 wedstrijden) hebben geen rugnummers, en een verslag eiste er een voor elke speler.
  Zo kunnen ze later zonder verzonnen nummers worden geïmporteerd (#879).
- **Alternatieven:** de nummers verzinnen, bijvoorbeeld de volgorde in de opstelling; de oude opstellingen niet importeren.
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ in `designsysteem.md` (30 november 2026): die lijst is er alleen nog voor een team dat niet op het veld staat.

## De minuut van een doelpunt of een gele kaart mag onbekend zijn, die van een rode kaart niet

- **Datum:** 8 november 2026
- **Besluit:** de minuut van een doelpunt en van een gele kaart mag leeg zijn (#872).
  De oude fansite kende de minuut van 4 van de 1.771 doelpunten, 793 van de 1.386 gele kaarten en 8 van de 88 rode en geel-rode kaarten niet, en een verzonnen minuut zet een onwaarheid in de database.
  Een rode of geel-rode kaart bepaalt de speelminuten van een speler, dus daarvan blijft de minuut verplicht.
  - **De opslag:** `minute` van `match_goals` en `match_cards` is niet meer verplicht (migratie `0051_make_goal_and_card_minute_optional`).
    De check van 1 tot en met 120 laat een lege minuut door, omdat een check alleen faalt op onwaar.
    Drie checks komen erbij of veranderen: blessuretijd hoort alleen bij een minuut (`match_goals_stoppage_needs_minute`, en `match_cards_stoppage_range` voor een kaart), en een kaart die niet geel is, heeft een minuut (`match_cards_red_needs_minute`).
    Een wissel, een gemiste strafschop en een schot van de serie houden hun verplichte minuut.
    Terugdraaien kan alleen als geen doelpunt of kaart een lege minuut heeft; de migratie zegt hoe, en kan opnieuw draaien.
  - **De regels:** in `@fansite/shared/match-report` is de minuut van een doelpunt en van een kaart `number | null`.
    `checkTime` slaat een lege minuut over, en de regels die de klok nodig hebben slaan zo'n gebeurtenis over: een kaart na het verlaten van het veld, een speler of een assist die niet op het veld staat.
    Een gele kaart zonder minuut telt als eerder dan de geel-rode kaart van dezelfde speler.
    Een rode of geel-rode kaart zonder minuut is de fout `red-card-without-minute`, en blessuretijd zonder minuut is `stoppage-without-minute`.
    Beide kan de database niet opslaan, dus ze houden ook een verslag dat `bezig` is tegen (`unstorable`).
    `minutesPlayed` leest alleen wissels en rode kaarten, en verandert niet.
  - **De volgorde:** een doelpunt en een kaart zonder minuut staan na die met een minuut, in de volgorde van `id`.
    Dat geldt voor `readMatchReport`, de doelpuntenlijsten en de wedstrijdpagina.
  - **De pagina van de wedstrijd:** de tijdlijn heeft een blok _Minuut onbekend_ onder de helften, alleen als een gebeurtenis het nodig heeft, met een streepje in plaats van de minuut.
    Een schermlezer slaat het streepje over en hoort het team, de soort gebeurtenis en de speler.
    De lijst van doelpuntenmakers, de regel van een speler op het veld en de wissels laten de minuut weg.
    De balk van het wedstrijdverloop komt niet, want een doelpunt zonder plek haalt de uitslag niet.
    Een doelpunt zonder minuut telt wel mee voor de uitslag, de topscorers, de hattricks en de strafschoppen.
  - **De statistieken:** de tellingen per kwartier, de late doelpunten en het vroegste en laatste doelpunt slaan een doelpunt zonder minuut over, zoals ze al een minuut deden die niet gespeeld kan worden (0).
    Het verloop van de wedstrijd (wie scoorde eerst, de stand bij de rust) en een wedstrijd waarin we terugkwamen, hebben de volgorde van de doelpunten nodig, dus een wedstrijd met zo'n doelpunt telt daar niet mee.
  - **Het beheer:** het formulier van een wedstrijd en dat van een verslag laten de minuut van een doelpunt en van een gele kaart leeg, en bewaren hem als leeg.
    Het formulier van het verslag vraagt wel een minuut voor een rode of geel-rode kaart, een wissel en een gemiste strafschop.
    Het plakscherm leest een vraagteken als minuut, zoals `? geel Jansen`.
    De voorvertoning toont zo'n doelpunt en zo'n kaart in het blok _Minuut onbekend_.
    `before_goals` in `match_edits` neemt de lege minuut mee.
  - **De seed:** het tweede verzonnen verslag, de bekerwedstrijd in de achtste finale, heeft een gele kaart van de tegenstander en een doelpunt van de tegenstander zonder minuut.
- **Waarom:** de import van de oude wedstrijden (#878 en #879) hoeft zo niets te verzinnen, en de kaarten per speler kloppen.
  Een rode kaart zonder minuut zou de speelminuten van een speler onbekend maken.
- **Alternatieven:** kaarten zonder minuut overslaan (verliest 793 gele kaarten, dus de kaarten per speler kloppen niet); minuut 1 of 0 als plaatsvervanger (valse gegevens); de balk van het wedstrijdverloop toch tonen met de doelpunten die een minuut hebben (de balk zou niet bij de uitslag passen); een doelpunt zonder minuut in de tweede helft zetten (dat zegt iets wat niemand weet).
- **Later:** zie _Een wedstrijd telt in Doelpunten per kwartier pas als van elk doelpunt de minuut bekend is_ in `redactie.md` (30 november 2026): de tellingen per kwartier en de late doelpunten slaan de hele wedstrijd over, niet alleen het doelpunt.

## Een oude speler is een rij in `players`, nog zonder persoon

- **Datum:** 7 november 2026
- **Besluit:** voor elke speler van ons die in een doelpunt, een assist (met een code) of een opstelling van de oude wedstrijden voorkomt, zoekt of maakt de import één rij in `players` voor het seizoen van de wedstrijd (#878).
  De sleutel is seizoen en naam.
  De rij heeft de bron `verslag`, `in_squad` waar en `left_squad_at` leeg (zoals een afgelopen seizoen bij `import-past-squad`), en geen rugnummer, positie, `wikipedia_page` en `person_id`.
  Het koppelen aan een persoon (een Wikipedia-titel, met de geboortedatum uit de oude tabel `speler` om spelers met dezelfde naam uit elkaar te houden) is een apart issue na dit werk.
  - **De naam** is voornaam, tussenvoegsel en achternaam uit het bestand, met enkele spaties.
    `search_term` is tussenvoegsel plus achternaam (`van Aken`), zoals bij Wikipedia.
  - **Een rij die er al is** voor dat seizoen en die naam (zonder accenten en hoofdletters), van welke bron ook, wordt gebruikt zoals ze is.
    De stap wijzigt nooit een bestaande rij, dus een speler uit de selectie van Wikipedia houdt zijn positie, rugnummer en pagina.
  - **Een code zonder rij in de oude tabel `speler`** in de vorm `voornaam.achternaam` (`ivan.tzvekov`) wordt een speler met de naam uit de code (`Ivan Tzvekov`) en staat als regel in het logboek, voor het controleverslag (#880).
  - **Een code met een spatie** (`X. Alberts`) is de naam van een speler van de tegenstander, die de oude redactie in het veld voor de code typte.
    Zo iemand krijgt geen rij.
  - **Een assist met een gewone naam** (`Dennis de Nooijer`) maakt in deze stap geen speler: het bestand zegt niet of het een speler van ons of van de tegenstander is.
    Dat doet #879 met de opstellingen.
    De kaarten maken ook geen spelers, want elke speler met een kaart staat in een opstelling en de coach is geen speler.
- **Waarom:** doelpunten, kaarten en minuten hangen dan aan een speler van ons, terwijl `persons` een echte Wikipedia-pagina vraagt (`wikipedia_page` is verplicht en uniek).
  De stap maakt 427 rijen voor 17 seizoenen.
  - **Later:** de stap `personen` koppelt die rijen sinds 9 november 2026 aan een persoon, maar zonder geboortedatum uit de oude tabel; zie _De spelers van de oude fansite worden alleen bij zekerheid personen_ in `importer.md`.
- **Alternatieven:** alleen namen (niets over eigen spelers uit 1990 tot 2007 is dan per speler te tellen); `persons` met een verzonnen titel.

## Een persoon krijgt het Q-nummer en het paginanummer van het Nederlandse artikel

- **Datum:** 8 november 2026
- **Besluit:** `persons` krijgt `wikidata_id` (uniek, leeg toegestaan) en `wikipedia_page_id`, beide leeg tot de importer de persoon uit Wikidata heeft gelezen (#898).
  De titel blijft de sleutel voor de import.
  Twee personen met hetzelfde Q-nummer kunnen niet: de eerste houdt het, de tweede blijft leeg en de run waarschuwt.
- **Waarom:** het Q-nummer is de stabiele sleutel naar Wikidata en over talen heen, en het paginanummer komt uit hetzelfde verzoek.
- **Alternatieven:** alleen het Q-nummer; alleen het paginanummer (geeft geen weg naar Wikidata).

## Meer waarden staan in een tabel, labels in `wikidata_items`

- **Datum:** 8 november 2026
- **Besluit:** nationaliteiten en posities staan in `person_nationalities` en `person_positions`, elk met `person_id`, `item_id` en `position` (de volgorde van Wikidata, vanaf 0), en gaan weg met hun persoon.
  De namen van landen, plaatsen en posities staan één keer in `wikidata_items` (het Q-nummer en het label), en `persons.birth_place_id` wijst daarheen.
  De migratie `0052_add_wikidata_to_persons` voegt alleen toe en kan opnieuw draaien.
- **Waarom:** je kunt zo filteren ("alle Nederlanders") zonder JSON te lezen, en de API van Wikidata, die labels van meerdere items tegelijk geeft, is geweigerd.
- **Nadeel:** een label wordt niet ververst; een land dat van naam verandert, houdt zijn oude naam tot iemand de rij aanpast.
- **Alternatieven:** een JSON-kolom (korter, maar niet te doorzoeken).

## Een geboortedatum heeft een precisie

- **Datum:** 8 november 2026
- **Besluit:** `birth_date` heeft `birth_date_precision` (`day`, `month` of `year`) naast zich.
  Bij een maand of een jaar staat de eerste van die maand of van dat jaar in `birth_date`.
  De datum van een levende speler is een persoonsgegeven: hij blijft in de database en de site toont hem pas na een eigen besluit.
- **Waarom:** Wikidata kent bij oudere spelers soms alleen het jaar, en 1 januari zou een verzonnen dag zijn.
- **Alternatieven:** een jaarkolom naast de datum.
- **Later:** sinds 11 november 2026 toont de pagina van een speler alleen het geboortejaar (#1079); zie _De pagina toont het geboortejaar en de geboorteplaats, niet de geboortedatum_ in `site.md`.

## Een wedstrijd die nog wordt gespeeld blijft "gepland", met een verslag dat `bezig` is

- **Datum:** 8 november 2026
- **Besluit:** een wedstrijd met een verslag dat nog wordt ingevuld terwijl hij wordt gespeeld, blijft `scheduled` in `matches`, zonder uitslag (#906).
  - **Wanneer:** vanaf de dag van de wedstrijd (Nederlandse tijd) mag een wedstrijd met status `scheduled` een verslag hebben, tot hij `played` is (`mayHaveReport` in `@fansite/db/match-reports`).
    Voor een wedstrijd van een latere dag, een uitgestelde en een afgelaste wedstrijd blijft het zoals het was.
  - **De regels:** `checkMatchReport` laat voor een `scheduled` wedstrijd de regel "alleen een gespeelde wedstrijd" los.
    Een verslag dat `klaar` is, krijgt daar de fout `match-not-finished` ("De wedstrijd is nog niet afgelopen"), die niet structureel is, dus het verslag wordt als `bezig` bewaard.
    De regel dat de doelpunten optellen tot de uitslag telt pas als de wedstrijd een uitslag heeft, zoals hij al deed (zonder uitslag slaat hij over).
  - **De doelpunten** van zo'n wedstrijd staan in `match_goals`, gemarkeerd als die van de redactie (`goals_edited`), maar tellen nergens mee: `withGoals` in `queries.ts` leest alleen de doelpunten van een gespeelde wedstrijd, en `readPlayerReportStats` en `findReportGoalDifferences` namen al alleen gespeelde wedstrijden.
    De lijsten, de topscorers, de standen en de cijfers veranderen dus niet door een tussenstand.
  - **Wanneer "Live":** `phaseOf` zegt `live` vanaf de aftrap (zonder bekende aftrap: vanaf de dag), en `upcoming` ervoor.
    Een wedstrijd met status `played` heeft geen fase, ook niet met een verslag dat `bezig` is.
  - **De knop "Wedstrijd afgelopen"** (`finishMatch` in `apps/site/src/beheer/match-reports.ts`) zet de uitslag uit de bevestigde stand, de status op `played` en `result_set_at` op het moment, als invoer van de redactie (`result_edited` in `match_edits`) met een regel `match.edit` in het logboek.
    Het verslag blijft `bezig`.
    Is de wedstrijd al `played` (de import was eerst), dan schrijft de knop niets.
  - **Geen migratie:** de tabellen hadden niets dat een verslag aan de status koppelde.
- **Waarom:** een tussenstand in `matches` komt in elke lijst en elk cijfer, en de import van Wikipedia zou na elk doelpunt een verschil melden.
  De uitslag uit de doelpunten van het verslag is de eindstand die bezoekers meteen willen zien, en de import loopt uren tot dagen achter.
- **Alternatieven:** de wedstrijd meteen op `played` zetten met een lopende uitslag; de eindstand zelf intikken in plaats van uit de doelpunten te nemen; een eigen kolom `live` of een eigen tabel voor een lopende stand (meer om bij te houden, en de import kent hem niet).

## Een persoon van de redactie mag zonder Wikipedia-pagina, en `redactie` is de laatste bron van een speler

- **Datum:** 10 november 2026
- **Besluit:** `persons.wikipedia_page` mag leeg zijn, voor een persoon die de redactie in het beheer maakt voor een speler zonder artikel (#1020).
  Zo'n persoon heeft alleen een naam, met `name_source` `redactie`, en geen rij in `person_pages`.
  - **De bronnen:** `playerSources` krijgt `redactie`, achteraan de lijst, en `personNameSources` krijgt `redactie`.
    De importer kiest als beste bron de eerste uit de lijst die spelers heeft, dus `redactie` wint nooit van een lijst van Wikipedia of van `verslag`.
    Het plafond van `redactie` in `sourceCeilings` is 30, zoals dat van `verslag`.
  - **De importer:** wat hij per titel leest, slaat een persoon zonder titel over: `createPersonBook`, `personNamesBySource`, `personsToRead` en `similarPersons`.
    Hij vraagt Wikidata dus nooit naar zo'n persoon.
  - **Eén weg naar een persoon:** het beheer maakt en vindt een persoon met `findOrAddEditorsPerson` in `@fansite/db/persons`, dat voor een titel `createPersonBook` gebruikt.
    Een titel die al bij een persoon hoort, maakt dus geen tweede persoon.
  - **Het logboek:** `audit_log.action` krijgt `player.add`, `player.edit` en `player.remove`, met het nummer van de speler in `item_id`.
  - **De migratie:** `0061_add_players_of_the_editors` verruimt alleen en kan opnieuw draaien.
    De unieke sleutel op `wikipedia_page` blijft: MariaDB laat onder zo'n sleutel meer dan één lege waarde toe.
    Terugdraaien kan zolang geen rij een nieuwe waarde of een lege titel heeft; de opdrachten om dat te tellen staan bovenaan het bestand.
- **Waarom:** de projecteigenaar besloot op 9 november 2026 dat de redactie een speler zonder pagina kan toevoegen, met een persoon eronder (#1020).
  De titel was tot nu toe de sleutel van een persoon, en een speler zonder artikel heeft er geen.
  Met `redactie` achteraan blijft de kaart Selectie doen wat ze deed: spelers uit de verslagen verbergt ze alleen als een betere bron het seizoen heeft.
- **Nadeel:** code die een persoon bij zijn titel zoekt, moet een lege titel overslaan.
  Vult de redactie een titel in die een doorverwijzing is, dan kan de importer later een tweede persoon maken voor het echte artikel; samenvoegen kan met #1027.
- **Alternatieven:** de naam als titel bewaren, zoals bij een rode link (de importer zou bij Wikidata het artikel van een naamgenoot lezen).
  Een eigen tabel voor personen van de redactie (twee soorten personen, en `players.person_id` zou naar twee tabellen moeten wijzen).
  `redactie` vóór `verslag` in de lijst (een seizoen met spelers uit de verslagen en één speler van de redactie zou op de kaart alleen die ene tonen).

## De kopie van acceptatie krijgt haar verzonnen adressen al op de host

- **Datum:** 10 november 2026
- **Besluit:** `backup.mjs export` stuurt een dump over SSH naar de lokale database, met verzonnen adressen in `admin_users` en zonder rijen in de tabellen met sessies, inloglinks, inlogpogingen, bezoekers en discussies.
  - Een lijst in `packages/db/src/export-plan.ts` zegt van elke tabel van het schema wat de export ermee doet, en een test vergelijkt de lijst met het schema.
  - De export vraagt `mysqldump` om elke tabel bij naam, en stopt als de database een tabel heeft die niet in de lijst staat of als `admin_users` een kolom heeft die de lijst niet kent.
  - De rijen van `admin_users` schrijft de export zelf, uit een query die om het verzonnen adres vraagt; het echte adres leest hij niet.
- **Waarom:** zo komt geen echt adres op de computer van de projecteigenaar, ook niet even.
  Er is geen tussenbestand dat kan blijven liggen of per ongeluk in een commit of een screenshot belandt.
  Een lijst van wat wel mee mag, faalt veilig: een tabel die niemand heeft bekeken, houdt de export tegen in plaats van dat ze meegaat.
- **Alternatieven:** de laatste nachtelijke dump downloaden, laden, de adressen lokaal vervangen en het bestand weghalen.
  Dat is eenvoudiger, maar de echte adressen staan dan even op de schijf.
  Of een lijst van wat niet mee mag, zoals bij de nachtelijke dump (een nieuwe tabel met persoonsgegevens gaat dan mee tot iemand eraan denkt).
- **Later:** sinds _De kopie van acceptatie bevat geen accounts van supporters_ (20 november 2026) komen ook `supporters`, `supporter_sessions`, `supporter_login_links`, `supporter_login_attempts` en `supporter_email_changes` zonder rijen in de kopie.

## Alleen de projecteigenaar haalt de kopie op

- **Datum:** 10 november 2026
- **Besluit:** `pnpm db:pull-acceptance` draait de projecteigenaar.
  Agents bevragen de kopie alleen, noemen haar leeftijd en vragen om een nieuwe als ze te oud is.
- **Waarom:** de opdracht gebruikt de SSH-sleutel van de host, en agents hebben geen toegang tot de host.
- **Alternatieven:** agents laten verversen; dat is sneller, maar geeft ze toegang tot de host.

## De kopie heeft één verzonnen account om lokaal in te loggen

- **Datum:** 10 november 2026
- **Besluit:** de opdracht zet `beheer@example.test` met de rol `beheerder` in de kopie.
- **Waarom:** dan kun je het beheer op echte gegevens bekijken zonder een echt adres.
- **Alternatieven:** alleen query's, zonder inloggen; met `admin:create` zelf een account maken.
- **Later:** zie _Het beheer kent drie rollen: eigenaar, redacteur en auteur_ in `site.md` (12 november 2026): het account heeft nu de rol `owner` en de voornaam Lokaal, en de export geeft elk account de voornaam `Account <id>`.

## De kopie heet `fansite_acc`, en geen werkmap mag die naam krijgen

- **Datum:** 10 november 2026
- **Besluit:** de lokale database heet `fansite_acc`.
  `scripts/worktree-env.js` weigert een werkmap die op die naam uitkomt, en `pnpm worktree:db:drop` laat haar staan.
  De opdracht laadt alleen in `fansite_acc`, en alleen op een server op de eigen computer.
- **Waarom:** de naam past bij de andere databases.
  Een werkmap met de naam `acc` zou anders de kopie als testdatabase gebruiken en leegmaken.
- **Alternatieven:** een naam buiten het voorvoegsel `fansite_`, zoals `acceptance_copy`.

## De tijd van de kopie staat in de kopie zelf

- **Datum:** 10 november 2026
- **Besluit:** een kleine tabel buiten het schema van de site, `acceptance_copy`, bewaart de tijd van de dump en van het laden, in UTC, en de opdracht toont die.
  De export schrijft de tabel als laatste, met daarna de regel `-- Export completed`; zonder die regel weigert de opdracht de kopie en haalt hij haar weg.
- **Waarom:** elke sessie die de kopie bevraagt, leest dan hoe oud de gegevens zijn, zonder een bestand ernaast.
  Een dump die halverwege stopt, mag niet op een hele kopie lijken.
- **Alternatieven:** een bestand naast de repository; alleen de uitvoer van de opdracht.

## De kopie laadt met de client uit de container van Docker

- **Datum:** 10 november 2026
- **Besluit:** `pnpm db:pull-acceptance` geeft de dump aan `mariadb` in de container van `docker compose`, tenzij `MYSQL_COMMAND` een eigen client noemt.
  Daarna leest de opdracht de tabel `acceptance_copy` terug uit de database van `DATABASE_URL`, en stopt hij als die er niet is.
- **Waarom:** de computer van de projecteigenaar heeft geen `mysql` of `mariadb`, en de container is er al voor de lokale database.
  De controle achteraf vangt een client die in een andere server laadt.
- **Alternatieven:** een client laten installeren (een stap meer voor één opdracht); de dump zelf in statements knippen en met `mysql2` laden (een eigen parser voor wat de client al kan).

## Het vorige rugnummer en de dag van de wissel zijn twee kolommen met een controle

- **Datum:** 11 november 2026
- **Besluit:** migratie `0070_add_previous_shirt_number` voegt `players.previous_shirt_number` en `players.shirt_number_from` toe (#1076).
  Beide zijn leeg voor elke rij die er al is.
  Een controle in de database eist dat ze allebei ingevuld of allebei leeg zijn, en dat het vorige nummer van 1 tot en met 99 is.
  De migratie voegt alleen toe en kan opnieuw draaien (`IF NOT EXISTS`).
- **Waarom:** een nummer zonder dag, of een dag zonder nummer, zegt niets, en de database is de laatste plek waar dat kan worden tegengehouden.
  Een bestaande database met gegevens verandert niet: geen rij krijgt een waarde.
- **Alternatieven:** de paring alleen in het formulier controleren (de importer en de seed omzeilen het); een eigen tabel met nummers per periode (zie _De selectie onthoudt één vorig rugnummer met de datum van de wissel_ in `site.md`).

## Een persoon heeft een kant, die alleen de redactie zet

- **Datum:** 13 november 2026
- **Besluit:** `persons.side` (#1194) heeft de waarden `links`, `midden` en `rechts`, en is leeg zolang niemand het zei.
  Het is de kant waar de persoon meestal speelde, gezien in de richting van de aanval, in elk seizoen.
  De kolom staat bij de persoon, zoals de linie, en niet bij `players`: een speler heeft in elk seizoen een rij, en zijn kant verandert niet per seizoen.
  Er is geen bron erbij: alleen de redactie zet hem, in het formulier van de persoon of met de quiz, en geen import leest of vervangt hem.
  Bij het samenvoegen van twee personen houdt de blijvende persoon zijn kant, en anders krijgt hij die van de andere.
  De migratie `0075_add_person_side` is herhaalbaar: `ADD COLUMN IF NOT EXISTS`.
  Terugdraaien op de host: `ALTER TABLE persons DROP COLUMN side`; de kanten die de redactie gaf, zijn dan weg.
- **Waarom:** met een kant per persoon kunnen we later de opstellingen van de oude fansite verbeteren, waar links en rechts niet te vertrouwen zijn.
  Een bron is niet nodig, want de importer schrijft de kolom nooit.
- **Alternatieven:** de kolom bij `players` (zoals het issue zei: een kant per seizoen die niemand nodig heeft, en een quiz die elke speler per seizoen vraagt); een kant per linie (een persoon met twee kanten komt zelden voor); een positie in tekst zoals "linksback" (dubbelt de linie).

## Een club heeft één land, uit Wikidata of van de redactie

- **Datum:** 15 november 2026
- **Besluit:** elke club krijgt één land, als landcode van twee letters uit `@fansite/shared/countries`, met een bron: `manual` of `wikidata` (#1264, onderdeel van #1229).
  Het is het land van nu, niet van het moment van de wedstrijd.
  Een club waarvan Wikidata geen land geeft dat in de lijst staat, zoals een staat die niet meer bestaat, blijft zonder land en komt op de lijst van de redactie.
  - **De kolommen:** de migratie `0076_add_club_country` geeft `clubs` de kolommen `wikidata_id` (uniek, leeg toegestaan), `country`, `country_source` (`manual` of `wikidata`, leeg als er geen land is), `country_item_id` en `wikidata_read_at`.
    De laatste twee zijn erbij gekomen zodat een club één keer wordt gelezen en de waarschuwing voor een onbekend land bij elke run uit de database komt, zonder verzoek: `country_item_id` is het land van het item zoals Wikidata het gaf, ook als het niet in de lijst staat, en verwijst naar `wikidata_items`.
  - **Dezelfde opzet als bij personen:** de bron heeft een eigen lijst waarden (`clubCountrySources`), en `refreshClubCountries` in `packages/db/src/clubs.ts` vult het land zoals `refreshPersonCountries`.
  - **De migratie** voegt alleen toe en kan opnieuw draaien (`IF NOT EXISTS`).
    Terugdraaien op de host staat als opmerking bovenaan het bestand; de landen die de redactie gaf, zijn dan weg.
- **Waarom:** het land van een persoon werkt al zo, en de redactie kan het verbeteren (#1265).
  Het land van nu is genoeg voor de vraag "tegen welke landen speelden we", en een land met data per club is veel werk voor een handvol wedstrijden.
- **Alternatieven:** het land op het moment van de wedstrijd (codes voor staten die niet meer bestaan en een land met data per club); alleen de clubs van de Europese wedstrijden (de opzoeking gaat toch per club); alleen handmatig, zonder import; `wikidata_read_at` en `country_item_id` weglaten (dan vraagt elke run opnieuw om elke club zonder land).
- **Namen en vlaggen:** zoals bij personen, met de bestaande vlag en de Nederlandse landnaam als alt-tekst.
  Engeland, Wales en Schotland blijven samen "Verenigd Koninkrijk" (`GB`), omdat we alleen codes van ISO bewaren.
  Een eigen keuze voor de vier landen van het Verenigd Koninkrijk is een apart besluit als de redactie dat wil.
- **Later:** Engeland, Wales, Schotland en Noord-Ierland zijn sinds #1277 landen van een eigen, met de codes `GB-ENG`, `GB-WLS`, `GB-SCT` en `GB-NIR`; een landcode is dus twee letters of `GB-` met drie letters, en de kolommen zijn `varchar(6)` (zie _Engeland, Wales, Schotland en Noord-Ierland zijn landen van een eigen, met ISO 3166-2_).
  `GB` blijft Verenigd Koninkrijk, voor een club of persoon die we niet kunnen splitsen.
- **De kaart:** per land de wedstrijden, winst, gelijk en verlies en de doelpunten, met de wedstrijden zonder bekend land onderaan; zie #1266.

## Engeland, Wales, Schotland en Noord-Ierland zijn landen van een eigen, met ISO 3166-2

- **Datum:** 15 november 2026
- **Besluit:** `countryCodes` in `@fansite/shared/countries` krijgt `GB-ENG`, `GB-WLS`, `GB-SCT` en `GB-NIR`, de codes van ISO 3166-2 en van flag-icons (#1277).
  `GB` blijft in de lijst voor een club of persoon die we niet kunnen splitsen.
  Elke kolom `country` (`clubs`, `persons`, `players` en `player_list_titles`) wordt `varchar(6)`, in de migratie `0078_widen_country_codes`.
  Die verbreedt alleen, verandert geen waarde en kan opnieuw draaien; terugdraaien op de host staat als opmerking bovenaan het bestand.
  Elke plek die een code leest of kiest (`isCountryCode`, de keuze in het beheer, de filters en de kaarten) werkt met de langere vorm.
  Alle vier horen bij Europa in `continents.ts`.
- **Personen:** een persoon krijgt dezelfde codes.
  Het land van een persoon is het land waarvoor hij uitkomt of waar zijn nationaliteit op wijst; de redactie kiest het in het beheer, en de importer doet een voorstel (#1278).
  `manual` blijft altijd staan.
- **Vlaggen en namen:** de vlaggen `gb-eng`, `gb-wls`, `gb-sct` en `gb-nir` uit flag-icons 7.6.0 (MIT, dezelfde bron als de andere vlaggen) staan als SVG-tekst in `flags.ts`.
  Engeland en Schotland zijn de echte vlag.
  Wales en Noord-Ierland zijn te zwaar (een draak, een wapen) en staan bij de vereenvoudigde vlaggen, zoals Spanje en Servië.
  De namen zijn Engeland, Wales, Schotland en Noord-Ierland.
  De runtime (`Intl.DisplayNames`) kent die codes niet, dus de keuze in het beheer en de logregels nemen de naam van `flags.ts` voor een code met een streepje (`regionName` in `apps/site/src/beheer/countries.ts`).
- **Waarom:** het zijn echte codes, zonder een eigen verzinsel dat later botst, en een supporter noemt de vier landen apart.
- **Alternatieven:** eigen codes van twee letters naast `XK` (geen migratie, maar verzonnen); alles `GB` laten (de eigenaar wil ze gescheiden); de codes als tekst in een kader (de vlag is er, en supporters herkennen die).

## Een stadion is het fysieke veld, en alleen dat

- **Datum:** 16 november 2026
- **Besluit:** een stadion is het veld zelf, en een stadion is een rij in `stadiums` (#1297, uit de reeks van #1300).
  Verhuist een club, dan is het nieuwe veld een nieuw stadion.
  Krijgt een stadion een andere naam, dan krijgt het een naam erbij in `stadium_names`.
  sc Heerenveen speelde in Sportpark Noord, dat in 1986 Abe Lenstra Stadion werd, en verhuisde op 20 augustus 1994 naar een nieuw stadion dat dezelfde naam hield.
  ADO Den Haag verhuisde van het Zuiderpark naar een nieuw veld, dat om de paar jaar een sponsornaam kreeg.
- **Waarom:** naam, plek en gebruikende club veranderen los van elkaar.
- **Alternatieven:** een stadion als naam met een periode per club, zoals `club_stadiums` dat doet, die geen verhuizing van een gelijknamig stadion kan uitdrukken.
- **Later:** `club_stadiums` bleef zoals hij was tot #1301; zie _De tabel `club_stadiums` gaat weg, en de naam van de dag komt uit `stadium_names`_ (16 november 2026).

## Een naam van een stadion is niet uniek, en een wedstrijd wordt gekoppeld met naam, dag en thuisclub

- **Datum:** 16 november 2026
- **Besluit:** twee stadions kunnen dezelfde naam hebben gehad, op andere perioden.
  Een wedstrijd met alleen een naam in de bron wordt aan een stadion gekoppeld met de naam, de dag van de wedstrijd en de thuisclub samen (`findStadium` in `@fansite/db/stadiums`).
  Geeft dat geen zekere uitkomst, dan blijft de wedstrijd zonder stadion en staat hij op de pagina Kwaliteit van het beheer: de kolom Gegevens telt hem als een gat naast een ontbrekende stadionnaam.
  Een kolom van zichzelf paste niet: met acht kolommen is de tabel op een telefoon van 320 pixels 18 pixels te breed.
- **Waarom:** "Abe Lenstra Stadion" op een wedstrijd van 1992 is een ander veld dan in 1996.
- **Alternatieven:** koppelen op de naam alleen, wat het oude en het nieuwe veld door elkaar haalt.
- **De regel:** de kandidaten zijn de stadions die de naam op die dag al hadden gehad.
  Een naam telt dus ook na een hernoeming, want de bron schrijft soms de oude naam.
  Is er één kandidaat, dan is dat het stadion; zijn er meer, dan beslist het veld dat de thuisclub op die dag gebruikte, als dat een van hen is; anders is de wedstrijd niet zeker.
  Hoofdletters, spaties, accenten en leestekens tellen niet mee: `Koning Willem II-stadion` en `Koning Willem II Stadion` zijn één naam.
- **Later:** de wedstrijd zonder stadion telt sinds #1307 niet meer mee in de kolom Gegevens, maar heeft de kolom Stadion naast Gegevens; het besluit en de telefoon staan in _Een wedstrijd zonder stadion staat in een kolom van zichzelf, en Stadions krijgt een lijst van wat ontbreekt_ in `site.md` (16 november 2026).

## De tabellen van de stadions zijn `stadiums`, `stadium_names` en `club_home_grounds`

- **Datum:** 16 november 2026
- **Besluit:** `stadiums` is het veld, met het Wikidata-nummer (uniek, mag leeg zijn), de plaats, de coördinaten, de straat, de postcode en de markering `place_source` (`manual` of `wikidata`) voor plaats en coördinaten.
  `stadium_names` heeft de namen van een stadion in volgorde, met een start als seizoen of als dag, zoals `club_stadiums`: nooit allebei, en alleen de eerste rij mag zonder start.
  `club_home_grounds` heeft per club de velden waarop hij thuis speelde, in volgorde, met dezelfde start.
  `matches.stadium_id` verwijst naar het stadion van een wedstrijd, en `matches.stadium` blijft de tekst van de bron.
  De migratie is `0081_add_stadiums`; ze maakt de tabellen leeg en zet de kolom leeg, en kan opnieuw draaien.
  De dump van `pnpm db:backup` neemt de drie tabellen mee met hun rijen, want het is werk van de redactie.
- **Waarom:** de import en de redactie kunnen een gegeven blijven aanvullen zonder de tekst van een bron te verliezen.
- **Alternatieven:** de tekst vervangen door het nummer, wat de vergelijking met de bron weghaalt.
- **De rij:** de coördinaten staan in een paar (beide of geen), de naam is hoogstens 100 tekens.
  Een stadion dat verdwijnt, laat zijn wedstrijden zonder stadion (`ON DELETE SET NULL`), en een stadion met een thuisclub kan niet weg zonder eerst die rij weg te halen (`ON DELETE RESTRICT`).

## Neutraal terrein krijgt geen markering

- **Datum:** 16 november 2026
- **Besluit:** een wedstrijd verwijst naar zijn eigen stadion.
  Een finale op een veld van geen van beide clubs is een stadion dat bij geen van beide hoort.
- **Waarom:** een markering zegt minder dan het stadion zelf.
- **Alternatieven:** een vlag "neutraal" op de wedstrijd.

## sc Heerenveen staat met een lege club in `club_home_grounds`

- **Datum:** 16 november 2026
- **Besluit:** sc Heerenveen is geen tegenstander en staat niet in `clubs`.
  Zijn thuisvelden staan in `club_home_grounds` met een leeg `club_id`, en de code bewaakt dat er één reeks is, in een transactie (`replaceHomeGrounds`), omdat een UNIQUE-sleutel op een lege waarde meer rijen toelaat.
  Een wedstrijd waarin sc Heerenveen thuis speelt, heeft dus een lege thuisclub voor `findStadium`.
- **Waarom:** een rij voor sc Heerenveen in `clubs` zou in elke lijst van tegenstanders opduiken.
- **Alternatieven:** een rij voor sc Heerenveen in `clubs`, met een uitzondering in elke lijst.
- **De velden:** Sportpark Noord, dat vanaf 1986/87 ook Abe Lenstra Stadion heet (de dag in 1986 kennen we niet; onze wedstrijden beginnen in 1990, dus het maakt voor de koppeling niet uit), en het nieuwe Abe Lenstra Stadion vanaf het seizoen 1994/95, met de inhuldiging van 20 augustus 1994 in de toelichting.

## De plaats en de coördinaten van een stadion komen uit Wikidata of van de redactie

- **Datum:** 16 november 2026
- **Besluit:** de plaats en de coördinaten komen uit Wikidata (`P131` en `P625`) en hebben een markering `manual` of `wikidata`, zoals het land van een club.
  Zet de redactie er één met de hand, dan laat de importer ze alle drie staan.
  Het adres (straat en postcode) is altijd van de redactie.
  Dit issue maakt de kolommen; de importer vult ze in #1298.
- **Waarom:** coördinaten zijn er bijna overal, een adres bijna nergens: van 60 stadions had op 16 november 2026 geen enkele een straat en twee een postcode, maar 59 hadden coördinaten.
- **Alternatieven:** het adres ook uit Wikidata proberen.

## De stadions van de bestaande wedstrijden komen uit een stap na de migraties

- **Datum:** 16 november 2026
- **Besluit:** een stap na de migraties (`migrateStadiums`, in `prepareDatabase` en in `pnpm db:migrate`) maakt de stadions één keer (`seedStadiums`) en koppelt daarna de wedstrijden met een stadiontekst en zonder stadion (`linkMatchesToStadiums`).
  De eerste doet niets zodra er een stadion is, de tweede kijkt alleen naar wedstrijden zonder koppeling, dus de stap is te herhalen.
  Een wedstrijd waarvan geen stadion zeker is, houdt zijn tekst en blijft zonder `stadium_id`.
  De import koppelt een nieuwe wedstrijd, en elke schrijfactie die de tekst, de dag of de thuisclub van een wedstrijd kan veranderen, koppelt hem opnieuw (`linkMatchToStadium`): de import van Wikipedia, een wijziging of verschil dat de redactie overneemt, het formulier van het beheer en het ongedaan maken ervan.
- **Waarom:** de koppeling heeft de logica van `findStadium` nodig, en dezelfde code doet het voor een nieuwe wedstrijd, zodat de migratie en de import niet uit elkaar lopen.
  Een stap in TypeScript is te testen met een database en te herhalen, wat een SQL-migratie met een lijst namen niet is.
- **Alternatieven:** de stadions en de koppeling in de SQL van de migratie (de logica van de koppeling zou er twee keer staan); een eigen opdracht die de eigenaar draait (dan staan de stadions niet klaar bij de volgende start).
- **Wat erin zit:** een stadion voor elke naam in de wedstrijden, behalve dat de schrijfwijzen van één naam en de namen van één veld bij elkaar horen.
  Die lijst staat in `renamedStadiums` in `stadiums.ts`, in de volgorde van de namen; de eerste naam heeft geen start en elke volgende begint met het seizoen van de eerste wedstrijd met die naam in onze gegevens.
  De toelichting zegt dat dit niet het echte begin is; de redactie kan het verbeteren.
  Een club heeft een veld als thuisveld als hij de meeste uitwedstrijden daar speelde; een veld waar geen club de meeste had, zoals een neutraal terrein, heeft geen thuisclub.
  De velden van een club komen in de volgorde van zijn eerste wedstrijd daar.

## De tabel `club_stadiums` gaat weg, en de naam van de dag komt uit `stadium_names`

- **Datum:** 16 november 2026
- **Besluit:** de tabel `club_stadiums` is weg (#1301).
  De velden van een club en de namen van die velden staan in `club_home_grounds` en `stadium_names`, en de site leest ze daar.
  - **De migratie:** `0084_drop_club_stadiums` laat de tabel vallen.
    Op acceptatie had de tabel op 16 november 2026 geen rijen, dus er wordt niets gekopieerd.
    Heeft een tabel toch rijen, dan faalt de migratie met een melding: de eerste opdracht voegt een controle toe die geen rij kan halen, en MariaDB weigert die bij een tabel met rijen.
    De naam van de controle (`club_stadiums_still_has_rows_copy_them_to_stadium_names_first`) staat in de foutmelding en zegt wat er moet gebeuren.
    De opdrachten kunnen opnieuw draaien, want een migratie die halverwege stopte, maakt zich bij de volgende start af.
  - **De naam van de dag in SQL:** `stadiumOnTheDay` in `stadiums.ts` is een stuk SQL, geen aparte vraag per wedstrijd.
    Het kiest de laatste naam van het gekoppelde stadion die op de dag van de wedstrijd al was begonnen (een dag of 1 juli van het seizoen), en zonder stadion de tekst van de bron.
    De lijsten van de pagina's (`listClubMatches`, `listSeasonMatches` en `listSearchableMatches`) geven hem als `stadium`, dus elke plek op de site toont dezelfde naam.
    De schermen van het beheer lezen `matches.stadium` zelf, want de redactie ziet de tekst van de bron.
  - **Een gekozen stadion blijft:** zijn de gegevens van een wedstrijd door de redactie ingevoerd (`facts_edited`) en wijkt het stadion af van wat de tekst, de dag en de thuisclub geven (`hasChosenStadium`), dan zet `linkMatchToStadium` het niet meer om uit de tekst.
    Een koppeling die de import maakte, volgt de tekst ook nadat de redactie andere gegevens invoerde.
    De snapshot `before_match` bewaart `stadiumId`, zodat het terugzetten van een invoer het stadion terugzet.
  - **Het logboek:** `stadium.save` en `stadium.reset` blijven in de lijst van acties, want oude rijen in het logboek hebben ze.
    Nieuwe rijen komen er niet meer bij.
- **Waarom:** een tabel die naast de nieuwe tabellen een eigen lijst namen houdt, laat twee waarheden bestaan over hetzelfde veld.
  De naam van de dag kan alleen kloppen als hij uit de namen van het stadion komt.
- **Nadeel:** een naam die de redactie alleen in `club_stadiums` kende, bestaat niet meer; op acceptatie waren dat geen rijen.
- **Alternatieven:** de rijen in een migratie kopiëren (er zijn er geen, en een kopie naar een stadion kan niet zonder te raden welk stadion het is); de tabel laten staan en alleen niet meer lezen (twee bronnen); de naam van de dag in TypeScript uitrekenen (een vraag of een groot gegeven per wedstrijd).
- **Later:** zie _Opslaan in Beheer verandert het stadion alleen als de redacteur dat doet_ (20 december 2026): het formulier toont elk gekoppeld stadion dat de tekst niet geeft, ook zonder ingevoerde gegevens.

## Een markering "niet beschikbaar" staat in een eigen tabel, met het soort onderwerp

- **Datum:** 16 november 2026
- **Besluit:** `unavailable_marks` bewaart de gaten die de redactie markeerde als niet beschikbaar (#1308), in een eigen tabel met `subject` (nu alleen `person`), `subject_id`, `field` (`wikipedia` of `geboren`), `checked_on` (een dag) en `user_id` (de redacteur, leeg als het account weg is).
  Een onderwerp heeft hoogstens één markering per veld (`unavailable_marks_subject_subject_id_field_unique`).
  `subject_id` heeft geen foreign key, zodat een wedstrijd er later bij kan (toeschouwers en scheidsrechter, zie #1295); een persoon die wordt samengevoegd, laat zijn markeringen achter in `mergePersonInto`.
  `clearFilledMarks` (`@fansite/db/unavailable-marks`) haalt de markeringen weg van velden die een waarde kregen, en schrijft `gap.unmark` voor elke.
  De migratie `0085_add_unavailable_marks` maakt de tabel en voegt `gap.mark`, `gap.renew` en `gap.unmark` toe aan de lijst van `audit_log.action`, en verandert geen rij.
- **Waarom:** de markering hoort bij één veld van één persoon, en bij een wedstrijd komt er straks een ander soort veld.
  Een kolom op `persons` voor elke markering zou voor wedstrijden niet passen, en #1295 verandert nog wat er overblijft.
- **Alternatieven:** een kolom op `persons` voor elke markering (past niet bij een wedstrijd); een tabel per soort onderwerp (twee tabellen voor hetzelfde idee).

## De ruststand staat niet achter de schakelaar van de Prognose

- **Datum:** 20 november 2026
- **Besluit:** de ruststand van een gespeelde wedstrijd is een gewoon wedstrijdfeit en blijft zichtbaar, ook als het onderdeel Prognose uit staat (#1445).
  Hij staat op de wedstrijdpagina in de lijst met feiten onder de uitslag, als "Ruststand" met de thuisclub vooraan (`1–0`), en niet naast de clubnamen: het is geen tweede score.
  Zonder ruststand staat er niets, geen streepje en geen leeg label.
  Een wedstrijd die nog niet is gespeeld, een wedstrijd die nog wordt gespeeld en de voorbeschouwing tonen hem niet.
- **Waarom:** het is geen spelgegeven maar een feit uit het verslag, en de bezoeker heeft er ook zonder spel iets aan.
- **Alternatieven:** de ruststand pas tonen als de Prognose aan staat.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): het onderdeel Prognose kan niet meer uit staan; de ruststand blijft een gewoon wedstrijdfeit.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## De ruststand heeft drie bronnen in vaste volgorde

- **Datum:** 20 november 2026
- **Besluit:** wat de redactie invult wint van wat uit de doelpunten volgt, en dat wint van de oude database van de Fansite (alleen voor 1990 tot 2007).
  - **Opslag:** `matches.half_time_for`, `matches.half_time_against` en `matches.half_time_source` (`redactie` of `oude-fansite`; migraties `0094_add_match_half_time` en `0095_add_match_half_time_source`), leeg als de ruststand niet bekend is.
    Ze zijn allemaal leeg of allemaal gevuld, alleen een gespeelde wedstrijd heeft ze, en ze zijn nooit hoger dan de stand na de reguliere speeltijd: de eindstand, of bij verlenging de stand na 90 minuten.
    Bij een wedstrijd met verlenging blijft het de ruststand van de eerste helft van de reguliere speeltijd.
  - **De redactie:** twee velden "Ruststand" op het formulier van het wedstrijdverslag, met een eigen foutmelding per veld.
    `checkReportForm` weigert een ruststand die hoger is dan de stand, en `saveReport` bewaart hem bij de wedstrijd, in dezelfde transactie als het verslag.
    `saveReport` zet de bron op `redactie`, en op leeg als de velden leeg zijn. De plakpagina laat een bewaarde ruststand staan, want de tekst van een verslag heeft er geen.
  - **De doelpunten:** `halfTimeScore` (`@fansite/shared/match-report`) telt de doelpunten tot en met minuut 45, met de blessuretijd van de eerste helft (45+2 telt mee, 46 niet), en een eigen doelpunt bij de partij die ervan profiteert.
    Het geeft niets terug voor een verslag dat niet `klaar` is en voor een doelpunt zonder minuut.
    `halfTimeOf` in `apps/site/src/report-data.ts` kiest de bron bij het lezen, dus er wordt niets afgeleids bewaard: een gecorrigeerd doelpunt geeft meteen een gecorrigeerde ruststand.
    Staat er een ruststand van de redactie (`half_time_source` is `redactie`), dan telt die. Anders telt de ruststand uit de doelpunten van een volledig verslag, en alleen als die er niet is, de ruststand die de import van de oude Fansite bewaarde.
    Een verslag dat later minuten bij de doelpunten krijgt, wint dus vanzelf van de oude waarde, want de keuze wordt bij elk lezen gemaakt.
  - **De oude Fansite:** de stap `matches` van de import van de oude gegevens zet `result.homeHalfTime` en `result.awayHalfTime` in de kolommen, vanuit de kant van sc Heerenveen gezien.
    Een ruststand die hoger is dan de stand na de reguliere speeltijd komt in het logboek en wordt niet overgenomen, en dat geldt ook voor de stand die in de rij blijft staan.
    De stap zet `half_time_source` op `oude-fansite`, vult een lege ruststand en overschrijft er geen, ook niet bij een wedstrijd van een andere bron, en een verschil is geen wijziging die op de redactie wacht.
    **Later:** zie _Een ruststand die de oude Fansite niet kende, blijft leeg_ in `importer.md` (24 november 2026): een `*` in 1990/91 betekent "ruststand niet bekend", en de import maakt zo'n ruststand van de bron `oude-fansite` weer leeg.
  - **Een uitslag die verandert:** een nieuwe of herstelde uitslag, ook uit Wikipedia of na een beslissing over een verschil, maakt de ruststand leeg als hij daar niet meer in past (`dropHalfTimeThatNoLongerFits` in `@fansite/db/match-edits`), want de database weigert een ruststand boven de stand. De bron gaat dan ook weg.
- **Waarom:** de redactie kent het verslag het best, de doelpunten zijn er voor elke nieuwe wedstrijd, en de oude gegevens vullen alleen het verleden aan.
- **Alternatieven:** alleen invullen door de redactie, wat de oude wedstrijden leeg laat; de afgeleide ruststand bewaren in de kolommen (dan blijft een oude waarde staan na een gecorrigeerd doelpunt, en is niet meer te zien wat de redactie zelf invulde).
- **Later:** de ruststand uit de doelpunten wordt toch bewaard, met de bron `doelpunten` en met een regel die voorzichtiger is dan `halfTimeScore`; zie _De ruststand uit de doelpunten wordt bewaard_ (22 december 2026).
  De bron en de volgorde bij het lezen blijven zoals hier staat.
- **Later:** de pagina van een wedstrijd toont de ruststand niet meer (#2453, 23 december 2026). Het formulier van het verslag toont hem nog.

## De kopie van acceptatie bevat geen accounts van supporters

- **Datum:** 20 november 2026
- **Besluit:** de kopie van acceptatie bevat geen accounts van supporters (#1462).
  De tabellen `supporters`, `supporter_sessions`, `supporter_login_links`, `supporter_login_attempts` en `supporter_email_changes` komen leeg mee (`supporterTables` in `packages/db/src/export-plan.ts`).
  De tabellen van de spellen komen mee zonder verwijzing naar een supporter: die kolom wordt `NULL`.
- **Waarom:** de kopie staat op een computer waar agents in lezen.
  Schermnamen en adressen van echte supporters horen daar niet.
  De naamloze cijfers zijn wel nuttig om een pagina na te kijken.
- **Alternatieven:** de adressen vervangen door verzonnen adressen en de schermnamen houden, zoals bij de beheerders (een schermnaam is van een echte persoon en vaak herkenbaar); ook de tabellen van de spellen leeg laten (dan is op de kopie niets van Fans te controleren).
- **Later:** zie _Wat een supporter op de Fantest verstuurt, staat in `quiz_entries`_ (25 november 2026): die tabel komt zonder rijen mee.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## Een test houdt verwijzingen naar supporters uit de kopie

- **Datum:** 21 november 2026
- **Besluit:** een test in `packages/db/src/export.test.ts` dwingt de regel af.
  Hij faalt voor een kolom die naar `supporters` verwijst en die de export meeneemt: een foreign key, of een kolom met `supporter` in de naam.
  Hij faalt ook voor een nieuwe tabel waarvan de naam met `supporter` begint en die niet in `supporterTables` staat.
- **Waarom:** de spellen komen in eigen issues, en elk brengt eigen tabellen.
  Een test valt in CI op; een regel in de documentatie vergeet iemand.
- **Alternatieven:** alleen de regel in het commentaar van het plan (niemand controleert hem); elke tabel met een kolom `supporter_id` helemaal leeg laten (dan is op de kopie niets van de spellen te zien).

## De dump laat sessies en links van supporters leeg, en houdt hun accounts

- **Datum:** 21 november 2026
- **Besluit:** de dagelijkse dump laat `supporter_sessions`, `supporter_login_links`, `supporter_email_changes` en `supporter_login_attempts` leeg, en neemt `supporters` wel mee.
  Na het terugzetten van een dump gaat de redactie met de hand de opheffingen sinds die dump na (`docs/back-ups.md`, _Terugzetten_).
- **Waarom:** een teruggezette sessie of link zou een toegang herstellen die na de dump is ingetrokken, net als bij het beheer.
  Een inloglink kan een aanmelding zijn die niemand bevestigde, en een adreswijziging bewaart het nieuwe adres tot de bevestiging: allebei horen na 15 minuten weg te zijn.
  De accounts zelf moeten terug kunnen komen.
  Het logboek van een opheffing bewaart geen nummer van het account (#1454), dus alleen de redactie kan de opheffingen terugvinden; een terugzetting is zeldzaam.
- **Alternatieven:** ook `supporters` leeg laten (een terugzetting verliest dan elk account); het nummer van een opgeheven account in het logboek bewaren (dat is een gegeven over een persoon die weg wil).

## De voorspellingen staan in `predictions`, en een cijfer is één teken van 0 tot 9

- **Datum:** 21 november 2026
- **Besluit:** de migratie `0099_add_predictions` maakt de tabel `predictions` met een supporter (leeg te maken met `ON DELETE SET NULL`), een wedstrijd (`ON DELETE CASCADE`), de ruststand en de eindstand als goals van de thuis- en de uitclub, en `created_at` en `updated_at` in UTC.
  Een supporter heeft één rij per wedstrijd (`UNIQUE (supporter_id, match_id)`), en een `CHECK` houdt elk getal op 9 of lager (#1447).
  De kolommen volgen de volgorde op de regel (thuis, uit), niet sc Heerenveen.
- **Waarom:** de volgorde van de regel is de volgorde van het formulier en van de uitslag, dus een omrekening naar "voor" en "tegen" is niet nodig.
  Na het opheffen van een account blijft wat is voorspeld staan zonder naam, zoals bij elke tabel van een spel (zie _Een supporter ziet al zijn gegevens en heft zijn account op_).
  MariaDB telt een lege waarde in een unieke sleutel niet als dubbel, dus de rijen zonder supporter botsen niet.
  De wedstrijd verwijst met `ON DELETE CASCADE`: haalt de importer een wedstrijd weg die van Wikipedia verdween, dan gaan de voorspellingen ervoor mee (`predictions-migration.test.ts` controleert het).
  De kopie van acceptatie op de computer van de eigenaar neemt de voorspellingen mee, met `supporter_id` als `NULL` (`exportPlan`), zodat ze bij niemand horen.
- **Alternatieven:** goals "voor" en "tegen" van sc Heerenveen (een omrekening bij elke weergave); de rijen met het account laten verdwijnen (de ranglijsten verliezen dan hun geschiedenis).

## Gespeelde minuten komen uit één functie in `packages/shared`, en een verslag dat niet af is heeft er geen

- **Datum:** 20 november 2026
- **Besluit:** gespeelde minuten worden uit het verslag berekend door één functie in `packages/shared`, en een wedstrijd zonder compleet verslag heeft geen minuten (#1468).
  `minutesPlayed` blijft die berekening.
  `reportFinished` zegt of een verslag af is: de status is `klaar` en elke rode of geel-rode kaart heeft zijn minuut.
  `playerMinutes` geeft de minuten van `minutesPlayed` voor een verslag dat af is, en `undefined` voor een verslag dat niet af is.
  De pagina van een wedstrijd rekent niet meer zelf, maar bouwt een verslag uit haar lijsten en gebruikt `minutesPlayed`.
  - **De minuut die de redactie typt telt zoals ze is:** een wissel in de blessuretijd van de eerste helft is minuut 45, en de functie rekent niet met blessuretijd.
  - **De status `klaar` is genoeg als teken van een verslag zonder fouten,** want het beheer zet een verslag met fouten terug naar `bezig` (`demote` in `apps/site/src/beheer/live-report.ts`, en de controle bij het opslaan in `actions.ts`).
- **Waarom:** de minuten staan niet in de gegevens van Wikipedia, wel in ons eigen verslag.
  Eén functie voorkomt dat de pagina, het formulier van de Uitblinker (#1470) en de spellen verschillende getallen geven.
- **Alternatieven:** de minuten opslaan (raakt achterop bij een gecorrigeerd verslag); de berekening per onderdeel herhalen.
- **Later:** zie _Per seizoen toont de minuten van een speler, als elke wedstrijd een opstelling heeft_ in `site.md` (26 november 2026): de kaart Per seizoen rekent met `minutesPlayed` ook over een verslag dat niet af is.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## De linie van een speler voor Fjouwer staat vast per seizoen, in `fantasy_player_lines`

- **Datum:** 22 november 2026
- **Besluit:** de migratie `0109_add_fantasy_picks` maakt twee tabellen: `fantasy_picks` (de vier van een fan voor een wedstrijd, uniek op fan en wedstrijd) en `fantasy_player_lines` (de linie van een speler in het spel, een rij per speler).
  De linie komt uit de positie van de speler (`players.position`, anders de linie van de persoon) en wordt bewaard bij het eerste gebruik van de speler in een seizoen.
  Daarna verandert ze niet meer, ook niet als de positie halverwege het seizoen verandert.
  Een speler is een rij van één seizoen, dus de linie is vast per seizoen.
  Een speler die nog niemand koos, heeft nog geen rij: de pagina neemt dan de positie van nu.
  `fantasy_picks` verwijst naar de fan met `ON DELETE SET NULL` en naar de wedstrijd en de spelers met `ON DELETE CASCADE`; `fantasy_player_lines` gaat met zijn speler.
- **Waarom:** een wijziging van de positie van een speler mag de punten van eerdere wedstrijden niet herschrijven (de punten komen uit #1471).
  Een eigen tabel is eenvoudiger dan een kolom die voor de vier plaatsen van elke rij moet kloppen.
- **Alternatieven:** de linie in elke rij van `fantasy_picks` bewaren (vier extra kolommen, en dezelfde speler kan in twee rijen een andere linie hebben); de linie altijd uit `players.position` lezen (herschrijft de geschiedenis).
- **Let op:** het issue noemde alleen `fantasy_picks`; de tweede tabel is nodig voor de regel dat de linie vastligt.
  De tests van `apps/site/src/fans/fjouwer.test.ts` draaien op beide tabellen.

## Een quiz en zijn vragen staan in twee tabellen, ook voor een quiz van de redactie later

- **Datum:** 22 november 2026
- **Besluit:** migratie 0110 maakt `quizzes` en `quiz_questions` (#1480).
  - Een quiz is één maand: `year`, `month`, een bron (`oude-fansite` of `redactie`), een status (`draft` of `published`) en voor een oude quiz de som van toen: `participants` en `average_score_tenths`, de gemiddelde score in tienden (41 is 4,1).
    Een maand heeft hoogstens één quiz, ook als de bron verschilt (`quizzes_year_month_unique`).
  - Een vraag heeft een plaats (`position`, 1 tot en met 10, met gaten als een vraag ontbreekt), de tekst, vier antwoorden en het goede antwoord (`correct_answer`, 1 tot en met 4).
    Voor een oude vraag staan de percentages per antwoord erbij (`percentages`), anders is dat veld leeg.
    De antwoorden en de percentages staan in een `json`-kolom, en een controle eist er vier.
  - De vragen gaan weg met hun quiz (`on delete cascade`).
  - De tabellen bevatten niets van een bezoeker: geen antwoord, geen score en geen naam.
- **Waarom:** een nieuwe quiz van de redactie (#1481 en #1482, nog niet goedgekeurd) gebruikt dezelfde tabellen en hoeft ze niet te veranderen.
  Vier vaste antwoorden in één kolom houden de tabel klein, en de controles bewaken de grenzen.
- **Alternatieven:** een derde tabel voor de antwoorden (een join voor elke vraag, en de plaats van het goede antwoord is dan een verwijzing); een kolom per antwoord en per percentage (twaalf kolommen zonder winst).
- **Let op:** `quizzes.source` ziet erop toe dat de import van de oude Fansite alleen zijn eigen quizzen verandert of weghaalt.
- **Later:** zie _Een quiz van de redactie krijgt in dezelfde tabellen een inleiding, een slottekst en "alles goed"_ (25 november 2026): #1481 voegde kolommen toe, en `correct_answer` mag leeg zijn.

## Een regel van de tegenstander in een verslag kan een persoon hebben

- **Datum:** 22 november 2026
- **Besluit:** migratie 0111 zet `match_appearances.person_id` neer (#1544): leeg toegestaan, verwijzend naar `persons` met `ON DELETE SET NULL`, met een index.
  Een regel van ons houdt de kolom leeg, want onze spelers hebben hun persoon al via `player_id`.
  Een speler van de tegenstander krijgt nog steeds geen rij in `players`.
  De database kan dat niet controleren: MariaDB staat geen check toe op een kolom die een verwijderde persoon op leeg zet (fout 1901, net als bij `player_id`).
  `linkOpponentPersons` geeft daarom alleen een persoon aan een regel die niet van ons is.
- **Waarom:** een naam is geen identiteit.
  Zonder persoon kunnen we niet zien dat dezelfde man in meer wedstrijden speelde, of dat een speler van ons eerder tegen ons speelde (zie #1540).
- **Alternatieven:** een rij in `players` voor elke tegenstander (die tabel is van ons en per seizoen); een eigen tabel met speler-id's voor tegenstanders; alles op de naam laten.

## Een tegenstander krijgt zijn persoon via een doelpunt of via de volledige naam bij precies één persoon

- **Datum:** 22 november 2026
- **Besluit:** `linkOpponentPersons` in `packages/db/src/opponent-persons.ts` geeft de regels van de tegenstander van een wedstrijd hun persoon (#1544).
  Eerst telt een doelpunt van dezelfde wedstrijd dat met `appearance_id` naar de regel wijst en een `person_id` heeft.
  Anders telt de volledige naam, zonder letter- of accentverschil, die gelijk is aan `persons.name` van precies één persoon.
  Past de naam bij geen of bij twee of meer personen, dan blijft de regel leeg.
  Een regel die al een persoon heeft, verandert de functie nooit.
  - **Een uitzonderingslijst** (`opponentPersonExceptions` in `packages/db/src/persons.ts`, paren van naam en club, nu leeg) houdt een naamgenoot tegen bij de regel van de naam.
    Een doelpunt blijft gelden, want dat wijst naar de pagina van de man zelf.
    Een koppeling die al is gelegd, blijft staan; de lijst stopt alleen nieuwe.
  - **Wanneer:** bij het opslaan van een verslag in het beheer, voor de regels van de tegenstander van die wedstrijd, en in de uurlijkse import voor alle regels zonder persoon (`importOpponentPersons`).
    Een verslag opnieuw opslaan maakt de regels opnieuw en koppelt ze opnieuw, dus de personen blijven.
    De import schrijft in het logboek hoeveel regels via een doelpunt, via de naam, niet (de naam past bij niemand) en niet (de naam past bij meer dan één persoon) een persoon kregen.
- **Waarom:** de projecteigenaar koos voor de ruime regel boven de voorzichtige, zodat zo veel mogelijk regels meteen een persoon hebben.
  Het risico is een naamgenoot: in de kopie van acceptatie zijn 169 namen van tegenstanders gelijk aan een persoon en 92 aan een speler van ons.
  De uitzonderingslijst en het logboek van de import vangen dat op.
- **Alternatieven:** alleen koppelen bij zekerheid (een doelpunt, of een naam die maar bij één persoon van die club past) met een controlelijst; alleen koppelen wat de redactie kiest.
- **Let op:** een foute koppeling verhelpt de redactie voorlopig via de uitzonderingslijst; een scherm om te ontkoppelen is er niet.
- **Later:** sinds 26 november 2026 zoekt de import eerst op Wikipedia naar de namen die deze regels niet kunnen koppelen, en geeft hij de passende regels direct hun persoon (#1678); zie _Een artikel past alleen als Wikidata de club in dat seizoen noemt_ in `importer.md`.
- **Later:** sinds 23 november 2026 kijkt `linkOpponentPersons` eerst naar de selectie van de club (`club_squad_players`, #1542): een naam die daar precies staat, met een persoon, geeft die persoon, ook als meer personen die naam dragen.
  Staan er in de selectie twee spelers met die naam en verschillende personen, dan geldt de selectie niet en gaat het verder met de regels hierboven.
  De telling heeft er een uitkomst bij, `squad`, en de import schrijft die alleen in het logboek als ze groter is dan nul.
- **Later:** sinds 17 december 2026 geeft `linkOpponentGoals` een doelpunt van een tegenstander met een `wikipedia_page` en zonder persoon de persoon van die pagina: eerst die van `person_pages`, anders die wier artikel het is (#918).
  Dat gebeurt in de gewone import, vóór de regels van de tegenstander, en in elke `import:season`, voor elk seizoen en elke bron.
  Een doelpunt kreeg zijn persoon bij het opslaan, en daarna alleen nog in de stap van het programma van 2006/07, bij een run van dat seizoen.
  Een persoon die later ontstond in een andere stap, zoals de zoekstap van #1678, bereikte hem pas bij de volgende run van dat seizoen: zo bleven 23 doelpunten van 2006/07 zonder persoon.
  Een doelpunt met een persoon, een eigen doelpunt, een doelpunt van een wedstrijd met `goals_edited` en een titel van de Engelse Wikipedia blijven zoals ze zijn, en de regel maakt geen persoon.
  `pnpm run import:status` noemt per seizoen hoeveel doelpunten van tegenstanders geen persoon hebben, met hoeveel een pagina hebben, hoeveel alleen een achternaam.
- **Later:** sinds 19 december 2026 krijgt ook een naam die alleen in een tussennaam verschilt van precies één persoon die persoon (#2204); zie _Een tegenstander krijgt zijn persoon ook als alleen een tussennaam verschilt_.
- **Later:** sinds 22 december 2026 vouwt de naam ook leestekens, Þ en ð (`nameKey` in `@fansite/shared/player-name`), en koppelt `linkOpponentPersons` ook dezelfde naam bij dezelfde club, het begin van een naam en een naam met één letter verschil, de laatste twee alleen voor een persoon die de club kent (#2355); zie _De regels van de spelers van de tegenstander gaan niet naar afstand maar naar de club_ in `importer.md`.

## Personen van tegenstanders komen alleen uit Wikipedia en Wikidata

- **Datum:** 22 november 2026
- **Besluit:** een persoon van een tegenstander komt alleen uit Wikipedia en Wikidata (#1544).
  Een speler zonder artikel blijft een naam, en de import maakt geen persoon voor een naam zonder artikel.
- **Waarom:** de gegevens komen alleen van Wikipedia, met naamsvermelding (CC BY-SA), en een verzonnen persoon zonder bron zegt niets over wie hij is.
- **Alternatieven:** een persoon voor elke naam in een verslag (geen bron, geen controle).
- **Later:** op 22 december 2026 maakt ook de redactie een profiel voor een tegenstander (#2397).
  De import maakt nog steeds geen profiel voor alleen een naam.

## Een quiz van de redactie krijgt in dezelfde tabellen een inleiding, een slottekst en "alles goed"

- **Datum:** 25 november 2026
- **Besluit:** de quizzen van de redactie staan in `quizzes` en `quiz_questions` met de bron `redactie` (#1481).
  Migratie 0116 voegt daar het volgende aan toe:
  - `quizzes.intro` en `quizzes.closing_text`, gewone tekst van hoogstens 2000 tekens;
  - `quiz_questions.all_correct`, de keuze "alles goed" voor een slechte vraag;
  - `quiz_questions.correct_answer` mag leeg zijn, voor een onaf concept;
  - drie acties in het logboek: `quiz.create`, `quiz.edit` en `quiz.publish`.
- **Waarom:** de pagina van een maand heeft zo voor oud en nieuw één opbouw, en er is één plek die de score berekent.
  Tien vaste rijen maken van "precies tien vragen in een vaste volgorde" iets wat niet mis kan gaan.
- **Alternatieven:** aparte tabellen voor nieuwe quizzen (twee keer dezelfde pagina's); een concept in een eigen kolom met JSON bewaren tot het compleet is (twee vormen van dezelfde quiz).
- **Gevolg:** een quiz van de redactie heeft altijd tien rijen met vragen, en een vraag van een concept mag lege teksten hebben.
  #1482 telt `participants` op in dezelfde transactie als een inzending, op de rij van de quiz.
  Wie een vraag met `all_correct` nakijkt, telt elk antwoord als goed.

## Wat een supporter op de Fantest verstuurt, staat in `quiz_entries`

- **Datum:** 25 november 2026
- **Besluit:** migratie 0117 maakt `quiz_entries`, met per supporter en quiz één rij (#1482):
  de tien antwoorden als plaatsen 1 tot en met 4 in een kolom met JSON, de score, `blocked` en het moment van versturen.
  `supporter_id` heeft een unieke sleutel samen met `quiz_id`, en wordt leeg bij het opheffen van het account (`ON DELETE SET NULL`).
  De rij gaat weg met haar quiz.
  De kopie van acceptatie krijgt de tabel zonder rijen.
- **Waarom:** de tien antwoorden worden altijd samen geschreven en gelezen, dus een rij per antwoord voegt niets toe.
  Het issue vraagt dat de kopie de antwoorden leegt.
- **Alternatieven:** een rij per antwoord (tien keer zoveel rijen voor dezelfde cijfers); de rij meenemen in de kopie zonder `supporter_id`, zoals bij de andere spellen.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## De importer onthoudt per naam, club en seizoen wanneer hij een tegenstander zocht

- **Datum:** 26 november 2026
- **Besluit:** migratie 0119 zet de tabel `opponent_name_searches` neer (#1678): de naam, de club, het seizoen en `searched_at`, met de eerste drie als sleutel.
  De naam wordt byte voor byte vergeleken, zoals een titel op Wikipedia.
  De rijen gaan weg met hun club, en de kopie van acceptatie neemt de tabel mee.
- **Waarom:** zonder dit geheugen zoekt elke run dezelfde namen, en komen de andere nooit aan de beurt.
  Per club en seizoen onthouden laat een nieuwe regel van een bekende naam meteen zoeken.
- **Alternatieven:** alleen per naam onthouden (een nieuw seizoen wacht dan tot 180 dagen); een kolom op `match_appearances` (een verslag opnieuw opslaan maakt de regels opnieuw).

## De clubkleur komt uit een eigen lijst, niet uit Wikipedia of Wikidata

- **Datum:** 26 november 2026
- **Besluit:** de kleuren staan in een lijst in de repository (`club-colours.ts` in `packages/db`), die redacteurs per club in het beheer kunnen vervangen (#1677).
  De lijst gaat op het adres van de club (`clubs.slug`), dat nooit verandert.
  Migratie 0120 geeft `clubs` de kolom `colour_choice`: leeg voor de lijst, `none` voor geen kleur, of een eigen `#rrggbb`.
  Bij het samenvoegen houdt de club die blijft haar keuze, en anders krijgt ze die van de club die verdwijnt.
  De importer haalt geen kleur op en schrijft de kolom niet.
- **Waarom:** Wikidata had op 26 november 2026 bij 3 van 20 clubs een kleur.
  De Engelse Wikipedia geeft de kleur van het shirt zonder het patroon: wit bij onder meer Ajax, PSV en Sparta, zwart bij FC Groningen en niets bij Fortuna Sittard.
  Clubkleuren veranderen zelden.
  De lijst op `slug` vraagt geen import en geen verzoek naar een ander domein.
- **Alternatieven:** de importer leest de eerste kleur die niet wit is uit de Engelse Wikipedia, met correcties in het beheer; alleen invullen in het beheer, voor meer dan honderd clubs; de lijst bij het importeren in de database zetten (een nieuwe kleur wacht dan op een import).

## De naam van een speler hoort bij de persoon, de tekst op een regel is de naam van de bron

- **Datum:** 26 november 2026
- **Besluit:** pagina's en beheer tonen de naam van de persoon, voor onze spelers en voor tegenstanders (#1697).
  `players.name`, `match_appearances.name` en `match_goals.player` blijven als de naam zoals de bron hem schreef, voor het koppelen en voor een regel zonder persoon.
- **Waarom:** een wijziging in het beheer geldt dan overal, zonder migratie, en de import houdt wat hij nodig heeft om de volgende keer te koppelen.
- **Hoe:** de regel staat op één plek, `packages/db/src/shown-name.ts`.
  In de code heet de ruwe tekst `sourceName`, ook bij `club_squad_players.name`; de kolommen houden hun naam.
  - **Welke persoon:** een selectieregel `players.person_id`; een opstellingsregel van ons de persoon van `player_id`, en van de tegenstander `match_appearances.person_id`; een doelpunt `match_goals.person_id` en anders de persoon van `player_id`; een speler van een tegenstander `club_squad_players.person_id`.
  - **De zoekterm** is het voorvoegsel met de achternaam van de persoon, en zonder achternaam `players.search_term`.
  - **De doelpuntenregel** toont de achternaam uit de persoon, met een hoofdletter vooraan, omdat hij alleen staat: "Van Aken".
  - **Het verslag:** het formulier toont de namen van de personen, en opslaan houdt bij een regel die er al was de naam van de bron en de persoon.
  - **Een speler zonder persoon** die in het beheer een andere naam krijgt, krijgt daarvoor een persoon, want de naam van de bron verandert niet.
- **Alternatieven:** de naam van onze regels weghalen (migraties, een nieuwe sleutel voor de import, meer pull requests, en de schrijfwijze van de bron is weg); de naam bij een wijziging naar alle regels kopiëren (elke nieuwe koppeling of import kan weer afwijken); alleen onze spelers de persoon laten volgen (tegenstanders houden dan twee schrijfwijzen).
- **Later:** zie _De volledige naam, behalve op het veld en de vakjes van Fjouwer_ in `site.md` (28 november 2026): de doelpuntenregel toont de naam die we tonen, volledig, en niet meer de achternaam uit de persoon.

## Een persoon op een regel is niet verplicht

- **Datum:** 26 november 2026
- **Besluit:** de database eist geen persoon.
  Zonder persoon tonen we de naam van de bron.
  Het beheer en de import blijven koppelen, en `import:status` blijft de selectieregels zonder persoon noemen.
- **Waarom:** op de kopie van acceptatie hebben alle selectieregels en al onze opstellingsregels al een persoon.
  Een mislukte opvraag of een verwijderde persoon mag niets stukmaken.
- **Alternatieven:** een verplichte persoon voor onze regels (een migratie, en de import moet personen maken van alleen een naam, met kans op dubbele).

## De MCP-server heeft het adres met een slash

- **Datum:** 29 november 2026
- **Besluit:** het openbare adres is `https://ds.heerenveen.org/mcp/`.
  De controle volgt geen doorverwijzing.
- **Waarom:** de host stuurt een `POST` zonder slash vaak door, en daarna weigert de app het verzoek.
  Met slash werkt het, en de oplossing zit helemaal in de repository.
- **Gevolg:** wie de server toevoegde zonder slash, voegt hem opnieuw toe (zie [`designsysteem-publiceren.md`](../designsysteem-publiceren.md)).
- **Alternatieven:** een regel in `.htaccess` op de host (het oude adres blijft, maar het is niet getoetst of de host die regel volgt, en alleen de eigenaar kan hem zetten); beide; de controle de `POST` laten herhalen (de run wordt groen, maar agents houden de fout).

## Een controle wordt niet losser zonder oorzaak

- **Datum:** 29 november 2026
- **Besluit:** bij de `200` zonder JSON toont de controle eerst wat de host antwoordde.
  Tijd en eisen blijven gelijk.
- **Waarom:** we weten niet wat de host stuurde.
  Langer wachten kan een echte fout verbergen.
- **Alternatieven:** ook langer wachten; eerst navraag doen bij de host.
- **Later:** de oorzaak is nu bekend: de wachtpagina van de host.
  Zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026).
  De eisen blijven gelijk, en na de wachtpagina is er opnieuw dezelfde tijd.

## De controle van de statische bestanden is een script in Node

- **Datum:** 29 november 2026
- **Besluit:** de stap _Check ds.heerenveen.org_ voert `apps/design-system-mcp/scripts/check-storybook.js` uit, zonder dependencies, in plaats van shell met `curl` en `jq`.
  - Ze eist per bestand een `200` en dezelfde JSON als in de build, probeert dat tot 60 seconden, volgt geen doorverwijzing en vraagt het bestand zonder compressie.
  - Een mislukte poging toont de reden, de status, `content-type`, `server` en het adres van een doorverwijzing.
    Faalt de stap, dan toont ze ook de eerste 500 tekens van het laatste antwoord, met `/home/<naam>` als `/home/…`.
  - Wat de host stuurde, gaat door `logLine`: het wordt één regel, zonder stuurtekens en zonder `::` of `##[`, die GitHub Actions als opdracht leest.
    `check.js` doet dat ook.
  - De workflow haalt de scripts op voordat ze iets kopieert, want deze controle draait tussen de twee kopieën.
- **Waarom:** een test kan nu tonen dat het log de gegevens van het antwoord houdt, en dat het antwoord geen opdracht wordt.
  `check.js` is al zo'n script.
- **Nadeel:** het verzoek komt van `fetch` van Node en niet van `curl`, dus de headers van het verzoek verschillen iets.
- **Later:** sinds 29 november 2026 gaan ook cookies uit wat de host stuurde, en staan `redact` en het inkorten bij `logLine` in `log-line.js`; zie _De controle van de bronnenpagina is een script in Node_.
- **Later:** zie _Eerst allebei kopiëren, dan controleren_ (29 november 2026): deze controle draait na beide kopieën.
  De workflow haalt de scripts nog steeds op voordat ze iets kopieert.
- **Alternatieven:** de shell houden en het antwoord met `curl --dump-header` loggen (dan test niets de lus, of de test moet shell uit het YAML-bestand knippen en een minuut wachten); `::stop-commands::` rond de uitvoer (het antwoord blijft dan wel stuurtekens en eigen regels in het log zetten).

## Eerst zien wat de host antwoordt

- **Datum:** 29 november 2026
- **Besluit:** een rode controle van acceptatie toont wat de runner kreeg.
  De eisen en de tijd blijven gelijk.
- **Waarom:** we weten niet wat de host stuurde.
  Een oplossing zonder oorzaak kan een echte fout verbergen.
- **Alternatieven:** de controle over SSH vanaf de host uitvoeren (waarschijnlijk meteen groen, maar de oorzaak blijft onbekend en niemand toetst de site nog van buiten); eerst navraag doen bij mijn.host.
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026).
  We weten nu wat de runner krijgt, en bij die pagina telt de controle vanaf de host.
  De eisen blijven gelijk.

## Een rode controle vraagt de pagina ook vanaf de host

- **Datum:** 29 november 2026
- **Besluit:** na een fout vraagt de run `/bronnen` ook vanaf de host op en toont hij het IP-adres van de runner.
  De run blijft rood.
- **Waarom:** zo zien we of de nieuwe versie op de host werkt.
  mijn.host kan met het adres en de tijd in zijn eigen logs zoeken.
  Het is het adres van een runner van GitHub, niet van een bezoeker.
- **Alternatieven:** alleen de aanvraag vanaf de host, zonder adres; alleen loggen wat de runner kreeg.
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026) en _Alleen de wachtpagina leidt naar de host_ (29 november 2026): bij de wachtpagina beslist het antwoord vanaf de host.
  Na elke andere fout geldt deze beslissing nog: de run blijft rood.

## De aanvraag blijft van curl

- **Datum:** 29 november 2026
- **Besluit:** de controle blijft de pagina met `curl` opvragen.
- **Waarom:** de host kan een andere client anders behandelen.
  Dan meten we niet meer wat nu faalt.
- **Alternatieven:** `fetch` van Node, zoals bij ds.heerenveen.org.

## De controle van de bronnenpagina is een script in Node

- **Datum:** 29 november 2026
- **Besluit:** de stap _Check the sources page on acceptance_ voert `apps/site/scripts/check-sources.js` uit, zonder dependencies.
  Het script start `curl` op de runner en `ssh` naar de host.
  - De regels voor veilig loggen staan op één plek, `apps/design-system-mcp/scripts/log-line.js`, ook voor de controles van ds.heerenveen.org.
    Daar staat nu ook het weghalen van de naam van het account.
  - Uit een pagina of melding gaan ook cookies.
    Na `Set-Cookie:`, `Cookie:` aan het begin van een regel en `document.cookie` valt de rest van de regel weg, tot de volgende tag.
    Van de headers toont de controle alleen `content-type`, `server` en het adres van een doorverwijzing.
  - Over SSH draaien twee opdrachten: een voor het adres van de runner en een met `curl`.
    Op de host komt daarvoor geen bestand of script.
  - `curl --include` zet de status en de headers voor de pagina, op de runner en op de host op dezelfde manier.
    De aanvraag zelf verandert daar niet van.
- **Waarom:** een test kan nu tonen dat de eisen gelijk bleven, dat het log de gegevens houdt en dat de host geen opdracht in het log kan zetten.
- **Alternatieven:** de shell in de workflow uitbreiden (dan test niets de lus of het veilig loggen); `log-line.js` naar `scripts/` in de hoofdmap verhuizen (netter voor twee apps, maar dan verandert ook de workflow die Storybook uitrolt).
- **Later:** zie _De controles melden zelf het adres van de runner, met gedeelde code_ (29 november 2026): de code die het adres vraagt en een opdracht op de host uitvoert, staat in `host-ssh.js`.
  De regels voor veilig loggen blijven in `log-line.js`.
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026): bij de wachtpagina draait `curl` op de host vaker, tot de pagina slaagt of de tijd om is.
  De code die vanaf de host vraagt, staat in `apps/design-system-mcp/scripts/from-host.js`, en `curl` leest daar geen instellingenbestand (`--disable`).

## We vragen mijn.host de wachtpagina uit te zetten

- **Datum:** 29 november 2026
- **Besluit:** we vragen de host om de wachtpagina op ds.heerenveen.org uit te zetten.
  De controle blijft even streng.
- **Waarom:** de oorzaak ligt vóór onze bestanden.
  Een oplossing bij de host helpt ook agents die de pagina misschien krijgen.
- **Alternatieven:** de bestanden over SSH op de host vergelijken (meteen groen, maar niemand toetst de site nog van buiten); bij precies deze pagina waarschuwen en slagen; alleen vastleggen dat je de run met de hand opnieuw start.
- **Later:** mijn.host kan de pagina niet uitzetten.
  Zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026).

## De mail aan mijn.host noemt ook acceptatie, het issue gaat over ds.heerenveen.org

- **Datum:** 29 november 2026
- **Besluit:** de vraag aan mijn.host noemt ook acceptatie en sc.heerenveen.org.
  Het issue is klaar als ds.heerenveen.org is afgehandeld.
- **Waarom:** één mail is genoeg, maar bij acceptatie is de oorzaak nog niet aangetoond.
- **Alternatieven:** beide controles in dit issue; acceptatie niet noemen.

## Zegt mijn.host nee tegen het uitzetten van de wachtpagina, dan beslissen we dan

- **Datum:** 29 november 2026
- **Besluit:** we leggen nu geen uitwijk vast.
  Kan of wil mijn.host het niet oplossen, dan komt er een nieuw issue.
- **Waarom:** de redenen van de host bepalen welke uitwijk past.
  We versoepelen niets op voorhand.
- **Alternatieven:** nu al afspreken dat de controle dan waarschuwt en slaagt; accepteren dat de run soms rood is.
- **Later:** mijn.host zei op 29 november 2026 nee.
  De uitwijk staat in _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026).

## Eerst allebei kopiëren, dan controleren

- **Datum:** 29 november 2026
- **Besluit:** de workflow kopieert Storybook en de MCP-server voordat ze een van beide controleert.
  Mislukt een kopie, dan stopt de run.
  Faalt de controle van Storybook, dan draait die van de MCP-server toch.
- **Waarom:** een wachtpagina bij de eerste controle houdt de nieuwe MCP-server niet meer tegen.
  De run blijft rood.
- **Nadeel:** een kapotte kopie van Storybook houdt de nieuwe MCP-server niet meer van de host.
  De build toetst de server wel tegen diezelfde Storybook, voordat de workflow iets kopieert.
- **Alternatieven:** de volgorde laten en wachten op de volgende groene run.
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026): krijgt de runner de wachtpagina en slaagt de controle vanaf de host, dan is de run groen.

## Een rode controle van ds.heerenveen.org toont het adres van de runner

- **Datum:** 29 november 2026
- **Besluit:** na een fout toont het log de tijd in UTC en het IP-adres van de runner, zoals de controle van acceptatie.
- **Waarom:** mijn.host kan daarmee in zijn eigen logs zoeken.
  Het is het adres van een runner van GitHub, niet van een bezoeker.
- **Alternatieven:** alleen de tijd en de pagina sturen, en het adres uit een rode run van acceptatie halen.

## Het bouwen wacht niet op het antwoord van mijn.host

- **Datum:** 29 november 2026
- **Besluit:** de pull request wordt samengevoegd zonder het antwoord van mijn.host.
  Dat antwoord komt later als reactie in het issue en in een kleine pull request.
- **Waarom:** de betere logs en de nieuwe volgorde helpen meteen, en we weten niet hoe snel de host antwoordt.
- **Alternatieven:** bouwen na het antwoord, in één pull request; het issue sluiten bij het samenvoegen en het antwoord in een nieuw issue volgen.
- **Later:** het antwoord staat in _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026).
  Er komt geen aparte pull request voor.

## De controles melden zelf het adres van de runner, met gedeelde code

- **Datum:** 29 november 2026
- **Besluit:** `check-storybook.js` en `check.js` vragen na een fout zelf het adres van de runner, met `apps/design-system-mcp/scripts/host-ssh.js`.
  `check-sources.js` gebruikt dezelfde code.
  - De twee stappen in de workflow krijgen daarvoor `SSH_HOST` en `SSH_USER`, en gebruiken de sleutel van de deploy.
    Met de naam van het account halen ze die ook uit wat de host stuurde.
  - Van het antwoord over SSH komt alleen een geldig IP-adres in het log.
- **Waarom:** zo staan de tijd, het adres en het antwoord in het log van dezelfde stap, zoals bij acceptatie.
  Eén test toetst de code voor alle drie de controles.
- **Nadeel:** falen beide controles, dan staat het adres twee keer in de run.
- **Alternatieven:** een eigen stap in de workflow na de controles (de scripts krijgen dan toch de naam van het account, en de tijd is die van na de laatste controle); de code in de scripts kopiëren (twee versies die uit elkaar lopen).

## De wachtpagina herkennen we aan haar titel in een HTML-antwoord

- **Datum:** 29 november 2026
- **Besluit:** een antwoord is de wachtpagina als `content-type` `text/html` is en de pagina de titel "One moment, please..." heeft.
  De status telt daarbij niet.
  De controle faalt zoals eerder, en zegt erbij dat het de wachtpagina is.
- **Waarom:** de titel is wat we op 29 november 2026 zagen.
  Een andere HTML-pagina krijgt de melding zo niet.
- **Nadeel:** verandert de host de titel, dan meldt het log alleen nog een verkeerd antwoord.
- **Alternatieven:** aan de header `server: openresty` herkennen (die kan ook bij een ander antwoord staan); elke HTML-pagina zo noemen (dan klopt de melding niet bij een pagina _404 Not Found_).
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026): de controle faalt niet meer meteen op deze pagina, maar vraagt eerst vanaf de host.
  Hoe we de pagina herkennen, blijft gelden.

## Bij de wachtpagina controleert de deploy vanaf de host

- **Datum:** 29 november 2026
- **Besluit:** krijgt de runner de wachtpagina, dan voert de deploy dezelfde controle uit vanaf de host.
  Slaagt die, dan is de run groen met een waarschuwing.
  - De controle vraagt eerst vanaf de runner, met dezelfde eisen en even lang als eerder.
  - Vanaf de host vraagt ze met `curl` over SSH hetzelfde adres, met dezelfde eisen en voor `/mcp` dezelfde aanroepen.
    Ze controleert het certificaat, volgt geen doorverwijzing en heeft opnieuw dezelfde tijd.
  - Een antwoord vanaf de host telt alleen als `curl` en `ssh` zonder fout eindigen.
  - `curl` leest op de host geen instellingenbestand (`--disable`).
    Zo kan zo'n bestand het certificaat niet overslaan of een doorverwijzing volgen.
  - Bij Storybook geldt dit per bestand: elk bestand vraagt de controle eerst vanaf de runner, en elk geeft een eigen waarschuwing.
  - De code staat in `apps/design-system-mcp/scripts/from-host.js`, ook voor acceptatie.
- **Antwoord van mijn.host** (29 november 2026, samengevat in #1733):
  - De pagina komt van Imunify360 WebShield.
    Die toont een controle in JavaScript als verkeer geautomatiseerd of verdacht lijkt.
  - Op gedeelde hosting kan mijn.host haar niet uitzetten, ook niet voor één domein, subdomein of pad.
  - Adressen toelaten kan ook niet, en de adressen van de runners wisselen bovendien steeds.
  - mijn.host raadt aan de User-Agent van een gewone browser mee te sturen en de aanvragen te spreiden.
    Voor controles zonder tussenpagina noemen ze een VPS.
- **Waarom:** mijn.host kan de pagina niet uitzetten.
  Vanaf de host toetsen we nog steeds de bestanden, de webserver en de app, en de meeste runs toetsen ook de weg van buiten.
  De aanvraag komt van onze eigen server, over onze eigen toegang, en doet zich niet voor als iets anders.
- **Nadeel:** in zo'n run toetst niemand de site van buiten.
  Een storing die alleen van buiten te zien is, bijvoorbeeld in de DNS of de firewall, merkt die run niet.
- **Alternatieven:** altijd vanaf de host controleren (dan toetst geen enkele deploy de weg van buiten); rood laten en met de hand opnieuw starten (dat was op 29 november te vaak nodig); een VPS (kosten en onderhoud); de User-Agent van een browser meesturen (een vermomming, en bij Lighthouse hielp die niet); een eigen User-Agent (waarschijnlijk zonder effect).

## Alleen de wachtpagina leidt naar de host

- **Datum:** 29 november 2026
- **Besluit:** alleen als de runner de wachtpagina krijgt, gaat de controle via de host.
  Bij `/mcp` mag een `GET` op `index.json` dat aantonen.
  - Het gaat om het laatste antwoord, als de tijd om is.
    Krijgt een latere poging geen antwoord, dan blijft het antwoord daarvoor het laatste.
  - Bij `/mcp` volgt de `GET` alleen als het laatste antwoord geen `200` is.
  - Elk ander fout antwoord, en geen enkel antwoord, maakt de run rood.
- **Waarom:** elk ander antwoord kan een echte fout zijn.
  Op een geweigerde `POST` antwoordt de beveiliging mogelijk anders dan met de wachtpagina.
- **Alternatieven:** na elke fout vanaf de host controleren; voor `/mcp` alleen op de wachtpagina letten; alleen de allerlaatste poging laten tellen (dan maakt één verbroken verbinding na de wachtpagina de run rood).

## Na een andere fout vraagt acceptatie de pagina nog één keer vanaf de host

- **Datum:** 29 november 2026
- **Besluit:** na een fout zonder wachtpagina vraagt de controle van `/bronnen` de pagina nog één keer vanaf de host op, alleen om te tonen wat die antwoordt.
  De run blijft rood.
  De controles van ds.heerenveen.org doen dat niet.
- **Waarom:** bij acceptatie zegt dat antwoord of de nieuwe versie op de host werkt, bijvoorbeeld na een mislukte migratie.
  Zo was het al, en een andere fout verandert niet.
- **Alternatieven:** de aanvraag weghalen (minder uitleg bij een rode run); hem ook aan de controles van ds.heerenveen.org geven (niet gevraagd).

## De beperking voor agents leggen we vast, we verhuizen niet

- **Datum:** 29 november 2026
- **Besluit:** we beschrijven dat agents in datacenters geweigerd kunnen worden.
  Het log toont wat `/mcp` een geweigerde runner antwoordt.
- **Waarom:** we hebben het voor `/mcp` niet gemeten, en verhuizen kost geld en onderhoud.
- **Alternatieven:** nu al onderzoeken waar de MCP-server anders kan draaien; niets vastleggen.

## Een cijfer van een supporter is een `decimal(3,1)` van 3 tot 9,5, en de gegeven cijfers blijven

- **Datum:** 5 december 2026
- **Besluit:** `grade` in `player_ratings` en `coach_ratings` is een `decimal(3,1)`, met een controle op 3 tot 9,5 in stappen van een half (#1956, migratie `0123_half_grades`).
  - De cijfers die al gegeven zijn, blijven: een 7 wordt 7.0.
    Een cijfer onder de 3 wordt 3 en een cijfer boven de 9,5 wordt 9,5, zodat de migratie op geen enkele database faalt.
  - Een venster dat open is tijdens de deploy blijft open, en de cijfers erin blijven geldig.
  - `gradeLimits` in het schema is het bereik van een nieuw cijfer (3 tot 9,5).
    `ratingLimits` blijft het bereik van een gemiddelde (1 tot 10), en de controles van `match_player_ratings`, `match_coach_ratings` en `old_season_ratings` blijven 1 tot 10, voor het archief van de Fansite.
  - Drizzle leest het cijfer als getal (`mode: 'number'`).
    Een kale query leest het als tekst, zoals "7.0".
- **Waarom:** de gemiddelden en de stap die een venster sluit (`closeRatingWindows`) blijven werken zoals ze zijn, en een query toont 7,5 als 7.5.
  Op acceptatie staan alleen 12 testcijfers van 6 tot 8, en Fans is niet open.
- **Alternatieven:** halve punten als `tinyint` (7,5 als 15), dan moet elke lezer en elk gemiddelde door twee delen; de cijfers op acceptatie wissen.

## De namen per periode komen één keer uit een vaste tabel, en daarna van de redactie

- **Datum:** 6 december 2026
- **Besluit:** een vaste tabel in `@fansite/db` (`clubNameHistory` in `club-name-history.ts`) heeft de namen van de 14 clubs die van naam veranderden, met hun start (#1968).
  Een stap na de migraties, naast `migrateStadiums` (in `migrateDatabase` en in `prepareDatabase`), vult `club_name_periods` voor elke club uit de tabel die bestaat, nog geen lijst heeft en waarvan de redactie nooit een lijst opsloeg of weghaalde (`club-name.save` of `club-name.reset` in het logboek).
  Daarna houdt de redactie de lijsten bij in het beheer.
  - **Een club vinden:** op zijn adres (slug), dat niet verandert als de club een andere naam krijgt.
  - **De namen in `club_names`:** de stap zet elke naam die de club nog niet heeft ook in `club_names`, zoals opslaan in het beheer doet.
    Hoort een naam bij een andere club, dan slaat de stap die hele club over en zegt hij dat in één regel van de uitvoer, met de naam en de andere club.
  - **Het logboek:** de stap schrijft er niets in, want geen redacteur deed het.
  - **Opnieuw draaien:** een club met een lijst slaat hij over, dus een tweede run schrijft niets.
    Een lijst die de redactie weghaalde, komt niet terug.
  - **Een naam vaker:** een club die naar een naam terugging, heeft die naam twee keer in zijn lijst, zoals ADO Den Haag (FC Den Haag, ADO Den Haag vanaf 1992/93, FC Den Haag vanaf 1994/95, ADO Den Haag vanaf 1996/97).
  - **De bron:** de geschiedenis van de namen in het artikel van elke club op nl.wikipedia, gelezen op 6 december 2026.
    FC Emmen staat er niet in: het artikel noemt alleen jaren (Emmen tot 2005, FC Emmen daarna) en geen seizoen.
  - **Wat niet verandert:** geen club krijgt een andere naam, slug of adres, en geen club wordt gesplitst of samengevoegd (de grens van #1964, in `importer.md`).
- **Waarom:** de lijst van de redactie is al de plek voor namen per periode, en de pagina's lezen haar al.
  Eén vulling uit gecontroleerde bronnen scheelt de redactie werk per club, en de pull request laat elke naam zien.
  Een stap die opnieuw kan draaien, werkt ook op productie, waar de clubs pas na de migraties komen.
- **Alternatieven:** een migratie met de namen (die draait op productie voordat er clubs zijn); de redactie typt de namen zelf in het beheer (niet nagekeken, en op productie nog een keer); de namen in de lijst van de importer, `clubFullNames` (dan mengt het vinden van een club met wat de site toont, en elke run van de import overschrijft wat de redactie veranderde).

## De tabellen van de mail over twijfelgevallen bewaren niet wie hem kreeg

- **Datum:** 13 december 2026
- **Besluit:** `doubtful_mails` en `doubtful_mail_items` bewaren het moment, de tijden en de berichten met hun kop, maar geen adres en geen account (#2091).
  De dumps en de kopie van acceptatie nemen ze daarom met alle rijen mee.
  De keuze `admin_users.doubtful_mail` komt mee in de kopie, net als de keuze voor de mail over Wikipedia.
- **Waarom:** wie welke mail kreeg, is een persoonsgegeven dat de site niet nodig heeft.
  Zonder dat gegeven kan de kopie de pagina van een mail gewoon tonen.
- **Alternatieven:** een rij per ontvanger, en die tabel leeg in de dumps en de kopie; de tabellen van de mail niet in de kopie.

## Een tegenstander krijgt zijn persoon ook als alleen een tussennaam verschilt

- **Datum:** 19 december 2026
- **Besluit:** `linkOpponentPersons` krijgt een laatste stap voor een regel van de tegenstander (#2204).
  Hij geldt als de selectie en het doelpunt niets geven, het paar van naam en club niet op `opponentPersonExceptions` staat en de volledige naam van niemand is.
  Past de volledige naam bij twee of meer personen, dan blijft de regel dus leeg, ook als een derde persoon een tussennaam heeft.
  - **Wat past:** beide namen hebben, zonder letter- of accentverschil, minstens twee woorden en de ene heeft er meer dan de andere.
    Het eerste en het laatste woord zijn gelijk, en alle woorden van de korte naam staan in dezelfde volgorde in de lange.
    Heeft de persoon een tussenvoegsel (`family_name_prefix`), dan staat dat in beide namen.
  - **Hoeveel:** alleen bij precies één persoon; bij twee of meer telt de regel als "past bij meer dan één persoon".
  - **Alle regels zonder persoon**, niet alleen spelers uit de selectie: ook bestaande regels, bij het opslaan van een verslag en bij het importeren van een verslag.
    De regel van de selectie blijft de naam precies vergelijken.
    Een naam die zo een persoon krijgt, zoekt de import niet meer op Wikipedia.
  - **Logboek:** elke koppeling staat er met de naam in de opstelling, de naam van de persoon en de club, en de telling noemt ze apart.
  - **Herstellen:** zet de naam en de club op `opponentPersonExceptions` en sla het verslag van die wedstrijd opnieuw op in het beheer.
    Alleen op de lijst zetten haalt een bestaande koppeling niet weg.
- **Waarom:** bronnen zoals de bestanden van TheStatsAPI schrijven soms een tussennaam die wij niet hebben, of andersom, en dan linkt de wedstrijd niet naar de speler.
  Op de kopie van acceptatie van 19 december 2026 gaf de stap 12 regels (9 namen) een persoon, en elke koppeling is nagelezen en klopt.
  We hebben van een club alleen de huidige selectie, niet die per seizoen, dus alleen de selectie zou maar 4 van de 12 koppelen.
  Met het logboek is elke koppeling na te lezen zonder nieuw scherm of mechanisme.
- **Alternatieven:** alleen het eerste en laatste woord vergelijken (ziet een weggelaten tussenvoegsel als tussennaam); het eerste woord met de hele achternaam (vindt maar 9 regels); alleen personen uit de huidige selectie van de club; de uitzonderingslijst ook bestaande koppelingen laten weghalen; alleen een telling in het logboek.
- **Let op:** bekende zwakke plekken zijn een naamgenoot van wie we maar één persoon kennen (zoals vader en zoon), een dubbele achternaam zonder tussenvoegsel en een tussenvoegsel dat alleen de opstelling heeft.
- **Later:** zie _Een keuze met de hand geldt per club en naam, gaat voor elke regel en kan ook "niemand" zijn_ in `importer.md`: een foute koppeling herstelt de redactie nu in het beheer; de lijst houdt nog nieuwe koppelingen tegen.
- **Later:** zie _Een koppeling die er is, blijft staan_ in `importer.md` (22 december 2026): een verslag dat de import opnieuw opslaat, houdt de personen die de regels hadden, behalve die van een paar op de lijst.

## Een opstelling bewaart haar volgorde in een eigen kolom

- **Datum:** 4 december 2026
- **Besluit:** `match_appearances` krijgt de kolom `place`, de plek van een speler in de opstelling van zijn team, vanaf 1 (#1937).
  Elke schrijver vult haar: de importer van het archief in de volgorde van het archief en Beheer in de volgorde van het formulier.
  De verslagen uit de bestanden van TheStatsAPI en van Wikipedia krijgen de volgorde van het verslag zelf, per team.
  De stap `jubileumboek` volgt met #1919.
  De lezers sorteren op het team (wij eerst), dan op `place` en dan op id.
  De migratie `0133_add_appearance_place` nummert de rijen die er al zijn per wedstrijd en team op id, zodat geen pagina verandert door de migratie alleen.
- **Waarom:** de pagina tekende de spelers in de volgorde van hun id.
  Na een nieuwe schrijfwijze van een naam verwijderde de importer de rij van die speler en voegde een nieuwe toe, en dan stond hij achteraan.
  In 127 wedstrijden van het archief stond zo minstens één speler in de verkeerde linie.
  De volgorde hoort bij het verslag, en een eigen kolom kan geen schrijver meer breken door een rij opnieuw toe te voegen.
- **Alternatieven:** de importer laat alle rijen van een wedstrijd opnieuw maken als de volgorde niet klopt (raakt doelpunten, kaarten en wissels die naar de rijen wijzen, en voorkomt het volgende geval niet).
  De redactie slaat elk verslag opnieuw op (honderden wedstrijden, en het formulier toonde dezelfde verkeerde volgorde).
  Laten zoals het is.
- **Later:** sinds 20 december 2026 draait de importer van het archief bij een formatie elke linie van onze basisspelers om (#2221, zie _De import van het archief draait elke linie van een formatie om_ in `importer.md`).

## De plek in een opstelling heeft geen unieke sleutel

- **Datum:** 4 december 2026
- **Besluit:** `place` heeft geen unieke sleutel per wedstrijd en team.
  Bij een gelijke plek beslist het id.
- **Waarom:** de importer past plekken één rij tegelijk aan, en een plek die even dubbel is, mag hem dan niet tegenhouden.
- **Alternatieven:** een unieke sleutel, met een omweg bij het omwisselen van twee plekken.

## Opslaan in Beheer verandert het stadion alleen als de redacteur dat doet

- **Datum:** 20 december 2026
- **Besluit:** opslaan verandert de koppeling met een stadion alleen als de redacteur het stadion verandert (#2226).
  - **In Beheer:** `saveEntry` schrijft `stadium_id` alleen als de redacteur een ander stadion uit de lijst kiest, de tekst verandert zonder een keuze, of "Uit de tekst" kiest.
    Alleen dan leidt `linkMatchToStadium` het stadion af uit de tekst.
  - **Het formulier:** "Stadion uit de lijst" toont het gekoppelde stadion als de tekst, de dag en de thuisclub het niet geven (`hasStadiumBesideText`), ook als de import het uit de thuisvelden invulde.
    Een stadion dat de redacteur daar laat staan, blijft, ook als de tekst verandert.
  - **Overnemen, terugzetten en de import:** `linkMatchToStadium` haalt de koppeling niet weg als de tekst en thuis of uit niet veranderen.
    Wisselen thuis en uit, dan leidt de import het stadion opnieuw af, want het stadion van de andere club klopt dan niet.
  - **Verloren stadions:** die komen met de hand terug, door het stadion in Beheer uit de lijst te kiezen.
    Er komt geen migratie en geen script.
- **Waarom:** een veld dat je niet aanraakt, mag niet veranderen.
  De kopie van acceptatie van 20 december 2026 telt geen verlies.
- **Alternatieven:** het stadion na het opslaan opnieuw uit de thuisvelden afleiden (dat geeft niet altijd hetzelfde stadion); een migratie of script dat het stadion uit `before_match` terugzet (pas de moeite waard bij tientallen wedstrijden).

## Een scheidsrechter is een eigen gegeven, met schrijfwijzen in een eigen tabel

- **Datum:** 20 december 2026
- **Besluit:** een scheidsrechter is een rij in `referees` en een wedstrijd verwijst ernaar met `matches.referee_id` (#2240).
  - **De naam en het land:** voornaam, tussenvoegsel, achternaam en een landcode uit `@fansite/shared/countries`.
    De naam wordt gesplitst zoals de site een naam als tekst splitst (`splitStoredName`, nu in `@fansite/shared/player-name`).
  - **De tekst blijft:** `matches.referee` blijft de tekst van de bron, naast het nummer.
    De import vergelijkt op die tekst, zoals bij stadions.
  - **Schrijfwijzen:** `referee_spellings` verwijst van elke bekende schrijfwijze naar één scheidsrechter.
    Een schrijfwijze die alleen in hoofdletters of accenten verschilt, is dezelfde, zoals "Björn" en "Bjorn".
    De stap na de migraties neemt eerst de namen met een land en dan die met accenten, zodat de naam met accenten blijft.
    Verder voegt de code alleen "Jol", "Koopman", "Temmink", "Wiedemeijer" en "Ronald Wiedemeijer" samen met de volle naam.
  - **De koppeling:** een stap na de migraties koppelt de bestaande wedstrijden, en elke schrijfactie die de tekst kan veranderen koppelt de wedstrijd opnieuw.
  - **Een vervanger:** de wedstrijd hoort bij de eerste man, en een lege opmerking krijgt een zin over de vervanger.
    De import van het archief van de Fansite geeft dezelfde zin, anders maakt een volgende import de opmerking weer leeg.
    Wie de opmerking in Beheer leegmaakt en de tekst laat staan, houdt haar leeg.
  - **Het land:** uit de afkorting tussen haakjes, en voor de Europese scheidsrechters zonder haakjes uit een lijst in de code.
    Die lijst komt voor dertien namen uit Wikidata (CC0) en voor de andere negen uit bronnen die de pull request van #2240 noemt.
    Het land wordt alleen gezet als de scheidsrechter wordt gemaakt, zodat een verbetering blijft staan.
    "SeM" (Servië en Montenegro) is een land dat niet meer bestaat en zegt niets.
  - **Eén tabel:** Nederland en Europa staan in dezelfde tabel; waar een scheidsrechter meetelt, volgt uit de competitie van de wedstrijd.
- **Waarom:** met een stuk tekst telt één man met twee schrijfwijzen dubbel en kan de site geen vlag tonen.
  Koppelen in code na de migraties gebruikt dezelfde regels als een nieuwe wedstrijd, en is te testen en te herhalen.
- **Alternatieven:** een vaste lijst met landen in de code en de naam als tekst bij de wedstrijd; de tekst vervangen door het nummer; twee tabellen voor Nederland en Europa; koppelen in SQL; landen uit Wikidata lezen in de importer (we speelden sinds 2012/13 niet meer in Europa, dus er komen zelden namen bij; die vult de redactie in).

## De statistieken per wedstrijd staan in `match_statistics`, met een kolom voor de bron

- **Datum:** 22 december 2026
- **Besluit:** de statistieken uit de bestanden van TheStatsAPI staan in `match_statistics`, met één rij per wedstrijd en een kolom `source` (`Oude fansite` of `TheStatsAPI`).
  Een rij heeft een kolom voor en een tegen, vanuit sc Heerenveen, voor hoekschoppen, buitenspel, overtredingen, balbezit, schoten, schoten op doel, grote kansen en verwachte doelpunten (xG, twee decimalen).
  Alle getallen mogen leeg zijn, ook de zes die de tabel al had.
  Leeg betekent "niet bekend", nooit 0.
  De rijen die er waren, houden hun getallen en krijgen de bron `Oude fansite` (#2344).
- **Waarom:** de wedstrijdpagina moet de bron en de licentie kunnen noemen, zoals bij de verslagen, en een wedstrijd heeft één rij.
  In de bestanden ontbreekt in 16 wedstrijden het buitenspel en in 108 de xG, en een 0 zou beweren dat er niets was.
  Een rij weglaten als één getal ontbreekt, zou de andere getallen kosten.
- **Alternatieven:** een nieuwe tabel naast de oude (twee plekken waar de pagina moet kijken); de bron afleiden uit de datum (breekt zodra er een bron bij komt); een kolom zonder lege waarden, met 0 voor "niet bekend" (valse nullen).
- **Keuze bij het bouwen:** `source` is een `varchar(20)` met een controle op de twee bronnen, en geen enum, want een enum geeft een rij zonder bron stilzwijgend zijn eerste waarde.

## De testinvoer van Fans gaat weg met één opdracht die eerst telt, alleen op acceptatie

- **Datum:** 22 december 2026
- **Besluit:** één opdracht, `packages/db/clear-fans.mjs`, verwijdert wat fans op acceptatie invulden (#2349).
  Ze staat in `packages/db/src` (`clear-fans-input.ts` met de logica, `clear-fans-command.ts` als startpunt), en `assemble` bundelt haar tot één bestand, zoals de back-upopdracht.
  - **Proefrun:** zonder vlag telt ze per tabel hoeveel rijen er zouden gaan, schrijft dat op en wijzigt niets.
  - **Echte run:** met `--remove` verwijdert ze alles in één transactie en schrijft per tabel hoeveel rijen er gingen.
    Gaat iets mis, dan blijft alles zoals het was.
  - **Alleen acceptatie:** ze stopt, in beide vormen, tenzij `SITE_ENV` `acceptance` is, voordat ze de database opent.
  - **Wat weg gaat:** `predictions`, `fantasy_picks`, `fantasy_player_lines`, `player_ratings`, `coach_ratings`, `quiz_entries`, `supporter_stories` en `supporter_reminders`; de rijen met bron `fans` van `match_player_ratings` en `match_coach_ratings`; de deelnemers en het gemiddelde van de quizzen van de redactie; en de regels van `audit_log` over verhalen en fans.
  - **Wat blijft:** de accounts van fans met hun instellingen en blokkades, hun sessies en inloglinks, de accounts van de redactie, alle quizzen en vragen, de rijen met bron `oude-fansite` en alles wat is geïmporteerd.
  - **De workflow:** `clear-fans.yml` start haar met de hand voor de omgeving acceptatie.
    Met `remove` op `nee` (de standaard) draait de proefrun; met `ja` maakt hij eerst een back-up en draait dan de opdracht met `--remove`.
    De aantallen komen in de samenvatting van de run.
  - **Een nieuwe tabel van een spel:** een test vergelijkt elke tabel met een kolom `supporter_id` met de lijst van deze opdracht en de lijst van wat blijft, en faalt als er een tabel in geen van beide staat.
  - **Geen migratie:** het is een opdracht, geen stap van de deploy of de import.
- **Waarom:** de volgende release noemt Fans openbaar, en niets van de invoer van testaccounts mag in de standen, gemiddelden of cijfers van het seizoen terechtkomen.
  Een proefrun en een back-up laten de projecteigenaar eerst kijken en zo nodig terugzetten.
  De opdracht staat in `packages/db`, naast de back-up, omdat ze alleen de database nodig heeft: de site en de importer laadt ze niet, en het ene bestand van `assemble` draait zonder `node_modules` op de host.
- **Alternatieven:** SQL één keer met de hand op de host (geen proefrun, geen test, geen bewaking tegen productie); de opdracht zelf op de host draaien zonder workflow (geen back-up vooraf, geen log); de opdracht in de importer zetten (die draait elk kwartier, dus een verkeerde vlag raakt de data van het spel); de opdracht na gebruik weghalen (een gat als er vóór de lancering nog een opruiming nodig is); de regels van het beheerlogboek bewaren (ze wijzen dan naar verhalen die er niet meer zijn).
- **Later:** dit is de enige code die regels van `audit_log` verwijdert; zie de **Later:**-regel bij _Het logboek van het beheer krijgt één schrijffunctie, en alleen toevoegen_ in `site.md`.

## De pool van de database is klein en in te stellen

- **Datum:** 22 december 2026
- **Besluit:** de host staat 20 verbindingen per gebruiker toe, en de site, de import van elk kwartier en een handmatige import delen ze (#2365).
  Daarom heeft de site standaard 2 verbindingen per appproces, een opdracht van de importer 3 en de migratie bij het starten 2.
  Elke instelling is een omgevingsvariabele, gelezen met `parseEnv`, met de standaardwaarden in `.env.example`: de grootte, de wachtrij, de tijd om te verbinden, de tijd om op een vrije verbinding te wachten en de tijd tot een stille verbinding sluit.
  `connect` krijgt ze als opties; zonder opties houdt het de standaardwaarden van de driver, voor tests en losse scripts.
  Een stille verbinding sluit na 30 seconden, en als alle verbindingen vrij zijn, sluit er binnen een seconde één.
- **Waarom:** de standaard van de driver (10 per proces, een wachtrij zonder grens, geen verbinding die sluit) is bij twee appprocessen al te veel voor 20, en dan wachten pagina's tot de voorkant van de host ze afbreekt.
  Met 2 en 3 past het bij 6 appprocessen: 12 + 3 + 3 + 2 = 20.
- **Alternatieven:** de standaard van 10 houden (breekt bij twee processen); een vaste kleine waarde in de code (dan is een andere limiet op productie een nieuwe release).
- **Keuze bij het bouwen:** de importer wacht zonder grens op een vrije verbinding en heeft geen grens op de wachtrij.
  Alleen een pagina hoeft snel te falen, en een importer die feeds naast elkaar leest, zou met een grens van 3 seconden zelf mislukken zodra de drie verbindingen bezet zijn.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie.md`): de teller die een bezoek oversloeg zonder vrije verbinding is weg; de pool en haar grenzen blijven voor de pagina's, de importer en de migratie.
- **Later:** mijn.host bevestigde op 22 december 2026 dat de 20 per databasegebruiker geldt en op gedeelde hosting vaststaat.
  Productie krijgt dus geen hogere limiet, maar met een eigen databasegebruiker wel een eigen 20.
  Meer geeft alleen een VPS (zie _De verbindingen met de database_ in [`acceptatieomgeving.md`](../acceptatieomgeving.md)).
- **Later:** sinds 23 december 2026 is de wachtrij standaard 1000 en heeft een appproces één pool (zie _De wachtrij van de database is 1000 en een appproces heeft één pool_).

## Een pagina faalt snel

- **Datum:** 22 december 2026
- **Besluit:** de wachtrij heeft een grens (standaard 50 wachtende queries), en een query die langer dan 3 seconden op een vrije verbinding wacht of niet binnen 3 seconden kan verbinden, faalt.
  De driver kent geen time-out voor het wachten op een vrije verbinding, dus `connect` zet daar zelf een bovenop.
  Een pagina die om deze reden faalt, toont de bestaande foutpagina met de status die Next.js geeft (200).
  Het antwoord is `Cache-Control: no-store`, en de e2e-test van de foutpagina toetst dat.
- **Waarom:** een bovengrens op de wachtrij en op het wachten maakt van een pagina die een minuut kruipt en wordt afgebroken, een foutpagina binnen een paar seconden.
- **Alternatieven:** de wachtrij laten zoals hij is (de pagina wacht, de voorkant breekt af).
- **Keuze bij het bouwen:** een aanvraag die opgaf, blijft in de wachtrij van de driver tot er een verbinding vrijkomt; die geeft hij dan meteen terug.
  De rij is daardoor kort bezet, en de grens van de wachtrij houdt hem klein.
  De wachtrij is op 50 gezet en niet op 8: een pagina stelt zelf al tot een stuk of tien queries tegelijk, dus bij 8 viel een pagina om bij twee gelijktijdige bezoekers (gezien in de e2e-tests van CI).
  De tijd om te wachten (3 seconden) is de eigenlijke bescherming.
- **Later:** sinds 23 december 2026 is de wachtrij standaard 1000 (zie _De wachtrij van de database is 1000 en een appproces heeft één pool_): de grens van 50 was bij een handvol pagina's tegelijk al vol.

## De teller van bezoeken geeft voorrang aan pagina's

- **Datum:** 22 december 2026
- **Besluit:** de teller telt hoogstens één bezoek tegelijk en slaat een bezoek over als er geen vrije verbinding is of als er al iemand wacht.
  Dat geldt ook voor de overgeslagen verzoeken (een bot).
  Een bezoek dat is overgeslagen, komt niet terug, en de proxy geeft de pagina nooit uit handen voor de database.
  Het logboek van de app krijgt hoogstens één regel per minuut met het aantal bezoeken dat zo is overgeslagen, apart voor 'geen verbinding vrij' en 'de teller was bezig'.
- **Waarom:** een telling is toch bij benadering, en een crawler pakt anders de verbindingen van echte pagina's.
- **Alternatieven:** het bezoek in het geheugen bewaren en later schrijven (meer code en geheugen voor een telling die toch bij benadering is).
- **Keuze bij het bouwen:** de teller vraagt vóór een bezoek of er een verbinding vrij is, en doet daarna de queries van dat bezoek (drie tot zeven) één voor één, elk op een verbinding uit de pool.
  Er wacht dus nooit meer dan één query van de teller in de wachtrij, maar een bezoek houdt geen verbinding vast tussen zijn queries.
  Eén verbinding voor het hele bezoek zou de teller aan een verbinding binden tot de tijd om te wachten voorbij is.
  De teller vraagt de pool naar een vrije verbinding via de lijsten van de driver zelf (`hasFreeConnection`), want de driver heeft daar geen openbare vraag voor.
  Verandert de driver die lijsten, dan antwoordt de functie "vrij" en blijft het tellen werken.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie.md`): de teller is weg, en `hasFreeConnection` ook.

## De ruststand uit de doelpunten wordt bewaard

- **Datum:** 22 december 2026
- **Besluit:** de ruststand die uit de doelpunten volgt, wordt bewaard met de bron `doelpunten` (#2360), en de wedstrijdpagina rekent hem nog steeds bij het lezen uit.
  - **De regel:** `halfTimeFromGoals` in `@fansite/shared/half-time-from-goals` geeft een ruststand voor een gespeelde wedstrijd met een uitslag als elk doelpunt een minuut heeft, het aantal doelpunten van elke kant in de reguliere speeltijd gelijk is aan de uitslag van die kant (bij verlenging de stand na 90 minuten, en zonder die stand niets) en geen doelpunt in minuut 46 of 47 staat zonder blessuretijd.
    De oude Fansite schreef geen blessuretijd, dus een doelpunt in 46 kan 45+1 zijn, en dat is niet te zien.
    Een wedstrijd zonder doelpunten en met uitslag 0–0 krijgt 0–0.
    Het verslag hoeft niet klaar te zijn.
  - **De stap:** `updateHalfTimeFromGoals` in `@fansite/db/half-time-from-goals` vult een lege ruststand, ververst een ruststand met de bron `doelpunten` en maakt hem leeg als de doelpunten niet meer voldoen.
    Een ruststand met de bron `redactie` of `oude-fansite` blijft altijd zoals hij is, en een tweede run verandert niets.
    De update noemt de bron die de stap zag, dus een stand die de redactie net bewaarde, wordt niet overschreven.
  - **Waar hij draait:** als laatste stap van de gewone import, en in de transactie waarin de redactie het verslag, de doelpunten of de uitslag van één wedstrijd bewaart, of zo'n invoer terugzet, zodat de redactie het meteen ziet.
    Een uitslag die verandert, maakt de ruststand nog steeds leeg (`dropHalfTimeThatNoLongerFits`), ook die met de bron `doelpunten`, en de volgende run leidt hem opnieuw af als het kan.
  - **Het formulier van het verslag:** het toont dezelfde ruststand als de wedstrijdpagina (`shownHalfTime` in `apps/site/src/half-time.ts`), ook als die niet bewaard is, met erbij "Uit de doelpunten" of "Uit het archief van de Fansite" in de uitleg van het veld, die het veld beschrijft.
    Een stand van de redactie krijgt geen vermelding.
    Slaat de redactie de getoonde stand ongewijzigd op, dan blijft bewaard wat er stond, met zijn bron; wijzigt of wist ze hem, dan wordt het `redactie`, of leeg, en dan vult de stap hem weer als de doelpunten het toelaten.
  - **De migratie:** `0139_add_half_time_source_doelpunten` voegt de waarde `doelpunten` toe aan `half_time_source`; de controle `matches_half_time_source_with_the_score` blijft zoals ze was.
  - **Ruststand ontbreekt:** het beheer telt een wedstrijd met een bewaarde ruststand niet meer mee, dus ook niet een met een ruststand uit de doelpunten.
  - **Niet overschreven:** de ruststanden van de oude Fansite die van de afgeleide afwijken (3 van de 531 vergeleken wedstrijden op de kopie van acceptatie van 22 december 2026), ook al spreken bij enkele haar eigen doelpuntminuten haar ruststand tegen.
- **Waarom:** cijfers over ruststanden moeten in de database kunnen rekenen, en bijna 700 wedstrijden hebben al alles wat daarvoor nodig is.
  De toets op de bestaande ruststanden gaf 541 van de 545 gelijk (met de regel voor minuut 46 en 47 erbij 528 van de 531 van het archief van de Fansite en 23 van de 23 van de redactie), en de regel laat de wedstrijden weg waarvan de minuut van een doelpunt te onzeker is.
- **Alternatieven:** niets bewaren en alleen bij het lezen afleiden, wat cijfers in de database onmogelijk maakt (de eerdere beslissing); bewaren met de bron `redactie`, waardoor niet meer te zien is wat de redactie zelf invulde; de afgeleide waarde nooit verversen, waardoor een gecorrigeerd doelpunt een oude ruststand laat staan.
- **Later:** de pagina van een wedstrijd toont en rekent de ruststand niet meer (#2453, 23 december 2026); `shownHalfTime` is er voor het formulier van het verslag.

## Een pagina die veel leest, stelt een vast aantal queries tegelijk

- **Datum:** 22 december 2026
- **Besluit:** een pagina mag niet meer queries tegelijk stellen naarmate er meer gegevens zijn (#2406).
  - **Verslagen samen:** de lijst van verslagen om na te kijken (`listReportsToCheck`), de punten en de stand van Fjouwer en de viertallen van een fan lezen hun verslagen met `readStoredReports` in `@fansite/db`, met een vast aantal queries.
    Bij Fjouwer komen de wedstrijden waarnaar tegelijk gevraagd wordt samen in één lezing, en elke wedstrijd houdt zijn eigen plek in de cache.
  - **Seizoenen na elkaar:** het zoeken naar wedstrijden en de pagina van een speler lezen de adressen van de wedstrijden met `getReportAddressesInTurn`, één seizoen tegelijk, ook over bezoeken heen.
- **Waarom:** de site heeft per appproces 2 verbindingen en laat hoogstens 50 queries wachten (zie _Een pagina faalt snel_).
  Verslag voor verslag of seizoen voor seizoen tegelijk lezen ging daar met de gegevens van nu overheen, en de pagina toonde een foutpagina.
- **Alternatieven:** verslagen één voor één lezen (past in de wachtrij, maar houdt de honderden queries; met 8 milliseconden vertraging per query duurde de startpagina van het beheer dan 5,7 seconden); een ruimere wachtrij (het aantal queries groeit mee); meer verbindingen (de host staat er 20 toe).
- **Keuze bij het bouwen:** de rij van de seizoenen geldt voor het hele appproces, niet per bezoek, want twee bezoeken tegelijk zouden anders samen over de grens kunnen gaan.
  Een bezoek waarvan de seizoenen al in het geheugen staan, wacht daardoor wel op het seizoen dat een ander bezoek net leest.

## Schrijfwijzen staan in een eigen tabel

- **Datum:** 22 december 2026
- **Besluit:** `person_spellings` heeft een rij per persoon en schrijfwijze: de tekst zoals de redacteur haar typte, haar `nameKey` en wanneer ze weggehaald is (#2398).
- **Waarom:** de import vergelijkt op `nameKey`, net als bij de keuzes van de redactie, en een persoon kan er meer hebben.
- **Alternatieven:** een lijst in een kolom van `persons`.

## De index op de datum van de berichten is alleen voor de nieuwste koppen

- **Datum:** 23 december 2026
- **Besluit:** `items` krijgt een index op `published_at` en `id` (#2428).
  Alleen de koppen op de homepage en de eerste pagina van `/nieuws`, zonder gekozen bron, mogen hem gebruiken.
  De andere lijsten en tellingen van berichten in `queries.ts` zeggen `IGNORE INDEX`, ook in hun subqueries.
  Het beheer zegt het niet op zijn eigen tabel: daar was geen merkbaar verschil (211 en 221 milliseconden voor de getoonde koppen in Berichten).
  De migratie bouwt de index met `ALGORITHM=INPLACE LOCK=NONE`, zodat de import en de site ondertussen kunnen lezen en schrijven.
- **Waarom:** op een kopie van acceptatie (41.754 berichten) ging de homepage van 229 naar 43 milliseconden en de eerste nieuwspagina van 230 naar 70.
  Zonder de hints nam MariaDB de index ook elders, en dat was trager: de lijst van podcasts ging van 2 naar 287 milliseconden en de laatste pagina van het archief van 219 naar 340.
- **Alternatieven:** de index zonder hints (maakt andere pagina's trager); de hint ook weglaten op de tweede tot en met vierde nieuwspagina, die iets sneller zouden zijn (de grens schuift met de gegevens); de queries herschrijven of per bericht bewaren of het getoond wordt (veel groter).

## De wachtrij van de database is 1000 en een appproces heeft één pool

- **Datum:** 23 december 2026
- **Besluit:** `DATABASE_QUEUE_LIMIT` is standaard 1000 (was 50), en een appproces heeft voor pagina's en routes samen één pool (#2448).
  De pool staat op `globalThis`, want de build zet de module in meer dan één bundel.
  De pool van de migratie bij het starten blijft apart.
- **Waarom:** een spelerspagina die niet in het geheugen staat, zet tot 11 queries in de wachtrij.
  Een handvol pagina's tegelijk vulde de wachtrij van 50, en elke volgende query faalde direct.
  De tijd die een query mag wachten (3 seconden) is al de rem.
  Twee pools per proces maakten de rekensom met de 20 van de host fout.
- **Alternatieven:** geen grens (bij een database die blijft hangen groeit de wachtrij zonder eind); een grotere pool (hielp niet, en past niet in de 20 bij 6 processen); minder queries tegelijk per pagina (meer code, en bij 100 pagina's zit 50 dan nog vol); lezingen delen tussen verzoeken (gebeurt al per speler, maar een piek vraagt verschillende spelers); de som op 4 per proces zetten met `DATABASE_POOL_SIZE=1` (halveert wat pagina's krijgen).

## De steekwoorden staan bij de persoon, en zonder steekwoorden verandert de vingerafdruk niet

- **Datum:** 24 december 2026
- **Besluit:** de steekwoorden staan in `persons.biography_hints`, met `NULL` voor niets (#2507).
  - Geen import vult of wist de kolom, en bij het samenvoegen van twee personen blijven de regels van beide, die van de blijvende persoon eerst.
  - Ze komen mee in de kopie van acceptatie, zoals de rest van `persons`.
  - `introductions facts` toont ze naast het feitenblad, en `introductions hinted` noemt de spelers met steekwoorden en zonder tekst.
  - De `factsHash` neemt ze alleen mee als ze er zijn.
  - De migratie `0145_add_person_biography_hints` is herhaalbaar: `ADD COLUMN IF NOT EXISTS`.
    Terugdraaien op de host: `ALTER TABLE persons DROP COLUMN biography_hints`, alleen samen met de code van daarvoor; de steekwoorden zijn dan weg.
- **Waarom:** een steekwoord hoort bij de persoon in elk seizoen.
  De teksten die er al zijn, houden zo hun vingerafdruk, en alleen een nieuw of gewijzigd steekwoord vraagt een verversing.
- **Alternatieven:** een eigen tabel met een rij per steekwoord (meer code voor wat alleen als tekst wordt gelezen); de steekwoorden in het feitenblad zelf (de controle zou dan elke naam en elk getal eruit goedkeuren).
