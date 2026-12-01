# Site

## Sjablonen bevatten geen HTML, alleen componenten uit het designsysteem

- **Datum:** 21 oktober 2026
- **Besluit:** de sjablonen in `apps/site` (de layouts, de pagina's en de pagina voor een onbekend adres) bevatten geen HTML-elementen, alleen componenten uit het designsysteem.
  Een ESLint-regel bewaakt dat.
- **Waarom:** de opmaak en de toegankelijkheid zitten dan op één plek.
  Een pagina kan niet om het designsysteem heen, en een kop, een link of een lijst is overal gelijk en wordt alleen daar gecontroleerd.
- **Alternatieven:** HTML in de sjablonen, met de CSS-klassen van het designsysteem.
  Dat is vrijer, maar elke pagina kan dan eigen opmaak en eigen toegankelijkheidsfouten maken.

## De ESLint-regel herkent HTML aan de kleine letter

- **Datum:** 22 oktober 2026
- **Besluit:** de regel `no-restricted-syntax` van ESLint zelf meldt elk JSX-element waarvan de naam met een kleine letter begint, zoals `<main>` of `<li>`.
  In JSX is dat een HTML- of SVG-element.
  Een component begint met een hoofdletter, ook met een punt erin, zoals `List.Item`.
  De regel geldt voor alle `.tsx`-bestanden in `apps/site/src`, behalve tests.
  `templates.test.js` controleert dat hij werkt.
- **Waarom:** het is één regel in `eslint.config.js`, zonder nieuwe dependency.
  Omdat hij voor de hele site geldt en niet alleen voor de sjablonen, kan een pagina haar HTML niet naar een eigen component verplaatsen.
- **Alternatieven:** `react/forbid-elements` uit `eslint-plugin-react`.
  Dat is een nieuwe dependency, en je moet elk element zelf opsommen.
  Of een eigen ESLint-plugin; dat is meer code voor hetzelfde.
  Of de regel alleen voor `layout.tsx`, `page.tsx` en `not-found.tsx`; dan kan HTML in een ander bestand toch.

## Een Content Security Policy die derden blokkeert, zonder nonces

- **Datum:** 21 oktober 2026
- **Besluit:** de CSP stelt `default-src 'self'` in, met dezelfde grens voor de andere soorten verzoeken.
  Inline scripts en stijlen blijven toegestaan voor Next.js.
- **Hoe:** `apps/site/src/proxy.ts` zet de header, net als `X-Robots-Tag`.
  De proxy draait voor elk verzoek, dus ook een statisch bestand en de 404 krijgen hem.
  Hij noemt `script-src`, `style-src`, `img-src`, `font-src`, `connect-src`, `frame-src` en `form-action` apart, en `base-uri 'self'`, zodat een ingespoten `base` de adressen niet naar een ander domein kan sturen.
  Alleen `next dev` krijgt ook `'unsafe-eval'`, voor het herladen van code tijdens het werk.
  De rooktest controleert de header op elk soort antwoord, en dat de gebouwde pagina's niets van een ander domein laden.
- **Waarom:** het doel is dat een pagina niets van een ander domein laadt (principe 3 van de Redactie).
  Een CSP met nonces maakt elke pagina per verzoek anders, dus niets is nog te cachen, en dat kost snelheid op de gedeelde hosting en botst met de gecachete homepage (#73).
- **Alternatieven:** nonces vanaf het begin.
  Dat is strenger tegen ingespoten scripts.
  We bewaren het voor de beheerpagina's, waar inloggen het de moeite waard maakt (#30).
  Voor de plek: `headers()` in `next.config.ts`; maar de headers staan nu al in de proxy, en zo blijven ze op één plek.
- **Later:** zie _De CSP laat afbeeldingen van het type `data:` toe_ (28 oktober 2026): `img-src` is nu `'self' data:`.
  De rest van de lijst blijft zoals hij was.
- **Later:** zie _Geen frames en geen vensters met een opener: `frame-ancestors 'none'`, `X-Frame-Options: DENY` en COOP `same-origin`_ (6 november 2026): de CSP heeft ook `frame-ancestors 'none'`, en de proxy zet `X-Frame-Options: DENY` en `Cross-Origin-Opener-Policy: same-origin` op elk antwoord, tegen clickjacking op het beheer.
  De rest van de CSP en `'unsafe-inline'` blijven zoals ze waren.

## De lijst met bronnen staat een uur in het geheugen van de server

- **Datum:** 22 oktober 2026
- **Besluit:** de server maakt `/bronnen` bij elk bezoek opnieuw, maar vraagt de bronnen hoogstens één keer per uur aan de database.
  `cacheFor` in `apps/site/src/cache.ts` bewaart de lijst een uur in het geheugen van het serverproces.
  Daarna haalt het eerstvolgende bezoek hem opnieuw op.
  Een query die mislukt, bewaart het niet.
- **Waarom:** een wijziging in het register staat zo altijd binnen een uur op de pagina, ook na een rustige periode.
  De build leest de database niet, dus hij heeft geen database nodig en bevat geen testbronnen uit CI.
  De pagina opmaken kost weinig; de query is wat we besparen.
- **Let op:** draait de host meer processen, dan heeft elk proces een eigen lijst en doet elk hoogstens één query per uur.
- **Alternatieven:** `unstable_cache` van Next.js.
  Next.js 16 vervangt die door `'use cache'`.
  Hij geeft na het uur eerst nog de oude lijst en haalt de nieuwe op de achtergrond, dus na een rustige periode ziet de eerste bezoeker een lijst die ouder is dan een uur.
  Of `'use cache'` met Cache Components.
  Dat verandert hoe Next.js elke pagina maakt: de lijst komt dan bij het bouwen in de pagina, of in een Suspense-grens die zonder JavaScript verborgen blijft.
  Of ISR met `revalidate = 3600` op de pagina; dan leest de build de database en komen de bronnen van CI in de build.

## Het hoofdmenu leest het pad in een clientcomponent

- **Datum:** 22 oktober 2026
- **Besluit:** `SiteNavigation` is een clientcomponent die met `usePathname` de huidige pagina markeert, met `aria-current="page"`.
  De layout zet het menu in de header van elke pagina.
- **Waarom:** in Next.js krijgt een layout het pad niet, en de header hoort in de layout, zodat elke pagina hem heeft.
  De server zet de markering al in de HTML.
- **Alternatieven:** de header in elke pagina, met de huidige pagina als prop; dan herhaalt elke pagina de header.
  Of het pad lezen uit de headers van het verzoek; dan maakt de server elke pagina per bezoek, ook de homepage.
  Of de huidige pagina niet markeren.
- **Later:** zie _Het hoofdmenu kiest het onderdeel en de subpagina uit het pad_ (31 oktober 2026): `SiteNavigation` markeert nu ook een subpagina in de balk, en een onderdeel is ook huidig op de pagina's eronder.

## Het hoofdmenu kiest het onderdeel en de subpagina uit het pad

- **Datum:** 31 oktober 2026
- **Besluit:** `currentOf` in `SiteNavigation.tsx` kiest uit het pad het huidige onderdeel en de huidige subpagina.
  Een subpagina is huidig op precies haar eigen pad: `/nieuws/podcasts`, `/nieuws` en `/nieuws/zoeken`.
  Nieuws is het huidige onderdeel op die paden, op `/` en op elk artikel van de redactie (`/redactie/<naam>`), en Wedstrijden op `/wedstrijden` en elk pad eronder, zoals een seizoen.
  Op `/` en op een artikel is Nieuws zelf `aria-current="page"` en is er geen huidige subpagina; op een subpagina is die `aria-current="page"` en Nieuws `aria-current="true"`.
  Een ander pad, zoals `/bronnen` of een pad dat niet bestaat, heeft geen huidig onderdeel en geen balk.
- **Waarom:** de balk laat zien waar je bent binnen Nieuws, dus een artikel hoort bij Nieuws en een seizoen bij Wedstrijden.
  Een lijst van paden voor Nieuws laat een adres dat niet bestaat, zoals `/nieuws/bestaat-niet`, zonder markering, in plaats van dat het onder Nieuws valt.
  Onder `/wedstrijden` bestaat alleen wat bij de pagina hoort, dus daar telt elk pad.
- **Nadeel:** op een artikel van de redactie wijst `aria-current="page"` op een link naar `/`, terwijl het artikel een andere pagina is.
  `Navigation` toont de balk alleen bij een onderdeel dat huidig is of een huidige subpagina heeft, en heeft geen tussenvorm voor "hier, maar niet precies hier".
- **Alternatieven:** elk pad dat met `/nieuws/` begint onder Nieuws laten vallen (korter, maar een adres dat niet bestaat staat dan onder Nieuws).
  Op een artikel geen balk en Nieuws niet huidig (dan weet de bezoeker niet waar hij is).
  Een eigenschap op `Navigation` voor "in dit onderdeel" met `aria-current="true"` (juister, maar een wijziging in het designsysteem voor één pagina).
- **Later:** zie _De balk van Nieuws heeft Podcasts, Redactie en Zoeken, in die volgorde, altijd alle drie_ (6 november 2026): een artikel van de redactie hoort bij de subpagina Redactie, dus Nieuws is daar `aria-current="true"` en het nadeel hierboven vervalt.

## Het hoofdmenu begint met Nieuws, en de huidige pagina krijgt een rode streep

- **Datum:** 22 oktober 2026
- **Besluit:** het hoofdmenu toont Nieuws (de homepage), Onze bronnen en Forum, halfvet.
  De huidige pagina staat in de lichtste kleur van de header, met een rode streep van 3 pixels eronder.
  De andere onderdelen staan in de lichtblauwe kleur van de header, zonder onderstreping, en worden onderstreept onder de muis.
- **Waarom:** met Nieuws in het menu heeft ook de homepage een onderdeel dat de huidige pagina aanwijst.
  De streep wijst de huidige pagina aan met een vorm, niet alleen met een kleur.
  Over ons hoort bij de site, niet bij de inhoud, en blijft in de footer.
  Wedstrijden en Podcasts komen in het menu met hun eigen pagina's.
- **Hoe:** de opmaak van de header geldt voor de links van een `Navigation` die in een `Page.Header` staat, via `navigation.css`.
  Het menu in de footer heeft er geen last van en blijft zoals het was: de huidige pagina is vetter, met een dikkere onderstreping.
  De streep is de onderstreping van de link, zonder afbreking bij letters met een staart, en een nieuw token geeft hem zijn kleur: `--hf-colour-accent-on-header`, rood-400 in licht en donker.
  Rood-400 haalt 5,34:1 op de header in licht en 4,20:1 in donker, en nodig is 3:1 (WCAG 1.4.11).
  Het palet verandert niet.
  Het contrast staat bij Tokens › Kleur in Storybook.
- **Alternatieven:** het menu laten zoals het is, met alleen Onze bronnen en Forum; dan heeft de homepage geen onderdeel.
  Of Over ons ook in het menu, zoals op de artboard.
  Of een prop op `Navigation` voor de opmaak van de header; dan moet elke plek die het menu in een header zet, eraan denken.
- **Later:** zie _Het hoofdmenu staat in een eigen rij onder de sitenaam_ voor de opmaak van het menu: de onderdelen staan niet meer in halfvet en in de lichtblauwe kleur maar in gewicht 500 en de lichtste kleur van de header, en de huidige pagina heeft alleen de rode streep.
  De onderdelen van het menu zelf en de rode streep blijven.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): Podcasts komt niet meer in het menu maar onder Nieuws, en Statistieken komt erbij.
- **Later:** zie _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026): het item Nieuws wijst naar `/nieuws` en niet naar de homepage, en de homepage heeft geen huidig onderdeel in het menu.
  De rode streep blijft.

## Een eigen foutpagina bij een fout op de server

- **Datum:** 22 oktober 2026
- **Besluit:** lukt een pagina niet door een fout op de server, dan toont de site een eigen foutpagina in de paginaopbouw.
  Die zegt dat het aan ons ligt en wat de bezoeker kan doen: later opnieuw proberen, naar de homepage gaan, of het op het forum melden.
  Een pagina die een fout verwacht, zoals `/bronnen` zonder database, vangt hem zelf op en zet de foutpagina in de HTML.
  Ze antwoordt dan met 200, met `noindex` in de HTML, en werkt zonder JavaScript.
  Een fout die niemand opvangt, valt terug op `app/error.tsx`: dezelfde tekst, met status 500, maar pas nadat de browser JavaScript heeft uitgevoerd.
- **Waarom:** een bezoeker moet weten dat de fout bij ons ligt, en wat er te doen is.
  De rest van de site blijft werken, dus alleen de pagina die de database nodig heeft, valt uit.
  Next.js 16 kan niet allebei: een pagina die gooit, geeft een 500 met een lege `body`, want `error.tsx` en `global-error.tsx` zijn clientcomponenten.
  Een pagina kan haar eigen statuscode niet kiezen (alleen 404, 403, 401 en een redirect).
  We kozen voor de tekst in de HTML boven de 5xx: ook zonder JavaScript weet de bezoeker wat er aan de hand is.
- **Let op:** een zoekmachine die de pagina binnenkrijgt terwijl de database uitvalt, haalt haar uit de index tot hij weer langskomt.
  Met een 5xx zou hij de oude versie houden.
- **Alternatieven:** de pagina laten gooien, met een echte 500 en de tekst pas na JavaScript; dan ziet een bezoeker zonder JavaScript een lege pagina.
  Of de pagina doorsturen naar `/fout`, dat de proxy met een 503 herschrijft; dan komen de HTML en de 5xx samen, maar verandert het adres en vraagt elke pagina een eigen terugpad.
  Of de standaardpagina van Next.js; die is Engels en legt niets uit.
  Of de oorzaak noemen, zoals de database; dat klopt niet bij elke fout, want de pagina weet de oorzaak niet.

## De homepage toont het nieuws van de afgelopen week, per dag

- **Datum:** 22 oktober 2026
- **Besluit:** de homepage toont alle berichten van vandaag en de zes dagen ervoor, in Nederlandse tijd, het nieuwste eerst, zonder maximum.
  Ze staan per dag onder een kop met de dag, zoals "woensdag 21 oktober", en elk bericht krijgt de tijd, zoals "14:05".
- **Waarom:** een week laat zien wat er speelt, ook als een bezoeker een paar dagen niet keek.
  Een kop per dag maakt een lange week overzichtelijk.
  Een vaste dag en tijd blijft kloppen in een pagina uit de cache en zonder JavaScript, anders dan "2 uur geleden".
- **Alternatieven:** een vast aantal, zoals de nieuwste 10 of 20.
  Of een maximum van 50 bij een drukke week.
  Of één lijst met de datum bij elk bericht.
  Of "vandaag" en "gisteren", of een relatieve tijd.
- **Later:** zie _Het nieuws staat in één lijst, met dag en tijd in een eigen kolom_.
  De kop per dag is weg; de week en het ontbreken van een maximum blijven.
- **Later:** zie _De homepage toont het nieuws van twee weken_.
  De lijst beslaat nu twee weken in plaats van een week; het ontbreken van een maximum blijft.

## Voorlopig is de query de poort voor het weergavebeleid

- **Datum:** 22 oktober 2026
- **Besluit:** de query voor de homepage geeft alleen de kop, de link, de tijd, de betaalmuur en de bronnaam.
  Het component voor een nieuwsregel heeft geen props voor een intro of foto.
  Het component dat het weergavebeleid van een bron leest, komt met de eerste bron die toestemming geeft.
- **Waarom:** de importer bewaart geen intro of foto, dus er valt nu niets te kiezen.
  Een component dat altijd hetzelfde beslist, is code zonder werking.
  Wat de query niet ophaalt, kan geen pagina tonen.
- **Alternatieven:** het component nu al bouwen, zoals #9 voorstelde, met het bericht en het beleid als invoer.

## De koppen staan vijf minuten in het geheugen van de server

- **Datum:** 22 oktober 2026
- **Besluit:** de server maakt de homepage bij elk bezoek, en vraagt de berichten hoogstens één keer per vijf minuten aan de database, met `cacheFor`, zoals bij `/bronnen`.
- **Waarom:** nieuws moet snel op de pagina staan, en één query per vijf minuten kost de gedeelde hosting niets.
  De build leest de database niet, net als bij `/bronnen`.
- **Alternatieven:** een uur, zoals de lijst met bronnen; dan staat een nieuw bericht er pas na een uur.
  Of ISR of `'use cache'`; die vielen om dezelfde redenen af als bij _De lijst met bronnen staat een uur in het geheugen van de server_.

## De toegankelijkheidscontrole zet zelf verzonnen koppen in de database

- **Datum:** 22 oktober 2026
- **Besluit:** `pnpm test:a11y` zet vóór de eerste test verzonnen koppen in de database, op de testbronnen van de seed, en haalt ze er na de laatste test weer uit (`apps/site/e2e/headlines.ts`).
  De seed bevat ze niet.
  Playwright wacht tot de site `/robots.txt` beantwoordt, en niet tot de homepage: een verzoek aan de homepage voor de koppen er staan, bewaart een lege lijst voor vijf minuten.
- **Waarom:** de seed draait ook op acceptatie, waar verzonnen koppen tussen de echte van de Leeuwarder Courant zouden staan.
  Zo toetst axe de homepage met berichten, op de gebouwde site en met de echte query.
  De test maakt de koppen ook zo dat ze altijd in de week vallen.
  Dat een bericht van ouder dan een week of van een uitgezette bron wegblijft, toetst `queries.test.ts` van `@fansite/db` op een echte MariaDB.
- **Alternatieven:** de koppen in de seed zetten.
  Of de pagina in een test renderen met een nepquery; dan toetst axe niet de gebouwde site en niet de query.
  Of de cache voor de test uitzetten; dat is een codepad dat alleen de test gebruikt.

## De Coordinator schrijft per release wat er nieuw is, in het Nederlands

- **Datum:** 22 oktober 2026
- **Besluit:** de pagina Wat is er nieuw toont per versie een paar zinnen in gewone taal.
  Bij elke release schrijft de Coordinator die uit `CHANGELOG.md` en de release-pull request, en de eigenaar keurt ze goed.
  Een kleine pull request zet ze in een bestand in de repository, vóór de release.
  Het nummer en de datum komen uit `CHANGELOG.md`, dus een versie verschijnt pas als ze is uitgebracht.
  De pagina begint bij de eerste versie, 0.1.0.
- **Waarom:** commitberichten blijven Engels en gaan over code; bezoekers willen weten wat ze merken.
  Eén stap per release kost minder dan een regel in elke pull request.
  Omdat release-please het nummer en de datum al schrijft, kunnen ze niet uit elkaar lopen.
  De site wordt in het openbaar gebouwd, dus ook de versies vóór de lancering horen erbij.
- **Alternatieven:** elke pull request die iets merkbaars verandert, schrijft zelf een zin onder "Binnenkort"; dan wordt niets vergeten, maar elke pull request krijgt een taak erbij.
  Of commitberichten in het Nederlands, zodat de changelog de pagina is; dat verandert een afspraak in `CONTRIBUTING.md`, en een commit gaat dan ook over bezoekers.
  Of de pagina pas laten beginnen bij 1.0.0, de lancering.
- **Later:** sinds 0.1.0 zijn het korte regels in plaats van hele zinnen.
  Hoe je ze schrijft, staat in `AGENTS.md`.
- **Later:** de pagina heet nu Updates en staat op `/updates`; zie _De pagina Wat is er nieuw heet Updates, op `/updates`_.

## Wat is er nieuw leest `CHANGELOG.md` bij de build

- **Datum:** 22 oktober 2026
- **Besluit:** de Nederlandse zinnen staan in `apps/site/src/release-notes.ts`, een object met per versie een lijst zinnen.
  De tekst van `CHANGELOG.md` zet de bundler bij de build in de code, met `import.meta.glob` en een regel voor `?raw` in `next.config.ts`.
  Next.js maakt de pagina bij de build.
  De smoke test vergelijkt de pagina met de `CHANGELOG.md` in de checkout.
- **Waarom:** TypeScript leest het bestand zonder parser en controleert de vorm, en een zin per regel geeft een kleine diff.
  Zo heeft de server geen bestand nodig, en een versie staat pas op de site als de build haar heeft.
  Zolang er nog geen release is, bestaat `CHANGELOG.md` niet; `import.meta.glob` vindt dan niets, waar een gewone `import` de build zou breken.
  Lukt het de bundler niet, dan toont de pagina zonder foutmelding geen versies; dat merkt alleen de vergelijking in de smoke test.
- **Alternatieven:** de zinnen in JSON, zonder commentaar en zonder controle van de vorm, of in Markdown, waar een parser bij hoort.
  Of `CHANGELOG.md` lezen als de server draait, en het bestand met `assemble.js` meekopiëren, zoals de migraties; dan zoekt de server een bestand, en een vergeten kopie geeft ook een lege pagina.
  Of een script dat vóór de build een TypeScript-bestand maakt; dat is een stap en een bestand meer.
- **Later:** de pagina heet nu Updates en staat op `/updates`; zie _De pagina Wat is er nieuw heet Updates, op `/updates`_.

## De feed van Wat is er nieuw kiest zijn adres met `SITE_ENV`

- **Datum:** 22 oktober 2026
- **Besluit:** de feed op `/wat-is-er-nieuw/feed.xml` leest bij elk verzoek `SITE_ENV`, en begint elke link met het adres van die omgeving: `https://acc.sc.heerenveen.org` op acceptatie, `https://sc.heerenveen.org` op productie en `http://localhost:3000` lokaal.
  De versies komen uit de build, zoals bij de pagina.
  De smoke test controleert de links op acceptatie en op productie.
- **Waarom:** een feedlezer heeft volledige adressen nodig.
  Dezelfde build draait op acceptatie en later op productie, dus het adres kan niet in de build staan.
  De adressen liggen vast (zie _Adressen_), en `SITE_ENV` kan een bezoeker niet veranderen.
- **Alternatieven:** het adres uit de `Host`-header van het verzoek; die kiest de bezoeker zelf, en een cache bewaart dan zijn adres.
  Of een variabele met het adres; die moet dan op elke omgeving kloppen met `SITE_ENV`.
- **Later:** de pagina heet nu Updates en staat op `/updates`; zie _De pagina Wat is er nieuw heet Updates, op `/updates`_.

## Eén korte pagina Over ons, met het bronnenbeleid en de privacyverklaring

- **Datum:** 22 oktober 2026
- **Besluit:** wie we zijn, hoe we werken (met verwijderverzoeken) en privacy staan op één korte pagina, `/over-ons`, elk onder een eigen kop en in een paar zinnen.
  De geschiedenis is een paar zinnen, met de oprichter, Vincent Smedinga, bij naam, en de mensen die meehielpen.
  De footer linkt naar de pagina en naar het onderdeel privacy.
- **Hoe:** de links staan onder elke pagina in de navigatie "Over de site", vóór Wat is er nieuw.
  Het onderdeel privacy heeft het vaste anker `#privacy`.
- **Waarom:** een korte pagina wordt gelezen, en een bezoeker of uitgever vindt alles op één plek.
  De details van het bronnenbeleid staan in het hoofdstuk Redactie van Storybook en op Onze bronnen.
  De AVG vraagt een privacyverklaring die makkelijk te vinden en te begrijpen is, geen lange of aparte pagina.
- **Alternatieven:** drie of vier pagina's (Over ons, Bronnenbeleid, Verwijderverzoeken en Privacy), zoals #24 eerst noemde.
  Of één uitgebreide pagina, met de hele geschiedenis, de importer en `robots.txt`, en een privacyverklaring met een vaste bewaartermijn.
- **Later:** privacy staat niet meer op deze pagina maar op een eigen pagina; zie _Privacy staat op een eigen pagina_.
- **Later:** de pagina heet nu Updates en staat op `/updates`; zie _De pagina Wat is er nieuw heet Updates, op `/updates`_.

## De homepage verbergt zijn `h1` voor het oog, en het blok heet Laatste nieuws

- **Datum:** 23 oktober 2026
- **Besluit:** de `h1` "sc Heerenveen Fansite" blijft op de homepage, maar alleen voor schermlezers.
  Het blok met het nieuws uit de media heet "Laatste nieuws".
- **Hoe:** de `h1` heeft de klasse `hf-visually-hidden` uit het designsysteem (zie _Hulpklassen zitten in de sterkste laag_).
- **Waarom:** het logo in de header zegt al "sc Heerenveen Fansite", vlak boven de kop.
  Een schermlezer heeft de `h1` nodig om te weten waar hij is, en elke pagina heeft er precies één.
  "Laatste nieuws" zegt wat er in het blok staat; dat het over sc Heerenveen gaat, zegt de site al.
- **Alternatieven:** de `h1` weghalen; dan heeft de homepage geen `h1`.
  Of "sc Heerenveen in de media" de `h1` maken; dan vallen latere blokken, zoals het forum of podcasts, onder die kop.
  Of een andere zichtbare `h1`, zoals "Nieuws over sc Heerenveen".
  Voor het blok: "In de media", of "sc Heerenveen in de media", zoals het eerst heette.

## Privacy staat op een eigen pagina

- **Datum:** 24 oktober 2026
- **Besluit:** de privacytekst staat op een eigen pagina, `/privacy`, en niet meer als onderdeel van Over ons.
  De footer linkt ernaar, en Over ons verwijst er met één zin naar.
- **Waarom:** een link "Privacy" naar een onderdeel van de pagina waar je al op staat, verwart: er verandert niets zichtbaars.
  Een eigen pagina met een link in de footer is makkelijk te vinden, en korter dan Over ons met alles erin.
  De AVG vraagt een privacyverklaring die makkelijk te vinden en te begrijpen is.
  Dat blijft zo, want de tekst wordt niet langer.
  Er zijn geen oude links, want de site staat nog niet op productie.
- **Alternatieven:** het onderdeel met anker op Over ons houden, zoals op 22 oktober besloten; dat verwart een bezoeker die al op die pagina is.
  Of de footerlink weghalen en alleen in Over ons verwijzen; dan is de privacytekst minder vindbaar.
  Of een omleiding voor `#privacy`; dat kan niet, want een server ziet het deel na de `#` niet.
- **Later:** zie _Eén korte pagina Over ons, met het bronnenbeleid en de privacyverklaring_ (22 oktober 2026): daarvan blijven Over ons en het bronnenbeleid, en vervalt het onderdeel privacy op die pagina.

## Licht of donker: twee knoppen, drie toestanden, en een keuze gelijk aan het systeem wordt vergeten

- **Datum:** 24 oktober 2026
- **Besluit:** de footer heeft een schakelaar met twee knoppen, Licht en Donker, in een groep met de naam "Thema". De knop van het thema dat je ziet is ingedrukt. Achter de knoppen staan drie toestanden: `system`, `light` en `dark`. Is het ingedrukte thema wat het systeem al geeft, dan vergeet de pagina de keuze en volgt hij het systeem. Dat gebeurt alleen als een knop wordt ingedrukt, nooit als het systeem verandert. Zonder JavaScript staat de schakelaar er niet.
- **Waarom:** twee van de drie knoppen van "Systeem, Licht, Donker" zien er meestal hetzelfde uit, en een knop die niets lijkt te doen, is verwarrend. Zo is het systeem nooit buiten bereik, en blijft een keuze die toevallig gelijk wordt aan het systeem (een telefoon die donker wordt) staan. We volgen de aanpak van Lea Verou, [Dark mode toggles: two states are enough](https://lea.verou.me/blog/2026/dark-mode-toggles-two-states-are-enough/), en die van een eerder project van de projecteigenaar. Een knop die zonder JavaScript niets doet, is erger dan geen knop.
- **Alternatieven:** drie knoppen, zoals dat eerdere project eerst had. Of één knop die naar het tegenovergestelde schakelt; die zegt minder duidelijk welk thema je ziet. Of geen schakelaar, want het systeem beslist al; dat laat wie de site donker wil op een licht apparaat in de kou staan.
- **Later:** zie _De themaschakelaar is één knop rechtsboven in de header_ voor de plek en het aantal knoppen: één knop in de header, niet twee in de footer.
  De drie toestanden en het vergeten van een keuze gelijk aan het systeem blijven.

## De keuze staat in `localStorage`, en `data-theme` staat alleen op `html` als er een keuze is

- **Datum:** 24 oktober 2026
- **Besluit:** de keuze staat in `localStorage` onder de sleutel `fansite-theme`, alleen als de bezoeker iets anders koos dan het systeem. `public/theme.js`, een script in de `head` (via `Head`), zet `data-theme` op `html` vóór de eerste weergave, en alleen als er een keuze is. Zonder keuze en zonder JavaScript volgt de CSS het systeem. `src/theme.ts` neemt het over zodra de pagina geladen is. De sleutel en de regel in het script en in de module moeten gelijk blijven; de tests lezen ze allebei.
- **Hoe:** `html` heeft `suppressHydrationWarning`, omdat het script het attribuut zet voordat React start. De schakelaar toont niets op de server en tijdens het hydrateren, dus de HTML is voor iedereen gelijk en de pagina's blijven cachebaar. De `theme-color` van de browser volgt het thema dat de bezoeker ziet: bij een keuze krijgen beide tags de kleur van de header, en bij het systeem komen de tags van de server terug. De privacyverklaring noemt de opslag.
- **Waarom:** geen cookie, dus geen toestemming en niets naar de server, en een pagina die voor iedereen gelijk is, blijft te cachen. Het attribuut alleen zetten bij een keuze laat het gedrag voor wie niets koos gelijk aan dat van nu, en laat het script weinig beslissen.
- **Gecontroleerd:** een e2e-test blokkeert de scripts van de app en ziet dat `public/theme.js` alleen al `data-theme` zet, en dat de keuze na vernieuwen blijft. axe slaagt met een keuze die afwijkt van het systeem, in beide richtingen.
- **Alternatieven:** een functioneel cookie; dat laat de server het goede thema meteen tonen zonder script, maar maakt elke pagina per bezoeker anders en vraagt de privacyverklaring bij te werken (een vraag van #149). Of `data-theme` altijd zetten; dat laat het script meer beslissen en vraagt dat het script en de pagina's elkaar overal gelijk houden.
- **Later:** zie _De invoer van het verslag staat in `localStorage`, met een knop om te herstellen_ (10 november 2026): `localStorage` dient er ook voor de eigen invoer van een beheerder, naast de themakeuze.

## De site test componenten met jsdom en Testing Library

- **Datum:** 24 oktober 2026
- **Besluit:** `apps/site` heeft `jsdom`, `@testing-library/dom` en `@testing-library/react` als devDependencies, in dezelfde exacte versies als het designsysteem. Een test die een DOM nodig heeft, zet bovenaan `// @vitest-environment jsdom`; de andere tests blijven in Node.
- **Waarom:** de schakelaar werkt met `localStorage`, `matchMedia` en `document`, en alleen een DOM laat zien dat een knop de keuze bewaart en dat de pagina het volgt. Het zijn geen nieuwe pakketten in de werkruimte, dus de lockfile kreeg alleen regels voor de site erbij.
- **Alternatieven:** de logica van de schakelaar in het designsysteem testen, waar jsdom al staat; dan staat de opslag in een component dat niets mag bewaren. Of alleen `renderToStaticMarkup`, zoals de andere tests van de site; dat ziet geen klik.

## De site mailt via SMTP van de hosting, vanaf de brievenbus van de redactie

- **Datum:** 23 oktober 2026
- **Besluit:** `sendMail` in `apps/site/src/mail.ts` verstuurt platte tekst via SMTP van de hosting, vanaf `fansite@heerenveen.org`, en niet via een dienst van een derde.
  Het contactformulier (#99) en de inloglink van het beheer (#30) gebruiken dezelfde functie.
- **Waarom:** de mail bevat berichten van bezoekers en inloglinks.
  Een mailbezorger zou die lezen en bewaren, en we sturen geen gegevens naar een derde.
- **Let op:** dit is de brievenbus die de redactie ook leest, dus het wachtwoord ervan staat nu ook op de host, in de app.
  Kan mijn.host een apart SMTP-wachtwoord of een tweede brievenbus maken, dan is dat veiliger.
  Dat verandert de code niet.
- **Alternatieven:** een mailbezorger zoals Postmark of Mailgun, die betrouwbaarder bezorgt maar een derde partij is en geld kost.
  Of `sendmail` op de server: geen dependency, maar afhankelijk van hoe de hosting het instelt, en zonder foutmeldingen.
- **Later:** zie _De importer mailt de projecteigenaar als dezelfde import drie runs achter elkaar faalt_.
  `sendMail` staat nu in `packages/shared/src/mail.ts`, en de site importeert hem nog uit `apps/site/src/mail.ts`; de rest blijft zoals het was.

## Voor SMTP gebruiken we nodemailer 10.0.16

- **Datum:** 24 oktober 2026
- **Besluit:** `apps/site` heeft `nodemailer` 10.0.16 als dependency.
  Licentie MIT-0, past bij de EUPL-1.2 (een vrije licentie zonder voorwaarden).
  Het pakket heeft zelf geen dependencies en geen installatiescript: `prepare` staat in zijn `package.json`, maar pnpm draait dat alleen voor pakketten uit een git-repository, niet voor die uit het register.
  `allowBuilds` blijft dus ongewijzigd.
- **Waarom:** een paar regels zijn niet genoeg.
  SMTP vraagt om STARTTLS, inloggen, de juiste codering van accenten in onderwerp en tekst (`=?UTF-8?…?=`, quoted-printable), een regel die met een punt begint, regels van hoogstens 998 tekens, en antwoordcodes die goed of fout zijn.
  Een eigen client daarvoor moeten we zelf bewaken, en de bezoekers schrijven in het Nederlands, dus accenten komen vaak voor.
  Nodemailer wordt onderhouden, en de bibliotheek doet precies dit en niets meer.
- **Versie:** 10.0.16 van 7 oktober 2026.
  De nieuwste versies zijn van de afgelopen dagen: er komt elke paar dagen een versie uit, en een versie die al een paar weken oud is, heeft de tijd gehad om fouten te laten zien.
- **Alternatieven:** een eigen SMTP-client op `node:tls`.
  Dat is geen dependency, maar de coderingen en de randgevallen zijn dan van ons.
  Of een andere bibliotheek; nodemailer is de gangbare keuze voor Node en heeft zelf geen dependencies.
- **Later:** zie _De importer mailt de projecteigenaar als dezelfde import drie runs achter elkaar faalt_.
  `nodemailer` is een dependency van `@fansite/shared`, waar `sendMail` nu staat, en niet meer van `apps/site`.

## Mail gaat altijd over TLS, en zonder instellingen alleen lokaal naar het logboek

- **Datum:** 24 oktober 2026
- **Besluit:** poort 465 begint met TLS; elke andere poort moet naar TLS overschakelen (STARTTLS) voordat `sendMail` inlogt, en een server die dat niet kan, krijgt geen mail en geen wachtwoord.
  Een mislukte poging wordt niet herhaald; de aanroeper vangt de `MailError` op.
  De vijf variabelen `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` en `MAIL_FROM` zijn op `acceptance` en `production` verplicht, dus de site start er niet zonder.
  Lokaal horen ze alle vijf te ontbreken of alle vijf te staan; dan schrijft `sendMail` de mail in het logboek van de ontwikkelaar en verstuurt niets.
- **Waarom:** een mailserver die geen TLS spreekt, zou het wachtwoord en de berichten van bezoekers in het openbaar sturen.
  Een site die zonder instellingen start, merkt pas bij het eerste contactbericht dat er niets verstuurd wordt.
  Alles of niets lokaal, omdat een half ingevulde set een vergissing is die de ontwikkelaar anders pas bij het versturen ziet.
- **Gevolg:** de rooktest en de toegankelijkheidscontrole starten de site met `SITE_ENV=acceptance`; ze krijgen verzonnen instellingen mee, want ze vragen geen mail aan (de inlogpagina mailt alleen voor een account, en de testdatabase heeft er geen).
- **Alternatieven:** ongecodeerd mailen als de server geen TLS kent (onveilig); de instellingen op acceptatie optioneel laten (de site start dan, maar mailt niet).
- **Later:** het contactformulier (#99) mailt nu, en de toegankelijkheidscontrole stuurt die mail naar een nepserver; zie _De browsertest mailt naar een eigen nepserver die de mails in een map zet_.
  De rooktest houdt de verzonnen instellingen, want hij laadt geen pagina die mailt.

## Een foutmelding van `sendMail` bevat alleen een code, en een adres is precies één adres

- **Datum:** 24 oktober 2026
- **Besluit:** `sendMail` weigert een nieuwe regel in de afzender, de ontvanger, het antwoordadres en het onderwerp, en elk van de drie adressen moet precies één adres zijn (zonder komma of puntkomma).
  Een mislukte verzending geeft een `MailError` met een vast bericht en alleen de code van de bibliotheek, zoals `EAUTH` of `ESOCKET`, zonder de oorspronkelijke fout als `cause`.
  `sendMail` zet niets van een verzonden mail in het logboek; alleen het logboek van de ontwikkelaar, zonder SMTP-instellingen, krijgt de hele mail.
- **Waarom:** een nieuwe regel zou een kopregel inspuiten, bijvoorbeeld een `Bcc`.
  Het antwoordadres komt van een bezoeker; met een komma zou hij een tweede ontvanger toevoegen.
  De foutmelding van de bibliotheek noemt het adres van de ontvanger en het antwoord van de server, en de aanroeper zet de fout in het logboek.
  Daar horen het wachtwoord, het adres en de tekst van een bezoeker niet te staan.
- **Alternatieven:** de nieuwe regels weghalen in plaats van weigeren; dat verbergt een fout van de aanroeper.
  Alleen een nieuwe regel weigeren, zoals het issue vraagt; dan blijven er meer ontvangers mogelijk via het antwoordadres.

## De test mailt naar een nepserver op de computer van de test

- **Datum:** 24 oktober 2026
- **Besluit:** `mail.test.ts` start een kleine SMTP-server in de test zelf (`node:net` en `node:tls`) met STARTTLS en inloggen, en laat `sendMail` daar naartoe mailen.
  Het certificaat maakt de test bij het starten met `openssl` en vertrouwt alleen de test (`tls.setDefaultCACertificates`).
  De opdracht voor de eigenaar is `send-test-mail.mjs`, dat `pnpm --filter site assemble` naast de importer in `apps/site` zet.
- **Waarom:** geen echte mail, geen echte gegevens en geen verzoek aan een derde.
  Er staat geen privésleutel in de repository, en geen extra dependency voor een testserver.
  De standalone build neemt alleen mee wat een pagina importeert, en geen pagina mailt nog; één bestand met alles erin werkt op de host zonder `node_modules`, zoals de importer.
- **Niet getest:** poort 465 (TLS vanaf het begin) en een echte mailserver; de test dekt STARTTLS, en de eigenaar controleert de rest met de proefmail op acceptatie.
- **Alternatieven:** `smtp-server` als devDependency; dat brengt een tweede versie van nodemailer mee, en `assemble` weigert twee versies van één pakket.
  Of een certificaat in de repository.
- **Later:** het contactformulier (#99) importeert `sendMail`, dus de standalone build neemt nodemailer nu mee; zie _De browsertest mailt naar een eigen nepserver die de mails in een map zet_.

## Het contactformulier mailt de redactie en slaat niets op

- **Datum:** 23 oktober 2026
- **Besluit:** een bericht via het formulier gaat alleen als mail naar de redactie, en komt niet in de database.
  We bewaren het tot de zaak is afgehandeld, hoogstens een jaar.
- **Waarom:** de redactie leest mail al, en het formulier hoeft dan niet te wachten op het beheer (#30).
  Er staan geen persoonsgegevens op de site zelf; de mailbox ruimt de redactie zelf op.
  Een belofte van "hoogstens een jaar" kunnen vrijwilligers houden.
- **Alternatieven:** opslaan in de database en lezen in het beheer (we zien dan ook wat er binnenkwam als mail verloren gaat, maar het hangt af van #30 en voegt een tabel met persoonsgegevens toe); of allebei.

## Spam weren met een val-veld en een limiet voor het hele formulier

- **Datum:** 23 oktober 2026
- **Besluit:** spam weren met een val-veld en een limiet voor het hele formulier, zonder diensten van derden en zonder IP-adressen te bewaren.
- **Waarom:** reCAPTCHA en dergelijke sturen bezoekers naar een derde (principe 3 van de Redactie).
  Een limiet per IP-adres vraagt om IP-adressen te bewaren.
  Dit is eenvoudig en dekt de meeste robots; komt er toch veel spam, dan bekijken we het opnieuw.
- **Alternatieven:** een rekensom of puzzel (kost toegankelijkheid, WCAG 3.3.8); een limiet per IP-adres; een tijdcontrole met een getekend tijdstip.

## Het formulier is een server action met een eigen bevestigingspagina

- **Datum:** 24 oktober 2026
- **Besluit:** `/contact` heeft een formulier dat een server action aanroept (`useActionState`, in `app/contact/actions.ts`).
  Zonder JavaScript is dat een gewone POST naar dezelfde pagina; met een fout komt de pagina terug met de fouten en het ingevulde, met succes stuurt de actie door (`redirect`, status 303) naar `/contact/verstuurd`.
  Die pagina staat niet in de sitemap en krijgt `noindex`.
  De actie controleert zelf dat de `Origin` bij de host hoort (`x-forwarded-host`, anders `host`) en weigert een verzoek zonder `Origin`; Next.js doet dezelfde controle ook al.
  Een verzoek van een andere site krijgt dezelfde melding als een mislukte verzending.
- **Waarom:** een server action werkt zonder JavaScript en geeft de pagina met de fouten terug, met de layout van de site eromheen.
  Een route handler kan geen pagina met fouten tonen zonder de ingevulde gegevens in een cookie of in de URL te zetten, en persoonsgegevens horen niet in een URL.
  Na het versturen stuurt de actie door naar een eigen adres, dus vernieuwen haalt alleen die pagina opnieuw op en verstuurt het formulier niet nog eens.
- **Alternatieven:** een route handler die bij een fout terugstuurt met de gegevens in een cookie of de URL; een bevestiging op dezelfde pagina na de POST, waarbij vernieuwen het formulier opnieuw verstuurt; of alleen controleren zoals Next.js dat doet, zonder eigen controle van `Origin`.

## Het val-veld heet `website`, en een robot krijgt dezelfde bevestiging als een bezoeker

- **Datum:** 24 oktober 2026
- **Besluit:** het `Honeypot` heeft de naam `website`.
  Is het ingevuld, dan stuurt de actie door naar de bevestiging en verstuurt niets.
  Zo'n bericht telt niet mee voor de limiet.
- **Waarom:** robots vullen een veld met zo'n naam graag in.
  Een foutmelding zou de robot leren dat hij is herkend.
- **Alternatieven:** een foutmelding of een lege pagina voor een robot.

## De limiet is tien berichten per uur in het geheugen van de server

- **Datum:** 24 oktober 2026
- **Besluit:** `createLimit` (`apps/site/src/rate-limit.ts`) onthoudt de tijden van de laatste berichten, voor het hele formulier samen.
  Een bericht met fouten, een robot en een geweigerde poging tellen niet mee; een bericht dat wel wordt verstuurd, ook als de mail mislukt, telt wel.
  De limiet begint opnieuw als de server herstart.
- **Waarom:** de eis is een bescherming tegen een stortvloed, geen exacte telling.
  Een bezoeker die een typefout herstelt, hoort niet tegen de limiet aan te lopen.
  Op gedeelde hosting kan er meer dan één proces zijn, dan telt elk proces apart; dat is hier acceptabel, omdat het alleen een bovengrens per proces is.
- **Alternatieven:** de tijden in de database of in een bestand (bewaart gegevens, voor weinig winst).

## Een leeg eerste antwoord bij het onderwerp, en de naam en link in de tekst van de mail

- **Datum:** 24 oktober 2026
- **Besluit:** de keuzelijst Onderwerp begint met "Kies een onderwerp" (waarde leeg), en de server weigert die keuze.
  De mail heeft het antwoord-adres van de bezoeker als `Reply-To` (alleen het adres, zonder naam), de onderwerpregel "Contact: <onderwerp>" met de woorden uit de lijst, en naam, adres, onderwerp en link in de tekst.
- **Waarom:** een lijst met een voorgekozen antwoord laat bezoekers het onderwerp verkeerd laten staan zonder dat ze het merken.
  Een naam in de kop `Reply-To` kan tekens bevatten die `sendMail` weigert (een komma, aanhalingstekens), dus de naam staat in de tekst.
- **Alternatieven:** "Een bericht laten verwijderen" als voorgekozen antwoord; de naam in de kop `Reply-To`.

## Bij een fout gaat de focus naar het blok met fouten

- **Datum:** 24 oktober 2026
- **Besluit:** na een verzending met fouten, of een mislukte verzending, krijgt het blok bovenaan de focus (`tabIndex={-1}`, `focus()` in een effect van `ContactForm`).
  Mislukt het versturen of is de limiet bereikt, dan staat dat in een `Card` met een kop, met een link `mailto:` naar de redactie, en geen `ErrorSummary`: er is geen veld om naartoe te linken.
  Die `Card` heeft ook `tabIndex={-1}`, en krijgt dan de focus.
- **Waarom:** met JavaScript laadt de pagina niet opnieuw, dus een schermlezer begint niet bovenaan en hoort anders niets (zie _Een formulier laat de controle aan de site_).
  Zonder JavaScript laadt de pagina opnieuw en staat het blok bovenaan; het effect doet dan na het laden hetzelfde.
- **Alternatieven:** `role="alert"` op het blok; dat leest op een pagina die opnieuw laadt niet betrouwbaar voor.

## De browsertest mailt naar een eigen nepserver die de mails in een map zet

- **Datum:** 24 oktober 2026
- **Besluit:** `e2e/contact.spec.ts` verstuurt het formulier naar `scripts/fake-smtp.js`, een kleine SMTP-server met STARTTLS die Playwright start en die elke mail als bestand in `.next/fake-smtp` zet.
  De test leest die map.
  De server maakt zelf een certificaat met `openssl`, en de sites in de test vertrouwen het via `NODE_EXTRA_CA_CERTS`.
- **Waarom:** de site draait in een ander proces dan de test, dus de test kan een mail alleen zien als de server die opslaat.
  Geen echte mail en geen verzoek aan een derde.
  `NODE_TLS_REJECT_UNAUTHORIZED=0` zou de controle van het certificaat voor het hele proces uitzetten.
- **Alternatieven:** de nepserver van `mail.test.ts` hergebruiken; die draait in het testproces zelf en kan de site niet bedienen.
  Of de verzending stubben; dan test de e2e-test de mail niet.

## Inloggen voor het beheer met een link per e-mail, zonder wachtwoord

- **Datum:** 23 oktober 2026
- **Besluit:** het beheer logt in met een inloglink per e-mail, zonder wachtwoord.
- **Waarom:** het beheer heeft een paar mensen.
  Een wachtwoord moet bewaard, gereset en tegen raden beschermd worden; een link per e-mail laat de mailserver de identiteit bewijzen, en we kunnen sessies intrekken.
- **Alternatieven:** wachtwoorden met een sterke hash en tweestapsverificatie (meer code en meer beveiligingsrisico); inloggen met het forum (#36, nog niet); een gedeeld wachtwoord zoals het prototype (geen persoonlijke verantwoording).

## Accounts voor het beheer maken we met een opdracht op de host

- **Datum:** 23 oktober 2026
- **Besluit:** accounts maken we met een opdracht op de host (`admin:create`), niet met een aanmeldpagina.
  Hoe die opdracht draait, staat onder _De opdrachten voor accounts zijn één bestand in de build_.
- **Waarom:** een aanmeldpagina is een aanvalsvlak en nog niet nodig voor een handvol mensen.
- **Alternatieven:** uitnodigen vanuit het beheer; dat kan later, met #31.
- **Later:** zie _De eigenaar beheert accounts in het beheer, en alleen de opdracht maakt een eigenaar_ (12 november 2026): de eigenaar voegt redacteuren en auteurs toe op `/beheer/accounts`; de opdracht maakt alleen nog een eigenaar, en zet de rol van een account dat er al is.

## Het logboek van beheeracties komt met de eerste beheeractie

- **Datum:** 23 oktober 2026
- **Besluit:** het logboek van beheeracties komt met de eerste beheeractie (#75), niet met het inloggen (#30).
- **Waarom:** het inloggen heeft nog geen acties om te loggen, en een logboek zonder gebruik is ongetest.
- **Alternatieven:** het logboek bij het inloggen bouwen, zoals het oorspronkelijke issue stond.

## Inloggen voor het beheer is eigen code, geen Better Auth

- **Datum:** 25 oktober 2026
- **Besluit:** het inloggen (`apps/site/src/beheer`) is eigen code op `node:crypto` en Drizzle, zonder bibliotheek.
  Het issue stelde Better Auth voor met de Drizzle-adapter, de plug-in voor inloglinks en zijn rate limiting.
  Dat hebben we eerst op MariaDB 10.11 geprobeerd (versie 1.7.12, MIT).
- **Wat werkte:** de Drizzle-adapter schrijft naar MariaDB, de plug-in maakt een link die één keer werkt (een tweede keer geeft `INVALID_TOKEN`), en het cookie is `HttpOnly`, `Secure` en `SameSite=Lax`.
  Het pakket heeft geen installatiescript, dus `allowBuilds` bleef gelijk.
- **Waarom toch niet:** vier eisen van het issue moesten we er alsnog omheen bouwen, en de rest is weinig code.
  - De rate limiting telt per IP-adres en route, en bewaart dat adres in de database.
    Het issue wil een telling per e-mailadres en voor de hele site, zonder IP-adressen.
  - De plug-in maakt een token, schrijft het in de database en roept `sendMagicLink` ook aan voor een adres zonder account.
    Dat een adres geen account heeft, blijkt pas bij het gebruik van de link.
    De controle op het account, het gelijk houden van de mail en de tijd van het antwoord zijn dan ons werk.
  - Een sessie loopt bij Better Auth op bij gebruik, met één `expiresIn`.
    "12 uur zonder activiteit én 7 dagen hoe dan ook" kent hij niet; we hadden een eigen controle bij elke aanroep nodig.
  - Standaard schrijft hij het IP-adres en de user agent van het verzoek in elke sessie; dat kan uit, maar het is een instelling die we moeten kennen en bewaken.
  - Het pakket brengt tientallen pakketten mee, waaronder adapters voor Prisma en MongoDB die we niet gebruiken, en een module die telemetrie kan versturen (uit, tenzij je haar aanzet).
    Wat overblijft is een willekeurige token, een hash ervan in de database, drie tabellen en een cookie: ongeveer 250 regels die we kunnen lezen en testen.
    Het project houdt het licht, en voegt geen dependency toe als een paar regels genoeg zijn (zie `CONTRIBUTING.md`).
- **Gevolg:** een nieuwe dependency is er niet: alleen `drizzle-orm` (dezelfde versie als het andere pakket) staat nu ook in `apps/site`.
  Een geheim voor het inloggen is er ook niet: een link en een sessie zijn 256 willekeurige bits, die we als SHA-256 bewaren, en niets wordt ondertekend.
  Er is dus geen nieuwe omgevingsvariabele.
- **Alternatieven:** Better Auth met veel eigen code eromheen, die de plug-in vooral overschrijft.
  Auth.js of Lucia: ook een bibliotheek voor een handvol accounts, en een rate limiting per e-mailadres is daar ook eigen werk.
- **Later:** zie _De code van het inloggen is gedeeld, met een instelling per soort account_ (20 november 2026): de bouwstenen staan niet meer in `apps/site/src/beheer` maar in `apps/site/src/login`.

## Een link en een sessie bewaren we als SHA-256, in de database

- **Datum:** 25 oktober 2026
- **Besluit:** een inloglink en een sessie zijn 32 willekeurige bytes (base64url).
  De tabellen `admin_login_links` en `admin_sessions` bewaren alleen de SHA-256 ervan.
  Een link werkt 15 minuten en één keer: de site verwijdert de rij en gaat alleen door als er precies één rij weg was, dus twee verzoeken tegelijk loggen niet allebei in.
  Een sessie is geldig zolang het minder dan 12 uur geleden is dat hij is gebruikt én minder dan 7 dagen geleden dat hij begon; `findSession` rekent dat bij elk verzoek na met `created_at` en `last_seen_at`, dus de 7 dagen zijn echt absoluut, ook voor een sessie die elk uur wordt gebruikt.
  Een sessie die is afgelopen, wordt weggehaald.
  `admin:revoke` zet het account uit en verwijdert zijn sessies en links; elk volgend verzoek vindt geen sessie meer.
  Uitloggen verwijdert de rij.
- **Waarom:** een kopie van de database logt dan niemand in, en 256 willekeurige bits raad je niet, dus een hash zonder zout is genoeg.
  Op de server bewaren maakt intrekken meteen werkzaam; een token met een einddatum erin (JWT) kan dat niet.
- **Het cookie:** `beheer-sessie`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/beheer`, `Max-Age` 7 dagen, met alleen de token erin.
  `Path=/beheer` houdt het uit verzoeken naar de rest van de site, en het is nog steeds het enige cookie dat de site zet.
  `Secure` geldt ook lokaal: Chrome en Firefox nemen het aan op `localhost`, Safari niet.
- **Alternatieven:** de token zelf bewaren (een gelekte database logt dan in); een ondertekend cookie met een einddatum (niet in te trekken zonder lijst op de server).
- **Later:** zie _Alleen de ontwikkelserver zet het cookie van het beheer zonder Secure_ (1 november 2026): `Secure` geldt niet meer onder `NODE_ENV=development`, omdat Safari het cookie anders niet bewaart op `http://localhost`.
  De rest van deze beslissing blijft.
- **Later:** sinds _Een supporter maakt een account met een schermnaam en een e-mailadres_ (20 november 2026) is `beheer-sessie` niet meer het enige cookie.
  Een supporter met een account krijgt `fans-sessie`, alleen voor de pagina's onder `/fans`.
- **Later:** zie _Het hoofdmenu toont Beheer voor wie ingelogd is, met een teken in `localStorage`_ (2 november 2026): het cookie blijft het enige cookie en gaat nog steeds alleen naar `/beheer`, maar de browser bewaart daarnaast een teken in `localStorage` dat alleen het menu verandert.
- **Later:** zie _Een sessie duurt 9 dagen zonder gebruik en 14 dagen hoe dan ook_ (8 november 2026): de 12 uur en 7 dagen, en het `Max-Age` van 7 dagen, zijn 9 en 14 dagen geworden.
  De rest van deze beslissing blijft.

## Het antwoord op een verzoek om een link is voor elk adres hetzelfde

- **Datum:** 25 oktober 2026
- **Besluit:** `requestLoginLink` stuurt elk goed gevormd adres naar `/beheer/inloggen/verstuurd`, met of zonder account, en mailt alleen voor een account dat aanstaat.
  De mail gaat na het antwoord weg (`after` van Next.js), en het antwoord duurt minstens 400 milliseconden, voor elk adres.
  Een adres zonder account krijgt geen mail en geen rij in `admin_login_links`.
  Een adres dat geen adres is, en de rate limit, sturen terug naar het formulier met een melding.
- **Waarom:** wie de pagina bekijkt, kan zo niet nagaan wie een account heeft: niet aan de tekst, niet aan de doorverwijzing, niet aan de tijd.
  Een mail versturen duurt seconden, dus een bekend adres zou anders trager antwoorden.
  De limiet geldt voor elk adres, ook een onbekend, dus de melding "te veel links gevraagd" verraadt ook niets.
- **Beperking:** wie de mailbox van een adres leest, ziet wel of er een mail kwam.
  Dat is de eigenaar van het adres, en geen aanvaller.
  Een mailserver die uitvalt, geeft de bezoeker geen fout: de site schrijft `Could not mail a login link` in het logboek, zonder het adres.
- **Alternatieven:** de mail vóór het antwoord versturen en de tijd gelijktrekken met een vaste wachttijd (de mailserver is dan te traag en te wisselvallig); een mail "er is geen account voor dit adres" sturen naar een onbekend adres (meer mail, en het adres is van een derde).

## De rate limit van het inloggen staat in een eigen tabel

- **Datum:** 25 oktober 2026
- **Besluit:** `admin_login_attempts` houdt per verzoek de SHA-256 van het adres (in kleine letters, zonder spaties) en de tijd bij, voor bekende en onbekende adressen.
  Een verzoek mag als er in de laatste 15 minuten minder dan 5 verzoeken voor dat adres waren, en minder dan 30 voor de hele site.
  De site schrijft de rij eerst en telt daarna; staat het verzoek boven de limiet, dan verwijdert hij zijn eigen rij weer.
  Zo glippen twee verzoeken tegelijk niet allebei onder de limiet door, en houdt een stroom verzoeken het venster niet dicht.
  Rijen ouder dan 15 minuten gaan weg bij het volgende verzoek.
  Er is geen IP-adres in de tabel.
- **Waarom:** de limiet moet werken als de host meer processen start, dus hij staat in de database.
  Een IP-adres is een persoonsgegeven en zegt weinig: achter één router zitten veel mensen, en een aanvaller wisselt van adres.
  De hash van het adres is geen geheim (een adres is te raden), maar de rijen bestaan 15 minuten en de adressen van het beheer staan toch al in `admin_users`.
- **Gevolg:** wie 30 verzoeken in een kwartier stuurt, sluit het inloggen voor iedereen voor een kwartier.
  Dat is wat "30 voor de hele site" betekent; bij een handvol beheerders is het acceptabel, en tegen raden helpt het.
- **Alternatieven:** de limiet per IP-adres (bewaart IP-adressen, en een aanvaller omzeilt hem); een teller in het geheugen (werkt niet bij meer processen).

## De link in de mail toont een knop; de knop logt in

- **Datum:** 25 oktober 2026
- **Besluit:** `/beheer/inloggen/bevestigen?token=…` logt niet in als je hem opent, maar toont de knop Inloggen; de knop gebruikt de link op en begint de sessie.
  De pagina controleert of de link nog werkt, zonder hem te gebruiken, en zegt anders "Deze link werkt niet".
- **Waarom:** een virusscanner of voorbeeldweergave opent een link in een mail voordat de persoon dat doet (Microsoft 365 heeft dat), en zou een link die maar één keer werkt opgebruiken.
  Dat is één klik meer voor wie inlogt.
- **Alternatieven:** inloggen bij het openen van de link (kortste weg, maar breekbaar bij mailscanners).

## `requireRole` is de ene controle, en een test loopt het beheer zelf na

- **Datum:** 25 oktober 2026
- **Besluit:** `requireRole(...rollen)` in `apps/site/src/beheer/require-role.ts` leest het cookie, zoekt de sessie en stuurt een bezoeker zonder sessie naar `/beheer/inloggen`.
  Een sessie met een rol die niet mag, krijgt "niet gevonden".
  Elke pagina, route en serveractie onder `/beheer` roept hem als eerste aan, behalve drie pagina's en twee acties om in te loggen, die een lijst in de test met naam noemt.
  `routes.test.ts` zoekt de bestanden zelf op: elke `page.tsx` en `route.ts` onder `app/beheer`, en elk bestand in de hele site met `'use server'`.
  Voor elk bestand dat niet open staat, controleert hij twee dingen: de tekst roept `requireRole(` aan, en de bestanden worden echt aangeroepen zonder cookie en zonder database en moeten naar de inlogpagina sturen.
  Een nieuwe pagina, route of actie die `requireRole` niet als eerste aanroept, laat de test falen, ook als niemand haar in een lijst heeft gezet.
- **Waarom:** de proxy ziet een pad, niet welke actie een verzoek aanroept, en een pad dat de matcher mist, staat open.
  De test hoeft niet te weten welke acties er zijn.
  Dat de database onaangeroerd blijft, bewijst dat de weigering vóór alles komt.
- **Beperking:** de test roept een actie zonder argumenten aan; een actie die haar argumenten leest vóór `requireRole`, faalt dus ook.
  Dat is bedoeld.
- **Alternatieven:** de controle in de proxy (te makkelijk te omzeilen); een lijst van acties in de test (vergeet iemand).

## Het beheer krijgt zijn eigen headers, en `robots.txt` weigert het overal

- **Datum:** 25 oktober 2026
- **Besluit:** de proxy geeft elk antwoord onder `/beheer` (en `/beheer` zelf) `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store` en `Referrer-Policy: no-referrer`, op elke omgeving, productie ook.
  De `Referrer-Policy` is sinds #75 `same-origin`; zie _Het beheer stuurt een referrer naar de eigen site, zodat formulieren zonder JavaScript werken_.
  `/robots.txt` heeft `Disallow: /beheer` op elke omgeving.
  Next.js stuurt voor een pagina die het per verzoek rendert een eigen, langere waarde (`private, no-cache, no-store, max-age=0, must-revalidate`); die bevat `no-store` ook, en de rooktest controleert dat.
  De pagina's zeggen ook `noindex, nofollow` in de HTML, en staan niet in de sitemap.
- **Waarom:** de inloglink staat in het adres van een pagina; zonder `Referrer-Policy` zou hij als referrer naar een andere site kunnen gaan, en een cache mag niets van het beheer bewaren.
- **Alternatieven:** alleen `noindex` in de HTML (een zoekmachine ziet dat pas na het ophalen); de headers in `next.config.ts` (dezelfde plek als de andere headers is de proxy).

## De opdrachten voor accounts zijn één bestand in de build, dat alleen `DATABASE_URL` leest

- **Datum:** 25 oktober 2026
- **Besluit:** `apps/site/src/admin.ts` is de opdracht (`create` en `revoke`).
  Lokaal draaien `pnpm admin:create <e-mailadres> <rol>` en `pnpm admin:revoke <e-mailadres>` hem met Node en de `.env` in de root.
  `assemble` bundelt hem met esbuild in `apps/site/admin.mjs`, naast de proefmail, en de host draait hem met het volledige pad van Node en `--env-file=~/fansite-acceptatie.env`, zoals de importer.
  Hij leest alleen `DATABASE_URL` (met `readDatabaseEnv`, net als de importer) en heeft geen `SITE_ENV` of mailinstellingen nodig.
  `create` voor een adres dat al aanstaat, verandert niets en stopt met 1; voor een uitgezet account zet hij het weer aan met de nieuwe rol.
  `revoke` zet het account uit (`disabled_at`) en verwijdert zijn sessies en links; de rij blijft, zodat het account niet verdwijnt uit het zicht.
  Een test (`apps/importer/src/bundle-admin.test.ts`) bundelt hem zoals `assemble` doet, draait hem buiten de repository met `--env-file` en zonder `node_modules` of `DATABASE_URL` in de omgeving, en controleert beide opdrachten tegen de testdatabase.
- **Waarom:** de host heeft alleen de standalone build en Node, geen pnpm, en een SSH-sessie krijgt de variabelen van de Node.js-app niet (zie _De site draait de migraties als ze start_ en `docs/acceptatieomgeving.md`, stap 8 tot en met 10).
  Eén bestand en één bestand met `DATABASE_URL` is wat de importer al gebruikt, dus de eigenaar leert niets nieuws.
- **Alternatieven:** een beheerpagina om accounts te maken (een aanvalsvlak, en buiten dit issue); de opdracht in `apps/site/server.js` laten draaien (dat vraagt de variabelen van de site, en meer van de host).

## Alleen de ontwikkelserver zet het cookie van het beheer zonder Secure

- **Datum:** 1 november 2026
- **Besluit:** het cookie `beheer-sessie` is `Secure` behalve onder `NODE_ENV=development`.
  `sessionCookieOptions` in `apps/site/src/beheer/require-role.ts` kiest dat op één plek, en inloggen en uitloggen gebruiken die opties.
- **Waarom:** Safari bewaart een `Secure`-cookie niet op `http://localhost`, dus de projecteigenaar kon lokaal niet inloggen in zijn eigen browser.
  De ontwikkelserver (`pnpm --filter site dev` en `pnpm review`) draait alleen op de computer van de ontwikkelaar.
  Wat echt gebruikt wordt, houdt `Secure`: acceptatie, productie en elke gebouwde site, ook die van de rooktest en de e2e-tests.
  Een afweging op `NODE_ENV` kan een verzoek niet beïnvloeden, een afweging op de `Host`-header wel.
- **Alternatieven:** `Secure` weglaten wanneer het verzoek `http` is op `localhost` (de header is door de verzender te kiezen); lokaal HTTPS met een zelfgemaakt certificaat (een extra stap voor elke ontwikkelaar); alles laten zoals het is en Chrome of Firefox gebruiken.
- **Later:** vervangt de regel "`Secure` geldt ook lokaal" van _Een link en een sessie bewaren we als SHA-256, in de database_; de rest van die beslissing blijft.

## De privacyverklaring noemt het cookie van het beheer

- **Datum:** 25 oktober 2026
- **Besluit:** `/privacy` zegt nog steeds "De site zet geen cookies" bovenaan, en heeft een alinea dat wie inlogt in het beheer één cookie krijgt: alleen een nummer voor de sessie, alleen naar de pagina's van het beheer, hooguit 7 dagen, en nooit voor een bezoeker.
- **Waarom:** de eerste zin klopt voor bezoekers, en de rest zegt wat voor de redactie anders is.
  De alinea staat bij de andere dingen die we moeten noemen, en het cookie is geen tracking.
- **Alternatieven:** de eerste zin veranderen in "De site zet geen cookies voor bezoekers"; die zin is al waar, en de intro hoeft niet te veranderen.
- **Later:** sinds _De privacyverklaring zegt wat een account bewaart en welk cookie je krijgt_ (21 november 2026) zegt de eerste zin bij ingeschakelde accounts "De site zet geen cookies, tenzij je inlogt", en noemt de pagina ook het cookie van supporters.

## Een bericht verbergen zet drie kolommen op `items`, en elke query die berichten toont sluit het uit

- **Datum:** 25 oktober 2026
- **Besluit:** `items` krijgt `hidden_at`, `hidden_by` (het account, een foreign key op `admin_users`) en `hidden_reason` (hoogstens 300 tekens), alle drie leeg voor een bericht dat te zien is.
  Elke query die berichten toont sluit een verborgen bericht uit met `hidden_at IS NULL`: de koppen van de homepage, de afleveringen en hun aantal, en de podcasts die in het filter staan.
  Een test per query bewijst het.
  "Toon weer" maakt de drie kolommen leeg; wie het verborg en waarom, staat dan nog in het logboek.
  De sitemap toont geen berichten, alleen pagina's, dus daar valt niets te verbergen.
- **Waarom:** het bericht moet in de tabel blijven, zodat de importer het niet opnieuw als nieuw ziet en weer neerzet.
  Een kolom op `items` houdt de query eenvoudig: een bericht is te zien of niet, en de koppen van de homepage hoeven geen tweede tabel te lezen.
- **Let op:** een nieuwe query op `items` voor een pagina moet `hidden_at IS NULL` ook hebben.
  De opmerking bij `listRecentItems` zegt het, en het beheer zelf (`listItems`) is de enige die verborgen berichten toont.
- **Alternatieven:** een aparte tabel `hidden_items` (een join in elke query, en het bericht en zijn verbergen kunnen uit elkaar lopen); het bericht verwijderen (de importer zet het bij de volgende run terug).
- **Later:** de voorwaarde staat nu in `isShown`, samen met `relevance = 'relevant'`; zie _De site toont alleen `relevant`, en het beheer toont alles met een woord erbij_.

## De importer laat een verborgen bericht met rust, in de query zelf

- **Datum:** 25 oktober 2026
- **Besluit:** het `INSERT … ON DUPLICATE KEY UPDATE` van `storeItems` zet elke kolom op de nieuwe waarde alleen als `hidden_at` leeg is (`unlessHidden`).
  Een verborgen bericht verandert dus niet: niet de kop, de link, de tijd of de betaalmuur, en ook `last_seen_at` niet.
  Het telt als ongewijzigd in het verslag.
- **Waarom:** de moderator verborg het om een reden, bijvoorbeeld een fout in de kop of een verzoek van de bron, en de bron biedt het bericht bij elke run opnieuw aan.
  Een controle op de rij die de importer eerst las, mist een bericht dat een moderator tijdens de run verbergt; de voorwaarde in de query zelf mist dat niet.
- **Alternatieven:** een bericht met `hidden_at` vooraf uit de lijst halen (snel, maar met die kleine kans op een bericht dat net verborgen is); een tabel met verborgen sleutels (een tweede plek om bij te houden).

## Het logboek van het beheer krijgt één schrijffunctie, en alleen toevoegen

- **Datum:** 25 oktober 2026
- **Besluit:** `audit_log` heeft per actie één rij: `created_at`, `user_id`, `action` (`item.hide` of `item.show`), `item_id` en `reason`.
  Alleen `recordAction` (`apps/site/src/beheer/audit-log.ts`) schrijft erin, binnen dezelfde transactie als de wijziging zelf, dus er is geen wijziging zonder regel en geen regel zonder wijziging.
  Een actie die niets verandert, zoals een bericht verbergen dat al verborgen is, schrijft niets.
  Er is geen code die een rij wijzigt of verwijdert, en `audit-log.test.ts` leest de broncode van de site, de importer en het databasepakket om dat vast te houden: alleen `schema.ts` en `audit-log.ts` noemen de tabel, en `audit-log.ts` doet alleen een `INSERT`.
- **Wat erin staat, en wat niet:** het nummer van het account en niet het e-mailadres, want de rij blijft bewaard en het adres van een ander is niet nodig om te weten wie het was (`admin_users` heeft het adres).
  De reden is tekst van een moderator, hoogstens 300 tekens, en de pagina toont haar als tekst.
  `recordAction` kopieert alleen die vier velden, dus een verzoek of een token kan er niet per ongeluk in komen.
  `item_id` heeft geen foreign key, zodat de rij blijft als het bericht verdwijnt (bijvoorbeeld als zijn bron wordt verwijderd).
  `user_id` heeft er wel een, zonder `ON DELETE`: een account met regels in het logboek is niet te verwijderen, en `admin:revoke` zet het uit.
- **Waarom:** het logboek moet bewijzen wat een moderator deed, ook als die het later anders zegt, en daarvoor mag de site het niet kunnen aanpassen.
- **Beperking:** "alleen toevoegen" is een afspraak in de code met een test, geen recht in de database.
  De databasegebruiker van de site kan een rij nog wijzigen met eigen SQL, en een trigger of een gebruiker zonder `UPDATE` en `DELETE` verandert dat.
  Dat kan later, als we het logboek tegen iemand met toegang tot de database moeten bewijzen.
- **Alternatieven:** triggers die `UPDATE` en `DELETE` weigeren (de gebruiker met het recht `TRIGGER` kan ze weer weghalen, en het is meer om te onderhouden dan dit issue vraagt); het e-mailadres in het logboek zetten (persoonsgegevens, en een adres dat verandert).
- **Later:** het logboek heeft ook de acties van de artikelen; zie _Een artikel schrijven geeft vier acties in het logboek, en schrijft alleen als er iets veranderde_.
- **Later:** het logboek heeft ook regels van de import, zonder account, en de functie staat in het databasepakket; zie _Het logboek van het beheer heeft ook regels van de import, zonder account_.
- **Lezen:** er is nog geen scherm voor.
  `docs/acceptatieomgeving.md` heeft de vraag voor phpMyAdmin.

## `/beheer/berichten` is een lijst met gewone formulieren, en toont wat de database nu zegt

- **Datum:** 25 oktober 2026
- **Besluit:** `/beheer/berichten` toont de 50 nieuwste berichten van alle bronnen, verborgen ook, als `NewsItem` met eronder het formulier om te verbergen (een veld voor de reden en de knop Verberg) of de reden en de knop Toon weer.
  Het zoeken is een formulier met `method="get"` (`?q=`): `LIKE` op de kop en de link, met `%`, `_` en `|` als gewone tekens, hoogstens 100 tekens.
  Verbergen en tonen zijn serveracties met het nummer van het bericht en de zoekopdracht gebonden aan de actie (zoals `logIn` het token), en worden toch opnieuw gecontroleerd, want ze komen van buiten.
  De reden wordt één regel (besturingstekens en dubbele spaties worden één spatie), is verplicht en is hoogstens 300 tekens, geteld in tekens zoals de kolom ze telt.
  Na elke actie gaat de pagina terug naar de lijst, met dezelfde zoekopdracht: een fout in het adres (`?fout=reden-leeg&bericht=<nummer>`), zoals het inloggen doet, en een melding dat het gelukt is (`?verborgen=<nummer>`).
  De fout staat in een `ErrorSummary` bovenaan en bij het veld van dat bericht, de melding in een kaart met een kop.
  Die melding komt uit de database van dat moment: `?verborgen=` zegt alleen iets over een bericht dat echt verborgen is, en een gemaakt adres kan de pagina dus niets laten beweren wat niet gebeurde.
- **Waarom:** het werkt zonder JavaScript, en een moderator die een bericht uit een verwijderverzoek zoekt, vindt het met een stukje van de kop of de link.
  De lijst gebruikt alleen componenten die er al zijn, dus er is geen nieuw onderdeel in het designsysteem.
  De zinnen "Staat binnen vijf minuten niet meer op de site" en "weer op de site" kloppen: de homepage en `/podcasts` bewaren hun lijsten vijf minuten (`src/headlines.ts`, `src/podcasts.ts`), en `src/headlines-hidden.test.ts` bewijst met een echte database en de klok van de cache dat een bericht na 4 minuten en 59 seconden nog staat en na 5 minuten weg is.
- **Alternatieven:** de cache leeghalen bij het verbergen (alleen in het proces dat de actie draait, en op de host kunnen er meer zijn); een vertraging in de zin (we zouden iets beloven wat we niet kennen); een client-component met `useActionState` zoals het contactformulier (de fout blijft dan alleen bij het veld, en 50 formulieren met JavaScript erbij zijn zwaarder); de reden in een tekstvak (een reden is één regel).
- **Later:** zie _De lijst in het beheer heeft een schakelaar voor wel en niet op de site_ (2 november 2026): de lijst is nu twee groepen van elk de nieuwste 50, het zoekveld en de acties houden de groep vast, en bij een verborgen bericht staat ook wie het verborg.

## Het beheer stuurt een referrer naar de eigen site, zodat formulieren zonder JavaScript werken

- **Datum:** 25 oktober 2026
- **Besluit:** de `Referrer-Policy` van alles onder `/beheer` is `same-origin` en niet `no-referrer`.
- **Waarom:** met `no-referrer` stuurt Chromium bij een formulier dat post `Origin: null`, en Next.js weigert dan elke serveractie ("Invalid Server Actions request").
  Elk formulier van het beheer, het inloggen ook, werkte daardoor niet zonder JavaScript; met JavaScript gebruikt de pagina `fetch`, en dat stuurt het goede `Origin`.
  Een browsertest zonder JavaScript liet het zien.
  `same-origin` doet voor de inloglink hetzelfde als `no-referrer`: naar een andere site gaat geen referrer, dus de link in het adres blijft van ons.
- **Alternatieven:** bij `no-referrer` blijven en het beheer alleen met JavaScript laten werken (dan haperen de formulieren juist bij wie geen JavaScript kan gebruiken); `Origin: null` toestaan in `serverActions.allowedOrigins` (de controle tegen vervalste verzoeken wordt dan zwakker).

## De browsertest van het beheer zet een moderator met een sessie in de testdatabase

- **Datum:** 25 oktober 2026
- **Besluit:** `e2e/admin.ts` maakt vóór de eerste test een moderator (`e2e-moderator@example.test`) en zijn sessie in de database van de controle, op dezelfde manier als `startSession`, en geeft de browser het cookie.
  De token is voor elke run nieuw (`newToken`), staat in `E2E_ADMIN_TOKEN` voor de processen van de tests, en het account, de sessie, de logregels en de verzonnen berichten gaan er na de laatste test weer uit.
  De opzet schrijft alleen naar een database op deze computer (`127.0.0.1`, `::1` of `localhost`) en stopt met een fout voor elke andere host.
  `pages.spec.ts` kent een regel met `admin: true` voor een pagina van het beheer, en `admin.spec.ts` verbergt en toont een verzonnen bericht, met en zonder JavaScript.
  De verzonnen berichten staan op de uitgezette testbron, zodat de homepage en `/podcasts` ze nooit tonen en een test die er een verbergt, niets verandert voor een andere.
- **Waarom:** een inloglink is een mail, en een browsertest kan er geen volgen zonder mailbox.
  De site krijgt er niets voor: geen route, geen omgevingsvariabele en geen vaste token, dus er is niets dat op acceptatie of productie een sessie kan maken.
  `e2e/` zit niet in de build, en de weigering voor een andere host houdt een verkeerde `DATABASE_URL` tegen.
  Een sessie die de controle zelf in de database zet, toetst wel `requireRole`, de cookie en de pagina, want de site leest de sessie net zo.
- **Beperking:** de teardown verwijdert de logregels van het testaccount met een eigen `DELETE`, anders weigert de foreign key het account te verwijderen.
  Dat mag alleen hier, op de database op deze computer; de site heeft geen manier om een regel te verwijderen.
- **Alternatieven:** de inloglink uit de nepmailserver van het contactformulier halen en echt inloggen (dichter bij de werkelijkheid, maar elke test mailt dan en wacht, en de limiet van 5 links per kwartier raakt het); een route in de site die in testmodus inlogt (een deur die op acceptatie open kan staan); `SITE_ENV` als sleutel gebruiken (de controle draait met `acceptance`, dus dat zou juist die omgeving openzetten).
- **Later:** zie _Het beheer kent drie rollen: eigenaar, redacteur en auteur_ (12 november 2026): `e2e/admin.ts` zet nu een eigenaar, een redacteur en een auteur met een sessie in de database, met de tokens in `E2E_OWNER_TOKEN`, `E2E_EDITOR_TOKEN` en `E2E_AUTHOR_TOKEN`.

## De pagina van de inloglink zegt dat de link klopt

- **Datum:** 25 oktober 2026
- **Besluit:** boven de knop Inloggen staat "Deze link klopt. Kies hieronder Inloggen om binnen te komen." in plaats van "Je bent bijna binnen. Kies Inloggen om door te gaan."
- **Waarom:** de extra klik na de link in de mail voelde als een fout (zie _De link in de mail toont een knop; de knop logt in_).
  De pagina zegt eerst dat het goed gaat, en dan wat er nu moet gebeuren, in de woorden van de knop.
- **Alternatieven:** de knop weghalen en bij het openen inloggen (breekt bij mailscanners, zie hetzelfde besluit).

## Eén pagina `/wedstrijden` voor programma, uitslagen en stand

- **Datum:** 25 oktober 2026
- **Besluit:** programma, uitslagen en stand staan samen op één pagina, `/wedstrijden`, onder drie kopjes.
  De blokken op de homepage linken er direct naartoe, de stand naar `/wedstrijden#stand`.
- **Waarom:** supporters zoeken ze samen en één pagina is minder om te bouwen en te onderhouden.
- **Alternatieven:** een pagina `/stand` apart (kortere pagina's, maar twee menu-items en twee keer een bronvermelding).
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): de kaarten met cijfers staan niet meer op die pagina maar op `/statistieken`.
  Programma, uitslagen en stand blijven op `/wedstrijden`.

## Blokken onderaan de zijbalk

- **Datum:** 26 oktober 2026
- **Besluit:** de blokken "Wedstrijden" en "Stand" staan onderaan de zijbalk van de homepage, onder de discussies en de podcasts.
  Op een telefoon staat de zijbalk onder het nieuws, dus de blokken staan dan onderaan de pagina.
- **Waarom:** de projecteigenaar koos dit bij het bouwen van #271.
  De specificatie van 25 oktober had ze bovenaan, boven de discussies en de podcasts, omdat de volgende wedstrijd het eerste is wat supporters willen weten.
- **Alternatieven:** bovenaan de zijbalk, boven de discussies en de podcasts (de eerste specificatie van 25 oktober); in de hoofdkolom boven het nieuws (valt het meest op, maar verdringt het nieuws).
- **Later:** zie _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026): de zijbalk begint met het forum, dan Wedstrijden en Stand, en eindigt met de podcasts.

## Het programma, de volgende wedstrijd en de uitslagen volgen uit de status

- **Datum:** 26 oktober 2026
- **Besluit:**
  - het programma is elke wedstrijd van het lopende seizoen die niet gespeeld is (`scheduled` en `postponed`), op volgorde van de dag;
  - een uitgestelde wedstrijd staat erin met "Uitgesteld" in plaats van een tijd, op haar oorspronkelijke dag;
  - een wedstrijd blijft in het programma tot Wikipedia de uitslag heeft;
  - de volgende wedstrijd van de homepage is de eerste wedstrijd van het programma met de status `scheduled`, dus niet een uitgestelde wedstrijd zonder nieuwe datum;
  - de uitslagen zijn de gespeelde wedstrijden, de nieuwste bovenaan;
  - het blok "Wedstrijden" op de homepage heeft alleen de vorige en de volgende wedstrijd, in één lijst van twee: de nieuwste uitslag en de volgende wedstrijd.
    De projecteigenaar koos dit op 26 oktober 2026; de specificatie had de volgende wedstrijd en de laatste drie uitslagen.
- **Waarom:** een uitgestelde wedstrijd zonder nieuwe datum is geen volgende wedstrijd, maar een supporter wil wel zien dat hij is uitgesteld.
  Wie op de datum afgaat, laat een wedstrijd verdwijnen waarvan Wikipedia de uitslag nog niet heeft.
- **Alternatieven:** een wedstrijd uit het programma halen zodra de dag voorbij is (de wedstrijd verdwijnt dan zonder uitslag); een uitgestelde wedstrijd als volgende wedstrijd tonen (staat dan weken bovenaan zonder datum).
- **Later:** zie _De vorige en de volgende wedstrijd volgen uit de aanvangstijd, en een wedstrijd zonder uitslag zegt dat na twee uur_.
  De uitgestelde wedstrijd zonder nieuwe datum, het blok met twee wedstrijden en de statistieken op de status `played` blijven zoals ze waren.
- **Later:** zie _Een geannuleerde wedstrijd staat in Uitslagen en niet in Programma_ (3 november 2026): het programma is ook niet elke wedstrijd die niet gespeeld is; een geannuleerde wedstrijd staat er niet in.

## Een wedstrijd is een regel zonder link en zonder clubwapen

- **Datum:** 26 oktober 2026
- **Besluit:** het component `Match` toont de competitie en de ronde, de twee clubs met de uitslag ertussen, en daaronder de aftrap, "Thuis" of "Uit" en het stadion.
  De thuisclub staat eerst en de regel zegt ook "Thuis" of "Uit", zodat een bezoeker niet hoeft af te leiden uit de volgorde.
  De uitslag is "2–0" vanaf de kant van de thuisclub, en een schermlezer hoort "2 tegen 0".
  De aftrap is een `Time` in Nederlandse tijd, het weekend ("weekend 12–14 februari", met de eerste dag voor machines) zolang de tijd niet bekend is, en bij een uitslag alleen de dag.
  De wedstrijd heeft geen link, want een pagina per wedstrijd is #108, en er zijn alleen namen, geen clubwapens.
- **Waarom:** de namen dragen de regel voor iedereen, ook met een schermlezer, en een wapen is een afbeelding van een ander, met rechten die we niet hebben.
- **Alternatieven:** alleen de volgorde van de clubs voor thuis en uit (niet te zien voor wie het niet weet); een kolommentabel voor de wedstrijden (breed, en op een telefoon moet hij zijwaarts scrollen).
- **Later:** zie _De regel van een wedstrijd zegt niet "Thuis" of "Uit"_ en _De volgorde van de regels van een wedstrijd hangt af van de competitie_ (3 november 2026).
  De regel noemt "Thuis" en "Uit" niet meer, en de competitie en de ronde staan niet altijd bovenaan.
  De thuisclub staat nog eerst, de uitslag is nog "2–0" vanaf de thuiskant, en de aftrap is nog een `Time`.
- **Later:** zie _De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt_ (7 november 2026).
  Een wedstrijd met zo'n pagina heeft wel een link, "Het verslag", als laatste regel van zijn plek in de lijst; de andere wedstrijden blijven een regel zonder link, en er zijn nog steeds geen clubwapens.
  Sinds 16 november 2026 heeft ook een geplande wedstrijd zonder verslag een pagina, en zijn link zegt "Voorbeschouwing" (zie _Elke geplande wedstrijd heeft een pagina op het gewone adres, de Voorbeschouwing_).
- **Later:** zie _De regel met de clubs is de link naar de pagina van de wedstrijd_ (16 november 2026): de link is de regel met de twee clubs en de uitslag, niet meer een aparte regel met "Het verslag", "Voorbeschouwing" of "Live".

## De stand is een tabel met een scrollgebied en een korte vorm voor de zijbalk

- **Datum:** 26 oktober 2026
- **Besluit:** het component `StandingsTable` is een echte `table` met een bijschrift met de dag waarvoor de stand geldt, kolomkoppen met `scope` en een rijkop met de club.
  - De kolommen zijn: positie, club, gespeeld, gewonnen, gelijk, verloren, doelpunten voor, doelpunten tegen, doelsaldo en punten.
    De punten staan achteraan, zoals bij elke stand, en zijn vet, omdat de stand daarop is gesorteerd.
  - De koppen zijn afkortingen met één letter waar dat kan: G, W, G, V en P, en DV, DT en DS.
    G staat voor gespeeld en voor gelijk.
    De projecteigenaar koos dit op 26 oktober 2026, want supporters begrijpen twee keer G beter dan een andere letter voor gespeeld.
  - Wie ziet, leest de afkorting; de `title` geeft het volle woord onder een muis.
    Een schermlezer hoort in elke kop het volle woord (verborgen tekst naast de afkorting), dus de twee G's klinken verschillend.
    De volledige tabel heeft ook een regel eronder met alle afkortingen en hun woorden, want een `title` laat een telefoon niet zien.
    De korte vorm in de zijbalk heeft die regel niet (de projecteigenaar, 26 oktober 2026).
  - Het bijschrift is kort, "Stand op 18 oktober 2026", omdat het met de tabel meescrolt in het gebied en anders afgeknipt wordt op een telefoon.
    Het is nu niet meer te zien, zie _De stand toont de dag niet_.
  - Met alle kolommen staat de tabel in een eigen gebied dat zijwaarts scrolt, met `role="region"`, een naam en `tabindex="0"`, zodat het toetsenbord erbij kan en de pagina zelf niet zijwaarts scrolt.
  - De korte vorm (`columns="compact"`) laat gewonnen, gelijk, verloren en de doelpunten weg en past in de zijbalk zonder te scrollen.
    Het blok "Stand" op de homepage toont maar drie clubs, met sc Heerenveen in het midden: de club erboven en de club eronder, met hun echte plaats.
    Staat sc Heerenveen bovenaan of onderaan, dan zijn het de eerste of de laatste drie (`standingsAround` in `src/matches.ts`).
    De projecteigenaar koos dit op 26 oktober 2026; de volledige stand staat op `/wedstrijden`.
  - De rij van sc Heerenveen is vet, heeft een balk aan het begin en een schermlezer hoort "(onze club)" achter de naam.
- **Waarom:** de volledige tabel is op een telefoon te breed voor de pagina, en het scrollgebied houdt hem bruikbaar tot 400% inzoomen (1.4.10).
  De korte vorm laat op de homepage zien waar het om draait: positie, gespeeld, punten en doelsaldo.
- **Alternatieven:** de tabel kolommen laten weglaten met CSS op een telefoon (de volle woorden en de kolommen zijn dan niet te bereiken); altijd de korte vorm (de volledige stand ontbreekt dan op de pagina).
- **Later:** zie _De stand toont alleen gespeeld en punten, en de volledige stand heeft een balk voor de punten_.
  De kolommen W, G, V en D zijn vervallen, het scrollgebied met `label` ook, en de korte vorm verschilt nog door de balk en de uitleg van de afkortingen.
- **Later:** zie _De stand toont geen doelpunten voor en tegen_.
  De kolommen DV en DT zijn vervallen en DS heet nu D, en het bijschrift met de dag is niet meer te zien (zie _De stand toont de dag niet_); de tabel heeft nog positie, club, G, W, G, V, D en P, en de korte vorm laat alleen gewonnen, gelijk en verloren weg.
- **Later:** zie _De punten staan voor het doelsaldo in de standtabel_.
  De punten staan niet meer achteraan: de kolommen zijn nu positie, club, G, W, G, V, P en D.
- **Later:** zie _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_.
  De afkortingen DV, DT en DS bestaan niet meer; het doelsaldo is S, en de letters komen uit één lijst.
- **Later:** zie _In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam_.
  De punten blijven vet, maar de rij van sc Heerenveen is het niet meer: de achtergrond, de kleur, de balk en "(onze club)" markeren haar.

## De bronvermelding van Wikipedia is een component met een link per pagina

- **Datum:** 26 oktober 2026
- **Besluit:** `WikipediaCredit` zegt "Bron: Wikipedia (CC BY-SA 4.0)", linkt naar elke pagina waar het blok gegevens van heeft en naar de geschiedenis ervan, noemt de tijd van de laatste keer lezen in Nederlandse tijd en zegt dat onze wedstrijdgegevens ook CC BY-SA 4.0 zijn.
  `/wedstrijden` heeft die volledige vorm, voor alle pagina's die de import las.
  De tijd is de laatste `read_at` van die pagina's uit `wikipedia_pages`.
  De twee kleine blokken op de homepage zeggen alleen "Bron: Wikipedia", zonder links (de projecteigenaar, 26 oktober 2026), want de volledige bronvermelding staat een klik verder, op `/wedstrijden`.
  `WikipediaCredit` heeft daarvoor de korte vorm `compact`.
  De link naar de geschiedenis zegt voor een schermlezer van welke pagina hij is.
  "CC BY-SA 4.0" linkt naar de licentie.
  Zijn er geen pagina's gelezen, zoals bij een lege database, dan staan er geen gegevens en dus ook geen bronvermelding.
- **Waarom:** principe 4 van de Redactie vraagt altijd de bron, en de licentie vraagt de naam en een link.
  Een component zorgt dat een pagina er niet omheen kan.
  De geschiedenis van de pagina noemt de auteurs, zoals de licentie vraagt.
- **Alternatieven:** de volledige vorm onder elk blok (de specificatie; lang voor een kaart in de zijbalk); één vaste link naar de pagina van het seizoen (de beker en het programma staan op andere pagina's); de licentie niet linken (dat vraagt de licentie wel).
- **Hoe:** de seed zet ook de pagina's van de verzonnen wedstrijden in `wikipedia_pages` (`madeUpWikipediaPages`), zodat de bronvermelding er op acceptatie en in de toegankelijkheidscontrole ook is.
- **Later:** zie _De bronvermelding staat in een doorzichtige kaart, zonder link naar de geschiedenis_.
  De bronvermelding linkt niet meer naar de geschiedenis van de pagina's en staat op `/wedstrijden` in een kaart zonder zichtbare rand en achtergrond.
- **Later:** zie _De bron staat bij de wedstrijden, per bron_ (8 november 2026): een pagina met wedstrijden uit het archief van de oude fansite noemt het archief, naast Wikipedia of in plaats ervan.
- **Later:** zie _De kaart Wedstrijden op home toont de vorige ontmoeting, de vorm van de tegenstander en de scheidsrechter_ (9 november 2026): de korte bronvermelding staat nu één keer onder de kaart Stand, als "Wedstrijden en stand: Wikipedia", en niet meer onder elke kaart.

## De bronvermelding staat in een doorzichtige kaart, zonder link naar de geschiedenis

- **Datum:** 26 oktober 2026
- **Besluit:** de bronvermelding van Wikipedia staat in een kaart met dezelfde opvulling aan de zijkanten als de andere kaarten maar zonder zichtbare rand en achtergrond (`Card` met `surface="transparent"`), en linkt alleen naar de pagina van Wikipedia, niet naar zijn geschiedenis.
  Ze zegt dus "Bron: Wikipedia (CC BY-SA 4.0), pagina: Eredivisie 2026/27", de tijd van de laatste keer lezen en dat onze wedstrijdgegevens ook CC BY-SA 4.0 zijn.
  `WikipediaCredit` heeft de eigenschap `historyHref` niet meer.
- **Waarom:** de tekst staat dan op één lijn met de tekst in de kaarten erboven.
  Eén link is rustiger, en Wikipedia aanvaardt een link naar het artikel als bronvermelding.
- **Hoe:** de kaart zit in `SourceCredit` van de site, niet in `WikipediaCredit`, want de korte vorm onder de blokken op de homepage staat al in een kaart en die tekst staat al op één lijn met de rest.
  De rand van de doorzichtige kaart blijft in de lay-out, zodat de tekst op dezelfde plek staat als in een kaart met een rand.
  Boven en onder heeft hij geen opvulling: die telde bij de ruimte van 2 rem tussen de cellen op en gaf bijna 3,5 rem tussen de laatste kaart en de tekst, wat de projecteigenaar te veel vond (26 oktober 2026).
  In forced colours heeft hij de kleur van de achtergrond, zodat hij ook daar niet te zien is.
- **Alternatieven:** de bronvermelding zonder kaart laten (de tekst staat dan aan de rand van de kolom, naast de tekst in de kaarten); de link naar de geschiedenis houden (volledig, maar twee links in een zin die voor het oog een bijzaak is).
  **Let op:** de CC BY-SA vraagt een aanduiding van de auteurs op een redelijke manier; een link naar het artikel voldoet volgens de uitleg van Wikipedia over hergebruik, maar geen jurist heeft dat getoetst.
- **Later:** zie _De bronvermelding van Wikipedia staat dicht in een uitklap_.
  De volledige vorm is een `details` met "Bron: Wikipedia" in de `summary`; de licentie, de pagina's, de tijd van het lezen en de zin over onze gegevens staan in de uitklap.
  De doorzichtige kaart, het ontbreken van een link naar de geschiedenis en de korte vorm blijven.

## De bronvermelding van Wikipedia staat dicht in een uitklap

- **Datum:** 1 november 2026
- **Besluit:** de volledige vorm van `WikipediaCredit` is een `details` met een `summary` die "Bron: Wikipedia" zegt, en staat dicht voor elke pagina, ook als er maar één is (de projecteigenaar, 1 november 2026).
  De uitklap heeft de licentie "CC BY-SA 4.0" met zijn link, de pagina's met hun links, "Laatst gelezen op …" en de zin dat onze gegevens ook CC BY-SA 4.0 zijn.
  De `summary` heeft geen link, want een klik doet dan twee dingen.
  De korte vorm (`compact`) verandert niet.
- **Waarom:** op Tegenstanders staat een link naar elk seizoen, en de bronvermelding was langer dan de lijst erboven.
  "Bron: Wikipedia" is zonder klik te zien, zoals principe 4 van de Redactie vraagt, en de licentie en de pagina's zijn één klik verder.
  Eén vorm is makkelijker te leren dan een vorm die afhangt van het aantal pagina's.
- **Hoe:** een gewone `details`, zonder script: het werkt met het toetsenbord (Enter en spatie), een schermlezer meldt dat hij is in- of uitgeklapt en de browser zoekt ook in de dichte tekst.
  Het pijltje is het icoon `arrow-down` in de kleur van de metatekst; het draait een halve slag als hij open is, met de tijden van de beweging, dus bij "minder beweging" klapt het om zonder te draaien.
  De regel van de `summary` is minstens 44 pixels hoog om te raken met een duim.
  De controle op de pagina's (`checkPage`) klapt elke `details` open voor axe, want axe slaat ingeklapte tekst over.
- **Alternatieven:** alleen inklappen bij veel pagina's (twee vormen om te leren, en de grens is willekeurig); "Bron: Wikipedia (CC BY-SA 4.0)" met een link in de `summary` (een klik doet twee dingen); de pagina's weglaten (de licentie vraagt een aanduiding van de auteurs, en die staat in de link naar het artikel).
- **Later:** zie _De uitklap van de bronvermelding van Wikipedia gaat zacht open en dicht_.
  De uitklap springt niet meer, maar gaat over met zijn hoogte en zijn doorzichtigheid.

## De uitklap van de bronvermelding van Wikipedia gaat zacht open en dicht

- **Datum:** 1 november 2026
- **Besluit:** de uitklap van `WikipediaCredit` gaat over met zijn hoogte en zijn doorzichtigheid, bij openen en bij sluiten, met `--hf-motion-duration-short` en `--hf-motion-ease-change`: dezelfde duur en curve als het pijltje.
  Een browser die het niet kan, laat de uitklap springen zoals voorheen.
  Wie om minder beweging vraagt, ziet geen overgang, want de duur is dan 0 s.
  Dit is de ene uitzondering op de regel van het hoofdstuk Beweging dat wat opent of sluit niet van hoogte wisselt (de projecteigenaar, 1 november 2026).
- **Waarom:** het pijltje draaide zacht terwijl de tekst sprong, en dat voelde ongemaakt.
  De uitklap is een klik van de bezoeker zelf.
  Hij staat onderaan een pagina en de tekst ervan is kort.
  Daarom is een hoogte die meebeweegt hier te dragen, en elders blijft de regel gelden.
- **Hoe:** alleen CSS, in `wikipedia-credit.css`, achter `@supports (interpolate-size: allow-keywords) and selector(::details-content)`.
  `interpolate-size: allow-keywords` laat de browser naar `auto` bewegen, en `::details-content` is het vak dat de browser met de hoogte en de doorzichtigheid laat bewegen.
  `content-visibility` gaat mee in de overgang (`allow-discrete`): tijdens het sluiten blijft de tekst zichtbaar, en daarna is hij weg voor het toetsenbord en de schermlezer, zoals bij een gewone dichte `details`.
  Het vak knipt zijn hoogte af.
  Daarom heeft het opvulling zo breed als de focusring (3 pixels dik, 2 pixels ervandaan) en een gelijke negatieve marge.
  Zo wordt de ring van een link op de eerste of de laatste regel niet afgesneden, en blijft het vak even hoog.
  De `details` heeft `display: flow-root`, anders valt de negatieve marge onderaan samen met die van de `details` zelf.
  De `summary` heeft `position: relative` en `z-index: 1`, want het vak reikt 5 pixels onder de regel en nam anders de onderste 5 pixels van een klik weg.
  Het element en de bediening zijn niet veranderd: Enter en spatie, de melding "uitgeklapt" en "ingeklapt" en de zoekfunctie van de browser werken zoals eerst.
  Een test (`wikipedia-credit-css.test.ts`) bewaakt de middelen en dat de duur en curve gelijk zijn aan die van het pijltje.
- **Browsers:** gemeten in Chromium 152 (de browser van het Browser-paneel van Claude en die van Playwright) en in WebKit van Playwright, op 390 en 900 pixels breed.
  In Chromium gaat de uitklap zacht over.
  WebKit kent `::details-content`, maar nog niet `interpolate-size`, dus daar springt de uitklap, en dat is de bedoelde terugval.
  Firefox en Safari op een iPhone zijn niet gemeten.
  Firefox kent `interpolate-size` ook niet, dus daar springt hij naar verwachting ook.
  Zodra Safari en Firefox beide kennen, gaat de uitklap daar vanzelf zacht.
- **Geen schokjes:** de pagina zelf springt niet.
  Bij het openen blijft de `summary` op dezelfde plek op het scherm en groeit de pagina eronder; bij het sluiten, ook midden op de pagina, blijft hij op zijn plek en krimpt de pagina eronder.
  Dat is gemeten per beeld met `requestAnimationFrame` op `/statistieken/tegenstanders`, met de scrollpositie, de hoogte van het document en de plaats van de `summary`.
  Eén geval blijft over: de bezoeker staat helemaal onderaan met de uitklap open en sluit hem.
  Het document wordt dan korter dan de pagina is gescrold, en de browser trekt de scrollpositie elk beeld mee.
  De pagina schuift dan soepel mee in dezelfde 0,2 seconde en de `summary` zakt 156 pixels op een telefoon, tot het document zijn nieuwe lengte heeft.
  Er is geen sprong, maar de `summary` blijft in dat ene geval niet op zijn plek, en de projecteigenaar neemt dat voor lief (1 november 2026).
  Dat te voorkomen vraagt ruimte onderaan de pagina die voor elke bezoeker verandert hoe de pagina eindigt, of een script.
- **Alternatieven:** een script dat de hoogte meet en zet (kost een clientcomponent voor één uitklap, en bewaart staat); `max-block-size` met een vaste waarde (een getal dat verkeerd wordt zodra de tekst langer is, en een eigen getal naast de tokens); alleen de doorzichtigheid laten bewegen (de uitklap blijft dan springen, en dat vroeg de projecteigenaar niet); extra ruimte onderaan de pagina (zie hierboven); `scrollIntoView` na het openen (de tekst staat al in beeld, want de footer geeft ruimte, en het is een script).
- **Later:** vult _Beweging heeft vaste duren en curves, en valt bij minder beweging op één plek weg_ (27 oktober 2026) aan: de regel dat wat opent of sluit niet van hoogte wisselt, kent nu deze ene uitzondering.
- **Later:** vult _De bronvermelding van Wikipedia staat dicht in een uitklap_ (1 november 2026) aan: de uitklap springt niet meer, hij gaat over met zijn hoogte en zijn doorzichtigheid.

## Zoeken in koppen, afleveringen en artikelen, met LIKE

- **Datum:** 26 oktober 2026
- **Besluit:** de zoekpagina zoekt in de titels van berichten en podcastafleveringen die de site toont en in de titel en inleiding van de artikelen van de redactie, met `LIKE` waarbij alle woorden moeten voorkomen.
  De resultaten staan met de nieuwste bovenaan.
- **Waarom:** het zijn de teksten die we zelf bewaren en tonen.
  Forumonderwerpen bewaren we maar een handvol van, dus de dekking zou slecht zijn.
  `LIKE` vindt ook woorden van twee letters (LC, VI, AZ) en een deel van een woord, en hangt niet af van een instelling van de hosting.
  Bij enkele duizenden berichten per jaar is een zoekopdracht zonder index snel genoeg: op een database met 10.000 berichten duurt ze 7 tot 14 milliseconden.
- **Hoe:** `searchPublic` in `packages/db/src/queries.ts` doet twee vragen, een op `items` en een op `articles`, en voegt de nieuwste resultaten samen.
  Het aantal resultaten komt uit dezelfde vraag, met `count(*) over ()`.
  Elk woord is `LIKE '%woord%' escape '|'`: `%`, `_` en `|` krijgen een escape-teken, zodat `%`, `_` en `\` zichzelf zoeken.
  Hoofdletters en accenten tellen niet door de collatie `utf8mb4_unicode_ci` van de kolommen, die `search.test.ts` van `@fansite/db` controleert.
  Een bericht telt mee onder dezelfde voorwaarden als op de homepage (`isShown`, een bron die aanstaat, niet later dan nu), een artikel als het gepubliceerd is.
- **Alternatieven:** FULLTEXT in MariaDB (rangschikt op passendheid, maar vindt woorden korter dan de minimale lengte niet en hangt af van een serverinstelling die we niet kennen); alleen koppen (podcasts en artikelen blijven onvindbaar); ook forumonderwerpen (onvolledig).

## De zoekpagina staat in de footer, met de lijst met spelers in de zijbalk

- **Datum:** 26 oktober 2026
- **Besluit:** "Zoeken" is een item van het menu in de footer, het eerste, en leidt naar `/zoeken`, met het formulier en de resultaten in de hoofdkolom en de lijst met spelers in de zijbalk (op een smal scherm eronder).
  Het hoofdmenu verandert niet.
- **Waarom:** er is nog weinig inhoud, en de header moet nog een nieuw ontwerp krijgen, zei de projecteigenaar op 26 oktober 2026.
  Een gewone link werkt zonder JavaScript, en de footer heeft al de andere pagina's over de site zelf.
  De lijst helpt als je niet weet waar je naar zoekt, en zonder vraag staat ze direct onder het formulier.
- **Nadeel:** de zoekpagina is minder zichtbaar dan in het hoofdmenu, en het menu in de footer wijst de huidige pagina niet aan.
- **Hoe:** het formulier en de resultaten staan samen in één kaart, zodat de zijbalk er op een breed scherm gelijk mee begint.
  Voor een zoekvraag, als er nog geen resultaten zijn, heeft de kaart het blauwe vlak (`surface="soft"`); met resultaten is ze wit, zoals de andere kaarten.
  **Later (#1250):** de kaart met het zoekveld is warm, met en zonder resultaten.
  Boven de lijst met spelers staat "Zoek snel op een achternaam."
  De lijst staat na de resultaten in de bron, dus onder de resultaten op een smal scherm, en ze is van `players` van het lopende seizoen (`listSquad`), per positie.
  Elke naam is een gewone link naar `/zoeken?q=<achternaam>`, met de zoekterm uit de tabel.
  De bronvermelding onder de lijst is `WikipediaCredit`, met het woord `selectiegegevens` voor onze eigen gegevens (eigenschap `data`), want de standaardzin noemt de wedstrijdgegevens.
  `listSquad` is de ene plek die bepaalt wie in de lijst staat: de vlag `in_squad` van #333 is één voorwaarde in de `where` van die vraag (zie _Spelers hebben een vaste `id`, en doelpunten verwijzen ernaar_).
- **Alternatieven:** een item in het hoofdmenu (zoals het issue voorstelde: zichtbaarder, maar het menu breekt op een telefoon al af en de header krijgt een nieuw ontwerp); een zoekveld in de kop op elke pagina (altijd een stap dichtbij, maar breed en het vraagt een ontwerp van de kop); de lijst altijd boven de resultaten (prominent, maar op een telefoon schuiven de resultaten naar beneden).
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): de pagina staat op `/nieuws/zoeken` en staat ook in de balk van Nieuws.
  Het item "Zoeken" in de footer blijft en wijst naar het nieuwe adres; `/zoeken` vervalt zonder omleiding.

## De zoekpagina laat woorden van één teken niet toe, toont hoogstens 100 resultaten en staat niet in de sitemap

- **Datum:** 26 oktober 2026
- **Besluit:** een vraag met een woord van één teken, zoals "a" of een los streepje in "Heerenveen - Ajax", krijgt een uitleg bij het veld en doet niets in de database.
  De pagina laadt in stappen van vijf tot hoogstens 100 resultaten, en zegt daarna dat dit de nieuwste zijn en dat meer woorden minder resultaten geven.
  `/zoeken` staat niet in `pages.ts` en dus niet in de sitemap, maar de teller van het bezoek telt de pagina, zonder de vraag.
- **Waarom:** het issue zegt "woorden van minstens 2 tekens", en een woord van één teken vindt vrijwel alles en kost de hosting het meeste.
  Zwijgend weglaten zou een andere vraag stellen dan de bezoeker typte.
  Zonder grens zou `?aantal=` de hosting op te veel rijen laten werken; 100 is ook wat de homepage toont.
  Een pagina met resultaten is `noindex`, dus een zoekmachine heeft niets aan een regel in de sitemap.
- **Nadeel:** "Heerenveen - Ajax" werkt niet; de bezoeker moet het streepje weglaten.
  Er is geen archief voor wie verder terug wil zoeken (#26).
- **Alternatieven:** woorden van één teken stilzwijgend negeren (de vraag verandert zonder dat de bezoeker het ziet); geen grens aan het aantal resultaten (een bezoeker kan de database zwaar belasten met een adres); de pagina in de sitemap (een zoekmachine zou pagina's overslaan die `noindex` zijn).
- **Hoe:** `Input` van het designsysteem krijgt het type `hidden`, voor de knop "Laad 5 meer", die de vraag meeneemt in een `GET`-formulier.
  `NewsItem` krijgt `internal` voor een artikel van de redactie, zodat het pictogram voor een link naar een andere site wegblijft.
- **Later:** er is nu een archief voor wie verder terug wil, zie _Het nieuwsarchief staat op `/nieuws`, met 50 koppen per pagina en een filter per bron_; het zoeken blijft `/zoeken`.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): de pagina staat op `/nieuws/zoeken` en niet meer op `/zoeken`.
  De regels voor woorden van één teken, de grens van 100 resultaten, de sitemap en de teller blijven.

## Een gepubliceerd anker staat in `src/anchors.ts`, en de rooktest bewaakt het

- **Datum:** 26 oktober 2026
- **Besluit:** `apps/site/src/anchors.ts` bevat per pagina de ankers die we hebben gepubliceerd.
  De rooktest (`checkAnchors`) faalt als een van die ankers niet meer op zijn pagina staat, als een kop met een anker er niet in staat, en als een `id` twee keer op een pagina voorkomt, ook als het botst met het `id` van iets anders, zoals `nieuws-3` op de homepage.
  Een pagina die verhuisd is, moet blijvend doorverwijzen (301 of 308), en de rooktest zoekt het anker op de pagina waar de doorverwijzing eindigt.
  Een anker weghalen is een keuze: je haalt het uit de lijst, of je laat het als oud anker (`aliases`) staan.
  Op Updates hoort bij elke versie in `CHANGELOG.md` een anker, dus een nieuwe versie hoeft niet in de lijst.
- **Waarom:** een anker is een belofte aan wie ernaar linkt.
  Een lijst in de repository en één controle in de rooktest, die de gebouwde pagina's al ophaalt, is de lichtste vorm die een verdwenen anker vangt.
  De lijst is ook de plek waar je ziet wat we beloven.
- **Gevolg:** de kop van een versie op Updates heet nu `versie-0-1-0`, want een punt hoort niet in een anker.
  Het oude `versie-0.1.0` blijft als oud anker, en de feed linkt er nog naar, omdat die link de `guid` is en een nieuwe `guid` elke versie als nieuw toont in een feedlezer.
  De kop van `/wedstrijden` met de wedstrijden zonder tegendoelpunt heet nu `de-nul-gehouden`, met `nul-gehouden` als oud anker.
  `/bronnen` heeft ankers voor elk soort bron (`nieuws`, `podcasts`, `forum`, `club`, `video`) en voor de twee kaarten in de zijbalk (`voorstellen`, `uitgever`).
  De Engelse `id`'s die daar alleen voor `aria-labelledby` dienden (`news-heading`) zijn daarvoor vervangen, want een kop met een anker heeft een Nederlands `id`.
  `/podcasts` heeft geen anker: de kop "Over" met de naam van de podcast staat er alleen bij een gekozen podcast, en niemand linkt naar dat deel.
- **Alternatieven:** een controle op de bronbestanden in plaats van de gebouwde pagina's (ziet niet wat de bezoeker krijgt, en niet de ankers die uit gegevens komen); alle ankers uit de pagina's halen en bewaren in een bestand dat de build maakt (de lijst is dan geen keuze meer, maar een afspiegeling); een toets in de e2e-controle in de browser (trager, en axe toetst dit niet).
- **Later:** op `/bronnen` staat een derde kaart in de zijbalk, de nieuwsbrief van de LC, met het anker `nieuwsbrief-lc`.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): de ankers van de negen kaarten met cijfers, zoals `de-nul-gehouden` met het oude `nul-gehouden`, verhuizen naar `/statistieken`.
  Op `/wedstrijden` breken ze, zonder omleiding.

## De themaschakelaar is één knop rechtsboven in de header

- **Datum:** 27 oktober 2026
- **Besluit:** de header heeft rechtsboven één schakelknop zonder tekst, met een gevulde zon in het lichte thema en een gevulde maan in het donkere.
  De knop is rond.
  In rust is hij ingehouden: alleen het pictogram, zonder rand en vulling.
  Onder de muis (alleen met een muis), ingedrukt en bij focus komen de rand en de vulling terug.
  De footer heeft geen schakelaar meer.
  De drie toestanden achter de knop blijven zoals ze waren.
- **Hoe:** de knop is het nieuwe component `ThemeButton` van het designsysteem, want de sjablonen van de site bevatten geen HTML.
  De naam is "Donker" en `aria-pressed` is waar in het donkere thema, dus een schermlezer hoort de naam en de stand.
  Het pictogram is 26 pixels in een knop van 44 bij 44 pixels.
  In rust is het pictogram blue-400 (5,3:1 in licht en 4,2:1 in donker op de header, boven de 3:1).
  Onder de muis, ingedrukt en bij `:focus-visible` is het blue-50, met een rand van blue-200 op 55% en een vulling van blue-200 op 14%.
  De overgang duurt 0,2 seconde en valt bij "minder beweging" weg.
  Onder de muis geldt alleen met `hover: hover`, zodat er na een tik op een telefoon niets blijft oplichten.
  Ingedrukt (`:active`) geldt ook op touch.
  De focusrand is blue-300, 3 pixels, met 2 pixels ruimte.
  Vier nieuwe tokens geven de kleuren: `--hf-colour-icon-on-header-quiet`, `--hf-colour-border-on-header-strong`, `--hf-colour-background-on-header-hover` en, voor de lijn boven het menu, `--hf-colour-border-on-header`.
  `ThemeToggle` van de site houdt de logica (`theme.ts`, `public/theme.js` en de sleutel `fansite-theme` veranderen niet) en tekent nu een `ThemeButton`.
  De knop is er pas na het hydrateren, dus zonder JavaScript heeft de eerste rij alleen het logo en is de HTML voor iedereen gelijk.
  De focus gaat van het logo naar de themaknop en dan naar het menu.
  Dat is ook de volgorde op het scherm: de knop staat in de eerste rij en het menu in de tweede.
- **Waarom:** de knop staat op de eerste plek waar een bezoeker hem verwacht, en wie hem zoekt hoeft niet naar de footer.
  Het menu krijgt de ruimte die de twee knoppen nodig hadden.
  Het pictogram toont het thema dat je ziet en `aria-pressed` zegt het ook; zo is de stand niet alleen aan kleur te zien.
  Het besluit van 24 oktober 2026 koos twee knoppen omdat een knop die naar het tegenovergestelde schakelt minder duidelijk zegt welk thema je ziet.
  Een schakelknop met een pictogram voor de stand en `aria-pressed` lost dat op.
- **Alternatieven:** twee knoppen in de header; die nemen de ruimte in die het menu nodig heeft.
  Of één knop waarvan het pictogram het thema toont waar je naartoe gaat (een maan in het lichte thema); dat wordt vaak verkeerd gelezen als de stand.
  Of de schakelaar ook in de footer houden; dat zijn twee plekken die gelijk moeten blijven.
  Of de knop met `SegmentedControl` bouwen; dat component is voor een keuze uit een paar opties met tekst, en blijft in het designsysteem voor andere plekken.
- **Later:** vervangt _Licht of donker: twee knoppen, drie toestanden, en een keuze gelijk aan het systeem wordt vergeten_ (24 oktober 2026) voor de plek en het aantal knoppen.
  De drie toestanden en het vergeten van een keuze gelijk aan het systeem blijven.
- **Later:** zie _Onder de muis en bij focus toont de themaknop het thema waar je naartoe gaat_ (27 oktober 2026).
  Het pictogram in rust, de naam, `aria-pressed` en de kleuren blijven; alleen onder de muis en bij focus is het pictogram dat van het andere thema.

## Het hoofdmenu staat in een eigen rij onder de sitenaam

- **Datum:** 27 oktober 2026
- **Besluit:** het hoofdmenu staat in een eigen rij onder het logo, met een dunne lijn erboven (1 pixel, blue-200 op 35%).
  Alle onderdelen staan in blue-50 (14,5:1 in licht en 11,4:1 in donker op de header), gewicht 500 en een lettergrootte die meegroeit met het venster (`clamp(1rem, 0.86rem + 0.69vw, 1.25rem)`: 16 pixels op 320 pixels breed, 20 pixels vanaf 900 pixels), met 1 rem tussen de onderdelen en minstens 44 pixels hoog.
  De huidige pagina heeft dezelfde tekstkleur en een rode streep van 3 pixels op 0,35em onder de tekst, zonder afbreking bij letters met een staart.
  Forum staat rechts en houdt zijn pictogram; er staat geen scheidingslijn tussen de onderdelen.
  Hoe een onderdeel eruitziet onder de muis, ingedrukt of bezocht, blijft zoals het was, behalve dat de streep onder de muis nu op dezelfde plek staat als de rode streep van de huidige pagina (0,35em onder de tekst, zonder afbreking).
- **Hoe:** de header is een raster met twee kolommen, de eerste voor het logo en de tweede voor de themaknop, en het menu beslaat beide kolommen op een eigen rij.
  Zo staat het menu op elke breedte onder het logo, ook als er naast het logo plek over is, en blijft het in de kolom van de pagina, in lijn met de inhoud.
  Forum staat rechts doordat het laatste onderdeel van het menu in de header een automatische marge aan het begin heeft.
  Tussen de lijn en het menu zit 0,25 rem, en onder het menu 0,4375 rem.
  Boven het logo zit 0,75 rem, tussen het logo en de lijn 0,25 rem en tussen het logo en de knop 0,5 rem, zodat de header ongeveer 128 pixels hoog is op een breed scherm.
  Op 320 pixels past "FANSITE sinds 1997" door die 0,5 rem net op één regel; met 1 rem miste het 2 pixels, en kwam "sinds 1997" op een eigen regel.
  `text-wrap: balance` op de tekst van het logo verdeelt de regels over de breedte.
  Het logo staat in de link om het logo bovenaan de regel (`vertical-align: top`), zodat de link zo hoog is als het logo en niet als een regel tekst: daarvoor zat er 7 pixels onder het logo.
  Een flexcontainer om het logo zou de onderstreping van de link op het logo doorgeven, dus het logo blijft een inline-element.
  Op 390 pixels staan de vier onderdelen op één rij; op 320 pixels gaat Forum naar een tweede rij en blijft rechts staan.
- **Waarom:** naast het logo had het menu weinig ruimte, vooral op een smal scherm, waar het onder het logo ombrak.
  Een eigen rij geeft elk onderdeel dezelfde plek op elke breedte.
- **Alternatieven:** het menu naast het logo houden; dan blijft de ruimte krap.
  Of de onderdelen in het halfvet houden (gewicht 600) of in een eigen, lichtere balk zetten; de eigenaar koos op het canvas voor een lijn erboven, en bij het bouwen voor gewicht 500 (eerst 400).
  Of grotere afstanden tussen de onderdelen; dan valt Forum op 390 pixels op een tweede rij.
  Of het menu inklappen achter een knop op een smal scherm; dat verbergt de belangrijkste links.
- **Later:** vervangt de opmaak van _Het hoofdmenu begint met Nieuws, en de huidige pagina krijgt een rode streep_ (22 oktober 2026): halfvet en de lichtblauwe kleur zijn gewicht 500 en de lichtste kleur geworden.
- **Later:** zie _Het hoofdmenu is 16 tot 18 pixels en wordt vetter, de huidige pagina nog vetter_ (27 oktober 2026) voor de maat en het gewicht: nu 600 en 16 tot 18 pixels, en de huidige pagina op 800 met zijn rode streep.
- **Later:** zie _Het hoofdmenu en het submenu zijn één `nav` tussen de `header` en de `main`, met een geneste lijst_ (28 oktober 2026): het menu staat niet meer in de `header` maar in een `nav` direct erna, op hetzelfde blauw.
  De rij, de lijn erboven, de afstanden, het gewicht en de maten blijven zoals ze zijn.
- **Later:** zie _Het hoofdmenu krijgt een knop "Meer" bij zes of meer onderdelen_ (28 oktober 2026): een menu met zes of meer onderdelen en een `moreLabel` heeft op een smal scherm de knop "Meer" in plaats van een rij die omloopt.
  Bij vijf onderdelen of minder blijft de rij zoals hij was, en de knop "Meer" is een knop in de rij, geen menuknop die alles verbergt.
- **Later:** zie _Ruimte komt uit vijf stappen, met gemiddeld als vaste keuze_ (31 oktober 2026): de ruimte boven het logo is 1 rem, niet 0,75 rem.
  De ruimte onder het logo en naast de knop blijft 0,25 en 0,5 rem, nu als `--hf-space-xs` en `--hf-space-s`.
- **Later:** zie _Onder 30rem staan de onderdelen van het hoofdmenu gelijk verdeeld over de breedte_ en de twee besluiten daarna in `designsysteem.md` (30 november 2026): onder 30rem staat Forum niet meer apart en vult elke rij de breedte.
  Forum alleen op een tweede rij staat daar links.
  Vanaf 30rem blijft Forum rechts, met 1 rem tussen de onderdelen.
- **Later:** zie _"Sinds 1997" staat achter het motto in de footer, niet meer in het logo_ en _De knoppen in de header gaan naar een volgende rij als het logo de ruimte nodig heeft_ in `designsysteem.md` (30 november 2026): "sinds 1997" staat niet meer in de header, en de header is geen raster meer.

## Onder de muis en bij focus toont de themaknop het thema waar je naartoe gaat

- **Datum:** 27 oktober 2026
- **Besluit:** in rust toont de themaknop het thema dat je ziet.
  Onder de muis (met een muis) en bij focus met het toetsenbord gaat het pictogram over in dat van het andere thema.
  Na een klik blijft het pictogram van het nieuwe thema staan tot de aanwijzer of de focus weggaat.
- **Hoe:** de zon wordt de maan en de maan wordt de zon in 0,4 seconde.
  De duur staat op één plek, in de eigenschap `--hf-theme-button-morph` in `theme-button.css`.
  De kleur, de rand en de vulling blijven 0,2 seconde.
  De schijf van de zon groeit uit tot de maan, en een tweede schijf schuift er van rechtsboven in en drukt de deuk erin.
  De stralen lossen naar buiten op, de knop in.
  Van maan naar zon krimpt de schijf weer, en de stralen komen uit de schijf naar buiten en worden zichtbaar.
  Dat zijn alleen verschuivingen en schalen van twee cirkels en acht lijnen, die allemaal volgen uit één getal (0 is de zon, 1 is de maan).
  Daarom tekent elke browser hetzelfde: Chromium en WebKit, de engine van Safari, getest; Firefox niet getest.
  Met "minder beweging" wisselt het pictogram zonder overgang.
  Het voorbeeld onder de muis is dan nog steeds te zien, en dat is waar het om gaat; een knop die niet wisselt zou onder de muis niets zeggen.
  De knop onthoudt een klik in `data-settled`, en haalt dat weg bij `pointerleave` en `blur`.
  Ingedrukt (`:active`) laat het pictogram niet wisselen: op een apparaat zonder muis blijft het de toestand van het besluit van de themaknop.
  De zon en de maan van de knop zijn eigen tekeningen in `ThemeButton`, want `Icon` tekent maar één pictogram tegelijk.
  Wat een schermlezer hoort, verandert niet: de naam is "Donker", `aria-pressed` volgt het thema dat je ziet, en het pictogram blijft verborgen voor hulpsoftware.
  De zon en de maan zelf blijven dekkend en hebben dezelfde kleur, dus ze halen ook halverwege 3:1 op de header; alleen de stralen worden doorzichtig terwijl ze oplossen.
- **Waarom:** een knop zonder tekst moet laten zien wat er gebeurt als je erop drukt.
  Het pictogram in rust zegt welk thema het is, het voorbeeld onder de muis zegt wat je kiest.
  Zo gaat het niet fout met de vraag wat een zon bedoelt: "nu licht" of "naar licht".
- **Alternatieven:** het pictogram altijd het thema laten tonen waar je naartoe gaat; dat wordt vaak gelezen als de stand, en dat was de reden voor het besluit over de themaknop.
  Of het pictogram niet laten veranderen en alleen een titel (tooltip) tonen; dat is traag, werkt niet met het toetsenbord en niet op touch.
  Of de vorm van de zon laten overgaan in die van de maan met de CSS-eigenschap `d`; Safari kent die niet, en dan is een tweede overgang nodig.
- **Later:** vult het besluit _De themaschakelaar is één knop rechtsboven in de header_ (27 oktober 2026) aan: het pictogram toont het thema dat je ziet in rust, en het andere thema onder de muis en bij focus.

## Een balk onder de kop voor de links naar de kaarten, alleen op een smal scherm

- **Datum:** 27 oktober 2026
- **Besluit:** `/wedstrijden` krijgt op een smal scherm een zandkleurige balk direct onder de kop, buiten `main`, met het label "Op deze pagina:" en een rij links naar de kaarten die zijwaarts scrolt.
  Op een breed scherm is ze er niet: vanaf 56 rem, de breedte waarop `Page.Body` twee kolommen heeft, is ze `display: none`, dus ook voor een schermlezer weg.
  Dit vervangt de rij links als blok in de hoofdkolom, die de projecteigenaar te groot en een beetje kleurloos vond, en waarin de links verdwijnen in de ruimte.
- **Waarom:** de balk staat bij het menu, en daarmee bij de andere navigatie, in een eigen `nav` buiten `main`.
  Een navigatie na de kaart Programma helpt niet om langs het lange programma te komen.
  Bovenaan staat de balk er meteen, met het label erbij.
- **Hoe:** het onderdeel is `Page.Shortcuts`, een label en een lijst links, niet gebonden aan ankers.
  Het getal 56 rem staat in `shortcuts.css`, en `shortcuts-css.test.ts` controleert dat het hetzelfde is als dat van de twee kolommen in `page.css`.
  De zes links staan in `apps/site/src/matchShortcuts.ts`, en een test controleert dat elke link naar een kop op de pagina gaat.
  Een link naar een kaart is het anker op de kop (`#stand`).
  De browser scrolt de kop in beeld en zet het beginpunt voor Tab daar, dus de volgende Tab gaat naar de link in de kop.
- **Alternatieven:** een rij links als blok in de hoofdkolom (het eerste ontwerp); een navigatie die altijd zichtbaar is (neemt ruimte op een breed scherm waar het niet nodig is); een samenvatting met openklappende kaarten (JavaScript en meer klikken); de kaarten opnieuw ordenen met de stand bovenaan (de stand is niet wat de meeste supporters het eerst zoeken).
- **Later:** de balk kent nu een huidige plek: de link naar de kaart waar de bezoeker is, heeft `aria-current="location"` en een rode streep (zie _De balk met links naar de kaarten volgt de pagina_, 28 oktober 2026).
  #286 zei nog dat geen link is gemarkeerd.
- **Later:** zie _Het submenu is een tweede balk in een tint van de kop, zonder label_ (27 oktober 2026).
  Dit besluit zei dat dezelfde balk later de subpagina's kon tonen.
  Dat wordt een eigen onderdeel, `Page.Submenu`, onder het menu en voor deze balk, in een tint van de kop.
  Deze balk blijft zandkleurig in licht, blijft voor ankers, plakt als enige en is vanaf 56 rem nog steeds weg.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): de balk geldt voor `/wedstrijden` en voor `/statistieken`, elk met de links naar zijn eigen kaarten.

## De balk komt via een slot in de layout, een parallelle route

- **Datum:** 27 oktober 2026
- **Besluit:** `layout.tsx` zet een slot `@shortcuts` tussen `Page.Header` en `Page.Body`, en `app/@shortcuts/wedstrijden/page.tsx` vult het met de balk.
  Een pagina zonder eigen route in het slot krijgt een leeg slot (`@shortcuts/page.tsx` voor de homepage, `@shortcuts/[...rest]/page.tsx` voor de rest, en `default.tsx`).
- **Waarom:** de layout zet de inhoud van elke pagina in `Page.Body`, en de balk moet erbuiten staan, over de hele breedte, tussen de kop en `main`.
  Een slot doet dat in de HTML van de server, zonder JavaScript dat de balk verzet, met de leesvolgorde en de tabvolgorde van de pagina.
  De route in het slot hoort bij het pad van de pagina, dus een pagina krijgt de balk door één bestand erbij te zetten.
  Op een pagina waarvan de gegevens niet te lezen zijn, toont de balk niets, want de foutpagina heeft geen kaarten om naartoe te springen.
- **Nadeel:** de lege routes zijn nodig, omdat een slot bij een klik op een link binnen de site anders de balk van de vorige pagina houdt.
  De map `@shortcuts` is geen pagina en geen adres: de tests van het sitemap, de bezoekregels en de gereserveerde adressen slaan hem over.
  Het slot is een segment onder de layout, dus de titelsjabloon van de layout bereikt nu ook de homepage.
  De foutpagina van de homepage zet haar titel daarom met `absolute`, zodat die blijft zoals hij was.
- **Alternatieven:** de balk in `Page.Body` zetten en met CSS naar buiten trekken (breedte, marges en de randen van het scherm moeten dan kloppen op elke breedte); de balk met JavaScript naar de goede plek verzetten (de balk springt na het laden, en zonder JavaScript staat hij verkeerd); `Page.Body` uit de layout halen en elke pagina de eigen laten zetten (elke pagina verandert voor één balk); een routegroep met een eigen layout voor `/wedstrijden` (alle pagina's verhuizen).
- **Later:** zie _Het beheer heeft een balk onder de kop met de schermen, en geen eigen schil_ (2 november 2026): ook `/beheer` heeft een route in het slot, voor de balk met de schermen van het beheer.

## Het hoofdmenu is 16 tot 18 pixels en wordt vetter, de huidige pagina nog vetter

- **Datum:** 27 oktober 2026
- **Besluit:** de links in het hoofdmenu van de kop zijn 16 pixels op 320 pixels breed en 18 pixels vanaf 900 pixels (`clamp(1rem, 0.93rem + 0.34vw, 1.125rem)`), op gewicht 600.
  De huidige pagina staat op gewicht 800 en heeft zijn rode streep.
  Het menu in de footer en elders blijft zoals het was.
- **Waarom:** 20 pixels is te groot.
  Onder het menu komt een submenu (#363) en op een telefoon is de maat gelijk, dus het gewicht moet het niveau tonen.
  Een zwaardere huidige pagina is beter te zien dan alleen een streep.
- **Alternatieven:** een kleiner submenu (15 pixels) en gewicht 500 voor beide; dat is leesbaar maar laat het gewicht gelijk.
  Maat en gewicht tegelijk veranderen, wat het submenu op blauw te zwak maakt.
- **Later:** vervangt de maat en het gewicht van _Het hoofdmenu staat in een eigen rij onder de sitenaam_ (27 oktober 2026): niet 500 en 16 tot 20 pixels, maar 600 en 16 tot 18 pixels, en de huidige pagina niet alleen met de rode streep maar ook op gewicht 800.
  De rij, de kleur, de streep en de ruimte blijven.
- **Later:** zie _Eén stel regels voor het gewicht van letters, met tokens die een bedoeling uitdrukken_ (28 oktober 2026): de gewichten 600 en 800 blijven, maar staan nu in `--hf-menu-font-weight` en `--hf-menu-current-font-weight`.

## De balk met links naar de kaarten volgt de pagina

- **Datum:** 28 oktober 2026
- **Besluit:** de link naar de kaart waar de bezoeker is, krijgt `aria-current="location"` en een rode streep van 3 pixels onder de tekst, en staat vooraan in de rij.
  Welke kaart dat is, bepaalt de kop die als laatste langs een lijn net onder de plakkende balk is gekomen.
  Vóór de eerste kop is er geen huidige link.
  De rij scrolt zelf (nooit de pagina), vloeiend en zonder animatie bij "minder beweging", en niet terwijl de bezoeker de rij aanraakt of de focus erin heeft.
  Het is een kleine clientcomponent in `ShortcutsRow`.
- **Waarom:** op een telefoon staan de kaarten onder elkaar en is de pagina lang.
  De bezoeker ziet zo welk deel hij leest en heeft de link naar het volgende deel bij de hand.
  Het gewicht verandert niet, zodat de rij niet verspringt als de huidige link wisselt.
  `aria-current="location"` is voor een plek op een pagina, `page` voor een pagina in het menu.
- **Hoe:** `followPage.ts` zoekt de koppen via de `href` van de links (`#stand` wijst naar het element met dat `id`) en zet er een `IntersectionObserver` op.
  De lijn ligt waar een klik op de link de kop neerzet, plus één pixel, zodat een kop na een klik meteen de huidige is.
  Dat is de ruimte die de pagina onder de balk houdt (`scroll-padding-block-start`) plus de ruimte die de kop voor zichzelf houdt (`scroll-margin-block-start`).
  Die tweede ruimte verschilt per kop, dus elke kop krijgt een eigen observer met een eigen lijn.
  Elke observer kijkt van de lijn tot het einde van de pagina.
  Zo meldt de browser ook een kop die de pagina overslaat bij een sprong, en meldt hij alleen wanneer een kop de lijn passeert.
  De component meet de pagina niet tijdens het scrollen.
  Het venster krijgt een andere maat of de tekst wordt groter: dan meet de component de lijnen opnieuw.
  Onderaan de pagina kan de laatste kaart niet tot de lijn komen, en dan passeert er geen kop meer.
  Daarom kijkt één controle per beeld (`requestAnimationFrame`) of de pagina op de bodem is.
  Staat de kop van de laatste kaart dan in beeld, dan is de laatste link de huidige.
  Een klik op een link maakt die link de huidige, tot de bezoeker zelf weer scrolt (`wheel`, `touchstart` of een toets).
  Zo loopt de balk niet langs de kaarten die een sprong passeert.
  De streep is de onderstreping van de tekst, dus ze blijft in geforceerde kleuren.
  Ze heeft een eigen rol, `--hf-colour-accent-shortcuts`: rood-600 in licht (4,77:1 op de balk) en rood-400 in donker (5,34:1).
  Het rood van de header, `--hf-colour-accent-on-header`, haalt op de zandkleurige balk maar 2,43:1.
  Vanaf 56 rem is de balk `display: none` en luistert de component niet naar het scrollen.
- **Later:** zie _Een klik op een link in de balk komt altijd aan_ in `designsysteem.md` (11 november 2026): een druk en een loslaten op dezelfde plek tellen als een klik op die link, ook als de rij of de pagina onder de aanwijzer wegschuift.
- **Alternatieven:** de huidige link vet maken (de link wordt breder en de rij verspringt).
  Een rij die niet meescrolt (de huidige link kan buiten beeld zijn).
  CSS met `scroll-target-group` en `:target-current` (geen JavaScript, maar alleen Chrome kent het nu).
  De rij die altijd op de uiterste plek scrolt, of op de dichtstbijzijnde rand: onvoorspelbaarder dan altijd vooraan.
  Een `scroll`-handler die per beeld de koppen meet: dat kost meer dan een observer.
- **Later:** vult het besluit _Een balk onder de kop voor de links naar de kaarten, alleen op een smal scherm_ (27 oktober 2026) aan: de balk kent nu een huidige plek.
- **Later:** zie _Eén stel regels voor het gewicht van letters, met tokens die een bedoeling uitdrukken_ (28 oktober 2026): het gewicht verandert nu wel.
  De huidige link staat op 700 tegen 500 voor de andere links, en de rij scrolt daarna nog altijd zo dat hij vooraan staat.

## Het submenu is een tweede balk in een tint van de kop, zonder label

- **Datum:** 27 oktober 2026
- **Besluit:** subpagina's staan in een balk onder het hoofdmenu in een tint van de kop (licht blauw-800, donker blauw-700), op elk scherm, met een onzichtbare naam en zonder zichtbaar label.
  De huidige pagina is vet met de rode streep van het menu.
  Een pagina met ankers en subpagina's heeft drie balken en alleen de ankerbalk plakt.
- **Waarom:** zo is het submenu zichtbaar verbonden met het menu en los van de zandkleurige ankerbalk, die bij de pagina hoort.
  Een label zou "Wedstrijden" drie keer onder elkaar zetten (menu, label, paginatitel).
  De eigenaar verbergt geen navigatie.
- **Alternatieven:** de zandkleurige balk van de ankers (lijkt te veel op de ankerbalk).
  Eén balk waarin de subpagina's winnen (de lezer mist dan de ankers).
  Een knop "Meer" in het hoofdmenu (#378, uitgesteld).
- **Later:** zie _Het hoofdmenu en het submenu zijn één `nav` tussen de `header` en de `main`, met een geneste lijst_ (28 oktober 2026): de balk is de geneste lijst van het hoofdmenu en geen eigen `nav` meer.
  De tint, de maten, de gewichten en het ontbreken van een label blijven.

## De submenubalk is een eigen onderdeel, `Page.Submenu`, en hergebruikt de rij van `Page.Shortcuts`

- **Datum:** 28 oktober 2026
- **Besluit:** de balk is een nieuw onderdeel, `Page.Submenu`, en geen variant van `Page.Shortcuts`.
  Het is een `nav` met een `aria-label`, een lijst links (`href`, `label`, `current`) en geen label.
  De rij, de lijst, de vervaging, het snappen en het omlopen zijn die van `Page.Shortcuts`: dezelfde klassen en dezelfde `ShortcutsRow`, met `follow={false}`.
  Die rij begint dan zo gescrold dat de link met `aria-current="page"` op de plek staat waar de rij snapt, en volgt de pagina niet.
- **Waarom:** de twee balken verschillen in bijna alles wat een variant zou zetten: de kleur, het label, het plakken, het verdwijnen vanaf 56 rem, het soort markering (`aria-current="page"` van de server tegen `aria-current="location"` van het scrollen) en de gewichten.
  Een variant had een prop voor elk daarvan nodig, en `Page.Shortcuts` zou voor beide balken verdeeld hebben moeten worden over `display: none` en `position: sticky`.
  Hergebruik van de rij houdt het scrollen, de vervaging en het toetsenbord op één plek.
- **Hoe:** de kleuren hebben rollen in de tokens: `--hf-colour-background-submenu` (licht blauw-800, donker blauw-700), `--hf-colour-text-submenu-link-hover` (wit) en `--hf-colour-background-submenu-pressed` (blauw-200 op 18%).
  De links zijn `--hf-colour-text-on-header` (blauw-50: 11,4:1 op het vlak in licht en 8,6:1 in donker), de focusring is `--hf-colour-focus-on-header` (blauw-300: 6,2:1 en 4,7:1) en de streep onder de huidige pagina is `--hf-colour-accent-on-header` (rood-400: 4,2:1 in licht en 3,2:1 in donker, en een grafisch deel heeft 3:1 nodig).
  Het issue noemde voor licht `#c22826`; dat rood haalt op blauw-800 maar 2,1:1 en is de kleur voor de zandkleurige balk, dus de streep is in beide thema's het rood van het menu.
  Op de vulling van een ingedrukte link haalt dat rood geen 3:1 (2,2:1 in donker), dus de huidige pagina krijgt geen vulling als je hem indrukt: een druk op de pagina waar je bent gaat nergens heen.
  De balk is 46 pixels hoog en de links zijn 36 pixels hoog (`2.25rem`), zonder lijn tussen kop en balk.
  De balk staat in de HTML na de kop en voor de ankerbalk, en plakt niet: de bestaande `scroll-padding-block-start` voor de ankerbalk blijft kloppen, want alleen die balk kan de focus bedekken.
- **Nadeel:** de klassen van de rij heten `hf-page-shortcuts-row` en `hf-page-shortcuts-list`, ook in het submenu.
  Een naam die voor beide balken past, kost een hernoeming van `Page.Shortcuts` die niets aan het gedrag verandert.
- **Alternatieven:** een variant van `Page.Shortcuts` met een prop (zie hierboven).
  De rij kopiëren in een eigen onderdeel (twee plekken die het scrollen en de vervaging gelijk moeten houden).
  Een lijn tussen kop en balk (de stap van 1,27:1 in licht en 1,33:1 in donker is genoeg, en het menu heeft al een lijn boven zich).
- **Later:** zie _Het hoofdmenu en het submenu zijn één `nav` tussen de `header` en de `main`, met een geneste lijst_ (28 oktober 2026): `Page.Submenu` is vervangen door de eigenschap `subitems` van `Navigation`.
  De rij van `Page.Shortcuts` blijft hergebruikt, zonder kopie, en de kleuren, de maten en de rollen in de tokens blijven.
  De balk staat niet meer in een eigen `nav` na de kop, maar in het `li` van zijn onderdeel.

## De CSP laat afbeeldingen van het type `data:` toe

- **Datum:** 28 oktober 2026
- **Besluit:** `img-src` wordt `'self' data:`.
  Een `data:`-afbeelding is een afbeelding in de pagina zelf en vraagt niets van een ander domein.
  Dit vult _Een Content Security Policy die derden blokkeert, zonder nonces_ aan.
- **Waarom:** de bibliotheek tekent de kaart als een SVG-afbeelding in een `data:`-adres (zie _De afbeelding van een kaart wordt in de browser gemaakt_).
  Zonder dit staat de CSP dat niet toe.
  Het principe blijft: een pagina laadt niets van een ander domein.
  `blob:` is niet nodig: de bibliotheek werkt zonder web worker (`workerNumber: 0`), want een worker zou van een `blob:`-adres starten.
- **Alternatieven:** `blob:` toelaten (alleen als de bibliotheek het echt nodig heeft, en dat is niet zo); `img-src *` (zou verzoeken naar elk domein toelaten, en dat doen we niet).

## Het hoofdmenu en het submenu zijn één `nav` tussen de `header` en de `main`, met een geneste lijst

- **Datum:** 28 oktober 2026
- **Besluit:** het hoofdmenu verlaat de `header` en wordt één `nav` ("Hoofdmenu") direct na de `header`.
  De subpagina's van het huidige onderdeel staan in een geneste lijst in zijn `li` en zien eruit als de balk van #363.
  `Page.Submenu` verdwijnt.
  Het bovenliggende item heeft `aria-current="true"` als een subpagina de huidige is, en het subitem heeft `aria-current="page"`.
  De kop ziet er hetzelfde uit.
- **Waarom:** de opmaak zegt zo dat het submenu bij een onderdeel van het menu hoort, en een schermlezer vindt één menu in plaats van twee.
  De `header` is zo alleen nog het banner met het logo en de themaknop.
  Het ontwerp van #363 en #380 blijft.
- **Hoe:** `Navigation` krijgt de eigenschap `appearance="header"` voor het hoofdmenu van de kop, en `subitems` bij een item (`href`, `label`, `current`).
  Alleen dat menu toont subitems; het menu in de footer negeert ze.
  De geneste lijst is er alleen bij het item dat de huidige pagina is of een huidige subpagina heeft.
  De kop is een raster met alleen het logo en de themaknop, met 0,25 rem eronder.
  Het menu is een flexrij op dezelfde achtergrond, met de lijn erboven als eerste item (`::before`, een rand, dus ook zichtbaar in geforceerde kleuren) en 0,4375 rem eronder.
  Zo is de som van de ruimtes gelijk aan die van de kop met het menu erin, en zijn de pixels gelijk (gemeten op 320, 390 en 900 pixels, licht en donker, ook met de insets van een iPhone nagebootst).
  Alleen op de rand van de balk, op een plek met een halve pixel, verschilt één rij pixels een paar tinten door de schaduw.
  De `ul` en de `li` van het menu hebben `display: contents`.
  De links zijn dan items van de `nav`, en de balk, die in het `li` van zijn link staat, is er ook een.
  De balk heeft `order: 1` en `flex-basis` over de hele rij, dus hij staat onder alle links, ook als de link van zijn item naar een tweede rij is omgelopen.
  De inset van de pagina zit als padding op de `nav`.
  Een percentage in de marge van een flex-item is van de breedte van de `nav` zonder die padding, dus de balk kan de inset niet met een negatieve marge terughalen: op een breed scherm stopte hij dan voor de rand.
  De balk haalt daarom alleen de marge van de pagina terug (of de uitsparing, als die groter is), en zijn kleur loopt door tot de rand als een schaduw zonder vervaging die ver uitwaaiert (`box-shadow: 0 0 0 100vmax`), boven en onder afgesneden met `clip-path`.
  Een schaduw telt niet mee voor wat scrolt, dus de pagina scrolt niet zijwaarts.
  Vanaf 66 rem eindigt de rij op de rand van de kolom, in lijn met het menu.
  `Navigation` geeft de `ul` en de `li` in dit menu `role="list"` en `role="listitem"`, want Safari liet lijsten met `display: contents` lang uit de toegankelijkheidsboom vallen.
  De tint, de maten, de gewichten en de rij met vervaging en snappen (`ShortcutsRow`) zijn die van #363.
  `watchTopEdge` kijkt naar de kop en naar het menu: de strook voor de statusbalk blijft zolang een van beide in beeld is, zoals voor deze wijziging de kop met het menu erin.
- **Nadeel:** de volgorde van de focus is de volgorde van de code: een link, zijn subpagina's, dan de volgende link.
  Staat het huidige onderdeel in het midden van het menu, dan springt de focus uit de balk terug naar de links die erboven staan.
  Een schermlezer leest wel de nesting zoals bedoeld.
  Het issue schreef voor dat het toetsenbord eerst door het menu loopt en dan door de geneste lijst; dat kan met een geneste lijst alleen als het huidige onderdeel het laatste is.
- **Alternatieven:** alleen de balk uit de `header` halen en het hoofdmenu erin laten (twee navs, de nesting is dan verdeeld over twee landmarks).
  `Page.Submenu` bewaren en in de `li` zetten (twee onderdelen voor één lijst, de stijlen blijven verdeeld).
  Alleen het subitem `aria-current` geven (het hoofdmenu zegt dan niet meer in welk onderdeel de bezoeker is).
  De balk in het `li` met `position: absolute` onder de rij zetten (de hoogte van de balk is niet bekend zodra de rij omloopt, en de pagina eronder zou eronder schuiven).
  Een subgrid (de rij van het menu loopt om op de breedte van de inhoud, en een raster kan dat niet).
- **Later:** zie _Eén stel regels voor het gewicht van letters, met tokens die een bedoeling uitdrukken_ (28 oktober 2026): de huidige pagina in de geneste lijst is nu 600 in plaats van 700, tegen 400 voor de andere links, en het menu in de footer heeft hetzelfde.
  De gewichten van de kop blijven.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): de site gebruikt de balk met subpagina's nu voor Nieuws (Podcasts, Archief en Zoeken).
  Het eerste subitem is geen overzichtspagina: het item Nieuws is zelf de link terug.
- **Later:** zie _De balk van Statistieken komt uit een slot van de layout en houdt het seizoen en de keuze vast_ (31 oktober 2026): de balk van Statistieken wordt door een pagina getekend (`NavigationBar`) en via het slot `@subnav` aan het item gegeven.
  Hij blijft in het `li` van zijn onderdeel, in de ene `nav`, dus de nesting blijft zoals hier besloten.
- **Later:** zie _De statusbalk van Safari heeft altijd één van de twee blauwen, tot de modus wisselt_ (1 november 2026): `watchTopEdge` is weg, en de strook voor de statusbalk blijft ook als het menu en de kop uit beeld zijn.

## Het hoofdmenu krijgt een knop "Meer" bij zes of meer onderdelen

- **Datum:** 28 oktober 2026
- **Besluit:** een hoofdmenu (`appearance="header"`) met zes of meer onderdelen en een `moreLabel` toont op een smal scherm het eerste onderdeel, de knop "Meer" en het laatste onderdeel (het forum).
  De onderdelen ertussen staan in een lijst onder de knop.
  Die lijst gaat open in de pagina en duwt de rest naar beneden.
  Vanaf 44rem staan alle onderdelen op één rij en is de knop weg.
  De huidige pagina komt naar voren in de rij, tussen het eerste onderdeel en "Meer", met de rode streep en zijn subpagina's eronder.
  Past hij niet, dan blijft hij in de lijst en krijgt "Meer" de rode streep.
  Bij vijf onderdelen of minder, of zonder `moreLabel`, verandert er niets.
  De site gebruikt de knop nog niet: het hoofdmenu heeft nu vier onderdelen.
- **Hoe:** de instelling heet `moreLabel`, de tekst van de knop, bijvoorbeeld "Meer".
  Zonder tekst is er geen knop, zoals `label` ook van de aanroeper komt.
  Het onderdeel kiest zelf het aantal: de constante `itemsFromMore` is 6.
  De knop is een `details` met een `summary`, zodat hij zonder JavaScript opent en sluit.
  `NavigationMore` is een clientcomponent en voegt toe: Escape sluit de lijst en zet de focus terug op de knop, een klik op een link of ernaast sluit hem, en een andere huidige pagina begint met een gesloten lijst (de `key` van de component is het adres van de huidige pagina).
  De klik buiten de lijst is een `click` en geen `pointerdown`: de pagina schuift omhoog als de lijst sluit, en een druk die onder de vinger uit schuift, gaat verloren.
  `aria-expanded` staat op de knop zodra de pagina geladen is, en volgt de lijst.
  Voor het laden zegt de browser zelf of het `details` open is, en een attribuut dat de browser niet bijhoudt, zou bij de eerste klik zonder JavaScript verkeerd blijven staan.
  `aria-controls` wijst naar de lijst.
  De pijl is `arrow-up` van `Icon`, omgedraaid als de lijst dicht is, met de bewegingstokens.
  Een nieuw pictogram was niet nodig.
  De breedte is een container query op de `nav` (`container: hf-navigation / inline-size`), omdat het menu zo breed is als de pagina en niet als het venster.
  De `nav` is die container alleen als het menu "Meer" heeft.
  Een query kan geen custom property gebruiken, dus de twee getallen staan in `navigation.css`, in drie queries en nergens anders: 44rem voor de rij, en 20rem voor de huidige pagina achter de knop.
  De acht voorbeeldonderdelen van de verhalen hebben ongeveer 41rem nodig op één rij bij de grootste letters, dus 44rem laat ruimte voor iets langere namen.
  Met de namen van de site moet het getal opnieuw gemeten worden.
  Op 20rem passen het eerste onderdeel, een huidige pagina, de knop en het forum niet meer naast elkaar (gemeten: 18,7rem met de langste voorbeeldnaam, Wedstrijden).
  Onder 44rem is de lijst van het menu een raster van vijf kolommen: het eerste onderdeel, de huidige pagina achter de knop, de knop, vrije ruimte en het forum rechts.
  De lijst staat in de cel van de knop en loopt door tot de rechterkant, dus hij begint onder de tekst van "Meer", op een eigen rij onder de andere.
  De balk met subpagina's staat op de rij daaronder en gaat dus mee naar beneden.
  De onderdelen achter de knop staan twee keer in de HTML: als link in de rij (`hf-navigation-wide`) en als link in de lijst.
  De stijlen tonen één van de twee.
  Het andere exemplaar is `display: none`, dus een schermlezer en het toetsenbord komen elk onderdeel één keer tegen, en niet twee keer `aria-current`.
  Alleen het exemplaar in de rij heeft de subpagina's.
  Past de huidige pagina niet in de rij (onder 20rem), dan verbergt de stijl alleen zijn link en niet zijn balk, zodat de subpagina's bereikbaar blijven.
  Een verhaal met een play-functie controleert dat in de browser.
- **Waarom:** zeven of acht links passen niet op één rij op een telefoon, en een menuknop die alles verbergt maakt de navigatie moeilijker te vinden.
  Het forum blijft rechts, zoals nu, en de belangrijkste links blijven zichtbaar.
  Het onderdeel is klaar voor het moment dat het menu groeit en kost de bezoeker nu niets.
  Een `details` werkt zonder JavaScript, en de site draait op gedeelde hosting waar we geen werk voor de browser willen dat ook zonder die werkt.
  De huidige pagina verdwijnt zo nooit achter een knop.
- **Nadeel:** de onderdelen achter de knop staan twee keer in de HTML.
  Wie de HTML leest zonder stijlen, ziet ze twee keer.
  Past een langere naam niet naast de knop, dan loopt de rij over: de drempel van 20rem is gemeten met de voorbeeldnamen en kijkt niet naar de lengte van een naam.
  Is de huidige pagina een onderdeel achter de knop dat niet past, dan staan zijn subpagina's op een andere plek dan zijn link: de balk staat in het `li` van de rij, de link in de lijst.
  De balk staat in de HTML in het `li` van zijn onderdeel, vóór "Meer", dus het toetsenbord komt altijd eerst langs de balk en daarna langs "Meer".
  Dat geldt ook als de huidige pagina wel in de rij past, en het is dezelfde volgorde als bij een menu zonder knop.
- **Alternatieven:** een menuknop met alles erachter (verbergt de navigatie).
  Het menu zijwaarts laten scrollen (de bezoeker ziet niet dat er meer is).
  Alleen de balk voor subpagina's (#363), die het hoofdmenu klein houdt maar niet helpt als het menu zelf groeit.
  Een `button` met een lijst die `hidden` is (werkt niet zonder JavaScript).
  Het `details` zelf in de rij zetten met `::details-content { display: contents }` en geen tweede exemplaar (één keer in de HTML, maar de lijst en de rij hebben dan dezelfde nesting en de techniek is nog jong).
  Een instelling die het aantal bepaalt, zoals `moreFrom={6}` (het issue wil dat het onderdeel zelf kiest).
  Een tweede getal voor het aantal onderdelen in de rij: het is er één, het eerste.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): het hoofdmenu van de site blijft bij vier onderdelen, dus de knop blijft ongebruikt.
  Nieuwe pagina's komen als subpagina in de balk.

## Uitersten staan als vijf regels in een lijst, en bij gelijke stand telt de laatste wedstrijd

- **Datum:** 29 oktober 2026
- **Besluit:** de kaart "Uitersten" op `/wedstrijden` toont de grootste overwinning, de grootste nederlaag, de wedstrijd met de meeste doelpunten, ons vroegste en ons laatste doelpunt van de Eredivisie.
  Bij een gelijke stand kiest hij de laatst gespeelde wedstrijd.
  Een regel zonder wedstrijd ontbreekt, en de kaart zegt niet "geen".
  De eerste drie regels tellen elke gespeelde wedstrijd van de Eredivisie, de laatste twee alleen de wedstrijden met bekende doelpunten (zoals `goalsPerQuarter`), zonder verlenging en zonder minuut 0.
  Een doelpunt in de blessuretijd telt met die tijd erbij: 45+2 komt na minuut 46.
  De kaart volgt verder de regels uit _Statistieken komen als kaarten op Wedstrijden, voor de Eredivisie, met "Gebaseerd op"_.
- **Waarom:** het zijn wedstrijden die supporters onthouden, en de gegevens zijn er al.
  Eén wedstrijd per regel houdt de kaart kort.
  De laatste wedstrijd is de nieuwste, dus de kaart verandert als er iets nieuws gebeurt.
- **Vlak en plaats:** de kaart staat als laatste in de zijbalk, met een zacht vlak (`surface="soft"`), want de kaart ervoor, Doelpunten per kwartier, is warm.
  De balk "Op deze pagina:" heeft een link "Uitersten" naar `#uitersten`, als laatste.
- **Vorm:** elke regel is een `ShortMatch` met de naam van de regel eronder in kleine letters (`hf-meta`), bij een doelpunt met de minuut en de speler erbij.
  De naam staat niet erboven, omdat `ShortMatch` in een lijst een lijn boven zichzelf tekent: een naam erboven zou van die lijn een streep onder de naam maken in plaats van tussen de regels.
  De naam erboven vraagt een wijziging in het designsysteem, en het issue vraagt er geen.
- **Alternatieven:** alle wedstrijden met hetzelfde verschil tonen (de kaart wordt lang).
  De doelpunten van de tegenstander ook (dubbel zoveel regels, minder interessant).
  De naam boven de wedstrijd (zie Vorm).
- **Later:** zie _De naam van een regel in Uitersten staat boven de wedstrijd_.
  De naam staat nu boven de wedstrijd, met een middenpunt in plaats van een komma en een dubbele punt.
- **Later:** zie _Een wedstrijd telt in Doelpunten per kwartier pas als van elk doelpunt de minuut bekend is_ in `redactie.md` (30 november 2026): `goalsPerQuarter` is strenger geworden.
  Het vroegste en laatste doelpunt tellen nog steeds elk doelpunt met een minuut, ook uit een wedstrijd waarin een andere minuut ontbreekt.

## De vorige en de volgende wedstrijd volgen uit de aanvangstijd, en een wedstrijd zonder uitslag zegt dat na twee uur

- **Datum:** 29 oktober 2026
- **Besluit:** de kaart Wedstrijden toont de laatste wedstrijd die is begonnen en de eerste die nog niet is begonnen, op aanvangstijd.
  Een wedstrijd zonder uitslag toont twee uur na de aanvang (zonder aanvangstijd vanaf de dag erna) "Gegevens nog niet beschikbaar".
  De kaart op de homepage en de kaarten Programma en Uitslagen delen die verdeling.
  Een wedstrijd die is begonnen, staat in Uitslagen, ook zonder uitslag.
- **Waarom:** een bekerwedstrijd zonder uitslag stond als volgende wedstrijd op de kaart, terwijl hij al was gespeeld.
  Wikipedia kan uren of dagen achterlopen, en een supporter wil toch zien wat de volgende wedstrijd is.
  Twee uur is de grens die de projecteigenaar koos.
  Een gewone wedstrijd is dan afgelopen, een bekerwedstrijd met verlenging en strafschoppen soms nog niet; de zin kan daar dus iets te vroeg komen.
- **Hoe:** `overviewOf(matches, now)` in `src/matches.ts` verdeelt de wedstrijden en krijgt het moment van het verzoek mee, zodat een test het kan zetten.
  - Een wedstrijd is begonnen als zijn aanvangstijd (`kickoffAt`) voorbij is.
    Zonder aanvangstijd is hij begonnen als zijn dag (`matchDate`) in Nederlandse tijd voorbij is, ook rond middernacht en bij het wisselen van de zomertijd.
    Bij een weekend ("12–14 februari") is dat de laatste dag van het bereik (`lastDayOf` in `src/match-format.ts`), want `matchDate` is dan de eerste dag.
  - Een gespeelde wedstrijd is altijd begonnen, een uitgestelde wedstrijd zonder nieuwe datum nooit: die blijft in het programma als "Uitgesteld" en is nooit de vorige of de volgende.
    **Later:** een geannuleerde wedstrijd is altijd begonnen, maar nooit de vorige wedstrijd (zie _Een geannuleerde wedstrijd staat in Uitslagen en niet in Programma_).
  - `lacksResult` kiest de zin: de wedstrijd heeft geen score en de aanvang is twee uur of langer geleden.
    `Match` heeft daarvoor de eigenschap `resultMissing`; de zin staat onderaan, onder de tijd en de plaats, in een gedempt rood maar niet vet, en de tijd blijft staan.
    Dat rood is het token `--hf-colour-text-missing`: stap 800 van de roodschaal in licht, rustiger dan het rood van "Uitgesteld" (`--hf-colour-text-accent`), dat de projecteigenaar daar te fel vond.
    In donker is het stap 300, hetzelfde als dat rood.
    Het token gebruikt bestaande stappen; er komt geen nieuwe kleur bij.
    De tekst zegt het zelf, het rood komt erbij; het haalt 4,5:1 op elk vlak, in licht en donker.
  - De statistiekkaarten tellen alleen wedstrijden met de status `played` en een score, en veranderen niet.
- **Alternatieven:** de status laten bepalen (nu; het probleem van de bekerwedstrijd).
  De wedstrijd verbergen tot er een uitslag is (de kaart zegt dan niets over de laatste wedstrijd).
  Een grens van drie uur (dekt verlenging en strafschoppen, maar laat de melding bij een gewone wedstrijd lang weg).
- **Later:** zie _De Stand zegt dat een uitslag nog ontbreekt, zonder datum op de kaarten_.
  Dezelfde twee uur bepalen ook of de Stand zegt dat hij achterloopt, via `standingsLag`.

## Over ons zegt waar de gegevens vandaan komen en wat er mis kan gaan

- **Datum:** 30 oktober 2026
- **Besluit:** Over ons krijgt een compacte kaart in de zijbalk die zegt dat het nieuws en de wedstrijden door een importer binnenkomen, dat de uitslagen van de Nederlandse Wikipedia komen en kunnen achterlopen, dat namen anders gespeld kunnen zijn dan bij de club, en dat het filter een kop kan missen.
  De kaart is een kop per onderwerp met een korte alinea, zonder lijst, want de koppen geven de onderdelen al aan, en haar koppen zijn kleiner dan die van andere zijbalken: de h2 heeft de stijl van Kop 3 en de h3's die van Kop 4.
  De kaart noemt geen getal dat per omgeving verschilt: het nieuws wordt "regelmatig" opgehaald, en Wikipedia "hoogstens één keer per uur", want dat is de grens in de code (`match_imports.retry_at`) en geen instelling van de host.
- **Waarom:** een bezoeker die een achterlopende uitslag of een afwijkende spelling ziet, moet kunnen lezen waarom.
  Het past bij onze regel om open te zijn over onze bronnen, en bespaart vragen en misverstanden.
- **Alternatieven:** een deel in de hoofdkolom onder _Hoe we werken_ (de projecteigenaar wil de uitleg compact en naast de hoofdtekst, niet erin).
  De uitleg bij elke kaart zetten (veel herhaling op de pagina, en we hebben net vaste teksten ingekort).
  Een aparte pagina "Hoe het werkt" (een pagina meer om bij te houden, en bezoekers vinden hem minder snel).
  Niets zeggen (de achterstand en de spelling blijven onverklaard).

## De naam van een regel in Uitersten staat boven de wedstrijd

- **Datum:** 30 oktober 2026
- **Besluit:** in de kaart Uitersten staat de naam van elke regel ("Grootste overwinning", "Vroegste doelpunt, …") als toelichting (`<Text appearance="meta">`) boven de wedstrijd en niet eronder.
  De naam en de wedstrijd staan in dezelfde `List.Item`, en de naam komt eerst in de HTML, dus een schermlezer leest eerst de naam.
- **Waarom:** de naam werkt als kopje van de regel.
  Boven de wedstrijd zegt hij wat de lezer gaat zien, en onder de wedstrijd leest hij als aanvulling.
- **Scheiding:** bij een doelpunt scheidt een middenpunt de naam, de minuut en de speler: "Vroegste doelpunt · minuut 3 · Kemper", in plaats van een komma en een dubbele punt.
  Een middenpunt gebruikt de site al voor losse onderdelen op een regel, zoals "83 reacties · laatst 13:28" bij een discussie.
  Het teken staat, zoals daar en in `ShortMatch`, in een `span` met `aria-hidden="true"`, met de spaties erbuiten: een schermlezer slaat het over en de delen groeien niet aan elkaar.
- **Hoe:** de lijn tussen de regels, die `ShortMatch` eerst boven zichzelf tekende, staat in `short-match.css` boven alles wat in dezelfde `li` voor de wedstrijd staat.
  Zo blijft de lijn tussen de regels en niet tussen een naam en zijn wedstrijd, wat de vorige beslissing hierover tegenhield.
  De naam staat dicht bij zijn wedstrijd (`0.25rem`), en heeft meer ruimte naar de lijn erboven (`0.75rem` boven de lijn, `0.5rem` eronder).
  Samen met de ruimte onder de vorige wedstrijd (`0.5rem`) is de ruimte tussen twee regels even groot als eerst.
- **Alternatieven:** de naam onder de wedstrijd laten (nu).
  Een `h3` boven elke regel (zes koppen in een kleine kaart, te zwaar).
  Een eigenschap voor de naam op `ShortMatch` (een nieuwe API in het designsysteem, terwijl de CSS al genoeg is).
- **Later:** zie _Onderdelen en formulieren zetten geen verticale witruimte naar buiten_ in `designsysteem.md` (3 november 2026).
  De ruimte boven de lijn van een regel met een naam is niet meer een marge op de naam maar de `gap` van de lijst, en is even groot.
- **Later:** zie _De naam in een lijst zegt alleen waar het antwoord over gaat_ in `designsysteem.md` (30 november 2026).
  De minuut en de speler staan niet meer in de naam, maar als kleine regel onder de clubs in de `dd`, met een middenpunt ertussen (zie _Onder een naam begint een wedstrijd met de clubs_).

## Het nieuwsarchief staat op `/nieuws`, met 50 koppen per pagina en een filter per bron

- **Datum:** 30 oktober 2026
- **Besluit:** `/nieuws` toont alle koppen die we hebben opgehaald (relevant, niet verborgen, van een bron die aanstaat, geen podcast), met 50 per pagina, de nieuwste eerst en zonder indeling per dag.
  Er is een filter per bron (`?bron=<slug>`) en paginering (`?pagina=N`), zoals bij `/podcasts`.
  De homepage linkt ernaar met "Alle koppen", onder de koppen in de kaart Laatste nieuws.
  Het menu verandert niet tot de opbouw van de site is vastgesteld (#431).
- **Waarom:** de homepage houdt de laatste weken, en wie verder terug wil, heeft een archief nodig.
  Dezelfde onderdelen en adressen als de podcasts houden de site voorspelbaar en besparen werk.
  50 per pagina geeft minder pagina's dan 25, en elke regel toont zijn eigen dag, dus een indeling per dag is overbodig.
  Een bron met een vaste `slug` houdt zijn adres als de naam verandert.
- **Gevolg:** elke bron in de seed die koppen kan hebben, heeft een vaste `slug`; het forum niet, want dat heeft discussies en geen koppen.
  De seed zet de `slug` ook bij een bron die al in het register staat zonder.
  Een bron zonder `slug` staat niet in het filter, maar haar koppen staan wel bij "Alle bronnen".
  Een nieuwe kop schuift de inhoud van de pagina's op (pagina 2 van gisteren is pagina 3 van vandaag).
  Dat is zo bij elk archief en niet te voorkomen met adressen met een paginanummer; de bron en het filter blijven wel vast.
  `nieuws` staat bij de gereserveerde adressen voor een artikel van de redactie.
- **Alternatieven:** laden met "Laad meer", zoals de homepage (geen vaste adressen, terwijl het issue ze vraagt).
  Een indeling per dag (langere pagina's met kopjes die weinig toevoegen).
  Een grens van 12 maanden (oudere koppen verdwijnen van de site terwijl ze in de database staan).
  Meteen een plek in het menu (de opbouw is nog niet gekozen).
- **Later:** zie _Op `/nieuws` kies je bronnen met selectievakjes in een fieldset_: het filter per bron is een groep selectievakjes met een knop "Toon", en "Alle bronnen" als link vervalt.
  `?bron=<slug>` mag vaker voorkomen, en zonder `bron` zijn het alle bronnen.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): het archief krijgt een plek in de balk met subpagina's van Nieuws, onder de naam Archief.
- **Later:** zie _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026): `/nieuws` heet "Nieuws" in plaats van "Nieuwsarchief", de homepage linkt met "Alle nieuws", en de zijbalk heeft ook een artikel van de redactie en de podcasts.

## De homepage heeft geen knop "Laad 5 meer" meer, maar de link "Alle koppen"

- **Datum:** 30 oktober 2026
- **Besluit:** de kaart Laatste nieuws op de homepage toont de tien nieuwste koppen, en onder de lijst staat de link "Alle koppen" naar `/nieuws`.
  De knop "Laad 5 meer" is weg, met `?nieuws=`, de ankers `#nieuws-N` bij de koppen, `parseHeadlineCount`, `maxHeadlines` en `moreHeadlines`.
  Een adres als `/?nieuws=15` laat de homepage zien.
- **Waarom:** het archief op `/nieuws` is er voor ouder nieuws, met vaste adressen en paginering.
  Een tweede manier om meer koppen te laden maakt de pagina langer en de code groter, zonder iets wat het archief niet beter doet.
  De homepage heeft zo geen parameters meer, en de lijst heeft nog maar één plek in het geheugen.
- **Gevolg:** de koppen van de homepage hebben geen `id` meer, en de knop blijft op de pagina met de gehouden nullen en op `/zoeken`.
- **Alternatieven:** de knop houden naast de link (twee manieren om meer koppen te zien, en de knop en de link raken elkaar onder de lijst).
- **Later:** zie _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026): de link heet "Alle nieuws".
- **Later:** zie _De kaart Laatste nieuws toont de koppen van de laatste 3 dagen, minstens 5 en hoogstens 20_ (9 november 2026): geen tien koppen meer, en de link heet "Al het nieuws".

## Het filter van het nieuwsarchief staat in een lichtblauwe kaart in de zijbalk

- **Datum:** 30 oktober 2026
- **Besluit:** op `/nieuws` staat het filter per bron in een kaart op een zacht vlak (`surface="soft"`) in de zijbalk, met de kop "Bronnen", en niet meer onder de kop van de pagina.
  De naam "Bronnen filteren" en de markering van de huidige bron blijven zoals ze waren.
  Zonder koppen is er geen filter en dus geen zijbalk.
  Op een smal scherm staat de zijbalk onder de lijst en de paginering.
- **Waarom:** het filter hoort bij de lijst en niet boven alles, en de pagina krijgt zo een zijbalk zoals `/podcasts` die heeft bij een gekozen podcast, met dezelfde kaart.
  De zijbalk staat in de bron na de hoofdkolom, en het designsysteem houdt de volgorde van de bron en van het scherm gelijk (geen `order`).
- **Nadeel:** op een telefoon moet de bezoeker voorbij de lijst en de paginering scrollen om een andere bron te kiezen.
  Een balk met een link naar het filter (`Page.Shortcuts`), of een zijbalk die op een smal scherm boven de lijst staat, lost dat op, maar vraagt iets van het designsysteem en is aan de projecteigenaar.
- **Alternatieven:** het filter boven de lijst laten (het was zo, en de zijbalk blijft dan leeg).
  Het filter twee keer op de pagina zetten, boven de lijst op een smal scherm en in de zijbalk op een breed scherm (een dubbele navigatie voor een schermlezer).
- **Later:** zie _Op `/nieuws` kies je bronnen met selectievakjes in een fieldset_: de kaart blijft, maar bevat een formulier met een `fieldset` en een `legend` "Bronnen" in plaats van de kop en de navigatie "Bronnen filteren".
- **Later:** zie _/nieuws heeft een hoofdkolom van 46 rem en een zijbalk van 16 rem_.
  De zijbalk met het filter is 16 rem breed en de lijst 46 rem.
- **Later:** zie _De openbare pagina's gebruiken het raster met benoemde gebieden_ (12 november 2026): het filter staat niet meer in een zijbalk naast de lijst maar in een sectie met een naam die in de bron vóór de lijst staat, zodat het op een telefoon boven de lijst staat en op een breed scherm in de tweede kolom.
  Het nadeel van deze beslissing (scrollen voorbij de lijst) vervalt.

## /nieuws heeft een hoofdkolom van 46 rem en een zijbalk van 16 rem

- **Datum:** 30 oktober 2026
- **Besluit:** op `/nieuws` is de hoofdkolom 46 rem breed, met 2 rem ruimte en een zijbalk van 16 rem, samen de 64 rem van de pagina.
  Andere pagina's houden hun verdeling (38, 2 en 24 rem, of 31, 2 en 31 rem op `/wedstrijden`).
  Een `/nieuws` zonder koppen heeft geen zijbalk en dus de gewone hoofdkolom van 38 rem.
- **Waarom:** de projecteigenaar vindt dat het archief meer aandacht moet krijgen, en de zijbalk heeft alleen een filter nodig.
  De lijst krijgt daarom de breedte en de zijbalk niet meer dan het filter vraagt.
- **Hoe:** de pagina kiest de verdeling met `narrow` op de `Page.Sidebar`, zoals `/wedstrijden` `wide` kiest, want de `Page.Body` staat in de layout van de site en is voor alle pagina's dezelfde.
  `Page.Body` ziet de smalle zijbalk met `:has()`.
  De maten staan als tokens in `layout.css`: `--hf-content-max-width-broad` (46 rem) en `--hf-sidebar-width-narrow` (16 rem).
  Vanaf 52 rem is het raster `minmax(24rem, 46rem)` en 16 rem.
  Tot 66 rem breed krimpt alleen de hoofdkolom mee, tot 24 rem, en de zijbalk blijft 16 rem.
  Samen passen de minima (40 rem) in de 42,25 rem die een telefoon op zijn kant bij 52 rem overhoudt.
  Onder 52 rem is er één spoor van hoogstens 38 rem, zoals op elke pagina, en staat de zijbalk onder de lijst en de paginering, in de volgorde van de bron.
  Op een telefoon staat het filter dus onder de lijst, zoals de beslissing _Het filter van het nieuwsarchief staat in een lichtblauwe kaart in de zijbalk_ al zei; dat verandert hier niet.
- **Alternatieven:** de verdeling aan `Page.Body` meegeven (kan niet: de layout van de site rendert hem voor alle pagina's).
  Een eigenschap `size` met namen als `wide` en `narrow` (voor twee waarden meer dan nodig).
  De breedte van 46 rem ook onder 52 rem gebruiken (op een tablet zou de pagina breder zijn dan alle andere pagina's).

## Op `/nieuws` kies je bronnen met selectievakjes in een fieldset

- **Datum:** 30 oktober 2026
- **Besluit:** het filter per bron op `/nieuws` is een formulier met `method="get"` naar `/nieuws`, met een `fieldset` en een `legend` "Bronnen", een selectievakje per bron (`name="bron"`, de `slug` als waarde) en een knop "Toon".
  - **Geen vinkje betekent alle bronnen**, en alle vinkjes ook.
    Vanaf het eerste vinkje toont de pagina alleen de aangevinkte bronnen.
    "Alle bronnen" als link vervalt.
  - **Het adres** is `?bron=a&bron=b`, in de volgorde van de lijst, en `?pagina=N` blijft.
    Een adres met alle bronnen is dezelfde pagina als het adres zonder `bron`: de pagina toont alle koppen, de vakjes staan aangevinkt zoals het adres zegt, en het canonieke adres en de adressen van de paginering hebben geen `bron`.
    Een andere volgorde in het adres geeft dezelfde pagina.
    Een onbekende slug, een slug die twee keer voorkomt en een verkeerde `pagina` geven "niet gevonden".
    Een nieuwe keuze begint op pagina 1, omdat het formulier geen `pagina` verstuurt.
  - **De knop blijft altijd staan**, ook met JavaScript, anders dan bij de seizoenskiezer.
    Een pagina die bij elk vinkje opnieuw laadt, neemt de focus mee en is lastig voor toetsenbord en schermlezer.
  - **Eén bron aangevinkt:** de naam van de bron staat niet bij elke kop, want hij staat in de kop van de pagina ("Nieuwsarchief van A") en in het vakje.
    De naam blijft in elke regel voor een schermlezer, omdat we de bron altijd noemen (principe 4 van de Redactie).
  - **De titel en de kop** noemen de gekozen bronnen: "Nieuwsarchief van A en B", bij meer bronnen "A, B en C".
- **Waarom:** met links kun je één bron kiezen en met vakjes meer, en een formulier met een GET geeft een adres dat je kunt delen en werkt zonder JavaScript, zoals de seizoenskiezer.
  Dat alle vakjes en geen vakje dezelfde pagina zijn, geeft een bezoeker die alles aanvinkt dezelfde pagina als een bezoeker die niets doet, op één adres.
- **Gevolg:** het designsysteem krijgt `CheckboxGroup` (in de subgroep Formulier), een `fieldset` met een `legend` en een vakje per optie, en `NewsItem` krijgt `showSource` om de naam van de bron te verbergen zonder hem uit de HTML te halen.
  De queries `listArchivePage` en `countArchiveItems` nemen `sources`, een lijst slugs, in plaats van `source`.
  De server bewaart de pagina's per keuze, met de bronnen in de volgorde van de lijst, zodat dezelfde keuze in een andere volgorde dezelfde plek in het geheugen heeft.
  `Filter` blijft, want `/podcasts` gebruikt hem.
- **Alternatieven:** de bron laten staan bij elke kop met een schermlezer (de naam is dan vaker te horen dan nodig) of hem helemaal weglaten (de bron staat dan alleen in de kop).
  Het formulier met JavaScript laten verzenden bij elk vinkje, zoals de seizoenskiezer (de pagina laadt dan opnieuw tijdens het kiezen).
  Een doorverwijzing naar `/nieuws` bij alle vinkjes (een extra stap, en de vakjes staan dan niet aangevinkt zoals de bezoeker koos).

## De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum

- **Datum:** 31 oktober 2026
- **Besluit:** het hoofdmenu heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum (extern).
  Dit is optie 4 van het ontwerp van #431.
  - **Nieuws** is `/`, en blijft de homepage.
    Onder het menu staat een balk met de subpagina's Podcasts, Archief en Zoeken, in die volgorde.
  - **Podcasts** staat op `/nieuws/podcasts` en het archief op `/nieuws` (#26).
    `/podcasts` vervalt zonder omleiding: productie en lancering (#33, #34) staan nog open, dus er zijn geen openbare links.
  - **Zoeken** staat op `/nieuws/zoeken`, zonder omleiding, om dezelfde reden als bij Podcasts: productie is niet live en er zijn geen openbare links.
    `/zoeken` vervalt.
    De link in de footer blijft en wijst naar het nieuwe adres.
    Zoekt het later ook in spelers en tegenstanders, dan kan het uit Nieuws terug.
  - **Wedstrijden** blijft één pagina met Programma, Uitslagen, Stand en de hoofdtrainers.
    De Beker (#404) hoort erbij.
    Komen er subpagina's, dan krijgt de pagina een balk.
  - **Statistieken** staat op `/statistieken`, met een eigen seizoenskiezer zoals Wedstrijden.
    Later komen Spelers, Tegenstanders en Seizoenen als subpagina's in een balk.
  - **De scheiding:** Wedstrijden is wat je opzoekt: een lijst van wedstrijden, de stand zoals hij is en de hoofdtrainers.
    Statistieken is wat uit veel wedstrijden volgt: een telling, een gemiddelde, een rangorde of een verloop.
  - **De negen kaarten met cijfers** verhuizen van `/wedstrijden` naar `/statistieken`: Onze plek in de competitie, Verloop van het seizoen, Reeksen, Thuis en uit, Doelpuntenmakers, De nul gehouden, Doelpunten per kwartier, Hoe de wedstrijden verlopen en Uitersten.
    De Stand blijft op Wedstrijden, met een link naar de kaarten waar hij bij hoort.
    Ze staan op Statistieken in twee gelijke kolommen, vanaf het breekpunt voor twee kolommen.
  - **De ankers** van die negen kaarten breken, zonder omleiding: een server kan een anker niet omleiden, en er zijn geen openbare links.
  - **De afbeelding van een korte vorm**, zoals de top 5 van Doelpuntenmakers, mag worden gedeeld, met "top 5" in de kop.
  - **De kaart Stand op de homepage** krijgt geen regel met de topscorer: de projecteigenaar wil dat niet.
- **Waarom:** de balk met Podcasts staat op `/` op het eerste scherm, dus Podcasts blijft één tik van de homepage.
  Het menu blijft kort en past op 390 pixels.
  Zonder de negen kaarten is Wedstrijden een korte pagina.
  Optie 4 is optie 1 in stappen, dus wat we nu bouwen gaat niet verloren als Wedstrijden groeit.
  Het zoeken doorzoekt koppen, afleveringen van podcasts en artikelen van de redactie, dus het is een zoekopdracht in het nieuws.
  In de balk van Nieuws is het makkelijker te vinden dan in de footer.
- **Nadeel:** we geven op dat alle onderdelen hetzelfde patroon hebben: Wedstrijden krijgt nog geen korte kaarten en balk.
  Podcasts is vanaf Wedstrijden en Statistieken twee tikken.
  De ankers van negen kaarten breken.
  Met Statistieken is het menu 345 pixels breed, en op een telefoon van 375 pixels valt Forum naar een tweede rij.
- **Gevolg:** de bouw volgt in #482 (Podcasts verhuist en Nieuws krijgt een balk) en #483 (de pagina Statistieken).
  De top 5, Spelers, Tegenstanders en Seizoenen, de wedstrijdpagina en een balk voor Wedstrijden volgen als eigen issues.
- **Alternatieven:** de drie andere opties van het ontwerp.
  - Optie 1: elk onderdeel een hoofdpagina met korte kaarten en een balk.
    Dat is nu te veel werk: negen nieuwe adressen en korte vormen voor een pagina met drie kaarten.
  - Optie 2: Podcasts en Statistieken als eigen onderdelen in een menu van vijf, zonder balk.
    Dat schaalt niet: bij acht onderdelen staan Wedstrijden en Statistieken op een telefoon achter "Meer".
  - Optie 3: elk onderdeel een hub met "Alle …"-knoppen, zonder balk.
    Een stap naar een zusterpagina kost dan twee tikken, en Podcasts staat laag op de homepage.
  - De Stand naar Statistieken: er is geen goede reden voor, want de stand hoort bij de lijsten.
  - `/podcasts` houden en `/nieuws/podcasts` met een omleiding laten verwijzen: zonder openbare links is een omleiding niet nodig.
  - Het zoeken in de footer laten op `/zoeken`: het is daar moeilijk te vinden, en het adres past niet bij de andere pagina's van Nieuws.
- **Later:** de balk van Nieuws heeft op verzoek van de projecteigenaar (31 oktober 2026) de volgorde Archief, Podcasts en Zoeken, en niet Podcasts, Archief en Zoeken.
- **Later:** de top 5 en Spelers staan sinds 31 oktober 2026 op `/statistieken` en `/statistieken/spelers`; zie _Statistieken toont de top 5 van de doelpuntenmakers, en de volledige lijst staat op Spelers_.
- **Later:** zie _Tegenstanders is een lijst van alle clubs en een pagina per club, onder Statistieken_ (31 oktober 2026): Tegenstanders is er, naast Spelers, in de balk van Statistieken.
- **Later:** zie _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026): `/` is niet meer Nieuws en heeft geen balk, Nieuws is `/nieuws` en is het archief (dat item vervalt), en de balk van Nieuws heeft Podcasts en Zoeken.
  De rest van dit besluit blijft gelden.
- **Later:** zie _De kaart met de uitslagen staat op Wedstrijden en telt dezelfde wedstrijden als Uitslagen_ (2 november 2026): `/wedstrijden` houdt toch een kaart met cijfers, "Hoe vaak welke uitslag", onder de stand en boven de hoofdtrainer in de zijbalk.
- **Later:** zie _Het hoofdmenu heeft vier onderdelen: Nieuws, Wedstrijden, Spelers en Forum_ (6 november 2026): Statistieken is geen onderdeel meer, en Spelers wordt er een (#769).
  Tot #771 heeft het menu vijf onderdelen: Nieuws, Wedstrijden, Statistieken, Spelers en Forum.

## De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage

- **Datum:** 1 november 2026
- **Besluit:** `/` en `/nieuws` zijn twee pagina's met elk hun eigen inhoud.
  - **De homepage `/`** is de voorpagina van de hele site.
    Ze staat niet in het hoofdmenu (het logo wijst ernaartoe) en heeft geen balk met subpagina's.
    De hoofdkolom heeft bovenaan "Van de redactie", in de lange vorm, want daar komt de aankondiging van de livegang, en daaronder "Laatste nieuws" met tien koppen en de link "Alle nieuws" naar `/nieuws`.
    De zijbalk heeft bovenaan het forum ("Nieuwste discussies"), onze zustersite, en daaronder Wedstrijden, Stand en "Nieuwste podcasts".
  - **Het nieuws `/nieuws`** heet "Nieuws" en is het archief: de hoofdkolom heeft alleen koppen, 50 per pagina, met `?bron=` en `?pagina=` zoals eerder.
    De zijbalk heeft van boven naar beneden het filter per bron, één artikel van de redactie als één nieuwsregel (`NewsItem` met de bron "Van de redactie", zonder inleiding en zonder pictogram voor een andere site; zonder artikel geen kaart) en de kaart "Podcasts" met de nieuwste afleveringen.
    Er staan geen wedstrijdkaarten op.
  - **Het hoofdmenu** heeft Nieuws op `/nieuws`.
    Het is het huidige onderdeel op `/nieuws`, `/nieuws/podcasts`, `/nieuws/zoeken` en `/redactie/<naam>`, en de homepage heeft geen huidig onderdeel.
    De balk van Nieuws heeft Podcasts en Zoeken, in die volgorde, op die pagina's; het item Archief vervalt.
  - **Adressen:** geen omleidingen en `?nieuws=` is weg, want er zijn nog geen openbare links (#33).
  - **De aantallen:** elke kaart met een lijst toont standaard vijf items: de discussies en de afleveringen op de homepage, en de afleveringen op `/nieuws` (`itemsPerCard` in `apps/site/src/items-per-card.ts`).
    Het nieuws is de hoofdkaart: "Laatste nieuws" op de homepage blijft tien koppen (`firstHeadlines`), en de lijst op `/nieuws` blijft 50 per pagina (`headlinesPerPage`).
    Kaarten van een eigen soort, zoals de vorige en de volgende wedstrijd en de stand met drie clubs, houden hun eigen aantal.
    De toegestane maten zijn 5, 10, 20 en 50, vast in de code (`listSizes`), en elk aantal in dat bestand komt daaruit; een test zegt dat.
    Een bezoeker kiest geen maat.
    De kolommen zijn niet op gelijke lengte gebracht: bij 1100 pixels breed en met de verzonnen gegevens is de hoofdkolom van de homepage 1339 pixels hoog en de zijbalk 2055.
- **Waarom:** de homepage is het overzicht met de aankondiging bovenaan en het forum prominent, en het nieuws krijgt één plek met zijn eigen balk.
  Een item Nieuws dat naar de homepage wees, gaf op de homepage een balk met subpagina's die de projecteigenaar niet verwachtte.
  Zo bestaat er niets dubbel: Nieuws is het archief, dus een item Archief erbij is overbodig.
  Vijf items per kaart in de zijbalk zijn genoeg om te zien wat er is, en dezelfde maat op elke kaart houdt de pagina's gelijk.
  Een gelijke lengte van de kolommen is minder belangrijk dan genoeg items en gelijke aantallen.
- **Nadeel:** de hoofdkolom van de homepage is korter dan de zijbalk (1339 tegen 2055 pixels bij 1100 pixels), dus onder het nieuws staat leeg vlak naast de zijbalk.
  De hoogte hangt van de gegevens af: lange titels maken een kaart hoger.
  Op een telefoon staat de zijbalk van `/nieuws` na de 50 koppen en de paginering, dus het filter staat ver onderaan (zie #206).
- **Gevolg:** de pagina's en tests van `/` en `/nieuws`, het menu, de e2e-tests en de rooktest zijn bijgewerkt, en de kaarten voor discussies en podcasts zijn onderdelen in `apps/site/src/NewsCards.tsx` die beide pagina's gebruiken.
  Wat verderop in de tijd komt, zoals vijf wedstrijden op de kaart Wedstrijden (#516), verandert de hoogte van de zijbalk.
  De afleveringen van `/nieuws/podcasts` staan op 25 per pagina (`episodesPerPage` in `apps/site/src/podcasts.ts`), en dat is geen maat uit `listSizes`.
- **Alternatieven:** het item Nieuws op `/` laten staan met alleen de balk verborgen op de homepage (twee pagina's op één adres, en Nieuws is dan nooit een eigen plek).
  Een apart item Archief houden naast Nieuws (twee plekken voor dezelfde koppen).
  Omleidingen van de oude adressen (er zijn geen openbare links).
  Twee items per kaart in de zijbalk van de homepage, om de kolommen even lang te maken (de projecteigenaar koos op 1 november 2026 voor vijf per kaart; de eerste versie van dit besluit had twee).
  Een bezoeker laten kiezen tussen 5, 10, 20 en 50 (meer knoppen en een adres per keuze, terwijl de code de maten vastlegt).
  Een korte vorm van `ArticleCard` met de inleiding in de zijbalk van `/nieuws`, zonder "Lees verder" (een tweede vorm van een onderdeel voor één plek; de projecteigenaar koos op 1 november 2026 voor de nieuwsregel, zoals de andere kaarten).
- **Later:** zie _De kaart met podcasts toont de afleveringen van de laatste 8 dagen_ (7 november 2026): de kaart met podcasts op de homepage en op `/nieuws` toont alleen afleveringen van de laatste 8 dagen, tot vijf.
- **Later:** zie _Op de homepage staat Wedstrijden boven het forum_ (6 november 2026): de zijbalk van de homepage begint met Wedstrijden en Stand, dan het forum, dan de podcasts.
- **Later:** zie _De kaart Laatste nieuws toont de koppen van de laatste 3 dagen, minstens 5 en hoogstens 20_ (9 november 2026): de link heet "Al het nieuws", en "Laatste nieuws" toont geen vaste tien koppen (`firstHeadlines`) meer.
- **Later:** op 25 november 2026 staat "Nieuwste podcasts" niet meer in de zijbalk, maar in de hoofdkolom onder "Laatste nieuws" (zie _Elk open spel heeft een kleine kaart op de voorpagina, onder het forum_, #1645).

## De kaarten van Statistieken staan in een hoofdkolom en een brede zijbalk, vier links en vijf rechts

- **Datum:** 31 oktober 2026
- **Besluit:** de pagina Statistieken maakt zijn twee gelijke kolommen met wat het designsysteem al heeft: een `Page.Main` met de kop en de kiezer als `intro`, en een `Page.Sidebar` met `wide`.
  Er komt geen nieuwe variant van `Page.Body`, alleen een verhaal (_Met twee gelijke kolommen_ bij Patronen › Pagina) en een regel in de documentatie van `Page.Sidebar` en van het patroon.
  - **De verdeling:** de eerste vier kaarten in de volgorde van de balk "Op deze pagina:" staan links in de hoofdkolom (Onze plek in de competitie, Verloop van het seizoen, Reeksen en Thuis en uit).
    De andere vijf staan rechts in de zijbalk (Doelpuntenmakers, De nul gehouden, Doelpunten per kwartier, Hoe de wedstrijden verlopen en Uitersten), met de bronvermelding als laatste.
  - **De volgorde:** de broncode is de volgorde van de balk en van een telefoon, dus eerst de hoofdkolom en dan de zijbalk.
    De kolommen volgen de broncode van boven naar beneden, zonder rijen die elkaar in de weg zitten.
  - **De naam van de zijbalk** is "Meer cijfers over het seizoen", want de zijbalk is een `aside` en krijgt een naam.
- **Waarom:** `wide` maakt de zijbalk even breed als de hoofdkolom en doet dat vanaf het breekpunt dat het designsysteem voor twee kolommen heeft, precies wat Wedstrijden al had.
  Een nieuwe variant zou hetzelfde doen onder een andere naam.
  Een pagina heeft één `main`, dus een tweede hoofdkolom kan niet.
  Gemeten op 1100 pixels breed, met de verzonnen gegevens van de controle, is de linker kolom 2107 pixels hoog en de rechter 2651, met de bronvermelding erbij.
  De kaarten zijn 191 tot 665 pixels hoog, met 32 pixels ertussen.
  Bij een andere verdeling is het verschil groter: bij 5 en 4 is de linker kolom 2773 en de rechter 1985, en bij 3 en 6 is de linker 1547 en de rechter 3211.
  Met 4 en 5 is het verschil het kleinst, 544 pixels.
  De hoogte hangt af van de gegevens: meer doelpuntenmakers of meer wedstrijden met de nul gehouden maken de rechter kolom hoger.
  Dat nemen we aan, want een andere verdeling per seizoen zou de volgorde van de balk breken.
- **Alternatieven:** de kolommen laten vullen door de browser met CSS-kolommen (`columns: 2`).
  Die verdelen de kaarten zelf over de kolommen, maar een kaart die groeit, zoals De nul gehouden met "Laad 5 meer", springt dan naar de andere kolom, en een lange kaart laat een gat achter.
  Een raster met rijen van twee kaarten: de volgorde op een telefoon (links, rechts, links, rechts) is dan niet die van de kolommen, en de kaarten van een rij zijn niet even hoog.
  Een nieuwe prop op `Page.Body` of `Page.Main` voor twee kolommen: dubbel werk naast `wide`.

## Statistieken toont de top 5 van de doelpuntenmakers, en de volledige lijst staat op Spelers

- **Datum:** 31 oktober 2026
- **Besluit:** de kaart Doelpuntenmakers op `/statistieken` toont de top 5, en de volledige lijst staat op een nieuwe pagina Spelers, de eerste subpagina van Statistieken.
  - **De kaart op Statistieken** houdt zijn naam, zijn anker `doelpuntenmakers` (met het oude `topscorers`), zijn afbeeldingsknop, "Gebaseerd op" en de bronvermelding.
    Onder de kop staat "De top 5 van 17 spelers die scoorden", zodat de afbeelding "top 5" zegt, en onder de tabel de link "Alle doelpuntenmakers" naar de pagina Spelers van hetzelfde seizoen.
  - **De gelijke plekken:** de kaart toont iedereen die op een van de eerste vijf plekken staat.
    Delen twee spelers de vijfde plek, dan staan ze er allebei in, en de kaart kan meer dan vijf namen tonen.
    Staan er drie spelers op de vierde plek, dan blijven ze alle drie en is er geen vijfde plek.
    Er is geen grens aan het aantal rijen.
    Is er niemand weggelaten, omdat vijf spelers of minder scoorden of omdat iedereen gelijk staat, dan staat er geen "top 5" maar het aantal spelers, zoals op de pagina Spelers: "4 spelers hebben gescoord".
  - **De adressen** van Spelers zijn `/statistieken/spelers` voor het lopende seizoen en `/statistieken/spelers/2025-26` voor een eerder seizoen, met de kiezer op `/statistieken/spelers/kies`.
    De regels zijn die van Statistieken: één adres per seizoen, een onbekend seizoen geeft "niet gevonden", en lukt het lezen niet, dan staat er de foutpagina.
    De pagina gebruikt `loadSeasonPage`, `seasonOfAddress` en `pickedSeasonResponse` uit `src/season-page.ts`, dus er is niets gekopieerd.
  - **De pagina Spelers** heeft de kaart die op Statistieken stond, met alle spelers, hetzelfde anker en dezelfde kaart (`TopScorersCard`), zonder de link.
    De bezoekteller telt een seizoen van Spelers als een bezoek aan `/statistieken/spelers`, zoals bij Statistieken.
  - **De balk met subpagina's** van Statistieken heeft Spelers.
    Op `/statistieken` is geen subpagina de huidige; op `/statistieken/spelers` is Spelers dat wel (`aria-current="page"`), en Statistieken is op beide pagina's het huidige onderdeel van het menu.
    De balk "Op deze pagina:" van Spelers heeft één link, naar de kaart.
- **Waarom:** de lijst met doelpuntenmakers is met zestien tot twintig rijen te lang voor een pagina met negen kaarten, en het is de kaart die het meest groeit.
  De top 5 laat zien wie er bovenaan staat en is kort genoeg om als afbeelding te delen.
  Wie de rest wil, heeft één tik nodig.
  Gelijke plekken horen er helemaal bij: de zesde speler met evenveel doelpunten als de vijfde weglaten, zou een willekeurige keuze zijn.
  Een grens van acht rijen, zoals de kaart ooit had, geeft hetzelfde probleem een andere plek.
  Het gedeelde stuk maakt dat de top 5 en de lijst nooit uit elkaar lopen: ze komen uit dezelfde telling (`topScorersOf`), en de top 5 is er het begin van (`topFiveOf`).
- **Nadeel:** de kaart op Statistieken heeft een wisselende hoogte, want de gelijke plekken tellen mee: in een seizoen waarin iedereen één doelpunt maakte, staan alle spelers erin.
  De afbeelding van de kaart bevat ook de link "Alle doelpuntenmakers", als tekst, omdat de knop de kaart kopieert.
  De balk "Op deze pagina:" van Spelers heeft één link, naar de enige kaart; hij krijgt er meer als de extra's van #403 en #407 erbij komen.
- **Alternatieven:** de volledige lijst houden en de kaart inklappen met een knop (kost JavaScript of een extra adres, en de afbeelding toont dan de hele lijst); de top 5 op een vaste hoogte afkappen en een speler met evenveel doelpunten weglaten (willekeurig); de vijf met gelijkstaanden tot hoogstens acht rijen, zoals de kaart eerder had (een grens die de gelijke plekken toch afkapt); Spelers alleen met de lijst, zonder balk met subpagina's (de pagina is dan alleen via de link te vinden).
- **Later:** zie _De kaart met topscorers toont alle doelpuntenmakers_ (26 oktober 2026): sinds 31 oktober 2026 toont `/statistieken` weer de top 5, nu met alle gelijke plekken en zonder grens, en de volledige lijst staat op `/statistieken/spelers`.
- **Later:** zie _Spelers met evenveel doelpunten delen één rij in de korte tabel met doelpuntenmakers_ (4 november 2026): de kaart op Statistieken heeft sinds dit besluit hoogstens vijf rijen, ook als meer dan vijf spelers erin staan.
- **Later:** zie _De pagina Spelers toont bijzondere doelpunten_ (31 oktober 2026): Spelers heeft sinds die dag een tweede kaart, en de balk "Op deze pagina:" van Spelers heeft twee links.
- **Later:** zie _Tegenstanders is een lijst van alle clubs en een pagina per club, onder Statistieken_ (31 oktober 2026): de balk met subpagina's van Statistieken heeft sindsdien ook Tegenstanders, en op de pagina's daarvan is Tegenstanders de huidige subpagina.
- **Later:** zie _Doelpuntenmakers staan op één plek: Spelers_ (6 november 2026): Cijfers toont geen top 5 meer (#774).
  Sinds #769 staat Spelers op `/spelers`, met `/spelers/<seizoen>` en `/spelers/kies`, en is Spelers een onderdeel van het hoofdmenu.

## Tegenstanders is een lijst van alle clubs en een pagina per club, onder Statistieken

- **Datum:** 31 oktober 2026
- **Besluit:** onder Statistieken komen de lijst `/statistieken/tegenstanders` en een pagina per club, `/statistieken/tegenstanders/<club>`, met de onderlinge resultaten over alle seizoenen die we hebben (#415).
  - **De lijst** heeft elke club die in de gegevens staat, zonder minimum aantal wedstrijden, van A tot Z.
    De kolommen zijn Club, Gespeeld, Gewonnen, Gelijk, Verloren en Doelpunten (voor–tegen).
    De vijf cijferkolommen hebben een afkorting (G, W, GL, V, D) met het hele woord voor een schermlezer, en een regel onder de tabel legt ze uit, zodat de tabel op een telefoon past.
    Elke clubnaam is een link; de tabel heeft geen knop om te sorteren en geen paginering.
    Een club met alleen wedstrijden die nog niet zijn gespeeld, staat erin met nullen.
  - **De pagina van een club** heeft de naam als h1, met "Eerder: …" eronder als Wikipedia de club onder andere namen schrijft.
    De kaart "Onze uitslagen tegen …" heeft een tabel met Totaal, Thuis en Uit en de rijen gespeeld, gewonnen, gelijk, verloren, doelpunten voor en doelpunten tegen, zonder punten, omdat de beker er geen geeft.
    Eronder staan de grootste overwinning en de grootste nederlaag, als regels zoals op de kaart Uitersten; bij twee even grote wint de latere, zoals daar.
    De kaart heeft de afbeeldingsknop, en de naam van de club staat in de kop, zodat de afbeelding zegt waarover hij gaat.
    De kaart Wedstrijden toont elke gespeelde wedstrijd, de nieuwste eerst, als korte regel (`ShortMatch`) met het seizoen en de competitie erboven.
    De regel noemt de club zoals Wikipedia hem in die wedstrijd schreef, dus een oude naam is zichtbaar.
    Een wedstrijd die nog niet is gespeeld, staat er niet in.
  - **De zin over het aantal** houdt de vorm van de andere kaarten, "Gebaseerd op alle 12 gespeelde wedstrijden", en krijgt "sinds 2010/11" erachter: het eerste seizoen waarvan we wedstrijden hebben, ook als de eerste wedstrijd tegen deze club later was.
    Bij de keuze Eredivisie staat er "in de Eredivisie" bij.
    De vorm van die zin is onderdeel van #494 en verandert hier niet.
  - **De schakelaar van #406** werkt op beide pagina's, met `?competitie=eredivisie` in elke link, en staat er alleen als er een gespeelde bekerwedstrijd is (bij de club: tegen die club).
    Een club die we alleen in de beker troffen, staat bij Eredivisie niet in de lijst, en zijn pagina zegt "In de Eredivisie hebben we nog niet tegen deze club gespeeld."
    Een andere waarde, een lege waarde en een waarde die twee keer staat, geven "niet gevonden", en een slug die geen club heeft ook.
    **Later:** zie _De bron staat bij de wedstrijden, per bron_ (8 november 2026): de schakelaar van een seizoen staat er ook alleen als dat seizoen een wedstrijd van de Eredivisie heeft.
    De pagina's hebben geen seizoenskiezer, want ze tellen alle seizoenen.
  - **De balk van Statistieken** heeft Tegenstanders naast Spelers.
    Op de lijst en op elke clubpagina is Tegenstanders de huidige subpagina (`aria-current="page"`), en Statistieken is het huidige onderdeel van het menu.
  - **De bezoekteller en de sitemap:** de lijst staat in `pages.ts`, dus in de sitemap en de teller.
    Elke clubpagina staat in de sitemap, uit de database zoals de artikelen, en telt mee onder zijn eigen adres, nadat de database heeft bevestigd dat de club bestaat, zoals bij een artikel.
    Een verzonnen adres is dus geen rij in de tellers.
  - **De bron:** onderaan staat de volledige bronvermelding van Wikipedia met een link naar de pagina's van alle seizoenen die in de cijfers zitten (op de lijst alle seizoenen, bij een club de seizoenen waarin we hem troffen), met de licentie CC BY-SA 4.0.
    Daarvoor is er een query, `listAllWikipediaPages`, die de pagina's van alle seizoenen in één keer geeft.
- **Waarom:** een supporter wil weten hoe vaak we van een club wonnen, en de clubs hebben sinds #496 een adres dat blijft werken.
  Een lijst van alle clubs zonder minimum laat zien wat we hebben; de pagina's vullen zich vanzelf als #414 oudere seizoenen importeert.
  De afkortingen houden de tabel op een telefoon smal, en de zin "sinds …" laat zien hoe ver de cijfers teruggaan.
  Een bron die alle seizoenen noemt, is de eerlijke vermelding voor cijfers die uit al die pagina's komen.
- **Hoe:** de cijfers van de lijst komen uit `listClubRecords` en die van een club uit `listClubMatches`, via `src/opponents.ts`.
  Daar staan ook de optelling van een lijst wedstrijden (`tallyOf`, `summaryOf`) en de gecachete lezingen.
  De lijst heeft twee sleutels in de cache, alle wedstrijden en de Eredivisie, en de wedstrijden van een club staan per slug in de cache, pas nadat de slug is gecontroleerd tegen de bekende clubs, want een bezoeker kan elk adres verzinnen.
  Een test laat zien dat Totaal gelijk is aan Thuis plus Uit en dat gewonnen, gelijk en verloren samen het aantal gespeelde wedstrijden zijn, voor alle wedstrijden en voor de Eredivisie, en een e2e-test dat de cijfers van een club in de lijst die van zijn pagina zijn.
  `DataTable` kreeg `href` op een rij, zodat de rijkop een link is.
  `CompetitionSwitch` kreeg een zusje, `CompetitionLinks`, voor een pagina die zelf weet of er iets te kiezen valt.
- **Nadeel:** de bronvermelding wordt lang zodra #414 de oudere seizoenen importeert, want elk seizoen heeft tot drie pagina's.
  Een cel als "7–5" leest een schermlezer als twee getallen zonder het woord "tegen"; de kolomkop zegt "doelpunten" en de regel onder de tabel "voor–tegen".
  De lijst heeft clubs met nullen zolang we alleen een wedstrijd uit de toekomst tegen ze hebben.
- **Alternatieven:** alleen clubs met een minimum aantal wedstrijden (de projecteigenaar koos er geen); hele woorden als kolomkop (past niet op een telefoon); de lijst sorteerbaar of met paginering (te veel voor een lijst van enkele tientallen clubs); een kaart met tegenstanders op de pagina Statistieken (de pagina is al vol); de bronvermelding in korte vorm, "Bron: Wikipedia" (zegt niet uit welke pagina's de cijfers komen); in de cache een sleutel per verzonnen slug (laat het geheugen volgroeien).
- **Later:** zie _Een tabel sorteert op een kolom met knoppen in de koppen, die er alleen met JavaScript zijn_ (31 oktober 2026): de lijst sorteert sindsdien met JavaScript op elke kolom en heeft bij de keuze Eredivisie de kolom Punten.
  De tabel van de server blijft van A tot Z, zonder knoppen.
- **Later:** zie _De pagina van een club toont de namen van zijn stadion en heeft een zijkolom_ (1 november 2026): de pagina van een club heeft sindsdien een hoofdkolom en een zijkolom.
  Wedstrijden staat in de hoofdkolom en is wit, Onze uitslagen staat in de zijkolom en is zacht (niet meer warm), en de kaart Stadion(s) en de bronvermelding staan daaronder.
  De volgorde van de kaarten en hun vlakken zijn dus niet meer die van hier.
- **Later:** zie _De pagina van een tegenstander toont de uitslagen als donutgrafiek per score_ (4 november 2026): de zijkolom van de pagina van een club heeft sindsdien ook de kaart "Hoe vaak welke uitslag", direct onder "Onze uitslagen tegen …".
- **Later:** zie _De tabel in "Onze uitslagen tegen …" heeft Thuis en Uit als rijen met Totaal eronder, zoals de kaart Stand_ (2 november 2026): de tabel op de kaart heeft Thuis, Uit en Totaal als rijen en G, W, L, V, P en D als kolommen, met de woorden onder de tabel, en niet meer de zes onderdelen als rijen.
  De rest van de kaart blijft.
- **Later:** zie _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_.
  De kolommen zijn nu G, W, G, V, D en (bij de Eredivisie) P, met de woorden winst en verlies in plaats van gewonnen en verloren, en G gelijk in plaats van GL.
- **Later:** zie _De kaart Wedstrijden op de pagina van een club heeft een rij met de laatste vijf uitslagen_ (2 november 2026): de kaart Wedstrijden heeft sindsdien direct onder de kop de rij Laatste wedstrijden, bij ten minste vijf gespeelde wedstrijden in de gekozen competitie.
  De lijst eronder blijft.
- **Later:** zie _De pagina van een club toont ook de wedstrijden die nog komen, bovenaan de kaart Wedstrijden_ (3 november 2026): een wedstrijd die nog niet is gespeeld staat er sindsdien wel in, als `Match` bovenaan in dezelfde lijst, vóór de gespeelde wedstrijden.
  De lijst en de samenvatting tellen nog steeds alleen gespeelde wedstrijden.
- **Later:** zie _`Match` is voor een volledige lijst, `ShortMatch` voor een selectie_ (4 november 2026): de kaart Wedstrijden toont sindsdien elke wedstrijd als `Match`, met de competitie en de ronde in de regel en het jaar bij de dag, en niet meer als korte regel (`ShortMatch`) met het seizoen en de competitie erboven.
- **Later:** zie _Tegenstanders heeft een zijkolom met de kaart Gemiddeld resultaat, en "Alle tegenstanders" is wit_ (4 november 2026): de lijst heeft een zijkolom met de top 10 en de bronvermelding, en is wit.
- **Later:** zie _"Eerder" toont alleen echte naamswijzigingen_ en _De wedstrijdlijsten tonen de naam van het seizoen, de kop de naam van nu_ (4 november 2026): de regel "Eerder: …" onder de kop komt sindsdien uit de lijst van de redactie in plaats van uit de schrijfwijzen van Wikipedia, en de wedstrijden noemen de club met de naam van het seizoen als de club een lijst heeft.
  Een club zonder lijst heeft geen regel, en toont de schrijfwijze van Wikipedia in zijn wedstrijden zoals voorheen.
- **Later:** zie _Het hoofdmenu heeft vier onderdelen: Nieuws, Wedstrijden, Spelers en Forum_ (6 november 2026): Tegenstanders en de cijfers van het seizoen komen onder Wedstrijden (#770 en #771).
  Tot dan staat Tegenstanders nog in de balk van Statistieken, die geen Spelers meer heeft.
- **Later:** zie _Tegenstanders hoort bij Wedstrijden_ (6 november 2026): de lijst en de pagina's van de clubs staan sinds #770 op `/tegenstanders` en `/tegenstanders/<club>`, in de balk onder Wedstrijden.
  De oude adressen onder `/statistieken` bestaan niet meer, zonder omleiding.
- **Later:** zie _De competitie heet naar de wedstrijden die we tellen_ (30 november 2026) in `redactie.md`: bij die keuze noemen de teksten de competitie naar de wedstrijden die ze tellen, dus ook "de Eerste divisie" of "de competitie".

## De pagina van een club toont ook de wedstrijden die nog komen, bovenaan de kaart Wedstrijden

- **Datum:** 3 november 2026
- **Besluit:** de kaart Wedstrijden op de pagina van een club toont ook elke wedstrijd tegen die club die nog komt (#669).
  - **Wat telt als komend** is wat Programma onder het programma zet: `programmeOf` in `src/matches.ts` is de ene regel voor allebei (`overviewOf` en `upcomingOf` in `src/opponents.ts` gebruiken hem).
    Een geplande wedstrijd, een uitgestelde en een wedstrijd zonder aanvangstijd van een dag die nog niet voorbij is, staan erbij; een wedstrijd die begonnen is zonder uitslag staat er niet bij.
  - **Alle competities, en de keuze telt mee:** zonder maximum, en bij `?competitie=eredivisie` valt een bekerwedstrijd weg, zoals bij de gespeelde wedstrijden.
    De schakelaar staat er ook als de club alleen een komende bekerwedstrijd heeft.
  - **Dezelfde kaart, dezelfde lijst, geen onderkoppen:** de komende wedstrijden staan vóór de gespeelde in de lijst van de kaart, onder de rij Laatste wedstrijden.
    Een komende wedstrijd heeft geen uitslag en een andere regel (`Match`, met de competitie), en dat is genoeg om hem van een gespeelde te onderscheiden.
    Zonder komende wedstrijden is de kaart zoals hij was.
  - **De regel is `Match`**, met de competitie in de regel zoals in Programma: de dag en tijd met het stadion, de clubs, en de competitie met de ronde, zonder seizoen en zonder toeschouwers of scheidsrechter.
    De wedstrijden staan op datum, de eerstvolgende bovenaan; een uitgestelde staat waar zijn datum hem zet, zoals in Programma.
  - **Een club die we nog niet speelden** (een promovendus) met een komende wedstrijd heeft de kaart met alleen die wedstrijden, zonder zin: dat er geen uitslag staat, zegt genoeg.
    Heeft de club niets gespeeld en niets dat komt, dan staat er buiten de kaart de zin "We hebben nog niet tegen deze club gespeeld." zoals eerder.
    De zijkolom met Onze uitslagen en Stadion(s) blijft weg, want die hebben gespeelde wedstrijden nodig.
    De bronvermelding komt wel, in een zijkolom met alleen de bron, want de komende wedstrijden komen van dezelfde pagina's van Wikipedia; ze telt de seizoenen van de komende wedstrijden mee.
- **Waarom:** wie een club zoekt, wil ook weten wanneer en waar we hem weer treffen, op één plek voor alle wedstrijden tegen die club.
  Eén regel voor wat komt, in Programma en hier, voorkomt dat de twee pagina's het oneens zijn over een uitgestelde of een begonnen wedstrijd.
- **Alternatieven:** een eigen kaart voor de komende wedstrijden, erboven of in de zijkolom; de keuze voor de competitie negeren, zoals de kaart Stadion doet; alleen de eerstvolgende wedstrijd tonen; een zin "we spelen niet meer tegen deze club" als er niets komt (fout als het programma nog niet gepubliceerd is); `ShortMatch` als regel, zoals de gespeelde wedstrijden; twee onderkoppen, "Komende wedstrijden" en "Gespeelde wedstrijden", en een zin onder de tweede voor een club die we nog niet speelden (de projecteigenaar wilde geen koppen; het ontbreken van een uitslag zegt genoeg).
- **Later:** zie _`Match` is voor een volledige lijst, `ShortMatch` voor een selectie_ (4 november 2026): `ShortMatch` voor de gespeelde wedstrijden is vervallen.
  De kaart Wedstrijden heeft sindsdien één soort regel, `Match`, voor de komende en de gespeelde wedstrijden; een komende wedstrijd valt nog altijd op omdat hij geen uitslag heeft.
- **Later:** de volgorde van de wedstrijden die nog komen is op de kaart Wedstrijden van een club omgekeerd (zie _De kaart Wedstrijden van een club heeft een keuze Alle, Thuis en Uit en toont de wedstrijden die nog komen van ver naar dichtbij_, 19 november 2026): de verst weg eerst, de eerstvolgende laatst.
  Programma houdt de eerstvolgende bovenaan, en `upcomingOf` geeft hem nog zo; de kaart draait hem om.

## De balk van Statistieken komt uit een slot van de layout en houdt het seizoen en de keuze vast

- **Datum:** 31 oktober 2026
- **Besluit:** de links van de balk onder het hoofdmenu bij Statistieken, Spelers en Tegenstanders, houden het seizoen en de keuze tussen alle wedstrijden en de Eredivisie vast (#498).
  De balk komt uit een nieuw slot van de layout, `@subnav`, en niet meer uit de vaste lijst in `SiteNavigation`.
  - **De adressen:** op `/statistieken/2025-26?competitie=eredivisie` gaat Spelers naar `/statistieken/spelers/2025-26?competitie=eredivisie`, en op Spelers gaat Tegenstanders naar `/statistieken/tegenstanders?competitie=eredivisie`.
    Het lopende seizoen heeft zoals overal één adres zonder seizoen, en zonder keuze is er geen parameter.
    Tegenstanders telt alle seizoenen, dus die link houdt alleen de keuze vast.
    Een keuze die de pagina niet kent is de pagina "niet gevonden", en dan wijzen de links naar de standaard.
  - **Het hoofdmenu** houdt niets vast: Statistieken in het menu is altijd `/statistieken`, het lopende seizoen met alle wedstrijden.
    De balk heeft geen link terug naar Statistieken; dat is het item van het menu.
  - **Het slot:** `layout.tsx` zet `@subnav` naast `@shortcuts` en geeft het aan `SiteNavigation` (`statisticsBar`), dat het aan het item Statistieken geeft.
    Alleen de pagina's van Statistieken hebben een route in het slot: `/statistieken`, `/statistieken/<seizoen>`, `/statistieken/spelers`, `/statistieken/spelers/<seizoen>`, `/statistieken/tegenstanders` en `/statistieken/tegenstanders/<club>`.
    Elke route leest `?competitie=` en het seizoen uit het adres op de server en tekent de balk met dezelfde functie, `StatisticsBar` in `src/statisticsBar.tsx`.
    Elk ander adres, ook de homepage, krijgt een leeg slot (`[...rest]`, `page.tsx` en `default.tsx`).
  - **Het designsysteem:** een item van `Navigation` kreeg de eigenschap `bar`, een `ReactNode` die de balk vervangt die `Navigation` uit `subitems` tekent, onder dezelfde voorwaarden.
    De balk zelf is nu een eigen onderdeel, `NavigationBar`, zodat een pagina hem kan tekenen.
    De `subitems` blijven nodig, want die zeggen welke subpagina de huidige is.
    Zonder `bar` is de uitvoer gelijk aan die van vroeger, dus de balk van Nieuws verandert niet; een test laat dat zien.
- **Waarom:** de keuze staat in de query string, en die lezen kan alleen een pagina of een slot op de server, of een clientcomponent met `useSearchParams`.
  `useSearchParams` in een clientcomponent van de root-layout vraagt een Suspense-grens in de layout, en die raakt elke pagina van de site; zonder JavaScript kent de balk de keuze dan ook niet.
  Een slot doet dat in de HTML van de server, voor alleen de pagina's die het nodig hebben, zoals `@shortcuts` dat voor de balk "Op deze pagina:" al doet.
  De balk blijft zo in het `li` van zijn onderdeel in de ene `nav`, zoals _Het hoofdmenu en het submenu zijn één `nav` tussen de `header` en de `main`, met een geneste lijst_ wil.
- **Gemeten:** de build van deze branch en die van `main` hebben dezelfde vier statische routes (`/_global-error`, `/_not-found`, `/contact/verstuurd` en `/manifest.webmanifest`).
  Alle andere pagina's waren al dynamisch en zijn dat gebleven; geen pagina is dynamisch geworden.
  De pagina's van Statistieken lezen al `searchParams`, dus het slot kost daar geen extra render.
- **Nadeel:** de negen kleine bestanden in `app/@subnav` (zes routes en drie lege) volgen de pagina's van Statistieken; een nieuwe pagina op een dieper adres krijgt zonder route in het slot geen balk.
  Een pagina op één niveau onder `/statistieken` valt onder `[seizoen]`, en een adres dat geen seizoen is, krijgt daar de balk naar het lopende seizoen.
  Een "niet gevonden" onder een diepere map heeft geen balk meer, waar de vaste lijst hem wel liet zien.
  Het slot en de zichtbare balk zijn los van elkaar: het slot tekent de links, `SiteNavigation` kiest uit het pad of ze getoond worden.
  Komt er ooit `next/link`, dan wordt de balk bij een klik vervangen door de balk van de volgende pagina en gaat de focus verloren.
  Nu laadt elke klik de hele pagina, want de site heeft geen `next/link`: de balk is met elke pagina nieuw en de focus begint bovenaan, zoals na elke andere link.
  Een e2e-test controleert de volgorde van het toetsenbord in het menu en de balk.
- **Alternatieven:** `useSearchParams` met een Suspense-grens in `SiteNavigation` (raakt elke pagina en werkt niet zonder JavaScript).
  Het hele menu als slot, `@menu` (het menu wordt bij elke pagina een nieuw onderdeel).
  De balk als tweede `nav` in `@shortcuts` (twee landmarks en een nieuw onderdeel in plaats van de geneste lijst).
  De URL van het verzoek in een header lezen in de layout (elke pagina wordt dynamisch; zie _Het hoofdmenu leest het pad in een clientcomponent_).
  De keuze onthouden in een cookie (zie _De statistieken tellen standaard alle wedstrijden_).
- **Later:** zie _Het hoofdmenu neemt het seizoen van de pagina mee_ (1 november 2026): op de pagina van een afgelopen seizoen is Statistieken in het menu het adres van dat seizoen (`/statistieken/2025-26`) en niet meer altijd `/statistieken`, en Wedstrijden is dat ook; de keuze tussen alle wedstrijden en de Eredivisie houdt het menu nog steeds niet vast.
- **Later:** zie _De schakelaars wisselen met JavaScript in de pagina, en de links blijven de terugval_ (4 november 2026): een klik op Welke wedstrijden wisselt met de router, zonder een nieuwe pagina.
  De balk blijft staan, `@subnav` ververst zijn links met de nieuwe keuze, en de focus blijft op de link waarop is geklikt.
  Voor elke andere link geldt wat hier staat.
- **Later:** sinds #769 (6 november 2026) heeft de balk van Statistieken alleen nog Tegenstanders, want Spelers is een onderdeel van het hoofdmenu (`/spelers`, zonder balk).
  Het seizoen reist mee via het hoofdmenu (`hrefOf`), en de keuze Alle wedstrijden / Eredivisie via de balk van Statistieken.
  De slot `@subnav` heeft geen route meer voor Spelers.
- **Later:** sinds #770 (6 november 2026) is het de balk van Wedstrijden, met alleen Tegenstanders.
  Het slot `@subnav` heeft routes voor `/wedstrijden` en `/tegenstanders`, en Statistieken heeft geen balk meer.
  De bestanden heten `matchesBar.tsx` en `MatchesBar`.

## De pagina van een club toont de namen van zijn stadion en heeft een zijkolom

- **Datum:** 1 november 2026
- **Besluit:** de pagina van een tegenstander (`/statistieken/tegenstanders/<club>`) krijgt de kaart "Stadion" of "Stadions" en een nieuwe indeling (#557).
  - **De namen** komen uit de Eredivisie-wedstrijden waarin de tegenstander thuis speelde, dus onze uitwedstrijden, want daar is het stadion dat van de club.
    Bekerwedstrijden en play-offs tellen niet mee, omdat die op een neutraal veld kunnen zijn, zoals een finale.
    Een gestaakte wedstrijd telt voor zijn begin (zie _Een gestaakte wedstrijd telt voor zijn begin, het restant geeft de uitslag en een regel_), dus ook daar is het stadion dat van de club.
    De kaart staat er ook bij de keuze Eredivisie en bij alle wedstrijden, want de keuze verandert de namen niet.
  - **De namen staan in de volgorde van de wedstrijden**, zoals Wikipedia ze toen schreef.
    Spellingen die alleen verschillen in hoofdletters, spaties of een koppelteken zijn één naam, geschreven zoals de eerste wedstrijd met die naam hem schreef.
    Een twijfelgeval, zoals "Galgenwaard" naast "Stadion Galgenwaard", blijft liever twee regels dan een foute samenvoeging.
    Een naam die na een andere terugkomt (A, B, A) staat als drie regels.
    Een wedstrijd zonder stadion telt niet mee.
  - **De perioden** volgen die van de kaart Hoofdtrainers (`stadiumPeriods` in `src/match-format.ts`): bij één naam staat alleen de naam, bij meer heeft elke naam behalve de laatste "tot" en de dag van de laatste wedstrijd met die naam, en de laatste "vanaf" en de dag van de eerste wedstrijd met die naam.
    Het zijn de dagen van onze wedstrijden, niet van de dag dat de naam veranderde, en een regel onder de lijst zegt dat.
    Bij één naam geen "vanaf", want dat zou zeggen dat het stadion pas toen begon, terwijl onze gegevens maar tot een bepaald seizoen teruggaan.
  - **De kaart** is sterk (regel 2 van _De vier vlakken van een kaart hebben een betekenis_: de organisaties achter de inhoud), heeft een `h2` met het anker `#stadion` voor beide titels en een lijst met `ShortStaff`-regels, zoals Hoofdtrainers.
    Een club zonder wedstrijd waarin hij thuis speelde, of zonder stadion in die wedstrijden, heeft geen kaart.
    De bronvermelding onderaan geldt ook voor deze kaart.
  - **De indeling:** de hoofdkolom heeft de keuze voor de competitie en de kaart Wedstrijden, nu op het witte vlak (regel 1: de hoofdinhoud).
    De zijkolom (`Page.Sidebar`, breed, zo breed als de hoofdkolom, zoals op Statistieken) heeft Onze uitslagen op het zachte vlak (regel 4: cijfers en records die bij de hoofdinhoud horen), dan de kaart Stadion(s) en dan de bronvermelding.
    Op een telefoon volgt de zijkolom op de hoofdkolom.
    Onze uitslagen houdt de tabel, de tekst en de afbeeldingsknop; alleen het vlak en de plaats veranderen.
    De pagina heeft geen warme kaart meer.
    Een club zonder wedstrijden toont dezelfde zin als eerst, zonder kaarten en zonder zijkolom.
- **Waarom:** een stadion krijgt vaak een nieuwe naam, en supporters willen weten hoe het eerder heette.
  Wikipedia noemt in elke wedstrijd de naam die toen gold, dus de wedstrijden die we al hebben, zeggen het al.
  Er is geen nieuwe bron en geen nieuwe tabel nodig.
  De uitwedstrijden in de competitie zijn de enige wedstrijden waarvan het stadion zeker dat van de tegenstander is.
  De wedstrijden zijn de hoofdinhoud van de pagina, dus wit; de cijfers over onze uitslagen zijn het gewone voorbeeld van "records die bij de hoofdinhoud horen".
- **Nadeel:** de periodes zijn zo precies als onze wedstrijden: een stadion dat van naam veranderde tussen twee uitwedstrijden, heeft de overgang ergens in die tussentijd.
  Een club die we nooit in de Eredivisie bezochten, heeft geen kaart, ook al kennen we zijn stadion uit de beker.
  Twee spellingen die we niet samenvoegen, staan als twee namen met een eigen periode.
- **Alternatieven:** ook de bekerwedstrijden en play-offs tellen (een finale op een neutraal veld zou het stadion van de club lijken); "vanaf" ook bij één naam (zegt dat het stadion pas toen begon); alle spellingen in één naam samenvoegen met een lijst van afkortingen en voorvoegsels (een foute samenvoeging is erger dan twee regels); een eigen tabel met stadions en de datum waarop we een naam het eerst zagen (#549, een groter werk dat dit issue niet nodig heeft); Onze uitslagen warm laten (de kaart is geen uitnodiging of iets opmerkelijks, en de pagina heeft dan twee kaarten die de aandacht vragen).
- **Later:** een eigen lijst met stadions per club (#549) zou de namen uit deze kaart kunnen halen, met de datum waarop we een naam het eerst zagen in plaats van de dag van een wedstrijd.
- **Later:** zie _Het beheer bewaart een eigen lijst per club, die de lijst van Wikipedia vervangt_ (4 november 2026): een club met een eigen lijst toont alleen die, met een toelichting onder de naam, en ook als hij geen uitwedstrijd in de Eredivisie had.
- **Later:** zie _Een stadion toont seizoenen, en een dag alleen als het beheer die kent_ (4 november 2026): de perioden zijn seizoenen en geen dagen van wedstrijden, en de regel onder de lijst is weg.
- **Later:** zie _Een staafje is een wedstrijd van de Eredivisie, twee per seizoen, op een as van seizoenen_ (4 november 2026).
  De zijkolom heeft tussen Onze uitslagen en Hoe vaak welke uitslag de kaart Resultaten sinds, op het witte vlak.

## Op Spelers is de ranglijst witte inhoud, en de bijzondere doelpunten staan in de zijkolom

- **Datum:** 1 november 2026
- **Besluit:** op de pagina Spelers (`/statistieken/spelers` en de pagina's van een seizoen) is Doelpuntenmakers de inhoud van de pagina en heeft het witte vlak.
  Bijzondere doelpunten staat in de zijkolom op het zachte vlak.
  Op Statistieken blijft de top 5 in de zijkolom op het zachte vlak (#583).
  - **Het vlak:** `TopScorersCard` krijgt een eigenschap `surface`, `soft` als niets is opgegeven en `default` (wit) op Spelers, zodat Statistieken niet verandert.
  - **De zijkolom:** een `Page.Sidebar` van de gewone breedte, want de kaart is een lijst van korte regels en heeft de breedte van een tabel niet nodig.
    Hij heet "Meer cijfers over de spelers" en volgt op een telefoon op de hoofdkolom, dus de volgorde is er dezelfde.
    De bronvermelding sluit de zijkolom af, zoals op Statistieken.
  - **Ongewijzigd:** de inhoud van de kaart Bijzondere doelpunten, het anker `#bijzondere-doelpunten`, de balk "Op deze pagina:" en de knop voor een afbeelding van beide kaarten.
    Alleen de plaats en het vlak van de kaarten veranderen.
    De balk is vanaf 52 rem weg, en dat is ook de breedte waarop de zijkolom naast de hoofdkolom komt.
- **Waarom:** op Spelers is de ranglijst waarvoor de bezoeker komt, dus wit past bij de inhoud van de pagina (regel 1 van _De vier vlakken van een kaart hebben een betekenis, en elke kaart volgt de eerste regel die past_).
  Bijzondere doelpunten is een record en een bijzaak, dus de zijkolom en het zachte vlak.
- **Alternatieven:** beide kaarten wit onder elkaar (de bijzaak weegt dan even zwaar als de lijst); alles zoals nu; de zijkolom zo breed als de hoofdkolom (de kaart heeft die breedte niet nodig, en de lijst met doelpuntenmakers wordt er smaller van).
- **Later:** vult voor de pagina Spelers de beslissing _De vier vlakken van een kaart hebben een betekenis, en elke kaart volgt de eerste regel die past_ (#537) aan, waarin een ranglijst op het zachte vlak staat.
- **Later:** zie _Op Spelers is de selectie de inhoud van de pagina, en de doelpuntenmakers staan in de zijkolom_ (6 november 2026): de kaart Doelpuntenmakers heeft op Spelers weer het zachte vlak, in de zijkolom, en de kaart Selectie is de witte inhoud van de pagina.
- **Later:** zie _De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie_ (14 november 2026): op `/spelers/cijfers` is Doelpuntenmakers weer de witte inhoud van de pagina, en Bijzondere doelpunten staat in de zijkolom.

## Het hoofdmenu neemt het seizoen van de pagina mee

- **Datum:** 1 november 2026
- **Besluit:** op een pagina met een seizoen in het adres wijzen de menu-items Wedstrijden en Statistieken naar het adres van datzelfde seizoen.
  Het seizoen komt uit het pad en niet uit een parameter of een cookie.
  - **Welke pagina's:** `/wedstrijden/<seizoen>`, `/statistieken/<seizoen>` en `/statistieken/spelers/<seizoen>`.
    Op elke andere pagina, ook op die van het lopende seizoen, blijven de adressen zoals ze waren.
  - **Hoe:** `seasonOfPath` in `SiteNavigation.tsx` leest het seizoen uit het pad met `seasonFromSlug`, dezelfde controle als de pagina's, dus `/wedstrijden/kies` of `/wedstrijden/2023-25` verandert niets.
    `hrefOf` zet het seizoen achter het adres van het menu-item.
    Welk item huidig is (`aria-current`) verandert niet.
  - **De keuze voor de competitie gaat niet mee:** die hoort bij Statistieken, en Wedstrijden heeft haar niet.
    Het menu kan haar niet lezen zonder `useSearchParams` en een Suspense-grens, en de balk onder Statistieken houdt haar al vast.
- **Waarom:** een bezoeker die een afgelopen seizoen bekijkt, verwacht dat de pagina's die erbij horen hetzelfde seizoen tonen.
  Een clientcomponent leest het pad ook op de server, dus het kost geen Suspense-grens en geen onthouden voorkeur.
  Een seizoen dat bij de ene pagina bestaat, bestaat ook bij de andere, dus een meegenomen seizoen leidt nooit naar "niet gevonden".
- **Alternatieven:** een parameter `?seizoen=` (de pagina's hebben al een adres per seizoen, dus dat zou een tweede adres voor dezelfde pagina zijn); het gekozen seizoen onthouden in een cookie (we volgen bezoekers niet, en een cookie maakt het adres afhankelijk van een eerder bezoek).
- **Later:** zie _Het hoofdmenu leest het pad in een clientcomponent_ (22 oktober 2026): het menu leest het pad nu ook voor de adressen van twee onderdelen, niet alleen voor de markering.
- **Later:** sinds #769 (6 november 2026) nemen Wedstrijden, Statistieken en Spelers het seizoen van elkaars pagina mee: `/wedstrijden/<seizoen>`, `/statistieken/<seizoen>` en `/spelers/<seizoen>`.
  Het adres `/statistieken/spelers/<seizoen>` bestaat niet meer.

## De lijst in het beheer heeft een schakelaar voor wel en niet op de site

- **Datum:** 2 november 2026
- **Besluit:** `/beheer/berichten` toont de nieuwste 50 berichten van één groep, met een schakelaar (`SegmentedLinks`, kleine maat, naam "Welke berichten") met "Op de site" en "Niet op de site".
  - **De groep:** "Op de site" is de standaard en heeft niets in het adres.
    "Niet op de site" is `?toon=niet-op-de-site`.
    Een andere waarde valt terug op de standaard.
  - **De regel:** `isOnSite` in `apps/site/src/beheer/items.ts` zegt dat een bericht op de site staat als het niet verborgen is, de import het `relevant` vond en de publicatietijd niet in de toekomst ligt.
    Alle andere berichten staan niet op de site: de verborgen, de twijfelgevallen, de berichten die niet over de club gaan en de berichten met een tijd die nog komt.
    `listItems` gebruikt alleen die functie, en haalt "niet op de site" uit hetzelfde zoekwerk met `not`, dus een bericht staat in precies één groep.
  - **Het vakje:** onder "Niet op de site" staat in het zoekformulier "Alleen door de redactie verborgen" (`?redactie=1`), dat alleen de berichten toont die een redacteur verborg.
    Onder "Op de site" is er geen vakje en telt `redactie` niet, want daar kan geen verborgen bericht staan.
    De schakelaar naar "Op de site" laat het vakje los, die naar "Niet op de site" houdt het vast als het aangevinkt was, en "Toon alle berichten" wist alleen de zoekopdracht.
    Het formulier is een GET-formulier zonder JavaScript met één knop "Zoeken", die de groep meestuurt (`name="toon"` en `value="niet-op-de-site"` op de knop, want het designsysteem heeft geen verborgen veld).
  - **Wie verborg het:** bij een verborgen bericht staat "Verborgen op {tijd} door {e-mailadres}. Reden: …", uit het account in `hidden_by`.
    Bestaat het account niet meer, dan staat er "een verwijderd account".
  - **Geen formulier waar het niets doet:** een bericht dat de import niet op de site zet en dat niemand verborg, krijgt geen formulier om te verbergen.
    De vermelding "twijfelgeval, niet op de site" of "niet over de club, niet op de site" blijft.
    Een bericht met een tijd die nog komt, houdt het formulier en krijgt de vermelding "nog niet gepubliceerd, niet op de site".
  - **Verbergen en tonen:** de acties krijgen de groep, het vakje en de zoekopdracht mee en eindigen op dezelfde groep.
    Het bericht staat daarna in de andere groep, en de melding "Verborgen" of "Weer getoond" zegt wat er gebeurde.
    De acties, de logregels en de rechten zijn niet veranderd.
- **Waarom:** een moderator die iets wil verbergen, scrolde langs berichten die er nooit op stonden, en wie iets weer wil tonen, zocht tussen alles.
  De lengte van 50 geldt per groep, zodat de twijfelgevallen de berichten die wel op de site staan niet wegdrukken.
- **Het verschil met de site:** `isShown` in `packages/db/src/queries.ts` (zie _De site toont alleen `relevant`, en het beheer toont alles met een woord erbij_) is geen losse voorwaarde.
  Hij kijkt ook of de bron aanstaat, laat bij een bericht met een `thread_key` alleen de laatste versie van het verhaal door en voegt een verhaal van twee bronnen van één uitgever samen.
  `isOnSite` doet dat niet, en kijkt per bericht.
  Een bericht dat de site samenvouwt met een nieuwer bericht van dezelfde krant (zelfde onderwerp), of dat van een bron staat die uit is, kan hier dus "op de site" staan terwijl de bezoeker het niet ziet.
  We nemen dat voor lief: de groep is er om een bericht te vinden dat een redacteur wil verbergen, en dat bericht staat er dan nog steeds.
- **Nadeel:** de groep "Op de site" kan een bericht tonen dat de bezoeker door de samenvouwregel of een bron die uitstaat niet ziet.
- **Alternatieven:** `isShown` hergebruiken (hij is geen losse voorwaarde: hij hoort bij de query van de homepage en heeft de bron en de andere versies van het verhaal nodig); een derde keuze "Alles" (de projecteigenaar koos twee groepen); een apart vakje voor de twijfelgevallen (een eigen issue als het nodig blijkt).
- **Later:** zie _Een redacteur kan een twijfelgeval of een bericht dat het filter weghoudt op de site zetten_ (9 november 2026): een bericht staat ook op de site als een moderator het goedkeurde (`approved_at`), en een goedgekeurd bericht zegt "door een moderator op de site gezet".

## Het hoofdmenu toont Beheer voor wie ingelogd is, met een teken in `localStorage`

- **Datum:** 2 november 2026
- **Besluit:** de browser van wie in het beheer komt met een geldige sessie, bewaart een teken in `localStorage`, onder de sleutel `fansite-beheer` met de waarde `1`.
  Het hoofdmenu (`SiteNavigation`) leest het teken en toont dan voor Forum het item Beheer.
  Het laatste item van het menu staat rechts, dus zo blijft Forum waar het stond.
  - **Zetten en weghalen:** `app/beheer/layout.tsx` controleert de sessie op de server (`sessionToken` en `findSession`) en geeft het antwoord aan `AdminMarker`, een clientcomponent die het teken zet of weghaalt.
    De inlogpagina haalt het ook weg: na een zachte navigatie naar een pagina die doorverwijst, wordt de layout niet opnieuw gevraagd.
    Uitloggen leidt naar de inlogpagina, en daar gaat het teken weg.
  - **Lezen:** `useSyncExternalStore` met `false` op de server, dus de HTML is voor elke bezoeker hetzelfde en er is geen hydratiefout.
    Zonder JavaScript is er geen item.
  - **Geen toegang:** het teken is een hulp om een koppeling te tonen.
    Wie het zelf maakt, komt bij de inlogpagina uit.
  - **Inhoud:** alleen het teken.
    Geen geheim, geen rol en geen adres, en het gaat nooit naar de server.
- **Waarom:** een redacteur komt zo vanuit het menu bij het beheer, zonder `/beheer` te typen.
  Het cookie van het beheer is `HttpOnly` en geldt alleen onder `/beheer`, dus de server ziet op een publieke pagina niet wie ingelogd is.
  Kon hij dat wel, dan werd elke pagina een pagina per bezoeker en werkte de cache niet meer.
  De themakeuze staat al zo in `localStorage`, en het past bij de bereidheid om voorkeuren op te slaan.
- **Nadeel:** het item verschijnt een moment na het laden, want de browser leest het teken pas na het hydrateren.
  Een redacteur die in een andere browser inlogt, ziet het item daar pas na een bezoek aan het beheer.
- **Gevolg:** het hoofdstuk Cookies op `/privacy` en de README van de site zeggen dat de browser van een redacteur dit teken bewaart.
- **Alternatieven:** een tweede cookie dat bij elk verzoek meegaat (een tweede cookie naast het enige cookie van de site); een verzoek naar `/beheer` bij elke paginaweergave van elke bezoeker (extra verkeer voor iedereen, en het beheer ziet elk bezoek); het cookie van het beheer voor de hele site laten gelden (elke pagina wordt een pagina per bezoeker, en het geheim gaat bij elk verzoek mee).
- **Later:** zie _De invoer van het verslag staat in `localStorage`, met een knop om te herstellen_ (10 november 2026): `localStorage` bewaart in het beheer ook de invoer van het formulier van een verslag, en de inlogpagina haalt die weg als de redacteur uitlogt.
- **Later:** zie _Loopt het menu door op een tweede rij, dan vult elke rij de breedte_ in `designsysteem.md` (30 november 2026): onder 30rem staan de onderdelen verdeeld over de breedte, dus daar kunnen ze opschuiven als Beheer verschijnt.
  Vanaf 30rem blijft Forum waar het stond.

## De kaart Stand heeft een schakelaar voor de stand over de laatste vijf wedstrijden

- **Datum:** 2 november 2026
- **Besluit:** op `/wedstrijden` heeft de kaart Stand (en Eindstand) onder de kop een schakelaar met "Hele seizoen" en "Laatste 5" (#602).
  - **De weergave:** "Hele seizoen" is de standaard en heeft geen opdracht in het adres.
    "Laatste 5" is `?stand=laatste-5`.
    Elke andere waarde, een lege en een die twee keer staat, is "Hele seizoen" en geeft nooit "niet gevonden" (`parseStandingsView` in `src/standings-view.ts`).
    De links zijn koppelingen die op het anker van de kaart eindigen, zodat de pagina niet naar boven springt.
  - **De berekening:** `lastFiveStandings` in `src/last-five.ts` telt per club de vijf competitiewedstrijden die het laatst zijn gespeeld, op dag en bij dezelfde dag op speelronde.
    Een club met minder dan vijf telt wat hij heeft, en de kolom G laat zien hoeveel dat is.
    Een winst geeft drie punten, een gelijkspel één.
    De volgorde is punten, doelsaldo, gemaakte doelpunten, en dan de naam van de club van A tot Z.
    De plaatsen lopen van 1 tot en met 18, zonder gedeelde plaatsen.
  - **Waar de wedstrijden vandaan komen:** de wedstrijden van sc Heerenveen uit `matches`, dus met wat de redactie zelf invulde, en die van de andere clubs uit `league_results` (zie _De import bewaart de uitslagen van alle clubs_).
    Een wedstrijd van ons staat ook in `league_results`: die rij vervangt de site door die uit `matches`.
    De naam van de tegenstander volgt de rij van dezelfde speelronde waar sc Heerenveen in staat (`leagueResultsOfAllClubs`), want `matches.opponent` schrijft `Excelsior` waar de stand `Excelsior Rotterdam` heeft.
    Een speelronde zonder rij houdt de naam van de wedstrijd.
  - **Wanneer de schakelaar er staat:** alleen als voor elke club het aantal uitslagen in `league_results` gelijk is aan het aantal gespeelde wedstrijden in de stand, er geen uitslag is van een club die de stand niet heeft en er een gespeelde wedstrijd is (`hasAllLeagueResults`).
    Een seizoen waar dat niet zo is, bijvoorbeeld omdat het nog niet opnieuw is geïmporteerd, toont de kaart zoals tot nu toe.
    Dat de uitslagen niet te lezen zijn is een regel in het logboek en geen foutpagina.
  - **De kaart:** dezelfde kolommen en opmaak.
    Het bijschrift voor een schermlezer is "Stand over de laatste vijf wedstrijden op 18 oktober 2026", met de dag waarvoor de stand van het seizoen geldt.
    Een eerder seizoen houdt de naam Eindstand voor de kaart.
    "Gegevens nog niet bijgewerkt" blijft onder de tabel.
    De afbeelding van de kaart maakt een kopie van de kaart, dus de schakelaar staat erin en laat zien welke weergave het is.
  - **Het geheugen:** de uitslagen hebben een eigen cache per seizoen (`getLeagueResults` in `src/matches.ts`), vijf minuten voor het lopende seizoen en een uur voor een afgelopen seizoen, zoals `getMatchData`.
    De andere pagina's vragen ze niet.
    De keuze zit niet in de sleutel van de cache: de berekening is een rekensom op de lijsten die er al zijn.
  - **Wat niet verandert:** de canonieke koppeling, de adreslijst en de seizoenskiezer.
    De kiezer stuurt de keuze niet mee, want een ander seizoen heeft misschien geen schakelaar.
    De kleine tabel op de homepage en de pagina Statistieken blijven zoals ze zijn.
- **Waarom:** de projecteigenaar wil zien wie er nu goed staat, ongeacht het hele seizoen.
  Een eigen berekening uit de uitslagen kan dat, en de stand zelf kan het niet.
  De schakelaar is een koppeling zoals bij `CompetitionSwitch`, zodat hij zonder JavaScript werkt en de keuze te delen is.
  Een schakelaar die alleen verschijnt bij een volledig seizoen voorkomt een tabel die er goed uitziet en niet klopt: de eerdere seizoenen misten soms een paar uitslagen (#608).
  De vergelijking met `played` is dezelfde als die van de import voor zijn waarschuwing.
- **Nadeel:** staat de redactie een uitslag van sc Heerenveen in die Wikipedia nog niet heeft, dan telt die mee in "Laatste 5" en nog niet in de stand van het hele seizoen.
  Tot de volgende import verschillen de twee dan een wedstrijd.
  De schakelaar verdwijnt niet door zo'n uitslag, want de controle telt de uitslagen van de import.
  Een speelronde van sc Heerenveen zonder rij in `league_results` kan de naam van de tegenstander niet corrigeren.
  Dan telt de wedstrijd niet voor die tegenstander als de naam anders is dan in de stand.
- **Alternatieven:** de uitslagen bij de wedstrijden van het seizoen in `getMatchData` laden (elke pagina betaalt voor een vraag die alleen deze kaart nodig heeft); de schakelaar altijd tonen en bij een onvolledig seizoen een melding geven (een tabel die verkeerd kan zijn, of een kaart met een melding die bezoekers niets zegt); de uitslagen van sc Heerenveen uit `league_results` nemen (de uitslag die de redactie invulde zou dan niet meetellen); de keuze in de seizoenskiezer meenemen (een seizoen zonder schakelaar zou dan een keuze krijgen die het niet kent); een onbekende waarde "niet gevonden" laten geven, zoals `?competitie=` (een gedeelde koppeling naar een seizoen dat later geen schakelaar meer heeft, werkt dan niet meer).
- **Later:** de schakelaar staat er alleen in het lopende seizoen, en een club mag één uitslag minder hebben dan de stand zegt; het bijschrift noemt de dag van de laatste uitslag, zie _De schakelaar Laatste 5 hoort bij het lopende seizoen en accepteert één uitslag minder_ (2 november 2026).

## De schakelaar Laatste 5 hoort bij het lopende seizoen en accepteert één uitslag minder

- **Datum:** 2 november 2026
- **Besluit:** op `/wedstrijden` staat de schakelaar "Laatste 5" alleen bij het lopende seizoen, en in het lopende seizoen verschijnt hij ook als de uitslagen één wedstrijd achterlopen (#622).
  - **Een afgelopen seizoen:** de kaart heet Eindstand en heeft geen schakelaar.
    `?stand=laatste-5` geeft daar de gewone kaart, en de pagina vraagt de uitslagen van de clubs niet op.
  - **Het lopende seizoen:** de schakelaar staat er als elke club hoogstens één uitslag minder heeft dan het aantal gespeelde wedstrijden in de stand (`hasEnoughLeagueResults` in `src/last-five.ts`).
    Meer dan één uitslag minder, een uitslag méér dan de stand, een uitslag van een club die niet in de stand staat en een seizoen zonder uitslagen verbergen hem zoals eerst.
  - **Het bijschrift:** "Stand over de laatste vijf wedstrijden op 1 november 2026" noemt de dag van de laatste uitslag in onze gegevens (`lastResultOn` van `lastFiveOf`), niet de dag van de stand.
- **Waarom:** de pagina's van Wikipedia worden los van elkaar bijgewerkt, dus de uitslagen lopen soms een dag of een speelronde achter de stand.
  De strikte regel van _De kaart Stand heeft een schakelaar voor de stand over de laatste vijf wedstrijden_ verborg de schakelaar daardoor vaak in het lopende seizoen.
  Een eerlijk bijschrift met de werkelijke dag is beter dan geen schakelaar.
  De stand over de laatste vijf wedstrijden zegt aan het eind van een seizoen weinig, net als de laatste vijf wedstrijden bij de reeksen (zie _Een eerder seizoen toont bij de reeksen alleen de langste_).
- **Nadeel:** een club met één uitslag minder mist in "Laatste 5" zijn laatste wedstrijd, tot de bron is bijgewerkt.
  Het bijschrift noemt de dag van de laatste uitslag, maar alleen een schermlezer krijgt dat bijschrift: wie ziet, merkt het niet.
- **Alternatieven:** de strikte regel houden (de schakelaar verschijnt zelden); nooit controleren (een ontbrekende wedstrijd kan onopgemerkt een verkeerde stand geven); de schakelaar in elk seizoen laten staan, zoals #602 deed (een eindstand over vijf wedstrijden zegt weinig).

## In de site noemt een import een bestand in `src` met `#src/`, niet met `../../`

- **Datum:** 2 november 2026
- **Besluit:** in `apps/site/src` en `apps/site/e2e` gebruikt elke import die twee of meer mappen omhoog gaat het voorvoegsel `#src/`: `#src/archive` in plaats van `../../archive`.
  - **Wat blijft:** een import uit dezelfde map (`./x`) of de map erboven (`../x`) blijft zoals hij is.
    Dat geldt ook voor een pad naar buiten `src`, zoals `new URL('../../../packages/…', import.meta.url)`: dat is een bestandspad en geen import.
  - **Waar het staat:** `imports` in `apps/site/package.json` (`"#src/*": "./src/*"`) en `paths` in `apps/site/tsconfig.json` (`"#src/*": ["./src/*"]`).
    Ze zeggen hetzelfde.
    Node en Vitest lezen `imports`.
    TypeScript probeert bij het doel van `imports` geen extensies, dus `#src/archive` zonder `.ts` vindt het alleen via `paths`.
  - **Wat Node rechtstreeks laadt:** een bestand dat Node zelf laadt, zoals `src/icon-sets.ts` en wat de scripts in `apps/site/scripts` importeren, schrijft de extensie erbij (`#src/icon-sets.ts`), net als bij `./x.ts` nu.
    Die bestanden gebruiken nu alleen `./`.
  - **De lintregel:** `fansite/site-import-prefix` in `eslint.config.js` weigert een nieuwe import van `../../` in de site, ook de module in `vi.mock` en `vi.importActual`, en noemt het voorvoegsel in de melding.
    Een dynamische `import('../../x')` ziet de regel niet, het script zet hem wel om.
  - **De omzetting:** `apps/site/scripts/use-import-prefix.js` zette 394 imports in 105 bestanden om, met ESLint `--fix` achteraf voor de volgorde.
    Het script blijft staan voor een branch die na de samenvoeging nog zulke imports heeft.
  - **Waar het niet geldt:** `apps/importer` en `packages/*`, waar de paden kort zijn.
    Een pakket in de werkruimte heet al `@fansite/…` en blijft zo.
- **Waarom:** `../../../season-page` zegt niet waar een bestand staat, breekt als je een bestand verplaatst, en maakt elk nieuw bestand diep in `app/` lastiger te lezen.
  Het kwam naar boven toen de Builder van #599 dertien van zulke regels schreef.
  Eén afspraak voor de hele site is beter dan een oplossing per pull request.
  `#` is het enige voorvoegsel dat `imports` in `package.json` toestaat, en het botst niet met een pakket zoals `@fansite/db`.
- **Nadeel:** het voorvoegsel staat op twee plaatsen (`package.json` en `tsconfig.json`).
  `#src` is voor de volgorde van imports een eigen groep, tussen de pakketten en de `../`-imports, met een lege regel erboven en eronder.
  Een branch die vóór deze wijziging is gemaakt, krijgt een samenvoegconflict in elk bestand waar de importregels zijn omgezet.
- **Alternatieven:** alleen `paths` in `tsconfig.json` met `@/` of `~/` (Node laadt `scripts` en `vitest.config.ts` rechtstreeks en kent het niet, en Vitest heeft er een plug-in voor nodig); alleen `imports` met `#src/*` (TypeScript vindt een import zonder `.ts` dan niet); overal `.ts` schrijven bij het voorvoegsel (honderden regels meer om te wijzigen, en een andere schrijfwijze dan de rest van de code); een `baseUrl` met kale paden als `season-page` (botst met pakketnamen); de regels laten zoals ze zijn en alleen een lintregel tegen drie mappen omhoog (de helft van het probleem blijft).

## De kaart met de uitslagen staat op Wedstrijden en telt dezelfde wedstrijden als Uitslagen

- **Datum:** 2 november 2026
- **Besluit:** de kaart "Hoe vaak welke uitslag" staat in de zijbalk van `/wedstrijden`, direct onder de stand en boven de hoofdtrainer, en telt de gespeelde wedstrijden van de competitie en de beker die de lijst Uitslagen toont, zonder schakelaar (#638).
  Een bekerwedstrijd telt met de stand na verlenging, zonder strafschoppen.
  De balk "Op deze pagina:" heeft er een link naar, na Stand.
  **Later:** zie _Een wedstrijd die we op strafschoppen winnen, telt overal als winst_ (7 november 2026): de stand blijft die na de verlenging, maar de uitkomst van een wedstrijd na strafschoppen is een winst of een verlies.
- **Waarom:** de projecteigenaar wil de kaart op Wedstrijden, naast de lijst van de uitslagen die hij samenvat.
  Een telling die minder wedstrijden telt dan de lijst ernaast, zou verwarren.
  De pagina heeft geen schakelaar tussen Eredivisie en alle wedstrijden.
- **Alternatieven:** de kaart op Statistieken, in de kolom met cijfers, met de schakelaar en de regel dat een kaart alleen de Eredivisie telt (#397, #431), waar hij past bij de andere negen kaarten; alleen de Eredivisie tellen op Wedstrijden (het totaal verschilt dan van de lijst).
- **Later:** zie _Een kaart die een telling van meer wedstrijden is, staat op Cijfers, en de schakelaar staat bovenaan de hoofdkolom_ (6 november 2026): de kaart staat op Cijfers en volgt daar de schakelaar; Wedstrijden heeft hem en zijn link in de balk niet meer.

## Uitslagen staan van goed naar slecht: winst, gelijk, verlies, dan doelsaldo, dan doelpunten

- **Datum:** 2 november 2026
- **Besluit:** de uitslagen staan vanuit sc Heerenveen gezien en gesorteerd op uitkomst (winst, gelijk, verlies), dan op doelsaldo (groot naar klein), dan op het aantal doelpunten in de wedstrijd (veel naar weinig) (`scoreCountsOf` in `src/matches.ts`).
- **Waarom:** het beste resultaat staat bovenaan, zoals de projecteigenaar vroeg.
  Doelsaldo en aantal doelpunten leggen de uitslag vast, dus er is geen gelijke stand om op te lossen.
  Een nederlaag met één doelpunt verschil staat vóór een zwaardere.
- **Alternatieven:** sorteren op doelpunten voor (3–0 vóór 4–1); de nederlagen van slecht naar goed.

## Het beheer heeft een balk onder de kop met de schermen, en geen eigen schil

- **Datum:** 2 november 2026
- **Besluit:** het beheer houdt de kop en de voet van de site, met onder het hoofdmenu een balk met de schermen op elke pagina onder `/beheer`, behalve de inlogpagina's.
  Een beheerder ziet Beheer, Berichten, Artikelen, Wedstrijden en Bezoek, een moderator Berichten.
  Wie is ingelogd en de knop Uitloggen staan niet in de balk maar op de startpagina van het beheer, onder de kop: één plek is genoeg, en in de balk passen ze niet op een telefoon (de projecteigenaar koos dat op 2 november 2026).
  De lijst van schermen per rol staat op één plek (`apps/site/src/beheer/screens.ts`), zodat een nieuw scherm één regel erbij krijgt.
  De balk is `SectionBar` in het designsysteem, en de site tekent hem op de server uit de sessie (`AdminBar`), via het slot `@shortcuts` (`app/@shortcuts/beheer`).
  De balk is geen toegangscontrole: elke pagina roept `requireRole` zelf aan, en zonder geldige sessie is er geen balk.
- **Waarom:** er zijn nog maar vier of vijf schermen en de redactie kent de site, dus een eigen schil loont pas bij meer dan zes schermen.
  Wie in het beheer is, moet zien waar hij is en bij de andere schermen kunnen komen, ook op een telefoon.
  De balk staat niet in `app/beheer/layout.tsx`, zoals het issue (#617) zei: een layout tekent in de `Page.Body`, en een extra kind daar breekt de indeling van het raster en de kolommen, vooral bij een pagina met een introductie.
  Het slot staat tussen het hoofdmenu en de `Page.Body`, en leest de sessie op de server, dus de balk is er ook zonder JavaScript en zonder de markering in `localStorage` (die het menu alleen gebruikt om Beheer te tonen).
  `Page.Main` blijft een direct kind van `Page.Body`.
  Een nieuw onderdeel was nodig: `NavigationBar` hoort bij een onderdeel van het hoofdmenu en heeft de ruimte van die `nav` nodig.
  `SectionBar` heeft dezelfde uitstraling (de pillen van de submenubalk, dezelfde rij die zijwaarts scrolt) en hoort bij een onderdeel dat niet op elke pagina in het menu staat.
- **Alternatieven:** een eigen schil met een andere kop (veel werk, en de moderator verliest het menu); alleen de koppeling "Terug naar het beheer" op elke pagina houden (wijst niet naar de andere schermen); de balk als subitems van het item Beheer in het hoofdmenu (het item hangt af van de markering in de browser, dus een redacteur zonder `localStorage` ziet geen balk, en het menu kent de rol niet); de balk in `Page.Body` met CSS naar buiten trekken (zie _De balk komt via een slot in de layout, een parallelle route_).
- **Later:** zie _De balk komt via een slot in de layout, een parallelle route_ (27 oktober 2026): ook `/beheer` vult het slot `@shortcuts`, met een route voor de startpagina en een voor alles eronder.
- **Later:** zie _Uitloggen is de laatste knop van de balk van het beheer_ (2 november 2026): Uitloggen staat niet op de startpagina maar in de balk, op elke pagina; wie is ingelogd (het adres en de rol) blijft onder de kop op de startpagina.
- **Later:** zie _Eén balk voor de subpagina's van het hoofdmenu en de schermen van een onderdeel_ in `designsysteem.md` (2 november 2026): `SectionBar` bestaat niet meer; het beheer gebruikt `NavigationBar` met een `label`, en die balk eindigt vanaf 66rem aan de rand van de kolom.

## Een ontwerp voor een telefoon is het ontwerp voor het hele beheer

- **Datum:** 2 november 2026
- **Besluit:** de telefoon is een eersteklas apparaat voor het hele beheer.
  Wat een pagina daar nodig heeft, maakt ook de bureaubladvorm beter: kortere regels, grotere doelen en minder kolommen.
- **Waarom:** moderators verbergen berichten ook onderweg, en een ontwerp dat op een telefoon werkt, werkt breed ook.
- **Alternatieven:** het beheer voor het bureaublad ontwerpen en de telefoon alleen laten werken (moderators zijn ook onderweg aan het werk).

## De startpagina van het beheer toont tegels in de hoofdkolom en een kaart Te doen in de zijbalk

- **Datum:** 2 november 2026
- **Besluit:** de startpagina van het beheer (`/beheer`) heeft in de hoofdkolom een tegel (zie _De tegel is een kaart die één link is, in een lijst van tegels_) voor elk scherm van de rol, en in de zijbalk de kaart "Te doen", die alleen verschijnt als er iets wacht (#616).
  - **De tegels:** een moderator ziet Berichten, een beheerder ook Artikelen, Wedstrijden en Bezoek.
    Elke tegel heeft een beschrijving van een regel in gewone woorden.
  - **De kaart Te doen** heeft een regel per wat wacht, elk een link met het aantal erin: afwijkingen van Wikipedia die op een besluit wachten, naar de lijst "Aangepast" van het seizoen dat ze heeft (zoals bij de lijst van de wedstrijden), en wedstrijden van het lopende seizoen zonder uitslag (`countMatchesWithoutResult`, met dezelfde regel als de lijst: twee uur na de aftrap), naar de lijst die opent op die wedstrijden.
    Een volgend scherm voegt een regel toe door een item aan `todo` in `src/app/beheer/page.tsx` toe te voegen.
  - **Wacht er niets,** dan is er geen kaart en geen zijbalk.
    Een moderator heeft nu niets dat wacht, dus die ziet nooit een kaart.
  - **Op een telefoon** staat de kaart onder de tegels.
    `Page` zet de zijbalk in de volgorde van de bron na de hoofdkolom, en gebruikt bewust geen `order`, zodat de leesvolgorde en de volgorde van het toetsenbord gelijk blijven aan wat je ziet.
  - **Het kopje** zegt het adres en de rol: "Je bent ingelogd als jelle@voorbeeld.nl (beheerder)."
    De knop Uitloggen blijft onder de tegels.
- **Waarom:** wie inlogt, wil zien waar hij nodig is.
  Een lijst met koppelingen zegt dat niet, en een tegel laat zien wat er te vinden is.
  Wat wacht, hoort bij elkaar op één plek die je meteen ziet, en niet als een zin achter een koppeling.
  Een zijbalk die alleen er is als er iets wacht, laat de pagina leeg als er niets te doen is.
- **Nadeel:** op een telefoon moet je langs de tegels scrollen voor wat wacht; met vier tegels is dat kort.
  Een tegel Wedstrijden die niet meer naar `?tonen=aangepast` wijst, is een klik meer voor wie alleen de afwijkingen wil zien, maar de kaart heeft die link.
- **Alternatieven:** een doorverwijzing naar het vaakst gebruikte scherm (werkt niet voor twee rollen met andere schermen); alleen de lijst houden (blijft onduidelijk wat wacht); de kaart boven de tegels op een telefoon met `order` (breekt de leesvolgorde en vraagt een aanpassing aan `Page`); het aantal als label op de tegel (een tegel is één link, en een label zegt niet waar het naartoe gaat); een lege kaart "Niets te doen" (een kaart die niets zegt, naast de lege hoofdkolom).
- **Later:** zie _Uitloggen is de laatste knop van de balk van het beheer_ (2 november 2026): de knop Uitloggen staat niet meer onder de tegels maar in de balk van het beheer.
- **Later:** zie _De pagina's van het beheer gebruiken het raster, met de knoppen om op te slaan in de werkbalk_ (12 november 2026): de kaart Te doen is geen zijbalk (`aside`) meer maar een sectie in `main`, en staat op een telefoon vóór de tegels.

## Uitloggen is de laatste knop van de balk van het beheer

- **Datum:** 2 november 2026
- **Besluit:** Uitloggen is een knop in een formulier, het laatste item van de balk van het beheer (#650).
  - **De plek:** `SectionBar` heeft de prop `end` voor één knop die geen scherm is (`action` en `label`), als laatste item van de rij, in dezelfde `nav`.
    Op een bureaublad staat de knop aan het rechteruiteinde van de balk; op een telefoon schuift hij mee met de schermen en bereik je hem door te scrollen of met het toetsenbord.
  - **De knop:** een pil als de koppelingen, in een formulier met de serveractie `logOut`, dus een POST die ook zonder JavaScript werkt.
    Een koppeling die uitlogt kan een andere site laten uitvoeren.
  - **Het adres en de rol** blijven onder de kop Beheer op `/beheer`, en komen niet in de balk.
- **Waarom:** wie uitlogt hoeft dat niet elk moment te kunnen, en de balk blijft één regel hoog zonder extra plek of aparte regel.
  In de balk passen het adres en de rol niet op een telefoon, en wie wil weten met welk account hij is ingelogd, vindt het op de startpagina.
- **Alternatieven:** Uitloggen vast in beeld aan het rechteruiteinde, buiten de scrollende rij (neemt op een telefoon ruimte van de schermen); een tweede regel onder de koppelingen (de balk wordt twee regels hoog op elke pagina); een koppeling naar een uitlogpagina (een extra stap en een pagina erbij); het adres als `title` of verborgen tekst bij de knop (een tooltip bestaat niet op een telefoon).
- **Later:** zie _Eén balk voor de subpagina's van het hoofdmenu en de schermen van een onderdeel_ in `designsysteem.md` (2 november 2026): de prop `end` zit op `NavigationBar`, dat een `label` moet hebben, en `SectionBar` bestaat niet meer.

## De regel van een wedstrijd zegt niet "Thuis" of "Uit"

- **Datum:** 3 november 2026
- **Besluit:** `Match` noemt "Thuis" en "Uit" niet meer, ook niet voor een schermlezer (#665).
  De volgorde van de clubs (de thuisclub eerst) en het stadion zeggen het al, en een schermlezer hoort dezelfde volgorde: "sc Heerenveen 2 tegen 0 Testdorp FC".
  Een test laat dat zien.
- **Waarom:** een bezoeker die ziet, krijgt hetzelfde, en `ShortMatch` doet het al zo (beslissing van 2 november 2026).
- **Alternatieven:** een verborgen woord "Thuiswedstrijd" of "Uitwedstrijd" voor een schermlezer (een extra woord in elke regel).

## De volgorde van de regels van een wedstrijd hangt af van de competitie

- **Datum:** 3 november 2026
- **Besluit:** `Match` heeft twee vormen, die `competition` kiest (#665).
  - **Met `competition`** (Programma en de kaart Wedstrijden op de homepage): de eerste regel is `zo 8 nov 12:15 · Abe Lenstra Stadion`, daaronder staan de clubs en eventueel de doelpunten, en de laatste regel is `Eredivisie · Speelronde 12`.
  - **Zonder `competition`** (onder een kop die de competitie noemt): de eerste regel is `Speelronde 1 · zo 11 aug 2024 · Johan Cruijff ArenA`, gevolgd door de clubs en de doelpunten.
  - **In beide vormen:** "Gegevens nog niet beschikbaar" en een `note` blijven de laatste regels.
    Een uitslag toont de dag en geen tijd, en het jaar alleen als het niet dit jaar is.
    Een uitgestelde wedstrijd zegt "Uitgesteld" waar de dag zou staan, dus `Uitgesteld · <stadion>` als eerste regel (zonder `competition` komt de ronde ervoor).
    Een wedstrijd zonder stadion toont alleen de dag of de tijd.
  - De kaart Wedstrijden op de homepage gebruikt de vorm met de competitie, want ze mengt een uitslag en een programma zonder kop die de competitie noemt.
- **Waarom:** in Programma bepaalt de datum de volgorde, dus die staat bovenaan; onder de kop van een competitie leest de ronde als het begin van de regel.
  De volgorde in de broncode is de volgorde op het scherm en voor een schermlezer.
- **Alternatieven:** overal dezelfde volgorde (de competitie staat dan tientallen keren onder een kop die haar al noemt, zoals bij #658 is besloten).
- **Later:** zie _Een wedstrijd heeft twee metaregels met een vaste rol en een vaste volgorde_ in `designsysteem.md` (14 november 2026): `competition` kiest geen vorm meer, de dag en de ronde staan altijd boven de clubs, en het stadion staat onder de clubs.

## De site toont de play-offs voor de Europa League zoals die voor de Conference League

- **Datum:** 3 november 2026
- **Besluit:** `Play-offs Europa League` staat overal waar `Play-offs Conference League` staat (#672).
  - **De kaart:** een afgelopen seizoen van vóór 2020/21 met zulke wedstrijden krijgt een kaart met de kop `Play-offs Europa League` en het anker `uitslagen-play-offs-europa-league`.
    De kaart staat na die van de beker, zoals die van de Conference League, en de balk "Op deze pagina:" heeft er een link naar.
  - **De cijfers:** de wedstrijden tellen alleen onder "Alle wedstrijden", niet bij "Eredivisie".
    De schakelaar staat er ook als de enige extra wedstrijd een play-offwedstrijd is, en de bijschriften zeggen "de play-offs" voor allebei.
  - **De bronvermelding:** de pagina met de soort `playoffs` heet `Play-offs Europa League <seizoen>` voor een seizoen van vóór 2020/21 en `Play-offs Conference League <seizoen>` daarna.
  - **Het beheer:** de competitie staat in het formulier van een wedstrijd, en verlenging is er toegestaan, zoals bij de beker.
- **Waarom:** een bezoeker ziet de naam die bij het seizoen hoort, en een seizoen heeft de ene of de andere, dus er komt geen tweede kaart met dezelfde betekenis.
  Een eigen anker houdt de ankers op een pagina uniek, ook als de beheerder per ongeluk beide invoert.
- **Alternatieven:** hetzelfde anker `uitslagen-play-offs` voor allebei (twee kaarten op één pagina zouden dan hetzelfde id hebben).
  Eén kaart "Play-offs" voor beide (de kop zou de naam van de competitie niet meer zijn, zoals #658 het besloot).

## Een geannuleerde wedstrijd staat in Uitslagen en niet in Programma

- **Datum:** 3 november 2026
- **Besluit:** een wedstrijd met de status `cancelled` zegt "Geannuleerd" waar de tijd of de uitslag zou staan, in dezelfde plaats en vorm als "Uitgesteld" in `Match`.
  Hij staat niet in Programma, is nooit "de volgende wedstrijd" of "de vorige wedstrijd" op de homepage, en staat wel in de lijst met uitslagen van zijn seizoen, in zijn speelronde.
  - **Hoe:** `hasBegun` in `src/matches.ts` telt een geannuleerde wedstrijd als begonnen, zodat `programmeOf` hem niet meer geeft en `overviewOf` hem bij de uitslagen zet.
    `previous` slaat hem over.
    `lacksResult` zegt niets bij hem, dus de regel "Gegevens nog niet beschikbaar" komt er niet.
  - **De pagina van een tegenstander:** hij staat niet bij de wedstrijden die nog komen (dat is Programma, zie `upcomingOf`) en telt niet mee in de onderlinge cijfers en de laatste vijf, want die tellen alleen `played`.
    De pagina toont geen lijst van eerdere wedstrijden zonder uitslag, dus daar staat hij ook niet.
  - **De cijfers:** de statistieken, de vorm, de topscorers en de stand tellen alleen `played`, dus een geannuleerde wedstrijd telt nergens.
    De stand komt uit de tabel van de pagina en verandert niet.
  - **Beheer:** de keuzes voor de status hebben "Geannuleerd" (`statusChoices`), de lijst zegt "Geannuleerd", en een invoer met die status wordt bewaard zonder uitslag en zonder toeschouwers.
    Er komt geen reden bij; beheer kan zelf een `note` toevoegen.
  - **Toegankelijkheid:** "Geannuleerd" staat als tekst en heeft hetzelfde gewicht en dezelfde kleur als "Uitgesteld" (`.hf-match-cancelled` naast `.hf-match-postponed`).
    Een schermlezer hoort "Speelronde 27, Geannuleerd, sc Heerenveen tegen Willem II".
- **Waarom:** een wedstrijd die nooit meer wordt gespeeld, is geen wedstrijd die nog komt en geen uitslag, maar hij hoort in de lijst van zijn seizoen, zodat speelronde 27 tot en met 34 van 2019/20 geen gat is zonder uitleg.
- **Alternatieven:** de wedstrijd in Programma laten staan met "Geannuleerd" (hij staat daar dan eeuwig, tussen wedstrijden die nog komen); hem uit alle lijsten halen (een gat zonder uitleg); een eigen kaart "Geannuleerd" naast de uitslagen (meer plekken om te onderhouden voor acht wedstrijden).

## De pagina van een tegenstander toont de uitslagen als donutgrafiek per score

- **Datum:** 4 november 2026
- **Besluit:** de zijkolom van de pagina van een tegenstander krijgt, direct onder "Onze uitslagen tegen …", de kaart "Hoe vaak welke uitslag": dezelfde kaart als op de pagina Wedstrijden, met een plakje voor elke uitslag, voor alle gespeelde wedstrijden tegen die club (#690).
  De kaart is er vanaf één gespeelde wedstrijd, met "Gebaseerd op …", en niet voor een club waartegen we niet speelden.
  - **Dezelfde code:** `ScoreCountsView` in `src/MatchViews.tsx` is de kaart, met de zin, de grafiek en de tabellen; `ScoreCountsCard` (Wedstrijden) en `ClubScoreCountsCard` (de club) geven hem alleen de aantallen en de regel eronder.
    `countScores` in `src/matches.ts` telt en sorteert de uitslagen voor allebei.
    Er komt geen nieuw onderdeel in het designsysteem.
  - **De regel eronder** is die van de andere kaarten van de pagina, `BasedOnSince`, ook bij één gespeelde wedstrijd.
    Het id van de kop, `hoe-vaak-welke-uitslag`, botst niet met dat van een andere kaart van de pagina.
- **Waarom:** de projecteigenaar wil dezelfde grafiek als op Seizoen.
  De twee kaarten over onze uitslagen horen bij elkaar, en het warme vlak laat de kaarten in de zijkolom afwisselen met het zachte vlak.
  Een kaart blijft zichtbaar bij weinig wedstrijden en zegt waarop hij rust (zie _Statistieken komen als kaarten op Wedstrijden, voor de Eredivisie, met "Gebaseerd op"_).
- **Alternatieven:** alleen drie plakjes voor winst, gelijk en verlies (herhaalt de tabel van "Onze uitslagen" en lijkt niet op Seizoen); de kaart in de hoofdkolom boven de lijst (duwt de wedstrijden naar beneden); de kaart pas tonen vanaf drie wedstrijden (een nieuwe regel die nergens anders op de site geldt).
- **Later:** zie _De kaart "Hoe vaak welke uitslag" toont de aantallen in de tabelkoppen, de competities in een tabel en de doelpunten in een diagram_ (4 november 2026): de regel onder de kaart is niet meer `BasedOnSince` maar de korte vorm van het aantal wedstrijden, en de zin boven de grafiek is weg.

## De kaart met de uitslagen op de pagina van een tegenstander volgt de schakelaar

- **Datum:** 4 november 2026
- **Besluit:** de donut telt dezelfde wedstrijden als de lijst en "Onze uitslagen tegen …", dus volgens de keuze van de schakelaar op de pagina van de tegenstander, standaard met de beker (#690).
  Een bekerwedstrijd die door strafschoppen werd beslist, telt als gelijkspel, zoals op Wedstrijden.
  Een test controleert dat de aantallen kloppen met de rij Totaal, voor beide keuzes.
  **Later:** zie _Een wedstrijd die we op strafschoppen winnen, telt overal als winst_ (7 november 2026): zo'n wedstrijd telt als winst of verlies, op Wedstrijden en op de pagina van de tegenstander.
- **Waarom:** twee kaarten naast elkaar met verschillende aantallen zouden verwarren.
  De kaart krijgt de wedstrijden van `meetingsOf`, dezelfde als de samenvatting, dus ze kunnen niet uit elkaar lopen.
- **Alternatieven:** altijd alleen de Eredivisie (de donut zou de rest van de pagina tegenspreken zodra de beker meetelt).
- **Later:** zie _Een staafje is een wedstrijd van de Eredivisie, twee per seizoen, op een as van seizoenen_ (4 november 2026).
  De kaart Resultaten sinds volgt de schakelaar niet en telt de Eredivisie, ook bij Alle wedstrijden; de zin onder de grafiek zegt dat.

## `Match` is voor een volledige lijst, `ShortMatch` voor een selectie

- **Datum:** 4 november 2026
- **Besluit:** de site kiest `Match` voor een volledige lijst (een seizoen, een competitie, alle wedstrijden tegen één club) en `ShortMatch` voor een selectie: een lijst of kaart die op een eigenschap uit de wedstrijden kiest, of een stuk van een lijst (#693).
  `ShortMatch` staat nooit voor een volledige lijst, en een lijst mengt de twee niet.
  - **`Match`** is de standaard voor Programma, Uitslagen, de wedstrijden tegen een tegenstander en de wedstrijden op de homepage.
  - **`ShortMatch`** is voor de wedstrijden waarin we de nul hielden, de laatste vijf wedstrijden bij Reeksen, de benoemde wedstrijden bij Uitersten en Onze uitslagen, en de grootste overwinning en nederlaag op de pagina van een club.
  - **De pagina van een club** toont daarom ook de gespeelde wedstrijden als `Match`, in dezelfde lijst als de komende, nieuwste eerst.
    De regel "seizoen · competitie" boven een gespeelde wedstrijd is weg: de competitie en de ronde staan in de regel, en de dag heeft het jaar (`withYear` van `matchMoment`), zodat een wedstrijd uit een eerder seizoen te herkennen is.
    Een gespeelde wedstrijd toont wat hij bij Uitslagen toont: de doelpuntenmakers waar we ze kennen, verlenging en strafschoppen, en onder de lijst staat de legenda van de afkortingen.
  - **Dezelfde code:** de kaart gebruikt `MatchLine` en `MatchLegend` van `src/MatchViews.tsx`, zoals Uitslagen, en geen tweede kopie.
    `listClubMatches` geeft daarvoor ook de aantekening, de stand na 90 minuten en de doelpuntenmakers, met dezelfde hulpfunctie als `listSeasonMatches`.
    Het jaar staat bij de dag van elke gespeelde wedstrijd op deze pagina, ook in het lopende jaar, want de pagina loopt over seizoenen; een komende wedstrijd houdt de dag zoals Programma.
- **Waarom:** een lijst met twee soorten regels leest onrustig, en wie alle wedstrijden tegen één club bekijkt, wil dezelfde gegevens (competitie, ronde, doelpuntenmakers) bij elke wedstrijd.
  De korte regel past bij een selectie, waar de uitslag genoeg is en de kaart klein moet blijven.
  Een keuze op doel, niet op welke gegevens nodig zijn, want dat bepaalt niemand per lijst.
- **Alternatieven:** `ShortMatch` voor alles op de pagina van een club (het onderdeel kent geen wedstrijd die nog komt, en competitie, stadion en tijd zouden verdwijnen); de gemengde lijst laten zoals ze is (de projecteigenaar wil dat niet); alle `ShortMatch`-plekken ook `Match` maken (de kaarten van Statistieken worden lang voor een uitslag die ze al geven).
- **Nadeel:** de pagina van een club met veel wedstrijden wordt langer, omdat een `Match` meer ruimte neemt dan een `ShortMatch`.
  Een grens aan de lengte of "Laad meer" is een eigen issue als dat nodig blijkt.
- **Later:** zie _Overal een `Match`, en `ShortMatch` vervalt_ (14 november 2026): de selectie gebruikt sindsdien ook `Match`, en `ShortMatch` bestaat niet meer.
- **Later:** zie _De wedstrijden van een club staan bladerend, tien per pagina_ (6 november 2026): de lijst is nog steeds volledig, maar verdeeld over pagina's, en de pagina heeft een balk "Op deze pagina:".

## De kaart "Hoe vaak welke uitslag" toont de aantallen in de tabelkoppen, de competities in een tabel en de doelpunten in een diagram

- **Datum:** 4 november 2026
- **Besluit:** de kaart "Hoe vaak welke uitslag" laat de zin met de optelling weg, zet de aantallen in de kop van elke tabel ("Winst 12×") en heeft op de pagina van een club onderaan een tabel met de competities van de getelde wedstrijden.
  De regel onder de kaart is de korte vorm van het aantal wedstrijden ("Alle 40 gespeelde wedstrijden", "1 gespeelde wedstrijd"), zonder "Gebaseerd op", zonder "sinds" en zonder "in de Eredivisie" (#697).
  - **De kop:** de kop is "Winst 12×" voor het oog en "Winst, 12 keer" voor een schermlezer, uit één plek in de code (`outcomeColumn` in `src/MatchViews.tsx`).
    `DataTable` kreeg daarvoor de eigenschap `shown` voor een kolom: de kop toont `shown` en een schermlezer hoort `name`.
    De `abbreviation` van een kolom zou het ook doen, maar zet de tekst in een `abbr`, en "Winst 12×" is geen afkorting.
  - **De tabel met competities** heeft de kolommen Competitie en Wedstrijden, de meeste wedstrijden bovenaan en bij gelijk aantal de volgorde van `competitions` in `@fansite/db/schema`.
    Hij telt dezelfde wedstrijden als de rest van de kaart, dus de schakelaar beslist, en hij staat ook met één competitie.
    Er is geen rij Totaal: het totaal staat in de regel eronder.
    De volgorde van de kaart is kop, diagrammen, tabellen van de uitslagen, competities, regel.
  - **Dezelfde code:** de kaart op Wedstrijden heeft de korte regel en de kopaantallen ook, want `ScoreCountsView` is gedeeld.
    De tabel met competities en het tweede diagram staan alleen op de pagina van een club.
- **Waarom:** de zin, de kopaantallen en de regel onderaan zeiden hetzelfde.
  Met de aantallen in de kop leest de tabel zelf, ook voor een schermlezer ("Winst, 12 keer"), en hoeft de lezer de zin niet apart te lezen.
  Welke competities meetellen was nergens te zien; de tabel zegt het bij de schakelaar.
  "Sinds …" staat op de kaart erboven, en het aantal blijft in de regel, dus de kaart zegt nog steeds waarop hij rust.
- **Ook:** de pagina van een club krijgt naast het diagram van de uitslagen een tweede, kleiner donutdiagram met de gemaakte en de tegendoelpunten (twee plakken, groen en rood), van dezelfde wedstrijden, met het bijschrift "Doelsaldo" erboven en in het gat de doelpunten als "45–31".
  Het groen staat links en het rood rechts, zoals de uitslag leest; de ring loopt met de klok mee vanaf boven, dus de tegendoelpunten komen eerst in de lijst met plakken.
  Een schermlezer hoort de getallen in een zin die alleen hij hoort ("Doelpunten: 45 gemaakt, 31 tegen."), direct na de diagrammen.
  Het eerste voorstel had de tekst "Gemaakt" en "Tegen" om de ring; de projecteigenaar wilde liever het bijschrift en de twee getallen in het gat (4 november 2026).
  Op Wedstrijden komt het niet.
  - **De maat:** `DonutChart` kreeg `size="small"`, een smallere ring met een kleinere tekst in het gat, in een kolom van 7rem naast het grotere diagram in een `DonutChart.Group`, en `centre` voor de tekst in het gat in plaats van het totaal.
    Op een telefoon van 390 pixels staan de twee naast elkaar, het eerste groter.
- **Waarom het tweede diagram:** het eerste diagram zegt hoe vaak we wonnen en verloren, maar niet hoeveel doelpunten erbij vielen; dat is wat een supporter van een club wil weten.
  Twee plakken zijn een eenvoudig plaatje met de tekst eraan, zoals bij Doelpunten per kwartier, en herhalen de uitslagen niet.
  Alleen de pagina van een club, omdat de projecteigenaar het daar wil zien; Wedstrijden heeft al de kaart Doelpunten per kwartier met diagrammen van de doelpunten.
- **Nadeel:** de kaart op de pagina van een club heeft een andere regel dan de andere kaarten van die pagina, tot #494 ze gelijktrekt.
  Het tweede diagram heeft de getallen als verborgen tekst en niet in een tabel, dus een lezer met alleen een gezichtsprobleem moet de tekst in het gat lezen; de getallen staan dus op twee plekken.
  Het gat zegt niet welk getal gemaakt en welk tegen is: dat volgt uit de volgorde en de kleuren, en het bijschrift "Doelsaldo" noemt het verschil tussen de twee.
- **Alternatieven:** de zin alleen op de pagina van een club weglaten (de twee kaarten verschillen dan, en de gedeelde code krijgt een schakelaar); de regel helemaal weglaten (dan staat het aantal wedstrijden nergens, tenzij een Totaal-rij het zegt); de koppen laten zoals ze zijn en het aantal in de rijen zetten (het aantal per uitslag is dan alleen uit te rekenen); winst, gelijk en verlies per competitie in de tabel (breder op een smalle zijkolom, en de koppen hebben ze al).
- **Later:** zie _Statistieken komen als kaarten op Wedstrijden, voor de Eredivisie, met "Gebaseerd op"_ (#397) in `redactie.md`: deze kaart zegt het aantal zonder "Gebaseerd op" en zonder "sinds"; de regel voor de andere kaarten blijft tot #494.
  Zie ook _Twee donutdiagrammen in een groep staan midden in hun eigen kolom_ (#700) in `designsysteem.md`: het kleine diagram staat niet in een vaste kolom van 7rem, maar in een kolom die naar verhouding bij zijn breedte past, en staat daarin midden.
- **Later:** sinds 30 november 2026 staat op een smal scherm, zoals 320 pixels, het kleine diagram onder het eerste (#1769).
  Het eerste diagram heeft nu waarden rond de ring en heeft die breedte nodig.
  Met meer dan 18 uitslagen heeft het geen waarden, en blijven de twee naast elkaar.
  Zie _Een donut toont rond de ring alleen de waarden_ in `designsysteem.md`.

## Tegenstanders heeft een zijkolom met de kaart Gemiddeld resultaat, en "Alle tegenstanders" is wit

- **Datum:** 4 november 2026
- **Besluit:** de pagina `/statistieken/tegenstanders` heeft een zijkolom (`Page.Sidebar`) met de zachte kaart "Gemiddeld resultaat" met de top 10 (#699), en de kaart "Alle tegenstanders" in de hoofdkolom wordt wit (`default`).
  - **De zijkolom** heet "De punten per wedstrijd en de bron".
    De bronvermelding (`OpponentsCredit`) staat daarin onder de kaart, zoals op Spelers en op de pagina van een club, en niet meer onder de lijst.
    Op een telefoon volgt de zijkolom de hoofdkolom, dus de top 10 staat onder de lijst met alle tegenstanders.
  - **De tabel** is een `DataTable` met de kolommen plaats (#), club (een link), de punten per wedstrijd (P, in het halfvette gewicht) en gespeeld (G).
    De plaats komt uit de nieuwe eigenschap `position` van een rij (zie _`DataTable` kan de plaats van een rij in een ranglijst tonen_ in `designsysteem.md`).
    De tabel is niet te sorteren: de volgorde is het punt van de kaart.
    Het bijschrift is onzichtbaar en noemt de volgorde, en een regel eronder legt P en G uit: "P punten per wedstrijd, G gespeeld".
    De # van de plaats staat nooit in de legenda: de eigenaar wil dat niet (4 november 2026), en de plaats is geen afkorting die uitleg nodig heeft.
    De kaart is een onderdeel van de site (`TopPointsCard`), geen onderdeel van het designsysteem.
  - **De berekening** staat in `topPointsOf` in `src/opponents.ts`, zonder database, en de regels staan in _De kaart Gemiddeld resultaat toont de top 10 van clubs met minstens 5 wedstrijden en volgt de schakelaar_ in `redactie.md`.
- **Waarom:** de lijst met alle tegenstanders is de hoofdinhoud van de pagina en dus wit (regel 1 van _De vier vlakken van een kaart hebben een betekenis_); een ranglijst die erbij hoort is zacht (regel 4).
  Een zijkolom is de plek voor wat de hoofdinhoud aanvult, zoals op Spelers.
  De bronvermelding hoort bij beide kaarten, dus ze staat bij de zijkolom en niet tussen de lijst en de top 10 op een telefoon.
- **Nadeel:** de top 10 is op een telefoon pas na een lange lijst te zien.
- **Alternatieven:** de kaart in de hoofdkolom (de lijst met alle tegenstanders komt dan later in beeld); "Alle tegenstanders" zacht laten (twee kaarten zouden dan dezelfde betekenis krijgen); `DataTable` met de plaats als markering voor de rijkop (de plaats is dan geen kolom met een kop en staat niet recht onder elkaar); een gewone `table` in de site (de lint verbiedt HTML-elementen in de site); de bronvermelding in de hoofdkolom laten.
- **Later:** zie _Tegenstanders is een lijst van alle clubs en een pagina per club, onder Statistieken_ (31 oktober 2026): de pagina heeft sindsdien een zijkolom, en de lijst staat op het witte vlak.
- **Later:** zie _De vier vlakken van een kaart hebben een betekenis, en elke kaart volgt de eerste regel die past_ (1 november 2026) in `designsysteem.md`: "Alle tegenstanders" volgt regel 1, de top 10 regel 4.
- **Later:** zie _In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam_ in `designsysteem.md`.
  De punten per wedstrijd zijn de `key`-kolom en staan in het zwaarste gewicht, niet in het halfvette.
- **Later:** zie _De kaarten Het makkelijkst en Het moeilijkst hebben een keuze Alle, Thuis en Uit en een top 5_ (19 november 2026) in `redactie.md`: de kaart "Gemiddeld resultaat" heet sindsdien "Het makkelijkst" en heeft een keuze Alle, Thuis en Uit.
- **Later:** zie _De lijst met tegenstanders krijgt de brede kolom_ (1 december 2026): de lijst is op een breed scherm breder dan de zijkolom.

## Een stadion toont seizoenen, en een dag alleen als het beheer die kent

- **Datum:** 4 november 2026
- **Besluit:** de periodes op de kaart Stadion zijn seizoenen (#695): "t/m 2018/19" voor de eerste naam, "2019/20" of "2019/20 t/m 2021/22" voor een naam in het midden, en "vanaf 2020/21" voor de laatste.
  Bij één naam staat geen periode.
  Een naam die na een andere terugkomt (A, B, A) blijft drie regels.
  Een exacte dag midden in een seizoen komt alleen uit het beheer (#694), want onze wedstrijden zeggen niets over de dag dat de naam veranderde.
  - **De vorm:** `stadiumsOf` geeft per naam `firstSeason` en `lastSeason` (het seizoen van de wedstrijd), niet meer de dagen, en `stadiumPeriods` in `src/match-format.ts` maakt daar de tekst van.
    De kaart krijgt de tekst per regel, dus een exacte dag kan er later in zonder dat de kaart opnieuw wordt gebouwd.
  - **De breedte:** de kolom met de periode van `ShortStaff` is breder (9,5 in plaats van 8,5 rem), zodat "2019/20 t/m 2021/22" erin past en de namen van alle regels op dezelfde plaats beginnen.
    Hoofdtrainers krijgt dezelfde bredere kolom.
- **Waarom:** een stadion krijgt meestal een nieuwe naam met een nieuw seizoen, en we bezoeken een club maar één keer per seizoen.
  Een dag van een wedstrijd leest als de dag van de wijziging en is dat niet.
- **Alternatieven:** de dagen laten staan met het seizoen erachter (meer ruis, en de zin over de dagen blijft nodig).
- **Later:** zie _De pagina van een club toont de namen van zijn stadion en heeft een zijkolom_ (1 november 2026): de perioden zijn seizoenen, en de dagen en de regel onder de lijst zijn weg.
- **Later:** zie _Een naam begint met een seizoen of met een dag, en de volgende bepaalt waar hij eindigt_ (4 november 2026): de exacte dag komt uit het beheer (#694), met `ownStadiumPeriods` in `src/match-format.ts`, en de kaart krijgt de tekst per regel, zoals hier bedoeld.

## De zin over Wikipedia onder de kaart Stadion gaat weg

- **Datum:** 4 november 2026
- **Besluit:** de kaart heeft geen zin meer over waar de namen vandaan komen (#695).
  De bronvermelding onderaan de pagina geldt voor de kaart (besluit van 1 november 2026).
- **Waarom:** de projecteigenaar vindt de zin overbodig naast de bronvermelding.
  Regel 4 van het hoofdstuk Redactie vraagt de bron te noemen, en dat doet de bronvermelding.
  De zin over de dagen is niet meer nodig, want er staan geen dagen meer.
- **Alternatieven:** de zin laten staan (dubbel met de bronvermelding, en niet meer waar zodra het beheer namen toevoegt, #694).
- **Later:** zie _Een toelichting is korte tekst bij een naam_ (4 november 2026): bij een eigen lijst komen de namen van de redactie en niet van Wikipedia.
  De bronvermelding onderaan blijft staan voor de wedstrijden, en een toelichting die niet van Wikipedia komt, noemt haar bron zelf in de zin.

## Het beheer bewaart een eigen lijst per club, die de lijst van Wikipedia vervangt

- **Datum:** 4 november 2026
- **Besluit:** het beheer bewaart per club een eigen lijst van namen van het stadion, met een start en een toelichting (#694).
  Heeft een club een lijst, dan toont de kaart op zijn pagina alleen die; heeft hij er geen, dan blijft de kaart wat de wedstrijden zeggen (zie _De pagina van een club toont de namen van zijn stadion en heeft een zijkolom_).
  - **De kaart:** `stadiumViewsOf` in `src/opponents.ts` kiest tussen de lijst van de redactie en die van de wedstrijden.
    Een club met een eigen lijst heeft de kaart ook als de wedstrijden geen stadion noemen en ook met de keuze Eredivisie als we hem alleen in de beker troffen; de zijkolom is er dan ook zonder gespeelde wedstrijden.
  - **Het scherm:** `/beheer/stadions` toont de clubs waarvan we wedstrijden hebben, met het label "Eigen lijst", het filter Alles of Eigen lijst en zoeken op de naam.
    `/beheer/stadions/<club>` is de brede pagina met een zijbalk, zoals een wedstrijd: het formulier met de regels in de hoofdkolom, en in de zijbalk "Opslaan", wat de wedstrijden zeggen met de knop "Overnemen", en het uitklapblok "Terug naar Wikipedia".
    **Later:** sinds 12 november 2026 heeft het formulier van een wedstrijd geen zijbalk meer (#1162); het stadion houdt de zijne.
    **Later:** zie _De pagina's van het beheer gebruiken het raster, met de knoppen om op te slaan in de werkbalk_: ook het stadion heeft geen zijbalk meer, en "Opslaan" staat in de werkbalk en aan het einde van het formulier.
    "Overnemen" vult het formulier en slaat niets op; "Terug naar Wikipedia" haalt de hele lijst weg, ook de toelichtingen, na een bevestiging.
    Voor dezelfde rollen als de wedstrijden: alleen een beheerder.
    **Later:** zie _De redactie beheert stadions apart van de clubs, en vult het adres in met één klik_ (16 november 2026): de lijst van de clubs staat nu op `/beheer/stadions/clubs`, en `/beheer/stadions` is de lijst van de stadions.
  - **Geen reden:** een opslag of een "Terug naar Wikipedia" vraagt geen reden, anders dan een wedstrijd.
    Het logboek heeft het nummer van de club en de aantallen (`stadium.save` en `stadium.reset`), en de lijst is te lezen op de pagina zelf.
  - **De tabel:** zie _De eigen lijst van stadions van een club staat in `club_stadiums`_ in `hosting-en-data.md`.
- **Waarom:** één regel is genoeg om uit te leggen en te testen, en de redactie ziet precies wat bezoekers zien.
  Een aanvulling op de namen uit de wedstrijden zou aan de spelling van Wikipedia hangen, die bij A-B-A of een andere schrijfwijze breekbaar is.
  Het formulier vraagt geen reden omdat de lijst de eigen tekst van de redactie is en niet een verbetering van gegevens die Wikipedia anders heeft.
- **Nadeel:** een nieuwe naam op Wikipedia verschijnt bij een club met een eigen lijst niet vanzelf.
  De lijst van de wedstrijden staat naast het formulier, dus de redactie ziet het verschil.
- **Alternatieven:** een toelichting of een dag aan een naam uit de wedstrijden hangen (blijft kloppen bij een nieuwe naam op Wikipedia, maar koppelt aan een spelling die we niet beheren); een reden bij elke opslag, zoals bij een wedstrijd (een lijst heeft geen eerdere waarde om te verantwoorden, en de aantallen in het logboek volstaan).
- **Later:** zie _De site toont de naam van het stadion zoals hij op de dag van de wedstrijd was_ (16 november 2026): de eigen lijst is vervangen door de thuisvelden en namen van de stadions, en `club_stadiums` is weg.

## Een naam begint met een seizoen of met een dag, en de volgende bepaalt waar hij eindigt

- **Datum:** 4 november 2026
- **Besluit:** de start van een naam is een seizoen (`2019/20`, telt als 1 juli van dat jaar) of een exacte dag, nooit allebei, en alleen de eerste naam van een lijst mag zonder start; de starts lopen strikt op.
  De naam ervoor eindigt "t/m" het seizoen ervoor of "tot" die dag, en een naam heeft geen eigen einde.
  - **De tekst:** `ownStadiumPeriods` in `src/match-format.ts` maakt de tekst per regel.
    De eerste naam heeft alleen zijn einde ("t/m 2018/19", "tot 14 feb 2021") en de laatste "vanaf" met zijn start ("vanaf 2020/21", "vanaf 14 feb 2021").
    Een naam in het midden heeft zijn begin en zijn einde: "2019/20" als hij één seizoen duurde, "2019/20 t/m 2021/22", "2019/20 tot 14 feb 2021", "10 aug 2019 t/m 2019/20" of "10 aug 2019 tot 14 feb 2021".
    Bij één naam staat geen periode.
  - **De controle:** `validateStadiumRows` in `src/beheer/stadium-form.ts` controleert op de server de vorm van een seizoen (vier cijfers, een schuine streep en de laatste twee cijfers van het jaar erna), een dag die bestaat, en de volgorde.
    De tabel controleert wat zij kan (zie `hosting-en-data.md`).
- **Waarom:** een stadion krijgt meestal met een nieuw seizoen een andere naam, en alleen soms midden in een seizoen (zoals AZ in 2019, na de instorting van een deel van het dak).
  Een einde dat uit de volgende start volgt, kan niet tegenspreken en laat geen gat.
- **De maand is een afkorting:** een dag in de lijst heeft een korte maand ("14 feb 2021"), zoals het hoofdstuk Redactie voor een maand in een lijst vraagt en zoals de lijst van hoofdtrainers het schrijft (`formatStaffDate`).
  Het issue schreef "tot 14 februari 2021" als voorbeeld; de korte vorm houdt de periode ook op een telefoon kort.
- **Alternatieven:** een start én een einde per regel (kan gaten en overlap hebben en vraagt meer controles).
- **Later:** zie _Een stadion toont seizoenen, en een dag alleen als het beheer die kent_ (4 november 2026) voor de kaart zonder eigen lijst: daar blijven de perioden seizoenen.
- **Later:** zie _De site toont de naam van het stadion zoals hij op de dag van de wedstrijd was_ (16 november 2026): de periodes van de kaart volgen nu uit de starts van de thuisvelden en van de namen, met dezelfde tekst.

## Een toelichting is korte tekst bij een naam

- **Datum:** 4 november 2026
- **Besluit:** een regel van de eigen lijst kan een toelichting hebben van hoogstens 200 tekens, als gewone tekst onder de naam op de kaart (#694), zoals "AZ speelde tijdelijk in Den Haag".
  - **De weergave:** `ShortStaff` heeft een prop `note` (met een verhaal en een test), die de tekst op een regel van zichzelf onder de naam zet, in de stijl van een metatekst.
    Zonder die prop stond de toelichting als losse tekst onder de regel zonder ruimte erboven, op de rand van de volgende regel.
  - **De controle:** de toelichting en de naam zijn gewone tekst: een regeleinde wordt een spatie, een stuurteken of onzichtbaar opmaakteken wordt geweigerd, en opmaak of een link blijft de tekst die het is.
    De pagina geeft hem weer als tekst, nooit als markup.
  - **De hulptekst:** "Schrijf in eigen woorden. Komt het niet van Wikipedia, noem dan de bron in de zin." staat als tekst boven de tabel met de regels, niet bij elk veld, want `InputTable` heeft geen hulptekst per veld en dezelfde zin bij elke regel is veel herhaling.
- **Waarom:** de projecteigenaar wil dat een lezer begrijpt waarom AZ tijdelijk in Den Haag speelde, zonder dat het een fout lijkt.
  De toelichting is een feit in eigen woorden, geen tekst van een journalist, en past dus in het bronbeleid (hoofdstuk Redactie).
- **Alternatieven:** een vaste lijst toelichtingen in de code (nieuw bij elke club een wijziging van de code); opmaak of links in de toelichting (de bron staat dan in de tekst); een hulptekst bij elk veld (een nieuwe prop van `InputTable` voor een herhaalde zin).

## Spelers met evenveel doelpunten delen één rij in de korte tabel met doelpuntenmakers

- **Datum:** 4 november 2026
- **Besluit:** in de korte vormen van de tabel met doelpuntenmakers (de kaart op de pagina van een club en de top 5 op Statistieken) delen spelers met evenveel doelpunten één rij, bij elke gelijke stand, met de namen in één cel gescheiden door komma's (#710).
  De pagina Spelers houdt een rij per speler.
  - **Waar:** `scorersByPlace` in `src/matches.ts` groepeert de spelers van `topScorersOf` of `topFiveOf` per plaats, in de volgorde van de lijst.
    `TopScorers` in `src/MatchViews.tsx` geeft de tabel die plaatsen bij `topOnly` en een plaats met één speler per speler zonder `topOnly`, dus er is één tabel en één telling.
  - **De zin boven de tabel:** hij telt spelers en blijft zoals hij was ("De top 5 van 17 spelers die scoorden"): "top 5" gaat over plaatsen en er valt niemand weg.
- **Waarom:** de kaart op de pagina van een club werd lang: 241 rijen over 25 kaarten, en bij sommige clubs 21 tot 23 namen.
  Met één rij per plaats zijn het er 67, en een kaart heeft nooit meer dan vijf rijen.
  Elke gelijke stand samenvoegen is één regel zonder drempel, en laat de plaatsen in de kolom niet herhalen.
  Het besluit dat gelijke plekken er allemaal bij horen, blijft waar: er valt niemand weg.
  De pagina Spelers is de volledige lijst, waarin een bezoeker zijn speler zoekt, en daar zou één cel met twintig namen hem verstoppen.
- **Nadeel:** een rij met meer dan één naam is hoger dan een rij met één, en de doelpunten in de rij gelden per speler, wat de cel niet zegt.
  Een bezoeker kan "3" bij drie namen lezen als het totaal van de groep.
  Een schermlezer leest de namen als één rijkop.
- **Alternatieven:** alleen de laatste plaats samenvoegen (86 rijen, en een gelijke stand eerder in de tabel blijft vijf rijen met dezelfde plaats); groepen van drie of meer (77 rijen, met een drempel die niemand ziet); alleen de kaart op de pagina van een club (Statistieken houdt zijn lange gelijke stand op plaats 5); alle drie de tabellen, Spelers ook; "elk" in de cel of een regel onder de tabel die zegt dat de doelpunten per speler zijn (afgewezen: de plaats en de komma's zeggen genoeg); één naam per regel in de cel (even hoog als nu); namen die midden in een naam mogen breken.
- **Later:** bij _Statistieken toont de top 5 van de doelpuntenmakers, en de volledige lijst staat op Spelers_ (31 oktober 2026): de kaart op Statistieken heeft sinds dit besluit hoogstens vijf rijen, ook als meer dan vijf spelers erin staan.
- **Later:** zie _Een spelersnaam mag afbreken op een spatie, ook in een tabel_ in `designsysteem.md` (5 november 2026): een naam mag toch afbreken op een spatie.
- **Later:** zie _De doelpuntenmakers op Spelers tonen D/W waar de wedstrijden van elke speler bekend zijn_ (7 november 2026): een kaart met de kolom D/W heeft een rij per speler, dus daar vervalt het samenvoegen van spelers met evenveel doelpunten.
  De korte vormen zonder die kolom delen nog altijd één rij.

## De wedstrijdlijsten tonen de naam van het seizoen, de kop de naam van nu

- **Datum:** 4 november 2026
- **Besluit:** heeft een club een lijst van namen (#705), dan tonen de wedstrijdlijsten en teksten de naam die gold in het seizoen van de wedstrijd, en bij een start met een dag op de dag van de wedstrijd.
  De kop van de pagina van de club toont de naam van nu.
  Zonder lijst, of voor een wedstrijd van vóór de eerste start, blijft het de schrijfwijze van Wikipedia (`matches.opponent`).
  - **Waar de naam wordt bepaald:** in de queries `listSeasonMatches` en `listClubMatches` van `@fansite/db`, met `nameOnDay` en `withSeasonNames` in `club-name-periods.ts`.
    Elke pagina die een wedstrijd toont, krijgt zo de naam van het seizoen zonder een regel eigen code: de wedstrijdlijsten, `noteworthy`, de laatste vijf en de pagina van een club.
    `listSeasonMatches` leest het nummer van de club erbij en geeft het niet door.
  - **Wat de datum is:** een seizoen telt als 1 juli van zijn eerste jaar, een dag als die dag, en de wedstrijd telt met zijn datum (`matchDate`).
  - **Het beheer niet:** de schermen voor wedstrijden lezen `matches.opponent` zelf (`match-entries.ts`) en tonen dus altijd de schrijfwijze van Wikipedia, want daar vergelijkt de redactie met de bron.
- **Waarom:** een lezer ziet FC Zwolle in 2011/12, wat de club toen heette, en de kop zegt wie de club nu is.
  De regel "Eerder" legt het uit.
- **Nadeel:** dezelfde club heeft op één pagina twee namen: de kop en de rijen eronder.
- **Alternatieven:** overal de naam van nu (de uitslag van 2011/12 noemt dan een club die nog niet zo heette); de naam bepalen in elke pagina (een regel code per pagina die er een vergeet).

## "Eerder" toont alleen echte naamswijzigingen

- **Datum:** 4 november 2026
- **Besluit:** de regel "Eerder: …" onder de kop van een club komt uit de lijst van de redactie, met de periode van elke naam: "Eerder: FC Zwolle t/m 2011/12" (#705).
  De schrijfwijzen van Wikipedia staan er niet meer, ook die van IJsselmeervogels en NEC.
  - **Welke namen:** de namen van de lijst vóór de naam van nu.
    Is de laatste naam van de lijst de naam in de kop (zonder verschil in hoofdletters, accenten en leestekens), dan valt die weg; is het een andere naam, dan komt de kop van de import en zijn alle namen van de lijst eerder.
    Een club zonder lijst, of met één naam, heeft geen regel (`earlierNames` in `src/opponents.ts`).
  - **De toelichting:** onder de regel staat het uitklapblok "Over de namen", alleen als een naam een toelichting heeft, met elke naam, zijn periode en de toelichting als gewone tekst (`ClubNamesNotes`, met `ShortStaff` zoals de kaart Stadion).
    Er is geen nieuw component voor nodig.
- **Waarom:** "Eerder: V.V. IJsselmeervogels" is geen naamswijziging, en een regel "Eerder: N.E.C." zegt de lezer niets.
  Wat de redactie invult, is gecontroleerd.
- **Nadeel:** tot de redactie iets invult, hebben alle clubs geen regel.
- **Alternatieven:** de schrijfwijzen laten staan voor clubs zonder lijst (de regel zegt dan twee verschillende dingen); de toelichting altijd zichtbaar onder de regel (een lange tekst onder de kop, voor wie hem niet zoekt).

## De namen van een club hebben een eigen scherm, `/beheer/clubnamen`, naast Stadions

- **Datum:** 4 november 2026
- **Besluit:** de tabel, de weergave en het scherm zijn één issue, na #694 dat het patroon van het scherm legde (#705).
  `/beheer/clubnamen` volgt `/beheer/stadions`: dezelfde rollen (alleen een beheerder), dezelfde lijst met filter en zoeken zonder JavaScript, hetzelfde formulier met herhaalde velden, dezelfde regels voor een start, dezelfde functie voor de periodes (`ownListPeriods`, eerder `ownStadiumPeriods`) en dezelfde verversing.
  - **Anders dan Stadions:** er is geen "Overnemen", want de schrijfwijzen van Wikipedia zijn geen naamswijzigingen; ze staan in de zijbalk, alleen lezen.
    Het uitklapblok heet "Lijst weghalen" en laat de schrijfwijzen in `club_names` staan.
    Boven het formulier staat de naam die de site nu in de kop toont, en een melding in gewone tekst als de laatste naam van de lijst een andere is.
  - **Een naam van een andere club:** het formulier weigert hem met een fout bij het veld, en dan wordt niets opgeslagen.
    De controle staat in de transactie van `replaceClubNamePeriods`, op de naam in de kop en de andere namen van de andere clubs, zoals de import zoekt.
- **Waarom:** zonder het scherm blijft de tabel leeg, en #694 bewijst dat de combinatie in één pull request past.
  Eén patroon voor de twee schermen houdt het beheer te leren en te onderhouden.
- **Alternatieven:** twee issues, eerst de tabel met een lijst in de code en dan het scherm (de lijst in de code moet daarna weer weg); `Overnemen` ook hier (maakt van elke schrijfwijze een naamswijziging, wat de lijst juist niet wil zijn).
- **Later:** het scherm heet sinds 16 november 2026 Clubs en staat op `/beheer/clubs`, zie _De clubs staan onder `/beheer/clubs`, met de clubs zonder land eronder_. `/beheer/clubnamen` bestaat niet meer.

## Een staafje is een wedstrijd van de Eredivisie, twee per seizoen, op een as van seizoenen

- **Datum:** 4 november 2026
- **Besluit:** de kaart "Resultaten sinds <jaar>" op de pagina van een club telt alleen de Eredivisie en geeft elk seizoen twee plekken: de eerste en de tweede gespeelde wedstrijd tegen de club, op datum (`timelineOf` in `src/opponents.ts`, #718).
  De as loopt van het eerste seizoen waarvan we wedstrijden hebben tot het seizoen van nu, met een label (de laatste twee cijfers van het beginjaar) onder het eerste jaar en daarna elke vijf jaar.
  De kaart volgt de schakelaar niet.
  Hij staat in de zijkolom direct onder "Onze uitslagen tegen …", op het witte vlak: het zachte vlak erboven en het warme eronder zijn dan niet gelijk aan het zijne.
- **Waarom:** twee wedstrijden per seizoen zijn de vaste maat van de competitie, dus "twee staafjes per jaar" klopt altijd.
  Plaatsen op de kalenderdatum werkt niet: in 14 combinaties van club en seizoen vallen beide wedstrijden in hetzelfde halfjaar (AZ in 2013/14: augustus en december), en dan botsen de staafjes.
  Een beker- of play-offwedstrijd heeft geen vaste plek in een jaar en past niet in twee plekken.
  Een label elke vijf jaar vanaf het eerste jaar houdt de as leesbaar op een telefoon.
- **Alternatieven:** per halfjaar op de datum van de wedstrijd (botst); de schakelaar volgen met een regel voor een derde en vierde wedstrijd in een seizoen (de grafiek kan ze niet tonen); een label op de veelvouden van vijf in plaats van vanaf het eerste jaar (dat eerste jaar heeft dan soms geen label).

## Het gemiddelde loopt over hoogstens acht gespeelde plekken, zodat elk staafje een punt heeft

- **Datum:** 4 november 2026
- **Besluit:** elk punt van de lijn van "Resultaten sinds" is het gemiddelde aantal punten per wedstrijd over die wedstrijd en de wedstrijden ervoor in dezelfde reeks, hoogstens acht, vier seizoenen (`timelineWindow` in `src/opponents.ts`, `runningAverage` in het designsysteem, #718).
  De eerste punten van een reeks middelen dus over minder dan acht wedstrijden, en elke gespeelde wedstrijd heeft een punt.
  Een gat (een seizoen zonder wedstrijd) stopt de lijn, en na het gat begint een nieuwe reeks.
  De kaart is er alleen als we minstens 4 wedstrijden in de Eredivisie tegen de club speelden (`hasTimeline`), zonder zin die zegt waarom.
- **Waarom:** de projecteigenaar bekeek vensters van 4, 6, 8 en 10 wedstrijden met de echte uitslagen tegen AZ en FC Groningen en koos 8, en daarna een grens van hoogstens 8 voor AZ en Excelsior Rotterdam, zodat de lijn bij elk staafje begint.
  Een gemiddelde over een volle reeks van acht liet de eerste jaren en elke reeks na een gat zonder lijn.
  Het gemiddelde over een gat heen trekken laat zien wat er niet is, dus een gat blijft een gat.
  `runningAverage` staat naast `movingAverage` (dat op een vol venster wacht, zoals de vormgrafiek van het seizoen).
- **Nadeel:** een punt aan het begin van een reeks middelt over weinig wedstrijden en springt meer; een reeks van één wedstrijd heeft alleen een stip.
- **Alternatieven:** een vol venster van 8 (een lijn die pas na vier seizoenen achter elkaar begint); een venster van 4, 6 of 10; het gemiddelde over een gat heen trekken.

## De as begint bij het eerste seizoen met gegevens, en de kaart zegt alleen dat het de Eredivisie is

- **Datum:** 4 november 2026
- **Besluit:** de as van "Resultaten sinds <jaar>" begint met het eerste seizoen waarvan we wedstrijden hebben, voor alle clubs samen en niet voor deze club (nu 2010/11, dus de kop "Resultaten sinds 2010").
  Onder de grafiek staat één alinea met alleen de sleutel (W, G, V) en "Alleen de Eredivisie."
  Er is geen zin over de lijn, geen telling van de wedstrijden en geen link naar de lijst Wedstrijden (#718).
  - **Het schuift mee:** komen er eerdere seizoenen bij (#414), dan begint de as eerder en de kop noemt dat jaar.
- **Waarom:** de projecteigenaar wil dat elke club dezelfde as heeft en dat er geen lege jaren zijn waarin niemand wedstrijden heeft.
  Een kaart met alleen de grafiek, de sleutel en de competitie is rustig; de lijst Wedstrijden op dezelfde pagina heeft elke wedstrijd met zijn uitslag.
- **Nadeel:** een schermlezer hoort de grafiek niet (die is verborgen) en krijgt alleen de sleutel en de competitie; de uitslagen staan in de lijst Wedstrijden.
- **Alternatieven:** de as laten beginnen in 1990 (twintig jaar leeg tot #414, en de zin moest uitleggen waarom); de as laten beginnen bij de eerste wedstrijd van deze club (elke club heeft een andere as); zinnen over de lijn en de aantallen onder de grafiek (de projecteigenaar wil ze niet).

## De schakelaars wisselen met JavaScript in de pagina, en de links blijven de terugval

- **Datum:** 4 november 2026
- **Besluit:** Welke stand, Welke wedstrijden en Welke berichten voelen sneller: met JavaScript wordt een gewone klik een wissel binnen de pagina, zonder JavaScript blijven het echte links.
  `SwitchLinks` in `apps/site/src/SwitchLinks.tsx` is een clientonderdeel dat `SegmentedLinks` omhult en de klik op de groep opvangt.
  `SegmentedLinks` zelf blijft een onderdeel zonder script en zonder afhankelijkheid van Next.js: het heeft al een `onClick` op de groep, zoals het verhaal "De knop schuift naar een andere keuze" laat zien.
  - **Een gewone klik:** met de linkermuisknop of Enter, zonder Ctrl, Cmd, Shift of Alt en op een link zonder `target` of `download`.
    De waarde van de schakelaar (de knop en `aria-current`) staat meteen op de keuze en de pagina volgt met `router.push(href, { scroll: false })`, dus een regel in de geschiedenis en de pagina springt niet.
    Een andere klik laat het onderdeel aan de link.
  - **De knop schuift met de bestaande CSS-overgang** op `translate` van `segmented-control.css` (0 seconden bij verminderde beweging), niet met een overgang tussen documenten.
    Dat werkt in elke browser, ook in Firefox.
    `@view-transition` blijft voor de terugval zonder JavaScript.
    **Later:** sinds #1111 (11 november 2026) is die terugval weg: zonder JavaScript laadt de pagina met de knop al bij de nieuwe keuze.
  - **Tijdens het laden** schuift alleen de knop en staat `aria-busy="true"` op de groep.
    De oude inhoud blijft staan tot de nieuwe er is, zonder schemering en zonder draaiend teken.
    Valt de wissel weg of mislukt hij, dan staat de schakelaar weer op de waarde van de pagina (`useOptimistic` in een overgang).
  - **Een beleefde regel:** een `Text` met `role="status"`, naast de groep en niet te zien, die er al voor de klik is en na de wissel "<keuze> gekozen" zegt, zoals "Laatste 5 gekozen", zoals bij de sorteerbare tabel.
    De focus blijft op de link waarop is geklikt.
    `link.focus()` staat in de klik omdat Safari een link bij een klik niet focust.
- **Waarom:** op een trage server lijkt een klik eerst niets te doen: elke klik laadt de hele pagina (0,16 tot 0,24 seconde op acceptatie, zonder cache), en de knop schuift pas als de nieuwe pagina er is.
  De pagina laadt al 11 scripts (193 kB met gzip) waar React en de browserkant van Next.js in zitten, dus een klein onderdeel met `useRouter` voegt weinig toe.
  De inhoud staat buiten de schakelaar en een pagina zou zelf moeten meedoen voor een schemering, en de regel met `role="status"` en de focus houden de wissel hoorbaar zonder dat de focus verhuist (4.1.3, 2.4.3 in `docs/toegankelijkheid.md`).
  Een gewone klik in de geschiedenis houdt Terug en Vooruit zoals bij de links.
- **Let op:** `useRouter` uit `next/navigation` en niet `next/link`: de site heeft geen `next/link`, omdat de teller alleen een aanvraag voor een hele pagina telt (zie _Een klik op een schakelaar telt niet als paginaweergave_ in `redactie.md`).
  De pagina's die de keuze lezen zijn server-onderdelen en komen mee met de router: de links van de balk "Op deze pagina:" (`@subnav`), `aria-current` in het menu, de titel en de canonical link.
  De tests van de pagina's draaien zonder router, dus `src/test-setup.ts` zet een `useRouter` die niets doet.
- **Alternatieven:** `next/link` op de hele site (veel groter, en dan telt geen enkele klik meer); het hele onderdeel in het designsysteem met een eigen script (het designsysteem krijgt dan een afhankelijkheid van Next.js); `document.startViewTransition` om de wissel (meer code, niet in elke browser, en het voegt niets toe aan een knop die al schuift); `router.replace` (Terug slaat de keuzes over, dat wijkt af van de links); de inhoud lichter tonen tijdens het laden (een pagina moet zelf meedoen en het geeft een nieuwe contrastcontrole in licht en donker); de focus naar de inhoud verplaatsen (haalt de bezoeker weg bij de schakelaar).

## De pagina Statistieken heeft een kaart met het aantal toeschouwers per thuiswedstrijd

- **Datum:** 5 november 2026
- **Besluit:** de kaart Toeschouwers staat in de hoofdkolom direct onder Thuis en uit, met een staaf per thuiswedstrijd van het gekozen seizoen (#729).
  Onder de grafiek staan twee zinnen (het gemiddelde en het hoogste aantal) en een tabel met elke thuiswedstrijd.
  Dit vervangt het besluit in #416 om de grafiek samen met de pagina van een wedstrijd te bouwen, na #108.
- **Welke wedstrijden:** alleen thuiswedstrijden, want het publiek bij een uitwedstrijd is dat van de tegenstander.
  De schakelaar telt mee: bij Eredivisie alleen die competitie, bij Alle wedstrijden ook de beker en de play-offs.
  Een geannuleerde wedstrijd telt niet, en een thuiswedstrijd die nog gespeeld moet worden is een lege plek, zodat de grafiek het hele seizoen laat zien (`attendanceOf` in `src/matches.ts`).
- **Onbekend en nul:** een thuiswedstrijd zonder getal houdt zijn plek zonder staaf, en `0` is een streepje.
  In de tabel staat "Niet bekend", "Zonder publiek" en "Nog niet gespeeld".
  Het gemiddelde en het hoogste tellen alleen getallen boven 0, afgerond op een heel getal, en bij gelijke aantallen telt de eerste wedstrijd.
- **De schaal:** van 0 tot het hoogste aantal van het seizoen, naar boven afgerond op een veelvoud van 5.000, met een lijn en een cijfer bij elke 5.000 in Nederlandse notatie.
  Daarvoor krijgt `BarChart` de eigenschap `tickText`, de tekst van een cijfer aan de zijkant; de bestaande grafieken houden het kale getal.
  Er is geen lijn door de staven en geen tooltip: die komen met #726.
- **Zonder grafiek:** drie zinnen voor bezoekers, voor een seizoen zonder thuiswedstrijd, zonder getal en met alleen `0`.
- **Waarom:** het aantal staat sinds #558 bij elke wedstrijd, en de kaart heeft de pagina van een wedstrijd (#108) niet nodig.
  Een bezoeker leest een aantal van de schaal en de tabel; het is een schatting van Wikipedia, en dat staat erbij.
- **Alternatieven:** de kaart in #416 laten, dan wacht de grafiek op #108; altijd alleen de Eredivisie, dan komt het publiek bij een bekerwedstrijd nooit in beeld; wedstrijden zonder getal weglaten, dan klopt de plek van de staven niet meer; een lijn met het gemiddelde.
- **Later:** zie _De zin over de schatting van het aantal toeschouwers gaat overal weg_ (30 november 2026): de kaart zegt niet meer dat het aantal een schatting is.
- **Later:** zie _Naast de grafiek van de toeschouwers staan hoogstens drie getallen_ (30 november 2026): opzij staat niet meer bij elke 5.000 een lijn en een getal.
  De rest van de schaal blijft: ze begint bij 0 en eindigt op een veelvoud van 5.000.

## De site telt per persoon en toont de bewaarde naam, en raadt niets

- **Datum:** 4 november 2026
- **Besluit:** de site telt doelpunten per persoon (`person_id`), anders per speler, anders per titel, anders per naam.
  De naam komt uit `persons`: `given_name` gewoon, en het voorvoegsel met `family_name` vet.
  Zonder persoon toont de site de naam van de wedstrijdpagina als achternaam.
  De functies die uit een titel of een zoekterm een voor- en achternaam raden, zijn weg (`splitPageName`, `splitPlayerName` en `pageTitleName`).
  Een lijst die op achternaam staat, sorteert op `family_name` zonder voorvoegsel, dus Joost van Aken staat onder de A.
  `goalsWithInitials` vergelijkt de namen zoals de wedstrijdpagina ze schrijft, met het voorvoegsel.
- **Waarom:** de gok bij het tonen faalt zodra de korte naam gelijk is aan de titel ("Ramon Zomer"), en de titel als sleutel telt twee titels van één speler dubbel.
  De import weet het beter dan de pagina: hij heeft de doorverwijzing en de sorteersleutel gelezen (#714 en #715).
- **Hoe:** `listSeasonMatches` en `listClubMatches` geven bij elk doelpunt `personId`, `personGivenName`, `personFamilyNamePrefix` en `personFamilyName` (ook bij een tegenstander), en `listSquad` geeft de naam van de persoon van de speler.
  `playerName` en `playerSearchTerm` zijn uit de doelpunten gehaald.
  De zoekterm `players.search_term` blijft voor het zoeken.
  De `id` van een rij in de lijst met doelpuntenmakers is een tekst (`person:7`, `id:9`, `page:Boy Kemper`, `name:Kemper`), zodat het nummer van een persoon niet gelijk kan zijn aan dat van een speler.
  Een doelpunt zonder speler maar met een pagina telt niet meer voor een gekoppeld doelpunt met dezelfde pagina: de persoon doet dat nu.
- **Alternatieven:** de titel blijven gebruiken en alleen de doorverwijzingen bij het tonen oplossen (een verzoek per bezoek of een lijst in de site).
  De gok bij het tonen verbeteren (een gok blijft een gok, en elke pagina doet hem opnieuw).
- **Later:** zie _Een naam zonder persoon splitsen we op het eerste woord, met een vaste lijst voorvoegsels_ (8 november 2026): zonder persoon staat de naam van de wedstrijdpagina niet meer helemaal als achternaam.
- **Later:** zie _De naam van een speler hoort bij de persoon, de tekst op een regel is de naam van de bron_ in `hosting-en-data.md` (26 november 2026): de doelpuntenregel haalt de achternaam uit de persoon, en de zoekterm volgt de persoon.
- **Later:** zie _De volledige naam, behalve op het veld en de vakjes van Fjouwer_ (28 november 2026): `goalsWithInitials` is weg, want de doelpuntenregel toont de volledige naam.

## Een vastgehouden wijziging van Wikipedia beslist een beheerder in het beheer, in de schermen van de wedstrijden

- **Datum:** 5 november 2026
- **Besluit:** alleen een beheerder neemt een vastgehouden wijziging over of wijst haar af, met een reden die in het logboek komt (#752).
  De wijzigingen staan in de lijst per seizoen onder "Wikipedia wacht (n)", als kaart op de pagina van de wedstrijd en als regel op de kaart "Te doen".
  Het logboek gebruikt `match.take-over` en `match.keep`, de soorten van een afwijking met de invoer van de redactie: de enum van `audit_log.action` verandert niet, en het `detail` zegt dat het een wijziging van Wikipedia is.
- **Waarom:** de schermen van de wedstrijden en het besluit over een afwijking met de invoer van de redactie zijn al voor de beheerder, en een vastgehouden wijziging is verdacht, dus beslist wie al over de gegevens van Wikipedia beslist.
  Eén plek per soort voorkomt dat de eigenaar op de host moet zijn voor wat een scherm kan.
- **Alternatieven:** ook redacteuren laten beslissen (verworpen: zij komen niet op de schermen van de wedstrijden en het zou de groep vergroten die wedstrijdgegevens raakt).
  Eén nieuwe pagina met alle wijzigingen van alle seizoenen (verworpen: een nieuw scherm naast drie die het al kunnen, en de wedstrijd zelf staat er niet bij).
  Nieuwe soorten in het logboek (verworpen: het vraagt een migratie van de enum, en de twee soorten zeggen al wat er gebeurt).
- **Later:** zie _De reden bij een opslag of een besluit in het beheer is optioneel_ (12 november 2026): de reden bij het besluit mag leeg.

## Een vastgehouden wijziging in een afgelopen seizoen neemt alleen een mens over

- **Datum:** 5 november 2026
- **Besluit:** er komt geen geplande import die een afgelopen seizoen opnieuw leest, zodat de zeven dagen daar werken.
  Het scherm zegt bij zo'n wijziging dat er zonder besluit niets verandert, en de kaart "Te doen" zorgt dat een beheerder haar ziet.
  Een seizoen is afgelopen als het vóór het seizoen van vandaag ligt (`describeWithoutDecision`).
- **Waarom:** een afgelopen seizoen verandert niet meer, en wat Wikipedia daar nog wijzigt is verdacht.
  Een extra opdracht op de host kost werk en opent het seizoen voor bewerkingen zonder dat iemand kijkt; het scherm maakt het besluit goedkoop.
- **Alternatieven:** een geplande opdracht die afgelopen seizoenen met een vastgehouden wijziging opnieuw leest (verworpen: een cron-opdracht en een extra import erbij, en een vandaal kan wachten).
  Wachten tot iemand `pnpm run import:season` draait, de gang van zaken tot nu toe (verworpen: niemand ziet de wijziging).
- **Later:** zie _Het seizoen dat net voorbij is, wordt tot 1 september nog elke week gelezen_ in `importer.md` (9 november 2026): voor het seizoen dat net voorbij is komt er toch een geplande lezing, één keer per week in juli en augustus, in de bestaande run van cron.
  Daar werken de zeven dagen dus weer, en een wijziging die een week blijft staan neemt de import over.
  Voor elk ouder seizoen, en vanaf 1 september ook voor dit seizoen, blijft dit besluit gelden.
  Het scherm zegt in die twee maanden nog dat er zonder besluit niets verandert (`describeWithoutDecision`); dat is nog niet aangepast.
- **Later:** zie _In een seizoen dat voorbij is wint Wikipedia niet vanzelf van de redactie_ in `importer.md` (10 november 2026): de lezing van elke week in juli en augustus neemt een wijziging die wacht niet meer over.
  Dit besluit geldt dus weer voor elk seizoen dat voorbij is, en het scherm klopt ook in die twee maanden.
  Het scherm zegt nu "Het seizoen is voorbij of bijna voorbij, dus de import neemt dit niet vanzelf over", want de import leest het seizoen in die maanden wel.

## Het scherm en het commando gebruiken dezelfde code voor het besluit, en het scherm toont wat de import bewaarde

- **Datum:** 5 november 2026
- **Besluit:** de code die een voorstel toepast verhuist van de importer naar `packages/db/src/match-changes.ts`, zoals `decideConflict` in `match-conflicts.ts`: `decideChange`, met `updateMatch`, `storeGoals`, het voorstel en de typen `ReadMatch` en `ReadGoal`.
  De importer haalt ze uit dat pakket.
  Het scherm laat zien wat de site heeft en wat Wikipedia nu zegt, in woorden en per onderdeel dat verschilt, uit het voorstel dat de import bewaarde.
  Het toont ook sinds wanneer en hoe vaak de import het zag, waarom de wijziging wacht (de Engelse reden van de import in het Nederlands), wat er zonder besluit gebeurt en een link naar de pagina van het seizoen op Wikipedia.
  Een besluit over een wedstrijd die er niet meer is, verandert niets en zegt dat.
- **Waarom:** twee wegen naar hetzelfde besluit moeten hetzelfde doen, en een beheerder die niet ziet sinds wanneer en waarom iets wacht, kan niet beslissen.
  De regel van de import in één regel tekst (`old_value` en `new_value`) is Engels en voor een machine; het voorstel heeft de velden.
- **Alternatieven:** de code in de importer laten en in de site kopiëren (verworpen: ze lopen uit elkaar).
  Alleen de oude en de nieuwe waarde tonen (verworpen: de beheerder moet raden hoe oud het is en waar hij het controleert).
  De regel `old_value` en `new_value` tonen (verworpen: Engels, en een lange regel op een telefoon).

## Op Spelers is de selectie de inhoud van de pagina, en de doelpuntenmakers staan in de zijkolom

- **Datum:** 6 november 2026
- **Besluit:** de kaart Selectie is de hoofdkaart van Spelers, op het witte vlak, met de zin over de volledigheid van het seizoen (#765, dat #747 overneemt).
  De kaart Doelpuntenmakers gaat naar de zijkolom, op het zachte vlak, met Bijzondere doelpunten en de bronvermelding.
  De schakelaar voor de competitie gaat mee naar de zijkolom.
  De selectie toont het rugnummer en de naam, zonder link, en ook spelers die de selectie verlieten.
  **Later:** sinds #1087 (11 november 2026) is de naam van een speler met een pagina een link (zie _De naam van een speler van ons linkt naar zijn pagina_).
  - **De kaart:** `SeasonSquadCard` in `src/SeasonSquadCard.tsx` heeft een kop van niveau 2 met het anker `#selectie`, de zin, en een kop van niveau 3 en een lijst per positie: Doelmannen, Verdedigers, Middenvelders en Aanvallers.
    Een positie zonder spelers blijft weg.
    Een speler zonder positie, tussen spelers mét positie, staat in een laatste deel "Positie onbekend".
    Heeft geen enkele speler van het seizoen een positie (de tabellen tot en met 2005/06), dan is er één lijst zonder kopjes.
    De regel is `ShortPlayer` van het designsysteem: het rugnummer en de naam, met de klassen van `ShortMatch`.
    **Later:** sinds 7 november 2026 is de regel een `PlayerName` met `shirtNumber` in een `ShortFact`; `ShortPlayer` bestaat niet meer (zie _Het rugnummer en een regel achter de naam zijn opties van PlayerName, en ShortPlayer vervalt_ in `designsysteem.md`).
  - **De volgorde:** op rugnummer, spelers zonder rugnummer achteraan, dan op de zoekterm (de achternaam, dus `van Aken` staat onder de V) en de naam.
    De volgorde komt uit de query `listSeasonPlayers` in `packages/db`; die geeft, anders dan `listSquad`, ook spelers die de selectie verlieten.
  - **De zin:** uit `squad_completeness` (de teksten van #747) onder de kop, zonder percentage.
    Bij `onbekend` en bij een seizoen zonder rij staat alleen de kop en de zin, ook als er spelers zijn opgeslagen.
    Een seizoen met alleen `statistieken` zegt dat wie op de bank bleef waarschijnlijk ontbreekt.
  - **De bronvermelding:** `SourceCredit` noemt ook de pagina's van de selectie (`wikipedia_pages` met de soort `squad`), de Engelse met "(Engelse Wikipedia)", en Wikidata met de licentie CC0 als een speler daarvandaan komt.
  - **De volgorde in de bron:** de kaart Selectie staat vóór de zijkolom, dus op een telefoon komt de selectie eerst.
    Er is geen `order` in de CSS.
    De schakelaar staat bovenaan de zijkolom, boven de kaarten die hij verandert.
    **Later:** zie _Een kaart die een telling van meer wedstrijden is, staat op Cijfers, en de schakelaar staat bovenaan de hoofdkolom_ (6 november 2026): de schakelaar staat bovenaan de hoofdkolom.
- **Waarom:** de projecteigenaar vroeg om de selectie als hoofdkaart en de doelpuntenmakers in de zijkolom op blauw.
  De zin hoort bij de lijst waarover hij gaat.
  De schakelaar verandert alleen de kaarten met doelpunten.
  Een speler die vertrok, hoort bij het seizoen.
  Een naam zonder link vraagt geen verzoek en laat de bezoeker niet de site verlaten.
- **Alternatieven:** de schakelaar boven de selectie laten staan (hij lijkt dan de selectie te sturen).
  Alleen spelers die nu in de selectie staan (een seizoen mist dan wie in de winter vertrok).
  De naam als link naar Wikipedia (kan later).
  De zin onderaan de kaart (de bezoeker leest de lijst eerst zonder de kanttekening).
- **Later:** vult _Op Spelers is de ranglijst witte inhoud, en de bijzondere doelpunten staan in de zijkolom_ (1 november 2026) aan: de ranglijst is niet meer de inhoud van de pagina.
- **Later:** de kaart Selectie toont sinds 9 november 2026 ook een seizoen met alleen spelers uit de verslagen, als één lijst met namen en met een zin die de bron noemt; zie _De kaart Selectie toont de spelers uit de verslagen alleen als ze de beste bron zijn_ (#935).

## Spelers staat in het menu na Wedstrijden

- **Datum:** 6 november 2026
- **Besluit:** de volgorde is Nieuws, Wedstrijden, (Statistieken), Spelers, Forum.
  Spelers is een onderdeel van het hoofdmenu op `/spelers`, huidig (`aria-current="page"`) op elk adres eronder, zonder balk eronder.
  `/statistieken/spelers`, `/statistieken/spelers/<seizoen>` en `/statistieken/spelers/kies` bestaan niet meer, zonder omleiding.
  - **De code:** de map `app/spelers` (de pagina's en de route van de kiezer) en het slot `@shortcuts/spelers` zijn met `git mv` verhuisd.
    Het slot `@subnav` heeft geen route voor Spelers meer, en `statisticsBar.tsx` kent alleen Tegenstanders.
    `playersPath` is `/spelers`; de balk "Op deze pagina" van Spelers blijft Selectie, Doelpuntenmakers en Bijzondere doelpunten.
  - **Het adres is gereserveerd:** `spelers` staat in `reservedSlugs`, zodat een artikel dat adres niet kan nemen.
- **Waarom:** het eindbeeld is Nieuws, Wedstrijden, Spelers, Forum, en Spelers hoort bij de wedstrijden eerder dan bij het nieuws.
  De site is nog niet openbaar, dus er zijn geen links om te bewaren.
- **Alternatieven:** Spelers vóór Wedstrijden.
  Omleidingen met 308 van de oude adressen (nu niet nodig).
- **Later:** het onderdeel Statistieken tussen haakjes is sinds #771 weg: de volgorde is Nieuws, Wedstrijden, Spelers, Forum (zie _Cijfers staat in de balk van Wedstrijden, en Statistieken is geen onderdeel meer_).

## Het hoofdmenu heeft vier onderdelen: Nieuws, Wedstrijden, Spelers en Forum

- **Datum:** 6 november 2026
- **Besluit:** Statistieken is geen onderdeel meer.
  Spelers wordt een eigen onderdeel.
  Tegenstanders en de cijfers van het seizoen staan onder Wedstrijden.
  Forum blijft een externe link.
- **Waarom:** Statistieken was een verzameling: cijfers, een selectie en een lijst met clubs.
  Wie de selectie zoekt, kijkt niet onder Statistieken.
  Nieuwe cijfers horen bij de spelers, de wedstrijden of de clubs waar ze over gaan.
- **Alternatieven:** alles laten zoals het is, met een regel voor kaarten (Statistieken blijft dan de plek waar elke nieuwe kaart terechtkomt).
  Eén onderdeel Seizoen met tabbladen voor Wedstrijden, Stand, Spelers en Cijfers (verbergt Wedstrijden en Spelers achter een nieuw woord, en de meeste bezoeken gaan over nu).
  Een vijfde onderdeel Tegenstanders.
  Een vijfde onderdeel Geschiedenis.
- **Later:** dit vervangt _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_.

## Geschiedenis wordt geen eigen onderdeel van het menu

- **Datum:** 6 november 2026
- **Besluit:** de seizoenen, de hoofdtrainers en de records komen onder Wedstrijden, op een pagina `/seizoenen` in de balk, zodra #414 de seizoenen voor 2010/11 heeft.
- **Waarom:** de projecteigenaar wil het menu strak houden.
  De wedstrijden gaan nu terug tot 2010/11, dus een onderdeel Geschiedenis zou dun zijn.
- **Alternatieven:** een vijfde onderdeel Geschiedenis met Seizoenen, Tegenstanders, Trainers en Records.

## Zoeken blijft onder Nieuws

- **Datum:** 6 november 2026
- **Besluit:** de balk van Nieuws wordt Podcasts, Redactie, Zoeken.
  Zoeken komt niet in de kop, en het adres blijft `/nieuws/zoeken`.
  De link in de footer blijft.
- **Waarom:** een zoekveld of knop in de kop past niet op een telefoon.
  Zoeken vindt nu alleen nieuws, podcasts en artikelen.
  Het toont wel de lijst met spelers van dit seizoen.
- **Alternatieven:** een zoeklink rechts in de kop op elke pagina.
  Zoeken alleen in de footer.

## Adressen noemen de zaak en niet het menu, en er komen geen omleidingen

- **Datum:** 6 november 2026
- **Besluit:** de pagina's heten `/wedstrijden`, `/cijfers`, `/spelers`, `/tegenstanders`, `/redactie` en later `/seizoenen`.
  De oude adressen onder `/statistieken` verdwijnen zonder omleiding.
- **Waarom:** de site is nog niet openbaar, dus er zijn geen links om te bewaren.
  Staat een adres los van het menu, dan kan het menu later weer veranderen zonder omleidingen.
- **Alternatieven:** adressen onder hun menu-onderdeel, zoals `/wedstrijden/cijfers` (zou bij een volgende wijziging van het menu opnieuw verhuizen).
  Omleidingen met 308 (nu niet nodig).
- **Later:** zie _Cijfers is twee pagina's, onder Wedstrijden en onder Spelers_ (14 november 2026): de cijfers van wedstrijden staan op `/wedstrijden/cijfers`, en `/cijfers` bestaat niet meer, zonder omleiding.
  Een adres onder het menu-onderdeel is dus toch gekozen, omdat een cijfer bij de zaak hoort die het beschrijft.

## Een kaart staat op de pagina van de zaak die hij beschrijft, en de hoofd- en zijkolom hebben vaste rollen

- **Datum:** 6 november 2026
- **Besluit:** de hoofdkolom (wit) heeft de lijst of tabel waar de pagina voor bestaat.
  De zijkolom heeft cijfers erover, elk op een zacht, warm of sterk vlak, met de bronvermelding als laatste.
  Cijfers is de uitzondering, met twee even brede kolommen, omdat daar elke kaart een cijferkaart is.
- **Waarom:** nu betekent hoofdkolom of zijkolom per pagina iets anders.
  Spelers (#765) heeft de duidelijkste vorm: witte lijst, blauwe cijfers.
- **Alternatieven:** elke pagina zelf laten kiezen (zoals nu).
- **Later:** de zijkolom van een club heeft ook de kaart "Nieuws over <club>" (#777, zie _De pagina van een club toont de nieuwste vijf koppen die de club noemen_ in `redactie.md`): een lijst met links van anderen, op het zachte vlak, naast de cijfers.
- **Later:** zie _Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom_ (30 november 2026): de pagina van een gespeelde of lopende wedstrijd heeft geen zijkolom meer.
  Voor de andere pagina’s blijven de rollen gelden.

## Doelpuntenmakers staan op één plek: Spelers

- **Datum:** 6 november 2026
- **Besluit:** Cijfers toont geen top 5 doelpuntenmakers meer.
  De pagina van een club houdt haar eigen top 5 tegen die club.
- **Waarom:** de top 5 op Statistieken en de volledige lijst op Spelers is dezelfde kaart op twee plaatsen.
  Met Spelers in het menu is de top 5 overbodig.
- **Alternatieven:** de top 5 laten staan als voorproefje.
- **Later:** dit vervangt _Statistieken toont de top 5 van de doelpuntenmakers, en de volledige lijst staat op Spelers_.

## Het seizoen blijft een instelling van de pagina en wordt geen globale keuze

- **Datum:** 6 november 2026
- **Besluit:** de seizoenskiezer blijft in de titel van Wedstrijden, Cijfers en Spelers, en het gekozen seizoen reist mee door de menulinks tussen die drie.
  Een algemeen overzicht van seizoenen komt als `/seizoenen`.
- **Waarom:** Nieuws, Tegenstanders en de homepage hebben geen seizoen.
  Een globale keuze in de kop zou daar niets doen.
- **Alternatieven:** een seizoenskiezer in de kop van elke pagina.
- **Later:** zie _De openbare pagina's gebruiken het raster met benoemde gebieden_ (12 november 2026): de seizoenskiezer staat niet meer in de titel maar in de werkbalk onder de kop (`Page.Toolbar`), met de schakelaar voor de competitie ernaast.
  Het seizoen blijft een instelling van de pagina, in het adres.
- **Later:** zie _De werkbalk staat naast de kop, boven de tweede kolom_ (16 november 2026): de seizoenskiezer staat vanaf 52 rem naast de kop, in de tweede kolom, en niet meer onder de kop.

## Tegenstanders hoort bij Wedstrijden

- **Datum:** 6 november 2026
- **Besluit:** Tegenstanders staat in de balk van Wedstrijden en niet als eigen onderdeel van het menu (#770).
  - **De adressen:** de lijst en de pagina's van de clubs staan op `/tegenstanders` en `/tegenstanders/<club>`.
    De oude adressen onder `/statistieken` geven "niet gevonden", zonder omleiding (zie _Adressen noemen de zaak en niet het menu, en er komen geen omleidingen_).
    `tegenstanders` staat in `reservedSlugs`.
  - **Het menu:** Wedstrijden is het huidige onderdeel op `/wedstrijden`, en op `/tegenstanders` en de pagina's van de clubs is het `aria-current="true"` met Tegenstanders als huidige subpagina in de balk, zoals Nieuws op Podcasts.
    Statistieken heeft geen balk meer.
  - **Wat meereist:** de keuze Alle wedstrijden / Eredivisie reist mee in de link van de balk.
    Het seizoen reist niet mee, want Tegenstanders telt alle seizoenen.
  - **De code:** de map `app/tegenstanders` en het slot `@subnav` verhuisden met `git mv`.
    `statisticsBar.tsx` is `matchesBar.tsx` geworden, en `opponentsPath` is `/tegenstanders`.
- **Waarom:** elk gegeven op een clubpagina komt uit de wedstrijden tegen die club, en je komt er via de clubnaam in een wedstrijdregel.
- **Alternatieven:** een eigen onderdeel Tegenstanders (vijf onderdelen).
  Onder Geschiedenis.
- **Later:** vervangt voor Tegenstanders de beslissing _Tegenstanders is een lijst van alle clubs en een pagina per club, onder Statistieken_ (31 oktober 2026).
  De balk heeft sinds #771 ook Cijfers, vóór Tegenstanders (zie _Cijfers staat in de balk van Wedstrijden, en Statistieken is geen onderdeel meer_).

## De balk van Nieuws heeft Podcasts, Redactie en Zoeken, in die volgorde, altijd alle drie

- **Datum:** 6 november 2026
- **Besluit:** de balk onder Nieuws heeft Podcasts, Redactie en Zoeken, in die volgorde.
  Redactie staat er ook als er nog geen artikel is.
  Redactie is de huidige subpagina op `/redactie` en op elk artikel (`/redactie/<naam>`), en Nieuws is daar `aria-current="true"`, zoals op Podcasts.
  `/redactie` toont de gepubliceerde artikelen, de nieuwste eerst, met de titel, de dag en de inleiding, tien per pagina, met `Pagination` en `?pagina=` zoals het nieuwsarchief.
  Zonder artikel staat er "We hebben nog geen artikelen.", en een pagina na de laatste is "niet gevonden".
  De kaart "Van de redactie" op `/nieuws` heeft de link "Alle artikelen", en een artikel heeft de link "Alle artikelen van de redactie".
- **Waarom:** Podcasts is het grootste deel, en Zoeken doorzoekt alles en staat dus als laatste.
  Een balk die per aantal artikelen verandert, is meer om te testen dan de lege zin waard is.
  De inleiding mag op de lijst staan, want het is onze eigen tekst.
- **Alternatieven:** Zoeken eerst.
  Redactie pas tonen vanaf twee artikelen.
- **Later:** vult _Het hoofdmenu kiest het onderdeel en de subpagina uit het pad_ (31 oktober 2026) aan: op een artikel van de redactie is Nieuws niet meer `aria-current="page"`, maar `aria-current="true"`, en Redactie is de huidige subpagina.
  Dat verkleint ook het nadeel dat daar stond.
  Het vult _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026) aan: de balk van Nieuws heeft ook Redactie.

## De wedstrijden van een club staan bladerend, tien per pagina

- **Datum:** 6 november 2026
- **Besluit:** de kaart Wedstrijden op de pagina van een club toont de gespeelde wedstrijden tien per pagina, de nieuwste eerst, met `Pagination` en `?pagina=` zoals het nieuwsarchief, op één pagina per club (#775).
  - **De adressen:** `/tegenstanders/<club>?pagina=2`, en met de keuze `/tegenstanders/<club>?competitie=eredivisie&pagina=2`.
    Pagina 1 heeft geen `pagina`.
    De schakelaar tussen alle wedstrijden en de Eredivisie gaat naar pagina 1, want het aantal pagina's verschilt per keuze.
    Een pagina na de laatste (`meetingPageCount` in `src/opponents.ts`), of een `pagina` die geen positief getal is (`parseFilterQuery`), is "niet gevonden".
    Zonder `pagina` en met tien gespeelde wedstrijden of minder is er geen `Pagination`.
  - **Wat op pagina 1 staat:** de wedstrijden die nog komen en de rij Laatste wedstrijden staan alleen op de eerste pagina, bovenop de tien gespeelde.
    De legenda onder de lijst telt de wedstrijden van de pagina.
  - **De volgorde blijft:** de lijst staat vóór de cijferkaarten, ook op een telefoon.
- **Balk "Op deze pagina:":** de pagina van een club heeft de balk met een link naar elke kaart die er is, in de volgorde van de pagina (`clubShortcutsOf` in `src/opponents.ts`, `app/@shortcuts/tegenstanders/[club]`): Wedstrijden, Onze uitslagen, Resultaten sinds …, Hoe vaak welke uitslag, Doelpuntenmakers en Stadion.
  Een kaart die er niet is, heeft geen link.
  De balk is er op een telefoon, zoals bij Wedstrijden.
  De ankers zijn de bestaande `id`'s van de koppen.
  De kop Stadion staat al in `src/anchors.ts` (voor een club met twee namen van het stadion); de andere ankers zijn geen belofte en staan er niet in.
- **Waarom:** het werkt zonder JavaScript, past bij Nieuws en Redactie en vraagt geen extra pagina per club.
  Een lijst van dertig wedstrijden op een telefoon is een lange scroll, en de acht kaarten erna waren niet te bereiken.
- **Alternatieven:** vijf regels en een aparte pagina met de hele lijst (zoals #516, maar een extra pagina per club).
  Een samenvatting vóór de lijst op een telefoon (breekt de regel van #768 dat de hoofdkolom vooraan staat).

## Cijfers staat in de balk van Wedstrijden, en Statistieken is geen onderdeel meer

- **Datum:** 6 november 2026
- **Besluit:** de pagina Statistieken heet Cijfers en staat in de balk van Wedstrijden, naast Tegenstanders (#771).
  - **De adressen:** `/cijfers`, `/cijfers/<seizoen>` en `/cijfers/kies`, met dezelfde regels als de oude adressen voor een onbekend seizoen en een onbekende keuze.
    `/statistieken`, `/statistieken/<seizoen>` en `/statistieken/kies` bestaan niet meer, zonder omleiding (zie _Adressen noemen de zaak en niet het menu, en er komen geen omleidingen_).
    `cijfers` staat in `reservedSlugs` en `statistieken` is eruit, omdat het geen pagina meer is.
  - **Het menu:** Nieuws, Wedstrijden, Spelers en Forum.
    Wedstrijden is het huidige onderdeel op `/wedstrijden`, en op `/cijfers` en op `/cijfers/<seizoen>` is het `aria-current="true"` met Cijfers als huidige subpagina in de balk, zoals bij Tegenstanders.
  - **Wat meereist:** de balk houdt de keuze Alle wedstrijden / Eredivisie vast in beide links, en de link naar Cijfers houdt ook het seizoen van de pagina vast, zoals het menu doet voor Wedstrijden en Spelers.
    Van Cijfers naar Spelers en terug reist het seizoen dus mee: Spelers staat in het menu, en terug gaat via Wedstrijden naar de balk.
  - **De naam:** de kop, de titel, de beschrijving, de balk "Op deze pagina:", de README's en de pagina's Over ons en Updates zeggen Cijfers.
    Het label `statistics` op GitHub en de namen van bestanden en functies, zoals `statisticsShortcuts` en `statistics-page.tsx`, blijven zoals ze zijn.
  - **De code:** de mappen `app/statistieken` en `app/@shortcuts/statistieken` verhuisden met `git mv` naar `cijfers`.
    Het slot `@subnav` kreeg een route voor `/cijfers` en `/cijfers/[seizoen]`, en `MatchesBar` krijgt het seizoen van de pagina.
- **Waarom:** de pagina heette al in de beslissing van #768 Cijfers, en een balk met alleen Tegenstanders had ruimte voor de cijfers van het seizoen.
  Wie wedstrijden zoekt, vindt de cijfers eronder, en het menu blijft op vier onderdelen.
- **Alternatieven:** Cijfers als eigen onderdeel van het menu (vijf onderdelen).
  Omleidingen met 308 van de oude adressen (nu niet nodig).
- **Later:** vult _Het hoofdmenu heeft vier onderdelen: Nieuws, Wedstrijden, Spelers en Forum_ aan: de cijfers van het seizoen staan onder Wedstrijden.
  Alle beslissingen hierboven die de pagina Statistieken noemen, bedoelen sinds #771 Cijfers.
- **Later:** zie _Cijfers is twee pagina's, onder Wedstrijden en onder Spelers_ (14 november 2026): de adressen zijn nu `/wedstrijden/cijfers`, `/wedstrijden/cijfers/<seizoen>` en `/wedstrijden/cijfers/kies`; `/cijfers` geeft "niet gevonden".
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): de pagina Cijfers van de wedstrijden bestaat niet meer.
  De balk van Wedstrijden heeft nu een link per themapagina, naast Tegenstanders en Zoeken.

## Een kaart die een telling van meer wedstrijden is, staat op Cijfers, en de schakelaar staat bovenaan de hoofdkolom

- **Datum:** 6 november 2026
- **Besluit:** de kaart "Hoe vaak welke uitslag" verhuist van de zijbalk van Wedstrijden naar Cijfers en volgt daar de schakelaar tussen alle wedstrijden en de Eredivisie (#774).
  De kaart Doelpuntenmakers (de top 5) verdwijnt van Cijfers; Spelers heeft de hele lijst.
  - **Eredivisie-kaarten bij elkaar:** op Cijfers staan de drie kaarten die de schakelaar negeren, Onze plek in de competitie, Verloop van het seizoen en Hoe de wedstrijden verlopen, bij elkaar bovenaan de hoofdkolom, boven de schakelaar.
    Elk eindigt met de regel "Alleen de Eredivisie".
    De schakelaar staat direct boven de eerste kaart die hem volgt.
  - **De schakelaar op alle pagina's:** op Cijfers, Spelers en Tegenstanders is de schakelaar een cel van de hoofdkolom (op Spelers en Tegenstanders de eerste, op Cijfers na de drie Eredivisie-kaarten).
    Op Spelers staat hij dus niet meer bovenaan de zijkolom.
  - **De kolommen van Cijfers:** hoofdkolom: onze plek, het verloop, hoe de wedstrijden verlopen, de schakelaar, de reeksen, thuis en uit en Opmerkelijk.
    Zijkolom: toeschouwers, hoe vaak welke uitslag, de nul gehouden, de doelpunten per kwartier, de uitersten en de bronvermelding.
    De volgorde van de bron is de volgorde van de balk "Op deze pagina:" en van een telefoon.
  - **De regel voor de kolommen** staat in de documentatie van `Page.Main` en `Page.Sidebar` in Storybook, zonder maten: de hoofdkolom heeft de lijst of tabel waar de pagina voor bestaat, de zijkolom heeft cijfers erover, en Cijfers is de uitzondering met twee even brede kolommen.
  - **Ankers:** `#hoe-vaak-welke-uitslag` is verhuisd van `/wedstrijden` naar `/cijfers`, en `#doelpuntenmakers` en `#topscorers` zijn van `/cijfers` verdwenen, zonder omleiding (zie _Adressen noemen de zaak en niet het menu, en er komen geen omleidingen_).
- **Waarom:** de schakelaar leek op Cijfers voor alle kaarten te gelden, en dat klopte niet.
  Een vaste plek maakt hem overal te vinden.
  Een telling van de uitslagen past bij de andere tellingen op Cijfers en volgt daar de keuze, terwijl Wedstrijden de lijst en de stand houdt.
- **Alternatieven:** elke kaart een eigen schakelaar (te veel herhaling); de schakelaar bovenaan de zijkolom, zoals Spelers had; de kaart op Wedstrijden laten staan met alle wedstrijden; een voorproefje van de doelpuntenmakers op Cijfers.
- **Later:** vervangt _De kaart met de uitslagen staat op Wedstrijden en telt dezelfde wedstrijden als Uitslagen_ (2 november 2026).
- **Later:** zie _De keuze van competitie heeft vier waarden, en Alles telt elke wedstrijd_ (14 november 2026): de schakelaar heeft nu vier waarden, Alles, Eredivisie, Beker en Europa, en de `hasPlayedExtraMatch` van deze keuze is `competitionOptionsOf`.
  Het vult _Doelpuntenmakers staan op één plek: Spelers_ (6 november 2026) aan: de code toont op Cijfers nu ook geen anker `#doelpuntenmakers` meer.
  Het vult _Een kaart staat op de pagina van de zaak die hij beschrijft, en de hoofd- en zijkolom hebben vaste rollen_ (6 november 2026) aan: de schakelaar is een cel van de hoofdkolom.
- **Later:** zie _De openbare pagina's gebruiken het raster met benoemde gebieden_ (12 november 2026): de schakelaar is geen cel van de hoofdkolom meer maar staat in de werkbalk onder de kop, op Cijfers, Spelers, Tegenstanders en de pagina van een speler.
  De kolommen van Cijfers zijn twee secties (`first` en `second`) in plaats van een hoofdkolom en een zijbalk.
- **Later:** zie _De werkbalk staat naast de kop, boven de tweede kolom_ (16 november 2026): de werkbalk met de schakelaar staat vanaf 52 rem naast de kop, in de tweede kolom.
- **Later:** zie _De kaart met de getelde uitslagen heet "Uitslagen geteld"_ (30 november 2026) in `redactie.md`: de kaart en haar anker `#uitslagen-geteld` hebben een nieuwe naam.

## Onze eindplek per seizoen staat als lijn op Wedstrijden

- **Datum:** 6 november 2026
- **Besluit:** de kaart "Onze plek door de jaren" toont als lijn onze eindplek per seizoen, met plek 1 bovenaan, en een tabel voor een schermlezer.
  Hij staat in de zijkolom van Wedstrijden, direct onder Stand of Eindstand, op het zachte vlak, en negeert de seizoenskiezer en de schakelaar (#776).
  - **De gegevens:** `listClubStandings` geeft onze rij uit `standings` in elk seizoen, en `listStandingsSeasons` de seizoenen met een stand.
    `finalPlacesOf` maakt er een plek per seizoen van, van het eerste seizoen met een stand tot het lopende.
    Een seizoen zonder onze rij is een lege plek: een onderbreking in de lijn en een rij "geen stand".
    Het lopende seizoen staat erbij als "nu", want zijn stand is nog niet af.
    De vraag geeft de club als argument, zodat de pagina van een club (#779) dezelfde vraag kan stellen.
  - **De lijn:** `BarChart` met alleen de grond en `BarChart.Trend`.
    De omgekeerde schaal is geen nieuw onderdeel: de pagina zet plek 1 om in de hoogste waarde (`max + 1 - plek`, met 18 clubs als vaste schaal) en geeft de plekken 1, 5, 10, 15 en 18 aan de zijkant.
    De lijn is voor een schermlezer verborgen.
  - **De tabel:** seizoen (nieuwste bovenaan, het lopende met "(nu)"), plek, punten en doelsaldo, altijd zichtbaar.
    Een seizoen zonder stand heeft streepjes, en een schermlezer hoort "geen stand".
    Afgetrokken punten staan als regel onder de tabel ("2025/26: 2 punten afgetrokken"), zoals onder de tabel Stand.
    Een tabel met tekst past niet op 300 pixels breed.
    Een seizoen is een link naar `/wedstrijden/<seizoen>` als het wedstrijden heeft; zonder wedstrijden is er geen pagina om naar te linken.
  - **De regels onder de kaart:** "Sinds 2010/11" (het eerste seizoen met een stand) en, als laatste, "Alleen de Eredivisie" (zie _Een kaart die een telling van meer wedstrijden is, staat op Cijfers, en de schakelaar staat bovenaan de hoofdkolom_).
  - **De balk:** "Onze plek door de jaren" staat in "Op deze pagina" na Stand of Eindstand, zodra een seizoen een stand heeft.
- **Waarom:** de stand van één seizoen laat niet zien hoe het de jaren daarvoor ging, en de gegevens zijn er.
  Een lijn laat de lezer in een oogopslag zien of het beter of slechter gaat.
- **Alternatieven:** staafjes (zeggen minder over beter of slechter); op Cijfers (de kaart hoort bij de stand); alleen een tabel; een nieuw onderdeel in het designsysteem voor de omgekeerde schaal (niet nodig, zolang er één plek is die hem gebruikt).
- **Later:** vult _Een kaart staat op de pagina van de zaak die hij beschrijft, en de hoofd- en zijkolom hebben vaste rollen_ (6 november 2026) aan: de zijkolom van Wedstrijden heeft nu Stand, Onze plek door de jaren en de bronvermelding, met Hoofdtrainer tussen de laatste twee.
- **Later:** vervangen door _"Onze plek door de jaren" verhuist naar Cijfers_ (9 november 2026) waar het de plek van de kaart betreft: hij staat op Cijfers en niet meer op Wedstrijden, onder Stand of Eindstand staat nu de kaart Onze plek per speelronde.
  De rest (de lijn, de tabel, de gegevens, de regels onder de kaart) blijft.
- **Later:** sinds 30 november 2026 staan de zinnen onder de tabel samen in één alinea, elk met een punt (#1766); zie _Losse zinnen aan het eind van een kaart zijn één alinea_ in `redactie.md`.

## Spelers toont ook de doelpuntenmakers aller tijden, als top 10

- **Datum:** 6 november 2026
- **Besluit:** een kaart "Alle tijden" met de eerste tien plaatsen, over alle seizoenen, per persoon, die de schakelaar volgt (#780).
  **Later:** sinds #1101 (11 november 2026) heet de kaart "Sinds 1990/91" en staat het beginseizoen vast in de kop (net als in de balk "Op deze pagina:"), niet meer in de intro; het anker is nu `#sinds-1990-91`: een anker volgt de titel, ook als die verandert, want een oude link brengt een bezoeker nog steeds op de juiste pagina.
  - **Plek:** zacht vlak in de zijkolom van Spelers, direct onder Doelpuntenmakers, met een item "Alle tijden" in de balk "Op deze pagina:" en het anker `#alle-tijden`.
  - **Telling:** `topScorersOf` over de wedstrijden van alle seizoenen, in één query (`listAllMatchGoals`), een uur bewaard.
    Het seizoen van de kiezer verandert de kaart niet.
  - **Plaatsen:** de kaart toont de eerste tien plaatsen, met alle spelers die de tiende delen, in rijen met gelijkstaanden zoals `TopScorersTable` ze toont.
    Valt er iemand weg, dan staat er "De top 10 van N spelers die scoorden".
  - **Vanaf wanneer:** de kaart zegt "Sinds 2010/11", het eerste seizoen met wedstrijden, en wordt vanzelf voller als er meer seizoenen komen.
  - **Fout:** kan de kaart niet worden gelezen, dan blijft ze weg en houdt de rest van de pagina zijn inhoud.
- **Waarom:** de pagina toont één seizoen, en wie wil weten wie de meeste doelpunten maakte sinds 2010/11, vindt dat nergens.
  De persoonskoppeling is er nu.
- **Alternatieven:** de hele lijst (#727, groter).
  Een vaste tien rijen met afkappen van gelijke plekken (willekeurig).
- **Later:** dit vult _Doelpuntenmakers staan op één plek: Spelers_ (6 november 2026) aan: Spelers heeft nu de lijst van het seizoen en de top 10 aller tijden.

## Op de homepage staat Wedstrijden boven het forum

- **Datum:** 6 november 2026
- **Besluit:** de zijkolom van de homepage is Wedstrijden, Stand, Forum ("Nieuwste discussies"), Nieuwste podcasts.
- **Waarom:** op een wedstrijddag komt de bezoeker vooral voor de uitslag of het programma, en het forum is een link naar buiten.
- **Alternatieven:** het forum bovenaan laten (de keuze van 1 november 2026).
- **Later:** dit vervangt het deel van _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026) dat zegt dat het forum bovenaan staat.
- **Later:** op 25 november 2026 gaan de podcasts naar de hoofdkolom, onder het nieuws, en komen de kaarten van de spellen onder het forum (zie _Elk open spel heeft een kleine kaart op de voorpagina, onder het forum_, #1645).

## Resultaten per hoofdtrainer staan als tabel op Cijfers

- **Datum:** 6 november 2026
- **Besluit:** een kaart "Resultaten per hoofdtrainer" met een tabel op Cijfers, voor de trainers met minstens één gespeelde wedstrijd in onze gegevens, volgens de schakelaar (#781).
  - **Plek:** zacht vlak als laatste kaart van de zijkolom van Cijfers, met een item in "Op deze pagina:" en het anker `#resultaten-per-hoofdtrainer`.
    Een lange tabel krijgt geen knop voor een afbeelding.
    De kaart telt alle seizoenen en verandert niet met het seizoen van de kiezer.
  - **Telling:** een wedstrijd telt voor de trainer in wiens periode de dag valt, als hij is gespeeld en een uitslag heeft (`coachResultsOf`).
    Een periode loopt van de eerste dag van zijn begin tot en met de eerste dag van zijn einde; kennen we een datum alleen op de maand of het jaar, dan is dat de eerste dag van de maand of het jaar.
    Een trainer zonder wedstrijd staat er niet in, dus de trainers van vóór 2010/11 ook niet.
  - **Overlap:** twee periodes kunnen door een vage datum elkaar raken (Marco van Basten tot juli 2014 en Dwight Lodeweges vanaf 2014).
    Een dag die in twee periodes valt, telt voor de trainer die als eerste begon, want zijn begin is het zekerst.
  - **Interim:** een eigen rij, met "interim" voor de periode op de regel onder de naam: "interim · feb 2025 – mrt 2025".
  - **Tabel:** de nieuwste trainer eerst, met de kolommen gespeeld, winst, gelijk, verlies en punten per wedstrijd (de sleutelwaarde).
    De rijkop is de naam, met `PlayerName` zoals elders (de voornaam gewoon, de achternaam zwaarder), en daaronder op een eigen regel in secundaire tekst de periode, "Dwight Lodeweges" met "jan 2014 – okt 2015" eronder.
    Een kolom van tekst voor de periode maakte de tabel breder dan een telefoon (bij 320 pixels liep de pagina 65 pixels over).
    `DataTable` kreeg daarvoor `display` (wat de rijkop toont) en `secondary` (een tweede regel) voor een tabel met cijfers; de gewone `header` blijft de sleutel van de rij.
    Een periode staat op de maand, of op het jaar als alleen het jaar bekend is; een trainer die nog bezig is, eindigt op "nu".
    De letters komen uit `tableColumns`, met de uitleg eronder.
    De punten per wedstrijd zijn 3 per winst en 1 per gelijkspel, gedeeld door de wedstrijden, met twee decimalen en een komma.
  - **Fout:** kunnen de trainers of de wedstrijden niet worden gelezen, dan blijft de kaart weg en houdt de rest van de pagina zijn inhoud.
- **Waarom:** de gegevens (`staff` en de wedstrijden) zijn er, en de pagina Seizoenen bestaat pas als #414 is gebouwd.
  Cijfers is de plek voor cijfers over alle seizoenen.
- **Alternatieven:** wachten op #782.
  De kaart Hoofdtrainer(s) op Wedstrijden uitbreiden (die toont één seizoen).
  Een dag in een overlap voor beide trainers tellen (dubbel geteld), of voor geen van beide (een gat in de telling).
- **Later:** vult _Geschiedenis wordt geen eigen onderdeel van het menu_ (6 november 2026) aan: tot #782 gebouwd is, staan de resultaten per hoofdtrainer op Cijfers, en kan die pagina de kaart overnemen.
- **Later:** vervangen door _Wedstrijden · Cijfers telt ook alle seizoenen, op `/wedstrijden/cijfers/alle`_ (14 november 2026) waar het de plek betreft: de kaart staat alleen bij alle seizoenen, in de groep Seizoenen, en niet meer op de pagina van een seizoen.

## De plek van de club en de onze staan in een tabel op de pagina van de club

- **Datum:** 6 november 2026
- **Besluit:** de pagina van een club krijgt de kaart "De plek van <club> en de onze": een tabel met per seizoen onze eindplek en die van de club, voor de seizoenen waarin we allebei in de Eredivisie speelden, de nieuwste eerst (#779).
  De kaart staat in de zijkolom na Hoe vaak welke uitslag, op het zachte vlak, en heeft een item "Plek in de competitie" in de balk "Op deze pagina".
  - **Onze plek:** uit `getFinalPlaces` (#776), dus geen tweede vraag naar onze rij.
    Het lopende seizoen telt niet mee: zijn stand is niet af en de kaart toont eindplekken.
  - **De plek van de club:** `listStandingsPlaces` geeft de plek van elke club in elk seizoen, in één vraag die vijf minuten wordt bewaard.
    De koppeling met de club loopt via de namen: de naam van de club, de andere namen (`club_names`), de namen van zijn eigen lijst (`club_name_periods`) en de naam van elke wedstrijd tegen hem, allemaal vergeleken zonder hoofdletters, accenten en leestekens (`normaliseClubName`).
    Een seizoen onder een oude naam telt dus mee, en "P.E.C. Zwolle" is "PEC Zwolle".
  - **Geen kaart:** zonder seizoen waarin allebei in de stand staan is er geen kaart en geen item in de balk.
  - **De schakelaar:** de kaart negeert hem en zegt het met de laatste regel "Alleen de Eredivisie".
  - **Toegankelijkheid:** een tabel met bijschrift dat de club noemt, kolomkoppen met `scope` en een rijkop per seizoen; geen grafiek.
- **Waarom:** wie een club bekijkt, wil weten hoe de club het deed in de jaren dat we elkaar troffen, en een tabel is genoeg voor een paar tientallen seizoenen.
  De namen van de wedstrijden erbij nemen vangt een naam die in de stand anders is geschreven dan in `club_names`: de importer legt de namen in de stand niet vast aan een club.
- **Alternatieven:** een grafiek met twee lijnen (meer ontwerp, weinig extra); een rij onder Verloop sinds 1990; het lopende seizoen met "nu" erbij (zijn stand is nog niet af).
- **Later:** vult _Onze eindplek per seizoen staat als lijn op Wedstrijden_ (6 november 2026) aan: de vraag die `finalPlacesOf` voor de club van de pagina kon stellen, wordt hier alleen voor onze eigen plek gebruikt; de plek van de club komt uit `listStandingsPlaces`.
- **Later:** zie _Een seizoen in de Eerste divisie staat in een eigen band onder de 18, met een gestippelde lijn_ (19 november 2026): de tabel schrijft de competitie bij de plek van een seizoen buiten de Eredivisie.

## Late doelpunten en doelpunten in blessuretijd staan onder Doelpunten per kwartier

- **Datum:** 6 november 2026
- **Besluit:** twee regels onder de tabel van de kaart Doelpunten per kwartier: "Na de 80e minuut" en "In blessuretijd", voor ons en tegen ons, volgens de schakelaar (#783).
  - **Telling:** `lateGoalsOf` in `src/matches.ts` telt in dezelfde wedstrijden als de kaart zelf (gespeeld, met bekende doelpunten, de competitie en bij Alle wedstrijden de beker).
    Na de 80e minuut is vanaf minuut 81: 80 telt niet, 81 wel, en 90+3 en een doelpunt in de verlenging ook.
    In blessuretijd is een doelpunt met toegevoegde tijd: 45+1, 90+3 en 105+1.
    Een doelpunt zonder toegevoegde tijd telt alleen voor zijn minuut, want Wikipedia noemt die niet altijd, en de kaart zegt niet dat de blessuretijd volledig is.
    90+3 telt in beide regels.
    Een doelpunt telt voor de club die ervan profiteert (`ours`), en minuut 0 telt niet.
  - **Verlenging:** de tabel laat de verlenging weg en de twee regels niet.
    De zin onder de kaart zegt dat nu: "Doelpunten in de verlenging tellen niet mee in de tabel, wel in de twee regels erboven."
  - **Weergave:** twee regels gewone tekst, in die volgorde, met 0 als er geen doelpunt is ("Na de 80e minuut: 0 voor, 0 tegen").
    De tabel en de diagrammen veranderen niet.
- **Waarom:** de gegevens staan er al, en een extra kaart voor twee getallen zou de pagina drukker maken.
  80 is de grens die supporters "laat" noemen.
- **Alternatieven:** een eigen kaart.
  Een lijst van de late winnende doelpunten (groter, een ander issue).
  De grens bij de 85e minuut.
- **Later:** dit vult _De kaart Doelpunten per kwartier telt de doelpunten van de wedstrijden met bekende minuten_ (`redactie.md`) aan: de blessuretijd (`stoppage_minutes`) doet voor de kwartieren nog niet mee, maar telt wel in de regel "In blessuretijd", en de verlenging blijft buiten de tabel maar telt in de twee regels.
- **Later:** sinds 30 november 2026 staan de twee regels als twee zinnen in één alinea, en de zin over de verlenging zegt "de twee zinnen erboven" (#1766); zie _Losse zinnen aan het eind van een kaart zijn één alinea_ in `redactie.md`.
- **Later:** zie _Een wedstrijd telt in Doelpunten per kwartier pas als van elk doelpunt de minuut bekend is_ in `redactie.md` (30 november 2026): de twee regels tellen in dezelfde wedstrijden als de kaart, dus alleen met elke minuut bekend.

## Een tabel die een grafiek herhaalt, staat in een Disclosure

- **Datum:** 6 november 2026
- **Besluit:** staat bij een grafiek een tabel met dezelfde gegevens, per wedstrijd of per seizoen, dan staat die tabel in een `Disclosure`.
  De grafiek en de samenvatting blijven zichtbaar.
  Dit geldt voor Toeschouwers (#808) en Onze plek door de jaren (Plek per seizoen, op verzoek van de projecteigenaar in dezelfde pull request); andere kaarten volgen in eigen issues.
  De opmerkingen over afgetrokken punten blijven buiten de Disclosure, en de links naar de seizoenen staan ook dicht in de pagina.
- **Waarom:** de tabel is lang en de kaart wordt rustiger zonder.
  Bezoekers met een schermlezer houden de tabel, want de samenvatting van een Disclosure is bereikbaar met het toetsenbord.
  Het is dezelfde keuze als bij Verloop van het seizoen.
- **Alternatieven:** de tabel laten staan; de tabel schrappen (verliest de cijfers per wedstrijd).
- **Later:** vult _Onze eindplek per seizoen staat als lijn op Wedstrijden_ (6 november 2026) aan: de tabel voor een schermlezer staat nu in een Disclosure, dicht bij het laden.

## De kaart met toeschouwers op de pagina van een club telt alleen thuiswedstrijden

- **Datum:** 6 november 2026
- **Besluit:** "Toeschouwers tegen <club>" (#778) toont de thuiswedstrijden tegen de club, als eigen kaart en niet in de grafiek Verloop sinds 1990.
  Het is een staaf per wedstrijd, van het eerste seizoen naar het laatste, met het gemiddelde en het hoogste aantal (met het seizoen), en de tabel met het aantal per wedstrijd staat in een `Disclosure`.
  De kaart telt zoals de kaart op Cijfers (`attendanceOf`), volgt de schakelaar, en staat na "De plek van … en de onze" en vóór "Doelpuntenmakers tegen …".
  Zonder bekend aantal bij een thuiswedstrijd is er geen kaart.
- **Waarom:** het aantal bij een uitwedstrijd hoort bij het stadion van de ander.
  Een eigen kaart houdt de grafiek van het verloop eenvoudig.
  De tabel herhaalt de grafiek, dus ze staat in een Disclosure (zie _Een tabel die een grafiek herhaalt, staat in een Disclosure_).
- **Nadeel:** de kaart volgt de schakelaar, dus ze verdwijnt met de keuze Eredivisie bij een club waarvan alleen de bekerwedstrijden een bekend aantal hebben.
- **Alternatieven:** ook uitwedstrijden (zegt iets anders).
  Een regel in Verloop sinds 1990.
- **Later:** dit past bij _Een kaart die een telling van meer wedstrijden is, staat op Cijfers, en de schakelaar staat bovenaan de hoofdkolom_ met een uitzondering: de kaart telt de wedstrijden tegen één club en hoort daarom bij die club.

## De kaart met podcasts toont de afleveringen van de laatste 8 dagen

- **Datum:** 7 november 2026
- **Besluit:** de kaart met podcasts (`EpisodesCard`) toont alleen afleveringen van de laatste 8 dagen, gerekend vanaf nu, tot het aantal van `itemsPerCard`.
  Een aflevering van precies 8 dagen oud staat er nog in.
  Zonder afleveringen staat er "We hebben de laatste 8 dagen geen podcastafleveringen gevonden." en blijft de link "Alle podcasts".
- **Waarom:** de projecteigenaar wil op de homepage en bij het nieuws alleen verse afleveringen zien.
  Een aflevering van weken oud is geen nieuws meer.
  8 dagen dekt een wekelijkse podcast.
- **Alternatieven:** altijd de vijf nieuwste tonen (zoals eerder).
  Een venster van 7 dagen (mist een wekelijkse aflevering die iets later komt).
- **Later:** dit vervangt het deel van _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026) en van _Het blok op de homepage staat in de zijbalk onder het forum_ in `docs/beslissingen/importer.md` (24 oktober 2026) dat zegt dat de kaart de nieuwste afleveringen toont zonder grens in de tijd.

## De kaart Resultaten per hoofdtrainer zegt achter de naam hoeveel wedstrijden en hoeveel punten per wedstrijd

- **Datum:** 7 november 2026
- **Besluit:** achter de naam van elke hoofdtrainer op Cijfers staat de regel van `PlayerName`: "34 wedstrijden, 1,85 punten per wedstrijd" (bij één wedstrijd "1 wedstrijd", bij precies 1,00 "punt"), met de periode eronder zoals nu (#812).
  De kolommen G en P van de tabel blijven; de regel is er voor wie de naam leest zonder de tabel te volgen.
- **Waarom:** de projecteigenaar wilde de aantallen bij de naam, en het is de eerste plek die de regel van `PlayerName` gebruikt.
- **Alternatieven:** de regel in de plaats van de periode (dan mist de periode); de kolommen weghalen (de tabel wordt minder te vergelijken).
- **Later:** de regel achter de naam is weer weg (#1275): dezelfde getallen staan al in de kolommen Gespeeld en Punten per wedstrijd, dus de regel was dubbel, en een schermlezer las ze twee keer.

## De doelpuntenmakers op Spelers tonen D/W waar de wedstrijden van elke speler bekend zijn

- **Datum:** 7 november 2026
- **Besluit:** de kaart Doelpuntenmakers op Spelers krijgt een kolom D/W, de doelpunten per wedstrijd van elke speler, alleen als voor elke speler in de lijst vaststaat hoeveel wedstrijden hij speelde en de cijfers kloppen (#819).
  Anders heeft de kaart geen D/W, ook geen streepje en geen uitleg.
  - **Alles of niets per kaart:** `goalsPerMatchOf` in `src/goals-per-match.ts` is een functie zonder database en zonder verzoek.
    Ze geeft de waarden of niets, en de kaart toont de kolom alleen als ze waarden geeft.
  - **De regel:** de kolom is er als aan drie dingen is voldaan.
    1: elke gespeelde wedstrijd die de kaart telt, is een wedstrijd van de Eredivisie of de KNVB Beker, want de selectietabel heeft alleen daar cijfers voor.
    Bij de keuze Eredivisie is dat altijd zo; bij Alle wedstrijden niet in een seizoen met een gespeelde wedstrijd van de play-offs of van Europa.
    2: elke speler in de lijst heeft minstens één optreden in de competities die de kaart telt.
    3: voor elke speler zijn de doelpunten in `player_season_stats`, in die competities, gelijk aan de doelpunten van de kaart.
    Een speler met een doelpunt dat niet aan een speler van de selectie hangt (`playerId`), heeft geen cijfers, dus dan is er ook geen kolom.
    Heeft een persoon meer spelers (titels), dan tellen hun cijfers samen, zoals de kaart een persoon één keer telt.
  - **De waarde:** de doelpunten van de kaart gedeeld door de optredens, ook als invaller, in de competities die de kaart telt, met een decimale komma en twee decimalen ("0,50"), afgerond zoals `perMatch` in `MatchViews.tsx`.
  - **Alleen de lijsten van een seizoen:** de kaart Doelpuntenmakers op Spelers, voor het gekozen seizoen en de gekozen competitie.
    De top 5 op Cijfers is er niet meer (#774).
    Niet Alle tijden: daar zijn de wedstrijden van bijna elk seizoen sinds 2010/11 onbekend, dus het getal zou onwaar of onvolledig zijn.
    Niet de kaart op de pagina van een club: dat zijn doelpunten tegen één club, en de wedstrijden tegen die club kennen we niet.
  - **Een rij per speler:** een kaart met D/W heeft voor elke speler een eigen rij met de plaats, de naam, de doelpunten (met de staaf) en D/W.
    Spelers met evenveel doelpunten houden dezelfde plaats, en het plaatsnummer staat bij elke rij.
    De pagina Spelers had al een rij per speler, dus daar verandert alleen de kolom; het component splitst een gedeelde rij als de kolom aanstaat (`showGoalsPerMatch`).
  - **De cijfers:** het aantal wedstrijden komt alleen uit de selectietabel van de Nederlandse Wikipedia (`player_season_stats`, via `listSeasonPlayerStats` en `getSeasonPlayerStats` in `src/season-player-stats.ts`, vijf minuten bewaard).
    Ze zijn er voor 2005/06 en 2023/24 en niet voor de seizoenen ertussen, dus de kolom staat er nu voor die seizoenen.
    Lukt het lezen niet, dan staat de kaart zonder de kolom en schrijft de site de reden in het logboek.
  - **De verzonnen gegevens:** het verzonnen seizoen van de seed heeft optredens voor de spelers die scoorden (`madeUpPlayerStats`), en een gespeelde wedstrijd van de play-offs.
    Zo heeft `/spelers?competitie=eredivisie` de kolom en `/spelers` (alle wedstrijden) niet, en de pagina van het seizoen daarvoor, uit de controle, heeft geen cijfers.
- **Waarom:** de projecteigenaar wilde de doelpunten per wedstrijd van een speler, samen met de punten per wedstrijd van een hoofdtrainer (#812).
  Een lijst met gaten nodigt uit tot vergelijken op ongelijke gegevens, en een onwaar getal is erger dan geen getal.
  Twee spelers kunnen niet één D/W delen, dus een kolom vraagt een rij per speler.
- **Alternatieven:** per speler een streepje waar het onbekend is.
  Alle tijden alleen over de seizoenen met cijfers ("sinds 2023/24", met twee beginjaren op één kaart).
  Een regel achter de naam, zoals bij de hoofdtrainers in #812, die de gedeelde rijen laat staan.
- **Later:** dit vervangt voor kaarten met D/W het besluit van 4 november 2026 dat spelers met evenveel doelpunten één rij delen (_Spelers met evenveel doelpunten delen één rij in de korte tabel met doelpuntenmakers_).

## Geen frames en geen vensters met een opener: `frame-ancestors 'none'`, `X-Frame-Options: DENY` en COOP `same-origin`

- **Datum:** 6 november 2026
- **Besluit:** de proxy zet drie headers op elk antwoord, op productie en acceptatie: `frame-ancestors 'none'` in de CSP, `X-Frame-Options: DENY` en `Cross-Origin-Opener-Policy: same-origin` (#801).
  Dat geldt voor pagina's, bestanden onder `/_next`, de 404, de feeds en het beheer.
  `frame-src 'self'`, de rest van de CSP en `'unsafe-inline'` blijven zoals ze zijn.
- **Waarom:** het beheer heeft een inlog, en een pagina die in een frame van een andere site kan staan, kan voor clickjacking dienen.
  `same-origin` voor COOP scheidt onze pagina's van vensters van andere sites.
  De site toont zelf geen frames en opent geen vensters, dus niets breekt (gecontroleerd met `git grep`).
  Het Lighthouse-rapport van 6 november 2026 meldde beide ontbrekende headers.
- **Gemeten:** `src/proxy.test.ts` en de rooktest controleren de drie op een pagina, een bestand onder `/_next`, de 404 en een pagina van het beheer.
- **Alternatieven:** alleen voor `/beheer` (verworpen: eenvoudiger en veiliger voor alles, niets frameet ons).
  `X-Frame-Options: SAMEORIGIN` (verworpen: we framen onszelf niet).
  Headers via `.htaccess` of `next.config.ts` (verworpen: de headers staan al in de proxy en blijven op één plek).
- **Let op:** niet in dit besluit: `Strict-Transport-Security`, want HTTPS en zijn headers zijn van de host.

## Eerst meten, bestanden zonder hash een korte cache, pagina's niets voor tussenstations

- **Datum:** 7 november 2026
- **Besluit:** de antwoordtijd is gemeten vanuit Nederland (zie `docs/prestaties.md`, onder _Waar de antwoordtijd zit_) en bijna alles daarvan is afstand en host: een pagina komt 10 tot 15 ms later dan een bestand van dezelfde host, de eerste byte is 36 tot 54 ms, en het tellen van bezoeken kost niets merkbaars, want het gebeurt na het antwoord (#799).
  Daarom is er niets aan de pagina's veranderd.
  - **Bestanden zonder hash:** de bestanden in `public/` krijgen via `headers` in `next.config.ts` een korte cache: de pictogrammen en het plaatje voor gedeelde links een dag (`public, max-age=86400`), `theme.js` een uur (`public, max-age=3600`).
    `src/cache-headers.ts` heeft de lijst en een test eist een regel voor elk bestand in `public/`.
  - **Wat al goed was:** `/_next/static`, met de scripts, de stijlen en de lettertypes, heeft `public, max-age=31536000, immutable` van Next.js.
    Dat blijft zoals het is.
  - **Pagina's:** geen `s-maxage`, `stale-while-revalidate` of `public`.
    De beheerpagina's houden `no-store` van de proxy.
    De rooktest controleert beide, en dat `/_next/static` een jaar en `immutable` houdt.
- **Waarom:** een cache vóór de site laat de proxy niet draaien, dus bezoeken tellen niet meer (`/beheer/bezoek` klopt dan niet), we weten niet of de host zo'n cache heeft, en nieuws moet snel op de site staan.
  De 800 ms van het rapport was afstand vanuit de VS.
  Een bestand zonder hash kan onder hetzelfde adres veranderen, dus het krijgt geen jaar en geen `immutable`.
  `theme.js` blokkeert het tekenen: met `max-age=0` wacht elke pagina op de vraag of het bestand veranderd is.
- **Alternatieven:** een korte `s-maxage` (onderschat het aantal bezoeken, en helpt alleen met een cache die we niet kennen); de pagina's statisch maken (de koppen komen uit de database en ISR en `'use cache'` vielen eerder af); de cache van de bestanden in de proxy zetten, zoals de beveiligingsheaders (die zijn een besluit per verzoek, dit is een vaste lijst per pad, en `headers` in `next.config.ts` is wat Next.js daarvoor biedt); een jaar en `immutable` voor `theme.js` en de pictogrammen (een wijziging bereikt een bezoeker dan een jaar niet).
- **Later:** dit raakt _Geen frames en geen vensters met een opener: `frame-ancestors 'none'`, `X-Frame-Options: DENY` en COOP `same-origin`_ (6 november 2026) niet: die headers blijven in de proxy.
  De cache van bestanden staat in `next.config.ts`, omdat het een lijst per pad is.

## De bouw weet welke browsers we ondersteunen: een `browserslist` gelijk aan Baseline 'widely available'

- **Datum:** 7 november 2026
- **Besluit:** `apps/site/package.json` heeft een `browserslist` met de oudste versies van de vier browsers die op 7 november 2026 in Baseline 'widely available' vallen: Chrome en Edge 124, Firefox 125 en Safari en iOS Safari 17.4 (#802).
  Het ontwerpsysteem zegt in `package.json` dat alleen zijn CSS bijwerkingen heeft (`"sideEffects": ["**/*.css"]`), zodat een pagina de code van onderdelen die ze niet gebruikt, niet laadt.
  - **De grens:** een functie is 'widely available' als alle grote browsers haar minstens 30 maanden hebben, dus de oudste versies zijn die van 30 maanden geleden: van vóór 7 mei 2024.
    Dat zijn Chrome 124 (16 april 2024), Edge 124 (18 april 2024), Firefox 125 (16 april 2024) en Safari 17.4 (5 maart 2024); de volgende versies kwamen op 13 en 14 mei 2024, dus die vallen er niet in.
    Op een andere dag schuift de lijst op: wie hem verandert, rekent opnieuw vanaf die dag en past de test `src/browserslist.test.ts` aan.
  - **Geen bewaking:** de lijst is de opdracht aan de bouw om weg te laten wat die browsers niet nodig hebben.
    De linters bewaken nog altijd wat we schrijven (zie _Alleen Baseline 'widely available', bewaakt door linters_ in `werkruimte.md`).
  - **Wat de lijst opbrengt:** bijna niets.
    Next.js zet zijn eigen polyfills (`Array.prototype.at`, `flat`, `Object.hasOwn` en vier andere, 1,4 KiB) altijd in het hoofdbestand, ook met een lijst die ze niet nodig heeft; met `chrome >= 60` blijft hij gelijk en wordt de rest een KiB groter.
    De 13 KiB aan "verouderde JavaScript" in het rapport van Lighthouse is zijn schatting voor het bestand van `react-dom` waarin die regels staan; de regels zelf zijn 1,4 KiB.
  - **De meting met de analyse van Next.js:** `@next/bundle-analyzer` werkt alleen met webpack, en de site bouwt met Turbopack, dus de meting gebruikt `next experimental-analyze --output`, dat in Next.js zit en niets toevoegt.
    De homepage laadt 153,9 KiB JavaScript (gecomprimeerd, in een lokale build).
    Daarvan is 134,2 KiB van React en Next.js: `react-dom` 71,1 KiB (het grootste stuk), de client van Next.js 37,2 KiB, de hulpcode van Next.js 8,8 KiB, de server-aanroepen 9,3 KiB, de uitvoeromgeving 5,0 KiB en de foutpagina 2,8 KiB.
    Onze eigen code is 18,5 KiB: de navigatie en de themaknop 10,6 KiB, de kaart met het deelplaatje en de aanwijzer van de staafjes 5,2 KiB, en de rest 2,7 KiB.
  - **Wat de pagina's laadden:** elk bestand van het ontwerpsysteem dat `'use client'` heeft, stond in de lijst van elke pagina, omdat `index.ts` alles opnieuw exporteert en de bouw niet weet dat de rest zonder bijwerkingen is.
    Met `sideEffects` weet hij dat, en de homepage laadt nu 5,3 KiB minder (van 159,2 naar 153,9 KiB, 3,3%).
- **Waarom:** zonder lijst neemt Next.js de standaard (Chrome 111, Safari 16.4), die ruimer is dan ons beleid.
  De projecteigenaar koos voor dezelfde grens als het beleid.
- **Geen 25% minder:** het issue vroeg minstens 25% minder JavaScript op de homepage, en dat is niet haalbaar.
  De projecteigenaar koos op 7 november 2026 voor het criterium dat de `browserslist` en `sideEffects` gedaan en gemeten zijn, dat de oorzaak van het gewicht in de pull request en in `docs/prestaties.md` staat, en dat TBT onder 50 ms blijft (nu 2 ms).
  Er worden geen onderdelen omgebouwd.
  Ook zonder een enkel eigen onderdeel is de bodem 134,2 KiB, 16% minder dan de 159,2 KiB van de meting vooraf, want 134,2 KiB is `react-dom` en de client van Next.js.
- **Meting vooraf en achteraf** (Lighthouse 13.6.0, de opdracht van `docs/prestaties.md` op een lokale build, mediaan van drie runs): JavaScript 159,2 KiB na 153,9 KiB, TBT 2 ms voor en na, prestaties 100, CLS 0,000.
  De waarde van de homepage in `.github/lighthouse.json` gaat 5,3 KiB omlaag, van 151,8 naar 146,5 KiB.
- **Alternatieven:** de standaard van Next.js houden (de meeste polyfills blijven niet door deze lijst maar door Next.js zelf); een lijst met een vaste grens zoals de laatste twee versies (een ander beleid dan we besloten); de themaknop, de navigatie en `PullToRefresh` omzetten naar servercomponenten of ze later laden (geeft hooguit 10 KiB, en verandert het gedrag of de toegankelijkheid van onderdelen die elke bezoeker gebruikt).
- **Later:** dit vervangt het deel van _Alleen Baseline 'widely available', bewaakt door linters_ in `werkruimte.md` (21 oktober 2026) dat een `browserslist` verwerpt.

## De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt

- **Datum:** 7 november 2026
- **Besluit:** het adres heeft altijd het seizoen, ook voor het lopende seizoen, en de datum van de wedstrijd en de `slug` van de tegenstander, zoals `/wedstrijden/2026-27/2026-11-01-fc-twente` (#831).
  De pagina bestaat als het verslag de status `klaar` heeft en de regels van `@fansite/shared/match-report` geen fout geven.
  In elk ander geval is het adres "niet gevonden".
  De regel van een wedstrijd op Wedstrijden is alleen een link als de pagina bestaat.
- **Waarom:** een wedstrijd zonder verslag heeft niets te melden dat Wedstrijden niet al zegt, en een pagina die half klopt is erger dan geen pagina.
  Datum en club blijven leesbaar in een adres en botsen niet met `/wedstrijden/<seizoen>`.
- **Alternatieven:** het nummer van de wedstrijd in het adres (niet te lezen en niet te raden); een pagina voor elke gespeelde wedstrijd (dat zijn er honderden die leeg zouden zijn).
- **Keuzes bij het bouwen** (7 november 2026):
  - **Wat de pagina controleert:** `getPublicReports` leest de verslagen van een seizoen met status `klaar` en laat de regels over elk verslag lopen.
    Een verslag dat sinds het opslaan niet meer klopt, bijvoorbeeld omdat de import de uitslag veranderde, heeft geen pagina en geen link, en staat niet in de sitemap.
    De lezingen worden net als de wedstrijden bewaard: vijf minuten voor het lopende seizoen, een uur voor een seizoen dat voorbij is.
  - **De link:** de regel krijgt de link "Het verslag", met de clubs in de verborgen tekst, als laatste regel van de wedstrijd (`Match` heeft daarvoor `reportHref`).
    De sleutel is de competitie met de ronde, want dat is één wedstrijd in een seizoen.
    De scheidsrechter en het aantal toeschouwers staan nog steeds niet in de regel (#416).
  - **De onderdelen:** het ontwerpsysteem krijgt `MatchHeader` (de clubs met de uitslag en de feiten), `MatchTimeline` (het verloop) en `MatchLineup` (de opstelling van één team).
    Ze nemen gewone gegevens en schrijven alles in woorden: de naam van de gebeurtenis ("Gele kaart", "Doelpunt uit een strafschop", "Wissel"), de minuut voor een schermlezer ("Minuut 45 plus 2") en wat een speler overkwam in een zin.
    Een kleur of een teken is nergens het enige teken.
  - **Een eigen doelpunt** heeft in het verloop het team van de speler die het maakte, zodat de regel zegt wiens speler het was; de uitslag telt het voor het andere team.
  - **De wissels bij de speler:** wie eruit gaat heeft "Gewisseld in de 61e minuut, vervangen door Jansen" en wie erin komt "Ingevallen in de 61e minuut voor Jansen".
    Het issue gaf "Gewisseld in de 61e minuut voor Jansen" als voorbeeld, maar die zin kan twee kanten op.
  - **De naam van een speler van ons** komt uit de persoon (voornaam en achternaam) of, zonder persoon, uit de zoekterm van de speler als achternaam.
    Een speler van de tegenstander is één naam in het gewone gewicht: we raden de delen niet.
  - **De tegenstander die niet af is** (`opponent_complete` uit) heeft in plaats van een opstelling één zin: "De opstelling van <club> hebben we niet."
    Wat we van hem hebben, zoals zijn doelpunten, staat wel in het verloop.
  - **De bron:** de pagina noemt in de zijbalk de eigen administratie (met de bron van het verslag erachter) en de bestaande vermelding van de Nederlandse Wikipedia, voor de uitslag, de aftrap en de doelpunten die Wikipedia ook heeft.
- **Later:** zie _De formatie staat op de pagina van de wedstrijd bij het team_ (7 november 2026): onder de naam van een team staat nu ook zijn formatie, als er een is.
- **Later:** zie _De wedstrijdpagina is optie B, "Het veld"_ en _De verlenging en de strafschoppenserie komen uit de wedstrijd, de schoten uit het verslag_ (7 november 2026): de pagina is opnieuw opgebouwd met het veld, de wissels, het verloop in helften en de strafschoppenserie, en de opstelling staat niet meer in lijsten per team (`MatchLineup`) maar op het veld, met de lijsten in een Disclosure.
- **Later:** zie _Een wissel is één regel met één pictogram: "A voor B"_, _De minuut in het verloop staat in een pil: gevuld voor sc Heerenveen, open voor de tegenstander_ en _Het verloop verdeelt de gebeurtenissen over de helften, en de kop krijgt de doelpuntenmakers per club_ in `designsysteem.md` (7 november 2026): `MatchTimeline` heeft twee helften en een verlenging, één regel per gebeurtenis zonder het woord naast een pictogram dat hetzelfde zegt, en de minuut in een pil; de naam van het team staat alleen nog in de verborgen tekst, en "Doelpunt uit een strafschop" is nu "Doelpunt (strafschop)".
  `MatchHeader` heeft een pil met de uitkomst en de doelpuntenmakers per club.
  De regel onder de uitslag is nu één zin met een tussenstand erbij, zoals "Na verlenging (na 90 minuten 1–1)".
- **Later:** zie _De pagina bestaat ook voor een verslag dat nog niet klaar is, met de melding "We vullen dit verslag nog in"_ (7 november 2026): de pagina bestaat ook voor een verslag dat `bezig` is of niet meer klopt, met een melding, `noindex` en zonder plek in de sitemap; alleen een wedstrijd zonder verslag heeft geen pagina.
- **Later:** zie _De kaart Wedstrijden op home toont de vorige ontmoeting, de vorm van de tegenstander en de scheidsrechter_ (9 november 2026): de scheidsrechter staat in de regel van de kaart Wedstrijden op home.
- **Later:** zie _Elke geplande wedstrijd heeft een pagina op het gewone adres, de Voorbeschouwing_ (16 november 2026): een wedstrijd die `scheduled` is, heeft de pagina ook zonder verslag, tot er uitslaggegevens zijn (zie _De Voorbeschouwing blijft op de pagina tot er uitslaggegevens zijn_).
- **Later:** zie _De regel met de clubs is de link naar de pagina van de wedstrijd_ (16 november 2026): de link is de regel met de twee clubs en de uitslag, niet meer een aparte regel met "Het verslag", "Voorbeschouwing" of "Live".
- **Later:** zie _Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom_ (30 november 2026): de bron staat niet meer in een zijbalk maar sluit de pagina af.

## De pagina bestaat ook voor een verslag dat nog niet klaar is, met de melding "We vullen dit verslag nog in"

- **Datum:** 7 november 2026
- **Besluit:** de pagina van een wedstrijd bestaat voor elke gespeelde wedstrijd waarvan een verslag is begonnen, ook als het niet klaar is (#857).
  Een wedstrijd zonder verslag houdt geen pagina en geen link, zoals nu.
  Wat in het verslag staat, tonen we zoals het is; wat ontbreekt, laten we weg zonder lege plekken of nullen.
  - **De melding** staat boven op de pagina, boven de kop: "We vullen dit verslag nog in."
    Daarachter staat een zin die zegt dat de opstelling, de wissels of de gebeurtenissen nog kunnen ontbreken of veranderen.
    Ze staat in tekst, niet alleen in kleur of een pictogram, en is geen `status` (de pagina laadt er al mee).
    Ze verdwijnt zodra het verslag klaar is.
  - **Wanneer een verslag niet klaar telt:** bij de status `bezig`, en bij een verslag dat `klaar` was maar de regels van het verslag niet meer volgt, bijvoorbeeld nadat de import de uitslag veranderde.
  - **Wedstrijden en Uitslagen linken** naar de pagina zodra die bestaat, met dezelfde link "Het verslag" als bij een klaar verslag.
  - **Zoekmachines:** de pagina van een verslag dat niet klaar is, heeft `noindex`, staat niet in de sitemap en heeft een beschrijving die niets beweert over wat ontbreekt: "Wat we tot nu toe hebben van het verslag van ...: de uitslag was ...".
    De titel is die van een klaar verslag, want de uitslag staat vast.
  - **De cijfers** van de spelers en van het seizoen (#832) tellen alleen klare verslagen, zoals nu.
  - **Het voorbeeld in het beheer** (#851) toont dezelfde melding zolang de status van het formulier Bezig is.
- **Waarom:** de projecteigenaar wil een wedstrijd al kunnen openen terwijl het verslag wordt ingevuld; de pagina laat zien wat er is en zegt dat de rest nog komt.
- **Alternatieven:** de pagina pas tonen bij een klaar verslag (zo was het); de melding alleen bij de status `bezig` (een verslag dat niet meer klopt heeft dan een pagina die iets stelt wat niet zeker is).
- **Keuzes bij het bouwen** (7 november 2026):
  - **De lezers:** `listReportedMatches` en `findReportedMatch` geven een verslag met elke status, met de status in `stored.report.status`, en `isCompleteReport` in `src/report-data.ts` beslist of het klaar is en klopt.
  - **De gegevens:** `MatchPageData` heeft `complete`, en `MatchPageHeader` zet de melding boven de kaart van de kop, voor de pagina en voor het voorbeeld.
    Een rugnummer dat twee keer staat in een verslag dat nog wordt ingevuld, staat één keer op het veld.
    De balk Wedstrijdverloop staat er bij een klaar verslag altijd, en bij een verslag dat nog wordt ingevuld alleen als de doelpunten van het verslag optellen tot de uitslag: zo'n verslag kan minder doelpunten hebben, en een balk met 0–0 boven een wedstrijd die 2–0 eindigde, zou iets onwaars zeggen.
  - **De controle in de browser:** `pnpm test:a11y` heeft een verzonnen verslag dat `bezig` is (`e2e/incomplete-report.ts`), dat de controles voor het eerste testen in de database zetten en daarna weghalen, omdat een verslag dat `bezig` is de links op andere pagina's verandert.
- **Later:** vervangt _De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt_ (7 november 2026) waar die zegt dat de pagina alleen voor een klaar verslag bestaat: het adres, de `slug` en de sitemap voor klare verslagen blijven.
- **Later:** zie _Een wedstrijd die nog wordt gespeeld heeft een pagina met "Live" en een knop voor het einde_ (8 november 2026): de pagina bestaat ook voor een wedstrijd die nog `scheduled` is, vanaf zijn dag.
  Zijn titel en beschrijving noemen dan geen stand, want die verandert; alleen de titel "... 2–1 ..." van een wedstrijd met een uitslag blijft zoals hij was.
- **Later:** zie _De regel met de clubs is de link naar de pagina van de wedstrijd_ (16 november 2026): de link is de regel met de twee clubs en de uitslag, niet meer een aparte regel met "Het verslag", "Voorbeschouwing" of "Live".

## Het voorbeeld van de wedstrijdpagina staat naast het formulier van het verslag

- **Datum:** 7 november 2026
- **Besluit:** het formulier van het verslag heeft een voorbeeld van de echte pagina ernaast, dat bij elke wijziging opnieuw wordt opgebouwd uit dezelfde onderdelen als de pagina (#851).
  Op een bureaublad staat het voorbeeld rechts (ongeveer 55 om 45) en blijft het staan bij het scrollen; op een telefoon zijn er twee tabs, Formulier en Voorbeeld.
  De gekozen tab wordt niet bewaard: de site bewaart geen keuzes van bezoekers, en wanneer dat verandert, is dat een beslissing van een eigen issue.
- **Waarom:** wie typt wil zien wat er uit komt zonder op te slaan.
- **Alternatieven:** een knop "Bekijk de pagina" die het verslag bewaart en de pagina opent (ook als het verslag nog niet klopt).
- **Keuzes bij het bouwen** (7 november 2026):
  - **Hetzelfde onderdeel als de pagina:** `ReportPreview` bouwt met `previewDataOf` (`src/beheer/report-preview.ts`) de gegevens van de pagina uit de waarden van het formulier en geeft ze aan `MatchPageView`, met `preview` aan.
    In een voorbeeld staan de koppen een niveau lager, is er geen `h1` en is geen kop een anker, omdat de pagina eromheen die al heeft.
  - **Een rij die nog niet af is, staat niet in het voorbeeld**: een doelpunt zonder minuut, een kaart zonder speler of een speler zonder rugnummer.
    Het voorbeeld toont wat klopt, en de fouten blijven bij het formulier, waar de regels van het verslag ze vinden.
    De stand en de balk tellen de doelpunten die erin staan.
    Een doelpuntenmaker die alleen met zijn naam is geschreven, staat in het verloop en in de kop, en niet op het veld.
  - **Het kader:** de regel in Verloop van het veld dat de beheerder het laatst veranderde, krijgt een kader (`highlighted` bij `MatchTimeline`).
    Het veld van een speler of van een knop geeft geen kader, en het kader blijft staan tot de volgende wijziging.
  - **De wedstrijd, niet het formulier:** de feiten, de verlenging, de stand na 90 minuten en de uitslag van een serie komen uit de wedstrijd (`previewMatchOf`).
    De strafschoppenserie staat er niet in: die komt met #852.
  - **Indeling:** `SideBySide` uit het ontwerpsysteem (zie _`SideBySide` zet twee delen van één taak naast elkaar_ in `designsysteem.md`).
    De tabs zijn een `SegmentedControl`, en wat niet getoond wordt, houdt `hidden`, zodat het formulier zijn waarden houdt.
    Een antwoord van de server, zoals een opslag met fouten of een rij die erbij komt, toont het formulier weer, in dezelfde render: de focus gaat naar een veld of naar de lijst met fouten, en een deel dat niet getoond wordt kan hem niet krijgen.
  - **Zonder JavaScript** heeft de pagina alleen het formulier, zoals nu: het voorbeeld en de tabs komen pas als de pagina in de browser leeft, en de pagina zegt dat niet.
  - **Alleen voorbeeld:** het voorbeeld bewaart niets en praat niet met de server.
    Het wacht even op de laatste toets (`useDeferredValue`), zodat typen nooit trager wordt.
    Het vak is geen `aria-live`: een schermlezer zou de hele pagina bij elke toets opnieuw lezen.
    Het is een gebied met een naam (de kop "Voorbeeld — Zo ziet de pagina eruit") dat met het toetsenbord te bereiken is.

## Het verslag is een eigen scherm bij de wedstrijd: `/beheer/wedstrijden/<nummer>/verslag`

- **Datum:** 7 november 2026
- **Besluit:** het verslag van een gespeelde wedstrijd vul je in op een scherm van zijn eigen, naast het formulier van de wedstrijd (#829).
  Het scherm heeft kopjes voor Gegevens (de bron, de status en of de tegenstander ook af is) en, voor sc Heerenveen en daarna voor de tegenstander, Opstelling en bank, Wissels, Doelpunten, Kaarten en Gemiste strafschoppen.
  De tegenstander is optioneel: "Is de kant van de tegenstander ook af?" zet `opponent_complete`.
  Een wedstrijd die niet bestaat of niet gespeeld is, geeft de pagina "niet gevonden".
  - **De lijst met wedstrijden** heeft een kolom Verslag met Leeg, Bezig, Klaar of Controleer, en een link naar het scherm; het formulier van de wedstrijd linkt er ook naartoe.
    Later: zie _De lijst met wedstrijden in het beheer heeft één link per regel, die volgt uit de staat_ (8 november 2026): de kolom heeft nu andere woorden en geen link meer.
  - **Rijen en knoppen:** elke lijst is een `InputTable` met een knop om een rij toe te voegen en een knop per rij om hem weg te halen, zodat het scherm zonder JavaScript werkt.
    Elk veld en elke knop noemt zijn rij ("Wissel 2, minuut"), en de eerste knop van het formulier is een verborgen "Opslaan", zodat Enter niets weghaalt.
  - **Een gebeurtenis wijst naar een speler met het nummer van zijn rij** in de lijst van zijn team (`3`), en een doelpunt wijst met het team en het nummer (`wij-3`), omdat de scorer van een eigen doelpunt bij het andere team staat.
    Haal je een speler weg, dan wissen de plekken die naar hem wezen en schuiven de nummers erachter op (`applyReportButton`).
    De keuzelijsten met spelers volgen de opstelling zoals ze getypt is: met JavaScript meteen, zonder JavaScript na elke knop en na elke keer opslaan.
  - **Een nieuw verslag** begint met elf lege rijen voor onze opstelling en met de doelpunten van de wedstrijd op naam, zodat de redacteur alleen hoeft te kiezen wie speelde.
    Een rij waar niets in staat, telt niet mee.
  - **Het veld Bron:** erboven staat in één zin wat erin hoort: de naam van wat je overtypt, nooit tekst van een verslag en geen hele tabellen van een site met statistieken.
- **Waarom:** het formulier van de wedstrijd gaat over de uitslag en de aftrap, het verslag is veel groter.
  Twee schermen houden beide klein, en een beheerder kan een wedstrijd opslaan zonder het verslag te raken.
- **Alternatieven:** alles in één formulier (honderd velden op één pagina, en elke kleine correctie bewaart ook het verslag).

## De doelpunten van een wedstrijd met een verslag bewerk je alleen in het verslag

- **Datum:** 7 november 2026
- **Besluit:** heeft een wedstrijd een verslag (in elke status), dan toont het formulier van de wedstrijd de doelpunten als tekst, zonder velden, met een link naar het verslag (#829).
  Het verslag schrijft de doelpunten naar `match_goals` en zet de markering `goals_edited`, met de vaste reden "Verslag van de wedstrijd".
  Er is geen veld voor een reden: een verslag in meerdere keren invullen kost dan bij elke keer een zin.
  - **Het formulier van de wedstrijd** laat de doelpunten dan zoals het verslag ze maakte, en slaat de aftrap en de uitslag op zoals altijd.
    Een wedstrijd met een verslag blijft gespeeld: de status veranderen kan pas als het verslag weg is.
  - **"Invoer weghalen"** zet de aftrap en de uitslag terug en laat de doelpunten en hun markering staan.
    Die haalt alleen "Verslag weghalen" weg.
  - **Wikipedia neemt de doelpunten over** (de afwijking die een beheerder beslist, of de import na zeven dagen): de doelpunten verliezen dan de speler van het verslag.
    Het verslag blijft, en de lijst zegt Controleer als het `klaar` was en niet meer klopt.
- **Waarom:** twee plekken om dezelfde doelpunten te bewerken maken verschillen die niemand ziet.
  De markering houdt de import van Wikipedia van de doelpunten af.
- **Alternatieven:** een reden bij elke keer opslaan (zoals de rest van het beheer), wat bij tientallen keren per seizoen vervelend is voor wat een gewone invoer is.
- **Later:** vult _De invoer van de redactie staat in de gewone tabellen, met een markering_ in `importer.md` aan: ook een verslag zet `goals_edited`, en de import houdt de spelers (`appearance_id`) van de doelpunten vast zolang de markering staat.
- **Later:** zie _Een wedstrijd die nog wordt gespeeld heeft een pagina met "Live" en een knop voor het einde_ (8 november 2026): een wedstrijd met een verslag is gespeeld, of wordt nog gespeeld (`scheduled`) en blijft dat tot de knop "Wedstrijd afgelopen" of de import hem een uitslag geeft; andere statussen kan het formulier nog niet zetten zolang het verslag er is.
- **Later:** zie _De doelpunten van een wedstrijd met een verslag zijn van het verslag_ in `importer.md` (11 november 2026): Wikipedia neemt de doelpunten van een wedstrijd met een verslag nooit meer over, niet door een beheerder en niet na zeven dagen.
  De startpagina van het beheer telt de verslagen die niet meer kloppen.

## Een speler kies je uit de selectie van het seizoen, of je voegt hem toe

- **Datum:** 7 november 2026
- **Besluit:** elke speler van sc Heerenveen in het verslag kies je uit een lijst met de selectie van het seizoen van de wedstrijd (rugnummer en naam), met de keuze Andere speler met een veld voor de naam (#829).
  Het rugnummer van de selectie is de standaard, maar het verslag heeft zijn eigen rugnummer, want het kan voor deze wedstrijd anders zijn.
  Een speler van de tegenstander is altijd een naam met een rugnummer.
  - **Bij opslaan** krijgt een speler die niet in de selectie staat een rij in `players` met bron `verslag`, of de rij die er al was met die naam (zonder hoofdletters te vergelijken).
    Dezelfde speler twee keer in een verslag geeft een fout bij de tweede rij, ook als de ene gekozen is en de andere met de naam is getypt.
  - **Bij een doelpunt zonder speler uit de lijst** vul je zijn naam in bij Andere naam.
    Zo blijft het doelpunt van Wikipedia staan met zijn naam, en past het verslag bij de uitslag, ook voor de tegenstander als zijn kant niet af is.
  - **Het zoekwoord** van een nieuwe speler (`search_term`) is zijn naam zonder de eerste naam, zoals de importer het maakt, maar zonder zijn lijst met voorvoegsels.
- **Waarom:** de selectie van Wikipedia loopt soms achter, en een verslag mag daar niet op wachten.
- **Alternatieven:** alleen de selectie (een verslag wacht dan op Wikipedia); elke speler als losse naam (dan kan het verslag geen cijfers per speler geven).
- **Later:** zie _De bank kiest uit wie niet in de basis staat_ (7 november 2026): een speler staat in het verslag één keer, in de basis of op de bank, en de keuzelijst van elke plek houdt daar rekening mee.
- **Later:** zie _Een rugnummer mag ontbreken_ in `hosting-en-data.md` (8 november 2026): een speler van de tegenstander is een naam, met of zonder rugnummer, en het rugnummer van een speler van ons mag leeg blijven zonder dat de selectie er een geeft.
- **Later:** zie _De selectie onthoudt één vorig rugnummer met de datum van de wissel_ (11 november 2026): het standaardnummer in de keuzelijst en bij het plakken hangt af van de dag van de wedstrijd.

## "Klaar" kan alleen zonder fouten, en een verslag dat later niet meer klopt, krijgt "Controleer"

- **Datum:** 7 november 2026
- **Besluit:** opslaan met status `bezig` kan altijd, als de gegevens zelf te bewaren zijn (#829).
  Opslaan met `klaar` doet alleen als de regels van #828 geen fout geven, en laat anders het verslag op `bezig` staan, met de fouten bij de velden en een melding bovenaan.
  Verandert de uitslag van Wikipedia daarna zo dat de doelpunten niet meer kloppen, dan blijft de status staan en toont de lijst Controleer en het scherm de fout, tot het is hersteld.
  - **Wat de gegevens zelf te bewaren maakt:** de database wil een minuut van 1 tot 120, blessuretijd van 1 tot 15 na minuut 45, 90, 105 of 120, een rugnummer van 1 tot 99 dat één keer in een team voorkomt, en een speler die één keer eruit en één keer erin gaat en elke soort kaart één keer krijgt.
    Een verslag dat daar niet aan voldoet, wordt niet bewaard, ook niet als `bezig`: de fout staat bij het veld en niets wordt opgeslagen.
    Voor het overige (een elftal van tien, een tweede aanvoerder, een assist van een speler die niet op het veld stond) bewaart het scherm het verslag als `bezig` en noemt de fouten.
  - **Controleer** wordt bij het lezen van de lijst en van het scherm uitgerekend uit de regels, en niet opgeslagen: de status in `match_reports` blijft `klaar`.
  - **Een opslag zonder verschil schrijft niets**, ook geen regel in het logboek en geen nieuwe tijd van `saved_at`.
    Het scherm vergelijkt het verslag met wat er staat (spelers, gebeurtenissen en doelpunten, met de plek van elke gebeurtenis).
  - **Waarschuwingen** (te veel wissels, een korte bank) staan bij hun lijst en houden niets tegen.
- **Waarom:** iemand moet een verslag kunnen onderbreken, en toch weet de lezer van de pagina (#831) alleen van een verslag dat klopt.
- **Alternatieven:** "klaar" ook met fouten laten opslaan en alleen waarschuwen (dan telt een verslag dat niet klopt mee in de cijfers); Controleer opslaan als status (een derde waarde die de import of een pagina moet bijhouden terwijl de regels het altijd kunnen uitrekenen).
- **Later:** zie _De kolom Verslag heeft gewone woorden_ (8 november 2026): de lijst zegt nu "Klopt niet" in plaats van Controleer.

## Het verslag weghalen zet de doelpunten terug

- **Datum:** 7 november 2026
- **Besluit:** "Verslag weghalen" haalt de rijen van het verslag weg en zet de doelpunten terug op wat Wikipedia zei voor de eerste invoer van de doelpunten, zoals het bestaande "Weghalen" van de invoer van een wedstrijd (#829).
  Het vraagt een reden, zoals elke weghaalactie, en schrijft `match.undo` in het logboek.
  - **Zonder markering** (Wikipedia had dezelfde doelpunten al overgenomen en de import had de markering gewist) blijven de doelpunten staan zoals ze zijn, zonder spelers.
  - **Een speler die voor het verslag aan `players` werd toegevoegd,** blijft in de selectie van het seizoen: hij kan in een ander verslag staan, en de selectie is geen werk van dit scherm.
  - **Een afwijking van Wikipedia over de doelpunten** die nog wachtte, vervalt, omdat de doelpunten weer volgen wat Wikipedia zegt.
- **Waarom:** een verslag dat je weghaalt moet geen stukken van zichzelf achterlaten die de pagina's als doelpunt blijven tonen.
- **Alternatieven:** de doelpunten van het verslag laten staan met de markering (de import blijft ze dan afhouden van Wikipedia, terwijl het verslag weg is).
- **Later:** zie _De reden bij een opslag of een besluit in het beheer is optioneel_ (12 november 2026): de reden bij het weghalen mag leeg.

## Plakken vult het formulier in, het bewaart niets

- **Datum:** 7 november 2026
- **Besluit:** op `/beheer/wedstrijden/<nummer>/verslag/plakken` plakt de beheerder een tekst en krijgt het formulier van het verslag terug met alles ingevuld en wat de site niet kon lezen gemarkeerd (#830).
  De ingang is de kaart "Tekst plakken" in de zijbalk van het scherm van het verslag.
  Wat er dan staat, bewaart hij met dezelfde knop en dezelfde controle als bij een verslag dat hij met de hand invulde (`submitReport`).
  Plakken schrijft niets: niet het verslag, niet de doelpunten, niet de selectie en niet het logboek, en de tekst wordt nergens bewaard.
- **Waarom:** één controle en één plek waar iets wordt bewaard, dus geen tweede manier om een fout verslag in de database te krijgen.
  Een fout in de tekst kost een correctie in het formulier, geen nieuwe tekst.
- **Alternatieven:** de tekst direct bewaren (de controle zou dan twee keer bestaan); alleen een voorbeeld tonen en de tekst bewaren zonder formulier (een kleine fout betekent alles opnieuw plakken).
- **Keuzes bij het bouwen** (7 november 2026):
  - **Eén actie voor het hele scherm:** `submitPaste` beantwoordt de twee posts van het scherm, de tekst en daarna het formulier van het verslag, en heeft daarvoor één `useActionState`.
    Met een tweede hook voor het formulier valt een post zonder JavaScript terug op het lege veld voor de tekst, omdat het antwoord dan bij een hook hoort die niet draait.
    De post van het formulier is `submitReport` van het scherm van het verslag, en zijn antwoord vervangt het formulier in dezelfde staat.
    Het werkt zonder JavaScript.
    De lijst "Niet gelezen" en de keuzes staan in een kaart boven het formulier die de focus krijgt, en elke twijfel staat ook als fout bij zijn veld, omdat de controle van het formulier "kies een speler" al zegt.
    Een fout in het veld voor de tekst of bij het vakje om te vervangen staat in een lijst van fouten die de focus krijgt, zoals bij het formulier.
  - **De waarden die het formulier krijgt:** de status is `bezig`, de bron blijft die van het verslag dat er al is, en de kant van de tegenstander staat op ja als de tekst elf spelers in zijn opstelling heeft.
    De controle van het formulier loopt over wat er staat, dus wat nog ontbreekt (zoals doelpunten die niet kloppen met de uitslag) staat meteen als fout bij het veld.

## Het formaat is een tekst met kopjes, een regel per speler of gebeurtenis, en zo weinig tekens als kan

- **Datum:** 7 november 2026
- **Besluit:** de tekst heeft kopjes, elk op een eigen regel, voor onze kant (`Opstelling`, `Bank`, `Wissels`, `Doelpunten`, `Kaarten`, `Strafschoppen`) en daarna `Tegenstander` met dezelfde kopjes (#830).
  Een kopje dat ontbreekt, is leeg, en hoofdletters en de volgorde van de kopjes doen er niet toe.
  Elke regel is een speler of een gebeurtenis:
  - `Opstelling` en `Bank`: `<rugnummer> <naam>`, en `(a)` achter de naam van de aanvoerder, zoals `4 Van Aken (a)`.
    Voor onze kant volstaat een rugnummer van de selectie van het seizoen.
  - `Wissels`: `<minuut> <in> voor <uit>`, zoals `61 12 voor 8` of `90+2 Smit voor Jansen`.
  - `Doelpunten`: `<minuut> <scorer>` met `assist <naam>`, `strafschop` of `eigen doelpunt` erachter (`penalty` blijft ook gelezen worden).
    Onder het kopje van een kant staan de doelpunten die die kant kreeg.
    Bij een eigen doelpunt is de naam een speler van de andere kant: `70 Jansen eigen doelpunt` onder onze kant is een eigen doelpunt van de tegenstander.
  - `Kaarten`: `<minuut> geel|geel-rood|rood <naam>`, zoals `34 geel Jansen`.
  - `Strafschoppen`: `<minuut> gemist|gestopt <naam>`.
  - Een naam mag een rugnummer zijn, en een regel die met `#` begint, is commentaar.
- **Waarom:** de beheerder typt dit uit een bron die hij naast zich heeft, en elk teken dat niet hoeft, kost een fout.
- **Keuzes bij het bouwen** (7 november 2026):
  - **De regels van de lezer:** `readPastedReport` neemt de tekst, de selectie en wat het verslag al als bron had, en geeft de waarden van het formulier, wat elke regel werd, de keuzes en de regels die niet te lezen waren.
    Het leest eerst alle spelers, want een wissel, kaart of doelpunt kan boven of onder hen staan.
  - **Een kopje boven de eerste regel ontbreekt:** een regel zonder kopje is "niet gelezen", want niets zegt waar hij bij hoort.
  - **Een speler van de bank is geen aanvoerder:** het formulier kent die keuze niet (de rol is basis, basis en aanvoerder, of bank), dus `(a)` bij de bank is "niet gelezen".
  - **Een doelpunt van de tegenstander zonder opstelling:** staat de opstelling van de tegenstander niet of niet af in de tekst (minder dan elf spelers), dan is de naam van zijn scorer genoeg en komt hij in het veld "Andere naam".
    Is zijn kant af, dan moet de scorer in zijn opstelling staan.
  - **Een eigen doelpunt:** de scorer wordt gezocht aan de andere kant dan het kopje waaronder de regel staat, en het formulier krijgt `eigen`.
  - **Grenzen:** de tekst is hoogstens 20.000 tekens en er worden hoogstens 500 regels gelezen; een naam heeft hoogstens 100 tekens.
    Een regel in de lijst "Niet gelezen" toont hoogstens 120 tekens.
    Alles wat de lezer terugschrijft is tekst; React schrijft het uit en er is geen opmaak.
- **Later:** zie _De formatie staat in een keuzelijst met Anders, en de regel "Formatie: 4-3-3" leest het plakscherm met dezelfde regel_ (7 november 2026): het formaat heeft een regel voor de formatie erbij.
- **Later:** zie _Een rugnummer mag ontbreken_ in `hosting-en-data.md` (8 november 2026): een regel onder `Opstelling` of `Bank` die niet met een getal begint, is een speler zonder rugnummer, zoals `Van Aken (a)`.
- **Later:** het woord achter een strafschop is `strafschop`; `penalty` blijft ook gelezen worden (zie _Een strafschop heet strafschop of str., nooit pen. of penalty_ in `redactie.md`, 8 november 2026).

## Een naam wordt eerst op rugnummer gezocht, dan op de naam, en een twijfel is een keuze, geen gok

- **Datum:** 7 november 2026
- **Besluit:** een speler van ons komt eerst via zijn rugnummer in de selectie van het seizoen, dan via de volledige naam, dan via de zoekterm (de achternaam, `search_term`, zonder hoofdletters en accenten) (#830).
  Is er niet precies één speler, dan staat hij in het formulier als "kies een speler", met de gevonden namen onder "Kies een speler" in de kaart boven het formulier.
  Een regel die niet te lezen is, komt in een lijst "Niet gelezen" met zijn regelnummer en de reden, en verandert niets.
  Er wordt nooit een speler aan de selectie toegevoegd zonder dat de beheerder dat zelf kiest.
- **Waarom:** precisie.
  Een speler die verkeerd wordt gekoppeld is erger dan een veld dat leeg blijft, want niemand ziet het.
- **Keuzes bij het bouwen** (7 november 2026):
  - **Rugnummer en naam samen:** staan er een rugnummer en een naam, dan telt het rugnummer als de naam bij die speler past: de hele naam, de achternaam, of hele woorden van zijn naam (`Joost` of `Aken` bij Joost van Aken).
    Een stuk van een woord telt niet: `Voskuilen` past niet bij een Vos.
    Past de naam bij een andere speler of bij niemand, dan zijn het twee spelers of een twijfel, en kiest de beheerder.
  - **Een speler die niet in de selectie staat:** het formulier krijgt "kies een speler" met de naam in het verborgen veld, dus "Andere speler" kiezen laat de naam zien.
    De beheerder voegt hem toe door dat te kiezen en op te slaan, zoals bij een verslag dat hij met de hand invulde; het scherm doet dat nooit zelf.
  - **Een verwijzing in een regel** (de speler van een wissel, kaart, strafschop, doelpunt of assist) zoekt in de opstelling en de bank van het verslag zelf: op rugnummer, dan op de naam, dan op de achternaam.
    Meer spelers is een keuze, geen speler is "niet gelezen" (bij de assist een keuze, want de rest van het doelpunt klopt).
  - **De achternaam van een speler uit de selectie** is zijn zoekterm; zonder zoekterm is het de laatste woorden van de naam vanaf het eerste woord in kleine letters (`van Aken`), en anders het laatste woord.

## Wie plakt, vervangt het hele verslag in het formulier, na een waarschuwing

- **Datum:** 7 november 2026
- **Besluit:** staat er al iets in het verslag, dan vraagt het scherm eerst of het vervangen mag, met wat er nu is (het aantal spelers, wissels, kaarten en strafschoppen) en een vakje dat de beheerder aanvinkt (#830).
  Het verslag in de database verandert pas bij opslaan.
- **Waarom:** een tekst die half in het formulier staat, is een verslag dat niemand heeft nagekeken.
  Eén bevestiging voor het plakken is minder werk dan een verslag dat per ongeluk uit het formulier verdwijnt.
- **Keuzes bij het bouwen** (7 november 2026):
  - **Zonder verslag** vraagt het scherm niets, ook al staan de doelpunten van Wikipedia in het formulier: die vervangt het plakken ook, en het verslag in de database verandert toch niet.
  - **Zonder JavaScript** is de bevestiging een vakje dat het scherm bij een fout aangevinkt laat staan, samen met de tekst.

## De kaarten Assists, Minuten en Alle spelers lezen alleen de verslagen, en zeggen hoeveel wedstrijden ze tellen

- **Datum:** 7 november 2026
- **Besluit:** `/spelers` krijgt drie kaarten met cijfers uit de verslagen van #828, die #493 vroeg (#832): de ranglijsten Assists en Minuten en de tabel Alle spelers.
  Ze tellen alleen de wedstrijden die een verslag met status `klaar` hebben, in de competities die de schakelaar van #406 kiest, en zeggen het onder de kaart: "Op basis van 12 van de 14 gespeelde wedstrijden."
  Hebben alle gespeelde wedstrijden een verslag, dan staat er "Op basis van alle 14 gespeelde wedstrijden."
  - **Een seizoen zonder verslag dat `klaar` is,** heeft de kaarten niet en geen zin erover; de balk "Op deze pagina:" heeft er dan ook geen links naar.
    Heeft het seizoen wel een verslag, maar niet in de gekozen competitie, dan blijven de kaarten staan met "Er is nog geen assist in de verslagen" en "Op basis van 0 van de 12 gespeelde wedstrijden", zodat de pagina niet verspringt als je de schakelaar omzet.
  - **Waar ze staan:** Alle spelers staat in de hoofdkolom onder de Selectie, want de tabel is breed.
    Assists en Minuten staan achteraan in de zijkolom, voor de bronvermelding.
    De balk noemt ze in die volgorde.
  - **De ranglijsten** hebben de top 5, met alle spelers die een plek delen, zoals de doelpuntenmakers: wie evenveel heeft, deelt de plek en de volgende plek wordt overgeslagen.
    Een speler zonder assists of zonder minuten staat er niet in, en bij gelijke aantallen telt de achternaam.
  - **De tabel** heeft een rij voor elke speler die in een verslag stond, dus ook een speler van de bank die niet inviel, met nullen.
    De volgorde is minuten en dan achternaam.
    De kolommen zijn G gespeeld (ook als invaller), B basis, I invallers, M minuten, D doelpunten, A assists, Y geel en R rood (**Later:** zie _De tabel Alle spelers begint met minuten, basis, gewisseld en ingevallen_ hieronder: de kolommen en hun volgorde zijn veranderd); een geel-rode kaart telt als een gele en een rode, en dat staat onder de tabel.
    De minuten zijn vet, want de lijst is erop gesorteerd.
  - **De letters** komen uit `tableColumns`, dat er zes bij krijgt (B, I, M, A, Y en R); A was gereserveerd voor deze tabel.
    G is al gelijk en gespeeld, dus de gele kaarten hebben Y.
  - **De bron:** onder elke kaart en onder het plaatje staat "Bron: eigen administratie".
    Daarmee loopt deze kaart vooruit op de bronvermelding van #831: zodra die er is, neemt de pagina die over.
  - **Een geel-rode kaart en een rode kaart** tellen als de kaarten die ze zijn; de minuten van een speler die eruit ging of werd weggestuurd, zijn die van `minutesPlayed` (zie _Minuten gespeeld tellen op de klok, in hele minuten_ in `hosting-en-data.md`).
- **Waarom:** de lezer moet weten hoe compleet een cijfer is, en een seizoen waarvan we de helft hebben, mag toch iets tonen.
  Zo kunnen oudere seizoenen later volgen zonder dat een kaart verandert.
- **Alternatieven:** alleen tonen als elke wedstrijd een verslag heeft (de kaart blijft dan maanden weg); stilzwijgend de cijfers van Wikipedia aanvullen (twee bronnen in één getal); een eigen letter voor geel en rood die op G en R lijkt (G is al twee woorden).
- **Later:** vervangt de kaarten die #493 vroeg, en vult _De cijfers van een speler staan in een eigen tabel, per seizoen en competitie_ in `importer.md` aan.

## De cijfers van Wikipedia blijven een controle op onze verslagen, en een verschil gaat naar het logboek

- **Datum:** 7 november 2026
- **Besluit:** de kaarten van #832 lezen `player_season_stats` niet, maar de doelpunten ervan worden vergeleken met die van de verslagen, en een verschil gaat in het logboek van het beheer (#832).
  Het is een regel `player.stats-differ` met de speler (`item_id`) en de tekst "Doelpunten Eredivisie 2026/27: verslagen 1, Wikipedia 2"; de pagina's tonen het niet.
  - **Wanneer:** op twee momenten waarop een verschil kan ontstaan (`logReportGoalDifferences` in `@fansite/db/match-reports`): als de importer nieuwe cijfers in de tabel van de selectie zet (zonder account, "de import"), en als de redactie een verslag met status `klaar` opslaat (met het account van de redacteur).
    Het logboek wordt alleen aangevuld en door geen code gelezen (een test bewaakt het), dus de functie kan niet zien wat er al staat: zonder gebeurtenis schrijft ze niets, en elke gebeurtenis schrijft een regel per speler die afwijkt.
  - **Alleen als het te vergelijken valt:** elke gespeelde wedstrijd van de competitie heeft een verslag dat `klaar` is.
    Mist een verslag, dan hebben de verslagen vanzelf minder doelpunten, en dat is geen nieuws.
    Een speler die de tabel niet heeft, telt daar 0 doelpunten.
  - **Een fout bij het schrijven** is bij de import een waarschuwing en stopt hem niet.
  - **De migratie** `0046_add_player_stats_differ_audit_action` zet de actie in de lijst van `audit_log.action`.
    Ze voegt alleen een waarde toe en kan opnieuw draaien.
- **Waarom:** de nieuwe bron wint omdat hij preciezer is, en de cijfers van Wikipedia zijn een controle op onze invoer.
  Een verschil is voor de redactie, niet voor de bezoeker.
- **Alternatieven:** het verschil op de pagina tonen (de bezoeker kan er niets mee); de vergelijking bij elke aanvraag van de pagina doen (een bezoeker laat de database schrijven); bij elke lezing van de importer schrijven en zelf bijhouden wat er al staat (het logboek wordt niet gelezen, dus elke run zou het herhalen); vergelijken ook als een verslag ontbreekt (een regel per speler die niets zegt).
- **Later:** sinds #974 gaat het verschil niet meer naar het logboek maar naar `player_stat_differences`, waar de redactie het beslist; zie _Een verschil in de cijfers van een speler staat in een eigen tabel_ in `importer.md` (9 november 2026).
  De vergelijking zelf, en wanneer een competitie te vergelijken valt, blijven zoals hier staat.

## De bank kiest uit wie niet in de basis staat

- **Datum:** 7 november 2026
- **Besluit:** een speler staat in het verslag óf in de basis óf op de bank, en de keuzelijsten van het scherm "Opstelling en bank" en "Wissels" houden daar rekening mee (#838).
  - **Een plek op de bank** toont de spelers van de selectie die niet in de basis staan, en een speler die al op de bank staat, is op een andere plek van de bank niet meer te kiezen.
  - **Een plek in de basis** toont de spelers die niet al in de basis staan, dus ook een speler van de bank.
    Kies je hem, dan wordt zijn plek op de bank leeg gemaakt.
    Een schermlezer hoort dat in een melding die niet te zien is (`role="status"`).
  - **De lijsten volgen de basis:** met JavaScript veranderen ze meteen als de basis of een rol verandert.
    Zonder JavaScript maakt de server ze opnieuw na elke knop en elke keer opslaan, en een speler die dan toch twee keer staat, geeft bij het opslaan een fout bij het veld ("Speler 3 staat al in het verslag, bij Speler 3").
  - **Bij een wissel** toont "Erin" alleen de spelers met de rol Bank, en "Eruit" iedereen die in het verslag staat: wie erin komt, zat op de bank.
    **Later:** zie _De lijst Erin zegt waarom hij leeg is_ (7 november 2026): staat er niemand op de bank, dan zegt het scherm dat bij het veld.
    **Later:** zie _De lijsten van het verslagformulier volgen de opstelling en staan op volgorde_ (10 november 2026): "Eruit" toont met JavaScript alleen wie op dat moment op het veld staat.
  - **De tegenstander** heeft geen keuzelijst, want zijn spelers zijn namen.
    Dezelfde naam twee keer in zijn verslag, ook met andere hoofdletters, geeft dezelfde fout.
  - **Het plakscherm** (#830) leest een speler die twee keer in de tekst staat één keer, en meldt de tweede regel als niet gelezen.
  - **De regels van #828** veranderen niet.
- **Waarom:** de lijst van een plek op de bank liet alle spelers van de selectie zien, ook die in de basis stonden, zodat de bank met een speler uit de basis gevuld kon worden.
  De regels vingen dat pas bij het opslaan op.
- **Alternatieven:** alleen bij het opslaan een fout geven (de beheerder ziet pas daar dat de lijst fout was); een aparte lijst voor de bank in plaats van een rol bij elke speler (een verslag met twee tabellen die elkaar moeten kennen, en een speler verplaatsen vraagt dan weghalen en opnieuw invullen).

## De lijst Erin zegt waarom hij leeg is

- **Datum:** 7 november 2026
- **Besluit:** de lijst "Erin" van een wissel toont altijd de spelers met de rol Bank van dat team, zoals ze nu in het formulier staan, en zegt bij het veld waarom hij leeg is als niemand op de bank staat (#856).
  Dat geldt voor sc Heerenveen en voor de tegenstander, met en zonder JavaScript, en ook als de bank net is ingevuld en het verslag nog niet is opgeslagen.
  - **Staat er geen bank**, dan heeft de keuzelijst de tekst "Niemand op de bank" in plaats van "Kies een speler", en staat boven de tabel van de wissels een tekst met een link.
    Hij zegt "Bij sc Heerenveen staat niemand met de rol Bank, dus de lijst Erin is leeg." en daarna "Zet eerst een speler op de bank, bij Opstelling en bank."
    De link gaat naar de kop van Opstelling en bank van dat team, die de focus krijgt.
    De zin staat er alleen als het team een wissel heeft: zonder wissel is er geen lijst om uit te leggen.
  - **De regels van #838** blijven: de bank toont geen spelers uit de basis, en een speler staat niet dubbel.
- **Waarom:** een nieuwe rij van de opstelling heeft de rol Basis, dus een speler die de beheerder bij "Opstelling en bank" invult maar op Basis laat staan, is geen speler van de bank.
  De lijst Erin was dan leeg zonder dat het scherm zei waarom.
  De zin staat bij het veld, want daar kijkt de beheerder naar.
- **Alternatieven:** de lijst Erin weer alle spelers laten tonen (dan kan een wissel iemand brengen die niet op de bank zat, en de regels vangen dat pas bij het opslaan op); de keuzelijst uitzetten als de bank leeg is (een uitgezet veld wordt niet meegestuurd, dus een eerder gekozen speler gaat verloren); de rol van een nieuwe rij standaard op Bank zetten (de eerste elf rijen zijn dan de basis en alleen de nieuwe rijen de bank, wat bij een tweede rij in de basis weer verkeerd is).
- **Later:** vult de vorige beslissing aan: bij een wissel toont "Erin" alleen de spelers met de rol Bank, en zegt zelf waarom hij leeg is.
- **Later:** zie _De lijsten van het verslagformulier volgen de opstelling en staan op volgorde_ (10 november 2026): een nieuwe rij van de opstelling heeft vanaf rij 12 de rol Bank, bij beide teams.

## De formatie staat in een keuzelijst met Anders, en de regel "Formatie: 4-3-3" leest het plakscherm met dezelfde regel

- **Datum:** 7 november 2026
- **Besluit:** bij de opstelling van elk team in het formulier van het verslag staat een keuzelijst voor de formatie, met "Geen formatie", de gebruikelijke formaties (`formationChoices`: 4-3-3, 4-4-2, 4-2-3-1, 3-5-2, 3-4-3, 4-1-4-1, 4-3-1-2, 4-4-1-1, 4-5-1, 5-3-2, 5-4-1 en 3-4-2-1) en "Anders" (#840).
  Bij "Anders" hoort een tekstveld voor een eigen formatie, dat met `formationProblem` wordt gecontroleerd.
  Het plakscherm leest een regel "Formatie: 4-3-3" onder het kopje van een team met dezelfde regel.
- **Waarom:** de lijst voorkomt tikfouten bij de formaties die bijna altijd voorkomen, en "Anders" houdt een eigen formatie mogelijk zonder een tweede regel.
- **Alternatieven:** alleen een tekstveld (elke tikfout is dan een fout); alleen de lijst (een formatie als 4-1-2-1-2 kan dan niet).
- **Keuzes bij het bouwen** (7 november 2026):
  - **Zonder JavaScript** staat het tekstveld er altijd, want de pagina kan het niet laten verschijnen; met JavaScript staat het er alleen bij de keuze "Anders" (`hidden`, pas als de pagina live is).
    Het veld telt alleen bij die keuze: bij een formatie uit de lijst, of zonder keuze, laat het formulier de tekst staan zonder hem te lezen.
  - **Een eigen formatie die eerder is opgeslagen** komt terug onder "Anders" met zijn tekst; een formatie uit de lijst komt terug als die keuze (`formationValueOf`).
  - **De fouten:** elk veld heeft zijn eigen fout, met het team in de zin: `formatie-wij` voor een keuze die niet in de lijst staat, en `formatie-wij-eigen` voor de tekst (leeg bij "Anders", of een zin van de regel).
    Het formulier slaat een formatie die niet klopt niet op, ook niet als het verslag bezig is, want de database kan hem niet bewaren.
  - **Het plakscherm:** een regel "Formatie: ..." staat bij het kopje waaronder hij staat, of bij onze kant als hij boven het eerste kopje staat.
    Een waarde die de regel afkeurt, is een regel onder "Niet gelezen" met de zin van de regel, en geen stille keuze; een tweede formatie voor dezelfde kant ook.
    Een formatie van de lijst komt in het formulier als die keuze, een andere als "Anders" met zijn tekst.

## De formatie staat op de pagina van de wedstrijd bij het team

- **Datum:** 7 november 2026
- **Besluit:** de pagina van een wedstrijd toont de formatie van een team als een korte regel onder zijn naam, "Formatie: 4-3-3"; heeft het team er geen, dan staat er niets (#840).
  Het is eigen administratie, met dezelfde bronvermelding als de rest van het verslag.
- **Waarom:** de lezer ziet bij de opstelling hoe het team stond, zonder dat een verslag zonder formatie iets mist.
- **Keuzes bij het bouwen** (7 november 2026):
  - `MatchLineup` heeft een eigenschap `formation`, een tekst zonder eigen regels: de pagina geeft de waarde zoals het verslag hem bewaarde.
    De regel is een `Text` met de meta-uitvoering onder de kop met de naam van het team, zodat de kop alleen de naam is.
  - Een verslag met een formatie die de regels afkeuren (bijvoorbeeld na een wijziging buiten het formulier om), heeft geen pagina: `checkMatchReport` keurt hem af zoals elke andere fout.
- **Later:** zie _De wedstrijdpagina is optie B, "Het veld"_ (7 november 2026): `MatchLineup` bestaat niet meer en de formatie staat bij de naam van het team boven het veld ("4-3-3" naast de naam, en achter de naam in "Opstelling als lijst"), niet meer als de regel "Formatie: 4-3-3" onder de naam.
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ in `designsysteem.md` (30 november 2026): "Opstelling als lijst" bestaat niet meer.
  De formatie staat in de kop van de lijst alleen nog bij een team met een formatie die niet past.

## De wedstrijdpagina is optie B, "Het veld"

- **Datum:** 7 november 2026
- **Besluit:** de pagina van een wedstrijd met een verslag volgt optie B uit het ontwerp "Wedstrijdpagina versie 4": de opstelling staat op een veld, en de ring om een speler toont zijn minuten (#850).
  De projecteigenaar koos uit drie opties: A een minuutas met banen per team (idee #853), B het veld, C een minutenbalk per speler (idee #854).
- **Waarom:** bij B zie je de opstelling meteen zoals op het veld, en de ring toont de minuten al, zodat een aparte minutenbalk niet nodig is.
- **Alternatieven:** A en C, die als ideeën bewaard zijn (#853, #854).
- **Keuzes bij het bouwen** (7 november 2026):
  - **De volgorde:** de kop met de doelpuntenmakers en de balk Wedstrijdverloop, de kaart Opstelling (het veld, de uitleg van de merken, de wissels van beide teams en "Opstelling als lijst"), de kaart Verloop, de kaart Strafschoppenserie als die er is, en de bronvermelding in de zijbalk.
    De `h1` is voor een schermlezer (visueel verborgen): de namen en de uitslag zijn wat het oog ziet.
    Elke kaart heeft een `h2`, en de teams, de helften en de wissels een `h3`.
  - **Eén onderdeel van de site** (`MatchPageView`, met `MatchPageHeader` en `MatchPageCards`) maakt de pagina uit gewone gegevens (`MatchPageData`), zodat het voorbeeld in het beheer (#851) hetzelfde onderdeel gebruikt.
    `buildMatchPage` rekent uit wat de onderdelen nodig hebben, en `matchPageDataOf` zet een bewaard verslag om in die gegevens.
  - **De volgorde van de spelers** is die van het formulier: de database bewaart de spelers in de volgorde van hun rijen, `readMatchReport` leest ze op `id`, en een test bewaart een andere volgorde dan die van de rugnummers.
    Het veld zet de eerste speler van een team als keeper en de rest rij voor rij van achter naar voren.
  - **De minuten van een speler** lopen van zijn invallen tot zijn wissel, zijn rode of geel-rode kaart of het einde van de wedstrijd (90, bij verlenging 120).
    Wie in de laatste minuut inviel, speelde minstens een minuut.
  - **Een tegenstander die niet af is** staat niet op het veld en heeft geen wissels; de zin "De opstelling van <club> hebben we niet." blijft.
    `MatchPitch` heeft daarvoor een tegenstander die je kunt weglaten, en een plek voor de wissels (`children`) tussen de uitleg van de merken en de lijst.
  - **Wat weg is:** `MatchLineup` (de lijst van een team) komt nergens meer voor, want "Opstelling als lijst" is een onderdeel van `MatchPitch`.
    De formatie staat nu naast de naam van het team boven het veld.
  - **De feiten onder de uitslag** hebben de ronde als eigen feit, naast de competitie.
- **Later:** vervangt voor de opbouw van de pagina _De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt_ (`MatchLineup`, de opstelling in lijsten per team).
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ en _De wissels staan eerder naast elkaar, met de thuisclub links_ in `designsysteem.md` (30 november 2026): de kaart Opstelling heeft geen "Opstelling als lijst" meer.
  De lijst van een team dat niet op het veld staat, staat boven de wissels, en de wissels van de thuisclub staan eerst.
- **Later:** zie _De kaarten van de fans staan op elk scherm direct onder de uitslag_ en _Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom_ (30 november 2026): na de kop komen de kaarten van de fans, dan Opstelling en Verloop naast elkaar, en de bronvermelding sluit de pagina af, niet in een zijbalk.
  `MatchPageCards` is verdeeld in `MatchLineupCard` en `MatchCourseCards`.
  Het veld en de inhoud van de kaarten blijven.

## De verlenging en de strafschoppenserie komen uit de wedstrijd, de schoten uit het verslag

- **Datum:** 7 november 2026
- **Besluit:** of er een verlenging was, de stand na 90 minuten en de uitslag van de strafschoppenserie komen uit de wedstrijd, niet uit het verslag (#850).
  De schoten van de serie komen wel uit het verslag (#844).
  Bij een verlenging loopt de balk Wedstrijdverloop tot 120 minuten, lopen de ringen tot 120 en heeft Verloop een derde blok "Verlenging".
  Met een serie staat de kaart Strafschoppenserie op de pagina; een wedstrijd met alleen een uitslag van de serie heeft de regel in de kop en geen kaart.
- **Waarom:** de wedstrijd weet dit al, en zo is er één plek om het in te vullen (zie ook #852).
- **Alternatieven:** de verlenging uit de minuten van de gebeurtenissen afleiden (een verlenging zonder gebeurtenissen bestaat dan niet).
- **Later:** vult _De formatie staat op de pagina van de wedstrijd bij het team_ aan: de formatie staat nu bij de naam van het team boven het veld.
- **Later:** zie _De strafschoppenserie staat in het formulier van het verslag, en alleen bij een wedstrijd met een uitslag van de serie_ (7 november 2026): het formulier van het verslag vult de schoten van de serie in.

## Een wedstrijd die we op strafschoppen winnen, telt overal als winst

- **Datum:** 7 november 2026
- **Besluit:** een wedstrijd die we op strafschoppen winnen, telt overal waar de site winst, gelijkspel en verlies telt als winst, en een die we zo verliezen als verlies (#845).
  Doelpunten en doelsaldo tellen de serie niet mee: de uitslag van de wedstrijd is die na de verlenging.
  Besloten door de projecteigenaar.
- **Waarom:** een beker kent geen gelijkspel, en de kop van de wedstrijd laat de serie al beslissen.
- **Alternatieven:** gelijkspel laten tellen, zoals Wikipedia de uitslag schrijft; een eigen categorie "winst na strafschoppen" (veel extra uitleg voor weinig wedstrijden).
- **Keuzes bij het bouwen** (7 november 2026):
  - **Eén regel:** `resultOf` in `src/match-result.ts` geeft winst, gelijkspel of verlies, eerst naar de serie als die er is en anders naar de doelpunten; `letterOf` maakt er W, G of V van.
    De letters, de reeksen, Thuis en uit, de resultaten per hoofdtrainer, de kaart Hoe de wedstrijden verlopen, de opmerkelijke wedstrijden, de kaarten van een tegenstander en de score-donut gebruiken haar.
    De clubcijfers van `listClubRecords` in `packages/db` rekenen dezelfde regel in SQL uit (`coalesce` van de strafschoppen en de doelpunten).
  - **Wat op de doelpunten blijft:** doelpunten, doelsaldo, zonder tegendoelpunt, de grootste winst en het grootste verlies (die vragen een verschil in doelpunten, dat een serie niet heeft), de stand en de punten van de Eredivisie, de laatste vijf van de stand (`last-five.ts`) en de controle van de importer tegen de stand: de competitie kent geen strafschoppen.
  - **De score-donut** telt een stand met een serie apart van de gelijke spelen met dezelfde stand: 1–1 na strafschoppen staat bij Winst of Verloren, 1–1 zonder serie bij Gelijk.
  - **`ShortMatch`** krijgt `penaltiesFor` en `penaltiesAgainst`, voor de kleur van de uitslag; de regel toont geen serie.
    Een schermlezer hoort er "na strafschoppen 4 tegen 3" bij, omdat de kleur anders het enige teken van de winst is bij een stand van 1–1.
    De lijsten die wedstrijden kiezen (De nul gehouden, Doelpuntenmakers, de laatste vijf van de reeksen) geven de serie door; de grootste winst en het grootste verlies hebben nooit een serie.
  - **Punten:** op de kaarten die 3 punten per winst rekenen over de beker, zoals Thuis en uit bij "Alle wedstrijden" en de kolom Punten van Tegenstanders, is een winst na strafschoppen 3 punten.

## De strafschoppenserie staat in het formulier van het verslag, en alleen bij een wedstrijd met een uitslag van de serie

- **Datum:** 7 november 2026
- **Besluit:** het formulier van het verslag krijgt voor elk team een lijst Strafschoppenserie, met een rij per schot: de speler en de uitkomst (Raak, Naast of Gestopt) (#852).
  - **De schakelaar "Verlenging" komt niet in het formulier van het verslag.**
    De wedstrijd heeft al Verlenging, de stand na 90 minuten en de uitslag van de serie (het formulier van de wedstrijd in het beheer), en het verslag laat minuten tot 120 toe als de wedstrijd een verlenging had.
    Waarom: één plek om het in te vullen.
    Alternatief: een tweede schakelaar in het verslag met een regel dat ze gelijk moeten zijn.
  - **De lijst staat alleen in het formulier als de wedstrijd een uitslag van de serie heeft.**
    Staat die er niet, dan zegt het formulier waar je hem invult.
    Waarom: de serie wordt tegen die uitslag gecontroleerd (#844).
- **Keuzes bij het bouwen** (7 november 2026):
  - **Een lijst per team, zoals de andere lijsten:** `serie` is een soort rij met de velden `speler` en `uitkomst`, en een veld heet `serie-wij-2-uitkomst`.
    Het team is dat van de kaart waar de rij in staat, zoals bij de kaarten en de gemiste strafschoppen.
    De knoppen om een schot toe te voegen en weg te halen zijn knoppen van hetzelfde formulier, dus het werkt ook zonder JavaScript.
  - **De ronde volgt uit de volgorde:** het eerste schot van een team is ronde 1.
    Een rij zonder speler en zonder uitkomst telt niet mee, zodat de rondes niet overslaan.
    Een team heeft hoogstens 50 schoten (de grens van de database).
  - **De speler:** de keuzelijst heeft de spelers van het verslag van dat team.
    Bij sc Heerenveen kies je een speler.
    Bij de tegenstander mag de speler leeg blijven ("Onbekende speler") zolang zijn kant niet af is; is zijn kant af, dan zegt de regel dat er een speler moet zijn.
    De regels van het verslag zeggen ook of een speler twee keer schiet of aan het einde niet op het veld stond (een waarschuwing).
  - **De meldingen van de regels** staan bij het veld van het schot, of bij de lijst voor een melding over de hele serie: "geen uitslag van de serie", "het aantal raak komt niet op de uitslag" en "de teams verschillen meer dan één schot".
    Die laatste krijgen in het overzicht van fouten de focus op de kop van de lijst.
    Een waarschuwing staat bij de lijst, met de naam van het schot, omdat een waarschuwing geen veld heeft.
  - **Een lijst die al schoten heeft, blijft zichtbaar,** ook als de wedstrijd geen uitslag van de serie meer heeft (de import kan hem weghalen).
    Zo kun je de schoten nog weghalen, en de regels zeggen waarom ze niet kloppen.
  - **Opslaan** zet de serie in `match_shootout_kicks` en haalt hem weg als de lijst leeg is.
    Dat vervangt de oplossing van #844, waar het opslaan de schoten van het oude verslag bewaarde omdat het formulier ze niet kende.
  - **Tekst plakken** leest geen serie, en wat er staat blijft staan: `keepShootout` zet de schoten van het opgeslagen verslag terug in het ingelezen formulier, bij dezelfde speler op team en rugnummer.
    Staat een speler niet meer in de nieuwe opstelling, dan is het schot zonder speler en zegt de regel dat.
  - **Het voorbeeld** toont de rondes van de serie, ook voordat het is opgeslagen.
- **Waarom:** de pagina (#850) toont de serie, en de redactie moet hem kunnen invullen zonder aparte schermen.
  Dezelfde lijsten en regels als de doelpunten en de kaarten houden het formulier gelijk en bruikbaar met een toetsenbord en een schermlezer.
- **Alternatieven:** één lijst voor beide teams met een kolom Team (de volgorde en de ronde per team worden dan lastiger te lezen); de serie in het plakformaat (dat blijft buiten dit besluit); een tweede schakelaar Verlenging in het verslag.
- **Later:** vult _De verlenging en de strafschoppenserie komen uit de wedstrijd, de schoten uit het verslag_ aan: de schoten komen uit het verslag, en het formulier van het verslag vult ze in.

## De bron staat bij de wedstrijden, per bron

- **Datum:** 8 november 2026
- **Besluit:** de site toont de wedstrijden van de oude fansite (1990 tot 2007) met de zes nieuwe competities, een datum zonder tijd en een eigen bronvermelding (#874).
  Een pagina of kaart met wedstrijden van Wikipedia noemt Wikipedia, zoals nu.
  Eén met wedstrijden van de oude fansite noemt "het archief van de oude sc Heerenveen Fansite".
  Eén met allebei noemt beide.
- **Keuzes bij het bouwen** (8 november 2026):
  - **De bronvermelding:** `ArchiveCredit` is één regel die altijd te zien is: "Bron: het archief van de oude sc Heerenveen Fansite".
    Het archief is van ons, dus er is geen licentie, pagina of tijd van lezen om te noemen en geen uitklap nodig.
    `WikipediaCredit` kreeg `archive`: de korte vorm zegt dan "Bron: Wikipedia en het archief van de oude sc Heerenveen Fansite", en de volledige vorm zegt het in de `summary` en voegt in de uitklap toe "Oudere wedstrijden komen uit het archief van de oude sc Heerenveen Fansite."
    De zin over CC BY-SA 4.0 blijft over de gegevens die we van Wikipedia nemen.
    De projecteigenaar leest de zin in de pull request.
  - **Welke bron:** `sourceOf` leest `data_source` van de wedstrijden die op de pagina of de kaart staan (`PublicMatch.dataSource`).
    Een pagina met pagina's van Wikipedia, voor de stand of het programma van het seizoen, noemt Wikipedia altijd erbij, ook als alle wedstrijden uit het archief komen.
    De lijst van de tegenstanders en de pagina's die alle seizoenen tellen, noemen de bron van alle wedstrijden in de database (`listMatchDataSources`).
    De kaarten met een knop voor een plaatje geven de bron van hun eigen wedstrijden.
    De bronvermelding van de selectie (`SquadCredit` in Zoeken en de kaart Selectie) blijft Wikipedia: de selecties komen alleen van daar.
    De beschrijving van de pagina van een seizoen, van een club en van Spelers noemt dezelfde bron (`sourceName`), en die van de lijst Tegenstanders noemt beide.
  - **De volgorde van de competities** op de pagina van een seizoen: de competitie (Eredivisie of Eerste divisie), de beker, de Champions League, de Europacup II, de UEFA Cup, de Intertoto Cup, de play-offs van de UEFA Cup, en dan de volgorde die al bestond (de play-offs van de Conference League, de Europa League en de play-offs van de Europa League).
    De anker-ids van de kaarten stonden al in `matchShortcuts.ts`.
    Een test controleert dat elke competitie precies één keer in de volgorde staat.
  - **De Eerste divisie telt mee bij "Alle wedstrijden"** en niet bij de keuze "Eredivisie", net als de beker.
    De schakelaar staat er alleen als het seizoen een wedstrijd van de Eredivisie heeft en een gespeelde wedstrijd van een andere competitie.
    Een seizoen in de Eerste divisie (1991/92 en 1992/93) heeft dus geen schakelaar, want de keuze Eredivisie zou niets tellen.
    De seizoenskiezer neemt de keuze mee naar een ander seizoen, dus `choiceFor` telt in zo'n seizoen de keuze Eredivisie als Alle wedstrijden: er zijn geen lege kaarten zonder schakelaar om terug te gaan.
    De zin onder de kaarten noemt de competities die zijn gespeeld ("de Eerste divisie en de KNVB Beker", "de Eredivisie, de KNVB Beker, de UEFA Cup en de Intertoto Cup").
    Op de pagina's van de tegenstanders blijft de keuze Eredivisie alleen de Eredivisie.
  - **Een datum zonder tijd:** een gespeelde wedstrijd toont op de site al alleen de dag ("za 21 nov 1992") en het `time`-element heeft alleen de datum, met of zonder aftrap in de database.
    Er is dus geen tekst als "tijd nog niet bekend" en geen weekend.
    Het beheer laat voor een wedstrijd van het archief de tijd en de tekst allebei leeg (het formulier zegt het bij het veld Tijd), en schrijft in de regel boven het formulier de dag uit ("21 november 1992") in plaats van `1992-11-21`.
    De wedstrijden van Wikipedia houden de eis dat de tijd of de tekst er is.
    De Eerste divisie heeft geen verlenging in het formulier, net als de Eredivisie.
  - **De seed** (`madeUpOldMatches`): drie verzonnen wedstrijden met `data_source = 'oude-fansite'` in vaste seizoenen, een Eerste-divisiewedstrijd (1992/93) en een wedstrijd van de Intertoto Cup (1996/97) zonder tijd, en een wedstrijd van de UEFA Cup (2004/05) met aftrap.
    Elke wedstrijd heeft een tegenstander die het lopende seizoen niet kent, zodat de pagina van die club het archief als enige bron heeft.
    Ze komen erbij als de seed de verzonnen wedstrijden van het lopende seizoen zet, en niet als de database al wedstrijden van het archief heeft.
    De import van de oude fansite haalt ze weg, want hij haalt elke wedstrijd van zijn bron weg die niet in zijn bestanden staat.
  - **Wat hier niet verandert:** de kaarten Onze plek in de competitie en Stand zeggen voor een seizoen zonder stand nog dat we de eindstand nog niet gevonden hebben, en "Alleen de Eredivisie".
    Een stand voor de Eerste divisie en de oude seizoenen is werk van #782 en van de opvolger van de stand.
    De statistieken (hoekschoppen enzovoort) staan niet op de site.
- **Waarom:** de redactieregel is dat we de bron altijd noemen (principe 4 van de Redactie), en de oude gegevens zijn van het project zelf, niet van Wikipedia.
  Een oude wedstrijd met "Bron: Wikipedia" erbij zou onwaar zijn.
- **Alternatieven:** één algemene bronregel voor de hele site (zegt niet wat waar vandaan komt); de Eerste divisie als "de competitie" van haar seizoen laten tellen bij de keuze Eredivisie (het label van de schakelaar zou per seizoen moeten wisselen en elke kaart met "Eredivisie" in de tekst ook); de bron van het archief achter een uitklap met een link (er is niets om heen te linken); een datum als "21 november 1992" in `date_text` (zie _De wedstrijden van de oude fansite komen in `matches`_ in `hosting-en-data.md`).
- **Later:** zie _Een pagina met gegevens van Wikipedia heeft één bronvermelding_ (`redactie.md`, 11 november 2026): `ArchiveCredit` is weg.
  Een pagina of kaart met alleen wedstrijden van de sc Heerenveen Fansite heeft geen bronvermelding, en bij allebei noemt de uitklap van `WikipediaCredit` nog steeds beide.

## Een afgeleide formatie wordt als zodanig getoond

- **Datum:** 8 november 2026
- **Besluit:** onder het veld van de wedstrijdpagina staat één zin: "De formatie is afgeleid uit de linie van de spelers en kan afwijken van wat er is gespeeld."
  Ze staat er voor een verslag met de bron `Oude fansite` (`oldSiteReportSource` in `@fansite/db/schema`) zonder `saved_by` met een formatie voor onze ploeg, en voor geen enkel ander verslag.
  `matchPageDataOf` zet daarvoor `formationOursDerived`; de voorvertoning in het beheer zet het onwaar.
  De zin is een gewone alinea (`Text`) in de leesvolgorde direct na het veld en de uitleg van de merken, en vóór de wissels en de lijst.
  Zodra de redactie het verslag opslaat, zet `saved_by` de formatie op eigen gezag en verdwijnt de zin.
  Een verslag dat de redactie opslaat zonder iets te veranderen, krijgt geen `saved_by` (de opslag ziet geen verschil), dus de zin blijft staan tot er iets verandert.
- **Waarom:** de linie is een eigenschap van de loopbaan van de speler en geen positie in die wedstrijd, dus de formatie kan afwijken.
  We laten geen gok als feit zien (zie _De formatie van onze ploeg wordt afgeleid uit de linie van de oude fansite, alleen als de volgorde en de lijnen het eens zijn_ in `importer.md`).
  De bron en `saved_by` zijn er al, dus er komt geen kolom bij.
- **Alternatieven:** tonen als een echte formatie (eenvoudiger, maar een afgeleide waarde als feit); een kolom `formation_derived` (een tweede waarheid naast `saved_by`).
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ in `designsysteem.md` (30 november 2026): de lijst is er alleen nog voor een team dat niet op het veld staat.
  De zin blijft direct na de uitleg van de merken, boven die lijst en de wissels, zodat hij niet over de tegenstander lijkt te gaan.
  `MatchPitch` heeft daarvoor de eigenschap `note`.

## Een wedstrijd die nog wordt gespeeld heeft een pagina met "Live" en een knop voor het einde

- **Datum:** 8 november 2026
- **Besluit:** de redactie kan een verslag invullen en publiceren terwijl de wedstrijd wordt gespeeld, en de pagina zegt dan "Live" (#906).
  De basis staat in _Een wedstrijd die nog wordt gespeeld blijft "gepland", met een verslag dat `bezig` is_ in `hosting-en-data.md`.
  - **De pagina:** vanaf de aftrap (zonder bekende aftrap: op de dag) zegt de kop van de pagina "Live" in de pil, in woorden en niet alleen in kleur, en de stand is het aantal doelpunten per kant uit het verslag; een schermlezer hoort "Tussenstand: 2 tegen 1".
    Voor de aftrap staan de aftrap en de opstelling er, met streepjes in plaats van een stand en "Nog niet begonnen" in de pil, zonder "Live".
    De melding "We vullen dit verslag nog in" blijft staan.
    `MatchHeader` heeft daarvoor `phase` (`live` of `upcoming`), en `MatchPageData` ook.
  - **Zoekmachines en delen:** de pagina heeft `noindex`, staat niet in de sitemap, en de titel ("sc Heerenveen – N.E.C., 31 oktober 2026") en de beschrijving noemen geen stand.
  - **Links:** een wedstrijd die live is, linkt in Wedstrijden naar zijn pagina met de tekst "Live" in plaats van "Het verslag" (`Match` met `live`).
    Een wedstrijd met een verslag voor de aftrap linkt met "Het verslag".
    Een geplande wedstrijd zonder verslag houdt geen link.
    De regel meldt bij een live wedstrijd niet dat de gegevens nog niet beschikbaar zijn.
  - **Het beheer:** het scherm van het verslag staat open voor een wedstrijd die `scheduled` is vanaf zijn dag, de lijst Verslag toont "Live" erbij, en het formulier van de wedstrijd laat een wedstrijd met een verslag `scheduled` blijven (voorheen "blijft gespeeld").
  - **De knop "Wedstrijd afgelopen"** staat in de zijbalk van het scherm van het verslag en gaat naar een eigen scherm, `/beheer/wedstrijden/<nummer>/verslag/afgelopen`, met twee velden (de stand uit de doelpunten van het bewaarde verslag, te wijzigen) en een knop.
    Dat is de bevestiging: het werkt zonder JavaScript, en de redactie ziet de stand voordat de wedstrijd zijn uitslag krijgt.
    Een stand die geen heel getal van 0 tot 99 is, komt terug met een fout bij het veld en in een lijst die het focus krijgt.
    Verlenging en strafschoppen vult de redactie daarna in met het formulier van de wedstrijd.
  - **De import van Wikipedia:** zet de import de wedstrijd op `played` voordat de knop is gebruikt, dan stopt "Live" ook, en een verschil met de doelpunten volgt de bestaande afhandeling (`edited-matches.ts`); gebruikt de redactie de knop eerst, dan is de uitslag een invoer van de redactie die de import als zodanig beoordeelt.
    Tests in `import-edited-matches.test.ts` dekken beide volgorden.
- **Waarom:** bezoekers willen de opstelling en de doelpunten zien zodra ze er zijn, en een wedstrijd die nog bezig is mag niets veranderen aan de lijsten en cijfers van de site.
  De knop maakt het einde een bewuste stap, waarna de wedstrijd zijn uitslag heeft zonder te wachten op Wikipedia.
- **Nadeel:** een pagina wordt tot vijf minuten bewaard (de verslagen van het lopende seizoen), dus een doelpunt staat niet meteen op de pagina.
  Het verversen is werk van #908.
- **Alternatieven:** een bevestiging als dialoog met JavaScript (werkt niet zonder, en de focus is moeilijker goed te krijgen); de knop meteen laten schrijven zonder bevestiging (een verkeerde stand komt dan op de site); de stand in de titel en de beschrijving (die veranderen na elk doelpunt).
- **Later:** zie _De regel met de clubs is de link naar de pagina van de wedstrijd_ (16 november 2026): de link is de regel met de twee clubs en de uitslag, niet meer een aparte regel met "Het verslag", "Voorbeschouwing" of "Live".

## De laatste wedstrijd staat in een eigen kaart bovenaan Wedstrijden

- **Datum:** 8 november 2026
- **Besluit:** Wedstrijden toont in het lopende seizoen een kaart "Laatste wedstrijd" boven Programma, met de nieuwste wedstrijd die begonnen is (`previous` van `overviewOf`, dezelfde als op de homepage) en alleen die (#920).
  De kaart heeft het anker `laatste-wedstrijd` en een item in de balk "Op deze pagina:" vóór Programma.
  - **De regel:** dezelfde `MatchLines` als Uitslagen, dus de uitslag (een schermlezer hoort "2 tegen 0"), de doelpuntenmakers, de competitie, de ronde, het stadion en de link "Het verslag".
    Een wedstrijd die live is staat er met "Live" en zonder uitslag, en een begonnen wedstrijd zonder uitslag met de zin die ook in Uitslagen staat.
  - **Dubbel:** de wedstrijd blijft in Uitslagen staan, dus die kaart telt dezelfde wedstrijden als eerst.
  - **Waar niet:** een afgelopen seizoen en een seizoen zonder begonnen wedstrijd hebben de kaart en het item niet.
    Programma staat dan bovenaan.
  - **De kaart** volgt de vaste regels voor kaarten van #768: wit in de hoofdkolom, een kop van niveau 2 met anker.
- **Waarom:** de laatste wedstrijd is het eerste wat supporters willen weten, en stond onder een lange lijst.
  Dezelfde wedstrijd twee keer is goedkoper dan Uitslagen een wedstrijd laten missen, want Uitslagen telt dezelfde wedstrijden als de rest van de site.
- **Alternatieven:** een grotere regel in Uitslagen (valt minder op); de laatste wedstrijd uit Uitslagen halen (geen dubbele regel, maar Uitslagen mist dan de nieuwste); de kaart ook in een afgelopen seizoen (de laatste is daar niet bijzonder).
- **Later:** zie _De regel met de clubs is de link naar de pagina van de wedstrijd_ (16 november 2026): de link is de regel met de twee clubs en de uitslag, niet meer een aparte regel met "Het verslag", "Voorbeschouwing" of "Live".
- **Later:** zie _Wedstrijden heeft geen kaart Laatste wedstrijd meer, en Uitslagen staat bovenaan de tweede kolom_ (17 november 2026): de kaart en het anker `laatste-wedstrijd` zijn weg uit het lopende seizoen.

## Een naam zonder persoon splitsen we op het eerste woord, met een vaste lijst voorvoegsels

- **Datum:** 8 november 2026
- **Besluit:** één functie, `splitPersonName` in `apps/site/src/player-name.ts`, voor trainers en voor doelpuntenmakers zonder persoon (#917).
  Het eerste woord is de voornaam.
  De achternaam begint bij het eerste woord na het eerste dat een voorvoegsel is uit een vaste lijst (`van`, `de`, `der`, `den`, `ten`, `ter`, `te`, `het`, `'t`, `von`, `di`, `da`), anders bij het tweede woord.
  Een tweede voornaam hoort dus bij de voornaam: "Jan Willem van Hanegem" is "Jan Willem" en "van Hanegem".
  Begint de hele naam met een voorvoegsel, of is het één woord, dan is alles achternaam.
  Verder raden we niets: "Jon Dahl Tomasson" is "Jon" en "Dahl Tomasson", een bekende grens.
  `surnameOnly` is weg.
- **Rijen zonder persoon staan op de achternaam, zoals de rest:** de volgorde bij gelijke aantallen volgt de achternaam zonder voorvoegsel (`textSortName`), dus "Afonso Alves" staat onder de A.
- **Waarom:** de hele naam in het vet leest als een vette voornaam.
  Een vaste lijst is klein, voorspelbaar en raadt niet, en de naam van de wedstrijdpagina is de enige bron die we hebben.
  De oude volgorde op de hele naam kwam voort uit de fout, niet uit een keuze.
- **Alternatieven:** alleen het eerste woord nemen (laat "Jan Willem van Hanegem" verkeerd staan); de laatste woorden raden (breekt "Jan Olde Riekerink"); alles in het vet laten staan (de fout van nu); de oude volgorde vastzetten (extra code voor een gevolg van de fout).
- **Later:** het koppelen van doelpunten aan een persoon in de importer (#918) maakt dit voor de meeste doelpunten overbodig.

## De pagina van een wedstrijd eindigt met links naar de vorige en de volgende wedstrijd

- **Datum:** 8 november 2026
- **Besluit:** onderaan de hoofdkolom van de pagina van een wedstrijd staat een transparante kaart, `MatchNeighbours` (#928).
  De volgorde loopt over alle wedstrijden in de database, van alle competities en seizoenen: op datum, dan op aanvangstijd (een wedstrijd zonder aanvangstijd eerst), dan op id.
  `listMatchSequence` leest de lijst, `apps/site/src/match-neighbours.ts` zoekt de buren en bouwt de regel, en de lijst blijft vijf minuten in het geheugen.
  - Bij onze eerste wedstrijd ontbreekt "Vorige", bij de laatste "Volgende".
    Een enkele kant blijft op zijn eigen plek.
  - Een wedstrijd met een uitslag toont de stand vanuit ons gezien in de kleur van de uitslag (`outcomeOf`, bij strafschoppen de uitslag daarvan), met verborgen "Gewonnen", "Gelijkspel" of "Verloren".
  - Een wedstrijd zonder uitslag toont de datum in de korte vorm van de lijsten (zonder tijd), of "Live", "Uitgesteld" of "Geannuleerd", zonder kleur.
  - Een wedstrijd zonder pagina staat als tekst zonder link in dezelfde opbouw.
  - Onder 40 rem breed staan de links onder elkaar, daarboven naast elkaar met de volgende wedstrijd rechts.
  - **Later:** 11 november 2026 (#1100): de grens ligt op 30 rem breed van de kaart, zodat de twee wedstrijden ook in een smalle kolom naast elkaar staan.
- **Waarom:** een supporter wil het seizoen doorlezen zonder terug te gaan naar de lijst, en een link die een wedstrijd overslaat, zegt niet dat er een wedstrijd mist.
  Kleur is nooit het enige teken, en de woorden zijn die van de kop van de wedstrijd.
- **Alternatieven:** alleen wedstrijden met een pagina (dan lijkt een wedstrijd te ontbreken); alleen de stand voorlezen (kleur is dan het enige teken); altijd naast elkaar (lange clubnamen breken slecht in twee smalle kolommen).

- **Later:** 8 november 2026 (#930): de links beginnen niet meer met "Vorige:" en "Volgende:" en "thuis" en "uit" staan zonder haakjes: "Testdorp FC thuis 2–1".
  Een schermlezer hoort verborgen "Vorige wedstrijd: " of "Volgende wedstrijd: " voor de club, ook bij een wedstrijd zonder pagina.
- **Later:** zie _Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom_ (30 november 2026): de links lopen over beide kolommen, onder Opstelling en Verloop, en daaronder staat de bronvermelding.

## Een opslag van een artikel in het beheer probeert de transactie opnieuw bij een deadlock

- **Datum:** 8 november 2026
- **Besluit:** `createArticle` en `saveArticle` draaien hun transactie via `retryOnDeadlock` (`apps/site/src/beheer/retry-deadlock.ts`).
  Bij `ER_LOCK_DEADLOCK` (1213) probeert die de hele transactie opnieuw, in totaal vijf keer.
  Elke andere fout gaat meteen door.
  Na de laatste poging gaat ook de deadlock door.
  De andere opslagen in het beheer hebben geen unieke sleutel die bij gelijktijdige opslagen beslist, dus alleen de artikelen gebruiken de hulpfunctie (#933).
  **Later:** 8 november 2026 (#907): ook het bijhouden van een verslag tijdens de wedstrijd gebruikt `retryOnDeadlock`, omdat daar meerdere redacteuren tegelijk schrijven.
- **Waarom:** MariaDB kan bij gelijktijdige inserts op dezelfde unieke sleutel een deadlock geven en raadt zelf aan opnieuw te proberen.
  De nieuwe poging ziet de rij van de winnaar en geeft de gewone uitkomst: het adres bestaat al.
  Zonder dit kreeg een redacteur een foutpagina.
- **Alternatieven:** de test minder gelijktijdig maken (verbergt de fout); een slot op de tabel (trager, en een deadlock blijft mogelijk).

## Een verslag bijhouden vanaf een telefoon: een snel scherm naast het volledige formulier

- **Datum:** 8 november 2026
- **Besluit:** naast het volledige formulier staat een snel scherm op `/beheer/wedstrijden/<nummer>/verslag/live` (#907).
  De opstelling blijft in het volledige formulier of komt via plakken (#830).
  Het snelle scherm is voor wat tijdens de wedstrijd gebeurt: een doelpunt, een kaart of een wissel, elk met een minuut en een speler, en elk meteen opgeslagen en zichtbaar voor bezoekers.
  Corrigeren kan met "Haal weg" per gebeurtenis, achter een vraag die zonder JavaScript werkt (een `Disclosure`), en met het volledige formulier.
  - Elke gebeurtenis is een post van een eigen formulier, dus het scherm werkt zonder JavaScript.
    Met JavaScript zijn de velden na een opslag leeg, staat de focus op het eerste veld en zegt een regel met `role="status"` wat is toegevoegd.
  - De spelers in de lijsten zijn de rijen van het verslag, gegroepeerd per team.
    Bij een wissel gaat iemand eruit die op het veld staat en komt iemand erin van de bank.
    Een speler van de tegenstander zonder rij in de opstelling kan bij een doelpunt met een getypte naam.
  - Wat de opbouw van de gegevens breekt (een minuut buiten de wedstrijd, blessuretijd midden in een helft, een speler die twee keer eruit gaat) wordt geweigerd met een fout bij het veld.
    Wat een regel van het verslag raakt, zoals een kaart voor iemand die al was gewisseld, wordt opgeslagen.
    Een verslag dat klaar was, wordt dan weer bezig, zoals bij het volledige formulier, en het scherm toont wat de regels vinden.
    Dezelfde controle (`checkReportForm`) beslist voor beide schermen.
- **Waarom:** een telefoon heeft geen plek voor een formulier van een pagina lang, en een redacteur kijkt naar het veld.
- **Alternatieven:** alleen het volledige formulier en vaak opslaan; alleen doelpunten snel en de rest na afloop.

## Elke gebeurtenis van het snelle scherm voegt toe in een transactie met een slot op de wedstrijd

- **Datum:** 8 november 2026
- **Besluit:** `addLiveEvent` en `removeLiveEvent` (`apps/site/src/beheer/live-report.ts`) lezen het bewaarde verslag, controleren de nieuwe gebeurtenis en voegen één rij toe of halen er één weg, in één transactie die eerst de rij van de wedstrijd vergrendelt (`for update`), zoals elke andere opslag van een verslag.
  De rest van het verslag wordt niet opnieuw geschreven, dus de rijen van de spelers houden hun id.
  Twee redacteuren die tegelijk een gebeurtenis toevoegen, wachten op elkaar en allebei de gebeurtenissen blijven staan.
  De transactie loopt via `retryOnDeadlock`.
  - Het volledige formulier draagt een tekst mee van het verslag waarmee het werd geopend (`reportBasis`, een korte hash van de inhoud).
    `saveReport` vergelijkt die binnen de transactie met het bewaarde verslag.
    Is het verslag veranderd, dan schrijft het niets, zegt het formulier dat iemand anders het verslag heeft bewaard en houdt het wat is getypt.
    Een formulier zonder die tekst slaat op zoals voorheen.
  - Ook het scherm van plakken draagt de tekst mee, want het slaat op met dezelfde actie.
- **Waarom:** het volledige formulier schrijft het hele verslag opnieuw, en de laatste opslag won zonder dat iemand het merkte.
  Een gebeurtenis die tijdens de wedstrijd tussendoor wordt ingevoerd, zou zo verdwijnen.
  Het slot op de wedstrijd bestond al voor het volledige formulier en voor "Wedstrijd afgelopen", dus alle schrijvers wachten op dezelfde rij en kunnen elkaar niet in een kring blokkeren.
- **Alternatieven:** de laatste opslag laten winnen; het verslag vergrendelen voor één redacteur; een versienummer in `match_reports` (een migratie voor iets wat de inhoud al zegt).

## Het logboek krijgt één regel per gebeurtenis van het snelle scherm

- **Datum:** 8 november 2026
- **Besluit:** elke toevoeging en elke verwijdering schrijft één regel `match.edit` met een korte omschrijving, zoals "Doelpunt 23' Van Aken" of "Doelpunt 23' Van Aken weggehaald", en de reden "Verslag bijgehouden tijdens de wedstrijd".
  `saved_at` en `saved_by` van het verslag volgen elke opslag.
  Een doelpunt markeert de doelpunten als de invoer van de redactie (`match_edits`), zodat de import ze met rust laat, en laat een wijziging van Wikipedia die op de doelpunten wachtte vervallen.
  Weghalen van een gebeurtenis die er al niet meer is, schrijft niets.
- **Waarom:** wie wanneer iets invoerde moet te zien blijven, en een lopende wedstrijd geeft hooguit enkele tientallen regels.
- **Alternatieven:** één regel per opslag van het hele verslag (zegt niet wat er veranderde); geen regel voor een kaart of wissel (dan is het logboek onvolledig).

## Een sessie duurt 9 dagen zonder gebruik en 14 dagen hoe dan ook

- **Datum:** 8 november 2026
- **Besluit:** de grens voor gebruik gaat van 12 uur naar 9 dagen, en de absolute grens van 7 naar 14 dagen.
  Het cookie krijgt `Max-Age` van 14 dagen en houdt de andere eigenschappen: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/beheer`.
  Elk verzoek verlengt alleen de 9 dagen (`last_seen_at`); `created_at` verandert nooit, dus verlengen kan een sessie niet voorbij de 14 dagen rekken, ook niet met een gestolen token.
  Het cookie wordt niet vernieuwd, dus het browserdeel loopt gelijk met de absolute grens, en de server beslist.
  Uitloggen verwijdert de rij en het cookie, zoals eerst.
- **Waarom:** de redactie werkt rond wedstrijden, van een vrijdag tot een zondag, en 12 uur is dan te kort.
  Het cookie blijft een functioneel cookie voor redacteuren, en de server kan elke sessie beëindigen.
  De prijs is dat een gestolen telefoon langer ingelogd blijft.
- **Alternatieven:** 14 dagen zonder gebruik en 30 hoe dan ook (langer risico voor weinig winst); alles laten zoals het is (blijft vaak inloggen).
- **Later:** vervangt de 12 uur en 7 dagen uit _Een link en een sessie bewaren we als SHA-256, in de database_.

## Inloggen kan ook met een code uit de mail

- **Datum:** 8 november 2026
- **Besluit:** de mail bevat naast de link een code van 6 cijfers, die je invult op de pagina "verstuurd".
  Een app op het beginscherm van een iPhone heeft een eigen cookiepot, en de link opent in Safari, dus de sessie komt niet in de app.
  Met de code log je in waar je de pagina open hebt.
  Het veld heeft `autocomplete="one-time-code"` en `inputmode="numeric"`, zodat iOS de code uit de mail kan aanbieden.
  - De code werkt 15 minuten en één keer, samen met zijn link: gebruik je de een, dan is ook de ander op.
  - Elk verzoek krijgt een willekeurige verwijzing (`ref`, 32 bytes).
    Die staat in het adres van de pagina "verstuurd" en in het formulier, en bevat niets over het e-mailadres.
    De tabel bewaart de SHA-256 van de verwijzing en de SHA-256 van verwijzing en code samen; de code zelf staat nergens.
    Zo hoort een code bij het verzoek, en dus bij het adres, dat hem vroeg, en kan een kopie van de database de 6 cijfers niet raden.
  - Na 5 foute pogingen werkt de code niet meer, ook de goede niet.
    De teller loopt met één `UPDATE` die alleen onder de grens telt, dus gelijktijdige gokken krijgen er samen niet meer dan 5.
  - Vraag je een nieuwe link aan, dan verliest de code van de vorige zijn werking (de link blijft werken).
    Zo levert opnieuw vragen geen extra pogingen op één code op.
    Met de grens van 5 links per kwartier is het meest wat iemand kan gokken 25 pogingen op 1.000.000 per kwartier, voor een adres dat hij zelf al moet kennen.
  - Een adres zonder account, of dat is uitgezet, krijgt dezelfde pagina met ook een verwijzing; de code werkt daar nergens op, en een fout geeft overal dezelfde melding.
  - De bestaande grens voor het aanvragen van links blijft gelden.
- **Waarom:** de link werkt niet in de app, en een wachtwoord is meer om te beheren en te beveiligen.
- **Alternatieven:** alleen de link (werkt niet in de app); een wachtwoord; een link die in de app opent (iOS kan een link uit Mail niet naar een app op het beginscherm sturen); het e-mailadres in het adres van de pagina meegeven (persoonsgegevens in een URL).

## De footer heeft een gewone koppeling naar het beheer

- **Datum:** 8 november 2026
- **Besluit:** "Beheer" staat als laatste in de footer, voor iedereen zichtbaar, en vervangt "Zoeken" daar.
  Het wijst naar `/beheer/inloggen`.
- **Waarom:** de app op het beginscherm heeft geen adresbalk en geen teken in de opslag.
  Een koppeling is geen beveiliging: de inlogpagina is al openbaar en staat niet in zoekmachines, en de toegang blijft bij de sessie.
  Zoeken staat nog in de balk van Nieuws.
- **Alternatieven:** de koppeling alleen tonen voor wie ingelogd is (werkt in de app juist niet); een geheim adres (verbergen is geen beveiliging); een cookie delen met Safari (kan niet op iOS).
- **Later:** vervangt de footer met "Zoeken" als eerste item.

## Het teken voor het menu wordt in de app gezet

- **Datum:** 8 november 2026
- **Besluit:** na het inloggen met de code zet het beheer het teken in de eigen opslag van de app, zoals het in een browser doet.
  Dat is geen nieuw werk: de layout van het beheer zet het teken bij elke geldige sessie, ook na `logInWithCode`.
- **Waarom:** het menu kent dan "Beheer" ook daar.
- **Alternatieven:** niets, dan toont het menu in de app geen Beheer.

## Het snelle scherm vraagt minder: Blessuretijd op zijn plek, geen geel-rood en geen kruimelpad

- **Datum:** 8 november 2026
- **Besluit:** het snelle scherm voor het bijhouden van een verslag wordt eenvoudiger (#939).
  - Het veld Blessuretijd staat naast Minuut, heet alleen "Blessuretijd" en toont zelf dat het niet verplicht is.
    Met JavaScript is het er alleen bij minuut 45, 90, 105 en 120, de minuten die `checkReportForm` toestaat.
    Het verschijnt en verdwijnt terwijl je typt, zonder dat de focus verspringt, en een veld dat weg is, wordt niet meegestuurd.
    Zonder JavaScript, en met een fout erop, staat het er altijd.
  - De vraag boven sc Heerenveen of de tegenstander is "Voor wie".
  - Geel-rood is geen keuze meer: een tweede gele kaart voor een speler die er precies één heeft, wordt een kaart `geel-rood`, en de bevestiging zegt "Geel-rode kaart opgeslagen".
    Het volledige formulier, plakken, de importer en de wedstrijdpagina houden geel-rood zoals het was.
  - De knoppen om op te slaan hebben het icoon `save`, de Disclosure van "Haal weg" herhaalt de vraag niet en het kruimelpad vervalt voor de balk "Op deze pagina:" onder de beheerbalk (de slot `@shortcuts`).
    **Later:** het kruimelpad is nergens meer (#1142).
  - Na "Haal weg" met JavaScript gaat de focus naar de kop Gebeurtenissen.
- **Waarom:** redacteuren gebruiken het scherm vaak, kennen de woorden en hebben op een telefoon weinig ruimte.
  Wat de regels toch al eisen, zoals een geel-rode kaart na precies één gele, hoeft niemand te kiezen.
- **Alternatieven:** Blessuretijd altijd tonen (neemt ruimte, vraagt iets wat meestal leeg is); alleen bij 45 en 90 (verlenging kan dan niet snel); een tweede geel blijft geel (corrigeren in het volledige formulier).
- **Later:** dit vult _Een verslag bijhouden vanaf een telefoon: een snel scherm naast het volledige formulier_ aan: de kant heet nu "Voor wie", en het scherm biedt geen geel-rood aan.

## De wedstrijdpagina haalt zichzelf elke 60 seconden opnieuw op, alleen zolang de wedstrijd live is en het tabblad zichtbaar is

- **Datum:** 8 november 2026
- **Besluit:** het onderdeel `LiveRefresh` vraagt de pagina elke 60 seconden opnieuw aan onze eigen server, zolang `phaseOf` zegt dat de wedstrijd live is, uiterlijk vier uur na de aftrap.
  Het is één verzoek per bezoeker per minuut, zonder cookies, zonder opslag in de browser en zonder identifier, met `Accept: */*`, zodat het niet als paginaweergave telt (`visitOf`).
  Is het tabblad verborgen, dan wacht het verversen en komt er één zodra het tabblad weer zichtbaar is.
  De delen van de pagina die veranderen (`Contents` met `data-live-region`) worden vervangen als hun inhoud anders is; de rest, de focus en de plaats op de pagina blijven staan.
  Het antwoord is de pagina zelf, dus niet groter dan de pagina.
  Een verdere maatregel voor de belasting is niet nodig; komt die er toch, dan in een eigen issue.
- **Waarom:** elke bezoeker belast de gedeelde hosting, die het forum ook draait, en 60 seconden is genoeg voor een doelpunt.
  In `hosting-en-data.md` staan "live-updates om de paar seconden" als reden om naar een VPS te gaan; elke minuut valt daarbuiten.
  We halen de pagina zelf op en gebruiken niet `router.refresh`: als dat verzoek mislukt, laadt Next.js de pagina opnieuw, en zonder verbinding is dat een foutpagina van de browser midden in de wedstrijd.
- **Alternatieven:** alleen een knop "Ververs nu" (geen extra belasting, maar de bezoeker moet tikken); elke 20 seconden (ruim drie keer zoveel verzoeken); `router.refresh` (zie hierboven).
- **Later:** zie _Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom_ (30 november 2026): de cel van Opstelling en de cel van Verloop zijn nu zelf delen met `data-live-region`.
  Alleen de kaart met de uitslag staat nog in `Contents`.
- **Later:** zie _Na het einde krijgt een open pagina nog een keer de delen die tijdens de wedstrijd verversen_ (30 november 2026): elke pagina van een verslag markeert de delen, ook als de wedstrijd niet live is.
  Alleen een wedstrijd die live is, ververst zichzelf, zoals hierboven.

## De bezoeker kan het verversen uitzetten en ziet wanneer de pagina voor het laatst is bijgewerkt

- **Datum:** 8 november 2026
- **Besluit:** boven de kop van een wedstrijd die live is staan "Bijgewerkt om 15:42" (Nederlandse tijd), een knop "Ververs nu" en een schakelaar "Ververs automatisch" die aan staat (`Switch` uit het designsysteem).
  Zonder JavaScript is "Ververs nu" een gewone link naar dezelfde pagina en is er geen schakelaar.
  Een bezoeker die de schakelaar uitzet, houdt hem uit tot de pagina opnieuw wordt geladen: de site bewaart geen keuzes van bezoekers.
  Mislukt een verzoek, dan blijven de pagina en de tijd van het laatste gelukte verzoek staan, en volgt de volgende poging een minuut later.
- **Waarom:** bewegende of veranderende inhoud moet te stoppen zijn (WCAG 2.2.2).
- **Alternatieven:** de keuze bewaren (de site bewaart niets van bezoekers); geen schakelaar.
- **Later:** de verversingskaart staat onder de kaart met de uitslag, niet "boven de kop".
  De schakelaar staat onder de knop, zie _De schakelaar voor het verversen staat onder de knop_ (30 november 2026).

## Een schermlezer hoort alleen doelpunten en het einde van de wedstrijd

- **Datum:** 8 november 2026
- **Besluit:** een beleefde regel met `role="status"` staat er al bij het laden en blijft leeg.
  Bij een nieuw doelpunt zegt ze "Doelpunt sc Heerenveen. Stand 1–0, 23e minuut.", bij het einde "Einde van de wedstrijd. Eindstand 2–1."
  Een kaart, een wissel of een verversing zonder nieuws zegt niets, en de eerste keer laden ook niet.
  De pagina zet de zinnen en het aantal doelpunten in een verborgen regel (`data-live-state`), en `LiveRefresh` vergelijkt die met die van het antwoord.
- **Waarom:** elke minuut een melding is ruis; een doelpunt is wat iemand wil weten (WCAG 4.1.3).
- **Alternatieven:** alles voorlezen wat verandert; de hele pagina opnieuw laten voorlezen.

## Een wedstrijd die live is, staat 15 seconden in het geheugen van de server

- **Datum:** 8 november 2026
- **Besluit:** `getPublicReports` leest het huidige seizoen opnieuw na 15 seconden zolang het een wedstrijd heeft die live is (`liveSeasonPeriod` in `report-data.ts`), en anders na 5 minuten.
  Andere wedstrijden en seizoenen houden hun periode.
- **Waarom:** een doelpunt moet binnen een halve minuut op de pagina staan, en 15 seconden houdt de database rustig bij veel bezoekers.
- **Alternatieven:** voor alle pagina's 15 seconden (veel meer lezingen voor niets); een doelpunt dat de cache meteen leegt (werkt niet als er meer processen zijn).

## `Switch` en `Contents` komen in het designsysteem

- **Datum:** 8 november 2026
- **Besluit:** het designsysteem krijgt `Switch` (een selectievakje met de rol `switch` en een label) en `Contents` (een omhulsel zonder eigen vorm, `display: contents`).
- **Waarom:** de sjablonen van de site hebben geen HTML (zie _Sjablonen bevatten geen HTML, alleen componenten uit het designsysteem_), dus een schakelaar en een omhulsel om een deel van de pagina te vinden moeten een component zijn.
- **Alternatieven:** de regel van lint voor deze bestanden uitzetten (de regel is er juist om de HTML uit de site te houden).

## De kaart Selectie toont de vlag van het land, en een speler zonder land krijgt een lege plek

- **Datum:** 9 november 2026
- **Besluit:** `SeasonSquadCard` geeft het land van elke speler (`listSeasonPlayers`, `players.country`, #946) door aan `PlayerName` (#947).
  Staat er in een deel van de lijst (de spelers van één positie) niemand met een land, dan krijgt dat deel geen plek voor een vlag, net als bij het rugnummer.
  Staat er wel iemand, dan krijgt een speler zonder land of zonder vlag in onze set een lege plek van dezelfde breedte.
- **Waarom:** de namen van één deel blijven zo op één lijn, en een seizoen zonder landen (de tabellen van 1990/91 tot 2005/06) verandert niet.
- **Alternatieven:** de plek altijd tonen (een lege kolom in een lijst zonder één land); de vlag overal waar een speler staat (veel componenten, en tegenstanders hebben geen land).
- **Later:** een speler met een land zonder tekening krijgt geen lege plek meer, maar de landcode in een kader van dezelfde breedte (10 november 2026, #1071); alleen een speler zonder land houdt de lege plek.

## De plek per speelronde staat op Wedstrijden, onder de stand

- **Datum:** 9 november 2026
- **Besluit:** de kaart "Onze plek per speelronde" staat in de zijkolom van Wedstrijden, direct onder Stand of Eindstand, op de plek waar "Onze plek door de jaren" stond (#411).
  Hij heeft het anker `#onze-plek-per-speelronde`, een link in "Op deze pagina:", de regel "Alleen de Eredivisie" en de bronvermelding onderaan de zijkolom.
  - **De lijn:** `BarChart.Trend` met een omgekeerde schaal (plek 1 bovenaan, 1 tot 18) en de speelrondes 1 tot 34 onderaan.
    De lijn is voor een schermlezer verborgen.
  - **De gegevens:** `placePerRoundOf` rekent de stand na elke ronde uit `league_results`, dus er is niets nieuws bewaard.
    De volgorde is punten, doelsaldo, gescoorde doelpunten, en dan de naam van A tot Z voor clubs die dan nog gelijk staan (zoals `lastFiveStandings`); de echte regels voor een onderling duel kennen we niet uit de uitslagen.
    Een ronde telt als er negen uitslagen van 18 verschillende clubs zijn, en een ronde is een punt als ook alle rondes ervoor tellen.
    Een uitgestelde wedstrijd houdt zijn eigen ronde en is er pas als hij gespeeld is, dus tot dan is zijn ronde en elke ronde erna een open plek in de lijn.
    Het lopende seizoen toont de lijn tot de laatste complete ronde.
  - **Onder de lijn:** een gesloten `Disclosure` met één zin met de hoogste en de laagste plek van het seizoen, met de ronde erbij (de eerste ronde waarin we die plek hadden), en een `DataTable` met Ronde, Plek en Punten, de nieuwste bovenaan.
    Een open ronde tussen twee rondes met een punt is een rij met streepjes en de notitie "nog niet alle wedstrijden gespeeld".
    Elk punt heeft een label zoals "Ronde 12: plek 4, 20 punten".
- **Waarom:** de stand en onze plek erin horen bij elkaar, en de plek in de zijbalk was al van een kaart met een lijn.
  Een open plek is eerlijker dan een gok.
- **Alternatieven:** op Cijfers, naast "Onze plek in de competitie"; een nieuw onderdeel `LineChart`.
- **Later:** zie _De kaart heet "Verloop op de ranglijst" en toont de hoogste en laagste plek als lijst_ in `redactie.md`: de kaart heet nu "Verloop op de ranglijst" met het anker `#verloop-op-de-ranglijst`, de zin boven de tabel is een lijst boven de uitklapper en het label van een punt noemt de punten niet meer.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (1 december 2026, #1816): de kaart staat niet meer op Wedstrijden maar op de themapagina Seizoen, in de brede kolom, wit en zonder link in een balk "Op deze pagina:".
  Wat de kaart toont en wanneer ze ontbreekt, blijft zo.

## Een seizoen zonder gegevens heeft geen kaart Onze plek per speelronde

- **Datum:** 9 november 2026
- **Besluit:** de kaart ontbreekt, en dus ook de link in "Op deze pagina:", als de uitslagen niet van alle clubs zijn, er geen stand is of er in de stand punten zijn afgetrokken.
  Er komt geen lege kaart en geen zin voor in de plaats.
  De regel is `placePerRoundOf` (undefined betekent geen kaart), met tests voor elk van de gevallen.
- **Waarom:** een kaart die niets toont, vraagt om uitleg die niet helpt.
  Een foute lijn is erger dan geen lijn: de uitslagen laten een aftrek van punten niet zien, dus de plek na elke ronde zou kloppen met niets.
  Wikipedia heeft voor sommige seizoenen alleen onze eigen wedstrijden.
- **Alternatieven:** een zin dat we de plek per ronde niet hebben; de lijn tonen en een aftrek vermelden.

## "Onze plek door de jaren" verhuist naar Cijfers

- **Datum:** 9 november 2026
- **Besluit:** de kaart `FinalPlacesCard` staat op Cijfers, direct onder "Onze plek in de competitie", in de hoofdkolom, en is op elke seizoenspagina van Cijfers dezelfde.
  Zijn link staat in "Op deze pagina:" van Cijfers en niet meer in die van Wedstrijden.
  Het anker `onze-plek-door-de-jaren` blijft, en het oude adres op Wedstrijden vervalt zonder omleiding (de site is nog niet openbaar).
  Cijfers heeft nu twaalf kaarten, zes in elke kolom.
  Later kan de kaart naar `/seizoenen` (#782).
- **Waarom:** het is een kaart met cijfers, en #768 zet die op Cijfers.
  Wachten op `/seizoenen` laat de kaart zonder plek.
- **Alternatieven:** wachten op `/seizoenen` (#414 en #782 zijn nog niet gebouwd); op Wedstrijden laten staan.
- **Later:** vult _Een kaart staat op de pagina van de zaak die hij beschrijft, en de hoofd- en zijkolom hebben vaste rollen_ (6 november 2026) aan: de zijkolom van Wedstrijden heeft nu Stand, Onze plek per speelronde en de bronvermelding, met Hoofdtrainer tussen de laatste twee.
- **Later:** vervangen door _Wedstrijden · Cijfers telt ook alle seizoenen, op `/wedstrijden/cijfers/alle`_ (14 november 2026) waar het de plek betreft: de kaart staat alleen bij alle seizoenen, in de groep Seizoenen, en is niet meer op elke seizoenspagina van Cijfers dezelfde.
- **Later:** vervangen door _Wedstrijden · Cijfers heeft de kaart Seizoen voor seizoen, met een rij per seizoen_ (14 november 2026): de kaart `FinalPlacesCard` heet nu `SeasonBySeasonCard`, het anker `onze-plek-door-de-jaren` is er niet meer, en de tabel heeft elk seizoen met zijn plek en uitslagen.

## De lijst met wedstrijden in het beheer heeft één link per regel, die volgt uit de staat

- **Datum:** 8 november 2026
- **Besluit:** in de lijst met wedstrijden in het beheer is de naam van de wedstrijd de enige link.
  Het doel volgt uit de staat: het scherm Bijhouden vanaf de aftrap tot twee uur later (daarna mist de wedstrijd zijn uitslag, en is hij niet meer "live"), het verslag als de wedstrijd er een kan hebben (`mayHaveReport`), anders de pagina van de wedstrijd.
- **Waarom:** de naam en "Openen" gingen naar net andere pagina's, en drie links per regel waren onduidelijk.
  De redacteur wil bijna altijd naar het verslag, en tijdens de wedstrijd naar Bijhouden.
- **Alternatieven:** de naam altijd naar de pagina van de wedstrijd, met daar een blok voor het verslag (een klik meer); de naam plus één actielink per regel (nog steeds twee links).

## De kolom Verslag heeft gewone woorden

- **Datum:** 8 november 2026
- **Besluit:** de staat van het verslag heet "Geen", "Niet af", "Klaar" of "Live", en een verslag dat niet meer past heet "Klopt niet".
  De tag "Live" naast de staat is weg: "Live" is zelf de staat.
- **Waarom:** "Leeg", "Bezig" en "Controleer" zeiden niet wat er aan de hand was.
- **Alternatieven:** de oude woorden houden met een legenda boven de tabel.

## Uitslag en Status zijn één kolom, met alleen tags die om actie vragen

- **Datum:** 8 november 2026
- **Besluit:** de kolom Uitslag toont de stand, of anders "Gepland", "Uitgesteld" of "Geannuleerd".
  Alleen "Uitslag ontbreekt", "Wikipedia wacht" en "Wikipedia wijkt af" staan als tag in de regel; "Aangepast" staat alleen in het filter en op de pagina van de wedstrijd.
- **Waarom:** "Gespeeld" naast elke uitslag herhaalt zich, en "Aangepast" vraagt geen actie.
- **Alternatieven:** de kolommen samenvoegen en alle tags houden.

## Datum, tijd, competitie en ronde staan als één regel onder de naam van de wedstrijd

- **Datum:** 8 november 2026
- **Besluit:** de lijst heeft geen kolommen Datum en Competitie meer.
  Onder de naam staat één korte regel zonder jaar, zoals "za 1 nov, 20.00 · Eredivisie, ronde 11"; een wedstrijd zonder tijd toont alleen de korte datum.
- **Waarom:** de kolommen herhaalden zich in elke regel en namen op een telefoon de meeste ruimte.
- **Alternatieven:** groeperen per maand (veel tabellen voor een schermlezer); kortere tekst in aparte kolommen; de competitie alleen noemen als het niet de Eredivisie is.
- **Later:** deze beslissing vervangt de kolommen Datum en Competitie die onder de naam inklapten (zie de beslissing over de lijst in het beheer van eerder).

## De kaart Het moeilijkst is een eigen kaart onder Gemiddeld resultaat, berekend met `hardestOf`

- **Datum:** 9 november 2026
- **Besluit:** de zijkolom van Tegenstanders toont onder `TopPointsCard` de zachte kaart `HardestCard`, die niets rendert als `hardestOf` in `src/opponents.ts` geen plaatsen geeft.
  `hardestOf` gebruikt dezelfde punten (`pointsOf`), hetzelfde minimum (`topPointsMinimum`) en dezelfde volgorde op de echte verhouding als `topPointsOf`, maar dan laag naar hoog, met de vijf laagste, zonder database.
  Heeft minder dan `topPointsClubs` (10) clubs het minimum, dan zijn `places` leeg en `played` 0.
  De regels voor wat bezoekers zien staan in _De kaart Het moeilijkst toont de vijf clubs met de minste punten, vanaf 10 clubs_ in `redactie.md`.
- **Waarom:** een eigen kaart en een eigen functie houden de top 10 zoals hij was, en de kaart verdwijnt zonder lege staat, want een zin "geen clubs" zou hier niets toevoegen.
- **Alternatieven:** `topPointsOf` laten kiezen tussen boven- en onderkant (de teruggegeven vorm wordt dan voor twee dingen gebruikt); de kaart een zin laten tonen als er te weinig clubs zijn.
- **Later:** zie _De kaarten Het makkelijkst en Het moeilijkst tonen een vaste top 5_ (27 november 2026): het minimum van 10 clubs is weg, en `hardestOf` geeft een plaats aan elke club die meetelt, hoogstens vijf.

## Het aantal toeschouwers staat als feit op de pagina van een wedstrijd, met de bron en de melding dat het een schatting is

- **Datum:** 9 november 2026
- **Besluit:** de pagina van een gespeelde wedstrijd toont "Toeschouwers" bij de feiten, thuis en uit: een getal met punten als duizendtallen, "Zonder publiek" bij `0` en niets bij een leeg veld.
  Onder de pagina staat de zin "Het aantal toeschouwers is een schatting, volgens Wikipedia." zodra er een aantal is.
  `Match` en `ShortMatch` en de lijsten tonen het niet (#416).
- **Waarom:** het is een feit over één wedstrijd waar weinig supporters in een lijst op letten, en een lijst wordt er op een telefoon vier regels langer van.
  Redacteuren van Wikipedia schatten het aantal en stellen het bij, dus we noemen het een schatting.
- **Alternatieven:** het aantal in de regel van elke wedstrijd; "onbekend" tonen bij een leeg veld.
- **Later:** zie _De zin over de schatting van het aantal toeschouwers gaat overal weg_ (30 november 2026): de zin staat niet meer onder de pagina.
  Het feit "Toeschouwers" en de bronvermelding blijven.

## De kaart Selectie toont de spelers uit de verslagen alleen als ze de beste bron zijn

- **Datum:** 9 november 2026
- **Besluit:** de kaart Selectie toont een speler met de bron `verslag` alleen als `verslag` de beste bron van het seizoen is in `squad_completeness` (`cardPlayers` in `src/season-squad.ts`, #935).
  "Alle spelers" toont iedereen uit de verslagen, wat de bron van het seizoen ook is.
  - Bij `verslag` zegt de zin onder de kop waar de lijst vandaan komt, zonder percentage:
    "We kennen 25 spelers van dit seizoen, uit de verslagen. Wie niet speelde, ontbreekt waarschijnlijk."
    Er komt geen bronvermelding bij, want de gegevens zijn van onszelf.
  - Zonder rugnummers en posities is de kaart één lijst met alleen namen, zonder koppen.
  - Een seizoen zonder rij blijft "onbekend" zonder lijst.
- **Waarom:** een seizoen met verslagen mag geen leeg vak hebben, maar een lijst uit de zwakste bron mag niet naast een echte selectie staan: een gemengde lijst zegt niet meer waar de spelers vandaan komen.
- **Alternatieven:** spelers uit verslagen onder een echte selectie bijvoegen; spelers groeperen naar wat de verslagen zeggen, zoals doelmannen uit de opstelling (gokwerk).
- **Later:** zie _De kaart zegt dat de redactie het zegt_ (26 november 2026): bij een selectie die volgens de redactie compleet is, toont de kaart alle spelers.

## De homepage kiest zijn kaartvlakken op soort inhoud, en dit geldt alleen voor de homepage

- **Datum:** 9 november 2026
- **Besluit:** op de homepage is het eigen stuk van de redactie warm, zijn nieuws, discussies en podcasts wit (redactionele inhoud) en zijn Wedstrijden en Stand zacht (wedstrijdcijfers naast de hoofdkolom).
  `ArticleCard` krijgt warm als standaardvlak, want het wordt alleen op de homepage gebruikt.
  `MatchesCard` en `StandingsCard` krijgen zelf het zachte vlak, want ze worden alleen op de homepage gebruikt (#979).
- **Waarom:** het eigen stuk van de redactie is iets opmerkelijks (regel 3 van _De vier vlakken van een kaart hebben een betekenis_), en Wedstrijden en Stand vullen de pagina aan (regel 4).
  De regel "de blokken van de homepage zijn allemaal wit" gaf de homepage te weinig aanwijzingen over wat bij elkaar hoort.
  Een kaart die alleen op één plek staat, krijgt zijn vlak in het onderdeel zelf, zodat de pagina er niets voor hoeft door te geven.
- **Geen algemene regel:** het vlak van een kaart hangt van de pagina af.
  Wat voor de homepage klopt, hoeft niet te kloppen voor de pagina's van wedstrijden, spelers en statistieken: daar zijn cijfers de hoofdinhoud, en een pagina met alleen zachte of blauwe kaarten helpt niemand.
  De regels van 1 november 2026 blijven daar zoals ze zijn.
- **Stand, eigen rij:** de lichtblauwe vulling van onze eigen rij (`--hf-colour-background-highlight`) haalt 1,11:1 op het zachte vlak (op wit 1,21:1).
  Dat blijft zo: de vulling is decoratief, en de donkerblauwe balk aan het begin van de rij en de tekst maken de rij herkenbaar.
- **Donker:** zacht en wit zijn daar gelijk (blauw-900), dus alleen Van de redactie verandert (warm is blauw-800).
  Het scheiden van de vlakken in donker is een eigen issue.
- **Contrast:** alle tekst haalt minstens 5,9:1, in licht en in donker.
  De randen van de kaarten en de lijnen tussen rijen zijn decoratief.
- **Alternatieven:** `surface="warm"` meegeven vanuit `page.tsx` en `ArticleCard` zacht laten; Wedstrijden en Stand alleen op de homepage zacht maken met een prop of een `surface` vanuit de pagina (beide: meer code op de pagina voor een onderdeel dat nergens anders staat); de eigen rij in Stand een sterkere vulling geven (niet nodig, de balk draagt de betekenis); alle homepagekaarten wit laten.

## De kaart Laatste nieuws toont de koppen van de laatste 3 dagen, minstens 5 en hoogstens 20

- **Datum:** 9 november 2026
- **Besluit:** de kaart Laatste nieuws op de homepage toont de koppen van de 72 uur tot nu, minstens 5 en hoogstens 20.
  Onder de kop staat "N artikelen over de laatste T dagen".
  T is de ouderdom van de oudste getoonde kop in hele dagen, naar boven afgerond, minstens 1, met enkelvoud bij 1 ("1 artikel", "de laatste dag").
  De regel heeft de stijl `meta`.
  De link onder de lijst heet "Al het nieuws".
- **Waarom:** op acceptatie (25 oktober tot 9 november 2026, 106 koppen) had een venster van 3 dagen minstens 3, meestal 15 en in 90% van de uren hoogstens 21 koppen, met een piek van 51 na de 5-3 tegen Feyenoord.
  Tien vaste koppen verborgen toen 33 koppen, en reikten op rustige dagen een week terug.
  Met 3 dagen en 5 tot 20 toont de kaart meestal 16 koppen, en knipt het maximum in ongeveer 16% van de uren af.
  Een T die de echte ouderdom van de lijst volgt, klopt altijd, ook als de 5 of de 20 de lijst bepaalt.
  Een venster van 72 uur verspringt niet om middernacht, anders dan kalenderdagen.
  "Al het nieuws" is beter Nederlands dan "Alle nieuws".
- **Gevolg:** `getHeadlines` haalt de 20 nieuwste koppen op (vijf minuten in het geheugen), en `headlinesOfTheWindow` in `src/headlines.ts` kiest er bij elk bezoek de lijst uit, zodat het venster met de klok meeloopt.
  `firstHeadlines` is vervangen door `fewestHeadlines`, `mostHeadlines` en `headlineWindowDays`.
- **Alternatieven:** 4 dagen met hoogstens 30 koppen (meer nieuws, maar een langere homepage).
  Altijd "3 dagen" in de regel, ook als de lijst verder teruggaat of korter is.
  De regel weglaten als de 5 of de 20 geldt.
  Kalenderdagen in Nederlandse tijd, of "vandaag" bij één dag.
  De regel in dezelfde grootte als de koppen.

## De kaart Wedstrijden op home toont de vorige ontmoeting, de vorm van de tegenstander en de scheidsrechter

- **Datum:** 9 november 2026
- **Besluit:** onder de clubs van de volgende wedstrijd staan twee regels in kleine tekst, en de regel van een gespeelde wedstrijd eindigt met de scheidsrechter:
  - "Vorige keer: 12 apr 2026, 2–1": de laatste gespeelde wedstrijd tegen die club op dezelfde grond (thuis of uit), uit alle competities en alle seizoenen, met het archief van de oude fansite erbij.
    De thuisclub staat eerst in de uitslag.
    De uitslag is vet in de kleur van de uitkomst voor sc Heerenveen, en een schermlezer hoort "2 tegen 1".
    Zonder eerdere ontmoeting is er geen regel.
  - "Vorm <club>: W G V W G": de laatste vijf competitieuitslagen van de tegenstander, de oudste eerst, uit `league_results` (met onze eigen wedstrijden erbij).
    Er zijn er minder dan vijf als de tegenstander er minder speelde, en geen regel zonder uitslag, zoals bij een bekertegenstander uit een lagere divisie of een promovendus in de eerste ronde.
    Er is geen terugval op vorig seizoen.
  - De scheidsrechter staat zonder label aan het eind van de laatste regel: "Eredivisie · Speelronde 2 · Danny Makkelie".
    De volgende wedstrijd toont hem ook als Wikipedia hem al noemt (de projecteigenaar, 9 november 2026); zonder naam toont een wedstrijd niets.
  - Geen kop, geen doelpuntenmakers en dus geen legenda in dit deel van de kaart.
  - De bronregel van de kaart vervalt.
    De kaart Stand heeft de bronvermelding "Wedstrijden en stand: Wikipedia", met het archief erbij als de vorige ontmoeting daaruit komt (`WikipediaCredit` met `archive`).
    Eén regel voor de twee kaarten naast elkaar voldoet aan principe 4 van de Redactie: de bron staat op de pagina.
- **Waarom:** supporters vragen zich voor een wedstrijd af hoe het de vorige keer ging en hoe de tegenstander speelt.
  De scheidsrechter is een feit dat in de media bij elke wedstrijd staat.
  De query en de tests staan in `apps/site/src/upcoming-match.ts` en `findPreviousMeeting` in `packages/db`, en de kaart krijgt ze van de pagina, zodat `MatchesCard` geen database kent.
  Als de query mislukt, staat de kaart zonder de twee regels en logt de site waarom.
- **Gevolg:** de scheidsrechter staat alleen op de kaart op home.
  De lijsten Wedstrijden en de pagina's van clubs tonen hem niet; de projecteigenaar kijkt later of dat ook moet.
  `Match` heeft de props `referee` en `extra` (zie de beslissing in `designsysteem.md`).
- **Alternatieven:** de vorm laten terugvallen op vorig seizoen (een andere ploeg en een andere stand); alleen competitiewedstrijden tellen voor "Vorige keer" (mist de bekerontmoeting van vorige maand); een eigen kop met een tabel (te zwaar voor de kaart); de scheidsrechter meteen in elke lijst (de regel wordt overal een regel langer, wat #416 juist wilde voorkomen).
- **Later:** zie _De kaart Wedstrijden op home toont de wedstrijden zoals de pagina Wedstrijden_ (17 november 2026): de vorige ontmoeting en de vorm van de tegenstander vervallen op home, en de vorige wedstrijd toont geen scheidsrechter meer.

## Een redacteur kan een twijfelgeval of een bericht dat het filter weghoudt op de site zetten

- **Datum:** 9 november 2026
- **Besluit:** `items` krijgt `approved_at` en `approved_by` (de moderator).
  Een bericht staat op de site als `hidden_at IS NULL` en (`relevance = 'relevant'` of `approved_at IS NOT NULL`).
  Verbergen wint van goedkeuren.
  De importer raakt `approved_at` en `approved_by` nooit aan, ook niet als het filter later anders oordeelt.
  `isShown` in `@fansite/db/queries` en `isOnSite` in `apps/site/src/beheer/items.ts` volgen die regel, en een goedgekeurd bericht telt ook mee bij een verhaal met meerdere versies.
- **Besluit:** elke moderator met een beheerrol (dezelfde rollen als bij verbergen) kan een twijfelgeval of een "niet over de club"-bericht goedkeuren, zonder reden, met de knop "Op de site zetten".
  Het logboek (`audit_log`) krijgt de acties `item.approve` en `item.unapprove`.
- **Besluit:** een goedgekeurd bericht kan weer van de site worden gehaald met "Terug naar het oordeel van het filter": `approved_at` en `approved_by` worden leeg, en het bericht is weer wat het filter zei.
  Een bericht dat de import `relevant` vond, is niets om goed te keuren: `approveItem` doet er niets mee (`unchanged`).
- **Waarom:** een eigen kolom overleeft elke import en laat in de database zien wie het deed.
  Zonder reden is het één klik, en het logboek bewaart wie en wanneer.
  De moderator hoeft geen gelijk te halen op het filter.
- **Alternatieven:** `relevance` zelf overschrijven (gaat tegen de import in, die het bij elke run opnieuw bepaalt); een reden verplichten zoals bij verbergen; de goedkeuring laten vervallen als het filter van mening verandert (een keuze van een mens verdwijnt dan ongemerkt).
- **Gevolg:** het beheer heeft geen scherm voor het logboek, dus de twee acties staan alleen in `audit_log`.

## Het zicht op de kwaliteit komt eerst in het beheer

- **Datum:** 9 november 2026
- **Besluit:** de pagina met de kwaliteit van de gegevens per seizoen, `/beheer/kwaliteit`, is alleen voor de redactie (#972).
  Later krijgt elke seizoenspagina een zin over wat we weten, zoals de kaart Selectie al doet.
- **Waarom:** de werklijsten zijn voor de redactie, en een bezoeker heeft genoeg aan één zin.
- **Alternatieven:** de tabel meteen openbaar.
- **Later:** de pagina met de gaten per seizoen staat sinds 16 november 2026 op `/beheer/wedstrijden/kwaliteit` (#1304); zie _De kwaliteit van wedstrijden staat onder Wedstrijden, en elk onderwerp krijgt zijn eigen kwaliteitslijst_.

## De werklijsten van de kwaliteit zijn eigen pagina's, en een cel zegt in woorden wat ze telt

- **Datum:** 9 november 2026
- **Besluit:** een werklijst heeft een eigen adres, `/beheer/kwaliteit/<seizoen>/<lijst>`, en is geen filter van `/beheer/wedstrijden` (#972).
  De tabel van de seizoenen is een `DataTable` met tekst waarvan elke kolom kan inklappen.
  Een cel is daarom een hele zin, zoals "2 doelpunten zonder speler" en "Geen spelers", en geen los getal.
  De tabel heeft zes kolommen: de koppelingen naar de werklijsten staan samen in de laatste, Te doen.
  `similarPersons` staat nu in `@fansite/db/persons`, zodat de site en de importer dezelfde functie gebruiken.
- **Waarom:** de lijst van `/beheer/wedstrijden` opent op wat er vandaag te doen is, en haar filters gaan over de uitslag en over Wikipedia.
  Vier filters erbij maken haar drukker voor wie een uitslag invult.
  Een tabel met zes kolommen past niet op een telefoon, en het beheer schuift nergens opzij.
  Met een kolom voor elk getal, negen in totaal, paste ze ook niet in de brede kolom van een bureaublad.
  Een ingeklapte cel staat zonder haar kolomkop onder het seizoen, dus ze moet zelf zeggen wat ze telt.
- **Gevolg:** de rijkop van een tabel met tekst houdt in het designsysteem ruimte voor zeven tekens (`data-table.css`).
  Zonder die regel brak de tabel een seizoen als `2025/26` in tweeën, naast kolommen vol tekst.
- **Alternatieven:** vier filters erbij in `/beheer/wedstrijden`; een tabel met getallen en afkortingen die opzij schuift; `similarPersons` in de site nog een keer schrijven.
- **Later:** zie _De pagina Kwaliteit is een werktabel met een kolom per deel van de gegevens_ (12 november 2026): de zinnen per seizoen en de werklijsten maken plaats voor een tabel met een teken per gat (#1163).
- **Later:** het adres van een werklijst, `/beheer/kwaliteit/<seizoen>/<lijst>`, bestaat sinds 16 november 2026 niet meer, ook niet als doorverwijzing; zie _De kwaliteit van wedstrijden staat onder Wedstrijden, en elk onderwerp krijgt zijn eigen kwaliteitslijst_ (#1304).

## Spelers voegt de redactie toe door een persoon te kiezen of te maken

- **Datum:** 9 november 2026
- **Besluit:** de redactie voegt een speler toe aan een seizoen door een bestaande persoon te kiezen of een nieuwe te maken, met voor- en achternaam, rugnummer, positie en een optionele Wikipedia-pagina (#1020).
  Land, geboortegegevens en vertrek blijven bij de import.
- **Waarom:** dezelfde persoon in meer seizoenen telt als één doelpuntenmaker (#716), en de import leest de rest.
- **Alternatieven:** alleen bestaande personen (een speler zonder pagina zou onmogelijk zijn), of alleen een vrije naam per seizoen (geen persoon, dus een gesplitste doelpuntenmaker).

## Een speler van de redactie is zichtbaar voor bezoekers, met de bron `redactie`

- **Datum:** 9 november 2026
- **Besluit:** hij staat in de selectie en bij de doelpuntenmakers, met de bron `redactie`, zoals een wedstrijd van de redactie (#999).
  De pagina Spelers toont hem met dezelfde bronvermelding als de andere spelers: de bron staat in de gegevens, niet in een eigen regel op de pagina.
- **Waarom:** een doelpunt zonder speler op de site is een gat dat we juist willen dichten.
- **Alternatieven:** alleen in het beheer te kiezen, maar dan blijft de selectie onvolledig voor bezoekers.

## Het formulier van een speler zoekt eerst een persoon, en weigert wat het niet veilig kan

- **Datum:** 10 november 2026
- **Besluit:** `/beheer/spelers/nieuw` heeft een zoekformulier met methode GET, en wat het vindt staat als `Select` "Persoon" in het formulier van de speler, met "Een nieuwe persoon" als laatste keuze (#1020).
  - **Verplicht is alleen de achternaam** van een nieuwe persoon.
    Voornaam, tussenvoegsel, Wikipedia-pagina, rugnummer en positie mogen leeg blijven.
  - **De Wikipedia-pagina** is de titel van het artikel, zoals de redactie hem invult.
    De site vraagt Wikipedia niets, en een adres in plaats van een titel wordt geweigerd.
  - **Aanpassen:** een andere naam geldt ook voor de persoon, in elk seizoen.
    **Later:** sinds 12 november 2026 geeft het formulier van een persoon zijn nieuwe naam ook aan zijn speler in elk seizoen; zie _Het formulier van een persoon geeft een nieuwe naam aan elk seizoen_.
    Een pagina geeft een persoon zonder titel zijn titel, en een speler zonder persoon de persoon van die titel.
    Een pagina van een andere persoon, en een andere pagina voor een persoon die er al een heeft, weigert het formulier.
    **Later:** sinds 10 november 2026 heeft de weigering van een pagina van een andere persoon een link naar het samenvoegen; zie _De redactie voegt twee personen samen in het beheer_.
    Een speler zonder persoon en zonder pagina krijgt bij het aanpassen geen persoon.
  - **Uit de selectie halen** zet `in_squad` uit en laat de rij staan, na een bevestiging in een uitklapblok.
    Een speler met een doelpunt, een optreden in een verslag of cijfers in de tabel kan niet weg: de pagina toont dan geen knop, en zegt waarom.
  - **De lijst** van een seizoen is een `DataTable` met tekst waarvan elke kolom behalve de naam kan inklappen.
    Een cel zegt daarom in woorden wat ze bevat, zoals "Rugnummer 7" en "Positie onbekend".
  - **Het logboek** krijgt `player.add`, `player.edit` met wat er veranderde, of `player.remove`; een opslag die niets verandert, schrijft niets.
- **Waarom:** een zoeklijst als gewone `Select` werkt zonder JavaScript en met elk hulpmiddel, en het designsysteem heeft geen zoekveld met suggesties.
  De seizoenen tot 2006 hebben geen rugnummers en vaak geen posities, dus die velden kunnen niet verplicht zijn.
  Twee personen samenvoegen raakt doelpunten in elk seizoen en heeft een eigen issue (#1027).
  **Later:** sinds 10 november 2026 voegt de redactie twee personen samen in het beheer (#977); zie _De redactie voegt twee personen samen in het beheer_.
  Een speler met doelpunten hoort bij het seizoen: zijn vertrek uit de selectie leest de import.
- **Gevolg:** wat de import doet met een speler die de redactie toevoegde of aanpaste, regelt #1022; tot dan kan een run een aangepast veld van een speler uit Wikipedia overschrijven.
  De link vanuit een doelpunt en vanuit de werklijst naar dit formulier komt met #1021.
- **Later:** die link is er: zie _De weg naar een nieuwe speler begint bij de plek waar hij ontbreekt_ (9 november 2026) en _De link naar een nieuwe speler opent een nieuw tabblad_ (10 november 2026).
- **Alternatieven:** een `datalist` bij een tekstveld (schermlezers lezen de suggesties niet overal voor).
  Elke persoon in één lijst (duizenden keuzes).
  Bij het aanpassen een speler naar de persoon van een andere pagina verplaatsen (een stille samenvoeging).
  Elke speler zonder persoon bij het aanpassen een persoon geven (dezelfde oude speler zou in elk seizoen een eigen persoon krijgen).
- **Later:** zie _De naam van een speler hoort bij de persoon, de tekst op een regel is de naam van de bron_ in `hosting-en-data.md` (26 november 2026): een andere naam gaat alleen naar de persoon, en een speler zonder persoon die een andere naam krijgt, krijgt een persoon.
  Het formulier weigert bij het aanpassen geen naam meer.

## De weg naar een nieuwe speler begint bij de plek waar hij ontbreekt

- **Datum:** 9 november 2026
- **Besluit:** de kiezer van de speler in het doelpunt en de werklijst "doelpunten zonder speler" van de pagina Kwaliteit leiden naar het formulier van een speler (#1021).
  De redactie komt daarna terug bij de wedstrijd.
- **Waarom:** de redactie merkt een ontbrekende speler op in de wedstrijd of in de lijst, niet op een pagina met alle spelers.
- **Alternatieven:** een speler in het doelpunt zelf aanmaken (een formulier in een formulier, minder toegankelijk).

## De link naar een nieuwe speler opent een nieuw tabblad

- **Datum:** 10 november 2026
- **Besluit:** de link "De speler staat er niet in? Voeg hem toe aan de selectie van `<seizoen>`" in de kaart Doelpunten van een wedstrijd opent `/beheer/spelers/nieuw` in een nieuw tabblad, en de naam van de link zegt dat (#1021).
  - **De weg terug:** het adres heeft het nummer van de wedstrijd (`wedstrijd`).
    Na het opslaan, en met "Annuleren", komt de redactie in dat tabblad op het formulier van die wedstrijd, met een melding.
    Het nummer telt alleen als de wedstrijd bestaat en bij het seizoen van de speler hoort (`findReturnMatch` in `src/beheer/player-return.ts`); anders eindigt het formulier op de lijst van de spelers.
  - **Het eerste tabblad** houdt wat de redactie al invulde.
    Elke keer dat de redactie daar terugkomt, vraagt de pagina de selectie opnieuw aan de server (`router.refresh`).
    De nieuwe speler staat dan in de kiezer van elk doelpunt.
    Zonder JavaScript gebeurt dat niet: de redactie gaat dan verder in het nieuwe tabblad.
  - **De link staat één keer** in de kaart, onder de uitleg, en niet bij elk doelpunt.
  - **De werklijst** leidt naar de kaart Doelpunten van de wedstrijd (`#doelpunten`) en toont in een eigen kolom de naam waarmee elk doelpunt binnenkwam.
    Een seizoen zonder spelers krijgt een zin boven de rijen, met een link naar de spelers van dat seizoen.
- **Waarom:** een doelpunt van ons zonder speler kan het formulier niet opslaan, dus eerst opslaan en dan naar de speler gaan werkt juist niet in het geval waar het om gaat.
  Een nieuw tabblad laat het formulier staan zoals het is, ook zonder JavaScript.
  Een link die een tabblad opent zonder dat te zeggen, verrast wie een schermlezer gebruikt.
  Eén link is genoeg: de pagina gaat over één wedstrijd en één seizoen, en een link per doelpunt herhaalt hetzelfde adres.
- **Alternatieven:** het formulier eerst opslaan (weigert op het doelpunt zonder speler, en vraagt een reden voor een half ingevuld formulier).
  De invoer bewaren in `sessionStorage` en na terugkomst terugzetten (werkt alleen met JavaScript, en de invoer van een ander bezoek kan blijven hangen).
  De invoer bewaren op de server als concept (een tabel erbij voor iets wat minuten leeft).
  Een link bij elk doelpunt.

## De kaart Selectie heeft een eigen zin voor een lijst uit doelpunten en van de redactie

- **Datum:** 10 november 2026
- **Besluit:** is de beste bron van het seizoen `doelpunten` of `redactie`, dan zegt de zin onder de kop:
  "We kennen N spelers van dit seizoen: wie scoorde of door de redactie is toegevoegd.
  De selectie is niet compleet." (#1040).
  De zinnen voor de andere bronnen veranderen niet.
  Beheer rekent de rij van het seizoen opnieuw uit na het toevoegen, wijzigen en uit de selectie halen van een speler.
  Mislukt dat, dan blijft de wijziging van de speler staan en komt er een waarschuwing in het logboek.
- **Waarom:** de lezer ziet waar de lijst vandaan komt, zoals bij de verslagen.
  De zin van `weinig` ("vooral wie scoorde of overkwam") klopt niet voor spelers die de redactie toevoegde.
  De kaart leest alleen de rij (_De kaart Selectie toont de spelers uit de verslagen alleen als ze de beste bron zijn_): de fix zit in de beoordeling.
- **Alternatieven:** de bestaande zin van `weinig` houden; Beheer laten falen als de rij niet lukt (een speler die de redactie niet kan toevoegen om een reden die haar niet raakt).
- **Later:** zie _De kaart zegt dat de redactie het zegt_ (26 november 2026): telt de markering van de redactie, dan geldt haar zin, bij elke beste bron.

## De kaart Selectie toont de positie en het land van het seizoen, en anders die van de persoon

- **Datum:** 10 november 2026
- **Besluit:** `listSeasonPlayers` geeft de positie van de rij van het seizoen, en anders de linie van de persoon (#1051).
  Het land werkt op dezelfde manier: `players.country`, en anders `persons.country`.
  Een speler zonder beide staat onder "Positie onbekend", zoals eerder, en een speler zonder land houdt een lege plek.
  Het besluit over de gegevens zelf staat in `importer.md`, onder _Een persoon heeft een linie en een land, en een seizoen kan afwijken_.
- **Waarom:** een speler zonder positie in een seizoen viel weg uit de lijst per positie, terwijl we zijn linie wel kenden.
- **Alternatieven:** de linie van de persoon naar elke rij van een seizoen kopiëren (dezelfde gegevens op tientallen plekken, en een verbetering komt niet overal aan).
- **Later:** sinds 16 november 2026 (#1287) geeft `listSeasonPlayers` het land van de persoon, en anders dat van de rij; zie _Een speler heeft in elk seizoen het land van zijn persoon_ in `importer.md`.
  De positie blijft zoals hier.

## Het beheer zet de linie en het land van een persoon in het formulier van een speler

- **Datum:** 10 november 2026
- **Besluit:** het formulier van een speler heeft onder "Wie" de velden "Linie" en "Land", elk met de keuze "Onbekend" (#1051).
  Een waarde die afwijkt van wat de persoon heeft, krijgt de bron `manual`, en de importer vervangt hem nooit.
  Leegmaken haalt de waarde en de bron weg, zodat de importer hem bij de volgende run weer aanvult.
  Een waarde die de redacteur niet verandert, houdt zijn bron.
  De wijziging staat in het logboek van het beheer, in de regel van de speler (`player.edit` of `player.add`): "linie van de persoon: geen → verdediger".
  "Positie" onder "In dit seizoen" blijft het veld voor een seizoen dat afwijkt.
- **Eigen keuzes bij het bouwen:**
  - **Toevoegen:** het formulier dat een speler toevoegt, weet niet wat een persoon uit de lijst al heeft.
    "Onbekend" laat daar dus staan wat de persoon heeft, en alleen een gekozen waarde verandert iets.
  - **Geen persoon:** een speler zonder persoon heeft de twee velden niet.
    Krijgt hij in dezelfde keer een persoon, via een Wikipedia-pagina, dan houdt die persoon wat hij heeft.
  - **Het land** is een gewone keuzelijst op de Nederlandse naam, met de landcode erachter: "Nederland (NL)".
    De namen komen uit `Intl.DisplayNames` op de server, en de codes uit `@fansite/shared/countries`.
    Een keuzelijst van de browser werkt met toetsenbord en schermlezer, en wie de eerste letters typt, vindt het land.
  - **Samenvoegen:** voegt de importer twee personen samen, dan gaat een linie of land van de redactie voor op een van een andere bron.
- **Waarom:** de redactie verbetert zo één keer wat voor elk seizoen geldt, op de plek waar ze de speler al aanpast.
- **Alternatieven:** een eigen pagina per persoon (meer dan dit issue vraagt; de werklijst van #1053 komt daarvoor).
  Een zoekveld met suggesties voor het land (vraagt JavaScript en eigen toetsenbordgedrag, voor een lijst die de browser al goed bedient).
  Een bestand met Nederlandse landnamen in de repository (250 namen die de runtime al kent).

## Acceptatie is voorlopig de leidende omgeving voor wat de redactie invult

- **Datum:** 10 november 2026
- **Besluit:** wat het beheer op acceptatie invult, komt in productie doordat productie eenmalig start met de database van acceptatie.
  Er komt dus geen lijst in de repository voor wat de redactie invult, en geen uitvoer om over te nemen.
  Het besluit geldt voor #1051, #1052 en #1053; de overdracht zelf hoort bij de lancering (#33).
- **Waarom:** de redactie vult de linies en landen één keer in, op de omgeving die er nu is.
- **Alternatieven:** lijsten in de repository (`personLines` en een lijst voor landen) waar elke omgeving ze uit leest.
  Op productie opnieuw invullen.

## Een werklijst in het beheer vult de linie en het land van personen aan

- **Datum:** 10 november 2026
- **Besluit:** de redactie vult de gaten in op `/beheer/kwaliteit/personen`, een pagina van het beheer, en niet in een gesprek met een agent (#1053).
  **Later:** sinds 12 november 2026 staat deze lijst op `/beheer/kwaliteit/personen/snel`, en is `/beheer/kwaliteit/personen` de tabel van personen; zie _De tabel van de personen telt vijf gegevens per persoon_.
  De pagina heeft twee lijsten, de personen zonder linie en de personen zonder land, met bovenaan hoeveel er nog zijn.
  Een rij heeft vier knoppen voor de linie, of een keuzelijst van landen met een knop, en slaat op bij een tik.
  - **Opslaan bij de rij:** de lijst is een onderdeel in de browser, en elke rij heeft een eigen formulier.
    Een keuze slaat alleen die rij op, haalt haar uit de lijst en laat de andere rijen staan zoals de redactie ze achterliet.
    De pagina laadt daarbij niet opnieuw.
    Een regel boven de lijst zegt wat er is opgeslagen en hoeveel er nog zijn, ook voor een schermlezer, en de focus gaat naar de volgende persoon.
    Een fout staat bij de rij zelf en krijgt de focus.
    Zonder JavaScript is een keuze een gewone POST, waarna de pagina de lijst van dat moment toont.
  - **Alleen wat leeg is:** de lijst vult aan en verbetert niet.
    Heeft de persoon de linie of het land intussen al, van een import of van een andere beheerder, dan verandert er niets en zegt de rij dat.
    Verbeteren doet de redactie in het formulier van een speler.
  - **Overslaan:** "Sla over" zet de persoon onderaan het deel van de lijst dat op het scherm staat.
    Dat onthoudt alleen de browser: laadt de pagina opnieuw, dan staat de persoon weer op zijn plek.
  - **Het land:** een keuzelijst van de browser met twee groepen, eerst de landen die onze personen al hebben en dan de andere, elk op naam met de landcode erachter.
    Kiezen en opslaan zijn twee stappen: een lijst die bij elke keuze opslaat, slaat met het toetsenbord bij elke pijltjestoets op.
  - **Volgorde en delen:** de personen van de nieuwste seizoenen staan eerst, daarna op naam, en wie in geen selectie staat komt laatst.
    Een lijst van meer dan 50 personen staat in delen van 50, met een link naar het volgende deel.
  - **Grote knoppen:** het beheer is compact, met knoppen en velden van 36 pixels hoog.
    Deze lijst is voor een duim op een telefoon, dus de kaarten van de lijst zetten de hoogte terug op 44 pixels, met het token `--hf-size-control`.
  - **Het logboek:** een keuze schrijft de nieuwe actie `person.edit`, met de persoon in `item_id` en de naam en de waarde in `detail`.
    De migratie `0067_add_person_edit_action` voegt de actie toe.
    De keuze krijgt de bron `manual` (`setEditorsPersonFacts`), die geen import vervangt.
- **Waarom:** de lijst werkt op een telefoon, laat zien hoeveel er nog is, en het antwoord staat direct in de database, met een regel in het logboek.
  Opslaan bij de rij houdt het tempo erin: bij 79 personen zonder linie is elke keer een nieuwe pagina te traag.
- **Alternatieven:** een quiz in een chat (geen overzicht, en elk antwoord moet nog worden overgezet).
  Alleen het formulier van een speler (te veel stappen per persoon).
  Na elke keuze de pagina opnieuw laden (wist wat de redactie in een andere rij al koos).
  De actie `player.edit` van een speler van de persoon gebruiken (een persoon zonder speler heeft er geen, en het logboek zou een speler noemen die niet veranderde).
  Een zoekveld met suggesties voor het land (zie het besluit over het formulier van een speler hierboven).
- **Later:** sinds 16 november 2026 staat de snelle lijst op `/beheer/spelers/kwaliteit/personen/snel` (#1305, zie _De kwaliteit van spelers en personen staat onder Spelers_).

## De redactie voegt twee personen samen in het beheer

- **Datum:** 10 november 2026
- **Besluit:** de redactie voegt twee personen van één speler samen vanuit het formulier van een speler, op een bevestigingspagina (#977).
  Een speler die van naam verandert, heeft twee personen: de ene met de oude naam, de andere met de nieuwe.
  Tot nu toe was een samenvoeging een regel in `personTitleAliases`, en dus een pull request.
  - **Twee wegen, één pagina:** de weigering "Deze pagina hoort bij een andere persoon" heeft een link naar het samenvoegen met die persoon.
    Daarnaast heeft het formulier het blok "Dezelfde persoon als", waarin de redactie de andere persoon zoekt en kiest.
    Beide leiden naar `/beheer/spelers/samenvoegen`.
  - **De code van de importer:** het beheer voegt samen met `mergePersonInto` en `mergePlayerInto` uit `@fansite/db/person-merge`.
    `mergeChosenPersons` doet dat in één transactie met de regel in het logboek, en `planPersonMerge` rekent vooraf uit wat er gebeurt.
  - **De redactie kiest wie blijft:** de standaard is de persoon met een artikel op de Nederlandse Wikipedia, anders de oudste, en een link wisselt de twee om.
    De titel van de persoon die verdwijnt staat daarna in `person_pages`, zodat de import hem bij dezelfde persoon vindt.
  - **Welke waarde blijft:** een waarde van de redactie gaat voor, dan die van de persoon die blijft, en een leeg veld wordt uit de andere persoon gevuld.
    Dat is de regel van `mergePersonInto` sinds #1051, nu in `mergedPersonValues`; de bevestigingspagina toont elk verschil vooraf.
    De regel geldt nu ook voor de Wikipedia-pagina: blijft een persoon zonder pagina, dan krijgt hij de pagina van de andere.
    De importer liet altijd de persoon met de titel blijven, dus daar verandert niets.
  - **Geen ongedaan maken:** de bevestigingspagina en één regel `person.merge` in het logboek zijn de bescherming.
    De regel noemt beide personen met nummer, naam en titel, de spelersrijen en titels die verhuisden, de aantallen en de waarden die verdwenen.
    De migratie `0068_add_person_merge_action` voegt de actie toe.
  - **De knop noemt beide personen:** op de knop staat "Voeg X samen met Y", niet alleen "Voeg samen".
    Twee personen met dezelfde naam krijgen hun nummer erachter.
  - **Een tabel van drie kolommen:** het gegeven, de persoon die blijft en de persoon die verdwijnt, met kopcellen.
    Wat er daarna geldt, staat in zinnen onder de tabel, zodat de tabel op een telefoon past.
- **Waarom:** een samenvoeging die een pull request vraagt, is bij elke naamswijziging werk voor een Builder.
  Twee manieren om samen te voegen kunnen elkaar tegenspreken, dus het beheer en de importer delen één functie.
  Een vaste regel voor wie blijft, faalt bij twee personen zonder artikel of met twee artikelen.
  Terugdraaien vraagt een kopie van de verdwenen persoon en van elke verhuisde rij, en dat is veel meer werk dan een samenvoeging die zelden voorkomt.
  Een knop met alleen "Voeg samen" heeft een toegankelijke naam nodig die anders is dan de tekst die je ziet; met de namen op de knop zijn die twee gelijk.
- **Alternatieven:** een aparte pagina "Personen samenvoegen", los van de rij waar de redactie het probleem ziet.
  Alleen de lijst in de code, de weg die we verlaten.
  Altijd de waarde van de persoon die blijft (een waarde die de redactie instelde, gaat dan verloren).
  Een kopie bewaren en een knop "Maak ongedaan".
  Een vierde kolom "Na het samenvoegen" in de tabel (te breed voor een telefoon).

## De lijsten van het verslagformulier volgen de opstelling en staan op volgorde

- **Datum:** 10 november 2026
- **Besluit:** de lijsten met spelers in het formulier van een wedstrijdverslag staan op rugnummer en dan naam, spelers zonder rugnummer achteraan.
  "Eruit" toont alleen wie op dat moment op het veld staat, en "Rol" toont Basis en aanvoerder niet meer zodra een andere speler van dat team hem heeft (#1061).
  Dit is een hulp met JavaScript: de server houdt zijn regels.
  - **Volgorde:** dat geldt voor Eruit, Erin, doelpunten, assists, kaarten, gemiste strafschoppen en de serie.
    De waarde van een keuze blijft het nummer van de rij van de speler; alleen de volgorde van de lijst verandert.
  - **Eruit:** de spelers met de rol Basis of Basis en aanvoerder, plus wie in een eerdere wissel erin kwam, min wie in een eerdere wissel eruit ging en min wie al een rode of geel-rode kaart had.
    Het moment is de minuut met de blessuretijd.
    Bij hetzelfde moment gaat een wissel voor een kaart, en daarna telt de volgorde van de rijen, zoals de regel in `packages/shared`.
    Is de minuut nog leeg, dan telt de rij als laatste, en een kaart zonder minuut laat niemand van het veld gaan.
    De speler die de rij nu heeft, blijft in de lijst met de toelichting "staat dan niet op het veld", zodat er niets stilletjes verdwijnt en de server de fout kan melden.
  - **Rol:** de speler die Basis en aanvoerder heeft houdt de keuze, en haalt hij hem weg, dan komt hij terug bij de anderen van dat team.
  - **Een nieuwe rij** van de opstelling heeft vanaf rij 12 de rol Bank, bij beide teams.
    Een rol die al gekozen of opgeslagen is, verandert niet.
    Een rij die niemand aanraakte, telt als leeg met de rol van zijn plaats (`isUntouchedRow` krijgt het nummer van de rij), en na het weghalen van een rij krijgt zo'n lege rij de rol van zijn nieuwe plaats.
  - **Zonder JavaScript** toont het formulier alle keuzes, op volgorde, en maakt de server de lijsten opnieuw na elke knop en elke opslag.
    De server weigert twee aanvoerders (`captain-twice`) en een wissel van een speler die niet op het veld staat (`substitution-out-not-on-pitch`), met de fout bij het veld.
    De regel in `packages/shared` kende de rode kaart al, dus de lijst Eruit en de regel zeggen hetzelfde; een test vergelijkt ze.
  - **Erin vóór Eruit:** in de tabel van de wissels staat Erin voor Eruit, in het formulier, in de volgorde van de fouten en in de teksten die de volgorde noemen.
  - **Hints:** bij Eruit en bij Rol staat een korte tekst boven de tabel die zegt wat de lijst toont, gekoppeld met `aria-describedby`.
    `Field` laat daarvoor een beschrijving staan die het veld zelf meebrengt, voor de hint en de fout van het veld.
    Een schermlezer hoort een lijst die verandert niet apart: de keuzes zijn de opties van het veld, en de bestaande regel met `role="status"` blijft alleen voor wat al werd gemeld.
- **Waarom:** de eigenaar vult het verslag in zoals de wedstrijd verliep, en een lijst met wie niet kan, kost tijd en geeft fouten pas na het opslaan.
  Op rugnummer zoeken sluit aan bij de selectie.
- **Alternatieven:** sorteren op alleen naam (past niet bij hoe de selectie bekend is); kaarten niet meetellen bij Eruit (kleiner, maar dan blijft een speler in de lijst die niet meer op het veld kan staan); de keuze verbergen zonder de server te laten weigeren (zonder JavaScript zou dan niets meer worden gecontroleerd).

## De invoer van het verslag staat in `localStorage`, met een knop om te herstellen

- **Datum:** 10 november 2026
- **Besluit:** het formulier van een wedstrijdverslag bewaart bij het verlaten van een veld alle waarden onder de sleutel `fansite-verslag-<id van de wedstrijd>` in `localStorage`, met het moment van bewaren (#1062).
  Dit is de eerste keer dat er invoer van een formulier in staat; tot nu toe stonden er alleen de themakeuze (`fansite-theme`) en het teken van het menu (`fansite-beheer`).
  - **Wat erin staat:** een JSON-tekst met `savedAt` (het moment, in milliseconden) en `values` (de velden van het formulier, zoals `readReportValues` ze leest), en niets meer: geen adres, geen naam van de redacteur en geen gegevens van bezoekers.
    Er gaat geen verzoek weg.
    De tekst wordt alleen geschreven als hij verschilt van wat er stond, en waarden die gelijk zijn aan wat de server heeft, zijn geen invoer: dan gaat de sleutel weg.
  - **Wanneer hij weggaat:** na een geslaagde opslag, bij uitloggen en na dertig dagen.
    Een geslaagde opslag gaat naar de pagina met `?gedaan=opgeslagen`, `nog-niet-klaar`, `klaar`, `ongewijzigd` of `weggehaald`, en daar haalt `ReportDraftNotice` de sleutel weg.
    Dat gebeurt één keer per opslag: de browser onthoudt onder `fansite-verslag-<id>-opgeslagen` het moment van de opslag (`report.savedAt` van de server), zodat een pagina die opnieuw opent op hetzelfde adres invoer die daarna is getypt niet weghaalt.
    Die tweede sleutel bevat alleen dat moment en gaat bij uitloggen met de andere weg.
    Bij uitloggen leidt `logOut` naar `/beheer/inloggen?uitgelogd=1`, en `AdminMarker` haalt daar alle sleutels met `fansite-verslag-` weg, op dezelfde plek en op dezelfde manier als het teken van het menu.
    Een sessie die verloopt, haalt de invoer niet weg: de inlogpagina zonder dat woord laat hem staan, want daar is hij voor.
    Na dertig dagen haalt het lezen hem weg.
  - **Bij het openen:** wijkt de bewaarde invoer af van wat de server heeft, dan staat boven het formulier een melding met `role="status"` en twee knoppen, Herstel en Weggooien.
    Niets wordt stilletjes overschreven.
    Herstel zet de waarden in het formulier, zoals de toestand van het formulier dat ook doet na een knop, en laat de sleutel staan tot de opslag.
    Weggooien haalt de sleutel weg.
    De melding steelt bij het openen de focus niet; na een keuze gaat de focus naar de melding, want de knop is dan weg.
  - **Kapot of geblokkeerd:** is `localStorage` niet beschikbaar of de tekst kapot, dan werkt het formulier gewoon, zonder foutmelding; een kapotte tekst wordt weggehaald.
  - **Zonder JavaScript** gebeurt er niets in de browser, en de server geeft de ingevulde waarden terug na een fout, zoals voorheen.
  - **Alleen dit scherm:** het snelle scherm voor het bijhouden en het scherm voor geplakte tekst bewaren niets.
  - **De privacyverklaring** noemt het bij het teken van het menu, en de README van de site beschrijft de sleutel.
- **Waarom:** de server geeft de invoer alleen terug als hij antwoordt.
  Een verbroken verbinding, een time-out of een verlopen sessie verliest hem.
  Een melding met een keuze overschrijft niets wat de server heeft.
  Het gaat om de eigen invoer van een beheerder, op zijn eigen apparaat, in het beheer, dus de belofte aan bezoekers verandert niet.
- **Alternatieven:** automatisch herstellen (kan stil verbergen wat de server heeft); bewaren op de server (een nieuwe tabel en een verzoek bij elke wijziging, meer dan nodig); bewaren bij elke toets (meer schrijven, zonder winst); de invoer ook bij een verlopen sessie weghalen, zoals het teken van het menu (dan is hij juist weg in het geval waarvoor hij er is).
- **Later:** zie _De vorige wedstrijd is de meest recente eerdere wedstrijd, over seizoenen heen, en de knop vult alleen een lege opstelling_ (10 november 2026): de browser vergelijkt met wat de pagina bij het openen van de server kreeg, en bewaart ook wat de server na een knop teruggeeft.

## De vorige wedstrijd is de meest recente eerdere wedstrijd, over seizoenen heen, en de knop vult alleen een lege opstelling

- **Datum:** 10 november 2026
- **Besluit:** een knop in het formulier van een wedstrijdverslag neemt de formatie en de rijen van onze opstelling over uit de meest recente eerdere wedstrijd met een opstelling, ook uit een ander seizoen, en alleen als onze opstelling nog leeg is (#1063).
  - **De vorige wedstrijd:** de meest recente wedstrijd van sc Heerenveen vóór deze, op de datum van de aftrap, in elk seizoen en elke competitie, met een verslag waarin spelers van ons staan (`findPreviousLineUp`).
    Op dezelfde dag telt een wedstrijd alleen met een eerdere aftrap.
    Een wedstrijd zonder verslag of zonder opstelling wordt overgeslagen; de eerste wedstrijd van de reeks heeft geen voorganger, en dan is er geen knop.
  - **Wat de knop overneemt:** de formatie van ons, en de rijen van onze spelers: de speler, het rugnummer en de rol (ook Bank en Basis en aanvoerder).
    Het rugnummer is dat van de dag van deze wedstrijd, niet dat van de vorige (zie _Een overgenomen opstelling krijgt de rugnummers van de dag van de wedstrijd_, 11 november 2026).
    Wissels, doelpunten, kaarten, strafschoppen en de serie niet, en ook niets van de tegenstander.
    Een speler die niet in de selectie van dit seizoen staat, komt terug als Andere speler met zijn naam.
    De lezing is die van het formulier zelf (`valuesOfReport`), dus wat de knop invult is wat het formulier ook zou tonen bij die wedstrijd.
  - **Een gewone knop van het formulier:** `knop=opstelling-vorige`, zoals Speler toevoegen.
    Met en zonder JavaScript antwoordt de server met het formulier, na `findPreviousLineUp` op de wedstrijd die de server zelf kent; het formulier zegt alleen dat de knop is ingedrukt.
  - **Schrijft nergens overheen:** de knop staat er alleen zolang geen rij van onze opstelling iets heeft en er geen formatie is (`isEmptyLineUp`, met de rol van de plaats als leeg, zie _De lijsten van het verslagformulier volgen de opstelling en staan op volgorde_).
    Met JavaScript verdwijnt hij zodra de redacteur iets invult, en de server vult niets als de opstelling toch niet leeg is.
  - **Na de knop:** de focus staat op de kop van de kaart Opstelling en bank van sc Heerenveen, en een regel met `role="status"` in die kaart zegt "Opstelling overgenomen van" de tegenstander en de datum.
    De regel is er leeg voordat de knop is gebruikt.
  - **De invoer in de browser:** wat de server na een knop teruggeeft, is invoer die nog niet is opgeslagen, dus de browser bewaart hem zoals getypte invoer (de beslissing over de invoer van het verslag in `localStorage`).
    De melding Herstel en Weggooien gaat over wat er lag toen de pagina openging en vergelijkt met wat de pagina bij het openen van de server kreeg (`baseline`), niet met het laatste antwoord van de server.
    Dat is een aanpassing van die beslissing: eerder vergeleek de browser met het laatste antwoord, en dan ging een bewaarde invoer na een knop of een geweigerde opslag weer weg.
- **Waarom:** sc Heerenveen speelt vaak met bijna dezelfde elf als de wedstrijd ervoor, en de eerste wedstrijd van een seizoen heeft anders geen voorganger.
  Een knop die niets overschrijft kan geen werk kosten.
- **Alternatieven:** alleen hetzelfde seizoen (de eerste wedstrijd blijft leeg); alles wat is ingevuld vervangen na een bevestiging (meer klikken en een kans op verlies); ook de wissels en kaarten overnemen (die verschillen elke wedstrijd).

## De tabel met spelers in het beheer volgt dezelfde regel voor de positie als de pagina van een seizoen

- **Datum:** 10 november 2026
- **Besluit:** de kolom Positie in de tabel van de pagina Spelers in het beheer toont de positie van het seizoen, en anders de linie van de persoon, met "(linie van de persoon)" erachter (#1070).
  Pas als beide ontbreken staat er "Positie onbekend".
  `listAdminPlayers` geeft daarvoor de linie van de persoon mee (`personLine`).
  Het formulier van een speler verandert niet.
- **Waarom:** de redactie leest de tabel om te zien wat nog ontbreekt, en "Positie onbekend" bij een persoon met een linie wijst een gat aan dat er niet is.
  De cel zegt waar de waarde vandaan komt, zodat een schermlezer en een lezer met een smal scherm het verschil horen.
- **Alternatieven:** de linie zonder toevoeging tonen (kort, maar verbergt dat het seizoen niets heeft); een aparte kolom Linie (neemt op een telefoon een kolom extra in).
- **Later:** vult aan op _De kaart Selectie toont de positie en het land van het seizoen, en anders die van de persoon_ (#1051), die alleen de pagina van een seizoen noemde.

## De pagina van een speler staat op `/spelers/<naam>`, en een oude naam leidt door

- **Datum:** 11 november 2026
- **Besluit:** het adres is de naam van de persoon in kleine letters, zonder accenten en met streepjes, zoals `/spelers/jan-de-vries` (#1079).
  Elke naam die een persoon ooit had, blijft bewaard en leidt door naar zijn adres van nu.
  Bij het samenvoegen van twee personen gaan de namen van de persoon die verdwijnt mee naar de persoon die blijft, zoals de titels in `person_pages`.
  Krijgen twee personen dezelfde naam, dan krijgt de tweede zijn geboortejaar erachter, of zonder geboortejaar zijn nummer.
- **Waarom:** een adres met alleen de naam is te lezen en te raden, net als de adressen van wedstrijden en clubs.
  Een speler kan van naam veranderen en twee personen kunnen in Beheer samengaan (#977); een link van elders moet dan blijven werken.
- **Alternatieven:** de naam met het vaste nummer van de persoon, zoals `/spelers/jan-de-vries-75` (eenvoudiger, maar minder mooi); alleen het nummer (niet te lezen).

## Alleen onze eigen spelers hebben een pagina

- **Datum:** 11 november 2026
- **Besluit:** een persoon heeft een pagina als hij in minstens één selectie van sc Heerenveen stond (#1079).
  Een speler van een tegenstander die alleen tegen ons scoorde, heeft geen pagina, en zijn naam blijft gewone tekst.
  Wie tegen ons scoorde en ook bij ons speelde, ziet die doelpunten in het blok Tegen ons op zijn eigen pagina.
- **Waarom:** de site gaat over onze club.
  Een pagina met alleen een paar doelpunten tegen ons zegt weinig, en het zijn er meer dan van onze eigen spelers (528 tegen 467 op acceptatie).
- **Alternatieven:** een pagina voor iedereen met een doelpunt in onze wedstrijden.

## De pagina toont het geboortejaar en de geboorteplaats, niet de geboortedatum

- **Datum:** 11 november 2026
- **Besluit:** onder de naam staat "geboren in 1974 in Emmen" (#1079).
  De volledige geboortedatum uit `persons.birth_date` blijft in de database en staat niet op de site, ook niet in de broncode of de metadata.
  Zonder jaar of plaats valt dat deel weg.
- **Waarom:** de geboortedatum van een levende speler is een persoonsgegeven (zie het commentaar bij `persons` in het schema).
  Het jaar is genoeg voor een supporter, en de volledige datum staat een klik verder op Wikipedia.
- **Alternatieven:** de volledige datum en plaats; geen van beide.

## Geen foto van een speler

- **Datum:** 11 november 2026
- **Besluit:** de pagina van een speler heeft geen foto en geen plek voor een foto (#1079).
- **Waarom:** we hebben van geen enkele bron toestemming voor foto's van spelers.
  Een foto van Wikimedia zou een verzoek naar een ander domein zijn, of een eigen kopie met een eigen licentie vragen.
- **Alternatieven:** een foto van Wikimedia Commons met de naam van de maker (een eigen issue als we dat ooit willen).

## De pagina van een speler noemt zijn bronnen in de zijkolom

- **Datum:** 11 november 2026
- **Besluit:** de zijkolom eindigt met `WikipediaCredit` in de volledige vorm, met een link naar het artikel van de speler en de zin dat onze spelersgegevens ook CC BY-SA 4.0 zijn (#1079).
  Komen gegevens van de speler uit het archief van de oude fansite, dan noemt de credit dat archief ook.
  Een speler zonder artikel op Wikipedia (een speler van de redactie) krijgt alleen de bronnen die hij heeft.
  Tot #1086 de zijkolom brengt, staat de credit onderaan de hoofdkolom.
- **Waarom:** principe 4 van de Redactie: altijd de bron vermelden.
  Naam, geboortejaar, plaats, land en linie komen van Wikipedia en Wikidata, de wedstrijden voor 2007 uit het archief.
- **Alternatieven:** een credit per blok (te veel herhaling).

## De getallen van een speler staan in de tabel Per seizoen, niet nog een keer in de loopbaan

- **Datum:** 11 november 2026
- **Besluit:** de loopbaan toont per seizoen het rugnummer, de competities waarin hij scoorde en één moment, maar niet de wedstrijden en doelpunten van dat seizoen (#785).
  Die staan in de tabel erboven.
- **Waarom:** het gekozen ontwerp combineert de cijfers van de ene variant met het verhaal van de andere, en twee keer hetzelfde getal maakt de pagina lang.
- **Alternatieven:** de getallen ook in de loopbaan.

## De namen in het adres van een speler staan in een eigen tabel, en één functie houdt ze bij

- **Datum:** 11 november 2026
- **Besluit:** `persons.slug` is de naam in het adres van nu, en `person_slugs` bewaart elke naam die een persoon ooit had, die van nu erbij (#1079).
  Eén functie, `updatePlayerAddresses` in `@fansite/db/person-slugs`, geeft elke persoon met een rij in `players` zijn naam in het adres.
  Ze draait als de site start, na elke import van elk uur en nadat de redactie in Beheer een speler toevoegt, wijzigt of twee personen samenvoegt.
  - **De naam:** `persons.name`, of zonder die naam de naam van zijn nieuwste rij in `players`.
  - **Stabiel:** een persoon houdt zijn naam van nu zolang die bij zijn naam past, ook als er later een persoon met dezelfde naam komt.
  - **Botsing:** het lagere nummer krijgt de naam; daarna de naam met het geboortejaar, en dan de naam met het nummer.
    Een naam die een andere persoon ooit had, krijgt niemand anders, zodat een oud adres nooit naar een andere speler leidt.
  - **Nooit:** `kies` en een naam die op een seizoen lijkt, zoals `2025-26`.
  - **Samenvoegen:** `mergePersonInto` zet de namen van de persoon die verdwijnt op de persoon die blijft, in dezelfde transactie.
    Had de persoon die blijft nog geen adres, dan krijgt hij dat van de ander tot de functie weer draait.
  - **Een oud adres** antwoordt met 308 en het adres van nu.
- **Waarom:** een naam in het adres hangt af van de andere personen, dus hij moet bewaard worden en kan niet bij elk verzoek worden uitgerekend.
  Eén functie die niets doet als alles klopt, is eenvoudiger dan elke plek die een naam of een speler verandert, apart te laten schrijven.
  Een import met de hand, zoals van een eerder seizoen, laat het over aan de import van het volgende uur.
- **Alternatieven:** alleen een tabel met een kolom "huidig" (de naam van nu is dan een zoekvraag in plaats van een kolom); de naam bij elk schrijven in het beheer en de importer bijwerken (veel plekken, en een vergeten plek maakt een speler zonder adres).

## De cijfers van een speler per seizoen komen uit één module, met de beste bron per seizoen

- **Datum:** 11 november 2026
- **Besluit:** `apps/site/src/player-seasons.ts` rekent voor een persoon per seizoen alle cijfers uit die de pagina van een speler toont (#1082), en elk blok van die pagina leest ze daar: de tabel Per seizoen, de kerngetallen, de loopbaan, de grafieken en de zijkolom.
  Geen blok heeft een eigen vraag aan de database voor een getal dat hier staat.
  - **De bron per seizoen** voor wedstrijden, basis, assists en kaarten, in deze volgorde: (1) de opstellingen, als elke gespeelde wedstrijd van het seizoen een verslag heeft dat `klaar` is; (2) anders de tabel van Wikipedia (`player_season_stats`), als die een rij heeft, met alleen de wedstrijden en assists van de competities van die tabel; (3) anders de opstellingen die er zijn, met de zin "Uit 8 van de 41 wedstrijden van dit seizoen hebben we een opstelling."; (4) anders niets.
    De module geeft de bron per seizoen mee (`source`), samen met het aantal gespeelde wedstrijden en het aantal met een verslag.
  - **Doelpunten** tellen altijd uit `match_goals`: `ours = 1`, `own_goal = 0`, en bij de persoon via `person_id`, `player_id` of `appearance_id`, in één vraag met `or`, zodat elk doelpunt één keer telt.
    Per competitie staan ze ook in `goalsByCompetition`.
    Een seizoen zonder bron en zonder doelpunt heeft er geen cijfer voor: we weten het niet, en het is geen nul.
  - **Assists** zijn de doelpunten (zonder eigen doelpunten) waarvan `assist_appearance_id` bij een opstelling van hem hoort; een geel-rode kaart telt als een gele en een rode.
  - **De nul en de tegendoelpunten** van een doelman tellen alleen wedstrijden waarin hij in de basis stond en niet werd gewisseld, en geen rode of geel-rode kaart kreeg, omdat hij dan niet van begin tot eind speelde.
    Een tegendoelpunt is een doelpunt van de eindstand van de wedstrijd, met verlenging.
  - **Een getal dat we niet hebben** is `undefined` in de module en een streepje in de tabel, nooit een nul.
    Het totaal telt alleen de seizoenen met een cijfer, en de zin onder de tabel zegt dat als het niet elk seizoen is.
- **Waarom:** vijf blokken tonen dezelfde getallen, en twee manieren om ze te tellen geven vroeg of laat twee uitkomsten.
  De bronnen verschillen per seizoen sterk (de opstellingen van 1992/93 tot en met 2005/06, daarna alleen verslagen, en de tabel van Wikipedia voor het huidige seizoen), dus de regel moet op één plek staan.
- **Alternatieven:** elk blok telt zelf uit de database (dubbel werk en verschillende uitkomsten); de tabel van Wikipedia eerst (het lijkt compleet, maar telt alleen twee competities en heeft geen basis en kaarten).

## De tabel Per seizoen heeft kolommen naar de linie van de speler

- **Datum:** 11 november 2026
- **Besluit:** een doelman heeft G gespeeld, N nul, T tegendoelpunten en Y geel; iedereen anders heeft G gespeeld, B basis, D doelpunten en A assists (#1082).
  Een kolom zonder één cijfer in welk seizoen dan ook valt weg.
  De rijen zijn de seizoenen, het nieuwste bovenaan, en onderaan staat Totaal.
  De eerste cel is het seizoen als link naar de pagina Spelers van dat seizoen, met het rugnummer erachter.
  Onder de tabel staan de letters met hun woorden en de zinnen over een streepje, de bron en het totaal.
  - **De nieuwe letters** komen in `tableColumns`: `N` voor nul (`cleanSheets`) en `T` voor tegendoelpunten (`conceded`).
    Ze waren vrij: `G`, `D`, `A`, `B`, `I`, `M`, `P`, `R`, `V`, `W` en `Y` zijn al vergeven.
  - **De kaart** is een gewone witte kaart met `DataTable`: de rijkop is de link, het rugnummer staat erachter op dezelfde regel (`aside`) en de rij Totaal is vet op de markeringskleur met een zwaardere lijn erboven (`total`).
    Beide zijn nieuw in `DataTable`; er is geen nieuw component.
- **Waarom:** een doelman wordt niet beoordeeld op doelpunten en assists, en een veldspeler niet op de nul.
  Zes kolommen op 320 pixels maken de tabel te breed, dus vier per linie.
- **Alternatieven:** één tabel met alle kolommen (te breed op een telefoon); de kolommen van de tabel Alle spelers (die hebben minuten, en die hebben we niet).
- **Later:** zie _Per seizoen toont de minuten van een speler, als elke wedstrijd een opstelling heeft_ (26 november 2026): er is een kolom met de minuten.
- **Later:** zie _De kaart Per seizoen toont ook de gele en rode kaarten_ (24 november 2026): zes kolommen per linie in plaats van vier, waarvan de laatste achter een knop op een telefoon.

## De naam van een speler van ons linkt naar zijn pagina, op de plekken waar hij als naam staat

- **Datum:** 11 november 2026
- **Besluit:** de naam van een speler van ons met een pagina is een link naar `/spelers/<naam>` op de kaart Selectie, in de lijsten met doelpuntenmakers en de bijzondere doelpunten op Spelers, in de kaart Doelpuntenmakers op de pagina van een club, en op de pagina van een wedstrijd (de kop, het verloop, de strafschoppenserie, de lijst onder het veld en de wissels) (#1087).
  Een speler van de tegenstander en een naam zonder persoon of zonder pagina blijft gewone tekst.
  **Later:** sinds #1101 (11 november 2026) linkt op Spelers alleen de kaart Selectie en de kaart "Sinds 1990/91"; de andere kaarten tonen de naam zonder link (zie _Op Spelers linkt alleen de selectie, en een doelpuntenmaker is één rij_).
  - **Eén functie:** het adres komt uit `playerAddress` in `src/player-address.ts`, van `persons.slug`; `playerHref` geeft niets bij een persoon zonder naam in het adres.
    Een doelpunt van de tegenstander krijgt nooit een adres (`goalHref`), ook niet van een speler die ooit bij ons speelde.
  - **De hele naam is één link,** met de vlag erin als versiering (`alt=""`) en het rugnummer ernaast.
    Zo heet de link de naam en niet "Nederland Jan Jansen".
    `PlayerName` heeft daarvoor `href`.
  - **Het veld zelf heeft geen links:** de schijven op het veld zijn een tekening die voor een schermlezer verborgen is, op een gekleurde ondergrond.
    De lijst onder het veld noemt dezelfde spelers met een link.
  - **De wissels** zijn één link om de hele regel, omdat de tekening verborgen is voor een schermlezer en een link in verborgen tekst niet kan: de link heet de zin die een schermlezer anders hoort.
    Alleen de naam heeft de kleur en de streep van een link.
  - **De kop van een wedstrijd** heeft de naam als link, en de minuut en het merkje erachter buiten de link.
    Een schermlezer hoort de naam één keer.
- **Waarom:** een pagina die je niet kunt vinden, helpt niemand.
  Alleen onze spelers hebben een pagina (zie _Alleen onze eigen spelers hebben een pagina_).
- **Alternatieven:** de vlag buiten de link (de vlag is dan een apart doel dat nergens heen gaat); de schijf op het veld als link (de kleur van een link haalt het contrast op het gras niet); een link in elke regel van de wissels (een link in verborgen tekst).
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ in `designsysteem.md` (30 november 2026): de lijst onder het veld is er alleen voor een team dat niet op het veld staat.
  Een basisspeler die alleen daar een link had, heeft die op de wedstrijdpagina niet meer.

## De pagina van een speler begint met een link terug naar Spelers en met zijn kerngetallen

- **Datum:** 11 november 2026
- **Besluit:** de kop van de pagina van een speler volgt het ontwerp (#1083).
  De naam staat links en de regel met linie, land en geboortejaar rechts ervan; op een telefoon staat die regel onder de naam, links.
  Boven de naam staat de link "← Spelers" naar `/spelers`, in plaats van een kruimelpad.
  Onder de kop staan drie of vier kerngetallen (`KeyFigures`) naar de linie van de speler, met de getallen uit `apps/site/src/player-seasons.ts`.
  - **De volgorde per linie:** aanvaller: doelpunten, seizoenen, wedstrijden, assists; middenvelder: wedstrijden, doelpunten, assists, seizoenen; verdediger: wedstrijden, keer de nul met hem in de basis, doelpunten, seizoenen; doelman: wedstrijden, keer de nul, tegendoelpunten per wedstrijd, seizoenen; zonder linie: seizoenen, doelpunten, wedstrijden.
  - **Een getal dat we van geen enkel seizoen hebben** valt weg, en de rij verschijnt alleen met minstens twee getallen.
    De regel onder een getal zegt wat het telt: "in alle competities", "in 2 van de 6 seizoenen", "tussen 2002 en 2012" of dat de tabel van Wikipedia niet alle competities telt.
  - **De geboorte** blijft het jaar en de plaats, nooit de volledige datum, ook al toont het ontwerp een datum.
  - **`Page.Title` kreeg `wrapped="start"`:** wat naast de kop staat, komt dan onder de kop aan de linkerkant, zoals een regel tekst die bij de naam hoort.
- **Waarom:** een kruimelpad is technisch, neemt ruimte in en gaat uit van een lineaire route door de site, terwijl de site van inhoud naar inhoud leest.
  Een link terug is genoeg, en een latere overzichtspagina van alle spelers kan het doel van die link worden.
  Een supporter wil in één blik zien wat een speler voor de club betekende: een aanvaller meet je aan zijn doelpunten, een doelman aan zijn wedstrijden en de nul.
- **Alternatieven:** het kruimelpad houden (#1079); de regel altijd rechts laten staan, ook onder de naam (het ontwerp zet hem links); een datum van geboorte tonen (te persoonlijk, en we hebben vaak alleen het jaar).

## De loopbaan van een speler heeft periodes, gaten en één moment per seizoen

- **Datum:** 11 november 2026
- **Besluit:** onder de tabel Per seizoen staat de kaart "Loopbaan bij sc Heerenveen" met `CareerTimeline` (#1084).
  Seizoenen die op elkaar volgen zijn een periode met de jaren als kop ("2007–2010", of "2024–nu" met het lopende seizoen), en de seizoenen ertussen zijn een regel "2004/05 tot en met 2006/07: niet in de selectie".
  Een seizoen heeft zijn rugnummer, "Dit seizoen" als het loopt, de competities waarin hij scoorde met het aantal en hoogstens één moment.
  De getallen van een seizoen staan in de tabel en worden in de loopbaan niet herhaald.
  Boven de lijst zegt een zin van hoeveel seizoenen we de opstellingen hebben.
  - **Opstellingen:** een seizoen heeft ze als elke gespeelde wedstrijd van dat seizoen een rapport heeft (`source` is `lineups`).
    Een seizoen zonder enig rapport zegt "Geen opstellingen van dit seizoen."; een seizoen met een deel zegt dat nog niet alle wedstrijden op de site staan.
  - **Het moment** is het eerste dat bestaat van: zijn eerste wedstrijd, zijn eerste doelpunt, een wedstrijd met drie of meer doelpunten van hem (de meeste, bij gelijk de eerste), een wedstrijd met twee, zijn laatste doelpunt, zijn laatste wedstrijd.
    De eerste en de laatste wedstrijd tellen alleen als we de opstellingen hebben van dat seizoen en van elk seizoen ervoor (de eerste) of erna (de laatste), want anders weten we niet of het de eerste of de laatste was.
    De eerste en de laatste staan voor zijn hele loopbaan en horen dus bij één seizoen.
    De seizoenen worden van het oudste af gedaan, en een wedstrijd is het moment van hoogstens één seizoen.
  - **De link** gaat naar de pagina van de wedstrijd als die er is (`getReportAddresses`).
    Zonder pagina is het moment gewone tekst met de wedstrijd en de uitslag.
    `CareerMoment.href` is daarom optioneel.
  - **De regel** noemt de minuten die we hebben ("hattrick: 25′, 30′ en 32′"); een minuut die we niet weten valt weg.
  - **De gegevens** komen uit `loadPlayerSeasons`: `PlayerSeason` heeft er `goalMoments` en `lineupMatches` bij, uit dezelfde leesronde.
    `apps/site/src/player-career.ts` kiest de momenten en maakt de periodes.
  - **De zin "Bij sc Heerenveen in …"** uit #1079 is weg: de loopbaan zegt hetzelfde.
- **Waarom:** de tabel geeft de getallen, de loopbaan het verhaal.
  Een supporter ziet zo wanneer een speler er was, met welk nummer en wat hij meemaakte, en we beweren niets over een eerste of laatste wedstrijd waarvan we de opstellingen niet hebben.
- **Alternatieven:** het aantal wedstrijden en doelpunten per seizoen in de loopbaan herhalen (staat in de tabel); een moment voor elke wedstrijd waarin hij scoorde, en mijlpalen als zijn 100e wedstrijd (niet in dit issue).

## De pagina van een speler heeft tot drie kleine grafieken, en een grafiek met te weinig te zeggen ontbreekt

- **Datum:** 11 november 2026
- **Besluit:** onder de loopbaan staan tot drie kaarten (#1085): een balk per seizoen, zijn doelpunten per kwartier en de uitslagen met hem in het veld.
  - **Per seizoen:** een aanvaller, een middenvelder en een speler zonder linie krijgen "Doelpunten per seizoen", alleen met minstens 5 doelpunten.
    Een verdediger krijgt "Wedstrijden per seizoen" en een doelman "De nul per seizoen", alleen met getallen uit minstens twee seizoenen.
    Een seizoen zonder getal staat er niet in; het oudste staat bovenaan.
    De wedstrijden zijn die van de tabel Per seizoen (`played`).
  - **Per kwartier:** minstens 5 doelpunten met een minuut.
    Een doelpunt in de blessuretijd heeft als minuut de laatste van de helft en telt bij het kwartier ervoor; een doelpunt na de 90e minuut (verlenging) valt weg.
    Een zin zegt van hoeveel doelpunten we de minuut niet kennen.
  - **Uitslagen:** de wedstrijden uit de opstellingen, dezelfde als `lineupMatches`, geteld met `resultOf`, dus een winst op strafschoppen is een winst.
    `CareerMatch` heeft daarvoor de serie (`penaltiesFor`, `penaltiesAgainst`), uit dezelfde leesronde.
  - **De tekst:** een balk is versiering en verborgen voor een schermlezer.
    De getallen staan als tekst: in de lijst per seizoen, als regel onder de kwartieren en als zin bij de uitslagen.
  - **Onderdelen:** `BarList` (liggende balken met naam en getal) en `OutcomeBar` (drie delen) zijn nieuw in het designsysteem; de kwartieren zijn een `BarChart`.
    De balken hebben het blauw van het ontwerp, op een spoor in de kleur van de pagina: het token `--hf-colour-chart-bar` (blauw 500 in licht, 400 in donker, 3:1 tegen de kaart) en de toon `plain` van `BarChart` en `BarList`.
    Het getal van een kwartier staat boven zijn staaf (`label` van `BarChartBar`), de naam eronder; een schermlezer krijgt dezelfde getallen als verborgen tekst.
- **Waarom:** een grafiek laat in één blik zien wanneer een speler op zijn best was en wanneer hij scoort, maar een grafiek van drie getallen vertelt niets.
- **Later:** zie _De grafieken van een speler staan in de zijkolom, in zachte kaarten_ (11 november 2026): de kaarten staan niet meer onder de loopbaan, en het spoor van een balk heeft op een zacht vlak de tint van het spoor van de schakelaar.
- **Later:** zie _Een balk die een aantal toont is groen_ in `designsysteem.md` (24 november 2026): de balken zijn niet meer blauw maar groen, en het token `--hf-colour-chart-bar` bestaat niet meer.
- **Alternatieven:** altijd alle drie de kaarten tonen; de kwartieren als tabel; de getallen als zichtbare regel onder de grafiek; het groen van een winst voor de balken (het ontwerp heeft blauw, en groen betekent winst).

## Een wedstrijd telt voor een speler alleen als hij op het veld stond

- **Datum:** 11 november 2026
- **Besluit:** op de pagina van een speler telt een wedstrijd als gespeeld als hij in de basis stond of inviel (hij is de speler die erin komt bij een wissel van het rapport).
  Een wissel die niet inviel telt niet mee (#1096).
  `playerSeasonsOf` in `apps/site/src/player-seasons.ts` telt dit op één plek: `played`, `lineupMatches` en dus de kerngetallen, de rij Totaal, de tegendoelpunten per wedstrijd en de eerste en de laatste wedstrijd in de loopbaan lezen het daar.
  Een seizoen met de cijfers uit de tabel van Wikipedia verandert niet.
- **Waarom:** een speler op de bank heeft de wedstrijd niet gespeeld, en een eerste of laatste wedstrijd waarin hij niet op het veld stond is onjuist.
- **Alternatieven:** de bank meetellen zoals eerst (te hoog); alleen de basis tellen (invallers missen).
- **Buiten dit besluit:** de selectie en Cijfers tellen niet op deze plek.

## Op Spelers linkt alleen de selectie, en een doelpuntenmaker is één rij

- **Datum:** 11 november 2026
- **Besluit:** op `/spelers` en `/spelers/<seizoen>` linkt alleen de kaart Selectie naar de pagina van een speler, en de kaart "Sinds 1990/91" (eerder "Alle tijden"), omdat zijn spelers meestal niet in de selectie van dat seizoen staan (#1101).
  De andere kaarten tonen de naam zonder link.
  `PlayersPage` haalt daarvoor `personSlug` uit de doelpunten en de cijfers van de rapporten voordat die de kaarten bereiken.
  - **Eén rij per persoon:** een doelpunt van ons zonder persoon, maar met een rij van de selectie die er wel een heeft, telt voor die persoon.
    `withGoals` in `packages/db/src/queries.ts` neemt dan `players.person_id` over, ook voor de naam en het adres van de pagina.
    Zo wordt een speler met een rij in meer seizoenen niet meer één rij per seizoen, en heeft hij zijn link.
  - **De gegevens blijven zoals ze zijn:** de doelpunten zelf houden hun lege `person_id` (zie #918).
- **Waarom:** op acceptatie hadden 1019 van de 2074 doelpunten van ons alleen een rij van de selectie, zodat dezelfde speler soms meer rijen kreeg, zonder link.
- **Alternatieven:** de doelpunten in de database herstellen (een zaak van de importer, een eigen issue); de links van alle kaarten houden (druk, en de selectie noemt al alle spelers).
- **Later:** zie _De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie_ (14 november 2026): `/spelers` heeft alleen de kaart Selectie, en op `/spelers/cijfers` is de naam van een speler een link als hij een pagina heeft.
  De kaart "Sinds 1990/91" staat op geen van beide pagina's, tot #1219 hem terugzet.
  Zie _Spelers · Cijfers telt ook alle seizoenen, met de topscorers sinds 1990/91_ (14 november 2026): de kaart is terug als "Topscorers sinds 1990/91" op `/spelers/cijfers/alle`.

## De zijkolom van de pagina van een speler

- **Datum:** 11 november 2026
- **Besluit:** de pagina van een speler heeft een zijkolom, "Meer cijfers over deze speler", met kaarten op de blauwe ondergrond van het ontwerp, en onderaan de bronvermelding.
  Een kaart zonder inhoud valt weg (#1086).
  - **Doelpunten per competitie** (een doelman: wedstrijden per competitie, uit de opstellingen), **Vaakst raak tegen** (hoogstens vier clubs met minstens twee doelpunten, elk een link naar de club), **Meer cijfers** (zijn eerste doelpunt voor ons, wie hem het vaakst een assist gaf met minstens twee, en zijn Europese wedstrijden) en **Tegen ons**.
  - **Wie hem het vaakst bediende:** staan er twee bovenaan met evenveel assists, dan noemen we niemand, want "het vaakst" is dan niet waar.
  - **Europese wedstrijden** komen uit de opstellingen.
    Hebben niet alle seizoenen opstellingen, dan zegt de regel dat erbij.
    De Champions League telt de voorrondes ervan mee.
  - **Tegen ons:** de zin zegt "voor hij hier kwam" als alle doelpunten in een seizoen voor zijn eerste bij ons vielen, "nadat hij hier wegging" als ze na zijn laatste vielen, en anders "tegen sc Heerenveen".
    Het gaat om doelpunten waarbij `match_goals.person_id` zijn persoon is en `ours` onwaar.
    **Later:** de kaart staat sinds 23 november 2026 niet meer in de zijkolom, maar in de hoofdkolom, samengevoegd met de kaart met zijn wedstrijden tegen ons (#1545).
  - **De gegevens** komen uit dezelfde leesronde als de seizoenen: `readPlayerSeasonFacts` heeft er `assistGivers` en `againstUs` bij, en `loadPlayerSeasonFacts` deelt de lezing per verzoek.
    `apps/site/src/player-aside.ts` rekent de kaarten uit.
  - **Nieuw in het designsysteem:** `FigureList` (namen met een getal aan het eind van de regel) en `stacked` bij `DescriptionList`.
- **Waarom:** een supporter ziet zo in een oogopslag waar en tegen wie een speler scoorde, zonder dat de tabel en de loopbaan iets herhalen.
- **Alternatieven:** de bron in de hoofdkolom laten (het ontwerp zet hem onderaan de zijkolom); bij gelijke assists de eerste noemen (onjuist); een tweede leesronde voor de zijkolom (dubbel werk).
- **Later:** sinds 30 november 2026 zegt die zin "tegen ons" (#1766); zie _Op een kaart heet onze club "we"_ in `redactie.md`.

## De regel onder de naam is plaats, jaar en leeftijd, en de kerngetallen beginnen met seizoenen en wedstrijden

- **Datum:** 11 november 2026
- **Besluit:** de regel onder de naam van een speler toont "Herten, 2003 · 22 jaar" (#1099).
  Zonder plaats staat er "2003 · 22 jaar", zonder jaar alleen de plaats, en zonder beide valt dit deel weg.
  - **De leeftijd** rekent `ageOf` in `apps/site/src/player-page.ts` uit de volledige geboortedatum, op de dag van nu in Nederland.
    Kennen we alleen het jaar of de maand (`birth_date_precision` is niet `day`), dan valt de leeftijd weg.
    De volledige datum blijft in die module en staat nergens op de pagina.
  - **Alleen een speler in de selectie van dit seizoen** krijgt een leeftijd.
    We hebben geen datum van overlijden: het schema en de import van Wikidata (`P570`) kennen er geen, en een leeftijd bij een overleden speler is erger dan geen leeftijd.
    `playerPageOf` vraagt daarom alleen een leeftijd voor een speler met een rij in het seizoen van nu (`seasonOf`); een oud-speler houdt zijn plaats en jaar: "Herten, 2003".
    De projecteigenaar besloot dit op 11 november 2026; een eigen issue onderzoekt de datum van overlijden.
  - **De volgorde van de kerngetallen:** aanvaller, middenvelder en speler zonder linie: seizoenen, wedstrijden, doelpunten, assists; verdediger: seizoenen, wedstrijden, keer de nul met hem in de basis, doelpunten; doelman: seizoenen, wedstrijden, keer de nul, tegendoelpunten per wedstrijd.
  - **De tabel Per seizoen** heeft tussen twee periodes een rij met een verticaal beletselteken, die een schermlezer leest als "niet bij sc Heerenveen".
    De rij Totaal en de volgorde veranderen niet.
- **Waarom:** de regel was lang, en een supporter wil weten hoe oud een speler is, niet de datum.
  Seizoenen en wedstrijden zeggen bij elke linie het eerst wat een speler voor de club deed.
  Een onderbreking laat zien dat een speler tussendoor weg was.
- **Alternatieven:** de leeftijd uit het jaar rekenen (kan een jaar fout zijn); de leeftijd weglaten (de projecteigenaar wil hem); een speler ouder dan honderd jaar als overleden zien (een gok); nu een datum van overlijden toevoegen aan het schema en de import (te groot voor dit issue).
- **Later:** vervangt "geboren in 1974 in Emmen" uit "De pagina toont het geboortejaar en de geboorteplaats, niet de geboortedatum" en de volgorde per linie en de regel met het geboortejaar uit "De pagina van een speler begint met een link terug naar Spelers en met zijn kerngetallen".
- **Later:** zie _De regel onder de naam van een overleden speler toont de jaren, zonder leeftijd_ (11 november 2026, #1147): we hebben nu wel een datum van overlijden, en een leeftijd staat er alleen in het lopende seizoen of na een lezing van Wikidata van de laatste 60 dagen.

## De kaart Per seizoen van een speler laat kiezen tussen alle wedstrijden en de Eredivisie

- **Datum:** 11 november 2026
- **Besluit:** de kaart "Per seizoen" op de pagina van een speler heeft onder de kop de schakelaar "Welke wedstrijden" van `CompetitionLinks`, met "Alle wedstrijden" en "Eredivisie" (#1103).
  De keuze staat in het adres als `?competitie=eredivisie` (`parseCompetition`); een andere waarde is "niet gevonden".
  - **Alleen de tabel volgt:** de kerngetallen, de loopbaan, de grafieken en de zijkolom tellen alle wedstrijden.
    `playerSeasonsOf(facts, 'Eredivisie')` telt de opstellingen, de doelpunten en de assists van wedstrijden in de Eredivisie, uit dezelfde gegevens als de rest; de gegevens van een assist hebben daarvoor de competitie van hun wedstrijd.
    "Gespeeld" blijft de ene definitie van #1096.
  - **Een seizoen uit de tabel van Wikipedia** kent geen verdeling per competitie: onder "Eredivisie" tonen wedstrijden, in de basis en assists daar een streepje, en een zin zegt voor welke seizoenen dat is.
    De doelpunten blijven staan, want die kennen we per competitie.
  - **De schakelaar staat er alleen** als de speler buiten de Eredivisie speelde of scoorde (`playedBesidesEredivisie`); anders blijft `?competitie=eredivisie` werken met dezelfde tabel.
- **Waarom:** een supporter wil soms alleen de Eredivisie-cijfers zien, en de site heeft die keuze al op `/cijfers` en bij de tegenstanders.
  Een streepje is eerlijker dan een getal dat meerdere competities telt.
  We beginnen klein: alleen de tabel.
- **Alternatieven:** de hele pagina de keuze laten volgen (kan later); de keuze onthouden (vraagt een besluit over opslag); voor een seizoen uit Wikipedia de cijfers van alle wedstrijden tonen met een waarschuwing (twee betekenissen in één tabel).
- **Later:** zie _De keuze van competitie heeft vier waarden, en Alles telt elke wedstrijd_ (14 november 2026): de schakelaar heeft vier waarden (Alles, Eredivisie, Beker, Europa) en staat er als de speler in minstens twee ervan speelde of scoorde.

## De grafieken van een speler staan in de zijkolom, in zachte kaarten

- **Datum:** 11 november 2026
- **Besluit:** de kaarten met grafieken staan in de zijkolom van de pagina van een speler, op het zachte vlak van de andere kaarten daar (#1117).
  - **Volgorde:** Per competitie, dan de balken per seizoen, de doelpunten per kwartier en de uitslagen, dan Vaakst raak tegen, Meer cijfers en Tegen ons, en onderaan de bronvermelding.
    De cijfers per competitie en per seizoen horen bij elkaar en de grafieken lezen als een vervolg erop; de rest zijn feiten over wedstrijden.
    `PlayerAside` krijgt de kaarten als `charts` en zet ze na de competities.
  - **Kleur:** de balken (`--hf-colour-chart-bar`) halen 4,3:1 op het zachte vlak in licht en 5,3:1 in donker, en de delen van de uitslagen 3,2:1 of meer in licht (winst 3,2:1, gelijk 3,8:1, verlies 4,1:1) en 4,4:1 of meer in donker, dus 3:1 voor een balk.
    Alleen het spoor veranderde: in de kleur van de pagina is het op het zachte vlak in licht nauwelijks te zien (1,06:1) en warm op blauw.
    `Card` zet voor een zacht vlak de eigenschap `--hf-card-track` op de bestaande tint van het spoor van de schakelaar (`--hf-colour-background-track`), en `BarList` neemt die over; zonder die eigenschap blijft het spoor de kleur van de pagina.
    Er is geen nieuw token.
  - **Breedte:** `BarList` geeft de naam 4,5em en het getal 2em, en laat de balk de rest; een naam breekt af waar nodig, dus er scrolt niets zijwaarts op 320 pixels.
- **Waarom:** de grafieken horen bij de andere cijfers, en de hoofdkolom blijft voor de tabel en de loopbaan.
- **Alternatieven:** de grafieken in de hoofdkolom houden, op het witte vlak (de eerste keuze, #1085); een eigen token voor het spoor op een zacht vlak (de tint van het spoor van de schakelaar past al); de grafieken onderaan de zijkolom (de uitslagen staan dan ver van de cijfers per competitie).
- **Later:** met weinig ruimte, zoals met tekst op 200% op een telefoon, staat de balk van `BarList` onder de naam en het getal (_Bij weinig ruimte staat de balk van `BarList` onder de naam en het getal_ in `designsysteem.md`, 26 november 2026).

## Het adres van een speler schrijft letters zonder los accent uit

- **Datum:** 11 november 2026
- **Besluit:** `personSlug` in `packages/db/src/person-slugs.ts` schrijft de letters die `normalize('NFKD')` niet in een letter en een accent splitst uit voordat de accenten eraf gaan, in kleine letters en hoofdletters (#1113).
  De lijst staat op één plek, `slugLetters`: æ wordt ae, ð wordt d, đ wordt dj, ı wordt i, ł wordt l, œ wordt oe, ø wordt o, ß wordt ss en þ wordt th.
  - **Vietnamese namen:** bij een Vietnamese naam is đ een d, want "dj" is daar fout (Đức is "duc").
    We herkennen die aan het land van de persoon: `persons.country` is `VN`.
    Een persoon zonder bekend land, of met een ander land, krijgt dj.
    Alleen de đ hangt van het land af.
  - **Geen letter verliezen:** `lostLetters(naam)` geeft de letters van een naam die niets in het adres opleveren.
    Een test controleert de namen van de verzonnen personen, zodat een nieuwe letter buiten de lijst opvalt.
  - **Oude adressen:** `updatePlayerAddresses` schrijft het nieuwe adres bij de eerste start na de uitrol, en het oude blijft in `person_slugs` staan en leidt door met 308, zoals voor elke andere oude naam (#1079).
    Een migratie is niet nodig.
    Botst het nieuwe adres met een bestaand adres, dan gelden de regels van #1079: geboortejaar erachter, of het nummer.
- **Waarom:** een naam die met een Đ of Ø begon, verloor zijn eerste letter in het adres (de hoofdletter viel buiten de omzetting), en letters als æ en þ verdwenen helemaal.
  Dat is fout voor wie het adres leest en slecht voor zoekmachines.
  Voor đ kozen we dj, omdat dat is hoe een supporter de naam schrijft, behalve waar dat fout is.
- **Alternatieven:** đ altijd een d (het Servische Đuričić wordt dan "duricic", wat een supporter niet zo schrijft); de Vietnamese naam aan de letters herkennen (een Vietnamese naam heeft veel letters met een accent, maar dat zegt niets zeker); het adres de letter laten houden (een adres met niet-ASCII-tekens is slecht te delen).
- **Later:** vervangt de regel "zonder accenten" uit "De pagina van een speler staat op `/spelers/<naam>`, en een oude naam leidt door" voor letters zonder los accent; de rest van die beslissing geldt nog.

## Een redacteur kiest de reden om een bericht te verbergen uit een lijst

- **Datum:** 11 november 2026 (besloten op 9 november 2026, gebouwd in #1013)
- **Besluit:** bij het verbergen van een bericht kiest een redacteur de reden uit een lijst (`hideReasons` in `apps/site/src/beheer/hide-reasons.ts`, de enige plek): "Fout in het bericht", "Past niet bij de site", "Op verzoek van de bron" en "Dubbel bericht", en "Anders" met een eigen tekst.
  - **Bewaard als tekst:** een vaste reden bewaart haar tekst in `hidden_reason`, zonder schemawijziging, zodat oude en nieuwe redenen in dezelfde vorm in het logboek en op de pagina staan.
    De server controleert de keuze opnieuw: een sleutel die niet in de lijst staat is "geen keuze".
  - **"Anders" vraagt JavaScript:** het veld "Toelichting" staat verborgen tot "Anders" gekozen is (`HideForm`).
    Zonder JavaScript werken alleen de vaste redenen.
    Dat is aanvaard, omdat een paar mensen het Beheer gebruiken.
  - **Fouten:** "Kies een reden." staat bij de lijst, "Schrijf een reden bij Anders." en de fout voor een tekst van meer dan 300 tekens staan bij het veld "Toelichting".
    Na een fout bij "Anders" staat die keuze nog gekozen (`&keuze=anders` in het adres) en is het veld open.
    De getypte tekst staat niet in het adres.
  - **Opgeruimd scherm:** de pagina Berichten is breder (`wide`), het formulier van een bericht en het zoekformulier staan op één regel (`Form` met `inline`, in het designsysteem) die pas breekt waar geen ruimte is, de knop om een goedkeuring terug te nemen heet "Herstellen" (de toegankelijke naam begint met "Herstellen" en zegt verder wat er gebeurt), en het zoekveld staat voor de knop.
  - **Paginering:** de lijst toont 50 berichten per pagina met `Pagination` en `?pagina=` in het adres.
    Groep, zoekopdracht en het vakje blijven staan, een pagina voorbij de laatste toont de laatste en een waarde die geen getal is de eerste.
    De tekst boven de lijst zegt hoeveel berichten het er zijn en welke pagina je ziet.
- **Waarom:** kiezen gaat sneller dan typen en houdt de redenen gelijk.
  De kolom bewaart al tekst, dus er is geen migratie en geen tweede soort reden om te tonen.
  Een drukke periode maakte berichten onbereikbaar met alleen de nieuwste 50.
- **Alternatieven:** een sleutel voor de reden in een aparte kolom (een migratie en twee soorten redenen); het veld "Toelichting" altijd zichtbaar (werkt zonder JavaScript, maar de pagina blijft rommelig); de grens van 50 verhogen (blijft een grens, en een lange lijst is traag).

## Een rugnummer hoort bij een speler in een seizoen, niet bij de persoon

- **Datum:** 11 november 2026
- **Besluit:** het rugnummer blijft op de regel van de selectie (`players.shirt_number`) en krijgt geen waarde op de persoon met een afwijking per seizoen, zoals de linie in #1051 (#1076).
  Het nummer van een wedstrijd staat in de opstelling (`match_appearances.shirt_number`), en een opgeslagen verslag houdt zijn nummers.
- **Waarom:** een linie geldt altijd, een nummer geldt voor een periode en mag op elk moment maar één speler van de selectie hebben.
- **Alternatieven:** een nummer op de persoon met een afwijking per seizoen.

## De selectie onthoudt één vorig rugnummer met de datum van de wissel

- **Datum:** 11 november 2026
- **Besluit:** de regel van de selectie krijgt `previous_shirt_number` en `shirt_number_from`, beide leeg tenzij een redacteur ze invult, en alleen samen (migratie `0070_add_previous_shirt_number`, met een controle in de database) (#1076).
  - **Een wedstrijd voor die dag** gebruikt het vorige nummer en een wedstrijd op of na die dag het huidige.
    `readSquad` in `apps/site/src/beheer/match-reports.ts` zegt het nummer van de dag, en het formulier van een verslag, de keuzelijsten, het opslaan, het plakken en het live verslag gebruiken dat nummer.
  - **Het formulier van een speler** heeft "Vorig rugnummer" en "Nieuw nummer vanaf", elk met een eigen foutmelding.
    Verandert een redacteur het nummer van een speler die met zijn oude nummer in een opgeslagen opstelling van dat seizoen staat, dan zet het formulier het oude nummer in Vorig rugnummer en vraagt het om de dag bij Nieuw nummer vanaf.
  - **De importer** leest en schrijft de twee kolommen niet.
    Voegen we twee personen samen en vult de rij die blijft haar nummer van de andere rij, dan gaan het vorige nummer en de dag mee.
  - **De kaart Selectie** en de tabel Spelers in Beheer tonen het huidige nummer.
  - **De volgorde van de keuzelijst** is die van het nummer van de dag, met spelers zonder nummer achteraan en gelijke nummers op naam (Nederlandse volgorde).
- **Waarom:** een verslag dat na de wissel wordt geschreven, kreeg het nieuwe nummer zonder waarschuwing.
  Eén vorig nummer dekt de gevallen die we kennen, met twee kolommen en zonder dat andere code het nummer anders leest.
  Elke dag tussen twee wedstrijden werkt, en de dag blijft kloppen als een wedstrijd verschuift.
  Wikipedia kent de dag van een wissel niet.
- **Alternatieven:** de wissel als keuze van een wedstrijd; een tabel met perioden voor meer wissels per seizoen; een importer die zelf het oude nummer bewaart met de dag van de import.
- **Later:** vervangt "Het nummer van een wedstrijd staat in de opstelling, niet in een periode met een datum" uit het issue: er komt toch een begindatum, maar alleen voor één wissel per seizoen en alleen voor het standaardnummer.

## Het rugnummer van vorig seizoen is een voorstel in het formulier, geen opgeslagen waarde

- **Datum:** 11 november 2026
- **Besluit:** het formulier dat een persoon aan een seizoen toevoegt, vult het nummer van het seizoen ervoor in als geen speler die nog in de selectie van het nieuwe seizoen zit, dat nummer heeft (#1076).
  De hint zegt waar het vandaan komt, "Rugnummer in 2025/26.", en kiest de redacteur een andere persoon uit de lijst, dan volgt het nummer, tenzij hij het zelf typte.
  Zonder JavaScript staat het nummer van de persoon die als eerste is gekozen erin.
  Er wordt niets als voorstel opgeslagen, en eerdere seizoenen worden niet aangevuld.
- **Waarom:** 77% van de spelers houdt zijn nummer van het ene seizoen op het volgende, en Wikipedia geeft een nieuwe selectie zelf nummers.
  In de geschiedenis kunnen maar 67 regels een nummer van het jaar ervoor krijgen, en 13 daarvan botsen met een nummer dat dat seizoen al bestaat.
- **Alternatieven:** lege regels vullen met een gemarkeerd voorstel dat een redacteur bevestigt, met een nieuwe kolom en een regel in de importer.

## Een dubbel rugnummer is een melding, geen weigering

- **Datum:** 11 november 2026
- **Besluit:** de pagina Spelers meldt twee of meer spelers in de selectie met hetzelfde nummer, met het nummer en de namen, in een `Notice` voor de tabel (#1076).
  Een vertrokken speler en een vorig nummer tellen niet mee, en opslaan wordt niet geweigerd.
  Plakken van een opstelling kiest bij twee spelers met het nummer die ene speler die nog in de selectie zit, en laat de redacteur kiezen als een naam daar niet bij past of meer spelers in de selectie het nummer hebben.
- **Waarom:** een nummer gaat soms over van een vertrokken speler naar een nieuwe, en een redacteur verandert twee spelers na elkaar.
- **Alternatieven:** het formulier weigert een nummer dat een speler van de selectie al heeft.

## Het adres van een club schrijft letters zonder los accent uit, zonder doorverwijzing van het oude adres

- **Datum:** 11 november 2026
- **Besluit:** `clubSlug` in `packages/db/src/clubs.ts` schrijft de letters uit dezelfde lijst uit als het adres van een speler (`slugLetters` in `packages/db/src/slug-letters.ts`, de ene plek voor beide, #1121): ø wordt o, æ wordt ae, enzovoort.
  De uitzondering voor een Vietnamese đ blijft bij personen, want een club heeft geen land.
  - **De twee clubs:** op de kopie van acceptatie van 10 november 2026 veranderen er twee van de 118, zonder botsing: `lillestr-m-sk` wordt `lillestrom-sk` en `n-stved-if` wordt `naestved-if`.
    Een club houdt zijn adres als zijn naam verandert, dus de lijst `clubFullNames` in `apps/importer/src/club-names.ts` noemt ze (zonder andere schrijfwijzen), en `repairClubs` zet bij de volgende run van de import het adres van de naam.
    Een test laat zien dat `repairClubs` zo het adres van een bestaande club verandert, en dat het het oude laat staan als een andere club het nieuwe heeft.
  - **Geen doorverwijzing:** het oude adres van een club leidt niet door.
    Een club heeft zijn adres in één kolom (`clubs.slug`) en geen tabel met oude adressen, zoals `person_slugs` voor spelers.
    Doorverwijzen vraagt dus een migratie en een tabel, en het adres van een club zit ook in de adressen van wedstrijdverslagen.
    Het oude adres geeft "niet gevonden".
  - **Een nieuwe letter:** een test controleert de namen van de verzonnen wedstrijden van de seed en van de lijst `clubFullNames`, en faalt als een naam een letter verliest.
- **Waarom:** een club met een ø of æ in zijn naam verloor die letter, en kreeg een adres als `n-stved-if`.
  Het gaat om twee clubs met elk één wedstrijd en geen verslag, en de site is nog niet gelanceerd en acceptatie wordt niet geïndexeerd, dus er is geen link van buiten die zou breken.
  Een tabel met doorverwijzingen voor twee adressen is het niet waard.
- **Alternatieven:** een tabel `club_slugs` met doorverwijzing, zoals bij spelers (een migratie voor twee adressen); alleen de nieuwe clubs het goede adres geven en de twee laten staan (de twee houden dan hun fout).
- **Later:** een club heeft sinds #1264 wel een land (zie _Een club heeft één land, uit Wikidata of van de redactie_ in `hosting-en-data.md`); de uitzondering voor de đ blijft bij personen, want een adres hangt niet van dat land af.

## Een overgenomen opstelling krijgt de rugnummers van de dag van de wedstrijd, en een afwijkend nummer wordt gemeld

- **Datum:** 11 november 2026
- **Besluit:** de knop die de opstelling van de vorige wedstrijd overneemt, geeft elke speler uit de selectie het rugnummer dat op de dag van deze wedstrijd geldt, niet het nummer uit de vorige wedstrijd, en het formulier meldt een nummer dat daarvan afwijkt (#1122).
  - **Eén plek die het nummer van een dag zegt:** `shirtNumberOn` in `apps/site/src/beheer/match-reports.ts`, met de kolommen `previous_shirt_number` en `shirt_number_from` uit _De selectie onthoudt één vorig rugnummer met de datum van de wissel_.
    `readSquad` past hem toe op de selectie, en zowel `findPreviousLineUp` als de controle van het formulier gebruiken die selectie, dus er is geen tweede regel.
  - **Het overnemen:** een speler uit de selectie met een nummer op die dag krijgt dat nummer in zijn rij.
    Een speler zonder nummer in de selectie houdt het nummer van de vorige wedstrijd, en een speler die niet in de selectie staat komt terug als Andere speler, zoals eerst.
  - **De melding:** staat bij een rij van onze kant een speler uit de selectie met een ingevuld rugnummer dat niet het nummer van de dag is, dan staat er een melding bij dat veld, zoals "rugnummer 7, maar Jan Testspeler draagt op 31 oktober 2026 nummer 9".
    De melding zegt ook dat het veld leeg mag blijven voor dat nummer.
    `checkReportForm` geeft hem bij de waarschuwingen (`warnings`) onder het veld van de rij (`speler-wij-3-rugnummer`), dus opslaan blijft mogelijk.
    Een leeg veld, een speler zonder nummer in de selectie, een speler die met zijn naam is getypt en een speler van de tegenstander krijgen geen melding.
  - **Toegankelijk:** de melding is tekst met "Let op:" voor een schermlezer, staat in de kaart van de opstelling vóór de tabel en verwijst naar het veld, en het veld wijst met `aria-describedby` naar de melding.
    Na een antwoord van de server zonder fout gaat de focus naar de eerste melding, en met een fout naar de lijst met fouten, zoals eerst.
    De pagina die opent, neemt de focus niet.
  - **De invoer in de browser:** een overgenomen opstelling met de rugnummers van de dag wordt bewaard zoals getypte invoer en komt terug met Herstel na het herladen van de pagina.
- **Waarom:** krijgt een speler tijdens het seizoen een ander rugnummer, dan stond hij in de eerste wedstrijd daarna met zijn oude nummer in het verslag, zonder waarschuwing.
- **Alternatieven:** het nummer weglaten bij het overnemen, zodat het veld leeg is en de selectie het zegt (dan ziet de redacteur het nummer niet meer in het formulier); een afwijkend nummer weigeren (een wedstrijd kan echt met een ander nummer zijn gespeeld).

## Het overzicht van alle spelers staat op `/spelers/overzicht` en `/spelers/overzicht/land`, met `overzicht` als gereserveerd adres

- **Datum:** 11 november 2026
- **Besluit:** het overzicht van alle spelers staat op `/spelers/overzicht` (op naam) en `/spelers/overzicht/land` (op land), en `overzicht` is een gereserveerd adres voor spelers (#1138).
  - **Gereserveerd:** `reservedPlayerSlugs` in `packages/db/src/person-slugs.ts` heeft `kies` en `overzicht`, en `isPlayerSlug` leest die lijst, zodat geen persoon `overzicht` als slug krijgt.
    Een test controleert dat.
  - **Geen aparte vorm met een vraagteken:** elke weergave is een eigen pagina met een eigen adres, in de sitemap en niet `noindex`.
    De pagina leest de gegevens op elk verzoek (`force-dynamic`) en toont de foutpagina zonder database.
  - **Een link, geen menu-item:** `/spelers` heeft in de titelrij een link "Alle spelers"; het hoofdmenu wijst op beide pagina's Spelers aan.
    **Later:** vervangen door het item "Overzicht" in het submenu van Spelers (#1141), zie "Het submenu van Spelers heeft twee items".
- **Waarom:** de pagina van een speler en van een seizoen delen het ene dynamische deel `/spelers/<…>` (zie het commentaar in `app/spelers/[seizoen]/page.tsx`).
  Een vaste map wint, maar dan mag geen speler dat adres als naam hebben.
  Elke weergave heeft een eigen adres, zodat je er een kunt delen en het zonder JavaScript werkt.
- **Alternatieven:** `/spelers/alle` of `/spelers?weergave=land` (een vraagteken in het adres is geen eigen pagina en vergt een tweede pad); `/overzicht/spelers` (buiten het onderdeel Spelers).
- **Later:** zie _De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie_ (14 november 2026): `cijfers` is ook een gereserveerd adres.

## De lijst van alle spelers staat op achternaam zonder voorvoegsel, met alleen naam, linie en jaren

- **Datum:** 11 november 2026
- **Besluit:** de lijst op naam is gesorteerd op achternaam zonder voorvoegsel, dan voornaam, en gegroepeerd onder de beginletter met de regels van `foldLetters`.
  Het overzicht toont per speler alleen de naam, de linie en de jaren (#1138).
  - **Sorteren:** `sortPlayers` in `apps/site/src/players-overview.ts` vergelijkt de gevouwen achternaam en dan de gevouwen voornaam met `Intl.Collator('nl')`.
    Đuričić staat onder D, Ødegaard onder O, Čmovš onder C en Þórisson onder T, zoals hun adres (`slugLetters`).
    Een persoon zonder opgeslagen naamdelen krijgt zijn naam als tekst gesplitst (`splitPersonName`).
  - **De jaren:** een periode van één seizoen is dat seizoen ("2024/25"), een langere periode het eerste jaar tot het jaar waarin het laatste seizoen eindigt ("2013–2017"), en een periode die het huidige seizoen bevat eindigt op "sinds 2024".
    Een gat in de loopbaan geeft twee periodes (`periodsOf`).
  - **Het totaal en het jaar:** het aantal spelers en het eerste jaar komen uit de gegevens: een persoon telt mee als hij een rij in `players` heeft.
  - **Een component voor de rij:** `PlayerList` in het designsysteem is de lijst met rijen (achternaam vet, dan de voornaam, daaronder de regel met de jaren), in één kolom en vanaf 52 rem in twee.
    `BarList` heeft er `wide` bij, voor namen van landen, en `wideOnly`, voor rijen die een telefoon niet toont.
- **Waarom:** supporters zoeken een achternaam zonder "van" of "de", en hetzelfde vouwen van letters maakt het adres en de sortering gelijk.
  Een rij met alleen die drie dingen blijft kort genoeg voor ruim vierhonderd namen.
- **Alternatieven:** sorteren op de naam zoals hij geschreven wordt (Joost van Aken onder J of V); een loopbaanbalk, land en doelpunten in elke rij (te zwaar voor een lijst waarin je zoekt).

## "Op nummer" staat pas in de keuze als de pagina er is

- **Datum:** 11 november 2026
- **Besluit:** "Op nummer" komt later in een eigen issue en staat niet in de keuze tot die er is (#1138).
- **Waarom:** een keuze zonder pagina erachter is een dode link, en het rugnummer vraagt eigen gegevens.
- **Alternatieven:** de keuze nu al tonen, uitgeschakeld.

## Spelers hebben een eigen zoekpagina, `/spelers/zoeken`

- **Datum:** 11 november 2026
- **Besluit:** spelers hebben een eigen zoekpagina, `/spelers/zoeken`, los van het zoeken in het nieuws (#1130).
  Een speler zoekt op zijn naam en op zijn oude namen, met de letterregels van het adres.
  Het adres `zoeken` is voor spelers gereserveerd, zoals `kies` en `overzicht` (`reservedPlayerSlugs`).
  - **Zoeken:** elk woord wordt geschreven zoals een adres (`foldLetters`, streepjes als scheiding) en moet een deel zijn van `persons.slug` of van een rij in `person_slugs`; een `đ` zoekt als `dj` en als `d`.
    Een woord zonder letter of cijfer vindt niemand.
    De grenzen en de tekst zijn die van het nieuws (`parseSearch`, gedeeld).
  - **Het resultaat:** hoogstens tien spelers op achternaam en dan voornaam, met de naam als link en daaronder de linie en de seizoenen ("2019/20 – 2023/24").
    Het is `PlayerList` met `order="given-first"`, zodat de naam leest als `PlayerName` en niet als "Aken, Joost van".
  - **De link:** een tweede link in de titelrij van `/spelers`, naast "Alle spelers"; geen zoekveld in het menu of de kop.
    **Later:** vervangen door het item "Zoeken" in het submenu van Spelers (#1141); de titelrij van `/spelers` heeft geen links meer.
- **Waarom:** nieuws en spelers hebben al elk hun eigen onderdeel in het menu, en twee losse pagina's houden formulier en resultaten eenvoudig.
  Een speler heeft geen datum en een andere vorm dan een bericht, dus ze in één lijst mengen vraagt om regels voor de volgorde en de soort.
  Dezelfde letterregels als het adres zorgen dat "Džeko" en "Dzeko" dezelfde speler vinden, en de oude adressen vinden de oude naam.
- **Alternatieven:** één zoekpagina voor de hele site op `/zoeken`, met de spelers boven het nieuws in één lijst; een zoekveld op `/spelers` zelf; een zoekindex of FULLTEXT (de lijst is klein); alleen zoeken op het begin van de achternaam.
- **Nadeel:** een bezoeker moet weten dat spelers een eigen zoekpagina hebben; een zoekvraag naar een speler op `/nieuws/zoeken` vindt alleen koppen.

## Het submenu van Spelers heeft twee items

- **Datum:** 11 november 2026
- **Besluit:** onder het hoofdmenu van Spelers staat een submenu met "Overzicht" (`/spelers/overzicht`, ook `/spelers/overzicht/land`) en "Zoeken" (`/spelers/zoeken`) (#1141).
  Op `/spelers` en op de pagina van een seizoen is geen van beide de huidige pagina.
  - **Hetzelfde onderdeel als Nieuws en Wedstrijden:** de items staan als `subitems` van Spelers in `SiteNavigation`, en `currentOf` wijst de huidige pagina aan.
    Een slot `@subnav` is niet nodig, omdat de links vast zijn: het slot bestaat voor de keuze van competitie in het adres van Wedstrijden.
  - **De titelrij:** de links "Alle spelers" en "Zoek een speler" zijn uit de titelrij van `/spelers` weg.
- **Waarom:** het hoofdmenu is al de weg naar `/spelers`, en twee links in de titelrij waren de enige plek waar je de andere pagina's vond.
- **Alternatieven:** een eerste item "Seizoen" of "Selectie"; een slot `@subnav` voor Spelers, met dezelfde vaste links.
- **Later:** zie _De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie_ (14 november 2026): het submenu heeft drie items, Cijfers, Overzicht en Zoeken.

## De bronvermelding van Wikipedia blijft in de zijkolom van het overzicht

- **Datum:** 11 november 2026
- **Besluit:** `WikipediaCredit` staat op `/spelers/overzicht` en `/spelers/overzicht/land` in de zijkolom, ook nu het overzicht op naam twee kolommen heeft (#1141).
- **Waarom:** de projecteigenaar wil de vermelding altijd in de zijkolom.
- **Alternatieven:** een regel onderaan de pagina, zoals het eerste issue (#1138) vroeg.
- **Later:** vervangt de regel onderaan de pagina uit #1138.
- **Later:** de bron staat sinds 24 november 2026 als laatste kaart in de kolommen, niet meer in een zijkolom (#1627).

## Een werelddeel komt uit een vaste tabel van landcodes

- **Datum:** 11 november 2026
- **Besluit:** één vaste tabel in `packages/shared` (`continents.ts`), één werelddeel per land van `countryCodes`, en de kaart "Per werelddeel" op `/spelers/overzicht/land` telt daarmee de spelers (#1141).
  - **UEFA:** een land dat in twee werelddelen ligt hoort bij het werelddeel van zijn voetbalbond: Turkije, Rusland, Cyprus, Georgië, Armenië, Azerbeidzjan, Kazachstan en Israël zijn Europa.
    Midden-Amerika en het Caribisch gebied horen bij Noord-Amerika.
  - **Onbewoond:** Antarctica en Heard en McDonaldeilanden zijn Oceanië, Bouvet en de Franse Zuidelijke Gebieden zijn Afrika, Zuid-Georgia is Zuid-Amerika, omdat het er zes moeten zijn.
  - **Onbekend:** een speler zonder land telt in geen werelddeel, en een regel onder de lijst zegt hoeveel dat er zijn.
  - **De lijst:** aflopend op aantal, bij gelijk aantal op naam, een werelddeel zonder spelers met 0, in twee kolommen (`List` met `columns`).
  - **De test:** elke landcode die de pagina kent staat in de tabel, en geen code staat er twee keer.
  - **De kaart "Ze komen uit het noorden":** de titel was "Uit het noorden", en het anker volgt de titel: `ze-komen-uit-het-noorden`, zonder oud anker ernaast.
- **Waarom:** we bewaren alleen een land per persoon, en een tabel van circa 250 codes is kleiner dan een nieuwe kolom in de database.
- **Alternatieven:** een werelddeel uit Wikidata halen; een land in twee werelddelen laten meetellen.

## Automatische correctie staat uit bij zoekvelden, namen, adressen en codes

- **Datum:** 11 november 2026
- **Besluit:** `autoCorrect="off"` staat op de zoekvelden van de site en van Beheer, op de namen van spelers, clubs en stadions in Beheer, op het veld voor een Wikipedia-pagina en op het e-mailadres en de code bij het inloggen; `autoCapitalize="off"` er ook bij waar een hoofdletter fout is (#1141).
  - **Aan het zoekveld:** `/nieuws/zoeken`, `/spelers/zoeken` (gedeeld in `SearchForm`) en de zoekvelden van Berichten, Clubnamen, Stadions, het zoeken van een speler en van een persoon.
  - **Namen:** voornaam, tussenvoegsel (ook `autoCapitalize`) en achternaam van een speler, de naam van een club (Clubnamen en "nieuwe club" bij een wedstrijd) en van een stadion (Stadions en het stadion bij een wedstrijd), en het veld Wikipedia-pagina.
  - **Inloggen:** het e-mailadres en de code, beide met `autoCapitalize="off"`.
  - **Aan gelaten:** lopende tekst, zoals de titel, de intro en de toelichting van een artikel, de toelichting bij het verbergen van een bericht, en de velden van het contactformulier en van een wedstrijd die hier niet staan.
- **Waarom:** de browser verbetert een achternaam of een zoekterm tot een woord dat er niet staat; bij een artikeltekst helpt verbeteren juist.
- **Alternatieven:** overal uit; alleen op het zoekveld van de spelers.

## De regel onder de naam van een overleden speler toont de jaren, zonder leeftijd

- **Datum:** 11 november 2026
- **Besluit:** een overleden speler toont "plaats, geboortejaar–sterfjaar" onder de naam, zonder leeftijd: "Herten, 1950–2020" (#1147).
  `lifeOf` in `apps/site/src/player-page.ts` bouwt de regel, en `today` en of de speler in het lopende seizoen staat komen als argument binnen.
  Het zijn vier gevallen, in deze volgorde (het eerste heeft twee vormen):
  - **Een jaar van overlijden en een geboortejaar:** plaats, jaren en geen leeftijd.
  - **Een jaar van overlijden zonder geboortejaar** (aangevuld op verzoek van de projecteigenaar, 12 november 2026): "overleden in 2020", en met een bekende geboorteplaats "geboren in Herten, overleden in 2020".
    Nooit "Herten, overleden in 2020": dat leest als de plaats van overlijden.
    Er staat geen streepje en geen leeftijd, en een schermlezer hoort dezelfde woorden.
  - **Geen sterfdatum en een geboortejaar van meer dan honderd jaar geleden:** alleen "geboren in 1920", zonder plaats en leeftijd.
  - **Geen sterfdatum, een geboortedatum op de dag, en een rij in het lopende seizoen of een lezing van Wikidata van de laatste 60 dagen:** plaats, jaar en leeftijd, zoals eerder.
  - **Alles daarbuiten**, een oud-speler zonder recente lezing of een geboortedatum die alleen het jaar kent: plaats en jaar, zonder leeftijd.
  - **Een schermlezer** hoort "geboren in 1950, overleden in 2020".
    De zichtbare tekst met het streepje is voor een schermlezer verborgen (`aria-hidden`), en een tekst met de woorden is alleen voor hem zichtbaar.
  - **Kaal en feitelijk:** de pagina toont geen volledige sterfdatum, geen leeftijd bij overlijden en geen woorden als "in memoriam".
    Het overzicht, de selectiepagina en het zoeken tonen niets nieuws.
- **Waarom:** de leeftijd bij overlijden is een tweede getal dat een supporter niets toevoegt boven de jaren, en we tonen geen leeftijd van iemand van wie we niet weten of hij nog leeft.
  Wikidata ververst elke persoon zonder sterfdatum binnen een maand, dus 60 dagen is een lezing die nog als vers geldt.
- **Alternatieven:** een leeftijd bij overlijden tonen; de volledige datum tonen; een markering in lijsten (meer werk en meer visuele verandering).
- **Later:** vervangt de regel "alleen een speler in de selectie van dit seizoen krijgt een leeftijd" uit _De regel onder de naam is plaats, jaar en leeftijd, en de kerngetallen beginnen met seizoenen en wedstrijden_ (11 november 2026).

## Een jaar van overlijden dat de redactie invult, gaat voor Wikidata

- **Datum:** 11 november 2026
- **Besluit:** het formulier van een speler in Beheer heeft het veld "Jaar van overlijden" (#1147), met een zichtbaar label en een eigen foutmelding ("Vul een jaar van overlijden in met vier cijfers, van 1850 tot en met 2026, of laat het veld leeg.").
  Het jaar moet vier cijfers zijn, niet voor 1850 en niet later dan dit jaar.
  - **De bron `manual`:** zoals bij de linie en het land (#1051) krijgt de persoon `death_date_source = 'manual'`, en de importer overschrijft hem nooit.
  - **Leegmaken:** de redactie kan het veld leegmaken, en dan geldt weer Wikidata: de persoon krijgt `wikidata_read_at` leeg en de importer leest hem bij de volgende run opnieuw.
  - **Bij een speler met een jaar van Wikidata** toont het veld dat jaar.
    Een ongewijzigd veld verandert niets en maakt het jaar niet `manual`.
  - **Het logboek** schrijft "jaar van overlijden van de persoon: geen → 2018".
- **Waarom:** de redactie weet het beter dan een bron voor een speler zonder artikel, en een fout in Wikidata mag een correctie van de redactie niet wissen.
- **Alternatieven:** Wikidata laten winnen (een fout in Wikidata wist een correctie); een volledige datum laten invullen (we tonen alleen het jaar).

## De kaart "Laatste overwinning" telt alleen de Eredivisie en de dagen bij het tonen

- **Datum:** 9 november 2026
- **Besluit:** de zijkolom van Tegenstanders heeft onder "Het moeilijkst" de zachte kaart "Laatste overwinning" (`LastWinCard`) met de clubs van het nieuwste seizoen in de stand, zonder sc Heerenveen, van de langste tijd sinds onze laatste overwinning tot de kortste (#989).
  - **Welke winst:** de laatste wedstrijd in de Eredivisie met meer doelpunten voor dan tegen (`listClubLastWins` in `packages/db`), los van de schakelaar.
    Beker en strafschoppen tellen niet.
  - **Volgorde:** de oudste datum bovenaan, dezelfde datum op naam (`localeCompare` met `nl`), een club die we nog nooit versloegen onderaan met "Nog nooit gewonnen" en zonder balk.
  - **De dagen:** kalenderdagen tot vandaag naar de datum in Nederland (`lastWinsOf` en `dutchDay`), bij elke vertoning berekend en niet in de cache bewaard.
    Een uitslag zonder tijd telt als de speeldag, en een wedstrijd van vandaag toont 0 dagen.
  - **De balk:** de bestaande `Bar` naast de datum, als deel van de langste wachttijd.
    Het designsysteem exporteert daarvoor `Bar`, `sharesOf` en `BarPlace` (aangevuld, 12 november 2026; de wrapper `hf-bar-place`, waarin de balken de breedte van hun plaats bevragen); de tabel is een `DataTable` met tekst in een `BarPlace`, zonder `hf-bar-table` omdat de kop en de datum op een telefoon moeten kunnen afbreken, en `DataTable` zelf is niet veranderd.
  - **Een zin onder de kop** (aangevuld, 12 november 2026): "Alleen wedstrijden in de Eredivisie tellen.", omdat de kaart de schakelaar niet volgt en een recente bekerwinst anders naast een oude datum kan lijken te staan.
    Het bijschrift van de tabel blijft zoals het was.
  - **Geen kaart:** met minder dan twee clubs naast sc Heerenveen, of zonder stand.
  - **Een club zonder pagina** (aangevuld, 12 november 2026): een club van de stand die we nooit troffen, of die de stand anders schrijft dan wij, staat onderaan met "Nog nooit gewonnen", zonder link en zonder balk.
  - **Mijlpaal:** E4 – Tegenstanders en clubs.
- **Waarom:** er is geen nieuwe gegevensbron nodig, de kaart volgt het seizoen vanzelf en geen club valt zomaar weg.
  De dagen in de cache zouden na middernacht niet kloppen.
- **Alternatieven:** clubs met een wedstrijd dit seizoen; alle competities of de schakelaar volgen; een nieuwe optie op `DataTable` voor een balk.
- **Later:** 12 november 2026 (#1152): de kaart toont de datum van de laatste overwinning niet meer.
  De tabel heeft twee kolommen, de club en "Dagen geleden", en de balk staat achter de dagen in dezelfde cel in plaats van achter de datum.
  De dagen staan rechts uitgelijnd, met de kop over het getal en de balk samen.
  Daarvoor kreeg een kolom van een `DataTable` met tekst de optie `bar: true`, die de kop en de cellen naar het einde uitlijnt; `DataTable` is dus wel veranderd.
  Een club die we nooit versloegen, houdt "Nog nooit gewonnen" in die kolom, zonder balk.

## Wedstrijden hebben een eigen zoekpagina, `/wedstrijden/zoeken`

- **Datum:** 12 november 2026
- **Besluit:** wedstrijden hebben een eigen zoekpagina, `/wedstrijden/zoeken`, met één `GET`-formulier (#1150).
  Elke keuze staat in het adres.
  De resultaten zijn het bestaande component `Match`, gegroepeerd per seizoen, 25 per pagina.
  Elke waarde heeft een aantal ("en" tussen groepen, "of" binnen een groep), en een waarde met 0 valt weg, tenzij ze gekozen is.
  De uitslag "gelijk" omvat een wedstrijd die met strafschoppen is beslist.
  Scheidsrechter, publiek, land, stadion, opstelling, ronde en aftrap zijn geen filter.
  - **De naam van het adres:** `tegen` (de adresnaam van de club), `van` en `tot` (een seizoen als `2019/20`), `waar` (`thuis`, `uit`), `competitie` (`eredivisie`, `eerste-divisie`, `knvb-beker`, `europa`, `johan-cruijff-schaal`), `uitslag` (`gewonnen`, `gelijk`, `verloren`), `dag` (`maandag` tot en met `zondag`), `doelpuntenmaker`, `wij` en `zij`, `volgorde` (`nieuwste`, `oudste`) en `pagina`.
    Een waarde die niet bestaat wordt genegeerd en geeft geen foutpagina.
    **Later:** #1151 voegt `clubs`, `doelpunten`, `strafschoppen`, `maand`, `op` en de volgorde `doelsaldo` toe (zie _De zoekpagina begint met vragen en met Op deze dag_).
  - **Europa:** elke Europese beker en zijn play-offs: Champions League, Europa League, Europacup II, Intertoto Cup, UEFA Cup en de play-offs voor Europees voetbal.
    Elke competitie van de database hoort bij precies één groep, zodat de aantallen bij elkaar de hele lijst zijn.
  - **Het aantal achter een waarde:** het aantal wedstrijden dat je krijgt als je de waarde toevoegt, met de andere keuzes zoals ze zijn.
    Staat er al een waarde van de groep aan, dan telt de nieuwe erbij: "Thuis" toont dan de wedstrijden thuis of uit.
    Een groep zonder keuze telt wat elke waarde alleen oplevert.
  - **Hoe het telt:** de pagina leest de gespeelde wedstrijden (circa 1.400) in één keer, houdt ze vijf minuten vast en filtert en telt in het geheugen (`match-search.ts`).
    Alleen de doelpuntenmaker vraagt de database per zoekopdracht.
  - **De doelpuntenmaker:** een speler van ons die een doelpunt maakte, geen eigen doelpunt, gezocht met de letterregels van `/spelers/zoeken` en dus ook onder zijn oude naam.
    Een doelpunt zonder koppeling aan een speler, zoals veel van de oude wedstrijden, vindt niemand.
  - **Het formulier:** op een telefoon een uitklapper boven de resultaten, dicht bij een zoekopdracht en open zonder; op een breed scherm een kolom links (`Page.Sidebar` met `start`).
    **Later:** #1157 maakt er één lijst van acht rijen van, zonder de uitklapper boven de resultaten (zie _De filters van de wedstrijdzoeker klappen open en dicht, op één niveau_).
    Het formulier verstuurt alleen met de knop "Toon wedstrijden": een keuze die de pagina direct ververst, breekt de toegankelijkheidsregels.
    De aanvankelijk geplande keuzelijst "Volgorde" en het aantal "1–25 van 76" boven de lijst zijn voor nu weggelaten; het adres kent `volgorde=oudste` nog.
  - **Zonder resultaat:** de kop "Geen wedstrijden", de zin en de chips blijven, en "Laat één keuze weg:" noemt elke keuze met het aantal dat je dan krijgt; een keuze met nog steeds 0 staat er niet bij.
  - **Het submenu:** Wedstrijden heeft de items Cijfers, Tegenstanders en Zoeken; Zoeken houdt de keuze van competitie niet vast, omdat de pagina eigen filters heeft (`app/@subnav/wedstrijden/zoeken`).
- **Waarom:** een supporter zoekt in wedstrijden op wat hij zich herinnert (een club, een dag, een uitslag), niet op een naam.
  De aantallen laten zien wat de keuze oplevert voordat hij zoekt.
  Hetzelfde component als de seizoenspagina's houdt het uiterlijk gelijk, en een gewoon formulier werkt zonder JavaScript en is te delen.
  De gegevens over scheidsrechter, publiek, stadion en opstellingen zijn te dun, en een land van een club hebben we niet.
- **Alternatieven:** het formulier als zin met keuzelijsten; een groot overzicht met een strip per seizoen en feiten bovenaan; één zoekpagina voor de hele site; een eigen kaart per wedstrijd met een W/G/V-vak (de kleuren van `Match` volstaan); een telling per aantal in de database.
- **Nadeel:** het aantal achter elke waarde kost per verzoek een telling per waarde, in het geheugen.
  De lijst is klein, dus dat is genoeg; een zoekindex is niet nodig.
- **Later:** een land van een club hebben we sinds #1264 wel (zie _Een club heeft één land, uit Wikidata of van de redactie_ in `hosting-en-data.md`); het filter op het land van de tegenstander komt in #1267.
- **Later:** de play-offs zijn sinds #1282 een eigen groep, Play-offs (`play-offs`), en horen niet meer bij Europa; zie _De play-offs voor Europees voetbal zijn een keuze van een eigen, tussen Eredivisie en Beker_.
- **Later:** de groep Europa van het filter Competitie is sinds #1354 vijf keuzes, een per Europese beker; zie _De kaart Per competitie toont elke Europese competitie op een eigen regel_.

## De zoekpagina begint met vragen en met Op deze dag

- **Datum:** 12 november 2026
- **Besluit:** zonder keuze in het adres toont `/wedstrijden/zoeken` onder de filters negen kaarten met vragen en de kaart "Op deze dag" (#1151).
  De kaarten en de kaart gebruiken extra parameters in het adres, die het formulier niet als veld toont, in plaats van nieuwe velden.
  De lijst met kaarten staat vast in de code (`match-search-start.ts`); de getallen worden bij elk verzoek geteld uit dezelfde lijst wedstrijden als de resultaten.
  "Vandaag" is de datum in Europe/Amsterdam.
  - **De namen van het adres:** `clubs` (meer keer, de adresnaam van een club), `doelpunten` (ten minste zoveel doelpunten van beide clubs), `strafschoppen` (`ja`), `maand` en `op` (een maand, of een dag en een maand), en `volgorde=doelsaldo`.
    Elke parameter telt mee in de aantallen, staat als chip boven de resultaten en in de zin, en het formulier bewaart ze in verborgen velden.
  - **De negen vragen:** elke uitzege in Europa zonder tegendoelpunt (`competitie=europa`, `waar=uit`, `uitslag=gewonnen`, `zij=0`); de derby tegen sc Cambuur; Ajax, PSV en Feyenoord; vrijdagavond thuis; zeven doelpunten of meer, met de grootste uitslag als regel; alle 0–0's; beslist met strafschoppen; op een maandag; onze grootste zeges, op doelsaldo.
    Een kaart zonder wedstrijd valt weg.
    De regel "de zeldzaamste dag" staat er alleen als geen andere dag van de week minder wedstrijden heeft.
  - **De volgorde `doelsaldo`:** het hoogste doelsaldo eerst, dan de meeste doelpunten, dan de nieuwste.
    De lijst loopt door de seizoenen heen, dus er zijn geen seizoenskoppen.
    De volgorde alleen is geen keuze, en geeft dus geen resultaten.
  - **Op deze dag:** de wedstrijden van dezelfde dag en maand in eerdere jaren, de nieuwste eerst.
    Een 29 februari telt op 28 februari niet mee, en een datum die niet bestaat (31 april) laat alleen de maand staan.
    De "alle wedstrijden in november" is een zoekopdracht met alleen de maand.
  - **Niet gedaan:** een keuzelijst "Volgorde" met "Op doelsaldo" en het aantal "1–25 van 76" ontbreken nog, zoals de beslissing over #1150 zei; de keuze "alleen een Europese competitie" is `competitie=europa`.
- **Waarom:** een supporter weet niet altijd wat hij zoekt, en een vraag met een getal nodigt uit.
  Een veld voor "meer clubs tegelijk" of "ten minste zeven doelpunten" maakt het formulier zwaarder voor een zeldzame vraag, terwijl een adres met een parameter elke vraag deelbaar en te bewaren houdt.
- **Alternatieven:** alleen de kaarten die het formulier al kent (vijf van de negen blijven dan niet over); een veld voor elke vraag; een eigen pagina per vraag.
- **Nadeel:** een parameter die geen veld heeft, is alleen te veranderen via de chip of het adres.
- **Later:** zie _De uitslagen van Op deze dag hebben de kleur van de uitkomst_ in `designsysteem.md` (30 november 2026): de inleiding is nu een paar hele zinnen, ook over winst, gelijkspel en verlies.

## Het beheer kent drie rollen: eigenaar, redacteur en auteur

- **Datum:** 12 november 2026
- **Besluit:** `owner` (eigenaar), `editor` (redacteur) en `author` (auteur), in `admin_users.role` (#1156).
  De rollen `beheerder` en `moderator` gaan op in redacteur: migratie `0072_manage_admin_accounts` zet elk bestaand account op `editor`.
  De eigenaar beheert de accounts; een redacteur mag verder alles; een auteur schrijft alleen zijn eigen artikelen (`created_by`) en publiceert niet en haalt niets offline.
  - **Waar het staat:** `editorRoles` in het schema is de eigenaar en de redacteur; elke pagina en actie vraagt die, behalve de artikelen, de startpagina, Mijn account en uitloggen, die elke rol toelaten.
    `src/beheer/routes.test.ts` controleert per bestand welke rollen `requireRole` noemt.
  - **De artikelen:** een auteur krijgt "niet gevonden" voor een artikel van een ander, ook in het voorbeeld en de versies, en `saveArticle` slaat een artikel van een ander niet op.
    Een verzoek om te publiceren of in te trekken van een auteur geeft "niet gevonden", ook als hij het zelf maakt.
    Een auteur mag een artikel van hem dat al op de site staat wel bewerken, zoals het issue zegt; die wijziging staat er meteen.
  - **Het menu:** `src/beheer/screens.ts` schrijft de rollen uit in plaats van ze uit het schema te halen, omdat de balk in de browser draait; een test houdt ze gelijk.
- **Waarom:** het beheer heeft een handvol mensen, en een aparte rol voor moderatie levert weinig op.
  Een auteur voor nieuws en columns is wat #40 vraagt, en publiceren door een tweede persoon past bij de controlestap daar.
- **Alternatieven:** de twee bestaande rollen houden en er eigenaar boven zetten; een auteur zelf laten publiceren; een auteur zijn gepubliceerde artikel niet meer laten bewerken.
- **Later:** zie _Een auteur publiceert en trekt zijn eigen artikelen in_ (12 november 2026): een auteur publiceert en trekt nu zijn eigen artikelen in; een artikel van een ander blijft voor hem "niet gevonden".

## De eigenaar beheert accounts in het beheer, en alleen de opdracht maakt een eigenaar

- **Datum:** 12 november 2026
- **Besluit:** de eigenaar voegt accounts toe, wijzigt voornaam, adres en rol en zet ze aan of uit, op `/beheer/accounts`.
  De rol eigenaar geeft alleen `admin create <adres> owner` op de host; bij een account dat er al is, zet de opdracht de rol, en een nieuw account heeft een voornaam nodig.
  Het formulier van de eigenaar heeft geen rol en geen status, en een verzoek dat ze toch stuurt, krijgt een fout zonder veld.
  Een account wordt nooit verwijderd.
  Elke wijziging schrijft `account.create`, `account.edit`, `account.disable` of `account.enable` in `audit_log`, met het nummer van het account en in `detail` wat er veranderde, nooit een adres.
  Aan en uit zijn twee eigen acties, omdat ze in het logboek het belangrijkst zijn.
- **Waarom:** de opdracht op de host was er voor een handvol mensen; met een redactie wil de eigenaar het zelf kunnen.
  Een migratie met het adres van de eigenaar zou persoonsgegevens in een openbare repository zetten.
  Het logboek verwijst naar accounts, dus verwijderen breekt het.
- **Alternatieven:** ook redacteuren laten beheren; de eigenaar met een migratie maken; accounts verwijderen; één actie `account.edit` voor alles.

## Een nieuw adres beëindigt de sessies van het account

- **Datum:** 12 november 2026
- **Besluit:** verandert de eigenaar het adres van een account, of zet hij het uit, dan verdwijnen in dezelfde transactie alle sessies en inloglinks.
  Een adres dat al bij een ander account hoort, kan niet: de fout staat bij het veld.
  Verandert de eigenaar zijn eigen adres, dan is hij ook zelf uitgelogd.
- **Waarom:** wie het oude postvak nog kan lezen, blijft zo niet ingelogd.
- **Alternatieven:** de sessies laten lopen tot ze verlopen.

## Ieder zet zelf de mail van Wikipedia uit

- **Datum:** 12 november 2026
- **Besluit:** op `/beheer/mijn-account` zet een eigenaar of redacteur de mail over afwijkingen van Wikipedia uit, in de kolom `conflict_mail`.
  Hij staat standaard aan; een auteur krijgt hem nooit en ziet de keuze niet.
  De keuze schrijft `account.edit` in het logboek.
  De voornaam (`first_name`, hoogstens 50 tekens) staat alleen in het beheer: in de lijst van accounts, in de balk in de link "Mijn account (Eva)", en bij wie iets deed (wie een bericht verborg, een versie opsloeg of een wedstrijd invulde), met het adres zolang er geen voornaam is.
  Het beheer heeft geen eigen pagina voor het logboek, dus "in het logboek" is daar waar het beheer zegt wie iets deed.
  De kopie van acceptatie krijgt de voornaam `Account <id>`.
- **Waarom:** het is de eigen inbox van iemand, en een auteur beslist niet over wedstrijden.
  Een voornaam leest prettiger dan een adres, en op de openbare site heeft hij niets te zoeken.
- **Alternatieven:** de eigenaar zet het voor iedereen; geen keuze; een eigen pagina voor het logboek.

## Rollen, accounts en Mijn account in één pull request

- **Datum:** 12 november 2026
- **Besluit:** rollen, accounts beheren en Mijn account komen in één pull request.
- **Waarom:** de eigenaar wil het zo; de delen hangen aan dezelfde tabel en dezelfde rolcontrole.
- **Alternatieven:** drie pull requests na elkaar.

## Een auteur publiceert en trekt zijn eigen artikelen in

- **Datum:** 12 november 2026
- **Besluit:** een auteur publiceert zijn eigen artikelen en trekt ze in, met dezelfde knoppen als een redacteur (#1159).
  Artikelen van een ander blijven voor hem "niet gevonden": `saveArticle` en `withdrawArticle` krijgen het account van de auteur mee en geven `missing` voor een artikel dat hij niet maakte.
  Het logboek schrijft `article.publish` en `article.unpublish` met zijn account, zoals bij een redacteur.
- **Waarom:** de redactie is klein en overlegt zelf; een verplichte tweede persoon vertraagt zonder dat het iets oplevert.
- **Alternatieven:** alleen een redacteur publiceert (zoals #1156 deed); een gepubliceerd artikel op slot voor zijn auteur.
- **Later:** zie _De redactie schrijft de Fantest in het beheer, en een ingevulde quiz is vergrendeld_ (25 november 2026): een auteur schrijft en publiceert ook de Fantest, elke quiz.

## De pagina Kwaliteit is een werktabel met een kolom per deel van de gegevens

- **Datum:** 12 november 2026
- **Besluit:** de kolommen zijn de delen van een wedstrijd of een persoon, zoals Doelpunten, Opstelling en Land: geen losse velden en geen grote groepen (#1161).
  Een lege cel is compleet.
  Een cel met een gat toont een kort teken (een getal, `?` of `…`) en is een link naar het deel van het formulier waar je het aanvult.
  Er zijn twee niveaus met dezelfde kolommen: een overzicht met een rij per seizoen of per letter, en een detail met een rij per wedstrijd of per persoon met een gat.
- **Waarom:** de redactie ziet in één blik waar de gaten zitten en dicht ze met één tik.
  Dezelfde kolommen op beide niveaus maken de tabel snel te leren.
- **Alternatieven:** de zinnen per seizoen houden, met een werklijst per soort gat (veel klikken en geen overzicht per wedstrijd).
  Een kolom per veld (te breed voor een telefoon).
- **Later:** de schakelaar tussen de tabel van de wedstrijden en die van de personen is sinds 16 november 2026 weg; de tabel van de wedstrijden staat onder Wedstrijden en wie naar de personen wil, gaat via Spelers zodra #1305 klaar is (#1304).

## Een detailtabel van de kwaliteit toont alleen rijen met een gat

- **Datum:** 12 november 2026
- **Besluit:** een seizoen of een letter toont alleen de wedstrijden of personen waar iets ontbreekt (#1161).
  Zonder gaten zegt de pagina "Alles compleet".
- **Waarom:** zo is de tabel een werklijst die korter wordt.
- **Alternatieven:** alle rijen, met lege rijen voor wat compleet is.

## Wat niet te vinden is, telt voorlopig mee als gat

- **Datum:** 12 november 2026
- **Besluit:** een gegeven dat niet te vinden is, zoals het aantal toeschouwers bij een oude bekerwedstrijd, blijft als gat in de tabel staan (#1161).
  Een markering "niet te vinden" komt later, in een eigen issue.
- **Waarom:** eerst zien hoeveel er echt ontbreekt, dan beslissen wat we als onvindbaar markeren.
- **Alternatieven:** nu al een markering per deel (meer werk en een kolom erbij in de database).

## Op een telefoon is een kolomkop van de kwaliteit één letter, met een legenda

- **Datum:** 12 november 2026
- **Besluit:** op een telefoon heeft elke kolom een kop van één letter, met de volledige naam als `abbr`, en een legenda boven de tabel (#1161).
  Op een breed scherm staat het hele woord.
  Elke link zegt voor een schermlezer voluit wat er ontbreekt en waar, zoals "2 doelpunten zonder speler bij Ajax, 14 augustus".
  De tabel schuift niet opzij.
- **Waarom:** zeven kolommen met hele woorden passen niet op 390 pixels.
- **Alternatieven:** schuine koppen (slecht leesbaar); een tabel die opzij schuift (het beheer schuift nergens opzij).

## Een formulier in het beheer bestaat uit delen, die elk een eigen adres hebben

- **Datum:** 12 november 2026
- **Besluit:** het formulier van een wedstrijd en dat van een persoon bestaan uit delen (#1161).
  Het hele formulier toont alle delen onder elkaar, met bovenaan een navigatie naar de delen.
  Elk deel heeft ook een eigen adres dat alleen dat deel toont, met de reden en Opslaan, en alleen dat deel opslaat.
  Het deel gebruikt dezelfde velden, controles en actie als het hele formulier.
  Het formulier van een wedstrijd heeft geen rechterkolom meer.
- **Waarom:** op een telefoon is het formulier van een wedstrijd lang, en een fout in een ander deel houdt de opslag tegen.
  Een los deel is rustig en snel.
  De rechterkolom kostte ruimte en hielp weinig.
- **Alternatieven:** een link naar een anker in het hele formulier (de rest van het formulier blijft in de weg).
  Tabbladen met JavaScript (een deel heeft dan geen eigen adres).

## Namen die op elkaar lijken en de lijst van Wikipedia krijgen een eigen pagina

- **Datum:** 12 november 2026
- **Besluit:** de kaarten "Personen die op elkaar lijken" en "Namen en de lijst van spelers" gaan naar `/beheer/kwaliteit/namen`, met een link boven de tabel van personen (#1161, gebouwd in #1165).
- **Waarom:** het zijn lijsten om te lezen, geen gaten om in te vullen.
- **Alternatieven:** ze onder de tabel laten staan.
- **Later:** de pagina met de namen staat sinds 16 november 2026 op `/beheer/spelers/kwaliteit/namen`, en de link boven de tabel van de personen blijft (#1305, zie _De kwaliteit van spelers en personen staat onder Spelers_).

## De delen van het formulier van een wedstrijd

- **Datum:** 12 november 2026
- **Besluit:** `/beheer/wedstrijden/<id>/<deel>` heeft de delen `uitslag` (Aftrap, Uitslag en Verlenging), `gegevens`, `doelpunten` en `wijzigingen` (#1162).
  - **De navigatie** "Delen van de wedstrijd" is een `Filter` uit het designsysteem: Alles, Uitslag, Gegevens, Doelpunten, Verslag, en Wijzigingen als er iets wacht.
    Verslag gaat naar de pagina van het verslag, die er al was; de oude link "Naar het verslag" boven het formulier is daarmee weg.
  - **Opslaan van een deel** neemt alleen de velden van dat deel uit het formulier, en elk ander veld zoals de database het nu heeft (`mergePart`).
    Zo maakt een deel nooit ongedaan wat iemand intussen in een ander deel opsloeg.
    Het logboek schrijft dezelfde regel `match.edit` als het hele formulier.
  - **Een fout in een ander deel**, zoals doelpunten die niet meer bij een nieuwe uitslag passen, staat in de foutsamenvatting als "In een ander deel van de wedstrijd: …" en linkt naar "Hele wedstrijd bewerken".
  - **Binnengekomen namen:** het deel Doelpunten zegt in één zin boven de tabel met welke naam een doelpunt van ons zonder speler binnenkwam: Zonder speler binnengekomen: doelpunt 1 als "Hansen".
  - **Terug:** een adres met `terug` binnen `/beheer` bepaalt waar Annuleren en de link bovenaan heen gaan; een ander adres wordt genegeerd.
  - **Een speler toevoegen** vanaf het deel Doelpunten komt na het opslaan of Annuleren terug op dat deel: het adres van het formulier van een speler krijgt `deel=doelpunten`.
  - **Eén pagina:** het hele formulier en de delen zijn één pagina, `[id]/[[...deel]]/page.tsx`, zodat de controles op de rol en de compacte dichtheid één bestand lezen.
- **Waarom:** `Filter` is al de rij links met `aria-current` in het beheer, en breekt af op een telefoon.
  `SegmentedLinks` breekt zes woorden midden in een woord af.
  Eén zin boven de tabel past in de tabel van velden, die geen hint per veld heeft.
- **Alternatieven:** de waarden van de andere delen als verborgen velden meesturen (overschrijft wat iemand intussen opsloeg).
  Een nieuw onderdeel voor tabbladen in het designsysteem.
  De binnengekomen naam bij elk doelpunt in de tabel (vraagt een hint per veld in `InputTable`).
- **Later:** zie _De reden bij een opslag of een besluit in het beheer is optioneel_ (12 november 2026): de reden bij Opslaan mag leeg.

## De filters van de wedstrijdzoeker klappen open en dicht, op één niveau

- **Datum:** 12 november 2026
- **Besluit:** de filters van `/wedstrijden/zoeken` staan op één niveau: acht rijen die elk openklappen, zonder buitenste kaart en zonder "Meer filters" (#1157).
  De volgorde is Tegenstander, Seizoenen, Competitie, Thuis of uit, Uitslag, Doelpuntenmaker, Dag, Exacte uitslag.
  Alleen Tegenstander en Seizoenen zijn bij het laden open, met en zonder zoekopdracht en op elke breedte; een rij met een foutmelding is ook open.
  De dichte rij toont de keuze: één waarde is die waarde, twee of meer is "2 gekozen", de seizoenen alleen als het bereik niet het volledige is.
- **Waarom:** twee lagen maken het formulier moeilijk te overzien en te bedienen op een telefoon.
  Tegenstander en Seizoenen worden het meest gebruikt en hebben elk één of twee keuzelijsten, dus ze nemen weinig plek in; de groepen vakjes zijn hoog en beginnen dicht.
  Eén regel voor elke breedte en voor of na een zoekopdracht houdt het zonder JavaScript werkend.
  Na een zoekopdracht nemen de filters op een telefoon ongeveer 500 pixels in, en het formulier stuurt de bezoeker al naar `#resultaten`, dus een buitenste inklapper is niet nodig.
- **Alternatieven:** de buitenste kaart houden en alleen "Meer filters" weghalen; alle rijen standaard dicht of open; open of dicht laten afhangen van de breedte of van de keuzes (kan niet zonder JavaScript).
- **Later:** vervangt de uitklapper "Filters" met "Filters · n gekozen" en de uitklapper "Meer filters" uit de beslissing over `/wedstrijden/zoeken` (#1150).

## De tabel van de kwaliteit telt per wedstrijd zeven delen

- **Datum:** 12 november 2026
- **Besluit:** `/beheer/kwaliteit` en `/beheer/kwaliteit/<seizoen>` tonen de gaten van de wedstrijden in zeven kolommen (#1163).
  - **Wat telt:** een gespeelde wedstrijd zonder tijd van de aftrap, zonder doelpunten bij een uitslag met doelpunten (`?`) of met doelpunten van ons zonder speler (het aantal), zonder opstelling, zonder verslag (`?`) of met een verslag dat niet af is (`…`), en het aantal lege velden van toeschouwers, scheidsrechter en stadion.
    Uitslag volgt `lacksResult`, zoals de lijst van wedstrijden.
    Wacht telt de wachtende wijzigingen van elke wedstrijd, ook een die nog niet gespeeld is.
  - **Het overzicht:** een seizoen zonder gaten zegt "alles compleet" in de tweede regel onder het seizoen, want een tabel met tekst kent geen cel over de hele breedte.
  - **Een seizoen:** een kaart per competitie met een kop en het aantal wedstrijden met een gat, in plaats van een tussenkop in één tabel.
    Met `?kolom=` staat de kolom in de zin onder de kop ("in de kolom Doelpunten"), met een link "Alle kolommen", en niet vet in de tabel.
    De verschillen in spelerscijfers en spelersgegevens staan als links boven de tabel.
  - **De legenda** staat op elke breedte boven de tabel, met de letters en de tekens.
  - **Opslaan en volgende** gaat naar de volgende wedstrijd van het seizoen met een gat in de kolom, en na de laatste weer naar de eerste; de wedstrijd die je net opsloeg telt niet mee.
    De kolommen Opstelling en Verslag leiden naar het verslag, Wacht naar het deel `wijzigingen`: daar is geen "Opslaan en volgende".
  - **De oude werklijsten** sturen tijdelijk (307) door naar het seizoen met de passende kolom, in `next.config.ts`.
- **Waarom:** de kolommen volgen de delen van het formulier uit #1162, zodat een tik op een teken het goede deel opent.
  De tabel met tekst van het designsysteem doet de rest zonder een nieuw onderdeel.
- **Alternatieven:** een cel over de hele breedte en een tussenkop per competitie (een nieuw onderdeel voor één pagina).
  De werklijsten houden naast de tabel (twee wegen naar hetzelfde).
- **Later:** de tabel staat sinds 16 november 2026 op `/beheer/wedstrijden/kwaliteit` en de tabel van een seizoen op `/beheer/wedstrijden/kwaliteit/<seizoen>`; de oude adressen hebben geen doorverwijzing (#1304, zie _De kwaliteit van wedstrijden staat onder Wedstrijden, en elk onderwerp krijgt zijn eigen kwaliteitslijst_).

## Het formulier van een persoon geeft een nieuwe naam aan elk seizoen

- **Datum:** 12 november 2026
- **Besluit:** `/beheer/personen/<id>` is het formulier van een persoon, in de delen Naam, Leven, Land en Linie, elk met een eigen adres zoals bij een wedstrijd (#1164).
  - **De naam:** een nieuwe naam gaat naar de persoon, met de bron `redactie`, en naar `players.name` van zijn speler in elk seizoen.
    Daar is de naam vanaf dan van de redactie (`editors_fields`), zodat de importer hem laat staan.
    Heeft een seizoen al een andere speler met die naam, dan weigert het formulier hem.
  - **De Wikipedia-pagina** volgt de regels van het formulier van een speler: een persoon zonder pagina krijgt hem, een persoon met een pagina houdt die, en een pagina van een andere persoon geeft een link naar het samenvoegen.
    Krijgt de persoon een pagina, dan krijgen zijn spelers zonder pagina hem ook.
  - **De geboortedatum** is één veld: een jaar (`1985`) of een datum (`14-3-1985`).
    Een maand van Wikidata staat er als `3-1985` en blijft zo zolang de redactie het veld niet aanpast.
  - **Opslaan** vraagt een reden, die met wat er veranderde in `person.edit` komt.
    Van de geboortedatum zegt het logboek alleen dat hij is ingevuld, aangepast of weggehaald: een geboortedatum is een persoonsgegeven en hoort niet in het logboek.
    Een deel slaat alleen zijn eigen velden op en controleert alleen die.
  - **De weg terug** gaat met `terug` naar de pagina waar de redactie vandaan kwam, zoals het formulier van een speler; zonder `terug` naar Spelers, want er is geen lijst van personen.
- **Waarom:** een persoon heeft geen seizoen, dus een naam die alleen bij de persoon verandert, laat in elk seizoen de oude naam staan.
  Eén veld voor de datum werkt zonder JavaScript en met elk hulpmiddel; een datumveld van de browser kent geen los jaar.
- **Alternatieven:** alleen de persoon hernoemen en de seizoenen laten (de lijst van een seizoen toont dan de oude naam); drie velden voor dag, maand en jaar (meer werk voor een veld dat meestal een jaar is); een datumveld van de browser met een apart veld voor een jaar.
- **Later:** zie _De reden bij een opslag of een besluit in het beheer is optioneel_ (12 november 2026): de reden bij Opslaan mag leeg.
- **Later:** zie _De quiz vraagt de kant van spelers, een speler tegelijk_ (13 november 2026): het deel Linie heet nu Linie en kant en heeft ook de keuze Kant.
- **Later:** zie _De naam van een speler hoort bij de persoon, de tekst op een regel is de naam van de bron_ in `hosting-en-data.md` (26 november 2026): een nieuwe naam gaat alleen naar de persoon.
  `players.name` en `editors_fields` veranderen niet, en de weigering bij een andere speler met die naam is weg.

## De tabel van de personen telt vijf gegevens per persoon

- **Datum:** 12 november 2026
- **Besluit:** `/beheer/kwaliteit/personen` en `/beheer/kwaliteit/personen/<letter>` tonen de gaten van de personen in vijf kolommen: Naam, Wikipedia, Geboren, Land en Linie (#1165).
  - **Wie telt:** een persoon met een rij in `players`, dus die in minstens één seizoen in onze selectie stond.
    Naam telt een persoon zonder voornaam, ook een speler met één naam: dat blijft een gat tot er een markering "niet te vinden" is.
  - **De letter** volgt de lijst van alle spelers (`letterOf` en `sortPlayers`): de achternaam zonder voorvoegsel, zonder accent, zodat van den Berg bij B staat.
    Een naam zonder letter staat onder `overig`.
  - **De rij van letters** staat boven de tabel als gewone tekst met links, en niet als navigatie: een letter zonder personen is gewone tekst, en een navigatie van het designsysteem kent alleen links.
    De huidige letter is vet, met `aria-current`.
  - **Opslaan en volgende** gaat naar de volgende persoon van de letter met een gat in de kolom, en na de laatste terug naar de letter met een melding.
    De kolommen Naam en Wikipedia leiden allebei naar het deel `naam`.
  - **De snelle lijst** van de linie en het land staat op `/beheer/kwaliteit/personen/snel`, met een link boven de tabel.
    Een oud adres met `?lijst=` of `?deel=` gaat daarheen.
  - **De schakelaar** Wedstrijden en Personen staat boven de tabel van de wedstrijden en die van de personen.
- **Waarom:** de kolommen volgen de delen van het formulier van een persoon uit #1164, zodat een tik op een `?` het goede deel opent.
  Dezelfde letter als de lijst van alle spelers maakt een persoon makkelijk te vinden.
- **Alternatieven:** een kolom Verschil met de import (er is nog geen telling per persoon); de letter van de hele naam (van den Berg zou bij V staan); een navigatie met alleen de letters die personen hebben (de rij springt dan per letter anders).
- **Later:** de tabel van de personen staat sinds 16 november 2026 op `/beheer/spelers/kwaliteit/personen` en een letter op `/beheer/spelers/kwaliteit/personen/<letter>`; de snelle lijst op `/beheer/spelers/kwaliteit/personen/snel`; de oude adressen hebben geen doorverwijzing, ook `?lijst=` en `?deel=` op de tabel niet (#1305, zie _De kwaliteit van spelers en personen staat onder Spelers_).
- **Later:** sinds 16 november 2026 telt een gat in Wikipedia of Geboren niet mee als de redactie het markeerde als niet beschikbaar; zie _Een gat dat niemand kan vullen is te markeren als niet beschikbaar_.

## Een fout in het beheer logt geen waarden

- **Datum:** 12 november 2026
- **Besluit:** mislukt een actie in het beheer, dan schrijft het serverlog alleen wat er misging, met het id als dat er is, en de soort fout (#1176).
  De soort fout is de code van MariaDB, zoals `ER_DUP_ENTRY`, of anders de naam van de fout.
  De functie `adminFailure` in `apps/site/src/beheer/failure.ts` maakt die regel voor alle acties.
  De melding van de fout gaat nooit mee.
- **Waarom:** Drizzle zet de query met alle waarden in de melding, en MariaDB citeert soms een waarde.
  Zo kwam een geboortedatum in het serverlog, en dat is een persoonsgegeven.
- **Alternatieven:** de eerste regel van de melding met `reasonOf` (de melding van MariaDB kan nog een waarde citeren); de waarden uit de melding wissen (een nieuwe vorm van de melding glipt erdoor).

## De openbare pagina's gebruiken het raster met benoemde gebieden

- **Datum:** 12 november 2026
- **Besluit:** alle openbare pagina's met een zijkolom, een filter of een kiezer gebruiken `Page.Main` met `areas` uit #1179 (#206, #1180).
  - **De gebieden:** `pageAreas` in `apps/site/src/page-areas.ts` maakt ze: de kop, de werkbalk, de cellen van de hoofdinhoud en de cellen ernaast, die vóór of na de hoofdinhoud staan in de bron.
    Wat vóór staat, staat op een telefoon boven de hoofdinhoud: het filter op `/nieuws` en `/nieuws/podcasts`, de stand op `/wedstrijden` en de samenvatting op `/tegenstanders/[club]`.
  - **Kaarten onder elkaar:** de kaarten van de zijkolom staan samen in één `Page.Section` met een naam.
    De kaarten van de hoofdinhoud krijgen elk een eigen gebied (`Page.Cell` met `area`), of staan samen in een `Page.Section` als een component zelf meerdere cellen maakt of het aantal kaarten wisselt.
  - **De werkbalk:** de seizoenskiezer en de schakelaar staan in `Page.Toolbar`, op Wedstrijden, Cijfers, Spelers, Tegenstanders en de pagina van een speler.
    Op de pagina van een speler is dat alleen de schakelaar, en de tabel Per seizoen heeft hem niet meer in de kaart.
  - **De balk "Op deze pagina:" volgt de bron:** op `/wedstrijden` staat de stand dus eerst (`matchShortcutsOf`).
  - **Geen `aside`:** de pagina's hebben geen landmark `complementary` meer; elke sectie heeft een naam die een schermlezer voorleest.
- **Waarom:** zie #206.
  Een cel uit de zijkolom kon op een telefoon niet vóór de hoofdinhoud staan zonder `order`, en de seizoenskiezer in de titel nam de plek van de kop in.
- **Alternatieven:** per pagina eigen rijen voor de hoofdinhoud (een hoge kaart naast de zijkolom rekt dan de rij op); een `Page.Section` voor elke hoofdkolom (te veel landmarks).
- **Later:** zie _De werkbalk staat naast de kop, boven de tweede kolom_ (16 november 2026): de werkbalk staat vanaf 52 rem niet meer onder de kop, over de hele breedte, maar in de tweede kolom, in de rij van de kop.
  Onder 52 rem blijft de volgorde kop, werkbalk, inhoud.
  De terugkeerlink op de pagina van een speler staat in een gebied van zijn eigen.
- **Later:** zie _Wedstrijden heeft geen kaart Laatste wedstrijd meer, en Uitslagen staat bovenaan de tweede kolom_ (17 november 2026): in het lopende seizoen staat de stand op `/wedstrijden` niet meer vóór maar na de uitslagen, en de balk begint met Programma.

## De pagina's van het beheer gebruiken het raster, met de knoppen om op te slaan in de werkbalk

- **Datum:** 12 november 2026
- **Besluit:** alle pagina's van het beheer zijn een `Page.Main` met `areas`, zonder `Page.Sidebar`, `intro`, `sticky` en `wide` (#1181, deel van #206).
  - **De kop** is een `Page.Cell` met het gebied `head`, de inhoud een cel `main`.
    De gebieden staan in `apps/site/src/beheer/areas.ts`, zodat een pagina ze noemt in plaats van ze te schrijven.
    Elke pagina is 64 rem breed, ook die met een tabel.
  - **De werkbalk** (`Page.Toolbar`) heeft het `Filter` van de delen van een wedstrijd en een persoon, `SegmentedLinks` op Kwaliteit, en het zoekveld en de schakelaar op Berichten, Stadions en Clubnamen.
  - **Opslaan en annuleren** staan in de werkbalk en nog een keer aan het einde van het formulier, op de formulieren van een account, artikel, speler, persoon, wedstrijd, verslag, stadion, clubnamen, nieuwe wedstrijd en het verslag plakken.
    De knoppen in de werkbalk horen bij het formulier met het attribuut `form`, dus ze werken zonder JavaScript.
    Het onderdeel `SaveButtons` en de `id`'s van de formulieren (`form-ids.ts`) delen ze.
    Twee knoppen met dezelfde naam doen hetzelfde, dus dat is geen probleem voor een schermlezer.
    De knop in de werkbalk is niet uitgeschakeld terwijl het formulier opslaat, want de pagina is een servercomponent die dat niet weet.
  - **Het verslag van een wedstrijd** heeft het voorbeeld naast het formulier (`ReportWorkspace`, nu in 64 rem), en "Tijdens de wedstrijd", "Tekst plakken", "Wedstrijd afgelopen" en "Verslag weghalen" in een rij over de hele breedte eronder, als een sectie met een naam (`rowStyle`).
  - **Stadions en clubnamen van een club** hebben een tweede kolom met een sectie voor wat Wikipedia zegt.
  - **`/beheer`** zet de kaart Te doen in de tweede kolom en op een telefoon vóór de tegels.
  - **Geen knop in de werkbalk** voor "Bijhouden" (de losse formulieren voor een doelpunt, kaart en wissel slaan elk meteen op), "Wedstrijd afgelopen" (een bevestiging, geen opslag) en "Samenvoegen" (een gevaarlijke actie).
- **Waarom:** een plakkende zijbalk met knoppen bestaat dan niet meer, en aan het einde van een lang formulier wil je opslaan zonder terug te scrollen.
  De Enter-toets in een veld slaat nog op, want de knop in de werkbalk heeft dezelfde waarde als de verborgen eerste knop van het formulier.
- **Nadeel:** de tabellen hebben 64 rem in plaats van 84 rem; de pagina's met `wide` mogen nog opzij scrollen tot #1182 het meet.
  Op de pagina's van een wedstrijd en een persoon die van Kwaliteit komen, is de eerste knop in het document nu "Opslaan en volgende", dus de Enter-toets in een veld doet dat.
- **Later:** de pagina's met `wide` zijn gemeten in #1182: geen enkele scrolt opzij, bij 320 pixels en bij 400% zoom ook niet (zie _De oude opbouw van een pagina is weg_ in `designsysteem.md`).
- **Alternatieven:** een plakkende rij onderaan het scherm; de knoppen alleen in de werkbalk (dan is het einde van een lang formulier leeg); "Live" en "Plakken" als links in de werkbalk.

## De melding bij een andere Wikipedia-pagina van een persoon zegt wat je dan doet

- **Datum:** 12 november 2026
- **Besluit:** een persoon die al een Wikipedia-pagina heeft, krijgt geen andere pagina en kan haar niet kwijtraken, en de twee meldingen zeggen nu waarom en wat je doet: "De import herkent een persoon aan die pagina, daarom blijft ze zoals ze is. Zet de pagina terug zoals ze was om de rest te bewaren." (#1188).
  De tekst staat op het formulier van een persoon en op dat van een speler.
  Het veld blijft bewerkbaar.
- **Waarom:** de oude melding zei wat niet mag en niet wat je dan doet, en een redacteur die alleen de naam wilde wijzigen, zat vast.
- **Alternatieven:** een kortere melding zonder uitleg; het veld alleen-lezen maken zodat de fout niet kan ontstaan (meer werk in het formulier en de werktabel van Kwaliteit).

## De reden bij een opslag of een besluit in het beheer is optioneel

- **Datum:** 12 november 2026
- **Besluit:** de reden is optioneel in elk formulier van Beheer dat er een vroeg, behalve het verbergen van een bericht (#1186).
  - **Veld:** een tekstveld met vrije tekst, hoogstens 300 tekens; de hint zegt:
    "Mag leeg. Komt in het logboek, hoogstens 300 tekens."
    Het geldt voor een wedstrijd invullen of aanpassen, een persoon per deel, overnemen of houden in Kwaliteit en op de wedstrijdpagina, een vastgehouden wijziging beslissen, een wedstrijd verwijderen, en een invoer of een verslag weghalen.
  - **Leeg:** `parseReason` geeft voor leeg geen fout meer, maar `undefined`, en de opslag bewaart dan geen reden: `audit_log.reason` is leeg, en bij `person.edit` ontbreekt het deel ". Reden: …" in `detail`.
    Alleen een tekst van meer dan 300 tekens geeft nog een fout.
  - **Opslag:** `match_edits.reason` is nullable (migratie 0074).
    Het logboek was dat al.
  - **Weergave:** de wedstrijdpagina in Beheer toont "Reden: …" bij de laatste invoer alleen als er een reden is.
  - **Werktabel:** de links in Kwaliteit vullen geen bron in.
  - **Verbergen blijft:** een bericht verbergen vraagt nog een reden uit de lijst, ook bij "Anders" (`parseHideReason`).
  - **Opruimen:** dezelfde migratie maakt elke reden leeg waarin "Wikipedia" of "Transfermarkt" voorkomt, in elke hoofdletter, in `match_edits.reason` en in `audit_log.reason`.
    Bij `person.edit` haalt ze het deel ". Reden: …" uit `detail` als die reden een van die woorden bevat.
    Een regel van de import in het logboek (zonder account), zoals "Niemand besliste in zeven dagen, dus de import nam Wikipedia over", blijft staan: die reden schreef geen redacteur.
    De migratie kan niet terug: de gewiste redenen staan alleen nog in een back-up.
- **Waarom:** de redactie vult veel gegevens in vanuit dezelfde bron; een verplicht woord kost tijd en geeft het logboek niets nieuws, want wie, wat en wanneer staan er al.
  Een reden die er wel toe doet, kan de redacteur nog steeds schrijven.
- **Alternatieven:** een lijst met bronnen met de laatste keuze in de sessie (sneller dan typen, maar de redacteur wil geen keuze); de bron uit de link van de werktabel invullen (de tabel weet niet waar de waarde vandaan komt); alleen optioneel bij invullen en verplicht bij aanpassen of weghalen (twee regels om te onthouden).
- **Later:** vervangt de regel "elke wijziging vraagt een reden" uit de beslissingen over het formulier van een wedstrijd en van een persoon, en de regel dat een weghaalactie een reden vraagt; de rest blijft.

## Een afwijkende formatie is een lijst om te lezen, op een eigen pagina van Kwaliteit

- **Datum:** 13 november 2026
- **Besluit:** de pagina `/beheer/kwaliteit/formaties` (#1191) toont per seizoen de wedstrijden waarvan de formatie van ons niet 4-3-3 en niet 4-2-3-1 is, het nieuwste seizoen bovenaan, met de formatie, de bron van het verslag en een link naar het verslag.
  De link naar de pagina staat boven de tabel van de wedstrijden.
  De twee gewone formaties staan in `usualFormations` (`src/beheer/formations.ts`), zodat een nieuwe gewone formatie één regel is.
  Alleen de formatie van ons telt, en een verslag zonder formatie staat er niet in: dat is een gat dat de tabel al toont.
- **Waarom:** een andere formatie is geen gat maar iets om na te kijken, vaak een fout: een formatie die uit de lijnen van de oude fansite is afgeleid, of een tikfout.
  Dat past bij de lijsten om te lezen, zoals die van de namen, en houdt de tabel met gaten kort.
- **Alternatieven:** een kolom in de tabel (een formatie is geen gat, en de kolom is bijna overal leeg); een instelling in het beheer voor de gewone formaties (niemand vraagt erom).
- **Later:** de pagina staat sinds 16 november 2026 op `/beheer/wedstrijden/kwaliteit/formaties`, onder Wedstrijden (#1304, zie _De kwaliteit van wedstrijden staat onder Wedstrijden, en elk onderwerp krijgt zijn eigen kwaliteitslijst_).

## De vaste plaatsen van spelers in een 4-3-3 staan op een eigen pagina van Kwaliteit

- **Besluit:** de pagina `/beheer/kwaliteit/plaatsen` (#1193) toont per speler met minstens 10 wedstrijden in de basis in een 4-3-3 de plaats in zijn rij waar hij het vaakst stond, zoals "middenvelder, 3 van 3", het aantal wedstrijden en het percentage.
  Een speler die er elke keer staat, krijgt dat in woorden, "100%, elke keer".
  De plaats komt uit de volgorde van de opstelling: de keeper, dan vier, drie en drie spelers, elke rij van links naar rechts.
  Alleen de basisspelers van ons met een 4-3-3 tellen, uit alle bronnen, en alleen een opstelling met elf basisspelers.
  Een speler telt per naam, en zijn naam is een link naar zijn formulier als zijn verslag een speler uit de selectie heeft.
  Bij twee plaatsen die even vaak voorkomen, wint de plaats die in de opstelling eerst komt.
  Er verandert niets in de gegevens.
- **Waarom:** de aanname dat het een 4-3-3 was maakt de plaatsen vergelijkbaar, en 4-3-3 is de formatie van bijna alle jaren.
  Onder de tien wedstrijden is een percentage toeval.
  Eerst zien wat er is, dan beslissen wat we eraan doen.
- **Alternatieven:** alle formaties meetellen (een plaats in een rij van vier en in een rij van drie is niet te vergelijken); de lijst vanaf één wedstrijd (te veel toeval).
- **Later:** de pagina staat sinds 16 november 2026 op `/beheer/spelers/kwaliteit/plaatsen` (#1305, zie _De kwaliteit van spelers en personen staat onder Spelers_).

## De spelers van een opstelling gaan omhoog of omlaag, met de volgorde van de rijen als volgorde

- **Datum:** 13 november 2026
- **Besluit:** in het formulier van een verslag heeft elke speler een knop omhoog en omlaag (#1171).
  Een verplaatsing wisselt twee spelers van plaats, en alles wat naar een van de twee wees, gaat met hem mee: een wissel, een kaart, een doelpunt, een assist en een schot van de serie.
  Een rij die niemand aanraakte, houdt de rol van zijn plaats, dus de basis blijft elf spelers.
  Na de verplaatsing staat de focus op dezelfde knop, of op de andere als de speler niet verder kan, en een melding zegt "Speler 3 staat nu op plaats 2.".
  De volgorde blijft de volgorde van de rijen, zonder kolom `position`: bij elke opslag worden de spelers van het verslag opnieuw geschreven, dus `match_appearances.id` volgt altijd de volgorde van het formulier, en het veld leest hem zo.
- **Waarom:** de volgorde bepaalt waar een speler op het veld staat, en de redactie moest een speler weghalen en opnieuw invullen om hem te verplaatsen.
  Een kolom is een migratie en een tweede waarheid naast `id`.
- **Alternatieven:** een kolom `position` (nodig als de rijen ooit niet meer opnieuw worden geschreven); slepen; een veld "plaats".

## De quiz vraagt de kant van spelers, een speler tegelijk

- **Datum:** 13 november 2026
- **Besluit:** de pagina `/beheer/kwaliteit/plaatsen/vragen` (#1194) vraagt de kant van de spelers van de lijst met vaste plaatsen (#1193) die nog geen kant hebben, een speler tegelijk.
  De spelers die er elke keer op dezelfde plaats stonden, komen eerst.
  Bij een speler staan zijn linie, zijn jaren in de selectie en de plaats die de oude opstellingen hem geven.
  Er zijn drie knoppen, Links, Midden en Rechts, en een knop Overslaan.
  Elke knop is een verzendknop, dus het werkt zonder JavaScript, en zegt voor een schermlezer de naam van de speler: "Speler 4: links".
  Het antwoord is de kant van de persoon, met dezelfde regel in het logboek als het formulier van de persoon ("kant: geen → links").
  Een speler die je overslaat, blijft in het adres (`?over=`) en komt in deze ronde niet terug; open de pagina opnieuw voor de overgeslagen spelers.
  Na een antwoord of een skip staat de focus op de kop van de volgende speler, of op de tekst dat niemand meer over is, met een klein client-component dat de focus zet als de speler wisselt (`QuestionHeading`).
  Zonder JavaScript verspringt de focus niet, en een melding die een status is, zegt wat is opgeslagen.
- **Waarom:** de redactie kent veel spelers uit het hoofd, en snel antwoorden is het doel.
  Het formulier van een persoon vraagt dezelfde kant, maar per persoon een pagina.
- **Alternatieven:** de kant bij elk formulier invullen (veel klikken); de overgeslagen spelers in de database bewaren (een tabel of kolom voor iets dat een sessie duurt).
- **Later:** de quiz staat sinds 16 november 2026 op `/beheer/spelers/kwaliteit/plaatsen/vragen` (#1305, zie _De kwaliteit van spelers en personen staat onder Spelers_).

## Cijfers is twee pagina's, onder Wedstrijden en onder Spelers

- **Datum:** 14 november 2026
- **Besluit:** de cijfers van wedstrijden staan op `/wedstrijden/cijfers` en die van spelers op `/spelers/cijfers` (#1207, #1208, #1218).
  `/cijfers` bestaat niet meer, zonder omleiding.
  `/spelers` toont alleen de selectie.
  `cijfers` is geen seizoen: `/wedstrijden/cijfers` wordt niet gelezen als de pagina van een seizoen.
- **Waarom:** een cijfer hoort bij de zaak die het beschrijft.
  Zo hebben beide onderdelen een overzicht, een detailpagina, cijfers en een zoekpagina.
- **Alternatieven:** één pagina Cijfers houden met meer kaarten; een eigen onderdeel in het hoofdmenu.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812), alleen voor het deel van Wedstrijden: haar cijfers staan op zes themapagina's.
  `/spelers/cijfers` blijft zoals het is.

## Een pagina Cijfers telt één seizoen of alle seizoenen, en de seizoenskiezer kiest

- **Datum:** 14 november 2026
- **Besluit:** de seizoenskiezer heeft op de twee pagina's Cijfers als eerste keuze "Alle seizoenen", met het adres `/alle` (#1211, #1219).
  Elke kaart volgt de werkbalk.
  Een kaart die bij een bereik niets zegt, staat er dan niet.
- **Waarom:** twee kaarten telden alle seizoenen op de pagina van één seizoen, en dat zag je niet.
  Eén bereik per pagina is in één keer te begrijpen.
- **Alternatieven:** eigen pagina's Records of Historie in het submenu; een bereik van seizoenen (van, tot) in de werkbalk.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): bij Wedstrijden biedt een themapagina alleen een keuze als elke kaart haar volgt.
  Spelers · Cijfers blijft zoals hier staat.

## De keuze van competitie heeft vier waarden, en Alles telt elke wedstrijd

- **Datum:** 14 november 2026
- **Besluit:** Alles, Eredivisie, Beker en Europa (#1209).
  Alles telt elke gespeelde wedstrijd, ook Europa, de play-offs en de Eerste divisie.
  - **Het adres:** Alles heeft geen parameter; de andere zijn `?competitie=eredivisie`, `?competitie=beker` en `?competitie=europa`.
    Een andere waarde is "niet gevonden", ook de waarde van een ander aantal hoofdletters.
  - **Europa** telt elke Europese beker en de play-offs erom, dezelfde lijst als het filter Competitie in Zoeken (`competitionGroups`).
    De Johan Cruijff Schaal telt alleen bij Alles.
  - **Wat de schakelaar toont:** een waarde zonder gespeelde wedstrijd in het bereik van de pagina staat er niet in, en blijft er één waarde over, dan is er geen schakelaar (`optionsOf`).
    Een pagina die een waarde zonder wedstrijden in het adres heeft, houdt die waarde in de schakelaar, zodat de weg terug naar Alles er is.
    Een pagina van een seizoen telt met Alles als het seizoen geen wedstrijd van de gekozen competitie heeft (`choiceFor`).
  - **De Eerste divisie** speelden we in 1991/92 en 1992/93: de waarde Eredivisie telt dan de Eerste divisie en heet "Eerste divisie".
    Een pagina met wedstrijden van beide, zoals Tegenstanders, noemt de waarde "Competitie" (`leagueLabel`).
  - **De maat:** de schakelaar is nu de normale maat van 44 pixels in plaats van de kleine van 36, zodat elke waarde een doel van 44 pixels is.
    Op een telefoon van 390 pixels staan de vier waarden op één regel.
  - **Spelers per seizoen:** de kolom W bij de doelpuntenmakers rust op de cijfers van Wikipedia, die alleen de Eredivisie en de KNVB Beker kennen.
    Bij Europa is de kolom er niet.
  - **Eén component:** `CompetitionLinks` (de links) en `CompetitionSwitch` (de links voor de wedstrijden van een seizoen) dienen alle pagina's met de schakelaar: Cijfers, Spelers, Tegenstanders, de pagina van een club en de pagina van een speler.
- **Waarom:** de 107 Europese wedstrijden en de play-offs stonden in geen enkel cijfer.
  Een waarde die niets telt, is een doodlopende keuze.
- **Alternatieven:** de twee waarden van nu houden; de waarden Beker en Europa alleen bij een seizoen met zulke wedstrijden tonen, zonder de uitzondering voor een adres met een lege waarde.
- **Later:** vervangt de twee waarden in _Een kaart die een telling van meer wedstrijden is, staat op Cijfers, en de schakelaar staat bovenaan de hoofdkolom_ (6 november 2026) en _De kaart Per seizoen van een speler laat kiezen tussen alle wedstrijden en de Eredivisie_ (11 november 2026); `playedBesidesEredivisie` is `playerCompetitionOptions` geworden en `playerSeasonsOf(facts, 'Eredivisie')` neemt een lijst competities.
- **Later:** de keuze heeft sinds #1282 vijf waarden: Alles, Eredivisie, Play-offs, Beker en Europa, Europa telt de play-offs niet meer, en Beker telt ook de Johan Cruijff Schaal; zie _De play-offs voor Europees voetbal zijn een keuze van een eigen, tussen Eredivisie en Beker_.

## Geen lijst aller tijden van wedstrijden, minuten, assists en kaarten per speler

- **Datum:** 14 november 2026
- **Besluit:** die lijsten komen er pas als we de opstellingen van alle seizoenen hebben (#1226).
  Per seizoen blijven ze staan waar we opstellingen hebben.
- **Waarom:** we hebben opstellingen van 1992/93 tot en met 2005/06 en vanaf 2026/27.
  Een lijst "meeste wedstrijden ooit" zou twintig jaar spelers overslaan.
- **Alternatieven:** de lijst wel tonen, met een regel die zegt wat hij telt.

## Cijfers heeft geen eigen filters naast de werkbalk, en linkt naar Zoeken

- **Datum:** 14 november 2026
- **Besluit:** thuis of uit, tegenstander, een reeks seizoenen, dag en uitslag zijn geen filters op Cijfers.
  Een cijfer linkt naar Zoeken in wedstrijden, met de filters ingevuld (#1225).
- **Waarom:** Zoeken heeft die filters al en toont de balans van het resultaat.
  Twee keer hetzelfde bouwen is niet nodig.
- **Alternatieven:** een reeks seizoenen in de werkbalk van Cijfers.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): dit geldt nu voor de themapagina's van Wedstrijden.

## De kaarten staan in groepen, en de kolommen sluiten aan zonder gaten

- **Datum:** 14 november 2026
- **Besluit:** een pagina Cijfers heeft vier groepen met elk een kop (#1210).
  De balk "Op deze pagina:" linkt naar de groepen.
  Op Wedstrijden · Cijfers staan de kaarten in twee even brede kolommen, met CSS Grid Lanes waar de browser dat kan.
  Spelers · Cijfers heeft de lijst in de witte hoofdkolom en de cijfers in de zijkolom.
- **Waarom:** twaalf losse kaarten zijn niet te overzien, en een rij met een korte en een lange kaart laat een gat.
- **Alternatieven:** alle kaarten onder elkaar; een pagina per groep in het submenu.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): Wedstrijden heeft geen pagina met groepen en geen balk "Op deze pagina:" met groepen meer.
  Spelers · Cijfers blijft zoals hier staat.

## Er komt voor de lancering geen label "Nieuw"

- **Datum:** 14 november 2026
- **Besluit:** nieuwe pagina's en kaarten krijgen geen label.
  Na de lancering kan het (#1228).
- **Waarom:** zolang de site niet live is, is alles nieuw.
- **Alternatieven:** het label nu al tonen.

## Wedstrijden · Cijfers begint met vier kerngetallen, en de kaarten staan in vier groepen

- **Datum:** 14 november 2026
- **Besluit:** de pagina toont onder de werkbalk een rij kerngetallen, en daaronder de kaarten in de groepen Competitie, Uitslagen, Doelpunten en Rondom de wedstrijd (#1210).
  De rij toont onze plek in de Eredivisie, de gespeelde wedstrijden, gewonnen–gelijk–verloren en de doelpunten voor en tegen.
  De plek volgt de stand, de andere drie volgen de keuze van de competitie.
  De kaarten Onze plek in de competitie en Opmerkelijk zijn van de pagina verdwenen.
  Onze plek door de jaren en Resultaten per hoofdtrainer komen terug bij alle seizoenen (#1211); tot dan staan ze nergens, en hun ankers zijn uit `src/anchors.ts` gehaald.
  De kop van een kaart in een groep is een kop van niveau 3: de kaarten krijgen `level={3}` mee en staan zonder op niveau 2.
  De balk "Op deze pagina:" heeft een link per groep.
- **Waarom:** de plek is één getal en hoort bij de kerngetallen, niet in een kaart met een tabel.
  Een kaart met één feit per dag is geen cijfer dat je opzoekt.
  Een kop van niveau 3 voor de kaarten laat de structuur van de pagina kloppen met wat de bezoeker ziet.
- **Alternatieven:** de kaarten op niveau 2 laten; de bar per kaart houden.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): de pagina, haar groepen en haar kerngetallen zijn vervallen.
  Elke themapagina heeft eigen kerngetallen.

## De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie

- **Datum:** 14 november 2026
- **Besluit:** de cijfers van de spelers hebben een eigen pagina, `/spelers/cijfers` voor het lopende seizoen en `/spelers/cijfers/<seizoen>` voor een eerder seizoen, met de seizoenskiezer op `/spelers/cijfers/kies` (#1218, onderdeel van #1207).
  `cijfers` is een gereserveerd adres onder `/spelers`: `reservedPlayerSlugs` heeft het, zodat geen persoon het als naam krijgt en `/spelers/cijfers` geen seizoen is.
  - **De opbouw:** de kop "Cijfers van de spelers", de werkbalk met de seizoenskiezer en de keuze van competitie, en dan een witte hoofdkolom en een zijkolom met zachte kaarten.
    De hoofdkolom heeft Doelpuntenmakers (alle spelers die scoorden, met de kolom W waar we de wedstrijden kennen) en, in een seizoen met opstellingen, de tabel Alle spelers.
    De zijkolom heeft Assists en Minuten (in een seizoen met opstellingen), Bijzondere doelpunten, en de bronvermelding als laatste.
    Op een telefoon volgt de zijkolom de hoofdkolom.
  - **De naam is een link:** op deze pagina linkt de naam van een speler naar zijn pagina als hij er een heeft.
    Dat vervangt de regel van _Op Spelers linkt alleen de selectie, en een doelpuntenmaker is één rij_ voor deze pagina.
  - **De ankers verhuizen mee, zonder omleiding:** `#doelpuntenmakers` (met `#topscorers`), `#bijzondere-doelpunten`, `#alle-spelers`, `#assists` en `#minuten` staan nu op `/spelers/cijfers`.
    Een link ernaar op `/spelers` breekt.
    Het anker `#sinds-1990-91` staat op geen van beide pagina's, tot #1219 de kaart terugzet.
  - **`/spelers` toont alleen de selectie:** de kaart Selectie en de bronvermelding, met alleen de seizoenskiezer in de werkbalk.
    `/spelers` leest `?competitie=` niet meer, en `/spelers/kies` neemt de keuze niet mee.
    De zijkolom heeft een sterke kaart "Cijfers van dit seizoen" met één zin en de link "Naar de cijfers van de spelers", naar hetzelfde seizoen.
    `/spelers` heeft één kaart en dus geen balk "Op deze pagina:", zoals het ontwerp laat zien; die van `/spelers/cijfers` linkt naar de kaarten die er staan.
  - **Het submenu:** Cijfers, Overzicht, Zoeken.
    Cijfers houdt het seizoen van de pagina vast en is op `/spelers/cijfers` en de seizoenen eronder de huidige pagina; het hoofditem Spelers houdt daar ook het seizoen van de pagina vast.
  - **Bezoeken:** `/spelers/cijfers/<seizoen>` telt als een bezoek aan `/spelers/cijfers`.
- **Waarom:** de cijfers van de spelers stonden in de zijkolom van de selectie en de pagina las als twee pagina's in één.
  Een eigen pagina geeft de cijfers de ruimte en de selectie rust, en past bij Wedstrijden, dat zijn cijfers ook op een eigen pagina krijgt (#1208).
- **Alternatieven:** de cijfers in de zijkolom houden en er kaarten bij zetten; een tab op `/spelers`; de kaart Sinds 1990/91 al op de nieuwe pagina houden (die komt terug bij alle seizoenen, #1219).
- **Later:** zie _De kaart toont alleen wat we kennen, en zegt hoeveel dat is_ (14 november 2026): de zijkolom van `/spelers` heeft ook de zachte kaart "De selectie in het kort".
- **Later:** zie _Spelers · Cijfers telt ook alle seizoenen, met de topscorers sinds 1990/91_ (14 november 2026): de kaart Sinds 1990/91 is terug op `/spelers/cijfers/alle`, met het anker `#topscorers-sinds-1990-91` in plaats van `#sinds-1990-91`.
- **Later:** zie _De pagina Spelers toont de top van het seizoen in vier kleine kaarten_ (16 november 2026): de sterke kaart "Cijfers van dit seizoen" is weg, en vier kleine kaarten staan ervoor in de plaats.

## Spelers · Cijfers telt ook alle seizoenen, met de topscorers sinds 1990/91

- **Datum:** 14 november 2026
- **Besluit:** `/spelers/cijfers/alle` toont de cijfers van de spelers over alle seizoenen sinds 1990/91 (#1219, onderdeel van #1207).
  De seizoenskiezer heeft "Alle seizoenen" als eerste keuze, op `/spelers/cijfers` en op elk seizoen eronder; de keuze van competitie werkt ook bij alle seizoenen.
  - **De kaarten:** de witte hoofdkolom heeft "Topscorers sinds 1990/91": de eerste tien plaatsen met de plek, de speler (een link), de jaren bij de club en de doelpunten, en een `Disclosure` "Toon de top 25" met de plaatsen 11 tot en met 25.
    Spelers met evenveel doelpunten delen een plek, en een gedeelde plek staat in één deel: de tiende plek splitst nooit over de twee tabellen.
    De balken van het tweede deel zijn een aandeel van de topscorer van de hele lijst (`scaleTo` van `TopScorersTable`), zodat ze even lang zijn als bij de eerste tien.
    Onder de kaart staat "Van <aantal> wedstrijden kennen we de doelpuntenmakers niet", voor de gespeelde wedstrijden met een doelpunt van ons en geen doelpuntenmakers.
    De zijkolom heeft "Hattricks" (de spelers met de meeste, de eerste vijf plaatsen, en een `Disclosure` met elke hattrick: de speler, de dag en de wedstrijd) en "Strafschoppen benut" (de eerste vijf plaatsen, met het totaal eronder).
    Daaronder staat de zin die zegt waarom er geen lijst aller tijden van wedstrijden, minuten en assists is, en de bronvermelding als laatste.
  - **De jaren bij de club** komen uit de rijen van de selectie (`players.person_id`): van het begin van het eerste seizoen tot het einde van het laatste, dus `2012/13` en `2013/14` zijn `2012–2014`.
    Een speler zonder persoon heeft geen seizoenen en toont een streepje.
    Het zijn de seizoenen in de selectie, niet de seizoenen waarin hij scoorde.
  - **Hattricks:** drie doelpunten of meer van één speler in één wedstrijd; een strafschop telt mee, een eigen doelpunt voor niemand.
    De wedstrijd is een link als ze een pagina heeft, en dat zijn alleen de seizoenen met een verslag (`getReportAddresses`), dus de pagina vraagt alleen die seizoenen op.
    De lijst begint bij de nieuwste.
    Een wedstrijd waarvan we de doelpunten niet kennen, telt niet mee (zoals bij Bijzondere doelpunten).
  - **De zin onder de zijkolom** komt uit de gegevens: de seizoenen met een verslag dat klaar is (`listReportSeasons`), als aaneengesloten stukken, en een stuk dat het lopende seizoen haalt is "vanaf".
    Nu staat er "van 1992/93 tot en met 2005/06 en vanaf 2026/27", en bij elk nieuw verslag past de zin zich aan.
  - **Een kaart zonder inhoud staat er niet:** zonder hattricks of strafschoppen in de gekozen competitie ontbreken die kaarten, en de balk "Op deze pagina:" linkt er dan niet naar.
    Zonder doelpuntenmakers staat er een zin in plaats van de kaart.
  - **Tabelkolommen:** `H hattricks` en `S strafschoppen` staan nu in `tableColumns`.
    `P` was al punten, dus de strafschoppen hebben de `S`.
  - **Anker en adres:** het anker is `#topscorers-sinds-1990-91`, want een anker volgt de titel; `#sinds-1990-91` komt niet terug.
    `alle` is geen seizoen: `seasonFromSlug` leest het niet, en `/spelers/cijfers/alle` heeft een eigen balk.
  - **Eén hulp voor beide pagina's Cijfers:** `seasonChoicesWithAll`, `allSeasonsAddress` en `allSeasons` bij `pickedAddress` en `pickedSeasonResponse` staan in `seasons.ts` en `season-page.ts`, zodat Wedstrijden · Cijfers (#1211) dezelfde keuze en hetzelfde adres kan gebruiken.
    Met minder dan twee seizoenen heeft de kiezer geen "Alle seizoenen": dan is alles één seizoen, en de kiezer blijft weg zoals eerst.
  - **Snelheid:** de telling over alle wedstrijden duurt ongeveer 1,6 ms voor 1385 wedstrijden; de query (`getAllTimeMatches`) wordt een uur bewaard, net als de seizoenen per persoon.
- **Waarom:** de pagina van een seizoen liet de ranglijst aller tijden niet zien, terwijl we sinds 1990/91 alle doelpunten kennen.
  Twee bereiken per pagina zijn in één keer te begrijpen (zie #1207).
  We kennen de opstellingen maar van een deel van de seizoenen, dus lijsten aller tijden van wedstrijden, minuten en assists zouden spelers overslaan (zie _Geen lijst aller tijden van wedstrijden, minuten, assists en kaarten per speler_).
- **Nadeel:** de jaren bij de club zijn de seizoenen in de selectie en kunnen langer zijn dan de jaren waarin een speler scoorde; een speler zonder persoon in de gegevens heeft er geen.
- **Alternatieven:** de jaren van de eerste tot de laatste doelpunten (zegt niets over zijn tijd bij de club); een tabel met de top 25 in de `Disclosure`, ook de eerste tien (dubbel); een eigen pagina Records.
- **Later:** zie _De rest van een lijst komt met een knop in dezelfde tabel of lijst erbij_ (26 november 2026): de plaatsen 11 tot en met 25 staan niet meer in een tweede tabel onder een `Disclosure`, maar in dezelfde tabel achter de knop "Toon de top 25".
  De hattricks houden hun `Disclosure`.

## Spelers · Cijfers heeft de kaart Invallers die scoorden

- **Datum:** 14 november 2026
- **Besluit:** de zijkolom van `/spelers/cijfers` en `/spelers/cijfers/<seizoen>` heeft de zachte kaart "Invallers die scoorden", na Minuten en voor Bijzondere doelpunten (#1224, onderdeel van #1207).
  - **De telling:** een invaller is een speler van ons die niet in de basis stond; zijn doelpunt telt (zonder eigen doelpunten) als `substituteGoals` van `readPlayerReportStats`, naast `goals`.
    De kaart zet de spelers van de meeste naar de minste neer, de eerste vijf plaatsen, met gedeelde plekken, zoals Assists en Minuten (`rankedPlaces`, `RankingCard`).
    De kolom is `D doelpunten`.
  - **Waar:** de kaart staat alleen in een seizoen met verslagen die klaar zijn, zoals Assists en Minuten, en volgt de keuze van competitie.
    Op `/spelers/cijfers/alle` staat hij niet: de opstellingen kennen we maar van een deel van de seizoenen, dus een telling over alle seizoenen zou spelers overslaan.
  - **Geen invaller scoorde:** de kaart blijft staan met de zin "Nog geen invaller scoorde." en zonder knop voor een afbeelding.
    Zo zien bezoekers dat we het weten en dat het antwoord nul is.
  - **De balk "Op deze pagina:"** heeft er een link bij: "Invallers", naar `#invallers-die-scoorden`.
- **Waarom:** de gouden wissel: wie scoorde er nadat hij erin kwam?
  Dat weten we alleen uit de opstellingen en wissels.
- **Alternatieven:** de kaart weglaten als geen invaller scoorde (de kaart zou dan per competitie komen en gaan, terwijl Assists en Minuten blijven staan); een kolom in Alle spelers (die tabel is al breed, en `I` is het aantal keer dat een speler erin kwam).

## Wedstrijden · Cijfers telt ook alle seizoenen, op `/wedstrijden/cijfers/alle`

- **Datum:** 14 november 2026
- **Besluit:** de seizoenskiezer van Wedstrijden · Cijfers heeft als eerste keuze "Alle seizoenen", boven het nieuwste seizoen.
  De keuze gaat naar `/wedstrijden/cijfers/alle`, met een eigen titel ("Cijfers sinds 1990/91") en beschrijving, en staat in de sitemap (#1211, onderdeel van #1207).
  `alle` is geen seizoen: `seasonFromSlug` leest het niet als een seizoen, en `kies?seizoen=alle` stuurt naar `/alle`, met de keuze van competitie erbij.
  - **De kaarten volgen de werkbalk:** de kerngetallen tellen alle wedstrijden ("1.385 wedstrijden … sinds 1990/91"), en dat doen Thuis en uit, Hoe vaak welke uitslag, De nul gehouden en Doelpunten per kwartier ook.
    Toeschouwers heeft geen grafiek meer, want een staaf voor elke thuiswedstrijd zegt niets: de kaart noemt de drukste wedstrijd ooit, de drukste thuis en het gemiddelde thuis.
    Een kaart die minder wedstrijden telt dan er gespeeld zijn, zegt hoeveel ("1.333 van de 1.385 gespeelde wedstrijden").
    De afbeelding van een kaart zegt "Sinds 1990/91" in plaats van een seizoen (`since` op `shareable`, naast `season`).
  - **Uitersten heet Records:** de grootste zege, de grootste nederlaag en de wedstrijd met de meeste doelpunten, met het jaar erbij, de langste reeks zonder nederlaag en zonder zege met de seizoenen waarover hij liep, en hoe vaak strafschoppen beslisten, met hoe vaak we wonnen.
    Het vroegste en het laatste doelpunt vervallen: een doelpuntenrecord hoort bij de spelers.
  - **Vier groepen:** Seizoenen, Uitslagen, Doelpunten en Rondom de wedstrijd.
    Onze plek door de jaren en Resultaten per hoofdtrainer staan alleen hier, in Seizoenen, en hun ankers staan weer in `src/anchors.ts`, nu bij `/wedstrijden/cijfers/alle`.
    Verloop van het seizoen, Hoe de wedstrijden verlopen en Reeksen rusten op één seizoen en staan niet bij alle seizoenen; de reeksen zijn er in Records.
  - **De competitiekeuze werkt hier:** alle kaarten volgen haar, behalve Onze plek door de jaren, die de Eredivisie blijft.
  - **Het menu:** het hoofdmenu en het submenu nemen "Alle seizoenen" alleen mee naar een pagina die een `/alle` heeft (`allSeasonsPages` in `SiteNavigation.tsx`): de twee pagina's Cijfers.
    Wedstrijden en Spelers zelf hebben er geen en gaan naar het lopende seizoen.
  - **Snelheid:** één vraag aan de database voor alle wedstrijden met hun doelpunten, `listAllMatches`: drie queries, zoals voor één seizoen.
    Gemeten op een database met 1.400 wedstrijden en 2.100 doelpunten: ongeveer 30 milliseconden, en het tellen is in het geheugen.
    Het antwoord wordt vijf minuten bewaard (`getAllMatches`), zoals de gegevens van het lopende seizoen, dat erin zit.
    Een eigen cache of een tabel met voorberekende totalen is dus niet nodig.
- **Waarom:** twee kaarten telden alle seizoenen op een pagina over één seizoen en negeerden de kiezer.
  Nu telt elke kaart wat de werkbalk zegt, en alle seizoenen is een tweede bereik van dezelfde pagina.
- **Alternatieven:** een aparte pagina voor alle seizoenen buiten Cijfers; een grafiek per thuiswedstrijd bij Toeschouwers; de reeksen als eigen kaart houden.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): het adres bestaat niet meer.
  Resultaten, Doelpunten en Rondom hebben een eigen `/alle`, en Historie en Beker en Europa tellen altijd alle seizoenen.
- **Later:** zie _Toeschouwers toont bij alle seizoenen het gemiddelde per seizoen_ (#1820): Toeschouwers heeft bij alle seizoenen weer een grafiek, nu een punt per seizoen.

## Spelers · Cijfers van alle seizoenen heeft de kaart Clubtopscorer per seizoen

- **Datum:** 14 november 2026
- **Besluit:** onder Topscorers sinds 1990/91, in de hoofdkolom van `/spelers/cijfers/alle`, staat de witte kaart "Clubtopscorer per seizoen" (#1220, onderdeel van #1207).
  - **De telling:** per seizoen de eerste plaats van de lijst met doelpuntenmakers van dat seizoen, geteld zoals de kaart van een seizoen telt (`topScorersOf`), zodat beide kaarten hetzelfde zeggen.
    Delen spelers de eerste plek, dan staan ze allemaal in de rij, van A tot Z.
    Een seizoen zonder bekende doelpuntenmaker, of zonder wedstrijd in de gekozen competitie, heeft geen rij.
  - **De tabel:** het seizoen (een link naar `/spelers/cijfers/<seizoen>`, met de keuze van competitie erbij), de speler en zijn doelpunten, het nieuwste seizoen bovenaan.
    De laatste vijf seizoenen staan in de tabel en een `Disclosure` "Toon alle <n> seizoenen" heeft de rest.
  - **Onvolledig:** kennen we van een deel van de gespeelde wedstrijden van een seizoen de doelpuntenmakers niet (dezelfde regel als onder de topscorers), dan staat er een sterretje achter het aantal en een regel onder de tabellen.
    Voor een schermlezer staat er "niet alle doelpuntenmakers bekend" achter het getal.
  - **De balk "Op deze pagina:"** heeft er een link bij, "Clubtopscorer", naar `#clubtopscorer-per-seizoen`, en laat hem weg als de kaart er niet is.
- **Waarom:** de erelijst van onze clubtopscorers, seizoen voor seizoen, past bij de vraag "wie scoorde het vaakst in dat jaar?" en brengt een bezoeker naar de cijfers van dat seizoen.
- **Alternatieven:** de kaart in de zijkolom (de tabel is breder dan een zijkaart); een rij per seizoen met alleen de eerste van een gedeelde plek; alle seizoenen open in plaats van achter een `Disclosure`.
- **Later:** zie _De rest van een lijst komt met een knop in dezelfde tabel of lijst erbij_ (26 november 2026): de oudere seizoenen staan in dezelfde tabel, achter de knop "Toon alle <n> seizoenen", en sorteren gaat over alle seizoenen.
- **Later:** sinds 30 november 2026 zijn het sterretje en de regel eronder een voetnoot van `DataTable`, en hoort een schermlezer de uitleg achter het aantal (#1800).

## Wedstrijden · Cijfers heeft de kaart Formaties, alleen bij een seizoen met opstellingen

- **Datum:** 14 november 2026
- **Besluit:** in de groep Rondom de wedstrijd staat, na Toeschouwers, de kaart Formaties, op het zachte vlak.
  De tabel heeft een rij voor elke formatie van sc Heerenveen, met de meeste wedstrijden bovenaan en bij gelijk aantal op naam.
  De kolommen zijn Formatie, G (gespeeld) en Resultaat, het aantal gewonnen–gelijk–verloren in één cel ("6–3–2"), zoals het ontwerp het toont.
  - **Wat telt:** de gespeelde wedstrijden van de gekozen competitie met een verslag dat klaar is en een formatie heeft (`listSeasonFormations`).
    De kaart zegt hoeveel dat er zijn: "Op basis van 12 van de 14 gespeelde wedstrijden."
    Een beslissing door strafschoppen telt als winst of verlies, zoals op de rest van de pagina.
  - **Weggelaten:** een kaart zonder wedstrijd met een formatie is er niet, dus ook niet bij een competitie waarin geen wedstrijd er een heeft.
    De balk "Op deze pagina:" verwijst naar groepen en verandert niet.
    De kaart staat niet bij alle seizoenen: de formaties van 2007 tot 2026 ontbreken (zie #1226).
  - **Snelheid:** één vraag per seizoen (`getSeasonFormations`), bewaard zoals de wedstrijden van dat seizoen.
    Kan de vraag niet worden beantwoord, dan toont de pagina zich zonder de kaart.
- **Waarom:** supporters willen weten met welke opstelling we wonnen.
  Het verslag van een wedstrijd heeft onze formatie al, dus de kaart kost geen nieuwe gegevens.
- **Alternatieven:** de kaart ook bij alle seizoenen, met een deel van de wedstrijden; drie kolommen voor gewonnen, gelijk en verloren.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): de kaart staat op de themapagina Rondom, op het zachte vlak, zonder groep en zonder balk "Op deze pagina:".

## Spelers · Cijfers van alle seizoenen heeft de kaart Records, met de speler en de wedstrijd of het seizoen erbij

- **Datum:** 14 november 2026
- **Besluit:** bovenaan de zijkolom van `/spelers/cijfers/alle` staat de zachte kaart "Records" (#1221, onderdeel van #1207), gebouwd zoals de kaart Records van Wedstrijden · Cijfers: een rustige naam boven elke waarde.
  - **De vijf records:** de meeste doelpunten in één seizoen, de meeste in één wedstrijd, de jongste en de oudste doelpuntenmaker, en het snelste doelpunt.
    Een eigen doelpunt telt niet, een strafschop wel, en een wedstrijd waarvan we de doelpunten niet kennen telt niet mee.
    Een record waar de gegevens niets voor hebben, ontbreekt; zonder één record ontbreekt de kaart en de link in de balk.
  - **De telling:** de meeste in één seizoen is de eerste plaats van Clubtopscorer per seizoen (`clubTopScorersOf`), zodat de kaarten hetzelfde zeggen.
    Delen spelers een record, dan staan ze allemaal op de regel, één keer voor elk seizoen of elke wedstrijd.
  - **De leeftijd:** in jaren en dagen op de dag van de wedstrijd, uit een volledige geboortedatum (`listPersonBirthDates`).
    Een speler waarvan we alleen het jaar of de maand kennen, telt niet mee voor jongste en oudste.
    De pagina toont de leeftijd en nooit de geboortedatum, zoals bij de pagina van een speler.
  - **Het snelste doelpunt** telt alleen doelpunten met een minuut van 1 tot en met 90.
  - **De wedstrijd** is een link als ze een pagina heeft.
  - **De balk "Op deze pagina:"** heeft er een link bij, "Records", naar `#records`.
- **Waarom:** de records van onze spelers horen bij de erelijst van de pagina, en wat we uit doelpunten en geboortedatums kunnen weten, is genoeg.
  Records over wedstrijden, minuten, assists of kaarten per speler staan er niet, omdat we de opstellingen van 2007/08 tot en met 2025/26 missen (zie #1207).
- **Alternatieven:** een record voor de speler met de meeste wedstrijden (de opstellingen ontbreken); bij een gedeeld record alleen de eerste tonen; de geboortedatum tonen.

## Wedstrijden · Cijfers heeft de kaart Seizoen voor seizoen, met een rij per seizoen

- **Datum:** 14 november 2026
- **Besluit:** op `/wedstrijden/cijfers/alle` staat als eerste kaart van de groep Seizoenen de kaart Seizoen voor seizoen, op het witte vlak.
  Bovenaan staat de lijn van onze eindplek, zoals de kaart Onze plek door de jaren die had, die kaart vervalt.
  De tabel heeft een rij per seizoen waarvan we wedstrijden hebben, het nieuwste bovenaan, met de kolommen Seizoen, Plek, W, G, V en D (doelpunten voor–tegen), en het lopende seizoen heeft "(nu)".
  - **Gewonnen, gelijk, verloren:** drie kolommen met de letters van `tableColumns` en een legenda onder de tabel, in plaats van één kolom "W–G–V" zoals het ontwerp het toont: zo is elke letter een kolom die een schermlezer kent, en past de tabel op 320 pixels.
  - **Het seizoen is een link** naar `/wedstrijden/<seizoen>`, het lopende seizoen naar `/wedstrijden`.
  - **De plek** kennen we sinds het eerste seizoen met een stand (2010/11).
    Een seizoen zonder stand heeft een streepje, en een schermlezer hoort "geen stand".
    Een regel onder de tabel zegt sinds wanneer we de plek kennen, en dat de plek altijd die in de Eredivisie is, ook bij de keuze Beker of Europa.
    Zonder stand van welk seizoen ook is er geen lijn, en de regel zegt dat we de plek nog niet kennen.
  - **De laatste vijf seizoenen** staan in de tabel, de rest achter een `Disclosure` "Toon alle 37 seizoenen" met een tweede tabel, zonder JavaScript.
  - **De telling** (`seasonTalliesOf`) volgt de keuze van de competitie en gebruikt `playedMatchesOf` en `resultOf`, dus een beslissing door strafschoppen telt als winst of verlies.
    Een seizoen zonder gespeelde wedstrijd in die keuze heeft streepjes.
  - **Weggelaten:** een kolom met de hoofdtrainer of de clubtopscorer (te breed voor een telefoon; de topscorer staat in #1220).
- **Waarom:** alle seizoenen in één tabel, elk met een weg naar dat seizoen, is wat een eigen pagina Seizoenen (#782) zou doen.
  De kaart doet dat zonder pagina erbij.
- **Alternatieven:** een eigen pagina `/seizoenen` (#782); één kolom W–G–V; een kolom per seizoen met de hoofdtrainer.
- **Later:** zie _Een seizoen in de Eerste divisie staat in een eigen band onder de 18, met een gestippelde lijn_ (19 november 2026): de plek is die van de competitie waarin we speelden, en de Eerste divisie staat erbij.
- **Later:** zie _De rest van een lijst komt met een knop in dezelfde tabel of lijst erbij_ (26 november 2026): de rest van de seizoenen staat in dezelfde tabel, achter de knop "Toon alle <n> seizoenen"; zonder JavaScript staan ze er allemaal.
- **Later:** zie _De competitie heet naar de wedstrijden die we tellen_ (30 november 2026) in `redactie.md`: de regel over de plek onder de tabel is weg (#1762).
  Alleen zonder stand van welk seizoen ook zegt de kaart nog dat we de plek niet kennen.
- **Later:** zie _Seizoen voor seizoen zegt wat de cijfers tellen_ en _Seizoen voor seizoen zegt welke competitiewedstrijden ontbreken_ (30 november 2026): onder de tabel staat weer welke competities de cijfers tellen en van welke competitie de plek is, en wat we van een seizoen missen.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (1 december 2026, #1816): op de themapagina Historie zijn de grafiek en de tabel twee kaarten, Seizoen voor seizoen en De seizoenen, en linkt een seizoen naar zijn pagina Seizoen.
  Op Cijfers blijft de kaart zoals ze was.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): op Historie is Seizoen voor seizoen de grafiek, en staat de tabel in de kaart De seizoenen.

## Wedstrijden · Cijfers heeft de kaart Per competitie, met een rij per soort competitie

- **Datum:** 14 november 2026
- **Besluit:** op `/wedstrijden/cijfers/alle` staat in de groep Seizoenen, na Seizoen voor seizoen, de kaart Per competitie, op het zachte vlak.
  De tabel heeft een rij per soort competitie waarvan we een gespeelde wedstrijd hebben, in de volgorde Eredivisie, Eerste divisie, KNVB Beker, Europa en Johan Cruijff Schaal, met de kolommen Competitie, G, W, G, V en D, dezelfde als bij Seizoen voor seizoen en met een legenda eronder.
  - **De soorten** zijn die van het filter Competitie in Zoeken in wedstrijden (`competitionGroups`), zodat elke competitie van de database in precies één rij valt.
    Europa telt elke Europese beker en de play-offs erom, en een regel onder de tabel zegt dat.
  - **De kaart volgt de keuze van competitie niet**: ze telt altijd alle soorten (`competitionTalliesOf`), en zegt dat niet apart.
    Een beslissing door strafschoppen telt als winst of verlies, zoals overal (`resultOf`).
  - **Elke rij is een link** naar Zoeken in wedstrijden met die competitie gekozen (`?competitie=<waarde>`), zodat #1225 de getallen kan koppelen aan de lijst erachter.
  - **Het ontwerp** toont twee kolommen, "W" en "W–G–V"; de kaart heeft de kolommen van Seizoen voor seizoen, zodat de kaarten op de pagina overeenkomen.
- **Waarom:** supporters willen weten hoe we het deden in de beker en in Europa, en 107 Europese wedstrijden zitten nu in geen enkel getal.
- **Alternatieven:** een rij per afzonderlijke Europese beker; één kolom W–G–V; de kaart wel laten volgen op de keuze van competitie.
- **Later:** de volgorde van de rijen is sinds #1282 Eredivisie, Eerste divisie, Play-offs, KNVB Beker, Europa en Johan Cruijff Schaal, en Europa telt de play-offs niet meer, dus de regel onder de tabel hoort nu bij de rij Play-offs; zie _De play-offs voor Europees voetbal zijn een keuze van een eigen, tussen Eredivisie en Beker_.
- **Later:** de kaart heeft sinds #1354 geen regel Europa meer, maar een regel voor elke Europese beker; zie _De kaart Per competitie toont elke Europese competitie op een eigen regel_.
- **Later:** sinds 30 november 2026 is die regel een voetnoot bij de rij Play-offs (#1766); zie _Uitleg bij een rij is een voetnoot met een sterretje_ in `designsysteem.md`.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1817): de kaart staat nu op Beker en Europa, op het witte vlak.
- **Later:** sinds 1 december 2026 zegt de kaart wel dat ze alles telt, met de regel "Alle wedstrijden sinds 1990/91" (#1819); zie _Een kaart die alles telt naast kaarten die minder tellen, zegt dat_ in `redactie.md`.

## Spelers · Cijfers van alle seizoenen heeft de kaart Meeste seizoenen in de selectie

- **Datum:** 14 november 2026
- **Besluit:** in de zijkolom van `/spelers/cijfers/alle` staat onder Strafschoppen benut de kaart Meeste seizoenen in de selectie (`#meeste-seizoenen-in-de-selectie`), op het zachte vlak en met een link "Selectie" in de balk "Op deze pagina:".
  De kaart toont de eerste vijf plaatsen, met alle spelers die een plaats delen, in dezelfde tabel als de kaarten ernaast (`TopScorersTable`): de speler als link, de jaren bij de club (`1993–2004`) en het aantal seizoenen in de kolom Z.
  - **De telling** is het aantal verschillende seizoenen waarin de speler in de selectie stond (`squadSeasonsOf`, uit `getPersonSeasons`), dus een speler die wegging en terugkwam telt elk seizoen één keer, en het getal klopt met dat op de pagina van de speler.
    De jaren lopen van het eerste tot en met het laatste seizoen, ook als er seizoenen tussen missen.
  - **De kaart volgt de keuze van competitie niet.**
    Een regel onder de kaart zegt dat ze de seizoenen telt, niet de wedstrijden.
  - **De letter Z** is nieuw in `tableColumns` (`seasons`: Z seizoenen), omdat de S al van de strafschoppen is.
  - **Een gelijke stand** geeft alle spelers dezelfde plaats; de plaatsen volgen de gewone telling (1, 1, 3), en een plaats na de vijfde valt weg.
  - **De selecties van 2000/01 tot en met 2004/05** komen uit Wikidata (#767): als die veranderen, verandert de kaart mee.
- **Waarom:** we kennen de selectie van elk seizoen sinds 1990/91, dus deze lijst is compleet, anders dan een lijst van gespeelde wedstrijden.
- **Alternatieven:** een eigen kolom met de jaren in een lijst met korte feiten (het ontwerp); de kaart op de keuze van competitie laten volgen; een nieuwe tabel in plaats van `TopScorersTable`.

## Wedstrijden · Cijfers heeft de kaart Scheidsrechters, met onze balans per scheidsrechter

- **Datum:** 14 november 2026
- **Besluit:** in de groep Rondom de wedstrijd staat, na Toeschouwers en voor Formaties, de kaart Scheidsrechters, op het zachte vlak, bij een seizoen en bij alle seizoenen.
  De tabel heeft een rij per scheidsrechter, met de meeste wedstrijden bovenaan en bij gelijk aantal op achternaam (het laatste woord van de naam), en de kolommen Scheidsrechter, G, W, G en V met een legenda eronder, dezelfde als bij Seizoen voor seizoen.
  - **Wat telt:** de gespeelde wedstrijden van de gekozen competitie waarvan de database de scheidsrechter heeft (`refereesOf`).
    Een regel onder de kaart zegt hoeveel dat er zijn: "Op basis van 80 van de 85 gespeelde wedstrijden."
    Een beslissing door strafschoppen telt als winst of verlies, zoals overal (`resultOf`).
  - **Bij een seizoen** staan alle scheidsrechters van het seizoen.
    **Bij alle seizoenen** staat de top 5, met alle namen die de laatste plek delen, en de regel "158 scheidsrechters, de top 5 op aantal wedstrijden."
  - **De naam** staat zoals de database hem heeft: twee schrijfwijzen van één naam zijn twee scheidsrechters, en de code voegt ze niet samen.
    De naam is tekst, geen link; de link naar de wedstrijden van een scheidsrechter komt met #1227.
  - **Weggelaten:** een kaart zonder wedstrijd met een scheidsrechter is er niet, dus ook niet in een seizoen of bij een competitie waarin we er geen kennen.
  - **Het ontwerp** toont twee kolommen, "W" en "W–G–V"; de kaart heeft de kolommen van Seizoen voor seizoen en Per competitie, zodat de kaarten op de pagina overeenkomen.
- **Waarom:** "onder wie winnen we, en onder wie nooit?" is een vraag die supporters stellen, en de scheidsrechter staat al bij de wedstrijden.
- **Alternatieven:** één kolom W–G–V; de namen samenvoegen bij twee schrijfwijzen (dat is een keuze van de importer, #417); de top 10 bij alle seizoenen.
- **Later:** zie _De kaart Scheidsrechters rangschikt op punten per wedstrijd_ (14 november 2026): de volgorde is niet meer op aantal wedstrijden, de tabel heeft de kolom P, en de regel onder de kaart zegt "de top 5 op punten per wedstrijd".
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (1 december 2026, #1815): op de themapagina Rondom staat de kaart op het witte vlak.

## De kaart Scheidsrechters rangschikt op punten per wedstrijd

- **Datum:** 14 november 2026
- **Besluit:** de kaart Scheidsrechters rangschikt op punten per wedstrijd (3 voor een winst, 1 voor een gelijkspel), de hoogste bovenaan, zonder minimum aantal wedstrijden (#1251).
  Bij gelijke punten komt de scheidsrechter met de meeste wedstrijden eerst, dan de achternaam, dan de hele naam.
  De tabel heeft achter V de sleutelkolom P (`tableColumns.pointsPerMatch`), met twee decimalen en een komma, en de legenda noemt hem.
  Bij alle seizoenen is de tabel de top 5 op die volgorde, met elke naam die de vijfde plaats deelt op punten per wedstrijd en wedstrijden, en de regel zegt "de top 5 op punten per wedstrijd".
  Een beslissing door strafschoppen telt zoals in de kolommen W, G en V van dezelfde tabel (`resultOf`), zodat P klopt met wat er staat.
  Op 320 pixels past de tabel alleen als de kop Scheidsrechter mag afbreken, dus de kop van de eerste kolom breekt overal als er geen plaats is (`data-table.css`).
- **Waarom:** in één seizoen komen we veel scheidsrechters maar één of twee keer tegen, dus het aantal wedstrijden zegt weinig.
  Punten per wedstrijd laat zien onder wie het ons goed ging.
  Het gevolg: een scheidsrechter met één winst staat bovenaan, en de kolom met de wedstrijden laat dat zien.
- **Alternatieven:** een minimum aantal wedstrijden, wat in één seizoen bijna alle scheidsrechters wegzet; blijven rangschikken op wedstrijden; de punten niet tonen, wat de volgorde onverklaarbaar maakt.
- **Later:** zie _Een scheidsrechter telt bij alle seizoenen mee vanaf 5 wedstrijden_ (30 november 2026): bij alle seizoenen is er nu een minimum, en de regel onder de tabel noemt het.

## Spelers · Cijfers heeft de kaarten Doelpunten per linie en Doelpunten per land

- **Datum:** 14 november 2026
- **Besluit:** de zijkolom van `/spelers/cijfers` en `/spelers/cijfers/<seizoen>` heeft vooraan de zachte kaart "Doelpunten per linie" (`#doelpunten-per-linie`), en de zijkolom van `/spelers/cijfers/alle` heeft die kaart na Meeste seizoenen in de selectie, gevolgd door "Doelpunten per land" (`#doelpunten-per-land`) (#1223, onderdeel van #1207).
  Beide kaarten volgen de werkbalk, met een staaf per rij in een `BarList`, en het getal als tekst ernaast.
  - **De telling** volgt die van de lijst met doelpuntenmakers (`topScorersOf`): een doelpunt van ons, zonder eigen doelpunten van beide kanten, in de wedstrijden van de gekozen competitie.
    De totalen kloppen dus met de andere kaarten.
    De linie en het land zijn die van de persoon achter het doelpunt (`persons.line` en `persons.country`, uit `getPersonTraits`).
  - **Een doelpunt zonder persoon, of van een persoon zonder linie of zonder land,** telt in het totaal en niet in de staven.
    Rusten de staven op minder doelpunten, dan zegt de kaart dat: "Op basis van 9 van de 12 doelpunten: van de rest kennen we de linie van de doelpuntenmaker niet."
  - **Per linie** staan aanvallers, middenvelders, verdedigers en doelmannen in die volgorde, en een linie zonder doelpunten ontbreekt.
    **Per land** staan de vijf landen met de meeste doelpunten, en bij gelijk aantal op naam, met het land in woorden (`CountryName`).
    Een regel zegt dat het om het land van de doelpuntenmaker gaat.
  - **Wanneer de kaart er is:** bij een seizoen staat Doelpunten per linie er altijd, ook zonder bekende linies, met de zin "We kennen nog geen doelpunten per linie van …", zoals Bijzondere doelpunten.
    Kan de database de lijnen niet geven, dan staat dezelfde zin er en logt de pagina de reden.
    Op de pagina met alle seizoenen laten we een kaart weg die niets te zeggen heeft, zoals de andere kaarten daar, en de balk "Op deze pagina:" laat de link dan ook weg.
  - **De balk** heeft de links "Linies" en, bij alle seizoenen, "Landen".
  - **Het ontwerp** toont Doelpunten per land alleen bij alle seizoenen, en Doelpunten per linie alleen bij een seizoen; het issue zet Doelpunten per linie op beide pagina's, en de kaart staat er dus ook bij alle seizoenen.
- **Waarom:** wie maakt de doelpunten, de aanvallers of de rest, en uit welke landen komen ze?
  We kennen van bijna elke speler de linie en het land.
- **Alternatieven:** de linie van het seizoen (`players.position`) in plaats van die van de persoon, wat een speler die van linie wisselde per seizoen anders telt maar een zoekopdracht per seizoen vraagt; een regel "En verder" onder Doelpunten per land, zoals het overzicht van spelers per land heeft; de doelpunten zonder linie of land als aparte staaf "Onbekend".
- **Later:** sinds 30 november 2026 zegt de kaart "Van 3 van de 12 doelpunten kennen we de linie van de doelpuntenmaker niet." (#1768).
  Zie _Een regel over ontbrekende gegevens zegt in een zin wat we missen_ in `redactie.md`.

## Wedstrijden · Cijfers heeft de kaart Strafschoppen, met de benutte strafschoppen voor en tegen ons

- **Datum:** 14 november 2026
- **Besluit:** in de groep Doelpunten staat, na De nul gehouden, de kaart Strafschoppen, op het zachte vlak, bij een seizoen en bij alle seizoenen.
  De kaart toont twee getallen, "Voor ons, benut" en "Tegen ons, benut", als een lijst met de naam in stille tekst boven het getal, zoals bij Uitersten.
  - **Wat telt:** de doelpunten die uit een strafschop kwamen (`penalty`), in de gespeelde wedstrijden van de gekozen competitie waarvan we de doelpunten kennen (`matchPenaltiesOf`).
    Welke kant het is, zegt `ours`.
    Zo telt de kaart voor ons hetzelfde als Bijzondere doelpunten en Strafschoppen benut op Spelers · Cijfers, en een test controleert dat de twee overeenkomen.
  - **Een strafschoppenserie** na een verlenging is geen strafschop in de wedstrijd: de schoten staan niet bij de doelpunten en tellen dus niet mee.
  - **Gemist en gestopt:** die kennen we niet, tot #408 ze importeert.
    Een regel onder de kaart zegt dat we alleen de benutte strafschoppen kennen, en een tweede regel zegt op hoeveel wedstrijden de getallen rusten ("Op basis van …", `basisOf`).
  - **Zonder strafschoppen** in het bereik staat er "Geen strafschoppen" in plaats van de lijst, en de kaart blijft staan.
  - **Het ontwerp** laat de kaart in het zachte vlak zien met twee regels; de kaart heeft de regel over de benutte strafschoppen en de regel "Op basis van" erbij, die het ontwerp niet toont.
- **Waarom:** supporters willen weten hoeveel strafschoppen we kregen en tegen kregen, en uit de doelpunten weten we welke uit een strafschop kwamen.
- **Alternatieven:** de strafschoppen van een strafschoppenserie meetellen; wachten tot #408 de gemiste strafschoppen heeft; een tabel in plaats van een lijst.
- **Later:** zie _Korte paren staan ook op een telefoon naast elkaar_ in `designsysteem.md` (30 november 2026).
  De twee getallen staan nu naast elkaar.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): de kaart staat op de themapagina Doelpunten, op het zachte vlak, zonder groep.

## Wedstrijden · Cijfers linkt de cijfers naar de wedstrijden erachter in Zoeken

- **Datum:** 14 november 2026
- **Besluit:** Cijfers heeft geen filters naast de werkbalk.
  Wie verder wil kijken, volgt een link naar Zoeken in wedstrijden, met de filters van het getal ingevuld, het bereik van de pagina (het seizoen, of geen seizoen bij alle seizoenen) en de gekozen competitie.
  - **Eén hulpfunctie** (`cijfers-search.ts`) bouwt elk adres met `searchHref` en telt de wedstrijden met `findMatches` van Zoeken zelf.
    Het getal in de link is dus het getal dat Zoeken toont.
    Een test houdt het gelijk aan de getallen op de kaarten, met verzonnen wedstrijden.
  - **De tekst** van een link zegt wat je krijgt, met het aantal: "Toon de 111 wedstrijden met 0–0".
    In een tabel is de link de rijkop, met de rest van de zin voor een schermlezer erachter.
    Een link die geen wedstrijd zou vinden, blijft weg.
  - **Deze kaarten** krijgen een link: Hoe vaak welke uitslag (elke uitslag), Thuis en uit (thuis en uit), De nul gehouden (`zij=0`), Records (onze zeges, de grootste eerst) en Per competitie (de rijen, met de competitie erbij).
    Een getal waarvoor Zoeken geen filter heeft, zoals de scheidsrechter (#1227), krijgt geen link.
  - **Het verschil met een kaart:** Zoeken telt een gelijkspel dat een strafschoppenserie besliste als gelijkspel, en de kaarten als winst of verlies.
    De link naar onze zeges telt dus minder wedstrijden dan "gewonnen" op de kaart Thuis en uit.
  - **De competitie:** de keuze Competitie op Cijfers is de Eredivisie en de Eerste divisie, en dat zijn bij Zoeken twee waarden.
  - **Het ontwerp** toont één link onder de kaart Hoe vaak welke uitslag; het issue vraagt een link bij elke uitslag in de lijst, en die is er.
- **Waarom:** de getallen op Cijfers zijn een ingang: wie "111 keer 0–0" ziet, wil die wedstrijden zien, en snijden doet Zoeken al.
- **Alternatieven:** filters op Cijfers zelf; een getal in de link dat de kaart telt in plaats van Zoeken; links voor alle kaarten, ook die Zoeken nog niet kan filteren.
- **Later:** zie _Een zoeklink onder een kaart heet "Alle … wedstrijden …" en staat onderaan_ en _Bij alle seizoenen ontbreken de links met een heel groot resultaat_ (30 november 2026).
  De link onder een kaart heet nu "Alle … wedstrijden …", Records heeft geen link meer en Thuis en uit alleen bij een seizoen.
  De links in de rijen van een tabel heten nog "Toon de …".
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): dit geldt nu voor de themapagina's, en Per competitie staat op Beker en Europa.

## Overal een `Match`, en `ShortMatch` vervalt

- **Datum:** 14 november 2026
- **Besluit:** de site gebruikt overal `Match` voor een wedstrijd, ook voor een selectie, en `ShortMatch` is vervallen (#1248).
  De kaarten Records, Uitersten, De nul gehouden en Reeksen en de ontmoetingen op de pagina van een club tonen een `Match` met `status="played"`.
- **Hoe:** een kaart die wedstrijden van meer dan één competitie kan tonen, geeft `competition` alleen door bij de keuze "alle competities"; onder één competitie staat die op elke regel gelijk en blijft weg.
  `Match` krijgt geen nieuwe eigenschap.
  De regels tussen de items van een lijst en de naam boven een wedstrijd (de naam heeft de lijn erboven) staan nu in `short-line.css`, voor `Match`, `ShortStaff` en `ShortFact`.
- **Waarom:** de datum links in `ShortMatch` neemt veel ruimte en laat de regel met de clubs toch vaak afbreken; een `Match` met de clubs en de uitslag op een eigen regel kost weinig extra hoogte, en met één onderdeel hoeft de site niet meer te kiezen tussen twee.
- **Alternatieven:** een eigenschap `showCompetition` op `Match` (meer API, terwijl weglaten van `competition` hetzelfde doet); de eerste regel van `Match` aanpassen zodat de datum altijd bovenaan staat (de eigenaar wil dat later bekijken).
- **Later:** zie _`Match` is voor een volledige lijst, `ShortMatch` voor een selectie_ (4 november 2026).
- **Later:** zie _De lijnen tussen rijen staan in één CSS-bestand_ in `designsysteem.md` (25 november 2026): de lijnen staan nu in `row-lines.css`, en de regels voor een naam boven een wedstrijd zijn weg.

## Stadion en scheidsrechter staan alleen op de lijsten met detail

- **Datum:** 14 november 2026
- **Besluit:** `MatchLines` en `MatchLine` geven `stadium` en `referee` alleen door met `withDetails` (#1258).
  Dat zijn Home (vorige en volgende wedstrijd), Wedstrijden · Laatste wedstrijd en Programma.
  Uitslagen per competitie, Zoeken, de pagina's van een club, de kaarten van Cijfers, Records en Onze uitslagen geven ze niet door.
  `extra` blijft alleen op Home.
- **Waarom:** waar een lijst vooral dient om wedstrijden te vinden of te vergelijken, is de herkenning genoeg en blijft de regel kort; de regel onder de clubs hoort bij de lijsten die wat meer vertellen.
- **Alternatieven:** overal tonen, met meer afgebroken regels en een scheidsrechter bij bijna elke wedstrijd.
- **Later:** de lijst Uitslagen per competitie en Programma hadden het stadion bovenaan, in de regel "ronde · dag · stadion"; dat geldt niet meer.

## Volledige namen van competities en "Speelronde N" blijven in de metaregel

- **Datum:** 14 november 2026
- **Besluit:** de metaregel boven een wedstrijd houdt de volledige naam van de competitie en de ronde zoals de bron ze heeft, zoals "Play-offs Conference League" en "Speelronde 9" (#1258).
  De competitie staat alleen waar de lijst competities mengt (Home, Laatste wedstrijd, Programma, Zoeken, de pagina's van een club bij "alle competities", en de kaarten van Cijfers en Records bij "alle competities"); onder een kop of een schakelaar die haar al noemt, staat "dag · ronde".
  Het jaar volgt de bestaande regels van `matchMoment`.
- **Waarom:** de woorden zijn die van de bron en van de rest van de site, en de regel past op 390 pixel en breder bij een gewone wedstrijd op één regel (zie de metingen in _Een wedstrijd heeft twee metaregels met een vaste rol en een vaste volgorde_ in `designsysteem.md`); op 320 pixel breekt hij vaak af, tussen twee onderdelen.
- **Alternatieven:** korte namen als bij de competitieschakelaar (Eredivisie, Beker, Europa) en "ronde 9" voor "Speelronde 9".

## De kaart "De selectie in het kort" toont de leeftijd van nu, alleen in het lopende seizoen

- **Datum:** 14 november 2026
- **Besluit:** de leeftijden op de kaart zijn die van vandaag (zoals op de pagina van een speler), en alleen in het lopende seizoen; in een eerder seizoen valt de leeftijd weg (#1261).
- **Waarom:** een leeftijd van nu zegt niets over spelers van lang geleden, en de leeftijd van een oud-speler is al niet getoond (zie _De regel onder de naam is plaats, jaar en leeftijd_).
- **Alternatieven:** de leeftijd op de eerste dag van het seizoen (werkt voor elk seizoen, maar wijkt af van de pagina van een speler en van de leeftijd die een supporter ziet); de volledige geboortedatum tonen (een persoonsgegeven).
- **Later:** sinds 25 november 2026 heet de kaart "In het kort" en staat ze wit in de brede kolom boven de selectie (zie _Spelers toont de Uitblinker van het seizoen bovenaan de zijkolom, en "In het kort" boven de selectie_, #1647).
  De inhoud is gelijk gebleven.

## De kaart toont alleen wat we kennen, en zegt hoeveel dat is

- **Datum:** 14 november 2026
- **Besluit:** Spelers en Landen staan op de kaart zolang de selectie bekend is; de regels met leeftijd alleen bij minstens drie kwart van de spelers met een leeftijd.
  Mist er iets, dan staat er "Op basis van X van de Y spelers." (#1261).
  De kaart staat in de zijkolom van `/spelers`, boven "Cijfers van dit seizoen", als zachte kaart (`SquadSummaryCard`).
  De cijfers worden op de server uitgerekend (`getSquadSummary`): de geboortedatum verlaat die functie niet, alleen het gemiddelde, de jongste en de oudste gaan naar de kaart.
- **Waarom:** de kaart blijft eerlijk over gaten, zoals de kaarten op de cijferpagina's.
  Op de acceptatiekopie (10 november 2026) hebben 23 van de 28 spelers van het lopende seizoen een geboortedatum op de dag en 28 van de 28 een land.
- **Alternatieven:** de kaart alleen tonen als alles bekend is (dan mist hij nu de leeftijd); een gemiddelde van de spelers die we kennen zonder zin (misleidend).
- **Later:** deze kaart komt bij "`/spelers` toont alleen de selectie: de kaart Selectie en de bronvermelding" in _De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie_: de zijkolom heeft nu ook deze kaart, boven "Cijfers van dit seizoen".
- **Later:** sinds 25 november 2026 heet de kaart "In het kort" en staat ze wit in de brede kolom boven de selectie (zie _Spelers toont de Uitblinker van het seizoen bovenaan de zijkolom, en "In het kort" boven de selectie_, #1647).
- **Later:** sinds 26 november 2026 staan op de kaart ook de aantallen per positie, alleen bij een selectie die `bijna` of `compleet` is (zie _De aantallen per positie staan in "In het kort"_, #788).
- **Later:** sinds 30 november 2026 staat er voor de leeftijd en voor het land elk een eigen zin, zoals "Van 5 van de 28 spelers kennen we de leeftijd niet." (#1768).
  Zie _Een regel over ontbrekende gegevens zegt in een zin wat we missen_ in `redactie.md`.

## Het land per regel blijft de vlag

- **Datum:** 14 november 2026
- **Besluit:** de selectie houdt de vlag met de landnaam voor een schermlezer; de landnaam komt niet als tekst naast de vlag (#1261).
- **Waarom:** de vlag staat er al en een lange naam maakt de regel op een telefoon breed.
  De kaart telt de landen al.
- **Alternatieven:** de landnaam rechts op elke regel, zoals in het ontwerp.

## De kaart "Europa per land" telt de Europese wedstrijden per land van de tegenstander

- **Datum:** 15 november 2026
- **Besluit:** op `/wedstrijden/cijfers/alle` staat in de groep Seizoenen, na Per competitie, de kaart "Europa per land" (`europa-per-land`, #1266).
  Ze telt de gespeelde wedstrijden van de competities van Europa per land van de club van de tegenstander (`clubs.country`, het land van nu), met per land de vlag met de landnaam, de wedstrijden, winst, gelijk, verlies en de doelpunten voor en tegen.
  De lijst loopt af op het aantal wedstrijden en gaat bij gelijk aantal op de Nederlandse landnaam.
  De wedstrijden tegen een club zonder land staan altijd onderaan op de regel "Land onbekend", zodat het totaal klopt met de rij Europa van Per competitie.
  De kaart volgt de keuze van de competitie op de pagina (bij Eredivisie of Beker is er geen Europese wedstrijd en valt ze weg), en ook zonder Europese wedstrijden is er geen kaart.
  Een regel heeft nog geen link; die komt met #1274, zie _Een regel van Europa per land linkt naar Zoeken in wedstrijden_.
  De balk "Op deze pagina:" heeft alleen links naar de vier groepen, dus ook deze kaart heeft er geen: net als Per competitie staat ze in de groep Seizoenen.
- **Waarom:** de vraag "hoe deden we het tegen Duitsland of Scandinavië" is een telling per land, en de kaart sluit aan op de andere kaarten van Cijfers.
  De regel "Land onbekend" houdt de kaart eerlijk zolang de redactie nog niet alle clubs een land heeft gegeven (#1265).
- **Alternatieven:** de onbekenden weglaten (de totalen kloppen dan niet met Per competitie); een kaart die elke keuze van competitie negeert, zoals Per competitie (de keuze Europa en Alles zeggen dan hetzelfde en de werkbalk doet niets op deze kaart).
- **Later:** de kaart telt sinds #1282 de play-offs niet meer, want die zijn tegen Nederlandse clubs; de regel Nederland valt weg als er geen echte Europese wedstrijd tegen een Nederlandse club is; zie _De play-offs voor Europees voetbal zijn een keuze van een eigen, tussen Eredivisie en Beker_.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1817): de kaart staat nu op Beker en Europa, rechts van Per competitie.
  Die pagina heeft geen keuze, dus de kaart telt daar altijd alle Europese wedstrijden.

## De redactie geeft een club een land op de pagina van de club en op een werklijst

- **Datum:** 15 november 2026
- **Besluit:** het land van een club staat als veld "Land" op de pagina van de club in het beheer (sinds #1306 `/beheer/clubs/<club>`), met de keuze "Onbekend" en dezelfde lijst landen als bij personen (#1265).
  Een gekozen land krijgt de bron `manual`, en de import verandert het nooit.
  "Onbekend" haalt land en bron weg, zodat de import het bij de volgende run weer kan aanvullen als Wikidata het land kent.
  De werklijst (sinds #1306 `/beheer/clubs/kwaliteit`) toont de clubs zonder land met bovenaan hoeveel het er nog zijn en hoeveel daarvan wedstrijden in Europa speelden; die staan vooraan, daarna volgt A tot Z, in delen van vijftig.
  Elke keuze schrijft de nieuwe actie `club.edit` in het logboek, als "land van de club: geen → Duitsland", in dezelfde transactie; de migratie `0077_add_club_edit_action` voegt de actie toe.
- **Waarom:** van de 63 clubs van Europese wedstrijden hebben er 43 geen Wikipedia-pagina, dus daar geeft Wikidata niets; de redactie vult ze aan zoals bij personen, en de clubs van Europese wedstrijden zijn degene die de kaart van #1266 nodig heeft.
  Een eigen veld op de pagina van de club en een werklijst volgen het model van het land van een persoon.
- **Alternatieven:** het veld in het formulier van de namen (dat is een lijst met regels en een eigen knop, en een land is één waarde); de werklijst als onderdeel van de lijst Clubnamen (die lijst gaat over namen); een eigen actie in het logboek weglaten en `club-name.save` hergebruiken (dat zegt "aantallen regels", niet een land).
- **Land en bron samen:** kiest de redactie het land dat Wikidata al gaf, dan wordt de bron `manual`; de redactie heeft het dan bevestigd en de import laat het staan.

## Zoeken in wedstrijden filtert op het land van de tegenstander

- **Datum:** 15 november 2026
- **Besluit:** Zoeken in wedstrijden heeft een rij "Land van de tegenstander" met één keuzelijst, direct onder Tegenstander (#1267).
  De rij is bij het laden dicht, zoals de andere rijen behalve Tegenstander en Seizoenen.
  De keuze staat in het adres als `land=<landcode>`, zoals `land=DE`, en een code die niet in de lijst staat valt weg zonder foutmelding.
  De lijst heeft alleen de landen van clubs waartegen we speelden, op naam, met het aantal wedstrijden erbij; de aantallen volgen de andere keuzes, zoals bij Tegenstander.
  Een gekozen land blijft in de lijst, ook met 0 wedstrijden.
  Het land van een club komt uit `clubs.country` (#1264), en de landnaam uit dezelfde lijst als bij spelers (`countryName`).
  Een wedstrijd tegen een club zonder land valt weg zodra een land is gekozen, en de lijst heeft geen keuze "Onbekend".
  Het filter heeft een chip "Land: Duitsland", een zin "Alle wedstrijden tegen clubs uit Duitsland" en een naam in de gesloten rij.
- **Waarom:** de telling is dezelfde als die van de kaart Europa per land (#1266): een wedstrijd telt voor het land van de club in `clubs.country`, en een club zonder land telt nergens.
  Een keuze "Onbekend" laat de supporter zoeken op iets wat we niet weten; de werklijst van de redactie (#1265) is de plek om dat op te lossen.
  Eén keuzelijst volgt het filter op de tegenstander, en met toetsenbord en schermlezer werkt een gewone `select` met een label en een gemelde waarde.
- **Alternatieven:** meer landen tegelijk met vakjes (de lijst is lang, en één land is de vraag die supporters stellen); een keuze "Onbekend" (zie boven); het land als onderdeel van het filter op de tegenstander (twee verschillende vragen in één veld).

## Een regel van Europa per land linkt naar Zoeken in wedstrijden

- **Datum:** 15 november 2026
- **Besluit:** elke regel van de kaart "Europa per land" met een land is een link naar Zoeken in wedstrijden met dat land en Europa gekozen, zoals `/wedstrijden/zoeken?land=DE&competitie=europa`, zonder andere keuzes (#1274).
  Het adres en het aantal komen uit `matchLink` van `cijfers-search.ts`, zoals bij Per competitie, dus het aantal wedstrijden dat de zoekpagina vindt is het getal in de kolom Gespeeld.
  De naam voor een schermlezer is de landnaam, gevolgd door onzichtbare tekst: "toon de 2 wedstrijden in Europa tegen clubs uit Duitsland" (`rowLinkText`).
  De regel "Land onbekend" en een land waarvoor de zoekopdracht geen wedstrijd vindt, hebben geen link.
- **Waarom:** de kaart telt alleen Europese wedstrijden, dus alleen met `competitie=europa` klopt het aantal in de link met het getal in de regel.
  De werkbalk kan alleen Alles of Europa zijn zolang de kaart er staat, en beide geven dezelfde wedstrijden.
  Het filter heeft geen keuze "Onbekend" (#1267), en een link die niet kan filteren is erger dan geen link.
- **Alternatieven:** alleen het land (toont ook beker- en competitiewedstrijden tegen clubs uit dat land, dus de aantallen kloppen niet meer); een keuze "Onbekend" in het filter (grotere wijziging, en de redactie vult de landen aan, #1265); alleen de landnaam als naam van de link (een schermlezer weet dan niet waar de link heen gaat).
- **Later:** vervangt de zin over de link in _De kaart "Europa per land" telt de Europese wedstrijden per land van de tegenstander_.

## De play-offs voor Europees voetbal zijn een keuze van een eigen, tussen Eredivisie en Beker

- **Datum:** 15 november 2026
- **Besluit:** de vier soorten play-offs voor Europees voetbal (Play-offs UEFA Cup, Champions League, Europa League en Conference League) zijn samen één groep, Play-offs, naast Eredivisie, Beker en Europa (#1282).
  - **De keuze:** in de schakelaar van de pagina's met cijfers en in het filter Competitie van Zoeken in wedstrijden staat ze tussen Eredivisie en Beker: Alles, Eredivisie, Play-offs, Beker, Europa.
    Het adres is `competitie=play-offs`.
    Een adres met `competitie=europa` blijft werken en toont alleen de echte Europese wedstrijden.
  - **Welke wedstrijden:** Europa en de Eredivisie tellen de play-offs niet; Alles telt ze wel.
    `europeanCompetitions` in `packages/db/src/schema.ts` noemt ze niet meer, dus de werklijst van clubs zonder land en de Europese wedstrijden van een speler tellen ze niet mee.
  - **De kaarten:** Per competitie heeft een eigen rij Play-offs met een link naar Zoeken in wedstrijden.
    De kaart "Europa per land" telt de play-offs niet, dus de regel Nederland verdwijnt zolang er geen Europese wedstrijd tegen een Nederlandse club is.
    De link van een regel vindt nog steeds zoveel wedstrijden als het getal in de regel.
  - **Beker en de Johan Cruijff Schaal:** de keuze Beker telt ook de wedstrijd om de Johan Cruijff Schaal, en de woorden bij de kaarten zeggen dan "de KNVB Beker en de Johan Cruijff Schaal" (`competitionWords`).
    Een link van een kaart naar Zoeken in wedstrijden kiest bij Beker allebei de competities, dus het aantal wedstrijden dat de zoekpagina vindt is het getal op de kaart.
    Het filter Competitie van Zoeken in wedstrijden en de kaart Per competitie houden de Johan Cruijff Schaal apart.
    Daardoor heeft de kaart met doelpunten per wedstrijd bij Beker geen kolom in een seizoen met een gespeelde Johan Cruijff Schaal, zoals bij Alles, want de selectietabel heeft er geen cijfers van.
  - **Spelers:** de selectietabel heeft geen cijfers van de play-offs, dus bij de keuze Play-offs is er, net als bij Europa, geen kolom met doelpunten per wedstrijd.
- **Waarom:** het zijn wedstrijden tegen Nederlandse clubs, na het seizoen van de Eredivisie, dus ze horen niet bij Europa.
  Ze tellen ook niet mee in de stand van de Eredivisie en kunnen een verlenging of strafschoppen hebben, dus ze horen niet in de cijfers van de Eredivisie.
  De vier soorten vormen samen één groep, omdat het 26 wedstrijden over twintig jaar zijn en er per toernooi te weinig overblijft om iets te tellen.
  De naam van de competitie bij een wedstrijd blijft zoals hij is, bijvoorbeeld "Play-offs Conference League".
- **Alternatieven:** bij de Eredivisie tellen (dan veranderen records en gemiddelden van de Eredivisie door wedstrijden van een andere soort); bij Europa laten (zoals voor #1282).
- **Later:** zie _De nacompetitie telt bij de Play-offs_ (30 november 2026): de groep heeft ook de nacompetitie van 1993, en de voetnoot noemt een plek in Europa of in de Eredivisie.
- **Later:** vervangt de zinnen over de play-offs bij Europa in _Wedstrijden hebben een eigen zoekpagina, `/wedstrijden/zoeken`_, _De keuze van competitie heeft vier waarden, en Alles telt elke wedstrijd_, _Wedstrijden · Cijfers heeft de kaart Per competitie, met een rij per soort competitie_ en _De kaart "Europa per land" telt de Europese wedstrijden per land van de tegenstander_.

## De pagina Spelers toont de top van het seizoen in vier kleine kaarten

- **Datum:** 16 november 2026
- **Besluit:** de zijkolom van `/spelers` heeft in plaats van de sterke kaart "Cijfers van dit seizoen" vier zachte kaarten onder "De selectie in het kort": Topscorers, Assists, De nul gehouden en Minuten, in die volgorde (#1286).
  - **De ranglijsten:** Topscorers, Assists en Minuten tonen de eerste drie plaatsen, een regel per plaats, met de naam of namen, het getal en een balk (`BarList`).
    Delen één of twee spelers een plaats, dan staan hun namen op die regel, elk als link waar de speler een pagina heeft.
    Delen drie of meer spelers een plaats, dan staat er "4 spelers" zonder namen.
    Zo is elke kaart hoogstens drie regels hoog.
  - **Dezelfde getallen als de grote kaarten:** de kaarten gebruiken `topScorersOf`, `rankedPlaces` en `cleanSheetsOf`, en tellen alle competities van het gekozen seizoen.
  - **De nul gehouden:** één zin, zonder lijst en zonder groot getal: "**3 keer** de nul gehouden in 7 wedstrijden", met het aantal keren dikgedrukt (`Strong`).
    Daarna volgt de laatste keer met score, thuis of uit, tegenstander en dag.
    Een groot getal was te groot voor een kleine kaart naast drie kaarten met regels; de ontwerper vroeg om een zin.
    Bij nul keer staat er "Nog niet de nul gehouden dit seizoen." en geen regel over de laatste keer.
  - **Links:** elke kaart eindigt met een link naar haar grote kaart voor hetzelfde seizoen, met een eigen tekst: "Alle doelpuntenmakers", "Alle assists", "Alle wedstrijden waarin we de nul hielden" en "Alle minuten".
  - **Zonder gegevens:** een kaart zonder gegevens staat er niet.
    Assists en Minuten alleen bij een verslag dat klaar is, en een verslag dat niet te lezen is laat alleen die twee kaarten weg.
  - **Minuten:** onder de lijst staat "Van het maximum van 1170 minuten in 13 wedstrijden.": het hoogste aantal minuten dat een speler kan hebben, 90 voor elke wedstrijd met een verslag dat klaar is en 120 voor een wedstrijd met verlenging.
  - **Dikgedrukt getal in een zin:** past dit patroon ook elders, dan krijgt het een eigen plek in het designsysteem; nu is het alleen `Strong` in een `Text`.
  - **De kolom met het getal van `BarList`** is zo breed als het langste getal, met ruimte voor twee cijfers, zodat minuten met vier cijfers niet over de balk lopen.
- **Waarom:** een kaart met alleen een link nodigt niet uit, en de eerste drie namen van een lijst wel.
  Drie regels per kaart houden de zijkolom kort, ook als veel spelers evenveel hebben.
- **Alternatieven:** de kaart houden en er cijfers in zetten (vier onderwerpen worden één lange kaart); een lijst van wedstrijden bij De nul gehouden (die staat op de pagina Cijfers van de wedstrijden, waar de link heen gaat).
- **Later:** sinds 25 november 2026 staat de kaart Uitblinker bovenaan de zijkolom, is "De selectie in het kort" naar de brede kolom verhuisd en komt De nul gehouden na Minuten (zie _Spelers toont de Uitblinker van het seizoen bovenaan de zijkolom, en "In het kort" boven de selectie_, #1647).
- **Later:** zie _Elk aantal vanaf 1.000 krijgt een punt_ (30 november 2026) in `redactie.md`: de zin schrijft nu "1.170".
- **Later:** sinds 1 december 2026 geldt de zin met "Nog niet" alleen voor het lopende seizoen (#1821); zie _Een afgelopen seizoen zegt niet "nog"_.

## De kwaliteit van wedstrijden staat onder Wedstrijden, en elk onderwerp krijgt zijn eigen kwaliteitslijst

- **Datum:** 16 november 2026
- **Besluit:** de kwaliteitslijsten gaan naar het onderwerp waar ze over gaan, en de balk van het beheer heeft geen scherm Kwaliteit meer als de reeks klaar is (#1303).
  Wedstrijden krijgt de gaten per seizoen, de tabel van een seizoen en de afwijkende formaties.
  Spelers krijgt de tabel van de personen, de snelle lijst, de namen, de vaste plaatsen met de quiz en de verschillen in spelerscijfers en spelersgegevens.
  Clubs krijgt de clubs zonder land, en Stadions krijgt een eigen lijst zodra de stadions-reeks klaar is.
- **Waarom:** de redactie zoekt een gat bij het onderwerp, niet in een apart onderdeel, en elk nieuw onderwerp (stadions, het land van een speler) krijgt zo een plaats zonder dat Kwaliteit groeit.
- **Alternatieven:** Kwaliteit houden als overzicht dat alleen telt en doorverwijst, wat een plek meer is om bij te houden.

## Er komt geen overzichtspagina Kwaliteit, en de kaart Te doen telt per onderwerp

- **Datum:** 16 november 2026
- **Besluit:** de kaart "Te doen" op de startpagina van het beheer krijgt per onderwerp een regel die telt wat er ontbreekt en naar de lijst van dat onderwerp leidt (#1303).
  Voor de wedstrijden is dat de regel "4 gaten in 2 wedstrijden", met de aantallen die de tabel telt, naar `/beheer/wedstrijden/kwaliteit` (#1304).
- **Waarom:** de startpagina telt al wat te doen is, en een tweede teller zou ze dubbel houden.
- **Alternatieven:** een overzicht dat alle gaten telt.
- **Tot dan:** zolang de lijsten van spelers en clubs niet verhuisd waren, leidde `/beheer/kwaliteit` nog naar die lijsten, met een korte pagina zonder tellers; #1306 haalde de pagina weg.

## De oude adressen onder `/beheer/kwaliteit` krijgen geen doorverwijzing

- **Datum:** 16 november 2026
- **Besluit:** een adres dat verhuist, krijgt geen doorverwijzing, en de bestaande doorverwijzingen van de oude werklijsten (`/beheer/kwaliteit/<seizoen>/zonder-doelpunten` en de drie andere in `next.config.ts`) zijn weg (#1303, #1304).
- **Waarom:** het beheer is privé en niet geïndexeerd, en een link die ergens in een mail of notitie staat, is zo te herstellen.
- **Alternatieven:** tijdelijke doorverwijzingen naar de nieuwe adressen; ze moeten bij elke verhuizing worden bijgehouden.

## De kaarten van de kwaliteitspagina's hebben het warme vlak

- **Datum:** 16 november 2026
- **Besluit:** de kaarten op de kwaliteitspagina's hebben `surface="warm"`, zodat ze tussen de rest van het beheer opvallen (#1303, #1304).
  De tabellen houden hun bijschrift, hun kopcellen en hun namen voor een schermlezer.
- **Waarom:** het zijn de plekken waar de redactie werk vindt.
- **Alternatieven:** het gewone witte vlak.
- **Later:** de kaarten op de kwaliteitspagina's zijn sinds 17 november 2026 weer wit (#1347); zie _De kaarten van de kwaliteitspagina's zijn wit_.

## Clubnamen heet voortaan Clubs

- **Datum:** 16 november 2026
- **Besluit:** Clubnamen heet Clubs, in de balk, op de startpagina en in het adres (`/beheer/clubs`), omdat het onderwerp nu ook het land van een club heeft (#1303).
  De hernoeming gebeurde in #1306.
- **Waarom:** de naam dekt anders niet wat er staat.
- **Alternatieven:** de naam houden.

## De adressen van de kwaliteit staan onder hun onderwerp, in `src/beheer`

- **Datum:** 16 november 2026
- **Besluit:** de adressen van de lijsten staan onder het onderwerp, als constanten in `src/beheer`, en een vaste naam overlapt geen dynamisch deel van hetzelfde niveau (#1303).
  De wedstrijden (#1304): `matchQualityPath` is `/beheer/wedstrijden/kwaliteit`, met `/beheer/wedstrijden/kwaliteit/<seizoen>` (`seasonTablePath`) en `/beheer/wedstrijden/kwaliteit/formaties` (`unusualFormationsPath`).
  `kwaliteit` staat naast `nieuw` en `[id]` onder `/beheer/wedstrijden`, en `formaties` naast `[seizoen]`: een seizoen is `2005-06` en een vaste naam wint in Next.js, dus ze botsen niet.
  `qualityPath` (`/beheer/kwaliteit`) bestond tot #1306 voor de lijsten die nog niet verhuisd waren, en is weg.
- **Waarom:** Next.js haalt anders adressen door elkaar, en de balk markeert Wedstrijden bij elke pagina eronder, zonder uitzondering in `screens.ts`.
- **Alternatieven:** `/beheer/kwaliteit` laten bestaan voor de wedstrijden (dat blijft het onderdeel Kwaliteit dat we weghalen); `/beheer/wedstrijden/gaten` (de tabel heet bij de redactie Kwaliteit).

## De kwaliteit van spelers en personen staat onder Spelers

- **Datum:** 16 november 2026
- **Besluit:** de tabel van de personen, de snelle lijst van linie en land, de namen, de vaste plaatsen met de quiz en de verschillen in spelerscijfers en spelersgegevens staan onder `/beheer/spelers/kwaliteit` (#1305).
  `playerQualityPath` in `src/beheer/quality.ts` is het begin; `personQualityPath` is `.../personen` (met `.../personen/<letter>` en `.../personen/snel`), `namesQualityPath` is `.../namen`, `usualSlotsPath` is `.../plaatsen` (met `.../plaatsen/vragen`).
  De verschillen hebben het seizoen achter de naam van de lijst: `.../spelerscijfers/<seizoen>` (`statDifferencesPath`) en `.../spelersgegevens/<seizoen>` (`fieldDifferencesPath`).
  Boven de lijst van spelers staat een link naar de tabel van de personen, en elke pagina eronder heeft een link terug naar Spelers.
  `/beheer/spelers/kwaliteit` zelf is geen pagina.
  De doorverwijzing van de tabel van de personen naar de snelle lijst (`?lijst=` en `?deel=`) is weg, zoals de andere (#1303).
  De kaart "Te doen" telt de personen met een gat (naar de tabel) en de spelerscijfers en spelersgegevens die op een besluit wachten (naar de pagina van het seizoen met de meeste recente verschillen).
  De kaarten hebben het warme vlak, en niemand krijgt of verliest toegang: de eigenaar en de redacteuren zien de pagina's, een auteur krijgt "niet gevonden".
- **Waarom:** de redactie zoekt een gat bij het onderwerp (#1303).
  De lijsten staan onder `/beheer/spelers/kwaliteit` en niet naast `[id]`, zodat een vaste naam als `personen` of `namen` geen dynamisch deel van het niveau van een speler overlapt.
  Het seizoen staat achter de naam van de lijst, zodat een seizoen en een vaste naam (`snel`, een letter) nooit op één niveau staan.
- **Alternatieven:** `/beheer/spelers/personen` en `/beheer/spelers/namen` zonder `kwaliteit` (dichter bij Spelers, maar naast `[id]` en `nieuw`, en minder duidelijk dat het een lijst met gaten is); het seizoen voor de naam van de lijst, zoals het was.

## De redactie beheert stadions apart van de clubs, en vult het adres in met één klik

- **Datum:** 16 november 2026
- **Besluit:** de redactie beheert de stadions (#1299) op hun eigen schermen, naast die van de clubs.
  - **De schermen:** `/beheer/stadions` is de lijst van de stadions, met de naam van nu, de plaats en in woorden of er coördinaten en een adres zijn, en een link naar een nieuw stadion.
    `/beheer/stadions/stadion/<nummer>` (of `nieuw`) is het scherm van één stadion: plaats, coördinaten, adres en de namen met een begin, met dezelfde regels als de namen van een club (`stadium-form.ts`).
    De lijst van de clubs verhuisde naar `/beheer/stadions/clubs`, en `/beheer/stadions/<club>` houdt de eigen lijst voor de kaart en heeft er de thuisvelden en het Wikidata-nummer van de club bij.
    Een thuisveld kiest een bestaand stadion; een nieuw stadion maak je eerst op zijn eigen scherm.
  - **De markering:** verandert de redacteur de plaats of de coördinaten, dan wordt de bron `manual` en laat de import ze staan.
    "Terug naar Wikidata" (alleen bij een stadion met een nummer van Wikidata en een plaats van de redactie) leegt plaats, coördinaten en bron, en zet bij de clubs die er spelen weer klaar dat de import ze leest.
    Spelen er alleen clubs waarvan de redactie de thuisvelden zette, dan leest de import niets en zegt het scherm dat.
  - **De thuisvelden:** slaat de redactie de thuisvelden van een club op, dan wordt `home_grounds_source` van de club `manual`, zodat de import ze niet meer vervangt (#1298).
    Een Wikidata-nummer bij een club zetten, wijzigen of weghalen maakt de momenten leeg waarop de import de club las, zodat de volgende import zijn item en thuisvelden opnieuw leest.
  - **Het adres:** de knop "Vul het adres in vanaf de coördinaten" vraagt de Locatieserver van PDOK om het dichtstbijzijnde adres bij de coördinaten van het formulier, en zet straat met huisnummer, postcode en plaats als voorstel in de velden.
    Het voorstel is pas bewaard als de redacteur opslaat.
    De knop is uit, met een zin die zegt waarom, zonder beide coördinaten of buiten een vak rond Nederland; de server controleert dat opnieuw.
  - **De uitzondering op "geen verzoeken aan derden":** die regel gaat over de browser van een bezoeker, en dat blijft zo.
    Het verzoek aan PDOK doet de server, voor een redacteur in het beheer (`src/beheer/pdok.ts`), nooit de browser en nooit voor een bezoeker.
    Het gaat naar één vast adres (`https://api.pdok.nl/bzk/locatieserver/search/v3_1/reverse`), met alleen de twee coördinaten, zonder cookies, met een time-out van 5 seconden en zonder een doorverwijzing te volgen.
    Het antwoord is invoer van buiten: het moet de verwachte vorm hebben (`zod`), een postcode van vier cijfers en twee letters, tekst zonder stuurtekens en van redelijke lengte, en het adres mag niet verder dan 2 kilometer liggen.
    Anders zegt het scherm dat PDOK geen bruikbaar antwoord gaf, en de redacteur vult het adres met de hand in.
    Er is geen nieuwe omgevingsvariabele: het adres staat vast in de code.
  - **Het logboek:** `ground.create` en `ground.edit` met het nummer van het stadion en in `detail` welke delen veranderden, `ground-name.save` en `home-ground.save` met aantallen, nooit de tekst van een toelichting.
    Een Wikidata-nummer bij een club schrijft `club.edit`.
    Opslaan en logboek zijn één transactie, en de rij van het stadion of van de club is vergrendeld, zodat twee redacteuren die tegelijk opslaan hun regels niet mengen.
- **Waarom:** een adres opzoeken kost de redacteur zo één klik, en PDOK is de dienst van de overheid voor adressen in Nederland.
  Wikidata heeft het adres van de stadions van onze tegenstanders bijna nooit (zie _Stadions worden een eigen gegeven_ in `hosting-en-data.md`).
  Het verzoek doet de server, zodat er niets van een bezoeker naartoe gaat en de browser van de redacteur geen derde partij bereikt.
- **Nadeel:** PDOK kent alleen adressen in Nederland, dus voor een stadion in het buitenland vult de redacteur het adres zelf in.
  Het dichtstbijzijnde adres bij het midden van een stadion is niet altijd de ingang.
- **Alternatieven:** Nominatim van OpenStreetMap, dat ook buiten Nederland werkt maar niet door de overheid wordt beheerd; het verzoek in de browser van de redacteur (dan bereikt de browser een derde partij); geen knop; thuisvelden met een nieuw stadion in dezelfde regel (meer formulier voor weinig winst).

## Elke geplande wedstrijd heeft een pagina op het gewone adres, de Voorbeschouwing

- **Datum:** 16 november 2026
- **Besluit:** elke wedstrijd met de status `scheduled` en een club heeft een pagina op `/wedstrijden/<seizoen>/<datum>-<club>`, ook zonder verslag (#1316).
  Een wedstrijd met een andere status houdt de regels van _De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt_.
  Een geplande wedstrijd zonder club heeft geen pagina.
  - **Tot de aftrap** is de pagina de Voorbeschouwing (`phaseOf` is `upcoming`): `noindex`, niet in de sitemap, en een beschrijving die niets over een uitslag zegt.
    Programma en de kaart Wedstrijden op de homepage linken ernaar met "Voorbeschouwing", als laatste regel van de wedstrijd.
    Vanaf de aftrap is het adres de pagina van de live wedstrijd en later het verslag, en de delen van de Voorbeschouwing zijn weg.
    Een wedstrijd zonder verslag heeft vanaf de aftrap geen pagina meer, want er is dan niets live te tonen.
    **Later:** zie _De Voorbeschouwing blijft op de pagina tot er uitslaggegevens zijn_ (16 november 2026).
    Dit geldt niet meer.
  - **Een verslag wint:** een geplande wedstrijd die al een verslag heeft, toont altijd het verslag, ook vóór de aftrap (de opstelling), en de lijsten linken er met "Het verslag" naar.
    De Voorbeschouwing is de pagina van een wedstrijd zonder verslag.
  - **De kop** is `MatchHeader` met fase `upcoming` op de sterke kaart.
    De pil zegt "Voorbeschouwing" (de eigenschap `pill`), de clubs hebben streepjes in plaats van een uitslag, en een verborgen regel zegt "Nog niet gespeeld: <clubs>".
    De feiten zijn de competitie, de ronde, de dag met de aftrap ("Zaterdag 21 november, 20.00 uur", of "aftrap volgt") en het stadion; een onbekend stadion valt weg.
  - **De kaart Nieuws** staat in de brede kolom en toont hoogstens drie koppen die aan de club zijn gekoppeld (`getClubNews`), met "Meer nieuws over <club>" naar het zoeken in het nieuws op de naam van de club.
    Zonder koppen valt de kaart weg.
    De Bron (`WikipediaCredit` met het archief aan) staat in de smalle kolom.
    De kaarten van #1317, #1318 en #1319 komen elk als een eigen cel van de pagina bij.
- **Waarom:** een supporter wil vooraf weten wat hij kan verwachten, en het adres blijft hetzelfde als de wedstrijd begint en later het verslag krijgt.
  Na de aftrap zijn de delen van vóór de wedstrijd niet meer wat de lezer zoekt.
  Een bestaand verslag heeft meer te bieden dan een voorbeschouwing, en de pagina met de opstelling bestond al.
- **Nadeel:** het nieuws zoekt op de naam van de club, en het zoeken in het nieuws kan nog niet filteren op een club (de koppeling `item_clubs`).
- **Alternatieven:** een apart adres voor de voorbeschouwing, dat bij de aftrap doorstuurt; de delen laten staan onder het verslag; de Voorbeschouwing ook voor een wedstrijd met een verslag van vóór de aftrap (dan verdwijnt de opstelling).
- **Later:** vervangt _De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt_ (7 november 2026) waar die zegt dat een wedstrijd zonder verslag geen pagina heeft.
- **Later:** zie _De Voorbeschouwing blijft op de pagina tot er uitslaggegevens zijn_ (16 november 2026): de pagina verdwijnt niet bij de aftrap, en de delen van de Voorbeschouwing blijven staan.
- **Later:** zie _De regel met de clubs is de link naar de pagina van de wedstrijd_ (16 november 2026): de link is de regel met de twee clubs en de uitslag, niet meer een aparte regel met "Het verslag", "Voorbeschouwing" of "Live".
- **Later:** zie _De kaarten in de smalle kolom van een wedstrijdpagina staan in één sectie_ (26 november 2026): de bronvermelding staat vanaf 52 rem in de brede kolom, onder Nieuws.
  De kaarten van de smalle kolom krijgen niet elk een eigen cel, maar staan samen in één `Page.Section`.

## De Voorbeschouwing is gebouwd met onderdelen van het designsysteem en heeft geen invulveld voor de redactie

- **Datum:** 16 november 2026
- **Besluit:** de pagina gebruikt `MatchHeader`, `Card`, `Match`, `MarkRow`, `OutcomeBar`, `NewsItem` en `WikipediaCredit`; een nieuw onderdeel komt er alleen als geen bestaand past (#1315).
  Er is voorlopig geen invulveld voor de redactie, zoals een naam voor een derby of een inleiding.
  Niet op de pagina: "Op deze pagina", `MatchNeighbours`, een kaart Stadion en cijfers van ons eigen seizoen, zoals de schutters van dit seizoen.
- **Waarom:** de pagina blijft klein en komt volledig uit gegevens; de rest van de site doet het zo.
- **Alternatieven:** een veld voor de redactie, dat elke week werk kost.

## De onderlinge wedstrijden van de Voorbeschouwing tellen alleen dezelfde kant, en een eigen doelpunt telt nooit voor onze schutters

- **Datum:** 16 november 2026
- **Besluit:** de onderlinge wedstrijden tellen alleen de wedstrijden op dezelfde kant: voor een uitwedstrijd alleen onze uitwedstrijden tegen de club ("in Groningen"), voor een thuiswedstrijd alleen thuiswedstrijden ("in Heerenveen").
  De cijfers, de laatste vijf, de laatste en de grootste zege en onze schutters volgen dezelfde regel (#1318 en #1319).
  Een doelpunt uit eigen doel telt voor de club die ervan profiteert (`ours` is die club) en staat op naam van een speler van de andere club, zoals `MatchGoal.ownGoal` in `Match` al doet.
  Onze schutters tellen een eigen doelpunt nooit mee: niet dat van een tegenstander, want dat is geen doelpunt van een speler van ons, en niet dat van een speler van ons, want dat telt voor de tegenstander.
  Dezelfde regel geldt voor elke koppeling van schutters van de tegenstander met onze spelers die later komt.
- **Waarom:** een stadion en een publiek horen bij één kant.
  Een eigen doelpunt in een uitwedstrijd tegen FC Groningen is opgeslagen als `ours = 0, own_goal = 1`, en is geen doelpunt van de club door een eigen speler.
  We kennen nog geen stadion per wedstrijd als eigen gegeven, dus "daar" betekent alle uitwedstrijden tegen die club, ook die in een ander stadion of onder een andere sponsornaam.
- **Alternatieven:** alle wedstrijden tegen de club, wat een uitwedstrijd en een thuiswedstrijd door elkaar telt; een eigen doelpunt meetellen voor de speler die hem maakte.

## De Voorbeschouwing toont het stuk van de stand tussen de twee clubs en de vorm van allebei

- **Datum:** 16 november 2026
- **Besluit:** de kaart Stand toont het stuk van de competitiestand van de ene club tot de andere, met beide rijen gemarkeerd.
  Staan er hoogstens drie clubs tussen, dan staat het hele stuk erin.
  Staan er meer tussen, dan krijgt elke club zijn buur erboven en eronder, en één rij zegt hoeveel clubs er tussen staan.
  Onder de tabel staat één zin over het verschil vanuit ons gezien, met de link "De hele stand".
  De kaart is er alleen voor een competitiewedstrijd waarvan beide clubs in de stand staan.
  De kaart Vorm heeft één regel per club met de laatste vijf competitiewedstrijden van het seizoen, de oudste eerst, zonder terugval op het seizoen ervoor.
  Een deel zonder gegevens valt weg zonder zin (#1317).
- **Waarom:** de stand tussen twee clubs zegt meer dan de hele tabel, en de vorm zegt hoe elke club het nu doet.
  De gemarkeerde rij staat op de sterke achtergrond, niet vet (vet is voor het kerncijfer, zie `base/table.css`), met een balk aan het begin van de rij en een tekst voor een schermlezer, zodat kleur niet het enige onderscheid is.
  `DataTable` heeft daarvoor `highlight` gekregen, en een rij voor een onderbreking kan met `display` zeggen wat hij verbergt.
- **Alternatieven:** de hele stand tonen, wat op een telefoon te lang is; `StandingsTable` uitbreiden, dat alleen onze eigen rij markeert en geen doelsaldo heeft.

## De Voorbeschouwing toont de onderlinge wedstrijden in een kaart die de plaats van het veld noemt

- **Datum:** 16 november 2026
- **Besluit:** de kaart Onderling telt elke gespeelde wedstrijd met een uitslag tegen de club op dezelfde kant als de komende wedstrijd, in elke competitie, en toont de aantallen, de balk, de laatste vijf als `Match`, de laatste en de grootste zege en twee links (#1318).
  De grootste zege is die met het grootste doelsaldo, dan die met de meeste doelpunten van ons, dan de nieuwste.
  Een zege met een gelijke stand na strafschoppen telt in de aantallen, maar is nooit de grootste zege.
  De koppen noemen de plaats van het stadion van de wedstrijd ("Onderling in Groningen"), uit `stadiums.place`; zonder plaats staat er "bij FC Groningen".
  Voor een thuiswedstrijd staat er altijd "in Heerenveen".
  Voor een club die we op die kant nog niet troffen, valt de kaart weg.
- **Waarom:** de plaats hoort bij het veld waar we spelen, en dat is wat een supporter bedoelt met "daar".
  De aantallen volgen `resultOf`, zoals de pagina van de tegenstander.
- **Alternatieven:** de plaats uit de naam van de club halen, wat voor "FC Groningen" werkt maar niet voor "sc Cambuur"; de balk als kop van de kaart.
- **Later:** zie _De laatste wedstrijden van de kaart Onderling staan als rij met W, G en V boven de lijst_ (19 november 2026): de kop "De laatste vijf daar" is een rij geworden.

## De Voorbeschouwing toont onze schutters op de kant waar we spelen, met de selectie van nu apart

- **Datum:** 16 november 2026
- **Besluit:** de kaart Onze schutters telt de doelpunten van ons in de gespeelde wedstrijden tegen de club op dezelfde kant als de komende wedstrijd, in elke competitie (#1319).
  Een doelpunt uit eigen doel telt nooit mee, aan geen van beide kanten (zie _De onderlinge wedstrijden van de Voorbeschouwing tellen alleen dezelfde kant_).
  Een doelpunt telt per persoon als de schutter er een heeft, en anders per naam zoals de bron hem schrijft; `keyOf` bepaalt dat, zoals bij de topscorers.
  Bovenaan staat de doos "Uit de selectie van nu": de personen uit `players` met `in_squad` van dit seizoen die daar scoorden, allemaal.
  Daaronder staat "Het vaakst": de eerste vijf op aantal doelpunten, dan het nieuwste laatste doelpunt, dan de naam van A tot Z.
  De tabellen hebben de kolommen Speler, Laatst (het jaar) en Goals; de naam is een link als de persoon een pagina heeft.
  De kop noemt de plaats zoals de kaart Onderling: "in Groningen" uit `stadiums.place`, anders "bij <club>", en "in Heerenveen" bij een thuiswedstrijd.
  Heeft de club op die kant geen doelpunt van ons gezien, dan valt de kaart weg.
- **Waarom:** een supporter wil weten wie daar al scoorde, en wie van hen nog bij ons speelt.
  De selectie komt uit de gegevens die er al zijn, zodat de kaart niets hoeft te onthouden.
- **Alternatieven:** een naam zonder persoon aan een persoon koppelen, wat een gok is (een speler kan dan op twee regels staan); alleen de selectie tonen, wat een kaart zonder inhoud geeft als niemand er nog is.

## De site toont de naam van het stadion zoals hij op de dag van de wedstrijd was

- **Datum:** 16 november 2026
- **Besluit:** een wedstrijd met een stadion toont de naam die dat stadion op de dag van de wedstrijd had, en de redactie kiest het stadion van een wedstrijd (#1301, zie _Stadions worden een eigen gegeven_ in `hosting-en-data.md`).
  - **De naam:** een wedstrijd met een `stadium_id` toont de laatste naam die het stadion op die dag al had (`stadiumOnTheDay`); een wedstrijd zonder koppeling toont de tekst van de bron, zoals eerder.
    Dat geldt voor `Match`, de pagina van een wedstrijd en Zoeken in wedstrijden; er is geen tweede plek voor het stadion.
  - **De kaart:** de kaart Stadion of Stadions op de pagina van een club toont zijn thuisvelden, elk met de namen die het stadion had terwijl de club er speelde (`listClubStadiumLines`).
    Een naam die begon voordat de club kwam, telt niet apart, en een naam die begon nadat de club vertrok, ontbreekt.
    De tekst van de periodes en de toelichting onder een naam zijn die van de eigen lijst die eraan voorafging.
    Een club zonder thuisvelden houdt de namen uit zijn wedstrijden.
  - **Het formulier:** het formulier van een wedstrijd heeft onder Gegevens, naast de tekst, een keuzelijst "Stadion uit de lijst" met alle stadions (de naam van nu en de plaats).
    Een gekozen stadion (een dat afwijkt van wat de tekst, de dag en de thuisclub geven) bepaalt de naam op de site en blijft bij een volgende opslag, de import en het terugzetten van andere delen staan; zo krijgt een finale op een neutraal veld een stadion dat bij geen van beide clubs hoort.
    "Uit de tekst" laat het stadion volgen uit de tekst, de dag en de thuisclub, zoals de import dat doet; een koppeling die de import maakte staat daar ook, en wordt pas een keuze als de redacteur een ander stadion kiest.
    Een keuze telt als een wijziging van de gegevens: ze komt in het logboek als "gekoppeld stadion" en in de snapshot, en terugzetten zet het stadion terug.
  - **De thuisvelden van sc Heerenveen:** de tabel `club_home_grounds` heeft er rijen voor met een leeg `club_id`, maar het scherm van een club kan ze niet tonen, want sc Heerenveen is geen club in `clubs`.
    Ze blijven zoals `seedStadiums` ze zette; de wedstrijden van sc Heerenveen volgen uit de namen van zijn twee stadions, en een ander stadion voor een wedstrijd kies je in het formulier van de wedstrijd.
    Een scherm voor die reeks is een eigen issue.
  - **De tabel:** `club_stadiums`, zijn scherm met een eigen lijst en zijn functies zijn weg (zie _De tabel `club_stadiums` gaat weg, en de naam van de dag komt uit `stadium_names`_ in `hosting-en-data.md`).
    De lijst van de clubs in het beheer heeft nu het filter Thuisvelden in plaats van Eigen lijst, met `?tonen=thuisvelden`.
- **Waarom:** een stadion dat van naam verandert, moet bij een oude wedstrijd de oude naam tonen en bij een nieuwe de nieuwe, en alleen de namen van het stadion kunnen dat zeggen.
  Een keuze in het formulier lost de gevallen op die de tekst niet kan: een neutraal veld, of een tekst die de koppeling niet zeker maakt.
- **Nadeel:** een gekozen stadion en de tekst van de bron kunnen elkaar tegenspreken; het formulier laat ze naast elkaar staan en de redactie ziet het verschil.
  Een naam die de redactie vroeger in een eigen lijst zette, moet nu bij het stadion staan.
- **Alternatieven:** de tekst van de wedstrijd laten bepalen wat de site toont (een oude wedstrijd toont dan de naam van nu, of een spelling van Wikipedia); een vlag "neutraal" op de wedstrijd (zegt minder dan het stadion zelf); de koppeling bij elke opslag opnieuw uit de tekst halen (een gekozen stadion zou verdwijnen).

## De Voorbeschouwing blijft op de pagina tot er uitslaggegevens zijn

- **Datum:** 16 november 2026
- **Besluit:** een wedstrijd die `scheduled` is, geen verslag heeft en een club, heeft de Voorbeschouwing op het gewone adres tot er uitslaggegevens zijn: een verslag, of een status anders dan `scheduled`, die de import zet samen met de uitslag (#1328).
  - **Eén regel:** `getPreviewMatches` in `src/report-data.ts` bepaalt dat, en de pagina, de adressen voor Programma en de kaart Wedstrijden op de homepage (`getPreviewAddresses`) gebruiken hem.
    De sitemap noemt de pagina niet, en de pagina houdt `noindex` en een beschrijving zonder uitslag.
    Er is geen tijd meer in de regel, dus ook de `now` van de functies is weg.
  - **Na de aftrap** zegt de pagina nog "Voorbeschouwing", met de dag en de aftrap in de kop en streepjes in plaats van een uitslag, en de kaarten blijven staan.
    Dat is voorlopig.
  - **Een verslag wint** zoals voorheen, en een wedstrijd die `played` is zonder verslag heeft nog geen pagina.
- **Waarom:** een wedstrijd die net is begonnen of is afgelopen zonder dat de import een uitslag heeft, moet geen "niet gevonden" geven en Programma moet er niet ineens niet meer naar linken.
- **Nadeel:** een lezer die de pagina tijdens de wedstrijd opent, ziet nog "Voorbeschouwing" en de stand van vóór de wedstrijd.
  Een eigen weergave voor die periode volgt later.
- **Alternatieven:** de pagina laten verdwijnen bij de aftrap, zoals #1316 deed; een aparte fase "bezig" zonder verslag.
- **Later:** vervangt _Elke geplande wedstrijd heeft een pagina op het gewone adres, de Voorbeschouwing_ (16 november 2026) waar die zegt dat de pagina tot de aftrap bestaat.

## Een wedstrijd zonder stadion staat in een kolom van zichzelf, en Stadions krijgt een lijst van wat ontbreekt

- **Datum:** 16 november 2026
- **Besluit:** de tabel van de kwaliteit bij Wedstrijden heeft een achtste kolom, Stadion (letter S), en onder Stadions staat de lijst `/beheer/stadions/kwaliteit` van wat de stadions en de clubs missen (#1307, onderdeel van #1303).
  - **De kolom:** een gespeelde wedstrijd zonder `stadium_id` heeft een `?` in Stadion, met een link naar het deel Gegevens van de wedstrijd, waar de keuzelijst Stadion staat (#1301).
    Het is dus ook een wedstrijd waarvan de bron een stadionnaam heeft, als geen stadion die naam zeker is.
    Een wedstrijd waarvan de redactie het stadion koos heeft een `stadium_id` en staat er niet in.
    Een neutraal veld, een thuisclub zonder thuisveld en een thuisveld dat nog niet begon staan er altijd in, want de import laat die wedstrijden bewust leeg (#1293); alleen de redactie kan er een stadion bij kiezen.
    De kolom is een kolom van het formulier: "Opslaan en volgende" gaat door met de volgende wedstrijd zonder stadion.
  - **Gegevens:** de kolom Gegevens telt alleen nog het aantal toeschouwers en de scheidsrechter.
    Het stadion telde er eerst als gat in mee, ook als een naam zonder koppeling een tweede gat was; dat staat nu op één plek.
  - **De lijst:** onder Stadions, met een link "Wat ontbreekt" in de balk, vier warme kaarten met elk een lijst van links: stadions zonder Wikidata-nummer, zonder coördinaten, zonder adres (straat en postcode) en clubs zonder thuisveld.
    Een club mist een thuisveld als hij thuis speelde tegen ons en geen thuisveld heeft, of als zijn eerste thuisveld begon na zijn eerste thuiswedstrijd (`readStadiumGaps`); de thuisvelden van sc Heerenveen hebben geen club en tellen niet.
    Een stadion zonder plaats staat er niet bij, want de plaats is geen vraag van de redactie maar volgt uit Wikidata of het scherm van het stadion.
  - **Het adres:** `/beheer/stadions/kwaliteit` staat naast `clubs` en `stadion`, de andere vaste namen op dat niveau, naast het deel van een club; er is geen club met het adresdeel `kwaliteit`.
  - **Te doen:** de kaart op de startpagina heeft één regel voor de lijst: "N gaten bij stadions en clubs".
- **Waarom:** de stadions-reeks heeft zelf geen werklijst, en een wedstrijd die niet aan een stadion te koppelen is, moet ergens te vinden zijn, bij de rest van de wedstrijden.
  De redactie zoekt een gat bij het onderwerp (zie _De kwaliteit van wedstrijden staat onder Wedstrijden, en elk onderwerp krijgt zijn eigen kwaliteitslijst_).
- **Nadeel:** met acht kolommen is de tabel op een telefoon smal.
  De controle van `e2e/admin-phone.spec.ts` kijkt of de pagina niet breder wordt dan het scherm.
- **Alternatieven:** het stadion in Gegevens laten tellen, zoals eerst (de tabel blijft op zeven kolommen, maar een gat in het stadion valt weg tussen toeschouwers en scheidsrechter); een lijst van wedstrijden zonder stadion onder Stadions (een plek meer om te zoeken, naast de tabel van de seizoenen).
- **Later:** vervangt de regel in _Een naam van een stadion is niet uniek, en een wedstrijd wordt gekoppeld met naam, dag en thuisclub_ (`hosting-en-data.md`) dat de wedstrijd zonder stadion als gat in Gegevens staat.

## De clubs staan onder `/beheer/clubs`, met de clubs zonder land eronder, en Kwaliteit is uit de balk

- **Datum:** 16 november 2026
- **Besluit:** Clubnamen heet Clubs en staat op `/beheer/clubs`, met de pagina's per club op `/beheer/clubs/<club>` (#1306).
  De lijst van clubs zonder land staat op `/beheer/clubs/kwaliteit` (`clubCountryListPath` in `club-country.ts`), met een link bovenaan de lijst van clubs, en de kaart "Te doen" heeft de regel "3 clubs zonder land" naar die lijst.
  `kwaliteit` is een vaste naam naast het dynamische deel van een club, en een vaste naam wint in Next.js.
  De kaarten van die lijst hebben het warme vlak.
  Het scherm Kwaliteit is weg uit de balk (`screens.ts`) en de tegels van de startpagina, `/beheer/kwaliteit` en `src/app/beheer/kwaliteit` bestaan niet meer, en `qualityPath` is weg.
  De gedeelde tabelhulp `gap-table.tsx` verhuisde van die map naar `src/app/beheer`.
  De oude adressen `/beheer/kwaliteit`, `/beheer/kwaliteit/clubs/land` en `/beheer/clubnamen` (met de pagina's van een club) geven "niet gevonden", zonder doorverwijzing, zoals de andere (#1303).
  De rollen blijven: de eigenaar en de redacteuren zien de pagina's, een auteur krijgt "niet gevonden".
- **Waarom:** de redactie zoekt het land van een club bij de clubs, en met de laatste lijst verhuisd heeft Kwaliteit geen reden meer (#1303).
- **Alternatieven:** `/beheer/clubs/land` (een club die zo heet botst dan met zijn eigen adres; `kwaliteit` heet geen club, en het is de naam die Stadions en Wedstrijden ook gebruiken); een doorverwijzing van `/beheer/clubnamen` (zie _De oude adressen onder `/beheer/kwaliteit` krijgen geen doorverwijzing_).

## Een gat dat niemand kan vullen is te markeren als niet beschikbaar

- **Datum:** 16 november 2026
- **Besluit:** de redactie markeert een gat in de tabel van de personen als "niet beschikbaar", en het gat gaat dan uit de tabel (#1308).
  - **Wat:** de markering hoort bij één gat van één persoon, niet bij de persoon: een persoon zonder Wikipedia-pagina kan een geboortedatum hebben.
    Alleen Wikipedia en Geboren kunnen worden gemarkeerd.
    Land en linie kiest de redactie altijd, en een ontbrekende voornaam is een gat om te vullen.
  - **Het formulier:** het deel Naam en het deel Leven van het formulier van een persoon hebben onder het lege veld een vakje "Niet beschikbaar", in een groep met de vraag als kop ("Wikipedia-pagina: niet te vinden?"), zodat een schermlezer zegt bij welk veld het hoort.
    Aanvinken bewaart de markering met de dag van vandaag, uitzetten haalt haar weg.
    Het vakje staat er alleen bij een veld dat leeg was toen het formulier openging, en een deel dat niet op de pagina staat, laat zijn markering staan.
    Vult de redacteur het veld in dezelfde keer in, dan gaat de markering weg.
  - **De tabel en de kaart Te doen:** `readPersonGaps` telt een gemarkeerd gat niet mee, dus het teken `?` is weg en de aantallen per letter, de regel op de startpagina en "Opslaan en volgende" kloppen.
    De tabel negeert een markering ook als het veld al een waarde heeft.
  - **De kaart Niet beschikbaar:** onder de tabel van de personen, warm, met voor elke markering de persoon (een link naar zijn formulier), het veld en de dag van de laatste controle.
    Elke rij heeft "Nog steeds niet beschikbaar" (de dag wordt vandaag) en "Markering weghalen", met een naam voor een schermlezer die het veld en de persoon noemt.
    Zonder markeringen staat de kaart er niet.
    Na een knop zegt een melding bovenaan wat er gebeurde.
  - **De dag:** "laatst gecontroleerd" is de dag waarop het vakje werd aangevinkt, of waarop de knop werd gebruikt.
    Niets verloopt vanzelf.
  - **Het logboek:** zetten, vernieuwen en weghalen staan met de redacteur in `audit_log` als `gap.mark`, `gap.renew` en `gap.unmark`.
    Een vakje dat een markering zet of weghaalt, schrijft zijn eigen regel, en `person.edit` alleen voor wat er verder veranderde.
  - **Een feit dat er komt:** de import haalt de markering weg als hij de geboortedatum vindt (`clearFilledMarks` in `finish` van `import-person-data.ts`) en schrijft `gap.unmark` zonder account, met een regel in zijn logboek.
    De redactie doet het als ze het veld met de hand vult in het formulier van een persoon.
    Het formulier van een speler en de beslissing over een verschil met de import (`player_field_differences`) halen een markering niet weg: de tabel en de kaart negeren een markering op een gevuld veld, dus er verandert niets voor wie kijkt.
    Voeg je twee personen samen, dan gaan de markeringen van de persoon die verdwijnt mee weg.
  - **Wie:** alleen de eigenaar en de redacteuren zien en wijzigen de markeringen, een auteur krijgt "niet gevonden".
- **Waarom:** een gat dat niemand kan vullen houdt de tabel voor altijd vol, en dan ziet de redactie niet meer wat te doen is.
  Een markering mag een feit nooit verbergen dat er intussen is.
- **Nadeel:** een markering die niemand terugziet, blijft staan; daarom staat ze in een kaart met de dag van de laatste controle, en bepaalt de redactie zelf wanneer ze nog eens kijkt.
- **Alternatieven:** een markering per persoon (verbergt alle gaten tegelijk); elk veld te markeren; een markering die na een jaar vanzelf terugkomt in de tabel; ook auteurs laten markeren.

## Ook de pagina van een club en de eerdere ontmoetingen van een Voorbeschouwing linken naar de wedstrijd

- **Datum:** 16 november 2026
- **Besluit:** de lijst met wedstrijden op de pagina van een club in Tegenstanders en de eerdere ontmoetingen op de pagina van een Voorbeschouwing hebben de regel met de twee clubs als link naar de pagina van de wedstrijd, als die er is (#1332).
  `getMatchPages` in `report-data.ts` geeft die pagina's voor een lijst die over seizoenen loopt, met één sleutel per wedstrijd: het seizoen, de competitie en de ronde (`matchPageKey` in `match-pages.ts`).
  Het leest elk seizoen één keer, uit dezelfde bewaarde lezingen als de lijsten van één seizoen, en gebruikt `getReportAddresses`, `getPreviewAddresses` en `getLiveReports`, dus er is geen tweede regel voor welke wedstrijd een pagina heeft: `getPreviewMatches` blijft die ene regel.
  De pagina van een club vraagt alleen de wedstrijden van de pagina die je ziet, en een seizoen dat niet te lezen is, staat zonder links in de lijst en in het log.
- **Waarom:** dezelfde regel ziet er overal hetzelfde uit en doet overal hetzelfde.
- **Alternatieven:** alleen de plekken die nu al een link hebben; een eigen lezing per wedstrijd (dubbel werk naast de lijsten van een seizoen).

## De schakelaar en de seizoenskiezer zijn altijd klein

- **Datum:** 16 november 2026
- **Besluit:** op de site staan de schakelaar van de competitie en de seizoenskiezer altijd in de kleine maat (36 pixels, tekst van Meta), op elke breedte (#1323, #1324).
  Het designsysteem levert de kleine maat en de strakke stap (zie _De keuzes van de schakelaar zijn zo breed als hun tekst_ en _Een strakke stap op een smalle plek_ in `designsysteem.md`); de pagina's gaan hem gebruiken in #1324.
- **Waarom:** naast de kop zijn twee bedieningselementen van 44 pixels te opvallend, en de kleine maat is bedoeld voor een kiezer of een schakelaar in een werkbalk (zie _Knoppen en velden hebben een kleine maat van 36 pixels naast de standaardmaat_).
- **Alternatieven:** de kleine maat alleen vanaf 52 rem (twee maten voor dezelfde bediening).

## De werkbalk staat naast de kop, boven de tweede kolom

- **Datum:** 16 november 2026
- **Besluit:** vanaf 52 rem staat de werkbalk van elke openbare pagina in de tweede kolom, in de rij van het kopblok, met zijn bovenkant op de hoogte van de bovenkant van de paginanaam (#1324).
  Het kopblok is de paginanaam met de meta eronder, in de eerste kolom.
  Dat geldt voor elke pagina met een werkbalk, ook als de inhoud eronder over beide kolommen loopt, zoals Cijfers van wedstrijden en een club in Tegenstanders zonder zijkaart.
  Onder 52 rem verandert niets: kop, werkbalk en inhoud staan elk op een eigen rij, in die volgorde.
  `pageAreas` zet de rij `head toolbar` in plaats van twee rijen, en de pagina's met eigen rijen (Cijfers van wedstrijden) doen hetzelfde.
  De volgorde in de bron blijft de kop vóór de werkbalk, dus een schermlezer en de tab-toets komen de kop eerst tegen.
- **Besluit:** de meta staat onder de naam, nooit ernaast.
  Op de pagina van een speler gaat `Page.Title` met de feiten ernaast weg: de feiten (`PlayerFacts`) staan op elke breedte onder de naam, in de gewone tekstgrootte van de pagina en niet in de kleinere maat van metatekst.
  De terugkeerlink van die pagina staat in een gebied van zijn eigen (`back`, `Page.Back`): een regel over de hele breedte boven het kopblok, en op een telefoon nog boven de naam, op dezelfde afstand als eerst.
- **Besluit:** de seizoenskiezer en de schakelaar blijven in de werkbalk en staan op elke breedte in de kleine maat, op de zeven pagina's met een werkbalk.
  `CompetitionLinks` geeft de schakelaar de kleine maat en laat `compact` weg: de strakke stap komt van de plek (zie _Een strakke stap op een smalle plek_ in `designsysteem.md`).
  `SeasonPicker` heeft daarvoor een eigenschap `size`.
- **Besluit:** het beheer verandert niet.
  De 17 werkbalken daar houden hun eigen rij onder de kop (`apps/site/src/beheer/areas.ts`).
- **Waarom:** een eigen rij voor de werkbalk drukt de inhoud naar beneden, en met de bediening in de tweede kolom staat ze altijd op dezelfde plek, ook op pagina's zonder zijkolom.
  Met de bovenkant op de bovenkant van de naam blijft de werkbalk op één plek staan, ook als de naam op twee regels staat.
  Naast de naam wordt het kopblok breder dan zijn kolom, en op die plek staat de werkbalk.
  De werkbalk van het beheer heeft knoppen om op te slaan, een zoekveld en filters, en gaat over de volle breedte.
- **Alternatieven:** de werkbalk onder de kop houden; de kiezer naast de kop in de hoofdkolom (de tweede kolom blijft dan soms leeg); een terugvalrij onder de kop als de werkbalk niet past (de bedieningselementen stapelen en worden strakker); de werkbalk gecentreerd of op de onderkant van de naam; de feiten naast de naam laten op een breed scherm; hetzelfde raster in het beheer.
- **Later:** vervangt de regel uit _De openbare pagina's gebruiken het raster met benoemde gebieden_ (12 november 2026) dat de werkbalk onder de kop staat, en vult _De schakelaar en de seizoenskiezer zijn altijd klein_ (16 november 2026) aan: de pagina's gebruiken de kleine maat nu.

## De redactie voegt twee clubs samen op een pagina onder Beheer

- **Datum:** 17 november 2026
- **Besluit:** onder Beheer, bij de clubs, staat een pagina "Clubs samenvoegen" (`/beheer/clubs/samenvoegen?club=<nummer>&met=<nummer>&blijft=<nummer>`, #1345), alleen voor de eigenaar en de redacteuren.
  Het formulier van een club en de lijst van clubs leiden ernaartoe.
  De pagina toont de twee clubs naast elkaar, welke blijft en waarom, en wat er verhuist in aantallen; er verandert niets voor de knop wordt ingedrukt.
  Standaard blijft de club met het Wikidata-nummer, anders de club met het artikel, anders die met de meeste wedstrijden, anders de oudste: de regels van `repairClubs`, in `defaultKeptClub` (`@fansite/db/club-merge`).
  Hebben beide clubs een Wikidata-nummer, dan zijn het twee clubs en kan de pagina ze niet samenvoegen.
  Alles in het adres is invoer: twee keer dezelfde club, een club die niet bestaat of twee nummers geeft een zin die zegt dat samenvoegen niet kan, en geen knop.
- **Besluit:** de redacteur kan "De blijvende naam heet sinds seizoen" invullen, in de vorm `2002/03`.
  Dan wordt de naam die verdwijnt de eerste naam in `club_name_periods` en begint de blijvende naam in dat seizoen.
  Zonder seizoen blijft het een andere naam zonder jaren.
  Heeft de club die blijft al een eigen lijst, dan komt de naam die verdwijnt voorop en krijgt de eerste regel van die lijst het seizoen als ze geen start had.
  Heeft alleen de club die verdwijnt een lijst, dan gaat die mee, en het seizoen zet de blijvende naam erachter.
  Hebben beide een lijst, dan blijft die van de club die blijft staan en wordt die van de club die verdwijnt niet overgenomen; de naam staat dan wel bij de andere namen, en het logboek zegt het.
- **Besluit:** de samenvoeging staat in `audit_log` als `club.merge`, met de club die blijft in `item_id` en in `detail` beide clubs met hun nummer, adres, Wikidata-nummer en artikel, wat er verhuisde in aantallen, de namen en titels, en het seizoen.
  De oude slug van de club die verdwijnt wordt niet omgeleid, want er zijn nog geen openbare links (zie #33).
  Na de samenvoeging gaat de redacteur terug naar het formulier van de club die bleef, met een bericht.
- **Besluit:** wat een club bij zijn naam noemt, volgt de naam van de club die blijft: `item_clubs`, `standings` en `league_results` hebben geen clubnummer maar de naam, en de rijen van de club die verdwijnt krijgen de naam van de club die blijft.
  Een rij die beide clubs al hadden (een kop, een seizoen in de stand, een uitslag), blijft één keer staan.
  Na "Dordrecht '90" in "FC Dordrecht" staat in de stand en de uitslagen van oude seizoenen dus "FC Dordrecht".
- **Besluit:** een thuisstadion van de club die verdwijnt gaat mee als de club die blijft het stadion nog niet heeft en het een plaats in de reeks kan krijgen.
  Een stadion dat de club die blijft al heeft, blijft één keer staan.
  Een stadion zonder start dat na het eerste komt, mag volgens de controle van `club_home_grounds` niet, en blijft achter; de pagina en het logboek noemen het.
- **Besluit:** na het samenvoegen staan de thuisstadions van de club die blijft op volgorde van hun start (17 november 2026, #1351).
  Een stadion zonder start blijft vooraan staan, en bij dezelfde start gaan de stadions van de club die blijft voor.
  Een stadion van de club die verdwijnt komt dus niet meer achteraan, maar op zijn plaats in de tijd.
  De redacteur hoeft de volgorde niet na te lopen.
  Alternatieven: achteraan laten staan en de redacteur de volgorde laten nalopen (de reeks kan dan tijdelijk niet kloppen); alleen opnieuw nummeren zonder te sorteren (lost niets op).
- **Waarom:** dezelfde club stond twee keer in de database (op acceptatie op 16 november 2026 "VVV" naast "VVV-Venlo" en "Dordrecht '90" naast "FC Dordrecht"), en het Wikidata-nummer is uniek, dus je kunt het niet bij de tweede club invullen.
  De opzet is die van het samenvoegen van personen (#977), en de regels zijn die van de importer.
  Een nummer is een club, zoals de importer ook twee artikelen als twee clubs ziet.
  Een eerdere naam hoort bij zijn jaren, maar niet elke redacteur weet ze, dus het seizoen is vrij.
- **Alternatieven:** altijd de club met een nummer laten blijven, zonder keuze; het nummer van de club die blijft houden en dat van de ander weggooien; de oude slug omleiden; een eigen tabel met samenvoegingen; altijd alleen een andere naam, de jaren later invullen in het formulier van de club.

## De kaart Per competitie toont elke Europese competitie op een eigen regel

- **Datum:** 17 november 2026
- **Besluit:** de kaart Per competitie op Wedstrijden · Cijfers (alle seizoenen) toont elke Europese competitie met een gespeelde wedstrijd op een eigen regel, ook als dat er maar vier zijn, en geen totaalregel Europa.
  De regels heten Champions League, Europacup II, UEFA Cup, Europa League en Intertoto Cup, in die volgorde, na KNVB Beker en voor Johan Cruijff Schaal.
- **Besluit:** het filter Competitie in Zoeken in wedstrijden splitst Europa ook: de zes keuzes zijn er tien, met de waarden `champions-league`, `europacup-ii`, `uefa-cup`, `europa-league` en `intertoto-cup` (`competitionGroups`).
  Elke regel van de kaart linkt naar het filter met zijn competitie gekozen, en het aantal bij de link klopt met de regel.
- **Besluit:** de oude waarde `competitie=europa` in een adres geeft alle vijf de Europese competities (`europeValues` in `match-search.ts`), en een keuze van alle vijf schrijft `searchHref` weer als `competitie=europa`.
  De links die al naar Europa gaan (Europa per land, de koppen onder de keuze Europa op de pagina's met cijfers) vinden dezelfde wedstrijden en houden hun korte adres.
- **Besluit:** de schakelaar Alles, Eredivisie, Play-offs, Beker en Europa, de kaart Europa per land, de pagina's van spelers, tegenstanders en seizoenen en de regel Play-offs blijven zoals ze zijn.
- **Waarom:** Europa per land toont al het geheel van Europa, de kaart groeit maar met vier regels, en een regel Overig Europa verbergt wat een supporter zoekt.
  Zonder gesplitst filter zou een regel naar alle Europese wedstrijden linken en klopt het aantal bij de regel niet.
  Vijf keuzes in de schakelaar passen op een telefoon, een seizoen heeft hoogstens drie Europese competities, en de kaarten die de schakelaar volgt tellen Europa als geheel.
- **Alternatieven:** een totaalregel erbij; regels met weinig wedstrijden samenvoegen; op jaar of op aantal wedstrijden sorteren; UEFA Cup omschrijven als opvolger van de Europa League; alleen de kaart splitsen, met links naar heel Europa; negen keuzes in de schakelaar, wat op een telefoon te veel is en veel teksten ("in Europa") laat herschrijven.

## Wedstrijden heeft geen kaart Laatste wedstrijd meer, en Uitslagen staat bovenaan de tweede kolom

- **Datum:** 17 november 2026
- **Besluit:** Wedstrijden van het lopende seizoen heeft de kaart "Laatste wedstrijd" niet meer (#1348).
  Programma staat in de eerste kolom, en in de tweede kolom staan bovenaan de kaarten met uitslagen, daaronder Stand en daaronder het verloop of de hoofdtrainers.
  Op een smal scherm, en dus in de broncode, is de volgorde Programma, Uitslagen, Stand, het verloop.
  De balk "Op deze pagina:" volgt die volgorde (`matchShortcutsOf`) en heeft geen link "Laatste wedstrijd" meer.
  De kaarten met uitslagen blijven wit en Stand houdt het zachte vlak.
  Een seizoen dat voorbij is, verandert niet.
- **Waarom:** dezelfde wedstrijd stond twee keer op de pagina, op de kaart en bovenaan Uitslagen.
  Nu staan de volgende wedstrijd (bovenaan Programma) en de vorige (bovenaan Uitslagen) naast elkaar bovenaan.
- **Alternatieven:** de kaart houden; Stand bovenaan houden, of eerst op een telefoon.
- **Later:** zie _De laatste wedstrijd staat in een eigen kaart bovenaan Wedstrijden_ (8 november 2026): de kaart is weer weg.

## De kaarten van de kwaliteitspagina's zijn wit

- **Datum:** 17 november 2026
- **Besluit:** de kaarten op de kwaliteitspagina's van wedstrijden, spelers, stadions en clubs in het beheer hebben het gewone witte vlak (#1347).
  De warme kaarten op de openbare pagina's blijven zoals ze zijn.
- **Waarom:** zand was niet de bedoeling, en kaarten in het beheer zijn wit.
- **Alternatieven:** zand houden.
- **Later:** vervangt _De kaarten van de kwaliteitspagina's hebben het warme vlak_ (#1304).

## Elke lijst op de site en in het beheer sorteert, een vaste reeks of ranglijst niet

- **Datum:** 17 november 2026
- **Besluit:** de tabellen van de site en van het beheer die een lijst van vergelijkbare dingen zijn, sorteren op hun kolommen (#1355).
  Een tabel gaat er uit met een reden, en de reden staat als commentaar bij `sortable={false}`.
  - **Sorteren:** de resultaten per hoofdtrainer, de wedstrijden per land van de tegenstander, per soort competitie en per formatie, de scheidsrechters, het aantal toeschouwers per thuiswedstrijd, de plek per seizoen en de competities op de pagina van een tegenstander, de uitslagen per speelronde, de clubtopscorer per seizoen, de dagen sinds onze laatste overwinning en de lijst met tegenstanders.
    In het beheer sorteren de bezoekers per dag, de meest bekeken pagina's, de lijsten met clubs, stadions, clubs met thuisvelden, spelers en wedstrijden, de tabellen met gaten en de vaakste plaats van elke speler.
  - **Niet sorteren:** een ranglijst met `position` (de top 5 en top 10 tegenstanders, de stand en de scorers in de voorbeschouwing), een lijst in twee tabellen (de plek per ronde, en de laatste en eerdere seizoenen per seizoen), een tabel met een `total`-rij of een `gap`-rij (de cijfers van een speler per seizoen, de stand met gaten), een vaste reeks in een eigen volgorde (doelpunten per kwartier, wat er gebeurt na het eerste doelpunt en na de rust, de uitslagen thuis en uit, de uitslagen met punten, de uitkomsten per aantal, de plek van sc Heerenveen per onderdeel, de periodetabel van de bezoekers) en een vergelijking naast elkaar in het beheer (clubs en spelers samenvoegen).
  - **De waarden:** waar de getoonde tekst niet de goede volgorde geeft, heeft de cel een `sortValue`: een stand als "7–5" sorteert op het doelsaldo, "6–3–2" op winst min verlies, een datum op de dag, het getal in `1,71` als getal, en een teken in een tabel met gaten op het getal dat het toont (`?` en `…` zijn leeg).
    Een naam met een voorvoegsel heeft een `sortHeader` met de achternaam zonder voorvoegsel (`textSortName`).
    Het aantal toeschouwers van een wedstrijd die niet gespeeld is of waarvan we het aantal niet kennen, is leeg en staat achteraan.
- **Waarom:** de bezoeker en de redacteur zoeken een uiterste in lijsten van tientallen rijen, en een ranglijst of een vaste reeks heeft zijn volgorde als antwoord.
- **Alternatieven:** alleen de lijsten die erom vroegen; elke tabel, ook een ranglijst (de plaats zou dan niet meer kloppen met de volgorde).
- **Later:** vervangt van _Een tabel sorteert op een kolom met knoppen in de koppen, die er alleen met JavaScript zijn_ (31 oktober 2026) dat alleen de lijst van de tegenstanders sorteert.

## De kaart Wedstrijden op home toont de wedstrijden zoals de pagina Wedstrijden

- **Datum:** 17 november 2026
- **Besluit:** de vorige wedstrijd op home ziet eruit als de bovenste regel van Uitslagen op de pagina Wedstrijden, en de volgende wedstrijd als de bovenste regel van Programma (#1352).
  Dat betekent dezelfde link (naar de pagina van de wedstrijd, of naar de Voorbeschouwing), dezelfde kleine regels en dezelfde weergave van een wedstrijd die live is, uitgesteld of afgelast.
  `MatchLines` tekent ze op beide plaatsen en kiest zelf per wedstrijd of de regel stadion, toeschouwers en scheidsrechter krijgt: een wedstrijd die nog niet is begonnen wel, een die is begonnen niet.
  De competitie op de regel is het enige wat per plek verschilt: de kaart op home houdt haar bij beide wedstrijden, want daar staat geen kop per competitie.
- **Besluit:** de kaart op home houdt haar vorm: het zachte vlak, de kop "Wedstrijden", één lijst met eerst de vorige en dan de volgende wedstrijd, en de link "Alle wedstrijden".
- **Besluit:** de vorige ontmoeting en de vorm van de tegenstander onder de volgende wedstrijd vervallen op home, met `NextMatchExtra`, `getUpcomingDetails` en `findPreviousMeeting` (`@fansite/db/queries`), die er alleen voor waren.
  De kaart Stand noemt het archief van de oude fansite dan niet meer in zijn bronvermelding: dat kwam alleen van de vorige ontmoeting.
  `formOf` en `meetingScoreOf` blijven, want de Voorbeschouwing gebruikt ze.
- **Waarom:** dezelfde wedstrijd zag er op home anders uit dan op de pagina, en de regel met de clubs was op home geen link naar een verslag.
  De pagina is de maat, en één functie voorkomt dat ze weer uit elkaar groeien.
- **Alternatieven:** de vorige ontmoeting en de vorm op home houden, of ook aan Programma toevoegen; alleen de gegevens gelijk doorgeven, zonder gedeelde functie; ook de kaart wit maken.
- **Later:** vervangt de regels van _De kaart Wedstrijden op home toont de vorige ontmoeting, de vorm van de tegenstander en de scheidsrechter_ (9 november 2026).

## Over ons legt uit hoe je de site op het startscherm zet

- **Datum:** 17 november 2026
- **Besluit:** de uitleg staat als tweede kaart in de zijbalk van Over ons, onder de kaart met de gegevens (#1365).
  Het is dezelfde `Card` met het zachte vlak, met de kop "Als app op je startscherm", een zin die zegt waarom en twee korte regels, één voor de iPhone en één voor Android.
  De regel voor Android staat boven die voor de iPhone, en de namen van de knoppen staan in gewone tekst, zonder nadruk.
- **Besluit:** alleen de kaart, geen knop om te installeren.
  Het manifest en de iconen zijn er al, en een installatieknop vraagt JavaScript in de browser dat de site nu niet heeft.
- **Waarom:** zo is supporters met één tik bij het nieuws, zonder nieuw onderdeel of nieuw token, en blijft de kaart klein in de smalle zijbalk.
- **Alternatieven:** een eigen kop in de hoofdkolom, afgewezen omdat het geen onderdeel is van wie we zijn of hoe we werken; alleen de iPhone, afgewezen omdat veel supporters Android hebben; een knop met `beforeinstallprompt`, afgewezen om de reden hierboven.

## Een tabel van de site schrijft nooit zelf een letter voor een kolom van `tableColumns`

- **Datum:** 17 november 2026
- **Besluit:** een tabel van de site neemt een kolom die `tableColumns` heeft uit die lijst, en schrijft er geen eigen `abbreviation` voor (#1369).
  De tabellen met eigen koppen, zoals `Gem.`, de `#` van de plaats en de kolommen van de beheerpagina's, houden hun tekst.
  Een test in `table-column-order.test.ts` zoekt in de code van de site naar zo'n letter.
- **Waarom:** één lijst houdt de tabellen gelijk, zoals het besluit van 2 november 2026 al zei, en met pictogrammen valt een afwijkende letter nog meer op.
- **Later:** vult _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ in `designsysteem.md` (17 november 2026) aan voor de tabellen van de site.

## De tabel Alle spelers begint met minuten, basis, gewisseld en ingevallen

- **Datum:** 17 november 2026
- **Besluit:** de tabel Alle spelers heeft de kolommen minuten, basis, gewisseld, ingevallen, doelpunten, assists, geel en rood, in die volgorde (#1370).
  De kolom gespeeld is weg en gewisseld is nieuw.
  De kolommen staan verder uit elkaar dan eerst, met ongeveer 10 pixels ruimte links van elke cel: meer past niet op een telefoon van 320 pixels breed zonder zijwaarts te scrollen.
- **Waarom:** gespeeld is basis plus ingevallen, en de kolom kost op een telefoon ruimte.
  De volgorde vertelt het verhaal van een wedstrijd: hoe lang, uit de basis, eruit, erin.
  De minuten blijven de sleutelkolom, want de lijst is erop gesorteerd.
- **Alternatieven:** gespeeld houden als eerste kolom, afgewezen omdat het negen kolommen geeft en de tabel op een telefoon breder wordt.
- **Later:** vervangt de kolommen en hun volgorde in _De kaarten Assists, Minuten en Alle spelers lezen alleen de verslagen_ (7 november 2026).

- **Datum:** 17 november 2026
- **Besluit:** gewisseld is een nieuwe kolom, geteld uit `match_substitutions` door `readPlayerReportStats` als `substitutedOff`: de keren dat een speler in een verslag dat `klaar` is uit het veld ging voor een wisselspeler.
  Een speler die in de wedstrijd van een rode kaart af ging, is niet gewisseld, en een speler die eerst inviel en dan werd gewisseld, telt in beide kolommen.
- **Waarom:** de gegevens zijn er al, en ingevallen zonder gewisseld laat de helft van de wissels weg.

## Bij een wachtend verschil in de doelpunten of de toeschouwers kopieert de redactie de tekst voor Wikipedia

- **Datum:** 18 november 2026
- **Besluit:** een verschil dat wacht, waarvan het deel de doelpunten is of de gegevens met een ander aantal toeschouwers, heeft op de pagina van de wedstrijd het veld "Tekst voor Wikipedia" en een knop "Kopieer voor Wikipedia" (#1026).
  De tekst is onze waarde in de opmaak van de wedstrijdbox: `|goals1=` en `|goals2=` met `{{goal|minuut}}`, of `|attendance=` met het getal zonder scheidingsteken.
  Bij de tekst staan een link naar de pagina van het seizoen en de regel dat een verbetering een gepubliceerde bron vraagt, en onze eigen site er geen is.
  De tekst noemt onze site nergens.
- **Besluit:** zonder JavaScript staat dezelfde tekst in een veld dat de redactie zelf selecteert.
  Met JavaScript komt de knop erbij, met een naam die de wedstrijd noemt, en een regel met `role="status"` zegt na het kopiëren dat het gelukt is, of dat de redactie het zelf moet doen.
  De knop doet geen verzoek aan een derde en het beheer bewaart de tekst niet.
- **Besluit:** uitslag, aftrap en de andere gegevens (scheidsrechter, stadion, opmerking) krijgen niets, evenmin als de doelpunten van de oude fansite die niet optellen en een verschil met de oude fansite.
  Een verschil in de gegevens krijgt de tekst alleen als de aantallen toeschouwers verschillen.
- **Waarom:** wie Wikipedia wil verbeteren, doet dat zelf, onder een eigen account en met een gepubliceerde bron (besluit van 10 november 2026, #1024).
  De doelpunten en de toeschouwers zijn de verschillen waar Wikipedia iets aan heeft en die de importer leest.
  #974 liet zien dat ze voorkomen: de kopie van acceptatie van 16 november 2026 heeft twaalf wijzigingen, waarvan elf in de doelpunten.
- **Alternatieven:** een bot of een knop die op Wikipedia schrijft, afgewezen omdat het besluit zegt dat de redactie het zelf doet; alle delen van een wedstrijd, afgewezen omdat de rest zelden voorkomt en een eigen issue is.

## De clubs in Alle tegenstanders tonen de vlag van hun land

- **Datum:** 18 november 2026
- **Besluit:** elke club in de kaart Alle tegenstanders heeft de vlag van haar land (`clubs.country`, #1264) voor haar naam, zoals een speler: `PlayerName` met de clubnaam als naam, en de vlag als versiering in de link.
  De naam van de link blijft de naam van de club, en het land staat achter de link als tekst voor een schermlezer.
  Een club zonder land krijgt geen vlag maar een lege plek van dezelfde breedte, zodat de namen onder elkaar beginnen.
  `listClubRecords` geeft het land als `country` mee, en `null` voor een club zonder land.
- **Waarom:** de vlag laat in één oogopslag zien welke tegenstanders uit het buitenland komen, en de vlaggen en de landen bestaan al.
  De vlag is versiering in de link, zoals bij een speler met een pagina, en het land staat één keer in woorden achter de link, alleen voor een schermlezer: de link heet dan de naam van de club en het land klinkt niet twee keer.
  De tabel sorteert op de naam en de cijfers, dus de vlag schuift niet mee.
- **Alternatieven:** alleen buitenlandse clubs een vlag geven (dan valt een Nederlandse club zonder land samen met een club waarvan we het land niet weten); `CountryName` (dat toont de naam van het land, niet van de club).

## Het bekerkaartje noemt de ronde van de uitschakeling, en viert een gewonnen beker met een tekening

- **Datum:** 18 november 2026
- **Besluit:** onderaan de kaart KNVB Beker op Wedstrijden staat, als de laatste bekerwedstrijd van het seizoen is verloren in een ronde die we kunnen noemen, een regel: `Uitgeschakeld in de achtste finale`, en na een verloren finale `Verloren in de finale`.
  Is de laatste wedstrijd een gewonnen finale, dan staat er onderaan de kaart, in het midden, een tekening van de Denneappel, de beker van de KNVB Beker (`Cup` in het designsysteem), als verrassing voor wie het seizoen opent. De tekening heeft een lichte vulling en geen tekst erbij.
  Gelijkspel na verlenging beslissen de strafschoppen.
  Zolang er een wedstrijd gepland is, bij een ontbrekende uitslag, bij een ronde zonder naam (`Wedstrijd 6` van de oude fansite) en in een seizoen zonder bekerwedstrijd staat er niets (`cupOutcomeOf`).
- **Waarom:** de kaart toont de weg door de beker al, dus een eigen kaart (#404) voegt weinig toe: alleen de regel over de uitschakeling ontbrak.
  De tekening is versiering en voor een schermlezer verborgen; de winst staat ook in de uitslag van de finale zelf.
  Een gewonnen beker verdient een eigen moment, en alleen dan, zodat het een verrassing blijft.
- **Alternatieven:** een eigen kaart met de weg door de beker (#404); de tekening in elk seizoen; een foto of een logo van de KNVB (rechten en een verzoek naar derden).

## De tabel van een groepsfase staat op de kaart van de competitie, onder de wedstrijden

- **Datum:** 18 november 2026
- **Besluit:** de tabel staat op de kaart van de competitie op Wedstrijden, onder de wedstrijden van de groepsfase, en toont de club van de site gemarkeerd.
  Ze gebruikt `StandingsTable` van het designsysteem onder een kop van niveau 3 (`Tabel van groep d`), met de bronvermelding van de pagina en de licentie (CC BY-SA 4.0) eronder (`GroupStageTable`).
  Een competitie zonder groepstabel verandert niet.
  De tabel toont de positie, de club, de gespeelde wedstrijden en de punten, zoals de stand van de competitie; de doelpunten en het doelsaldo staan in de database en niet op de kaart.
- **Waarom:** de bezoeker ziet daar al de wedstrijden van het toernooi, en een tabel eronder legt uit hoe de groep eindigde.
  Eén tabel voor alle standen houdt de koppen, de markering van onze club en de uitleg van de afkortingen gelijk.
- **Alternatieven:** een eigen pagina (te veel voor zes wedstrijden); de wedstrijdpagina (de tabel hoort bij de competitie, niet bij één wedstrijd); een eigen component met alle kolommen (veel breedte voor een kaart die al smal is).

## De kaart Verloop toont de stand bij een doelpunt alleen als hij zeker is

- **Datum:** 19 november 2026
- **Besluit:** `buildMatchPage` geeft elk doelpunt in de kaart Verloop de stand erna, geteld in de volgorde van de klok, doorlopend over de helften en de verlenging, zonder de strafschoppenserie.
  De thuisclub staat eerst, een eigen doelpunt telt voor de andere club, en een strafschop in de wedstrijd telt gewoon.
  De stand staat er alleen als elk doelpunt een minuut en een speler heeft en de doelpunten samen de eindstand halen (na 90 minuten, of na de verlenging).
  Anders heeft geen enkel doelpunt van die wedstrijd een stand.
  Het voorbeeld in het beheer gebruikt dezelfde kaart en dus dezelfde regels.
- **Waarom:** een verkeerde stand is erger dan geen stand: bij de wedstrijden van de oude fansite (127 doelpunten in 36 wedstrijden zonder minuut op de acceptatiekopie van 16 november 2026) en bij een onvolledige lijst klopt de volgorde niet altijd, en één fout doelpunt maakt de stand van alle volgende doelpunten fout.
- **Alternatieven:** de doelpunten tellen die er zijn, in de volgorde van de klok, ook als ze niet bij de eindstand passen.

## Een seizoen in de Eerste divisie staat in een eigen band onder de 18, met een gestippelde lijn

- **Datum:** 19 november 2026
- **Besluit:** op de kaart Seizoen voor seizoen staan de plekken van een seizoen buiten de Eredivisie in een eigen band onder de 18 van de Eredivisie, na een tussenruimte van één plek, met de plekken van die competitie vanaf de bovenkant.
  De band is zo hoog als de laagste plek die erin staat nodig heeft, en die plek krijgt een getal aan de zijkant: de "3" onder de 18.
  De lijn loopt door alle seizoenen, dus hij zakt naar de band en komt terug, maar het stuk dat buiten de Eredivisie ligt is gestippeld en zandkleurig.
  De grafiek is dan 9rem hoog in plaats van 4rem, want de band heeft ruimte nodig.
  In de tabel staat de plek als "3 (Eerste divisie)", zonder extra kolom, en het label voor de schermlezer zegt "plek 3 in de Eerste divisie".
  Onder de kaart staat welke seizoenen dat zijn, uit de gegevens zelf, en dat de lijn daar gestippeld is.
  De bijschriften en de regel onder de kaart zeggen dat de plek die van de competitie is waarin we speelden.
- **Waarom:** sinds #1402 staat de eindstand van 1990/91 tot en met 2009/10 in `standings`, met de kolom `competition`, en zonder dit lijkt een plek in de Eerste divisie er een in de Eredivisie.
  Een stip zonder lijn viel te veel op, juist voor de seizoenen die het minst te vertellen hebben, en liet niet zien dat we zijn gedaald.
  De lijn die zakt en de zandkleur zeggen: dit seizoen was anders.
  Een seizoen in de Eredivisie met een gat aan beide kanten krijgt een gewone stip, want een enkele waarde heeft geen lijn.
- **Alternatieven:** een holle stip buiten de lijn (te nadrukkelijk en geen daling); een leeg gat (verbergt dat we zijn gedaald en teruggekomen); een kolom Competitie voor elk seizoen (breder dan 320 pixels); alleen een andere kleur zonder band (de lijn zou niet dalen).
- **Later:** bij #1762 (30 november 2026) is de regel onder de kaart over de plek van de competitie waarin we speelden vervallen.
  De bijschriften zeggen het nog, en de regel met de seizoenen buiten de Eredivisie en de gestippelde lijn blijft.
- **Later:** zie _De dip naar de Eerste divisie valt door de as van de grafiek_ (30 november 2026): de band, het getal onder de 18 en de hoogte van 9rem vervallen.
  De gestippelde lijn in zand, de tabel, het label voor de aanwijzer en de regel onder de kaart blijven, met een nieuwe tweede zin.
- **Later:** sinds 30 november 2026 staat in de tabel "3*", met de voetnoot "Eerste divisie" (#1766); zie _Uitleg bij een rij is een voetnoot met een sterretje_ in `designsysteem.md`.
- **Later:** zie _Seizoen voor seizoen zegt welke competitiewedstrijden ontbreken_ (30 november 2026): de regel met de seizoenen buiten de Eredivisie staat in de alinea onder de kaart tussen de afgetrokken punten en wat we missen.

## De kaarten met een plek uit `standings` noemen de competitie van een seizoen buiten de Eredivisie

- **Datum:** 19 november 2026
- **Besluit:** `clubPlacesOf` geeft de competitie van het seizoen mee, en de kaart "De plek van … en de onze" schrijft die bij beide plekken, zoals de tabel van Seizoen voor seizoen.
  Hebben alle seizoenen de Eredivisie, dan blijft de regel "Alleen de Eredivisie"; anders staat er dat de plekken die van de Eredivisie zijn, tenzij de competitie erbij staat.
  Ook de kerncijfer "plek" bovenaan Cijfers van een seizoen zegt de competitie van de stand ("2e plek, in de Eerste divisie"), en de kaart `LeaguePlaceCard` (nu niet op een pagina) noemt haar in het label, het bijschrift en de laatste regel.
  De overige lezers van `standings` blijven zoals ze zijn: ze gebruiken alleen het huidige seizoen of wedstrijden (de kaart per ronde en de laatste overwinning).
- **Waarom:** dezelfde verkeerde lezing doet zich daar voor, want zowel onze plek als die van de club komt uit de Eerste divisie.
- **Alternatieven:** alleen de kaart Seizoen voor seizoen aanpassen en de andere in een apart issue doen.
- **Later:** sinds 30 november 2026 staat de competitie niet meer bij de plek, maar in een voetnoot, en zegt de regel "tenzij de voetnoot iets anders zegt" (#1766).
  Zie _Uitleg bij een rij is een voetnoot met een sterretje_ in `designsysteem.md`.

## Een smalle kaart Alle tegenstanders laat eerst gespeeld, punten en doelsaldo zien; winst, gelijk en verlies staan achter Toon meer

- **Datum:** 19 november 2026
- **Besluit:** in een smalle kaart Alle tegenstanders, zoals op een telefoon, staan alleen de club, gespeeld, punten en doelsaldo in de tabel, en een knop "Toon meer" toont ook winst, gelijk en verlies ("Toon minder" verbergt ze weer).
  Een kolom die achter de knop staat, heeft `more: true` in `DataTable`, en `DataTable.More` om de tabel en de legenda zet de knop en doet het verbergen.
  Het verbergen volgt de breedte van het blok zelf (een container query op 24rem: zo breed moet het blok zijn voor de zes cijfers en een naam als "Go Ahead Eagles" op één regel; de kaart naast de zijkolom op een bureaublad is ongeveer 28rem, die op een telefoon ongeveer 20rem), niet die van het scherm.
  Is het blok breder, dan staan alle zes cijfers er altijd en is er geen knop.
  Zonder JavaScript staan alle kolommen er ook en is er geen knop: de CSS verbergt pas iets als het script gedraaid heeft (`data-ready`).
  De legenda onder de tabel noemt alleen de kolommen die te zien zijn.
- **Waarom:** de punten en het doelsaldo zijn de cijfers waarop bezoekers sorteren, en met winst, gelijk en verlies erbij houdt de clubnaam op 390 px nog maar 118 px over, zodat "Go Ahead Eagles" over twee regels breekt.
  Met drie cijfers is dat ongeveer 215 px, en het blijft een gewone tabel met dezelfde koppen en hetzelfde sorteren.
  De ruimte van het blok, niet van het scherm, beslist, omdat de kaart in een smalle kolom op een breed scherm net zo krap kan zijn.
  Een verborgen kolom is er ook niet voor een schermlezer (`display: none`), zodat de tabel leest zoals hij te zien is.
- **Alternatieven:** een vaste clubkolom en zijwaarts scrollen (alle cijfers blijven, maar punten en doelsaldo staan buiten beeld, en het scrollgebied vraagt om een toetsenbordstop en een naam); de compacte dichtheid van de tokens (tekst van 15 px, onder de lopende tekst, en maar 133 px voor de club); twee regels per club (leest het best, maar vraagt een andere opbouw dan een tabel en sorteren met een keuzelijst).
- **Niet in dit besluit:** onthouden welke stand de knop had tussen twee bezoeken, en andere tabellen met zes cijfers.
- **Later:** sinds 30 november 2026 verbergt `DataTable.More` zijn kolommen onder 25rem in plaats van 24rem (#1782); zie _Een tabel die niet past verbergt een kolom en wordt niet krapper_ in `designsysteem.md`.

## Tekst op een telefoon wordt niet kleiner met fluïde lettergrootte

- **Datum:** 19 november 2026
- **Besluit:** lopende tekst blijft op elke breedte even groot.
  Alleen de koppen 1 tot 3 en het menu schalen mee (`tokens/typography.css`).
- **Waarom:** een telefoon wordt dichtbij gehouden en 16 px leest daar prima.
  Kleinere tekst botst met de regel dat geen tekst kleiner is dan lopende tekst, en met de lettergrootte die de bezoeker zelf instelt.
  Het wint weinig: 10% kleiner is ongeveer 10% meer breedte, minder dan één kolom minder.
  Het echte probleem is de breedte van de tabel.
- **Alternatieven:** fluïde lettergrootte voor lopende tekst; de lettergrootte alleen in tabellen verkleinen (zelfde bezwaar).

## De kaart "Laatste overwinning" heeft de keuze Alle, Thuis en Uit

- **Datum:** 19 november 2026
- **Besluit:** de kaart heeft onder de kop de keuze Alle, Thuis en Uit (`VenueSwitch`, een `SegmentedControl`), met Alle als standaard (#1415).
  De server zet de gegevens voor alle drie de keuzes klaar (`getLastWinPlaces`), en de browser toont er één, zonder de pagina te laden en zonder adres.
  Zonder JavaScript zie je Alle en zijn er geen knoppen.
  - **Welke winst:** bij Thuis telt alleen de laatste thuisoverwinning in de Eredivisie, bij Uit alleen de laatste uitoverwinning (`lastWinHome` en `lastWinAway` in `listClubLastWins`).
    Een neutraal veld heeft geen regel: de Eredivisie kent alleen thuis en uit.
  - **Volgorde en balken:** elke keuze heeft haar eigen volgorde en haar eigen langste wachttijd voor de balken.
    Een club die we daar nog nooit versloegen staat laatst met "Nog nooit gewonnen" en zonder balk.
  - **De regel en het bijschrift** noemen de keuze: "thuis en uit samen", "alleen de thuiswedstrijden" of "alleen de uitwedstrijden".
  - **De kaart volgt de keuze voor competitie** van de pagina nog steeds niet.
- **Waarom:** een supporter wil weten wanneer we een club voor het laatst thuis of uit versloegen, en wie zonder keuze kijkt, ziet wat hij gewend is.
- **Alternatieven:** alleen Thuis en Uit; links met een parameter (`SegmentedLinks`), die zonder JavaScript werken maar een adres per keuze geven; de volgorde van Alle voor elke keuze.
- **Later:** wijzigt het besluit van 9 november 2026 (#989): de kaart telde thuis en uit samen en had geen keuze.

## De kaart Wedstrijden van een club heeft een keuze Alle, Thuis en Uit en toont de wedstrijden die nog komen van ver naar dichtbij

- **Datum:** 19 november 2026
- **Besluit:** de kaart Wedstrijden op de pagina van een club (`/tegenstanders/<club>`) heeft onder de kop een keuze Alle, Thuis of Uit (#1427).
  - **De keuze is `SegmentedLinks` met de parameter `waar`** (`thuis` of `uit`, zonder parameter is het Alle), geen `VenueSwitch`.
    De lijst is gepagineerd met links, dus een keuze in de browser zou de wedstrijden van alle drie de keuzes in de pagina moeten zetten.
    Met links werkt de kaart ook zonder JavaScript, en kan een keuze gedeeld worden.
    Dit wijkt af van de kaart Laatste overwinning (#1415), die niet pagineert en de `SegmentedControl` houdt.
    De labels en de look zijn dezelfde: Alle, Thuis en Uit, klein.
  - **De keuze geldt voor de hele kaart:** de wedstrijden die nog komen, de gespeelde wedstrijden, de paginering, de rij Laatste wedstrijden (de laatste vijf van de keuze, weg bij minder dan vijf) en de legenda.
    De andere kaarten van de pagina, zoals het overzicht, tellen nog alle wedstrijden.
    Onder de keuze staat een regel, "Alleen de thuiswedstrijden" of "Alleen de uitwedstrijden", zodat een schermlezer weet wat de lijst toont.
  - **De keuze staat er alleen als de club in de gekozen competitie een thuiswedstrijd en een uitwedstrijd heeft**, gespeeld of nog te spelen (`hasBothVenues`), want anders doet ze niets.
    Een onbekende waarde, en een keuze die er niet is, tellen als Alle (`parseVenue`): zo'n adres geeft geen "niet gevonden".
  - **Het adres** is `clubQuery`: de competitie, dan `waar`, dan `pagina`.
    Een link naar een keuze houdt de competitie vast en gaat naar pagina 1.
    De link van de competitie houdt `waar` niet vast.
  - **De wedstrijden die nog komen** staan op de eerste pagina van ver naar dichtbij, direct boven de nieuwste gespeelde wedstrijd, zodat de data van boven naar onder van later naar eerder lopen.
    Alleen op deze kaart: `upcomingOf` en Programma houden de eerstvolgende bovenaan, en de kaart draait de lijst om.
  - **De metaregels van `Match` veranderen niet:** de dag van een wedstrijd die nog komt blijft in de onderste regel, en die van een gespeelde wedstrijd in de bovenste.
    Eén kaart die afwijkt, breekt de regel voor wedstrijdinformatie; wil de projecteigenaar de dag elders, dan is dat een wijziging van `Match` op alle kaarten.
- **Waarom:** een supporter wil alleen de thuiswedstrijden of de uitwedstrijden tegen een club zien, zoals de kaart Laatste overwinning dat laat zien.
  Een lijst die van later naar eerder loopt, leest van boven naar onder in één richting.
- **Alternatieven:** `VenueSwitch` hergebruiken en de paginering in de browser doen; alleen de lijst filteren en de rij en de legenda laten staan (de kaart zou dan dingen laten zien die niet bij de keuze horen); de volgorde van Programma houden; de dag op deze kaart anders zetten.
- **Later:** vult _De pagina van een club toont ook de wedstrijden die nog komen, bovenaan de kaart Wedstrijden_ (3 november 2026) aan met de keuze en de omgekeerde volgorde.

## De laatste wedstrijden van de kaart Onderling staan als rij met W, G en V boven de lijst

- **Datum:** 19 november 2026
- **Besluit:** op de kaart "Onderling in <plaats>" van de Voorbeschouwing staat in plaats van de kop "De laatste vijf daar" een `MarkRow` met de uitslagen van dezelfde wedstrijden (#1437).
  - **De rij** gebruikt `markOf` en `letterOf` zoals de kaart Vorm en loopt van oud naar nieuw: de oudste wedstrijd links, de nieuwste rechts.
    De lijst met `Match` eronder blijft van nieuw naar oud en heeft een naam voor een schermlezer die dat zegt ("De laatste wedstrijden daar, de nieuwste eerst").
  - **De titel van de rij** houdt het aantal: "De laatste vijf daar", en "twee", "drie", "vier" of "De laatste daar" bij minder wedstrijden.
    Een schermlezer hoort dus welke wedstrijden het zijn ("De laatste vijf daar: winst, verlies, …"), zodat er niets verloren gaat doordat de kop weg is.
  - **De koppen** blijven in orde: het niveau 2 van de kaart en daarna de regel met het aantal als niveau 3.
    De kop met het uiterlijk van niveau 4 was een kop van niveau 3 en is weg, dus er komt geen sprong in de koppen.
  - **De twee feiten** onder de lijst, "Laatste zege daar" en "Grootste zege daar", staan los van de lijst: er zit de grote stap ruimte tussen (`hf-space-end-l` op de lijst), en ze staan naast elkaar in twee kolommen van een `DescriptionList`, elke term boven zijn waarde.
    De lijst is niet meer `stacked`, want die zet de paren onder elkaar met lijnen; de gewone vorm zet ze in kolommen die op een smalle kaart onder elkaar komen.
    Het designsysteem had die vorm al, dus er komt geen nieuwe variant bij.
- **Waarom:** de projecteigenaar wil in één oogopslag zien hoe het daar ging, zoals bij Vorm.
  Een rij die overal van oud naar nieuw loopt, leest overal hetzelfde.
- **Alternatieven:** de rij van nieuw naar oud, passend bij de lijst maar anders dan Vorm en de rij op de pagina van een club; een korte titel zoals "Daar", die niet zegt hoeveel wedstrijden het zijn.
- **Later:** vervangt in _De Voorbeschouwing toont de onderlinge wedstrijden in een kaart die de plaats van het veld noemt_ (16 november 2026) de kop "De laatste vijf daar" boven de laatste wedstrijden.

## De pagina Tegenstanders en de pagina van een speler hebben een balk met links naar hun kaarten

- **Datum:** 19 november 2026
- **Besluit:** de balk "Op deze pagina:" op Tegenstanders heeft vier links, in de volgorde van de kaarten op een telefoon: Alle tegenstanders, Het makkelijkst, Het moeilijkst, Laatste overwinning (#1439).
  Alle tegenstanders krijgt ook een link, al staat de tabel bovenaan.
  De link naar Laatste overwinning valt weg als de pagina die kaart niet heeft.
- **Waarom:** de balk dekt dan elke kaart van de pagina en geeft een weg terug naar de lange tabel.
- **Alternatieven:** alleen de drie kaarten onder de tabel.

- **Datum:** 19 november 2026
- **Besluit:** de balk op de pagina van een speler gebruikt korte labels, in de volgorde van de kaarten op een telefoon: Per seizoen, Loopbaan, de titel van de grafiek per seizoen, Wanneer hij scoort, Record.
  Een kaart die er voor deze speler niet is, laat zijn link weg.
  Blijven er minder dan twee links over, dan is er geen balk.
- **Waarom:** korte labels breken niet af op een telefoon, en een link naar een kaart die er niet is, brengt een bezoeker nergens heen.
  De balk van de pagina van een club doet hetzelfde.
- **Alternatieven:** de volledige koptekst van elke kaart (bijvoorbeeld Loopbaan bij sc Heerenveen); elke link altijd tonen.

### De kop van de Voorbeschouwing toont de scheidsrechter na het stadion

- **Datum:** 18 november 2026
- **Besluit:** de kop van de Voorbeschouwing toont de scheidsrechter (`matches.referee`) als feit "Scheidsrechter" direct na het stadion, en alleen als hij er is (#1408).
  Een wedstrijd zonder scheidsrechter laat niets zien: geen streepje en geen "onbekend".
- **Waarom:** de gegevens zijn er al, en de lijsten tonen hem onder de clubs, dus de bezoeker verwacht hem ook in de kop.
  Het feit staat als tekst in dezelfde lijst als het stadion, net als op de pagina van een gespeelde wedstrijd.
- **Alternatieven:** een eigen regel, die op een telefoon meer ruimte geeft aan één naam.

## Elk onderdeel van Fans staat per omgeving aan of uit

- **Datum:** 20 november 2026
- **Besluit:** elk issue van Fans gaat naar `main`, achter één instelling per onderdeel die de site leest als de server draait: `FANS_ACCOUNTS`, `FANS_PROGNOSE`, `FANS_UITBLINKER`, `FANS_VIER` en `FANS_FANTEST`, met `on` en `off` (#1443).
  Een ontbrekende regel is uit.
  Uit betekent: geen menu-item, de pagina's antwoorden "niet gevonden", geen kaarten op de pagina's van wedstrijden en spelers, en geen mail.
  De vier spellen staan uit zolang accounts uit staan.
  Gaan accounts uit terwijl iemand ingelogd is, dan antwoordt alles onder `/fans` "niet gevonden" en blijven de sessies staan.
  Acceptatie en de controles hebben alles aan, productie alles uit tot de projecteigenaar een regel in de omgeving van de host verandert.
  De plek die het zegt staat in `packages/shared`, zodat de importer en cron dezelfde instellingen lezen.
- **Waarom:** zo kiest de projecteigenaar zelf het moment waarop een onderdeel live gaat, en zet hij het met dezelfde regel weer uit.
  Acceptatie toont alleen `main`, dus daar is alles te testen op de echte host.
- **Alternatieven:** een lange branch `fans` met een branch per onderdeel.
  Die viel af: de migraties staan genummerd in één lijst en zouden botsen met elke migratie op `main`, acceptatie toont alleen `main`, en de controles, de releases en het opruimen gaan allemaal uit van `main`.
  \

## Supporters krijgen een eigen account op de site, los van het forum

- **Datum:** 20 november 2026
- **Besluit:** supporters krijgen een eigen account op de site, met een schermnaam en een e-mailadres, los van het forum (#1442).
  Dit draait de beslissing van 2 november 2026 terug dat de site van een supporter alleen het nummer en de schermnaam van het forumaccount bewaart en geen e-mailadres.
  Die beslissing stond alleen in #36 en niet in dit bestand; ze vervalt hiermee.
  De beslissing van 2 november 2026 dat het beheer een eigen login houdt, en dat een supporter een ander soort account is zonder toegang tot `/beheer`, blijft gelden.
- **Waarom:** er is geen onderhouden extensie waarmee het forum een OAuth-server wordt, en een eigen extensie is PHP in het forum die bij een update stuk kan gaan.
  De spellen hebben toch een e-mailadres nodig om zonder forum in te loggen, en de site kan zelf mailen vanaf de eigen host.
  Een supporter zonder forumaccount kan zo ook meedoen.
- **Alternatieven:** het forum als OAuth- of OpenID-server met een bestaande extensie (die is er niet); een eigen extensie voor het forum (onderhoud bij elke update); inloggen met een code in het forumprofiel (elke supporter heeft dan een forumaccount nodig).
  Een forumaccount koppelen aan een account van de site kan later nog (#1464).

- **Datum:** 20 november 2026
- **Besluit:** een supporter logt in met een link en een code per e-mail, zonder wachtwoord.
  Een sessie duurt 90 dagen na het laatste bezoek en hoogstens een jaar.
- **Waarom:** de supporter hoeft niets te onthouden, en de site bewaart geen wachtwoord dat kan uitlekken.
  Een vergeten wachtwoord haal je ook per e-mail op, dus de mail is in beide ontwerpen de echte sleutel.
  Door de lange sessie logt wie elke week speelt bijna nooit opnieuw in.
  Het beheer logt al zo in, dus de bouwstenen bestaan.
- **Alternatieven:** een wachtwoord naast de link (meer code, meer tests, en een hash die mensen elders hergebruiken); dat kan later als keuze erbij (#1463).

- **Datum:** 20 november 2026
- **Besluit:** de spellen van Fans hebben geen prijzen.
- **Waarom:** zonder prijzen levert een tweede account weinig op, en hoeven we geen IP-adressen, leeftijden of adressen te bewaren om vals spelen te bestrijden.
- **Alternatieven:** prijzen per seizoen (vraagt strengere controle op dubbele accounts en meer persoonsgegevens).

- **Datum:** 20 november 2026
- **Besluit:** wie zijn account opheft, verdwijnt met schermnaam en e-mailadres.
  De voorspellingen, cijfers, antwoorden en keuzes blijven staan zonder verband met een persoon.
- **Waarom:** een cijfer is één stem in een gemiddelde en een voorspelling één telling in een groep.
  Halen we ze weg, dan veranderen gemiddelden die al gepubliceerd zijn.
  Wie alles weg wil hebben, vraagt het de redactie.
- **Alternatieven:** alles van de supporter verwijderen (verandert gepubliceerde cijfers achteraf).

## De code van het inloggen is gedeeld, met een instelling per soort account

- **Datum:** 20 november 2026
- **Besluit:** de code van het inloggen is gedeeld tussen het beheer en de supporters, met een instelling per soort account (#1486).
  De bouwstenen staan in `apps/site/src/login`: het token en zijn SHA-256, de link, de code van zes cijfers die aan zijn eigen verzoek is gebonden, het tellen van foute codes, de limieten, het vaste minimum voor de antwoordtijd en de sessie.
  Een instelling (`AccountKind` in `account-kind.ts`) heeft de tabellen, de naam, het pad en de houdbaarheid van het cookie, de duur van een link en van een sessie, het aantal foute codes en de limieten.
  Het beheer geeft zijn instelling mee in `apps/site/src/beheer/admin-login.ts`, met precies de waarden van voor deze wijziging, en houdt alleen wat van het beheer is: de rollen, `requireRole` en de tekst van de mail.
  De functies in `beheer/sessions.ts` en `beheer/login.ts` zijn dunne omhulsels om de gedeelde code met die instelling.
  De module weet niets van rollen en maakt geen tabellen.
  Een tweede instelling bestaat alleen in de tests van de module, zodat blijkt dat de duur van de sessie, het aantal foute codes, de limieten, het pad van het cookie en het pad van de link uit de instelling komen.
  De tabellen van die tweede instelling zijn die van het beheer; #1446 test met eigen tabellen.
- **Waarom:** twee kopieën van dezelfde beveiligingscode lopen uit elkaar, en een fout die in de ene wordt hersteld, blijft in de andere staan.
  Een eigen pull request houdt de review klein: er verandert alleen bestaande code, en het beheer moet precies hetzelfde blijven doen.
- **Alternatieven:** de code kopiëren voor supporters; het delen in dezelfde pull request doen als het aanmelden (te groot voor één review).
- **Later:** #1446 geeft de module de tabellen van supporters erbij (zie _Een supporter maakt een account met een schermnaam en een e-mailadres_).
  `AccountTables` is nu de tabellen van het beheer of die van supporters.
  Twee dingen kwamen erbij, met voor het beheer dezelfde werking als ervoor: `codeFailuresEndLink`, en rijen zonder adres in de tabel van de pogingen, die de module laat staan.
- **Later:** #1448 geeft de instelling nog drie dingen, weer met voor het beheer dezelfde werking als ervoor.
  `turnedOffLogsIn` zegt of een account dat uit staat nog kan inloggen (het beheer niet, een geblokkeerde supporter wel).
  `renewAfter` zegt hoe vaak een sessie een bezoek wegschrijft (het beheer bij elk verzoek, een supporter één keer per dag).
  `perSite` mag ontbreken, voor een soort account met een eigen plafond voor de hele site.

## Fans staat in het hoofdmenu zodra accounts aan staan, en alles onder `/fans` komt nooit in een cache

- **Datum:** 20 november 2026
- **Besluit:** het hoofdstuk heet Fans en staat in het hoofdmenu tussen Spelers en Forum, zodra `FANS_ACCOUNTS` aan staat, ook als er nog geen spel is (#1444).
  De balk met subpagina's heeft de spellen die aan staan (Prognose, Uitblinker, Fjouwer, Fantest) en ontbreekt als er geen is; de pagina `/fans` zelf staat niet in de balk.
  `/fans` zegt zolang er geen spel is wat er komt, met een kaart om alvast een account te maken, en staat in de sitemap.
  Alles wat persoonlijk is, staat onder `/fans`.
  Het proxy zet daar `Cache-Control: no-store` en `Referrer-Policy: same-origin` op, en `robots.txt` weigert `/fans/` maar niet `/fans`.
  Het hoofdmenu hoort bij de lay-out, die de instellingen leest als de server draait (`connection()`), zodat ook een pagina die vooraf is gebouwd, zoals "niet gevonden", het item goed toont.
  De lay-out leest de instellingen bij elk verzoek (`connection()`), dus elke pagina is dynamisch.
  Dat kost geen cache: 114 pagina's waren al `force-dynamic`, en van de pagina's die vooraf werden gebouwd bleven alleen `/contact/verstuurd` en de pagina "niet gevonden" over, die geen eigen cache hadden.
  De openbare pagina's blijven voor iedereen gelijk, dus een cache ervoor blijft mogelijk.
- **Waarom:** zo test de projecteigenaar het aanmelden op acceptatie voordat een spel ervan afhangt.
  Een pagina met persoonlijke inhoud mag nergens blijven hangen, en de openbare pagina's blijven voor iedereen gelijk en goed te cachen.
- **Alternatieven:** het item verbergen tot er een spel is (aanmelden is dan niet te testen); de instellingen bij de bouw lezen (dan kent een pagina "niet gevonden" het item niet).
- **Later:** zie _De links in het hoofdmenu staan op een telefoon dichter bij elkaar_ in `designsysteem.md` (21 november 2026): daar staat hoe breed het menu op een telefoon is.
- **Later:** op 25 november 2026 toont `/fans` zodra een spel aan staat een kaart per spel, en heet de kaart voor een bezoeker "Doe mee" (zie _`/fans` toont per spel dat aan staat een kaart, met wat er speelt en wat van jou is_, #1646).
- **Later:** zie _Een fan vraagt de inloglink op de pagina van het spel zelf_ (25 november 2026, #1660): zodra een spel aan staat, vervangt de witte kaart "Inloggen" de kaart "Doe mee".

## Een supporter maakt een account met een schermnaam en een e-mailadres

- **Datum:** 20 november 2026
- **Besluit:** aanmelden vraagt alleen een schermnaam en een e-mailadres (#1446).
  Het adres wordt bewezen met een link en een code per e-mail.
- **Waarom:** de oude Fansite bewees een adres ook met een gemailde code, en vroeg daarna een wachtwoord en persoonlijke gegevens.
  Die laatste twee hebben we niet nodig.
  De code helpt op een telefoon waar de mail in een andere app opent.
- **Alternatieven:** ook een naam, woonplaats of geboortedatum vragen (gegevens zonder doel); alleen een link zonder code (lastig als de mail op een ander apparaat binnenkomt).

- **Datum:** 20 november 2026
- **Besluit:** één account per bevestigd e-mailadres, zonder verdere controle op dubbele accounts.
  De site bewaart geen IP-adressen.
- **Waarom:** zonder prijzen levert een tweede account weinig op.
  Drie goedkope drempels zijn genoeg: limieten op aanmelden, de regel dat een cijfer alleen telt van een account dat voor de aftrap bestond (bij de Uitblinker), en een redactie die nieuwe accounts ziet.
- **Alternatieven:** IP-adressen of kenmerken van de browser bewaren (past niet bij de belofte dat we bezoekers met rust laten).

- **Datum:** 20 november 2026
- **Besluit:** de tabellen van supporters staan los van die van het beheer: `supporters`, `supporter_login_links`, `supporter_sessions` en `supporter_login_attempts`.
  De code van het inloggen is gedeeld (#1486), met de instelling `supporterKind` in `apps/site/src/fans/supporter-login.ts`.
  `requireSupporter` in `apps/site/src/fans/require-supporter.ts` is de ene controle voor een ingelogde supporter, en `src/fans/routes.test.ts` loopt elke pagina en actie onder `/fans` langs.
- **Waarom:** een supporter mag nooit per ongeluk bij het beheer komen, en twee kopieën van dezelfde beveiligingscode lopen uit elkaar.
- **Alternatieven:** één tabel met een rol "supporter" (één fout in een controle geeft toegang tot het beheer); de code kopiëren.

- **Datum:** 20 november 2026
- **Besluit:** een aanmelding die nog niet is bevestigd, is een rij in `supporter_login_links` zonder account, met het adres, de schermnaam en de genormaliseerde vorm.
  Het account komt pas in `supporters` bij de knop achter de link of bij de juiste code.
  Na 15 minuten haalt het volgende verzoek de rij weg.
  Een schermnaam is uniek in `supporters`, niet bij de aanmeldingen: wie als tweede bevestigt, hoort dat de naam intussen bezet is en kiest een andere.
- **Waarom:** zo laat een aanmelding zonder bevestiging niets achter, en houdt niemand een naam vast met een adres dat hij niet heeft.
  De link en de code werken dan precies als bij het inloggen, met dezelfde code.
- **Alternatieven:** het account meteen maken met een vlag "onbevestigd" (laat een rij achter en houdt de naam vast); een vijfde tabel voor aanmeldingen (het issue vraagt vier tabellen, en de rij lijkt op een inloglink).
- **Later:** sinds _De import ruimt ongebruikte accounts van supporters op_ (21 november 2026) haalt ook de import een verlopen onbevestigde aanmelding weg, bij elke run, zodat het adres er niet blijft staan tot er een volgend verzoek komt.

- **Datum:** 20 november 2026
- **Besluit:** meldt een adres zich aan dat al een account heeft, dan krijgt het de mail om in te loggen, met een link naar dezelfde bevestigingspagina.
  Die pagina toont dan Inloggen in plaats van Bijna klaar.
  De schermnaam van het formulier telt dan niet.
- **Waarom:** het formulier zegt zo niet wie een account heeft, en wie zich vergist, komt toch binnen.
  De pagina voor het inloggen komt pas met #1448.
- **Alternatieven:** niets mailen (de supporter wacht dan op een mail die niet komt); een eigen pagina voor het inloggen in dit issue (dat is #1448).
- **Later:** sinds #1448 gaat de link in die mail naar `/fans/inloggen/bevestigen`, de pagina van het inloggen, met Bijna klaar en de schermnaam.
  Een oudere link naar de bevestigingspagina van het aanmelden stuurt daarheen door.
  Een geblokkeerd account krijgt die mail nu ook, want het kan inloggen.

- **Datum:** 20 november 2026
- **Besluit:** de genormaliseerde vorm van een schermnaam is in kleine letters, zonder accenten, zonder spaties, `-` en `_`, met tekens die op elkaar lijken als één teken: 0 als o, 1 en i als l, 3 als e, 4 als a, 5 als s, 7 als t, rn als m en vv als w.
  Letters als ø, ß en æ worden o, ss en ae.
  Een schermnaam heeft alleen letters uit het Latijnse alfabet (Latin-1 en Latin Extended-A, met Ș en Ț), cijfers, enkele spaties, `-` en `_`.
- **Waarom:** "Tjalle99", "tjálle 99" en "TJALLE_99" zien er in een ranglijst hetzelfde uit, en "Heer3nveen" leest als de club.
  Dezelfde vorm vergelijkt ook met de lijst van geweigerde namen.
- **Alternatieven:** alleen hoofdletters en accenten gelijk maken (een nul voor een o gaat er dan door); de tabel met verwarrende tekens van Unicode (groot, en voor Latijnse letters alleen is een korte lijst genoeg).

- **Datum:** 20 november 2026
- **Besluit:** het plafond van 30 aanmeldingen geldt per uur van de klok, voor de hele site, en telt ook een aanmelding van een bekend adres.
  Elke aanmelding is een rij in `supporter_login_attempts` zonder adres, met alleen de tijd, die na dat uur weggaat.
  De eerste aanmelding boven het plafond houdt haar rij, als teken dat de redactie dat uur haar ene mail al kreeg.
- **Waarom:** een uur van de klok maakt "tot het uur om is" eenduidig, en een rij zonder adres bewaart niets over een persoon.
  Een bekend adres telt mee, zodat het plafond niet verraadt wie een account heeft.
- **Alternatieven:** een schuivend uur (dan komt de mail aan de redactie bij een lange golf meer dan één keer); de rijen met adres een uur bewaren (het issue zegt 15 minuten).

- **Datum:** 20 november 2026
- **Besluit:** alle meldingen op de pagina's van het aanmelden zijn de Notice van het designsysteem: de melding van een limiet, het welkom na de bevestiging en "Geen mail?".
  Er zijn geen groene of rode meldingsvlakken.
  Een fout in een veld staat in de ErrorSummary en bij het veld, met dezelfde tekst.
- **Waarom:** het ontwerp van het hoofdstuk Fans gebruikt één rustige soort melding, en de Notice heeft `role="status"`, zodat een schermlezer de melding van een limiet hoort.
- **Alternatieven:** een groen vlak voor wat lukte en een rood vlak voor een limiet (meer kleur dan het ontwerp wil, en een limiet is geen fout van de supporter).

## Een supporter logt in met een link of een code, en blijft ingelogd

- **Datum:** 20 november 2026
- **Besluit:** een sessie van een supporter duurt 90 dagen na het laatste bezoek en hoogstens een jaar.
  Het beheer houdt zijn kortere sessie.
- **Waarom:** een gemailde link is de enige drempel van dit ontwerp, en mail kan op een wedstrijddag traag zijn.
  Met een lange sessie komt die drempel zelden terug.
  Een account van een supporter geeft toegang tot weinig: zijn eigen voorspellingen en cijfers.
- **Alternatieven:** de duur van het beheer (9 dagen; dan logt een supporter bijna elke wedstrijd opnieuw in); een sessie zonder einde (een vergeten apparaat blijft voor altijd ingelogd).

- **Datum:** 21 november 2026
- **Besluit:** een sessie van een supporter schrijft een bezoek hoogstens één keer per 24 uur weg (`renewAfter` in `supporterKind`).
  Het account krijgt dan ook de dag van het laatste bezoek, als datum zonder tijd, hoogstens één keer per dag van de klok (`currentSupporter` in `apps/site/src/fans/require-supporter.ts`).
- **Waarom:** bij een sessie van 90 dagen maakt een dag niets uit, en zo schrijft niet elke pagina naar de database.
  Een dag zegt genoeg voor de redactie en voor het opruimen van ongebruikte accounts (#1460).
- **Alternatieven:** bij elk verzoek wegschrijven, zoals het beheer (veel schrijfwerk voor niets); het tijdstip van het laatste bezoek bewaren (meer dan we nodig hebben).

- **Datum:** 21 november 2026
- **Besluit:** het plafond van 60 mails per 15 minuten voor de hele site telt per kwartier van de klok, en telt elke mail met een link en een code: om in te loggen en om een account te maken.
  Wordt het geraakt, dan gaat er tot het einde van dat kwartier geen mail meer weg.
  De eerste aanvraag boven het plafond houdt haar rij, als teken dat de redactie haar ene mail voor dat kwartier al kreeg.
  De limiet van 3 mails per adres blijft een schuivend venster van 15 minuten.
- **Waarom:** een kwartier van de klok maakt "tot het einde van die 15 minuten" eenduidig, net als het uur bij het plafond van de aanmeldingen.
  Het plafond is er voor de limiet van de host, en die telt elke mail.
- **Alternatieven:** een schuivend venster (dan gaat de site weer open zodra de oudste mail uit het venster valt, en komt de mail aan de redactie vaker); alleen de mails van het inloggen tellen (de mails van het aanmelden gaan dan langs het plafond).

- **Datum:** 21 november 2026
- **Besluit:** een geblokkeerd account kan inloggen en houdt zijn sessie.
  `requireSupporter` stuurt het naar `/fans/geblokkeerd`, behalve op een pagina die het toelaat, zoals Mijn account.
  Na het inloggen komt het meteen op die pagina.
- **Waarom:** het issue en #1458 vragen dat een geblokkeerd account zijn gegevens kan zien en zijn account kan opheffen.
  Eén controle in `requireSupporter` houdt het buiten elk spel dat later komt, zonder dat elk spel het zelf moet doen.
- **Alternatieven:** het inloggen weigeren, zoals het beheer (dan kan de supporter niet zien waarom en zijn account niet opheffen); elke pagina zelf laten controleren (een nieuwe pagina vergeet het).

- **Datum:** 21 november 2026
- **Besluit:** wie inlogt vanaf een persoonlijke pagina, komt daarna op die pagina terug.
  Het adres gaat mee als `terug` in het adres van de pagina, in het formulier en in de link in de mail.
  `returnPathOf` in `apps/site/src/fans/log-in.ts` volgt alleen een pad onder `/fans`, en niet het aanmelden of het inloggen zelf; al het andere wordt `/fans`.
  Elke actie controleert het opnieuw voordat ze het volgt.
- **Waarom:** een adres uit een formulier of een link kan iedereen veranderen, en de site mag een supporter nooit naar een andere site sturen.
- **Alternatieven:** het adres in een cookie bewaren (nog een cookie, en het werkt niet als de mail op een ander apparaat opent); altijd naar `/fans` gaan (het issue vraagt terugkomen).

- **Datum:** 21 november 2026
- **Besluit:** "Uitloggen op alle apparaten" is een zachte knop in een eigen formulier, onder de knop Uitloggen, en geen link.
- **Waarom:** uitloggen verandert iets, dus het is een POST, en die werkt zonder JavaScript alleen met een knop.
  Een link die uitlogt, kan een voorvertoning of een andere site per ongeluk volgen.
  Een knop die eruitziet als een link heeft het designsysteem nog niet.
- **Alternatieven:** een link naar een pagina die uitlogt (een GET die iets verandert); een link met JavaScript (werkt niet zonder JavaScript).

- **Datum:** 21 november 2026
- **Besluit:** vraagt een adres zonder account om in te loggen, dan maakt de site toch een rij in `supporter_login_links`: zonder account, met de SHA-256 van het adres, een lege schermnaam en de hash van een code die nooit past.
  Een foute code telt dan voor elk adres op dezelfde manier af.
  Een nieuwe aanvraag van hetzelfde adres, om in te loggen of een account te maken, laat de code van de vorige stoppen, net als bij een adres met een account.
  Niemand krijgt het token, de rij bewaart het adres zelf niet en gaat na 15 minuten weg.
- **Waarom:** zonder rij ging een onbekend adres na één foute code meteen naar "Deze link werkt niet meer", en zag een bekend adres "Je kunt het nog 4 keer proberen".
  Zo verried één foute code of een adres een account heeft (de review van #1448).
  Zonder de hash van het adres bleef het verschil na een tweede aanvraag (de tweede review).
- **Alternatieven:** het aantal pogingen niet tonen (het ontwerp vraagt het); de pogingen ergens anders tellen (een tweede plek voor hetzelfde, en een nieuwe kolom of tabel).

## Het aanmelden is af: het adres, een nieuwe code en het welkom

- **Datum:** 20 november 2026
- **Besluit:** "Kijk in je mail" toont het adres door het op te zoeken bij de `ref` in de adresbalk, zonder cookie en zonder het adres in de URL (`signUpAddress` in `apps/site/src/fans/new-code.ts`).
  Is de aanmelding weg, verlopen of onbekend, of heeft de rij geen adres (de rij voor een login van een onbekend adres), dan zegt de pagina "het adres dat je invulde", zoals eerder.
  Een adres met een account toont zijn adres uit `supporters`, dus de pagina is voor elk adres gelijk.
- **Waarom:** de aanmelding bestaat 15 minuten en bevat het adres al.
  Een cookie met een adres is een extra gegeven dat de privacyverklaring zou moeten noemen, en een adres in de URL komt in logboeken en in de geschiedenis van de browser.
  De pagina is dynamisch, dus de server geeft haar geen cache mee.
- **Alternatieven:** een kortlevend cookie met het adres; het adres in de URL.

- **Datum:** 20 november 2026
- **Besluit:** een nieuwe code vervangt de vorige en kan na een minuut (`handleNewCode` in `apps/site/src/fans/new-code.ts`).
  De server haalt de rij van de vorige mail weg en maakt een nieuwe met dezelfde `ref`, dezelfde schermnaam en een nieuw token en een nieuwe code, dus de pagina houdt haar adres.
  De minuut volgt uit de rij zelf: het moment van de mail is het einde van de rij min 15 minuten, dus er komt geen kolom bij.
  Een verzoek binnen een minuut stuurt niets en telt niet mee.
  Een nieuwe mail telt wel mee voor de 3 mails per adres in 15 minuten en voor het plafond voor de hele site, en de melding van een limiet is die van het aanmelden.
  De pagina van een verlopen link heeft de knop "Stuur een nieuwe", die naar het aanmeldformulier gaat, omdat een verlopen aanmelding niets achterlaat.
- **Waarom:** twee geldige codes naast elkaar maken raden makkelijker, en een bewaard adres na verlopen tijd past niet bij de belofte dat we weinig bewaren.
  De minuut staat op de server, want een pagina zonder JavaScript of een rechtstreeks verzoek slaat de knop over.
- **Alternatieven:** de oude code laten staan tot hij verloopt; de verlopen aanmelding langer bewaren om opnieuw te kunnen mailen; de minuut alleen in de pagina bewaren.

- **Datum:** 21 november 2026
- **Besluit:** na het bevestigen van een nieuw account komt de supporter op `/fans?welkom=1`, met een Notice "Welkom, <schermnaam>." boven de kaarten.
  De schermnaam komt uit de sessie.
  De Notice verschijnt alleen als het account minder dan 10 minuten geleden is gemaakt, zodat het adres met `welkom=1` in de geschiedenis of een bladwijzer hem later niet opnieuw toont.
  Mijn account heeft het welkom niet meer.
- **Waarom:** een melding die één keer verschijnt, heeft een plek nodig die de server niet voor de pagina kan onthouden zonder cookie.
  Een korte tijd na het maken is dichtbij genoeg bij "één keer, direct na het bevestigen".
- **Alternatieven:** een cookie die de pagina leest (nog een cookie, en de pagina kan hem niet zelf weghalen); alleen `welkom=1` (de melding komt bij elke herlaadbeurt terug).
- **Later:** het welkom stond eerst op `/fans/mijn-account?welkom=1` (#1446).

- **Datum:** 21 november 2026
- **Besluit:** de pagina's van het aanmelden en van het inloggen (alles onder `/fans/aanmelden` en `/fans/inloggen`) hebben geen balk met de spellen onder het hoofdmenu (`isAccountPath` in `apps/site/src/fans-paths.ts`).
  Het item Fans blijft in het menu en is gemarkeerd.
- **Waarom:** deze pagina's zijn één smalle kolom met één taak, zoals de inlogpagina van het beheer, en een balk met spellen leidt daar van de taak af.
- **Alternatieven:** de balk laten staan (het ontwerp wil hem weg); alleen het aanmelden (het inloggen is dezelfde soort pagina en zou er anders naast afwijken).
- **Later:** sinds 21 november 2026 hoort Mijn account met zijn pagina's er ook bij (#1452).

## Een supporter wijzigt zijn schermnaam en zijn e-mailadres

- **Datum:** 20 november 2026
- **Besluit:** een supporter wijzigt zijn schermnaam hoogstens één keer per 30 dagen.
- **Waarom:** een ranglijst is alleen leuk als je de namen herkent.
  Wie elke week anders heet, is niet te volgen.
- **Alternatieven:** vrij wijzigen (onherkenbare ranglijsten); nooit wijzigen (wie zich vergist, zit eraan vast).

- **Datum:** 20 november 2026
- **Besluit:** een nieuw e-mailadres geldt pas na een bevestiging via dat adres, en het oude adres krijgt een bericht.
- **Waarom:** het adres is de sleutel van het account.
  Een tikfout mag niemand buitensluiten, en wie een open sessie van een ander vindt, mag het account niet stil overnemen.
- **Alternatieven:** meteen wijzigen zonder bevestiging; ook het oude adres laten bevestigen (wie zijn oude adres kwijt is, kan dan niet meer wijzigen).

- **Datum:** 20 november 2026
- **Besluit:** de Switch "Naam in de standen" hoort bij de wijzigingen van Mijn account (#1452), omdat dat issue de instelling levert.
- **Waarom:** de pagina Mijn account groeit zo issue voor issue; elke instelling hoort bij het issue dat haar levert.
- **Alternatieven:** de Switch bij het bekijken en opheffen van het account bouwen (#1454; het gedrag zit dan in een ander issue dan de knop).

- **Datum:** 21 november 2026
- **Besluit:** de 30 dagen zijn dagen van de kalender in Nederland (`nameWait` in `apps/site/src/fans/change-name.ts`).
  Wie zijn naam op 4 december wijzigde, kan hem vanaf 3 januari weer wijzigen, op elk uur van die dag.
  Dezelfde naam opslaan wijzigt niets en telt niet; alleen andere hoofdletters, accenten of spaties telt wel.
- **Waarom:** de pagina noemt een datum, en dan moet die hele dag kloppen.
- **Alternatieven:** 30 keer 24 uur (dan zegt de pagina "vanaf 3 januari" en weigert de server toch tot de avond).

- **Datum:** 21 november 2026
- **Besluit:** een aanvraag voor een nieuw adres staat in een eigen tabel, `supporter_email_changes`, en niet bij de links om in te loggen.
  Het adres van het account wijzigt pas met de link of de code, in een sessie van hetzelfde account.
  Opent de supporter de link zonder sessie, dan logt hij eerst in met het oude adres en komt hij terug op de knop.
  Na de wijziging eindigen de andere sessies en de links om in te loggen die nog naar het oude adres onderweg zijn.
- **Waarom:** in een eigen tabel kan een link om het adres te wijzigen nooit per ongeluk als link om in te loggen werken.
  Met de eis van een sessie werkt een aanvraag alleen voor het account dat hem deed, ook als iemand anders de mail opent.
- **Alternatieven:** een nieuw soort rij in `supporter_login_links` (dan moet elke plek van het inloggen die rij overslaan); de link zonder sessie laten werken en dan inloggen (dan logt de link in voor wie de nieuwe mailbox leest).

- **Datum:** 21 november 2026
- **Besluit:** een aanvraag voor een adres dat al een account heeft, krijgt dezelfde pagina "Kijk in je mail", met een code die nooit werkt, en er gaat geen mail naar dat adres.
  Een aanvraag telt mee voor de 3 mails per adres in 15 minuten en het plafond van de site, en een supporter doet hoogstens 3 aanvragen in 15 minuten.
  Een aanvraag blijft tellen tot hij verloopt, ook na 5 foute codes: dan stoppen alleen de link en de code.
- **Waarom:** zo verraadt het formulier niet wie een account heeft, ook niet door het aantal pogingen of de tijd van het antwoord.
  Een mail aan de eigenaar van dat adres zou iemand lastigvallen met een aanvraag die hij niet deed.
- **Alternatieven:** een foutmelding "dat adres heeft al een account" (verraadt het); de eigenaar van het adres mailen, zoals het aanmelden doet (geeft hem een mail over iets wat hem niet aangaat).

- **Datum:** 21 november 2026
- **Besluit:** een geblokkeerd account wijzigt niets op Mijn account: de links Wijzigen en de Switch staan er niet, en de pagina's van de wijzigingen sturen naar de pagina van de blokkade.
  `inRankings` in `apps/site/src/fans/rankings.ts` laat een geblokkeerd account ook uit de ranglijsten.
- **Waarom:** de pagina van de blokkade zegt al dat voorspellingen en cijfers niet meer meetellen.
  Een nieuwe naam of adres zou een blokkade kunnen omzeilen.
- **Alternatieven:** een geblokkeerd account alles laten wijzigen.
- **Later:** sinds #1454 ziet een geblokkeerd account op Mijn account ook wat het speelde, en kan het zijn gegevens zien en zijn account opheffen.

## Een supporter ziet al zijn gegevens en heft zijn account op

- **Datum:** 20 november 2026
- **Besluit:** opheffen vraagt één knop en één bevestiging, zonder mail.
- **Waarom:** weggaan moet net zo makkelijk zijn als komen.
  De supporter is ingelogd, dus hij heeft zijn adres al bewezen.
- **Alternatieven:** een bevestiging per e-mail (een extra drempel om weg te gaan); een wachttijd van een paar dagen waarin je kunt terugkomen (de gegevens blijven dan langer staan dan nodig).

- **Datum:** 21 november 2026
- **Besluit:** `closeAccount` in `apps/site/src/fans/close-account.ts` is de enige functie die een account van een supporter weghaalt.
  Hij verwijdert in één transactie de rij van het account, de sessies, de links en codes en de aanvragen voor een nieuw adres, en schrijft één regel in het logboek zonder nummer, naam of adres.
  Het opheffen door de supporter, de blokkade (#1458) en het opruimen van ongebruikte accounts (#1460) roepen hem aan.
  Wie iets moet bewaren, zoals de hash van het adres van een geblokkeerd account, doet dat voordat hij hem aanroept.
- **Waarom:** één plek die zegt wat weggaat, zodat een later issue niets kan vergeten.
- **Alternatieven:** het verwijderen per aanroeper schrijven (drie kopieën die uit elkaar lopen).
- **Later:** sinds _De import ruimt ongebruikte accounts van supporters op_ (21 november 2026, `docs/beslissingen/importer.md`) staat `closeAccount` in `packages/db/src/close-account.ts`, zodat de importer hem kan aanroepen; `apps/site/src/fans/close-account.ts` geeft hem door.
- **Later:** sinds _De redactie beheert de accounts van supporters_ (21 november 2026) bewaart `closeAccount` zelf de hash van het adres van een geblokkeerd account, in dezelfde transactie; een aanroeper hoeft er niets voor te doen.

- **Datum:** 21 november 2026
- **Besluit:** de knop "Ja, hef mijn account op" werkt alleen met een bewijs van de pagina "Weet je het zeker?" uit dezelfde sessie, hoogstens 10 minuten oud.
  Het bewijs is de SHA-256 van het token van de sessie en het moment waarop de pagina werd gemaakt; het formulier draagt beide mee.
  Zonder geldig bewijs gaat de supporter terug naar de eerste stap, en een melding zegt dat het te lang duurde.
- **Waarom:** opheffen kan niet worden teruggedraaid, dus een sessie alleen is niet genoeg.
  Een andere site kent het token niet en kan het bewijs niet maken, en een oud tabblad werkt niet meer.
- **Alternatieven:** alleen de sessie (één klik vanuit een oud tabblad heft op); de schermnaam laten intypen (een extra drempel om weg te gaan, en het ontwerp vraagt het niet); een tabel voor de bevestiging (meer opslag voor één klik).

- **Datum:** 21 november 2026
- **Besluit:** elke tabel die naar een supporter verwijst, heeft een plek in `apps/site/src/fans/my-data.ts`.
  Een tabel van het account zelf staat in `accountTables` en gaat mee met het account (`ON DELETE CASCADE`).
  Een tabel van een spel staat bij de plek van dat spel in `gamePlaces`, en verwijst met `ON DELETE SET NULL`, zodat wat is ingevuld blijft zonder naam.
  `my-data.test.ts` faalt voor een tabel zonder plek of met de verkeerde regel.
- **Waarom:** de pagina "Alles wat we van je bewaren" moet alles tonen, ook van spellen die later komen.
- **Alternatieven:** een lijst in de documentatie (niemand merkt het als een spel hem vergeet).

## De kop toont of je bent ingelogd

- **Datum:** 20 november 2026
- **Besluit:** de kop leest een teken in de opslag van de browser (`localStorage`, de sleutel `fansite-fans`) om te weten of een supporter is ingelogd, zoals de link naar het beheer (`apps/site/src/supporter-marker.ts`).
  De pagina's onder `/fans` zetten het teken met de schermnaam bij een geldige sessie en halen het weg als er geen is (`apps/site/src/app/fans/layout.tsx`).
  De server stuurt op elke pagina de link Inloggen, voor iedereen gelijk; na het laden toont de knop de initialen en gaat hij naar Mijn account.
- **Waarom:** zo blijft elke openbare pagina voor alle bezoekers dezelfde en goed te cachen, en hoeft het cookie van de sessie niet buiten `/fans` te komen.
  Het teken geeft geen toegang: wie het zelf zet, ziet initialen op een knop die naar het inloggen leidt.
- **Alternatieven:** het cookie op elke pagina lezen en de pagina per persoon opbouwen (geen cache meer, en het cookie reist overal mee).

- **Datum:** 20 november 2026
- **Besluit:** de kop toont een ronde supporterknop op elke pagina, links van licht en donker, en geen schermnaam als tekst.
  Inloggen en Mijn account zijn dezelfde knop.
  Staan accounts uit, dan staat de knop er niet, ook niet als het teken in de browser staat.
- **Waarom:** de kop is op een telefoon al vol; een naam van 20 tekens past er niet, en een ronde knop past bij de twee andere.
- **Alternatieven:** de schermnaam als tekst in het menu (breekt op een telefoon); Inloggen als eigen item in het hoofdmenu of bij Fans.

- **Datum:** 21 november 2026
- **Besluit:** een test bewaakt dat geen bestand buiten `app/fans`, `fans`, `login` en het beheer de sessie van een supporter of het cookie noemt (`apps/site/src/public-pages.test.ts`).
- **Waarom:** één import in een openbare pagina of in de layout maakt die pagina per persoon, en dat zie je niet aan de pagina.
- **Alternatieven:** alleen de HTML van de layout testen (een pagina die zelf het cookie leest, valt er dan buiten).

## De herinnering per e-mail staat standaard uit

- **Datum:** 20 november 2026
- **Besluit:** de herinnering per e-mail (`supporters.remind_by_email`) is er vanaf het begin, maar een supporter zet hem zelf aan.
  De site vraagt er niet naar bij het aanmaken van een account, zodat de aanmelding kort blijft.
- **Waarom:** het is de eerste e-mail die geen inlogbericht is, en de site mailt alleen wat een supporter zelf aanzet.
- **Alternatieven:** standaard aan met een afmeldlink.
- **Later:** sinds _De herinnering voor de Prognose gaat de dag voor de aftrap uit, met een afmeldlink zonder inloggen_ (21 november 2026) mailt de site de herinnering echt, en heeft elk bericht een afmeldlink.

- **Datum:** 21 november 2026
- **Besluit:** de Switch "Herinnering per e-mail" staat in de kaart "Jouw gegevens" onder "Naam in de standen", en is er alleen als de Prognose aan staat.
  De serveractie `saveReminder` weigert met "niet gevonden" als de Prognose uit staat.
  Anders dan "Naam in de standen" bevestigt hij met een Notice bovenaan de pagina (`?melding=herinnering-aan` of `herinnering-uit`), die de focus krijgt, en niet in het formulier zelf.
- **Waarom:** de herinnering hoort bij een spel, dus zonder Prognose heeft de keuze geen zin.
  De pagina laadt na het opslaan opnieuw, en een Notice bovenaan werkt hetzelfde met en zonder JavaScript.
- **Alternatieven:** de bevestiging in het formulier, zoals bij "Naam in de standen" (de bevestiging staat dan ver van de kop van de pagina).

- **Datum:** 21 november 2026
- **Besluit:** de keuze staat als rij "Herinnering per e-mail" op de pagina "Alles wat we van je bewaren", ook als de Prognose uit staat; dan staat er "Nee".
- **Waarom:** de pagina toont alles wat de site van het account bewaart, en de kolom bestaat altijd.
- **Alternatieven:** de rij weglaten zolang de Prognose uit staat (de pagina toont dan minder dan er bewaard is).

## De redactie beheert de accounts van supporters

- **Datum:** 21 november 2026
- **Besluit:** `/beheer/supporters` is een scherm voor de rollen eigenaar en redacteur, in het menu van het beheer.
  Staan accounts uit, dan ontbreekt het item in het menu en antwoordt elke pagina en actie "niet gevonden".
  De lijst toont de nieuwste accounts eerst, 25 per pagina, met de schermnaam, de datum van aanmaken, het laatste bezoek en of het account geblokkeerd is.
  Het zoekveld zoekt op een deel van de schermnaam met dezelfde normalisatie als het aanmelden (`screenNameKey`), dus zonder te letten op hoofdletters, accenten, spaties en tekens die op elkaar lijken.
- **Waarom:** de redactie moet een naam die kwetst of misleidt kunnen weghalen, en een account dat misbruik maakt kunnen blokkeren.
  Dezelfde normalisatie als bij het aanmelden vindt ook de naam waarmee iemand iemand anders nadoet.
- **Alternatieven:** zoeken op het begin van de naam (mist "xX_Tjalle_Xx"); een eigen vorm van zoeken (twee regels voor wat dezelfde naam is).

- **Datum:** 21 november 2026
- **Besluit:** het e-mailadres staat nergens in de lijst, en op de pagina van één account alleen voor de eigenaar.
  De pagina leest het adres alleen als de rol eigenaar is, dus bij een redacteur zit het niet in de HTML.
- **Waarom:** de redactie hoeft het adres niet te kennen om een naam aan te passen of te blokkeren, en hoe minder mensen het zien, hoe beter.
- **Alternatieven:** het adres lezen en bij een redacteur verbergen (een fout in de weergave zou het tonen); het adres voor alle rollen.

- **Datum:** 21 november 2026
- **Besluit:** een redacteur past een schermnaam aan met de regels, de lijst van geweigerde namen en de controle op uniek zijn van het aanmelden.
  Het telt niet als de eigen wijziging van de supporter per 30 dagen.
  Op Mijn account ziet de supporter één keer "De redactie heeft je schermnaam aangepast.": de kolom `supporters.screen_name_edited_by_editors` onthoudt het tot de pagina is getoond.
  Er gaat geen mail uit.
- **Waarom:** de supporter moet weten waarom zijn naam anders is, zonder dat de redactie een mail moet sturen.
- **Alternatieven:** een mail (het adres is niet voor de redactie bedoeld, en de melding is genoeg); een vaste melding die blijft staan.

- **Datum:** 21 november 2026
- **Besluit:** een eigenaar of redacteur blokkeert een account met een verplichte reden uit vier: "ongepaste schermnaam", "doet zich voor als een ander", "misbruik van een spel" en "anders", en bij "anders" is een toelichting van hoogstens 300 tekens verplicht.
  De reden staat in `supporters.disabled_reason` (bij "anders" als "anders: <toelichting>"), in het logboek en op de pagina "Alles wat we van je bewaren".
  Een geblokkeerd account kan inloggen, zijn gegevens zien en zijn account opheffen; de pagina's van de wijzigingen sturen het naar de pagina van de blokkade.
  De supporter krijgt geen mail.
- **Waarom:** een reden maakt een blokkade achteraf te controleren, en wie geblokkeerd is, mag zien waarom en weg kunnen gaan.
- **Alternatieven:** een vrij tekstveld (geen vaste lijst om op te letten); een geblokkeerd account uitloggen (het ziet dan niet waarom).

- **Datum:** 21 november 2026
- **Besluit:** `maySupporterTakePart` en de voorwaarde `mayTakePartCondition` in `apps/site/src/fans/take-part.ts` zijn de enige plek die zegt of een account mag meedoen.
  `inRankings` gebruikt ze al; de spellen gebruiken ze ook.
  Wat een blokkade met eerdere cijfers doet, beslist de Uitblinker.
- **Waarom:** als elk spel zelf bepaalt wat een blokkade betekent, loopt dat uit elkaar.
- **Alternatieven:** elk spel zijn eigen controle op `disabled_at`.

- **Datum:** 21 november 2026
- **Besluit:** de tabel `supporter_blocked_addresses` bewaart de SHA-256 van het adres van een geblokkeerd account dat verdwijnt, en het moment, en niets anders.
  `closeAccount` schrijft de rij in dezelfde transactie als het verwijderen, ook als de supporter zelf opheft.
  Het aanmelden weigert zo'n adres: de pagina zegt hetzelfde als anders, er komt geen account en er gaat geen mail uit, en de regel in het logboek noemt het adres niet.
  Een rij van meer dan 12 maanden oud gaat weg bij het eerstvolgende aanmelden, zonder aparte taak.
  De eigenaar haalt een hash eerder weg door het adres in te vullen, met een regel `supporter.forget-address` in het logboek.
  De tabel staat in de dump, en in de kopie van acceptatie als tabel zonder rijen.
- **Waarom:** een blokkade is anders te ontlopen door op te heffen en opnieuw aan te melden.
  Een hash vertelt niet wie het was, en 12 maanden is lang genoeg om misbruik te ontmoedigen en kort genoeg om niet te blijven staan.
- **Alternatieven:** het adres zelf bewaren (een lijst van mensen die we niet willen); een aparte taak die oude rijen opruimt (een taak meer om te laten draaien, voor een tabel die zelden een rij heeft); de naam bewaren (dezelfde naam is voor een ander weer vrij).

- **Datum:** 21 november 2026
- **Besluit:** elke aanpassing, blokkade, opheffing van een blokkade en het weghalen van een hash komt in het logboek van het beheer als `supporter.rename`, `supporter.block`, `supporter.unblock` of `supporter.forget-address`, met wie het deed, het nummer van het account en bij een blokkade de reden.
  De oude en de nieuwe schermnaam en het adres staan er nooit in, en de regels in het logboek van de site noemen geen naam, nummer of adres.
- **Waarom:** het logboek is voor wie het deed en waarom, en de redactie leest het zonder iets over de supporter te leren wat ze niet nodig heeft.
- **Alternatieven:** de naam voor en na in het logboek (een naam die kwetst blijft zo in het logboek staan).

## De knop voor licht en donker houdt zijn plek vóór het laden

- **Datum:** 21 november 2026
- **Besluit:** de server stuurt op de plek van de knop Donker een verborgen, inerte ronde knop van dezelfde maat (`RoundButton`), die zijn plek houdt.
  Na het laden komt de knop erin.
  Een e2e-test (`apps/site/e2e/top-link.spec.ts`) vergelijkt de hoogte van de kop met die van de pagina zonder JavaScript.
- **Waarom:** de knop kwam eerst na het laden, nam 52 pixels van het logo, het woordmerk brak op een telefoon van 390 pixels in twee regels en de kop werd 12,8 pixels hoger.
  Dat schoof de pagina onder een bezoeker die al scrolde, en de test van de link naar boven faalde af en toe in CI.
  Zonder JavaScript blijft er geen knop die niets doet.
- **Alternatieven:** de knop werkend op de server tonen (dan staat er een knop zonder JavaScript die niets doet); een lege doos met een vaste maat (het ontwerpsysteem wil een component, en de maat staat dan op twee plekken); de test een wachttijd geven (verbergt de verschuiving, de bezoeker houdt hem).

## Een supporter voorspelt de rust- en eindstand van de volgende wedstrijd

- **Datum:** 20 november 2026
- **Besluit:** de eindstand van een voorspelling is de stand na 90 minuten plus blessuretijd, ook in de beker en de play-offs.
  De database heeft die stand al voor wedstrijden met verlenging (`after_ninety_for` en `after_ninety_against`).
- **Waarom:** zo voorspelt iedereen hetzelfde en gelden voor competitie en beker dezelfde regels.
  De oude Fansite telde de eindstand die de redactie invulde, dus voor de beker lag het daar niet vast.
- **Alternatieven:** de stand na verlenging.

- **Datum:** 20 november 2026
- **Besluit:** er is altijd precies één wedstrijd om te voorspellen: de eerstvolgende officiële wedstrijd van het eerste elftal, en wijzigen mag tot de aftrap.
  De volgende wedstrijd opent bij de aftrap van de vorige, niet bij het eindsignaal, en de play-offs tellen mee.
- **Waarom:** zo deed de oude Fansite het, en het houdt het spel klein en duidelijk.
- **Alternatieven:** meerdere wedstrijden vooruit voorspellen; de volgende wedstrijd pas openen als de vorige is afgelopen.

- **Datum:** 21 november 2026
- **Besluit:** `predictionMatches` in `apps/site/src/fans/prediction.ts` kiest de wedstrijd.
  Alle wedstrijden in `matches` tellen mee, want de tabel kent geen oefenwedstrijden: de competitie, de beker, de play-offs, Europa en de Johan Cruijff Schaal.
  Een afgelaste wedstrijd en een uitgestelde zonder nieuwe datum doen niet mee, dus het formulier schuift door.
  Een uitgestelde wedstrijd met een nieuwe datum is dezelfde wedstrijd, dus de voorspellingen blijven en de deadline schuift mee.
  De eerstvolgende is de eerste die nog niet begon; een wedstrijd zonder bekende aftraptijd telt tot het einde van zijn dag, en zijn formulier blijft dicht met een uitleg.
- **Waarom:** zo hoeft niemand een wedstrijd aan te wijzen, en een nieuwe datum van de importer werkt vanzelf door.
- **Alternatieven:** een eigen lijst van wedstrijden voor het spel (twee bronnen die uit elkaar lopen); de wedstrijd zonder aftraptijd overslaan (het formulier springt dan naar een wedstrijd verderop, en een supporter mist hem).

- **Datum:** 21 november 2026
- **Besluit:** de deadline is de aftrap volgens de klok van de server en de aftraptijd in de database.
  De serveractie controleert hem, en de schrijfopdracht controleert hem nog eens met de klok van de database (`INSERT … SELECT … WHERE kickoff_at > UTC_TIMESTAMP() ON DUPLICATE KEY UPDATE`).
  Schrijft die niets en past die niets aan, dan zegt de pagina dat het formulier dicht is.
- **Waarom:** een trage aanvraag die voor de aftrap begon, mag er na de aftrap niet meer in.
  Eén opdracht is atomair, dus er is geen moment tussen de controle en het schrijven.
- **Alternatieven:** alleen de controle in de serveractie (een trage aanvraag komt er dan nog door).

- **Datum:** 21 november 2026
- **Besluit:** de kaart van een wedstrijd die is begonnen, blijft vier uur staan met de Tag Gesloten (`closedCardHours`), daarna alleen nog de kaart van de volgende wedstrijd.
  De punten van die wedstrijd komen op de kaart "Jouw voorspellingen" (#1449).
- **Waarom:** een wedstrijd met verlenging en strafschoppen duurt ongeveer drie uur, en na afloop zegt "De wedstrijd is begonnen" niets meer.
- **Alternatieven:** de kaart laten staan tot de volgende aftrap (een week lang een zin die niet klopt); hem weghalen zodra de uitslag er is (de supporter ziet zijn voorspelling dan niet meer naast de uitslag).

- **Datum:** 21 november 2026
- **Besluit:** `/fans/prognose` is een openbare pagina die voor iedereen hetzelfde is, behalve het formulier en de voorspelling, die alleen met een sessie komen.
  Hij komt niet in een cache en niet in een index (`Cache-Control: no-store` onder `/fans`, en `X-Robots-Tag` in `proxy.ts`).
  De serveractie roept `requireSupporter` aan, zodat een bezoeker zonder sessie naar het inloggen gaat en een geblokkeerd account niet kan voorspellen.
- **Waarom:** een bezoeker moet zien wat het spel is voordat hij een account maakt.
- **Alternatieven:** de pagina alleen met een sessie tonen (de bezoeker ziet het spel niet).

- **Datum:** 21 november 2026
- **Besluit:** de deadline staat als "Open tot za 16.45", met een punt tussen uren en minuten, zoals het issue vraagt (`kickoffText` in `apps/site/src/fans/prediction.ts`).
  Een wedstrijd erboven toont zijn aftrap met een dubbele punt ("za 21 nov 14:06"), zoals Match dat doet.
- **Waarom:** het ontwerp en het issue schrijven de tijd van de Tag met een punt, en de schrijfwijzer van de redactie noemt een tijd met een dubbele punt, "14:05".
  De Tag is daar een bewuste uitzondering op, die de schrijfwijzer niet noemt.
  Het verschil staat op één kaart, dus een volgend issue kan het gelijktrekken met één wijziging in `kickoffText`.
- **Alternatieven:** de dubbele punt in de Tag (wijkt af van het ontwerp); de punt in Match (raakt elke pagina met een wedstrijd).

## De privacyverklaring zegt wat een account bewaart en welk cookie je krijgt

- **Datum:** 21 november 2026
- **Besluit:** met `FANS_ACCOUNTS` aan zegt `/privacy` bovenaan "De site zet geen cookies, tenzij je inlogt".
  De pagina noemt het cookie `fans-sessie`: een nummer voor de sessie, alleen naar `/fans`, tot 90 dagen na het laatste bezoek en hoogstens een jaar na het inloggen.
  Ze noemt ook het teken in `localStorage` met de schermnaam, waarmee de kop de initialen toont.
  Er komt een deel "Als je een account maakt" (anker `account`) met wat een account bewaart, wat niet, wat anderen zien, hoe lang, wat opheffen doet, wat er met een geblokkeerd account gebeurt en welke mails er komen.
  De getallen (90 dagen, een jaar, 15 minuten, 24 maanden, 30 dagen, 12 maanden) komen in de test uit dezelfde constanten als de code.
  Met accounts uit leest de pagina zoals voorheen.
  De formulieren van Account maken, de pagina Fans en de pagina "Alles wat we van je bewaren" linken naar `/privacy#account`.
- **Waarom:** een supporter moet voor het aanmelden kunnen lezen wat een account bewaart.
  Het cookie is strikt nodig voor een dienst waar de supporter zelf om vraagt en volgt niemand, dus er komt geen cookiemelding en geen aparte cookiepagina.
  De tekst staat alleen bij ingeschakelde accounts, zodat een bezoeker niets leest over een onderdeel dat er niet is.
- **Alternatieven:** een cookiemelding met toestemming (niet nodig voor een noodzakelijk cookie, en ze hindert iedereen); een aparte pagina voor accounts (twee plekken die uit elkaar lopen).
- **Let op:** de hash van het adres van een geblokkeerd account telt na 12 maanden niet meer, maar de rij verdwijnt pas bij de volgende aanmelding of controle van de redactie (`removeOldBlocks`).
  De tekst zegt dat zo.

## De herinnering voor de Prognose gaat de dag voor de aftrap uit, met een afmeldlink zonder inloggen

- **Datum:** 21 november 2026
- **Besluit:** een stap van de import (`sendReminders`) mailt supporters met de herinnering aan, de dag voor de aftrap van de wedstrijd waarvoor het formulier nu open staat.
  Het bericht gaat uit op de dag voor de aftrap, vanaf het Nederlandse uur `FANS_REMINDER_HOUR` (standaard 9) tot middernacht, en hoogstens `FANS_REMINDER_LIMIT` per run (standaard 100); bij de limiet krijgt de redactie één mail.
  Wie al voorspelde, de herinnering uit heeft, geblokkeerd is of voor wie de aftrap onbekend is, krijgt niets, en een afgelaste wedstrijd telt niet mee.
  Het bericht is platte tekst: de aftrap in gewone woorden, één zin, de link naar `/fans/prognose` en onderaan de afmeldlink.
  Het onderwerp is "Voorspel sc Heerenveen – FC Twente", met de thuisclub eerst.
  De link opent `/fans/herinnering/uitzetten` met een code in het adres: het nummer van de supporter, het moment waarop de code verloopt (60 dagen) en een HMAC-SHA-256 met `FANS_REMINDER_SECRET`.
  Een pagina met een knop zet de herinnering uit, zodat een mailscanner de link niet verbruikt; een ongeldige of verlopen code verandert niets en zegt dat de link niet werkt.
  Onder de bevestiging van een opgeslagen voorspelling staat de regel "Een herinnering per e-mail" met de link "Instellen", zolang de herinnering uit staat.
  De privacyverklaring noemt de herinnering, en `SECURITY.md` de code.
- **Waarom:** een aftrap is een moment, dus een herinnering de dag ervoor kan in elke run vallen; één keer per dag zou een wedstrijd missen.
  Vanaf het uur in plaats van alleen in dat uur, omdat de limiet per run de rest naar latere runs schuift, en omdat wie de herinnering om 15.00 aanzet het bericht ook nog wil.
  De afmeldlink werkt zonder inloggen, zodat afmelden even makkelijk is als aanmelden.
  Een code die de server zelf ondertekent, laat niemand de herinnering van een ander uitzetten zonder dat de server een lijst met codes bewaart.
- **Alternatieven:** een herinnering alleen in het uur van de instelling (bij meer supporters dan de limiet per run valt de rest eruit); één keer per dag draaien (een wedstrijd om 12.30 en een om 20.45 vragen een ander moment); een afmeldlink die meteen afmeldt (een mailscanner doet dat voor de supporter); een afmeldlink met een willekeurig token in de database (een tabel erbij zonder reden).
- **Let op:** het bericht gaat uit met `sendMail`, dus de zendlimiet per uur van de hosting en de SPF- en DKIM-records van het zendadres moeten kloppen voordat de Prognose op productie aan gaat (de eigenaar controleert dat bij mijn.host).
  Zonder `FANS_REMINDER_SECRET` stuurt de stap niets en zegt het logboek dat.

- **Datum:** 21 november 2026
- **Besluit:** `supporter_reminders` bewaart per supporter en wedstrijd dat het bericht is verstuurd (`UNIQUE(supporter_id, match_id)`), zonder adres of naam.
  De stap maakt de rij vlak voor het bericht uitgaat en haalt hem weg als het versturen mislukt.
  De rij verdwijnt met het account (`ON DELETE CASCADE`) en met de wedstrijd, en de stap haalt de rijen van wedstrijden van meer dan 30 dagen geleden weg, ook als de Prognose uit staat.
  De pagina "Alles wat we van je bewaren" toont voor hoeveel wedstrijden we een herinnering stuurden.
  De tabel hoort bij de tabellen van het account: de kopie van acceptatie en de dump nemen geen rijen mee.
- **Waarom:** per supporter en wedstrijd hooguit één bericht, ook bij een tweede run, een herstart of een aftrap die naar een andere dag schuift.
  Een mislukt bericht telt niet als verstuurd en wordt bij de volgende run opnieuw geprobeerd.
  Een run die crasht tussen de rij en het bericht, stuurt niets: liever een bericht te weinig dan een dubbel bericht.
  Na drie mislukte berichten achter elkaar stopt de run met versturen, zodat een mailserver die niet antwoordt de import niet ophoudt; de volgende run probeert het opnieuw.
- **Alternatieven:** de rij pas na het versturen maken (een crash daartussen stuurt het bericht dubbel); alleen een tijdvenster zonder bewaren (een herstart stuurt dan dubbel).

## De punten van de Prognose zijn die van de oude Fansite en worden bij het lezen berekend

- **Datum:** 21 november 2026
- **Besluit:** de telling is die van de oude Fansite, ongewijzigd, en staat in één pure functie, `predictionPoints` in `packages/shared/src/prediction-points.ts`.
  De ruststand en de eindstand tellen apart.
  Voor de eindstand: precies goed 20; anders de uitkomst goed 10; daarbovenop 5 als precies één van de twee doelpuntentallen goed is.
  Voor de ruststand de helft naar beneden: 10, 5 en 2.
  Het doelsaldo levert niets op.
  De kaart "Punten" en de uitleg bij een wedstrijd lezen dezelfde constanten (`pointsPerPart`), zodat de tabel en de som niet uit elkaar kunnen lopen.
- **Waarom:** de bewaarde punten van de oude voorspellingen kloppen met deze telling, en de site kan zeggen "de telling van de oude Fansite".
- **Alternatieven:** een eigen telling met punten voor het doelsaldo.

- **Datum:** 21 november 2026
- **Besluit:** voor de uitslag telt de stand na 90 minuten plus blessuretijd (`after_ninety_*` als die er is, anders `goals_*`), ook bij een wedstrijd met verlenging.
  De ruststand telt uit elke bron (`redactie`, `goals`, `oude-fansite`) zodra hij bekend is.
  Een afgelaste of uitgestelde wedstrijd geeft geen punten en telt niet mee in het aantal en het totaal.
  Een wedstrijd zonder bekende ruststand geeft alleen eindpunten: de ruststandpunten zijn dan nog niet bekend, en dat is niet nul.
- **Waarom:** de voorspelling gaat over de eindstand van de reguliere tijd, en een supporter die 1–1 voorspelt, wil geen punten missen omdat er verlenging was.
- **Alternatieven:** de stand na verlenging tellen (een gelijkspel na 90 minuten wordt dan een uitslag die niemand voorspelde).

- **Datum:** 21 november 2026
- **Besluit:** punten worden nooit opgeslagen, ook niet in de tabel `predictions`.
  De lijst van een supporter wordt bij elk bezoek gelezen, zodat een voorspelling die net is opgeslagen er meteen in staat.
  Wat voor iedereen geldt en zwaar is, de cijfers van "Zo deed iedereen het", wordt per wedstrijd vijf minuten gecachet met `cacheForKey`, zodat een gecorrigeerde uitslag ze binnen die tijd corrigeert.
  Een geblokkeerd account telt in die cijfers niet mee, een opgeheven account wel (zijn voorspelling is gedaan).
  Bij minder dan vijf voorspellingen staat alleen het aantal, geen gemiddelde.
- **Waarom:** een gecorrigeerde uitslag corrigeert zo de punten van iedereen zonder herberekening, en een supporter ziet zijn eigen wijziging niet vijf minuten te laat.
- **Alternatieven:** punten bewaren bij de voorspelling en bij een correctie herberekenen; ook de lijst van een supporter cachen (een net opgeslagen voorspelling ontbreekt dan tot vijf minuten).
- **Let op:** de database laat een ruststand alleen toe bij een gespeelde wedstrijd (`matches_half_time_within_the_result`, #1445).
  De ruststandpunten kunnen dus pas verschijnen met de uitslag.
  De functie en de kaart kennen een wedstrijd met alleen een ruststand al; de ruststand eerder invoeren vraagt een wijziging van die regel in een eigen issue.

- **Datum:** 21 november 2026
- **Besluit:** de pagina `/fans/prognose` toont onder de kaart "Volgende wedstrijd" de kaart "Jouw voorspellingen": de laatste vijf wedstrijden, met de link "Alle 13 voorspellingen" naar dezelfde pagina met `?alle=ja`.
  Eronder staat de kaart "Je punten" van de laatste wedstrijd met een uitslag.
  In de smalle kolom staan "Zo deed iedereen het" en "Punten".
  De plekken in de stand en bij een wedstrijd (de twee andere kerncijfers) en de link "Spelregels" komen met #1451 en #1455.
- **Waarom:** het ontwerp wil de lijst kort en de punten in één blik; de plekken hebben een ranglijst nodig die er nog niet is.
- **Alternatieven:** de hele lijst altijd tonen (lang na een seizoen); een aparte pagina voor de lijst (twee plekken die uit elkaar lopen).
- **Later:** de kop van de kaart is op 22 november 2026 veranderd (#1559): "X punten" met "Y voorspellingen" klein erachter, en de regel eronder vervalt (zie _De kop van de kaart Jouw voorspellingen is het totaal_).

- **Datum:** 20 november 2026
- **Besluit:** voor de aftrap toont de wedstrijdpagina alleen het aantal voorspellingen van de Prognose.
  De verdeling komt vanaf de aftrap.
- **Waarom:** zo blijft elke voorspelling van de supporter zelf, en niemand kan de menigte kopiëren.
- **Alternatieven:** de verdeling voor de aftrap tonen, zoals de oude Fansite deed.

- **Datum:** 20 november 2026
- **Besluit:** op bestaande pagina's verschijnen alleen groepscijfers van de Prognose, nooit een persoonlijk beeld of een schermnaam.
- **Waarom:** zo blijft elke publieke pagina voor iedereen gelijk en cachebaar, en blijft alles wat persoonlijk is onder `/fans`.
- **Alternatieven:** een persoonlijke kaart op de wedstrijdpagina zelf.

- **Datum:** 21 november 2026
- **Besluit:** elk spel heeft zijn eigen kaart op de wedstrijdpagina, met het spel als kop en "Van supporters" erboven of eronder, in de volgorde Uitblinker, Prognose, Fjouwer.
  Er is geen gezamenlijke kaart Fans.
  Op de pagina van een wedstrijd met verslag staat de kaart Prognose in de smalle kolom, boven de bronvermelding; op de voorbeschouwing staat hij onder "Onze schutters" en boven "Nieuws".
- **Waarom:** een spel dat uit staat of niets te tonen heeft, laat zo geen gat, en elk issue bouwt zijn eigen kaart zonder die van een ander aan te raken.
- **Alternatieven:** één kaart Fans met een regel per spel.
- **Later:** zie _De kaarten in de smalle kolom van een wedstrijdpagina staan in één sectie_ (26 november 2026): op de voorbeschouwing staat de kaart Prognose onder "Onze schutters" en boven "Onderling" en "Nieuws".
  Op de pagina van een wedstrijd staat hij in de sectie "Van de fans en de bron".
- **Later:** zie _De kaarten van de fans staan op elk scherm direct onder de uitslag_ (30 november 2026): op de pagina van een wedstrijd met verslag staat de kaart Prognose in de rij onder de uitslag, in de sectie "Van de fans".

- **Datum:** 21 november 2026
- **Besluit:** de cijfers van de kaart Prognose komen uit één lezing per wedstrijd (`matchCrowd`), een minuut gecachet voor elk van de twee standen: voor de aftrap en vanaf de aftrap.
  De lezing voor de aftrap bevat alleen het aantal, zodat wat supporters voorspelden dan ook niet in het geheugen van de server staat.
  Bij minder dan vijf voorspellingen staat ook na de wedstrijd alleen het aantal.
  Een eindstand die minder dan drie keer is voorspeld, valt onder "anders".
  Een geblokkeerd account telt niet mee en een opgeheven account wel, volgens `countsInPrognose`, de regel die ook de ranglijsten en "Zo deed iedereen het" gebruiken.
  Of het formulier open staat, bepaalt de pagina zelf bij elk bezoek, omdat het van de klok afhangt en voor iedereen gelijk is.
  De opmaak van de cijfers is het component `PredictionCrowd` in het designsysteem, zodat de gesloten kaart op `/fans/prognose` en de kaart op de oude wedstrijden (#1457) dezelfde tekst en grafieken gebruiken.
- **Waarom:** de pagina van een wedstrijd blijft voor elke bezoeker gelijk en vraagt de database weinig; een minuut houdt de cijfers na de uitslag vers.
- **Alternatieven:** de cijfers bij elk bezoek berekenen (zwaar bij een drukke wedstrijd); vijf minuten cachen (de verdeling staat dan te lang achter de aftrap aan).
- **Later:** sinds _De ranglijst van de Prognose is er per seizoen en per wedstrijd_ (21 november 2026) staan de plekken in de kaart "Je punten" en staat de kaart "Stand" in de smalle kolom.

## De ranglijst van de Prognose is er per seizoen en per wedstrijd

- **Datum:** 21 november 2026
- **Besluit:** de Prognose heeft een ranglijst per seizoen en per wedstrijd, op `/fans/prognose/stand`, met een keuze tussen "Seizoen" en "Per wedstrijd".
  Een weergave zoals "laatste vijf wedstrijden" kan later.
  Een seizoen telt alleen wedstrijden met een uitslag, en een wedstrijd zonder voorspellingen toont één regel tekst.
- **Waarom:** de oude Fansite had er ook twee, en een ranglijst die midden in het seizoen begint, bevoordeelt niemand.
- **Alternatieven:** een doorlopende ranglijst over alle seizoenen.

- **Datum:** 21 november 2026
- **Besluit:** gerangschikt wordt op punten.
  Bij gelijke punten gaat degene met de meeste precieze eindstanden voor, dan degene met de meeste precieze ruststanden, anders delen ze een plaats en wordt het volgende nummer overgeslagen.
- **Waarom:** het beloont wie het vaakst het hele resultaat goed had.
  De oude Fansite zette degene met minder voorspellingen voorop; dat laat wie weinig meedoet hoger eindigen.
- **Alternatieven:** de oude regel (minder voorspellingen eerst).

- **Datum:** 21 november 2026
- **Besluit:** een geblokkeerd account telt nergens meer mee, ook niet in de groepscijfers van een wedstrijd.
  Een supporter die zijn schermnaam niet toont (de schakelaar "Naam in de standen") heeft geen rij maar telt wel mee in het aantal ("9e van 54") en in de groepscijfers.
  Een opgeheven account heeft geen naam en dus geen rij, maar zijn voorspelling telt mee in het aantal.
  Die regel staat op één plek, `countsInPrognose` en `hasRankingRow` in `apps/site/src/fans/prediction-results.ts`, zodat de stand, de plekken en de groepscijfers van de wedstrijdpagina hetzelfde beslissen.
- **Waarom:** zo zijn de cijfers eerlijk, en het volgt de Uitblinker, waar de cijfers van een geblokkeerd account ook niet meer meetellen.
- **Alternatieven:** een geblokkeerd account in de groepscijfers laten, zonder rij.

- **Datum:** 21 november 2026
- **Besluit:** de plaatsen gaan over de rijen die te zien zijn: wie zijn naam verbergt, neemt geen plaats in.
  Het getal achter "van" is wel iedereen die meetelt.
- **Waarom:** de tabel heeft zo geen gaten in de nummers die verraden dat iemand zijn naam verborg.
- **Alternatieven:** de plaats onder iedereen die meetelt berekenen, met gaten in de tabel.

- **Datum:** 21 november 2026
- **Besluit:** er is geen minimumaantal wedstrijden.
  De kolom V laat zien hoeveel voorspellingen een totaal waard is.
- **Waarom:** een drempel schrikt nieuwe supporters af en vraagt om een uitleg.
- **Alternatieven:** een minimum van enkele wedstrijden.

- **Datum:** 21 november 2026
- **Besluit:** de ranglijst wordt per seizoen en per wedstrijd vijf minuten gecachet met `cacheForKey`, en de lijsten van seizoenen en wedstrijden ook.
  Een adres met een seizoen of wedstrijd die geen voorspellingen heeft, leest de cache niet: de sleutels komen alleen uit die lijsten.
  De keuze werkt zonder JavaScript: de wedstrijd kiest een gewoon formulier met de knop "Toon", het seizoen de SeasonPicker, en de keuze tussen "Seizoen" en "Per wedstrijd" is zonder script twee gewone links.
  Het adres van een seizoen is `?seizoen=2026-27`, zoals bij de andere pagina's met een seizoen.
- **Waarom:** een bezoeker kan elk adres verzinnen, en een sleutel per adres vult het geheugen van de server.
- **Alternatieven:** de ranglijst bij elk bezoek berekenen (zwaar na een seizoen met veel voorspellingen).
- **Later:** zie _Stand Prognose wisselt met SwitchLinks_ (25 november 2026, #1660): de keuze tussen "Seizoen" en "Per wedstrijd" is de gewone schakelaar, ook zonder JavaScript.

- **Datum:** 21 november 2026
- **Besluit:** kaarten in de smalle kolom naast een hoofdkaart gebruiken het zachte oppervlak van Card.
  De stand is daarop de uitzondering en gebruikt het sterke oppervlak, met de rij van de supporter in een diepere blauwe tint en "Jij" achter de schermnaam.
- **Waarom:** de stand is de kaart waar het oog heen moet, en de andere kaarten zijn bijzaak.
- **Alternatieven:** alle kaarten in de smalle kolom wit of zand.

- **Datum:** 21 november 2026
- **Besluit:** de lijsten Eruit en Erin van een wissel volgen de gekozen kant en de minuut, en één regel zegt wie er op een minuut op het veld staat of op de bank zit: `squadAt` in `packages/shared/src/match-report.ts`.
  De server (`play`), het volledige formulier (`squadOnRows` in `apps/site/src/beheer/report-fields.ts`, waar `playersOnPitch` nu op leunt) en het scherm Bijhouden gebruiken die ene functie.
  Met JavaScript toont Bijhouden alleen spelers van het gekozen team, zonder teamnaam, en het volledige formulier laat in Erin ook weg wie al in een andere wissel erin komt of van het veld is gestuurd.
  Een speler die niet meer past blijft met een toelichting in de lijst; een andere kant maakt de gekozen spelers leeg, met een regel met `role="status"`.
  Zonder JavaScript blijft alles zoals het was, en de server weigert nu ook op het scherm Bijhouden een wissel die niet kan, met de fout bij Eruit of Erin.
- **Waarom:** een lijst van beide teams met de teamnaam in elke keuze is lang en traag te lezen, en een wissel die niet kan merkt de redacteur anders pas na het opslaan.
  Eén regel voorkomt dat de lijst en de server van mening verschillen.
- **Later:** het scherm Bijhouden bewaarde tot nu toe een wissel die een regel afkeurde (zoals een speler die eruit gaat zonder op het veld te staan) en vroeg om controle in het volledige formulier.
  Voor een wissel geldt dat niet meer: die wordt geweigerd.
  Een doelpunt en een kaart blijven bewaard.
- **Alternatieven:** de keuzes niet beperken en alleen de server laten weigeren; zonder JavaScript een tweede stap voor de kant en de minuut; een gekozen speler die niet meer past stilletjes uit de lijst halen; de gekozen spelers behouden bij een andere kant.

- **Datum:** 22 november 2026
- **Besluit:** de voorpagina heeft één kaart Fans, met een rij per spel dat aan staat en nu open is.
  De kaart is openbaar en voor elke bezoeker gelijk: er staat niets persoonlijks in, ook niet of de bezoeker al heeft voorspeld.
  De kaart staat in de smalle kolom, onder de wedstrijden en de stand en boven het forum, op het zachte oppervlak en zonder watermerk, want het is geen kaart van een spel.
  De rij van de Prognose komt uit dezelfde regel als het formulier (`predictionMatches`) en heeft geen eigen regel.
  De kaart leest de wedstrijd in de lezing die de voorpagina al doet, en leest geen cookie: zo blijft de pagina voor iedereen gelijk.
  Staan accounts of het spel uit, is er geen open wedstrijd of is de aftraptijd onbekend, dan is er geen rij, en zonder rij ook geen kaart.
  De rij komt uit het component OpenGameList: de naam van het spel, een gedachtestreepje, één zin, en de link aan het eind.
- **Waarom:** de voorpagina blijft zo cachebaar, en een bezoeker ziet in één oogopslag wat er te doen is.
  Persoonlijke gegevens horen onder `/fans`.
- **Alternatieven:** een kaart per spel op de voorpagina; een persoonlijke kaart voor wie is ingelogd.
- **Later:** op 25 november 2026 is de kaart Fans vervangen door een kleine kaart per open spel, en is `OpenGameList` weg (zie _Elk open spel heeft een kleine kaart op de voorpagina, onder het forum_, #1645).
  De kaarten blijven openbaar, voor iedereen gelijk en zonder cookie.

## De regels van alle spellen staan op één pagina

- **Datum:** 20 november 2026
- **Besluit:** de regels van alle spellen staan op `/fans/spelregels`, elk onderdeel in een eigen kaart met een anker (`#prognose`, `#uitblinker`, `#account`).
  Een kaart verschijnt alleen als het onderdeel aan staat, en dan staat hij ook in de balk "Op deze pagina".
  De pagina is er zodra accounts aan staan, ook als geen spel aan staat, en is openbaar en indexeerbaar.
  Ze staat niet in de balk met spellen van Fans, maar is te bereiken met "Spelregels van alle spellen" op `/fans`, met "Spelregels" onder het formulier van de Prognose, op de kaarten met de punten en de voorspellingen, en onder de stand.
- **Waarom:** een supporter zoekt de regels op één plek, en een onderdeel dat uit staat, hoort er niet te staan.
- **Alternatieven:** een regelpagina per spel.

- **Datum:** 22 november 2026
- **Besluit:** de telling en het voorbeeld op de pagina komen uit dezelfde getallen als de punten zelf: de tabel uit `pointsPerPart` en de vijf voorbeeldvoorspellingen uit `predictionPoints` (`apps/site/src/fans/prediction-rules.ts`).
  Een test controleert dat het voorbeeld 30, 17, 12, 5 en 5 punten geeft.
  De regel voor gelijke punten is dezelfde als die van de stand.
- **Waarom:** de pagina kan zo niet anders zeggen dan het spel doet.
- **Alternatieven:** de bedragen in de tekst typen.

## De spelerspagina toont de cijfers van supporters, per seizoen en per wedstrijd

- **Datum:** 22 november 2026
- **Besluit:** het seizoencijfer is het gemiddelde van alle cijfers die de speler dat seizoen kreeg, zoals op de oude Fansite, en niet het gemiddelde van de gemiddelden van de wedstrijden.
  Een seizoen staat er vanaf drie wedstrijden met minstens vijf cijfers, een wedstrijd in de lijst vanaf vijf cijfers.
  Dit geldt voor oude en nieuwe cijfers.
  W telt de wedstrijden met minstens vijf cijfers en C alle cijfers van het seizoen.
  De seizoenen 1998/99 tot 2000/01 hebben alleen een seizoencijfer, met een streepje in W en C, en vallen niet onder de drempel.
  De kaart "Cijfers van supporters" staat na "Per seizoen" en voor de loopbaan, met het watermerk van de Uitblinker, en alleen als de instelling van de Uitblinker aan staat en de speler minstens één seizoen heeft om te tonen.
  De lijst "De laatste wedstrijden" heeft de laatste vijf wedstrijden met minstens vijf cijfers, en het label "Uitblinker" waar zijn gemiddelde het hoogste was van de spelers met minstens vijf cijfers in die wedstrijd.
  Onder de tabellen staat de bron "Cijfers van bezoekers van de Fansite, 2001 tot 2007." zodra een getal van de oude Fansite komt.
- **Waarom:** zo vergelijk je een seizoen van nu met een van 2003, en de drempels voorkomen dat een gemiddelde van twee cijfers voor waar doorgaat.
  Een speler met te weinig cijfers krijgt geen kaart, want een lege kaart zegt niets.
- **Alternatieven:** het gemiddelde van de wedstrijdgemiddelden (een wedstrijd met weinig cijfers weegt dan even zwaar); geen drempel; de kaart tonen met een lijst wedstrijden maar zonder seizoen.
- **Let op:** het getal komt uit `match_player_ratings` en `old_season_ratings` (#1465) en wordt in `apps/site/src/player-ratings.ts` berekend, op één plek, zodat de ranglijst (#1474) en de wedstrijdpagina (#1467) hetzelfde kunnen gebruiken.
  De pagina leest de cijfers van een speler via al zijn rijen in `players`, zodat een speler met meer dan één seizoen één lijst krijgt.

## De kaart "Wat supporters toen voorspelden" staat bij de oude wedstrijden, achter de schakelaar van de Prognose

- **Datum:** 22 november 2026
- **Besluit:** de pagina van een wedstrijd van de oude Fansite (`dataSource` is `oude-fansite`) toont de kaart Prognose met de aantallen van toen, op de plek van de kaart van de Prognose van nu: in de smalle kolom na de opstellingen en vóór Nieuws.
  Onder de kop "Prognose" staat "Wat supporters toen voorspelden", dan het aantal, de balk met winst, gelijk en verlies voor sc Heerenveen, de lijst "Meest voorspelde eindstanden" en de bronregel "Voorspellingen van bezoekers van de Fansite, 2001 tot 2007." in kleine letters.
  De kaart gebruikt `PredictionCrowd`, met dezelfde drempels als de kaart van nu (onder vijf voorspellingen alleen het aantal, een stand met minder dan drie voorspellingen onder "anders"), en zonder de kerncijfers over punten en gemiddelde.
  Hij staat achter de schakelaar van de Prognose: staat het onderdeel uit, dan is er geen kaart en vraagt de pagina de aantallen niet op.
  Een wedstrijd zonder oude voorspellingen heeft geen kaart.
  De aantallen komen één keer per minuut per wedstrijd uit de database (`oldMatchCrowd`), zoals bij de kaart van nu.
- **Waarom:** het zijn gegevens van hetzelfde spel, dus ze komen samen met het spel online.
  Een oude wedstrijd heeft geen formulier en geen stand meer, dus de kaart toont alleen wat supporters toen voorspelden.
- **Alternatieven:** de oude aantallen altijd tonen; ze op de nieuwe kaart zetten met de punten (de oude punten komen niet terug).
- **Later:** zie _De kaarten van de fans staan op elk scherm direct onder de uitslag_ (30 november 2026): de kaart staat in de rij onder de uitslag, voor de opstelling.

## De kaart Uitblinker staat bij de oude wedstrijden, achter de schakelaar van de Uitblinker

- **Datum:** 20 november 2026
- **Besluit:** de uitblinker van een wedstrijd is de speler met het hoogste gemiddelde bij minstens vijf cijfers.
  Bij gelijk gemiddelde wint de speler met minder cijfers.
- **Waarom:** dit is de regel van de oude Fansite, en een uitblinker op twee cijfers zegt niets.
- **Alternatieven:** bij gelijk gemiddelde twee uitblinkers; een andere drempel.
- **Later:** zie _De tabel van de Uitblinker staat op gemiddelde, de beste bovenaan_ (22 november 2026): bij een gelijk gemiddelde wint de speler met meer cijfers, en de tabel staat op gemiddelde in plaats van in de volgorde van de opstelling.

- **Datum:** 20 november 2026
- **Besluit:** de wedstrijdpagina krijgt een kaart per spel van supporters (Uitblinker, Prognose, Fjouwer), elk met als meta "Van supporters", en geen kaart "Fans" voor alles samen.
  De kaarten staan in de smalle kolom na de opstellingen en vóór Nieuws, in die volgorde.
- **Waarom:** een bezoeker zoekt het spel, en niet het hoofdstuk.
  Een spel dat uit staat of niets te tonen heeft, laat dan geen lege kaart achter.
- **Alternatieven:** één kaart Fans met drie delen.
- **Later:** zie _De kaarten van de fans staan op elk scherm direct onder de uitslag_ (30 november 2026): de kaarten staan in de rij onder de uitslag, voor de opstelling, in dezelfde volgorde.

- **Datum:** 22 november 2026
- **Besluit:** de pagina van een wedstrijd van de oude Fansite (`dataSource` is `oude-fansite`) toont de kaart Uitblinker met de cijfers van toen, vóór de kaart Prognose.
  Bovenaan staat de zegel Winner met het label "Uitblinker van de wedstrijd", de naam en "Gemiddelde van 31 cijfers".
  Heeft geen enkele speler vijf cijfers, dan is er geen zegel en staat er alleen de tabel.
  Daaronder staat een tabel met een bijschrift en de kolommen Speler, Gem en Cijfers, in de volgorde van de opstelling uit het verslag.
  De uitblinker heeft in zijn regel het label "Uitblinker" in tekst.
  Een speler met minder dan vijf cijfers heeft in Gem de tekst "nog te weinig cijfers" en geen gemiddelde.
  Een speler die niet in de opstelling van het verslag staat, bijvoorbeeld omdat hij niet meer in de selectie zit, komt achteraan, op naam.
  Onder de tabel staat "Cijfers van bezoekers van de Fansite, 2001 tot 2007." in kleine letters.
  De kaart staat achter de schakelaar van de Uitblinker (`FANS_UITBLINKER`): staat het onderdeel uit, dan is er geen kaart en vraagt de pagina de cijfers niet op.
  Een wedstrijd zonder cijfers heeft geen kaart.
  De gemiddelden en de aantallen komen één keer per minuut per wedstrijd uit `match_player_ratings` (`oldMatchRatings`), alleen die van de oude Fansite; de nieuwe cijfers komen met #1472.
  De trainer staat er nog niet in: zijn cijfer komt met #1479.
- **Waarom:** het zijn gegevens van hetzelfde spel, dus ze komen samen met het spel online.
  De kolom Cijfers laat zien waarom een speler geen gemiddelde heeft.
- **Alternatieven:** alleen de uitblinker tonen, zonder tabel; de cijfers op de kaart van de Prognose zetten.
- **Later:** sinds _De wedstrijdpagina toont de nieuwe cijfers pas als het venster sluit_ (22 november 2026) heeft ook een nieuwe wedstrijd deze kaart, zonder bronregel, en lezen beide dezelfde tabel en dezelfde tabelweergave.
- **Later:** zie _De trainer staat als laatste regel in de tabel met gemiddelden_ (22 november 2026): de trainer staat nu als laatste regel in de tabel van de kaart, met de cijfers van toen en dezelfde bronregel.

## Een supporter geeft elke speler van de laatste wedstrijd die 30 minuten of langer speelde een cijfer

- **Datum:** 20 november 2026
- **Besluit:** een supporter beoordeelt elke speler die 30 minuten of langer speelde, met een geheel cijfer van 1 tot 10.
  Alle spelers in de lijst moeten een cijfer krijgen, en de cijfers zijn te wijzigen tot het venster sluit.
  Het venster loopt tot de volgende aanvang, en duurt zeven dagen als langste.
- **Waarom:** zo krijgt elke speler evenveel cijfers in een wedstrijd en zijn de gemiddelden eerlijk te vergelijken.
  Een invaller van vijf minuten is niet te beoordelen.
  Zeven dagen houdt de zomer niet maanden open.
  #38 stelde 48 uur voor; dat is te kort voor wie de wedstrijd pas later terugkijkt.
- **Alternatieven:** een cijfer voor een deel van de spelers (ongelijke aantallen cijfers); geen wijzigen (zoals vroeger); 48 uur.

## De kaarten naast het hoofdvlak van een spel hebben het zachte oppervlak, en meldingen zijn altijd de Notice

- **Datum:** 20 november 2026
- **Besluit:** de kaarten naast het hoofdvlak van de spellen gebruiken het zachte oppervlak, en alleen een stand gebruikt het sterke.
  Meldingen zijn altijd de Notice, ook bij succes en bij een limiet, zonder groene of rode vlakken.
  Fouten staan in een ErrorSummary.
- **Waarom:** de hele site gebruikt een kaart voor één onderwerp en een Notice voor een mededeling.
  Een eigen kleur voor goed en fout zou de site rommelig maken, en kleur alleen is geen teken.
- **Alternatieven:** witte of zandkleurige kaarten in de smalle kolom; groene en rode meldingen.
- **Later:** zie _Een kaart van een spel is wit, met het watermerk en de kop in de kleur van het spel_ in `designsysteem.md` (25 november 2026, #1648).
  Een kaart van een spel in de smalle kolom, ook de stand, is nu wit; een kaart zonder spel houdt haar vlak, en de regel over de Notice blijft.

## Het venster van de Uitblinker sluit op de eerstvolgende bekende aanvang of na zeven dagen, en de server beslist twee keer

- **Datum:** 22 november 2026
- **Besluit:** de laatste gespeelde wedstrijd is de wedstrijd van het venster.
  Het venster opent als het verslag af is (`playerMinutes` geeft dan minuten) en sluit op de eerste bekende aanvang van een latere wedstrijd die nog niet is gespeeld, of zeven dagen na de aanvang van de wedstrijd zelf, wat het eerst komt.
  Is de aanvang niet bekend, dan telt het begin van de dag (UTC).
  De regel staat op één plek, `packages/db/src/rating-window.ts`, zodat de site en de import dezelfde vraag stellen.
  De server beslist in de actie, en nogmaals in de `INSERT`: die selecteert alleen rijen als `UTC_TIMESTAMP()` voor het sluitmoment ligt, de wedstrijd gespeeld is, de speler van ons is en het account vóór de aanvang bestond en niet geblokkeerd is.
  Een trage aanvraag komt er zo niet na het sluiten doorheen.
  De lijst bevat de spelers van ons uit het verslag met minstens 30 minuten (`ratingMinimumMinutes`), op naam gesorteerd; een cijfer hoort bij de verschijning in het verslag (`player_ratings.appearance_id`).
  De cijfers van een opgeheven account blijven anoniem staan (`ON DELETE SET NULL`), die van een geblokkeerd account tellen niet mee in de gemiddelden.
- **Waarom:** de aanvang van de volgende wedstrijd is wat een supporter zelf verwacht, en zeven dagen vangt een wedstrijd zonder bekende vervolgwedstrijd op.
  De tweede controle in de `INSERT` is de enige die niet voorbij te lopen is met een trage aanvraag, zoals bij de Prognose.
- **Alternatieven:** het venster aan de klok van de applicatie binden (een trage aanvraag glipt erdoorheen); een eigen kolom met het sluitmoment (die kan van de wedstrijden afwijken als een aanvang verschuift).
- **Let op:** het formulier heeft nog geen cijfer voor de trainer (#1478), dus de teller en de teksten tellen alleen spelers.
- **Later:** zie _De hoofdtrainer krijgt in de Uitblinker een cijfer, als laatste groep van het formulier_ (22 november 2026): het formulier, de teller en de teksten tellen de trainer nu mee.

## De import sluit het venster en zet de gemiddelden in `match_player_ratings`

- **Datum:** 22 november 2026
- **Besluit:** een stap van elke run van de import (`closeRatingWindows`) schrijft voor elke wedstrijd met cijfers van supporters, waarvan het venster dicht is en die nog geen gemiddelden met de bron `fans` heeft, het gemiddelde, het aantal en de spreiding per speler naar `match_player_ratings`.
  De stap doet niets als `FANS_UITBLINKER` of `FANS_ACCOUNTS` uit staat, en een tweede keer draaien verandert niets.
  Een fout in de stap is een waarschuwing in het logboek en geen mislukte import.
  Er is geen tweede tabel voor de gemiddelden: `match_player_ratings` heeft de bron `fans` al sinds #1465.
- **Waarom:** de pagina's lezen zo één kleine tabel, voor oude en nieuwe cijfers samen, zoals #1465 het bedoelde.
  De run draait elk kwartier, en het venster sluit op een aanvang.
- **Alternatieven:** een eigen cron-taak naast de import (nog een proces om te bewaken); de gemiddelden elke keer uit `player_ratings` uitrekenen.

## De pagina van de Uitblinker bewaart niets halverwege en laat na het opslaan alleen de eigen cijfers zien

- **Datum:** 22 november 2026
- **Besluit:** het formulier is een gewone `POST` met een serveractie.
  Met een gat in de cijfers bewaart de server niets en geeft de ingevulde cijfers en een fout per speler terug; de pagina toont een ErrorSummary "Nog 2 cijfers" met een link naar elke schaal.
  Na het opslaan stuurt de actie de supporter door naar de pagina, die de Notice met het sluitmoment, de knop "Wijzigen" en een tabel met alleen de eigen cijfers toont.
  "Wijzigen" is een formulier met `GET` en `wijzigen=1`, dat werkt zonder JavaScript.
  De teller "Nog 9 van 15 te gaan" komt alleen met JavaScript en is een status.
  Een schaal heeft de naam "Cijfer voor `<speler>`" en geen `required`, zodat de eigen fouten van de server tonen en niet die van de browser.
  Een cijfer van de supporter staat ook op "Alles wat we van je bewaren" (`ratingData`), en `player_ratings` komt in het exportplan met `supporter_id` als `NULL`.
  De pagina krijgt `noindex`, zoals de Prognose.
- **Waarom:** zo werkt alles zonder JavaScript, en blijven de gemiddelden en de cijfers van anderen uit beeld tot het venster dicht is (de tussenstand komt met #1472).
- **Alternatieven:** een cijfer direct bij het kiezen opslaan (halve formulieren, ongelijke aantallen cijfers); de ingevulde cijfers na een fout wissen.
- **Later:** sinds _De wedstrijdpagina toont de nieuwe cijfers pas als het venster sluit_ (22 november 2026) toont de tabel na het opslaan ook de kolom Gem met de tussenstand, en heet het bijschrift "Jouw cijfers en de tussenstand".

## De wedstrijdpagina toont de nieuwe cijfers pas als het venster sluit

- **Datum:** 22 november 2026
- **Besluit:** de kaart Uitblinker op de pagina van een nieuwe wedstrijd is voor iedereen gelijk.
  Zolang het venster openstaat, zegt de kaart hoeveel supporters al cijfers gaven en wanneer de uitslag komt ("De uitslag staat hier vanaf donderdag 26 november, 20.00 uur").
  Er staat een link "Geef je cijfers", en er zijn geen gemiddelden en geen zegel.
  Zonder cijfers is er geen kaart.
  Is het venster dicht, dan staat er de zegel "Uitblinker van de wedstrijd", dezelfde tabel als bij een oude wedstrijd (Speler, Gem, Cijfers, de regels van vijf cijfers en van het aantal cijfers bij een gelijk gemiddelde; sinds 22 november 2026 meer cijfers eerst, zie _De tabel van de Uitblinker staat op gemiddelde, de beste bovenaan_) en "31 supporters gaven cijfers.".
  Gaven er minder dan vijf supporters cijfers, dan staat alleen het aantal.
  Een nieuwe wedstrijd heeft geen bronregel: de cijfers zijn die van onze eigen supporters.
  De kaart leest de gemiddelden van de bron `fans` uit `match_player_ratings`, die de import schrijft als het venster sluit, en het aantal van het venster één keer per minuut; nooit losse cijfers.
  De schakelaar van de Uitblinker zet de kaart uit, voor nieuwe en voor oude wedstrijden.
  Op `/fans/uitblinker` ziet een supporter die alle cijfers gaf de tussenstand in de kolom Gem (Speler, Jij, Gem), met de uitblinker in tekst gemarkeerd; een speler met minder dan vijf cijfers heeft "nog te weinig cijfers".
  Is het venster dicht, dan staat onder de kaart "Volgende wedstrijd" de uitslag voor iedereen, en in de smalle kolom de zachte kaart "Uitblinkers 2026/27" met een regel per wedstrijd (component `WinnerList`).
  Op `/fans` toont de kaart van de Uitblinker de zegel "Uitblinker vorige wedstrijd" van de laatste wedstrijd met een uitslag.
- **Waarom:** de pagina van een wedstrijd blijft zo voor iedereen gelijk en te cachen, en wie meedoet, krijgt zijn beloning op een pagina die niet gecachet wordt.
  De gemiddelden verschijnen pas als het venster sluit, anders sturen ze de cijfers die nog komen.
- **Alternatieven:** de gemiddelden tijdens het venster tonen (de cijfers worden dan beïnvloed); ze op de wedstrijdpagina tonen voor wie is ingelogd (een pagina die per persoon verschilt).
- **Let op:** een venster dat gesloten is, maar waarvan de import de gemiddelden nog niet schreef (hoogstens een kwartier), toont geen kaart op de wedstrijdpagina.
  De trainer staat er niet in; die komt met #1479.
- **Later:** zie _De trainer staat als laatste regel in de tabel met gemiddelden_ (22 november 2026): de trainer staat nu als laatste regel in de tabel met gemiddelden, op de wedstrijdpagina en op `/fans/uitblinker`.
- **Later:** zie _Op de pagina Uitblinker staat altijd de kaart Eerdere winnaars_ (25 november 2026): de sterke kaart "Eerdere winnaars" vervangt de zachte kaart en staat er altijd, ook zonder uitblinker.

## Spelers › Cijfers rangschikt de seizoencijfers, en de Uitblinker van het jaar heeft een eigen pagina

- **Datum:** 22 november 2026
- **Besluit:** de kaart "Cijfers van supporters" staat op Spelers › Cijfers onder de kaarten die er al zijn, in de brede kolom, met een eigen seizoenkeuze die `?seizoen=` op dezelfde pagina gebruikt.
  Die keuze loopt over de seizoenen met cijfers en het lopende seizoen, ook voor seizoenen van vóór de wedstrijden in de database, en volgt het seizoen van de pagina zolang je niets kiest.
  De tabel heeft de kolommen #, Speler, W en Gem van hoog naar laag op seizoencijfer, met dezelfde regel als op de spelerspagina: het gemiddelde van alle cijfers van het seizoen, vanaf drie wedstrijden met minstens vijf cijfers.
  Bij een gelijk gemiddelde gaat de speler met minder cijfers voor, en gelijke spelers delen een plaats.
  Dat is de regel van de ranglijst, die ook na de beslissing van 22 november 2026 over de uitblinker van een wedstrijd (meer cijfers eerst) zo blijft.
  De seizoenen 1998/99 tot 2000/01 staan er met hun seizoencijfer en een streepje in W, ook zonder de drempel.
  Heeft het gekozen seizoen geen speler die telt, dan staat er "Dit seizoen zijn er nog geen cijfers." in plaats van de tabel.
  Onder de tabel staat de bron van de oude Fansite bij een oud seizoen, en altijd de link "Uitblinker van het jaar" naar `/fans/uitblinker/van-het-jaar`, ook vanaf de zachte kaart "Uitblinkers 2026/27" op `/fans/uitblinker`.
  Die pagina heeft één kaart met een tabel Seizoen, Speler en Gem, het nieuwste seizoen eerst.
  De acht uitblinkers van 1998/99 tot 2005/06 komen uit `old_season_winners` (#1465), met hun seizoencijfer erbij waar we dat hebben.
  Vanaf 2006/07 is het de speler met het hoogste seizoencijfer onder de spelers met minstens zes wedstrijden met minstens vijf cijfers, en bij een gelijk gemiddelde gaat de speler met minder cijfers voor.
  Een seizoen krijgt zijn uitblinker pas als het voorbij is: alle wedstrijden zijn gespeeld en het venster van de laatste is gesloten, zeven dagen na het begin ervan.
  Tot dan, en voor het lopende seizoen, staat er "Na het seizoen".
  Staat de lijst met de acht namen nog leeg, dan leidt de pagina niemand af uit de hoogste gemiddelden van die jaren: zij toont alleen het lopende seizoen.
  Zet de instelling van de Uitblinker uit, dan is de kaart weg en antwoordt de pagina "niet gevonden".
- **Waarom:** zo lopen oud en nieuw door elkaar, zoals de oude Fansite beloofde, en houdt een eigen pagina Spelers › Cijfers kort.
  Een eigen seizoenkeuze in de kaart laat de oude seizoenen zien zonder dat de hele pagina daarvoor een adres per seizoen nodig heeft, en een speler moet voor de titel meer wedstrijden hebben dan voor een seizoencijfer, zodat de titel iets waard is.
- **Alternatieven:** de kaart het seizoen van de pagina laten volgen zonder eigen keuze (de seizoenen vóór de wedstrijden in de database ontbreken dan); een eigen puntentelling per speler; de uitblinker meteen na de laatste wedstrijd kiezen; de lijst onder de ranglijst.
- **Let op:** `apps/site/src/fans/season-ratings.ts` rekent alles uit de gemiddelden en tellingen in `match_player_ratings`, `old_season_ratings` en `old_season_winners` uit, nooit uit losse cijfers, en de gegevens worden één keer per minuut gelezen.
  De pagina's blijven daardoor te cachen.
  De trainer staat er niet in en wordt nooit de uitblinker; zijn cijfer hoort bij #1479.
- **Later:** zie _De Uitblinker van het jaar is de speler met het hoogste seizoencijfer, ook voor de oude seizoenen_ (22 november 2026): de acht uitblinkers komen niet meer uit `old_season_winners`, de drempel van zes wedstrijden is die van drie, en bij een gelijk seizoencijfer staan beide spelers er.
- **Later:** zie _De pagina Uitblinker van het jaar toont een kaart per seizoen en de Uitblinker van de Uitblinkers_ (24 november 2026): de pagina heeft geen tabel meer.
- **Later:** sinds 25 november 2026 toont de tabel eerst vijf spelers, met de rest achter een uitklapper (zie _De ranglijst van de fans op Spelers › Cijfers toont de top 5_, #1647).
- **Later:** zie _Op de pagina Uitblinker staat altijd de kaart Eerdere winnaars_ (25 november 2026): de sterke kaart "Eerdere winnaars" vervangt de zachte kaart en staat er altijd, ook zonder uitblinker.
- **Later:** zie _De kaart Cijfers van de fans volgt het seizoen van de pagina_ (26 november 2026): de eigen seizoenkeuze en `?seizoen=` zijn weg.

## De hoofdtrainer krijgt in de Uitblinker een cijfer, als laatste groep van het formulier

- **Datum:** 22 november 2026
- **Besluit:** een supporter geeft na een wedstrijd ook de hoofdtrainer een cijfer, als laatste groep van het formulier, na de spelers (#1478).
  De trainer is de ene persoon van `staff` met de rol `coach` die de dag van de wedstrijd zeker had (`findRatingCoach`, die `staffOnDay` gebruikt).
  Ligt de dag in een gat, of hebben twee mensen hem zeker of mogelijk, zoals bij een interim, dan heeft de wedstrijd geen trainer, geen groep en geen verplicht cijfer.
  Het verslag noemt geen trainer, dus een dag met twee kandidaten kiest niemand.
  De groep heeft de naam "Cijfer voor trainer `<naam>`" met "Trainer" als kleine regel onder de naam, dezelfde schaal van 1 tot 10 en dezelfde fout als bij een speler.
  Het cijfer is verplicht, en de teller, de ErrorSummary, de kaart op `/fans` ("Geef 14 spelers en de trainer een cijfer.") en de inleiding tellen hem mee.
  In de tabel "Jouw cijfers en de tussenstand" staat hij als laatste regel, na een zwaardere lijn, als "Robin Veldman (trainer)", met zijn eigen cijfer en een streepje bij de tussenstand, want zijn gemiddelde komt met #1479.
  Het cijfer staat in een eigen tabel, `coach_ratings` (migratie 0105), met de wedstrijd, de persoon van `staff` en de supporter, uniek per supporter en wedstrijd.
  Een opgeheven account laat het cijfer anoniem staan (`ON DELETE SET NULL`), en de tabel komt in het exportplan met `supporter_id` als `NULL`.
  De cijfers van spelers en trainer worden in één transactie geschreven, met dezelfde controle van het venster, zodat het ene niet zonder het andere wordt bewaard.
  Als het venster sluit, zet dezelfde stap van de import de gemiddelden van de trainer in `match_coach_ratings` met de bron `fans`; de trainer komt nooit in `match_player_ratings` en is dus nooit de uitblinker.
  Het tonen van die gemiddelden komt met #1479.
- **Waarom:** de oude Fansite deed dat ook, de staf staat al in de database, en een prijs voor de beste speler hoort niet naar de trainer te gaan.
  Een eigen tabel houdt de trainer uit de gemiddelden van de spelers, zonder dat elke vraag naar de uitblinker hem eruit moet filteren.
  Een dag met twee kandidaten laat de groep weg, zodat er geen cijfer komt voor een persoon die we niet kennen.
- **Alternatieven:** de trainer als speler in `player_ratings` (de uitblinker moet hem dan weglaten); de trainer alleen per seizoen beoordelen; een trainer kiezen bij twee kandidaten (een cijfer voor iemand die misschien niet coachte).
- **Later:** zie _De trainer staat als laatste regel in de tabel met gemiddelden_ (22 november 2026): de trainer staat nu als laatste regel in de tabel, ook in je eigen tabel met de tussenstand, waar de plek van zijn gemiddelde niet meer een streepje is.

## De cijfers van een geblokkeerd account tellen niet meer mee

- **Datum:** 22 november 2026
- **Besluit:** de cijfers van een geblokkeerd account tellen niet mee in de gemiddelden en de ranglijsten, en ze blijven bewaard, zodat vrijgeven ze terugbrengt.
  Blokkeert of geeft de redactie een account vrij, dan rekent de site de gemiddelden van de wedstrijden waarin dat account cijfers gaf opnieuw uit, voor alle seizoenen, in dezelfde actie (`recountRatingsOf` in `packages/db/src/rating-window.ts`).
  Een wedstrijd waarvan het venster nog openstaat, blijft aan de stap van de import, die het gemiddelde schrijft als het venster sluit.
  `closeRatingWindows` en de herberekening gebruiken dezelfde functie, `writeAverages`, die de rijen van de bron `fans` van de wedstrijd weghaalt en opnieuw schrijft.
  Een speler zonder cijfers over heeft dan geen rij meer.
  De uitblinker en de drempel van vijf cijfers volgen uit de nieuwe rijen, want de pagina's rekenen ze uit die rijen uit.
  Staat de instelling van de Uitblinker uit, dan doet de herberekening niets.
  `closeAccount` zet bij een geblokkeerd account `player_ratings.blocked` op waar, een markering zonder naam of adres, zodat de cijfers na het opheffen blijven wegblijven.
  Een account dat eerder was vrijgegeven, geeft zijn cijfers geen markering.
  Het exportplan zet `blocked` ook op waar voor het cijfer van een account dat nu geblokkeerd is, zodat de kopie van acceptatie dezelfde gemiddelden geeft.
- **Waarom:** een blokkade bij misbruik moet de gemiddelden schoonhouden, en een vergissing moet te herstellen zijn zonder dat de redactie iets doet.
  Zonder de markering was opheffen een manier om een blokkade te ontlopen.
- **Alternatieven:** de cijfers verwijderen (niet terug te draaien); ze laten meetellen en alleen nieuwe cijfers weigeren; de herberekening aan de volgende import overlaten (het gemiddelde klopt dan een kwartier niet).
- **Let op:** de cijfers van de trainer (#1478) hebben dezelfde regel nodig; die komt bij dat issue of bij #1479.
  Mislukt de herberekening na het blokkeren of vrijgeven, dan klopt het gemiddelde tot de volgende import niet, want de herberekening staat na de transactie van de redactie en `closeRatingWindows` schrijft een gesloten venster niet opnieuw.
- **Later:** zie _De trainer staat als laatste regel in de tabel met gemiddelden_ (22 november 2026): de cijfers van de trainer volgen dezelfde regel.

## De Uitblinker van het jaar is de speler met het hoogste seizoencijfer, ook voor de oude seizoenen

- **Datum:** 22 november 2026
- **Besluit:** de winnaar van een seizoen is de speler met het hoogste seizoencijfer, volgens dezelfde regel als de ranglijst op Spelers › Cijfers: het gemiddelde van alle cijfers van het seizoen.
  Vanaf 2001/02 telt een speler alleen mee met minstens drie wedstrijden met minstens vijf cijfers, de drempel van de spelerspagina (#1466).
  Voor 1998/99 tot 2000/01 beslist het bewaarde seizoencijfer.
  Bij een gelijk seizoencijfer, op twee decimalen, staan beide spelers in dezelfde rij, met "en" ertussen.
  Een seizoen krijgt zijn winnaar pas als het voorbij is, zoals eerder.
  Het lopende seizoen houdt "Na het seizoen", en een voorbij seizoen waarin geen speler meetelt, heeft geen rij.
  De namen van de acht uitblinkers worden niet meer overgetypt van de oude pagina: de lijst in de code, het veld `winners` in `season-ratings.json` en de stap van de import die ze opsloeg en toetste zijn weg.
  De naam "Uitblinker van het jaar" en het adres `/fans/uitblinker/van-het-jaar` blijven.
- **Waarom:** zo hoeft niemand namen over te typen en volgen oude en nieuwe seizoenen één regel.
  Een telling in de bestanden van de oude site laat zien dat elk seizoen van 1998/99 tot en met 2006/07 zo precies één winnaar krijgt, zonder gelijke stand.
  In 2006/07 hebben twaalf spelers genoeg wedstrijden met cijfers, ook al heeft de oude site maar zeven wedstrijden van dat seizoen.
- **Alternatieven:** de acht namen overtypen van de oude pagina (kost handwerk en kan afwijken van de cijfers); een drempel van zes wedstrijden voor de titel (strenger dan een seizoencijfer, en de oude seizoenen hebben soms minder wedstrijden met cijfers); bij een gelijke stand de speler met minder cijfers kiezen.
- **Let op:** migratie 0108 haalt de tabel `old_season_winners` weg.
  Zij was altijd leeg, want de namen zijn nooit overgetypt.

## De trainer staat als laatste regel in de tabel met gemiddelden

- **Datum:** 22 november 2026
- **Besluit:** het gemiddelde van de hoofdtrainer staat als laatste regel van de tabel met gemiddelden, na een zwaardere lijn, als "Robin Veldman (trainer)", met dezelfde kolommen als de spelers (#1479).
  Dat geldt voor de kaart Uitblinker op de wedstrijdpagina, voor de uitslag op `/fans/uitblinker`, en voor de tussenstand in de tabel "Jouw cijfers en de tussenstand", waar zijn regel nu zijn gemiddelde heeft in plaats van een streepje.
  De drempel is die van de spelers: onder vijf cijfers staat "nog te weinig cijfers".
  De trainer is nooit de uitblinker en krijgt nooit de zegel; die blijft bij de beste speler.
  Een wedstrijd zonder gemiddelde voor de trainer heeft geen regel voor hem, en dat geldt ook voor een dag met twee mogelijke hoofdtrainers, want daar is niemand om een cijfer te geven.
  Voor een oude wedstrijd komt het gemiddelde uit `match_coach_ratings` met de bron `oude-fansite` (#1502), onder dezelfde bronregel als de spelers; voor een nieuwe uit dezelfde tabel met de bron `fans`.
  De regel staat alleen op een kaart die er al is: een wedstrijd met minder dan vijf supporters toont alleen het aantal, en een wedstrijd zonder rijen voor spelers toont geen tabel.
  Staat de instelling van de Uitblinker uit, dan staat het cijfer voor de trainer nergens, ook niet bij oude wedstrijden, want alles loopt langs dezelfde controle.
  De cijfers van een geblokkeerd account tellen ook voor de trainer niet mee, zoals bij de spelers (#1476): `coach_ratings` krijgt een kolom `blocked` (migratie 0107), `closeAccount` zet die bij een geblokkeerd account, en het exportplan zet haar ook voor een account dat nu geblokkeerd is.
  `recountRatingsOf` rekent bij blokkeren en vrijgeven ook het gemiddelde van de trainer opnieuw uit, met `writeCoachAverages`, die net als `writeAverages` de rij van de bron `fans` van de wedstrijd weghaalt en opnieuw schrijft; `closeRatingWindows` gebruikt dezelfde functie.
  Een trainer wiens cijfers allemaal wegvallen, heeft geen rij meer.
- **Waarom:** zo krijgt de trainer dezelfde behandeling als de spelers, zonder dat de prijs voor de uitblinker bij hem terechtkomt, en de blokkade houdt het gemiddelde schoon voor wie ook de trainer een cijfer gaf.
- **Alternatieven:** een eigen kaart voor de trainer; de trainer bij de spelers in de tabel zetten.
- **Let op:** het seizoencijfer van de trainer en een ranglijst van trainers zijn er niet; daar is geen ontwerp voor.

## De tabel van de Uitblinker staat op gemiddelde, de beste bovenaan

- **Datum:** 22 november 2026
- **Besluit:** de tabel met gemiddelden staat op gemiddelde, het hoogste eerst.
  Bij een gelijk gemiddelde gaat de speler met meer cijfers voor, ook bij het kiezen van de uitblinker.
  Spelers met minder dan vijf cijfers staan onder de anderen in de volgorde van de opstelling, en de trainer blijft de laatste regel.
  Dezelfde volgorde geldt voor de tussenstand na het opslaan.
- **Waarom:** een bezoeker zoekt de beste spelers en leest de tabel van boven naar beneden.
  Een gemiddelde met meer cijfers heeft meer steun.
  Zo staat de uitblinker altijd bovenaan.
- **Alternatieven:** de volgorde van de opstelling houden; bij een gelijk gemiddelde de speler met minder cijfers voorrang geven (de regel uit #1467, de oude regel van de Fansite); de tussenstand in de volgorde van de opstelling laten.
- **Let op:** `orderRatings` en `uitblinkerOf` in `apps/site/src/fans/match-ratings.ts` zijn de enige plek van deze regel.
  De tabel op de wedstrijdpagina (oud en nieuw), de gesloten wedstrijd en de tussenstand op `/fans/uitblinker`, de lijst met uitblinkers van het seizoen en het label "Uitblinker" bij de laatste wedstrijden op de pagina van een speler gebruiken ze.
  Een gelijk gemiddelde met een gelijk aantal cijfers beslist de volgorde van de opstelling, en op de pagina van een speler dezelfde volgorde.
  Het formulier blijft alfabetisch, en de ranglijst van het seizoen en de uitblinker van het jaar houden hun eigen regel.
  De gemiddelden in de database veranderen niet, alleen de uitblinker bij een gelijk gemiddelde met een verschillend aantal cijfers.

## De Fantest van toen is een archief dat niets bewaart, en zijn pagina's staan open voor iedereen

- **Datum:** 22 november 2026
- **Besluit:** `/fans/fantest` toont de quizzen van de oude Fansite per jaar, en `/fans/fantest/<jaar>-<maand>` is de pagina van één maand.
  Een bezoeker kiest bij elke vraag één antwoord, een formulier zonder JavaScript stuurt de antwoorden naar de server, en de server rekent de score uit en antwoordt met dezelfde pagina.
  Een vraag zonder antwoord geeft bij die vraag een eigen foutmelding, en de samenvatting bovenaan krijgt het focus.
  De site bewaart niets: geen antwoord, geen score, geen cookie, en geen telling van wat iemand speelde.
  Het archief heeft daarom geen account nodig en telt in geen enkele ranglijst.
  - De pagina's zijn voor iedereen gelijk en bevatten niets persoonlijks, dus ze mogen in zoekmachines en staan in de sitemap, ook elke maandpagina.
    `robots.txt` staat `/fans/fantest` toe onder het geweigerde `/fans/`, en `proxy.ts` zet er geen `noindex` op, zoals bij de andere spellen.
  - Het archief hangt aan de instelling van de Fantest (#1443): met de Fantest of de accounts uit zijn de lijst, elke maandpagina en de actie "niet gevonden", staat het menu-item er niet en staan de pagina's niet in de sitemap.
  - De score is het aantal goede antwoorden (`scoreQuiz` in `packages/shared`).
    Een maand toont de percentages per antwoord, "gemiddeld" en het aantal deelnemers van toen alleen bij minstens vijf deelnemers (`quizMinimum`), zoals de andere gegroepeerde cijfers op de site.
    Bij minder zijn de vragen nog te spelen, en de score staat dan zonder die cijfers.
  - Een maand waarvan een vraag ontbreekt, zegt dat in een melding boven de vragen, nummert de kaarten "Vraag 1 van 9" en toont de score als "6 van 9".
    De kaarten zijn genummerd van 1 tot en met het aantal dat er is, ook als de vraag die ontbreekt in het midden zit.
  - De pagina zegt in één regel dat de vragen uit het archief van de oude Fansite komen, gemaakt door de toenmalige redactie, zonder namen.
  - De knop "Opnieuw" is een gewone link naar dezelfde pagina, dus het formulier is daarna leeg: er is niets bewaard om te wissen.
- **Waarom:** de goede antwoorden staan er meteen bij, dus er valt niets te winnen, en dan is er geen reden om iets van de bezoeker te bewaren.
  Zonder account en zonder gegevens heeft het archief geen plek in de privacyverklaring nodig, en kan elke pagina voor iedereen gelijk zijn en in zoekmachines staan.
- **Alternatieven:** de scores bewaren per account (meer gegevens en geen eerlijke ranglijst); de gespeelde maanden bijhouden voor een regel op Fans of Mijn account; de antwoorden in de browser onthouden.
- **Let op:** de pagina's zijn `force-dynamic`, omdat de instelling en de vragen pas bij een verzoek bekend zijn.
  `/fans/` blijft in `robots.txt` geweigerd voor al het andere.
  #1481 en verder (een nieuwe quiz elke maand) zijn niet goedgekeurd en zitten er niet in.
- **Later:** zie _De redactie schrijft de Fantest in het beheer, en een ingevulde quiz is vergrendeld_ (25 november 2026): #1481 is gebouwd, en het archief toont alleen de quizzen van de oude Fansite.
  Zie ook _Een supporter doet de Fantest van de maand één keer_ (25 november 2026): `/fans/fantest` heet nu "Fantest", met de quiz van de maand boven het archief, en is voor een ingelogde supporter noindex en persoonlijk.
- **Later:** sinds 25 november 2026 staan ook de gesloten maanden van de redactie in de lijst en onder hetzelfde adres, met de uitslag eerst (zie _Een gesloten maand van de Fantest opent met de uitslag_).

## De tabel van de telling heeft de uitkomsten als rijen

- **Datum:** 22 november 2026
- **Besluit:** de tabel van de telling (`ScoringTable`, #1561) heeft de uitkomsten Precies goed, Uitslag goed en Eén doelpuntental goed als rijen en Rust en Eind als kolommen, op de kaart "Punten" van de Prognose en op de pagina met de spelregels.
  `ScoringTable` verliest de eigenschap `short`, de afkortingen en de uitleg eronder op `/fans/spelregels`.
- **Waarom:** de kaart "Punten" stond in een smalle kolom en brak: vier kolommen met lange koppen pasten niet.
  Drie kolommen met één woord in de kop passen in een smalle kolom en op 320 pixels, zonder dat een fan een uitleg van afkortingen moet lezen.
- **Alternatieven:** de vier kolommen houden met korte koppen en een uitleg eronder; een scrollgebied (we scrollen niet zijwaarts).
- **Later:** dit vervangt de korte koppen (`short`) die #1455 op de pagina met de spelregels invoerde.

## Het spel heet Fjouwer, en een fan kiest vier spelers door ze aan te vinken

- **Datum:** 20 november 2026
- **Besluit:** het spel heet Fjouwer (Fries voor vier), met het adres `/fans/fjouwer`.
  Een fan kiest vier spelers door ze aan te vinken in de selectie, per linie gegroepeerd, met hoogstens twee uit dezelfde linie, tot de aftrap vrij te wijzigen.
  Wie niets doet, houdt de vier van de vorige wedstrijd.
  Elke speler mag per seizoen in hoogstens tien wedstrijden worden ingezet.
  Kaarten in de smalle kolom van een spel hebben het zachte oppervlak van Card, en een stand daar het sterke.
- **Waarom:** de projecteigenaar koos de naam in de ontwerpsessie van het hoofdstuk Fans.
  Aanvinken in de selectie laat zien wie er is, wie al vaak is gekozen en hoeveel plaatsen een linie nog heeft, en dat past op een telefoon.
  Twee per linie houdt het spel open zonder dat iedereen vier aanvallers kiest.
  De grens van tien maakt het spel tot een keuze wanneer je de ster inzet.
  Een erfenis in de query voorkomt dat een fan die een keer niet kijkt, een nul krijgt, en vraagt geen taak.
  De smalle kolom hoort rustig te zijn naast de kaart met het formulier.
- **Alternatieven:** de werktitel Vier yn it rûn; vier keuzelijsten; één speler per linie; geen grens per speler; een rij per wedstrijd die een taak aanmaakt voor wie niets koos; witte of zandkleurige kaarten in de smalle kolom.

## Fjouwer sluit bij de aftrap, en om 00.00 uur op de dag van de wedstrijd als het uur nog niet bekend is

- **Datum:** 22 november 2026
- **Besluit:** de keuze voor een wedstrijd sluit bij de aftrap.
  Is het uur niet bekend, dan sluit ze om 00.00 uur Nederlandse tijd op de dag van de wedstrijd, en zegt de pagina dat.
  De kaart gaat over de eerste wedstrijd van het eerste elftal die nog niet is gesloten, in alle competities.
  Een afgelaste wedstrijd, of een uitgestelde zonder nieuwe datum, telt niet (de status is niet `scheduled`).
  Een uitgestelde wedstrijd met een nieuwe datum is dezelfde wedstrijd: de keuzes blijven staan en de deadline schuift mee.
  `fjouwerMatch` in `apps/site/src/fans/fjouwer.ts` kiest de wedstrijd en `closesAt` in `fjouwer-rules.ts` geeft het moment.
  `saveFjouwer` controleert de deadline bij het opslaan nog een keer, met de klok van de database voor een bekende aftrap.
- **Waarom:** een fan moet de vier niet meer kunnen veranderen als de wedstrijd begint.
  Bij een onbekend uur is het eerlijkst om vóór de dag zelf te sluiten, want dan kan niemand met kennis van de opstelling nog kiezen.
- **Alternatieven:** sluiten aan het eind van de dag van de wedstrijd, zoals de Prognose doet (te laat als de opstelling bekend is); een vaste tijd als 12.00 uur.
- **Let op:** de Prognose houdt een wedstrijd zonder uur open tot de dag voorbij is.
  Dat blijft zo; de twee spelen hebben elk hun eigen regel.

## De vier van een fan staan in `fantasy_picks`, en de erfenis wordt in de query uitgerekend

- **Datum:** 22 november 2026
- **Besluit:** de vier staan per fan en wedstrijd in één rij van `fantasy_picks`, met de vier spelers in `player_1_id` tot `player_4_id` in de volgorde van het formulier.
  Een fan zonder rij voor een wedstrijd heeft de vier van de laatste eerdere wedstrijd van hetzelfde seizoen waar hij een rij voor heeft.
  Dat rekent `fourOf` uit, uit de rijen die er al zijn, zonder taak en zonder extra rijen.
  Een fan die nog nooit koos, heeft geen vier en scoort niets.
  Een speler is een rij van één seizoen, dus in een nieuw seizoen begint iedereen zonder vier.
  Een speler telt voor de grens van tien als hij bij de aftrap in de vier staat, ook als de vier is geërfd (`usesBefore`).
  Een geërfde speler die daardoor al zijn tien heeft, telt in die wedstrijd niet mee: de pagina zet hem uit het formulier, streept zijn tegel door en zegt het in tekst.
  De server weigert een speler met zijn tien, een speler die er niet is, een speler die twee keer wordt gestuurd, meer dan twee uit één linie, en alles behalve vier.
- **Waarom:** een erfenis in de query voorkomt een nul voor wie een keer niet kijkt, en kost geen taak.
  De tien tellen ook de geërfde wedstrijden, anders zou een fan een speler eindeloos kunnen laten staan.
- **Alternatieven:** een rij per fan voor elke wedstrijd, door een taak gemaakt; de erfenis over het seizoen heen laten lopen (de spelers hebben per seizoen een eigen rij, dus daar is geen koppeling voor).
- **Let op:** `fantasy_picks.supporter_id` wordt leeg bij het opheffen van het account (`ON DELETE SET NULL`), zoals bij `predictions`; de pagina "Alles wat we van je bewaren" toont de gekozen vier (`fjouwerData`).
  Dit issue bewaart geen punten: die van #1471 komen uit de verslagen en worden nooit opgeslagen.

## De kaart Fjouwer op de wedstrijdpagina toont de meest gekozen spelers, pas vanaf de aftrap

- **Datum:** 22 november 2026
- **Besluit:** de wedstrijdpagina heeft vanaf de aftrap een kaart Fjouwer (`FjouwerCrowdCard`) met de spelers die fans het vaakst in hun vier hadden, als percentage van de fans met een vier.
  Vóór de aftrap staat er niets, ook geen aantal, en de pagina leest dan niets: wie nog kan wijzigen, ziet niet wat de rest kiest.
  `loadFjouwerCrowd` in `apps/site/src/fans/fjouwer-crowd.ts` rekent per fan de vier van de wedstrijd uit met `fourOf`, dus een geërfde vier telt mee.
  Een geërfde speler die zijn tien al heeft, telt niet mee, zoals in het formulier.
  Een geblokkeerd account telt niet mee en een opgeheven account telt voor de wedstrijd waarvoor het koos.
  De kaart toont de vijf meest gekozen spelers en meer bij gelijke aantallen op de vijfde plaats, op achternaam, met de hele naam bij twee spelers met dezelfde achternaam.
  Bij minder dan vijf fans (`crowdMinimum`, net als de Prognose) staat er alleen het aantal met een zin dat er te weinig fans meededen.
  Het getal komt uit een query die een minuut wordt bewaard per wedstrijd, niet uit het account van de bezoeker, zodat de pagina voor iedereen gelijk blijft.
  Een wedstrijd zonder vier, zoals een van vóór het spel, en een spel dat uit staat (`FANS_VIER`), hebben geen kaart.
  `BarList` kreeg een `unit` voor het procentteken.
- **Waarom:** een kaart met alleen getallen laat zien op wie de fans rekenden, zonder dat een keuze van een persoon te herleiden is.
  Pas vanaf de aftrap tonen houdt de eigen keuze een eigen keuze.
- **Alternatieven:** de aantallen ook vóór de aftrap tonen (iedereen kiest dan hetzelfde als de massa); de geërfde vier niet meetellen (dan telt een fan die niet opnieuw koos niet mee, terwijl zijn vier bij de aftrap stond).
- **Later:** zie _De volledige naam, behalve op het veld en de vakjes van Fjouwer_ (28 november 2026): de kaart toont van elke speler de volledige naam.

## De kop van de kaart Jouw voorspellingen is het totaal

- **Datum:** 22 november 2026
- **Besluit:** de kop van de kaart "Jouw voorspellingen" is "X punten", het totaal van de fan, met "Y voorspellingen" in de `Meta`-stijl direct erachter (#1559).
  Bij 1 staat er "1 punt" en "1 voorspelling".
  De regel "1 voorspelling · 0 punten" onder de kop vervalt.
  De kop is nog een `h2`, en de woorden "Jouw voorspellingen" staan als verborgen tekst voor het getal, zodat de kaart (`aria-labelledby`) en de lijst een naam houden: de kop leest als "Jouw voorspellingen: 4 punten, 3 voorspellingen".
  Een fan zonder voorspellingen ziet de kop "Jouw voorspellingen" met de regel "Nog niets. Doe mee aan de Prognose.".
- **Waarom:** het totaal is het getal waar het om gaat, en een kaart zonder naam is voor een schermlezer niet te vinden.
- **Alternatieven:** een losse `aria-label` op de kaart (de kop leest dan als een los getal in de lijst met koppen); de regel onder de kop houden.

## De punten van Fjouwer worden bij het lezen berekend uit het verslag, en een minuut bewaard in het geheugen

- **Datum:** 22 november 2026
- **Besluit:** de punten van een speler in een wedstrijd komen uit `fantasyPoints` in `packages/shared/src/fantasy-points.ts`, dat de feiten van het verslag (`fantasyFacts`) omzet in een totaal met de reden per onderdeel.
  De getallen staan in `fantasyScoring`, en de tabel op de pagina en de telling lezen daaruit, dus ze lopen niet uiteen.
  Een speler die niet speelt krijgt 0 en geen regels.
  Het totaal heeft geen ondergrens.
  Een strafschop telt als gewoon doelpunt, een strafschop in een beslissende reeks telt niet, ook niet als assist, en de verlenging telt mee voor doelpunten en minuten.
  "Geen tegendoelpunt" kijkt naar de hele wedstrijd, ook voor een speler die al was gewisseld, en een eigen doelpunt van onze club telt als tegendoelpunt.
  Een rode kaart, direct of na twee gele, geeft samen -8 in plaats van de gele.
  De linie is die van `fantasy_player_lines` (of anders zijn positie), niet de positie van dat moment.
  Een speler die al tien keer was gekozen krijgt 0 en staat in de tabel met "Telde niet mee: al 10 keer gekozen".
  Zolang het verslag niet "klaar" is, of een rode kaart zijn minuut mist, geeft `fantasyPoints` niets (`undefined`) en zegt de pagina dat de punten nog komen.
  Een wedstrijd, een speler en de plek van een fan staan een minuut in het geheugen van de server (`cachedResults`, `cachedStanding`); niets staat in de database.
  De plek rangschikt alle fans met een vier voor die wedstrijd, ook een geërfde, zonder geblokkeerde accounts en zonder opgeheven accounts; gelijke punten delen een plaats.
- **Waarom:** een gecorrigeerd verslag werkt zo binnen een minuut door voor iedereen, zonder taak en zonder dat een tabel daarmee gelijk moet blijven.
  `match_reports.saved_at` zegt niet dat een doelpunt of kaart is veranderd: de importer en de tabel `match_goals` schrijven zonder dat veld te veranderen.
  Een bewaarde som met dat teken kan dus verouderd zijn, en een kolom die bij elke wijziging verandert, kost een migratie en elke schrijver een extra regel.
  Berekenen kost per wedstrijd een handvol kleine zoekopdrachten, en het geheugen houdt dat tot één keer per minuut per wedstrijd.
- **Alternatieven:** de punten bewaren in een tabel met het teken van het verslag (een migratie, en `saved_at` is daarvoor niet betrouwbaar); een taak die de punten na afloop vastlegt (een correctie vraagt dan een nieuwe berekening); de punten bij elke bezoeker opnieuw uitrekenen zonder geheugen.
- **Let op:** de issue sprak van "bewaard met het teken van het verslag", en `saved_at` bleek daarvoor niet te volstaan.
  Het geheugen is er per serverproces: op gedeelde hosting kan elk proces zijn eigen minuut hebben, wat voor een correctie niet uitmaakt.

## De stand van Fjouwer telt per seizoen de punten van alle klare wedstrijden, en een opgeheven account blijft staan zonder naam

- **Datum:** 22 november 2026
- **Besluit:** de stand van een seizoen staat in `apps/site/src/fans/fjouwer-ranking.ts`.
  Hij telt voor elke wedstrijd met een verslag dat "klaar" is de punten van de vier van elke fan (opgeslagen of geërfd, met `fourOf`, `usesBefore` en `pointsOfFour` van de punten) bij elkaar.
  Een fan zonder een vier die meetelt staat er niet in.
  Gelijke punten delen een plaats en het volgende nummer valt weg; binnen een plaats gaat het op schermnaam.
  Een geblokkeerd account staat er niet in en telt niet mee voor de plaatsen van anderen.
  Een fan die zijn naam niet in standen wil (`inRankings`), staat niet in de lijst, maar ziet zijn eigen regel met de plaats die hij zou krijgen: het aantal rijen in de lijst met meer punten, plus één.
  Een opgeheven account heeft geen fan meer (`fantasy_picks.supporter_id` is dan leeg), en elke bewaarde vier ervan staat als een eigen regel "Voormalige fan" in de lijst.
  De stand staat vijf minuten in het geheugen (`seasonRanking`, `rankedSeasons`), boven de minuut van de punten zelf, en niets staat in de database.
  De pagina `/fans/fjouwer/stand` en de kaart Stand op `/fans/fjouwer` bouwen op dezelfde gegevens.
- **Waarom:** een gecorrigeerd verslag werkt zo door zonder taak of migratie, zoals bij de punten.
  Een opgeheven account houdt zijn punten, zodat de plaatsen van anderen niet verspringen.
- **Alternatieven:** een stand over alle seizoenen (een nieuwe fan komt er nooit meer bij); een opgeheven account weglaten (de plaatsen verspringen); de punten per fan bewaren in een tabel (een migratie, en een correctie moet dan overal doorwerken).
- **Let op:** de vieren van één opgeheven account zijn niet meer aan elkaar te koppelen en een geërfde vier is er niet meer.
  Zo telt zo'n account met meerdere wedstrijden als meerdere regels van één wedstrijd.
  Wil de stand ze samenvoegen, dan moet het opheffen eerst een nummer bewaren dat niet naar de fan terug te leiden is.
- **Later:** op 22 november 2026 is de naam van een opgeheven account veranderd van "Voormalige supporter" in "Voormalige fan", omdat bezoekers in het hoofdstuk Redactie "fan" lezen en nooit "supporter".

## De spelregels van Fjouwer staan als kaart op `/fans/spelregels`, met voorbeelden uit de code van de telling

- **Datum:** 22 november 2026
- **Besluit:** `/fans/spelregels` heeft een kaart Fjouwer (`FjouwerRulesCard`, anker `fjouwer`, met het watermerk van het spel) na Uitblinker en voor Account.
  De kaart en zijn link in de balk "Op deze pagina" staan er alleen als `FANS_VIER` aan staat.
  De kaart "Punten" op `/fans/fjouwer` linkt ernaar met "Spelregels" (`fjouwerRulesAddress`).
  De tabel met punten leest uit dezelfde `scoringRows` als die kaart, en dus uit `fantasyScoring`.
  De voorbeelden staan in `packages/shared/src/fantasy-examples.ts`: een hele wedstrijd van vier spelers die samen 40 punten halen, drie kaarten, en vier gevallen van minuten en tegendoelpunten.
  De pagina rekent de punten van elk voorbeeld uit met `fantasyPoints`, en de tests van de telling lezen hetzelfde bestand en eisen dat elk voorbeeld op zijn eigen getal uitkomt.
- **Waarom:** een regel of een voorbeeld op de pagina kan zo niet ouder worden dan de telling.
  Een voorbeeld dat in een test staat en niet op de pagina, of andersom, loopt vroeg of laat uiteen.
- **Alternatieven:** de voorbeelden in de testbestanden laten en de pagina met de hand overtypen (loopt uiteen); een eigen pagina per spel (meer plekken om bij te houden).
- **Let op:** de kaart linkt naar de stand (#1473), en de pagina van de stand linkt terug met "Spelregels".

## De spelerspagina toont wat een speler deed tegen ons, uit onze eigen verslagen

- **Datum:** 22 november 2026
- **Besluit:** "wat een speler deed voor en na zijn tijd bij ons" zijn de wedstrijden die hij als tegenstander tegen ons speelde, uit onze eigen verslagen.
  Zijn loopbaan bij andere clubs, uit Wikidata, hoort er niet bij.
  De pagina van een speler heeft daarvoor één kaart "Tegen ons", in de hoofdkolom na de kaart Loopbaan en met een link in de balk "Op deze pagina".
  Die kaart is ook de kaart met zijn doelpunten tegen ons uit de zijkolom (#1086): ze zijn samengevoegd, omdat een pagina met twee kaarten met dezelfde kop verwarrt.
  Bovenaan staan zijn doelpunten tegen ons, dan één regel met zijn wedstrijden en doelpunten tegen ons, en daaronder een uitklapper (`Disclosure`) met één tabel.
  De kaart staat er als hij doelpunten tegen ons scoorde of als een regel van de tegenstander zijn persoon heeft (#1544), de wedstrijd gespeeld is en het verslag klaar is (`reportFinished`).
  Een wedstrijd waarin hij op de bank bleef, telt niet mee: hij heeft er niet gespeeld.
  De tabel is gegroepeerd per club waarvoor hij tegen ons speelde: de club met de meeste wedstrijden bovenaan (bij gelijk de club met de nieuwste wedstrijd) en binnen een club de nieuwste wedstrijd eerst.
  Een indeling in voor, tussendoor en na zijn tijd bij ons is er niet: drie koppen en drie open tabellen maken de pagina te lang, want de kaart komt bij ongeveer 92 van de 468 spelers, met gemiddeld bijna vijf en hoogstens twintig wedstrijden.
  Een eigen doelpunt telt niet als doelpunt van hem.
  De kaart leest alleen onze eigen verslagen (`apps/site/src/player-against.ts`): geen nieuw verzoek, geen geboortedatum en geen nieuwe bron.
- **Waarom:** de gegevens die we al hebben of krijgen zijn genoeg voor een eerste, eerlijke kaart.
  Een loopbaan is een nieuwe import en een toets van de regels van Wikimedia, en een eigen issue als de projecteigenaar hem wil.
- **Alternatieven:** de volledige loopbaan uit Wikidata (een nieuwe import, en niet alleen wedstrijden tegen ons); beide in één issue (te groot voor één pull request).
- **Later:** de projecteigenaar liet op 23 november 2026 de drie groepen vallen en voegde de kaart samen met die uit de zijkolom, achter een uitklapper en in één tabel per club; er is ook geen verhaal in Storybook, want de kaart staat in `apps/site`.
- **Let op:** de kaart is er pas bij spelers van wie de opstelling van de tegenstander in een verslag staat.
  Hij groeit met de verslagen, en met de koppeling van #1544.

## De naamvelden van de tegenstander bieden de namen van de club aan

- **Datum:** 23 november 2026
- **Besluit:** het naamveld van een speler van de tegenstander in het verslagformulier (opstelling en bank, en de naam bij een doelpunt van die club) en het veld Andere speler van een doelpunt in het formulier van de wedstrijd bieden de namen van de club aan (#1542).
  De namen staan als `<datalist>` in de pagina, één per pagina met de namen van de club van de wedstrijd (`readOpponentNames` in `packages/db/src/opponent-names.ts`): eerst de selectie van de club (#1541, op rugnummer en dan naam), daarna de namen van spelers van die club uit eerdere verslagen, ook zonder persoon, elke naam één keer.
  Een naam die niet in de lijst staat, mag gewoon.
  Een korte hint bij het veld zegt dat je kunt beginnen te typen voor een naam van de club.
  Het component daarvoor is `InputSuggestions` in het designsysteem, want de sjablonen van de site bevatten geen HTML-elementen.
  Bij het opslaan geeft de koppeling van #1544 eerst de persoon uit de selectie van de club, zie _Een regel van de tegenstander in een verslag kan een persoon hebben_ in `hosting-en-data.md`.
- **Waarom:** de lijst van een club is ongeveer vijftig namen, dus meesturen kost niets.
  Een `<datalist>` werkt zonder JavaScript en met het toetsenbord, en de beheerformulieren moeten ook zonder JavaScript werken.
- **Alternatieven:** een zoekopdracht per toets naar de server (een verzoek per letter en JavaScript nodig); een eigen keuzeveld dat we zelf bouwen (meer code, en de toegankelijkheid van een eigen component).
- **Let op:** de browser bepaalt hoe een `<datalist>` zoekt en toont: de meeste zoeken op het begin of op een deel van de naam, en een screenreader leest de opties verschillend voor.
  Een lijst die tijdens het typen wordt bijgewerkt, of het veld van het snelle scherm, hoort niet bij dit besluit.

## De opstelling van de tegenstander komt van de vorige ontmoeting met die club

- **Datum:** 22 november 2026
- **Besluit:** het verslagformulier heeft bij de tegenstander een knop "Opstelling van de vorige ontmoeting overnemen" (#1543), zolang de opstelling van de tegenstander leeg is: geen speler met iets erin en geen formatie.
  De knop is een knop van het formulier, dus de server vult hem in en hij werkt zonder JavaScript.
  Hij schrijft niets weg: het formulier komt terug met de overgenomen opstelling en de redactie bewaart zelf.
  De opstelling is die van de laatste ontmoeting met dezelfde club, in elke competitie, met een verslag dat spelers van de tegenstander heeft (`findPreviousOpponentLineUp` in `apps/site/src/beheer/match-reports.ts`).
  Een ontmoeting uit een seizoen dat meer dan twee seizoenen voor dat van deze wedstrijd ligt, telt niet: dan is er geen knop.
  De knop neemt de namen, de rugnummers, de rollen en de formatie over.
  Is de selectie van de club bekend (#1541), dan blijft de plaats van een speler die er niet meer in staat leeg, met de rol van die plaats (aanvoerder wordt basis), en vult de redactie hem in met de namen van #1542.
  Zonder bekende selectie blijft elke speler staan.
- **Waarom:** onze verslagen zijn de enige opstellingen die we van een tegenstander hebben.
  Voor een oudere opstelling zijn te veel spelers weg, en een voorspelling uit meer wedstrijden bestaat niet.
- **Alternatieven:** de laatste ontmoeting van elk seizoen, hoe oud ook (een opstelling vol spelers die al jaren weg zijn); de selectie van Wikipedia als opstelling (een selectie is geen elftal).
- **Let op:** het seizoen bepaalt de grens, niet de datum: bij een wedstrijd in 2026/27 telt 2024/25 nog en 2023/24 niet.
  De knop voor onze eigen opstelling blijft zoals hij was, zie _De vorige wedstrijd is de meest recente eerdere wedstrijd, over seizoenen heen, en de knop vult alleen een lege opstelling_ hierboven.

## `/fans` toont een ingelogde supporter geen kaart om een account te maken

- **Datum:** 23 november 2026
- **Besluit:** `/fans` toont een ingelogde supporter de kaart om een account te maken niet (#1600).
  In plaats daarvan staat er onder de Notices en boven de kaarten één regel kleine tekst, zonder kaart: "Je bent ingelogd als `<schermnaam>`. Mijn account", met een link naar `/fans/mijn-account`.
  Dat geldt ook voor een geblokkeerd account, en de regel staat ook zonder het welkom.
  Een bezoeker zonder sessie ziet de kaart nog, met dezelfde twee knoppen op dezelfde plek.
- **Waarom:** wie is ingelogd, heeft een account, en twee knoppen om er een te maken of in te loggen zijn dan verwarrend.
  Zo staat het ook in het goedgekeurde ontwerp van het hoofdstuk Fans en in #1444.
  De kop toont alleen initialen, geen schermnaam als tekst (#1450); de regel is de plek op de pagina waar je ziet wie je bent en waar je naar je account gaat, ook als er nog geen spel is.
- **Alternatieven:** een kaart met de schermnaam en wat je kunt doen (herhaalt de kop, is een nieuwe kaart die niemand ontwierp, en zonder spel valt er weinig te doen); alleen de kaart weghalen (de pagina zegt dan nergens wie je bent).
- **Later:** _Fans staat in het hoofdmenu zodra accounts aan staan_ hierboven zegt dat `/fans` een kaart heeft om alvast een account te maken; die kaart is er alleen nog voor een bezoeker zonder sessie.
- **Later:** zolang een spel aan staat, heet die kaart sinds 25 november 2026 "Doe mee" (zie _`/fans` toont per spel dat aan staat een kaart, met wat er speelt en wat van jou is_, #1646).
- **Later:** zie _Een fan vraagt de inloglink op de pagina van het spel zelf_ (25 november 2026, #1660): zodra een spel aan staat, krijgt een bezoeker de witte kaart "Inloggen" in plaats van de kaart met twee knoppen.

## Op het veld van een wedstrijd staat een speler met zijn beginletter als een naamgenoot in dezelfde jaren speelde

- **Datum:** 22 november 2026
- **Besluit:** een speler van ons krijgt op de wedstrijdpagina de beginletter van zijn voornaam voor zijn achternaam (`J. Drost`) als een andere persoon met dezelfde achternaam, met het voorvoegsel erbij, in `players` een seizoen heeft dat hooguit één seizoen van een seizoen van hem afligt (#1557).
  Een seizoen ertussen hoeft er niet te zijn.
  Bij dezelfde beginletter komt de hele voornaam.
  De regel staat op één plek (`leadOfName` en `leadOfNamesake` in `apps/site/src/player-name.ts`) en geldt op het veld en bij de doelpuntenmakers boven de score; de doelpuntenmakers in een wedstrijdregel gebruiken dezelfde functie voor de letter.
  De opstellingenlijst, de wissels en het verloop tonen de hele naam, en de zin voor een schermlezer ook.
  Spelers van tegenstanders vallen erbuiten, en er komt geen veld in het beheer om de keuze per persoon te wijzigen.
- **Waarom:** tweelingen en vader en zoon staan vaak in aangrenzende seizoenen, en een speler uit een heel ander tijdperk is niet te verwarren.
  Eén regel op één plek, zodat de pagina niet twee namen voor één speler toont.
  Een tegenstander is een naam zonder persoon tot E13 klaar is, en de regel komt uit de gegevens: wie het anders wil, verbetert de naam van de persoon.
- **Alternatieven:** altijd bij een gedeelde achternaam (ook "J. de Jong" voor wie nooit samen speelde); alleen in hetzelfde seizoen (mist de Drosts); alleen het veld; een schakelaar per persoon.
- **Later:** de beslissing _`goalsWithInitials` vergelijkt de namen_ in _Doelpunten tellen per persoon_ hierboven blijft gelden voor de doelpuntenmakers in een wedstrijdregel; alleen de letter komt nu uit de gedeelde functie.
- **Later:** zie _Op het veld staat een speler van de tegenstander zonder voornaam_ (25 november 2026): spelers van tegenstanders vallen er niet meer buiten.
- **Later:** zie _De volledige naam, behalve op het veld en de vakjes van Fjouwer_ (28 november 2026): de beginletter geldt niet meer bij de doelpuntenmakers boven de score, want daar staat de volledige naam.
  Op het veld blijft de regel.
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ in `designsysteem.md` (30 november 2026): de opstellingenlijst is er alleen voor een team dat niet op het veld staat.

## De pagina Uitblinker van het jaar toont een kaart per seizoen en de Uitblinker van de Uitblinkers

- **Datum:** 24 november 2026
- **Besluit:** de pagina `/fans/uitblinker/van-het-jaar` toont per seizoen een kaart met `Winner` in plaats van een tabel (#1613), en in de smalle kolom de sterke kaart "Uitblinker van de Uitblinkers" met de speler met het hoogste seizoencijfer van alle voorbije seizoenen.
  Bij een gelijk cijfer, op twee decimalen, staan beide spelers erin, elk met zijn seizoen.
  De zegel toont het seizoencijfer, de kleine regel het aantal cijfers, en voor 1998/99 tot en met 2000/01 de bron.
  Op een telefoon staat de sterke kaart onder de kop en vóór de kaarten van de jaren, breed in de smalle kolom.
  De kaarten van de jaren staan in `CardColumns`, het nieuwste links boven.
  Het lopende seizoen heeft een kaart zonder zegel met "Na het seizoen".
- **Waarom:** het volgt de regel van de uitblinker van het jaar, dus er komt geen tweede definitie van "hoogste" (`bestYearWinners` leest uit `yearWinners`).
  Het aantal cijfers laat zien hoeveel fans het cijfer dragen.
  De gegevens, de onderdelen en de stijl bestonden al.
- **Alternatieven:** de meeste cijfers als maat (beloont spelen en bekendheid, en de drie oudste seizoenen hebben geen aantal); bij een gelijke stand meer cijfers laten beslissen; de tabel naast de kaarten laten staan (dubbele informatie); de sterke kaart op een telefoon onderaan zetten.
- **Later:** zie _De Uitblinker van de uitblinkers valt op in de kaart van zijn seizoen_: de aparte, sterke kaart is weg, en "Seizoencijfer van de Fansite" heet "Gemiddelde van alle cijfers".
- **Later:** zie _Een kaart van een spel is wit, met het watermerk en de kop in de kleur van het spel_ in `designsysteem.md` (25 november 2026, #1648): de kaarten van de seizoenen zijn wit, op de zachte kaart van het beste seizoen na.

## De kaart Per seizoen toont ook de gele en rode kaarten

- **Datum:** 24 november 2026
- **Besluit:** de kaart Per seizoen op de pagina van een speler krijgt geel en rood (#1624).
  Een veldspeler heeft G, B, D, A, Y en R, en een doelman G, N, T, Y en R, in die volgorde: de kaarten staan achteraan.
  - **Op een telefoon** staan Y en R achter de knop "Toon meer" (`DataTable.More`), want zes kolommen zijn daar te breed.
    Een veldspeler ziet dan G, B, D en A, en een doelman G, N, T en Y; de knop voegt de kaarten toe, Y en R bij de veldspeler en R bij de doelman.
    Waar de ruimte is, staan alle kolommen er altijd, en zonder JavaScript ook.
  - **Wat de kolommen tellen** is wat de tabellen van de spelers elders tellen: Y telt gele en geel-rode kaarten, R telt rode en geel-rode kaarten, dus een geel-rode kaart telt als een gele en een rode.
  - **Een seizoen zonder gegevens over kaarten** (de cijfers komen van Wikipedia, of er zijn geen opstellingen) toont een streepje en nooit een nul.
    Een kolom zonder één cijfer in welk seizoen dan ook valt weg, zoals al het geval was.
  - **De rij Totaal** telt de kaarten van de seizoenen met een cijfer op, en de zin onder de tabel zegt dat het totaal alleen die seizoenen telt.
- **Waarom:** kaarten horen bij het beeld van een speler, en een verdediger heeft ze vaker dan een doelpunt.
  De knop is wat het design system al biedt voor een tabel die op een telefoon te breed wordt, zonder zijwaarts scrollen.
- **Alternatieven:** de basis op een telefoon weglaten (de kaarten zijn dan altijd zichtbaar, maar de opstellingen verdwijnen achter een knop); de tabel zijwaarts laten scrollen (nieuw in het design system en lastig met een schermlezer); rood en geel-rood als aparte kolommen (nog breder, en geen andere tabel scheidt ze); de rij Totaal zonder kaarten (het totaal is dan niet af).
- **Later:** dit vult _De tabel Per seizoen heeft kolommen naar de linie van de speler_ aan: zes kolommen per linie in plaats van vier.
- **Later:** zie _Per seizoen toont de minuten van een speler, als elke wedstrijd een opstelling heeft_ (26 november 2026): met de minuten zijn het zeven kolommen voor een veldspeler en zes voor een doelman.
- **Later:** sinds 30 november 2026 staat bij een veldspeler ook B achter "Toon meer", zodat die dan G, de minuten, D en A ziet, en staan de kolommen op elke breedte even ruim uit elkaar (#1782); zie _Tussen twee cijferkolommen staat op elke breedte 16 pixels_ in `designsysteem.md`.

## Het overzicht van alle spelers staat in drie even brede kolommen, met de bron als laatste kaart

- **Datum:** 24 november 2026
- **Besluit:** `/spelers/overzicht` en `/spelers/overzicht/land` zetten hun kaarten in drie even brede kolommen, per rij van links naar rechts, met de kaart met de bron als laatste kaart in dezelfde `CardColumns` (#1627).
  - **Op naam:** de zijkolom en het gebied `side` vervallen; de kaarten hebben de hele breedte.
  - **Op land:** De grootste landen, Het noorden en Per werelddeel houden plaats, breedte en uiterlijk.
    De landkaarten en de bron staan daaronder over de volle breedte in drie kolommen.
    De volgorde in de code is De grootste landen, Het noorden, Per werelddeel, de landkaarten en de bron; op een telefoon staan de landkaarten dus nu na Het noorden en Per werelddeel.
  - **Smal:** drie kolommen vanaf 52 rem, twee vanaf 28 rem, één daaronder; de bron staat op elke breedte als laatste.
- **Waarom:** de pagina is lang, en drie kolommen laten meer in beeld.
  Per rij lezen houdt toetsenbord en schermlezer alfabetisch, en de bron aan het eind laat zien waar de gegevens vandaan komen.
- **Alternatieven:** de kolommen van boven naar beneden vullen; een eigen onderdeel voor deze pagina; de zijkolom houden met de bron erin.
- **Later:** dit vervangt de zijkolom met de bron van de overzichten, en op Op land de landkaarten in de hoofdkolom.
- **Later:** sinds 25 november 2026 staat Nederland op Op land in een eigen eerste kolom, eerst in de code, met de andere landen en de bron ernaast (zie _Nederland staat op Op land in een eigen eerste kolom_).

## De redactie schrijft de Fantest in het beheer, en een ingevulde quiz is vergrendeld

- **Datum:** 25 november 2026
- **Besluit:** `/beheer/fantest` is voor de eigenaar, de redacteuren en de auteurs, en iedere rol mag elke quiz schrijven en publiceren (#1481).
  - Een quiz hoort bij een jaar en een maand, met hoogstens één quiz per maand.
    De maand kies je bij het maken, en ze verandert daarna niet.
  - Een concept mag onaf zijn.
    Publiceren vraagt tien vragen met vier antwoorden en een goed antwoord, en kan niet meer als de maand voorbij is.
    De maand sluit op de laatste dag om middernacht, Nederlandse tijd.
    De inleiding en de slottekst mogen leeg blijven.
  - Een gepubliceerde quiz is nog te wijzigen zolang niemand hem heeft ingevuld, en blijft daarbij compleet.
    Daarna zijn de inleiding, de vragen, de antwoorden, de volgorde en het goede antwoord vergrendeld.
    Alleen de slottekst en "alles goed" per vraag veranderen nog.
  - "Alles goed" annuleert een slechte vraag: elk antwoord telt, ook na het vergrendelen.
  - De volgorde wijzig je met de knoppen "Vraag 3 omhoog" en "Vraag 3 omlaag", die het formulier bewaren.
  - Vragen hebben geen plaatje.
  - Het archief van de Fansite toont alleen zijn eigen quizzen.
    Een quiz van de redactie ziet een fan pas met #1482, en de goede antwoorden gaan niet naar de browser voordat de antwoorden verstuurd zijn.
- **Waarom:** de redactie schrijft elke maand tien vragen, vaak in meer keren.
  Wie een quiz al invulde, mag niet merken dat de vragen daarna anders zijn.
  Knoppen om te verplaatsen werken met een toetsenbord en zonder JavaScript.
  De site slaat nergens afbeeldingen op, en dat is een eigen stuk werk.
- **Alternatieven:** auteurs alleen hun eigen quizzen geven (er is maar één quiz per maand en de redactie maakt hem samen); slepen om te sorteren (werkt niet zonder JavaScript); een nummer per vraag intypen (foutgevoelig); plaatjes bij vragen (later een eigen issue, met een alt-tekst en opslag op onze eigen host).
- **Later:** zie _Een supporter doet de Fantest van de maand één keer_ (25 november 2026): de goede antwoorden gaan ook na het versturen niet naar de browser zolang de maand loopt.

## Een supporter doet de Fantest van de maand één keer

- **Datum:** 25 november 2026
- **Besluit:** `/fans/fantest` toont boven het archief de quiz van de redactie van de lopende kalendermaand, in Nederlandse tijd (#1482).
  - Een ingelogde supporter beantwoordt de tien vragen één keer.
    Na het versturen ziet hij zijn score, zonder te zien welke antwoorden goed waren.
    De score staat tijdens de maand alleen bij hemzelf; de goede antwoorden komen na de maand (#1484), en de ranglijst telt alleen gesloten maanden (#1483).
    Een nieuw account mag meedoen aan de lopende maand.
    Er is geen timer.
  - Wat een supporter verstuurt, staat in `quiz_entries`: de antwoorden, de score van dat moment en het moment.
    Een unieke sleutel op supporter en quiz dwingt één keer af.
    De score telt een vraag met "alles goed" voor elk antwoord, zoals die op het moment van versturen staat.
  - Zolang de maand loopt, leest de pagina de goede antwoorden niet, en geen respons bevat ze.
    Een test maakt elke respons met twee verschillende sleutels en dezelfde score, en eist dat ze gelijk zijn.
  - Het formulier stuurt een kenmerk van de vragen mee.
    Wijzigt de redactie de vragen terwijl het formulier openstaat, vóór de eerste deelnemer, dan wordt er niets bewaard.
  - Bij het opheffen van een account blijven de antwoorden zonder koppeling staan, en tellen ze mee in de cijfers van de maand.
    Van een geblokkeerd account wordt de rij gemarkeerd (`blocked`), zoals bij de cijfers van de Uitblinker, zodat ze niet gaan meetellen.
  - Een geblokkeerd account ziet op de pagina zelf een uitleg met een verwijzing naar Contact, omdat het archief eronder voor iedereen blijft.
  - De kopie van acceptatie krijgt de tabel zonder rijen, anders dan de tabellen van de andere spellen.
  - Voor een bezoeker blijft de pagina vindbaar; voor een ingelogde supporter is ze `noindex`.
    Ze komt nooit in een cache.
- **Waarom:** eenmalig meedoen volgt de oude Fansite, en de score meteen tonen geeft weinig weg.
  Zonder de goede antwoorden in een respons gaan ze niet rond onder deelnemers.
  Een score die met andere vragen is gerekend dan de supporter zag, is fout.
- **Alternatieven:** de score tot na de maand geheim houden; de goede antwoorden meteen tonen; de score pas bij het lezen uitrekenen (dan verandert ze als de redactie een vraag annuleert); een geblokkeerd account naar `/fans/geblokkeerd` sturen (dan is ook het archief weg).
- **Let op:** zet de redactie na het versturen "alles goed" bij een vraag, dan verandert de bewaarde score niet vanzelf.
  Wie de cijfers van een gesloten maand toont (#1483, #1484), beslist of hij de score opnieuw uitrekent uit de bewaarde antwoorden.
- **Later:** de cijfers en de eigen score van een gesloten maand rekent de site uit de bewaarde antwoorden (zie _Een gesloten maand van de Fantest opent met de uitslag_).

## De ranglijst van de Fantest telt de gesloten maanden uit de bewaarde antwoorden

- **Datum:** 25 november 2026
- **Besluit:** `/fans/fantest/ranglijst` toont per kalenderjaar de punten van de gesloten maanden, en daaronder de scores van één gesloten maand (#1483).
  - Alleen gesloten maanden tellen, in Nederlandse tijd.
    De pagina opent op het lopende jaar, ook als daar nog geen maand van voorbij is, met een keuze voor eerdere jaren.
  - Gelijke totalen delen een plaats en het volgende nummer valt weg.
    Binnen een plaats gaat het op schermnaam.
    Wie meer quizzen deed, krijgt geen voorrang, en een gemiste maand telt niet als nul.
  - De score van een maand telt de site uit de bewaarde antwoorden, met "alles goed" zoals die nu staat.
    De bewaarde score in `quiz_entries` is die van het moment van versturen.
  - Wie zijn naam niet in standen wil, heeft geen regel, ook niet voor zichzelf.
    Een geblokkeerd account en een opgeheven account staan er niet in en tellen niet mee voor de plaatsen.
    Heft de redactie een blokkade op, dan is de regel terug.
  - Een tabel toont vijftig regels, met daaronder de eigen regel van de supporter als die lager staat.
  - De pagina is voor iedereen te lezen en noindex, en de uitkomst staat vijf minuten in het geheugen.
    Een geblokkeerd account gaat naar `/fans/geblokkeerd`, zoals bij de andere standen.
- **Waarom:** met de lopende maand erbij is de stand te sturen met antwoorden die al rondgaan.
  "Alles goed" annuleert een slechte vraag, en dat hoort voor iedereen te gelden, ook voor wie eerder verstuurde.
- **Alternatieven:** ook de lopende maand tellen; de bewaarde score optellen (dan helpt het annuleren van een vraag alleen wie later verstuurt); een opgeheven account als "Voormalige fan" laten staan, zoals bij Fjouwer (het issue wil er niets van terugzien); de supporter zonder naam in de standen zijn eigen plaats tonen, zoals bij Fjouwer (het issue vraagt geen regel); een stand over de laatste vijf quizzen (kan later).

## Een gesloten maand van de Fantest opent met de uitslag, en is daarna na te spelen

- **Datum:** 25 november 2026
- **Besluit:** zodra een maand voorbij is, in Nederlandse tijd, toont `/fans/fantest/<jaar>-<maand>` de uitslag aan iedereen (#1484).
  - Bij elke vraag staat het goede antwoord, in woorden en vet, met het deel van de deelnemers per antwoord.
    Boven de vragen staan het aantal deelnemers, het gemiddelde en hoe vaak iemand alles goed had, en eronder de slottekst.
  - Een ingelogde supporter die meedeed, ziet de eigen antwoorden, "Goed." of "Fout." en de score, ook onder vijf deelnemers.
    Een geblokkeerd account ziet wat een bezoeker ziet.
  - Wie niet meedeed, speelt de maand met de link "Speel deze quiz zelf" (`?spelen=1`), met hetzelfde formulier als het archief.
    Dat telt nergens mee en bewaart niets.
    Wie meedeed, krijgt die link niet.
  - De oude maanden blijven openen als formulier.
  - Onder vijf deelnemers is er van de cijfers alleen het aantal.
  - De site telt de cijfers uit de bewaarde antwoorden, met "alles goed" zoals die nu staat, net als de ranglijst.
    Ze komen uit één query over alle gesloten maanden en staan vijf minuten in het geheugen.
    Een opgeheven account telt anoniem mee; een geblokkeerd account niet, opgeheven of niet.
  - Bij een vraag met "alles goed" is geen antwoord gemarkeerd, en staat er dat elk antwoord als goed telt.
  - `/fans/fantest` toont boven de lijst de cijfers van de laatste gesloten maand van de redactie, met een link naar de goede antwoorden.
    Zodra zo'n maand er is, heet de lijst "Eerdere maanden" in plaats van "Fantest van toen".
    De erkenning van de toenmalige redactie noemt dan de jaren 2001 tot en met 2005.
  - De pagina van een gesloten maand staat in de sitemap en mag in zoekmachines; voor wie meedeed is ze `noindex`.
- **Waarom:** het issue wil dat een gesloten quiz voor iedereen te lezen is, zoals op de oude Fansite, en dat wie niet meedeed hem nog kan spelen.
  De uitslag eerst laten zien maakt het lezen vanzelfsprekend; spelen is een keuze.
- **Alternatieven:** de maand openen als formulier, zoals het archief (dan zijn de antwoorden pas na het spelen te lezen); de uitslag van de laatste maand met alle vragen op `/fans/fantest` zelf (een heel lange pagina); de bewaarde score optellen (dan wijkt de uitslag af van de ranglijst).
- **Let op:** het gemiddelde en de percentages verschuiven als de redactie later "alles goed" zet.

## Elk open spel heeft een kleine kaart op de voorpagina, onder het forum

- **Datum:** 25 november 2026
- **Besluit:** de voorpagina toont per open spel een kleine kaart met het watermerk, in een raster van twee bij twee onder het forum, ook op een telefoon (#1645).
  De podcasts staan onder het nieuws, in de hoofdkolom.
  De kaarten staan op het zachte oppervlak en hebben de naam als `h2` en een link die zegt wat je kunt doen, zonder zin met de wedstrijd.
  De links zijn "Voorspel de uitslag", "Geef de spelers een cijfer", "Kies jouw fjouwer" en "Doe de test van november".
  Er staat geen Tag en geen sluitingsmoment op de kaart.
  De pagina van de Prognose, de Uitblinker en Fjouwer noemt dat moment bij het formulier; de Fantest loopt tot het eind van de maand, en zijn pagina noemt alleen de maand.
  Dat is na het bekijken van de eerste versie zo besloten, in plaats van de groene Tag "Open tot za 16.45" uit het issue.
  De naam is kleiner in een smalle kaart, zodat geen woord midden afbreekt.
  Het component is `OpenGameCards`.
- **Waarom:** elk spel is in één oogopslag te herkennen, en de spellen nemen weinig ruimte in.
- **Alternatieven:** één kaart Fans met rijen; een kaart per spel over de volle breedte van de zijkolom; op de plek van de Tag een regel met de wedstrijd of het aantal deelnemers; de links als vraag.
- **Later:** zie _De kaarten van de open spellen staan onder elkaar_ in `designsysteem.md`: geen raster van twee bij twee en geen kleinere naam meer, maar één kaart per rij over de breedte van de zijkolom.
- **Later:** zie _Een kaart van een spel is wit, met het watermerk en de kop in de kleur van het spel_ in `designsysteem.md` (25 november 2026, #1648): de kaarten zijn wit, niet zacht.

## Wedstrijden linkt onder de wedstrijd naar het open spel

- **Datum:** 25 november 2026
- **Besluit:** Wedstrijden krijgt geen kaarten van de spellen, maar in het lopende seizoen een link onder de wedstrijd waarvoor een spel open is (#1645).
  De Prognose en Fjouwer staan onder hun wedstrijd in Programma, de Uitblinker onder de laatste wedstrijd in de uitslagen.
  De link begint met het icoon van het spel en eindigt met een pijl (`GameLinks`), en staat los van de link naar de wedstrijdpagina.
- **Waarom:** de vraag staat zo bij de wedstrijd zelf, en het programma blijft bovenaan.
- **Alternatieven:** kaarten boven Programma; alleen links voor de Prognose en de Uitblinker.

## Een kaart of link staat er alleen zolang het spel open is, en één plek zegt wanneer

- **Datum:** 25 november 2026
- **Besluit:** een kaart of link staat er alleen zolang het spel open is, en is voor iedereen gelijk (#1645).
  `loadOpenGames` (`apps/site/src/fans/open-games.ts`) is de ene plek die dat beslist, voor de voorpagina, Wedstrijden en later `/fans`.
  Het gebruikt de regels van de spellen zelf en leest bij elk bezoek, zonder eigen geheugen.
  Een spel dat niet gelezen kan worden, valt weg en komt in het logboek.
  De Fantest sluit als de volgende maand begint.
- **Waarom:** de pagina's blijven kort en cachebaar, en wat van jou is, staat op `/fans` en op de pagina van het spel.
  Lezen bij elk bezoek houdt de kaart gelijk met de klok.
- **Alternatieven:** de kaart altijd tonen, met de stand of de laatste uitblinker; de open spellen een paar minuten bewaren (dan blijft een gesloten spel langer staan).

## `/fans` toont per spel dat aan staat een kaart, met wat er speelt en wat van jou is

- **Datum:** 25 november 2026
- **Besluit:** `/fans` toont een kaart per spel dat aan staat, in de volgorde Prognose, Uitblinker, Fjouwer, Fantest, in een of twee kolommen (#1646).
  Elke kaart heeft de naam, een Tag met de staat, de wedstrijd of de maand, het aantal fans, een bovenste drie van de stand en de weg naar het spel (`GameStatusCard`).
  Een ingelogde fan die mee mag doen, ziet ook wat van die fan is: de voorspelling, de vier met de punten en de plek van de laatste wedstrijd, of de score van deze maand.
  Wie nog iets te doen heeft, ziet een oranje Tag "Nog te doen" en een knop.
  Een geblokkeerd account ziet wat een bezoeker ziet.
  "Wat komt er" staat er alleen zolang geen spel aan staat.
  Een spel dat niet gelezen kan worden, valt weg en komt in het logboek.
  - **De Tag** zegt "Open tot za 16.45" (groen), "Nog te doen" (oranje), "Gesloten" (grijs) of "Nog niet open" (neutraal).
    Op de kleine kaarten van de voorpagina staat geen moment, op deze pagina wel: hier is de kaart de plek om te zien tot wanneer je kunt.
    De Fantest noemt de laatste minuut van de maand ("Open tot ma 30 nov 23.59").
  - **De korte stand** volgt de regels van de ranglijst en zet er niemand onder: wie lager staat, ziet de eigen rij niet.
  - **Aantallen:** Fjouwer telt de fans die voor deze wedstrijd hebben opgeslagen, niet wie een eerdere vier meeneemt.
    Geblokkeerde accounts tellen nergens mee.
  - **Een vier** geldt als gedaan zolang alle vier tellen, ook als hij is overgenomen.
    Een speler die niet meer in de selectie zit, telt niet; de kaart noemt hem wel.
    Zolang de selectie niet bekend is, is er geen knop.
- **Waarom:** de pagina is de plek om in één keer te zien wat er te doen is.
  Ze komt nooit in een cache, dus persoonlijke inhoud kan hier.
- **Alternatieven:** een lichtere pagina met alleen de staat, één zin en een link per spel.
- **Later:** zie _Een fan vraagt de inloglink op de pagina van het spel zelf_ (25 november 2026, #1660): de kaart "Doe mee" is de witte kaart "Inloggen".

## `/fans` blijft vindbaar voor zoekmachines, ook met de korte standen

- **Datum:** 25 november 2026
- **Besluit:** `/fans` blijft op productie vindbaar en staat in de sitemap, ook nu de korte standen schermnamen tonen (#1646).
  De standen van de spellen op hun eigen pagina's veranderen niet.
- **Waarom:** `/fans` is de startpagina van het hoofdstuk, en die moet te vinden zijn.
  Wie zijn naam niet in de standen wil, zet dat uit op Mijn account.
- **Alternatieven:** `noindex` zolang de pagina een stand toont, zoals de ranglijst van de Fantest.

## Nederland staat op Op land in een eigen eerste kolom

- **Datum:** 25 november 2026
- **Besluit:** op `/spelers/overzicht/land` vult de kaart van Nederland de eerste kolom, en staan de andere landen en de bron in de kolommen ernaast (#1654).
  De tweede en derde kolom gebruiken grid lanes waar de browser dat kan, en anders rijen.
  Op twee kolommen staat Nederland links en de rest rechts.
  Op één kolom blijft de volgorde zoals ze was.
  De regel geldt alleen voor Nederland.
  Nederland staat ook eerst als een ander land meer spelers heeft; de balk onder de kop en De grootste landen houden de volgorde van grootte.
- **Waarom:** Nederland telt ongeveer de helft van de spelers en geen ander land komt in de buurt.
  Zo blijft Nederland eerst en volledig zichtbaar, zonder dat het de andere landen naar beneden duwt.
- **Alternatieven:** een eigen kaart over de volle breedte na de andere landen; de lijst van Nederland inklappen; Nederland opdelen per linie; alleen een link naar de lijst op naam; op een telefoon Nederland als laatste tonen (de volgorde op het scherm wijkt dan af van de leesvolgorde); op een telefoon inklappen.

## Spelers toont de Uitblinker van het seizoen bovenaan de zijkolom, en "In het kort" boven de selectie

- **Datum:** 25 november 2026
- **Besluit:** Spelers toont de Uitblinker van het seizoen bovenaan de zijkolom, "In het kort" wit boven de selectie en De nul gehouden onderaan (#1647).
  Een voorbij seizoen toont de Uitblinker van het jaar.
  Het lopende seizoen toont de Uitblinker van de laatste wedstrijd van dit seizoen met een uitslag, en de link naar het formulier zolang het venster open is.
  Zonder uitblinker en zonder open venster is er geen kaart.
- **Waarom:** de uitblinker hoort bij de spelers van het seizoen, niet alleen bij de dagen waarop je cijfers kunt geven.
- **Alternatieven:** "In het kort" onder de selectie; voor het lopende seizoen de koploper van het seizoen.
- **Later:** sinds 26 november 2026 staat tussen de Uitblinker en de vier kleine kaarten de kaart "Veranderingen in de selectie" (zie _Veranderingen in de selectie staan in de zijkolom van Spelers_, #788).
  Sinds 26 november 2026 staat "In het kort" zacht bovenaan de zijkolom, boven de Uitblinker, en staan de veranderingen als "Mutaties" onder de selectie (zie _"In het kort" staat bovenaan de zijkolom van Spelers_ en _De mutaties staan onder de selectie, als "Erin" en "Eruit"_, #1700).

## De ranglijst van de fans op Spelers › Cijfers toont de top 5

- **Datum:** 25 november 2026
- **Besluit:** de ranglijst van de fans op Spelers › Cijfers toont de top 5, met de andere spelers achter de uitklapper "Toon alle N spelers" (#1647).
  De plaatsen lopen door.
- **Waarom:** de pagina blijft kort, en de hele lijst is met één klik te zien.
- **Alternatieven:** een lijst van wie het vaakst Uitblinker van een wedstrijd was.
- **Later:** zie _De rest van een lijst komt met een knop in dezelfde tabel of lijst erbij_ (26 november 2026): de andere spelers staan in dezelfde tabel, achter de knop "Toon alle N spelers".

## Op de pagina Uitblinker staat altijd de kaart Eerdere winnaars

- **Datum:** 25 november 2026
- **Besluit:** op `/fans/uitblinker` staat bovenaan de zijkolom altijd een sterke kaart "Eerdere winnaars", ook zonder Uitblinker, met een zin die dat zegt (#1661).
  Zonder wedstrijd om cijfers over te geven gaat de kaart over het lopende seizoen.
  Ze vervangt de zachte kaart "Uitblinkers <seizoen>".
- **Waarom:** de link naar Uitblinker van het jaar staat zo altijd op dezelfde plek, bij de andere winnaars, en komt maar één keer voor.
  De sterke kaart valt op.
- **Alternatieven:** de zachte kaart met het seizoen in de kop houden; de link in de kaart "Zo werkt het" zetten (die gaat over de regels, en met een Uitblinker staat de link er dan twee keer of verhuist hij); een losse kaart met alleen de link.

## Een fan vraagt de inloglink op de pagina van het spel zelf

- **Datum:** 25 november 2026
- **Besluit:** een fan vraagt de inloglink op Fans en op de spelpagina's zelf, met een gedeeld onderdeel (`PageLogIn`, #1660).
  De kaarten "Doe mee" verdwijnen, en de pagina Inloggen blijft.
- **Waarom:** het scheelt een stap, en er is overal dezelfde weg naar binnen.
- **Alternatieven:** alleen de twee gekopieerde meldingen delen; één kaart "Doe mee" met knoppen voor alle spellen; het formulier alleen op de spelpagina's; zonder witte kaart in de bestaande kaart.

- **Datum:** 25 november 2026
- **Besluit:** in de kaart van een spel staat het formulier zonder eigen kaart en kop, onder een lijn.
  Op Fans en de Fantest, waar het los staat, is het een witte kaart met de kop "Inloggen".
  De tekst is één alinea: vet waarvoor je inlogt, en dan "We mailen je een link en een code.", ook op de pagina Inloggen.
  De link naast de knop heet "Maak een account".
  Dit vervangt de witte kaart binnen de kaart van het spel en de melding.
- **Waarom:** een kaart in een kaart zag er niet goed uit, en zonder lijn liep het formulier door in de wedstrijd.
  De korte tekst zegt genoeg.
- **Alternatieven:** de witte kaart binnen de kaart van het spel; een zacht vlak binnen de kaart; zonder lijn; de melding houden.

- **Datum:** 25 november 2026
- **Besluit:** het formulier is dat van de pagina Inloggen, met dezelfde actie (`LogInFields` en `requestLogIn`), met de pagina als adres om naar terug te gaan.
  Achter "Voorspellen" in de kaart "Daarna" gaat de uitklapper open als het formulier terugkomt met een fout of een grens.
- **Waarom:** controles, grenzen en antwoorden blijven zo op één plek, en de pagina werkt ook zonder JavaScript.
- **Alternatieven:** een eigen actie per spel; een formulier dat naar de pagina Inloggen gaat en daar de fouten toont.

## De spellen van Fans delen hun kaarten

- **Datum:** 25 november 2026
- **Besluit:** de spellen delen hun gekopieerde kaarten in de code (`src/fans/GameCards.tsx`: de wedstrijdregel, de kaart "Stand", de tabel van de hele stand, de kaart zonder wedstrijd en de kaart "Punten") en houden elk hun eigen teksten en kolommen (#1660).
  De kaart "Stand" zegt bij beide spellen "Nog geen stand dit seizoen." als er geen rij te tonen is.
- **Waarom:** de kopieën liepen al uiteen.
  De teksten verschillen omdat de spellen verschillen.
- **Alternatieven:** de teksten en de opbouw gelijkmaken; de kopieën laten staan.

- **Datum:** 25 november 2026
- **Besluit:** het delen van de kaarten en het inloggen op de pagina zitten in één issue.
- **Waarom:** beide veranderen dezelfde kaarten van de spellen.
- **Alternatieven:** twee issues, met het opruimen apart.

## Stand Prognose wisselt met SwitchLinks

- **Datum:** 25 november 2026
- **Besluit:** Stand Prognose kiest tussen "Seizoen" en "Per wedstrijd" met `SwitchLinks` (#1660).
- **Waarom:** de andere pagina's wisselen zo ook.
  Links werken zonder JavaScript, dus een aparte versie is niet nodig, en een klik telt niet als nieuw bezoek.
- **Alternatieven:** de eigen schakelaar houden.

## De Uitblinker van de uitblinkers valt op in de kaart van zijn seizoen

- **Datum:** 25 november 2026
- **Besluit:** de Uitblinker van de uitblinkers krijgt geen eigen kaart meer (#1667).
  De kaart van zijn seizoen is zacht en houdt haar kop, en de winnaar heet daar "Uitblinker van de uitblinkers".
  Zijn ster is dezelfde als de andere.
  Staan twee spelers gelijk op het hoogste gemiddelde, op twee decimalen, dan heet elk van hen zo, ook in twee seizoenen.
  De kaarten staan over de hele breedte in twee kolommen, en de intro is "Deze spelers kregen van jullie de hoogste gemiddelde cijfers:".
  Onder een winnaar zonder aantal cijfers staat "Gemiddelde van alle cijfers" in plaats van "Seizoencijfer van de Fansite"; de bronregel onder de kaarten noemt de Fansite nog.
- **Waarom:** de losse kaart herhaalde een speler die al op de pagina stond.
  De zachte kaart en het label zeggen genoeg; een ander teken vond de projecteigenaar bij nader inzien niet nodig, anders dan het issue vroeg.
- **Alternatieven:** de losse kaart houden; de beste bovenaan in een brede kaart; een groter zegel in een andere kleur voor de beste (zie ook _De uitblinker staat in een ster met facetten_ in `designsysteem.md`).

## Op het veld staat een speler van de tegenstander zonder voornaam

- **Datum:** 25 november 2026
- **Besluit:** op het veld en bij de doelpuntenmakers boven de score staat een speler van de tegenstander zonder voornaam (#1672).
  Met een persoon komt de naam uit de persoon, met het voorvoegsel en de achternaam.
  Zonder persoon valt het eerste woord weg.
  Een naam van één woord blijft heel, en ook een naam die met een voorvoegsel begint (`van Hanegem`), want daar staat geen voornaam.
  Een gedeelde naam in één opstelling krijgt de beginletter, en bij dezelfde beginletter de hele voornaam.
  Alle spelers van de tegenstander in het verslag tellen daarbij mee, ook de wissels, zodat een speler overal op de pagina dezelfde korte naam heeft.
  De opstellingenlijst, de wissels, het verloop en de zin voor een schermlezer tonen de hele naam.
  De regel staat in `shortOpponentNames` in `apps/site/src/player-name.ts`.
- **Waarom:** het veld toont onze spelers al met hun achternaam, en een hele naam neemt op een smal veld veel ruimte.
- **Alternatieven:** de hele naam houden; alleen het laatste woord tonen (dan wordt "da Silva Moreira" alleen "Moreira"); een veld voor de korte naam in het beheer.
- **Later:** zie _De volledige naam, behalve op het veld en de vakjes van Fjouwer_ (28 november 2026): bij de doelpuntenmakers boven de score staat de volledige naam.
  Op het veld blijft de regel, en een achternaam die vooraan staat begint met een hoofdletter.
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ in `designsysteem.md` (30 november 2026): de opstellingenlijst is er alleen voor een team dat niet op het veld staat.

## Per seizoen toont de minuten van een speler, als elke wedstrijd een opstelling heeft

- **Datum:** 26 november 2026
- **Besluit:** de kaart "Per seizoen" heeft een kolom met de minuten (`tableColumns.minutes`), na de basis bij een veldspeler en na gespeeld bij een doelman (#1674).
  - **Welk seizoen:** een seizoen toont de minuten alleen als elke gespeelde wedstrijd een verslag heeft met onze elf basisspelers.
    Het verslag mag af zijn (`klaar`) of niet (`bezig`).
    Anders staat er een streepje, en onder de tabel: "Minuten tellen alleen in een seizoen met een opstelling bij elke wedstrijd."
  - **Berekening:** `minutesPlayed`, dezelfde functie als op Spelers › Cijfers, over elk verslag met hem.
  - **Verschil:** Spelers › Cijfers, en de andere kolommen van de kaart, tellen alleen de verslagen die af zijn.
    De minuten kunnen daardoor over meer wedstrijden gaan dan "gespeeld" in dezelfde rij.
    In een verslag dat niet af is, kan een wissel ontbreken, en dan wijkt het aantal minuten iets af.
    Liet de import een rode kaart zonder minuut weg, dan telt de speler de hele wedstrijd.
  - **De regels onder de tabel** zeggen waar de minuten vandaan komen bij een seizoen met minuten waarvan niet elk verslag af is.
    Dat is "(36 van 42, de minuten uit alle 42)" achter de opstellingen, "Cijfers van Wikipedia, de minuten uit onze opstellingen" of "Alleen de doelpunten en de minuten".
    Zonder doelpunt van de speler is het "Alleen de minuten".
    Met één competitie gekozen valt "de minuten uit alle 42" weg, want dan tellen alleen de minuten van die competitie.
    Bij alleen de Eredivisie is het "Per competitie alleen de doelpunten en de minuten".
    Heeft zo'n seizoen een streepje, dan staat er "Een streepje: dat cijfer hebben we niet van dat seizoen."
  - **Eredivisie:** met alleen de Eredivisie tellen de minuten van die wedstrijden, en moet nog steeds elke wedstrijd van het seizoen een opstelling hebben.
  - **Totaal:** de rij telt de seizoenen met minuten op, en toont een streepje als geen seizoen ze heeft.
    De kolom blijft dan staan, naast de andere cijfers.
  - **Op een telefoon** staan de minuten meteen in de tabel, en de kaarten blijven achter "Toon meer".
    Daarvoor staan de kolommen dichter op elkaar (zie _Een tabel met "Toon meer" heeft op een smal scherm minder ruimte tussen de kolommen_ in `designsysteem.md`).
- **Waarom:** de minuten komen uit de verslagen, en een seizoen met ontbrekende opstellingen geeft een te laag getal dat op weinig speeltijd lijkt.
  Met alleen de verslagen die af zijn, had in de kopie van acceptatie van 25 november 2026 alleen 2026/27 minuten.
  In 1998/99 tot en met 2002/03 en 2005/06 heeft daar elke wedstrijd een opstelling, maar zijn enkele verslagen niet af.
- **Alternatieven:** alleen de verslagen die af zijn (bijna overal een streepje); altijd het getal tonen met "uit N van M wedstrijden"; de kolom alleen tonen als elk seizoen van de speler compleet is; geen kolom.
- **Later:** sinds 30 november 2026 staan de kolommen niet meer dichter op elkaar, en staat basis achter "Toon meer" (#1782); zie _Tussen twee cijferkolommen staat op elke breedte 16 pixels_ in `designsysteem.md`.

## De redactie zet een eigen markering, geen niveau

- **Datum:** 26 november 2026
- **Besluit:** per seizoen staat er een markering "compleet volgens de redactie" los van de spelers (#1675).
  De berekening leest haar en geeft `compleet` met kans 95.
  - De markering staat in de tabel `squad_complete_marks`, met wie haar zette en wanneer.
  - `storeCompleteness` leest haar, dus het beheer, de import en `import:completeness` komen op dezelfde uitkomst.
- **Waarom:** de redactie weet soms dat een lijst heel is terwijl de bron dat niet kan weten.
  Een eigen markering overleeft elke import, en er blijft één regel die het niveau uitrekent.
- **Alternatieven:** de redactie kiest zelf een niveau (een tweede regel naast de berekening).
  Een nieuwe bron bovenaan de lijst (een bron hoort bij een speler, niet bij een seizoen).

## Alleen een ontbrekende doelpuntenmaker gaat boven de markering

- **Datum:** 26 november 2026
- **Besluit:** bij een gemarkeerd seizoen verlaagt alleen de controle `scorers` de kans.
  De markering blijft staan, ook als de lijst daarna verandert (#1675).
  - Beheer > Spelers noemt wie ontbreekt.
  - Elke wijziging van doelpunten in het beheer rekent het seizoen meteen opnieuw uit, in dezelfde transactie.
    Dat geldt ook voor een verslag, een live verslag, een verwijderde wedstrijd en het overnemen van Wikipedia.
    De uurlijkse import rekent alleen het lopende seizoen uit, dus een afgelopen seizoen wacht niet op haar.
  - Personen samenvoegen en een persoon aanpassen rekenen elk seizoen van die persoon opnieuw uit.
- **Waarom:** een doelpuntenmaker die ontbreekt is een bewezen gat.
  Het aantal spelers en de sommen van een tabel zijn vermoedens, en die weet de redactie beter.
- **Alternatieven:** de markering wint altijd (de site kan dan iets zeggen dat aantoonbaar niet klopt).
  Alle controles blijven gelden (een kleine selectie is dan nooit te markeren).
  De markering vervalt bij elke wijziging van de lijst (steeds opnieuw markeren).

## Alleen een afgelopen seizoen, door eigenaar of redacteur

- **Datum:** 26 november 2026
- **Besluit:** markeren kan vanaf 1 juli na het seizoen, op Beheer > Spelers, door eigenaar en redacteur (#1675).
  De pagina toont wie en wanneer, en beide acties komen in het logboek.
- **Waarom:** de selectie van het lopende seizoen kan nog veranderen.
  De rollen zijn dezelfde als bij het toevoegen van een speler.
- **Alternatieven:** ook het lopende seizoen (de markering veroudert bij een transfer).
  Alleen de eigenaar.
  Alleen het logboek zonder naam en datum op de pagina.

## De kaart zegt dat de redactie het zegt

- **Datum:** 26 november 2026
- **Besluit:** de zin is "We kennen N spelers van dit seizoen.
  Volgens de redactie is de selectie compleet.", en de kaart toont alle spelers van het seizoen (#1675).
  Wie de markering zette, staat niet op de site.
- **Waarom:** de lezer ziet waar de zekerheid vandaan komt.
  Een lijst die compleet heet, mag geen spelers verbergen.
- **Alternatieven:** "Dit is de hele selectie" (zegt niet wie dat weet).
  De zin van `compleet` met "Waarschijnlijk" (zwakker dan wat de redactie weet).

## De kaart Selectie toont het hoeveelste seizoen alleen met complete seizoenen

- **Datum:** 26 november 2026
- **Besluit:** achter de naam van een speler staat "Ne seizoen", zoals "3e seizoen" (#811).
  Dat staat er alleen als elk seizoen in `squad_completeness` het niveau `compleet` heeft, vanaf het seizoen vóór de eerste van de speler tot en met het getoonde.
  Ook een seizoen ertussen zonder de speler moet compleet zijn.
  De markering van de redactie (#1675) telt mee.
  De regel staat in `squadSeasonNumber` in `packages/db`.
- **Waarom:** een lijst die `bijna` compleet is, kan iemand uit de selectie missen, en dan is "1e seizoen" onwaar.
  Het gevolg is dat een seizoen vaak niets toont tot de redactie eerdere seizoenen markeert.
- **Alternatieven:** ook `bijna` laten tellen.
  Alleen het getoonde en het vorige seizoen toetsen (vanaf "2e seizoen" kan het getal te laag zijn).
  Altijd tellen.

## De regel noemt geen totaal, en zonder bewijs staat er niets

- **Datum:** 26 november 2026
- **Besluit:** de regel noemt alleen het hoeveelste seizoen, zonder "van M".
  Kunnen we het getal niet bewijzen, dan staat achter de naam niets (#811).
- **Waarom:** een totaal is alleen te bewijzen voor wie in een later compleet seizoen ontbreekt, nooit voor de huidige selectie, en een terugkeer verandert het achteraf.
  Een andere tekst, zoals "sinds 2012/13", heeft hetzelfde gat bij een onvolledig eerder seizoen.
- **Alternatieven:** "van M" op oude seizoenen waar het te bewijzen is.
  "sinds" met een jaartal.
  Een kanttekening onder de kop.

## Een speler die terugkomt telt door

- **Datum:** 26 november 2026
- **Besluit:** het getal is het aantal seizoenen tot en met het getoonde met de persoon in een selectielijst van ons, uit elke bron (#811).
  Seizoenen van voor en na een onderbreking tellen samen, en een seizoen waarin de speler halverwege kwam of vertrok, telt mee.
- **Waarom:** dat is wat "het 3e seizoen bij de club" zegt.
- **Alternatieven:** na een onderbreking weer bij 1 beginnen.

## De rest van een lijst komt met een knop in dezelfde tabel of lijst erbij

- **Datum:** 26 november 2026
- **Besluit:** vijf kaarten tonen één tabel of lijst met de knop van `ShowAll`, en niet meer een tweede deel onder een `Disclosure` (#1690): "Cijfers van de fans", "Topscorers sinds 1990/91" ("Toon de top 25"), "Clubtopscorer per seizoen", "Seizoen voor seizoen" en "Eerdere wedstrijden" van Fjouwer ("Toon alle N wedstrijden").
  Alleen "Clubtopscorer per seizoen" sorteert, over alle seizoenen.
  Uitklappers die iets anders verbergen dan de rest van dezelfde lijst blijven een `Disclosure`.
- **Waarom:** het is één lijst, met één bijschrift, doorlopende plaatsen en sorteren over alle regels.
- **Alternatieven:** de twee delen houden.

## De kaart Cijfers van de fans volgt het seizoen van de pagina

- **Datum:** 26 november 2026
- **Besluit:** de kaart "Cijfers van de fans" heeft geen eigen keuze voor het seizoen en geen `?seizoen=` meer, en toont altijd het seizoen van de pagina (#1691).
  Telt er in het lopende seizoen nog geen speler, dan staat er "Dit seizoen zijn er nog geen cijfers.", en in een eerder seizoen "Geen verkiezing in dit seizoen".
  Een oud adres met `?seizoen=` toont het seizoen van de pagina.
- **Waarom:** er is een keuze per pagina, en de kaart toont nooit een ander seizoen dan de rest.
- **Nadeel:** cijfers van een seizoen zonder wedstrijden in de database zijn op deze pagina niet meer te zien.
- **Alternatieven:** de eigen keuze houden.

## De veranderingen alleen bij twee selecties die bijna of helemaal compleet zijn

- **Datum:** 26 november 2026
- **Besluit:** de kaart "Veranderingen in de selectie" verschijnt als het seizoen en het seizoen ervoor `bijna` of `compleet` zijn (#788).
  Bij `bijna` zegt een regel dat een naam er ten onrechte kan staan.
  Nieuw of weg is wie op de kaart Selectie van het ene seizoen staat en in geen enkele rij van het andere.
  Een speler volgen we op zijn persoon, en op zijn naam als een van de twee rijen geen persoon heeft.
- **Waarom:** een ontbrekende speler lijkt vertrokken of nieuw.
  Deze grens geeft 19 van de 36 paren, en twee complete seizoenen geven er maar 6 (kopie van acceptatie van 25 november 2026).
  Wie alleen uit de verslagen komt, staat niet op elke kaart Selectie, en telt daarom wel als aanwezig.
- **Alternatieven:** alleen twee complete seizoenen.
  Elk seizoen met een waarschuwing (bij een onvolledige selectie is de lijst dan vooral onjuist).
- **Later:** sinds 26 november 2026 heet de kaart "Mutaties" (zie _De mutaties staan onder de selectie, als "Erin" en "Eruit"_, #1700).
  Wanneer de kaart verschijnt en wie in welke lijst staat, blijft zoals het is.

## De kaart zegt "niet meer in de selectie", zonder datum of reden

- **Datum:** 26 november 2026
- **Besluit:** de kaart vergelijkt twee seizoenen en toont geen vertrekdatum, geen bestemming en niet wie tijdens het lopende seizoen vertrok (#788).
- **Waarom:** we slaan niet op waarom of waarheen iemand ging.
  `left_squad_at` is het moment waarop de import een speler niet meer zag, niet het moment van vertrek.
- **Alternatieven:** het woord "vertrokken".
  Een derde lijst met wie in het lopende seizoen uit de selectie ging, met die datum.
- **Later:** sinds 26 november 2026 heet die lijst "Eruit" (zie _De mutaties staan onder de selectie, als "Erin" en "Eruit"_, #1700).
  Een datum, bestemming of reden toont de kaart nog steeds niet.

## Veranderingen in de selectie staan in de zijkolom van Spelers

- **Datum:** 26 november 2026
- **Besluit:** de kaart staat zacht in de zijkolom van `/spelers` en van elk seizoen, onder de Uitblinker en boven de vier kleine kaarten (#788).
  De bronvermelding noemt dan ook de pagina's van de selectie van het seizoen ervoor.
- **Waarom:** de veranderingen horen bij de lijst zelf, en de selectie blijft de inhoud van de pagina.
  De kaart "In het kort", waar ze eerst onder zou staan, is sinds #1647 in de brede kolom.
  De vergelijking leunt op de pagina's van het vorige seizoen, en een bron noemen we altijd.
- **Alternatieven:** op Spelers › Cijfers.
  In de brede kolom onder "In het kort" (dan komt de selectie lager).
- **Later:** sinds 26 november 2026 heet de kaart "Mutaties" en staat ze wit in de hoofdkolom onder de selectie (zie _De mutaties staan onder de selectie, als "Erin" en "Eruit"_, #1700).
  De bronvermelding blijft zoals ze is.

## De aantallen per positie staan in "In het kort"

- **Datum:** 26 november 2026
- **Besluit:** onder "Spelers" staan vier regels per positie, en "Positie onbekend" als iemand er geen heeft, alleen bij een selectie die `bijna` of `compleet` is (#788).
- **Waarom:** de kaart Selectie groepeert al per positie, dus alleen de aantallen zijn nieuw.
  Bij een onvolledige selectie zegt een telling niets.
- **Alternatieven:** een getal achter elke kop in de kaart Selectie.
  Een eigen kaart.
  Niet tellen.
- **Later:** sinds 26 november 2026 telt de kaart de spelers niet meer per positie (zie _"In het kort" telt de spelers niet per positie_, #1700).

## "In het kort" staat bovenaan de zijkolom van Spelers

- **Datum:** 26 november 2026
- **Besluit:** "In het kort" staat zacht bovenaan de zijkolom, boven de Uitblinker (#1700).
- **Waarom:** de selectie komt zo meteen onder de seizoenskiezer, en de cijfers in het kort vullen de lijst aan.
- **Alternatieven:** onder de Uitblinker.
  Boven de selectie in de brede kolom, zoals sinds #1647.

## "In het kort" telt de spelers niet per positie

- **Datum:** 26 november 2026
- **Besluit:** de aantallen per positie verdwijnen van de kaart (#1700).
- **Waarom:** de kaart wordt er lang van, en de kaart "Selectie" groepeert de spelers al per positie.
- **Alternatieven:** de aantallen houden.
  Ze achter de koppen in de kaart "Selectie" zetten.

## De mutaties staan onder de selectie, als "Erin" en "Eruit"

- **Datum:** 26 november 2026
- **Besluit:** de kaart heet "Mutaties" en staat wit onder de selectie, met "Erin" en "Eruit" en hun aantallen (#1700).
  De zin "Vergeleken met …" vervalt.
  De delen staan naast elkaar als de kaart breed genoeg is, en op een telefoon onder elkaar (`CardColumns`).
- **Waarom:** de brede kolom heeft ruimte voor twee lijsten naast elkaar.
  Op een smal scherm passen namen dan niet op een regel.
  `CardColumns` meet de plaats waar de delen staan en houdt de volgorde van lezen, dus er is geen nieuw component nodig.
  Elk deel is een doorzichtige `Card`, die binnen een kaart geen ruimte aan de zijkanten heeft.
- **Alternatieven:** in de zijkolom, zoals in #788.
  Ook op een telefoon naast elkaar.
  De koppen "Nieuw" en "Niet meer in de selectie" houden.
  Een zachte kaart.

## De mutaties staan op achternaam

- **Datum:** 26 november 2026
- **Besluit:** "Erin" en "Eruit" sorteren op de achternaam zonder voorvoegsel, en daarna op de voornaam (#1700).
  De kaart "Selectie" blijft op positie en rugnummer.
- **Waarom:** zonder kopjes per positie zoek je een naam het snelst op alfabet.
- **Alternatieven:** de volgorde van de kaart "Selectie".
  Ook de selectie op achternaam.

## De kaarten in de smalle kolom van een wedstrijdpagina staan in één sectie

- **Datum:** 26 november 2026
- **Besluit:** op de pagina van een wedstrijd en op de Voorbeschouwing staan de kaarten van de smalle kolom samen in één `Page.Section` met een naam (#1702).
  Op de pagina van een wedstrijd is dat "Van de fans en de bron", met Uitblinker, Prognose, Fjouwer en de bronvermelding.
  Op de Voorbeschouwing is dat "Stand, vorm en prognose", met Stand, Vorm, Onze schutters en Prognose.
  Op de Voorbeschouwing is de volgorde in de bron en op een telefoon Stand, Vorm, Onze schutters, Prognose, Onderling, Nieuws, bron, en staat de bronvermelding vanaf 52 rem in de brede kolom onder Nieuws.
- **Waarom:** kaarten met elk een eigen gebied delen hun rijen met de brede kolom, en dat geeft gaten.
  Eén sectie kan alleen blokken bevatten die in de bron achter elkaar staan, en zonder `order` is de bron de volgorde op een telefoon.
  De bronvermelding sluit zo op elk scherm de pagina af.
- **Alternatieven:** eerst Onderling en Nieuws en dan de smalle kaarten (de stand en de vorm zakken op een telefoon ver naar beneden).
  Alleen de pagina van een gespeelde wedstrijd herstellen (de Voorbeschouwing houdt haar gaten).
  De bronvermelding in de smalle sectie (dan staat de bron op een telefoon vóór Onderling).
- **Later:** zie _De kaarten van de fans staan op elk scherm direct onder de uitslag_ en _Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom_ (30 november 2026): op de pagina van een wedstrijd is er geen smalle kolom meer.
  De sectie heet daar "Van de fans" en heeft alleen de kaarten van de fans; de bronvermelding sluit de pagina af.
  Voor de Voorbeschouwing blijft deze beslissing gelden.

## De kaarten Het makkelijkst en Het moeilijkst tonen een vaste top 5

- **Datum:** 27 november 2026
- **Besluit:** beide kaarten tonen een vaste top 5 in één tabel, zonder knop (#1706).
  `topPointsPlaces` en `hardestPlaces` zijn 5 en het bijschrift is "De eerste 5 clubs waartegen …".
  - **Geen minimum aantal clubs meer:** een kaart toont de clubs die meetellen, hoogstens vijf, ook als dat er minder dan tien zijn.
    `topPointsClubs` is weg.
    Een club telt nog steeds mee vanaf 5 gespeelde wedstrijden in de keuze.
  - **Geen enkele club:** dan staat er "Nog geen club met minstens 5 gespeelde wedstrijden." in plaats van een lege tabel.
  - **Op beide kaarten:** een club kan op allebei de kaarten staan.
- **Waarom:** de kaarten worden korter en de pagina blijft overzichtelijk.
  De projecteigenaar wil bij weinig clubs liever een tabel dan een zin.
- **Alternatieven:** de top 10 houden; het minimum van 10 clubs houden, zodat een club minder vaak op beide kaarten staat; ook zonder clubs een tabel tonen (een tabel zonder rijen).
- **Later:** vervangt de top 10 uit _De kaarten Het makkelijkst en Het moeilijkst tonen een vaste top 10 in één onderdeel, `RankingCard`_ (19 november 2026) in `redactie.md`, en het minimum van 10 clubs daaruit.
- **Later:** zie _Het minimum van Het makkelijkst en Het moeilijkst hangt af van de competitie_ (1 december 2026): 5 wedstrijden geldt alleen nog bij Alles en bij de competitie, en de zin zonder tabel noemt het aantal van de keuze.
  De vaste top 5 blijft.

## De volledige naam, behalve op het veld en de vakjes van Fjouwer

- **Datum:** 28 november 2026
- **Besluit:** een speler staat met zijn volledige naam, ook in de doelpuntenregel en boven de score (#1714).
  Alleen het veld en de vakjes van "Jouw vier" tonen de achternaam.
- **Waarom:** namen door elkaar lezen rommelig, en de volledige naam is de enige die we ook zonder persoon hebben.
  Op het veld en de vakjes is te weinig ruimte.
- **Hoe:** de doelpuntenregel toont de naam die we tonen (`shownGoalName`): die van de persoon, en zonder persoon die van de bron.
  `scorerNameOf` en `goalsWithInitials` zijn weg.
  Fjouwer toont de volledige naam op de kaarten, bij de keuze van de supporters en bij de punten.
- **Alternatieven:** overal in de doelpuntenregel de achternaam, met zelf splitsen zonder persoon; de verdeling van eerder, met de achternaam waar de ruimte krap is; Fjouwer helemaal kort of helemaal lang.
- **Later:** 28 november 2026 (#1715): de vakjes van "Jouw vier" zijn de namen bij het veld, zie _Een klein half veld met de namen ernaast_ in `designsysteem.md`.

## Naamgenoten krijgen een beginletter

- **Datum:** 28 november 2026
- **Besluit:** waar alleen de achternaam staat, krijgen twee spelers met dezelfde achternaam de beginletter, en bij dezelfde beginletter de hele voornaam.
- **Waarom:** dat is kort en het is al de regel op het veld.
- **Hoe:** op het veld gelden de regels van nu (`leadOfNamesake` en `shortOpponentNames`).
  Op de vakjes van "Jouw vier" geldt het voor twee spelers met dezelfde achternaam in de selectie waaruit je kiest (`withLeads` in `apps/site/src/player-name.ts`).
- **Alternatieven:** de hele voornaam.
- **Later:** 28 november 2026 (#1715): wat hier over de vakjes van "Jouw vier" staat, geldt voor de namen bij het veld, zie _Een klein half veld met de namen ernaast_ in `designsysteem.md`.

## Een achternaam die vooraan staat, krijgt een hoofdletter

- **Datum:** 28 november 2026
- **Besluit:** zonder voornaam of beginletter begint de getoonde naam met een hoofdletter, ook bij een buitenlands voorvoegsel.
  De opgeslagen naam verandert niet.
- **Waarom:** zo schrijf je het in het Nederlands, en één regel voor alle voorvoegsels is voorspelbaar.
- **Hoe:** de regel staat op één plek, `capitaliseName` in `packages/shared/src/player-name.ts`.
  Een naam die met een apostrof begint, zoals "’t Hart", blijft zo.
  Een query voor bezoekers gebruikt `nameInFront` in `packages/db/src/shown-name.ts`; het beheer en de importer tonen en koppelen de naam zoals hij is opgeslagen.
  Lijsten op achternaam, zoals "Aken, Joost van", splitsen de opgeslagen naam (`splitStoredName`).
- **Alternatieven:** alleen Nederlandse voorvoegsels; alleen in de doelpuntenregel, zoals eerder.

## Een middenpunt tussen de doelpunten

- **Datum:** 28 november 2026
- **Besluit:** de doelpuntenregel zet een middenpunt tussen de doelpunten.
  De minuut blijft vóór de naam.
- **Waarom:** met volledige namen scheidt een middenpunt de doelpunten duidelijker, en de andere regels op de kaart gebruiken het ook.
- **Hoe:** het punt zit met een spatie die niet afbreekt aan het doelpunt ervoor, dus geen regel begint ermee.
  Het is `aria-hidden`; een schermlezer houdt "; " tussen de doelpunten.
- **Alternatieven:** de komma houden; de naam vóór de minuut; elk doelpunt op een eigen regel.
- **Later:** 29 november 2026 (#1718): ook boven de score staat de minuut vóór de naam, zie _De doelpuntenmakers boven de score volgen de doelpuntenregel_ in `designsysteem.md`.

## Na een geweigerde keuze blijft staan wat is opgeslagen

- **Datum:** 28 november 2026
- **Besluit:** weigert de server de keuze in Fjouwer, dan tonen het veld en de lijst de vier die de server kent, niet de vakjes die je had aangevinkt (#1715).
  Na opslaan vraagt de actie met `refresh()` de pagina opnieuw op, zodat het veld ook met JavaScript de opgeslagen vier toont.
- **Waarom:** het veld laat zo nooit een ploeg zien die niet is opgeslagen of die niet mag, zoals drie spelers op een linie.
- **Alternatieven:** de aangevinkte spelers tonen, zoals de tegels deden (dan moet het veld ook plek maken voor drie of meer op een linie, en vallen spelers na de vierde weg); de opgeslagen vier uit het antwoord van de actie lezen (na een latere weigering is dat antwoord weg).

## De kaarten van de fans staan op elk scherm direct onder de uitslag

- **Datum:** 30 november 2026
- **Besluit:** Uitblinker, Prognose en Fjouwer staan onder de kaart met de uitslag, op een breed scherm in een rij (#1744).
  Op een telefoon staan ze in dezelfde volgorde onder elkaar, dus vóór de opstelling.
  - **Eén gebied:** de kaarten die er zijn, staan samen in een `Page.Section` met de naam "Van de fans", in `CardColumns`.
  - **De kolommen:** met drie kaarten drie kolommen vanaf 52 rem en twee vanaf 28 rem; met een of twee kaarten twee kolommen, dus elke kaart op de helft.
    Zonder kaarten is er geen rij en geen gebied.
- **Waarom:** wat de fans vinden krijgt zo een plek bovenaan.
  Dezelfde volgorde op elk scherm houdt de volgorde van lezen en van de toets Tab gelijk aan het beeld.
- **Alternatieven:** de rij onder Opstelling en Verloop (de opstelling komt dan eerst); op een telefoon een andere volgorde dan op een breed scherm.

## Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom

- **Datum:** 30 november 2026
- **Besluit:** de wedstrijdpagina heeft geen smalle kolom meer.
  Opstelling en Verloop staan vanaf 52 rem in twee even brede kolommen, en de bronvermelding sluit de pagina af (#1744).
- **Waarom:** beide kaarten vertellen de wedstrijd zelf.
  Naast korte kaarten van de fans was de opstelling lang en bleef er veel ruimte leeg.
- **Alternatieven:** de opstelling en het verloop in de brede kolom houden, met de rest in de smalle kolom (zoals eerder).
- **Keuzes bij het bouwen** (30 november 2026):
  - **De gebieden:** de pagina noemt haar gebieden zelf (`areasOf` in `report-page.tsx`), met `columns="equal"`, want `pageAreas` kent alleen een hoofdkolom met cellen ernaast.
    Strafschoppenserie staat in de cel van Verloop.
  - **Verversen:** de cel van Opstelling en de cel van Verloop zijn zelf de delen die tijdens de wedstrijd verversen (`lineup` en `course`).
    Eén deel om beide kaarten kan niet meer, nu ze in twee cellen staan.
    Een wikkel met `Contents` in een cel zou de ruimte tussen de kaarten in die cel weghalen.
  - **De bronvermelding** staat in een gewone cel, zonder gebied met een naam: ze staat niet naast de hoofdinhoud, en een gebied zonder bron zou leeg zijn.
    Een sectie "De bron", zoals op de Voorbeschouwing, viel daarom af.

## De zin over de schatting van het aantal toeschouwers gaat overal weg

- **Datum:** 30 november 2026
- **Besluit:** geen pagina of kaart zegt nog dat het aantal toeschouwers een schatting is volgens Wikipedia (#1744).
- **Waarom:** de aantallen van wedstrijden uit het archief van de Fansite komen niet van Wikipedia, dus daar klopt de zin niet.
  De bronvermelding onder de pagina noemt de bronnen al.
- **Alternatieven:** de zin alleen op de wedstrijdpagina weghalen; per bron een eigen zin.

## De schakelaar voor het verversen staat onder de knop

- **Datum:** 30 november 2026
- **Besluit:** in de verversingskaart staat "Ververs automatisch" op elk scherm op een eigen regel onder "Ververs nu" (#1756).
- **Waarom:** de volgorde is op elk scherm gelijk, en de gewone ruimte van een kaart is genoeg.
- **Alternatieven:** naast elkaar met ruimte ertussen, en onder elkaar op een smal scherm (vraagt misschien een nieuw onderdeel voor de indeling).
- **Keuzes bij het bouwen** (30 november 2026):
  - **Een eigen alinea:** de knop en de schakelaar staan elk in een `Text`, want de flow van de kaart zet ruimte tussen blokken en zij staan anders op één regel.
    De schakelaar houdt zo zijn eigen breedte als klikvlak.
  - **De melding en de uitslag:** hun omhulsel `Contents` is zelf een flow (`hf-flow`), want de flow van de cel raakt kaarten in een omhulsel zonder vorm niet.
    De site krijgt geen eigen CSS.
  - **De verborgen regel** (`LiveState`) staat op een wedstrijd die live is achteraan in dat omhulsel, zodat de uitslag de middelste ruimte houdt tot de verversingskaart.
    Op een andere pagina staat hij vóór de uitslag: als laatste kind van de cel gaf hij de uitslag een marge boven op de ruimte tussen de cellen.

## Na het einde krijgt een open pagina nog een keer de delen die tijdens de wedstrijd verversen

- **Datum:** 30 november 2026
- **Besluit:** de verversing die het einde ziet, vervangt dezelfde delen als tijdens de wedstrijd (#1757).
  De rest van de pagina blijft staan.
- **Waarom:** wat de schermlezer hoort en wat op het scherm staat, klopt dan met elkaar.
  De bezoeker houdt zijn plaats op de pagina.
- **Alternatieven:** de hele pagina opnieuw laden (de focus en de plaats gaan verloren); een knop "Toon de einduitslag" (de bezoeker moet iets doen).
- **Keuzes bij het bouwen** (30 november 2026):
  - **Altijd gemarkeerd:** elke pagina van een verslag markeert de delen met `data-live-region`, ook als de wedstrijd niet live is.
    Het antwoord na het einde heeft ze zo, en de server hoeft niet te weten welke pagina nog open staat.
    Zonder lopende wedstrijd is er geen verversingskaart, dus ook geen verzoek.
  - **De verborgen regel blijft:** de pagina na het einde zet `LiveState` vóór de uitslag, buiten de delen.
    Het deel dat de regel had, houdt er een achteraan, met de nieuwe stand (`replaceRegions`).
    Anders raakt de uitslag de verversingskaart.
  - **De focus:** stond hij op "Ververs nu" of op de schakelaar, dan gaat hij zonder scrollen naar de regel "Laatst bijgewerkt om".
    Dat geldt ook als het verversen na vier uur stopt.
    De regel kan pas de focus krijgen als de knoppen weg zijn (`tabIndex={-1}`).
  - **Alternatieven bij het bouwen:** een flow in het designsysteem die onder zijn laatste kind ruimte houdt als er iets volgt (een regel in `flow.css` voor alleen deze plek); een lege alinea tussen de uitslag en de verversingskaart (inhoud die niets zegt).

## Per competitie verbergt winst, gelijk en verlies op een smalle kaart

- **Datum:** 30 november 2026
- **Besluit:** op een smalle kaart, zoals op een telefoon, wachten in de tabel Per competitie de kolommen winst, gelijk en verlies achter de knop "Toon meer" (`DataTable.More`).
- **Waarom:** sinds elk aantal vanaf 1.000 een punt heeft (zie `redactie.md`), moet de tabel met alle zes de kolommen op 320 pixels zijwaarts schuiven (#1760).
  #1761 doet dit bij de andere volle tabellen.
- **Alternatieven:** wachten op #1761 (dan schuift de pagina tot die tijd zijwaarts); de doelcijfers over twee regels (een score leest dan slecht).
- **Wat niet past:** opengeklapt is de tabel op 320 pixels nog breder dan de kaart.
  De projecteigenaar aanvaardt dat voor nu (30 november 2026), en #1777 herstelt het.
  De pagina Toegankelijkheid noemt het zolang.
- **Later:** sinds 30 november 2026 past de geopende tabel op elke breedte, en is de zin op de pagina Toegankelijkheid weg (#1777); zie _Een geopende tabel past ook in een smalle kaart_ in `designsysteem.md`.

## De dip naar de Eerste divisie valt door de as van de grafiek

- **Datum:** 30 november 2026
- **Besluit:** de grafiek van Seizoen voor seizoen eindigt bij plek 18.
  Het gestippelde stuk voor de Eerste divisie zakt eronder, in de ruimte van de as, en daar staat geen getal (#1771).
- **Waarom:** de grafiek wordt lager, vooral op een telefoon, en de dip laat nog steeds zien dat we zijn gedaald.
- **Alternatieven:** de lijn achter het getal "90/91" door (dan is de dip half verborgen); de band boven de grond houden en samendrukken (minder winst); de band houden zoals hij is.
- **Keuzes bij het bouwen** (30 november 2026):
  - **Hoogte:** de grafiek is 7,5rem hoog, met en zonder seizoen buiten de Eredivisie.
    Tussen twee plekken blijft zo ongeveer even veel ruimte als in de band (0,42 in plaats van 0,41rem).
  - **Diepte:** de dip is zo diep als de plek in de Eerste divisie, en hoogstens drie plekken.
    Bij een lagere plek tekent de grafiek alle seizoenen van de dip naar verhouding, zodat de lijn boven het woord "Seizoen" blijft.
  - **Getallen:** het eerste getal staat bij het eerste seizoen na de dip aan het begin van de lijn, en de andere tellen vanaf daar.
    Dat is nodig als de dip bij een van de eerste vijf seizoenen begint.
    Een dip later in de lijn krijgt nu geen eigen regel: zo'n seizoen is er niet.
  - **Alternatieven bij het bouwen:** de bestaande getallen houden en alleen het eerste verplaatsen (1999/00 raakt dan 1993/94 op een telefoon); een gecentreerd eerste getal (de lijn loopt er dan doorheen); de pagina de getallen laten kiezen met `axis.labels` (dan toont een brede grafiek niet meer getallen dan een smalle).

## Naast de grafiek van de toeschouwers staan hoogstens drie getallen

- **Datum:** 30 november 2026
- **Besluit:** de grafiek van de toeschouwers toont opzij hoogstens drie getallen en houdt zijn hoogte (#1784).
  De stap is het kleinste veelvoud van 5.000 waarmee drie getallen tot het hoogste aantal reiken.
  De schaal eindigt op de eerste stap die het hoogste aantal haalt.
  Een hoogste aantal van 14.000 geeft zo 5.000, 10.000 en 15.000.
  Bij 16.000 zijn het 10.000 en 20.000, en bij meer dan 20.000 tot en met 30.000 zijn het 10.000, 20.000 en 30.000.
  Dit geldt op Cijfers en op de pagina van een club.
- **Waarom:** zes getallen passen niet in een grafiek van 4 rem.
  De precieze aantallen staan in de zinnen en de tabel.
- **Alternatieven:** de grafiek ongeveer twee keer zo hoog maken en alle zes getallen houden; kortere getallen, zoals "30k".
  Tot en met 30.000 altijd 10.000, 20.000 en 30.000: dan komen de staafjes van de seizoenen tot 15.000 toeschouwers niet boven de helft.
  Altijd drie getallen: dan blijft bij een hoogste aantal van 16.000 bijna de helft van de grafiek leeg.
- **Later:** zie _Toeschouwers toont bij alle seizoenen het gemiddelde per seizoen_ (#1820): de grafiek per seizoen op Rondom heeft dezelfde getallen opzij en dezelfde hoogte.

## Een zoeklink onder een kaart heet "Alle … wedstrijden …" en staat onderaan

- **Datum:** 30 november 2026
- **Besluit:** elke link onder een kaart naar de zoekpagina is een `CardLink` aan het eind van de kaart, met het aantal wedstrijden in de naam en een vergrootglas erachter (#1763).
  - Bij één wedstrijd heet hij "De wedstrijd …".
  - Hij staat na de inhoud van de kaart en na de knop "Laad … meer".
  - Dit geldt ook voor de link onder de kaart Op deze dag, die nu "Alle … wedstrijden in <maand>" heet.
  - `CardLink` kiest het vergrootglas zelf voor elk pad op de site dat op `/zoeken` eindigt, dus ook voor "Meer nieuws over …".
- **Waarom:** zo herken je de link op elke kaart, en zie je vooraf dat je bij de zoekresultaten uitkomt.
- **Alternatieven:** "Toon de …" houden; de link direct onder het cijfer laten staan; een vergrootglas ook achter elke gelinkte rij in een tabel.

## Bij alle seizoenen ontbreken de links met een heel groot resultaat

- **Datum:** 30 november 2026
- **Besluit:** bij alle seizoenen zijn er geen links voor thuis, uit en de gewonnen wedstrijden bij Records (#1763).
  Smalle zoekopdrachten, zoals de nul, houden hun link.
- **Waarom:** een lijst met honderden wedstrijden helpt weinig.
- **Alternatieven:** een grens van 100 wedstrijden voor elke link (dan verdwijnt ook de link van De nul gehouden); geen enkele link bij alle seizoenen.

## Een seizoen in de Eerste divisie telt en heet Eerste divisie

- **Datum:** 30 november 2026
- **Besluit:** "Verloop van het seizoen" en "Hoe de wedstrijden verlopen" tellen de competitie van het seizoen en noemen die (#1783).
- **Waarom:** de ene kaart telde de Eerste divisie al onder een verkeerde naam.
  Voor de andere hebben we de gegevens van 1992/93.
  De rest van Cijfers noemt de competitie ook naar de wedstrijden die hij telt.
- **Alternatieven:** beide kaarten in die twee seizoenen weglaten; alleen de naam herstellen en "Hoe de wedstrijden verlopen" bij de Eredivisie houden.
- **Keuzes bij het bouwen:**
  - Een seizoen is er een in de Eerste divisie zodra het een wedstrijd van die competitie heeft.
  - De grafiek telt voor zijn plekken elke competitiewedstrijd, ook een uitgestelde, maar geen afgelaste.
  - "Van dit seizoen kennen we geen doelpunten met een minuut." staat op elk seizoen behalve het lopende.

## De nul gehouden toont bij alle seizoenen twee zinnen

- **Datum:** 30 november 2026
- **Besluit:** bij alle seizoenen staan er het aantal, het aantal keer 0–0 en een link naar de wedstrijden (#1769).
  Een seizoen houdt zijn lijst.
- **Waarom:** 10 van de 293 wedstrijden met een knop voor 5 meer is geen overzicht.
  De zoekpagina doet dat beter.
- **Alternatieven:** de lijst overal weg; een donut met de verdeling (de kaart Uitslagen geteld toont de uitslagen al).
- **Keuzes bij het bouwen:** de twee zinnen vormen samen één alinea.
  De pagina met alle seizoenen leest `?nul=` niet meer.

## Een scheidsrechter telt bij alle seizoenen mee vanaf 5 wedstrijden

- **Datum:** 30 november 2026
- **Besluit:** de top 5 van alle seizoenen kiest uit de scheidsrechters met minstens 5 wedstrijden in de gekozen competitie (#1770).
  Een seizoen toont iedereen.
  - **De regel onder de tabel** noemt dat aantal scheidsrechters.
    Zijn het er 5 of minder, dan zegt hij niet "top 5" maar noemt hij ze allemaal, en bij één staat er "De enige scheidsrechter met minstens 5 wedstrijden."
  - **Niemand:** haalt niemand de 5, dan staat er een zin in plaats van de tabel.
- **Waarom:** na één gewonnen wedstrijd stond iemand bovenaan, en dat zegt niets.
- **Alternatieven:** minstens 3 wedstrijden (dan komt iemand met 3 wedstrijden in de top 5); geen minimum.

## Seizoen voor seizoen zegt wat de cijfers tellen

- **Datum:** 30 november 2026
- **Besluit:** de cijfers volgen de keuze van de competitie, zoals nu (#1802).
  Onder de tabel zegt de kaart welke competities ze tellen en dat de plek die in de competitie is.
  Bij de keuze Competitie staat er niets, want dan tellen beide hetzelfde.
  Kennen we van geen seizoen de plek, dan staat de zin over de plek er niet.
- **Waarom:** 102–57 naast de tweede plek in de Eerste divisie leest als een fout, omdat de eindstand 85–48 zegt.
- **Alternatieven:** de kaart altijd alleen de competitie laten tellen; alleen bij Alles de competitie tellen; niets veranderen.

## Seizoen voor seizoen zegt welke competitiewedstrijden ontbreken

- **Datum:** 30 november 2026
- **Besluit:** telt de stand van een seizoen dat voorbij is meer wedstrijden dan wij met een uitslag hebben, dan zegt de kaart in een zin hoeveel we er niet kennen (#1802).
  De zin staat er bij de keuzes Alles en Competitie, en telt alleen de wedstrijden in de Eredivisie en de Eerste divisie.
- **Waarom:** bij 1991/92 staat de derde plek naast 4 van de 38 wedstrijden, en niets zegt dat de rest ontbreekt.
  De telling uit de stand houdt zichzelf bij.
- **Alternatieven:** een streepje in plaats van onvolledige cijfers; wachten tot de wedstrijden er zijn (#1406).

## De nacompetitie telt bij de Play-offs

- **Datum:** 30 november 2026
- **Besluit:** de keuze Play-offs en het filter Competitie in Zoeken tellen ook de nacompetitie (#1804).
  De voetnoot bij de rij Play-offs luidt "Wedstrijden tegen Nederlandse clubs om een plek in Europa of in de Eredivisie."
  Zinnen die de keuze noemen, houden "de play-offs".
  Het seizoen 1992/93 heeft een kaart "Nacompetitie" met de uitslagen, na de Eerste divisie en de KNVB Beker.
- **Waarom:** het zijn wedstrijden tegen Nederlandse clubs, na de competitie en buiten de stand.
  Een zesde keuze past niet naast de andere op een telefoon.
- **Alternatieven:** alleen bij Alles tellen; bij de competitie tellen.

## Cijfers is zes themapagina's in de balk van Wedstrijden

- **Datum:** 30 november 2026
- **Besluit:** Seizoen, Resultaten, Doelpunten, Rondom, Historie en Beker en Europa zijn elk een pagina onder Wedstrijden, met een link in de balk (#1812).
  Een pagina biedt alleen een keuze als elke kaart haar volgt.
- **Waarom:** één pagina deed alles.
  Ze mengde één seizoen met alle seizoenen, en 7 van haar 18 blokken volgden de keuze van competitie niet of maar half.
- **Alternatieven:** twee pagina's, een seizoen en alle seizoenen; de thema's als pagina's onder Cijfers, wat een derde niveau in het menu geeft; een pagina per cijfer, wat veel dunne pagina's geeft.
- **Keuzes bij het bouwen** (1 december 2026, Resultaten als eerste pagina, #1814):
  - **Eén opbouw:** `ThemePage` in de site zet de kop, de keuzes, de kerngetallen, de kaarten en de bronvermelding neer.
    Elke kolom is een sectie met een naam, en de bronvermelding staat onder beide kolommen.
  - **Kaartvlakken:** de kaart in de brede kolom is wit en de kaarten in de zijkolom zijn zacht.
    Uitslagen geteld is op Resultaten dus wit, en op Cijfers en de pagina van een club blijft ze zoals ze was.
  - **Records:** op Resultaten heet de kaart Uitersten van een seizoen nu Records, met het anker `#records`.
    Wat erin staat, blijft, en op Cijfers blijft ze Uitersten.
  - **De ring naast de tabellen:** zie _`DonutChart.WithTables` zet de ring naast de tabellen waar daar plaats voor is_ in `designsysteem.md`.
  - **Kerngetallen:** onder elk getal staat wat het telt.
    De punten per wedstrijd zijn 3 voor winst en 1 voor gelijk in elke wedstrijd van de keuze, ook in de beker.
  - **Niets te tonen:** zonder gespeelde wedstrijd staat er één zin in plaats van de kerngetallen en de kaarten.
    Het lopende seizoen zegt "Van 2026/27 is nog geen wedstrijd gespeeld.", met een link naar het vorige seizoen en naar alle seizoenen.
    Een seizoen dat voorbij is, zegt "Van 2010/11 hebben we geen uitslagen.", met een link naar alle seizoenen.
  - **De balk:** tot #1817 heeft de balk van Wedstrijden geen link naar Resultaten.
    De link Cijfers houdt het seizoen van de pagina vast.
- **Keuzes bij het bouwen** (1 december 2026, Doelpunten en Rondom, #1815):
  - **Drie kerngetallen:** Doelpunten heeft de doelpunten voor en tegen, onze doelpunten per wedstrijd en hoe vaak we de nul hielden.
    Strafschoppen blijft een kaart en is geen vierde kerngetal.
  - **Kaartvlakken:** op Doelpunten is Doelpunten per kwartier wit, en zijn De nul gehouden en Strafschoppen zacht.
    Op Rondom, met twee even brede kolommen, zijn Toeschouwers en Scheidsrechters wit en is Formaties zacht.
    Op Cijfers blijven de kaarten zoals ze waren.
  - **De ringen naast de tabel:** zie _`DonutChart.WithTables` zet ook twee ringen naast hun tabel_ in `designsysteem.md`.
  - **Een lege kolom:** zonder scheidsrechter en zonder formatie heeft Rondom geen tweede kolom, en blijft haar plaats leeg.
    Een lege sectie met een naam zegt een schermlezer niets.
  - **De balk:** tot #1817 heeft de balk van Wedstrijden geen link naar Doelpunten en Rondom.
- **Keuzes bij het bouwen** (1 december 2026, Seizoen en Historie, #1816):
  - **Kaartvlakken:** op Seizoen zijn de drie kaarten in de brede kolom wit en is Reeksen zacht.
    Op Historie zijn alle drie de kaarten wit.
    Verloop op de ranglijst is daarmee wit; op Wedstrijden was ze zacht.
    Op Cijfers blijven de kaarten zoals ze waren.
  - **Reeksen** heeft op Seizoen de laatste regel "Alle wedstrijden van het seizoen".
  - **Twee tabellen naast elkaar:** zie _`DataTable.More` zet twee tabellen naast elkaar waar daar plaats voor is_ in `designsysteem.md`.
  - **Wij en Zij:** op Seizoen heten de rijen van de tabel Eerste doelpunt "Wij" en "Zij", want de kop van de tabel zegt de rest.
    Voor en Tegen was het alternatief, maar de tabel ernaast gebruikt Voor al voor de stand bij de rust.
    Op Cijfers blijven de rijen "Wij scoren eerst" en "De tegenstander scoort eerst".
  - **Onder de grafiek van Historie** staan wat ze toont, dat de cijfers in De seizoenen staan, de afgetrokken punten en de seizoenen in de Eerste divisie.
    **Onder De seizoenen** staan "Een seizoen linkt naar zijn pagina Seizoen.", wat de cijfers tellen en welke competitiewedstrijden ontbreken.
  - **Seizoen zonder uitslagen:** een seizoen dat voorbij is en geen gespeelde wedstrijd heeft, zegt "Van 2010/11 hebben we geen uitslagen.", zonder link, want Seizoen heeft geen alle seizoenen.
  - **De balk:** tot #1817 heeft de balk van Wedstrijden geen link naar Seizoen en Historie, en de links op Wedstrijden naar Cijfers blijven.
- **Keuzes bij het bouwen** (1 december 2026, Beker en Europa en de balk, #1817):
  - **Kaartvlakken:** Per competitie en Europa per land staan in twee even brede kolommen en zijn wit.
    Op Cijfers waren ze zacht.
  - **Kerngetallen:** de wedstrijden in de beker zijn die in de KNVB Beker, zonder de Johan Cruijff Schaal, zoals de regel KNVB Beker in de kaart.
    Gewonnen telt elke gewonnen wedstrijd met de ronde "Finale"; van oude wedstrijden zonder naam van de ronde weten we dat niet, en het label zegt dat.
    Zonder wedstrijd in de beker of in Europa ontbreken de getallen van dat deel, en "Land onbekend" telt niet als land.
  - **Onze plek in de competitie:** de link onder de stand op Wedstrijden gaat naar de bovenkant van Seizoen, waar onze plek bij de kerngetallen staat.
  - **Een pagina zonder keuze:** de balk van Seizoen en van Beker en Europa leest `?competitie=` niet en geeft niets door.
  - **Wat met Cijfers verdwijnt:** de lange namen van de rijen onder Eerste doelpunt; ze heten overal "Wij" en "Zij".
    Ook de naam Uitersten verdwijnt: de kaart heet Records.
  - **Tekst op 200%:** de pagina Toegankelijkheid noemt in plaats van Cijfers de themapagina's die dan nog zijwaarts schuiven: Rondom, Historie en Beker en Europa.
    Gemeten op 360 pixels breed met letters van 32 pixels, op de kopie van acceptatie van 25 november 2026.
    Het onderdeel `CardGroup` blijft in het designsysteem, ook al gebruikt geen pagina het nu.
- **Keuzes bij het bouwen** (1 december 2026, de regel en de kaarten met een link, #1818):
  - **De regel volgt wat de pagina telt:** heeft het seizoen geen wedstrijd van de gekozen competitie, dan tellen de regel en zijn link alles, zoals de pagina zelf.
  - **Liever geen regel dan een halve:** als de wedstrijden van alle seizoenen niet te lezen zijn, of geen aantal toeschouwers hebben op Rondom, blijft de regel weg.
  - **Kaartvlakken:** de kaarten met een link zijn zacht, zoals de zijkolom waar ze staan.
    Op Historie is "Records" wit, zoals de kolom daar.
  - **Meer van …:** een beschrijvingslijst met de link als term en het feit eronder, met een lijn ertussen.
    De namen van de links zijn de namen in de balk, en ze gaan naar dezelfde pagina als de balk.
    Zonder zege noemt het feit van Resultaten geen grootste zege.
    Onder de lijst staat "Alle wedstrijden van het seizoen", zoals bij Reeksen, omdat de kaarten in de brede kolom alleen de competitie tellen.
  - **Zonder anker:** de kop heeft een `id` om de kaart te noemen, maar geen anker en geen plek in `anchors.ts`.

## De themapagina's heten Seizoen, Resultaten, Doelpunten, Rondom, Historie en Beker en Europa

- **Datum:** 1 december 2026
- **Besluit:** dit zijn de zes namen in de balk van Wedstrijden en boven de pagina's.
- **Waarom:** het zijn korte woorden die zeggen wat er staat, en ze passen in de balk.
- **Alternatieven:** Verloop voor Seizoen, Door de jaren voor Historie, Uitslagen voor Resultaten, Competities voor Beker en Europa.

## Wat een kaart verbergt, blijft op de themapagina's verborgen

- **Datum:** 1 december 2026
- **Besluit:** "Toon meer", "Toon alle", "Laad 5 meer" en de uitklappers blijven op de themapagina's.
  Ze volgen de breedte van de kaart, dus een kaart in een brede kolom toont vanzelf meer.
- **Waarom:** de lijsten blijven lang, telefoons blijven smal en tekst kan groter.
- **Alternatieven:** alles tonen op de ruimere pagina's.

## Het meest op Rondom is de drukste thuiswedstrijd

- **Datum:** 1 december 2026
- **Besluit:** het kerngetal "het meest thuis" op Rondom is de thuiswedstrijd met de meeste toeschouwers, met de tegenstander erbij, ook bij alle seizoenen (#1815).
- **Waarom:** het staat naast het gemiddelde thuis, en bij een seizoen telt de kaart Toeschouwers alleen thuiswedstrijden.
  Zo betekent het getal op elke pagina van Rondom hetzelfde.
  De kaart van alle seizoenen noemt ook nog het meest ooit, uit of thuis.
- **Alternatieven:** bij alle seizoenen het meest ooit, dat ook een uitwedstrijd kan zijn.

## Rondom zegt alleen van een heel seizoen dat het niets heeft

- **Datum:** 1 december 2026
- **Besluit:** Rondom zegt "Van `<seizoen>` hebben we geen toeschouwers, scheidsrechters of formaties.", met een link naar alle seizoenen, als geen competitie van het seizoen gegevens heeft (#1815).
  Gegevens zijn een aantal toeschouwers bij een thuiswedstrijd, een scheidsrechter of een formatie.
  Heeft alleen de gekozen competitie niets, dan zegt de kaart Toeschouwers wat ze mist, zoals op Cijfers.
  Alle seizoenen zonder één aantal toeschouwers en zonder scheidsrechter zeggen "We hebben nog geen toeschouwers of scheidsrechters.".
- **Waarom:** de schakelaar blijft dan de weg naar een competitie die wel gegevens heeft, en de zin klopt voor het seizoen dat hij noemt.
- **Alternatieven:** de zin ook bij een competitie zonder gegevens; dan zegt hij iets over het seizoen dat niet waar is.

## Seizoen heeft geen schakelaar van de competitie

- **Datum:** 1 december 2026
- **Besluit:** Seizoen kiest alleen het seizoen (#1816).
  Verloop van het seizoen, Verloop op de ranglijst en Hoe de wedstrijden verlopen tellen de competitie, Reeksen telt elke wedstrijd, en elke kaart zegt dat.
- **Waarom:** een pagina biedt alleen een keuze als elke kaart haar volgt, en drie van de vier kaarten rusten op de speelrondes van de competitie.
- **Alternatieven:** een schakelaar die alleen Reeksen volgt.

## De kerngetallen van Seizoen komen uit onze rij van de stand

- **Datum:** 1 december 2026
- **Besluit:** onze plek, de wedstrijden, gewonnen–gelijk–verloren en de punten op Seizoen komen uit onze rij van de stand (#1816).
  Heeft de stand geen rij van ons met een gespeelde wedstrijd, dan tellen de laatste drie de uitslagen van de competitie, met 3 punten voor winst, en is er geen plek.
- **Waarom:** van 1991/92 kennen we 4 van de 38 competitiewedstrijden en van 2007/08 geen van de 34, op de kopie van acceptatie van 25 november 2026.
  De stand telt ze allemaal.
  Ze geeft ook de punten zoals ze waren, met 2 voor winst tot 1995 en na aftrek.
- **Nadeel:** de kaarten eronder tellen de uitslagen die we kennen, dus in zo'n seizoen en bij een stand die achterloopt, kan een kaart een ander aantal tonen.
  Verloop van het seizoen telt ook van vóór 1995 3 punten voor winst.
- **Alternatieven:** alles uit de uitslagen tellen (dan staat er bij 1991/92 "4 wedstrijden"); alleen de plek en de punten uit de stand (dan kloppen de vier getallen niet met elkaar).

## De balk van Wedstrijden houdt het seizoen en de keuze vast waar de volgende pagina ze heeft

- **Datum:** 1 december 2026
- **Besluit:** een link in de balk neemt het seizoen en de keuze van competitie mee naar een pagina die ze heeft (#1817).
  Een pagina zonder "Alle seizoenen" krijgt dan het lopende seizoen, en vanaf een pagina van alle seizoenen gaat de link naar alle seizoenen.
- **Waarom:** wie van Doelpunten naar Resultaten gaat, wil hetzelfde seizoen zien, zoals de balk Cijfers en Tegenstanders vasthield.
- **Alternatieven:** elke link naar het lopende seizoen, zonder keuze.

## Op deze dag staat alleen op Zoeken

- **Datum:** 1 december 2026
- **Besluit:** de kaart Op deze dag staat niet op een themapagina (#1817).
  Ze blijft op Zoeken in wedstrijden.
- **Waarom:** de kaart gaat over een dag en volgt geen keuze, en een pagina biedt alleen een keuze als elke kaart haar volgt.
- **Alternatieven:** de kaart op Historie, als enige kaart die de schakelaar niet volgt.

## Beker en Europa toont per seizoen hoe ver we kwamen, en een streepje waar we het niet weten

- **Datum:** 1 december 2026
- **Besluit:** de kaarten De beker per seizoen en Europa per seizoen tonen een rij per seizoen (#1819).
  Waar de ronde geen naam heeft, staat een streepje met een voetnoot.
- **Waarom:** zonder deze kaarten heeft de pagina twee kaarten, en "Wedstrijd 6" zegt een bezoeker niets.
- **Alternatieven:** de oude seizoenen weglaten; het aantal wedstrijden tonen in plaats van de ronde.
- **Keuzes bij het bouwen** (1 december 2026):
  - **Alle seizoenen staan er,** het nieuwste bovenaan, zonder knop "Toon alle" en zonder sorteren.
    De bekerkolom is zo ongeveer even lang als de kolom van Europa, en de volgorde in de tijd is wat de kaart vertelt.
    Een eerste vijf met een knop, zoals bij De seizoenen, was het alternatief.
  - **Tabellen met tekst:** de rondes mogen op een spatie afbreken, en de laatste wedstrijd is een link in een cel.
    Op een smalle kaart staan de laatste wedstrijd en het toernooi achter "Toon meer"; zie _Ook een kolom van een tabel met tekst kan achter "Toon meer"_ in `designsysteem.md`.
  - **Nog bezig:** de beker van het lopende seizoen loopt als de laatste bekerwedstrijd nog gespeeld moet worden, ook na uitstel, of als we haar wonnen en het niet de finale was.
  - **Een ander gat:** weten we om een andere reden niet hoe ver we kwamen, zoals bij een uitslag die ontbreekt, dan staat er een streepje zonder voetnoot.
    Een schermlezer hoort "onbekend".
    De voetnoot zou daar iets zeggen dat niet klopt.
  - **Laatste wedstrijd:** de laatste die gespeeld is, met de strafschoppen erachter, zoals "2–2, 5–4 na strafschoppen".
    Een sterretje aan het eind van een naam uit Wikipedia, zoals "AZ *", valt daar weg: het zou op een voetnoot lijken.
  - **De zin onder de beker** noemt het lopende seizoen niet, want de beker kan nog beginnen.
  - **Een afgelaste wedstrijd** telt in geen van beide kaarten.

## Toeschouwers toont bij alle seizoenen het gemiddelde per seizoen

- **Datum:** 1 december 2026
- **Besluit:** bij alle seizoenen heeft de kaart Toeschouwers een lijngrafiek met het gemiddelde aantal toeschouwers thuis per seizoen (#1820).
  Een seizoen telt mee als we het aantal van minstens 3 van de 4 thuiswedstrijden kennen.
  - De grafiek loopt van het eerste tot het laatste seizoen waarvan we wedstrijden hebben, bij elke keuze van competitie dezelfde.
    Een seizoen zonder thuiswedstrijd in de gekozen competitie is een gat in de lijn, en de zin onder de grafiek noemt het niet.
  - Opzij en in hoogte is ze gelijk aan de grafiek van een seizoen.
    Onder de grafiek staat elk tiende seizoen, en minder als er geen ruimte is.
    Elk vijfde seizoen past op geen enkele breedte met 37 seizoenen.
  - Onder de grafiek zegt een alinea wat ze toont, en welke seizoenen te weinig aantallen hebben: "van 1990/91 tot en met 1992/93 en van 2007/08".
  - De tabel onder "Per seizoen" heeft elk seizoen met een thuiswedstrijd, het nieuwste bovenaan.
    Zonder punt staat er "Te weinig bekend" of "Zonder publiek".
  - Zonder één punt staan er geen grafiek, geen alinea en geen tabel.
- **Waarom:** een staaf per thuiswedstrijd zegt over 37 seizoenen niets, maar een gemiddelde per seizoen laat zien hoe de belangstelling veranderde.
  Met minder bekende wedstrijden zegt het gemiddelde vooral iets over de wedstrijden die toevallig bekend zijn.
- **Alternatieven:** elk seizoen met minstens één bekend aantal; de helft van de thuiswedstrijden als grens.

## Een wedstrijd zonder publiek is bekend en telt niet in het gemiddelde per seizoen

- **Datum:** 1 december 2026
- **Besluit:** voor de grens van 3 van de 4 is een thuiswedstrijd zonder publiek een wedstrijd waarvan we het aantal kennen (#1820).
  In het gemiddelde telt ze niet mee.
  - Onder de grafiek zegt een zin per seizoen hoeveel thuiswedstrijden zonder publiek waren, en dat het gemiddelde alleen de wedstrijden met publiek telt.
    Hij volgt de gegevens en de gekozen competitie: op de kopie van acceptatie zijn dat bij alle competities 17 van de 20 in 2020/21 en 7 van de 20 in 2021/22.
  - De coronamaatregelen noemt hij als reden alleen als elk genoemd seizoen 2020/21 of 2021/22 is.
    Van een andere wedstrijd zonder publiek weten we de reden niet.
- **Waarom:** de kaart van een seizoen, de zin "Gemiddeld … per thuiswedstrijd" en de pagina van een club tellen het zo.
  Op de kopie van acceptatie van 25 november 2026 kennen we van 2020/21 alle 20 thuiswedstrijden: 17 zonder publiek en 3 met, gemiddeld 4.167.
- **Nadeel:** het punt van 2020/21 rust op 3 wedstrijden.
- **Alternatieven:** de lege wedstrijden meetellen in het gemiddelde (2020/21 wordt dan 625, anders dan op de pagina van het seizoen); geen punt voor zo'n seizoen, met een eigen zin.

## Een seizoen met één thuiswedstrijd zonder publiek heet "de enige wedstrijd"

- **Datum:** 1 december 2026
- **Besluit:** heeft een seizoen in de zin over thuiswedstrijden zonder publiek maar één thuiswedstrijd, dan staat er "de enige wedstrijd in 2020/21" (#1842).
  Het woord "wedstrijden" staat bij het eerste genoemde seizoen met meer thuiswedstrijden: "de enige wedstrijd in 2020/21 en 2 van de 3 wedstrijden in 2021/22".
- **Waarom:** "1 van de 1 wedstrijd" leest vreemd.
  Staat de enige wedstrijd vooraan, dan is "wedstrijden" nog niet genoemd.
  Een "2 van de 3" daarna zegt dan niet goed wat het telt.
- **Alternatieven:** "1 van de 1 wedstrijd" houden; "wedstrijden" alleen bij het eerste genoemde seizoen zetten (staat de enige wedstrijd vooraan, dan staat het woord bij geen enkel aantal).

## Een afgelopen seizoen zegt niet "nog"

- **Datum:** 1 december 2026
- **Besluit:** bij een seizoen dat voorbij is zeggen twee kaarten wat er niet is, zonder "nog" (#1821).
  - De nul gehouden, de grote kaart op Doelpunten en de kleine op Spelers: "In 1991/92 hebben we de nul niet gehouden."
  - Toeschouwers op Rondom: "Van 1991/92 hebben we geen toeschouwersaantallen."
    Zonder thuiswedstrijd in de gekozen competitie: "Van 2024/25 hebben we geen thuiswedstrijden."
  - Bij het lopende seizoen blijven de zinnen met "nog".
    Bij alle seizoenen ook, want het lopende telt daar mee.
- **Waarom:** "nog" en "dit seizoen" zeggen dat er iets kan bijkomen, en bij een afgelopen seizoen is dat niet zo.
- **Alternatieven:** één zin zonder "nog" voor elk seizoen (bij het lopende seizoen is "nog" juist).

## Het minimum van Het makkelijkst en Het moeilijkst hangt af van de competitie

- **Datum:** 1 december 2026
- **Besluit:** op beide kaarten telt een club mee vanaf een aantal gespeelde wedstrijden dat bij de keuze van de schakelaar hoort (#1841).
  Alles en de competitie vragen er 5, Beker 3, en Play-offs en Europa 2.
  - **Eén plek:** het aantal per keuze staat in `topPointsMinimum` in `apps/site/src/opponents.ts`.
    De berekening van beide kaarten, de regel onder de tabel en de zin zonder tabel gebruiken het.
- **Waarom:** met 5 telt in Europa geen enkele club mee, en in de play-offs twee van de acht.
  Tegen elk van die acht speelden we minstens twee keer, dus met 2 tellen ze allemaal mee.
- **Alternatieven:** overal 5 (de kaarten blijven bij Europa leeg); overal een lager minimum (in de competitie en bij alle wedstrijden is 5 goed te halen); een aantal per Europees toernooi (de schakelaar kent die keuze niet); 3 bij Play-offs (dan tellen vier clubs mee, en staan op beide kaarten dezelfde vier).

## Thuis en Uit hebben op Het makkelijkst en Het moeilijkst hetzelfde minimum als Alle

- **Datum:** 1 december 2026
- **Besluit:** bij Thuis en Uit geldt het aantal wedstrijden van de competitie, geteld over alleen de thuiswedstrijden of de uitwedstrijden (#1841).
- **Waarom:** één regel per competitie is eenvoudig uit te leggen.
  Een gemiddelde over één wedstrijd zegt weinig.
- **Nadeel:** bij Europa tonen Thuis en Uit elk maar één club, die dan op beide kaarten staat.
- **Alternatieven:** bij Europa 1 voor Thuis en Uit (37 en 36 clubs, maar vooral clubs die we daar één keer troffen); de keuze Thuis en Uit bij Europa weglaten.

## De lijst met tegenstanders krijgt de brede kolom

- **Datum:** 1 december 2026
- **Besluit:** `/tegenstanders` gebruikt de verdeling `side` van het paginaraster in plaats van `equal` (#1840).
  De pagina van een club houdt `equal`.
- **Waarom:** de lijst is de hoofdinhoud en heeft zeven kolommen.
  De kaarten ernaast passen ook in een smallere kolom.
- **Nadeel:** op 832 en 900 pixels breed is de tweede kolom smaller dan 24 rem.
  De schakelaar met vijf keuzes krijgt daar kleinere letters.
- **Alternatieven:**
  - `narrow-side`, met een zijkolom van 16 rem.
    De woorden van de schakelaar breken dan midden in het woord af.
    "RBC Roosendaal" loopt over vier regels, en de tabel "Laatste overwinning" scrolt zijwaarts.
  - `side` ook op de pagina van een club.
    De hoofdkolom is daar een lijst met wedstrijden zonder kolommen, die weinig wint bij meer breedte.
    Op 1280 pixels zou "Onze uitslagen tegen …" van zes naar drie kolommen gaan.
    De zijkolom, al veel langer dan de hoofdkolom, zou nog langer worden.
  - Een nieuwe verdeling in het designsysteem.
    De bestaande `side` is genoeg.
