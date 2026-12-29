# Productie

Productie staat op <https://sc.heerenveen.org>, op dezelfde gedeelde hosting van mijn.host als [acceptatie](acceptatieomgeving.md) en het forum.
Ze draait al vóór de lancering, verborgen voor zoekmachines.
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
Stap 1 tot en met 4 kunnen al vóór het samenvoegen van de release-pull request.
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
   Doe dit vóór de eerste release: anders maakt de eerste run de omgeving zelf, zonder die beperking.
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
   `ALERT_MAIL_TO` is het adres waar de importer mailt als een import blijft falen: één adres, of een naam gevolgd door een adres in `< >`.
   Zonder dit adres is de deploy rood.
   `FANS_REMINDER_SECRET` is nieuw, minstens 32 willekeurige tekens, en niet dat van acceptatie.
   `YOUTUBE_API_KEY` neem je over uit `~/fansite-acceptatie.env` als de import de Sportcast moet lezen.

5. **Node.js-app** (DirectAdmin, _Setup Node.js App_), na het samenvoegen van #33.
   - Node.js-versie 24, modus Production, adres `sc.heerenveen.org`.
   - Map van de app: `domains/sc.heerenveen.org/app`, het pad van `DEPLOY_PATH`.
   - Startbestand: `apps/site/server.js`.
   - Variabelen: `SITE_ENV` met `production`, `NOINDEX` met `on`, `DATABASE_URL`, de vijf van de mail en hetzelfde `FANS_REMINDER_SECRET` als in stap 4.
   - Kies **niet** _Run NPM Install_.
     Staat er in de map van de app al een `node_modules` die een symbolische link is, verwijder die link dan.
   - Laat de `DATABASE_`-variabelen voor het aantal verbindingen en de wachttijden weg: dan gelden de standaardwaarden.
   - `GOATCOUNTER_URL` en `GOATCOUNTER_TOKEN` komen pas bij de lancering (zie stap 12).

6. **Adres en certificaat** (DirectAdmin).
   Haal de doorverwijzing van `sc.heerenveen.org` naar het forum weg.
   Kijk of er een certificaat van Let's Encrypt is, zonder wildcard.
   Verwijder de plaatsvervangende pagina `index.html` in `public_html` van `sc.heerenveen.org`, als die er staat.
   Blijft de proef zonder HTTP/3 op acceptatie goed gaan, vraag de host dan om HTTP/3 ook voor `sc.heerenveen.org` uit te zetten: alleen de host kan dat, per domein.
   Het staat uit als de header `alt-svc` ontbreekt in de uitvoer van `curl -sI https://sc.heerenveen.org`.

7. **De gegevens** (SSH en phpMyAdmin), zie _De kopie van acceptatie_ hieronder.

