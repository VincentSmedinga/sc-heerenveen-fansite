# Productie

Productie staat op <https://sc.heerenveen.org>, op dezelfde gedeelde hosting van mijn.host als [acceptatie](acceptatieomgeving.md) en het forum.
Ze draait al vóór de lancering, verborgen voor zoekmachines.
Tot de lancering blijft het adres doorverwijzen naar het forum, en komt alleen de projecteigenaar erlangs (zie stap 6).
Een nieuwe versie komt er alleen met een release-tag `vX.Y.Z`.

Dit bestand zegt hoe dat werkt, wat de eigenaar eenmalig zelf instelt, hoe je controleert dat het werkt en hoe je teruggaat.
Een agent heeft geen toegang tot de host.

## Zo werkt het

De workflow [`production.yml`](../.github/workflows/production.yml) zet een release op productie.
Hij start op drie manieren:

- op een tag `v*`;
- met de hand, met _Actions → Production → Run workflow_, waarbij je bij _Use workflow from_ de tag kiest;
- vanuit [`release.yml`](../.github/workflows/release.yml), nadat die een release maakte.
  Een tag die een workflow maakt, start zelf geen workflow.

Elke run van Production wacht eerst op de goedkeuring van de projecteigenaar, ook de run die na het samenvoegen van de release-pull request start.
De release en de tag zijn er dan al.
Als eigenaar open je de run in _Actions → Production_, kies je _Review deployments_ en keur je de omgeving `productie` goed.
Zonder die goedkeuring wordt er niets gebouwd of gekopieerd.
Een run die 30 dagen wacht, faalt.
Je kunt hem daarna opnieuw starten vanaf de tag, met _Run workflow_.
Geen agent keurt zo'n run goed, ook niet met het account van de eigenaar.

Voordat hij iets bouwt of verbinding maakt, controleert hij de verwijzing (`scripts/deploy-guard.js`).
Hij weigert:

- een verwijzing die geen tag `vX.Y.Z` is;
- een tag die niet op `main` staat;
- een tag met een andere versie dan `package.json`.

Daarna doet hij wat acceptatie doet, met dezelfde stappen uit [`.github/actions/deploy`](../.github/actions/deploy/action.yml): bouwen, de map samenstellen, de rooktest, de importer één keer proberen, de geheimen controleren, kopiëren over SSH naar een aparte map, de storingspagina in de documentroot zetten, de mappen omwisselen en de app herstarten, de site controleren en controleren of de importer kan mailen.
De wissel neemt `tmp/`, `.htaccess` en `stderr.log` mee, en de vorige versie blijft staan in `app.previous`.
Zo werkt ook acceptatie, zie _De wissel_ in [`acceptatieomgeving.md`](acceptatieomgeving.md).
Wat er bij een haperende verbinding gebeurt, staat in _Opnieuw proberen bij een haperende verbinding_ in [`acceptatieomgeving.md`](acceptatieomgeving.md).

Hij gebruikt de GitHub-omgeving `productie` met eigen geheimen.
Ontbreekt een geheim, dan bouwt en controleert hij alleen, en meldt dat het kopiëren is overgeslagen.
Ontbreekt alleen `DOCUMENT_ROOT`, dan slaat hij de storingspagina over.
Vóór de eerste kopie stopt hij als een pad niet klopt:

- `DEPLOY_PATH` is een volledig pad onder `/domains/sc.heerenveen.org/`, niet in `public_html` of `private_html`, zonder slash aan het eind.
- `DOCUMENT_ROOT` is een volledig pad dat eindigt op `/domains/sc.heerenveen.org/public_html`.

Zo kunnen `rsync --delete` en de wissel acceptatie en het forum niet raken.
Er draait hoogstens één deploy van productie tegelijk, en een draaiende deploy wordt niet afgebroken.

Na de deploy controleert hij de site (`apps/site/scripts/check-production.js`):

- `/` en `/bronnen` antwoorden met 200, en `/bronnen` toont de echte bronnen en geen testbron.
- Is de variabele `LANCERING` van de omgeving `productie` niet `true`, dan heeft `/` de header `X-Robots-Tag: noindex, nofollow` en weigert `/robots.txt` alles.
- Is ze `true`, dan ontbreekt de header en weigert `/robots.txt` niet alles.

Faalt een controle, dan is de run rood.
Krijgt de runner de wachtpagina van de host tegen bots, dan controleert hij vanaf de host en waarschuwt hij, net als op acceptatie (zie _Een waarschuwing bij `/bronnen`_ in [`acceptatieomgeving.md`](acceptatieomgeving.md)).

