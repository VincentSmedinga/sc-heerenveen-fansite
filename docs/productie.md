# Productie

Productie staat op <https://sc.heerenveen.org>, op dezelfde gedeelde hosting van mijn.host als [acceptatie](acceptatieomgeving.md) en het forum.
De site is sinds 31 december 2026 openbaar.
Een nieuwe versie komt er alleen met een release-tag `vX.Y.Z`.
De redactie werkt op productie, en productie is de bron van de gegevens.

Dit bestand zegt hoe productie draait en hoe je haar bedient.
Hoe je haar instelt, en wat er bij de lancering is gedaan, staat in [`productie-instellen.md`](productie-instellen.md).
Een agent heeft geen toegang tot de host.

## Productie en acceptatie

Op acceptatie kijk je een versie na, vóór de release.
De gegevens daar lopen achter: ze krijgen niet wat de redactie en de fans op productie doen.
De twee cronjobs van acceptatie, de import en de back-up, draaien nog.

**Zet nooit meer iets van de database van acceptatie in de database van productie.**
Dat overschrijft het werk van de redactie, de accounts en de inzendingen van fans.

## Releases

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
De geheimen staan in [`productie-instellen.md`](productie-instellen.md), bij stap 3.
Ontbreekt een geheim, dan bouwt en controleert hij alleen, en meldt dat het kopiëren is overgeslagen.
Ontbreekt alleen `DOCUMENT_ROOT`, dan slaat hij de storingspagina over.
Vóór de eerste kopie stopt hij als een pad niet klopt:

- `DEPLOY_PATH` is een volledig pad onder `/domains/sc.heerenveen.org/`, niet in `public_html` of `private_html`, zonder slash aan het eind.
- `DOCUMENT_ROOT` is een volledig pad dat eindigt op `/domains/sc.heerenveen.org/public_html`.

Zo kunnen `rsync --delete` en de wissel acceptatie en het forum niet raken.
Er draait hoogstens één deploy van productie tegelijk, en een draaiende deploy wordt niet afgebroken.

Na de deploy controleert hij de site (`apps/site/scripts/check-production.js`):

- `/` en `/bronnen` antwoorden met 200, en `/bronnen` toont de echte bronnen en geen testbron.
- De variabele `LANCERING` van de omgeving `productie` is `true`: `/` heeft geen header `X-Robots-Tag: noindex, nofollow`, en `/robots.txt` weigert niet alles.
  Is ze niet `true`, dan eist de controle het omgekeerde.

Faalt een controle, dan is de run rood.
Krijgt de runner de wachtpagina van de host tegen bots, dan controleert hij vanaf de host en waarschuwt hij, net als op acceptatie (zie _Een waarschuwing bij `/bronnen`_ in [`acceptatieomgeving.md`](acceptatieomgeving.md)).

Elke deploy maakt vlak voor het kopiëren een dump van de database van productie (zie [`back-ups.md`](back-ups.md)).
Mislukt die, dan kopieert hij niets en is de run rood.

Als laatste controleert hij op de host of de importer kan mailen, met `import.mjs --check-mail` en `~/fansite-productie.env`, het bestand van de cronjob.
Er gaat geen mail weg.
Faalt de controle, dan is de run rood en zegt een melding in de run wat er ontbreekt.
De nieuwe versie blijft staan.
Wat je dan doet, staat in _Als iets faalt_.

### `NOINDEX` en `LANCERING`

`NOINDEX` is een variabele van de app op de host, en is niet gezet.
Zoekmachines mogen de site dus vinden.
`LANCERING` is een variabele van de GitHub-omgeving `productie`, en is `true`: daarmee eist de controle na de deploy een site die zoekmachines kunnen vinden.

Wil je de site weer voor zoekmachines verbergen, zet dan in DirectAdmin bij de app `NOINDEX` op `on`, kies _Save_ en dan _Restart_.
Elk antwoord krijgt dan `X-Robots-Tag: noindex, nofollow`, en `/robots.txt` weigert alles, zonder sitemap, ook met `SITE_ENV=production`.
Zet in dat geval ook `LANCERING` niet op `true`, anders is de volgende run rood.
Ontbreekt `NOINDEX` of is ze `off`, dan beslist `SITE_ENV` alleen.
Met een andere waarde start de site niet.

### Controleren na een release

