# @fansite/db

De database van de site en de importer: het schema in TypeScript, de migraties en een seed met testbronnen voor lokaal gebruik en de echte bronnen.
De database is MariaDB 11.8, met Drizzle.
De naam is voorlopig.
De keuzes over de database staan in [`docs/beslissingen/hosting-en-data/`](../../docs/beslissingen/hosting-en-data/).

## Aan de slag

Je hebt Docker nodig.
Kopieer `.env.example` naar `.env` in de root van de repository, als je dat nog niet deed, en start dan de database:

```sh
cp .env.example .env
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed
```

`docker compose up` start MariaDB 11.8 uit [`compose.yaml`](../../compose.yaml), dezelfde versie als op de hosting en in CI.
De database heeft geen wachtwoord en luistert alleen op je eigen computer.
Stop hem met `docker compose down`.
Wil je opnieuw beginnen, voeg dan `--volumes` toe: dat wist de gegevens.

## Overstappen van 10.11 naar 11.8

Had je de database al met MariaDB 10.11, dan staat die in het volume `sc-heerenveen-fansite_mariadb-data`.
`compose.yaml` gebruikt nu het volume `sc-heerenveen-fansite_mariadb-11.8-data`, dat leeg begint.
Het oude volume blijft zoals het is, dus je kunt altijd terug.
Draai dit als er niets anders met de database werkt, vanuit de root van een checkout met de nieuwe `compose.yaml`.

Alle worktrees delen één container.
Draait iemand na het overzetten `docker compose up` in een worktree met de oude `compose.yaml`, dan vervangt 10.11 met de oude gegevens die container, voor alle sessies.
`docker compose up -d --wait` vanuit een bijgewerkte checkout zet 11.8 terug.

1. Haal de oude container weg (het volume blijft) en start een tijdelijke met 10.11 op het oude volume:

   ```sh
   docker compose down
   docker run -d --name mariadb-old -v sc-heerenveen-fansite_mariadb-data:/var/lib/mysql mariadb:10.11
   until docker exec mariadb-old healthcheck.sh --connect --innodb_initialized; do sleep 2; done
   ```

2. Maak een dump van elke database die je wilt houden.
   De map is alleen voor jou leesbaar, want een dump kan persoonsgegevens bevatten.

   ```sh
   mkdir -m 700 ~/fansite-verhuizing
   for db in fansite fansite_acc fansite_prd oldsite_fansitedb; do
     docker exec mariadb-old mariadb-dump --single-transaction --default-character-set=utf8mb4 --hex-blob --routines --databases "$db" > ~/fansite-verhuizing/$db.sql || echo "MISLUKT: $db"
   done
   ```

3. Start de nieuwe database en laad de dumps:

   ```sh
   docker compose up -d --wait
   for db in fansite fansite_acc fansite_prd oldsite_fansitedb; do
     docker compose exec -T mariadb mariadb --default-character-set=utf8mb4 < ~/fansite-verhuizing/$db.sql || echo "MISLUKT: $db"
   done
   ```

4. Tel in beide de rijen van elke tabel en vergelijk ze.
   Geen uitvoer van `diff` betekent dat ze gelijk zijn.

   ```sh
   count() {
     db=$1
     shift
     for table in $("$@" mariadb -N "$db" -e 'SHOW FULL TABLES WHERE Table_type = "BASE TABLE"' | cut -f1); do
       echo "$db $table $("$@" mariadb -N "$db" -e "SELECT COUNT(*) FROM \`$table\`" < /dev/null)"
     done
   }
   for db in fansite fansite_acc fansite_prd oldsite_fansitedb; do
     diff <(count "$db" docker exec mariadb-old) <(count "$db" docker compose exec -T mariadb) && echo "gelijk: $db"
   done
   ```

5. Is alles gelijk, haal dan de tijdelijke container en de dumps weg:

   ```sh
   docker stop mariadb-old
   docker rm mariadb-old
   rm -r ~/fansite-verhuizing
   ```

De databases van worktrees (`fansite_<naam van de map>`) maken de scripts zelf opnieuw.
Het oude volume haal je pas weg als je zeker weet dat je niet terug hoeft.

## Een database per worktree

Werk je in een git-worktree, dan deelt die de MariaDB met de andere worktrees, maar niet de database.
`scripts/worktree-env.js` maakt uit de naam van de map een databasenaam, `fansite_<naam van de map>` (kleine letters, cijfers en onderstrepingstekens), en zet die in `DATABASE_URL`.
De server, de gebruiker en het wachtwoord blijven die uit je `.env`.
Zo botsen twee sessies niet op de database `fansite`, en heeft elke worktree een lege database in plaats van de echte import.
Dezelfde opdracht geeft elke worktree een eigen blok poorten (zie de [README van de site](../../apps/site/README.md)).

- **Aanmaken:** doe niets.
  `pnpm dev` en `pnpm test:a11y` maken de database de eerste keer zelf en draaien de migraties die ontbreken.
  `pnpm dev` zet er ook de seed in, zoals `pnpm db:seed` dat doet.
  `pnpm test:a11y` doet dat niet, net als in CI: de controles zetten hun eigen verzonnen gegevens erin.
- **Gebruiken:** zet `DATABASE_URL` in `.env` op `fansite`, zoals `.env.example` het heeft.
  `pnpm test`, `pnpm --filter site smoke` en de andere opdrachten die erdoor lopen, gebruiken dan de database van de map.
  `pnpm db:migrate`, `pnpm db:seed`, `pnpm db:restore`, `pnpm import`, `pnpm --filter site admin` en `pnpm --filter site test-data` lopen niet door dat script, en in een worktree weigeren ze daarom te starten als `DATABASE_URL` uit `.env` de database `fansite` is.
  De melding noemt de database van de map en de opdracht die je in plaats daarvan draait: `node scripts/worktree-env.js run --database -- <opdracht>`.
- **Bekijken:** `pnpm worktree:env` laat de databasenaam en de poorten van de map zien.
- **Weghalen:** `pnpm worktree:db:drop` haalt de database van de map weg.
  Het raakt alleen een naam die met `fansite_` begint, nooit `fansite` zelf, en doet niets in een map die geen worktree is.
- **Niet `acc` en niet `prd`:** een map die op de database `fansite_acc` of `fansite_prd` zou uitkomen, weigert het script.
  Die databases hebben de kopieën van acceptatie en productie (zie _Back-ups_), en de tests en `pnpm worktree:db:drop` van een werkmap zouden ze leegmaken.
- **Niet afleiden:** een gewone checkout, een map zonder worktree en CI houden `fansite`.
  Dat geldt ook als je zelf `DATABASE_URL` in de omgeving zet, of in `.env` een andere database dan `fansite` zet, zoals `fansite_496`.
  Met `WORKTREE_NAME` in de omgeving kies je een andere naam, en leeg zet je het af.

## Opdrachten

Draai ze vanuit de root van de repository.

| Opdracht                  | Wat het doet                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:generate`        | Maakt een migratie uit `src/schema.ts` met drizzle-kit, in `drizzle/`                                               |
| `pnpm db:migrate`         | Voert de migraties uit die de database uit `DATABASE_URL` nog niet had                                              |
| `pnpm db:seed`            | Zet de testbronnen, de echte bronnen met hun feeds en de hoofdtrainers erin; een tweede keer maakt het geen dubbele |
| `pnpm db:backup`          | Maakt een gecomprimeerde dump van de database uit `DATABASE_URL` in `BACKUP_FOLDER` (zie _Back-ups_)                |
| `pnpm db:restore`         | Zet een dump terug in een lege database (zie _Back-ups_)                                                            |
| `pnpm db:pull-acceptance` | Zet een kopie van de database van acceptatie in `fansite_acc`, zonder persoonsgegevens (zie _Back-ups_)             |
| `pnpm db:pull-production` | Hetzelfde voor productie, in `fansite_prd` (zie _Back-ups_)                                                         |
| `pnpm test`               | Draait de tests, ook die op een echte MariaDB (zie _Tests_)                                                         |
| `pnpm worktree:db:drop`   | Haalt de database van deze worktree weg (zie _Een database per worktree_)                                           |

`db:migrate` gebruikt de migrator van `drizzle-orm` en niet drizzle-kit.
Daardoor kan dezelfde code op de hosting draaien, zonder ontwikkelgereedschap: de site doet dat als hij start (zie _In andere packages_).
Na de migraties van het schema zet `migrateArticleBodies` (`src/article-body-migration.ts`) de tekst van artikelen en versies die nog de oude opmaak hebben om in Tiptap's JSON; `prepareDatabase` doet dat ook.
De stap is te herhalen: een tekst die al JSON is, blijft zoals hij is.

De seed heeft twee lijsten in `src/seed.ts`:

- `testSources` zijn de verzonnen bronnen met verschillende beleiden en toestemmingen, voor lokaal gebruik en de tests.
  Ze staan alleen lokaal in het register, en niet op acceptatie of productie.
- `realSources` zijn de echte bronnen met hun feeds, zoals de nieuwsbronnen (de lijst staat in [`docs/bronnen.md`](../../docs/bronnen.md)), de podcasts en ons eigen forum, sc Heerenveen Forum.
  Ze staan op elke omgeving in het register.

`db:seed` zet allebei erin en weigert als `SITE_ENV` `production` is: wat de site bij het opstarten doet, is daar de enige weg.
Met `SITE_ENV=acceptance` of `production` zet de site alleen `realSources` in het register (`seedRealSources`) en de hoofdtrainers in `staff` (`seedStaff`).
Een bron die er al staat, werkt hij bij op haar domein, behalve wat het beheer straks wijzigt: `enabled`, de velden `consent_*`, `attribution` en het beleid voor intro, foto en insluiten.
Op acceptatie haalt de site ook de testbronnen weg die er voor 26 oktober 2026 stonden (`removeTestSources`).
Hij herkent ze aan hun domein uit `testSources`, en verwijdert die rijen met hun feeds en berichten; een echte bron blijft ongemoeid.
Zodra het beheer (#31) bronnen kan toevoegen, verdwijnt `realSources` uit de seed.
Een feed die over meer gaat dan de club, zoals die van Omrop Fryslân, NOS, het Algemeen Dagblad, De Gelderlander, ESPN, Rijnmond, RTV Noord, de FC Groningen-feed van OOG Groningen, de sportfeed van L1 Nieuws, de sportfeeds van De Telegraaf, de sport- en voetbalfeeds van de andere dagbladen van Mediahuis, de sportfeeds van de kranten van DPG Media en de algemene feed van het Nederlands Dagblad, staat in de seed met `{ filter: 'club', url }`; de seed zet het filter alleen als hij de feed toevoegt (zie de README van de importer, _Het relevantiefilter_).

## Het schema wijzigen

1. Pas `src/schema.ts` aan.
2. Draai `pnpm db:generate --name <beschrijving>`.
3. Controleer de nieuwe SQL in `drizzle/`.
   Eindigt een `CREATE TABLE` niet op `DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`, zet dat er dan zelf achter.
   drizzle-kit laat het weg.
   De tabel krijgt dan de tekenset en collatie van de database, en die verschillen per server.
   De tests controleren het voor elke tabel.
4. Zet de SQL en de wijzigingen in `drizzle/meta/` samen met het schema in de commit.

Pas een migratie die al is gedraaid niet meer aan: maak een nieuwe.

## De tabel `sources`

Het bronnenregister legt per bron vast wat we mogen tonen.
Een kop, de link en de naam van de bron mogen altijd, dus daar zit geen kolom voor.
Al het andere staat uit tot de bron toestemming geeft (principe 1 en 2 in het hoofdstuk Redactie van Storybook).

| Kolom                                            | Betekenis                                                                                                                                                                                | Standaard |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `name`, `domain`, `kind`                         | De naam, het domein (uniek) en de soort: `news`, `podcast`, `forum`, `club`, `video`                                                                                                     | geen      |
| `description`                                    | Wat de bron is, in een of twee zinnen van onszelf, voor de pagina 'Onze bronnen'                                                                                                         | leeg      |
| `intro_max_length`                               | Hoeveel tekens van een intro we tonen; 0 is geen intro                                                                                                                                   | 0         |
| `allow_image`, `allow_embed`                     | Of we een afbeelding tonen, en of we de bron insluiten                                                                                                                                   | onwaar    |
| `attribution`                                    | De bronvermelding zoals de bron die wil; leeg betekent de naam van de bron                                                                                                               | leeg      |
| `slug`                                           | De vaste naam in een adres, zoals `omroep-abe`; uniek, en een andere naam verandert het adres niet                                                                                       | leeg      |
| `publisher`                                      | De uitgever van de bron, zoals `dpg-media` of `mediahuis`; bronnen met dezelfde uitgever tonen een artikel dat ze allebei hebben één keer                                                | leeg      |
| `local`                                          | Of de bron de regionale krant van zijn uitgever is; die gaat voor als twee bronnen hetzelfde artikel hebben en het over een club uit haar lijst gaat (`source_clubs`, of bij `*` altijd) | onwaar    |
| `apple_podcasts_url`, `spotify_url`              | Waar een podcast staat op Apple Podcasts en Spotify; alleen `https`, hoogstens 300 tekens                                                                                                | leeg      |
| `consent_status`, `consent_date`, `consent_note` | De toestemming: `none`, `asked` of `given`, sinds welke dag, en wat is afgesproken                                                                                                       | `none`    |
| `enabled`                                        | Zet de bron uit zonder hem te verwijderen                                                                                                                                                | waar      |
| `created_at`                                     | Wanneer de bron is toegevoegd, in UTC                                                                                                                                                    | nu        |

Een bron met alleen een naam, een domein en een soort krijgt dus de strengste waarden.
De CHECK-constraint `sources_display_needs_consent` weigert een bron met een intro, een afbeelding of insluiten zolang `consent_status` niet `given` is.
Het geldt voor een nieuwe bron en voor een wijziging, in elke tool.

De beschrijving schrijven we zelf; we nemen geen tekst van de bron over.

## De tabellen `feeds` en `items`

De importer (`apps/importer`) schrijft in deze twee tabellen.

`feeds` legt per feed vast welke feeds we lezen, en hoe gezond ze zijn.
Een bron kan meer feeds hebben.

| Kolom                         | Betekenis                                                                                                                                                                     |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source_id`                   | De bron van de feed; een feed gaat weg als zijn bron wordt verwijderd                                                                                                         |
| `url`                         | Het adres van de feed (hoogstens 500 tekens), uniek                                                                                                                           |
| `etag`, `last_modified`       | De waarden van de vorige keer dat de importer de feed las en de berichten bewaarde                                                                                            |
| `last_success_at`             | De laatste run die de feed las en bewaarde, of hoorde dat hij niet gewijzigd was, in UTC                                                                                      |
| `failures_in_a_row`           | Het aantal mislukte runs op rij; vanaf 3 is de feed ongezond                                                                                                                  |
| `last_error`, `last_error_at` | De reden van de laatste fout (hoogstens 300 tekens) en wanneer die was, in UTC                                                                                                |
| `retry_at`                    | Tot wanneer de importer de feed overslaat: de bron vroeg om te wachten, of hij faalt vaak                                                                                     |
| `filter`                      | `none` voor een feed die alleen over de club gaat (de beginwaarde), `club` voor een feed die over meer gaat; de importer beoordeelt dan elke kop (zie _Het relevantiefilter_) |

Wat als geslaagd of mislukt telt, en hoe lang de importer wacht, staat in de [README van de importer](../../apps/importer/README.md).

`items` legt per bericht vast wat de bron publiceert en we mogen bewaren: de kop, de link en de tijd.
Van een aflevering van een podcast staan er drie feiten bij die geen inhoud zijn: de duur, het seizoen en het nummer.
Een intro, een afbeelding, een auteur of een categorie heeft geen kolom, want geen bron heeft daar nu toestemming voor (principe 2 van de Redactie).
Een kolom daarvoor komt met de eerste bron die het wel mag; een test houdt de lijst met kolommen vast.

| Kolom                           | Betekenis                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------- |
| `source_id`, `feed_id`          | De bron en de feed waar het bericht voor het laatst in stond                                       |
| `item_key`                      | De sleutel per bron: de `guid` van het bericht, of anders de link (hoogstens 700 tekens)           |
| `title`                         | De kop als tekst (hoogstens 500 tekens)                                                            |
| `url`                           | De link, altijd `http` of `https` (hoogstens 2048 tekens)                                          |
| `published_at`                  | De tijd van publicatie, in UTC; zonder geldige tijd de tijd van de eerste keer dat we het zagen    |
| `paywalled`                     | Of het bericht achter de betaalmuur staat; een kenmerk van het bericht en geen inhoud              |
| `duration_seconds`              | De duur van een aflevering in hele seconden; leeg als de feed hem niet geeft, en bij nieuws        |
| `season_number`                 | Het seizoen van een aflevering; leeg als de feed het niet geeft                                    |
| `episode_number`                | Het nummer van een aflevering; leeg als de feed het niet geeft                                     |
| `first_seen_at`, `last_seen_at` | Wanneer we het bericht voor het eerst en het laatst zagen, in UTC                                  |
| `hidden_at`                     | Wanneer een redacteur het bericht verborg, in UTC; leeg voor een bericht dat te zien is            |
| `hidden_by`                     | Het account dat het verborg (`admin_users`); leeg als het bericht niet verborgen is                |
| `hidden_reason`                 | Waarom, hoogstens 300 tekens; leeg als het bericht niet verborgen is                               |
| `relevance`                     | Wat de importer van de kop vond: `relevant` (de beginwaarde), `doubtful` of `irrelevant`           |
| `thread_key`                    | De sleutel van het verhaal waar het bericht een versie van is (hoogstens 100 tekens); meestal leeg |
| `approved_at`                   | Wanneer een redacteur het bericht op de site zette, in UTC; leeg als niemand dat deed              |
| `approved_by`                   | Het account dat het op de site zette (`admin_users`); leeg als niemand dat deed                    |

`item_key` is uniek per bron (`source_id` en `item_key` samen) en hoofdlettergevoelig: de kolom heeft de collatie `utf8mb4_bin`, want een `guid` en het pad van een URL kennen hoofdletters.
Een lengte die niet past, geeft een fout in plaats van dat de database de tekst afkapt; de importer slaat zo'n bericht eerder al over.
`itemLimits` in `@fansite/db/schema` heeft de lengtes, voor schema en importer samen.
De importer verwijdert geen berichten.
Een bericht met `hidden_at` laat hij ongemoeid, ook als de bron het opnieuw aanbiedt of verandert (zie _Een bericht verbergen_).
Een bericht dat bij een verborgen verhaal komt, verbergt hij meteen.