Als laatste controleert hij op de host of de importer kan mailen, met `import.mjs --check-mail` en `~/fansite-productie.env`, het bestand van de cronjob.
Er gaat geen mail weg.
Faalt de controle, dan is de run rood en zegt een melding in de run wat er ontbreekt.
De nieuwe versie blijft staan.
Wat je dan doet, staat in _Een rode controle van de mail_ in [`acceptatieomgeving.md`](acceptatieomgeving.md), met `fansite-productie.env` in plaats van het bestand van acceptatie.

### `NOINDEX`

De app op productie leest de variabele `NOINDEX`.
Met `on` krijgt elk antwoord `X-Robots-Tag: noindex, nofollow` en weigert `/robots.txt` alles, zonder sitemap, ook met `SITE_ENV=production`.
Ontbreekt ze of is ze `off`, dan beslist `SITE_ENV` alleen.
Met een andere waarde start de site niet.
`NOINDEX` staat op de host, `LANCERING` in GitHub: bij de lancering verander je ze allebei.

## Wat de eigenaar eenmalig instelt

Doe de stappen in deze volgorde.
Stap 1 tot en met 6 kunnen ruim vóór het samenvoegen van de release-pull request van de eerste deploy.
Stap 7 doe je vlak daarvoor, en stap 8 is dat samenvoegen.
Vervang `<gebruiker>` door je gebruikersnaam op de host.

1. **Database** (DirectAdmin, _MySQL Management_).
   Maak een lege database voor productie met een eigen gebruiker, en bewaar de gegevens in je wachtwoordmanager.
   Een eigen gebruiker geeft productie haar eigen 20 verbindingen (zie _De verbindingen met de database_ in [`acceptatieomgeving.md`](acceptatieomgeving.md)).

2. **SSH-sleutel** (eigen computer en DirectAdmin).
   Maak een nieuwe sleutel die alleen voor productie dient, zonder wachtwoord:

   ```sh
   ssh-keygen -t ed25519 -N '' -C 'fansite productie deploy' -f ~/.ssh/fansite-productie
   ```

   Zet `fansite-productie.pub` in DirectAdmin bij de SSH-sleutels van het account.
   De hostsleutel haal je op met `ssh-keyscan -p 26 <host>`, zoals bij acceptatie.

3. **GitHub** (_Settings → Environments_).
   Maak de omgeving `productie` en beperk _Deployment branches and tags_ tot de tags `v*`.
   Ze moet met die beperking bestaan vóór de eerste run van _Production_ die iets kopieert.
   Maakte een eerdere run de omgeving al, controleer dan of de beperking erop staat.
   Zet ook _Required reviewers_ aan, met de projecteigenaar als reviewer, en laat _Prevent self-review_ uit.
   Zo kun je een release maken zonder dat productie volgt, en een run die je zelf startte ook zelf goedkeuren.
   Voeg deze geheimen toe aan de omgeving, en laat de variabele `LANCERING` weg:

   | Geheim            | Wat erin staat                                                                                  |
   | ----------------- | ----------------------------------------------------------------------------------------------- |
   | `SSH_PRIVATE_KEY` | De hele inhoud van `~/.ssh/fansite-productie`                                                   |
   | `SSH_KNOWN_HOSTS` | De uitvoer van `ssh-keyscan -p 26 <host>`                                                       |
   | `SSH_HOST`        | De hostnaam van de SSH-server                                                                   |
   | `SSH_USER`        | De gebruikersnaam voor SSH                                                                      |
   | `DEPLOY_PATH`     | `/home/<gebruiker>/domains/sc.heerenveen.org/app`, de map van de app, zonder slash aan het eind |
   | `DOCUMENT_ROOT`   | `/home/<gebruiker>/domains/sc.heerenveen.org/public_html`, zonder slash aan het eind            |

4. **Het bestand met instellingen** (SSH).
   Maak `~/fansite-productie.env`, alleen leesbaar voor je account:

   ```sh
   touch ~/fansite-productie.env
   chmod 600 ~/fansite-productie.env
   ```

   Vul het met een editor, niet met `echo`:

   ```sh
   DATABASE_URL=mysql://gebruiker:wachtwoord@localhost:3306/database
   SITE_ENV=production
   SMTP_HOST=
   SMTP_PORT=
   SMTP_USER=
   SMTP_PASSWORD=
   MAIL_FROM=
   ALERT_MAIL_TO=
   FANS_REMINDER_SECRET=
   BACKUP_FOLDER=/home/<gebruiker>/fansite-back-ups-productie
   BACKUP_KEEP_DAYS=14
   ```

   De vijf variabelen van de mail vul je zoals in stap 11 van _Eenmalig instellen_ in [`acceptatieomgeving.md`](acceptatieomgeving.md).
   `ALERT_MAIL_TO` is het adres waar de importer mailt als een import blijft falen, en de bewaking van de host als het account vol raakt: één adres, of een naam gevolgd door een adres in `< >`.
   Zonder dit adres is de deploy rood.
   `FANS_REMINDER_SECRET` is nieuw, minstens 32 willekeurige tekens, en niet dat van acceptatie.
   `YOUTUBE_API_KEY` neem je over uit `~/fansite-acceptatie.env` als de import de Sportcast moet lezen.