- De run van _Production_ is groen, ook de stap _Check that the importer can mail_.
- `curl -sI https://sc.heerenveen.org` toont geen `x-robots-tag`.
- <https://sc.heerenveen.org/robots.txt> weigert niet alles en noemt de sitemap.
- <https://sc.heerenveen.org/bronnen> toont de echte bronnen en geen Testkrant.
- Je logt op `/beheer` in met je eigen account.

## Imports

Cron start de importer elke vijftien minuten (zie _Cronjobs_).
Hij leest de feeds van de bronnen en het forum.
Van het lopende seizoen leest hij de wedstrijden, de stand en de selectie, hoogstens één keer per uur.
In juli en augustus leest hij ook het seizoen dat net voorbij is, één keer per week.
Wat hij precies doet, staat in de [README van de importer](../apps/importer/README.md).

Al het andere start je met een workflow: _Import season_, _Import seasons_, _Import squads_, _Import tables_ en _Import old site_.
Een agent vraagt eerst.

## Een import op productie

Verandert de importer of de wedstrijdgegevens, dan lees je ze op productie opnieuw, na de release met die wijziging.
Dat doe je met dezelfde vijf workflows als op acceptatie.
Welke je na welke wijziging start, staat in [`acceptatieomgeving.md`](acceptatieomgeving.md), vanaf _Een afgelopen seizoen importeren_.

1. Kijk welke release op productie staat: de tag van de laatste groene run in _Actions → Production_.
   Is die run rood, neem dan de tag van de laatste run die de mappen omwisselde.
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

## Cronjobs

Op productie draaien vier cronjobs, in DirectAdmin onder _Advanced Features → Cron Jobs_.
Vervang `<gebruiker>` door je gebruikersnaam op de host.
Hun minuten zijn anders dan die van acceptatie (import op 7, 22, 37 en 52; back-up om 03:17).

- **De import**, minuut `12,27,42,57`:

  ```sh
  (date; /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=/home/<gebruiker>/fansite-productie.env /home/<gebruiker>/domains/sc.heerenveen.org/app/apps/importer/import.mjs) >> /home/<gebruiker>/fansite-import-productie.log 2>&1
  ```

- **De back-up**, minuut `47`, uur `3`:

  ```sh
  (date; /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=/home/<gebruiker>/fansite-productie.env /home/<gebruiker>/domains/sc.heerenveen.org/app/packages/db/backup.mjs backup) >> /home/<gebruiker>/fansite-back-up-productie.log 2>&1
  ```

- **De app wakker houden**, minuut `*/4`:

  ```sh
  curl -fsS -o /dev/null https://sc.heerenveen.org/robots.txt
  ```

  De host stopt de app na 300 seconden zonder verzoek.
  Dit adres leest alleen `SITE_ENV` en `NOINDEX` en vraagt niets aan de database.

- **De bewaking van de host**, minuut `*/10` (zie _De bewaking_):

  ```sh
  (date; /opt/alt/alt-nodejs24/root/usr/bin/node --env-file=/home/<gebruiker>/fansite-productie.env /home/<gebruiker>/domains/sc.heerenveen.org/app/apps/site/watch-host.mjs) >> /home/<gebruiker>/fansite-bewaking.log 2>&1
  ```

`tail -n 20 ~/fansite-import-productie.log` toont de laatste runs van de import, met een regel per feed.

## Het dagrapport

Elke ochtend mailt de importer de projecteigenaar wat er de vorige dag gebeurde.
De eerste run vanaf 07:00 Nederlandse tijd stuurt de mail, ook als er niets te melden is.
Een mail die uitblijft, betekent dus dat er iets mis is.
In de mail staan alleen aantallen, paden van openbare pagina's, tijden en namen van bronnen:

- **Fans:** nieuwe aanmeldingen en het totaal, en per spel wat er binnenkwam: Foarsizzing, Útblinker (de fans en hun cijfers), Fjouwer, Fankwis en Fan ’e tribune;
- **Berichten:** nieuwe berichten van Help mee en Contact, en wat nog niet is afgehandeld;
- **Bezoek:** de bezoekers en de drie meest bekeken pagina's volgens GoatCounter;
- **Server:** zie hieronder.

Wat iemand vóór het versturen weer weghaalde, telt niet mee.
Lukt het versturen niet, dan probeert een latere run het die dag opnieuw.
Een gemiste dag wordt niet ingehaald.