8. **De eerste deploy** (GitHub).
   Voeg de release-pull request samen die de wijziging van Fans (#2149) en #33 bevat.
   `release.yml` maakt de release en start `production.yml`.
   Keur de run goed (zie _Zo werkt het_).
   Kijk in _Actions → Production_ of de run groen is.
   Start de app niet, dan staat de reden in `stderr.log` in de map van de app.
   Deze eerste run maakt geen dump: er staat nog geen versie op de host, en de samenvatting zegt dat.
   Elke deploy daarna maakt vlak voor het kopiëren een dump van de database van productie (zie [`back-ups.md`](back-ups.md)).
   Mislukt die, dan kopieert hij niets en is de run rood.

9. **Cronjobs** (DirectAdmin, _Advanced Features → Cron Jobs_).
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

11. **Acceptatie opruimen** (het beheer en SSH).
    Zet in het beheer van acceptatie, onder _Mijn account_, "Mail over afwijkingen van Wikipedia" en "Mail over twijfelgevallen" uit, anders komen ze dubbel.
    Haal de regel `FANS_REMINDER_SECRET` uit `~/fansite-acceptatie.env`, zodat een fan geen twee herinneringen krijgt.
    De redactie werkt vanaf nu op productie.

12. **Acceptatie stopt met tellen** (DirectAdmin en GoatCounter), na de telling van 26 december en de belastingtest, en vóór de lancering.
    GoatCounter telt vanaf de lancering alleen productie, op het adres dat acceptatie tot dan gebruikt.
    1. Schrijf het adres op dat bij de app van acceptatie in `GOATCOUNTER_URL` staat.
    2. Haal in DirectAdmin `GOATCOUNTER_URL` en `GOATCOUNTER_TOKEN` weg bij de app van acceptatie, en herstart die app.
    3. Wis in GoatCounter de paginaweergaven: open `<adres>/settings/purge` en zoek op `%`.
       Dat is niet terug te draaien.
    4. Kijk op het dashboard of de cijfers weg zijn.
    5. Verwijder in GoatCounter de sleutel van acceptatie.

## De kopie van acceptatie

Productie begint met een eenmalige kopie van de database van acceptatie.
Daarin staan de wijzigingen van de redactie, de verborgen berichten, de artikelen, de accounts en de oudere koppen.
De accounts van fans gaan mee, wat in de spellen is ingevuld en de stukjes van Fan 'e tribune niet: Fans begint op productie leeg, en alle spellen beginnen in 2027.

**Wanneer:** vlak vóór het samenvoegen van de release-pull request, en zonder andere samenvoegingen ertussen.
Zo kent de code van productie elke migratie uit de kopie.
De kopie komt vóór de eerste deploy, in de lege database van stap 1.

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

Draai het blok **op de dag van de lancering nog een keer**, en **daarna nooit meer**.
Productie is vóór de lancering te bereiken, en wat daar dan is ingevuld, telt niet mee.
Na de lancering zijn dit de echte inzendingen en stukjes van fans.

## Controleren

- De run van _Production_ is groen, ook de stap _Check that the importer can mail_.
- `curl -sI https://sc.heerenveen.org` toont vóór de lancering `x-robots-tag: noindex, nofollow`.
- <https://sc.heerenveen.org/robots.txt> toont vóór de lancering `Disallow: /`, zonder sitemap.
- <https://sc.heerenveen.org/bronnen> toont de echte bronnen en geen Testkrant.
- `tail -n 20 ~/fansite-import-productie.log` toont na een kwartier een run met een regel per feed.
- `tail -n 4 ~/fansite-back-up-productie.log` toont na de eerste nacht een regel `Dumped …`.
- Je logt op `/beheer` in met je eigen account.

## Een import op productie

Na de kopie staan de gegevens van productie los van die van acceptatie.
Verandert de importer of de wedstrijdgegevens, dan lees je ze op productie opnieuw, na de release met die wijziging.
Dat doe je met dezelfde vijf workflows als op acceptatie: _Import season_, _Import seasons_, _Import squads_, _Import tables_ en _Import old site_.
Welke je na welke wijziging start, staat in [`acceptatieomgeving.md`](acceptatieomgeving.md), vanaf _Een afgelopen seizoen importeren_.
Een agent vraagt eerst.

1. Kijk welke release op productie staat: de tag van de laatste groene run in _Actions → Production_.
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
- Een tag van vóór #2146 kent de keuze `environment` niet: een import op productie kan vanaf de eerste release erna.
- De import draait op de host met de versie die daar staat, met `~/fansite-productie.env` en de geheimen van de omgeving `productie`.
  De tag kiest alleen welke versie van de workflow draait.
- Hij maakt eerst een dump van de database van productie, en importeert niets als die mislukt.
- Een import en een deploy van productie draaien nooit tegelijk: beide staan in de `concurrency`-groep `production`.
- GitHub houdt per groep één wachtende run.
  Start je tijdens een lange import een release, dan wacht de deploy tot de import klaar is.
  Start je een tweede import terwijl een deploy wacht, dan weigert die, zodat de deploy zijn plek houdt.
  Een wachtende import kan wel plaatsmaken voor een nieuwere run: staat hij in _Actions_ als geannuleerd, start hem dan opnieuw.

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
  Een tag van vóór #33 heeft deze workflow niet.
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

1. Draai het blok SQL van _De kopie van acceptatie_ nog een keer.
2. Haal in DirectAdmin `NOINDEX` weg.
3. Maak in GoatCounter een nieuwe API-sleutel die alleen weergaven mag registreren.
   Zet in DirectAdmin bij de app van productie `GOATCOUNTER_URL` met het adres uit stap 12 en `GOATCOUNTER_TOKEN` met die sleutel, en herstart de app.
   Doe eerst stap 12 van _Wat de eigenaar eenmalig instelt_: anders telt acceptatie mee.
4. Zet in GitHub, in de omgeving `productie`, de variabele `LANCERING` op `true`.
5. Start _Production_ opnieuw, op de tag die live staat.