5. **Node.js-app** (DirectAdmin, _Setup Node.js App_).
   - Node.js-versie 24, modus Production, adres `sc.heerenveen.org`.
   - Map van de app: `domains/sc.heerenveen.org/app`, het pad van `DEPLOY_PATH`.
   - Startbestand: `apps/site/server.js`.
   - Variabelen: `SITE_ENV` met `production`, `NOINDEX` met `on`, `DATABASE_URL`, de vijf van de mail en hetzelfde `FANS_REMINDER_SECRET` als in stap 4.
   - Kies **niet** _Run NPM Install_.
     Staat er in de map van de app al een `node_modules` die een symbolische link is, verwijder die link dan.
   - Typ een waarde zonder aanhalingstekens.
     DirectAdmin neemt ze letterlijk over, en met een wachtwoord tussen aanhalingstekens verstuurt de app geen mail.
     (In `~/fansite-productie.env` gaf dit geen probleem.)
   - Van een afzender als `naam <adres>` toont DirectAdmin het deel tussen de punthaken niet.
     Typ bij een wijziging de hele waarde opnieuw: ontbreekt het adres, dan start de app niet en antwoordt ze met 503.
     Een los adres, zonder naam, mag ook.
   - Kies na een wijziging eerst _Save_ en dan _Restart_.
     Zonder _Save_ verandert er niets.
   - Laat de `DATABASE_`-variabelen voor het aantal verbindingen en de wachttijden weg: dan gelden de standaardwaarden.
   - `GOATCOUNTER_URL` en `GOATCOUNTER_TOKEN` komen pas bij de lancering (zie stap 12).

6. **Adres en certificaat** (DirectAdmin en SSH).
   De doorverwijzing van `sc.heerenveen.org` naar het forum blijft tot de lancering.
   Alleen jouw eigen adres komt erlangs.
   Zet daarvoor bovenaan in de `.htaccess` van `public_html` van `sc.heerenveen.org`, boven het blok van CloudLinux:

   ```apache
   RewriteEngine On
   RewriteCond %{REQUEST_URI} !^/\.well-known/
   RewriteCond %{REMOTE_ADDR} !^203\.0\.113\.7$
   RewriteCond %{REMOTE_ADDR} !^2001:db8:1234:5678: [NC]
   RewriteRule ^ https://forum.heerenveen.org/ [R=302,L]
   ```

   De twee adressen zijn voorbeelden: vul je eigen adressen in.
   - Van een IPv4-adres neem je het hele adres, met `\.` voor elke punt.
   - Van een IPv6-adres neem je het vaste eerste deel: de eerste vier groepen, zonder voorloopnullen.
     Staat er `::` in die vier groepen, stop dan na de `::`.
     De rest van het adres verandert vaak.
   - Heb je maar een van de twee, laat de regel van de andere dan weg.

   De 302 is tijdelijk, zodat geen browser de doorverwijzing onthoudt.
   `/.well-known/` blijft bereikbaar, voor het certificaat.
   Is de doorverwijzing een instelling in DirectAdmin, zet dan eerst deze regel neer en haal daarna die instelling weg.
   Staat ze al als regel in de `.htaccess`, vervang die dan door deze.

   Controleer de regel zo:
   - `curl -sI https://sc.heerenveen.org` toont thuis geen 302 naar het forum.
     Na stap 8 zie je daar de site.
   - Op mobiel internet, met wifi uit, kom je op het forum.

   Verandert je adres thuis, dan kom je zelf ook op het forum.
   Zet dan met SSH het nieuwe adres in de regel.
   Wijzig je de app in DirectAdmin, kijk dan of de regel er nog staat: DirectAdmin schrijft dan in dit bestand.

   Kijk of er een certificaat van Let's Encrypt is, zonder wildcard.
   Verwijder de plaatsvervangende pagina `index.html` in `public_html` van `sc.heerenveen.org`, als die er staat.
   Blijft de proef zonder HTTP/3 op acceptatie goed gaan, vraag de host dan om HTTP/3 ook voor `sc.heerenveen.org` uit te zetten: alleen de host kan dat, per domein.
   Het staat uit als de header `alt-svc` ontbreekt in de uitvoer van `curl -sI https://sc.heerenveen.org`.