**Wat het over de server meldt.**
De regels zijn van het moment van versturen, over het account op de host.

- **Geheugen** en **Opslag:** gemeten zoals _De controle op de host_ hieronder dat doet, tegen 3 GB en 10 GB.
  De importer die meet, telt bij het geheugen zelf mee.
- **Back-up:** de tijd en de grootte van de nieuwste dump in `BACKUP_FOLDER`.
  "vannacht om 03:47 gelukt" betekent dat hij van vandaag is; een dump van een deploy later op de dag heet "vandaag".
  Is de nieuwste ouder, dan staat zijn dag er: "de nieuwste is van maandag 28 december".
- **Import:** het aantal runs van de vorige dag, en elk onderdeel dat nu mislukt, met sinds wanneer.
  Dat zijn de onderdelen uit _Een mail als een import faalt_ in de [README van de importer](../apps/importer/README.md), ook na één mislukte keer, met de twee dagelijkse opschoningen.
  Een foutmelding staat er niet bij: die vind je in het logboek van de import.

Is iets niet te meten of te bepalen, dan staat dat op die regel, en gaat de rest van de mail toch weg.
De melding boven 80% en de mails over een mislukte import blijven zoals ze zijn.

**Instellen.**
De back-up leest de importer uit `BACKUP_FOLDER`, dat al in `~/fansite-productie.env` staat voor de back-up zelf.
Zet verder deze drie regels in `~/fansite-productie.env`.
De importer leest het bestand bij elke run, dus opnieuw starten hoeft niet.

| Variabele                | Waarde                                                                     |
| ------------------------ | -------------------------------------------------------------------------- |
| `REPORT_MAIL_TO`         | Het adres dat het rapport krijgt; leeg of weg betekent: geen rapport       |
| `GOATCOUNTER_URL`        | Het adres van de GoatCounter, `https://<code>.goatcounter.com`, zonder pad |
| `GOATCOUNTER_READ_TOKEN` | Een nieuwe API-sleutel die alleen cijfers mag lezen                        |

De leessleutel maak je in GoatCounter:

1. Log in op `https://<code>.goatcounter.com`.
2. Klik in het menu op je e-mailadres en kies het tabblad _API_.
3. Maak een nieuwe sleutel en vink alleen _Read statistics_ aan.
4. Kopieer de sleutel naar `GOATCOUNTER_READ_TOKEN`.

Dit is niet de sleutel van de site (`GOATCOUNTER_TOKEN`), die alleen weergaven registreert.
Ontbreken de twee instellingen van GoatCounter of antwoordt GoatCounter niet, dan gaat de mail toch weg.
Onder _Bezoek_ staat dan dat de cijfers niet op te halen waren, en het logboek van de import noemt de reden.

**Meteen versturen.**
Deze opdracht stuurt het rapport van gisteren nu, ook als dat van vanochtend al weg is:

```bash
/opt/alt/alt-nodejs24/root/usr/bin/node --env-file=$HOME/fansite-productie.env $HOME/domains/sc.heerenveen.org/app/apps/importer/import.mjs --daily-report
```

## Back-ups en terugzetten

De cronjob maakt elke nacht een dump van de database van productie in `~/fansite-back-ups-productie`, en bewaart hem 14 dagen (`BACKUP_KEEP_DAYS`).
Elke deploy en elke import via een workflow maakt er ook een.
`tail -n 4 ~/fansite-back-up-productie.log` toont na de nacht een regel `Dumped …`.
Terugzetten doe je zoals _Terugzetten_ in [`back-ups.md`](back-ups.md) zegt, met `~/fansite-productie.env` en de map van de app van productie.
Alles wat na de dump is gebeurd, ook het werk van de redactie en de inzendingen van fans, is dan verloren.

## De bewaking

Twee controles melden per mail aan de redactie dat er iets mis is, vóór een bezoeker dat doet.

- **Van buitenaf:** een gratis dienst voor beschikbaarheid, UptimeRobot, vraagt elke vijf minuten twee pagina's op.
- **Op de host:** een cronjob meldt dat het geheugen of de opslag van het account boven 80% komt.

De meldingen gaan naar het adres van de redactie: in UptimeRobot het adres dat je daar opgeeft, op de host `ALERT_MAIL_TO` in `~/fansite-productie.env`.
In een melding staan geen persoonsgegevens en geen geheimen.

