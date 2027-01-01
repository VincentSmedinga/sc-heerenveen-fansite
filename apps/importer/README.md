# @fansite/importer

De importer haalt koppen en links op bij de bronnen.
Hij bevat de fetcher, de ene HTTP-client voor alle adapters, de adapter voor RSS- en Atom-feeds, die ook de podcasts leest (zie _De podcasts_), de lezer van de forumdiscussies van ons eigen forum (zie _Het forum_) en de lezer van de wedstrijden en de stand van de Nederlandse Wikipedia (zie _De wedstrijden en de stand_) en van de selectie van sc Heerenveen (zie _De selectie_).
Welke nieuwsbronnen en podcasts we lezen en waarom, staat in [`docs/bronnen.md`](../../docs/bronnen.md).
Op acceptatie start cron de import elke 15 minuten (zie _De import op acceptatie_).
Een run neemt een lock, schrijft een logboek, houdt de gezondheid van elke feed bij en wacht als een bron daarom vraagt (zie _Het logboek en de gezondheid_).
De keuzes over de importer staan in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).

## De import draaien

Zet in de root `.env` klaar, start de database en zet de bronnen erin (zie de [README van `@fansite/db`](../../packages/db/README.md)).
Draai dan, vanuit de root:

```sh
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed
pnpm run import
```

Schrijf `pnpm run import` en niet `pnpm import`: `import` is een opdracht van pnpm zelf, die een lockfile van npm of yarn omzet.

De opdracht leest elke feed van elke bron die aanstaat (`sources.enabled`), één voor één, met één fetcher.
Een feed die nog moet wachten, slaat hij over.
Tegelijk leest hij de wedstrijden, de stand en de selectie van het lopende seizoen van de Nederlandse Wikipedia, elk hoogstens één keer per uur (zie _De wedstrijden en de stand_ en _De selectie_).
In juli en augustus leest hij ook het seizoen dat net voorbij is, één keer per week (zie _Het seizoen dat net voorbij is_).
Een ander afgelopen seizoen leest hij niet; dat doet de opdracht `pnpm run import:season <seizoen>`, eenmalig, en `pnpm run import:seasons <seizoen>` voor alle afgelopen seizoenen vanaf een seizoen (zie _Een afgelopen seizoen_).
De selectie van afgelopen seizoenen lezen `pnpm run import:squad <seizoen>` en `pnpm run import:squads <seizoen>` (zie _De selectie van afgelopen seizoenen_).
Wat verdacht lijkt, houdt hij vast; de opdracht `pnpm run import:changes` toont en beslist die wijzigingen (zie _Hoe betrouwbaar een wijziging is_).
Hij schrijft per feed één regel, en per bericht dat hij overslaat een regel erbij:

```text
https://www.lc.nl/sport/sc-heerenveen/rss/: 3 new, 1 updated, 46 unchanged, 1 skipped; 50 relevant, 0 doubtful, 0 irrelevant
  item 12 skipped: the link does not start with http or https
```

- **new**: berichten die de bron nog niet had.
- **updated**: berichten die we kenden en waarvan de kop, de link, de tijd, de betaalmuur of de relevantie veranderde.
- **unchanged**: berichten die we kenden en die hetzelfde waren.
- **skipped**: berichten die we niet bewaren, met de reden.
- **relevant**, **doubtful**, **irrelevant**: hoeveel berichten van de feed het relevantiefilter bij elke waarde vond (zie _Het relevantiefilter_).
  Bij een feed zonder filter zijn ze allemaal `relevant`.

Een feed die niet gelezen wordt, krijgt ook een regel:

- niet gewijzigd sinds de vorige keer (`ETag` of `Last-Modified`);
- `robots.txt` staat het niet toe;
- de bron vraagt om te wachten (429 of 503);
- de feed wacht nog, met de tijd tot wanneer (zie _Wachten_);
- een fout, met de reden.

Een feed die faalt, stopt de andere feeds niet.
De opdracht stopt met exitcode 1 als een feed een fout gaf: de bron geeft een foutstatus of iets wat geen feed is, of de database weigert iets.
Een feed die niet gewijzigd is, die `robots.txt` weigert, die om wachten vraagt of die nog wacht, is geen fout van ons en geeft exitcode 0.
De wedstrijden hebben één regel van zichzelf, of geen als het uur nog niet om is (zie _De wedstrijden en de stand_).
Een fout daarbij is een waarschuwing en geeft geen exitcode 1.
Gebruik `DATABASE_URL` uit `.env`; zonder die variabele stopt de opdracht met een melding.
`pnpm run import:status` toont de gezondheid van de feeds (zie _Het overzicht_).

## Het logboek en de gezondheid

Elke run houdt in de database bij wat hij deed, zodat je ziet of een feed het doet.
De tijden staan in UTC.

### Eén run tegelijk

Een run neemt eerst een lock in de database, met `GET_LOCK` en de naam `fansite_import_<database>`.
De verbinding met de lock houdt zich levend en laat los met een tijdslimiet, zodat ook een run van een kwartier eindigt (zie `withLock` in `packages/db/src/lock.ts`).
Is de lock bezet, omdat een andere run nog bezig is, dan schrijft de run dat in het logboek en stopt hij meteen, met exitcode 0:

```text
Another import is still running on this database, so this run does nothing.
```

Er is niets kapot, en een kwartier later komt de volgende run.
Stopt een proces halverwege, dan laat de database de lock vanzelf los.

### Het logboek

De tabel `import_runs` heeft een rij per run, met het begin en het eind.
Een run die de lock bezet vond, staat er ook in, met `lock_taken`.
De tabel `import_results` heeft per run een rij per feed: de uitkomst, het aantal nieuwe, bijgewerkte, ongewijzigde en overgeslagen berichten, hoeveel berichten het filter bij elke waarde vond, en waarom de feed faalde of wachtte.

| Uitkomst            | Wat het betekent                                      |
| ------------------- | ----------------------------------------------------- |
| `imported`          | Gelezen en bewaard                                    |
| `not-modified`      | Niet gewijzigd sinds de vorige keer                   |
| `blocked-by-robots` | `robots.txt` staat het niet toe                       |
| `wait`              | De bron antwoordde met 429 of 503                     |
| `postponed`         | Niet gevraagd, want de feed wacht nog (zie _Wachten_) |
| `error`             | Een fout; de reden staat erbij                        |

Een fout van de database staat er alleen met de code in, zoals `database error ER_DUP_ENTRY`, net als in het logbestand.
De query met zijn waarden staat er niet in.
Elke run haalt de runs weg die ouder zijn dan 30 dagen, met hun rijen in `import_results`.
Aan het eind van de run krijgt elke speler van onze club het adres van zijn pagina (`updatePlayerAddresses`, #1079): een nieuwe speler een nieuw adres, en een speler met een nieuwe naam een nieuw adres naast het oude.
Krijgt een speler een adres, dan staat er `Player addresses: 3 new`; mislukt het, dan staat er `Player addresses: warning, not updated: …` en gaat de import door.

### De gezondheid

Per feed staan in `feeds` de laatste geslaagde run, het aantal mislukte runs op rij, en de laatste fout met de tijd.

- **Geslaagd** is gelezen en bewaard, of niet gewijzigd.
  Dat zet de teller op 0.
- **Mislukt** is een fout.
  De teller gaat met één omhoog.
- **Wachten** (429 of 503) en een **weigering door `robots.txt`** liggen niet aan ons.
  Ze tellen niet mee, maar staan wel in het logboek.

Na drie mislukte runs op rij is een feed ongezond.
De laatste fout blijft staan als de feed daarna weer slaagt.

### Een mail als een import faalt

Wie het logboek niet leest, ziet niet dat een import stilstaat.
Daarom mailt de importer de projecteigenaar als dezelfde import drie runs achter elkaar faalt (`alertAfterFailures` in `packages/db/src/alerts.ts`, de enige plek voor dat getal).
Hij mailt naar `ALERT_MAIL_TO`, via de brievenbus van de site (`sendMail` in `@fansite/shared`, met dezelfde `SMTP_*` en `MAIL_FROM`).

- **Wat meetelt** als een import: een feed, de wedstrijden van het lopende seizoen, de selectie van het lopende seizoen en de nachtelijke back-up van de database (`backup.mjs backup` met `BACKUP_NIGHTLY=1`).
  Elke import telt apart.
- **Wat een mislukte run is:** dezelfde als bij de gezondheid hierboven.
  Een feed die een fout geeft telt, en bij de wedstrijden en de selectie telt een lezing die niets verandert en de laatste goede kopie laat staan (`Matches 2026/27: warning, nothing changed ...`).
  Een back-up die faalt telt ook.
- **Wat niet meetelt:** wachten (429 of 503), een weigering door `robots.txt` en een run die de feed of het uur overslaat (`postponed`).
  Een waarschuwing bij een lezing die wel is bewaard telt ook niet, zoals een uitslag die veranderde of een doelpunt zonder speler.
  Dat geldt ook voor de clubs die niet hersteld zijn.
  Ook een afgelopen seizoen met `pnpm run import:season` telt niet: dat start de projecteigenaar zelf.
  De wekelijkse lezing van het seizoen dat net voorbij is, in juli en augustus, telt evenmin.
  Is de database niet bereikbaar, dan kan de importer niet bijhouden wat hij mailde, en blijft ook de mail uit.
- **De melding:** de derde mislukte run stuurt één mail.
  Hij zegt welke import het is, sinds wanneer, hoe vaak het misging, de laatste foutmelding en de omgeving (acceptatie of productie).
  Daarna volgt hoogstens één herinnering per 24 uur, zolang het misgaat.
- **Weer in orde:** de eerste run die weer slaagt na een melding stuurt één mail.
  Een run die slaagt zonder dat er een melding was, stuurt niets.
- **De mail kan niet weg:** staat `ALERT_MAIL_TO` niet in de omgeving, of mist de brievenbus, dan schrijft de importer een regel `Alert: ... needs a mail, but ... so none is sent.` in het logboek.
  Weigert de mailserver de mail, dan komt er een regel `Alert: the mail about ... could not be sent`.
  De importer probeert het bij de volgende mislukte run opnieuw.
  De import zelf slaagt of faalt daar niet door, en wacht er niet op.
- **Vooraf controleren:** `import.mjs --check-mail` controleert de instellingen en het inloggen op de mailserver, zonder mail te versturen.
  `import.mjs --test-mail` stuurt een proefmelding naar `ALERT_MAIL_TO`.
- **Proefrun van een deploy:** `import.mjs --no-wikipedia` is de import van elk kwartier zonder Wikipedia en Wikidata (#2863).
  De proefrun hoeft alleen te tonen dat de importer start en de database bereikt.
  Allebei hebben ze de database niet nodig, en ze tonen geen waarde van een instelling (`src/mail-check.ts`).
  De deploys draaien de controle op de host en zijn rood als ze faalt (`scripts/check-host-mail.sh`).
- **De tekst** is Nederlands en bevat geen wachtwoorden of gegevens van personen.
  De foutmelding wordt eerst geschoond.
  Van een webadres blijven de host en het pad over, zonder wachtwoord, query en lange sleutels.
  Een e-mailadres wordt `[e-mailadres]`, en van een pad op de schijf blijft het laatste deel.
- **Waar de stand staat:** in de tabel `import_alerts`, één rij per import (`feed:<id>`, `matches:<seizoen>`, `squad:<seizoen>`, `backup`) zolang het misgaat.
  Een run die slaagt, haalt de rij weg.

Hoe je het instelt en wat de mails betekenen, staat in `docs/acceptatieomgeving.md`, onder _Een mail als een import blijft falen_.

### De mail over twijfelgevallen

Drie keer per dag mailt de importer de redactie de nieuwe twijfelgevallen (issue 2091, `sendDoubtfulMail` in `packages/db/src/doubtful-mail.ts`).
De stap draait in elke run, na de feeds en onder dezelfde lock.

- **Wanneer:** om 07:00, 15:00 en 23:00 Nederlandse tijd (`mailHours`), ook rond het ingaan van de zomer- en wintertijd.
  De eerste run na zo'n moment stuurt de mail; een tweede run na hetzelfde moment doet niets.
  Sloeg cron momenten over, dan komt er één mail.
- **Wie:** de eigenaar en de redacteuren die de mail op `/beheer/mijn-account` aan zetten en niet uit staan.
  Ieder krijgt een eigen mail, zonder de adressen van de anderen.
- **Wat erin staat:** een bericht dat een twijfelgeval is, niet verborgen en niet goedgekeurd, van een bron die aan staat, voor het eerst gezien in de laatste 7 dagen (`windowDays`) en nog in geen verzonden mail.
  Precies dezelfde kop staat er één keer in, met alle bronnen.
  Een kop die al gemaild is, komt niet terug, ook niet van een andere bron.
  Er staan hoogstens 25 regels in (`maxLines`), de oudste eerst; de rest volgt op het volgende moment.
  Is er niets, dan komt er geen mail.
- **De tekst** staat in het kader van de huisstijl, met HTML en platte tekst: een genummerde lijst met per regel de kop, de bronnen (met "voor abonnees" waar dat geldt), de link naar de bron en de link naar onze pagina.
  Het onderwerp begint met de omgeving, zoals `[acceptatie]`, en het adres van onze site komt uit `SITE_ENV`.
- **Wat bewaard blijft:** in `doubtful_mails` het moment, wanneer de run klaar was en wanneer de mail wegging, en in `doubtful_mail_items` welke berichten erin stonden, met hun kop.
  Niet wie de mail kreeg.
- **Als het misgaat:** kreeg niemand de mail, dan telt niets als verzonden en probeert de volgende run het opnieuw, met hetzelfde nummer.
  Kreeg minstens één ontvanger hem, dan telt hij als verzonden.
  De mail wordt eerst verstuurd en dan als verzonden bewaard: stopt een run daartussen, dan komt de mail nog een keer.
  Een fout in de stap is een waarschuwing in het logboek; de import gaat door en de exitcode verandert niet.
  Het logboek noemt alleen aantallen en foutcodes, zoals `Doubtful mail: warning, 3 lines, 0 sent, 2 failed (EAUTH)`.

De stap gebruikt dezelfde `SMTP_*`, `MAIL_FROM` en `SITE_ENV` als de alerts.

### Het dagrapport

Elke ochtend mailt de importer de projecteigenaar de aantallen van de vorige dag (#3029, [`src/daily-report.ts`](src/daily-report.ts)), en hoe de server, de back-up en de import ervoor staan (#3031).
De stap draait aan het eind van elke run, onder dezelfde lock.

- **Wanneer:** de eerste run vanaf 07:00 Nederlandse tijd (`reportHour`).
  De mail gaat over de vorige kalenderdag, van middernacht tot middernacht in Nederland, ook rond de wissel van zomer- en wintertijd.
- **Eén keer per dag:** de tabel `daily_reports` houdt bij over welke dag een mail wegging.
  Mislukt het versturen, dan probeert de volgende run het opnieuw.
  Een gemiste dag wordt niet ingehaald.
- **Wie:** het ene adres in `REPORT_MAIL_TO`.
  Zonder die variabele gebeurt er niets.
- **Wat erin staat:** de delen _Fans_, _Berichten_ en _Bezoek_, met alleen aantallen en paden van openbare pagina's ([`packages/db/src/day-figures.ts`](../../packages/db/src/day-figures.ts)).
- **Server:** daaronder staan het geheugen en de opslag van het account, de nieuwste nachtelijke dump en de import ([`src/daily-report-server.ts`](src/daily-report-server.ts)).
  De meting is die van de bewaking van de host (`@fansite/shared/host-usage`).
  De dump leest de importer uit `BACKUP_FOLDER`.
  De import is het aantal runs van de vorige dag (zonder runs die de lock niet kregen) en elke rij in `import_alerts` van wat nu nog wordt gelezen.
  Wat niet te meten of te bepalen is, staat er zo.
- **GoatCounter:** de importer vraagt de bezoekers op met `GOATCOUNTER_URL` en `GOATCOUNTER_READ_TOKEN` ([`src/goatcounter.ts`](src/goatcounter.ts)).
  Lukt dat niet, dan gaat de mail toch weg.
- **Als het misgaat:** een fout in de stap is een waarschuwing in het logboek; de import gaat door en de exitcode verandert niet.

`pnpm run import:daily-report` stuurt het rapport van gisteren meteen, op de host `import.mjs --daily-report`.
Dat telt niet als het rapport van de ochtend.
Lokaal zonder brievenbus staat de mail in de uitvoer van de opdracht en gaat er niets weg.
Hoe je het op productie instelt, staat in [`docs/productie.md`](../../docs/productie.md), onder _Het dagrapport_.

### De stand van de site

Elke run op acceptatie en productie bewaart aan het eind, onder dezelfde lock, hoe de server ervoor staat (#3063, [`src/site-status/`](src/site-status/index.ts)).
De pagina Site › Stand in het beheer leest die tabel, `site_status`, en verder niets van de host.

- **Wat:** het geheugen en de opslag van het account, en de twee nieuwste nachtelijke dumps uit `BACKUP_FOLDER`.
- **Bezoek (#3066):** de bezoekers per dag en de vijf meest bekeken pagina's van gisteren komen uit GoatCounter ([`src/site-status/visits.ts`](src/site-status/visits.ts)), met `GOATCOUNTER_URL` en `GOATCOUNTER_READ_TOKEN`.
  Een run vraagt gisteren op, en een oudere dag alleen zolang die ontbreekt, met een halve seconde ertussen.
  Zonder die instellingen staat in de tabel dat GoatCounter niet is ingesteld.
- **Versie (#3065):** de commit en versie van `main`, de laatste run van de controles en de drie deploys, de open pull requests en de release, uit de openbare API van GitHub ([`src/site-status/github.ts`](src/site-status/github.ts)).
  De commit die draait, staat in het bestand `.release` in de map van de app.
  Een run van _Production_ telt alleen als zijn deploy draaide of de run mislukte.
- **Snelheid (#3065):** de laatste run van Lighthouse zet zijn uitkomst in een notice, en de importer leest die ([`src/site-status/lighthouse.ts`](src/site-status/lighthouse.ts)).
  Een run zonder notice, zoals na de wachtpagina van de host, laat de vorige uitkomst staan.
- **GitHub spaarzaam:** met `GITHUB_READ_TOKEN` vraagt elke run, zonder sleutel hoogstens eens per uur, en meteen na een mislukking of een nieuwe versie op de host.
  De sleutel staat nergens in de database of het logboek.
- **Een bron erbij:** een eigen bestand in `src/site-status/` en een regel in `statusReaders`.
  Wat de bron teruggeeft, komt zo in de tabel: alleen cijfers, tijden en namen van bronnen.
- **Als het misgaat:** de vorige waarde blijft staan, met de tijd van de mislukking erbij.
  De import gaat door en de exitcode verandert niet; het logboek noemt alleen het onderwerp.

### Wachten

De kolom `feeds.retry_at` zegt tot wanneer de import een feed overslaat.
Een run die een feed overslaat, schrijft dat in het logboek (`postponed`) en in de uitvoer:

```text
https://www.lc.nl/sport/sc-heerenveen/rss/: not read, the source asked us to wait until 2026-10-22 15:07:03 UTC
```

- Antwoordt een bron met 429 of 503, dan wacht de import tot het moment uit `Retry-After`, hoogstens een dag.
  Noemt de bron geen tijd, dan wacht hij een uur.
- Na drie mislukte runs op rij probeert de import de feed eens per uur, tot hij weer slaagt.
  Hij wacht 59 minuten na de vorige poging: cron start een run soms een paar seconden vroeger, en met een uur precies viel de poging dan een run later.

### robots.txt bewaren

De import geeft de fetcher een opslag in de database, de tabel `robots_txt` ([`src/robots-store.ts`](src/robots-store.ts)).
Daarin bewaart de fetcher per origin, zoals `https://www.lc.nl`, de regels van `robots.txt` die voor ons gelden, hoogstens 24 uur (RFC 9309).
Zo vraagt de import `robots.txt` één keer per dag per host, en niet elke run.
Een `robots.txt` die niet te lezen was, bewaart de fetcher niet, dus de volgende run probeert het opnieuw.
Lukt het lezen of bewaren in de database niet, dan vraagt de fetcher `robots.txt` aan de host, zoals zonder opslag.

### Het overzicht

Draai vanuit de root:

```sh
pnpm run import:status
```

Het overzicht toont de laatste run, zodat je ziet dat cron de import start.
Daaronder staan per feed van een bron die aanstaat de bron, het adres, de laatste geslaagde run, het aantal mislukte runs op rij, de laatste fout, en of de feed gezond is:

```text
Last run: started 2026-10-22 14:07:01 UTC, finished 2026-10-22 14:07:03 UTC

Leeuwarder Courant: healthy
  feed: https://www.lc.nl/sport/sc-heerenveen/rss/
  last success: 2026-10-22 14:07:01 UTC
  failed runs in a row: 0
  last error: none

Unhealthy feeds: 0 of 1

Matches 2026/27 (Wikipedia): healthy
  last success: 2026-10-25 22:43:11 UTC
  last outcome: imported
  failed runs in a row: 0
  last error: none
  last warning: none
  next try from: 2026-10-25 23:42:11 UTC
  page: Eredivisie 2026/27 (mannenvoetbal), version Sun, 25 Oct 2026 21:19:08 GMT, read 2026-10-25 22:43:11 UTC
  goals of ours without a player: 0 of 41

Squad 2026/27 (Wikipedia): healthy
  last success: 2026-10-25 22:43:12 UTC
  last outcome: imported
  failed runs in a row: 0
  last error: none
  last warning: none
  next try from: 2026-10-25 23:42:12 UTC
  page: Sc Heerenveen in het seizoen 2026/27 (mannen), version Sat, 17 Oct 2026 07:23:24 GMT, read 2026-10-25 22:43:12 UTC
```

Onder de feeds staat de gezondheid van de import van de wedstrijden en van de selectie voor het lopende seizoen, elk met de pagina's van Wikipedia die hij het laatst las (zie _De wedstrijden en de stand_ en _De selectie_).

Wacht een feed nog, dan staat er ook `next try from` met de tijd.
Het overzicht verandert niets in de database, en neemt geen lock.
Het stopt met exitcode 1 als een feed, de import van de wedstrijden of de import van de selectie ongezond is.
Op de host doet het gebundelde bestand hetzelfde met de optie `--status` (zie _De import op acceptatie_).
Een optie die de opdracht niet kent, laat hem stoppen voordat hij iets doet.

## Wat de adapter bewaart

Per bericht bewaart hij de kop, de link, een sleutel per bron, de tijd van publicatie, of het bericht achter de betaalmuur staat, en wanneer we het voor het eerst en het laatst zagen (tabel `items`).
Een intro, een afbeelding, een auteur of een categorie bewaart hij niet, ook niet als de feed ze heeft: geen bron heeft daar nu toestemming voor (principe 2 van de Redactie).
Een kolom daarvoor komt met de eerste bron die het wel mag.
Per feed bewaart hij het adres en de `ETag` en `Last-Modified` van de laatste keer (tabel `feeds`).
Een bericht dat uit de feed verdwijnt, blijft staan; `last_seen_at` laat zien wanneer we het het laatst zagen.
Alleen een verhaal dat helemaal `irrelevant` is, gaat na twee weken weg (zie _Irrelevante verhalen opruimen_).

Zo komt een bericht in de database ([`src/read-feed.ts`](src/read-feed.ts)):

- **Formaat:** RSS 2.0 en Atom, gelezen met `feedsmith`.
  Een feed in een ander formaat, of tekst die geen feed is, geeft een fout.
  Is de XML niet goed gevormd, bijvoorbeeld omdat de feed halverwege stopt, dan bewaren we niets uit die feed.
- **Tekenset:** die van de `Content-Type`, anders die van de XML-verklaring, anders UTF-8.
- **Kop:** als tekst.
  Tags gaan eruit, HTML-entiteiten worden tekens (eenmaal), en witruimte wordt één spatie.
  Een pagina maakt de tekst veilig als hij hem toont.
- **Link:** moet met `http` of `https` beginnen en mag geen gebruikersnaam of wachtwoord hebben.
  Een bericht zonder bruikbare link slaat de adapter over.
- **Sleutel:** de `guid` (RSS) of de `id` (Atom), zoals de bron hem schrijft, of anders de link.
  Hij is uniek per bron en hoofdlettergevoelig.
  Een bericht dat al een sleutel heeft die eerder in dezelfde feed stond, slaat de adapter over.
- **Tijd:** `pubDate` (RSS) of `published` (Atom, anders `updated`), omgezet naar UTC, op hele seconden.
  Een tijd zonder zone, in een vorm die we niet kennen, van vóór 1990 of meer dan een dag in de toekomst is niet geldig.
  De zone `EST` kennen we niet, behalve bij ESPN NL (zie _De feeds van ESPN NL_).
  Dan geldt de tijd waarop we het bericht voor het eerst zagen, en een bekend bericht houdt de tijd die het had.
- **Betaalmuur:** elke bron zegt het op een eigen manier, en de adapter kiest aan de hand van het domein van de bron (`paywallCategories` en `paywallNamespaces` in [`src/read-feed.ts`](src/read-feed.ts)).
  Bij de Leeuwarder Courant en De Telegraaf is het het element `<premium>true</premium>`.
  `feedsmith` leest elementen die het niet kent niet, dus een tweede lezing met `fast-xml-parser` zoekt dit ene element.
  Bij Voetbal International is het de categorie met `domain="https://www.vi.nl/pro"` (tekst `PRO`), die `feedsmith` wel leest.
  De categorie zelf bewaren we niet; de adapter gebruikt haar alleen voor `items.paywalled`.
  Bij het Algemeen Dagblad, De Gelderlander en de zes regionale kranten van DPG Media is het het element `<dpp:paid>true</dpp:paid>`, met `false` of zonder het element is het bericht open.
  De adapter herkent de naamruimte aan haar adres, `https://www.dpgmedia.cloud/paidrss`, en niet aan het voorvoegsel `dpp`: hij leest eerst welke voorvoegsels de feed voor dat adres kiest.
  Ook dit element leest de tweede lezing, want `feedsmith` kent het niet.
  Een feed zonder het teken van zijn bron heeft geen betaalmuur.
- **Versies van een verhaal:** een bron kan een verhaal steeds onder een nieuwe kop in de feed zetten, zoals een liveblog dat bij elke update een nieuwe kop krijgt.
  Elke versie is dan een bericht met een eigen link en sleutel.
  De adapter kiest aan het domein van de bron of die versies een gedeelde sleutel krijgen (`threadRules` in [`src/read-feed.ts`](src/read-feed.ts)), en zet hem in `items.thread_key`.
  Bij de kranten van DPG Media (het Algemeen Dagblad, De Gelderlander, de zes regionale kranten, de Volkskrant, Trouw en Het Parool) is het de code `~` met acht of negen letters en cijfers aan het eind van het pad, zoals `~a40dbd48` in `…/een-kop~a40dbd48/`: de kop in de link verandert, de code niet.
  Bij de elf kranten van Mediahuis geeft elke krant een gedeeld artikel een eigen artikelcode, maar bijna altijd dezelfde kop op dezelfde dag.
  Daar komt de sleutel uit de kop en de dag: de dag van publicatie in Nederlandse tijd (`Europe/Amsterdam`) en een hash van de kop, zoals `2026-11-20:…`.
  Hoofdletters, leestekens (rechte en kromme aanhalingstekens), symbolen en extra spaties tellen niet mee; woorden en cijfers wel.
  Een kop zonder letters of cijfers geeft geen sleutel, en een bericht zonder tijd in de feed krijgt hem uit de tijd die we bewaren.
  Verandert de kop of de dag in de feed, dan verandert de sleutel mee.
  Een bron zonder regel, en bij DPG Media een link zonder die code, krijgt geen sleutel; zo'n bericht is zijn eigen verhaal.
  Dezelfde sleutel bij twee bronnen is geen verband, tenzij de bronnen dezelfde `publisher` hebben: alle kranten van DPG Media hebben `dpg-media`, en De Gelderlander en de regionale kranten met een club in hun regio zijn `local`.
  Dan toont de site een artikel dat beide geven één keer, bij de regionale krant als de kop een club noemt die zij volgt (voor De Gelderlander N.E.C., Vitesse, De Graafschap en De Treffers), en anders bij het Algemeen Dagblad (zie de [README van de database](../../packages/db/README.md), _Eén artikel van twee kranten_).
  De kranten van Mediahuis hebben `mediahuis`.
  Daar gaat de Leeuwarder Courant voor bij elk verhaal: zij is `local` en volgt met `*` (`everyStory`) elk verhaal.
  `publisher`, `local` en de gevolgde clubs (`followedClubs`, per krant in _De kranten van DPG Media_ hieronder) staan in het register (`realSources` in `packages/db/src/seed.ts`) en de seed zet ze; de importer leest ze niet.
  De clubs van een kop komen uit `item_clubs`, dat de importer schrijft: een kop die N.E.C. noemt, maakt het artikel regionaal.
  Een bron krijgt pas een `publisher` als de feeds van die bronnen bewezen dezelfde artikelen delen, met een sleutel die ze herkent.
  De importer bewaart elke versie, behalve van een verhaal dat hij opruimt (zie _Irrelevante verhalen opruimen_); de site toont de laatste (zie de [README van de database](../../packages/db/README.md), _De versies van een verhaal_).
  Bij elke import van een bron met een regel krijgt een bericht dat de sleutel nog mist hem uit wat we van het bericht bewaren, ook als de feed niet gewijzigd is (`backfillThreadKeys` in [`src/import-feeds.ts`](src/import-feeds.ts)); een verborgen bericht blijft zoals het is.
  Komt een bericht zo bij een verborgen verhaal, dan verbergt de import het (zie _Een verborgen verhaal_).
  Een bekend bericht dat de sleutel krijgt of verliest, telt als gewijzigd.
- **Te lang:** een kop van meer dan 500 tekens, een link van meer dan 2048 of een sleutel van meer dan 700 slaat de adapter over, in plaats van hem af te kappen.
- **Bijwerken:** een nieuw bericht komt erbij.
  Een bekend bericht krijgt de nieuwe kop, link, tijd en betaalmuur als de bron die veranderde, en de relevantie die het filter nu vindt (zie _Het relevantiefilter_).
  Bij ESPN NL neemt hij alleen een eerdere tijd over (zie _De feeds van ESPN NL_).
  We bewaren geen eerdere koppen.
  Een bericht dat een redacteur in het beheer verborg (`items.hidden_at`), blijft zoals het is: de kop, de link, de tijd, de betaalmuur en `last_seen_at` veranderen niet, ook niet als de bron het bericht opnieuw aanbiedt of verandert, en het telt als ongewijzigd.
  De voorwaarde staat in de query zelf (`unlessHidden` in [`src/import-feeds.ts`](src/import-feeds.ts)), dus ook een bericht dat tijdens een run wordt verborgen, blijft ongemoeid.
- **Een verborgen verhaal:** een bericht dat nieuw is, of een andere sleutel krijgt, en zo bij een verhaal komt dat een redacteur verborg (`hidden_stories`), is meteen verborgen.
  Dat geldt voor elke krant van de uitgever, met de reden, de redacteur en de tijd van de redacteur, en een regel in het logboek van het beheer zonder account.
  Zo komt het niet op de site en niet in de mail over twijfelgevallen (zie de [README van de database](../../packages/db/README.md), _Een bericht verbergen_).
  De importer zet eerst een slot op alle verhalen van een feed, en schrijft daarna de berichten.
  "Verberg", "Toon weer" en de pagina van een mail vragen hun sloten in dezelfde volgorde: eerst het verhaal, dan de berichten.
- **ETag en Last-Modified:** de adapter bewaart ze in dezelfde transactie als de berichten.
  Lukt het bewaren of lezen niet, dan blijven de oude waarden staan en vraagt de volgende run de hele feed opnieuw.
  Is de feed niet gewijzigd, dan doet de adapter verder niets.
  De Leeuwarder Courant stuurt geen van beide, dus daar leest elke run de hele feed.

Een nieuwe feed komt in de tabel `feeds`, bij een bron.
Er is nog geen beheer (#30), dus de seed zet ze erin (`packages/db/src/seed.ts`).

## Het relevantiefilter

Een regionale krant schrijft over meer dan de club.
Het filter bepaalt voor elk bericht uit zo'n feed of het over sc Heerenveen gaat, zet twijfelgevallen apart en toont de rest niet.
Het kijkt naar de kop en naar de tegenstanders van de wedstrijden rond de publicatie, want de importer bewaart geen intro of categorie.
De functie is `judgeRelevance` in [`src/relevance.ts`](src/relevance.ts); ze is zuiver, dus dezelfde kop met dezelfde tegenstanders (zie _Koppen over de tegenstander_) geeft altijd dezelfde waarde.

| Waarde       | Wanneer                                                                                                                                                                                                                                                                                                                                                                                   | Wat de site doet          |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `relevant`   | De kop noemt "sc Heerenveen" of "sc Hearrenfean" (ook "s.c." en "SC", en in "sc Heerenveen-fan"), Abe Lenstra of de volledige naam van iemand van de club, of "Heerenveen" of "Hearrenfean" met een voetbalwoord, een achternaam van de club of een andere profclub, of twee verschillende achternamen van de club, of één achternaam met een voetbalwoord (niet een gedeelde achternaam) | Toont het bericht         |
| `doubtful`   | De kop noemt alleen "Heerenveen" of "Hearrenfean" (de gemeente en de plaats schrijven ook veel nieuws), of alleen een achternaam van de club, of een gedeelde achternaam met alleen een voetbalwoord                                                                                                                                                                                      | Toont het bericht nergens |
| `irrelevant` | Verder                                                                                                                                                                                                                                                                                                                                                                                    | Toont het bericht nergens |

Een gedeelde achternaam is een achternaam van de club die ook een bekende ander draagt.
Dat kan iemand in het voetbal zijn, zoals bij Schreuder, of in een andere sport, zoals bij darter Noppert.
Die namen staan in `sharedSurnames`.
Met "Heerenveen", met een tweede achternaam van de club of met de volledige naam van iemand van de club telt zo'n naam zoals elke andere.
In een kop over darts tellen de achternamen van de club niet mee, ook niet met een voetbalwoord.
Dat is een kop met een woord uit `dartsWords`, of met de volledige naam van een naamgenoot uit `namesakePeople`, zoals "Danny Noppert".
Een kop over de tegenstander van een wedstrijd rond de publicatie is ook `relevant` (zie _Koppen over de tegenstander_).
Hoofdletters en accenten tellen niet, en alleen hele woorden: "Heerenveenseweg" is niet "Heerenveen" en "wandelwedstrijd" is geen "wedstrijd".
Het filter kent ook de Friese schrijfwijze (zie _Friese woorden_).
De keuzes staan in `docs/beslissingen/importer/`, onder _De regels van het filter_.
De importer bewaart elk bericht, ook `doubtful` en `irrelevant`, maar een irrelevant verhaal niet voor altijd (zie _Irrelevante verhalen opruimen_).
Het beheer (`/beheer/berichten`) toont ze wel, met een woord erbij, zodat een redacteur ze kan vinden en verbergen.
Een scherm om twijfelgevallen te beoordelen, en het met de hand corrigeren van een uitkomst (#76), komen later.

### Irrelevante verhalen opruimen

Van alle berichten is ongeveer 96% `irrelevant`, en geen bezoeker ziet die.
De eerste run van elke dag (UTC) verwijdert daarom oude irrelevante verhalen, na de feeds ([`src/clean-up-items.ts`](src/clean-up-items.ts), #2429).
Dat is voorgoed: de clubnamen bij een bericht (`item_clubs`) gaan mee.

Een verhaal is wat de pagina's als één verhaal zien: de berichten met dezelfde sleutel bij de bronnen van één uitgever, of een bericht zonder sleutel.
Het gaat alleen in zijn geheel weg, en alleen als voor elk bericht ervan dit geldt:

- het is `irrelevant`, niet goedgekeurd en niet verborgen;
- de feed noemde het meer dan 14 dagen geleden voor het laatst;
- het stond in geen mail over twijfelgevallen;
- er staat geen regel over in het logboek van het beheer (een `item.`-actie, ook een van de import);
- de bron staat aan;
- geen feed van de bron faalt nu, en elke feed ervan noemde in de laatste 14 dagen nog iets.

Elke feed van de bron telt, omdat een bericht dat in twee feeds staat onder een van de twee wordt bewaard.

Ook een verhaal dat een redacteur verborg (`hidden_stories`), blijft.

De opdracht verwijdert hoogstens 200 verhalen per transactie en kijkt daarin opnieuw naar elk bericht, met de berichten op slot.
Keurt een redacteur er op dat moment een goed of verbergt hij het, dan blijft het verhaal staan.

De uitvoer zegt hoeveel er weg zijn:

```text
Irrelevant items: 24000 removed, of 10000 stories
```

Mislukt het opruimen, dan is dat een waarschuwing met de code van de fout, gaat de import door en probeert de eerste run van de volgende dag het weer:

```text
Irrelevant items: warning, clean-up stopped (ER_LOCK_DEADLOCK)
```

Noemt een feed een verwijderd bericht later weer, dan komt het terug met de datum uit de feed en beoordeelt het filter het opnieuw.

### Berichten van bezoekers opruimen

De eerste run van elke dag (UTC) verwijdert ook de berichten van Help mee en Contact die meer dan een jaar geleden zijn gestuurd, open of afgehandeld (#2579).
De uitvoer zegt hoeveel er weg zijn, zoals `Reader messages: 2 removed`.
Mislukt het, dan is dat een waarschuwing met de code van de fout en gaat de import door.
Mislukt het drie dagen achter elkaar, dan krijgt de eigenaar een mail (zie _Een opruimstap die blijft mislukken_).

### Een opruimstap die blijft mislukken

Het opruimen van accounts van fans en van berichten van bezoekers telt één keer per dag mee voor de alerts, in de eerste run van de dag (#2863).
Mislukt een van de twee drie dagen achter elkaar, dan krijgt de eigenaar een mail, zoals bij een import die stilstaat, en hoogstens één herinnering per dag.
Werkt het weer, dan volgt een laatste mail.
De mail noemt alleen de stap, de data en de code van de fout, niets van een fan of bezoeker.

### Welke clubs een kop noemt

Naast `relevance` bewaart de importer bij elke kop welke andere profclubs hij noemt, voor de kaart "Nieuws over <club>" op de pagina van een club (#777, besluit #794).
De functie is `clubsNamed` in [`src/relevance.ts`](src/relevance.ts).
Ze volgt de regels van `judgeRelevance`: hele woorden, hoofdletters, accenten en "s.c." tellen niet, en een lange naam gaat voor een korte ("Jong Ajax" is niet ook "Ajax").
Een naam in een andere naam telt niet: `lookalikeClubs` in `relevance-terms.ts` heeft "Excelsior Maassluis", en `namesakeClubs` heeft "Sparta Praag".
sc Heerenveen zelf staat er niet in, en een kop zonder club heeft geen rij.

- **De tabel:** `item_clubs` heeft een rij per kop en club, met de club zoals `matches.opponent` hem heeft (`otherClubFullNames` in `relevance-terms.ts`: "N.E.C.", "Excelsior Rotterdam").
  De pagina's van de site vinden de club daarmee via `clubs.name` en `club_names`.
  De rijen gaan weg met hun kop.
- **Bij elke kop:** `storeItems` zet de rijen na het bewaren van elke kop die de importer ziet, ook bij een feed met het filter `none` en ook buiten de dagen rond een wedstrijd.
  Verandert de titel, dan volgen de rijen de nieuwe titel.
  Een verborgen kop houdt zijn titel, dus ook zijn rijen.
- **Bestaande koppen:** de uurlijkse import raakt alleen wat nog in een feed staat.
  `pnpm run import:item-clubs` loopt over alle koppen in de database en zet hun rijen, zonder verzoek aan een bron.
  Op de host is het `import.mjs --item-clubs`.
  Het neemt de lock van de import en schrijft één regel: `Item clubs: 1250 items checked, 310 rows added, 0 rows removed`.
  Een tweede keer schrijft niets.
  Draai het ook na een wijziging aan de lijst met profclubs in `relevance-terms.ts`.
- **Terugdraaien:** de tabel weghalen verliest geen gegevens (`DROP TABLE item_clubs`): `import:item-clubs` maakt de rijen weer uit de titels.

De tests staan in [`src/store-item-clubs.test.ts`](src/store-item-clubs.test.ts) en bij `clubsNamed` in [`src/relevance.test.ts`](src/relevance.test.ts).

### Koppen over de tegenstander

Een bericht over de tegenstander rond een wedstrijd tegen ons is ook nieuws over sc Heerenveen, ook als de kop de club niet noemt: "ADO beleeft frustrerende avond".
Een kop noemt een club, en sc Heerenveen speelt in het lopende seizoen een wedstrijd tegen die club.
Dan is de kop `relevant` vanaf de dag nadat beide clubs hun vorige wedstrijd speelden (zie _Het venster_) tot en met 3 dagen na die wedstrijd.
Noemt de kop ook een andere profclub uit de lijst, dan telt hij niet.
Een kop die al `relevant` is, blijft het, en de andere regels veranderen niet.

- **Het venster:** het opent de dag na de latere van twee wedstrijden: onze vorige wedstrijd van dit seizoen, gespeeld of nog gepland (ook een bekerwedstrijd) en de vorige competitiewedstrijd van de tegenstander (`league_results`).
  Dan staat het nieuws over hun vorige wedstrijd er niet meer in, en de aanloop naar onze wedstrijd wel.
  Het opent nooit later dan `opponentDaysBefore` (3) dagen voor de wedstrijd, dus het is nooit smaller dan een venster van 3 dagen, en nooit eerder dan `opponentDaysBeforeMost` (5) dagen ervoor, zodat een winterstop geen week algemeen nieuws doorlaat.
  Is een van de twee vorige wedstrijden niet bekend (het begin van het seizoen, een naam die niet te koppelen is), dan opent het 3 dagen voor de wedstrijd.
  Een bericht van de openingsdag telt, een bericht van de dag ervoor niet.
  Na de wedstrijd telt een bericht tot en met de 3e dag (`opponentDaysAfter`), en een bericht van 4 dagen erna niet.
  Een wedstrijd in het midden van de week laat twee vensters overlappen: een bericht telt als het in een van de vensters valt.
  Het bericht en de wedstrijd tellen als Nederlandse dagen (`Europe/Amsterdam`).
  Zo staat een bericht van half één 's nachts, in de nacht van de overgang naar de wintertijd, op de dag die een lezer zag.
- **De wedstrijden:** de wedstrijden van de competitie en de beker in `matches`, gespeeld of nog te spelen, van het lopende seizoen.
  De tabel heeft ook eerdere seizoenen (`pnpm import:season`), maar die tellen niet.
  Een wedstrijd zonder aftrap telt met de datum die we hebben, en een uitgestelde of geannuleerde wedstrijd zonder nieuwe datum telt niet.
  Speelt een club twee keer tegen ons, dan heeft elke wedstrijd zijn eigen venster.
  Alleen de tegenstander van die wedstrijd telt: een club die we pas over een maand treffen, doet nu niets.
- **Hoe het werkt:** `judgeRelevance` leest zelf niets uit de database.
  `importFeeds` leest de wedstrijden van het seizoen één keer per run, samen met de resultaten van de competitie van dat seizoen: `withOpponentPreviousDay` (`src/league-results.ts`) zet bij elke wedstrijd de dag van de vorige competitiewedstrijd van de tegenstander, waarbij de naam in `league_results` en die in `matches.opponent` als één club tellen als ze op de spelling na gelijk zijn (hoofdletters, punten, FC en SC, `club-names.ts`).
  `opponentsAround` (in `src/relevance.ts`) kiest bij elk bericht de tegenstanders van de wedstrijden binnen het venster.
  Die namen gaan als tweede argument naar `judgeRelevance`.
  Zonder wedstrijden werkt het filter als eerst.
  Een wedstrijd die de Wikipedia-import in dezelfde run bewaart, telt vanaf de volgende run.
- **Hetzelfde bericht opnieuw:** de importer beoordeelt een bekend bericht bij elke run opnieuw.
  Een bericht dat `irrelevant` was voordat de wedstrijd bekend was, wordt dus `relevant` zodra hij erin staat.
  Een verborgen bericht blijft verborgen, en een feed met het filter `none` verandert niet.
- **Alleen de tegenstander:** een kop die de tegenstander noemt en ook een andere profclub uit `otherClubGroups`, gaat over een andere wedstrijd: "NEC kan geen vervolg geven: ploeg speelt gelijk tegen FC Groningen".
  Zo'n kop telt niet als kop over de tegenstander.
  Een club die naar een plaats heet, telt ook hier alleen met zijn volledige naam: "tegen Groningen" is geen andere club, "tegen FC Groningen" wel.
  Twee namen van dezelfde club zijn één club.
  Een tegenstander die niet in de lijst staat, telt niet mee als club uit de lijst: "Excelsior Maassluis" is niet "Excelsior" uit Rotterdam.
  Een club in het buitenland met dezelfde naam telt niet als de tegenstander: "Sparta Praag" is niet Sparta Rotterdam (`namesakeClubs` in `src/relevance-terms.ts`).
  Ook een gewoon woord dat op een clubnaam lijkt, staat daar: "De treffers van Napoli, Koopmeiners en Lang" gaat over doelpunten en niet over De Treffers.
  De vergelijking let niet op hoofdletters, dus de zin "de treffers van" scheidt die kop van "De Treffers verrast in de beker".
  Een kop met "Heerenveen" valt onder de andere regels en wordt niet slechter van een tweede club.
- **De naam van de tegenstander:** de naam in `matches.opponent` ("N.E.C.", "ADO Den Haag", "Almere City FC") hoort bij de namen die het filter voor die club kent.
  Dat verband staat op één plek: `otherClubGroups` in [`src/relevance-terms.ts`](src/relevance-terms.ts), met de namen van één club bij elkaar.
  De naam uit de wedstrijd, of die naam zonder FC, SC, VV, SV of AFC ervoor of erachter, moet een van die namen zijn.
  Dan telt elke naam van de groep: "ADO beleeft frustrerende avond" noemt ADO Den Haag.
  Een club die naar een plaats heet, telt alleen met zijn volledige naam ("FC Twente", niet "Twente"), zodat een kop over de stad niet `relevant` wordt.
- **Een tegenstander die niet in de lijst staat:** een amateurclub in de beker telt met zijn naam uit de wedstrijd, zonder voor- of achtervoegsel.
  Bij twee woorden of meer telt de naam altijd: "Excelsior Maassluis", "Quick Boys", "De Treffers".
  De regel kijkt niet naar de bron: hij geldt voor elke feed op `club`, en een bron kiest geen eigen clubs.
  Een wedstrijd van meer dagen, zoals "1–3 december 2026" bij de beker, telt met de eerste dag die de importer bewaart.
  Bij één woord telt hij ook ("IJsselmeervogels", "ASWH"), tenzij het een gewoon woord is (`ordinaryClubWords`: Quick, Victoria en dergelijke) of alleen een voorvoegsel ("AFC").
  Komt een club vaak voor in een kop die er niet over gaat, zet hem dan in `ordinaryClubWords`, of zijn volledige naam in `otherClubGroups`.

### Een feed op `club` zetten

De kolom `feeds.filter` is `none` of `club`.
Een feed die alleen over de club gaat, zoals die van de Leeuwarder Courant over sc Heerenveen en die van Voetbal International, blijft op `none`: elk bericht is dan `relevant`.
Zet je een feed die over meer gaat op `club`, dan beoordeelt de importer elke kop.
Er is geen scherm voor; gebruik phpMyAdmin op de host, of lokaal `docker compose exec mariadb mariadb fansite`:

```sql
UPDATE feeds SET filter = 'club' WHERE url = 'https://www.voorbeeld.nl/sport/rss/';
```

De volgende run beoordeelt alle berichten van de feed, ook die we al hadden, en schrijft de aantallen in het logboek.
Zet je hem terug op `none`, dan worden ze weer allemaal `relevant`.
Een bericht dat een redacteur verborg, houdt zijn waarde (zie _Wat de adapter bewaart_).
De seed laat `filter` met rust, dus een nieuwe seed zet de waarde niet terug.
Een feed in `realSources` die over meer gaat dan de club, begint op `club`: de seed zet de waarde alleen als hij de feed in het register zet.
Dat zijn nu de sportfeed van de Leeuwarder Courant (zie _De sportfeed van de Leeuwarder Courant_), de feed van Omrop Fryslân (zie _De regionale feed van Omrop Fryslân_), de voetbalfeed van NOS (zie _De voetbalfeed van NOS_), die van het Algemeen Dagblad (zie _De voetbalfeed van het Algemeen Dagblad_), die van De Gelderlander (zie _De sportfeed van De Gelderlander_), die van ESPN (zie _De feeds van ESPN NL_), de sportfeed van Rijnmond (zie _De sportfeed van Rijnmond_), de sportfeed van RTV Noord en de FC Groningen-feed van OOG Groningen (zie _De feeds van RTV Noord en OOG Groningen_), de sportfeed van L1 Nieuws (zie _De sportfeed van L1 Nieuws_), de sport- en voetbalfeeds van de andere dagbladen van Mediahuis en de sportfeed van De Flevopost (zie _De dagbladen van Mediahuis_), de sportfeeds van de kranten van DPG Media (zie _De kranten van DPG Media_) en de algemene feed van het Nederlands Dagblad.

### De sportfeed van de Leeuwarder Courant

De feed `https://www.lc.nl/sport/rss/` gaat over de hele sportrubriek van de krant, en dezelfde bron heeft ook de feed over sc Heerenveen.
De seed zet hem op `club`; de feed over de club blijft op `none`.
Hij heeft dezelfde opbouw als die van de club (zie _De velden van de feed van de Leeuwarder Courant_), en `<premium>` telt ook hier als betaalmuur.
Een bericht dat in beide feeds staat, is één rij, en blijft `relevant`: een feed op `club` beoordeelt een bericht niet opnieuw als het bij een feed op `none` van dezelfde bron hoort (zie _We volgen de sportfeed van de Leeuwarder Courant ook_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/)).
Een run van 17 november 2026 las 50 berichten: 10 `relevant`, 2 `doubtful` en 38 `irrelevant`.
De sportfeed brengt berichten over mensen van de club die de krant buiten zijn clubrubriek zet, zoals het artikel over Foppe de Haan als bondscoach van Tuvalu; daarom staan Foppe de Haan, Riemer van der Velde, Martin Koopman en de hoofdtrainers sinds 1990/91 op de lijst met namen.

### De uitkomst bekijken

Het verslag van de run en het logboek hebben per feed de aantallen (zie _Het logboek_).
Om de koppen zelf te zien:

```sql
SELECT relevance, COUNT(*) FROM items WHERE feed_id = (SELECT id FROM feeds WHERE url = '...') GROUP BY relevance;
SELECT title, url FROM items WHERE relevance = 'doubtful' ORDER BY published_at DESC LIMIT 50;
```

Of kijk in `/beheer/berichten` (zoek op een deel van de kop).

### Een naam toevoegen

De lijst met namen van spelers en staf en de lijst met voetbalwoorden staan in één bestand, [`src/relevance-terms.ts`](src/relevance-terms.ts).
Bovenaan staat wie ze bijhoudt, wanneer ze voor het laatst zijn nagekeken en wat erop hoort.
Zo voeg je er een toe:

1. Schrijf de term in kleine letters zonder accenten, met een spatie tussen de woorden: `'nolhan courtens'`, niet `'Nolhan Courtens'`.
   Een test controleert dat.
2. Zet van een persoon de volledige naam in `clubPeople`, en de achternaam erbij in `clubSurnames`.
   Een volledige naam maakt een kop `relevant`; een achternaam alleen maakt hem `doubtful`, en `relevant` met "Heerenveen", met een voetbalwoord of met een tweede achternaam van de club.
   Is de achternaam ook een gewoon woord, zoals Proper of Zaal, zet dan alleen de volledige naam op de lijst.
   Laat een kop zien dat ook een bekende ander die achternaam draagt, in het voetbal of in een andere sport, zet hem dan ook in `sharedSurnames`.
   Een voetbalwoord is dan niet meer genoeg om de kop `relevant` te maken.
   Is die ander vaak in het nieuws, zet de volledige naam dan ook in `namesakePeople`.
   In een kop met die naam telt geen achternaam van de club.
   Een nieuw woord uit darts komt in `dartsWords`.
   Ook een speler die vertrok mag erop; berichten over hem lezen we graag.
   Iemand die zo bij de club hoort dat elke kop over hem erop thuishoort, zoals Abe Lenstra, Foppe de Haan en Riemer van der Velde, staat in `clubLegends`: alleen de volledige naam, zonder achternaam.
3. Pas bovenaan de datum van de laatste controle aan.
4. Voeg in [`src/relevance.test.ts`](src/relevance.test.ts) een kop toe die de uitkomst laat zien.

De volgende run past de nieuwe lijst toe op alle berichten van feeds met `club`.

### Friese woorden

Omrop Fryslân schrijft veel in het Fries, en daarin heet de club "Hearrenfean".
`clubNames` in [`src/relevance-terms.ts`](src/relevance-terms.ts) heeft "heerenveen" en "hearrenfean", en ze tellen hetzelfde: na "sc", naast een voetbalwoord en alleen.
Een kop mag allebei de schrijfwijzen hebben.
Het bijvoeglijk naamwoord "Feanster" staat er niet in: het is de naam van de club niet, net als "Heerenveense", en maakt een kop dus niet `relevant`.
De Friese voetbalwoorden staan in `frisianFootballWords`, na de Nederlandse in `footballWords`.
Ze werken hetzelfde: een kop met "Heerenveen" of "Hearrenfean" en zo'n woord is `relevant`.
Een woord dat Nederlands en Fries hetzelfde schrijven, zoals "wint", staat alleen in `footballWords`.

Zo voeg je een Fries woord toe:

1. Zoek het woord in een echte kop, of op de Friese Wikipedia (`fy.wikipedia.org/wiki/...`), en schrijf op waar je het vond.
2. Schrijf het in kleine letters zonder accenten, in de Friese spelling: `'kompetysje'`, `'thuswedstriden'` voor "thúswedstriden", `'wun'` voor "wûn".
   Het filter zet "y" en "ij" niet om, en een test controleert de vorm.
3. Is het woord ook buiten het voetbal gewoon, zoals "ploech" of "útslach", zet het er dan niet op.
   Een kop met zo'n woord en "Hearrenfean" is `doubtful`, en een redacteur kan hem vinden.
4. Zet in [`src/relevance.test.ts`](src/relevance.test.ts) een kop in `frisianClub`, en pas de datum van de controle aan in het commentaar bij `frisianFootballWords`.

### De profclubs bijhouden

`otherClubGroups` in [`src/relevance-terms.ts`](src/relevance-terms.ts) heeft de namen van de andere profclubs van de Eredivisie en de Eerste Divisie, met de namen van één club bij elkaar.
`otherClubs` is dezelfde lijst plat.
"Heerenveen" naast zo'n naam is een wedstrijd, dus de kop is `relevant`, ook zonder voetbalwoord.
Een club zonder "Heerenveen" zegt niets.
Een club waarvan de korte naam ook een plaats is (Groningen, Utrecht, Zwolle, Emmen), staat er alleen met zijn volledige naam: "Heerenveen en Groningen" staat net zo goed in een kop over de A7.
Pas de lijst aan na de promotie en degradatie van elk seizoen (mei tot juli), en schrijf bovenaan de datum van de controle.
Zet de namen die een club in een kop heeft in één groep: de regel van de tegenstander vindt de club met de naam uit `matches` (zie _Koppen over de tegenstander_).

### De testkoppen

[`src/relevance.test.ts`](src/relevance.test.ts) heeft verzonnen koppen per regel: de club, de gemeente, de plaats, een wedstrijd van een andere club in Heerenveen, hele woorden en namen die ook een gewoon woord zijn.
Bovenin staan de koppen die de projecteigenaar beoordeelde, in twee lijsten:

- `fromTheLogs`: 25 koppen uit een quiz van 25 oktober 2026 (#267), echt uit de feeds van Omrop Fryslân, NOS en Voetbal International, of verzonnen (dat staat erbij).
  De waarde is wat `judgeRelevance` hoort te geven, niet altijd wat de projecteigenaar zei.
  Zes koppen noemt de projecteigenaar niet relevant en geeft het filter `doubtful`: een bezoeker ziet geen verschil, want beide worden verborgen.
- `knownFalsePositives`: koppen die het filter toont en de projecteigenaar liever niet wil.
  Nu is dat "Man wint loterij in Heerenveen", met de waarde `relevant`.
  Verandert de regel, dan verandert deze test mee.

Een kop erbij zetten gaat zo:

1. Zet `['de kop', 'relevant' | 'doubtful' | 'irrelevant']` in `fromTheLogs`, met de kop zoals de bron hem schreef en de waarde die het filter hoort te geven.
   Zet een kop in `knownFalsePositives` als het filter de kop toont en de projecteigenaar dat niet wil, en schrijf in een commentaar waarom we dat accepteren.
2. Draai `pnpm --filter importer test`.
   Geeft het filter een andere waarde, dan staat de kop in de melding van de test.
3. Past de kop niet bij de regels of de lijsten, verander die dan niet in dezelfde pull request: leg het de projecteigenaar voor, en schrijf een besluit in `docs/beslissingen/importer/`.

## De regionale feed van Omrop Fryslân

Omrop Fryslân is een bron met de feed `https://www.omropfryslan.nl/rss/index.xml`, het regionieuws van Friesland.
De club is er een klein deel van, dus de feed staat in de seed op `club`.
De adapter leest hem zonder aanpassing: RSS 2.0, tijden met een zone, geen teken voor een betaalmuur.
Een run van 25 oktober 2026 bewaarde alle 50 berichten, en het filter vond er 2 `relevant`, 4 `doubtful` en 44 `irrelevant`.
Na de run veranderden de regels (zie _Een volledige naam is genoeg, en "wint" en "verliest" zijn voetbalwoorden_ in `docs/beslissingen/importer/`), en dezelfde 50 koppen geven nu 4, 2 en 44 (zie [`docs/bronnen.md`](../../docs/bronnen.md)).
De Friese schrijfwijze en de Friese voetbalwoorden (#270) veranderden daar niets aan, want de feed had op die dag geen Friestalige kop over de club.
De test in `src/import-feeds.test.ts` ("importing a regional feed, the way the register has it") leest een verzonnen feed in deze vorm, [`src/fixtures/regional-sample.xml`](src/fixtures/regional-sample.xml), via de bron zoals de seed hem in het register zet.
De fixture heeft per bericht ook een intro, een categorie en een foto, om te laten zien dat de adapter ze niet bewaart.

## De voetbalfeed van NOS

NOS is een bron met de feed `https://feeds.nos.nl/nosvoetbal`, het voetbalnieuws van NOS.
De club is er een klein deel van, dus de feed staat in de seed op `club`.
De adapter leest hem zonder aanpassing: RSS 2.0, tijden met een zone, geen teken voor een betaalmuur.
Een run van 26 oktober 2026 bewaarde alle 20 berichten, en het filter vond er 1 `relevant`, 0 `doubtful` en 19 `irrelevant` (zie [`docs/bronnen.md`](../../docs/bronnen.md)).
Elk bericht in de feed heeft een beschrijving met HTML en een afbeelding.
De adapter leest ze niet en de database heeft er geen kolom voor, dus ze worden niet bewaard of getoond.
De test in `src/import-feeds.test.ts` ("importing the football feed of NOS, the way the register has it") leest een verzonnen feed in deze vorm, [`src/fixtures/nos-sample.xml`](src/fixtures/nos-sample.xml), via de bron zoals de seed hem in het register zet.
De fixture heeft ook een samenvatting van de speelronde die de club alleen in de beschrijving noemt: het filter kijkt alleen naar de kop, dus die is `irrelevant`.

## De voetbalfeed van het Algemeen Dagblad

Het Algemeen Dagblad is een bron met de feed `https://www.ad.nl/voetbal/rss.xml`, het voetbalnieuws van de krant.
De club is er een klein deel van, dus de feed staat in de seed op `club`.
De feed is RSS 2.0, met tijden in GMT en een `guid` die de link is.
Een deel van de berichten staat achter de betaalmuur, en de feed zegt dat zelf met `<dpp:paid>` (zie _Wat de adapter bewaart_).
Een run van 26 oktober 2026 bewaarde alle 30 berichten, en het filter vond er 1 `relevant`, 0 `doubtful` en 29 `irrelevant`.
De adapter herkende 11 berichten als betaalmuur (zie [`docs/bronnen.md`](../../docs/bronnen.md)).
Elk bericht in de feed heeft een beschrijving, een auteur, een `media:content` en een `media:thumbnail`.
De adapter leest ze niet en de database heeft er geen kolom voor, dus ze worden niet bewaard of getoond.
De test in `src/import-feeds.test.ts` ("importing the football feed of the Algemeen Dagblad, the way the register has it") leest een verzonnen feed in deze vorm, [`src/fixtures/ad-sample.xml`](src/fixtures/ad-sample.xml), via de bron zoals de seed hem in het register zet.
De fixture heeft ook een bericht zonder `dpp:paid` en een bericht dat de club alleen in de beschrijving noemt: het filter kijkt alleen naar de kop, dus dat is `irrelevant`.
De test van de adapter zelf ("the paywall of the Algemeen Dagblad and De Gelderlander", in `src/read-feed.test.ts`) laat zien dat een ander voorvoegsel voor hetzelfde adres ook werkt.

## De feeds van ESPN NL

ESPN NL is een bron met twee feeds, `https://www.espn.nl/espn/rss/soccer/news` en `https://www.espn.nl/espn/rss/news`, het voetbalnieuws en het algemene nieuws van de sportzender ESPN.
De voetbalfeed heeft 25 berichten die ESPN kiest en miste op 18 november 2026 een bericht over de club; de algemene feed heeft er ongeveer 70 over zes dagen, en een paar over andere sporten.
De voetbalfeed heeft op zijn beurt berichten die de algemene feed niet heeft, dus we lezen ze allebei.
De club is er een klein deel van, dus beide feeds staan in de seed op `club`; het filter kijkt naar de kop en houdt de andere sporten weg.
Een bericht in beide feeds heeft dezelfde link en wordt één keer bewaard.
De feed schrijft de tijden met de zone `EST`, bijvoorbeeld `Mon, 26 Oct 2026 11:26:08 EST`, maar het is de Nederlandse tijd, met zomer- en wintertijd (zie [`docs/bronnen.md`](../../docs/bronnen.md) voor hoe we dat hebben vastgesteld).
De adapter heeft daarom per domein een regel, `timeRules` in [`src/read-feed.ts`](src/read-feed.ts): voor `www.espn.nl` geldt `EST` als `Europe/Amsterdam`.
De regel geldt voor deze bron alleen.
In elke andere feed is `EST` geen zone die we lezen, dus daar geldt het moment waarop we het bericht voor het eerst zagen.
In de nacht van het einde van de zomertijd staat 02:00 tot 03:00 twee keer op de klok; de adapter neemt de eerste.
In de nacht van het begin ervan bestaat 02:00 tot 03:00 niet; de adapter leest die tijd als de tijd na de sprong.

De tijd in de feed is geen moment van publicatie: ESPN zet hem vooruit als het een bericht aanpast.
Daarom bewaart de importer van een bekend bericht van `www.espn.nl` de vroegste van twee tijden: de bewaarde en die uit de feed (`earliestTimeSources` in [`src/read-feed.ts`](src/read-feed.ts)).
Ook de twee feeds geven voor hetzelfde artikel vaak een andere tijd, en de volgorde waarin ze aan de beurt komen maakt niet uit.
Kop, link en relevantie volgen de feed, en een nieuw bericht krijgt de tijd uit de feed.
Elke andere bron krijgt nog steeds de tijd uit haar feed, ook een latere, zoals een liveblog dat een verslag wordt.
De migratie `0126_keep_espn_first_seen_time` zette berichten die al verschoven waren terug op het moment waarop de importer ze voor het eerst zag.
Een run van 26 oktober 2026 bewaarde alle 25 berichten, en het filter vond er 1 `relevant`, 0 `doubtful` en 24 `irrelevant`.
Elk bericht in de feed heeft een beschrijving en een auteur, en de feed heeft een logo.
De adapter leest ze niet en de database heeft er geen kolom voor, dus ze worden niet bewaard of getoond.
De test in `src/import-feeds.test.ts` ("importing the feeds of ESPN NL, the way the register has it") leest een verzonnen feed in deze vorm, [`src/fixtures/espn-sample.xml`](src/fixtures/espn-sample.xml), via de bron zoals de seed hem in het register zet.
De fixture heeft berichten van vlak vóór en vlak na het einde van de zomertijd op 25 oktober 2026, een bericht met een tijd die geen tijd is, en een samenvatting die de club alleen in de beschrijving noemt.
De tests van de regel zelf staan in `src/read-feed.test.ts`.

## De sportfeed van De Gelderlander

De Gelderlander is een bron met de feed `https://www.gelderlander.nl/sport/rss.xml`, het sportnieuws van de regionale krant.
Een feed van de hele krant bestaat niet.
De club is er een klein deel van, dus de feed staat in de seed op `club`.
De krant staat dicht bij N.E.C., Go Ahead Eagles en De Treffers (Groesbeek, bij Nijmegen): rond een wedstrijd tegen een van hen telt een kop over de tegenstander mee (zie _Het relevantiefilter_), en daarbuiten alleen een kop over sc Heerenveen.
Dat is de regel van de tegenstander, die voor elke feed op `club` geldt en niet per bron is; er is geen lijst met clubs bij de krant.
De feed is RSS 2.0, met tijden in GMT en een `guid` die de link is.
De krant is van DPG Media, net als het Algemeen Dagblad, en de feed markeert een bericht achter de betaalmuur op dezelfde manier, met `<dpp:paid>` (zie _Wat de adapter bewaart_).
De adapter heeft daar geen nieuwe regel voor: het domein `www.gelderlander.nl` staat bij het adres van de naamruimte in `paywallNamespaces`.
Een run van 1 november 2026 bewaarde alle 30 berichten, en het filter vond er 2 `relevant`, 0 `doubtful` en 28 `irrelevant`.
De adapter herkende 9 berichten als betaalmuur (zie [`docs/bronnen.md`](../../docs/bronnen.md)).
De koppen over Thialf en over de ijshockeyclub Nijmegen Devils zijn `irrelevant`: ze noemen geen club uit de lijsten, en Nijmegen Devils is niet N.E.C.
Elk bericht in de feed heeft een beschrijving, een auteur, een `media:content` en een `media:thumbnail`, en de feed heeft een logo.
De adapter leest ze niet en de database heeft er geen kolom voor, dus ze worden niet bewaard of getoond.
De test in `src/import-feeds.test.ts` ("importing the sport feed of De Gelderlander, the way the register has it") leest een verzonnen feed in deze vorm, [`src/fixtures/gelderlander-sample.xml`](src/fixtures/gelderlander-sample.xml), via de bron zoals de seed hem in het register zet.
De fixture heeft koppen over N.E.C. en Go Ahead Eagles, over Thialf en Nijmegen Devils en over een andere club, een kop over de club, en een bericht zonder `dpp:paid`.
De test geeft de feed een wedstrijd tegen N.E.C. en dan een tegen Go Ahead Eagles, en laat zien dat alleen de kop over die tegenstander rond de wedstrijd `relevant` wordt.
Een tweede reeks tests ("around the cup match against De Treffers on 1 December 2026") gebruikt een eigen verzonnen feed met koppen op de randen van het venster, 27 en 28 november en 4 en 5 december, bij een bekerwedstrijd tegen De Treffers op 1 december 2026.
Ze laten zien dat de koppen van 28 november tot en met 4 december `relevant` zijn, dat dezelfde koppen zonder de wedstrijd `irrelevant` zijn, en dat "De treffers van Napoli, Koopmeiners en Lang" `irrelevant` blijft, ook in het venster.

## De sportfeed van Rijnmond

Rijnmond is een bron met de feed `https://www.rijnmond.nl/rss/sport.xml`, het sportnieuws van de regionale omroep van Rotterdam.
De feed is RSS 2.0, met 50 berichten en tijden in GMT, en heeft geen betaalmuur; de adapter leest hem zonder aanpassing.
Het regionieuws van Rijnmond staat niet in het register (zie [`docs/bronnen.md`](../../docs/bronnen.md)).
Bijna geen kop gaat over sc Heerenveen: de feed gaat vooral over Feyenoord, en verder over Sparta en Excelsior.
De seed zet de feed op `club`, en de bron telt door de regel van de tegenstander: een kop over Feyenoord, Sparta of Excelsior is `relevant` vanaf de dag nadat beide clubs hun vorige wedstrijd speelden tot 3 dagen na een wedstrijd tegen die club (zie _Het relevantiefilter_).
"Sparta Praag" is een andere club dan Sparta Rotterdam: de zinnen in `namesakeClubs` in [`src/relevance-terms.ts`](src/relevance-terms.ts) laat de regel eerst weg.
Een run van 1 november 2026 bewaarde alle 50 berichten, en het filter vond er 0 `relevant`, 0 `doubtful` en 50 `irrelevant`, want er was geen wedstrijd tegen een Rotterdamse club in de buurt.
Elk bericht heeft een beschrijving, een auteur en een afbeelding; de adapter leest ze niet en de database heeft er geen kolom voor, dus ze worden niet bewaard of getoond.
De test in `src/import-feeds.test.ts` ("importing the sports feed of Rijnmond, the way the register has it") leest een verzonnen feed in deze vorm, [`src/fixtures/rijnmond-sample.xml`](src/fixtures/rijnmond-sample.xml), met proefwedstrijden tegen Feyenoord, Sparta Rotterdam en Excelsior Rotterdam.
De tests van de regel zelf staan in `src/relevance.test.ts`.

## De feeds van RTV Noord en OOG Groningen

RTV Noord is een bron met de feed `https://www.rtvnoord.nl/rss/sport.xml`, het sportnieuws van de regionale omroep van Groningen en Drenthe.
OOG Groningen, de lokale omroep van de stad, heeft twee feeds: `https://www.oogtv.nl/tag/sc-heerenveen/feed/` en `https://www.oogtv.nl/tag/fc-groningen/feed/`.
Alle drie zijn RSS 2.0 met tijden in GMT of `+0000`, en geen heeft een betaalmuur; de adapter leest ze zonder aanpassing, op één regel na: de links van OOG hebben `utm_`-tags, en `parseLink` in [`src/read-feed.ts`](src/read-feed.ts) haalt ze van elke link af.
De feed van sc Heerenveen van OOG gaat helemaal over de club en staat als gewone feed in de seed.
De sportfeed van RTV Noord en de feed van FC Groningen van OOG gaan vooral over FC Groningen; de seed zet ze op `club`, en ze tellen door de regel van de tegenstander: een kop over FC Groningen is `relevant` vanaf de dag nadat beide clubs hun vorige wedstrijd speelden tot 3 dagen na een wedstrijd tegen hen (zie _Het relevantiefilter_).
Een kop over schaatsen in Heerenveen krijgt de waarde `doubtful` en wordt dus niet getoond.
Een run van 9 november 2026 bewaarde 50 berichten van RTV Noord (0 `relevant`, 50 `irrelevant`), 10 van de feed van sc Heerenveen van OOG (10 `relevant`) en 10 van de feed van FC Groningen van OOG (10 `irrelevant`), want er was geen wedstrijd tegen FC Groningen in de buurt.
Elk bericht heeft een beschrijving en een afbeelding of een auteur; de adapter leest ze niet en de database heeft er geen kolom voor, dus ze worden niet bewaard of getoond.
De tests in `src/import-feeds.test.ts` ("importing RTV Noord and OOG Groningen, the way the register has them") lezen verzonnen feeds in deze vorm, [`src/fixtures/rtv-noord-sample.xml`](src/fixtures/rtv-noord-sample.xml), [`src/fixtures/oog-groningen-sample.xml`](src/fixtures/oog-groningen-sample.xml) en [`src/fixtures/oog-groningen-club-sample.xml`](src/fixtures/oog-groningen-club-sample.xml), met een proefwedstrijd tegen FC Groningen.

## De sportfeed van L1 Nieuws

L1 Nieuws is een bron met de feed `https://www.l1nieuws.nl/rss/sport.xml`, het sportnieuws van de regionale omroep van Limburg (#1705).
De bron heet op de site "L1 Nieuws.nl", zoals de voorwaarden van L1 vragen.
De feed is RSS 2.0, met 50 berichten en tijden in GMT, en heeft geen betaalmuur; de adapter leest hem zonder aanpassing.
Bijna geen kop gaat over sc Heerenveen.
De seed zet de feed op `club`, dus de site toont alleen een kop over de club, en rond een wedstrijd een kop over de tegenstander (zie _Het relevantiefilter_).
Een run van 27 november 2026 bewaarde alle 50 berichten, en het filter vond er 1 `relevant`, 0 `doubtful` en 49 `irrelevant` (zie [`docs/bronnen.md`](../../docs/bronnen.md)).
Elk bericht heeft een beschrijving en een afbeelding (`enclosure`); de adapter leest ze niet en de database heeft er geen kolom voor, dus ze worden niet bewaard of getoond.
De test in `src/import-feeds.test.ts` ("importing the sports feed of L1 Nieuws, the way the register has it") leest een verzonnen feed in deze vorm, [`src/fixtures/l1-nieuws-sample.xml`](src/fixtures/l1-nieuws-sample.xml).

## De dagbladen van Mediahuis

Het Dagblad van het Noorden, het Friesch Dagblad, De Limburger, het Noordhollands Dagblad, De Gooi- en Eemlander, het Haarlems Dagblad, het Leidsch Dagblad en de IJmuider Courant hebben dezelfde opbouw als de Leeuwarder Courant, net als de sportfeeds van De Telegraaf (zie _De velden van de feed van de Leeuwarder Courant_).
De adapter leest ze zonder aanpassing, en `<premium>` telt bij elke krant als betaalmuur.
Een feed over alleen de club bestaat niet; alleen de sport- en voetbalfeeds, met het filter `club` in de seed (`/sport/rss/`, `/sport/voetbal/rss/`, en de rubriek van FC Groningen of AZ).
Een rubriek die niet bestaat, geeft een 404 met een lege RSS-tekst: de fetcher meldt dat als fout (`http-status`), dus de feed bewaart niets en de gezondheid laat de fout zien.
Een run van 18 november 2026 las 16 feeds van 10 kranten: 720 berichten, waarvan er 4 bij de kranten van het noorden en AZ `relevant` of `doubtful` waren; zie [`docs/bronnen.md`](../../docs/bronnen.md) voor de cijfers per feed.
De Flevopost (Mediahuis Noord) heeft dezelfde opbouw, zonder `<premium>`, en staat met `/sport/rss/` in de seed.
Geen artikelcode stond bij twee kranten, maar de kranten delen wel artikelen met dezelfde kop.
Alle elf kranten van Mediahuis, ook de Leeuwarder Courant en De Telegraaf, staan daarom in `threadRules` met een sleutel uit de kop en de dag, en hebben `publisher` `mediahuis` (zie _Versies van een verhaal_ en _Mediahuis krijgt één uitgever, met een sleutel uit de kop en de dag_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/)).
De tests in `src/import-feeds.test.ts` ("importing the dailies of Mediahuis, the way the register has them") lezen een verzonnen feed in deze vorm, [`src/fixtures/mediahuis-sport-sample.xml`](src/fixtures/mediahuis-sport-sample.xml).

## De kranten van DPG Media

De zes regionale kranten (De Stentor, het Brabants Dagblad, Tubantia, het Eindhovens Dagblad, BN DeStem en de PZC), de Volkskrant, Trouw en Het Parool hebben dezelfde opbouw als het Algemeen Dagblad en De Gelderlander (zie _De voetbalfeed van het Algemeen Dagblad_ en _De sportfeed van De Gelderlander_).
Elke feed is `/sport/rss.xml` van de krant, met het filter `club` in de seed.
De regionale kranten hebben `<dpp:paid>`; de adapter kent hun domein bij `paywallNamespaces`.
De Volkskrant, Trouw en Het Parool hebben het element niet, dus ze staan niet in `paywallNamespaces` en hun berichten zijn nooit betaalmuur.
Alle negen staan in `threadRules`, en hebben `publisher` `dpg-media`.
De gevolgde clubs (`followedClubs`) zijn: De Stentor PEC Zwolle en Go Ahead Eagles; het Brabants Dagblad NAC Breda, Willem II, RKC Waalwijk, FC Den Bosch en TOP Oss; Tubantia FC Twente en Heracles Almelo; het Eindhovens Dagblad PSV, Jong PSV, FC Eindhoven en Helmond Sport; BN DeStem NAC Breda.
De PZC volgt geen club, en de landelijke kranten ook niet.
Het Nederlands Dagblad (`/sport/rss`) is de algemene feed van de krant, met het filter `club`, en heeft geen regel: de tijden met `Z` worden als UTC gelezen.
Een run van 18 november 2026 bewaarde 30 of 31 berichten per regionale krant, 38 van de Volkskrant, 35 van Trouw, 41 van Het Parool en 50 van het Nederlands Dagblad; geen enkel bericht was `relevant` of `doubtful`.
Zie [`docs/bronnen.md`](../../docs/bronnen.md) voor de cijfers per feed, en _We nemen de DPG-kranten met een sportfeed, NRC niet, en we geven ze één uitgever_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).
De tests in `src/import-feeds.test.ts` ("importing the dailies of DPG Media, the way the register has them") lezen een verzonnen feed in deze vorm, [`src/fixtures/dpg-regional-sample.xml`](src/fixtures/dpg-regional-sample.xml).

## De velden van de feed van de Leeuwarder Courant

De feed `https://www.lc.nl/sport/sc-heerenveen/rss/` is RSS 2.0, met 50 berichten.
De lijst hieronder komt uit de opname van 22 oktober 2026.
Wat de adapter van elk veld verwacht, staat in [`src/read-feed.ts`](src/read-feed.ts); de opname in [`src/fixtures/lc-sc-heerenveen.xml`](src/fixtures/lc-sc-heerenveen.xml) bevat alleen de velden die we lezen.

Per bericht (`<item>`):

| Element                                     | Wat het is                                                      | Wat we ermee doen                                                                          |
| ------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `title`                                     | De kop, in CDATA                                                | We lezen hem: de kop in `items.title`, als tekst                                           |
| `link`                                      | Het adres van het artikel                                       | We lezen het: `items.url`                                                                  |
| `guid` (met `isPermaLink="false"`)          | Een vaste code per bericht, zoals `Kordiam-…` of `sportify-…`   | We lezen hem: de sleutel in `items.item_key`; het attribuut gebruiken we niet              |
| `pubDate`                                   | De tijd van publicatie, als RFC 822 in GMT                      | We lezen hem: `items.published_at`, in UTC                                                 |
| `premium`                                   | `true` of `false`: of het bericht achter de betaalmuur staat    | We lezen hem: `items.paywalled`; een eigen element van de krant, dat `feedsmith` niet kent |
| `description`                               | Een korte tekst bij het bericht, in CDATA                       | We lezen hem niet: een intro bewaren we alleen met toestemming                             |
| `enclosure`, `media:content`, `media:title` | De afbeelding en het onderschrift, met de naam van de fotograaf | We lezen ze niet: een afbeelding bewaren we alleen met toestemming                         |
| `dc:creator`                                | De auteur                                                       | We lezen hem niet: een auteur bewaren we niet                                              |
| `category`                                  | De rubriek, zoals `SC Heerenveen`, `Sport` of `Columns`         | We lezen hem niet: een categorie bewaren we niet                                           |
| `atom:updated`                              | De tijd van de laatste wijziging van het bericht                | We lezen hem niet: we gebruiken de tijd van publicatie                                     |
| `atom:link`                                 | Dezelfde link nog een keer                                      | We lezen hem niet: we hebben `link`                                                        |

Niet elk bericht heeft elk veld; `title`, `link`, `guid`, `pubDate` en `premium` stonden in alle 50.
Van de gegevens van de feed zelf (`channel`) gebruiken we niets: de titel, de beschrijving, het logo, de taal en `lastBuildDate`.

Wat de bron er verder bij doet:

- De feed stuurt geen `ETag` of `Last-Modified`, dus een voorwaardelijk verzoek bespaart bij deze bron niets.
- De bron zet cookies bij het antwoord. De fetcher bewaart en stuurt geen cookies.

Let op: wijzigt de krant het element `premium`, bijvoorbeeld de naam, dan staat elk nieuw bericht als "niet achter de betaalmuur" in de database.
De adapter waarschuwt daar nu niet voor.

## De velden van de feed van Voetbal International

De feed `https://www.vi.nl/feed/news.xml?tag=sc-heerenveen` is RSS 2.0, met 24 berichten.
De lijst hieronder komt uit de opname van 23 oktober 2026.
De opname in [`src/fixtures/vi-sc-heerenveen.xml`](src/fixtures/vi-sc-heerenveen.xml) bevat alleen de velden die we lezen, met berichten onder `/nieuws/`, `/pro/` en `/video/`.

Per bericht (`<item>`):

| Element                                         | Wat het is                                                         | Wat we ermee doen                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `title`                                         | De kop, in CDATA                                                   | We lezen hem: de kop in `items.title`, als tekst                                   |
| `link`                                          | Het adres van het artikel, onder `/nieuws/`, `/pro/` of `/video/`  | We lezen het: `items.url`                                                          |
| `guid` (met `isPermaLink="false"`)              | Een vaste code per bericht, zoals `www.vi.nl-news-2149501`         | We lezen hem: de sleutel in `items.item_key`; het attribuut gebruiken we niet      |
| `pubDate`                                       | De tijd van publicatie, als RFC 822 met een zone (`+0200`)         | We lezen hem: `items.published_at`, in UTC                                         |
| `category` met `domain="https://www.vi.nl/pro"` | Het teken dat het bericht achter de betaalmuur staat (tekst `PRO`) | We lezen alleen of hij er is: `items.paywalled`; de categorie zelf bewaren we niet |
| andere `category`'s                             | De club, spelers en competitie van het bericht                     | We lezen ze niet: een categorie bewaren we niet                                    |
| `description`                                   | Een intro van het bericht, in CDATA                                | We lezen hem niet: een intro bewaren we alleen met toestemming                     |
| `enclosure`                                     | De afbeelding                                                      | We lezen hem niet: een afbeelding bewaren we alleen met toestemming                |
| `author`                                        | `info@vi.nl (Voetbal International)`, voor elk bericht hetzelfde   | We lezen hem niet: een auteur bewaren we niet                                      |
| `comments`                                      | Het adres van de reacties                                          | We lezen hem niet                                                                  |

Niet elk bericht heeft elke categorie; `title`, `link`, `guid` en `pubDate` stonden in alle 24.
Van de gegevens van de feed zelf (`channel`) gebruiken we niets.

Wat de bron er verder bij doet:

- De feed stuurt geen `ETag` of `Last-Modified`, dus een voorwaardelijk verzoek bespaart bij deze bron niets.
- De bron zet een cookie (`experimentGroup`) bij het antwoord.
  De fetcher bewaart en stuurt geen cookies.
- De feed heeft ook berichten die de club maar kort noemen, zoals "Rondje Eredivisie".
  Een filter daarvoor komt met het relevantiefilter (#74).

Let op: verandert VI de categorie of het domein ervan, dan staat elk nieuw bericht als "niet achter de betaalmuur" in de database.
De adapter waarschuwt daar nu niet voor.

## De fetcher

De fetcher noemt zich `scHeerenveenFansite/<versie> (+https://github.com/VincentSmedinga/sc-heerenveen-fansite)`, met de versie uit de `package.json` in de root.
Een bron ziet zo wie er komt, en kan ons weren met `robots.txt`.
Hij doet zich niet voor als browser en stuurt nooit cookies, ook niet als een site er een zet.
Hij gebruikt `fetch` en een `Agent` van `undici`, de bibliotheek onder de `fetch` van Node.
Met de `Agent` controleert hij het adres waarmee hij verbindt.

Bij elk verzoek geldt:

- De fetcher leest eerst de `robots.txt` van de host, volgens [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309), met dezelfde user agent.
  Hij volgt de regels voor `scHeerenveenFansite`, of anders die voor `*`.
  Staat de URL op `Disallow`, dan vraagt hij er niet om.
- Geeft `robots.txt` een 4xx, dan mag alles.
  Een 429 is daarop de uitzondering: dat telt als niet te lezen.
- Is `robots.txt` niet te lezen, door een 429, een 5xx, een time-out of een netwerkfout, dan haalt de fetcher niets van die host.
- Eén fetcher leest de `robots.txt` van een host één keer, ook als hij niet te lezen was.
  Maak daarom één fetcher per run van een opdracht, en deel hem tussen de adapters.
- Geef je de fetcher een opslag (de optie `robots`), dan kijkt hij daar eerst, en bewaart hij er de regels die hij las.
  De import bewaart ze zo 24 uur in de database (zie _robots.txt bewaren_).
- Geeft de adapter de `ETag` en `Last-Modified` van de vorige keer mee, dan vraagt de fetcher met `If-None-Match` en `If-Modified-Since`.
- De fetcher volgt hoogstens 5 doorverwijzingen, alleen naar `http` en `https`.
  Bij elke stap leest hij de `robots.txt` van de nieuwe host en toetst hij de URL ertegen.
- Een verzoek stopt na 15 seconden, ook het verzoek om `robots.txt` en dat om een doorverwijzing.
  Een antwoord groter dan 5 MB leest de fetcher niet verder, ook niet na het uitpakken.
- De fetcher probeert het nooit opnieuw.
- De fetcher verbindt alleen met een adres op het openbare internet.
  Hij weigert loopback (`localhost`, `127.0.0.1`, `::1`), privé (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7`), link-local (`169.254.0.0/16`, `fe80::/10`), gedeeld (`100.64.0.0/10`), niet gespecificeerd (`0.0.0.0`, `::`), multicast en gereserveerd.
  Een IPv4-adres in IPv6-vorm, zoals `::ffff:127.0.0.1`, weigert hij altijd.
  De hele lijst staat in [`src/address-check.ts`](src/address-check.ts).
- Hij controleert het adres waarmee hij echt verbindt: het adres in de URL, of elk adres van de naam op het moment van verbinden.
  Dat geldt ook voor `robots.txt` en voor elke doorverwijzing.
  Wijst een naam naar zo'n adres, ook als hij daarnaast naar een openbaar adres wijst, dan verbindt de fetcher niet.
  De uitkomst is dan een fout met de reden `private-address`.

## Een adapter gebruikt hem zo

```ts
import { createFetcher } from './fetcher.ts'

const fetcher = createFetcher()

const outcome = await fetcher.fetch(feed.url, { etag: feed.etag, lastModified: feed.lastModified })

switch (outcome.kind) {
  case 'fetched':
    // outcome.body (bytes), outcome.contentType, outcome.etag en outcome.lastModified voor de volgende keer
    break
  case 'not-modified':
    // Niets veranderd, er is geen inhoud.
    break
  case 'blocked-by-robots':
    // De bron wil dat we hier niet komen.
    break
  case 'wait':
    // De bron vraagt om te wachten: outcome.retryAfterSeconds (of null), outcome.status is 429 of 503.
    break
  case 'error':
    // outcome.reason en outcome.message; bij reason 'http-status' ook outcome.status.
    break
}
```

De fetcher gooit geen fout voor wat een bron doet: elke uitkomst is een waarde.
`FetchOutcome` en `ErrorReason` in [`src/fetcher.ts`](src/fetcher.ts) leggen vast welke uitkomsten en redenen er zijn, en wat erbij zit.

Twee dingen voor wie een adapter schrijft:

- Een toestemmingsscherm omzeilt de fetcher niet: hij zet geen cookies en klikt niets weg.
  Krijgt de adapter een scherm in plaats van een feed, dan meldt zij dat als fout.
  Kijk daarvoor naar `contentType` en `url`.
- De import beslist hoe lang we echt wachten na een `wait` (zie _Wachten_).

## De podcasts

Omroep Abe, Radio Camataru, De Bestuurskamer en de Sportcast zijn bronnen van het soort podcast.
De feeds van de eerste drie lezen we met dezelfde adapter als een nieuwsfeed, dus een aflevering is een item, met dezelfde velden als een bericht (zie _Wat de adapter bewaart_).
Een eigen tabel is er niet.
De Sportcast heeft een eigen lezer, voor de API van YouTube (zie _De YouTube-lezer_ hieronder).

- **Link:** de link van een aflevering is het element `link`, de pagina van de aflevering.
  De `enclosure`, het MP3-bestand, lezen we niet.
  Een aflevering zonder bruikbare `link` slaat de import over en meldt dat in het logboek; hij valt niet terug op de `enclosure`.
- **Sleutel:** de `guid`, per bron.
- **Feiten:** van een aflevering bewaart de import ook de duur in hele seconden, het seizoen en het nummer (`itunes:duration`, `itunes:season` en `itunes:episode`), als de feed ze geeft.
  Een duur van meer dan een dag, een nummer of seizoen van 0 of boven 99999, en een waarde die geen geheel getal is, telt als "niet gegeven": de aflevering blijft staan, zonder dat feit.
  De import leest dit uit elke feed, ook uit een nieuwsfeed, die ze niet heeft.
- **Niets extra:** geen artwork, beschrijving of shownotes van een aflevering, geen soort aflevering (`episodeType`) en geen adres van het MP3-bestand.
  De beschrijving van de podcast zelf staat in de seed, als tekst van de maker (zie _De beschrijving van een podcast is die van de maker_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/)); de import leest hem niet.
- **Rooster:** podcasts hebben geen rooster van zichzelf.
  Ze gaan mee in de run van elke 15 minuten, de feeds van Omroep Abe, Radio Camataru en De Bestuurskamer met de `ETag` die hun bronnen sturen, dus `pnpm run import:status` toont ze zoals de andere feeds.
  De Sportcast vraagt de API elke run opnieuw, zonder `ETag`.
- **Niet in het nieuws:** `listRecentItems` in `@fansite/db` slaat bronnen van het soort podcast over, dus afleveringen komen niet in "Laatste nieuws".

### De YouTube-lezer

De Sportcast van Omrop Fryslân (`www.youtube.com` in het register) lezen we met de YouTube Data API, omdat de podcastfeed voor ons gesloten is (zie `docs/bronnen.md`, _Sportcast, van Omrop Fryslân_).
De feed in het register is het adres van `playlistItems.list` voor de afspeellijst, zonder sleutel.
`src/read-youtube.ts` leest de antwoorden, `src/fetch-youtube.ts` doet de verzoeken, en `importYoutube` in `src/import-feeds.ts` bewaart de afleveringen met dezelfde `storeItems` als elke andere feed.
Een aflevering is een item: de sleutel is het id van de video, de link `https://www.youtube.com/watch?v=<id>`, de tijd die van de video (`videoPublishedAt`, niet de dag dat hij in de lijst kwam) en de duur uit `videos.list`.

- **De sleutel:** `YOUTUBE_API_KEY`, gecontroleerd met `parseEnv` (`@fansite/shared/youtube-env`), en in `.env.example` beschreven.
  De projecteigenaar maakt hem aan in een Google Cloud-project, beperkt hem tot de YouTube Data API v3 en zet hem in het `.env` op de host, zoals in `docs/acceptatieomgeving.md` staat.
  Hij gaat mee in de header `x-goog-api-key` (`apiKey` bij `fetcher.fetch`) en nooit in een adres, dus niet in een logregel, een foutmelding of het opgeslagen adres van de feed.
  Een redirect naar een andere host laat hem weg.
- **Zonder sleutel:** de import slaat deze bron over en zet de reden in het logboek (`YOUTUBE_API_KEY is not set, so the YouTube Data API is not read`).
  De andere bronnen lopen door.
  Dat telt niet als een mislukte run en geeft geen mail (zie _Een bron zonder sleutel is overgeslagen en geen mislukte run_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/)); `pnpm run import:status` toont de reden bij de feed.
- **Het quotum:** `playlistItems.list` en `videos.list` kosten elk 1 punt per verzoek, bij een standaardquotum van 10.000 per dag.
  Een gewone run is 2 punten: de nieuwste 50 van de lijst en hun duur.
  Een hele ronde van een lijst van zo'n 220 afleveringen is 10 punten.
- **De ronde per dag:** de eerste run na meer dan 24 uur, en een run zonder afleveringen in de database, leest de hele afspeellijst, pagina na pagina (hoogstens 40 pagina's).
  Zo verversen titel, tijd en duur van alles wat we bewaren, en verdwijnt een aflevering die niet meer in de lijst staat.
  Het tijdstip van de laatste ronde is de oudste `last_seen_at` van de afleveringen van de bron die een redacteur niet verborg.
  Een afspeellijst die leeg terugkomt, haalt niets weg: dat is eerder een fout van de API dan een lege lijst.
- **De 30 dagen:** de voorwaarden van de API eisen dat gegevens die we bewaren hoogstens 30 dagen oud zijn zonder dat we ze opnieuw ophalen of verwijderen.
  De ronde per dag houdt ze op een dag.
  We bewaren van YouTube alleen titel, link, tijd en duur, en we kopiëren de video niet.
- **Privé, verborgen of verwijderd:** een video die op privé of op verborgen (`unlisted`, alleen te zien met de link) staat of is verwijderd, komt niet als item in de database en staat in het logboek van de run onder de overgeslagen items.
  De ronde per dag haalt hem weg als we hem al hadden.
- **Een fout van de API:** een quotum dat op is (403), een sleutel die wordt geweigerd of een storing geeft de gewone foutstatus in de gezondheid van de feed, en de andere bronnen lopen door.
  Er wordt niets bewaard als één verzoek van een ronde mislukt: een halve lijst zou verwijderde afleveringen verzinnen.
- **De volgorde:** de lijst geeft de afleveringen in de volgorde van de afspeellijst.
  De import neemt aan dat de nieuwste vooraan staat, zoals bij de Sportcast; de ronde per dag leest de rest.
- **Niets van YouTube op de site:** geen miniatuur, speler of script.
  De site linkt alleen naar de pagina van de video.
- **De tests:** `src/read-youtube.test.ts` leest verzonnen antwoorden zonder database, en `src/import-youtube.test.ts` draait de import tegen een verzonnen API (`src/test-youtube.ts`) op een echte MariaDB.
  De ids, titels en de sleutel daarin zijn verzonnen, en geen test vraagt de echte API.

## Het forum

Het forum van sc Heerenveen is een bron van het soort forum.
Zijn "feed" is de lijst met discussies in de openbare API van Flarum, die de importer als gast leest: zonder inloggen, zonder sleutel, zonder cookies.
Het adres staat in de seed ([`packages/db/src/seed.ts`](../../packages/db/src/seed.ts)).
De import gebruikt voor het forum dezelfde fetcher, lock, logboek en gezondheid als voor de andere feeds, dus `pnpm run import:status` toont het forum ook.
Alleen het lezen en bewaren is anders: een bron van het soort forum gaat naar [`src/read-forum.ts`](src/read-forum.ts) in plaats van naar de lezer van RSS en Atom.

Wat de lezer van een discussie bewaart (tabel `discussions`):

- het adres, uit het adres van de feed, het id, de slug en het nummer van het laatste bericht (`https://forum.heerenveen.org/d/<id>-<titel>/<nummer>`);
  het adres opent de discussie bij het laatste bericht, en dat nummer is hoger dan het aantal berichten als er een bericht is verwijderd;
  heeft het antwoord geen bruikbaar nummer, dan is het adres dat van de discussie zelf;
  de `slug` in het antwoord begint al met het id, dus de lezer zet het id niet nog eens voor de slug;
  een link uit het antwoord vertrouwen we niet;
- de titel, als tekst;
- het aantal reacties: het aantal berichten min het openingsbericht, zoals het forum zelf telt;
- het moment van het laatste bericht;
- de schermnaam van de laatste reageerder, of niets als het forum die niet geeft.

Niets van de tekst van een bericht, geen avatars of afbeeldingen, geen e-mailadressen en geen andere gegevens van leden.
Het antwoord bevat die wel (zoals `customThumbnail` en `avatarUrl`); de lezer neemt alleen de velden hierboven.

Zo kiest de lezer de discussies:

- Het forum bepaalt wat een gast ziet.
  De importer maakt geen eigen regels voor wie wat mag zien.
- Discussies in de tags Offtopics en Sport overig laat de lezer weg.
  De lijst staat op één plek, `leftOutTags` in `src/read-forum.ts`, op slug.
- Van de rest houdt hij de vijf waarop het laatst is gereageerd.
  De lijst vraagt 30 discussies, zodat er na het weglaten van die tags genoeg overblijven.
  De lezer sorteert zelf op het laatste bericht, want een vastgezette discussie kan vooraan staan.
- Een discussie waar iets mis mee is, slaat hij over, met de reden in de uitvoer.
  Dat is een titel van meer dan 500 tekens, een schermnaam van meer dan 150, of een adres van meer dan 2048, een ontbrekende titel, een tijd zonder tijdzone, of een tag die niet in het antwoord staat.
- Is het antwoord geen JSON, of staan er discussies in en kan er geen enkele worden gelezen, dan is dat een fout.
  De vorige discussies blijven dan staan.

Na elke run staan er precies de vijf nieuwste discussies die aan de regels voldoen in `discussions`, in één transactie.
Een discussie die niet meer bij de vijf hoort, die het forum heeft verwijderd of die een gast niet meer ziet, is dus na de volgende run weg.
We bewaren geen geschiedenis van titels of schermnamen.
De regel in de uitvoer telt de nieuwe, de gewijzigde en de ongewijzigde discussies van de vijf die blijven.
Een discussie is dezelfde als het id gelijk is: het adres verandert met elk nieuw bericht, want het eindigt op het nummer van het laatste bericht.
Het forum vraagt de import nooit "is het veranderd?" (geen `ETag` of `Last-Modified`): een lege database moet na één run discussies hebben.

De fetcher hoefde niet te veranderen: hij leest elk soort antwoord als bytes, en slaat geen cookies op, dus ook de sessiecookie van de API niet.

## De wedstrijden en de stand

De import leest het programma, de uitslagen en de stand van sc Heerenveen 1 (mannen) bij de Nederlandse Wikipedia, en bewaart ze in `matches`, `standings`, `league_results`, `wikipedia_pages` en `match_imports` (zie de [README van `@fansite/db`](../../packages/db/README.md)).
Waarom Wikipedia en niet de club of een betaalde dienst, staat in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).
De gegevens vallen onder CC BY-SA 4.0, behalve de wedstrijdgegevens met de bron TheStatsAPI (zie _De wedstrijdgegevens van TheStatsAPI_).
Het gaat om de Eredivisie, de KNVB Beker en de play-offs voor de Conference League van het lopende seizoen, om de play-offs voor de Europa League van 2010/11 tot en met 2019/20 (zie _De play-offs_), om de Europa League van 2012/13 (zie _De Europa League van 2012/13_), om 133 wedstrijden van 2007/08 tot en met 2009/10 (zie _De wedstrijden van 2007/08 tot en met 2009/10_) en om de vier wedstrijden van de nacompetitie van 1993 (zie _De nacompetitie van 1992/93_).
Een seizoen begint op 1 juli en heet `2026/27`.
Een afgelopen seizoen leest een aparte opdracht, eenmalig (zie _Een afgelopen seizoen_).
Het seizoen dat net voorbij is, leest de uurlijkse import in juli en augustus nog één keer per week (zie _Het seizoen dat net voorbij is_).

### Welke pagina's

Per seizoen leest de import vier pagina's van de Nederlandse Wikipedia (2012/13 heeft er een van de Engelse bij, zie _De Europa League van 2012/13_), met de titels uit `pageTitles` in [`src/read-wikipedia.ts`](src/read-wikipedia.ts):

| Pagina                                           | Wat erop staat                                                                                         |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `Eredivisie 2026/27 (mannenvoetbal)`             | De stand, in het sjabloon `Sports table` (oudere seizoenen: zie _De oudere seizoenen_)                 |
| `Eredivisie 2026/27 (mannenvoetbal)/Wedstrijden` | Het programma en de uitslagen van de hele competitie, in `Footballbox2`, per ronde                     |
| `KNVB Beker 2026/27 (mannen)`                    | De bekerwedstrijden, ook in `Footballbox2`, met een kop per ronde                                      |
| `Play-offs Nederlands voetbal 2027`              | De play-offs voor de Conference League of de Europa League, ook in `Footballbox2` (zie _De play-offs_) |

De lezer van de beker leest de blokken `Footballbox2`, en voor enkele seizoenen ook bepaalde tabellen.
Staat er in een andere tabel van de bekerpagina een wedstrijd van ons die we niet hebben, dan geeft de import een waarschuwing met de datum, de clubs en de pagina (#2562).
De redactie voegt die wedstrijd in het beheer toe.

De titels volgen uit het seizoen, dus een nieuw seizoen kost geen code.
Alles gaat door de fetcher en alleen naar `/wiki/<pagina>?action=raw`: `robots.txt` van Wikipedia sluit `/w/` en dus `api.php`.
De fetcher stuurt dan de herkenbare user agent en houdt zich aan 429 en `Retry-After`.
Met `action=raw` krijgt de import de wikitekst van de pagina, en leest `read-wikipedia.ts` daarin de sjablonen.

### De play-offs

Na de competitie spelen de clubs op de plekken vijf tot en met negen om één ticket voor de tweede voorronde van de Conference League, vanaf 2020/21.
Daarvoor was het ticket voor de Europa League.
Wikipedia heeft per jaar een pagina, `Play-offs Nederlands voetbal <jaar>`, met het jaar waarin het seizoen eindigt: voor 2026/27 is dat 2027.
De import bewaart de wedstrijden van sc Heerenveen als competitie `Play-offs Conference League`, of als `Play-offs Europa League` vóór 2020/21, en `wikipedia_pages` bewaart de pagina met de soort `playoffs`.
Een seizoen heeft de ene of de andere, dus de sleutel (seizoen, competitie, ronde) blijft uniek.

- Hij leest alleen de wedstrijden onder de kop `Play-offs voor de UEFA Conference League` (in de eerste jaren `UEFA Europa Conference League`) of `Play-offs voor de UEFA Europa League`, tot de volgende kop van dat niveau.
  De kop zegt de competitie.
  De play-offs om promotie en degradatie op dezelfde pagina laat hij weg.
- De ronde is de kop van het niveau erboven, `Halve finales` als `Halve finale`, en verder `Finale`, `Eerste ronde` en `Tweede ronde`, en niet de kop `Wedstrijd A`.
  Een wedstrijd onder een andere kop is een fout.
- In 2022 en 2023 speelden de clubs de halve finale over twee wedstrijden, elk met `round = Wedstrijd 1/2` in het sjabloon.
  De ronde is dan `Halve finale, wedstrijd 1/2`, zodat de sleutel (seizoen, competitie, ronde) per wedstrijd verschilt.
- De pagina's van 2011 tot en met 2020 hebben twee rondes (`Eerste ronde` en `Tweede ronde`), elk over twee wedstrijden met `round = Wedstrijd 1` en `Wedstrijd 2`.
  De ronde is dan `Eerste ronde, wedstrijd 1/2`.
  Verlenging staat op die pagina's als `(nv)` of `n.v.` achter de score, en de lezer kent beide.
  Na de tweede wedstrijd van een paar volgt de verlenging, dus de stand na 90 minuten bewaart hij daar niet, zoals bij de Conference League.
- Sc Heerenveen speelde Europa League-play-offs in 2013, 2014, 2015, 2017 en 2018.
  Bij de andere jaren (2011, 2012, 2016, 2019) heeft de pagina de kop en geen wedstrijd van ons.
  De pagina van 2020 bestaat niet (Wikipedia geeft 404, gelezen op 3 november 2026), want dat seizoen is afgebroken, en een ontbrekende pagina is geen mislukking.
- Verlenging en strafschoppen leest hij zoals bij de beker.
- De pagina komt pas in mei, en een lopend seizoen heeft hem niet: Wikipedia geeft dan 404.
  Dat is geen mislukking: de import gaat door met de andere pagina's, schrijft geen fout en telt niet mee voor `failures_in_a_row` (en dus niet voor de mail van #533).
  De play-offwedstrijden die er al zijn, blijven dan staan, want een pagina die er niet is, zegt niets over hen.
  Elk ander antwoord is wel een mislukking, zoals bij de andere pagina's.
- Een jaar waarin sc Heerenveen niet meespeelt, heeft de kop en geen wedstrijd.
  Dat is geen fout; de import bewaart dan geen wedstrijd en noemt de pagina niet als bron.
  Staat de kop er niet meer, dan is de pagina veranderd en is het wel een fout.
- Bij de bron staat alleen wat de wedstrijd zelf zegt: de namen, de stand, de minuten, het stadion en de aftrap.
  Het verslag van de NOS in het sjabloon bewaren we niet.
- Gecontroleerd tegen de volledige pagina's van 2022, 2023, 2024, 2025 en 2026: ze hebben dezelfde opbouw.
  De pagina van 2023 is met de hand gelezen en heeft geen fixture; de andere vier staan in `src/fixtures/`.
  Dat de import ze leest zonder verdere wijziging, laat de test voor 2025/26 zien (zie _Een afgelopen seizoen_).
  De pagina's van 2013, 2014, 2015, 2017 en 2018 zijn de Europa League-play-offs; zie `src/fixtures/wikipedia-playoffs-2013.wiki` en de andere.

### De selecties van 2007/08 tot en met 2017/18

De pagina's `Sc Heerenveen in het seizoen JJJJ/JJ (mannen)` (zie `squadPageTitle`) van 2007/08 tot en met 2017/18 hebben een sectie "Selectie" of "Voorlopige selectie", in drie vormen.
`readSeasonSelection` in [`src/read-selection.ts`](src/read-selection.ts) leest ze in de vorm `SeasonSquad`, met de bron `selectie`.
Het is een tekstlezer: hij doet zelf geen verzoek en schrijft niets.
De import van #744 roept hem aan.
Alleen de lijst of de tabel in die sectie telt; een link in de tekst eromheen of in een latere sectie is geen speler.

- 2007/08: een lijst met een vlag, een naam en het einde van het contract, onder een kop per contract.
  De lijst heeft geen positie en geen rugnummer.
- 2008/09 en 2009/10: een brede tabel met twee spelers op een regel (vlag, naam, vorige club, contract), onder een kop per positie.
  2009/10 zet het rugnummer voor de naam; 2008/09 heeft geen rugnummers.
  De cel na een vlag is de naam, de rest van de regel is het contract en de vorige club.
- 2013/14 tot en met 2017/18: een tabel met het rugnummer, de naam, de nationaliteit, de geboortedatum en de vorige club in een rij, onder een kop per positie.
  De nationaliteit is hier `{{NL}}`, geen `{{NL-VLAG}}`.
  Het teken van de aanvoerder achter een naam (een link naar een bestand, of `{{aanvoerder}}`) valt weg.

De wedstrijden en de doelpunten zijn leeg, want de pagina's geven ze niet.
De koppen zijn die van `squadGroups`; een kop die er niet in staat, is een fout.
Een naam zonder link blijft bewaard als hij minstens twee woorden heeft en geen afkorting met een punt.
Een andere naam zonder link blijft weg, met een waarschuwing.

Een pagina zonder zo'n sectie geeft `none`: 2010/11, 2011/12 en 2012/13 hebben geen selectie.
Een sectie in een andere vorm geeft een fout: een kop, een kolom, een rugnummer of een cel die de lezer niet kent, een rij met te weinig cellen, een regel in de lijst die geen speler is, of een sectie zonder spelers.
De tabellen met statistieken van 2008/09, 2016/17 en 2017/18 leest deze lezer niet.

### De selectie van de Engelse Wikipedia voor vijf seizoenen

Voor 2018/19 tot en met 2021/22 en voor 2024/25 heeft de Nederlandse Wikipedia geen pagina met de selectie.
De Engelse heeft er een: `2018–19 SC Heerenveen season`, met een lange streep (`englishSquadPage` in [`src/read-english-squad.ts`](src/read-english-squad.ts) noemt de titel per seizoen).
`readEnglishSquad` in hetzelfde bestand leest de pagina in de vorm `SeasonSquad`, met de bron `engels`.
Het is een tekstlezer: ze doet zelf geen verzoek en schrijft niets.
Het verzoek gaat met dezelfde fetcher en regels als bij de Europa League-wedstrijden van 2012/13 (zie _De Europa League van 2012/13_): `pageUrl(englishWikipediaOrigin, titel)` geeft `https://en.wikipedia.org/wiki/<titel>?action=raw`.
De beslissing is _De Engelse Wikipedia is een bron voor de selectie van vijf seizoenen zonder Nederlandse pagina_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).

De pagina's hebben twee vormen, en een pagina kan beide hebben:

- een lijst onder "First-team squad" met het sjabloon `{{Fs player}}` (rugnummer, positie, naam), en soms een lijst "Out on loan";
- tabellen onder "Transfers" of "Player Transfers", een voor "In" en een voor "Out".

Wie meetelt uit de transfers is dezelfde regel als bij de Nederlandse pagina's: een speler die is aangetrokken, een speler die is verhuurd en een speler die in de winter (januari tot en met maart) vertrok.
Wie in de zomer vertrok, telt niet mee.
Een vertrokken speler zonder datum die we kunnen lezen blijft weg, met een waarschuwing.
Een speler op beide lijsten is één speler, met het rugnummer van de selectie; het sleutelwoord is zijn naam zonder accenten (`Milovanovic` en `Milovanović`).

De spelers krijgen een naam en geen `wikipedia_page`: een Engelse titel (`Charlie Webster (footballer)`) is geen titel van de Nederlandse Wikipedia (`Charlie Webster`).
De koppeling met de doelpunten loopt dus via de naam en de achternaam, zoals `playerLinker` dat al doet.
Een seizoen krijgt de Engelse pagina alleen als de Nederlandse er niet is: een speler heeft binnen een seizoen één bron.
2025/26 heeft geen van beide en blijft een gat.

Een pagina zonder selectie en zonder transfers geeft `none`.
Een selectie zonder spelers die we kennen, een sjabloon, positie of rugnummer dat we niet kennen, een tabel zonder kolom Player of onder een kop die we niet kennen, geeft een fout.
In de transfers is een rij zonder naam (het sjabloon dat niemand invulde, zoals in 2020/21) geen speler.

### Wat de import bewaart

- Van sc Heerenveen alleen: de wedstrijden waar de club als `[[sc Heerenveen]]` in staat.
  Van een wedstrijd bewaart hij de ronde (de kop boven het sjabloon, zoals `Speelronde 12` of `Eerste ronde`), de tegenstander, de club van de tegenstander (zie _De clubs van de tegenstanders_), thuis of uit, het stadion, de status en de uitslag.
  Een ronde van de competitie is een kop `Speelronde <nummer>` of `Inhaalronde <nummer>` (zie _Een wedstrijd onder Inhaalronde_); wedstrijden onder andere koppen leest hij niet.
- De status is `played` bij een score, `postponed` als de score "uitgesteld" of "afgelast" zegt, en anders `scheduled`.
- Van een seizoen dat voorbij is (`pnpm import:season`), wordt een wedstrijd die na het lezen nog `postponed` is, `cancelled`: de score zegt "uitgesteld" of "afgelast", en geen blok onder `Inhaalronde <nummer>` met een score heeft hem vervangen.
  Hij wordt dan niet meer gespeeld, zoals de acht wedstrijden van sc Heerenveen in 2019/20 die door de coronacrisis nooit zijn gespeeld.
  De uurlijkse import van het lopende seizoen verandert niets: daar blijft zo'n wedstrijd `postponed`.
  De regel kijkt naar het seizoen en niet naar een lijst, en hij geldt voor elke competitie.
  Er komt geen reden bij.
  Een wedstrijd die al als `postponed` is bewaard, wordt `cancelled` bij de volgende lezing van het seizoen.
  Een score die we niet kennen, zoals een gestaakte wedstrijd van ons, is een fout (voor een wedstrijd van een andere club een waarschuwing, behalve de uitzondering onder _Een gestaakte wedstrijd_).
- Een bekerwedstrijd na verlenging of strafschoppen bewaart hij ook (`extra_time`, `penalties_for` en `penalties_against`).
  Wikipedia schrijft de uitslag in `score` als "N – N", ook na verlenging.
  De bekerpagina's van 2021/22 tot en met 2024/25 zetten er haakjes achter (zie _Oudere bekerpagina's_).
  Een gevuld `aet` (meestal `J`) is verlenging, en `penaltyscore` is de score van de strafschoppen, als "4 – 3" met team 1 eerst.
  De import zet die om naar die van sc Heerenveen en die van de tegenstander, thuis of uit.
  Een wedstrijd van de competitie met `aet` of `penaltyscore` is een fout, zoals strafschoppen zonder verlenging, strafschoppen bij een stand die niet gelijk is, en een score van de strafschoppen die geen "N – N" is.
  Verlenging zonder strafschoppen mag, ook bij een gelijke stand: de strafschoppen komen er bij de volgende lezing bij.
  Zo'n nieuwe score van strafschoppen is geen verandering van de uitslag en geeft geen waarschuwing; een score die verandert wel.
- Bij een bekerwedstrijd met `aet` bewaart hij ook de stand na 90 minuten (`after_ninety_for` en `after_ninety_against`, van sc Heerenveen en van de tegenstander).
  Hetzelfde geldt voor een wedstrijd van de play-offs voor de Conference League met `aet`, als de ronde in één wedstrijd is gespeeld.
  Op de pagina van 2025/26 staat hij in `half time score`, als twee paren gescheiden door een komma: eerst de stand na 90 minuten en dan de rust, zoals "2 – 2, 1 – 1".
  Hij neemt het eerste paar over als het tweede paar er niet boven ligt en het eerste niet boven de eindstand ligt.
  Dat is de enige manier om de paren te herkennen, want een paar redacteuren schreven ze omgekeerd (de rust eerst).
  Een veld met één paar, een leeg veld, een veld dat we niet kunnen lezen en paren die niet kloppen geven "niet bekend": de wedstrijd blijft bewaard zonder die stand, en het is geen fout.
  De stand na 90 minuten mag gelijk zijn aan de eindstand, want de verlenging kan zonder doelpunt voorbijgaan.
- Hij bewaart ook het aantal toeschouwers (`attendance`) en de scheidsrechter (`referee`) uit de velden `attendance` en `referee` van elk blok, voor de competitie, de beker en de play-offs.
  Punten, spaties en vaste spaties in het getal zijn duizendtallen ("21.022" is 21022), en `0` is een wedstrijd zonder publiek.
  Alleen een gespeelde wedstrijd heeft een aantal.
  De scheidsrechter is de volledige naam uit het doel van de link (`[[Sander van der Eijk|Van der Eijk]]` geeft "Sander van der Eijk"), of de tekst als er geen link is.
  Een vervanger achter de naam telt niet mee.
  We bewaren geen link, pagina of foto van de scheidsrechter.
  Na elke schrijfactie koppelt de import de wedstrijd aan een scheidsrechter (`linkMatchToReferee`, zie het README van `packages/db`).
  Een leeg veld, een streepje of "n.b." is "niet bekend".
  Een getal boven 150.000, tekst die geen getal is en een naam met opmaak die we niet lezen geven ook "niet bekend", met een waarschuwing in het logboek: de wedstrijd blijft bewaard, en het is geen fout.
  Bij een gestaakte wedstrijd zijn het de gegevens van het gestaakte blok, want dat is de wedstrijd (19.241 en Van der Eijk voor NAC Breda – sc Heerenveen).
  Een leeg veld dat later gevuld wordt, gaat zonder meer door.
  Een bijgesteld aantal is een verbetering, en een andere scheidsrechter bij een wedstrijd van drie dagen of langer geleden wacht (zie _Hoe betrouwbaar een wijziging is_).
  Geen pagina toont deze velden nog.
  Bij een wedstrijd zonder `aet` leest hij `half time score` niet als stand na 90 minuten, ook niet met een komma erin.
  De stand bij de rust bewaart hij niet.
  Een ronde van de play-offs met een heen- en terugwedstrijd ("Halve finale, wedstrijd 1/2") krijgt hem niet, want de verlenging komt na de tweede wedstrijd.
  Een wedstrijd van de competitie krijgt hem ook niet.
- Bij een wedstrijd die gestaakt en later uitgespeeld is, bewaart hij een regel in `note` (zie _Een gestaakte wedstrijd_ hieronder).
  Elke andere wedstrijd heeft geen `note`, en de volgende import van het seizoen vult hem bij een wedstrijd die al in de database stond.
- De doelpuntenmakers van een gespeelde wedstrijd bewaart hij in `match_goals`, een rij per doelpunt.
  Wikipedia heeft ze in `goals1` (het eerste team van het sjabloon) en `goals2`: `[[Luca Oyen|Oyen]] {{goal|52}}` voor het eerste team en `{{goal|45}} [[Jacob Trenskow|Trenskow]]` voor het tweede, een speler per regel en de regels gescheiden door `<br />`.
  De import bewaart de naam zoals die op de pagina staat (de tekst achter de `|` in de link), de pagina waar de link naar wijst (`wikipedia_page`, zoals `Luca Oyen`), de minuut, de blessuretijd en of het een eigen doelpunt of een penalty was.
  Een speler van ons krijgt daarbij zijn rij in `players` (`player_id`): zie _De doelpunten koppelen aan de spelers_.
  Het sjabloon `goal` heeft de minuten achter elkaar: `{{goal|45+2}}` is minuut 45 met 2 minuten erbij, `{{goal|78||80}}` zijn twee doelpunten van dezelfde speler, en een deelcode na een minuut hoort bij dat doelpunt, zoals in `{{goal|5|pen.|23|pen.}}`.
  De import kent `e.d.` en `o.g.` voor een eigen doelpunt en `pen.` en `p` voor een strafschop, en geen andere schrijfwijze.
  Dezelfde codes (en `pen`) kunnen als markering tussen haakjes voor of na de naam staan, zoals `([[Strafschop|pen]]) [[Hakim Ziyech]]`: de markering hoort bij het doelpunt, niet bij de naam of de pagina van de speler.
  Een markering hoort bij één doelpunt, dus op een regel met meer dan één doelpunt is ze een tekst die we niet kunnen lezen.
  Een andere deelcode of markering geeft de waarschuwing "no scorers" voor die wedstrijd.
  Een doelpunt dat beide is (`{{goal|5|e.d.|pen.}}`) is een fout.
  Een eigen doelpunt staat op de pagina bij de club die ervan profiteert (`{{goal|7|e.d.}}` of `{{goal|7|o.g.}}`), en zo bewaart de import het ook.
  Een rode kaart (`{{rode kaart}}`) in deze velden is geen doelpunt en valt weg.
  Een gemiste strafschop (`{{penmis}}`) is ook geen doelpunt: de import bewaart haar apart, in `match_penalty_misses` (zie _De gemiste strafschoppen_).
  De doelpunten staan op volgorde van de klok, beide clubs door elkaar, en bij dezelfde minuut eerst die van het eerste team.
  Bij een wedstrijd die niet is gespeeld leest de import de velden niet.
- De aftrap staat in UTC (`kickoff_at`), omgerekend uit de tijd in Nederland.
  Staat er geen tijd, zoals bij speelronde 22 tot en met 32 tot 22 december 2026, dan is `kickoff_at` leeg en staat de datum zoals Wikipedia die geeft in `date_text`, zoals `12-14 februari 2027`.
  `match_date` is dan de eerste dag.
- Een datum van meer dagen, voor een weekend of een bekerronde, leest de import in elke schrijfwijze die Wikipedia gebruikt.
  De dagen staan achter elkaar met een koppelteken of een gedachtestreepje, met of zonder spaties erom: `12-14 februari 2027`, `1–3 december 2026` en `1 – 3 december 2026`.
  Over twee maanden staat de tweede maand erbij: `30 november–2 december 2026`.
  Het jaar staat achter de laatste dag, en mag ook achter de eerste staan: `31 december 2026 – 2 januari 2027`.
  Een lijst van mogelijke dagen in één maand is ook een datum van meer dagen: `12, 13 of 14 januari 2027`, `12 of 13 januari 2027` en `12 en 13 januari 2027`.
  Elke dag van de lijst komt na de vorige, en het jaar staat erachter.
  Staat het jaar alleen achter de laatste dag en loopt de datum door het nieuwe jaar (`31 december–2 januari 2027`), dan hoort de eerste dag bij het jaar ervoor.
  Een datum van meer dagen heeft nooit een aftrap, ook niet als de pagina een tijd geeft: `kickoff_at` is leeg, en `date_text` heeft de tekst van Wikipedia.
  Een datum van één dag zonder jaar (`15 december`) krijgt op de wedstrijdpagina van de competitie het jaar van het seizoen: augustus tot en met december het eerste jaar, januari tot en met juli het tweede.
  Het seizoen komt van de aanroep, niet uit de pagina.
  Op de pagina's van de beker en de play-offs, en bij een datum van meer dagen, kent de import een datum zonder jaar niet.
  Een datum zonder jaar daar, een laatste dag voor de eerste of een dag die niet bestaat kent de import niet (zie _Slaagt of mislukt_).
- De stand heeft alleen gewonnen, gelijk, verloren en de doelpunten; gespeeld en punten rekent de import uit.
  `valid_on` is de dag van de laatste competitiewedstrijd die iemand speelde.
  Een puntenaftrek staat in `adjust_points_<code>`, als getal onder nul: `-18` is 18 punten aftrek (#2034).
  `0` en een leeg veld zijn geen aftrek.
  De punten zijn dan 3 × gewonnen + gelijk − aftrek, en de aftrek komt in `standings.points_deducted`.
  Een positieve waarde of iets anders dan een geheel getal is een fout met de naam van de club.
- Van elke club in de competitie bewaart hij de uitslag van de gespeelde competitiewedstrijden in `league_results`, uit dezelfde pagina met het programma (zie _De uitslagen van alle clubs_).
- Een rij van een eerder seizoen verandert of verdwijnt nooit, en de import leest die seizoenen niet.
  In het lopende seizoen vervangt hij de wedstrijden, de stand en de uitslagen door wat Wikipedia nu heeft.

### De uitslagen van alle clubs

De stand over de laatste wedstrijden (#602) heeft de uitslag van elke club nodig.
`readLeagueResults` in [`src/read-wikipedia.ts`](src/read-wikipedia.ts) leest ze uit de pagina met het programma, die de import al leest, en [`src/league-results.ts`](src/league-results.ts) schrijft ze in `league_results`.

- Er komt een rij voor elk blok `Footballbox2` onder een kop `Speelronde <nummer>` of `Inhaalronde <nummer>` met een score: seizoen, ronde als getal, dag, thuisclub, uitclub en de doelpunten van allebei.
  De sleutel is het seizoen met de thuisclub en de uitclub.
- Een wedstrijd zonder score, uitgesteld of afgelast heeft geen rij.
  Wordt hij gespeeld, dan komt de rij bij de volgende import.
  Het blok zonder score in de oorspronkelijke ronde van een wedstrijd die onder een inhaalronde is gespeeld, heeft ook geen rij: de wedstrijd staat er één keer in, met het nummer van de kop (zie _Een wedstrijd onder Inhaalronde_).
- Een wedstrijd die gestaakt en later afgemaakt is, telt één keer, met de eindstand en de dag van het blok dat hem afmaakt.
  Wie thuis speelde, volgt het blok waarmee de wedstrijd begon (zie _Een gestaakte wedstrijd_).
  Staat er geen blok dat hem afmaakt, dan heeft de wedstrijd geen uitslag en geen rij.
- De beker en de play-offs staan er niet in, en de doelpuntenmakers van andere clubs ook niet.
- Een pagina met alleen de wedstrijden van sc Heerenveen, zoals de oudere pagina's, geeft geen uitslagen: de tabel blijft dan leeg voor dat seizoen en dat is geen fout.
- Een gespeelde wedstrijd waarvan de score of de dag niet te lezen is, blijft weg en komt in een waarschuwing.
- De rijen van het seizoen worden in dezelfde transactie vervangen als de stand.
  Verschilt er niets, dan schrijft de import niets.

De namen van de clubs zijn die van `standings.club`, zodat de site de twee aan elkaar kan koppelen.
`matchClubNames` schrijft een naam van de uitslagen zoals de stand als de twee op de hoofdletters na gelijk zijn, of als [`src/club-names.ts`](src/club-names.ts) ze als één club kent.
Een naam die de stand niet heeft, blijft staan zoals de pagina hem schrijft en komt in de waarschuwing.

De regel van de uitslagen staat onder de regel van de wedstrijden:

```text
Matches 2026/27: league results of all clubs: 90 new, 0 updated, 0 unchanged, 0 removed
```

De controles weigeren een club die tegen zichzelf speelt, een ronde buiten 1 tot en met 34 en een thuisclub die twee keer tegen dezelfde uitclub speelt (`checkResults` in [`src/check-wikipedia.ts`](src/check-wikipedia.ts)).
Dan verandert er niets, zoals bij elke controle.

### De doelpunten koppelen aan de spelers

Een doelpunt van een speler van ons wijst met `player_id` naar zijn rij in `players`, zodat de topscorers per speler tellen en niet per tekst.
De regels staan op één plek, `playerLinker` in [`src/link-players.ts`](src/link-players.ts), en de import van de wedstrijden past ze bij elke lezing toe op de spelers van het seizoen, ook op wie de selectie verliet:

1. de persoon van de pagina van de link van het doelpunt (`person_id`, zie _De personen van de doelpuntenmakers_) is de persoon van een speler: zo vindt de import een doelpunt onder een doorverwijzing van de pagina van de speler.
   Hebben twee spelers van het seizoen dezelfde persoon, dan slaat deze regel over;
2. anders is de pagina van de link van het doelpunt gelijk aan de `wikipedia_page` van een speler;
3. anders is de naam in de wedstrijdregel gelijk aan zijn volledige naam;
4. anders eindigt zijn naam (van de bron of van de persoon) op de getoonde naam (meestal de achternaam, `Oyen` voor `Luca Oyen`), en maar één speler heeft zo'n naam;
5. anders blijft `player_id` leeg.

Hoofdletters en accenten tellen niet mee.
Twee spelers met dezelfde achternaam koppelt de import dus alleen als de link van het doelpunt hun pagina noemt, of de volledige naam er staat: zonder link blijft het doelpunt leeg, in plaats van dat hij gokt.
Alleen een doelpunt van een speler van ons wordt gekoppeld: een doelpunt van sc Heerenveen dat geen eigen doelpunt is, en een eigen doelpunt dat bij de tegenstander staat.
Een doelpunt van de tegenstander en een eigen doelpunt van een tegenstander krijgen geen speler, want de spelers van andere clubs staan niet in `players`.

Vindt geen regel een speler, en linkt het doelpunt naar een pagina?
Dan maakt de import de doelpuntenmaker als speler van het seizoen zodra het doelpunt is opgeslagen (`adoptScorers` in [`src/import-matches.ts`](src/import-matches.ts)), want de tabel van de selectie op Wikipedia loopt soms achter.
Het doelpunt krijgt hem in dezelfde run.
Een doelpunt van een wijziging die nog wacht, maakt geen speler.
De speler krijgt de bron `doelpunten`, de pagina van de link, de persoon van die pagina en als naam de titel zonder de toevoeging tussen haakjes.
Het logboek zegt het in één regel:

```text
Matches 2022/23: 1 player added from a goal: Pelle van Amersfoort
```

Dat gebeurt niet in een seizoen met wedstrijden van de oude fansite, en niet voor een wedstrijd zolang de redactie de doelpunten ervan invulde.
Het gebeurt ook niet als een andere speler van het seizoen dezelfde naam of dezelfde persoon heeft.
Staat de speler later in de tabel van de selectie, dan krijgt hij die rij met de bron `selectie`, en houdt hij zijn `id` en zijn doelpunten.
Tot dan blijft hij in de selectie staan: hij stond nooit in de tabel, dus hij is er ook niet uit vertrokken.

Een doelpunt van ons zonder link en zonder speler is geen fout: de wedstrijd en zijn doelpunten blijven bewaard.
De import telt ze, en schrijft per lezing een waarschuwing met het aantal en de namen zoals de pagina's ze tonen, als het seizoen spelers heeft:

```text
Matches 2026/27: warning, 3 goals of ours have no player in the squad table: Oyen, Vente
```

`pnpm run import:status` toont hetzelfde aantal onder de wedstrijden: `goals of ours without a player: 3 of 41 (Oyen, Vente)`.
De import van de wedstrijden schrijft de doelpunten van een wedstrijd opnieuw als de koppeling verandert, dus een doelpunt krijgt zijn speler bij de eerstvolgende lezing nadat de selectie hem heeft.

### De gemiste strafschoppen

Een gemiste strafschop die Wikipedia noemt, bewaart de import in `match_penalty_misses` (#408), een rij per strafschop: de wedstrijd (`match_id`, de rij verdwijnt met de wedstrijd), de kant van de nemer (`ours`), zijn naam zoals de pagina hem schrijft, de pagina (`wikipedia_page`), zijn persoon (`person_id`), de minuut en de blessuretijd, en de reden zoals de pagina haar schrijft.
De site toont ze nog niet; dat is #2190.

- Waar ze staan: de velden `goals1` en `goals2` van een blok `Footballbox2` met `{{Penmis|<reden>|<minuut>}}` na de naam van de speler, op de pagina's van de competitie, de beker en de play-offs.
  De reden, de minuut of allebei mogen leeg zijn of ontbreken: `{{Penmis|gepakt|88}}`, `{{Penmis||68}}`, `{{penmis}}`.
  Staat het sjabloon op de regel van een doelpunt, zoals `[[Esmir Bajraktarević|Bajraktarević]] {{goal|23||32}}, {{penmis||68}}`, dan is het de strafschop van die speler.
  Op de Engelse pagina's van 2007/08 tot en met 2009/10 staat ze als `{{penmiss}} 58'`; de import maakt er hetzelfde van.
  De rij heeft geen pagina, want een Engelse titel is geen artikel dat we kennen.
- Wat de pagina's geven die de import nu leest, geteld met een import van 2007/08 tot en met 2025/26 in een eigen database: vier rijen in 2009/10 (de blokken `football box`) en één in 2025/26 (de beker).
  De competitiepagina's van 2015/16 en 2016/17 hebben het sjabloon niet.
  De acht gemiste strafschoppen die daar op Wikipedia staan, staan op de eigen seizoenspagina's van de club (`sc Heerenveen in het seizoen 2015/16 (mannen)`), en die leest de import niet voor wedstrijden, wel voor de wedstrijdgegevens (zie hieronder).
- De kant volgt uit het veld, zoals bij een doelpunt: `ours` is waar als de speler in het veld van sc Heerenveen staat.
- Een strafschop in een strafschoppenserie (`penalties1` en `penalties2`) is er geen, en een wedstrijd zonder score krijgt er geen.
- Een minuut die geen minuut van een wedstrijd is (0, of meer dan 150) laat de import leeg, zonder de rest van de wedstrijd te blokkeren.
  Een naam die we niet kunnen gebruiken laat de strafschop weg, maar geeft niet de waarschuwing "no scorers": dat blijft voor de doelpunten.
- De rijen van een wedstrijd zijn wat de pagina nu zegt (`storePenaltyMisses` in [`src/store-penalty-misses.ts`](src/store-penalty-misses.ts)).
  Zijn ze gelijk aan wat er staat, dan blijven ze en houden ze hun persoon; anders vervangt de import ze allemaal.
  Een wijziging die wacht op een besluit is er niet: een gemiste strafschop raakt de uitslag niet.
- Een wedstrijd met wedstrijdgegevens (een rij in `match_appearances`) heeft onze gemiste of gestopte strafschoppen in `match_incidents`, en geen rij van ons in `match_penalty_misses`: een rij die hij had, verdwijnt.
  Hebben de gegevens spelers van de tegenstander, dan geldt hetzelfde voor de tegenstander.
  Heeft het die niet, dan blijven de rijen van de tegenstander (#2209).
- Een wedstrijd waarvan de redactie de doelpunten wijzigde (`goals_edited`) houdt bij `storePenaltyMisses` zijn rijen, en een wedstrijd waarvan de doelpunten niet te lezen zijn (`goalsProblem`) ook.
  Een pagina die lijkt op een wijziging van de hele pagina (zie _Veel wijzigingen tegelijk_) schrijft daar geen rijen.
- De opstellingen van 2014/15 tot en met 2016/17 (zie _De opstellingen van Wikipedia_) hebben geen tegenstander.
  Die stap bewaart de gemiste strafschoppen van de tegenstander uit de seizoenspagina van de club, bij elke wedstrijd met wedstrijdgegevens zonder spelers van de tegenstander (`storeLineupMisses`).
  Een speler zonder link houdt de naam van zijn regel en heeft geen pagina, en een minuut na de negentigste zonder verlenging is extra tijd.
- De persoon komt uit dezelfde stap als bij een doelpunt van een tegenstander (zie _De personen van de doelpuntenmakers_), voor een strafschop van beide kanten.
  Het logboek zegt `Missed penalties: N got a person through the page of the player, M left without (nobody has the page).`
- `pnpm run import:status` noemt per seizoen met gemiste strafschoppen hoeveel het er zijn, hoeveel van ons en hoeveel zonder persoon: `Missed penalties 2009/10: 4, 2 of ours and 2 of the opponent, 4 without a person`.

### De kaarten van de seizoenspagina's

Van 2008/09 tot en met 2013/14 hebben we geen wedstrijdgegevens.
_Import seasons_ bewaart de kaarten van onze spelers uit Wikipedia in `match_unrecorded_cards` (#2729, #2731), na de opstellingen (`importSeasonCards` in [`src/import-season-cards.ts`](src/import-season-cards.ts)).
De pagina's staan in `cardPageOfSeason` van `@fansite/db/season`; de bronvermelding op de site leest die ook.

| Seizoen                    | Pagina                                                                            | Kaarten                                                    | Minuut |
| -------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------ |
| 2008/09                    | `Sc Heerenveen in het seizoen 2008/09 (mannen)` (nl), UEFA Cup, beker, eredivisie | een plaatje van een kaart, met de spelers erachter         | nee    |
| 2009/10                    | `2009–10 SC Heerenveen season` (en), de blokken `football box`                    | `{{yel}}` en `{{sent off}}` bij de doelpuntenmakers        | ja     |
| 2010/11 tot en met 2013/14 | `Sc Heerenveen in het seizoen 2010/11 (mannen)` en zo (nl)                        | de kolom Kaarten, met `{{Gele kaart}}` en `{{Rode kaart}}` | ja     |

- Alleen onze kaarten: vriendschappelijke wedstrijden en tegenstanders niet.
- In 2008/09 staan de kaarten na de doelpunten in de kolom `Doelpuntenmakers/kaarten (Heerenveen)`, als `[[Bestand:Yellow card.svg]]`, `Yellow-red card.svg` of `Red card.svg`.
  Een geel-rode kaart zonder gele kaart op de pagina krijgt er geen bij.
- Van de Engelse pagina van 2009/10 lezen we de spelers zoals het blok ze toont, zonder de Engelse link.
  `{{sent off|2|74|90}}` is een gele kaart in de 74e en een geel-rode in de 90e minuut.
- `{{Gele kaart|78}}` en `{{Rode kaart|0|85}}` zijn de sjablonen van 2010/11 tot en met 2013/14.
  Bij `Rode kaart` is de eerste parameter het aantal gele kaarten daarvoor; bij twee gele kaarten is de tweede `geel-rood`.
  Een eerste parameter boven de twee is de minuut van de eerste gele kaart.
- De wedstrijd is die van de competitie, thuis of uit, tegen die club.
  De dag beslist alleen bij twee zulke wedstrijden, of als we de clubnaam niet kennen.
- De speler komt uit de selectie van dat seizoen, zoals bij een doelpuntenmaker.
  Past de naam bij niemand of bij meer dan één speler, dan krijgt de kaart geen persoon, en het log noemt haar.
- Op 18 december 2010 herhaalt de pagina de regel van 12 december; die kaarten slaan we over.
- De rijen van een wedstrijd zijn wat de pagina nu zegt: een tweede import verandert niets.
  Een wedstrijd met wedstrijdgegevens met onze elf basisspelers heeft geen rij.
  Een wedstrijd die de pagina niet noemt of waarvan de cel niet te lezen is, houdt haar rijen.
  Heeft de pagina geen enkele kaart meer, dan blijft alles staan.

### De personen van de doelpuntenmakers

Elke speler die een doelpunt maakte of in de selectie staat, van ons en van de tegenstander, is een persoon in `persons` met een eigen `id` (zie de [README van `@fansite/db`](../../packages/db/README.md), _De tabellen `persons` en `person_pages`_).
Twee titels die naar hetzelfde artikel verwijzen, zoals `Alfred Finnbogason` en `Alfreð Finnbogason`, geven dezelfde persoon.
Een doelpunt met een pagina en een speler van de selectie krijgen zijn `person_id`.
Daarvoor vraagt de import elke titel die nog niet in `person_pages` staat één keer aan Wikipedia (`lookUpPersonPages` in [`src/person-pages.ts`](src/person-pages.ts)), vóór de transactie van het seizoen, in de import van de wedstrijden en in die van de selectie:

- Het zijn dezelfde fetcher en `lookUpTitles` als bij de clubs: alleen `?action=raw`, `robots.txt` en hoogstens drie doorverwijzingen.
  Een titel die al in `person_pages` staat, kost geen verzoek, ook niet als een doorverwijzing ernaartoe wijst.
- Een titel zonder artikel (404, een rode link) wordt een persoon met de titel zoals hij staat.
- Een verzoek dat mislukt geeft een waarschuwing met `Persons:` vooraan, en laat `person_id` leeg.
  De volgende run probeert het opnieuw, en de run van het seizoen valt er niet door.
  Een `robots.txt` die weigert of een verzoek om te wachten stopt het vragen voor die run, en drie mislukte titels achter elkaar ook.
- Een lijst `personTitleAliases` in [`src/person-names.ts`](src/person-names.ts), in de vorm van `clubFullNames`, zegt welke titels één persoon zijn als geen doorverwijzing het zegt.
  Hij gaat voor het verzoek.
  Is een andere titel uit de lijst al een eigen persoon, dan voegt de import hem samen met de persoon van de titel die blijft (`mergeListedPersons`), aan het begin van de import van de wedstrijden en van een selectie.
  Alles wat naar de persoon wijst gaat mee, en twee rijen van de persoon in `players` van één seizoen worden één rij (`mergePersons` in `@fansite/db/person-merge`).
  De run meldt het één keer, als waarschuwing: `Persons: 'Ugur Yıldırım' is merged into 'Uğur Yıldırım'`.
  Schrijft een tabel van de selectie de andere titel nog, dan zet de import de pagina en de naam om in de schrijfwijze die blijft (`chosenSpelling`), zodat er geen tweede rij komt.
  Een rij van het seizoen die de andere schrijfwijze nog heeft, krijgt eerst de schrijfwijze die blijft (`storeChosenSpellings`).
- Een doelpunt in een seizoen dat voorbij is, krijgt zijn `person_id` zonder dat een wijziging wacht: een verschil alleen in de koppelingen telt als een aanvulling.

Het logboek noemt het aantal titels dat is opgevraagd, alleen als dat meer dan nul is:

```text
Matches 2026/27: persons: 20 titles asked, 20 new persons, 20 titles remembered, 20 names stored (18 from a sort key, 2 guessed, 0 from the list)
```

De import voegt geen personen samen op een gelijke naam, alleen de personen uit `personTitleAliases`.
Zijn twee titels zonder accenten, hoofdletters, streepjes, spaties en apostrofs gelijk, de toevoeging tussen haakjes meegeteld (`Johnny Jansen (1952)` en `(1975)` dus niet), dan waarschuwt hij:

```text
Matches 2026/27: warning, Persons: 1 group of persons look alike and are not merged: 'Daniël Jansen' and 'Daniel Jansen'
```

`pnpm run import:status` toont het aantal groepen onder `Persons that look alike` en de aantallen namen per bron onder `Person names`.

Zijn het dezelfde mensen, zet de titels dan in `personTitleAliases` (ook in `packages/db/src/persons.ts`, voor de pagina Kwaliteit): de volgende import voegt ze samen.
De redactie kan twee personen ook zelf samenvoegen in het beheer, vanuit het formulier van een speler (#977); dat gebruikt dezelfde functie, en een volgende import laat het zo.
Verdwijnt daarbij een spelersrij, dan gaan haar cijfers, seizoencijfers, keuzes in Fjouwer en linie mee naar de rij die blijft, en wordt haar naam een schrijfwijze van het profiel (`mergePlayerInto`, #2430).
Zijn het twee mensen, zet ze dan in `personsWhoDiffer` in `packages/db/src/persons.ts`: de import, `import:status`, de pagina Kwaliteit en het controleverslag van de oude fansite melden de groep dan niet meer.
Jordy Bruijn en Jordy Buijs staan daar.
Een pagina die later een andere titel krijgt, ziet de import niet: de oude titel blijft in `person_pages` staan.

De import leest ook de pagina "Lijst van spelers van sc Heerenveen (mannen)" (`src/player-list.ts`), hoogstens eens per dag en in de run van de feeds, en bewaart de titels in `player_list_titles`.
De lijst heeft geen seizoenen: ze maakt geen speler en verandert geen naam.
Bij elke titel bewaart de import het land van de eerste vlag op de regel, zoals `NL` bij `{{NL-VLAG|15}}` (#1052).
De persoon met precies die titel krijgt dat land, met de bron `list`, als hij geen land heeft of een land uit een zwakkere bron.
Een eerste vlag die geen land is dat we kennen, geeft geen land en de regel `Player list: … a first flag that is no country we know, …` in het logboek.
`pnpm run import:status` toont onder `Player list` hoeveel personen niet op de lijst staan, hoeveel titels van de lijst geen persoon van ons zijn en hoeveel titels alleen in een teken verschillen, met de eerste titels.
De pagina Kwaliteit in het beheer toont hetzelfde.
Een pagina die niet te lezen is, laat de titels zoals ze zijn en geeft de regel `Player list: not read, …` in het logboek.

### De namen van de personen

Elke persoon heeft een naam in delen: `name`, `given_name`, `family_name_prefix`, `family_name` en `name_source` (zie de [README van `@fansite/db`](../../packages/db/README.md), _De tabellen `persons` en `person_pages`_).
De import leest ze uit hetzelfde verzoek waarmee hij de titel opvraagt, dus een nieuwe titel kost één verzoek, ook voor de naam.

- **De sorteersleutel** van het artikel, `{{DEFAULTSORT:Aken, Joost van}}`, geeft de achternaam.
  Hij past als de achternaam het eind van de titel is, zonder te letten op accenten, hoofdletters, punten en streepjes.
  De naam komt uit de titel, met accent: `Anholt, Pele van` geeft `Pelé van Anholt`.
  De kleine woorden vlak voor de achternaam zijn het voorvoegsel (`van`, `van der`), en `name_source` is `sort_key`.
- **Zonder sleutel**, of als hij niet past, raadt de import één keer: het laatste woord is de achternaam, de kleine woorden ervoor zijn het voorvoegsel, en een naam van één woord is een achternaam zonder voornaam.
  Dat is `guess`, en het logboek schrijft er een waarschuwing met `Persons:` vooraan bij, met de titel en de uitkomst.
- **De lijst `personNames`** in [`src/person-names.ts`](src/person-names.ts) zegt per titel de voornaam, het voorvoegsel en de achternaam.
  Hij gaat voor alles, geeft `manual` en wordt nooit vervangen.
  Zet er een naam in nadat je de gok in het logboek hebt nagekeken, of als de projecteigenaar een spelling koos die geen titel is (`Igor Korneev`, voor het artikel `Igor Kornejev`).
  De rij van een speler in `players` krijgt dezelfde naam (`listedName`, `chooseListedNames`) als naam van de bron; een naam die de redactie aan een persoon gaf, blijft.
- **Een persoon zonder naam** krijgt hem bij de eerstvolgende import van een seizoen met zijn titel: de import vraagt zijn artikel nog één keer op.
  Een tweede run schrijft en vraagt niets.
- **Het logboek** noemt per run hoeveel namen zijn bewaard, per bron, en `pnpm run import:status` toont de aantallen per bron voor alle personen.

### De gegevens van de personen uit Wikidata

Van elke persoon bewaart de importer ook wat Wikidata (CC0) weet: het Q-nummer, het paginanummer van het Nederlandse artikel, de geboortedatum en de sterfdatum met de precisie, de geboorteplaats, de nationaliteiten, de posities en de linie (zie de [README van `@fansite/db`](../../packages/db/README.md), _De gegevens van Wikidata_).
De site toont ze nog niet, en de site vraagt nooit iets aan Wikidata of Wikipedia.
De stap staat in [`src/import-person-data.ts`](src/import-person-data.ts) en draait aan het eind van elke run, na de pagina's van Wikipedia, in de vergrendeling van die run:

- **Welke personen:** elke persoon zonder `wikidata_read_at`, de oudste eerst, hoogstens 200 per run.
  De eerste ronde loopt dus over meerdere runs.
  Daarna wordt een persoon zonder sterfdatum 30 dagen na zijn laatste lezing opnieuw gelezen (`rereadAfterDays`, #1147), de oudste lezing eerst, binnen dezelfde 200 per run.
  Een persoon die bij de eerste lezing geen Q-nummer had, wordt dan ook opnieuw bekeken.
  Een persoon met een sterfdatum, of met een jaar van overlijden dat de redactie invulde, wordt niet opnieuw gelezen.
- **Twee verzoeken per persoon:** de pagina-informatie van het artikel (`/wiki/<titel>?action=info`) geeft het paginanummer en het Q-nummer, en daarna het item (`/wiki/Special:EntityData/Q….json` op `www.wikidata.org`).
  De API's onder `/w/` en `/api/` laat `robots.txt` niet toe, en de importer vraagt ze niet.
- **De namen** van een land, een plaats of een positie komen uit hun eigen item: het Nederlandse label, anders het Engelse.
  Elk Q-nummer wordt één keer opgevraagd en staat dan in `wikidata_items`.
  Een Q-nummer zonder een van beide labels geeft een waarschuwing met `Persons:` vooraan en wordt overgeslagen.
- **Wat uit het item komt:** `P569` (geboortedatum, met de precisie; een datum grover dan een jaar blijft leeg), `P570` (sterfdatum, met dezelfde regels), `P19` (geboorteplaats), `P27` (nationaliteit, alle waarden) en `P413` (positie, alle waarden).
  Een uitspraak met de rang "deprecated" telt niet, en bij een voorkeursrang telt alleen de voorkeur.
- **De linie** komt uit de lijst `personLines` in [`src/person-lines.ts`](src/person-lines.ts) (`manual`), anders uit de eerste positie van Wikidata die in `wikidataPositionLines` staat (`wikidata`), anders uit de linie die het vaakst in de rijen van `players` van de persoon staat, bij gelijkstand die van het laatste seizoen (`squad`).
  Zonder een van de drie blijft hij leeg.
  `personLines` wordt bij elke run toegepast, ook op personen die al gelezen zijn, en wordt nooit vervangen.
  Een positie die niet in `wikidataPositionLines` staat, zegt niets over de linie.
  Voeg hem toe als je ziet dat iemand daardoor zonder linie blijft.
  Ook het beheer zet een linie met de bron `manual`, in het formulier van een speler.
- **De linie opnieuw, bij elke run** (#1051): van elke persoon zonder linie of met de bron `squad` bepaalt de run de linie opnieuw, ook als hij al gelezen is.
  Eerst uit de posities van Wikidata die we bewaren, anders uit zijn rijen van `players`.
  Zet de redactie later een positie op een rij van een seizoen, dan heeft de persoon na de volgende run die linie, met de bron `squad`.
  Een linie met de bron `manual` of `wikidata` blijft staan.
  Een linie van de oude fansite (`old-site`, #1052) wijkt voor een positie van Wikidata en blijft anders staan, ook tegen de selectie in.
- **Het land** (`persons.country`, #1051) komt bij elke run uit de eerste nationaliteit van de persoon, via de lijst `wikidataCountryCodes` in [`src/person-countries.ts`](src/person-countries.ts): het Q-nummer van een land naar zijn landcode van twee letters.
  De bron is dan `wikidata`.
  Een land dat de redactie in het beheer zette (`manual`), verandert de run nooit.
  Een land uit een zwakkere bron vervangt hij wel (#1052).
  Staat de eerste nationaliteit niet in de lijst, dan blijft het land leeg en waarschuwt de run met `Persons:` vooraan; de tweede nationaliteit is geen gok.
  Voeg een Q-nummer toe als de waarschuwing een land noemt dat een landcode heeft.
  Engeland, Wales, Schotland en Noord-Ierland staan er met hun eigen code (`Q21` is `GB-ENG`, `Q25` is `GB-WLS`, `Q22` is `GB-SCT`, `Q26` is `GB-NIR`, #1278).
  Geeft Wikidata een persoon het Verenigd Koninkrijk (`Q145`) als eerste nationaliteit en precies één van die vier als land voor de sport (`P1532`), dan komt dat land vooraan bij zijn nationaliteiten en krijgt hij die code.
  Zonder `P1532` blijft hij `GB`: zijn geboorteplaats zegt niet voor welk elftal hij uitkomt.
  Een persoon die al gelezen is en een datum van overlijden heeft, wordt niet opnieuw gelezen; de redactie zet zijn land in het beheer.
- **Het land van een club** (`clubs.country`, #1264) leest dezelfde stap, na de personen, uit het item van de club (`P17`), via dezelfde lijst `wikidataCountryCodes`.
  Alleen een club met een pagina krijgt een verzoek, één keer; een club met de bron `manual` verandert de run nooit.
  Staat het land niet in de lijst, dan blijft de club zonder land en waarschuwt elke run met `Clubs:` vooraan.
  Het logboek heeft er een regel voor: `clubs (country): 4 clubs read from Wikidata, 4 clubs got a country, 60 clubs have none yet; 8 items asked`.
  Geeft Wikidata een club alleen het Verenigd Koninkrijk, dan volgt de importer zijn plaatsen (#1278): het hoofdkantoor (`P159`) en de plaatsen waarin hij ligt (`P131`), en van elke plaats weer `P131`, hoogstens zes stappen, tot Engeland, Wales, Schotland of Noord-Ierland.
  Een plaats wordt één keer opgevraagd en staat dan in `wikidata_places` (de plaatsen waarin hij ligt, gescheiden door komma's), zodat een tweede run niets vraagt.
  Eindigt de keten in precies één van de vier, dan krijgt de club die code; eindigt ze in twee of in geen, dan blijft de club `GB`.
  Ook een club die al gelezen was en `GB` kreeg, wordt zo verfijnd: zijn item wordt nog één keer opgevraagd voor zijn plaatsen (zonder de pagina van Wikipedia), en daarna staat alles in `wikidata_places`.
  Een club die nu pas wordt gelezen, krijgt zijn plaatsen bij die eerste lezing en vraagt zijn item niet twee keer.
  Een club met `manual` blijft staan.
  Het logboek zegt erbij hoeveel clubs een van de vier landen kregen: `1 club got a country (1 in England, Wales, Scotland or Northern Ireland)`.
- **Het land uit de andere bronnen** (#1052): daarna vult dezelfde run, zonder verzoek, het land uit de lijst van spelers en uit de selectielijsten.
  De volgorde van sterk naar zwak is `manual`, `wikidata`, `list`, `old-site`, `squad`; een zwakkere bron vervangt nooit een sterkere.
  De lijst geeft het land van de eerste vlag aan de persoon met precies die titel (`list`).
  De selectie geeft een persoon zonder land het land dat het vaakst op zijn rijen in `players` staat (`squad`), en bij een gelijke stand dat van het laatste seizoen.
  De bron `old-site` vult de import van de oude fansite (zie _De stap linie en land_).
  Een land dat niet meer bestaat, zoals Joegoslavië, kiest de redactie in het beheer.
- **Een persoon zonder artikel of zonder item** blijft leeg zonder gok en is toch gelezen, dus de volgende run vraagt niets over hem.
  Heeft een andere persoon hetzelfde Q-nummer, dan houdt de eerste het en waarschuwt de run.
- **Een verzoek dat mislukt** laat de persoon ongelezen en geeft een waarschuwing.
  Het Q-nummer blijft bewaard, dus de volgende run vraagt dan alleen het item.
  Na drie mislukte verzoeken achter elkaar, bij een `robots.txt` die weigert en bij een verzoek om te wachten (429 of 503) stopt de stap voor deze run.
- **Het tempo:** de stap wacht 250 milliseconden tussen twee verzoeken en vraagt alles met onze User-Agent, door de fetcher.
- **Het logboek** noemt per run hoeveel personen zijn gelezen en hoeveel daarvan opnieuw (`(3 read again)`), hoeveel een geboortedatum, nationaliteit en linie kregen (de linie per bron), hoeveel leeg bleven en hoeveel artikelen en items zijn opgevraagd:

```text
persons (Wikidata): 200 persons read (12 read again), 188 with a birth date, 195 with a nationality, 170 with a line (120 from Wikidata, 50 from the squad, 0 from the old fansite, 0 set by hand), 3 left empty; 200 articles and 230 items asked
persons (line and country): 31 lines from the squad, 0 from Wikidata, 0 taken away; 924 countries from Wikidata, 12 from the list of players, 3 from the squad
Persons: 2 persons have a first nationality that is not in the list of countries, so no country is filled in: Q36704 (Joegoslavië, 2)
```

De tweede regel staat er alleen als de run een linie of een land veranderde, en de derde zolang er zo'n nationaliteit is.
Een run zonder nieuwe personen en zonder zo'n wijziging schrijft niets over de personen en vraagt niets.
`pnpm run import:status` toont hoeveel personen zijn gelezen en wat ze hebben, en hoeveel personen er per linie zijn (`persons per line`).
De regel `country` zegt hoeveel personen een land hebben, per bron, en hoeveel geen.
Daaronder staat per seizoen hoeveel wedstrijden met gegevens een opstelling van ons hebben en hoeveel daarvan een formatie voor ons en voor de tegenstander (`Formations of match records`).
Op acceptatie lees je dat zonder SSH met de workflow _Import old site_ en de keuze `status`: de uitvoer staat in de samenvatting van de run.

#### Het land waarvoor een speler sport, en zijn geboorteland (#1289)

Naast de nationaliteiten bewaart de import de landen waarvoor een speler sport (`P1532`, `person_sport_countries`) en zijn geboorteland (`persons.birth_country_id`).
Het geboorteland is het `P17` van de geboorteplaats, het item van een andere plaats: een plaats kost één extra verzoek, en `wikidata_place_countries` onthoudt het antwoord voor alle personen en alle runs.
Het land dat de site toont, kiest `refreshPersonCountries` bij elke run zonder verzoek, van sterk naar zwak:

1. wat de redactie zette (`manual`), dat blijft altijd staan;
2. het ene land waarvoor hij sport (`wikidata-sport`); noemt Wikidata er meer dan één, dan beslist de vlag van zijn laatste seizoen als die er een van is, en anders volgt stap 3, nooit het eerste van de lijst;
3. het geboorteland (`wikidata-birth`), behalve het Verenigd Koninkrijk als zijn eerste nationaliteit Engeland, Wales, Schotland of Noord-Ierland is;
4. de eerste nationaliteit (`wikidata`);
5. dan de bronnen die er al waren: de spelerslijst (`list`), de oude fansite (`old-site`) en de selectietabel (`squad`).

Een land dat niet in `person-countries.ts` staat, geeft een waarschuwing per soort (`a country they play for`, `a country of birth`, `a first nationality`) en geen gok.

**Eenmalig na de uitrol op acceptatie:** `pnpm run import:country-facts` (op de host `import.mjs --country-facts`) leest elke persoon met een Q-nummer die nog geen `country_facts_read_at` heeft één keer opnieuw, met de pauzes en de stops van de import, onder de lock van de import.
Het is veilig om twee keer te draaien: een tweede keer vindt niemand en schrijft `Country facts: nobody to read.`.
Een run die stopt, bijvoorbeeld bij drie mislukte verzoeken op rij, gaat bij de volgende keer verder met wie nog mist.
Een gewone run slaat de twee feiten ook op, voor de personen die hij zelf leest.

### De clubs van de tegenstanders

Elke wedstrijd hangt aan een club (`matches.club_id`, zie _De tabellen `clubs` en `club_names`_ in de [README van `@fansite/db`](../../packages/db/README.md)).
Een club is één artikel op de Nederlandse Wikipedia, met een vaste slug voor zijn adres.
Een titel die een doorverwijzing is, telt als het artikel waar hij naar verwijst (zie _Een doorverwijzing is hetzelfde artikel_).
De regels staan op één plek, `createClubBook` in [`clubs.ts`](../../packages/db/src/clubs.ts) van het package, en de import van de wedstrijden past ze toe op elke wedstrijd die hij schrijft:

1. De reader leest de pagina van de link bij de tegenstander (`[[Telstar (voetbalclub)|Telstar]]` geeft `Telstar (voetbalclub)`), zoals bij de spelers.
   De naam is de tekst die de pagina toont, zoals voorheen.
2. Heeft de wedstrijd een artikel, dan zoekt de import de club met dat artikel.
   Is er geen, dan neemt de club met die naam het artikel als hij er nog geen heeft (een club die de migratie van alleen een naam maakte).
   Is ook die er niet, dan maakt de import een nieuwe club.
3. Heeft de wedstrijd geen artikel, dan zoekt de import de club op naam, ook tussen de andere namen (`club_names`).
   Hoofdletters, accenten en leestekens tellen niet mee: `N.E.C.` en `NEC` zijn dezelfde naam.
   Is er geen, dan maakt hij een nieuwe club zonder artikel.
4. De slug van een nieuwe club komt van de naam, zonder accenten, punten en apostrofs, met letters zonder los accent uitgeschreven (`N.E.C.` geeft `nec`, `Be Quick '28` geeft `be-quick-28`, `Lillestrøm SK` geeft `lillestrom-sk`).
   Heeft een andere club de slug al, dan komt er `-2` achter, dan `-3`, enzovoort.
   `kies` is nooit een slug, want de site gebruikt `kies` zelf in een adres, zoals `/wedstrijden/resultaten/kies`.
   Een club houdt zijn slug, ook als zijn naam verandert.
5. Schrijft Wikipedia de naam van een club die we al hebben anders, dan komt die naam bij de andere namen.
   Is de wedstrijd van het nieuwste seizoen dat we van de club hebben, dan wordt het de naam van de club, en de oude naam komt bij de andere namen.
   Een naam die de club al had, verandert niets, zodat twee schrijfwijzen in één seizoen niet om de beurt de naam zijn.
   Een naam van een andere club blijft bij die club.
   De redactie kan er namen bij zetten met een lijst van namen in het beheer (`/beheer/clubs`): elke naam daarvan komt ook in `club_names`, zodat de import een hernoemde club als dezelfde club vindt.
   De import bepaalt de naam in de kop en de slug, ook voor een club met zo'n lijst.

Een lijst met volledige namen gaat vóór deze regels (`clubFullNames` in [`src/club-names.ts`](src/club-names.ts)).
Ze zegt van een club hoe hij heet en welke andere schrijfwijzen dezelfde club zijn, zoals `Excelsior Rotterdam` met `Excelsior` en `SBV Excelsior`.
De lijst heeft ook de schrijfwijzen van de oude eindstanden van 1990/91 tot en met 2002/03, zoals `NAC` voor `NAC Breda` (#1964).
Daar is de volledige naam de naam die de club nu op de site heeft, dus de run zet alleen de schrijfwijzen in `club_names`.
De import zoekt een naam eerst in die lijst, met of zonder artikel, en een naam die erin staat is altijd de volledige naam.
Een club die de import onder zo'n naam maakt, krijgt de slug van de volledige naam (`excelsior-rotterdam`) en de andere schrijfwijzen als andere namen.
Een naam die niet in de lijst staat, werkt zoals hierboven: `Excelsior Maassluis`, een amateurclub in de beker, is een andere club.

De lijst herstelt ook wat er al in de database staat.
Aan het begin van elke run, vóór een seizoen wordt gelezen, zoekt de import de clubs van de lijst die er twee keer staan of onder een andere naam (`repairKnownClubs`, dat `repairClubs` draait, zie de README van `@fansite/db`).
Hij voegt ze samen en zet de volledige naam en de slug goed, in een eigen transactie.
Het herstel wacht dus niet op een seizoen dat te lezen is: ook als de import van het seizoen stilstaat, bijvoorbeeld op een datum die de reader niet kent, staan de clubs goed.
Het commando voor een afgelopen seizoen (`pnpm import:season`) herstelt de clubs ook, vóór hij het seizoen leest.
Hebben twee van die clubs elk een eigen artikel dat geen doorverwijzing is, dan laat hij ze staan en zegt dat in het logboek: één artikel is één club.
Elke samenvoeging, naamswijziging en nieuwe naam staat in de uitvoer van de run, met `Clubs:` vooraan:

```text
Clubs: merged club 'Excelsior' into club 'Excelsior Rotterdam'
```

Een tweede run verandert niets en schrijft geen regel.
Faalt het herstel, dan stopt de import niet.
De run schrijft `Clubs: warning, clubs not repaired: <reden>`, de waarschuwing komt in `match_imports` (`last_warning`) van het lopende seizoen, en de volgende run probeert het opnieuw.

Een club aan de lijst toevoegen:

1. Controleer dat het dezelfde club is, op Wikipedia: één artikel.
   Een ander artikel is een andere club, ook als de naam erop lijkt.
2. Zet in `clubFullNames` een regel met `name` (de volledige naam) en `aliases` (de andere schrijfwijzen, zoals Wikipedia ze in wedstrijden schrijft).
   Een naam staat hoogstens één keer in de lijst, hoofdletters, accenten en leestekens niet meegeteld.
3. Zet een test in [`src/import-matches.test.ts`](src/import-matches.test.ts) bij _a club the list of full names knows_.
4. De volgende run voegt de dubbele club samen, vóór hij een seizoen leest.
   De wedstrijden van elk seizoen gaan mee naar de club die blijft, ook die van seizoenen die de import niet meer leest.

`otherClubGroups` in `relevance-terms.ts` is een andere lijst met een ander doel, het filter van de koppen, en blijft zoals hij is.

### Het nummer van clubs zonder artikel

Een club die uit de oude Fansite kwam, heeft vaak geen artikel op Wikipedia en dus geen Wikidata-nummer (#1341).
Zonder nummer leest de importer zijn stadions niet, en krijgt een oude wedstrijd bij die club geen stadion.
De gewone import zoekt daarom elke club zonder nummer één keer, direct na de landen van de clubs en vóór de stadions.

Wikidata zelf kan hij niet doorzoeken: de `robots.txt` van `www.wikidata.org` verbiedt `/w/` (`api.php`) en `Special:Search`, en die van `query.wikidata.org` verbiedt `/sparql`.
Toegestaan is alleen `Special:EntityData`, het item zelf.
Daarom vraagt de importer de Nederlandse en de Engelse Wikipedia om de pagina-informatie van een artikel met precies de naam van de club (`/wiki/<naam>?action=info`), neemt het Wikidata-nummer van dat artikel, en leest het item.
De regel voor zekerheid:

- het item is een voetbalclub (`P31` is `Q476028`) en heeft hetzelfde land (`P17`) als de club bij ons, waarbij het Verenigd Koninkrijk past bij elk van de vier landen;
- precies één item voldoet: twee artikelen met hetzelfde item tellen als één, en een item van een vrouwenelftal of een tweede elftal heeft een ander soort en valt af;
- geen andere club heeft dat nummer.

Dan krijgt de club het nummer met de herkomst `name` (`clubs.wikidata_source`, "Op naam gevonden" in Beheer).
Bij geen of meer dan één kandidaat, of een nummer van een andere club, schrijft de importer niets en zet hij een regel in het logboek met het aantal kandidaten.
Een club zonder land, met een nummer, of waarvan de redactie het nummer leegmaakte, zoekt hij niet; de redactie vult het nummer in op de pagina van de club onder Stadions in Beheer.
Een club wordt één keer gezocht (`clubs.wikidata_searched_at`), en een verzoek dat mislukt laat hem ongezocht, met de pauzes en de stops van de import.
Een titel die een doorverwijzing is, zoals `West Ham United` op de Engelse Wikipedia, heeft geen eigen item: de importer volgt hem naar het artikel (`?action=raw`, zoals het boek van de clubs doet) en leest de pagina-informatie van dat artikel.
Het logboek heeft één regel: `clubs (number by name): N clubs searched on Wikipedia, N got a number, N did not`.

`pnpm run import:club-numbers` (op de host `import.mjs --club-numbers`) doet alleen dit, onder de lock van de import.
Een tweede keer vindt niemand en schrijft `Clubs: no clubs to search.`.

### De stadions van de clubs

De importer leest de thuisvelden van elke club met een Q-nummer uit Wikidata (#1298): de uitspraken `P115` met hun begin (`P580`) en einde (`P582`), en van elk stadion het label, de plaats (`P131`) en de coördinaten (`P625`).
Hij maakt er stadions (`stadiums`, met een naam in `stadium_names`) en thuisvelden (`club_home_grounds`) van.
Wat hij schrijft:

- **Een stadion met dit Wikidata-nummer** wordt bijgewerkt.
  Een stadion zonder nummer met dezelfde naam bij dezelfde club (zonder letters, accenten of leestekens te tellen) krijgt het nummer, in plaats van dat er een tweede stadion komt.
  Anders ontstaat een nieuw stadion met het label als enige naam.
- **De plaats en de coördinaten** komen uit Wikidata, met de markering `wikidata`.
  Een stadion waarvan de redactie ze zette (`manual`) verandert niet.
  De straat en de postcode schrijft de importer nooit.
  Een stadion zonder plaats en zonder coördinaten in Wikidata blijft zoals het was.
- **De thuisvelden van een club** komen op volgorde van `P580`, met als begin het seizoen waarin die datum valt, of de dag als de datum een dag is.
  Een maand voor juli hoort bij het seizoen dat het jaar daarvoor begon; een jaar zonder maand telt als het seizoen dat in dat jaar begint.
  Een veld zonder begin neemt het einde (`P582`) van het veld ervoor.
  Lukt dat niet, dan schrijft de importer niets voor die club en waarschuwt hij: alleen het eerste veld mag zonder begin.
  Een club zonder `P115` krijgt niets en een regel in het logboek telt hem als gelezen.
- **Een club waarvan de redactie de thuisvelden zette** (`clubs.home_grounds_source` is `manual`) laat de importer staan, en hij vraagt er niets over.
  Een club die de importer zelf las, krijgt `wikidata`.

Een club wordt één keer gelezen (`clubs.stadiums_read_at`), en een verzoek dat mislukt laat hem ongelezen, zoals bij het land van een club.
Elk item vraagt hij één keer, ook als meer clubs een stadion of een plaats delen, met de pauzes en de stops van de import.
Een club wordt in één keer opgeslagen nadat al zijn verzoeken lukten.
De gewone import doet het voor een club die nieuw een Q-nummer kreeg, direct na de landen van de clubs.
Na afloop koppelt hij de wedstrijden zonder stadion die nu zeker bij een stadion passen (`linkMatchesToStadiums`).
Het logboek heeft er één regel voor: `stadiums: N clubs read from Wikidata (...), N stadiums made and N updated, N home grounds written, N matches linked`.

**Eenmalig na de uitrol op acceptatie:** `pnpm run import:stadiums` (op de host `import.mjs --stadiums`) leest elke club met een Q-nummer die nog geen `stadiums_read_at` heeft, onder de lock van de import.
Het is veilig om twee keer te draaien: een tweede keer vindt niemand en schrijft `Stadiums: no clubs to read.`.
Een run die stopt gaat de volgende keer verder met wie nog mist.

### Het stadion van wedstrijden die er geen hebben

De wedstrijden van de oude Fansite hebben geen tekst voor het stadion, en de importer vult `matches.stadium_id` voor hen in (#1293).
Een gespeelde wedstrijd zonder stadion en zonder tekst krijgt het thuisveld van de thuisclub op de dag van de wedstrijd, uit `club_home_grounds`: dat van sc Heerenveen bij een thuiswedstrijd, dat van de tegenstander bij een uitwedstrijd.
Het is het laatste veld van de club dat op die dag was begonnen, dus een club die later verhuisde krijgt op een oude wedstrijd het oude veld.
De importer laat een wedstrijd zonder stadion als hij het niet zeker weet:

- **Neutraal terrein:** een finale, een wedstrijd van de Johan Cruijff Schaal en een bekerwedstrijd in mei of juni.
  De oude Fansite noemt geen ronde voor een bekerwedstrijd, en de finales van de KNVB Beker waren in mei.
  Deze regel staat op één plek: `isOnNeutralGround` in `packages/db/src/stadiums.ts`.
  Het kenmerk `matches.neutral`, dat in de cijfers telt, gebruikt een strengere regel: `isNeutralMatch`, alleen de ronde `Finale` van de KNVB Beker en de Johan Cruijff Schaal (#1855).
  De importer zet het bij elke wedstrijd van Wikipedia en van de oude Fansite, ook bij een bestaande, en laat een waarde van de redactie staan.
- **Geen thuisveld:** de thuisclub heeft er geen, of geen dat op die dag al was begonnen.
- **Een tekst die bij geen stadion past:** de bron noemt een naam, en die vervangt de importer niet door een gok.
- **Een wedstrijd waarvan de redactie de gegevens invoerde:** een leeg stadion kan dan haar keuze zijn.

Een wedstrijd die een stadion heeft, verandert niet.
De gewone import doet het na de andere stappen, zodat een nieuwe wedstrijd zonder stadion er vanzelf een krijgt; alleen de ruststanden uit de doelpunten komen daarna.
Het logboek van de gewone import heeft er alleen regels voor als hij een wedstrijd vulde; de opdracht noemt ook wat hij oversloeg.
De regels zijn: `Stadiums of matches: N filled from the home grounds, M left without.`, en per reden een regel `Stadiums of matches: N left, <reason>.`.

**Eenmalig na de uitrol op acceptatie:** `pnpm run import:fill-stadiums` (op de host `import.mjs --fill-stadiums`) vult de wedstrijden van 1990/91 tot en met 2006/07, onder de lock van de import, en zegt hoeveel het vulde en hoeveel het oversloeg, met de reden.
Draai het pas als de thuisvelden van de clubs er zijn (`import:stadiums`, #1298).
Het is veilig om twee keer te draaien: een tweede keer vindt niets meer en schrijft `Stadiums of matches: nothing to fill.`, of alleen de wedstrijden die het oversloeg.

### De ruststand uit de doelpunten

De gewone import werkt als allerlaatste stap de ruststanden bij (`src/update-half-times.ts`, de stap `updateHalfTimeFromGoals` in `@fansite/db/half-time-from-goals`).
Een gespeelde wedstrijd zonder bewaarde ruststand krijgt er een met de bron `doelpunten`, als elk doelpunt een minuut heeft, de doelpunten bij de uitslag passen en geen doelpunt in minuut 46 of 47 zonder blessuretijd staat.
Een ruststand met die bron wordt ververst, of leeg gemaakt als de doelpunten niet meer voldoen; een ruststand van de redactie of van het archief van de Fansite verandert nooit.
De regel is `Scores at half-time from the goals: N filled, M refreshed, K emptied.`, en de import schrijft haar alleen als er iets veranderde.
Een fout is een waarschuwing, geen mislukte import.

### Spelers van tegenstanders zoeken op Wikipedia

De gewone import zoekt de namen van regels van de tegenstander die de koppeling hieronder niet kan koppelen: de naam past bij niemand of bij meer dan één persoon (#1678).
Regels van ons, namen op `opponentPersonExceptions` (voor die club) en clubs zonder Wikidata-nummer slaat hij over.
De stap staat in `src/search-opponent-persons.ts`, na de gegevens uit Wikidata en vóór de koppeling.

- **Hoeveel:** hoogstens 50 namen per run, de namen met de meeste regels eerst, met al hun clubs en seizoenen tegelijk.
- **Verzoeken:** eerst het artikel met precies de naam (`?action=raw`, met de doorverwijzingen), dan de pagina-informatie (`?action=info`) en het item (`Special:EntityData`).
  Blijft er een club of seizoen over, dan hetzelfde voor "Naam (voetballer)".
  Alles gaat via de fetcher, met 250 milliseconden ertussen.
- **Wat past:** het item is een mens en noemt bij `P54` de club (`clubs.wikidata_id`), met een begin- of einddatum, in een periode die het seizoen (1 juli tot en met 30 juni) raakt.
  Een ontbrekende datum is open, en een uitspraak met de rang "deprecated" telt niet.
  Anders blijft de regel een naam.
- **Personen:** de persoon met dat Q-nummer of dat artikel, anders een nieuwe, met de naam volgens dezelfde regels als de andere personen.
  De regels zonder persoon met die naam, club en dat seizoen krijgen hem direct.
  De volgende run leest zijn gegevens uit Wikidata.
- **Geheugen:** `opponent_name_searches` onthoudt per naam, club en seizoen wanneer er gezocht is.
  Na 180 dagen zoekt de import opnieuw, en een nieuwe club of een nieuw seizoen bij de eerstvolgende gelegenheid.
- **Fouten:** een naam waarvan een verzoek mislukt, wordt niet onthouden.
  Na drie mislukte verzoeken op rij stopt de stap, en bij `robots.txt` of een verzoek om te wachten meteen.
  Het is een waarschuwing en de import mislukt niet.
- **Logboek:** `Opponents' names: N searched, P new persons, R rows linked, W without a fitting article.`
  Het noemt niemand, en `pnpm run import:status` toont hoeveel namen nog niet gezocht zijn.

### Een speler van de tegenstander krijgt een persoon

De gewone import geeft de regels van de tegenstander in de wedstrijdgegevens hun persoon (`match_appearances.person_id`, #1544), na de stappen die personen maken.
Een keuze van de redactie in het beheer (#2356) gaat voor elke regel hieronder.
Ze geldt voor een club en een naam (gevouwen als bij regel 3), in alle wedstrijden, en kan ook "heeft geen profiel" zijn.
Ze staat in `opponent_person_choices`, met wie haar maakte en wanneer.
`applyOpponentChoices` in `packages/db/src/opponent-choices.ts` geeft de regels met die naam en hun doelpunten de gekozen persoon, ook als ze een andere hadden.
De koppeling van doelpunten en de zoekactie op Wikipedia slaan zulke regels over.
"Laat de import weer kiezen" haalt de keuze weg (`removeOpponentChoice`): de regels verliezen hun persoon, krijgen die van de regels hieronder terug, en de zoekactie vergeet dat ze de naam al zocht.
Bij het samenvoegen van personen of clubs verhuist de keuze mee; hebben beide clubs er een voor de naam, dan wint die van de club die blijft.

Op een profiel kunnen ook schrijfwijzen staan (`person_spellings`, #2398): andere spellingen van de naam die bronnen gebruiken.
Een schrijfwijze telt als de naam van de persoon, bij elke club, in regel 1 en 3 hieronder; de regels 5 tot en met 7 kijken alleen naar namen.
Past een naam zo bij twee personen, door naam of schrijfwijze, dan koppelt de import niet.
Ook de stap `doelpunten tegen ons` van `import:old-site` en onze eigen selecties, opstellingen, wedstrijdgegevens en doelpunten gebruiken ze.
Bij ons wint een rij die al onder precies die naam in de selectie staat, en een rij houdt de persoon die ze heeft.
Een weggehaalde schrijfwijze blijft bewaard met `removed_at`: ze maakt geen nieuwe koppeling, en `doelpunten tegen ons` haalt een koppeling die ermee gemaakt is niet weg.
Dat geldt ook voor onze eigen doelpunten bij het opnieuw lezen van een seizoen, en voor een speler van ons in wedstrijdgegevens die er al staan.
Een profiel van de redactie met alleen een achternaam koppelt bij tegenstanders alleen op een schrijfwijze van twee woorden of meer.

De regels staan in `linkOpponentPersons` in `packages/db/src/opponent-persons.ts`, in deze volgorde:

1. de selectie van de club (#1542);
2. een doelpunt van dezelfde wedstrijd dat naar de regel wijst en een persoon heeft;
3. de naam die na het vouwen gelijk is aan de naam van precies één persoon (#2355).
   Het vouwen is `nameKey` in `@fansite/shared/player-name`: kleine letters, geen accenten, een streepje, punt of apostrof wordt een spatie, Þ wordt "th" en ð wordt "d".
   "Jan Test jr." en "Jan Test" blijven zo twee personen;
4. dezelfde gevouwen naam bij dezelfde club: een andere regel van die club, in elk seizoen en van elke bron, heeft die naam en een persoon, en alle zulke regels delen één persoon.
   Zo volgt een bijnaam de koppeling die een doelpunt al maakte;
5. een naam die alleen in een tussennaam verschilt, als die bij precies één persoon past (#2204).
   "Jan Pieter Jansen" past zo bij "Jan Jansen", en andersom.
   Daarvoor hebben beide namen minstens twee woorden, is de ene langer en zijn het eerste en het laatste woord gelijk.
   Alle woorden van de korte naam staan in dezelfde volgorde in de lange, en het tussenvoegsel van de persoon staat in beide.
   "Jan Berg" past dus niet bij "Jan van den Berg";
6. een naam van twee woorden of meer die het begin is van de langere naam van precies één persoon (#2355);
7. een naam die in één letter verschilt (een letter erbij, eraf of een andere) van de naam van precies één persoon (#2355).
   Een verwisseling van twee letters telt als twee.

De regels 6 en 7 koppelen alleen een persoon die de club kent: hij staat in de selectie van de club, heeft een regel als speler van de tegenstander in een wedstrijd tegen ons van die club, maakte een doelpunt voor die club of een eigen doelpunt tegen haar, of miste een strafschop voor haar, in elk seizoen.
Ze willen ook één kandidaat in alle personen: past er een tweede, dan blijft de regel leeg.
Een naam die één letter afwijkt van een persoon die de club niet kent, blijft dus staan: namen als "Kool" en "Knol" zijn twee mensen.
Past de naam bij niemand of bij meer dan één persoon, dan blijft de regel leeg.
Een regel die al een persoon heeft, verandert niet, en een regel van ons komt er niet in.

De regels 3 tot en met 7 koppelen op naam.
Die ene persoon moet op de wedstrijddag 15 tot en met 40 jaar zijn (#2396, `impossibleAge` in `packages/db/src/impossible-ages.ts`), anders blijft de regel leeg.
Kennen we alleen het jaar of de maand van geboorte, dan telt de dag die het gunstigst is.
Zonder geboortedatum geldt de grens niet, en ze kiest nooit tussen twee personen.
De selectie en een doelpunt (regels 1 en 2), de Wikipedia-pagina van een doelpunt en een keuze van de redactie gaan zoals hiervoor.
Het logboek telt wie om zijn leeftijd open bleef, met `left without (their age cannot be)`.
De zoekactie op Wikipedia zoekt zo'n naam niet.
Bestaande koppelingen haalt de import niet weg: die staan in het beheer op `/beheer/spelers/kwaliteit/leeftijd`.

Slaat de import veranderde wedstrijdgegevens opnieuw op, dan maakt `storeRecord` (`src/store-match-record.ts`) de regels van de opstelling nieuw (#2395).
Een speler die er al stond, houdt zijn persoon, op kant en naam (`nameKey`), ook als intussen een tweede persoon zo heet.
Bij twee spelers met één naam gaan eerst die met hetzelfde rugnummer samen, en de rest in de volgorde van de gegevens.
Alleen een paar op `opponentPersonExceptions` houdt hem niet, en een keuze van de redactie gaat voor.
Een foute koppeling of een naamgenoot herstelt de redactie met een keuze in het beheer (zie hierboven).
Daarnaast houdt `opponentPersonExceptions` in `packages/db/src/persons.ts` (naam en club) nieuwe koppelingen van een naam tegen; een bestaande koppeling haalt die lijst niet weg, tot de import de gegevens van die wedstrijd opnieuw opslaat (#2395).
De stap staat in `src/link-opponent-persons.ts`, en het logboek zegt hoeveel regels via een doelpunt, via de naam, via dezelfde naam bij de club, via een naam zonder tussennaam, via het begin van een naam, via één letter verschil, niet (de naam past bij niemand) en niet (de naam past bij meer dan één persoon) een persoon kregen: `Opponents' players: N got a person through a goal, M through the name, …`.
Elke koppeling via dezelfde naam bij de club, een naam zonder tussennaam, het begin van een naam of één letter verschil krijgt een eigen regel, met de naam in de opstelling, de naam van de persoon en de club, zodat een verkeerde koppeling te vinden is: `Opponents' players: 'Jan Pieter Jansen' of N.E.C. got the person 'Jan Jansen' through a name without a middle name.`
`pnpm run import:match-records` schrijft die regels ook.
Een tweede run wijzigt niets en zegt alleen hoeveel regels leeg bleven.

### Een doelpuntenmaker zonder opstelling

Voor een scorer die in geen opstelling staat, kiest de redactie per wedstrijd en naam (#2392), in `opponent_scorer_choices`.
De keuze gaat voor de pagina van de scorer en voor elke regel van de import, en telt voor elk doelpunt van de tegenstander met die naam in die wedstrijd, ook een eigen doelpunt.
Wijst zo'n doelpunt naar een regel van een latere opstelling, dan krijgt die regel dezelfde keuze, tenzij de redactie voor die regel zelf koos (club en naam).
`applyOpponentChoices` zet ze terug na elke stap die doelpunten of opstellingen schrijft: `storeGoals`, `insertGoals`, het formulier en het live verslag, `linkOpponentPersons`, `linkOpponentGoals` en elke stap van de import van de oude fansite.
Een nieuwe plek die doelpunten schrijft, roept hem ook aan.
"Laat de import weer kiezen" (`removeScorerChoice`) geeft de doelpunten de persoon van hun pagina terug, en anders wat een volgende import kiest.
Bij het samenvoegen van personen verhuist de keuze mee.

### Een doelpunt van de tegenstander krijgt zijn persoon

Een doelpunt van een tegenstander met een `wikipedia_page` en zonder `person_id` krijgt de persoon van die pagina (#918).
De regel staat in `linkOpponentGoals` in `packages/db/src/opponent-persons.ts`: de persoon die `person_pages` voor de titel kent, anders de persoon wier artikel het is.
Twee stappen draaien hem, voor elk seizoen en elke bron: de gewone import (vóór de regels van de tegenstander, want een doelpunt geeft ook zijn regel een persoon) en elke `import:season`, dus ook `import:seasons`.
Een doelpunt wordt opgeslagen vóór zijn persoon bestaat: de persoon komt van een latere stap, en daarna legde alleen de stap van het programma van 2006/07 de koppeling nog, bij een run van dat seizoen.
Wat de regel niet doet:

- Een doelpunt dat al een persoon heeft, verandert niet, en een eigen doelpunt of een doelpunt van ons komt er niet in.
- Een doelpunt van een wedstrijd waarvan de redactie de doelpunten wijzigde (`goals_edited` in `match_edits`) verandert niet.
- Kent niemand de pagina, of is de titel van de Engelse Wikipedia (`persons.english_title`), dan blijft het doelpunt zoals het is, zonder fout.
  De regel maakt geen persoon: dat doet de zoekstap hierboven.

Het logboek zegt `Opponents' goals: N got a person through the page of the scorer, M left without (nobody has the page).`, en zegt niets als er niets te koppelen was.
De regel doet hetzelfde voor `match_penalty_misses` (zie _De gemiste strafschoppen_).
`pnpm run import:status` noemt per seizoen de doelpunten van tegenstanders zonder persoon: `Opponent goals without a person 2006/07: N of M: P with a page, S with a surname only, O with another name and no page`.
Een doelpunt met een pagina is te koppelen zodra een persoon die pagina heeft; een achternaam zonder pagina koppelt de importer niet, want dat is raden.

### De selectie van de clubs die we treffen

De gewone import leest de huidige selectie van elke club waartegen we dit seizoen spelen, in de competitie of in de beker (#1541).
Het is één verzoek per club, voor het artikel van de club (`clubs.wikipedia_page`), via de fetcher met zijn regels, en een club hoogstens eens per 7 dagen.
Een club zonder artikel wordt niet gelezen, en een club die we dit seizoen niet treffen ook niet.
De stap staat in `src/import-club-squads.ts`, na de stap voor de wedstrijden en vóór de gegevens uit Wikidata, en vóór de koppeling van de spelers van de tegenstander (zie hierboven), zodat die regels in dezelfde run hun persoon krijgen.

`src/read-club-squad.ts` leest de tabellen onder het kopje Selectie, Huidige selectie, Spelerskern of Eerste selectie, tot het volgende kopje van hetzelfde niveau.
Zo'n kopje mag het seizoen van nu noemen, zoals "Selectie 2026/27".
Heeft het artikel geen van die kopjes, dan leest het de tabellen onder Eerste elftal.
Dat doet het niet bij een artikel met een kopje als "Selectie 2025/26", want dat is de selectie van een ander seizoen.
Werkt de schrijver zo'n kopje bij naar het seizoen van nu, dan leest het die selectie.
Noemt de tekst daar "Selectie" met een ander seizoen dan het huidige, dan weigert het die.
Het gebruikt de cellen, de namen en de kopjes van de lezer van onze eigen selectie.
Een sjabloon bij de naam, zoals een vlag of het teken van de aanvoerder, hoort niet bij de naam.
Een gewone cel over de hele breedte met de naam van een linie telt als kopje.
Een andere cel over de hele breedte is een noot, zoals "Statistieken bijgewerkt tot …", en geeft geen waarschuwing.
Heeft de tabel kolomkoppen, dan vindt het de kolommen Nr., Naam en Positie daaraan, en een tweede kopregel zonder kolom voor de naam verandert die niet.
Heeft ze die niet, dan heeft ze de vorm van onze tabel: rugnummer, vlag, naam, en de positie uit het kopje van de groep.
Verhuurde spelers en de staf komen niet in de selectie.
Staan ze onder een eigen kopje, dan slaat de lezer dat stuk over.
Kondigt een regel in een tabel ze aan, dan leest hij de rest van die tabel niet.
Een tabel met zo'n bijschrift slaat hij helemaal over.
Zo'n kopje begint met "verhuurd" of "uitgeleend", of eindigt op "staf", zonder "spelers" of "selectie" erin.

Wat het leest, moet door de controle van onze eigen selectie komen (`checkSquad`): 18 tot 45 spelers, minstens 2 doelmannen, elke linie bezet en geen speler dubbel.
Een naam zonder letters keurt de hele selectie ook af, want dan zijn de kolommen verschoven.
Een artikel zonder dat kopje of zonder tabel, een tabel zonder leesbare rij en een selectie die de controle niet haalt, geven één regel in het logboek en laten de rijen van de club staan.
Die regel zegt waarom, zoals `Club squads: warning, <club>: the article has no section Selectie, the rows stay`.

`club_squad_players` bewaart per club de spelers van de selectie: de naam, het rugnummer en de positie als de tabel ze heeft, de persoon, en wanneer de selectie voor het laatst werd gelezen.
Een speler met een link naar een artikel is een persoon (`persons.wikipedia_page`), zoals bij onze selectie; een speler zonder artikel blijft een naam.
Wie uit de tabel verdwijnt, verdwijnt uit de rijen van de club.
Een tweede run binnen 7 dagen vraagt niets, en na 7 dagen worden de rijen bijgewerkt en niet verdubbeld.
Heeft een speler met een artikel nog geen persoon, omdat Wikipedia de titel niet beantwoordde, dan wacht de club één dag in plaats van zeven.

`club_squad_imports` heeft per club de gezondheid, met de velden van `squad_imports`.
`pnpm run import:status` toont een regel met het aantal clubs, en de gebruikelijke regels voor elke club die niet gezond is, zodat een club die steeds faalt opvalt.
Het maakt de uitkomst van `import:status` niet rood: een artikel zonder selectie komt vaak voor.
Het wachten is `retry_at`: 7 dagen na een lezing die een antwoord kreeg, een uur na een verzoek dat faalde.
De voorbeschouwing toont er de oude bekenden uit, in de kaart _Oude bekenden_ (#2586).
Die kaart leest alleen de rijen met een persoon, en staat er niet als de selectie langer dan 28 dagen geleden is gelezen.
De site vraagt Wikipedia zelf niets.

### Een doorverwijzing is hetzelfde artikel

Op de Nederlandse Wikipedia is `AZ Alkmaar` een doorverwijzing naar `AZ (voetbalclub)`, en `SBV Excelsior` een naar `Excelsior Rotterdam`.
Een wedstrijd die zo'n titel linkt, hoort bij de club van het artikel waar de titel naartoe gaat, niet bij een tweede club.
De import vraagt dat aan Wikipedia, per titel één keer, en onthoudt het antwoord in de tabel `club_pages` (zie de [README van `@fansite/db`](../../packages/db/README.md), _De tabel `club_pages`_):

- Een titel die in `club_pages` staat of de titel van het artikel van een club is, kost geen verzoek, ook niet in een volgende run of bij het uurlijkse seizoen.
- Een andere titel vraagt de import één keer op met de fetcher: dezelfde User-Agent, `robots.txt` en alleen `/wiki/<titel>?action=raw`, bij de Nederlandse Wikipedia.
  De titels van de Europa League-wedstrijden van 2012/13 zijn ook titels van de Nederlandse Wikipedia, want de reader zet de Engelse namen om (`europaLeagueClubs`).
  Dat gebeurt vóór de transactie van het seizoen, dus er is geen verzoek terwijl rijen op slot zitten.
- Begint de tekst met `#REDIRECT` of `#DOORVERWIJZING` (hoofdletters tellen niet mee), dan is het doel de titel tussen `[[` en `]]`, zonder `|…` of `#…`.
  Een doel dat zelf een doorverwijzing is, volgt de import ook, hoogstens drie keer.
  Een doel dat al in `club_pages` staat, kost geen verzoek: de import neemt het artikel van die club.
- De import bewaart niets uit de tekst van een artikel, alleen of de titel een doorverwijzing is en naar wat.
  Elke titel op de weg staat daarna in `club_pages` bij de club, het artikel zelf ook.
- Faalt een verzoek (netwerk, status, `robots.txt`), of is de tekst een doorverwijzing zonder doel, een kring of een keten van meer dan drie, dan maakt de import geen club op een gok.
  De run van het seizoen valt, zoals bij elke pagina die niet te lezen is, met `the article of a club, <titel>: <reden>`, en de volgende run probeert het opnieuw.
  Dat geldt ook voor een titel die niet bestaat (404): wie een rode link naar een club in een seizoen ziet, krijgt een fout in plaats van een club zonder artikel.

Staat een club al onder de titel van een doorverwijzing in de database, dan herstelt de import dat aan het begin van elke run (`repairKnownClubs`, naast het herstel van de lijst hierboven):

1. De import vraagt de titel van elke club die nog niet in `club_pages` staat één keer op.
   Een run waarin alle titels erin staan, vraagt niets en schrijft niets.
2. Clubs die op hetzelfde artikel uitkomen, zijn één club (`repairClubPages` in `@fansite/db/clubs`, in een transactie per artikel).
   De club met het artikel blijft; zijn er meer, dan die met de meeste wedstrijden, dan de oudste.
   Heeft geen club het artikel, dan krijgt de club dat als `wikipedia_page` en blijft staan: `BV De Graafschap` wordt het artikel `De Graafschap (voetbalclub)` en blijft de club `de-graafschap`.
3. De wedstrijden en de andere namen van de club die weggaat, gaan naar de club die blijft, en zijn naam wordt een andere naam.
   De club die blijft houdt zijn slug en zijn naam; de slug van de club die weggaat vervalt zonder omleiding.
4. Elke samenvoeging en elke titel die erbij komt, staat in de uitvoer met `Clubs:` vooraan:

```text
Clubs: merged club 'AZ' into club 'AZ'
Clubs: title 'AZ Alkmaar' is a redirect to 'AZ (voetbalclub)', the article of club 'AZ'
```

Dit herstel gaat vóór dat van de lijst met volledige namen, zodat twee clubs die één artikel zijn, geen waarschuwing meer geven.
Faalt een verzoek, dan komt `Clubs: warning, club pages not checked: <reden>` in de uitvoer en in `match_imports` (`last_warning`), het herstel van de lijst gaat gewoon door en de volgende run probeert het opnieuw.
Heeft de omgeving geen Wikipedia om uit te lezen, dan slaat de import het over.

Twee clubs die elk een eigen artikel hebben dat geen doorverwijzing is, blijven twee clubs: `Excelsior Maassluis` is een andere club dan `Excelsior Rotterdam`.

Een wedstrijd kan van club veranderen als Wikipedia een ander artikel linkt; dan telt hij als bijgewerkt.
De import verwijdert nooit een club, ook niet als er geen wedstrijd meer aan hangt (zoals de verzonnen clubs van de seed): de queries tonen alleen clubs met een wedstrijd.

Elke nieuwe club, elk artikel dat een club krijgt en elke naam die hij bijmaakt, krijgt een regel in het logboek van de run, naast de regel van de wedstrijden:

```text
Matches 2026/27: 35 new, 0 updated, 0 unchanged, 0 removed; table of 18 clubs for 2026-10-24
Matches 2026/27: new club 'Telstar' (article 'Telstar (voetbalclub)')
Matches 2026/27: new club 'SV Proefdorp', with no article
Matches 2026/27: article 'PEC Zwolle' for club 'PEC Zwolle'
Matches 2026/27: club 'Telstar' is now called 'Telstar 1963'
Matches 2026/27: new name 'Telstar' for club 'Telstar 1963'
Matches 2026/27: name 'Excelsior' stays with club 'Excelsior', not added to club 'Quick'
```

Het herstel van een dubbele club staat er niet bij: het draait vóór de seizoenen, en zijn regels beginnen met `Clubs:` (zie hierboven).

Een club is geen persoon, dus de regels hebben alleen de naam en het artikel.
De eerste lezing van een seizoen schrijft een regel per club, zo'n zeventien; daarna komt er alleen een regel als er iets nieuws is.
Een club die niet in de lijst met volledige namen staat en toch twee keer voorkomt, voegt de projecteigenaar samen met de hand (zie de README van `@fansite/db`).

### Spelers in of uit de selectie zetten met een lijst

De opdracht `import:squad-list` past de [regel voor de selectie](https://github.com/VincentSmedinga/sc-heerenveen-fansite/issues/3039) toe op een lijst die niet in de repository staat.
De lijst noemt per seizoen wie in de selectie komt en wie eruit gaat.

Voer de opdracht pas uit als [issue 3040](https://github.com/VincentSmedinga/sc-heerenveen-fansite/issues/3040) en [issue 3041](https://github.com/VincentSmedinga/sc-heerenveen-fansite/issues/3041) live staan.
Dan kloppen de aantallen meteen, en blijft het lopende seizoen zoals de redactie het achterlaat.

#### De lijst

De variabele `SQUAD_LIST_FOLDER` noemt de map met de lijst: een absoluut pad, buiten de repository en buiten `public_html`.
In die map staat één bestand, `squad-list.json`.
Het komt nooit in de repository, en de tests gebruiken verzonnen namen.
De vorm staat in [`src/squad-list-file.ts`](src/squad-list-file.ts), als strikt schema van zod met een versienummer.

```json
{
  "version": 1,
  "seasons": [
    {
      "season": "1995/96",
      "add": [
        { "name": "Jan Voorbeeld" },
        { "name": "Piet de Proef", "new": true, "position": "doelman", "country": "NL" }
      ],
      "remove": ["Klaas Verzonnen"]
    }
  ]
}
```

- `add` en `remove` mogen ontbreken.
  Een seizoen staat er één keer in.
- `new` zegt dat we de speler misschien nog niet kennen.
  Alleen dan mag de opdracht een persoon aanmaken, en alleen dan mogen `position` en `country` erbij.
  `position` is `doelman`, `verdediger`, `middenvelder` of `aanvaller`, en `country` een landcode van twee letters.

#### Draaien

```sh
pnpm --filter @fansite/importer import:squad-list [--yes] [--names]
```

Op de host is dat `import.mjs --squad-list`, zie [de stappen voor de host](../../docs/acceptatieomgeving.md#de-lijst-voor-de-selectie-op-de-host).
Zonder `--yes` zegt de opdracht alleen wat ze zou doen.
Ze geeft per seizoen alleen aantallen, want het logboek van de host kan openbaar zijn.
`--names` noemt ook de spelers; gebruik die optie alleen op je eigen computer of over SSH.
De opdracht neemt het slot van de import, dus ze draait nooit naast de cronjob.

#### Wat ze doet

Een naam past bij een speler van het seizoen, of bij een persoon die we kennen.
Hoofdletters, accenten, streepjes en punten tellen niet mee, en een andere schrijfwijze van een persoon (`person_spellings`) telt mee.

- **Erbij:** staat de speler al in het seizoen en eruit, dan komt hij terug.
  Anders voegt de opdracht hem toe als we precies één persoon met die naam kennen.
  Kennen we niemand, dan maakt ze een persoon aan als de lijst `new` zegt.
  Twee seizoenen met dezelfde nieuwe naam krijgen dezelfde persoon.
  Kennen we de persoon al terwijl de lijst `new` zegt, dan gebruikt ze die en telt ze hem onder _marked new but known already_.
- Een toegevoegde of teruggezette speler is van de redactie (bron `redactie`), dus de import van het lopende seizoen haalt hem niet weg.
- **Eruit:** zoals de knop _Uit de selectie halen_: de rij blijft, met `in_squad` uit en `removed_by_editors` aan.
  Geen import zet de speler daarna terug, ook niet in het lopende seizoen.
  Wie dat seizoen speelde of scoorde, blijft staan en wordt geteld.
- **Keuze van de redactie:** wie de redactie zelf toevoegde, uit de selectie haalde of terugzette, laat de opdracht met rust.
  Ze leest dat uit het logboek van Beheer.
  Staat `removed_by_editors` aan zonder dat de opdracht dat zelf deed, zoals na een samenvoeging van personen, dan is dat ook een keuze van de redactie.
- Elke wijziging krijgt een regel in dat logboek, zonder account.
- Na een run met `--yes` rekent ze de volledigheid van de seizoenen uit de lijst opnieuw uit.
- Een tweede keer draaien verandert niets.

Past een naam niet, dan verandert de opdracht niets.
Dat is zo als we niemand met die naam kennen en de lijst geen `new` zegt, als er meer dan een persoon of speler zo heet, als een naam niet in het seizoen staat of als twee namen dezelfde speler zijn.
Met `--names` noemt ze elke naam, met de namen die erop lijken.

### De staf van een seizoen uit een lijst

`pnpm --filter @fansite/importer import:staff-list` (op de host `import.mjs --staff-list`) zet de staf van een seizoen in de database, uit een lijst die niet in de repository staat.
De code staat in [`src/staff-list.ts`](src/staff-list.ts), het formaat in [`src/staff-list-file.ts`](src/staff-list-file.ts) en de tabellen `staff_functions` en `season_staff` in het [schema](../../packages/db/src/schema.ts).

#### De lijst van de staf

Het bestand heet `staff-list.json` en staat in de map van `STAFF_LIST_FOLDER`: een absoluut pad, buiten de repository en buiten `public_html`.

```json
{
  "version": 1,
  "functions": [
    { "singular": "Assistent-trainer", "plural": "Assistent-trainers" },
    { "singular": "Verzorger", "plural": "Verzorgers" }
  ],
  "seasons": [
    {
      "season": "1995/96",
      "staff": [
        { "function": "Hoofdtrainer", "name": "Henk Voorbeeld" },
        { "function": "Assistent-trainer", "name": "Jan Testman" },
        { "function": "Verzorger", "name": "Piet Proef" }
      ]
    }
  ]
}
```

- `functions` noemt elke functie, in enkelvoud en meervoud.
  De volgorde in dit blok is de volgorde op de site.
- `function` in `staff` is het enkelvoud van een functie uit `functions`.
  `Hoofdtrainer` hoeft daar niet in te staan.
- Iemand met twee functies in een seizoen staat er twee keer in.
- Een seizoen, een functie of een naam in dezelfde functie en hetzelfde seizoen komt één keer voor.
- Bij een fout in het formaat verandert de opdracht niets.
  Wat er niet klopt, staat er met `--names` bij.

#### De opdracht draaien

```sh
pnpm --filter @fansite/importer import:staff-list
pnpm --filter @fansite/importer import:staff-list --yes
```

Zonder `--yes` zegt de opdracht alleen wat ze zou doen.
De uitvoer geeft alleen aantallen, want het logboek van de host is openbaar.
`--names` noemt ook de namen, op je eigen computer of over SSH.
Ze neemt de lock van de import.

#### Wat de opdracht doet

- **De staf van een seizoen in de lijst wordt gelijk aan de lijst.**
  Ze voegt regels toe, neemt een andere schrijfwijze over en haalt weg wat niet meer in de lijst staat, in één transactie.
  Deze regels hebben de bron `jubileumboek`.
- **Een seizoen dat niet in de lijst staat, blijft zoals het is.**
- **Wat de redactie deed, blijft.**
  Een regel met de bron `redactie` verandert de opdracht niet.
  Haalde de redactie een regel weg, dan blijft die staan met `removed`, en zet de opdracht haar niet terug.
- **Een hoofdtrainer slaat ze niet op**, want die komt uit de periodes in `staff`.
  Ze telt hoeveel er in de lijst staan, en hoeveel daarvan we in dat seizoen niet als hoofdtrainer kennen.
- **De volgorde en de woorden van de functies** volgen de lijst.
  Functies die de lijst niet noemt, komen erachter.
  De woorden van een functie die de redactie maakte, blijven.
- Een tweede keer draaien verandert niets.

De opdracht `remove:centenary-book` haalt ook de regels van deze lijst weg, en de functies die daarna niemand heeft.
De stappen op de host staan in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md), onder _De lijst van de staf op de host_.

### De controles

De import schrijft alleen als alles slaagt.
De controles staan in [`src/check-wikipedia.ts`](src/check-wikipedia.ts):

- sc Heerenveen heeft 34 competitiewedstrijden, in 34 verschillende speelrondes, 17 thuis en 17 uit.
- De stand heeft 18 clubs.
- Per club is gespeeld gelijk aan gewonnen + gelijk + verloren, zijn de punten 3 × gewonnen + gelijk − aftrek en is het doelsaldo gelijk aan voor min tegen.
- Over de hele stand zijn de doelpunten voor gelijk aan de doelpunten tegen, en het aantal gewonnen gelijk aan het aantal verloren.
- De regel van sc Heerenveen in de stand komt overeen met onze eigen uitslagen: gespeeld, doelpunten en punten.

De doelpuntenmakers hebben een eigen controle, die de import niet laat mislukken, want ze zijn een extra.
Per gespeelde wedstrijd is het aantal doelpunten van elke club gelijk aan haar doelpunten in de uitslag, en een eigen doelpunt telt voor de club die ervan profiteert.
Passen ze niet, of is een regel niet te lezen (een doelpunt zonder naam, een sjabloon dat we niet kennen), dan bewaart de import voor die wedstrijd geen doelpuntenmakers en schrijft hij een waarschuwing.
De wedstrijd zelf blijft gewoon staan:

```text
Matches 2026/27: warning, no scorers: Speelronde 2 (Eredivisie): the scorers are 1-2, the result is 2-2
```

Zijn beide velden leeg, dan zijn de doelpuntenmakers nog niet ingevuld.
Dat is gewoon, vlak na een wedstrijd, en geeft geen waarschuwing.
Komen ze later op de pagina, dan neemt de volgende lezing ze over, en een naam die verandert ook.
Een wedstrijd die van de pagina verdwijnt, neemt haar doelpuntenmakers mee.

Het aantal gespeelde wedstrijden vergelijkt de import niet tussen clubs.
Midden in een speelronde verschilt het per club, en dan zou elke controle falen.
De controles kloppen op elk moment.

De uitslagen van alle clubs hebben een eigen controle, die de import niet laat mislukken.
Per club telt de import de uitslagen en vergelijkt hij dat met `played` in de stand van dezelfde lezing.
Wijkt het af, dan staat er een waarschuwing in het logboek en in `match_imports.last_warning`, en de gegevens blijven staan.
Wikipedia werkt de stand en het programma niet op hetzelfde moment bij, dus zo'n verschil kan een uur duren:

```text
Matches 2026/27: warning, league results: the results do not agree with the table: SC Cambuur 9 results against 10 played, Excelsior Rotterdam 9 results against 10 played
```

Een pagina zonder uitslagen van andere clubs geeft geen waarschuwing, want de tabel is dan leeg zonder dat er iets mis is.

### Slaagt of mislukt

De import van de wedstrijden slaagt of mislukt als geheel, in één transactie.
Is een pagina niet te lezen (ook de pagina van de beker), is de opbouw veranderd (een sjabloon dat ontbreekt of niets oplevert, of een gespeelde wedstrijd van sc Heerenveen die we niet kunnen lezen) of faalt een controle, dan verandert er niets in de database.
De laatste goede versie blijft staan.
Alleen een gespeelde wedstrijd houdt het seizoen tegen: een wedstrijd met een score, een verlenging of strafschoppen op de pagina.

Een wedstrijd van sc Heerenveen zonder score die we niet kunnen lezen, laat de import weg (#1979).
Dat kan een datum, een tijd, een tegenstander of een ronde zijn, op elke pagina die de import leest.
De rest van het seizoen wordt bewaard en de lezing telt als geslaagd: `failures_in_a_row` gaat naar 0.
De waarschuwing staat in de uitvoer van de run en in `match_imports.last_warning`:

```text
Matches 2026/27: warning, left out, no score yet: Achtste finale (KNVB Beker) has a date we do not know: 'half januari'
```

Staat de wedstrijd al in de database, dan blijft hij zoals hij is, en ziet de import hem niet als verwijderd.
De controles draaien zoals altijd: mist een controle een weggelaten wedstrijd, dan faalt hij.

Na een loting is de tegenstander soms nog een van twee clubs, zoals `[[Excelsior '31]] of [[N.E.C.]]`.
Op de pagina's van de competitie, de beker en de play-offs komt zo'n wedstrijd zonder score als aankondiging in de tabel `match_announcements` (#1980).
Dat geeft geen waarschuwing, en de kaart Programma op de site toont de aankondiging.

- De tegenstander is de tekst van Wikipedia zonder de links, zoals "Excelsior '31 of N.E.C.".
- Bij een uitwedstrijd blijft het stadion leeg, want dat hangt af van wie de vorige ronde wint.
- Elke geslaagde lezing vervangt de aankondigingen van het seizoen, in dezelfde transactie als de wedstrijden.
- Heeft `matches` al een wedstrijd van die competitie en ronde, dan komt er geen aankondiging, en blijft die wedstrijd zoals hij is.
- Noemt Wikipedia daarna één club, dan staat de wedstrijd na die lezing in `matches` en is de aankondiging weg.
- Is er nog iets anders dat we niet kunnen lezen, of is de wedstrijd uitgesteld, dan laat de import hem weg met een waarschuwing.
- Staat sc Heerenveen zelf met `of` naast een andere club, dan is het nog niet onze wedstrijd.
  De import bewaart dan niets, en de rest van het seizoen komt wel binnen.

Een pagina van de beker die er wel is maar nog geen wedstrijdsjabloon heeft, zoals vroeg in een seizoen, telt als nog geen bekerwedstrijd.
Heeft de import eerder bekerwedstrijden van die pagina gelezen, dan is zo'n pagina veranderd en houdt ze de import tegen.
De import schrijft een regel met de reden:

```text
Matches 2026/27: warning, nothing changed and the last good copy stays: the row of sc Heerenveen (11 played, 18-13, 18 points) is not what the matches say (10 played, 18-13, 15 points)
```

Ook een pagina die te veel wedstrijden in één keer verandert, houdt de import vast zoals een mislukte controle (zie _Veel wijzigingen tegelijk_).
De wijzigingen die wachten staan dan wel in `match_changes`.
De mislukte poging staat in `match_imports` (`failures_in_a_row`, `last_error`), en `pnpm run import:status` laat hem zien.
Na drie mislukte runs op rij is de import ongezond, zoals een feed, en stopt het overzicht met exitcode 1.
De run zelf stopt niet met exitcode 1: een tikfout op Wikipedia is geen fout van de importer.
Een import die stilstaat, ziet de eigenaar dus op de host: elke run schrijft de regel hierboven in `~/fansite-import.log` en in de uitvoer van de run, en `pnpm run import:status` (op de host `import.mjs --status`) toont de teller, de laatste fout en het laatste geslaagde moment.
Er is nog geen melding en geen pagina in het beheer die het zegt.
De feeds, de wedstrijden en de selectie lopen in dezelfde run, maar een fout in de ene stopt de andere niet.
Een pagina vastzetten op een oude versie doet de import niet.

### Hoogstens één keer per uur

Cron start de import elke 15 minuten.
De import van de wedstrijden vraagt Wikipedia pas weer als `match_imports.retry_at` voorbij is: 59 minuten na elke poging, ook na een mislukte.
Vraagt Wikipedia met 429 of 503 om te wachten, dan wacht hij zo lang als `Retry-After` zegt, hoogstens een dag.
Een run die moet wachten, schrijft niets.

### Hoe betrouwbaar een wijziging is

Wikipedia kan iedereen bewerken.
De import neemt daarom niet elke wijziging over die de controles doorstaat.
Hij vergelijkt per wedstrijd wat de pagina nu zegt met wat in de database staat, en geeft een wijziging een soort (`src/classify-change.ts`, zuivere functies).
Alleen wat de import zelf ziet telt: de pagina, de tijd van de wedstrijd en de momenten waarop hij iets voor het eerst zag.
De bewerkingsgeschiedenis van Wikipedia leest hij niet, want die staat onder `/w/`.

| Soort                        | Wat de import doet                                                             | Voorbeelden                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nieuwe informatie            | Neemt de wijziging meteen over, zonder melding.                                | Een nieuwe wedstrijd. Een uitslag binnen drie dagen na de aanvang. Doelpuntenmakers bij een wedstrijd die er geen had, of doelpunten erbij waarbij de bestaande blijven. Een aanvangstijd, een datum of een uitstel voor een wedstrijd die niet is gespeeld. Verlenging of strafschoppen die bij dezelfde score verschijnen. Een toeschouwersaantal of een scheidsrechter die er nog niet was. |
| Verbetering van kort geleden | Neemt de wijziging over, met een waarschuwing en een regel in `match_changes`. | Een uitslag die minder dan 24 uur nadat hij voor het eerst stond verandert, bij een wedstrijd van minder dan drie dagen geleden. Een doelpunt dat verandert bij zo'n wedstrijd. Een tikfout van een uur oud.                                                                                                                                                                                   |
| Verdacht                     | Laat de oude waarde staan en houdt de wijziging vast.                          | Alles wat in geen andere regel past. Zie hieronder.                                                                                                                                                                                                                                                                                                                                            |

Een wijziging is verdacht als:

- een uitslag verandert nadat hij 24 uur of langer vaststond, of bij een wedstrijd van drie dagen of langer geleden;
- een doelpunt van een wedstrijd van drie dagen of langer geleden een andere speler, minuut, eigen-doelpunt- of strafschopaanduiding krijgt, of verdwijnt;
- een gespeelde wedstrijd weer "gepland" wordt;
- een wedstrijd van de pagina verdwijnt;
- de datum of de tegenstander van een gespeelde wedstrijd van drie dagen of langer geleden verandert;
- de scheidsrechter van een gespeelde wedstrijd van drie dagen of langer geleden verandert;
- een toeschouwersaantal of een scheidsrechter van een gespeelde wedstrijd weer van de pagina verdwijnt;
- een uitslag pas komt nadat de import de pagina na de eerste drie dagen zag zonder uitslag;
- een wedstrijd weer de waarde krijgt die hij eerder had (A, dan B, dan A), of een eerder afgewezen waarde terugkomt: dat kan een bewerkingsoorlog zijn;
- de wedstrijd bij een afgelopen seizoen hoort en de wijziging iets overschrijft: zijn wedstrijden veranderen niet meer;
- de wedstrijd verschilt op een manier die geen regel kent;
- meer dan zes wedstrijden in één run iets overschrijven wat we al hadden (zie hieronder).

Een grens is strikt: een uitslag die precies 24 uur of precies drie dagen vaststond, valt buiten het venster.
Een nieuwe link naar een andere pagina over dezelfde tegenstander is nieuwe informatie, ook bij een oude wedstrijd.
Een andere spelling van zijn naam, een ander stadion of een andere datumtekst telt als een gewone wijziging: bij een gespeelde wedstrijd een verbetering of verdacht, en altijd meetellend voor de grens van zes.
Een doelpunt dat alleen zijn speler of pagina krijgt (de selectie is bijgewerkt) ook.
Een bijgesteld aantal toeschouwers is bij een gespeelde wedstrijd een verbetering, ook na dagen, en een andere scheidsrechter bij een wedstrijd van minder dan drie dagen geleden ook.

Een verbetering geeft een regel zoals:

```text
Matches 2026/27: warning, Speelronde 1 (Eredivisie): the result changed after 3 hours, from sc Heerenveen 1-0 FC Twente to sc Heerenveen 1-1 FC Twente
```

De waarschuwing staat ook in `match_imports.last_warning`, en dus in het overzicht.
`matches.result_set_at` houdt bij sinds wanneer de uitslag zo staat.

#### Een verdachte wijziging wacht

De wedstrijd en zijn doelpunten in de database veranderen niet, dus de site blijft de oude waarde tonen, zonder melding.
De import bewaart de wijziging in `match_changes`: de wedstrijd, wat er veranderde, de oude en de nieuwe waarde als één regel tekst, de reden, wanneer hij voor het eerst en voor het laatst is gezien, hoe vaak, en de status `pending`.
De regel van de run zegt het en het overzicht toont hem:

```text
Matches 2026/27: 0 new, 0 updated, 34 unchanged, 0 removed, 1 held; table of 18 clubs for 2026-10-24
Matches 2026/27: warning, held, Speelronde 1 (Eredivisie): the result changed after 4 days, from sc Heerenveen 1-0 FC Twente to sc Heerenveen 1-1 FC Twente
```

Elke run die dezelfde nieuwe waarde op de pagina ziet, telt de wijziging mee (`times_seen`).
Daarna gebeurt een van deze dingen:

- **Overgenomen** na zeven dagen van dezelfde waarde (`resolution` is `stood`), of als iemand hem accepteert (`person`).
  De zeven dagen gelden alleen in het lopende seizoen: in een seizoen dat voorbij is wacht een wijziging tot iemand beslist (`takenOverAt`).
  De uitslag, de doelpunten of de wedstrijd zelf wordt dan zoals de pagina zegt, en `result_set_at` wordt dat moment.
- **Afgewezen** als Wikipedia de oude waarde terugzet (`reverted`), als Wikipedia er weer iets anders van maakt (`replaced`: de zeven dagen beginnen dan opnieuw met de nieuwe waarde), of als iemand hem afwijst (`person`).
  Een wijziging die iemand afwees, komt niet terug zolang de pagina dezelfde waarde toont.

Elke stap staat met de tijd in `decided_at`.

Een wedstrijd met inbreng van fans haalt de import nooit zelf weg, ook niet bij de eerste lezing en niet na zeven dagen (#2431).
Inbreng van fans is een voorspelling, een keuze in Fjouwer, een cijfer (ook uit het archief van de Fansite), een geteld antwoord van voorspellingen uit dat archief of een stukje.
Een verstuurde herinnering telt niet.
De wijziging wacht tot een mens besluit, en `mailConflicts` mailt de redacteuren er één keer over.
Na zeven dagen telt ze niet meer mee voor _Veel wijzigingen tegelijk_, ook in een seizoen dat voorbij is.
Een wedstrijd met citaten, wedstrijdgegevens of inbreng van fans weghalen vraagt een bevestiging in het beheer (`packages/db/src/match-contents.ts`), en `import:changes accept` weigert het.
Het logboek noemt wat met de wedstrijd wegging.

Noemt de pagina een ronde anders, dan past de import eerst de ronde aan.
Dat doet hij als een verdwenen wedstrijd en een nieuwe op dezelfde dag, tegen dezelfde club en in dezelfde competitie zijn, en geen van beide nog bij een andere past.
De rij en alles wat eraan hangt blijven, een wijziging die wachtte vervalt (`replaced`) en wat al besloten was verhuist mee.
Een verbetering die de import meteen overnam, staat er ook, met `status` `accepted` en `resolution` `applied`: zo ziet hij een wedstrijd die heen en weer wisselt.

De wijzigingen die wachten, staan in `pnpm run import:status` (op de host `import.mjs --status`) en komen met de opdracht:

```sh
pnpm run import:changes
pnpm run import:changes accept 12
pnpm run import:changes reject 12 13
pnpm run import:changes accept all
```

- De eigenaar en de redacteuren kunnen een vastgehouden wijziging ook beslissen in het beheer, op de pagina van de wedstrijd (zie [`docs/wedstrijden-invullen.md`](../../docs/wedstrijden-invullen.md)).
  Het scherm en de opdracht gebruiken dezelfde code, `decideChange` in `packages/db/src/match-changes.ts`, die ook het voorstel naar de wedstrijd schrijft (`updateMatch`).
  Het scherm schrijft `match.take-over` of `match.keep` met de reden en het account in het logboek van het beheer; de opdracht doet dat zonder account, met de reden `Besloten met het commando import:changes`.
  Is de wedstrijd van een wijziging er niet meer, dan verandert zowel `accept` als `reject` niets en blijft de wijziging wachten; de opdracht zegt dat.
- Zonder argument toont de opdracht de wijzigingen die wachten, met nummer, de oude en de nieuwe waarde en het moment waarop de import ze overneemt.
- `accept` en `reject` nemen nummers of `all`.
  Ze vragen niets aan Wikipedia: een geaccepteerde wijziging wordt wat de import zag op het moment van de wijziging.
  Ze nemen de lock van de import, zoals `pnpm run import:season`.
- De exitcode is 0 als alles besloten is, en 1 bij een weigering, een nummer dat niet wacht of een import die de lock houdt.
- Een melding per mail komt er niet bij voor een gewone wijziging: de eigenaar kijkt in het overzicht en in het logboek.
  Een afwijking met de invoer van de redactie krijgt wel een mail (zie _Een afwijking met de invoer van de redactie_).

#### Veel wijzigingen tegelijk

Meer dan zes wedstrijden die iets overschrijven wat we al hadden, lijkt op een bewerking van de hele pagina.
De wedstrijden die al wachten en nog op de pagina staan, tellen mee.
Dan wacht elk van die wedstrijden, en de run schrijft verder niets: geen nieuwe wedstrijden, geen stand en geen pagina's.
De laatste goede kopie blijft staan zoals bij een mislukte controle, en de run telt als mislukt:

```text
Matches 2026/27: warning, nothing changed and the last good copy stays: 7 matches changed at once, which looks like an edit of the whole page: the changes wait (pnpm run import:changes)
```

De pagina blijft vastgehouden zolang die wijzigingen wachten.
Elke run meldt dat opnieuw, en de mail over een import die blijft falen komt zoals bij elke fout.
Zijn de wijzigingen besloten (`accept` of `reject`) of zeven dagen oud, dan gaat de rest van de pagina door.
In een seizoen dat voorbij is tellen de zeven dagen niet, dus daar gaat de pagina pas door als iemand heeft beslist.
Het invullen van wat leeg was telt niet mee: een uitslag die nieuw is, doelpuntenmakers erbij of een aanvangstijd die voor het eerst komt.
Zo wacht de aankondiging van elf aanvangstijden in één keer niet.

#### Wat de grenzen zijn

| Grens               | Waarde          | Waar het voor is                                                                        |
| ------------------- | --------------- | --------------------------------------------------------------------------------------- |
| `correctionWithin`  | 24 uur          | Een verbetering van een uitslag die hij zo kort geleden nog niet had                    |
| `recentMatch`       | drie dagen      | Een wedstrijd waarvan de uitslag nieuw is en waarvan de doelpunten nog veranderen mogen |
| `suspiciousStands`  | zeven dagen     | Zo lang moet een verdachte wijziging op de pagina blijven staan                         |
| `mostChangesInARun` | zes wedstrijden | Het aantal wijzigingen dat een run mag overschrijven                                    |
| `warLookback`       | zeven dagen     | Hoe ver terug de import kijkt naar een wedstrijd die heen en weer wisselt               |

Ze staan in `reliability` in `src/classify-change.ts`.
De proef (zie _De proef_) gaf geen reden om ze te veranderen.

Een uitslag die tussen 24 uur en drie dagen nadat hij voor het eerst stond verandert, valt in geen regel van een verbetering of van iets duidelijks verdachts.
Wat de regels niet noemen, is verdacht, dus die wijziging wacht.

#### Wat voor de eerste keer geldt

Heeft de import een seizoen nog nooit goed gelezen (er staat geen pagina in `wikipedia_pages`), dan komt niets in de database van Wikipedia.
Zulke wedstrijden zijn de verzonnen wedstrijden van de seed, en de eerste echte lezing vervangt ze zonder te wachten.

Een afgelopen seizoen verandert niet meer, dus een wijziging daarin die iets overschrijft is verdacht.
Wat leeg was invullen mag wel, zoals de stand na 90 minuten of doelpuntenmakers bij een wedstrijd die er geen had, en een nieuwe wedstrijd ook.
Een wijziging daarin wacht tot iemand haar besluit, in het beheer of met `pnpm run import:changes`.
De import neemt haar nooit zelf over, ook niet na zeven dagen: niet met `pnpm run import:season` en niet met de lezing van elke week in juli en augustus (zie _Het seizoen dat net voorbij is_).
Zet Wikipedia de oude waarde terug, dan vervalt ze.

#### De stand en de selectie

Dit gaat over wedstrijden en doelpunten.
De stand en de selectie volgen Wikipedia zoals voorheen: ze zijn een vervolg.
Alleen als de hele pagina vastgehouden wordt (zie _Veel wijzigingen tegelijk_), blijft ook de stand staan.

#### De proef

De regels zijn nagespeeld op de echte pagina's van de zeven seizoenen 2020/21 tot en met 2026/27 (266 wedstrijden).
Per seizoen is het leven van de pagina nagebouwd: de aanvangstijden komen in groepen van elf, een uitslag drie uur na de aanvang en de doelpuntenmakers een uur later, en elke wijziging kreeg een oordeel van de echte functie.

- Het zijn 735 wijzigingen, en alle zijn nieuwe informatie: 0 verbeteringen en 0 verdachte.
- Het meeste dat één lezing wijzigt is 11 (de aanvangstijden), en geen van die 11 overschrijft iets.
  De grens van zes wedstrijden raakt dit niet.
- Met een storing van vijf dagen midden in het seizoen is het resultaat hetzelfde.

Wat de proef niet kan zeggen is hoeveel echte bewerkingen op Wikipedia er verdacht zouden zijn: de bewerkingsgeschiedenis is voor ons gesloten.
De tabel `match_changes` verzamelt dat vanaf nu zelf: na een paar maanden telt de eigenaar de rijen per soort en past de grenzen aan.

### Een wedstrijd die de redactie invulde

Een redacteur kan een wedstrijd invullen of verbeteren (`/beheer/wedstrijden`, zie [`docs/wedstrijden-invullen.md`](../../docs/wedstrijden-invullen.md)).
De invoer staat in `matches` en `match_goals`, en de tabel `match_edits` markeert welke onderdelen van de wedstrijd van de redactie zijn: de aftrap, de uitslag (met de status), de doelpunten en de details (de toeschouwers, de scheidsrechter, het stadion en de opmerking).
Voor de import is zo'n wedstrijd eigen invoer, ook voor `pnpm run import:season`.
`src/edited-matches.ts` beoordeelt elk onderdeel met een markering apart, want Wikipedia zet meestal eerst de uitslag en pas later de doelpuntenmakers:

| Wikipedia heeft                                                             | De import doet                                                                                                    |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Nog niets voor het onderdeel: geen tijd, de status gepland, geen doelpunten | Niets: de invoer blijft staan en er wordt niets gemeld.                                                           |
| Hetzelfde                                                                   | Wist de markering, haalt de rij uit `match_edits` als er geen markering meer is, en schrijft `match.caught-up`.   |
| Alleen een kortere of vollere naam                                          | Niets: de invoer en de markering blijven staan en er wordt niets gemeld.                                          |
| Iets anders                                                                 | Laat de invoer staan, schrijft `match.differs` en een waarschuwing in `match_imports`, en legt de afwijking vast. |

- Hetzelfde is bij de uitslag: de status, de score, de verlenging, de stand na 90 minuten en de strafschoppen zijn gelijk.
  Bij de doelpunten zijn de kant, de minuut, de blessuretijd, de soort en de speler gelijk, in elke volgorde.
  Een speler van ons is dezelfde als hij hetzelfde `player_id` heeft, een andere speler als de naam overeenkomt, hoofdletters niet meegeteld.
  Bij de gegevens zijn de toeschouwers, de scheidsrechter, het stadion en de opmerking gelijk.
  Wikipedia zegt niets over een gegeven dat het mist: alleen een gegeven dat Wikipedia wel heeft, kan van de invoer verschillen.
- Een naam van een doelpuntenmaker of de scheidsrechter die alleen korter of voller is, is geen verschil (`isSameName`, #2158).
  Hoofdletters en accenten tellen niet.
  Twee namen zijn hetzelfde als ze gelijk zijn, of als de kortste in hele woorden het einde is van de langste: "Berg" is "Kees van der Berg".
  Voor de achternaam past een voorletter met een punt bij een voornaam die met die letter begint, nooit bij een tussenvoegsel.
  Heeft iemand twee voornamen, dan past de voorletter bij elk van beide: "K. de Vries" en "J. de Vries" zijn "Kees Jan de Vries".
  Heeft maar één van de twee doelpunten een speler van ons, dan tellen de namen ook.
  Het is niet "hetzelfde": de markering blijft, dus de import vervangt de naam van de redactie niet.
  Een wijziging die alleen om zulke namen wachtte, vervalt bij de volgende import van het seizoen.
- Een verschil staat één keer in het logboek (`audit_log`, zonder account, dus "de import") en één keer in de waarschuwing van het seizoen, met beide waarden: "held, Speelronde 1 (Eredivisie): Wikipedia differs from the entry of the editors in the result: ours sc Heerenveen 2–0 FC Twente, Wikipedia sc Heerenveen 1–0 FC Twente".
  `match_edits.recorded_*` bewaart wat Wikipedia zei, zodat de volgende run zwijgt zolang Wikipedia hetzelfde zegt.
  Zegt Wikipedia iets anders dan de vorige keer, dan is het weer nieuws.
  De afwijking wordt ook een wachtende wijziging in `match_changes`, per onderdeel (zie _Een afwijking met de invoer van de redactie_ hieronder).
- De onderdelen zonder markering volgen Wikipedia zoals bij elke wedstrijd, zonder de beoordeling van _Hoe betrouwbaar een wijziging is_.
  De wedstrijd telt niet mee voor de grens van zes wedstrijden in een run, en blijft staan als hij van de pagina verdwijnt.
- Een wijziging die voor de wedstrijd wachtte in `match_changes`, vervalt bij een invoer.
- De import schrijft `matches.forum_thread` en `match_quotes` nooit (#2187).
  Een wedstrijd met een link naar de draad of met een citaat blijft staan als hij van de pagina verdwijnt (`readQuoted` in `src/edited-matches.ts`), omdat de citaten met de wedstrijd zouden verdwijnen.
  Heeft hij ook inbreng van fans, dan wacht het weghalen wel op een mens (zie _Hoe betrouwbaar een wijziging is_).
- De import haalt een wedstrijd met een stukje van een fan niet weg, net als een wedstrijd met een citaat (#2230).
- De doelpunten van een wedstrijd met wedstrijdgegevens (een rij in `match_records`, bezig of klaar) zijn van die gegevens, met of zonder markering (#1077).
  De wedstrijdgegevens koppelen elk doelpunt aan de opstelling en aan een assist, en Wikipedia heeft die niet.
  De import schrijft die doelpunten daarom nooit.
  Heeft Wikipedia hetzelfde, dan gebeurt er niets: de markering blijft staan en er komt geen `match.caught-up`.
  Heeft Wikipedia iets anders, dan wacht de afwijking zoals hieronder, maar de import neemt haar nooit over, ook niet na zeven dagen.
  `decideConflict` weigert "Wikipedia overnemen" voor die doelpunten: `pnpm run import:changes accept` meldt `the match has a record` en eindigt met code 1.
  Een redacteur houdt de invoer (`reject`) of past de wedstrijdgegevens aan.
  De wedstrijd blijft ook staan als hij van de pagina verdwijnt.

#### Een afwijking met de invoer van de redactie

Zegt Wikipedia iets anders dan de invoer, dan komt er een rij in `match_changes` met `part` (`kickoff`, `result` of `goals`), `old_value` (de invoer), `new_value` (Wikipedia) en in `proposal` dat onderdeel zoals Wikipedia het heeft.
Bij de doelpunten en de details staat in `proposal` ook `compare`: de invoer en Wikipedia naast elkaar, met dezelfde speler of scheidsrechter aan beide kanten geschreven zoals in de invoer.
De rij komt één keer, en bij elke run die dezelfde waarde ziet telt `times_seen` op.
Wat daarna gebeurt:

- **De eigenaar en de redacteuren krijgen een mail.**
  Na elke run mailt `mailConflicts` (`packages/db/src/match-conflict-mail.ts`) elk account met de rol `owner` of `editor` dat niet is uitgezet en de mail niet zelf uitzette (`conflict_mail`, op `/beheer/mijn-account`), een eigen mail per afwijking; een auteur krijgt hem nooit.
  De mail staat in het kader van de huisstijl, met HTML en platte tekst.
  Er staan in: de wedstrijd, een tabel met alleen wat verschilt (`packages/db/src/conflict-rows.ts`), de volledige regels van de doelpunten of de gegevens (alleen bij een verschil dat in delen is gesplitst), de koppeling naar het beheer en de dag van overname.
  Er staat geen naam of adres van een redacteur in.
  Een mail die niet uit kan, is een regel `Conflict mail: …` in het logboek van de import; de import slaagt, en de volgende run probeert het opnieuw.
- **Een redacteur beslist** op de pagina van de wedstrijd (zie [`docs/wedstrijden-invullen.md`](../../docs/wedstrijden-invullen.md)), of de eigenaar met `pnpm run import:changes`.
  `accept` neemt Wikipedia over voor dat onderdeel, `reject` houdt de invoer.
  Beide gebruiken `decideConflict` uit `packages/db/src/match-conflicts.ts`, en schrijven `match.take-over` of `match.keep` in het logboek, het commando zonder account.
- **Beslist niemand** en staat dezelfde waarde zeven dagen op Wikipedia (de regel van _Een verdachte wijziging wacht_), dan neemt de import het onderdeel over (`resolution` is `stood`, `match.take-over` zonder account) en mailen de eigenaar en de redacteuren daarover.
  Dat doet hij alleen in het lopende seizoen.
  In een seizoen dat voorbij is blijft de invoer staan tot iemand beslist, en de mail en het beheer zeggen dat.
- **Zet Wikipedia de waarde van de redactie terug**, dan vervalt de afwijking (`reverted`) en staat dat in het logboek (`match.caught-up`).
  Maakt Wikipedia er iets anders van, dan is de oude afwijking `replaced` en begint een nieuwe.

#### Een verschil tussen twee bronnen

Vindt een import een wedstrijd van een andere bron op datum en club (`findMatchByDate`), dan vult hij alleen de lege velden.
Zegt hij iets anders over de aftrap, de uitslag, thuis of uit, of de details, dan komt er een rij in `match_changes` met `part`, `old_value` (de wedstrijd), `new_value` (de tweede bron) en in `proposal` dat onderdeel zoals de tweede bron het heeft (`keepSourceDifferences` in `@fansite/db/source-differences`, #974).
Bij de gegevens staan in `proposal` ook die van beide bronnen naast elkaar (#2868).
De `reason` zegt welke bron de tweede is: `Wikipedia zegt iets anders dan de bron van de wedstrijd` of `de oude fansite zegt iets anders dan de bron van de wedstrijd`.
De wedstrijd houdt de waarde van zijn eigen bron.

- De rij komt één keer voor dezelfde twee waarden, en bij elke run die ze weer ziet telt `times_seen` op.
- Alleen een mens beslist, op de pagina van de wedstrijd of met `pnpm run import:changes`.
  De import neemt na zeven dagen niets over en er gaat geen mail uit.
- Wijst iemand het verschil af, dan komt het niet terug zolang beide waarden gelijk blijven.
- Neemt iemand de tweede bron over, dan laat de import van de eigen bron dat onderdeel voortaan met rust: de stap `matches` van `import:old-site` en de import van Wikipedia (`readTakenOverParts`).
- Is het verschil weg, of vulde de redactie het onderdeel zelf in, dan vervalt de rij (`reverted`); zegt een bron iets nieuws, dan is ze `replaced` en begint een nieuwe.
- Thuis of uit hoort bij de uitslag.
  Leest de regel van een onderdeel voor beide bronnen hetzelfde, zoals bij een andere dag met dezelfde aftrap, dan staat het veld dat verschilt erachter: `(speeldag 1 september 2001)`.

### Oudere bekerpagina's

De bekerpagina's van 2021/22 tot en met 2024/25 schrijven de score en de tijd anders dan die van 2025/26.
De lezer kent deze vormen:

| Wikipedia schrijft                   | De lezer leest                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------ |
| `3 – 1`                              | de eindstand 3 – 1 (2025/26)                                                   |
| `5 – 1 (3 – 0)`                      | de eindstand 5 – 1, met 3 – 0 bij de rust                                      |
| `2 – 4 (2 – 2, 1 – 1)` met `aet = J` | de eindstand 2 – 4 na verlenging, met 2 – 2 na 90 minuten en 1 – 1 bij de rust |
| `20:00 uur` en `20:00`               | dezelfde tijd                                                                  |
| `20.45`                              | dezelfde tijd (2011/12)                                                        |

- De eindstand is de score van de wedstrijd, met de score van de strafschoppen er los van in `penaltyscore`.
- De import leest de waarden in de haakjes en controleert ze.
  Een stand bij de rust kan niet hoger zijn dan de stand daarvoor, en een stand na 90 minuten kan niet hoger zijn dan de eindstand.
  Een stand na 90 minuten zonder verlenging (`aet`) is ook een fout.
  De stand na 90 minuten bewaart hij (zie _Wat de import bewaart_ hierboven), de stand bij de rust niet.
- Een score of een tijd in een andere vorm blijft een fout met de naam van de wedstrijd, en de database blijft zoals ze was.
- De fixtures `wikipedia-cup-2021-22.wiki` tot en met `wikipedia-cup-2024-25.wiki` in `src/fixtures/` zijn de wedstrijden van sc Heerenveen uit die vier pagina's.

### De oudere seizoenen (2010/11 tot en met 2019/20)

Voor deze seizoenen kent de lezer meer titels en meer vormen.
De beslissing is _De lezer kent de oudere vormen van de stand, de beker en de titels_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).

- **De titels:** `pageCandidates` in [`src/read-wikipedia.ts`](src/read-wikipedia.ts) geeft per pagina de titels in volgorde, en de import neemt de eerste die bestaat.
  De pagina's van 2012/13 tot en met 2014/15 hebben geen `(mannenvoetbal)`.
  Een pagina waar geen enkele titel bij past, is een fout die ze allemaal noemt.
  De pagina van de play-offs leest hij vanaf 2010/11: onder de kop van de Europa League tot en met 2019/20 (zie _De play-offs_).
- **De stand** zonder sjabloon `Sports table` staat in een tabel onder `Eindstand`, `Stand na 34 wedstrijden` of `Eindstand na 34 wedstrijden`.
  De lezer zoekt elke kolom op de kop (`gs`, `w`, `g`, `v`, `pnt`, `dv`, `dt`, `ds`, en `club` of `Team`) en neemt de cijfers van de pagina over.
  Een puntenaftrek staat in de kolom `PA` (`−1`, `-1` en `1` zijn één punt; leeg of `0` is geen aftrek) en komt in `standings.points_deducted`.
  De punten blijven die van de pagina, dus na de aftrek, en `checkStandings` eist dat ze 3 × gewonnen + gelijk − aftrek zijn.
  Iets anders dan een geheel getal in die kolom is een fout met de naam van de club.
- **De score van een bekerwedstrijd** mag `n.v.` en `(6 – 7 pen.)` bevatten, en een of twee paren tussen haakjes:

| Wikipedia schrijft                                 | De lezer leest                                                         |
| -------------------------------------------------- | ---------------------------------------------------------------------- |
| `0 – 1 n.v.`                                       | 0 – 1 na verlenging                                                    |
| `5 – 1 (1 – 1, 0 – 0) n.v.`                        | 5 – 1 na verlenging, 1 – 1 na 90 minuten, 0 – 0 bij de rust            |
| `2 – 2 n.v. (2 – 2) (0 – 1) (6 – 7 pen.)`          | 2 – 2 na verlenging, 2 – 2 na 90 minuten, 0 – 1 bij de rust, 6 – 7 pen |
| `Speelronde 33 (was 34)` boven een wedstrijd (kop) | ronde 33                                                               |

- Een naam met sterren achter zich (`FC Twente *`) is de naam zonder de sterren.
- De fixtures `wikipedia-standings-2012-13.wiki`, `wikipedia-standings-2015-16.wiki`, `wikipedia-standings-2018-19.wiki`, `wikipedia-cup-older-seasons.wiki` en `wikipedia-programme-2018-19.wiki` in `src/fixtures/` zijn korte stukken van de echte pagina's.

### De Europa League van 2012/13

De Nederlandse Wikipedia heeft van de vier Europa League-wedstrijden van 2012/13 alleen de scores, zonder datum of stadion.
Voor dit seizoen leest de import ze van de Engelse Wikipedia, met dezelfde fetcher en regels: dezelfde user agent, `robots.txt` en alleen `/wiki/<pagina>?action=raw`.
De beslissing is _De vier Europa League-wedstrijden van 2012/13 komen van de Engelse Wikipedia_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).

- **De pagina:** `2012–13 UEFA Europa League qualifying (third and play-off round matches)` op `en.wikipedia.org`.
  `europaLeaguePage` in [`src/read-wikipedia.ts`](src/read-wikipedia.ts) zegt voor welk seizoen er zo'n pagina is.
  Voor elk ander seizoen vraagt de import deze pagina niet.
  `wikipedia_pages` bewaart de pagina met de soort `europa-league` en de taal `en`, en de bronvermelding noemt hem "Engelse Wikipedia".
- **De wedstrijden:** de competitie is `Europa League`, en de ronde is `Derde voorronde, wedstrijd 1/2` en `Play-offronde, wedstrijd 1/2`.
  `readEuropaLeague` leest de blokken `{{#invoke:Football box|main` van sc Heerenveen: de datum, de tijd, thuis of uit, het stadion (zonder de plaats erachter), de score, de toeschouwers en de scheidsrechter (zonder land).
  De doelpuntenmakers laat hij weg, want de Engelse links zijn geen Nederlandse artikelen van spelers.
- **De controles:** de pagina moet vier wedstrijden van sc Heerenveen hebben, twee per ronde, en de scores van een ronde samen zijn de totaalstand in de samenvatting.
  Anders is het een fout met het seizoen erin, en de import schrijft niets.
- **De tijd:** de pagina zegt dat de tijden Midden-Europese zomertijd zijn (CEST).
  Staat die zin er niet meer, dan bewaart de import alleen de dag (`date_text`).
- **De clubs:** `europaLeagueClubs` vertaalt de Engelse titel van een tegenstander naar de naam en het artikel van de Nederlandse Wikipedia (`Rapid Boekarest`, `Molde FK`).
  Een tegenstander die er niet in staat, is een fout.
- Een seizoen zonder pagina laat de Europa League-wedstrijden die er zijn, staan.
- De fixture `wikipedia-europa-league-2012.wiki` in `src/fixtures/` is een kort stuk van de echte pagina.

### De wedstrijden van 2007/08 tot en met 2009/10

Deze drie seizoenen hebben geen pagina die de andere lezers kennen.
`pnpm run import:season 2009/10` (en `2007/08` en `2008/09`) leest ze uit de blokken `football box`, `footballbox2` en `Football box collapsible` van zes pagina's, samen 63 wedstrijden.
De 34 competitiewedstrijden van 2008/09 komen uit een tabel op de seizoenspagina van de club, de zevende pagina.
De 34 competitiewedstrijden en de 2 bekerwedstrijden van 2007/08 komen uit tabellen per ronde op twee pagina's (zie hieronder).
Samen zijn het 133 wedstrijden.
Van 2008/09 en 2009/10 leest de import ook het programma van de Eredivisie, alleen voor de uitslagen van de andere clubs (zie hieronder).
Het onderzoek staat in [`docs/onderzoek-wedstrijden-2007-2010.md`](../../docs/onderzoek-wedstrijden-2007-2010.md).
De beslissingen zijn _De wedstrijden van 2007/08 tot en met 2009/10 komen uit de blokken `football box`_, _De competitie van 2008/09 komt uit de tabel op de seizoenspagina van de club_, _De competitie van 2007/08 komt uit het programma op de pagina van de Eredivisie_, _De uitslagen van 2008/09 en 2009/10 komen uit het programma, alleen de uitslagen_ en _De bekerwedstrijden van 2007/08 komen uit de pagina van de KNVB Beker_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).

| Seizoen | Pagina                                          | Wikipedia | Wedstrijden | Competitie                                                                           |
| ------- | ----------------------------------------------- | --------- | ----------- | ------------------------------------------------------------------------------------ |
| 2007/08 | `Play-offs Nederlands voetbal 2008`             | nl        | 4           | `Play-offs Champions League`                                                         |
| 2007/08 | `2007–08 UEFA Cup first round`                  | en        | 2           | `UEFA Cup`                                                                           |
| 2007/08 | `Eredivisie 2007/08 (mannenvoetbal)`            | nl        | 34          | `Eredivisie`, uit tabellen per ronde                                                 |
| 2007/08 | `KNVB Beker 2007/08 (mannen)`                   | nl        | 2           | `KNVB Beker`, uit tabellen per ronde                                                 |
| 2008/09 | `KNVB Beker 2008/09 (mannen)`                   | nl        | 5           | `KNVB Beker`                                                                         |
| 2008/09 | `2008–09 UEFA Cup first round`                  | en        | 2           | `UEFA Cup`                                                                           |
| 2008/09 | `2008–09 UEFA Cup group stage`                  | en        | 4           | `UEFA Cup`                                                                           |
| 2008/09 | `Sc Heerenveen in het seizoen 2008/09 (mannen)` | nl        | 34          | `Eredivisie`, uit een tabel                                                          |
| 2009/10 | `2009–10 SC Heerenveen season`                  | en        | 46          | `Johan Cruijff Schaal` (1), `Eredivisie` (34), `KNVB Beker` (3), `Europa League` (8) |
| 2008/09 | `Eredivisie 2008/09 (mannenvoetbal)`            | nl        | 0           | geen, alleen de uitslagen van alle clubs                                             |
| 2009/10 | `Eredivisie 2009/10 (mannenvoetbal)`            | nl        | 0           | geen, alleen de uitslagen van alle clubs                                             |

- **De lijst:** `footballBoxPages` in [`src/read-football-box.ts`](src/read-football-box.ts) zegt per seizoen welke pagina's er zijn, in welke taal, hoeveel wedstrijden van ons erop staan en onder welke kop welke competitie staat.
  Voor een ander seizoen vraagt de import geen van deze pagina's.
  De import haalt een pagina op bij de Wikipedia van haar taal, met dezelfde fetcher en regels: dezelfde user agent, `robots.txt` en alleen `/wiki/<pagina>?action=raw`.
- **De lezer:** `readFootballBoxes` zet een blok om naar de vorm die `readMatch` leest, zodat een wedstrijd dezelfde controles krijgt als elke andere.
  Hij leest het seizoen, de competitie, de ronde, de datum, de tijd, het stadion (zonder de plaats erachter), de tegenstander, thuis of uit, de uitslag (met verlenging en strafschoppen), de doelpunten met de minuut, de toeschouwers en de scheidsrechter (zonder land).
  Een veld dat er niet staat, blijft leeg.
- **De tabel van 2008/09:** de seizoenspagina van de club heeft de competitie in een tabel onder de kop `Eredivisie`, met per rij het stadion, de datum (`31-08-2008`), de thuisclub, de uitslag, de uitclub en de doelpuntenmakers en kaarten van beide clubs.
  `readFootballBoxes` leest elke rij als een wedstrijd, ook via `readMatch`.
  De tabel heeft geen ronde: de wedstrijden heten `Speelronde 1` tot en met `Speelronde 34` in de volgorde van de rijen, en die moet de volgorde van de datums zijn.
  De tabel heeft geen tijd, geen toeschouwers en geen scheidsrechter.
  De tabellen van de UEFA Cup en de beker op dezelfde pagina leest hij niet.
  De rij van 15 november 2008 noemt geen uitclub; de lijst vult daar FC Utrecht in, zolang de cel leeg is.
- **De competitie van 2007/08:** `readProgrammeTables` in [`src/read-round-tables.ts`](src/read-round-tables.ts) leest de sectie `Programma`, een tabel met een kop per ronde en per wedstrijd vier regels: de dag zonder jaar, de twee clubs, het stadion en de uitslag.
  Juli tot en met december horen bij 2007, de andere maanden bij 2008.
  Een ingehaalde wedstrijd staat onder een tweede kop (`Inhaal Eredivisie 2007/08 Ronde 17`) en houdt het nummer van die ronde.
  Onze 34 wedstrijden gaan via `readMatch`; tijd, toeschouwers, scheidsrechter en doelpuntenmakers heeft de pagina niet per wedstrijd.
  Alle 306 wedstrijden komen in `league_results`, met de ronde, de dag en de clubnamen van de eindstand op dezelfde pagina (`readStandings`).
  Een wedstrijd van andere clubs zonder dag of uitslag die we kennen, blijft weg.
  Zij, en een verschil met de eindstand in een clubnaam of in het aantal gespeelde wedstrijden, staan als waarschuwing in het logboek.
  De eindstand zelf schrijft deze opdracht niet: dat doet `import:tables`.
- **De uitslagen van 2008/09 en 2009/10:** `readProgrammeResults` leest dezelfde sectie `Programma`, met één of meer tabellen (2009/10 heeft er twee, voor en na de winterstop).
  Een rij heeft de dag, de twee clubs en als laatste cel de uitslag; het stadion staat er niet altijd, en een club mag vet staan.
  Een wedstrijd onder `Inhaalronde <n>` of `Hervatting ronde <n>` telt voor ronde `<n>`, op de dag dat hij is gespeeld.
  Zo staat de gestaakte Feyenoord - Vitesse van 2009/10 er één keer in, met de eindstand.
  De tabellen moeten 34 wedstrijden van ons hebben, anders schrijft de import niets.
  Er komt geen wedstrijd van ons uit deze pagina: die komen uit de andere pagina's, met hun doelpunten.
  Alle 306 uitslagen komen in `league_results`; ook hier waarschuwt het logboek bij een rij zonder dag of uitslag en bij een verschil met de eindstand.
  Het beheer noemt deze pagina niet als bron van onze competitiewedstrijden (`programmeResultsSeasons` in `@fansite/db/schema`).
- **De beker van 2007/08:** `readCupTables` leest in de tabellen met de kolommen `Datum`, `Wedstrijd`, `Uitslag` en `Scoreverloop` onze rijen, met de ronde uit de kop erboven (`Tweede ronde`).
  Een wedstrijd van `Jong sc Heerenveen` telt niet.
  Een doelpunt heeft een minuut, een speler en de stand erna, die zegt voor welke club het telt; `(pen)` is een strafschop en `(e.d.)` een eigen doelpunt.
  Staat er iets wat de lezer niet kent, dan krijgt de wedstrijd geen doelpuntenlijst en de regel `no scorers`.
  Een rij van ons met verlenging of strafschoppen kent de lezer niet, en dat is een fout.
- **De beker van 2010/11:** de pagina `KNVB Beker 2010/11 (mannen)` heeft geen blokken `Footballbox2`, maar tabellen per ronde, onder een kop van het derde niveau (`=== 3e ronde ===`).
  `readCupTables` leest ze, en `cupTableSeasons` in [`src/read-round-tables.ts`](src/read-round-tables.ts) zegt dat de pagina 2 wedstrijden van ons heeft: `Derde ronde` (FC Emmen uit) en `Vierde ronde` (NAC Breda thuis).
  De competitie en de stand van dat seizoen komen van hun eigen pagina's, zoals bij elk seizoen dat niet in de lijst van `footballBoxPages` staat.
  Heeft de pagina een ander aantal wedstrijden van ons, of een rij die de lezer niet kent, dan schrijft `pnpm import:season 2010/11` niets en noemt de melding de pagina.
  De pagina staat in `wikipedia_pages` met de soort `cup`.
- **De rondes:** `Finale` (Johan Cruijff Schaal), `Speelronde 12`, `Tweede ronde` tot en met `Vierde ronde` en de kop van de bekerpagina (`Kwartfinale`), `Play-offronde, wedstrijd 1/2`, `Groepsfase, wedstrijd 2/6`, `Eerste ronde, wedstrijd 1/2`, en voor de play-offs van 2008 `Halve finale, wedstrijd 1/2` (Ajax) en `Ronde 2, wedstrijd 1/2` (NAC Breda).
- **De controles:** elke pagina heeft het aantal wedstrijden uit de lijst, elke wedstrijd staat onder een kop en in een ronde die we kennen, en elke wedstrijd heeft een uitslag.
  Elk van de drie seizoenen moet 34 competitiewedstrijden hebben, 17 thuis en 17 uit, en 2007/08 twee bekerwedstrijden.
  De tabel van 2008/09 moet de zeven kolommen hebben die we kennen, en elke rij zeven cellen.
  Anders schrijft de import niets, en de melding noemt de pagina.
- **De tijd:** een blok van de seizoenspagina noemt zijn eigen tijdzone, en een tijd in een andere zone (`22:05 EEST (UTC+3)`) wordt onze tijd.
  De pagina's van de UEFA Cup zeggen één keer boven de wedstrijden dat de tijden Midden-Europese tijd zijn.
  Staat de zone er niet, dan bewaart de import alleen de dag (`date_text`).
- **De clubs:** `englishClubs` vertaalt de Engelse titel van een tegenstander naar de naam en het artikel van de Nederlandse Wikipedia (`PSV Eindhoven` wordt `PSV`, `Sporting CP` wordt `Sporting Lissabon`).
  Een tegenstander die er niet in staat, is een fout.
- **De doelpuntenmakers:** de kaarten, de wissels en de gemiste strafschoppen tussen de doelpunten laat de lezer weg.
  Een doelpunt van een Engelse pagina houdt de naam (`Sibon`) en verliest de link, en `playerLinker` koppelt het op de naam aan een speler van het seizoen; het wordt geen persoon.
  Een doelpunt dat geen speler vindt, staat in de regel `goals of ours have no player in the squad table` in het logboek.
  Tellen de doelpunten niet op tot de uitslag, zoals bij speelronde 15 van 2009/10, dan krijgt de wedstrijd geen doelpuntenlijst en de regel `no scorers`.
  Een doelpunt uit de tabel van 2008/09 heeft geen minuut, want de tabel heeft er geen: `match_goals.minute` blijft leeg.
  De doelpuntenmakers staan in een cel achter `{{goal}}` en vóór het eerste plaatje van een kaart, met hun link: `2X` achter een naam zijn twee doelpunten, en `e.d.` is een eigen doelpunt.
  De doelpunten van de thuisclub staan eerst, in de volgorde van de cel.
  Staat er iets wat de lezer niet kent, dan krijgt de wedstrijd geen doelpuntenlijst en de regel `no scorers`.
- **De redactie:** vindt de import op datum en club een wedstrijd met de bron `redactie`, dan slaat hij die over en schrijft hij één regel: `left out: the editors added this match`.
- **Geen stand:** deze opdracht schrijft voor deze seizoenen geen ranglijst: dat doet `import:tables`.
  De regel in het logboek zegt `the pages of this season have no table`.
- **De bron:** `wikipedia_pages` bewaart elke pagina met de soort `matches` (de pagina's met tabellen per ronde: `programme` en `cup`) en de taal (`language`), en de bronvermelding op de site geeft een Engelse pagina een Nederlandse naam met "(Engelse Wikipedia)" erachter.
  De seizoenspagina van 2008/09 is ook de pagina van de selectie: ze heeft een rij met de soort `matches` en een rij met de soort `squad`.
- De fixtures `wikipedia-football-box-*.wiki` van deze drie seizoenen in `src/fixtures/` zijn stukken van de echte pagina's van 9 november 2026: de koppen, de blokken van sc Heerenveen en één blok van andere clubs.
  De fixture van de seizoenspagina van 2008/09 heeft de hele tabel van de competitie, met de tabellen van de UEFA Cup en de beker erboven.
  De fixtures van de programma's van 2008/09 en 2009/10 zijn van 27 december 2026: de eindstand en het hele programma.
  De fixtures van de twee pagina's van 2007/08 met tabellen per ronde zijn van 26 november 2026: de eindstand en het hele programma, en de tweede en derde ronde van de beker met onze rijen, die van Jong sc Heerenveen en één rij van andere clubs.

### De nacompetitie van 1992/93

In 1993 promoveerden we via de nacompetitie.
`pnpm run import:season 1992/93` leest onze vier wedstrijden uit de blokken `Footballbox2` van de pagina `Eerste divisie 1992/93 (nacompetitie)/Wedstrijden` op de Nederlandse Wikipedia (#1804).
De rest van het seizoen komt uit het archief van de Fansite.

- **De wedstrijden:** de competitie is `Nacompetitie`, de bron `wikipedia`, en de rondes heten `Groep A, wedstrijd 1/4` tot en met `Groep A, wedstrijd 4/4`, in de volgorde van de pagina.
- **De controles:** de pagina heeft precies vier wedstrijden van ons onder `Groep A`, elk met een uitslag.
  Anders schrijft de import niets, en de melding noemt de pagina.
  De wedstrijden van de andere clubs leest hij niet, en de competitie telt hij hier niet: die staat op geen van deze pagina's.
- **Wat blijft:** de wedstrijden van het archief, de eindstand en de selectie verandert deze opdracht niet, en een tweede run verandert niets.
- **De fixture:** `wikipedia-football-box-nacompetitie-1992-93.wiki` is een stuk van de echte pagina van 30 november 2026: onze blokken en van elke groep één blok van andere clubs.
- **De beslissingen:** _De nacompetitie van 1993 komt van haar eigen pagina op Wikipedia_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).

### Een afgelopen seizoen

Een afgelopen seizoen verandert niet meer, dus de uurlijkse import leest het niet opnieuw.
De uitzondering is het seizoen dat net voorbij is, in juli en augustus (zie _Het seizoen dat net voorbij is_).
Eenmalig leest de opdracht `pnpm run import:season` het wel, bijvoorbeeld het vorige seizoen:

```sh
pnpm run import:season 2025/26
```

- Het seizoen heeft de vorm `2025/26`: het jaar, een schuine streep en de laatste twee cijfers van het jaar erna.
  De opdracht weigert met een zin een andere vorm, twee jaren die niet op elkaar volgen, het lopende seizoen en een seizoen dat nog niet begonnen is.
  Zonder seizoen laat ze zien hoe het moet.
  De weigering komt voordat de opdracht Wikipedia iets vraagt of iets schrijft.
- Ze leest de vier pagina's van dat seizoen (vier verzoeken, en vijf voor 2012/13), met dezelfde fetcher, controles en opslag als de uurlijkse import, en schrijft alles in één transactie.
  Ze raakt alleen de rijen van dat seizoen: de rijen van het lopende seizoen blijven zoals ze zijn.
  Draait ze nog eens, dan staat er `0 new, 0 updated, 38 unchanged`.
- Ze neemt de lock van de import.
  Houdt een run van cron die vast, dan doet de opdracht niets en zegt dat, met exitcode 1.
  Probeer het dan na een paar minuten opnieuw.
- De exitcode is 0 als het seizoen is opgeslagen, en 1 als de opdracht het seizoen weigert, een controle faalt of Wikipedia om te wachten vraagt of het niet toestaat.
  Bij een fout blijft de database zoals ze was, en de rij in `match_imports` van dat seizoen noemt de fout.
- Staat het seizoen al in de database, dan wacht een wijziging die iets overschrijft (zie _Hoe betrouwbaar een wijziging is_).
  Een eerste lezing en een lezing zonder verschil schrijven alles of niets, zoals hierboven.
- De selectie van dat seizoen leest ze niet.
  De doelpunten hebben dus geen speler (`player_id` is leeg), met de naam en de pagina van de speler zoals Wikipedia ze heeft.
  Dat is geen fout en geen waarschuwing.
- `pnpm run import:status` en de waarschuwingen gaan alleen over het lopende seizoen, ook al staat de rij `match_imports` van het afgelopen seizoen in de database.
  Zo telt een seizoen dat niet wordt ververst nooit als ongezond.
- De site laat het afgelopen seizoen nog niet zien: elke vraag van de site kiest één seizoen, en dat is het lopende.
- Voor 1990/91 tot en met 2006/07, behalve 1992/93 met zijn pagina van de nacompetitie, is een pagina met wedstrijden die niet bestaat (HTTP 404) geen mislukking (#1637): de regel is `Matches 1993/94: no matches page for this season, the matches come from the archive of the Fansite` en de exitcode blijft 0.
  Een andere fout (`robots.txt`, een serverfout, een pagina die niet te lezen is) en een 404 voor een ander seizoen blijven een mislukking met exitcode 1.
- Voor 2006/07 komt het programma eerst (zie het volgende punt), en daarna de kruistabel (#1637): een cel van de kruistabel kan een uitslag van de play-offs zijn, en wat het programma kent, vult de kruistabel niet.
- Voor 1990/91 tot en met 2006/07 vult ze daarna de uitslag van een wedstrijd uit het archief van de Fansite die er geen heeft, uit de kruistabel van `Eredivisie <seizoen>` of `Eerste divisie <seizoen>` (`fillResultsFromCrossTables` in [`src/fill-results-from-cross-tables.ts`](src/fill-results-from-cross-tables.ts), #1621).
  Het gaat om een wedstrijd met bron `oude-fansite`, status `scheduled` of `result_unknown` en geen doelpunten.
  Ze zoekt hem op seizoen, competitie en club (`findMatchesByClub`) en op wie thuis speelde, en zet de doelpunten en de status `played`: geen `result_set_at`, geen stand na negentig minuten en geen ruststand, want de tabel heeft ze niet.
  Een uitslag die er al is, en een uitslag die de redactie invulde, blijven zoals ze zijn.
  Een wedstrijd waarvoor de tabel niets heeft, of een tabel die niet te lezen is, krijgt een regel in het logboek en verder niets.
  Een seizoen zonder zo'n wedstrijd vraagt Wikipedia niets, dus een tweede run verandert niets.
- Voor 2006/07 leest ze daarna ook het programma op de pagina `Sc Heerenveen in het seizoen 2006/07` (`fillFromSeasonProgramme` in [`src/fill-from-season-programme.ts`](src/fill-from-season-programme.ts), `readSeasonProgramme` in [`src/read-season-programme.ts`](src/read-season-programme.ts), #1623).
  De tabel Eredivisie geeft per rij de dag en maand (het jaar volgt uit het seizoen), thuis en uit, de uitslag en de doelpunten met minuut, blessuretijd en strafschop; de beker en de UEFA Cup blijven buiten.
  Een wedstrijd van het archief zonder uitslag krijgt de uitslag, en als het archief niets van de wedstrijd vastlegde ook de doelpunten, mits de lijst optelt tot de uitslag.
  Een uitslag die er al is, en uitslag of doelpunten van de redactie, blijven zoals ze zijn.
  Een doelpunt van ons krijgt een speler van het seizoen (`playerLinker`); lukt dat niet, dan blijft het een naam en noemt het logboek het.
  De twee play-offwedstrijden tegen Ajax worden nieuwe wedstrijden met bron `wikipedia` en competitie `Play-offs Champions League`.
  Een lijst die niet optelt, en een regel die iets tegenstrijdigs zegt, geven de wedstrijd de uitslag van de kolom Uitslag, geen doelpunten en een regel in het logboek.
  Twee uitslagen die de kruistabel eerder verkeerd vulde, zet ze goed met een lijst (`oldSiteResultCorrections` in [`src/old-site-result-corrections.ts`](src/old-site-result-corrections.ts), #1637): Ajax thuis op 28 oktober 2006 van 1-0 naar 0-2, en Ajax uit op 4 maart 2007 van 0-4 naar 1-0.
  Een regel geldt alleen zolang de wedstrijd nog de foute uitslag heeft, en alleen als het programma de goede uitslag heeft; een uitslag van de redactie blijft staan, en een tweede run verandert niets.
  De stap `matches` van `import:old-site` maakt zo'n uitslag niet weer leeg.
- Voor 2014/15, 2015/16 en 2016/17 leest ze daarna de pagina `Sc Heerenveen in het seizoen <seizoen> (mannen)` en maakt ze van elke wedstrijd met een opstelling wedstrijdgegevens met de bron `Wikipedia` (`importWikipediaLineups` in [`src/import-wikipedia-lineups.ts`](src/import-wikipedia-lineups.ts), `readLineups` in [`src/read-lineups.ts`](src/read-lineups.ts), #2203).
  Een wedstrijd is gekoppeld op de dag, de tegenstander en thuis of uit.
  De gegevens hebben onze basisspelers, de invallers, de aanvoerder, de wissels, de kaarten en onze gemiste strafschoppen, en de formatie uit de linies, die de stap omdraait van rechts naar links naar links naar rechts.
  Van de tegenstander heeft het niets, en de bank kent het niet: alleen wie inviel staat erin.
  De gemiste strafschoppen van de tegenstander staan er naast, in `match_penalty_misses` (#2209, zie _De gemiste strafschoppen_).
  Een naam die niet precies op één speler van het seizoen past (met de lijst `lineupAliases` in de code), laat de wedstrijd zonder wedstrijdgegevens, met de naam in het logboek.
  De rugnummers komen uit de selectie.
  De gegevens zijn `klaar` als de regels geen fout vinden en de stap niets wegliet, anders `bezig` met de reden in het logboek.
  Gegevens van een ander, of die een redacteur opsloeg, blijven zoals ze zijn.
  Eigen gegevens vervangt ze alleen als de pagina iets anders zegt, en verdwijnt een opstelling van de pagina, dan blijven ze staan.
  Een pagina die niet te lezen is, geeft een regel in het logboek en verder niets.
  De tests gebruiken kleine stukken van de drie pagina's in [`src/fixtures/`](src/fixtures/) (`wikipedia-lineups-*.wiki`).

Op de host draait hetzelfde bestand als de cronjob de opdracht, met `--season` en het seizoen erachter:

```sh
node --env-file=<omgevingsbestand> <map van de app>/apps/importer/import.mjs --season 2025/26
```

Op acceptatie start je dat in GitHub met de workflow _Import season_, zonder SSH (zie _Een afgelopen seizoen importeren_ in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md)).

#### Het seizoen dat net voorbij is

Van 1 juli tot en met 31 augustus leest de uurlijkse import ook het seizoen dat op 30 juni is afgelopen, één keer per week (`importEndedSeason` in [`src/import-ended-season.ts`](src/import-ended-season.ts)).
Zo komt een late verbetering op Wikipedia binnen zonder dat iemand `import:season` draait.

- `endedSeasonOf` zegt welk seizoen dat is: het seizoen vóór dat van het moment, in juli en augustus, en anders geen.
  De dagen zijn die van UTC, zoals bij `seasonOf`.
- De import leest eerst de wedstrijden met `importPastSeason`, de functie achter `import:season`, dus met dezelfde controles en opslag.
  Dan leest hij de selectie met `importSquad`, zoals toen het seizoen liep: dezelfde pagina, dezelfde controles, en de cijfers van de spelers gaan naar `player_season_stats`.
  `importPastSquad` van `import:squad` bewaart die cijfers niet, en heeft voor een seizoen na 2024/25 geen pagina.
  De eerste lezing vervangt hier nooit de spelers die er al staan.
  Hij doet dat na het lopende seizoen, in dezelfde run en met dezelfde fetcher.
- De pauze staat in `match_imports.retry_at` en `squad_imports.retry_at` van dat seizoen.
  Is die niet voorbij, dan vraagt de import niets en schrijft hij geen regel.
  Na een lezing die is opgeslagen of die faalt, zet hij de pauze op een week en vijf minuten (`rereadEveryMs`).
  De lezing schuift zo elke week één run van cron op.
  Een wijziging die wacht neemt deze lezing niet over: dit seizoen is voorbij, dus ze wacht tot iemand beslist.
  Vraagt Wikipedia om te wachten of weigert robots.txt, dan blijft de kortere pauze van `healthAfter` staan, want er is niets gelezen.
- De opdrachten `import:season` en `import:squad` kijken niet naar de pauze en zetten haar op een uur min een minuut.
  Na zo'n opdracht leest de uurlijkse import het seizoen dus een uur later nog eens, en wacht dan weer een week.
- Een lezing die faalt, is een waarschuwing in de uitvoer en in de rij van dat seizoen in `match_imports` of `squad_imports`.
  Ze stopt de selectie en het lopende seizoen niet, verandert de exitcode niet en telt niet voor de mail over een import die blijft falen.
- Een seizoen met een groepsfase van een Europees toernooi krijgt er een regel bij, `Group stage Europa League 2009/10: Groep D, 4 clubs, stored` (#1405).
  De groepstabel van sc Heerenveen komt van de Nederlandse Wikipedia, van een vaste lijst pagina's (`groupStages` in `src/import-group-standings.ts`), en staat in `group_standings`.
  De lezer is `src/read-group-standings.ts`; hij bewaart de tabel alleen als de getallen kloppen, en een afwijking is een regel met de naam van de club.
  Een pagina zonder tabel is ook een regel, en geeft exitcode 1 zonder de tabel die er al was te verwijderen.
  De seizoenen van vóór 2010/11 geven voor de wedstrijden nog een waarschuwing en exitcode 1, tot het vervolg op #1402 hun pagina's leest; de groepstabel wordt dan wel bewaard.
- `pnpm run import:status` blijft over het lopende seizoen gaan.

#### Alle afgelopen seizoenen

Na een wijziging in de importer moeten alle afgelopen seizoenen opnieuw worden gelezen.
Dat doet `--from-season`, met het eerste seizoen erachter:

```sh
pnpm run import:seasons 2020/21
```

- Ze leest elk afgelopen seizoen vanaf dat seizoen tot en met het laatste seizoen dat is afgelopen, het oudste eerst, één voor één.
  De opdracht weigert met een zin een beginseizoen dat geen seizoen is, een seizoen dat nog niet begonnen is en het lopende seizoen, want dan is er niets te lezen.
  De weigering komt voordat de opdracht Wikipedia iets vraagt of iets schrijft.
- Elk seizoen doet wat `--season` doet, met één fetcher voor de hele run, dus de regels van `robots.txt` gelden over alle seizoenen.
  Elk seizoen neemt de lock van de import en laat hem weer los, zodat cron er tussendoor kan lopen.
  Houdt een andere run de lock vast, dan slaat de opdracht dat seizoen over met dezelfde zin als `--season`, en telt het als mislukt.
- Een seizoen dat mislukt, stopt de run niet.
  Er staat één regel per seizoen in de uitvoer en aan het eind een samenvatting, zoals `Seasons: 5 of 6 read, 1 not read:`, met de seizoenen die mislukten en hun reden.
  De exitcode is 0 als alle seizoenen zijn opgeslagen, en 1 als er één of meer mislukten.
  De database van een mislukt seizoen blijft zoals ze was.
- Op de host draait hetzelfde bestand als de cronjob de opdracht, met `--from-season` en het beginseizoen erachter.
  Op acceptatie start je dat in GitHub met de workflow _Import seasons_ (zie _Alle afgelopen seizoenen importeren_ in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md)).

#### De eindstanden van 1990/91 tot en met 2009/10

Deze twintig seizoenen hebben op de Nederlandse Wikipedia geen pagina met wedstrijden die de lezer van een seizoen kent, maar wel een pagina van de competitie met de eindstand (zie _De eindstand van 1990/91 tot en met 2009/10 komt van de Nederlandse Wikipedia, per seizoen uit een lijst_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/)):

```sh
pnpm run import:tables
pnpm run import:tables 1998/99
```

Zonder seizoen leest de opdracht alle twintig, het oudste eerst; met een seizoen één.
Ze schrijft alleen `standings` en bewaart de pagina in `wikipedia_pages`, voor de bronvermelding.
Ze neemt de lock van de import voor elk seizoen, deelt één fetcher over de run en gaat door na een seizoen dat mislukt.
Op de host is het de optie `--tables` van `import.mjs`; op acceptatie start je haar met de workflow _Import tables_ (zie _De eindstanden van 1990/91 tot en met 2009/10 importeren_ in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md)).

- `oldStandingsPages` in [`src/old-standings.ts`](src/old-standings.ts) zegt per seizoen welke pagina het is, in welke competitie sc Heerenveen speelde en hoeveel clubs er waren (20 in 1991/92).
  Een seizoen dat er niet in staat, wordt geweigerd, voordat er iets gevraagd wordt.
- De controles zijn die van `checkStandings`, met het aantal clubs van het seizoen en twee punten per zege tot en met 1994/95 (`pointsPerWinIn`).
  Een tabel die ze niet haalt, wordt niet opgeslagen.
- De rij van sc Heerenveen wordt vergeleken met onze wedstrijden als we alle wedstrijden van het seizoen in die competitie hebben; een verschil is een regel in het logboek.
- De dag waarvoor de tabel geldt is de dag van de laatste wedstrijd die we hebben, of anders 30 juni van het jaar waarin het seizoen eindigt.

#### De selectie van afgelopen seizoenen

De uurlijkse import leest de selectie van het lopende seizoen.
Die van afgelopen seizoenen leest een opdracht, eenmalig (zie _De selectie van eerdere seizoenen komt in een eerste versie met gaten, en een tweede lezing haalt niemand weg_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/)):

```sh
pnpm run import:squad 2007/08
pnpm run import:squads 1990/91
```

`import:squad` leest één seizoen, en `import:squads` dat seizoen en alle afgelopen seizoenen daarna, het oudste eerst.
Ze controleren het seizoen zoals `import:season`: het lopende seizoen en een seizoen in de toekomst worden geweigerd, voordat er iets gevraagd of geschreven wordt.
Ze nemen de lock van de import, en `import:squads` deelt één fetcher over de hele run en gaat door na een seizoen dat mislukt.
Op de host zijn het de opties `--squad` en `--from-squad` van `import.mjs`, zoals `--season` en `--from-season`.
Op acceptatie start je `--from-squad` met de workflow _Import squads_ (zie _De selectie van afgelopen seizoenen importeren_ in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md)).

- `squadSources` in [`src/squad-sources.ts`](src/squad-sources.ts) zegt per seizoen welke pagina's en welke lezers erbij horen:

  | Seizoenen                           | Pagina                                             | Lezers                                       |
  | ----------------------------------- | -------------------------------------------------- | -------------------------------------------- |
  | 1990/91 tot en met 1999/00          | `Sc Heerenveen in het seizoen JJJJ/JJ`             | `readSeasonStatistics`                       |
  | 2005/06                             | `Sc Heerenveen in het seizoen 2005/06`             | `readSeasonStatistics`                       |
  | 2006/07                             | `Sc Heerenveen in het seizoen 2006/07`             | `readSeasonTransfers`, `readSeasonScorers`   |
  | 2007/08 tot en met 2017/18          | `Sc Heerenveen in het seizoen JJJJ/JJ (mannen)`    | `readSeasonSelection`, `readSeasonTransfers` |
  | 2022/23 en 2023/24                  | `Sc Heerenveen in het seizoen JJJJ/JJ (mannen)`    | `readSeasonSquad`                            |
  | 2018/19 tot en met 2021/22, 2024/25 | `JJJJ–JJ SC Heerenveen season` (Engelse Wikipedia) | `readEnglishSquad`                           |
  | 2000/01 tot en met 2004/05, 2025/26 | geen                                               | geen                                         |

- Een seizoen zonder lezers, een pagina die niet bestaat (404) en een pagina zonder tabel (`none`) zijn een gat.
  Het logboek krijgt één regel en niets wordt geschreven: `Squad 2002/03: no squad page on Wikipedia, so no squad`.
  Een gat is geen fout: de exitcode blijft 0.
- Een pagina die een fout geeft, een lezer die een fout meldt en een verzoek dat mislukt laten het hele seizoen ongemoeid.
  De regel zegt waarom (`Squad 2013/14: warning, nothing changed: ...`), `squad_imports` telt de mislukking, en de exitcode is 1.
  `import:squads` gaat dan door met het volgende seizoen en eindigt met een samenvatting, zoals `Squads: 35 of 36 read, 6 of them without a page, 1 not read:`.
- De spelers van de lezers van een seizoen worden samengevoegd per persoon: dezelfde pagina is dezelfde speler, en anders dezelfde naam zonder accenten en hoofdletters (`mergePlayers` in [`src/import-past-squad.ts`](src/import-past-squad.ts)).
  De rij krijgt de beste bron uit `playerSources` van de lijsten die de speler hebben, en de positie, het rugnummer en het land van de beste lijst die ze geeft.
  De wedstrijden en doelpunten uit de tabellen gaan niet naar `player_season_stats`.
- Elke pagina van een speler gaat langs `lookUpPersonPages`: een nieuwe titel kost één verzoek, een bekende titel niets.
  Een mislukt verzoek is een waarschuwing en laat `person_id` leeg tot de volgende lezing.
  Het logboek noemt het aantal opgevraagde titels: `Squad 2013/14: persons: 16 titles asked, 16 new persons, ...`.
  Direct na de eerste regel staat hoeveel spelers een land hebben: `Squad 2013/14: countries of the players: 14 of 16 have one`.
  De rij krijgt `in_squad` waar en `left_squad_at` leeg.
- Een tweede lezing van een seizoen voegt nieuwe spelers toe en verbetert een bron, een positie, een rugnummer, een land, een pagina of een persoon.
  Ze haalt nooit een speler weg en schrijft niets in `players` als er niets nieuw is: `Squad 2013/14: 0 new, 0 improved, 16 unchanged, from 1 page`.
- De pagina's die zijn gelezen komen in `wikipedia_pages` met `kind` `squad`, voor de bronvermelding.
  Er komt een rij in `squad_imports` per gelezen seizoen, zoals bij `match_imports` van een afgelopen seizoen.
  De status en de waarschuwingen (`pnpm run import:status`) tellen alleen het lopende seizoen.

- Aan het eind van een lezing komt de kans dat de lijst de hele selectie is in `squad_completeness` (zie _De volledigheid van de selectie_).
  Het logboek krijgt er een regel bij: `Completeness 2013/14: 55% bijna, 16 players, new`.

De tests staan in [`src/import-squads.test.ts`](src/import-squads.test.ts): ze draaien op een echte MariaDB met een eigen webserver voor de pagina's, en vragen Wikipedia niets.

#### De volledigheid van de selectie

De kans dat de spelers van een seizoen de hele selectie zijn (`squadCompleteness`, zie [`docs/volledigheid-selectie.md`](../../docs/volledigheid-selectie.md)) staat per seizoen in de tabel `squad_completeness`.
De site leest haar alleen; de importer en Beheer (ook na elke wijziging van doelpunten, #1675) rekenen haar uit (`storeCompleteness` in [`packages/db/src/store-completeness.ts`](../../packages/db/src/store-completeness.ts)), de import van wedstrijden ook voor een seizoen zonder selectiepagina.
Een seizoen zonder spelers heeft geen rij, en de site leest dat als `onbekend`.
Alleen spelers die voor bezoekers bij het seizoen staan, tellen mee (`tookPart`): wie uit de selectie is en niet speelde, niet (#3040).
Een seizoen dat de redactie als compleet markeerde (`squad_complete_marks`, #1675) komt bij elke berekening op 95, tenzij er een doelpuntenmaker ontbreekt.
In het seizoen dat loopt draait de controle op de doelpunten van de tabel niet (de uitkomst is `unavailable`), omdat de tabel op Wikipedia weken achterloopt (#1291).
De volgende uurlijkse import rekent de rij van het lopende seizoen opnieuw uit, na de wedstrijden, en schrijft haar over als de controles anders zijn: een losse opdracht is niet nodig.

- **Wanneer:** aan het eind van een lezing van de selectie.
  Dat is de uurlijkse import van het lopende seizoen (na de wedstrijden, in dezelfde run), en `import:squad` en `import:squads` voor een afgelopen seizoen.
  De regel krijgt uit de database wat hij nodig heeft: de bronnen en personen van de spelers en de doelpuntenmakers van het seizoen.
- **De som van de tabel:** het aantal wedstrijden en doelpunten dat de tabel gaf, opgeteld, staat in `matches_total` en `goals_total`.
  Het is alleen bekend terwijl de pagina wordt gelezen, dus de uitkomst en dat bewijs worden samen bewaard.
  Bij een afgelopen seizoen met meer lijsten telt de beste lijst die een som geeft, omdat de lijsten verschillend tellen.
  Een pagina zonder som laat de kolom leeg.
- **Opnieuw uitrekenen:** `pnpm run import:completeness` rekent elk seizoen opnieuw uit met wat in de database staat en de bewaarde som, zonder verzoek aan Wikipedia.
  Draai het nadat #414 doelpunten van een eerder seizoen heeft gezet.
  Op de host is het `import.mjs --completeness`.
  Het neemt de lock van de import en schrijft een regel per seizoen: `Completeness 2013/14: 50% bijna, 26 players, was 95% compleet with 26 players`.
- **Geen overbodige schrijfactie:** een tweede berekening zonder nieuwe gegevens schrijft niets, dus `calculated_at` verandert dan niet.
- **Status:** `pnpm run import:status` toont de kans en het niveau van het lopende seizoen, en een waarschuwing als de bron `selectie` is en de kans onder `bijna` valt: die tabel heeft iedereen, dus de lezer mist iets.
  Eerdere seizoenen staan er niet in.
- **Terugdraaien:** de tabel `squad_completeness` weghalen verliest geen gegevens (`DROP TABLE squad_completeness`): `import:completeness` maakt haar rijen weer uit `players` en `match_goals`.

De tests staan in [`src/store-completeness.test.ts`](src/store-completeness.test.ts).

#### Een gestaakte wedstrijd

De pagina van 2025/26 heeft voor NAC Breda – sc Heerenveen (speelronde 33) twee blokken.
Het eerste heeft de score "Gestaakt 82' (2 – 0)" op 10 mei 2026 in Breda, het tweede de definitieve uitslag 2–0 op 11 mei in het Abe Lenstra Stadion, met een voetnoot bij de datum.
De reader werkt zo (zie _Een gestaakte wedstrijd telt voor zijn begin, het restant geeft de uitslag en een regel_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/)):

- Een blok waarvan de score met "Gestaakt" begint, is de wedstrijd.
  Dat kan ook in de twee andere schrijfwijzen van de pagina's van 2010/11 en 2018/19: de afkorting met de minuut en daarachter de stand, `Gest. 57' (0 – 0)`, en de stand eerst en dan het woord, `(0 – 0)<br />Gestaakt 1'`.
  Het woord is `Gestaakt` of `Gest.`, de minuut heeft een apostrof, en de stand staat tussen haakjes ervoor of erna.
  `Gest.` zonder minuut is geen gestaakte score maar een score die we niet kennen.
  Het geeft het stadion, thuis of uit, de datum en de aftrap, zodat de cijfers per stadion de wedstrijd tellen voor de plek waar hij begon.
- Het laatste blok daarna onder dezelfde kop voor dezelfde twee clubs maakt de wedstrijd af en is zelf geen wedstrijd.
  Het geeft de uitslag en de doelpunten, en de dag en het stadion voor de regel in `matches.note`: "Gestaakt in minuut 82. Het restant is op 11 mei gespeeld in het Abe Lenstra Stadion."
  De minuut staat in de score van het gestaakte blok.
  Een naam die op "Stadion" eindigt, krijgt "het" ervoor.
  Heeft het blok nog geen uitslag, dan staat er "wordt gespeeld".
  Over de reden van het staken of het publiek zegt de regel niets.
- Heeft de pagina geen later blok, dan stopt de import met een fout die de wedstrijd noemt.
  Dat geldt ook als het latere blok zelf gestaakt is, een dag of minuut heeft die we niet kennen, of een uitgestelde wedstrijd is.
  Een score die we niet kennen, geeft een fout bij een wedstrijd van sc Heerenveen en een waarschuwing bij een wedstrijd van een andere club, behalve in de uitzondering hieronder.
- Het restant staat ook onder `Inhaalronde <nummer>` met hetzelfde nummer als de ronde van het gestaakte blok, en nergens anders.
  Zo staat Excelsior – AZ in 2011/12: onder `Speelronde 13` een blok met de gewone score `0 – 0` op 20 november 2011, waarvan `report` zegt "In de rust gestaakt", en onder `Inhaalronde 13` het blok met `0 – 0` van 7 december 2011 ("Tweede helft").
  Het is één wedstrijd, met de eindstand en de dag van het tweede blok.
- Dat blok is de eindstand ook als de pagina de wedstrijd helemaal opnieuw laat spelen, zoals bij Feyenoord – VVV-Venlo in 2018/19: gestaakt na 1 minuut op 4 november 2018 en op 6 december onder `Inhaalronde 11` met 4 – 1 opnieuw gespeeld.
  De pagina geeft geen manier om een restant van een herspeelde wedstrijd te onderscheiden, dus de import probeert dat niet.
  De regel in `matches.note` zegt daarom altijd "Het restant …".
- Ook een blok met een gewone score is gestaakt als de tekst van `report` (zonder opmaak en zonder de adressen van links) "gestaakt" bevat en het blok onder een `Speelronde` staat.
  Staat de minuut niet in de score maar zegt `report` "in de rust", dan begint de regel met "Gestaakt in de rust."
  Zegt de pagina niets over de minuut of de rust, dan is het een fout.
  Het blok onder de inhaalronde mag zelf niet gestaakt zijn (ook niet met "gestaakt" in `report`).
- Een gestaakte wedstrijd van een andere club komt niet in `matches`, want daar staan alleen de wedstrijden van sc Heerenveen.
  De uitslag komt wel in `league_results`, als de pagina een blok heeft dat hem afmaakt, met de eindstand en de dag van dat blok en het nummer van de ronde.
  Een gestaakt blok, in elke schrijfwijze van de score, dat geen bruikbaar restant heeft, krijgt geen uitslag maar een melding in de waarschuwing "league results left out".
- Eén wedstrijd is een uitzondering: SC Cambuur – Go Ahead Eagles in speelronde 11 van 2026/27 staat op de pagina als `4 – 0 (Gestaakt 82')`, en de stand is daar de officiële einduitslag geworden.
  De reader telt hem met 4 – 0, op de dag van het blok, bij de uitslagen van de competitie, zolang de score precies zo staat en er geen later blok voor dezelfde twee clubs is.
  De wedstrijd staat als gegevens in `officialStoppedResults` in `src/read-wikipedia.ts`, met een opmerking `ONE-OFF (#736)`.
  Meestal wordt het restant van een gestaakte wedstrijd alsnog gespeeld, en leest de import dat al.
  Wordt nog een gestaakte wedstrijd de officiële uitslag, overweeg dan een algemene regel en haal de uitzondering weg (zie _Een gestaakte wedstrijd met een officiële einduitslag is een uitzondering voor één wedstrijd_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/)).
- Een voetnoot (`<ref>...</ref>`) haalt hij weg voordat hij de pagina leest, dus een datum met een voetnoot leest als de datum.
- Een rode kaart met een VAR-controle (`{{rode kaart VAR|...}}`) is net als een andere rode kaart geen doelpunt.

#### Een wedstrijd onder Inhaalronde

Een wedstrijd die is uitgesteld en later gespeeld, staat op de pagina twee keer.
Het eerste blok staat in de oorspronkelijke ronde en heeft geen score, of de score "Afgelast" of "Uitgesteld".
Het tweede staat onder een kop `Inhaalronde <nummer>` en heeft de uitslag.
In 2022/23 zijn dat RKC Waalwijk – Go Ahead Eagles (`Inhaalronde 17`) en Go Ahead Eagles – RKC Waalwijk (`Inhaalronde 25`).
De reader werkt zo (zie _Een wedstrijd onder Inhaalronde telt voor de ronde waaruit hij is uitgesteld, en vervangt het blok zonder uitslag_ in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/)):

- Een kop `Inhaalronde <nummer>` is een ronde van de competitie, en het nummer is de ronde van de wedstrijd.
  Een wedstrijd van sc Heerenveen onder `Inhaalronde 17` heeft dus de ronde `Speelronde 17`, dezelfde sleutel als het blok in de oorspronkelijke ronde.
- Heeft het blok onder de inhaalronde een score en heeft het blok in de ronde voor dezelfde twee clubs er geen, dan telt alleen het eerste.
  Voor sc Heerenveen is het één wedstrijd in `matches`, met de speeldatum en de uitslag van de inhaalwedstrijd.
  In `league_results` is het één rij, met de dag van de inhaalwedstrijd en het nummer van de ronde waaruit hij is uitgesteld.
- Een blok onder een inhaalronde zonder score, of met "Uitgesteld" of "Afgelast", doet niets: de wedstrijd blijft staan als uitgesteld tot er een uitslag is.
  Is het seizoen voorbij en blijft hij zo, dan wordt hij geannuleerd (zie _Wat de import bewaart_).
- Een kop die geen ronde is, zoals de play-offs, blijft buiten de competitie.
- Een gestaakte wedstrijd die onder een inhaalronde wordt afgemaakt, is één wedstrijd (zie _Een gestaakte wedstrijd_ hierboven).
- De tests gebruiken een uitsnede van de pagina van 2022/23, [`src/fixtures/wikipedia-catch-up-2022-23.wiki`](src/fixtures/wikipedia-catch-up-2022-23.wiki), met de twee wedstrijden van RKC Waalwijk en Go Ahead Eagles en twee verzonnen wedstrijden van sc Heerenveen.

### Wat de import niet doet

- De versie van een pagina bewaart hij als de `Last-Modified` van Wikipedia (`wikipedia_pages.version`), want de ruwe tekst komt zonder versienummer.
- De schutters bij de strafschoppen en de stand bij de rust bewaart hij niet: alleen de score zoals Wikipedia die in `score` heeft, met of de wedstrijd in verlenging ging, de stand na 90 minuten als de pagina die geeft en de score van de strafschoppen.
- De reden van een puntenaftrek bewaart hij niet: Wikipedia geeft die alleen in een voetnoot.
- De uurlijkse import leest geen opstellingen, kaarten of wissels.
  Onze opstellingen van 2014/15 tot en met 2016/17 leest alleen de import van een afgelopen seizoen, met `import:season` of `import:seasons` (zie _Een afgelopen seizoen_).
  Assists leest geen import van Wikipedia.
- Andere seizoenen leest hij niet in de uurlijkse import (alleen `pnpm run import:season` leest een afgelopen seizoen), en wedstrijden van andere teams van de club ook niet.
  De uitzondering is het seizoen dat net voorbij is, in juli en augustus (zie _Het seizoen dat net voorbij is_).

## De selectie

De import leest ook de selectie van sc Heerenveen 1 (mannen) bij de Nederlandse Wikipedia, voor de lijst met spelers op de zoekpagina (#107) en voor de optredens, doelpunten en assists per speler (#407).
Hij bewaart haar in `players`, de cijfers in `player_season_stats`, de gezondheid in `squad_imports` en de pagina in `wikipedia_pages` (zie de [README van `@fansite/db`](../../packages/db/README.md)).
De bron, de licentie (CC BY-SA 4.0), de controles en het uur tussen twee lezingen zijn die van de wedstrijden.
Waarom dezelfde bron en waarom de zoekterm een eigen kolom is, staat in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).

### Welke pagina

Per seizoen leest de import één pagina, met de titel uit `squadPageTitle` in [`src/read-squad.ts`](src/read-squad.ts): `Sc Heerenveen in het seizoen 2026/27 (mannen)`.
Ze gaat door dezelfde fetcher en alleen naar `/wiki/<pagina>?action=raw`.
In de run komt de selectie na de wedstrijden: de pagina's worden na elkaar gelezen, en de selectie ook als de wedstrijden mislukken.
De tabel staat onder `== Selectie 2026/27 ==` en `=== Spelers ===`, en `readSquad` zoekt de kop "Spelers" en de eerste tabel eronder.

### Hoe de tabel is geschreven

De tabel staat op dezelfde pagina op twee manieren geschreven, en de lezer neemt beide:

- alle cellen van een rij op één regel, gescheiden door `||`: `|'''22'''||{{NL-VLAG}}|| align="left" |[[Bernt Klaverboer]]||2029||9||...`;
- elke cel op een eigen regel, na een regel `|-`.

Een rij met groepskop (`! colspan="13" align="left" |Doelmannen`) zet de positie voor de spelers eronder: doelman, verdediger, middenvelder of aanvaller.
De koppen staan in één lijst, `squadGroups` in `src/read-squad.ts`: ook "Keepers" is doelman, zoals op de pagina van 2022/23.
Een andere groepskop is een fout.
Bij de eerste cel staat het rugnummer, vet gedrukt of niet.
Een streepje (`| -`) of een lege cel is een speler zonder rugnummer.
Een nummer buiten 1 tot en met 99 is een fout.
De tweede cel is de nationaliteit: de landcode van de vlag gaat naar `players.country` (zie _Het land van een speler_).
De vierde cel, het contract, blijft weg.
De cijfers komen uit de cellen daarna (zie _De cijfers van een speler_).
De naam komt uit de derde cel, zonder attribuut als `align="left"` of `align=left` (zonder aanhalingstekens):

- `[[Naam]]` geeft `Naam`, en `[[Pagina|Naam]]` de tekst achter de `|`;
- komt de naam uit een paginatitel met een toevoeging, zoals `[[Dylan Vente (voetballer)]]`, dan laat de import die toevoeging weg;
- een naam zonder link kan ook.

De pagina waar de link naar wijst, bewaart de import ook, met de toevoeging nog erbij (`Dylan Vente (voetballer)`): spaties voor streepjes, een hoofdletter vooraan en zonder `#kopje`.
Een naam zonder link heeft geen pagina.

### De selectie van een eerder seizoen

Een lezer van de selectie van een eerder seizoen geeft een `SeasonSquad` terug (zie [`src/season-squad.ts`](src/season-squad.ts)), in een van drie vormen:

- `read`: de spelers, de bron, de optelsom van de wedstrijden en van de doelpunten, en de waarschuwingen;
- `none`: een reden, als de pagina of de tabel er niet is;
- `error`: de pagina is van vorm veranderd.

Wat een pagina niet noemt, is leeg (`null`), en geen nul.
`readSeasonSquad` in `src/read-squad.ts` geeft de uitkomst van `readSquad` in die vorm.
De import van het huidige seizoen blijft `readSquad` lezen.

### De tabellen Statistieken van 1990/91 tot en met 2005/06

De pagina's `Sc Heerenveen in het seizoen JJJJ/JJ` (zonder "(mannen)", zie `statisticsPageTitle`) van 1990/91 tot en met 1999/00 en van 2005/06 hebben geen selectie.
Ze noemen wel de spelers die speelden, in een tabel met statistieken.
`readSeasonStatistics` in [`src/read-statistics.ts`](src/read-statistics.ts) leest die tabel in de vorm `SeasonSquad`, met de bron `statistieken`.
Het is een tekstlezer: hij doet zelf geen verzoek en schrijft niets.
De import van #744 roept hem aan.

Er zijn twee vormen:

- 1990/91 tot en met 1999/00: onder de kop "Aantal wedstrijden/doelpunten" staat een tabel per competitie, met een rang, een naam, de wedstrijden (`AW`) en de doelpunten.
  Een speler in meer dan één tabel is één speler, met de cijfers opgeteld.
  De rijen onder "Eigen doelpunt" zijn spelers van andere clubs en blijven weg, net als de rij "Totaal".
- 2005/06: onder de kop "Statistieken" staat één tabel met een groepskop per positie (`Doelverdediger`, `Verdediger`, `Middenvelder`, `Aanvaller`, zie `squadGroups`), het rugnummer, de naam, de geboortedatum en de wedstrijden en doelpunten van elke competitie, opgeteld.

Een pagina zonder zo'n tabel geeft `none`.
Een tabel in een andere vorm geeft een fout: een kop, een kolom of een naam die de lezer niet kent, een rij met te weinig cellen, of een tabel die niet is afgesloten.
Een cijfer dat geen getal is, blijft leeg met een waarschuwing, en dan is ook de optelsom van de pagina leeg.
Een naam zonder link blijft bewaard als hij minstens twee woorden heeft en geen afkorting met een punt.

### De transfers van 2006/07 tot en met 2017/18

De pagina's van deze seizoenen (zie `transfersPageTitle`: 2006/07 zonder "(mannen)", de andere met) hebben een lijst met transfers onder de kop "Transfers" of "Mutaties".
`readSeasonTransfers` in [`src/read-transfers.ts`](src/read-transfers.ts) leest die lijsten in de vorm `SeasonSquad`, met de bron `transfers`.
Voor 2006/07 leest `readSeasonScorers` in hetzelfde bestand ook de lijst onder "Doelpuntenmakers", met de bron `doelpunten`: de lijst heeft per speler het aantal doelpunten; de doelpunten per wedstrijd komen uit het programma op dezelfde pagina (#1623).
Het zijn tekstlezers: ze doen zelf geen verzoek en schrijven niets.
De import van #744 roept ze aan.

Wie meetelt voor het seizoen:

- een speler die in de zomer of in de winter is aangetrokken;
- een speler die is verhuurd, of die terugkeert van verhuur;
- een speler die in de winter is vertrokken;
- een speler die in de zomer vertrok, alleen als de regel zegt dat hij is verhuurd.

Wie in de zomer vóór het seizoen vertrok, telt niet mee: hij heeft het seizoen niet meegemaakt.
Scheidt de pagina de zomer en de winter niet, dan telt een vertrokken speler niet mee.
Een speler in meer dan één lijst is één speler.
Per regel is de eerste link de speler; de links naar clubs zijn dat niet.
Positie en rugnummer zijn leeg.

De lijsten hebben vijf vormen:

- 2006/07: een kop Zomer en een kop Winter, elk met een tabel Nieuw en een tabel Weg.
- 2007/08: een tabel per soort (Aangetrokken, Terugkerende, Vertrokken, Verhuurde en Gestopte spelers) met de soort in het onderschrift, zonder zomer en winter.
- 2008/09 en 2009/10: een tabel per soort onder een kop Aangetrokken, Vertrokken of Verhuurd.
  2008/09 zet een rij "Winterstop" tussen de zomer en de winter in de tabellen van aangetrokken en verhuurde spelers; zijn tabel met vertrokken spelers heeft haar niet.
  De spelers van volgend seizoen en de technische staf tellen niet mee.
- 2010/11: een platte tabel met aangetrokken spelers, en voor vertrokken en verhuurde spelers een kolom Zomer en een kolom Winter.
- 2011/12 tot en met 2017/18: die kolommen voor alle drie de lijsten.

Een pagina zonder de kop, of met de kop maar zonder tabel, geeft `none`.
Een kop, een onderschrift of een kolomkop die de lezer niet kent, een regel zonder naam of een tabel die niet is afgesloten, geeft een fout.
Een naam zonder link blijft bewaard als hij minstens twee woorden heeft en geen afkorting met een punt; anders geeft hij een waarschuwing.

### Wat de import bewaart

Van een speler bewaart hij het seizoen, de naam zoals de tabel hem toont, de positie, het rugnummer (mag ontbreken), de zoekterm en de pagina op Wikipedia (`wikipedia_page`, mag ontbreken).
Daarbij komt het land: de landcode van twee letters van de vlag (`country`, mag ontbreken; zie _Het land van een speler_).
Leeftijd, contract en foto's bewaart hij niet, en ook geen landnaam of vlag zelf.
De cijfers van een speler staan in een eigen tabel (zie _De cijfers van een speler_).
De zoekterm is de naam zonder de eerste voornaam, uit `searchTerm` in `src/read-squad.ts`: `Bernt Klaverboer` geeft `Klaverboer` en `Joost van Aken` geeft `van Aken`.
Een naam van één woord blijft zoals hij is.
Een voornaam met een streepje, zoals `Jan-Willem`, is één woord.
Een naam die met een voorvoegsel begint, zoals `Van Bergen`, heeft geen voornaam en blijft heel.
Een speler met twee voornamen, zoals `Jan Paul van Hecke`, geeft `Paul van Hecke`: dat verbeter je in de database (`players.search_term`).
De import zet de zoekterm alleen bij een nieuwe speler.
Een speler die er al is, houdt zijn zoekterm, dus een verbetering met de hand blijft staan.

Een goede lezing werkt de selectie van het lopende seizoen bij en vervangt haar niet, want de doelpunten verwijzen naar de `id` van een speler:

- een speler uit de tabel houdt zijn rij en zijn `id`; de import zoekt hem op zijn pagina, en anders op zijn naam;
- een nieuwe speler krijgt een rij, en een nieuw rugnummer, een andere positie, naam of pagina wordt overgenomen;
- een speler die niet meer in de tabel staat, blijft staan met `in_squad` onwaar en het moment in `left_squad_at`, met zijn doelpunten, en staat niet meer in de lijst op de zoekpagina;
- komt hij terug, dan staat hij weer in de selectie met dezelfde `id`;
- wie de redactie uit de selectie haalde (`removed_by_editors`), blijft eruit, ook als de tabel hem noemt (#3041);
  een samenvoeging van personen houdt die keuze (`mergePlayerInto`);
- in een seizoen dat voorbij is, blijft iedereen die uit de selectie is eruit, ook als de tabel hem noemt (#2412).

De import houdt namen uit elkaar zoals de database dat doet: zonder accenten en hoofdletters.
Rijen van een eerder seizoen blijven bewaard en worden niet getoond.
De eerste goede lezing van een seizoen haalt eerst de verzonnen selectie van de seed weg.
Een speler met de bron `doelpunten` blijft daarbij staan: de import van de wedstrijden maakte hem van een doelpuntenmaker (zie _De doelpunten koppelen aan de spelers_).

### De cijfers van een speler

Een rij van de tabel heeft na het contract negen cellen: per competitie het aantal wedstrijden (`W`), de doelpunten en de assists, voor de Eredivisie, de KNVB Beker en het totaal.
`W` telt ook invalbeurten: het zijn geen minuten en geen basisplaatsen.
De import leest de eerste zes cellen, de Eredivisie en de KNVB Beker, en bewaart ze in `player_season_stats`, in dezelfde run en dezelfde transactie als de selectie.
Het totaal leest hij niet: dat is de som, en wie het toont, telt de rijen op.

- Een getal is dat getal, en een streepje (`-`, `–` of `—`) is nul.
- Een competitie met een lege cel krijgt voor die speler geen rij.
  De tabel wordt met de hand bijgehouden, en lege cellen zijn nog niet ingevuld.
- Een waarde die geen getal of streepje is, of een rij met een ander aantal cellen dan 13, geeft een waarschuwing met de naam, en de speler krijgt voor die competitie geen rij.
  Staan de kopjes van de kolommen niet in de volgorde Eredivisie en dan KNVB Beker, dan leest de import geen cijfers en zegt de waarschuwing waarom: een cijfer onder het verkeerde kopje is erger dan geen cijfer.
  Een rij van drie cellen, een tabel zonder cijfers, is geen verandering en geeft geen waarschuwing.
- De rij hoort bij de speler in `players`, dezelfde `id` als de doelpunten.
  Kan de import een speler niet koppelen, omdat zijn rij al van een andere speler van de tabel is, dan staat er een waarschuwing en slaat hij die speler over.
- Een volgende run werkt de rij bij als de cijfers anders zijn, en laat hem anders staan, dus `updated_at` is het moment van de laatste wijziging.
  Er komen geen dubbele rijen: een speler heeft hoogstens één rij per seizoen en competitie.
- Een speler die uit de tabel verdwijnt, houdt zijn laatste cijfers.
  Dat geldt ook voor een cel die later leeg wordt: de import haalt nooit een rij weg.

De tabel loopt soms een speelronde achter op de wedstrijden.
Daarom vergelijkt de import na het wegschrijven het aantal doelpunten per speler en competitie in de tabel met het aantal uit de wedstrijden: de doelpunten van ons in `match_goals` die aan de speler gekoppeld zijn, zonder eigen doelpunten.
Hij vergelijkt de tabel ook met de doelpunten uit de wedstrijdgegevens, voor een competitie waarvan elke gespeelde wedstrijd gegevens heeft die `klaar` zijn (#832).
Verschilt het, dan komt er een rij in `player_stat_differences` met de speler, het seizoen, de competitie en de twee aantallen (`comparePlayerGoals` in `@fansite/db/player-stat-differences`, #974).
Het is geen waarschuwing meer en er komt geen regel in het logboek van het beheer.

- Hetzelfde verschil komt er één keer: een volgende run zet alleen `last_seen_at` bij.
- Veranderen de aantallen, dan vervalt de rij (`replaced`) en komt er een nieuwe.
- Is het verschil weg, dan sluit de rij zichzelf (`reverted`).
- De redactie beslist op `/beheer/spelers/kwaliteit/spelerscijfers/<seizoen>`.
  Neemt ze het andere aantal over, dan staat dat in `player_season_stats.goals`, en `table_goals` onthoudt wat de tabel van Wikipedia zei.
  Zolang de tabel dat nog zegt, laat de import het aantal van de redactie staan; zegt de tabel iets anders, dan geldt de tabel weer.
- Een verschil dat een mens afwees, komt niet terug zolang de twee aantallen gelijk blijven.

### Een speler die de redactie toevoegde of aanpaste

De redactie kan in het beheer een speler toevoegen en de naam, het rugnummer, de positie en de Wikipedia-pagina van een speler aanpassen (#1020).
`players.editors_fields` zegt welke van die velden van de redactie zijn, en de import schrijft ze nooit (#1022).
De naam is geen veld van de redactie: die staat bij de persoon, en `players.name` is de naam zoals de bron hem schreef (#1697).
De import mag die bijwerken, maakt van een andere naam geen afwijking en wijzigt nooit een naam die de redactie aan een persoon gaf.
Koppelen op naam werkt met de naam van de bron en met de naam van de persoon (`rowsByName` in `@fansite/db/shown-name`), zodat een nieuwe spelling geen tweede rij maakt.
Dat geldt voor de import van de selectie (`import-squad.ts`), van een vorige selectie (`import-past-squad.ts`) en voor `storeChosenSpellings`.

- De andere velden vult de import aan zoals altijd: het land, en een positie, rugnummer, pagina of persoon die leeg is.
- Leest de import een andere waarde voor een veld van de redactie, dan komt er een rij in `player_field_differences` met de speler, het seizoen, het veld en de twee waarden (`keepPlayerFieldDifferences` in `@fansite/db/player-field-differences`).
  Dezelfde afwijking komt er één keer, een afwijking met andere waarden vervangt de oude (`replaced`), en een afwijking die weg is sluit zichzelf (`reverted`).
  Een veld dat een lijst niet geeft, is geen afwijking.
- De redactie beslist op `/beheer/spelers/kwaliteit/spelersgegevens/<seizoen>`.
  Neemt ze de waarde van de import over, dan is het veld niet meer van de redactie en houdt de import het weer bij.
  Houdt ze haar eigen waarde, dan komt dezelfde afwijking niet terug zolang beide waarden gelijk blijven.
- De import vindt een speler van de redactie, ook een die de redactie uit de selectie haalde, op zijn pagina, de naam van de bron of van de persoon, of zijn persoon (`editorsByPerson`), en maakt dan geen tweede rij.
  De rij van de redactie blijft, met haar `id` en haar bron.
- Een speler met de bron `redactie` blijft in de selectie als geen lijst hem heeft, en de eerste goede lezing haalt hem niet weg, net als een speler die de redactie uit de selectie haalde.
- Maakte de redactie een persoon zonder artikel, en linkt een lijst voor die speler een pagina, dan wordt hij de persoon van die pagina, met de naam van de redactie (`mergeEditorsPersonInto`).
- Een naam van een persoon met de bron `redactie` vervangt de import nooit.
- De import van de doelpuntenmakers en de stap `spelers` van de oude fansite gebruiken een speler van de redactie zoals hij is.

De vergelijking stopt niets: lukt ze niet, dan is dat een waarschuwing en blijft de selectie staan.
Is er in het seizoen nog geen wedstrijd gespeeld, dan is er niets om mee te vergelijken en zegt de controle niets.
Bij de allereerste run op een lege database geeft de controle rijen voor wie al scoorde.
De import van de wedstrijden koppelt zijn doelpunten pas zodra de selectie er is.
De run een uur later vindt ze, en de rijen sluiten zich.

### De controles

De import schrijft alleen als alles slaagt.
De controles staan in `checkSquad` in [`src/check-wikipedia.ts`](src/check-wikipedia.ts), naast die van de wedstrijden:

- de tabel is gevonden, onder de kop "Spelers", en elke rij is te lezen;
- er staan 18 tot en met 45 spelers in;
- er zijn minstens twee doelmannen;
- elke positie heeft een speler;
- geen naam en geen pagina komt twee keer voor.

Faalt een controle, of is de opbouw veranderd, dan verandert er niets in de database en blijft de laatste goede selectie staan.
De import schrijft een waarschuwing met de reden, en de wedstrijden en de feeds gaan gewoon door:

```text
Squad 2026/27: warning, nothing changed and the last good copy stays: Sc Heerenveen in het seizoen 2026/27 (mannen): the squad has 17 players, not 18 to 45
```

Een goede lezing schrijft drie regels, en daarna een regel voor elke waarschuwing:

```text
Squad 2026/27: 25 new, 0 updated, 0 unchanged, 0 left the squad
Squad 2026/27: numbers of the players: 50 new, 0 updated, 0 unchanged
Squad 2026/27: countries of the players: 25 of 25 have one
```

De derde regel noemt hoeveel spelers van deze lezing een land hebben, op het aantal spelers dat de lezing vond.
Een vlag die geen land van twee letters is, krijgt een waarschuwing en een leeg land (zie _Het land van een speler_).

### Het land van een speler

De selectietabel noemt het land van elke speler met een vlag, en de import bewaart de landcode van twee letters in `players.country` (`NL`).
Een speler zonder vlag houdt een lege kolom.
De vlag is een sjabloon:

- `{{NL-VLAG}}` in de tabel van de recente seizoenen en in de lijsten van 2007/08 tot en met 2009/10 (daar staat de vlag voor de naam);
- `{{NL}}` in de tabellen van 2013/14 tot en met 2017/18;
- `nat=NED` in `{{Fs player}}` op de Engelse pagina's, met de code van de voetbalbonden; `countryOfAssociation` in [`src/read-country.ts`](src/read-country.ts) zet die om naar twee letters.

Staan er twee vlaggen in de cel, dan telt de eerste, zoals Wikipedia hem toont.
Een sjabloon dat geen code van twee letters is (`{{ENG-VLAG}}`), een onbekende code van de bonden en een cel met tekst zonder sjabloon geven een leeg land en een waarschuwing met de naam van de speler: `Pim Verbeek: the country '{{ENG-VLAG}}' is not one we know, so it is left empty`.
Een lege cel of een streepje is geen waarschuwing.
Het lopende seizoen neemt het land over zoals de tabel het geeft, ook als het weggaat.
Een seizoen dat voorbij is, vult een leeg land aan en vervangt een land alleen met een betere lijst; zo hoort het bij het rugnummer.
De vlaggen van een vorige club, in de laatste kolommen, zijn nooit het land van de speler.

### Hoogstens één keer per uur

Net als bij de wedstrijden vraagt de import Wikipedia pas weer als `squad_imports.retry_at` voorbij is: 59 minuten na elke poging.
Vraagt Wikipedia om te wachten, dan wacht hij zo lang als `Retry-After` zegt.
Een mislukte poging staat in `squad_imports` (`failures_in_a_row`, `last_error`), en `pnpm run import:status` laat hem zien.
Na drie mislukte runs op rij is de import ongezond.

### De bronvermelding

`wikipedia_pages` bewaart de titel van de pagina, het tijdstip van de laatste goede lezing (`read_at`) en de `Last-Modified` van Wikipedia (`version`), met `kind` `squad`.
De zoekpagina (#107) kan daarmee de bronvermelding tonen, zoals `/wedstrijden` dat voor de wedstrijden doet.
`listWikipediaPages` geeft alleen de pagina's van de wedstrijden, dus de selectie staat niet in die bronvermelding.

## Wat de fetcher niet doet

- Een limiet per host.
- `Crawl-delay` lezen: dat staat niet in RFC 9309.

## De oude fansite

De wedstrijden van 1 juli 1990 tot en met 29 april 2007 komen uit de database van de oude fansite, die de projecteigenaar aan het project heeft gegeven.
Productie kan die database niet bereiken.
Daarom leest een script hem eenmalig op je eigen computer en schrijft de feiten naar bestanden in de repository.
De import van de oude wedstrijden leest alleen die bestanden en raakt de oude database nooit.

### De oude database laden

De database zit in de back-up van de hosting van 14 oktober 2026, `backup_sc.heerenveen.org_2610141821.tar`, in het lid `databases/fansitedb_1/backup_sqldump_2610141821.tzst`.
Het andere lid, `forum3db_1`, is het oude forum en hoort hier niet bij.
Dit zijn de stappen:

1. Pak het `.tzst`-bestand uit de tar.
2. Pak het uit met Node.
   `zstd -d` en `tar --zstd` falen, omdat het bestand overslaanbare zstd-frames tussen de datablokken heeft (magic `0x184D2A5x`).
   Loop door de frames, sla de overslaanbare over en pak elk gewoon frame uit met `zlib.zstdDecompressSync` van Node.
   Zet de uitkomsten achter elkaar: dat is een tar met één SQL-bestand van ongeveer 38 MB.
3. Start de database van het project (`docker compose up -d --wait`) en maak er een lege database bij:

   ```sh
   docker compose exec mariadb mariadb -uroot -e 'CREATE DATABASE oldsite_fansitedb'
   ```

4. Laad het SQL-bestand erin.
   De dump begint met `SET NAMES utf8mb4`, dus geef het zelfde mee:

   ```sh
   docker compose exec -T mariadb mariadb -uroot --default-character-set=utf8mb4 oldsite_fansitedb < dump.sql
   ```

Gebruik een databasenaam die van niemand anders is.
De dump bevat ook de gegevens van leden, e-mailadressen en de nieuwsbrief: die komen nooit in de repository.

### Het script draaien

Zet in `.env` de regel `OLD_DATABASE_URL`, zoals `.env.example` die noemt, en draai:

```sh
pnpm --filter @fansite/importer export:old-site
```

Zonder `OLD_DATABASE_URL` stopt het script met een melding.
De verbinding staat op alleen lezen en het script voert alleen `SELECT` uit.
Het schrijft:

- de bestanden in [`data/oude-fansite/`](data/oude-fansite/): `clubs.json`, `players.json` en een bestand per seizoen, `matches-<seizoen>.json` (het seizoen `9091` is 1990/91);
- de cijfers van de fans van de oude Fansite (#1465): `ratings-<seizoen>.json` per seizoen van 2001/02 tot 2006/07, met per wedstrijd en speler het gemiddelde, het aantal cijfers en de spreiding, en `season-ratings.json` met de seizoencijfers van 1998/99 tot 2000/01 en de uitblinkers van het jaar;
- de voorspellingen van de fans van de oude Fansite (#1457): `predictions-<seizoen>.json` per seizoen van 2001/02 tot 2006/07, met per wedstrijd hoeveel bezoekers elke eindstand en elke ruststand voorspelden;
- de geschreven verslagen van de oude Fansite (#2871): `reports-<seizoen>.json`, met per wedstrijd met tekst de samenvatting (`summary`), de eerste helft, de tweede helft, de reacties en de conclusie, elk apart en als gewone tekst; een leeg deel ontbreekt;
- de Fantest van de oude Fansite (#1480): `fantest.json`, met per maand de vragen, de vier antwoorden, het goede antwoord en het percentage bezoekers dat elk antwoord koos, het aantal deelnemers en de gemiddelde score;
- [`docs/oefenwedstrijden-2002-03.md`](../../docs/oefenwedstrijden-2002-03.md): de negen oefenwedstrijden van de zomer van 2002, met de uitslag en de doelpuntenmakers van sc Heerenveen;
- [`docs/cijfers-buiten-opstelling.md`](../../docs/cijfers-buiten-opstelling.md): de cijfers voor spelers die niet in de opstelling van die wedstrijd staan, per wedstrijd, voor de redactie.

Een tweede run geeft dezelfde bytes: de bestanden zijn gesorteerd, hebben vaste sleutels en een versienummer (`version`), en zijn samen ongeveer 3,7 MB.
Na afloop meldt het script wat niet aan elkaar hangt: wedstrijden zonder uitslag, wedstrijden met een tegenstander die niet in `club` staat, rijen met doelpunten, kaarten, opstellingen, uitslagen of geschreven verslagen zonder wedstrijd, en codes van spelers zonder rij in `speler`.
Het stopt daar niet op.
Nu is dat één verslagregel zonder wedstrijd (`nec.bekeruit` in 1997/98) en de codes `foppe.dehaan` en `ivan.tzvekov`.

### Wat erin staat

Feiten, en de geschreven verslagen.
De feiten: per wedstrijd de code, het seizoen, de datum en tijd zoals de oude database ze heeft, de competitiecode, het rondenummer, de opmerking, de uitslag (rust en eindstand met de opmerking), de cijfers over hoekschoppen, buitenspel en overtredingen, de scheidsrechter, de toeschouwers, de doelpunten en kaarten en de opstelling met de minuten erin en eruit.
Daarbij de tegenstanders (code, naam, land) en de spelers van ons die erin voorkomen (code, voornaam, tussenvoegsel, achternaam).
Van de geschreven verslagen leest het script `scheidsrechter`, `toeschouwers` en de vijf teksten.
De schrijver (`fm`) leest het niet.
Er staan geen voorbeschouwingen in, niets van leden, e-mail of de nieuwsbrief, en van een speler geen geboortedatum, biografie, contract, lengte, gewicht of foto.
Bij de cijfers staan alleen gemiddelden, aantallen en spreidingen, nooit wie een cijfer gaf, en bij de voorspellingen alleen aantallen per stand, nooit wie voorspelde.
Bij de Fantest staan alleen de vragen met de percentages per antwoord, nooit de antwoorden van een bezoeker.
Van de Fantest gaan de inleiding en het slot van een maand niet mee, en ook geen vraag met een plaatje.
De import zet het bestand met de stap `fantest` in de tabellen `quizzes` en `quiz_questions`.

De geschreven verslagen maakt `cleanReportText` in [`src/old-site-reports-export.ts`](src/old-site-reports-export.ts) tot gewone tekst.
De tekst was Windows-1252 en komt als UTF-8 in de bestanden.
Van een koppeling blijven de zichtbare woorden over, een afbeelding verdwijnt met haar adres en onderschrift, en elke andere code tussen vierkante haken verdwijnt.
Regeleinden blijven, met hoogstens één lege regel achter elkaar.
Een tekst die alleen uit een adres bestaat, is leeg: dat zijn vier samenvattingen met een video.
Ook de samenvatting van NEC uit in 1995/96 gaat niet mee: die is alleen de naam van de scheidsrechter.
Negen wedstrijden staan in `excludedReports`, omdat hun verslag zelf een bron buiten de Fansite noemt: daarvan komt geen deel in de bestanden.
Zeven wedstrijden van vóór 1997/98 staan in `unsourcedReports` (#2884).
Hun samenvatting, het enige deel, leest als een krantenverslag en niets toont waar die vandaan komt: we nemen het risico niet dat we tekst van een ander tonen.
Voor twee wedstrijden leest de export ook de kolom `opstellingen`, omdat het verslag daar staat (#2893).
Bij FC Utrecht uit van 1998/99 is dat de eerste helft.
Bij Roda JC thuis van 2003/04 is het de hele wedstrijd: de openingsalinea komt achter de samenvatting, en de rest is verdeeld over de twee helften.
Bij de andere wedstrijden staat in die kolom vooral nieuws over de opstelling, deels uit kranten, en die neemt hij niet over.
Bij NAC uit van 2003/04 staat de tweede helft onder de eerste, en de export zet die alinea onder een eigen kopje.
Zo tellen de bestanden 329 geschreven verslagen: 169 met een verslag van een helft en 160 zonder.

#### Verbeteringen in de geschreven verslagen

De verslagen zijn nagelezen op spelling en namen (#2875).
De verbeteringen staan per seizoen in [`data/report-corrections/`](data/report-corrections/), in `<seizoen>.json`.
Elke verbetering zegt de wedstrijd (`matchCode`), het deel (`part`), wat er stond (`from`) en wat er nu staat (`to`).
Staat `from` meer dan eens in het deel, dan zegt `count` hoe vaak, en worden ze allemaal verbeterd.
De export past ze toe op wat hij uit de oude database leest, in de volgorde van het bestand.
Een verbetering waarvan `from` niet zo vaak in het deel staat, verandert niets; de export noemt haar na afloop.
Verbeter een tekst dus hier en niet in `reports-<seizoen>.json`, en draai daarna de export.
We verbeteren tikfouten, spelfouten, hoofdletters, leestekens en namen, en herschrijven niets.

De bestanden leggen niets uit.
`home` is de kant die de oude database `t` noemt, een `0` bij hoekschoppen, buitenspel of overtredingen is "onbekend", en een minuut `0` bij een doelpunt of gele kaart ook.
Welke code een speler van ons is, wat een opmerking `n.v.` betekent en wat het seizoen `9091` is, staat in de import.

### De cijfers van de fans van de oude Fansite

De oude tabel `uitblinker_inz` heeft 58.866 cijfers van bezoekers.
Het script rekent ze uit tot gemiddelden en schrijft alleen die (zie `src/old-site-ratings-export.ts`):

- Een bezoeker die dezelfde speler in dezelfde wedstrijd twee keer een cijfer gaf, telt één keer, met het laatste cijfer.
  Het script leest daarvoor de naam van de bezoeker en het nummer van de rij, en schrijft ze nooit weg: in de bestanden staan alleen getallen en codes.
- De spreiding is de standaardafwijking van de cijfers van die speler in die wedstrijd, in twee decimalen.
- Een cijfer voor een wedstrijdcode die niet meer bestaat, valt weg, en de melding noemt hoeveel (nu 139, voor `0102/fc.basel.thuis`).
- Een cijfer voor een speler die niet in de opstelling van die wedstrijd staat, komt niet in de bestanden en niet in de database.
  Het staat per wedstrijd in `docs/cijfers-buiten-opstelling.md`, zodat de redactie kan beoordelen of de opstelling of het cijfer niet klopt.
- De twee hoofdtrainers (`foppe.dehaan` en `gertjan.verbeek`) staan in dezelfde tabel.
  Het script rekent hun cijfers op dezelfde manier uit (#1502, 246 gemiddelden uit 4.859 cijfers na het weglaten van dubbele en van een wedstrijdcode die niet meer bestaat) en schrijft ze als `coachRatings` in dezelfde `ratings-<seizoen>.json`, met de code van de trainer in plaats van die van een speler.
- De seizoencijfers van 1998/99 tot 2000/01 komen uit `uitblinker_oud`, zonder wedstrijden en zonder aantal cijfers, want de oude site bewaarde die niet.
- De uitblinker van het jaar staat niet in de bestanden: de site rekent hem uit de seizoencijfers uit (#1465).

De stappen `cijfers` en `seizoencijfers` van de import zetten dit in `match_player_ratings` en `old_season_ratings`.
De wedstrijd en de speler worden gevonden zoals de andere stappen dat doen, met dezelfde naamcorrecties.
Een cijfer van een wedstrijd of speler die niet in de database staat, slaat de stap over met een regel in het logboek.
Alle gemiddelden komen mee, ook die op minder dan vijf cijfers: de pagina's passen de drempel toe.
De stap `trainercijfers` zet de cijfers van de twee hoofdtrainers in `match_coach_ratings`, met de bron `oude-fansite`.
Ze koppelt de trainer aan zijn persoon in `staff` op de datum van de wedstrijd, en alleen als de staf hem zeker als hoofdtrainer heeft.
Een trainer die niet te koppelen is, komt niet in de database, en het logboek noemt de wedstrijd.

### De voorspellingen van de fans van de oude Fansite

De oude tabellen `prognose_inz` (bezoekers met een account) en `prognose_oud` (juli tot december 2001, van vóór de accounts) hebben samen 17.197 voorspellingen.
Het script telt ze per wedstrijd, per voorspelde eindstand en per voorspelde ruststand, en schrijft alleen die aantallen (zie `src/old-site-predictions-export.ts`):

- De vragen noemen alleen de kolommen `wsd_code`, `wsd_seizoen`, `rt`, `ru`, `et` en `eu`, en bij `prognose_inz` ook `id` en `inz_gn`.
  De naam en het e-mailadres van `prognose_oud` en de tijd van elke voorspelling leest het script niet.
- Een bezoeker die dezelfde wedstrijd twee keer voorspelde, telt één keer, met de laatste voorspelling.
  Het script leest daarvoor de naam van de bezoeker en het nummer van de rij, en schrijft ze nooit weg.
  De voorspellingen van vóór de accounts tellen allemaal mee, als aantal.
- `rt` en `ru` zijn de ruststand en `et` en `eu` de eindstand, de thuisploeg eerst, zoals de uitslagen in dezelfde bestanden.
- Een voorspelling voor een wedstrijdcode die niet meer bestaat, valt weg (77 stuks), en de melding noemt per wedstrijd hoeveel.
  Een voorspelling voor een wedstrijd die niet in de bestanden staat (een oefenwedstrijd), valt ook weg, met een telling.

De stap `voorspellingen` van de import zet de aantallen in `match_prediction_counts`, met de bron `oude-fansite`.
De pagina van een wedstrijd van 2001 tot 2007 toont ze op de kaart Prognose.

### De bestanden lezen

`readOldSiteData()` in [`src/old-site-file.ts`](src/old-site-file.ts) leest de hele map.
`readOldSiteFile(bestand)` leest één bestand.
Beide weigeren een bestand met een ander versienummer, een veld dat niet in de vorm past of een waarde buiten de vorm.
`src/old-site-file.test.ts` controleert de namen van alle velden in de bestanden in de repository tegen een lijst met toegestane namen, zodat persoonsgegevens er niet in kunnen komen zonder dat de test faalt.

### De opdracht die de bestanden importeert

`pnpm import:old-site` (op de host `import.mjs --old-site`) leest de bestanden van hierboven en schrijft ze naar de database.
Hij raakt de oude database nooit, want productie kan die niet bereiken.
Hij draait de stappen één voor één, in een vaste volgorde, omdat een wedstrijd een club nodig heeft en een doelpunt een wedstrijd.
Nu zijn er achttien stappen: `clubs`, `schrijfwijzen`, `matches`, `spelers`, `doelpunten`, `uitslagenlijst`, `opstellingen`, `personen`, `doelpunten tegen ons`, `linie en land`, `cijfers`, `trainercijfers`, `voorspellingen`, `fantest`, `seizoencijfers`, `reports`, `jubileumboek` en `selecties`.
De stap `jubileumboek` leest de bestanden van het jubileumboek, die buiten de repository staan (zie _De wedstrijden uit het jubileumboek_).

```sh
pnpm import:old-site --dry-run
pnpm import:old-site
```

- De opdracht leest en controleert de bestanden voordat hij verbinding maakt.
  Past een bestand niet in de vorm, dan schrijft hij niets en stopt hij met exitcode 1.
- Hij neemt de lock van de import, zoals `--season`, en zegt het als een run van cron hem vasthoudt.
- Elke stap schrijft alleen wat verschilt en zegt in één regel hoeveel rijen hij maakte (`new`), wijzigde (`updated`), ongewijzigd liet (`unchanged`) of oversloeg (`skipped`).
  Daaronder staat een regel voor elke nieuwe club, elke club die hij aan een bestaande koppelde en elke rij die hij oversloeg.
  Een tweede run meldt overal `0 new, 0 updated` en schrijft niets.
- Elke stap draait in een transactie van zichzelf.
  De run stopt bij de eerste stap die faalt, want de stappen erna bouwen op die stap; wat de stap deed, is dan teruggedraaid.
- Met `--dry-run` doen alle stappen hun werk in één transactie die aan het eind wordt teruggedraaid: dezelfde getallen en regels, en niets is geschreven.
- De stappen staan in `oldSiteSteps` in [`src/import-old-site.ts`](src/import-old-site.ts).
  Een nieuwe stap is een bestand met een functie en een regel in die lijst; de opdracht blijft zoals hij is.

#### De stap schrijfwijzen

De projecteigenaar koos voor twee spelers een andere schrijfwijze dan de database had (#3008): `Leeroy Echteld` en `Ali Elkhattabi`.
Ze staan in `renamedPlayers` in [`src/old-site-names.ts`](src/old-site-names.ts).
De stap ([`src/renamed-players.ts`](src/renamed-players.ts)) komt vóór de stappen die op een naam koppelen.

- De persoon krijgt de naam uit `personNames`, en de oude naam als schrijfwijze van zijn profiel (`person_spellings`).
  Bij Ali Elkhattabi ook de oude achternaam, zodat een doelpunt van "El Khattabi" hem nog vindt.
- De naam op de regels van `players`, van de opstellingen en van de doelpunten verandert mee.
- Hij krijgt het adres van de nieuwe naam, en het oude adres leidt daarheen.
- Een naam die de redactie zette, blijft staan.
  Een tweede run verandert niets.

De bestanden van het jubileumboek en de wedstrijden die het boek bewaart om terug te zetten, leest de importer meteen in de nieuwe schrijfwijze.

#### De stap uitslagenlijst

Zes wedstrijden in Europa hebben niets in het archief van de Fansite, en geen import leest ze (#2725).
Hun uitslag, hun doelpunten en de bron staan in de lijst `listedResults` in [`packages/db/src/listed-results.ts`](../../packages/db/src/listed-results.ts).
De lijst staat in `@fansite/db`, omdat de site hem ook leest: die geeft zo'n wedstrijd een pagina en noemt de bronnen in "Bronnen".
De stap ([`src/old-site-listed-results.ts`](src/old-site-listed-results.ts)) komt na `doelpunten`, omdat hij de spelers van het seizoen nodig heeft.

- Een wedstrijd zonder uitslag krijgt de uitslag en de status `played`.
  Een uitslag die er al is, ook een van de redactie, blijft staan; verschilt hij van de lijst, dan staat dat in het logboek.
- De doelpunten komen er alleen bij als de wedstrijd er geen heeft en de redactie de doelpunten niet invulde.
  Een doelpunt van ons wordt aan een speler van het seizoen gekoppeld.
- De stap `matches` maakt een uitslag van de lijst niet weer leeg.
  Een tweede run verandert niets.

#### De stap clubs

Voor elke club in `clubs.json` zoekt de stap de club in de database, in deze volgorde:

1. de naam van de oude fansite in `clubs.name`, `club_names.name` of een titel in `club_pages`, zonder hoofdletters, spaties en leestekens (`NEC` is `N.E.C.`);
2. de naam die [`src/old-site-clubs.ts`](src/old-site-clubs.ts) bij de clubcode heeft (`cambuurleeuwarden` is `SC Cambuur`), of de volledige naam uit [`src/club-names.ts`](src/club-names.ts) (`Roda JC` is `Roda JC Kerkrade`);
3. anders maakt hij de club aan, met een adres uit de naam (`fc-basel`; botst het adres, dan komt er een nummer achter) en zonder `wikipedia_page`.

Een naam van de oude fansite die afwijkt, gaat in `club_names`, tenzij een andere club hem al heeft.
Een club zonder pagina krijgt de pagina van Wikipedia zodra de import van Wikipedia een wedstrijd met die club leest; hij maakt geen tweede club.
Een club die samenging of verhuisde (zoals `SVV`) blijft een eigen club.
`Dordrecht '90` niet: dat is FC Dordrecht onder een oudere naam, en de lijst van volledige namen voegt de twee samen (#2044).
Eén uitzondering staat in `oldSiteClubMerges` in [`src/old-site-clubs.ts`](src/old-site-clubs.ts) (#1637): `VVV` van de oude fansite is `VVV-Venlo`.
Staan ze er allebei, en heeft `VVV` geen Wikipedia-pagina, dan voegt de stap ze samen op de manier van de redactie in het beheer (`mergeChosenClubs` in `@fansite/db/club-merge`): wedstrijden, namen, de lijst met namen, thuisstadions, de stand, de uitslagen en de koppen gaan naar `VVV-Venlo`, de naam `VVV` blijft een andere naam en de lege club gaat weg.
De samenvoeging staat in het logboek van het beheer als een handeling van de import, en een tweede run vindt niets meer.
`oldSiteClubIds` geeft voor de stappen erna de club bij elke clubcode.

#### De stap matches

De stap `matches` ([`src/old-site-matches.ts`](src/old-site-matches.ts)) maakt van elke wedstrijd in de bestanden een rij in `matches`, met `data_source = 'oude-fansite'` en `status = 'played'` (of `result_unknown`, zie hieronder), en een rij in `match_statistics` waar ten minste één van de zes cijfers boven 0 is.
Hij doet dit:

- Het seizoen `9091` wordt `1990/91`, en de competitiecode wordt de naam (1 Eredivisie, 2 KNVB Beker, 3 Champions League, 4 Europacup II, 5 Intertoto Cup, 6 UEFA Cup, 7 Eerste divisie, 8 Play-offs UEFA Cup).
- `.thuis`, `.bekerthuis` en `.playoffthuis` zijn thuis, de rest uit.
  De uitslag staat thuis-uit in het bestand en wordt `goals_for` en `goals_against` vanuit sc Heerenveen.
- De ronde is `Speelronde N` bij een volledig seizoen van 34 wedstrijden in de Eredivisie of de Eerste divisie, anders `Wedstrijd N`, steeds in volgorde van datum.
  De oude rondenummers worden niet gebruikt.
- De 58 bekerwedstrijden van 1990/91 tot en met 2006/07 hebben de naam van hun ronde uit de lijst `oldSiteCupRounds` in [`src/old-site-cup-rounds.ts`](src/old-site-cup-rounds.ts) (#1866), met als bron de Nederlandse Wikipedia: `Eerste ronde` tot en met `Vierde ronde`, `Achtste finale`, `Kwartfinale`, `Halve finale`, `Finale`, `Groepsfase, wedstrijd 1` tot en met `3` (op de datum van Wikipedia) en `Verliezersfinale` (1997/98).
  Een regel past op seizoen, club, thuis of uit, en de datum van het bestand; de andere competities houden `Wedstrijd N`.
  Een test (`old-site-cup-rounds.test.ts`) houdt de lijst aan de bestanden.
  Drie regels hebben een `correction`, omdat het bestand de verkeerde kant heeft, en de stap leest ze zoals Wikipedia ze heeft:
  de tweede ronde tegen GVVV van 29 september 1992 (thuis, 7-1; #2734), de groepswedstrijd tegen Emmen van 12 augustus 1995 (thuis, 2-1) en de achtste finale bij NEC van 11 februari 1998 (uit, 3-1).
  Zeven datums van bekerwedstrijden zijn in de bestanden hersteld en staan met hun oude datum in `oldSiteDateCorrections`.
  De export (`export:old-site`) past die lijst toe, met ook de twee datums van competitiewedstrijden erin, zodat een nieuwe export de datums niet terugzet.
  De migratie `0122_set_old_cup_round_names` zet de 58 opgeslagen rijen bij de deploy op hun naam, en de eerste import daarna paste negen rijen aan: de zeven datums en de kant en de uitslag van Emmen en NEC.
  De correctie van GVVV (#2734) zet de eerste import daarna goed: die past alleen de kant van die ene rij aan.
- De opmerking van de uitslag geeft verlenging en strafschoppen (zie de beslissing in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/)).
- `dt` is Amsterdamse tijd.
  Bij `00:00` blijft `kickoff_at` leeg en is het een datum zonder tijd.
- `note` krijgt alleen de opmerkingen van de oude redactie die een feit zijn voor een bezoeker; de rest staat in de beslissing en wordt niet gekopieerd.
  Zonder zo'n opmerking geeft een vervanger achter de naam van de scheidsrechter de zin "In minuut 37 verving … de scheidsrechter." (`substituteNote`).
- Kende het archief van de Fansite de voornaam van een scheidsrechter niet, dan staat er "X." voor de naam.
  De import bewaart dan alleen de achternaam, ook bij een volgende import van een rij die de "X." nog heeft.
- Een wedstrijd waarvan de oude fansite niets vastlegde (0 – 0 bij uitslag en rust, geen doelpunten, kaarten, opstelling, scheidsrechter, toeschouwers, cijfers of opmerking bij de uitslag), krijgt `status = 'result_unknown'` en geen uitslag, geen ruststand en geen toeschouwers (#1622).
  Voor een wedstrijd in de Eredivisie of de Eerste divisie van 1990/91 tot en met 2006/07 leest de stap eerst de kruistabel van Wikipedia (`readCrossTable`): staat daar 0 – 0, dan blijft het een uitslag.
  Kan de tabel niet gelezen worden, dan blijft de wedstrijd zoals hij is.
  Een uitslag die de import van een seizoen uit de kruistabel vulde (#1621), maakt ze niet weer leeg.
  Ook een uitslag van de lijst `oldSiteResultCorrections` (#1637) maakt ze niet leeg, al staat er in de kruistabel een andere.
  De stap van de doelpunten laat een wedstrijd waarvan de bestanden niets vastlegden en die al doelpunten heeft zoals hij is (#1623).
  Een bewaarde wedstrijd die aan de regel voldoet, wordt bij de volgende import leeg gemaakt, tenzij de redactie er iets van invulde.
  Het logboek telt per seizoen hoeveel wedstrijden `result_unknown` kregen en hoeveel 0 – 0 bleef omdat Wikipedia het bevestigt.
- De stap raakt alleen rijen met de bron `oude-fansite`.
  Een rij met dezelfde sleutel en de bron `wikipedia` slaat hij over en meldt hij.
  De aftrap en de uitslag die de redactie invulde (`match_edits`) blijven zoals ze zijn.
  Hij verwijdert nooit een rij: een wedstrijd die niet meer in de bestanden staat, krijgt een regel in het logboek.
- `deriveOldSiteMatches` geeft ook de sleutel (seizoen, competitie, ronde) van elke wedstrijd, voor de stappen erna.

#### De stappen spelers en doelpunten

De stap `spelers` ([`src/old-site-players.ts`](src/old-site-players.ts)) maakt een rij in `players` voor elke speler van ons in een doelpunt, een assist met een code of een opstelling, voor het seizoen van de wedstrijd, met de bron `wedstrijdgegevens` en zonder rugnummer, positie, pagina en persoon.
Een rij die er al is voor dat seizoen en die naam, van welke bron ook, blijft zoals ze is.
De naam mag ook een andere naam van het profiel van de rij zijn, of een schrijfwijze die daarbij geldt (#2430).
Zo maakt de import na een samenvoeging geen rij en geen profiel voor de volledige naam die verdween.
Hebben twee namen uit de bestanden nu één speler, dan houdt de stap `cijfers` het cijfer met de meeste stemmen, en krijgt in een opstelling alleen de eerste de speler.
Een rij die deze stap zelf onder een oude schrijfwijze maakte (`Ger Schaap`, bron `wedstrijdgegevens`, geen pagina en geen persoon) voegt hij samen met de rij van de gekozen schrijfwijze (`Gerrie Schaap`) en haalt hij weg; de doelpunten, opstellingen en cijfers gaan mee.
Het aantal staat bij de gewijzigde rijen, en elke rij heeft een regel in het logboek.
Een code zonder rij in de oude tabel `speler` (`ivan.tzvekov`) krijgt de naam uit de code en een regel in het logboek.
Een code met een spatie (`X. Alberts`) is een speler van de tegenstander en maakt geen rij.

De stap `doelpunten` ([`src/old-site-goals.ts`](src/old-site-goals.ts)) maakt de rijen in `match_goals`, alleen voor een wedstrijd waarvan de doelpunten optellen tot de uitslag.
Een wedstrijd met een uitslag en zonder doelpunten, of met een deel ervan, krijgt er geen en staat als regel in het logboek.
De uitslag is die in de database, dus de uitslag van de redactie als die hem verbeterde.
Tellen de doelpunten niet op, dan gaan ze uit `match_goals` en bewaart de stap ze voor de redactie: een wachtende wijziging in `match_changes` met het deel `goals` en de reden `oldSiteGoalsReason`.
`new_value` is de lijst van de bestanden, `old_value` zijn de doelpunten die de wedstrijd had, en `proposal` heeft allebei.
Dezelfde lijst geeft bij een tweede run geen tweede wijziging, en een lijst die de redactie overnam, laat de stap staan.
Over zo'n wijziging gaat geen mail uit, en de import neemt haar nooit zelf over.
Een eigen doelpunt telt voor de club die ervan profiteert, de minuut 0 is een lege minuut en `penalty` is waar bij `strafschop`, `srafschop` en `penalty`.
De stap raakt alleen wedstrijden met de bron `oude-fansite` en laat een wedstrijd met doelpunten van de redactie of opgeslagen wedstrijdgegevens zoals hij is.
De redenen staan in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).

#### De stap opstellingen

De stap `opstellingen` ([`src/old-site-lineups.ts`](src/old-site-lineups.ts)) maakt van elke wedstrijd met een opstelling wedstrijdgegevens met de bron `Oude fansite`: een rij in `match_records`, de spelers van beide teams in `match_appearances`, de wissels, de kaarten en de koppeling van doelpunten en assists aan de spelers.
Wat de gegevens worden, rekent [`src/old-site-record.ts`](src/old-site-record.ts) uit zonder database, zodat een test en het controleverslag hetzelfde resultaat kunnen lezen (`judgeStoredOldSiteMatch` in `src/old-site-lineups.ts` zet het samen met de bewaarde doelpunten).

- De wissels volgen uit de minuut erin en de minuut eruit: een invaller vervangt een speler van zijn team die op dezelfde minuut eruit gaat.
  Op het einde van de wedstrijd gaat iedereen die uitspeelde op die minuut eruit.
  Gaan er dan meer spelers van het team eruit dan er invallers komen, dan wijst de stap niemand aan (#1915).
  De invaller krijgt geen wissel, en de gegevens blijven `bezig`, met de reden dat het archief niet zegt wie eruit ging.
  De lijst `oldSiteSubstitutionCorrections` in [`src/old-site-substitution-corrections.ts`](src/old-site-substitution-corrections.ts) zegt wie het was, nu voor twee wedstrijden: NEC uit in 2000/01 en Roda JC uit in 2001/02.
  Een regel die niet op de bestanden past, komt in de log en verandert niets.
- Onze ploeg krijgt een formatie (`formation_ours`) als de volgorde van de elf beginspelers en hun linie het eens zijn (`deriveOldSiteFormation` in [`src/old-site-formation.ts`](src/old-site-formation.ts)).
  De linie staat per speler in `players.json` als `line` (`doelman`, `verdediger`, `middenvelder`, `aanvaller` of `null`), uit `speler.linie` van de oude database.
  Het land staat er als `country` (twee hoofdletters of `null`), uit `speler.nationaliteit`, in de codes van de oude site.
  Het zijn 269 van de 566 wedstrijden met gegevens; de rest blijft een lijst, en de tegenstander altijd.
  De pagina zegt onder het veld dat de formatie is afgeleid, zolang de redactie de gegevens niet opsloeg.
- De stap koppelt een opgeslagen speler van ons eerst op zijn rij in `players`, en dan pas op team en naam, en past de rij aan op haar plek (#1937).
  Zo houdt een speler met een nieuwe schrijfwijze van zijn naam zijn rij, met haar id, doelpunten, kaarten en wissels.
  De volgorde staat per team in `place`, ook voor een speler wiens rij eerder opnieuw werd toegevoegd.
- Het archief schrijft een linie van rechts naar links, en de site leest haar van links naar rechts (#2221).
  Hebben de gegevens een formatie, dan schrijft de stap de keeper eerst en daarna elke linie van de formatie in de omgekeerde volgorde van het archief.
  Ze leidt de formatie af vóór het omdraaien.
  Gegevens zonder formatie, de bank en de tegenstander houden de volgorde van het archief.
- Een kaart zonder minuut krijgt bij geel een lege minuut en bij rood de minuut waarop de speler eruit ging.
  Een geel-rode kaart voor een speler zonder gele kaart in die wedstrijd krijgt een gele kaart zonder minuut, want de oude fansite schreef de twee als één kaart.
  Een kaart voor de trainer staat in de log.
- `checkMatchRecord` beslist over de status.
  De gegevens zijn `klaar` als de regels geen fout vinden en de stap niets wegliet; anders zijn ze `bezig`, en de log noemt per wedstrijd de reden.
  De eerste regel van de stap telt de wedstrijden met gegevens: `566 records: 505 klaar, 61 bezig`.
- De stap raakt alleen wedstrijden met de bron `oude-fansite`, en laat gegevens die de redactie opsloeg zoals ze zijn.
  Een tweede run verandert niets.

#### De stap personen

De stap `personen` ([`src/old-site-persons.ts`](src/old-site-persons.ts)) koppelt de spelers met de bron `wedstrijdgegevens` en zonder persoon aan een persoon, een titel van de Nederlandse Wikipedia.
Dezelfde functie, `linkPersonsByName`, geeft na het opslaan van een selectie ook de rijen van dat seizoen zonder pagina en zonder persoon een persoon (#1048), behalve rijen van de redactie en rijen die op een Engelse titel wachten.
Hij koppelt alleen als het zeker is, en hergebruikt `createPersonBook`, dus titels en doorverwijzingen komen in `person_pages`.

- Heeft een andere rij met dezelfde naam al een persoon, in een ander seizoen of met een andere bron, dan krijgt de speler die persoon, zonder verzoek.
- Anders is de titel de naam.
  De stap vraagt de tekst van de pagina (`?action=raw`), volgt een doorverwijzing en koppelt alleen als het artikel in een categorie van voetballers staat.
- Is er geen artikel onder de titel, dan krijgt de speler een persoon op de naam alleen: zonder titel, met de naam gesplitst volgens de regels voor namen, en dus zonder link naar Wikipedia.
  Elke speler in de kaart Selectie heeft zo een persoon en een vette achternaam.
- Twijfel koppelt niets en komt als regel in het logboek: een doorverwijspagina, geen voetballer, of een verzoek dat niet kon.
  Zo'n rij komt in `personTitleAliases` of blijft staan, en `pnpm run import:status` noemt zijn naam bij "Players without a person".
  `--report` noemt de spelers die nog geen persoon hebben, onder _Spelers zonder persoon_.
- De bestanden hebben geen geboortedatum, dus er is er geen om te vergelijken met die van Wikidata.
  Een tweede run vraagt alleen nog naar de namen zonder persoon, en raakt geen rij met een andere bron dan `wedstrijdgegevens`.
- De tests vragen Wikipedia nooit: ze geven de stap eigen antwoorden (`titles` in `runOldSiteImport`) of gebruiken een webserver op deze computer.

#### De stap doelpunten tegen ons

De stap `doelpunten tegen ons` ([`src/old-site-opponent-goals.ts`](src/old-site-opponent-goals.ts), #1054) koppelt een doelpunt van een tegenstander in de oude seizoenen aan de persoon die we al hebben.
De gegevens van de oude fansite geven zo'n doelpunt alleen als naam, ook als de man ook voor ons speelde en zijn doelpunten voor ons wel bij zijn persoon hangen.
De stap zet alleen `person_id`.
`wikipedia_page` en `player_id` blijven leeg, dus de wedstrijdpagina toont de naam nog zonder link.

- De regel is een exact gelijke volledige naam, en precies één persoon van ons met die naam (`persons.name`).
  Een naam die twee personen hebben, koppelt de stap niet, en hij telt hem apart als een doelpunt van die naam geen persoon heeft.
  Een doelpunt dat al een van die twee personen heeft, houdt hem (#2395).
  Heeft de persoon van een doelpunt de naam niet meer, dan haalt de stap de koppeling weg.
  Een naam uit `personsWhoDiffer` wordt nooit gekoppeld.
  Een achternaam alleen wordt ook nooit gekoppeld.
- De stap legt geen nieuwe koppeling als de persoon op de wedstrijddag jonger dan 15 of 41 of ouder is (#2396), en telt die doelpunten in het logboek.
  Om de leeftijd alleen haalt de stap geen koppeling weg.
- Een gelijke naam bewijst niet dat het dezelfde man is.
  `opponentGoalNamesakes` in `packages/db/src/persons.ts` is de uitzonderingslijst voor een tegenstander die een naamgenoot is.
  Zet een naam erin, en de volgende import haalt de koppeling weg.
- Eigen doelpunten, doelpunten van ons en doelpunten in een wedstrijd waarvan de redactie de doelpunten invulde of de wedstrijdgegevens bewaarde (`match_edits`, `match_records.saved_by`), verandert de stap niet.
- Een tweede run verandert niets.
  De stap `doelpunten` laat `person_id` staan, en een samenvoeging van personen in het beheer zet de koppeling mee om.
- `pnpm run import:status` toont onder `Goals against us linked to a person (old seasons)` per seizoen hoeveel doelpunten een persoon kregen en hoeveel een naam hebben die bij meer dan één persoon past.
  Daarna volgt elke gekoppelde naam met de seizoenen tegen ons en voor ons, zodat de lijst in één keer na te kijken is.

#### De stap linie en land

De stap `linie en land` ([`src/old-site-person-facts.ts`](src/old-site-person-facts.ts)) geeft een persoon de linie en het land van zijn speler in de oude tabel (`line` en `country` in `players.json`, #1052).
Hij vraagt niets en leest geen naam: de persoon is die van de rijen in `players` die de stap `spelers` voor de oude speler maakte of vond.

- De linie komt op een persoon zonder linie, of met de linie van de selectie.
  Het land komt op een persoon zonder land, of met het land van de selectie.
  Beide krijgen de bron `old-site`.
- Wat de redactie, Wikidata of (voor het land) de lijst van spelers zegt, blijft staan.
  De import van de feeds vervangt een waarde van de oude fansite later door een sterkere bron, als die er komt.
- Het land in het bestand is de code van de oude site, en de lijst `oldSiteCountryCodes` zegt welk land dat is: `CR` is Kroatië en `VS` de Verenigde Staten.
  Een code die niet in de lijst staat, zoals `YU`, geeft geen land en een regel in het logboek.
- Een oude speler zonder persoon slaat de stap over, en hij telt hem bij `skipped`, met de codes in een regel.
  Dat geldt ook voor een oude speler wiens rijen twee personen hebben.
- Het logboek zegt hoeveel linies en landen de stap invulde, en hoeveel personen daarna nog zonder zijn:

  ```text
  Old site, step linie en land: 0 new, 61 updated, 100 unchanged, 9 skipped
    9 old players have no person, so nothing is filled in: …
    the country of 1 old player is not one we know, so it is left empty: radoslav.samardzic (YU)
    48 lines and 37 countries filled in from the old fansite
    persons without a line: 81, without a country: 33
  ```

  De getallen in dit voorbeeld zijn verzonnen.

- Een tweede run verandert niets.

De andere twee bronnen van #1052, de lijst van spelers en de selectielijsten, vult de import van de feeds bij elke run (zie _De gegevens van de personen uit Wikidata_).
`pnpm run import:status` toont per bron hoeveel personen er een linie en een land van hebben, en hoeveel zonder zijn.

#### De stap reports

De stap `reports` ([`src/old-site-reports.ts`](src/old-site-reports.ts)) zet de geschreven verslagen in `match_reports`.
Die tabel staat los van `match_records`, de wedstrijdgegevens met opstellingen en gebeurtenissen.
De wedstrijd is die tegen dezelfde club binnen een dag, uit welke bron ook.
Vindt de stap er zo niet precies één, dan neemt hij de wedstrijd van de oude fansite in dezelfde competitie en ronde.
Een verslag zonder wedstrijd komt als regel in het logboek en in het controleverslag, en de stap gaat door.
Hij schrijft alleen wat verschilt en haalt een verslag weg dat niet meer in de bestanden staat.
`hidden_at`, of de redactie het verslag verborgen heeft, raakt hij niet aan.

#### De stap selecties

De stap `selecties` ([`src/old-site-completeness.ts`](src/old-site-completeness.ts)) bewaart de volledigheid van de selectie van elk seizoen waarin een speler met de bron `wedstrijdgegevens` staat, met `storeCompleteness`.
Zonder die rij toont de kaart Selectie "onbekend" bij een seizoen met alleen spelers uit de wedstrijdgegevens.
Een seizoen met alleen die spelers krijgt de beste bron `wedstrijdgegevens`; een seizoen met een betere lijst houdt die bron.
Een tweede run zonder nieuwe gegevens schrijft niets.
Spelers die een redacteur in het beheer aan wedstrijdgegevens toevoegt, hebben ook de bron `wedstrijdgegevens`: het seizoen krijgt zijn rij bij de eerstvolgende `pnpm import:completeness` of import van de oude site.

#### Het controleverslag

`pnpm --silent import:old-site --report` (op de host `import.mjs --old-site --report`) schrijft een controleverslag in Markdown, in het Nederlands, over wat de import niet kon vullen of niet vertrouwde ([`src/old-site-check.ts`](src/old-site-check.ts)).
Het leest de bestanden en de database en schrijft niets in de database.
Het neemt de lock van de import niet, want het leest alleen, en het kan niet samen met `--dry-run`.
Voor de kruistabellen vraagt het de Nederlandse Wikipedia om één pagina per seizoen van de competitie, met de fetcher van de importer.

- Een tabel per seizoen telt de wedstrijden in het bestand en in de database, de doelpunten die optellen, ontbreken of een deel zijn, de opstellingen, de wedstrijdgegevens `klaar` en `bezig`, de scheidsrechters, de toeschouwers, de cijfers en de wedstrijden zonder aanvangstijd.
- Het hoofdstuk _Geschreven verslagen_ telt de verslagen in de bestanden, met een verslag van een helft en zonder, en in de database, en noemt de verslagen zonder wedstrijd.
- Daarna komen de lijsten: wedstrijden die in het bestand maar niet in de database staan, en omgekeerd; rondes met een ander nummer; opmerkingen van de oude redacteuren; doelpunten die niet optellen; wedstrijdgegevens die `bezig` zijn, met de reden per regel; spelers van wie de code geen rij in de oude tabel had; kaarten die de import oversloeg of afleidde; regels van `oldSiteSubstitutionCorrections` die niet passen; doelpuntenmakers en assists zonder speler; nieuwe clubs en clubs die aan een bestaande zijn gekoppeld.
- Het hoofdstuk _Uitslagen naast de kruistabellen van Wikipedia_ heeft een deel per seizoen van 1990/91 tot en met 2006/07 ([`src/old-site-cross-tables.ts`](src/old-site-cross-tables.ts)).
  `readCrossTable` in [`src/read-cross-table.ts`](src/read-cross-table.ts) leest de tabel onder het kopje _Uitslagen_ van `Eredivisie <seizoen>`, of van `Eerste divisie <seizoen>` voor 1991/92 en 1992/93.
  Het deel noemt de wedstrijden van sc Heerenveen waarvan de uitslag in de database anders is, en de wedstrijden die in de tabel staan en niet in de database.
  Het zoekt de wedstrijd op seizoen, competitie en club (`findMatchesByClub` in `@fansite/db/match-lookup`), en thuis en uit tellen mee.
  De club vindt het met het artikel waar de rij naar linkt of met een naam die een van de tabellen voor dat artikel toont (`clubFinder` in [`src/old-site-clubs.ts`](src/old-site-clubs.ts)).
  De datums vergelijkt het niet, want de kruistabel heeft er geen.
  Een wedstrijd van de lijst `oldSiteResultCorrections` staat niet bij de verschillen: het deel noemt hem apart, als gecorrigeerd, met de uitslag van de kruistabel (#1637).
  Is een pagina of een tabel niet te lezen, dan staat het seizoen er met de reden.
  Het vraagt alleen de seizoenen waarvan de bestanden een competitiewedstrijd hebben, en het onthoudt robots.txt niet in de database.
- Buiten dat hoofdstuk rekent het controleverslag niets zelf uit.
  Het vraagt het aan de stappen (`deriveOldSiteMatches`, `deriveOldSiteGoals`, `deriveOldSitePlayers`, `judgeStoredOldSiteMatch` en `findOldSiteClubs`), die hun meldingen als gegevens geven, en zet ze om in Nederlandse zinnen.
- Het noemt namen zoals ze in de wedstrijd stonden, op de samengevoegde schrijfwijzen na (`oldSiteNameCorrections` in `src/old-site-names.ts`: de keuzes van de projecteigenaar en de schrijfwijze van Wikipedia).
  De lijst _Namen om te beslissen_ noemt de namen die op elkaar lijken en niet zijn samengevoegd.
- Voor elk seizoen met een bestand van het jubileumboek legt het hoofdstuk _Het jubileumboek naast de tabel van Wikipedia_ de wedstrijden en de doelpunten per speler naast de tabel op de pagina van het seizoen (`Sc Heerenveen in het seizoen 1990/91`, [`src/centenary-book-check.ts`](src/centenary-book-check.ts)).
  Het telt uit het bestand, dus ook wedstrijdgegevens die `bezig` blijven tellen mee.
  Het noemt bij hoeveel spelers een van de twee getallen verschilt.
  Met `--book-details` noemt het elke speler, met de getallen van beide kanten.
- Een seizoen met wedstrijden uit het jubileumboek in de database heeft in het hoofdstuk over de kruistabellen alleen het aantal verschillen.
  Ook daar noemt `--book-details` elk verschil.
- Het verslag slaat een wedstrijd van het archief over die het boek in de database heeft, net als de stappen van het archief (`withoutCentenaryBookMatches` in [`src/centenary-book.ts`](src/centenary-book.ts)).
  Ze telt niet mee in _Per seizoen_ en staat niet bij de wedstrijden die niet in de database staan.
  Eén regel onder de tabel zegt hoeveel wedstrijden van welke seizoenen dat zijn.
- Het controleverslag van een run staat in [`docs/oude-wedstrijden-hiaten.md`](../../docs/oude-wedstrijden-hiaten.md).
  Maak het opnieuw na de import met `pnpm --silent import:old-site --report > docs/oude-wedstrijden-hiaten.md`; `--silent` houdt de regels van pnpm uit het bestand.

#### Op de host

De bestanden zitten niet in `import.mjs`: `pnpm --filter site assemble` zet ze in `apps/importer/data/oude-fansite/` naast het bestand, en de deploy kopieert ze mee.
De bestanden van het jubileumboek gaan niet mee met de deploy: die zet je zelf op de host (zie _De bestanden van het jubileumboek op de host_ in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md)).
Op acceptatie start je de opdracht in GitHub met de workflow _Import old site_, zonder SSH, met de keuze `import`, `report` of `status` (zie _De wedstrijden van de oude fansite importeren_ in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md)).

### De wedstrijden uit het jubileumboek

Voor de seizoenen van 1990/91 tot en met 2019/20 kunnen de wedstrijden uit het jubileumboek "100 jaar vv & sc Heerenveen" (2020) komen, in een bestand per seizoen.
De projecteigenaar besloot het boek als bron te gebruiken.
Het boek gaat voor het archief, Wikipedia en de redactie bij alles wat het geeft, en wat het niet geeft, blijft staan (zie _De stap jubileumboek_).

#### Het bestand

De variabele `CENTENARY_BOOK_FOLDER` noemt de map met de bestanden: een absoluut pad, buiten de repository en buiten `public_html`.
De bestanden komen nooit in de repository, ook niet als voorbeeld in een test.
Zonder de variabele, of zonder bestanden in de map, doet de stap niets en zegt hij dat in één regel.
Er is een bestand per seizoen, zoals `1990-91.json` voor 1990/91.
De vorm staat in [`src/centenary-book-file.ts`](src/centenary-book-file.ts), als strikt schema van zod met een versienummer (`version: 1`).
Het bestand heeft alleen feiten, in een vorm van ons, en geen tekst uit het boek.

```json
{ "version": 1, "season": "1990/91", "matches": [] }
```

Per wedstrijd:

- `competition`: een waarde uit `competitions` in [`packages/db/src/schema.ts`](../../packages/db/src/schema.ts), zoals `Eredivisie`, `KNVB Beker` of `UEFA Cup`;
- `round`: de ronde, buiten de Eredivisie en de Eerste divisie verplicht en in die twee `null`;
  Beide wedstrijden van een nieuw tweeluik hebben een eigen ronde nodig;
- `opponent`, `home` en `date`, de datum zonder tijd;
- `result`: `for` en `against`, onze doelpunten eerst, `extraTime` en `penalties`;
  verlenging kan niet in de Eredivisie en de Eerste divisie, en strafschoppen komen alleen na verlenging bij een gelijke stand;
  een serie na een tweeluik dat alleen over twee wedstrijden gelijk is, kan de database niet bewaren;
- `referee` en `attendance`, die allebei `null` mogen zijn;
- `lineup`: `goalkeeper`, `defenders`, `midfielders` en `forwards`, elke linie in de volgorde van het boek, dus van rechts naar links (de stap draait haar om);
- `substitutions`: `minute` (mag `null`), `out` en `in`;
- `cards`: `kind` (`geel`, `geel-rood` of `rood`) en `player`, zonder minuut;
- `goals`: `minute` (mag `null`), `player`, `ours`, `penalty` en `ownGoal`; een eigen doelpunt met `ours: true` is er een van de tegenstander in ons voordeel.

Naast de wedstrijden kan het bestand `newPlayers` hebben: een lijst van spelers van ons die we nog niet kennen.
Elke speler heeft een `name`, en mag een `position` (een waarde uit `playerPositions`) en een `country` (een landcode, zoals `NL`) hebben.
Zonder de lijst blijft een bestand geldig.

```json
{ "version": 1, "season": "1990/91", "matches": [], "newPlayers": [{ "name": "Sietse Sprinter", "country": "NL" }] }
```

CI ziet de bestanden niet, dus de import controleert ze zelf, voordat hij iets schrijft (`readCentenaryBook`):

- de naam van een bestand is die van zijn seizoen;
- elf spelers in de basis, en geen speler twee keer;
- linies die samen een formatie van tien veldspelers maken;
- doelpunten die optellen tot de uitslag;
- bij elke wissel gaat een speler eruit die dan op het veld staat, en komt er een in die nog niet speelde;
- elke naam in `newPlayers` staat er één keer in, en speelt in een wedstrijd van het bestand.

Klopt een bestand niet, dan stopt de hele opdracht en schrijft ze niets.
Het boek zelf heeft zulke gaten.
Vul het seizoensbestand dan met de hand aan, uit onze eigen gegevens of na een blik in het boek: de import raadt nooit.

#### Het logboek noemt alleen aantallen

Het logboek van de workflow is openbaar.
Daarom noemen de stap en het controleverslag alleen aantallen, ook in een foutmelding.
Met `--book-details` achter de opdracht noemen ze elke wedstrijd en speler.
Gebruik die optie alleen op je eigen computer of over SSH; de workflow geeft haar niet mee.

```sh
pnpm import:old-site --dry-run --book-details
```

#### Wat er was, en wat het boek vervangt

Vlak voordat de stap een wedstrijd voor het eerst wijzigt, bewaart hij haar in de tabel `match_book_originals` ([`src/centenary-book-originals.ts`](src/centenary-book-originals.ts)):
de velden van de wedstrijd, de wedstrijdgegevens van beide ploegen, de doelpunten en de invoer van de redactie, als JSON.
Daar horen ook de kaarten uit Wikipedia van een wedstrijd zonder opstelling bij (`match_unrecorded_cards`).
Die verdwijnen bij de volgende _Import seasons_ als het boek elf basisspelers geeft, dus de lijst noemt ze bij de kaarten.
Een latere import schrijft die rij niet over.
Een wedstrijd die het boek toevoegt, krijgt een rij zonder wedstrijd.
In `bookPlayers` staan bij een rij de spelers en personen die de stap toevoegde, zodat de opdracht die het boek verwijdert ze terugvindt.
Een wedstrijd die de bron `jubileumboek` al heeft zonder zo'n rij, krijgt er geen: wat ze nu heeft, is niet wat er voor het boek stond.
Een toegevoegde speler staat bij de eerste wedstrijd met een rij die hem noemt, en anders bij een andere van het seizoen.
Heeft geen wedstrijd van het seizoen een rij, dan stopt de stap: zet de speler eerst in de selectie.
Op hetzelfde moment krijgt de wedstrijd in `previous_sources` waar ze vandaan kwam (zie de [README van `@fansite/db`](../../packages/db/README.md)).

Met `--book-list` schrijft de stap in de map van `CENTENARY_BOOK_FOLDER` voor elk seizoen met een bestand een lijst, zoals `wijzigingen-1993-94.csv`, ook bij `--dry-run`:

```sh
pnpm import:old-site --dry-run --book-list
```

- Het bestand is UTF-8 met puntkomma's en een Nederlandse kop, en opent in Numbers.
- Elke regel is een waarde die het boek vervangt of weghaalt: seizoen, datum, tegenstander, thuis of uit, veld, oude waarde, nieuwe waarde en of de redactie de oude waarde had ingevuld.
- De velden zijn datum, aftraptijd, uitslag, verlenging, strafschoppen, ruststand, scheidsrechter, toeschouwers, formatie, speler, wissel, doelpunt, kaart, gemiste strafschop en strafschoppenserie, bij de opstellingen ook van de tegenstander.
- Een uitslag noemt de thuisclub eerst, zoals overal.
- Wat wij hadden en het boek niet heeft, staat er met `staat niet in het boek`.
- Een leeg veld dat de stap vult, staat er niet in.
- De lijst vergelijkt de bewaarde wedstrijd met wat de run achterlaat, dus ook na een tweede run is ze volledig.
  Een waarde die de redactie na een import wijzigde en die de run terugzet, staat er ook in.
- "Ingevuld door de redactie" kijkt per onderdeel van `match_edits` en naar opgeslagen wedstrijdgegevens, niet per veld.
- Een waarde die een spreadsheet als formule zou lezen, staat er als tekst, met een `'` ervoor.
- Zonder `--book-list` schrijft de stap geen bestand, en de workflow geeft de optie niet mee.
- De lijst noemt spelers en waarden, dus ze blijft bij de bestanden, buiten de repository.

Het logboek zegt alleen hoeveel waarden vervangen en hoeveel lege waarden gevuld zijn.
Kan de stap een lijst niet schrijven, dan is de import al opgeslagen.
Een volgende run geeft de lijst, maar zonder de waarden van de redactie die de mislukte run terugzette.

#### De stap jubileumboek

De stap `jubileumboek` ([`src/centenary-book.ts`](src/centenary-book.ts)) draait na de andere stappen van het archief, en voor `selecties`.
Hieronder staat "een regel in het logboek" voor een aantal, en met `--book-details` voor een regel per wedstrijd of speler.

- **Eerst controleren, dan schrijven.**
  De stap schrijft niets, van geen enkel seizoen, als een van deze dingen speelt:
  - een speler van ons is niet te vinden (zie _Spelers die niet in de selectie staan_); de melding telt ze allemaal, zodat je ze in één keer herstelt;
  - het bestand heeft in een competitie twee wedstrijden tegen dezelfde club aan dezelfde kant (thuis of uit);
  - een wedstrijd past op twee rijen, of alleen op een rij aan de andere kant (thuis of uit);
  - we hebben een wedstrijd in een competitie van het bestand die het bestand niet heeft, behalve een afgelaste.
    Die is nooit gespeeld en blijft zoals ze is, met haar ronde, en ze telt ook niet bij de controle op thuis of uit.
    Noemt het bestand haar wel, dan koppelt de stap haar als elke wedstrijd en wordt ze `played`.
    Past er ook een wedstrijd die niet is afgelast, dan koppelt de stap die;
  - een nieuwe wedstrijd zou de ronde van een andere krijgen.
- **Spelers die niet in de selectie staan** ([`src/centenary-book-players.ts`](src/centenary-book-players.ts)).
  Een naam die in `players` van het seizoen staat, is die speler.
  Voor een andere naam geldt:
  - Kennen we precies één persoon met precies die naam, dan krijgt die een rij in `players` van het seizoen.
    Staat die persoon onder een andere naam in de selectie, dan gebruikt de stap die rij.
    Kennen we meer personen met die naam, dan stopt de stap.
  - Staat de naam in `newPlayers` van het bestand, dan maakt de stap een persoon en een rij.
    Alleen die lijst maakt een persoon, zodat een verkeerd gelezen letter nooit een tweede speler met een eigen pagina wordt.
    Staat een naam uit de lijst al bij ons, als persoon of in de selectie, dan stopt de stap.
    Dat geldt niet voor wat het boek zelf eerder toevoegde.
  - Een andere schrijfwijze van een persoon (`person_spellings`) telt ook als een naam die we kennen.
    De stap koppelt er niet op: hij stopt en stelt die persoon voor.
    Is de naam de schrijfwijze van de een en de naam van een ander, dan passen er meer personen.
  - Elke andere naam stopt de stap.
    Met `--book-details` noemt de melding erbij welke naam die we kennen het dichtst bij komt: dezelfde letters zonder accenten, een korte voornaam met dezelfde achternaam, of hoogstens twee letters verschil.
    Het blijft een voorstel: verbeter de naam in het bestand.

  Een rij die de stap toevoegt, krijgt de bron `wedstrijdgegevens`.
  Een latere import van de selectie kan haar aanvullen, en maakt geen tweede.
  Het adres van de pagina van een nieuwe speler komt zoals bij elke speler.
  Het logboek zegt hoeveel spelers erbij komen, en noemt ze met `--book-details`.

- **Clubs.**
  De stap zoekt de tegenstander zoals de stap `clubs` dat doet.
  Een club die er niet is, maakt hij aan met een naam en een adres en zonder Wikipedia-pagina, met een regel in het logboek.
- **Koppelen.**
  De stap koppelt een wedstrijd op seizoen, competitie, club en thuis of uit, ook in de beker en in Europa.
  De datum en de ronde tellen daarbij niet.
  Een gekoppelde rij houdt haar `id`, en zonder rij maakt hij een nieuwe wedstrijd.
- **Rondes.**
  Een wedstrijd van Wikipedia of van de redactie houdt haar ronde, en ook een wedstrijd die de stap eerder schreef.
  In de Eredivisie en de Eerste divisie volgt de ronde van een wedstrijd van het archief de volgorde van de datums: `Speelronde 1` en verder als het seizoen 34 wedstrijden heeft, anders `Wedstrijd 1` en verder, zoals het archief.
  Buiten die twee competities houdt ook het archief zijn ronde.
  Een nieuwe wedstrijd krijgt het nummer van haar datum, of het laagste vrije, en buiten de twee competities de ronde uit het bestand.
  De ronde van een afgelaste wedstrijd die niet in het bestand staat, is bezet.
- **Wat het boek beslist.**
  Voor elk seizoen met een bestand gaat het boek voor het archief, Wikipedia en de redactie, bij alles wat het geeft:
  de datum, de uitslag, de scheidsrechter en de toeschouwers, onze opstelling met de formatie (zoals 4-4-2), onze wissels, onze kaarten en de doelpunten van beide ploegen.
  De wedstrijd krijgt de bron `jubileumboek`, de status `played` en de wedstrijdgegevens de bron `100 jaar vv & sc Heerenveen (2020)`.
  Een wedstrijd van de redactie krijgt die bron ook, en houdt haar `id`.
- **Wat blijft** ([`src/centenary-book-merge.ts`](src/centenary-book-merge.ts)):
  - een lege waarde in het boek wist die van ons nooit;
  - de aftraptijd, zolang de datum gelijk blijft, en het stadion, de opmerking, neutraal terrein en de link naar het forum;
  - de opstelling, de formatie, de wissels en de kaarten van de tegenstander;
  - gemiste strafschoppen en strafschoppen uit de serie, zolang de speler in de wedstrijd staat;
  - onze rugnummers, de aanvoerder en de wisselspelers die niet invielen;
  - bij een doelpunt van dezelfde maker: de assist, "Geen assist", de persoon van de maker, en de blessuretijd bij dezelfde minuut (onze 90+4 blijft als het boek 90 zegt);
  - de minuut van een doelpunt, wissel of kaart die het boek niet geeft;
  - een naam die bij de onze past (`isSameName`), houdt onze schrijfwijze.
  - een doelpunt van de tegenstander blijft bij hun speler als het boek hem anders noemt, mits de minuut en de achternaam gelijk zijn.
    Het houdt dan de opgeslagen naam, en daarom staat het niet in de lijst.
  - een doelpunt van de tegenstander dat het boek toevoegt, krijgt hun speler als precies één in de opgeslagen opstelling die naam heeft.
- **Wat niet meer past, gaat weg** en staat in de lijst, zoals de assist van een speler die volgens het boek niet speelde.
  Dat geldt ook voor een assist of gemiste strafschop van een speler die niet op het veld stond, en voor de schoten van een serie die de wedstrijd niet heeft.
  Zet een verbeterd bestand die speler terug, dan komt de assist terug uit de bewaarde wedstrijd.
  Wat de redactie na een import weghaalde terwijl het wel paste, blijft weg.
- **Ruststand.**
  Een opgeslagen ruststand blijft zolang hij klopt met de doelpunten, en gaat anders weg.
- **Naast een wedstrijd zonder opstelling.**
  De minuut van een kaart komt ook uit `match_unrecorded_cards`, en een gemiste strafschop van ons met een minuut uit `match_penalty_misses` komt in de wedstrijdgegevens.
  De rijen zelf blijven staan.
- **De redactie.**
  De eerste keer gaan de markeringen in `match_edits` weg (de bewaarde wedstrijd heeft ze), en een voorstel dat in `match_changes` wacht, vervalt (`rejected`, `replaced`).
  Een markering van daarna blijft zolang iets van wat de redactie in dat deel invulde blijft staan.
  Een verslag dat de redactie daarna opslaat, houdt wie dat deed.
- **De opstelling.**
  De spelers krijgen in `place` de keeper, dan elke linie van links naar rechts, en dan de invallers en de wisselspelers die niet invielen.
  Het boek noemt een linie van rechts naar links, dus de stap draait haar om, met dezelfde functie als het archief (`turnLines` in [`src/old-site-record.ts`](src/old-site-record.ts)).
  De scheidsrechter wordt gekoppeld aan zijn eigen gegeven (`linkMatchToReferee`), en een nieuwe bekerfinale krijgt `neutral`.
- **Zonder minuut.**
  Een wissel zonder minuut komt mee met zijn twee spelers, en een kaart heeft in het boek nooit een minuut.
  Een geel-rode kaart zonder gele kaart krijgt er een vóór zich, zoals bij de import van het archief.
- **Wat de stap weglaat.**
  Een kaart van een speler die niet speelde.
  De gegevens blijven dan `bezig`, met een regel in het logboek, net als wanneer een regel voor wedstrijdgegevens niet klopt.
- **Cijfers van fans** (`player_ratings`) gaan mee naar de nieuwe rij van hun speler.
  Viel een speler weg door een fout in een bestand, dan komen ze na de verbetering uit de bewaarde wedstrijd terug.
- **Het archief en Wikipedia laten de wedstrijd staan.**
  De stappen `matches`, `doelpunten`, `uitslagenlijst` en `opstellingen` laten een wedstrijd van het archief weg als het boek hem heeft, met één regel in het logboek.
  In een competitie die het boek heeft, telt ook een wedstrijd van de redactie als een wedstrijd van het boek.
  Heeft het boek maar een deel van een competitie in een seizoen, dan stoppen ze: het archief nummert de rondes door te tellen, en de rest zou andere rondes krijgen.
- **Latere imports laten de wedstrijd staan.**
  De import van een seizoen, ook die van elk uur, voegt haar niet nog eens toe, ook niet als het boek een andere dag en ronde heeft dan de pagina.
  De opstellingen en de kaarten van Wikipedia en het programma van het seizoen slaan haar over, en wat naast haar staat blijft.
  De kruistabellen, gemiste strafschoppen en TheStatsAPI raken haar niet.
- **Cijfers, voorspellingen en wedstrijdverslagen blijven.**
  De stappen `cijfers`, `trainercijfers`, `voorspellingen` en `reports` vinden een wedstrijd van het boek op dezelfde manier, ook met een andere datum of ronde (`oldSiteMatchIds` en `bookMatchIds`).
- **De persoon van een tegenstander.**
  Koos de redactie wie een doelpunt tegen ons maakte (`opponent_scorer_choices`), dan houdt het doelpunt die persoon.
- Een tweede run verandert niets.

## De wedstrijdgegevens van TheStatsAPI

`pnpm --filter @fansite/importer import:match-records` (op de host `import.mjs --match-records`) geeft de wedstrijden van 2020/21 tot en met 2025/26 zonder wedstrijdgegevens gegevens met opstelling, wissels, kaarten en gemiste strafschoppen.
Wikipedia heeft die gegevens niet, en TheStatsAPI is hiervoor eenmalig de bron.
De service heeft sc Heerenveen pas vanaf september 2020, dus eerdere seizoenen kunnen hier niet bij.
De beslissingen staan in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).

**De licentie:** wedstrijdgegevens en statistieken per wedstrijd met de bron TheStatsAPI vallen niet onder CC BY-SA 4.0.
We tonen ze onder de voorwaarden van TheStatsAPI, en wie ze wil overnemen, heeft daar zelf een licentie van TheStatsAPI voor nodig.
Die voorwaarden verbieden publicatie in bulk, dus de gegevens komen niet in de repository, ook niet als voorbeeld in een test.
De importer vraagt de API nooit iets.

#### De gegevens van het jubileumboek weer verwijderen

`pnpm --filter @fansite/importer remove:centenary-book [seizoen]` (op de host `import.mjs --remove-centenary-book [seizoen]`) haalt het boek weer uit de database.
De code staat in [`src/remove-centenary-book.ts`](src/remove-centenary-book.ts).
Zonder seizoen gaat het om alle seizoenen met een wedstrijd uit het boek.

```sh
pnpm --filter @fansite/importer remove:centenary-book 1990/91
pnpm --filter @fansite/importer remove:centenary-book 1990/91 --yes
```

- **Eerst kijken.**
  Zonder `--yes` doet de opdracht alles in een transactie die ze terugdraait.
  Ze zegt dan wat ze zou doen, en schrijft niets.
  Met `--yes` voert ze het uit, in één transactie.
  In beide gevallen neemt ze de lock van de import.
- **Wanneer ze stopt.**
  Met `--yes` stopt ze als het bestand van een gekozen seizoen nog in `CENTENARY_BOOK_FOLDER` staat: de volgende import zou alles terugzetten.
  Ze stopt ook als een wedstrijd met de bron `jubileumboek` geen bewaarde rij heeft, of als een wedstrijd die blijft een ronde heeft die een andere terug moet krijgen.
  Ze schrijft dan niets.
- **Een wedstrijd die het boek veranderde**, gaat terug naar wat ze was (`match_book_originals`).
  Ze houdt haar `id`, en krijgt haar velden, bron, ronde, wedstrijdgegevens, doelpunten en invoer van de redactie terug.
- **Een wedstrijd die het boek toevoegde**, verdwijnt met alles wat eraan hangt.
  De opdracht noemt per wedstrijd wat er meegaat, ook verhalen en citaten.
- **De spelers en personen die het boek toevoegde**, verdwijnen, per seizoen of allemaal.
  Een rij of persoon die iets anders gebruikt, blijft, en de opdracht zegt waarom.
  Dat is bijvoorbeeld een rij die een andere import of de redactie aanvulde, of een speler met een doelpunt buiten het boek.
  Een persoon van twee seizoenen blijft zolang een van die seizoenen hem heeft.
  Blijft een nieuwe speler staan, haal hem dan uit `newPlayers` voordat je het seizoen opnieuw importeert.
- **Wat sinds de import elders is toegevoegd**, blijft: verhalen, citaten, de link naar het forum, geschreven verslagen, cijfers van fans en statistieken.
  Een cijfer bij een speler verhuist mee naar dezelfde speler.
  Stond die niet in de wedstrijd van voor het boek, dan gaat het cijfer weg, en de opdracht noemt het aantal.
- **Wat de redactie na de import invulde**, blijft, en de opdracht noemt elk deel met zijn waarden.
  Had de redactie voor de import al iets ingevuld, dan komt dat erbij.
  "Invoer weghalen" geeft nooit een waarde uit het boek.
- **Wedstrijdgegevens die de redactie na de import opsloeg**, gaan terug naar die van voor het boek, met hun doelpunten.
  Het grootste deel daarvan komt uit het boek.
  De opdracht noemt de wedstrijd.
- **Voorstellen die het boek opzij zette**, wachten weer op de redactie.
  Weet de opdracht niet zeker dat het boek dat deed, dan blijft het voorstel liggen en noemt ze het.
- **De staf uit de lijst** (`import:staff-list`) gaat ook weg, per seizoen of allemaal.
  Wat de redactie aan de staf deed, blijft.
- **Wat verder weggaat:**
  de bewaarde rijen, de zoekopdrachten naar tegenstanders sinds de import, en een club of scheidsrechter van deze wedstrijden waar niets meer naar verwijst.
  De score van de selectie telt ze opnieuw.
- **Een club of scheidsrechter van voor het boek** zonder andere wedstrijd gaat ook weg.
  Dat geldt niet voor een club met een artikel op Wikipedia, of met een naamperiode, een thuisstadion of een selectie.

Daarna vult de gewone import de rest: eerst `import:old-site`, dan `import:season` voor elk seizoen dat je verwijderde.
De tests vergelijken de hele database daarna met een database die het boek nooit had ([`src/test-database-rows.ts`](src/test-database-rows.ts)).
De stappen op de host, en wat je met de hand nakijkt, staan in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md), onder _De gegevens van het jubileumboek weer verwijderen_.

### De map en de bestanden

De variabele `THESTATSAPI_FOLDER` noemt de map met de bestanden: een absoluut pad, buiten de repository en buiten `public_html`.
Zonder de variabele doet de opdracht niets en zegt ze dat in één regel.
De bestanden staan plat in die map, zonder submappen.
In de map staan:

- per seizoen `matches-<seizoen>.json`, met het seizoen als `2020-21`: de wedstrijden met hun id's.
  Voor 2025/26 staat daar `matches-2025-26.json` (Eredivisie en play-offs) en `cup-matches-2025-26.json` (KNVB Beker);
- per wedstrijd `<id>-timeline.json`, `<id>-player-stats.json` en `<id>-lineups.json`.
  Ook `<id>-stats.json` en `<id>-detail.json` kunnen er staan, en een lijst van een seizoen dat de site nog niet kent, zoals 2026/27: de opdracht leest ze niet (de opdracht van de statistieken leest `-stats`, zie _De statistieken per wedstrijd van TheStatsAPI_), en een wedstrijd die al wedstrijdgegevens heeft, blijft zoals hij is.

De opdracht leest de lijst van elk seizoen dat in de map staat, en alleen de velden die ze gebruikt ([`src/thestatsapi-files.ts`](src/thestatsapi-files.ts)).
Past een bestand niet bij het schema, of staat er geen enkele lijst in de map, dan noemt de fout het bestand en schrijft de opdracht niets.

### Wat de opdracht doet

- Ze koppelt een wedstrijd uit de lijsten aan een rij in `matches` op seizoen, datum, tegenstander en thuis of uit, met dezelfde uitslag.
  Had de wedstrijd een verlenging, dan vergelijkt ze de stand na de verlenging (zonder penalty's), want die bewaren wij.
  De namen van de tegenstanders in de lijsten wijken soms af van de onze; die staan in `opponentAliases`.
  Van een gestaakte wedstrijd kent `matches` de dag waarop ze begon; die staat in `statsApiStoppedMatches`.
  Een wedstrijd zonder rij, met een andere uitslag of zonder alle drie de bestanden slaat ze over, en ook een wedstrijd waarvan de bestanden geen basiself hebben: dat is bij drie bekerwedstrijden zo (TOP Oss, Amsterdamsche FC en HSV Hoek), en de redactie vult die in.
- Gegevens van iemand anders laat ze staan.
  Haar eigen wedstrijdgegevens (bron `TheStatsAPI`, niet opgeslagen door een redacteur) vervangt ze als de bestanden iets anders geven.
- Een speler van ons zoekt ze op naam in de selectie van het seizoen van de wedstrijd, dan op de naam van de persoon die bij een speler van dat seizoen hoort (Rami Al Hajj bij Rami Hajal), en dan in de lijst met schrijfwijzen, `statsApiPlayerAliases`.
  Staat een speler van vóór 2025/26 nergens, dan maakt ze hem aan: een rij in `players` voor dat seizoen, met de naam en de positie uit de bestanden, zonder rugnummer en met de bron `wedstrijdgegevens`.
  Bestaat er precies één persoon met zijn naam, dan wijst de rij daarheen en krijgt de speler de naam van die persoon ("Mitchell Van Bergen" in de bestanden wordt "Mitchell van Bergen"); anders blijft de persoon leeg en houdt hij de naam uit de bestanden.
  Elke aangemaakte speler staat met naam en seizoen in de uitvoer, zodat de redactie ze kan nalopen.
  Voor 2025/26 stopt ze nog steeds op een naam die niet past, zonder iets te schrijven, en noemt ze de naam en de wedstrijd.
- De volgorde van de spelers in de bestanden zegt niet wie waar stond.
  Vanaf 2025/26 zet de opdracht onze elf basisspelers daarom in een waarschijnlijke volgorde, als begin voor de redactie (zie _De volgorde van onze basisspelers_).
  Voor de seizoenen daarvoor heeft de redactie geen wedstrijdgegevens opgeslagen, en blijft de volgorde van het bestand.
  De wedstrijdpagina toont zo een opstelling toch als lijst, en "Basisspelers per positie" slaat haar over, tot een redacteur de gegevens opslaat.
  De tegenstander en de bank houden de volgorde van het bestand.
- Het rugnummer komt uit onze selectie; de tegenstander heeft er geen, en niemand is aanvoerder.
- Een wissel heeft de speler erin uit de tijdlijn en de speler eruit uit de cijfers per speler.
  Een gemiste of gestopte strafschop komt in `match_incidents`.
- Een doelpunt van de wedstrijd koppelt ze op team, maker en minuut.
  De minuut mag tot en met drie minuten verschillen, en de doelpunten in dezelfde minuut gaan voor.
  De minuut van Wikipedia blijft staan, ook als de bestanden een andere geven; zo blijven de doelpunten van Wikipedia zoals ze zijn.
  Een naam met een tussennaam die de ander weglaat, of met þ en ð, past ook (de naamsleutel is dezelfde als die van de spelers van de tegenstander, `nameKey` in `@fansite/shared/player-name`).
  Past een doelpunt van de tegenstander dan nog niet, dan zoekt een derde ronde (#2355) in de bestanden het ene doelpunt van het team in dezelfde minuut (met blessuretijd) dat nog niet gekoppeld is en waarvan de maker dezelfde voornaam heeft als de persoon van het doelpunt, voor een speler wiens achternaam de bestanden anders schrijven.
  Ze geldt niet voor een eigen doelpunt, een doelpunt van ons of een doelpunt zonder persoon, en zegt het in het logboek met de wedstrijd.
  Een doelpunt dat niet past, blijft zoals het is, en de gegevens blijven `bezig`.
  Een assist koppelt ze alleen als het team één doelpunt maakte en precies één speler van dat team één assist heeft.
- De gegevens zijn `klaar` als de regels geen fout vinden, de opdracht niets wegliet en elk doelpunt een speler heeft, anders `bezig`, met de reden in de uitvoer.

De opdracht neemt de lock van de import en draait in één transactie.
Met `--dry-run` draait ze die transactie terug.
Een gespeelde wedstrijd van ons in een seizoen met een lijst in de map die de lijst niet heeft, krijgt na de lus één regel, op datum: `no match in the files: 2025-08-30 Testdorp FC` (#2357).
Ook met `--dry-run`.
Een wedstrijd die nog niet is gespeeld telt niet mee, een wedstrijd met wedstrijdgegevens van de redactie wel, en een wedstrijd die de lijst met een andere uitslag heeft, staat al als `skipped` en krijgt deze regel niet.
De opdracht doet niets met zulke wedstrijden: de regel meldt alleen.
De laatste regel telt ze: `Match records: 3 linked, 2 written, 0 unchanged, 1 skipped, 2 klaar, 0 bezig, 9 not in the files.`

### De volgorde van onze basisspelers

De volgorde van de basis staat in de wedstrijdgegevens voor de plaats op het veld: de keeper, dan elke linie van achter naar voren en elke linie van links naar rechts.
De opdracht kiest die volgorde voor onze elf basisspelers uit de wedstrijdgegevens die de redactie opsloeg, in [`src/thestatsapi-order.ts`](src/thestatsapi-order.ts):

- **Waarvan ze leert:** de wedstrijdgegevens van hetzelfde seizoen met een `saved_by`, en alleen van onze basisspelers.
  Van elke speler telt de plaats in de formatie van die wedstrijd: de linie en de plek in die linie.
  Een wedstrijd in een andere formatie telt mee, naar hoe dicht zijn plaats bij de plaats van de wedstrijd ligt.
- **Eén verdeling voor alle elf:** de opdracht neemt de verdeling over de plaatsen waarin de spelers samen het dichtst staan bij waar de gegevens ze zetten.
  Elke plaats krijgt zo precies één speler, ook als twee spelers meestal op dezelfde plek stonden.
  Bij een gelijke stand beslist de volgorde van het bestand.
- **De linie van de bestanden:** telt voor elke speler een beetje mee (keeper, verdediger, middenvelder of aanvaller), met minder gewicht dan een plaats die de redactie zag.
  Een speler zonder wedstrijdgegevens gaat zo naar zijn linie, en bij een speler wiens plaatsen verschillen, beslist ze tussen zijn plaatsen.
  Een speler met een vaste plaats telt de linie niet.
  De keeper krijgt de plaats van de keeper.
- **Vaste plaatsen:** `statsApiFixedPlaces` geeft een speler een vaste plaats voor het seizoen.
  Die telt voor alles, ook voor wat de gegevens zeggen.
  De lijst begint met de spits die in 2025/26 in elke wedstrijd in de punt stond.
- **Het logboek:** per wedstrijd één regel met de spelers die een plaats kregen zonder wedstrijdgegevens van de redactie.

Het is een schatting: bij de proef zette de methode vier van de vijf spelers precies goed, en een speler die een linie zakte kan ze niet kennen.
Daarom zegt het formulier in het beheer bij zulke gegevens dat de redacteur de plaatsen moet nakijken, tot hij ze opslaat.
De opdracht vervangt haar eigen wedstrijdgegevens bij een volgende run, dus draai haar opnieuw als de redactie meer gegevens heeft ingevuld.

## De statistieken per wedstrijd van TheStatsAPI

`pnpm --filter @fansite/importer import:match-statistics` (op de host `import.mjs --match-statistics`) schrijft per wedstrijd één rij in `match_statistics`, uit de bestanden `<id>-stats.json` van TheStatsAPI.
De opdracht draait los van die van de wedstrijdgegevens: ze heeft die niet nodig, en ze raakt ze niet (#2344).
Op de wedstrijdpagina staan ze pas met #2345.
De beslissingen staan in [`docs/beslissingen/importer/`](../../docs/beslissingen/importer/).

**De licentie:** de statistieken met de bron TheStatsAPI vallen niet onder CC BY-SA 4.0, zoals de wedstrijdgegevens met die bron.

- De opdracht leest dezelfde map als die van de wedstrijdgegevens (`THESTATSAPI_FOLDER`, buiten `public_html`) en vraagt de API nooit iets.
  Is de variabele leeg, dan doet ze niets en zegt ze dat.
- Ze koppelt een wedstrijd uit de lijsten aan een rij in `matches` zoals de opdracht van de wedstrijdgegevens (`findRow`): op seizoen, datum, tegenstander en thuis of uit, met dezelfde uitslag.
- Ze leest van elk getal alleen `all`, de hele wedstrijd: balbezit, schoten, schoten op doel, grote kansen, xG, hoekschoppen, overtredingen en buitenspel.
  De getallen per helft en die van de spelers leest ze niet.
- De bestanden zeggen `home` en `away`.
  De opdracht zet ze om naar voor en tegen vanuit sc Heerenveen, met de kant van sc Heerenveen in onze rij.
- Een getal dat ontbreekt of `null` is, wordt leeg in de rij, en nooit 0.
  Een echte 0 blijft 0.
  Een bestand zonder één getal geeft geen rij.
- Ze slaat een wedstrijd over, met een regel `skipped` in het logboek, als er geen rij in `matches` is, de uitslag verschilt, het bestand ontbreekt, een getal ongeldig is (geen heel getal behalve xG, onder 0, of balbezit boven 100), of de rij een andere bron heeft.
- Ze schrijft de rij met de bron `TheStatsAPI`.
  Een tweede draai verandert niets, en een rij met de bron `TheStatsAPI` krijgt de nieuwe getallen.
  Een rij van de oude Fansite blijft staan, en de import van de oude Fansite laat een rij van TheStatsAPI ook staan.
- Past een `-stats`-bestand niet bij het schema (het is geen JSON, of een getal staat waar een object hoort), dan noemt de fout het bestand en schrijft de opdracht niets, zoals bij de wedstrijdgegevens.
  Een getal dat zelf niet klopt, laat alleen die wedstrijd over.
- Ze meldt ook de wedstrijden van ons die de bestanden missen, op dezelfde manier als de opdracht van de wedstrijdgegevens (`describeMissingMatches`): na de lus één regel `no match in the files: <datum> <tegenstander>` voor elke gespeelde wedstrijd in een seizoen met een lijst in de map die de lijst niet heeft, ook met `--dry-run` (#2357).
- De laatste regel van het logboek telt de gelezen bestanden en de geschreven, ongewijzigde en overgeslagen wedstrijden, de laatste met hun redenen, en sluit af met het aantal wedstrijden dat de bestanden missen: `Match statistics: 2 files read, 2 written, 0 unchanged, 0 skipped, 9 not in the files.`
  Met `--dry-run` staat er hetzelfde, zonder dat ze iets schrijft.
  Ze draait in één transactie met het slot van de import.

## De assists van TheStatsAPI

`pnpm --filter @fansite/importer import:match-assists` (op de host `import.mjs --match-assists`) bewaart per wedstrijd hoeveel assists elke speler van ons gaf, uit de bestanden `<id>-player-stats.json` (#2840).
De bestanden zeggen niet bij welk doelpunt, dus de wedstrijdgegevens blijven zoals ze zijn, ook die een redacteur opsloeg.
De aantallen staan in `match_source_assists`, per wedstrijd en speler, en blijven staan als iemand de gegevens opslaat.
Hoeveel ervan meetellen naast de assists bij de doelpunten, rekent de site uit bij het lezen ([`source-assists.ts`](../../packages/db/src/source-assists.ts)).

- De opdracht leest dezelfde map als die van de wedstrijdgegevens (`THESTATSAPI_FOLDER`, buiten `public_html`) en vraagt de API nooit iets.
  Is de variabele leeg, dan doet ze niets en zegt ze dat.
- Ze schrijft voor elke wedstrijd uit de lijsten die een rij met dezelfde uitslag en wedstrijdgegevens heeft.
- Een speler zoekt ze zoals de opdracht van de wedstrijdgegevens dat doet.
  Een naam die niet in de selectie staat, meldt ze in een regel, en die assists laat ze weg.
- De laatste regel telt de geschreven, ongewijzigde en weggehaalde aantallen.
  Met `--dry-run` schrijft ze niets.
  Een tweede keer draaien verandert niets.

## Ongebruikte accounts van fans

De import ruimt ook de accounts van fans op (`cleanUpSupporters`, onder dezelfde lock), één keer per dag: de eerste run van de dag doet de accounts, en een mail die mislukt, wordt de volgende dag opnieuw geprobeerd.
Een account dat 24 maanden niet is bezocht, krijgt één mail en wordt 30 dagen later gesloten met `closeAccount`, tenzij de fan inlogt.
De stap mailt hoogstens 20 accounts per dag.
Mislukt de stap drie dagen achter elkaar, dan krijgt de eigenaar een mail (zie _Een opruimstap die blijft mislukken_).
Elke run haalt ook de verlopen onbevestigde aanmeldingen weg.
Het logboek noemt alleen aantallen: `Supporter accounts: 1 mailed about being unused, 0 closed, 0 mails failed; 1 unconfirmed sign-ups removed`.
De mail gebruikt dezelfde `SMTP_*` en `MAIL_FROM` als de alerts; `SITE_ENV` bepaalt het adres in de mail.

## De import op acceptatie

- `pnpm --filter site assemble <nieuwe map>` bundelt de importer met `esbuild` tot één bestand, `apps/importer/import.mjs` in de map voor de host ([`src/bundle.ts`](src/bundle.ts)).
  Het bestand bevat alles wat de importer gebruikt, dus het heeft geen `node_modules` nodig.
  Draai eerst `pnpm --filter site build`.
- De workflow Acceptance draait het bestand één keer op een database zonder feeds, en kopieert het samen met de site naar de host.
- Cron start het daar elke 15 minuten, op minuut 7, 22, 37 en 52, met `DATABASE_URL` uit een eigen bestand in de thuismap.
  De uitvoer komt achteraan in `~/fansite-import.log`.
- Met `--status` toont hetzelfde bestand het overzicht van de gezondheid, en de aantallen van de personen en de formaties.
  De workflow _Import old site_ met de keuze `status` draait het op de host en zet de uitvoer in de samenvatting van de run.
- Met `--season <seizoen>` leest hetzelfde bestand een afgelopen seizoen, eenmalig, en met `--from-season <seizoen>` alle afgelopen seizoenen vanaf dat seizoen (zie _Een afgelopen seizoen_).
- Met `--old-site` leest het de wedstrijdgegevens van de oude fansite uit de bestanden naast `import.mjs` (zie _De opdracht die de bestanden importeert_), en met `--old-site --dry-run` laat het zien wat het zou doen, en met `--old-site --report` schrijft het het controleverslag.
- Met `--match-records` schrijft het de wedstrijdgegevens uit de bestanden van TheStatsAPI (zie _De wedstrijdgegevens van TheStatsAPI_), en met `--match-statistics` de statistieken per wedstrijd (zie _De statistieken per wedstrijd van TheStatsAPI_).
- Met `--squad <seizoen>` leest het de selectie van een afgelopen seizoen, en met `--from-squad <seizoen>` die van alle afgelopen seizoenen vanaf dat seizoen (zie _De selectie van afgelopen seizoenen_).

Wat de eigenaar daarvoor eenmalig instelt, hoe je controleert dat de import werkt en wat je doet als hij niet werkt, staat in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md).

## Tests

```sh
pnpm --filter importer test
```

De tests starten een eigen webserver op deze computer en doen geen verzoeken naar echte sites.
De fetcher weigert zo'n server, want hij staat niet op het openbare internet.
Een test maakt zijn fetcher daarom met `fetcherFor` uit [`src/test-server.ts`](src/test-server.ts), die de optie `testOrigins` zet voor de servers van die test.
De opdracht `pnpm run import` zet die optie nooit; `src/import.test.ts` laat zien dat hij een feed op deze computer weigert.
Met de optie `resolve` geeft een test een nagebootste DNS, zodat hij ook een naam kan laten wijzen naar een adres op een eigen netwerk.
De parser voor `robots.txt` staat in `src/robots.ts`, met de voorbeelden uit RFC 9309 in `src/robots.test.ts`.

De tests van de adapter gebruiken opnames van de feeds van de Leeuwarder Courant ([`src/fixtures/lc-sc-heerenveen.xml`](src/fixtures/lc-sc-heerenveen.xml)) en van Voetbal International ([`src/fixtures/vi-sc-heerenveen.xml`](src/fixtures/vi-sc-heerenveen.xml)).
Ze zijn ingekort tot wat we mogen bewaren: de kop, de link, de `guid`, de tijd en het teken voor de betaalmuur (`premium` of de categorie `PRO`).
Een beschrijving, afbeelding of auteur staat er niet in, en hoort er ook niet in.
`src/read-feed.test.ts` leest feeds zonder database, en `src/read-forum.test.ts` doet hetzelfde met verzonnen antwoorden van de API van het forum (`src/test-forum.ts`): in de vorm van het echte antwoord, met verzonnen titels en schermnamen, ook een discussie in een tag die we weglaten en een zonder laatste reageerder.
`src/import-feeds.test.ts`, `src/import-forum.test.ts`, `src/import-youtube.test.ts`, `src/import-old-site.test.ts`, `src/old-site-clubs.test.ts`, `src/old-site-matches.test.ts`, `src/old-site-goals.test.ts`, `src/old-site-lineups.test.ts`, `src/import-season.test.ts`, `src/import.test.ts`, `src/run-log.test.ts`, `src/status.test.ts`, `src/robots-store.test.ts` en `src/bundle.test.ts` draaien op een echte MariaDB, zoals de tests van `packages/db`: start hem met `docker compose up -d --wait`.
De tests van het logboek, de gezondheid en het wachten geven de import een nagebootste klok (de optie `clock`), zodat een test een dag of een maand overslaat zonder te wachten.
`src/bundle.test.ts` bundelt de importer in een lege map en draait hem daar, zonder `node_modules`.

De tests van de wedstrijden lezen verkleinde stukken van de pagina's van Wikipedia: [`src/fixtures/wikipedia-programme.wiki`](src/fixtures/wikipedia-programme.wiki), [`wikipedia-standings.wiki`](src/fixtures/wikipedia-standings.wiki) en [`wikipedia-cup.wiki`](src/fixtures/wikipedia-cup.wiki).
De tests van de opdracht voor een afgelopen seizoen lezen stukken van de echte pagina's van 2025/26, op 29 oktober 2026 gelezen: [`wikipedia-season-programme.wiki`](src/fixtures/wikipedia-season-programme.wiki), [`wikipedia-season-standings.wiki`](src/fixtures/wikipedia-season-standings.wiki) en [`wikipedia-season-cup.wiki`](src/fixtures/wikipedia-season-cup.wiki).
Het programma heeft alle wedstrijden van sc Heerenveen, de twee blokken van NAC Breda – sc Heerenveen, de gestaakte wedstrijden van andere clubs met het blok dat ze afmaakt, en de laatste wedstrijd van het seizoen.
Ze zijn gelezen op 25 oktober 2026, en bovenaan staat de herkomst en de licentie (CC BY-SA 4.0).
Er staan alle wedstrijden van sc Heerenveen in en een paar van andere clubs.
De doelpuntenmakers van sc Heerenveen staan erin zoals de pagina ze heeft; die van andere clubs, de verslagen en de scheidsrechters en toeschouwers van andere clubs zijn leeggemaakt.
De overige uitslagen van andere clubs zijn verzonnen, op één regel per wedstrijd, zodat elke club evenveel uitslagen heeft als de stand zegt: tien in `wikipedia-programme.wiki` (ronde 1 tot en met 10) en 34 in `wikipedia-season-programme.wiki`.
[`wikipedia-programme-penalty-misses.wiki`](src/fixtures/wikipedia-programme-penalty-misses.wiki) is hetzelfde programma met twee verzonnen gemiste strafschoppen in ronde 1 (de twee regels met `{{Penmis|…}}` zijn toegevoegd), voor de test van de gemiste strafschoppen (#408).
Alleen de clubs, de dagen en de rondes volgen de pagina; de paren en de scores niet.
[`wikipedia-stopped-2011-12.wiki`](src/fixtures/wikipedia-stopped-2011-12.wiki) is een uitsnede van de pagina van 2011/12 (op 3 november 2026 gelezen) met de twee blokken van Excelsior – AZ en hun koppen.
[`wikipedia-playoffs-2026.wiki`](src/fixtures/wikipedia-playoffs-2026.wiki) en `wikipedia-playoffs-2025.wiki` zijn het begin van de echte pagina's van de play-offs, gelezen op 1 november 2026, met de halve finale van sc Heerenveen tegen FC Utrecht en tegen AZ.
`wikipedia-playoffs-2024.wiki` is een jaar zonder sc Heerenveen, en `wikipedia-playoffs-2022.wiki` een jaar met een halve finale over twee wedstrijden.
`wikipedia-playoffs-2013.wiki`, `wikipedia-playoffs-2015.wiki`, `wikipedia-playoffs-2016.wiki` en `wikipedia-playoffs-2018.wiki` zijn de Europa League-play-offs, gelezen op 3 november 2026 en ingekort tot de kop van de Europa League: 2013 met een paar van sc Heerenveen, 2015 met twee rondes en verlenging als `(nv)`, 2016 zonder sc Heerenveen en 2018 met een regel tekst onder de kop van de tweede ronde.
[`wikipedia-playoffs-after-ninety.wiki`](src/fixtures/wikipedia-playoffs-after-ninety.wiki) heeft twee verzonnen wedstrijden met verlenging in de lay-out van de echte pagina, met `half time score` zoals de bekerpagina het schrijft, omdat de echte play-offpagina's dat veld nog niet hebben.
[`wikipedia-cup-goals.wiki`](src/fixtures/wikipedia-cup-goals.wiki) heeft de vier bekerwedstrijden van sc Heerenveen uit het seizoen 2025/26, gelezen op 26 oktober 2026, met een eigen doelpunt, twee doelpunten van één speler in één sjabloon, blessuretijd en een gemiste penalty.
`src/read-wikipedia.test.ts` leest ze zonder database en `src/check-wikipedia.test.ts` toetst de controles.
`src/import-matches.test.ts` draait op een echte MariaDB met een eigen webserver die de pagina's geeft, en laat zien dat een falende controle de database ongemoeid laat.
`src/classify-change.test.ts` toetst het oordeel over een wijziging zonder database, met de randen (precies 24 uur, precies drie dagen, de zevende wedstrijd), en `src/import-matches.test.ts` en `src/import-season.test.ts` laten zien dat een verdachte wijziging wacht, na zeven dagen wordt overgenomen of vervalt, dat een mens haar beslist en dat een fout in de beoordeling de database ongemoeid laat.
Een test die `runImport` draait en niets met de wedstrijden te maken heeft, geeft de optie `wikipediaOrigin: null`.
De tests van het commando zelf (`src/import.test.ts` en `src/bundle.test.ts`) zetten een gezondheidsrij voor de wedstrijden en voor de selectie met een `retry_at` ver weg, zodat het commando de echte Wikipedia niet vraagt.

De tests van de selectie lezen [`src/fixtures/wikipedia-squad.wiki`](src/fixtures/wikipedia-squad.wiki): de tabel "Spelers" van de pagina van het seizoen 2026/27, gelezen op 26 oktober 2026, met bovenaan de herkomst en de licentie (CC BY-SA 4.0).
De tabel staat er zoals de pagina haar heeft, in beide schrijfwijzen, met 25 spelers, onder wie een speler met een streepje in plaats van een rugnummer, en met de cijfers van de Eredivisie, de KNVB Beker en het totaal.
`src/read-squad.test.ts` leest hem zonder database en toetst de zoekterm op voorbeelden met voorvoegsels, een streepje en een naam van één woord, en de cijfers: een streepje, een lege cel, een waarde die we niet kennen en kopjes in een andere volgorde.
[`src/fixtures/wikipedia-squad-2022-23.wiki`](src/fixtures/wikipedia-squad-2022-23.wiki) is een verkleinde kopie van de pagina van 2022/23, gelezen op 5 november 2026, met negen spelers: de kop "Keepers", cellen met een attribuut zonder aanhalingstekens, en andere namen en kolommen voor de competities.
`src/check-wikipedia.test.ts` toetst de controles, en `src/import-squad.test.ts` draait op een echte MariaDB met een eigen webserver en laat zien dat een falende controle de database ongemoeid laat, dat een speler zijn `id` houdt, dat een vertrokken speler blijft staan en dat een terugkerende speler weer in de selectie komt.
Dezelfde test laat zien dat de cijfers van een nieuwe speler, een speler zonder cijfers, een vertrokken speler, een streepje en twee runs achter elkaar goed gaan, en dat de controle van de doelpunten wel waarschuwt bij een verschil en niet bij gelijke aantallen.
`src/link-players.test.ts` toetst de regels van de koppeling zonder database, ook voor twee spelers met dezelfde achternaam en voor de persoon, en `src/import-matches.test.ts` laat zien dat de doelpunten van een wedstrijd hun speler en hun persoon krijgen.
`src/person-pages.test.ts` toetst het opvragen van de titels (een doorverwijzing, een titel zonder artikel, een mislukt verzoek, `robots.txt` en de lijst met titels die één persoon zijn) en de waarschuwing voor personen die op elkaar lijken.