7. **De gegevens** (SSH en phpMyAdmin), zie _De kopie van acceptatie_ hieronder.
   Zet op de kopie geen eerdere release: die kent niet elke migratie uit de kopie.
   Keur dus geen wachtende of oude run van _Production_ goed, en start er geen met _Run workflow_.
   Wijs een wachtende run af.

8. **De eerste deploy** (GitHub).
   Voeg de open release-pull request van release-please samen.
   Ze is gemaakt van `main`, met daarin alles wat acceptatie bij de kopie had.
   `release.yml` maakt de release en start `production.yml`.
   Keur alleen die run goed (zie _Zo werkt het_), en geen eerdere run.
   Kijk in _Actions → Production_ hoe de run verloopt.
   Tot de lancering is hij rood bij _Check the site on production_: de runner komt op het forum.
   Alle stappen daarvoor moeten groen zijn.
   De stap _Check that the importer can mail_ slaat hij dan over, dus draai die controle met de hand, met SSH:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/sc.heerenveen.org/app/apps/importer/import.mjs --check-mail
   ```

   Start de app niet, dan staat de reden in `stderr.log` in de map van de app.
   Deze eerste run maakt geen dump: er staat nog geen versie op de host, en de samenvatting zegt dat.
   Elke deploy daarna maakt vlak voor het kopiëren een dump van de database van productie (zie [`back-ups.md`](back-ups.md)).
   Mislukt die, dan kopieert hij niets en is de run rood.

9. **Cronjobs** (DirectAdmin, _Advanced Features → Cron Jobs_).
   De cronjobs van de import, van het wakker houden en van de bewaking gaan pas bij de lancering aan (zie _De lancering_).
   Tot dan start je ook geen import met de hand of met een workflow.
   De cronjob van de back-up mag eerder.
   Gebruik andere minuten dan die van acceptatie (import op 7, 22, 37 en 52; back-up om 03:17).
   - De import, minuut `12,27,42,57`:

     ```sh
     (date; /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=/home/<gebruiker>/fansite-productie.env /home/<gebruiker>/domains/sc.heerenveen.org/app/apps/importer/import.mjs) >> /home/<gebruiker>/fansite-import-productie.log 2>&1
     ```

   - De back-up, minuut `47`, uur `3`:

     ```sh
     (date; /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=/home/<gebruiker>/fansite-productie.env /home/<gebruiker>/domains/sc.heerenveen.org/app/packages/db/backup.mjs backup) >> /home/<gebruiker>/fansite-back-up-productie.log 2>&1
     ```

   - De app wakker houden, minuut `*/4`:

     ```sh
     curl -fsS -o /dev/null https://sc.heerenveen.org/robots.txt
     ```

     De host stopt de app na 300 seconden zonder verzoek.
     Dit adres leest alleen `SITE_ENV` en `NOINDEX` en vraagt niets aan de database.

   - De bewaking van de host, minuut `*/10` (zie _De bewaking_):

     ```sh
     (date; /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=/home/<gebruiker>/fansite-productie.env /home/<gebruiker>/domains/sc.heerenveen.org/app/apps/site/watch-host.mjs) >> /home/<gebruiker>/fansite-bewaking.log 2>&1
     ```

10. **De storingspagina en de proefmail** (SSH).
    Zet in de `.htaccess` van `public_html` van `sc.heerenveen.org`, onder het blok van CloudLinux:

    ```apache
    ErrorDocument 502 /storing.html
    ErrorDocument 503 /storing.html
    ErrorDocument 504 /storing.html
    ```

    Zie _De storingspagina_ in [`acceptatieomgeving.md`](acceptatieomgeving.md) voor de controle en voor wat er na een wijziging van de app in DirectAdmin gebeurt.
    Stuur daarna de proefmail:

    ```sh
    /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/sc.heerenveen.org/app/apps/site/send-test-mail.mjs <jouw adres>
    ```

    Stuur ook een proefmelding van de importer naar `ALERT_MAIL_TO`, en kijk of ze aankomt:

    ```sh
    /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/sc.heerenveen.org/app/apps/importer/import.mjs --test-mail
    ```

    Doe dat na elke wijziging van `~/fansite-productie.env` opnieuw: de deploy ziet die pas bij de volgende release.

    Controleer ook de mail van de app zelf: vraag op `/beheer` een inloglink aan en kijk of die aankomt.
    De twee proefmails lezen `~/fansite-productie.env` en slagen dus ook als de variabelen in DirectAdmin fout zijn.

11. **Acceptatie opruimen** (het beheer en SSH), pas bij de lancering.
    Tot dan werkt de redactie op acceptatie.
    Zet in het beheer van acceptatie, onder _Mijn account_, "Mail over afwijkingen van Wikipedia" en "Mail over twijfelgevallen" uit, anders komen ze dubbel.
    Haal de regel `FANS_REMINDER_SECRET` uit `~/fansite-acceptatie.env`, zodat een fan geen twee herinneringen krijgt.
    De redactie werkt vanaf nu op productie.

12. **Acceptatie stopt met tellen** (DirectAdmin en GoatCounter), vóór de lancering, nadat je de telling voor #2371 hebt nagekeken.
    GoatCounter telt vanaf de lancering alleen productie, op het adres dat acceptatie tot dan gebruikt.
    1. Schrijf het adres op dat bij de app van acceptatie in `GOATCOUNTER_URL` staat.
    2. Haal in DirectAdmin `GOATCOUNTER_URL` en `GOATCOUNTER_TOKEN` weg bij de app van acceptatie, en herstart die app.
    3. Wis in GoatCounter de paginaweergaven: open `<adres>/settings/purge` en zoek op `%`.
       Dat is niet terug te draaien.
    4. Kijk op het dashboard of de cijfers weg zijn.
    5. Verwijder in GoatCounter de sleutel van acceptatie.

## De kopie van acceptatie

Productie begint met een kopie van de database van acceptatie.
Je maakt die twee keer:

- vóór de eerste deploy, als proef;
- bij de lancering, nadat je de database van productie hebt geleegd.

Wat er tussen die twee op productie gebeurt, gaat verloren.
De redactie werkt tot de lancering op acceptatie.
In de kopie staan de wijzigingen van de redactie, de verborgen berichten, de artikelen, de accounts en de oudere koppen.
De accounts van fans gaan mee, wat in de spellen is ingevuld en de stukjes van Fan 'e tribune niet: Fans begint op productie leeg, en alle spellen beginnen in 2027.

**Wanneer:** de proef maak je vlak vóór het samenvoegen van de release-pull request van de eerste deploy, en zonder andere samenvoegingen ertussen.
Ze komt in de lege database van stap 1.
Bij de lancering zet je eerst een release met alles van `main` op productie, en voeg je tot de kopie niets samen.
Zo kent de code van productie beide keren elke migratie uit de kopie.

1. Maak een dump met het bestand van acceptatie, met `backup.mjs` uit de map van de app van acceptatie:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/packages/db/backup.mjs backup
   ```

   De uitvoer noemt het bestand van de dump.

