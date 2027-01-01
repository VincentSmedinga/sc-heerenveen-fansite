# Productie instellen

Dit bestand bewaart de eenmalige stappen waarmee de eigenaar productie instelde, en wat er bij de lancering op 31 december 2026 is gedaan.
Je hebt het nodig om de host opnieuw op te bouwen.
Hoe productie nu draait en hoe je haar bedient, staat in [`productie.md`](productie.md).
Een agent heeft geen toegang tot de host.

## Bij opnieuw opbouwen

De stappen hieronder zijn geschreven voor de eerste keer.
Bouw je de host opnieuw op, doe dan dit anders:

- **De versie:** zet de commit die live stond op de host, met _Actions → Production → Run workflow_ met die SHA bij _commit_ (leeg is de nieuwste).
  Een oudere commit kent niet elke migratie uit de dump.
- **De gegevens:** zet een dump van productie terug, in plaats van een kopie van acceptatie.
  Sla stap 7 en 8 over, en draai het blok SQL niet.
  Stop eerst de app van productie en maak de database leeg, want de app vult een lege database zelf.
  Zet dan de dump terug (zie _Terugzetten_ in [`back-ups.md`](back-ups.md)) en start de app.
- **Het adres:** zet geen doorverwijzing naar het forum.
  Sla dat deel van stap 6 over.
  Zet wel de regel voor het pad `/forum` terug (zie _Hoe het adres er nu voor staat_).
- **Zoekmachines:** zet `NOINDEX` niet, en laat `LANCERING` op `true` staan.
- **De cronjobs:** zet alle vier meteen aan (zie _Cronjobs_ in [`productie.md`](productie.md)).
- **Tellen:** zet `GOATCOUNTER_URL` en `GOATCOUNTER_TOKEN` bij de app van productie.
  Sla stap 11 en 12 over.

## De eenmalige stappen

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
   Maak de omgeving `productie` en beperk _Deployment branches and tags_ tot de branch `main`, zonder verplichte reviewer.
   Ze moet met die beperking bestaan vóór de eerste run van _Production_ die iets kopieert.
   Maakte een eerdere run de omgeving al, controleer dan of de beperking erop staat.
   Maak ook de omgeving `productie-import`, met de projecteigenaar als verplichte reviewer en alleen de branch `main` (zie _Eenmalige stappen in GitHub_ in [`productie.md`](productie.md)).
   Daar wacht een import op productie op goedkeuring.
   Bij de lancering stond op `productie` nog een verplichte reviewer en gold de beperking tot de tags `v*`.
   Voeg deze geheimen toe aan de omgeving.
   De variabele `LANCERING` liet je weg tot de lancering; nu is ze `true`:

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
   REPORT_MAIL_TO=
   GOATCOUNTER_URL=
   GOATCOUNTER_READ_TOKEN=
   FANS_REMINDER_SECRET=
   BACKUP_FOLDER=/home/<gebruiker>/fansite-back-ups-productie
   BACKUP_KEEP_DAYS=14
   ```

   De vijf variabelen van de mail vul je zoals in stap 11 van _Eenmalig instellen_ in [`acceptatieomgeving.md`](acceptatieomgeving.md).
   `ALERT_MAIL_TO` is het adres waar de importer mailt als een import blijft falen, en de bewaking van de host als het account vol raakt: één adres, of een naam gevolgd door een adres in `< >`.
   Zonder dit adres is de deploy rood.
   `REPORT_MAIL_TO`, `GOATCOUNTER_URL` en `GOATCOUNTER_READ_TOKEN` zijn voor het dagrapport (zie _Het dagrapport_ in [`productie.md`](productie.md)).
   `FANS_REMINDER_SECRET` is nieuw, minstens 32 willekeurige tekens, en niet dat van acceptatie.
   `YOUTUBE_API_KEY` neem je over uit `~/fansite-acceptatie.env` als de import de Sportcast moet lezen.

5. **Node.js-app** (DirectAdmin, _Setup Node.js App_).
   - Node.js-versie 24, modus Production, adres `sc.heerenveen.org`.
   - Map van de app: `domains/sc.heerenveen.org/app`, het pad van `DEPLOY_PATH`.
   - Startbestand: `apps/site/server.js`.
   - Variabelen: `SITE_ENV` met `production`, `NOINDEX` met `on`, `DATABASE_URL`, de vijf van de mail en hetzelfde `FANS_REMINDER_SECRET` als in stap 4.
     `NOINDEX` is bij de lancering weggehaald.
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
   - `GOATCOUNTER_URL` en `GOATCOUNTER_TOKEN` kwamen er pas bij de lancering bij (zie stap 12).

6. **Adres en certificaat** (DirectAdmin en SSH).
   Tot de lancering verwees `sc.heerenveen.org` door naar het forum, en kwam alleen het eigen adres van de eigenaar erlangs.
   Daarvoor stond bovenaan in de `.htaccess` van `public_html` van `sc.heerenveen.org`, boven het blok van CloudLinux, dit:

   ```apache
   RewriteEngine On
   RewriteCond %{REQUEST_URI} !^/\.well-known/
   RewriteCond %{REMOTE_ADDR} !^203\.0\.113\.7$
   RewriteCond %{REMOTE_ADDR} !^2001:db8:1234:5678: [NC]
   RewriteRule ^ https://forum.heerenveen.org/ [R=302,L]
   ```

   De twee adressen zijn voorbeelden.
   Bij de lancering is de regel weggehaald.
   Bij opnieuw opbouwen zet je haar niet.

   Kijk of er een certificaat van Let's Encrypt is, zonder wildcard.
   Verwijder de plaatsvervangende pagina `index.html` in `public_html` van `sc.heerenveen.org`, als die er staat.
   HTTP/3 kan alleen de host uitzetten, per domein en op verzoek.
   Het staat uit als de header `alt-svc` ontbreekt in de uitvoer van `curl -sI https://sc.heerenveen.org`.