### De controle van buitenaf instellen

UptimeRobot heeft twee controles van het type _Keyword_, elk met een interval van vijf minuten, een melding per mail en een melding als het woord ontbreekt (_not exists_):

| Adres                               | Woord                         |
| ----------------------------------- | ----------------------------- |
| `https://sc.heerenveen.org/`        | `Laatste nieuws`              |
| `https://sc.heerenveen.org/bronnen` | `Enkele gegevens van spelers` |

Daarnaast is er een derde controle, van het type _HTTP_, op de voorpagina.
Haar interval en melding staan alleen in UptimeRobot.

Hoe het account is gemaakt en geprobeerd, staat in [`productie-instellen.md`](productie-instellen.md).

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
De cronjob voor het wakker houden blijft staan: vijf minuten is precies de tijd waarna de host de app stopt.

### De controle op de host

De cronjob van de bewaking draait `apps/site/watch-host.mjs`, om de tien minuten.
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

**Proberen of de melding aankomt:** de deploy van acceptatie zet hetzelfde script op de host, in hetzelfde account.
Dit stuurt een proefmelding:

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
| Niet te meten                                          | Draai het script met de hand, zoals hierboven, en maak een issue met de regels uit de uitvoer.                                                                                                             |

### Pauzeren tijdens onderhoud

Zet vóór gepland onderhoud de controles in UptimeRobot op pauze (_Pause_), en daarna weer aan.
De controle op de host hoeft niet uit: zij merkt alleen hoe vol het account is.
Ook een deploy kan heel even een melding geven, als de dienst net dan vraagt.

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
  Alles wat na de dump is gebeurd, is verloren, ook het werk van de redactie en de inzendingen van fans.
  Elke deploy maakt vlak voor het kopiëren een dump: de samenvatting van die run in _Actions → Production_ noemt het bestand.
  Kies die dump.
  Let op: een run na een mislukte of half afgebroken deploy maakt opnieuw een dump, van de database zoals die dan is.
  Kies dan de dump van de eerste run van die versie.

## Als iets faalt

- **Een rode run van _Production_.**
  Kijk welke stap rood is.
  Stopte hij vóór _de mappen omwisselen_, dan staat de vorige versie er nog.
  Stopte hij daarna, open dan de site en kijk of hij werkt, en zie anders _Teruggaan_.
- **Een waarschuwing of een rode controle van de site.**
  Kreeg de runner de wachtpagina van de host tegen bots, dan controleert hij vanaf de host.
  Wat je dan zelf nakijkt, staat in _Een waarschuwing bij `/bronnen`_ in [`acceptatieomgeving.md`](acceptatieomgeving.md).
- **Een rode controle van de mail.**
  Zie _Een rode controle van de mail_ in [`acceptatieomgeving.md`](acceptatieomgeving.md), met `fansite-productie.env` in plaats van het bestand van acceptatie.
- **De app start niet, of elke pagina geeft 503.**
  De reden staat in `stderr.log` in de map van de app.
  Kijk na een wijziging in DirectAdmin eerst naar de variabelen van de app:
  - Typ een waarde zonder aanhalingstekens: DirectAdmin neemt ze letterlijk over.
    Met een wachtwoord tussen aanhalingstekens verstuurt de app geen mail.
  - Van een afzender als `naam <adres>` toont DirectAdmin het deel tussen de punthaken niet.
    Typ bij een wijziging de hele waarde opnieuw: ontbreekt het adres, dan start de app niet.
  - Kies eerst _Save_ en dan _Restart_: zonder _Save_ verandert er niets.
- **Na een wijziging van de app in DirectAdmin.**
  DirectAdmin schrijft dan in de `.htaccess` van `public_html`.
  Kijk of de regels van de storingspagina er nog staan (zie _Na een wijziging van de app in DirectAdmin_ in [`acceptatieomgeving.md`](acceptatieomgeving.md)).
- **Na een wijziging van `~/fansite-productie.env`.**
  Stuur de twee proefmails opnieuw (stap 10 in [`productie-instellen.md`](productie-instellen.md)): de deploy ziet het bestand pas bij de volgende release.
- **Een mail over een import of een back-up die blijft falen.**
  Zie _Een mail als een import blijft falen_ in [`acceptatieomgeving.md`](acceptatieomgeving.md), en kijk in het logbestand van de cronjob op productie.