2. Zet die dump terug in de lege database van productie, met het bestand van productie.
   Vervang `<bestand>` door de naam uit stap 1:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/acc.sc.heerenveen.org/app/packages/db/backup.mjs restore $HOME/fansite-back-ups/<bestand>
   ```

   Hij zegt hoeveel tabellen hij terugzette, en weigert een database die niet leeg is.
   De dump heeft geen sessies en inloglinks (zie [`back-ups.md`](back-ups.md)): iedereen logt op productie opnieuw in.

3. Haal de inzendingen uit de spellen en de stukjes van fans weg.
   Kies in phpMyAdmin de database van **productie** en niet die van acceptatie, en draai in het tabblad _SQL_ dit blok:

   ```sql
   START TRANSACTION;
   DELETE FROM predictions;
   DELETE FROM fantasy_picks;
   DELETE FROM fantasy_player_lines;
   DELETE FROM player_ratings;
   DELETE FROM coach_ratings;
   DELETE FROM quiz_entries;
   DELETE FROM supporter_reminders;
   DELETE FROM supporter_stories;
   DELETE FROM match_player_ratings WHERE source = 'fans';
   DELETE FROM match_coach_ratings WHERE source = 'fans';
   UPDATE quizzes SET participants = NULL, average_score_tenths = NULL WHERE source = 'redactie';
   COMMIT;
   ```

   Alles van de Fansite blijft staan: de quizzen, de aantallen voorspellingen en de cijfers met bron `oude-fansite`.
   Ook de accounts van fans, de geblokkeerde adressen en de accounts van de redactie blijven.
   De berichten die de redactie verborg, blijven verborgen.
   De laatste regel voor `COMMIT` zet bij de quizzen van de redactie de teller van deelnemers terug: die komt uit de inzendingen.

Draai het blok na beide kopieën: bij de proef, en **op de dag van de lancering nog een keer**.
**Daarna nooit meer**: na de lancering zijn dit de echte inzendingen en stukjes van fans.

## Controleren

Tot de lancering is de run van _Production_ rood bij _Check the site on production_.
Hij slaat de controle van de mail dan over: draai die met de hand (zie stap 8).
De controles hieronder van `sc.heerenveen.org` kunnen tot de lancering alleen vanaf je eigen adres.
Vanaf een ander adres kom je op het forum (zie stap 6).

- Na de lancering is de run van _Production_ groen, ook de stap _Check that the importer can mail_.
- `curl -sI https://sc.heerenveen.org` toont vóór de lancering `x-robots-tag: noindex, nofollow`.
- <https://sc.heerenveen.org/robots.txt> toont vóór de lancering `Disallow: /`, zonder sitemap.
- <https://sc.heerenveen.org/bronnen> toont de echte bronnen en geen Testkrant.
- Na de lancering toont `tail -n 20 ~/fansite-import-productie.log` na een kwartier een run met een regel per feed.
- `tail -n 4 ~/fansite-back-up-productie.log` toont na de eerste nacht een regel `Dumped …`.
- Je logt op `/beheer` in met je eigen account.

