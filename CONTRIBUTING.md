# Meedoen

Fijn dat je meedoet aan de sc Heerenveen Fansite.
In de [README](README.md) staat wat de site is en hoe je hem lokaal opzet.
Voor iedereen die meedoet, geldt de [gedragscode](CODE_OF_CONDUCT.md).

## Wie doet wat

AI-agents schrijven het grootste deel van de code.
De projecteigenaar stuurt het werk aan, keurt het goed en voegt de pull requests samen.
De Coordinator, de agent waarmee de projecteigenaar plant, mag een pull request ook samenvoegen, onder een staande goedkeuring van de projecteigenaar (zie `AGENTS.md`).
Kleine updates (minor en patch) van Dependabot laat de Coordinator samenvoegen door de Operator, de agent die het werk na het samenvoegen overneemt.
Wat agents extra moeten weten, staat in [`AGENTS.md`](AGENTS.md), in het Engels.
Alles in dit bestand geldt voor mensen en voor agents.

## Een idee of een fout melden

Open een [issue](https://github.com/VincentSmedinga/sc-heerenveen-fansite/issues/new/choose) in het Nederlands.
GitHub laat je kiezen tussen een formulier voor een fout en een formulier voor een idee.
Zeg wat je ziet of wilt, en waarom.
Bij een fout helpt het als je schrijft wat je deed en wat er gebeurde.
Een issue is openbaar: zet er geen wachtwoorden of persoonsgegevens in.
Een kwetsbaarheid hoort daar niet thuis: meld die zoals [`SECURITY.md`](SECURITY.md) uitlegt.
Een vraag of een gesprek hoort op het [forum](https://forum.heerenveen.org).

Elk issue heeft een type en labels.
Het type is Bug (iets werkt niet zoals bedoeld), Feature (een bezoeker of redacteur ziet of kan iets nieuws) of Task (al het andere werk).
Een label `gebied: …` zegt welk onderdeel verandert, en de andere labels zeggen het thema.
Het formulier zet het type al; de labels hoef je niet te kiezen.
De regels staan in [`AGENTS.md`](AGENTS.md), onder _Planning_.

Een issue is klaar om te bouwen als het acceptatiecriteria heeft, in één pull request past, geen open vragen heeft en de projecteigenaar het heeft goedgekeurd.
Die goedkeuring staat onderaan: "Goedgekeurd door de projecteigenaar op `<datum>`."

## Een nieuwe bron voorstellen

De site toont koppen en links van media over sc Heerenveen.
Wil je dat we een bron toevoegen, open dan een issue met het formulier voor een bron.
Daarin vul je in:

- de naam van de bron;
- de website;
- de feed of de podcast, als die er is;
- waarom de bron past: schrijft hij over sc Heerenveen, en hoe vaak?

Wat we van een bron laten zien, hangt af van de regels in het hoofdstuk [Redactie](https://ds.heerenveen.org/?path=/docs/redactie--documentatie) van Storybook.
Van elk item tonen we standaard alleen de kop, de link en de naam van de bron.
Een intro of een foto tonen we alleen met toestemming van de bron.
Een voorstel verandert daar niets aan.

## Zelf een wijziging maken

1. Kies een issue dat klaar is om te bouwen, of vraag in een nieuw issue of je idee past.
2. Maak een branch vanaf een actuele `main`, met een naam zoals onder _Branches_ staat.
   Noemt je opdracht de branch van een open pull request, begin dan daar (zie _Een issue dat op een ander wacht_).
3. Bouw de kleinste wijziging die aan de acceptatiecriteria voldoet.
   Doe niets wat het issue niet vraagt; noteer wat je verder opvalt in een nieuw issue.
4. Draai de controles (zie hieronder).
5. Commit.
   De git hooks herstellen de opmaak en controleren je bericht.
6. Open een pull request met het sjabloon in [`.github/pull_request_template.md`](.github/pull_request_template.md) en vink in het issue af wat de pull request levert.
7. De reviewer controleert de pull request (zie _Reviews_).
   De projecteigenaar voegt hem samen, met squash, of de Coordinator onder de staande goedkeuring.

### Een issue dat op een ander wacht

Bouwt je issue voort op een ander issue, dan kun je beginnen zodra de eerste pull request open is.
Je opdracht noemt dan de branch van die pull request.
Er is hoogstens één databasemigratie tegelijk onderweg, ook over deze twee samen.

1. Maak je branch vanaf de branch van de eerste, niet vanaf `main`.
2. Open je pull request met die branch als basis (`gh pr create --base <branch>`).
   Zo zien CI en de reviewer alleen je eigen werk.
3. Verandert de eerste branch, ook tijdens je review, voeg die dan samen met de jouwe.
   Doe dat voordat je je eigen pull request klaar noemt.
   Moet je daarna eigen code aanpassen, doe dat dan in een aparte commit, niet in de merge-commit.
4. Is de eerste samengevoegd, zet dan je eigen commits op `main`.
   De laatste head van de eerste vind je met `gh pr view <eerste> --json headRefOid`.
   Haal die head eerst op:

   ```sh
   git fetch origin main refs/pull/<eerste>/head
   ```

   De rebase laat merge-commits weg.
   Bekijk daarom eerst elke merge-commit uit `git log --merges <laatste head van de eerste>..HEAD` met `git show --remerge-diff <sha>`.
   Wat die toont, gaat verloren: zet het na de rebase terug in een eigen commit.

   ```sh
   git rebase --onto origin/main <laatste head van de eerste>
   gh pr edit <jouw nummer> --base main
   git push --force-with-lease origin <jouw branch>
   ```

   Zet de basis op `main` vóór de push, dan toetst CI de nieuwe head tegen `main`.
   Hiervoor is geen nieuw akkoord nodig.

5. Vergelijk wat de reviewer beoordeelde met je nieuwe commits, en zet de uitkomst in een reactie:

   ```sh
   git range-diff <laatste head van de eerste>..<beoordeelde commit> origin/main..HEAD
   ```

   De beoordeelde commit staat in het verslag van de reviewer.
   Laat elke controle opnieuw slagen.
   Is er geen verschil, dan geldt het verslag ook voor de nieuwe head-commit.
   Een commit die als nieuw verschijnt, kwam na het verslag.
   Herstelt die alleen bevindingen, dan is geen nieuwe ronde nodig (zie _Reviews_).
   Bij elk ander verschil komt er een nieuwe ronde, binnen de grens van twee.

Een pull request wordt pas samengevoegd als zijn basis `main` is en de rebase is gedaan.

### De controles

CI draait op elke pull request lint, typecheck, `pnpm test` en de build, ook die van Storybook.
De controles van de site en de stories slaat CI alleen over bij wijzigingen die ze niet raken (zie hieronder).
Zo blijft geen wijziging ongetoetst, en lokaal draai je alleen wat je eigen werk toetst.

Draai niet wat de commit-hook en CI al doen.

- **Lint:** `pnpm lint` draai je lokaal niet.
  De commit-hook draait ESLint, Stylelint en Prettier op de bestanden die je commit, en CI draait de volledige controle.
  Uitzondering: je wijzigt de regels of de configuratie van ESLint, Stylelint of Prettier.
- **Typecheck:** draai `pnpm typecheck` één keer, vlak voor de eerste push.
  Daarna draai je hem alleen weer na een herstel in TypeScript.
- **Tests van de site:** raakt je wijziging `apps/site`, draai dan na de laatste commit deze twee opdrachten, elk één keer:

  ```sh
  pnpm --filter site test:rules
  pnpm --filter site exec node ../../scripts/worktree-env.js run -- vitest run --changed origin/main
  ```

  `test:rules` draait de tests die bestanden van het project van schijf lezen, zoals die van de sitemap, het beheer en de routes.
  `--changed` ziet die niet, omdat ze het bestand niet importeren.
  De lijst staat in `apps/site/rules-tests.ts`, en een test faalt als een test die `node:fs`, `import.meta.glob` of `?raw` gebruikt er niet in staat.
  Een test die een bestand leest via een hulpbestand, ziet die controle niet: zet hem zelf in de lijst.
  Alle tests van de site draai je niet: dat doet CI.

- **Tests van de andere pakketten:** draai de tests die je gewijzigde code toetsen, ook de nieuwe:

  ```sh
  pnpm --filter <pakket> exec node ../../scripts/worktree-env.js run -- vitest run <testbestand>
  ```

  `<pakket>` is de naam uit de `package.json`, zoals `@fansite/importer`, en `<testbestand>` het pad vanaf de map van dat pakket.
  In het designsysteem zet je `--project unit` achter `vitest run`.
  De hele `pnpm test` en alle tests van een pakket hoeven niet.

- **Tests van de scripts:** wijzig je iets in `scripts/`, `apps/site/scripts/` of de hoofdmap, draai dan ook de tests die dat toetsen, met `node --test <testbestand>`.
  Ook bij een wijziging in `apps/site/scripts/`: `test:rules` en `--changed` draaien alleen tests in `src`.
- **Na een herstel:** draai alleen de testbestanden die faalden en de tests van wat het herstel raakt.

Veel tests van `packages/db`, de site en de importer draaien op een echte MariaDB.
Start die eerst met `docker compose up -d --wait` (zie de [README van het package](packages/db/README.md)).

`pnpm build`, de rooktest, `pnpm test:a11y`, `pnpm test:stories` en de build van Storybook zijn lokaal geen vaste stap.
Je draait er alleen een, of het deel ervan, als die je werk zelf toetst:

- Een nieuwe of gewijzigde test van de pagina's: `pnpm build`, en dan `pnpm test:a11y <testbestand>`, met erachter `--no-deps` voor `writing.spec.ts`.
  Dit heeft de database nodig, en eenmalig Chromium (zie de [README van de site](apps/site/README.md)).
- Een nieuwe of gewijzigde test van een story: `pnpm --filter @fansite/design-system exec node ../../scripts/heavy-lock.js -- vitest run --project stories <storybestand>`.
  Zet er `STORYBOOK_THEME=dark` voor als het om donker gaat (zie de [README van het designsysteem](packages/design-system/README.md)).
- Een wijziging in `apps/site/scripts/smoke.js`: de rooktest, na `pnpm build` en met de database, zoals CI dat doet:

  ```sh
  site=$(mktemp -d)/site
  pnpm --filter site assemble "$site"
  pnpm --filter site smoke "$site"
  ```

- Screenshots: de build waaruit ze komen, `pnpm build` of `pnpm --filter design-system build-storybook`.

Voeg je daarna `main` samen met je branch, draai dan alleen opnieuw wat die merge van je eigen werk kan raken.
Lees CI één keer met `gh pr checks <nummer>`: na het verslag van de reviewer, of na het openen als er geen reviewer is.
Herstel wat rood is.
Draait er nog een job, meld dat dan en stop, zonder te wachten.

Sessies werken naast elkaar op één computer, en de zware controles nemen elk alle kernen.
Daarom lopen `pnpm build`, `pnpm test:a11y`, `pnpm test:stories` en `pnpm --filter design-system build-storybook` om beurten, over alle worktrees heen.
Ze nemen eerst een slot (`scripts/heavy-lock.js`) en melden "Waiting for the slot of the heavy checks" als een andere sessie het heeft.
Wacht dan, en stop dat proces niet.
Een slot dat langer dan 30 minuten vastzit, of waarvan het proces weg is, neemt de volgende over.
De andere controles zijn begrensd: `pnpm test` draait hoogstens twee pakketten tegelijk, met elk hoogstens twee testprocessen, Playwright gebruikt er twee, en de commit-hook draait hoogstens twee taken tegelijk.
In CI telt het slot niet, en de testprocessen van Vitest en Playwright houden hun standaard: daar staat `CI` aan, en een runner heeft één taak.
De grens van twee pakketten tegelijk bij `pnpm build`, en de time-out van 30 seconden bij de tests van de database, gelden ook in CI.
Werk je in een worktree, dan krijg je een eigen database en eigen poorten, zodat twee sessies naast elkaar kunnen werken.
`scripts/worktree-env.js` leidt ze af van de naam van de map, en de opdrachten hierboven gebruiken ze zonder dat je iets doet.
Een gewone checkout en CI houden de poorten 3000, 6006, 3123, 3124, 3125 en 2525 en de database `fansite`.
Wat je zelf in de omgeving zet, wint.
`pnpm worktree:env` laat zien wat jouw map krijgt, en `pnpm worktree:db:drop` haalt de database van de map weg (zie de [README van het package](packages/db/README.md)).

CI draait die controles in jobs naast elkaar, zodat een run niet langer duurt dan de langste keten:

- _Decide which checks to run_ beslist wat de jobs van de site en van de stories doen (zie hieronder);
- _Lint_ draait `pnpm lint`;
- _Typecheck and build_ draait `pnpm typecheck` en `pnpm build`, en zet de map voor de host klaar die de twee jobs van de site gebruiken;
- _Migrate, seed and test_ draait de tests van `pnpm test`.
  Het zijn vier delen, elk op een eigen runner met een eigen database: de site, `@fansite/db`, de importer en de rest.
  De rest is elk ander pakket met een script `test` en de tests in de hoofdmap, dus een nieuw pakket komt daar vanzelf bij.
  Het deel van `@fansite/db` draait ook de migraties en de seed op een lege database.
  `scripts/ci-test.js` verdeelt ze en laat een deel falen dat geen test draaide;
- _Check the stories with axe_ draait `pnpm test:stories`;
- _Check the site_ draait de rooktest en `pnpm test:a11y` op die map.
  Het zijn zes delen, elk op een eigen runner met een eigen database.
  Vijf delen draaien de tests van het project `chromium`.
  Het zesde draait de tests die een artikel schrijven, samen met de rooktest;
- _Lint, typecheck, test and build_ wacht op alle andere en is de controle die de regels voor `main` eisen.
  Hij slaagt alleen als elke job is geslaagd.
  Alleen de jobs van de site en van de stories mogen zijn overgeslagen, en op `main` ook lint, typecheck en build en de tests.
  Dat mag alleen als _Decide which checks to run_ dat zei.
  Hij wordt rood door drie dingen:
  een job die niet draaide terwijl hij had moeten draaien, een deel dat geen test draaide en een run die is afgebroken.
  De regels staan in `scripts/ci-gate.js`, `scripts/ci-test.js` en `scripts/ci-e2e-report.js`.
  De beslissing _CI draait in parallelle jobs, met één afsluitende controle_ in `docs/beslissingen/werkwijze/` zegt waarom.

Hernoem je een job, dan hoeft alleen de naam van de laatste te blijven kloppen met de regels voor `main`.

CI slaat de rooktest en `pnpm test:a11y` over bij een pull request die alleen `docs/`, `.claude/`, `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `apps/importer/` of `apps/design-system-mcp/` wijzigt.
Die controles raken zulke wijzigingen niet, en ze zijn het grootste deel van de machinetijd van een run.
Lint, typecheck, `pnpm test`, de build en de controle van de titel draaien bij een pull request altijd.
`pnpm test:stories` draait alleen bij een wijziging die een story kan raken: in `packages/design-system/`, in het lockfile, in `pnpm-workspace.yaml` of in de workflow zelf.
Een handmatige run en het label draaien hem ook.
De controles van de site draaien ook in deze gevallen:

- de pull request wijzigt een bestand dat niet in die lijst staat;
- de pull request wijzigt een `package.json` of een `tsconfig`;
- het is een handmatige run.

Wil je ze toch, zet dan het label `volledige controle` op de pull request en start de opdracht opnieuw.
Het log zegt in een regel wat CI besloot en waarom.

Een push naar `main` draait alles, behalve als de code al is getoetst.
Dat is zo als de commit precies één pull request heeft, samengevoegd met squash, en de boom van de commit gelijk is aan de boom van de head-commit van die pull request.
Ook moet de check _Lint, typecheck, test and build_ op die head-commit zijn geslaagd.
Dan slaat CI lint, typecheck, de tests, de build, de stories en de controles van de site over, en zegt het log in een regel waarom.
Liep de branch achter op `main`, dan verschilt de boom en draait alles.
Elke twijfel draait ook alles: geen pull request, meer dan één, een rode of ontbrekende check of een fout van de API.
De deploys naar acceptatie en naar ds.heerenveen.org zijn aparte workflows en veranderen niet.

De regels staan in `scripts/ci-changes.js`.

Controleer de titel van de pull request met:

```sh
printf '%s\n' '<titel>' | pnpm exec commitlint
```

## Afspraken

- **Branches:** `<type>/<issue>-<beschrijving>`.
  Het type komt uit Conventional Commits, dan het nummer van het issue, en dan een korte beschrijving in het Engels, in kleine letters met streepjes: `feat/26-news-archive`, `docs/43-agent-guidelines`.
  Heeft je werk geen issue, laat dan het nummer weg.
- **Commits en titels van pull requests:** [Conventional Commits](https://www.conventionalcommits.org/nl/v1.0.0/), in Brits Engels en in de gebiedende wijs: `feat(site): add the news archive`.
  De scope is vrij: het package of de app, zoals `design-system`, `shared`, `site` of `importer`.
  We voegen samen met squash.
  De titel van de pull request wordt dan de commit op `main`, en release-please maakt daar de changelog van.
  commitlint controleert commitberichten in een git hook en titels van pull requests in CI.
- **Imports in de site:** in `apps/site` noem je een bestand in `src` met `#src/archive`, niet met `../../archive`.
  `pnpm lint` faalt op de tweede vorm.
  Een import uit dezelfde map of de map erboven blijft zoals hij is.
- **Taal:** alles wat openbaar is, is Nederlands: issues, beschrijvingen van pull requests, documentatie, Storybook en alle tekst op de site.
  Code, commentaar, commitberichten, titels van pull requests en het gereedschap voor agents (`AGENTS.md` en `.claude/`) zijn Brits Engels: `colour`, `initialise`.
  Hoe je het Nederlands schrijft, staat hieronder.
- **Eén zin per regel** in Markdown- en MDX-bestanden, zodat een wijziging aan een zin één gewijzigde regel in de diff is.
  Een zin in een lijstitem gaat op de volgende regel door, ingesprongen.
  Dit geldt niet voor het sjabloon van de pull request, issues, beschrijvingen van pull requests en reacties: GitHub toont daar elk regeleinde.
- **De club:** schrijf altijd "sc Heerenveen", met een kleine s en c, ook aan het begin van een zin en in de sitenaam, sc Heerenveen Fansite.
  Koppen uit de media houden hun eigen spelling.
- **De Fansite van 1997 tot 2006:** in tekst voor bezoekers en redacteurs heet die "het archief van de Fansite" voor wat daaruit is opgeslagen en getoond wordt (wedstrijden, quizzen, cijfers als gegevens), en "de Fansite" voor de mensen, de telling en de tijd ("bezoekers van de Fansite", "de telling van de Fansite").
  Altijd met een hoofdletter F en met "de" of "het", nooit "de oude Fansite".
  De site van nu heet alleen sc Heerenveen Fansite, "deze site" of "wij".
  Staan beide in één zin, dan is de oude "de Fansite van toen" of krijgt hij zijn jaren, 1997 tot 2006.
  De bronvermelding "Wikipedia en sc Heerenveen Fansite" blijft zoals ze is.
  De opgeslagen waarde `Oude fansite`, mapnamen en namen in de code blijven ook zoals ze zijn.
- **Woorden:** zeg "import" of "importer".
  Nooit "ingestion".
- **Beslissingen:** een echte keuze tussen alternatieven komt in een eigen bestand in de map van het onderdeel in [`docs/beslissingen/`](docs/beslissingen/), in het Nederlands en in het vaste formaat: datum, besluit, waarom en alternatieven.
  [`index.md`](docs/beslissingen/index.md) noemt de onderdelen, de bestandsnaam en het formaat.
  Zoek de beslissingen over je onderwerp met `git grep` en lees die; de reviewer doet dat ook.
- **Dependencies:** alleen exacte versies.
  Voeg er geen toe als een paar regels code genoeg zijn.

## Nederlands schrijven

Schrijf zo dat iedereen het de eerste keer begrijpt.

- **Gewone woorden**, ongeveer op taalniveau B1.
  Gebruik een Nederlands woord als er een goed woord bestaat: "samenvoegen", niet "mergen".
  Woorden die mensen al gebruiken, zoals pull request, branch en commit, blijven zoals ze zijn.
- **Zinnen die niet te lang zijn**: ongeveer twintig woorden, met één punt per zin.
  Splits een zin die doorloopt, maar hak de tekst niet in stukjes.
  Gebruik een lijst voor stappen of keuzes.
- **Actief en direct:** "we" voor het project, "je" voor de lezer.
  Zeg wie wat doet: "De reviewer controleert de titel", niet "De titel wordt gecontroleerd".
- **Geen opvulling:** geen stopwoorden als "eigenlijk", "gewoon" of "natuurlijk", geen opening die de tekst aankondigt, geen slot dat de tekst herhaalt en geen verkooppraat.
- **Concreet:** noem het bestand, de opdracht of het getal.
  "Tekst haalt 4,5:1", niet "voldoende contrast".
- **Nederlandse notatie:** datums als "3 november 2026" en een decimale komma: "4,5:1".

De toon van de site zelf, van fan tot fan, en de schrijfwijze van spelers, datums en bronnen staan in het hoofdstuk [Redactie](https://ds.heerenveen.org/?path=/docs/redactie--documentatie) van Storybook.

## Reviews

- Een pull request krijgt hoogstens twee reviewrondes.
  Een ronde is een verslag van de reviewer en de verbeteringen die daarop volgen.
  Een tweede ronde komt er als het eerste verslag "niet klaar" zegt.
  Na "klaar" komt er alleen een als latere commits meer doen dan bevindingen uit het verslag herstellen.
  Zegt het tweede verslag nog dat de pull request niet klaar is, dan beslist een mens: samenvoegen zoals hij is, met de hand verbeteren, of de rest in een nieuw issue zetten.
  Zegt het verslag "klaar" en herstelt de maker toch een kleine bevinding, dan komt er geen tweede ronde.
  De maker noemt in een reactie welke commit welke bevinding herstelt.
- De reviewer draait lint, typecheck, de tests en de zware controles niet zelf als CI dat doet.
  Hij neemt de uitkomst uit CI over, vlak voordat hij zijn verslag schrijft.
  Een job die nog draait, staat onder Open punten, en een gefaalde job is blokkerend.
- Zelf draait de reviewer alleen iets om een vermoede bevinding te bevestigen, met hoogstens de tests van het ene pakket.
  De reviewer draait ook een controle die CI oversloeg, als de wijziging die wel kan raken.
- De reviewer schrijft een verslag met drie onderdelen: code en beveiliging, toegankelijkheid, en redactie en bronbeleid.
  Het verslag staat als reactie bij de pull request.
- Een pull request krijgt geen reviewer als hij alleen Markdown of MDX in `docs/` of `packages/design-system/src/docs/` wijzigt, of verhalen (`*.stories.tsx`) zonder visuele wijziging, zoals een titel, een beschrijving of commentaar.
  Voor die wijzigingen toetst CI de opmaak, de types en de build van Storybook, en dat is alles wat er te controleren valt.
  Een verhaal dat iets visueels verandert, houdt zijn reviewer: geen enkele machine toetst het in licht en donker, op toegankelijkheid of aan de redactieregels.
  Drie bestanden zijn een uitzondering, omdat de reviewer er zelf mee controleert: `docs/toegankelijkheid.md`, `packages/design-system/src/docs/editorial.mdx` en `packages/design-system/src/docs/showing-data.mdx`.
  Al het andere houdt zijn reviewer, ook de bestanden voor agents en beveiliging: `.claude/`, `.github/`, `AGENTS.md`, `CONTRIBUTING.md` en `SECURITY.md`.
  Zonder reviewer loopt de maker de drie checklists zelf door en schrijft in de beschrijving "Geen reviewer: de pull request wijzigt alleen verhalen of documentatie." in plaats van de vakjes voor de review.
  De projecteigenaar kan altijd om een reviewer vragen.
- Ook een pull request van Dependabot met alleen kleine updates (minor en patch) krijgt geen reviewer.
  De voorwaarden om hem samen te voegen staan in `AGENTS.md`, onder _Dependabot updates_.
- We gebruiken geen reviews van Copilot en vragen ze ook niet aan.

Wat de reviewer bij elk onderdeel nakijkt:

- code en beveiliging: de checklist hieronder;
- toegankelijkheid: [`docs/toegankelijkheid.md`](docs/toegankelijkheid.md);
- redactie en bronbeleid: de checklist onderaan het hoofdstuk [Redactie](https://ds.heerenveen.org/?path=/docs/redactie--documentatie) van Storybook.

### Checklist voor code en beveiliging

De reviewer loopt deze checklist door.
Wie een pull request maakt, doet dat zelf al voordat hij hem opent.

- De wijziging voldoet aan elk acceptatiecriterium en doet niets wat het issue niet vroeg.
  Een verschil dat in de beschrijving staat, onder _Verschil met het issue_, breekt deze regel niet.
  Een fout in toegankelijkheid, in code of beveiliging, of een breuk met de redactieregels blijft een bevinding.
- Nieuw gedrag heeft tests.
  Elk visueel component heeft een story, en de reviewer kijkt naar de pagina's.
  Een nieuwe pagina staat in de lijst van `apps/site/e2e/pages.spec.ts`.
  Een e2e-test in de browser is er alleen voor wat axe en de unit-tests niet zien en wat zonder test ongemerkt kapotgaat, zoals de foutpagina zonder database of een verzoek naar een ander domein.
  Maten, breedtes en uitlijning krijgen geen e2e-test: die kijk je na in Storybook en in de review.
- CI slaagt: lint, typecheck, tests, build, de toegankelijkheidscontrole, de Storybook-build en de controle van de titel.
- De code volgt de afspraken hierboven en die in [`packages/design-system/README.md`](packages/design-system/README.md).
- Een nieuwe of gewijzigde kaart volgt de pagina [Gegevens tonen](https://ds.heerenveen.org/?path=/docs/gegevens-tonen--documentatie) van Storybook.
  Leg de kaart ernaast; de tekst staat in [`showing-data.mdx`](packages/design-system/src/docs/showing-data.mdx).
- Er staan geen geheimen of persoonsgegevens in code, tests, testgegevens of logs.
  Een nieuwe omgevingsvariabele staat in `.env.example` en wordt gecontroleerd met `parseEnv` uit `@fansite/shared/env`.
- Invoer van buiten, zoals feeds, formulieren en URL's, wordt gecontroleerd, en uitvoer wordt veilig weergegeven (geëscaped).
  Er is geen `dangerouslySetInnerHTML` met inhoud van elders.
- Een nieuwe dependency is nodig, wordt onderhouden en staat op een exacte versie.
  De licentie past bij de EUPL-1.2: een vrije licentie zoals MIT, Apache-2.0 of BSD, of een licentie uit de lijst in de bijlage van de EUPL.
  Een installatiescript ervan is gelezen voordat het in `allowBuilds` komt.
- Workflows zetten elke actie vast op een volledige commit-SHA met de versie als commentaar, vragen de minste rechten en geven onbetrouwbare invoer door via omgevingsvariabelen.