7. **De gegevens** (SSH en phpMyAdmin), zie _De kopie van acceptatie_ hieronder.
   Op de kopie mocht geen eerdere release komen: die kent niet elke migratie uit de kopie.

8. **De eerste deploy** (GitHub).
   De eigenaar voegde de open release-pull request van release-please samen, en keurde de run van _Production_ goed.
   Zolang het adres naar het forum verwees, was die run rood bij _Check the site on production_, omdat de runner op het forum kwam.
   De stap _Check that the importer can mail_ sloeg hij dan over, dus die controle ging met de hand, met SSH:

   ```sh
   /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/sc.heerenveen.org/app/apps/importer/import.mjs --check-mail
   ```

   Start de app niet, dan staat de reden in `stderr.log` in de map van de app.
   De eerste run maakt geen dump: er staat dan nog geen versie op de host.

9. **Cronjobs** (DirectAdmin, _Advanced Features → Cron Jobs_).
   De minuten en de opdrachten staan in _Cronjobs_ in [`productie.md`](productie.md).
   De back-up ging vóór de lancering aan, de drie andere bij de lancering.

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

11. **Acceptatie opruimen** (het beheer en SSH), bij de lancering gedaan.
    Zet in het beheer van acceptatie, onder _Mijn account_, "Mail over afwijkingen van Wikipedia" en "Mail over twijfelgevallen" uit, anders komen ze dubbel.
    Haal de regel `FANS_REMINDER_SECRET` uit `~/fansite-acceptatie.env`, zodat een fan geen twee herinneringen krijgt.

12. **Acceptatie stopt met tellen** (DirectAdmin en GoatCounter), bij de lancering gedaan.
    GoatCounter telt sindsdien alleen productie, op het adres dat acceptatie tot dan gebruikte.
    1. Schrijf het adres op dat bij de app van acceptatie in `GOATCOUNTER_URL` stond.
    2. Haal in DirectAdmin `GOATCOUNTER_URL` en `GOATCOUNTER_TOKEN` weg bij de app van acceptatie, en herstart die app.
    3. Wis in GoatCounter de paginaweergaven: open `<adres>/settings/purge` en zoek op `%`.
       **Voer dit nooit meer uit:** het wist echte bezoekcijfers, en is niet terug te draaien.
    4. Kijk op het dashboard of de cijfers weg zijn.
    5. Verwijder in GoatCounter de sleutel van acceptatie.