## De bewaking

Twee controles melden per mail aan de redactie dat er iets mis is, vóór een bezoeker dat doet.

- **Van buitenaf:** een gratis dienst voor beschikbaarheid, UptimeRobot, vraagt elke vijf minuten twee pagina's op.
- **Op de host:** een cronjob meldt dat het geheugen of de opslag van het account boven 80% komt.

De meldingen gaan naar het adres van de redactie: in UptimeRobot het adres dat je daar opgeeft, op de host `ALERT_MAIL_TO` in `~/fansite-productie.env`.
In een melding staan geen persoonsgegevens en geen geheimen.

### De controle van buitenaf instellen

Dit doe je zelf, want alleen de eigenaar maakt een account en accepteert de voorwaarden.
Het gratis abonnement is genoeg: het heeft controles op een woord, elke vijf minuten.

1. Maak een account op <https://uptimerobot.com> met het adres van de redactie.
   Lees de voorwaarden voordat je ze accepteert, en bewaar het wachtwoord in je wachtwoordmanager.
2. Maak een controle van het type _Keyword_ voor `https://sc.heerenveen.org/`.
   Vul als woord `Laatste nieuws` in, en laat melden als het woord ontbreekt (_not exists_).
   Kies een interval van vijf minuten en een melding per mail.
3. Maak op dezelfde manier een controle voor `https://sc.heerenveen.org/bronnen`, met het woord `Enkele gegevens van spelers`.
4. **De proef:** zolang de site naar het forum doorverwijst, ontbreken beide woorden.
   Binnen ongeveer tien minuten komt er van beide controles een melding.
   Komt er geen, kijk dan in UptimeRobot wat de controle zag.
5. Zet daarna beide controles op pauze (_Pause_), tot de lancering.

Kies of wijzig je een woord, zoek het dan in de HTML van de live site, niet in de broncode:

```sh
curl -s https://sc.heerenveen.org/bronnen | grep -F 'Enkele gegevens van spelers'
```

Het woord moet daar in één stuk staan.
Een kop met een anker splitst bijvoorbeeld zijn laatste woord over twee elementen.
Een test in `apps/site` faalt als een van de twee woorden niet meer in één stuk in de pagina staat.
Pas dan de test, de controle in UptimeRobot en dit bestand aan.

Een controle op alleen de statuscode is niet genoeg.
Onze foutpagina "Er ging iets mis" antwoordt met 200, en het woord ontbreekt dan wel.

`/` ziet een kapotte database na ongeveer tien minuten.
`/bronnen` bewaart de lijst met bronnen een uur, en kan dus tot een uur later melden.

De dienst haalt de twee openbare pagina's op, zoals een bezoeker zonder script.
Er komt niets van de dienst op de site, en GoatCounter telt deze verzoeken niet.

Elk verzoek van de dienst houdt de app ook wakker.
De cronjob van stap 9 blijft staan: vijf minuten is precies de tijd waarna de host de app stopt.

### De controle op de host

De cronjob van stap 9 draait `apps/site/watch-host.mjs`, om de tien minuten.
Elke run schrijft twee regels met het gebruik in `~/fansite-bewaking.log`.

- **Geheugen:** de som van wat de processen van het account gebruiken, tegen 3 GB.
  Dat is de grens die DirectAdmin toont onder _Resource Usage_.
  Gedeeld geheugen telt één keer mee.
- **Opslag:** de quota van de host, als die er een opgeeft.
  Anders de grootte van je thuismap tegen 10 GB, zonder de databases.
  De regel in het log zegt welke van de twee het is (`quota` of `du`).

Boven 80% komt er een mail, hoogstens één per dag voor het geheugen en één voor de opslag.
Lukt het meten niet, dan komt daar ook een mail over, hoogstens één per dag.
Wanneer de laatste mail ging, staat in `~/fansite-host-watch.json`.
Een korte piek tussen twee runs ziet de controle niet.

**De proef:** de deploy van acceptatie zet hetzelfde script op de host, in hetzelfde account.
Na het samenvoegen kun je dus al proberen of de melding aankomt, zonder release:

```sh
/opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-acceptatie.env $HOME/domains/acc.sc.heerenveen.org/app/apps/site/watch-host.mjs --test-mail
```