De index `items_published_at_id_idx` op `published_at` en `id` is voor de koppen op de homepage en op de eerste pagina van `/nieuws` (#2428): die lezen vanaf het nieuwste bericht tot ze er genoeg hebben.
Voor andere lijsten is hij trager, en MariaDB kiest hem daar toch.
Die queries in `queries.ts` zeggen daarom `IGNORE INDEX` (`withoutDateIndex`, en `aliasWithoutDateIndex` in de subqueries).
Een nieuwe query op `items` die op `published_at` sorteert of filtert, kiest dat ook: meet met en zonder.

### Het relevantiefilter

`items.relevance` is wat de importer van de kop vindt, voor een feed met `feeds.filter` gelijk aan `club`: `relevant` is over sc Heerenveen, `doubtful` wacht op iemand die ernaar kijkt, `irrelevant` is niet over de club.
Bij een feed met `none` is elk bericht `relevant`.
De importer bewaart elk bericht, ook `doubtful` en `irrelevant`; de regels en de lijst met namen staan in de [README van de importer](../../apps/importer/README.md).
De site toont alleen `relevant`: elke query in `queries.ts` die berichten toont, gaat door `isShown`, samen met `hidden_at IS NULL`.
Een nieuwe query op `items` voor een pagina gebruikt `isShown` ook; de lijst van Berichten in het beheer (`listStories` in de site) is de enige die elke waarde toont.
Een migratie zet elk bericht dat er al was op `relevant` en elke feed op `none`.

`item_clubs` heeft per kop de profclubs die hij noemt, één rij per kop en club (#794).
De club staat erin met de naam zoals `matches.opponent` hem heeft, en sc Heerenveen zelf staat er niet in.
De importer schrijft de rijen bij elke kop die hij bewaart, ook bij een feed met het filter `none`, en `import:item-clubs` zet ze voor de koppen die er al waren.
De rijen gaan weg met hun kop, en de tabel weghalen verliest geen gegevens.

`source_clubs` heeft per regionale bron de clubs die ze volgt (#1367), met dezelfde namen als `item_clubs`.
De seed zet de rijen uit het register (`followedClubs` in `realSources`) en haalt een club weg die er niet meer staat.
Van een artikel dat twee kranten van één uitgever geven, wint de regionale krant alleen als de kop een van deze clubs noemt (zie _Eén artikel van twee kranten_).
Een bron die `*` volgt (`everyStory` in `schema.ts`), nu alleen de Leeuwarder Courant, wint elk verhaal van haar uitgever.
De rijen gaan weg met hun bron.

### De versies van een verhaal

Een bron kan een verhaal steeds onder een nieuwe kop in de feed zetten, zoals een liveblog.
Elke versie is een bericht, en `thread_key` bindt ze: de importer maakt hem per domein uit de link, of bij Mediahuis uit de kop en de dag (zie de [README van de importer](../../apps/importer/README.md), _Versies van een verhaal_) en laat hem leeg bij een bron zonder regel.
De kolom is hoofdlettergevoelig (`utf8mb4_bin`), met een index op `source_id` en `thread_key`.
De site toont per bron en sleutel het nieuwste bericht (de nieuwste `published_at`, bij dezelfde tijd het hoogste `id`), en `isShown` regelt dat voor elke query samen met de relevantie en het verbergen:

- een verhaal is te zien als een van zijn versies `relevant` is, en het toont de laatste kop, ook als die niet `relevant` is;
- een verborgen versie telt niet mee: het verhaal toont de nieuwste versie die niet verborgen is, en verdwijnt als er geen over is;
- twee bronnen met dezelfde sleutel zijn twee verhalen, behalve als ze dezelfde `publisher` hebben (zie _Eén artikel van twee kranten_);
- een bericht zonder sleutel is zijn eigen verhaal en gaat door de gewone voorwaarde.

De oudere versies blijven in de tabel.
Alleen een verhaal dat helemaal `irrelevant` is, ruimt de importer op (zie _Irrelevante verhalen opruimen_ in de [README van de importer](../../apps/importer/README.md)).
Het beheer toont een verhaal op één regel, met elke kop achter "Alle versies" (zie _Berichten verbergen_ in de [README van de site](../../apps/site/README.md)).

### Eén artikel van twee kranten

Twee kranten van één uitgever kunnen hetzelfde artikel geven onder één artikelcode: het Algemeen Dagblad en De Gelderlander (beide `publisher` `dpg-media`, net als de andere kranten van DPG Media) zetten het verslag van een wedstrijd van N.E.C. allebei in hun feed.
Beide hebben dan dezelfde `thread_key`.
De kranten van Mediahuis (`publisher` `mediahuis`) delen een artikel onder een eigen code per krant; hun `thread_key` komt uit de kop en de dag.
Bij een bron met een `publisher` toont de lijst van berichten van alle bronnen, dus `/nieuws` zonder keuze van een bron, de homepage en de zoekresultaten, zo'n verhaal één keer (`isShownOnce` in `queries.ts`, via `isShown(until, { merge: true })`):

- elke bron zet haar nieuwste bericht van het verhaal dat niet verborgen is naar voren, en bronnen die aanstaan en geen podcast zijn doen mee;
- het bericht van de bron met `local` gaat voor als de kop van een bericht van het verhaal, bij welke bron van de uitgever ook, een club noemt die de bron volgt (`source_clubs`, tegen `item_clubs`); anders gaat het bericht van de bron die niet `local` is voor;
- een bron met `local` die `*` volgt, gaat voor bij elk verhaal, wat de koppen ook noemen;
- een bron met `local` zonder clubs in `source_clubs` volgt geen club, dus bij elk artikel wint dan de andere bron;
- zijn er twee bronnen van dezelfde rang, zoals twee regionale kranten die allebei de club volgen of geen van beide, dan het bericht met de vroegste `published_at`, en bij dezelfde tijd het laagste `id`;
- de naam, de link, de tijd en de betaalmuur zijn die van het bericht dat wint;
- het verhaal is te zien als een van zijn berichten `relevant` is, bij welke bron ook, en niet verborgen;
- verbergt een redacteur het bericht dat wint, of heeft zijn bron het nooit in de feed gehad, dan staat het bericht van de andere bron er;
- bronnen van verschillende uitgevers, en bronnen zonder `publisher`, worden nooit samengevoegd, ook niet bij dezelfde kop of dezelfde sleutel.

Kiest de bezoeker één of meer bronnen (`/nieuws?bron=…`), dan toont de lijst alles wat die bronnen zelf hebben, ook wat een lokale krant zou vervangen.
Het aantal en de pagina's volgen de lijst die de bezoeker ziet.
De filterlijst van bronnen (`listArchiveSources`) kijkt naar de berichten van de bron zelf.

### Een bericht verbergen

Een redacteur verbergt een verhaal in het beheer (`/beheer/berichten`); dat zet `hidden_at`, `hidden_by` en `hidden_reason` op elk bericht ervan.
Een bericht dat verborgen is, staat op geen enkele pagina van de site: elke query in `queries.ts` die berichten toont, sluit het uit met `hidden_at IS NULL`.
Een nieuwe query op `items` voor een pagina doet dat ook, en een test per query houdt het vast.
Het bericht blijft in de tabel, zodat de importer het niet opnieuw als nieuw ziet.
De importer overschrijft het niet: de voorwaarde staat in het `INSERT … ON DUPLICATE KEY UPDATE` zelf, dus een bericht dat een redacteur verbergt terwijl een run bezig is, blijft ook ongemoeid.
"Toon weer" maakt de drie kolommen leeg.

"Verberg" onthoudt ook het verhaal, in `hidden_stories`, zodat wat later binnenkomt verborgen is (#2147).
"Toon weer" haalt de rij weg, en "Niet plaatsen" op de pagina van de mail over twijfelgevallen schrijft er geen.
"Toon weer" schrijft de rij eerst en haalt haar dan weg, ook als er geen was: zo wacht het op een import die met het verhaal bezig is (#2160).
Die pagina leest de rijen wel, en laat een onthouden verhaal verborgen (#2157).

| Kolom           | Betekenis                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `source_id`     | Een bron van het verhaal; de rij telt voor elke bron van dezelfde uitgever als die               |
| `thread_key`    | De sleutel van het verhaal, hoofdlettergevoelig, zoals `items.thread_key`                        |
| `hidden_at`     | Wanneer de redacteur het verhaal verborg, in UTC; een nieuw bericht krijgt deze tijd             |
| `hidden_by`     | Het account dat het verborg (`admin_users`); een account met zo'n rij kan niet worden verwijderd |
| `hidden_reason` | Waarom, hoogstens 300 tekens; een nieuw bericht krijgt deze reden                                |

De sleutel is `source_id` en `thread_key` samen, en een rij gaat weg met haar bron.
Een verhaal heeft één rij: nog een keer "Verberg" vervangt haar, en de reden daarvan geldt voor latere versies.
De importer (`hidden-stories.ts` en `storeItems`) verbergt een bericht dat nieuw is of een andere sleutel krijgt en zo bij het verhaal komt, met een `item.hide` zonder account in `audit_log`.
Een bericht dat de sleutel al had en te zien is, laat hij zo.
Een bericht zonder sleutel is zijn eigen verhaal en krijgt geen rij.
Een verhaal dat al verborgen was voordat deze tabel bestond, heeft ook geen rij.

### Een bericht op de site zetten

Een redacteur zet een twijfelgeval of een bericht dat het filter weghoudt op de site met "Op de site zetten"; dat zet `approved_at` en `approved_by`.
De importer beoordeelt elk bericht bij elke run opnieuw en overschrijft `relevance`, maar raakt deze twee kolommen nooit aan.
`isShown` laat een bericht door als het niet verborgen is en `relevant` of goedgekeurd; verbergen wint.
"Terug naar het oordeel van het filter" maakt de twee kolommen leeg.

## De tabel `audit_log`

Het logboek van het beheer: één rij per beheeractie, voor wie later wil weten wat er gebeurde.

| Kolom        | Betekenis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `created_at` | Wanneer, in UTC                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `user_id`    | Wie: het nummer van het account (`admin_users`), geen e-mailadres; leeg voor een regel van de import, die geen account heeft                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `action`     | Wat: `item.hide`, `item.show`, `item.approve`, `item.unapprove`, `article.create`, `article.update`, `article.publish`, `article.unpublish`, `match.edit`, `match.undo`, `match.caught-up`, `match.differs`, `match.take-over`, `match.keep`, `stadium.save`, `stadium.reset`, `club-name.save`, `club-name.reset`, `player.stats-differ`, `player.stats-take-over`, `player.stats-keep`, `player.add`, `player.edit`, `player.remove`, `player.field-take-over` of `player.field-keep`, `person.edit`, `person.merge`, `club.edit`, `ground.create`, `ground.edit`, `ground-name.save`, `home-ground.save`, `quote.add`, `quote.remove`, `forum-thread.set`, `referee.edit`, `referee.merge`, `report.hide`, `report.show`, `staff.add`, `staff.edit`, `staff.remove`, `theme.black-on` of `theme.black-off` |
| `item_id`    | Welk bericht, bij een `article.`-actie welk artikel, bij een `match.`-actie welke wedstrijd en bij een `stadium.`- of `club-name.`-actie welke club, bij `person.edit` welke persoon, bij `person.merge` de persoon die blijft, bij `club.edit` en `home-ground.save` welke club, bij `quote.add`, `quote.remove` en `forum-thread.set` welke wedstrijd, bij `report.hide` en `report.show` ook welke wedstrijd, bij `staff.add`, `staff.edit` en `staff.remove` de regel in `season_staff`, bij `ground.create`, `ground.edit` en `ground-name.save` welk stadion en bij `theme.black-on` en `theme.black-off` de ene regel in `black_theme`; zonder foreign key, zodat de rij blijft                                                                                                                        |
| `reason`     | De reden (hoogstens 300 tekens) bij `item.hide` en `match.edit`; leeg bij `item.show`, `item.approve` en `item.unapprove`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `detail`     | Wat veranderde, voor `match.`-acties: het onderdeel met de waarde ervoor en erna; voor `stadium.`-, `club-name.`-, `ground-name.`- en `home-ground.`-acties alleen de aantallen, bij `ground.`-acties alleen welke delen veranderden, bij `theme.black-on` de laatste dag (hoogstens 1000 tekens)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

Alleen `recordAction` in `packages/db/src/audit-log.ts` schrijft erin, en alleen met `INSERT`.
De site en de importer gebruiken dezelfde functie.
Geen enkele code wijzigt of verwijdert een rij, en `audit-log.test.ts` toetst dat in de broncode.
Een account dat in het logboek staat, kan niet uit `admin_users` verdwijnen (een foreign key): `admin:revoke` zet het uit.
Er is nog geen scherm om het logboek te lezen; zie `docs/acceptatieomgeving.md` voor de vraag die het toont.

## De tabellen van de mail over twijfelgevallen

De importer bewaart in deze twee tabellen welke mail wanneer wegging (#2091, `src/doubtful-mail.ts`).
Ze bewaren niet wie de mail kreeg.

| Kolom                         | Wat erin staat                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| `doubtful_mails.id`           | Het nummer van de mail, dat in de links staat                                      |
| `doubtful_mails.moment`       | Het moment in Nederlandse tijd, zoals `2026-12-13 07:00`; uniek                    |
| `doubtful_mails.done_at`      | Wanneer het moment klaar was: gemaild, of niets te mailen (UTC)                    |
| `doubtful_mails.sent_at`      | Wanneer de mail bij minstens één account wegging (UTC); leeg als dat niet gebeurde |
| `doubtful_mail_items.mail_id` | De mail                                                                            |
| `doubtful_mail_items.item_id` | Het bericht (`items`); verdwijnt het bericht, dan verdwijnt de rij                 |
| `doubtful_mail_items.title`   | De kop zoals hij gemaild is; daarmee is een kop één regel en komt hij niet opnieuw |

De keuze om de mail te krijgen staat in `admin_users.doubtful_mail`, en staat standaard uit.

## De tabel `daily_reports`

De importer bewaart hier over welke dagen de projecteigenaar het dagrapport kreeg (#3029).

| Kolom     | Wat erin staat                                     |
| --------- | -------------------------------------------------- |
| `day`     | De dag waar de mail over ging, in Nederlandse tijd |
| `sent_at` | Wanneer de mailserver de mail aannam (UTC)         |

## De tabel `black_theme`

Of het zwarte thema van de site aanstaat (#3081).
De tabel heeft hoogstens één rij, met `id` 1 en `last_day`: de laatste dag, op Nederlandse tijd, waarop het thema aan is.
In `message` staat de korte tekst in de balk onder het menu, hoogstens 300 tekens; leeg is geen balk.
Zonder rij, of met een dag die voorbij is, staat het uit.
Migratie `0165_add_black_theme` maakt de tabel en voegt `theme.black-on` en `theme.black-off` toe aan `audit_log`; ze schrijft geen rij en kan opnieuw draaien.
Migratie `0166_add_black_theme_message` voegt `message` toe.
Een kopie van de database neemt de tabel mee.

## De tabel `site_status`

Hoe de site draait (#3063): de importer schrijft elke run op acceptatie en productie één rij per onderwerp, en Site › Stand leest ze.

| Kolom         | Wat erin staat                                                                   |
| ------------- | -------------------------------------------------------------------------------- |
| `subject`     | Het onderwerp: `memory`, `storage`, `backup`, `visits`, `github` of `lighthouse` |
| `measured_at` | De laatste geslaagde meting (UTC)                                                |
| `failed_at`   | De laatste mislukte meting (UTC); de waarde van daarvoor blijft staan            |
| `value`       | De meting als JSON: cijfers, tijden en namen van bronnen, geen pad of geheim     |

## De tabel `match_edits`

Wat de redactie van een wedstrijd invulde of verbeterde (zie [`docs/wedstrijden-invullen.md`](../../docs/wedstrijden-invullen.md)).
De invoer zelf staat in `matches` en `match_goals`; deze tabel markeert welke onderdelen van de redactie zijn.
Er is één rij per wedstrijd met een invoer, en ze gaat weg met de wedstrijd.

| Kolom                                                                     | Betekenis                                                                                                                                                                                         |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `match_id`                                                                | De wedstrijd; de sleutel                                                                                                                                                                          |
| `kickoff_edited`, `result_edited`, `goals_edited`, `facts_edited`         | Welke onderdelen de redactie vasthoudt: de aftrap, de uitslag met de status, de doelpunten en de details (toeschouwers, scheidsrechter, stadion en opmerking). Minstens één staat aan (een check) |
| `edited_by`, `edited_at`, `reason`                                        | Wie het laatst invulde (het nummer van het account), wanneer (UTC) en waarom; het logboek heeft elke invoer                                                                                       |
| `before_match`, `before_goals`                                            | De wedstrijd en de doelpunten zoals ze waren vóór de eerste invoer, als JSON; "invoer weghalen" zet ze terug                                                                                      |
| `reported_kickoff`, `reported_result`, `reported_goals`, `reported_facts` | Wat Wikipedia de vorige keer zei toen het van de invoer afweek, zodat de import een verschil één keer meldt                                                                                       |

De import wist een markering als Wikipedia hetzelfde heeft, en de rij als er geen markering meer is (zie _Een wedstrijd die de redactie invulde_ in de [README van de importer](../../apps/importer/README.md)).

## De tabellen van de wedstrijdgegevens

De wedstrijdgegevens van een gespeelde wedstrijd: wie speelde, wie viel in en uit, de kaarten, de gemiste strafschoppen, de assists en de schoten van een strafschoppenserie.
We houden het zelf bij, want de Nederlandse Wikipedia heeft het niet.
Het wordt ingevuld in het beheer (#829), geplakt (#830) en getoond op de pagina van de wedstrijd (#831) en bij de spelers (#832).
De regels die zeggen of wedstrijdgegevens kloppen, staan in `@fansite/shared/match-record`, niet in de database.

| Tabel                    | Wat een rij is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `match_records`          | De wedstrijdgegevens van een wedstrijd (`match_id` is de sleutel): `status` (`bezig` of `klaar`), `opponent_complete`, `source` (hoogstens 100 tekens), `formation_ours` en `formation_opponent` (de formatie van elk team, zoals `4-3-3`, of leeg), `saved_by` en `saved_at`                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `match_reports`          | Het geschreven verslag van een wedstrijd uit het archief van de Fansite (#2871, `match_id` is de sleutel en verdwijnt met de wedstrijd): `summary`, `first_half`, `second_half`, `reactions` en `conclusion`, als gewone tekst en minstens één ervan gevuld, en `hidden_at` (leeg zolang het verslag zichtbaar is; de import raakt het niet aan)                                                                                                                                                                                                                                                                                                                                                                                  |
| `match_quotes`           | Een citaat van een forumlid bij een wedstrijd (#2187): `match_id` (verdwijnt met de wedstrijd), `text` (hoogstens 280 tekens), `screen_name` (hoogstens 100), `url` (een adres op het forum, hoogstens 300), `added_by` (leeg als het account weg is of de seed het maakte) en `added_at`. Hoogstens drie per wedstrijd; de kolom `matches.forum_thread` heeft de draad van de wedstrijd                                                                                                                                                                                                                                                                                                                                          |
| `supporter_stories`      | Een stukje van een fan bij een wedstrijd of een speler (#2230, #2233): `supporter_id` (verdwijnt met het account), `match_id` of `person_id` (precies een van de twee, en het stukje verdwijnt mee), `text` (hoogstens 320 tekens), `status` (`waiting`, `approved` of `rejected`) en `submitted_at`. Hoogstens één per fan en wedstrijd en één per fan en speler. Een samenvoeging van twee personen neemt de stukjes mee; had een fan er bij allebei een, dan blijft het nieuwste. `supporters.story_sends_on` en `story_sends` tellen hoe vaak een fan die dag instuurde of wijzigde (hoogstens 10)                                                                                                                            |
| `match_appearances`      | Een speler in de opstelling of op de bank, voor beide teams: `ours`, `player_id` (alleen van ons), `name`, `shirt_number` (mag leeg zijn), `starter`, `captain` en `place` (de plek in de opstelling van het team, vanaf 1)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `match_substitutions`    | Een wissel: `appearance_out_id`, `appearance_in_id`, `minute` en `stoppage_minutes`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `match_cards`            | Een kaart voor een speler: `kind` (`geel`, `geel-rood` of `rood`), `minute` (mag leeg zijn bij `geel`) en `stoppage_minutes`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `match_incidents`        | Een strafschop die de nemer miste of de keeper stopte: `kind` (`strafschop-gemist` of `strafschop-gestopt`), `minute` en `stoppage_minutes`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `match_penalty_misses`   | Een gemiste strafschop die Wikipedia noemt, van een wedstrijd zonder wedstrijdgegevens, of van de tegenstander (#408, #2209): `match_id` (verdwijnt met de wedstrijd), `ours`, `name` (hoogstens 100 tekens), `wikipedia_page` en `person_id` (leeg als er geen pagina of persoon is), `minute` en `stoppage_minutes` (leeg als de pagina ze niet noemt), `reason` (hoogstens 100 tekens, zoals de pagina haar schrijft) en `created_at`. De importer vervangt de rijen van een wedstrijd bij een lezing die iets anders zegt; een wedstrijd met wedstrijdgegevens heeft er geen van ons, want die strafschoppen staan in `match_incidents`, en er zijn er alleen van de tegenstander als die gegevens geen spelers van hem heeft |
| `match_unrecorded_cards` | Een kaart van onze speler in een wedstrijd zonder wedstrijdgegevens, van de seizoenspagina op Wikipedia (#2729): `match_id` (verdwijnt met de wedstrijd), `ours`, `name` (hoogstens 100 tekens), `person_id` (leeg als de naam niet bij één speler past), `kind` (`geel`, `geel-rood` of `rood`), `minute` en `stoppage_minutes` (beide mogen leeg zijn) en `created_at`. Heeft de wedstrijd gegevens met onze elf basisspelers, dan tellen alleen de kaarten in `match_cards`                                                                                                                                                                                                                                                    |
| `match_source_assists`   | Hoeveel assists een speler van ons in een wedstrijd gaf volgens de bestanden van TheStatsAPI, zonder het doelpunt (#2840): `match_id` en `player_id` (samen de sleutel, de rij verdwijnt met de wedstrijd of de speler) en `assists` (minstens 1). `import:match-assists` schrijft de rijen; `readExtraAssists` zegt hoeveel ervan meetellen                                                                                                                                                                                                                                                                                                                                                                                      |
| `match_shootout_kicks`   | Een schot in de strafschoppenserie: `ours`, `round` (1 is het eerste schot van elk team), `appearance_id` (leeg bij een tegenstander wiens kant niet af is) en `outcome` (`raak`, `naast` of `gestopt`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

`match_goals` heeft er drie kolommen bij: `appearance_id` (de speler die scoorde) en `assist_appearance_id` (de assist), leeg bij een doelpunt zonder wedstrijdgegevens, en `no_assist` (#2300).
`no_assist` is waar als de redactie "Geen assist" koos; een lege assist zonder die keuze is een assist die we niet kennen.
De imports zetten de kolom niet en geven zo'n doelpunt geen assist.
De volgorde van een opstelling staat in `place`, per team (#1937): de lezers sorteren op het team (wij eerst), dan op `place` en dan op id, en het veld vult de linies van de formatie in die volgorde.
Er is geen kolom voor de minuten die een speler speelde: `minutesPlayed` rekent ze uit de wissels en de rode kaarten.
De uitslag van de serie blijft `penalties_for` en `penalties_against` van de wedstrijd; de regels van de wedstrijdgegevens controleren dat het aantal raak geschoten ballen per team daarmee klopt.
Een schot in de serie is geen doelpunt en telt niet bij de minuten, en de wedstrijdgegevens opnieuw opslaan bewaart de schoten.
De formatie is een tekst van getallen met een koppelteken ertussen (`4-3-3`): de database houdt alleen die vorm vast (twee checks).
Dat de getallen samen tien zijn, de veldspelers zonder de keeper, is een regel van de wedstrijdgegevens (`formationProblem` in `@fansite/shared/match-record`).

Wat de database afdwingt:

- wedstrijdgegevens, met hun spelers en gebeurtenissen, gaan weg met hun wedstrijd; de gebeurtenissen gaan ook weg met hun speler in die gegevens;
- een wissel, een kaart en een strafschop wijzen met `match_id`, `ours` en de speler naar één rij van `match_appearances`, dus naar een speler van dezelfde wedstrijd en hetzelfde team (de twee kolommen van `match_goals` zijn gewone foreign keys: dat de speler van dezelfde wedstrijd is, controleren de regels);
- een rugnummer (1 tot en met 99) staat één keer in een team van een wedstrijd, maar een speler mag er geen hebben, en dan mogen meer spelers in een team zonder zijn;
- een speler van ons staat één keer in de wedstrijdgegevens, en een speler gaat één keer eruit en komt één keer binnen, niet voor zichzelf;
- een speler heeft elke soort kaart één keer;
- een minuut ligt tussen 1 en 120, en blessuretijd (1 tot en met 15) hoort bij minuut 45, 90, 105 of 120 en bij een minuut; de minuut van een doelpunt, een kaart en een wissel mag leeg zijn, die van een gemiste strafschop niet;
- een naam en een `source` zijn nooit leeg.

`player_id` verwijst naar `players` met `ON DELETE SET NULL`: een verwijderde speler blijft met zijn naam in de wedstrijdgegevens staan.
`appearance_id` en `assist_appearance_id` verwijzen naar `match_appearances` met `ON DELETE SET NULL`: het doelpunt blijft staan zonder speler.
MariaDB laat geen check toe op een kolom die zo op leeg gaat, dus dat een speler van de tegenstander geen `player_id` heeft en dat een assist niet van de scorer is, controleren de regels.

`@fansite/db/match-records` leest ze:

- `readMatchRecord(db, matchId)` geeft de wedstrijdgegevens met de spelers en gebeurtenissen op volgorde van de klok (minuut, blessuretijd, dan `id`), of niets;
- `listSeasonRecords(db, season)` geeft de wedstrijden van een seizoen met de status van hun gegevens (`bezig`, `klaar` of leeg) en of ze tellen (`counted`);
- `listScheduledMatches(db, seizoen)` geeft de wedstrijden van een seizoen die nog `scheduled` zijn, een club hebben en geen wedstrijdgegevens: de wedstrijden met een Voorbeschouwing tot de aftrap;
- `mayHaveRecord(match, now)` zegt of een wedstrijd wedstrijdgegevens kan hebben: hij is gespeeld, of hij is nog `scheduled` en zijn dag (Nederlandse tijd) is gekomen, en `phaseOf(match, now)` zegt of zo'n wedstrijd `live` is (vanaf de aftrap, zonder aftrap vanaf de dag) of `upcoming`;
- `readPlayerRecordStats(db, season, competition?)` geeft per speler de optredens, basisplaatsen, invalbeurten, de keren dat hij werd gewisseld (`substitutedOff`), minuten, doelpunten, assists en kaarten uit de wedstrijdgegevens die tellen.
  Van een speler in een wissel zonder minuut, of met een rode kaart zonder minuut, kennen we de minuten van die wedstrijd niet.
  Die wedstrijd telt dan niet in `minutes` en `wholeMatches`, staat in `unknownMinutes`, en de doelpunten erin staan ook in `goalsInUnknownMinutes`.
  Wedstrijdgegevens tellen als de wedstrijd is gespeeld en ze precies elf basisspelers van ons hebben, `klaar` of `bezig` (`countsForPlayers` uit `@fansite/db/counted-records`, #2574).
  Een speler van de bank die niet inviel, heeft een rij met nullen, en een speler met een persoon heeft de delen van zijn naam (`personGivenName` en de twee andere).
- `findRecordGoalDifferences(db, season)` vergelijkt de doelpunten per speler uit de wedstrijdgegevens met die van `player_season_stats`, alleen voor een competitie waarvan elke gespeelde wedstrijd gegevens heeft die `klaar` zijn (#832).
  `compareRecordGoals` in `@fansite/db/player-stat-differences` bewaart elk verschil als een rij in `player_stat_differences` (#974).

De seed zet bij de eerste wedstrijd van de Eredivisie (`Speelronde 1`) verzonnen wedstrijdgegevens voor beide teams, die zonder fout of waarschuwing door de regels komen.
Een tweede set verzonnen gegevens hoort bij de bekerwedstrijd van de achtste finale: met verlenging, wissels en kaarten tot minuut 120 en een strafschoppenserie die we met 4–3 wonnen.
Vier spelers van ons staan er zonder rugnummer in, twee in de basis en twee op de bank, zoals in de oude opstellingen.
`readMatchRecord` geeft de schoten van de serie mee als `shootout`, en `listRecordedMatches` en `findRecordedMatch` ook, voor de pagina van de wedstrijd.
Die twee geven met `opponentPersons` ook de naam van de persoon van elke gekoppelde speler van de tegenstander, op het id van zijn regel in de wedstrijdgegevens.
Die twee geven ook een wedstrijd die nog `scheduled` is, als hij wedstrijdgegevens heeft (zie _Een wedstrijd die nog wordt gespeeld blijft "gepland", met een verslag dat `bezig` is_ in `docs/beslissingen/hosting-en-data/`).
De doelpunten van zo'n wedstrijd staan in `match_goals` en in de wedstrijdgegevens, maar de lijsten van de site lezen alleen de doelpunten van een gespeelde wedstrijd (`withGoals` in `queries.ts`).

## De tabel `reader_messages`

De berichten van de formulieren Help mee en Contact (#2579), voor de pagina Lezerspost in het beheer.
De site voegt ze toe (`apps/site/src/reader-messages.ts`), de redactie handelt ze af en de importer haalt een bericht een jaar na `sent_at` weg (`src/clean-up-reader-messages.ts`).
`form` is `help` of `contact`; `page_path` en `page_name` horen bij Help mee, `subject` en `link` bij Contact.
`name` en `email` zijn leeg als de bezoeker niets invulde.
`handled_at` is leeg zolang het bericht openstaat, en `note` is de notitie van de redactie (hoogstens 500 tekens).
De dumps en de kopie van acceptatie hebben de tabel zonder rijen.

## De tabel `articles`

De artikelen van onze eigen redactie (zie [`docs/artikelen.md`](../../docs/artikelen.md)).
Een artikel staat op `/redactie/<slug>` en het nieuwste als kaart op de homepage, zodra `published_at` een tijd heeft die niet na het moment van nu ligt.

| Kolom                      | Betekenis                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `slug`                     | Het adres: kleine letters, cijfers en enkele streepjes, hoogstens 80 tekens; uniek                                    |
| `title`, `intro`, `author` | De titel (120 tekens), de intro (300) en de naam bij het artikel (100)                                                |
| `body`                     | De tekst als Tiptap's JSON (zie `packages/shared/src/article-document.ts`); een `mediumtext`                          |
| `published_at`             | Leeg is een concept; een tijd in de toekomst telt als concept tot die tijd, in UTC                                    |
| `created_at`, `updated_at` | Wanneer het artikel is gemaakt en veranderd, in UTC; wie een artikel verandert, zet `updated_at` en `updated_by` zelf |
| `created_by`               | Het nummer van het account (`admin_users`), geen e-mailadres; een foreign key zonder cascade                          |
| `updated_by`               | Het account dat het artikel het laatst veranderde, ook bij publiceren en intrekken; verplicht                         |

De CHECK-constraint `articles_slug_format` weigert een adres met hoofdletters, een underscore of twee streepjes achter elkaar, in elke tool.
Is een tekst te lang voor een kolom, dan faalt de opdracht, zolang MariaDB op zijn standaardinstelling staat (strikt).
De server van de host staat niet op strikt: daar kapt hij de tekst af en geeft hij alleen een waarschuwing.
Een artikel verwijderen we niet: we trekken het in, door `published_at` leeg te maken.
`findPublishedArticle`, `findNewestArticle` en `listPublishedArticles` in `queries.ts` geven alleen wat gepubliceerd is.

## De tabel `article_versions`

Elke versie van de tekst van een artikel (zie [`docs/artikelen.md`](../../docs/artikelen.md), _Wat het beheer bewaart_).
Het beheer voegt een rij toe bij elke keer dat het een artikel maakt of de tekst verandert, in dezelfde transactie als de wijziging.

| Kolom                                      | Betekenis                                                                                    |
| ------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `article_id`                               | Het artikel; een foreign key zonder cascade                                                  |
| `version`                                  | 1, 2, 3 per artikel, aaneengesloten; de sleutel `(article_id, version)` is uniek             |
| `title`, `slug`, `intro`, `body`, `author` | De inhoud zoals hij toen was opgeslagen; de nieuwste versie is gelijk aan het artikel zelf   |
| `saved_at`                                 | Wanneer, in UTC                                                                              |
| `saved_by`                                 | Het nummer van het account (`admin_users`), geen e-mailadres; een foreign key zonder cascade |

Wat de tabel bewaart: de inhoud van elke opgeslagen versie, wie hem opsloeg en wanneer.
Wat ze niet bewaart: de publicatiestand (`published_at`), want publiceren en intrekken veranderen de tekst niet; die staan in het logboek (`article.publish` en `article.unpublish`).
Een artikel dat alleen met SQL is veranderd, heeft van die wijziging geen versie.

Alleen `recordVersion` in `apps/site/src/beheer/article-versions.ts` schrijft erin, en alleen met `INSERT`.
Geen enkele code wijzigt of verwijdert een rij, en `article-versions.test.ts` toetst dat in de broncode.
Het nummer van een nieuwe versie komt uit dezelfde opdracht die de rij toevoegt (het hoogste nummer plus één), terwijl de rij van het artikel vergrendeld is.
De unieke sleutel weigert een dubbel nummer als dat toch gebeurt.

Migratie `0013_add_article_versions` voegt `updated_by` toe (eerst leeg, gevuld uit `created_by`, dan verplicht) en zet voor elk artikel dat er al was een versie 1.
Elke opdracht ervan kan opnieuw draaien, want MariaDB kan een `ALTER TABLE` niet terugdraaien: stopt de migratie halverwege, dan maakt de volgende start hem af.

## Back-ups

`pnpm db:backup` en `pnpm db:restore <bestand>` maken een dump en zetten hem terug (`src/backup.ts`).
Op de host draait cron elke nacht hetzelfde, als `packages/db/backup.mjs` dat `assemble` maakt.
De dump bevat van `reader_messages`, `discussions`, `admin_sessions`, `admin_access_passes` en `admin_login_links` alleen de structuur, want die gegevens bewaren we niet 14 dagen (zie `docs/back-ups.md`).
Hoe het werkt, hoe je het op de host instelt, hoe je terugzet en wat het aan opslag kost, staat in [`docs/back-ups.md`](../../docs/back-ups.md).
`BACKUP_FOLDER`, `BACKUP_KEEP_DAYS`, `BACKUP_NIGHTLY`, `MYSQLDUMP_COMMAND` en `MYSQL_COMMAND` staan in `.env.example`.
Met `BACKUP_NIGHTLY=1`, dat alleen in de cronregel staat, is de dump de nachtelijke: alleen die telt in het dagrapport en voor de mail over een mislukte back-up.
De tests (`src/backup.test.ts`) geven de opdrachten kleine programma's in plaats van `mysqldump` en `mysql`, en hebben voor het terugzetten een MariaDB nodig.

`pnpm db:pull-acceptance` zet een kopie van de database van acceptatie in de lokale database `fansite_acc`, en `pnpm db:pull-production` die van productie in `fansite_prd` (`src/database-copy.ts`).
Alleen de projecteigenaar draait ze: het haalt over SSH de uitvoer van `backup.mjs export` op en laadt die direct, zonder bestand.
`src/export-plan.ts` zegt van elke tabel wat de export ermee doet: kopiëren, alleen de structuur, of welke kolom een verzonnen waarde krijgt.
Voeg je een tabel toe aan het schema, zet haar dan ook in die lijst; `src/export.test.ts` faalt anders.
Elke kopie heeft een tabel buiten het schema, `acceptance_copy` of `production_copy`, met de tijd van de dump en van het laden.
De instellingen `ACCEPTANCE_SSH_HOST`, `ACCEPTANCE_SSH_USER`, `ACCEPTANCE_SSH_KEY`, `ACCEPTANCE_APP_PATH`, `PRODUCTION_APP_PATH` en `ACCEPTANCE_SSH_PORT` staan in `.env.example`.
Hoe je de kopie maakt, bevraagt en de site erop start, staat in [`docs/back-ups.md`](../../docs/back-ups.md), onder _Een kopie van acceptatie op je eigen computer_ en _Een kopie van productie op je eigen computer_.

`src/refresh-acceptance-command.ts` zet op de host de gegevens van productie op acceptatie, zonder persoonsgegevens (`src/refresh-acceptance.ts`, #2543).
Op de host is het `packages/db/refresh-acceptance.mjs`, en de workflow `refresh-acceptance.yml` start het (zie _Acceptatie verversen met de gegevens van productie_ in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md)).
`src/load-export.ts` is het deel dat `database-copy.ts` en de verversing delen.

`src/clear-fans-command.ts` verwijdert de invoer van fans van acceptatie (`src/clear-fans-input.ts`, #2349).
Zonder vlag telt ze alleen, met `--remove` verwijdert ze in één transactie, en ze weigert tenzij `SITE_ENV` `acceptance` is.
Op de host is het `packages/db/clear-fans.mjs` dat `assemble` maakt, en de workflow `clear-fans.yml` start het (zie _De invoer van Fans verwijderen_ in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md)).
Een nieuwe tabel met een kolom `supporter_id` moet in de lijst van die opdracht of in de lijst van wat blijft; `src/clear-fans-input.test.ts` faalt anders.

## Het logboek van de import en `robots_txt`

Ook deze drie tabellen vult de importer.

`import_runs` heeft een rij per run van de import.

| Kolom         | Betekenis                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------ |
| `started_at`  | Het begin van de run, in UTC                                                               |
| `finished_at` | Het eind van de run, in UTC; leeg zolang hij bezig is, of als het proces halverwege stopte |
| `lock_taken`  | Of de run de lock bezet vond, en dus niets deed                                            |

`import_results` heeft per run een rij per feed.

| Kolom                                      | Betekenis                                                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `run_id`, `feed_id`                        | De run en de feed; de rij gaat weg met de run of de feed                                                      |
| `outcome`                                  | `imported`, `not-modified`, `blocked-by-robots`, `wait`, `postponed` of `error`                               |
| `added`, `updated`, `unchanged`, `skipped` | Het aantal nieuwe, bijgewerkte, ongewijzigde en overgeslagen berichten                                        |
| `relevant`, `doubtful`, `irrelevant`       | Hoeveel berichten van de feed het filter bij elke waarde vond; bij een feed zonder filter allemaal `relevant` |
| `reason`                                   | Waarom de feed faalde of wachtte (hoogstens 300 tekens); van de database alleen de code van de fout           |

De importer haalt runs weg die ouder zijn dan 30 dagen.

`robots_txt` bewaart per origin, zoals `https://www.lc.nl`, de regels van `robots.txt` die voor ons gelden.

| Kolom        | Betekenis                                                                          |
| ------------ | ---------------------------------------------------------------------------------- |
| `origin`     | Het schema, de host en de poort, uniek                                             |
| `rules`      | De regels voor `scHeerenveenFansite` of anders `*`, als JSON: `allow` en `pattern` |
| `fetched_at` | Wanneer de fetcher `robots.txt` las, in UTC; na 24 uur leest hij het opnieuw       |

## De wedstrijden en de stand

De importer vult deze vijf tabellen met de gegevens van de Nederlandse Wikipedia (zie de [README van de importer](../../apps/importer/README.md), _De wedstrijden en de stand_).
Ze gelden voor sc Heerenveen 1 (mannen).
Een seizoen begint op 1 juli en staat als `2026/27` in `season`; `seasonOf` en `seasonStart` in `@fansite/db/season` rekenen het uit.
Een rij van een eerder seizoen verandert of verdwijnt nooit.

`matches` heeft een rij per wedstrijd.

| Kolom                                      | Betekenis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `season`, `competition`                    | Het seizoen en de competitie: `Eredivisie`, `KNVB Beker`, `Play-offs Conference League`, `Europa League`, `Play-offs Europa League`, `Johan Cruijff Schaal` (2009), `Play-offs Champions League` (2008), en voor de oude wedstrijden `Eerste divisie`, `Champions League`, `Europacup II`, `UEFA Cup`, `Intertoto Cup` of `Play-offs UEFA Cup`, en `Nacompetitie` (1993)                                                                                                                                                       |
| `round`                                    | De ronde zoals Wikipedia die noemt, zoals `Speelronde 12` of `Eerste ronde`; uniek per seizoen en competitie                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `opponent`, `home`, `stadium`              | De tegenstander zoals Wikipedia hem schrijft, of de wedstrijd thuis is, en het stadion (kan ontbreken)                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `neutral`                                  | Gespeeld op neutraal terrein, zoals een bekerfinale (#1855): de wedstrijd telt dan bij geen van beide, thuis of uit. `home` blijft de volgorde van de clubs in de bron                                                                                                                                                                                                                                                                                                                                                         |
| `club_id`                                  | De tegenstander als club (zie _De tabellen `clubs` en `club_names`_); verplicht                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `status`                                   | `scheduled`, `played`, `postponed`, `cancelled` of `result_unknown` (gespeeld, maar niemand legde de uitslag vast)                                                                                                                                                                                                                                                                                                                                                                                                             |
| `goals_for`, `goals_against`               | De doelpunten van sc Heerenveen en van de tegenstander; alleen gevuld bij `played`                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `extra_time`                               | Of een gespeelde wedstrijd van de beker of de play-offs in verlenging ging; anders `false`                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `penalties_for`, `penalties_against`       | De strafschoppen van sc Heerenveen en van de tegenstander; leeg zonder strafschoppen, anders allebei gevuld                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `after_ninety_for`, `after_ninety_against` | De stand na 90 minuten bij een wedstrijd met verlenging, als de pagina hem geeft; anders allebei leeg                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `note`                                     | Een regel onder de wedstrijd, zoals over een gestaakte wedstrijd die later is uitgespeeld of over een vervanger van de scheidsrechter; anders leeg                                                                                                                                                                                                                                                                                                                                                                             |
| `attendance`, `referee`                    | Het aantal toeschouwers (0 is zonder publiek) en de volledige naam van de scheidsrechter; leeg als onbekend                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `referee_id`                               | De scheidsrechter als eigen gegeven (#2240), leeg zonder tekst; `referee` blijft de tekst van de bron (zie _De tabellen van de scheidsrechters_)                                                                                                                                                                                                                                                                                                                                                                               |
| `match_date`                               | De dag in Nederland, of de eerste dag als alleen een weekend bekend is                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `kickoff_at`                               | De aftrap in UTC; leeg zolang de tijd niet bekend is                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `date_text`                                | De datum zoals Wikipedia die geeft, zoals `12-14 februari 2027`; gevuld als er geen aftrap is                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `data_source`                              | De bron van de wedstrijd: `wikipedia` (standaard), `oude-fansite`, `redactie` (de redactie voegde hem toe) of `jubileumboek` (1990/91 tot en met 2019/20, uit het boek over 100 jaar sc Heerenveen); elke import leest, schrijft en haalt alleen weg waar de bron de zijne is, en geen import raakt een wedstrijd van de redactie, behalve de stap `jubileumboek`, die haar overneemt als het boek haar heeft; alleen die stap raakt een wedstrijd van het boek, en ze neemt ook wedstrijden van het archief en Wikipedia over |
| `previous_sources`                         | Waar een wedstrijd die het jubileumboek overnam eerder vandaan kwam: een of meer van `wikipedia`, `oude-fansite` en `redactie` (een `set`); leeg bij een wedstrijd die het boek toevoegde en bij elke andere (zie hieronder)                                                                                                                                                                                                                                                                                                   |
| `source_line`                              | Waar de redactie een wedstrijd van haalde, zoals `Leeuwarder Courant, 12 mei 2009`; verplicht bij de bron `redactie` (een check), en behouden als de stap `jubileumboek` zo'n wedstrijd overneemt; anders leeg                                                                                                                                                                                                                                                                                                                 |
| `result_set_at`                            | Sinds wanneer de uitslag zo staat, in UTC; de import vergelijkt dat met 24 uur                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

Negen CHECK-constraints houden de rijen heel:

- een uitslag hoort bij `played` en nergens anders, dus ook niet bij `result_unknown` (`matches_result_only_when_played`);
- een wedstrijd heeft een aftrap of een tekst voor de datum, behalve een wedstrijd van de oude fansite, die alleen een dag mag hebben (`matches_time_or_text`);
- verlenging hoort bij een gespeelde wedstrijd van elke competitie behalve de `Eredivisie` en de `Eerste divisie`, en nergens anders (`matches_extra_time_only_in_played_knockout`);
- strafschoppen komen in een paar (`matches_penalties_in_a_pair`);
- strafschoppen horen bij verlenging en een gelijke stand (`matches_penalties_after_level_extra_time`);
- de stand na 90 minuten komt in een paar (`matches_after_ninety_in_a_pair`);
- de stand na 90 minuten hoort bij verlenging en is niet hoger dan de eindstand, maar mag er gelijk aan zijn (`matches_after_ninety_within_extra_time`);
- het aantal toeschouwers is hoogstens 150.000 en hoort bij een gespeelde wedstrijd (`matches_attendance_in_range_when_played`);
- de scheidsrechter is nooit een lege tekst (`matches_referee_not_empty`).

`goals_for` en `goals_against` blijven de stand zoals Wikipedia die geeft, zonder de strafschoppen.

`match_book_originals` heeft per wedstrijd van het jubileumboek hoogstens één rij (`match_id` is de sleutel), en de rij verdwijnt met haar wedstrijd.
`original` is de wedstrijd zoals ze was voordat de stap `jubileumboek` haar voor het eerst wijzigde, als JSON: de rij van `matches`, de wedstrijdgegevens met beide ploegen en al hun gebeurtenissen, de doelpunten, `match_edits`, de kaarten in `match_unrecorded_cards` en de cijfers van fans.
Bij een wedstrijd die het boek toevoegde, staat er geen wedstrijd in.
In `bookPlayers` staan de rijen van `players` en de personen die de stap bij deze wedstrijd toevoegde; zonder die spelers is `original` bij een toegevoegde wedstrijd leeg.
`saved_at` is het moment, in UTC.
De tabel is privé: geen pagina en geen openbaar logboek leest haar.
`previous_sources` op `matches` volgt uit die eerdere toestand: de bron van de wedstrijd, die van haar wedstrijdgegevens en van de ruststand, en `redactie` als de redactie iets had ingevuld.

De wedstrijden van 1990 tot 2007 komen uit de database van de oude fansite (E7, #873).
Ze hebben `data_source = 'oude-fansite'`, de zes nieuwe competities en soms een dag zonder tijd.
De import van Wikipedia leest, wijzigt en haalt alleen de rijen weg met de bron `wikipedia`.
Staat een wedstrijd van Wikipedia op dezelfde sleutel (seizoen, competitie, ronde) als een rij van de oude fansite, dan slaat de import hem over en meldt dat.

`match_statistics` heeft per wedstrijd hoogstens één rij (`match_id` is de sleutel), met een bron en getallen vanuit sc Heerenveen (voor) en de tegenstander (tegen), en de rij verdwijnt met haar wedstrijd.
`source` is `Oude fansite` of `TheStatsAPI`, is verplicht en heeft geen standaardwaarde; een controle (`match_statistics_source_known`) laat geen andere bron toe.
De getallen heten `<getal>_for` en `<getal>_against`: `corners`, `offsides`, `fouls`, `possession` (heel getal, procent), `shots`, `shots_on_target`, `big_chances` en `expected_goals` (xG, twee decimalen).
Alle zestien zijn leeg toegestaan, en leeg betekent "niet bekend", nooit 0: een stand van TheStatsAPI kan het buitenspel of de xG missen.
De oude Fansite vulde alleen de hoekschoppen, het buitenspel en de overtredingen, en alleen als een van de zes boven 0 was, want 0-0-0 betekent in de oude database "niet bekend".
De migratie `0138_add_match_statistics_source_and_numbers` (#2344) zet `source` op de rijen die er waren op `Oude fansite`, laat hun getallen staan en kan opnieuw draaien.
`import:match-statistics` schrijft de rijen met de bron `TheStatsAPI` en vervangt alleen die.
Niets leest de tabel nog, en `structureOnlyTables` noemt haar niet, want niets anders bevat deze cijfers.

`match_goals` heeft een rij per doelpunt van een gespeelde wedstrijd.
De rijen horen bij hun wedstrijd (`match_id`) en verdwijnen met haar.

| Kolom              | Betekenis                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| `match_id`         | De wedstrijd                                                                                                 |
| `ours`             | Of het doelpunt voor sc Heerenveen is (`true`) of voor de tegenstander (`false`)                             |
| `minute`           | De minuut op de klok: 45 bij "45+1"; leeg als niemand hem weet, dan zonder blessuretijd                      |
| `stoppage_minutes` | De minuten blessuretijd erbij: 1 bij "45+1"; leeg in de gewone speeltijd                                     |
| `player`           | De naam zoals Wikipedia die toont, zoals `Van Bergen`                                                        |
| `player_id`        | De speler van ons in `players` die het doelpunt maakte; leeg als er geen is (zie hieronder)                  |
| `person_id`        | De persoon in `persons` van de pagina van het doelpunt; leeg zonder pagina of als hij nog niet is opgevraagd |
| `wikipedia_page`   | De pagina waar de naam naar linkt, zoals `Luca Oyen` voor `[[Luca Oyen\|Oyen]]`; leeg zonder link            |
| `own_goal`         | Of het een eigen doelpunt is; het telt voor de club die ervan profiteert, dus `ours` is die club             |
| `penalty`          | Of het een penalty was                                                                                       |

De goals van een club zijn even veel als haar `goals_for` of `goals_against`, maar de database dwingt dat niet af: de import controleert het en bewaart bij een verschil geen doelpuntenmakers (zie [de README van de importer](../../apps/importer/README.md)).
Een CHECK-constraint (`match_goals_not_own_goal_and_penalty`) houdt een doelpunt dat beide is buiten de deur.
`player_id` verwijst naar `players.id`, met `ON DELETE SET NULL`: wie een speler uit de tabel haalt, houdt zijn doelpunten, zonder koppeling.
Alleen een doelpunt van een speler van ons heeft een `player_id`: een doelpunt van sc Heerenveen dat geen eigen doelpunt is, en een eigen doelpunt dat bij de tegenstander staat.
Een doelpunt van een speler van de tegenstander, en een eigen doelpunt van een tegenstander, hebben er geen, en een doelpunt dat de importer niet kan koppelen ook niet.
De importer legt de koppeling (zie [de README van de importer](../../apps/importer/README.md)).
`person_id` verwijst naar `persons.id` (`ON DELETE SET NULL`) en hoort bij elk doelpunt met een pagina, ook dat van de tegenstander (zie _De tabellen `persons` en `person_pages`_).
De volgorde van `id` is de volgorde van de klok, want de import schrijft de rijen zo; `listSeasonMatches` sorteert op minuut, blessuretijd en `id`.

`standings` heeft een rij per club van de Eredivisie.
De sleutel is het seizoen met de plaats.

| Kolom                                           | Betekenis                                                                        |
| ----------------------------------------------- | -------------------------------------------------------------------------------- |
| `position`, `club`                              | De plaats en de naam van de club                                                 |
| `played`, `won`, `drawn`, `lost`                | Gespeeld, gewonnen, gelijk en verloren                                           |
| `goals_for`, `goals_against`, `goal_difference` | Doelpunten voor en tegen, en het doelsaldo (kan negatief zijn)                   |
| `points`                                        | De punten, na een aftrek als de club er een heeft                                |
| `points_deducted`                               | De punten die de club door een aftrek kwijt is (standaard 0)                     |
| `valid_on`                                      | De dag waarvoor de stand geldt: die van de laatste gespeelde competitiewedstrijd |

`group_standings` heeft de tabel van de groep van sc Heerenveen in een Europees toernooi (#1405): een rij per club, met `competition`, `group_name` (`Groep D`), de getallen van de pagina en de bron (`source_page`, `language` en `read_at`).
De club is een `club_id`, en leeg voor sc Heerenveen zelf, dat geen club van `clubs` is.
`listGroupStandings(db, seizoen)` geeft ze voor één seizoen.

`league_results` heeft een rij voor elke gespeelde competitiewedstrijd van elke club van de Eredivisie, uit de pagina met het programma.
De sleutel is het seizoen met de thuisclub en de uitclub.

| Kolom                      | Betekenis                                                                                       |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| `home_club`, `away_club`   | De namen van de clubs, geschreven zoals `standings.club` ze schrijft, zodat je ze kunt koppelen |
| `home_goals`, `away_goals` | De doelpunten van de thuisclub en van de uitclub                                                |
| `round`                    | Het nummer van de speelronde waaronder Wikipedia de wedstrijd noemt                             |
| `played_on`                | De dag van de wedstrijd, of de eerste dag als alleen een weekend bekend is                      |

Een wedstrijd zonder uitslag heeft geen rij, en de beker en de play-offs staan er niet in.
Een seizoen waarvan de pagina alleen de wedstrijden van sc Heerenveen heeft, heeft geen rijen.
De rijen van een seizoen worden in één keer vervangen, zoals de stand (zie de [README van de importer](../../apps/importer/README.md)).
De site leest ze met `listLeagueResults`, voor de stand over de laatste vijf wedstrijden op `/wedstrijden`.

`player_list_titles` bewaart de titels van de links op de pagina "Lijst van spelers van sc Heerenveen (mannen)" (`title`) met het tijdstip van de laatste lezing (`read_at`).
`country` is de landcode van de eerste vlag op de regel van de titel, of leeg (#1052).
De lijst heeft geen seizoenen: ze toetst alleen namen (`playerListReport`), en geen speler of naam komt eruit.
`wikipedia_pages` bewaart per gelezen pagina de `title`, de `kind` (`standings`, `programme`, `cup` en `playoffs` voor de wedstrijden, `europa-league` voor de pagina van de Engelse Wikipedia met de Europa League-wedstrijden van 2012/13, en `matches` voor een pagina met de wedstrijden van 1992/93 of 2007/08 tot en met 2009/10; `squad` voor de selectie), de `language` (de taal van de Wikipedia waar de pagina staat, `nl` of `en` voor een pagina met wedstrijden), de `version` (de `Last-Modified` van Wikipedia, want de ruwe tekst heeft geen versienummer) en `read_at`, het tijdstip van de laatste keer dat de pagina goed gelezen is.
Een pagina kan daarmee de bron noemen.
De sleutel is de `title` met de `kind`: een pagina die de import voor twee dingen leest, heeft twee rijen.
Zo heeft `Sc Heerenveen in het seizoen 2008/09 (mannen)` een rij `squad` voor de selectie en een rij `matches` voor de competitiewedstrijden.
`listWikipediaPages` geeft alleen de pagina's van de wedstrijden.

Een wijziging die de importer vasthoudt (een rij zonder `part`) beslist `decideChange` in `src/match-changes.ts`, zoals `decideConflict` een afwijking met de invoer van de redactie beslist: het beheer en het commando `import:changes` roepen allebei die functie aan, in één transactie met de regel in `audit_log`.
De module bewaart ook de typen en de code van een voorstel (`Proposal`, `updateMatch`, `storeGoals`).

`match_changes` bewaart de wijzigingen van een wedstrijd die de importer beoordeelde (zie de README van de importer, _Hoe betrouwbaar een wijziging is_).

| Kolom                               | Betekenis                                                                                                                                                                                                                                       |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `season`, `competition`, `round`    | De wedstrijd; blijft staan als de wedstrijd verdwijnt                                                                                                                                                                                           |
| `match_id`                          | De wedstrijd in `matches`; leeg als de wedstrijd weg is                                                                                                                                                                                         |
| `changed`                           | Wat er veranderde: `result`, `goals`, `date`, `opponent`, `stadium` of `removed`; bij een afwijking `uitslag`, `doelpunten` of `aftrap`                                                                                                         |
| `class`                             | `improvement`: een verbetering van kort geleden die de import overnam; `suspicious`: een wijziging die wacht                                                                                                                                    |
| `reason`                            | Waarom de wijziging niet gewoon nieuw is, in het Engels; bij een afwijking Nederlands: `wijkt af van de invoer van de redactie`; bij bewaarde doelpunten van de oude fansite: `de doelpunten van de oude fansite tellen niet op tot de uitslag` |
| `old_value`, `new_value`            | De wedstrijd en zijn doelpunten als één regel, vóór en na de wijziging; `new_value` is leeg bij een verdwenen wedstrijd; bij bewaarde doelpunten van de oude fansite de doelpunten die de wedstrijd had en de lijst van de bestanden            |
| `proposal`                          | De nieuwe wedstrijd en zijn doelpunten als JSON, zodat een mens de wijziging kan accepteren zonder Wikipedia; bij bewaarde doelpunten de lijst van de bestanden (`goals`) en de doelpunten die de wedstrijd had (`stored`)                      |
| `status`                            | `pending` (wacht), `accepted` of `rejected`                                                                                                                                                                                                     |
| `resolution`                        | Hoe het besluit viel: `applied`, `stood` (zeven dagen), `person`, `reverted` of `replaced`; leeg zolang het wacht                                                                                                                               |
| `part`                              | Bij een afwijking met de invoer van de redactie: `kickoff`, `result` of `goals`; ook `goals` bij bewaarde doelpunten van de oude fansite, die geen afwijking zijn; anders leeg                                                                  |
| `mailed_at`, `taken_over_mailed_at` | Wanneer de eigenaar en de redacteuren een mail kregen over de afwijking, en over de overname na zeven dagen; leeg tot een mail uit is                                                                                                           |
| `first_seen_at`, `last_seen_at`     | De eerste en de laatste run die deze nieuwe waarde zag, in UTC                                                                                                                                                                                  |
| `times_seen`                        | Het aantal runs dat deze nieuwe waarde zag                                                                                                                                                                                                      |
| `decided_at`                        | Wanneer de wijziging werd overgenomen of afgewezen, in UTC                                                                                                                                                                                      |

Een wijziging die niets bijzonders is (een nieuwe uitslag, een doelpunt erbij, een aanvangstijd) krijgt geen rij.
De rijen blijven staan: ze laten zien hoe vaak Wikipedia iets verdachts deed.

Een rij met een `part` en de `reason` `Wikipedia zegt iets anders dan de bron van de wedstrijd` of `de oude fansite zegt iets anders dan de bron van de wedstrijd` is een verschil tussen twee bronnen (#974).
`old_value` is dan het onderdeel zoals de wedstrijd het heeft, `new_value` wat de tweede bron zegt, en `proposal` dat onderdeel zoals de tweede bron het heeft.
Bij de gegevens heeft `proposal` ook die van de wedstrijd en de tweede bron naast elkaar (`compare`), voor een rij per gegeven (#2868).
Zo'n rij krijgt geen mail en wordt nooit vanzelf overgenomen: alleen een mens beslist (`keepSourceDifferences` en `readTakenOverParts` in `@fansite/db/source-differences`).

`match_imports` heeft per seizoen de gezondheid van de import: `last_success_at`, `last_outcome`, `failures_in_a_row`, `last_error`, `last_warning` en `retry_at`, de tijd waarvoor de import Wikipedia niet opnieuw vraagt.
Het zijn dezelfde velden als bij een feed.

`players` heeft een rij per speler van de selectie van sc Heerenveen 1 (mannen) en seizoen, van de Nederlandse Wikipedia.
De importer werkt de selectie van het lopende seizoen bij elke goede lezing bij en laat die van een eerder seizoen staan.
Hij vervangt haar niet, want de doelpunten in `match_goals` verwijzen naar de `id` van een speler: die blijft gelijk, ook als de speler de selectie verlaat.
Een naam komt in een seizoen één keer voor, en een pagina ook.

| Kolom                                        | Betekenis                                                                                                                                                                          |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `season`                                     | Het seizoen, zoals `2026/27`                                                                                                                                                       |
| `name`                                       | De naam zoals de tabel hem toont, zoals `Joost van Aken`                                                                                                                           |
| `position`                                   | `doelman`, `verdediger`, `middenvelder` of `aanvaller`                                                                                                                             |
| `shirt_number`                               | Het rugnummer, 1 tot en met 99; leeg bij een speler zonder nummer                                                                                                                  |
| `previous_shirt_number`, `shirt_number_from` | Het nummer dat de speler eerst droeg en de dag vanaf wanneer `shirt_number` geldt (#1076): allebei ingevuld of allebei leeg, alleen door de redactie, en de importer laat ze staan |
| `country`                                    | De landcode van de vlag in de tabel, zoals `NL`; leeg als de tabel er geen noemt                                                                                                   |
| `search_term`                                | De naam zonder de eerste voornaam, zoals `van Aken`: waarop de zoekpagina zoekt                                                                                                    |
| `wikipedia_page`                             | De pagina waar de tabel naar linkt, zoals `Luca Oyen` of `Pim Verbeek (voetballer, 1999)`; leeg zonder link                                                                        |
| `person_id`                                  | De persoon in `persons` van die pagina; leeg zonder pagina of als de pagina nog niet is opgevraagd (zie _De tabellen `persons` en `person_pages`_)                                 |
| `in_squad`                                   | Of de speler nu in de selectie staat; een speler die de tabel verliet, blijft staan met `false`                                                                                    |
| `removed_by_editors`                         | De redactie, of de opdracht `import:squad-list` met haar lijst, haalde de speler uit de selectie; geen import zet hem terug (#3041)                                                |
| `left_squad_at`                              | Het moment waarop hij de selectie verliet (UTC); leeg zolang hij erin staat                                                                                                        |

De migratie `0070_add_previous_shirt_number` voegt de twee kolommen en hun controles toe aan de rijen die er al zijn, die ze leeg houden.
Ze kan opnieuw draaien; de migratie zegt hoe je haar op de host terugdraait.

Er staat niets anders in: geen landnaam, leeftijd, contract of foto.
Het land is alleen de landcode van de vlag in de tabel; de nationaliteiten van Wikidata staan in `person_nationalities`.
De cijfers van een speler staan in `player_season_stats` (zie hieronder).
De zoekterm is een eigen kolom, zodat je hem voor één speler kunt verbeteren: de importer zet hem alleen bij een nieuwe speler.
De kolom `source` zegt uit welke lijst de rij komt (`playerSources` in `schema.ts`).
De laatste waarde, `redactie`, is een speler die de redactie in het beheer aan de selectie van een seizoen toevoegde (#1020).

De lijst met spelers op `/nieuws/zoeken` komt uit `listSquad` in `queries.ts`, de ene plek die bepaalt wie erin staat.
Alleen de rijen van het lopende seizoen horen erin, en alleen de spelers die in de selectie staan (`in_squad`): een speler die vertrok, blijft in de tabel voor zijn doelpunten en staat niet in de lijst.
De zoekpagina met de lijst van spelers (#107) moet dus `listSquad` gebruiken en geen eigen vraag naar `players` doen.
De pagina van de selectie geeft `findSquadPage`, voor de bronvermelding onder de lijst.

`squad_imports` heeft per seizoen de gezondheid van de import van de selectie, met dezelfde velden als `match_imports`.
`club_squad_players` heeft de huidige selectie van elke club die we dit seizoen treffen, zoals het artikel van de club op de Nederlandse Wikipedia haar noemt (#1541): de naam, het rugnummer en de positie als de tabel ze heeft, de persoon (leeg voor een speler zonder artikel) en wanneer de selectie voor het laatst werd gelezen.
`club_squad_imports` heeft per club de gezondheid van die import, met dezelfde velden als `squad_imports`.
De importer schrijft ze, en de voorbeschouwing toont er de oude bekenden uit in de kaart _Oude bekenden_ (#2586).
`squad_completeness` heeft per seizoen met spelers de kans dat de lijst de hele selectie is, het niveau, het aantal spelers, de beste bron, de som van de wedstrijden en de doelpunten van de tabel, de controles (JSON) en het moment van berekenen (#746).
De importer schrijft haar, de site leest haar; een seizoen zonder rij is `onbekend`.
`squad_complete_marks` heeft per seizoen dat de redactie als compleet markeerde wie dat deed (`marked_by`, leeg als het account weg is) en wanneer (`marked_at`, UTC) (#1675).
Alleen het beheer schrijft haar, en `storeCompleteness` leest haar.
De site toont alleen dat de markering er is (`markedComplete` van `findSquadCompleteness`), niet wie haar zette.
Selecties van Spelers leest met `listSquadCompleteness` het niveau van elk seizoen en met `listPersonSeasons` wie er in de selectie stond; de bron van elke rij is voor de bronvermelding.
De berekening van de kans telt alleen spelers die voor bezoekers bij het seizoen staan (`tookPart`, #3040).

`staff_functions` en `season_staff` bewaren de staf per seizoen (#3048), naast de periodes van de hoofdtrainers in `staff`.
`staff_functions` heeft per functie het enkelvoud, het meervoud, de plaats in de volgorde (`position`) en wie de functie maakte (`source`).
`season_staff` heeft per seizoen een regel voor elke naam in een functie, met de bron `jubileumboek` of `redactie`.
Een regel die de redactie weghaalt, blijft staan met `removed` en de bron `redactie`.
De migratie `0161_add_season_staff` maakt alleen de twee tabellen en kan opnieuw draaien.
De migratie `0162_add_staff_audit_actions` zet alleen `staff.add`, `staff.edit` en `staff.remove` erbij in `audit_log.action`, en kan ook opnieuw draaien (#3050).

`player_season_stats` heeft per speler, seizoen en competitie de optredens, doelpunten en assists uit de tabel van de selectie op de Nederlandse Wikipedia (bron en licentie als bij de selectie: CC BY-SA 4.0).
De importer schrijft de rijen in dezelfde run als de selectie (zie de [README van de importer](../../apps/importer/README.md), _De cijfers van een speler_).

| Kolom         | Betekenis                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------------- |
| `player_id`   | De speler in `players`; een foreign key met `ON DELETE CASCADE`, dus de rij gaat met haar speler                |
| `season`      | Het seizoen, zoals `2026/27`                                                                                    |
| `competition` | `Eredivisie` of `KNVB Beker`; het totaal heeft geen rij, wie het toont telt de rijen op                         |
| `appearances` | Het aantal wedstrijden dat de speler erbij was, ook als invaller: het zijn geen minuten en geen basisplaatsen   |
| `goals`       | Het aantal doelpunten                                                                                           |
| `table_goals` | Leeg, tot de redactie een ander aantal doelpunten overneemt: dan het aantal dat de tabel van Wikipedia had      |
| `assists`     | Het aantal assists                                                                                              |
| `updated_at`  | Het moment waarop de cijfers voor het laatst veranderden (UTC); een run met dezelfde cijfers laat het ongemoeid |

Een speler, een seizoen en een competitie komen samen één keer voor.
Een competitie waarvoor de tabel geen cijfers geeft (een lege cel) heeft geen rij, en een streepje is nul.
Een speler die de selectie verlaat, houdt zijn laatste cijfers, want de importer haalt geen rij weg.
De tabel wordt met de hand bijgehouden en loopt soms een speelronde achter.
De importer vergelijkt de doelpunten met die in `match_goals` en bewaart een verschil voor de redactie (zie `player_stat_differences` hieronder), maar verbetert zelf niets.

`player_stat_differences` bewaart een verschil tussen de doelpunten in deze tabel en die uit de wedstrijden of de wedstrijdgegevens, tot de redactie beslist (#974).

| Kolom                           | Betekenis                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------- |
| `player_id`                     | De speler in `players`; de rij gaat met haar speler                                                |
| `season`, `competition`         | Het seizoen en de competitie van de cijfers                                                        |
| `compared_with`                 | Waarmee de tabel is vergeleken: `matches` of `records`                                             |
| `table_goals`, `other_goals`    | Het aantal in de selectietabel, en het aantal uit de wedstrijden of de wedstrijdgegevens           |
| `status`                        | `pending` (wacht), `accepted` (het andere aantal overgenomen) of `rejected`                        |
| `resolution`                    | `person`, `reverted` (het verschil is weg) of `replaced` (andere aantallen); leeg zolang het wacht |
| `first_seen_at`, `last_seen_at` | De eerste en de laatste vergelijking die dit verschil zag, in UTC                                  |
| `decided_at`                    | Wanneer het verschil werd beslist of verviel, in UTC                                               |

`@fansite/db/player-stat-differences` heeft de code: `comparePlayerGoals` en `compareRecordGoals` vergelijken en bewaren, `decidePlayerStatDifference` beslist, en `listWaitingStatDifferences` en `countWaitingStatDifferences` lezen voor het beheer.
Hetzelfde verschil komt er één keer, en een verschil dat een mens afwees komt niet terug zolang beide aantallen gelijk blijven.

`players.editors_fields` zegt welke velden van een speler de redactie in het beheer zette (#1022): `name`, `shirt_number`, `position` en `wikipedia_page`, als een `SET` van MariaDB.
`name` telt sinds #1697 niet meer: de waarde blijft in de `SET` staan, maar de import houdt er niets voor tegen en het beheer toont geen afwijking over een naam.
De importer schrijft zo'n veld nooit.
Leest hij er een andere waarde voor, dan bewaart `player_field_differences` die tot de redactie beslist:

| Kolom                           | Betekenis                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `player_id`, `season`           | De speler en zijn seizoen; de rij gaat mee weg met de speler                                     |
| `field`                         | Het veld: `shirt_number`, `position` of `wikipedia_page` (`name` alleen in oude rijen)           |
| `editors_value`, `import_value` | Wat de speler heeft (leeg voor een veld dat de redactie leegliet), en wat de import las          |
| `status`                        | `pending` (wacht), `accepted` (de waarde van de import overgenomen) of `rejected`                |
| `resolution`                    | `person`, `reverted` (de afwijking is weg) of `replaced` (andere waarden); leeg zolang het wacht |
| `first_seen_at`, `last_seen_at` | De eerste en de laatste run die deze afwijking zag, in UTC                                       |
| `decided_at`                    | Wanneer de afwijking werd beslist of verviel, in UTC                                             |

`@fansite/db/player-field-differences` heeft de code: `holdEditorsFields` zegt wat de import mag schrijven en wat afwijkt, `keepPlayerFieldDifferences` bewaart, `decidePlayerFieldDifference` beslist, en `listWaitingFieldDifferences` en `countWaitingFieldDifferences` lezen voor het beheer.
Dezelfde afwijking komt er één keer, en een afwijking die een mens afwees komt niet terug zolang beide waarden gelijk blijven.
Niets wordt na een aantal dagen vanzelf overgenomen.

De seed zet verzonnen wedstrijden, een verzonnen stand, de uitslagen van alle clubs en de pagina's van Wikipedia waar ze naar verwijzen in het lopende seizoen (`madeUpMatches`, `madeUpTable`, `madeUpLeagueResults` en `madeUpWikipediaPages` in `src/seed.ts`), maar alleen als dat seizoen er nog geen wedstrijden of stand heeft.
De pagina's staan erbij, zodat de site de bronvermelding laat zien zoals met echte gegevens.
De seed zet ook vijf verzonnen wedstrijden van de oude fansite in oude seizoenen (`madeUpOldMatches`), met `data_source = 'oude-fansite'`, vier ervan zonder aftrap; ze komen erbij als de verzonnen wedstrijden van het lopende seizoen erin gaan, en niet als de database al wedstrijden van die bron heeft.
De import van de oude fansite haalt ze weg.
Ook een verzonnen selectie met verzonnen namen komt erin (`madeUpSquad` en `seedSquad`), alleen als het lopende seizoen nog geen spelers heeft: met alle posities, een naam met een voorvoegsel, een naam van één woord en een speler zonder rugnummer.
De goede lezing van de selectie vervangt de verzonnen selectie bij de eerste keer dat hij slaagt, en de lezing van de wedstrijden vervangt de verzonnen wedstrijden.
Een database met echte wedstrijden raakt de seed niet aan.
De verzonnen doelpunten verwijzen naar verzonnen spelers (`madeUpGoals` en `madeUpSquad`), met een speler die de selectie verliet en twee spelers met dezelfde achternaam (Testvoort), zodat de pagina's en de controles de gevallen van de koppeling hebben.
Elke verzonnen speler heeft ook een persoon met de naam in delen (`personsForMadeUpPlayers` in `seed.ts`), en zijn doelpunten verwijzen ernaar, zoals de import het doet.

### De tabel `match_announcements`

Een wedstrijd die al geloot is, maar nog twee mogelijke tegenstanders heeft (#1980).
Hij staat niet in `matches`, want een wedstrijd daar heeft een club (`club_id`).
Alleen de kaart Programma toont hem.
De importer vervangt de rijen van een seizoen bij elke geslaagde lezing (zie de [README van de importer](../../apps/importer/README.md), _Slaagt of mislukt_).

| Kolom                            | Betekenis                                                     |
| -------------------------------- | ------------------------------------------------------------- |
| `season`, `competition`, `round` | Zoals in `matches`; samen uniek                               |
| `opponent`                       | De tekst van Wikipedia, zoals "Excelsior '31 of N.E.C."       |
| `home`                           | Thuis of uit                                                  |
| `match_date`, `date_text`        | De eerste dag, en de datum zoals Wikipedia hem schrijft       |
| `kickoff_at`                     | De aftrap in UTC; leeg zonder tijd of bij meer dan één dag    |
| `stadium`                        | Het stadion van een thuiswedstrijd; leeg bij een uitwedstrijd |

### Welke naam we tonen

Een naam hoort bij de persoon (#1697).
`players.name`, `match_appearances.name`, `match_goals.player` en `club_squad_players.name` zijn de naam zoals de bron hem schreef; in de code heten ze `sourceName`.
`@fansite/db/shown-name` is de ene plek die zegt wat een pagina toont: de naam van de persoon van de regel, en zonder persoon of zonder naam die van de bron.

- `shownPlayerName`, `shownAppearanceName`, `shownGoalName` en `shownClubPlayerName` zijn de naam in een query.
- `shownSearchTerm` is de achternaam waarop een lijst sorteert: die van de persoon, en anders `players.search_term`.
- `readNamedPlayers` geeft de rijen van een selectie met beide namen, en `rowsByName` zoekt een rij op beide.

## De tabellen `clubs` en `club_names`

De clubs waartegen sc Heerenveen speelde, zodat elke tegenstander een vaste naam en een vast adres heeft.
Een club is één artikel op de Nederlandse Wikipedia, ook als Wikipedia hem in de wedstrijden op twee manieren schrijft en ook als een titel een doorverwijzing naar dat artikel is.
De gegevens komen van Wikipedia en vallen onder CC BY-SA 4.0, zoals de wedstrijden.

`clubs` heeft een rij per club.

| Kolom                 | Betekenis                                                                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `slug`                | De vaste naam in een adres: kleine letters, cijfers en enkele streepjes, hoogstens 80 tekens; uniek, en een nieuwe naam verandert hem niet                 |
| `name`                | De huidige naam: die van het nieuwste seizoen waarin we tegen de club speelden                                                                             |
| `wikipedia_page`      | De titel van het artikel, na de doorverwijzingen, zoals `Telstar (voetbalclub)`; uniek als hij er is, en leeg voor een club met alleen een naam            |
| `wikidata_id`         | Het Q-nummer van het item op Wikidata (#1264); uniek, en leeg voor een club zonder artikel of item                                                         |
| `country`             | De landcode in hoofdletters (twee letters, of `GB-WLS` voor een land van het Verenigd Koninkrijk), het land van nu; leeg als we het niet weten             |
| `country_source`      | `manual` (de redactie, de importer verandert het nooit) of `wikidata`; leeg zonder land                                                                    |
| `country_item_id`     | Het land van het item (`P17`) zoals Wikidata het gaf, ook als het niet in de lijst staat; verwijst naar `wikidata_items`                                   |
| `wikidata_read_at`    | Wanneer de importer het item las, in UTC; een gelezen club krijgt geen verzoek meer                                                                        |
| `stadiums_read_at`    | Wanneer de importer de thuisvelden (`P115`) van het item las, in UTC; een gelezen club krijgt geen verzoek meer (#1298)                                    |
| `home_grounds_source` | `manual` als de redactie de thuisvelden van de club zette, dan laat de importer ze staan; `wikidata` als de importer ze schreef; leeg als niemand ze zette |
| `colour_choice`       | De kleur die de redactie koos (#1677): `#rrggbb` of `none`; leeg, dan geldt de lijst in `src/club-colours.ts`. De importer schrijft hem niet               |
| `created_at`          | Wanneer de club is toegevoegd, in UTC                                                                                                                      |

De CHECK-constraint `clubs_slug_format` weigert een slug met hoofdletters, een underscore of twee streepjes achter elkaar, in elke tool.
`wikipedia_page` vergelijkt letter voor letter (de collatie is `utf8mb4_bin`), want `Go Ahead Eagles` en `Go ahead eagles` zijn twee pagina's.
`club_names` heeft de andere namen van een club, zoals Wikipedia ze in wedstrijden schrijft (`N.E.C.` bij `NEC`).
Het zijn `club_id` en `name`; een naam is uniek, want hij hoort bij één club, en de rij gaat weg met haar club.
De huidige naam staat er niet nog eens in.
`club_pages` heeft de titels die bij het artikel horen, de doorverwijzingen erbij (zie _De tabel `club_pages`_ hieronder).

`matches.club_id` verwijst naar de club van de tegenstander.
Een club met wedstrijden is niet te verwijderen (de verwijzing heeft geen cascade), en een wedstrijd zonder club bestaat niet.
`matches.opponent` blijft de naam zoals Wikipedia hem in die wedstrijd schrijft.

De migratie `0021_add_clubs` maakt van de verschillende waarden van `matches.opponent` een club (hoofdletters tellen niet mee), met een slug van de naam, en koppelt elke wedstrijd.
De slug heeft geen accenten, punten of apostrofs (`N.E.C.` geeft `nec`) en krijgt `-2`, `-3` erachter als een andere club hem al heeft.
`kies` is voorbehouden, want de site gebruikt `kies` zelf in een adres, zoals `/wedstrijden/resultaten/kies`; een club die zo heet, krijgt `kies-2`.
In een lege database doet de migratie niets.
Een club zonder artikel krijgt dat van de importer de eerstvolgende keer dat hij het seizoen leest.

De regels voor het vinden en maken van een club staan in `src/clubs.ts` (`@fansite/db/clubs`), en de importer gebruikt ze (zie de [README van de importer](../../apps/importer/README.md), _De clubs van de tegenstanders_).
`withClubs(db, rijen)` geeft wedstrijden zonder club hun club op naam, voor de seed en de tests.
De seed zet de verzonnen wedstrijden erin met verzonnen clubs.
Lezen de import de echte wedstrijden, dan verdwijnen de verzonnen wedstrijden maar blijven hun clubs staan; ze hebben geen wedstrijd meer, dus de queries tonen ze niet.

Vier queries in `queries.ts` zijn voor de pagina's van de tegenstanders:

- `listClubRecords(db, { competition, venue })` geeft de clubs met minstens één wedstrijd, van A tot Z op naam, met het aantal gespeelde, gewonnen, gelijkgespeelde en verloren wedstrijden en de doelpunten voor en tegen, en het land van de club als code (`country`, leeg voor een club zonder land).
  Met `venue` `home` of `away` tellen alleen de thuis- of de uitwedstrijden, en een wedstrijd op neutraal terrein telt bij geen van beide.
  Een wedstrijd telt als gewonnen, gelijk of verloren op de strafschoppen als die er waren, en anders op de doelpunten zoals Wikipedia ze geeft, dus een bekerwedstrijd die op strafschoppen is beslist, is gewonnen of verloren.
  De doelpunten voor en tegen blijven die van de stand na de verlenging.
  `firstPlayedSeason` is het oudste seizoen van de gespeelde wedstrijden die tellen, of leeg voor een club zonder gespeelde wedstrijd: daaraan ziet een pagina of ze een seizoen met 2 punten voor winst meetelt.
  Zonder `competition` tellen alle wedstrijden, met `competition: 'Eredivisie'` alleen die van de competitie, en een club die we alleen in de beker troffen staat er dan niet in.
  Een club met alleen wedstrijden die nog niet zijn gespeeld, staat erin met nullen.
- `findClubBySlug(db, slug)` geeft één club met zijn `id`, `slug`, `name`, `wikipediaPage` en de andere schrijfwijzen die Wikipedia gebruikt (`otherNames`, van A tot Z; het zijn geen naamswijzigingen), of niets voor een slug die niemand heeft.
- `listClubMatches(db, clubId, { competition })` geeft de wedstrijden tegen de club, de nieuwste eerst over alle seizoenen, ook de wedstrijden die nog niet gespeeld zijn.
  Bij elke wedstrijd staan het seizoen, de competitie, de ronde, de dag of de tekst voor de datum, de aftrap, thuis of uit, de uitslag, eventuele verlenging en strafschoppen, de stand na 90 minuten, de aantekening, het aantal toeschouwers (`attendance`, `null` als we het niet kennen, voor de kaart Toeschouwers tegen een club) en de doelpuntenmakers (`goals`, op volgorde van de klok, zoals bij `listSeasonMatches`).
  Met `competition` alleen die van de competitie.
- `listAllWikipediaPages(db)` geeft de pagina's van Wikipedia die de import voor de wedstrijden las, van alle seizoenen, het nieuwste seizoen eerst: het seizoen, de titel, het soort en het moment van lezen.
  Een pagina die over alle seizoenen telt, zoals de onderlinge resultaten, noemt ze allemaal als bron.

### De tabel `club_pages`

De titels van de artikelen op Wikipedia die bij een club horen: zijn eigen artikel, en elke titel die daar een doorverwijzing naartoe is.
Op de Nederlandse Wikipedia is `AZ Alkmaar` een doorverwijzing naar `AZ (voetbalclub)`, dus beide titels staan bij dezelfde club.
Zonder deze tabel leest de import `AZ Alkmaar` als een tweede artikel, en dus als een tweede club.

| Kolom     | Betekenis                                                                               |
| --------- | --------------------------------------------------------------------------------------- |
| `page`    | De titel, letter voor letter vergeleken (`utf8mb4_bin`) en de sleutel van de rij: uniek |
| `club_id` | De club van het artikel; de rij gaat weg met haar club                                  |

`clubs.wikipedia_page` is de titel van het echte artikel, na de doorverwijzingen, en staat ook in `club_pages`.
De importer vraagt Wikipedia per titel één keer of hij een doorverwijzing is, en onthoudt het antwoord hier: een titel in deze tabel kost geen verzoek meer.
De regels staan in de [README van de importer](../../apps/importer/README.md), _Een doorverwijzing is hetzelfde artikel_.
Vier functies in `@fansite/db/clubs` horen erbij:

- `knownClubPages(db)` geeft elke titel die een club als artikel heeft of die in de tabel staat;
- `rememberedClubArticles(db)` geeft elke titel in de tabel met het artikel van zijn club;
- `unrememberedClubPages(db)` geeft de titels van de artikelen van clubs die nog niet in de tabel staan;
- `repairClubPages(db, doorverwijzingen)` voegt clubs samen die op hetzelfde artikel uitkomen (zie hieronder).

De migratie `0036_add_club_pages` maakt de tabel leeg.
De importer vult hem aan het begin van de eerstvolgende run, voor elke club met een artikel, met één verzoek per titel.

### De tabellen `persons` en `person_pages`

Elke speler die een doelpunt maakte of in de selectie stond, van ons en van de tegenstander, is een persoon met een eigen `id` dat nooit verandert (#714).
Twee titels die op Wikipedia naar hetzelfde artikel verwijzen, zoals `Alfred Finnbogason` en `Alfreð Finnbogason`, zijn dezelfde persoon.
Een speler zonder artikel (een rode link) is ook een persoon, met de titel zoals hij staat.
Een persoon die de redactie in het beheer maakt voor een speler zonder artikel, heeft geen titel: alleen een naam (#1020).

| Kolom (`persons`)    | Betekenis                                                                                                                                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`                 | Het eigen nummer van de persoon                                                                                                                                                                                                      |
| `wikipedia_page`     | De titel van het artikel na de doorverwijzingen, met de toevoeging tussen haakjes als die er is (`Johnny Jansen (1975)`); uniek, letter voor letter vergeleken (`utf8mb4_bin`); leeg voor een persoon van de redactie zonder artikel |
| `name`               | De naam zoals de titel hem schrijft, zonder de toevoeging tussen haakjes (`Joost van Aken`); leeg tot de importer de naam leest                                                                                                      |
| `given_name`         | De voornamen (`Joost`); leeg voor een persoon met één naam (`Dinho`) en voor een persoon zonder naam                                                                                                                                 |
| `family_name_prefix` | Het voorvoegsel van de achternaam (`van`, `van der`); leeg zonder voorvoegsel                                                                                                                                                        |
| `family_name`        | De achternaam zonder voorvoegsel (`Aken`)                                                                                                                                                                                            |
| `name_source`        | Waar de naam vandaan komt: `sort_key` (de sorteersleutel van het artikel), `guess` (de import raadde), `manual` (de lijst `personNames`) of `redactie` (ingevuld in het beheer); leeg zolang er geen naam is                         |

| Kolom (`person_pages`) | Betekenis                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| `page`                 | Een titel die bij het artikel hoort, de titel van het artikel zelf ook; de sleutel van de rij: uniek |
| `person_id`            | De persoon van het artikel; de rij gaat weg met haar persoon                                         |

`match_goals.person_id` en `players.person_id` verwijzen naar `persons` (`ON DELETE SET NULL`, leeg toegestaan).
`match_goals.wikipedia_page` blijft de titel zoals de wedstrijdpagina hem schrijft, en de rijen van `players` blijven één per speler en seizoen.
Een andere speler en seizoen kunnen dus dezelfde persoon hebben: dat is wat de pagina's Spelers en Cijfers straks over seizoenen heen laat tellen (#716).

De importer vraagt Wikipedia per titel één keer of hij een doorverwijzing is, en onthoudt het antwoord in `person_pages`: een titel in die tabel kost geen verzoek meer.
De regels staan in de [README van de importer](../../apps/importer/README.md), _De personen van de doelpuntenmakers_.
Drie functies in `@fansite/db/persons` horen erbij:

- `createPersonBook(db, { aliases, redirects })` geeft `resolve(titel)`, dat het `id` van de persoon van een titel geeft, de persoon en de titels erbij maakt als ze er niet zijn, en null geeft voor een titel waarover de importer geen antwoord had;
- `knownPersonPages(db)` geeft elke titel in `person_pages`;
- `rememberedPersonArticles(db)` geeft elke titel in `person_pages` met het artikel van zijn persoon.

De voornaam, het voorvoegsel en de achternaam geven samen `name`, met een spatie ertussen waar iets staat (#715).
De regels voor het lezen van de naam staan in de [README van de importer](../../apps/importer/README.md), _De namen van de personen_.
`personNamesBySource`, `storePersonNames` en `countPersonNames` in `@fansite/db/persons` horen erbij.

Het beheer maakt en vindt een persoon met vier functies uit hetzelfde bestand (#1020):

- `findOrAddEditorsPerson(db, { name, page })` geeft de persoon van een titel, gevonden of gemaakt door `createPersonBook`, of maakt zonder titel een persoon met alleen een naam.
  Een persoon die ze maakt, en een persoon van de titel die nog geen naam had, krijgt de naam met de bron `redactie`.
- `givePersonPage(db, personId, page)` geeft een persoon zonder titel de titel van zijn artikel, en zet die in `person_pages`.
- `@fansite/db/unavailable-marks` bewaart een gat dat de redactie markeerde als niet beschikbaar (`unavailable_marks`, #1308): `markUnavailable`, `renewMark` en `unmark` schrijven `gap.mark`, `gap.renew` en `gap.unmark` in het logboek, en `clearFilledMarks` haalt de markeringen weg van velden die een waarde kregen (de import en het formulier van een persoon roepen het aan, in de transactie van de wijziging).
  De migratie `0085_add_unavailable_marks` maakt de tabel en de drie acties, en kan opnieuw draaien.
- `setEditorsName(db, personId, name)` zet de naam die de redactie invulde op een persoon, met de bron `redactie`.
- `joinNameParts(name)` maakt van de delen van een naam de hele naam.

Een persoon zonder titel komt niet voor in wat de importer per titel leest: `createPersonBook`, `personNamesBySource`, `personsToRead` en `similarPersons` slaan hem over.
De importer vraagt Wikidata dus nooit naar hem.

De migratie `0040_add_persons` voegt alleen toe en maakt de tabellen en de kolommen leeg; de importer vult ze bij zijn volgende run.
De migratie `0041_add_person_names` voegt de vijf kolommen van de naam toe, ook leeg; terugdraaien kan door ze weg te halen.
De migratie `0061_add_players_of_the_editors` laat `persons.wikipedia_page` leeg toe, en zet `redactie` in de lijsten van `players.source`, `squad_completeness.best_source` en `persons.name_source`, en drie acties in die van `audit_log.action` (#1020).
Ze verruimt alleen en kan opnieuw draaien; hoe je haar terugdraait, staat bovenaan het bestand.
De migratie `0062_add_editors_fields_of_players` voegt `players.editors_fields` en de tabel `player_field_differences` toe, en twee acties in de lijst van `audit_log.action` (#1022).
Ze zet `editors_fields` voor wat de redactie sinds #1020 deed: bij een speler met de bron `redactie` de naam en elk gevuld veld, en bij een aangepaste speler de velden die de regels `player.edit` van het logboek noemen.
Ze kan opnieuw draaien; hoe je haar terugdraait, staat bovenaan het bestand.
Terugdraaien op de host kan zonder gegevens te verliezen: haal de foreign keys `match_goals_person_id_persons_id_fk` en `players_person_id_persons_id_fk` weg, dan de kolommen `person_id` van `match_goals` en `players`, en dan `person_pages` en `persons`.

### De tabel `person_spellings`

Andere spellingen van de naam van een persoon die bronnen gebruiken (#2398), een rij per persoon en spelling: `name` zoals de redacteur haar typte en `name_key`, wat `nameKey` ervan maakt.
`removed_at` is leeg zolang de spelling in gebruik is; een weggehaalde spelling maakt geen nieuwe koppeling.
`@fansite/db/person-spellings` leest ze voor de import, en bij samenvoegen verhuizen ze mee.
De rijen gaan weg met hun persoon.

### De adressen van de pagina's van spelers

Elke persoon met een rij in `players` heeft een pagina op `/spelers/<slug>` (#1079).
`persons.slug` is de naam in het adres van nu, en de tabel `person_slugs` bewaart elke naam die hij ooit had, die van nu erbij:

| Kolom (`person_slugs`) | Betekenis                                                                 |
| ---------------------- | ------------------------------------------------------------------------- |
| `slug`                 | Een naam in het adres, zoals `jan-de-vries`; de sleutel van de rij: uniek |
| `person_id`            | De persoon van die naam; de rij gaat weg met haar persoon                 |

`@fansite/db/person-slugs` heeft de functies:

- `updatePlayerAddresses(db)` geeft elke persoon met een rij in `players` de naam van zijn naam, en bewaart hem; ze doet niets als alles klopt.
  De site roept haar aan als hij start (`prepareDatabase` met `addresses: true`), de importer na elke import van elk uur, en het beheer na een speler die erbij komt, verandert of samengaat.
- `findPlayerBySlug(db, slug)` geeft de persoon van een naam van nu of van vroeger, met zijn naam van nu, of niets voor een persoon zonder rij in `players`.
- `playerSlugs(db)` geeft de namen van nu, voor de sitemap.
- `searchPlayers(db, { words })` zoekt de personen met een `slug` waarvan elk woord een deel is van de naam van nu of van een oude naam (#1130), op achternaam en dan voornaam, allemaal (of de eerste `limit`) met hun linie en seizoenen, en hoeveel het er in totaal zijn.
  De woorden gaan door `foldLetters` en worden geschreven zoals een adres, met streepjes als scheiding; een `đ` zoekt als `dj` en als `d`.
  `%`, `_` en `|` zoeken zichzelf, en er is geen index: `LIKE` op de lijst van personen.
- `reservedPlayerSlugs` zijn de adressen onder `/spelers` die een pagina van zichzelf zijn (`cijfers`, `doelpunten`, `historie`, `kies`, `overzicht`, `selecties`, `speeltijd` en `zoeken`), zodat geen persoon ze als naam krijgt.

Bij het samenvoegen gaan de namen van de persoon die verdwijnt mee naar de persoon die blijft (`mergePersonInto`).
De regels staan in `docs/beslissingen/site/`, onder _De namen in het adres van een speler staan in een eigen tabel, en één functie houdt ze bij_.
De migratie `0069_add_person_slugs` voegt alleen toe en kan opnieuw draaien; hoe je haar terugdraait, staat bovenaan het bestand.

### De gegevens van Wikidata

De importer leest van elke persoon wat Wikidata weet (#898; de regels staan in de [README van de importer](../../apps/importer/README.md), _De gegevens van de personen uit Wikidata_).
`persons` heeft er acht kolommen voor, die leeg zijn tot de persoon is gelezen, en drie voor een sterfdatum (#1147, hieronder):

| Kolom (`persons`)      | Betekenis                                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `wikidata_id`          | Het Q-nummer van het item (`Q15943430`); uniek, leeg toegestaan                                                                                       |
| `wikipedia_page_id`    | Het nummer van het Nederlandse artikel                                                                                                                |
| `birth_date`           | De geboortedatum; bij een maand of een jaar de eerste van die maand of van dat jaar                                                                   |
| `birth_date_precision` | `day`, `month` of `year`                                                                                                                              |
| `birth_place_id`       | Het Q-nummer van de geboorteplaats, in `wikidata_items`                                                                                               |
| `line`                 | De linie: `doelman`, `verdediger`, `middenvelder` of `aanvaller` (dezelfde lijst als `playerPositions`)                                               |
| `line_source`          | Waar de linie vandaan komt: `manual` (het beheer of de lijst `personLines`), `wikidata`, `old-site` (de oude fansite) of `squad` (de selectielijsten) |
| `wikidata_read_at`     | Het moment waarop de importer de persoon las; leeg voor een persoon die nog niet is gelezen of wiens verzoek mislukte                                 |

De sterfdatum (#1147, migratie `0071_add_death_date_to_persons`) heeft drie kolommen, leeg voor een persoon zonder:

| Kolom (`persons`)      | Betekenis                                                                                                              |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `death_date`           | De sterfdatum van Wikidata (`P570`), of het eerste van het jaar dat de redactie invulde; zoals `birth_date`            |
| `death_date_precision` | `day`, `month` of `year`                                                                                               |
| `death_date_source`    | `wikidata`, of `manual` voor een jaar van de redactie, dat de importer nooit vervangt; leeg maken geeft Wikidata terug |

`personsToRead(db, limit, rereadBefore)` geeft eerst de personen die nog nooit zijn gelezen en dan die zonder sterfdatum wiens laatste lezing op of voor `rereadBefore` ligt, de oudste eerst.
De site toont alleen het jaar.

Een geboortedatum van een levende speler is een persoonsgegeven.
Hij blijft in de database, en de site toont hem pas na een eigen besluit.

Een persoon heeft ook een land (#1051, migratie `0065_add_country_of_persons`):

| Kolom (`persons`) | Betekenis                                                                                                                                                                                                                                                                                                            |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `country`         | De landcode in hoofdletters (`NL`, of `GB-WLS`); leeg voor een persoon van wie we het land niet kennen                                                                                                                                                                                                               |
| `country_source`  | Waar het land vandaan komt, van sterk naar zwak: `manual` (het beheer), `wikidata-sport` (het ene land waarvoor hij sport), `wikidata-birth` (het geboorteland), `wikidata` (de eerste nationaliteit), `list` (de lijst van spelers), `old-site` (de oude fansite) of `squad` (de selectielijsten); leeg zonder land |

De linie en het land van een persoon zijn de standaard voor elk seizoen.
Een rij van een seizoen kan afwijken in de positie: `players.position` gaat op de pagina van dat seizoen voor (`listSeasonPlayers`).
Het land is dat van de persoon, in elk seizoen; `players.country` toont de site alleen voor een rij zonder persoon of met een persoon zonder land (#1287).
De importer kiest het land uit Wikidata in drie stappen (#1289, migratie `0080_add_country_for_sport_and_birth`): het land waarvoor hij sport, het geboorteland en de eerste nationaliteit; `list`, `squad` en `old-site` komen uit de bronnen van #1052.
Daarnaast bewaart hij die twee feiten zelf, los van het land dat de site toont:

| Waar                            | Betekenis                                                                                                                                                 |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `person_sport_countries`        | De landen waarvoor hij sport (`P1532`), in de volgorde van Wikidata (`position` telt vanaf 0); verwijst naar `wikidata_items`, en gaat weg met de persoon |
| `persons.birth_country_id`      | Het land van zijn geboorteplaats (`P17` van de plaats); verwijst naar `wikidata_items`, leeg als we het niet kennen                                       |
| `wikidata_place_countries`      | Per geboorteplaats het land (`country_id`, of leeg zonder land), zodat de importer een plaats één keer vraagt                                             |
| `persons.country_facts_read_at` | Wanneer die twee feiten voor de persoon zijn opgeslagen; leeg voor wie `import:country-facts` nog niet las                                                |

De migraties voegen alleen kolommen en tabellen toe, veranderen geen rij en kunnen opnieuw draaien; hoe je ze terugdraait, staat bovenaan het bestand.
De migratie van #1289 zet de nieuwe waarden van `country_source` achteraan de lijst, dus een rij met `wikidata` blijft de eerste nationaliteit zeggen.
De codes die mogen, staan in `@fansite/shared/countries` (`countryCodes`): de 249 codes van ISO 3166-1, `XK` voor Kosovo en de codes van ISO 3166-2 van de vier landen van het Verenigd Koninkrijk (`GB-ENG`, `GB-NIR`, `GB-SCT` en `GB-WLS`, #1277).
De kolommen `country` van `clubs`, `persons`, `players` en `player_list_titles` zijn daarom `varchar(6)` (migratie `0078_widen_country_codes`, die alleen verbreedt, geen rij verandert en opnieuw kan draaien).

Drie tabellen horen erbij:

- `wikidata_items` heeft het Q-nummer (`id`) en het Nederlandse label, anders het Engelse (`label`), van een land, een plaats of een positie.
  De importer vraagt een Q-nummer dat hier staat nooit nog eens op.
- `wikidata_places` heeft het Q-nummer van een item (`id`) en de Q-nummers van zijn hoofdkantoor en de plaatsen waarin het ligt (`parent_ids`, gescheiden door komma's, leeg zonder plaatsen): wat de importer volgde van een club van het Verenigd Koninkrijk naar zijn land (#1278, migratie `0079_add_wikidata_places`, die alleen een tabel toevoegt en opnieuw kan draaien).
- `person_nationalities` en `person_positions` hebben `person_id`, `item_id` (een Q-nummer in `wikidata_items`) en `position`, de volgorde van Wikidata, vanaf 0.
  De sleutel is `person_id` met `position`, een persoon heeft een Q-nummer hoogstens één keer, en de rijen gaan weg met hun persoon.

Functies in `@fansite/db/persons` voor de importer: `personsToRead`, `rememberWikidataId`, `storePersonData`, `storeWikidataLabel`, `knownWikidataLabels`, `personsByWikidataId`, `squadLines`, `applyManualLines`, `refreshPersonLines`, `refreshPersonCountries` en `countPersonData`.
Voor het beheer is er `setEditorsPersonFacts`, dat de linie en het land van een persoon zet met de bron `manual`, of weghaalt.
De werklijst van het beheer (`/beheer/spelers/kwaliteit/personen/snel`, #1053) gebruikt het ook, en schrijft dan `person.edit` in het logboek.
De migratie `0067_add_person_edit_action` voegt die actie toe aan de lijst van `audit_log.action`.
Het land van een club (#1265) zetten de redactie op de pagina van de club (`/beheer/clubs/<club>`) en op de werklijst `/beheer/clubs/kwaliteit`, met de bron `manual`; dat schrijft `club.edit` in het logboek, en de migratie `0077_add_club_edit_action` voegt die actie toe.

`@fansite/db/person-merge` voegt twee personen samen, voor de importer en voor het beheer.
`mergePersonInto` zet alles wat naar de ene persoon wijst naar de andere, onthoudt zijn titel in `person_pages` en maakt van twee rijen in één seizoen één rij (`mergePlayerInto`).
`mergedPersonValues` is de ene regel voor wat de persoon die blijft daarna heeft: een waarde van de redactie gaat voor, dan die van de persoon die blijft, en wat hij mist komt van de andere.
Dat geldt ook voor de titel: blijft een persoon zonder Wikipedia-pagina, dan krijgt hij de pagina van de andere.
`planPersonMerge` rekent vooraf uit wat een samenvoeging doet en verandert niets; de bevestigingspagina van het beheer toont het (#977).
`mergeChosenPersons` voegt twee personen samen die de redactie koos en schrijft `person.merge` in het logboek, in één transactie.
De migratie `0068_add_person_merge_action` voegt die actie toe aan de lijst van `audit_log.action`.
De migratie `0052_add_wikidata_to_persons` voegt alleen toe en kan opnieuw draaien.
De migratie `0071_add_death_date_to_persons` doet dat ook; terugdraaien kan met `ALTER TABLE persons DROP COLUMN death_date_source, DROP COLUMN death_date_precision, DROP COLUMN death_date`.
Terugdraaien op de host: haal de foreign key `persons_birth_place_id_wikidata_items_id_fk`, de index `persons_wikidata_id_unique` en de acht kolommen weg, dan `person_nationalities`, `person_positions` en `wikidata_items`.
De importer leest de personen dan opnieuw.

### De tabel `opponent_name_searches`

De importer zoekt spelers van de tegenstander zonder persoon op Wikipedia (#1678, zie de [README van de importer](../../apps/importer/README.md), _Spelers van tegenstanders zoeken op Wikipedia_).
Een rij zegt wanneer hij voor een `name` (byte voor byte vergeleken), `club_id` en `season` zocht (`searched_at`, UTC); die drie zijn de sleutel.
De rijen gaan weg met hun club.
`opponentNamesToSearch`, `findOrAddOpponentPerson`, `giveRowsPerson` en `rememberOpponentSearch` in `@fansite/db/opponent-persons` lezen en schrijven voor die stap.

### Zoeken in wedstrijden

`match-search.ts` (`@fansite/db/match-search`) heeft de twee vragen van `/wedstrijden/zoeken` (#1150).
`listSearchableMatches` geeft elke gespeelde wedstrijd met de naam en de adresnaam van zijn club, van oud naar nieuw, en met de naam die de club op de dag van de wedstrijd had in `opponent` (zie _De tabel `club_name_periods`_); de pagina filtert en telt ze in het geheugen.
`referee` is de naam van de scheidsrechter uit `referees`, met `refereeFamilyName` om op te sorteren, en allebei `null` als de wedstrijd geen scheidsrechter heeft (#1227, #2241).
`listSeasonMatches` en `listAllMatches` geven dezelfde twee velden (`withRefereeName` in `@fansite/db/referees`).
De drie geven ook `refereeGivenName`, het deel van `referee` dat de voornaam is, en `refereeCountry`, de landcode (#2243).
`listScorerMatchIds` geeft de wedstrijden waarin een speler van ons scoorde, met de woorden gezocht zoals `searchPlayers` doet (dus ook onder een oude naam).
Een eigen doelpunt telt niet voor de speler, en een doelpunt dat niet aan een speler is gekoppeld vindt niemand.

### De tabel `club_name_periods`

De namen die een club droeg, met een start en een toelichting, die de redactie bijhoudt in het beheer (zie _De namen van een club_ in de [README van de site](../../apps/site/README.md)).
De lijst is alleen voor de weergave: de pagina van de club zegt "Eerder" uit deze lijst, en de lijsten met wedstrijden tonen de naam van het seizoen.
De importer bepaalt de naam in de kop en de slug, en vindt een hernoemde club via `club_names`, waar elke naam van de lijst bij het opslaan ook in komt.
De migratie `0039_add_club_name_periods` maakt de tabel leeg.
De lijsten van de clubs die van naam veranderden komen uit een stap erna, `migrateClubNamePeriods` (#1968), die `prepareDatabase` en `pnpm db:migrate` draaien:

- `clubNameHistory` in `@fansite/db/club-name-history` is de vaste tabel: 14 clubs, elk met zijn adres en zijn namen in volgorde, met een start als seizoen of als dag.
  De namen en de starts komen uit het artikel van elke club op nl.wikipedia.
  FC Emmen staat er niet in, want het artikel noemt alleen jaren.
- `fillClubNamePeriods(db)` geeft elke club uit de tabel die bestaat een lijst, en zet de namen die `club_names` nog niet kent daar bij, zoals opslaan in het beheer doet.
  Een club met een lijst slaat hij over, en ook een club waarvan een redacteur een lijst opsloeg of weghaalde (`club-name.save` of `club-name.reset` in het logboek): een lijst die de redactie weghaalde, komt niet terug.
  Hoort een naam van de tabel bij een andere club, dan slaat hij die hele club over en schrijft hij één regel met de naam en de andere club.
  Hij schrijft niets in het logboek, verandert geen naam, adres of club en kan opnieuw draaien: de tweede keer schrijft hij niets.
  Elke club is één transactie.

De kolommen en de controles in de tabel zijn die van `stadium_names` (`stadium_id` in plaats van `club_id`, `club_id`, `position`, `name` van 1 tot 100 tekens, `start_season`, `start_day`, `note` van hoogstens 200 tekens).
Zes functies in `@fansite/db/club-name-periods` horen erbij:

- `listClubNamePeriods(db, clubId)` geeft de lijst van een club in volgorde, en `listClubsWithNamePeriods(db)` de nummers van de clubs die er een hebben;
- `replaceClubNamePeriods(db, userId, clubId, lines)` vervangt de lijst van een club, zet de namen die `club_names` nog niet kent daar bij en schrijft `club-name.save` in het logboek, in één transactie;
  hoort een naam bij een andere club (zijn naam in de kop of een andere naam, zonder verschil in hoofdletters, accenten en leestekens), dan geeft hij de namen die botsen terug en slaat niets op;
- `removeClubNamePeriods(db, userId, clubId)` haalt de lijst weg en schrijft `club-name.reset`; een club zonder lijst verandert niets en laat geen regel achter, en `club_names` blijft zoals het was;
- `nameOnDay(lines, day)` geeft de naam die op een dag gold (een seizoen telt als 1 juli, een dag als die dag), of niets voor een dag vóór de eerste start;
- `listClubsWithNames(db)` geeft elke club met een lijst met zijn namen (de naam in de kop, `club_names`, de lijst en de tegenstander van zijn wedstrijden), zodat de site de rij van een tabel bij zijn club kan zoeken;
- `withSeasonNames(db, rows)` geeft wedstrijden de naam van hun dag in `opponent`, en laat een club zonder lijst, of zonder naam voor die dag, met de schrijfwijze van Wikipedia.
  `listSeasonMatches`, `listClubMatches` en `listSearchableMatches` gebruiken dat, zodat elke pagina en de zoekresultaten de naam van het seizoen krijgen.
  `clubName` in `listSearchableMatches` blijft de naam van nu, want het filter op club kiest een club over alle seizoenen.
  De schermen voor wedstrijden in het beheer lezen `matches.opponent` zelf en tonen de schrijfwijze van Wikipedia.

Het logboek krijgt het nummer van de club en de aantallen, en nooit de tekst van een toelichting.
De dump van `pnpm db:backup` neemt de tabel mee met haar rijen.

### De tabellen van de stadions

Een stadion is het veld zelf (#1297, de beslissingen staan in `hosting-en-data/`).
De tabel `club_stadiums` is weg (#1301): de kaart op de pagina van een club leest de velden en namen uit deze tabellen.

| Tabel                | Betekenis                                                                                                                                                                                          |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stadiums`           | Het veld: `wikidata_id` (uniek, mag leeg), `place`, `latitude` en `longitude` (samen, of allebei leeg), `place_source` (`manual` of `wikidata`), `street` en `postcode`                            |
| `unavailable_marks`  | Een gat dat de redactie markeerde als niet beschikbaar: `subject` (`person`), `subject_id`, `field` (`wikipedia` of `geboren`), `checked_on` en `user_id`; hoogstens één rij per onderwerp en veld |
| `stadium_names`      | De namen van een stadion in volgorde (`position` vanaf 0), met `start_season` of `start_day`, en een toelichting; alleen de eerste naam mag zonder start; rij gaat met stadion                     |
| `club_home_grounds`  | De velden van een club in volgorde, met dezelfde start; `club_id` is leeg voor sc Heerenveen; `ON DELETE RESTRICT` op het stadion                                                                  |
| `matches.stadium_id` | Het stadion van een wedstrijd, leeg als er geen zeker stadion is; `matches.stadium` blijft de tekst van de bron                                                                                    |

De migratie `0081_add_stadiums` maakt de tabellen en de kolom leeg.
De stadions zelf komen uit een stap erna, `migrateStadiums`, die `prepareDatabase` en `pnpm db:migrate` draaien:

- `seedStadiums(db)` maakt de twee stadions van sc Heerenveen en een stadion voor elke naam in de wedstrijden (spelling en hernoemingen samengevoegd, zie `renamedStadiums`), en de thuisvelden van de clubs die de meeste uitwedstrijden op een veld speelden.
  Het doet niets zodra er een stadion is.
  De start van een naam of een veld na het eerste is de eerste wedstrijd in onze gegevens, en de toelichting zegt dat; de redactie kan hem verbeteren.
- `linkMatchesToStadiums(db)` koppelt de wedstrijden met een stadiontekst en zonder stadion, met `findStadium`, en geeft terug hoeveel er gekoppeld zijn en hoeveel niet.
  Een wedstrijd die niet zeker is, houdt zijn tekst.
- `findStadium(db, { homeClubId, matchDate, name })` geeft het stadion dat die naam op die dag al had gehad, of bij meer kandidaten het veld dat de thuisclub toen gebruikte; anders niets.
  `homeClubId` is leeg als sc Heerenveen thuis speelde.
- `fillStadiumsFromHomeGrounds(db)` geeft de gespeelde wedstrijden zonder stadion en zonder tekst het thuisveld van de thuisclub op de dag (#1293); `isOnNeutralGround` is de ene plek van de regel voor neutraal terrein bij het stadion, en `isNeutralMatch` de ene plek van de strengere regel voor het kenmerk `matches.neutral` (#1855).
  Wat het niet zeker weet, laat het staan en telt het per reden.
- `linkMatchToStadium(db, matchId, before?)` zet het stadion van één wedstrijd opnieuw uit zijn tekst.
  De import roept het aan na elke schrijfactie die de tekst, de dag of de thuisclub kan veranderen.
  Het beheer roept het bij opslaan alleen aan als de redacteur het stadion verandert, en daarnaast bij het overnemen van een wijziging en het terugzetten van een invoer.
  Met `before` (de tekst en thuis of uit van vóór de schrijfactie) haalt het de koppeling niet weg als die twee hetzelfde zijn gebleven.
  Hebben de redacteuren de gegevens van de wedstrijd ingevoerd (`facts_edited`) en wijkt het stadion af van wat de tekst geeft, dan blijft het staan.
- `hasStadiumBesideText(db, matchId)` zegt of het gekoppelde stadion een ander is dan wat de tekst, de dag en de thuisclub geven.
  Het formulier van een wedstrijd laat zo'n stadion zien in "Stadion uit de lijst".
- `stadiumOnTheDay` is een stuk SQL voor de `select` van een lijst wedstrijden (#1301): de laatste naam van het gekoppelde stadion die op de dag van de wedstrijd al begonnen was, of de tekst van de bron zonder stadion.
  `listClubMatches`, `listSeasonMatches` en `listSearchableMatches` geven hem als `stadium`, zodat elke pagina de naam van die dag toont.
  De schermen van het beheer lezen `matches.stadium` zelf, de tekst van de bron.
- `listClubStadiumLines(db, clubId)` geeft de regels van de kaart Stadion op de pagina van een club: zijn thuisvelden in volgorde, elk met de namen die het stadion had terwijl de club er speelde.
  Een naam die begon vóór de club kwam, telt niet apart, en een naam die begon nadat de club vertrok, ontbreekt.
  Een club zonder thuisvelden geeft een lege lijst, en de kaart toont dan wat de wedstrijden zeggen.
- `replaceHomeGrounds(db, clubId, rows)` schrijft de velden van een club (of van sc Heerenveen, met `null`) in één transactie, want een UNIQUE-sleutel houdt een tweede reeks voor een lege club niet tegen.
- `@fansite/db/stadium-admin` (#1299) is wat het beheer van de stadions doet, elk in één transactie met zijn rij in het logboek: `saveStadium` maakt een stadion of bewaart het met zijn namen (de bron van plaats en coördinaten wordt `manual` als de redacteur ze verandert), `resetStadiumToWikidata` leegt ze weer en zet de clubs die er spelen klaar voor een nieuwe lezing, `saveClubHomeGrounds` bewaart de velden van een club en zet `home_grounds_source` op `manual`, en `setClubWikidataId` zet het Wikidata-nummer van een club.
  De migratie `0083_add_stadium_admin_actions` voegt de vier acties van het logboek toe.

De dump van `pnpm db:backup` neemt de drie tabellen mee met hun rijen (`exportPlan`).

### Een club met twee namen samenvoegen

Staat een club twee keer in `clubs` omdat Wikipedia hem op twee manieren schrijft, zoals `Excelsior` en `Excelsior Rotterdam`, dan zijn er twee wegen.

Staat de club in de lijst met volledige namen van de importer (`clubFullNames` in `apps/importer/src/club-names.ts`), dan voegt de importer ze zelf samen aan het begin van elke run, vóór hij een seizoen leest, met `repairClubs(db, lijst)`.
Dat doet hetzelfde als de opdrachten hieronder, in een eigen transactie.
De club met een artikel blijft, anders die met de meeste wedstrijden, anders de oudste, en hij krijgt de volledige naam, de slug ervan en de andere schrijfwijzen als andere namen.
Hebben beide clubs een eigen artikel, dan voegt hij niets samen en zegt dat in het logboek.
Een club aan de lijst toevoegen staat in de [README van de importer](../../apps/importer/README.md), onder _De clubs van de tegenstanders_.

Een club die onder de titel van een doorverwijzing staat, zoals `AZ Alkmaar` naast `AZ (voetbalclub)`, voegt de importer ook zelf samen aan het begin van elke run, met `repairClubPages(db, doorverwijzingen)` (zie _De tabel `club_pages`_).
`doorverwijzingen` zijn de antwoorden van Wikipedia: elke titel waar de importer naar vroeg, met de titel van het artikel waar hij op uitkomt.
Clubs die op hetzelfde artikel uitkomen, zijn één club, in een transactie per artikel:

- de club die blijft is die met het artikel, anders die met de meeste wedstrijden, anders de oudste;
- de wedstrijden en de andere namen van de clubs die weggaan, gaan naar de club die blijft, en hun naam wordt een andere naam, tenzij hij van de club zelf of van een andere club is;
- de club die blijft houdt zijn slug en zijn naam, en krijgt het artikel als `wikipedia_page` als hij een doorverwijzing had; elke titel die op het artikel uitkomt, komt in `club_pages`;
- de slug van een club die weggaat, vervalt zonder omleiding.

Hebben twee clubs elk een eigen artikel dat geen doorverwijzing is, dan komen ze op een ander artikel uit en blijven ze twee clubs.

De redactie voegt twee clubs ook samen onder Beheer, op `/beheer/clubs/samenvoegen` (#1345), met `mergeChosenClubs` uit `@fansite/db/club-merge`.
Dat is één transactie die `matches.club_id`, `club_names`, `club_pages`, `club_name_periods` en `club_home_grounds` naar de club die blijft zet, zonder dubbele sleutels, en de rijen die de club bij zijn naam noemen (`item_clubs`, `standings` en `league_results`) naar de naam van de club die blijft.
Een seizoen, stadion, artikel of kop dat beide clubs al hadden, blijft één keer staan.
De keuze van een kleur (`colour_choice`) van de club die blijft gaat voor; heeft die er geen, dan krijgt ze die van de club die verdwijnt.
Het Wikidata-nummer en het artikel gaan mee als de club die blijft er geen heeft, anders wordt het artikel een titel in `club_pages`.
Hebben beide clubs een Wikidata-nummer, dan doet de functie niets (`both-wikidata`).
`club.merge` staat in `audit_log`, en de naam van de club die verdwijnt wordt een andere naam, zodat de import van de oude fansite de club bij die naam vindt.

Staat de club niet in die lijst en is zijn titel geen doorverwijzing, dan voegt de redactie ze samen onder Beheer (zie hierboven), of de projecteigenaar of een Builder doet het met de hand.
Er is geen opdracht voor, want het komt zelden voor.
Doe het in één transactie, met `<blijft>` en `<gaat weg>` als het `id` van de twee clubs:

```sql
UPDATE matches SET club_id = <blijft> WHERE club_id = <gaat weg>;
UPDATE club_names SET club_id = <blijft> WHERE club_id = <gaat weg>;
INSERT INTO club_names (club_id, name) SELECT <blijft>, name FROM clubs WHERE id = <gaat weg>;
DELETE FROM clubs WHERE id = <gaat weg>;
```

De naam van de club die weggaat, staat daarna bij de andere namen van de club die blijft.
Schrijft Wikipedia die naam later weer, zonder link, dan vindt de importer de club die blijft.
Had de club die weggaat een eigen artikel dat geen doorverwijzing is, dan is het geen samenvoegen maar een vergissing: één artikel is één club, en de importer maakt de club bij de volgende lezing opnieuw.
Heeft hij titels in `club_pages`, zet die dan ook over: `UPDATE club_pages SET club_id = <blijft> WHERE club_id = <gaat weg>;` vóór de `DELETE`, want de rijen gaan met hun club mee weg.
Heeft hij thuisvelden in `club_home_grounds` en de club die blijft niet, zet die dan ook over met `UPDATE club_home_grounds SET club_id = <blijft> WHERE club_id = <gaat weg>;`.
Hebben allebei thuisvelden, kies er dan een reeks en haal de andere weg: de reeksen van twee clubs laten zich niet samenvoegen.
Hetzelfde geldt voor een lijst in `club_name_periods`: zet hem over met `UPDATE club_name_periods SET club_id = <blijft> WHERE club_id = <gaat weg>;` als de club die blijft er geen heeft, anders kies je een lijst.
Hetzelfde geldt voor de thuisvelden in `club_home_grounds`: ze gaan met hun club mee weg, dus zet ze over met `UPDATE club_home_grounds SET club_id = <blijft> WHERE club_id = <gaat weg>;` als de club die blijft er geen heeft.
De slug van de club die weggaat, werkt dan niet meer; de slug van de club die blijft verandert niet.

### De tabellen van de scheidsrechters

Een scheidsrechter is een eigen gegeven (#2240, de beslissingen staan in `hosting-en-data/`).

| Tabel of kolom       | Wat erin staat                                                                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `referees`           | `given_name` en `family_name_prefix` (mogen leeg), `family_name` en `country` (een code uit `@fansite/shared/countries`, mag leeg)                  |
| `referee_spellings`  | Elke bekende schrijfwijze (`spelling`, uniek, zonder verschil in hoofdletters en accenten) met haar `referee_id`; de rij gaat met de scheidsrechter |
| `matches.referee_id` | De scheidsrechter van een wedstrijd; `ON DELETE SET NULL`                                                                                           |

De migratie `0136_add_referees` maakt de tabellen en de kolom leeg.
De scheidsrechters zelf komen uit een stap erna, `migrateReferees`, die `prepareDatabase` en `pnpm db:migrate` draaien.
In `@fansite/db/referees`:

- `linkMatchesToReferees(db)` koppelt de wedstrijden met een tekst en zonder scheidsrechter, en kan opnieuw draaien.
- `linkMatchToReferee(db, matchId, before?)` koppelt één wedstrijd opnieuw.
  Roep het aan na elke schrijfactie die `matches.referee` kan veranderen, met de tekst van ervoor.
  Een lege tekst maakt `referee_id` leeg, een onbekende naam maakt een scheidsrechter.
- `parseReferee(text)` haalt een land en een vervanger tussen haakjes van de naam.
- `substituteNote(text)` geeft de opmerking over de vervanger, of `null`.

## De tabel `staff`

De staf van sc Heerenveen 1 (mannen), met een rol per rij.
Nu zijn dat de hoofdtrainers sinds 1 juli 1990, de eerste Eredivisie-wedstrijd van de club, met de rol `coach`.
De lijst met rollen (`staffRoles`) is een `enum` die kan groeien, bijvoorbeeld met `assistant-coach`.
Een rij is een periode van een persoon: een trainer met meer dan één periode, zoals Foppe de Haan, heeft meer dan één rij.

| Kolom                           | Betekenis                                                                                                 |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `role`                          | De rol: nu alleen `coach`                                                                                 |
| `name`                          | De naam, hoogstens 100 tekens                                                                             |
| `wikipedia_page`                | De titel van de pagina op de Nederlandse Wikipedia, zoals `Johnny Jansen (1975)`; leeg als die er niet is |
| `start_date`, `start_precision` | De eerste dag van de periode, en hoe precies hij bekend is: `day`, `month` of `year`                      |
| `end_date`, `end_precision`     | De laatste dag van de periode, met dezelfde precisie; beide leeg bij iemand die nog in dienst is          |
| `interim`                       | Of de trainer tijdelijk invalde                                                                           |
| `note`                          | Een korte toelichting in onze woorden, bijvoorbeeld wat de bron openlaat, hoogstens 500 tekens            |

Een datum die Wikipedia alleen als maand of jaar geeft, is niet gegokt: hij staat als de eerste dag van die maand of dat jaar, met de precisie `month` of `year`.
Een CHECK-constraint weigert een maand die niet op de eerste dag staat en een jaar dat niet op 1 januari staat.
Andere constraints weigeren een einde voor het begin, een einddatum zonder precisie en een precisie zonder einddatum.
Een rol, naam en begindatum komen samen één keer voor.

De seed (`headCoaches` en `seedStaff` in `src/staff-seed.ts`) zet de rijen erin, van de Nederlandse Wikipedia, gelezen op 30 oktober 2026.
Elke omgeving krijgt ze: de site zet ze bij het opstarten op acceptatie en productie, en `pnpm db:seed` lokaal.
Een tweede keer maakt geen dubbele rijen: de seed vindt een rij op rol, naam en begindatum en werkt de rest bij.
Een rij met een andere begindatum is dus een nieuwe rij; een datum die je in een bestaande rij wilt corrigeren, vraagt een migratie.
Een nieuwe trainer komt als rij in `headCoaches`.
Waar Wikipedia een gat of een tegenspraak heeft, kiest de seed de voorzichtige waarde en schrijft de reden in `note`.

De vragen staan in `queries.ts`, met de rol als invoer, en rekenen met de dagen in `src/staff.ts`:

- `listStaffInSeason(db, role, season)` geeft de staf met die rol die in het seizoen zeker een dag in dienst was, op volgorde van begin.
  Een trainer die "in 2024" begon, staat dus niet in het seizoen ervoor, en iemand die "in juli 2014" stopte, niet in het seizoen dat op 1 juli 2014 begint.
- `findStaffOn(db, role, day)` geeft wie de rol heeft op een dag: `certain` met de persoon, `uncertain` met de personen die het kunnen zijn als de dag valt in de onzekerheid van een maand of jaar, en `none` voor een dag in een gat of vóór de eerste rij.
  Zo zegt een pagina niet stilzwijgend een naam bij een wedstrijd die in een grensmaand valt.
  Op de dag dat een nieuwe trainer begint, is hij de trainer; de laatste dag van de vorige is de dag ervoor.

De einddatum is de laatste dag.
Een einde in een maand of jaar telt als "in die maand gestopt", dus de laatste dag die zeker is, is de dag ervoor.

## Instellingen van elke verbinding

`connect` in `@fansite/db/client` zet op elke nieuwe verbinding twee instellingen, wat de server zelf ook heeft.
Mislukt dat, dan wordt de verbinding niet gebruikt.

- **De SQL-modus** `STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_AUTO_CREATE_USER,NO_ENGINE_SUBSTITUTION`, die van de image van MariaDB in Docker en CI.
  Past een waarde niet in een kolom, dan geeft dat een fout.
  De server van de host staat niet in strict mode: die kapt de waarde af of verandert haar, met alleen een waarschuwing.
- **`innodb_snapshot_isolation` uit**, zodat een transactie doorgaat met de nieuwste rij, zoals in 10.11.

Verbind daarom met `connect`.
Wat nu zonder verbindt, krijgt de modus van de server:

- `mysqldump` bij een back-up en een export leest alleen.
- `mysql` of `mariadb` bij het terugzetten laadt een dump, en die zet zijn eigen SQL-modus voor gegevens die al passen.
- `src/backup.ts` telt de tabellen en leest ze voor de export, en `export-old-site` in de importer leest de database van de Fansite.
  Ze schrijven niets.
- De hulpjes van de tests, zoals `src/test-database.ts` en `src/row-dump.ts`, en het kopiëren van acceptatie naar je eigen computer draaien tegen een server die al strikt is.

## Tijden

Tijden staan in UTC, als `datetime`.
De standaardwaarde is `UTC_TIMESTAMP()`, en Drizzle leest en schrijft een `datetime` als UTC.
`consent_date` is een kalenderdag en geen moment.

## Tests

De tests draaien op een echte MariaDB: die van `DATABASE_URL`.
Elk testbestand maakt een eigen database (`fansite_test_…`), draait de migraties erop en haalt hem daarna weg.
In een worktree staat de naam van de worktree in die naam, en elke run heeft een eigen willekeurig deel: `fansite_test_<naam van de map>_<hex>`.
Twee runs, ook in twee worktrees tegelijk, botsen dus niet.
De ontwikkeldatabase blijft ongemoeid, maar de gebruiker uit `DATABASE_URL` moet databases mogen maken.

Draait de database niet, dan stoppen de tests met de melding dat ze hem niet kunnen bereiken.
Ze slaan niets over: zo geeft een CI zonder database geen groene vink.

## In andere packages

De exports zijn TypeScript-bronnen, zoals bij de andere packages:

- `@fansite/db/schema`: de tabellen (`sources`, `feeds`, `items`, `articles`, `import_runs`, `import_results`, `robots_txt`, `audit_log`, `matches`, `match_goals`, `clubs`, `club_names`, `club_pages`, `persons`, `person_pages`, `player_list_titles`, `club_stadiums`, `stadiums`, `stadium_names`, `club_home_grounds`, `club_name_periods`, `standings`, `group_standings`, `league_results`, `wikipedia_pages`, `match_imports`, `players`, `player_season_stats`, `squad_imports`, `club_squad_players`, `club_squad_imports`, `squad_completeness`, `item_clubs`, `source_clubs`, `match_records`, `match_appearances`, `match_substitutions`, `match_cards`, `match_incidents`, `match_penalty_misses`, `match_shootout_kicks`, `match_statistics`, die van het beheer), hun types en de lengtes van `items`;
- `@fansite/db/stadium-admin`: `listAdminStadiums`, `findAdminStadium`, `listClubHomeGrounds`, `saveStadium`, `resetStadiumToWikidata`, `saveClubHomeGrounds` en `setClubWikidataId` voor het beheer van de stadions;
- `@fansite/db/stadiums`: `fillStadiumsFromHomeGrounds`, `homeGroundOnTheDay`, `isNeutralMatch`, `isOnNeutralGround`, `stadiumOnTheDay`, `listClubStadiumLines`, `findStadium`, `resolveStadium`, `loadStadiumIndex`, `linkMatchToStadium`, `linkMatchesToStadiums`, `replaceHomeGrounds`, `seedStadiums`, `migrateStadiums`, `nameKey` en `startDate` voor de stadions (zie _De tabellen van de stadions_);
- `@fansite/db/venue`: `isAtHome(match)`, `isAway(match)` en `venueOf(match)` zeggen waar een wedstrijd was, uit `home` en `neutral`: een wedstrijd op neutraal terrein is geen van beide (#1855).
  De tellingen van thuis en uit op de site gebruiken ze; `home` zelf blijft de volgorde van de clubs in de bron.
- `@fansite/db/club-name-history`: `clubNameHistory`, `fillClubNamePeriods` en `migrateClubNamePeriods` voor de vaste tabel met de namen van de clubs die van naam veranderden (zie _De tabel `club_name_periods`_);
- `@fansite/db/club-name-periods`: `listClubNamePeriods`, `listClubsWithNamePeriods`, `listClubsWithNames`, `replaceClubNamePeriods`, `removeClubNamePeriods`, `nameOnDay` en `withSeasonNames` voor de lijsten van namen (zie _De tabel `club_name_periods`_);
- `@fansite/db/persons`: `createPersonBook(db, { aliases, redirects })` geeft `resolve(titel)`, dat de persoon van een titel vindt of maakt en zijn titels in `person_pages` zet, met `knownPersonPages` en `rememberedPersonArticles` voor de titels in `person_pages`;
- `@fansite/db/clubs`: `createClubBook(db, { fullNames, redirects })` geeft `resolve({ name, page, season })`, dat de club van een tegenstander vindt of maakt en de regels voor het logboek geeft, en een naam uit de lijst met volledige namen eerst als de volledige naam neemt, en een titel die een doorverwijzing is als het artikel waar hij naartoe gaat; `repairClubs(db, fullNames)` voegt een club uit die lijst samen die er twee keer staat; `repairClubPages(db, doorverwijzingen)` voegt clubs samen die op hetzelfde artikel uitkomen, met `knownClubPages`, `rememberedClubArticles` en `unrememberedClubPages` voor de titels in `club_pages`; `withClubs(db, wedstrijden)` zet de club bij wedstrijden die er nog geen hebben; `clubSlug(naam)` en `normaliseClubName(naam)` rekenen de slug en de vergelijkingsvorm uit;
- `@fansite/db/match-records`: `readMatchRecord`, `listScheduledMatches`, `listSeasonRecords`, `readPlayerRecordStats`, `readStoredRecords`, `recordForRules`, `matchForRules`, `mayHaveRecord` en `phaseOf` voor de wedstrijdgegevens (zie _De tabellen van de wedstrijdgegevens_);
- `@fansite/db/season`: `seasonOf(moment)` geeft het seizoen waarin een moment valt, zoals `2026/27`, en `seasonStart(season)` de eerste dag;
- `@fansite/db/client`: `connect(url, settings?, report?)` geeft een Drizzle-verbinding en een functie om hem te sluiten; met `settings` uit `poolSettingsFor` (`@fansite/db/env`) blijft de pool binnen het aantal verbindingen dat de host toestaat (zie _De verbindingen met de database_ in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md));
  Met `report`, dat alleen de site meegeeft, meldt de pool wat langer dan 1 seconde duurde (zie _Een stilval lezen_ in hetzelfde document);
- `@fansite/db/queries`: `listEnabledSources(db)` geeft de bronnen die aanstaan, op naam, met hun beschrijving en zonder het beleid of de toestemming;
  `listRecentItems(db, { limit, until })` geeft de nieuwste `limit` berichten van die bronnen (een artikel van twee bronnen van één uitgever één keer, zie _Eén artikel van twee kranten_) tot en met `until` (geef het moment van nu mee, want een tijd in de toekomst hoort er niet), het nieuwste eerst, met alleen de kop, de link, de tijd, de betaalmuur en de bronnaam (de `attribution`, of anders de naam), en geen afleveringen van bronnen van het soort podcast;
  `listPodcastEpisodes(db, { limit, offset, podcast, until })` geeft juist de afleveringen van de podcasts die aanstaan, het nieuwste eerst, met alleen de titel, de link, de tijd, de naam van de podcast, het domein van de bron (waaraan de site een aflevering van YouTube herkent) en de duur, het seizoen en het nummer van de aflevering, en `countPodcastEpisodes` geeft het totaal; `podcast` is de `slug` van één podcast;
  `listArchivePage(db, { limit, offset, source, until })` geeft dezelfde berichten als `listRecentItems`, maar vanaf `offset` en zonder grens in leeftijd, voor het nieuwsarchief op `/nieuws`; `countArchiveItems` geeft het totaal, en `listArchiveSources` de bronnen met een `slug` en minstens één bericht voor het filter; `source` is de `slug` van één bron;
  `findPublishedArticle(db, slug, until)`, `findNewestArticle(db, until)` en `listPublishedArticles(db, until)` geven de gepubliceerde artikelen van de redactie (zie _De tabel `articles`_);
  `listClubRecords(db, { competition, venue })`, `findClubBySlug(db, slug)` en `listClubMatches(db, clubId, { competition })` geven de clubs met hun cijfers, één club en de wedstrijden tegen een club (zie _De tabellen `clubs` en `club_names`_);
  `listSeasonMatches(db, season)`, `listSeasonStandings(db, season)` en `listWikipediaPages(db, season)` geven de wedstrijden op volgorde van spelen, de stand van boven naar beneden en de pagina's van Wikipedia die de import las, voor één seizoen, met alleen de velden die een pagina toont;
  `listPodcasts(db)` geeft de podcasts met een `slug` en minstens één aflevering, voor het filter, en `findPodcast(db, slug)` geeft de naam, de beschrijving en de adressen bij Apple Podcasts en Spotify van één podcast;
- `@fansite/db/test-database`: `createTestDatabase()` maakt een eigen database met de migraties erop, voor tests in andere packages (zie _Tests_);
- `@fansite/db/env`: het Zod-schema voor `DATABASE_URL`, om in het schema van een app te zetten;
- `@fansite/db/lock`: `withLock(pool, name, waitSeconds, task)` doet een taak terwijl het een slot in de database houdt (`GET_LOCK`), en `lockNameFor(url, task)` geeft de naam daarvan, met de taak en de naam van de database erin.
  De migraties en de import gebruiken het, elk met een eigen naam.
  De verbinding met het slot vraagt elke 30 seconden iets aan de server, en het vrijgeven geeft na 10 seconden op en vernietigt dan de verbinding, zodat een taak van een kwartier niet blijft hangen op een verbinding die stil is geworden (#1313);
- `@fansite/db/prepare`: `prepareDatabase({ migrationsFolder, seed, url })` draait de migraties die de database nog niet had en zet op verzoek de echte bronnen en de verzonnen wedstrijden uit de seed erin: `seed` is de omgeving (`acceptance`, `production` of `local`), want alleen `acceptance` krijgt ook de verzonnen wedstrijden en haalt de testbronnen weg, en `local` krijgt niets.
  Een slot in de database (`fansite_migrate_<database>`) laat twee processen die tegelijk starten, om de beurt werken.
  De site roept het aan als hij start.
  De functie gooit bij een fout en laat het aan de aanroeper wat dat betekent; de aanroeper geeft zelf de map met de migraties, want een gebundelde build weet niet waar die staat.
