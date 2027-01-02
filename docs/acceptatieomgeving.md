# Acceptatieomgeving

De acceptatieomgeving staat op <https://acc.sc.heerenveen.org>.
Het is een tweede website op de gedeelde hosting van mijn.host, naast het forum.
Alleen de redactie komt erin (zie _De poort_).
Elke merge naar `main` zet er een nieuwe versie van de site op.
Acceptatie is de automatische poort voor productie: slaagt de deploy hier en slaagt CI, dan gaat dezelfde commit vanzelf naar productie (zie [`productie.md`](productie.md)).

Op de host haalt de importer elke 15 minuten de koppen op van de bronnen.
De redactie werkt op productie, dus de gegevens van acceptatie lopen achter.
De eigenaar kan ze verversen met die van productie (zie _Acceptatie verversen met de gegevens van productie_).
Dit bestand zegt hoe dat werkt, wat de eigenaar eenmalig zelf instelt, en hoe je controleert dat het klopt.
Elke nacht maakt cron ook een dump van de database, en [`back-ups.md`](back-ups.md) zegt hoe je die instelt en terugzet.

## Zo werkt het

De workflow [`acceptance.yml`](../.github/workflows/acceptance.yml) doet bij elke merge naar `main` acht dingen.
De stappen die hij met productie deelt, staan in [`.github/actions/deploy`](../.github/actions/deploy/action.yml).

1. Hij bouwt de site (`pnpm --filter site build`) en zet het resultaat in één map (`pnpm --filter site assemble`), met de migraties en de importer erbij.
   De importer is één JavaScript-bestand, `apps/importer/import.mjs`, dat `esbuild` maakt.
2. Hij start die map zoals de host dat doet en controleert wat een bezoeker en een zoekmachine krijgen (`pnpm --filter site smoke`).
   Daarvoor start de workflow een eigen MariaDB die na de run weer weg is.
   De rooktest maakt daarop lege databases, en de site maakt er zelf de tabellen en de echte bronnen in.
   Ook als de database niet bereikbaar is, controleert hij dat de homepage en `/bronnen` de foutpagina tonen.
3. Hij draait de importer één keer uit die map, op dezelfde MariaDB.
   De database krijgt de tabellen maar niet de seed, dus er zijn geen feeds.
   De importer draait met `--no-wikipedia` en vraagt Wikipedia en Wikidata niets, dus geen echte site.
   Start de importer niet of bereikt hij de database niet, dan wordt de run rood.
   De run wordt ook rood als een van deze stappen niet lukt: het opruimen van accounts van fans, het opruimen van berichten, de herinneringen, het sluiten van Uitblinker, de mail met twijfelgevallen of het opruimen van irrelevante berichten.
   De importer geeft dan alleen een waarschuwing, en `scripts/check-trial-import.js` noemt die regel in de fout van de stap.
   Een waarschuwing over een andere site, zoals Wikipedia die niet antwoordt, maakt de run niet rood.
   De proefrun draait met `SITE_ENV=local`, dus zonder instellingen van de host en zonder mailserver.
   De database is leeg, dus de proefrun verstuurt geen mail en toetst het mailen zelf niet.