De mail noemt acceptatie en de cijfers van het hele account.
Vergelijk de cijfers met DirectAdmin, onder _Extra Features_, _Resource Usage_, en bij de opslag van het account.
Kloppen ze niet, meld dat dan in een issue.

### Wat je doet bij een melding

| Melding                                                | Wat je doet                                                                                                                                                                                                |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/` en `/bronnen` falen allebei                        | Open de site. Werkt hij niet, herstart dan de app in DirectAdmin en kijk in `stderr.log` in de map van de app. Kwam het na een release, zie _Teruggaan_. Is ook het forum weg, meld het dan bij mijn.host. |
| Alleen `/bronnen`, of de site toont "Er ging iets mis" | De app draait, maar leest de database niet. Kijk in `stderr.log`, en of de database in DirectAdmin en phpMyAdmin werkt.                                                                                    |
| De dienst meldt een fout, de site werkt                | De dienst kreeg misschien de wachtpagina van de host tegen bots. Gebeurt dat vaker, vraag mijn.host dan de adressen van de dienst toe te laten.                                                            |
| Geheugen boven 80%                                     | Kijk in DirectAdmin, onder _Resource Usage_, hoe hoog het is en of de grens is geraakt. Herstart de app. Blijft het hoog, kijk dan of het forum of een import het geheugen gebruikt.                       |
| Opslag boven 80%                                       | Kijk wat groot is met `du -sh ~/* ~/domains/*`. Ruim oude back-ups en logbestanden op, of zet `BACKUP_KEEP_DAYS` lager (zie [`back-ups.md`](back-ups.md)).                                                 |
| Niet te meten                                          | Draai het script met de hand, zoals bij de proef, en maak een issue met de regels uit de uitvoer.                                                                                                          |

### Pauzeren tijdens onderhoud

Zet vóór gepland onderhoud beide controles in UptimeRobot op pauze (_Pause_), en daarna weer aan.
De controle op de host hoeft niet uit: zij merkt alleen hoe vol het account is.
Ook een deploy kan heel even een melding geven, als de dienst net dan vraagt.

## Een import op productie

Na de kopie staan de gegevens van productie los van die van acceptatie.
Tot de lancering start je geen import.
Verandert de importer of de wedstrijdgegevens, dan lees je ze op productie opnieuw, na de release met die wijziging.
Dat doe je met dezelfde vijf workflows als op acceptatie: _Import season_, _Import seasons_, _Import squads_, _Import tables_ en _Import old site_.
Welke je na welke wijziging start, staat in [`acceptatieomgeving.md`](acceptatieomgeving.md), vanaf _Een afgelopen seizoen importeren_.
Een agent vraagt eerst.

1. Kijk welke release op productie staat: de tag van de laatste groene run in _Actions → Production_.
   Bij de lancering kan die run nog rood zijn: neem dan de tag van de laatste run die de mappen omwisselde.
2. Open in GitHub _Actions_, kies de workflow en dan _Run workflow_.
3. Kies bij _Use workflow from_ die tag, onder _Tags_, en niet de branch `main`.
   Vul bij `environment` `productie` in en vul de rest in zoals op acceptatie.
4. Keur de run goed met _Review deployments_.
   De taak die importeert, gebruikt de omgeving `productie` en wacht op dezelfde goedkeuring als een deploy.
   De eerste taak van de run draait al daarvoor.
   Ook zo'n run keurt geen agent goed.
5. Kijk in de samenvatting van de run welke dump hij maakte, en lees het logboek van de laatste stap.

Start een import opnieuw met _Run workflow_, niet met _Re-run_.
Met _Re-run failed jobs_ draait de eerste taak niet opnieuw als ze al geslaagd was.
Dan kijkt niemand of er een deploy wacht.

- De eerste taak van de run (_Check the environment and the ref_) weigert met een melding, voordat hij een geheim gebruikt:
  een branch, een tag die niet op `main` staat of een andere versie heeft dan `package.json`, en elke tag zolang een deploy van productie draait of wacht.
  Kies bij een branch de tag, en start de import na een deploy opnieuw.
  Een deploy die op goedkeuring wacht, telt ook mee: keur die eerst goed of wijs hem af.
- Een tag van vóór `v0.13.0` kent de keuze `environment` niet: een import op productie kan vanaf die versie.
- De import draait op de host met de versie die daar staat, met `~/fansite-productie.env` en de geheimen van de omgeving `productie`.
  De tag kiest alleen welke versie van de workflow draait.
- Hij maakt eerst een dump van de database van productie, en importeert niets als die mislukt.
- Een import en een deploy van productie draaien nooit tegelijk: beide staan in de `concurrency`-groep `production`.
- GitHub houdt per groep één wachtende run.
  Start je tijdens een lange import een release, dan wacht de deploy tot de import klaar is.
  Start je een tweede import terwijl een deploy wacht, dan weigert die, zodat de deploy zijn plek houdt.
  Een wachtende import kan wel plaatsmaken voor een nieuwere run: staat hij in _Actions_ als geannuleerd, start hem dan opnieuw.

### De gegevens van het jubileumboek weer verwijderen

Dat doe je met een opdracht op de host, niet met een workflow.
De stappen staan in [`acceptatieomgeving.md`](acceptatieomgeving.md), onder _De gegevens van het jubileumboek weer verwijderen_.
Daar staat ook welk bestand en welke map je op productie gebruikt.
De imports van stap 4 start je zoals hierboven, met `environment` op `productie`.

## Teruggaan

Is een nieuwe versie stuk, dan zijn er drie wegen.

- **De vorige map terugzetten, met SSH.**
  Dit is het snelst, en kan alleen als de nieuwe versie geen migratie had.
  De map van de vorige versie staat naast de app tot de volgende deploy.
  Draai op de host op één regel:

  ```sh
  cd $HOME/domains/sc.heerenveen.org && test -d app.previous && test ! -e app.new && mv app app.new && mv app.previous app && mkdir -p app/tmp && touch app/tmp/restart.txt
  ```

  Wat de regel doet en wat je doet als hij niets doet, staat in _Teruggaan naar de vorige versie_ in [`acceptatieomgeving.md`](acceptatieomgeving.md).
  Start je daarna dezelfde tag opnieuw, dan komt die versie er weer op.

- **Een oudere versie, met de hand.**
  Dit kan alleen als er sinds die tag geen migratie is bijgekomen.
  Kijk dat na met `git diff --name-only v<oud> v<nieuw> -- packages/db/drizzle`: is de uitvoer leeg, dan mag het.
  Start daarna _Actions → Production → Run workflow_ en kies bij _Use workflow from_ de oudere tag.
  Een tag van vóór `v0.13.0` heeft deze workflow niet.
- **Een dump terugzetten.**
  Is er wel een migratie bijgekomen, dan kent de oude code de database niet.
  Zet dan een dump van vóór de nieuwe versie terug, zoals _Terugzetten_ in [`back-ups.md`](back-ups.md) zegt, met `~/fansite-productie.env` en de map van de app van productie, en zet daarna de oudere versie neer.
  Alles wat na de dump is gebeurd, is verloren.
  Elke deploy maakt vlak voor het kopiëren een dump: de samenvatting van die run in _Actions → Production_ noemt het bestand.
  Kies die dump.
  Let op: een run na een mislukte of half afgebroken deploy maakt opnieuw een dump, van de database zoals die dan is.
  Kies dan de dump van de eerste run van die versie.

## De lancering

De lancering is #34.
Zet eerst een release met alles van `main` op productie, en voeg tot stap 3 niets samen.

1. Controleer Fans op productie, vóór de database leeg gaat: inloggen met een link uit de mail lukt en `/fans` toont de vier spellen.
   De kopie van stap 3 wist daarna wat die controle achterliet.
2. Leeg de database van productie.
   Stop eerst in DirectAdmin de app van productie, zodat hij de lege database niet zelf vult.
   Verwijder dan in phpMyAdmin alle tabellen van de database van **productie**, niet die van acceptatie.
3. Kopieer opnieuw en draai het blok SQL, zoals in _De kopie van acceptatie_.
   Start daarna de app.
4. Maak GoatCounter leeg en laat acceptatie stoppen met tellen (stap 12 van _Wat de eigenaar eenmalig instelt_).
   Doe dat vóór je de doorverwijzing weghaalt: anders telt wat bezoekers daarna doen samen met acceptatie, en wis je het mee.
5. Haal de regel van stap 6 uit de `.htaccess`, en kijk in DirectAdmin of er geen doorverwijzing meer staat.
   Een regel voor alleen het pad `/forum` in `.htaccess` mag blijven staan.
6. Zet de cronjobs van de import, van het wakker houden en van de bewaking aan (stap 9).
7. Ruim acceptatie op (stap 11).
8. Haal in DirectAdmin `NOINDEX` weg.
9. Maak in GoatCounter een nieuwe API-sleutel die alleen weergaven mag registreren.
   Zet in DirectAdmin bij de app van productie `GOATCOUNTER_URL` met het adres uit stap 12 en `GOATCOUNTER_TOKEN` met die sleutel, en herstart de app.
10. Zet in GitHub, in de omgeving `productie`, de variabele `LANCERING` op `true`.
11. Start _Production_ opnieuw, op de tag die live staat.
12. Zet de twee controles van buitenaf weer aan (zie _De bewaking_), en kijk of ze na vijf minuten goed staan.
