# @fansite/site

De site van de sc Heerenveen Fansite.
De site heeft deze pagina's, en een pagina per tegenstander: de homepage met het nieuwste artikel van de redactie, de nieuwste koppen, de wedstrijden en het forum, `/nieuws` met alle koppen en een filter per bron, `/wedstrijden` met het programma, de uitslagen en de stand, de zes themapagina's van Wedstrijden met de cijfers over de wedstrijden (zoals `/wedstrijden/resultaten`), `/spelers` met de selectie, `/spelers/doelpunten` met de doelpunten en assists van de spelers en `/spelers/speeltijd` met de minuten, wissels en kaarten uit de wedstrijdgegevens en `/spelers/selecties` met wat alle seizoenen vertellen, `/tegenstanders` met de onderlinge resultaten (en een pagina per club), `/nieuws/podcasts` met de afleveringen van de podcasts, `/nieuws/zoeken` om te zoeken in onze koppen, `/spelers/zoeken` om een speler op zijn naam te zoeken, `/redactie` met alle artikelen van de redactie, tien per pagina, `/bronnen` met de bronnen uit het register, `/over-ons` over de site, `/privacy` met de privacyverklaring, `/contact` met het contactformulier (`?onderwerp=bron` kiest het onderwerp "Een bron voorstellen" vooraf, zoals de kaart op `/bronnen` doet), `/meehelpen` met het korte formulier van _Help mee_, en `/updates` met wat er per versie veranderd is, met een RSS-feed.
De andere pagina's komen met de volgende issues.
De keuzes over de site staan in [`docs/beslissingen/site/`](../../docs/beslissingen/site/).

## Draaien

Zet in de root eerst `.env` klaar (zie de [README](../../README.md)).
Start de database en zet er de bronnen uit de seed in, zoals de [README van `@fansite/db`](../../packages/db/README.md) zegt.
De site draait de migraties zelf als hij start (zie _De database bij het starten_), maar de testbronnen zet hij er nooit in: die zet alleen `pnpm db:seed` lokaal in het register.
Op acceptatie en productie zet hij de echte bronnen erin.
Start dan de site:

```sh
pnpm --filter site dev
```

De site luistert op <http://localhost:3000>, in een gewone checkout.
In een worktree gebruikt hij de poort en de database van die worktree (zie _Poorten per worktree_).
Next.js leest alleen een `.env` in deze map, dus `next.config.ts` laadt de `.env` uit de root zelf.

| Opdracht                                   | Wat het doet                                                                                                           |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter site dev`                   | De site met live herladen                                                                                              |
| `pnpm --filter site build`                 | De build, als standalone map in `.next/standalone`                                                                     |
| `pnpm --filter site test:rules`            | De tests die bestanden van het project lezen, na de laatste commit (zie _De controles_ in `CONTRIBUTING.md`)           |
| `pnpm --filter site assemble <nieuwe map>` | Zet de standalone build en de statische bestanden in één map, zonder symbolische links                                 |
| `pnpm --filter site smoke <map>`           | Start die map en controleert wat een bezoeker en een zoekmachine krijgen                                               |
| `pnpm --filter site share-image`           | Maakt `public/share-image.png` opnieuw, de afbeelding bij het delen van links                                          |
| `pnpm --filter site icons`                 | Maakt de iconen van de site, Storybook en het Forum opnieuw uit de vector van het designsysteem                        |
| `pnpm --filter site error-pages`           | Maakt `public/storing.html` en `public/offline.html` opnieuw, en de versie in `public/sw.js` (zie _De service worker_) |
| `pnpm --filter site measure-name-widths`   | Meet de breedte van elke letter van het lettertype, voor de namen in Onze plek per seizoen                             |
| `pnpm test:a11y`                           | Toetst de pagina's van de gebouwde site met axe (zie _Toegankelijkheid controleren_)                                   |
| `pnpm screenshots <adres> <pad>...`        | Maakt plaatjes van een draaiende build (zie _Screenshots maken_)                                                       |
| `pnpm --filter site test-data`             | Zet de verzonnen gegevens van de controle in de database, voor die plaatjes                                            |

De rooktest heeft een MariaDB nodig, zoals de tests van `@fansite/db`: `docker compose up -d --wait`.
Hij leest `DATABASE_URL` uit de `.env` in de root, als die er is.
De gebruiker daarin moet databases mogen maken.
Voor elke run die een database nodig heeft, maakt hij een lege database op die server, laat de site er zelf de tabellen in maken, en haalt de database daarna weg.
Zo bewijst hij ook dat de migraties in de map zitten.
Hij start de map ook met een database die niet bereikbaar is, en controleert dat de homepage en `/bronnen` de foutpagina tonen.
Op `/updates` controleert hij dat de pagina de versies uit `CHANGELOG.md` toont die zinnen hebben, en dat de links in de feed naar het adres van acceptatie of productie gaan.
Hij controleert ook dat de oude adressen `/wat-is-er-nieuw` en `/wat-is-er-nieuw/feed.xml` blijvend doorverwijzen naar `/updates` en de feed.

## Poorten per worktree

Een worktree heeft een eigen blok poorten en een eigen database, zodat twee sessies naast elkaar `pnpm dev`, de rooktest en `pnpm test:a11y` kunnen draaien.
`scripts/worktree-env.js` rekent ze uit de naam van de map uit, en de scripts `dev`, `smoke` en `test:a11y` lopen erdoor.
De poorten staan in het bereik 24000 tot 28000, acht per worktree:

| Wat                                                | Variabele                   | Poort in een gewone checkout en in CI |
| -------------------------------------------------- | --------------------------- | ------------------------------------- |
| De site met `pnpm dev`                             | `SITE_PORT`                 | 3000                                  |
| Storybook                                          | `STORYBOOK_PORT`            | 6006                                  |
| De rooktest                                        | `SMOKE_PORT`                | 3123                                  |
| De site van `pnpm test:a11y`                       | `E2E_PORT`                  | 3124                                  |
| Diezelfde site zonder database, voor de foutpagina | `E2E_WITHOUT_DATABASE_PORT` | 3125                                  |
| De nepmailserver van `pnpm test:a11y`              | `FAKE_MAIL_PORT`            | 2525                                  |

`pnpm worktree:env` laat zien welke poorten jouw map heeft.
Is er een bezet, dan stopt de opdracht en noemt hij de poort en de worktree; hij kiest nooit stilletjes een andere.
Zet je een van de variabelen zelf in de omgeving, dan wint die.
`pnpm screenshots` en de adressen in de voorbeelden hieronder gaan uit van de standaardpoorten; neem in een worktree de poort uit `pnpm worktree:env`.

## Toegankelijkheid controleren

`pnpm test:a11y` start de gebouwde site en toetst elke pagina uit de lijst in [`e2e/pages.spec.ts`](e2e/pages.spec.ts) met axe, in Chromium, in licht en donker.
axe toetst op WCAG 2.0, 2.1 en 2.2, niveau A en AA, en op de best practices van axe.
Elke schending laat de controle falen; er staan geen regels uit.
Per pagina controleert de test ook precies één `h1`, `lang="nl"` op het `html`-element, dat de browser niets van een ander domein laadt, en geen horizontale scrollbalk in een venster van 320 pixels breed.
Van elke pagina buiten `/beheer` meet hij die scrollbalk nog twee keer: met de tekstgrootte van de browser op 200% (`Page.setFontSizes` over een CDP-sessie) en met de tekstafstand van WCAG 1.4.12.
Daarna zet hij beide terug.
Tekst die over elkaar loopt, ziet de controle niet (zie [`docs/toegankelijkheid.md`](../../docs/toegankelijkheid.md)).
Van elke openbare pagina drukt een tweede test op Tab: elke link en knop moet te bereiken zijn en een focusrand hebben ([`e2e/check-focus.ts`](e2e/check-focus.ts)).
Wat er op een pagina staat, controleren de unit-tests; maten en uitlijning kijk je na in Storybook en in de review (zie _Checklist voor code en beveiliging_ in [`CONTRIBUTING.md`](../../CONTRIBUTING.md)).
Een nieuwe pagina is één regel in de lijst, met het antwoord dat de pagina moet geven: 200, of 404 voor de pagina 'niet gevonden'.
Kloppen die niet, dan faalt de test, zodat een tikfout in het adres niet stil de pagina 'niet gevonden' toetst.

De homepage toont koppen uit de database, en de seed heeft er geen.
Daarom zet `e2e/global-setup.ts` eerst de testbronnen in het register (`e2e/test-sources.ts`, met `seedSources` van de seed), want de site heeft ze op acceptatie niet en haalt ze bij het opstarten weg.
Daarna zet hij vóór de eerste test verzonnen koppen op die testbronnen in de database, en haalt ze er na de laatste test weer uit (`e2e/headlines.ts`).
Hetzelfde doet het met een verzonnen artikel van de redactie, een concept en een artikel voor later, met een eigen account (`e2e/articles.ts`).
Zo toetst axe de homepage met de kaart "Van de redactie" en de pagina `/redactie/e2e-artikel`, en toetst `e2e/articles.spec.ts` dat een concept en een artikel voor later nergens staan.
Voor `/wedstrijden` zet hij een verzonnen stand in de database (`e2e/standings.ts`), want de seed heeft geen wedstrijden en zonder stand heeft de kaart Stand geen knop voor een afbeelding.
Heeft de database al een stand voor dit seizoen, dan laat hij die staan en haalt hij niets weg.
Voor de pagina van een eerder seizoen, `/wedstrijden/<seizoen>`, zet hij verzonnen wedstrijden, doelpunten, een stand en de bronpagina's in het seizoen vóór het lopende (`e2e/earlier-season.ts`, met `seedMatches`), en haalt ze na de laatste test weer weg.
Dat seizoen krijgt vijf hele speelronden van alle 18 clubs (`fullRounds`), zodat de kaart Verloop op de ranglijst op de themapagina Verloop een lijn heeft; het lopende seizoen heeft die kaart niet, want zijn verzonnen uitslagen zijn van zes clubs.
Heeft de database al echte wedstrijden voor dat seizoen, van een import, dan laat hij die staan.
Verzonnen wedstrijden van een eerdere run haalt hij na de laatste test wel weg.
Voor de kaart Onze plek per seizoen op Historie zet hij onze rij in de stand van twee en drie jaar geleden en van 1990/91 (`e2e/final-places.ts`), de een van drie jaar geleden met twee afgetrokken punten, en haalt ze na de laatste test weer weg.
De grafiek begint zo in 1990/91, met een plek voor elk seizoen en een vlak voor elke hoofdtrainer van de seed, zodat `e2e/coach-slices.spec.ts` alle namen meet.
Voor `/wedstrijden/historie/eredivisie` zet hij ook een eindstand van 1994/95 met 2 punten per zege (`e2e/all-time.ts`), met alle 18 clubs, aftrek en een club met een lange naam.
Voor `/spelers/selecties/clubtopscorers` zet hij verzonnen doelpuntenmakers in oudere seizoenen (`e2e/club-scorers.ts`), zodat de kaart meer dan 5 seizoenen heeft en naar de pagina linkt.
`pnpm --filter site test-data --remove` haalt dat seizoen weg als al zijn wedstrijden verzonnen zijn, ook als een eerdere run ze erin zette, en laat het staan zodra er een echte wedstrijd van een import in staat.
`e2e/season-picker.spec.ts` toetst de kiezer met en zonder JavaScript, het toetsenbord en de plek naast of onder de kop bij 320, 390 en 900 pixels.
Een test die de opmaak meet, naar een kaart scrolt of met Tab door de pagina gaat, wacht eerst op `hydrated(page)` uit `e2e/hydrated.ts`.
Tot React de pagina heeft overgenomen, staan er knoppen en links die daarna weggaan, zoals "Toon" en "Ververs nu".
`e2e/card-image.spec.ts` klikt op die knop en toetst in de browser dat er een PNG komt, dat er niets naar een ander domein gaat en dat de CSP de afbeelding toestaat.
Op de pagina van een tegenstander toetst hij ook dat de afbeelding met een uitgeklapte brede tabel breder wordt, met hele woorden en alle kolommen.
Of de homepage een bericht van een uitgezette bron weglaat en het getal in de vraag aan de database klopt, toetst `queries.test.ts` van `@fansite/db` op een echte MariaDB.
De controle toetst ook `/nieuws` met een tweede pagina, zodat de oudere koppen van het nieuws langs axe komen.
Hier gaat het om axe op de pagina's met nieuws.
Draait de database van de controle ook echte berichten, door `pnpm run import`, dan staan die er gewoon tussen.
Playwright wacht tot `/robots.txt` antwoordt en niet tot de homepage, want die bewaart haar koppen vijf minuten in het geheugen.

Dit moet eerst draaien, vanuit de root:

1. De database: `docker compose up -d --wait`.
   De gebouwde site draait de migraties en zet de echte bronnen uit de seed er zelf in, want de controle start hem met `SITE_ENV=acceptance`.
   De testbronnen zet de controle er zelf bij (`e2e/test-sources.ts`), alleen in een database op deze computer.
   De poort van acceptatie staat daarbij uit (`ACCESS_GATE=off`); `e2e/gate.spec.ts` start zelf een site met de poort aan.
2. `pnpm build`.
3. Eenmalig Chromium: `pnpm --filter site exec playwright install chromium`.
   CI installeert niets: die gebruikt de Google Chrome die op de runner staat.

De opdracht zet de build zelf klaar in `.next/a11y`, zoals `assemble` dat doet, en start die.
Hij start de site een tweede keer, zonder bereikbare database, voor de foutpagina (`e2e/error-page.spec.ts`): in licht en donker, en zonder JavaScript.
Eerst start hij `scripts/fake-smtp.js`, een nepmailserver voor `e2e/contact.spec.ts` en `e2e/help.spec.ts`.
Die zet elke mail in `.next/fake-smtp`, en maakt zijn certificaat met `openssl`, dat dus op je computer moet staan (op macOS en op de runner van CI staat het er al).
CI geeft de map die de job _Typecheck and build_ maakte mee in `SITE_FOLDER`, zodat dezelfde map wordt getoetst als bij de rooktest.
CI draait de tests in zes delen, elk op een eigen runner met een eigen database: `--project=chromium --shard=1/5` tot `5/5`, en `--project=chromium-writing --no-deps` voor de tests die een artikel schrijven, samen met de rooktest.
Een gewone `--shard` over alle projecten werkt niet: het project `chromium-writing` hangt af van `chromium`, en Playwright zet dan alle tests in het eerste deel en meldt voor de andere een groene run zonder tests.
`scripts/ci-e2e-report.js` laat zo'n deel falen.
Faalt een pagina, dan noemt de log de pagina en het thema (in de naam van de test), de regel van axe en het element.

`e2e/check-page.spec.ts` laat zien dat de controle een fout vangt: een link zonder naam, een tweede `h1`, een verkeerde `lang`, een pagina zonder titel, een verzoek naar een ander domein en een pagina die op 320 pixels opzij scrolt.
De test serveert die pagina's zelf; ze staan niet op de site.
`checkPage` draait de regel `target-size` van axe apart, bovenaan de pagina, met alle elementen.
Onder een rij die blijft staan, zoals de bovenste rij van de header, telt axe een doel anders als te klein.
Na een formulier dat doorstuurt komt de titel soms een paar milliseconden na de rest van de pagina.
`checkPage` wacht daarom hoogstens twee seconden op een titel, en een pagina zonder titel faalt nog steeds.
De stories in Storybook toetst axe niet in CI; dat doet het paneel Toegankelijkheid.

## Screenshots maken

`pnpm screenshots` maakt van een draaiende build de plaatjes voor de beschrijving van een pull request (zie _Screenshots_ in [`AGENTS.md`](../../AGENTS.md)).
Het start zelf geen server en neemt alleen een build op deze computer aan.
Per pagina of story schrijft het een PNG voor een telefoon (390 pixels breed) en een bureaublad (900 pixels breed), licht tenzij je `--dark` meegeeft, met één schermpixel per CSS-pixel.
Chromium schrijft een PNG zonder overbodige gegevens, dus er is geen verkleiner nodig.
De bestanden heten naar het pad of de story en de breedte, zoals `podcasts-390.png` en `home-900-dark.png`, en komen in `screenshots/` in de map waar je het draait.
Kies een andere map met `--out <map>`.
`--full-page` neemt de hele pagina in plaats van het eerste scherm.

De homepage (met de kaart van het artikel), `/redactie/e2e-artikel`, `/nieuws`, `/nieuws/podcasts` en de pagina van een eerder seizoen, `/wedstrijden/<seizoen>`, hebben de verzonnen gegevens van de toegankelijkheidscontrole nodig (zie _Toegankelijkheid controleren_), en `pnpm test:a11y` haalt ze er na afloop weer uit.
De kaart "Mutaties" op `/spelers` heeft de verzonnen selectie van het seizoen ervoor nodig (`e2e/earlier-squad.ts`).
De kaart "Basisspelers per positie" op `/spelers/speeltijd/2009-10` en de kolom minuten per doelpunt en de kaart "Betrokken bij doelpunten" op `/spelers/doelpunten/2009-10` hebben de verzonnen opstellingen en doelpunten van dat seizoen nodig (`e2e/season-line-ups.ts`).
De werklijst `/beheer/spelers/kwaliteit/personen/snel` heeft de verzonnen personen zonder linie of land nodig (`e2e/persons.ts`).
`pnpm --filter site test-data` zet ze in de database van je `.env`, en `pnpm --filter site test-data --remove` haalt ze er weer uit.
Gebruik daarvoor de database waarmee je ontwikkelt, niet die van de controle of van de hosting.
`node scripts/worktree-env.js run --database --` ervoor geeft een opdracht in een worktree de database van die worktree, ook bij `--remove`.
In een gewone checkout verandert het niets.
Ook de site heeft het nodig: zonder leest `node` de gedeelde `fansite` uit de `.env`.
Vanuit de root:

```sh
docker compose up -d --wait
pnpm build
node scripts/worktree-env.js run --database -- pnpm db:migrate
node scripts/worktree-env.js run --database -- pnpm db:seed
node scripts/worktree-env.js run --database -- pnpm --filter site test-data
pnpm --filter site assemble .next/screenshots
HOSTNAME=127.0.0.1 pnpm --filter site exec node ../../scripts/worktree-env.js run --database -- node --env-file-if-exists=../../.env .next/screenshots/apps/site/server.js
```

Zet de gegevens erin vóór je de site start: de homepage bewaart haar koppen vijf minuten.
`HOSTNAME` staat erbij omdat het in veel shells de naam van je computer is, en de site daar dan op luistert.
De site luistert op <http://127.0.0.1:3000>.
Maak de plaatjes in een tweede terminal:

```sh
pnpm screenshots http://127.0.0.1:3000 / /nieuws/podcasts
pnpm screenshots http://127.0.0.1:3000 /over-ons --dark
```

Voor een component bouw je Storybook, serveer je de map met de build, en geef je het id van een story:

```sh
pnpm --filter design-system build-storybook
python3 -m http.server 6006 --bind 127.0.0.1 --directory packages/design-system/storybook-static
pnpm screenshots http://127.0.0.1:6006 componenten-pagina-page-footer--default
```

De tweede opdracht blijft draaien, dus geef de derde in een tweede terminal.

Een pad begint met een schuine streep, al het andere is het id van een story.
Het script volgt de kleurkeuze van de browser (`prefers-color-scheme`), dus het werkt voor de site en voor Storybook.
Een pagina die niet met 200 antwoordt, laat het commando falen, zodat een tikfout in het adres geen plaatje van een foutpagina geeft.
Van een story maakt het script pas een foto als Storybook ermee klaar is, ook met de play-functie.
Toont Storybook een foutmelding, bestaat de story niet of is hij na 30 seconden niet klaar, dan stopt het commando.
De melding noemt de story en de reden, en van die story komt er geen PNG.

## Sjablonen

De layout, de pagina's en de pagina voor een onbekend adres bevatten geen HTML, alleen componenten uit `@fansite/design-system`.
Dat geldt voor elk `.tsx`-bestand in `src`, behalve tests.
`pnpm lint` faalt op een HTML-element, zoals `<p>` of `<li>`.
De header, met het logo, de themaknop en het hoofdmenu, en de footer staan in `src/app/layout.tsx`, dus elke pagina heeft ze.

## Imports

Een bestand in `src` noem je met het voorvoegsel `#src/`, zodra het pad twee of meer mappen omhoog zou gaan: `#src/archive` in plaats van `../../archive`.
Een bestand in dezelfde map (`./page`) of in de map erboven (`../matches-page`) schrijf je zoals je gewend bent.
Dit geldt in `src` en in `e2e`, niet in `apps/importer` en de pakketten.
`pnpm lint` faalt op een nieuwe import van `../../`, ook in `vi.mock`.
Het voorvoegsel staat in `package.json` (`imports`, voor Node en Vitest) en in `tsconfig.json` (`paths`, voor TypeScript), en `docs/beslissingen/site/` zegt waarom.

Een bestand dat Node zelf laadt, zoals `src/icon-sets.ts` voor de scripts in `scripts`, schrijft de extensie erbij: `#src/icon-sets.ts`.
Een branch met oude imports zet je om met het script:

```sh
node scripts/use-import-prefix.js
git diff --name-only -- src e2e | xargs pnpm exec eslint --fix
```

## Het hoofdmenu en de balk van Nieuws

Het hoofdmenu (`src/SiteNavigation.tsx`) heeft vijf onderdelen: Nieuws (`/nieuws`), Wedstrijden, Spelers (`/spelers`), Fans (`/fans`) en Forum (extern).
De homepage (`/`) staat niet in het menu: het logo wijst ernaartoe.
Nieuws heeft een balk met subpagina's onder het menu: Podcasts (`/nieuws/podcasts`), Van de redactie (`/redactie`) en Zoeken (`/nieuws/zoeken`), in die volgorde en altijd alle drie.
Nieuws is zelf het overzicht van alle koppen, dus er is geen apart item Archief.
De balk komt uit `Navigation` van het designsysteem (`subitems`), dus het menu en de balk zijn één navigatie, "Hoofdmenu".
Schuif je een balk opzij, dan staat hij op de volgende pagina op dezelfde plek, ook de balken van Wedstrijden, Spelers, Fans en het beheer.
De browser bewaart de plek in `sessionStorage`, en de balk schuift alleen om de gemarkeerde link te tonen (zie `ShortcutsRow` in het designsysteem).
`currentOf` in hetzelfde bestand kiest uit het pad het huidige onderdeel en de huidige subpagina:

- Nieuws is het huidige onderdeel op `/nieuws`, `/nieuws/podcasts`, `/redactie`, `/nieuws/zoeken` en `/redactie/<naam>`, en Wedstrijden en Spelers op hun pagina en elke pagina eronder, zoals een seizoen.
- Op een themapagina van Wedstrijden, op Zoeken en op `/tegenstanders` en de pagina's eronder heeft Wedstrijden `aria-current="true"`; de huidige subpagina is dan die themapagina, Zoeken of Tegenstanders.
- Staat de bezoeker op een subpagina, dan is die `aria-current="page"` en heeft het item Nieuws `aria-current="true"`.
  Op `/redactie` en op een artikel van de redactie is Redactie de huidige subpagina.
  Op `/nieuws` is alleen Nieuws het huidige onderdeel, met `aria-current="page"`, en is er geen huidige subpagina.
- Een ander pad, zoals `/`, `/bronnen` of een adres dat niet bestaat, heeft geen huidig onderdeel en geen balk.

Op `/wedstrijden/<seizoen>`, op een themapagina van een seizoen (`/wedstrijden/resultaten/<seizoen>`, en zo ook Verloop, Doelpunten en Rondom), op `/spelers/<seizoen>`, `/spelers/doelpunten/<seizoen>` en `/spelers/speeltijd/<seizoen>` nemen de items Wedstrijden en Spelers het seizoen van de pagina mee (`seasonOfPath` en `hrefOf`), zodat een bezoeker in een afgelopen seizoen daarin blijft.
De items van het hoofdmenu nemen "Alle seizoenen" niet mee: Wedstrijden en Spelers hebben er geen pagina voor.
De balk onder het menu houdt het wel aan.
Op de pagina van alle seizoenen van Resultaten, Doelpunten, Rondom of Spelers › Doelpunten linkt de balk die thema's naar alle seizoenen.
Op een lijstpagina daaronder doet hij hetzelfde (zie _Lijstpagina's_).
Een pad zonder seizoen, of met een waarde die geen seizoen is (`seasonFromSlug`), laat de adressen zoals ze zijn.

De oude adressen `/podcasts` en `/zoeken` bestaan niet meer en hebben geen omleiding: er waren nog geen openbare links (zie de beslissing in `docs/beslissingen/site/`).
De footer heeft geen link naar Zoeken meer; Zoeken staat in de balk van Nieuws.
De laatste link van de footer is Beheer, naar `/beheer/inloggen`, voor iedereen zichtbaar: de app op het beginscherm van een iPhone heeft geen adresbalk.

## Schakelaars die in de pagina wisselen

Welke stand, Welke wedstrijden en Welke berichten zijn gewone links (`SegmentedLinks` uit het designsysteem, dat niets van Next.js kent).
`SwitchLinks` in `src/SwitchLinks.tsx` is het clientonderdeel dat er met JavaScript een wissel binnen de pagina van maakt: `StandingsSwitch`, `CompetitionLinks`, Stand Foarsizzing en de lijst in `/beheer/berichten` gebruiken het.
Een gewone klik met de linkermuisknop (of Enter) zet de waarde van de schakelaar meteen op de keuze en roept `router.push(href, { scroll: false })` aan; de oude inhoud blijft staan tot de nieuwe er is.
Terwijl de pagina laadt, staat `aria-busy="true"` op de groep, en daarna zegt de regel met `role="status"` naast de groep wat er gekozen is: "Laatste 5 gekozen".
Valt de wissel weg, dan staat de schakelaar weer op de waarde van de pagina.
Een klik met Ctrl, Cmd, Shift of Alt, met een andere muisknop of op een link met `target` of `download` laat `SwitchLinks` aan de link.
Zonder JavaScript zijn het echte links met `aria-current="page"`, en de nieuwe pagina laadt met de knop al bij de nieuwe keuze, zonder overgang.

Het onderdeel gebruikt `useRouter` en niet `next/link`: de site heeft geen `next/link`, want die laadt pagina's voor die een bezoeker niet opent (een test in `src/no-next-link.test.ts` controleert dat).
`e2e/switches.spec.ts` toetst alle drie met JavaScript, op de pagina's `/wedstrijden`, `/wedstrijden/resultaten`, `/spelers` en `/beheer/berichten`.

## De homepage

De `h1` van de homepage is "sc Heerenveen Fansite", maar die zie je niet: het logo erboven zegt het al.
Hij heeft de klasse `hf-visually-hidden` uit het designsysteem, dus een schermlezer leest hem wel voor.
Bovenaan de hoofdkolom staat de kaart "Van de redactie": het nieuwste artikel van onze eigen redactie, in de lange vorm van `ArticleCard`, met de titel, de datum, de inleiding en de link "Lees verder".
Daaronder staat het blok "Laatste nieuws": de berichten van de laatste 3 dagen (de 72 uur tot nu) van de bronnen die aanstaan, het nieuwste eerst, in één lijst zonder kop per dag: minstens 5 (de 5 nieuwste, hoe oud ook) en hoogstens 20.
Direct onder de kop staat een regel in de stijl `meta`, zoals "15 artikelen over de laatste 3 dagen": het aantal koppen in de lijst en de ouderdom van de oudste in hele dagen, naar boven afgerond (minstens 1), met "1 artikel" en "de laatste dag" in het enkelvoud.
Een bericht is een `NewsItem` uit het designsysteem: links de korte dag en de tijd, zoals "wo 14:05" (op een smalle regel boven de kop), dan de kop als link naar de bron, en daaronder de bronnaam en, achter een betaalmuur, "voor abonnees".
Een schermlezer hoort daar de hele dag, "woensdag 14:05": `Time` uit het designsysteem doet dat, bij elk bericht, elke discussie en elke aflevering.
Zijn er geen berichten, dan staat er een tekst voor bezoekers, zonder die regel.
Onder de lijst staat de link "Al het nieuws" naar `/nieuws` (zie _De nieuwspagina_): ouder nieuws is daarvoor.
De aantallen staan op één plek in `src/items-per-card.ts`: `fewestHeadlines` (5) en `mostHeadlines` (20), uit `listSizes`, en `headlineWindowDays` (3).
`getHeadlines` haalt de 20 nieuwste koppen op en staat vijf minuten in het geheugen van de server (`src/headlines.ts`); `headlinesOfTheWindow` kiest daar bij elk bezoek de lijst uit.
De homepage kent geen parameters, geen filter, geen paginering en geen balk met subpagina's: een adres als `/?nieuws=15`, dat de knop "Laad 5 meer" vroeger maakte, laat gewoon de homepage zien.
De homepage heeft ook geen balk "Op deze pagina:", hoeveel kaarten ze ook heeft: ze is de uitzondering op de regel van #2489 (#2515).
`app/@shortcuts/page.tsx` toont daarom niets.

Elke kaart met een lijst toont standaard vijf items: de discussies en de afleveringen op de homepage (`itemsPerCard` in `src/items-per-card.ts`); het nieuws is de hoofdkaart en toont de koppen van de laatste 3 dagen, minstens 5 en hoogstens 20.
De toegestane maten staan op één plek, `listSizes`: 5, 10, 20 en 50, en elk aantal in dat bestand komt daaruit; een test (`src/items-per-card.test.ts`) zegt dat.
Een bezoeker kiest geen maat.
De hoofdkolom en de smalle kolom zijn niet op gelijke lengte gebracht.

In de smalle kolom naast het nieuws staat na Wedstrijden en Stand het blok "Nieuwste discussies" (zie _Op de homepage staat Wedstrijden boven het forum_ in `docs/beslissingen/site/`), want het forum is onze zustersite: de vijf discussies van het forum waar het laatst op is gereageerd.
Een discussie is een `DiscussionItem` uit het designsysteem: de titel als link naar het laatste bericht van de discussie op het forum, en daaronder het aantal reacties, de schermnaam van de laatste reageerder als gewone tekst en de tijd, zoals "83 reacties · laatst Buffon1 · 13:28".
Van vandaag staat alleen de tijd, van de zes dagen ervoor de korte dag en de tijd, en daarvoor de datum.
Onder de discussies staat de link "Naar het forum"; zijn er geen discussies, dan staat er een tekst voor bezoekers boven die link.
De pagina laadt niets van het forum: alleen de links gaan erheen.
De importer bewaart de discussies (zie de [README van de importer](../importer/README.md)), en `listNewestDiscussions` in `@fansite/db/queries` haalt ze op, met alleen de velden die de pagina toont, van forums die aanstaan.
De server bewaart ze vijf minuten (`src/discussions.ts`).

`listRecentItems` in `@fansite/db/queries` haalt de berichten op, met alleen die velden.
Het haalt alleen berichten op die `relevant` zijn en niet verborgen (`isShown`); berichten die de importer een twijfelgeval vond of niet over de club, staan op geen enkele pagina (zie _Het relevantiefilter_ in de [README van de importer](../importer/README.md)).
`src/news.ts` schrijft de dag of de datum en de tijd, in Nederlandse tijd (`Europe/Amsterdam`).
De server bewaart de koppen vijf minuten (`src/headlines.ts`), dus een nieuw bericht staat binnen vijf minuten op de pagina.
De pagina wordt bij elk bezoek gemaakt, dus de build leest de database niet.
Lukt het lezen niet, dan toont de pagina de foutpagina, zoals `/bronnen`.
Direct onder "Laatste nieuws", in de hoofdkolom, staat het blok "Nieuwste podcasts": de nieuwste afleveringen van alle podcasts van de laatste 8 dagen, tot vijf, als `NewsItem`, met de link "Alle podcasts" naar `/nieuws/podcasts` eronder.
De server bewaart ze vijf minuten (`src/podcasts.ts`).
De afleveringen hebben dezelfde feiten als op `/nieuws/podcasts`.
De kaart (`EpisodesCard` in `src/NewsCards.tsx`) toont alleen afleveringen van de laatste 8 dagen, gerekend vanaf nu; een aflevering van precies 8 dagen oud staat er nog in.
Is er geen, dan staat er "We hebben de laatste 8 dagen geen podcastafleveringen gevonden." en blijft de link "Alle podcasts".

Onder het forum staat voor elk spel van Fans dat nu open is een kaart (`OpenGameCards`), onder elkaar, in de volgorde Foarsizzing, Útblinker, Fjouwer, Fankwis.
Een kaart heeft de naam van het spel en een link die zegt wat je kunt doen: "Voorspel de uitslag", "Geef de spelers een cijfer", "Kies jouw fjouwer" en "Doe de test van november".
Tot wanneer een spel open is, staat niet op de kaart.
De pagina van de Foarsizzing, de Útblinker en Fjouwer noemt dat moment; de Fankwis loopt tot het eind van de maand, en zijn pagina noemt alleen de maand.
`loadOpenGames` in `src/fans/open-games.ts` is de ene plek die zegt welk spel open is, en `src/fans/open-game-views.ts` schrijft de woorden.
Een spel is open als:

- de Foarsizzing: de aftrap van de eerstvolgende wedstrijd is bekend en nog niet geweest (op `/fans/foarsizzing` staan de eerste drie);
- de Útblinker: het venster voor cijfers is open;
- Fjouwer: er is een wedstrijd waarvoor je nog kunt kiezen;
- de Fankwis: er is een gepubliceerde quiz van deze maand.

Het lezen gebeurt bij elk bezoek en kijkt niet wie er kijkt.
Kan een spel niet gelezen worden, dan ontbreekt alleen dat spel, de pagina zegt dat een deel niet lukt en het logboek zegt waarom.
Zonder open spel is er geen kaart.

Boven de discussies staan twee blokken met wedstrijden: "Wedstrijden" en "Stand" (zie _De wedstrijden_).
Op een telefoon is de volgorde het artikel, het nieuws, de podcasts, de wedstrijden, de stand, het forum en de spellen.
Zonder gegevens van de wedstrijden staat er een zin voor bezoekers.
Lukt het lezen van de wedstrijden niet, dan verdwijnen de twee blokken en schrijft de site de reden in het logboek, zoals bij het artikel; de rest van de pagina blijft werken (zie _Een deel dat niet lukt_).

Lokaal staan er berichten en discussies na `pnpm run import` (zie de [README van de importer](../importer/README.md)).

## Een deel dat niet lukt

Kan een openbare pagina een deel niet lezen, dan laat ze het weg en zegt ze dat in één regel onder de kop, met de link "Probeer het opnieuw" (`src/FailedPartNotice.tsx`, #2449).
Er staat hoogstens één regel, hoeveel delen er ook ontbreken.
Lukt het hoofddeel van een pagina niet, dan staat er de foutpagina.

Bouw je een lezing die de pagina kan overslaan, schrijf de fout dan met `logFailedPart` (`src/part-failure.ts`) en niet met `console.error`.
Lees ook alles voordat de pagina wordt getekend: een component die zelf later leest, komt te laat voor de regel.
Een nieuwe pagina met zo'n lezing zet `<FailedPartNotice />` onder haar kop.
De pagina's die `ThemePage`, `ListPage` of de kop van een wedstrijd gebruiken, hebben hem al.

## De wedstrijden

`/wedstrijden` toont het programma, de uitslagen en de stand van sc Heerenveen 1 (mannen) in het lopende seizoen.
De kaarten met cijfers staan op de themapagina's (zie _De themapagina's van Wedstrijden_).
In het lopende seizoen zijn er op een breed scherm twee gelijke kolommen die elk voor zich doorlopen (`Page.Columns`, #2546): links het programma met de stand eronder, rechts de uitslagen met daaronder de rest van de stand, zoals "Opvallende uitslagen", in een sectie met een naam.
De volgorde in de bron, en dus op een telefoon en voor het toetsenbord, is het programma, de uitslagen, de stand en de rest.
In het lopende seizoen staat onder de regel van een wedstrijd waarvoor een spel van Fans open is een link naar dat spel (`GameLinks`, `openGameLinks`): in Programma "Wat denk je dat het wordt?" (Foarsizzing) en "Welke fjouwer stel jij op?", en in de uitslagen "Wie vond jij de besten?" (Útblinker).
De link staat los van de link naar de pagina van de wedstrijd.
Een seizoen dat voorbij is, heeft de stand in de tweede kolom, vóór de uitslagen in de bron, dus op een telefoon bovenaan.
Onder de stand en onder de uitslagen staat een link naar de themapagina Verloop van hetzelfde seizoen.
Onder de stand is dat "Naar het verloop op de ranglijst", naar de kaart Verloop op de ranglijst (#2588).
Die link staat er alleen als Verloop de kaart heeft: de pagina leest daarvoor de uitslagen van alle clubs (`placePerRoundOf`, `placeLines`).
Onder de uitslagen van de competitie is het "Het verloop van het seizoen", naar de kaart met dat anker.
Op een telefoon staat onder de kop een balk "Op deze pagina:" met een link naar elke kaart (Programma, een link per kaart met uitslagen en Stand; een eerder seizoen heeft geen Programma en noemt de stand Eindstand) (`Page.Shortcuts`, via het slot `@shortcuts` van de layout, in `app/@shortcuts/wedstrijden`); op een breed scherm is hij er niet.
De balk volgt de pagina: de link naar de kaart waar je bent, heeft een rode streep en staat vooraan in de rij.
De stand heeft een zacht vlak (`surface="soft"`), en het programma en de uitslagen zijn wit.
Dezelfde gegevens staan in twee blokken in de zijbalk van de homepage.
De gegevens komen van de importer (zie _De wedstrijden en de stand_ in de [README van de importer](../importer/README.md)) en `@fansite/db/queries` haalt ze op: `listSeasonMatches`, `listSeasonStandings` en `listWikipediaPages`, steeds voor één seizoen.
`getMatchData(season)` in `src/matches.ts` vraagt één seizoen en bewaart het antwoord vijf minuten voor het lopende seizoen en een uur voor een eerder seizoen; zonder seizoen geeft het het lopende (`seasonOf`), en dat doet de homepage altijd.
Elk seizoen heeft één adres: `/wedstrijden` is het lopende seizoen en `/wedstrijden/2025-26` een eerder seizoen (`app/wedstrijden/[seizoen]`).
Het lopende seizoen op zijn eigen adres (`/wedstrijden/2026-27`) verwijst door naar `/wedstrijden`, en een seizoen dat niet in de database staat, een seizoen in de toekomst en een adres dat geen seizoen is, geven "niet gevonden".
Elke gespeelde wedstrijd heeft een pagina op `/wedstrijden/2026-27/2026-10-24-testdorp-fc`: het seizoen, de datum en de `slug` van de tegenstander (`app/wedstrijden/[seizoen]/[wedstrijd]`).
`src/record-data.ts` leest die wedstrijdgegevens (`getPublicRecords`, bewaard zoals de wedstrijden), met elke status.
`isCompleteRecord` laat de regels van `@fansite/shared/match-record` over de wedstrijdgegevens lopen: gegevens die `klaar` zijn en kloppen, zijn af.
Een wedstrijd met gegevens die `bezig` zijn of niet kloppen, heeft een pagina met de melding "We vullen de gegevens van deze wedstrijd nog aan", met `noindex` en zonder plek in de sitemap, en de lijsten linken ernaar.
Een gespeelde wedstrijd zonder wedstrijdgegevens heeft een kleine pagina (`result-page.tsx`, #2744); komen er later gegevens, dan neemt de pagina daarvan het adres over.
Ze toont de clubs, de uitslag en de doelpuntenmakers, de balk Wedstrijdverloop als de doelpunten met een minuut samen de uitslag zijn, en de zin "Van deze wedstrijd hebben we geen opstellingen en geen andere wedstrijdgegevens.".
Heeft de wedstrijd een geschreven verslag, dan zegt de zin alleen dat we de opstellingen niet hebben, en staat de kaart Verslag eronder (#2872).
De kaarten staan zoals op de pagina met wedstrijdgegevens: die van de fans waar cijfers of stukjes voor zijn boven, dan Onderling, Details en, met de andere uitslagen van de ronde, Speelronde.
Daaronder staan de wedstrijd ervoor en erna en "Bronnen".
De bron volgt `matches.data_source`; bij een wedstrijd van de lijst `listedResults` van `@fansite/db` (#2725) staan Wikipedia en RSSSF erbij.
De pagina staat in de sitemap, na de pagina's met wedstrijdgegevens, en wordt bij elk verzoek gemaakt, niet bij de build.
Een link ernaartoe zegt voor een schermlezer "wedstrijd" met de datum, zoals elke link naar een gespeelde wedstrijd.
Een wedstrijd zonder uitslag (`result_unknown`) heeft de pagina "Uitslag onbekend" (`unknown-result-page.tsx`), met `noindex` en niet in de sitemap.
Heeft die wedstrijd een geschreven verslag, dan staat de kaart Verslag onder de zin van die pagina.
Daar heeft de kaart Onderling alleen de kop en de link.
Voor een wedstrijd die nog komt, zie hieronder.
De kaart met de uitslag zegt bovenaan "datum · competitie, ronde", met de ronde met een kleine letter; bij een wedstrijd die niet gespeeld is, staat de aftraptijd achteraan (`matchMeta` in `src/match-format.ts`).
Zij heeft geen lijst met feiten; alleen de pagina zonder uitslag houdt die nog.
Onder de uitslag staan twee kolommen (`columns="wide-main"`, met eigen gebieden in `match-page-parts.tsx`).
Links, 43,5 rem breed, staan Opstelling, Verloop, de Strafschoppenserie en het geschreven verslag.
In Opstelling staat het kleine teken van de uitblinker achter de naam van de speler die de kaart Útblinker als uitblinker toont, niet bij de trainer (`uitblinkerAppearance`, #2914).
Rechts, 18,5 rem breed, staan bovenaan de kaarten van de fans: Útblinker, Foarsizzing, Fjouwer, Fan ’e tribune en "Wat fans ervan vonden".
Daaronder staan Onderling, Details, Cijfers en Speelronde.
Onder elkaar komen de kaarten van de fans direct na de uitslag, dan de linkerkolom en dan de rest; zo staat het ook in de code, en de balk "Op deze pagina:" volgt die volgorde.
Is de wedstrijd nog niet afgelopen (nog niet begonnen of live), dan staat de linkerkolom boven de kaarten van de fans.
Heeft Fan ’e tribune geen stukjes en is er geen andere kaart van de fans, dan staat ze direct vóór Onderling.
De twee kolommen staan naast elkaar vanaf 66 rem breed en 32 rem hoog; smaller staat alles onder elkaar.
Van 52 tot 66 rem breed vult die kolom de ruimte tussen de marges van de pagina (#2938).
Een alinea in een kaart is daar hoogstens 38 rem breed, de kaart zelf niet.
Op papier blijft de kolom daar hoogstens 43,5 rem.
De kaart Onderling (`HeadToHeadCard`, #2908) staat bij een gespeelde wedstrijd en op de Voorbeschouwing (zie hieronder).
Bij een gespeelde wedstrijd zegt ze dit.
Ze telt onze duels met de club tot en met deze wedstrijd, met een balk, één zin in vet met hoogstens één zin erachter in dezelfde alinea (#2925), en de link "Alles over <club>".
`src/match-head-to-head.ts` maakt de zinnen en telt met `meetingsUpTo` en `tallyOf` uit `src/opponents.ts`, zoals de pagina van de club.
Een club zonder pagina krijgt geen link, en kan de club niet gelezen worden, dan is er geen kaart.
Is van een eerdere wedstrijd de uitslag onbekend, dan staan er alleen de balk, de aantallen en de link.
Mist van 1991/92 een wedstrijd tegen die club (`missesMeetings`), dan zegt de kaart dat en noemt ze niets de eerste keer.
"Bronnen" noemt ook de pagina's van Wikipedia van de seizoenen die de kaart telt.
De kaart Details (`MatchFactsCard`) toont het stadion, de toeschouwers ("Zonder publiek" bij 0) en de scheidsrechter; een onbekend gegeven ontbreekt, en zonder gegevens is er geen kaart.
De paren staan onder elkaar (`DescriptionList stacked`, #2925).
De ruststand staat niet op de pagina.
De kaarten van de fans staan in de sectie "Van de fans".
Útblinker, Foarsizzing en Fjouwer staan, waar de plek 40 rem breed is, naast elkaar en even hoog (`CardColumns` met `row`), en Details, Cijfers en Speelronde ook.
Dat is bij een venster van 52 tot 66 rem; in de smalle kolom en op een smaller venster staan ze onder elkaar.
Heeft een redacteur bij de wedstrijd citaten van forumleden ingevoerd (#2187), dan staat bij de kaarten van de fans, onder Fan ’e tribune, de kaart "Wat fans ervan vonden" (`MatchQuotesCard`, #2188).
De kaart staat buiten het deel dat een verversing vervangt, en bij een wedstrijd zonder citaat is er niets, ook geen lege kaart.
Heeft de wedstrijd een geschreven verslag uit het archief van de Fansite (#2872), dan staat onderaan de linkerkolom de kaart Verslag (`MatchReportCard`), en "Verslag" in de balk "Op deze pagina:".
Een verborgen verslag toont de pagina niet, en kan de tekst niet gelezen worden, dan is dat de gewone fout van de pagina.
`readMatchReport` in `src/match-report-read.ts` leest de tekst bij elk verzoek.
`readMatchQuotes` in `src/match-quotes-read.ts` leest de citaten bij elk verzoek, zonder geheugen, zodat een citaat dat een redacteur weghaalt meteen van de pagina is.
Een citaat zonder adres van een bericht op `https://forum.heerenveen.org/` komt er niet op, er staan er hoogstens drie, en de pagina laadt niets van het forum: de links zijn gewone links.
Onder de citaten staat de link naar de draad, als die er is, en een zin met een link naar het contactformulier voor wie zijn bericht weg wil (`/contact?onderwerp=verwijderen`).
De voorvertoning van de wedstrijdgegevens in Beheer toont dezelfde kaart onder Verloop, met daaronder de kaart Details (`MatchPageData.quotes`).
Onder de kolommen staan de vorige en volgende wedstrijd, en de bronvermelding sluit de pagina af, op een breed scherm in de linkerkolom.
Een wedstrijd die nog `scheduled` is, heeft een pagina zodra hij wedstrijdgegevens heeft (`getPublicRecords`): vanaf de aftrap zegt de kop "Live" met de stand uit de doelpunten uit die gegevens (`phaseOf` van `@fansite/db/match-records`, `MatchPageData.phase`), ervoor staat "Nog niet begonnen", de titel en de beschrijving noemen geen stand, en zijn doelpunten tellen nergens mee.
Een pagina van een wedstrijd die live is, ververst zichzelf (`LiveRefresh` in `src/LiveRefresh.tsx`): elke 60 seconden vraagt hij de pagina aan onze eigen server, met `Accept: */*` en zonder cookies, en vervangt hij de delen met `data-live-region` als ze veranderd zijn.
Die delen zijn de melding en de kaart met de uitslag (samen in `Contents`) en de cellen van Opstelling en van Verloop met Strafschoppenserie.
`Contents` heeft geen eigen vorm, dus hij is zelf een flow (`hf-flow`) die de ruimte tussen zijn kaarten zet.
Elke pagina met wedstrijdgegevens markeert die delen, ook na het einde: de verversing die het einde ziet, vervangt ze nog een keer en daarna stopt het verversen.
Stond de focus op "Ververs nu" of op de schakelaar, dan gaat hij naar de regel "Laatst bijgewerkt om".
Hij wacht als het tabblad verborgen is, stopt als de pagina niet meer live is en uiterlijk vier uur na de aftrap, en laat bij een mislukt verzoek de pagina staan.
De regel met `role="status"` zegt alleen een nieuw doelpunt en het einde van de wedstrijd, uit de verborgen regel `LiveState`; zonder JavaScript is er een link "Ververs nu".
`getPublicRecords` bewaart het seizoen met een wedstrijd die live is 15 seconden, en anders 5 minuten.
Op een telefoon heeft de pagina van een wedstrijd, met of zonder wedstrijdgegevens, de balk "Op deze pagina:" vanaf vijf kaarten (`app/@shortcuts/wedstrijden/[seizoen]/[wedstrijd]`, #2489).
Een live verversing laat de balk staan, dus een kaart die erbij komt, krijgt haar link na opnieuw laden.
Een wedstrijd die `scheduled` is, een club heeft en geen wedstrijdgegevens, heeft de Voorbeschouwing op hetzelfde adres, tot er uitslaggegevens zijn (wedstrijdgegevens, of een andere status), dus ook na de aftrap (`getPreviewMatch` in `src/record-data.ts`, `listScheduledMatches` van `@fansite/db/match-records`, de pagina in `preview-page.tsx`).
De kop is `MatchHeader` met fase `upcoming` en de pil "Voorbeschouwing", in een witte kaart zoals de kop van elke wedstrijd, daaronder staat de kaart Nieuws over de tegenstander (hoogstens drie koppen uit `getClubNews`) en de Bron.
Direct na Details staat de kaart Onderling (#2909), met alle duels tot nu toe (`src/preview-head-to-head.ts`).
Ze zegt hoe het ging, noemt een reeks die nog loopt, en zegt wat er is geteld, met het resultaat thuis of uit.
Hebben we de club nooit getroffen, dan staat er alleen dat, zonder link.
Mist van 1991/92 een wedstrijd tegen die club, dan zegt de kaart niet dat iets nooit gebeurde, en zonder bekend duel is er geen kaart.
Is van een eerder duel de uitslag onbekend, dan staan er alleen de balk, de aantallen en de link.
Kunnen de club of de eindstanden niet gelezen worden, dan is er geen kaart.
De kaarten van de smalle kolom staan samen in één `Page.Section`.
De kaart Vorm (#2974) is een `FormTable`: een rij per club, sc Heerenveen eerst, met de tekens van de laatste vijf competitiewedstrijden.
Een pijl opent de wedstrijden van die club in een rij eronder, elk een korte regel (`ShortMatch`) voor die club (#2979): de tegenstander, "thuis" of "uit", de uitslag in de kleur van haar resultaat en de dag erachter.
Alleen een wedstrijd van sc Heerenveen linkt naar haar pagina (`getRecordAddresses`).
Zonder JavaScript is er geen pijl en staan de wedstrijden open.
In een smalle kaart met grote tekst breekt de clubnaam af en staan de tekens onder de naam en de pijl, over de hele tabel (#2978).
Op een telefoon staan de kaarten in de volgorde van de HTML (zie _De kaarten in de smalle kolom van een wedstrijdpagina staan in één sectie_ in `docs/beslissingen/site/`).
De pagina heeft `noindex` en staat niet in de sitemap, en in Programma en in de kaart Wedstrijden op de homepage is de regel met de twee clubs de link ernaar (`getPreviewAddresses`).
Een wedstrijd met gegevens toont altijd die gegevens, ook de geplande wedstrijd met gegevens.
`src/record-view.ts` zet de wedstrijdgegevens om in gewone gegevens (`matchPageDataOf`, het type `MatchPageData` van `src/match-page.ts`), en `buildMatchPage` maakt daar de eigenschappen van de onderdelen van: de gebeurtenissen voor `MatchTimeline`, het veld met de spelers en hun minuten voor `MatchPitch`, de wissels, de doelpuntenmakers van de kop, de balk Wedstrijdverloop en de rondes van de strafschoppenserie.
Een doelpunt van een tegenstander zonder opstelling heeft alleen de naam van zijn scorer: het staat in de kop, in het Verloop en op de balk (`scorerName`, #1934).
De naam is alleen een link als de scorer een spelerspagina heeft (#2472).
Ook een tegenstander in de opstelling is een link als hij die pagina heeft; `matchPageDataOf` geeft het adres mee.
De kleur van de tegenstander (`opponentColour`, uit `clubColourOf` in `@fansite/db/club-colours`: de keuze van de redactie, anders de lijst) vult zijn rondjes op het veld, bij zijn naam en bij de wisselspelers (#1677).
`MatchPageView` (`src/MatchPageView.tsx`) zet die onderdelen op de pagina, uit die gegevens en uit niets anders.
Het voorbeeld bij het formulier van de wedstrijdgegevens (`RecordPreview`, `src/beheer/record-preview.ts`) maakt die gegevens uit de waarden van het formulier en gebruikt datzelfde onderdeel, met `preview` aan.
Het voorbeeld in een eigen venster (`/beheer/wedstrijden/<nummer>/gegevens/voorbeeld`, `RecordWindow.tsx`) krijgt de waarden van het formulier over een `BroadcastChannel` van die wedstrijd (`src/beheer/record-window.ts`), zonder opslag of verzoek aan de server.
In de lijst is de regel met de twee clubs en de uitslag de link naar die pagina (`Match` met `recordHref`); er is geen aparte regel meer met "Het verslag", "Voorbeschouwing" of "Live".
Een schermlezer hoort waar de link heen gaat aan het einde van zijn naam: "wedstrijd" met daarachter de dag van een gespeelde wedstrijd (#2667), "voorbeschouwing" of "live verslag" (`Match` met `preview` en `live`, de sleutels uit `getLiveRecords`).
Ook de lijst met wedstrijden op de pagina van een club linkt zo, met de adressen uit `getMatchPages`.
In de werkbalk (naast de kop vanaf 52 rem, op een telefoon eronder) staat de seizoenskiezer (`SeasonPicker` in `Page.Toolbar`), zolang er meer dan één seizoen is: een formulier dat zonder JavaScript met de knop "Toon" werkt, via `app/wedstrijden/kies`, die doorverwijst (303).
Met JavaScript verdwijnen de knop en het zichtbare label en wisselt de pagina bij een keuze, en met het toetsenbord bevestig je een keuze met Enter; een verborgen regel legt dat aan een schermlezer uit.
Kies je een seizoen voordat het script draait, dan gaat de pagina erheen zodra het start (#2658).
Het lopende seizoen en een eerder seizoen tonen hun uitslagen allebei in een kaart per competitie met wedstrijden (Eredivisie met het anker `uitslagen`, KNVB Beker, Johan Cruijff Schaal, Nacompetitie, Play-offs Champions League, Play-offs Conference League, Play-offs Europa League en Europa League, zonder het woord Uitslagen in de kop; `resultsPerCompetition` en `resultsCardOf`).
Het lopende seizoen heeft de nieuwste uitslag bovenaan en een kaart Programma met alle competities op datum, in de eerste kolom; Stand staat daaronder en de kaarten met uitslagen staan in de tweede kolom (`Page.Columns`), en op een telefoon is de volgorde Programma, uitslagen, Stand.
Een eerder seizoen heeft geen kaart Programma, toont elke kaart van de eerste naar de laatste wedstrijd (`resultsOfSeason`), noemt zijn tabel Eindstand (`standingsCardOf`, met het anker `eindstand`), zet het seizoen op de afbeelding van een kaart en staat niet in de sitemap.
Een pagina met een ander basisadres (zoals `/wedstrijden/resultaten`) gebruikt dezelfde onderdelen: `loadSeasonPage`, `seasonOfAddress` en `pickedSeasonResponse` in `src/season-page.ts`, `seasonFromSlug`, `seasonAddress`, `seasonChoices`, `seasonChoicesWithAll`, `allSeasonsAddress` en `pickedAddress` in `src/seasons.ts`, `getMatchSeasons` en `getMatchData` in `src/matches.ts`, `SeasonPicker` en `Page.Toolbar` uit het designsysteem, en een route naast de pagina die `pickedSeasonResponse` aanroept, zoals `app/wedstrijden/kies/route.ts`.
Lukt het lezen niet, dan toont `/wedstrijden` de foutpagina, zoals `/bronnen`.

- **Programma:** alle wedstrijden die nog niet zijn begonnen, op volgorde van de dag, ook een uitgestelde wedstrijd (die zegt "Uitgesteld").
  Een geannuleerde wedstrijd staat er niet in: hij wordt niet meer gespeeld en staat in Uitslagen, in zijn speelronde, met "Geannuleerd".
  Een wedstrijd is begonnen als zijn aanvangstijd voorbij is, of, zonder aanvangstijd, als zijn dag in Nederlandse tijd voorbij is (`overviewOf` in `src/matches.ts`, met het moment van het verzoek).
  Een weekend telt tot het einde van zijn laatste dag.
- **Een speler met zijn volledige naam:** in de doelpuntenregel, boven de score, in zinnen, lijsten en tabellen staat de volledige naam (#1714).
  De doelpuntenregel toont de naam van de persoon van het doelpunt, en zonder persoon die van de bron (`shownGoalName`).
  Alleen het veld van de wedstrijdpagina en de namen op het veld van "Jouw vier" tonen de achternaam.
- **De hoofdletter:** een achternaam die vooraan staat, zonder voornaam of beginletter, begint met een hoofdletter (`capitaliseName` in `@fansite/shared/player-name`).
  Een query voor bezoekers gebruikt daarvoor `nameInFront` uit `@fansite/db/shown-name`; het beheer en lijsten op achternaam houden de naam zoals hij is opgeslagen.
- **De namen op het veld van "Jouw vier":** delen twee spelers in de selectie een achternaam, dan staat de beginletter ervoor, en de hele voornaam bij dezelfde beginletter (`withLeads` in `src/player-name.ts`).
- **De beginletter op de wedstrijdpagina:** een speler van ons krijgt op het veld de beginletter van zijn voornaam voor zijn achternaam, zoals `J. Drost`, als een andere persoon met dezelfde achternaam (het voorvoegsel telt mee) in `players` een seizoen heeft dat hooguit één seizoen van een seizoen van hem afligt (`leadOfNamesake` in `src/player-name.ts`).
  Hebben ze dezelfde beginletter, dan komt de hele voornaam.
  Een speler van ons zonder persoon, voornaam of achternaam blijft zoals hij is.
  De wissels, het verloop en de lijst van een team dat niet op het veld staat tonen de hele naam, en de zin voor een schermlezer ook.
- **De tegenstander op het veld:** op het veld staat een speler van de tegenstander zonder voornaam (`shortOpponentNames` in `src/player-name.ts`).
  Met een persoon komt de naam uit de persoon, anders valt het eerste woord weg.
  Een naam van één woord, of een die met een voorvoegsel begint, blijft heel.
  Delen twee spelers van de tegenstander in de wedstrijdgegevens een naam, dan krijgen ze de beginletter van hun voornaam, of de hele voornaam bij dezelfde letter.
- **Stand:** de volledige tabel met een balk naast de punten, en een bijschrift met de dag waarvoor de stand geldt; alleen een schermlezer krijgt dat bijschrift.
  Heeft een club een puntenaftrek, dan staat onder de tabel een regel als "FC Twente: 6 punten aftrek."; de punten in de tabel zijn die na de aftrek, en "Laatste 5" heeft de regel niet.
  Een eerder seizoen noemt de kaart en het bijschrift "Eindstand", met het anker `eindstand`.
  Een club met een lijst van namen staat er met de naam die hij had op de dag waarvoor de stand geldt (`valid_on`), en in de uitslagen van Speelronde en "Laatste 5" met de naam van de dag van de uitslag (`played_on`).
  Opvallende uitslagen heeft dezelfde namen als de stand van dat seizoen.
  Een club zonder lijst, een naam die bij geen club hoort en een dag vóór de eerste start van een lijst houden de tekst van Wikipedia, en sc Heerenveen houdt altijd zijn eigen schrijfwijze.
  De naam komt uit `withTableNames` en `nameBookOf` in `src/season-names.ts`, bij het laden van het seizoen in `src/matches.ts`; de tabellen `standings` en `league_results` en de tabellen van de groepen in Europa blijven zoals ze waren.
  Een club die van naam verandert op een dag midden in een seizoen telt als één club in "Laatste 5" en in Verloop op de ranglijst (`identityOf`).
  De balk verdwijnt op een smalle plek.
  Is bij een wedstrijd van het lopende seizoen de uitslag er twee uur na de aanvang nog niet (`standingsLag` in `src/matches.ts`, op `lacksResult`), dan staat onder de tabel "Gegevens nog niet bijgewerkt" (`StandingsBehind` in `src/MatchViews.tsx`), in `Text appearance="meta"`, in hetzelfde rood als "Gegevens nog niet beschikbaar" (`hf-text-missing`) en boven de link.
  Een Eindstand krijgt de regel niet, een kaart zonder tabel ook niet, en de afbeelding van de kaart laat haar weg (`data-hf-card-share-skip`).
  Onder de kop staat een schakelaar (`StandingsSwitch` in `src/StandingsSwitch.tsx`, een `SwitchLinks` in de kleine maat) met "Hele seizoen" en "Laatste 5".
  "Hele seizoen" is de standaard en heeft geen parameter; "Laatste 5" is `?stand=laatste-5`, en elke andere waarde is "Hele seizoen" (`parseStandingsView` in `src/standings-view.ts`).
  De links eindigen op het anker van de kaart, en de seizoenskiezer neemt de keuze niet mee.
  De tabel van "Laatste 5" telt per club de vijf wedstrijden die het laatst zijn gespeeld (`lastFiveStandings` in `src/last-five.ts`).
  De wedstrijden van sc Heerenveen komen uit `matches` en die van de andere clubs uit `league_results`, en `getLeagueResults` in `src/matches.ts` bewaart die per seizoen zoals `getMatchData`.
  De schakelaar staat er alleen in het lopende seizoen: een Eindstand heeft hem niet, en `?stand=laatste-5` geeft daar de gewone kaart.
  Hij staat er als elke club hoogstens één uitslag minder heeft dan het aantal gespeelde wedstrijden in de stand, omdat de pagina's van Wikipedia los van elkaar worden bijgewerkt (`hasEnoughLeagueResults`); anders blijft de kaart zoals hij was.
  Het bijschrift van "Laatste 5" noemt de dag van de laatste uitslag in onze gegevens, niet de dag van de stand.
- **Uitslagen:** alle wedstrijden die zijn begonnen, in een kaart per competitie met wedstrijden, in de volgorde Eredivisie, KNVB Beker, play-offs (`resultsPerCompetition`).
  Het lopende seizoen heeft de nieuwste bovenaan, een eerder seizoen begint bij de eerste wedstrijd (`resultsOfSeason` in `src/matches.ts`).
  Zonder uitslag is er één kaart Uitslagen met zijn zin.
  Een kaart noemt de competitie niet in de regel (`withCompetition` van `MatchLines`), want de kop noemt haar, elke kaart heeft de legenda van zijn eigen wedstrijden, en de link naar het verloop van het seizoen staat in de kaart Eredivisie.
  Programma houdt alle competities bij elkaar en noemt haar wel.
  `Match` zegt niet "Thuis" of "Uit", en zet met de competitie de dag en het stadion bovenaan en de competitie met de ronde onderaan; zonder de competitie begint de regel met de ronde.
  Het stadion is de naam die het stadion had op de dag van de wedstrijd, voor een wedstrijd die aan een stadion gekoppeld is (`stadiumOnTheDay` in `@fansite/db/stadiums`, #1301); een wedstrijd zonder stadion toont de tekst van de bron.
  Een gespeelde wedstrijd op neutraal terrein noemt haar stadion op de wedstrijdregel (`MatchLine`, #2823).
  Dat geldt ook voor de pagina van een wedstrijd en voor het zoeken in wedstrijden.
  Een wedstrijd zonder uitslag staat er ook in, en zegt twee uur na de aanvang "Gegevens nog niet beschikbaar" (zonder aanvangstijd vanaf de dag erna).
  De zin komt van `lacksResult` in `src/matches.ts` en de eigenschap `resultMissing` van `Match`, en verdwijnt zodra de wedstrijd een score heeft.
  Een wedstrijd met een `note` in de database (een gestaakte wedstrijd die later is uitgespeeld) toont die tekst als laatste regel onder de wedstrijd, ook onder die zin.
  `MatchLine` in `src/MatchViews.tsx` geeft hem door aan `Match`.
  Programma, Uitslagen en de kaart Wedstrijden op de pagina van een club gebruiken dezelfde `MatchLine`.
  De kaarten die een record uitkiezen (Uitschieters en "Onze uitslagen tegen …") tonen de korte wedstrijdregel (`ShortMatch`) met de dag erachter (`MatchWithDay`), zonder competitie en ronde.
  Een wedstrijd met een eigen pagina is een link.
  Een seizoen leest de adressen met `readRecordAddresses`, alle seizoenen en de pagina van een club met `getMatchPages`; lukt dat niet, dan staat de kaart er zonder links.
  De nul gehouden toont geen `Match` maar een `ShortMatch` per wedstrijd (zie _De spelers_).
  Die kaarten zijn een `DescriptionList` met `stacked`: de naam van het record is de `dt`, zodat een schermlezer de naam bij de wedstrijd hoort.
  Een cijfer staat er alleen als het iets toevoegt aan de uitslag (`DescriptionList.Record`): de doelpunten bij de meeste doelpunten, de minuut bij het vroegste en het laatste doelpunt, met de speler als houder, en het aantal keer dat strafschoppen beslisten, met eronder hoe vaak we wonnen.
  De `dt` zegt alleen de naam.
  De kaart Strafschoppen zet haar twee cijfers naast elkaar, met `short`, en de gemiste strafschoppen als een tweede paar eronder.
  De gemiste komen uit de wedstrijdgegevens (`match_incidents`) en, voor een wedstrijd zonder gegevens, van Wikipedia (`match_penalty_misses`); die van de tegenstander ook bij gegevens zonder spelers van de tegenstander; `listSeasonMatches` en `listAllMatches` geven ze als `missedPenalties`.
- **Homepage:** het blok "Wedstrijden" toont in één lijst de vorige wedstrijd (de eerste van Uitslagen, ook zonder uitslag, maar niet een geannuleerde) en de volgende (de eerste in het programma die een datum heeft, dus niet een uitgestelde).
  Beide zien eruit als de bovenste regel van Uitslagen en van Programma op de pagina Wedstrijden: `MatchLines` tekent ze op beide plaatsen, met dezelfde links (`getRecordAddresses`, `getPreviewAddresses`) en dezelfde kleine regels, alleen met de competitie op de regel.
  Het blok "Stand" toont drie clubs met sc Heerenveen in het midden, als dat kan, zonder balk naast de punten, en onder de tabel dezelfde regel "Gegevens nog niet bijgewerkt" als de kaart Stand op Wedstrijden.
  De blokken linken naar "Alle wedstrijden" en "De volledige stand" (`/wedstrijden#stand`).

Een wedstrijd is een `Match` uit het designsysteem, de stand een `StandingsTable`.
De aftrap staat in Nederlandse tijd (`src/match-format.ts`), zoals "zo 1 nov 14:30", met het jaar als dat niet dit jaar is.
Is de aftrap nog niet bekend, dan staat er het weekend, zoals "weekend 12–14 februari", uit `date_text`; een uitslag heeft alleen de datum met het jaar, zoals "18 okt 2026", zonder weekdag.
Onderaan de zijbalk staat de bronvermelding (`SourcesDisclosure`) in een doorzichtige kaart (`Card` met `surface="transparent"`), zodat de tekst op één lijn staat met de tekst in de kaarten erboven.
Ze staat dicht, op elke pagina en voor elk aantal pagina's: een `details` met een `summary` die "Bronnen" zegt, zonder link.
De link naar de pagina van een stand heet "Eerste divisie 1992/93" als de titel van de pagina met "Eerste divisie" begint, en anders "Eredivisie 2026/27" (`creditName` in `src/match-format.ts`).
Eén klik noemt elke bron: Wikipedia eerst, met de licentie, een link naar elke pagina van Wikipedia die de import las, de tijd van de laatste keer lezen en de zin dat onze wedstrijdgegevens ook CC BY-SA 4.0 zijn.
De regel "Bronnen" is zonder klik te zien (principe 4 van de Redactie), en de namen van de bronnen zijn één klik verder.
Een pagina heeft één bronvermelding van wedstrijd- en spelersgegevens: die uitklap, en op de homepage de korte regel (#1120).
Ook de pagina's over alle seizoenen, de zoekpagina's en de pagina's van Fans hebben die uitklap, met alle artikelen (#2168).
`seasonsCredit` (`src/all-seasons-credit.tsx`) maakt haar voor de seizoenen die een pagina toont: de artikelen van de wedstrijden en standen, en die van de selecties.
De pagina's met de spellen van Fans noemen alle seizoenen vanaf 2026/27, het eerste seizoen met spellen.
Kan het lezen van de artikelen niet, dan staat de pagina er zonder uitklap en komt de fout in het log.
Wedstrijden uit de gegevens van de sc Heerenveen Fansite zelf (1990 tot 2007, `data_source = 'oude-fansite'`) zijn onze eigen gegevens.
`sourceOf` (`src/match-sources.ts`) leest de bron van de wedstrijden op de pagina of de kaart: Wikipedia, het archief en het jubileumboek "100 jaar vv & sc Heerenveen (2020)".
Het archief alleen geeft geen bronvermelding.
Allebei geeft `SourcesDisclosure` met `archive`, dat in de uitklap zegt dat oudere wedstrijden van de sc Heerenveen Fansite komen.
Een wedstrijd uit het boek (`data_source = 'jubileumboek'`) telt ook mee voor de bronnen die ze eerst had (`previous_sources`).
Staat er een wedstrijd uit het boek op de pagina, dan noemt de uitklap het boek, met de zin dat die gegevens niet onder CC BY-SA 4.0 vallen.
De zinnen staan in `src/centenary-book-credit.ts`.
De korte regel noemt het boek niet.
De afbeelding die je met de cameraknop van een kaart maakt, noemt geen enkele bron.
Of de redactie iets van een wedstrijd invulde, leest `editorEntered` van `@fansite/db`.
De zinnen over onze eigen gegevens (`edited`, en `wikidata` voor de pagina Spelers) staan in de uitklap, niet eronder.
Onze bronnen heeft er de kaart "Wedstrijden, standen en spelers" voor (anker `wedstrijden-en-spelers`), zonder lijst van artikelen: die staan in de uitklap van elke pagina.
Een pagina met pagina's van Wikipedia (voor de stand) noemt Wikipedia altijd.
De lijst van de tegenstanders noemt de bronnen van alle wedstrijden in de database (`getMatchSource`).
Een gespeelde wedstrijd toont alleen de datum met het jaar, ook zonder aftrap in de database, dus een wedstrijd uit het archief heeft nooit "tijd nog niet bekend" of een weekend.
Ze werkt zonder JavaScript en met het toetsenbord.
Ze linkt niet naar de geschiedenis van die pagina's: Wikipedia ziet een link naar het artikel als een goede bronvermelding, en de auteurs staan in de geschiedenis van het artikel.
Onder de twee blokken op de homepage staat alleen "Bron: Wikipedia".
De pagina's komen uit `wikipedia_pages` (alleen die van de wedstrijden, niet de pagina van de selectie); zonder gegevens van de wedstrijden staat er ook geen bronvermelding.
De pagina's laden niets van een ander domein en hebben geen JavaScript nodig, en er staan geen clubwapens, alleen de namen.

`pnpm test:a11y` gebruikt de verzonnen wedstrijden, stand en uitslagen van alle clubs van de seed (`madeUpMatches`, `madeUpTable` en `madeUpLeagueResults`), met de pagina's die ze bronnen (`madeUpWikipediaPages`).
Vijf verzonnen wedstrijden van de sc Heerenveen Fansite (`madeUpOldMatches`, in 1992/93, 1996/97 en 2004/05) laten de nieuwe competities, een dag zonder tijd en de bronvermelding van het archief zien.
De verloren kwartfinale van de beker in 1996/97 is een afgelopen bekerseizoen, zodat Beker de kaart Hoe ver we kwamen heeft.
De achtste finale van 1992/93, verloren na verlenging tegen dezelfde club, geeft Uitgeschakeld door een rij en Per seizoen een "n.v.".
Met de bekerwedstrijden van het lopende seizoen, een na verlenging en twee na strafschoppen, heeft elke rij van Beslissing een wedstrijd.
Voor de pagina van Testdorp FC zet ze er drie oudere wedstrijden bij (`e2e/older-meetings.ts`).
Die club heeft dan vijf gespeelde wedstrijden en zijn pagina toont de rij "Laatste wedstrijden".
De andere clubs hebben er minder en hebben geen rij.

## De themapagina's van Wedstrijden

Wedstrijden is wat je opzoekt, een lijst van wedstrijden en de stand.
Wat uit veel wedstrijden volgt, een telling, een rangorde of een verloop, staat op acht themapagina's: Verloop, Resultaten, Doelpunten, Records, Historie, Beker, Europa en Rondom (#1812, #1938, #2702).
Samen vervangen ze de pagina Cijfers: alles onder haar adres is "niet gevonden", zonder omleiding, omdat de site toen nog niet openbaar was (#1817).
Resultaten, Doelpunten en Rondom staan op `/wedstrijden/<thema>` (het lopende seizoen), `/wedstrijden/<thema>/<seizoen>` en `/wedstrijden/<thema>/alle`, met `<thema>` `resultaten`, `doelpunten` of `rondom`.
Verloop staat op `/wedstrijden/verloop` en `/wedstrijden/verloop/<seizoen>`, zonder `/alle`.
Records en Historie tellen alle seizoenen en staan alleen op `/wedstrijden/records` en `/wedstrijden/historie`.
Beker en Europa tellen op `/wedstrijden/beker` en `/wedstrijden/europa` alle seizoenen en hebben daaronder een pagina per seizoen, `/wedstrijden/beker/<seizoen>` en `/wedstrijden/europa/<seizoen>`, ook voor het seizoen van nu (#2805, #2806).
Tot 4 december 2026 waren Beker en Europa één pagina, op `/wedstrijden/beker-en-europa`.
Dat adres is nu "niet gevonden", zonder omleiding (#1938).

- **De balk "Op deze pagina:":** een themapagina met vijf kaarten of meer heeft hem, ook die van Spelers (#2489).
  De pagina maakt één lijst van haar kaarten (`pageCards` in `src/page-cards.tsx`), en het slot `app/@shortcuts` maakt de balk uit dezelfde lijst.
  Een nieuwe kaart komt in die lijst, met een anker op haar kop en een korte naam.
- **De opbouw** staat in `ThemePage` (`src/ThemePage.tsx`), en elke themapagina gebruikt haar: het thema als enige kop van niveau 1, de keuzes ernaast, de kerngetallen met desgewenst een regel eronder (`line`), desgewenst een kaart over de hele breedte (`full`), twee kolommen en de bronvermelding.
  `columns="side"` geeft een brede en een smalle kolom, `columns="equal"` twee even brede.
  Van 52 tot 66 rem breed en vanaf 32 rem hoog zijn ook de kolommen van `side` en `narrow-side` even breed, zodat de ruimte ertussen in het midden van het venster ligt (#2937).
  Dat geldt voor elke pagina met twee kolommen, ook in het beheer.
  Wedstrijden zoeken (`start-side`) en de pagina van een wedstrijd (`wide-main`) doen niet mee.
  Een lijstpagina met een brede tabel (`ListPage` met `wide`: `columns="wide-list"`) neemt daar de hele breedte.
  Elke kolom is een sectie met een naam, en elke kaart een kop van niveau 2.
  Een pagina zonder keuzes geeft geen `choices`.
  De volgorde in de bron is de volgorde op een telefoon.
- **De keuzes:** `ThemeChoices` is de seizoenskiezer, met "Alle seizoenen" eerst, en de schakelaar van de competitie.
  De kiezer gaat via `<adres>/kies` (`pickedSeasonResponse`).
  Een pagina biedt alleen een keuze als elke kaart haar volgt: Verloop geeft alleen de seizoenskiezer, en Records en Historie alleen de schakelaar.
- **Niets te tonen:** `notice` zet een zin in de plaats van de kerngetallen en de kaarten.
  `NoMatchesYet` is die zin voor een seizoen zonder gespeelde wedstrijd, met de weg naar het vorige seizoen en, behalve op Verloop (`allSeasons={false}`), naar alle seizoenen, en `ThemeNotice` voor een eigen zin.
- **De gegevens:** `loadSeasonPage` voor een seizoen, en `loadAllSeasons`, `readSearchableMatches` en de titel en beschrijving uit `src/theme-data.ts`.
  Het lopende seizoen is nooit "niet gevonden".
- **Resultaten** (`app/wedstrijden/resultaten`): vier kerngetallen (`resultsKeyFigures`), in de brede kolom Uitslagen geteld, Hoe de wedstrijden verlopen (`MatchFlowCard`, geteld door `matchFlowOf`) en Speelmoment (`WeekdaysCard`, met de tellingen `weekdaysOf` en `kickoffHoursOf`), en in de zijkolom Thuis en uit en de kaart "Tegen wie?".
  De punten per wedstrijd tellen elke wedstrijd van de keuze, met de punten voor winst van de pagina (zie _De punten voor winst_).
  Thuis en uit (`HomeAwayCard`) toont per cijfer een balk, thuis tegenover uit (`MatchFigures`), met de tabel voor een schermlezer.
  Thuis is blauw en uit zand.
  Telt de kaart een wedstrijd op neutraal terrein, dan is het altijd een balk, met neutraal terrein in grijs als derde deel in het midden (#2966).
  Zonder zo'n wedstrijd staat er bij minder dan 4 gespeelde wedstrijden thuis of uit de tabel.
  Hoe de wedstrijden verlopen telt de wedstrijden van de keuze en zegt dat onder de tabellen, of onder de zin als er geen tabellen zijn (zie hieronder).
  De punten staan er alleen als elke getelde wedstrijd een competitiewedstrijd is.
  Kennen we van minder dan de helft van de wedstrijden van de keuze de minuten van de doelpunten, dan toont de kaart alleen een zin en de regel over de competitie: "Van maar 1 van de 34 wedstrijden kennen we de minuten van de doelpunten."
  Er zijn dan geen tabellen en er is geen knop voor een afbeelding, en bij precies de helft staan ze er wel.
  Zonder doelpunt met een minuut zegt een seizoen dat voorbij is "Van 2007/08 kennen we geen doelpunten met een minuut."
  Bij alle seizoenen staat er dan "We hebben nog geen doelpunten met een minuut."
  Hebben sommige doelpunten wel een minuut, maar telt de kaart zo geen doelpunt, dan zegt ze van hoeveel wedstrijden we de minuten niet kennen.
  De twee tabellen staan naast elkaar waar de kaart breed genoeg is (`beside` op `DataTable.More`), en daar staan de rijen Wij en Zij onder Eerste doelpunt.
  Speelmoment heeft een schakelaar tussen de dagen van de week en de uren van de aftrap, en een keuzelijst die de ene tabel op het andere filtert (`DayTimeSwitch`).
  De keuzes wisselen in de browser en staan niet in het adres; zonder JavaScript zie je de dagen met alle tijden.
- **Doelpunten** (`app/wedstrijden/doelpunten`): drie kerngetallen (`goalsKeyFigures`), in de brede kolom Doelpunten per kwartier op het sterke vlak, met een staafgrafiek met per kwartier een staaf voor en een staaf tegen (`BarChart` met `tight`), een zin over het laatste kwartier als dat de meeste doelpunten had, en daaronder de tabellen (een per helft), naast elkaar waar ze passen; met 1 tot en met 7 doelpunten met een minuut is de kaart één zin, en Doelpunten in een wedstrijd (`GoalsInAMatchCard`, met de telling `goalsInAMatchOf` en de schaal `goalsScaleOf`: twee staven per aantal doelpunten, met `BarChart.WithTable`: de tabel staat naast de grafiek vanaf 40rem, en de brede kolom is smaller, dus hier staat ze eronder), en daaronder Per linie (zie hieronder), en in de zijkolom De nul gehouden, Strafschoppen en de kaart "Wie scoorden?".
  De kaart Per linie (`#per-linie`, `GoalsPerLineCard` in `src/GoalGroupsCards.tsx`, geteld door `goalsByLineOf` met `getPersonTraits`, #2688) is op het zachte vlak één balk in delen (`SplitBar` met getallen en legenda) met onze doelpunten van aanvallers, middenvelders, verdedigers en, als die scoorden, doelmannen (grijs); balk en legenda zijn decoratie, een verborgen zin noemt de aantallen.
  Met 1 tot en met 3 doelpunten is de zin de inhoud.
  Kennen we niet van elk getelde doelpunt de linie van de maker, dan is de kaart één zin (bij een seizoen met dat seizoen), en zonder enkel doelpunt met een bekende linie zegt een seizoen dat we er nog geen kennen.
  Over alle seizoenen telt ze de doelpunten van alle seizoenen; zonder doelpunt met een bekende linie staat ze er niet.
  De nul gehouden toont bij een seizoen alle wedstrijden waarin we de nul hielden, in één lijst (`CleanSheetList`, zie _De spelers_).
- **Rondom** (`app/wedstrijden/rondom`): een brede en een smalle kolom, bij een seizoen met in de brede Toeschouwers en in de smalle Scheidsrechters in Nederland en Scheidsrechters in Europa, en tot drie kerngetallen (`aroundKeyFigures`): het aantal scheidsrechters, het gemiddelde thuis en de drukste thuiswedstrijd.
  Een kerngetal zonder gegevens ontbreekt.
  Bij alle seizoenen staan in de brede kolom Toeschouwers en daaronder Scheidsrechters in Nederland, en in de smalle Scheidsrechters in Europa en daaronder Stadions.
  Toeschouwers is daar `AttendanceRecordsCard`, met een lijn van het gemiddelde thuis per seizoen, toont Scheidsrechters in Nederland de eerste 20 plaatsen, met een link naar de lijstpagina met alle scheidsrechters in Nederland.
  Zonder kaart voor de tweede kolom heeft de pagina er geen.
  Een seizoen zonder aantal toeschouwers en scheidsrechter zegt dat in een zin, met een link naar alle seizoenen.
  Het lopende seizoen zonder gespeelde wedstrijd heeft de zin van `NoMatchesYet`.
- **Verloop** (`app/wedstrijden/verloop`): in de brede kolom Vorm en Verloop op de ranglijst, en in de zijkolom Reeksen en Uitschieters.
  De eerste twee tellen de competitie van het seizoen, en Reeksen en Uitschieters elke wedstrijd.
  Elke kaart zegt dat op haar laatste regel.
  Vorm houdt bij een afgelopen seizoen het seizoen ervoor als stippellijn in de grafiek, met een zin en een kolom in "Per speelronde" voor wie de grafiek niet ziet (`src/season-comparison.ts`, #1826, #2546).
  Dat gebeurt alleen als we van beide seizoenen alle uitslagen van de competitie hebben.
  Het lopende seizoen staat alleen.
  Uitschieters (`#uitschieters`, `ExtremesCard`) toont de grootste zege en nederlaag, de wedstrijd met de meeste doelpunten en ons vroegste en laatste doelpunt, met onderaan "Alle wedstrijden".
  Bij een gelijk doelsaldo is de wedstrijd met meer doelpunten de grotere zege of nederlaag, en daarna de nieuwste (`compareResults`).
  Dat geldt ook op Records, op Uitschieters van alle seizoenen en op de pagina van een club.
  De cijfers van de grafiek staan als tekst in "Per speelronde".
  De pagina leest `?competitie=` niet.
  De drie kerngetallen (`seasonKeyFigures`) zijn van de competitie: onze plek, de punten en de gespeelde wedstrijden.
  Ze komen uit onze rij van de stand, die ook de wedstrijden telt waarvan we de uitslag niet kennen en de punten geeft zoals ze waren: 2 voor winst tot 1995, na aftrek.
  Zonder rij met een gespeelde wedstrijd tellen ze de uitslagen, met de punten voor winst van dat seizoen en zonder plek.
- **Records** (`app/wedstrijden/records`, #2702): een brede en een smalle kolom, zonder seizoenskiezer en kerngetallen.
  In de brede staan Uitschieters (`AllSeasonsExtremesCard`) en Reeksen (`RecordStreaksCard`), en in de smalle Mijlpalen.
  Onder de kaarten staat een link naar Records van de spelers (`/spelers/records`).
  Uitschieters toont de grootste zege en nederlaag, de wedstrijd met de meeste doelpunten en hoe vaak strafschoppen beslisten.
  Reeksen toont eerst de langste reeks zonder nederlaag en zonder zege (`recordsOf`), met het aantal wedstrijden als cijfer en elk seizoen als link naar de Uitschieters van dat seizoen op Verloop.
  Daaronder staat de tabel met de langste reeksen zeges (`winStreaksOf`); zonder twee zeges op rij staan er alleen die twee records.
  Beide kaarten Uitschieters zeggen onderaan van hoeveel wedstrijden we de uitslag niet kennen, en hebben zonder uitslag dezelfde zin (`noRecordsSentence`).
  Alles volgt de schakelaar, behalve Mijlpalen, die alleen de Eredivisie telt.
- **Historie** (`app/wedstrijden/historie`): de kaart Onze plek per seizoen met de grafiek van onze plek over de hele breedte (`PlaceBySeasonCard`), en daaronder twee even brede kolommen met links Seizoenen in cijfers (`SeasonsCard`), Per competitie en de kaart "Eredivisie sinds 1990/91" en rechts Resultaten per hoofdtrainer.
  Per competitie (`CompetitionTallyCard`, #1938) heeft een regel voor elke soort competitie van de keuze en elke Europese beker, zonder regel Europa: bij Beker de KNVB Beker en de Johan Cruijff Schaal, bij Europa elke Europese beker.
  Een regel linkt naar Zoeken in wedstrijden, met die competitie gekozen, en de regel onder de tabel zegt wat de kaart telt.
  Alles volgt de schakelaar, behalve onze plek, die van de competitie van het seizoen blijft.
  Seizoenen in cijfers toont de vijf nieuwste, en bij meer seizoenen is de link "Alle 37 seizoenen" naar de lijstpagina de laatste regel (zie _Lijstpagina's_).
  Elk seizoen in Seizoenen in cijfers linkt naar zijn pagina Verloop.
  Onder de grafiek staan wat ze toont, waar de cijfers staan, met een link naar de lijstpagina, de afgetrokken punten en de seizoenen in de Eerste divisie; onder de tabel de link, wat de cijfers tellen en welke competitiewedstrijden ontbreken.
  De vier kerngetallen (`historyKeyFigures`) zijn het aantal seizoenen met een wedstrijd van de keuze, de wedstrijden, gewonnen–gelijk–verloren en de doelpunten.
  De hoofdtrainers in Onze plek per seizoen: de periodes uit de tabel met de staf snijden de grafiek in vlakken met de achternamen erin, en onder de grafiek staat het ingeklapte lijstje "De 18 hoofdtrainers met hun periode" (`PlaceBySeasonCard`, `CoachPeriods`).
  `coachSlicesOf` (`coachSlices.ts`) zet de periodes op de plekken van de grafiek, en `nameRowsOf` (`nameRows.ts`) geeft elke naam een rij voor elke breedtestap van `BarChart`, uit de letterbreedtes in `name-widths.json` en met de letterafstand van WCAG 1.4.12.
  De huidige hoofdtrainer krijgt als eerste een rij.
  Dat bestand maakt `pnpm --filter site measure-name-widths`; draai het opnieuw als het lettertype of zijn versie verandert, en controleer daarna de rijen met `pnpm test`.
  De breedte van de plot per stap staat in `name-plots.ts`, en `e2e/coach-slices.spec.ts` meet ze in de browser.
  Zonder staf, of zonder hoofdtrainer met een periode, is de grafiek alleen de lijn.
- **Verloop op de ranglijst:** een witte kaart op Verloop (anker `#verloop-op-de-ranglijst`, `PlacePerRoundCard` in `src/PlacePerRoundCard.tsx`, #411, tot #1816 op `/wedstrijden`), met de laatste regel "Alleen de Eredivisie".
  De lijn is `BarChart.Trend` met plek 1 bovenaan en de speelrondes onderaan; ze is voor een schermlezer verborgen.
  De x-as heeft een streepje met een getal bij ronde 1, een kwart, de helft, driekwart en de laatste ronde (1, 8, 17, 25 en 34), de y-as bij plek 1, de helft en de laatste plek (1, 9 en 18) (`axisTicks` in `src/placeHistory.ts`), en de tooltip zegt "Ronde 12: plek 4" met alleen de plek vet.
  Bij elke nieuwe hoofdtrainer na de eerste staat een gestreepte lijn op de rand tussen twee rondes (`dividers` van `BarChart`, #992).
  Boven een gesloten `Disclosure` staat een beschrijvingslijst (`DescriptionList`) met de hoogste en de laagste plek (met alle rondes, `roundRanges` en `placeLines` in `src/placeHistory.ts`).
  Eén hoofdtrainer staat daaronder in een alinea met de naam; meer hoofdtrainers staan in een lijst, elk met de rondes en de plek van begin naar einde op een tweede regel ("Ronde 1–12 · plek 5 → 9", `coachLines` en `coachText`; de rondes komen uit de wedstrijden).
  Een schermlezer hoort "t/m" bij het streepje en "naar" bij de pijl.
  De uitklapper heeft twee tabellen naast elkaar met Ronde, # en P, ronde 1 bovenaan: de eerste helft van de rondes van het seizoen en de rest.
  `placePerRoundOf` in `src/matches.ts` rekent de stand na elke ronde uit `league_results` (punten, doelsaldo, doelpunten voor, dan de naam).
  De lijn loopt tot de laatste ronde waarin we een uitslag hebben, ook als er daarvoor een wedstrijd ontbreekt (#2119).
  De plek na een ronde telt de uitslagen van die ronde en van de rondes ervoor.
  Een uitgestelde wedstrijd telt mee bij zijn eigen ronde zodra hij gespeeld is.
  Het laatste punt telt alle bekende uitslagen, ook die van een latere ronde.
  Mist een ronde een uitslag, dan heeft haar rij in de tabel een sterretje, met één regel uitleg onder de tabellen.
  Dat is geen `footnote` van `DataTable`: die zet een regel onder elke tabel, en in een `DataTable.Group` schuift de tweede tabel dan weg.
  Een seizoen zonder stand, met afgetrokken punten of zonder één ronde met de uitslagen van alle clubs heeft de kaart niet.
- **Beker** (`app/wedstrijden/beker`) en **Europa** (`app/wedstrijden/europa`): alle seizoenen, zonder keuze van competitie, en de pagina's lezen `?competitie=` niet (#1938).
  Beide hebben een seizoenskiezer met "Alle seizoenen" en de seizoenen met een wedstrijd in die competitie (`CompetitionSeasonPicker`, routes `beker/kies` en `europa/kies`).
  Beker heeft Per seizoen in de brede kolom, en Hoe ver we kwamen (`CupRoundsCard`, #1939), Uitgeschakeld door (`CupEliminatedByCard`, #1944) en Beslissing (`CupEndingsCard`, #2020) in de smalle kolom Meer over de beker.
  Hoe ver we kwamen telt per ronde vanaf de achtste finale hoeveel seizoenen daar eindigden, en `src/cup-rounds.ts` rekent dat uit met de seizoenen van Per seizoen.
  Uitgeschakeld door telt per seizoen de club die ons als laatste versloeg, ook in de finale, en `src/cup-eliminated-by.ts` rekent dat uit met dezelfde seizoenen.
  Een club telt met de naam en de pagina die Tegenstanders haar geeft, niet met de naam van die dag.
  De clubs van twee keer of meer staan in een tabel met een link naar hun pagina, die van één keer in een zin eronder, elk ook met een link.
  Beslissing telt elke gespeelde bekerwedstrijd met een uitslag, ook de groepsfase, in drie rijen: in 90 minuten, na verlenging en na strafschoppen.
  Elke rij telt winst, gelijk en verlies, en winst na strafschoppen telt als winst; `src/cup-endings.ts` rekent dat uit.
  De smalle kolom staat er zodra een van de drie kaarten er staat.
  Zonder afgelopen bekerseizoen zijn er geen Hoe ver we kwamen en Uitgeschakeld door, en zonder gespeelde bekerwedstrijd is er geen smalle kolom.
  Europa heeft twee even brede kolommen: links Per seizoen en rechts Europa per land (`CountryTallyCard`), met alle Europese wedstrijden.
  De kaarten Per seizoen van Beker en Europa hebben allebei het anker `#per-seizoen`; ze staan in `src/CupEuropeSeasonCards.tsx` (#1819), het nieuwste seizoen bovenaan, en `src/cup-europe-seasons.ts` rekent ze uit.
  Een seizoen linkt op beide naar zijn seizoenspagina.
  Per seizoen op Beker zegt alleen de ronde waarin we eruit gingen, zoals "Kwartfinale", of "Gewonnen", of "Nog bezig" voor het lopende seizoen (`cupRunningOf`), met de laatste gespeelde wedstrijd, die naar haar pagina linkt als die er is.
  De laatste wedstrijd schrijft "n.v." na verlenging en "(5–4 n.s.)" na strafschoppen, en een regel onder de tabel geeft de volle woorden van de afkortingen die erin staan.
  Die wedstrijd is een `ShortMatch`, zoals elke wedstrijd in een detailregel op Reeksen en Mijlpalen op Records en op Mijlpalen, Loopbaan en Cijfers van de fans op de pagina van een speler (#2643).
  Een zin onder de tabel noemt de eerdere seizoenen zonder bekerwedstrijden.
  Per seizoen op Europa telt de Europese bekers van de schakelaar: het toernooi, en de ronde van de laatste wedstrijd zonder het deel na de komma.
  De bekerwedstrijden van 1990/91 tot en met 2006/07 hebben de naam van hun ronde (#1866).
  Een verloren finale is "Finale", en een seizoen dat eindigt in de Verliezersfinale van 1997/98 is "Halve finale", ook als we die wedstrijd wonnen; Beker zegt het in een zin (`cupOutcomeOf`), zoals "uitgeschakeld in de halve finale".
  Een Europese wedstrijd van de oude seizoenen heeft nog een ronde zonder naam, zoals "Wedstrijd 6": dat is een streepje met een voetnoot.
  Op een smalle kaart, zoals op een telefoon, staat de laatste wedstrijd achter "Toon meer".
  Het toernooi staat daar alleen als zelfs een telefoon te smal is voor de drie kolommen.
  Een regel in Europa per land linkt naar Zoeken in wedstrijden, met dat land en Europa gekozen; "Land onbekend" linkt niet.
  De kerngetallen van Beker (`cupKeyFigures`) zijn de wedstrijden in de KNVB Beker en hoe vaak we die wonnen.
  Gewonnen telt de gewonnen finales die we kennen (`cupFinalsWonOf` in `src/cup-outcome.ts`): een wedstrijd zonder naam van de ronde telt niet.
  De kerngetallen van Europa (`europeKeyFigures`) zijn de wedstrijden in Europa en het aantal landen van onze Europese tegenstanders.
  Zonder bekerwedstrijd staat er op Beker een zin in plaats van de kerngetallen en de kaart, en zonder Europese wedstrijd op Europa.
  Een Europese wedstrijd die nog moet komen, geeft een seizoen en nog geen land: dan heeft Europa geen tweede kolom.
- **De seizoenspagina van de beker** (`app/wedstrijden/beker/[seizoen]`, #2805): twee kerngetallen (`cupSeasonKeyFigures`), links de kaart KNVB Beker met de wedstrijden en rechts Spelers (`SeasonPlayersCard`, anker `#spelers`), even breed.
  In een seizoen waarin we om de Johan Cruijff Schaal speelden (2009/10), staat die wedstrijd in een eigen kaart boven de KNVB Beker (#2813).
  De doelpunten en de spelerskaart tellen haar mee, zoals de keuze Beker, en de regel onder de tabel noemt dan beide.
  Hoe ver we kwamen, de links naar de seizoenen ernaast en de seizoenskiezer gaan alleen over de KNVB Beker.
  Een seizoen met alleen de Schaal (#2823) toont haar pagina ook: het eerste kerngetal telt de wedstrijden om de Schaal, en op de plek van de kaart KNVB Beker staat een zin.
  Op neutraal terrein staat bij een gespeelde wedstrijd het stadion onder de clubs (#2823).
  Daaronder staan de links naar het vorige en volgende bekerseizoen en naar alle seizoenen (`SeasonNeighbours`).
  Zonder opstellingen heeft de tabel de doelpunten uit de wedstrijden en de kaarten (`src/season-players.ts`).
  Een seizoen zonder bekerwedstrijd en zonder de Schaal zegt dat, met links naar de dichtstbijzijnde seizoenen met een bekerwedstrijd; een seizoen zonder enige wedstrijd is "niet gevonden".
  De tab Beker in de balk opent de pagina van het seizoen waar je bent, als dat een bekerwedstrijd heeft.
- **De seizoenspagina van Europa** (`app/wedstrijden/europa/[seizoen]`, #2806): dezelfde pagina als die van de beker, en ze delen `src/competition-season-page.tsx`.
  Links staat een kaart per toernooi, het eerst gespeelde eerst, met de tabel van de groepsfase onder de wedstrijden als we die hebben.
  De Bronnen noemen dan ook de pagina van die tabel.
  De kerngetallen komen uit `europeSeasonKeyFigures`: zonder de naam van de ronde telt de eerste het aantal wedstrijden.
  Een seizoen zonder Europese wedstrijd zegt dat, en de tab Europa opent de pagina van een seizoen met een Europese wedstrijd.

### De punten voor winst

Tot en met 1994/95 gaf een zege 2 punten, en vanaf 1995/96 geeft ze er 3 (`pointsPerWinIn` in `@fansite/db/season`).
`src/points.ts` zegt hoe een kaart telt (#1833):

- **Een kaart over één seizoen** telt zoals dat seizoen telde (`pointsOfSeason`).
  Tot en met 1994/95 zijn dat Vorm, met in de grafiek een schaal van 0 tot 2, Hoe de wedstrijden verlopen, de kerngetallen "punten" en "punten per wedstrijd", Thuis en uit en Scheidsrechters.
  Elke kaart zegt dan "2 voor winst en 1 voor gelijk": in de sleutel van de grafiek, in de regel onder aan de kaart of onder het kerngetal punten per wedstrijd van Resultaten (`resultsKeyFigures`).
  Onder het kerngetal Punten van Verloop staat in plaats daarvan het totaal met 3 punten voor winst, na een eventuele aftrek: "Met 3 voor winst: 52, in de Eredivisie" (`seasonKeyFigures`).
  Een seizoen vanaf 1995/96 zegt niets extra.
- **Een kaart over meer seizoenen** telt overal 3 punten voor winst (`pointsOverSeasons`), zodat haar cijfers te vergelijken zijn.
  Telt ze een wedstrijd van een seizoen tot en met 1994/95 mee, dan zegt ze dat met "ook tot en met 1994/95".
  Alle tegenstanders en Resultaten sinds noemen de 3 punten al, en voegen daar "Winst telt hier 3 punten, ook tot en met 1994/95." aan toe.
  Dat zijn het kerngetal "punten per wedstrijd" en Thuis en uit op Resultaten van alle seizoenen, Scheidsrechters daar op Rondom, Resultaten per hoofdtrainer, en op Tegenstanders de lijst, Het makkelijkst, Het moeilijkst, Onze uitslagen tegen een club en Resultaten sinds.
  Alleen de wedstrijden die de kaart telt, doen mee: bij de keuze Europa staat de zin er niet.
- **De stand** toont de punten zoals ze waren, ook op Onze plek per seizoen.

### De regel en de kaarten met een link

De themapagina's wijzen naar elkaar (`src/ThemeLinks.tsx`, #1818).

- **De regel "Sinds 1990/91"** staat bij een seizoen op Resultaten, Doelpunten en Rondom van Wedstrijden, onder de kerngetallen (`sinceLine`).
  Hij zet het seizoen naast alle seizoenen: "Sinds 1990/91: 580–320–500 in 1.400 wedstrijden.", met de doelpunten op Doelpunten en het gemiddelde thuis op Rondom.
  De getallen zijn die van de pagina van alle seizoenen, bij de keuze die de pagina telt, en "Toon alle seizoenen" gaat daarheen met die keuze.
  Het eerste seizoen is het eerste waarvan we wedstrijden hebben.
  De regel ontbreekt bij alle seizoenen, op een pagina met een zin in plaats van de kaarten, als er niets te tellen is en als de wedstrijden niet te lezen zijn (`readAllMatches`).
- **Eredivisie sinds 1990/91** (`app/wedstrijden/historie/eredivisie`, #2044): de eindstanden van de Eredivisieseizoenen vóór het lopende opgeteld, met een rij per club (`allTimeTableOf` in `src/alltime-eredivisie.ts`, `AllTimeEredivisieTable`).
  De punten zijn die van de eindstand, met de regel van toen en na aftrek, en de Eerste divisie telt niet.
  Een club staat er onder haar naam van nu, ook als een stand een oudere naam gebruikt.
  De site bewaart de optelsom een uur (`getAllTimeEredivisie`).
  Zonder eindstanden staat er "We hebben nog geen eindstanden." en heeft Historie de kaart niet.
  Boven de kop staat een link terug naar de kaart op Historie (`Page.Back`, anker `#eredivisie-sinds-1990-91`).
  De kaart op Historie (`AllTimeEredivisieCard`, #2062) toont drie clubs uit de optelsom met ons in het midden (`standingsAround`), met seizoenen en punten en de link "Naar de ranglijst".
  Ze is bij elke keuze van competitie dezelfde en heeft geen afbeelding om te delen.
- **De kaarten met een link** staan onderaan de zijkolom, met een kop van niveau 2, zonder anker en zonder afbeelding om te delen:
  - "Tegen wie?" op Resultaten gaat naar Tegenstanders, met de keuze;
  - "Wie scoorden?" op Doelpunten gaat naar de kaart Doelpuntenmakers van de spelers van hetzelfde seizoen of van alle seizoenen, met de keuze.

### De balk van Wedstrijden

Onder het hoofdmenu staat op de pagina's van Wedstrijden en Tegenstanders een balk met tien links: Verloop, Resultaten, Doelpunten, Records, Historie, Beker, Europa, Rondom, Tegenstanders en Zoeken (`src/matchesBar.tsx`; Spelers is een onderdeel van het hoofdmenu, zie _De spelers_).
De balk houdt het seizoen en de keuze van competitie vast waar de volgende pagina ze heeft:

- Verloop, Resultaten, Doelpunten en Rondom krijgen het seizoen van de pagina: van `/wedstrijden/2025-26` gaat Rondom naar `/wedstrijden/rondom/2025-26`.
- Vanaf een pagina van alle seizoenen, ook Records, Historie, Beker en Europa, gaan Resultaten, Doelpunten en Rondom naar alle seizoenen, en Verloop naar het lopende seizoen.
- Resultaten, Doelpunten, Records, Historie, Rondom en Tegenstanders krijgen de keuze van competitie (`?competitie=`).
- Verloop, Beker, Europa en Zoeken krijgen geen keuze: Verloop, Beker en Europa hebben er geen, en hun balk leest er ook geen, en Zoeken heeft eigen filters.

De items van het menu zelf houden de keuze niet vast, en het seizoen alleen op de pagina van een seizoen: op `/wedstrijden/resultaten/2025-26` gaan Wedstrijden en Spelers naar `/wedstrijden/2025-26` en `/spelers/2025-26` (`hrefOf` in `src/SiteNavigation.tsx`).
De keuze staat in de query string, en die kan een clientcomponent in de layout alleen lezen met `useSearchParams` en een Suspense-grens, en dat raakt elke pagina.
Daarom tekent het slot `@subnav` van de layout de balk op de server (`app/@subnav/wedstrijden`, `app/@subnav/tegenstanders` en `app/@subnav/spelers`), en geeft de layout hem aan `SiteNavigation` (`subnav`), dat hem aan het item Wedstrijden of Spelers geeft (`bar` van `Navigation`).
`matchesSubitems` in `src/SiteNavigation.tsx` zegt alleen welke subpagina de huidige is.
Alleen de pagina's van Wedstrijden, Tegenstanders en Spelers hebben een route in het slot, en zij worden al per verzoek gemaakt; elke andere pagina krijgt een leeg slot.
Op `/wedstrijden` en zijn seizoenen is geen subpagina de huidige.
Op een telefoon schuift de balk opzij en komt de huidige link in beeld, en bij grote tekst breekt hij af.
Op `/spelers` en zijn seizoenen is Spelers het huidige onderdeel van het menu (`aria-current="page"`), met de balk van Spelers waarvan geen link de huidige pagina is, en zonder dat Wedstrijden meetelt.

### De balk van Spelers

Onder het hoofdmenu staat op de pagina's van Spelers een balk met zes links: Doelpunten, Speeltijd, Records, Selecties, Overzicht en Zoeken (`src/playersBar.tsx`).
Hij heeft geen eigen `nav`: hij staat in Hoofdmenu, en de huidige pagina heeft `aria-current`.
De balk is gebouwd zoals die van Wedstrijden: het slot `@subnav` tekent hem op de server (`app/@subnav/spelers`, een route bij elke pagina onder `/spelers`), en de layout geeft hem aan `SiteNavigation`, dat hem aan het item Spelers geeft.
Hij houdt het seizoen en de keuze van competitie vast waar de volgende pagina ze heeft:

- Doelpunten en Speeltijd krijgen het seizoen van de pagina: van `/spelers/2025-26` gaat Doelpunten naar `/spelers/doelpunten/2025-26`.
- Vanaf een pagina van alle seizoenen (`/spelers/doelpunten/alle` en Selecties) gaat Doelpunten naar alle seizoenen, en Speeltijd naar het lopende seizoen, want Speeltijd heeft geen `/alle`.
- Doelpunten, Speeltijd en Records krijgen de keuze van competitie (`?competitie=`).
  Records telt alle seizoenen en krijgt dus geen seizoen.
- Selecties, Overzicht en Zoeken krijgen geen seizoen en geen keuze: Selecties telt alle seizoenen en leest de keuze niet, en Overzicht en Zoeken hebben eigen pagina's zonder seizoen en zonder keuze.
- Beide weergaven van Overzicht hebben de balk "Op deze pagina:" op elke breedte (`everyWidth` van `Page.Shortcuts`, #2745).
  In "Op land" zijn de links de landcodes; een schermlezer hoort ook de naam van het land.

Het menu zelf houdt het seizoen vast op `/spelers/<seizoen>`, `/spelers/doelpunten/<seizoen>` en `/spelers/speeltijd/<seizoen>` (`seasonOfPath` in `src/SiteNavigation.tsx`, met een test).
De pagina Cijfers van Spelers bestaat niet meer (zie _De spelers_).

### Wat de kaarten tellen

De themapagina's delen met Wedstrijden alles rond het seizoen: `loadSeasonPage`, `seasonOfAddress` en `pickedSeasonResponse` in `src/season-page.ts`, en de onderdelen van `src/seasons.ts`.
Elk seizoen heeft één adres, en de kiezer gaat via de route `kies` naast de pagina, die doorverwijst (303).
De regels zijn die van Wedstrijden (zie _De wedstrijden_): het lopende seizoen op zijn eigen adres verwijst door, een onbekend seizoen geeft "niet gevonden", en lukt het lezen niet, dan staat er de foutpagina.
Een eerder seizoen toont dezelfde kaarten, met het seizoen op de afbeelding.
De pagina's van alle seizoenen tellen alle wedstrijden sinds het eerste seizoen dat we hebben (1990/91): `getAllMatches` (`listAllMatches` in `@fansite/db/queries`: alle wedstrijden met hun doelpunten, drie queries, vijf minuten bewaard).
`alle` is geen seizoen.
Uitschieters van alle seizoenen toont de grootste zege en nederlaag, de wedstrijd met de meeste doelpunten en hoe vaak strafschoppen beslisten (`recordsOf`).
Een afbeelding van een kaart zegt "Sinds 1990/91" (`since` op `shareable` van `Card`).
Toeschouwers (`AttendanceRecordsCard` in `src/AllSeasonsCards.tsx`) heeft in plaats van een staaf per wedstrijd een lijn (`BarChart.Trend`) met het gemiddelde aantal toeschouwers thuis per seizoen (`attendanceBySeasonOf` in `src/matches.ts`).

- Een seizoen heeft een punt als we het aantal van minstens 3 van de 4 gespeelde thuiswedstrijden van de keuze kennen.
  Een wedstrijd zonder publiek is bekend en telt niet in het gemiddelde.
  Was er zo'n wedstrijd, dan zegt een zin onderaan de kaart dat die niet meetellen in het gemiddelde (#2958).
- Een gat in de lijn is een seizoen met te weinig aantallen, zonder thuiswedstrijd van de keuze of met alleen wedstrijden zonder publiek.
- De schaal is die van de grafiek van een seizoen.
  Onder de grafiek staat elk tiende seizoen, en minder als er geen ruimte is.
- De kaart heeft de volgorde van die van een seizoen: onder de lijn een regel met wat ze toont, dan de zin met het gemiddelde en de drukste wedstrijden (`attendanceRecordsOf`, de aantallen vet), dan de tabel "Per seizoen", het nieuwste seizoen bovenaan, en onderaan wat er mist: de wedstrijden zonder aantal, de seizoenen die daardoor geen gemiddelde hebben en dat wedstrijden zonder publiek niet meetellen.
- De zin noemt de drukste thuiswedstrijd, en "Het meest ooit" alleen als die uit of op neutraal terrein was.
- Zonder één punt staan er geen grafiek, regel en tabel.

Scheidsrechters in Nederland (`RefereesCard`, #2244) telt de gespeelde wedstrijden die niet Europees zijn per scheidsrechter (`dutchRefereesOf` in `src/referees.ts`), wie ons het vaakst floot bovenaan en bij gelijke aantallen op achternaam zonder tussenvoegsel.
Scheidsrechters met evenveel wedstrijden delen een plaats.
De kaart staat er bij elke keuze van competitie behalve Europa, en alleen met een wedstrijd met een scheidsrechter.
Een seizoen toont iedereen; de tabel sorteert, en op een smalle kaart staan winst, gelijk en verlies achter "Toon meer".
Bij alle seizoenen toont ze de eerste 20 plaatsen (`topRefereeCount`), met alle namen die de laatste delen.
Die tabel sorteert niet, en op een smalle kaart staan winst, gelijk en verlies ook daar achter "Toon meer".
Toont de kaart niet iedereen, dan eindigt ze met de link "Alle 99 scheidsrechters in Nederland" (`ListLink`, zie _Lijstpagina's_), met het aantal van de pagina, welke competitie ook gekozen is.
De lijstpagina (`app/wedstrijden/rondom/scheidsrechters/nederland`) toont iedereen in één tabel met alle kolommen (`RefereesListTable`), zonder keuze van competitie: elke kolom behalve de plaats sorteert, een naam op de achternaam zonder tussenvoegsel, en de plaatsen en namen blijven staan als de tabel opzij schuift (`stickyColumns`).
Op beide is de naam in elke rij een link naar Zoeken in wedstrijden, met die scheidsrechter gekozen (`refereeLink`, uit `matchLinksOf`, #1227).
De link houdt het seizoen en de keuze van competitie van de pagina vast.
Een schermlezer hoort er "toon de 31 wedstrijden onder …" achter.
De naam komt uit `referees`, en twee schrijfwijzen van één man tellen als één (#2241).
Het aantal in de link is dat van Zoeken, en een scheidsrechter zonder wedstrijd in de keuze heeft geen link.

Stadions (`StadiumsCard`, #2245) telt de gespeelde wedstrijden die geen thuiswedstrijd waren, uit en op neutraal terrein, per stadion (`awayStadiumsOf` in `src/away-stadiums.ts`, uit `listAwayStadiumMatches` van `@fansite/db/stadiums`), het stadion met de meeste wedstrijden bovenaan en bij gelijke aantallen op naam.
Het stadion heet zoals het nu heet, met de plaats erachter, en een stadion van twee clubs is één rij.
Een wedstrijd zonder bekend stadion staat niet in de tabel; een regel eronder zegt van hoeveel wedstrijden we het stadion niet kennen.
De kaart staat alleen op Rondom van alle seizoenen (#2546), in de smalle kolom onder de scheidsrechters, bij elke keuze van competitie, en alleen met een wedstrijd met een bekend stadion.
Ze toont de eerste 10 plaatsen (`topStadiumCount`) zonder sorteerknoppen, met de link "Alle 89 stadions" naar `app/wedstrijden/rondom/stadions`, met het aantal van de pagina.
Op de meeste telefoons passen alle kolommen.
Is de kaart daar te smal voor, dan staan winst, gelijk en verlies achter de knop "Toon meer".
De pagina toont elk stadion in één tabel met alle kolommen (`StadiumsListTable`), zonder keuze van competitie.
Een rij heeft geen link, omdat Zoeken in wedstrijden niet op stadion kan zoeken.

Scheidsrechters in Europa (`EuropeanRefereesCard`, #2243) telt de gespeelde Europese wedstrijden per scheidsrechter (`europeanRefereesOf` in `src/european-referees.ts`), wie ons het laatst floot bovenaan.
De kaart staat er bij de keuze Alles en Europa, en alleen met een Europese wedstrijd met een scheidsrechter.
Bij alle seizoenen toont ze 5 scheidsrechters, en met meer dan 5 een link naar `app/wedstrijden/rondom/scheidsrechters/europa`; een seizoen toont iedereen.
De lijst is `RefereeList` uit het designsysteem.
Elke wedstrijd eronder is een `ShortMatch`, met de dag en de competitie (#2644).
De nul gehouden heeft bij alle seizoenen geen lijst: één alinea zegt hoe vaak we de nul hielden en hoe vaak het 0–0 werd, met de link naar Zoeken eronder.
In Resultaten per hoofdtrainer sorteert de kolom Hoofdtrainer op de eerste dag van de periode, de oudste eerst.

Onder de twee kaarten van Historie staan hun zinnen in één alinea (`src/SeasonBySeasonCard.tsx`).

Onder de grafiek, in deze volgorde:

- de hoofdtrainers, als we die hebben;
- de regel onderaan: dat alleen de competitie telt, de afgetrokken punten en de seizoenen in de Eerste divisie, met de zin over de gestippelde lijn;
- de link "Naar Seizoenen in cijfers" naar de lijstpagina, die de keuze van competitie meeneemt.

Zonder stand van welk seizoen ook staat er alleen "De plek kennen we nog niet.".

De kaart Seizoenen in cijfers (`SeasonsCard`) toont de vijf nieuwste seizoenen en sorteert niet.
Op de meeste telefoons passen alle kolommen; is de kaart te smal, dan staan winst, gelijk en verlies achter "Toon meer".
Onder de tabel staan, in deze volgorde:

- waar een seizoen naartoe linkt;
- bij elke keuze behalve de competitie "Winst, gelijk, verlies en doelpunten zijn van alle competities." (of van de keuze, met de woorden van `competitionWords`) en, als we van een seizoen de plek kennen, "De plek is die in de competitie.";
- bij Alles en de competitie, voor elk seizoen in de tabel dat voorbij is en waarvan de stand meer wedstrijden telt dan wij met een uitslag hebben: "Van 34 van de 38 competitiewedstrijden van 1991/92 kennen we de uitslag niet.".

De lijstpagina `/wedstrijden/historie/seizoenen` (#2057, `app/wedstrijden/historie/seizoenen`) heeft elk seizoen in één tabel met alle kolommen (`SeasonsList`).
Elke kolom sorteert, en bij het opzij schuiven blijft de kolom Seizoen staan (`stickyColumns`).
Seizoen sorteert van oud naar nieuw, de doelpunten op het doelsaldo, en bij Plek komen de plaatsen in de Eerste divisie na alle plaatsen in de Eredivisie.
Een seizoen zonder cijfer staat bij het sorteren achteraan.
Onder de tabel staan dezelfde regels als op de kaart, over alle seizoenen.

- **Toeschouwers:** de kaart van Rondom van een seizoen, met een staaf (`BarChart`) per thuiswedstrijd van het gekozen seizoen.
  `attendanceOf` in `src/matches.ts` kiest de plekken: alleen thuiswedstrijden (`isAtHome`, dus niet een wedstrijd op neutraal terrein, #1855), zonder geannuleerde, met de beker en de play-offs alleen bij Alles.
  Een wedstrijd zonder getal is een lege plek en `0` een streepje.
  Opzij staan hoogstens drie getallen, in gelijke stappen van een veelvoud van 5.000: de kleinste stap waarmee drie getallen tot het hoogste aantal reiken.
  De schaal eindigt op het bovenste getal, de eerste stap die het hoogste aantal haalt.
  Onder de grafiek staan het gemiddelde, het hoogste aantal en een tabel met elke wedstrijd; zonder getal boven 0 staat er een zin in plaats van de grafiek.
  In die tabel blijft elk woord van de dag en de club heel (`WholeWords`), en een tabel die dan niet past, schuift in haar eigen vlak.
  Het gemiddelde en het hoogste aantal staan in één alinea, met de aantallen vet.
  De bijschriften van de kaarten noemen wat meetelt: "de Eredivisie en de play-offs", of met beide "de Eredivisie, de KNVB Beker en de play-offs" (`competitionNames`).
  Een eerder seizoen werkt hetzelfde; is zijn beker niet geïmporteerd, dan telt Alles alleen de wedstrijden die er zijn.

De bronvermelding staat onderaan de pagina, onder beide kolommen.
`pnpm test:a11y` gebruikt dezelfde verzonnen wedstrijden en stand van de seed.

## Deelafbeeldingen

Een gedeelde link toont het schild (`public/share-image.png`), behalve die van een spelerspagina en die van een wedstrijdpagina.
Die tonen een eigen afbeelding van 1200 bij 630 pixels.
Die van een speler heeft de linie, de jaren, de naam en de kerngetallen van de pagina.
Die van een wedstrijd heeft de competitie, de dag, de twee clubs met de thuisclub eerst, de uitslag, de doelpuntenmakers en het scoreverloop.
De server tekent haar als ze wordt opgevraagd, met `next/og` uit Next.js:

- een speler op `/deelafbeelding/speler/<naam>` (`src/app/deelafbeelding/speler/[slug]/route.ts`);
- een wedstrijd op `/deelafbeelding/wedstrijd/<seizoen>/<datum>-<club>` (`src/app/deelafbeelding/wedstrijd/[seizoen]/[wedstrijd]/route.ts`).

- `src/share-card.tsx` is het kader van elke deelafbeelding en `src/player-share-card.tsx` de kaart van een speler, met de tekst van `og:image:alt`.
- `src/match-share-card.tsx` is de kaart van een wedstrijd en `src/match-share-image.ts` leest de wedstrijd, zoals haar pagina dat doet.
  Een wedstrijd die nog gespeeld wordt, staat erop als nog te spelen.
  De tijdbalk staat er alleen als elk doelpunt een minuut heeft en de doelpunten de uitslag vormen.
- Het lettertype staat in [`share-fonts/`](share-fonts/README.md), en `assemble` kopieert die map mee.
  `next/og` haalt een teken dat het lettertype mist bij Google op, en een emoji bij een CDN.
  Daarom tekent de kaart alleen tekens die de bestanden hebben (`drawable` in `src/share-card-font.ts`).
- Het adres krijgt een kenmerk (`?v=…`) dat uit de elementen van de kaart volgt, dus uit elk woord, getal, kleur en maat.
  Het adres van nu mag een jaar bewaard worden, een ander kenmerk vijf minuten.
  Verandert alleen het tekenen zelf, zoals bij een nieuwe versie van Next.js of van het lettertype, dan verandert het kenmerk niet.
- Elk appproces tekent één afbeelding tegelijk en bewaart de laatste 50 (`src/share-card-draw.ts`).
- Mislukt het tekenen, dan komt het schild, vijf minuten houdbaar, en staat de fout in het logboek.

Zo bekijk je er lokaal een: start de site met `pnpm dev`, open een speler- of wedstrijdpagina en kopieer het adres uit `<meta property="og:image">`.
Zet in dat adres je eigen computer en poort op de plaats van het domein.

## De spelers

`/spelers` is een onderdeel van het hoofdmenu, na Wedstrijden en voor het forum, op `/spelers` en `/spelers/<seizoen>`; de oude adressen bestaan niet meer en hebben geen omleiding (zie _Spelers staat in het menu na Wedstrijden_).
Het toont de kaart Selectie (`SeasonSquadCard` in `src/SeasonSquadCard.tsx`, anker `#selectie`) in de hoofdkolom op het witte vlak: elke speler van het seizoen met rugnummer, de vlag van het land en de naam (een `PlayerName` met `shirtNumber` en `country`, op een regel van `ShortFact` voor de lijntjes), met de hele naam als link naar de pagina van de speler als die er is (`href` van `PlayerName`, het adres uit `playerHref` in `src/player-address.ts`) en anders gewone tekst, in een deel per positie.
Achter de naam staat het hoeveelste seizoen het van de speler is, zoals "3e seizoen" (`lineBehind` van `PlayerName`), alleen als complete seizoenen dat bewijzen (`listSeasonNumbers` in `packages/db`).
Het land komt uit `persons.country`, en anders uit `players.country` (#946, #1287); de positie komt uit `players.position`, en anders uit de linie van de persoon (`persons.line`, #1051).
De tabel van de pagina Spelers in het beheer volgt dezelfde regel (#1070): de linie van de persoon staat er als "Aanvaller (linie van de persoon)".
Een speler met een land zonder tekening in het designsysteem toont de landcode in een kader van dezelfde breedte, een speler zonder land krijgt een lege plek, en een deel waarin niemand een land heeft, heeft geen plek voor een vlag.
Onder de kop staat de zin over de volledigheid van de lijst, uit `squad_completeness` (`completenessSentence` in `src/season-squad.ts`); bij `onbekend` of zonder spelers staat er alleen de kop en die zin.
De kaart toont iedereen die voor bezoekers bij het seizoen staat, uit welke bron we hem ook kennen, ook uit onze wedstrijdgegevens naast een betere bron (#3040).
De zin noemt hetzelfde aantal als de lijst.
Telt de markering van de redactie (`markedComplete` en het niveau `compleet`, #1675), dan zegt de zin "Volgens de redactie is de selectie compleet.".
Komt de lijst vooral uit doelpunten of van de redactie (de beste bron `doelpunten` of `redactie`) en staan er spelers uit de wedstrijdgegevens in, dan zegt de zin dat ook.
Bij de beste bron `wedstrijdgegevens` (een seizoen met alleen spelers uit onze wedstrijdgegevens) zegt de zin dat de lijst uit de wedstrijdgegevens komt, en staat er één lijst met alleen namen.
De spelers komen uit `listSeasonPlayers` in `@fansite/db/queries`, in de volgorde van het rugnummer en daarna de zoekterm en de naam.
De werkbalk van `/spelers` heeft alleen de seizoenskiezer, zonder keuze van competitie, en `/spelers` leest `?competitie=` niet.
Direct onder de selectie staat de witte kaart "Staf" (`StaffCard` in `src/StaffCard.tsx`, anker `#staf`, #3049): per functie een paar van een `DescriptionList`, met de functie links en de namen rechts, elke naam op een eigen regel en zonder link.
De hoofdtrainers komen uit onze periodes (`staff`) en staan bovenaan, de andere functies uit `season_staff` (`getSeasonStaff`, vijf minuten bewaard) in de volgorde van `staff_functions`, zonder wat de redactie weghaalde.
Had een seizoen meer dan één hoofdtrainer, dan staat onder elke naam wanneer dat was, voor zover binnen het seizoen ("tot 14 mrt", "vanaf 15 mrt, interim", `src/staff-groups.ts`).
Zonder hoofdtrainer en staf, of als de staf niet te lezen is, is er geen kaart.
Komt er een regel uit het jubileumboek op de kaart, dan noemt de vouw "Bronnen" het boek; bij een regel van de redactie zegt de vouw dat de redactie iets invulde.
Onder de kaart Staf staat de witte kaart "Mutaties" (`SquadChangesCard` in `src/SquadChangesCard.tsx`, de vergelijking uit `getSquadChanges` in `src/squad-changes.ts`, #788), met de delen "Plus x" en "Min y" en het aantal namen in elke kop.
De delen staan naast elkaar als de kaart breed genoeg is, en anders onder elkaar (`CardColumns`).
Elke lijst staat op achternaam zonder voorvoegsel en dan op voornaam (`compareByName` in `src/player-name.ts`, dezelfde regel als de lijst op naam); een deel zonder spelers zegt "Niemand.".
De kaart is er alleen als het opgeslagen niveau van het seizoen en van het seizoen ervoor `bijna` of `compleet` is.
Nieuw of weg is wie op de kaart Selectie van het ene seizoen staat en in geen enkele rij van het andere: een speler volgen we op zijn persoon, en op zijn naam als een van de twee rijen geen persoon heeft.
Wie vertrok en wel meedeed, staat er gewoon op (zie hieronder), en de kaart toont geen datum, bestemming of reden.
Is een van de twee seizoenen `bijna`, dan zegt de laatste regel dat een naam er ten onrechte kan staan.
Zolang de kaart er staat, noemt de bronvermelding ook de pagina's van de selectie van het seizoen ervoor, en Wikidata als die daaruit komt.
Kan dat seizoen niet worden gelezen, dan valt alleen deze kaart weg en logt de site de fout.

Voor bezoekers bestaat een seizoen niet voor een speler die er niet aan heeft meegedaan (#2412): hij is uit de selectie en staat in dat seizoen in geen opstelling, heeft geen doelpunt en geen wedstrijden of doelpunten in de cijfers van de selectietabel.
De publieke vragen naar de selecties gebruiken daarvoor `tookPart`, en een link naar een speler neemt `publicSlug` (`@fansite/db/took-part`).
Wie alleen vraagt naar wie in de selectie zit (`in_squad`), zoals `listSquad`, heeft ze niet nodig.
Eerdere rondes van Fjouwer houden de namen die een fan koos.
Zo'n speler staat niet bij dat seizoen op Spelers, op zijn eigen pagina, in de overzichten, in het zoeken of in een telling van seizoenen.
Heeft hij geen ander seizoen, dan heeft hij geen pagina en staat hij niet in de sitemap.
Het beheer toont hem wel, en de redactie kan hem terugzetten.
De zijkolom begint met de zachte kaart "In het kort" (`SquadSummaryCard` in `src/SquadSummaryCard.tsx`, de cijfers uit `getSquadSummary` in `src/squad-summary.ts`): het aantal spelers van de kaart Selectie, het aantal landen en, alleen in het lopende seizoen, de gemiddelde, jongste en oudste leeftijd van vandaag (`ageOf`, alleen bij minstens drie kwart van de spelers).
De regel heet "Gemiddelde leeftijd nu", want Leeftijd van de selectie op Selecties toont de leeftijd op 1 september.
Missen we van een speler de leeftijd of het land, dan zegt een zin onder de regels van hoeveel spelers (zie `DataLine`); kent de pagina de selectie niet, dan is er geen kaart, en een geboortedatum verlaat de server niet.
Daaronder staat de kaart "Útblinker", wit met het watermerk en de kop in de kleur van het spel (`SeasonUitblinkerCard`, wat erop staat leest `readSeasonUitblinker` in `src/fans/season-uitblinker.ts`, #1647).
Een voorbij seizoen toont de Útblinker van het jaar, met de bronregel als het cijfer van de Fansite komt, en de link "Útblinker van het jaar".
Het lopende seizoen toont de Útblinker van de laatste wedstrijd met een uitslag, met het aantal fans, en zolang het venster open is de link "Geef cijfers".
Zonder uitblinker en zonder open venster, of bij een fout, is er geen kaart.
Daarna staan vier kleine zachte kaarten (`src/PlayersTopCards.tsx`, #1286): Doelpuntenmakers, Assists, Minuten en De nul gehouden, met de bronvermelding erna.
De drie kaarten met een ranglijst tonen de eerste drie plaatsen als een regel per plaats (`BarList`): de naam of namen, het getal en een balk.
Delen drie of meer spelers een plaats, dan staat er "4 spelers" zonder namen (`src/players-top.ts`).
De getallen komen uit dezelfde functies als de grote kaarten (`topScorersOf`, `rankedPlaces`), en tellen alle competities van het gekozen seizoen.
Onder Minuten staat het maximum: 90 minuten voor elke wedstrijd met gegevens die tellen, en 120 voor een wedstrijd met verlenging (`maxMinutes` in `getSeasonRecordFigures`).
De kleine kaart Doelpuntenmakers eindigt met een link naar de grote kaart Doelpuntenmakers (`#doelpuntenmakers` op Doelpunten) voor hetzelfde seizoen.
Assists en Minuten gaan rechtstreeks naar de tabel met alle spelers van dat seizoen, gesorteerd op assists en op minuten, met "Alle spelers op assists" en "Alle spelers op minuten" (#2588).
De nul gehouden toont de zin met het aantal keren dikgedrukt (`cleanSheetsOf`, `cleanSheetsSentence`), en daaronder alle wedstrijden van het seizoen in één lijst (`src/CleanSheetList.tsx`, #2002, #2546).
De grote kaart op Wedstrijden › Doelpunten toont bij een seizoen dezelfde zin en dezelfde lijst, dus de kleine kaart heeft geen link.
De nieuwste wedstrijd staat bovenaan.
Een regel is de wedstrijd als `ShortMatch`, zoals "Ajax thuis 2–0" en "Ajax uit 0–2" (#2644), in de kleur van de uitkomst, met "n.v." of "n.s.", en "wedstrijd" in de naam van de link.
De regel is een link als de wedstrijd een eigen pagina heeft (`getRecordAddresses`), en anders gewone tekst.
Eronder staan klein en grijs de competitie en de ronde.
Elke wedstrijd heeft een dunne lijn erboven en geen opsommingsteken (`List` met `lines`).
Een kaart zonder gegevens staat er niet.
Kennen we de assists van het seizoen niet genoeg (zie _Doelpunten van de spelers_), dan heeft de kaart Assists in plaats van de eerste drie plaatsen en de link één zin over wat we weten (#2609).
Assists en Minuten staan er alleen als minstens de helft van de gespeelde wedstrijden van het seizoen wedstrijdgegevens heeft die tellen (`recordsCoverSeason` in `src/record-figures.ts`).
Gegevens die niet te lezen zijn, laten alleen die twee kaarten weg.
`/spelers` en zijn seizoenen hebben de balk "Op deze pagina:" met een link naar elke kaart, vanaf vijf kaarten (`app/@shortcuts/spelers`, #2489).
De pagina van een speler heeft die balk ook (`playerShortcutsOf` in `src/player-shortcuts.ts`, `app/@shortcuts/spelers/[seizoen]`): korte links naar Per seizoen, Mijlpalen, Loopbaan, Basis of bank, Plek op het veld, Uitslagen, de grafiek per seizoen en Wanneer hij scoort, voor de kaarten die er voor deze speler zijn; met minder dan twee links is er geen balk.
Wanneer hij scoort heet Wanneer hij scoorde, op de kaart en in de balk, voor een speler die niet in de selectie van het lopende seizoen staat (#2807); het anker is bij beide `wanneer-hij-scoort`.
De kaart Mijlpalen (`PlayerMilestonesCard`, #2475) staat na Per seizoen.
Een rij zegt eerst de wedstrijd en dan de datum (`MatchThenDay` in `src/MatchThenDay.tsx`, #2722).
Bij een speler die niet in de selectie van het lopende seizoen staat, staat in Per seizoen, Loopbaan, de tabel Per seizoen van Cijfers van de fans en op `/doelpunten`, `/assists`, `/kaarten`, `/de-nul` en `/cijfers` het oudste seizoen bovenaan, en op die vijf pagina's ook binnen een seizoen de oudste wedstrijd (#2831, `src/season-order.ts`).
Bij een speler die er wel in staat, is dat het nieuwste; de grafiek per seizoen en Basis of bank beginnen bij iedereen met het oudste.
Droeg een speler in een seizoen twee rugnummers, dan tonen Per seizoen en Loopbaan beide (`ShirtNumber`, #2493).
De grafiek per seizoen toont achter elk getal de gespeelde wedstrijden, behalve bij een verdediger en bij de doelpunten van een seizoen met maar een deel van de opstellingen, en Wanneer hij scoort heeft een tabel per helft (#2493).
De eerste kolom van die tabellen heet "Eerste helft" of "Tweede helft", ook bij Doelpunten per kwartier (#2498).
De grafiek per seizoen heeft een rij voor elk seizoen, ook met één seizoen; een seizoen zonder cijfer toont een streepje, en een doelman die niet speelde 0 (#2608).
De rij Totaal van Per seizoen staat er alleen bij twee of meer seizoenen, en de kaart per competitie alleen bij twee of meer competities.
Bovenaan de zijkolom staat de kaart Plek op het veld (`PlayerPlacesCard`, #3078): waar de speler in de basis begon, op een klein half veld (`PlacePitch`) en als lijst.
`src/player-places.ts` telt de plekken uit de opstellingen (`readPlayerStarts`, vijf minuten bewaard per persoon) en slaat niets op.
De plek volgt uit de formatie en de volgorde van de opstelling (`pitchPlaceNamesOf` in `src/season-pitch.ts`), met elf namen die voor elke formatie gelijk zijn.
Een basisplaats telt met elf basisspelers van ons, een formatie met minstens drie linies en een volgorde die iets zegt: een ongezien verslag van TheStatsAPI telt niet, en een basisplaats als doelman ook niet.
Onder de 5 getelde basisplaatsen en voor een doelman is er geen kaart.
De kaart toont de plekken met minstens 10%, en altijd de plek met de meeste keren.
In de zijkolom staan na de grafieken de kaart met de tegenstanders en daaronder de kaart per competitie.
Bij een doelman en een verdediger (`keepsCleanSheets`) tellen die twee de nul ("Vaakst de nul tegen" en "De nul per competitie", #2796), en bij de andere spelers de doelpunten; ze komen uit `src/player-aside.ts`.
Wanneer hij scoort vraagt acht doelpunten met een minuut, en de balk van de uitslagen vier wedstrijden.
`src/player-milestones.ts` kiest het debuut, het basisdebuut, het eerste doelpunt (keeper en verdediger: de eerste keer de nul) en de laatste wedstrijd, en alleen wat zeker is.
De regels staan in `docs/beslissingen/site/`, en Loopbaan laat die momenten weg.
Een speler met een bekend doelpunt voor ons heeft daarnaast de pagina `/spelers/<speler>/doelpunten` (`app/spelers/player-goals-page.tsx`, #2525), met onder Per seizoen een strook "Alle doelpunten".
Per seizoen een kaart met zijn wedstrijden (`PlayerMatchSeasons`): elke wedstrijd is een `ShortMatch`, met in klein de dag, de competitie en de ronde, en daaronder zijn minuten (#2830); `src/player-goal-list.ts` rekent uit wat erop staat.
Op dezelfde manier heeft hij `/assists`, `/kaarten` en, als doelman of verdediger, `/de-nul` (#2526), elk alleen bij een bekend geval.
De kaartenpagina toont ook de kaarten van 2008/09 tot en met 2013/14 uit Wikipedia (`match_unrecorded_cards`, #2729, #2731), van wedstrijden zonder wedstrijdgegevens, en noemt die pagina's in de bronvermelding (`cardPageOfSeason`).
De cijfers van de kaarten tellen ze ook (#2730): Speeltijd, Alle spelers, alle cijfers, het kerngetal en Per seizoen, elk met de opmerking dat we niet van elke wedstrijd de kaarten kennen (`readUnrecordedCards` in `@fansite/db/unrecorded-cards`).
Met genoeg cijfers van fans heeft hij ook `/cijfers` (#2647, `app/spelers/player-ratings-page.tsx`): elke wedstrijd met vijf cijfers of meer, per seizoen, in dezelfde volgorde als hieronder.
De kaart Cijfers van de fans toont er vijf: voor een speler in de selectie van het lopende seizoen "Laatste wedstrijden", en voor elke andere speler "Beste wedstrijden", op gemiddelde, dan op aantal cijfers, dan de nieuwste (#2728).
De kaart Cijfers van de fans linkt ernaar als er meer dan vijf zulke wedstrijden zijn, en de link terug gaat naar die kaart.
De pagina is er alleen voor spelers bij wie de kaart ernaar linkt (`hasRatingList`), ook in de sitemap.
De vier andere lijsten staan in `app/spelers/player-list-page.tsx`; `src/player-lists.ts` rekent de laatste drie uit, en onder Per seizoen en in de sitemap staat elke pagina die er is.
De link terug boven elk van die vier gaat naar de kaart Per seizoen (`#per-seizoen`) op de pagina van de speler, met de gekozen competitie (#2588).
In de kaart "Tegen ons" (`PlayerAgainstCard`) staat een balletje voor elk doelpunt.

De pagina Cijfers van Spelers en alles eronder bestaan niet meer, zonder omleiding (#1890): het adres `cijfers` onder `/spelers`, met een seizoen, met `alle` en met `kies`, is "niet gevonden" (de smoke test controleert dat).
`cijfers` blijft een gereserveerd adres onder `/spelers` (`reservedPlayerSlugs`), net als `doelpunten`, `speeltijd`, `historie`, `selecties`, `kies`, `overzicht`, `records` en `zoeken`, zodat het nooit de pagina van een speler wordt.
De naam van een speler is hier een link naar zijn pagina als hij er een heeft.
De kaart Doelpuntenmakers heeft het anker `#doelpuntenmakers`, zonder het oude anker `#topscorers`.
Dit is de enige plek voor de doelpuntenmakers: de top 5 bij de cijfers van de wedstrijden is vervallen (#774).
De kaart komt uit `TopScorersCard` in `src/MatchViews.tsx`, op het witte vlak (`surface="default"`), met een rij per speler.
De kaart toont naast de doelpunten de minuten per doelpunt (#2484), als de wedstrijdgegevens minstens de helft van de gespeelde wedstrijden van de gekozen competitie dekken (`recordsCoverSeason`).
Elke speler met een doelpunt in wedstrijdgegevens die tellen, heeft een cijfer (`scorerMinutesOf` in `src/scorer-minutes.ts`); zonder cijfer staat er een streepje.
Beide kolommen zijn te sorteren (`showMinutesPerGoal` van `TopScorersTable`), de tabel begint op doelpunten, en de plaats volgt de kolom die sorteert, met ⋮ bij een gedeelde plaats (#2611).
Onder de tabel staat, alleen als wedstrijden of doelpunten ontbreken, hoeveel doelpunten het cijfer telt (`minutesPerGoalSentence`), en de link "Alle spelers op minuten per doelpunt".
De kaart op de pagina van een club heeft de kolom niet.
Kennen we van minder dan 70% van onze doelpunten in het seizoen de maker (`partlyKnownScorers` in `src/matches.ts`, #2610), dan heeft de kaart geen plaatsen en geen minuten, en staat boven de tabel "We kennen de maker van 16 van de 104 doelpunten.".
De kleine kaart Doelpuntenmakers op Spelers zegt dan die zin.
Het kerngetal "doelpunten van spelers" is "16 van de 104" zodra we een maker missen, en het derde getal "6 van de 50" als het seizoen onder de grens voor assists is.
De pagina van een club heeft er een korte vorm van, de top 5 (`topFiveOf` in `src/matches.ts`, met spelers met evenveel doelpunten op één rij), en linkt naar een pagina met alle spelers die tegen de club scoorden (zie _De pagina met alle doelpuntenmakers tegen een club_).

- **De lijst:** `topScorersOf` in `src/matches.ts` telt de doelpunten uit de doelpuntenmakers die bij de wedstrijden horen (`match_goals`), dus er is geen eigen vraag voor.
  Een strafschop telt mee; een eigen doelpunt niet, ook niet dat van een tegenstander dat voor ons telt, en een doelpunt van de tegenstander ook niet.
  Een doelpunt telt voor de persoon erachter (`person_id`, zie _Een speler is een persoon met een eigen `id`_ in `docs/beslissingen/hosting-en-data/`), dus twee titels van één artikel zijn één rij ("Alfreð Finnbogason" en "Alfred Finnbogason"), en twee personen met dezelfde achternaam zijn twee rijen.
  Heeft het doelpunt geen persoon, dan telt het voor de speler (`player_id`), anders voor de titel van de pagina (`playerPage`), anders voor de naam zoals de wedstrijdpagina hem toont, als een rij van zichzelf, zodat er geen doelpunt verloren gaat, ook niet als het opvragen van een titel mislukte.
  De naam komt uit `persons`: de voornaam gewoon en het voorvoegsel met de achternaam halfvet, met `PlayerName` (`personNameParts` in `src/player-name.ts`).
  Heeft de persoon geen achternaam, dan staat de hele naam gewoon; heeft het doelpunt geen persoon, dan staat de naam van de wedstrijdpagina, gesplitst door `splitPersonName`: het eerste woord is de voornaam en de achternaam begint bij het eerste voorvoegsel, zonder verder te raden.
  Spelers met evenveel doelpunten hebben dezelfde plaats en staan op alfabet van de achternaam zonder voorvoegsel: Joost van Aken staat onder de A.
  Naast het getal staat dezelfde balk als in de stand (`bar.css` in het designsysteem): de lengte is het aandeel van de doelpunten van de topscorer, die de balk vult.
  Direct onder de kop, boven de tabel, staat hoeveel spelers er scoorden, zoals "11 spelers hebben gescoord": dezelfde plek en stijl als bij de nul gehouden.
  Mist van een gespeelde wedstrijd met een doelpunt van ons de doelpuntenmakers, dan staat onder de tabel "Van 2 van de 11 wedstrijden kennen we de doelpuntenmakers niet."
  Onder de grens van 70% bekende doelpuntenmakers staat die regel er niet: dan zegt de zin boven de tabel van hoeveel doelpunten we de maker kennen.
  De kop van de doelpunten is het pictogram van de doelpunten, met het woord erbij onder de tabel.
  Zonder doelpunten staat er een zin in plaats van een tabel.

De pagina deelt alles rond het seizoen met Wedstrijden: de kiezer, de adressen `/spelers/2025-26` en de route `app/spelers/kies`, via `playersPath` in `src/season-page.ts`.
`alle` is geen seizoen: `seasonFromSlug` leest het niet (`allSeasonsSlug` in `src/seasons.ts`), en de balk van Spelers kent het.
De themapagina's van Wedstrijden gebruiken dezelfde hulp voor hun eigen `/alle`.
De keuze van competitie werkt ook hier, via `?competitie=`.
De wedstrijden van alle seizoenen komen uit `getAllTimeMatches` (één query: `listAllMatchGoals` in `@fansite/db/queries`, een uur bewaard); de tellingen staan in `src/all-time-players.ts` en de kaarten in `src/AllTimePlayersCards.tsx`.
De kaart Doelpuntenmakers van alle seizoenen (anker `#doelpuntenmakers`): de eerste tien plaatsen als `TopScorersTable` met de kolom Jaren (`showYears`).
Zijn er meer doelpuntenmakers, dan eindigt de kaart met de link "Alle 241 doelpuntenmakers" naar de lijstpagina met iedereen (`ListLink`, zie _Lijstpagina's_), met de keuze van competitie.
Op een smalle kaart, zoals op een telefoon, vervalt de kolom Jaren en staan de jaren onder de naam.
De jaren bij de club komen uit de seizoenen in de selectie (`getPersonSeasons`, `listPersonSeasons`): `2012/13` en `2013/14` zijn `2012–2014`.
Onder de kaart staat van hoeveel gespeelde wedstrijden we de doelpuntenmakers niet kennen.
De kaarten Meerdere doelpunten (`#meerdere-doelpunten`) en Strafschopnemers (`#strafschopnemers`, zie _Doelpunten van de spelers_) en Meeste seizoenen in de selectie (`#meeste-seizoenen-in-de-selectie`, `SquadSeasonsCard`: de top 5 met de jaren bij de club en het aantal seizoenen, uit `getPersonSeasons` en `getSquadPeople`; ze volgt de keuze van competitie niet), dan de kaart Doelpunten per land (`#doelpunten-per-land`, de vijf landen met de meeste doelpunten; `GoalGroupsCards`, geteld door `goalsByCountryOf` met `getPersonTraits`; ze volgt de keuze van competitie en laat een doelpunt zonder persoon of land buiten de staven, met een zin die zegt van hoeveel doelpunten we het land niet kennen), en de bronvermelding.
Een kaart zonder inhoud in de gekozen competitie ontbreekt.
De kaarten Assists, Betrokken bij doelpunten en Invallers die scoorden staan hier niet: we hebben de opstellingen van alle seizoenen niet, en `/spelers/doelpunten/alle` leest de wedstrijdgegevens niet.
De kaarten Speeltijd per speler, Minuten, Kaarten, Doelmannen, Negentig minuten, Starters en Finishers (`AllPlayersCard`, `RankingCard` en `GoalkeepersCard` in `src/RecordFiguresCards.tsx`, #832, #1224, #1881, #1893 en #1894) staan op Speeltijd, alleen bij een seizoen met minstens één wedstrijd met gegevens die tellen (zie hieronder).
De link terug boven de tabel met alle spelers gaat naar de kaart waarvan de link deze `?sorteer=` geeft, op Speeltijd of Doelpunten, met seizoen en competitie (`cardOfSort` en `allPlayersCardLinks`); zonder zo'n kaart naar Speeltijd per speler op Speeltijd (#2588).
**Opstellingen van een deel van de wedstrijden** (#2834, `withEveryGoal` in `src/season-players.ts`): Speeltijd per speler, Alle spelers, alle cijfers en de kaart Spelers van de beker en Europa tellen dan doelpunten en kaarten van elke wedstrijd, en de andere cijfers alleen van de wedstrijden met een opstelling.
De doelpunten zijn die van de pagina's Doelpunten (`topScorersOf`); de kaarten ook die uit wedstrijdgegevens zonder precies elf basisspelers, elk één keer (`readUnrecordedCards` met `incompleteRecords`).
Een speler zonder wedstrijd met een opstelling heeft een rij met streepjes, en onder de tabel staan `partlyLineUpSentences`.
Betrokken bij doelpunten telt dezelfde doelpunten; minuten per doelpunt alleen de wedstrijden met een opstelling.
Heeft de gekozen competitie geen enkele opstelling, dan toont die pagina alleen de spelers met een doelpunt of een kaart, met die cijfers (`goalsAndCardsTable` en `playersWithoutLineUps`, #2824).
De link terug gaat dan naar Speeltijd, zonder anker als Speeltijd geen kaarten heeft.
Kies je boven die tabel een ander seizoen, dan gaat de sortering mee als `?sorteer=`, met `&richting=omgekeerd` als de richting niet die van de eerste klik is (`tableSortFields` en `sortFieldsOf`, #2665).
De kolom Speler heet in het adres `naam`.
De route `alle-spelers/kies` laat alleen bekende waarden door.
Doelpunten van een seizoen (`PlayerGoalsPage` in `app/spelers/doelpunten/goals-page.tsx`) heeft twee kolommen van gelijke breedte (`columns="equal"` van `ThemePage`, #2311): links de spelers, op het witte vlak, rechts de doelpunten zelf, op het zachte.
Links staan Doelpuntenmakers, Assists en Betrokken bij doelpunten (de laatste twee niet bij elk seizoen), rechts Matchwinnaars, Records van spelers (alleen de jongste en de oudste doelpuntenmaker en het snelste doelpunt, `PlayerRecordsCard`), Meerdere doelpunten, Strafschopnemers en Invallers die scoorden.
`RankingCard` en `MatchWinnersCard` hebben daarvoor een prop `surface`.
De drie kaarten en de kolom minuten per doelpunt uit de wedstrijdgegevens lezen de gegevens van het seizoen en de gekozen competitie (`loadRecordFigures` in `src/record-page-data.ts`, dat Speeltijd deelt).
Invallers die scoorden staat er bij elk seizoen met minstens één wedstrijd met gegevens die tellen, ook als de gekozen competitie er geen heeft.
Assists staat er alleen met een lijst (zie hieronder).
Betrokken bij doelpunten (`#betrokken`, #2289) telt de doelpunten en assists samen, met de kolommen Doelpunten, Assists en een derde kolom "doelpunten en assists" (`thirdFigure` van `TopScorersTable`).
Van een speler zonder wedstrijd met een opstelling kennen we de assists niet: die kolom en het totaal zijn dan een streepje, de plaats volgt de doelpunten, en een zin onder de tabel zegt dat (#2847).
De kaart staat alleen bij een seizoen waarvan de wedstrijdgegevens genoeg zeggen: ze dekken het seizoen (`recordsCoverSeason`), hebben minstens 10 doelpunten van onze spelers en minstens 70% daarvan heeft een assist (`hasGoalInvolvement` in `src/record-figures.ts`).
Die doelpunten zijn zonder strafschoppen (#2299), want een strafschop heeft nooit een assist, en eigen doelpunten tellen voor geen speler.
Bij het aandeel van 70% telt ook een doelpunt met "Geen assist" niet mee (#2300); de ondergrens van 10 doelpunten telt het wel.
Dat geldt voor het hele seizoen, ook bij een gekozen competitie, die alleen de cijfers verandert.
Dezelfde grens zegt of de assists van een seizoen bekend genoeg zijn (`assistsKnownEnough`, #2609): de dekking, minstens één bekende assist en 70% van de doelpunten die er een kunnen hebben.
Daaronder, en als de gekozen competitie geen assist heeft, is er geen kaart Assists: de pagina zegt onderaan in één zin waarom, zoals "Van de 50 doelpunten zonder strafschop kennen we er bij 6 de assist." (`noAssistListSentence`, #2707).
De link terug boven de tabel met alle spelers heeft dan geen anker.
In de tabellen van een selectie is 0 assists dan een streepje; op de pagina van een speler ook in Per seizoen, waar het totaal en het kerngetal zeggen dat niet alles bekend is.
Op die pagina telt de gekozen competitie, zoals bij zijn lijst met assists, en de cijfers van Wikipedia worden niet beoordeeld.
Het gemaakte seizoen van de rooktest heeft 8 doelpunten en dus niet de kaart; het seizoen van de opstellingen heeft er 12 met 9 assists en wel.
Een seizoen zonder wedstrijdgegevens heeft onder de kerngetallen één regel met een link naar Speeltijd van het laatste seizoen met opstellingen (`NoRecordsLine`), een seizoen met een deel van de wedstrijdgegevens niet: elke kaart zegt zelf van hoeveel wedstrijden de gegevens ontbreken.
Kunnen de wedstrijdgegevens niet gelezen worden, dan staat de pagina zonder de vier kaarten en zonder de regel, met de kerngetallen van een pagina zonder wedstrijdgegevens, en zegt het log waarom.
Het derde kerngetal is dan "doelpunten met een assist", met de dekking in de noot (`playerGoalsKeyFigures` met `records`), alleen als de wedstrijdgegevens een assist hebben; anders blijft het "strafschoppen benut".
Op Invallers die scoorden heeft elke speler een eigen rij, ook op een gedeelde plaats, die opent met de wedstrijden waarin de speler als invaller scoorde (`substituteMatches` van `readPlayerRecordStats` en `substituteMatchesOf` in `src/scorer-matches.ts`, #2098).
Zo werkt ook Assists (#2722): elke speler heeft een eigen rij, die opent met de wedstrijden waarin de speler een assist gaf (`assistMatches` en `assistMatchesOf`).
De zin boven de tabel van Invallers die scoorden zet de doelpunten van de invallers tegenover al onze doelpunten uit dezelfde wedstrijdgegevens.
Negentig minuten telt de wedstrijden waarin een speler in de basis stond, niet werd gewisseld en geen rode of geel-rode kaart kreeg (`wholeMatches` van `readPlayerRecordStats`); Starters en Finishers tellen de kolommen gewisseld en ingevallen van Speeltijd per speler.
De tabel Speeltijd per speler heeft de kolommen minuten, basis, gewisseld, ingevallen, doelpunten, assists, geel en rood, in die volgorde.
Van een speler in een wissel of met een rode kaart zonder minuut kennen we de minuten van die wedstrijd niet: die telt niet mee in zijn minuten, en de kaart zegt van hoeveel wedstrijden dat zo is (`unknownMinutesNote`).
Ze lezen alleen de wedstrijdgegevens (`getSeasonRecordFigures` in `src/season-record-figures.ts`, vijf minuten bewaard per seizoen en keuze, met `readPlayerRecordStats` van `@fansite/db/match-records`), volgen de schakelaar, en zeggen onder de kaart van hoeveel gespeelde wedstrijden ze geen gegevens met onze elf basisspelers hebben, met "Bron: eigen administratie".
`src/record-figures.ts` zet de cijfers in volgorde: de top 5 met gedeelde plekken (`rankedPlaces`, zie hieronder) en de rijen van de tabel op minuten en dan naam (`figureRows`).
Deze kaarten knippen hun top 5 op dezelfde manier (`cutTopPlaces` in `src/top-places.ts`, #2611): de ranglijsten van Speeltijd en Doelpunten (ook Matchwinnaars), Meerdere doelpunten en Strafschopnemers, Meeste seizoenen in de selectie, Doelpuntenmakers tegen een club en "Het vaakst" van Onze schutters.
Vaakst raak tegen en Vaakst de nul tegen op de pagina van een speler volgen dezelfde regel bij vier clubs, en hebben de andere clubs achter de knop "Toon alle N clubs" (#2647).
Een gelijke stand op de rand blijft staan tot drie namen; een grotere groep wordt een zin, zoals "en 8 spelers met één kaart" (`restSentence`).
Slaat de redactie wedstrijdgegevens als `klaar` op, dan bewaart `saveRecord` elke speler wiens doelpunten in de wedstrijdgegevens afwijken van de tabel van Wikipedia als een rij in `player_stat_differences` (`compareRecordGoals`, #974).
De redactie beslist erover op `/beheer/spelers/kwaliteit/spelerscijfers/<seizoen>` (zie _De kwaliteit van de gegevens_).
Kan de database niet worden gelezen, dan blijven de kaarten weg en houdt de rest van de pagina zijn inhoud.

De kerngetallen van een speler staan in een compacte rij, met één regel eronder die de jaren noemt en wat de telling beperkt (`playerKeyFigures` in `src/player-key-figures.ts`).
Een 0 staat er alleen als we zeker weten dat het er 0 zijn (#2911): bij doelpunten weten we elke maker, bij de andere cijfers hebben we elke opstelling en uitslag.
Anders valt het cijfer weg, ook op de deelafbeelding; blijven er minder dan twee over, dan is er geen rij en geen regel.
Een speler kan boven die cijfers een inleiding hebben die een taalmodel schreef: [`src/player-introductions.md`](src/player-introductions.md) zegt hoe je er een maakt en controleert.
Rust zo'n tekst op een feit dat alleen uit de Nederlandse Wikipedia komt, dan staat dat artikel onder Bronnen.
De beschrijving van de pagina voor zoekmachines maakt code voor elke speler (`src/player-description.ts`).

### Lijstpagina's

Een lijst over alle seizoenen waarvan een kaart op een themapagina alleen het begin toont, staat heel op een eigen pagina onder die themapagina (#2055), met een adres van haar thema en één Nederlands woord, zoals `/spelers/doelpunten/doelpuntenmakers`, ook als de lijst alle seizoenen telt (#2076).
`src/ListPage.tsx` is wat deze pagina's delen:

- **`ListPage`** is de opbouw: een link terug naar de kaart op de themapagina, met het anker van de kaart en de keuze van competitie (`Page.Back`), de kop, één regel kleine tekst, de keuze van competitie (`Page.Toolbar`, alleen als er iets te kiezen is), één kaart zonder kop, en dus zonder anker en zonder afbeelding om te delen, en de bronvermelding.
  Op een breed scherm staat de keuze naast de kop en is de kaart zo breed als de brede kolom van een themapagina.
  Een lijst zonder keuze van competitie, zoals die met de clubtopscorers, geeft geen `competition` en geen `matches`.
- **`ListLink`** is de laatste regel van de kaart op de themapagina: een `CardLink` naar de lijstpagina, met de keuze van competitie.
  De afbeelding van de kaart laat hem weg.
- De balk onder het menu komt van een eigen route in `app/@subnav` en linkt zoals op de themapagina van alle seizoenen.
  Onder een thema met seizoenen is die route ook nodig omdat `[seizoen]` anders het woord neemt.
- Een lijst onder Resultaten, Doelpunten of Rondom die alle seizoenen telt, heeft geen `alle` in haar adres.
  Haar route in `app/@subnav` geeft de balk daarom zelf `allSeasonsSlug` als seizoen, zodat die "Alle seizoenen" aanhoudt.
  Alleen `/wedstrijden/resultaten/alle/uitslagen` houdt `alle`, want de kaart met alle uitslagen van dit seizoen staat ook op Resultaten (#2615).
- Een nieuwe lijstpagina staat in `src/pages.ts` en in de lijst van `e2e/pages.spec.ts`.
  Een lijstpagina per club (`/tegenstanders/<club>/doelpuntenmakers`, #727, en `/tegenstanders/<club>/uitslagen`, #2615) staat niet in `src/pages.ts` maar in de sitemap, die haar uit de lijst met clubs haalt, en in de lijst van `e2e/pages.spec.ts`.

### Doelpunten van de spelers

`/spelers/doelpunten` is de eerste van de drie themapagina's van Spelers die de pagina Cijfers van Spelers hebben vervangen (#1885, #1886, #1890): Doelpunten, Speeltijd en Selecties.
Het is een themapagina zoals die van Wedstrijden (zie `ThemePage`), met de adressen `/spelers/doelpunten`, `/spelers/doelpunten/<seizoen>` en `/spelers/doelpunten/alle`, en de route `app/spelers/doelpunten/kies` voor de kiezer (`playerGoalsPath` in `src/season-page.ts`).
`doelpunten`, `speeltijd`, `historie` en `selecties` zijn gereserveerde adressen onder `/spelers` (`reservedPlayerSlugs`).
De link staat in de balk van Spelers (zie _De balk van Spelers_).

- **De pagina van een seizoen** is `PlayerGoalsPage` in `app/spelers/doelpunten/goals-page.tsx`: de brede kolom heeft Doelpuntenmakers (`TopScorersCard`, zonder het oude anker `#topscorers`), Matchwinnaars (zie hieronder) en Records van spelers (`PlayerRecordsCard`).
  De smalle kolom heeft Meerdere doelpunten en Strafschopnemers (zie hieronder).
- **Alle seizoenen** is `AllPlayerGoalsPage` in `app/spelers/doelpunten/all-goals-page.tsx`: de kaart Doelpuntenmakers is hier de lijst van alle seizoenen met de jaren bij de club (`AllTimeScorersCard`, met hetzelfde anker `#doelpuntenmakers`), met Matchwinnaars eronder.
  Onder de kaarten staat een link naar Records van de spelers (zie hieronder).
  De smalle kolom heeft Meerdere doelpunten, Strafschopnemers en Doelpunten per land.
  Een kaart zonder doelpunt om te tonen staat er niet.
- **De lijstpagina met alle doelpuntenmakers** (`app/spelers/doelpunten/doelpuntenmakers`, #2056) toont elke speler met een doelpunt in één `TopScorersTable` met `showYears` (zie _Lijstpagina's_).
- **De lijstpagina Meerdere doelpunten** (`app/spelers/doelpunten/meerdere-doelpunten`, #2703) toont elke keer dat een speler in een wedstrijd twee keer of vaker scoorde, in een `DataTable` met tekst: de datum, de speler met het aantal en de wedstrijd als `ShortMatch`, de grootste aantallen bovenaan en dan de nieuwste.
  Daaronder staat per speler hoe vaak, in een `TopScorersTable`.
  De wedstrijd is een link als ze een pagina heeft.
  De datum sorteert op de dag, de speler op de achternaam en de wedstrijd op de tegenstander.
  De kaart Meerdere doelpunten van alle seizoenen linkt er altijd heen.
- **De lijstpagina met de strafschoppennemers** (`app/spelers/doelpunten/strafschoppen`, #2646) toont elke speler met een benutte strafschop in één `TopScorersTable`, met gedeelde plaatsen op één rij, en de zin over het aandeel.
  De kaart Strafschopnemers van alle seizoenen linkt er bij meer dan vijf spelers heen.
- **De lijstpagina met de doelpunten per land** (`app/spelers/doelpunten/landen`, #2646) toont elk land in dezelfde balken als de kaart (`CountryGoals`).
  De kaart toont er vijf en linkt er bij meer landen heen.
- **De lijstpagina met alle matchwinnaars** (`app/spelers/doelpunten/matchwinnaars`, #2060) toont elke matchwinnaar in één `TopScorersTable` met `showYears`.
  Onder de kop staan de uitleg van het woord en het aantal spelers.
  Een rij klapt open en toont de zeges, met bij elke zege de wedstrijd, de datum, de competitie en de minuut.
  Viel de matchwinnaar in, dan staat vóór het doelpunt de pijl van het invallen met de minuut (#2801).
  Er staat geen stand achter de minuut, want die is de uitslag.
  `matchWinnerRowsOf` in `src/match-winners.ts` maakt de rijen.
- **De kaart Matchwinnaars** (`MatchWinnersCard` in `src/MatchWinnersCard.tsx`, anker `#matchwinnaars`) staat wit in de brede kolom, onder Doelpuntenmakers, bij een seizoen en bij alle seizoenen.
  Onder de kop staat de uitleg: "De matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd." (`matchWinnerExplanation`).
  `matchWinnersOf` in `src/match-winners.ts` telt per speler de zeges waarin hij matchwinnaar was (#2096).
  Dat kan alleen bij een zege met precies één doelpunt verschil waarin het laatste doelpunt van de wedstrijd van ons is.
  De doelpunten van beide clubs staan daarvoor op minuut, dan op blessuretijd en dan in de volgorde in de wedstrijdgegevens.
  We volgen zo'n zege als de doelpunten in de wedstrijdgegevens samen de uitslag zijn, en bij een andere uitslag dan 1–0 elk doelpunt een minuut heeft.
  Was het beslissende doelpunt een eigen doelpunt van de tegenstander, dan is er geen matchwinnaar van ons.
  De regel over de gegevens zegt van hoeveel zeges met één doelpunt verschil we niet weten of er een matchwinnaar was, en in hoeveel zeges een eigen doelpunt beslissend was.
  Bij een seizoen heeft elke speler een eigen rij, ook op een gedeelde plaats, die opent met de zeges die de speler besliste, de nieuwste eerst, zoals op de lijstpagina (#2485).
  De kaart van alle seizoenen opent geen rijen, en linkt naar de lijstpagina als er een speler op staat.
  De kaart van een seizoen heeft elke matchwinnaar: de top 5 direct en de rest achter de knop "Toon alle N matchwinnaars" (#2647).
  Een seizoen zonder zege heeft de kaart niet.
  Heeft een seizoen of keuze wel zeges maar geen matchwinnaar, dan zegt een zin dat (`noMatchWinnerSentence`).
  Volgen we elke zege met één doelpunt verschil, dan had geen zege een matchwinnaar; anders kennen we er geen.
  De kaart volgt de keuze van de competitie, en de beslissingen staan in `docs/beslissingen/redactie/`.
- **De kaart Meerdere doelpunten** (`#meerdere-doelpunten`, `MultipleGoalsCard` in `src/PlayerGoalsCards.tsx`, #2703) staat zacht in de smalle kolom.
  Elke regel is een speler in een wedstrijd waarin die twee keer of vaker scoorde: het aantal, de speler en de wedstrijd (`multipleGoalsOf`, in een `FigureList`).
  Onder de naam staat de wedstrijd en daarachter de datum (`MatchThenDay`, #2722).
  De grootste aantallen staan bovenaan, daarna de nieuwste.
  De lijst is geknipt als de andere top vijf (`cutTopPlaces`), met een zin zoals "Nog 12 keer 3 doelpunten" over de groep die niet past.
  Bij een seizoen toont een knop de rest (`ShowAll`), bij alle seizoenen linkt de kaart naar de lijstpagina.
  Een regel zegt van hoeveel wedstrijden we de doelpunten kennen (`DataLine`).
  Zonder zo'n wedstrijd is er geen kaart.
- **De kaart Strafschopnemers** (`#strafschopnemers`, `PenaltyTakersCard`, #2703) staat eronder, met de ranglijst van de spelers die een strafschop benutten (`penaltiesOf`), de zin met het aandeel en de regel over de gegevens.
  Bij een seizoen toont een knop de rest, bij alle seizoenen linkt de kaart bij meer dan vijf spelers naar de lijstpagina.
  Bij een seizoen heeft elke speler een eigen rij, die opent met de wedstrijden met een benutte strafschop (`scorerMatchesOf` met `penaltiesOnly`, #2722).
  Zonder doelpunt is er geen kaart.
- **De kaarten Records van spelers, Meerdere doelpunten en Strafschopnemers** nemen een lijst wedstrijden, dus een seizoen is dezelfde berekening op minder wedstrijden (`playerRecordsOf`, `multipleGoalsOf` en `penaltiesOf` in `src/all-time-players.ts`).
  De geboortedatums en de adressen van de pagina's van de wedstrijden komen uit `src/player-goal-data.ts`.
  Kan de pagina ze niet lezen, dan toont ze de kaarten zonder, en logt ze de fout.
- **De kerngetallen** komen uit `playerGoalsOf` (`src/player-goals.ts`) en `playerGoalsKeyFigures` (`src/statistics-key-figures.ts`): de doelpunten van de spelers, hoeveel spelers scoorden (geteld zoals `topScorersOf` telt), de benutte strafschoppen en de eigen doelpunten, met in de naam hoeveel er voor en tegen ons waren.
  Ze tellen de wedstrijden van de gekozen competitie waarvan we de doelpuntenmakers kennen.
  Kennen we ze van een deel van de gespeelde wedstrijden, dan zegt een regel eronder "Op basis van 7 van de 34 wedstrijden." (`basedOnSentence`).
- **Een seizoen zonder gespeelde wedstrijd** heeft de kop, de keuzes en de zin van `NoMatchesYet`.

### Records van de spelers

`/spelers/records` (`app/spelers/records/records-page.tsx`, #2762) beantwoordt welke spelers een record hebben, over alle seizoenen.
Het is een themapagina met de keuze van competitie, zonder keuze van seizoen en zonder kerncijfers.
De kaarten staan in `src/PlayerRecordsCards.tsx`:

- Uitschieters: de meeste doelpunten in één wedstrijd, seizoen en kalenderjaar, met een link naar Meerdere doelpunten.
- Leeftijd: de jongste en de oudste doelpuntenmaker (`playerRecordsOf`; de leeftijd in jaren en dagen uit `getPersonBirthDates`, en de datum zelf staat nooit op de pagina).
- Snelheid: het snelste doelpunt, de snelste hattrick en het laatste doelpunt (`playerFeatsOf` in `src/all-time-players.ts`).
- Reeksen: de meeste wedstrijden op rij gescoord en gespeeld (`playerStreaksOf` in `src/player-career-records.ts`, zoals de andere vier kaarten hieronder).
  Elke wedstrijd van de club in de keuze telt, over seizoenen heen.
  Een reeks van één wedstrijd is geen reeks.
- Trouw: de meeste wedstrijden, de meeste keren de nul (alleen keepers) en de meeste seizoenen in de selectie (alleen bij Alles), met een link naar Alle spelers, alle cijfers.
  Wedstrijden en de nul telt `playerSeasonsOf`, de functie van de pagina van een speler.
  `readEveryPlayerFacts` leest daarvoor alle spelers in één keer, en dat blijft vijf minuten bewaard.
- Posities: de meeste doelpunten door een verdediger, middenvelder en aanvaller, naar de linie van de persoon.
- Tegenstanders: tegen de meeste clubs gescoord en de meeste doelpunten tegen één club; een club die van naam veranderde, telt één keer.

Ontbreken er opstellingen of selecties, dan zegt de kaart dat onder de records, berekend uit de gegevens.

Een hattrick telt alleen als we de minuut van elk doelpunt van de speler in die wedstrijd kennen.
Blessuretijd telt als minuten na 45, 90, 105 of 120.
Begint de hattrick in de blessuretijd van een eerdere helft, dan telt die minuut zonder blessuretijd.
Een record zonder gegevens en een kaart zonder record staan er niet.
Op een telefoon staan de kaarten in de volgorde Uitschieters, Leeftijd, Snelheid, Reeksen, Trouw, Posities, Tegenstanders.
Op een breed scherm staan Uitschieters, Snelheid en Reeksen in de brede kolom en de andere vier in de smalle.
`Page.Main` heeft daarom vier gebieden: de eerste kaart van de brede kolom, de eerste van de smalle, de rest van de brede en de rest van de smalle.
Een gebied met meer dan één kaart is een `Page.Section` met de namen van de kaarten.
Een gebied met één kaart is een `Page.Cell`, want de kaart heeft die naam al.
De bronvermelding noemt TheStatsAPI als er wedstrijdgegevens daarvan meetellen (`hasStatsApiRecord`).

### Speeltijd van de spelers

`/spelers/speeltijd` is de tweede themapagina van Spelers (#1885, #1888), voor wat alleen de seizoenen met wedstrijdgegevens hebben.
Het is een themapagina op `ThemePage` zoals Doelpunten, met de adressen `/spelers/speeltijd` en `/spelers/speeltijd/<seizoen>`, en de route `app/spelers/speeltijd/kies` voor de kiezer (`playerPlayingTimePath` in `src/season-page.ts`).
Er is geen `/spelers/speeltijd/alle`: dat adres is "niet gevonden", en de kiezer heeft geen "Alle seizoenen" (`ThemeChoices` met `allSeasons={false}`).
De link staat in de balk van Spelers (zie _De balk van Spelers_).

- **De pagina van een seizoen** is `PlayerPlayingTimePage` in `app/spelers/speeltijd/playing-time-page.tsx`.
  De brede kolom heeft Speeltijd per speler (`AllPlayersCard`), Basisspelers per positie (`SeasonPitchCard`), Formaties (`FormationsCard`) en Cijfers van de fans (`SeasonRankingCard`), de smalle kolom Minuten, Doelmannen (`GoalkeepersCard`), Kaarten, Negentig minuten, Starters en Finishers (`RankingCard`).
  Formaties telt onze formaties in de gespeelde wedstrijden met afgeronde wedstrijdgegevens, met de keuze van competitie (`formationsOf` in `src/formations.ts`).
  Een seizoen zonder opstellingen toont de kaart onder de zin daarover.
  Heeft zo'n seizoen losse kaarten, dan staan onder de zin ook de kerngetallen en de kaart Kaarten.
  Assists, Betrokken bij doelpunten, Invallers die scoorden en de minuten per doelpunt staan op Doelpunten (#2311, zie _Doelpunten van de spelers_), en hun ankers op Speeltijd zijn weg, zonder alias.
  De kaarten hebben de ankers die ze op de pagina Cijfers hadden, en tellen de wedstrijdgegevens van de gekozen competitie (`getSeasonRecordFigures`).
  Kaarten (`#kaarten`, #1893) staat op het totaal van geel en rood, met twee keer geel in een wedstrijd als een van elk, en heeft de kolommen Geel en Rood (`secondFigure` van `TopScorersTable`).
  Doelmannen (`#doelmannen`, #1894) heeft een rij voor elke speler met de linie `doelman` die speelde, met zijn wedstrijden, minuten en keren de nul gehouden (`cleanSheets` van `readPlayerRecordStats`).
  De nul telt alleen als hij in de basis stond, niet werd gewisseld of weggestuurd en we niets tegenkregen, ook niet in de verlenging.
- **Basisspelers per positie** (`#basisspelers-per-positie`, #2074, eerst "Wie stond waar?") toont op onze helft van het veld wie er per plek het vaakst begon, met `SeasonPitch` uit het designsysteem.
  Het uitklapblok "Concurrenten" eronder laat met `PlaceContenders` zien om welke plekken concurrentie was en wie vast op zijn plek speelde (#2977).
  Een plek heeft concurrentie als niemand er in 75% of meer van de getelde wedstrijden begon; zonder zo'n plek is er geen uitklapblok.
  `getSeasonLineUps` (`src/season-pitch-data.ts`) leest de opstellingen van het seizoen met `readSeasonLineUps` en bewaart ze vijf minuten, en `seasonPitchFigures` (`src/season-pitch.ts`) telt ze.
  Een opstelling telt met wedstrijdgegevens met onze elf basisspelers en een formatie die het veld kan tekenen, en alleen in de meest gespeelde formatie.
  Gegevens van TheStatsAPI tellen pas als de redactie ze heeft opgeslagen.
  Met minder dan 5 zulke wedstrijden in het seizoen is er geen kaart, en met minder dan 5 in de gekozen competitie alleen de reden.
  De afbeelding van de kaart heeft het veld en de legenda, niet het uitklapblok.
  Kunnen de opstellingen niet gelezen worden, dan staat de pagina er zonder de kaart en zegt het log waarom.
- **Cijfers van de fans** telt alle wedstrijden, ook bij een gekozen competitie, en zegt dat in de regel over de gegevens onderaan de kaart ("Alle competities, ook bij een andere keuze"), niet onder de kop.
  De kaart staat er bij een seizoen met cijfers en bij het lopende seizoen, dat zegt dat er nog geen zijn.
  Een ander seizoen laat haar weg.
- **Geen rijen met nullen** (#2606): Speeltijd per speler, Alle spelers, alle cijfers en Doelmannen hebben alleen rijen voor wie een wedstrijd speelde (`whoPlayed` in `src/record-figures.ts`).
  Met opstellingen van een deel van de wedstrijden krijgt ook wie alleen een doelpunt of een kaart heeft een rij (zie _Opstellingen van een deel van de wedstrijden_).
  Onder de tabel noemt een alinea wie niet speelde, met links: de selectie zoals de kaart Selectie hem telt, en elke andere speler uit de wedstrijdgegevens (`playersWithoutMatches` in `src/players-without-matches.ts`, `PlayersWithoutMatches.tsx`).
  Wie we in de gekozen competitie kennen van een wedstrijd, een doelpunt of een kaart, staat er niet in; het doelpunt mag uit een wedstrijd zonder opstelling komen (`listSeasonRoster` in `packages/db/src/queries.ts`).
  Is van elke gespeelde wedstrijd onze opstelling bekend, dan begint ze met "Nog geen wedstrijden:" (lopend seizoen) of "Geen wedstrijden:", en anders met "Van deze spelers kennen we (nog) geen wedstrijden:".
- **De kerngetallen** komen uit `playerPlayingTimeKeyFigures` (`src/statistics-key-figures.ts`): de spelers die speelden, hoe vaak een doelman de nul hield (de som van de kolom "de nul" van Doelmannen, "keer de nul gehouden"), de kaarten met de verdeling in de naam, en hoeveel van de gespeelde wedstrijden gegevens met onze elf basisspelers hebben.
  Heeft geen enkele gespeelde wedstrijd van de gekozen competitie zulke gegevens, dan blijft alleen dat laatste kerngetal over, bijvoorbeeld "0 van 5 wedstrijden met een opstelling".
  Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart (`cardsCounted` in `@fansite/shared/match-record`), zoals in de kolommen Geel en Rood van Speeltijd per speler, de kaart Per seizoen en de lijst met kaarten van een speler.
- **De regel eronder** zegt van welke seizoenen we opstellingen hebben, uit de gegevens (`lineupLine` in `src/all-time-players.ts`).
  Seizoenen die op elkaar volgen zijn één periode, en een periode die tot het lopende seizoen loopt, begint met "vanaf".
- **Een seizoen zonder wedstrijdgegevens** heeft de kop, de keuzes en één zin met twee links: de doelpunten van dat seizoen en het laatste seizoen met opstellingen.
  Met losse kaarten (#2730) staan er ook de kerngetallen van de kaarten en de wedstrijden, en de kaart Kaarten.
  Een seizoen met een deel van de wedstrijdgegevens toont zijn kaarten, en elke kaart zegt van hoeveel wedstrijden we de cijfers niet kennen.
  Een seizoen zonder gespeelde wedstrijd heeft de zin van `NoMatchesYet`, zonder link naar alle seizoenen.
  Kunnen de wedstrijdgegevens niet worden gelezen, dan toont de pagina de foutpagina.

### Selecties

`/spelers/selecties` is de derde themapagina van Spelers (#1885, #1889), voor wat alle seizoenen vertellen: wie er scoorden en wie het langst bleven.
Het is een themapagina op `ThemePage` met `columns="equal"`, op één adres zonder seizoen: `playerSquadsPath` in `src/season-page.ts`.
Ze heeft geen keuzes, dus geen kiezer, geen schakelaar en geen `kies`-route.
Ze leest `?competitie=` niet, dus een waarde die we niet kennen is geen "niet gevonden".
De link staat in de balk van Spelers (zie _De balk van Spelers_).

- **De pagina** is `PlayerSquadsPage` in `app/spelers/selecties/squads-page.tsx`.
  De eerste kolom heeft Clubtopscorer per seizoen (`ClubTopScorersCard`, wit), de tweede Leeftijd van de selectie (`SquadAgeCard`, wit) boven Meeste seizoenen in de selectie (`SquadSeasonsCard`, zacht).
  Zonder Clubtopscorer staat Meeste seizoenen in de eerste kolom.
  Beide houden het anker dat ze op de pagina Cijfers hadden.
  Een kaart zonder gegevens staat er niet, en zonder speler heeft de pagina de kop en één zin.
  Kan de database niet worden gelezen, dan toont de pagina de foutpagina.
- **De kaart Leeftijd van de selectie telt dezelfde spelers** als de kaart Selectie (`squadPersonsOf` in `src/season-squad.ts`, #1954).
  Ze leest de seizoenen van elke persoon met de bron van de rij (`getPersonSeasonSources`) en per seizoen het niveau (`getSquadCompleteness`).
  Elke speler telt mee, uit welke bron we hem ook kennen (#3040).
  De kerngetallen, Meeste seizoenen in de selectie en de jaren bij de club tellen elk seizoen met een rij (`getPersonSeasons`).
- **Leeftijd van de selectie** toont per seizoen de gemiddelde leeftijd van de selectie op 1 september (`squadAgeOf` in `src/squad-age.ts`), als een lijn met een tooltip per seizoen.
  Alleen een speler met een volledige geboortedatum telt mee (`getPersonBirthDates`), en de regel over de gegevens zegt van hoeveel spelers die ontbreekt.
  Een selectie die waarschijnlijk niet compleet is, heeft een gestippeld stuk lijn (`apart` van `BarChart.Trend`) en in de tabel een voetnoot.
  De kaart toont geen naam en geen geboortedatum.
  Een seizoen met minder dan drie bekende geboortedata (`fewestBirthDates`) heeft geen punt, en in de tabel een streepje.
  Heeft geen enkel seizoen een leeftijd, zoals in de seed, dan heeft de kaart de kop en één zin.
- **Clubtopscorer per seizoen** telt alle competities en zegt dat in de regel over de gegevens onder de tabel ("In alle wedstrijden"), niet onder de kop.
  De kaart toont de 5 nieuwste seizoenen en sorteert niet.
  Boven de tabel staat dan "De clubtopscorer van de laatste 5 seizoenen", en bij vijf of minder het aantal seizoenen.
  Zijn er meer, dan eindigt ze met de link "Alle 37 seizoenen" naar `/spelers/selecties/clubtopscorers` (`ListLink`).
  Een seizoen onder de grens voor doelpuntenmakers heeft "onbekend" en een streepje, met in de voetnoot van hoeveel doelpunten we de maker kennen; bij sorteren op speler of doelpunten staat het onderaan (#2610).
- **De lijstpagina met de clubtopscorers** (`app/spelers/selecties/clubtopscorers`, #2061) toont elk seizoen in dezelfde tabel (`ClubTopScorersTable`), die op elke kolom sorteert (zie _Lijstpagina's_).
  Ze heeft geen keuze van competitie en leest geen `?competitie=`.
  De balk onder het menu houdt Selecties aan.
- **De lijstpagina met de meeste seizoenen** (`app/spelers/selecties/seizoenen`, #2646) toont elke speler uit een selectie in één `TopScorersTable` met `showYears`.
  De kaart Meeste seizoenen in de selectie linkt er bij meer dan vijf spelers heen.
- **De tabel van de clubtopscorers:** elke rij linkt met het seizoen naar Doelpunten van dat seizoen (`playerGoalsPath`), zonder keuze van competitie.
  Een schermlezer hoort "Doelpunten van 2024/25" (`linkPrefix` van `DataTable`), en op het scherm staat "2024/25".
  De doelpunten hebben een balk waar de tabel minstens 26 rem breed is (`bar: 'wide'` van `DataTable`).
  De langste balk hoort bij het hoogste aantal van alle seizoenen, op de kaart en op de pagina.
- **De kerngetallen** komen uit `playerSquadsOf` (`src/all-time-players.ts`) en `playerSquadsKeyFigures` (`src/statistics-key-figures.ts`): de spelers met een rij in de selectie van een seizoen (het aantal van het Overzicht), de seizoenen met een selectie, de landen van die spelers (`persons.country`) en het grootste aantal seizoenen dat één speler in een selectie stond.
  Dat laatste telt seizoenen en geen reeks, zoals Meeste seizoenen in de selectie.
  Kennen we van niemand een land, dan blijft het getal van de landen weg.
  Er is geen regel onder de kerngetallen.

## De tegenstanders

`/tegenstanders` is een subpagina van Wedstrijden, naast de themapagina's, met de pagina van elke club eronder op `/tegenstanders/<club>`; de oude adressen bestaan niet meer en hebben geen omleiding (zie _Tegenstanders hoort bij Wedstrijden_).
Het is een tabel met elke club waartegen sc Heerenveen speelde, van A tot Z, met het aantal gespeelde, gewonnen, gelijkgespeelde en verloren wedstrijden, de punten en het doelsaldo.
Elke clubnaam is een link naar `/tegenstanders/<club>`, waar `<club>` de `slug` van de club is (zie de README van `packages/db`).
De server stuurt de tabel in de volgorde van A tot Z zonder knoppen om te sorteren, en deze lijst heeft geen paginering.
Met JavaScript is elke kolom sorteerbaar, zoals elke lijst op de site; de kolom met het doelsaldo sorteert op het doelsaldo, dus de club waartegen het best ging, komt bovenaan.
De kolom met de punten zet clubs met evenveel punten in de volgorde van de KNVB (`pointsSortValues` in `src/opponents.ts`):
van hoog naar laag eerst de minste verliespunten (3 per gespeelde wedstrijd, min de punten), dan het beste doelsaldo en dan de meeste doelpunten voor.
Van laag naar hoog is dat andersom, en zijn clubs dan nog gelijk, dan staan ze in beide richtingen van A tot Z.
Op een telefoon staat onder de kop de balk "Op deze pagina:" met vier links, naar Alle tegenstanders, Het makkelijkst, Het moeilijkst en Laatste zege als die kaart er is (`opponentsShortcutsOf` in `src/opponents.ts`, `app/@shortcuts/tegenstanders`).
Een derde klik op dezelfde kolom zet de lijst terug in A tot Z.
De zes cijferkolommen hebben een pictogram met het hele woord voor een schermlezer, en een regel onder de tabel legt ze uit.
De punten (3 per winst, 1 per gelijkspel, ook in de seizoenen tot en met 1994/95, zoals de regel onder de lijst dan zegt, zie _De punten voor winst_) en het doelsaldo (met een teken: `+18`, `−2`, `0`) staan bij beide keuzes, en tellen alle wedstrijden die de lijst telt, de beker ook (`pointsOf` in `src/opponents.ts`).
De pictogrammen en woorden komen uit `tableColumns` van het designsysteem, zoals in elke tabel.
De rijkop is een link dankzij `href` op een rij van `DataTable`.
Een club met alleen wedstrijden die nog niet zijn gespeeld, staat erin met nullen.
De regel onder de tabel noemt het aantal clubs in de lijst en het eerste seizoen, zoals "52 clubs, sinds 1990/91".
De lijst staat in de hoofdkolom, op het witte vlak.
Vanaf 66 rem is die kolom breder dan de zijkolom (`columns="side"` op `Page.Main`); de pagina van een club houdt twee even brede kolommen.
De zijkolom heeft de zachte kaart "Het makkelijkst" (`RankingCard`) en de bronvermelding.
De kaart toont de clubs waartegen we gemiddeld de meeste punten per wedstrijd haalden, van de clubs met genoeg gespeelde wedstrijden (`topPointsOf` in `src/opponents.ts`): een vaste top 5 in één tabel, zonder knop, met en zonder JavaScript.
Hij telt dezelfde wedstrijden als de lijst en volgt dus de schakelaar.
Het is een `DataTable` met `sortable={false}`: de plaats komt uit `position` van een rij en het gemiddelde is de `key`-kolom, het kerngetal van de tabel.
Onder de kop staat "Gemiddeld aantal punten per wedstrijd" en een keuze Alle, Thuis en Uit (`VenueSwitch`, een `SegmentedControl` in de browser).
De drie knoppen hebben alleen een woord, zonder pictogram (#2546).
De server bouwt de drie panelen, ook de records van thuis en uit (`getClubRecords(choice, venue)`), en zonder JavaScript staat Alle er zonder knoppen.
Hoeveel gespeelde wedstrijden genoeg zijn, hangt af van de competitie van de pagina (`topPointsMinimum` in `src/opponents.ts`):
5 bij Alles en bij Competitie (of Eredivisie), 3 bij Beker en 2 bij Play-offs en bij Europa.
Bij Thuis en Uit geldt hetzelfde aantal, over alleen de thuiswedstrijden of de uitwedstrijden.
De regel onder de tabel noemt het aantal, en de tabel toont de clubs die meetellen, hoogstens vijf, ook als het er minder zijn.
Achter de regel staat hoeveel clubs meetellen, zoals "Daaraan voldoen 6 tegenstanders.".
Telt er geen club mee, dan staat er alleen een zin.
Bij een gelijk gemiddelde beslissen de minste verliespunten, dan het beste doelsaldo, dan de meeste doelpunten voor en dan de naam van A tot Z.
Daaronder staat de zachte kaart "Het moeilijkst" (`RankingCard` met `low`) met de clubs waartegen we gemiddeld de minste punten per wedstrijd haalden (`hardestOf` in `src/opponents.ts`).
Ze is dezelfde kaart als "Het makkelijkst", met een andere kop, ander anker en de andere richting: dezelfde uitleg, keuze, tabel, legenda en regel over het aantal wedstrijden, van laag naar hoog.
Ook bij een gelijk gemiddelde is de volgorde andersom, behalve de naam: die loopt van A tot Z.
Daaronder staat de zachte kaart "Laatste zege" (`LastWinCard`) met de clubs van het nieuwste seizoen in de stand, zonder sc Heerenveen, van de langste tijd sinds onze laatste zege in de Eredivisie tot de kortste (`lastWinsOf` in `src/opponents.ts`), met de keuze Alle, Thuis en Uit (`VenueSwitch`) voor de laatste zege thuis en uit.
De kaart volgt de schakelaar niet, maar haar links houden de keuze, en de regel onderaan zegt dat alleen wedstrijden in de Eredivisie tellen.
Het is een `DataTable` met tekst en twee kolommen: de club en "Dagen geleden", een kolom met `bar: true`.
De dagen staan rechts uitgelijnd en een `Bar` erachter is zo lang als de dagen van de langste wachttijd.
De datum van de laatste zege staat niet op de kaart.
Een club die we nog nooit versloegen, staat onderaan met "Nog nooit gewonnen" en zonder balk.
Dat geldt ook voor een club van de stand zonder eigen pagina, die we nooit troffen of die de stand anders schrijft: ze staat er zonder link.
De dagen tellen kalenderdagen tot vandaag in Nederland en worden bij elke vertoning berekend, niet in de cache bewaard.
Zonder twee clubs naast sc Heerenveen is er geen kaart.

De pagina van een club heeft de naam als h1, met "Eerder: …" eronder als de redactie een lijst van namen heeft ingevuld (zie _De namen van een club_ onder _Het beheer_).
De regel noemt de namen vóór de naam van nu met hun periode, zoals "Eerder: FC Zwolle t/m 2011/12" (`earlierNames` in `src/opponents.ts`).
Een club zonder lijst, of met één naam, heeft geen regel: de andere schrijfwijzen van Wikipedia (`club_names`, zoals `N.E.C.` bij `NEC`) staan er niet onder.
Heeft een naam een toelichting, dan staat onder de regel het uitklapblok "Over de namen" (`ClubNamesNotes`), met elke naam, zijn periode en de toelichting als gewone tekst.
De wedstrijden van de lijsten tonen de naam die in het seizoen van de wedstrijd gold; de database bepaalt die (zie _De namen van een club_ in de README van `@fansite/db`).
De pagina heeft twee kolommen.
De hoofdkolom heeft de keuze voor de competitie en de kaart Wedstrijden op het witte vlak: elke wedstrijd tegen de club, de nieuwste eerst, als `Match` (`MatchLine` in `src/MatchViews.tsx`, dezelfde code als Uitslagen).
Een gespeelde wedstrijd toont wat hij bij Uitslagen toont: de doelpuntenmakers waar we ze kennen, verlenging en strafschoppen, met de competitie en de ronde in de regel en de datum met het jaar (`matchMoment` in `src/match-format.ts`), zodat een wedstrijd uit een eerder seizoen te herkennen is.
Een regel met het seizoen boven de wedstrijd is er niet meer.
De regel noemt de club zoals Wikipedia hem in die wedstrijd schreef, en onder de lijst staat de legenda van de afkortingen die erin voorkomen (`MatchLegend`).
De scorers komen uit dezelfde bron als bij Uitslagen: `listClubMatches` leest ze met dezelfde hulpfunctie als `listSeasonMatches`.
Staat er een wedstrijd in het programma, dan komt die eerst in dezelfde lijst, de verst weg bovenaan en de eerstvolgende direct boven de gespeelde wedstrijden, zodat de data van boven naar onder van later naar eerder lopen; er zijn geen onderkoppen, want een wedstrijd zonder uitslag spreekt voor zich.
Hebben we tegen de club alleen wedstrijden zonder bekende uitslag, dan staat er geen kaart maar een zin die dat zegt (`noMeetingsSentence` in `src/opponents.ts`, #2667).
Onder de kop staat de keuze Alle, Thuis en Uit (`?waar=thuis` of `?waar=uit`, `SegmentedLinks`), alleen als de club in de gekozen competitie zowel thuis als uit een wedstrijd heeft; ze geldt voor de hele kaart (`parseVenue` en `venueMatchesOf` in `src/opponents.ts`).
Wat komt, bepaalt `programmeOf` in `src/matches.ts`, dezelfde regel als Programma (`upcomingOf` in `src/opponents.ts`), en de keuze voor de competitie telt mee.
Een club die we nog niet speelden maar die een wedstrijd heeft die komt, heeft alleen die wedstrijden in de kaart, geen zijkolom met uitslagen, en alleen de bronvermelding in de zijkolom.
De gespeelde wedstrijden staan tien per pagina, met `Pagination` en `?pagina=` (`meetingsPerPage` in `src/opponents.ts`); de keuze Eredivisie gaat voor `pagina` in het adres.
De komende wedstrijden en de rij "Laatste wedstrijden" staan alleen op de eerste pagina, en een pagina na de laatste is "niet gevonden".
Op een telefoon staat onder de kop de balk "Op deze pagina:" met een link naar elke kaart die er is (`clubShortcutsOf` in `src/opponents.ts`, `app/@shortcuts/tegenstanders/[club]`).
Direct onder de kop staat de rij "Laatste wedstrijden" (een `MarkRow`) met de laatste vijf uitslagen als W, G en V, de oudste links en de nieuwste achteraan.
De rij gebruikt dezelfde wedstrijden als de lijst, dus de keuze Eredivisie verandert hem mee, en bij minder dan vijf gespeelde wedstrijden is er geen rij.
De zijkolom (een `Page.Section`, zo breed als de hoofdkolom) volgt op een telefoon op de hoofdkolom, behalve de samenvatting, die ervoor staat.
Ze heeft acht delen:

- De kaart "Onze uitslagen tegen …" op het zachte vlak met de samenvatting (een `RecordTable` met de rijen Thuis, Uit en, na een wedstrijd op neutraal terrein, Neutraal, en eronder Totaal, met het gewicht van het kerngetal, en de kolommen gespeeld, winst, gelijk, verlies, punten (alleen bij de keuze Eredivisie) en doelsaldo, elk met zijn pictogram; winst, gelijk en verlies hebben de kleuren van de uitslag, en de woorden staan met de pictogrammen in de legenda onder de tabel), de grootste zege en de grootste nederlaag (die twee zijn een korte wedstrijdregel met de dag), de afbeeldingsknop en de zin "Alle 12 gespeelde wedstrijden sinds 2010/11".
  Bij minder dan vier gespeelde wedstrijden in de gekozen competitie (`figuresMinimum` in `src/opponents.ts`) heeft de kaart in plaats daarvan één zin met de uitslagen en de doelpunten.
  Daaronder staat de regel waarop de kaart rust, en de kaart heeft geen afbeeldingsknop.
- De kaart "Resultaten sinds 2010" op het witte vlak, direct onder de eerste (`ClubTimelineCard` in `src/OpponentViews.tsx`, met het onderdeel `FormTimeline`): hoe het ons verging tegen de club, seizoen na seizoen.
  Het jaar in de kop is het eerste seizoen waarvan we wedstrijden hebben, voor alle clubs samen (nu 2010/11), en schuift mee als er eerdere seizoenen bijkomen (#414).
  De lijn heeft dezelfde tooltip als die van het verloop van het seizoen: het gemiddelde op het dichtstbijzijnde punt.
  Het is dezelfde grafiek als "Vorm" vanaf 1995/96 (staafjes van 3 hoog voor winst, 1 voor gelijk en een streepje voor verlies, en een lijn door het gemiddelde), maar de horizontale as volgt de tijd: elk seizoen heeft twee plekken, de eerste en de tweede gespeelde wedstrijd van de Eredivisie tegen de club op datum (`timelineOf` in `src/opponents.ts`), tot en met het seizoen van nu (een seizoen begint op 1 juli).
  Een seizoen zonder wedstrijd tegen de club in de Eredivisie, een wedstrijd die nog moet komen en een derde wedstrijd in een seizoen zijn een lege plek of vallen weg; de beker en de play-offs staan er niet in.
  Onder de as staat een label onder het eerste jaar en daarna elke vijf jaar (10, 15, 20, 25) met de titel "Seizoen".
  Elke gespeelde wedstrijd heeft een punt op de lijn: het gemiddelde aantal punten over die wedstrijd en de wedstrijden ervoor, hoogstens acht, vier seizoenen (`timelineWindow`, `runningAverage` uit het designsysteem).
  De eerste punten van een reeks middelen dus over minder dan acht wedstrijden, en bij een gat stopt de lijn en begint een nieuwe.
  De grafiek is verborgen voor een schermlezer.
  Onder de grafiek staat één alinea met de sleutel (W, G, V uit `tableColumns`), met erachter "Winst telt hier 3 punten, ook tot en met 1994/95." als de grafiek zo'n seizoen telt, en daaronder "Alleen de Eredivisie".
  De kaart volgt de schakelaar niet en heeft geen afbeeldingsknop.
  Hij is er alleen als we minstens 4 wedstrijden in de Eredivisie tegen de club speelden (`hasTimeline` en `timelineMinimum`), zonder zin die zegt waarom.
  Bij minder dan acht (`ringMinimum`) heeft hij alleen de staafjes, zonder de lijn (de prop `line` van `FormTimeline`).
- De kaart "Uitslagen geteld" op het zachte vlak, onder "Resultaten sinds": dezelfde kaart als op Wedstrijden (`ScoreCountsView` in `src/MatchViews.tsx`, met `countScores` uit `src/matches.ts`).
  Bovenaan staat een balk in delen (`SplitBar`) met het aantal gewonnen, gelijke en verloren wedstrijden, met een legenda.
  Daaronder staan drie tabellen naast elkaar, Winst, Gelijk en Verlies, met de vaakste uitslag bovenaan.
  De plek van een uitkomst zonder uitslag blijft leeg.
  Is er te weinig plaats, zoals op 320 pixels of met grote tekst, dan staan er minder naast elkaar.
  Boven de tabellen staat de zin met het aantal wedstrijden ("81 wedstrijden. Onze doelpunten eerst, de vaakste uitslag bovenaan.").
  Een lange kaart wordt ingekort en linkt naar _De pagina's met alle uitslagen_.
  De balk en de legenda zijn verborgen voor een schermlezer, die de zin "12 gewonnen, 4 gelijk en 3 verloren." hoort.
  Met minder dan vier wedstrijden staat die zin in plaats van de balk.
  `ClubScoreCountsCard` in `src/OpponentViews.tsx` geeft hem dezelfde wedstrijden als de samenvatting (`meetingsOf`), dus de aantallen kloppen met de rij Totaal, voor beide keuzes van de schakelaar; een bekerwedstrijd die door strafschoppen werd beslist, telt als winst of als verlies.
  Anders dan op Wedstrijden heeft de kaart een tweede balk onder de tussenkop "Doelpunten", met de doelpunten die we maakten (groen) en de tegendoelpunten (rood) van dezelfde wedstrijden.
  Een schermlezer hoort "Doelpunten: 45 voor, 31 tegen.".
  Onder de tabellen van de uitslagen staat, bij twee of meer competities, een tabel met de competities van de getelde wedstrijden en hun aantal (`competitionCounts`), met de meeste wedstrijden bovenaan en bij gelijk aantal in de volgorde van de site; de schakelaar bepaalt de rijen.
  Een club met minder dan vier gespeelde wedstrijden in de gekozen competitie krijgt de kaart niet.
- De kaart "De plek van … en de onze" op het zachte vlak, onder "Uitslagen geteld" (`ClubPlacesCard` in `src/OpponentViews.tsx`): een tabel met per seizoen waarin we allebei in dezelfde competitie eindigden onze eindplek en die van de club, de nieuwste eerst.
  Een seizoen met wedstrijden van ons linkt naar zijn stand op Wedstrijden.
  Onze plek komt uit `getFinalPlaces`, die van de club uit `listStandingsPlaces`, gekoppeld via de namen van de club (`clubKeysOf` en `clubPlacesOf` in `src/opponents.ts`), dus ook onder een oude naam.
  Het lopende seizoen telt niet mee en de kaart volgt de schakelaar niet; zonder gemeenschappelijk seizoen is er geen kaart.
  Eindigden we steeds allebei in de Eredivisie, dan eindigt de kaart met "Alleen de Eredivisie".
  Anders heeft een plek in een andere competitie een voetnoot met de naam ervan.
  De kaart eindigt dan met "De plekken zijn die in de Eredivisie, tenzij de voetnoot iets anders zegt."
  Daarvoor staat er "Alleen de competitie, ook bij een andere keuze."
- De kaart "Toeschouwers tegen …" op het zachte vlak, met de afbeeldingsknop, na "De plek van … en de onze" en vóór Doelpuntenmakers (`ClubAttendanceCard` in `src/OpponentViews.tsx`, het anker `#toeschouwers`): een staaf (`BarChart`) per thuiswedstrijd tegen de club, van het eerste seizoen naar het laatste, met onder de as het jaar van het eerste seizoen en daarna van elk vijfde (`clubAttendanceOf` in `src/opponents.ts`).
  Passen niet alle jaren, zoals op een smalle grafiek of met grote tekst, dan valt om de andere weg, en zo nodig meer.
  Het eerste jaar blijft altijd.
  De schaal opzij is die van Rondom.
  Eronder staat één alinea met twee zinnen, "Gemiddeld … toeschouwers per thuiswedstrijd." en "Het meest: …, in het seizoen ….", met de aantallen vet.
  Missen we een aantal, dan zegt de laatste regel van hoeveel thuiswedstrijden; zonder gat staat er niets.
  De tabel met het aantal per wedstrijd staat in een uitklapper, zoals op Rondom; de grafiek is verborgen voor een schermlezer, die de zinnen en de tabel krijgt.
  De telling is die van Rondom (`attendanceOf` in `src/matches.ts`, nu ook voor `PublicClubMatch`): alleen gespeelde thuiswedstrijden, een onbekend aantal is een lege plek, nul toeschouwers een stompje, en het gemiddelde en het hoogste tellen alleen aantallen boven nul.
  De kaart volgt de schakelaar; zonder een bekend aantal bij een thuiswedstrijd is er geen kaart en geen zin, en dan ook geen link in de balk.
  Zijn er minder dan vier aantallen boven nul, dan heeft de kaart geen grafiek, zinnen over het gemiddelde en het hoogste, uitklapper en afbeeldingsknop, maar een zin per thuiswedstrijd met een bekend aantal, met de datum en het aantal of "zonder publiek".
  `listClubMatches` geeft daarvoor `attendance` mee.
- De kaart "Doelpuntenmakers tegen …" op het zachte vlak, met de afbeeldingsknop, onder "Uitslagen geteld" en boven het stadion (`ClubTopScorersCard` in `src/OpponentViews.tsx`).
  Hij toont de top 5 van de spelers van sc Heerenveen die tegen de club scoorden, met de regel "De top 5 van 12 spelers die scoorden" (of "3 spelers hebben gescoord" als niemand wegvalt), de tabel `TopScorersTable` (spelers met evenveel doelpunten delen een rij) en, bij onvolledige gegevens, "Van X van de Y wedstrijden kennen we de doelpuntenmakers niet."
  Het is dezelfde telling en dezelfde weergave als de kaart op Spelers: `TopScorers` in `src/MatchViews.tsx` krijgt de teksten die verschillen (het bijschrift met `scope`, in plaats van `season`, de zin zonder doelpuntenmakers met `empty`, en met `topOnly` alleen de top 5, ook zonder link naar Spelers) en de hulpfuncties in `src/matches.ts` nemen elk type wedstrijd dat een `ScoredMatch` past, dus ook die van een club.
  De kaart is er alleen als we minstens 5 gespeelde wedstrijden met een uitslag tegen de club hebben, in alle competities samen (`hasClubScorers` en `clubScorersMinimum` in `src/opponents.ts`), ongeacht de schakelaar.
  Bij minder dan 5 is hij er niet, zonder zin die zegt waarom.
  De lijst zelf telt de wedstrijden van de schakelaar, dus bij Eredivisie kan hij korter zijn of leeg, en dan staat er "We hebben geen doelpuntenmakers van deze wedstrijden." in plaats van de tabel.
  Laat de top 5 spelers weg, dan is de laatste regel van de kaart de link "Alle 12 spelers die tegen RKC Waalwijk scoorden" (`ListLink`, #727), met de keuze van competitie en niet op de afbeelding om te delen.
  Het aantal is dat van "De top 5 van 12 spelers die scoorden".
- De kaart "Nieuws over …" op het zachte vlak, na de kaarten met cijfers en vóór het stadion (`ClubNewsCard` in `src/OpponentViews.tsx`, het anker `#nieuws`): de nieuwste vijf koppen die de club noemen (`clubNewsLimit`), nieuwste eerst, elk als `NewsItem` met de kop als link, de bron en de tijd, en "voor abonnees" bij een betaalmuur.
  Er is geen inleiding, geen foto en geen afbeeldingsknop.
  De kaart eindigt met "Meer nieuws over …", een link naar het zoeken in het nieuws op de naam van de club.
  De koppen komen uit `listClubNews` in `@fansite/db` (`getClubNews` in `src/opponents.ts`, vijf minuten onthouden): de koppen die `listRecentItems` ook zou geven (bronnen die aanstaan, geen podcast, niet verborgen, relevant, niet van na nu), met een rij in `item_clubs` onder een van de namen van de club (`clubNamesOf`: de naam nu, de andere schrijfwijzen, de eigen lijst met namen en de naam in elke wedstrijd), zodat een kop met de oude naam ook telt.
  Een kop die twee clubs noemt, staat bij allebei.
  Zonder kop is er geen kaart en geen zin, ook niet bij een club met alleen wedstrijden die nog komen: dan staat de kaart bovenaan de zijkolom.
  `item_clubs` heeft rijen voor koppen die de importer opsloeg sinds #794, en voor oudere koppen na `pnpm run import:item-clubs`; tot dan toont een club alleen de nieuwere koppen.
- De kaart "Stadion" of "Stadions" op het sterke vlak, met de namen van het stadion van de club in de volgorde waarin we ze zagen (`stadiumsOf` in `src/opponents.ts`, `StadiumsCard` in `src/OpponentViews.tsx`).
  De namen komen uit onze uitwedstrijden in de Eredivisie, want daar is het stadion dat van de club; een bekerwedstrijd of play-off kan op een neutraal veld zijn en telt niet mee.
  Een gestaakte wedstrijd telt voor zijn begin, dus ook daar is het stadion dat van de club.
  Spellingen die alleen verschillen in hoofdletters, spaties of een koppelteken zijn één naam; een twijfelgeval, zoals "Galgenwaard" naast "Stadion Galgenwaard", blijft twee regels.
  Een naam die terugkomt na een andere, staat opnieuw.
  Bij één naam staat alleen de naam; bij meer heeft de eerste "t/m" en het laatste seizoen met die naam ("t/m 2018/19"), een naam in het midden zijn seizoen ("2019/20") of "2019/20 t/m 2021/22" als hij langer duurde, en de laatste "vanaf" en het eerste seizoen met die naam (`stadiumPeriods` in `src/match-format.ts`).
  Het zijn seizoenen van onze wedstrijden, want we bezoeken een club één keer per seizoen en de wedstrijden zeggen niets over de dag dat de naam veranderde.
  Onder de lijst staat geen zin: de bronvermelding onderaan de pagina zegt waar de namen vandaan komen.
  De kop heeft het anker `#stadion` bij beide titels.
  Een club zonder uitwedstrijd in de Eredivisie, of zonder stadion in die wedstrijden, heeft de kaart niet.
  Heeft de club thuisvelden (zie _De stadions van een club_ onder _Het beheer_), dan toont de kaart die: elk veld met de namen die het stadion had terwijl de club er speelde (`listClubStadiumLines` in `@fansite/db/stadiums`).
  De periodes volgen uit de starts (`ownStadiumPeriods` in `src/match-format.ts`), de toelichting van het veld staat onder de naam van haar regel (de prop `note` van `ShortStaff`), en `stadiumViewsOf` in `src/opponents.ts` kiest tussen de velden en de wedstrijden.
  Een club met thuisvelden heeft de kaart ook als de wedstrijden geen stadion noemen, en ook met de keuze Eredivisie als we hem alleen in de beker troffen.
  De pagina van een club leest de velden met de wedstrijden in `getClubPage`, dus een opslag staat er binnen vijf minuten.
- De bronvermelding, die ook voor deze kaart geldt.

Een slug die geen club heeft, een andere waarde van `?competitie=` en een waarde die twee keer staat, geven "niet gevonden".

De pagina's tellen de wedstrijden van alle seizoenen, dus ze hebben geen seizoenskiezer.
Ze volgen de schakelaar van de competitie (`CompetitionLinks` in `src/CompetitionSwitch.tsx`, zie _De keuze van de competitie_), die er alleen staat als er iets te kiezen is.
Een club die we alleen in de beker of de play-offs troffen, staat bij Eredivisie niet in de lijst, en zijn pagina zegt dat we in de Eredivisie nog niet tegen hem speelden.
De keuze zit in elke link van de lijst.

De code staat in `src/opponents.ts` (de optelling van de wedstrijden en de gecachete lezingen, op de queries van `packages/db`), `src/OpponentViews.tsx` (de kaarten) en `app/tegenstanders` (de twee pagina's).
De cache heeft twee sleutels voor de lijst en per club een sleutel, pas nadat de slug is gecontroleerd tegen de bekende clubs.
De bronvermelding onderaan noemt de pagina's van Wikipedia van alle seizoenen in de cijfers (`listAllWikipediaPages`).
De lijst staat in `src/pages.ts`, dus in de sitemap; elke clubpagina staat ook in de sitemap, nadat de database heeft bevestigd dat de club bestaat (`isClubSlug`).
`pnpm test:a11y` gebruikt de verzonnen wedstrijden van de seed: `testdorp-fc` is een club uit de competitie (we speelden er alleen thuis tegen, dus zonder kaart Stadion, en met de kaarten Resultaten sinds en De plek van … en de onze), `voorbeeld-united` een club met twee namen van zijn stadion en `fc-maquette` een club uit de beker.

### De pagina met alle doelpuntenmakers tegen een club

`/tegenstanders/<club>/doelpuntenmakers` (#727, `app/tegenstanders/[club]/doelpuntenmakers`, de opbouw in `app/tegenstanders/[club]/club-scorers-page.tsx`) toont elke speler van sc Heerenveen die tegen de club scoorde.
Ze is een lijstpagina (`ListPage`, zie _Lijstpagina's_) en de kaart "Doelpuntenmakers tegen …" op de pagina van de club linkt ernaartoe.

- De kop is "Doelpuntenmakers tegen RKC Waalwijk", met eronder "20 spelers scoorden tegen RKC Waalwijk, in alle competities." (bij één speler: "1 speler scoorde tegen …").
  De link terug gaat naar `#doelpuntenmakers` op de pagina van de club, met de keuze van competitie.
- De pagina telt zoals de kaart: `meetingsOf` en `topScorersOf` van de keuze, dus de top van de pagina is de top van de kaart.
  Elke speler heeft een rij (`onePlayerPlace` in `src/MatchViews.tsx`), een gedeelde plaats staat er één keer, en een rij klapt niet open.
  Onder de tabel staat, bij onvolledige gegevens, "Van X van de Y wedstrijden kennen we de doelpuntenmakers niet."
  Zonder doelpuntenmaker in de keuze blijven de link terug en de keuze staan, en zegt de kaart "We hebben geen doelpuntenmakers van deze wedstrijden."
- Een club zonder de kaart (`hasClubScorers`), een slug die geen club heeft en een onbekende of dubbele `?competitie=` geven "niet gevonden".
- De pagina staat in de sitemap voor elke club met minstens `clubScorersMinimum` gespeelde wedstrijden (`src/app/sitemap.ts`).
  De balk onder het menu markeert Tegenstanders (een eigen route in `app/@subnav/tegenstanders/[club]/doelpuntenmakers`).
- `pnpm test:a11y` ziet haar bij `testdorp-fc`: `e2e/older-meetings.ts` geeft de oudere wedstrijden tegen die club scorers, zodat negen spelers scoorden en de top 5 er een weglaat.

### De pagina's met alle uitslagen

Heeft een van de drie tabellen van Uitslagen geteld meer dan 12 rijen (`isLongScoreList` in `src/matches.ts`), dan is de kaart over alle seizoenen, of die van een club, ingekort (#2615).
De kaart van één seizoen is altijd heel.

- Elke tabel toont haar 5 vaakste uitslagen (`topWithTies` in `src/top-with-ties.ts`).
  Uitslagen die even vaak voorkomen als de vijfde, blijven staan als het er samen hoogstens drie zijn.
  Zijn het er meer, dan zegt een laatste regel dat, zoals "en 8 andere uitslagen, elk 1×" (`others` van `DataTable`), of "29 uitslagen, elk 1×" als er niets boven staat.
- De kaart eindigt met een link, zoals "Alle 53 uitslagen" of "Alle 29 uitslagen tegen Ajax".
  Het getal telt elke uitslag één keer, ook een gelijke stand die door strafschoppen in twee tabellen staat.
  De afbeelding van de deelknop toont de regel en niet de link.
- `/wedstrijden/resultaten/alle/uitslagen` en `/tegenstanders/<club>/uitslagen` zijn lijstpagina's (`ListPage`) met dezelfde balk en tabellen, zonder afkappen (`ScoreCountsBody` in `src/MatchViews.tsx`).
  Ze hebben geen schakelaar: de keuze van competitie komt mee in de link, en de zin boven de tabellen noemt haar ("81 wedstrijden, in de Eredivisie. Onze doelpunten eerst, de vaakste uitslag bovenaan.").
- De pagina van een club bestaat alleen als haar kaart over alle wedstrijden wordt ingekort (`hasScoreList`).
  Bij een andere of onbekende club, en bij een onbekende `?competitie=`, is het "niet gevonden".
  De sitemap vraagt hetzelfde aan `hasScoreList`.

## De keuze van de competitie

In de werkbalk van Resultaten, Doelpunten, Rondom, Historie, `/spelers/doelpunten`, `/spelers/speeltijd`, `/tegenstanders` en de pagina van een club en van een speler staat een schakelaar (`SwitchLinks`, via `CompetitionSwitch` en `CompetitionLinks` in `src/CompetitionSwitch.tsx`) met vijf links: Alles, Eredivisie, Play-offs, Beker en Europa.
Alles is de standaard en heeft geen parameter; de andere zijn `?competitie=eredivisie`, `?competitie=play-offs`, `?competitie=beker` en `?competitie=europa`.
Alles telt elke gespeelde wedstrijd.
Play-offs telt de vier soorten play-offs voor Europees voetbal (#1282) en de nacompetitie van 1993 (#1804): wedstrijden tegen Nederlandse clubs, dus niet bij Eredivisie en niet bij Europa.
Beker telt de KNVB Beker en de Johan Cruijff Schaal; het filter Competitie in Zoeken en de kaart Per competitie houden die twee apart.
Europa telt elke Europese beker, zonder de play-offs: de vijf waarden `europeValues` van het filter Competitie in Zoeken (`competitionGroups` in `src/match-search.ts`, de lijsten staan in `src/competition.ts`).
Dat filter heeft een keuze per Europese beker, en een adres met de oude waarde `europa` geeft ze alle vijf.
De schakelaar staat in de normale maat, 44 pixels hoog, zodat de vijf waarden op een telefoon van 390 pixels op één regel passen.
De keuze zit in het adres en niet in een cookie, dus de schakelaar werkt zonder JavaScript en een keuze is te delen.
Een andere waarde, een lege waarde en een waarde die twee keer staat, geven "niet gevonden" (`parseCompetition` in `src/competition.ts`), ook in de balk "Op deze pagina:", die er dan niet is.
Een waarde zonder gespeelde wedstrijd in het bereik van de pagina staat niet in de schakelaar (`competitionOptionsOf` in `src/matches.ts`, `optionsOf` in `src/competition.ts`), en blijft er één waarde over, dan is er geen schakelaar: de keuzes tellen dan hetzelfde.
Een pagina van een seizoen telt met Alles als de gekozen waarde in dat seizoen geen wedstrijd heeft (`choiceFor`), zodat de seizoenskiezer de keuze kan vasthouden zonder lege kaarten.
In de seizoenen 1991/92 en 1992/93 speelden we in de Eerste divisie: de waarde Eredivisie telt dan die wedstrijden en heet daar "Eerste divisie".
Een pagina met wedstrijden van beide heet de waarde "Competitie" (`leagueLabel`).
Een tekst die bij die keuze wedstrijden telt, noemt de competitie naar die wedstrijden: "de Eredivisie", "de Eerste divisie" of, met beide, "de competitie" (`leagueWords` in `src/competition.ts`).
Een kaart die alleen de Eredivisie telt, zegt "de Eredivisie".
Een kaart die de keuze van haar pagina niet volgt, zegt in de regel over de gegevens wat ze telt, met de woorden "ook bij een andere keuze" (`whateverChosen` in `src/DataLine.tsx`, #2705).
Dat zijn op Historie Onze plek per seizoen en Eredivisie sinds 1990/91, op Records Mijlpalen, op Speeltijd Cijfers van de fans, op de pagina van een club De plek van … en de onze bij een plek buiten de Eredivisie, en op de pagina van een speler met een keuze de kaarten buiten Per seizoen en Basis of bank.
Op een pagina zonder keuze zegt een kaart die niet alle wedstrijden telt wat ze wel telt: op Beker en Europa, en bij de stand en de opvallende uitslagen op Wedstrijden.
De bijschriften van de kaarten noemen wat meetelt: "de Eredivisie en de play-offs", of met beide "de Eredivisie, de KNVB Beker en de play-offs" (`competitionNames`).
Een eerder seizoen werkt hetzelfde; is zijn beker niet geïmporteerd, dan telt Alles alleen de wedstrijden die er zijn.

De kaarten die de keuze volgen, zijn Reeksen, Thuis en uit, Hoe de wedstrijden verlopen, Speelmoment, Toeschouwers, Uitslagen geteld, Doelpuntenmakers, Meerdere doelpunten, Strafschopnemers, Per linie, Doelpunten per land (op `/spelers/doelpunten/alle`), Matchwinnaars, De nul gehouden, Doelpunten per kwartier, Doelpunten in een wedstrijd, Records van spelers en de kaarten van Records van de spelers.
De kaart Vorm telt alleen de competitie van het seizoen, omdat ze op de speelrondes rust.
Dat is de Eredivisie, of de Eerste divisie in een seizoen met wedstrijden daarvan (`leagueOf` in `src/matches.ts`).
Ze staat op Verloop, dat geen schakelaar heeft, en noemt de competitie in haar laatste regel, zoals "Alleen de Eerste divisie".
De grafiek heeft 34 plekken, en een plek voor elke competitiewedstrijd als het er meer zijn.
Op de pagina van een club volgt de kaart Resultaten sinds de schakelaar ook niet: hij telt de Eredivisie, omdat de grafiek twee wedstrijden per seizoen kan tonen en een bekerwedstrijd of play-offwedstrijd geen vaste plek in een seizoen heeft.
Een bekerwedstrijd en een play-offwedstrijd tellen met de score na de verlenging.
Een strafschoppenserie telt niet mee in de doelpunten, maar wel in de uitkomst: een wedstrijd die gelijk eindigt en op strafschoppen wordt beslist, is een winst of een verlies.
Doelpunten in de verlenging blijven buiten de tabellen van Doelpunten per kwartier, met de zin die dat zegt; de twee zinnen eronder tellen ze wel.
Die kaart en de twee zinnen tellen een wedstrijd alleen als we van elk doelpunt de minuut kennen, of als hij in 0–0 eindigde (`goalsPerQuarter` in `src/matches.ts`).
De hulpfuncties in `src/matches.ts` krijgen de keuze als laatste argument (`CompetitionChoice`); wie het weglaat, krijgt wat de kaart tot nu toe deed.

De keuze blijft bij elke link: de schakelaar zelf en de seizoenskiezer, die de keuze als verborgen veld (`fields`) naar de route `kies` stuurt.
`pickedSeasonResponse` stuurt de keuze mee naar het adres van het seizoen (`keepCompetition`) en laat een waarde weg die de pagina niet kent, zodat de kiezer niemand naar "niet gevonden" stuurt.
De balk "Op deze pagina:" heeft alleen verwijzingen naar een plek op dezelfde pagina, dus hij houdt het seizoen en de keuze vanzelf vast.
De balk onder het hoofdmenu houdt het seizoen en de keuze vast (zie _Het hoofdmenu en de balk van Nieuws_).
De items Wedstrijden en Spelers van het menu zelf nemen het seizoen van de pagina mee, maar niet de keuze: die kan het menu niet lezen zonder `useSearchParams`.

De telling zelf gebeurt na het lezen: `getMatchData` bewaart de wedstrijden van een seizoen vijf minuten (of een uur voor een afgelopen seizoen), en de keuze filtert die lijst.
Er is dus geen sleutel per keuze in de cache nodig, en de ene keuze kan de andere niet overschrijven.

## De nieuwspagina

`/nieuws` heet "Nieuws" en toont alle koppen die we hebben opgehaald, nieuwste eerst, 50 per pagina, elk als `NewsItem`, zonder indeling per dag: elke regel heeft zijn eigen dag en tijd (`formatNewsTime`).
De hoofdkolom heeft alleen nieuws: geen wedstrijden en geen discussies.
Het zijn dezelfde koppen als op de homepage, ook met "voor abonnees" bij een kop achter een betaalmuur, maar zonder grens in leeftijd.
Een intro of foto staat er niet, net als op de homepage.
De query is `listArchivePage` in `packages/db/src/queries.ts`, met `countArchiveItems` voor het aantal en `listArchiveSources` voor het filter; beide nemen een lijst slugs als `sources`.
Ze delen met `listRecentItems` de voorwaarden (`newsFilter`): relevant, niet verborgen, van een bron die aanstaat, geen podcast en niet na nu.
De zijbalk heeft twee kaarten, in deze volgorde, ook op een telefoon:

- het filter per bron;
- "Van de redactie": het nieuwste artikel als één nieuwsregel (`NewsItem`, `EditorsCard` in `src/NewsCards.tsx`): de titel als link naar `/redactie/<naam>`, de dag, en "Van de redactie" als bron, zonder pictogram voor een andere site en zonder inleiding.
  Is er geen artikel, dan staat er geen kaart.
  Het artikel is een extra: lukt het lezen ervan niet, dan staat de kaart er niet en schrijft de site de reden in het logboek.

Het filter staat in een warme kaart (`surface="warm"`) in de zijbalk: een formulier met een GET naar `/nieuws`, met een groep selectievakjes (`CheckboxGroup`, een `fieldset` met de `legend` "Bronnen").
Er is een vakje per bron met minstens één kop in het archief, met de `slug` als waarde.
Leeuwarder Courant en Omrop Fryslân staan direct in de kaart, in die volgorde; de andere staan op alfabet in de uitklapper "Meer bronnen" (#2546).
Die staat open als bij het laden een bron erin gekozen is.
Met JavaScript past een vinkje de keuze meteen toe, zonder de pagina opnieuw te laden (`FilterForm`): de focus blijft op het vinkje, de lijst begint op pagina 1 en een schermlezer hoort dat de lijst is bijgewerkt.
Zonder JavaScript staat de knop "Toon" er.
Zonder vinkje en met alle vinkjes toont de pagina alle koppen, op het adres zonder `bron`: `/nieuws`.
Met één of meer vinkjes (maar niet alle) staan er alleen koppen van die bronnen, op `/nieuws?bron=leeuwarder-courant&bron=nos`, in de volgorde van de lijst.
Met precies één vinkje staat de naam van de bron niet bij elke kop (`showSource` van `NewsItem`), want de kop van de pagina noemt hem al; een schermlezer hoort hem nog wel.
De functies die het adres lezen en maken staan in `src/archive-query.ts`.
Op een smal scherm staat de zijbalk onder de lijst en de paginering, want de zijbalk komt na de hoofdkolom in de bron en het designsysteem laat de volgorde van de bron en van het scherm gelijk.
Zonder bronnen is er geen filter, en zonder filter en artikel geen zijbalk.
De pagina heeft een hoofdkolom van 46 rem, 2 rem ruimte en een kolom van 16 rem voor het filter (`columns="narrow-side"` op `Page.Main`), samen de 64 rem van de pagina.
Van 52 tot 66 rem zijn de twee kolommen even breed.
Zonder zijbalk heeft de hoofdkolom de gewone breedte van 38 rem.
De slug komt uit de kolom `slug` van `sources`, die de seed voor elke bron met koppen vastlegt (`packages/db/src/seed.ts`), dus een andere naam verandert het adres niet.
Een bron zonder slug staat niet in het filter, maar haar koppen staan wel bij alle bronnen.
Onder de lijst staat de paginering (`Pagination`), als er meer dan één pagina is: `/nieuws?pagina=2`, en met bronnen `/nieuws?bron=leeuwarder-courant&bron=nos&pagina=2`.
Een nieuwe kop schuift de inhoud van de pagina's op; de bronnen en het filter blijven vast, en een nieuwe keuze begint op pagina 1.
Een bron die niet in het filter staat, een bron die twee keer in het adres staat en een `pagina` die geen positief geheel getal is of na de laatste komt, geven de pagina "niet gevonden" met status 404.
De titel en de kop noemen de bronnen en de pagina, zoals "Nieuws van NOS en Omrop Fryslân, pagina 3", en elke pagina is zijn eigen canonieke adres.
De server bewaart elke combinatie van bronnen en pagina vijf minuten, maar alleen na de controle van het adres (`src/archive.ts`).
Lukt het lezen niet, dan toont de pagina de foutpagina, zoals `/nieuws/podcasts`.
De pagina is het item Nieuws in het hoofdmenu, met de balk van Nieuws eronder (zie _Het hoofdmenu en de balk van Nieuws_).

`pnpm test:a11y` zet verzonnen koppen op de testbronnen, genoeg voor een tweede pagina (`e2e/headlines.ts`).

## De podcasts

`/nieuws/podcasts` toont de afleveringen van de podcasts die aanstaan, nieuwste eerst, 25 per pagina, elk als `NewsItem`: de titel als link naar de pagina van de aflevering bij de maker (bij de Sportcast de pagina van de video op YouTube), de naam van de podcast en de tijd.
Achter de naam staan de feiten die de feed geeft, als `details` van de `NewsItem`: het seizoen en het nummer, zoals "seizoen 9, aflevering 16" of "aflevering 120", en de duur, zoals "37 min" of "1 uur 12 min" (`episodeDetails` in `src/news.ts`).
Lezen we de aflevering met de YouTube Data API, zoals bij de Sportcast, dan staat daar eerst "YouTube".
Dat vragen de voorwaarden van YouTube bij elke aflevering, ook in de zoekresultaten en op de homepage.
Een aflevering van deze week heeft de korte dag en de tijd, zoals "wo 14:05"; een oudere heeft de datum, met het jaar als dat niet dit jaar is, want de lijst gaat jaren terug.
Het filter staat in een warme kaart (`surface="warm"`) bovenaan de zijbalk: een formulier met een GET naar `/nieuws/podcasts`, met een groep selectievakjes (`CheckboxGroup`, een `fieldset` met de `legend` "Podcasts").
Er is een vakje per podcast met afleveringen, op alfabet, met de `slug` als waarde, dus een andere naam verandert het adres niet (de kolom `slug` van `sources`).
Met JavaScript past een vinkje de keuze meteen toe, zoals op `/nieuws` (`FilterForm`); zonder JavaScript staat de knop "Toon" er.
Zonder vinkje en met alle vinkjes toont de pagina alle afleveringen, op het adres zonder `podcast`: `/nieuws/podcasts`.
Met één of meer vinkjes (maar niet alle) staan er alleen afleveringen van die podcasts, op `/nieuws/podcasts?podcast=omroep-abe&podcast=radio-camataru`, in de volgorde van de lijst.
De queries nemen de slugs als `podcasts` (`listPodcastEpisodes` en `countPodcastEpisodes` in `packages/db/src/queries.ts`).
De functies die het adres lezen en maken staan in `src/podcasts-query.ts`; ze delen hun werk met `/nieuws` in `src/filter-query.ts`.
Met precies één vinkje staat de naam van de podcast niet bij elke aflevering (`showSource` van `NewsItem`), want de kop van de pagina noemt hem al; een schermlezer hoort hem nog wel.
De titel en de kop noemen de gekozen podcasts, zoals "Podcasts van Omroep Abe en Radio Camataru".
Bij precies één vinkje staat onder de kaart met de vakjes een tweede kaart op het zachte vlak (`surface="soft"`), met de kop "Over Omroep Abe", de beschrijving van de podcast uit het register (`sources.description`, de tekst van de maker uit zijn feed, dezelfde als op Onze bronnen), en daarna "Luister ook op" met een lijst met een tekstlink per adres dat de podcast heeft.
Heeft de podcast geen adressen, dan staat de beschrijving er alleen.
Bij geen vinkje en bij meer dan één vinkje staat er geen kaart "Over".
Op een smal scherm staat de zijbalk onder de lijst, zoals bij de andere pagina's.
Zonder afleveringen is er geen filter en geen zijbalk.
Onder de lijst staat de paginering (`Pagination`), als er meer dan één pagina is: `/nieuws/podcasts?pagina=2`, en met podcasts `/nieuws/podcasts?podcast=omroep-abe&podcast=radio-camataru&pagina=2`.
Een podcast die niet in het filter staat, een podcast die twee keer in het adres staat en een `pagina` die geen positief geheel getal is of na de laatste komt, geven de pagina "niet gevonden" met status 404.
Een parameter die de pagina niet kent, telt niet mee.
De server bewaart elke combinatie van podcasts en pagina vijf minuten, maar alleen na de controle van het adres, zodat een bezoeker de cache niet kan vullen met adressen van zichzelf (`src/podcasts.ts`).
Lukt het lezen niet, dan toont de pagina de foutpagina, zoals `/bronnen`.
De pagina laadt niets van een podcastplatform: alleen de links gaan erheen.

`pnpm test:a11y` zet verzonnen afleveringen op de testpodcasts van de seed, genoeg voor een tweede pagina (`e2e/episodes.ts`).

## Zoeken

`/nieuws/zoeken` zoekt in wat we zelf bewaren: de titels van de berichten en de podcastafleveringen die de site toont (`relevance` is `relevant`, niet verborgen, van een bron die aanstaat) en de titel en de inleiding van de gepubliceerde artikelen van de redactie.
Forumonderwerpen zitten er niet in, want we bewaren er maar de nieuwste.
De zoekopdracht is `searchPublic` in `packages/db/src/queries.ts`: `LIKE`, dus zonder index, en geen FULLTEXT.
Alle woorden moeten voorkomen, in elke volgorde, en een deel van een woord telt mee.
Hoofdletters en accenten tellen niet: dat doet de collatie van de tabellen (`utf8mb4_unicode_ci`), en de test `packages/db/src/search.test.ts` controleert het.
De tekens `%`, `_` en `\` zoeken zichzelf: `hasWords` zet er een escape-teken voor, en `escape '|'` maakt van `\` een gewoon teken.
De pagina zoekt met de woorden als parameters van de vraag, nooit als stuk van de tekst van de vraag.

Een vraag heeft hoogstens 60 tekens en bestaat uit hoogstens 5 woorden van minstens 2 tekens (`parseSearch` in `src/search.ts`).
Is ze leeg, te lang of heeft ze te veel of te korte woorden, dan staat er bij het veld een korte uitleg en doet de pagina niets in de database.
Zo beschermen de grenzen de gedeelde hosting.
Een zoekopdracht kost op een database met 10.000 berichten ongeveer 7 tot 14 milliseconden.

Het formulier staat in dezelfde kaart als de resultaten (`SearchCard`), blauw zolang er nog niet gezocht is en daarna wit.
Het is een gewoon `GET`-formulier naar `/nieuws/zoeken?q=…`, dus de pagina werkt zonder JavaScript en het adres is te delen.
De resultaten staan met de nieuwste bovenaan, tien eerst, en de knop "Laad 5 meer" laadt de pagina opnieuw met `?aantal=15`, in stappen van vijf en tot 100.
Daarna staat er een zin dat dit de nieuwste zijn.
De site bewaart een zoekvraag zelf nergens: er staat geen cookie, geen lijst van gezochte woorden en geen adres van de bezoeker bij.
De logbestanden van de hosting hebben wel het hele adres van een pagina, dus ook `?q=`, zoals van elke pagina.
Een fout in het logboek noemt de reden en niet de vraag.
De pagina is `noindex`, ook met een vraag, en staat niet in de sitemap.

De lijst met spelers staat in de zijbalk, na de resultaten in de bron, dus op een smal scherm onder de resultaten en zonder vraag direct onder het formulier.
Ze komt uit `players` van het lopende seizoen (`listSquad`), gegroepeerd per positie, en elke naam (`PlayerName`, met de voor- en achternaam van de persoon van de speler en de achternaam halfvet) is een link naar `/nieuws/zoeken?q=<achternaam>`.
Zijn er geen spelers, dan laat de pagina de lijst weg.
Onder de lijst staat de bronvermelding van de selectie (`SourcesDisclosure`), met de pagina uit `wikipedia_pages` met `kind` `squad` (`findSquadPage`).
`listSquad` is de ene plek die bepaalt wie in de lijst staat, en geeft alleen de spelers die in de selectie staan (`in_squad`): een speler die vertrok, blijft in `players` voor zijn doelpunten.
De server bewaart de lijst vijf minuten, een zoekopdracht niet.

`pnpm test:a11y` toetst `/nieuws/zoeken` zonder vraag, met een vraag, met meer dan tien resultaten, zonder resultaten en met een vraag die niet mag.
De lijst met spelers staat er alleen op als de database de verzonnen selectie van `pnpm db:seed` heeft (`madeUpSquad`).

### Zoeken naar een speler

`/spelers/zoeken` zoekt een speler op zijn naam (#1130), los van het zoeken in het nieuws; het submenu van Spelers heeft er het item "Zoeken" naartoe, en het hoofdmenu wijst Spelers aan.
`parseSearch` en het formulier (`SearchForm`) zijn die van het nieuws, met de grenzen van daar.
De zoekopdracht is `searchPlayers` in `packages/db/src/person-slugs.ts`: elk woord moet een deel zijn van het adres van een persoon of van een oud adres, met de letterregels van het adres, dus "Džeko" en "Dzeko" vinden dezelfde speler.
De pagina toont alle gevonden spelers op achternaam (#2647), en elk resultaat is een `PlayerList` met `order="given-first"`: de naam als link en daaronder de linie en de seizoenen ("2019/20 – 2023/24").
De pagina leest op elk verzoek, toont de foutpagina in de HTML zonder database en logt de reden en niet de vraag.
De pagina is `noindex` en staat niet in de sitemap.
`pnpm test:a11y` toetst hem zonder vraag, met een vraag, zonder resultaat en met een vraag die niet mag.

### Zoeken in wedstrijden

`/wedstrijden/zoeken` zoekt in de gespeelde wedstrijden van 1990/91 tot nu (#1150); het submenu van Wedstrijden heeft er het item "Zoeken" naartoe.
Het is één `GET`-formulier, dus elke keuze staat in het adres en de pagina werkt zonder JavaScript.
De parameters zijn:

| Parameter         | Waarden                                                                                                                                                             | Betekenis                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `tegen`           | de adresnaam van een club, zoals `ajax`                                                                                                                             | de tegenstander                                                                                                       |
| `scheidsrechter`  | de naam van een scheidsrechter uit `referees`, zoals `Danny Makkelie`                                                                                               | onder die scheidsrechter                                                                                              |
| `van`, `tot`      | een seizoen, zoals `2019/20`                                                                                                                                        | het eerste en het laatste seizoen                                                                                     |
| `waar`            | `thuis`, `uit`                                                                                                                                                      | thuis of uit; allebei (of geen) telt allebei                                                                          |
| `competitie`      | `eredivisie`, `eerste-divisie`, `play-offs`, `knvb-beker`, `champions-league`, `europacup-ii`, `uefa-cup`, `europa-league`, `intertoto-cup`, `johan-cruijff-schaal` | de competitie; `europa` geeft alle vijf de Europese bekers, `play-offs` de play-offs erom en de nacompetitie van 1993 |
| `uitslag`         | `gewonnen`, `gelijk`, `verloren`                                                                                                                                    | de afloop; een strafschoppenreeks telt als winst of verlies                                                           |
| `dag`             | `maandag` tot en met `zondag`                                                                                                                                       | de dag van de week                                                                                                    |
| `doelpuntenmaker` | tekst, de grenzen van `/spelers/zoeken`                                                                                                                             | een speler die een doelpunt maakte                                                                                    |
| `wij`, `zij`      | een getal van 0 tot en met 99                                                                                                                                       | de exacte uitslag, onze doelpunten en die van hen                                                                     |
| `clubs`           | de adresnaam van een club, zoals `ajax`, meer keer                                                                                                                  | meer clubs tegelijk (#1151)                                                                                           |
| `doelpunten`      | een getal van 1 tot en met 99                                                                                                                                       | ten minste zoveel doelpunten van beide clubs                                                                          |
| `strafschoppen`   | `gewonnen`, `verloren`, `nee`, `ja`, meer keer                                                                                                                      | een strafschoppenreeks gewonnen, verloren of geen; `ja` is gewonnen en verloren samen                                 |
| `maand`, `op`     | `maand` een getal van 1 tot en met 12, `op` een dag van die maand                                                                                                   | de maand, of de dag en de maand, in elk jaar                                                                          |
| `volgorde`        | `nieuwste` (standaard), `oudste`, `doelsaldo`                                                                                                                       | de volgorde van de lijst                                                                                              |
| `pagina`          | een getal vanaf 1                                                                                                                                                   | de pagina van 25 wedstrijden                                                                                          |

Een waarde die niet bestaat wordt genegeerd en geeft geen foutpagina; een seizoen `van` na `tot` wisselt de twee om; een doelpuntenmaker buiten de grenzen krijgt een melding bij het veld en vraagt de database niets.
Waarden binnen een groep tellen als "of", groepen onderling als "en".
`clubs`, `doelpunten`, `maand`, `op` en `doelsaldo` hebben geen veld in het formulier; ze komen van de kaarten onder "Begin met een vraag".
Ze werken als de andere keuzes: ze tellen mee in de aantallen, staan als chip boven de resultaten (met een × die ze weghaalt) en in de zin.
Het formulier bewaart ze in verborgen velden, zodat een bezoeker die ze via een kaart krijgt ze bij een nieuwe zoekopdracht niet kwijtraakt.
Een `op` zonder `maand` geldt niet, en een dag die de maand niet heeft (31 april) laat alleen de maand staan; 29 februari bestaat, en telt dus niet mee op 28 februari.
Zonder keuze in het adres toont de pagina de filters, onder de kop "Begin met een vraag" negen kaarten en de kaart "Op deze dag"; met minstens één keuze de filters en de resultaten.
De volgorde alleen is geen keuze.
`match-search-start.ts` kent de negen vragen (een vaste lijst) en telt bij elk verzoek uit dezelfde lijst wedstrijden het getal en de regel van elke kaart; een kaart zonder wedstrijd valt weg.
"Op deze dag" zijn de wedstrijden van de datum van vandaag in eerdere jaren, de nieuwste eerst, met de datum in Nederland (`Europe/Amsterdam`, niet die van de server); op een datum zonder wedstrijden valt de kaart weg.
De inleiding zegt in hele zinnen hoe vaak we die dag speelden, thuis en uit, en hoe vaak we wonnen, gelijkspeelden en verloren (`onThisDayOf`).
Elke uitslag heeft de kleur van de uitkomst voor ons.
Besliste een strafschoppenserie, dan staat de stand daarvan onder de uitslag, zoals "(5–4 n.s.)".
De kaarten zijn `QuestionCard` en de kaart `OnThisDay` van het designsysteem.
Een regel van `OnThisDay` is het jaar en de wedstrijd als `ShortMatch`, een link als de wedstrijd een pagina heeft (`withRecords`, #2644).
De volgorde `doelsaldo` zet de grootste winst bovenaan in één lijst zonder seizoenskoppen.
Het doelsaldo gaat voor, dan de doelpunten, dan de nieuwste.
Bij winst en gelijkspel staat de wedstrijd met meer doelpunten hoger, bij een nederlaag lager (`compareResults` in `src/match-result.ts`).
Een nederlaag na strafschoppen staat na de gelijke standen die niet verloren zijn.
Elke rij toont de naam die de club op de dag van de wedstrijd had, als de club een lijst van namen heeft (`withSeasonNames`, #1968), zoals de andere lijsten met wedstrijden.
Het filter op club en de chips houden de naam van nu.
`match-search.ts` doet het werk op de lijst van alle gespeelde wedstrijden (`listSearchableMatches` in `@fansite/db/match-search`, vijf minuten vastgehouden door `match-search-data.ts`): het leest het adres, filtert, telt de aantallen achter elke waarde, schrijft de zin en de chips en groepeert de resultaten per seizoen.
Alleen de doelpuntenmaker vraagt de database per zoekopdracht (`listScorerMatchIds`).
`MatchSearchViews.tsx` tekent het formulier en de resultaten; elke wedstrijd is `MatchLine`, zoals op de seizoenspagina's.
De pagina leest op elk verzoek, toont de foutpagina in de HTML zonder database en logt de reden en niet de vraag.
De pagina is `noindex` en staat niet in de sitemap.
`pnpm test:a11y` toetst hem zonder keuzes, met keuzes (ook de extra parameters), zonder resultaat en met een doelpuntenmaker die niet mag.

## De bronnen

`/bronnen` toont de bronnen die aanstaan, per soort, elk alleen als naam met een link naar de website.
Een beschrijving staat er niet bij: bezoekers kennen de bronnen.
In een kaart staan eerst de Friese bronnen, dan de landelijke en dan de rest, elk in de volgorde van de naam (`regionRank` in `src/register.ts`, met de domeinen als lijst in dat bestand).
De test in `e2e/sources.spec.ts` meet dat een bron op 320 pixels hoogstens drie regels hoog is en dat er geen beschrijving staat.
De koppen van de soorten staan in `src/register.ts`.
De server bewaart de lijst een uur (`src/sources.ts`), dus een wijziging in het register staat binnen een uur op de pagina.
De pagina's delen één verbinding met de database (`src/database.ts`).

## Help mee

Onder elke openbare pagina van Wedstrijden, Spelers en Tegenstanders staat de regel "Weet je meer? Help mee" (`HelpInvitation.tsx`), en onder geen andere.
De foutpagina en "niet gevonden" zetten hem uit met `data-hf-no-invitation`.
De link geeft het pad van de pagina mee in `?pagina=`.
`help-routes.ts` zegt welke adressen een pagina zijn, en `help-page.ts` leest de naam van een speler, wedstrijd of club.
Alles wat geen pagina is, telt niet mee.
Een nieuwe openbare pagina met een eigen soort adres krijgt daar een regel: `help-routes.test.ts` faalt tot hij er is.
Het formulier mailt de redactie en bewaart het bericht voor haar, met een eigen grens van tien berichten per uur.

### Lezerspost

Een bericht van Help mee of Contact gaat als mail naar de redactie en komt in de tabel `reader_messages` (`src/reader-messages.ts`, #2579).
De twee gaan tegelijk, en de bezoeker ziet de foutmelding alleen als ze allebei mislukken.
Het log meldt een mislukte opslag met een foutcode, nooit met wat de bezoeker invulde.
Een link in het contactformulier mag zonder `https://`: de site zet die er zelf voor, voordat ze hem bewaart en mailt (`contact-message.ts`).
Op de site staat ons e-mailadres voor bezoekers alleen in die foutmelding, ook als er te veel berichten binnenkomen (`SendFailure.tsx`); de andere pagina's wijzen naar het contactformulier, en `mail-links.test.ts` let daarop.
De link daar opent een mail die al is ingevuld: het onderwerp van de mail van het formulier, en het bericht met de link of de pagina, zonder naam en e-mailadres (`mailto.ts`).
Is de link dan langer dan 2000 tekens, dan staat alleen het onderwerp erin.
`/beheer/lezerspost` is voor de eigenaar en de redacteuren: de open berichten bovenaan, elk op een eigen kaart.
Op een kaart staan het formulier en de tijd, de gegevens als lijst, het bericht en een notitie, met de knoppen "Opslaan", "Afhandelen" en "Verwijderen".
"Kopieer de open berichten" geeft een tekst voor een sessie met een agent, zonder naam en e-mailadres.
Wat een bezoeker typte, staat daarin achter "> ".

## De database bij het starten

Als de server start, zet hij de database klaar, en pas daarna beantwoordt hij verzoeken (`src/instrumentation.ts`).
Hij draait de migraties die de database nog niet had, uit `packages/db/drizzle`, en met `SITE_ENV=acceptance` of `production` zet hij de echte bronnen uit de seed in het register en de hoofdtrainers in de tabel `staff`.
Met `acceptance` haalt hij ook de testbronnen weg die er nog stonden, met hun feeds en berichten.
Met `local` zet hij niets in het register en niets in `staff`.
`assemble` zet de migraties in de map, op dezelfde plek ten opzichte van `apps/site` als in de repository.
Een slot in de database (`GET_LOCK`) laat twee processen die tegelijk starten, om de beurt migreren.
Lukt het niet, bijvoorbeeld omdat de database niet bereikbaar is, dan staat de reden in het logboek en blijft de server draaien.
`docs/acceptatieomgeving.md` zegt wat je in het logboek ziet.

## Mail versturen

`sendMail` verstuurt een mail via de mailserver van de hosting, met TLS.
Elke mail staat in het kader van de huisstijl, met HTML en platte tekst die hetzelfde zegt (zie `frameMail` in de [README van `@fansite/shared`](../../packages/shared/README.md)).
De code staat in `@fansite/shared` (`packages/shared/src/mail.ts`), zodat de importer er ook mee mailt; `src/mail.ts` geeft hem door.
De pagina's die het nodig hebben (het contactformulier en het inloggen voor het beheer) roepen het aan:

```ts
import { MailError, sendMail } from './mail'

await sendMail({ replyTo: 'bezoeker@example.org', subject: 'Vraag', text: 'Hallo', to: 'fansite@example.org' })
```

`from` mag je weglaten; dan is het `MAIL_FROM`.
De functie weigert een nieuwe regel in de adressen en het onderwerp, en elk adres moet precies één adres zijn.
Gaat het mis, dan geeft ze een `MailError` met alleen een code, zonder het wachtwoord, het adres of de tekst.
Zet die fout in het logboek en toon de bezoeker een eigen melding.
De instellingen staan in `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` en `MAIL_FROM` (zie `.env.example`).
Op acceptatie en productie zijn ze verplicht.
Zonder ze, alleen lokaal, schrijft `sendMail` de mail in het logboek van `pnpm dev`, met de tekst dat er niets is verstuurd.
`docs/acceptatieomgeving.md` zegt hoe de eigenaar de instellingen zet en met `send-test-mail.mjs` een proefmail verstuurt.

## Het beheer

Wie het beheer in mag, logt in met een link die de site per e-mail stuurt, zonder wachtwoord (zie `src/beheer` en `src/app/beheer`).
Er is geen aanmeldpagina.
Op een telefoon heeft het voorbeeld van de wedstrijdgegevens vanaf vijf kaarten de balk "Op deze pagina:", onder de balk met de schermen (#2489).
Het voorbeeld loopt mee met het formulier, en de balk ook (`RecordWindowShortcuts`).
De balk tekent niets voor wie de pagina niet mag zien.

Het beheer kent drie rollen (#1156):

- De eigenaar (`owner`) mag alles, ook de accounts beheren op `/beheer/accounts`.
- Een redacteur (`editor`) mag alles behalve de accounts beheren.
- Een auteur (`author`) schrijft, publiceert en trekt alleen zijn eigen artikelen in, schrijft en publiceert de Fankwis, en ziet zijn eigen account.

De eigenaar voegt redacteuren en auteurs toe in het beheer.
Een eigenaar maak je alleen met een opdracht:

```sh
pnpm admin:create <e-mailadres> <rol> [voornaam]
pnpm admin:revoke <e-mailadres>
```

De rol is `owner`, `editor` of `author`.
Een nieuw account heeft een voornaam nodig.
Heeft het adres al een account, dan zet `admin:create` de rol, en de voornaam als je die noemt; zo maak je je eigen account eigenaar.
`admin:revoke` zet het account uit en beëindigt zijn sessies meteen.
Beide lezen `DATABASE_URL` uit de `.env` in de root.
Op de host is er geen pnpm: daar draait `apps/site/admin.mjs`, dat `assemble` maakt (zie `docs/acceptatieomgeving.md`, stap 12).

Lokaal log je zo in:

1. Maak een account, zoals hierboven.
2. Ga naar <http://localhost:3000/beheer/inloggen> en vul het adres in.
3. Zonder instellingen voor de mail schrijft `sendMail` de mail, met de link, in de uitvoer van de site.
   Draait de site met `pnpm --filter site dev`, dan staat de link in die terminal.
   Draait hij met `pnpm review`, dan staat de uitvoer niet in een terminal maar in `review.log` in de reviewmap, en toont dit de link:

   ```sh
   tail -n 20 ../sc-heerenveen-fansite-review/review.log
   ```

   Open de link, en kies Inloggen.

Het cookie van het beheer is `Secure`, behalve in de ontwikkelserver (`pnpm --filter site dev` en `pnpm review`).
Daar werkt het beheer lokaal in elke browser, ook in Safari, dat een `Secure`-cookie niet bewaart op `http://localhost`.
Een gebouwde site (`pnpm build`, acceptatie en productie) zet het cookie altijd met `Secure`.

Het hoofdmenu toont het item Beheer voor wie ingelogd is.
Met dat item schuift het menu opzij als het niet past, in plaats van door te lopen (`reveal` van `Navigation`).
De balk met subpagina's staat dan in de code na alle links van het menu, en niet direct na de link van zijn onderdeel.
Voor wie niet is ingelogd, verandert er niets.
De publieke pagina's zijn voor elke bezoeker hetzelfde en het cookie van het beheer gaat er nooit heen, dus de server weet daar niet wie ingelogd is.
Daarom bewaart de browser van wie het beheer opent een teken in `localStorage`, onder de sleutel `fansite-beheer`, zoals de themakeuze onder `fansite-theme`:

- `src/app/beheer/layout.tsx` controleert bij elke aanvraag onder `/beheer` de sessie op de server en geeft het antwoord aan `AdminMarker` (`src/AdminMarker.tsx`).
  Dat zet het teken bij een geldige sessie en haalt het weg bij een ongeldige.
  De inlogpagina haalt het zelf ook weg, voor een sessie die verloopt terwijl de redacteur in het beheer bladert: de layout wordt dan niet opnieuw gevraagd.
- De HTML van de server heeft het item voor iedereen, verborgen.
  `public/theme.js` leest het teken vóór de eerste weergave en zet dan `data-hf-reveal` op het element `html`, waarmee de CSS het item toont.
  Zo verschuift er na het laden niets.
  `SiteNavigation` leest het teken met `useSyncExternalStore` (`src/admin-marker.ts`) en houdt het kenmerk bij na inloggen en uitloggen, ook in een ander tabblad.
  Zonder JavaScript is het item niet te zien, niet met het toetsenbord te bereiken en niet voor een schermlezer.
- Het teken bevat geen geheim en geen gegevens, en gaat nergens heen.
  Wie het zelf maakt, ziet een koppeling naar `/beheer` en komt bij de inlogpagina uit.
- De rooktest controleert dat het HTML van een publieke pagina, naast de footer en dat verborgen item, niet naar het beheer verwijst.

De kop toont de knop voor je account op dezelfde manier, voor fans met een account.
De server stuurt op elke pagina de link Inloggen, voor iedereen gelijk.
`src/app/fans/layout.tsx` geeft de sessie onder `/fans` aan `SupporterMarker`, dat de schermnaam bewaart in `localStorage` onder de sleutel `fansite-fans` of de sleutel weghaalt (`src/supporter-marker.ts`).
`SupporterButton` leest het teken met `useSyncExternalStore` en toont de initialen en de link naar Mijn account.
Het teken geeft geen toegang, en `src/public-pages.test.ts` bewaakt dat geen publieke pagina de sessie of het cookie van een fan noemt.

Het formulier van de wedstrijdgegevens bewaart zijn invoer ook in `localStorage`, onder de sleutel `fansite-wedstrijdgegevens-<id van de wedstrijd>` (`src/beheer/record-draft.ts`), zodat een opslag die mislukt niets kost.
Bij het verlaten van een veld staan de waarden van het formulier en het moment van bewaren erin, en niets meer.
De sleutel gaat weg na een geslaagde opslag (`RecordDraftNotice`, op de pagina met `?gedaan=`, één keer per opslag dankzij `fansite-wedstrijdgegevens-<id>-opgeslagen`), bij uitloggen (`AdminMarker` met `loggedOut`, op de inlogpagina na `?uitgelogd=1`) en na dertig dagen.
Een sessie die verloopt haalt hem niet weg: daar is hij voor.

- `requireRole` in `src/beheer/require-role.ts` is de ene controle van het beheer.
  Elke pagina, route en serveractie onder `/beheer` roept hem als eerste aan, behalve de pagina's en acties om in te loggen.
  `src/beheer/routes.test.ts` zoekt ze zelf op in de mappen (en elk bestand met `'use server'`, waar ook), en laat zien dat een aanroep zonder sessie naar de inlogpagina gaat.
  Een nieuwe pagina of actie die `requireRole` niet aanroept, laat die test falen.
  Staat een nieuwe pagina bedoeld open, dan noem je haar in `open` in die test.
- `/beheer` is de startpagina, een dashboard (#3062): wie is ingelogd (de dag, de voornaam of het adres zonder voornaam, en de rol) en daaronder de kaarten.
  De eigenaar en de redacteuren zien Te doen, Gisteren en Gegevens, en de eigenaar ook de kaart Site; een auteur ziet alleen Jouw artikelen, en voor hem telt de pagina verder niets.
  Elke kaart heeft een eigen bestand in `src/app/beheer`.
  - **Te doen** is één lijst (`TaskList`, `readTasks` in `src/beheer/dashboard/todo.ts`), met per regel een label, een link en het moment.
    Eerst **Storing**, alleen voor de eigenaar: elke import die nu mislukt (`readFailingImports`), dan elke mislukte deploy, en daarna wat er mis is met de server of zijn cijfers (`siteFaults`), met een link naar Site › Stand.
    Dan **Wacht op jou:** berichten van bezoekers, stukjes van Fan ’e tribune, afwijkingen van Wikipedia, verschillen uit het archief van de Fansite, vastgehouden wijzigingen, spelerscijfers en spelersgegevens die verschillen, en wedstrijden met gegevens die niet kloppen, en voor de eigenaar een versie die wacht op regels voor Updates.
    Dan **Wedstrijd:** de stap van de kaart Aan de beurt van de lijst (`readStartStep` in `src/beheer/up-next.ts`), met de aftrap.
    Zonder werk zegt de kaart "Niets te doen. Alles is bij."
    Een volgend scherm voegt een regel toe in `readTasks`.
  - **Site** (`SiteCard`, alleen voor de eigenaar, #3064) staat naast Te doen en op een telefoon eronder.
    Ze heeft een regel met de tag "Storing" voor de import, de back-up, de server, de deploys, de controles en de snelheid als er iets mis is, en één zin voor de rest.
    `siteFaults` in `src/beheer/site-status-page.ts` bepaalt voor deze kaart, Te doen en Site › Stand wat mis is:
    een mislukte import, geen dump van vandaag vanaf 7 uur, geheugen of opslag boven 80%, een mislukte deploy of controle, mislukte vaste controles van Lighthouse en cijfers ouder dan een uur.
    Bij oude cijfers zijn geheugen, opslag en back-up onbekend.
    Wat niet te meten is, heet niet "goed".
  - **Gisteren** telt de vorige dag in Nederlandse tijd zoals het dagrapport (`countFigures` en `yesterdayOf` in `packages/db`).
  - **Gegevens** toont drie balken uit de functies van Voetbal › Gegevens (`src/beheer/dashboard/data.ts`): selecties, opstellingen en toeschouwers.
    De aantallen ontbrekende opstellingen en toeschouwers tellen tegen de gespeelde wedstrijden sinds 1990/91.
  - **Jouw artikelen** zijn hoogstens vijf eigen artikelen, het laatst aangepaste boven.
  - De links onder aan de kaarten van Beheer zijn kaartlinks (`CardLink`), geen balk (`Card.Strip`); `src/beheer/card-strips.test.ts` bewaakt dat (#3083).
- Het menu is de kaart van het beheer: `src/beheer/screens.ts` zegt welke rol welk scherm ziet; `src/beheer/routes.test.ts` controleert dat elke pagina en actie de rol vraagt die erbij hoort.
  Onder het hoofdmenu staat op elke pagina onder `/beheer` (behalve de inlogpagina's) het menu van het beheer: `NavigationBar` van het designsysteem, met een `label`, getekend door `AdminBar` in het slot `@shortcuts` (`app/@shortcuts/beheer`).
  De eerste regel heeft de groepen Voetbal, Redactie, Fans, Site (alleen voor de eigenaar) en Account, en rechts Uitloggen.
  De startpagina open je met "Beheer" in het hoofdmenu; daar is niets in de balk de huidige plek.
  De tweede, lichtere regel (`tone="light"`) heeft de pagina's van de groep waarin je bent; op de startpagina en bij een groep met één pagina is hij er niet, en een auteur heeft één regel met zijn pagina's.
  `menuFor` in `src/beheer/screens.ts` maakt beide regels uit `screenGroups`.
  De link naar Mijn account heet "Mijn account (Eva)", met de voornaam van het account.
  Uitzondering: bij een redacteur heeft de groep Account één pagina, en heet de link "Account".
  De knop Uitloggen is het laatste item van de eerste regel (de prop `end`): een knop in een formulier met de serveractie `logOut`, dus een POST die ook zonder JavaScript werkt.
  Past een regel niet, dan schuift hij opzij, met dezelfde vervaging als de balken van de openbare site.
  Het huidige onderdeel staat dan in beeld, ook na een klik op een link binnen de site.
  Op 320 pixels en smaller (20em) loopt de regel door op een nieuwe regel.
- `/beheer/berichten` is alleen voor de eigenaar en de redacteuren: de 50 nieuwste verhalen van alle bronnen die op de site staan of die er niet op staan, met bronnen, kop als link, tijd en wie een verhaal verborg (zie _Berichten verbergen_).
- `/beheer/berichten/mail/<nummer>` is alleen voor de eigenaar en de redacteuren: de regels van één mail over twijfelgevallen (zie _De pagina van een mail over twijfelgevallen_).
- `/beheer/artikelen` is voor elke rol: de artikelen van de redactie schrijven, bekijken, publiceren en intrekken (zie _Artikelen schrijven_).
  Een auteur ziet alleen de artikelen die hij maakte (`created_by`), en publiceert en trekt alleen die in (#1159); de serveracties weigeren een artikel van een ander.
- `/beheer/fantest` is voor elke rol: de maandelijkse quiz van de redactie (zie _De Fankwis van de redactie_).
- `/beheer/wedstrijden` is alleen voor de eigenaar en de redacteuren: een wedstrijd van het lopende seizoen invullen of verbeteren (zie _Wedstrijden invullen_).
- `/beheer/spelers` is alleen voor de eigenaar en de redacteuren: een speler toevoegen aan de selectie van een seizoen, of er een aanpassen (zie _De spelers van een seizoen_).
- `/beheer/spelers/staf` is alleen voor de eigenaar en de redacteuren: de staf van een seizoen aanvullen en verbeteren (zie _De staf van een seizoen_).
- `/beheer/personen/<nummer>` is alleen voor de eigenaar en de redacteuren: wat voor een persoon in elk seizoen geldt, zoals de naam en de geboortedatum (zie _De spelers van een seizoen_).
- `/beheer/stadions` is alleen voor de eigenaar en de redacteuren: de stadions beheren, hun namen, plaats en adres, en de thuisvelden van een club (zie _De stadions_ en _De stadions van een club_).
- `/beheer/clubs` is alleen voor de eigenaar en de redacteuren: bijhouden welke namen een club droeg en sinds wanneer, met een toelichting, en het land en de kleur van een club (zie _De namen van een club_).
- `/beheer/scheidsrechters` is alleen voor de eigenaar en de redacteuren: de naam en het land van een scheidsrechter verbeteren en twee dezelfde samenvoegen (zie _De scheidsrechters_).
- `/beheer/wedstrijden/kwaliteit` is alleen voor de eigenaar en de redacteuren: wat er van elk seizoen ontbreekt, in een tabel met een kolom per deel van een wedstrijd (zie _De kwaliteit van de gegevens_).
- `/beheer/spelers/kwaliteit/personen` is alleen voor de eigenaar en de redacteuren: wat we van personen missen, per letter, met ernaast de andere lijsten en hun aantallen (zie _De kwaliteit van de gegevens_).
- `/beheer/stadions/kwaliteit` is alleen voor de eigenaar en de redacteuren: wat de stadions en de clubs nog missen, met de wedstrijden zonder stadion in de tabel bij Wedstrijden (zie _De kwaliteit van de gegevens_).
- `/beheer/clubs/kwaliteit` is alleen voor de eigenaar en de redacteuren: de clubs zonder land, met een keuze per club (zie _De kwaliteit van de gegevens_).
- `/beheer/accounts` is alleen voor de eigenaar: de accounts met voornaam, adres, rol en aan of uit (zie _De accounts beheren_).
- `/beheer/mijn-account` is voor elke rol: de eigen voornaam, het adres en de rol, en voor de eigenaar en een redacteur de keuzes voor de mail over afwijkingen van Wikipedia en de mail over twijfelgevallen.
- Een korte lijst (clubs, stadions, fans) heeft rechts de kaart "Andere lijsten" (`src/app/beheer/ListsCard.tsx`), op een telefoon erboven; een tweede formulier krijgt een eigen pagina (zie _Elke pagina van het beheer volgt dezelfde indeling_ in `docs/beslissingen/site/`).
- Het beheer is compact: kleinere letters en kortere afstanden dan de publieke pagina's.
  Elke pagina onder `/beheer` zet de klasse `compact` uit `src/beheer/density.ts` op zijn `Page.Main`, en `src/beheer/density.test.ts` zoekt de pagina's zelf op en faalt voor een pagina die haar vergeet (zie _Dichtheid_ in Storybook).
- De proxy (`src/proxy.ts`) geeft elk antwoord onder `/beheer` de headers `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store` en `Referrer-Policy: same-origin`, op elke omgeving.
  De proxy is geen toegangscontrole.
- De proxy telt geen bezoeken: hij zet alleen headers.
  Het tellen loopt via `/stats` (zie _Bezoekers tellen met GoatCounter_).
- Een inloglink, een sessie en een teller van pogingen staan in de database (`admin_login_links`, `admin_sessions`, `admin_login_attempts`).
  Van een link en een sessie bewaart de tabel alleen de SHA-256 van de token.
  De teller bewaart de SHA-256 van het adres en de tijd, en geen IP-adres.

### De accounts beheren

`/beheer/accounts` (`src/app/beheer/accounts`) is alleen voor de eigenaar: een redacteur en een auteur krijgen "niet gevonden", ook voor elke actie (#1156).
De lijst toont elk account met voornaam, adres, rol en aan of uit, de eigenaar bovenaan.
De link van een account is zijn voornaam, of zijn adres zolang het geen voornaam heeft.

- **Nieuw account:** voornaam, adres en rol (redacteur of auteur).
  Er gaat geen mail uit: de persoon vraagt een inloglink op `/beheer/inloggen`.
- **Wijzigen:** voornaam, adres, rol, en aan of uit.
  Een nieuw adres en uitzetten beëindigen meteen alle sessies en inloglinks van dat account.
  Een adres dat al bij een ander account hoort, krijgt een fout bij het veld.
- **De eigenaar:** zijn account staat in de lijst, maar het formulier heeft geen rol en geen status.
  Een verzoek dat ze toch stuurt, krijgt een fout zonder veld en verandert niets.
  Alleen `admin create` maakt of verandert een eigenaar.
- **Verwijderen** kan niet: het logboek verwijst naar het account.

Elke wijziging schrijft in dezelfde transactie een regel in `audit_log`: `account.create`, `account.edit`, `account.disable` of `account.enable`, met het nummer van het account.
`detail` zegt wat er veranderde (voornaam gewijzigd, adres gewijzigd, de rol van en naar, of de keuze voor de mail), nooit een e-mailadres.
De voornaam staat alleen in het beheer: in de lijst, bij wie iets deed (`accountName` in `src/beheer/account-name.ts`) en in de balk.
Op de publieke site staat hij nergens.

### Berichten verbergen

`/beheer/berichten` (`src/app/beheer/berichten`) is voor de eigenaar en de redacteuren: een auteur krijgt "niet gevonden".
Boven de lijst staat een schakelaar met twee keuzes: "Op de site" en "Niet op de site" (`SwitchLinks`, zoals `CompetitionSwitch`).
Het zijn gewone links, dus hij werkt zonder JavaScript, en de huidige keuze heeft `aria-current="page"`.
Met JavaScript wisselt een gewone klik de pagina zonder haar opnieuw te laden (zie _Schakelaars die in de pagina wisselen_).
"Op de site" is de standaard en heeft niets in het adres, "Niet op de site" is `?toon=niet-op-de-site`, en een andere waarde valt terug op de standaard.
De lijst toont een regel per verhaal (`src/beheer/stories.ts`, #2145).
Een verhaal is wat de site één keer toont: de berichten van de kranten van één uitgever met dezelfde `thread_key` (zie _De versies van een verhaal_ in de [README van het databasepakket](../../packages/db/README.md)).
Een verhaal staat op de site als een van zijn berichten dat doet: niet verborgen, door de import `relevant` gevonden of door de redactie op de site gezet (zie _Een bericht op de site zetten_), en al gepubliceerd.
De regel toont dan de kop, de link en de tijd van het bericht dat de site toont (`isShownHeadline` in `@fansite/db/queries`), en anders die van het nieuwste bericht op de site.
Zo staat een verhaal van een bron die uitstaat hier "op de site", terwijl de bezoeker het niet ziet.
Staat het verhaal niet op de site, dan toont de regel het nieuwste bericht.
Telt een verhaal meer dan één bericht, dan staat er hoeveel berichten van hoeveel bronnen het zijn, met elke kop één keer achter "Alle versies" (`Disclosure`), zonder knoppen.
De lijst toont per groep de verhalen van de nieuwste eerst, 50 op een pagina, met `Pagination` en `?pagina=<nummer>` in het adres (`listStories` en `countStories`).
Groep, zoekopdracht en het vakje blijven bij het bladeren staan, een pagina ver voorbij de laatste toont de laatste, en de tekst erboven zegt hoeveel verhalen het er zijn en welke pagina je ziet.
Onder de schakelaar staat een zoekveld: een formulier met `method="get"` dat `?q=` vult en op een deel van de kop of van de link van elk bericht van een verhaal zoekt, zonder letters- of hoofdlettergevoeligheid en zonder dat `%` of `_` een patroon zijn.
Onder "Niet op de site" staat daarin ook het vakje "Alleen door de redactie verborgen" (`?redactie=1`), dat alleen de verhalen toont met een bericht dat een redacteur verborg; zonder het vakje staan er ook de twijfelgevallen en de verhalen die niet over de club gaan.
De knop "Zoeken" past de zoekopdracht en het vakje samen toe, en de knop stuurt de groep mee (`name="toon"` op de knop, want het designsysteem heeft geen verborgen veld).
Bij elk verhaal dat op de site staat of er op zijn tijd komt, staat een regel met de lijst "Reden", het veld "Toelichting" en de knop "Verberg" (`HideForm`; de regel breekt pas waar geen ruimte is); een verhaal dat de import niet op de site zet, heeft geen formulier, want verbergen doet daar niets.
Bij een verhaal dat niet op de site staat en een verborgen bericht heeft, staat wie het verborg ("Verborgen op … door …"), de reden en de knop "Toon weer".
Alle formulieren zijn gewone posts van een serveractie (`actions.ts`), dus ze werken zonder JavaScript.
Elke actie geldt voor alle berichten van het verhaal, en welke dat zijn leest de server uit de database (`findStoryItems`).
Een bericht dat al verborgen was, houdt zijn eigen reden.
"Verberg" onthoudt het verhaal ook in `hidden_stories`, zodat de import nieuwe versies verbergt, en "Toon weer" vergeet het (#2147).
"Toon weer" schrijft die rij eerst en haalt haar dan weg, ook als er geen was: zo wacht het op een import die met het verhaal bezig is (#2160).
Geeft de import het bericht een andere sleutel terwijl een van de twee wacht, dan begint die opnieuw (`changeStory`).
Bij zo'n verhaal staat er "Nieuwe versies van dit verhaal verbergt de import ook.".
Een verhaal dat eerder verborgen was, en een bericht zonder sleutel, hebben die regel niet.

- De reden is een keuze uit de lijst van `hideReasons` in `src/beheer/hide-reasons.ts`, of "Anders" met een tekst van hoogstens 300 tekens.
  Het veld "Toelichting" staat verborgen tot "Anders" gekozen is, en dat vraagt JavaScript; de vaste redenen werken er ook zonder.
  Een vaste reden bewaart haar tekst in `hidden_reason`.
  Geen keuze, "Anders" zonder tekst of een tekst die te lang is laat het verhaal staan en brengt je terug op de lijst, met de fout in een `ErrorSummary` bovenaan en bij het veld (`?fout=reden-kies`, `reden-anders` of `reden-lang`, met `&bericht=<nummer>`, en `&keuze=anders` om "Anders" gekozen te laten).
- Verbergen en tonen eindigen op dezelfde groep, hetzelfde vakje en dezelfde zoekopdracht als waar je vandaan kwam (`itemsPath` in `paths.ts`), dus het verhaal staat daarna in de andere groep.
- Na het verbergen of tonen staat bovenaan wat er gebeurde: "Staat binnen vijf minuten niet meer op de site" of "weer op de site".
  Dat is waar, want de homepage, `/nieuws` en `/nieuws/podcasts` bewaren hun lijsten vijf minuten in het geheugen van de server; `src/headlines-hidden.test.ts` bewijst het tegen een echte database.
  De melding komt uit de database van dat moment, niet uit het adres: `?verborgen=<nummer>` zegt alleen iets over een verhaal waarvan elk bericht verborgen is.
  Blijft een verhaal na "Toon weer" van de site, dan zegt de melding dat.
- Verbergen en tonen schrijven voor elk bericht dat verandert één regel in het logboek `audit_log`, in dezelfde transactie, via `recordAction` (`packages/db/src/audit-log.ts`, die `src/beheer/audit-log.ts` doorgeeft).
  Daar staat het nummer van het account, de tijd, de actie, het nummer van het bericht en de reden: geen e-mailadres en niets anders van het verzoek.
- De pagina gebruikt `NewsItem`, `Form`, `Field` en de andere componenten van het designsysteem, en heeft geen eigen component.

#### Een bericht op de site zetten

Een bericht dat de import een twijfelgeval of "niet over de club" noemde, kan een redacteur op de site zetten.
Dat staat in de kolommen `approved_at` en `approved_by` van `items`, niet in `relevance`: de import beoordeelt elk bericht bij elke run opnieuw, en een goedkeuring in `relevance` zou verdwijnen.
De import raakt die twee kolommen nooit aan, en een test in `apps/importer/src/import-feeds.test.ts` houdt dat vast.
Een bericht staat op de site als het niet verborgen is en `relevant` of goedgekeurd: verbergen wint van goedkeuren (`isShown` en `isOnSite`).

- Een verhaal dat niet op de site staat, geen verborgen bericht heeft en een bericht met `doubtful` of `irrelevant` zonder goedkeuring heeft, heeft de knop "Op de site zetten" ("Op de site zetten: <kop>" voor een schermlezer), zonder reden.
  De knop keurt elk zulk bericht van het verhaal goed.
- Een verhaal met een goedgekeurd bericht zegt "door de redactie op de site gezet" met de voornaam van wie (of het adres zolang die er niet is) en wanneer, en heeft de knop "Terug naar het oordeel van het filter".
  Die maakt `approved_at` en `approved_by` van elk bericht van het verhaal leeg, en het verhaal is weer wat het filter zei.
- De acties zijn `approveStory` en `unapproveStory` in `src/beheer/stories.ts`, die per bericht `approveInTransaction` en `unapproveInTransaction` in `src/beheer/items.ts` aanroepen, in één transactie voor het hele verhaal.
  De uitkomsten zijn dezelfde als bij verbergen: `done`, `unchanged` (al zo, of door de import `relevant` gevonden) en `missing`.
  Elk bericht dat verandert, krijgt in dezelfde transactie een regel in het logboek: `item.approve` of `item.unapprove`.
- Na de actie staat bovenaan "Op de site gezet" of "Terug naar het oordeel van het filter", uit de database van dat moment (`?opgenomen=<nummer>` en `?teruggezet=<nummer>`).
- `e2e/relevance.spec.ts` zet een verzonnen twijfelgeval op de site en haalt het terug.

Lokaal zie je de pagina na `pnpm run import` (of met `pnpm --filter site test-data`) en een login, zoals hierboven.

### Fan ’e tribune op de pagina van een wedstrijd en van een speler

Vanaf de aftrap staat op de pagina van een wedstrijd de kaart "Fan ’e tribune" (`src/TribuneCard.tsx`), met de drie nieuwste goedgekeurde stukjes (#2232).
Het is een witte kaart van een spel (`game="tribune"`); in een brede kaart staan de drie stukjes naast elkaar (#2892).
Op de pagina van een gespeelde of lopende wedstrijd, met of zonder wedstrijdgegevens, staat ze bij de kaarten van de fans bovenaan de smalle kolom, en zonder stukjes en zonder andere kaart van de fans direct vóór Onderling bij een gespeelde wedstrijd en anders vóór Gegevens (#2890, #2908).
Op de voorbeschouwing staat ze onder in de smalle kolom, en bij "Uitslag onbekend" onder de tekst.
Op de pagina van een speler van ons staat dezelfde kaart onder in de zijkolom, boven de bronregel (#2233).
`/wedstrijden/<seizoen>/<wedstrijd>/tribune` en `/spelers/<naam>/tribune` tonen alle stukjes, elk op een eigen kaart, in twee even brede kolommen over de hele pagina (`CardColumns`).
Beide pagina's hebben `noindex` en staan niet in de sitemap.
Een oude naam in het adres van een speler leidt door.
De kaarten en die pagina's lezen bij elk verzoek uit de database (`listPublicStories` in `src/fans/stories.ts`), zonder bewaren.
Een goedkeuring of een blokkade geldt daardoor meteen.
Lukt het lezen niet, dan laat de pagina van de wedstrijd of de speler de kaart weg, en zegt de pagina met alle stukjes dat ze ze niet kan laten zien.

### Fan ’e tribune

`/beheer/tribune` (`src/app/beheer/tribune`) is voor de eigenaar en de redacteur: daar beoordelen ze de stukjes van fans (#2231).
De drie delen staan in het adres (`?toon=op-de-site` en `?toon=niet-geplaatst`, zonder `toon` wat wacht).

- `src/beheer/fan-stories.ts` leest en beslist: `approveStory`, `rejectStory` en `removeStory` in `actions.ts` roepen `decideStory` aan.
- De redactie kan de tekst niet wijzigen.
- Elke knop krijgt een hash van de tekst mee.
  Heeft de fan de tekst intussen gewijzigd, dan gebeurt er niets en zegt de rij dat.
- Elk besluit schrijft in dezelfde transactie `story.approve`, `story.reject` of `story.remove` in het logboek, met het nummer van het stukje en niets van de tekst of de fan.
  Uit die regels leest het scherm ook wie het wanneer besliste.
- Stukjes van een geblokkeerd account staan niet in de wachtrij en tellen niet mee in Te doen.

### De Fankwis van de redactie

`/beheer/fantest` (`src/app/beheer/fantest`) is voor elke rol: de redactie schrijft er de quiz van een maand (#1481).

- De quizzen staan in `quizzes` en `quiz_questions` met de bron `redactie`; `src/beheer/quizzes.ts` leest en schrijft alleen die bron.
- Een nieuwe quiz is een concept met tien lege vragen, voor een maand die niet voorbij is en nog geen quiz heeft.
- Een concept mag onaf zijn.
  Publiceren, en elke wijziging van een gepubliceerde quiz, vraagt tien vragen met vier antwoorden en een goed antwoord (`validateQuiz`).
  Publiceren kan tot middernacht, Nederlandse tijd, aan het eind van de maand.
- De knoppen "Vraag 3 omhoog" en "Vraag 3 omlaag" bewaren het formulier en wisselen twee vragen.
- Zodra `participants` boven nul staat (dat telt een supporter die meedoet, zie _De Fankwis van de maand_), is de quiz vergrendeld: alleen de slottekst en "alles goed" per vraag veranderen nog.
- Het voorbeeld toont de opgeslagen quiz met `QuizQuestion`, zonder formulier en zonder de goede antwoorden.
- Elke wijziging komt in `audit_log` als `quiz.create`, `quiz.edit` of `quiz.publish`, met de maand en wat er veranderde in `detail`.

Fans zien de quiz van de lopende maand op `/fans/fankwis`.
Na de maand staat hij bij de eerdere maanden, met de goede antwoorden (zie _De Fankwis van toen en de gesloten maanden_).

### Artikelen schrijven

`/beheer/artikelen` (`src/app/beheer/artikelen`) is voor elke rol.
Een auteur ziet alleen de artikelen die hij maakte, en publiceert en trekt die zelf in (#1159).
Voor een artikel van een ander krijgt hij "niet gevonden", en publiceren of intrekken ervan weigert de site.
De lijst toont voor de eigenaar en een redacteur alle artikelen, het laatst geschreven bovenaan, met "Nieuw artikel" als link met een plus, omdat die alleen naar een pagina gaat.
Het formulier (`ArticleForm.tsx`) is een client-component met `useActionState` die een fout met de ingevulde waarden terugstuurt.
De tekst schrijf je met `RichTextEditor` uit het designsysteem (`@fansite/design-system/rich-text-editor`), die JavaScript vraagt; alleen de pagina's met het formulier laden Tiptap.
De editor zet de tekst als Tiptap's JSON in een verborgen veld.
Dat kan niet via het adres zoals bij de berichten, want een tekst van 20.000 tekens past er niet in.
De fouten staan in een `ErrorSummary` en bij het veld, en met JavaScript krijgt het blok de focus.
"Opslaan" is de eerste knop, dus Enter bewaart; "Publiceren" slaat op wat op het scherm staat en publiceert het in dezelfde transactie.

- `src/beheer/article-form.ts` leest en controleert wat het formulier stuurt, altijd opnieuw op de server.
  De tekst gaat door `readArticleDocument` uit `@fansite/shared/article-document`, die alleen alinea's, koppen van niveau 2, lijsten, vet, cursief en links toelaat, en het adres van een link beperkt tot `https://` of `/`.
  `ArticleText` maakt van die JSON componenten; er is geen HTML en geen `dangerouslySetInnerHTML`.
  `src/beheer/articles.ts` maakt, bewaart, publiceert en trekt in, elk in één transactie met de regel in het logboek (`article.create`, `article.update`, `article.publish`, `article.unpublish`).
  Een wijziging zonder verschil en een tweede klik schrijven niets.
- Het voorbeeld (`/beheer/artikelen/<nummer>/voorbeeld`) gebruikt `Article` en `ArticleText`, net als de pagina voor bezoekers.
  Het valt onder `/beheer`, dus het krijgt `noindex` en `no-store` van de proxy.
- Een wijziging van de tekst voegt in dezelfde transactie een versie toe (`src/beheer/article-versions.ts`), en elke wijziging zet `updated_by`.
  Naast het formulier, dat in een kaart staat, staat de kaart "Eerdere versies", met daaronder bij een gepubliceerd artikel "Van de site halen" (#2423).
  Op een telefoon komen die na het formulier.
  `/beheer/artikelen/<nummer>/versies/<versienummer>` toont een versie met dezelfde onderdelen als het voorbeeld.
  Er is geen knop om terug te zetten of te verwijderen.
- De opmaak en de werkwijze voor wie schrijft, staan in [`docs/artikelen.md`](../../docs/artikelen.md).

### Wedstrijden invullen

`/beheer/wedstrijden` (`src/app/beheer/wedstrijden`) is alleen voor de eigenaar en de redacteuren: een auteur krijgt "niet gevonden".
De lijst heeft geen filters, maar drie groepen, elk een eigen kaart met een h2 met het aantal als naam en een tabel met de wedstrijd als enige koppeling in een rij, de uitslag en de status in woorden, en de wedstrijdgegevens.
**Te doen** (anker `#te-doen`) heeft elke wedstrijd die iets mist, de laatste eerst, en staat er alleen als hij niet leeg is.
**Gespeeld** heeft elke wedstrijd die begonnen of voorbij is (`hasBegun`), de laatste eerst, en **Nog te spelen** de rest, de eerste eerst.
Een wedstrijd in Te doen staat ook in zijn eigen groep, en een groep zonder wedstrijden staat er niet.
Wat een wedstrijd mist, bepaalt één functie, `lacksOf` in `src/beheer/match-lacks.ts`, voor de lijst, de startpagina en de kaart Aan de beurt.
In elk seizoen: een uitslag twee uur na de aftrap (`lacksResult`), wedstrijdgegevens die niet meer kloppen en een wijziging of verschil dat wacht, ook bij een wedstrijd die nog niet gespeeld is.
Alleen in het lopende seizoen ook: wedstrijdgegevens die er niet zijn of niet af zijn, een ruststand en de toeschouwers, behalve bij de KNVB Beker en de Johan Cruijff Schaal.
Een ruststand die uit de doelpunten volgt, staat bij de wedstrijd bewaard (bron `doelpunten`, zie _De ruststand uit de doelpunten wordt bewaard_), dus "Ruststand ontbreekt" telt alleen wedstrijden waarvan de doelpunten er geen geven.
De kolom Uitslag heeft een label met de toon `attention` per punt: "Uitslag ontbreekt", "Ruststand ontbreekt", "Toeschouwers ontbreken", "Wikipedia wacht", "Wikipedia wijkt af" en "Verschil wacht".
"Wikipedia wijkt af" staat er bij een verschil waarbij Wikipedia iets anders zegt, "Verschil wacht" bij een verschil uit het archief van de Fansite.
In de kolom Gegevens zijn "Geen" en "Niet af" in het lopende seizoen een label met de toon `todo`, en "Klopt niet" een label met de toon `attention`.
Een oud adres met `?tonen=` toont de lijst: de parameter doet niets meer.
Vanaf 66rem staan de lijsten in de brede kolom (ongeveer 70%) en de kaarten met links in de zijbalk (#2843, `areasOf` in `page.tsx`): in het lopende seizoen **Aan de beurt** (`UpNextCard.tsx`), een sterke kaart, en altijd "Nieuwe wedstrijd" (de link "Wedstrijd toevoegen") en "Kwaliteit" (de link "Kwaliteit van wedstrijden").
Van 52 tot 66rem zijn de twee kolommen even breed.
Op een smaller scherm en in de leesvolgorde komt de zijbalk vóór de lijsten, na de melding van een actie.
Aan de beurt toont één wedstrijd met één stap: een kaartlink (`CardLink`) onder in de kaart, met de wedstrijd in zijn naam voor een schermlezer.
`upNextOf` in `src/beheer/up-next.ts` kiest ze, en de startpagina gebruikt dezelfde functie.
De volgorde: een wedstrijd die bezig is ("Bijhouden", met de stand uit de doelpunten in de wedstrijdgegevens), de wedstrijd van vandaag voor de aftrap ("Opstelling klaarzetten"), en dan de laatste wedstrijd die voorbij is, als hij iets mist.
De link hoort dan bij het eerste wat hij mist: "Uitslag invullen" (deel `uitslag`), "Gegevens invullen", "Gegevens afmaken", "Gegevens nakijken" of "Ruststand invullen" (de wedstrijdgegevens), of "Toeschouwers invullen" (deel `details`).
Wikipedia telt hier niet mee.
Anders is de kaart rustig, zonder link, met de volgende wedstrijd en alleen de dag en de aftrap: "Alles is bij" als Te doen leeg is, en anders "Volgende wedstrijd".
Zonder volgende wedstrijd, en in een ouder seizoen, staat er geen kaart.
De kaart ververst niet vanzelf.
Wachten er afwijkingen van Wikipedia op een besluit, dan zegt de kaart "Te doen" op de startpagina van het beheer het aantal, en de koppeling erbij gaat naar de groep Te doen van het lopende seizoen, of van het nieuwste seizoen dat er heeft (`countWaitingDifferences` in `src/beheer/match-entries.ts`).
Verschillen uit het archief van de Fansite, zoals bewaarde doelpunten, tellen niet als afwijking van Wikipedia: ze hebben een eigen regel met een eigen koppeling.
Een wijziging van Wikipedia die de importer vasthoudt, omdat ze verdacht lijkt (een rij in `match_changes` met de status `pending` en zonder `part`), zet de wedstrijd in Te doen met het label "Wikipedia wacht", en heeft een eigen regel op de kaart "Te doen", met een koppeling naar de groep Te doen van het lopende seizoen of het nieuwste seizoen dat er een heeft (`countHeldChanges`).
De pagina van de wedstrijd heeft per vastgehouden wijziging een kaart, met wat de site heeft en wat Wikipedia zegt (`describeHeldChange` in `src/beheer/held-changes.ts`, uit het voorstel van de import), waarom ze wacht (`explainHold`, de Nederlandse tekst bij de Engelse reden van de import), wat er zonder besluit gebeurt (`describeWithoutDecision`), een koppeling naar de pagina van het seizoen op Wikipedia en het formulier `HeldChangeForm`: "Neem Wikipedia over" en "Wijs af", met een verplichte reden.
De actie `submitHeldChange` roept `decideChange` van `@fansite/db/match-changes` aan, dezelfde code als de opdracht `pnpm run import:changes` van de importer.
De controles zetten er een verzonnen wijziging voor in `e2e/held-changes.ts`.
De link Wedstrijden in het menu wijst altijd naar de lijst zoals die opent.
`?seizoen=2025-26` kiest een ouder seizoen, en een seizoen zonder wedstrijden valt terug op het huidige.
De pagina van een wedstrijd (`/beheer/wedstrijden/<nummer>`, `src/app/beheer/wedstrijden/[id]/[[...deel]]/page.tsx`) is één brede kolom: de navigatie "Delen van de wedstrijd", de wachtende wijzigingen, de kaarten van het formulier (`MatchFields` in `MatchForm.tsx`), het blok om op te slaan, en daaronder de laatste invoer en het uitklapblok "Invoer weghalen".
Een deel heeft een eigen adres, `/beheer/wedstrijden/<nummer>/<deel>` met `uitslag`, `gegevens`, `doelpunten` of `wijzigingen`, en toont alleen zijn kaarten met het blok om op te slaan.
`submitMatchPart` neemt dan alleen de velden van dat deel uit het formulier, en de andere zoals de database ze nu heeft (`mergePart` in `src/beheer/match-fields.ts`).
De velden van het blok om op te slaan horen bij het formulier met het attribuut `form`, en `MatchFormProvider` deelt de toestand van het formulier met de foutsamenvatting, de kaarten en dat blok.
Bij een wedstrijd uit het jubileumboek staat boven het formulier de melding "Uit het jubileumboek." (zie _De wedstrijdgegevens invullen_).
Wat een redacteur ziet en verwacht, staat in [`docs/wedstrijden-invullen.md`](../../docs/wedstrijden-invullen.md); de import is beschreven in de [README van de importer](../importer/README.md).

- Het formulier is een client-component met `useActionState`, en een gewone post die zonder JavaScript werkt.
  Een doelpunt toevoegen of weghalen is een knop van hetzelfde formulier, die de server beantwoordt met de waarden bewaard en de focus op het goede veld.
  De eerste knop is een verborgen "Opslaan", zodat Enter opslaat.
- `src/beheer/match-form.ts` leest en controleert wat het formulier stuurt, altijd opnieuw op de server, met dezelfde regels als de checks van `matches` en `match_goals` en de eis dat de doelpunten samen de uitslag geven (een uitslag zonder doelpunten mag).
  `src/beheer/match-entries.ts` schrijft de invoer in `matches` en `match_goals`, zet de markering in `match_edits` met de wedstrijd van vóór de eerste invoer, en schrijft `match.edit` of `match.undo` in het logboek, alles in één transactie.
- Een reden bij een invoer of een weghaalactie mag leeg (#1186): dan staat er geen reden in het logboek, en de pagina toont geen regel "Reden".
  Een invoer zonder verschil, en "weghalen" zonder invoer, schrijven niets.
- Een wijziging van Wikipedia die voor de wedstrijd wachtte in `match_changes`, vervalt bij een invoer.
- `/beheer/wedstrijden/<nummer>/citaten` (`src/app/beheer/wedstrijden/[id]/citaten`, #2187) is het scherm voor de link naar de draad op het forum en voor de citaten van forumleden, bereikbaar met "Citaten van het forum" bij de wedstrijd.
  Alleen de eigenaar en een redacteur gebruiken het.
  `src/beheer/quote-form.ts` controleert wat het formulier stuurt, altijd opnieuw op de server (de tekst hoogstens 280 tekens, de schermnaam, een adres op `https://forum.heerenveen.org/`).
  `src/beheer/match-quotes.ts` voegt toe (`addQuote`), haalt weg (`removeQuote`) en zet de draad (`setForumThread`), elk in één transactie met een regel `quote.add`, `quote.remove` of `forum-thread.set` in het logboek.
  `addQuote` sluit de rij van de wedstrijd af voordat het telt, zodat er ook bij twee redacteuren tegelijk hoogstens drie citaten komen.
  De knoppen "Haal weg" noemen de schermnaam en het begin van het citaat in hun naam.
  De pagina van de wedstrijd toont ze in de kaart "Wat fans ervan vonden" (#2188, zie _De wedstrijden_).
- Pagina's met de volledige bronvermelding (`SourceCredit`, `OpponentsCredit`) zetten in de uitklap de zin "Enkele gegevens heeft onze redactie zelf ingevuld of aangepast." (`edited` van `SourcesDisclosure`).
  De redactie vulde iets in bij een wedstrijd die ze toevoegde, waarvan ze de ruststand, een onderdeel of de wedstrijdgegevens invulde, ook als het jubileumboek dat daarna overschreef (`editorEntered`).
  Op de pagina van een wedstrijd of een seizoen staat de zin alleen als dat daar zo is, en `seasonsCredit` kijkt naar de seizoenen die de pagina toont.
  Op de andere pagina's staat hij zolang dat voor minstens één wedstrijd zo is.
  Voor een wedstrijd, een seizoen en `seasonsCredit` komt de vlag uit `editorEntered`, voor de andere pagina's uit `hasEditedMatches`; ze is zo vers als de gegevens van het seizoen.
  De bron van een toegevoegde wedstrijd (`matches.source_line`) staat alleen in het beheer, niet op de site (#2566).

Heeft de wedstrijd een geschreven verslag uit het archief van de Fansite (`match_reports`), dan staat op de pagina van de hele wedstrijd ook de kaart "Geschreven verslag" (`ReportCard.tsx`): de hele tekst, of die op de site staat, en de knop "Geschreven verslag verbergen" of "Geschreven verslag tonen".
De knop zet `hidden_at` (`src/beheer/match-reports.ts`); de import blijft daarvan af.
Na de actie staat de melding in de kaart, en `FocusOnLoad` geeft haar de focus, zodat een schermlezer haar voorleest.
Verbergen en tonen schrijven, als er iets verandert, in dezelfde transactie `report.hide` of `report.show` in het logboek `audit_log`, met het nummer van de wedstrijd (#2881).
Een reden is er niet.
Dit is niet de wedstrijdgegevens met de opstellingen en de gebeurtenissen.

### De stand van de site

`/beheer/stand` is de pagina Site › Stand, alleen voor de eigenaar (#3063).
De kaart Import toont wat nu mislukt en wanneer elke import het laatst lukte, met de regels van het dagrapport.
De kaart Server toont het geheugen, de opslag, de twee nieuwste nachtelijke back-ups en het dagrapport.
De kaart Versie (`VersionCard`, #3065) toont wat draait ten opzichte van `main`, of een versie wacht op regels voor de pagina Updates, de deploys, de controles en de pull requests.
De kaart Snelheid (`SpeedCard`) toont de laatste run van Lighthouse.
Een versie wacht op regels als de release een versie noemt die `src/release-notes.ts` niet heeft (`waitingRelease`).
De pagina leest alleen de database (`src/beheer/site-status-page.ts`): de importer meet de server en schrijft de tabel `site_status`.
Op je eigen computer meet de importer niet, dus daar zegt de pagina dat er nog niet gemeten is.

### Het bezoek

`/beheer/bezoek` is de pagina Site › Bezoek, alleen voor de eigenaar (#3066).
Ze toont de bezoekers per dag (dertien dagen, op een smal scherm zeven), de vijf meest bekeken pagina's van gisteren en de fans van de laatste vijf dagen.
De cijfers van GoatCounter haalt de importer op: de pagina leest alleen de database (`src/beheer/visits-page.ts`).
Op de startpagina staan voor de eigenaar de bezoekers van gisteren bij Gisteren, met de link Naar Bezoek.
Spellen is de som van de inzendingen zoals Gisteren ze telt: bij Útblinker het aantal fans dat cijfers gaf.

### Het zwarte thema

`/beheer/thema` is de pagina Site › Thema, alleen voor de eigenaar (#3081).
Daar zet de eigenaar het zwarte thema aan tot en met een laatste dag, die al een week verder is ingevuld, en weer uit.
Na die dag, op Nederlandse tijd, is het thema vanzelf uit.
De eigenaar kan er een korte tekst bij schrijven, van hoogstens 300 tekens.
Die staat op elke publieke pagina met een menu in een balk daaronder (`Page.Announcement`), zolang het thema aan is.
In het beheer staat de balk niet (`src/PublicOnly.tsx`).
Uitzetten wist de tekst.
De tabel `black_theme` heeft hoogstens één rij; `src/black-theme.ts` leest die bij elk verzoek, en zonder database blijft de site zoals altijd.
Aan betekent: `Page` krijgt `appearance="black"` en de balken van de browser zijn `grey-950`, ook in het beheer en op de pagina van de poort.
Op acceptatie gaat zwart voor de rode kop.
Het manifest van de app op het beginscherm verandert niet.
Aanzetten, opslaan en uitzetten komen in het logboek; de tekst zelf staat daar niet in.

### De wedstrijdgegevens invullen

`/beheer/wedstrijden/<nummer>/gegevens` (`src/app/beheer/wedstrijden/[id]/gegevens`) is het scherm voor de wedstrijdgegevens van een gespeelde wedstrijd, of van een wedstrijd die nog wordt gespeeld (`scheduled`, vanaf zijn dag): de bron en de status, en voor sc Heerenveen en de tegenstander de opstelling en de bank, de wissels, de doelpunten, de kaarten en de gemiste strafschoppen, en bij een wedstrijd met een uitslag van de strafschoppenserie ook de schoten van de serie.
Een wedstrijd uit het jubileumboek (`data_source = 'jubileumboek'`) heeft boven het formulier de melding "Uit het jubileumboek." (`BookNotice` in `src/beheer/BookNotice.tsx`).
Ze zegt wat de volgende import van het boek terugzet en wat blijft staan.
De melding staat op de pagina van de wedstrijd en al haar delen, op dit scherm en op Gegevens plakken.
Er is niets op slot, en opslaan werkt als bij elke andere wedstrijd.
Een wedstrijd die niet bestaat, van een latere dag is, uitgesteld of afgelast is, geeft "niet gevonden".
Bij een wedstrijd die nog wordt gespeeld staat in de rij onder het formulier de kaartlink "Wedstrijd afgelopen", die naar `/beheer/wedstrijden/<nummer>/gegevens/afgelopen` gaat: daar bevestigt de redactie de stand uit de doelpunten in de wedstrijdgegevens (`finishMatch`), de wedstrijd krijgt zijn uitslag en wordt `played`, en de gegevens blijven `bezig`.
De lijst met wedstrijden heeft een kolom Gegevens (Leeg, Bezig, Klaar of Controleer), en de pagina van een wedstrijd linkt naar het scherm.
`/beheer/wedstrijden/<nummer>/gegevens/live` (`src/app/beheer/wedstrijden/[id]/gegevens/live`) is het snelle scherm om de wedstrijdgegevens bij te houden vanaf een telefoon: een formulier voor een doelpunt, een kaart en een wissel.
Blessuretijd staat naast Minuut en is er met JavaScript alleen bij 45, 90, 105 en 120 (`MomentFields` in `LiveForms.tsx`); zonder JavaScript is het altijd zichtbaar.
Een tweede gele kaart voor een speler wordt `geel-rood` (`addLiveEvent`).
De balk "Op deze pagina:" staat in de slot `@shortcuts` (`src/app/@shortcuts/beheer/wedstrijden/[id]/gegevens/live`).
Elk formulier slaat meteen op (`addLiveEvent`, een transactie met een slot op de wedstrijd).
Onder de formulieren staan de stand en de gebeurtenissen met "Haal weg" (`removeLiveEvent`).
Het volledige formulier draagt `recordBasis` mee en weigert te bewaren als de wedstrijdgegevens veranderden sinds ze werden geopend.

- Bij elk doelpunt van sc Heerenveen kiest de redactie bij Assist een speler, "Geen assist" of "Onbekend", ook op het snelle scherm (#2300).
  Een gewoon doelpunt op "Kies…" wordt niet bewaard; een strafschop, een eigen doelpunt en een doelpunt van de tegenstander vragen niets.
  Een bewaard doelpunt zonder assist opent op "Onbekend", of op "Geen assist" (`match_goals.no_assist`); een geplakt gewoon doelpunt zonder assist staat op "Kies…".
- Een strafschop en een eigen doelpunt hebben geen assist (#2842).
  Met JavaScript is "Geen assist" dan de enige keuze, ook op het snelle scherm, en terug op "Gewoon" staat Assist op "Kies…".
  De site bewaart bij zo'n doelpunt altijd "Geen assist", wat er ook binnenkomt: zonder JavaScript, uit een geplakte tekst, uit bewaarde invoer en uit het formulier van de wedstrijd.
- Het scherm is een gewone post, zoals het formulier van de wedstrijd, en werkt zonder JavaScript.
  Elke lijst is een `InputTable` met een knop om een rij toe te voegen en een knop per rij om hem weg te halen.
  `RecordForm.tsx` heeft de onderdelen (`RecordFormProvider`, `RecordErrorSummary`, `RecordFields` en `RecordSavePanel`), net als `MatchForm.tsx`.
  Met JavaScript volgen de keuzelijsten met spelers de opstelling zoals ze getypt is.
- `src/beheer/record-fields.ts` heeft wat de browser ook laadt: de namen van de velden, het lezen van het verzoek en wat een knop met de rijen doet.
  Een veld heet `<soort>-<kant>-<nummer>-<veld>`, zoals `wissel-wij-2-minuut`.
- `src/beheer/record-form.ts` controleert wat het formulier stuurt, altijd opnieuw op de server (`checkRecordForm`).
  Eerst de eisen van de database, dan de regels van `@fansite/shared/match-record`, met elke fout bij het veld van de rij waar ze over gaat.
  Gegevens die de database niet kan bewaren, worden niet bewaard; gegevens die alleen de regels niet goedkeuren, kunnen als `bezig` worden bewaard, en als `klaar` niet.
- `src/beheer/match-records.ts` leest het scherm (`findRecordScreen`), zet bewaarde wedstrijdgegevens terug in een formulier (`valuesOfRecord`), slaat op (`saveRecord`) en haalt weg (`removeRecord`).
  Opslaan schrijft de wedstrijdgegevens, de spelers, de gebeurtenissen en de doelpunten met `appearance_id`, de markering `goals_edited` en een regel `match.edit` in één transactie.
  Een opslag zonder verschil schrijft niets.
- De lijst Strafschoppenserie (`serie`, een rij per schot: speler en uitkomst) staat alleen op het scherm als de wedstrijd een uitslag van de serie heeft, of als de wedstrijdgegevens al schoten hebben.
  Anders zegt een kaart waar je de uitslag invult: in het formulier van de wedstrijd.
  De ronde van een schot volgt uit de volgorde van de rijen van een team, en een rij zonder speler en zonder uitkomst telt niet mee.
  De regels van de wedstrijdgegevens controleren de schoten tegen de uitslag van de serie; wat ze zeggen, staat bij het veld van het schot of bij de lijst.
  Het voorbeeld toont de serie voordat ze is opgeslagen.
  Tekst plakken leest geen serie: `keepShootout` laat de schoten uit de opgeslagen wedstrijdgegevens staan, bij dezelfde spelers (op rugnummer).
- Heeft een wedstrijd gegevens, dan toont het formulier van de wedstrijd de doelpunten als tekst met een link naar de wedstrijdgegevens, en bewaart het de doelpunten zoals ze zijn (`storedEntryGoals`).
- Elk team heeft in het formulier een formatie (`formatie-wij` en `formatie-zij`): een keuzelijst met de gebruikelijke formaties (`formationChoices`), "Geen formatie" en "Anders", en een tekstveld voor een eigen formatie (`formatie-wij-eigen`) dat alleen bij "Anders" telt.
  `formationProblem` uit `@fansite/shared/match-record` keurt de tekst; `formationValueOf` zet een bewaarde formatie terug als keuze of als "Anders" met zijn tekst.
  De formatie staat in `match_records` en op de pagina van de wedstrijd bij de naam van het team boven het veld (`MatchPitch`).
  Een formatie die de import van de oude fansite afleidde en de redactie niet opsloeg (bron `Oude fansite`, `saved_by` leeg), krijgt onder het veld één zin die zegt dat ze is afgeleid en kan afwijken (`formationOursDerived`).
- `/beheer/wedstrijden/<nummer>/gegevens/plakken` (`src/app/beheer/wedstrijden/[id]/gegevens/plakken`) leest een tekst in een eenvoudig formaat in de waarden van dit formulier.
  `readPastedRecord` in `src/beheer/record-paste.ts` heeft geen database en geeft de waarden, wat het las, de keuzes bij een twijfel en de regels die het niet las.
  `submitPaste` schrijft niets, ook niet in het logboek, als het de tekst leest: het geeft het formulier terug (`PasteScreen`).
  Een post van dat formulier gaat naar dezelfde actie, die `submitRecord` aanroept: dezelfde controle en dezelfde plek om te bewaren.
  Staan er al gegevens, dan vraagt het scherm eerst of het formulier vervangen mag.
  Het werkt zonder JavaScript: de tekst en daarna het formulier zijn gewone posts naar dezelfde actie, met één `useActionState` voor het hele scherm.

### De spelers van de tegenstander

`/beheer/wedstrijden/<nummer>/tegenstander` (`src/app/beheer/wedstrijden/[id]/tegenstander`, #2356 en #2392) is het scherm waar de redactie zegt welke persoon een speler van de tegenstander is.
Het heeft geen wedstrijdgegevens nodig.
De kaart "Spelers van de tegenstander" (`OpponentPlayersCard.tsx`) leidt erheen, onder de wedstrijdgegevens en op de pagina van de wedstrijd onder de velden (ook bij het deel "Doelpunten"), alleen als het scherm iets te tonen heeft.
Alleen wie de wedstrijd mag bewerken, kan het openen en er iets opslaan.
Een profiel is wat we over iemand bewaren; in de code en de database heet het een persoon.
Bovenaan staan "Terug naar de wedstrijd" en een inleiding, en daaronder de kaart met de opstelling in hoogstens drie groepen met een tussenkop en het aantal: "Nog niet gekoppeld", "Gekoppeld" en "Geen profiel" (de spelers voor wie de redactie "Heeft geen profiel" koos).
Een groep zonder spelers staat er niet, en binnen een groep blijft de volgorde van de opstelling (#2391).
Op een regel is de naam van de speler de link naar de keuze (`?rij=<nummer>`); een schermlezer hoort "Koppel <naam>" of "Wijzig <naam>".
Die naam komt uit zijn profiel, en anders uit de opstelling.
Bij een eigen keuze staat er in "Gekoppeld" "door de redactie" achter.
De keuze heeft de kop "<naam> koppelen" en zegt eerst wie nu gekoppeld is, of dat nog niemand gekoppeld is, of dat de redactie niemand koos.
Bij een gekoppeld profiel staat ook de link "Profiel van <naam>".
Schrijft de bron de naam anders dan het profiel (ook een verschil in accenten, hoofdletters of leestekens telt), dan staat hier "De bron schrijft: <naam>.".
Daaronder staan het zoeken op naam (`?zoek=`, een formulier met GET, hoogstens 10 resultaten), de andere wedstrijden met dezelfde naam bij die club en keuzerondjes met ook "Heeft geen profiel".
Bij een keuze staat ook "Laat de import weer kiezen".
Alles werkt zonder JavaScript.

Verschilt de naam van de bron van die van een profiel, dan staat er onder de keuzerondjes een vakje "Bewaar ‘<naam>’ als schrijfwijze van <profiel>. Dat geldt bij elke club." (#2399).
Het staat uit.
Het staat er niet bij een naam die volgens de regels van een schrijfwijze niet kan (`refuseSpelling`), en niet als het profiel de schrijfwijze al heeft (`readSpellingOffers` in `src/beheer/spelling-candidates.ts`).
Past de naam ook bij een ander profiel, dan zegt de regel onder het vakje dat de import dan niet vanzelf koppelt.
Met JavaScript staat alleen het vakje van het gekozen profiel er.
Zonder JavaScript staan ze er voor elk profiel, elk met de naam van het profiel, en telt alleen dat van de keuze.
Opslaan bewaart de keuze en de schrijfwijze in één transactie, met `person.edit` in het logboek.

Onder de keuze staat "Nieuw profiel maken" (#2397): voornaam, tussenvoegsel en achternaam, ingevuld met de naam uit de opstelling, en een geboortedatum of -jaar.
Alleen de achternaam is verplicht.
Na het opslaan is de speler gekoppeld, zoals bij een gewone keuze (`chooseNewProfile` in `src/beheer/opponent-choices.ts`).
Bestaat de naam al, ook op hoofdletters, accenten en leestekens na, dan maakt het scherm niets en toont het eerst die profielen.
De redacteur kiest er een, of zegt dat het iemand anders is.
Een keuze geldt per club en naam, dus twee naamgenoten bij één club zijn niet uit elkaar te houden.
Een nieuw profiel met alleen een achternaam koppelt de import niet vanzelf bij andere clubs (`isEditorsSurname` in `@fansite/db/persons`).

#### Naamgenoten uit elkaar houden

Overal waar een redacteur een profiel kiest, staat bij de naam wat we weten (`src/beheer/person-details.ts`): de geboortedatum, de clubs waarvoor hij tegen ons speelde met de seizoenen, en zijn seizoenen bij sc Heerenveen.
Weten we niets daarvan, dan staan er de eerste vijf wedstrijden waarin hij staat.
Dat geldt voor het koppelscherm, voor de lijsten "persoon" en "Dezelfde persoon als" bij een speler van ons en voor het samenvoegen.
Hebben twee keuzes dezelfde naam, dan staat het nummer van het profiel erachter.
De pagina "Namen die op elkaar lijken en de lijst van Wikipedia" bij Kwaliteit heeft ook de lijst "Profielen met dezelfde naam", met per twee profielen een link "Samenvoegen" (`src/beheer/namesakes.ts`).
Twee personen die volgens `personsWhoDiffer` verschillende mensen zijn, staan er niet in.

Onder de opstelling staat de kaart "Doelpuntenmakers van <club>": de scorers van de tegenstander van wie het doelpunt niet aan een speler in de opstelling hangt, ook bij een eigen doelpunt van hun speler.
Zonder opstelling is dat de enige kaart, en zonder zulke doelpunten staat ze er niet.
De groepen en regels zijn die van de opstelling; een naam staat er één keer, met de minuten die we kennen en "eigen doelpunt" als dat zo is.
Een naam telt pas als gekoppeld als al zijn doelpunten dezelfde persoon hebben.
De keuze (`?doelpunt=<nummer>`) geldt voor de doelpunten met die naam in deze wedstrijd, en het scherm noemt geen andere wedstrijden.

De gegevens en het opslaan staan in `src/beheer/opponent-choices.ts`; de regels van de keuze staan in de [README van de importer](../importer/README.md).
Het formulier van de wedstrijdgegevens weigert een opslag als een speler of scorer van de tegenstander sinds het openen een andere persoon kreeg (`recordBasis`).

### De stadions

`/beheer/stadions` (`src/app/beheer/stadions`) is alleen voor de eigenaar en de redacteuren: een auteur krijgt "niet gevonden".
Een stadion is het veld zelf (zie _Stadions worden een eigen gegeven_ in `docs/beslissingen/hosting-en-data/`), en de redactie beheert het hier.
De clubs, met hun thuisvelden, staan onder `/beheer/stadions/clubs` (zie _De stadions van een club_).

- De lijst (`page.tsx`) heeft elk stadion met de naam van nu, de plaats en in woorden of er coördinaten en een adres zijn, en een link naar een nieuw stadion.
  De kaart "Andere lijsten" linkt naar de clubs met hun thuisvelden en naar wat ontbreekt.
- `/beheer/stadions/stadion/<nummer>` (of `nieuw`) is het scherm van één stadion: een pagina met twee kolommen en een werkbalk.
  De hoofdkolom heeft het formulier (`stadion/GroundForm.tsx`) met drie kaarten: plaats en coördinaten, het adres met de knop die het invult, en de namen met een begin.
  De namen volgen de regels van de namen van een club: een seizoen of een dag, oplopend, en alleen de eerste naam zonder begin (`stadium-form.ts`).
  `ground-form.ts` leest en controleert de rest: de coördinaten (een getal met een punt of een komma, in graden, beide of geen), de plaats, de straat en de postcode, altijd opnieuw op de server en met een zin bij elk veld.
  De zijkolom heeft de clubs die er spelen en, bij een plaats van de redactie van een stadion met een nummer van Wikidata, "Terug naar Wikidata".
- Verandert de redacteur de plaats of de coördinaten, dan wordt de bron `manual` en laat de import ze staan; leegmaken zet ook de bron weer leeg.
  Het adres (straat en postcode) is altijd van de redactie.
- "Vul het adres in vanaf de coördinaten" vraagt PDOK om het dichtstbijzijnde adres en zet het als voorstel in de velden; pas Opslaan bewaart het.
  De knop is uit, met een zin die zegt waarom, zonder beide coördinaten of buiten Nederland.
  Het verzoek doet de server (`src/beheer/pdok.ts`), met alleen de coördinaten, naar één vast adres, met een time-out van 5 seconden, en het antwoord wordt gecontroleerd voordat het in een veld komt.
  De beslissing en de uitzondering op "geen verzoeken aan derden" staan in `docs/beslissingen/site/` (_De redactie beheert stadions apart van de clubs_).
  De tests zetten `fetch` neer, dus er gaat nooit een verzoek naar PDOK uit een test, ook niet uit `pnpm test:a11y`.
- `saveStadium` en `resetStadiumToWikidata` uit `@fansite/db/stadium-admin` schrijven het stadion en `ground.create`, `ground.edit` en `ground-name.save` in het logboek, in één transactie, met het nummer van het stadion en zonder de tekst van een toelichting.

### De stadions van een club

`/beheer/stadions/clubs` (`src/app/beheer/stadions/clubs`) is alleen voor de eigenaar en de redacteuren, zoals de stadions.
De kaart op de pagina van een club toont wat de wedstrijden zeggen over zijn stadion (zie _De tegenstanders_).
Hier zet de redactie de thuisvelden en het Wikidata-nummer van een club.
De kaart op de pagina van een club toont zijn velden met hun namen (zie _De tegenstanders_), en zonder thuisvelden wat de wedstrijden zeggen over zijn stadion.
De namen en perioden van een stadion zelf staan bij het stadion (zie _De stadions_ hierboven).

- De lijst heeft alle clubs waartegen we wedstrijden hebben, met het label "Thuisvelden" bij clubs die er hebben, het filter Alles of Thuisvelden en zoeken op een deel van de naam.
  Het zoeken is een formulier met `GET`, dus het werkt zonder JavaScript (`searchClubs` in `src/beheer/stadiums.ts`).
- De thuisvelden (`HomeGroundsForm.tsx`) zijn een lijst van stadions met een begin: de redacteur kiest een bestaand stadion uit een lijst (`stadiumChoices`), met een seizoen of een dag en een toelichting.
  Slaat de redactie ze op, dan zet het beheer `home_grounds_source` van de club op `manual`, zodat de import ze niet meer vervangt (`saveClubHomeGrounds`).
  Een nieuw stadion maak je eerst op `/beheer/stadions/stadion/nieuw`.
  Het Wikidata-nummer (`ClubWikidataForm.tsx`, `club-wikidata.ts`) laat de import de club lezen; zonder nummer slaat de import hem over.
  Bij 60 van de 91 clubs van de oude wedstrijden ontbrak het nummer (16 november 2026).
  Het schrijft `home-ground.save` en `club.edit` in het logboek, met aantallen en zonder de tekst van een toelichting.
- `/beheer/stadions/<club>` is een pagina met één kolom en een werkbalk (zie _De pagina's van het beheer gebruiken het raster_ in `docs/beslissingen/site/`) met de thuisvelden en het Wikidata-nummer.
  De tabel `club_stadiums` en het formulier van een eigen lijst zijn weg (#1301): de kaart leest de velden en namen uit de tabellen van de stadions.
- Een opslag staat binnen vijf minuten op de pagina van de club: dat is de tijd die `getClubPage` zijn gegevens bewaart.
- sc Heerenveen is geen club in `clubs`, dus zijn thuisvelden staan er niet in dit scherm.
  Ze staan in `club_home_grounds` met een leeg `club_id` (gezaaid door `seedStadiums`), en alleen een stadion van sc Heerenveen kiezen voor een wedstrijd kan al in het formulier van de wedstrijd.
- `e2e/stadiums.ts` geeft SV Proefdorp verzonnen thuisvelden met een toelichting, voor `pnpm test:a11y` en `pnpm --filter site test-data`.

### De scheidsrechters

`/beheer/scheidsrechters` (`src/app/beheer/scheidsrechters`, #2242) is alleen voor de eigenaar en de redacteuren.

- De lijst staat op achternaam, met het land en het aantal wedstrijden.
  Je zoekt op een deel van de naam, zonder verschil in hoofdletters en accenten, en het filter "Zonder land" toont de rest van het werk.
- `/beheer/scheidsrechters/<nummer>` heeft het formulier voor voornaam, tussenvoegsel, achternaam en land, met de schrijfwijzen ernaast.
  Een nieuwe naam komt bij de schrijfwijzen en de oude blijven, zodat de import hem blijft vinden.
  Een naam die al bij een ander hoort, geeft een fout bij het veld: voeg die twee samen.
- `/beheer/scheidsrechters/samenvoegen?scheidsrechter=<nummer>&met=<nummer>&blijft=<nummer>` toont de twee naast elkaar en vraagt een bevestiging.
  De wedstrijden en schrijfwijzen van de ander gaan naar die blijft, en die krijgt zijn land als hij er zelf geen had.
  Splitsen, verwijderen en terugdraaien kan niet.
- `saveReferee` en `mergeReferees` (`src/beheer/referees.ts`) schrijven `referee.edit` en `referee.merge` in het logboek, in dezelfde transactie als de wijziging.
- Het veld Scheidsrechter in het formulier van een wedstrijd stelt de bekende namen voor; een nieuwe naam typen kan ook.

### De namen van een club

`/beheer/clubs` (`src/app/beheer/clubs`, tot #1306 Clubnamen op `/beheer/clubnamen`) is alleen voor de eigenaar en de redacteuren, zoals de stadions.
De data van Wikipedia kent alleen schrijfwijzen, geen jaren: hier houdt de redactie bij welke namen een club droeg, vanaf wanneer, en waarom.
De lijst is alleen voor de weergave: de import bepaalt de naam in de kop en het adres van de pagina (de slug), ook voor een club met een lijst.

- De lijst van clubs en het zoeken zijn die van de stadions (`searchClubs` komt uit `src/beheer/stadiums.ts`), met het label "Eigen lijst" en het filter Alles of Eigen lijst.
- `/beheer/clubs/<club>` heeft het formulier (`ClubNameForm.tsx`) met een regel per naam: de naam (1 tot 100 tekens), het seizoen of de dag waarmee hij begint, en een toelichting van hoogstens 200 tekens.
  De regels voor een start zijn die van de stadions, en de periodes komen uit dezelfde functie (`ownListPeriods` in `src/match-format.ts`).
  Boven het formulier staat de naam die de site nu in de kop toont.
  Is de laatste naam van de lijst een andere (`headingNotice`), dan zegt een melding dat in gewone tekst; opslaan kan wel.
- De werkbalk heeft "Eigen lijst opslaan" en "Annuleren", en het formulier heeft ze aan het einde.
  De tweede kolom heeft de schrijfwijzen die we van Wikipedia kennen (alleen lezen, uit `club_names`) en het uitklapblok "Lijst weghalen", dat eerst een bevestiging vraagt.
- De tweede kolom heeft ook "Kleur van de club" (`ClubColourForm.tsx`, #1677): de kleur uit de lijst, een eigen kleur (`#` en zes hexadecimale tekens) of geen kleur, met de kleur die nu geldt.
  `chooseClubColour` (`src/beheer/club-colour.ts`) bewaart de keuze in `clubs.colour_choice` en schrijft `club.edit` in het logboek.
  Een ongeldige kleur wordt niet bewaard: het veld toont de fout en krijgt de focus.
- Elke naam van de lijst komt bij het opslaan ook in `club_names`, zodat de import de oude naam als dezelfde club vindt en er geen tweede club ontstaat.
  Hoort een naam bij een andere club (op naam, zonder verschil in hoofdletters, accenten en leestekens), dan staat er een fout bij het veld en wordt niets opgeslagen.
  Een naam uit de lijst halen of de lijst weghalen laat `club_names` zoals het is.
- `replaceClubNamePeriods` en `removeClubNamePeriods` uit `@fansite/db/club-name-periods` schrijven de lijst en `club-name.save` of `club-name.reset` in het logboek, in één transactie, met het nummer van de club en de aantallen en zonder de tekst van een toelichting.
- Een opslag staat binnen vijf minuten op de pagina van de club (de tijd die `getClubPage` zijn gegevens bewaart); de lijsten met wedstrijden volgen als de pagina's van het seizoen verversen.
- `e2e/club-names.ts` geeft SV Proefdorp een verzonnen lijst met een toelichting, voor `pnpm test:a11y` en `pnpm --filter site test-data`.

- `/beheer/clubs/samenvoegen?club=<nummer>&met=<nummer>&blijft=<nummer>` (`samenvoegen/page.tsx`) is de bevestigingspagina waar de redactie twee clubs samenvoegt (#1345), en de enige plek waar het beheer dat doet.
  Het formulier van een club (het uitklapblok "Samenvoegen met een andere club") en de kaart "Andere lijsten" op de lijst van clubs leiden ernaartoe.
  Zonder `club` en `met` heeft de pagina alleen de keuze van de twee clubs; een keuze die niet kan krijgt de melding met de keuze eronder.
  De pagina toont de twee clubs naast elkaar, welke blijft en waarom, en wat er verhuist; het veld "De blijvende naam heet sinds seizoen" (`2002/03`, vrij) bepaalt de jaren van de eerdere naam.
  De samenvoeging is één transactie in `mergeChosenClubs` (`@fansite/db/club-merge`), schrijft `club.merge` in het logboek en eindigt op het formulier van de club die bleef.
  Twee clubs met een Wikidata-nummer zijn twee clubs en worden niet samengevoegd.

### De spelers van een seizoen

`/beheer/spelers` (`src/app/beheer/spelers`) is alleen voor de eigenaar en de redacteuren: een auteur krijgt "niet gevonden" (#1020).
Bij een doelpunt kiest de redactie de speler uit de selectie van het seizoen; hier voegt ze een speler toe die daar ontbreekt, of verbetert ze er een.

- De lijst toont de spelers van een seizoen met rugnummer, positie, bron en of ze in de selectie staan.
  Het rugnummer is een kaal getal, of een "–" die een schermlezer als "geen rugnummer" leest; waar de kolom onder de naam vouwt, staat er "nr. 2" of "geen nr." (`folded` van een cel van `DataTable`, #2424).
  Hebben twee of meer spelers die nog in de selectie staan hetzelfde nummer, dan zegt een `Notice` boven de tabel welk nummer en van wie (`doubleShirtNumbers`, #1076).
  Een vertrokken speler en een vorig nummer tellen niet mee, en opslaan wordt niet geweigerd.
  Ze opent op het lopende seizoen; de seizoenkiezer heeft elk seizoen met een wedstrijd (`listPlayerSeasons` in `src/beheer/players.ts`).
- Onder de lijst staan de kaarten "Andere lijsten", met "Kwaliteit van personen", en, als die er is, "Selectie compleet" (#2424).
- Bij een afgelopen seizoen met minstens één speler staat onder de lijst de kaart "Selectie compleet" (`SquadMarkCard.tsx`, de acties in `src/beheer/squad-mark.ts`, #1675).
  Eigenaar en redacteur markeren de selectie daar als compleet, of trekken de markering in; elke knop noemt het seizoen.
  De kaart toont wie de markering zette en wanneer, en noemt de doelpuntenmakers die ontbreken en de markering daarom laten wegvallen.
  Een wijziging van doelpunten in het beheer rekent het seizoen meteen opnieuw uit, en personen samenvoegen of aanpassen elk seizoen van die persoon.
  Markeren en intrekken rekenen het seizoen meteen uit en komen in het logboek (`squad.mark-complete` en `squad.unmark-complete`, met het beginjaar in `item_id`); de site volgt binnen vijf minuten.
- `/beheer/spelers/nieuw?seizoen=<seizoen>` voegt een speler toe.
  Bovenaan staat een zoekformulier met methode GET (`q`): wat het vindt (`searchPersons`, hoogstens 25 personen), staat als lijst "Persoon" in het formulier, met "Een nieuwe persoon" als laatste keuze.
  Het zoekt in de naam en de titel, en in de namen die een bron op een selectie, opstelling of doelpunt van hem schreef, zoals een oude spelling; het resultaat toont de naam van de persoon.
  Elke keuze noemt de seizoenen van de persoon en, als die anders is dan de naam, de titel van zijn artikel.
  Kiest de redactie een persoon die we kennen, dan blijft dat dezelfde persoon; anders vult ze voornaam, tussenvoegsel, achternaam en een Wikipedia-pagina in, die leeg mag blijven.
  Rugnummer (1 tot en met 99) en positie mogen ook leeg blijven: de oude seizoenen hebben ze niet.
  Voor een persoon die in het seizoen ervoor een nummer had, staat dat nummer er al in, met de hint "Rugnummer in 2025/26.", tenzij een speler die nog in de selectie zit het heeft (`suggestion` van `searchPersons`, #1076).
  `PlayerForm` volgt de keuze in de lijst, en laat een nummer dat de redactie typte staan.
  Met `wedstrijd=<nummer>` in het adres komt de redactie na het opslaan, en met "Annuleren", terug op het formulier van die wedstrijd (#1021).
  De kaart Doelpunten van een wedstrijd heeft de link met dat adres, die een nieuw tabblad opent, zodat het formulier van de wedstrijd zijn invoer houdt.
- De speler krijgt de bron `redactie` in `players`, en een nieuwe persoon de bron `redactie` voor zijn naam.
  Een Wikipedia-pagina die al bij een persoon hoort, maakt geen tweede persoon: de speler wordt die persoon.
  De site vraagt Wikipedia niets: de titel geldt zoals de redactie hem invult.
- Bij het toevoegen wordt een persoon, een naam of een Wikipedia-pagina die het seizoen al heeft geweigerd met een zin bij het veld.
  Bij het aanpassen geldt dat alleen voor de persoon en de pagina.
  Elk veld toont zijn eigen fout, en de lijst van fouten krijgt de focus, ook bij een fout zonder veld.
- `/beheer/spelers/<nummer>` past een speler aan (`PlayerForm.tsx`, hetzelfde formulier zonder de lijst van personen).
  Een andere naam gaat alleen naar de persoon, met de bron `redactie`: elk seizoen en elke opstelling toont hem, en de regels houden de naam van hun bron (#1697).
  Een speler zonder persoon die een andere naam krijgt, krijgt daarvoor een persoon.
  Een naam die een andere speler van het seizoen ook heeft, is geen reden om te weigeren.
  Een Wikipedia-pagina geeft een persoon zonder titel zijn titel, en een speler zonder persoon de persoon van die titel; zijn doelpunten krijgen die persoon ook.
  Een pagina die bij een andere persoon hoort, wordt geweigerd, met onder het veld een link naar het samenvoegen van de twee personen.
  Onder "Wie" staat de link "Persoon bewerken" naar het formulier van zijn persoon.
- `/beheer/personen/<nummer>` (`src/app/beheer/personen`) is het formulier van een persoon, in de delen Naam, Leven, Land, Linie en Rugnummers (#1164).
  Elk deel heeft een eigen adres, zoals `/beheer/personen/<nummer>/leven`, dat alleen dat deel toont en opslaat; de navigatie "Delen van de persoon" staat erboven.
  De velden en controles zijn die van het formulier van een speler (`PersonFields.tsx` en `src/beheer/person-checks.ts`).
  Een nieuwe naam gaat alleen naar de persoon, en elk seizoen en elke opstelling toont hem.
  De geboortedatum is een jaar of een datum, met de bron `manual`, die de importer niet vervangt; leeg haalt hem weg, zodat de importer hem weer invult.
  Opslaan vraagt geen reden (die mag leeg), en schrijft `person.edit` met wat er veranderde, zonder de geboortedatum zelf.
- Onder het hele formulier van een persoon met een seizoen bij ons staat de kaart Steekwoorden biografie (`BiographyHintsCard.tsx` en `src/beheer/biography-hints.ts`, #2507).
  De redactie schrijft er één steekwoord per regel voor de inleiding, hoogstens 2000 tekens, en ze staan in `persons.biography_hints`.
  Geen openbare pagina leest ze: naast het beheer leest `introductions` ze, en een samenvoeging van twee personen houdt die van beide.
  Opslaan schrijft `person.edit` zonder de tekst.
- Onder het hele formulier staat de kaart Schrijfwijzen (`SpellingsCard.tsx` en `src/beheer/person-spellings.ts`, #2398), ook bij een persoon zonder seizoen bij ons.
  Een schrijfwijze is een volledige naam: minstens twee woorden, behalve als de naam van het profiel zelf één woord is.
  Gelijk zijn telt zonder hoofdletters, accenten en leestekens.
  Een lege, te korte of dubbele schrijfwijze, of de naam van het profiel zelf, wordt geweigerd met een fout bij het veld.
  Gaat een ander profiel ook zo, door naam of schrijfwijze, dan staat er een waarschuwing met een link.
  Toevoegen en verwijderen schrijven `person.edit`; verwijderen maakt geen koppeling los.
  Zoeken naar een profiel in het beheer en op het koppelscherm vindt ook een schrijfwijze, en noemt die.
- Het deel Rugnummers (`ShirtNumbersCard.tsx` en `src/beheer/shirt-numbers.ts`, #2401) heeft een veld per seizoen van de persoon, het nieuwste bovenaan, ook voor een seizoen uit de selectie.
  Elk seizoen heeft een link naar de speler in dat seizoen (#2413).
  Een persoon die in geen seizoen staat, heeft het deel en de kaart niet.
  Alleen een veld dat de redactie veranderde wordt bewaard, met `shirt_number` in `editors_fields`, zodat de import het laat staan, en met een eigen regel `player.edit` in het logboek.
  Is het nummer sinds het openen veranderd, dan weigert de server het en bewaart de volgende keer opslaan de invoer.
  Staat het nummer in een opgeslagen opstelling van dat seizoen, of is er een vorig rugnummer, dan staat er tekst met een link naar de speler in dat seizoen, en weigert de server een wijziging.
  Draagt een andere speler in de selectie van dat seizoen hetzelfde nummer, dan staat dat als hint bij het veld; opslaan kan gewoon.
  Het formulier van een speler in een seizoen heeft de link "Rugnummers van alle seizoenen", met de weg terug.
- Een speler kan een **vorig rugnummer** hebben met de dag vanaf wanneer het huidige nummer geldt ("Vorig rugnummer" en "Nieuw nummer vanaf", beide of geen, elk met een eigen fout; #1076).
  Verandert de redactie het nummer van een speler die met zijn oude nummer in een opgeslagen opstelling staat, dan vraagt het formulier eerst wat er met het nummer is gebeurd (#1930).
  Veranderde het tijdens het seizoen, dan zet het formulier het oude nummer in Vorig rugnummer en vraagt het om de dag.
  Was het vanaf het begin fout, dan krijgen de opgeslagen opstellingen van dat seizoen met het oude nummer ook het nieuwe nummer, behalve bij een botsing met een andere speler.
  `readSquad` (`src/beheer/match-records.ts`) geeft de selectie met het nummer van de dag van de wedstrijd, voor het formulier van de wedstrijdgegevens, het plakken en het live verslag; opgeslagen gegevens houden hun nummers tot ze weer worden opgeslagen.
  De knop die de vorige opstelling overneemt, geeft elke speler uit de selectie het nummer van de dag van deze wedstrijd (#1122).
  In het formulier van de wedstrijdgegevens heeft een speler uit de selectie met een nummer op die dag geen veld Nr.: de keuzelijst Speler toont het nummer, en `checkRecordForm` slaat altijd dat nummer op, ook als het verzoek een ander meestuurt (`squadShirtNumberOf` en `showsShirtNumber` in `src/beheer/record-fields.ts`; #1996).
  Het veld staat alleen bij Andere speler, bij een speler zonder nummer en bij de tegenstander.
- Onder het formulier staat "Dezelfde persoon als", voor een speler die er als twee personen in staat, zoals na een naamswijziging (#977).
  De redactie zoekt de andere persoon (`?zoek=`, een formulier met GET) en kiest hem uit een lijst met de seizoenen en de Wikipedia-pagina erbij.
  Een speler zonder persoon heeft dit blok niet.
- `/beheer/spelers/samenvoegen?persoon=<nummer>&met=<nummer>` (`samenvoegen/page.tsx`) is de bevestigingspagina, en de enige plek waar het beheer samenvoegt.
  Hij toont de twee personen naast elkaar in een tabel, wat ze anders hebben en welke waarde blijft, en wat er verhuist in aantallen.
  Een seizoen waarin beide een rij hebben, staat er apart: die twee rijen worden één.
  De persoon met een artikel op de Nederlandse Wikipedia blijft, anders de oudste (`defaultKept`); een link wisselt de twee om (`&blijft=<nummer>`).
  Er verandert niets tot de redactie op de knop drukt, en de tekst van de knop noemt beide personen: "Voeg X samen met Y".
  Twee keer dezelfde persoon, of een persoon die al weg is, geeft een zin en geen knop.
- `mergePersons` in `src/beheer/person-merge.ts` voegt samen met `mergeChosenPersons` uit `@fansite/db/person-merge`, de code waarmee ook de importer samenvoegt.
  Het schrijft één regel `person.merge` in het logboek (`describeMerge`), in dezelfde transactie: beide personen met nummer, naam en titel, de spelersrijen en titels die verhuisden, de aantallen en de waarden die verdwenen.
  Een samenvoeging ongedaan maken kan niet; met die regel draai je hem met de hand terug.
  De titel van de persoon die verdwijnt blijft in `person_pages`, dus een volgende import vindt dezelfde persoon en maakt geen tweede.
- Onder "Wie" staan "Linie" en "Land": de linie en het land van de persoon, in elk seizoen (#1051).
  Beide zijn een keuzelijst met "Onbekend" als lege keuze; het land staat op naam met de landcode erachter (`countryChoices` in `src/beheer/countries.ts`).
  Een waarde die afwijkt van wat de persoon heeft, krijgt de bron `manual`, en de import vervangt hem niet.
  Leegmaken haalt de waarde en de bron weg, en de import vult hem bij de volgende run weer aan.
  In het formulier dat een speler toevoegt, laat "Onbekend" staan wat een persoon uit de lijst al heeft.
  Een speler zonder persoon heeft de twee velden niet.
  "Positie" onder "In dit seizoen" is voor een seizoen dat afwijkt: bij "Onbekend" toont de site de linie van de persoon.
  De wijziging staat in het logboek, in de regel van de speler.
- Naast het formulier, op een telefoon eronder, staat de kaart "Selectie" (#2413), boven "Dezelfde persoon als".
  De kaart zegt of de speler in de selectie zit.
  De knop "Uit de selectie halen" zet `in_squad` uit, met het moment, en `removed_by_editors` aan; de rij blijft staan.
  Geen import zet zo'n speler terug in de selectie (#3041), en de kaart zegt dat.
  Kan hij er niet uit, dan staat de reden in de kaart.
  Is hij eruit, dan staat daar de knop "Weer in de selectie zetten" (#2412): `restorePlayer` zet `in_squad` weer aan en `removed_by_editors` uit, en schrijft `player.edit` in het logboek.
  Een speler met een doelpunt, een optreden in de wedstrijdgegevens of cijfers in de tabel hoort bij het seizoen: de kaart heeft voor hem geen knop.
- Wat de redactie zet, is daarna van de redactie (`players.editors_fields`, #1022): bij toevoegen elk ingevuld veld, bij aanpassen de velden die veranderden.
  De naam hoort daar niet bij: die staat bij de persoon (#1697).
  De import schrijft die velden niet meer, en een andere waarde van de import wacht op `/beheer/spelers/kwaliteit/spelersgegevens/<seizoen>`.
- `addPlayer`, `editPlayer` en `removePlayer` in `src/beheer/players.ts` schrijven de wijziging en `player.add`, `player.edit` of `player.remove` in het logboek, in één transactie, met het nummer van de speler.
- De speler staat daarna in de kiezer van een doelpunt van dat seizoen en op de pagina Spelers, met dezelfde bronvermelding als de andere spelers.
  Een doelpunt krijgt in het formulier van een wedstrijd de persoon van de gekozen speler (`personId` in `SquadPlayer`), zodat het ook zonder Wikipedia-pagina voor de persoon telt.
  Wat de import doet met een speler die de redactie toevoegde of aanpaste, regelt #1022.

### De staf van een seizoen

`/beheer/spelers/staf` (`src/app/beheer/spelers/staf`) is alleen voor de eigenaar en de redacteuren (#3050).
De pagina Spelers verwijst ernaar met hetzelfde seizoen.

- Bovenaan staan de hoofdtrainers van het seizoen, alleen om te lezen: ze komen uit hun periodes in `staff`.
- Daaronder staan de stafleden per functie, op naam, met per persoon de link "Wijzigen" en de uitklap "Weghalen" met de knop "Ja, haal weg".
- Onderaan voegt de redactie iemand toe, ook in een seizoen zonder staf en in het lopende seizoen.
  Een nieuwe functie krijgt een enkelvoud en een meervoud en komt achteraan in de volgorde; "Hoofdtrainer" kan niet.
- Wijzigen gebeurt op `/beheer/spelers/staf/<nummer>`.
- Elke wijziging zet de bron op `redactie`, zodat `import:staff-list` haar met rust laat (`src/beheer/season-staff.ts`).
  Weghalen bewaart de regel met `removed` aan, en dezelfde persoon opnieuw toevoegen zet hem terug.
  Wie meer verandert dan hoofdletters of accenten, laat ook zo'n weggehaalde regel met de oude waarden achter.
- Elke wijziging komt in het logboek (`staff.add`, `staff.edit` en `staff.remove`, met het nummer van de regel in `item_id`).

### De kwaliteit van de gegevens

Voetbal › **Gegevens**, `/beheer/gegevens` (`src/app/beheer/gegevens`, #3061), is de plek in het menu van de lijsten met wat er ontbreekt.
Alleen de eigenaar en de redacteuren zien de regel en de pagina.
Het menu markeert Gegevens ook op elke kwaliteitspagina onder Wedstrijden, Spelers, Stadions en Clubs (`src/beheer/screens.ts`); de adressen zelf blijven.
De pagina heeft drie kaarten (`src/beheer/data-overview.ts` en `week-work.ts`):

- **Werklijsten**: de vijf lijsten met per regel wat er ontbreekt, of "niets ontbreekt".
- **Deze week**: wat een account sinds maandag 00:00 Nederlandse tijd aanpaste, uit het beheerlog, per soort en zonder namen.
  De regels van de import tellen niet mee, en twee keer opslaan van één wedstrijd telt één keer.
  Een nieuwe actie in het logboek krijgt een soort in `kindOfAction`, anders faalt de typecheck.
- **Per seizoen**: elk seizoen sinds 1990/91, het nieuwste boven, met de volledigheid van de selectie (`weinig` en `onbekend` zijn "Deels") en het aantal wedstrijden zonder uitslag, opstelling, doelpunten, kaarten, toeschouwers en scheidsrechter.
  Kaarten zijn de gespeelde wedstrijden zonder wedstrijdgegevens en zonder kaarten van Wikipedia (`match_unrecorded_cards`).
  Een getal leidt naar de pagina van het seizoen met die ene kolom, die precies zoveel wedstrijden toont.
  Op een telefoon is het seizoen kort ("26/27") en is elke kolomkop kort, met de legenda boven de tabel.

`/beheer/wedstrijden/kwaliteit` (`src/app/beheer/wedstrijden/kwaliteit`, onder Wedstrijden sinds #1304) is alleen voor de eigenaar en de redacteuren: een auteur krijgt "niet gevonden".
De adressen staan als constanten in `src/beheer/quality.ts` (`matchQualityPath`), `quality-table.ts` (`seasonTablePath`) en `formations.ts` (`unusualFormationsPath`); `playerQualityPath` (`quality.ts`) is het begin van de kwaliteit van spelers en personen (#1305), en `clubCountryListPath` (`club-country.ts`) is die van de clubs zonder land (#1306).
De zijbalk van de lijst van wedstrijden heeft een link naar deze pagina, en Voetbal › Gegevens heeft een link erheen met het aantal ontbrekende gegevens.
De link terug naar Gegevens staat boven de titel, en onder de inleiding staat de link "Afwijkende formaties".
De pagina toont een tabel met een rij per seizoen sinds 1990/91, het nieuwste bovenaan, en een kolom voor elk deel van een wedstrijd (#1163): Uitslag, Aftrap, Doelpunten, Opstelling, Plaatsen, Gegevens, Details, Stadion en Wacht.
Plaatsen (P) is een `!` bij een gespeelde wedstrijd met gegevens die de redactie niet opsloeg en waarvan de plaatsen een schatting zijn: gegevens van TheStatsAPI (`recordPlacesUnknown`) of een formatie die uit het archief van de Fansite is afgeleid (`recordFormationDerived`) (#2201).
De link leidt naar de wedstrijdgegevens, die dan de melding "Plaatsen nakijken" tonen; opslaan haalt het teken en de melding weg, ook als de redactie niets verandert.
Stadion (S) is een `?` bij een gespeelde wedstrijd zonder stadion (#1307): de import was er niet zeker van, of de wedstrijd is neutraal, en de redactie koos er nog geen.
Het stadion telt dus niet meer mee in Details, dat alleen het aantal toeschouwers en de scheidsrechter telt.
De link in de kolom leidt naar het deel Details van de wedstrijd, waar de keuzelijst Stadion staat.
`readMatchGaps` in `src/beheer/quality-table.ts` bepaalt per wedstrijd wat er ontbreekt, en `countGapsBySeason` telt per seizoen de wedstrijden waaraan in een kolom iets ontbreekt.
Een getal in de tabel is een link naar het seizoen met die kolom gekozen; een leeg vak is compleet.
Op een telefoon is de kop van een kolom een letter (`abbreviation` van `DataTable`), en een regel boven de tabel zegt wat de letters en de tekens betekenen.

`/beheer/wedstrijden/kwaliteit/<seizoen>` (`src/app/beheer/wedstrijden/kwaliteit/[seizoen]/page.tsx`) toont de wedstrijden van het seizoen met ontbrekende gegevens, de oudste eerst, in een kaart per competitie.
Wachten er verschillen in spelerscijfers of spelersgegevens, dan staan de links daarheen op één rij onder "Vorig seizoen · Volgend seizoen".
Een vak toont een getal (zoveel ontbreekt), `?` (het hele deel ontbreekt), `…` (de wedstrijdgegevens zijn niet af) of `!` (de plaatsen zijn na te kijken), als `DataTable.Mark`, een link naar het deel van de wedstrijd of naar de wedstrijdgegevens.
`?kolom=<kolom>` houdt alleen de wedstrijden over die in die kolom gegevens missen.
`?kolom=kaarten`, `toeschouwers` en `scheidsrechter` houden de wedstrijden over die dat ene ding missen (`matchLacks`, #3061).
De link naar een deel heeft `terug` en `kolom`, zodat het deel de knop "Opslaan en volgende" heeft: die slaat op en opent de volgende wedstrijd die daar iets mist (`nextWithGap`), of keert terug naar de tabel als de kolom compleet is.
Heeft het seizoen geen enkele speler (`seasonHasPlayers`), dan staat dat in een zin boven de tabel, met een link naar `/beheer/spelers?seizoen=<seizoen>`.
De oude werklijsten, zoals `/beheer/kwaliteit/<seizoen>/zonder-doelpunten`, en de oude adressen onder `/beheer/kwaliteit` sturen niet meer door (#1304, #1306).
De tellingen van de doelpunten en de wedstrijdgegevens zijn die van `readSeasonCoverage`; `src/beheer/quality.test.ts` houdt ze daaraan.
Een adres zonder seizoen sinds 1990/91 geeft "niet gevonden".

`/beheer/stadions/kwaliteit` (`src/app/beheer/stadions/kwaliteit`, `stadiumQualityPath` in `quality.ts`) is alleen voor de eigenaar en de redacteuren: wat de stadions en de clubs nog missen (#1307).
De link terug gaat naar Gegevens, net als die van de clubs zonder land (#3061).
Een link "Wat ontbreekt" staat in de kaart "Andere lijsten" op Stadions, en Voetbal › Gegevens telt de ontbrekende gegevens.
Elk van de vier soorten heeft een warme kaart met een lijst van links naar het scherm van het stadion of de club: stadions zonder Wikidata-nummer, zonder coördinaten, zonder adres (straat en postcode), en clubs zonder thuisveld.
Een club mist een thuisveld als hij thuis speelde tegen ons en geen thuisveld heeft, of zijn eerste thuisveld begon na zijn eerste thuiswedstrijd; de thuisvelden van sc Heerenveen tellen niet.
`readStadiumGaps` in `src/beheer/stadium-quality.ts` leest de vier lijsten.

Verschillen de doelpunten van een speler in de selectietabel van die in de wedstrijden of de wedstrijdgegevens, dan heeft de pagina van het seizoen een koppeling "spelerscijfers verschillen" (#974).
Ze leidt naar `/beheer/spelers/kwaliteit/spelerscijfers/<seizoen>` (`src/app/beheer/spelers/kwaliteit/spelerscijfers/[seizoen]`, onder Spelers sinds #1305, met het seizoen achter de naam van de lijst, zodat een seizoen en een vaste naam nooit op één niveau staan), met per verschil de speler, de competitie en de twee aantallen.
Elk verschil heeft een formulier met een reden (die mag leeg) en twee knoppen: het andere aantal overnemen, of de selectietabel houden (`submitStatDifference` in `src/app/beheer/spelers/kwaliteit/actions.ts`).
Het besluit staat in het logboek als `player.stats-take-over` of `player.stats-keep`.

Leest de import voor een speler iets anders dan de redactie invulde, dan heeft de pagina van het seizoen een koppeling "spelersgegevens verschillen" (#1022).
Ze leidt naar `/beheer/spelers/kwaliteit/spelersgegevens/<seizoen>` (`src/app/beheer/spelers/kwaliteit/spelersgegevens/[seizoen]`), met per afwijking de speler, het veld, de waarde van de redactie en die van de import.
Elke afwijking heeft een formulier met een reden (die mag leeg) en twee knoppen: de import overnemen, of de redactie houden (`submitFieldDifference` in `src/app/beheer/spelers/kwaliteit/actions.ts`).
Het besluit staat in het logboek als `player.field-take-over` of `player.field-keep`.
Heeft een andere speler van het seizoen de naam of de pagina van de import al, dan verandert er niets en zegt de pagina dat.

De tabel van de personen, `/beheer/spelers/kwaliteit/personen` (#1165), staat onder Spelers sinds #1305 (`src/app/beheer/spelers/kwaliteit`) en is te bereiken vanuit de kaart "Andere lijsten" onder de lijst van spelers (#2424); de tabel en "Namen die op elkaar lijken" hebben een link terug naar Gegevens (#3061).
De schakelaar tussen de wedstrijden en de personen is weg (#1304), en de oude adressen onder `/beheer/kwaliteit` sturen niet meer door.
Het scherm Kwaliteit is weg uit de balk en de startpagina (#1306).
`/beheer/spelers/kwaliteit` zelf is geen pagina.

`/beheer/spelers/kwaliteit/leeftijd` (`ageQualityPath` in `person-table.ts`, #2396) is de lijst "Leeftijd die niet kan", met een link in de kaart "Andere lijsten" bij de tabel van de personen; alleen de eigenaar en de redacteuren komen erin.
Ze toont van beide kanten de opstellingen en doelpunten waarvan de persoon op de wedstrijddag jonger dan 15 of 41 of ouder is (`listImpossibleAges` in `@fansite/db/impossible-ages`), de nieuwste wedstrijd eerst, één regel per persoon en wedstrijd.
Een koppeling die de redactie koos, staat er niet in, en de lijst verandert niets.
De naam leidt naar het scherm van de tegenstander, met de keuze voor die speler al open, of naar onze speler van dat seizoen.

`/beheer/spelers/kwaliteit/rugnummers` (`shirtNumberQualityPath` in `person-table.ts`, #2402) is de lijst "Rugnummers die ontbreken", met een link in de kaart "Andere lijsten"; alleen de eigenaar en de redacteuren komen erin.
Wie niet heeft meegedaan aan een seizoen, blijft weg uit de lijst en uit de telling (#2411): een speler uit de selectie die in geen opstelling staat, geen doelpunt heeft en geen wedstrijden of doelpunten in de cijfers van de selectietabel (`tookPart` in `@fansite/db/took-part`).
Een seizoen doet mee als minstens de helft van de overige spelers een rugnummer heeft, ook wie uit de selectie is en wel meedeed (`listMissingShirtNumbers` in `src/beheer/shirt-numbers.ts`, een query).
Ze toont per seizoen, het nieuwste bovenaan, het aantal en de spelers zonder nummer; een seizoen waarin niets ontbreekt, staat er niet in.
De naam leidt naar het deel Rugnummers van het profiel, met de weg terug naar de lijst, of zonder profiel naar de speler in dat seizoen.
De lijst verandert niets.

`/beheer/spelers/kwaliteit/schrijfwijzen` (`spellingQualityPath` in `person-table.ts`, #2399) is de lijst "Schrijfwijzen om na te kijken", met een link in de kaart "Andere lijsten"; alleen de eigenaar en de redacteuren komen erin.
Ze heeft elke combinatie van een naam van een bron en een profiel, uit alle opstellingen en doelpunten, waarvan de naam nog geen naam of schrijfwijze van het profiel is en er wel een kan zijn.
Per regel staan de naam, het profiel met wat naamgenoten onderscheidt, de clubs en de knop "Bewaar ‘<naam>’ als schrijfwijze van <profiel>".
Na het bewaren zegt een melding wat er gebeurd is, en de regel is weg.
Een regel die je niet bewaart, blijft staan en doet niets.

`/beheer/clubs/kwaliteit` (`src/app/beheer/clubs/kwaliteit`, `clubCountryListPath`) toont de clubs zonder land (#1265), die van de wedstrijden in Europa eerst, met een link in de kaart "Andere lijsten" op de lijst van clubs en op Voetbal › Gegevens.
`kwaliteit` is een vaste naam naast het deel van een club, en een club heet nooit zo.
Een keuze bewaart `submitClubCountryFromList` (`actions.ts` ernaast).
Voetbal › Gegevens telt de ontbrekende gegevens van personen; de startpagina noemt in Te doen de spelerscijfers en spelersgegevens die op een besluit wachten.
Naast de tabel staat de kaart "Andere lijsten" (`OtherListsCard.tsx`, #2415), op een telefoon erboven: de andere lijsten van de personen, elk met een regel die zegt wat er wacht.
De aantallen komen uit dezelfde functies als de lijsten, na elkaar en in een vast aantal queries.
Bij de namen tellen de groepen van beide lijsten samen, en groepen met een persoon gemeen tellen één keer (`countNameGroups` in `src/beheer/namesakes.ts`).
De tabel heeft een rij per letter van de achternaam zonder voorvoegsel, zoals de lijst van alle spelers (`letterOf`), en een kolom per gegeven: Naam (geen voornaam), Wikipedia, Geboren, Land en Linie.
Een getal leidt naar de letter, `/beheer/spelers/kwaliteit/personen/<letter>` (`overig` voor een naam zonder letter), met `?kolom=` voor één kolom.
Daar staat een rij per persoon met ontbrekende gegevens; een `?` leidt naar het deel van zijn formulier, met "Opslaan en volgende" binnen de letter en de kolom (`src/beheer/person-table.ts`).
Onder de rij letters staan op één rij de links "Linie en land" en "Namen die op elkaar lijken".
`/beheer/spelers/kwaliteit/namen` toont de personen die op elkaar lijken en wat de lijst van spelers van Wikipedia over onze namen zegt.
`/beheer/wedstrijden/kwaliteit/formaties` toont per seizoen de wedstrijden waarvan de formatie van ons niet 4-3-3 of 4-2-3-1 is (`usualFormations` in `src/beheer/formations.ts`, #1191), met een link naar de wedstrijdgegevens.
De link naar die pagina staat boven de tabel van de wedstrijden.
`/beheer/spelers/kwaliteit/plaatsen` toont per speler met minstens 10 wedstrijden in een 4-3-3 op welke plaats van zijn rij hij het vaakst stond en in hoeveel procent van die wedstrijden (`src/beheer/usual-slots.ts`, #1193).
De plaats komt uit de volgorde van de opstelling; er verandert niets in de gegevens.
De rij "Linie en land" van de kaart leidt naar `/beheer/spelers/kwaliteit/personen/snel` (`src/app/beheer/spelers/kwaliteit/personen/snel`, #1053).
Die pagina heeft twee lijsten, `?lijst=land` voor de tweede, elk in delen van 50 (`?deel=2`), de personen van de nieuwste seizoenen eerst.
Een rij toont de naam, het eerste en het laatste seizoen en een link naar het artikel op Wikipedia.
Voor de linie heeft ze vier knoppen, voor het land een keuzelijst met eerst de landen die onze personen al hebben, en een knop.
De lijst is een onderdeel in de browser (`PersonWorkList.tsx`): een keuze slaat alleen die rij op (`submitPersonFact` in `actions.ts`), haalt haar uit de lijst en laat de andere rijen staan.
Een regel boven de lijst zegt wat er is opgeslagen en hoeveel er nog zijn, en "Sla over" zet een persoon onderaan tot de pagina opnieuw laadt.
`choosePersonFact` in `src/beheer/person-facts.ts` zet de waarde met de bron `manual`, die geen import vervangt, en schrijft `person.edit` in het logboek, in één transactie.
Heeft de persoon de waarde intussen al, dan verandert er niets en staat dat als fout bij de rij.

Een ontbrekend gegeven dat niemand kan vullen (een persoon zonder Wikipedia-pagina of zonder bekende geboortedatum) markeert de redactie in het formulier van de persoon met het vakje "Niet beschikbaar" onder het lege veld (#1308).
Het gegeven is dan uit de tabel en staat op `/beheer/spelers/kwaliteit/niet-beschikbaar` (`unavailablePath`, #2415; alleen de eigenaar en de redacteuren komen erin).
Die pagina heeft een kaart "Gemarkeerd" met per rij de persoon, het veld en de dag van de laatste controle, de langst niet gecontroleerde bovenaan, en de knoppen "Nog steeds niet" en "Weghalen" (`UnavailableCard.tsx` en `marks-actions.ts`).
De namen van de knoppen voor een schermlezer noemen het veld en de persoon.
De tabel (`readPersonGaps`) negeert een markering op een veld met een waarde, de import haalt een markering weg als hij het feit vindt, en elke wijziging staat in `audit_log` als `gap.mark`, `gap.renew` of `gap.unmark`.
De knoppen en velden van de lijst zijn 44 pixels hoog, ook al is het beheer compact: de kaarten zetten het token `--hf-size-control` terug.

Op de pagina van een wedstrijd staat een wachtend verschil als een kaart met een tabel van wat verschilt (`src/beheer/DifferenceTable.tsx`).
De rijen zijn die van de mail (`conflictRows` uit `@fansite/db/conflict-rows`), met bij de doelpunten en de details de volledige regels eronder.
Is een verschil niet in delen te splitsen, zoals een verschil dat al wachtte, dan staat er één rij met de twee volledige waarden en niets eronder (#2868).
De bewaarde doelpunten van de Fansite zijn geen verschil met Wikipedia en staan als twee volledige regels.
Bij een verschil tussen twee bronnen heten de kolommen naar de bronnen (`differenceWords` in `src/beheer/difference-words.ts`).
De kaart zegt dat de import hier niets vanzelf overneemt, en de knoppen noemen de bron die je overneemt of houdt.

Op `/beheer/spelers/kwaliteit/namen` staan de personen die op elkaar lijken: personen met dezelfde titel op Wikipedia, op accenten, hoofdletters, streepjes, spaties en apostroffen na (`similarPersons` in `@fansite/db/persons`).
De import waarschuwt voor dezelfde groepen en voegt ze niet samen.
Een groep uit de lijst `personsWhoDiffer` staat er niet: dat zijn twee mensen, zoals Jordy Bruijn en Jordy Buijs.

### De pagina van een mail over twijfelgevallen

`/beheer/berichten/mail/<nummer>` (`src/app/beheer/berichten/mail`) toont de regels van één mail die de importer stuurde (#2091, zie _De mail over twijfelgevallen_ in de [README van de importer](../importer/README.md)).
Hij is voor de eigenaar en de redacteuren: een auteur krijgt "niet gevonden".
Ook het nummer van een moment waarop er niets te mailen was, geeft "niet gevonden" (#2167).

- Per regel staan er de kop als link naar de bron, de bronnen, de tijd en de stand: open, op de site of niet geplaatst, met wie dat deed en wanneer.
  De link naar één regel heeft een anker, `#regel-<nummer van het bericht>`.
- Een link openen verandert niets.
  Elke knop is een formulier met een serveractie, dus de pagina werkt zonder JavaScript.
- "Op de site zetten" doet wat die knop in Berichten doet.
  "Niet plaatsen" verbergt het bericht met de vaste reden "Niet over de club".
  "Alles op de site zetten" en "Alles niet plaatsen" doen alleen de open regels van deze mail, en de melding zegt hoeveel er zijn overgeslagen.
  "Herstellen" draait een goedkeuring of "Niet plaatsen" terug.
- Een verhaal dat een redacteur in Berichten verborg (`hidden_stories`), komt alleen terug met "Toon weer" daar (#2157).
  Een regel met alleen berichten van zulke verhalen heeft geen knoppen, staat op "niet geplaatst" en zegt voor elk van die verhalen wanneer, door wie en waarom het is verborgen (#2167).
  Heeft een regel ook berichten van een ander verhaal, dan gaan de kop, de link, de stand en de knoppen alleen over die.
- De acties veranderen alleen berichten die volgens `doubtful_mail_items` in de mail stonden, wat het formulier ook meestuurt (`src/beheer/doubtful-mail.ts`).
  Twee beslissingen over dezelfde mail gaan na elkaar.
  Een beslissing vergrendelt eerst alle verborgen verhalen en dan pas de berichten, zoals "Verberg", dus ook die twee gaan na elkaar.
- Wie niet ingelogd is, gaat naar `/beheer/inloggen?twijfel=<nummer>` en komt na het inloggen met de link of de code op de pagina van die mail.
  Alleen een heel getal gaat mee (`src/beheer/login-return.ts`), en de server maakt er het adres van.

### De beheertests in de browser

De inloglink is een mail, en een browsertest heeft geen mailbox.
`e2e/admin.ts` zet daarom vóór de eerste test een eigenaar, een redacteur en een auteur met elk een sessie in de database van de controle, zoals `startSession` dat doet, en geeft de browser het cookie (`adminCookie(host, rol)`); `e2e/pages.spec.ts`, `e2e/admin.spec.ts` en `e2e/writing.spec.ts` loggen zo in.
De tokens zijn voor elke run nieuw, staan alleen in het geheugen van de controle en in de omgeving van haar processen, en de accounts, de sessies, de logregels, de artikelen die een test schreef en de verzonnen berichten gaan er na afloop weer uit.
De opzet weigert elke database die niet op deze computer staat (`127.0.0.1`, `::1` of `localhost`), dus ze kan nooit schrijven in de database van acceptatie of productie.
De site zelf kent geen route, omgevingsvariabele of token om zo in te loggen, en `e2e/` zit niet in de build.
`relevance.spec.ts` zet een verzonnen twijfelgeval op de site en haalt het weer terug.
`admin.ts` zet ook drie verzonnen berichten voor Lezerspost klaar.
`admin.spec.ts` verbergt en toont een verzonnen bericht van de uitgezette testbron, met en zonder JavaScript, en toetst de staten met axe.
Het beslist ook zonder JavaScript en met het toetsenbord op de pagina van een verzonnen mail over twijfelgevallen.
`writing.spec.ts` schrijft met de editor, bekijkt, publiceert, wijzigt en trekt een verzonnen artikel in, en leest het gepubliceerde artikel ook zonder JavaScript.
Omdat het een artikel publiceert dat de kaart op de homepage kan worden, draait het als eigen project (`chromium-writing`) nadat alle andere controles klaar zijn.

## De foutpagina

Een pagina die door een fout op de server niet lukt, toont `Er ging iets mis` in de paginaopbouw (`src/ServerError.tsx`).
Next.js 16 kan niet allebei: een pagina die gooit, geeft een 500 met een lege `body`, en de tekst van `app/error.tsx` komt pas nadat de browser JavaScript heeft uitgevoerd.
Daarom vangt een pagina die een fout verwacht, hem zelf op en toont `ServerError` in de HTML, zoals `/bronnen` doet.
Dat antwoord is een 200, met `noindex` in de HTML, zodat zoekmachines de pagina niet bewaren.
Een fout die niemand opvangt, valt terug op `app/error.tsx`, met dezelfde tekst en een 500, maar alleen met JavaScript.
Een nieuwe pagina die de database leest, doet wat `src/app/bronnen/page.tsx` doet: de query vangen, de reden loggen met `reasonOf`, en `ServerError` tonen, met `robots: { index: false }` in de metadata.
De beslissing en de alternatieven staan in `docs/beslissingen/site/`.

## Content Security Policy

Elk antwoord krijgt de header `Content-Security-Policy` (zie `src/proxy.ts`).
Een pagina laadt alleen iets van onze eigen server: geen scripts, stijlen, lettertypes, afbeeldingen of frames van een ander domein.
Inline scripts en stijlen mogen wel, omdat Next.js ze nodig heeft.
Een andere site mag geen pagina van ons in een frame zetten (`frame-ancestors 'none'`), omdat het beheer een inlog heeft en een pagina in een frame kan dienen voor clickjacking.
Elk antwoord heeft daarom ook `X-Frame-Options: DENY`, voor browsers die `frame-ancestors` niet kennen, en `Cross-Origin-Opener-Policy: same-origin`, dat onze pagina's scheidt van vensters van andere sites.
De site toont zelf geen frames en opent geen vensters met een opener, dus niets breekt.
`src/proxy.test.ts` en de rooktest controleren de drie op een pagina, een bestand onder `/_next`, de 404 en een pagina van het beheer.

## Bezoekers tellen met GoatCounter

Zijn `GOATCOUNTER_URL` en `GOATCOUNTER_TOKEN` gezet, dan laadt elke pagina `public/stats.js`.
Het script stuurt bij het laden één bericht naar `POST /stats` (`src/app/stats/route.ts`), met het pad, de titel, de vorige pagina en de breedte van het scherm.
`src/stats.ts` controleert dat bericht, begrenst het en geeft het door aan GoatCounter.
Zonder de twee instellingen staat het script niet in de pagina en doet de route niets, dus lokaal en in CI gaat er niets de deur uit.

- Niet geteld: het beheer, de persoonlijke pagina's van Fans (`src/stats-paths.ts`), de foutpagina, "niet gevonden" en een bezoeker met Do Not Track of Global Privacy Control.
- De tests draaien tegen een nep-GoatCounter: `src/stats.test.ts` voor de route en `e2e/stats.spec.ts` in de browser.
  Die laatste start een eigen kopie van de site met `SITE_ENV=local`, omdat alleen daar een adres met `http` mag.
- Hoe je het op de host aanzet, staat in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md) (_Bezoekers tellen_).

## Zoekmachines

De omgevingsvariabele `SITE_ENV` bepaalt of zoekmachines de site mogen indexeren.
Alleen `production` mag.
Bij `local` en `acceptance` krijgt elk antwoord de header `X-Robots-Tag: noindex, nofollow`.
`/robots.txt` weigert daar alleen `/beheer` en noemt geen sitemap: een zoekmachine moet een pagina kunnen ophalen om de header te zien.
Op `production` doet `NOINDEX=on` hetzelfde; dat is niet gezet, dus zoekmachines vinden de site (zie [`docs/productie.md`](../../docs/productie.md)).
Het beheer (`/beheer`) krijgt die header op elke omgeving, ook op `production`, en `/robots.txt` weigert `/beheer` overal.
De site leest `SITE_ENV` als de server draait, dus dezelfde build kan naar elke omgeving.
Zonder geldige `SITE_ENV` start de server niet.

Op `production` verwijst `/robots.txt` naar `/sitemap.xml`.
De sitemap, de canonieke URL's en de Open Graph-tags beginnen met het adres van de omgeving (`originOf()` in `src/env.ts`).
Een pagina die een zoekmachine mag vinden, staat met zijn beschrijving in `src/pages.ts`, en haalt zijn metadata uit `pageMetadata()` in `src/metadata.ts`.
Het nieuws van gekozen bronnen en een volgende pagina van het nieuws krijgen een eigen beschrijving (`archiveDescription` in `src/archive-query.ts`).
De beschrijving van een wedstrijd met volledige wedstrijdgegevens noemt alleen wat op de pagina staat.
De spellen Foarsizzing, Útblinker en Fjouwer zijn `noindex`, maar hebben wel een beschrijving en deelgegevens (`gameMetadata`).
De opmerkingen bij de opstelling over wat we niet weten, staan in een `span` met `data-nosnippet`, zodat ze niet het fragment in de zoekresultaten worden.
Zo'n pagina rendert bij elk verzoek (`dynamic = 'force-dynamic'`), omdat een statische pagina het adres van de build zou bewaren.
Een nieuwe pagina komt in de lijst, of in de uitzonderingen van `src/app/sitemap.test.ts`: die test faalt anders.
De afbeelding bij het delen van links is `public/share-image.png`, het schild van de site (een spelers- en een wedstrijdpagina hebben een eigen afbeelding, zie _Deelafbeeldingen_).
`pnpm --filter site share-image` maakt hem opnieuw met Playwright; we doen dat alleen als het logo verandert.

Hoe de acceptatieomgeving op de hosting staat, staat in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md).

## De poort van acceptatie

Met `SITE_ENV=acceptance` is de site alleen voor de redactie (`isGated()` in `src/env.ts`).
De proxy (`src/proxy.ts`) toont wie geen toegang heeft op hetzelfde adres de pagina `/toegang`, met status 403.
Alleen de adressen in `src/beheer/access.ts` zijn open, dus een nieuwe pagina of route is vanzelf dicht.
Na het inloggen op het beheer krijgt de redacteur de cookie `toegang` voor de hele site.
`/gezondheid` is de controle na de deploy.
`ACCESS_GATE=off` zet de poort uit en is alleen voor tests.
Lokaal en op `production` verandert er niets.
Wat de redactie en de eigenaar daarvan merken, staat in [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md) (_De poort_).

## Het hoofdstuk Fans

Het hoofdstuk Fans staat op elke omgeving aan: er is geen instelling per onderdeel.
De lay-out rekent per verzoek (`connection()`), dus geen pagina wordt tijdens de build gemaakt.
Het hoofdmenu (`src/SiteNavigation.tsx`) zet Fans tussen Spelers en Forum, met de spellen uit `src/fans-paths.ts` in de balk eronder.
De pagina's van het account hebben die balk niet.

De pagina's onder `/fans` hebben geen balk "Op deze pagina:", ook niet vanaf vijf kaarten (#2972); `src/fans-without-shortcuts.test.ts` faalt als er een terugkomt.
Naast een spel zet `GameSide` (`src/fans/GameLayout.tsx`) de kaarten in een vaste volgorde.
Een kaart in `everyone` staat er met en zonder login, vóór "Spelregels": alleen de Útblinker heeft die.

### De herinnering voor de Foarsizzing

Een stap van de import (`sendReminders` in `packages/db/src/send-reminders.ts`) mailt elke run, dus elk kwartier, supporters met de herinnering aan.
Hij stuurt de dag voor de aftrap van elke open wedstrijd (`upcoming` van `predictionMatches`) een bericht, als het formulier daarvan open staat, vanaf het Nederlandse uur `FANS_REMINDER_HOUR` (standaard 9).
Liggen twee open wedstrijden op dezelfde dag, dan krijgt een supporter twee berichten.
Een run stuurt hoogstens `FANS_REMINDER_LIMIT` berichten (standaard 100), voor alle wedstrijden samen en de vroegste aftrap eerst.
Bij de limiet krijgt de redactie één mail, en de rest volgt bij de volgende runs.
`FANS_REMINDER_SECRET` (minstens 32 tekens, voor elke omgeving een andere) ondertekent de link in het bericht; zonder die variabele stuurt de stap niets en zegt het logboek het.
De link opent `/fans/herinnering/uitzetten`, een pagina met een knop die de herinnering uitzet zonder in te loggen.
`supporter_reminders` bewaart per fan en wedstrijd dat het bericht is verstuurd, zonder adres of naam.
De stap maakt de rij vlak voor het bericht uitgaat en haalt hem weg als het versturen mislukt, zodat een mislukt bericht bij de volgende run opnieuw wordt geprobeerd.

### De pagina Fans

`/fans` (`app/fans/page.tsx`) is de start van het hoofdstuk (#1646).
De pagina is om in één oogopslag te zien of je bij bent met alle spellen (#2271).
Een bezoeker krijgt eerst de kaart om in te loggen, over de hele breedte, en daaronder per spel een rij: links de kaart van het spel en rechts de kaart "In cijfers" met de cijfers van het spel (`logged-out-games.tsx`, met de cijfers uit `src/fans/game-figures.ts`).
Vóór de eerste wedstrijd van 2027 zegt de kaart van Útblinker dat het spel na de winterstop begint, met dezelfde zin als voor een supporter (`beforeStartText`).
Een fan die is ingelogd, krijgt één raster van even hoge statuskaarten (`GameStatusCard` uit het designsysteem), in de volgorde Foarsizzing, Útblinker, Fjouwer, Fankwis en, als halve kaart, Fan ’e tribune (`app/fans/tribune-card.ts`, #2275).
Elke kaart heeft rechtsboven een Tag met de stand van het spel, en zegt wat je moet doen of wat je deed.
Alleen Fan ’e tribune heeft geen Tag.
Onderaan elke statuskaart staat een balk in de kleur van het spel met een link naar de pagina van het spel (`Card.Strip`, #2314), welke Tag de kaart ook heeft, en ook voor een bezoeker.
De link is geen knop: een stap die alleen naar een pagina gaat, is een link.
Fan ’e tribune heeft er twee in de balk, "Schrijf een stukje" en "Je stukjes".
Foarsizzing en Fjouwer zeggen er ook de punten van de vorige ronde bij.
Er staat geen stand op de pagina.
Vanaf 52 rem staat de pagina in twee gelijke kolommen, zoals Wedstrijden (#1948), en op een telefoon in één kolom, in dezelfde volgorde.
De kop, de intro en de meldingen staan over de hele breedte, en de link naar wat we bewaren (Privacy) onder de kaarten.
Elke kaart staat in een eigen cel van het raster, en de kaarten staan in rijen van twee, in hun volgorde.
Bij een oneven aantal staat de laatste kaart links en blijft de rechterhelft van die rij leeg.
Elk spel heeft een lezer die zegt wat er op zijn kaart staat: `read-game-cards.ts` en `uitblinker-card.ts`.
Of de Foarsizzing en Fjouwer open zijn, zegt `readOpenGame` (`src/fans/open-games.ts`), dezelfde regel als op de homepage en Wedstrijden.
De Tag zegt "Open tot zaterdag 16:45" (met het moment waarop het spel sluit), "Nog te doen", "Klaar", "Gesloten" of "Nog niet open".
Een geblokkeerd account krijgt alleen de link naar de pagina van het spel en niets van zichzelf.
Kan een spel niet gelezen worden, dan ontbreekt alleen die kaart (bij een bezoeker alleen de kaart "In cijfers"), en het logboek zegt waarom.
De pagina komt nooit in een cache.

### Inloggen op een pagina van een spel

Fans, Foarsizzing, Fjouwer, Útblinker en Fankwis hebben voor een bezoeker het formulier om in te loggen (`app/fans/inloggen/PageLogIn.tsx`, #1660), alleen waar je ook mee kunt doen.
Het is overal dezelfde kaart, `LogInCard` uit het designsysteem, los op een pagina en in de kaart van een spel.
De pagina Inloggen (`/fans/inloggen`) toont dezelfde kaart.
De velden staan in `LogInFields` (`LogInForm.tsx`), met dezelfde actie (`actions.ts`), en na het inloggen kom je terug op de pagina waar het formulier stond.
De kaarten "Voorspel de volgende wedstrijd" en "Voorspel alvast de wedstrijden daarna" zetten "Open tot …" aan het eind van de regel met de competitie en de ronde (`tag` van `Match`).
De Foarsizzing heeft een kaart voor elk van de drie komende wedstrijden, dus een formulier per kaart voor een fan; een bezoeker ziet alleen de eerste kaart.
`idPrefix` geeft elk formulier de ids van zijn kaart, zoals `wedstrijd-12-e-mail`.
Wat de spellen verder delen, staat in `src/fans/GameCards.tsx`: de wedstrijdregel, de kaart "Stand" met haar tabel, de kaart zonder wedstrijd, en voor de zijkolom `GameLayout.tsx` en de kaarten "Spelregels", "Vorige ronde", "Je punten" en "In cijfers".
Wat een fan voorspelde, staat op `/fans/foarsizzing/je-voorspellingen` (#2272): een blok per wedstrijd met een uitslag, met Rust en Eind als twee regels en de uitkomst van `outcomeOf` (`src/fans/prediction-words.ts`) als teken en woord (`PredictionOutcomes` in het designsysteem).
De pagina toont dit seizoen en met `?alle=ja` alle seizoenen, en stuurt een bezoeker naar het inloggen.

### De Útblinker

`/fans/utblinker` (`app/fans/utblinker`) laat een fan de spelers en de trainer van de laatste wedstrijd een cijfer van 3 tot 9½ geven.
Een cijfer is een heel cijfer van 3 tot 9, met of zonder +½: het formulier stuurt twee velden, `cijfer-<id>` en `half-<id>`, en voor de trainer `cijfer-trainer` en `half-trainer` (#1956).
De regels van het venster staan op één plek, `packages/db/src/rating-window.ts`: welke wedstrijd, wie in de lijst staat (minstens 30 minuten volgens de wedstrijdgegevens, `ratingMinimumMinutes`), wanneer het venster sluit en het opslaan, dat het sluitmoment in de `INSERT` nog eens met de klok van de database controleert.
De pagina en de actie roepen alleen `src/fans/rating.ts` aan, en het formulier (`RatingForm.tsx`) is een gewone `POST` die zonder JavaScript werkt.
Iedereen ziet in de zijkolom de kaart "Uitblinkers" (`EarlierWinnersCard`), een tabel met de uitblinker van elke wedstrijd van het seizoen en de link "Útblinker van het jaar" (#1661 en #2683).
Zonder wedstrijd om cijfers over te geven gaat de kaart over het lopende seizoen.
Daaronder staat de kaart "Hoogste cijfers" (`src/fans/HighestGradesCard.tsx`), die ook boven de kaarten per seizoen op `/fans/utblinker/van-het-jaar` staat (#2683).
Onder de naam staat de wedstrijd en daarachter de datum (#2722).
Ze toont de vijf hoogste gemiddelde cijfers van één wedstrijd ooit, uit het archief en uit het spel, van spelers en hoofdtrainers met minstens vijf cijfers (`src/fans/highest-grades.ts`, één minuut in het geheugen).
Bij een gelijk gemiddelde gaat wie meer cijfers heeft voor, en wie ook dan gelijk staat, deelt de plaats, ook op de vijfde.
Zonder cijfers die meetellen is er geen kaart.
De cijfers staan in `player_ratings`, per fan en verschijning in de wedstrijdgegevens.
De hoofdtrainer van de wedstrijd (`findRatingCoach`, uit `staff`) krijgt als laatste groep ook een cijfer, in `coach_ratings`, en alleen als één persoon de dag zeker had.
Een stap van de import (`closeRatingWindows`) zet de gemiddelden na het sluiten in `match_player_ratings` en `match_coach_ratings` met de bron `fans`.
De cijfers van een geblokkeerd account tellen niet mee in de gemiddelden van de spelers en de trainer.
Blokkeren en vrijgeven rekenen de gemiddelden van de gesloten vensters opnieuw uit (`recountRatingsOf`), en `closeAccount` bewaart de markering `blocked` bij de cijfers in `player_ratings` en `coach_ratings` van een geblokkeerd account dat wordt opgeheven.
In de tabel met gemiddelden op de pagina van het spel (`RatingsTable` in `src/MatchRatingsCard.tsx`) staat het gemiddelde van de trainer als laatste regel, als rij Totaal, ook bij oude wedstrijden.
Op de pagina van een wedstrijd zijn de kaarten kort (#2891 en #2925): de Útblinker met het teken in de kleine vorm en daaronder de twee na de uitblinker met hun gemiddelde (`ShortRatings`), en Foarsizzing met de drie meest voorspelde eindstanden en de uitslag (`folded` van `PredictionCrowd`).
Een knop (`ShowAll`) zet de rest onder die regels in dezelfde lijst, met "anders" als laatste, en bij Foarsizzing na een nieuwe wedstrijd ook de drie kerngetallen.
In de lijst van de Útblinker staat de trainer in de rangorde tussen de spelers, als "`<naam>` (trainer)", na een speler met hetzelfde gemiddelde en evenveel cijfers.
Is er niets meer te tonen, dan is er geen knop.
De trainer kan de uitblinker van een wedstrijd worden (`uitblinkerOf` in `src/fans/match-ratings.ts`, #2682): dan krijgt hij het teken en staat zijn naam als "`<naam>` (trainer)".
De Útblinker van het jaar en de seizoencijfers zijn van spelers alleen.
Op Spelers › Speeltijd toont de kaart "Cijfers van de fans" (`SeasonRankingCard`) de stand van het seizoen van de pagina (#1691): in het lopende seizoen zonder speler die telt "Dit seizoen zijn er nog geen cijfers.", in een eerder seizoen "Geen verkiezing in 2007/08".
Ze toont de eerste vijf spelers van de stand, en de knop "Toon alle N spelers" zet de rest in dezelfde tabel (`ShowAll`, #1647 en #1690).
Op `/fans` staat een kaart van het spel (`app/fans/uitblinker-card.ts`, zie _De pagina Fans_) en onder "Alles wat we van je bewaren" de eigen cijfers (`src/fans/rating-data.ts`).
`e2e/fans-rating.spec.ts` zet met `addRatingMatch` (`e2e/admin.ts`) een gespeelde wedstrijd met gegevens in de database, omdat de verzonnen gegevens er geen hebben, en met `coach: true` ook een hoofdtrainer.

### De Fankwis van de maand

`/fans/fankwis` (`app/fans/fankwis`) toont boven het archief de gepubliceerde quiz van de redactie van de lopende maand, in Nederlandse tijd (#1482).
Een bezoeker ziet de inleiding en het formulier om in te loggen (zie _Inloggen op een pagina van een spel_), een geblokkeerd account een uitleg, en een supporter de tien vragen of, na het meedoen, de score.
`src/fans/fantest-entry.ts` leest de quiz zonder goede antwoorden (`loadMonthQuiz`) en bewaart wat een supporter verstuurt (`submitEntry`).

- `submitEntry` vergrendelt de rij van de quiz, controleert de maand en het account, rekent de score uit met `scoreQuiz` en telt `participants` op, in één transactie.
  Een vraag met "alles goed" telt voor elk antwoord.
- Een supporter doet één keer mee per quiz: `quiz_entries` heeft een unieke sleutel op `supporter_id` en `quiz_id`.
- Het formulier stuurt een kenmerk van de vragen mee (`versie`).
  Zijn de vragen intussen gewijzigd, dan wordt er niets bewaard.
- Zolang de maand loopt, staat het goede antwoord in geen enkele respons.
  `app/fans/fankwis/responses.test.tsx` maakt elke respons twee keer, met een andere sleutel en dezelfde score, en eist dat ze gelijk zijn.
- De antwoorden en de score staan onder "Alles wat we van je bewaren" (`src/fans/fantest-data.ts`).
  Bij het opheffen van het account wordt `supporter_id` leeg; van een geblokkeerd account wordt de rij ook als `blocked` gemarkeerd.
- De kopie van acceptatie krijgt `quiz_entries` zonder rijen.

### De stand van de Fankwis op Fans

`/fans/fantest/ranglijst` bestaat niet meer en stuurt blijvend door naar `/fans/fankwis` (`redirects` in `next.config.ts`, #2267).
De kaart van de Fankwis op `/fans` toont nog wel de stand van het lopende jaar, uit dezelfde gegevens.

- `loadMonthScores` in `src/fans/fantest-ranking.ts` leest alles in één query, en `monthScores` onthoudt die vijf minuten.
- De score komt uit de bewaarde antwoorden en niet uit `quiz_entries.score`, zodat "alles goed" ook na het versturen telt.
- De query neemt alleen gepubliceerde quizzen van de redactie van een maand voor de lopende, en alleen supporters met een regel in een ranglijst (`inRankings`).
- `rankingOf` deelt plaatsen bij gelijke totalen en zet de namen binnen een plaats op alfabet.
- `e2e/fantest.ts` zet drie gesloten maanden van 2025 met verzonnen supporters in de database.

### De Fankwis van toen en de gesloten maanden

Onder de quiz van de maand staan op `/fans/fankwis` de maanden die voorbij zijn: het archief van de oude Fansite en de quizzen van de redactie (#1484).
Daarboven staat de uitslag van de laatste gesloten maand van de redactie, en `/fans/fankwis/<jaar>-<maand>` (`app/fans/fankwis/[maand]`) is de pagina van één maand.

- `src/fans/fantest-months.ts` leest de lijst (`loadArchive`) en een quiz (`loadQuiz`).
  Van de redactie neemt de query alleen een gepubliceerde quiz van een maand voor de lopende, in Nederlandse tijd (`closedEditorsQuiz`).
  Zo verlaat het goede antwoord van de lopende maand de server niet; `app/fans/fankwis/responses.test.tsx` loopt ook de maandpagina, de actie en de sitemap na.
- Een maand van de oude Fansite opent als formulier.
  Een maand van de redactie opent met de uitslag (`QuizResult.tsx`), en wie niet meedeed speelt hem met `?spelen=1`.
  Wie meedeed, ziet de eigen antwoorden en score, en niets om te spelen.
- `loadClosedFigures` telt de cijfers van alle gesloten maanden uit de bewaarde antwoorden, in één query, en `closedFigures` onthoudt die vijf minuten.
  Een geblokkeerd account telt niet mee, ook niet als het al is opgeheven.
- Het formulier (`[maand]/QuizForm.tsx`) is een gewone `POST` die zonder JavaScript werkt, en de actie (`[maand]/actions.ts`) bewaart niets: geen antwoord, geen score en geen cookie.
  Het nakijken is `checkQuiz` in `src/fans/fantest.ts`, met `scoreQuiz` uit `packages/shared`.
- Voor een bezoeker zijn de pagina's van de Fankwis niet noindex: ze zijn voor iedereen gelijk, staan in de sitemap, en `robots.txt` staat `/fans/fankwis` en `/fans/fan-e-tribune` toe onder het geweigerde `/fans/`.
  Is een supporter ingelogd, dan zet `/fans/fankwis` zelf `noindex`, en een maandpagina doet dat voor wie meedeed.
  Percentages en "gemiddeld" staan er alleen bij minstens vijf deelnemers (`quizMinimum`).
  De vragen komen uit `fantest.json` van de oude Fansite, via de stap `fantest` van `import.mjs --old-site` (zie de README van de importer).
  `e2e/fantest.ts` zet de verzonnen quizzen in de database, voor `e2e/pages.spec.ts` en `e2e/fantest.spec.ts`.

## De spelregels

Elk spel heeft zijn eigen pagina met spelregels: `/fans/foarsizzing/spelregels`, `/fans/utblinker/spelregels`, `/fans/fjouwer/spelregels` en `/fans/fan-e-tribune/spelregels` voor wat mag in Fan ’e tribune (`app/fans/<spel>/spelregels`).
Er is geen overzichtspagina en de Fankwis heeft geen spelregels.
`/fans/spelregels` stuurt blijvend door naar die van de Foarsizzing (`redirects` in `next.config.ts`), en een oud anker komt daar ook uit.
`RulesPage` (`src/fans/RulesPage.tsx`) is de indeling: een link terug naar het spel, de kop met de intro, de uitleg in de brede kolom en de punten, de voorbeelden en de stand in kaarten in de zijkolom.
Een spel zonder punten of voorbeelden, zoals de Útblinker, geeft `side` niet mee en heeft één kolom.
De pagina's zijn openbaar, indexeerbaar en staan in de sitemap, maar niet in de balk met de spellen.
De telling en het voorbeeld van de Foarsizzing komen uit `pointsPerPart` en `predictionPoints`, via `src/fans/prediction-rules.ts`, zodat de pagina niet anders kan zeggen dan het spel.
De link "Alle spelregels" naar de pagina van het spel staat op de kaart "Spelregels" in de zijkolom en onder de stand (`RulesLink` voor de Foarsizzing).
De adressen staan in `src/fans-paths.ts`.
Een nieuw spel krijgt zijn eigen pagina onder `app/fans/<spel>/spelregels`, een regel in `src/pages.ts`, de lijsten van de tests van de pagina's en de rooktest.

## Een account voor fans

Een fan maakt een account op `/fans/aanmelden`, met een schermnaam en een e-mailadres, en bevestigt het adres met de link of de code uit de mail.
In de zijkolom van die pagina staan twee zachte kaarten, op een telefoon onder het formulier: "Wat we bewaren", met de link naar Privacy, en "Heb je al een account?", met de link naar Inloggen.
Daarna logt hij in op `/fans/inloggen`, ook met een link of een code uit de mail, en blijft hij 90 dagen na zijn laatste bezoek ingelogd, hoogstens een jaar.
Op `/fans/mijn-account` wijzigt hij zijn schermnaam (hoogstens één keer per 30 dagen) en zijn e-mailadres, en kiest hij of zijn naam in de standen staat.
Een nieuw adres geldt pas als de fan de link of de code gebruikt die naar dat adres ging, in een sessie van hetzelfde account.
Op `/fans/mijn-account/gegevens` ziet hij alles wat de site van hem bewaart, en op `/fans/mijn-account/opheffen` heft hij zijn account op, met één bevestiging.
Lokaal, zonder mailserver, staat de mail met de link en de code in het logboek van `pnpm dev`.
De code staat in `src/fans`: de regels van de schermnaam in `screen-name.ts`, het aanmelden in `sign-up.ts`, het inloggen, het plafond van de mails en het adres om naar terug te gaan in `log-in.ts`, het wijzigen in `change-name.ts` en `change-email.ts`, de gegevens per spel in `my-data.ts`, het opheffen in `close-account.ts`, de keuze voor de standen in `rankings.ts`, de instelling voor de gedeelde code van het inloggen in `supporter-login.ts`, en `requireSupporter()` in `require-supporter.ts`.
Elke persoonlijke pagina en actie onder `/fans` begint met `requireSupporter()`; `src/fans/routes.test.ts` faalt voor een die dat niet doet.
De redactie beheert de accounts op `/beheer/supporters`, het scherm Fanaccounts (alleen eigenaar en redacteur): zoeken op schermnaam, een naam aanpassen, een account blokkeren of de blokkade opheffen.
Op de pagina van een account staan de gegevens en de stukjes links, en de schermnaam en de blokkade in een kolom ernaast (#2423); op een telefoon komen die erna.
De code staat in `src/beheer/supporter-management.ts`; het adres van een fan ziet alleen de eigenaar, op de pagina van één account.
Van een geblokkeerd account dat verdwijnt, bewaart `supporter_blocked_addresses` 12 maanden de hash van het adres, en `src/fans/take-part.ts` zegt of een account mag meedoen.
De eigenaar laat een geblokkeerd adres eerder weer toe op `/beheer/supporters/adressen`; de lijst van accounts linkt ernaartoe.
De tabellen zijn `supporters`, `supporter_login_links`, `supporter_email_changes`, `supporter_sessions`, `supporter_login_attempts`, `supporter_blocked_addresses` en `supporter_reminders`, los van die van het beheer.
Het cookie heet `fans-sessie` en gaat alleen mee naar de pagina's onder `/fans`.
De proxy geeft Mijn account en zijn pagina's de header `X-Robots-Tag: noindex, nofollow`, op elke omgeving.

## Fan ’e tribune

Een fan schrijft op `/fans/fan-e-tribune/wedstrijden/<seizoen>/<wedstrijd>` een stukje bij een wedstrijd die een pagina heeft en is begonnen (`app/fans/fan-e-tribune`).
Daar leest, wijzigt en verwijdert hij het ook; wie niet is ingelogd, vraagt er een inloglink.
Op `/fans/fan-e-tribune/spelers/<naam>` doet een fan hetzelfde bij een speler van ons (`app/fans/fan-e-tribune/spelers`, #2233).
Een fan heeft hoogstens één stukje per wedstrijd en één per speler.
Beide formulieren delen `StoryPageView.tsx` en `story-send.ts`.
Waar een stukje bij hoort, leest `story-subject.ts`.
Bestaat `/spelers/<naam>` niet, omdat de speler niet meedeed of er geen speler uit een selectie meer aan de persoon hangt, dan heeft het onderwerp geen `publicPath` en houdt het formulier zijn adres (#2420).
Zijn naam is dan overal gewone tekst, de fan kan het stukje alleen lezen en verwijderen, en `stories.ts` laat het weg uit de nieuwste stukjes en uit "In cijfers".
Het stukje staat pas op de site als de redactie het op `/beheer/tribune` goedkeurt.
Bij een stukje over een speler zegt het beheer dat het over een persoon gaat (`src/beheer/StorySubjectLink.tsx`).
Voegt de redactie twee personen samen, dan gaan de stukjes mee (zie het [databasepakket](../../packages/db/README.md)).
De regels voor de tekst staan in `src/fans/story-text.ts`, het opslaan en de grens van 10 keer per dag in `stories.ts`.
De stukjes staan in de tabel `supporter_stories`, op de pagina Fan ’e tribune (`/fans/fan-e-tribune`, hieronder) en bij "Jouw gegevens" (`StoryBits.tsx`).

### De pagina Fan ’e tribune

`/fans/fan-e-tribune` (`app/fans/fan-e-tribune/page.tsx`, #2275) is de start van de stukjes en het vijfde onderdeel in de balk van Fans, met een eigen kleur: blauwgroen (`game="tribune"` op `Card`).
Een bezoeker leest wat Fan ’e tribune is, kan inloggen (`PageLogIn`) en leest de drie nieuwste stukjes van iedereen, met links "In cijfers" en de spelregels.
Een fan die is ingelogd, krijgt een kaart om te schrijven, "Je stukjes" met een kaart per stukje (met de Tag en de link "Wijzigen" naar het formulier, of "Bekijken" bij een speler zonder pagina) en de nieuwste stukjes.
De kaart om te schrijven heeft twee links in een balk: "Over de laatste wedstrijd" gaat naar het formulier van de nieuwste gespeelde wedstrijd met een pagina (`latestStoryMatchPath`), "Over een speler" naar de lijst met spelers.
Een geblokkeerd account ziet "Je stukjes" om ze te lezen en te verwijderen, en geen kaart om te schrijven.
De pagina is voor een bezoeker gelijk voor iedereen: hij staat in de sitemap en `robots.txt` staat hem toe, en voor een fan zegt hij `noindex`.
De balk met spellen staat op de pagina en op de spelregels, en niet op de formulieren eronder (`isAccountPath`).

## Icoon en manifest

De site is installeerbaar: een bezoeker kan hem als app op een computer zetten of op het beginscherm van een telefoon.
Een kleine service worker bewaart één pagina voor als je geen verbinding hebt, maar de site werkt niet offline (zie _De service worker_).
Het manifest is `src/app/manifest.ts`, dat Next.js op `/manifest.webmanifest` zet.
De iconen en de `theme-color` staan in `src/app/layout.tsx`.

Het icoon is het logo zelf, `packages/design-system/src/assets/logo.svg`, zonder aanpassing.
`pnpm --filter site icons` maakt er de bestanden in `public` van, met het Chromium van Playwright en zonder dependency van zichzelf:

- `icon.svg`, een kopie voor het tabblad;
- `favicon.ico`, met PNG's van 16, 32 en 48 pixels, voor browsers en zoekmachines die er zelf om vragen;
- `icon-192.png` en `icon-512.png`, transparant, voor het manifest;
- `apple-touch-icon.png` (180 bij 180 pixels) en `icon-maskable-512.png`, het schild op een vlak van het donkerblauw van de kop.

Het script maakt dezelfde bestanden ook voor Storybook en voor het Forum, in `packages/design-system/src/assets/icons/storybook` en `.../forum`, met een ander vlak (de sets staan in `src/icon-sets.ts`).
Storybook serveert de zijne vanaf de root en verwijst ernaar in zijn kop (`packages/design-system/.storybook/icons.ts`); die van het Forum zijn voor later en hangen nergens aan.

Het donkerblauw komt uit het token `--hf-colour-background-header` in `colour.css` van het designsysteem.
`next.config.ts` leest het bij de bouw (zie `src/header-colour.ts`), en het script voor de iconen leest hetzelfde bestand.
Draai het script alleen opnieuw als de vector of dat token verandert, en zet de nieuwe bestanden in de repository.
`src/icons.test.ts` controleert de afmetingen en de transparantie, en dat het vlak de kleur van het token heeft.

De `theme-color` in `src/app/layout.tsx` kleurt de balken van Chrome en andere browsers met de kop: `blue-900` in licht en `blue-800` in donker.
Op acceptatie is de kop voor wie is ingelogd rood, en dan zijn de balken `red-900` (zie [`docs/acceptatieomgeving.md`](../../docs/acceptatieomgeving.md), _De poort_).
Safari op een iPhone of iPad gebruikt die niet voor zijn statusbalk.
Daar krijgt de statusbalk de kleur van de strook `.hf-page-top-edge` bovenaan de pagina (zie `page.css` in het designsysteem).
Die strook staat altijd op de pagina, ook als de kop is weggescrolt, zodat de statusbalk altijd het blauw van de modus heeft.
Op acceptatie is hij na het inloggen rood.
In het zwarte thema zijn de strook en de balken van de browser zwart (zie _Het zwarte thema_).
De kleur verandert alleen als de modus wisselt: met de knop Licht of Donker of als het systeem van thema wisselt (`refreshTopEdge` in `src/theme.ts`, dat de strook twee beeldjes van de pagina haalt, omdat Safari de nieuwe kleur anders niet leest).
Een vast element of een balk die vastplakt bovenaan mag niet over de strook liggen, want dan neemt Safari de kleur daarvan: de balk "Op deze pagina:" plakt daaronder vast, of onder de bovenste rij van de header waar die blijft staan.
`e2e/safe-area.spec.ts` toetst de kleur van de strook in licht en donker, ook na het scrollen; de kleur van de statusbalk zelf is alleen op een telefoon of in de iOS-simulator te zien.

## De service worker

`public/sw.js` is de service worker van de site (#1928).
Hij bewaart bij een eerste bezoek één pagina, `public/offline.html`, en toont die alleen als het openen van een pagina geen antwoord krijgt.
Elk antwoord van de server geeft hij ongewijzigd door, ook een fout, en elk ander verzoek laat hij aan de browser.
Zo ziet een bezoeker zonder verbinding een pagina van ons in plaats van de foutmelding van de browser.
`src/ServiceWorker.tsx` in de layout registreert hem, alleen in een build en niet bij `pnpm dev`.
In de tests in de browser staat hij uit (`serviceWorkers: 'block'` in `playwright.config.ts`), behalve in `e2e/offline.spec.ts`.

`offline.html` heeft twee teksten.
Meldt de browser dat er geen netwerk is, dan staat er "Je bent offline", en de pagina laadt zichzelf opnieuw zodra er weer een netwerk is.
Anders staat er "De site is nu niet bereikbaar", want dan ligt het aan de verbinding of aan de host.
Zonder JavaScript staat die tweede tekst er.

### Bijwerken

`pnpm --filter site error-pages` maakt `offline.html` en zet in `sw.js` de versie, een hash van de pagina.
Verandert de pagina, dan verandert de versie, en de browser van een bezoeker haalt bij zijn volgende bezoek de nieuwe worker en de nieuwe pagina.
`src/sw.test.ts` faalt als de versie niet bij de pagina past.
`sw.js` krijgt `Cache-Control: no-cache`, zodat de browser elke keer vraagt of hij veranderd is.

### Uitzetten

Een worker blijft in de browser van een bezoeker staan, ook als hij van de site verdwijnt.
Haal hem daarom zo weg:

1. Haal `<ServiceWorker />` uit `src/app/layout.tsx` en verwijder `src/ServiceWorker.tsx` met zijn test.
2. Kopieer `src/sw-off.js` over `public/sw.js`.
   Die versie gooit de caches van de site weg en meldt zichzelf af (`self.registration.unregister()`).
   Het commentaar bovenaan begint met "Not in use", en dat klopt dan niet meer.
   Zet er in `public/sw.js` een commentaar voor in de plaats dat zegt wat het bestand doet.
3. Die versie heeft geen regel `const version`, dus haal in `scripts/make-error-pages.js` de stap weg die de versie in `sw.js` zet.
   Laat het script `offline.html` niet meer maken, haal `offlinePageOf` uit de import, en verwijder `src/sw-version.ts`.
4. Haal in `src/sw.test.ts` de tests van de versie en van de werkende `public/sw.js` weg, met de import uit `sw-version` en het lezen van `offline.html`.
   Laat de tests van `sw-off.js` staan, maar laat ze `public/sw.js` lezen, zodat ze toetsen wat bezoekers krijgen.
   Die tests geven `versionIn(worker)` mee als naam van een oude cache.
   De versie zonder worker heeft geen versie, dus `versionIn` faalt daar: zet er een vaste naam voor in de plaats, zoals `offline-0123456789ab`.
5. Verwijder `e2e/offline.spec.ts`, want die toetst de werkende worker.
   Haal in `playwright.config.ts` de zin over dat bestand weg uit het commentaar bij `serviceWorkers: 'block'`.
6. Laat `public/sw.js` minstens een jaar zo op de site staan, zodat ook een bezoeker die laat terugkomt de worker kwijtraakt.
   Laat ook de regel voor `sw.js` in `src/cache-headers.ts` staan.
7. Haal `public/offline.html` weg, met wat het maakt of leest:
   - in `src/error-page.ts` `offlinePageOf` en de teksten die alleen die pagina gebruikt (`offlineTitle`, `offlineText`, `unreachableTitle` en `unreachableText`);
   - in `src/error-page.test.ts` de tests van `offline.html` en van die teksten;
   - de regel voor `/offline.html` in `src/cache-headers.ts`, en zijn test in `src/cache-headers.test.ts`;
   - `/offline.html` in de lijst van `e2e/pages.spec.ts` en in de test van de headers in `src/proxy.test.ts`.