4. Hij maakt op de host een dump van de database, met `packages/db/backup.mjs` van de versie die daar dan staat (#347).
   De site draait de migraties als ze start, dus zo staat er een verse dump klaar als een migratie misgaat.
   De dump komt in dezelfde map als de nachtelijke, en de samenvatting van de run noemt het bestand (zie [Back-ups](back-ups.md)).
   Mislukt de dump, ontbreekt `backup.mjs` bij een versie die er al staat of is de host niet te bereiken, dan kopieert hij niets en is de run rood.
   Alleen als er nog geen versie van de site op de host staat, slaat hij de dump over, en de samenvatting zegt dat.
5. Hij kopieert de map met rsync over SSH, op poort 26, naar een aparte map naast de map van de app: `<map van de app>.new`.
   De draaiende app verandert dan nog niet.
   Is de kopie klaar, dan zet hij er het bestand `.release` in, dat zegt dat de map compleet is.
   Daarna kopieert hij de storingspagina `storing.html` naar de documentroot (zie _De storingspagina_).
6. Hij wisselt op de host in één SSH-opdracht de mappen om en herstart de app (zie _De wissel_).
   De kopieën van stap 5 en deze wissel probeert hij zo nodig nog eens (zie _Opnieuw proberen bij een haperende verbinding_).
7. Hij vraagt <https://acc.sc.heerenveen.org/gezondheid> op, tot een minuut lang.
   Dat is de enige pagina over de site die de poort openlaat (zie _De poort_).
   Ze antwoordt met 200 en "De site en de database zijn in orde." als de laatste migratie is gedraaid, de Leeuwarder Courant in het register staat en de testbron Testkrant er niet staat.
   Anders antwoordt ze met 503 en "Niet in orde.".
   Zo geeft een migratie die op de host mislukt, een rode run.
   Hij vraagt de pagina met `curl` op, volgt geen doorverwijzing en wacht per aanvraag hoogstens 10 seconden.
   Na een mislukte aanvraag wacht hij 5 seconden (`apps/site/scripts/check-sources.js`).
   Krijgt de runner de wachtpagina van de host tegen bots, dan controleert hij vanaf de host (zie _Een waarschuwing bij de controle_).
   _Een rode controle van `/gezondheid`_ zegt wat een rode run toont.
8. Hij controleert op de host of de importer kan mailen, met `import.mjs --check-mail` en `~/fansite-acceptatie.env`, het bestand van de cronjob.
   Er gaat geen mail weg.
   Zie _Een rode controle van de mail_.

### De wissel

De wissel staat in `scripts/release-swap.sh`, dat `scripts/swap-on-host.sh` als één opdracht naar de host stuurt.
Hij doet dit:

1. Hij controleert dat `<map van de app>.new` compleet is.
   Is dat niet zo, dan verandert er niets en is de run rood.
2. Hij neemt `stderr.log`, `tmp/` en een `.htaccess` uit de map van de app mee naar de nieuwe map.
3. Hij verwijdert `<map van de app>.previous`, de versie van de deploy daarvoor.
4. De map van de app wordt `<map van de app>.previous`, en de nieuwe map krijgt de plek van de app.
5. Hij raakt `tmp/restart.txt` aan, zodat de host de app opnieuw start.

Op de host staan zo hoogstens drie versies: de huidige, de vorige en tijdens een deploy de nieuwe.
Houd dus ruimte op de schijf voor drie versies.
Elke deploy kopieert de hele map opnieuw.

Het adres van de app, de instellingen in DirectAdmin en de cronjobs veranderen niet, want het pad van de app blijft hetzelfde.
Een verzoek dat precies tijdens de wissel loopt, kan nog een fout geven, omdat het oude proces dan nog niet gestopt is.

De wissel mag twee keer draaien.
Draait er al een, bijvoorbeeld na een weggevallen verbinding, dan wacht de tweede tot hij klaar is, hoogstens 5 minuten.
Daarvoor maakt hij de map `<map van de app>.lock`, die hij na afloop weghaalt.
Een slot van een gestopt script neemt hij pas na 15 minuten over.
Zegt de run "Another swap is still running", wacht dan 15 minuten of verwijder de map op de host met `rmdir app.lock`.
Is de nieuwe versie er al, dan herstart hij alleen.
Brak hij tussen stap 4 en het einde af, dan maakt de volgende poging hem af.
Lukt het niet om de nieuwe map te verplaatsen, dan zet hij de vorige terug.
Wil je zien wat hij zou doen, zonder iets te veranderen, draai dan op de host `sh release-swap.sh --dry-run <map van de app> <inhoud van .release in de nieuwe map>`.
Het script staat niet op de host: kopieer `scripts/release-swap.sh` er eerst heen.

### Teruggaan naar de vorige versie

Antwoordt de site na een deploy niet, of klopt hij niet, dan zet je de vorige map terug.
Log in met SSH en draai op één regel:

```sh
cd $HOME/domains/acc.sc.heerenveen.org && test -d app.previous && test ! -e app.new && mv app app.new && mv app.previous app && mkdir -p app/tmp && touch app/tmp/restart.txt
```

- Vervang `app` door de naam van jouw map, als die anders heet (`DEPLOY_PATH`).
- De versie die stuk was, staat daarna in `app.new`.
  De volgende deploy schrijft die map opnieuw.
- Doet de regel niets, dan is er geen `app.previous`, of staat er nog een `app.new` van een mislukte deploy.
  Kijk met `ls`, en verwijder `app.new` met `rm -rf app.new`.
- Staat er door een mislukte wissel geen `app`, dan is `mv app.previous app && touch app/tmp/restart.txt` genoeg.
- Ga eerst terug en start de deploy pas daarna opnieuw.
  Een nieuwe deploy maakt van de kapotte versie de vorige.
- Heeft de nieuwe versie een migratie gedraaid, dan kent de oude code de database misschien niet.
  Zie _Teruggaan_ in [`productie.md`](productie.md).
- De volgende merge naar `main` zet de nieuwe code er weer op.
  Draai de wijziging dus eerst terug.

### Opnieuw proberen bij een haperende verbinding

De runner van GitHub bereikt de host soms niet.
Daarom probeert elk van de drie stappen die iets op de host zetten, en de dump daarvoor, het om de 30 seconden opnieuw, tot 15 minuten na de eerste poging: _Back up the database on the host_, _Copy the folder to the host_, _Copy the error page to the document root_ en _Swap the folders and restart the app_.
Het bestand `.release` en de controle van de mail proberen het tot 5 minuten.
Een poging om te verbinden stopt na 30 seconden (`ConnectTimeout=30`).
Ook een andere fout van `rsync` of `ssh` leidt tot een nieuwe poging, want beide opdrachten mogen zonder schade twee keer draaien.
De dump probeert alleen een mislukte verbinding opnieuw: een dump die de host zelf afkeurt, is meteen rood.
Valt de verbinding tijdens een dump weg, dan kan er een dump extra in de map komen.

Het log zegt na elke mislukte poging welke het was en hoeveel seconden er nog zijn, bijvoorbeeld "Attempt 1 failed with exit code 255. Trying again in 30 seconds; 870 seconds left", en de run toont dat als waarschuwing.
Zijn de 15 minuten om, dan is de stap rood en draaien de stappen erna niet.
Start de run dan met de hand opnieuw met _Re-run failed jobs_.
Valt een kopie halverwege uit en lukt geen enkele poging, dan blijft de map van de app zoals hij was.
Weigert de host de wissel zelf, dan is de run meteen rood en probeert hij niet opnieuw.

De pogingen staan in `scripts/retry.sh`, dat ook `storybook.yml` gebruikt.
De controle of de importer kan mailen probeert een mislukte verbinding ook opnieuw, tot 5 minuten.
Een controle die iets afkeurt, probeert hij niet opnieuw.
De taak _Deploy to acceptance_ stopt na 90 minuten (`timeout-minutes`): de dump en drie stappen van hoogstens 15 minuten, `.release` en die controle van hoogstens 5 en ongeveer tien minuten gewoon werk.
De controles van de pagina's na de deploy proberen op hun eigen manier opnieuw.
De workflows die met de hand gegevens importeren, proberen niet opnieuw.

Op de server bouwen we niets.
De map bevat de standalone build van Next.js met zijn eigen `node_modules`, zonder symbolische links.
Waarom dat zo is, staat onder _Wat de eerste deploy ons leerde_.
De importer heeft geen `node_modules` nodig: alles wat hij gebruikt, zit in zijn ene bestand.

Ontbreekt een van de geheimen hieronder, dan doet de workflow alleen stap 1 tot en met 3 en meldt dat het kopiëren is overgeslagen.
Stap 4 tot en met 8 vervallen dan.
`main` wordt er niet rood van.

De site leest bij het opstarten de variabelen `SITE_ENV` en `DATABASE_URL`, en de vijf van de mail: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` en `MAIL_FROM`.
Op acceptatie is `SITE_ENV` `acceptance`.
Dan krijgt elk antwoord de header `X-Robots-Tag: noindex, nofollow`.
`/robots.txt` weigert daar alleen `/beheer` en noemt geen sitemap: een zoekmachine moet een pagina kunnen ophalen om de header te zien.
`DATABASE_URL` wijst naar de database van acceptatie (stap 3 hieronder), en de mailvariabelen naar de brievenbus van de redactie (stap 11).
Zonder een van deze start de site niet.

Voor de herinnering van de Foarsizzing zet je `FANS_REMINDER_SECRET`.
Kies minstens 32 willekeurige tekens.
Zet de variabele bij de omgevingsvariabelen van de app en in het bestand van de cronrun (`~/fansite-acceptatie.env`).
Zonder die variabele stuurt de import geen herinnering.
`FANS_REMINDER_HOUR` (standaard 9) en `FANS_REMINDER_LIMIT` (standaard 100 per run) zijn optioneel; kijk eerst naar de zendlimiet per uur van de hosting voordat je de limiet verhoogt.

Voor de Sportcast van Omrop Fryslân zet je `YOUTUBE_API_KEY`, de sleutel van de YouTube Data API.
Je maakt hem aan in een Google Cloud-project, beperkt hem tot de YouTube Data API v3, en zet hem alleen in het bestand van de cronrun (`~/fansite-acceptatie.env`), met een editor en niet met `echo`.
De site leest hem niet, en hij hoort nooit in de repository, in een issue of in een log.
Zonder die variabele slaat de import de Sportcast over, met een regel in het logboek (`YOUTUBE_API_KEY is not set`), en lopen de andere bronnen door.
Daarna staat de Sportcast na één run van de import bij de podcasts, met elke aflevering; `pnpm run import:status` toont de bron als de andere feeds (zie _De YouTube-lezer_ in de [README van de importer](../apps/importer/README.md)).

### De verbindingen met de database

De database van de host staat per databasegebruiker hoogstens 20 verbindingen tegelijk toe (gemeten op 22 december 2026, en die dag bevestigd door mijn.host).
De grens geldt voor de gebruiker, niet voor de database: ook phpMyAdmin telt mee als je daar met die gebruiker inlogt.
Ze staat vast op elk pakket met gedeelde hosting, ook op een duurder pakket.
Alleen een VPS geeft er meer.
De site, de import van elk kwartier, een handmatige import en de start van de app delen die 20.
Zijn ze op, dan krijgt een pagina een time-out (`connect ETIMEDOUT`) of de melding dat de gebruiker te veel actieve verbindingen heeft, en breekt de voorkant van de host het verzoek af.
Daarom zijn de pools klein en in te stellen, in dezelfde omgeving als `DATABASE_URL`.
De waarden hieronder zijn de standaardwaarden, ook als je niets zet:

| Variabele                     | Standaard | Wat het doet                                                                                        |
| ----------------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| `DATABASE_POOL_SIZE`          | 2         | Verbindingen van de site in elk appproces.                                                          |
| `DATABASE_IMPORTER_POOL_SIZE` | 3         | Verbindingen van één opdracht van de importer, ook een handmatige import.                           |
| `DATABASE_QUEUE_LIMIT`        | 1000      | Queries van de site die op een vrije verbinding wachten; de volgende faalt direct. 0 is geen grens. |
| `DATABASE_ACQUIRE_TIMEOUT_MS` | 10000     | Hoe lang een query van de site op een vrije verbinding wacht voor hij faalt. 0 wacht tot het lukt.  |
| `DATABASE_CONNECT_TIMEOUT_MS` | 3000      | Hoe lang een nieuwe verbinding mag duren.                                                           |
| `DATABASE_IDLE_TIMEOUT_MS`    | 30000     | Na hoeveel stilte een verbinding sluit.                                                             |

Een appproces heeft voor de pagina's en de routes samen één pool.
De migratie bij het starten van de app gebruikt altijd twee verbindingen: één voor het slot (`GET_LOCK`) en één voor de migraties zelf.
De importer wacht zo lang als nodig op een vrije verbinding en heeft geen grens op de wachtrij: alleen een pagina moet snel falen.
Een ongeldige waarde stopt de site en elke opdracht van de importer bij het starten, met één melding die de variabele noemt.
De site leest ze uit de omgevingsvariabelen van de app.
De importer leest ze uit hetzelfde bestand als `DATABASE_URL` (`~/fansite-acceptatie.env`).
Zet je niets, dan gelden de standaardwaarden.

Een verbinding die niets doet, sluit.
Zijn alle verbindingen vrij, dan sluit er binnen een seconde één, en elke vrije verbinding sluit na de tijd van `DATABASE_IDLE_TIMEOUT_MS`.
De host stopt de app toch na 300 seconden zonder verzoek, en een app die stil staat houdt dan geen verbinding meer vast.

**De rekensom met een limiet van 20.**
In het ergste geval is het totaal 2 × het aantal appprocessen + 3 (de import van elk kwartier) + 3 (een handmatige import) + 2 (de start van de app).
Met 6 appprocessen is dat 12 + 3 + 3 + 2 = 20.
Met meer processen past het niet meer, en dan moet de pool van de site kleiner (`DATABASE_POOL_SIZE=1`).
Tel dus eerst hoeveel processen er zijn (zie _Meten op de host_).

**Productie en een VPS.**
Productie heeft een eigen databasegebruiker, en daarmee haar eigen 20 (zie [`productie-instellen.md`](productie-instellen.md)).
De som is daar dezelfde.
Op een VPS kan de limiet hoger zijn, en dan reken je opnieuw.
Bij 40 kun je met 6 processen `DATABASE_POOL_SIZE` op 4 zetten: 24 + 3 + 3 + 2 = 32.
De waarden gelden na een herstart van de app.

**Meten op de host.**
Kijk tijdens een drukke minuut naar het aantal verbindingen van de gebruiker, en tel de appprocessen:

```sh
mariadb -e 'SHOW PROCESSLIST'
ps -u "$USER" -o pid,etime,rss,args | grep -E 'lsnode|next-server'
```

Het eerste commando toont elke verbinding; tel de rijen van onze gebruiker.
Het tweede toont de processen van de app, en dat aantal gebruik je in de som.
LiteSpeed start de app met `lsnode`, maar Next.js hernoemt zijn proces naar `next-server`.
Zoek je alleen op `lsnode`, dan mis je processen.
Op een limiet van 20 mag het aantal verbindingen nooit boven de 20 komen.

**Oude processen na een deploy.**
Na een deploy blijven oude processen vaak draaien.
Je herkent ze aan een looptijd (`ELAPSED`) die langer is dan de tijd sinds de laatste deploy.
Ze kosten geheugen.
Hun stille verbindingen sluiten na de tijd van `DATABASE_IDLE_TIMEOUT_MS`.

Wat de bezoeker ziet als er toch geen verbinding vrij is: de foutpagina "Er ging iets mis", met de status die Next.js geeft (200), en een antwoord dat een cache niet bewaart (`Cache-Control: no-store`).

### De deelafbeeldingen van spelers

Elke spelerspagina heeft een eigen afbeelding voor bij het delen, die de app tekent als iemand ze opvraagt.
Op 29 december 2026 hebben we op acceptatie gemeten of de host dat aankan.
In twee runs vroegen we elk dertig spelersafbeeldingen op, na elkaar.
Run 2 liep op een vers appproces.
In beide runs kwamen alle dertig binnen als eigen afbeelding: PNG's van 1200 bij 630 pixels, van 38 tot 49 kB.

|               | Run 1 (22.49 uur) | Run 2 (23.07 uur) |
| ------------- | ----------------- | ----------------- |
| Eerste        | 0,28 s            | 0,53 s            |
| Traagste      | 0,36 s            | 0,53 s            |
| Mediaan       | 0,26 s            | 0,27 s            |
| Alle 30 samen | 7,8 s             | 8,3 s             |

- Er draaide één appproces.
- Vóór run 1 gebruikte een proces dat 36 minuten draaide 283.372 KB.
- Vóór run 2 gebruikte het proces 181.680 KB, en dertien seconden erna 233.124 KB.
  De grens van issue #2902 is 700 MB per appproces.
- _Resource Usage_ in DirectAdmin meldde op 29 december tot 23.10 uur geen geraakte grens.
- Het logboek van de app had geen regel over geheugen of een gestopt proces.
- De link van een speler, geplakt in een chat, toonde de kaart met de naam en de cijfers.

Niet gemeten:

- een koude start van de app (in beide runs was ze wakker);
- afbeeldingen die op hetzelfde moment worden opgevraagd;
- meerdere appprocessen tegelijk.

## Een stilval lezen

De app schrijft op wat langer dan 1 seconde duurde (#2986).
De regels staan in `stderr.log` in de map van de app, ook op productie.
Elke regel begint met de datum en tijd in UTC en het nummer van het proces:

```text
2027-01-01T12:00:00.000Z [pid 1234] slow: query 1250 ms, select items, sources
```

| Na `slow:`                                                         | Wat het betekent                                                                                                          |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `measuring is on, lines for what takes more than 1000 ms`          | De meting staat aan. Deze regel komt na elke start.                                                                       |
| `first answered request 320 ms`                                    | De meting ziet verzoeken. Deze regel komt na elke start, hoe snel het verzoek ook was.                                    |
| `connection 1500 ms, existing connection, 3 queries waiting`       | Een query wachtte op een vrije verbinding. Er wachtten er op dat moment hoogstens 3 tegelijk.                             |
| `connection 3000 ms, new connection, 0 queries waiting, failed: …` | Een nieuwe verbinding met de database duurde lang of mislukte. Achter `failed:` staat de code van de fout.                |
| `query 1250 ms, select items, sources`                             | De database deed lang over een query, met het soort opdracht en de tabellen. Wachten op een slot in de database telt mee. |
| `delay 6200 ms, 40 ms processor time`                              | De app zelf liep achter. Bij weinig rekentijd stond het proces stil; bij veel rekentijd was het aan het rekenen.          |
| `request 2400 ms, /spelers, 12 requests at once`                   | Een verzoek in de app duurde lang, gemeten tot het antwoord weg was. Een trage bezoeker telt dus mee.                     |
| `skipped 15 lines`                                                 | Een proces schrijft hoogstens 30 regels per minuut. Zoveel zijn er overgeslagen.                                          |

Zo lees je een stilval:

1. Zoek de regels rond het tijdstip, in UTC.
   In de winter loopt de Nederlandse tijd 1 uur voor, in de zomer 2 uur.
2. Een regel met `delay` gaat voor: de app zelf of de machine waarop ze draait stond stil of was druk.
   Lopende queries, wachtende verbindingen en verzoeken krijgen in die tijd ook een regel, dus lees die niet als oorzaak.
3. Regels met `connection` of `query` zonder `delay` uit dezelfde tijd wijzen naar de database of de verbindingen ermee.
4. Alleen regels met `request` betekenen dat de app lang deed over een verzoek, terwijl geen enkele verbinding, query of timer meer dan 1 seconde nam.
   Veel kortere wachttijden na elkaar kunnen dan nog steeds de oorzaak zijn.
5. Staat er niets, dan zat de vertraging vóór de app: bij de webserver, de host of het netwerk.
   Zo kan het opzetten van de beveiligde verbinding (TLS) seconden duren zonder dat de app het verzoek al heeft.

Een eerste deel van een pad dat geen map van `app` of bestand van de site is, staat als `other`.
Het eerste deel van een pad is het enige wat er van een adres staat.
De migraties bij het starten en de importer meet de app niet.

## Wat de host toestaat

Dit zei mijn.host op 22 december 2026.

- **Rekenkracht en geheugen.**
  Het account heeft 4 cores en 4 GB geheugen voor alles wat erop staat.
  DirectAdmin toonde op 31 december 2026 een lagere grens voor het geheugen: 3 GB.
  Daar rekent de bewaking van de host mee (zie _De bewaking_ in [`productie.md`](productie.md)).
  Er is geen aparte grens per app.
  DirectAdmin toont het gebruik onder _Extra Features_, _Resource Usage_, en ook wanneer een grens is geraakt.
- **Stoppen.**
  De app stopt na 300 seconden zonder verzoek en start weer bij het volgende.
  Dat is normaal, en in het logboek staat dan `lsnode: no request in 300 seconds, exit`.
- **Logbestanden van de webserver.**
  Ze staan in `domains/sc.heerenveen.org/logs/`, voor acceptatie als `<maand>-<jaar>.acc.tar.gz*`.
  Daarin staan het toegangslog en het foutenlog, ook met afgebroken verzoeken.
  De regels van vandaag zie je in DirectAdmin onder _System Info & Files_, _Site Summary & Logs_.
- **HTTP/3.**
  Dat kan alleen de host uitzetten, per domein en op verzoek.

## Het schema en de bronnen

De site zet de database zelf klaar als de host hem start.
Dat gebeurt in `register()` in `apps/site/src/instrumentation.ts`, en de site beantwoordt pas daarna verzoeken:

1. Hij draait de migraties die de database nog niet had.
   `assemble` zet ze in `packages/db/drizzle` van de map, twee mappen boven `apps/site`, want Next.js neemt de SQL-bestanden zelf niet mee.
2. Met `SITE_ENV=acceptance` of `production` zet hij daarna de echte bronnen uit de seed in het register: alle bronnen in `realSources` met hun feeds (zie [`bronnen.md`](bronnen.md)), zoals de nieuwsbronnen, de podcasts en ons eigen forum.
   Met `local` doet hij dat niet: daar zet `pnpm db:seed` de bronnen erin.
   Een bron die er al staat, werkt hij bij op haar domein, dus er komen geen dubbele.
   Wat het beheer straks wijzigt, laat hij staan: `enabled`, de velden `consent_*`, `attribution` en het beleid voor intro, foto en insluiten.
   Op dezelfde omgevingen zet hij de hoofdtrainers in de tabel `staff` (`seedStaff`): een database die ze nog niet had, krijgt ze bij de eerste start, en een tweede start verandert niets.
3. Alleen met `SITE_ENV=acceptance` haalt hij daarna de testbronnen uit het register, als ze er nog staan.
   De acceptatieomgeving had ze voor 26 oktober 2026 in de database.
   Hij herkent ze aan hun domein, uit de lijst `testSources`, en verwijdert die rijen met hun feeds en berichten.
   Een echte bron met een eigen feed en eigen berichten blijft ongemoeid, en een tweede start verandert niets meer.
   Op `production` hebben de testbronnen nooit gestaan, en die omgeving verwijdert dus niets.
   De testbronnen bestaan alleen lokaal en in de tests.

Een slot in de database (`GET_LOCK`) zorgt dat twee processen die tegelijk starten, om de beurt migreren.
Het proces dat wacht, geeft na 30 seconden op en schrijft dat in het logboek.
Op een lege database maakt dit de tabellen.
Een nieuwe versie met een nieuwe migratie voegt die toe zodra de host hem start.

Lukt het niet, dan blijft de site draaien.
Een pagina die de database nodig heeft, zoals de homepage en `/bronnen`, toont de foutpagina "Er ging iets mis".
Het logboek zegt wat er misging (zie _Als het niet werkt_).
Lees het in _Setup Node.js App_ of in `stderr.log` in de map van de app.

`pnpm db:seed` op je eigen computer weigert als `SITE_ENV` `production` is.
Dat het register op productie de bronnen uit de seed krijgt, gaat dus alleen via de start van de site.
De lijst `realSources` verdwijnt uit de seed zodra het beheer (#31) bronnen kan toevoegen: het register is dan de enige waarheid.

## De import

Cron start op de host elke 15 minuten de importer, `apps/importer/import.mjs` in de map van de app.
Hij leest de feeds van de bronnen die aanstaan, die uit de seed (zie [`bronnen.md`](bronnen.md)), en ons forum.
De koppen komen in de tabel `items`.
Van het forum leest hij als gast de API, en de vijf nieuwste discussies komen in de tabel `discussions`.
Die vervangt hij bij elke run, dus de tabel houdt geen geschiedenis.
De host moet `https://forum.heerenveen.org` kunnen bereiken; dat is het openbare adres, ook al staat het forum op dezelfde hosting.
Wat hij per feed schrijft, staat in de [README van de importer](../apps/importer/README.md).

- Cron start hem op minuut 7, 22, 37 en 52 van elk uur, niet op het hele kwartier: dan starten veel andere cronjobs.
- Een cronjob krijgt de variabelen van de Node.js-app niet.
  De importer leest `DATABASE_URL` daarom uit een eigen bestand in de thuismap, `~/fansite-acceptatie.env`, met `node --env-file`.
- De uitvoer komt achteraan in `~/fansite-import.log`, met de tijd van de run ervoor.
  Cron mailt de uitvoer niet.
  Een import die herhaaldelijk faalt, mailt de importer zelf (zie _Een mail als een import blijft falen_).
  Niets ruimt dat bestand op; het groeit met een paar regels per run.
- De importer weigert adressen die niet op het openbare internet liggen, zoals `localhost` of `10.0.0.1`, ook na een doorverwijzing.
- Een run neemt een lock in de database, dus er draaien nooit twee runs tegelijk.
  Vindt een run de lock bezet, dan stopt hij meteen.
- Elke run komt in het logboek in de database, met per feed wat er gebeurde.
  Daaruit volgt de gezondheid van elke feed: na drie mislukte runs op rij is een feed ongezond.
  Het overzicht daarvan vraag je op met SSH (zie _Controleren_).
- Vraagt een bron om te wachten, of faalt een feed drie runs op rij, dan slaat de import de feed een tijd over.
  Hoe lang, staat in de [README van de importer](../apps/importer/README.md).

Elke deploy kopieert de importer samen met de site.
Zo past hij bij het schema, dat de site bijwerkt als de host haar start.

### Een afgelopen seizoen importeren

Een afgelopen seizoen leest cron niet, want het verandert niet meer.
Er is één uitzondering: het seizoen dat op 30 juni is afgelopen.
Van 1 juli tot en met 31 augustus leest cron dat nog één keer per week, de wedstrijden en de selectie (zie _Het seizoen dat net voorbij is_ hieronder).
Elk ander afgelopen seizoen leest de workflow [`import-season.yml`](../.github/workflows/import-season.yml) eenmalig, zonder dat je zelf inlogt met SSH:

1. Open in GitHub _Actions → Import season_ en kies _Run workflow_, met de branch `main`.
   De omgeving `acceptatie` staat alleen `main` toe (stap 6 van _Eenmalig instellen_).
2. Vul het seizoen in zoals `2025/26`: het jaar waarin het begon, een schuine streep en de laatste twee cijfers van het jaar erna.
   De workflow weigert een andere vorm, voordat hij verbinding maakt.
   De opdracht zelf weigert het lopende seizoen, een seizoen dat nog niet begonnen is en twee jaren die niet op elkaar volgen.
3. Open de run en lees het logboek van de stap _Import on the host_.
   Daar staat de uitvoer van de opdracht, in één regel, zoals `Matches 2025/26: 38 new, ...`.
   Een tweede run van hetzelfde seizoen verandert niets en meldt `0 new, 0 updated`.

Voor 1992/93 leest de workflow de nacompetitie van 1993: vier wedstrijden, van de pagina `Eerste divisie 1992/93 (nacompetitie)/Wedstrijden` (#1804).
Het logboek zegt dan `Matches 1992/93: 4 new, ...`.

De workflow draait op de host hetzelfde bestand als cron (`apps/importer/import.mjs`), met dezelfde Node en hetzelfde bestand voor `DATABASE_URL` (stap 8 en 9 van _Eenmalig instellen_).
Hij gebruikt de omgeving `acceptatie` en dezelfde geheimen als de deploy, dus hij vraagt niets extra's.
Elke importworkflow heeft ook de keuze `environment`, met `acceptatie` als standaard: laat die staan.
Voor `productie` zie _Een import op productie_ in [`productie.md`](productie.md).
Ontbreekt een geheim, dan slaat de workflow de import over met een melding en blijft hij groen.

Elke run van _Import season_, _Import seasons_, _Import squads_, _Import tables_ en _Import old site_ (de actie `import`) maakt eerst een back-up van de database, met `packages/db/backup.mjs backup`.
Dat gebeurt in de stap _Back up the database on the host_ (`scripts/back-up-host.sh`, hetzelfde script als bij de deploys), over SSH, met dezelfde Node en hetzelfde bestand voor `DATABASE_URL` als de import.
Faalt de back-up, dan wordt de run rood en importeert hij niets.
De samenvatting van de run noemt het bestand van de back-up, zodat je weet wat je kunt terugzetten (zie [Back-ups](back-ups.md)).
De acties `report` en `status` van _Import old site_ schrijven niets en maken geen back-up.
De map houdt de back-ups 14 dagen, of zoveel dagen als `BACKUP_KEEP_DAYS` zegt; daarna ruimt de volgende back-up ze op.

- De run wordt rood als de opdracht een andere exitcode geeft dan 0: de opdracht weigert het seizoen, een controle faalt, Wikipedia vraagt om te wachten of een run van cron houdt de lock vast.
  Bij een lock probeer je het na een paar minuten opnieuw.
  De database blijft dan zoals ze was.
- Een import en een deploy draaien nooit tegelijk: beide staan in de `concurrency`-groep `acceptance`.
  Een draaiende run wordt niet afgebroken.
  Een import wacht op zijn beurt (`queue: max`) en annuleert geen wachtende run.
  Een deploy van acceptatie heeft die instelling niet: een nieuwe merge kan de plek van een wachtende import of deploy innemen.
  Staat een import in _Actions_ als geannuleerd, start hem dan opnieuw.
- De uitvoer komt in het logboek van de run en niet in `~/fansite-import.log`.
- De site houdt de wedstrijdgegevens en de lijsten van een afgelopen seizoen een uur in het geheugen.
  Een pagina van dat seizoen kan na de import nog tot een uur de oude gegevens tonen.
- De site laat een afgelopen seizoen nog niet zien (zie de [README van de importer](../apps/importer/README.md), _Een afgelopen seizoen_).
- Of het gelukt is, controleer je met het logboek van de run, of met SSH (zie _Controleren_).

#### Het seizoen dat net voorbij is

Na de laatste wedstrijd verbetert Wikipedia nog weleens een doelpuntenmaker of een aantal toeschouwers.
Daarom leest cron het vorige seizoen van 1 juli tot en met 31 augustus nog één keer per week.
Je hoeft er niets voor in te stellen: het gebeurt in dezelfde run als het lopende seizoen, met dezelfde cronjob.

- Cron leest de wedstrijden met dezelfde controles als _Import season_.
  De selectie leest hij zoals in de maanden ervoor, toen het seizoen nog liep: zo komen ook de wedstrijden en doelpunten per speler mee.
  De dagen zijn die van UTC, zoals het begin van een seizoen.
- De eerste lezing is in de nacht van 1 juli, in het eerste uur van die dag in UTC.
  Daarna wacht de import een week, met de pauze van dat seizoen in `match_imports.retry_at` en `squad_imports.retry_at`.
  Draai je in die tijd zelf _Import season_ voor dat seizoen, dan leest cron het een uur later nog een keer en wacht daarna weer een week.
- Het logboek `~/fansite-import.log` krijgt dan regels zoals `Matches 2026/27: 0 new, 0 updated, 38 unchanged, ...` en `Squad 2026/27: 0 new, 0 updated, 27 unchanged, 0 left the squad`.
  In de weken ertussen staat er niets over dat seizoen.
- Een wijziging die iets overschrijft, wacht tot iemand beslist, in het beheer of met `pnpm run import:changes` (zie _Hoe betrouwbaar een wijziging is_ in de [README van de importer](../apps/importer/README.md)).
  De import neemt haar in een seizoen dat voorbij is niet zelf over.
  Wat leeg was, wordt meteen ingevuld.
- Faalt de lezing, dan is dat een waarschuwing in het logboek: `Matches 2026/27: warning, nothing changed and the last good copy stays: ...`.
  De run van het lopende seizoen gaat door, de exitcode verandert niet en er komt geen mail.
  De import probeert het een week later opnieuw.
  Vraagt Wikipedia om te wachten, dan probeert hij het na die tijd opnieuw.
- De pauze is vijf minuten langer dan een week.
  De lezing schuift daardoor elke week één run van cron op.
- Vanaf 1 september leest cron dat seizoen niet meer.
  Een latere verbetering haal je binnen met _Import season_ en _Import squads_.

#### Alle afgelopen seizoenen importeren

Na een wijziging in de importer of in de wedstrijdgegevens moeten alle afgelopen seizoenen opnieuw worden gelezen.
De workflow [`import-seasons.yml`](../.github/workflows/import-seasons.yml) doet dat in één run, vanaf een beginseizoen:

1. Open in GitHub _Actions → Import seasons_ en kies _Run workflow_, met de branch `main`.
2. Vul het eerste seizoen in, zoals `2020/21`.
   De workflow leest dan elk afgelopen seizoen vanaf 2020/21 tot en met het laatste seizoen dat is afgelopen, het oudste eerst.
   Hij weigert een andere vorm dan `2025/26`, voordat hij verbinding maakt.
   De opdracht zelf weigert een seizoen dat nog niet begonnen is en het lopende seizoen, want vanaf dat seizoen is er niets te lezen.
   Het lopende seizoen leest de uurlijkse import.
3. Lees het logboek van de stap _Import on the host_.
   Daar staat per seizoen één regel, zoals `Matches 2025/26: 0 new, 0 updated, 39 unchanged, 0 removed; ...`, en aan het eind een samenvatting: `Seasons: 6 of 6 read.`
   Een tweede run meldt overal `0 new, 0 updated`.

- Een seizoen dat mislukt, stopt de run niet.
  De opdracht gaat door met het volgende seizoen, en de samenvatting noemt de seizoenen die mislukten met hun reden, zoals `2019/20: warning, nothing changed ...`.
  Is er één seizoen mislukt, dan wordt de run rood.
  De seizoenen die wel lukten, zijn bijgewerkt, en de database van een mislukt seizoen blijft zoals ze was.
  De seizoenen vóór 2020/21 kan de lezer nog niet lezen (#457), dus begin niet eerder.
- Elk seizoen neemt de lock van de import en laat hem weer los, zodat de import van cron er tussendoor kan lopen.
  Houdt een run van cron de lock vast als een seizoen aan de beurt is, dan slaat de opdracht dat seizoen over, telt het als mislukt en gaat door.
  Start de workflow dan opnieuw met het beginseizoen van het seizoen dat ontbreekt.
- Alle seizoenen gebruiken dezelfde fetcher, dus de regels van `robots.txt` gelden over de hele run, en er loopt nooit meer dan één verzoek tegelijk.
- Een run van één seizoen duurde 10 tot 15 seconden, ook met de voorbereiding.
  Alle seizoenen vanaf 2010/11 zijn dus een paar minuten, en de workflow breekt na 30 minuten af.
- **Let op:** de run houdt de `concurrency`-groep `acceptance` vast tot hij klaar is, dus een deploy wacht zolang de import loopt.
  Voor één seizoen duurt dat seconden, voor alle seizoenen een paar minuten.

### De eindstanden van 1990/91 tot en met 2009/10 importeren

De workflow [`import-tables.yml`](../.github/workflows/import-tables.yml) leest de eindstand van de competitie van die twintig seizoenen van de Nederlandse Wikipedia.
Hij schrijft alleen de tabel `standings`, en bewaart de pagina voor de bronvermelding.
Start hem eenmalig na de deploy van #1402, en opnieuw als een stand fout bleek:

1. Open in GitHub _Actions → Import tables_ en kies _Run workflow_, met de branch `main`.
2. Laat het seizoen leeg voor alle twintig, of vul er één in, zoals `1998/99`.
   De workflow weigert een andere vorm dan `1998/99`, voordat hij verbinding maakt, en de opdracht weigert een seizoen dat niet in de lijst staat (`oldStandingsPages` in `apps/importer/src/old-standings.ts`).
3. Lees het logboek van de stap _Import on the host_.
   Daar staat per seizoen een regel, zoals `Table 1991/92: 20 clubs of the Eerste divisie for 1992-05-24`.
   Aan het eind staat `Tables: 20 of 20 stored.`
   Een tweede run verandert niets.

- Een tabel die een controle niet haalt (het aantal clubs, de punten met twee punten per zege tot en met 1994/95, het doelsaldo) wordt niet opgeslagen: het seizoen blijft zoals het was en de run wordt rood, maar de opdracht gaat door met het volgende seizoen.
- De rij van sc Heerenveen wordt vergeleken met onze wedstrijden als we alle wedstrijden van dat seizoen hebben.
  Een verschil is een regel in het logboek en geen fout.

### De selectie van afgelopen seizoenen importeren

De workflow [`import-squads.yml`](../.github/workflows/import-squads.yml) leest de selectie van afgelopen seizoenen vanaf een beginseizoen, het oudste eerst.
Hij leest de selectie en niet de wedstrijden: die leest _Import seasons_.
Start hem na een wijziging in de lezers van de selectie, en eenmalig vanaf 1990/91 voor de spelers van alle seizoenen:

1. Open in GitHub _Actions → Import squads_ en kies _Run workflow_, met de branch `main`.
2. Vul het eerste seizoen in, zoals `1990/91`.
   De workflow weigert een andere vorm dan `2025/26`, voordat hij verbinding maakt.
   De opdracht zelf weigert een seizoen dat nog niet begonnen is en het lopende seizoen, want vanaf dat seizoen is er niets te lezen.
3. Lees het logboek van de stap _Import on the host_.
   Daar staat per seizoen een regel, zoals `Squad 2013/14: 16 new, 0 improved, 0 unchanged, from 1 page`, of `Squad 2002/03: no squad page on Wikipedia, so no squad` voor een seizoen zonder pagina.
   Aan het eind staat een samenvatting: `Squads: 36 of 36 read, 6 of them without a page.`
   Een tweede run meldt overal `0 new, 0 improved`.

- Een seizoen zonder pagina is een gat en geen fout: de run blijft groen.
  Een pagina die een fout geeft maakt de run rood, maar de opdracht gaat door met het volgende seizoen, en het seizoen dat mislukte blijft zoals het was.
- Vanaf 1990/91 zijn dat ongeveer 30 pagina's en, eenmalig, ongeveer 400 titels voor personen, elk één verzoek.
  Een tweede run vraagt alleen de pagina's.
- Houdt een run van cron de lock vast als een seizoen aan de beurt is, dan slaat de opdracht dat seizoen over en telt het als mislukt.
  Start de workflow dan opnieuw met het beginseizoen van het seizoen dat ontbreekt.
- Na de selectie draai je _Import seasons_ vanaf 2010/11, zodat de doelpunten hun `player_id` en `person_id` krijgen.
- Net als _Import seasons_ houdt de run de `concurrency`-groep `acceptance` vast tot hij klaar is, en breekt de workflow na 30 minuten af.

### De wedstrijden van de oude fansite importeren

De workflow [`import-old-site.yml`](../.github/workflows/import-old-site.yml) leest de wedstrijdgegevens van de oude fansite (1990 tot en met 2007) in de database van acceptatie.
Hij leest de bestanden die met de deploy op de host staan (`apps/importer/data/oude-fansite/`) en vraagt niemand iets.
De stap `jubileumboek` leest de bestanden van het jubileumboek, als die er zijn (zie _De bestanden van het jubileumboek op de host_).
Start hem na elke deploy die een stap aan de opdracht toevoegt of wijzigt:

1. Open in GitHub _Actions → Import old site_ en kies _Run workflow_, met de branch `main`.
   De workflow heeft één keuze, `action`: `import` (de standaard) draait de stappen, `report` schrijft alleen het controleverslag en `status` toont de stand van acceptatie (zie hieronder).
2. Lees het logboek van de stap _Import on the host_.
   Daar staat per stap één regel, zoals `Old site, step clubs: 63 new, 6 updated, 22 unchanged, 0 skipped`, met daaronder een regel voor elke nieuwe club en elke club die aan een bestaande is gekoppeld.
   De laatste regel is `Old site: 16 of 16 steps done.`
   Een tweede run meldt overal `0 new, 0 updated`.
   De bekerwedstrijden van 1990/91 tot en met 2006/07 hebben de naam van hun ronde uit `old-site-cup-rounds.ts` (#1866): de migratie zet de namen bij de deploy, en de eerste run daarna past negen wedstrijden aan, zeven datums en de kant en de uitslag van Emmen (1995/96) en NEC (1997/98).
   Daarna zijn de datums goed, en een tweede run meldt `0 updated`.
   De eerste run na #2734 past ook GVVV (1992/93) aan: die wedstrijd wordt een thuiswedstrijd.

- Met de keuze `report` draait de workflow `--old-site --report`.
  Dat schrijft niets in de database: het zet een controleverslag in Markdown in het logboek en in de samenvatting van de run, over wat er nog ontbreekt of niet klopt.
  Voor het hoofdstuk over de kruistabellen vraagt het Wikipedia om één pagina per seizoen van de competitie.
  Het controleverslag van de laatste run staat in [`docs/oude-wedstrijden-hiaten.md`](oude-wedstrijden-hiaten.md).
- Met de keuze `status` draait de workflow `--status`: het overzicht van de import op de host, zonder SSH.
  Dat schrijft niets in de database: de uitvoer staat in het logboek en, in een codeblok, in de samenvatting van de run.
  Naast de feeds en de wedstrijden telt hij hoeveel personen gegevens van Wikidata hebben (gelezen, met Q-nummer, geboortedatum, nationaliteit en linie, en uit welke bron de linie komt), hoeveel personen er per linie zijn, en per seizoen hoeveel wedstrijden met wedstrijdgegevens een opstelling hebben en hoeveel daarvan een formatie voor sc Heerenveen en voor de tegenstander.
  De uitvoer bevat geen gegevens van bezoekers en geen namen van forumleden: alleen aantallen, de namen van bronnen en de titels van artikelen over spelers.
  De run wordt rood als een feed ongezond is, maar toont dan eerst alles.
- Wil je eerst zien wat de opdracht zou doen, dan kan dat alleen over SSH, met `--old-site --dry-run` achter `import.mjs` (zie _Controleren_).
  De workflow zelf schrijft altijd.
- De run wordt rood als de bestanden niet in de vorm passen, een stap faalt of een run van cron de lock vasthoudt.
  Een stap die klaar is, blijft staan; de stap die faalde, laat niets achter, en de stappen erna draaien niet.
  Bij een lock probeer je het na een paar minuten opnieuw.
- De opdracht draait de stappen in vaste volgorde en schrijft alleen wat verschilt, dus je kunt hem zo vaak starten als je wilt.
  Welke stappen er zijn, staat in de [README van de importer](../apps/importer/README.md) onder _De opdracht die de bestanden importeert_.
- Ontbreekt een geheim, dan slaat de workflow de import over met een melding en blijft hij groen.
- Net als _Import seasons_ houdt de run de `concurrency`-groep `acceptance` vast tot hij klaar is, en breekt de workflow na 30 minuten af.
  Nu duurt een run seconden.

### De bestanden van het jubileumboek op de host

De stap `jubileumboek` van _Import old site_ leest een bestand per seizoen met de wedstrijden uit het jubileumboek (zie _De wedstrijden uit het jubileumboek_ in de [README van de importer](../apps/importer/README.md)).
Die bestanden staan niet in de repository, dus de deploy brengt ze niet mee.
Zonder de map of zonder de variabele doet de stap niets.

1. Kopieer de map met de bestanden van je computer naar je thuismap op de host, buiten `public_html` (poort 26, zoals bij de deploy):

   ```sh
   scp -P 26 -r <map op je computer> <gebruiker>@<server>:centenary-book
   ```

2. Zet de map in `~/fansite-acceptatie.env`, met een volledig pad:

   ```sh
   CENTENARY_BOOK_FOLDER=/home/<gebruiker>/centenary-book
   ```

3. Kijk eerst wat de opdracht zou doen, op één regel:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/importer/import.mjs --old-site --dry-run --book-details
   ```

   `--book-details` noemt elke wedstrijd en speler, ook de spelers die de stap aan een selectie toevoegt.
   Stopt de stap op een naam, verbeter die dan in het bestand, of zet een echt nieuwe speler in `newPlayers` (zie _Spelers die niet in de selectie staan_ in de [README van de importer](../apps/importer/README.md)).
   Gebruik die optie alleen over SSH: het logboek van de workflow is openbaar en noemt daarom alleen aantallen.

4. Wil je zien wat het boek vervangt, zet dan `--book-list` achter dezelfde opdracht.
   Ze schrijft dan per seizoen een lijst in de map met de bestanden (zie _Wat er was, en wat het boek vervangt_ in de [README van de importer](../apps/importer/README.md)).

5. Klopt het, start dan de workflow _Import old site_ met de keuze `import`.

### De lijst voor de selectie op de host

De opdracht `--squad-list` zet spelers in of uit de selectie van een seizoen, uit een lijst die niet in de repository staat.
Wat ze doet en hoe de lijst eruitziet, staat onder _Spelers in of uit de selectie zetten met een lijst_ in de [README van de importer](../apps/importer/README.md).
Voer haar pas uit als [issue 3040](https://github.com/VincentSmedinga/sc-heerenveen-fansite/issues/3040) en [issue 3041](https://github.com/VincentSmedinga/sc-heerenveen-fansite/issues/3041) live staan.

Je draait haar zelf op de host, over SSH.
De stappen hieronder zijn die voor productie.
Op acceptatie gebruik je `fansite-acceptatie.env` in plaats van `fansite-productie.env`, en `domains/acc.sc.heerenveen.org` in plaats van `domains/sc.heerenveen.org`.

1. Maak op de host een map buiten `public_html`:

   ```sh
   ssh -p 26 nx140873@h68.mijn.host 'mkdir -p -m 700 $HOME/squad-list'
   ```

2. Kopieer de lijst erheen, vanaf je computer, uit de map waarin `squad-list.json` staat:

   ```sh
   scp -P 26 squad-list.json nx140873@h68.mijn.host:squad-list/
   ```

3. Zet de map in `~/fansite-productie.env`, met een volledig pad:

   ```sh
   SQUAD_LIST_FOLDER=/home/nx140873/squad-list
   ```

4. Maak een back-up:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/sc.heerenveen.org/app/packages/db/backup.mjs backup
   ```

5. Kijk wat de opdracht zou doen:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/sc.heerenveen.org/app/apps/importer/import.mjs --squad-list --names
   ```

   Past een naam niet, verbeter die dan in de lijst en begin bij stap 2 opnieuw.

6. Klopt het, draai dezelfde opdracht nog een keer met `--yes` erachter.
   Zegt ze dat er een import draait, probeer het dan na een paar minuten opnieuw.
7. Een pagina kan nog een uur de oude selectie tonen.
   Start de site opnieuw als je niet wilt wachten.

### De lijst van de staf op de host

De opdracht `--staff-list` zet de staf van seizoenen in de database, uit een lijst die niet in de repository staat.
Wat ze doet en hoe de lijst eruitziet, staat onder _De staf van een seizoen uit een lijst_ in de [README van de importer](../apps/importer/README.md).

Je draait haar zelf op de host, over SSH.
De stappen hieronder zijn die voor productie.
Op acceptatie gebruik je `fansite-acceptatie.env` in plaats van `fansite-productie.env`, en `domains/acc.sc.heerenveen.org` in plaats van `domains/sc.heerenveen.org`.

1. Maak op de host een map buiten `public_html`:

   ```sh
   ssh -p 26 nx140873@h68.mijn.host 'mkdir -p -m 700 $HOME/staff-list'
   ```

2. Kopieer de lijst erheen, vanaf je computer, uit de map waarin `staff-list.json` staat:

   ```sh
   scp -P 26 staff-list.json nx140873@h68.mijn.host:staff-list/
   ```

3. Zet de map in `~/fansite-productie.env`, met een volledig pad:

   ```sh
   STAFF_LIST_FOLDER=/home/nx140873/staff-list
   ```

4. Maak een back-up:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/sc.heerenveen.org/app/packages/db/backup.mjs backup
   ```

5. Kijk wat de opdracht zou doen:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/sc.heerenveen.org/app/apps/importer/import.mjs --staff-list --names
   ```

6. Klopt het, draai dezelfde opdracht nog een keer met `--yes` erachter.
   Zegt ze dat er een import draait, probeer het dan na een paar minuten opnieuw.

### De gegevens van het jubileumboek weer verwijderen

De opdracht `--remove-centenary-book` haalt de gegevens van het jubileumboek uit de database, van één seizoen of van alle seizoenen.
Een wedstrijd die het boek veranderde, gaat terug naar wat ze was.
Een wedstrijd die het boek toevoegde, verdwijnt met alles wat eraan hangt, ook de verhalen van fans.
De staf uit de lijst van `--staff-list` gaat ook weg.
Wat ze precies doet, staat onder _De gegevens van het jubileumboek weer verwijderen_ in de [README van de importer](../apps/importer/README.md).

Je draait haar zelf op de host, over SSH, want haar uitvoer noemt wedstrijden, spelers en waarden.
De opdrachten hieronder zijn die voor acceptatie.
Op productie gebruik je `$HOME/fansite-productie.env` in plaats van `$HOME/fansite-acceptatie.env`, en `domains/sc.heerenveen.org` in plaats van `domains/acc.sc.heerenveen.org`.

1. Maak een back-up:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/packages/db/backup.mjs backup
   ```

2. Haal het bestand van het seizoen, zoals `1990-91.json`, uit de map van `CENTENARY_BOOK_FOLDER`.
   Laat de variabele staan: zo kan de opdracht controleren dat het bestand weg is.
   Acceptatie en productie kunnen elk een eigen map hebben.
3. Kijk eerst wat de opdracht zou doen.
   Zonder seizoen gaat het om alle seizoenen met een wedstrijd uit het boek:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/importer/import.mjs --remove-centenary-book 1990/91
   ```

   Lees de regels over de redactie en over fans.
   Bewaar de uitvoer als je later iets wilt nakijken.
   Klopt het, draai de opdracht dan nog een keer met `--yes` erachter.
   Zegt ze dat er een import draait, probeer het dan na een paar minuten opnieuw.

4. Start de workflow _Import old site_ met de keuze `import`, en daarna _Import season_ voor elk seizoen dat je verwijderde.
   _Import old site_ is er voor de seizoenen tot en met 2006/07.
   Zegt het logboek dat Wikipedia niet te lezen was, start hem dan opnieuw voordat je verdergaat.
5. Start de site opnieuw.
   Anders kan een pagina nog een uur de oude gegevens tonen:

   ```sh
   touch $HOME/domains/acc.sc.heerenveen.org/app/tmp/restart.txt
   ```

Dit doet de opdracht niet.
Kijk het met de hand na:

- **Een speler die je in Beheer toevoegde voor het boek**, blijft staan.
  De spelers die het boek zelf toevoegde, haalt de opdracht wel weg, tenzij iets anders ze gebruikt.
- **Een seizoen dat als compleet is gemarkeerd**, blijft gemarkeerd.
- **De linies van vijf spelers** in `personLines` blijven.
- **De inleidingen van spelers** verandert de opdracht niet.
  `introductions check` noemt elke inleiding waarvan de gegevens veranderden, en een mens leest de tekst na (zie [`player-introductions.md`](../apps/site/src/player-introductions.md)).
- **Teksten die een feit uit het boek noemen** blijven: artikelen, verhalen, citaten en regels in het logboek van het beheer.
- **Wat de redactie invulde** bij een wedstrijd die blijft, blijft ook.
  De opdracht noemt elk deel met zijn waarden, en de redactie kijkt na of die uit het boek komen.
- **De back-ups op de host** verdwijnen na `BACKUP_KEEP_DAYS` dagen, of na 14 dagen als niets is ingesteld.
  Dat geldt ook voor de back-up van stap 1.
  Zet iemand zo'n back-up terug, draai de opdracht dan opnieuw.
- **Lokale kopieën** ruim je zelf op: van de database, zoals `fansite_acc` en die van werkmappen, en van het bestand.
- **Kopieën buiten de site** kunnen we niet terughalen: zoekmachines, webarchieven en wie de gegevens overnam.

### Een mail als een import blijft falen

Faalt dezelfde import drie runs achter elkaar, dan mailt de importer de projecteigenaar.
Het gaat om een feed, de wedstrijden of de selectie van het lopende seizoen, of de nachtelijke back-up (zie [`back-ups.md`](back-ups.md)).
Wat meetelt als een mislukte run, staat in de [README van de importer](../apps/importer/README.md), onder _Een mail als een import faalt_.
Een feed krijgt elk kwartier een run, dus drie runs zijn een half uur.
De wedstrijden en de selectie leest de import hoogstens elk uur, dus daar zijn het drie uur.

Zo zet je het aan:

1. Zet in `~/fansite-acceptatie.env` (stap 8 van _Eenmalig instellen_), met een editor en niet met `echo`, deze regels erbij:

   ```sh
   ALERT_MAIL_TO=eigenaar@voorbeeld.nl
   SITE_ENV=acceptance
   FANS_REMINDER_SECRET=...
   SMTP_HOST=...
   SMTP_PORT=...
   SMTP_USER=...
   SMTP_PASSWORD=...
   MAIL_FROM=...
   ```

   `ALERT_MAIL_TO` is het adres waar de mail heen gaat: één adres, of een naam gevolgd door een adres in `< >`.
   De andere regels zijn dezelfde als bij de Node.js-app (stap 2 en 11).
   `SITE_ENV` staat erbij, zodat de mail zegt of het acceptatie of productie is.
   Of een melding aankomt, toon je aan met `--test-mail` (zie _Controleren of de importer kan mailen_ hieronder).

2. Er is niets anders om aan te zetten: de volgende run houdt de stand bij, en mailt bij de derde mislukte run.
   De tabel `import_alerts` komt vanzelf, net als de rest van het schema.

Staat `ALERT_MAIL_TO` er niet, of mist de brievenbus, dan mailt de importer niet.
Hij schrijft dan een regel in `~/fansite-import.log` en gaat door.
Die regel begint met `Alert:` en noemt `ALERT_MAIL_TO` of de brievenbus.
Mislukt het versturen zelf, dan staat er `Alert: the mail about ... could not be sent` met een code.
De importer probeert het bij de volgende mislukte run opnieuw.
De import slaagt of faalt daar niet door.

Dit zijn de drie mails, in het Nederlands, en elk onderwerp begint met de omgeving, zoals `[acceptatie]`:

| Onderwerp                                                   | Wat het betekent                                                                                                                 |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `De feed van <bron> staat stil sinds <datum>`               | De derde mislukte run in één storing. In de mail staat sinds wanneer, hoe vaak, de laatste foutmelding en het adres van de site. |
| `Herinnering: <import> staat nog steeds stil sinds <datum>` | Het gaat nog steeds mis. Er komt hoogstens één herinnering per 24 uur.                                                           |
| `<import> werkt weer`                                       | De eerste run die slaagt na een melding. Er hoeft niets te gebeuren.                                                             |

De mail bevat geen wachtwoorden en geen gegevens van personen.
Een webadres in de foutmelding verliest zijn wachtwoord, zijn query en lange sleutels, en een e-mailadres wordt `[e-mailadres]`.
Zoek je meer, kijk dan met SSH naar het overzicht van de gezondheid (zie _Controleren_) en in het logboek van de import.

#### Controleren of de importer kan mailen

`import.mjs --check-mail` controleert of `ALERT_MAIL_TO`, `SITE_ENV` en de vijf instellingen van de mail er staan en geldig zijn, en of de mailserver het inloggen accepteert.
Hij verstuurt geen mail en leest de database niet.
Hij toont geen waarde van een instelling, alleen namen en codes, en eindigt met een fout als er iets niet klopt.
Elke deploy draait hem op de host (zie _Een rode controle van de mail_).

Dat een melding ook aankomt, toon je aan met `--test-mail`.
Die stuurt een proefmelding naar `ALERT_MAIL_TO`, langs dezelfde weg als een echte melding, met een onderwerp dat begint met `[acceptatie]`.
Draai hem na elke wijziging van het bestand met instellingen, want de deploy ziet die pas bij de volgende keer:

```sh
/opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/importer/import.mjs --test-mail
```

Kijk daarna of de proefmelding aankomt, ook in de map met ongewenste mail.

#### Een rode controle van de mail

De stap _Check that the importer can mail_ is de laatste van de deploy.
Is hij rood, dan staat de nieuwe versie al op de host en blijft ze staan.
De melding in de run noemt wat er ontbreekt:

| Wat de melding zegt                                  | Wat je doet                                                                                  |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `the file with settings ~/… is not there`            | Maak het bestand zoals in stap 8 van _Eenmalig instellen_.                                   |
| `<naam> is missing` of `<naam>: must be …`           | Zet die regel in het bestand, of verbeter de waarde.                                         |
| `the mail server refused the login (EAUTH, …)`       | Controleer `SMTP_USER` en `SMTP_PASSWORD`.                                                   |
| `the mail server did not answer in time (ETIMEDOUT)` | Controleer `SMTP_HOST` en `SMTP_PORT`, en of de brievenbus werkt.                            |
| `there is no working connection to the mail server`  | Controleer `SMTP_HOST` en `SMTP_PORT`. De code erachter zegt meer.                           |
| `The host could not be asked`                        | De runner bereikte de host niet. Start de run opnieuw met _Re-run failed jobs_.              |
| `The check itself did not run on the host`           | De opdracht startte niet. Draai haar zelf met SSH, met `--check-mail`, en lees wat ze toont. |

Start daarna de run opnieuw met _Re-run failed jobs_.

### De mail over twijfelgevallen

De importer mailt de redactie de nieuwe twijfelgevallen om 07:00, 15:00 en 23:00 Nederlandse tijd (issue 2091).
Hoe de stap werkt, staat in de [README van de importer](../apps/importer/README.md), onder _De mail over twijfelgevallen_.
Er is geen nieuwe omgevingsvariabele: de stap gebruikt `SITE_ENV` en de vijf variabelen van de mail uit `~/fansite-acceptatie.env`, zoals in de stappen hierboven.

Zo zet je de mail aan:

1. Log in op het beheer en ga naar `/beheer/mijn-account`.
2. Zet "Mail over twijfelgevallen" op Aan en kies Opslaan.
   Alleen de eigenaar en een redacteur hebben die keuze, en ze staat standaard uit.
3. Wacht op het volgende moment.
   Is er niets nieuws, dan komt er geen mail.

In `~/fansite-import.log` staat na een mail een regel zoals `Doubtful mail: 3 lines, 2 sent, 0 failed`.
Ging er iets mis, dan staat er `Doubtful mail: warning, ...` met een foutcode, en probeert de volgende run het opnieuw.
De regel noemt alleen aantallen en codes, nooit een adres, een naam of een kop.

Een mail die aankomt, controleer je zo: open de link naar alle regels, log in en kijk of je op de pagina van die mail uitkomt.

## De invoer van Fans verwijderen

Op acceptatie vullen testaccounts voorspellingen, cijfers, teams, antwoorden en stukjes in.
Die invoer is niet echt, en je kunt hem weghalen.
De workflow [`clear-fans.yml`](../.github/workflows/clear-fans.yml) doet dat, met de opdracht `packages/db/clear-fans.mjs` op de host (#2349).
Gebruik hem alleen op acceptatie, en alleen als er echt testinvoer weg moet.

De opdracht verwijdert:

- de tabellen `predictions`, `fantasy_picks`, `fantasy_player_lines`, `player_ratings`, `coach_ratings`, `quiz_entries`, `supporter_stories` en `supporter_reminders`;
- uit `match_player_ratings` en `match_coach_ratings` alleen de rijen met bron `fans`;
- bij de quizzen van de redactie (bron `redactie`) de deelnemers en het gemiddelde, zodat de quiz weer niet vergrendeld is;
- uit `audit_log` alleen de regels met de acties `story.approve`, `story.reject`, `story.remove`, `supporter.rename`, `supporter.block`, `supporter.unblock` en `supporter.forget-address`.

Dit blijft staan: de accounts van fans met hun instellingen en blokkades, hun sessies en inloglinks, de accounts van de redactie, alle quizzen en vragen, de rijen met bron `oude-fansite` en alles wat is geïmporteerd.

1. Open in GitHub _Actions → Clear the input of Fans_ en kies _Run workflow_, met de branch `main`.
   Laat `remove` op `nee` staan: dat is de proefrun.
   De opdracht telt per tabel hoeveel rijen er zouden gaan, schrijft dat in de samenvatting van de run, en wijzigt niets.
2. Laat de aantallen aan de projecteigenaar zien.
3. Start de workflow opnieuw met `remove` op `ja`, alleen na zijn woord.
   De workflow maakt eerst een back-up op de host (zie [Back-ups](back-ups.md)) en draait pas daarna de opdracht met `--remove`.
   Die verwijdert alles in één transactie: gaat er iets mis, dan blijft alles zoals het was.
   De samenvatting noemt het bestand van de back-up en de aantallen die verdwenen.
4. Draai de proefrun nog een keer: daar moet overal 0 staan.

De opdracht weigert, in beide vormen, tenzij `SITE_ENV` in `~/fansite-acceptatie.env` `acceptance` is, en doet dat voordat ze de database opent.
De workflow werkt alleen met de omgeving `acceptatie`, en op productie weigert de opdracht ook als iemand haar daar start.
De opdracht schrijft alleen aantallen, nooit een schermnaam of een adres.
Een fan die de herinnering aan heeft, kan na het verwijderen één keer een mail krijgen voor een wedstrijd waarvoor er al een kwam.
De workflow staat in dezelfde `concurrency`-groep als de deploy, dus ze lopen nooit tegelijk.

## Acceptatie verversen met de gegevens van productie

De redactie werkt sinds de lancering alleen op productie, en acceptatie krijgt niet vanzelf wat daar gebeurt.
De workflow [`refresh-acceptance.yml`](../.github/workflows/refresh-acceptance.yml) zet op verzoek een kopie van de database van productie op acceptatie, zonder persoonsgegevens (#2543).
Alleen de projecteigenaar vraagt om deze workflow.
De andere richting bestaat niet: na de kopie van vóór de lancering gaat er nooit meer iets van acceptatie naar productie.

### Wanneer en hoe

Ververs als je op acceptatie iets wilt nakijken met de gegevens van nu, bijvoorbeeld voor een nieuwe pagina.
Er is geen vaste tijd en het gebeurt niet na een release.

1. Open in GitHub _Actions → Refresh acceptance from production_ en kies _Run workflow_, met de branch `main`.
   Laat `refresh` op `nee` staan: dat is de proefrun.
   Hij controleert de voorwaarden en verandert niets.
   De samenvatting van de run zegt van welk moment de kopie zou zijn, welke versie van productie haar maakt en welke accounts blijven, als nummer en rol.
2. Start de workflow opnieuw met `refresh` op `ja`.
   Het duurt een paar minuten.
3. Log in op <https://acc.sc.heerenveen.org/beheer>.
   Iedereen logt opnieuw in, want de sessies zijn weg.

Met `ja` gebeurt dit, in deze volgorde:

1. Een back-up van de database van acceptatie (zie [Back-ups](back-ups.md)).
   Mislukt die, dan verandert er niets.
   De samenvatting noemt het bestand.
2. De opdracht `packages/db/refresh-acceptance.mjs` op de host maakt de database van acceptatie leeg en laadt er de export van productie in.
   De export komt van de versie die op productie draait (`backup.mjs export`, zie _Een kopie van productie op je eigen computer_ in [`back-ups.md`](back-ups.md)).
   Hij wordt nergens een bestand.
3. De migraties die acceptatie verder is dan productie draaien.
4. De accounts van de redactie van acceptatie komen terug.
5. De app van acceptatie herstart, en de workflow controleert `/gezondheid` (zie _De poort_).

### Wat blijft en wat verloren gaat

Acceptatie krijgt wat [`export-plan.ts`](../packages/db/src/export-plan.ts) doorlaat: geen account van een fan, geen verhaal, inzending, citaat of bericht van een bezoeker.
Er staan dus geen fans die acceptatie kan mailen, en testers melden zich opnieuw aan.

Van de accounts blijft dit:

- De accounts van de redactie die op acceptatie bestonden, houden adres, naam, rol en de keuzes voor de mails.
  Dat geldt ook voor een account dat alleen op acceptatie bestond, en voor een uitgezet account.
- Heeft een account van productie hetzelfde nummer, dan wint dat van acceptatie.
- De andere accounts van productie houden hun verzonnen adres, `beheerder-<nummer>@example.invalid`, en de keuzes voor de mails staan uit.
  Met zo'n account kan niemand inloggen.
- Een account van acceptatie met zo'n verzonnen adres, van een eerdere verversing, komt niet terug.

Al het andere dat alleen op acceptatie stond, is weg: proefartikelen, testaccounts van fans en wat zij invulden, verborgen berichten en wijzigingen van wedstrijden.
De site zet bij de herstart de echte bronnen weer in het register, en acceptatie heeft geen testbronnen.

### Wat de opdracht weigert

De richting ligt vast in de code: geen invoer en geen argument kiest de bron of het doel.
Productie staat op een vaste plek in de thuismap: `~/fansite-productie.env` en `~/domains/sc.heerenveen.org/app`.
De opdracht weigert, vóór ze iets verandert, als:

- `SITE_ENV` van acceptatie niet `acceptance` is, of die van productie niet `production`;
- beide dezelfde database noemen;
- de gebruiker van de database van acceptatie de database van productie kan zien;
- de export van productie er niet staat, of productie een migratie heeft die acceptatie niet kent;
- acceptatie geen account van de redactie heeft om te bewaren.

Alles wat schrijft of verwijdert, gebruikt alleen de gebruiker van de database van acceptatie.
De gegevens van de gebruiker van productie worden twee keer gebruikt, en allebei de keren alleen om te lezen.
De opdracht kijkt eerst zelf welke migraties productie heeft, en daarna leest de export de database.
Mislukt de export, dan staan in het logboek alleen de afsluitcode en de foutcode.

Een import die tijdens het verversen wil draaien, doet niets: de opdracht houdt het slot van de import.
Loopt er al een import, dan wacht ze hoogstens 10 minuten.
Een deploy of een import van acceptatie draait niet tegelijk met de workflow, want ze delen de `concurrency`-groep `acceptance`.

Loopt de opdracht vast met `The database answered with …` of `ERROR …`, dan staat er alleen de code in het logboek, want dat is openbaar.

### Een mislukte verversing terugzetten

Wordt de run rood nadat de database is geleegd, dan zegt de samenvatting dat.
De database van acceptatie is dan half: zet de back-up van die run terug.

1. Maak de database van acceptatie leeg.
   Kies in phpMyAdmin de database van **acceptatie**, selecteer alle tabellen en kies _Drop_, met de controle op verwijzingen uit (_Enable foreign key checks_).
2. Zet de back-up terug, met SSH.
   De samenvatting van de run noemt het bestand, onder _Back-up before the refresh_.

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/packages/db/backup.mjs restore $HOME/fansite-back-ups/<bestand>.sql.gz
   ```

3. Herstart de app met `touch $HOME/domains/acc.sc.heerenveen.org/app/tmp/restart.txt` en controleer `/gezondheid`.

Wordt de run rood vóór dat punt, dan is acceptatie zoals ze was.

## Eenmalig instellen

De eigenaar doet dit zelf, in DirectAdmin en in GitHub.
Een agent heeft daar geen toegang.

1. **Subdomein.**
   Maak in DirectAdmin onder het domein `sc.heerenveen.org` het subdomein `acc` aan, dus `acc.sc.heerenveen.org`.
   Kies bij _Document Root_ de standaardmap (`/domains/acc.sc.heerenveen.org/public_html`).
   Vraag daarna een certificaat aan (Let's Encrypt), zonder wildcard.
   Let's Encrypt controleert zo via HTTP of het domein van jou is.
   Een wildcard-certificaat (`*.sc.heerenveen.org`) vraagt een controle via DNS, en die mislukte: de naamservers van mijn.host toonden de TXT-record voor de controle niet.
   Zonder certificaat geeft `https://acc.sc.heerenveen.org` een certificaatfout.
2. **Node.js-app.**
   Maak in DirectAdmin onder _Setup Node.js App_ een app:
   - Node.js-versie: 24.
   - Modus: Production.
   - Map van de app (_Application root_): een map buiten `public_html`, bijvoorbeeld `domains/acc.sc.heerenveen.org/app`.
     Het pad van deze map is straks `DEPLOY_PATH`.
     De deploy zet er de mappen `app.new` en `app.previous` naast, en tijdens een wissel ook `app.lock` (zie _De wissel_).
   - Adres van de app (_Application URL_): `acc.sc.heerenveen.org`.
   - Startbestand (_Application startup file_): `apps/site/server.js`.
   - Omgevingsvariabelen: `SITE_ENV` met de waarde `acceptance`, `DATABASE_URL` met de database uit stap 3, als `mysql://gebruiker:wachtwoord@localhost:3306/database`, en de vijf variabelen voor de mail uit stap 11.
   - Kies **niet** _Run NPM Install_: de build brengt zijn eigen `node_modules` mee.
     Staat er in de map van de app al een `node_modules` die een symbolische link is, verwijder die link dan.

   Verwijder daarna het bestand `domains/acc.sc.heerenveen.org/public_html/index.html`.
   Dat is de plaatsvervangende pagina van mijn.host.
   Zolang hij er staat, toont `https://acc.sc.heerenveen.org` die pagina in plaats van de site.

3. **Database.**
   Maak onder _MySQL Management_ een lege database met een eigen gebruiker voor acceptatie.
   Bewaar de gegevens in je wachtwoordmanager.
   De site leest de bronnen voor `/bronnen` uit deze database.
   De gegevens komen nooit in GitHub of in de repository.
   De tabellen en de echte bronnen zet de site er zelf in als de host hem start (zie _Het schema en de bronnen_).
4. **SSH-sleutel voor de deploys.**
   Maak een sleutel die alleen hiervoor dient, zonder wachtwoord (de workflow kan er geen invullen):

   ```sh
   ssh-keygen -t ed25519 -N '' -C 'fansite acceptatie deploy' -f ~/.ssh/fansite-acceptatie
   ```

   Zet de publieke sleutel (`fansite-acceptatie.pub`) in DirectAdmin bij de SSH-sleutels van het account.
   Controleer dat inloggen werkt: `ssh -p 26 -i ~/.ssh/fansite-acceptatie <gebruiker>@<host>`.

5. **Hostsleutel.**
   De workflow vertrouwt alleen de host die je hier vastlegt.
   Haal de sleutel op met `ssh-keyscan -p 26 <host>` en vergelijk de vingerafdruk met die van mijn.host.
6. **GitHub.**
   Maak onder _Settings → Environments_ de omgeving `acceptatie` aan en beperk _Deployment branches_ tot `main`.
   Voeg deze geheimen toe aan die omgeving:

   | Geheim            | Wat erin staat                                                     |
   | ----------------- | ------------------------------------------------------------------ |
   | `SSH_PRIVATE_KEY` | De hele inhoud van `~/.ssh/fansite-acceptatie`                     |
   | `SSH_KNOWN_HOSTS` | De uitvoer van `ssh-keyscan -p 26 <host>`                          |
   | `SSH_HOST`        | De hostnaam van de SSH-server                                      |
   | `SSH_USER`        | De gebruikersnaam voor SSH, dezelfde als die van DirectAdmin       |
   | `DEPLOY_PATH`     | Het volledige pad van de map van de app, zonder slash aan het eind |
   | `DOCUMENT_ROOT`   | Het volledige pad van `public_html`, zie _De storingspagina_       |

   De deploy weigert een `DEPLOY_PATH` dat niet onder `/domains/acc.sc.heerenveen.org/` ligt, in `public_html` of `private_html` ligt of op een slash eindigt.

7. **Eerste deploy.**
   Start de workflow met _Actions → Acceptance → Run workflow_, of voeg een wijziging samen met `main`.

De import vraagt nog drie stappen op de host.
Log daarvoor in met SSH: `ssh -p 26 <gebruiker>@<host>`.

8. **Het bestand met `DATABASE_URL` voor de import.**
   Maak in de thuismap een bestand dat alleen jouw account mag lezen en schrijven:

   ```sh
   touch ~/fansite-acceptatie.env
   chmod 600 ~/fansite-acceptatie.env
   ```

   Open het met een editor, zoals `nano` of `vi`, en zet er één regel in, met dezelfde waarde als bij de Node.js-app (stap 2):

   ```sh
   DATABASE_URL=mysql://gebruiker:wachtwoord@localhost:3306/database
   ```

   Gebruik geen `echo`: dan komt het wachtwoord in de geschiedenis van je shell.
   `ls -l ~/fansite-acceptatie.env` moet beginnen met `-rw-------`.
   Het bestand staat buiten de map van de app en buiten `public_html`, dus de deploy raakt het niet aan en een bezoeker kan het niet opvragen.
   Het wachtwoord staat nu op twee plekken op de host.
   Verander je het, pas het dan hier en bij de Node.js-app aan.

9. **Het pad van Node 24.**
   Cron weet niet waar Node 24 staat, dus de opdracht noemt het volledige pad.
   Op mijn.host is dat `/opt/alt/alt-nodejs24/root/usr/bin/node`.
   Dat is bevestigd op 23 oktober 2026: de importer draaide er met Node v24.22.1.
   Verandert het pad ooit, dan laten deze opdrachten het zien:

   ```sh
   ls -d /opt/alt/alt-nodejs*/root/usr/bin/node
   /opt/alt/alt-nodejs24/root/usr/bin/node --version
   ```

   De eerste opdracht toont de versies die er zijn.
   De tweede moet een versie tonen die met `v24.` begint.
   Staat Node 24 daar niet, kopieer dan in _Setup Node.js App_ de opdracht bovenaan de app, die met `source` begint.
   Draai die met SSH, en daarna `readlink -f "$(command -v node)"`: dat toont het pad voor stap 10.

10. **De cronjob.**
    Open in DirectAdmin _Advanced Features → Cron Jobs_ en maak een cronjob:
    - Minuut: `7,22,37,52`.
    - Uur, dag van de maand, maand en dag van de week: `*`.
    - Opdracht, op één regel:

      ```sh
      (date; /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=/home/<gebruiker>/fansite-acceptatie.env /home/<gebruiker>/domains/acc.sc.heerenveen.org/app/apps/importer/import.mjs) >> /home/<gebruiker>/fansite-import.log 2>&1
      ```

    Vervang `<gebruiker>` door je gebruikersnaam.
    Heet de map van de app anders, gebruik dan `DEPLOY_PATH` uit stap 6 in plaats van `/home/<gebruiker>/domains/acc.sc.heerenveen.org/app`.
    Is het pad van Node veranderd, gebruik dan het pad dat stap 9 laat zien.
    Laat het e-mailadres voor de uitvoer van cron leeg.
    De opdracht schrijft alles in het logbestand, dus er is ook niets om te mailen.

11. **Mail.**
    De site mailt via de mailserver van de hosting, vanaf de brievenbus `fansite@heerenveen.org` (zie `sendMail` in `packages/shared/src/mail.ts`).
    Het contactformulier en het inloggen voor het beheer gebruiken dat later.
    Zet bij de omgevingsvariabelen van de Node.js-app (stap 2) deze vijf, **voordat** je de versie met `sendMail` samenvoegt: zonder deze vijf start de site niet, en de workflow wordt rood bij stap 7.

    | Variabele       | Wat erin staat                                                                                                                                       |
    | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
    | `SMTP_HOST`     | De naam van de mailserver, zoals DirectAdmin die toont bij het e-mailaccount, zonder `smtps://` of poort. Vaak `mail.heerenveen.org`                 |
    | `SMTP_PORT`     | `465` (TLS vanaf het begin). Een andere poort, zoals `587`, werkt ook, als de server daar STARTTLS kent: de site mailt nooit zonder TLS              |
    | `SMTP_USER`     | De naam om in te loggen: het hele adres, `fansite@heerenveen.org`                                                                                    |
    | `SMTP_PASSWORD` | Het wachtwoord van de brievenbus                                                                                                                     |
    | `MAIL_FROM`     | De afzender, bijvoorbeeld `sc Heerenveen Fansite <fansite@heerenveen.org>`. Veel hostingservers weigeren een afzender die niet bij `SMTP_USER` hoort |

    Het wachtwoord is dat van de brievenbus die de redactie ook leest.
    Kan mijn.host een apart SMTP-wachtwoord of een tweede brievenbus maken, dan is dat veiliger; de code verandert daar niet door.
    Het wachtwoord staat nooit in GitHub of in de repository.
    Draai daarna de proefmail onder _Controleren_.

12. **Accounts voor het beheer.**
    Wie het beheer in mag, heeft een persoonlijk account met een e-mailadres, een voornaam en een rol: `owner` (eigenaar), `editor` (redacteur) of `author` (auteur).
    Er is geen aanmeldpagina en geen wachtwoord.
    De eigenaar voegt redacteuren en auteurs toe op `/beheer/accounts`.
    Alleen een opdracht op de host maakt een eigenaar.
    De persoon logt in met een link die de site mailt (zie _Het beheer_ hieronder).
    De tabellen komen vanzelf: de site maakt ze als de host hem start, net als de rest van het schema.
    Het bestand `apps/site/admin.mjs` staat sinds de deploy op de host, naast de importer.
    Het is één bestand, en het leest alleen `DATABASE_URL`, uit hetzelfde bestand als de importer (`~/fansite-acceptatie.env`, stap 8).
    Log in met SSH (`ssh -p 26 <gebruiker>@<host>`) en draai op één regel, met het adres, de rol en de voornaam erachter:

    ```sh
    /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/site/admin.mjs create <e-mailadres> owner <voornaam>
    ```

    Gebruik dezelfde paden als in de cronjob (stap 9 en 10).
    Hij zegt `Made the account for <adres>, as owner, with the first name <voornaam>.` en stopt met 0.
    Het adres wordt in kleine letters bewaard.
    Een nieuw account zonder voornaam maakt hij niet: hij zegt dat de voornaam ontbreekt en stopt met 2.
    Heeft het adres al een account, dan zet dezelfde opdracht de rol, en de voornaam als je die noemt.
    Zo maak je je eigen account eigenaar: `create <je adres> owner`.
    Staat het account uit, dan zet de opdracht het ook weer aan.
    Heeft het account die rol al, dan zegt hij dat en verandert hij niets (stopt met 1).

    Een account uitzetten, en zijn sessies meteen beëindigen, doe je met `revoke`:

    ```sh
    /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/site/admin.mjs revoke <e-mailadres>
    ```

    Hij zegt `Turned off the account for <adres> and ended <n> sessions.`
    De persoon is dan meteen uitgelogd en krijgt geen nieuwe link meer.
    Een adres zonder account geeft `There is no account for <adres>.` en code 1.
    Een fout in de opdracht, zoals een rol die niet bestaat, toont het gebruik en stopt met 2.

    Op je eigen computer, met pnpm, doe je hetzelfde met `pnpm admin:create <e-mailadres> <rol> [voornaam]` en `pnpm admin:revoke <e-mailadres>`.
    Dat leest `DATABASE_URL` uit de `.env` in de root.

## De wedstrijdgegevens van TheStatsAPI

De wedstrijden van 2020/21 tot en met 2025/26 krijgen één keer wedstrijdgegevens uit de bestanden van TheStatsAPI (zie _De wedstrijdgegevens van TheStatsAPI_ in de [README van de importer](../apps/importer/README.md)).
De bestanden staan niet in de repository, dus er is geen workflow: je zet ze met SSH op de host en draait de opdracht daar.
Zet de bestanden van alle seizoenen in één map, plat, zoals ze op je computer staan: de lijsten `matches-<seizoen>.json` en per wedstrijd de bestanden `<id>-timeline.json`, `<id>-player-stats.json` en `<id>-lineups.json`.
De opdracht maakt zelf de spelers aan die niet in de selectie van een seizoen vóór 2025/26 staan.
Voor 2025/26 voeg je ze eerst in het beheer toe, want daar stopt de opdracht op een naam die niet past.

1. Kopieer de map met de bestanden van je computer naar je thuismap op de host, buiten `public_html` (poort 26, zoals bij de deploy):

   ```sh
   scp -P 26 -r <map op je computer> <gebruiker>@<server>:thestatsapi
   ```

2. Zet de map in `~/fansite-acceptatie.env`, met een volledig pad:

   ```sh
   THESTATSAPI_FOLDER=/home/<gebruiker>/thestatsapi
   ```

3. Kijk eerst wat de opdracht zou doen, op één regel:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/importer/import.mjs --match-records --dry-run
   ```

   Lees de regels met `skipped`, `created`, `bezig` en `no match in the files`.
   De laatste regel telt de gekoppelde, geschreven, overgeslagen, `klaar` en `bezig` wedstrijden, en de gespeelde wedstrijden van ons die de bestanden missen (`not in the files`).
   Zo'n wedstrijd krijgt geen wedstrijdgegevens van deze opdracht en staat met datum en tegenstander in het logboek.
   Voor 2020/21 tot en met 2024/25 verwacht je 182 gekoppelde wedstrijden, ook de twee bekerwedstrijden met een verlenging (tegen HSV Hoek en Quick Boys).
   Drie bekerwedstrijden slaat de opdracht over omdat de bestanden geen basiself hebben (TOP Oss, Amsterdamsche FC en HSV Hoek), dus 179 wedstrijden krijgen wedstrijdgegevens, 175 daarvan `klaar`.
   Vier daarvan blijven `bezig`, met de reden erbij: FC Emmen en Almere City (een ander doelpunt dan Wikipedia), VV IJsselmeervogels (een doelpuntenmaker die niet in de opstelling van de bestanden staat) en Fortuna Sittard (een wissel waarvan de bestanden elkaar tegenspreken).
   De regels `created` zijn de spelers die de opdracht aanmaakte, 19 voor deze seizoenen.

   Na de wijziging van #2355 koppelt de gewone import elk uur ook de regels van de tegenstanders met een naam die alleen in leestekens, een begin of één letter verschilt (zie _Een speler van de tegenstander krijgt een persoon_ in de README van de importer), zonder dat je iets draait.
   Een derde ronde koppelt daarna nog het doelpunt van Almere City – sc Heerenveen van 3 mei 2024, waarvan de bestanden de achternaam van de maker anders schrijven.
   Daardoor toont `--match-records --dry-run` `1 written` en is er één wedstrijd minder `bezig`: 176 `klaar` en 3 `bezig` voor 2020/21 tot en met 2024/25.
   Draai dezelfde opdracht daarna zonder `--dry-run`.
   Staat de map niet meer op de host, zet hem dan terug met stap 1 en 2.
   Lees in het logboek elke regel `Opponents' players: '…' of … got the person '…' through …`: die noemt elke koppeling die niet op de hele naam rust, zodat je een verkeerde ziet.

4. Klopt het, draai dan dezelfde opdracht zonder `--dry-run`, en loop de aangemaakte spelers uit de uitvoer na.
   Een tweede keer draaien verandert niets.
   De site houdt de wedstrijdgegevens en de lijsten van een afgelopen seizoen een uur in het geheugen.
   Een pagina van een van deze seizoenen kan na de opdracht nog tot een uur de oude gegevens tonen.
5. De bestanden mogen daarna van de host af, en de regel uit `~/fansite-acceptatie.env` ook.

## De statistieken per wedstrijd van TheStatsAPI

Na de wedstrijdgegevens draai je de opdracht die de statistieken per wedstrijd uit dezelfde bestanden in de database zet (zie _De statistieken per wedstrijd van TheStatsAPI_ in de [README van de importer](../apps/importer/README.md)).
De map met de bestanden staat al op de host en `THESTATSAPI_FOLDER` staat al in `~/fansite-acceptatie.env`, van de stappen hierboven.
De opdracht heeft per wedstrijd het bestand `<id>-stats.json` nodig, en geen wedstrijdgegevens.
Er is geen workflow en geen aanroep van de API.

1. Kijk eerst wat de opdracht zou doen, op één regel:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/importer/import.mjs --match-statistics --dry-run
   ```

   Lees de regels met `skipped` en `no match in the files`.
   De laatste regel telt de gelezen bestanden en de geschreven, ongewijzigde en overgeslagen wedstrijden, met de redenen, en de gespeelde wedstrijden van ons die de bestanden missen (`not in the files`).
   Verwacht 236 gelezen bestanden en alle gekoppelde wedstrijden geschreven.
   Drie bekerwedstrijden hebben geen bestand (TOP Oss, Amsterdamsche FC en HSV Hoek), en een wedstrijd die niet in onze database staat of een andere uitslag heeft, slaat de opdracht over.

2. Klopt het, draai dan dezelfde opdracht zonder `--dry-run`.
   Een tweede keer draaien verandert niets.
3. Controleer de lege getallen met een vraag op de database.
   Verwacht 108 wedstrijden zonder xG, 5 zonder grote kansen en 16 zonder buitenspel:

   ```sql
   SELECT COUNT(*), SUM(expected_goals_for IS NULL), SUM(big_chances_for IS NULL), SUM(offsides_for IS NULL)
   FROM match_statistics WHERE source = 'TheStatsAPI';
   ```

De site toont de statistieken pas met #2345.
De bestanden mogen van de host af en de regel uit `~/fansite-acceptatie.env` ook, zoals bij de wedstrijdgegevens, als je ze niet meer nodig hebt.

## De assists van TheStatsAPI

Na de wedstrijdgegevens draai je de opdracht die de aantallen assists per speler en wedstrijd uit dezelfde bestanden bewaart (zie _De assists van TheStatsAPI_ in de [README van de importer](../apps/importer/README.md)).
De map met de bestanden moet op de host staan en `THESTATSAPI_FOLDER` in `~/fansite-acceptatie.env`, zoals bij de wedstrijdgegevens.
Staat de map niet meer op de host, zet hem dan terug met stap 1 en 2 van _De wedstrijdgegevens van TheStatsAPI_.
Er is geen workflow.

1. Kijk eerst wat de opdracht zou doen, op één regel:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/importer/import.mjs --match-assists --dry-run
   ```

   Lees de regels met `is not in the squad`.
   De laatste regel telt de geschreven, ongewijzigde en weggehaalde aantallen.

2. Klopt het, draai dan dezelfde opdracht zonder `--dry-run`.
   Een tweede keer draaien verandert niets.
3. Kijk op Spelers van 2020/21 tot en met 2025/26.
   Verwacht op 29 december 2026 voor de seizoenen samen 204 assists: 33, 27, 34, 30, 32 en 48.
   De site houdt de cijfers van een afgelopen seizoen een uur in het geheugen.

Op productie doe je dit zodra de wijziging daar staat, met dezelfde stappen en `~/fansite-productie.env`:

```sh
/opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/sc.heerenveen.org/app/apps/importer/import.mjs --match-assists --dry-run
```

## De poort

Acceptatie is alleen voor de redactie (#302).
Wie geen toegang heeft, ziet op elk adres een pagina die zegt dat dit de testomgeving is, met een link naar de Fansite en een naar het forum.
Het adres blijft staan, en het antwoord is `403` met `X-Robots-Tag: noindex, nofollow` en `Cache-Control: no-store`.
Een verzoek dat iets verstuurt, zoals een `POST`, krijgt zonder toegang alleen een korte tekst met `403`.
Op productie en op je eigen computer is er geen poort.

**Wie erdoor mag.**
Iedereen met een account van het beheer dat aanstaat, met elke rol.
Wie geen account heeft, zoals een tester, komt er niet in.

**Zo kom je binnen.**
Vul onderaan de pagina het e-mailadres van je account in.
Je krijgt dezelfde mail als bij _Het beheer_, met een link en een code, en dezelfde grenzen.
Na het inloggen kom je op de pagina waar je begon.
In de app op het beginscherm van een iPhone opent de link in Safari: vul daar de code in.

**De rode kop.**
Wie is ingelogd, ziet op acceptatie een rode kop en een rood hoofdmenu, ook in het beheer.
Zo zie je in één oogopslag dat dit de testomgeving is.
De pagina van de poort en wie niet is ingelogd houden de blauwe kop.
Staat het zwarte thema aan (Site › Thema), dan is de kop voor iedereen zwart, ook op de pagina van de poort.
De voorwaarde staat in `apps/site/src/acceptance-header.ts`, de kleuren in de tokens met `acceptance` in de naam.

**Hoe lang.**
Bij het inloggen krijgt de browser naast de cookie van het beheer een tweede cookie, `toegang`, voor de hele site (`HttpOnly`, `Secure`, `SameSite=Lax`).
Er staat alleen een nummer in.
De database bewaart er de hash van, in `admin_access_passes`.
De toegang eindigt na 30 dagen zonder gebruik en na 180 dagen hoe dan ook.
Wie minstens eens in de 30 dagen komt, blijft dus binnen.
De sessie van het beheer blijft apart en eindigt eerder.
Uitloggen in het beheer beëindigt beide.
Dit cookie bestaat alleen op acceptatie en alleen voor de redactie.

**Een nieuwe redacteur** krijgt toegang doordat de eigenaar een account maakt, op `/beheer/accounts` of met de opdracht van stap 12.
Daarna meldt de persoon zich op de pagina van de poort.

**Toegang afnemen** doe je door het account uit te zetten.
Bij het eerstvolgende verzoek van die persoon is de toegang weg.

**Buitengesloten?**
Vraag op de pagina van de poort een nieuwe link.
Komt er geen mail, kijk dan of het account aanstaat, en of de mail werkt (`import.mjs --check-mail`).
Na 5 aanvragen per adres in een kwartier moet je even wachten.
Kan niemand meer bij het beheer, dan maak of herstel je een account met de opdracht van stap 12.

**Wat open blijft:** `/beheer/inloggen` met de pagina's erachter, `/gezondheid`, `/robots.txt`, de bestanden van de build en de pictogrammen, het thema-script en het manifest.
Alles anders is dicht, ook feeds, de sitemap en afbeeldingen.
De lijst staat in `apps/site/src/beheer/access.ts`.

**`ACCESS_GATE`.**
Met `ACCESS_GATE=off` staat de poort uit; dat gebruiken de rooktest en de browsertests, die de site als acceptatie starten.
Zet hem niet op de host.
De poort werkt niet op een server waarvan `HOSTNAME` `127.0.0.1` of `::1` is: Next.js toont dan een fout in plaats van de pagina.

**Na een deploy controleren** dat de poort er staat: `curl -I https://acc.sc.heerenveen.org` toont `HTTP/2 403`.

## Het beheer

De pagina's onder `/beheer` zijn voor de redactie.
`/beheer/inloggen` vraagt een e-mailadres.
Heeft het adres een account dat aanstaat, dan mailt de site (met `sendMail`, stap 11) een link naar `/beheer/inloggen/bevestigen`.
Het antwoord op het scherm is voor elk adres hetzelfde: "Als dit adres een account heeft, hebben we een link en een code gemaild."
Zo kan niemand nagaan wie een account heeft.

- De link werkt 15 minuten en één keer.
  De mail bevat ook een code van 6 cijfers, die je invult op de pagina "Kijk in je mail".
  De code werkt ook 15 minuten en één keer, en na 5 foute pogingen niet meer.
  De pagina erachter logt niet zelf in, maar toont de knop Inloggen: een virusscanner of voorbeeldweergave die de link opent, gebruikt hem dan niet op.
- Per e-mailadres kun je 5 links per kwartier vragen, en de hele site 30.
  Daarna zegt de pagina dat er te veel links zijn gevraagd.
  De teller staat in de database en bewaart geen IP-adressen.
- Na het inloggen staat de sessie in de database, en de browser krijgt één cookie met alleen een nummer erin: `beheer-sessie`, met `HttpOnly`, `Secure` en `SameSite=Lax`, alleen voor de pagina's onder `/beheer`.
  Een sessie eindigt na 9 dagen zonder gebruik, en na 14 dagen hoe dan ook.
  Uitloggen verwijdert de sessie op de server.
- Alles onder `/beheer` krijgt `X-Robots-Tag: noindex, nofollow` en `Cache-Control: no-store`, ook op productie, en `robots.txt` weigert `/beheer` op elke omgeving.
- De eigenaar mag alles in het beheer, een redacteur alles behalve de accounts, en een auteur alleen zijn eigen artikelen, de Fankwis en zijn eigen account.
  `/beheer/fantest` is voor elke rol: daar schrijft de redactie de quiz van een maand (zie _De Fankwis van de redactie_ in de [README van de site](../apps/site/README.md)).
  `/beheer/accounts` is voor de eigenaar: daar voegt hij redacteuren en auteurs toe en wijzigt hij ze.
  `/beheer/mijn-account` is voor iedereen: de eigen gegevens, en voor de eigenaar en een redacteur de keuzes voor de mail over afwijkingen van Wikipedia en de mail over twijfelgevallen.
  `/beheer/artikelen` is voor elke rol: daar schrijft, bekijkt, publiceert en trekt een redacteur een artikel van de redactie in (zie [`artikelen.md`](artikelen.md)); een auteur schrijft, publiceert en trekt er alleen zijn eigen artikelen in.
  `/beheer/berichten` is voor een redacteur, die er een verhaal verbergt, met een reden, en het weer toont, en een twijfelgeval of een verhaal dat het filter weghoudt op de site zet.
  Een verborgen bericht staat binnen vijf minuten niet meer op de homepage, op `/nieuws` en op `/nieuws/podcasts`, en de import zet het niet terug.
  Komt er later een nieuwe versie van een verborgen verhaal binnen, dan verbergt de import die ook, tot iemand het verhaal weer toont.
  Een regel is een verhaal, met alle versies, en een schakelaar kiest tussen de verhalen die op de site staan en die er niet op staan.
  De tweede groep toont ook de verhalen die het relevantiefilter een twijfelgeval vond of niet over de club; die staan niet op de site (zie _Het relevantiefilter_ in de [README van de importer](../apps/importer/README.md)).
  `/beheer/berichten/mail/<nummer>` is de pagina van een mail over twijfelgevallen, voor de eigenaar en een redacteur.
  Een link openen verandert niets: een bericht op de site zetten of niet plaatsen doe je met een knop op die pagina.
  "Niet plaatsen" verbergt het bericht met de reden "Niet over de club"; "Herstellen" draait dat terug.
  Elke actie komt in het logboek, de tabel `audit_log`.
  Er is nog geen scherm om het logboek te lezen; lees het in phpMyAdmin:

  ```sql
  SELECT l.created_at, u.email, l.action, l.item_id, l.reason
  FROM audit_log l LEFT JOIN admin_users u ON u.id = l.user_id
  ORDER BY l.id DESC LIMIT 20
  ```

## De storingspagina

Antwoordt de app niet, dan toont de host onze eigen pagina `storing.html` in plaats van zijn kale foutpagina.
Dat gebeurt na een crash, of als de app na een deploy of een herstart niet opstart.
LiteSpeed geeft dan status 503.
Een regel `ErrorDocument` in de `.htaccess` van `public_html` laat LiteSpeed dan ons bestand tonen, met dezelfde status.
Een bestand in `public_html` gaat voor de app (zie _Wat de eerste deploy ons leerde_), dus de pagina werkt ook zonder app.
De eigen foutpagina van de site, als de database niet werkt, maakt de app zelf; die blijft zoals hij is.

Het bestand staat in de repository, in `apps/site/public/storing.html`.
`pnpm --filter site error-pages` maakt het uit de kleuren en het logo van het designsysteem.
Een test faalt als het bestand niet meer gelijk is aan wat het script maakt.
Het bestand staat op zichzelf: het laadt geen ander bestand en gebruikt het lettertype van het systeem.

Bij elke deploy kopieert de workflow alleen dat ene bestand naar de documentroot.
Hij verwijdert daar niets en raakt de `.htaccess` nooit aan.
Hij kopieert vóór de wissel, zodat de pagina er al staat als de nieuwe app niet opstart.
Ontbreekt het geheim `DOCUMENT_ROOT`, dan slaat hij de stap over met de melding _Error page skipped_, en de run gaat door.
Eindigt het pad niet op `/domains/acc.sc.heerenveen.org/public_html`, dan stopt de run al bij _Check the secrets_, vóór de eerste kopie naar de host.
Zo stopt een fout pad de deploy nooit halverwege.

### Eenmalig instellen

De eigenaar doet dit zelf, één keer.
Een agent heeft geen toegang tot de host.

1. Zet in GitHub, in de omgeving `acceptatie`, het geheim `DOCUMENT_ROOT`: het volledige pad van `public_html`, zonder slash aan het eind.
   Dat is `DEPLOY_PATH` met `public_html` in plaats van de map van de app, dus `/home/<gebruiker>/domains/acc.sc.heerenveen.org/public_html`.
2. Start de workflow met _Actions → Acceptance → Run workflow_.
   Kijk daarna of `https://acc.sc.heerenveen.org/storing.html` de pagina toont.
3. Open met SSH de `.htaccess` in `public_html` en zet deze drie regels **onder** het blok van CloudLinux:

   ```apache
   ErrorDocument 502 /storing.html
   ErrorDocument 503 /storing.html
   ErrorDocument 504 /storing.html
   ```

   Er komt geen regel voor 500.
   Die fout geeft de app zelf, met zijn eigen foutpagina.

### Controleren dat het werkt

Laat de app crashen bij het opstarten, zoals we op 3 december 2026 deden.
Doe dat met SSH en niet in DirectAdmin, want een wijziging daar kan de regels weghalen (zie hieronder).
Geef in de map van de app `apps/site/server.js` tijdelijk een andere naam, en raak `tmp/restart.txt` aan.
Vraag dan een pagina op:

```sh
curl -sS -o /dev/null -w '%{http_code}\n' https://acc.sc.heerenveen.org/
```

Dat moet `503` geven, en in de browser zie je de kop "De site doet het even niet".
Geef daarna `apps/site/server.js` zijn naam terug, raak `tmp/restart.txt` weer aan en controleer dat de site weer antwoordt.

### Na een wijziging van de app in DirectAdmin

Wijzig je de instellingen van de app in DirectAdmin, dan schrijft DirectAdmin het blok van CloudLinux in de `.htaccess` opnieuw.
Niet getest is of de regels van `ErrorDocument` dan blijven staan.
Kijk daarom na zo'n wijziging of de drie regels er nog staan, en zet ze terug als ze weg zijn.

## Controleren

Log eerst in (zie _De poort_): zonder toegang toont elk adres de pagina van de poort.

- De pagina op <https://acc.sc.heerenveen.org> laat "sc Heerenveen Fansite" in het logo zien, het blok "Laatste nieuws" en in de zijbalk het blok "Nieuwste discussies".
  Zolang de import op de host niet draait (zie _Eenmalig instellen_, stap 8 tot en met 10), staat er "We hebben nog geen nieuws gevonden. Kijk straks nog eens." en "We hebben nog geen discussies van het forum."
  Daarna staan er de koppen van de laatste 3 dagen van de echte nieuwsbronnen uit de seed, minstens 5 en hoogstens 20, met onder de kop een regel als "15 artikelen over de laatste 3 dagen" en onder de lijst de link "Al het nieuws" naar `/nieuws`.
  In het blok "Nieuwste discussies" staan dan de vijf discussies waar het laatst op is gereageerd, elk met het aantal reacties, de laatste reageerder en de tijd, en onderaan de link "Naar het forum".
  Controleer dat er geen discussie van Offtopics of Sport overig bij staat.
  Toont hij "Er ging iets mis", dan kan de site de database niet lezen: kijk in het logboek.
- `curl -I https://acc.sc.heerenveen.org` toont status 403 en `x-robots-tag: noindex, nofollow`.
  Die header staat ook bij `/robots.txt` en bij een pagina die niet bestaat.
- <https://acc.sc.heerenveen.org/robots.txt> toont `Disallow: /beheer`, zonder `Disallow: /` en zonder sitemap.
  Productie toont `Disallow: /beheer` en `Disallow: /fans/`, met de sitemap.
- <https://acc.sc.heerenveen.org/bestaat-niet> toont de Nederlandse 404-pagina "Pagina niet gevonden".
- <https://acc.sc.heerenveen.org/bronnen> toont "Onze bronnen" met de echte bronnen uit de seed, zoals de Leeuwarder Courant, en onder Forum sc Heerenveen Forum.
  Er staan geen testbronnen, zoals Testkrant.
  Toont hij "Er ging iets mis", dan kan de site de database niet lezen: kijk in het logboek.
- De import werkt als `tail -n 20 ~/fansite-import.log` na een kwartier een tijd toont, met een regel voor de feed eronder:

  ```text
  Thu Oct 22 14:07:01 CEST 2026
  https://www.lc.nl/sport/sc-heerenveen/rss/: 3 new, 0 updated, 47 unchanged, 0 skipped; 50 relevant, 0 doubtful, 0 irrelevant
  https://forum.heerenveen.org/api/discussions?sort=-lastPostedAt&page[limit]=30&include=lastPostedUser,tags: 1 new, 0 updated, 3 unchanged, 0 skipped
  ```

  Wil je niet wachten, draai dan de opdracht van de cronjob met SSH, zonder het deel vanaf `>>`.
  Dan zie je de uitvoer meteen.

- Het overzicht van de gezondheid krijg je met SSH.
  Draai hetzelfde bestand als de cronjob, met `--status` erachter, op één regel:

  ```sh
  /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/importer/import.mjs --status
  ```

  Gebruik dezelfde paden als in de cronjob (stap 9 en 10).
  Het overzicht toont de laatste run, en per feed de bron, het adres, de laatste geslaagde run, het aantal mislukte runs op rij, de laatste fout, en of de feed gezond is.
  Het verandert niets in de database.
  `echo $?` direct daarna toont 0 als elke feed gezond is, en 1 als een feed ongezond is.
  De README van de importer laat zien hoe het eruitziet.

- Een afgelopen seizoen lees je eenmalig met de workflow _Import season_, en alle afgelopen seizoenen vanaf een beginseizoen met _Import seasons_ (zie _Een afgelopen seizoen importeren_).
  Het seizoen dat net voorbij is, leest cron in juli en augustus zelf, één keer per week.
  Wil je het toch met SSH, draai dan hetzelfde bestand met `--season` en het seizoen erachter, op één regel:

  ```sh
  /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/importer/import.mjs --season 2025/26
  ```

  Het seizoen moet voorbij zijn: het lopende seizoen weigert de opdracht, want dat leest de cronjob elk uur.
  De opdracht doet drie verzoeken aan Wikipedia en zegt in één regel wat ze bewaarde.
  Een tweede keer draaien verandert niets.
  Houdt een run van cron de lock vast, dan doet de opdracht niets en zegt dat; probeer het na een paar minuten opnieuw.
  De site laat het seizoen nog niet zien, en `--status` toont de gezondheid van het lopende seizoen, en daaronder de dekking van elk seizoen.

- `curl -I https://acc.sc.heerenveen.org/beheer/inloggen` toont `x-robots-tag: noindex, nofollow`, `cache-control` met `no-store` erin en `referrer-policy: same-origin`.
  Wie `/beheer` opvraagt met toegang en zonder sessie, krijgt een doorverwijzing (307) naar `/beheer/inloggen`, met dezelfde headers.
- Het inloggen werkt als je na stap 12 (en na de proefmail) een account maakt voor je eigen adres, naar <https://acc.sc.heerenveen.org/beheer/inloggen> gaat, je adres invult, binnen een paar minuten de mail "Inloggen bij het beheer van de sc Heerenveen Fansite" krijgt en na de link en de knop Inloggen "Ingelogd als <voornaam of adres> (<je rol>)." ziet, met een kaart met links per groep van je rol.
  De link werkt maar één keer: opnieuw openen zegt "Deze link werkt niet".
  Uitloggen brengt je terug bij het formulier, en met de terugknop kom je niet meer in het beheer.
  Het cookie `beheer-sessie` zie je in de ontwikkelaarstools van je browser, onder Application → Cookies; het is `HttpOnly` en `Secure`.
  Het inloggen met de code controleer je op een iPhone, in de app op het beginscherm: de code uit de mail staat als suggestie boven het toetsenbord, en na Inloggen met code zie je het beheer, en het menu toont Beheer.
  De pagina met de knop Inloggen zegt eerst "Deze link klopt." en wat je nu doet.
- Een verhaal verbergen werkt als je ingelogd bent en naar <https://acc.sc.heerenveen.org/beheer/berichten> gaat.
  Zoek een verhaal op een deel van de kop of de link (`?q=`), kies bij "Reden" bijvoorbeeld "Fout in het bericht" en kies Verberg.
  Zonder reden blijft het verhaal staan en zegt de pagina wat er mis is.
  De pagina zegt "Staat binnen vijf minuten niet meer op de site"; na hoogstens vijf minuten staat geen versie van het verhaal meer op de homepage.
  Na de volgende import (hoogstens een kwartier later) is het nog steeds weg, ook als de bron het bericht opnieuw aanbiedt.
  Ook een nieuwe versie die daarna binnenkomt, staat er niet; het logboek toont dan `item.hide` zonder adres.
  "Toon weer" zet het terug, binnen vijf minuten.
- Een verhaal op de site zetten werkt op dezelfde pagina onder "Niet op de site".
  Een verhaal met "twijfelgeval, niet op de site" of "niet over de club, niet op de site" heeft de knop "Op de site zetten", zonder reden.
  De pagina zegt "Op de site gezet", en na hoogstens vijf minuten staat het verhaal op de homepage en op `/nieuws`, ook na de volgende import.
  Het staat dan onder "Op de site", met "door de redactie op de site gezet" en jouw voornaam, of je adres zolang je geen voornaam hebt.
  "Terug naar het oordeel van het filter" haalt het weer van de site, tenzij het filter het verhaal goed vindt.
  Een verhaal dat je ook verbergt, staat nergens.
  Het logboek toont `item.approve` en `item.unapprove`, met het nummer van het bericht en zonder reden.
  De vraag onder _Het beheer_ toont voor elke actie een regel in het logboek, met jouw adres, de tijd, `item.hide`, `item.show`, `item.approve` of `item.unapprove`, het nummer van het bericht en de reden, ook voor elk bericht van een verhaal.
  Een actie bij een artikel (`article.create`, `article.update`, `article.publish` of `article.unpublish`) heeft het nummer van het artikel en geen reden.
- De proefmail laat zien dat de site kan mailen.
  Het bestand `apps/site/send-test-mail.mjs` staat sinds de deploy op de host, naast de importer.
  Het leest de variabelen uit een bestand, net als de importer, en een cronjob of SSH-sessie krijgt die van de Node.js-app niet.
  Zet daarom, met een editor en niet met `echo` (zie stap 8), in `~/fansite-acceptatie.env` de regel `SITE_ENV=acceptance` en de vijf variabelen van stap 11, elk als `NAAM=waarde`.
  Het bestand mag alleen jouw account lezen (`chmod 600`).
  Het wachtwoord staat dan op drie plekken op de host; verander je het, pas het dan overal aan.
  Draai op één regel, met je eigen adres erachter:

  ```sh
  /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/site/send-test-mail.mjs <jouw adres>
  ```

  Gebruik dezelfde paden als in de cronjob (stap 9 en 10).
  Hij zegt "The mail server took the test mail".
  Binnen een paar minuten staat er een mail "Proefmail van de sc Heerenveen Fansite" in je brievenbus.
  Kijk ook in de map met ongewenste mail.
  Lukt het niet, dan zegt hij `Could not send the mail` met een code:
  - `ESOCKET` of `ECONNECTION`: de server is niet bereikbaar. Controleer `SMTP_HOST` en `SMTP_PORT`.
  - `EAUTH`: het wachtwoord of de gebruiker klopt niet.
  - `ETLS`: de server kent geen TLS op die poort.
  - `EENVELOPE`: de mailserver of nodemailer weigerde de afzender of de ontvanger.

  Het logboek en de melding bevatten nooit het wachtwoord of het adres.

- In de database staan de koppen in de tabel `items`: `SELECT COUNT(*) FROM items` in phpMyAdmin telt ze.
  De discussies van het forum staan in de tabel `discussions`: dat zijn er na een run vijf.

## Als het niet werkt

- De workflow meldt "Deploy skipped": een geheim ontbreekt.
  De melding noemt welk.
- De site start niet: kijk in het logboek van de app (_Setup Node.js App_ of het bestand `stderr.log` in de map van de app).
  Een ontbrekende of verkeerde `SITE_ENV`, `DATABASE_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` of `MAIL_FROM` staat daar met naam bij.
- De workflow is rood bij _Check the health of acceptance_: kijk eerst wat de run toont (zie _Een rode controle van `/gezondheid`_ hieronder).
- De run is groen met de waarschuwing "Checked from the host only": zie _Een waarschuwing bij de controle_ hieronder.
- `/bronnen` toont "Er ging iets mis": de database is niet klaar.
  Het logboek van de app heeft dan een regel die begint met `Could not bring the database up to date`, met de reden erachter:

  | Reden in het logboek                              | Wat je doet                                                                                                                                                        |
  | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `connect ECONNREFUSED` of `getaddrinfo ENOTFOUND` | De database is niet bereikbaar. Controleer de host en de poort in `DATABASE_URL`.                                                                                  |
  | `Access denied for user`                          | De gebruiker of het wachtwoord in `DATABASE_URL` klopt niet.                                                                                                       |
  | `Unknown database`                                | De database bestaat niet. Maak hem aan onder _MySQL Management_.                                                                                                   |
  | `Could not get the lock`                          | Een ander proces migreert nog. Raak `tmp/restart.txt` aan om de app opnieuw te starten.                                                                            |
  | `Failed query` met een SQL-fout erachter          | Een migratie of de seed faalde. De fout noemt waarom. Een migratie die halverwege faalt, kan tabellen half hebben veranderd; kijk dan in de database wat er staat. |

  Is de database weer in orde, start de app dan opnieuw (raak `tmp/restart.txt` aan).
  De site probeert de migraties alleen bij het starten.

- Een bezoeker kreeg "Er ging iets mis" op `/bronnen` of de homepage, terwijl de start goed ging: de regel `Could not read the sources for /bronnen` of `Could not read the headlines and discussions for the homepage` in het logboek noemt de reden.
  De database was dan waarschijnlijk even niet bereikbaar.
  Een mislukte vraag bewaart de site niet, dus de volgende bezoeker krijgt het opnieuw geprobeerd.
- De site geeft een 500 en `stderr.log` zegt `Cannot find module '@swc/helpers/...'`: de map op de host bevat symbolische links.
  `pnpm --filter site assemble` haalt ze weg en stopt als er een overblijft.
  Controleer de map op de host met `find <map van de app> -type l`; die opdracht mag niets tonen.
- De opdracht voor de accounts (`admin.mjs`) werkt niet: de fout staat op het scherm.

  | Wat er op het scherm staat                                  | Wat je doet                                                                                                                          |
  | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
  | `node: /home/<gebruiker>/fansite-acceptatie.env: not found` | Het bestand met `DATABASE_URL` ontbreekt of heet anders. Maak het zoals in stap 8.                                                   |
  | `DATABASE_URL is missing` of `DATABASE_URL: Invalid URL`    | Het bestand heeft geen regel `DATABASE_URL=…`, of de waarde klopt niet. Kopieer de waarde van de Node.js-app.                        |
  | `Access denied for user` of `connect ECONNREFUSED`          | De gebruiker, het wachtwoord of de host in het bestand klopt niet. Kopieer de waarde van de Node.js-app.                             |
  | `Table '…admin_users' doesn't exist`                        | De database heeft de tabellen van het beheer nog niet. De site maakt ze als de host haar start: open de site en probeer het opnieuw. |
  | Het gebruik (`Usage:`)                                      | De opdracht klopt niet: `create <e-mailadres> <owner, editor of author> <voornaam>`, of `revoke <e-mailadres>`.                      |

- Iemand krijgt geen mail met een link: de pagina antwoordt voor elk adres hetzelfde, dus kijk eerst of het adres een account heeft dat aanstaat (stap 12, in phpMyAdmin: `SELECT email, role, disabled_at FROM admin_users`).
  Staat het er goed, kijk dan in het logboek van de app naar een regel `Could not mail a login link`.
  De proefmail (zie _Controleren_) laat zien of de site kan mailen.
  Het adres staat niet in het logboek, dus de regel noemt alleen de soort fout.
- De import werkt niet: kijk in `~/fansite-import.log`.
  Elke run begint met de tijd.
  Komen er geen nieuwe tijden bij, dan start cron de opdracht niet: controleer de cronjob in DirectAdmin.
  Anders staat de reden onder de tijd:

  | Wat er in het logbestand staat                              | Wat je doet                                                                                                                                                          |
  | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Het pad van Node met `No such file or directory`            | Het pad van Node klopt niet. Zoek het op zoals in stap 9.                                                                                                            |
  | `node: /home/<gebruiker>/fansite-acceptatie.env: not found` | Het bestand met `DATABASE_URL` ontbreekt of heeft een andere naam. Maak het zoals in stap 8.                                                                         |
  | `Cannot find module` met het pad van `import.mjs`           | Het pad van de app in de opdracht klopt niet, of de deploy heeft de importer nog niet gekopieerd. Controleer het met `ls <map van de app>/apps/importer/import.mjs`. |
  | `DATABASE_URL is missing` of `DATABASE_URL: Invalid URL`    | Het bestand heeft geen regel `DATABASE_URL=…`, of de waarde is geen goede URL. Kopieer de waarde van de Node.js-app.                                                 |
  | `Access denied for user`                                    | De gebruiker of het wachtwoord in het bestand klopt niet. Kopieer de waarde van de Node.js-app; is het wachtwoord veranderd, pas het dan op beide plekken aan.       |
  | `connect ECONNREFUSED` of `getaddrinfo ENOTFOUND`           | De database is niet bereikbaar. Controleer de host en de poort in het bestand.                                                                                       |
  | `Table '…' doesn't exist`, zoals `…feeds` of `…import_runs` | De database heeft de tabellen nog niet. De site maakt ze als de host haar start: open <https://acc.sc.heerenveen.org> en wacht op de volgende run.                   |
  | Een regel met `failed,` achter het adres van een feed       | De importer startte, maar las die feed niet. De reden staat erachter; de volgende run probeert het opnieuw.                                                          |
  | Een regel met `runs in a row; next try from`                | De feed is ongezond, en de import probeert hem eens per uur. De reden van de fouten staat in het overzicht (`--status`) en in eerdere regels van het logbestand.     |
  | `Another import is still running` bij elke run              | Een run blijft hangen en houdt de lock vast. Zoek het proces met `ps -u "$USER" -f`, de regel met `import.mjs`, en stop het met `kill` en het nummer ervan.          |

### Een rode controle van `/gezondheid`

Rood betekent niet altijd dat de database niet klaar is.
Het komt ook voor dat de host met `200` antwoordt, maar niet met onze pagina.
Daarom toont de run wat hij kreeg.
Het log is openbaar: de naam van het account op de host en cookies staan er niet in.

1. **Elke mislukte aanvraag** zegt welke eis niet is gehaald:
   - `there is no answer`: er kwam geen antwoord, met de melding van `curl`;
   - `the status is not 200`;
   - `it does not say that the site and the database are in order`.

   Daarachter staan de status, `content-type`, `server` en bij een doorverwijzing het adres.

2. **Als de controle vanaf de runner faalt:** de tijd in UTC.
   Van het laatste antwoord staan er ook de titel van de pagina, de lengte en de eerste 500 tekens.
3. **Het adres van de runner:** het IP-adres waarmee de runner over SSH op de host binnenkomt.
   De aanvraag aan de site kan van een ander adres komen.
4. **Vanaf de host** (`From the host`): de run vraagt `/gezondheid` ook over SSH vanaf de host op, met dezelfde eisen en gegevens.
   Na een andere fout dan de wachtpagina is dat één aanvraag, en de run blijft rood, ook als ze slaagt.
   Bij de wachtpagina beslist deze controle (zie _Een waarschuwing bij de controle_).
   Lukt de aanvraag niet, dan staat de reden erbij, bijvoorbeeld `curl: command not found`.

Wat je doet:

| Wat de run toont                                           | Wat je doet                                                                                                 |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `503` met "Niet in orde."                                  | Kijk in het logboek van de app naar de database (zie hierboven).                                            |
| Vanaf de host onze pagina, maar de runner kreeg een andere | De host stuurt de runner iets anders. Stuur mijn.host de gegevens hieronder.                                |
| Ook vanaf de host niet onze pagina                         | Kijk of de app draait: het logboek van de app, en <https://acc.sc.heerenveen.org/gezondheid> in je browser. |
| Geen antwoord                                              | Kijk in je browser of de site bereikbaar is. Is hij dat, stuur mijn.host dan de gegevens hieronder.         |
| De wachtpagina, en vanaf de host mislukt SSH               | Start de run opnieuw met _Re-run failed jobs_.                                                              |

Aan mijn.host stuur je deze gegevens uit het log van de run:

- de tijd in UTC;
- het IP-adres van de runner (van een runner van GitHub, niet van een bezoeker);
- de pagina: de status, `content-type`, `server`, de titel, de lengte en het begin van de inhoud.

Vraag of de beveiliging van de server aanvragen van GitHub een andere pagina stuurt.
Naar de wachtpagina hoef je niet meer te vragen: mijn.host kan die niet uitzetten.

### Een waarschuwing bij de controle

mijn.host stuurt een runner van GitHub soms de wachtpagina "One moment, please..." in plaats van onze site.
Dat is een controle van Imunify360 WebShield tegen bots, en mijn.host kan haar niet uitzetten.
De controle probeert er niet voorbij te komen: ze stuurt geen User-Agent van een browser en voert het script van de pagina niet uit.

- **Wanneer vanaf de host:** pas als de minuut om is en het laatste antwoord de wachtpagina is.
  Krijgt een latere poging geen antwoord, dan blijft het antwoord daarvoor het laatste.
  Elk ander fout antwoord, en geen enkel antwoord, maakt de run rood.
  Bij de wachtpagina vraagt ze `https://acc.sc.heerenveen.org/gezondheid` met `curl` over SSH vanaf de host, met dezelfde eisen.
  Ze controleert het certificaat, volgt geen doorverwijzing en heeft opnieuw een minuut.
- **Slaagt dat:** de stap slaagt, en de run toont de waarschuwing "Checked from the host only".
  Ze zegt dat de runner de wachtpagina kreeg en dat niemand de site van buiten heeft gecontroleerd.
  Het log toont wat de runner kreeg, de tijd in UTC en het IP-adres van de runner.
- **Mislukt dat, of lukt SSH niet:** de stap is rood, en het log zegt waarom.

Wat je na een waarschuwing zelf nakijkt:
open <https://acc.sc.heerenveen.org/gezondheid> in je browser.
Je ziet "De site en de database zijn in orde.".
Zo weet je dat de site ook van buiten bereikbaar is, bijvoorbeeld via de DNS en de firewall.

## Bezoekers tellen

De site telt met GoatCounter, via een eigen baken (zie _De site telt met GoatCounter, via een eigen baken_ in [`beslissingen/redactie/`](beslissingen/redactie/)).
De browser stuurt per pagina één bericht naar `/stats`, en onze server geeft het door.
Wij bewaren niets: er is geen tabel en geen pagina in het beheer.

Sinds de lancering op 31 december 2026 telt alleen productie, op het adres dat acceptatie tot dan gebruikte.
De instellingen van acceptatie zijn weggehaald en de cijfers zijn gewist (zie stap 12 in [`productie-instellen.md`](productie-instellen.md)).
Acceptatie telt dus niet meer.
Wil je het tellen op acceptatie toch proberen, gebruik dan het adres van een aparte GoatCounter voor tests, met een eigen sleutel.
Haal beide na de test weer weg.
Zo komen proeven niet in de cijfers van de bezoekers.

**De instellingen** staan in de Node.js-app van DirectAdmin, bij de andere variabelen van de site, niet in `~/fansite-acceptatie.env`.

| Variabele           | Waarde                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------- |
| `GOATCOUNTER_URL`   | Het adres van de GoatCounter van de site, `https://<code>.goatcounter.com`, zonder pad |
| `GOATCOUNTER_TOKEN` | Een API-sleutel die alleen weergaven mag registreren                                   |

- **Aanzetten:** de eigenaar zet beide in DirectAdmin en herstart de app.
- **Uitzetten:** haal beide weg en herstart de app.
  Geen pagina laadt dan nog het script, en de route doet niets.
- Staat er maar één, of klopt het adres niet, dan start de site niet en noemt het logboek de variabele.

In GoatCounter staat het dashboard op privé, blijft "individuele paginaweergaven bewaren" uit en is er geen bewaartijd.

**Kijken of het werkt:** open een pagina op een omgeving die telt in een browser zonder Do Not Track of Global Privacy Control.
Binnen een minuut staat het pad in het dashboard van GoatCounter.
Staat het er niet, zoek in het logboek van de app naar `Could not count a page view`.
Een `404` betekent bij GoatCounter een verkeerde sleutel.

**Proef zonder sleutel**, om te zien of GoatCounter bereikbaar is vanaf je eigen computer:

```bash
curl -i -X POST https://<code>.goatcounter.com/api/v0/count -H 'Content-Type: application/json' -d '{"hits":[{"path":"/proef"}]}'
```

Er wordt niets geteld, en GoatCounter antwoordt met `404`.

Het beheerpaneel van de host heeft ook de logbestanden, met adressen erin: tel daar alleen, en kopieer geen adressen of browserteksten.

## Wat de eerste deploy ons leerde

We hadden bij het bouwen geen toegang tot de hosting.
De eerste deploy, op 21 oktober 2026, en de eerste run van de importer, op 23 oktober 2026, lieten zien hoe de host werkt:

- De host start de app met `lsnode.js` van LiteSpeed, niet met Passenger zelf, op Node 24.20 en zonder bijzondere opties.
  `apps/site/server.js` is een ES-module en laadt zonder omweg.
- Het pad van Node 24 is `/opt/alt/alt-nodejs24/root/usr/bin/node`: CloudLinux zet elke versie van Node in een eigen map onder `/opt/alt`.
  Dat bleek bij de eerste handmatige run van de importer (zie stap 9).
- Op de host staat rsync (`/usr/bin/rsync`).
  Toen kopieerde de deploy nog over de draaiende app, en bleven `tmp/` en `stderr.log` met uitzonderingen van rsync staan.
  Nu neemt de wissel ze mee (zie _De wissel_).
- De app start opnieuw zodra iemand `tmp/restart.txt` aanraakt.
- Een map met symbolische links, zoals pnpm ze maakt, werkte niet.
  Node laadt op de host één bestand van Next.js via het pad van de link, en zoekt de pakketten naast Next.js dan op de verkeerde plek.
  Lokaal en in CI gebeurt dat niet, dus de rooktest zag het niet.
  Waarom Node dat op de host doet, is niet uitgezocht.
  `assemble` maakt daarom een platte `node_modules` van echte mappen (zie `docs/beslissingen/hosting-en-data/`).
- Een bestand in `public_html` gaat voor de app.
  De plaatsvervangende pagina `index.html` verborg daarom de site op `/`, tot we hem verwijderden.

## Productie

Productie heeft een eigen omgeving in GitHub en een eigen app op de hosting.
Wat op `main` door de controles komt, staat er vanzelf.
Hoe dat werkt, staat in [`productie.md`](productie.md), en wat de eigenaar daarvoor instelde in [`productie-instellen.md`](productie-instellen.md).