## De kopie van acceptatie

**Dit is gedaan en mag niet meer.**
Productie begon met een kopie van de database van acceptatie.
Die werd twee keer gemaakt: vóór de eerste deploy als proef, en bij de lancering, nadat de database van productie was geleegd.
Zet nu nooit meer iets van acceptatie in productie: dat overschrijft het werk van de redactie, de accounts en de inzendingen van fans.

In de kopie stonden de wijzigingen van de redactie, de verborgen berichten, de artikelen, de accounts en de oudere koppen.
De accounts van fans gingen mee, wat in de spellen was ingevuld en de stukjes van Fan 'e tribune niet: Fans begon op productie leeg.
De code van productie moest elke migratie uit de kopie kennen, dus eerst kwam er een release met alles van `main`.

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
   **Voer dit blok nooit meer uit:** het wist nu de echte inzendingen en stukjes van fans.
   Bij de kopie koos je in phpMyAdmin de database van **productie** en niet die van acceptatie, en draaide je in het tabblad _SQL_ dit blok:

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

## De controle van buitenaf

De eigenaar maakte zelf het account, want alleen de eigenaar maakt een account en accepteert de voorwaarden.
Het gratis abonnement is genoeg: het heeft controles op een woord, elke vijf minuten.

1. Maak een account op <https://uptimerobot.com> met het adres van de redactie.
   Lees de voorwaarden voordat je ze accepteert, en bewaar het wachtwoord in je wachtwoordmanager.
2. Maak de twee controles op een woord uit _De controle van buitenaf instellen_ in [`productie.md`](productie.md).
   Daar staat ook de derde controle, van het type _HTTP_.
3. Probeer de melding, door een controle even op een woord te zetten dat niet op de pagina staat.
   Binnen ongeveer tien minuten komt er een mail.
   Zet daarna het juiste woord terug.

## De lancering

De lancering (#34) was op 31 december 2026, met versie 1.0.0.
Dit is er gedaan, in deze volgorde:

1. Een release met alles van `main` op productie gezet.
2. Fans op productie nagekeken: inloggen met een link uit de mail en de spellen.
3. De app van productie gestopt, de database van productie geleegd, de kopie van acceptatie teruggezet, het blok SQL gedraaid en de app gestart.
4. GoatCounter leeggemaakt en acceptatie laten stoppen met tellen (stap 12).
5. De regel van de doorverwijzing uit de `.htaccess` gehaald.
6. De cronjobs van de import, van het wakker houden en van de bewaking aangezet.
7. Acceptatie opgeruimd (stap 11).
8. `NOINDEX` weggehaald, een nieuwe sleutel van GoatCounter ingesteld en in GitHub `LANCERING` op `true` gezet.
9. _Production_ opnieuw gestart op de tag die live stond: die run was groen.
10. De twee controles van buitenaf weer aangezet.

## Hoe het adres er nu voor staat

- De doorverwijzing van `sc.heerenveen.org` naar het forum is weg.
  Alleen een regel voor het pad `/forum` staat nog in de `.htaccess` van `public_html`.
  Ze stuurt `/forum`, met wat erachter staat, met een 301 door naar het forum, zoals deze regel doet:

  ```apache
  Redirect 301 /forum https://forum.heerenveen.org
  ```

- HTTP/3 staat nog aan voor `sc.heerenveen.org`.
- De DNS van `heerenveen.org` beheer je in DirectAdmin, onder _DNS Beheer_.
- Daar staat een controlerecord van Google Search Console, een TXT-record.
  Laat het staan: Google leest eraan dat het domein van ons is.

**Gezien bij het instellen, niet bevestigd:** Safari op de Mac van de eigenaar ging achter de doorverwijzing toch naar het forum, terwijl `curl` en Firefox op dezelfde computer de site kregen.
Mogelijk kwam dat door Privé-doorgifte van iCloud.
