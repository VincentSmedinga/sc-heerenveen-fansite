# Designsysteem

## Werkruimte met één package

- **Datum:** 20 oktober 2026
- **Besluit:** een pnpm 12-werkruimte op Node 24, met voorlopig één package: `packages/design-system`, met de naam `@fansite/design-system`.
  De naam is voorlopig.
- **Waarom:** het designsysteem kan nu al beginnen, los van de site en de import.
  De andere packages komen erbij als de monorepo verder wordt opgezet.
- **Alternatieven:** meteen de hele monorepo opzetten.
  Dat is meer werk voordat er iets te zien is.
- **Later:** zie _Packages komen met het issue dat ze nodig heeft_.

## TypeScript 6 in plaats van 7

- **Datum:** 20 oktober 2026
- **Besluit:** we gebruiken TypeScript 6.0, niet de nieuwe TypeScript 7.
- **Waarom:** TypeScript 7 is een nieuwe compiler, geschreven in Go, en heeft nog geen JavaScript-API. typescript-eslint (tot en met 6.0) en de documentatie-generator van Storybook hebben die API nodig.
  We stappen over zodra die tools TypeScript 7 ondersteunen.
- **Alternatieven:** TypeScript 7 alleen voor de typecontrole en TypeScript 6 voor de tools.
  Dat zijn twee compilers naast elkaar, voor weinig winst.

## Lettertypes uit de @fontsource-variable-packages

- **Datum:** 20 oktober 2026
- **Besluit:** Truculenta en Atkinson Hyperlegible Next komen uit `@fontsource-variable/truculenta` en `@fontsource-variable/atkinson-hyperlegible-next`.
  De `@font-face`-regels schrijven we zelf, met alleen de subsets latin en latin-ext.
- **Waarom:** de packages hebben alle assen die we nodig hebben (Truculenta: gewicht, breedte en optische grootte; Atkinson: gewicht en cursief), met de OFL-licentie erbij, en ze zijn bij te werken met pnpm.
  Met eigen regels heten de lettertypes gewoon Truculenta en Atkinson Hyperlegible Next, en laten we de Vietnamese subset weg.
  Latin dekt het Nederlands en het Fries; latin-ext (met onder meer Ĳ en ĳ) laadt de browser alleen als een pagina zo'n teken bevat.
  Er gaat geen verzoek naar een ander domein.
- **Alternatieven:** de CSS van fontsource zelf gebruiken (met de Vietnamese subset en namen als 'Truculenta Variable'), of de woff2-bestanden zelf in de repository zetten (bijwerken met de hand).
- **Let op:** de `url()` in `fonts.css` verwijst naar een pad in het package, zoals `@fontsource-variable/truculenta/files/…`.
  Vite lost dat op; bij de Next.js-app moeten we controleren of dat daar ook werkt.
- **Later:** zie _De lettertypes zijn kleiner gemaakt en laden zonder verspringen_ (7 november 2026): Truculenta komt niet meer rechtstreeks uit `@fontsource-variable/truculenta`, maar uit een eigen kleinere versie die uit dat bestand is gemaakt; Atkinson blijft uit zijn package komen.
  Het package van Truculenta blijft een dependency van het designsysteem, want de opdracht hieronder leest er het brondbestand uit.

## Licht en donker met light-dark()

- **Datum:** 20 oktober 2026
- **Besluit:** elk semantisch kleurtoken heeft één regel met beide waarden: `light-dark(licht, donker)`.
  Zonder keuze volgt de site de systeeminstelling.
  `data-theme="light"` of `data-theme="dark"` op het `html`-element kiest een thema, en werkt ook op een los element.
- **Waarom:** geen dubbele lijst van donkere waarden (één keer in een mediaquery en één keer voor `data-theme`).
  De documentatie kan licht en donker naast elkaar tonen.
  `light-dark()` werkt in alle gangbare browsers sinds 2024 (Chrome 123, Firefox 120, Safari 17.5).
- **Oudere browsers:** die krijgen via een `@supports`-blok alleen het lichte thema.
  De lichte waarden staan daardoor twee keer in `colour.css` en moeten gelijk blijven.
  Randen en focusranden nemen alleen hun kleur uit een token, zodat ze ook zonder token zichtbaar blijven, in de tekstkleur.
- **Alternatieven:** een apart blok met donkere waarden, twee keer herhaald.
  Werkt ook in oudere browsers, maar raakt makkelijk uit de pas.

## Voorvoegsel hf-

- **Datum:** 20 oktober 2026
- **Besluit:** klassen en custom properties beginnen met `hf-`, van Heerenveen Fansite: `.hf-heading-3`, `--hf-colour-text-default`.
  Cascade layers heten `hf.tokens`, `hf.base`, `hf.typography` en `hf.components`.
  Klassen die alleen in Storybook bestaan, beginnen met `_hf-docs-`.
  Stylelint controleert dit.
- **Waarom:** kort, herkenbaar als Heerenveen Fansite, en het botst niet met klassen van anderen.
- **Alternatieven:** `fs-` (fansite), dat we eerst voorlopig gebruikten, `shf-` (sc Heerenveen Fansite) en `hv-` (Heerenveen).
- **Later:** er is een vijfde laag, `hf.utilities`; zie _Hulpklassen zitten in de sterkste laag_.

## Lagen in de CSS

- **Datum:** 20 oktober 2026
- **Besluit:** alle CSS van het designsysteem zit in cascade layers, van zwak naar sterk: tokens, base (HTML-elementen), typography (typestijlen), components.
- **Waarom:** de volgorde bepaalt wat wint, niet de specificiteit.
  CSS van de site zelf, buiten een laag, wint altijd van het designsysteem.
- **Alternatieven:** geen lagen, en dan specificiteit en volgorde bewaken.
  Dat wordt lastiger naarmate er meer componenten zijn.
- **Later:** er is een vijfde laag, `hf.utilities`, na `hf.components`; zie _Hulpklassen zitten in de sterkste laag_.
- **Later:** de volgorde van de lagen staat in een eigen bestand; zie _De volgorde van de lagen staat in een eigen bestand_.
- **Later:** er is een zesde laag, `hf.flow`, tussen `hf.components` en `hf.utilities`; zie _De kaart of de cel bepaalt de verticale witruimte tussen wat erin staat_.
- **Later:** er is een zevende laag, `hf.print`, tussen `hf.flow` en `hf.utilities`; zie _De afdrukregels zitten in een eigen laag, bij het component waar ze horen_.

## Typestijl los van het HTML-niveau

- **Datum:** 20 oktober 2026
- **Besluit:** elke typestijl is een klasse (`.hf-heading-3`, `.hf-headline`, `.hf-meta`).
  Zonder klasse krijgen `h1` tot en met `h4` de stijl met hetzelfde nummer.
  `h5` krijgt voorlopig de nieuwskop en `h6` het label.
- **Waarom:** de kopstructuur volgt de inhoud, de stijl volgt het ontwerp.
  Een kaarttitel is een `h2` die eruitziet als kop 3.
- **Alternatieven:** `h5` en `h6` dezelfde stijl als `h4` geven.
  Dan zijn de niveaus niet van elkaar te onderscheiden.

## Mobiele lettergroottes

- **Datum:** 20 oktober 2026
- **Besluit:** kop 1 en kop 2 schalen mee met `clamp()`, van 360 tot 1280 pixels breed.
  Woordmerk, kop 3, kop 4 en nieuwskop springen één keer naar hun mobiele maat, onder 40 em (640 pixels).
  Dat breekpunt is voorlopig.
- **Waarom:** bij de grote koppen is het verschil groot genoeg om geleidelijk te schalen; bij de kleine is het 1 pixel.
- **Alternatieven:** alles met `clamp()`.
- **Later:** zie _Elke tekststijl een stap groter_ en _Kleinere koppen en vaste tekstmaten_.
  De maten zijn een stap groter; de nieuwskop springt op een smal scherm nu naar 19 pixels.
  Voor het woordmerk geldt nu _Het woordmerk is vloeiend en blijft op één regel_ (21 november 2026): het springt niet meer onder 40 em, maar schaalt met `clamp()`.

## Voorlopige kleurtokens

- **Datum:** 20 oktober 2026
- **Besluit:** deze waarden stonden niet in het afgesproken palet.
  Ze zijn voorlopig ingevuld en wachten op een besluit:
  - knoppen in donker: blauw-300 met tekst in blauw-950, net als de links in donker;
  - knop onder de muis: blauw-900 (licht) en blauw-200 (donker);
  - hover en zebrarijen in donker: blauw-950, de pagina, want tussen kaart (blauw-900) en pagina ligt geen stap meer;
  - link onder de muis in donker: blauw-200 (in licht blauw-800, zoals in het canvas);
  - bezochte link: grijs-600 (licht) en grijs-400 (donker), zodat je ziet wat je al hebt gelezen.
    Browsers staan voor bezochte links alleen een andere kleur toe, dus het verschil zit in kleur én helderheid;
  - rand van invoervelden: grijs-500 (licht) en blauw-400 (donker), omdat de gewone randkleuren de vereiste 3:1 voor velden niet halen.
- **Waarom:** de HTML-elementen hebben deze kleuren nodig.
  Alle tekst haalt ermee AA, lopende tekst AAA.
- **Uit het canvas overgenomen:** tekst in de header blauw-50 en het menu blauw-200, tekst op de wedstrijdband blauw-100, en de gemarkeerde rij in blauw-100 met blauw-800 (licht) en blauw-800 met blauw-50 (donker).
- **Later:** zie _Alleen koppen laten zien dat je ze al hebt geopend_ (24 oktober 2026): de kleur voor bezocht staat hier voor elke link; nu geldt hij alleen voor de koppen.
  Zie ook _De acht voorlopige kleuren blijven en heten niet meer voorlopig_ (29 oktober 2026): de waarden zijn vastgelegd en niet meer voorlopig.
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: de bezochte link is in donker nu grijs-300 (was grijs-400); de rest blijft.

## Staal voor markeringen

- **Datum:** 20 oktober 2026
- **Besluit:** wat nummert, scheidt of aanwijst, krijgt staal: een gedempt blauw dat rustiger is dan de tekst.
  Nu zijn dat opsommingstekens en nummers van lijsten, de positie in een stand, de lijn bij een citaat en de stippellijn onder een afkorting; later ook stap- en paginanummers, scheidingstekens, kleine pictogrammen en balkjes in grafiekjes.
  Daarvoor komen er drie kleuren bij het palet: staal 400, 500 en 600 (tint 255°, chroma 0,075), even licht als grijs-400, -500 en -600.
  Nummers en posities (tekst) zijn in licht staal 600 en in donker blauw-200; tekens, lijnen en pictogrammen (grafisch) zijn staal 500 en staal 400.
- **Waarom:** ton-sur-ton bij de rest van de site, rustiger dan de tekst, en niet te verwarren met links (helder blauw) of datums (rood).
  Secundaire tekst, kaartranden en lijnen tussen rijen blijven grijs; staal 400 tot en met 600 is alleen voor markeringen.
  Tekst haalt minstens 4,5:1 en grafische markeringen minstens 3:1 op pagina, kaart en tonaal vlak.
- **Alternatieven:** grijs, helder blauw uit het palet en rood.
  Als naam: lei, duif en mar (Fries voor meer).

## Zand voor de grijzen

- **Datum:** 20 oktober 2026
- **Besluit:** de grijsreeks krijgt tint 85° (zand) in plaats van 255° (blauw), met een chroma van 0,006 tot 0,017.
  De lichtheid per stap blijft gelijk, en daarmee ook het contrast: geen enkel paar verschuift meer dan 0,15.
- **Waarom:** met blauwgetinte grijzen was bijna alles blauw en voelde de site koel.
  Zand geeft een rustige, vriendelijke basis met karakter, en blauw en rood springen er meer uit.
- **Alternatieven:** klei (tint 62°, met meer rood; dat leidde af van de rode datums), kiezel (tint 75°, bijna neutraal, maar nog wat koel) en de blauwgetinte grijzen.
- **Let op:** op goedkope schermen en met een nachtstand kan de pagina iets geler ogen.

## Drie tonale vlakken, elk met een eigen rand

- **Datum:** 20 oktober 2026
- **Besluit:** naast het tonale vlak in blauw-100 zijn er twee: een zacht vlak in blauw-50 en een warm vlak in zand (#F3E8D3, even licht en verzadigd als blauw-100).
  De tokens heten `background-surface-tonal`, `background-surface-soft` en `background-surface-warm`.
- **Rand:** elk tonaal vlak krijgt een rand van 1 pixel, net als een kaart.
  De randkleur komt uit de reeks van het vlak; zie _Kleuren, reeksen en rollen_.
  In licht is dat staal-300 (tonaal vlak), staal-200 (zacht vlak) en zand-300 (warm vlak).
  In donker is het dezelfde stap als van kaart naar rand (blauw-900 naar blauw-700); voor het tonale vlak (blauw-800) is dat blauw-600.
- **Donker:** het zachte vlak is in donker gelijk aan het vlak (blauw-900 met rand blauw-700).
  Het warme vlak is gelijk aan het tonale vlak (blauw-800 met rand blauw-600); zand is er alleen in licht.
- **Code:** codeblokken (`pre`) krijgen de rand van het tonale vlak; code in een zin niet.
- **Waarom:** met meer tonale vlakken kan elke soort inhoud een eigen vlak krijgen, en sturen we de aandacht van de lezer.
  Het maakt de pagina ook levendiger; er was te veel blauw.
  De rand maakt tonale vlakken even duidelijk afgebakend als kaarten.
- **Later:** zie _Een kaart is een eigen component, en de koppen staan op een wit vlak_.
  Het tonale vlak heet nu het sterke vlak, met de tokens `background-surface-strong` en `border-surface-strong`.
- **Later:** de lijnen in een kaart volgen de rand van die kaart en niet meer één kleur: zie _Lijnen in een kaart volgen de kaart via lokale eigenschappen_ (6 november 2026).
  Een vlak heeft nu naast zijn rand twee lijnen, een stap donkerder en een van 3:1 voor assen en pijlen.
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: in donker is het zachte vlak niet meer gelijk aan het vlak en het warme vlak niet meer gelijk aan het tonale vlak; de randen van de andere vlakken blijven, die van het warme vlak is blauw-500.

## Kleuren, reeksen en rollen

- **Datum:** 20 oktober 2026
- **Besluit:** het palet heeft drie lagen.
  Kleuren: blauw (255°), rood (27°) en zand (85°).
  Reeksen: een kleur in één sterkte, met genummerde stappen van licht naar donker: blauw en rood (helder), staal en zand (gedempt), grijs (neutraal zand).
  Rollen: waarvoor een kleur dient, zoals pagina, vlak, rand en tekst.
  Alleen reeksen hebben nummers; rollen hebben een naam.
- **Randen:** de rand van een vlak komt uit de gedempte of neutrale reeks van zijn kleur.
  Lichte vlakken krijgen stap 200 (vlak grijs-200, zacht vlak staal-200), tonale vlakken stap 300 (tonaal vlak staal-300, warm vlak zand-300).
  Zo zijn er geen losse randkleuren.
- **Waarom:** de kleuren moeten makkelijk te begrijpen en uit te leggen zijn.
  Staal en grijs leken aparte kleuren, maar zijn blauw en zand in een andere sterkte.
- **Alternatieven:** losse randkleuren per vlak, op een vaste afstand van het vlak (eerst #b8cce6, #cbd7e7 en #d7c9ac).
- **Later:** zie _Een uitslag toont de uitkomst in kleur, zonder letter_.
  Het palet heeft nu ook groen (150°), een heldere reeks zoals blauw en rood.

## Vier vlakken; een kaart is een vlak met een rand

- **Datum:** 20 oktober 2026
- **Besluit:** in de kleuren zijn kaart en vlak één begrip.
  Er zijn vier vlakken, elk met een achtergrond en een rand: vlak (wit), tonaal vlak, zacht vlak en warm vlak.
  Een kaart is het onderdeel: een vlak met een rand, ronde hoeken en binnenruimte.
  Code, invoervelden en de gemarkeerde rij gebruiken de kleur van een vlak zonder kaart te zijn.
  De tokens heten `background-surface` (met `-tonal`, `-soft` en `-warm`) en `border-surface` (idem).
  `border-default` blijft voor lijnen tussen rijen.
- **Waarom:** sinds tonale vlakken een rand hebben, verschillen kaart en vlak alleen in kleur, en in donker is het zachte vlak al gelijk aan het vlak.
  Eén begrip is makkelijker uit te leggen: een kaart is een vlak met een rand, en er zijn vier vlakken.
- **Alternatieven:** kaart en tonaal vlak als twee aparte rollen, zoals eerst.
- **Later:** zie _Een kaart is een eigen component, en de koppen staan op een wit vlak_.
  Het tonale vlak heet nu het sterke vlak, met de tokens `-strong` in plaats van `-tonal`.
- **Later:** `border-default` is de lijn tussen rijen buiten een kaart.
  In een kaart volgt ze de rand van die kaart (_Lijnen in een kaart volgen de kaart via lokale eigenschappen_, 6 november 2026).
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: in donker is het zachte vlak niet meer gelijk aan het vlak.

## Eigen focusrand op de donkere blauwe vlakken

- **Datum:** 22 oktober 2026
- **Besluit:** de header en de wedstrijdband krijgen een eigen kleur voor de focusrand: `--hf-colour-focus-on-header` en `--hf-colour-focus-on-band`, allebei blauw-300, in licht en donker.
  Dat beantwoordt de open vraag van 20 oktober 2026.
- **Waarom:** in het lichte thema haalde de focusrand (blauw-500) op de wedstrijdband (blauw-800) maar 2,65:1, en nodig is 3:1.
  Blauw-300 haalt 7,90:1 op de header en 6,22:1 op de band in licht, en 6,22:1 en 7,90:1 in donker.
  Het palet verandert niet.
  Elk vlak heeft een eigen token, zoals bij de tekstkleuren, zodat het ene vlak kan veranderen zonder het andere.
- **Hoe:** de `Page.Header` zet de rollen voor tekst, links en focus opnieuw voor alles wat erin staat.
  Een component in de header hoeft daar niets voor te doen.
  Het contrast staat bij Tokens › Kleur in Storybook, en een story van de `Page.Header` laat de focusrand zien.
- **Alternatieven:** een focusrand in twee kleuren (bijvoorbeeld blauw-500 met een witte binnenrand) die op elke achtergrond werkt.
  Dat vraagt meer CSS en geeft een andere rand dan op de rest van de site.
  Of blauw-500 in licht donkerder maken; dat verandert de focusrand op alle lichte vlakken.

## Storybook

- **Datum:** 20 oktober 2026
- **Besluit:** Storybook 10 met React en Vite, met verhalen in CSF Next (`preview.meta()` en `meta.story()`).
  Add-ons: docs, a11y (axe) en Pseudo States, om hover, focus en bezocht te tonen.
  Telemetrie, de versiecontrole, de melding van het nieuwsoverzicht en de Engelse onboarding staan uit.
  De dev-server haalt het nieuwsoverzicht van storybook.js.org nog wel op; dat valt in Storybook 10.6 niet uit te zetten.
  De pagina's zelf praten alleen met de lokale server.
  De a11y-controle staat op `error`, zodat een overtreding een test laat falen zodra de tests in Storybook draaien.
- **Waarom:** CSF Next is de nieuwe manier van schrijven, met betere typen; nu beginnen voorkomt een omzetting later.
  Storybook zelf is Engels, maar alles wat wij schrijven is Nederlands: hoofdstukken, verhalen, documentatie en de themaknop.
- **Alternatieven:** CSF 3, de huidige standaard.

## De namen van de paginacomponenten volgen NL Design System

- **Datum:** 22 oktober 2026
- **Besluit:** de componenten heten `Root` (de `html`), `Body` (de `body`), `Page`, `PageHeader`, `PageBody` en `PageFooter`.
  Dat zijn de namen en de rolverdeling uit de discussies van NL Design System.
  Root is de `html`, Body de `body` en Page Body het deel tussen header en footer.
- **Waarom:** we delen zo de woorden met de ontwerpsystemen van de Nederlandse overheid.
  Een `Body` die de `body` is, botst niet met een `PageBody` die de `main` bevat.
  Het is ook de plek waar de `head` apart blijft: Next.js beheert die, en een eventuele `Head` komt als eigen component naast `Body`.
- **Alternatieven:** eigen namen, zoals `Document`, `Header`, `Body` en `Footer`.
  Dat zijn minder componenten, maar `Document` moet dan zowel `html` als `body` maken, en `Body` zou dan iets anders betekenen dan de `body`.
- **Later:** zie _De onderdelen van een pagina hebben een punt: `Page.Header`, `Page.Body` en `Page.Footer`_.
  De rollen blijven die van NL Design System; alleen de schrijfwijze is veranderd.

## Componenten testen we met Vitest en Testing Library

- **Datum:** 22 oktober 2026
- **Besluit:** de componenten van het designsysteem hebben tests met Vitest en Testing Library, die de rol, de naam en de structuur controleren, zonder browser.
  De tests draaien in jsdom.
- **Waarom:** Vitest gebruiken we al.
  Zulke tests draaien in milliseconden, en ze vangen de fouten die bij een component horen: een ontbrekende naam, een verkeerd niveau, een kapotte structuur.
  De controle met axe in een echte browser komt apart (#79).
- **Alternatieven:** de Vitest-addon van Storybook, die de stories zelf in een echte browser draait.
  Dat is sterker, maar zwaarder, het vraagt een browser in CI en het overlapt met #79.
  Of alleen stories; dat voldoet niet aan de regel dat nieuw gedrag tests heeft.
- **Later:** zie _Axe draait op elke story, in licht en donker_.
  De tests met Vitest en Testing Library blijven; alleen de Vitest-addon van Storybook, het alternatief hierboven, is nu aangenomen voor de controle met axe op de stories.

## Het logo is een schild met echte tekst

- **Datum:** 22 oktober 2026
- **Besluit:** het component `Logo` tekent het schild als SVG in de pagina en zet het woordmerk en "sinds 1997" als tekst ernaast, in de typestijl van het woordmerk.
  De SVG-bestanden in `src/assets` blijven bestaan voor plekken buiten de site, zoals een social-afbeelding.
- **Vaste kleuren:** het schild houdt in elk thema dezelfde kleuren (blauw-500, blauw-700, rood-600 en wit), zoals de SVG-bestanden.
  Dat is de uitzondering op de regel om geen primitieve kleuren in componenten te gebruiken: een beeldmerk verandert niet met het thema.
- **Waarom:** de tekst volgt de kleuren van het thema en van de header, dus één component dekt licht, donker en de header.
  De tekstkleuren van de SVG-bestanden voor licht en donker zijn al die van de rollen voor koppen en secundaire tekst.
  Het is ook veel kleiner: ongeveer 2 kB in plaats van 24 kB, omdat de letters in de bestanden omtrekken zijn.
  En een schermlezer en wie kopieert krijgen echte tekst, zoals het besluit over "sc Heerenveen met kleine letters" al veronderstelt.
  Een SVG-bestand importeren werkt bovendien in Vite en in Next.js niet op dezelfde manier.
- **Nadeel:** het woordmerk hangt af van het lettertype.
  Tot dat geladen is, toont de browser een vervangend lettertype (`font-display: swap`).
- **Alternatieven:** de SVG-bestanden als plaatje gebruiken, met een variant per thema en de andere met CSS verbergen.
  Of de bestanden in de pagina zetten, wat 24 kB per pagina kost.
- **Later:** zie _"Sinds 1997" staat achter het motto in de footer, niet meer in het logo_ (30 november 2026): het component en de SVG-bestanden van de Fansite hebben geen "sinds 1997" meer.
  Het woordmerk blijft echte tekst.

## Geen disclaimer, wel "Voor supporters, door supporters"

- **Datum:** 22 oktober 2026
- **Besluit:** de header en de footer dragen "sinds 1997" en "Voor supporters, door supporters."
  Er komt geen zin in die zegt dat we geen onderdeel van sc Heerenveen zijn.
  Het clubwapen gebruiken we nog steeds niet: ons eigen logo en die zin maken duidelijk van wie de site is.
- **Waarom:** een aparte disclaimer klinkt als een excuus, terwijl "Voor supporters, door supporters" zegt wat we zijn.
  Wie het logo en die zin ziet, begrijpt dat dit een site van supporters is en geen kanaal van de club.
- **Alternatieven:** een uitdrukkelijke zin in de footer houden, zoals "De sc Heerenveen Fansite is geen officieel onderdeel van sc Heerenveen".
  Dat is duidelijk, maar defensief.
- **Later:** zie _De footer zegt wat je op de site vindt_.
  "sinds 1997" staat sindsdien alleen nog in het logo.
  Het motto staat sinds 27 oktober 2026 zonder komma, zoals de site het al had: zie _De footer zegt waar de site over gaat, met het motto eronder_.
  Het motto is sinds 22 november 2026 "Voor fans door fans.": zie _In teksten schrijven we "fan" en "fans", niet "supporter"_ in `redactie.md`.
- **Later:** zie _"Sinds 1997" staat achter het motto in de footer, niet meer in het logo_ (30 november 2026): de footer zegt "Voor fans door fans, sinds 1997." en het logo heeft het jaar niet meer.
  Een disclaimer komt er nog steeds niet.

## Storybook toont de code van het voorbeeld

- **Datum:** 22 oktober 2026
- **Besluit:** onder elk voorbeeld in Storybook toont "Show code" de JSX die het voorbeeld rendert, en niet de aanroep `meta.story({ ... })` eromheen.
  Daarvoor staat `parameters.docs.source` op `dynamic`, zonder de decorators.
  De stories die een hulpcomponent uit `ExamplePage.tsx` renderen, tonen dat bestand zelf, via een hulpbestand dat het met `?raw` inleest.
- **Waarom:** wie een component wil gebruiken, wil zien hoe dat moet, en zo bedient één `render` de lichte en de donkere story.
  Een hulpcomponent zoals `ExampleHeader` zou anders alleen `<ExampleHeader />` laten zien, en de story van `Page` draait in een eigen venster, waar de gegenereerde code niets zegt.
  De themawrapper is een decorator en hoort niet in het voorbeeld.
- **Alternatieven:** per story met de hand `source.code` schrijven; dat is dubbele code die achterloopt op het voorbeeld.
  Of de standaard laten staan, die de aanroep van `meta.story` toont.
- **Later:** zie _Een pagina in Storybook is kort, met het voorbeeld en een story per variant_.
  Een component krijgt geen lichte en donkere story meer; "Show code" toont nog steeds de JSX van het voorbeeld.
- **Later:** zie _Show code en het paneel Code tonen de kortste code die het voorbeeld laat zien_ (8 november 2026): de stories met een hulpcomponent krijgen een korte `source.code` met de hand, en dat hulpbestand vervalt.

## Elk component heeft zijn eigen CSS

- **Datum:** 22 oktober 2026
- **Besluit:** elke map in `src/components` heeft een eigen CSS-bestand met de stijlen van dat component, zoals `navigation/navigation.css`.
  De stijlen van `Heading`, `Text`, `Link`, `List`, `Body` en `Root` zijn daarheen verhuisd, uit `typography/styles.css` en `base/`.
  `base/` houdt de elementen zonder component: de focusrand, tabel, formulier, code, citaat, figuur, scheidingslijn en afbeelding.
  Een CSS-bestand mag regels in meer dan één laag hebben, zoals `heading.css` in `hf.base` en `hf.typography`.
  Elke regel houdt zijn laag, en de volgorde van de imports in `index.css` houdt regels die elkaar kunnen overschrijven in dezelfde volgorde.
  De cascade verandert dus niet.
- **Waarom:** de stijlen van een component staan naast zijn code, stories en tests.
  Een component verplaatsen of weghalen is dan een wijziging in één map.
- **Alternatieven:** de stijlen gegroepeerd houden naar soort: `base`, `typography` en `components`.
  Dat sluit aan op de lagen, maar verspreidt één component over drie bestanden.

## Onderdelen met een punt: `List.Item`

- **Datum:** 22 oktober 2026
- **Besluit:** een onderdeel dat alleen binnen zijn ouder werkt, is een eigenschap van die ouder.
  Je schrijft het met een punt: `List.Item` is het `li` in een `List`.
  Het package geeft het niet als los component.
- **Waarom:** de naam zegt waar het onderdeel hoort, en je importeert alleen de ouder.
  Een `li` buiten een `ul` of `ol` is geen geldige HTML.
- **Let op:** een servercomponent kan geen onderdeel met een punt gebruiken van een component met `'use client'`.
  De componenten van het designsysteem hebben geen `'use client'`, dus bij hen werkt het.
- **Alternatieven:** een los component `ListItem`, zoals de andere componenten.
  Dat is een export meer, en de naam zegt niet dat het alleen in een `List` werkt.
- **Later:** zie _De onderdelen van een pagina hebben een punt: `Page.Header`, `Page.Body` en `Page.Footer`_.
  De regel is sindsdien breder: een onderdeel dat bij één oudercomponent hoort, krijgt een punt, ook als het element buiten die ouder wel geldig is.

## De onderdelen van een pagina hebben een punt: `Page.Header`, `Page.Body` en `Page.Footer`

- **Datum:** 22 oktober 2026
- **Besluit:** de header, de inhoud en de footer van een pagina zijn eigenschappen van `Page`, met een punt in de naam, net als `List.Item`.
  De regel voor een punt wordt breder: een onderdeel dat bij één oudercomponent hoort, krijgt een punt, ook als het element buiten die ouder wel geldig is.
  De rollen blijven die van NL Design System; alleen de schrijfwijze verandert.
  Het package geeft `PageHeader`, `PageBody` en `PageFooter` niet meer als losse componenten.
- **Waarom:** één schrijfwijze voor de onderdelen van een component.
  Je importeert alleen `Page`, en de naam zegt waar het onderdeel hoort.
- **Alternatieven:** de losse namen van NL Design System houden, zoals de beslissing _De namen van de paginacomponenten volgen NL Design System_ koos.
  Die delen de woorden met de ontwerpsystemen van de overheid, en een `header`, `main` of `footer` is ook buiten een pagina geldige HTML.
- **Later:** zie _Page.Body is het raster, met een hoofdkolom en een zijbalk_.
  `Page.Body` is nu altijd een `div` met de onderdelen `Page.Main`, `Page.Sidebar` en `Page.Cell`; de `main` is `Page.Main`.

## Een ruime lijst vraag je aan

- **Datum:** 22 oktober 2026
- **Besluit:** `List` heeft de eigenschap `loose` voor een ruime lijst, zoals Markdown die kent.
  Elk item krijgt dan 1rem ruimte onder zich, en de laatste alinea in een item heeft zelf geen ruimte onder zich.
  Het laatste item heeft geen eigen ruimte, dus onder een ruime lijst staat evenveel ruimte als onder een gewone lijst.
  Een pagina kiest daar zelf voor; een gewone lijst blijft compact.
  `/bronnen` gebruikt het voor de lijst van elke soort.
- **Waarom:** de ruimte hoort bij het item, niet bij de alinea erin, zodat een item zonder alinea dezelfde ruimte krijgt.
  Een eigenschap is voorspelbaar: de pagina krijgt wat ze vraagt, los van wat er in de items staat.
- **Alternatieven:** de ruimte automatisch geven zodra een item in de lijst een alinea bevat, met `:has()`.
  Dan hoeft een pagina niets te kiezen, maar de inhoud van één item verandert dan de hele lijst.
- **Later:** zie _Elementen en tekst zetten geen verticale witruimte naar buiten_ (2 november 2026).
  De ruimte van een ruime lijst is nu de `gap` van de lijst, een raster, en geen marge onder elk item; de uitkomst is dezelfde.

## De header loopt over de hele breedte van het venster

- **Datum:** 22 oktober 2026
- **Besluit:** de achtergrond van de header loopt op elke breedte van rand tot rand.
  Het logo en de navigatie blijven in de kolom van de pagina, in lijn met de inhoud eronder.
  De footer blijft in de kolom.
- **Hoe:** de `Page` is zo breed als het venster.
  De header, de body en de footer zetten zelf de ruimte aan de zijkanten, uit het token `--hf-page-inset`: de helft van wat het venster breder is dan `--hf-page-max-width`, en nooit minder dan de marge.
  De kolom blijft zo 75 rem breed, zoals voorheen.
  De header gebruikt het als `padding-inline`, de body en de footer als `margin-inline`.
  Een percentage verwijst naar de breedte van de ouder, en die telt de scrollbalk niet mee.
  De header heeft de eigen zijruimte van 1,5 rem (op een smal scherm 1 rem) niet meer, zodat het logo op dezelfde plek staat als de inhoud.
- **Waarom:** een band van rand tot rand is duidelijk de bovenkant van de site.
  Op een telefoon stond de blauwe balk met een smalle rand aan beide kanten los.
  Omdat de inhoud in de kolom blijft, staat het logo in lijn met de rest van de pagina.
- **Alternatieven:** alleen op een smal scherm van rand tot rand, onder 40em of onder 75rem; op een breder scherm staat de balk dan nog in de kolom.
  Of de header in de kolom laten, zoals voorheen.
  Of de header `100vw` breed maken, met een negatieve marge: `100vw` telt de scrollbalk mee, dus op Windows scrolt de pagina dan opzij.
  Of een omhulsel in de header voor de kolom; dat is een element meer, en de inhoud van de header zou dan altijd in dat omhulsel moeten.

## De footer zegt wat je op de site vindt

- **Datum:** 22 oktober 2026
- **Besluit:** de footer zegt "Alle koppen en links op één plek. Voor supporters, door supporters."
  "sinds 1997" staat alleen nog in het logo in de header.
  Dit past de beslissing _Geen disclaimer, wel "Voor supporters, door supporters"_ aan, die "sinds 1997" ook in de footer zette.
- **Waarom:** de footer zegt nu wat een bezoeker hier vindt.
  "sinds 1997" staat al in het logo, vlak boven de pagina.
- **Alternatieven:** "sc Heerenveen Fansite, sinds 1997.", zoals eerst.
  Of "Je startpagina voor nieuws over sc Heerenveen."
  Of "Koppen over sc Heerenveen uit de media, met een link naar het hele verhaal."
- **Later:** zie _De footer zegt waar de site over gaat, met het motto eronder_.
  Het motto staat daar zonder komma, zoals de site het al had.
- **Later:** zie _"Sinds 1997" staat achter het motto in de footer, niet meer in het logo_ (30 november 2026): "sinds 1997" staat niet meer in het logo, maar achter het motto in de footer.

## De MCP-server van Storybook draait als add-on in de dev-server

- **Datum:** 22 oktober 2026
- **Besluit:** agents vragen het designsysteem op bij `@storybook/addon-mcp`, in de dev-server van Storybook, op `http://localhost:6006/mcp`.
  De hulpmiddelen voor documentatie en voor ontwikkelen staan aan, die voor tests uit.
  Een `.mcp.json` in de hoofdmap maakt de server bekend bij elke sessie van Claude Code.
  Storybook staat daarmee op 10.6.3, met al zijn packages.
- **Waarom:** de add-on draait in de server die we al hebben, en geeft naast de documentatie ook instructies voor stories.
  De losse `@storybook/mcp` is een bibliotheek: we zouden er een eigen server omheen moeten schrijven en draaien, en hij geeft alleen de documentatie.
  De hulpmiddelen voor tests vragen `@storybook/addon-vitest`, die we niet gebruiken (zie _Componenten testen we met Vitest en Testing Library_).
- **Let op:** de add-on stuurt zelf geen telemetrie, maar roept die van Storybook aan.
  Die staat uit met `core.disableTelemetry`.
  Zet je dat aan, dan gaan er gebeurtenissen van de add-on naar storybook.js.org, met de naam van de client die de server gebruikt.
- **Alternatieven:** de losse server `@storybook/mcp`, die de gegevens uit een gebouwde Storybook leest.
  Of geen MCP-server; dan zoeken agents alles zelf in de code, zoals nu.
- **Later:** de losse server en het publiceren bleven buiten dit besluit.
  Ze staan er nu wel, naast deze lokale server: zie _De MCP-server van het designsysteem staat op ds.heerenveen.org/mcp_.
- **Later:** zie _Axe draait op elke story, in licht en donker_.
  `@storybook/addon-vitest` komt er dan toch, voor de controle met axe op de stories.
- **Later:** sinds Storybook 11 (7 december 2026) kan de add-on geen hulpmiddelen meer uitzetten.
  Het hulpmiddel voor tests, `test-run`, staat aan omdat de Vitest-addon er is.
  Agents gebruiken het niet, zegt `AGENTS.md`: het draait de stories buiten het slot van de zware controles.
- **Later:** zie _Agents lezen het designsysteem met storybook tools, niet met de MCP-server_ in `werkwijze.md` (7 december 2026): agents lezen het designsysteem met `storybook tools`, zonder draaiende Storybook.
  De add-on en `.mcp.json` blijven, voor wie Storybook laat draaien.

## Storybook haalt de props uit react-component-meta

- **Datum:** 22 oktober 2026
- **Besluit:** `features.experimentalReactComponentMeta` staat aan.
  De props die de MCP-server van een component geeft, komen dan van de TypeScript-compiler.
- **Waarom:** de standaard, react-docgen, laat een type als `(typeof headingLevels)[number]` staan.
  Een agent ziet dan niet welke waarden mogen.
  react-docgen-typescript lost dat op, maar laat de props van `List` (`as` en `loose`) en `Link` (`href`) weg.
  react-component-meta geeft alle props, met de waarden van een type als `1 | 2 | 3 | 4`.
- **Let op:** Storybook noemt dit experimenteel.
  De versie staat vast, dus het verandert pas met een update.
  Geeft het daarna slechte props, dan is `typescript.reactDocgen: 'react-docgen-typescript'` de terugval.
- **Alternatieven:** react-docgen, de standaard, of react-docgen-typescript.

## De inhoud staat in een smallere kolom, met plaats voor een zijbalk

- **Datum:** 22 oktober 2026
- **Besluit:** op een breed scherm staat de inhoud van een pagina in een kolom waarin een regel hoogstens 80 tekens telt, in lijn met het logo.
  De rest van de kolom van 75 rem blijft leeg: daar komt later een zijbalk.
  Op een smal scherm gebruikt de inhoud de hele breedte.
  De header en de footer blijven over de hele kolom lopen.
- **Hoe:** het token `--hf-content-max-width` is 36 rem (576 pixels), en `Page.Body` zet het als `max-inline-size` op de `main`.
  Is de `Page.Body` zelf de `main`, dan staat het op de `Page.Body`; is het een `div` voor een pagina met een zijbalk, dan op de `main` erin.
  De zijruimte blijft die van `--hf-page-inset`, dus de kolom begint in lijn met het logo, en de marge aan het einde geeft mee.
  Het geldt voor elke pagina, ook voor `/bronnen`, de pagina voor een onbekend adres en de foutpagina.
  Er is geen breakpoint: onder de 36 rem plus de marges is de kolom zo breed als het scherm.
- **Gemeten:** in Atkinson Hyperlegible Next op 17 pixels (Tekst) telde in 36 rem geen van 28 regels Nederlandse nieuwstekst meer dan 80 tekens, en het gemiddelde was 72.
  In 37 rem ging de eerste regel erover (81).
  Een kop van een bericht (Nieuwskop, 18 pixels, halfvet) heeft in 36 rem gemiddeld 64 tekens en hoogstens 72.
  Een Playwright-test telde de tekens van elke regel op `/`, `/bronnen`, de pagina voor een onbekend adres en de foutpagina; die test is weg (zie _E2e-tests alleen voor wat anders ongemerkt kapotgaat_).
- **Waarom:** in de kolom van 75 rem telt een regel zo'n 130 tekens, en zulke regels lezen moeilijk; WCAG raadt hoogstens 80 tekens aan (1.4.8).
  Houden we de plek voor een zijbalk nu al vrij, dan verschuift de inhoud niet als die komt, bijvoorbeeld met de volgende wedstrijd en de stand (#27).
- **Alternatieven:** een smalle kolom in het midden; dan verandert de opbouw opnieuw als de zijbalk komt.
  Of alleen een maximale breedte voor alinea's; dan blijven koppen en lijsten breed, en moet elk component het zelf regelen.
  Of nu al een zijbalk met inhoud; daar is nog niets voor.
  Of de smalle kolom pas vanaf een breakpoint; dan krijgt een tablet regels van ruim 90 tekens.
- **Later:** zie _Page.Body is het raster, met een hoofdkolom en een zijbalk_.
  De hoofdkolom is nu 48 rem, en de grens van 80 tekens per regel is vervallen.
  Het token `--hf-content-max-width` zet nu de breedte van het eerste spoor in het raster van `Page.Body`, en niet meer een `max-inline-size` op de `main`; de zijbalk is er, 24 rem breed.
- **Later:** zie _Een pagina van 64 rem, met kolommen van 36, 4 en 24 rem_.
  De hoofdkolom is weer 36 rem, en de kolom van de pagina 64 rem.
- **Later:** zie _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ en _De oude opbouw van een pagina is weg_ (#1182): `Page.Sidebar`, het raster met kolommen in `Page.Body` en de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky` bestaan niet meer.
  De kolommen zijn de verdelingen uit `layout.css`, en 52 rem blijft de grens.

## Page.Body is het raster, met een hoofdkolom en een zijbalk

- **Datum:** 22 oktober 2026
- **Besluit:** `Page.Body` is het raster van een pagina, met twee kolommen: `Page.Main`, hoogstens 48 rem, en `Page.Sidebar`, 24 rem.
  Samen met de 3 rem ertussen zijn ze de hele kolom van de pagina van 75 rem, en ze beginnen in lijn met het logo.
  Heeft een pagina geen zijbalk, dan blijft de rest van de kolom leeg.
  `Page.Main` is altijd de `main`, `Page.Sidebar` een `aside`, en `Page.Body` altijd een `div`.
  Elk kind van een kolom is een cel; `Page.Cell` zet meer dingen in één cel.
  Elke kolom stapelt haar eigen cellen, en `Page.Body` regelt alle witruimte.
  Op een smal scherm staan de kolommen onder elkaar, de hoofdkolom eerst.
  De grens van 80 tekens per regel, die _De inhoud staat in een smallere kolom, met plaats voor een zijbalk_ stelde, vervalt.
- **Hoe:** `Page.Body` is een raster met één spoor van 48 rem, dat krimpt als het scherm smaller is.
  Vanaf 77 rem (48 rem, 3 rem ertussen en 24 rem, met een marge van 1 rem aan beide kanten) komt er een tweede spoor van 24 rem bij.
  De breedte staat in de media query zelf, want een custom property kan daar niet in.
  Elke kolom is een gewoon raster van één spoor, met de witruimte tussen de cellen als `gap`, uit een custom property op `Page.Body`.
  Er zijn twee maten witruimte, tot tokens voor ruimte komen (#19): 3 rem tussen de kolommen, naast elkaar en onder elkaar, en onder de kolommen, en 2 rem tussen de cellen en boven de kolommen.
  Een kind van een kolom heeft `margin: 0`, en in een `Page.Cell` hebben het eerste en het laatste kind geen marge naar buiten.
  De zijbalk staat in de bron na de hoofdkolom, en er is geen `order`, dus de leesvolgorde en de tabvolgorde zijn op elke breedte die van de bron.
- **Waarom:** met twee vaste kolommen bestaat het raster alleen direct in `Page.Body`; een los `Grid` zou daar altijd in staan en dezelfde taak hebben.
  Zo is er één plek voor de opbouw van een pagina en de ruimte tussen de blokken, en hoeft een pagina of een kaart dat niet zelf te regelen.
  Elke pagina heeft dezelfde landmarks, en de layout van de site blijft `Page.Body` maken.
  In een gewoon raster delen cellen in dezelfde rij hun hoogte; met een eigen raster per kolom stapelt elke kolom haar eigen cellen, zoals op de artboards.
  Een subgrid helpt hier niet: een kolom beslaat één spoor van `Page.Body`, dus hij erft er niets bruikbaars van, en met subgrid-rijen zouden de cellen van beide kolommen dezelfde rijen delen, wat we niet willen.
  De projecteigenaar koos na de review van de eerste versie voor kolommen van 48 en 24 rem en voor 3 rem tussen de kolommen en onder de inhoud.
  Een regel lopende tekst telt in 48 rem nu zo'n 96 tekens, meer dan de 80 van WCAG 1.4.8 (niveau AAA).
  De projecteigenaar liet de grens vallen.
  Het lettertype wordt binnenkort groter, en dan telt een regel minder tekens.
- **Alternatieven:** een los component `Grid` in `Page.Body`, dat de kolommen en de witruimte regelt, terwijl `Page.Body` alleen het kader is.
  Of een raster van 12 kolommen met `start` en `span`; flexibeler, maar meer API.
  Of rijen over beide kolommen met cellen die even hoog worden; dan stapelen de kolommen niet los.
  Of meer kaarten in één cel, met de ruimte in de kaart.
  Of de kolom in `Page.Body` laten zoals #73 deed, zonder plek voor een zijbalk.
  Of de tekst in de kolom van 48 rem toch beperken tot 36 rem, zodat de grens van 80 tekens blijft; dat is niet gekozen.
- **Later:** de zijbalk staat tussen 40 rem en 77 rem onder de hoofdkolom, met haar cellen in twee gelijke kolommen (#137).
  Onder 40 rem staan de cellen onder elkaar, en vanaf 77 rem staat de zijbalk naast de hoofdkolom.
  Dat is een tweede raster op `Page.Sidebar` in `page.css`; de volgorde in de bron blijft gelijk en er is geen `order`.
  Een cel die de volle breedte neemt, is er nog niet; of dat nodig is, beslissen we na de proef op Onze bronnen.
- **Later:** zie _Een pagina van 64 rem, met kolommen van 36, 4 en 24 rem_.
  De hoofdkolom is nu 36 rem, met 4 rem ertussen, en de kolommen staan naast elkaar vanaf 56 rem; de zijbalk staat tussen 40 rem en 56 rem onder de hoofdkolom.
  De ruimte tussen de kolommen en onder de kolommen is nu 4 rem, ook onder elkaar, en de 3 rem is vervallen.
- **Later:** zie _De zijbalk kan onder een inleiding beginnen, met benoemde gebieden en een subgrid_.
  `Page.Main` heeft nu de eigenschap `intro`, en met een inleiding is `Page.Main` een subgrid in de rijen van `Page.Body`.
  Een kolom zonder inleiding blijft een eigen raster, zoals hierboven staat.
- **Later:** zie _De kaarten van een zijbalk staan standaard onder elkaar, naast elkaar is een optie_.
  De cellen van de zijbalk staan nu standaard onder elkaar; alleen met `split` staan ze, onder de hoofdkolom, in twee gelijke kolommen.
- **Later:** zie _De kaart of de cel bepaalt de verticale witruimte tussen wat erin staat_ (2 november 2026).
  De ruimte in een `Page.Cell` komt nu van de stroom in `utilities/flow.css`, die elk kind ruimte onder zich geeft en het laatste geen; de regel voor het eerste en het laatste kind in `page.css` is weg.
  De ruimte tussen de cellen blijft de `gap` van `Page.Body`.
- **Later:** zie _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ en _De oude opbouw van een pagina is weg_ (#1182): `Page.Sidebar`, het raster met kolommen in `Page.Body` en de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky` bestaan niet meer.
  De kolommen zijn de verdelingen uit `layout.css`, en 52 rem blijft de grens.

## Een regel met padding of een rand zet zelf `box-sizing: border-box`

- **Datum:** 22 oktober 2026
- **Besluit:** elke regel in het designsysteem die padding of een rand zet op een element met een maat, zet daar `box-sizing: border-box` bij.
  Zo tellen padding en rand mee in de breedte en de hoogte, en doet een maat van 24 rem wat ze zegt.
  Er is geen globale regel op `*`.
  Dit staat op de delen van `Page` (`Page.Header`, `Page.Body` en `Page.Footer`), op `blockquote`, `pre`, `hr`, `fieldset`, de knoppen, `textarea` en de voorbeelden in de documentatie met een maat en een rand.
- **Waarom:** padding en rand veranderen de maat dan niet, en een element met een maat houdt die maat als er padding bij komt.
  Een regel zonder padding of rand heeft de instelling niet nodig, dus er staat niets wat niets doet.
- **Let op:** een nieuwe regel met padding of een rand moet de instelling zelf zetten.
  Stylelint controleert dat niet.
- **Alternatieven:** `box-sizing: border-box` op `*`, `*::before` en `*::after`, zoals de meeste resets doen; dat raakt ook elementen van derden en elke regel die er niet om vraagt.
  Of `html { box-sizing: border-box }` met `inherit` op alle elementen; dat is ook een regel op `*`.

## Een kaart is een eigen component, en de koppen staan op een wit vlak

- **Datum:** 22 oktober 2026
- **Besluit:** `Card` maakt een kaart op een van de vier vlakken: `default`, `strong`, `soft` of `warm`.
  Hij heeft een rand van 1 pixel, ronde hoeken van 0,5 rem en binnenruimte, maar geen marge, en is standaard een `section`.
  In een kolom is elke kaart een eigen cel.
  Op de homepage en op Onze bronnen staan de blokken op het witte vlak.
- **Hoe:** `surface` kiest het vlak uit een vaste lijst, en `as` het element: `section`, `div`, `article` of `aside`.
  De achtergrond en de rand komen uit de tokens van het vlak, dus ze volgen het thema.
  Het tonale vlak heet daarbij voortaan het sterke vlak, `strong`; zie hieronder.
  De binnenruimte is 1,5 rem boven en onder en 1,75 rem opzij, zoals op de artboards (24 en 28 pixels), en 1 rem en 1,25 rem op een scherm smaller dan 40 rem.
  Het eerste en het laatste kind in een kaart hebben geen marge naar buiten, zoals in een `Page.Cell`.
  Een `section` krijgt de naam van haar kop met `aria-labelledby`: de pagina geeft de kaart die verwijzing en de kop een `id`.
  Het component doet dat niet zelf, want de kop is een kind dat het component niet kent.
- **De naam `strong`:** de tokens `background-surface-tonal` en `border-surface-tonal` heten nu `background-surface-strong` en `border-surface-strong`.
  `tonal` komt uit Material Design en zegt niets over hoe het vlak eruitziet.
  `strong` hoort bij `soft`: het duidelijke blauw naast het zachte blauw, in licht en in donker.
  In het Nederlands is het het sterke vlak.
  De projecteigenaar koos de naam.
- **Waarom:** op de artboards staat elk blok als kaart op het zandgrijze vlak van de pagina, en dat geeft de pagina rust en richting.
  Het witte vlak laat de koppen het best uitkomen; het sterke vlak houden we voor het officiële clubnieuws (#16).
  Omdat `Page.Body` de ruimte tussen de cellen regelt, heeft een kaart geen marge, en past ze overal.
  In de hoofdkolom van 48 rem maakt de binnenruimte de regels in een kaart wat korter.
- **Alternatieven:** een cel met een uiterlijk als kaart; dan is elke kaart een cel, en kan een kaart nergens anders staan.
  Of meer kaarten in één cel, met de ruimte in de kaart.
  Of het sterke vlak voor het blok op de homepage.
  Of nu al tokens voor ruimte (#19).
  Of een andere naam dan `strong` voor het tonale vlak: `blue` lijkt te veel op `soft`, `tinted` is ook waar voor `soft` en `warm`, `accent` is al de rode tekstkleur en `highlight` is al een achtergrond met dezelfde waarden.
- **Later:** zie _Ruimte komt uit vijf stappen, met gemiddeld als vaste keuze_ (31 oktober 2026): de binnenruimte van een kaart is 1 rem rondom op een smal scherm en 1,5 rem rondom op een breed scherm, en de ruimte voor het pijltje van een kop volgt de binnenruimte.
  Het was 1 en 1,25 rem, en 1,5 en 1,75 rem.
- **Later:** sinds 25 november 2026 is de pagina in licht niet meer zandgrijs maar grijs-50; zie _De lichte pagina krijgt grijs-50 als achtergrond_.

## Hulpklassen zitten in de sterkste laag

- **Datum:** 23 oktober 2026
- **Besluit:** het designsysteem heeft hulpklassen: een klasse die één ding doet, op elk element.
  De eerste is `hf-visually-hidden`: wat die klasse heeft, zie je niet, maar een schermlezer leest het wel voor.
  Hulpklassen staan in `src/utilities`, met een story en een test, en zitten in een vijfde laag, `hf.utilities`, na `hf.components`.
- **Hoe:** `hf-visually-hidden` haalt het element uit de stroom, maakt het één pixel groot en knipt het weg met `clip-path: inset(50%)`.
  Zonder marge, padding en rand neemt het geen ruimte in en maakt het de pagina niet breder.
  De tekst blijft op één regel, want sommige schermlezers lezen afgebroken tekst in zo'n smal vak als één lang woord.
  Het element blijft in de toegankelijkheidsboom, anders dan met `display: none` of het attribuut `hidden`.
- **Waarom:** een hulpklasse moet winnen van het component of de typestijl op hetzelfde element.
  Een `Card` zet bijvoorbeeld padding en een rand; die mogen een kaart met `hf-visually-hidden` niet groter maken dan één pixel.
  In de sterkste laag wint de hulpklasse altijd, hoe specifiek de regel van het component ook is.
  CSS van de site zelf, buiten een laag, wint nog steeds.
- **Alternatieven:** de klasse in `hf.components`, als laatste import; dan wint een specifiekere regel van een component, en moeten we specificiteit en volgorde weer bewaken.
  Of `!important` op elke eigenschap, zoals veel CSS-bibliotheken doen; dan wint de klasse ook van de CSS van de site, en die moet altijd kunnen winnen.

## Kleinere koppen en vaste tekstmaten

- **Datum:** 23 oktober 2026
- **Besluit:** alle koppen, `h1` tot en met `h6`, staan in het lettertype van de koppen.
  Kop 1 is 24 tot 28 pixels, Kop 2 21 tot 23,25 en Kop 3 18,25 tot 19,25, allemaal met `clamp()` tussen 360 en 1280 pixels breed.
  Kop 4 is 16 pixels en schaalt niet mee.
  Kop 5 en Kop 6 zijn dezelfde 16 pixels, als reserve, en verschillen van Kop 4 in gewicht en kleur.
  Kop 1 en Kop 2 krijgen gewicht 800 in plaats van 900.
  Tekst is 16 pixels, Nieuwskop 18, Meta 14 en Label 14, op elke breedte.
  Het woordmerk blijft gelijk.
- **Waarom:** koppen in kapitalen op breedte 125 en gewicht 900 vallen op, ook als ze kleiner zijn; op 52 pixels schreeuwen ze en nemen ze de aandacht van het woordmerk en het nieuws.
  Het woordmerk is de grootste letter van de site; de koppen komen daaronder.
  Een kleine kop in kapitalen en een zwaarder gewicht oogt groter dan tekst van dezelfde maat, dus Kop 4 mag even groot zijn als de tekst.
  Eén schaal tussen Kop 4 en Kop 1 geeft vaste verhoudingen tussen de koppen.
  Tekst van 18 pixels was in de middelste breedte te groot, en met één vaste maat per stijl is er geen schaling meer om te controleren.
- **Alternatieven:** Kop 1 op de maat van het woordmerk (36 pixels), of de maten laten staan en alleen het gewicht verlagen; beide blijven te zwaar.
  Kop 4 in Atkinson laten; dan staat één kop in een ander lettertype dan de rest.
  Tekst laten meeschalen van 16 naar 18 pixels; dat maakt de tekst op een brede pagina te groot.
  Tekst op 17 of 18 pixels laten staan; de projecteigenaar vond 18 pixels te groot voor een gewone alinea.
- **Later:** op 9 november 2026 zijn de koppen lichter en de schaal steiler: gewicht 700 in plaats van 800, Kop 2 20,5 tot 22,75 pixels, Kop 3 17,5 tot 18,5 en Kop 4 15 pixels, ook voor Kop 5 en Kop 6 (zie _Koppen op gewicht 700, een steilere schaal en een lichter menu_).

## Een inleidende alinea heeft een eigen typestijl, met een `b` erin

- **Datum:** 24 oktober 2026
- **Besluit:** het designsysteem heeft een typestijl Inleiding voor de eerste alinea onder de `h1` van een pagina: 20 pixels, op elke breedte, met regelhoogte 1,4 en het gewicht van Tekst.
  `Text` krijgt daarvoor `appearance="intro"`, alleen voor een `p`, en zet de inhoud in één `b`: `<p class="hf-intro"><b>…</b></p>`.
  Met CSS heeft de `b` het gewicht van gewone tekst; een `b` of `strong` elders blijft vet.
  De eerste alinea na de `h1` gebruikt de stijl op Onze bronnen, Over ons, Privacy, Wat is er nieuw, de foutpagina en Pagina niet gevonden.
  Op Over ons staat de `h2` "Wie we zijn" tussen de `h1` en die alinea.
  De homepage heeft onder zijn verborgen `h1` geen alinea en verandert niet.
- **Waarom:** een inleiding vertelt in een paar zinnen waar de pagina over gaat, en mag opvallen.
  Met CSS valt hij op door de grootte, want vet op grote lopende tekst leest zwaarder.
  Zonder CSS toont de browser de `b` vet, dus de inleiding valt ook dan op, zonder dat we iets hoeven te doen.
  Een `b` zegt niets over betekenis, anders dan `strong`, dus een schermlezer leest hem niet met nadruk.
  20 pixels is groter dan Tekst (16) en Nieuwskop (18), en kleiner dan de kleinste Kop 2 (21); de regelhoogte van 1,4 ligt tussen die van de Nieuwskop (1,35) en die van Tekst (1,5), omdat grotere letters minder ruimte tussen de regels nodig hebben.
- **Alternatieven:** alleen een klasse op de `p`; dan is de inleiding zonder CSS niet te onderscheiden.
  Of een `strong`; dat zegt dat de tekst belangrijk is, en een schermlezer kan er nadruk aan geven.
  Of een eigen component naast `Text`; dat is meer, voor een stijl van lopende tekst.
  Of een maat die met de breedte meeschaalt, zoals de koppen; één maat past bij de andere stijlen van lopende tekst.
- **Later:** de pagina heet nu Updates en staat op `/updates`; zie _De pagina Wat is er nieuw heet Updates, op `/updates`_.
- **Later:** zie _Een inleiding of toelichting bestaat alleen als ze iets toevoegt, en ze staat op een vaste plek_.
  Een inleiding is één zin van hooguit ongeveer twintig woorden en bestaat alleen als ze iets zegt wat de kop en de inhoud niet zeggen.
  Onze bronnen heeft er alleen nog een voor de lege plek.

## Een pagina van 64 rem, met kolommen van 36, 4 en 24 rem

- **Datum:** 23 oktober 2026
- **Besluit:** de kolom van de pagina is 64 rem: de hoofdkolom 36 rem, 4 rem ertussen en de zijbalk 24 rem.
  De kolommen staan naast elkaar vanaf 56 rem.
  Op een breed scherm (vanaf zo'n 74 rem) hangt het schild van het logo in de marge, zodat de tekst in lijn staat met het woordmerk.
  Op een smaller scherm staat alles in lijn met het schild, zoals voorheen.
- **Waarom:** de maten komen uit de leeslengte van een regel: in 36 rem telt een regel Tekst van 16 pixels zo'n 70 tot 80 tekens, de maat die we al eerder kozen, toen met 17 pixels.
  Een zijbalk van 24 rem is 37,5% van de pagina, dus breed genoeg om iets in te zetten.
  64 is een macht van 2, zoals de maten van het logo (192 is 128 + 64), en 36, 4 en 24 zijn sommen van twee machten (32 + 4, en 16 + 8).
  In lijn met het woordmerk heeft de tekst één linkerkant, en het schild is een versiering in de marge.
- **Hoe:** `--hf-page-max-width` is 64 rem en `--hf-content-max-width` 36 rem.
  Vanaf 56 rem heeft `Page.Body` twee sporen, `minmax(24rem, 36rem)` en `minmax(16rem, 24rem)`.
  Tot 66 rem (64 rem plus een marge van 1 rem aan beide kanten) krimpen ze mee met het venster.
  De ruimte tussen de kolommen is 4 rem, naast elkaar en onder elkaar, en ook onder de kolommen; tussen de cellen en boven de kolommen is het 2 rem.
  Dat zijn twee maten, in de custom properties `--hf-page-body-column-gap` en `--hf-page-body-cell-gap` op `Page.Body`: 3 rem is vervallen.
  2 en 4 zijn machten van 2, en een eerste aanzet voor de tokens voor ruimte (#19).
  Onder 56 rem staat de zijbalk onder de hoofdkolom, met de cellen in twee kolommen vanaf 40 rem.
  De zijbalk staat nog steeds na de hoofdkolom in de bron, zonder `order`.
  De hang van het schild is `--hf-logo-hang` in `layout.css`: de maat van het schild (`--hf-logo-mark-size`, 1,55 keer de lettergrootte van het woordmerk) plus de ruimte ernaast (`--hf-logo-gap`, 0,75 rem).
  Die twee komen nu uit de tokens van het logo, in plaats van uit `logo.css`.
  Vanaf 74,5 rem breed krijgt het logo in `Page.Header` een negatieve marge van die maat: 64 rem voor de kolom, twee keer 4,2375 rem voor de hang en twee keer 1 rem tot de rand van het venster is 74,475 rem, naar boven afgerond.
  De navigatie blijft in lijn met de rechterkant van de kolom en de footer met de linkerkant, want de header en de footer houden hun `padding-inline` uit `--hf-page-inset`.
  Een media query kan geen custom property gebruiken, dus de maten staan erin zelf.
- **Gemeten:** in Atkinson Hyperlegible Next op 16 pixels telt een regel Tekst op Over ons, in de hoofdkolom op een scherm van 1440 pixels, hoogstens 81 tekens en gemiddeld 76,4 (alleen de volle regels, zonder de laatste regel van een alinea) of 65,0 (alle regels).
  In de kolom van 48 rem was dat hoogstens 109 en gemiddeld 102,8 of 79,6.
  De homepage heeft één regel Tekst, "Welke media we volgen, lees je bij Onze bronnen.", van 48 tekens; de koppen van de berichten zijn Nieuwskop en tellen niet mee.
- **Alternatieven:** 40 + 4 + 20 rem; de zijbalk is dan een derde van de twee kolommen, maar een regel telt tot 85 tekens.
  Een pagina van 56 rem met 32 + 4 + 20; regels van hoogstens 68 tekens, maar een smalle pagina met veel lege ruimte op een groot scherm.
  De pagina van 75 rem laten, met 48 + 3 + 24; regels van zo'n 108 tekens.
  Het schild altijd laten hangen of de tekst altijd inspringen; op een telefoon kost dat zo'n 4 rem breedte.
- **Later:** de projecteigenaar beslist na de screenshots in de pull request of de hang blijft; zo niet, dan haalt de review die eruit.
- **Daarna:** onder 56 rem, waar de zijbalk onder de hoofdkolom staat, staan beide gecentreerd, hoogstens 36 rem breed.
  De ruimte tussen de hoofdkolom en de zijbalk is dan 2 rem, net als tussen de cellen; de 4 rem blijft tussen de kolommen naast elkaar en onder de kolommen.
  De cellen van de zijbalk staan naast elkaar zodra er twee van 16 rem met 2 rem ertussen passen (`repeat(auto-fit, minmax(min(16rem, 100%), 1fr))`), en anders onder elkaar.
  Daarmee vervalt de grens van 40 rem voor de zijbalk; alleen de grens van 56 rem blijft.
- **Later:** zie _De hoofdkolom is 38 rem, met 2 rem ruimte naast de zijbalk_.
  De hoofdkolom is nu 38 rem, met 2 rem ertussen; de zijbalk en de kolom van de pagina blijven 24 en 64 rem.
  Ook onder 56 rem is de hoofdkolom 38 rem breed.
- **Later:** zie _De kaarten van een zijbalk staan standaard onder elkaar, naast elkaar is een optie_.
  Het `repeat(auto-fit, …)` hierboven geldt nu alleen voor een zijbalk met `split`; zonder staan de cellen onder elkaar.
- **Later:** zie _De tweede kolom begint bij 52 rem, voor alle pagina's met een zijbalk_.
  De kolommen staan naast elkaar vanaf 52 rem en niet meer vanaf 56 rem.
- **Later:** zie _Ruimte komt uit vijf stappen, met gemiddeld als vaste keuze_ (31 oktober 2026): de ruimte naast het woordmerk is 0,5 rem, dus de hang van het schild is 3,9875 rem en het logo hangt vanaf 74 rem buiten de kolom (was 4,2375 rem en 74,5 rem).
  De ruimten van 2 rem en 4 rem zijn nu `--hf-space-xl` en tweemaal die stap: de "eerste aanzet voor de tokens voor ruimte" is de reeks geworden.
- **Later:** zie _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ en _De oude opbouw van een pagina is weg_ (#1182): `Page.Sidebar`, het raster met kolommen in `Page.Body` en de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky` bestaan niet meer.
  De kolommen zijn de verdelingen uit `layout.css`, en 52 rem blijft de grens.
- **Later:** op papier hangt het schild niet in de marge (14 december 2026, #2127).
  Safari kiest daar de regels voor een breedte naar het venster, en dan viel het schild van het vel.

## De hoofdkolom is 38 rem, met 2 rem ruimte naast de zijbalk

- **Datum:** 26 oktober 2026
- **Besluit:** de hoofdkolom is 2 rem breder en de ruimte tussen de hoofdkolom en de zijbalk 2 rem smaller: 38, 2 en 24 rem, samen 64 rem.
  Een pagina zonder zijbalk heeft dezelfde hoofdkolom van 38 rem.
- **Waarom:** de ruimte naast elkaar was twee keer zo groot als de ruimte onder elkaar, en dat voelde scheef.
  De ruimte gaat naar de inhoud.
- **Hoe:** `--hf-content-max-width` is 38 rem, en de ruimte tussen de kolommen naast elkaar is de ruimte tussen de cellen (`--hf-page-body-cell-gap`, 2 rem).
  De eigen maat voor de ruimte tussen de kolommen (`--hf-page-body-column-gap`) is vervallen.
  De 4 rem onder de kolommen blijft, nu onder de naam `--hf-page-body-end-space`.
  De sporen zijn `minmax(24rem, 38rem)` en `minmax(16rem, 24rem)`, vanaf 56 rem en tot 66 rem breed (64 rem plus 1 rem marge aan beide kanten) krimpen ze mee.
  Bij 56 rem hebben ze 52 rem samen, na de ruimte ertussen, dus ze krimpen niet tot hun minimum en niets scrolt opzij.
  Onder 56 rem staan de hoofdkolom en de zijbalk gecentreerd onder elkaar, hoogstens 38 rem breed.
  De grens van 56 rem, de hang van het schild vanaf 74,5 rem en de strepen over de volle breedte veranderen niet, want de kolom van de pagina blijft 64 rem.
- **Gemeten:** in Atkinson Hyperlegible Next op 16 pixels telt een regel Tekst in de hoofdkolom op een scherm van 1440 pixels, met de vier alinea's van Over ons, hoogstens 87 tekens en gemiddeld 82,4 (alleen de volle regels).
  In 36 rem was dat met dezelfde tekst hoogstens 84 en gemiddeld 79,3.
  De regels zijn dus 3 tekens langer geworden, en de gemiddelde volle regel zit net boven de 80.
  De grens van 70 tot 80 tekens uit _Een pagina van 64 rem, met kolommen van 36, 4 en 24 rem_ rekt daarmee een paar tekens op; verder niet.
  Geen scrollen opzij van 280 tot 1200 pixels breed, dus ook niet op 320 pixels (400% zoom op 1280 pixels).
- **Alternatieven:** de zijbalk 2 rem breder maken; de hoofdkolom blijft dan op de leeslengte van 36 rem, maar de zijbalk heeft zelden zoveel nodig.
  De pagina breder maken; dat raakt de header, de footer en het logo.
- **Later:** zie _/wedstrijden heeft een zijbalk van 32 rem met de stand en de uitslagen_.
  Een pagina kan met `wide` op de `Page.Sidebar` een hoofdkolom van 30 rem en een zijbalk van 32 rem kiezen; elke andere pagina houdt 38, 2 en 24 rem.
- **Later:** zie _Een pagina kan breed zijn, met een hoofdkolom van 58 rem en de zijbalk van 24 rem_.
  Een pagina kan met `wide` op de `Page.Main` een pagina van 84 rem kiezen; elke andere pagina houdt 64 rem.
- **Later:** zie _De kolommen van `/wedstrijden` zijn even breed_.
  De hoofdkolom en de zijbalk met `wide` zijn allebei 31 rem breed, met 2 rem ertussen.
- **Later:** zie _/nieuws heeft een hoofdkolom van 46 rem en een zijbalk van 16 rem_.
  Een pagina kan met `narrow` op de `Page.Sidebar` een hoofdkolom van 46 rem en een zijbalk van 16 rem kiezen.
- **Later:** zie _De tweede kolom begint bij 52 rem, voor alle pagina's met een zijbalk_.
  De kolommen staan naast elkaar vanaf 52 rem en niet meer vanaf 56 rem; bij 52 rem is er dus 48 rem voor de sporen, en niet meer 52 rem.
- **Later:** zie _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ en _De oude opbouw van een pagina is weg_ (#1182): `Page.Sidebar`, het raster met kolommen in `Page.Body` en de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky` bestaan niet meer.
  De kolommen zijn de verdelingen uit `layout.css`, en 52 rem blijft de grens.

## Een smalle nieuwsregel zet de dag en de tijd boven de kop, met een container query

- **Datum:** 23 oktober 2026
- **Besluit:** is de nieuwsregel smaller dan 24 rem, dan staan de dag en de tijd boven de kop.
  Het component bepaalt dat met een container query op zijn eigen breedte.
- **Waarom:** bij 24 rem heeft de kop naast de kolom van 5,75 rem nog zo'n 18 rem, ongeveer dertig tekens van de Nieuwskop per regel; smaller wordt de kop een toren van korte regels.
  Op een telefoon is de regel smaller dan 24 rem, op een tablet en groter breder.
  Een container query kijkt naar de ruimte die de regel echt heeft, ook in een kaart met binnenruimte of in de zijbalk; een media query kent alleen het venster.
  Container queries zijn Baseline 'widely available'.
- **Hoe:** een element kan niet naar zijn eigen breedte vragen, dus de `NewsItem` heeft twee elementen.
  Het buitenste, `hf-news-item`, is de container (`container-name: hf-news-item`, `container-type: inline-size`) en houdt de binnenruimte boven en onder en de lijn ervoor.
  Het heeft geen binnenruimte of rand links en rechts, dus zijn breedte is de breedte van de regel.
  Daarbinnen staat `hf-news-item-layout`, het raster.
  Zo werkt het ook voor een `NewsItem` buiten een `List`.
  Onder de 24 rem krijgt het raster één kolom, met 0,125 rem tussen de dag en de tijd en de kop: dezelfde ruimte als tussen de kop en de bron, en veel minder dan de 1,5 rem tussen twee regels.
  Er is geen `order`, dus de volgorde in de HTML en voor een schermlezer is dezelfde.
- **Alternatieven:** een media query, bijvoorbeeld op 40 rem zoals de binnenruimte van de kaart; dan klopt het niet in de zijbalk.
  Of de dag en de tijd altijd boven de kop; dan lijnen de koppen op een breed scherm niet meer uit en wordt de lijst langer.
  Of de kolom smaller maken; "wo 14:05" past niet in minder ruimte.
  Of het `li` als container nemen, zonder extra element; dan klopt het niet voor een `NewsItem` buiten een `List`.
- **Later:** zie _Een regel over de ruimte van het component is een container query, een regel over het scherm een media query_ (19 november 2026): dit besluit is er een voorbeeld van.

## Koppen in een nieuwsregel zijn pas onderstreept bij hover en focus

- **Datum:** 23 oktober 2026
- **Besluit:** de kop van een nieuwsregel is niet onderstreept.
  Onder de muis en met de focus van het toetsenbord krijgt hij de onderstreping.
  Andere links blijven altijd onderstreept.
- **Waarom:** een lijst met veel onderstreepte koppen is druk, en een kop staat op een eigen regel, zwaarder dan gewone tekst en in de kleur voor links, dus je herkent hem ook zonder streep.
  WCAG vraagt een onderstreping vooral voor een link in een zin (1.4.1).
  Met de onderstreping bij de focus krijgt wie het toetsenbord gebruikt hetzelfde teken als wie de muis gebruikt.
- **Hoe:** alleen de CSS van de nieuwsregel verandert (`news-item.css`), niet de basisstijl van links.
  De kop krijgt `text-decoration-line: none`, en bij `:hover` en `:focus-visible` weer `underline`, zoals het hoofdmenu in de header dat al doet.
  De lijn is 1,5 pixel dik (`1.5px`), onder de muis en bij de focus: dikker dan de lijn van een link die niet onder de muis staat (`0.0625em`, 1 pixel) en dunner dan die van `link.css` bij hover (`0.125em`, 2 pixels).
  Bij de focus staan de dikte en de afstand er ook, zodat die dezelfde lijn krijgt als hover.
  Een dikkere lijn dan de gewone past bij het gewicht van de kop.
  De lijn staat `0.1em` onder de tekst, dichter erbij dan bij andere links (`0.15em`).
  De lijn slaat de staarten van letters over, zoals de g en de p (`text-decoration-skip-ink: auto`).
  Safari doet dat alleen als in `fonts.css` de subset latin-ext vóór latin staat.
  Met eerst latin en dan latin-ext tekende Safari de lijn door de g en de p, ook met `text-decoration-skip-ink: auto`; Chrome en Firefox deden het wel goed.
  Daarom staat latin-ext nu voor latin, bij alle drie de paren (Truculenta, Atkinson en Atkinson cursief), zoals Fontsource ze ook ordent.
  Van twee lettertypebestanden die hetzelfde teken hebben, wint het laatste, en dat hoort latin te zijn.
  De kleuren veranderen niet: een bezochte kop houdt de kleur voor bezocht, en onder de muis krijgt hij de kleur voor hover.
  Bij de focus blijft de kleur zoals hij is.
  De focusrand blijft zichtbaar (2.4.7).
  Storybook toont hover, focus en bezocht met de add-on Pseudo States, in licht en donker.
- **Alternatieven:** alle koppen onderstreept laten, zoals nu.
  Of alleen bij hover, zonder de focus.
  Of alle links pas bij hover onderstrepen; dan is een link in een zin alleen aan de kleur te herkennen.
  Of een dunne lijn, zoals bij een link die niet onder de muis staat (`0.0625em`); dat was een tijd de opzet, maar het paste niet bij het gewicht van de kop.
  Of de lijn net zo dik als bij hover (`0.125em`, 2 pixels) en op de gewone afstand; dat was de opzet daarna, tot de proef met 1,5 pixel.
  Voor Safari: latin-ext weglaten; dan vallen de ligaturen Ĳ en ĳ en andere tekens terug op een ander lettertype.
  Of de lijn zo ver van de tekst zetten dat hij onder de staarten blijft; dan staat hij ver van de kop.
- **Later:** vervangt dat de kop van een nieuwsregel en de titel van een discussie in rust niet onderstreept zijn, en de lijn van 1,5 pixel die alleen zij hadden: zie _Links in de inhoud zijn onderstreept in rust en worden onder de muis altijd dikker_ (17 november 2026).
  Beide zijn nu onderstreept in rust, en onder de muis geldt voor elke link 1,5 pixel.

## Voorlopig heeft de kop van een nieuwsregel de maat van gewone tekst en gewicht 500

- **Datum:** 23 oktober 2026
- **Besluit:** voorlopig heeft de kop van een nieuwsregel de maat van Tekst, 16 pixels, in plaats van die van de Nieuwskop, 18 pixels.
  Het gewicht is 500 (Medium) in plaats van 600 (Halfvet).
  De kop blijft in de kleur voor links, met de regelafstand van de Nieuwskop.
- **Waarom:** de projecteigenaar wil zien hoe de lijst leest met koppen in de gewone maat en een lichter gewicht.
  Zonder onderstreping is een kop als link nog te herkennen aan de kleur voor links en zijn eigen regel.
  Het gewicht onderscheidt hem met 500 minder van gewone tekst (400) dan met 600; de reviewer let daar bij toegankelijkheid op (1.4.1).
  Of het blijft, volgt als we het gezien hebben.
- **Hoe:** alleen de CSS van de nieuwsregel verandert: `.hf-news-item-headline` krijgt `font-size: var(--hf-body-font-size)` en `font-weight: 500`.
  De klasse `hf-headline` blijft, voor de regelafstand en het lettertype.
  De regel staat in de laag `hf.components`, bij de rest van de kop, en wint daar van `.hf-headline` in `hf.typography`.
  Eerst stond hij in `hf.typography`, achter `.hf-headline`: in de gebouwde site kwamen de lagen toen in een andere volgorde dan `index.css` ze geeft, met typografie boven componenten.
  Eén regel van de kop is nu zo'n 22 pixels hoog, dus de minimale hoogte van 24 pixels voor het doel (WCAG 2.5.8) komt nu van `min-block-size`.
- **Alternatieven:** de Nieuwskop van 18 pixels en gewicht 600 houden, zoals voor dit besluit.
  Of de maat en het gewicht van de Nieuwskop zelf veranderen, in `--hf-headline-font-size` en `--hf-headline-font-weight`; alleen de nieuwsregel gebruikt ze, maar dan verandert ook wat Storybook bij Typografie over de Nieuwskop zegt.
- **Later:** de grens van 24 rem in _Een smalle nieuwsregel zet de dag en de tijd boven de kop, met een container query_ ging uit van de Nieuwskop.
  Met een kop van 16 pixels past er bij 24 rem iets meer dan dertig tekens op een regel, zo'n vierendertig, en de grens blijft staan.
- **Later:** de regel staat weer in `hf.components`, nu de lagen op de site in de goede volgorde staan; zie _De volgorde van de lagen staat in een eigen bestand_.
- **Later:** zie _Eén stel regels voor het gewicht van letters, met tokens die een bedoeling uitdrukken_ (28 oktober 2026): 500 blijft, "voorlopig" is bevestigd, en de Nieuwskop zelf heeft nu ook gewicht 500, zodat Storybook zegt wat de bezoeker ziet.

## De kolom met dag en tijd in een nieuwsregel is zo breed als de breedste tijd

- **Datum:** 23 oktober 2026
- **Besluit:** de kolom met de korte dag en de tijd is 4 rem breed, met 0,75 rem ertussen en de kop, samen 4,75 rem in plaats van 5,75 rem (4,75 rem en 1 rem).
  De dag en de tijd staan altijd op één regel.
- **Waarom:** de breedste dag en tijd, "ma 20:08", is 61 pixels (3,84 rem) op de maat van Meta.
  In een kolom van 4,75 rem stond er tussen de tijd en de kop 31 tot 39 pixels lucht, naast een kop van 16 pixels.
  De projecteigenaar vond dat te veel.
  Nu is het 15 tot 23 pixels.
- **Hoe:** in `news-item.css` is `grid-template-columns` nu `minmax(4rem, max-content) minmax(0, 1fr)` en `column-gap` is `0.75rem`.
  De tijd krijgt `white-space: nowrap`: een breder lettertype, zoals de reservefont voordat het lettertype is geladen, mag de tijd niet over twee regels verdelen.
  De kolom is voor elke regel even breed, dus de koppen beginnen onder elkaar op dezelfde plek.
  Is een tijd breder dan 4 rem, bijvoorbeeld met de tekstafstand van WCAG 1.4.12 (letterafstand 0,12 em, woordafstand 0,16 em) of in een breder reservelettertype, dan groeit de kolom mee (`max-content`).
  Dan beginnen de koppen niet meer allemaal op één plek, maar raakt de tijd de kop niet: zonder dat stak "ma 08:14" met die tekstafstand 1 pixel over de ruimte tot de kop heen.
  De rem schaalt mee met de tekstgrootte van de bezoeker, net als de tijd.
- **Later:** de grens van 24 rem in _Een smalle nieuwsregel zet de dag en de tijd boven de kop, met een container query_ rekende met een kolom en tussenruimte van samen 5,75 rem.
  Die zijn nu samen 4,75 rem, dus de kop houdt bij 24 rem 19,25 rem in plaats van 18,25 rem, en de grens blijft staan.
- **Alternatieven:** de kolom altijd door de inhoud laten bepalen (`max-content`); dan begint de kop per regel op een andere plek, want "ma" is breder dan "di".
  Of de tijd laten afbreken in plaats van `nowrap`; dan staat "ma" boven "08:14" zodra het lettertype breder is, en springt de regel in hoogte.
  Of de kolom of de tussenruimte nog smaller; dan staat de breedste tijd bijna tegen de kop.
- **Later:** zie _Een datum in een nieuwsregel breekt in de kolom van de weekdag_.
  De kolom blijft 4 rem, maar de tijd mag breken: de dag en de tijd staan niet meer altijd op één regel.

## De volgorde van de lagen staat in een eigen bestand

- **Datum:** 23 oktober 2026
- **Besluit:** de regel met de volgorde van de lagen staat in `src/layers.css`, en `index.css` importeert dat bestand als eerste.
  `index.css` heeft zelf geen `@layer`-regel meer.
  De rooktest controleert op de pagina's die hij toetst dat de lagen in de CSS van de gebouwde site die volgorde hebben.
- **Waarom:** Next.js (Turbopack) voegt de bestanden samen die `index.css` importeert en zet de eigen regels van `index.css` erachter.
  Daardoor stond de `@layer`-regel op de site aan het eind van de CSS, in dev en in productie: op acceptatie op byte 27.113 van 27.180.
  De lagen kregen de volgorde van hun eerste blok: tokens, base, components, typography, utilities.
  Een regel in `hf.components` die een typestijl aanpast, verloor dan op de site, terwijl hij in Storybook won.
  Een geïmporteerd bestand komt op de plek van zijn import, dus nu staat de regel vooraan.
  Storybook (Vite) had de goede volgorde al, en zijn gebouwde CSS is niet veranderd.
- **Hoe:** de rooktest haalt de stylesheets op van de pagina's die hij toetst, in de volgorde van de links.
  Hij zet de lagen in de volgorde waarin ze voor het eerst voorkomen, in een regel of in een blok: de volgorde die een browser kiest.
  Die volgorde vergelijkt hij met `layers.css`, dus de volgorde staat nergens twee keer.
  Op de CSS van vóór deze wijziging faalt de test.
  Een test van het designsysteem controleert dat `layers.css` de eerste import van `index.css` is.
- **Gevolg:** op de site wint een regel in `hf.components` nu van een regel in `hf.typography`, zoals in Storybook.
  Een regel die alleen om deze fout in een andere laag stond, gaat terug naar `hf.components`: de grootte en het gewicht van de kop van een nieuwsregel (zie _Voorlopig heeft de kop van een nieuwsregel de maat van gewone tekst en gewicht 500_).
- **Alternatieven:** de regel in een bestand dat `layout.tsx` vóór `index.css` importeert; dan moet elke app die het designsysteem gebruikt dat zelf onthouden.
  Of de regel ook in `index.css` laten staan; dat is een tweede plek die kan afwijken, en de eerste import doet het werk al.
  Of een instelling van Next.js of Turbopack zoeken; dat hebben we niet onderzocht, omdat één import genoeg is.

## Een eigen component per soort veld, en één Field eromheen

- **Datum:** 23 oktober 2026
- **Besluit:** `Input`, `Textarea` en `Select` zijn eigen componenten, en `Field` zet er het label, de hulptekst en de foutmelding omheen.
  Er is geen `TextField` met een `type`-prop voor alles.
  Verder zijn er `Form`, `Button`, `ErrorSummary` en `Honeypot`.
- **Waarom:** `Select` en `Textarea` hebben andere eigenschappen dan `Input`; één component met alles wordt een berg condities.
  `Field` regelt de koppeling van label en fout op één plek.
  De sjablonen van de site mogen geen HTML bevatten (zie _Sjablonen bevatten geen HTML, alleen componenten uit het designsysteem_), dus ook de `option` van een keuzelijst is een component: `Select.Option`.
- **Alternatieven:** één `TextField` voor alles; of de HTML-elementen in de site toestaan voor formulieren, door de regel te verzwakken.
- **Buiten dit besluit:** een vinkje, een keuzerondje en een bestandsveld.
  Die komen met het eerste issue dat ze nodig heeft.

## Field krijgt een `id` en geeft het veld zijn koppelingen

- **Datum:** 23 oktober 2026
- **Besluit:** je geeft `Field` de `id` van het veld, en het zet op zijn kind (een `Input`, `Textarea` of `Select`) de `id`, `aria-describedby`, `aria-invalid` en `required`.
  De hulptekst krijgt de id `<id>-hint` en de foutmelding `<id>-error`.
  De hulptekst is een `string`: gewone tekst, zonder links of lijsten, net als de foutmelding.
  Een veld is verplicht tenzij `required={false}`, en alleen een veld dat niet verplicht is, zegt dat in het label: "(niet verplicht)".
- **Waarom:** de `id` hoort bij het veld en is ook het doel van een link in de `ErrorSummary`, dus hij moet voorspelbaar zijn en niet gegenereerd.
  Een kind dat `Field` aanpast met `cloneElement` houdt het sjabloon kort: `<Field …><Input name="naam" /></Field>`.
  We vragen alleen wat we echt nodig hebben, dus verplicht is de gewone staat en hoeft geen label.
  Een woord als "niet verplicht" kan iedereen lezen, en een sterretje hoeft niemand te raden (3.3.2).
  Een schermlezer zegt dat een veld verplicht is, want het veld heeft het attribuut `required`.
- **Later:** zie _Een veld kan "niet verplicht" weglaten, en de wedstrijdschermen doen dat_.
  Wat hier staat blijft de gewone staat; `hideOptional` laat het woord weg.
- **Alternatieven:** een render-prop (`{(veld) => <Input {...veld} />}`), die explicieter is maar elk veld langer maakt; of een context, die in een servercomponent niet werkt zonder dat `Field` een clientcomponent wordt.
  Of een `id` die `useId` maakt: de `ErrorSummary` kent die niet, tenzij de pagina hem doorgeeft.
  Of een hulptekst van het type `ReactNode`, zodat er een link in kan; dat raden we af, want sommige schermlezers, zoals VoiceOver, slaan opgemaakte tekst in een beschrijving over.

## De foutmelding is tekst, met een dikkere rand in de kleur van fouten

- **Datum:** 23 oktober 2026
- **Besluit:** een foutmelding bij een veld staat in tekst, in gewicht 500 en in `--hf-colour-text-accent`, en begint voor een schermlezer met "Fout:" (verborgen met `hf-visually-hidden`).
  Een veld met een fout heeft een dikkere rand in dezelfde kleur.
  We maken geen apart kleurtoken voor fouten.
- **Waarom:** kleur is nooit het enige teken (1.4.1), en de tekst zegt wat er mis is en hoe het wel moet (3.3.1, 3.3.3).
  Het accentrood haalt in licht en donker 6,3:1 tot 9,1:1 tegen de pagina en tegen een vlak, dus ruim genoeg voor tekst en voor de rand (3:1).
  Een nieuw token voor een kleur die al bestaat, geeft twee plekken om bij te houden.
- **Alternatieven:** een eigen token `--hf-colour-text-error`.
  Dat kan als fouten ooit een andere kleur dan het accent moeten krijgen.
- **Later:** "Fout:" is zichtbaar voor iedereen (19 december 2026, _Een fout heeft het zichtbare woord "Fout:" als tweede teken_).

## Een formulier laat de controle aan de site, en toont de fouten in een blok

- **Datum:** 23 oktober 2026
- **Besluit:** `Form` zet `noValidate` aan, en met `noValidate={false}` krijg je de controle van de browser terug.
  De site controleert zelf en toont de fouten bij het veld en in een `ErrorSummary` boven het formulier: een gebied met een kop en een link naar elk veld.
  Het blok staat buiten het `Form`: een schermlezer slaat een blok binnen het formulier soms over in de formuliermodus, en de maximale breedte van het formulier geldt er dan niet voor.
  Het blok verplaatst de focus niet.
  Zonder fouten toont het niets.
- **Waarom:** de bubbel van de browser staat in de taal van de browser, wordt niet altijd voorgelezen en past niet bij onze woorden.
  Een formulier dat de server controleert, laadt de pagina opnieuw, en een schermlezer begint dan boven aan, bij het blok.
  Controle in de browser met JavaScript valt buiten het issue en komt, als we het nodig hebben, met een eigen issue.
- **Alternatieven:** het blok `role="alert"` geven.
  Op een pagina die opnieuw laadt, leest een schermlezer dat niet betrouwbaar voor, en met JavaScript is de focus verplaatsen een betere oplossing.

## De Honeypot verbergt het veld met `inert` en uit beeld, niet met `display: none`

- **Datum:** 23 oktober 2026
- **Besluit:** de `Honeypot` is een tekstveld in een `div` met `hf-visually-hidden`, `inert` en `aria-hidden`.
  Het veld heeft `tabIndex={-1}` en `autoComplete="off"`.
  De site weigert een formulier waarin het veld niet leeg is.
- **Waarom:** het veld mag niet zichtbaar zijn, niet bereikbaar met Tab en niet voorgelezen worden.
  Robots herkennen `display: none` en slaan zo'n veld over, en dan vangt de val niets.
  Een veld dat uit beeld staat, vullen ze wel in.
  `inert` laat het veld buiten het toetsenbord en de toegankelijkheidsboom, en een browser of wachtwoordmanager vult het niet in, dus er komen geen mensen mee in de val.
  `aria-hidden` en `tabIndex={-1}` vangen een browser op die `inert` niet kent.
- **Alternatieven:** het veld met `display: none` of het attribuut `hidden` verbergen.
  Dat is makkelijker, en een schermlezer leest het ook niet voor, maar robots herkennen het.

## Button heeft een verplicht `type`, Input een lijst van soorten

- **Datum:** 23 oktober 2026
- **Besluit:** `Button` heeft een verplichte prop `type` (`submit`, `button` of `reset`).
  `Input` heeft een `type` uit een vaste lijst, zoals `email` en `url`; een ander type, zoals `checkbox`, laten de types niet toe.
- **Waarom:** een knop in een formulier verstuurt het formulier als je niets zegt, en dat gaat een keer mis.
  Een vinkje, een keuzerondje en een bestandsveld krijgen een eigen component, met hun eigen label en hulptekst; `Input` is alleen voor tekst.
- **Alternatieven:** `submit` als standaard; of elk type van HTML toestaan.

## De opmaak van de velden blijft in `base/forms.css`, de rest zit bij het component

- **Datum:** 23 oktober 2026
- **Besluit:** de regel die `input`, `select` en `textarea` hun look geeft, blijft in `base/forms.css`, want drie componenten delen hem.
  De knop (`button/button.css`), de hoogte van een tekstvak (`textarea/textarea.css`) en het veld met een fout (`input.css`, `select.css`, `textarea.css`) staan bij hun component, in dezelfde laag, met een elementselector zoals bij `Link` en `List`.
  De opmaak zelf is niet veranderd.
  Daarom hebben `Input`, `Textarea`, `Select` en `Button` geen eigen klasse met `hf-`, anders dan het issue vroeg; `Form`, `Field` en `ErrorSummary` hebben die wel.
- **Waarom:** de regel drie keer overschrijven zou drie plekken geven die uit de pas kunnen lopen.
  De regels bij een component zonder eigen klasse volgen `list.css`: een element in `hf.base`.
- **Alternatieven:** de gedeelde regel in elk van de drie bestanden herhalen; of klassen (`hf-input`) en de regels naar `hf.components` verplaatsen.
  Dan is de ruwe `input` zonder component niet meer opgemaakt, en dat is de bedoeling van `base/` niet.
- **Later:** een kleine maat van knoppen en velden (31 oktober 2026, _Knoppen en velden hebben een kleine maat van 36 pixels naast de standaardmaat_) is de eerste klasse op deze elementen: `Button`, `Input` en `Select` zetten `hf-size-small` bij `size="small"`, met de regels daarvoor in `hf.components`.
  De standaardmaat, en dus de opmaak van deze beslissing, blijft zoals hij was.

## Een SegmentedControl bewaart niets, en de ingedrukte knop is gevuld

- **Datum:** 24 oktober 2026
- **Besluit:** `SegmentedControl` is een groep knoppen met een naam, waarvan er één `aria-pressed` is. De ingedrukte knop is gevuld als een gewone knop, de andere is een omlijning in de kleur van de tekst eromheen. Het component bewaart niets: de pagina geeft de waarde en handelt `onChange` af, ook als de ingedrukte knop wordt gekozen.
- **Waarom:** een schakelaar voor licht en donker (#208) is een keuze uit twee opties die meteen werkt. De groep en `aria-pressed` zeggen een schermlezer welke is gekozen, en het verschil tussen gevuld en omlijnd zegt het de ogen zonder kleur. Wat er met de keuze gebeurt, zoals bewaren, is aan de pagina, dus het component blijft klein en bruikbaar voor andere keuzes. In de footer staat de omlijning in de kleur van de footertekst, dus het contrast is dat van de tekst (4,5:1) in licht en donker.
- **Alternatieven:** een eigen component voor alleen het thema, met de opslag erin; dat bindt een knoppenrij aan één functie. Of keuzerondjes (`radio`) in een `fieldset`; dat is meer opmaak voor twee opties en leest een schermlezer minder kort voor. Of één knop die naar het andere thema schakelt; dan zegt de knop niet welk thema je ziet.
- **Later:** zie _De themaschakelaar is één knop rechtsboven in de header_.
  De site gebruikt `SegmentedControl` niet meer voor het thema, maar het component blijft in het designsysteem, en wat hier staat over de groep, `aria-pressed` en de gevulde knop blijft gelden.
- **Later:** zie _De schakelaar is een baan met een schuivende knop_ (31 oktober 2026): de ingedrukte knop is niet meer gevuld en de andere geen omlijning, maar de gekozen keuze ligt op een knop in een baan en heeft dikkere letters.
  De groep, `aria-pressed` en het feit dat het component niets bewaart blijven gelden.

## Head zet één script vóór de eerste weergave in de head

- **Datum:** 24 oktober 2026
- **Besluit:** het designsysteem heeft een component `Head` met één eigenschap, `script`: het adres van een script van de site dat als gewoon script in de `head` staat, zonder `async` of `defer`. `Root` blijft de `html`. Alle andere inhoud van de `head` komt van Next.js, uit de Metadata API.
- **Waarom:** het script dat het gekozen thema op de pagina zet (#208) moet klaar zijn voordat de pagina getekend wordt, anders flitst ze in het verkeerde thema. De sjablonen van de site mogen geen HTML bevatten (_Sjablonen bevatten geen HTML, alleen componenten uit het designsysteem_), en _De namen van de paginacomponenten volgen NL Design System_ zegt dat een `Head` komt als er extra inhoud in de `head` nodig is.
- **Alternatieven:** `next/script` met `strategy="beforeInteractive"`. Dat zet alleen een `preload` in de `head`, en het script zelf start Next.js pas als de app laadt (we lazen het in de gebouwde HTML), dus de pagina flitst al. Of een inline script; dat past in de CSP, maar de code staat dan in een tekst in een component en niet in een bestand dat een test kan lezen. Of een eigenschap `head` op `Root`; dat maakt `Root` groter terwijl `Head` er al naast hoort te staan.

## Root zet data-scroll-behavior op de html, naast de CSS voor soepel scrollen

- **Datum:** 25 oktober 2026
- **Besluit:** het attribuut `data-scroll-behavior="smooth"` hoort bij `Root`, naast de CSS die het soepel scrollen aanzet. Het staat in `Root` achter de meegegeven eigenschappen, zoals `lang`, dus een pagina kan het niet veranderen. Het commentaar in `Root.tsx` en dat in `root.css` verwijzen naar elkaar.
- **Waarom:** sinds Next.js 16 zet Next.js `scroll-behavior: smooth` niet meer uit tijdens het wisselen van pagina, tenzij `html` dit attribuut heeft. Zonder het attribuut meldt de dev-server een waarschuwing, en schuift een pagina die zonder herladen opent (nu na een formulier, later met links) vanaf de oude plek soepel omhoog in plaats van meteen bovenaan te staan. Het attribuut en de regel `scroll-behavior: smooth` horen bij elkaar, en `Root` is het onderdeel dat `html` maakt. Zo kan geen pagina het ene zonder het andere hebben.
- **Alternatieven:** het attribuut in `apps/site/src/app/layout.tsx` zetten; dan staat het los van de CSS. De waarschuwing negeren; de pagina's laden nu bijna altijd helemaal opnieuw, maar de waarschuwing blijft elke ontwikkelaar storen en het effect komt terug zodra er links met `next/link` komen.

## Button heeft een zachte uitvoering, met een rand die het contrast draagt

- **Datum:** 25 oktober 2026
- **Besluit:** `Button` krijgt een prop `appearance` met de waarden `default` (de gevulde knop) en `soft` (een lichtblauwe vulling met blauwe tekst), in de geëxporteerde lijst `buttonAppearances`. De gevulde knop heeft geen eigen klasse, de zachte heeft `hf-button-soft`. De vulling haalt 3:1 tegen de kaart niet, dus de zachte knop heeft een rand met een eigen kleur die dat wel haalt. De zachte knop gebruikt vier nieuwe tokens: `--hf-colour-background-button-soft`, `--hf-colour-background-button-soft-hover`, `--hf-colour-text-on-button-soft` en `--hf-colour-border-button-soft`.
- **Waarom:** de zachte vulling is rustig genoeg naast de koppen en blijft toch herkenbaar als knop. Een prop past bij hoe `Text` en `Card` hun uitvoering kiezen. Gemeten in licht: blauw-100 op wit haalt 1,21:1 en blauw-200 1,48:1, dus een vulling alleen is te zwak. De rand blauw-500 haalt 3,84:1 of meer op de vier vlakken (wit, sterk, zacht en warm) en 3,86:1 tegen de vulling. In donker haalt blauw-700 op de donkere vlakken 1,69:1 en 1,33:1, de rand blauw-400 dan 5,28:1 en 4,16:1. De tekst haalt 10,25:1 op de vulling in licht en 8,38:1 onder de muis, in donker 8,57:1 en 6,34:1. Onder de muis wordt de vulling in licht donkerder (blauw-200) en in donker lichter (blauw-600), zoals de gevulde knop dat doet: de knop wordt dan sterker. De rand blijft bij de muis gelijk. De focusrand is die van `base/focus.css`, dus net zo zichtbaar als bij de gevulde knop. De rand houdt de knop in geforceerde kleuren zichtbaar, en een rand van 1 pixel maakt de knop even groot als de gevulde.
- **Alternatieven:** de vulling zo donker maken dat ze 3:1 haalt; dan lijkt de knop weer op de gevulde en valt de zachte knop niet meer terug. Een uitvoering met alleen een rand, of alleen tekst; die lijkt op een link. Een apart onderdeel zoals `SecondaryButton`; dat geeft dubbel werk bij elke wijziging aan knoppen.
- **Later:** zie _De gevaarlijke knop is rood en gevuld, alleen voor wat je weghaalt_ (2 november 2026): `appearance` heeft er een derde waarde bij, `danger`; `default` en `soft` blijven zoals ze waren.

## De strepen staan aan het einde van de pagina en scrollen mee

- **Datum:** 25 oktober 2026
- **Besluit:** de strepen van de Friese vlag staan aan het einde van de pagina en scrollen met de pagina mee, over de footer en erboven; ze staan niet vast aan de onderkant van het scherm.
- **Waarom:** de projecteigenaar vindt het prettiger voor het oog als de strepen met de pagina meescrollen, in plaats van dat de kaarten er voorlangs scrollen, en het laat zien dat je het einde van de pagina bereikt.
  Daarnaast is de hoogte zo een percentage van de footer ("2 tot 3 keer zo hoog") en volgt hij de footer op een telefoon, zonder JavaScript en zonder vaste maat.
  Alleen de tekst bij de footer ligt over de strepen, niet elke tekst die voorbijscrolt, dus het contrast hoeft alleen daar te kloppen.
- **Alternatieven:** vast aan de onderkant van het scherm (`position: fixed`; altijd zichtbaar, maar de hoogte is dan een vaste maat, tekst scrolt over de strepen heen en een vast element onderaan een iPhone gedraagt zich lastig met de werkbalk van Safari); strepen als achtergrond van de hele pagina (geen duidelijke "hoogte van de footer" en ze zijn dan overal te zien).

## De strepen zijn alleen CSS: twee pseudo-elementen van de footer

- **Datum:** 25 oktober 2026
- **Besluit:** de strepen zijn alleen CSS: twee pseudo-elementen van de footer met een `repeating-linear-gradient` en een `mask-image`, onder een hoek van 35 graden.
  Ze doen geen verzoek.
  `::before` is het deel over de footer, onder de tekst en de knoppen erin (die krijgen `position: relative`); `::after` is het deel boven de footer, met `z-index: -1`.
  Beide delen hebben dezelfde gradient en dezelfde `background-size` en `background-position`, zodat de strepen zonder naad over de bovenrand van de footer doorlopen.
  `.hf-page` krijgt `isolation: isolate`.
- **Waarom:** de site doet geen verzoeken naar derden en moet snel blijven.
  Een gradient en een masker worden één keer getekend en scrollen mee met de pagina.
  De richting is die van de vlag (van linksboven naar rechtsonder, 34,695 graden).
  Er zijn twee pseudo-elementen nodig, omdat de achtergrond van de footer boven alles met een negatieve `z-index` wordt getekend: de strepen over de footer moeten boven die achtergrond en onder de tekst liggen, en de strepen erboven onder de kaarten.
  Met `isolation: isolate` op `.hf-page` liggen de strepen boven de pagina en onder de inhoud, ook binnen een element dat zelf een achtergrond tekent, zoals de themawrapper in Storybook.
- **Alternatieven:** een SVG of PNG als achtergrondafbeelding (een extra bestand en een verzoek, en het schaalt niet mee met de footer); één pseudo-element met ook de achtergrond van de footer erin (de footer wordt dan een tekening in plaats van een vlak, en de rand en de kleur van de footer hangen van het masker af); een laag in de kleur van de pagina over de strepen in plaats van een masker (zelfde uiterlijk, maar de laag moet de kleur van de pagina kennen; dit is de terugvaloptie als een masker ergens vreemd uitpakt).

## Twee kleurtokens voor de strepen, uit grijs-300 en blauw-800

- **Datum:** 25 oktober 2026
- **Besluit:** twee nieuwe kleurtokens, `--hf-colour-background-stripe` (boven de footer) en `--hf-colour-background-stripe-footer` (over de footer), gemaakt van grijs-300 in licht en blauw-800 in donker, met een dekking per deel (licht 30% en 30%, donker 40% en 60%).
- **Waarom:** "iets donkerder" werkt in licht, maar in donker is de pagina al bijna het donkerste blauw, dus daar is de streep iets lichter en blauwer.
  In licht is een warm grijs rustiger dan blauw en past bij de pagina en de footer, die zelf uit het grijs komen.
  Beide kleuren staan al in het palet, dus er komt geen nieuwe stap bij.
  Over de footer is de streep in licht donkerder dan de footer, dus de tekst in de footer heeft daar minder contrast dan op de footer zelf: bij 30% haalt secundaire tekst 4,53:1 tegen 4,5:1, bij het gekozen 50% niet (4,36:1).
  In donker is de streep lichter dan de footer en het contrast ruim voldoende.
  Twee tokens, omdat de dekking per deel en per thema verschilt en `light-dark()` geen getallen kiest, alleen kleuren.
- **Alternatieven:** staal (steel-200 in licht, blauwer en frisser, even licht als de footer en dus zonder contrastprobleem); zand (zand-300 en zand-700, warmer, dezelfde krappe marge); één token voor beide delen (de dekking boven en over de footer is dan gelijk, wat in donker niet gewenst was); een streep die uit de pagina en een tint gemengd wordt (geeft kleuren die in geen enkele reeks staan).

## De contrasttabellen meten een streep op het vlak eronder

- **Datum:** 25 oktober 2026
- **Besluit:** een paar in `pairGroups` kan een `under` hebben: het vlak waarop een doorzichtige achtergrond ligt.
  De tabellen in Tokens/Kleur rekenen de streep over dat vlak heen uit (`flatten` in `docs/contrast.ts`) en meten het contrast op de uitkomst.
  Voor de strepen boven de footer is dat de pagina, voor de strepen over de footer de footer.
- **Waarom:** een streep is doorzichtig, en het contrast van een doorzichtige kleur is niet te meten zonder de kleur eronder.
  De menging gebeurt in `flatten` zelf, niet op een canvas: een canvas mengt in 8 bits en verschoof het contrast van secundaire tekst in de footer van 4,53:1 naar 4,50:1, terwijl de marge daar maar 0,03 is.
- **Alternatieven:** de tint met `color-mix()` vooraf in een eigen token mengen met de pagina of de footer (dat zijn extra tokens die alleen de tabel gebruikt); de streep zonder het vlak eronder meten (dat meet niets, want de streep is doorzichtig).

## Een kop met een anker is zelf de link, met een ketting als pictogram

- **Datum:** 26 oktober 2026
- **Besluit:** een kop met een anker is een link naar zichzelf, met de tekst van de kop als naam en een pictogram van een schakel erachter.
  Het pictogram staat altijd op een aanraakscherm en verschijnt bij hover en focus waar een muis is.
  Het doel krijgt een rustige markering.
- **Waarom:** de naam van de link is de tekst van de kop, dus een schermlezer hoort waarheen hij gaat.
  Een pictogram dat alleen op hover verschijnt, is er niet voor wie geen muis heeft.
  De ketting is een teken dat ook niet-technische lezers kennen, anders dan een hekje.
  De markering laat de bezoeker die via de link komt zien welk deel is bedoeld.
- **Hoe:** `Heading` heeft de eigenschap `anchor` (alleen voor `h2` tot en met `h4`) en nieuwe pictogram `link`, zelf getekend zoals de andere.
  Met een muis (`@media (hover: hover)`) is het pictogram er bij hover en bij focus van het toetsenbord, en het houdt zijn plaats, zodat er niets verschuift.
  Op een aanraakscherm staat het altijd, in de kleur van secundaire tekst, en bij hover of focus in de kleur van links.
  Het blijft bij de laatste letter van het laatste woord, zodat het niet alleen op een regel komt en een lang woord toch kan afbreken.
  Het doel (`:target`) krijgt een pijl (`arrow-right`) aan de beginkant, in het midden van de opvulling van de kaart (zonder kaart in de marge van de pagina), in de kleur van de focus, zonder beweging; in forced colours heeft de pijl de kleur van het systeem.
  De projecteigenaar koos de pijl in plaats van een balk in de kleur van de accenten (26 oktober 2026), en de kleur van de focus omdat die al zegt waar je bent.
  `Card` zegt in `--hf-heading-gutter` hoe breed die opvulling is.
  De pijl staat in de opmaak, niet in de stijl, want een stijl kan geen pictogram tekenen zonder een verzoek om een afbeelding, en de regels van de site staan dat niet toe.
  Bij het afdrukken valt het pictogram weg.
- **Alternatieven:** een hekje (`#`) achter de kop (bekend bij technische lezers, minder bij supporters); een pictogram in de marge links van de kop (past niet in een kaart met opvulling en komt buiten het scherm op een telefoon); een aparte link met de tekst "Link naar dit kopje" (extra tekst bij elke kop, die een schermlezer steeds opnieuw voorleest).

## Een anker is een `id` in het Nederlands dat de pagina kiest, en blijft bestaan

- **Datum:** 26 oktober 2026
- **Besluit:** een anker is een `id` in het Nederlands, van kleine letters, cijfers en streepjes, dat de schrijver van de pagina kiest en niet uit de tekst van de kop wordt gemaakt.
  Een oud anker blijft werken met een leeg element met het oude `id` in de kop, en een controle faalt als een gepubliceerd anker verdwijnt.
- **Waarom:** de tekst van een kop verandert vaker dan het onderwerp, en een link die ergens op staat (een andere site, een bericht in het forum) mag niet stuk gaan.
  De server ziet het deel na het hekje nooit, dus een doorverwijzing van een oud anker op de server kan niet, en een script om oude ankers om te zetten werkt alleen met JavaScript.
  Een leeg element met het oude `id` werkt overal.
  Nederlandse ankers passen bij een site in het Nederlands, en bij links die supporters aan elkaar sturen.
- **Hoe:** `Heading` weigert een `id` dat niet aan de regels voldoet, met een fout bij het renderen (`isAnchorId` in `anchor.ts`): kleine letters en cijfers in woorden met één streepje ertussen, niet langer dan 40 tekens.
  Een oud anker (`aliases`) mag de regels overtreden, want het bestond al, zoals `versie-0.2.0`.
  Een kop die naar een andere pagina verhuist, neemt zijn anker mee, en de oude pagina verwijst blijvend door in `next.config.ts`, waar elke doorverwijzing een reden heeft.
  De browser houdt het deel na het hekje vast in zo'n doorverwijzing, als de doorverwijzing er zelf geen heeft.
- **Alternatieven:** het anker automatisch uit de tekst van de kop maken (elke wijziging van de kop breekt de link); oude ankers met een script op de pagina omzetten (werkt niet zonder JavaScript); geen controle op verdwenen ankers (een link breekt dan pas als iemand het merkt).

## De kaarten van een zijbalk staan standaard onder elkaar, naast elkaar is een optie

- **Datum:** 26 oktober 2026
- **Besluit:** `Page.Sidebar` zet haar cellen standaard onder elkaar, op elke breedte.
  De eigenschap `split` zet ze naast elkaar zodra er twee van 16 rem met 2 rem ertussen passen, zoals ze tot nu toe deden.
  `/bronnen` kiest `split`.
- **Waarom:** twee kaarten naast elkaar werken voor kleine kaarten, zoals op `/bronnen`, maar kaarten met lijsten, zoals de discussies en de podcasts op de homepage, worden er smal en krap van.
  Een standaard die voor de meeste pagina's goed is, en een keuze voor de pagina die er baat bij heeft, is eenvoudiger dan een regel die op elke pagina moet worden afgezet.
- **Hoe:** de regel met `repeat(auto-fit, minmax(min(16rem, 100%), 1fr))` is nu `.hf-page-sidebar-split`, en de zijbalk houdt één spoor.
  De regel `.hf-page-sidebar-wide` voor de kolommen van de cellen is vervallen, want dat is nu de standaard; `wide` maakt de zijbalk alleen nog breder, met dezelfde sporen als eerst: 38, 2 en 24 rem voor een gewone zijbalk en 31, 2 en 31 rem voor een brede.
  De zijbalk staat nog na de hoofdkolom in de bron, zonder `order`, en de benoemde gebieden voor een pagina met een inleiding blijven gelden.
- **Alternatieven:** de verdeling in twee kolommen helemaal weghalen (`/bronnen` verliest iets wat goed werkte); de verdeling als standaard laten en per pagina afzetten, zoals met `wide` (elke nieuwe pagina met lijsten moet eraan denken).
- **Later:** zie _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ en _De oude opbouw van een pagina is weg_ (#1182): `Page.Sidebar`, het raster met kolommen in `Page.Body` en de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky` bestaan niet meer.
  De kolommen zijn de verdelingen uit `layout.css`, en 52 rem blijft de grens.

## Een donutdiagram is een eigen onderdeel in SVG, met een positieve en een negatieve kleur

- **Datum:** 26 oktober 2026
- **Besluit:** het designsysteem krijgt `DonutChart`: een ring van plakken, getekend als SVG in onze eigen code, met het totaal in het gat en bij elke plak de naam en de waarde als tekst.
  Een waarde van nul krijgt geen plak en geen tekst; een diagram zonder waarden toont een lege ring met een nul.
  Meer diagrammen naast elkaar staan in een `DonutChart.Group`.
- **Waarom:** de kaart Doelpunten per kwartier (#344) vraagt twee taartdiagrammen, en een grafiekbibliotheek is een dependency en laadt of berekent meer dan twee ringen nodig hebben.
  Een ring met een totaal in het gat leest beter dan een volle taart: het getal staat op de plek waar het oog heen gaat, en de plakken zijn dunner, dus de verschillen in hoek vallen beter op.
  De vorm is de keuze van de Builder, voorgelegd aan de projecteigenaar in Storybook; een taart zonder gat of een donut zonder getal is een kleine wijziging van `ring` in `geometry.ts` en de regel voor het totaal in `donut-chart.css`.
- **Hoe:**
  - De plakken lopen met de klok mee vanaf boven, in de volgorde van de gegevens, zoals een wijzerplaat.
  - De kleur komt uit de bestaande uitkomsttokens, gekozen met de eigenschap `tone`: `positive` is `--hf-colour-outcome-win` en `negative` is `--hf-colour-outcome-loss`.
    Het onderdeel kent geen voetbal: de pagina bepaalt welke getallen positief zijn, en `/wedstrijden` kiest `positive` voor de doelpunten voor en `negative` voor de tegendoelpunten.
    Er komen geen nieuwe tokens bij.
  - De plakken lopen op van 70% van de kleur naar de volle kleur, in de volgorde van de plakken.
    70% is het zwakste dat nog 3:1 haalt op het vlak van de kaart: 3,39:1 voor het groen en 4,22:1 voor het rood in licht, 4,81:1 en 4,43:1 in donker.
  - Het verschil tussen twee buurplakken is kleiner dan 3:1.
    Een rand in de kleur van het vlak, van 3 eenheden van de tekening, scheidt ze, en elke plak heeft zijn eigen tekst.
    Niemand hoeft een kleur te zien om een plak te lezen.
  - De tekening is 320 bij 300 eenheden en schaalt met de breedte van het diagram.
    De teksten zijn HTML, met een vaste grootte in rem, en staan in procenten van de tekening om de ring.
    Zo blijven ze op een telefoon even groot als de tekst van de pagina, en volgen ze het tekstformaat van de bezoeker.
  - Staan twee teksten minder dan 40 graden van elkaar, dan schuiven ze uit elkaar en loopt er een streepje van de plak naar de tekst (`spreadAngles` in `geometry.ts`).
  - Diagrammen staan naast elkaar zolang elk 10 rem breed kan zijn, en anders onder elkaar (`repeat(auto-fit, minmax(min(10rem, 100%), 1fr))`): de breedte van de plek telt, niet die van het scherm.
  - Het diagram heeft `aria-hidden="true"` en geen eigen beschrijving: het is een plaatje van getallen, en dezelfde getallen staan in een `DataTable` ernaast.
  - Er is geen beweging en geen hover.
    In forced colors krijgen alle plakken één kleur en doet de rand het werk.
- **Nadeel:** de teksten zijn geen onderdeel van de SVG, dus een diagram dat je als plaatje bewaart, heeft ze niet.
  Zes plakken in een ring van een kolom van 31 rem zijn klein: de ring is ongeveer 110 pixels breed.
- **Alternatieven:** een taart zonder gat (meer oppervlak, maar geen plek voor het totaal); het getal in de plak zelf (kleine plakken van één doelpunt zijn te smal); een legenda onder het diagram (de koppeling loopt dan alleen via de kleur); zes of twaalf nieuwe kleurtokens voor de plakken (veel om bij te houden, en toch geen 3:1 tussen buren); de teksten als SVG-tekst (die schaalt mee en wordt op een telefoon te klein); een grafiekbibliotheek (het issue sluit die uit).
- **Later:** zie _De scheiding in een ring is een lichte omlijning, in licht en in donker_.
  De lijn tussen de plakken is niet meer de kleur van het vlak maar een eigen rol, `--hf-colour-border-chart-slice`; de rest blijft.
- **Later:** zie _Een donutdiagram heeft een plak per uitslag, en de tabel is de legenda_ (2 november 2026).
  Elke plak kan een eigen kleur hebben, ook het grijs van een gelijkspel, en de tekst rond de ring kan ontbreken; de tekst bij elke plak geldt nu alleen voor een diagram met `labels`, dat de standaard blijft.
- **Later:** zie _Twee donutdiagrammen in één groep zijn zo groot als hun totaal, met de prop `scaled`_ (19 november 2026): de diagrammen van een groep zijn niet meer altijd even groot.
- **Later:** sinds 30 november 2026 staat rond de ring alleen de waarde, tot en met 18 plakken (#1769).
  Zie _Een donut toont rond de ring alleen de waarden_.

## Een pagina in Storybook is kort, met het voorbeeld en een story per variant

- **Datum:** 23 oktober 2026
- **Besluit:** de pagina van een component in Storybook heeft een titel, een korte tekst, het voorbeeld met controls en de stories die nodig zijn.
  - **Tekst per component:** één alinea over waarom het component er is en wanneer je het kiest.
    Geen regels over marges, maten of afstanden: die staan in de code en in dit log.
    Een regel voor het gebruik die een bezoeker of schrijver nodig heeft, mag er staan als één zin.
  - **Stories:** per component het voorbeeld met controls, en een story per variant die er anders uitziet, niet per prop.
    Licht en donker komt van de themaknop, niet van een tweede story per component.
    Alleen een component dat zelf van thema verandert, zoals op een donker vlak, krijgt een eigen donkere story.
  - **Hover, focus en bezocht en de breedtes:** die zitten niet in de stories van elk component.
    De reviewer controleert ze op de pagina's (de checklist in `docs/toegankelijkheid.md`).
    De stories voor links en formulieren tonen ze één keer.
    Voor een smal en een breed scherm gebruiken we de werkbalk van Storybook, geen aparte stories.
  - **Controls:** een component krijgt controls zodra meer dan één prop de uitkomst verandert.
    De typen met `(typeof lijst)[number]` veranderen we niet.
    De weergave lossen we op in `ControlsDocsPage`, zodat de MCP-server de typen blijft lezen uit de code.
  - **Pagina:** `ControlsDocsPage` is de standaard voor een component (titel, beschrijving, voorbeeld, controls).
    De gedeelde `DocsPage` blijft voor hoofdstukken zonder voorbeeld, zoals Huisstijl en Redactie.
  - **Wat axe niet ziet:** de reviewer kijkt naar de pagina's van de site in licht en donker, volgens de checklist, en niet naar elke story.
    De eis "nagekeken in licht en donker" in `CONTRIBUTING.md` wordt "elk visueel component heeft een story, en de reviewer kijkt naar de pagina's".
    Dit blijft gelden voor wat axe niet ziet, ook na _Axe draait op elke story, in licht en donker_.
  - **Tokens:** de tabellen met kleuren en contrast blijven staan, want de contrasttabel is het bewijs voor `docs/toegankelijkheid.md`.
    De waarden in rem en pixels gaan uit de tekst, niet uit de tabellen die ze berekenen.
- **Waarom:** een korte pagina wordt gelezen en blijft waar.
  Wat de code of de beslissingen al zeggen, hoeft niet nog eens te staan en loopt anders uit de pas.
  De themaknop en de pagina's van de site dekken licht en donker beter dan een story per component.
- **Alternatieven:** uitgebreide pagina's met alle regels per component; dat geeft veel onderhoud en dubbel werk.
  Een story in licht en een in donker per component; dat waren 26 bestanden aan stories om bij te houden.
  Alles uit Storybook halen en alleen de code laten spreken; de MCP-server en nieuwe vrijwilligers verliezen dan hun handboek.

## Storybook heeft de groepen Componenten en Patronen

- **Datum:** 26 oktober 2026
- **Besluit:** de zijbalk heeft de groepen Componenten en Patronen, en een verplaatste story mag een nieuw adres krijgen.
  - **Indeling:** een component is één element of een algemeen onderdeel dat op elke site past.
    Een patroon zet componenten samen voor één soort inhoud van deze site.
    Componenten heeft vijf subgroepen:
    - Pagina: Root, Body, Head, Page en de delen van Page.
    - Tekst: Heading, Text, Link, List, Emphasis, Strong en Time.
    - Formulier: Form, Field, Input, Textarea, Select, Button, SegmentedControl, ErrorSummary en Honeypot.
    - Navigatie: Navigation, Pagination, Filter, RefreshButton en PullIndicator.
    - Weergave: Card, DataTable, DonutChart, Pictogram en Logo.
  - **Patronen:** NewsItem, ArticleCard, Article, DiscussionItem, WikipediaCredit, Match, ShortMatch, StandingsTable en TopScorersTable.
    Navigation, Pagination, Filter, SegmentedControl en ErrorSummary bouwen op andere componenten, maar zijn algemeen en blijven componenten.
    Het lege hoofdstuk Patronen en de pagina Componenten/Overzicht vervallen.
    De volgorde in de zijbalk staat vast in `storySort`, binnen een groep alfabetisch.
    Een pagina van een patroon is zoals die van een component, met één zin erbij waaruit het is gebouwd.
  - **Nieuwe adressen:** een verplaatste story mag een nieuwe URL en een nieuw id in de MCP-server krijgen.
    Huisstijl, Redactie, Tokens en HTML-elementen houden hun id, omdat het sjabloon van de pull request en `CONTRIBUTING.md` ernaar linken.
- **Waarom:** de indeling laat iemand die de zijbalk opent zien wat algemeen is en wat bij deze site hoort, zoals het Amsterdam Design System dat met zijn subgroepen doet.
  Dat kan zonder pagina's vol tekst.
- **Gevolg:** de stories verhuizen met #350.
- **Alternatieven:** de groep Composities of Pagina's noemen in plaats van Patronen.
  Subgroepen op soort component in plaats van op functie.
- **Later:** sinds Storybook 11 (7 december 2026) staat de volgorde in `storySorts` in `.storybook/main.ts`.
  Storybook 11 leest `storySort` in `.storybook/preview.tsx` niet meer.
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.

## Axe draait op elke story, in licht en donker

- **Datum:** 26 oktober 2026
- **Besluit:** de Vitest-addon van Storybook draait axe op elke story in een echte browser, één keer in licht en één keer in donker.
  Dat wordt `pnpm test:stories` en een stap in CI.
  Dit keert _axe toetst de pagina's, niet de stories_ om, en neemt het alternatief over dat bij _Componenten testen we met Vitest en Testing Library_ is afgewezen.
  - **Wat blijft:** de controle van de pagina's van de site en de checklist van de reviewer.
    Axe ziet geen hover, focus, toetsenbordvolgorde, schermlezers, alt-teksten, zoom of regels voor een hele pagina.
    De regel _Wat axe niet ziet_ in _Een pagina in Storybook is kort, met het voorbeeld en een story per variant_ blijft daarom gelden.
  - **Niet nu:** geen play-tests en geen visuele regressietests.
    Er is één component met gedrag in de browser, en een dienst voor schermafbeeldingen kost meer onderhoud dan hij oplevert voor één lezer.
    We kijken opnieuw bij het eerste component met echt gedrag.
- **Waarom:** de Vitest-addon vraagt een kleine instelling, draaide alle 298 stories in ongeveer 6 seconden per thema en vangt wat de themaknop en de reviewer missen.
  De drie redenen van de oude beslissing gelden niet meer: de instelling is klein, CI wordt minder dan een minuut langer, en twee componenten (PullIndicator en RefreshButton) staan op geen enkele pagina.
- **Gevolg:** de oude beslissingen _axe toetst de pagina's, niet de stories_ en _Componenten testen we met Vitest en Testing Library_ hebben een **Later:**-regel.
  De controle zelf komt met #351.
- **Alternatieven:** een eigen script met Playwright en `@axe-core/playwright` over alle stories; dat is een script van veertig regels om te onderhouden, en het steunt geen play-tests.
  De checks laten zoals ze zijn, met alleen het paneel in Storybook.

## De teksteditor staat in een eigen onderdeel van het package, zodat Tiptap alleen laadt waar hij nodig is

- **Datum:** 27 oktober 2026
- **Besluit:** `RichTextEditor` komt niet uit het hoofdbestand van het designsysteem, maar uit `@fansite/design-system/rich-text-editor`.
  Alleen een pagina die dat bestand importeert, krijgt Tiptap in haar JavaScript.
- **Waarom:** Tiptap is groot.
  Een proefpagina met de editor kreeg één bestand van 391 kB (123 kB gezipt) erbij, en geen enkele andere route verwees ernaar.
  Het hoofdbestand is een rij `export`s, en het package zegt niet dat de bestanden geen neveneffecten hebben, dus een bundelaar mag niet aannemen dat hij een ongebruikte export kan weglaten.
  Een eigen onderdeel laat Tiptap buiten beeld zonder dat we op een bundelaar hoeven te vertrouwen.
- **Hoe:** de editor is een clientcomponent (`'use client'`) in `src/components/rich-text-editor/`, met de stijlen in `rich-text-editor.css` in `index.css` (een paar regels die elke pagina krijgt).
  `index.test.ts` controleert dat het hoofdbestand de editor niet geeft en dat de `exports` van het package naar een bestand wijzen.
  - We nemen alleen de onderdelen die nodig zijn: `core`, `react`, `pm`, de extensies voor document, alinea, tekst, kop, lijst met bolletjes, lijstpunt, vet, cursief en link, en `extensions` voor ongedaan maken en opnieuw doen.
    Het is geen `starter-kit`, want die brengt onderdelen mee die we niet gebruiken.
    Alle pakketten zijn MIT, hebben geen installatiescript dat bij het installeren draait en doen zelf geen verzoeken naar buiten.
    `allowBuilds` verandert niet.
  - Een lijstpunt bevat één alinea, dus er is geen lijst in een lijst, en Tab en Shift+Tab verplaatsen geen lijstpunt maar verlaten de editor.
    Zo zit er geen toetsenbordval in, en de opmaak blijft die van een artikel nu.
  - Een link bewaart alleen het adres.
    Een adres dat niet met `https://` of met een enkele `/` begint, geeft geen link, ook niet in geplakte tekst.
    De editor maakt zelf geen link van een adres dat iemand typt of plakt.
  - De editor bewaart de tekst als Tiptap's JSON in een verborgen veld, dat bij elke wijziging wordt bijgewerkt.
    Het kleine formulier voor een link is geen `form`, want de editor staat zelf in een formulier, en zijn velden hebben geen naam en horen bij geen formulier, dus ze worden nooit verstuurd.
- **Alternatieven:** de editor uit het hoofdbestand geven en `next/dynamic` gebruiken (de gebruiker van het package moet dan weten dat het moet, en een vergeten import voegt stilletjes 123 kB toe aan elke pagina); `"sideEffects": false` in het package (dat is een belofte over alle bestanden, ook de CSS, en geeft geen zekerheid voor een clientcomponent); de editor in `apps/site` zetten (dan is het geen component van het designsysteem, zonder stories en axe).

## Beweging heeft vaste duren en curves, en valt bij minder beweging op één plek weg

- **Datum:** 27 oktober 2026
- **Besluit:** het designsysteem heeft een kleine reeks tokens voor beweging (duren en curves) en een taal die elke toestandswisseling in een groep zet.
  Alleen kleur, doorzichtigheid en transformatie bewegen.
  Bij `prefers-reduced-motion: reduce` valt elke overgang uit de taal weg, en dat is geregeld bij de tokens, niet per onderdeel.
  Een test bewaakt dat.
- **Waarom:** zonder taal kiest elk onderdeel zijn eigen duur en versnelling, en voelt de site als een verzameling losse handelingen.
  Een vaste reeks maakt het goedkoop om iets toe te voegen en maakt "minder beweging" een eigenschap van het systeem.
  Beweging van kleur en doorzichtigheid belast de pagina het minst en verschuift niets onder de ogen van wie leest.
- **Hoe:** `tokens/motion.css` heeft drie duren (`--hf-motion-duration-quick`, `-short` en `-medium`) en vier curves (`--hf-motion-ease-change`, `-morph`, `-enter` en `-exit`), in de laag `hf.tokens`.
  Bij `prefers-reduced-motion: reduce` zijn de drie duren 0 s, in datzelfde bestand.
  De vijf groepen zijn Aanwijzen, Ingedrukt en geselecteerd, Verschijnen en verdwijnen, De hele pagina en Zonder overgang.
  Het hoofdstuk Beweging in Storybook (Tokens/Beweging) heeft de tokens, de groepen, de regels, een voorbeeld per groep en de lijst van alle toestandswisselingen.
  De themaknop gebruikt de tokens: `--hf-theme-button-morph` is nu `var(--hf-motion-duration-medium)`, en kleur, rand en vulling nemen de korte duur.
  Hij ziet en beweegt er hetzelfde uit; het `@media`-blok voor `no-preference` is weg, omdat de duur van de tokens met minder beweging 0 s is.
  `tokens/motion-css.test.ts` faalt op een tijd in de CSS buiten `motion.css`, en op een `transition` of `animation` die haar duur niet uit een token haalt.
  De enige uitzondering is vloeiend scrollen in `root.css`, dat zijn eigen `@media` heeft.
  Het label van `PullToRefresh` volgt de vinger, heeft geen overgang en blijft zoals het is.
  Dit besluit zet zelf geen overgang in een onderdeel; dat komt per groep in eigen issues.
- **Alternatieven:** per onderdeel een eigen overgang laten kiezen; dat geeft geen samenhang.
  Of een bibliotheek voor animaties; dat is een dependency voor iets wat CSS kan.
  Of helemaal geen overgangen behalve de themaknop; dat laat de site hard aanvoelen, en het besluit is dat beweging een bewuste keuze is, geen toeval.
- **Later:** vult het besluit _Onder de muis en bij focus toont de themaknop het thema waar je naartoe gaat_ (27 oktober 2026) aan: de duren staan nu in de tokens van `motion.css`.
- **Later:** zie _De knop van de schakelaar schuift in de langste duur, en de letters gaan mee_ (4 november 2026): de knop van de schakelaar neemt de langste duur, en de letters van de gekozen keuze gaan over van gewone naar dikke letters.
- **Later:** zie _De uitklap van de bronvermelding van Wikipedia gaat zacht open en dicht_.
  "Alleen kleur, doorzichtigheid en transformatie bewegen" kent één uitzondering: de hoogte van die uitklap.
  Hij staat in de groep Verschijnen en verdwijnen en neemt de curve van het pijltje.

## Het label van de balk blijft staan, de rij scrolt, en de vervaging is CSS

- **Datum:** 27 oktober 2026
- **Besluit:** het label "Op deze pagina:" van `Page.Shortcuts` scrolt niet mee.
  De rij scrolt zijwaarts zonder schuifbalk, met een half afgesneden laatste link en een vervaging aan de rand die er alleen is als er iets te scrollen valt.
  Bij 20em of minder loopt de rij om.
- **Waarom:** wie halverwege de rij is, ziet nog steeds wat de rij is.
  Een afgesneden link en een vervaging zeggen dat er meer is, zonder schuifbalk.
  Bij 400% zoom mag de pagina niet zijwaarts scrollen (WCAG 1.4.10), dus daar loopt de rij om.
  20em volgt de lettergrootte van de bezoeker, dus wie grotere tekst heeft, krijgt de omlopende balk eerder dan bij 320 pixels.
- **Hoe:** de vervaging is een `mask-image` met twee lengtes (`--hf-shortcuts-fade-start` en `--hf-shortcuts-fade-end`, geregistreerd met `@property`).
  Een animatie met `animation-timeline: scroll(x self)` verandert ze met de afstand die de rij is gescrold: links komt de vervaging na 4% van de scrollafstand, rechts is ze weg bij 96%.
  Zonder iets om te scrollen is de tijdlijn niet actief, dus er is geen vervaging.
  Een browser zonder `animation-timeline` krijgt een vaste vervaging rechts en ruimte achter de laatste link.
  De animatie volgt het scrollen en heeft geen tijd van zichzelf, dus ze hoort niet bij de tokens van Beweging en valt niet onder "minder beweging": er beweegt niets zolang de bezoeker niet scrolt.
  De overgang van kleur en vulling van een link neemt wel de tokens: de korte duur voor de kleur (Aanwijzen) en de snelle voor de vulling bij indrukken (Ingedrukt en geselecteerd).
  De rij heeft aan alle kanten 5 pixels ruimte, zodat het scrollgebied de focusrand niet afsnijdt.
  De rij snapt ook (`scroll-snap-type: x proximity`, met `scroll-snap-align: start` op elk item en `scroll-padding-inline` gelijk aan de breedte van de vervaging plus de ruimte van de lijst, aan beide kanten): het begin van een link komt tot rust op het begin van de rij.
  Het is `proximity` en niet `mandatory`, zodat de rij alleen snapt als ze bij een link stopt, en een langzame beweging of het toetsenbord niet wordt tegengehouden.
  Een omlopende rij scrolt niet en snapt dus niet.
  Een browser scrolt een link met de focus alleen in beeld als hij bijna onzichtbaar is: een link die half in beeld staat of onder de vervaging, blijft staan, met een focusrand die is afgesneden of vervaagd.
  Daarom heeft de rij een klein onderdeel met JavaScript (`ShortcutsRow`, een `onFocus`): staat de link met de focus niet vrij van de vervaging, dan scrolt de rij hem naar het begin van de rij, achter de vervaging.
  Dat is ook waar de rij snapt, dus het snappen scrolt hem niet terug.
  Het doet dat alleen voor het toetsenbord (`:focus-visible`): bij een druk met een vinger of de muis zou de rij de link onder de vinger weg scrollen, en dan gaat de klik verloren.
  De links zelf werken zonder JavaScript; zonder blijft alleen dit scrollen met het toetsenbord weg.
  De balk blijft aan de bovenkant van het venster plakken als de pagina scrolt (`position: sticky`, onder de bovenrand van een telefoon met een inham), zodat de links bij de hand zijn langs de hele pagina.
  Een omlopende balk plakt niet, want hij is te hoog (bij 320 pixels bijna 200 pixels) en zou een groot deel van een klein venster innemen.
  De pagina houdt bij een link naar een kop ruimte voor de balk (`scroll-padding-block-start`, de hoogte in `--hf-shortcuts-height`), zodat de kop eronder staat en niet erachter.
- **Alternatieven:** het label scrolt mee (de woorden verliezen hun uitleg); een balk die niet blijft plakken (na een stuk scrollen moet je terug naar boven voor de links); een schuifbalk (lelijk, en op een telefoon niet te zien); altijd omlopen op een smal scherm (de balk wordt twee of drie regels hoog); de vervaging met JavaScript (meer code, en het schuift pas na het laden op zijn plek).

## De balk is in donker blauw-900, niet het warme vlak

- **Datum:** 27 oktober 2026
- **Besluit:** in licht heeft de balk het warme vlak (zand) en zijn rand, in donker blauw-900, een trede donkerder dan de header.
  De balk heeft eigen rollen in `colour.css`: `--hf-colour-background-shortcuts`, `--hf-colour-border-shortcuts`, `--hf-colour-text-shortcuts-label`, `--hf-colour-text-shortcuts-link`, `--hf-colour-text-shortcuts-link-hover` en `--hf-colour-background-shortcuts-pressed`.
  De focusrand is de gewone (`--hf-colour-focus`).
- **Waarom:** het warme vlak is in donker blauw-800, net als de header, dus de balk zou daar met de header één vlak lijken.
  Blauw-900 houdt de balk als een aparte strook onder de header.
  De projecteigenaar koos deze variant (B) boven het warme vlak zoals het is (A).
- **Hoe:** het ontwerp rekende op blauw-800; op blauw-900 haalt het label (blauw-200) 10,65:1, een link (blauw-300) 7,9:1, een link onder de muis (blauw-200) 10,65:1, en de focusrand (blauw-300) 7,9:1 op de balk en 5,55:1 op de ingedrukte vulling.
  De ingedrukte vulling is blauw-700 voor 70% over de balk, en een link (blauw-200) haalt daar 7,47:1.
  In licht blijven de waarden van het ontwerp: label 7,61:1, link 7,68:1, link onder de muis 10,22:1, en de focusrand 3,85:1 op de balk en 3,20:1 op de ingedrukte vulling.
  Geen waarde moest veranderen.
  Alle paren staan in de contrasttabellen van Tokens/Kleur.
- **Nadeel:** de gevulde achtergrond van een ingedrukte link haalt geen 3:1 tegen de balk zelf (ongeveer 1,2:1 in licht en in donker).
  Dat is zo in het ontwerp, en het is bewust: de vulling is de reactie op een druk van een vinger en blijft niet staan, dus ze hoeft geen toestand te dragen.
  Wat de link aanwijst, haalt de eis wel: de tekst op de vulling (8,49:1 in licht, 7,47:1 in donker) en de focusrand erop (3,2:1 in licht, 5,55:1 in donker).
- **Alternatieven:** het warme vlak zoals het is, blauw-800 (A); dan lijkt de balk een verlengstuk van de header en is hij gelijk aan de warme kaart, maar hij valt minder op.
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: het warme vlak is in donker nu blauw-700, lichter dan de header, en niet meer gelijk aan blauw-800; de balk blijft blauw-900.

## Een link in de balk is 36 pixels hoog

- **Datum:** 27 oktober 2026
- **Besluit:** een link in de balk is 2,25 rem hoog (36 pixels bij de gewone lettergrootte), met minstens 24 bij 24 pixels voor de kleinste ("Stand" is 62 pixels breed), en dus lager dan de 44 pixels van het menu.
  De balk is 46 pixels hoog plus een rand van 1 pixel.
- **Waarom:** de balk is een tweede rij onder het menu en mag niet te veel ruimte kosten.
  36 pixels haalt WCAG 2.5.8 (24 bij 24) ruim, en de links hebben ruimte boven en onder.
  De hoogte staat in rem, zodat hij met de lettergrootte van de bezoeker meegroeit.
- **Alternatieven:** 44 pixels, zoals het menu; dan is de balk 54 pixels hoog.
- **Later:** sinds 6 december 2026 is een link in een omlopende balk minstens 2,25 rem hoog, en hoger als hij over meer regels loopt (#1791); zie _Met grote tekst breken koppen, de balk Op deze pagina, lange woorden, korte regels en zoekvelden af_.

## Een spelersnaam is één component, met de voornaam gewoon en de achternaam vet

- **Datum:** 27 oktober 2026
- **Besluit:** het designsysteem heeft `PlayerName`.
  De voornaam staat in het gewone gewicht en de achternaam in het zwaardere.
  Volledige namen staan waar een rij één speler is en er ruimte is, alleen de achternaam waar de ruimte krap is, en bij twee gelijke achternamen komt de voornaam erbij.
- **Waarom:** de achternaam is het deel dat je herkent en waarop de zoekpagina zoekt, dus die valt op.
  In een lijst met ruimte maakt de voornaam het verschil tussen twee spelers duidelijk.
  Eén component houdt het gewicht op één plek, in plaats van op de rijkop van elke tabel.
- **Hoe:** het gewicht staat op de delen van de naam zelf, dus in een vette rijkop blijft de voornaam gewoon.
  Voor een schermlezer en voor kopiëren is het één tekst, zonder `strong`.
  De site splitst een speler uit `players` met `splitPlayerName`: de zoekterm is de achternaam als de naam erop eindigt.
  Is de zoekterm geen einde van de naam, zoals een verbetering met de hand, dan staat de hele naam in het gewone gewicht, in plaats van een verkeerde splitsing.
  Een doelpunt zonder speler heeft alleen de naam uit de wedstrijdregel, en is een achternaam.
  De kaart Doelpuntenmakers en de selectie op de zoekpagina tonen de volledige naam, en de lijst staat op achternaam, dan op voornaam.
  In de wedstrijdregel staat de achternaam zoals Wikipedia hem schrijft, met de beginletter van de voornaam erbij (`J. Trenskow`) als twee verschillende spelers in die regel dezelfde naam hebben, en met de hele voornaam als ook die beginletter gelijk is.
  Waar de naam van de media komt, zoals in koppen, veranderen we niets.
- **Alternatieven:** de hele naam vet laten, zoals nu in de kaart; dan valt het deel dat je zoekt niet op.
  Of `strong` om de achternaam; dat zegt een schermlezer iets wat niet nodig is.
  Of de volledige naam overal tonen; dat past niet in de wedstrijdregel op een smal scherm.
- **Later:** sinds 5 november 2026 splitst de site de naam niet meer zelf: `splitPlayerName` is weg, en de voornaam en de achternaam komen uit `persons`; zie _De site telt per persoon en toont de bewaarde naam, en raadt niets_ in `site.md`.
- **Later:** zie _In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam_.
  De achternaam heeft het gewicht van een rijkop (600) in plaats van het zwaardere (700); de voornaam blijft gewoon.
- **Later:** zie _Het rugnummer en een regel achter de naam zijn opties van PlayerName, en ShortPlayer vervalt_ (7 november 2026): `PlayerName` heeft nu ook een rugnummer en een regel achter de naam, en het onderdeel `ShortPlayer`, dat de naam met een rugnummer toonde, is weg.
- **Later:** zie _De volledige naam, behalve op het veld en de vakjes van Fjouwer_ en _Naamgenoten krijgen een beginletter_ in `site.md` (28 november 2026): de doelpuntenregel toont de volledige naam, en `goalsWithInitials` is weg.

## Staafjes en lijn zijn algemene onderdelen, de grafiek van het seizoen zet ze samen

- **Datum:** 27 oktober 2026
- **Besluit:** `BarChart`, `BarChart.Trend` en `MarkRow` zijn algemeen en weten niets van voetbal.
  `FormChart` is de voetbalversie en zet ze samen met hulpfuncties voor punten, tonen en het voortschrijdend gemiddelde.
  De tonen `positive`, `neutral` en `negative` horen bij de groep van de grafieken.
- **Waarom:** de eigenaar wil geleidelijk een samenhangende bibliotheek voor datavisualisatie.
  Een staafje en een lijn komen terug bij doelpunten per wedstrijd en bij andere cijfers, en de kleuren en maten horen dan overal gelijk te zijn.
- **Hoe:** de gedeelde delen staan in `components/chart/` (de tonen, `chart.css` met de kleur en de sterkte van een toon, en `movingAverage` en `monotonePath`).
  `bar-chart/`, `mark-row/` en `form-chart/` hebben elk hun eigen map, naast `donut-chart/`.
  De lijn krijgt de schaal van de grafiek van `BarChart`, die haar `max` doorgeeft aan een `BarChart.Trend` die als kind staat.
  Een context kan niet, omdat de onderdelen servercomponenten blijven.
- **Alternatieven:** één `FormChart` met alles erin (sneller, maar de volgende grafiek begint opnieuw).
  Of de onderdelen eerst en `FormChart` later, wat de onderdelen alleen met losse verhalen test.
- **Later:** zie _`FormTimeline` zet uitslagen op een as van jaren, met `BarChart` en eigen labels_ (4 november 2026).
  `form-timeline/` staat naast `form-chart/`, en `BarChart` kent nu `axis.labels`.

## Een verlies is een streepje van 0,25 rem, geen lege plek

- **Datum:** 27 oktober 2026
- **Besluit:** een verlies is een rood streepje van 0,25 rem op de grond.
  Een plek die nog niet gespeeld is, is leeg (alleen de grond).
- **Waarom:** een staafje van echt 0 hoog lijkt op een wedstrijd die nog niet gespeeld is.
  Zonder kleur is een verlies een klein blok en een lege plek alleen de lijn.
- **Alternatieven:** niets tekenen bij een verlies (lijkt op een lege plek).
  Of een streepje onder de grond (leest als een negatief getal).

## De lijn is het gemiddelde over de laatste 5 wedstrijden, als vloeiende kromme

- **Datum:** 27 oktober 2026
- **Besluit:** de lijn laat het gemiddelde aantal punten per wedstrijd over de laatste 5 zien, van wedstrijd 5 af.
  Hij is een monotone kubische kromme: vloeiend, nooit onder 0 of boven het maximum en vlak tussen gelijke waarden.
  De groottes van het venster (3, 5, 8) liggen in het canvas ter vergelijking.
- **Waarom:** 5 is het aantal letters in de vorm, wie beide bekijkt, denkt in vijven.
  Korter springt tussen 0 en 3, langer is rustig maar laat.
  Een vloeiende lijn is rustiger dan rechte stukken.
  Een gemiddelde sinds het begin wordt steeds trager en een lopend totaal stijgt altijd.
- **Alternatieven:** rechte stukken (de eerste versie; schokkerig).
  Een gemiddelde sinds wedstrijd 1.
  Een lopend totaal aan punten (niet op de schaal van de staafjes).
- **Later:** zie _`BarChart` is standaard 4 rem hoog, en de lijn begint bij de eerste wedstrijd_ (4 november 2026).
  De lijn begint bij de eerste wedstrijd en middelt over hoogstens 5, in plaats van van wedstrijd 5 af.

## De lijn is licht met een rand in de kleur van de kaart in donker, en donker met een witte rand in licht

- **Datum:** 27 oktober 2026
- **Besluit:** de lijn is 2 pixels, met een rand van 5 pixels.
  In licht is de lijn donker (blue-900) met een witte rand.
  In donker is hij licht (blue-50) met een rand in de kleur van de kaart (blue-800 op de warme kaart).
  Twee nieuwe rollen: `--hf-colour-chart-line` en `--hf-colour-chart-line-edge`.
  De lijn tegen een gelijkspelstaafje haalt in donker 1,92:1.
  De rand ertussen haalt 4,02 tot 5,94:1 en draagt de scheiding, zoals de rand van de taartgrafiek zijn stukken scheidt.
  De sterkte van de staafjes (70% en 80%) blijft.
- **Waarom:** een lichte lijn zonder rand haalt in donker 1,99:1 tegen een gelijkspelstaafje.
  Een donkere lijn in donker valt weg.
  Zwakkere staafjes in donker (50 tot 65%) zouden afwijken van de tabelbalk en de taartgrafiek.
- **Alternatieven:** een vaste rand van blue-950 (lijkt op een schaduw).
  Geen rand (faalt tegen een gelijkspel).
  Een rand die altijd de kleur van de kaart volgt, wat vraagt dat `Card` zijn kleur in een eigenschap zet.
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: de rand is in donker nu blauw-700, de kleur van het warme vlak, en haalt 4,25:1 of meer tegen de staafjes van een gelijkspel.

## Een winst en een verlies op 70%, een gelijkspel op 80%

- **Datum:** 27 oktober 2026
- **Besluit:** de staafjes gebruiken de kleur van de uitslag op 70% (winst en verlies) en 80% (gelijkspel).
  De letters en de tekst gebruiken de volle kleur.
- **Waarom:** 70% is de sterkte van de tabelbalk en van het zwakste stuk van de taartgrafiek.
  Het grijs van een gelijkspel haalt op de warme kaart op 70% maar 2,93:1 en op 80% 3,51:1.
- **Later:** zie _Een balk die een aantal toont is groen_: ook een balk die een aantal telt, heeft deze sterkte en kleur.
- **Alternatieven:** overal 70% (het gelijkspel haalt dan 3:1 niet).
  Overal 80% (de grafiek valt uit de familie).
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: een verlies neemt in donker 75% van zijn kleur, want 70% haalt op het warme vlak 2,93:1.

## De vorm staat als tekst boven de grafiek, zonder koppeling met de staafjes

- **Datum:** 27 oktober 2026
- **Besluit:** boven de grafiek staat "Vorm" met de laatste vijf uitslagen als letters, het oudste links.
  Er staat geen haak onder de laatste vijf staafjes en er staan geen letters onder de staafjes.
- **Waarom:** de eigenaar zei dat bezoekers de haak niet zouden begrijpen.
  De letters zijn de bekende afkorting en de grafiek legt de rest uit.
- **Alternatieven:** een haak onder de laatste vijf staafjes.
  Letters onder elk staafje (zwaar op een smalle kaart).

## De footer zegt waar de site over gaat, met het motto eronder

- **Datum:** 27 oktober 2026
- **Besluit:** de footer van de Fansite en die van het Forum hebben dezelfde opzet: een eerste regel die zegt waar je op die plek voor komt, met "over onze club", en daaronder hetzelfde motto, "Voor supporters door supporters.", als eigen zin.
  De Fansite zegt "Alles over onze club op één plek." en het Forum "Praat mee over onze club."
  De beschrijving voor zoekresultaten is één zin met een gedachtestreepje: "Alles over sc Heerenveen op één plek – voor supporters door supporters."
  Daar staat "sc Heerenveen" in plaats van "onze club", omdat wie het resultaat leest nog niet weet van wie "onze" is.
  De beschrijving van de app in `manifest.ts` is dezelfde zin zonder het motto.
  Dit vervangt _De footer zegt wat je op de site vindt_ (22 oktober 2026).
- **Waarom:** "Alle koppen en links" past niet meer nu er ook wedstrijdgegevens, statistieken en spelletjes komen.
  De Fansite en het Forum delen het logo en het motto.
  De eerste regel zegt per plek waarvoor je er bent: lezen op de site, praten op het Forum.
  Het motto op een eigen regel blijft herkenbaar, ook als de eerste regel later weer verandert.
- **Alternatieven:** één zin met een streepje of een komma in de footer; dan staat het motto niet meer op zichzelf en hangt de regelafbreking af van de breedte van het scherm.
  Alleen het motto; dat zegt niet wat je er vindt.
  Een lijst van wat er te vinden is; die veroudert.
  "Sinds 1997 …"; dat botst met de beslissing van 22 oktober 2026 dat "sinds 1997" alleen in het logo staat.
  Een regel uit een supporterslied; de rechten, en sommige regels zijn van de club of van een andere club.
- **Later:** zie _"Sinds 1997" staat achter het motto in de footer, niet meer in het logo_ (30 november 2026): de tweede regel van de Fansite is "Voor fans door fans, sinds 1997.", die van het Forum krijgt geen jaar.
  Het bezwaar tegen "Sinds 1997" in de footer geldt niet meer, omdat het jaar niet meer in het logo staat.

## Een knop naar boven in de footer, alleen op lange pagina's, en alleen met CSS

- **Datum:** 27 oktober 2026
- **Besluit:** de footer heeft een ronde knop "Naar boven", in de stijl van de themaknop, die er alleen is als de pagina meer dan twee vensterhoogtes hoog is.
  Dat is dezelfde regel als: de pagina kan meer dan één vensterhoogte scrollen.
  Het is CSS (een scroll-gestuurde animatie op `visibility`), zonder JavaScript, en een browser zonder die functie toont de knop altijd.
  De knop staat rechts in de footer en als laatste in de code, zodat het toetsenbord hem bereikt nadat de pagina naar beneden is gescrold.
- **Waarom:** de footer is waar je naartoe komt na een lange pagina, en daar wil je terug naar boven.
  De knop is er alleen als dat nuttig is, dus niet op een korte pagina waar hij niets doet.
  Een scroll-gestuurde animatie heeft geen script, geen flits bij het laden en volgt het formaat van het venster.
  `visibility: hidden` houdt hem uit de Tab-volgorde en weg bij een schermlezer.
- **Alternatieven:** JavaScript meet de hoogte van de pagina (meer code en een flits voor het script draait).
  De knop altijd tonen (ook waar hij niets doet).
  Een knop die vastzit aan een hoek van het scherm (kan over de inhoud en de balken van de browser liggen).

## De knop naar boven is `Page.TopLink`, een link naar `#top`

- **Datum:** 28 oktober 2026
- **Besluit:** het onderdeel heet `Page.TopLink` en is een gewone `a` met `href="#top"`.
  De prop `label` is verplicht en is de naam voor schermlezers ("Naar boven"); er is geen zichtbare tekst.
  Het adres kan niet worden veranderd, want de knop is er om naar de bovenkant van het document te gaan.
  Het pictogram is een nieuwe pijl omhoog (`arrow-up`) in `Icon`, met dezelfde lijn als de andere pijlen.
  Het onderdeel heeft geen status en blijft daarom een servercomponent.
- **Waarom:** het is een eigenschap van `Page`, net als `Page.Footer` waar het in staat.
  "Link" en niet "button", want de knop navigeert en is een `a`.
  `#top` is de bovenkant van het document, ook als er geen element met dat id is, dus de pagina hoeft geen anker te dragen.
  Een schermlezer hoort "Naar boven, link", zoals bij elke andere link.
  Het werkt zonder JavaScript.
  De Next.js-router onderschept een gewone `a` met een anker niet.
  Het vloeiende scrollen van `root.css` blijft dus gelden, en "minder beweging" ook.
- **Alternatieven:** `Page.TopButton` (het is geen knop); een anker op `.hf-page` met een eigen id (een extra id dat elke pagina moet dragen); `window.scrollTo` in een klik (JavaScript, en dan werkt het niet zonder).

## De knop naar boven toont zich na één `svh`, met een scroll-gestuurde animatie die in `@supports` staat

- **Datum:** 28 oktober 2026
- **Besluit:** de animatie loopt op de scrollpositie van het document (`animation-timeline: scroll(root block)`) en heeft een bereik van `100svh` tot `calc(100svh + 1px)`.
  De sleutelbeelden zetten `visibility` van `hidden` naar `visible`, met `animation-fill-mode: both`.
  Dat is dus verborgen tot en met precies één vensterhoogte scrollen en zichtbaar zodra de pagina verder is.
  Een pagina die niet verder kan scrollen dan één vensterhoogte, haalt die grens nooit.
  De animatie staat in `@supports (animation-timeline: scroll()) and (animation-range: 1px 2px)`.
  Buiten dat blok is de knop zichtbaar, dus een browser zonder die functies toont hem altijd.
  De animatie heeft geen duur en geen overgang, dus "minder beweging" hoeft niets te stoppen.
- **Waarom:** `svh` is de hoogte van het venster als de balken van de browser op een telefoon zichtbaar zijn.
  Hij blijft gelijk tijdens het scrollen, dus de knop verspringt niet.
  `dvh` volgt de balken, waardoor de grens beweegt terwijl je scrolt.
  `lvh` is het grote venster zonder balken, waardoor een bezoeker verder moet scrollen dan hij zag.
  Het bereik van 1 pixel maakt van de animatie een omslag op één punt.
  De knop zit in de footer, onderaan de pagina, en daar is de scrollpositie het maximum.
  Hij is dus zichtbaar precies als dat maximum groter is dan één vensterhoogte, dus als de pagina hoger is dan twee vensterhoogtes.
  De animatie staat in `@supports`, omdat `animation-timeline` en `animation-range` nog niet breed beschikbaar zijn.
  De stylelint-regel `use-baseline` eist dat.
  Het issue vroeg om een terugval met `@supports not`.
  Dit is hetzelfde gedrag, omgekeerd opgeschreven: de terugval is de standaard, en alleen een browser die de functies kent, verbergt de knop.
- **Alternatieven:** `dvh` of `lvh` (zie hierboven); een animatie in tijd die door JavaScript wordt gestart; `opacity` in plaats van `visibility` (de knop blijft dan bereikbaar met Tab en wordt voorgelezen).

## De knop naar boven heeft de kleuren van links in de footer en een eigen kolom in het raster

- **Datum:** 28 oktober 2026
- **Besluit:** het pictogram heeft in rust de kleur van een link (`--hf-colour-text-link`) en onder de muis, ingedrukt en bij focus die van een link onder de muis (`--hf-colour-text-link-hover`).
  De rand (55%) en de vulling (14%) zijn tinten van de kleur van het pictogram, met `color-mix()` op `currentcolor`, zoals bij de themaknop.
  Er komt geen nieuwe kleurrol bij.
  De knop is rond, 44 pixels, met een pictogram van 26 pixels, en heeft dezelfde lijn en toestanden als de themaknop.
  In geforceerde kleuren is de rand `LinkText`, en bij het afdrukken is de knop er niet.
  Heeft de footer een `Page.TopLink`, dan krijgt hij een kolom voor de knop.
  Op een smal scherm staat de knop rechts, op hoogte van de twee regels tekst, en de links eronder.
  Vanaf 40rem staat hij in een derde kolom rechts van de links.
  De links worden gevonden met hun klasse (`.hf-navigation`) en niet meer als laatste kind.
  De zinnen breken pas af onder 22,25rem in plaats van 19,5rem, want naast de knop is minder plaats.
- **Waarom:** de footer is een ander vlak dan de header, dus de kleuren van de themaknop (voor het blauw van de header) passen er niet.
  De rollen van links in de footer halen er al 4,5:1.
  Het pictogram haalt 6,57:1 in rust en 6,66:1 onder de muis met de vulling.
  Dat geldt in licht en in donker, ook op de strepen, gerekend met de tokens van de strepen.
  Een rand en vulling uit `currentcolor` volgen de toestand zonder extra rollen.
  14,1rem tekst, 0,5rem ruimte, 2,75rem knop en 2rem marge is 19,35rem; met de tekstafstand van WCAG 1.4.12 is de tekst 17rem breed en komt het op 22,25rem.
  Onder die breedte mogen de zinnen weer afbreken, zodat ze niet onder de knop lopen en de pagina niet zijwaarts scrolt.
  De knop is het laatste kind van de footer, dus een toetsenbordgebruiker komt hem tegen na de andere links.
  Op een smal scherm staat hij boven de links, dus de volgorde van het toetsenbord en die van het scherm verschillen.
  Dat mag, want WCAG 2.4.3 vraagt een betekenisvolle volgorde en geen gelijke.
  De knop hoort bij het eind van de pagina, dus bij de laatste plek in de volgorde.
  De knop ligt over de strepen: de kinderen van de footer zijn gepositioneerd en liggen daarom boven het deel van de strepen over de footer.
- **Alternatieven:** de kleuren van de themaknop (die zijn gemaakt voor het donkerblauw van de header); nieuwe rollen voor rand en vulling in de footer (meer tokens voor dezelfde tinten); de knop in een hoek van de footer met `position: absolute` (hij schuift dan over de tekst of de links); de knop vóór het menu in de code (de volgorde van het toetsenbord volgt dan het scherm, maar de bezoeker die onderaan komt, tabt eerst door de knop).
- **Later:** zie _De zinnen van de footer breken onder 40rem af waar ze niet passen_ (23 december 2026, #2493): de grenzen 19,5rem en 22,25rem zijn weg.

## Eén stel regels voor het gewicht van letters, met tokens die een bedoeling uitdrukken

- **Datum:** 28 oktober 2026
- **Besluit:** het gewicht van letters volgt vier regels: nadruk is 700, rangorde gebruikt eerst maat, kleur en lettertype, de huidige plek in een balk is 200 zwaarder dan de rest, en gewicht beweegt niet bij aanraken.
  Componenten gebruiken alleen tokens voor het gewicht, en een test weigert een kaal getal.
  De tokens noemen de bedoeling en mogen dezelfde waarde hebben.
  De nieuwskop blijft op 500.
  Het gewicht van de huidige plek geldt ook voor de balk "Op deze pagina" (700 tegen 500), en voor de huidige pagina in het submenu en in het menu in de footer (600 tegen 400).
- **Waarom:** er was geen regel, dus elke nieuwe plek koos een getal: 23 van de 53 regels waren een kaal getal.
  De regel van 200 verschil volgt uit de metingen: een stap van 100 is op 16 pixels nauwelijks te zien.
  Tokens met een bedoeling maken duidelijk waarom een waarde gekozen is, en een test voorkomt dat de getallen weer uit elkaar lopen.
  De nieuwskop is de regel waarvoor mensen komen, dus iets meer gewicht helpt bij het scannen.
- **Hoe:** `tokens/typography.css` heeft `--hf-figure-font-weight` (700), `--hf-name-font-weight` (600) en de paren `--hf-menu-…`, `--hf-submenu-…` en `--hf-anchor-…`, elk met een huidige plek.
  `--hf-headline-font-weight` is 500.
  Geen token voegt een nieuw gewicht toe; ongeveer 25 regels kregen een token met dezelfde waarde.
  `weight-css.test.ts` leest de CSS van alle componenten en faalt bij een kaal getal bij `font-weight`, zoals `motion-css.test.ts` dat voor tijden doet.
  `fonts.css`, de definities van de tokens en de CSS van de documentatie vallen erbuiten.
  De zichtbare wijzigingen zijn: de huidige link van de balk "Op deze pagina" (500 naar 700), de huidige pagina in het submenu en in het menu in de footer (700 naar 600), `legend` en `dt` (700 naar 600), "Uitgesteld" (600 naar 700) en de foutmelding bij een veld (500 naar 700).
  De huidige link van de balk "Op deze pagina" wisselt van gewicht terwijl de bezoeker scrolt, zonder overgang.
  De regels staan op de pagina Typografie in Storybook, onder "Afspraken".
- **Alternatieven:** alleen de regels opschrijven, zonder tokens (goedkoper, maar de getallen lopen weer uit elkaar).
  Tokens naar waarde noemen, zoals `--hf-weight-600` (zeggen niet waarvoor).
  De huidige plek in de balk "Op deze pagina" laten zoals hij is (de regel zou dan een uitzondering hebben).
  Het gewicht van de huidige link verbergen met een onzichtbare dikke kopie, zodat de rij niet verspringt (extra opmaak bij elke link, en de site laadt bij elke klik toch een nieuwe pagina).
- **Later:** vervangt delen van vier eerdere besluiten; zie de **Later:**-regels bij _Voorlopig heeft de kop van een nieuwsregel de maat van gewone tekst en gewicht 500_, _Het hoofdmenu is 16 tot 18 pixels en wordt vetter, de huidige pagina nog vetter_, _De balk met links naar de kaarten volgt de pagina_ en _Het hoofdmenu en het submenu zijn één `nav` tussen de `header` en de `main`, met een geneste lijst_.
- **Later:** zie _In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam_.
  Nadruk (700) blijft de regel, maar in een tabel is hij alleen nog voor het kerngetal en de rij met het totaal; koppen en rijkoppen zijn 600.
- **Later:** op 9 november 2026 is het menu in de header lichter: `--hf-menu-font-weight` 500 en `--hf-menu-current-font-weight` 700, nog steeds 200 verschil (zie _Koppen op gewicht 700, een steilere schaal en een lichter menu_).
- **Later:** zie _Een kleine titel bij een grafiek of formulier is halfvet_: ook de titel van een `DonutChart` en een `MarkRow` en de legenda van `ScoreGrid`, `PickList` en `RatingScale` zijn nu 600.

## De acht voorlopige kleuren blijven en heten niet meer voorlopig

- **Datum:** 29 oktober 2026
- **Besluit:** de kleuren die in Storybook _voorlopig_ heetten, blijven zoals ze zijn.
  Het label en de code ervoor zijn weg uit `ColourDocs.tsx`, `tokens.ts`, `docs.css` en `colour.mdx`.
  De tabel met contrast in Storybook meet nu ook de rand van een invoerveld op de drie andere vlakken en de gevulde knop, ook onder de muis, op een vlak en op de pagina.
  Verhalen in licht en donker laten de kleuren zien: de knop onder de muis, de toestanden van een link, een tabel met zebrarijen en een rij onder de muis, een invoerveld, en de kop van een nieuwsbericht en de titel van een discussie, bezocht en onder de muis.
  Lopende tekst haalt AAA (7:1), andere tekst AA (4,5:1) en wat je moet kunnen zien 3:1.
  Het contrast is nagemeten op alle vlakken waar de kleur voorkomt, in licht en donker:
  - knop in donker (blauw-300): de tekst erop (blauw-950) haalt 9,13:1, en de knop haalt 7,90:1 op een vlak en 9,13:1 op de pagina;
  - knop onder de muis: wit op blauw-900 haalt 15,75:1 in licht, en blauw-950 op blauw-200 haalt 12,30:1 in donker;
  - rij onder de muis in donker (blauw-950): lopende tekst haalt 17,17:1, een link 9,13:1;
  - zebrarijen in donker (blauw-950): lopende tekst haalt 17,17:1, secundaire tekst en een positie 12,30:1;
  - link onder de muis in donker (blauw-200): 10,64:1 op een vlak en 8,38:1 op een sterk of warm vlak;
  - bezochte link: grijs-600 in licht haalt 5,30:1 tot 6,44:1 en grijs-400 in donker 4,89:1 tot 7,18:1, op elk vlak waar een kop of titel staat;
  - rand van een invoerveld: grijs-500 in licht haalt 3,46:1 tot 4,20:1 en blauw-400 in donker 4,16:1 tot 6,10:1, op de pagina en de vier vlakken.
- **Waarom:** elke kleur haalt zijn eis, dus er is geen reden om hem te veranderen.
  Zo blijft wat bezoekers zien gelijk.
- **Nadeel:** in licht en in donker zijn de rij onder de muis en de zebrarij dezelfde kleur, en geen tabel of component gebruikt ze nog.
  Een zebrarij verandert dus niet onder de muis.
  Wie zebrarijen gaat bouwen, besluit dan of ze een eigen kleur krijgen.
- **Alternatieven:** per kleur een andere stap uit de reeks.
  Elke kleur haalt zijn eis, dus daar was geen reden voor.
- **Later:** vervangt _Voorlopige kleurtokens_ (20 oktober 2026): de waarden zijn vastgelegd.
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: de bezochte link is in donker nu grijs-300 (was grijs-400), want grijs-400 haalt op het warme vlak maar 3,68:1.

## De tweede kolom begint bij 52 rem, voor alle pagina's met een zijbalk

- **Datum:** 29 oktober 2026
- **Besluit:** `Page.Body` heeft twee kolommen vanaf 52 rem (832 pixels) in plaats van 56 rem, voor een gewone en een brede zijbalk.
  De balk "Op deze pagina:" verdwijnt op dezelfde grens.
  De grens is een breedte in rem, geen oriëntatie of hoogte.
- **Waarom:** de kolommen passen al vanaf 52 rem (24 + 24 + 2 rem voor de sporen en 2 rem voor de marges), en de grens van 56 rem liet de meeste telefoons in liggende stand in één kolom: 844 tot 874 pixels voor de meeste modellen, 896 en meer alleen voor de grootste.
  Eén grens voor alle pagina's houdt de site voorspelbaar, en de balk en de kolommen wisselen op hetzelfde moment.
  Een breedte in rem zorgt dat inzoomen en tekstvergroting op een liggend scherm weer één kolom geven (WCAG 1.4.10).
- **Hoe:** het getal staat als `52rem` in `page.css` (drie keer, in de media queries van de sporen en van de gebieden), in `shortcuts.css` (de balk en de ruimte voor het scrollen) en in `barWidths` in `followPage.ts`.
  Een media query kan geen custom property gebruiken, dus `page-css.test.ts`, `shortcuts-css.test.ts`, `followPage.test.ts` en de e2e-test van de balk (op 831 en 832 pixels) controleren dat ze gelijk blijven.
  De sporen krimpen van 66 rem tot 52 rem: bij 52 rem is er 48 rem voor de sporen (50 rem na de marges, minus 2 rem ertussen).
  De marge is zo breed als de inkeping van het apparaat (`env(safe-area-inset-left)` en `env(safe-area-inset-right)`), en een media query kan die niet lezen.
  Een telefoon in liggende stand heeft er 47 tot 62 pixels (tot 3,875 rem) aan elke kant, dus bij 52 rem blijft 42,25 rem voor de sporen.
  Een gewone zijbalk heeft minstens 24 + 16 rem nodig, en past.
  Een brede zijbalk had 24 + 24 rem nodig en paste niet: op 844 pixels met een inkeping van 47 pixels liep het raster 50 pixels over.
  De sporen van een brede zijbalk krimpen daarom tot 20 rem in plaats van 24 rem, 40 rem samen.
  De reviewer vond dit, want Chromium heeft geen inkeping en de meting zag het niet.
  Met een nagebootste inkeping (47 pixels op 844 en 852, 62 pixels op 874 en meer, en 62 pixels op 832 als slechtste geval) zijn de sporen 338 tot 400 pixels breed, en loopt in licht en donker op `/wedstrijden`, de homepage, `/podcasts` en `/bronnen` niets over.
  Alle andere vermeldingen van 56 rem in dit bestand, in de beslissingen over de kolommen, de balk en `/wedstrijden`, zijn nu 52 rem; de **Later:**-regels staan bij de drie beslissingen die de kolommen vastleggen.
- **Alternatieven:** 44 rem voor een gewone zijbalk en 52 rem voor een brede (benut elke indeling, maar twee grenzen om gelijk te houden).
  Een lagere grens met smallere kolommen van 18 tot 20 rem (knijpt tabellen en kaarten).
  Voor de brede zijbalk een hogere grens dan 52 rem (laat precies de telefoons in één kolom waarvoor het issue is, en de balk en de kolommen wisselen dan op twee plaatsen).
  Een grens op oriëntatie of hoogte (laat zoom en tekstvergroting op een liggend scherm twee kolommen houden, en breekt het herschikken).
- **Later:** zie _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ en _De oude opbouw van een pagina is weg_ (#1182): `Page.Sidebar`, het raster met kolommen in `Page.Body` en de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky` bestaan niet meer.
  De kolommen zijn de verdelingen uit `layout.css`, en 52 rem blijft de grens.
- **Later:** zie _De pagina heeft twee kolommen vanaf 52 rem breed én 32 rem hoog, anders één_ (19 november 2026): de grens is niet meer alleen een breedte, ook een liggende telefoon krijgt één kolom.
  Het getal staat in `page.css` twee keer, niet drie.

## Een keuzelijst krijgt de opmaak van de site met `appearance: base-select`, binnen `@supports`, te beginnen bij de seizoenskiezer

- **Datum:** 30 oktober 2026
- **Besluit:** `Select` heeft een klasse `hf-select-styled` (in `select.css`) die de gesloten en de open lijst opmaakt met `appearance: base-select`.
  Alles staat binnen `@supports (appearance: base-select)`; een browser die het niet kent, houdt zijn eigen lijst (zie _Functies die nog niet zover zijn: `@supports`, of een tijdelijke uitzondering_).
  Alleen de `SeasonPicker` vraagt de klasse aan.
  De andere keuzelijsten (het contactformulier, `base/forms.css`, `Field`) volgen in een eigen issue als dit goed blijkt.
  - Het pijltje is `::picker-icon`, dus het pijltje van de browser zelf.
    De lijst heeft 0,75 rem opvulling aan het einde en 0,5 rem tussen de tekst en het pijltje, en het pijltje draait als de lijst open is.
  - De open lijst (`::picker(select)`) is een vlak met de rand en de hoek van het veld, en opties van minstens 2,75 rem hoog.
  - Een optie onder de muis heeft een tint en een dunne lijn.
    Een optie waar het toetsenbord staat, heeft een tint en de focusring van de site.
    De gekozen optie heeft een blauwe tint, een vinkje (`::checkmark`) en een zwaarder gewicht, dus kleur staat er niet alleen.
  - Alle kleuren zijn tokens, in licht en donker.
  - De regels van `plugin/use-baseline` staan uit rond dat blok, met de reden erbij.
    Zodra Baseline de functie 'widely available' noemt, meldt Stylelint de uitzondering als overbodig (`reportNeedlessDisables`) en gaan de uitzondering en de `@supports` weg.
- **Waarom:** het pijltje van een gewone `select` zit tegen de rand en is met opvulling niet te verschuiven.
  Een eigen pijltje als achtergrond (een verloop) is geprobeerd en door de projecteigenaar afgewezen.
  `::picker-icon` is het pijltje zelf, dus het blijft staan in gedwongen kleuren.
  Het toetsenbord werkt zoals in _Het toetsenbord kiest een seizoen met de pijltjes en bevestigt met Enter_: de e2e-test van de kiezer slaagt in Chromium 156 en WebKit 27.2, en de lijst blijft een `select` met dezelfde gebeurtenissen.
  Gedwongen kleuren (in Chromium nagebootst) en 400% zoom (320 × 256 pixels, vier seizoenen) zijn bekeken: het pijltje, de rand en het vinkje staan er, en de lijst past.
- **Nadeel:** het pijltje heeft per browser een andere vorm (een driehoek in Chromium, een punthaak in WebKit).
  De gesloten lijst is ongeveer 10 pixels breder dan de gewone, en de kiezer past naast de kop tot 320 pixels.
  Firefox is niet gecontroleerd, omdat Playwright hier alleen Chromium en WebKit heeft; zonder `base-select` houdt hij de lijst die hij heeft.
  De e2e-tests draaien alleen in Chromium.
  Met de hand draaide hetzelfde bestand in WebKit: alles slaagde, behalve de test die met Tab naar de knop "Toon" gaat, want WebKit op een Mac tabt niet naar een knop, ook niet op een lege pagina.
- **Alternatieven:** een eigen pijltje als achtergrond van de `select` (door de projecteigenaar afgewezen, en het verdwijnt in gedwongen kleuren).
  Een eigen keuzelijst van `div`'s (staat buiten dit issue, en het toetsenbord en de schermlezer moeten dan allemaal opnieuw).
  Alle keuzelijsten in één keer opmaken (raakt het contactformulier en `Field`, en de seizoenskiezer is de enige met een e2e-test voor het toetsenbord).
- **Later:** zie _Het menu van een keuzelijst met de opmaak van de site blijft binnen het scherm_, want 400% zoom was alleen met vier seizoenen bekeken.
  De rest blijft gelden.

## Ruimte komt uit vijf stappen, met gemiddeld als vaste keuze

- **Datum:** 31 oktober 2026
- **Besluit:** het designsysteem heeft vijf stappen voor de ruimte tussen dingen: `--hf-space-xs`, `--hf-space-s`, `--hf-space-m`, `--hf-space-l` en `--hf-space-xl`, in `tokens/space.css`.
  Gemiddeld (`m`) is de vaste keuze: twijfel je, neem hem.
  De CSS van een onderdeel gebruikt voor `padding`, `margin` en `gap` alleen die tokens, `0`, `auto` of `inherit`.
  Een optische correctie is geen ruimte en blijft een getal: 0,125 rem tussen twee kleine knoppen die bij elkaar horen.
  De betekenis van de stappen:
  - `xs` is het kleinste: een rand die net niet raakt, of twee dingen die bij elkaar horen.
  - `s` staat tussen tekst en iets anders kleins, zoals een pictogram of een label.
  - `m` staat tussen twee gelijke of vergelijkbare kleine onderdelen, en is de vaste keuze.
  - `l` zit tussen gemiddeld en het raster.
  - `xl` is de ruimte in het raster van de pagina, en het maximum: niets in een onderdeel is groter.
    Alleen de maten van de pagina zelf gaan erboven, zoals de ruimte onder de kolommen (tweemaal `xl`).
- **Waarom:** in 43 CSS-bestanden stonden 266 regels met `padding`, `margin` of `gap`, elk met een eigen getal: 0,5 rem (41 keer), 1 rem (35), 0,75 rem (23), 1,5 rem (22), 0,25 rem (17), 2 rem (8), 1,25 rem (6) en een paar losse waarden.
  Een kleine reeks met één vaste keuze maakt kiezen goedkoop, laat onderdelen op elkaar lijken en maakt een andere maat een wijziging op één plek.
  De stap volgt de betekenis en niet de dichtstbijzijnde waarde, zodat 0,75 rem niet willekeurig naar boven of naar beneden valt.
- **Hoe:** de stappen zijn 0,25, 0,5, 1, 1,5 en 2 rem, in de laag `hf.tokens`.
  `tokens/space-css.test.ts` leest de CSS van alle onderdelen en faalt op een getal in rem voor `padding`, `margin`, `gap` of een custom property met een van die woorden (of `space` of `gutter`) in de naam, zoals `weight-css.test.ts` dat voor gewichten doet.
  De bestanden die nog een getal hebben staan op een lijst in de test, een bestand per regel, en de test faalt ook op een bestand dat op de lijst staat en geen getal meer heeft.
  Zo kan de lijst alleen korter worden, en #480 en #481 halen er elk hun bestanden af.
  Dit besluit zet `tokens/layout.css`, `page.css`, `shortcuts.css`, `top-link.css` en `card.css` om, en in `card-share.css` de binnenruimte van het exemplaar van de kaart, omdat die gelijk moet zijn aan die van de kaart.
  Het hoofdstuk Ruimte in Storybook (Tokens/Ruimte) toont de stappen en zegt wanneer je welke kiest.
  De stijlen in stories en de ruimte van de pagina's van de site vallen erbuiten.
  Pixels voor de ruimte van een focusrand (5 px bij de snelkoppelingen) blijven staan: die horen bij de dikte van de rand.
- **Gevolg:** niets verschuift met meer dan 0,25 rem.
  Dit verschuift wel, per plek:
  - de ruimte naast het woordmerk is 0,5 rem in plaats van 0,75 rem, dus het schild hangt vanaf 74 rem buiten de kolom (was 74,5 rem);
  - de ruimte boven het logo in de header is 1 rem in plaats van 0,75 rem;
  - een snelkoppeling heeft 0,5 rem aan beide kanten in plaats van 0,625 rem;
  - de binnenruimte van een kaart is 1 rem rondom op een smal scherm (was 1 en 1,25 rem) en 1,5 rem rondom op een breed scherm (was 1,5 en 1,75 rem), en de ruimte voor het pijltje van een kop volgt de binnenruimte;
  - de ruimte tussen de kop van een kaart en een lijst is 1,5 rem in plaats van 1,25 rem;
  - een kop met een knop voor een afbeelding laat 2,5 rem vrij in plaats van 2,75 rem.
- **Alternatieven:** meer stappen, zoals acht of negen (meer keuze, en geen vaste keuze meer).
  Tokens naar waarde noemen, zoals `--hf-space-8` (zeggen niet waarvoor).
  Elke waarde naar de dichtstbijzijnde stap ronden (0,75 rem is dan 0,5 of 1 rem zonder reden).
  Alle onderdelen in één pull request omzetten (te groot om te reviewen; het is nu in drie issues verdeeld).
- **Later:** de omzetting is klaar: #480 en #481 hebben alle bestanden omgezet, de lijst in de test is weg en de test bewaakt ook de CSS van de documentatie, `docs/docs.css`.
  De ruimte onder de menubalk van de navigatie, een eigen maat van 7 pixels, is nu ook `s` (1 pixel meer), en haar custom property heet nu `--hf-navigation-space-end`, zodat de test hem bewaakt.
- **Later:** onder een kop en onder een grote bouwsteen staat sinds 31 oktober 2026 `--hf-space-l` en niet meer `s` of `m`; zie _Onder koppen en onder grote bouwstenen staat de grote ruimte_.
  De stappen en de keuze voor `m` blijven zoals ze zijn.

## Onder koppen en onder grote bouwstenen staat de grote ruimte

- **Datum:** 31 oktober 2026
- **Besluit:** onder elke kop staat `--hf-space-l` (1,5 rem), en onder een tabel met getallen en onder een grafiek ook, als er iets op volgt (#513).
  Daaronder vallen de koppen `h1` tot en met `h6`, ook met de stijl van een andere kop, en de ruwe `table`, `StandingsTable`, `TopScorersTable`, `DataTable`, `BarChart`, `DonutChart.Group` en `FormChart`.
  Staat zo'n kop of bouwsteen als laatste in zijn cel, dan komt er geen ruimte onder: de kaart of de kolom haalt hem weg, zodat de ruimte tussen twee cellen niet groter wordt.
  Kleinere bouwstenen, zoals een alinea, een lijst, een formulierveld en een knop, houden `m` of `s`, en de ruimte tussen kaarten en kolommen blijft `xl`.
- **Waarom:** de projecteigenaar wilde meer lucht onder koppen en onder een tabel met cijfers.
  De grote stap is de grootste die een onderdeel mag hebben: de extra grote is de ruimte van het raster tussen kaarten en kolommen, en die blijft het maximum.
- **Hoe:** één regel voor alle koppen in `heading.css`, en één regel voor elke tabel in `base/table.css`.
  `bar.css` doet hetzelfde voor de tabel van de stand en van de doelpuntenmakers, en laat de ruimte weg als er geen legenda op volgt.
  De ruimte onder een grafiek staat in `bar-chart.css`, `donut-chart.css` en `form-chart.css`.
  De regel in `card.css` voor een lijst direct onder een kop is weg: de grote ruimte onder de kop is nu overal dezelfde.
  `DataTable` heeft geen eigen regel en volgt de regel voor elke tabel.
  `tokens/space-below-css.test.ts` faalt als een kop een andere stap heeft, als een andere regel een kop een marge geeft, of als een bouwsteen de grote stap kwijtraakt.
  De stories Ruimte onder een kop en Ruimte onder een tabel laten het zien, met en zonder iets eronder.
- **Gevolg:** elke kaart wordt hoger, de een meer dan de ander.
  Een kop met direct daaronder een korte regel die erbij hoort, zoals het aantal spelers dat scoorde, heeft de grote ruimte tussen de kop en die regel.
  Dat is wat de projecteigenaar vroeg.
  Schijnt het een kop en zijn regel te ver uit elkaar te zetten, dan is een andere indeling (de grote ruimte pas onder de regel) een vervolgvraag.
- **Alternatieven:** de extra grote stap, `xl` (gelijk aan de ruimte tussen kaarten, dus kaarten en hun inhoud lopen in elkaar over).
  Een regel per plek of per kaart (laat de pagina's uit elkaar lopen).
  Een eigen klasse voor de kop met de grote ruimte (dan moet elke kop de klasse nog krijgen).
  Een nieuwe stap tussen `l` en `xl` (zeven stappen is te veel, zie _Ruimte komt uit vijf stappen, met gemiddeld als vaste keuze_).
- **Later:** zie _De kaart of de cel bepaalt de verticale witruimte tussen wat erin staat_ (2 november 2026).
  De grote ruimte onder een kop en onder een groot blok staat nu in de stroom, `utilities/flow.css`, en niet meer in `heading.css`, `table.css` en de CSS van de grafieken; de kaart of de cel zet haar, en het laatste kind krijgt geen ruimte van de stroom zelf.
  Tussen de tabel van de stand en haar legenda staat nu de gemiddelde ruimte, en de grote staat onder de legenda.
  `tokens/space-below-css.test.ts` is vervangen door `utilities/flow-css.test.ts`.
- **Later:** zie _Elementen en tekst zetten geen verticale witruimte naar buiten_ (2 november 2026).
  De regels voor de koppen in `heading.css` en voor elke tabel in `base/table.css` zijn weg; de stroom is nu de enige plek voor de ruimte onder een kop en onder een tabel.

## Knoppen en velden hebben een kleine maat van 36 pixels naast de standaardmaat

- **Datum:** 31 oktober 2026
- **Besluit:** `Button`, `Input`, `Select`, `Pagination` en `ThemeButton` hebben één gedeelde eigenschap, `size`, met de waarden `default` en `small`, en dezelfde klasse `hf-size-small` (`components/size.ts`).
  Zonder `size` verandert niets: de standaardmaat heeft geen klasse.
  De kleine maat is 2,25 rem hoog (36 pixels), uit het token `--hf-size-control-small` (`tokens/size.css`), met `--hf-space-xs` boven en onder, `--hf-space-s` opzij (bij een knop) en de lettergrootte van Meta, een stap onder die van Tekst.
  De ronde themaknop is dan 36 bij 36 pixels, met een pictogram van 22 pixels, en een open lijst van een `Select` met de opmaak van de site heeft opties van dezelfde hoogte.
  Wanneer welke maat: de standaardmaat voor formulieren, voor wat op een telefoon de hoofdhandeling is en voor wat alleen staat; de kleine maat voor secundaire bedieningselementen naast de inhoud, zoals een kiezer of een schakelaar in een zijkolom of een werkbalk.
  Het hoofdstuk Maten van knoppen en velden in Storybook zegt dat in woorden en toont beide maten onder elkaar.
  Dit is een afwijking van de regel dat velden en knoppen 44 pixels hoog zijn (`docs/toegankelijkheid.md`), en die is nu beperkt tot het gebruik van de kleine maat.
- **Waarom:** de seizoenskiezer en de schakelaar op Statistieken zijn te opvallend naast de inhoud als ze 44 pixels hoog zijn.
  36 pixels haalt WCAG 2.5.8 (24 bij 24 pixels) ruim, en is dezelfde maat als een link in de balk "Op deze pagina:" (zie _Een link in de balk is 36 pixels hoog_).
  Eén eigenschap met één naam houdt de keuze eenvoudig, en een klasse in plaats van een eigen klasse per component houdt de CSS op één regel per element.
  De hoogte staat in rem, zodat hij met de lettergrootte van de bezoeker meegroeit.
- **Gevolg:** op `Input` en `Select` neemt `size` de plaats in van het HTML-attribuut `size` (een breedte in tekens of een aantal regels), dat de site nergens gebruikt.
  `Textarea` heeft geen kleine maat: het is een blok met regels en heeft geen hoogte van 44 pixels.
  De ronde knop van `Card` (`card-share.css`) en de knop naar boven (`top-link.css`) houden hun 44 pixels: ze staan in een hoek van een kaart of de pagina, waar een vinger ze moet raken, en er is geen plek waar ze lager moeten.
  Niets op de site verschuift: geen pagina gebruikt de kleine maat.
  De `SegmentedControl` (#500) krijgt zijn kleine maat in zijn eigen issue, op deze eigenschap, en de seizoenskiezer volgt in het ontwerp van de werkbalk (#501).
- **Alternatieven:** een eigen klasse per component, zoals `hf-button-small` (meer klassen voor hetzelfde).
  Een derde maat, groot (niemand vraagt erom).
  Een kleine maat van 32 pixels (haalt 2.5.8 ook, maar laat minder ruimte voor een vinger).
  Alle bedieningselementen kleiner maken (een formulier op een telefoon heeft de 44 pixels nodig).
- **Later:** zie _Dichtheid is een klasse die tokens verandert, los van het kleurthema_ (2 november 2026): de standaardhoogte is nu ook een token, `--hf-size-control`, en in het compacte thema zijn de standaardmaat en de kleine maat 36 en 32 pixels hoog.
  Zonder de klasse blijft alles zoals hier staat.
- **Later:** zie _De knop voor licht en donker, de knop naar boven en de supporterknop delen één ronde knop, `RoundButton`_ (20 november 2026): de kleine maat van de ronde themaknop staat nu in `round-button.css`, en elke `RoundButton` kan hem krijgen.

## Een tabel sorteert op een kolom met knoppen in de koppen, die er alleen met JavaScript zijn

- **Datum:** 31 oktober 2026
- **Besluit:** `DataTable` kan sorteren, en de lijst van de tegenstanders is de eerste tabel die het gebruikt (#509).
  - **Wat de pagina doet:** zeggen welke kolommen sorteren, met `sortable: true` op de kolom.
    Een cel die op een andere waarde sorteert dan hij toont, is `{ text, sortValue }`, zoals "7–5" dat op het aantal doelpunten sorteert.
    Een kolom zonder afkorting is `{ name, sortable: true }`, zodat ook de eerste kolom (Club) kan sorteren.
    De pagina schrijft geen sorteercode.
  - **Zonder JavaScript:** de server stuurt de hele tabel in de volgorde van `rows`, met koppen van gewone tekst en zonder knoppen die niets doen.
    `DataTable` blijft daarvoor een servercomponent.
    Heeft een tabel geen sorteerbare kolom, dan is de uitvoer gelijk aan die van voor dit besluit en komt er geen script bij.
    Heeft hij er wel een, dan geeft `DataTable` het werk aan `SortableDataTable`, een clientcomponent.
    Die tekent bij het laden hetzelfde als de server en maakt er na het laden knoppen van, zoals de seizoenskiezer zijn knop weghaalt.
  - **De bediening:** een klik, Enter of spatie op de kop sorteert op die kolom.
    De eerste klik zet een kolom met alleen getallen aflopend (het grootste eerst) en een kolom met tekst oplopend, van A tot Z.
    De eerste kolom is tekst.
    Een tweede klik keert de richting om, en een andere kolom begint weer bij zijn eerste richting.
    Getallen sorteren als getallen, en tekst met de Nederlandse regels (`Intl.Collator('nl')`): hoofdletters en accenten tellen niet mee, en een getal in een naam telt op waarde, dus "Club 2" komt voor "Club 10".
    Gelijke waarden staan op de volgorde van de eerste kolom, van A tot Z, ook als de richting aflopend is.
    Is ook dat gelijk, dan blijft de gegeven volgorde.
  - **De uitleg voor wie het niet ziet:** de gesorteerde kop heeft `aria-sort="ascending"` of `"descending"` en de andere sorteerbare koppen `"none"`.
    Zichtbaar is de gesorteerde kolom aan een pijl: omhoog is oplopend en omlaag is aflopend.
    De pijl is een pictogram van het designsysteem, nieuw is `arrow-down`, en staat alleen in de gesorteerde kop.
    Na een klik zegt een regel wat er gebeurde, in een `role="status"` die niet te zien is: "Gesorteerd op Gespeeld, van hoog naar laag", of "van laag naar hoog", of bij tekst "van A tot Z" en "van Z tot A".
    De regio is er al voor de eerste klik, maar pas met JavaScript, en is dan leeg.
    De focus blijft op de knop, want de kop wordt bij een klik niet vervangen.
    De knop heet voor een schermlezer en voor spraakbesturing "GL gelijk": de afkorting staat in de naam, want een knop moet heten wat erop staat (2.5.3).
    In een gewone kop blijft de afkorting verborgen voor een schermlezer, die alleen het hele woord hoort.
  - **De maat:** de knop is minstens 1,5 rem hoog en breed (24 bij 24 pixels, WCAG 2.5.8), zonder vlak en rand, onderstreept zodat hij als iets om op te drukken leest.
    De pijl heeft de kleur van de tekst, dus hij haalt 3:1 als de tekst 4,5:1 haalt, en hij is een vorm, dus de kleur is niet het enige teken.
    De getalkolommen van een tabel die sorteert hebben opzij 0,125 rem ruimte in plaats van 0,5 rem, en vanaf 24 rem schermbreedte 0,25 rem, want de knoppen maken ze breder dan de getallen en zeven kolommen (de lijst met Punten) pasten anders niet op 320 pixels, ook niet als de pijl erbij komt.
    Op een bredere telefoon is er ruimte genoeg, en dan lopen de getallen van twee kolommen niet in elkaar over.
    De kop van een getalkolom eindigt waar de getallen eindigen, zodat er geen gat voor staat.
    De pijl staat in een getalkolom vóór de kop en in de eerste kolom erachter, en een ongesorteerde kop houdt geen plek voor een pijl vrij: zeven plekken zouden niet op 320 pixels passen.
    De breedte van een kolom verandert dus niet als de pijl in de ruimte van de kop past, en groeit een paar pixels als hij breder is, zoals bij GL.
  - **Niet in het adres:** de gekozen volgorde staat niet in de URL en blijft niet bewaard.
    Een nieuwe lading, ook na een wissel van de schakelaar van #406, geeft de tabel weer van A tot Z.
  - **De lijst van de tegenstanders:** de kolommen Club, Gespeeld, Gewonnen, Gelijk, Verloren en Doelpunten sorteren, en bij de keuze Eredivisie ook de nieuwe kolom Punten (afkorting P): 3 punten per winst en 1 per gelijkspel tegen die club, uit de cijfers van de Eredivisie.
    Bij "Alle wedstrijden" is er geen kolom Punten, want een bekerwedstrijd geeft geen punten, net als bij de rijen Punten van Thuis en uit (#406).
    Doelpunten sorteert op de doelpunten voor: een bezoeker zoekt de club waartegen we het vaakst scoorden, en het saldo staat niet in de tabel.
    De regel onder de tabel noemt P erbij als de kolom er is.
- **Waarom:** een lijst van enkele tientallen clubs van A tot Z laat niet zien tegen wie we de meeste wedstrijden speelden of de meeste doelpunten maakten.
  Het sorteren in het onderdeel houdt de pagina's klein en maakt het beschikbaar voor elke tabel met getallen.
  Zonder JavaScript is er niets stuk: de tabel is er, in de volgorde van de server.
  Knoppen in de koppen zijn de gewone bediening voor sorteren, met een toetsenbord en een schermlezer, en `aria-sort` plus een beleefde regel zegt wat er veranderde.
  De eerste richting volgt wat een bezoeker zoekt: het grootste getal, of A tot Z.
  Doelpunten voor is de uitkomst die bij de vraag "waar maakten we de meeste" hoort.
- **Nadeel:** zonder JavaScript sorteert de tabel niet.
  Een tabel met een sorteerbare kolom stuurt een stukje script mee, waar een gewone `DataTable` er geen heeft.
  "7–5" sorteert op één getal en een schermlezer hoort dat niet, want de kop zegt alleen "doelpunten".
- **Alternatieven:** sorteren op de server met `?sorteer=` in het adres (werkt zonder JavaScript, maar laadt de pagina opnieuw, past niet bij de schakelaar en maakt de volgorde onderdeel van het adres: het issue sluit dat uit); knoppen in de koppen ook zonder JavaScript (knoppen die niets doen); de pagina laten sorteren met eigen code (dan bouwt elke tabel het opnieuw); het doelpuntensaldo als waarde van Doelpunten (zegt niet hoe vaak we scoorden); sorteren op meer kolommen tegelijk, filteren en paginering (buiten het issue); alle kolommen met een pijl van een neutrale vorm (een extra pictogram en meer breedte op 320 pixels).
- **Later:** zie _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_.
  De knop heet nog letter en woord, maar G heeft nu twee woorden: "G gespeeld" en "G gelijk", en "GL gelijk" bestaat niet meer.
- **Later:** zie _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026): de knop heet naar het woord, "gespeeld" of "gelijk", en het pictogram staat in de knop, verborgen voor schermlezers.
- **Later:** zie _De lijst met tegenstanders sorteert op het doelsaldo en heeft altijd een kolom Punten_.
  De kolom Doelpunten is vervallen: de laatste kolom is het doelsaldo en sorteert daarop, en Punten staat bij beide keuzes.
- **Later:** zie _Elke tabel van `DataTable` die een lijst is, sorteert standaard_ (17 november 2026): een tabel sorteert niet meer op aanvraag maar standaard, ook een tabel met tekst, een derde klik zet de tabel terug in de volgorde van de pagina, en gelijke waarden staan op de gegeven volgorde, behalve in een tabel met getallen, waar de eerste kolom nog beslist.
- **Later:** zie _Een kolom die op datum sorteert zegt "van oud naar nieuw"_ (30 november 2026): een kolom met `date` heeft eigen woorden voor de richting.
- **Later:** sinds 30 november 2026 hebben de cijferkolommen op elke breedte dezelfde ruimte (#1782); zie _Tussen twee cijferkolommen staat op elke breedte 16 pixels_.
- **Later:** op papier zijn de sorteerknoppen niet onderstreept (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.
- **Later:** sinds 21 december 2026 mag het adres de beginvolgorde noemen, als ingang vanaf een link (#2309); zie _`?sorteer=<kolom>` mag in het adres als ingang vanaf een link, en een klik op een kop zet niets in het adres_.

## De schakelaar is een baan met een schuivende knop

- **Datum:** 31 oktober 2026
- **Besluit:** `SegmentedControl` en `SegmentedLinks` zijn een afgeronde baan met de keuzes naast elkaar, en een knop onder de gekozen keuze die naar een nieuwe keuze schuift (#500).
  - **De vorm:** de keuzes delen de breedte van de baan gelijk, en de knop is zo breed als één keuze, met een kleine marge rondom.
    De baan heeft de rol `--hf-colour-background-track` (in licht grijs-200, een stap onder de pagina en de vlakken; in donker blauw-800), de knop `--hf-colour-background-thumb` (wit; in donker blauw-700) met een lichte schaduw uit `--hf-colour-shadow-thumb`.
    De rand van de knop is `--hf-colour-border-input`: 3:1 tegen de baan en tegen de knop zelf, in beide thema's.
    De gekozen keuze heeft dikkere letters in de tekstkleur, de andere keuzes gewone letters in de rustige kleur van secundaire tekst (4,5:1 op de baan).
    Een pictogram blijft mogelijk.
    De gekozen keuze is dus te zien aan een rand en dikkere letters, niet aan kleur alleen.
    Een label ligt over een onzichtbaar, even breed exemplaar in dik, zodat de baan niet breder of smaller wordt met de keuze.
  - **De maten:** de standaardmaat is 44 pixels hoog en de kleine maat 36 pixels uit `--hf-size-control-small`, met dezelfde eigenschap `size` en dezelfde klasse `hf-size-small` als de knoppen en velden (zie _Knoppen en velden hebben een kleine maat van 36 pixels naast de standaardmaat_).
    Een keuze is over de hele hoogte van de baan te raken, ook al is de knop kleiner.
    De site zet de schakelaar op Statistieken en Spelers (#406) in de kleine maat.
  - **De beweging:** de knop schuift in `--hf-motion-duration-short` met `--hf-motion-ease-change`, en de kleur van de tekst gaat in dezelfde tijd over.
    Met `prefers-reduced-motion: reduce` zijn de duren 0 seconden, dus de knop springt.
    De plaats van de knop volgt uit twee custom properties op de groep, het aantal keuzes en de plaats van de gekozen keuze.
    Daardoor schuift hij met CSS als de pagina de waarde verandert (`onChange`), en staat hij goed in de HTML van de server, ook zonder JavaScript.
  - **Links zonder JavaScript:** een link laadt een nieuwe pagina, en dan kan de knop alleen schuiven met een overgang tussen pagina's (`@view-transition` met `view-transition-name`).
    Het is een extraatje: een browser zonder die ondersteuning laadt de pagina en de knop staat meteen bij de nieuwe keuze.
    De knop en de eerste vier keuzes hebben een eigen naam in de overgang, zodat de letters boven de knop blijven (een benoemd element ligt boven de rest van de pagina).
    De rest van de pagina, de root, krijgt geen animatie en verandert dus meteen, zoals voorheen.
    Met `prefers-reduced-motion: reduce` doet de pagina niet mee.
    Elke pagina met het stylesheet van het designsysteem doet mee aan de overgang, ook een pagina zonder schakelaar; die gaat dan zonder animatie over.
    Eén schakelaar per pagina, en voor de knop die schuift hoogstens vier keuzes, want een naam kan maar één element hebben.
    Gezien in Chromium 156 en in WebKit (Playwright 27.2) met twee losse pagina's: in beide gaat de overgang door en schuift de knop in 0,2 seconde.
    Safari zelf is niet gezien.
  - **Stylelint:** `@view-transition` en `::view-transition-*` zijn nog niet 'widely available' (2028).
    `light-dark()` kreeg dezelfde uitzondering; de `stylelint-disable` staat in `segmented-control.css` met de reden.
    De test van de bewegingstokens liet geen `animation-duration` toe; hij eist nu dat die een bewegingstoken is, zodat de overgang tussen pagina's geen eigen tijd schrijft.
- **Waarom:** de standaardvorm, een volle blauwe knop, was te opvallend naast de inhoud, en de projecteigenaar koos op 31 oktober 2026 voor het ontwerp van de baan met een lichte knop.
  Een baan met een knop laat in één oogopslag zien dat het één keuze uit een paar is, en de beweging zegt wat er veranderde.
  CSS en twee custom properties houden het component een servercomponent, zonder script en zonder meting in de browser.
  De overgang tussen pagina's is een extraatje dat bij weinig ondersteuning alleen de beweging mist, niet de keuze.
- **Gevolg:** de HTML van de schakelaar heeft nu een `style` met twee custom properties, een `span` om de tekst van elke keuze, en in de kleine maat de klasse `hf-size-small`.
  De tests van de pagina's Statistieken en Spelers lezen die opmaak.
  Op Statistieken en Spelers is de schakelaar 36 pixels hoog in plaats van 44, een baan met een lichte knop in plaats van twee knoppen met een rand; de kolom, de plek en de kaarten veranderen niet.
- **Alternatieven:** een knop als eigen element in de HTML, met een meting van de plaats in JavaScript (werkt niet zonder script en vraagt een client-component).
  Een knop die alleen met `aria-pressed` of `aria-current` van kleur wisselt, zonder te schuiven (de projecteigenaar wilde de beweging).
  De overgang tussen pagina's met JavaScript, in `pageswap` en `pagereveal` (dan werkt hij niet zonder script en moet de site een script laden).
  `@view-transition` alleen op pagina's met een schakelaar (CSS kan dat niet kiezen; het zou een script of een eigen stylesheet per pagina kosten).
  Een tweede maat-eigenschap voor de schakelaar (de kleine maat is al één mechanisme voor alle knoppen en velden).
- **Later:** zie _Een SegmentedControl bewaart niets, en de ingedrukte knop is gevuld_: de ingedrukte knop is niet meer gevuld, maar de gekozen keuze heeft een knop en dikkere letters.
- **Later:** zie _De baan van de schakelaar is een doorzichtige tint_: de baan is niet meer grijs-200 en blauw-800, maar een doorzichtige tint, en de rand en de letters halen hun verhouding over elk vlak.
  De vorm, de maten, de beweging en de knop blijven zoals ze zijn.
- **Later:** zie _De overgang van de schakelaar heeft een naam per plek_ (2 november 2026): de namen `hf-segmented-thumb` en `hf-segmented-option-1` tot en met `-4` zijn weg, en de zin "Eén schakelaar per pagina" geldt niet meer.
  De knop en de keuzes krijgen hun naam van de plek die de pagina aan `SegmentedLinks` geeft, en een pagina mag meer dan één schakelaar hebben als elke een eigen plek heeft.
  Een schakelaar zonder plek doet niet meer mee aan de overgang, ook niet als hij met knoppen werkt.
- **Later:** zie _De schakelaar gebruikt geen overgang tussen pagina's_ (11 november 2026): `@view-transition` en `view-transition-name` zijn weg uit `segmented-control.css`, en een link zonder JavaScript laadt de pagina met de knop al bij de nieuwe keuze.
- **Later:** zie _De keuzes van de schakelaar zijn zo breed als hun tekst_ (16 november 2026): de keuzes zijn niet meer even breed en de knop volgt niet meer uit het aantal keuzes en de plaats van de gekozen keuze.
  De component meet de gekozen keuze en zet de plaats en de breedte van de knop op de groep (`--hf-segmented-x` en `--hf-segmented-width`); zonder script tekent de gekozen keuze de knop zelf.
  De custom properties voor het aantal en de plaats, en het attribuut `data-empty`, zijn weg.
- **Later:** sinds 30 november 2026 is er geen uitzondering voor `light-dark()` meer, ook niet in `colour.css`, want het is 'widely available' (zie _Functies die nog niet zover zijn: `@supports`, of een tijdelijke uitzondering_ in `werkruimte.md`).
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: de rand van de knop is een rol van zichzelf, `--hf-colour-border-segmented`, in licht gelijk aan de rand van een invoerveld en in donker blauw-300.

## De vier vlakken van een kaart hebben een betekenis, en elke kaart volgt de eerste regel die past

- **Datum:** 1 november 2026
- **Besluit:** de vier vlakken van een kaart, `default` (wit), `strong`, `warm` en `soft`, en het doorzichtige vlak hebben een vaste betekenis.
  Een kaart krijgt het vlak van de eerste regel die past:
  1. **Wit** (`default`): de kaart is waar de pagina voor bestaat.
     Dat zijn de hoofdinhoud van de pagina, zoals de lijsten met nieuws, het programma en de uitslagen, en het overzicht van ons seizoen.
     De blokken van de homepage zijn allemaal wit, want elk blok is er de inhoud.
  2. **Sterk** (`strong`): de kaart gaat over de mensen of organisaties achter de inhoud, of is aan hen gericht.
     Voorbeelden zijn de hoofdtrainer, "Ben je zelf een bron?" en later het officiële clubnieuws.
  3. **Warm** (`warm`): iets opmerkelijks, zoals een kaart die bijzonder of oorspronkelijk is of een uitnodiging.
     Voorbeelden zijn de grafieken van het seizoen, de ringen van Doelpunten per kwartier en de nieuwsbrief van de LC.
     Ongeveer één kaart op de zes, zonder vast maximum per pagina, en nooit om buren van elkaar te onderscheiden.
  4. **Zacht** (`soft`): ranglijsten, lijsten en records die bij de hoofdinhoud horen, de filters, de kaart van de eerste zoekvraag en al het andere dat de pagina aanvult.
  5. **Transparant** (`transparent`): bronvermeldingen.
     De schakelaar voor de competitie blijft zoals hij is, zonder vlak.
  6. **Buurkaarten mogen dezelfde kleur hebben.**
     Moeten twee kaarten uit elkaar, verander dan de volgorde of de kop, niet de kleur.
  7. **Kleur is nooit het enige teken.**
     In donker zijn zacht en wit gelijk, en warm en sterk ook, dus de betekenis moet ook uit de plaats en de kop komen.
- **Wat verandert:** bijna niets.
  Thuis en uit op Statistieken wordt wit (was warm).
  De filters op `/nieuws` en `/nieuws/podcasts` en de kaart van de eerste zoekvraag blijven zacht: te veel witte kaarten maken de pagina's saai en geven minder aanwijzingen over wat belangrijk is.
  Alle andere kaarten houden hun vlak, ook de homepage en `ArticleCard` (zacht).
- **Waarom:** de kleuren van de kaarten waren vooral gekozen om buurkaarten van elkaar te onderscheiden en zeiden niets.
  Ze wisselden om en om, zes kaarten op vijf pagina's waren warm, en zacht was de vuilnisbak geworden voor ongeveer vijftien kaarten.
  Met een betekenis kan een agent bij een nieuwe kaart kiezen zonder te raden, en weet de bezoeker dat warm iets bijzonders is.
- **Nadeel:** het oordeel "opmerkelijk" blijft van een mens.
  Er komt geen test die de regels afdwingt, en een kaart kan dus ten onrechte warm blijven.
  Naast elkaar kunnen twee witte of twee zachte kaarten staan, zodat de rand en de kop het onderscheid moeten maken.
- **Gevolg:** de regels staan in de Storybook-pagina van `Card`, met het lijstje "Welk vlak kies ik?".
  De vlakken, de tokens en het contrast veranderen niet.
- **Alternatieven:** de kleuren laten wisselen om buren te onderscheiden (zoals het was: geen betekenis, en elke nieuwe kaart vraagt een gok).
  Een vast maximum aan warme kaarten per pagina (een getal dat niets zegt over wat opmerkelijk is).
  Een test die de regels afdwingt (een machine kan niet bepalen wat opmerkelijk is).
  Een tweede soort vlak, of nieuwe kleuren (niet nodig voor de regels; de projecteigenaar probeert later vier kleuren in donker).
- **Later:** zie _De pagina van een club toont de namen van zijn stadion en heeft een zijkolom_ (1 november 2026): Onze uitslagen op de pagina van een club blijft niet warm maar wordt zacht, en Wedstrijden daar wordt wit (regel 1 en regel 4).
- **Later:** zie _Statistieken heeft een kaart Opmerkelijk: één feit per dag, in vaste volgorde_ (1 november 2026): met de kaart Opmerkelijk zijn drie van de tien kaarten op Statistieken warm (regel 3).
- **Later:** zie _Op Spelers is de ranglijst witte inhoud, en de bijzondere doelpunten staan in de zijkolom_ (1 november 2026): op de pagina Spelers is de ranglijst Doelpuntenmakers de hoofdinhoud en dus wit (regel 1 in plaats van regel 4); op Statistieken blijft de top 5 zacht.
- **Later:** zie _Tegenstanders heeft een zijkolom met de kaart Gemiddeld resultaat, en "Alle tegenstanders" is wit_ (4 november 2026) in `site.md`: op de pagina Tegenstanders is de lijst met alle tegenstanders de hoofdinhoud en dus wit (regel 1); de top 10 in de zijkolom is zacht (regel 4).
- **Later:** zie _De homepage kiest zijn kaartvlakken op soort inhoud, en dit geldt alleen voor de homepage_ (9 november 2026) in `site.md`: op de homepage zijn `ArticleCard` warm en Wedstrijden en Stand zacht, en de blokken zijn niet meer allemaal wit; `ArticleCard` is niet meer zacht.
- **Later:** een kaart van een spel (`game`) volgt deze regels niet meer: ze is altijd wit of doorzichtig (zie _Een kaart van een spel is wit, met het watermerk en de kop in de kleur van het spel_, 25 november 2026, #1648).
- **Later:** zie _De kaart Eredivisie sinds 1990/91 op Historie toont drie clubs met ons in het midden_ (13 december 2026, #2062) in `site.md`: de ranglijst in die kaart blijft wit, zoals de kaarten om haar heen (niet zacht, regel 4).
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: regel 7 ("in donker zijn zacht en wit gelijk, en warm en sterk ook") klopt niet meer, want in donker zijn de vier vlakken te onderscheiden aan hun helderheid.
  De regels 1 tot en met 6 blijven.

## De knop om een kaart als afbeelding op te slaan toont een camera, en is in rust rustiger

- **Datum:** 1 november 2026
- **Besluit:** de knop toont het pictogram `camera` in plaats van `image`, en `image` verdwijnt uit de lijst.
  In rust staat het pictogram in `--hf-colour-marker-graphic` (staal 500 in licht, staal 400 in donker) en niet in de linkkleur.
  Bij hover, focus, indrukken en tijdens het maken van de afbeelding blijft de knop zoals hij was: de vulling, de rand en de kleur van de zachte knop.
- **Waarom:** een camera zegt dat de knop een foto van de kaart maakt, en een plaatje zegt dat er een afbeelding staat.
  De kaart is het belangrijkste, dus de knop hoeft in rust niet te concurreren met de koppen en de links.
  Het blijft een bedienelement, dus het pictogram haalt 3:1 tegen elk van de vier vlakken van een kaart.
  Gemeten haalt staal 500 in licht 4,19:1 op wit, 3,85:1 op zacht, 3,46:1 op sterk en 3,45:1 op warm, en staal 400 in donker 6,21:1 op wit en zacht en 4,89:1 op sterk en warm.
  De linkkleur haalde 7,68:1 of meer in licht en 6,23:1 of meer in donker.
  Halverwege de overgang naar hover is het contrast niet lager dan aan het begin.
- **Alternatieven:** het pictogram doorzichtig maken; het contrast verschilt dan per vlak en haalt 3:1 niet overal.
  De knop pas bij hover tonen; op een aanraakscherm is er geen hover, dus de knop zou er niet zijn.

## Een Tag is een label met een korte tekst in drie tonen, en `highlight` heeft een eigen rand

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem krijgt `Tag` (#594): een `span` met een korte tekst in drie tonen, `attention`, `highlight` en `neutral` (de lijst `tagTones`).
  - **De tekst:** hij zegt altijd wat er aan de hand is, zoals "Uitslag ontbreekt".
    De kleur komt erbij en draagt niets alleen.
  - **De rand:** elke toon heeft een rand in de kleur van zijn tekst, behalve `highlight`.
    Die heeft het nieuwe token `--hf-colour-border-highlight`: blauw-500 in licht en blauw-400 in donker.
  - **De kleuren van de tekst:** bestaande tokens.
    `attention` is `--hf-colour-text-missing`, `highlight` is `--hf-colour-text-highlight` op `--hf-colour-background-highlight`, en `neutral` is `--hf-colour-text-secondary`.
- **Waarom:** de beheerschermen voor een wedstrijd (#592) tonen in een lijst wat ontbreekt of is aangepast, en een lezer die de kleur niet ziet, moet het in de tekst lezen.
  De rand van `highlight` is een eigen token en geen hergebruik van de rand van de zachte knop, want hij hoort bij een label en niet bij een knop; de kleuren zijn dezelfde.
  Gemeten haalt de rand 3,86:1 tegen de vulling in licht en 4,16:1 in donker, en 3:1 en meer op de vier vlakken.
  De tekst haalt 4,5:1 of meer: `attention` 8,21:1 in licht en 6,18:1 in donker op het slechtste vlak, `neutral` 5,31:1 en 8,38:1, en `highlight` 10,26:1 en 11,40:1.
  Een test (`tag-css.test.ts`) houdt deze getallen vast.
- **Alternatieven:** één onderdeel `Badge` met een kleurprop (de naam zegt niets over wanneer je het kiest); de rand van de zachte knop hergebruiken (een knoprol voor een label); een label met alleen kleur of een pictogram (de kleur zou dan alles dragen).
- **Later:** op 21 november 2026 kreeg de Tag er drie tonen bij, `open`, `todo` en `closed` (#1499).
  Zie _De ScoreGrid is een raster van velden voor één cijfer, en de Tag krijgt drie tonen voor de toestand van een spel_.

## De gevaarlijke knop is rood en gevuld, alleen voor wat je weghaalt

- **Datum:** 2 november 2026
- **Besluit:** `Button` krijgt een derde uitvoering, `appearance="danger"`, met de klasse `hf-button-danger`.
  De knop is rood en gevuld en is alleen voor een actie die iets weghaalt, zoals "Invoer weghalen".
  Hij heeft verder geen ander gedrag dan de andere knoppen.
  - **Twee nieuwe tokens:** `--hf-colour-background-button-danger` en `--hf-colour-background-button-danger-hover`.
    Het vlak is rood-700 in licht en rood-300 in donker, en onder de muis rood-800 in licht en rood-200 in donker.
  - **Dezelfde tekst:** de tekst is die van de gevulde knop, `--hf-colour-text-on-button`, dus er komt geen token voor de tekst bij.
  - **De rand:** de rand heeft de kleur van het vlak, zoals bij de gevulde knop.
- **Waarom:** de beheerschermen voor een wedstrijd (#592) hebben een actie die een invoer terugzet.
  Dat moet er anders uitzien dan "Opslaan" en een eigen stap kosten, dus rood en gevuld.
  Gemeten haalt de tekst 7,48:1 op het vlak in licht en 9,97:1 onder de muis, in donker 9,06:1 en 12,19:1 (eis 4,5:1).
  Het vlak zelf haalt 3:1 en meer tegen de pagina en de vier vlakken van een kaart: in licht 6,16:1 tot 7,48:1, in donker 6,18:1 tot 9,06:1.
  Onder de muis gaat het vlak een stap verder in dezelfde richting als bij de gevulde knop: donkerder in licht, lichter in donker.
  Een test (`button-danger-css.test.ts`) houdt deze getallen vast.
- **Alternatieven:** de gevulde knop met rode tekst eromheen (de kleur draagt dan alles en de knop lijkt op een gewone actie); een rode zachte knop (even rustig als "Annuleren", dus geen stap die je opvalt); een eigen onderdeel zoals `DangerButton` (dubbel werk bij elke wijziging aan knoppen, zie _Button heeft een zachte uitvoering, met een rand die het contrast draagt_); `red-600` als vlak (haalt met witte tekst ook 5,79:1, maar rood-700 is het rood van het accent en van een verloren wedstrijd, zodat het rood één familie blijft).

## Een Notice is een melding met `role="status"`, zonder kop

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem krijgt `Notice` (#594): een `p` met `role="status"` en alleen tekst.
  De rol is geen prop, dus een melding is altijd een status.
- **Waarom:** na het opslaan van een wedstrijd (#592) komt een melding als "Opgeslagen."
  Zonder kop voegt elke melding niets toe aan de opzet van de pagina.
  Een schermlezer leest de tekst voor die in een status komt, maar alleen als de status al op de pagina stond.
  Een melding na een actie staat dus eerst leeg op de pagina, en een lege melding laat niets zien (`.hf-notice:empty`).
  Een melding die al gevuld op de pagina staat als hij laadt, leest hij op zijn plek, zoals andere tekst.
  Beide gevallen staan in de stories.
  Het vlak is het zachte vlak met zijn rand, zodat de melding op een witte kaart en op de pagina te zien is.
- **Alternatieven:** een melding met een kop (elke opslag zou een kop aan de pagina toevoegen); een kaart met `role="status"` (een kaart is een blok van de pagina, een melding is een regel); `role="alert"` (die onderbreekt de lezer, en een opgeslagen invoer is geen fout).
- **Later:** zie _Een lege Notice neemt geen ruimte in de flow_ (21 december 2026, #2276): een lege melding heeft ook geen marge meer van de flow.

## Een lege Notice neemt geen ruimte in de flow

- **Datum:** 21 december 2026
- **Besluit:** een `Notice` zonder tekst krijgt in een flowcontainer geen ruimte onder zich, en het kind erboven krijgt er geen als de melding het laatste kind is (`flow.css`).
- **Waarom:** een lege melding laat niets zien, maar de flow gaf haar toch de ruimte van elk kind.
  Daardoor stond er een gat onder een kop of onderaan een kaart, op elke pagina met een melding die pas na een actie vol raakt.
- **Alternatieven:** de ruimte in `notice.css` weghalen (de laag `hf.flow` komt later en wint); de pagina's de melding alleen laten renderen als er tekst is (een schermlezer leest dan niets, want een status moet al op de pagina staan).

## Een Switch heeft een uitleg onder zijn tekst

- **Datum:** 21 december 2026
- **Besluit:** `Switch` heeft de prop `description`: een korte regel onder de tekst van de schakelaar, op de plek van de tekst en niet onder het hokje.
  De regel staat buiten het label, dus een klik erop doet niets en hij hoort niet bij de naam, en `aria-describedby` van de schakelaar wijst ernaar.
  Een pagina die zelf al een `aria-describedby` meegeeft, houdt die ernaast.
- **Waarom:** de uitleg hoort bij één schakelaar, en moet zeggen wat aanvinken doet.
  Een losse `Text` onder de schakelaar met de hand verbinden doet elke pagina opnieuw, en de inspringing hangt af van de maat van het hokje.
- **Alternatieven:** de uitleg binnen het label (dan hoort hij bij de naam en leest een schermlezer hem mee als naam); de inspringing met een getal in rem (de afstand volgt dan niet als het hokje verandert).

## Een Disclosure is een `details` met een samenvatting van minstens 44 pixels

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem krijgt `Disclosure` (#594): een `details` met een samenvatting en een pijl die omdraait als het blok open is.
  - **Het doel:** de samenvatting is minstens 44 pixels hoog, zoals de knoppen en de velden.
  - **Zonder JavaScript:** het blok werkt met alleen HTML, en het toetsenbord en de schermlezer doen de rest.
  - **Geen animatie van de hoogte:** de pijl draait, het blok springt open.
- **Waarom:** in de beheerschermen (#592) hoort een actie als "Invoer weghalen" achter een bewuste stap.
  Een `details` is daar het element voor, en het kost geen script.
  `WikipediaCredit` animeert de hoogte met `interpolate-size` en `::details-content`; dat is veel CSS voor een blok dat zelden opent.
- **Alternatieven:** een animatie zoals `WikipediaCredit` (zie boven); een knop die een blok toont met JavaScript (werkt zonder script niet); het blok altijd open (de rode knop staat dan altijd in beeld).
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.

## Een Breadcrumb is een eigen onderdeel, met een teken dat geen tekst is

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem krijgt `Breadcrumb` (#594): een `nav` met een `ol`, met de klasse `hf-navigation` zoals `Filter`.
  - **De props:** `items` (de pagina's erboven, de hoogste eerst), `current` (de huidige pagina, als tekst) en `label` (de naam voor schermlezers).
  - **De huidige pagina:** het laatste item, zonder link, met `aria-current="page"`.
  - **Het teken:** het teken tussen twee items is met randen getekend, een pijlpunt die bij zijn item hoort.
    Het is dus geen tekst voor een schermlezer, en het begint nooit een regel.
  - **Smal scherm:** de items breken om, en een lange naam breekt binnen het woord.
- **Waarom:** `Breadcrumb` is een eigen onderdeel en geen uitvoering van `Navigation`, want de laatste pagina is geen link en `Navigation` maakt van elk item een link.
  Het teken met randen is gekozen boven `content: '›'`: een teken in CSS leest een schermlezer soms voor, en de variant `content: '›' / ''` is nog niet Baseline 'widely available'.
- **Alternatieven:** een uitvoering van `Navigation` (past niet: zie boven); een teken in de HTML met `aria-hidden` (het blijft kopieerbare tekst); een teken met `content` (zie boven).
- **Later:** `Breadcrumb` is weg uit het designsysteem (#1142, zie het besluit onderaan dit bestand).

## Een pagina kan breed zijn, met een hoofdkolom van 58 rem en de zijbalk van 24 rem

- **Datum:** 2 november 2026
- **Besluit:** een pagina kiest zelf voor een brede variant met `wide` op `Page.Main`.
  De pagina is dan 84 rem breed: een hoofdkolom van 58 rem, 2 rem ruimte en de gewone zijbalk van 24 rem.
  Alleen de pagina's die het kiezen veranderen; elke andere pagina van de site en het beheer houdt 64 rem.
  Op een telefoon is er geen verschil met een gewone pagina.
  De kop, het menu en de voet blijven in de kolom van 64 rem.
- **Waarom:** de beheerschermen voor een wedstrijd (#592) hebben een tabel met invoervelden voor de doelpunten.
  Zes velden en een knop naast elkaar passen niet in een hoofdkolom van 38 rem, en onder elkaar vult één doelpunt een heel scherm.
  58 rem is breed genoeg voor de tabel zonder dat hij opzij schuift, en de zijbalk van 24 rem blijft zoals op elke pagina.
  Het is `Page.Main` die het zegt, zoals bij `wide` en `narrow` op `Page.Sidebar`, zodat een pagina het kan kiezen zonder de `Page.Body` te bezitten, die de indeling van de site tekent.
- **Hoe:** de tokens zijn `--hf-content-max-width-wide` (58 rem) en `--hf-page-max-width-wide` (84 rem) in `layout.css`.
  Vanaf 52 rem heeft `Page.Body` twee sporen, `minmax(24rem, 58rem)` en `minmax(16rem, 24rem)`, die meekrimpen tot 86 rem (84 rem plus 1 rem marge aan beide kanten) en onder die breedte net zo als bij andere pagina's.
  `Page.Body` rekent de ruimte aan de zijkanten uit de bredere kolom (`--hf-page-inset`), zodat de sporen gecentreerd staan.
  Een formulier met een `InputTable` is zo breed als zijn ouder, want `Form` hield het op 30 rem.
- **Nadeel:** de kop, het menu en de voet staan in een kolom van 64 rem, dus op een scherm breder dan 84 rem staat de brede pagina aan beide kanten 10 rem buiten de lijn van het logo.
  Een pagina die dat wil rechttrekken, vraagt een eigen beslissing: de hang van het schild en de grens van 66 rem in het menu staan nu als vast getal in de CSS.
- **Alternatieven:** de hele site breder maken; dat raakt elke pagina, en de regels van de tekstpagina's worden dan te lang.
  Een eigen tweede `Page.Body` voor het beheer; dat zet de indeling twee keer in de code, en de pagina's van het beheer gebruiken de indeling van de site.
  De kop, het menu en de voet ook breder maken; dat raakt de hang van het schild en het menu, en de projecteigenaar vroeg er niet om.
  `wide` op `Page.Sidebar` hergebruiken; dat betekent al "een zijbalk even breed als de hoofdkolom".
- **Later:** zie _De oude opbouw van een pagina is weg_ (#1182): de brede variant is weg en elke pagina is 64 rem breed.

## Een tabel om in te vullen wordt een blok per rij waar hij niet past, naar de breedte van de tabel zelf

- **Datum:** 2 november 2026
- **Besluit:** `InputTable` is een tabel zolang hij 48 rem breed is, en daaronder is elke rij een blok met alle labels in beeld.
  De breedte is die van de tabel zelf (een `@container`-regel), niet die van het venster.
  `DataTable` heeft een tweede uiterlijk, `appearance="text"`, voor kolommen met tekst die links beginnen, een rijkop met een tweede regel en cellen met vrije inhoud; het is geen tweede tabel.
- **Waarom:** een tabel met acht kolommen van invoervelden past op een telefoon niet, en zijwaarts schuiven maakt velden onbereikbaar.
  Het venster zegt niet hoeveel ruimte de tabel heeft: op een middelbaar scherm van 52 tot 76 rem is de hoofdkolom van een brede pagina smaller dan 48 rem, en dan zou een regel voor het venster een tabel tonen die niet past.
  Een container query volgt de ruimte die er is, op elke pagina.
  Elk veld heeft een volledig label (kolomnaam en rij: "Minuut, doelpunt 2"), dus een schermlezer mist niets als een browser de tabel op de telefoon niet als tabel voorleest.
- **Nadeel:** de grens van 48 rem staat vast en volgt het aantal kolommen niet; een tabel met drie kolommen wordt eerder een blok dan nodig.
- **Alternatieven:** een media query op de breedte van het venster; die klopt niet in een smalle kolom.
  Een lijst met kaarten op elke breedte, zoals nu; dat vult een scherm met een paar doelpunten.
  Rollen (`role`) op de tabel en zijn rijen zetten om de tabelbetekenis op de telefoon te houden; elk veld is al volledig benoemd, dus ze voegen niets toe en moeten we bijhouden.
- **Later:** zie _Een rij van een tabel om in te vullen heeft twee regels, een nummer en een prullenbak_.
  De tabel is nu een blok per rij met twee regels, vanaf 40 rem naast het nummer en de knop, en zonder kolomkoppen.
  Wat blijft: de breedte is die van de tabel zelf, en elk veld heeft een volledig label.
- **Later:** zie _Een regel over de ruimte van het component is een container query, een regel over het scherm een media query_ (19 november 2026): dit besluit is er een voorbeeld van.

## Dichtheid is een klasse die tokens verandert, los van het kleurthema

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem heeft een tweede dichtheid, compact, voor schermen waar mensen lang achter zitten en veel velden en rijen zien.
  Je zet hem aan met de klasse `hf-density-compact` op een element, en hij geldt voor alles daarbinnen.
  - De klasse staat alleen in `tokens/density.css`, in de laag `hf.tokens`, en zet alleen eigenschappen met `--hf-`: de vijf stappen van de ruimte, de maten van de letters, en de hoogte van knoppen en velden.
  - Geen component, geen component-CSS en geen component-API kent de klasse.
    `tokens/density-css.test.ts` bewaakt dat, en dat `density.css` niets anders zet dan tokens die al bestaan.
  - De breedtes van de pagina, de kleuren, de gewichten en de regelhoogten blijven zoals ze zijn.
    De dichtheid heeft ook niets met `data-theme` te maken: licht en donker zijn een andere keuze.
  - De site, niet het designsysteem, zet de klasse op de `Page.Main` van elke pagina onder `/beheer` (`apps/site/src/beheer/density.ts`).
    De kop en de voet van de site houden de ruimte van de publieke pagina's.
    `apps/site/src/beheer/density.test.ts` zoekt de pagina's zelf op en faalt voor een pagina die de klasse vergeet.
  - Een keuze van de bezoeker of de redacteur om de dichtheid aan of uit te zetten, en het opslaan daarvan, zit er niet in.
- **Hoe:** de vaste maten die het thema niet bereikte, zijn tokens geworden met als waarde wat ze waren, zodat de publieke site niet verandert.
  - `--hf-size-control` is de standaardhoogte van knoppen en velden (2,75 rem), in `button.css`, `forms.css`, `select.css`, `segmented-control.css`, `pagination.css` en `disclosure.css`, naast `--hf-size-control-small`.
  - Vijf lettergroottes zijn tokens, in `typography.css`: `--hf-menu-font-size`, `--hf-submenu-font-size` en `--hf-anchor-font-size` voor de menu's en de balk "Op deze pagina", en `--hf-figure-font-size` en `--hf-figure-large-font-size` voor een teken in een rij en het totaal in een donut.
  - De icoonknoppen (de themaknop, de knop naar boven, de deelknop van een kaart) en de links van het hoofdmenu en de bronvermelding van Wikipedia houden hun 44 pixels: ze staan in de kop, de voet of een hoek, waar een vinger ze moet raken, en het beheer heeft ze niet.
  - Een kolom van `Page` (`Page.Main`, de cellen en de zijbalk) neemt de ruimte tussen de cellen weer uit `--hf-space-xl`, op zijn eigen element.
    Een eigen eigenschap die naar een andere eigenschap verwijst, krijgt zijn waarde op het element waar hij staat, en dat is anders de `Page.Body`, buiten de klasse.
    Zonder klasse is de waarde dezelfde: 2 rem.
- **De waarden:** drie kwart van elke stap van de ruimte (0,125, 0,375, 0,75, 1,125 en 1,5 rem), zeven achtste van de koppen 1 tot en met 3 op dezelfde vloeiende schaal, en een stap omlaag voor de rest.
  - Tekst: Tekst 15 pixels (was 16), Meta en Label 13 pixels (was 14), Nieuwskop 16 pixels (was 18), Inleiding 18 pixels (was 20) en Kop 4 15 pixels (was 16).
  - Cijfers: 16 en 20 pixels (was 18 en 24).
  - Knoppen en velden: 36 pixels in de standaardmaat (was 44) en 32 pixels in de kleine maat (was 36).
  - De regelhoogten, de gewichten en de breedtes van de pagina blijven.
- **Waarom:** de beheerschermen hebben veel velden en rijen en mensen zitten er lang achter, terwijl de ruimte van de publieke site is gemaakt om te lezen.
  - Een klasse die tokens verandert, laat elk component in het beheer hetzelfde doen als erbuiten: er is geen prop en geen tweede stijl om bij te houden, en een nieuw component of scherm krijgt de dichtheid vanzelf, zoals de wedstrijdschermen (#592) na #594 en #595.
  - De grenzen zijn de leesbaarheid en WCAG 2.5.8: de kleinste tekst is niet onder 0,75 rem (nu 0,8125 rem) en lopende tekst niet onder 0,875 rem (nu 0,9375 rem), en een knop of veld blijft ruim boven de 24 bij 24 pixels (32 pixels is een derde meer, en 36 pixels de helft).
  - De ruimte gaat met een vaste factor omlaag, en de volgorde van de stappen blijft.
    Een kleinere factor spaart te weinig om op te vallen, een grotere laat velden en teksten tegen elkaar kleven.
  - De koppen krijgen dezelfde factor op de vloeiende schaal, zodat de verhouding tussen twee koppen gelijk blijft en kop 3 groter blijft dan kop 4.
  - De standaardhoogte van 36 pixels is de kleine maat van de publieke site, die daar al bruikbaar bleek (zie _Knoppen en velden hebben een kleine maat van 36 pixels naast de standaardmaat_).
    De kleine maat gaat mee omlaag naar 32 pixels, zodat hij lager blijft dan de standaard.
  - De breedtes van de pagina blijven, omdat een andere kolombreedte een andere pagina is en geen dichtheid.
    De eigenschappen die een stap bij `:root` overnemen, zoals `--hf-page-margin`, houden de waarde van `:root`, en dat is hier de bedoeling.
  - De klasse op `Page.Main` van elke beheerpagina, en niet één wikkel in een `layout.tsx` voor `/beheer`: `Page.Main` en `Page.Sidebar` moeten rechtstreeks in de `Page.Body` staan, en een `div` ertussen breekt de kolommen en de selectors met `:has(> …)`.
- **Nadeel:** elke nieuwe beheerpagina moet de klasse zelf zetten.
  De test vangt het, maar het is een regel per pagina.
  De ruimte boven en onder de kolommen is die van de `Page.Body`, buiten de klasse, en blijft dus ruim.
  Ook het voorbeeld en de versie van een artikel (`/beheer/artikelen/[id]/voorbeeld` en `/beheer/artikelen/[id]/versies/[nummer]`) zijn compact, dus het artikel staat daar kleiner dan op de pagina van een bezoeker.
  De projecteigenaar koos dat op 2 november 2026, omdat de pagina's onder `/beheer` dan allemaal hetzelfde zijn en er geen uitzondering is om te onthouden.
- **Alternatieven:** een prop `density` op elk component (elk component kent het thema, en elk nieuw component moet het erbij doen); een tweede stylesheet voor het beheer (twee stijlen om gelijk te houden); `zoom` of een kleinere `font-size` op de wikkel (maakt ook de breedtes en de kleine tekst kleiner, en haalt de grenzen niet); de klasse op `body` of `html` (kop en voet van de site worden ook compact); één wikkel in `app/beheer/layout.tsx` (zie hierboven); de waarden in de klasse op de `Page.Body` (de root-layout kent het pad niet); de kop en de voet ook compact (de publieke site blijft zoals ze is); de dichtheid laten kiezen door de redacteur (een eigen issue, met opslaan).

## Een kolom van een tabel met tekst kan opvouwen onder de rijkop

- **Datum:** 2 november 2026
- **Besluit:** een kolom van `DataTable` met `appearance="text"` kan als `{ fold: true, name }` worden gegeven.
  Waar de tabel minder dan 44 rem breed is, verdwijnen de kop en de cellen van die kolom, en staat de tekst van de cellen op één regel in secundaire tekst onder de rijkop, in de volgorde van de kolommen.
  Waar de tabel ruimte heeft, is het een kolom en is de regel weg.
  Een tabel zonder zo'n kolom blijft zoals hij was, ook in zijn opbouw: alleen een tabel met een kolom die opvouwt krijgt een element eromheen, dat de ruimte meet.
- **Waarom:** de lijst van wedstrijden in het beheer (#592) heeft vijf kolommen op een brede pagina en drie op een telefoon.
  De projecteigenaar koos voor een kleine toevoeging aan de tabel boven een lijst met drie kolommen op elke breedte.
  De ruimte van de tabel zelf beslist, zoals bij de tabel om in te vullen (_Een tabel om in te vullen wordt een blok per rij waar hij niet past, naar de breedte van de tabel zelf_), zodat het klopt in een smalle kolom op een breed scherm.
  De verborgen cellen zijn weg voor een schermlezer (`display: none`), dus er wordt niets twee keer voorgelezen.
- **Nadeel:** de grens van 44 rem staat vast.
  De inhoud van de cellen staat dan twee keer in de pagina, één keer verborgen.
- **Alternatieven:** twee tabellen, een voor een breed en een voor een smal scherm; dat zet de gegevens twee keer in de pagina en een schermlezer leest ze allebei.
  Alleen drie kolommen op elke breedte, met de datum en de competitie onder de wedstrijd; dat verspilt de ruimte van een brede pagina.
  Een media query op het venster; die klopt niet in een smalle kolom.

## Een veld kan "niet verplicht" weglaten, en de wedstrijdschermen doen dat

- **Datum:** 2 november 2026
- **Besluit:** `Field`, `RadioGroup` en een kolom van `InputTable` hebben de eigenschap `hideOptional`.
  Die laat "(niet verplicht)" weg uit het label van wat niet verplicht is.
  - Het veld houdt zijn `required`, of het ontbreken ervan.
    Een schermlezer en de browser zeggen dus nog wat ze zeiden.
  - Zonder `hideOptional` verandert niets, dus alle andere formulieren blijven zoals ze zijn.
  - De wedstrijdschermen van het beheer gebruiken het overal.
- **Waarom:** een redacteur komt vaker en leert hoe het werkt, en in een formulier waar bijna alles leeg mag, herhaalt het woord zich in elk label.
  De projecteigenaar vroeg om schermen die korter en rustiger zijn (#615).
  Wat verplicht is, blijft verplicht voor HTML; alleen het woord verdwijnt.
- **Nadeel:** het scherm zegt niet meer welk veld leeg mag.
  De foutmelding zegt wat ontbreekt.
- **Alternatieven:** "(verplicht)" bij wat moet; dat draait de gewone staat om, en verandert elk formulier.
  Het woord overal weghalen; de publieke formulieren zijn voor lezers die het woord helpt.

## Een keuze uit twee waarden is een groep keuzerondjes, een keuze uit meer is een `Select`

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem heeft `RadioGroup`: een `fieldset` met een `legend` en twee of drie keuzerondjes naast elkaar.
  - De legenda, de hulptekst en de fout horen bij elkaar zoals bij een `Field`.
    De `id` is die van het eerste keuzerondje, zodat een link in de foutenlijst erheen gaat.
  - Het werkt zonder JavaScript en met het toetsenbord: de pijltjes lopen langs de rondjes.
  - Een keuze uit drie of meer waarden, zoals de status of de soort van een doelpunt, blijft een `Select`.
  - De wedstrijdschermen gebruiken het voor het team van een doelpunt en voor de verlenging.
- **Waarom:** bij twee waarden zie je allebei in één blik, en kiezen kost één tik in plaats van twee.
  Een keuzerondje is wat een schermlezer en de browser voor "één van twee" kennen.
  Het besluit over de schakelaar voor licht en donker (_Licht of donker: twee knoppen, drie toestanden, en een keuze gelijk aan het systeem wordt vergeten_) wees keuzerondjes af, omdat die keuze meteen werkt en geen veld van een formulier is.
  Dit is een veld dat het formulier verstuurt.
- **Nadeel:** de groep neemt meer ruimte dan een `Select`, en past niet bij lange keuzes.
  De fieldset heeft geen `aria-invalid`; de fout staat in tekst en hoort erbij met `aria-describedby`.
- **Alternatieven:** een `Select` voor twee waarden, zoals het was; die verbergt de andere waarde achter een tik.
  `SegmentedControl`; die is voor een keuze die meteen werkt, met JavaScript.

## Een veld en een lijst zijn even hoog, en een veld heeft een breedte die bij het antwoord past

- **Datum:** 2 november 2026
- **Besluit:** `Input` en `Select` zetten hun hoogte (`block-size`) op het token voor de hoogte van een knop, in beide maten.
  Een verhaal meet in de browser dat ze even hoog zijn, gewoon en compact (`Tokens/Dichtheid`).
  - `Input` heeft `width`: `default` (de hele regel, tot een maximum), `narrow` (een paar tekens, voor een score of een minuut) en `natural` (de breedte die de browser aan een datum of een tijd geeft).
  - `Select` heeft `width`: `default` en `natural` (zo breed als de keuze die hij laat zien).
  - Waar de browser `field-sizing: content` kent, past een smal veld zich aan de inhoud aan, en een lijst aan zijn keuze.
    De browsers die het niet kennen, houden een vaste breedte of de breedte die ze zelf geven; het staat in `@supports`.
  - Zonder `width` verandert niets.
- **Waarom:** in de compacte dichtheid was een `Input` 36,5 pixels hoog en een `Select` 36.
  Chrome geeft een lijst een regelhoogte van `normal` en neemt `line-height` niet over, dus alleen een minimale hoogte hield ze niet gelijk.
  Een score, een minuut en een tijd hebben geen veld van 30 rem nodig, en een rustig scherm laat dat zien.
- **Nadeel:** een vaste hoogte laat de tekst in een veld niet groeien als de tekstmaat toeneemt; de hoogte is in rem, dus ze groeit met de grootte van de letters in de browser.
- **Alternatieven:** `line-height` op de lijst zetten; Chrome negeert dat.
  De hoogte aan de inhoud overlaten, zoals het was.
  Een breedte in rem per veld; de maat hoort bij het antwoord, en een veld met een vaste breedte past niet bij een andere lettergrootte.

## Een knop met alleen een pictogram heeft een verplichte naam

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem heeft de pictogrammen `save` (een diskette) en `trash` (een prullenbak), en de knop `IconButton`.
  - `IconButton` laat alleen een pictogram zien en heeft een verplichte `label`.
    Die is zijn naam voor een schermlezer (`aria-label`) en de tekst die verschijnt als je er met de muis op blijft staan (`title`).
  - Hij is even groot als een `Button`, en zacht tenzij je iets anders kiest.
  - `Button` krijgt `icon="save"` voor "Opslaan".
    De bestaande knoppen veranderen niet.
- **Waarom:** een rij met "Weghalen" bij elk doelpunt is onrustig, en een prullenbak kent iedereen.
  Een naam die verplicht is, voorkomt een knop waar een schermlezer niets van zegt.
- **Nadeel:** `title` verschijnt niet met het toetsenbord of bij aanraking, dus de prullenbak moet zonder woorden duidelijk zijn.
  Daarom is het pictogram alleen voor wat iedereen kent.
- **Alternatieven:** een knop met tekst zoals het was; dat herhaalt het woord in elke rij.
  Een pictogram met tekst; dat is even breed als de tekst.
  Een eigenschap op `Button` die de tekst verbergt; dan verandert `Button` voor elke gebruiker, en de naam is niet verplicht.

## Een rij van een tabel om in te vullen heeft twee regels, een nummer en een prullenbak

- **Datum:** 2 november 2026
- **Besluit:** een rij van `InputTable` heeft een of twee regels velden, naast het nummer van de rij en de knop om haar weg te halen.
  - Elk veld heeft zijn eigen zichtbare label, met de rij erin voor een schermlezer ("Minuut, doelpunt 2").
    De kolomkoppen zijn weg, want twee regels delen geen koppen.
  - Een kolom kiest zijn regel (`line`) en zijn ruimte (`width`: `default`, `narrow` of `natural`).
  - De rijkop is het nummer ("2"), met de naam voor een schermlezer ("Doelpunt 2"); de knop heet "Doelpunt 2 weghalen".
  - Een veld is een `control` in een `Field`, of een `group`, zoals een `RadioGroup`.
  - Een veld dat niet bij de rij past is `hidden`: het is niet te zien en gaat niet mee met het formulier, maar het houdt wat erin stond.
    De tabel zet het in een `fieldset` die `disabled` is, dus ook een groep gaat niet mee.
  - Waar de tabel smaller is dan 40 rem, is elke rij een blok met het nummer en de knop bovenaan.
    De breedte is die van de tabel zelf, zoals eerder.
- **Waarom:** de projecteigenaar wil een doelpunt op twee regels, eerst de minuut, de blessuretijd en de soort, dan het team en de speler (#615).
  Dat past niet onder kolomkoppen, en een veld dat wisselt tussen een lijst en een naam heeft een plek nodig waar het niet meetelt als het niet past.
  Een gedeactiveerde `fieldset` is HTML en werkt zonder JavaScript.
- **Nadeel:** de labels staan in elke rij, ook bij een lange lijst.
  Een tabel met veel rijen is langer dan er een met kolomkoppen zou zijn.
- **Alternatieven:** de kolomkoppen houden met twee kopregels; de regels hebben dan niets met elkaar te maken.
  Een veld weghalen uit de pagina als het niet past; dan is wat de redacteur typte weg bij een vergissing.
  Een attribuut `disabled` op elk veld apart; dan moet de aanroeper het bij elk soort veld onthouden.
- **Later:** zie _Een rij van een tabel om in te vullen kan omhoog en omlaag_ (13 november 2026): de knop naast de prullenbak is er niet meer alleen.
- **Later:** zie _Een rij van een tabel om in te vullen kan op één regel staan_ (19 december 2026): een tabel kan kiezen voor één regel per rij, met de kolomnamen één keer erboven.
  Zonder die keuze blijft dit besluit gelden.

## Alle tabellen gebruiken één stel afkortingen voor hun kolommen

- **Datum:** 2 november 2026
- **Besluit:** de kolommen van alle tabellen hebben één stel afkortingen, met één letter per kolom, in één lijst in het designsysteem (`tableColumns`).
  - **De letters:** G gespeeld, W winst, G gelijk, V verlies, P punten, D doelpunten en S doelsaldo.
    A (assists) is gereserveerd voor de tabellen van de spelers (#493).
    GL, L, DV, DT en DS komen niet meer voor.
  - **De twee G's:** alleen G heeft twee woorden.
    G gespeeld staat vooraan van de cijferkolommen en G gelijk direct na W, dus de twee staan nooit naast elkaar.
    Een schermlezer hoort altijd het hele woord, een sorteerknop heet "G gespeeld" of "G gelijk", en de regel onder de tabel zegt wat elke letter is.
  - **Het doelsaldo is S**, van saldo, want D is al doelpunten en V is verlies.
    De waarden houden hun teken (+6, −2).
  - **De woorden zijn winst, gelijk en verlies**, overal.
    Dat zijn de woorden van `MarkRow` en `FormChart`, die W, G en V houden.
    De lijst van tegenstanders en `RecordTable` stappen over van gewonnen en verloren.
  - **De doelpunten** blijven in één kolom, D, met de score "voor–tegen" in de cel.
  - **De regel onder de tabel** noemt alleen de letters die de tabel heeft, in de volgorde van de kolommen.
    `tableLegend` schrijft hem uit de lijst.
  - **Eén plek:** `StandingsTable`, `TopScorersTable`, `RecordTable`, `DataTable` in de lijst van tegenstanders en de tabellen over het verloop van de wedstrijden nemen hun letters en woorden uit `tableColumns`.
    Een test legt de lijst vast en faalt als een letter twee woorden krijgt, met G als enige uitzondering.
    Wie een kolom toevoegt, neemt de letter uit de lijst, of kiest een letter die nog vrij is en voegt die toe.
- **Waarom:** dezelfde letter betekende niet overal hetzelfde.
  G was "gespeeld" in de stand en "gelijk" in de uitslagen, GL en L waren allebei "gelijk", en D was doelsaldo op de pagina van een club en doelpunten in de lijst van tegenstanders en bij de topscorers.
  De projecteigenaar wil één letter per kolom en koos ervoor om twee G's te accepteren in plaats van een teken of een tweede letter.
  W, G en V zijn ook de tekens van de uitslagen, dus een tabel en een rij uitslagen gebruiken dezelfde letters voor winst, gelijk en verlies.
  Eén lijst houdt de tabellen gelijk, ook de tabellen die er nog komen.
- **Nadeel:** G heeft twee betekenissen.
  Alleen de volgorde van de kolommen en de regel onder de tabel maken het verschil voor wie ziet.
- **Gevolg:** de kolommen worden smaller, want alle koppen zijn één letter (#630 bouwt daarop).
- **Alternatieven:** "=" voor gelijk (uniek en eenletterig, maar de uitslagen krijgen dan een ander teken dan de supporter kent); "Wed" voor gespeeld (de gewone kop in Nederlandse tabellen, maar drie letters en een bredere kolom); een bal als pictogram voor gespeeld (een nieuw pictogram dat moeilijker te lezen is); GL of L voor gelijk (twee letters, of een letter die van niets komt); een lege kop (niet toegankelijk); "±" of "+/−" voor het doelsaldo (geen letter, of drie tekens breed); gewonnen en verloren als woorden (dan moeten de uitslagen en het verloop mee).
- **Later:** zie _In de tabellen met de uitslagen van de club is het doelsaldo D, en staat P vóór D_ (2 november 2026).
  Het doelsaldo is D en niet S, dus D heeft twee woorden, doelpunten en doelsaldo, net als G; de test legt G en D vast als de enige uitzonderingen.
  DV, DT en DS komen alleen als een tabel de doelpunten voor, tegen en het saldo tegelijk toont, en geen tabel doet dat nu.
  De rest blijft: één lijst, `tableLegend`, de woorden winst, gelijk en verlies.
- **Later:** zie _`TopScorersTable` heeft de kolom D/W, en `tableColumns` heeft één afkorting van twee letters_ (7 november 2026): `D/W` is de uitzondering op één letter per kolom, en de test legt G, D en P vast als de letters met twee woorden.
- **Later:** zie _De tabel Per seizoen heeft kolommen naar de linie van de speler_ in `site.md` (11 november 2026): `tableColumns` heeft ook N nul en T tegendoelpunten, voor de tabel van een doelman.
  Het blijft één letter per kolom, en N en T waren vrij.
- **Later:** zie _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026): `tableColumns` heeft pictogrammen en geen letters meer, en de regel dat G, D en P twee woorden hebben vervalt.
- **Later:** zie _De kolom heet "de nul"_ in `site.md` (23 december 2026, #2493).

## Een donutdiagram heeft een plak per uitslag, en de tabel is de legenda

- **Datum:** 2 november 2026
- **Besluit:** het diagram van de kaart "Hoe vaak welke uitslag" heeft een plak per uitslag in de kleur van de uitkomst (groen, grijs, rood), zonder tekst rond de ring (#638).
  De tabellen eronder, een voor winst, een voor gelijk en een voor verlies, naast elkaar, hebben een vlakje in de kleur van elke plak en zijn voor de schermlezer de weergave van de cijfers.
  - `DonutChart` krijgt daarvoor een `tone` per plak (`positive`, `neutral` of `negative`, de `ChartTone` van de andere grafieken) en `labels={false}`, dat de tekst en de streepjes rond de ring weglaat.
    De `tone` van het diagram blijft voor de plakken die er geen hebben, en `title` mag ontbreken.
  - Plakken van één kleur lopen onderling van het zwakste tot de volle kleur, zoals nu, en het grijs van een gelijkspel begint bij 80%, zoals in `chart.css`.
    Met `ranked` gaat het diagram van goed naar slecht: het groen loopt van de sterkste kleur naar de zwakste, zodat de grootste winst en het grootste verlies allebei het sterkst zijn, en het bereik is groter, want de sterkste plakken gaan voorbij de volle kleur: tot 35% van de kleur van de tekst erdoor gemengd (`strengthsOf`).
    De kleur van de tekst is donker in licht en licht in donker, dus het contrast met het vlak wordt alleen groter; het zwakste blijft 70%, want daaronder haalt een plak geen 3:1.
    Zonder tekst is de ring een eigen, kleinere tekening (`bare` in `geometry.ts`), zodat hij de plek vult.
  - Het vlakje in de tabel is `DonutChart.Swatch`, dat dezelfde plakken en de plaats van zijn plak krijgt en daaruit dezelfde kleur en sterkte haalt (`strengthsOf`).
    Een rij van `DataTable` krijgt het als `marker` (voor de rijkop) en de uitkomst in woorden als `note` (alleen voor de schermlezer, "4–0, winst").
  - De drie tabellen staan in een `DataTable.Group`, die ze naast elkaar zet, 1,5 rem uit elkaar, zolang ze 5,5 rem breed kunnen zijn en anders onder elkaar.
    Het aantal staat als "4×" onder een kop `Keer` die alleen de schermlezer hoort (`hidden` op de kolom), want een kolomkop mag niet ontbreken.
- **Waarom:** een seizoen heeft zo'n acht tot twaalf verschillende uitslagen, en zoveel teksten passen niet rond een ring (ze schuiven tot 40 graden uit elkaar).
  De cijfers staan toch al in de tabel, en kleur is niet het enige: de tabel noemt de uitslag en de uitkomst in woorden.
  Eén functie voor de sterkte houdt het vlakje en de plak gelijk, ook als de regel voor de sterkte verandert.
- **Alternatieven:** drie plakken (winst, gelijk, verlies) met tekst rond de ring; alleen de grote plakken benoemen (een verborgen regel over wat er een naam krijgt); een eigen tabelonderdeel voor de uitslagen in plaats van `marker` en `note` op `DataTable` (een tweede tabel met dezelfde opmaak); één tabel met alle uitslagen onder elkaar (de eerste versie van deze pull request, tot de projecteigenaar drie tabellen naast elkaar vroeg); de groepen van één kleur een stukje uit de ring trekken (de ring wordt er onrustig van, dus de projecteigenaar liet het weer weg).
- **Later:** sinds 30 november 2026 staan bij Uitslagen geteld alleen zoveel tabellen naast elkaar als passen (#1777); zie _Bij Uitslagen geteld staan alleen zoveel tabellen naast elkaar als op één regel passen_.
- **Later:** sinds 30 november 2026 staan de aantallen rond de ring, tot en met 18 uitslagen (#1769).
  Zie _Een donut toont rond de ring alleen de waarden_.

## De baan van de schakelaar is een doorzichtige tint

- **Datum:** 2 november 2026
- **Besluit:** `--hf-colour-background-track` is `color-mix(in srgb, <zwart of wit> n%, transparent)`, in licht en in donker (#628).
  - **In licht** is het zwart met 6% (een schaduw van de ondergrond), **in donker** wit met 10% (een lichtere tint ervan).
    Zwart en wit laten de tint van de ondergrond intact, dus de baan blijft blauw op blauw en zand op zand.
    Een grijs, zoals grijs-400 met 20% (de eerste keuze, naast blauw-300 met 15% in donker), werd op een blauwe ondergrond grijs.
    `--hf-colour-black` is nieuw, als primitief naast `--hf-colour-white`: het is geen stap uit een schaal, dus het issue noemde het niet.
    De sterkte is op het oog gekozen, na twee keer te licht: eerst 15% en 10%, dan 20% en 15%.
    De baan was in licht tussen 1,09:1 (warm) en 1,33:1 (wit) van de ondergrond en in donker tussen 1,00:1 (sterk en warm, de baan was daar onzichtbaar) en 1,47:1.
    Nu is hij in licht 1,14:1 en in donker tussen 1,30:1 en 1,33:1.
    Sterker kan niet veel: de rand van de knop haalt 3:1 tegen de baan tot ongeveer 6% in licht en 12% in donker, en de letters van de andere keuzes (grijs-600) halen 4,5:1 tot ongeveer 7% in licht.
  - **De ondergrens** is 1,1:1 van de pagina en van elk vlak, zodat de baan als een groef te zien blijft.
    De verhoudingen voor de rand en de letters zijn er al bij 5%, en zeggen niets over de zichtbaarheid van de baan zelf, dus die ondergrens is onze keuze.
  - **De verhoudingen** gelden over de pagina, wit, `soft`, `strong` en `warm`, in licht en in donker: de rand van de knop 3:1 tegen de baan en tegen de knop, de letters van de opties 4,5:1 op de baan, en 4,5:1 voor de gekozen keuze op de knop.
    `segmented-control-css.test.ts` legt de baan met een kleine hulpfunctie over elk vlak en meet die uitkomsten, in plaats van één kleur.
  - **Zonder `light-dark()` of `color-mix()`** houdt de baan de oude vaste kleur: grijs-200, uit het blok `@supports not (color: light-dark(#000, #fff))` in `colour.css`.
    Elke browser met `light-dark()` kent ook `color-mix()`, dus één blok is genoeg.
  - **Een tint is geen stap uit een schaal:** wat de baan op een ondergrond wordt, verschilt per ondergrond.
    Dat nemen we aan, zoals bij de strepen.
- **Waarom:** de vaste baan was warm grijs en lag op een zachte kaart (blauw-50) op een koele blauwe ondergrond, en dat zag er mis uit.
  Een tint neemt de kleur van de ondergrond over, dus de baan past op de pagina en op elk vlak, ook een vlak dat er later bijkomt, zonder dat `Card` iets hoeft te zetten.
  In donker was de baan op de sterke en de warme kaart (blauw-800) even donker als de kaart en dus onzichtbaar; een lichte tint maakt hem daar wel een groef.
- **Nadeel:** de uitkomst is geen vaste kleur uit het palet, dus er is geen vaste tabelrij met een verhouding voor de baan: de test meet elke ondergrond.
- **Alternatieven:** een grijs of een blauw uit een schaal als tint (de baan wordt dan grijs of vlak op een blauwe ondergrond); een vaste kleur per vlak, gezet door `Card` (echte paletkleuren en eenvoudige metingen, maar elke nieuwe ondergrond vraagt een nieuwe regel); de baan laten zoals hij is; in donker een donkere tint (blauw-950, onzichtbaar op de pagina, die dezelfde kleur heeft); zwart in donker (dezelfde reden, en een groef die donkerder is dan de pagina bestaat niet).

## De tegel is een kaart die één link is, in een lijst van tegels

- **Datum:** 2 november 2026
- **Besluit:** het designsysteem heeft `Tile`, een kaart die één link is, en `Tile.Grid`, de lijst waarin tegels staan (#616).
  - **De tegel** is een `li` met een `Card` erin: een kop (`h2` tot `h4`, het niveau kiest de pagina) met daarin de link, een regel beschrijving en eventueel een pictogram vóór de tekst.
    De kop is de tekst van de link, dus de naam van de tegel is de naam van de plek, zonder woorden erbij.
  - **De hele tegel is aan te klikken** met één link: een leeg `::after` op de link bedekt de kaart.
    De focusrand staat om de hele tegel, op datzelfde `::after`, en de woorden van de kop hebben er geen eigen.
    Onder de muis krijgt de rand de kleur van een markering, zodat de tegel laat zien dat hij een link is.
  - **Het raster** zet de tegels naast elkaar zover ze passen, elk minstens 15 rem breed, en onder elkaar op een telefoon, zonder media query.
    De tegels in een rij zijn even hoog.
  - **Het pictogram** is een lijnpictogram dat ontbreken kan.
    Het is voor het oog en verborgen voor hulpsoftware, en het is nooit het enige teken van waar de tegel heen gaat.
    `Icon` kreeg er vier bij: `speech` (berichten), `document` (artikelen), `ball` (wedstrijden) en `chart` (bezoek), in dezelfde stijl als de andere.
  - **Het vlak** is het witte van `Card`; er is geen keuze.
- **Waarom:** een startpagina waar de bezoeker een plek kiest, is een lijst met koppelingen die niet zegt wat er te vinden is.
  Een tegel met een kop en een regel doet dat, en blijft één link, dus één Tab-stop, één naam voor een schermlezer en één focusrand.
  `Card` zorgt voor het vlak, de rand en de binnenruimte, zodat een tegel er bij de andere kaarten past en elke verandering daarin vanzelf meegaat.
  Een `ul` zegt aan een schermlezer hoeveel schermen er zijn.
- **Nadeel:** de tekst in een tegel is niet te selecteren, want het `::after` van de link ligt erover.
  Een tegel met een tweede link erin kan niet; dat is de bedoeling, want een tegel is één bestemming.
- **Alternatieven:** de hele tegel in een `a` (de kop, de beschrijving en het pictogram worden samen de naam van de link, die dan lang is en de beschrijving twee keer voorleest bij een lijst van koppen); een kaart met een knop of link eronder (twee Tab-stops voor één plek); een `Card` met `onClick` (werkt niet zonder JavaScript en niet met het toetsenbord); `:has()` om de rand van de tegel te tekenen als de link focus heeft (werkt, maar het `::after` van de link doet hetzelfde zonder een selector van de ouder); een eigen vlak per tegel, zoals `soft` of `warm` (de kleur zegt hier niets).
- **Later:** de koptekst van de tegel is in rust onderstreept, niet alleen onder de muis: zie _Links in de inhoud zijn onderstreept in rust en worden onder de muis altijd dikker_ (17 november 2026).

## De kaart of de cel bepaalt de verticale witruimte tussen wat erin staat

- **Datum:** 2 november 2026
- **Besluit:** een element of onderdeel zet zelf geen verticale witruimte naar buiten (#653).
  De container bepaalt de ruimte tussen zijn directe kinderen: `Card`, `Page.Cell`, `Page.Intro`, `Article`, de inhoud van `Disclosure` en elk element met `hf-flow`.
  Dat is de stroom, in `utilities/flow.css`, in een eigen laag `hf.flow` tussen `hf.components` en `hf.utilities`.
  Elk kind krijgt ruimte onder zich volgens wat het is: groot onder een kop, onder een groot blok en voor een kop of een lijn, gemiddeld onder de rest, en geen onder het laatste kind.
  De grote blokken staan in één lijst in `flow.css`: `table`, `DataTable.Group`, `StandingsTable`, `TopScorersTable` en `RecordTable` met hun legenda, `BarChart`, `DonutChart` los en als groep, `FormChart`, `InputTable` en `Tile.Grid`.
  Een tabel met een legenda is met zijn legenda één blok: tussen de tabel en de legenda staat de gemiddelde ruimte, en onder de legenda de grote.
  De legenda blijft een alinea en wordt geen `caption` onderaan: een tabel heeft één `caption`, en die is de naam van de tabel, die een schermlezer bij elke tabel voorleest; de afkortingen zijn voor een schermlezer al voluit in de kolomkoppen.
  Eén exemplaar krijgt een andere ruimte met de hulpklasse `hf-space-end-0`, `-xs`, `-s`, `-m` of `-l`, in de laag `hf.utilities`, die altijd wint.
  De regels voor het eerste en het laatste kind in `card.css`, `page.css`, `article.css` en `disclosure.css` zijn weg, en de inhoud van `Disclosure` is een gewoon blok, geen raster met `gap`.
- **Waarom:** een onderdeel kent zijn omgeving niet.
  Zette het zelf een marge, dan ontstonden gaten van 0, zoals onder de legenda van de kaart Stand.
  Met één regel in de container komt de ruimte vanzelf goed, en is een uitzondering één klasse.
  De laag maakt de volgorde van de regels vast, los van hoe specifiek een selector is.
  De ruimte staat alleen onder een kind, dus een hulpklasse op het element erboven zet altijd de hele ruimte.
- **Hoe:** `ArticleCard` zet `hf-space-end-xs` op zijn titel en `Article` zet `hf-space-end-l` op de regel met de auteur en de datum, zodat die twee de ruimte houden die ze hadden.
  `utilities/flow-css.test.ts` faalt als een kop, een groot blok uit de lijst, het kind voor een kop of het laatste kind een andere ruimte krijgt, als de tekst van een artikel geen extra grote ruimte voor een kop heeft, of als de hulpklassen niet in de laatste laag staan.
- **Alternatieven:** alleen hulpklassen op elk exemplaar (veel klassen, en een Builder vergeet ze).
  Ruimte boven elk kind, met `* + *` (dan werkt een klasse op het element erboven niet).
  Een flex-kolom met `gap` (één maat voor elke twee buren).
  Een klasse op elk groot blok in plaats van een lijst in `flow.css` (de regels staan dan niet meer op één plek).
  De legenda als `caption` onderaan de tabel, met `caption-side: bottom` (de legenda wordt dan de naam van de tabel).
  De gemiddelde ruimte onder een tabel met een legenda, zoals het issue eerst zei (de projecteigenaar koos op 2 november 2026 voor de tabel en de legenda als één blok).
  De grote ruimte onder de schakelaar boven de stand, zoals `segmented-control.css` zette (die regel is weg; de schakelaar krijgt de gemiddelde ruimte van de stroom).

## Boven een kop in een kaart of cel staat de grote ruimte, alleen in een artikel de extra grote

- **Datum:** 2 november 2026
- **Besluit:** het kind voor een kop of een lijn (`hr`) heeft de grote ruimte onder zich in een kaart of cel, en de extra grote in de tekst van een artikel (#653).
  Extra groot staat verder alleen tussen cellen.
- **Waarom:** de projecteigenaar wil extra groot zo veel mogelijk alleen tussen cellen.
  In een kaart zette een kop extra groot boven zich, zoals tussen "Van de redactie" en de titel van het artikel.
  Een lange tekst heeft wel een duidelijke pauze tussen de delen nodig.
- **Gevolg:** op Over ons, Privacy, Toegankelijkheid en Updates staat tussen tekst en de kop erna nu de grote ruimte in plaats van de extra grote.
- **Alternatieven:** overal extra groot, zoals het was.
  Overal groot, ook in een artikel.

## Alleen de stroom en de hulpklassen zetten een marge; stylelint bewaakt dat

- **Datum:** 2 november 2026
- **Besluit:** stylelint weigert in de CSS van het designsysteem `margin`, `margin-block`, `margin-block-start` en `margin-block-end` met een andere waarde dan `0`, behalve in `flow.css` en `space-end.css` (#653).
  De CSS van de documentatie (`docs/docs.css`) valt erbuiten.
  De ruimte tussen de eigen delen van een onderdeel komt van `gap`.
  Een marge die moet blijven, zoals een negatieve marge voor een focusrand, staat in een commentaar dat de regel voor die ene regel uitzet, met de reden.
  `padding-block` is alleen de binnenruimte van een vlak met een zichtbare rand of achtergrond, of van iets om aan te klikken, en nooit ruimte naar een buur.
  De reviewer kijkt dat na.
- **Waarom:** een regel die een machine controleert, blijft gelden zonder dat iemand eraan denkt.
  stylelint zit al in het project, en `reportNeedlessDisables` meldt een uitzondering die niet meer nodig is.
  Of een marge op de buitenkant van een onderdeel staat of op een deel ervan, kan stylelint niet zien.
  Daarom geldt de regel voor elke marge.
- **Hoe:** de regel is `declaration-property-value-allowed-list` in `stylelint.config.js`, met `null` voor de twee bestanden en voor de documentatie.
- **Alternatieven:** alleen een marge op de buitenkant van een onderdeel weigeren (stylelint ziet niet welk element dat is).
  Een test in Vitest met een lijst van bestanden (meer code voor hetzelfde).
  Ook `padding-block` weigeren (een kaart, een knop en een tabelcel hebben het nodig).

## De omzetting gaat in drie issues: de stroom, dan de elementen, dan de onderdelen

- **Datum:** 2 november 2026
- **Besluit:** #653 maakt de stroom, de hulpklassen, de regel in stylelint en de documentatie.
  Het zet een commentaar met #654 of #655 bij elke marge die er nog staat.
  #654 haalt de marges weg van de elementen en de tekst, en #655 die van de onderdelen en de formulieren.
  Daarna wijst geen commentaar meer naar een issue.
- **Waarom:** de stroom wint van de marges in de onderdelen, dus #653 verandert de site in één keer en alleen waar het moet.
  De pull requests daarna halen marges weg die in een kaart of cel al niets meer doen.
  Zo blijft elke pull request te reviewen.
  Splitsen per pagina past niet: de wijzigingen staan in gedeelde CSS en raken elke pagina tegelijk.
- **Alternatieven:** alles in één pull request (te groot om te reviewen).
  Per groep pagina's, zoals home, wedstrijden en statistieken (de CSS is gedeeld, dus dat kan niet los).

## Elementen en tekst zetten geen verticale witruimte naar buiten

- **Datum:** 2 november 2026
- **Besluit:** de basisstijlen en de tekst zetten geen verticale marge meer naar buiten (#654).
  Het gaat om `p`, `ul`, `ol`, `dl`, `blockquote`, `pre`, `figure`, `hr`, `fieldset`, `table` en de koppen `h1` tot en met `h6`.
  De ruimte tussen twee buren komt van de stroom (zie _De kaart of de cel bepaalt de verticale witruimte tussen wat erin staat_).
  De ruimte tussen de delen van een element komt van `gap`: een citaat en een ruime lijst zijn een raster met `gap` gemiddeld, en een figuur een raster met `gap` klein tussen zijn inhoud en zijn onderschrift.
  Twee marges blijven, elk met een reden bij de regel: het onderschrift (`caption`) van een tabel, omdat een `gap` een onderdeel van de tabel zelf niet bereikt, en de beschrijving (`dd`) van een lijst met beschrijvingen, omdat een `gap` geen ruimte tussen een beschrijving en de volgende term kan zetten zonder er ruimte tussen een term en zijn beschrijving bij te zetten.
  Een onderdeel dat zelf geen stroomcontainer is, krijgt de klasse `hf-flow` of een `gap`: `ErrorSummary` en de tekst in `RichTextEditor` de klasse, en `InputTable` een `gap`.
  Een story zonder container zet zijn voorbeeld in een element met `hf-flow`.
- **Waarom:** een element kent zijn omgeving niet.
  Zette een alinea of een kop zelf een marge, dan hing de ruimte af van wat er toevallig naast stond, en moest de stroom die marge overschrijven.
  Na deze omzetting is de stroom de enige plek, en stylelint bewaakt dat.
- **Niet gedaan:** de marge van `input`, `select` en `textarea` in `base/forms.css` blijft.
  Ze delen één regel, en de ruimte onder een veld hoort bij `Field`, het onderdeel dat #655 omzet.
- **Gevolg:** op de site verandert niets, op één plek na: op de pagina Artikelen van het beheer staat onder de lijst in de kaart 12 pixels minder ruimte, omdat de marge van de laatste alinea in het laatste item niet meer onder de lijst uitsteekt.
  In de stories staat onder het laatste element van een voorbeeld geen ruimte meer.
  Een scheidingslijn in een kaart of een cel heeft de grote ruimte aan weerskanten, zoals de stroom al zei, en niet de extra grote.
  Een figuur met een citaat heeft de kleine ruimte tussen het citaat en het onderschrift, in plaats van de gemiddelde.
- **Alternatieven:** de basiselementen een eigen `margin-block: 0` in elke kaart laten zetten (dan moet elk onderdeel het kennen).
  `hf-flow` op `body` of op elk onderdeel zetten (de stroom hoort bij een container die weet wat er in staat).
  Een `dd` zonder marge, met een wrapper om elke term en beschrijving (de HTML wordt omslachtiger voor een lijst die de site niet gebruikt).
- **Later:** zie _Onderdelen en formulieren zetten geen verticale witruimte naar buiten_ (3 november 2026).
  De marge van `input`, `select` en `textarea` in `base/forms.css` is weg; de ruimte onder een veld komt van het formulier of de groep, en de ruimte boven het veld van de `gap` van `Field`.

## De overgang van de schakelaar heeft een naam per plek

- **Datum:** 2 november 2026
- **Besluit:** de naam van de overgang tussen pagina's hoort bij de plek van de schakelaar, niet bij het onderdeel (#657).
  `SegmentedLinks` krijgt een optionele eigenschap `place`, een woord dat de pagina kiest, zoals `stand` op Wedstrijden of `statistieken` op Statistieken.
  Het component zet daarvan `hf-segmented-thumb-<plek>` voor de knop en `hf-segmented-option-<plek>-<nummer>` voor elke keuze, als custom properties (`--hf-segmented-thumb-name` en `--hf-segmented-option-name`), en `segmented-control.css` leest die in `view-transition-name`.
  Een schakelaar zonder plek heeft geen naam en doet niet mee.
  De site geeft elke schakelaar een eigen plek: `stand` (Wedstrijden), `statistieken`, `spelers`, `tegenstanders`, `tegenstander` (de pagina van een club) en `berichten` (`/beheer/berichten`).
  Dezelfde plek heeft dezelfde naam op elke versie van de pagina, dus een andere keuze, een ander seizoen of een andere competitie laat de knop schuiven.
  Een naam die maar één van de twee pagina's heeft, is niet gekoppeld: `::view-transition-old(*):only-child` verdwijnt meteen en `::view-transition-new(*):only-child` krijgt geen fade, zodat er geen schim van de oude knop of letters blijft.
- **Waarom:** de browser koppelt elementen met dezelfde naam op de oude en de nieuwe pagina.
  Met dezelfde namen op elke schakelaar vloog de knop van "Welke stand" onderaan Wedstrijden naar "Welke wedstrijden" bovenaan Statistieken, met de letters mee.
  Alleen de pagina weet of twee schakelaars dezelfde zijn.
  Het blijft CSS en een `style`, dus nog steeds een servercomponent zonder script, en de HTML verschilt alleen in de `style`.
- **Gevolg:** de HTML van een schakelaar met een plek heeft een custom property meer op de groep en een `style` op elke link.
  De tests van de pagina's en de rooktest lezen die opmaak.
  `segmented-control-css.test.ts` eist dat de namen uit die custom properties komen, en `e2e/segmented-places.spec.ts` dat de namen van de vier pagina's verschillen en bij een andere keuze gelijk blijven.
  Een pagina met twee schakelaars kan nu twee plekken geven; dezelfde plek twee keer op één pagina blijft fout, want een naam kan maar één element hebben.
  Hoogstens vier keuzes per schakelaar hoeft niet meer: een keuze krijgt een naam uit haar nummer, zonder grens.
- **Alternatieven:** de overgang laten beginnen op de nieuwe pagina, met de knop op de oude keuze (de nieuwe pagina kent de oude keuze alleen met een script in `pageswap` en `pagereveal`, dat we in #500 uitsloten, en het laat ook bij een wissel tussen verschillende schakelaars iets schuiven).
  `view-transition-name` alleen op de knop en niet op de letters (de letters liggen dan onder de knop).
  De overgang met een script uitzetten voor schakelaars op een andere plek (meer code, werkt niet zonder script).
- **Later:** zie _De schakelaar gebruikt geen overgang tussen pagina's_ (11 november 2026): de eigenschap `place` en de namen zijn weg.

## Onderdelen en formulieren zetten geen verticale witruimte naar buiten

- **Datum:** 3 november 2026
- **Besluit:** de onderdelen en de formulieren zetten geen verticale marge meer naar buiten, en de ruimte tussen hun eigen delen komt van `gap` (#655).
  Daarna wijst geen commentaar meer naar een issue.
  De ruimte tussen de delen van een onderdeel is een `gap` van het onderdeel zelf: `Match`, `DiscussionItem`, de tegel (`Tile`), de plek van een tabel met zijn legenda (`.hf-bar-place`), `DonutChart`, de editor en het formulier voor een link daarin, `Field`, `FieldGroup` en `RadioGroup`.
  Een optische correctie van 0,125 rem is een getal, ook als `gap`.
  `Field` zet het label, de hint en de fout in een blok van zichzelf, `hf-field-text`, met `gap` 0,125 rem, en het veld staat daaronder op `gap` klein.
  `RadioGroup` doet hetzelfde met de hint en de fout.
  Een `Form` met velden is een stroomcontainer, behalve een formulier van kaarten, dat een raster is: daar zou een marge bij de `gap` komen.
  Wat dichterbij of verder weg staat dan de stroom zegt, krijgt een hulpklasse: `FormChart` is een `hf-flow` met `hf-space-end-s` op de rij met letters en `hf-space-end-xs` op de toelichting, en een `CheckboxGroup` in een formulier met een knop krijgt `hf-space-end-s`.
  Vier marges blijven, elk met de reden bij de regel: de ruimte onder de `legend` van een fieldset (`FieldGroup`, `RadioGroup` en `CheckboxGroup`), omdat een `gap` de legenda niet bereikt; de marge van de open lijst van `Select`, omdat die lijst een popover buiten de stroom is; de ruimte onder de lijn van de navigatie in de header, omdat een `gap` ook tussen elke andere rij links zou komen; en de ruimte boven de links in de footer van `Page`, omdat een `gap` ook tussen de twee regels tekst zou komen.
  Een lijst met regels die elk een naam boven een `ShortMatch` hebben, is een raster met `gap` gemiddeld, in plaats van een marge boven elke naam.
  - **Later:** zie _Een naam bij een wedstrijd is een `dt` in een `dl`, met de `Match` in de `dd`_ (#1249): de naam staat sindsdien in een `dt`.
- **Waarom:** een onderdeel kent zijn omgeving niet.
  Zette het zelf een marge, dan hing de ruimte af van wat er toevallig naast stond, en moest de stroom die marge overschrijven.
  Met de `gap` van het onderdeel is de ruimte tussen zijn delen één plek, en wijst stylelint elke marge af die niet blijft.
- **Gevolg:** op de site verandert niets.
  We maten de plaats en de maat van elk element op 50 pagina's, in licht, op 390 en 900 pixels, voor en na de wijziging, op Wedstrijden, Statistieken, Tegenstanders en de schermen van het beheer.
  De meting vond één verschil, dat de wijziging zelf maakte: in het formulier van een concept in het beheer kreeg de eerste van twee knoppen naast elkaar de ruimte van de stroom.
  De eerste knop heeft nu `hf-space-end-0`, en de meting vindt daarna geen verschil meer.
  `DiscussionItem` houdt de 1 pixel die de titel in een regel tekst lager stond, als `padding-block-start` van het item.
  In de stories zijn er verschillen op een paar plekken, allemaal ruimte die weg is waar niets erboven of eronder staat: een los onderdeel heeft geen ruimte meer boven zich (`BarChart`, `Pagination`, `WikipediaCredit`), een formulier van kaarten heeft geen ruimte meer onder het laatste veld in een kaart, de rijen in de story Maten van knoppen en velden en in de story over gelijke hoogtes hadden de marge van het veld als ruimte tussen de rijen, een formulier met de editor heeft de ruimte van de stroom tussen de editor en de knop, en de `Honeypot` (die niemand ziet) is 4 pixels korter.
- **Alternatieven:** het label, de hint, de fout en het veld in één `gap` van 0,125 rem (het veld staat dan te dicht op het label).
  Een `grid` met `gap` op de fieldset en de legenda erin (de legenda is niet te bereiken met een `gap`).
  Een hulpklasse op elk veld in plaats van een stroom in het formulier (veel klassen, en een Builder vergeet ze).
  Een `Form` die altijd een stroom is (een formulier van kaarten is een raster, en de marges komen dan bij de `gap`).
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.

## Eén balk voor de subpagina's van het hoofdmenu en de schermen van een onderdeel

- **Datum:** 2 november 2026
- **Besluit:** er is één balkcomponent, `NavigationBar`, met twee standen (#651).
  - **In het menu:** zonder `label` is hij een `div` met de subpagina's van een onderdeel, alleen binnen `Navigation`, zoals hij was.
    De HTML is niet veranderd.
  - **Op zichzelf:** met een `label` is hij een `nav` met die naam, een band van rand tot rand tussen het hoofdmenu en de `Page.Body`.
    De plek rechts voor één knop die geen scherm is, zoals Uitloggen (`end`, uit #650), is er alleen in deze stand: het type staat `end` zonder `label` niet toe.
    `SectionBar`, `SectionBarItem`, `SectionBarProps` en `section-bar.css` zijn weg; de site gebruikt `NavigationBar` voor het beheer.
    De items blijven `subitems`, want die naam gebruikt de site al.
  - **De CSS** staat in `navigation.css`: de pillen, de rij en de kleur van de band in één regel voor beide, de marges uit `.hf-navigation-header`, de schaduw, `order` en het `grid-area` bij de balk in het menu, en de padding uit `--hf-page-inset` bij de balk op zichzelf.
    De balk op zichzelf hangt van niets af van `.hf-navigation-header`.
  - **Het einde van de rij:** de balk op zichzelf eindigt vanaf 66rem aan de rand van de kolom, in lijn met het hoofdmenu, en loopt onder 66rem door tot de rand van het scherm; de band zelf blijft van rand tot rand gekleurd.
    Op 20em en smaller loopt de rij om, met de eerste link in lijn met het menu.
- **Waarom:** de stijl van de submenubalk staat dan op één plek, en een wijziging aan de ene balk vergeet de andere niet.
  De balk op zichzelf heeft geen aanpassing aan het hoofdmenu nodig.
  Op een groot scherm staat Uitloggen zo in lijn met het menu erboven, en niet ver van alles aan de rand van het scherm.
- **Gevolg:** de balk van het beheer ziet er anders uit op drie plekken.
  Vanaf 66rem eindigt hij aan de kolom en niet aan de rand van het scherm.
  Onder 66rem loopt de rij door tot de rand van het scherm; die stopte 1rem ervoor, terwijl de balk in het menu wel tot de rand liep.
  Op 20em en smaller staat de eerste link op de plek van het menu; hij stond 8 pixels links daarvan, omdat `SectionBar` de lijst wel terugtrok maar het menu niet.
  Een balk op zichzelf zonder `end` heeft geen lijst die zo breed is als de balk, wat niemand ziet.
- **Alternatieven:** twee componenten die één stijlklasse delen (de dubbele opbouw en de dubbele tests blijven).
  `SectionBar` laten staan en alleen zijn CSS naar die van `NavigationBar` verhuizen (de twee verschillen in HTML en rol blijven op twee plekken staan).
  `Navigation` zelf een losse balk laten tekenen (het menu kent het onderdeel niet en heeft er geen reden voor).
  De rij van het beheer tot de rand van het scherm laten lopen (dan blijft er een extra stand voor de breedte in de ene balk, en een deel van de dubbele stijl).
- **Later:** 23 december 2026 (#2455): de balk op zichzelf schuift niet meer en is geen `ShortcutsRow`; zijn links breken af, aan het einde houdt hij de marge van de pagina, en met `tone="light"` is er een tweede, lichtere balk (zie _Het menu van het beheer heeft vier groepen in twee regels_ in `site.md`).
  De balk in het menu schuift zoals eerst.
- **Later:** zie _De regels van het beheer en het hoofdmenu met Beheer schuiven opzij_ (23 december 2026, #2462): de balk op zichzelf schuift weer, in een `ShortcutsRow`.

## Het menu van een keuzelijst met de opmaak van de site blijft binnen het scherm

- **Datum:** 3 november 2026
- **Besluit:** het open menu van een `Select` met `hf-select-styled` blijft binnen het scherm, aan alle kanten en op elke breedte (#668).
  De regels staan in `select.css`, binnen `@supports (appearance: base-select)`; een gewone `Select` houdt de lijst van de browser.
  - **Breedte:** het menu is minstens zo breed als het veld en groeit mee met de langste optie, tot het scherm min een marge van `--hf-space-xs`.
    Een lange optie breekt af op meer regels (`white-space: normal`, `overflow-wrap: anywhere`), en het menu krijgt geen horizontale schuifbalk.
  - **Kant:** het menu groeit naar rechts vanaf de linkerkant van het veld.
    Past dat niet, dan lijnt het uit met de rechterkant van het veld en groeit het naar links.
    Past ook dat niet, dan neemt het de ruimte tot de rand van het scherm aan de kant waar het groeit.
    Dat is `position-try-fallbacks` met eigen `@position-try`-regels.
    De breedte is `max-content` en krimpt niet tot de ruimte naast het veld, dus de browser ziet dat het menu daar niet past en gaat door naar de volgende regel.
    De minimumbreedte, zo breed als het veld, komt uit de standaardstijl van de browser.
  - **Hoogte en richting:** zie _Het menu opent onder het veld en omhoog alleen als het daar niet past, met alleen CSS_.
    Alleen het menu scrolt (`overscroll-behavior: contain`).
  - **Toetsenbord:** bij het openen staat de gekozen optie in beeld, en de optie met focus scrolt mee bij de pijltjes, Home, End, Page up, Page down en een letter.
    Dat doet Chromium zelf; de test controleert het.
- **Waarom:** het menu was bij een veld aan de rechterkant van de pagina breder dan het scherm: het groeide vanaf de linkerkant van het veld naar rechts en `inline-size` was zo breed als de langste optie (642 pixels in het verhaal met de lange optie), zonder grens.
  Een vaste maat past niet bij elk scherm, elke zoom en elke tekstgrootte; de ruimte op het scherm doet dat wel.
  Een menu dat nooit smaller is dan het veld, wordt niet verward met een ander veld, en een lange optie blijft leesbaar.
- **Nadeel:** een veld in de onderste helft van het scherm opende omhoog, ook als het menu eronder zou passen, omdat `most-block-size` de grootste ruimte koos en niet de eerste die past.
  Een kort menu zat dan boven het veld in plaats van eronder.
  Firefox en Safari zijn niet bekeken; zonder `base-select` houden ze de lijst die ze hebben.
- **Later:** zie _Het menu opent onder het veld en omhoog alleen als het daar niet past, met alleen CSS_.
  De kant en de hoogte van het menu zijn daar vervangen: onder eerst, geen `position-try-order: most-block-size` meer, en de plekken zijn andere dan hier genoemd (er zijn er drie, zonder een plek over de hele breedte van het scherm).
- **Later:** zie _Het open menu van een keuzelijst met de opmaak van de site toont hoogstens vijf en een halve optie_ (6 december 2026).
  Het menu heeft nu wel een vaste grens, in opties en niet in pixels; de rest van de breedte en het scherm blijft gelden.
- **Alternatieven:** precies zo breed als het veld (een lange optie wordt afgekapt of breekt in smalle regels, en het vinkje vraagt zelf ruimte).
  Een vaste maximumhoogte van ongeveer acht opties (een maat die we moeten onderhouden, en op een laag scherm nog te hoog).
  Alleen scrollen binnen het menu, zonder eis aan zoom (laat de zwaarste situatie ongetest).
  Alle keuzelijsten de opmaak van de site geven (een eigen issue).

## Het menu opent onder het veld en omhoog alleen als het daar niet past, met alleen CSS

- **Datum:** 8 november 2026
- **Besluit:** het open menu van een `Select` met `hf-select-styled` opent onder het veld als de hele lijst daar past, anders boven het veld als de hele lijst daar past, en anders aan de kant met de meeste ruimte, met de hoogte van die ruimte min een marge (#925, dat #689 overneemt).
  Het menu blijft zo hoog als de ruimte aan zijn kant (`max-block-size: stretch` van de browser) en heeft een `min-block-size` van `calc-size(max-content, min(size, <het halve scherm min het veld, min de marges>))`: minstens zo hoog als zijn inhoud, of als de helft van wat naast het veld overblijft als dat minder is.
  Is er onder het veld minder ruimte dan dat, dan past het menu daar niet en gaat de browser door met `position-try-fallbacks`: onder naar links, boven (`flip-block`) en boven naar links.
  `position-try-order: most-block-size` uit #687 vervalt, en de plek over de hele breedte van het scherm ook.
  Er is geen JavaScript.
- **Waarom:** #668 vroeg onder eerst, en de projecteigenaar koos dat opnieuw op 4 november 2026.
  Een kort menu hoort bij een veld in de onderste helft van het scherm onder het veld te staan.
  De eigen stijl van de browser zet `max-block-size: stretch` op het menu, dus het valt nooit buiten zijn gebied en de browser gaat nooit naar de volgende plek; de `min-block-size` laat het daar wel buiten vallen als de ruimte onder te klein is.
  De ruimte onder plus de ruimte boven is het scherm min het veld: is er onder minder dan de helft daarvan, dan is er boven meer, en gaat het menu omhoog.
  Een lijst die nergens past, blijft zo onder het veld als daar de meeste ruimte is, en anders gaat hij omhoog, in beide gevallen met de hoogte van die ruimte.
  Het menu wordt zo nooit eerst op zijn volle hoogte gelegd en daarna verkleind.
  Dat bleek nodig: met `max-block-size: none` zette Chrome (157) het menu daarna soms terug op de bovenkant, zodat de gekozen optie buiten beeld stond.
  JavaScript zou de kant meten bij het openen: meer code, een test erbij, en zonder hydratatie de verkeerde kant.
- **Nadeel:** `calc-size()` is nieuw (Chrome 129); zonder dat valt de regel weg en gedraagt het menu zich als de browser het zelf doet, op de kant met de meeste ruimte.
  Een lijst die nergens past is zo breed als de ruimte aan de kant waar hij groeit, en een veld in het midden met een zeer brede optie krijgt een menu tot de rand van het veld in plaats van het hele scherm.
  De seizoenen zijn kort, dus alleen het verhaal met de lange optie laat het zien.
  De CSS-test telt de plekken en leest de regels.
- **Alternatieven:** `most-block-size` houden (#687; de projecteigenaar wil dat niet).
  `max-block-size: none` met twee plekken die het menu verkleinen (het eerste voorstel in #925: Chrome scrolt de gekozen optie dan soms weg).
  Een vaste `min-block-size: 50dvb` (kiest bij 320 × 256 pixels de kant met minder ruimte).
  JavaScript dat de kant bij het openen meet.
  Een vaste maximumhoogte (zie #668).
- **Later:** de breedte-regels van _Het menu van een keuzelijst met de opmaak van de site blijft binnen het scherm_ gelden nog, behalve de plek over de hele breedte van het scherm.
- **Later:** zie _Het open menu van een keuzelijst met de opmaak van de site toont hoogstens vijf en een halve optie_ (6 december 2026).
  Het menu is nu hoogstens vijf en een halve optie hoog, en de `min-block-size` rekent met die grens; de richting blijft zoals hier.
- **Later:** zie _De grens van vijf en een halve optie werkt ook zonder `calc-size()`, de richting niet_ (7 december 2026).
  De ruimte naast het veld is nu een `max-block-size` met `100%` in plaats van `stretch` van de browser, en geeft dezelfde hoogte.
  De richting blijft zoals hier, en geldt alleen in browsers met `calc-size()`.

## Tabelcijfers in de keuzelijst met seizoenen

- **Datum:** 8 november 2026
- **Besluit:** het veld, het open menu en de opties van een `Select` met `hf-select-styled` gebruiken `font-variant-numeric: tabular-nums`.
  Het is een regel in `select.css`, niet in een algemene stijl.
- **Waarom:** het lettertype heeft proportionele cijfers als standaard, en daarin is een 1 veel smaller dan een 0 of een 2.
  Seizoenen als 1996/97 zijn zo merkbaar smaller dan 2004/05 en staan in de lijst onder elkaar scheef.
  De projecteigenaar wil dat ze even breed zijn, en vond dat de regel in #925 (eerst als proportioneel opgeschreven) het omgekeerde deed.
- **Alternatieven:** proportionele cijfers (het eerste voorstel in #925: gaten bij de 1 en wisselende breedte per seizoen).
  De cijfers van het hele lettertype tabelcijfers maken (raakt alle tekst).

## `DataTable` kan de plaats van een rij in een ranglijst tonen

- **Datum:** 4 november 2026
- **Besluit:** een rij van `DataTable` heeft de optionele eigenschap `position`, de plaats in een ranglijst vanaf 1 (#699).
  Heeft een rij een plaats, dan krijgt de tabel een kolom vóór de rijkoppen, met de kop `#` (`plaats` voor een schermlezer, in een `abbr` met de titel "Plaats").
  De cel heeft de klassen `hf-numeric hf-rank`, dus de plaats staat rechts uitgelijnd in de kleur van de markeringen, zoals in `TopScorersTable` en `StandingsTable`.
  - **Niet voor een tabel die sorteert:** de eigenschap werkt alleen in een gewone tabel.
    Een tabel met een sorteerbare kolom (`SortableDataTable`) toont de plaats niet, want na het sorteren klopt de volgorde niet meer met de plaatsen: `TableRows` slaat de cel dan over (`withPosition`).
  - **Geef een plaats aan elke rij of aan geen:** de component controleert het niet.
  - **`semibold` op een kolom** zet de cellen van die kolom in het gewicht van een naam (600), voor het getal waarop de lijst is geordend.
    De kop van de kolom blijft zoals hij is.
  - **P punten per wedstrijd** staat nu in `tableColumns` (`pointsPerMatch`): P heeft daarmee twee woorden, naast G en D.
    Ze staan nooit in dezelfde tabel, want de ene staat in de lijst met alle tegenstanders en de andere in de kaart Gemiddeld resultaat.
    De `#` van de plaats is geen kolom van `tableColumns` en staat niet in een legenda: de plaats is bekend uit de volgorde en de kop zegt "plaats" voor een schermlezer.
- **Waarom:** de top 10 op Tegenstanders heeft links, een gemiddelde en een aantal per club, en de plaats hoort in een eigen kolom met een kop.
  `TopScorersTable` heeft een speler en doelpunten, en `StandingsTable` heeft geen links en geen gemiddelde.
  Een `marker` bij de rijkop is een versiering voor een schermlezer en geen kolom, en 1 en 10 staan er niet recht onder elkaar.
  De site mag geen eigen `table` schrijven: de lint verbiedt HTML-elementen in de site.
- **Nadeel:** de eigenschap werkt niet met `sortable`, en de component zegt dat alleen in de beschrijving.
- **Alternatieven:** een eigen onderdeel voor ranglijsten (veel werk voor één kaart, en `DataTable` heeft alles al); de plaats in de eerste cel van de rij tonen als tekst (de rijkop is dan geen club meer); een `marker` met het getal (geen kolomkop, scheve uitlijning).
- **Later:** zie _In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam_.
  De optie `semibold` is vervangen door `key`: de cellen van die kolom hebben het zwaarste gewicht (700, niet 600), het kerngetal van de tabel.
- **Later:** sinds 21 december 2026 kan een tabel die sorteert rijnummers hebben (#2306); zie _Een sorteerbare tabel kan rijnummers hebben_.
  `position` blijft zoals het was, voor een ranglijst waarin de plaats met de rij meereist, en de twee samen geven een fout.

## Twee donutdiagrammen in een groep staan midden in hun eigen kolom

- **Datum:** 4 november 2026
- **Besluit:** in een `DonutChart.Group` met een klein diagram krijgt elke kolom het deel van de breedte dat de maximale breedte van zijn diagram inneemt, en staat elk diagram met automatische marges midden in zijn kolom (#700).
  - **Eén keer geschreven:** de breedtes van het diagram zonder tekst en van het kleine diagram zijn getallen in rem, `--hf-donut-bare-size` en `--hf-donut-small-size`, op de groep.
    De diagrammen lezen ze voor hun `max-inline-size`, en de eerste kolom leest ze voor zijn deel van de breedte (zonder de ruimte tussen de kolommen); de tweede kolom neemt de rest.
  - **Hetzelfde:** een groep zonder klein diagram (Voor en Tegen op Wedstrijden), de rest van de kaart en de maten van de diagrammen zelf.
- **Waarom:** de tweede kolom had precies de breedte van het kleine diagram, dus het had geen marge en zat tegen de rand van de kaart.
  Kolommen die de breedtes van hun diagram volgen, houden het diagram in het midden van zijn kolom, en een nieuwe maat past zich vanzelf aan.
- **Nadeel:** de verhouding gaat uit van het diagram zonder tekst naast het kleine diagram, zoals op de kaart "Hoe vaak welke uitslag".
  Een diagram met tekst rond de ring (hoogstens 20rem breed) naast een klein diagram krijgt een kolom die bij het diagram zonder tekst past.
- **Alternatieven:** de tweede kolom breder maken met een vaste maat (dan klopt de verhouding alleen bij één breedte van de kaart); het kleine diagram rechts of links uitlijnen (dan staat het nog steeds niet midden in zijn kolom).
- **Later:** zie _De kaart "Hoe vaak welke uitslag" toont de aantallen in de tabelkoppen, de competities in een tabel en de doelpunten in een diagram_ (#697) in `site.md`: de kolom van 7rem voor het kleine diagram is hier vervangen door een kolom die bij zijn breedte past.
- **Later:** sinds 30 november 2026 heeft het eerste diagram naast het kleine diagram waarden rond de ring (#1769).
  Zolang het die waarden heeft, tot en met 18 uitslagen, heeft de groep geen kolommen: elk diagram heeft een kleinste breedte, en past het niet, dan staat het kleine eronder.
  Met meer uitslagen is de eerste ring kaal en blijven de kolommen.
  Zie _Een donut toont rond de ring alleen de waarden_.

## In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam

- **Datum:** 4 november 2026
- **Besluit:** in een tabel is het zwaarste gewicht (het gewicht van nadruk) voor één ding: het kerngetal van de tabel (#704).
  Dat is de kolom waarop de tabel is geordend, of het antwoord dat de tabel geeft.
  De rij met het totaal heeft hetzelfde gewicht, met een dikkere lijn erboven.
  Koppen en rijkoppen zijn halfvet.
  De rij van onze club en de achternaam van een speler zijn dat niet meer vet.
  - **Naam:** de klasse is `hf-key` (eerder `hf-bar-value`, naar de balk) en werkt in elke tabel, ook zonder balken.
    De kolomoptie van `DataTable` en `SortableDataTable` is `key` (eerder `semibold`).
    Per tabel is hoogstens één kolom `key`; twee geven een fout.
  - **Gesorteerd:** in een tabel die de bezoeker kan sorteren, volgt het kerngetal de sortering.
    Voor de eerste klik, en zonder JavaScript, is de kolom met `key` het kerngetal.
    Sorteert de bezoeker op de eerste kolom, met de rijkoppen, dan heeft de tabel geen kerngetal: de rijkoppen zijn al halfvet.
    De sortering is ook zonder vet te zien en te horen, via de sorteerknop en `aria-sort`.
  - **Onze club:** de rij van sc Heerenveen is herkenbaar aan de achtergrond, de kleur, de balk aan het begin en "(onze club)" voor een schermlezer.
    De punten in die rij zijn nog steeds het kerngetal.
  - **Waar:** `StandingsTable`, `RecordTable` (de punten en het totaal) en `TopScorersTable` (de doelpunten) gebruiken `hf-key`.
    `PlayerName` zet de achternaam op het gewicht van een rijkop, en de rijkoppen van `InputTable` zijn halfvet.
    Het onderschrift van een tabel en de letters in de legenda blijven op het gewicht van nadruk.
  - **De test:** `weight-css.test.ts` leest de CSS van de tabellen en faalt als een andere selector dan `hf-key`, de rij met het totaal (`tfoot`), het onderschrift en de legenda het zwaarste gewicht zet, of als iets anders dan een kop een gewicht zet dat niet `inherit` of normaal is.
- **Waarom:** vet betekende vijf dingen en dat leest niet als een regel.
  Met twee vette gewichten naast elkaar valt het verschil nauwelijks op, en een volledig vette rij nam het kerngetal zijn plek af.
  Nu valt het getal op waar een supporter naar kijkt: de punten in de stand, de doelpunten bij de topscorers, de kolom waarop hij zelf sorteerde.
  Onze rij blijft opvallen zonder gewicht, want de achtergrond, de kleur en de balk dragen dat al.
- **Nadeel:** onze rij valt iets minder op in een tabel zonder balk, en een achternaam in een kaart is minder zwaar dan hij was.
- **Alternatieven:** de rij van onze club vet laten (dan valt de kolom met het kerngetal daar niet op).
  De naam `hf-ordered` en de optie `ordered` (past niet bij een kolom die een antwoord geeft in plaats van een volgorde).
  Een vaste vette kolom in een tabel die je kunt sorteren (dan staat vet soms op een kolom waarop de tabel niet is geordend).
  De achternaam op het zwaarste gewicht laten (twee vette gewichten naast elkaar in een rij).
  Eerst alleen de regel opschrijven en de code later (de code is klein en de regel zonder test loopt weer uit elkaar).
- **Later:** vervangt delen van drie besluiten.
  Zie de **Later:**-regels bij _Eén stel regels voor het gewicht van letters, met tokens die een bedoeling uitdrukken_ (28 oktober 2026), _Een spelersnaam is één component, met de voornaam gewoon en de achternaam vet_ (27 oktober 2026) en _De punten staan voor het doelsaldo in de standtabel_ (26 oktober 2026, in `redactie.md`).
- **Later:** zie _Een achternaam en een getal aan het eind van een rij hebben overal hetzelfde gewicht_: de achternaam is overal het naamgewicht en het getal aan het eind van een rij overal het gewicht van een getal, ook buiten een tabel.
- **Later:** sinds 13 december 2026 is er één rijkop die niet halfvet is: de wedstrijd in de wedstrijden onder een doelpuntenmaker (#2049); zie _Onder een doelpuntenmaker is de wedstrijd de rijkop, en die ziet eruit als een gewone cel_.
  Voor de andere koppen en rijkoppen blijft het halfvet.
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): die uitzondering vervalt, want onder een doelpuntenmaker staat geen tabel meer.

## Een rij van de tabel met doelpuntenmakers heeft een of meer spelers

- **Datum:** 4 november 2026
- **Besluit:** een rij van `TopScorersTable` heeft de plaats, de doelpunten en een of meer spelers (`players`), niet meer één speler (#710).
  Bij meer dan één speler staan alle namen in één rijkop (`th scope="row"`), elk als `PlayerName`, gescheiden door een komma en een spatie.
  - **Het afbreken:** elke naam met zijn komma is één blok (`hf-top-scorers-name`, `display: inline-block`), dus de cel breekt tussen namen en niet in een naam: "Van der Meer" blijft heel.
    Is één naam breder dan de cel, dan breekt hij toch in zichzelf, zodat een smalle tabel niet breder wordt.
    Het blok staat bovenaan, zodat de plaats, de doelpunten en de balk op de hoogte van de eerste regel blijven.
  - **Een speler:** een rij met één speler geeft dezelfde HTML als voorheen, zonder blok om de naam.
  - **De doelpunten en de balk:** er is één cel en één balk per rij, en ze gelden per speler.
    Het component zegt dat niet in de cel: de plaats en de komma's maken duidelijk dat de spelers gelijk staan.
  - **De pagina:** de pagina kiest de rijen (zie _Spelers met evenveel doelpunten delen één rij in de korte tabel met doelpuntenmakers_ in `site.md`), en het verhaal heeft een voorbeeld met gedeelde rijen naast dat met één speler per rij.
- **Waarom:** de kaart op de pagina van een club werd te lang door spelers met één of twee doelpunten.
  Dat het component rijen met meer spelers neemt, houdt de samenvoeging op één plek: de pagina Spelers geeft rijen met één speler en heeft geen tweede tabel nodig.
- **Alternatieven:** een tweede component voor de korte vorm (twee tabellen met dezelfde kolommen en dezelfde balk); de speler als lijst in de cel (een lijst in een rijkop leest een schermlezer als losse items, en dit is één regel tekst); de namen laten breken waar ze willen (een naam valt uit elkaar).
- **Later:** zie _Spelers met evenveel doelpunten delen één rij in de korte tabel met doelpuntenmakers_ in `site.md` (4 november 2026): de korte vormen geven het component rijen met meer dan één speler.
- **Later:** zie _Een spelersnaam mag afbreken op een spatie, ook in een tabel_ (5 november 2026): het blok om elke naam (`hf-top-scorers-name`) en de regel "Van der Meer" blijft heel zijn weg.
- **Later:** zie _`TopScorersTable` heeft de kolom D/W, en `tableColumns` heeft één afkorting van twee letters_ (7 november 2026): met `showGoalsPerMatch` heeft elke speler een eigen rij, ook als een rij er meer had.

## `FormTimeline` zet uitslagen op een as van jaren, met `BarChart` en eigen labels

- **Datum:** 4 november 2026
- **Besluit:** er komt een onderdeel `FormTimeline` (map `form-timeline/`, naast `form-chart/`), geen variant van `FormChart` (#718).
  Het zet `BarChart`, `BarChart.Trend` en de sleutel samen, en weet niets van wedstrijden of seizoenen: het krijgt per plek een uitslag of niets (`results`), het jaar van de eerste plek (`firstYear`), hoeveel plekken bij één jaar horen (`placesPerYear`, standaard 2), het hoogste aantal uitslagen waarover de lijn middelt (`window`, standaard 4; elke uitslag heeft een punt, via `runningAverage` naast `movingAverage`) en de teksten (`title` en `scope`).
  - **`BarChart`** zet labels onder de plekken die de pagina kiest met `axis.labels`, een lijst van een plek en een tekst, in plaats van de vaste telling van `axisLabels`.
    Zonder die prop verandert niets aan de bestaande grafieken (zie _`BarChart` is standaard 4 rem hoog, en de lijn begint bij de eerste wedstrijd_ voor de hoogte).
  - **De labels:** `FormTimeline` zet een label onder het eerste jaar en daarna onder elk `labelEvery`-de jaar (standaard 5), in het midden onder de plekken van dat jaar, als de laatste twee cijfers ("90", "95", "00"; met 5 vanaf 2010: "10", "15", "20").
  - **De sleutel** (W winst (3 punten), G gelijk (1), V verlies (0)) staat in `FormKey`, een deel dat `FormChart` en `FormTimeline` delen en dat de woorden uit `tableColumns` haalt.
    **Later:** zie _`FormChart` krijgt de punten voor winst als eigenschap_ (1 december 2026): in `FormChart` kan de sleutel "W winst (2 punten)" zeggen.
    Het wordt niet los geëxporteerd en neemt een tekst mee in dezelfde alinea (`children`).
  - **Geen zin over de lijn:** de lijn is een hulp voor het oog, en de tekst na de sleutel (`scope`, in dezelfde alinea) zegt wat meetelt, zoals de competitie; het onderdeel noemt het laatste punt niet.
    De zin over de lijn van `FormChart` blijft, want daar is de lijn het kerngetal van de kaart.
- **Waarom:** de rij "Vorm", het aantal wedstrijden van het seizoen en het venster van 5 van `FormChart` passen niet bij een as van jaren; een variant met drie uitzonderingen zou een tweede onderdeel in één zijn.
  De delen die wel gelijk zijn (de staafjes, de lijn, de sleutel en de woorden) worden hergebruikt, niet gekopieerd.
- **Alternatieven:** een prop op `FormChart` voor de tijdas (de helft van de props geldt dan alleen voor één van de twee); een eigen grafiek zonder `BarChart` (dubbele code voor de staafjes en de lijn).

## De knop van de schakelaar schuift in de langste duur, en de letters gaan mee

- **Datum:** 4 november 2026
- **Besluit:** de knop van `SegmentedControl` en `SegmentedLinks` schuift in `--hf-motion-duration-medium` (0,4 seconde) in plaats van `-short` (0,2 seconde), en de letters van de gekozen keuze gaan in dezelfde duur over van gewone naar dikke letters (`font-weight`).
  De kleur van de tekst houdt de korte duur, zodat het aanwijzen met de muis niet achterloopt.
  Dezelfde duur geldt voor de overgang tussen pagina's zonder JavaScript.
  Bij minder beweging zijn de duren 0 s, dus de knop en de letters springen.
- **Waarom:** met JavaScript wisselt de schakelaar nu meteen (zie _De schakelaars wisselen met JavaScript in de pagina, en de links blijven de terugval_ in `site.md`), en bij 0,2 seconde was het schuiven nauwelijks te zien.
  De projecteigenaar koos 0,4 seconde na het uitproberen.
  De letters die meegaan, maken de wissel rustiger: het dikker worden springt niet meer.
- **Let op:** een overgang van het lettergewicht is een uitzondering op "wat nooit beweegt".
  Het kan hier omdat het lettertype variabel is (Atkinson Hyperlegible Next, 200 tot 800) en omdat een onzichtbaar exemplaar in dik de baan even breed houdt: de baan en de keuzes verschuiven niet, alleen de letters binnen hun keuze.
  Een lettertype dat niet variabel is, springt tussen de twee gewichten.
- **Alternatieven:** de duur laten staan (de knop schuift te snel om te zien); een eigen duur tussen 0,2 en 0,4 seconde (een token erbij voor één onderdeel); alleen de knop langzamer en de letters meteen (de letters springen terwijl de knop nog onderweg is).
- **Later:** vult _Beweging heeft vaste duren en curves, en valt bij minder beweging op één plek weg_ aan: de knop van de schakelaar is de tweede die de langste duur krijgt, en het lettergewicht van de gekozen keuze is een tweede uitzondering op "alleen kleur, doorzichtigheid en transformatie bewegen".

## `BarChart` is standaard 4 rem hoog, en de lijn begint bij de eerste wedstrijd

- **Datum:** 4 november 2026
- **Besluit:** `BarChart` is overal 4 rem hoog, ook als de grafiek ruimte heeft; dat was 4,5 rem, en 6 rem met ruimte (#718).
  De cijfers aan de zijkant en de bredere ruimte om de staafjes blijven bij een brede grafiek.
  De lijn van `FormChart` begint bij de eerste wedstrijd en middelt over de wedstrijden die er zijn, hoogstens 5, met `runningAverage`, zoals `FormTimeline`.
  De zin onder de grafiek noemt hoeveel wedstrijden het gemiddelde telt ("in de laatste 3 wedstrijden"), en "De lijn begint bij de eerste wedstrijd." staat er alleen zolang er niets is gespeeld.
- **Waarom:** de projecteigenaar wil dat de grafieken van het seizoen en van de club even hoog zijn en dat elke gespeelde wedstrijd een punt op de lijn heeft.
  Een prop voor de hoogte (`size="small"`, die in dit werk even bestond) is er dan niet meer nodig.
- **Voorlopig:** de projecteigenaar noemde dit "voor nu"; een andere hoogte voor een brede grafiek komt terug als er een reden is.
- **Nadeel:** de eerste punten van de lijn middelen over weinig wedstrijden en springen meer.
- **Alternatieven:** de hoogte als prop (`size`) naast een standaard van 6 rem; de lijn laten wachten op vijf wedstrijden (de vorm die er was, met "De lijn begint na 5 wedstrijden.").
- **Later:** vervangt "van wedstrijd 5 af" in _De lijn is het gemiddelde over de laatste 5 wedstrijden, als vloeiende kromme_ (27 oktober 2026).

## `Tooltip` is een eigen onderdeel dat de ouder aanstuurt, en `BarChart.Trend` geeft het `labels`

- **Datum:** 5 november 2026
- **Besluit:** er komt een onderdeel `Tooltip` (map `tooltip/`) dat een korte tekst toont op een plek in zijn ouder (#726).
  De plek is een afstand van links en van onderen, als deel van de ouder (0 tot 100), en de ouder bepaalt de grootte en wanneer de tooltip er is.
  Hij staat boven de plek, of eronder als er boven geen ruimte is, en blijft binnen de randen van de ouder; hij heeft geen pijl.
  De ouder kan zeggen dat er boven hem ruimte is (`overhang`, in pixels), en de tooltip mag daar overheen steken.
  Bij een andere plek schuift hij naar de nieuwe plek, met de korte duur van de bewegingstokens (dus meteen bij verminderde beweging).
  Hij reageert zelf niet op de aanwijzer (`pointer-events: none`), is `aria-hidden`, krijgt geen focus en meldt Escape via `onClose`.
  `placeTooltip` in `tooltip/placement.ts` rekent de plek uit en `Tooltip` meet de ouder en de tooltip in een `useLayoutEffect`.
  - **`BarChart.Trend` krijgt `labels`:** per plek de tekst van de tooltip, of `null` voor een plek zonder punt, even lang als `values`.
    Zonder `labels` is er geen tooltip en verandert er niets aan de lijn.
    De tekst komt klaar van de pagina: `FormChart` maakt de labels met `formatAverage` ("1,8"), want `BarChart` weet niets van voetbal en een functie als eigenschap kan niet tussen servercomponenten.
    De tooltip toont alleen de waarde, zonder eenheid en speelronde; die staan onder de grafiek en in de tabel.
  - **De aanwijzer zit in een eigen deel:** `TrendPointer` (`bar-chart/TrendPointer.tsx`) is de enige client-component van de grafiek en komt alleen in de pagina als er `labels` zijn.
    `nearestPoint` (`bar-chart/pointer.ts`) zoekt de plek met een punt die het dichtst bij de aanwijzer ligt, en slaat plekken zonder punt over.
    Op dat punt staat een stip, die dezelfde klasse heeft als de stip aan het eind van de lijn.
  - **De kleuren zijn die van de tekst, omgekeerd:** een vlak in `--hf-colour-text-default` met de tekst in `--hf-colour-background-surface`, zonder rand, in gewicht 500 (`--hf-tooltip-font-weight`).
    Een test (`tooltip-css.test.ts`) toetst de tekst op 4,5:1 en het vlak op 3:1 op elk vlak van de pagina, in licht en donker.
  - **De tooltip mag in de witruimte boven de grafiek:** `TrendPointer` geeft `overhang` 16 pixels mee.
    Zoveel witruimte zit er minstens boven de grafiek (de ruimte tussen de onderdelen van de kaart), en niets knipt de tooltip af, want de grafiek heeft geen `overflow`-regel.
    Er komt dus geen extra opvulling bij, en een punt vlak onder de bovenrand krijgt toch een tooltip erboven.
    Staat er boven de grafiek een eigen onderdeel dat dichter bij zit, dan hoort `overhang` kleiner.
- **Waarom:** de lijn toont een gemiddelde, maar de bezoeker kon de waarde op een punt nergens aflezen.
  Een eigen onderdeel is ook bruikbaar voor `DonutChart` of een andere grafiek, en houdt `BarChart.Trend` eenvoudig.
- **Later (5 november 2026, op verzoek van de projecteigenaar):** de tooltip had een licht vlak met een rand en sprong naar de nieuwe plek; nu is hij omgekeerd, vet (500) en schuift hij, en mag hij boven de grafiek in de witruimte.
- **Alternatieven:** de tooltip in `BarChart.Trend` zelf bouwen (niet te hergebruiken); een tooltip die om elk element heen past en bij hover en focus verschijnt (veel meer werk: focus, `aria-describedby` en een positie die live wordt berekend, en de grafiek heeft dat niet nodig); een functie die de tekst maakt (kan niet tussen servercomponenten); de speelronde of de uitslag ook in de tooltip (dubbel met wat eronder staat).
- **Later:** vult _Staafjes en lijn zijn algemene onderdelen, de grafiek van het seizoen zet ze samen_ (27 oktober 2026) aan: `BarChart.Trend` heeft nu een deel dat JavaScript nodig heeft, maar alleen met `labels`.

## De tooltip is voor de aanwijzer en aanraking, de grafiek blijft verborgen voor een schermlezer

- **Datum:** 5 november 2026
- **Besluit:** de grafiek blijft `aria-hidden` en krijgt geen bediening met het toetsenbord en geen plek in de volgorde van Tab (#726).
  De tooltip is een extra voor wie een muis, een pen of een scherm met aanraking heeft; zonder JavaScript is er geen tooltip.
  De pagina geeft dezelfde getallen als tekst (bij `FormChart`: een tabel in een `Disclosure`, met `averagesOf` en `formatAverage` uit het designsysteem, zodat de tabel en de tooltip met dezelfde getallen rekenen).
  - **Muis en pen:** de tooltip springt naar het dichtstbijzijnde punt zolang de aanwijzer boven de grafiek is, en gaat weg als de aanwijzer de grafiek verlaat en bij Escape.
  - **Aanraking:** een tik toont de tooltip, zijwaarts slepen verplaatst hem en een veeg omhoog of omlaag scrolt de pagina nog (`touch-action: pan-y` op de laag van de aanwijzer).
    Neerleggen van de vinger toont nog niets, want het kan het begin van een scroll zijn; de tooltip komt bij het loslaten of bij slepen.
    Hij blijft staan als de vinger loslaat, en gaat weg bij een tik buiten de grafiek of bij Escape.
- **Waarom:** een eigen bediening met pijltjes, een live-regio en een grafiek die niet meer verborgen is, is veel om te bouwen en te testen, en een tabel helpt iedereen, ook wie niet kan wijzen.
  Op een telefoon is er geen hover, en een tooltip die bij het loslaten weggaat, is verdwenen op het moment dat je de vinger wegneemt om te lezen.
- **Alternatieven:** een grafiek met bediening met het toetsenbord (veel meer werk, meer kans op fouten); alleen de tooltip zonder tekst (de waarde per speelronde is dan nergens als tekst te lezen); de tooltip alleen tonen zolang de vinger op het scherm ligt; geen ondersteuning voor aanraking (dan krijgt een telefoon alleen de tabel).
- **Nog niet:** een tooltip bij een knop of pictogram die op hover en focus verschijnt, en een tooltip bij de staafjes; daar komt een eigen issue voor als het nodig is.
- **Later:** zie _De regels voor grafieken staan in een hoofdstuk van de checklist, en een test meet de tonen_ (2 december 2026): wat hier over de grafiek en de tekst staat, is nu een regel van de checklist.
  De cijfers staan als zichtbare tekst.

## Een spelersnaam mag afbreken op een spatie, ook in een tabel

- **Datum:** 5 november 2026
- **Besluit:** een spelersnaam breekt af op een spatie op elke plek waar de site hem toont, ook in de rijkop van `TopScorersTable` met meer dan één speler (#728).
  Een woord dat langer is dan de regel breekt overal (`overflow-wrap: anywhere` van `PlayerName`).
  - **Wat weg is:** het blok om elke naam met zijn komma (`hf-top-scorers-name`, `display: inline-block`) en het bestand `top-scorers-table.css`.
    De komma staat direct achter de naam, dus ze blijft bij de laatste regel van die naam.
  - **Wat blijft:** de uitslagen en getallen op één regel (`white-space: nowrap` op `td.hf-numeric` in een tabel die sorteert), en de spatie die niet afbreekt tussen de minuut en de naam in de regel met doelpuntenmakers van `Match`: een minuut hoort niet alleen aan het eind van een regel te staan.
- **Waarom:** de projecteigenaar vindt het te streng en het werkt op een telefoon niet goed: een lange naam laat de rij hoger worden of de kolom breder.
  Een naam die mag afbreken, laat de kolom met namen krimpen in plaats van de tabel te verbreden.
- **Nadeel:** een naam kan over twee regels staan, zodat "Van der" en "Meer" uit elkaar staan.
- **Alternatieven:** het blok laten staan (de rij blijft rustig, maar de naam bepaalt de breedte van de kolom); een spatie die niet afbreekt in de naam zelf (dezelfde streng als het blok, maar dan in elke tabel en lijst).
- **Later:** vervangt de regel "Het afbreken" in _Een rij van de tabel met doelpuntenmakers heeft een of meer spelers_ (4 november 2026).
- **Later:** sinds 1 december 2026 breekt een woord van een naam in de eerste kolom van een `DataTable.More` met alle kolommen alleen als het breder is dan het vlak van de tabel; zie _Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift_ (#1813).
- **Later:** sinds 6 december 2026 krijgt een naam van een speler nooit een koppelteken (`hyphens: manual` op `PlayerName`); zie _Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst_ (#1960).
  `overflow-wrap: anywhere` blijft.

## Een vinkje en een keuzerondje zijn 24 pixels groot

- **Datum:** 5 november 2026
- **Besluit:** het vinkje (`checkbox`) en het keuzerondje (`radio`) zijn 1,5 rem groot, 24 pixels, in plaats van 1,25 rem (#618).
  Een controle in de browser (`apps/site/e2e/admin-phone.spec.ts`) loopt de schermen van het beheer op 390 pixels af en meldt elk doel dat kleiner is dan 24 bij 24 pixels.
- **Waarom:** het vinkje van het filter op de pagina Berichten was 20 bij 20 pixels en haalde 2.5.8 niet.
  Het label eromheen is ook aan te raken, maar het vinkje zelf hoort het minimum te halen.
- **Nadeel:** het vinkje is iets groter dan de tekst ernaast.
- **Alternatieven:** alleen het beheer groter maken (twee maten om gelijk te houden); het label als doel laten gelden (het vinkje blijft te klein voor wie het zelf raakt).

## De uitleg van de lijn staat in de regel van de sleutel, en `FormTimeline` krijgt ook een tooltip

- **Datum:** 5 november 2026
- **Besluit:** de zin onder de grafiek van `FormChart` is korter en staat direct achter de sleutel, in dezelfde alinea: "**Lijn** gemiddeld aantal punten over 5 wedstrijden: nu 2,4." (#726).
  Zolang er niets gespeeld is, staat er "**Lijn** begint bij de eerste wedstrijd."
  Het getal is het aantal wedstrijden dat het gemiddelde telt: "over 1 wedstrijd", "over 3 wedstrijden", "over 5 wedstrijden".
  `FormTimeline` geeft zijn lijn ook `labels`, met `formatAverage` op het gemiddelde van elke plek, dus dezelfde tooltip als `FormChart`.
- **Waarom:** de projecteigenaar wil dat de sleutel en de uitleg van de lijn bij elkaar staan, en korter.
  Een tooltip hoort bij elke lijn die een gemiddelde toont, en de kaart "Resultaten sinds" heeft ook zo'n lijn.
- **Nadeel:** de kaart "Resultaten sinds" heeft geen tabel met de gemiddelden; de tooltip is daar alleen voor wie een muis, pen of aanraking gebruikt.
  De wedstrijden zelf staan wel in de lijst onder Wedstrijden.
- **Later:** vervangt "De zin onder de grafiek noemt hoeveel wedstrijden het gemiddelde telt" in _BarChart is overal 4 rem hoog_ (4 november 2026) en "alleen de kaart Verloop van het seizoen gebruikt hem" in de beslissing over de tooltip van #726 (5 november 2026): `FormTimeline` gebruikt hem nu ook.

## Lijnen in een kaart volgen de kaart via lokale eigenschappen

- **Datum:** 6 november 2026
- **Besluit:** elk vlak van `Card` zet `--hf-card-line` (de randkleur van het vlak), `--hf-card-line-strong` (een stap donkerder) en `--hf-card-line-graphic` (3:1 voor assen en pijlen), elk uit een kleurtoken met een waarde voor licht en donker.
  Onderdelen gebruiken ze als `var(--hf-card-line, <de huidige kleur>)`, dus buiten een kaart verandert er niets.
  Het transparante vlak zet ze niet.
  - **Volgen `--hf-card-line`:** de scheiding tussen rijen en de `hr` (`base/table.css`, `base/elements.css`), `record-table`, `input-table`, `news-item`, `discussion-item`, `match`, `short-match`, de hulplijnen en de ring zonder waarden van `bar-chart` en `donut-chart`.
  - **Volgen `--hf-card-line-strong`:** `Disclosure`, `Notice`, het formulier voor een link in de editor en `fieldset`.
  - **Volgen `--hf-card-line-graphic`:** de grond van `bar-chart`, de geleider van `donut-chart`, de pijlen van `breadcrumb` en de balk van een `blockquote`.
    **Later:** `Breadcrumb` is weg (#1142), dus de pijlen van `breadcrumb` zijn er niet meer.
  - **Blijven vast:** de randen van invoervelden, selects en tekstvakken (`--hf-colour-border-input`), de focusrand, de randen van de zachte knop en van een Tag met nadruk, de foutmeldingen, de balk van de huidige rij in `standings-table`, `pre` en `code`, de gegevens van grafieken (balken, lijn, schijven en hun omlijning), onderstrepingen en opsommingstekens.
  - **Kleur:** de reeks zand krijgt de stappen 400 en 500 (even licht als grijs 400 en 500).
    Rollen: `line-darker-surface[-strong|-soft|-warm]` en `line-graphic-surface[-strong|-soft|-warm]`.
    De grafische lijn haalt 3:1 tegen zijn vlak: wit 4,19 (licht) en 6,21 (donker), sterk 3,46 en 4,89, zacht 3,85 en 6,21, warm 3,47 en 4,89.
- **Waarom:** de lijnen in een warme kaart waren blauw of bijna onzichtbaar (rijscheidingen 1,09:1).
  Een eigenschap op het vlak houdt het binnen de kaart: een onderdeel buiten een kaart verandert niet, en een nieuw vlak hoeft alleen drie eigenschappen te zetten.
- **Alternatieven:** `--hf-colour-border-default` per vlak herdefiniëren (niet ingekapseld, en raakt ook onderdelen buiten kaarten); één waarde voor alle lijnen (rijscheidingen en omlijstingen willen niet dezelfde kracht); de lijnen van velden ook laten volgen (die moeten 3:1 halen en zijn geen versiering).

## Grafiekassen volgen een eigen waarde van 3:1

- **Datum:** 6 november 2026
- **Besluit:** assen, de grond en pijlen volgen `--hf-card-line-graphic`; de gegevens van de grafiek blijven vast.
- **Waarom:** een as betekent iets en moet 3:1 halen (1.4.11), en de grafieken van het seizoen staan op warme kaarten.
- **Alternatief:** de assen blauw laten (blauw in zand, wat de projecteigenaar niet mooi vindt).
- **Later:** zie _De regels voor grafieken staan in een hoofdstuk van de checklist, en een test meet de tonen_ (2 december 2026): ook elk gevuld deel haalt 3:1, en een test meet de tonen.

## Het rugnummer en een regel achter de naam zijn opties van PlayerName, en ShortPlayer vervalt

- **Datum:** 7 november 2026
- **Besluit:** `PlayerName` krijgt de optionele eigenschap `shirtNumber` en een regel achter de naam, die als `children` meekomt (#812).
  `ShortPlayer` vervalt: het onderdeel, zijn CSS, zijn story en zijn tests.
  - **Rugnummer:** weggelaten is geen rugnummer en geen kolom; `null` is een lege kolom, zodat de namen van een lijst op dezelfde plek beginnen; een getal staat in de kolom voor de naam.
    Een lange naam loopt door onder de naam, niet onder het nummer.
    Het nummer en de naam zijn voor een schermlezer één regel tekst, met een gewone spatie ertussen en zonder verborgen tekst.
    Zonder `shirtNumber` en zonder regel is de opmaak precies die van voorheen.
  - **De regel:** kleine, rustige letters op een eigen regel, in het gewone gewicht.
    Voor een schermlezer komt hij als eigen tekst na de naam, en de naam blijft één naam.
  - **`children` en niet een eigen eigenschap:** de projecteigenaar stelde `children` voor.
    Een naam met een regel erachter leest zo als een naam met een toelichting, zoals een `Card` of een `List.Item` zijn inhoud krijgt, en het component houdt één eigenschap minder.
    Het nadeel is dat `children` nu niet de naam vervangt; de documentatie en de prop-beschrijving zeggen dat het de regel erachter is.
    Een eigen `meta` zou duidelijker heten maar voegt niets toe, want niets anders kan hier `children` zijn.
  - **De lijst met lijntjes:** de kaart Selectie zet `PlayerName` in een `ShortFact`, dat de dunne lijnen en de ruimte tussen de regels al tekent, zodat de kaart er hetzelfde uitziet.
- **Waarom:** `ShortPlayer` had één gebruiker en was `PlayerName` met een kolom ervoor.
  Eén onderdeel voor de naam van een speler houdt het simpel, en een regel achter de naam kan er zo bij, voor de hoofdtrainers nu en voor het aantal seizoenen later (#811).
- **Alternatieven:** `ShortPlayer` laten staan als omhulsel om `PlayerName` (twee onderdelen die bijna hetzelfde doen).
  Een eigenschap `meta` voor de regel (zie boven).
- **Later:** sinds 26 november 2026 kan de regel met `lineBehind` ook direct achter de naam staan; zie _`PlayerName` zet een korte regel achter de naam met `lineBehind`_.
- **Later:** dit vervangt het onderdeel `ShortPlayer`, dat in _Op Spelers is de selectie de inhoud van de pagina, en de doelpuntenmakers staan in de zijkolom_ (`site.md`) de regel van de kaart Selectie was.
- **Later:** sinds 9 november 2026 heeft `PlayerName` ook `country`, een vlag tussen het rugnummer en de naam; zie _De vlag bij een speler zijn eigen SVG-tekeningen in `PlayerName`, met de landnaam als alt-tekst_.

## `TopScorersTable` heeft de kolom D/W, en `tableColumns` heeft één afkorting van twee letters

- **Datum:** 7 november 2026
- **Besluit:** `TopScorersTable` krijgt de optie `showGoalsPerMatch` en een tekst `goalsPerMatch` bij elke speler (#819), en `tableColumns` krijgt `goalsPerMatch`, met de afkorting D/W en het woord "doelpunten per wedstrijd".
  - **De kolom:** na de doelpunten, met D/W voor het oog en "doelpunten per wedstrijd" voor een schermlezer, en de waarde als tekst in de cel.
    De staaf blijft een aandeel van de topscorer.
  - **Een rij per speler:** met de optie splitst het component een rij waar spelers delen, en de spelers houden hun plaats en hun doelpunten.
    Zonder de optie blijft de tabel precies zoals hij was, met gedeelde rijen en de kolommen #, Speler en D.
  - **De regel onder de tabel:** met de optie staat er "D doelpunten, D/W doelpunten per wedstrijd" (`tableLegend`) en een zin die zegt wat D/W is: de doelpunten gedeeld door de wedstrijden die de speler speelde, ook als invaller, volgens de selectie op Wikipedia.
    Zonder de optie is er geen zin.
  - **De pagina kiest:** het component rekent D/W niet uit en weet niet wanneer het mag (zie _De doelpuntenmakers op Spelers tonen D/W waar de wedstrijden van elke speler bekend zijn_ in `site.md`).
  - **Uitzondering op één letter:** D/W is twee letters en een schuine streep.
    De test van `tableColumns` laat D/W toe en laat de regel voor G, D en P staan.
- **Waarom:** de projecteigenaar noemt de kolom D/W, en "D" zou niet zeggen wat het is, want D is al doelpunten.
  Twee spelers kunnen niet één D/W delen, dus de kolom vraagt een rij per speler.
- **Alternatieven:** een andere letter voor de kolom (de projecteigenaar koos D/W).
  Een regel achter de naam, zoals bij de hoofdtrainers (#812), die de gedeelde rijen laat staan.
- **Later:** dit vult _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_ (2 november 2026) aan met één afkorting van twee letters, en vervangt voor tabellen met de kolom het deel van _Een rij van de tabel met doelpuntenmakers heeft een of meer spelers_ (4 november 2026) dat rijen met meer dan één speler toestaat.
- **Later:** zie _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026): `goalsPerMatch` heeft een eigen pictogram, en de zin onder de tabel begint met "Doelpunten per wedstrijd" in plaats van "D/W".
- **Later:** zie _`TopScorersTable` sorteert op doelpunten en minuten per doelpunt_ (23 december 2026): `showGoalsPerMatch`, `goalsPerMatch` en het pictogram ervan zijn weg.

## De lettertypes zijn kleiner gemaakt en laden zonder verspringen

- **Datum:** 7 november 2026
- **Besluit:** Truculenta is een eigen, kleinere woff2 (latin en latin-ext) met de assen beperkt tot wat de CSS gebruikt, en de twee lettertypes boven de vouw worden vooraf geladen met terugvallettertypes die de maat van het echte lettertype hebben (#800).
  - **De assen:** gewicht 700–900 (koppen 800, labels 700, woordmerk 900) en breedte 115–125 (koppen 125 en 115, labels en woordmerk 125), gevonden met een zoekopdracht naar `font-weight` en `font-stretch` bij `--hf-font-family-display` in `typography.css` en de CSS van `heading`, `logo` en `page/shortcuts`.
    De optische maat staat vast op 24 (px), want de koppen zijn 16 tot 36 pixels groot en 24 zit in het midden: de koppen en het woordmerk zijn het grootst en vallen het meest op.
    Het bestand voor latin is 66,5 KiB, van 185 KiB (64% kleiner); latin-ext is 57,3 KiB, van 153,8 KiB.
  - **De opdracht:** Python met `fonttools` 4.60.2 en `brotli` 1.1.0, in een omgeving buiten de repository, dus geen dependency van de repository:

    ```sh
    python3 -m venv /tmp/fonts && /tmp/fonts/bin/pip install fonttools==4.60.2 brotli==1.1.0
    /tmp/fonts/bin/python - <<'PY'
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    files = 'node_modules/.pnpm/@fontsource-variable+truculenta@5.3.0/node_modules/@fontsource-variable/truculenta/files'
    for subset in ('latin', 'latin-ext'):
        font = TTFont(f'{files}/truculenta-{subset}-standard-normal.woff2')
        font = instancer.instantiateVariableFont(font, {'wght': (700, 900), 'wdth': (115, 125), 'opsz': 24})
        font.flavor = 'woff2'
        font.save(f'packages/design-system/src/fonts/truculenta-{subset}.woff2')
    PY
    ```

    Het bronbestand is dat van `@fontsource-variable/truculenta` 5.3.0, en een volgende versie van het package geeft met dezelfde opdracht dezelfde uitkomst.
    Wijzigt een token of een component een gewicht of een breedte buiten die bereiken, dan loopt de opdracht opnieuw met andere bereiken, en `fonts.css` krijgt dezelfde.

  - **De licentie:** `fonts/OFL.txt` staat bij de bestanden.
    De copyrightregel van het lettertype ("Copyright 2020 The Truculenta Project Authors") noemt geen Reserved Font Name, dus de aangepaste versie mag zijn naam houden.
  - **De terugvallettertypes:** `Truculenta Fallback` en `Atkinson Fallback` in `fonts.css`, op Arial (Arial Bold, Liberation Sans) met `size-adjust` en overrides voor ascent, descent en lijnruimte.
    De waarden komen uit de breedte van hoofdletters in Truculenta (gewicht 800) tegen Arial Bold, en van lopende tekst in Atkinson tegen Arial: Truculenta is 75,2% (breedte 115) en 81,8% (breedte 125) van Arial Bold, Atkinson 98,9% (Arial) en 99,3% (Arial Bold).
    Elke override is de maat van het lettertype gedeeld door de `size-adjust`.
    **Later:** op 9 november 2026 zijn de koppen van gewicht 800 naar 700 gegaan.
    Op 700 zijn de hoofdletters 0,4 tot 0,5% breder dan op 800, dus de percentages blijven staan (zie _Koppen op gewicht 700, een steilere schaal en een lichter menu_).
  - **Vooraf laden:** de site laadt Truculenta en Atkinson (latin, niet cursief) vooraf met `preload` van React in `layout.tsx`, met de adressen uit `preloadedFonts` in `@fansite/design-system/fonts`.
    Next.js zet ze als `Link`-header op het antwoord.
    Het adres is het gehashte adres van de bundelaar, hetzelfde als in `fonts.css`, dus het is één verzoek.
  - **Atkinson cursief:** de site gebruikt hem (`Emphasis` en cursief in artikelen), dus hij blijft.
    De browser haalt hem alleen op in een pagina met cursieve tekst, dus op de gemeten pagina's laadt hij niet.
  - **Het verschil in beeld:** door de vaste optische maat zijn de letters een fractie anders.
    De tekst is 0,5% of minder breder of smaller, ten hoogste 1,7 pixel: het woordmerk +1,7 pixel, een kop 1 +1,2 pixel, de andere koppen en labels -0,4 tot +0,1 pixel.
- **Waarom:** de lettertypes waren 218 van de 415 KiB op de homepage, en Truculenta alleen 185 KiB omdat het bestand drie assen heeft, terwijl de tokens twee breedtes en drie gewichten gebruiken.
  Het wisselen van lettertype gaf een layoutverschuiving (CLS 0,036 op de homepage op mobiel).
  Fontsource heeft geen bestand met precies de assen die we gebruiken (alleen gewicht: 58 KiB, optische maat: 69 KiB, breedte: 144 KiB), dus we maken zelf een kleinere versie.
- **Meting** (Lighthouse 13.6.0, mediaan van drie runs, lokale build met dezelfde gegevens, `devtools`-vertraging; `docs/prestaties.md` heeft de nulmeting van acceptatie): lettertypes op de homepage 219,5 KiB na 100,8 KiB, de pagina 424,6 KiB na 305,1 KiB, de CLS van de homepage op mobiel 0,036 na 0,000.
  De CLS van Spelers op mobiel is 0,061 (was 0,071): de verschuiving blijft bij de kolommen met kaarten (`div.hf-page-cells`), en dit besluit lost die niet op.
- **Nadeel:** een vaste optische maat verandert de letters een fractie, en de assen die niemand gebruikt zijn weg: een nieuw gewicht of een nieuwe breedte vraagt een nieuw bestand.
- **Alternatieven:** alleen vooraf laden en terugvalmaten (de CLS lost op, het gewicht niet); het breedte-bestand van Fontsource (144 KiB, de optische maat is weg, kleine letters zien er anders uit); een lichtere Truculenta zonder breedte (de koppen verliezen hun vorm).
- **Later:** dit vervangt voor Truculenta het besluit van 20 oktober 2026 dat de lettertypes uit Fontsource komen.

## Een gebeurtenis in een wedstrijd heeft een vorm én een woord, nooit alleen een kleur

- **Datum:** 7 november 2026
- **Besluit:** `MatchEventIcon` (#842) heeft voor elke soort gebeurtenis een eigen vorm: doelpunt, eigen doelpunt, gele, rode en geel-rode kaart, wissel, erin, eruit en een gemiste of gestopte strafschop.
  Wie geen kleuren ziet, kan ze toch uit elkaar houden.
  Het woord zelf, zoals "Gele kaart", schrijft de pagina die het pictogram gebruikt: het pictogram is standaard verborgen voor schermlezers, en met een `label` krijgt het een naam, voor de plek waar geen tekst naast staat.
  - **De vormen:** het doelpunt is een voetbal in twee kleuren (de kleur van een kop met vlakken in de kleur van het vlak; bij een eigen doelpunt de kleur van een verlies).
    Een kaart is een afgeronde rechthoek in de kaartkleur met een rand in de tekstkleur.
    De geel-rode kaart is een gele en een rode die half over elkaar liggen.
    De wissel is één pictogram met twee pijlen (omhoog groen, omlaag rood), en erin en eruit zijn die pijlen apart.
    De gemiste strafschop is een ring met een kruis.
  - **De draaiing:** alle pictogrammen staan 12 graden met de klok mee gedraaid, zoals in het ontwerp.
  - **De maten:** een maat bij gewone tekst en een grotere voor de strafschoppenserie (#848).
    Ze volgen de tekst, want de maat is in `em`.
  - **De contrasten:** de rand in de tekstkleur geeft de vorm 3:1 tegen elk vlak in licht en in donker; de gele vulling alleen haalt dat niet (1,7:1 op wit).
- **Waarom:** kleur mag nooit het enige verschil zijn (WCAG 1.4.1), en een pagina met vijf soorten gebeurtenissen naast elkaar wordt anders alleen een rij gekleurde stippen.
- **Alternatieven:** een gekleurde stip per soort (kleur is dan het enige onderscheid).
- **Later:** zie _Een wissel is één regel met één pictogram: "A voor B"_ (7 november 2026): staat er een woord naast het pictogram dat hetzelfde zegt, dan blijft het woord weg voor wie ziet, en hoort een schermlezer het in de verborgen tekst.
- **Later:** zie _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026): alle pictogrammen staan 8 graden gedraaid, niet 12.
- **Later:** zie _De bal van de kolomkoppen is de enige voetbal op de site_ (29 november 2026): het doelpunt is de bal van de kolomkoppen, en bij een eigen doelpunt zijn alleen de rand, vijfhoeken en naden in de kleur van een verlies.
- **Later:** zie _Eén onderdeel `MatchIcon` tekent de pictogrammen van wedstrijden en tabellen_ (29 november 2026): `MatchEventIcon` is nu `MatchIcon`, met namen in camelCase, en een eigen doelpunt heeft naast de rode kleur een pijl die terugdraait.
- **Later:** zie _De regels voor grafieken staan in een hoofdstuk van de checklist, en een test meet de tonen_ (2 december 2026): hetzelfde geldt voor elk deel van een grafiek.

## De kaarten bij een wedstrijd hebben twee kleurtokens, elk met een paar voor licht en donker

- **Datum:** 7 november 2026
- **Besluit:** er komen twee nieuwe kleurtokens, `--hf-colour-card-yellow` en `--hf-colour-card-red`, elk met een paar voor licht en donker.
  Het rood is rood-600 in licht en rood-400 in donker.
  Het geel is de nieuwe reeks `yellow` met twee stappen, 400 in licht (`#f2c200`) en 300 in donker (`#f5cd2e`), want het designsysteem had geen geel.
  De bal, de pijlen en het kruis gebruiken kleuren die er al zijn: de kop, het vlak, de uitkomst winst en verlies, en de tekstkleur.
  De tokens staan in `colour.css`, met een terugval voor een browser zonder `light-dark()`, en in de documentatie van de tokens.
- **Waarom:** de kaarten zijn de enige kleuren die het ontwerp nieuw vraagt.
- **Alternatieven:** de kleuren in het onderdeel zelf zetten (dan zijn ze niet te hergebruiken en staan ze niet in de tokens die de MCP-server laat zien).
- **Later:** sinds 23 december 2026 is de rode kaart in donker rood-700 (#2470); zie _De rode kaart is in donker donkerrood, en "rood" vervalt_.

## De balk Wedstrijdverloop toont de stand als gewone kleine tekst boven de balk

- **Datum:** 7 november 2026
- **Besluit:** `MatchScoreBar` zet de stand als gewone kleine tekst boven het stuk van de balk waar hij bij hoort, niet in de balk.
  De tekst staat er alleen als het stuk minstens een tiende van de balk breed is.
  Het onderdeel maakt een stuk per stand: groen als sc Heerenveen voor staat, grijs bij gelijkstand en rood bij achterstand, met een smalle scheiding in de kleur van de ondergrond.
  De kleur van een stuk is 80% van de kleur van de uitkomst, zodat elk stuk 3:1 haalt op elk vlak van een kaart in licht en donker (1.4.11).
  Het onderdeel krijgt per doelpunt de minuut, de blessuretijd en of sc Heerenveen er voordeel van heeft; een eigen doelpunt telt voor het andere team, en de pagina geeft het zo door.
  Twee doelpunten in dezelfde minuut geven geen stuk ertussen.
- **Waarom:** de balk is dun, en de cijfers erboven zijn dan altijd te lezen.
  Een schermlezer slaat de balk over en hoort per stuk de stand en de minuten, dus kleur is niet het enige teken.
- **Alternatieven:** de cijfers in de balk (te klein, en in donker niet altijd leesbaar).
- **Later:** zie _Met grote tekst past de pagina van een wedstrijd op een telefoon_ (5 december 2026): de stand staat er ook alleen als hij bij de grootte van de tekst in zijn stuk past.
  Een stuk van een tiende blijft de ondergrens.
- **Later:** zie _Elke uitslag van een wedstrijd noemt de thuisclub eerst_ (22 december 2026): de stand boven de balk en in de zin noemt de thuisclub eerst, en de zin noemt de clubs.
  De stukken, de kleuren en de breedte waarop de stand verschijnt, blijven zoals ze zijn.
- **Later:** 23 december 2026 (#2452): de kop "Wedstrijdverloop" boven de balk is alleen nog voor een schermlezer.

## De balk Wedstrijdverloop loopt bij een verlenging door tot 120 minuten

- **Datum:** 7 november 2026
- **Besluit:** bij een verlenging loopt de balk door tot 120 minuten, met een stippellijn waar de verlenging begint.
  Onder de balk staat elke 15 minuten een markering met het getal.
  De blessuretijd van 45, 90 en 120 krijgt een beetje ruimte op de balk, zodat een doelpunt in 90+2 niet op 90 valt.
  Meer blessuretijd dan de ruimte past, komt aan het eind van die ruimte te staan.
- **Waarom:** de pagina blijft daardoor één balk, ook bij een beker.
- **Alternatieven:** een tweede balk voor de verlenging.
- **Later:** zie _Met grote tekst past de pagina van een wedstrijd op een telefoon_ (5 december 2026): de markering staat er elke 15 minuten, maar het getal alleen als er ruimte voor is.
  De verlenging, de stippellijn en de ruimte voor de blessuretijd blijven zoals ze zijn.

## De opstelling staat als veld, uit de formatie en de volgorde van de spelers

- **Datum:** 7 november 2026
- **Besluit:** `MatchPitch` (#846) tekent de opstelling van beide teams op een veld.
  De keeper staat vooraan in de lijst, daarna komt de formatie rij voor rij, en elke rij is gelijk verdeeld.
  Een rij van vijf of meer spelers krijgt wat meer ruimte aan de zijkant.
  Een positie per speler leggen we niet vast (#855): het veld rekent de plaats uit de formatie en de volgorde van het formulier.
  Een team zonder formatie, of met een formatie die niet bij de elf spelers past, staat niet op het veld.
  Een zin zegt dat, en de lijst onder het veld noemt de spelers.
  `PitchPlayer` is één speler: een rond vlak met het rugnummer, een ring met de minuten gespeeld, merken voor een doelpunt, een kaart, eruit gewisseld en de aanvoerder, en de achternaam eronder.
  Voor een schermlezer is het veld een lijst per team, "Opstelling `<team>`, `<formatie>`", met één zin per speler in de volgorde van de formatie.
  De tekening is verborgen, en elk merk staat als woord in de zin.
- **Waarom:** de ring om een speler laat de minuten al zien, dus een aparte tijdlijn per speler voegt weinig toe.
  Het veld laat in één blik zien wie waar stond, en de lijst blijft voor wie het veld niet kan zien.
- **Alternatieven:** een minuutas met banen per team (#853) en een balk per speler (#854), uit het ontwerp "Wedstrijdpagina versie 4".
  Een positie per speler opslaan (#855) vraagt nieuwe velden in het formulier.
- **Later:** zie _Het veld is zo groot als er teams op staan_ (8 november 2026): een team zonder bruikbare gegevens staat niet meer op een leeg stuk veld.
  Het andere team staat dan op een half veld, en zonder team is er geen veld.
  Een team zonder formatie heeft een eigen zin, apart van "past de formatie niet bij de spelers".
  Zie ook _Een rij van de opstelling loopt van links naar rechts, in de richting van de aanval_ (13 november 2026): de volgorde binnen een rij is nu vastgelegd.
- **Later:** zie _Een rij van vier staat breder op het veld_ (25 november 2026): ook een rij van vier krijgt meer ruimte.
- **Later:** zie _Het rondje van de tegenstander is gevuld met de clubkleur_ (26 november 2026): een tegenstander met een kleur heeft geen open rondje meer.
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ (30 november 2026): de lijst onder het veld noemt alleen nog de spelers van een team dat niet op het veld staat.
- **Later:** sinds 13 december 2026 staat een rij niet meer overal op één lijn: zie _Op een te smal veld breken de rijen in regels van twee_.
- **Later:** 20 december 2026 (#2223): bij twee of meer doelpunten van een speler staat het aantal bij de bal op het veld.
  Eigen doelpunten tellen apart en hebben een eigen merk.
  Heeft een speler beide, dan staan de twee merken naast elkaar boven het rondje, omdat ze niet tussen de kaart en de speler ernaast passen.
  Alle spelers van zijn ploeg krijgen die ruimte, zodat de rondjes van een rij op één lijn blijven.
  Waarom: meer ballen passen niet bij de merken in de hoeken van een klein rondje, en overlappende ballen zijn niet te tellen.
  Alternatieven: een bal per doelpunt in rijen onder het rondje (de naam zakt en de rijen worden onrustig); overlappende ballen boven of onder het rondje (vanaf drie moeilijk te tellen); altijd één bal (zegt niet hoe vaak); de twee merken rechtsboven (ze bedekken dan de kaart).

## Het veld staat rechtop op een telefoon en ligt vanaf een breedte van 40 rem

- **Datum:** 7 november 2026
- **Besluit:** het veld staat rechtop, met sc Heerenveen onderaan, zolang het onderdeel smaller is dan 40 rem.
  Vanaf 40 rem ligt het, met sc Heerenveen links.
  Het onderdeel meet zijn eigen breedte (een container query), niet die van het scherm.
  Bij een formatie met vijf spelers in een rij of vijf rijen passen de namen niet op een smal veld.
  Ze gaan dan weg, en een zin verwijst naar de lijst eronder.
  Op een veld breder dan 36 rem staat "eruit 62'" onder de naam.
  Een lange naam gaat over twee regels met afbreking en eindigt dan op "…".
- **Waarom:** een naam die niet past is slechter dan geen naam, en de lijst blijft altijd beschikbaar.
- **Eigen keuzes bij het bouwen:**
  - de keeper en de rijen van de formatie liggen gelijk verdeeld over de helft van het team, zodat geen rij minder ruimte voor de namen heeft dan een andere.
    Het rechtopstaande veld is 5 bij 11, en de vlakken zijn kleiner (2 in plaats van 2,25 rem) zodra het onderdeel smaller is dan 18 rem.
    Op een telefoon van 320 pixels breed valt dan de naam van een speler niet meer onder de rij eronder.
    Zo smal is er tussen twee rijen ruimte voor één regel naam, dus een lange naam eindigt dan op "…" in plaats van over twee regels te gaan.
  - het liggende veld is 16 bij 9, en 3 bij 2 bij een formatie met een rij van vijf of vijf rijen.
    Een kolom met vijf spelers heeft dan hoogte genoeg voor de namen, die onder de vlakken staan.
    Het ontwerp liet 2 bij 1 zien, waarbij de naam van een speler in een kolom van vier of vijf over het vlak eronder viel.
  - op het liggende veld mag een naam hoogstens zo breed zijn als de ruimte tussen twee rijen, want de rijen staan dan naast elkaar.
- **Alternatieven:** de namen altijd tonen en laten overlappen (ze haken dan in elkaar, en dat leest slechter dan geen naam); een schakelaar om de namen te verbergen (niet in dit issue).
- **Later:** zie _Het veld is zo groot als er teams op staan_ (8 november 2026): staat er één team op het veld, dan is het veld een half veld.
  Rechtop is dat even breed als het hele veld en half zo hoog; vanaf 40 rem is het even hoog als het hele veld en half zo breed, in het midden van de kaart.
- **Later:** zie _Het veld toont altijd de hele naam en wordt op een smal scherm hoger_ en _Elke rij op het veld is even hoog als eerst, en groeit alleen als een naam meer vraagt_ (30 november 2026): het veld verbergt en kapt geen namen meer, en de zin die naar de lijst verwijst is weg.
  Het veld heeft geen vaste verhouding meer: 5 bij 11, 16 bij 9 en 3 bij 2 zijn de maten als alle namen passen.
  Rechtop en liggend, de grens van 40 rem en "eruit 62'" onder de naam blijven.
- **Later:** sinds 13 december 2026 zijn de rondjes op een breed scherm groter, behalve op een veld van hoogstens 18 rem (#2073); zie _Op een breed scherm zijn de rondjes op het veld van een wedstrijd 48 pixels_.
- **Later:** zie _Het liggende veld loopt in een kaart tot de randen en toont namen in vakken van 76 pixels_ (23 december 2026): in een kaart heeft het liggende veld geen zijranden, een naam heeft een vak van hoogstens 76 pixels en de rijen staan verder uit elkaar.

## Het veld heeft twee eigen kleurtokens voor de grasmat

- **Datum:** 7 november 2026
- **Besluit:** er komen twee tokens, `--hf-colour-background-pitch` en `--hf-colour-background-pitch-stripe`, elk met een paar voor licht en donker.
  De grasmat is lichtblauw in licht (blauw-50) en het diepste blauw van de pagina in donker (blauw-950).
  De tweede streep ligt een halve stap naar het buurblauw toe.
  Het veld heeft tien strepen, afwisselend in die twee kleuren.
  De lijnen op het veld hebben de kleur van de grafische lijn van het vlak (`--hf-colour-line-graphic-surface`), die 3:1 haalt op de grasmat.
  De ring en de vlakken van de spelers gebruiken kleuren die er al zijn: de uitkomst winst voor de ring en de kleur van de knop voor het vlak van sc Heerenveen.
- **Waarom:** het veld moet in licht en donker afsteken van een kaart, en in donker is het vlak van een kaart (blauw-900) bijna hetzelfde als lichtblauw.
- **Alternatieven:** de grasmat uit de kleur van een bestaand vlak halen (in donker valt het veld dan weg in de kaart).
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: in donker is het zachte vlak nu bijna de kleur van de pagina, en de ene streep van het veld is er gelijk aan; de omlijning van het veld draagt het veld daar.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): het veld is lichtgroen (groen-100) in licht en het diepste groen (groen-950) in donker; de streep ligt een halve stap naar groen-200 en groen-900.

## De strafschoppenserie staat twee keer: als rij schoten per team en als tabel per ronde

- **Datum:** 7 november 2026
- **Besluit:** `MatchPenaltySeries` toont de serie als rij schoten per team, met het totaal in het kopfont, en daaronder als tabel met een regel per ronde en de kolommen Nr., sc Heerenveen, de tegenstander en Stand (#848).
  De rij laat in één blik zien hoe het ging, de tabel noemt de nemers en de stand.
  Na de vijfde ronde staat een open ruimte in de rij, want de rondes daarna beslissen de serie.
- **Waarom:** de tabel is de echte inhoud voor schermlezers, de rij is de snelle kijk.
  De rij is daarom verborgen voor een schermlezer, op de totalen na, die de naam van het team in de verborgen tekst hebben.
- **Alternatieven:** alleen een tabel.
- **Later:** zie _Elke uitslag van een wedstrijd noemt de thuisclub eerst_ in `designsysteem.md` (22 december 2026): de thuisclub staat eerst in de rijen, de kolommen, de stand en het bijschrift (#2374).
  `MatchPenaltySeries` heeft daarvoor de eigenschap `home`.

## "Naast" en "gestopt" staan ook in woorden

- **Datum:** 7 november 2026
- **Besluit:** in de tabel van `MatchPenaltySeries` staat bij een schot dat niet raak was "(naast)" of "(gestopt)" in kleine letters achter de speler, en elke cel begint voor een schermlezer met "Raak:", "Naast:" of "Gestopt:" (#848).
- **Waarom:** een doorgekruiste ring zegt niet wat er gebeurde, en kleur of teken is nooit het enige teken.
- **Alternatieven:** alleen het pictogram.
- **Keuzes bij het bouwen** (7 november 2026):
  - **De eigenschappen** zijn `headingLevel`, `opponent` en `rounds`.
    Een ronde heeft het schot van `ours` en van `theirs`, en een schot heeft de uitkomst `scored`, `missed` of `saved` en, als hij bekend is, de speler.
    Een team dat in een ronde niet schoot, heeft er geen: de cel zegt dan "Geen schot" voor een schermlezer.
  - **Zonder bekende speler** staat er "Speler onbekend", ook bij sc Heerenveen.
  - **De stand na elke ronde** telt alleen de schoten die raak waren.
    De rij en de tabel komen uit dezelfde som (`penaltySeriesFigures`), zodat ze niet kunnen verschillen.
  - **De tabel is smaller opgemaakt** dan andere tabellen: de cellen hebben minder ruimte aan de zijkant, zodat de namen op 320 pixels niet midden in een woord breken, en er scrollt niets zijwaarts.
  - **Het bijschrift** is onzichtbaar en zegt de eindstand: "Strafschoppenserie, stand 5–4".
    Het kopje Nr. heet voor een schermlezer "Ronde".
  - **De kaart eromheen** hoort bij de pagina: het onderdeel heeft een eigen kop en geen kaart, zoals `MatchScoreBar`.
- **Later:** sinds 5 december 2026 staat de tabel in `TableScroll` en schuift ze in haar eigen vak als ze niet past, zoals met grote tekst; op een kaart smaller dan 15rem breken de namen alleen tussen woorden (#1792).
  Zie _Met grote tekst past de pagina van een wedstrijd op een telefoon_.
  Bij gewone tekst past de tabel op 320 pixels nog, en breken de namen zoals eerst.

## Een wissel is één regel met één pictogram: "A voor B"

- **Datum:** 7 november 2026
- **Besluit:** in het verloop is een wissel één regel met één pictogram: "A voor B".
  Het woord "Wissel" en de twee pijlen zeiden hetzelfde, dus het woord gaat weg voor wie ziet; een schermlezer hoort "Wissel: A voor B".
  Hetzelfde geldt voor elk pictogram in `MatchTimeline`: staat er een woord naast dat hetzelfde zegt, dan blijft het woord weg.
  Een doelpunt, een eigen doelpunt, een kaart en een wissel hebben dus alleen het pictogram en de naam.
  Een gemiste en een gestopte strafschop hebben hetzelfde pictogram, dus die houden hun woord ("Gemiste strafschop", "Gestopte strafschop").
  Een doelpunt zegt "(strafschop)" of "(eigen doelpunt)" achter de naam, en een assist staat op een tweede regel in kleine letters.
- **Waarom:** een woord en een pictogram die hetzelfde zeggen, maken de regel langer zonder iets toe te voegen, en de schermlezer mist niets.
- **Alternatieven:** een regel voor wie erin komt en een regel voor wie eruit gaat.
- **Later:** zie _Bij een wissel staat "voor (naam speler)" kleiner op een nieuwe regel_ (8 november 2026): de wissel is niet meer één regel; "voor" en de speler die eraf gaat staan onder de regel met het pictogram.

## De minuut in het verloop staat in een pil: gevuld voor sc Heerenveen, open voor de tegenstander

- **Datum:** 7 november 2026
- **Besluit:** in `MatchTimeline` staat de minuut ("45+2'") in een pil.
  De pil van sc Heerenveen is gevuld met de kleur van een knop, en die van de tegenstander is open, met een rand in dezelfde kleur.
  Er staat geen clublegenda meer in het verloop, en de naam van het team staat niet meer op een regel van zichzelf.
  De verborgen tekst vooraan zegt het team, de minuut en de soort: "sc Heerenveen: Minuut 45 plus 2, Doelpunt (strafschop): ...".
  In forced colours is de gevulde pil `Highlight`, zodat het verschil blijft.
- **Waarom:** de pil zegt wiens gebeurtenis het is, en de naam van het team staat voor schermlezers in de verborgen tekst.
  Gevuld en open verschillen in vorm, dus kleur is niet het enige teken (WCAG 1.4.1).
- **Alternatieven:** de naam van het team onder elke regel (zoals in #831), of een clublegenda boven het verloop.
- **Later:** zie _De minuut in het verloop is een gewoon getal: vet voor sc Heerenveen, grijs voor de tegenstander_ (8 december 2026): de pil is weg, en het gewicht zegt wiens gebeurtenis het is.
  De verborgen tekst vooraan blijft zoals hij was.

## Het verloop verdeelt de gebeurtenissen over de helften, en de kop krijgt de doelpuntenmakers per club

- **Datum:** 7 november 2026
- **Besluit:** `MatchTimeline` zet de gebeurtenissen in drie blokken: "Eerste helft", "Tweede helft" en, met `extraTime`, "Verlenging".
  De helft volgt uit de minuut: tot en met 45 (ook 45+x) is de eerste helft, 46 tot en met 90 (ook 90+x) de tweede, en alles daarna verlenging.
  Zonder `extraTime` blijft een minuut na 90 in de tweede helft.
  De blokken staan naast elkaar vanaf 40 rem, gemeten aan de plek waar het verloop staat en niet aan het scherm, en verlenging staat er over de volle breedte onder.
  Een blok zonder gebeurtenissen zegt "Niets wat we bijhouden.".
  Elk blok is een genummerde lijst met een naam, onder een kop van `headingLevel` (standaard 3).
  `MatchHeader` krijgt `scorersFor` en `scorersAgainst`: per doelpunt de naam, de minuut, de blessuretijd en of het een strafschop of een eigen doelpunt was.
  Een eigen doelpunt staat bij de club die het doelpunt krijgt, met "(e.d.)", en een strafschop met "(str.)".
  Een schermlezer hoort de afkortingen uitgeschreven.
  De kop toont de uitkomst als pil ("Gewonnen", "Verloren", "Gelijkspel", na de strafschoppen als die er waren), en de regel eronder is "Na verlenging (na 90 minuten 1–1)" of "Na strafschoppen 5–4 (na verlenging 1–1)".
  Op een telefoon staan de naam en de doelpunten van een club op één regel, en vanaf 40 rem de namen links en rechts met de uitslag groot in het midden.
  De eigenschappen die er al waren (`afterNinetyFor`, `penaltiesFor` en de rest) houden hun naam.
- **Waarom:** de pagina van #831 en de stories blijven werken tot #850 de pagina bouwt, en een eigen doelpunt moet bij het team staan dat het doelpunt krijgt, zoals de uitslag het telt.
- **Alternatieven:** de helft als eigenschap van elke gebeurtenis (de pagina moet dan zelf de minuut uitzoeken), en de doelpuntenmakers uit de gebeurtenissen van het verloop halen (`MatchHeader` kent het verloop niet).
- **Later:** zie _De minuut van een doelpunt of een gele kaart mag onbekend zijn, die van een rode kaart niet_ in `hosting-en-data.md` (8 november 2026): een gebeurtenis zonder minuut staat in een vierde blok, _Minuut onbekend_, onder de andere, en `MatchHeader`, `Match`, `MatchSubstitutes` en `PitchPlayer` laten de minuut dan weg.
- **Later:** 29 november 2026 (#1718): "(e.d.)" en "(str.)" zijn "e.d." en "str." zonder haakjes, en de minuut staat vóór de naam, zie _De doelpuntenmakers boven de score volgen de doelpuntenregel_.
- **Later:** 23 december 2026 (#2452): de helften staan niet meer elk in een eigen kolom, maar lopen samen in twee even hoge kolommen, en de kop krijgt een regel en kan zonder feiten, zie _De kop van een wedstrijd is laag, met een regel boven de uitslag_ en _Het verloop loopt in twee even hoge kolommen_.

## De wissels per team tonen alleen wie speelde, en delen de stip en de boog met het veld

- **Datum:** 7 november 2026
- **Besluit:** `MatchSubstitutes` (#849) toont onder het veld de wissels van één team onder de kop "Wissels `<team>`": wie erin kwam, in welke minuut, voor wie en een doelpunt als hij scoorde.
  De lijst staat in de volgorde van de klok, ook als de gegevens anders binnenkomen, met blessuretijd op zijn plek (45+2 ligt tussen 45 en 46).
  Een speler op de bank die niet inviel, staat er niet bij, want het verslag legt hem nu alleen vast voor wie speelde.
  Een bank en een positie per speler zijn een idee (#855).
  Een team zonder wissels zegt "Geen wissels.".
  De stip en de boog zijn die van `PitchPlayer`: een rond vlak met het rugnummer en een ring die begint bij de minuut van invallen, met een spleet ertussen.
  Ze komen uit één onderdeel dat beide gebruiken (`PlayerDisc`), zodat de boog overal hetzelfde betekent.
  Onder de boog ligt hier geen grijs spoor, want een speler van de bank is er alleen vanaf zijn minuut.
  Een schermlezer hoort een lijst met een naam en één zin per wissel, zoals "Sven Kuipers, rugnummer 2, erin in minuut 62 voor Lars Dijkstra, doelpunt in minuut 85".
  De tekeningen zijn verborgen en elk teken staat als woord in de zin.
  `MatchSubstitutes.Group` zet de lijsten van twee teams naast elkaar vanaf 40 rem, gemeten aan de breedte van de groep, en anders onder elkaar.
- **Waarom:** de lijst laat zien wie het spel veranderde, en een bank die niet inviel zegt daar niets over.
  Dezelfde stip en boog als op het veld laten de lezer één teken leren.
- **Alternatieven:** de wissels in het veld zelf tekenen (de namen passen daar al niet altijd); een lijst met ook de spelers die niet inviellen (dat vraagt nieuwe velden in het formulier).
- **Later:** zie _Bij een invaller staan zijn doelpunten bij zijn naam en de wissel op een eigen regel_ (24 november 2026): de doelpunten staan achter de naam en de wissel staat op een regel eronder.
  De zin voor een schermlezer begint dus met de naam en de doelpunten en eindigt met "erin in minuut 62 voor Lars Dijkstra".
- **Later:** zie _De wissels staan eerder naast elkaar, met de thuisclub links_ (30 november 2026): de twee teams staan naast elkaar vanaf 22 rem in plaats van 40 rem.
- **Later:** zie _De bank die niet inviel staat als lijst onder de wissels_ (17 december 2026): een speler op de bank die niet inviel staat er wel bij, in een eigen lijst "Op de bank" onder de wissels (#855).
- **Later:** zie _De lijst van een team dat niet op het veld staat, toont doelpunten en kaarten in de vorm van de wissels_ (23 december 2026): de wissels tonen ook hun kaarten, en "str." bij een benutte strafschop.

## Bij een invaller staan zijn doelpunten bij zijn naam en de wissel op een eigen regel

- **Datum:** 24 november 2026
- **Besluit:** bij een invaller in `MatchSubstitutes` (#1626) staan zijn doelpunten op de regel van zijn naam, elk na een stip als pictogram met zijn minuut, en de wissel ("↑ 46' voor Lars Dijkstra") staat op een eigen, kleinere regel eronder.
  De regel met doelpunten breekt tussen doelpunten en nooit tussen een pictogram en zijn minuut.
  De verborgen zin volgt dezelfde volgorde: "Sven Kuipers, rugnummer 21, doelpunt in minuut 61, erin in minuut 46 voor Lars Dijkstra".
- **Waarom:** de doelpunten stonden direct achter de naam van de vervangen speler en leken van hem te zijn, terwijl ze van de invaller zijn.
- **Alternatieven:** de doelpunten op één regel met de wissel laten staan, maar vóór "voor" (de naam van de ander staat dan nog op dezelfde regel, en een rij met veel doelpunten wordt lang); de naam van de vervangen speler weglaten (dan zegt de lijst niet meer voor wie hij kwam, wat #849 juist wilde); de kaarten er meteen bij zetten (de lijst toont er nu geen, dat is een eigen issue).
- **Later:** vervangt de volgorde van de kleine regel in _De wissels per team tonen alleen wie speelde, en delen de stip en de boog met het veld_ (7 november 2026).
- **Later:** zie _De lijst van een team dat niet op het veld staat, toont doelpunten en kaarten in de vorm van de wissels_ (23 december 2026): achter de naam staan na de doelpunten ook de kaarten.

## `SideBySide` zet twee delen van één taak naast elkaar, en `MatchTimeline` kan een regel omkaderen

- **Datum:** 7 november 2026
- **Besluit:** het ontwerpsysteem krijgt `SideBySide` (#851), met de delen `SideBySide.Tabs`, `SideBySide.Main` en `SideBySide.Aside`, en een eigenschap `highlighted` bij een gebeurtenis van `MatchTimeline`.
  - **`SideBySide`** zet het hoofddeel links en de `aside` rechts, vanaf 56 rem van de plek waarin hij staat (een containerquery, niet het scherm), ongeveer 55 om 45.
    De `aside` blijft bovenaan staan terwijl het hoofddeel scrolt, en scrolt zelf als hij hoger is dan het scherm.
    Onder die breedte staat één deel tegelijk: de pagina geeft het deel dat niet getoond wordt het attribuut `hidden`, en de tabs kiezen.
    Een deel met `hidden` blijft in het document, dus een formulier houdt zijn waarden.
    Vanaf 56 rem tonen beide delen zich, ook met `hidden`, en zijn de tabs weg.
    Heeft een pagina geen `aside`, dan heeft het hoofddeel de hele breedte.
    Het onderdeel heeft geen toestand: de pagina bewaart de gekozen tab.
  - **`highlighted`** zet een kader (een omtrek van drie pixels in de kleur van de focusring) om de regel van een gebeurtenis.
    Het kader ligt buiten de regel, dus de regels verschuiven niet, en het is een lijn, dus het is ook zonder kleur te zien.
- **Waarom:** de pagina zet het formulier van het verslag naast een voorbeeld van de wedstrijdpagina, en een ander formulier kan dat ook willen.
  De site heeft geen eigen CSS, dus de indeling hoort in het ontwerpsysteem.
  Het kader laat de beheerder zien welke regel van het verloop bij het veld hoort dat hij net veranderde.
- **Alternatieven:** de indeling in de site (die heeft geen eigen stijlen, en elke pagina zou het opnieuw uitzoeken); de breedte van het scherm in plaats van van de plek (het formulier staat naast een zijbalk, dus het scherm zegt niet hoeveel plek het heeft); tabs met `role="tab"` (de pagina wisselt geen paneel van één taak maar kiest wat je ziet, en `SegmentedControl` doet dat al met `aria-pressed`).
- **Later:** zie _`JumpBar` brengt je naar de delen van een lange pagina, en `SideBySide` is weg_ (20 december 2026): `SideBySide` is verwijderd; `highlighted` van `MatchTimeline` blijft.

## Het veld is zo groot als er teams op staan

- **Datum:** 8 november 2026
- **Besluit:** `MatchPitch` (#901) tekent het veld zo groot als er teams op staan.
  Een team staat op het veld als zijn formatie bij zijn elf spelers past.
  Staan beide teams erop, dan is het veld het hele veld.
  Staat er één team op, dan is het veld de helft van dat team, op dezelfde schaal als het hele veld en uitgesneden uit het hele veld.
  De spelers hebben dus dezelfde maat en afstand, en de middenlijn ligt aan de rand met de helft van de middencirkel.
  Rechtop is het halve veld even breed als het hele veld en half zo hoog, met sc Heerenveen onderaan of de tegenstander bovenaan.
  Vanaf 40 rem is het even hoog als het hele veld en half zo breed, in het midden van de kaart, met sc Heerenveen links of de tegenstander rechts.
  Staat geen team op het veld, dan is er geen veld, geen regel met teams en geen uitleg van de merken, en "Opstelling als lijst" staat open.
  Boven het veld staat alleen het team dat erop staat.
  Een team dat is meegegeven maar niet op het veld staat, krijgt één zin onder het veld.
  Heeft het geen formatie, dan luidt die: "Van `<team>` hebben we de formatie niet; de spelers staan in de lijst hieronder."
  Past de formatie niet bij de spelers, dan luidt die: "Voor `<team>` past de formatie niet bij de spelers; de lijst hieronder toont de opstelling."
  Een team dat de site niet meegeeft, krijgt geen zin van het onderdeel.
- **Waarom:** een lege helft of een leeg veld zegt niets en neemt ruimte in op een telefoon.
  Op dezelfde schaal blijven de namen leesbaar en hoeft de plaats van een speler niet opnieuw te worden uitgerekend.
  Een naam zonder veld erbij suggereert dat er iets te zien is, en "past niet bij de spelers" is onwaar voor een formatie die er niet is.
  Zonder veld is de lijst het enige wat er te zien is, en de merken uit de uitleg staan er niet.
- **Eigen keuzes bij het bouwen:**
  - de strepen en lijnen van het halve veld zijn die van het hele veld, met alleen het doel aan het eind van de helft.
    `pitchSpots` rekent de plaatsen van een halve helft uit met een extra waarde `half`, zodat de afstanden dezelfde zijn als op het hele veld.
  - op het liggende halve veld staat "eruit 62'" onder de naam, net als op het hele veld, ook al is het veld zelf smaller dan 36 rem.
- **Alternatieven:** het halve veld over de hele breedte uitrekken (de lijnen vervormen en het veld wordt groter dan het hele veld); een lege helft laten staan met een zin erin; beide teams boven het veld laten staan; één zin voor alle gevallen; de lijst dichtgeklapt laten.
- **Later:** zie _Een half veld heeft rechte hoeken op de middenlijn_ (8 november 2026): de twee hoeken van het halve veld op de middenlijn zijn recht.
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ (30 november 2026): "Opstelling als lijst" bestaat niet meer.
  Een team dat niet op het veld staat, heeft zijn zin, kop en spelers direct onder het veld.
- **Later:** zie _Elke rij op het veld is even hoog als eerst, en groeit alleen als een naam meer vraagt_ (30 november 2026): de functie heet nu `pitchLayout` en heeft geen waarde `half` meer, want de indeling van een team is op het hele en het halve veld dezelfde.
- **Later:** zie _Het liggende veld loopt in een kaart tot de randen en toont namen in vakken van 76 pixels_ (23 december 2026): liggend staat het halve veld links tegen de rand, met de wissels ernaast.

## Een half veld heeft rechte hoeken op de middenlijn

- **Datum:** 8 november 2026
- **Besluit:** de twee hoeken van een half veld van `MatchPitch` (#911) die op de middenlijn liggen, zijn recht.
  De twee hoeken aan het doel blijven afgerond, net als de vier hoeken van het hele veld.
  Rechtop zijn dat de hoeken boven bij sc Heerenveen en onder bij de tegenstander.
  Liggend zijn het de hoeken rechts bij sc Heerenveen en links bij de tegenstander.
- **Waarom:** het halve veld is een helft van het hele veld, en een middenlijn met afgeronde hoeken laat het veld eruitzien als een los vlak.
  De rechte rand laat zien dat de andere helft ontbreekt.
- **Eigen keuzes bij het bouwen:**
  - het halve veld van alleen de tegenstander stond liggend nergens in Storybook, dus daar komt het verhaal `HalfPitchOpponentLyingDown` voor.
- **Alternatieven:** alle vier de hoeken afgerond laten, zoals nu; alle vier de hoeken recht maken, ook die aan het doel.

## Storybook toont de code en de HTML van een story, in twee panelen

- **Datum:** 8 november 2026
- **Besluit:** onder elke story staan de panelen Code (`parameters.docs.codePanel`, uit `@storybook/addon-docs`) en HTML (`@linus_janns/storybook-addon-html` 9.0.0, hetzelfde als het Amsterdam Design System).
  Het paneel Toegankelijkheid blijft het paneel dat opent.
- **Waarom:** de projecteigenaar wil bij elke story kunnen zien hoe het voorbeeld in elkaar zit en welke HTML eruit komt.
  Het paneel Code kost geen dependency.
  Het paneel HTML bestaat niet in Storybook zelf; deze add-on past bij Storybook 10.1.11 en hoger, heeft geen eigen dependencies en geen installatiescript, en wordt door het Amsterdam Design System gebruikt.
- **Licentie:** de add-on heeft de AGPL-3.0-of-later.
  De AGPL-3.0 staat in de bijlage van de EUPL-1.2 als licentie waarmee de EUPL compatibel is.
  De add-on draait alleen in Storybook en komt niet in de site.
- **Eigen keuzes bij het bouwen:**
  - de volgorde van de panelen volgt de volgorde van `addons` in `main.ts`: `addon-a11y` staat vóór `addon-docs`, zodat Toegankelijkheid, Code en HTML in die volgorde staan.
  - de decorator van de add-on staat niet in `main.ts` alleen: Storybook registreert hem alleen als `.storybook/preview.tsx` hem in `addons` zet, via `@linus_janns/storybook-addon-html/preview`.
  - `parameters.html.root` is `#storybook-root`, en een `transform` haalt de themawrapper van `withTheme` weg, die een story met een eigen thema omhult.
    Zo staat alleen de story zelf in het paneel.
- **Alternatieven:** alleen het paneel Code.
  Of het paneel Code pas aanzetten voor stories met een voorbeeld; dat vergeet je bij een nieuwe story.
  Of het paneel Code als eerste laten openen; de toegankelijkheidscontrole is wat elke story nodig heeft.

## Show code en het paneel Code tonen de kortste code die het voorbeeld laat zien

- **Datum:** 8 november 2026
- **Besluit:** de stories die een hulpcomponent uit `ExamplePage.tsx` renderen, krijgen een korte `source.code` met de hand: alleen het component en zijn belangrijkste props.
  Het hulpbestand dat het hele bestand inlas, vervalt.
- **Waarom:** het hele bestand `ExamplePage.tsx` (287 regels) laat niet zien hoe je één component gebruikt, en de projecteigenaar wil per voorbeeld de minimale code.
- **Alternatieven:** het voorbeeld in de story zelf klein maken, zodat de gegenereerde JSX klopt en niet kan achterlopen; dan toont het canvas ook alleen het kleine voorbeeld in plaats van de volledige pagina.
  Of het hele bestand laten staan.
- **Nadeel:** een met de hand geschreven bron kan achterlopen op het voorbeeld.
  Bij een paar regels is dat te overzien.
- **Later:** dit vervangt het besluit van 22 oktober 2026 voor de stories met een hulpcomponent: daar was een bron met de hand afgewezen als dubbele code.
  De gegenereerde JSX voor stories zonder hulpcomponent blijft zoals hij was.

## Bij een wissel staat "voor (naam speler)" kleiner op een nieuwe regel

- **Datum:** 8 november 2026
- **Besluit:** in `MatchTimeline` staat bij een wissel de speler die erin komt naast het pictogram, en "voor" met de speler die eraf gaat op een eigen regel eronder, met dezelfde klasse en stijl als de assist (`hf-match-event-assist`).
  Het woord "voor" blijft zichtbare tekst, en de tekst voor een schermlezer blijft "Wissel: A voor B".
- **Waarom:** een kleine regel onder de hoofdregel is al het patroon in Verloop; hergebruik houdt de kaart rustig en voorkomt een tweede stijl om te onderhouden.
- **Alternatieven:** een eigen klasse met dezelfde waarden (dubbel werk); de hele wissel op één regel laten staan.

## De vlag bij een speler zijn eigen SVG-tekeningen in `PlayerName`, met de landnaam als alt-tekst

- **Datum:** 9 november 2026
- **Besluit:** `PlayerName` krijgt `country`, een landcode van twee letters (#947).
  - **De vlag:** een afbeelding tussen het rugnummer en de naam, 1,25 rem breed en 0,9375 rem hoog, met de Nederlandse landnaam als alt-tekst (`countryNames` in `flags.ts`).
    Een schermlezer en een kopie van de tekst houden zo de volgorde nummer, land en naam.
  - **Geen land:** `null`, en een land zonder vlag in onze set, geven een lege plek van dezelfde grootte, nooit een kapot plaatje.
    Zonder `country` heeft de naam geen plek voor een vlag en blijft de opmaak zoals die was.
  - **De tekeningen:** uit flag-icons 7.6.0 (MIT, de licentietekst staat in `flag-icons-licence.txt` naast `flags.ts`), formaat 4x3, zonder witruimte en `id`.
    Alleen vlaggen van hoogstens 900 bytes komen erin, en geen met `use` of een link, zodat de hele set klein blijft (56 vlaggen, samen 18.145 bytes, de grootste 801) en niets een verzoek doet.
    Een zwaardere vlag, zoals die van Brazilië, Servië, Spanje, Portugal en Kosovo, krijgt de lege plek.
  - **Hoe ze op de pagina komen:** als tekst in `flags.ts`, getoond als `<img>` met een `data:`-adres.
    Zo is er één weg voor Storybook, de site en de statische host, zonder bestand of verzoek per vlag.
  - **De rand:** een dunne rand in `--hf-card-line-graphic`, de lijn van het vlak van de kaart die 3:1 haalt (1.4.11), in licht en donker; een test toetst dat voor elk vlak.
    Zonder de rand valt een witte vlag (Nederland, Finland, Japan) weg in de kaart.
- **Waarom:** een emoji-vlag is op Windows twee letters, en een eigen afbeelding doet geen verzoek naar derden.
  De landnaam als alt-tekst zegt de informatie ook aan wie de vlag niet ziet.
- **Nadeel:** de tekeningen staan als tekst in de code, en elke vlag op een pagina draagt zijn tekening in het HTML.
  Een speler uit een land met een zware vlag krijgt geen vlag.
- **Alternatieven:** emoji-vlaggen; bestanden die de pagina opvraagt (een pad per vlag voor Storybook, de site en de host); alle vlaggen, ook de zware (ruim 500 kB).
- **Later:** de vlaggen met veel details kunnen met de hand worden vereenvoudigd, in een eigen issue.
- **Later:** de grens van 900 bytes en de lege plek voor een land zonder tekening zijn vervangen door de beslissing van 10 november 2026, "Elke speler met een land toont een vlag of de landcode".
- **Later:** de rand van 3:1 (`--hf-card-line-graphic`) is vervangen door de rustige lijn van de kaart met een pixel wit eronder (10 november 2026, "De rand om een vlag heeft de kleur van de lijnen in de kaart, met een pixel wit eronder").

## Koppen op gewicht 700, een steilere schaal en een lichter menu

- **Datum:** 9 november 2026
- **Besluit:** Kop 1 tot en met Kop 4 blijven Truculenta in kapitalen, op gewicht 700 met letterafstand 0, en Kop 5 en Kop 6 krijgen ook gewicht 700.
  De schaal wordt steiler: Kop 1 blijft 24 tot 28 pixels, Kop 2 wordt 20,5 tot 22,75, Kop 3 17,5 tot 18,5 en Kop 4 15 pixels.
  In `density.css` gaan de maten mee met dezelfde stap omlaag: Kop 2 en Kop 3 zeven achtste van de nieuwe maat, Kop 4 14 pixels.
  Het menu in de header gaat naar 500, met 700 voor de huidige pagina.
  Kleuren, het label (700, +0,04 em) en het woordmerk (900) blijven gelijk.
- **Waarom:** de koppen in 800 met extra letterafstand wogen nog zwaar naast de tekst.
  Op 700 zonder extra afstand zijn ze rustiger en blijft het verschil tussen de niveaus zichtbaar.
  Een lichter menu laat de koppen de leiding houden, en de huidige pagina valt nog steeds op doordat hij 200 zwaarder is.
- **Terugvalmaten:** de maten in `fonts.css` blijven staan.
  Op 700 zijn de hoofdletters 0,4 tot 0,5% breder dan op 800, en de terugvalletter staat toch al in Arial Bold.
- **Alternatieven:** Atkinson Hyperlegible Next voor de koppen (vier versies, onder meer met kleine kapitalen voor tussenkoppen en met Truculenta alleen voor de paginatitel), Truculenta op 600, en Kop 1 in een nieuw, donkerder zand (de hiërarchie ging verloren).
  De projecteigenaar verwierp ze op 9 november 2026.

## De regelhoogte van meta wordt 24/14

- **Datum:** 9 november 2026
- **Besluit:** `--hf-meta-line-height` wordt `calc(24 / 14)`: 24 pixels bij 14 pixels, ongeveer 22 pixels in de compacte weergave van 13 pixels (#958).
  - **Waarom:** 1,4 was krap, en 24 pixels past op het raster van 4 pixels en bij de ruimte in `.hf-match`.
  - **Alternatieven:** 1,7 (23,8 pixels, praktisch hetzelfde, maar geen rond aantal pixels); 1,6 (22,4 pixels, een kleinere stap dan gevraagd).
  - **Later:** vervangt de regelhoogte 1,4 van meta uit "Kleinere koppen en vaste tekstmaten" (23 oktober 2026), voor zover die daar staat.
- **Alleen lopende tekst gebruikt het token:** `.hf-match-goals`, `Tooltip` en `MatchPenaltySeries` gebruiken `--hf-meta-line-height`.
  Knop, datatabel, formulieren, label, tag en het veld houden hun regelhoogte, omdat een hogere regel bedienelementen en rijen hoger maakt zonder dat het leest.
  - **Alternatieven:** alle componenten van 14 pixels (hogere tabelrijen en knoppen); alleen `.hf-meta` en `.hf-match-goals`.
  - **Later:** zie _Elke metaregel is secundair, en metatekst is 400_ (23 november 2026): ook elke regel die metatekst is in alles behalve zijn naam, neemt de regelhoogte van meta over, via de klasse `hf-meta`.
    Een bedienelement, een tabelrij en de componenten hieronder houden de hunne.
- **Componenten met een eigen krappe regelhoogte blijven:** grafieken, het veld, de scorebalk, `MatchHeader`, `MatchSubstitutes`, `MatchTimeline` en `MarkRow` veranderen niet.
  Ze zijn krap bedoeld en staan op een vast raster.
  - **Alternatieven:** ze ook nalopen en per component beslissen; een groter issue.

## `Match` heeft de props `referee` en `extra`

- **Datum:** 9 november 2026
- **Besluit:** `Match` krijgt twee props.
  `referee` is de naam van de scheidsrechter als tekst: hij staat na de ronde in de laatste regel, zonder label ("Eredivisie · Speelronde 2 · Danny Makkelie"), en alleen met `competition`.
  **Later:** zie _Een wedstrijd heeft twee metaregels met een vaste rol en een vaste volgorde_ (14 november 2026): `referee` staat nu na het stadion in de regel onder de clubs, ook zonder `competition`.
  `extra` is een plek voor kleine regels onder de clubs: de wedstrijd zet ze in kleine tekst en laat de pagina bepalen wat erin staat.
  Dit wijzigt de keuze van #416 dat `Match` en `ShortMatch` geen scheidsrechter tonen; zie _De kaart Wedstrijden op home toont de vorige ontmoeting, de vorm van de tegenstander en de scheidsrechter_ in `site.md`.
- **Waarom:** een plek voor kleine regels houdt het component klein en vraagt geen kennis van vorm, uitkomsten of kleuren; de regels van de kaart blijven in de site.
  De naam van de scheidsrechter breekt niet midden in zijn naam af (`white-space: nowrap`).
- **Alternatieven:** de vorige ontmoeting en de vorm als eigen props (het component krijgt kennis van de uitkomst en van `MarkRow`); een eigen component voor de kaart op home (een tweede soort regel voor een wedstrijd).

## De rijkop van een tabel met tekst houdt ruimte voor zeven tekens

- **Datum:** 9 november 2026
- **Besluit:** in een `DataTable` met tekst is een rijkop minstens zeven tekens breed (`min-inline-size: 7ch` in `data-table.css`).
- **Waarom:** een rijkop breekt overal af waar dat moet, zodat een lang pad de pagina niet breder maakt.
  Naast kolommen vol tekst kneep de tabel daardoor een korte rijkop samen: het seizoen `2025/26` op `/beheer/kwaliteit` brak in tweeën (#972).
  Zeven tekens is zo'n seizoen.
- **Alternatieven:** het afbreken per tabel uitzetten met een prop; de rijkop nooit laten afbreken (een lang pad maakt de pagina dan breder dan een telefoon).
- **Later:** sinds 1 december 2026 breekt een rijkop met een link of een naam alleen tussen woorden (#1850); zie _Een naam in een tabel breekt ook zonder knop alleen bij een spatie of streepje_.
  De zeven tekens blijven.
- **Later:** zie _Een rustige rijkop houdt geen ruimte voor zeven tekens_ (13 december 2026, #2072).
  De zeven tekens blijven voor elke andere rijkop.

## De beschrijvingslijst is een onderdeel dat niet weet waar het staat

- **Datum:** 9 november 2026
- **Besluit:** `DescriptionList` is een presentatieonderdeel van het designsysteem: een `dl` met paren van een term en een omschrijving (`DescriptionList.Item`), dat niet weet waar het staat (#1015).
  De stijl van de feiten in de kop van een wedstrijd (`hf-match-header-facts`) is erheen verhuisd, en `MatchHeader` gebruikt het onderdeel.
  De kaart "Verloop op de ranglijst" gebruikt het voor de hoogste en de laagste plek.
- **Waarom:** onderdelen die bijna hetzelfde zijn maar een eigen betekenis hebben, groeien uit elkaar.
  Een neutraal onderdeel houdt de opmaak op één plek.
- **Alternatieven:** de CSS van `MatchHeader` kopiëren; een onderdeel met een naam uit de wedstrijdwereld.

## Een Select kan groepen hebben, en een Form een rij knoppen

- **Datum:** 10 november 2026
- **Besluit:** `Select.Group` is het `optgroup`-element, voor een lange lijst met een deel waar mensen het meest uit kiezen.
  `Form.Buttons` zet de knoppen van een formulier met meer dan één knop in even brede kolommen, zoveel als er passen, met de kleine ruimte ertussen.
  De werklijst voor de linie en het land van personen in het beheer gebruikt beide (#1053).
- **Waarom:** de sjablonen van de site bevatten geen HTML en hebben geen eigen CSS, dus een groep in een keuzelijst en ruimte tussen knoppen moeten uit het designsysteem komen.
  Knoppen die hun kolom vullen, zijn op een telefoon een groot doel, en vier keuzes staan daar twee aan twee.
- **Alternatieven:** de landen van onze personen bovenaan zetten zonder groep (de lijst begint dan halverwege zonder uitleg opnieuw bij de A).
  Knoppen naast elkaar laten staan zonder ruimte, zoals de browser ze zet (ze raken elkaar, en een vinger tikt snel mis).

## Elke speler met een land toont een vlag of de landcode

- **Datum:** 10 november 2026
- **Besluit:** het limiet voor een echte vlag in `flags.ts` gaat van 900 naar 2.048 bytes, gemeten na het verkleinen met svgo (nauwkeurigheid 0), en een persoon met een land heeft nooit meer een lege plek (#1071).
  - **Drie soorten land:** een echte vlag (`flagDrawings`, 176 landen, samen 90.546 bytes, de grootste 1.983), een vereenvoudigde vlag (`simplifiedFlags`, 23 landen, hoogstens 900 bytes) en alleen de landcode (`codeOnlyCountries`, 51 landen).
    Een test controleert dat elk land van `countryCodes` precies één soort is en een Nederlandse naam heeft, en dat er niets staat voor een land dat niet in de lijst staat.
  - **Vereenvoudigde vlag:** voor de landen met een zware vlag waar spelers vandaan komen (onder andere Spanje, Portugal, Kroatië, Servië, Brazilië, Argentinië en Kosovo) een eigen tekening met de kleuren en de indeling van de vlag, zonder wapen en zonder fijne details.
    Het is niet de echte vlag; de alt-tekst blijft de landnaam.
    Ook Albanië, Nieuw-Zeeland, Uruguay, Cyprus, Moldavië, Equatoriaal-Guinea, Guatemala en Paraguay hebben er een, omdat er personen van de kopie van acceptatie vandaan komen.
  - **Alleen de landcode:** een land zonder tekening toont een kader van dezelfde grootte als de vlag, met dezelfde rand en de twee letters van het land in de kleur van de tekst (`hf-player-name-code`).
    De landnaam is het tekstalternatief (`role="img"` met `aria-label`), zodat een schermlezer "Kazachstan" zegt en niet "KZ".
    Een persoon zonder land (`null`) of een code die geen land is, houdt de lege plek.
  - **Alle 250 landen** hebben een Nederlandse naam in `countryNames`.
  - **Geen `use` in een tekening:** de vorm waar een `use` naar wijst, staat op zijn plaats in de tekening.
    Daardoor werden negen vlaggen die eerst onder de grens vielen groter dan 2.048 bytes (onder andere Wit-Rusland en Venezuela), en hebben 176 landen een echte vlag, niet de ongeveer 185 uit het issue.
- **Waarom:** een lege plek zegt niets, ook niet aan een schermlezer, en een vlag of een landcode zegt altijd het land.
  Met 2.048 bytes blijft de set zonder wapens onder 100 kB, en komen de vlaggen van onder andere Irak, Polen en Costa Rica er echt in.
- **Nadeel:** de set is ruim vijf keer groter dan eerder (ongeveer 96 kB in de bron).
  Een vereenvoudigde vlag is niet de echte, en een code-kader is er voor ongeveer vijftig landen die we niet verwachten.
- **Alternatieven:** alle echte tekeningen (1,5 MB); een limiet van 4.196 of 5.000 bytes (elke regel met zo'n speler wordt tot 4 kB zwaarder); de naam in plaats van de code (past niet in de kolom); een regel in het logboek naast de test.
- **Later:** de beslissing van 9 november 2026 over de vlag bij een speler (alleen vlaggen van hoogstens 900 bytes, een zware vlag of een land zonder vlag krijgt een lege plek) wordt hiermee vervangen.

## De rand om een vlag heeft de kleur van de lijnen in de kaart, met een pixel wit eronder

- **Datum:** 10 november 2026
- **Besluit:** een vlag en het kader met een landcode in `PlayerName` houden hun maat (1,25 rem bij 0,9375 rem, rand en pixel erbij), maar de rand is `--hf-card-line`, de rustige lijn van de kaart, zoals bij tabellen en lijsten.
  Tussen de rand en de tekening van een vlag zit een pixel wit.
- **Waarom:** het kader leek iets groter dan de vlaggen en viel op naast de lijnen van de rest van de kaart.
  Met een pixel wit om de tekening hoeft de rand een witte vlag niet meer op te vangen.
- **Nadeel:** de rand haalt geen 3:1 meer tegen de kaart.
  De vlag zelf is er ook zonder zijn rand, door de kleuren en het witte randje.
- **Later:** vervangt de rand van 3:1 (`--hf-card-line-graphic`) uit de beslissing van 9 november 2026 en het criterium van 3:1 voor het kader in #1071.

## Een land in een zin heeft een eigen component, en de bron van Wikipedia mag zonder leestijd

- **Datum:** 11 november 2026
- **Besluit:** `CountryName` toont een land in een regel tekst: de vlag als versiering en de Nederlandse naam ernaast (#1079).
  De vlag en het kader met de code zijn die van `PlayerName`, dus ze zien er hetzelfde uit.
  `WikipediaCredit` in de volledige vorm mag zonder `readAt` en `readAtDateTime`: dan valt de zin "Laatst gelezen op …" weg, en de link en de licentie blijven.
- **Waarom:** `PlayerName` met alleen een land is een rij van een lijst, geen woord in een zin: de regel onder de naam van een speler brak er in drie stukken door.
  Een speler met een artikel dat de importer nog niet las, of nooit leest (een Engelse titel), moet toch de link naar zijn artikel en de licentie krijgen.
- **Alternatieven:** `PlayerName` een vorm in de regel geven (één component met twee rollen); de korte credit zonder link voor een speler zonder leestijd (dan ontbreekt de licentie).
- **Later:** zie _Een achternaam en een getal aan het eind van een rij hebben overal hetzelfde gewicht_: de vlag is een intern onderdeel `Flag`, en `CountryName` leent geen klassen van `PlayerName` meer.
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.

## Kerngetallen zijn een lijst met één zin per getal, en alleen het getal is groot

- **Datum:** 11 november 2026
- **Besluit:** `KeyFigures` (#1080) zet twee tot vier getallen in een lijst, elk met het getal, een woord en een korte regel.
  Het getal is gewone tekst in een grote letter, geen kop, en een onzichtbare komma tussen het woord en de regel laat een schermlezer elk getal als één zin lezen: "52 doelpunten, in alle competities".
  Op een telefoon staan ze twee aan twee, vanaf een breder scherm naast elkaar.
- **Waarom:** een kop per getal zou de kopstructuur van de pagina van een speler vullen met cijfers, en een lijst zegt hoeveel getallen er zijn.
- **Alternatieven:** `DescriptionList` (dan leest de schermlezer term en omschrijving los van elkaar, en het getal is niet groot); een tegel per getal (`Tile` is een link naar een andere pagina).

## Elk kerngetal staat in een eigen kaart, en de kaarten wrappen

- **Datum:** 11 november 2026
- **Besluit:** in `KeyFigures` (#1080) staat elk getal in een eigen kaart: een `li` met de klasse `hf-card`, dus het vlak, de rand en de hoeken van `Card`, met minder binnenruimte.
  De kaarten delen de breedte en lopen door naar een volgende regel als ze niet passen: vier naast elkaar op een breed scherm, op een telefoon twee aan twee.
  Het getal is groter en vetter (`--hf-key-figure-font-size` en `--hf-key-figure-font-weight`, 800 zoals in het ontwerp, een gewicht dat `weight-css.test.ts` daarom toestaat) en heeft cijfers van gelijke breedte; het woord heeft het gewicht van een naam en de regel is klein en rustig.
- **Waarom:** het ontwerp toont kerngetallen als losse kaarten.
  De losse getallen in één vlak waren vlakker en leken niet op dat ontwerp.
- **Alternatieven:** `Card` als element van de lijst (de kaart kan geen `li` zijn); één vast raster van twee kolommen (dat wordt één rij op een breed scherm, en een getal als "1,26" past dan niet naast een tweede op een smalle kolom).
- **Later:** vervangt de lijst zonder kaarten en het vaste raster uit de beslissing hierboven, "Kerngetallen zijn een lijst met één zin per getal, en alleen het getal is groot".
  Het gewicht 800 komt erbij naast de gewichten 400 tot 700 en 900 uit de beslissing over de gewichten per bedoeling; `weight-css.test.ts` staat het toe, en het lettertype heeft het gewicht al.
- **Later:** zie _Elk groot getal is 700, en het gewicht 800 verdwijnt_: het getal is 700, `--hf-key-figure-font-weight` bestaat niet meer en `weight-css.test.ts` staat 800 niet meer toe.
- **Later:** zie _Een compacte rij kerngetallen zet er vier naast elkaar vanaf 28 rem_ (23 december 2026).

## `DataTable` heeft een rij Totaal en woorden achter de rijkop

- **Datum:** 11 november 2026
- **Besluit:** een rij van `DataTable` kan `total: true` hebben, en dan is ze vet op de markeringskleur met een zwaardere lijn erboven, en `aside` zet woorden in secundaire tekst achter de rijkop op dezelfde regel, zoals het rugnummer achter een seizoen (#1082).
  `secondary` blijft de regel onder de rijkop.
- **Waarom:** de tabel Per seizoen moet de som zichtbaar scheiden van de seizoenen die ze optelt, en het rugnummer hoort bij het seizoen zonder de rij hoger te maken.
- **Alternatieven:** het totaal als aparte tabel of als gewone rij (niet te onderscheiden); het rugnummer als tweede regel met `secondary` (elke rij wordt twee regels hoog).

## Een loopbaan is een lijst van periodes met een lijst seizoenen, en een gat is een regel van de pagina

- **Datum:** 11 november 2026
- **Besluit:** `CareerTimeline` (#1081) zet de periodes van een speler, de nieuwste eerst, in een lijst met de jaren als kop.
  Elke periode heeft een lijst seizoenen met de link naar het seizoen als kop, en een seizoen kan een rugnummer, "Dit seizoen", de competities, een moment en een opmerking hebben.
  De tekst van een gat staat bij de periode erboven (`gap`) en de pagina schrijft hem.
  De lijn en de ringen zijn CSS, niet in de markup, zodat een schermlezer alleen de lijst leest.
  Een gat is een gestippeld stuk van de lijn met de tekst ernaast, en een moment staat op het warme vlak.
  De pagina kiest het niveau van de kop van een periode (2 of 3), en de seizoenen staan een niveau lager.
- **Waarom:** een tijdlijn van periodes en seizoenen is een lijst met koppen, die een schermlezer kan overslaan en de bezoeker kan scannen.
  Welke seizoenen een gat vormen, weet alleen de pagina, dus die geeft de tekst mee.
- **Alternatieven:** een tabel met een rij per seizoen (dan verdwijnen de periodes en de gaten, en op een telefoon past hij niet); de gaten uit de seizoenen afleiden in het component (dat kent de seizoenen van de club niet).

## Een gelinkte spelersnaam blijft bij zijn vlag, en de vlag zit strak in een donkerdere rand

- **Datum:** 11 november 2026
- **Besluit:** de link van `PlayerName` is zo breed als de vlag en de naam samen (`inline-flex`, niet `flex: 1`), dus alleen die twee zijn klikbaar en de naam breekt naast de vlag.
  De vlag heeft geen ruimte meer tussen de tekening en de rand, en de rand is `--hf-card-line-strong`, de donkerdere lijn van de kaart.
  De lijst van `MatchNeighbours` zet de twee wedstrijden naast elkaar vanaf 30 rem breed van de kaart in plaats van 40 rem (#1100).
- **Waarom:** de link vulde de hele cel, en de naam liet bij aanwijzen een streep zien naast een lege ruimte.
  Met de ruimte om de vlag leek de rand los van de tekening.
- **Alternatieven:** de link `inline-block` laten en alleen de naam een link maken (de vlag hoort bij de naam); de rand in de kleur van de lijn van de kaart houden (te vaag om de vlag).
- **Later:** vervangt de pixel wit en de rustige lijn uit de beslissing "De rand om een vlag heeft de kleur van de lijnen in de kaart, met een pixel wit eronder".
- **Later:** sinds 1 december 2026 komt de naam in een `DataTable.More` met alle kolommen onder zijn vlag als de plek smal is voor de letters en hij er niet naast past; zie _Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift_ (#1813).
  Overal anders blijft de regel gelden.

## De schakelaar gebruikt geen overgang tussen pagina's

- **Datum:** 11 november 2026
- **Besluit:** `SegmentedControl` en `SegmentedLinks` gebruiken geen view transition meer (#1111).
  `@view-transition`, `view-transition-name` en alle `::view-transition-*` zijn weg uit `segmented-control.css`.
  De eigenschap `place` van `SegmentedLinks` en `CompetitionSwitch`, en de custom properties `--hf-segmented-thumb-name` en `--hf-segmented-option-name` zijn weg, net als `apps/site/e2e/segmented-places.spec.ts`.
  - **De beweging blijft de bestaande:** de knop schuift met een overgang op `translate` in `--hf-motion-duration-medium` en `--hf-motion-ease-change`, en de letters gaan in dezelfde tijd van gewoon naar dik.
    Met `prefers-reduced-motion: reduce` zijn die duren 0 seconden, dus de knop springt.
    Op de site schuift hij bij elke klik, met JavaScript, omdat de wissel de waarde in dezelfde pagina verandert (zie _Welke stand, Welke wedstrijden en Welke berichten voelen sneller_ in `site.md`).
  - **Zonder JavaScript:** een link laadt een nieuwe pagina, en die staat meteen goed, met de knop bij de nieuwe keuze.
    Er is geen animatie die bij het laden van een pagina start, dus geen flits en geen sprong.
    De overgang tussen documenten ging mis als de pagina laadde of naar boven scrolde.
  - **Tests:** de vier tests in `segmented-control-css.test.ts` die de view transition toetsten, zijn vervangen door drie die eisen dat er geen view transition en geen `@keyframes` of `animation` in staat en dat de knop met de bewegingstokens schuift.
    De test van `SegmentedLinks` voor de namen en `segmented-places.spec.ts` vervallen met de eigenschap `place`.
- **Waarom:** een overgang die niet altijd werkt, is slechter dan een eenvoudige die het wel doet.
  De stylelint-uitzondering voor een 'newly available' functie verdwijnt ook.
- **Alternatieven:** een fade van de knop bij het laden van een pagina (een animatie bij elke pagina, ook als de keuze niet verandert, dus een flits); de overgang met `pageswap` en `pagereveal` repareren (JavaScript op elke pagina, en dezelfde kwetsbaarheid bij laden en scrollen).

## Vier kerngetallen staan altijd twee aan twee, drie nooit drie plus één

- **Datum:** 11 november 2026
- **Besluit:** `KeyFigures` zet vier getallen op elke breedte in twee kolommen (`hf-key-figures-four`, #1099).
  Twee of drie getallen delen de rij als ze passen en lopen anders door: drie worden twee plus één.
  Drie plus één komt dus niet voor.
- **Waarom:** vier naast elkaar op een breed scherm werden op een middelbare breedte drie plus één, en dat oogt scheef.
  De projecteigenaar zag het op acceptatie.
- **Alternatieven:** vier naast elkaar tot een grens en dan twee aan twee (de grens is een keuze van de pagina, niet van het component); een raster van drie kolommen (dan staat er één alleen).
- **Later:** vervangt "vier naast elkaar op een breed scherm" uit de beslissing "Elk kerngetal staat in een eigen kaart, en de kaarten wrappen", en "vanaf een breder scherm naast elkaar" uit "Kerngetallen zijn een lijst met één zin per getal, en alleen het getal is groot".
- **Later:** zie _Vier kerngetallen staan onder elkaar in een kolom die te smal is voor twee_ (1 december 2026): in een kolom onder 14 rem staan ze een per rij.
- **Later:** zie _Een compacte rij kerngetallen zet er vier naast elkaar vanaf 28 rem_ (23 december 2026): met `compact` staan er vier op één rij vanaf 28 rem.

## `DataTable` heeft een rij voor een onderbreking

- **Datum:** 11 november 2026
- **Besluit:** een rij van `DataTable` kan `gap` zijn (#1099): een verticaal beletselteken (⋮) in de rijkop en lege cellen.
  Een schermlezer slaat het teken over en leest `header`, zoals "niet bij sc Heerenveen".
  De kop van zo'n rij hoeft niet uniek te zijn, en een tabel met een onderbreking kan niet sorteren.
- **Waarom:** de tabel Per seizoen van een speler moet laten zien dat hij tussen twee periodes weg was, zonder dat het teken voorgelezen wordt.
- **Alternatieven:** de rij met `marker` en `note` maken (de kop is dan zichtbaar en moet uniek zijn); een rij met een kop "weg" (zegt niet waarvan).

## Een klik op een link in de balk komt altijd aan

- **Datum:** 11 november 2026
- **Besluit:** `followPage` laat een druk met de muis of een pen op een link van de balk "Op deze pagina:" die op dezelfde plek eindigt, maar op iets anders, tellen als een klik op die link (#1126).
  Bij het indrukken onthoudt het de link en de plek; komt de aanwijzer binnen een pixel van die plek omhoog en niet op die link, dan roept het `click()` van die link aan.
  Een vinger, een andere knop dan de eerste en een aanwijzer die onderweg is verplaatst, tellen niet: dat is een tik met zijn eigen regels (`onTouch`) of een sleep.
  - **Waarom het zo kon misgaan:** na een klik schuift de pagina zacht naar de kop en de rij zacht naar de link, en een tweede klik binnen die beweging zag de link onder de aanwijzer wegschuiven (of de balk, als die nog niet plakt).
    De muis ging neer op de link en kwam omhoog op het vlak ernaast, en dan stuurt de browser geen klik: het adres bleef bij de vorige link en er gebeurde niets.
    Het is gemeten in Google Chrome met 12 testprocessen naast elkaar: 4 mislukkingen in 300 reeksen van klikken voor de wijziging, en 0 in 600 erna.
  - **Wat niet werkte:** de beweging stoppen bij het indrukken, met een `scrollTo` naar de plek waar de rij en de pagina nu zijn.
    Dat stopt een beweging die loopt, maar niet een die net begint: er bleven 2 mislukkingen in 300 en 4 in 600 reeksen.
    Dat een beweging van de pagina te laat stopt, is niet te voorkomen, dus de klik volgt de druk, niet de beweging.
  - **Wat gelijk blijft:** de rij schuift nog steeds niet terwijl een vinger erop ligt of een link de focus van het toetsenbord heeft, en onder `prefers-reduced-motion` springt hij.
    De balk brengt de huidige link nog in beeld als de pagina zelf scrolt.
- **Waarom:** een klik die soms niet aankomt, is slechter dan een beweging die iets minder rustig is, en alleen de klik zelf is zeker.
- **Alternatieven:** de rij niet laten schuiven zolang de aanwijzer erboven staat (de balk volgt de pagina dan niet meer bij het scrollen met het wiel, en de pagina beweegt nog); de beweging van de pagina uitzetten (de bezoeker ziet dan een sprong in plaats van een rustige beweging).

## Een gedeelde plaats in een ranglijst toont het nummer één keer en daarna een beletselteken

- **Datum:** 11 november 2026
- **Besluit:** in een ranglijst met een rij per speler of club toont alleen de eerste rij van een plaats het nummer, en elke volgende rij met dezelfde plaats een verticaal beletselteken (⋮) op die plek: 4, ⋮, ⋮, ⋮, 8 (#1127).
  Dat gebeurt op één plek, `PlaceCell` in `packages/design-system/src/components/place-cell/`, met `sharedPlaces` dat uit de plaatsen van de rijen zegt welke rij een plaats deelt.
  `TopScorersTable`, `StandingsTable` en `DataTable` met `position` gebruiken ze, dus een gedeelde plaats ziet er overal hetzelfde uit.
  - **Schermlezer:** de cel zegt bij een gedeelde rij "gedeeld 4" en nooit het teken (`aria-hidden`).
  - **Eerste rij:** de eerste rij van een tabel toont altijd het nummer, dus een lijst die op een tweede kaart of pagina doorloopt, begint met een nummer.
    Een `gap`-rij in een `DataTable` stopt het delen: de rij erna begint met een nummer.
  - **Twee tekens, twee betekenissen:** het beletselteken van een `gap`-rij (een tijd weg, #1099) staat in de rijkop, dat van een gedeelde plaats in de kolom van de plaatsen.
    We voegen ze niet samen.
  - **Korte lijsten:** een lijst van de beste N plaatsen voegt spelers met evenveel doelpunten samen in één rij (`scorersByPlace`), met het nummer één keer; zo geeft N plaatsen N rijen.
    Dat verandert niet.
  - **Zonder gedeelde plaatsen:** de lijsten die naar punten rangschikken (de stand, de clubs met de meeste en de minste punten per wedstrijd) en de plaatsen per ronde of seizoen hebben bij het maken één plaats per rij, dus ze tonen nooit het teken, maar ze gebruiken dezelfde cel.
- **Waarom:** in één blik zie je wie een plaats deelt, en het nummer herhalen maakt het lijken alsof er meer verschillende plaatsen zijn.
  Eén cel houdt de lijsten gelijk.
- **Alternatieven:** het nummer overal herhalen (de lijst leest als een telling); "=4" of "gedeeld 4" zichtbaar (breder en rommeliger in een smalle kolom); elke tabel zijn eigen code laten houden (zo liepen ze uiteen).

## Het designsysteem heeft geen kruimelpad meer, en een pagina onder een lijst heeft een link terug

- **Datum:** 11 november 2026
- **Besluit:** `Breadcrumb` verdwijnt uit het designsysteem (#1142): het onderdeel, de export, de CSS, de story en de tests.
  Een pagina die onder een lijst hangt, krijgt bovenaan een link terug met `Link` en het teken `arrow-left`, zoals "Terug naar Wedstrijden".
  Een lijst en een pagina onder het menu krijgen niets: het menu is er.
  - **Beheer:** de pagina's onder Clubs, Stadions, Spelers en Wedstrijden wijzen naar hun lijst, de pagina's van het verslag naar de wedstrijd of het verslag, en de pagina's van de kwaliteit naar de kwaliteit van de gegevens.
  - **Geen nieuw onderdeel:** de link terug is gewoon `Link`.
- **Waarom:** het kruimelpad deed op ondiepe pagina's niet meer dan het menu, en een link terug is voor diepe pagina's kleiner en duidelijker.
- **Alternatieven:** het onderdeel houden en niet gebruiken; een link terug op elke pagina.

## `CardColumns` zet kaarten in een raster met paren, en grid lanes maakt het beter

- **Datum:** 11 november 2026
- **Besluit:** `CardColumns` zet kaarten in twee kolommen als de plaats waarin ze staan 28 rem breed is, en anders onder elkaar (#1141).
  De volgorde in de code is de leesvolgorde: de eerste kaart links, de tweede rechts, de derde weer links.
  - **De basis:** een raster met een paar kaarten op elke rij, zodat toetsenbord en schermlezer alfabetisch blijven lezen en de ankers werken.
    De breedte is die van de plaats (een container query), niet van het scherm, want de hoofdkolom is op 900 pixels maar half zo breed als het scherm.
  - **De verbetering:** achter `@supports (display: grid-lanes)` wordt de container `display: grid-lanes` met dezelfde twee kolommen, en gaat elke kaart naar de kortste kolom, zodat de gaten onder de kortere kaart van een paar verdwijnen.
    De volgorde in de code blijft A, B, C, maar de letters wisselen dan niet meer strikt af.
  - **Gecontroleerd:** de basis in Chrome 156 (waar grid lanes niet aan staat), grid lanes in Safari 26.6.2 met dezelfde CSS.
  - **Een lijst in twee kolommen:** `List` heeft `columns`, met CSS multi-column, voor korte regels zoals een werelddeel en zijn aantal; de volgorde in de code blijft de leesvolgorde.
- **Waarom:** grid lanes haalt de gaten weg waar de browser het kent, en wie het niet kent ziet nog altijd een goede pagina.
- **Alternatieven:** twee losse kolommen (een andere volgorde in de code, en de rechterkolom wordt zo'n 45 procent langer); één kolom; een script dat de kolommen vult.
- **Later:** sinds 30 november 2026 staan in een `CardGroup` twee kaarten pas naast elkaar als elk minstens 20,5rem breed is (#1777); zie _Een geopende tabel past ook in een smalle kaart_.

## Een zoekpagina krijgt een filterkaart, een chip en een regel met de uitslagen

- **Datum:** 12 november 2026
- **Besluit:** het designsysteem krijgt drie componenten voor een pagina die zoekt (#1150): `FilterCard`, `Chip` met `ChipList`, en `OutcomeLine`.
  `Page.Sidebar` krijgt de optie `start` en `CheckboxGroup` een aantal achter elk vakje (`count`).
  - **FilterCard:** een `Disclosure` met de filters.
    Op een telefoon is het een uitklapper boven de resultaten, dicht als er al gekozen is.
    Vanaf 52rem staan de filters altijd in beeld en is de samenvatting weg.
    Dat laatste doet `::details-content`, dat nog niet overal werkt: zonder blijft het een uitklapper, die werkt ook.
  - **Chip:** een keuze die geldt, als link die de keuze weghaalt, met een kruis dat versiering is en de tekst "weghalen" voor een schermlezer.
  - **OutcomeLine:** de `OutcomeBar` smal naast een tekst met de aantallen; de tekst draagt de betekenis.
    Later: die balk is nu een `SplitBar` zonder getallen (_`OutcomeBar` wordt `SplitBar`, een balk in delen die zijn getallen kan tonen_, 4 december 2026).
  - **Page.Sidebar `start`:** de zijbalk staat vóór de hoofdkolom in de bron, op een breed scherm als kolom links van 17,5rem, en op een telefoon boven de hoofdkolom.
- **Waarom:** de filters horen bij een telefoon boven de resultaten en bij een breed scherm ernaast, en alleen zo blijft de volgorde in de bron gelijk aan die op het scherm.
  De aantallen achter de vakjes en de chips hebben anders geen eigen plek.
- **Alternatieven:** de filters in de zijbalk rechts, onder de resultaten op een telefoon; twee keer dezelfde filters (een uitklapper en een kaart) met CSS verborgen; een component in `apps/site`.

## Een vraagkaart en de kaart Op deze dag zijn eigen componenten

- **Datum:** 12 november 2026
- **Besluit:** het designsysteem heeft `QuestionCard` met `QuestionCard.Grid`, en `OnThisDay` (#1151).
  - **QuestionCard:** een kaart die één link is, met een vraag, een groot getal en een korte regel.
    De link heeft de vraag, het getal en de regel samen als naam.
    De kaarten staan in een lijst met drie kolommen op een breed scherm en één op een telefoon.
  - **OnThisDay:** een warme kaart met een kop, één regel inleiding, de wedstrijden (het jaar, de clubs en de uitslag) en een link naar meer.
- **Waarom:** de zoekpagina voor wedstrijden begint met negen vragen en een kaart met de wedstrijden van vandaag in eerdere jaren, en beide komen op meer pagina's voor als de site groeit.
  `Tile` past niet voor de vraagkaart: die heeft een kop en een beschrijving, en geen groot getal.
- **Alternatieven:** de kaarten in `apps/site` houden; `Tile` met een getal in de beschrijving; `KeyFigures` (dat is geen link).
- **Later:** de tekst van de vraag is in rust onderstreept, en niet alleen zolang de kaart onder de muis staat: zie _Links in de inhoud zijn onderstreept in rust en worden onder de muis altijd dikker_ (17 november 2026).
- **Later:** zie _De uitslagen van Op deze dag hebben de kleur van de uitkomst_ (30 november 2026): de inleiding kan uit meer zinnen bestaan, en de uitslagen hebben een kleur.
- **Later:** `OnThisDay` staat op het zachte vlak in plaats van het warme (23 december 2026, #2488).
  Zo volgt de kaart _Op een zoekpagina is wat filters of een zoekveld bevat warm_: daar zijn de andere kaarten nooit warm.

## De filters zijn een lijst van rijen, en een `Disclosure` zegt wat erin gekozen is

- **Datum:** 12 november 2026
- **Besluit:** `FilterCard` is vervangen door `FilterList` (#1157): een lijst van rijen, elk een `Disclosure`.
  `Disclosure` krijgt de optie `value`: wat er binnen gekozen is, rechts naast de samenvatting, in vet in de linkkleur.
  Een schermlezer hoort het na de samenvatting, met een verborgen komma ertussen: "Tegenstander, Ajax".
  In een `FilterList` staat de naam van de rij in de tekstkleur, zodat de keuze opvalt.
  Zonder `value` ziet een `Disclosure` er uit zoals hij was.
- **Waarom:** twee lagen (een kaart en daarin "Meer filters") zijn lastig te overzien.
  Eén lijst met de keuze in de dichte rij laat zien wat er gekozen is zonder alles te openen.
- **Alternatieven:** `FilterCard` houden en alleen de keuze toevoegen; een eigen component voor de rij; de keuze in de naam van de samenvatting.
- **Later:** vervangt `FilterCard` uit de beslissing "Een zoekpagina krijgt een filterkaart, een chip en een regel met de uitslagen": de filters zijn geen kaart meer die op een breed scherm altijd open staat.

## Een tabel met tekst kan korte koppen en korte tekens hebben

- **Datum:** 12 november 2026
- **Besluit:** een kolom van `DataTable` met `appearance="text"` kan een `abbreviation` hebben en `mark` zijn (#1163).
  - **`abbreviation`:** waar de tabel smaller is dan 44rem, toont de kop de letter, en anders het hele woord.
    Een schermlezer hoort altijd het hele woord, in een `abbr` met het woord als `title`.
    De tabel staat dan in een container, zoals een tabel met een kolom die opvouwt.
  - **`mark`:** de kop en de cellen staan in het midden.
  - **`DataTable.Mark`:** een kort teken in een cel dat een link is, zoals `2` of `?`, op de sterke vulling, en minstens 1,5rem in beide richtingen.
    Het teken is niet vet: vet in een tabel is alleen voor het kerngetal.
    `description` zegt de rest voor een schermlezer: "2 doelpunten zonder speler bij Ajax, 14 augustus".
- **Waarom:** de tabel van de kwaliteit heeft zeven kolommen met korte tekens, en op een telefoon passen alleen letters.
  Een teken van één teken is te klein als doel zonder vulling en minimale maat (WCAG 2.5.8).
- **Alternatieven:** de tabel met getallen, die alleen letters kent en geen links in een cel heeft.
  Altijd letters, ook op een breed scherm.
  Een eigen tabel in de site, die geen eigen CSS heeft.
- **Later:** een teken heeft sinds #1307 geen ruimte meer aan de zijkanten (de 1,5rem is de breedte van het doel, en de ruimte kwam er nog bij), zodat een kolom 1,5rem breed is en acht kolommen op 320 pixels passen: de tabel van de kwaliteit van wedstrijden kreeg de kolom Stadion en was daarmee 18 pixels te breed (16 november 2026).
  Een teken van twee of drie cijfers past in die 1,5rem; `e2e/admin-phone.spec.ts` controleert op 320 pixels dat de tabel met acht kolommen en getallen van twee cijfers niet breder wordt dan het scherm (16 november 2026).
  De tabel heeft sinds #2201 negen kolommen, met de kolom Plaatsen; `e2e/pages.spec.ts` controleert op 320 pixels dat de pagina niet breder wordt dan het scherm (19 december 2026).

### Een brede pagina zonder zijbalk vult de hele breedte

- **Datum:** 12 november 2026
- **Besluit:** een `Page.Main` met `wide` zonder `Page.Sidebar` krijgt in de `Page.Body` één spoor dat meegroeit, tot de breedte van een brede pagina (#1169).
  Met een zijbalk, en bij een pagina die niet breed is, blijft de indeling zoals ze was.
- **Waarom:** de body hield ook zonder zijbalk een tweede spoor vrij, en de tabel van de kwaliteit gebruikte bij 900 px maar de helft van de breedte.
- **Alternatieven:** een eigen klasse op de pagina in de site, die elke brede pagina zonder zijbalk opnieuw zou moeten kiezen.
  Elke brede pagina volle breedte geven, ook met een zijbalk: dan past de zijbalk er niet naast.
- **Later:** zie _De oude opbouw van een pagina is weg_ (#1182): de brede variant is weg en elke pagina is 64 rem breed.

## Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop

- **Datum:** 12 november 2026
- **Besluit:** `Page.Main` met `areas` is een raster met benoemde gebieden, naast de oude opbouw, die blijft werken tot #1182 haar weghaalt (#206, #1179).
  - **Een raster per pagina:** de pagina zegt welke gebieden ze heeft op een smal en op een breed scherm, en welke verdeling van de kolommen ze kiest, en elke cel noemt zijn gebied met `area`.
  - **`main` is het raster:** de cellen van de zijkolom zijn secties met een naam (`Page.Section`, een landmark `region`) binnen `main`, geen `aside` ernaast.
  - **De volgorde in de bron is de volgorde op een telefoon:** het brede raster zet cellen alleen opzij.
    Er is geen `order` en geen nieuwe regel met `:has()`.
  - **Wat de pagina's gelijk houdt:** de verdelingen komen uit vier tokens in `layout.css` (`--hf-page-columns-side`, `-equal`, `-narrow-side` en `-start-side`), er is één grens bij 52 rem, de ruimte tussen cellen is overal 2 rem en de rijen staan in een vaste volgorde: de kop, de werkbalk, de inhoud en de bronvermelding.
  - **Een werkbalk onder de kop:** `Page.Toolbar` is een rij over de hele breedte die op een telefoon omslaat en niet plakt, zonder `role="toolbar"` en zonder landmark.
    Een pagina zonder werkbalk laat de rij weg, dus er is geen lege ruimte.
  - **De hoofdinhoud loopt door:** de hoofdinhoud is één gebied dat over de rijen van de zijkolom loopt, de laatste rij van het brede raster neemt de resterende hoogte (`--hf-page-rows-wide`).
    Kaarten die alleen onder elkaar staan gaan samen in één `Page.Section` die zelf een raster met eigen rijen is.
  - **Eigenschappen in `style`:** `Page.Main` zet de gebieden, de rijen en de verdeling als custom properties in zijn `style`, en `page.css` heeft één regel voor een smal scherm en één vanaf 52 rem.
    `apps/site` heeft geen eigen CSS en de Content Security Policy staat `style` in de opmaak al toe.
  - **De grens van 52 rem blijft een getal in `page.css`:** een media query kan geen custom property lezen.
    `page-css.test.ts` controleert dat.
- **Waarom:** de zes vaste verdelingen en de regels met `:has()` groeiden per pagina, en een cel uit de zijkolom kon op een telefoon nooit vóór de hoofdinhoud staan zonder `order`, dat de volgorde van het toetsenbord breekt (2.4.3).
- **Alternatieven:** een algemeen rastercomponent met kolommen en `span` (meer API voor weinig winst); de huidige varianten uitbreiden met een eigenschap per cel; `order`; een stap die de CSS uit de tokens maakt (een extra gereedschap dat geen issue vraagt).
- **Later:** #1182 haalt de oude opbouw weg, zie _De oude opbouw van een pagina is weg_.
- **Later:** zie _De werkbalk staat naast de kop_ (16 november 2026): vanaf 52 rem staat de werkbalk in de tweede kolom, in de rij van de kop, en niet meer in een rij onder de kop.

## De oude opbouw van een pagina is weg

- **Datum:** 12 november 2026
- **Besluit:** er is één opbouw van een pagina: `Page.Main` met of zonder `areas` (#206, #1182).
  - **Weg:** `Page.Sidebar`, `Page.Body` als raster met kolommen, de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky`, de tokens `--hf-content-max-width-wide`, `--hf-page-max-width-wide`, `--hf-content-max-width-broad` en `--hf-sidebar-width-narrow`, en de regels met `:has()` en de subgrid in `page.css`.
  - **`Page.Body`** is een ruimte van één spoor: 38 rem breed en gecentreerd onder 52 rem, 64 rem breed vanaf 52 rem.
    Een `Page.Main` zonder `areas` is één kolom van 38 rem, aan het begin; met `areas` is hij zo breed als de pagina.
  - **Elke pagina is 64 rem breed**, ook die van het beheer met een tabel.
- **Gemeten:** op de gebouwde site met de verzonnen gegevens van de toegankelijkheidscontrole, ingelogd als eigenaar, op alle 40 pagina's van het beheer, bij 1440, 1280, 1100, 1024, 900, 400 en 320 pixels.
  Geen pagina scrolt opzij, en geen tabel heeft een eigen scrollgebied nodig.
  De breedste tabel van Kwaliteit is `/beheer/kwaliteit` met 611 pixels van de 978 die de pagina heeft; de andere tabellen van Kwaliteit zijn 565 pixels of smaller.
  De breedste tabel van het beheer is het verslag van een bekerwedstrijd met 914 pixels, daarna Bezoek met 836.
  Met de echte gegevens zijn de namen langer dan de verzonnen, dus kijk bij een tabel die breder wordt opnieuw (een tabel mag in zijn eigen scrollgebied scrollen, 1.4.10).
- **Waarom:** de oude opbouw had zes verdelingen met regels met `:has()` die elkaar raakten, en niemand gebruikte ze meer sinds #1180 en #1181.
  Een pagina van 84 rem was breder dan de kop, het menu en de voet.
- **Alternatieven:** de oude opbouw laten staan voor een volgende pagina (dode CSS die elke wijziging moet meedragen); `Page.Main` zonder `areas` ook 64 rem breed maken (dan worden de tekstpagina's te breed om te lezen).
- **Later:** de beslissingen _De inhoud staat in een smallere kolom, met plaats voor een zijbalk_, _Page.Body is het raster, met een hoofdkolom en een zijbalk_, _Een pagina van 64 rem, met kolommen van 36, 4 en 24 rem_, _De hoofdkolom is 38 rem, met 2 rem ruimte naast de zijbalk_, _De kaarten van een zijbalk staan standaard onder elkaar, naast elkaar is een optie_, _De tweede kolom begint bij 52 rem, voor alle pagina's met een zijbalk_, _Een pagina kan breed zijn, met een hoofdkolom van 58 rem en de zijbalk van 24 rem_ en _Een brede pagina zonder zijbalk vult de hele breedte_ gelden niet meer.
- **Later:** sinds 30 november 2026 staat elke tabel in een vlak dat opzij schuift als ze niet past (#1782); zie _Een tabel die niet past verbergt een kolom en wordt niet krapper_.

## Een rij van een tabel om in te vullen kan omhoog en omlaag

- **Datum:** 13 november 2026
- **Besluit:** een rij van `InputTable` kan twee knoppen krijgen naast de prullenbak, met een pijl omhoog en een pijl omlaag (`move` in de rij, `moveLabels` in de tabel).
  Het zijn verzendknoppen, zoals de prullenbak, dus het werkt ook zonder JavaScript.
  Waar een rij niet verder kan, is de knop er niet: de eerste rij heeft geen knop omhoog en de laatste geen knop omlaag.
  Elke knop heeft een `id`, zodat de server kan zeggen welke knop na de verplaatsing de focus krijgt.
  Een schermlezer hoort de naam van de rij en dan "omhoog" of "omlaag", zoals bij de prullenbak.
  `IconButton` kent daarvoor de pictogrammen `arrow-up` en `arrow-down`.
- **Waarom:** bij een lijst waarin de volgorde telt, zoals de spelers van een opstelling, moet de redacteur een rij kunnen verplaatsen zonder haar weg te halen en opnieuw in te vullen.
  Een knop die niets doet, is een stop voor het toetsenbord en een zin voor een schermlezer die nergens op slaat.
- **Alternatieven:** slepen (geen toetsenbord, veel code); een veld "plaats" (de redacteur moet tellen); de knop uitschakelen bij de eerste en de laatste rij (de Tab-volgorde stopt dan op een dode knop).
- **Later:** zie _Een rij van een tabel om in te vullen kan op één regel staan_ (19 december 2026): op één regel en in het blok van die vorm blijft de plek van een knop die er niet is leeg.

## Een rij van de opstelling loopt van links naar rechts, in de richting van de aanval

- **Datum:** 13 november 2026
- **Besluit:** de spelers van een rij staan van links naar rechts, gezien in de richting van de aanval van hun team, voor sc Heerenveen en voor de tegenstander, op het rechtopstaande en op het liggende veld.
  Rechtop (sc Heerenveen onderaan, de tegenstander bovenaan) staat de eerste speler van onze rij links en die van de tegenstander rechts.
  Liggend (sc Heerenveen links, de tegenstander rechts) staat de eerste speler van onze rij bovenaan en die van de tegenstander onderaan.
  Het formulier van een verslag zegt de volgorde bij de lijst met spelers van elk team.
  Er verandert niets in wat is opgeslagen.
- **Waarom:** zo is de opstelling bedoeld en zo slaat de redactie hem op: wedstrijd 12 van de kopie van acceptatie begint met een linksback en eindigt met een rechtsback.
  Het liggende veld tekende de rijen van onze ploeg van onder naar boven en die van de tegenstander van boven naar onder, dus een linksbuiten stond rechts.
- **Alternatieven:** de volgorde omdraaien, waarmee alle verslagen van de redactie veranderen.
- **Niet opgelost:** de opstellingen van de oude fansite (bron "Oude fansite") hebben alleen de linie per speler, dus links en rechts zijn daar niet te vertrouwen.
- **Later:** op 20 december 2026 bleek dat het archief een linie van rechts naar links schrijft, en draait de import haar om (#2221).
  Zie _De import van het archief draait elke linie van een formatie om_ in `importer.md`.

## `TopScorersTable` heeft de kolom Jaren en de balkschaal `scaleTo`, en `tableColumns` heeft H en S

- **Datum:** 14 november 2026
- **Besluit:** `TopScorersTable` krijgt de optie `showYears` met een tekst `years` bij elke speler, de optie `scaleTo`, en `tableColumns` krijgt `hattricks` (H) en `penalties` (S) (#1219).
  - **De kolom Jaren:** tussen de speler en de doelpunten, met het woord "Jaren" als kop en de jaren bij de club als tekst in de cel, zoals `2012–2014`.
    Het component rekent de jaren niet uit: de pagina schrijft ze.
    Zoals bij `showGoalsPerMatch` krijgt elke speler dan een eigen rij, en de spelers houden hun plaats en hun doelpunten.
    De regel onder de tabel blijft die van de doelpunten.
  - **`scaleTo`:** de doelpunten die een hele balk vullen.
    Zonder `scaleTo` vult de topscorer van de rijen de balk, zoals altijd.
    Een tabel met alleen een later deel van een lijst, zoals de plaatsen 11 tot en met 25 onder de eerste tien, geeft de doelpunten van de topscorer van de hele lijst, zodat de balken even lang zijn als boven.
  - **H en S:** de lijsten van alle seizoenen met de hattricks en de strafschoppen gebruiken `figure`, zoals Assists en Minuten.
    De `P` was al punten, dus de strafschoppen hebben de `S`.
- **Waarom:** de topscorers aller tijden willen de jaren bij de club zien, en een tweede tabel onder een `Disclosure` met balken die naar zijn eigen top schalen zou de elfde plek net zo lang maken als de eerste.
- **Alternatieven:** de jaren achter de naam in dezelfde cel (breekt af op een telefoon, en een schermlezer leest ze dan als deel van de naam); één tabel van 25 rijen in de `Disclosure`, met de eerste tien dubbel.
- **Later:** zie _De rest van een lijst komt met een knop in dezelfde tabel of lijst erbij_ in `site.md` (26 november 2026): de site gebruikt `scaleTo` niet meer, want de 25 plaatsen staan in één tabel; de optie blijft bestaan.
- **Later:** sinds 1 december 2026 staan de jaren op een smalle kaart onder de naam, in de rijkop (#1850); zie _Op een smalle kaart staan de jaren van een topscorer onder de naam_.

## Een groep kaarten is een onderdeel, en een rij van vier kerngetallen kan op een breed scherm in één rij

- **Datum:** 14 november 2026
- **Besluit:** `CardGroup` is een `section` met een naam: een kop van niveau 2 onder een lijn en de kaarten in `CardColumns` (#1210).
  De lijn heeft de rol `--hf-colour-border-group`: `sand-700` in licht en `blue-400` in donker.
  `KeyFigures` krijgt de prop `across`: vier getallen staan dan vanaf 52rem in één rij, en daaronder twee aan twee.
  Zonder `across` blijft het zoals op de pagina van een speler.
  Het raster met Grid Lanes is dat van `CardColumns`, dat de pagina Spelers al gebruikt.
- **Waarom:** Wedstrijden · Cijfers en Spelers · Cijfers (#1218) hebben dezelfde kop met lijn nodig, en één onderdeel houdt ze gelijk.
  Vier getallen naast elkaar lees je in één blik, en dat is wat de rij is voor.
- **Alternatieven:** de groep in de site bouwen, zodat twee pagina's hem elk bouwen; een eigen component voor de rij kerngetallen van Cijfers.
- **Later:** de 52 rem van `across` is de breedte van de kolom geworden, 42 rem (zie _Rasters en rijen van cijfers, vragen, spelers en uitslagen wisselen op de breedte van hun eigen kolom_, 19 november 2026).

## Een naam bij een wedstrijd is een `dt` in een `dl`, met de `Match` in de `dd`

- **Datum:** 14 november 2026
- **Besluit:** waar een kaart een wedstrijd een naam geeft, zoals "Grootste overwinning", is de lijst een `DescriptionList` met `stacked` en een `DescriptionList.Item` per regel: de naam is de `term`, de `Match` of de tekst de beschrijving (#1249).
  In Records zijn ook de reeksen en "Beslist met strafschoppen" een paar van dezelfde lijst.
  Een `dd` met een `Match` of een alinea heeft de grootte en het gewicht van gewone tekst, en de `Match` in een `dd` heeft alleen een kleine ruimte onder de term, geen eigen ruimte eronder.
- **Waarom:** een schermlezer hoort dat de naam bij de wedstrijd hoort, en de naam en de wedstrijd zijn niet meer twee losse stukken tekst.
- **Alternatieven:** alleen de regels met een `Match` een `dl` en de tekstregels een `List.Item` (een `dl` naast losse lijstitems is onzuiver en de opmaak verschilt); een nieuw onderdeel voor gelabelde regels (er is er al een).

## Op een zoekpagina is wat filters of een zoekveld bevat warm

- **Datum:** 14 november 2026
- **Besluit:** op een zoekpagina is wat filters of een zoekveld bevat warm, en zijn de andere kaarten wit, zacht of sterk, nooit warm (#1250).
  De rijen van `FilterList` hebben zelf het warme vlak, met de lijnen van het warme vlak voor de rand en de pijl, zonder kaart eromheen.
  De kaart met het zoekveld op `/spelers/zoeken` en `/nieuws/zoeken` is warm, ook met resultaten.
  De pagina van `Card` in Storybook zegt het in één alinea.
- **Waarom:** de bezoeker ziet op elke zoekpagina op dezelfde manier wat hij kan instellen en wat het resultaat is.
- **Alternatieven:** de filters in één warme kaart zetten, wat een extra laag om de rijen geeft; alleen wit en zacht toestaan voor de andere kaarten, wat sterk uitsluit zonder reden; de regel alleen in de code vastleggen.
- **Later:** de kaart met het zoekveld was zacht zonder resultaten en wit met resultaten; dat geldt niet meer.

## Een wedstrijd heeft twee metaregels met een vaste rol en een vaste volgorde

- **Datum:** 14 november 2026
- **Besluit:** `Match` heeft hoogstens twee metaregels, elk met een vaste rol en een vaste volgorde (#1258).
  - **Boven de clubs: wanneer en wat.** De dag (of de tijd bij een wedstrijd die nog komt), de competitie en de ronde, in die volgorde: "za 24 okt 2015 · Eredivisie · Speelronde 9".
    Zonder `competition` staat de ronde na de dag: "za 24 okt · Speelronde 9".
  - **Onder de clubs: waar en wie.** Het stadion en de scheidsrechter, in die volgorde, "Abe Lenstra Stadion · Danny Makkelie", na de doelpunten en `extra` en vóór de link naar het verslag.
    Is er maar één van de twee bekend, dan staat alleen die; is geen van beide bekend, dan is er geen regel.
    `referee` werkt nu ook zonder `competition`.
  - **Elk onderdeel blijft in één stuk** (`.hf-match-part`, een `inline-block` met een grootste breedte van de regel), zodat een regel die te lang is tussen twee onderdelen afbreekt; een onderdeel dat breder is dan de regel breekt zoals eerst.
    De scheidingstekens zijn verborgen voor een schermlezer en de spaties staan erbuiten, zoals voorheen.
  - **`Match` krijgt geen nieuwe eigenschap die de context noemt.** De pagina laat een onderdeel weg door `competition`, `stadium` of `referee` niet door te geven.
- **Later:** de rol van de twee regels (boven: wanneer en wat, onder: waar en wie) geldt niet meer voor een wedstrijd zonder uitslag: die zet de dag eerst in de onderste regel, en een wedstrijd met een uitslag zet de dag achter de ronde (zie _Een wedstrijd toont de regel met de clubs als gewone link, en de dag staat op een eigen plek_, 17 november 2026).
- **Gemeten** in de gebouwde Storybook (de story _Metaregels_, een kaart van 24 rem): een teken van de metatekst is gemiddeld 6,2 pixel breed, niet de 7,6 pixel van de schatting in het issue.
  De regel boven de clubs van een gewone Eredivisiewedstrijd ("za 24 okt 2015 · Eredivisie · Speelronde 9", 42 tekens, 256 pixel) past op 390 en 900 pixel op één regel, en onder 320 pixel (254 pixel beschikbaar) net niet.
  De regel onder de clubs met stadion en scheidsrechter (33 tekens, 209 pixel) past op alle drie de breedtes op één regel.
  Het weekend zonder tijd (51 tekens, 317 pixel) past op 390 en 900 pixel; de langste combinatie ("do 20 mei 21:00 · Play-offs Conference League · Eerste ronde, wedstrijd 1/2", 464 pixel) breekt op 390 en 900 pixel in twee regels, tussen twee onderdelen.
  Op een kaart past dus ongeveer 41 tekens op 320 pixel, 52 op 390 pixel en 54 op 900 pixel, meer dan het issue schatte.
- **Waarom:** de volgorde is op elke kaart dezelfde en leest van groot naar klein; de regel boven de clubs, die de wedstrijd herkenbaar maakt, past bij een gewone wedstrijd op één regel, en een afbreking valt tussen twee onderdelen.
- **Alternatieven:** alles op één regel boven de clubs (te lang: het stadion is bij ruim de helft van de wedstrijden bekend); het stadion boven en de scheidsrechter onder (de bovenste regel wordt te lang); één eigenschap `context` waarmee `Match` zelf onderdelen weglaat (meer API en een nieuw begrip om te documenteren); een afbreking binnen een onderdeel toestaan (een stadion of een competitie in tweeën op een smalle kaart).
- **Later:** zie _De volgorde van de regels van een wedstrijd hangt af van de competitie_ in `site.md` (3 november 2026): `competition` kiest de volgorde niet meer, de ronde staat altijd na de dag, en het stadion staat onder de clubs.
- **Later:** zie _Onder een naam begint een wedstrijd met de clubs_ (30 november 2026): met `detailsBelow` staat de regel van boven de clubs eronder.
  De volgorde binnen elke regel blijft gelden.
- **Later:** de dag van een gespeelde wedstrijd heeft geen weekdag meer en altijd het jaartal, zoals "24 okt 2015 · Eredivisie · Speelronde 9" (13 december 2026).
  Zie _Een gespeelde wedstrijd toont de dag van de week alleen in de kop van haar eigen pagina_ en _Een gespeelde wedstrijd heeft altijd haar jaartal_ in `redactie.md`.

## Een beschrijvingslijst kan de naam links en de waarde rechts zetten

- **Datum:** 14 november 2026
- **Besluit:** `DescriptionList` krijgt de eigenschap `aligned`, die samen met `stacked` de naam links en de waarde rechts op één regel zet, met een lijn tussen de paren (#1261).
  Zonder `stacked` doet ze niets.
- **Waarom:** het ontwerp van de kaart "De selectie in het kort" zet de naam links en de waarde rechts, en de kaart moet dan wel een bestaand onderdeel gebruiken; de gestapelde lijst zet de naam boven de waarde, en een kort getal is zo moeilijk te vergelijken.
- **Alternatieven:** de gestapelde lijst zoals de kaart Records (de naam boven de waarde: het ontwerp wijkt dan af); een nieuw onderdeel voor zulke regels (dubbel werk naast `DescriptionList`).
- **Later:** zie _Past een waarde niet naast haar term of antwoord, dan staat ze eronder_ (13 december 2026): naast elkaar blijven ze zolang de waarde op één regel naast de naam past, anders staat ze eronder.

## Vijf compacte keuzes krijgen kleinere letters en geen opvulling

- **Datum:** 15 november 2026
- **Besluit:** een compacte `SegmentedControl` of `SegmentedLinks` met vijf of meer keuzes zet de letters op 0,8125 keer de tekst eromheen (13 pixels) en laat de opvulling links en rechts weg (#1282).
  De regel in `segmented-control.css` kijkt met `:has(> :nth-child(5))` of er een vijfde keuze is, dus een component of een pagina hoeft niets door te geven.
  Met vier keuzes of minder verandert er niets.
- **Waarom:** de schakelaar van de competitie krijgt een vijfde keuze, Play-offs.
  Op een telefoon van 390 pixels is een cel ongeveer 72 pixels breed, en het langste label in vet, "Competitie", is dan 73 pixels breed op de maat van de metatekst, dus het woord brak in twee regels.
  Met 13 pixels en zonder opvulling past het op één regel, en de pagina scrolt niet zijwaarts.
- **Alternatieven:** de labels korter maken ("Comp."; een supporter leest het niet); een schakelaar die zijwaarts scrolt (de keuzes zijn dan niet allemaal te zien); een eigenschap voor de maat (dubbel werk, want het aantal keuzes zegt het al).
- **Later:** zie _De keuzes van de schakelaar zijn zo breed als hun tekst_ (16 november 2026): de regel met `:has(> :nth-child(5))` voor de compacte schakelaar is weg.
  De keuzes zijn zo breed als hun tekst en de klasse `hf-segmented-compact` neemt altijd de strakke stap (letters van 13 pixels en 0,5 rem aan weerskanten), voor elk aantal keuzes.

## De regel met de clubs in `Match` is de link naar de pagina van de wedstrijd

- **Datum:** 16 november 2026
- **Besluit:** `Match` met `reportHref` maakt de regel met de twee clubs en de uitslag de link naar de pagina van de wedstrijd, en de aparte regel eronder met "Voorbeschouwing", "Het verslag" of "Live" is weg, met de klasse `hf-match-report` en `hf-match-live` (#1332).
  De namen van de clubs en het streepje hebben de kleur van een link (`--hf-colour-text-link`, onder de muis `--hf-colour-text-link-hover`), in het gewicht van de regel: sc Heerenveen zwaarder.
  De uitslag houdt de kleur van de uitkomst in elke toestand, ook onder de muis, en een bezochte link heeft dezelfde kleur als een die niet bezocht is.
  In rust is er geen onderstreping en geen pijltje; onder de muis en bij focus van het toetsenbord is de regel onderstreept, zoals de titel van een discussie (`DiscussionItem`), en de focusring komt uit `base/focus.css`.
  Een wedstrijd zonder pagina is gewone tekst in de tekstkleur.
  De naam van de link begint met wat je ziet en zegt daarna waar hij heen gaat, in tekst voor een schermlezer: "sc Heerenveen 2 tegen 0 Ajax, verslag", "Ajax tegen sc Heerenveen, voorbeschouwing" en "sc Heerenveen tegen Ajax, live verslag".
  De eigenschappen `live` en `preview` blijven en bepalen alleen nog die woorden.
  De andere regels van de wedstrijd (wanneer, de doelpuntenmakers, waar en wie, "Gegevens nog niet beschikbaar" en de notitie) staan buiten de link.
- **Waarom:** bijna elke wedstrijd heeft een pagina, dus een aparte link onder elke regel herhaalde zich tientallen keren, en een hele regel is op een telefoon makkelijk te raken.
  De uitslag hoort bij de link, want een link om alleen de clubs gaf twee links naar dezelfde pagina aan weerszijden van de uitslag.
  Zonder onderstreping zie je aan de kleur van de clubs welke wedstrijd een pagina heeft; een lijst met tientallen onderstreepte regels is onrustig, en de regel staat niet in een zin, dus de eis dat een link in een zin onderstreept is (1.4.1) geldt hier niet.
  De link is op 390 pixels 21 pixels hoog en het volgende doel in de lijst, de link van de volgende wedstrijd, ligt ruim 100 pixels verder, dus een cirkel van 24 pixels om de link raakt geen ander doel en de ruimte eromheen haalt 2.5.8 (gemeten in het verhaal Met een pagina).
  In forced colours krijgt de link de kleur van het systeem voor links.
  Een wedstrijd die live is, toont geen eigen teken in de lijst: de pagina van de wedstrijd heeft de stand.
- **Alternatieven:** de aparte link houden; alleen de clubs als link, zonder de uitslag; altijd onderstreept, met of zonder pijltje; de tekstkleur houden, zodat je in rust niet ziet welke regel een link is; "Live" houden als klein label.
- **Later:** de regel is in rust niet meer zonder onderstreping: hij is onderstreept als een gewone link en wordt onder de muis en bij focus dikker (zie _Een wedstrijd toont de regel met de clubs als gewone link, en de dag staat op een eigen plek_, 17 november 2026).
- **Later:** de regel is in rust onderstreept en wordt onder de muis dikker, zoals elke link in de inhoud: zie _Links in de inhoud zijn onderstreept in rust en worden onder de muis altijd dikker_ (17 november 2026).

## De keuzes van de schakelaar zijn zo breed als hun tekst

- **Datum:** 16 november 2026
- **Besluit:** elke keuze van `SegmentedControl` en `SegmentedLinks` is zo breed als zijn label in dikke letters plus 0,75 rem aan weerskanten, en de baan is zo breed als alle keuzes samen (#1323).
  De baan wordt niet breder of smaller als een andere keuze gekozen wordt, want de dikke letters bepalen de breedte, zoals voorheen.
  Een schakelaar met drie keuzes is dus korter dan een met vijf.
  De knop volgt niet meer uit het aantal keuzes en de plaats van de gekozen keuze.
  Een kleine hulp in de component (`useSegmentedThumb`) meet de gekozen keuze en zet haar plaats en breedte op de groep.
  De knop schuift met een overgang op `translate` en `inline-size` in dezelfde duur en met dezelfde curve als eerst, en springt met `prefers-reduced-motion: reduce`.
  Zonder script, en in de HTML van de server, tekent de gekozen keuze de knop zelf met haar eigen `::before`, op dezelfde plek, zodat een link ook dan goed staat.
  De groep markeert zich met `data-placed` zodra de knop gemeten is; dan neemt de knop van de groep het over.
  Een keuze is nog steeds over de hele hoogte van de baan te raken.
- **Waarom:** naast de kop is de ruimte van de werkbalk smal, en gelijke breedtes maken een schakelaar met drie keuzes even breed als een met vijf, terwijl de breedte van de langste keuze het enige is dat de keuzes werkelijk nodig hebben.
- **Alternatieven:** gelijke breedtes houden en de letters verkleinen (nu 13 pixels bij vijf keuzes, wat de leesbaarheid kost voor alle schakelaars); een schakelaar die op een smalle plek een keuzelijst wordt (een tweede bediening voor dezelfde keuze); de knop plaatsen met CSS anchor positioning (nog niet in elke browser, en een overgang tussen ankers is niet overal te zien); een knop als eigen element per keuze, die niet schuift.

## Een strakke stap op een smalle plek

- **Datum:** 16 november 2026
- **Besluit:** wordt de plek van een schakelaar smaller dan de schakelaar zelf, dan gaan de letters naar 13 pixels en de ruimte aan weerskanten naar 0,5 rem, op elke schermbreedte (#1323).
  Het component beslist dit met een containerquery, geen pagina bepaalt zijn eigen indeling.
  `Page.Toolbar` is daarvoor een plek met een eigen breedte (`container-type: inline-size`), ook onder 52 rem.
  De grenzen hangen af van het aantal keuzes, want de breedte van de schakelaar doet dat: onder 15 rem voor twee of drie keuzes, onder 19 rem voor vier en onder 24 rem voor vijf of meer.
  Vijf keuzes krijgen onder 20 rem, op een telefoon van 320 pixels, nog een stap: 0,25 rem aan weerskanten.
  De klasse `hf-segmented-compact` neemt de strakke stap altijd.
- **Waarom:** vijf keuzes zijn 368 of 376 pixels breed, en de zijkolom is tussen 52 en 60 rem smaller dan dat; met de strakke stap (311 of 318) past elke schakelaar vanaf 52 rem, en ook op een telefoon van 390 pixels.
  Op 320 pixels is de werkbalk 288 pixels breed en past vijf keuzes na de extra stap in ongeveer 278 pixels.
  Een zijkolom van ongeveer 16 rem, op een telefoon op zijn kant met een grote inzet, is smaller dan dat: daar breekt het langste woord, maar de pagina scrolt niet zijwaarts.
- **Alternatieven:** een extra rij onder de kop als hij te breed is (de projecteigenaar wilde geen terugvalrij); een kleinere schakelaar met minder keuzes; de grenzen uit de inhoud van de schakelaar laten volgen (een containerquery kan niet vragen naar de breedte van wat erin staat).
- **Later:** zie _Met grote tekst breken legenda's en Op deze dag eerst af, en keuzes die niet naast elkaar passen staan onder elkaar_ (5 december 2026).
  Het langste woord breekt niet meer: passen de keuzes na de strakke stap nog niet naast elkaar, dan staan ze onder elkaar.
  De strakke stap blijft zoals hier staat.

## De werkbalk staat naast de kop, de terugkeerlink heeft een gebied, en Kop 1 en Kop 2 krijgen meer lucht

- **Datum:** 16 november 2026
- **Besluit:** `Page.Toolbar` zit in het gebied `toolbar`, en de pagina bepaalt waar dat gebied staat (#1324).
  De openbare pagina's zetten het vanaf 52 rem in de rij van de kop, in de tweede kolom (`'head toolbar'`), met zijn bovenkant op de bovenkant van de kop; het beheer houdt een eigen rij over de hele breedte.
  De werkbalk is een plek met een eigen breedte (`container-type: inline-size`), dus de bedieningselementen slaan om binnen de kolom, en een schakelaar die breder is dan de kolom neemt zelf de strakke stap.
  Er is geen terugvalrij onder de kop.
- **Besluit:** `Page.Back` is een cel in het gebied `back`, voor een terugkeerlink boven de kop.
  Vanaf 52 rem staat het gebied in een rij over de hele breedte, onder 52 rem is het de eerste rij.
  De ruimte onder de link is de middelgrote stap, op elke breedte, zodat de link dicht bij de kop staat.
  `Page.Title` blijft bestaan voor de pagina's die een kop met één bediening ernaast willen; de pagina van een speler gebruikt het niet meer.
- **Besluit:** `--hf-heading-1-line-height` en `--hf-heading-2-line-height` zijn 1,15 (was 1 en 1,05), net als Kop 3.
- **Waarom:** een naam die op twee regels staat, heeft ruimte tussen de regels nodig, en Kop 1 zou anders losser zijn dan Kop 2.
  Het component beslist over de strakke stap en de pagina over het gebied, zodat geen pagina zijn eigen indeling van de werkbalk bepaalt.
- **Alternatieven:** alleen Kop 1 aanpassen (Kop 1 wordt dan losser dan Kop 2); de werkbalk in `Page.Title` zetten; een eigenschap op `Page.Toolbar` die de plek kiest.
- **Later:** vervangt de regel _Een werkbalk onder de kop_ in _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ (12 november 2026), en vult _Een strakke stap op een smalle plek_ aan: de werkbalk is nu de tweede kolom naast de kop.

## Een wedstrijd toont de regel met de clubs als gewone link, en de dag staat op een eigen plek

- **Datum:** 17 november 2026
- **Besluit:** alle links gebruiken drie tokens voor de onderstreping: `--hf-link-underline-thickness` (`0.0625em`), `--hf-link-underline-thickness-hover` (`0.125em`) en `--hf-link-underline-offset` (`0.15em`), in `tokens/typography.css` (#1346).
  De gewone link, `.hf-match-link`, de kop van een nieuwsitem, de titel van een discussie, de spelernaam in `MatchSubstitutes` en de sorteerlink in `DataTable` gebruiken ze.
  De navigatie en de snelkoppelingen houden hun eigen markering van de huidige pagina.
  **Waarom:** de waarden stonden op zes plaatsen los en liepen uiteen, in em en in pixels.
  Em schaalt mee met de tekst, en één plek maakt een volgende wijziging klein.
  **Alternatieven:** pixels voor alles (schaalt niet mee met de tekst), of de waarden per component laten (de uiteenloop blijft).
- **Besluit:** `.hf-match-link` is in rust onderstreept en wordt onder de muis en met focus dikker, zoals een gewone link.
  De kop van een nieuwsitem en de titel van een discussie blijven alleen onder de muis en met focus onderstreept, en worden dan dikker.
  **Waarom:** de eigenaar wil dat de regel met de clubs als link te herkennen is, ook zonder muis.
  **Alternatief:** onderstreping alleen onder de muis laten, zoals eerst.
- **Besluit:** een wedstrijd zonder uitslag zet de dag (of de tijd, of "Uitgesteld" of "Geannuleerd") als eerste onderdeel van de onderste metaregel; de bovenste regel heeft dan alleen de competitie en de ronde, en de onderste regel is er altijd.
  Een wedstrijd met een uitslag, een lopende wedstrijd ook, zet de dag als laatste onderdeel van de bovenste regel ("Eredivisie · Speelronde 9 · za 24 okt 2015"), en de onderste regel heeft de dag niet.
  **Waarom:** bij een wedstrijd die komt staat eerst wat het is en dan wanneer en waar, en bij een gespeelde wedstrijd staat de dag bij de ronde.
  **Alternatief:** de dag altijd bovenaan laten staan.
- **Besluit:** `.hf-match-score` heeft geen opvulling meer, en de naam van onze club in de regel met de clubs heeft het gewicht van een naam, `--hf-name-font-weight` (600), in plaats van dat van nadruk (700).
  De regel is `.hf-match-clubs .hf-match-own`: de naam in de kop van de pagina van een wedstrijd (`MatchHeader`) gebruikt dezelfde klasse en blijft zoals hij was, in het gewicht van Kop 3.
  **Waarom:** de eigenaar vindt 700 te zwaar naast de uitslag, en het designsysteem heeft al een token voor het gewicht van een naam; een eigen getal mag niet (`weight-css.test.ts`).
  **Alternatief:** een eigen token voor deze ene naam.
- **Later:** vervangt de onderstreping van `.hf-match-link` uit _De regel met de clubs in `Match` is de link naar de pagina van de wedstrijd_ (#1332) en de rol van de twee metaregels uit _Een wedstrijd heeft twee metaregels met een vaste rol en een vaste volgorde_ (#1258).
- **Besluit:** `Match` krijgt `attendance`, het aantal toeschouwers, en een gespeelde wedstrijd zet het in de onderste metaregel tussen het stadion en de scheidsrechter, elk alleen als we het weten (#1346).
  Het getal staat in de Nederlandse notatie met het woord erachter ("26.100 toeschouwers"), 0 is "Zonder publiek", zoals de pagina van een wedstrijd het zegt, en een onbekend aantal toont niets.
  De lijsten met details (`withDetails`) geven `matches.attendance` door, op de plaatsen waar ze het stadion en de scheidsrechter al doorgeven.
  **Waarom:** de eigenaar wil het aantal toeschouwers in de lijst zien, en het staat al in de gegevens en op de pagina van een wedstrijd, dus het bronbeleid verandert niet.
  **Alternatief:** alleen op de pagina van de wedstrijd laten staan.
- **Later:** vervangt dat de kop van een nieuwsitem en de titel van een discussie alleen onder de muis en met focus onderstreept zijn, en de dikte van `0.125em` onder de muis in `--hf-link-underline-thickness-hover` (nu `1.5px`): zie _Links in de inhoud zijn onderstreept in rust en worden onder de muis altijd dikker_ (17 november 2026).
  Wat voor `.hf-match-link` gold, geldt nu voor alle links in de inhoud.
- **Later:** zie _Onder een naam begint een wedstrijd met de clubs_ (30 november 2026): met `detailsBelow` staat de bovenste metaregel onder de clubs.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): `--hf-link-underline-offset` is `0.12em`, ook in de foutpagina zonder designsysteem en in `offline.html` en `storing.html`.

## Het teken in een `DataTable` zegt dat er iets ontbreekt, en is rood

- **Datum:** 17 november 2026
- **Besluit:** `.hf-data-table-mark` heeft een rode achtergrond (`--hf-colour-background-missing`, rood 100 in licht en rood 900 in donker) en rode tekst (`--hf-colour-text-missing`).
  De tekst haalt 4,5:1 op die achtergrond in licht en donker, en `data-table-css.test.ts` controleert dat.
  Het teken houdt zijn letter of getal en zijn naam voor een schermlezer, dus rood is niet het enige signaal.
- **Besluit:** er is één vorm, geen extra klasse of optie.
  Elk gebruik van `mark: true` en van `DataTable.Mark` zegt dat er iets ontbreekt: de tabellen met gaten in het beheer en de story van het component.
  De vakjes met een volgnummer (`mark: String(number)`) in de formulieren van het beheer zijn iets anders en gebruiken `DataTable.Mark` niet.
- **Waarom:** rood zegt dat er werk ligt, en je ziet in één blik waar iets ontbreekt.
  De sterke achtergrond van een vlak viel te weinig op.
- **Alternatieven:** een extra klasse en optie voor een neutraal teken (geen gebruik dat het nodig heeft); alle tekens rood met een eigen tekstkleur zonder token.
- **Later:** sinds 21 december 2026 heeft een cel voor de bezoeker een eigen, rustig teken voor een gegeven dat ontbreekt (#2306); zie _Een ontbrekend gegeven is een rustig streepje met een verborgen woord_.
  Dit besluit blijft staan: het rode teken is voor de redactie.

## Elke tabel van `DataTable` die een lijst is, sorteert standaard

- **Datum:** 17 november 2026
- **Besluit:** elke tabel van `DataTable` die een lijst is, sorteert standaard, in de browser, en een tabel gaat er alleen uit met een reden (#1355).
  Een ranglijst, een lijst in twee tabellen, een tabel met een totaalrij of een gaprij, een vaste reeks in een eigen volgorde en een vergelijking naast elkaar sorteren niet.
  Dat geldt voor tabellen met getallen en met tekst, op de site en in het beheer.
  - **Wat de pagina doet:** niets, om te sorteren.
    `sortable={false}` op de tabel zet het uit, `sortable: false` op een kolom zet het voor die kolom uit, en de code zegt waarom.
    Een kolom met een verborgen kop (`hidden`) of een andere zichtbare kop (`shown`) sorteert alleen met `sortable: true`, want de knop heet naar `name`.
    Een tabel van minder dan twee rijen heeft niets om te ordenen en geeft geen knoppen.
  - **Een fout, geen stil verkeerde volgorde:** een tabel met `position`, een `total`-rij of een `gap`-rij, of in een `DataTable.Group`, die niet `sortable={false}` zegt, geeft een fout bij het tekenen.
    `DataTable.Group` kijkt naar zijn directe kinderen; een tabel die een component eromheen zet, moet het zelf zeggen.
  - **De waarden:** een cel van een tabel met getallen is een getal, tekst of `{ sortValue, text }`.
    Een cel van een tabel met tekst is tekst, een getal of `{ sortValue, content }`.
    `sortValue: null` is een lege cel, zoals `?` en `…` in de tabellen met gaten.
    Een cel zonder waarde, zoals een koppeling of een teken, laat de kolom niet sorteren.
    Een rij kan `sortHeader` hebben, de waarde van de rijkop om op te sorteren, zodat "van Basten" onder de B staat en "de Jong" onder de J; de kop zelf blijft zoals hij is.
  - **Het ordenen:** getallen sorteren als getallen en tekst met de Nederlandse regels (`Intl.Collator('nl')`).
    Een lege cel staat bij elke richting achteraan.
    Gelijke waarden staan in de gegeven volgorde van de rijen, behalve in een tabel met getallen, waar de rijkop nog beslist, zodat de lijst met tegenstanders zich gedraagt zoals hij deed.
  - **Drie klikken:** de tabel begint in de volgorde van de pagina, zonder pijl en met `aria-sort="none"` op elke kop.
    De eerste klik sorteert (het grootste getal eerst, tekst van A tot Z), de tweede keert om, en de derde zet de tabel terug in de volgorde van de pagina.
    De beleefde regel zegt dan "Niet meer gesorteerd, in de volgorde van de pagina".
  - **Zonder JavaScript en zonder sorteren:** de server stuurt de tabel in de volgorde van `rows`, met koppen van gewone tekst.
    Een tabel die niet sorteert, stuurt geen script mee.
    De gekozen volgorde staat niet in het adres en wordt niet bewaard.
- **Waarom:** de bezoeker zoekt een uiterste (de meeste toeschouwers, de meeste doelpunten) in lijsten van tientallen rijen, en moet dat in elke tabel op dezelfde manier kunnen.
  Als standaard kost het de pagina niets, en vergeet niemand een tabel.
  De volgorde van de pagina heeft betekenis (de nieuwste eerst, A tot Z), en een bezoeker die hem kwijt is, heeft anders alleen een nieuwe lading als weg terug.
- **Alternatieven:** alleen de lijsten kiezen die erom vroegen (blijft ongelijk, en elke pagina moet eraan denken); sorteren in het adres (elke pagina krijgt een parameter en een herlading, meerdere tabellen op één pagina botsen, en de pagina's zijn statisch en gecachet op gedeelde hosting); twee standen in plaats van drie (geen weg terug zonder te herladen); een aparte knop voor de oorspronkelijke volgorde (een extra bedieningselement per tabel); de keuze bewaren in `localStorage` (een sleutel per tabel en een afspraak over wat we bewaren); een voorvoegsel zelf weglaten (het component kent de namen niet, en "De Graafschap" is een club en geen achternaam).
- **Later:** vervangt van _Een tabel sorteert op een kolom met knoppen in de koppen, die er alleen met JavaScript zijn_ (31 oktober 2026) de regels dat een tabel opt-in sorteert, dat een tabel met tekst niet sorteert en dat twee klikken genoeg zijn.
- **Later:** sinds 30 november 2026 stuurt elke tabel het script van het schuivende vlak mee (#1782); zie _Een tabel die niet past verbergt een kolom en wordt niet krapper_.
- **Later:** sinds 21 december 2026 kan een tabel in een beginvolgorde staan (#2306); zie _Een sorteerbare tabel kan in een beginvolgorde staan_.
  De regels dat de tabel zonder pijl begint en dat de derde klik de volgorde van de pagina teruggeeft, gelden dan voor die beginvolgorde.
- **Later:** sinds 21 december 2026 mag het adres de beginvolgorde van één tabel noemen, als ingang vanaf een link (#2309); zie _`?sorteer=<kolom>` mag in het adres als ingang vanaf een link, en een klik op een kop zet niets in het adres_.
  De regel dat de gekozen volgorde niet in het adres staat, geldt nog voor een klik op een kop.

## De kolommen van de tabellen hebben een pictogram in plaats van een letter

- **Datum:** 17 november 2026
- **Besluit:** de kolommen van `tableColumns` hebben een pictogram in plaats van een letter, en de legenda toont pictogram en woord (#1368).
  `TableColumnIcon` tekent de pictogrammen, `DataTable` en de tabellen die hun koppen uit `tableColumns` halen (`StandingsTable`, `TopScorersTable`, `RecordTable` en `PlayerFiguresTable`) tonen ze, en `tableLegend` levert de legenda als iets wat een pagina kan tonen.
  - **Het stelsel:** het veld is de wedstrijd en de bal is het doelpunt.
    Een grote badge zegt de uitkomst of het teken, een klein veld erover zegt "per wedstrijd", en een doel met iets eronder is een strafschop (de stip) of een nul.
    Kleur herhaalt altijd een vorm en vervangt hem nooit.
  - **De namen:** het pictogram heeft de naam van de sleutel in `tableColumns`.
    `abbreviation` is uit `tableColumns` verdwenen, en `DataTableColumn` houdt `abbreviation` voor kolommen die er niet in staan, zoals `Gem`.
    **Later:** zie _Elke metaregel is secundair, en metatekst is 400_ (23 november 2026): de kolom heet overal `Gem`, zonder punt, en de stand van Prognose gebruikt `tableColumns.points` in plaats van de letter `P`.
  - **De toegankelijkheid:** het pictogram is `aria-hidden`, de kop en de sorteerknop hebben het hele woord als naam, en de legenda blijft onder elke tabel.
    In geforceerde kleuren zijn de vullingen `CanvasText` of `Canvas`.
  - **De ballen:** elke bal heeft een eigen `useId` voor zijn clip, zodat twee ballen in één tabel elkaar niet storen.
  - **De legenda:** de items staan los van elkaar met ruimte ertussen, zonder komma's, en een `note` blijft tussen haakjes.
- **Waarom:** de letters moesten uitgelegd worden, en drie letters hadden twee woorden (G, D, P).
  Een pictogram is te zien zonder legenda en heeft per kolom één betekenis.
  De projecteigenaar koos de set na drie rondes.
- **Alternatieven:** de letters houden; de woorden altijd tonen (te breed op een telefoon); de letters met een pictogram ernaast.
- **Later:** vervangt _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_ (2 november 2026), voor zover het gaat om letters.

- **Datum:** 17 november 2026
- **Besluit:** de pictogrammen van de kolommen en `MatchEventIcon` staan 8 graden gedraaid (rechtsom), niet 12.
- **Waarom:** één hoek voor alle pictogrammen; de projecteigenaar koos 8 graden.

- **Datum:** 17 november 2026
- **Besluit:** het woord van `substituted` is "ingevallen", en `substitutedOff` is "gewisseld".
- **Waarom:** de twee woorden zijn samen een paar (voltooid deelwoord), en passen bij de pijlen van `MatchEventIcon`.
- **Alternatieven:** "invallers" houden; dan staan "invallers" en "gewisseld" naast elkaar in een andere vorm.

- **Datum:** 17 november 2026
- **Besluit:** twee nieuwe vulkleuren als tokens: `--hf-colour-icon-shirt` (lichtblauw, blauw-300 in licht en donker) en `--hf-colour-icon-boot` (grijs, grijs-400 in licht en grijs-300 in donker), met randen in `--hf-colour-text-default`.
- **Waarom:** de rand houdt het 3:1 van niet-tekstcontrast, zoals bij de kaarten, zodat de vulling zelf niet aan 3:1 hoeft te voldoen.
  De tokens zijn alleen voor het shirt en de schoen.
- **Later:** zie _De bal van de kolomkoppen is de enige voetbal op de site_ (29 november 2026): de bal staat in een eigen component, `Football`, dat ook `MatchEventIcon` en `Icon` gebruiken.
- **Later:** zie _Eén onderdeel `MatchIcon` tekent de pictogrammen van wedstrijden en tabellen_ (29 november 2026): `TableColumnIcon` is nu `MatchIcon`, de pijlen zijn 1,8 dik en de kaarten houden hun kleur in geforceerde kleuren.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## Links in de inhoud zijn onderstreept in rust en worden onder de muis altijd dikker

- **Datum:** 17 november 2026
- **Besluit:** elke link in de inhoud van een pagina heeft een onderstreping in rust, en krijgt onder de muis en met de focus een lijn van 1,5 pixel, ook als hij in rust geen lijn heeft (#1371).
  Dat geldt voor het hele site, het beheer inbegrepen.
- **Waarom:** twee soorten links in dezelfde inhoud (met en zonder lijn) zijn onrustig en niet te verklaren: de koppen van nieuws en forum hadden geen lijn, de links naar wedstrijden en spelers wel.
  Eén regel is voorspelbaar, en herkenning is niet meer afhankelijk van alleen de kleur (1.4.1).
  Eén dikte onder de muis maakt hover overal hetzelfde teken.
- **Alternatieven:** de koppen laten zoals ze waren; geen lijn in rust voor alle links (een link in een zin is dan alleen aan kleur te herkennen); 2 pixel onder de muis, zoals de basisregel tot nu toe had.
- **Later:** vervangt _Koppen in een nieuwsregel zijn pas onderstreept bij hover en focus_ (23 oktober 2026), de regel over de titel van een discussie en over `Tile` en `QuestionCard` die in rust geen lijn hebben, en de dikte van 2 pixel onder de muis van de basisregel (`0.125em`).
  Het slot van _De regel met de clubs in `Match` …_ (#1332) en _Een wedstrijd toont de regel met de clubs als gewone link_ (17 november 2026) is hierdoor de regel voor alle links in de inhoud.

## Wat navigatie is, blijft zoals het is

- **Datum:** 17 november 2026
- **Besluit:** het hoofdmenu, de balk met snelkoppelingen, de schakellinks, de paginering, de filterchips, de ronde link naar boven, de ankerlinks bij een kop en de sorteerknoppen in tabelkoppen vallen niet onder de regel voor inhoud.
  De paginering blijft onderstreept, de sorteerknoppen houden hun lijn en krijgen onder de muis de lijn van 1,5 pixel.
- **Waarom:** het zijn bediening, geen inhoud, en de huidige pagina is er al zichtbaar gemarkeerd met een lijn of gewicht.
- **Alternatieven:** ook deze links gelijk trekken met de regel voor inhoud; de paginering zonder lijn in rust.
- **Later:** op papier hebben de sorteerknoppen geen lijn (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.

## In een kaart of rij die een link is, is alleen de tekst die het doel noemt onderstreept

- **Datum:** 17 november 2026
- **Besluit:** bij een kaart of rij die als geheel een link is, staat de lijn onder de kop, de titel, de naam of de vraag, en niet onder datum, bron of andere kleine tekst.
- **Waarom:** de lijn zegt wat de link noemt, en een rij vol onderstreepte kleine tekst is onrustig.
- **Alternatieven:** alles in de kaart onderstrepen; de kaart zonder lijn in rust laten.

## De footer heeft geen onderstreping in rust

- **Datum:** 17 november 2026
- **Besluit:** de links in de footer zijn in rust niet onderstreept en krijgen onder de muis en met de focus de lijn van 1,5 pixel.
- **Waarom:** de footer is een rij met korte links, zoals de header, en geen inhoud.
- **Alternatieven:** de footer onderstreept laten.

## De Nieuwskop heeft regelafstand 1,5

- **Datum:** 17 november 2026
- **Besluit:** `--hf-headline-line-height` gaat van 1,35 naar 1,5.
- **Waarom:** de lijn onder een kop die altijd zichtbaar is, heeft meer ruimte nodig tussen twee regels van een kop die afbreekt, anders raken de lijn en de regel eronder elkaar.
- **Alternatieven:** 1,35 houden; de regelafstand alleen bij `NewsItem` en `DiscussionItem` verhogen, zodat andere koppen hetzelfde blijven.
- **Later:** vervangt de regelafstand van 1,35 van de Nieuwskop, zoals die in `typography.css` en in de besluiten over de Nieuwskop staat.

## De lijn onder de muis is 1,5 pixel, overal

- **Datum:** 17 november 2026
- **Besluit:** `--hf-link-underline-thickness-hover` wordt `1.5px`, en de losse waarden van 1,5 pixel bij de kop van een nieuwsregel en de titel van een discussie verdwijnen.
- **Waarom:** één dikte, voor een link met en zonder lijn in rust, en een lijn die niet te zwaar wordt naast de tekst.
- **Alternatieven:** 2 pixel (`0.125em`), zoals de basisregel had; 1,5 pixel alleen bij koppen.
- **Later:** vervangt de dikte van `0.125em` onder de muis uit de basisregel van `Link`.

## Het pictogram in een tabelkop krimpt niet, en een kolom met cijfers is zo breed als zijn cijfers

- **Datum:** 18 november 2026
- **Besluit:** `.hf-table-icon` en `.hf-match-event-icon` krijgen `max-inline-size: none` (#1376).
- **Waarom:** de basisstijl voor `svg` geeft elke tekening een grootste breedte van 100% van haar omgeving, en in een kolom die zo smal is als zijn cijfers rekent de browser dat terug naar nul, waardoor het pictogram krimpt.
- **Alternatieven:** het pictogram een vaste breedte geven met `min-inline-size`, wat de oorzaak laat staan; de basisstijl veranderen, wat alle tekeningen raakt.

- **Datum:** 18 november 2026
- **Besluit:** elke cel en kop met `hf-numeric` heeft `inline-size: 1%`, `min-inline-size: 2ch`, `box-sizing: content-box` en `white-space: nowrap`.
  De kolom is zo breed als zijn inhoud, met ruimte voor twee cijfers, en de rijkop neemt de ruimte die de rij overhoudt.
  Twee tabellen met dezelfde cijferkolommen onder elkaar, zoals in de kaart "Hoe de wedstrijden verlopen", hebben daardoor kolommen van dezelfde breedte, ook als hun rijkoppen verschillen.
  De tabel Alle spelers zet de minimale breedte op 0, omdat acht kolommen met ruimte voor twee cijfers niet op een telefoon van 320 pixels passen; haar kolommen zijn zo breed als hun cijfers en pictogram.
- **Waarom:** de breedte van een cijferkolom hoort niet af te hangen van de lengte van de rijkoppen, en `content-box` houdt de ruimte voor twee cijfers los van de padding, die per tabel verschilt.
- **Alternatieven:** een vaste breedte voor cijferkolommen, wat breekt bij een score als 35–17 en bij een kop met een woord; alleen `DataTable`, wat de andere tabellen uit de pas laat lopen; `table-layout: fixed`, waarbij de browser de inhoud niet kent.
- **Later:** sinds 30 november 2026 heeft elke cijferkolom dezelfde ruimte aan de zijkanten, en wachten basis, gewisseld, ingevallen, geel en rood van Alle spelers bij weinig ruimte achter "Toon meer" (#1782); zie _Tussen twee cijferkolommen staat op elke breedte 16 pixels_.

## De doelpunten hebben een gewone bal, zonder plus

- **Datum:** 18 november 2026
- **Besluit:** het pictogram van `goals` is een gewone bal zonder badge (#1383).
- **Waarom:** de plus betekent alleen iets naast de min van de tegendoelpunten, en die staan in geen enkele tabel naast elkaar. Een speler scoort alleen, en in de tabellen van clubs staat "voor–tegen" al in de legenda.
- **Alternatieven:** een tweede pictogram met de plus voor de doelpunten van een club (twee sleutels voor één woord, en de plus staat dan nog steeds nergens naast de min); een prop op `TableColumnIcon`.
- **Later:** vervangt van _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026) alleen de beschrijving dat `goals` een bal met een groene plus is.

## Het shirt in de kolompictogrammen is gestreept met twee pompeblêden, en de lijnen zijn even dik

- **Datum:** 18 november 2026
- **Besluit:** het shirt van `started` heeft drie witte en twee blauwe strepen over het hele shirt, bijgesneden op de vorm, en twee pompeblêden van het logo (`pompebledPath`) boven elkaar in de middelste streep.
  Drie tokens vervangen `--hf-colour-icon-shirt`: `--hf-colour-icon-stripe-blue` (blauw-500), `--hf-colour-icon-stripe-white` (wit, in donker blauw-100) en `--hf-colour-icon-pompebled` (`#E30613`, het rood van het clubwapen).
  De rand van een badge en van het kleine veld is doorzichtig: de tekening eronder is met een masker weggesneden.
  Alle lijnen in de pictogrammen zijn 1,2 dik, zoals die van het veld, behalve de dunne netlijnen, de naden van de bal en het kleine veld van "per wedstrijd" (0,8, met een doelgebied aan elk eind), en de tekens in een badge en de pijlen van invallen en wisselen, die 1,4 zijn.
  De legenda onder een tabel is een inline blok met `text-wrap: balance`, zodat de regels gelijk gevuld zijn (#1387).
- **Waarom:** het shirt lijkt zo op het thuisshirt van de club, en de pompeblêden zijn kenmerkend voor ons.
  Een eigen rood houdt het rood van verlies en kaarten apart.
  Een doorzichtige rand laat het pictogram op elke achtergrond staan, en één lijndikte maakt de set rustiger.
- **Alternatieven:** drie blauwe en twee witte strepen (versie A; minder contrast met de rand); het rood van verlies voor de pompeblêden; een rand in de kleur van het vlak om een badge houden.
- **Later:** vervangt van _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026) het token `--hf-colour-icon-shirt` en het effen lichtblauwe shirt, en de lijndikten van 1,1 tot 1,8 van de pictogrammen; vervangt van _Het pictogram van de doelpunten is een gewone bal_ niets.
- **Later:** zie _Het shirt van Basis is wit met een donkere 11_ (30 november 2026): de strepen, de pompeblêden en hun drie tokens zijn vervallen.
  De lijndiktes en de regels over uitsparingen blijven.
  Er komen twee diktes bij: 1,15 voor de 11 op het shirt, en 1,8 voor de wielen van de bus (zie _Thuis is een huis en uit is een bus_).

## Een kolom krijgt een pictogram als er een is dat precies zegt wat de kolom telt, en de plus staat alleen naast de min

- **Datum:** 18 november 2026
- **Besluit:** een kolom krijgt een pictogram als `tableColumns` er een heeft dat precies zegt wat de kolom telt.
  Anders blijft het woord.
  De doelpunten voor hebben een eigen sleutel, `goalsFor`, met hetzelfde woord als `goals`, "doelpunten", zoals `conceded` "tegendoelpunten" zegt, en een bal met een groene plus, alleen voor een tabel waarin de tegendoelpunten (`conceded`) ernaast staan.
  Vijf tabellen kregen daarmee pictogrammen: Verloop van het seizoen (ook het uitklapdeel), de competities van de wedstrijden bij een tegenstander, de twee tabellen Onze schutters en Doelpunten per kwartier (#1391).
- **Waarom:** de tabellen spreken zo één taal, maar een pictogram dat bijna klopt, zegt het verkeerde.
  De plus betekent alleen iets naast de min, zoals bij #1383 besloten.
- **Alternatieven:** Voor en Tegen als woorden houden (kort en duidelijk, maar anders dan de andere tabellen met doelpunten); `goals` weer de plus geven (dan staat de plus weer overal waar geen min staat).
- **Later:** vult _Het pictogram van de doelpunten is een gewone bal_ (18 november 2026, #1383) aan: de plus komt terug als eigen sleutel, niet bij `goals`.
  Het woord van `goalsFor` is hetzelfde als dat van `goals`, op verzoek van de projecteigenaar; de regel "een eigen pictogram en een eigen woord" uit _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026) geldt daarom niet voor dat paar, dat nooit in één tabel staat: staan ze toch samen, dan heten ze "doelpunten", "doelpunten voor" en "doelpunten tegen", en `tableLegend` weigert die combinatie tot iemand die woorden uitwerkt.

## De vlag in `CountryName` heeft meer ruimte tot de naam

- **Datum:** 18 november 2026
- **Besluit:** de ruimte tussen de vlag en de naam in `CountryName` is `--hf-space-s` in plaats van `--hf-space-xs` (#1392).
  Het geldt overal waar `CountryName` staat: bij spelers en in Europa per land.
- **Waarom:** de projecteigenaar vond de vlag te dicht op de naam zitten.
- **Alternatieven:** alleen in de nieuwe kaart een grotere ruimte geven (dan zien de vlaggen op de site er verschillend uit).
- **Later:** vervangt niets; de maat van de vlag (_De vlag_ bij `PlayerName`) blijft zoals hij was.

## Een doelpunt in `MatchTimeline` kan de stand erna dragen, vet en in de kleur van sc Heerenveen

- **Datum:** 19 november 2026
- **Besluit:** een doelpunt in `MatchTimeline` heeft een optionele eigenschap `score` (`MatchTimelineScore`: de doelpunten en de namen van beide clubs, en de kant van sc Heerenveen).
  De stand staat tussen het pictogram en de naam, vet (`--hf-figure-font-weight`), in tabelcijfers, met een streepje van gedachten (`2–1`) en de thuisclub eerst, zoals de kop van de wedstrijd.
  De kleur volgt sc Heerenveen: `--hf-colour-outcome-win` bij voorstaan, `--hf-colour-outcome-draw` bij gelijk en `--hf-colour-outcome-loss` bij achterstand; er komt geen nieuwe kleur bij.
  Zonder `score` ziet de regel eruit als eerst.
  De verborgen tekst vooraan zegt de stand met de namen van de clubs in de volgorde van het oog: "sc Heerenveen: Minuut 63, Doelpunt, stand sc Heerenveen 2, Testdorp FC 1: …".
  Het zichtbare getal is `aria-hidden`, zodat de stand niet twee keer klinkt.
- **Waarom:** het getal zegt wie voorstaat, en de kleur komt erbij (WCAG 1.4.1); de tokens van een uitkomst halen al 4,5:1 als tekst in licht en donker.
  Met de thuisclub eerst zegt "2 om 1" zonder namen niet wie er voorstaat, dus de namen horen bij de verborgen tekst.
- **Alternatieven:** een eigen tokenpaar voor de kaart (twee systemen voor dezelfde betekenis); altijd sc Heerenveen eerst; het woord "voor", "gelijk" of "achter" in de verborgen tekst (langer bij elk doelpunt).
- **Later:** vervangt de zin "Nothing here depends on a colour" uit de kop van `match-timeline.css` niet, maar nuanceert hem: de minuutpil is nog steeds zonder kleur te lezen, en ook de stand zegt het zonder kleur, met het getal.
- **Later:** zie _De minuut in het verloop is een gewoon getal: vet voor sc Heerenveen, grijs voor de tegenstander_ (8 december 2026): de minuutpil is weg.
  De minuut is nu zonder kleur te lezen door het gewicht, en de stand blijft zoals hier.

## `BarChart.Trend` kan een stuk van de lijn gestippeld en in zand tekenen

- **Datum:** 19 november 2026
- **Besluit:** `BarChart.Trend` heeft een optie `apart`: een waarde per plek op dezelfde schaal, waarvan het stuk lijn gestippeld en in zand wordt getekend (`--hf-colour-chart-line-apart`, zand-500 in licht en zand-300 in donker, en `GrayText` in geforceerde kleuren).
  Dat stuk sluit aan op de plekken ervoor en erna, dus de lijn breekt niet.
  Een enkele waarde tussen twee gaten, die geen lijn heeft, krijgt een eigen stip, zodat hij niet verdwijnt.
  De hoogte van de grafiek volgt `--hf-bar-chart-height`, die de pagina op de grafiek kan zetten.
- **Waarom:** een stuk dat van een andere soort is dan de rest, zoals de seizoenen in een andere competitie, moet te zien zijn zonder dat de lijn breekt.
  De streepjes verschillen in vorm van de gewone lijn, dus kleur is niet het enige teken (1.4.1).
- **Alternatieven:** een holle stip per plek (te nadrukkelijk, en de lijn breekt); een tweede `Trend` over dezelfde grafiek (dubbele schaal en dubbel werk).
- **Later:** zie _Het gestippelde stuk van een lijn mag onder de grond_ (30 november 2026): een waarde van `apart` onder 0 komt onder de grond.
- **Later:** sinds 1 december 2026 kan een `Trend` ook een hele tweede lijn gestippeld tekenen, met de optie `compare`, zonder tweede `Trend` (zie _`BarChart.Trend` kan een tweede lijn gestippeld tekenen, en `FormChart` het seizoen ervoor_, #1826).

## Een regel over de ruimte van het component is een container query, een regel over het scherm een media query

- **Datum:** 19 november 2026
- **Besluit:** een regel die over de ruimte van het component zelf gaat, is een container query: een rooster of rij die smaller wordt in een smalle kolom, een tabel die niet meer past, een kaart met minder binnenruimte.
  Een regel die over het scherm of de pagina gaat, blijft een media query: het paginaraster, de balk met snelkoppelingen, het woordmerk, de marge van de pagina en de navigatie (66 rem en 20em), en alles wat niet over breedte gaat (gedwongen kleuren, hover, afdrukken, minder beweging).
  Een container krijgt altijd een naam (`container-name`), want een naamloze query pakt de dichtstbijzijnde voorouder.
  `container-type: inline-size` laat een element niet meer meegroeien met zijn inhoud: gebruik het alleen op een element met een breedte die van buiten komt.
  Een element kan niet naar zijn eigen breedte vragen, dus de container is een voorouder van het element dat de query gebruikt.
  Wie een regel schrijft, vraagt zich dus eerst af: gaat dit over de ruimte van het component, of over het scherm?
  #1420 (tabellen en paginering), #1421 (rasters en rijen) en #1422 (binnenruimte van een kaart) passen deze afspraak toe op de regels die nu nog een media query zijn.
- **Waarom:** een component weet niet in welke kolom het staat, het venster zegt dat niet (zie _Een smalle nieuwsregel zet de dag en de tijd boven de kop, met een container query_ en _Een tabel om in te vullen wordt een blok per rij waar hij niet past, naar de breedte van de tabel zelf_).
  De pagina en de balk beslissen wel over het venster.
  Browserondersteuning is geen reden om te wachten: Chrome 124, Firefox 125 en Safari 17.4 staan in de browserslist.
- **Alternatieven:** overal media queries (klopt niet in een smalle kolom); overal container queries (de pagina en de balk hebben het venster nodig).
- **Later:** vult de besluiten over de nieuwsregel (23 oktober 2026) en `InputTable` (2 november 2026) aan: ze zijn nu een voorbeeld van de afspraak, niet meer een uitzondering.

## De pagina heeft twee kolommen vanaf 52 rem breed én 32 rem hoog, anders één

- **Datum:** 19 november 2026
- **Besluit:** de pagina heeft twee kolommen bij een breedte van minstens 52 rem én een hoogte van minstens 32 rem, anders één.
  Een telefoon in liggende stand (ongeveer 844 pixels breed) is ongeveer 24 rem hoog en krijgt zo één kolom, zoals de kaarten dan ook breder zijn.
  De balk met snelkoppelingen volgt dezelfde grens: hij staat er onder de grens, ook op een liggende telefoon, en de ruimte voor het scrollen (`scroll-padding`) volgt hem.
  De kolommen en de balk wisselen op hetzelfde moment, zoals het besluit over 52 rem al zei.
  De rijen van `BarList` die alleen op een telefoon of alleen op een groot scherm staan, volgen dezelfde combinatie.
  De grens staat uitgeschreven in `page.css` (twee keer, voor de sporen en voor de gebieden), `shortcuts.css` (de balk en de ruimte voor het scrollen), `bar-list.css` en `barWidths` in `followPage.ts`, omdat een media query geen custom property kan gebruiken.
  `page-css.test.ts`, `shortcuts-css.test.ts`, `followPage.test.ts` en de e2e-test van de balk (op 844 bij 390 en 844 bij 800 pixels) houden de getallen gelijk.
  Dit is een media query, want het gaat over het scherm (zie _Een regel over de ruimte van het component is een container query, een regel over het scherm een media query_).
- **Waarom:** de hoogte onderscheidt een liggende telefoon van een klein venster op een computer.
  Rem volgt de tekstgrootte, dus inzoomen geeft ook één kolom (WCAG 1.4.10).
- **Alternatieven:** een hogere breedtegrens (raakt ook tablets en smalle vensters, en breekt de 52 rem); de beeldverhouding (minder voorspelbaar in een smal venster).
- **Later:** vult _De tweede kolom begint bij 52 rem, voor alle pagina's met een zijbalk_ (de grens is niet meer alleen een breedte) en alle besluiten waar "52 rem blijft de grens" staat: lees daar "52 rem breed en 32 rem hoog".
  Het aantal van drie keer in `page.css` in dat besluit is er twee: het gaat om de sporen van `Page.Body` en de gebieden van `Page.Main`.

## Tabellen en paginering wisselen op de breedte van hun eigen kolom

- **Datum:** 19 november 2026
- **Besluit:** de vier regels die op de breedte van het venster wisselden, wisselen nu op de breedte van het component zelf, met een container query en een eigen naam.
  Een tabel kan niet de container van zijn eigen cellen zijn: Chrome kijkt voor een cel niet naar de tabel zelf (we hebben het geprobeerd, geen van de queries pakte).
  Een tabel staat dus in een blok dat `hf-table` heet (`.hf-table-container` in `base/table.css`).
  `DataTable` zet dat blok om elke tabel, en een tabel met inklapbare kolommen of korte koppen heeft het al in `hf-data-table-fold`, dat de naam er ook bij krijgt.
  De tabellen met een balk (stand, topscorers, records en spelers) staan al in `hf-bar-place`, en dat heeft de naam er nu ook bij (`container-name: hf-bar-place hf-table`), dus hun HTML verandert niet.
  Zo wisselen de kolommen met cijfers van elke tabel en die van een tabel die sorteert (`data-table.css`), allebei bij 24 rem van dat blok.
  De cijfers van de spelers (`player-figures.css`) volgen de container van hun plek, `hf-bar-place`, bij dezelfde 24 rem.
  `Pagination` heeft een binnenste `div` (`hf-pagination-row`) met het raster, omdat een raster niet naar zijn eigen breedte kan vragen: de `nav` is de container (`hf-pagination`) en zet de tekst boven de links bij 24 rem of smaller.
  De getallen blijven gelijk.
  De containers die nog geen naam hadden en die een tabel omsluit (`hf-data-table-fold`, `hf-data-table-more` en `hf-input-table`) hebben er nu een, want een naamloze query pakt de dichtstbijzijnde container, en dat kan nu het blok van een tabel zijn.
  Een tabel in een kaart op een telefoon van 390 pixels is ongeveer 20 rem breed en krijgt zo de smalle opvulling, ook als het venster breder is dan 24 rem: dat is de bedoeling.
  `table-css.test.ts` en `pagination-css.test.ts` houden de namen en de getallen vast.
- **Waarom:** zie _Een regel over de ruimte van het component is een container query, een regel over het scherm een media query_: een tabel moet wisselen als hij niet past, niet als het venster smal is.
  Reflow (WCAG 1.4.10) blijft goed: inzoomen maakt het venster en dus de kolom in rem smaller, dus de smalle opvulling volgt vanzelf.
- **Alternatieven:** de media queries laten staan (klopt niet in een smalle kolom); een wrapper om elke tabel in elk component (alleen waar nog geen container om de tabel stond: `DataTable`); een container op de tabel zelf (werkt niet, zie boven); een naamloze container (breekt de queries van de containers eromheen).
- **Later:** maakt de regels over 24 rem voor de kolommen met cijfers (_Het pictogram in een tabelkop krimpt niet, en een kolom met cijfers is zo breed als zijn cijfers_ en de besluiten over `PlayerFiguresTable` en de paginering) tot regels voor de breedte van de tabel of de plek, niet van het venster.
- **Later:** sinds 30 november 2026 hebben de cijferkolommen op elke breedte dezelfde ruimte (#1782); zie _Tussen twee cijferkolommen staat op elke breedte 16 pixels_.

## Rasters en rijen van cijfers, vragen, spelers en uitslagen wisselen op de breedte van hun eigen kolom

- **Datum:** 19 november 2026
- **Besluit:** `KeyFigures`, `QuestionCard.Grid`, `PlayerList` en `OutcomeLine`, die op 52 rem, 40 rem, 52 rem en 40 rem van het venster wisselden, wisselen met een container query en een eigen naam, en de `@media`-regels op breedte zijn uit hun bestanden.
  Een element kan niet naar zijn eigen breedte vragen, dus de container is steeds een ander element:
  - **`KeyFigures` en `QuestionCard.Grid`:** de lijst zelf is de container (`hf-key-figures`, `hf-question-grid`) en de kaarten vragen het hem.
    De lijst is daarom een `flex` met een basis per kaart in plaats van een raster, want een raster kan zijn eigen kolommen niet laten wisselen.
    De HTML en de plaats in `hf-flow` blijven gelijk.
  - **`PlayerList`:** `columns` staat op de lijst zelf, dus de lijst staat nu in een `div` (`hf-player-list-container`, de container `hf-player-list`).
    De volgorde voor het toetsenbord en voor een schermlezer blijft gelijk.
  - **`OutcomeLine`:** de regel is de container (`hf-outcome-line`) en alleen de balk vraagt het hem.
  - De getallen: vier cijfers naast elkaar vanaf 42 rem (vier kaarten van 9,4 rem en drie ruimtes van 1 rem komen op 40,5 rem); drie vragen vanaf 40 rem (drie kaarten van ongeveer 12 rem); twee kolommen spelers vanaf 32 rem (twee regels van ongeveer 13 rem en 2 rem ertussen komen op 28 rem, met ruimte voor een lange naam); de balk van 10 rem naast de tekst vanaf 40 rem.
  - De regel in `card-columns.css` die `PlayerList` in een kaart op één kolom zette, is weg: de lijst ziet nu zelf dat de kaart smal is.
  - `key-figures-css.test.ts` en `QuestionCard.test.tsx` houden de namen en de grenzen vast, en elk onderdeel heeft een verhaal in een smalle kolom (en `PlayerList` ook in een brede).
  - `container-queries.spec.ts` is een uitzondering op de regel dat maten en breedtes geen e2e-test krijgen: dat een query ook echt past bij de container is alleen in een browser te zien (Chrome liet een tabel niet de container van zijn eigen cellen zijn), en een CSS-test ziet het niet.
    De test zet elk onderdeel in een kolom van 300 en van 800 pixels, in een venster van 320, 390 en 1280 pixels.
- **Waarom:** zie _Een regel over de ruimte van het component is een container query, een regel over het scherm een media query_.
  Reflow (WCAG 1.4.10) blijft goed: inzoomen maakt de kolom in rem smaller, dus de rijen worden één kolom.
- **Alternatieven:** de media queries houden (klopt niet in een zijbalk); één vaste grens voor alle vier (de vier hebben andere kolombreedtes); een `div` om elke lijst (alleen bij `PlayerList`, waar `columns` het niet anders toelaat).
- **Later:** vervangt de grenzen van het venster (52 rem en 40 rem) die `KeyFigures`, `QuestionCard.Grid`, `PlayerList` en `OutcomeLine` volgens eerdere besluiten hadden, en maakt van `across` "vanaf 42 rem van de kolom" in plaats van "vanaf de breedte van een brede pagina".
- **Later:** de ruimte tussen de kaarten van `KeyFigures` en `QuestionCard.Grid` is op 25 november 2026 2 rem geworden, dus de rekensom met 1 rem klopt niet meer; de grenzen van 42 en 40 rem blijven (zie _Kaarten in een raster binnen een kolom staan 2 rem uit elkaar_, #1645).

## De binnenruimte van een kaart blijft een media query

- **Datum:** 19 november 2026
- **Besluit:** de binnenruimte van `Card` (24 pixels vanaf 40 rem, anders 16) blijft wisselen op de breedte van het venster, met een `@media`-regel in `card.css`.
  We hebben drie manieren geprobeerd en geen werkt zonder een zichtbare wijziging:
  - **De kaart als container voor zijn eigen binnenruimte:** de query pakt niet.
    Een element kan niet naar zijn eigen breedte vragen.
    We zetten een kaart van 346 pixels met `container: self / inline-size` en `@container self (width < 40rem)` in een raster, en de opvulling bleef 24 pixels.
  - **De ouder als container:** de breedte van de ouder is niet die van de kaart.
    In een raster met twee kolommen is de ouder 700 pixels breed en de kaart 346, dus de query kijkt naar de verkeerde breedte.
    Het werkt alleen als elke kaart een ouder heeft die precies zo breed is, en dat is niet zo in `Page.Cell`, `KeyFigures`, `QuestionCard.Grid` en de zijbalk.
    Bovendien laat `container-type: inline-size` een ouder niet meer meegroeien met zijn inhoud, en `KeyFigures`, `QuestionCard.Grid` en `PlayerList` vragen hun eigen lijst al als container.
  - **Een wrapper rond elke kaart, met de binnenruimte op een binnenste element:** de kaart krijgt dan een kind dat alle inhoud omvat.
    Dat haalt de directe kinderen weg waar `hf-flow` en regels als `.hf-card-shareable > :first-child` op rekenen, het verandert de HTML van elke kaart op elke pagina, en de afstand tussen de inhoud en de rand moet dan op twee plaatsen kloppen (kaart en wrapper).
    Het risico zit niet in het getal, maar in de opbouw die elke kaart raakt, en de winst is klein: een kaart in een smalle kolom op een breed venster heeft 24 pixels binnenruimte, wat de inhoud goed aankan.
    Op een telefoon, waar het gaat om reflow (WCAG 1.4.10), is het venster smal en dus de binnenruimte ook.
- **Waarom:** zie _Een regel over de ruimte van het component is een container query, een regel over het scherm een media query_.
  Dat besluit noemt de kaart als voorbeeld, maar vraagt ook eerst of een element zijn eigen breedte nodig heeft: een kaart kan dat niet zonder zijn opbouw te veranderen.
- **Alternatieven:** de wrapper (raakt elke pagina en `hf-flow`); de ouder als container (verkeerde breedte); `cqi` of een percentage voor de opvulling (ook die verwijzen naar de ouder, niet naar de kaart).
- **Later:** maakt in _Een regel over de ruimte van het component is een container query, een regel over het scherm een media query_ de kaart met minder binnenruimte tot een uitzondering: die regel blijft een media query tot een kaart zijn eigen breedte kan vragen.

## Twee donutdiagrammen in één groep zijn zo groot als hun totaal, met de prop `scaled`

- **Datum:** 19 november 2026
- **Besluit:** `DonutChart.Group` krijgt de prop `scaled`: de diagrammen in de groep zijn dan zo groot als hun totaal (#1428).
  De groep rekent de grootte uit de plakken van zijn diagrammen (`scalesOf` in `geometry.ts`); de pagina rekent niets.
  - **Naar oppervlak:** de diameter van een ring is de wortel van de verhouding tussen zijn totaal en het grootste totaal.
    Het diagram met het grootste totaal is zo breed als anders, en bij het halve totaal is de ring ongeveer 71% zo breed.
  - **Een ondergrens van de helft** van de diameter van het grootste diagram (`scaleFloor`), ook bij een totaal van nul, zodat de namen rond de ring en het totaal in het gat leesbaar blijven.
    Bij twee gelijke totalen, of bij twee totalen van nul, zijn de ringen even groot.
  - **De groep geeft elk diagram de eigenschap `--hf-donut-scale`**, een deel van de grootste ring, en `donut-chart.css` maakt het blok met de ring zo breed (`inline-size: calc(var(--hf-donut-scale, 1) * 100%)`).
    De kolommen en de ruimte ertussen en eronder zijn die van elke groep: alleen de ring verandert, niet de kolom.
  - **De middelpunten staan op één lijn en de titels op één regel erboven.**
    Elk diagram is twee rijen van de groep (`grid-template-rows: subgrid`), de titel en de ring, zodat de rijen gedeeld worden; een kleinere ring staat midden in de ruimte van zijn rij.
    Staan de diagrammen onder elkaar, dan houdt elke ring zijn grootte naar verhouding.
  - **De diagrammen blijven `aria-hidden`** en de tabel blijft de weergave voor de schermlezer: de grootte is niet het enige wat iets zegt, want de totalen staan in het gat en in de tabel (1.4.1, 1.3.1).
  - **Eerste gebruik:** de kaart Doelpunten per kwartier (de doelpunten voor en tegen).
    De kaart Hoe vaak welke uitslag verandert niet: een diagram naast een klein diagram met het doelsaldo zijn twee soorten getallen, en een groep met een `small`-diagram is geen groep om te schalen.
- **Waarom:** twee ringen van één grootte laten het verschil in totaal alleen in de cijfers zien.
  Schalen naar oppervlak is eerlijk: dubbel zoveel doelpunten laat een ring met twee keer zoveel oppervlak zien, niet vier keer.
  De ondergrens houdt de tekst rond de ring leesbaar, die niet meeschaalt.
  De regel in de groep houdt elke kaart gelijk en laat de pagina's niets uitrekenen.
- **Alternatieven:** schalen naar diameter (twee keer zoveel doelpunten lijkt vier keer zoveel); geen ondergrens (een kleine ring krijgt geen ruimte voor zijn namen); de onderkanten op één lijn (de titels komen dan op verschillende hoogtes); de regel in de kaart zelf (elke kaart rekent zelf).
- **Later:** vult _Een donutdiagram is een eigen onderdeel in SVG, met een positieve en een negatieve kleur_ (26 oktober 2026) aan: een groep met `scaled` heeft diagrammen van verschillende grootte.

## De links in het hoofdmenu staan op een telefoon dichter bij elkaar

- **Datum:** 21 november 2026
- **Besluit:** de links in het hoofdmenu staan onder 30rem 0,5rem uit elkaar in plaats van 1rem, zodat Nieuws, Wedstrijden, Spelers, Fans en Forum op een telefoon van 360 en 390 pixels op één regel staan (#1444).
  Er is geen Meer in het menu: het ontwerp liet Fans op 360 pixels onder Meer vallen, maar de regel van `NavigationMore` geldt pas vanaf zes items en met een `moreLabel`, en de site geeft er geen.
  Met Beheer erbij zijn het zes items en mag Forum naar een tweede regel.
- **Waarom:** de projecteigenaar wil de vijf items naast elkaar op elke gangbare telefoon, en Meer nog niet.
- **Alternatieven:** Fans op 360 pixels onder Meer zetten (dan valt Fans weg uit de balk, en de regel vouwt dan ook Wedstrijden en Spelers weg); Forum op een tweede regel laten staan.
- **Later:** zie _Onder 30rem staan de onderdelen van het hoofdmenu gelijk verdeeld over de breedte_ (30 november 2026): 0,5rem is nu de kleinste ruimte, en met meer plek staan de links verder uit elkaar.
  Er blijft geen Meer in het menu, en met Beheer erbij mag Forum naar een tweede regel.
- **Later:** zie _De regels van het beheer en het hoofdmenu met Beheer schuiven opzij_ (23 december 2026, #2462): met Beheer erbij schuift het menu opzij, en zakt Forum niet naar een tweede regel.
- **Later:** zie _Onder 30rem staan de links van een schuivend hoofdmenu minstens 1rem uit elkaar_ (23 december 2026, #2464): 0,5rem geldt alleen nog zonder `scrolls`, en op 20em en smaller.

## De knop voor licht en donker, de knop naar boven en de supporterknop delen één ronde knop, `RoundButton`

- **Datum:** 20 november 2026
- **Besluit:** `ThemeButton`, `Page.TopLink` en de nieuwe `AccountButton` zijn gebouwd op één component, `RoundButton` (#1490).
  - `RoundButton` is een knop, of met `href` een link, met alleen een pictogram en een naam in `label`.
  - De eigenschap `surface` kiest de kleuren: `page` die van een link, `header` die van het donkerblauw van de header.
    `ThemeButton` en `AccountButton` staan op de header, `Page.TopLink` op de pagina.
  - `round-button.css` heeft de maat, de vorm, de kleuren, de rand en de vulling, en de kleine maat.
    `theme-button.css` houdt alleen de wissel van de zon en de maan, `top-link.css` alleen wanneer de knop er is.
  - Op het oog verandert er niets aan `ThemeButton` en `Page.TopLink`: hun schermafbeeldingen in licht en donker, in rust, onder de muis, met focus en ingedrukt, zijn voor en na gelijk tot op de pixel.
- **Waarom:** drie knoppen die er hetzelfde uitzien, zijn één onderdeel.
  Anders loopt de opmaak uit elkaar.
- **Alternatieven:** de supporterknop een eigen opmaak geven (drie plekken om gelijk te houden).

## De header toont de supporterknop, een supporter met een sjaal

- **Datum:** 20 november 2026
- **Besluit:** de header toont de supporterknop (`AccountButton`) als een ronde knop met een supporter met een sjaal, zonder schermnaam als tekst (#1490).
  - Uitgelogd hangen de armen langs het lijf en zit de sjaal om de nek; de knop is de link Inloggen, naar `/fans/inloggen`.
  - Onder de muis en bij focus komen de armen omhoog en zwaait de supporter twee keer met de sjaal.
  - Ingelogd houdt hij de sjaal omhoog, met één of twee initialen op de borst; de knop is een link naar `/fans/mijn-account`.
  - De sjaal om de nek en de initialen zijn uit het lijf gesneden met een masker, zodat de kleur achter de knop erdoor komt, ook in geforceerde kleuren.
  - De beweging neemt de tokens: met minder beweging staan de armen er meteen en zwaait er niets.
- **Waarom:** de header is op een telefoon vol, en een ronde knop past bij de twee andere.
  De sjaal past bij de toon van het hoofdstuk Fans.
- **Alternatieven:** de schermnaam als tekst; een tekstlink Inloggen.
- **Later:** zie _De accountknop toont een ring met een hoofd en schouders_ (27 november 2026, #1710).
  De ronde knop, de links en de naam zonder tekst blijven.
  De supporter met de sjaal en zijn beweging zijn vervangen.

## De initialen van de supporterknop zijn een tekening, geen tekst

- **Datum:** 21 november 2026
- **Besluit:** de initialen op de borst van de supporterknop zijn lijnen in de tekening, geen tekst (#1490).
  - Elke hoofdletter van A tot Z is een lijn met ronde uiteinden, in een vak van 4 bij 5, zoals de rest van de supporter (`glyphs.ts`).
    Een letter met een accent krijgt de letter zonder accent: É wordt E.
    Voor een letter uit een ander schrift is er geen tekening, en dan staat er niets op de borst.
  - De naam van de knop blijft "Mijn account", zoals het issue zegt.
    De tekening, met de initialen, is verborgen voor hulptechnologie.
  - De regel voor de initialen is `screenNameInitials` in het designsysteem, met tests: de eerste letter van het eerste en van het laatste deel van de naam, gesplitst op spatie, koppelteken en laag streepje, zonder cijfers.
- **Waarom:** als tekst zijn twee initialen zichtbare tekst in de link, en dan eist axe dat ze in de naam staan (`label-content-name-mismatch`, WCAG 2.5.3).
  De projecteigenaar wil de naam "Mijn account" houden.
  Als lijnen horen de initialen bij het plaatje, zoals de sjaal, en zijn ze geen label.
  Lijnen tekenen ook overal hetzelfde, zonder lettertype in een masker.
  De site heeft de regel alleen via de knop nodig, dus `@fansite/shared` hoeft hem niet te hebben.
- **Alternatieven:** de initialen als tekst en de naam "Mijn account, BS" (de eigenaar wil de naam van het issue); de regel van axe uitzetten (dat verzwakt een test); de regel in `@fansite/shared` (niemand anders gebruikt hem).
- **Later:** (27 november 2026, #1710) de initialen zijn nu uit de schijf in de ring gesneden, niet meer uit de borst.
  Ze blijven een tekening, met dezelfde letters en dezelfde regel.

## Het woordmerk is vloeiend en blijft op één regel

- **Datum:** 21 november 2026
- **Besluit:** het woordmerk schaalt vloeiend met de breedte van het scherm en blijft op één regel (#1491).
  - De lettergrootte is `clamp(1.125rem, 6.667vw - 0.375rem, 2.25rem)` in `--hf-wordmark-font-size`: 18 pixels op 360, 20 op 390 en 36 vanaf ongeveer 630 pixels.
    De ondergrens en de verschuiving zijn in rem, dus een grotere tekstgrootte tilt ze mee en het woordmerk wordt nooit kleiner dan 18 pixels.
  - Het woordmerk mag niet afbreken door een `nowrap`.
    Bij een tekst die veel groter is dan het scherm loopt het woord voor woord door, zodat er niets wordt afgekapt.
  - Het woordmerk en "sinds 1997" zijn twee vakken in een rij die afbreekt (`flex-wrap`), geen tekst met een regelhoogte.
    De hoogte van de kop hangt dan niet af van het lettertype, en de pagina springt niet als dat laadt (de test van de link naar boven zag dat op de runner van CI).
  - Onder 600 pixels staat "sinds 1997" onder het woordmerk, vanaf 600 pixels ernaast.
    De regel staat op één plek, in `logo.css`.
  - De kop is een raster met een kolom voor het logo en een kolom per knop erna, zodat een tweede ronde knop past.
  - Daarmee vervalt `text-wrap: balance` op de tekst van het logo.
    Het deed alleen iets als het woordmerk op een smal scherm afbrak: dan bleef "sinds 1997" achter het laatste woord staan.
    Nu staat "sinds 1997" onder het woordmerk of ernaast, en bij een tekst die zo groot is dat het woordmerk afbreekt, staat het eronder.
    Dat is bewust: de oude plek achter het laatste woord was een gevolg van het afbreken, niet iets wat een bezoeker nodig heeft.
- **Waarom:** op één regel met "sinds 1997" zou het woordmerk op 390 pixels maar ongeveer 14 pixels groot zijn.
  Het woordmerk is ongeveer 10,9 keer zijn lettergrootte breed.
  Zo blijft het leesbaar naast de ronde knoppen.
- **Later:** vervangt de oude regel dat het woordmerk onder 40em vast 28 pixels is en op twee regels mag staan.
- **Alternatieven:** het woordmerk laten afbreken op twee regels; een kleiner vast woordmerk; "sinds 1997" weglaten op een telefoon.
- **Later:** zie _"Sinds 1997" staat achter het motto in de footer, niet meer in het logo_ (30 november 2026): "sinds 1997" staat niet meer onder of naast het woordmerk, en de regel voor 600 pixels is weg.
- **Later:** zie _De knoppen in de header gaan naar een volgende rij als het logo de ruimte nodig heeft_ (30 november 2026): de header is geen raster meer.
  Met de knop voor je account erbij staat het woordmerk van 320 tot 377 pixels op twee regels, en vanaf 377 pixels op één regel.
  Voor #1753 waren het op 390 pixels ook nog twee regels.
  De lettergrootte blijft zoals hij was.

## Alleen kaarten van een spel krijgen een groot watermerk van dat spel

- **Datum:** 20 november 2026
- **Besluit:** een `Card` met de prop `game` (`prognose`, `uitblinker`, `fjouwer` of `fantest`) draagt een groot, zacht watermerk van dat spel (#1492).
  - Het watermerk is een pseudo-element met een masker van SVG in `card-watermark.css`, dus zonder verzoek naar een ander adres.
    Het staat rechtsonder, is 80 procent van de breedte van de kaart, ongeveer 10 graden gekanteld en wordt afgesneden door de randen van de kaart (`overflow: clip`).
    Het neemt geen klik en geen focus, staat onder de inhoud, staat niet in de toegankelijkheidsboom en verdwijnt in geforceerde kleuren.
  - Het kleurt in een tint van het vlak waar het op staat, uit vier tokens: `--hf-colour-watermark-surface` met `-strong`, `-soft` en `-warm`.
    In licht is het een vleugje zand op wit en een iets dieper blauw op zacht en sterk.
    In donker is het een stap lichter dan de kaart.
    Een test controleert dat de tekst, de kop, de secundaire tekst en een link er 4,5:1 houden, in licht en in donker.
  - Alleen kaarten van een spel krijgen het: de kaarten van de spellen op `/fans`, op de wedstrijdpagina en op de spelerspagina.
    Kaarten voor een account, "Doe mee", "Wat komt er", de kaart Fans op de voorpagina en de vragen van de Fantest krijgen het niet.
    Een doorzichtige kaart toont het niet.
- **Waarom:** het hoofdstuk Fans mag speelser zijn dan de rest van de site, maar alleen waar het een spel is.
  Een kaart voor een account is een taak, geen spel.
  Een masker laat het icoon de kleur van het vlak volgen, in licht en in donker, zonder een tekening per thema.
- **Alternatieven:** een watermerk op elke kaart; een illustratie naast de kop; een `<svg>` als kind van de kaart (dat verandert de opbouw van de kaart met een knop voor een afbeelding, en moet apart verborgen worden voor hulptechnologie).
- **Later:** op 25 november 2026 vervangen kleine kaarten per spel de kaart Fans op de voorpagina, en die krijgen het watermerk wel, want elk is de kaart van een spel (zie _Elk open spel heeft een kleine kaart op de voorpagina, onder het forum_ in `site.md`, #1645).
- **Later:** zie _Een kaart van een spel is wit, met het watermerk en de kop in de kleur van het spel_ (25 november 2026, #1648).
  Het watermerk is 60 procent van de breedte, heeft de kleur van het spel in plaats van een tint van het vlak, en de Fantest heeft een nieuwe tekening.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de kaart "Wat komt er" bestaat niet meer.
  Hij stond er alleen zolang geen spel aan stond.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** sinds 21 december 2026 staat het watermerk rechtsboven en toont alleen een witte kaart het; een kaart op een ander vlak, zoals zand of blauw, en een doorzichtige kaart hebben het niet, in licht en in donker (#2314); zie _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_.

## De code uit de mail is één veld dat als zes vakjes is getekend

- **Datum:** 20 november 2026
- **Besluit:** CodeInput is één invoerveld dat als zes vakjes is getekend, geen zes aparte velden (#1496).
  - Het veld heeft `autocomplete="one-time-code"` en `inputmode="numeric"`.
    Met JavaScript houdt het alleen de cijfers, hoogstens zes.
    Wie de code ontvangt, accepteert ook spaties, want zonder JavaScript blijft een ingetikte spatie staan.
  - De vakjes zijn tekening: ze staan achter het veld, en de cijfers van het veld staan zo ver uit elkaar dat elk in het midden van een vakje valt.
    Het vakje dat aan de beurt is, is gemarkeerd.
  - Bij een fout staan alle zes de vakjes in de foutkleur met een dikkere rand.
    De foutmelding zelf staat in het Field, dus kleur is nooit het enige teken.
- **Waarom:** een screenreader hoort één veld, plakken en de code die het toetsenbord voorstelt werken, en het werkt zonder JavaScript.
- **Alternatieven:** zes losse velden (breekt plakken en autofill en leest slecht voor); één gewoon tekstveld zonder vakjes (werkt, maar is minder duidelijk over het aantal cijfers).
- **Later:** (23 november 2026, #1599) de letterafstand komt ook na het zesde cijfer, waardoor het veld na het zesde cijfer opzij scrolde en de cijfers uit hun vakjes stonden.
  Het veld is nu één vakje en één tussenruimte breder dan de vakjes, en het element eromheen knipt dat stuk weg.
  De focusring staat daarom om dat element, niet om het veld, en omsluit nog steeds alle zes de vakjes.
  Het besluit zelf, één veld dat als zes vakjes is getekend, blijft.

## De ScoreGrid is een raster van velden voor één cijfer, en de Tag krijgt drie tonen voor de toestand van een spel

- **Datum:** 21 november 2026
- **Besluit:** een score tikt een supporter in een `ScoreGrid` (#1499): een raster van grote velden voor één cijfer, met de clubnamen als kolomkop en Ruststand en Eindstand als rij.
  Een voorspelling is geen keuzelijst.
  - Het raster is één `fieldset` met een legende die de pagina meegeeft, en vier kolommen (het label, thuis, een streepje en uit) en drie rijen.
    De clubnamen staan in de volgorde thuis-uit.
    Het blijft op een telefoon vier kolommen: een lange clubnaam breekt over twee regels in plaats van de velden uit het beeld te duwen.
  - Elk veld is een gewoon tekstveld voor één cijfer (`maxlength="1"`, `pattern="[0-9]"`, `inputmode="numeric"`), dus zonder JavaScript werkt het in een gewoon formulier, en een leeg veld wordt leeg verstuurd, nooit als 0.
    De naam van een veld komt via `aria-labelledby` uit de zichtbare labels van zijn rij en kolom, niet uit een tweede tekst.
    De volgorde bij het tabben is rij na rij, thuis voor uit.
  - Een fout per veld en een fout voor het hele raster staan in tekst boven het raster, met "Fout:" voor een schermlezer.
    Een veld met een fout krijgt het foutuiterlijk van de andere velden, via `aria-invalid`.
  - `readOnly` toont dezelfde vier cijfers met dezelfde labels zonder velden; een ontbrekend cijfer is een streepje, geen 0.
  - Een kaart, een pagina of een formulier houdt de waarden zelf bij: `defaultValues` laat de browser ze houden, `values` met `onValueChange` de pagina.
- **Besluit:** de Tag krijgt de tonen `open` (groen), `todo` (amber) en `closed` (grijs), naast `attention`, `highlight` en `neutral`.
  - De tekst zegt altijd zelf wat er speelt ("Open tot za 16.45", "Nog te doen", "Gesloten"): de tint voegt alleen kleur toe.
  - Elke toon is een lichte vulling met tekst en een rand in dezelfde kleur, uit zes nieuwe rollen: `--hf-colour-background-tag-*` en `--hf-colour-text-tag-*`.
    Voor het amber kwamen vier stappen bij de gele schaal (100, 200, 800 en 900).
    Elke tekst haalt 4,5:1 tegen zijn vulling in licht en donker, en een test controleert dat.
- **Waarom:** vier cijfers invullen gaat sneller dan vier keuzelijsten openen, de rij en de kolom maken de naam van elk veld duidelijk, en het raster past ook op een telefoon.
  Een spel heeft een toestand die een bezoeker in één oogopslag wil zien, en kleur alleen is niet genoeg.
- **Alternatieven:** twee keer twee keuzelijsten van 0 tot 9, zoals op de oude Fansite; een eigen onderdeel voor de toestand van een spel; alleen tekst zonder tint.
- **Later:** (26 november 2026, #1686) met weinig ruimte, zoals bij tekst op 200% op een telefoon, zijn het geen vier kolommen meer (zie _ScoreGrid zet bij weinig ruimte het label boven de velden_).
- **Later:** zie _De Tags van de spellen van Fans schrijven de tijd met een dubbele punt_ in `site.md` (16 december 2026, #2169): de Tag zegt "Open tot za 16:45".
  De drie tonen blijven.
- **Later:** zie _De spellen van Fans schrijven de hele weekdag bij de deadline_ in `site.md` (16 december 2026, #2170): binnen zes dagen zegt de Tag "Open tot zaterdag 16:45".

- **Datum:** 21 november 2026
- **Besluit:** de `ScoreGrid` krijgt een prop `ids`, de `id` van elk veld (#1447).
  Een veld zonder `id` heeft er geen.
- **Waarom:** de ErrorSummary van een formulier linkt naar het veld met een fout, en zonder `id` kan de link de focus niet op het veld zetten.
  De pagina geeft de `id`'s, want twee rasters op één pagina mogen niet dezelfde hebben.
- **Alternatieven:** een vaste `id` per veld uit de naam (twee rasters botsen); de `id` van `useId` (de samenvatting kent hem niet).
- **Later:** "Fout:" is zichtbaar voor iedereen (19 december 2026, _Een fout heeft het zichtbare woord "Fout:" als tweede teken_).

## PredictionList is een lijst met de punten in een eigen kolom

- **Datum:** 21 november 2026
- **Besluit:** de lijst van wat een supporter voorspelde is een component, `PredictionList` (`Componenten/Weergave`), geen tabel en geen `ShortLine`.
  Een rij heeft drie regels: de dag klein, de twee clubs met de uitslag en wat de supporter voorspelde.
  De punten staan rechts, als getal met "punten" eronder, of de stand van de wedstrijd ("Nog niet gespeeld", "Bezig", "Afgelast") als er geen punten zijn.
  De uitslag breekt nooit af: de clubnamen krimpen en worden ingekort, de uitslag houdt zijn breedte.
- **Waarom:** een rij leest als één zin, en de punten moeten ook op een telefoon in één blik te vinden zijn.
  Een tabel met vier kolommen past niet naast twee clubnamen op 390 pixels.
- **Alternatieven:** een `DataTable` (de clubnamen krijgen een kolom met te weinig ruimte); een `ShortLine` (heeft geen kolom voor de punten).
- **Later:** de rij toont de wedstrijd nu als echte `Match` en kort clubnamen niet meer in (zie _De rij van PredictionList zet de punten en de voorspelling rechts_).
- **Later:** de rij is op 22 november 2026 veranderd (#1559): de competitie staat achter de dag op de metaregel, "Nog niet gespeeld" vervalt, en rechts staan de punten met je voorspelling "3–4 (1–2)" (zie _De rij van PredictionList zet de punten en de voorspelling rechts_).

## RatingScale en Winner voor de Uitblinker

- **Datum:** 22 november 2026
- **Besluit:** een cijfer geeft een supporter met de `RatingScale` (#1500), en de uitblinker van een wedstrijd krijgt de zegel `Winner`.
  - De `RatingScale` (`Componenten/Formulier`) is één `fieldset` met de naam van de speler als legenda en tien keuzerondjes die als knoppen zijn getekend, met de cijfers 1 tot en met 10.
    De regel eronder ("Keeper · 90 min") en de fout staan buiten de legenda, zodat de naam van de groep alleen de speler is, en de groep wijst er met `aria-describedby` naar.
    De fout is tekst met "Fout:" voor een schermlezer; de rode randen zijn er alleen bij.
  - Het keuzerondje is onzichtbaar maar beslaat de hele knop, dus elke knop is een aanraakdoel van minstens `--hf-size-control`, en de toetsenbordbediening is die van elke groep keuzerondjes.
    Er is geen standaardkeuze.
    De gekozen knop is gevuld in de kleur van een knop, met een dikkere rand, zodat hij ook zonder kleur te zien is.
  - Het aantal rijen volgt de breedte van de kaart (een containerquery op een element in de fieldset), niet van het scherm: twee rijen van vijf zolang de kaart krap is, één rij van tien zodra hij breed genoeg is.
    Een `fieldset` zelf is geen container, dus de containerquery staat op een `div` erin.
  - `value` is het cijfer dat de server teruggeeft, als getal of als tekst, en `id` is de `id` van het eerste keuzerondje, zoals bij de `RadioGroup`.
  - De `Winner` (`Componenten/Weergave`) is een zegel van twaalf punten met het gemiddelde erin, en ernaast een rood label in hoofdletters, de naam en één kleine regel.
    De zegel is met CSS getekend en heeft geen plaatje, en het gemiddelde is gewone tekst met "Gemiddeld cijfer" voor een schermlezer.
    De zegel heeft de kleuren van een knop, zodat het cijfer in donker leesbaar blijft: dan is de zegel licht en het cijfer donker.
    Is de ruimte krap, dan staat de tekst onder de zegel, ook weer volgens de breedte van de kaart.
  - **Later:** zie _De uitblinker staat in een ster met facetten_: het zegel is een ster geworden, met eigen kleuren die in licht en donker gelijk zijn.
  - **Later:** zie _Een cijfer geef je met zeven knoppen van 3 tot 9 en een knop +½_ (5 december 2026, #1956): de `RatingScale` heeft geen tien knoppen van 1 tot 10 meer.
- **Waarom:** tien knoppen zijn sneller dan een keuzelijst, en een schuifbalk geeft geen geheel cijfer en is moeilijk met een toetsenbord.
  Beide onderdelen werken in een gewoon formulier en op een gewone pagina zonder JavaScript, zodat het formulier (#1470) en de wedstrijdpagina (#1467) ze alleen hoeven te gebruiken.
- **Alternatieven:** een keuzelijst per speler; een schuifbalk; de zegel als plaatje (dan staat het gemiddelde niet als tekst); de knoppen in twee rijen volgens het scherm in plaats van de kaart.
- **Later:** "Fout:" is zichtbaar voor iedereen (19 december 2026, _Een fout heeft het zichtbare woord "Fout:" als tweede teken_).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## De link onderaan een kaart is `CardLink`, en een controle laat een kale kaartlink niet terugkomen

- **Datum:** 22 november 2026
- **Besluit:** de link die alleen op een regel onderaan een kaart (of onderaan een blok in een kaart) staat, is een eigen onderdeel, `CardLink` (#1560), dat het pictogram zelf kiest.
  - Een adres dat met `http://` of `https://` begint, verlaat de site en krijgt `external-link`; elk ander adres, ook een pad op onze eigen site, krijgt `arrow-right`.
    Er is geen eigenschap om het pictogram weg te laten of te veranderen, zodat een kaart het niet kan vergeten.
  - Het pictogram is versiering: het is voor schermlezers verborgen en de link heet door zijn tekst.
    Een externe kaartlink zegt dat ook in tekst, met een verborgen " (externe site)" achter zijn naam, zodat een fan met een schermlezer weet dat hij de site verlaat.
    Het pictogram blijft bij het laatste woord van de tekst, zoals bij `Link`.
  - Een link in een lopende zin, een link terug (`arrow-left`), een link in de navigatie en een link in een formulier (zoals Annuleren) zijn geen kaartlink en blijven een `Link`.
    Dat geldt ook voor de links met een verborgen tekst in hun naam, zoals "Wijzigen" en "Bekijken" bij de gegevens van een fan, en de links in het beheer die geen kaart afsluiten.
  - Een test, `apps/site/src/card-links.test.ts`, laat een `<Link>` zonder `icon` die het enige in een `<Text>` onderaan een `Card` is falen, met een melding die `CardLink` noemt.
    Hij leest de code van de site en van het designsysteem.
- **Waarom:** een eigenschap die je moet onthouden werd op de helft van de kaarten vergeten: dezelfde soort link had op de ene kaart een pijltje en op de andere niet.
  Een afspraak zonder controle werd al vergeten.
- **Alternatieven:** `Link` altijd een pictogram geven (raakt elke link in de tekst en de navigatie); een regel in de README zonder controle (de oude toestand); de keuze van het pictogram uitsluitend aan de aanroeper laten.
- **Later:** zie _Elke link naar een andere site toont het pictogram voor een externe link_ in `redactie.md`: voor een kaartlink leidt `CardLink` het pictogram wel af uit het adres.
- **Later:** sinds 30 november 2026 krijgt een pad op onze site dat op `/zoeken` eindigt het vergrootglas `search` in plaats van `arrow-right` (#1763); zie _Een zoeklink onder een kaart heet "Alle … wedstrijden …" en staat onderaan_ in `site.md`.
- **Later:** sinds 30 november 2026 is het vergrootglas gespiegeld, met de steel linksonder en de lens rechtsboven, op verzoek van de projecteigenaar (#1805).
- **Later:** sinds 21 december 2026 is de balk (`Card.Strip`) de vorm voor een link die een stap vraagt, onderaan een kaart (#2314); `CardLink` blijft de link zelf en krijgt `icon="arrow-left"` voor een link terug, die dan voor de tekst staat; zie _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_.

## PickList voor Fjouwer

- **Datum:** 22 november 2026
- **Besluit:** spelers aanvinken in Fjouwer gebeurt met de `PickList` (#1501), een eigen component in `Componenten/Formulier`, geen variant van de `CheckboxGroup`.
  - De `PickList` is een reeks groepen, elk een `fieldset` met de linie als legenda en achter de legenda een teller als "1 van 2".
    De teller is tekst in de legenda, dus een schermlezer zegt "Middenvelders, 1 van 2".
    Het component telt en controleert niets: de pagina geeft het aantal gekozen, het toegestane aantal, de tekst achter elke speler en de fout.
  - Elke speler is een rij met een rand, een selectievakje, de naam en daaronder een kleine regel ("31 punten · nog 3 keer").
    De hele rij is aan te raken en minstens zo hoog als een bedieningselement.
    Een speler die niet te kiezen is, is grijs en heeft een uitgeschakeld vakje, en de reden staat op de plaats van de regel, met `aria-describedby` aan het vakje gekoppeld.
  - Een groep met een fout toont de tekst onder de legenda, met "Fout:" voor een schermlezer, en de groep wijst er met `aria-describedby` naar.
    De teller krijgt dan de kleur van fouten; de kleur is nooit het enige teken.
  - Het component blokkeert niets: het zijn gewone selectievakjes in een formulier, en de server beslist.
  - `PickList.Strip` toont de gekozen spelers als vier donkerblauwe tegels naast elkaar, ook op een telefoon, in de kleur van de band, met het nummer en de achternaam.
    Een lege plek toont alleen het nummer.
    Een speler die niet meetelt, heeft een doorgestreepte naam en een tekst (`note`), zodat de doorhaling niet het enige teken is.
- **Waarom:** de koppeling van vakje, reden en fout staat zo op één plek, en een andere pagina die iets aanvinkt kan hem later gebruiken.
  De `CheckboxGroup` heeft geen teller, geen regel per vakje, geen reden en geen fout, en de rijen zien er anders uit.
- **Alternatieven:** de `CheckboxGroup` uitbreiden (elke wijziging raakt de bronnenfilter, dat een gewone reeks vakjes is); de vakjes op de pagina zelf opbouwen; vier keuzelijsten (je ziet de selectie niet in één keer).
- **Later:** 28 november 2026 (#1715): `PickList.Strip` is weg, zie _Een klein half veld met de namen ernaast_ en _Een eigen component naast MatchPitch_.
- **Later:** "Fout:" is zichtbaar voor iedereen (19 december 2026, _Een fout heeft het zichtbare woord "Fout:" als tweede teken_).

## QuizQuestion voor een vraag van de Fantest

- **Datum:** 22 november 2026
- **Besluit:** een vraag van een quiz is de `QuizQuestion` (#1480), een eigen component in `Componenten/Formulier`, in een eigen kaart.
  - De kaart begint met een kleine regel "Vraag 3 van 10", dan de vraag en vier antwoorden als grote rijen onder elkaar over de volle breedte.
    De hele rij is aan te raken en minstens zo hoog als een bedieningselement.
    De vraag is de legenda van een `fieldset` met vier keuzerondjes, dus het werkt zonder JavaScript en met de pijltjes.
    De vraag staat in de lopende tekst, vet en niet in hoofdletters: een zin in de kop van het designsysteem is moeilijk te lezen.
  - Een vraag met een fout toont de tekst onder de vraag, met "Fout:" voor een schermlezer, en de groep wijst er met `aria-describedby` naar.
    Het component controleert niets: de pagina geeft de nummers, de fout en het gekozen antwoord.
  - Met `result` toont dezelfde kaart de vraag na het nakijken, zonder keuzerondjes: een lijst met de antwoorden, het goede antwoord vet en groen, een fout antwoord van de bezoeker rood, en bij elk antwoord het percentage.
    De bezoeker ziet "Jouw keuze" bij zijn antwoord.
    Onder de lijst staat "Goed." of "Fout. Het goede antwoord is …".
    Kleur is nooit het enige teken: de woorden, het vet en het percentage zeggen hetzelfde, en een schermlezer hoort "goed antwoord" en "fout antwoord".
  - Het groen is een nieuwe kleurrol, `--hf-colour-text-correct`, die op elk vlak 4,5:1 haalt in licht en donker.
    Het rood is `--hf-colour-text-accent`.
- **Waarom:** elke vraag heeft zo een eigen foutmelding en een eigen goed of fout, en een nieuwe quiz heeft dezelfde onderdelen nodig.
- **Alternatieven:** alle vragen in één lange lijst met één `RadioGroup` per vraag (geen eigen kaart en geen eigen nummer); de `RatingScale` hergebruiken (die is voor een cijfer); de vraag als echte kop (`h3`) in de legenda.
- **Let op:** de nieuwe rol staat ook in de tabel van de tokens (`src/docs/tokens.ts`) met de contrastparen.
- **Later:** "Fout:" is zichtbaar voor iedereen (19 december 2026, _Een fout heeft het zichtbare woord "Fout:" als tweede teken_).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## De rijkop van een DataTable stort niet meer in tot één letter

- **Datum:** 22 november 2026
- **Besluit:** de rijkop en de kop van de eerste kolom van een `DataTable` houden `overflow-wrap: anywhere` en krijgen `hyphens: auto` en een minimale breedte van `2em`.
  Woorden breken eerst op spaties, en alleen een woord dat langer is dan de kolom, zoals een pad, breekt midden in het woord.
  De `2em` is een ondergrens, geen doel: bij een grotere waarde scrolden andere tabellen (zoals /wedstrijden/cijfers) bij 320 pixels zijwaarts.
  Of een tabel leesbaar blijft, hangt aan zijn kolommen: bij de telling zijn dat er drie met één woord in de kop, en de e2e-test meet dat de rijkop er niet meer dan vier regels voor nodig heeft.
  Een lang woord als "doelpuntental" breekt op een lettergreep, want de rijkop heeft ook `hyphens: auto`.
- **Waarom:** bij `anywhere` telt elke letter als een plek om af te breken, dus een tabel waarvan de andere kolommen niet afbreken drukte de eerste kolom samen tot één letter (de kaart "Punten", #1561).
- **Alternatief:** de regel laten staan en alleen die ene tabel aanpassen.
- **Later:** sinds 1 december 2026 gelden `anywhere` en de automatische koppeltekens niet in een `DataTable.More` met alle kolommen, geopend of zonder JavaScript; zie _Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift_ (#1813).
  Voor elke andere tabel blijft de regel gelden.

## De rij van PredictionList zet de punten en de voorspelling rechts

- **Datum:** 22 november 2026
- **Besluit:** een rij van `PredictionList` heeft twee regels links en een kolom rechts (#1559).
  - Links staat een echte `Match`, zoals de rest van de site wedstrijden toont: de competitie, de speelronde en de dag, de clubs met de uitslag in de kleur van de uitkomst voor sc Heerenveen (groen, rood of grijs), en voor een gespeelde wedstrijd de link naar het verslag.
    "Nog niet gespeeld" vervalt, want een rij zonder punten zegt dat al.
    Een wedstrijd die bezig is zegt "Bezig" als regel van de `Match`; een afgelaste of uitgestelde wedstrijd zegt "Geannuleerd" of "Uitgesteld", zoals elke `Match`.
  - Rechts staat bij een gespeelde wedstrijd het aantal punten als getal in `--hf-figure-large-font-size` met "punt" of "punten" erachter, en daaronder de voorspelling als "3–4 (1–2)" in kleine tekst.
    Zonder punten staat alleen de voorspelling rechts, in de maat van een kop van een kaart, met de eindstand zwaarder dan de ruststand.
    Niets rechts breekt over twee regels.
  - Een keuze zonder score, zoals de vier spelers van Fjouwer, is een regel tekst (`prediction` als tekst): die staat klein onder de `Match` en heeft geen kleuren.
  - Er wordt niets ingekort: een lange clubnaam breekt over meer regels, zoals in elke `Match`.
  - Bij een gespeelde wedstrijd is het deel van de voorspelling dat punten opleverde groen en het deel dat niets opleverde rood, eind en rust apart, met een vinkje of een kruisje voor het oog.
    De kleuren zijn twee nieuwe tokens, `--hf-colour-text-positive` en `--hf-colour-text-negative` (stap 800 in licht, stap 300 in donker), die 4,5:1 halen op de vlakken.
  - Een schermlezer hoort "Jouw voorspelling: eind 3–4, goed, rust 1–2, fout" in verborgen tekst, en de zichtbare "3–4 (1–2)" is voor schermlezers verborgen.
    De punten zijn gewone tekst met hun eenheid.
- **Waarom:** het getal is wat een fan zoekt, en de status brak rechts over twee regels en nam de plek van wat belangrijk is.
  Kleur is nooit het enige teken (docs/toegankelijkheid.md), en de haakjes lezen een schermlezer niet als ruststand.
- **Alternatieven:** een eigen regel met de clubs en een ongekleurde uitslag (de projecteigenaar wil overal `Match`, dus ook de kleur van de uitslag); de clubnamen inkorten met een weglatingsteken (de projecteigenaar wil nooit afgekapte tekst); de punten op de metaregel en alleen de voorspelling rechts; de status rechts laten staan; een `aria-label` op een gewone `span` voor de voorspelling (wordt niet overal voorgelezen); een eigen pictogram voor het vinkje en het kruisje (een teken in de tekst volstaat, en het is voor schermlezers verborgen).
- **Later:** zie _Een groot getal heeft een van drie maten, en `MatchHeader` blijft op Kop 1_: zonder punten staat de voorspelling in de grote maat van een getal, niet in de maat van een kop, en de punten en de eindstand zijn op het gewicht van een getal.
- **Later:** (26 november 2026, #1686) met weinig ruimte staan de punten en de voorspelling onder de wedstrijd en mag die regel wel afbreken (zie _PredictionList zet bij weinig ruimte de voorspelling onder de wedstrijd_).

## InputSuggestions biedt een lijst namen aan een Input aan

- **Datum:** 23 november 2026
- **Besluit:** `InputSuggestions` (`id`, `suggestions`) is een `<datalist>` met een optie per suggestie, en een `Input` noemt hem met `list`.
  Het staat één keer in de pagina, en elk veld dat de suggesties aanbiedt verwijst ernaar.
  Het is een deel van de pagina van Input in Storybook, als de story Met suggesties, en geen component met een eigen pagina.
- **Waarom:** de sjablonen van de site bevatten geen HTML-elementen (zie de regel in `eslint.config.js`), en een `<datalist>` per veld zou de lijst bij elke rij van een tabel herhalen.
- **Alternatieven:** een prop `suggestions` op `Input` die zelf de lijst rendert (de lijst komt dan bij elke rij opnieuw in de pagina); een eigen keuzeveld met JavaScript (meer code, en de toegankelijkheid van een eigen component).

## Elke metaregel is secundair, en metatekst is 400

- **Datum:** 23 november 2026
- **Besluit:** `.hf-meta` (`Text appearance="meta"`) zet ook de secundaire kleur, `--hf-colour-text-secondary` (#1603).
  Een component dat de metagrootte met de secundaire kleur nabouwde, krijgt de klasse `hf-meta` en verliest zijn eigen regels voor kleur, grootte en gewicht.
  Een regel die donker moet blijven, heeft een reden in de code: de veldadviezen en de regel "Gegevens nog niet beschikbaar" (`hf-text-missing`) houden hun eigen kleur.
  - **Waarom:** de kleur stond op 25 plekken in componenten en ontbrak op ongeveer 155 plekken in de site.
    Het contrast is op elk vlak minstens 5,3:1 in licht en 8,4:1 in donker.
  - **Alternatieven:** alleen de componenten grijs laten en de site donker; elke plek per stuk beslissen; een grijs per vlak dat de kaart zelf zet (vier nieuwe tokens en elk paar opnieuw meten, voor een verschil dat nauwelijks te zien is); een doorzichtige kleur die meekleurt met wat erachter staat (het contrast hangt dan af van het vlak of de afbeelding eronder).
- **Metatekst is 400:** alleen een waarde binnen een metaregel heeft het naamgewicht, `--hf-name-font-weight`: het antwoord bij een term in `DescriptionList`, een `Tag`, het getal in een legenda, de uitslag in `MatchHeader` en de minuut in `MatchTimeline`.
  Wat daar 500 of 700 was zonder dat het een waarde is, is 400.
  - **Waarom:** er was geen regel, en 400, 500 en 700 stonden door elkaar.
    Een waarde moet naast de woorden eromheen te vinden zijn.
  - **Alternatieven:** alles 400, ook de waarden; het gewicht per component laten kiezen.
  - **Later:** zie _De minuut in het verloop is een gewoon getal: vet voor sc Heerenveen, grijs voor de tegenstander_ (8 december 2026): de minuut in `MatchTimeline` heeft niet meer het naamgewicht.
    Die van sc Heerenveen is vet (`--hf-figure-font-weight`), die van de tegenstander 400.
- **De regelhoogte:** een regel die metatekst is in alles behalve zijn naam, neemt de regelhoogte van meta over (zie _De regelhoogte van meta wordt 24/14_).
  Grafieken, het veld, de scorebalk, `MatchHeader`, `MatchSubstitutes`, `MatchTimeline`, `MarkRow`, een bedienelement en een tabelrij houden hun eigen regel, ook als ze de klasse `hf-meta` hebben voor kleur en grootte.
  - **Later:** vult _De regelhoogte van meta wordt 24/14_ aan voor `CareerTimeline` en `KeyFigures`, die de regelhoogte van lopende tekst hadden en nu die van meta hebben.
- **De kolom met het gemiddelde heet "Gem":** zonder punt.
  - **Waarom:** de meeste tabellen schrijven het zo, en de andere kolommen (W, D, V) hebben ook geen punt.
  - **Alternatieven:** "Gem." met punt.
- **`DataTable` heeft een prop `legend`:** de legenda staat onder de tabel in de stijl van `hf-bar-legend`, en de tabel noemt hem met `aria-describedby`, zodat een schermlezer hem bij de tabel hoort.
  Het getal in een legenda is vet, de rest niet.
  - **Waarom:** de vier gespecialiseerde tabellen tekenden hem zelf in grijs, en pagina's onder een `DataTable` zetten hem er zelf onder in donker.
  - **Alternatieven:** een los component `TableLegend`; de pagina's hem laten blijven bouwen.
- **Het blijft op de plekken waar het geen klasse kan krijgen:** `footer` en `figcaption` in `base/elements.css` zijn elementen zonder klasse, en houden hun eigen kleur, grootte en regelhoogte (dezelfde waarden als `.hf-meta`).
  De legenda van het veld, de streepjes van de scorebalk en de toelichting bij een gebeurtenis in `MatchTimeline` zijn deel van een grafiek of een vast raster en houden hun eigen kleur en grootte.
  `Tooltip` en `pull-to-refresh` hebben een eigen kleur op een eigen vlak.
- **Eén pull request:** het is één regel in CSS, mechanische vervangingen en één prop, en het hoeft maar één keer in licht en donker bekeken.
  - **Alternatieven:** splitsen in kleur en gewicht, en legenda's en kolomletters.
- **Later:** zie _Een omschrijving in `DescriptionList` heeft het gewone gewicht_: het antwoord bij een term heeft niet meer het naamgewicht.
  De andere waarden in dat lijstje houden het.
- **Later:** zie _De naam in een beschrijvingslijst heeft gewicht 500_: de naam van een paar in `DescriptionList` is nu 500 in plaats van 400.
  De andere metatekst blijft 400.

## Een achternaam en een getal aan het eind van een rij hebben overal hetzelfde gewicht

- **Datum:** 23 november 2026
- **Besluit:** een achternaam is overal het naamgewicht (`--hf-name-font-weight`, 600), en het getal aan het eind van een rij is overal het gewicht van een getal (`--hf-figure-font-weight`, 700) (#1607).
  - **Achternaam:** `PlayerList` met de achternaam eerst (nu een `span` in plaats van een `strong`) en `PickList` volgen `PlayerName`, `PitchPlayer` en de tabellen.
  - **Getal:** `FigureList`, `DescriptionList` met de term links en `OnThisDay` volgen `BarList`, `WinnerList` en de tabellen.
    Twee uitzonderingen: een antwoord in een gestapelde `DescriptionList` is een waarde en geen getal aan het eind van een rij, en een rij met kerngetallen (`KeyFigures`) houdt zijn eigen gewicht.
- **Waarom:** het besluit van 4 november regelde dit alleen voor tabellen.
  Dezelfde naam was daardoor op de ene pagina zwaarder dan op de andere, en hetzelfde getal had vijf gewichten.
  Eén regel is makkelijker te onthouden.
- **Later:** zie _In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam_, dat dit uitbreidt naar lijsten.
- **Alternatieven:** 700 voor een achternaam (dan wordt hij zwaarder dan een rijkop); geen uitzonderingen (de gestapelde antwoorden worden zwaar op elke kaart); alleen lijsten die op een tabel lijken (laat 500 en 600 op twee plekken staan).
- **Later:** zie _Een omschrijving in `DescriptionList` heeft het gewone gewicht_: een antwoord in een gestapelde `DescriptionList` is nu 400 in plaats van 500.
  Een getal met de term links blijft 700.
- **Later:** zie _Elk groot getal is 700, en het gewicht 800 verdwijnt_: een rij met kerngetallen houdt geen eigen gewicht meer en is ook 700.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): `WinnerList` is verwijderd, omdat geen pagina het nog gebruikt.

## De vlag is een intern onderdeel, en een stadion of een club is geen achternaam

- **Datum:** 23 november 2026
- **Besluit:** de vlag en het kader met de code zijn een intern onderdeel `Flag` (`hf-flag`, `hf-flag-code`), dat niet uit het pakket wordt geëxporteerd (#1607).
  `PlayerName` en `CountryName` gebruiken het allebei en blijven twee onderdelen.
  `ShortStaff` krijgt de prop `name` voor een naam in één stuk, zoals een stadion of een club, naast `givenName` en `surname` voor een persoon; de types laten niet allebei toe.
  De klassen `hf-short-line-opponent` en `hf-short-line-where` heten nu `hf-short-line-main` en `hf-short-line-aside`.
- **Waarom:** een stadion is geen achternaam, en `CountryName` leende de klassen van `PlayerName`.
  De twee onderdelen blijven op grond van het besluit van 11 november 2026.
  De oude klassenamen zeiden dat een regel over een tegenstander ging, terwijl `ShortFact` en `ShortStaff` ze voor elke regel gebruiken.
- **Alternatieven:** een apart onderdeel voor plekken (meer code voor dezelfde regel); `CountryName` en `PlayerName` samenvoegen (draait het besluit van 11 november terug).

## "Per werelddeel" is een BarList

- **Datum:** 23 november 2026
- **Besluit:** de kaart "Per werelddeel" op het overzicht van spelers is een `BarList` met de brede naamkolom, zoals "De grootste landen" (#1607).
  De regel over spelers zonder bekend land blijft eronder staan.
- **Waarom:** de twee kaarten staan op dezelfde pagina en tonen hetzelfde soort gegeven, dus ze horen er hetzelfde uit te zien.
- **Alternatieven:** alleen het gewicht van het getal aanpassen (de twee kaarten blijven verschillen).

## Een balk die een aantal toont is groen

- **Datum:** 24 november 2026
- **Besluit:** een balk die een aantal toont is groen: `--hf-colour-outcome-win` op 70%, de toon `plain` van `chart.css`.
  `Bar`, `BarList` en de staven van `BarChart` gebruiken die toon, zonder een prop `tone` erbij.
  Het token `--hf-colour-chart-bar` is vervallen (#1606).
- **Waarom:** het groen was al de kleur van de tabelbalken, en 70% haalt op elk vlak 3:1 of meer.
  Eén kleur voor een aantal maakt het blauw van de kaarten en het groen van de tabellen weer één regel, zonder nieuw token.
- **Later:** zie _De grafieken van een speler_ in `site.md`, dat het blauw koos.
- **Alternatieven:** het blauw voor alle aantallen (dan veranderen de tabelbalken); volle sterkte van het groen; een nieuw token voor een aantal naast het groen van een winst; een prop `tone`.

## Een horizontale balk is dun of dik en heeft één hoek

- **Datum:** 24 november 2026
- **Besluit:** er zijn twee maten, als tokens in `size.css`: dun (`--hf-size-bar-thin`, 0,75 rem) en dik (`--hf-size-bar-thick`, 1,25 rem), en één hoek (`--hf-radius-bar`, 0,1875 rem) op alle vier de hoeken.
  Dun zijn `Bar`, `OutcomeLine` en de stukken van `MatchScoreBar`; dik zijn `BarList` en `OutcomeBar`.
  De staven van `BarChart` hebben dezelfde hoek aan hun bovenkant.
- **Waarom:** een tabelcel is één regel hoog en heeft een dunne balk nodig, een lijst heeft ruimte voor een dikke.
  Dezelfde hoek laat de balken bij elkaar horen.
- **Later:** zie _`OutcomeBar` wordt `SplitBar`, een balk in delen die zijn getallen kan tonen_ (4 december 2026): `OutcomeBar` heet nu `SplitBar`, en met getallen is hij dikker dan de dikke balk.
- **Alternatieven:** één hoogte voor alles; de hoek per component laten.

## Een balk in een lijst heeft een spoor, een balk in een tabelcel niet

- **Datum:** 24 november 2026
- **Besluit:** `BarList` houdt zijn spoor, `Bar` in een tabelcel heeft er geen.
- **Waarom:** in een lijst laat het spoor zien hoeveel er nog bij kan; naast een getal lees je de lengte ook zonder spoor.
- **Alternatieven:** overal een spoor; nergens een spoor.

## De uitslagbalken houden hun kleur en nemen maat en hoek over

- **Datum:** 24 november 2026
- **Besluit:** `OutcomeBar`, `OutcomeLine` en `MatchScoreBar` houden hun kleuren en sterkten (70% voor winst en verlies, 80% voor gelijkspel) en nemen alleen de maat en de hoek van de gedeelde balk over.
  `OutcomeBar` heeft de hoek nu op elk deel, niet alleen aan de uiteinden.
- **Waarom:** ze tonen een uitslag of een aandeel, geen aantal, dus groen, grijs en rood blijven wat ze zeggen.
- **Later:** zie _`OutcomeBar` wordt `SplitBar`, een balk in delen die zijn getallen kan tonen_ (4 december 2026): `OutcomeBar` heet nu `SplitBar`, en een balk met getallen neemt de volle kleur van elke toon.
  Zonder getallen blijven de sterkten van dit besluit.
- **Alternatieven:** alleen de hoek delen; ze helemaal laten zoals ze zijn.
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: een verlies neemt in donker 75% van zijn kleur; winst en gelijkspel houden hun sterkte.

## `CardColumns` heeft de optie `columns`, met drie kolommen vanaf 52 rem

- **Datum:** 24 november 2026
- **Besluit:** `CardColumns` krijgt de optie `columns` met de waarden `2` en `3`, standaard `2` (#1627).
  Met `3` staan de kaarten in drie even brede kolommen vanaf 52 rem, in twee vanaf 28 rem en daaronder in één, gemeten aan de plaats waarin ze staan.
  - **Alleen die twee waarden:** een vrij aantal of `auto-fit` is niet gekozen, want dat zou de pagina's veranderen die `CardColumns` al gebruiken.
  - **De volgorde:** per rij van links naar rechts, en de volgorde in de code is de volgorde van lezen en van de toets Tab.
    Grid lanes (`display: grid-lanes`, achter `@supports`) geldt ook voor drie kolommen.
  - **Een eigen story:** `DrieKolommen`, met kaarten van verschillende hoogte.
- **Waarom:** een lange pagina met veel kaarten laat in drie kolommen meer in beeld dan in twee.
- **Alternatieven:** de kolommen van boven naar beneden vullen (de volgorde van lezen volgt dan niet het scherm); een eigen onderdeel voor drie kolommen.
- **Later:** dit vult _`CardColumns` zet kaarten in een raster met paren, en grid lanes maakt het beter_ aan: er zijn nu twee of drie kolommen.
- **Later:** sinds 25 november 2026 kan één kaart de eerste kolom voor zich krijgen (zie _`CardColumns` geeft met `lead` één kaart een eigen kolom_).

## De lichte pagina krijgt grijs-50 als achtergrond

- **Datum:** 25 november 2026
- **Besluit:** de lichte pagina krijgt grijs-50 als achtergrond (#1649), ook in de terugval voor browsers zonder `light-dark()` en in de eigen schil van Storybook.
  De baan achter een balk in een diagram krijgt een eigen token, `--hf-colour-background-bar-track`: in licht blijft die grijs-100, in donker de kleur van de pagina.
  Donker, de footer en de strepen aan het einde van de pagina veranderen niet.
- **Waarom:** de pagina oogt lichter en frisser, en kaarten houden toch hun vorm.
  Een baan in de kleur van de pagina is op een witte kaart bijna niet te zien.
- **Alternatieven:** grijs-100 houden; een witte pagina (witte kaarten verliezen dan hun vorm); grijs-100 rechtstreeks in `bar-list.css` zetten, wat het donkere thema niet volgt.

## Kaarten in een raster binnen een kolom staan 2 rem uit elkaar

- **Datum:** 25 november 2026
- **Besluit:** een raster van kaarten binnen een kolom gebruikt dezelfde ruimte als het raster van de pagina, `--hf-space-xl` (2 rem) (#1645).
  Dat geldt voor `OpenGameCards`, `KeyFigures`, `QuestionCard.Grid` en `Tile.Grid`; `CardColumns` deed het al.
  `SideBySide` blijft zoals het is: het zet twee delen van één taak naast elkaar en is geen raster van kaarten.
- **Waarom:** de kaarten zien er zo uit als de andere kaarten die naast elkaar staan.
- **Alternatieven:** een rij kleine kaarten dichter bij elkaar houden, met 0,5 of 1 rem.
- **Later:** zie _`JumpBar` brengt je naar de delen van een lange pagina, en `SideBySide` is weg_ (20 december 2026): `SideBySide` bestaat niet meer.

## `CardColumns` geeft met `lead` één kaart een eigen kolom

- **Datum:** 25 november 2026
- **Besluit:** `CardColumns` krijgt de optie `lead`: een kaart die in de code eerst staat en de eerste kolom voor zich alleen heeft (#1654).
  De andere kaarten staan ernaast in een eigen raster, met twee kolommen vanaf 52 rem en één vanaf 28 rem, even breed als zonder `lead`.
  Onder 28 rem staat alles onder elkaar.
  Grid lanes geldt alleen voor het raster met de andere kaarten.
- **Waarom:** een kaart die veel langer is dan de andere maakt in een raster per rij grote gaten.
  Een eigen raster houdt de hoogte van die kaart buiten de rijen van de andere.
- **Alternatieven:** de eerste kaart over alle rijen laten lopen (het aantal rijen moet dan in de CSS staan, en de extra hoogte kan over de rijen verdeeld worden); twee `CardColumns` in een eigen indeling op de site (een tweede manier om hetzelfde te doen, met breedtes die niet vanzelf gelijk zijn).

## De lijnen tussen rijen staan in één CSS-bestand

- **Datum:** 25 november 2026
- **Besluit:** de dunne lijn tussen de rijen van een lijst en de ruimte eromheen staan alleen in `components/row-lines/row-lines.css` (#1652).
  De componenten houden de opmaak van hun inhoud.
  Een nieuwe lijst met lijnen zet de klasse van haar rij in dat bestand, en `row-lines-css.test.ts` bewaakt dat geen ander bestand die lijn of ruimte zet.
  De extra pixel boven een `DiscussionItem` vervalt.
  De lijn tussen de groepen van `PickList` is 1 pixel in de lijnkleur van de kaart.
- **Waarom:** twaalf plekken tekenden de lijn zelf, met drie maten ruimte en met of zonder lijn boven de eerste rij.
- **Alternatieven:** een klasse die elk onderdeel in zijn markup zet (meer wijzigingen in de onderdelen voor hetzelfde resultaat); een variant van `List` (niet elke rij staat in een `List`).
- **Later:** zie _Records staan met een groot getal in een `RecordList`_ (23 december 2026): ook tussen records staan de lijnen alleen tussen twee rijen, niet boven de eerste.

## Elke rij van een lijst met lijnen heeft een lijn erboven, ook de eerste

- **Datum:** 25 november 2026
- **Besluit:** elke rij van een lijst met lijnen heeft een lijn erboven, ook de eerste.
- **Waarom:** de componenten deden het verschillend.
  Een lijn boven elke rij is één regel zonder uitzonderingen en laat zien waar de lijst begint.
- **Alternatieven:** nooit een lijn boven de eerste rij; alleen een lijn als de lijst op andere inhoud volgt.
- **Later:** zie _De lijnen onder een doelpuntenmaker volgen het getinte blok, zonder lijn boven de eerste wedstrijd_ (13 december 2026, #2087): in het getinte blok onder een doelpuntenmaker heeft de eerste rij geen lijn.
- **Later:** zie _Records staan met een groot getal in een `RecordList`_ (23 december 2026): een `RecordList` heeft alleen lijnen tussen twee records, niet boven het eerste.

## De lijsten met lijnen hebben twee maten

- **Datum:** 25 november 2026
- **Besluit:** de lijsten hebben twee maten: ruim voor wedstrijden, nieuws en discussies, krap voor al het andere.
- **Waarom:** een derde maat is een extra keuze bij elke nieuwe lijst, voor een klein verschil.
- **Alternatieven:** de extra kleine maat houden voor "Op deze dag" en de namenlijst onder het veld.

## Een naam boven een waarde is een `DescriptionList` onder elkaar

- **Datum:** 25 november 2026
- **Besluit:** een naam boven een waarde is overal een `DescriptionList` met `stacked`, met een waarde in de maat en het gewicht van gewone tekst op "Records" bij de spelers aller tijden, "Bijzondere doelpunten" en de kaart met strafschoppen.
  Die waarde staat in een `Text`.
  `DescriptionList.Item` krijgt de eigenschap `empty` voor een waarde als "Nog geen", die dan grijs is.
  `ShortFact` verliest die eigenschap en blijft voor een regel zonder naam, zoals op de kaart Selectie.
- **Waarom:** twee opbouwen deden hetzelfde.
  Een `dl` koppelt naam en waarde ook voor een schermlezer, en de kaarten gaan zo op "Uitersten" lijken.
- **Alternatieven:** de waarde zwaar houden; de kleine maat van de wedstrijdkop gebruiken; de nagebouwde lijst houden; "Nog geen" grijs maken met een nieuwe variant van `Text` (breder dan nodig).
- **Later:** zie _De naam in een beschrijvingslijst heeft gewicht 500_, _De naam in een lijst zegt alleen waar het antwoord over gaat_ en _Korte paren staan ook op een telefoon naast elkaar_: de kaart Strafschoppen zet haar twee paren naast elkaar.
  De waarde blijft in de maat en het gewicht van gewone tekst.
- **Later:** zie _Records staan met een groot getal in een `RecordList`_ (23 december 2026): "Records" bij de spelers is nu een `RecordList` en geen `DescriptionList`.

## Een omschrijving in `DescriptionList` heeft het gewone gewicht

- **Datum:** 25 november 2026
- **Besluit:** een `dd` heeft het normale gewicht.
  Alleen in de vorm `aligned` blijft hij vet.
- **Waarom:** de grijze naam onderscheidt de waarde al.
  Een getal aan het eind van een rij blijft vet, zoals in tabellen en bij balken (#1607).
- **Alternatieven:** elke `dd` normaal, ook de getallen rechts; het naamgewicht houden.
- **Later:** zie _De naam in een beschrijvingslijst heeft gewicht 500_: de naam is niet alleen grijs, maar ook iets zwaarder.

## De lijnen en de naam boven een waarde zijn één pull request

- **Datum:** 25 november 2026
- **Besluit:** de lijnen en de naam boven een waarde zijn samen één pull request.
- **Waarom:** beide raken `DescriptionList`, en zo is er één review en één ronde in licht en donker.
- **Alternatieven:** twee issues.

## Een groot getal heeft een van drie maten, en `MatchHeader` blijft op Kop 1

- **Datum:** 25 november 2026
- **Besluit:** een groot getal heeft een van drie maten: kerngetal, groot of klein (#1662).
  Kerngetal (`--hf-key-figure-font-size`) is alleen `KeyFigures`.
  Groot (`--hf-figure-large-font-size`) is het getal van `QuestionCard`, het totaal van `DonutChart` en `MatchPenaltySeries`, de punten en de grote voorspelling in `PredictionList`, de velden en waarden van `ScoreGrid` en de cijfers in `CodeInput`.
  Klein (`--hf-figure-font-size`) zijn de tekens in `MarkRow` en het gemiddelde in `WinnerList` en in het zegel van `Winner`.
  De uitslag in `MatchHeader` blijft op Kop 1.
  In de grote voorspelling van `PredictionList` is alleen de eindstand 700: de ruststand tussen haakjes blijft gewoon van gewicht, zoals in _De rij van PredictionList zet de punten en de voorspelling rechts_.
- **Waarom:** zes maten naast elkaar hadden geen regel.
  Twee tokens bestonden al, en de grootste zichtbare stap is 4 pixels.
  De uitslag is de kop van de pagina.
- **Alternatieven:** twee maten (de cijfers in een rij en het gemiddelde groeien dan van 18 naar 24 pixels); alleen de gewichten gelijktrekken (de zes maten blijven).
- **Later:** sinds 1 december 2026 is een kort kerngetal in een kaart die te smal is kleiner dan het token van het kerngetal (#1832); zie _Een kort kerngetal wordt alleen kleiner in een kaart die te smal is_.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): `WinnerList` is verwijderd, omdat geen pagina het nog gebruikt.

## Elk groot getal is 700, en het gewicht 800 verdwijnt

- **Datum:** 25 november 2026
- **Besluit:** elk groot getal heeft het gewicht van een getal (`--hf-figure-font-weight`, 700), ook de kerngetallen (#1662).
  Het token `--hf-key-figure-font-weight` en daarmee het gewicht 800 verdwijnen.
- **Waarom:** één gewicht voor elk getal is de eenvoudigste regel.
  Maat, lettertype en breedte onderscheiden de kerngetallen al.
- **Alternatieven:** 800 houden voor alleen `KeyFigures`; ook de vraagkaart op 800 houden.

## Een kleine titel bij een grafiek of formulier is halfvet

- **Datum:** 25 november 2026
- **Besluit:** een kleine titel bij een grafiek of formulier is halfvet (`--hf-name-font-weight`, 600) in de kleur van koppen, op zijn eigen maat (#1662).
  Dat zijn de titel van `DonutChart` en `MarkRow` en de legenda van `ScoreGrid`, `PickList` en `RatingScale`.
  De namen van de clubs boven de velden van `ScoreGrid` hebben hetzelfde gewicht.
  De legenda's nemen gewicht en kleur van de basisstijl van `legend`.
- **Waarom:** elke andere legenda en elk label is al zo.
  Vet blijft voor nadruk en getallen.
- **Alternatieven:** de kleine stijl in hoofdletters (valt sterk op en leest slecht bij lange namen); alle legenda's en labels vet (raakt elk formulier).

## De grote getallen en de kleine titels zijn één pull request

- **Datum:** 25 november 2026
- **Besluit:** de grote getallen en de kleine titels zijn samen één pull request (#1662).
- **Waarom:** beide zijn maten en gewichten in CSS, deels in dezelfde bestanden, met één ronde in licht en donker.
- **Alternatieven:** twee issues.

## De kaarten van de open spellen staan onder elkaar

- **Datum:** 25 november 2026
- **Besluit:** de kaarten van de open spellen (`OpenGameCards`) staan onder elkaar, niet twee naast elkaar (#1665).
  Ze hebben `--hf-space-xl` ertussen, en de opvulling en de maat van de kop van een gewone kaart.
  De kleinere opvulling, de kleinere kop en de nog kleinere kop in een heel smalle kaart zijn weg.
- **Waarom:** in de smalle zijkolom worden twee kaarten naast elkaar te smal om goed te lezen.
  Over de hele breedte past de naam van elk spel op de gewone maat.
- **Alternatieven:** twee naast elkaar houden; twee naast elkaar alleen in een brede kolom.
- **Later:** vervangt het raster van twee bij twee en de kleinere naam uit _Elk open spel heeft een kleine kaart op de voorpagina, onder het forum_ in `site.md`.

## Een formulier zet iets naast zijn knop met Form.Actions

- **Datum:** 25 november 2026
- **Besluit:** `Form.Actions` zet de knop van een formulier op één regel met iets ernaast, zoals een link naar een andere weg naar binnen (#1660).
  Past dat niet, dan staat het eronder, en de volgorde op het scherm is die van het toetsenbord.
- **Waarom:** het formulier om in te loggen zet "Maak een account" naast de knop, en zo blijft de ruimte een zaak van het designsysteem.
- **Alternatieven:** `inline` op het hele formulier (dan staat ook het veld ernaast); eigen stijl in de site.

## Een lijn tussen twee onderwerpen is het component Rule

- **Datum:** 25 november 2026
- **Besluit:** `Rule` is de dunne lijn (`hr`) als component, voor twee onderwerpen onder dezelfde kop (#1660).
- **Waarom:** de site schrijft geen HTML, en in de kaart van een spel liep het formulier om in te loggen zonder lijn door in de wedstrijd.
- **Alternatieven:** alleen extra ruimte; een eigen vlak om het formulier.

## De uitblinker staat in een ster met facetten

- **Datum:** 25 november 2026
- **Besluit:** `Winner` toont het gemiddelde niet meer in een rond zegel, maar in een ster met vijf punten, dezelfde vorm als het watermerk van de Uitblinker (#1667).
  De ster heeft facetten in twee tinten blauw die naast elkaar liggen, stap 600 en stap 500, en het cijfer in wit met een zachte rand in stap 600.
  De kleuren zijn in licht en donker gelijk, met de tokens `--hf-colour-background-star`, `--hf-colour-background-star-facet` en `--hf-colour-text-on-star`.
  Er is één ster: ook de beste van alle seizoenen krijgt geen andere.
  Het watermerk van de Uitblinker krijgt dezelfde facetten, om en om iets zwakker, op elke kaart van dat spel.
  Het cijfer haalt 4,5:1 op beide facetten.
  In geforceerde kleuren blijft het cijfer over.
- **Waarom:** het watermerk van de Uitblinker is een ster, dus teken en achtergrond horen zo bij elkaar.
  De projecteigenaar koos na voorbeelden voor de ster met facetten.
- **Alternatieven:** een rond zegel met punten in twee kleuren, eerst blauw met wit en rood, daarna blauw (gebouwd en vervangen); zilver en goud; een ster met een kleinere ster of een rondje erin.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## Elk spel van Fans heeft een eigen zachte kleur

- **Datum:** 25 november 2026
- **Besluit:** elk spel van Fans heeft een eigen zachte kleur: Prognose rood, Uitblinker paars, Fjouwer groen en Fantest goudgeel (#1648).
  De kleuren zijn vier reeksen met de stappen 50, 200, 700 en 800, in OKLCH even licht als die van de blauwe reeks.
- **Waarom:** een spel is zo in één oogopslag te herkennen.
  Rood is een clubkleur.
- **Alternatieven:** alle spellen zacht blauw laten; oranje voor de Prognose (lijkt te veel op goud en op de tag "Nog te doen"); gewoon goud voor de Fantest (gelijk aan het warme vlak).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## Een kaart van een spel is wit, met het watermerk en de kop in de kleur van het spel

- **Datum:** 25 november 2026
- **Besluit:** een kaart van een spel is wit; het watermerk en de kop hebben de kleur van het spel (#1648).
  - Het watermerk heeft in licht de stap 50 en in donker de stap 800, en is 60 procent van de breedte van de kaart.
  - Alle koppen van de kaart (`h2` tot en met `h5`) hebben in licht de stap 700 en in donker de stap 200.
    Alle andere tekst houdt zijn gewone kleur.
  - Het watermerk van de Fantest is een lijst van vier vakjes met elk een lijn ernaast, het derde aangevinkt.
  - Alleen een kaart met `game` is een kaart van een spel.
    Op de pagina's van de spellen houden de kaarten zonder `game` hun blauwe vlak: "Eerdere winnaars" en "Zo werkt het" op Uitblinker, en de kaarten met een score of uitslag op Fantest.
    Ze krijgen geen watermerk en geen gekleurde kop.
  - Eén kaart van een spel houdt het zachte vlak: de kaart van het beste seizoen op Uitblinker van het jaar (#1667), zodat ze opvalt.
    Ze heeft wel het watermerk en de koppen in de kleur van het spel.
    `Card` neemt daarom het vlak dat de pagina kiest.
    Een doorzichtige kaart heeft geen watermerk en gewone koppen.
- **Waarom:** de gekleurde vlakken maakten de site te kinderlijk, en zo herken je een spel toch aan de kleur.
  De naam, de tekening en de linktekst zeggen ook zonder kleur welk spel het is.
- **Alternatieven:** gekleurde vlakken; witte kaarten met een watermerk in de stap 100 (meer kleur in het watermerk); alleen de eerste kop kleuren (een kaart met tussenkoppen heeft dan twee kleuren koppen); `Card` bij `game` elk ander vlak laten negeren (dan kan geen kaart van een spel opvallen); ook de kaart van het beste seizoen wit (dan markeert alleen het label haar).
- **Later:** zie _Op papier staat geen tekening op de achtergrond van een kaart van een spel_ (14 december 2026, #2127).
- **Later:** zie _Van de tribune heeft een eigen spelkleur, blauwgroen_ (21 december 2026, #2275): `game` kent ook `tribune`.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## Van de tribune heeft een eigen spelkleur, blauwgroen

- **Datum:** 21 december 2026
- **Besluit:** `Card` kent `game="tribune"`: de kaarten van de pagina Tribune hebben een eigen kleur, blauwgroen, met als watermerk een getrapte tribune met drie hoofden (#2275).
  - **De tokens** staan naast die van de vier spellen: `--hf-colour-watermark-tribune` en `--hf-colour-text-heading-tribune`, uit de nieuwe reeks `game-teal` met de stappen 50, 200, 700 en 800 (`colour.css`).
    In licht is het watermerk `#e6f4f6` en de kop `#0b5667`.
    In donker is het watermerk `#083f4d` en de kop `#a6d8e2`.
  - **Het contrast** is hetzelfde als bij de andere spellen: alle tekst in de kaart (gewone tekst, secundaire tekst, een link en de kop) haalt 4,5:1 op de kaart, op het zachte vlak en op het watermerk, in licht en in donker.
    `card-watermark-css.test.ts` loopt de spellen langs en controleert het ook voor Tribune.
  - **`GameStatusCard`** kan een zachte knop (`action.appearance`) en een tweede link onder de actie (`more`), voor de kaart van Tribune op Fans.
    Die kaart heeft geen Tag.
  - **`GameLinks`** blijft voor de spellen met een wedstrijd: Tribune en Fantest hebben er geen.
- **Waarom:** Van de tribune is geen spel, maar een eigen plek in het hoofdstuk Fans, en de kleur laat dat zien in de balk, op de kaarten en in de watermerken.
  Een eigen token houdt het contrast per kleur te controleren.
- **Alternatieven:** een bestaande spelkleur hergebruiken (dan lijkt Tribune een vijfde spel van dezelfde familie, of de kaart valt weg tegen een ander spel); de kleur alleen in de site zetten (dan controleert geen test het contrast).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** de actie van `GameStatusCard` is een link in de balk en `appearance` is weg (21 december 2026, #2314); zie _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_.

## Een rij van vier staat breder op het veld

- **Datum:** 25 november 2026
- **Besluit:** op het rechtopstaande veld beslaat een rij van vier spelers 92 procent van de breedte in plaats van 80 (#1672), en een naam krijgt daar evenveel meer ruimte.
  Op het liggende veld blijft de rij zoals ze was.
  Een rij van drie of minder en een rij van vijf of meer blijven zoals ze waren.
  In de uitleg onder het veld staat er ruimte tussen de voorbeeldschijf en het woord "Rugnummer".
- **Waarom:** de namen van vier verdedigers staan dicht op elkaar, en langs de zijlijnen was ruimte over.
  De ring van de voorbeeldschijf viel in de compacte maat tegen het woord aan.
  Liggend loopt de rij van boven naar beneden, en met meer spreiding valt de naam van de onderste speler buiten het veld.
- **Alternatieven:** de rij verspringen; elke rij breder maken (bij drie of minder is er al ruimte genoeg).
- **Later:** zie _Elke rij op het veld is even hoog als eerst, en groeit alleen als een naam meer vraagt_ (30 november 2026): liggend komt de plaats van boven naar beneden nu uit een raster, en daar heeft een rij van vier geen eigen breedte.
- **Later:** zie _Op een te smal veld breken de rijen in regels van twee_ (13 december 2026): op een te smal veld staan er hoogstens twee spelers naast elkaar, en geldt de 92 procent niet.

## Een tabel met "Toon meer" heeft op een smal scherm minder ruimte tussen de kolommen

- **Datum:** 26 november 2026
- **Besluit:** in `DataTable.More` houden de cijferkolommen onder 24rem de helft van hun ruimte aan de zijkanten, en de eerste kolom de helft van de ruimte erachter (#1674).
  Dat is dezelfde ruimte als in een tabel die sorteert.
  Op een telefoon van 320 pixels kan het seizoen in de kaart Per seizoen daardoor over twee regels lopen, en bij lange getallen na "Toon meer" over drie.
- **Waarom:** met de minuten erbij paste de tabel niet op 320 pixels.
  De projecteigenaar wil de minuten op een telefoon meteen zien.
- **Alternatieven:** de minuten achter "Toon meer" (het seizoen blijft dan op één regel); de tabel zijwaarts laten scrollen.
- **Later:** sinds 30 november 2026 hebben de cijferkolommen op elke breedte dezelfde ruimte (#1782); zie _Tussen twee cijferkolommen staat op elke breedte 16 pixels_.
- **Later:** sinds 1 december 2026 gaan in Per seizoen op een smalle kaart de minuten achter "Toon meer" (#1851); zie _Een kolom kan pas op een smaller blok achter "Toon meer" gaan_.

## Het rondje van de tegenstander is gevuld met de clubkleur

- **Datum:** 26 november 2026
- **Besluit:** een tegenstander met een kleur heeft een gevuld rondje zonder rand, met een zwart of wit rugnummer (#1677).
  Zonder kleur blijft het rondje open.
  `MatchPitchTeam`, `PitchPlayer` en `MatchSubstitutes` krijgen daarvoor `colour`, als `#rrggbb`.
  Alleen zo'n waarde komt op de pagina, en bij sc Heerenveen doet ze niets.
  Het designsysteem kiest zwart of wit: de kleur met het meeste contrast.
  In forced colours blijft het rondje zoals het was.
- **Waarom:** de club is zo in één blik te herkennen, en zwart of wit haalt op elke kleur minstens 4,5:1.
  Gevuld of open zegt daarom niet meer welk team het is.
  De plaats op het veld en de teamnamen doen dat, ook bij een blauwe tegenstander.
  Een lichte kleur zoals geel steekt weinig af tegen het lichte veld (1,3:1).
  Dat aanvaarden we: het rugnummer blijft leesbaar en de ring toont de vorm.
- **Alternatieven:** een open rondje met een dikke rand in de clubkleur en een dunne lijn in de tekstkleur.

## De vakjes van CodeInput krimpen met de ruimte

- **Datum:** 26 november 2026
- **Besluit:** de zes vakjes blijven op één rij (#1686).
  Hun breedte en de ruimte ertussen volgen de beschikbare ruimte, en de cijfers worden alleen kleiner als dat moet.
  Met tekst op 200% op 360 pixels hoeft dat niet: de cijfers passen in de verhalen en op de site, en houden de maat `--hf-figure-large-font-size`.
  In weinig ruimte worden wel de randen van de vakjes dunner, zodat een cijfer in zijn vakje past.
  De ruimte tussen de cijfers rekent met de breedte van een tabelcijfer van Atkinson Hyperlegible Next (0,632em), niet met `1ch`.
  `1ch` is breder, waardoor elk cijfer iets verder naar links stond: op 200% raakte het zesde de rand van zijn vakje.
  Met gewone tekst schuiven de cijfers daardoor hoogstens ruim 3 pixels naar het midden van hun vakje.
- **Waarom:** het veld ziet er met gewone tekst uit zoals nu en blijft één tekstveld.
- **Alternatieven:** bij weinig ruimte een gewoon veld zonder vakjes: eenvoudiger, maar een ander uiterlijk.

## ScoreGrid zet bij weinig ruimte het label boven de velden

- **Datum:** 26 november 2026
- **Besluit:** onder 13rem eigen breedte staan "Ruststand" en "Eindstand" op een eigen regel, zodat de kolommen van de clubs de volle breedte krijgen (#1686).
  Een veld wordt dan niet breder dan zijn kolom.
  Het raster staat in een `div` die de container is.
  De grens is 13rem, omdat het raster op de site binnen een uitklap in een kaart op 320 pixels 220 pixels heeft (13,75rem), en daar met gewone tekst vier kolommen houdt.
- **Waarom:** thuis blijft links en uit rechts, en de volgorde met het toetsenbord verandert niet.
- **Alternatieven:** een rij per club met kolommen voor ruststand en eindstand: de namen krijgen ruimte, maar de indeling en de volgorde veranderen.

## PredictionList zet bij weinig ruimte de voorspelling onder de wedstrijd

- **Datum:** 26 november 2026
- **Besluit:** onder 13rem eigen breedte staan de punten en de voorspelling links onder de wedstrijd, op een regel die mag afbreken (#1686).
  De grens is dezelfde als die van `ScoreGrid`, zodat de lijst ook in een uitklap op 320 pixels met gewone tekst zo blijft.
- **Waarom:** de wedstrijd krijgt de volle breedte.
- **Alternatieven:** een smallere kolom ernaast die over meer regels breekt: de wedstrijd blijft krap.

## `PredictionOutcomes` en `OutcomeKey` tonen de vier uitkomsten van een voorspelling, en het ScoreGrid heeft kleinere cijfers

- **Datum:** 21 december 2026
- **Besluit:** `PredictionOutcomes` (`Componenten/Weergave`) is de lijst van wat een fan voorspelde, met een blok per wedstrijd en Rust en Eind als twee regels erin (#2272).
  Elke regel zegt wat de fan voorspelde, wat er gespeeld is, en een van vier uitkomsten met een teken en een woord: Alles goed, Uitslag goed, Eén getal goed of Niets goed.
  `OutcomeKey` is de sleutel met de vier tekens en een korte uitleg, en `OutcomeMark` het teken.
  De punten staan in een `Tag` met de toon `highlight`.
- **Besluit:** de uitkomsten zijn niet alleen met kleur te onderscheiden: elk teken heeft een eigen vorm (een gevulde cirkel met een vinkje, een halve cirkel, een kwart cirkel en een lege cirkel met een streepje) en het woord staat er altijd bij.
  Alleen "Niets goed" heeft de rustige kleur van de tekst, de rest de kleur van een link.
  Bij weinig ruimte, onder 22rem eigen breedte, staat de uitkomst onder de scores.
- **Besluit:** de velden en de getoonde cijfers van `ScoreGrid` zijn kleiner en lichter: de kleine cijfermaat (`--hf-figure-font-size`) in het gewicht van de tekst, in plaats van de grote cijfermaat in het gewicht van een cijfer.
  `ScoreGrid` krijgt `hideLegend`, voor een raster in een kaart waarvan de kop al zegt waarvoor het is: de legenda blijft er voor een schermlezer.
- **Waarom:** het vinkje en het kruisje van `PredictionList` zeiden alleen goed of fout, en dat is dubbelzinnig bij een voorspelling die punten gaf zonder precies te kloppen.
  Een rustige kaart heeft kleine, lichte cijfers in de velden: de velden zijn om te tikken en niet om te lezen.
- **Alternatieven:** `PredictionList` uitbreiden met de vier uitkomsten (die lijst heeft één regel per wedstrijd, en hier zijn het er twee); kleur alleen (niet te onderscheiden zonder kleur); de legenda van het raster weglaten (een groep zonder naam voor een schermlezer).

## We kijken grote tekst met de hand na

- **Datum:** 26 november 2026
- **Besluit:** `docs/toegankelijkheid.md` krijgt een regel over tekst op 200% op 360 pixels (#1686).
  We kijken dat na in Storybook, met kleine tests van de CSS en zonder nieuw gereedschap.
- **Waarom:** de checklist vroeg alleen om inzoomen tot 400%, en zo bleef dit onopgemerkt.
- **Alternatieven:** alleen de drie onderdelen herstellen.
- **Later:** de lat is nu 320 pixels met de tekstgrootte van de browser, en CI meet of een openbare pagina dan opzij schuift (zie _CI meet of een pagina met grote tekst opzij schuift_ in `werkwijze.md`, 30 november 2026).
  Op overlap kijkt nog steeds een mens.

## `PlayerName` zet een korte regel achter de naam met `lineBehind`

- **Datum:** 26 november 2026
- **Besluit:** `PlayerName` krijgt de eigenschap `lineBehind` (#811).
  De regel uit `children` staat dan direct achter de naam, in dezelfde kleine, rustige letters.
  Past hij niet, dan loopt hij door onder de naam, niet onder het rugnummer of de vlag.
  Met `href` staat de regel buiten de link.
  Zonder `lineBehind` blijft de regel onder de naam.
- **Waarom:** de kaart Selectie heeft veel regels, en een tweede regel per speler maakt haar veel hoger.
  De link heet zo naar de naam alleen.
- **Alternatieven:** de bestaande regel onder de naam.
  Het nummer van het seizoen in de naam zelf (dan hoort het bij de link).

## `ShowAll` toont de eerste regels van een tabel of lijst, met een knop voor de rest

- **Datum:** 26 november 2026
- **Besluit:** het designsysteem krijgt `ShowAll` (#1690): een blok om een `DataTable`, een `TopScorersTable` of een `PredictionList` heen, met `shown`, `total` en de tekst van de knop.
  De knop staat onder de lijst en haar legenda, wisselt tussen "Toon alle …" en "Toon minder", zegt met `aria-expanded` of de lijst open is en houdt de focus.
  Na "Toon minder" schuift de knop in beeld (`scrollIntoView` met `nearest`).
  - **Zonder JavaScript** staan alle regels er en is er geen knop: de server stuurt alles, en CSS toont de knop alleen bij `@media (scripting: enabled)`.
  - **Met JavaScript** verbergt een `style` in het blok de regels na de eerste `shown`, ook onder `@media (scripting: enabled)`, dus al bij de eerste weergave.
    Het aantal verschilt per kaart, en bij de topscorers per telling, dus de regel staat bij het blok en niet in een vaste stylesheet.
    De CSP van de site staat een inline stijl toe.
  - **Sorteren:** `nth-child` telt de regels zoals ze nu staan, dus een tabel die sorteert toont gesloten de eerste regels van die volgorde.
- **Waarom:** vijf kaarten met drie soorten lijsten gebruiken hetzelfde patroon, en niets is onbereikbaar of verspringt.
- **Nadeel:** zonder JavaScript is de kaart lang.
  Laadt het script niet terwijl JavaScript aanstaat, dan blijven de regels verborgen en doet de knop niets.
  Zoeken in de pagina vindt verborgen regels niet.
- **Alternatieven:** een link met `?alle=1` (herlaadt de pagina); een selectievakje met `:has()` (een schermlezer hoort geen knop); verbergen pas als het script draait, zoals `DataTable.More` (de lange lijst klapt na het laden dicht); een optie op elke tabel en lijst (drie keer gebouwd); een knop die na de klik verdwijnt en de focus verplaatst (meer code en niet te sluiten); vaste CSS-regels per aantal.
- **Later:** zie _`ShowAll` kan alleen op een smal blok verbergen, en `PlayerList` kan drie kolommen hebben_ (2 december 2026, #1825): `narrow` verbergt de regels alleen in een blok van minder dan 32rem, en het blok kent ook een `PlayerList`.
- **Later:** zie _Op papier staan uitklappers en ingekorte lijsten open_ (14 december 2026, #2110): de `style` geldt alleen voor het scherm (`@media screen and (scripting: enabled)`).

## De gespeelde score valt op met de markeringsband

- **Datum:** 26 november 2026
- **Besluit:** een rij van `BarList` kan gemarkeerd zijn (`highlight`), en alleen als de aanroeper dat vraagt (#1696).
  De band en de tekst gebruiken de markeringskleuren van een tabelrij (`--hf-colour-background-highlight` en `--hf-colour-text-highlight`).
  De staaf blijft groen en zijn spoor krijgt in die rij de kleur van de kaart.
  De band steekt links en rechts evenveel uit als zijn binnenruimte, zodat naam, staaf en getal recht onder die van de andere rijen staan.
  `PredictionCrowd` markeert zo de gespeelde score, zet die vet en houdt het woord "(uitslag)".
  De regel met winst, gelijk en verlies blijft zoals hij is.
- **Waarom:** dezelfde band betekent op de hele site "let op deze rij", en de tekst haalt 10,3:1 in licht en 11,4:1 in donker.
  Een kleur voor goed of fout zou lezen als winst of verlies.
  Zonder spoor in de kleur van de kaart haalt de staaf in licht 2,98:1 tegen de band, en is het grijze spoor bijna niet te zien.
- **Alternatieven:** een staaf in een eigen kleur (lijkt op winst of verlies); een label "Uitslag" (kost breedte op een telefoon); een zachtere tint (in donker gelijk aan de kaart, dus een nieuw token); ook nadruk in de regel boven de lijst (twee opvallende punten in één kaart).
- **Later:** zie _De gespeelde eindstand staat altijd als gemarkeerde rij in de lijst van de Prognose_ in `site.md` (4 december 2026): de gespeelde score heeft nu altijd een gemarkeerde rij, ook als minder dan drie supporters hem voorspelden.
  De band en de vette score blijven zoals hier staat; "(uitslag)" in de rij hoort nu alleen een schermlezer, zie _De rij van de gespeelde score zegt "uitslag" alleen voor een schermlezer_.

## Bij weinig ruimte staat de balk van `BarList` onder de naam en het getal

- **Datum:** 26 november 2026
- **Besluit:** heeft een `BarList` weinig ruimte, dan staan de naam en het getal op één regel en de balk eronder over de volle breedte (#1699).
  De balk blijft te zien.
  Het getal neemt hoogstens de helft van de eerste regel, zodat een lange eenheid naar een tweede regel gaat.
  De grens is 13rem eigen breedte van de lijst (een container query), dezelfde als die van `PredictionList` en `ScoreGrid`.
  Met gewone tekst is een lijst op 320 pixels breder dan die grens, met tekst op 200% op 320 en 360 pixels smaller.
- **Waarom:** zo houdt de naam de meeste ruimte, past het getal binnen de kaart en kun je de lengtes nog vergelijken.
- **Alternatieven:** de balk verbergen (mag, want hij is versiering, maar dan verlies je het overzicht); de naam boven, met balk en getal eronder (de balk is dan korter); alleen de vaste kolommen laten krimpen (de balk houdt dan bijna niets over).

## Grote tekst in `BarList` bewaken we met een test van de CSS

- **Datum:** 26 november 2026
- **Besluit:** een kleine test van de CSS en een verhaal, en we kijken het na met de hand in Storybook (#1699).
- **Waarom:** dat volgt _We kijken grote tekst met de hand na_: geen nieuw gereedschap, en maten krijgen geen test in de browser.
- **Alternatieven:** een test in de browser die de breedte van de balk meet.

## Een doorzichtige `Card` als deel van een kaart heeft geen ruimte aan de zijkanten

- **Datum:** 26 november 2026
- **Besluit:** de delen van één kaart kunnen in `CardColumns` naast elkaar staan, elk als doorzichtige `Card` (#1700).
  Zo'n deel heeft binnen een kaart geen ruimte en geen rand aan de zijkanten.
  Een doorzichtige `Card` buiten een kaart blijft zoals ze is.
- **Waarom:** de tekst van de delen lijnt dan uit met de kop van de kaart, en een smal scherm verliest geen breedte.
- **Alternatieven:** een nieuw component voor kolommen binnen een kaart.
  De ruimte houden, zodat de delen inspringen.

## De accountknop toont een ring met een hoofd en schouders

- **Datum:** 27 november 2026
- **Besluit:** de accountknop (`AccountButton`) toont een ring met een hoofd en schouders; ingelogd is het een gevulde schijf met uitgesneden initialen (#1710).
  - Het pictogram staat op het raster van 16 bij 16, met een lijn van 1,5, op de 26 pixels van `RoundButton`.
  - Uitgelogd is de romp een schijf, even groot als de ring, die ver eronder staat.
    De ring snijdt hem af, zodat alleen de schouders te zien zijn.
  - Ingelogd staat de romp in het midden en bedekt hij het hoofd.
    De initialen zijn eruit gesneden met een masker, op 0,7 van de maat in `glyphs.ts`.
    Een naam zonder letter die we kunnen tekenen, geeft de dichte schijf.
- **Waarom:** het pictogram past in maat en lijn bij de zon en de maan ernaast.
- **Alternatieven:** de supporter met de sjaal houden; vijf andere nieuwe tekeningen.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): de initialen staan op schaal 0,85 (3,4 bij 4,25) in plaats van 0,7, beginnen 5,875 van boven, zodat hun midden op het midden van de ring ligt, en staan 1 uit elkaar.
  Waarom: de letters waren aan de kleine kant; met 1 tussen de vakken blijft de buitenste hoek binnen de ring.

## Alleen uitgelogd schuift de romp van de accountknop omhoog

- **Datum:** 27 november 2026
- **Besluit:** alleen uitgelogd schuift de romp onder de muis en bij toetsenbordfocus omhoog tot hij de ring vult, en daarna terug (#1710).
  Ingelogd verandert onder de muis en bij focus alleen de kleur.
- **Waarom:** de klik van wie uitgelogd is, leidt naar inloggen, dus de beweging toont wat volgt.
  Ingelogd gaat de klik naar Mijn account, en een zakkende romp zou op uitloggen lijken.
- **Alternatieven:** in beide toestanden een voorproef van de andere; geen beweging.

## Inloggen en uitloggen zijn meteen te zien op de accountknop

- **Datum:** 27 november 2026
- **Besluit:** een verandering tussen ingelogd en uitgelogd is meteen te zien, ook bij het laden van een pagina (#1710).
  De romp heeft per toestand een eigen sleutel in React, zodat er een nieuw element komt dat nergens vandaan beweegt.
- **Waarom:** beweging op elke pagina trekt de aandacht zonder reden.
  De server tekent altijd de uitgelogde knop, dus zonder dit zou de romp bij elke keer laden stijgen.
- **Alternatieven:** de romp bij elke keer laden laten stijgen; de overgang alleen op de toestanden onder de muis en bij focus zetten (dan schuift de romp niet terug als de muis weggaat).

## Een klein half veld met de namen ernaast

- **Datum:** 28 november 2026
- **Besluit:** "Jouw vier" toont de spelers op een klein liggend half veld met hun rugnummer, en de namen in twee kolommen ernaast of eronder (#1715).
  - Het veld is onze helft, 11:10, met de lijnen op dezelfde schaal uit het hele veld gesneden.
    Over de helft lopen tien banen, tegen vijf op de wedstrijdpagina, zodat het kleine veld zijn banen houdt.
    Een speler staat op zijn linie: keeper op 10%, verdedigers op 36%, middenvelders op 62% en aanvallers op 86% van onze doellijn.
    Twee op een linie staan op 30% en 70%, in de volgorde van de lijst.
  - Het veld is hoogstens 18 rem breed.
    Heeft het component 31 rem of meer, dan is het veld 15 rem en staat de lijst ernaast.
    In een smallere kaart breken gewone achternamen naast het veld middenin af, zoals bij 30 rem op een scherm van 900 pixels.
  - Wie niet meetelt en een lege plek hebben een streepjesrand, en in de lijst staat er tekst bij.
  - Het veld is verborgen voor een schermlezer; de lijst heeft per plek één zin met de volledige naam.
- **Waarom:** je ziet je vier in één keer als ploeg, en omdat er geen tekst op het gras staat, past het ook bij 400% zoom en bij lange namen.
- **Alternatieven:** de vier tegels houden; een groot half veld met de namen op het gras (twee lange namen op een linie passen niet); het veld in de kaart "Je punten", met ringen, tekens en punten.
- **Later:** zie _Op het kleine half veld staan de namen op het gras_ (21 december 2026, #2274): de lijst met namen naast het veld is weg, en de namen staan onder de rugnummers op het veld.

## Een eigen component naast MatchPitch

- **Datum:** 28 november 2026
- **Besluit:** het veld met de lijst is een eigen component, `PitchSketch`, dat de tekening van het veld met `MatchPitch` deelt, en `PickList.Strip` verdwijnt (#1715).
  - De lijnen staan in `PitchLines`, en het gras, de rand en de lijnen komen uit `match-pitch.css`.
    `pitch-sketch.css` draait ze alleen een kwartslag.
  - Het component weet niets van de regels van Fjouwer: het toont de plekken die het krijgt.
- **Waarom:** formaties, wissels en de legenda van `MatchPitch` horen niet bij vier gekozen spelers, en Fjouwer was de enige die de tegels gebruikte.
- **Alternatieven:** een variant van `MatchPitch`; `PickList.Strip` laten staan zonder gebruik.

## Op het kleine half veld staan de namen op het gras

- **Datum:** 21 december 2026
- **Besluit:** `PitchSketch` toont onder elk rugnummer de naam op het gras, en heeft geen lijst met namen meer (#2274).
  - Het veld is hoogstens 18 rem breed en staat vooraan in de kaart.
    Een speler staat op zijn linie: keeper op 10%, verdedigers op 37%, middenvelders op 56% en aanvallers op 76% van onze doellijn.
    Twee op een linie staan op 28% en 72%, een enkele in het midden.
  - De naam staat op een licht vlak, zoals op het veld van een wedstrijd, en is hoogstens een vijfde van het veld breed.
    Een langere naam breekt af, en loopt zo nooit onder de naam van de volgende linie.
  - Wie niet meetelt, heeft een open schijf met een streepjesrand en een doorgestreepte naam.
  - Het veld is voor een schermlezer één plaatje met een tekstalternatief dat elke plek noemt: naam, linie, rugnummer en "telt niet mee", of "Plek 4, nog te kiezen".
  - Bij veel grotere tekst, als het veld minder dan 14 keer de lettergrootte breed is, past geen naam meer op het gras.
    De namen staan dan onder het veld, in één kolom en alleen voor het oog, en de schijven blijven op het veld.
- **Waarom:** het veld is kleiner en lichter, en je ziet de ploeg en wie erin staat in één blik, zonder een tweede blok met dezelfde namen.
  Het alternatief voor een schermlezer houdt de linie en het rugnummer bij elke naam, die het veld niet meer zelf toont.
- **Alternatieven:** de lijst houden; de namen altijd onder het veld zetten (dubbel bij gewone tekst); de namen op het veld kleiner laten worden met de breedte (bij 200% tekst dan niet leesbaar).

## De doelpuntenmakers boven de score volgen de doelpuntenregel

- **Datum:** 28 november 2026
- **Besluit:** boven de score staat de minuut vóór de naam, en een strafschop en een eigen doelpunt staan als "str." en "e.d." zonder haakjes na de naam (#1718).
  De minuut krijgt geen groen of rood, en een doelpunt zonder minuut toont alleen de naam.
  Een schermlezer hoort dezelfde volgorde: "minuut 58, Wiersma, strafschop".
- **Waarom:** een doelpunt lees je zo overal op dezelfde manier.
  Boven de score zegt de plek onder de club al van wie het doelpunt is en draagt de uitslag de kleur.
  Een streepje bij een onbekende minuut voegt niets toe, zeker niet als bij een wedstrijd geen enkele minuut bekend is.
- **Alternatieven:** alleen de volgorde omdraaien en de haakjes houden; groene en rode minuten zoals op home; een streepje bij een onbekende minuut zoals op home.

## De bal van de kolomkoppen is de enige voetbal op de site

- **Datum:** 29 november 2026
- **Besluit:** elke voetbal gebruikt de tekening van de kolomkop Doelpunten, uit één component, `Football` (#1720).
  De namen `goal`, `own-goal` en `ball` blijven; alleen de tekeningen veranderen.
  - `Football` is een intern onderdeel, zoals het blad `Pompebled`: het staat in een svg van `TableColumnIcon`, `MatchEventIcon` of `Icon` en wordt niet uit het pakket geëxporteerd.
  - De rand, vijfhoeken en naden hebben de kleur van `--hf-football-colour`, en zonder die eigenschap die van een kop.
- **Waarom:** meer tekeningen van hetzelfde ding naast elkaar zien er niet uit als één site.
- **Alternatieven:** de bal van de gebeurtenissen kiezen; de oude tekeningen naast de nieuwe bewaren.
- **Later:** zie _Eén onderdeel `MatchIcon` tekent de pictogrammen van wedstrijden en tabellen_ (29 november 2026): `Football` staat nu in `MatchIcon` en `Icon`.

## De tegels tonen de bal in één kleur

- **Datum:** 29 november 2026
- **Besluit:** `Icon` met de naam `ball`, op de tegels in Beheer, heeft de bal in de kleur van het pictogram, zonder wit vlak.
  Hij is even breed als de andere pictogrammen, en zijn rand is zo dik als hun lijnen, geschaald met de bal.
- **Waarom:** zo volgt hij de kleur van de tegel, net als de andere pictogrammen.
- **Alternatieven:** precies de witte bal van de tabellen; Beheer niet veranderen.

## Een eigen doelpunt is dezelfde bal met rode lijnen

- **Datum:** 29 november 2026
- **Besluit:** bij een eigen doelpunt zijn de rand, vijfhoeken en naden in de kleur van een verlies, op een wit vlak.
  De woorden blijven waar ze nu staan.
  Met geforceerde kleuren is elke bal in de tekstkleur, en zegt alleen het woord dat het een eigen doelpunt is.
- **Waarom:** de tekening blijft gelijk en rood zegt nog steeds dat het tegen de eigen ploeg telt.
- **Alternatieven:** een rood gevulde bal met lichte vlakken.
- **Later:** zie _Eén onderdeel `MatchIcon` tekent de pictogrammen van wedstrijden en tabellen_ (29 november 2026): de bal heeft nu ook een pijl die terugdraait, dus het verschil is niet meer alleen de kleur.

## Eén onderdeel `MatchIcon` tekent de pictogrammen van wedstrijden en tabellen

- **Datum:** 29 november 2026
- **Besluit:** `MatchEventIcon` en `TableColumnIcon` zijn één onderdeel, `MatchIcon`, met één naam en één tekening per betekenis (#1722).
  `Icon` blijft apart.
  - De namen zijn camelCase.
    De sleutels en woorden van `tableColumns` blijven; `goals`, `yellow`, `red`, `substituted` en `substitutedOff` wijzen naar `goal`, `yellowCard`, `redCard`, `in` en `out`.
  - De soorten van de gebeurtenissen in `MatchTimeline` en `PitchPlayer`, zoals `own-goal` en `yellow-card`, zijn gegevens en veranderen niet.
    Die onderdelen kiezen er de naam van het pictogram bij.
- **Waarom:** beide deelden al de draaiing, de maat in `em` en de kleuren, en vijf tekeningen stonden dubbel.
  Zo is een doelpunt in een kolomkop vanzelf hetzelfde als in een wedstrijd.
- **Alternatieven:** `StatIcon` of `FootballIcon` als naam; de namen van de kolommen ook voor de gebeurtenissen; beide namen houden; de twee onderdelen laten bestaan en alleen de tekeningen delen.

## De woorden blijven bij wie het pictogram gebruikt

- **Datum:** 29 november 2026
- **Besluit:** `MatchIcon` kent geen woorden.
  `label` blijft een keuze, en `tableColumns` houdt de woorden van de kolommen.
- **Waarom:** de woorden staan dan op één plek, en schermlezers horen hetzelfde als voorheen.
- **Alternatieven:** een standaardwoord per pictogram in het onderdeel.

## De pijlen van invallen en wisselen zijn overal 1,8 dik

- **Datum:** 29 november 2026
- **Besluit:** erin en eruit houden de dikte van de wedstrijdpagina, ook in de tabellen.
- **Waarom:** een kleine pijl blijft dan goed te zien.
- **Alternatieven:** 1,4, gelijk aan de andere lijnen in de tabellen.

## Met geforceerde kleuren houden alleen de kaarten hun kleur

- **Datum:** 29 november 2026
- **Besluit:** met geforceerde kleuren zijn de vormen van `MatchIcon` in de kleuren van het systeem, zoals de pictogrammen van de tabellen al waren.
  Alleen de gele en de rode kaart houden hun kleur, met een rand in de tekstkleur, ook in de tabellen.
- **Waarom:** de twee kaarten verschillen alleen in kleur, en als lege vakjes zijn ze niet uit elkaar te houden.
- **Alternatieven:** de regel van de tabellen overal (ook op de wedstrijdpagina zijn de kaarten dan gelijk); per plek het oude uiterlijk houden (één pictogram ziet er dan op twee manieren uit).
- **Later:** sinds 23 december 2026 verschillen geel en rood ook 3:1 in helderheid (#2470); zie _De rode kaart is in donker donkerrood, en "rood" vervalt_.

## Een eigen doelpunt heeft een pijl die terugdraait

- **Datum:** 29 november 2026
- **Besluit:** het pictogram van een eigen doelpunt is de rode bal met rechtsonder een rode pijl die terugdraait, overal waar het staat.
  De bal is rond de pijl weggesneden, en de pijl heeft geen badge, zodat hij op tekstgrootte te zien is.
- **Waarom:** zo verschilt het ook in vorm van een doelpunt, voor wie geen kleuren ziet en met geforceerde kleuren.
- **Alternatieven:** alleen de rode kleur; het woord in de legenda van het veld; een witte pijl in een rode badge, zoals bij de tabellen (op tekstgrootte las die als een vlek).

## Het veld toont altijd de hele naam en wordt op een smal scherm hoger

- **Datum:** 30 november 2026
- **Besluit:** het veld verbergt geen namen meer en kapt ze niet af.
  Een lange naam loopt door op een volgende regel, en het veld is op een smal scherm hoger.
- **Waarom:** op het veld staan alleen achternamen, en met iets meer hoogte passen die.
  Zonder de lijst eronder is een afgekapte naam tekst die verloren gaat (WCAG 1.4.10).
- **Alternatieven:** de hoogte houden en na twee regels "…" zetten (op 320 pixels blijft 4% afgekapt, en een tweede regel kan over de speler eronder vallen); de namen blijven verbergen bij vijf in een rij.

## Elke rij op het veld is even hoog als eerst, en groeit alleen als een naam meer vraagt

- **Datum:** 30 november 2026
- **Besluit:** `MatchPitch` zet elk team op een raster op zijn eigen helft, zonder vaste verhouding en zonder script dat meet (#1743).
  - Rechtop is elke rij van de formatie een spoor.
    Het is minstens zo hoog als de rij op een veld van 5 bij 11, en hoger als een naam dat vraagt.
    Liggend geldt hetzelfde met 16 bij 9, of 3 bij 2 met vijf in een rij of vijf rijen.
  - Passen alle namen, dan staan de spelers rechtop op dezelfde plek als eerst.
    Liggend staat elke speler met zijn naam in het midden van zijn eigen stuk van de kolom, en niet meer met zijn rondje op die plek.
  - De namen van de aanval van de tegenstander mogen rechtop over de middenlijn lopen, tot aan de rondjes van onze aanval.
    De middenlijn ligt tussen de twee rasters, ook als het ene hoger is dan het andere.
  - Onder 24 rem heeft een naam minder ruimte opzij (0,125 rem).
  - Met vijf rijen is een naam liggend iets smaller, zodat de merken van de spelers ernaast hem niet bedekken.
- **Waarom:** het veld wordt alleen hoger waar de namen dat nodig hebben, ook met de tekstafstand van WCAG 1.4.12 en met vijf rijen.
  Gemeten in Chromium en WebKit met 284 verschillende opstellingen uit de kopie van acceptatie van 25 november 2026: op 320 pixels is het veld in de helft van de opstellingen hoogstens 2 pixels hoger, en in het uiterste geval 76.
  Op 390 pixels is dat hoogstens 8 pixels.
  Op 320, 360 en 390 pixels is geen naam afgekapt en valt geen naam over een andere naam, een rondje of een merk, ook niet met verzonnen lange namen, zes en zeven in een rij en vijf rijen.
- **Nadeel:** twee wedstrijden hebben niet meer precies even hoge velden.
- **Alternatieven:** het veld onder 24 rem altijd 5 bij 14 maken (op 320 pixels ongeveer 150 pixels hoger bij elke opstelling, met namen over de rondjes bij de tekstafstand van WCAG 1.4.12, en vijf rijen passen niet); een vaste verhouding per formatie (houdt geen rekening met de namen en de tekstafstand); met een script meten.
- **Later:** zie _Op een te smal veld breken de rijen in regels van twee_ (13 december 2026): waar het veld te smal is voor de formaties, is een spoor geen rij van de formatie maar een regel van hoogstens twee spelers.
  Daar hebben de rijen geen vaste hoogte, en de namen van de aanval van de tegenstander lopen er niet over de middenlijn.

## Op een heel smalle plek breekt een naam zonder koppelteken

- **Datum:** 30 november 2026
- **Besluit:** heeft een speler op het veld 3,25 rem of minder voor zijn naam, zoals in een rij van zes, dan breekt een lange naam zonder koppelteken (`hyphens: manual`).
  De naam heeft daar geen ruimte opzij, en staat 2 pixels lager onder het rondje, vrij van de merken van de spelers ernaast.
  Met meer ruimte breekt hij met een koppelteken.
- **Waarom:** in WebKit, de browser van de iPhone, steekt een woord zonder plek voor een koppelteken in zo weinig ruimte uit, en valt het over de naam ernaast.
  Zonder automatische koppeltekens breekt het in elke browser binnen zijn ruimte.
  Zonder de ruimte opzij breken op 320 pixels 461 van de 3278 namen uit de metingen midden in een woord, in plaats van 500 (Chromium).
- **Nadeel:** daar breekt een naam soms vreemd af, met één letter op een regel.
- **Alternatieven:** overal automatische koppeltekens (namen vallen op een iPhone over elkaar); nergens koppeltekens (namen breken ook op een breder veld midden in een woord).

## De opstelling als lijst staat er alleen voor een team dat niet op het veld staat

- **Datum:** 30 november 2026
- **Besluit:** staat een team op het veld, dan is er geen lijst van zijn basisspelers.
  De spelers op het veld worden geen links.
  Een team dat niet op het veld staat, heeft onder zijn zin zijn kop en spelers direct in beeld, boven de wissels.
- **Waarom:** het veld noemt elke speler al, ook voor een schermlezer.
  Wie een doelpunt of kaart had of inviel, houdt elders op de pagina zijn link.
- **Alternatieven:** de lijst houden; onze spelers op het veld een link naar hun pagina geven.
- **Later:** zie _De lijst van een team dat niet op het veld staat, toont doelpunten en kaarten in de vorm van de wissels_ (23 december 2026): de lijst toont bij elke speler zijn doelpunten en kaarten.
- **Later:** zie _De spelers op het veld zijn links, met een streep onder de naam die er altijd is_ (23 december 2026): een speler op het veld met een pagina is nu wel een link.

## De wissels staan eerder naast elkaar, met de thuisclub links

- **Datum:** 30 november 2026
- **Besluit:** de wissels van beide teams staan naast elkaar vanaf 22 rem, met de thuisclub links.
  Onder elkaar staat de thuisclub bovenaan, en de volgorde in de bron is dezelfde (WCAG 1.3.2).
- **Waarom:** vanaf ongeveer 21,5 rem breekt geen enkele naam van een invaller midden in een woord.
  De thuisclub staat ook in de uitslag vooraan.
  Op de wedstrijdpagina is de kaart nu nooit 40 rem breed.
- **Alternatieven:** 40 rem houden; altijd twee kolommen (op 320 pixels breekt dan 8,5% van de namen midden in een woord); sc Heerenveen altijd links.

## Onder 30rem staan de onderdelen van het hoofdmenu gelijk verdeeld over de breedte

- **Datum:** 30 november 2026
- **Besluit:** onder `30rem` lopen de links van de linkerkant tot de rechterkant van de kolom, met gelijke ruimte ertussen (#1752).
  Vanaf `30rem` verandert er niets.
- **Waarom:** onder deze breedte valt elke telefoon die je rechtop houdt.
  Het is ook de breedte waaronder de links al dichter bij elkaar staan.
  De grote ruimte voor Forum oogt daar als een gat.
- **Alternatieven:** verdelen onder `40rem` (de ruimte loopt dan op tot ongeveer 75 pixels); op elke breedte (op een breed scherm staan de vijf onderdelen dan heel ver uit elkaar); vijf even brede vakken (op 360 pixels past Wedstrijden daar niet in).

## Forum staat op een smal scherm niet apart

- **Datum:** 30 november 2026
- **Besluit:** onder `30rem` heeft Forum dezelfde ruimte ernaast als de andere onderdelen, zonder scheidingslijn.
- **Waarom:** het pictogram zegt al dat de link naar een andere site gaat.
  Op een volle rij eindigt Forum aan de rechterkant van de kolom.
- **Alternatieven:** een dunne lijn voor Forum (kost breedte, en het menu heeft geen scheidingslijnen); Forum rechts houden met extra ruimte ervoor (zoals eerst).

## Loopt het menu door op een tweede rij, dan vult elke rij de breedte

- **Datum:** 30 november 2026
- **Besluit:** onder `30rem` verdeelt elke rij van het hoofdmenu haar onderdelen over de breedte.
  Eén overgebleven onderdeel staat links.
- **Waarom:** eén regel werkt voor vier, vijf en zes onderdelen, zonder breekpunt dat van de namen afhangt.
- **Nadeel:** voor wie ingelogd is, kunnen de onderdelen opschuiven als Beheer na het laden verschijnt.
  Alleen redacteuren zien Beheer.
- **Alternatieven:** de rijen links aansluiten en Forum rechts op de tweede rij zetten, zoals eerst.
  Dan is een extra breekpunt nodig, dat bij elke andere naam opnieuw gemeten moet worden.
- **Later:** zie _De regels van het beheer en het hoofdmenu met Beheer schuiven opzij_ (23 december 2026, #2462): een menu met `scrolls`, zoals dat met Beheer, loopt boven 20em niet door.

## "Sinds 1997" staat achter het motto in de footer, niet meer in het logo

- **Datum:** 30 november 2026
- **Besluit:** de footer van de site zegt "Voor fans door fans, sinds 1997." (#1753).
  Het logo is het schild met het woordmerk, in het component en in de SVG-bestanden van de Fansite.
  Het motto zelf blijft "Voor fans door fans."
- **Waarom:** het jaar hoort bij wie we zijn en staat zo nog steeds op elke pagina.
  De header wordt rustiger, en op een telefoon 9 tot 13 pixels lager.
  Met één logo zonder jaar kunnen de bestanden niet van de header gaan afwijken.
- **Gevolg:** de footer van de Fansite en die van het Forum hebben niet meer precies dezelfde tweede regel.
- **Alternatieven:** "Voor fans door fans. Sinds 1997." (het jaar staat dan in een losse zin); zonder komma (dat leest alsof de fans pas sinds 1997 fan zijn); de SVG-bestanden met het jaar houden (twee versies van het logo); een eigenschap op `Logo` om het jaar te tonen (geen enkele plek heeft die nodig).

## De knoppen in de header gaan naar een volgende rij als het logo de ruimte nodig heeft

- **Datum:** 30 november 2026
- **Besluit:** de header is een rij die kan omlopen (`flex-wrap`), geen raster met een vaste kolom per knop (#1753).
  - Het logo neemt de ruimte die de knoppen overlaten.
    Het houdt ruimte voor het schild en het langste woord naast elkaar: ongeveer acht keer de maat van het woordmerk, of de hele rij als die smaller is.
  - Passen de knoppen daar niet naast, dan gaan ze aan de rechterkant naar een volgende rij.
  - Past het langste woord ook op een eigen rij niet naast het schild, dan staat het woordmerk onder het schild.
  - Op de gewone lettergrootte blijft alles op één rij, van 320 tot 1280 pixels.
- **Waarom:** met tekst van 200 procent viel de sitenaam over de twee knoppen.
  Dat mag niet (WCAG 1.4.4 en 1.4.10).
- **Nadeel:** met flink vergrote tekst is de header hoger, en bij sommige maten staan de twee knoppen onder elkaar.
  De maat van acht keer hoort bij deze naam: met een langere naam moet je hem opnieuw meten.
- **Alternatieven:** het raster houden (de naam blijft over de knoppen vallen); de naam binnen een woord laten afbreken (slecht leesbaar); een breekpunt in pixels (volgt de lettergrootte en het aantal knoppen niet).

## De twee ronde knoppen in de header staan tegen elkaar

- **Datum:** 30 november 2026
- **Besluit:** tussen twee ronde knoppen in de header zit geen ruimte (#1753).
  Tussen het logo en de eerste knop blijft 0,5 rem.
- **Waarom:** elke knop heeft zelf al ruimte om zijn pictogram: 44 pixels om een pictogram van 26 pixels.
  De naam van de site krijgt 8 pixels meer.
  Met de knop voor je account staat hij daardoor al vanaf 377 pixels op één regel, in plaats van vanaf 427 pixels.
  De header is nu op elke breedte onder 480 pixels 64 pixels hoog, ook zolang het lettertype niet geladen is.
- **Alternatieven:** 0,5 rem tussen de knoppen houden (de header hangt dan van 427 tot en met 434 pixels van het lettertype af); ook de ruimte voor de eerste knop weghalen (de naam staat dan al vanaf 355 pixels op één regel, maar vlak tegen de knop).

## Elk getal onder een grafiek heeft een streepje

- **Datum:** 30 november 2026
- **Besluit:** elke `BarChart` toont boven elk getal of elke naam onder de as een kort streepje (#1765).
  - Het streepje hoort bij de grafiek zelf, en een pagina geeft niets door.
    De optie `axis.marks` vervalt.
  - Het is deel van het getal: een getal dat op een smal scherm verborgen is, heeft ook geen streepje.
  - Het heeft de kleur van de tekst en in geforceerde kleuren een systeemkleur.
    Het is versiering en blijft voor een schermlezer verborgen, zoals de rest van de grafiek.
  - De rij met de getallen is in elke grafiek 1,5 rem hoog, zoals die in _Verloop op de ranglijst_ al was.
    De grafiek zelf houdt zijn hoogte.
- **Waarom:** zo zie je bij welke plek een getal hoort, op dezelfde manier in elke grafiek.
- **Alternatieven:** een klein streepje bij elke plek en een langer bij een getal (onrustig bij 34 of meer plekken); streepjes alleen waar we ze al hadden.
- **Later:** zie _Het gestippelde stuk van een lijn mag onder de grond_ (30 november 2026): het eerste getal na zo'n stuk begint bij zijn streepje in plaats van eronder te staan.

## Een kolom die op datum sorteert zegt "van oud naar nieuw"

- **Datum:** 30 november 2026
- **Besluit:** een kolom van `DataTable` zegt met `date: true` dat ze op een datum sorteert (#1762).
  De regel voor de schermlezer zegt dan "van oud naar nieuw" of "van nieuw naar oud", en de eerste klik zet de oudste bovenaan.
  De datum zelf geeft de pagina mee, als `sortValue` van de cel of als `sortHeader` van de eerste kolom.
  De kolom Hoofdtrainer sorteert zo op de eerste dag van de periode, niet op de naam.
  Ook een sorteerbare kolom met seizoenen zegt het zo.
- **Waarom:** "van A tot Z" klopt niet voor een datum, en de component kan aan de waarde niet zien of die een datum is.
- **Alternatieven:** de datum herkennen aan de vorm van de waarde (gokken, en de eerste kolom toont vaak iets anders dan waarop ze sorteert); de woorden per kolom meegeven (elke pagina schrijft ze dan opnieuw).

## Een kop in `DataTable.Group` loopt over de verborgen kolom, en breekt pas af als het niet past

- **Datum:** 30 november 2026
- **Besluit:** staat naast de eerste kolom van een tabel in `DataTable.Group` een verborgen kop, dan mag de zichtbare tekst van de eerste kop er hoogstens drie keer de maat `--hf-space-m` overheen lopen, gewoonlijk 3 rem (#1762).
  De kolommen blijven zo breed als hun cellen.
  Past de tekst dan nog niet, dan breekt hij af.
- **Waarom:** de koppen van _Uitslagen geteld_ ("Verlies 414×") braken op een telefoon af, want de kolom met de uitslagen is smaller dan de kop.
  Zo staan ze van 320 tot 1300 pixels op één regel, en blijven drie tabellen naast elkaar staan.
  Met meer ruimte tussen de letters (WCAG 1.4.12) breekt de kop af en valt hij niet over de tabel ernaast.
- **Alternatieven:** de kop nooit laten afbreken (met meer letterruimte valt hij bij 362 tot 378 pixels over de buurtabel en schuift de pagina opzij); bredere kolommen (dan passen er op een telefoon maar twee naast elkaar); de kop over beide kolommen met `colSpan` (dan vervalt de kop "Keer" voor de schermlezer, en bij 390 pixels breekt de tekst nog af); kleinere letters in deze koppen.
- **Later:** sinds 30 november 2026 staan bij Uitslagen geteld alleen zoveel tabellen naast elkaar als passen (#1777); zie _Bij Uitslagen geteld staan alleen zoveel tabellen naast elkaar als op één regel passen_.

## De naam in een beschrijvingslijst heeft gewicht 500

- **Datum:** 30 november 2026
- **Besluit:** de `dt` van `DescriptionList` heeft overal gewicht 500, in de kleine maat en de rustige kleur (#1764).
  Het gewicht staat in het token `--hf-term-font-weight`.
  Een gewone `dl`, zonder `DescriptionList`, houdt het naamgewicht.
- **Waarom:** zo zie je de namen en de antwoorden uit elkaar.
- **Alternatieven:** 700 of het gewicht van een naam (600), die zwaarder zijn dan nodig; de naam groter of in de gewone tekstkleur.

## De naam in een lijst zegt alleen waar het antwoord over gaat

- **Datum:** 30 november 2026
- **Besluit:** gegevens staan in de `dd`, niet in de `dt` (#1764).
  Op de kaart Uitersten staan de minuut en de speler daarom in de `dd`, bij de wedstrijd.
- **Waarom:** de naam blijft kort en elke rij van de lijst begint hetzelfde.
- **Alternatieven:** de minuut en de speler in de naam houden.

## Korte paren staan ook op een telefoon naast elkaar

- **Datum:** 30 november 2026
- **Besluit:** `DescriptionList` krijgt de eigenschap `short` voor een paar korte namen met korte waarden, zoals twee cijfers (#1764).
  De kolommen zijn dan minstens 6 rem breed in plaats van 8 rem, en nooit breder dan de lijst.
  De kaart Strafschoppen gebruikt haar: de twee cijfers staan ook op 320 pixels naast elkaar, en met grotere tekst onder elkaar.
  Met `stacked` doet de eigenschap niets.
- **Waarom:** twee kolommen van 8 rem passen niet in een kaart op 320 pixels.
- **Alternatieven:** elke lijst smallere kolommen geven (de kop van een wedstrijd en andere lijsten veranderen dan ook); een eigen opmaak op de kaart Strafschoppen (de site heeft geen eigen CSS).

## Onder een naam begint een wedstrijd met de clubs

- **Datum:** 30 november 2026
- **Besluit:** `Match` krijgt de eigenschap `detailsBelow`, die de regel met de competitie, de ronde en de dag onder de clubs zet (#1764).
  Op de kaart Uitersten staat daardoor eerst de naam, dan de wedstrijd en dan wat het was en wanneer.
  Bij een doelpunt staan de minuut en de speler als kleine regel direct onder de clubs, via `extra`.
  Zonder de eigenschap verandert `Match` niet.
- **Waarom:** onder een naam als "Grootste overwinning" is de wedstrijd het antwoord, en de competitie, de ronde en de dag zijn minder belangrijk.
  De minuut en de speler zijn ook bijzaak, en horen niet in de kleur en de maat van gewone tekst.
- **Alternatieven:** de minuut en de speler in gewone tekst boven de wedstrijd (trekt meer aandacht dan de wedstrijd); elke `Match` met de clubs bovenaan (lijsten van wedstrijden lezen van boven naar beneden op dag en ronde).

## Het gestippelde stuk van een lijn mag onder de grond

- **Datum:** 30 november 2026
- **Besluit:** een waarde van `apart` in `BarChart.Trend` onder 0 wordt onder de grond getekend, in de ruimte van de getallen (#1771).
  De gewone lijn blijft op of boven de grond.
  - De laag voor de aanwijzer reikt even ver onder de grond als de lijn en ligt daar boven de getallen.
  - `axis.from` noemt de eerste plek met een getal.
    Dat getal begint bij zijn streepje, en de andere tellen vanaf daar: om de tien op een smalle grafiek en om de vijf op een brede.
    Het getal een stap na het eerste vervalt, want het eerste reikt verder.
    De laatste plek krijgt dan geen eigen getal.
- **Waarom:** een kort stuk onder de schaal kost zo geen eigen hoogte, en er staat geen getal onder.
- **Alternatieven:** de pagina zelf over de grafiek laten tekenen (dan klopt de schaal niet meer vanzelf); de grafiek zelf laten uitrekenen welke getallen onder de lijn vallen (veel meer regels voor één kaart).
- **Later:** sinds 10 december 2026 dunt de grafiek ook deze getallen uit waar ze elkaar raken, en staan die om de vijf pas vanaf de breedte waarop ze passen (#1794); zie _Bij weinig ruimte toont een grafiek minder getallen onder de as_.
  Het eerste getal dat bij zijn streepje begint, blijft gelden.

## Het designsysteem hangt van geen pakket van de Fansite af

- **Datum:** 30 november 2026
- **Besluit:** de afhankelijkheid loopt één kant op, van de site, de database en de importer naar het designsysteem (#1779).
  De functies die een getal opmaken, `formatNumber` en `formatPercent`, staan daarom in het designsysteem.
  Wie ze buiten het designsysteem gebruikt, haalt ze uit `@fansite/design-system/number`.
- **Waarom:** het designsysteem is ook zonder de Fansite te gebruiken, en tekst opmaken hoort bij wat het toont.
- **Alternatieven:** de functies in `packages/shared` (dan hangt het designsysteem van de Fansite af); in de database een eigen regel (dan staat de opmaak op twee plekken).

## Een knop die openklapt heeft de draaiende pijl achter zijn tekst

- **Datum:** 30 november 2026
- **Besluit:** elke knop met `aria-expanded` of een `summary` die inhoud op de pagina toont en verbergt, heeft de pijl achter zijn tekst (#1761).
  "Laad … meer" niet.
- **Waarom:** zo zie je vooraf dat er iets openklapt, op elke pagina op dezelfde manier.
  "Laad … meer" laadt de pagina opnieuw en kan niet dicht.
- **Alternatieven:** de pijl ook op "Laad … meer"; geen pijl op knoppen en alleen op uitklappers.
- **Keuzes bij het bouwen:**
  - `Button` zet de pijl zelf bij elke knop met `aria-expanded`, met de klasse `hf-button-expands`.
    Zo krijgen `ShowAll` en `DataTable.More` hem, en elke knop die later iets openklapt.
    Een eigen prop was het alternatief; die kan een nieuwe knop vergeten.
  - `DataTable.More` heeft de prop `about`: woorden die alleen een schermlezer achter de tekst hoort, zoals "kolommen van Per competitie".
    Zo hebben twee knoppen "Toon meer" op één pagina een eigen naam (2.4.6).
- **Later:** zie _De pijl op een knop die de inhoud breder maakt wijst opzij_ (30 november 2026): op "Toon meer" van `DataTable.More` wijst de pijl niet omlaag maar opzij.

## Een uitklapper met cijfers heet "Per …"

- **Datum:** 30 november 2026
- **Besluit:** een uitklapper met dezelfde cijfers per ronde, wedstrijd of ander deel heet "Per …", zonder te herhalen welke cijfers het zijn (#1761).
- **Waarom:** de kop van de kaart zegt al waarover het gaat.
- **Alternatieven:** de lange teksten houden; "Toon per …".

## Volle tabellen met winst, gelijk en verlies verbergen die op een telefoon

- **Datum:** 30 november 2026
- **Besluit:** staat er naast gespeeld, winst, gelijk en verlies nog een cijferkolom, dan staan winst, gelijk en verlies bij weinig ruimte achter "Toon meer" (#1761).
- **Waarom:** gespeeld en de uitkomst (doelpunten of punten per wedstrijd) vertellen het meeste, en de rest is een druk op de knop weg.
- **Alternatieven:** alleen Per competitie en Resultaten per hoofdtrainer; daarnaast ook lange tabellen inkorten tot de eerste tien rijen.
- **Keuzes bij het bouwen:**
  - `RecordTable` markeert die drie kolommen zelf; een pagina zet hem in `DataTable.More`, zoals Onze uitslagen tegen een club.
  - De twee tabellen van Hoe de wedstrijden verlopen delen één knop, want ze delen hun kolommen en de legenda.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): de kaart Hoe de wedstrijden verlopen heeft geen knop meer, want alle kolommen passen op een telefoon.

## De kolom met getallen naast `BarChart` is zo breed als het breedste getal

- **Datum:** 30 november 2026
- **Besluit:** de kolom met de getallen opzij is zo breed als het breedste getal, en minstens 1,25 rem (#1784).
  De getallen staan in één cel van een raster en schuiven elk naar hun waarde.
- **Waarom:** "30.000" is breder dan 1,25 rem en stond daarom over de staafjes.
  Met het minimum zien de grafieken met korte getallen eruit zoals eerst.
- **Alternatieven:** een vaste bredere kolom (elke andere grafiek wordt smaller, en met meer letterruimte past het getal weer niet); de pagina de breedte laten kiezen (elke pagina moet dan zelf meten).

## Een getal onder een grafiek mag wegvallen waar het niet past

- **Datum:** 30 november 2026
- **Besluit:** een eigen label van `BarChart` met `optional` verdwijnt waar de grafiek te smal is voor alle (#1784).
  - De grafiek toont ze allemaal als ze naast elkaar passen, en anders om de twee, vier of acht, vanaf het eerste.
    Het eerste staat er dus altijd, en een bredere grafiek houdt elk getal van een smallere.
  - De server rekent per label uit vanaf welke breedte van de grafiek het past (`axisLabelWidths`), uit de plekken en het aantal tekens.
    CSS toont het vanaf die breedte met een container query op 12, 18, 24 of 26 rem, dus ook grotere tekst telt mee.
  - Het eerste en het laatste optionele label reiken hoogstens 1,35 em voorbij hun streepje naar het einde van de grafiek.
    Met meer letterruimte groeien ze zo naar binnen en blijven ze in de kaart.
  - De jaren onder de grafiek van de toeschouwers op de pagina van een club zijn optioneel.
- **Waarom:** op een telefoon liepen de jaren in elkaar, en hoeveel er passen, hangt af van de breedte van de kaart en de maat van de tekst.
- **Nadeel:** de breedtes zijn trapsgewijs.
  Net onder een stap staan er soms minder jaren dan er zouden passen.
  Met de tekstafstanden van WCAG 1.4.12 blijft op sommige breedtes minder dan 8 pixels tussen twee jaren, zonder dat ze elkaar raken.
- **Alternatieven:** de pagina minder jaren laten kiezen (dan staan er ook op een brede kaart minder); in de browser meten met JavaScript (de grafiek komt van de server); een precieze breedte per label met een rekentruc in CSS (moeilijk te lezen).
- **Later:** sinds 10 december 2026 zijn er meer stappen, van 8 tot 48 rem, telt de breedte van een tekst de letterafstand van WCAG 1.4.12 mee en staat er minstens 6 pixels tussen twee getallen (#1794); zie _Bij weinig ruimte toont een grafiek minder getallen onder de as_.
  Om de twee, vier of acht vanaf het eerste, en de 1,35 em van het eerste en het laatste label blijven gelden.

## Bij Uitslagen geteld staan alleen zoveel tabellen naast elkaar als op één regel passen

- **Datum:** 30 november 2026
- **Besluit:** hoeveel tabellen naast elkaar staan, hangt af van de ruimte die hun uitslagen en aantallen nodig hebben (#1777).
  Bij alle seizoenen zijn dat er op een telefoon twee, en met aantallen van één cijfer blijven het er drie.
  Een uitslag breekt nooit af.
- **Waarom:** een uitslag lees je alleen goed op één regel.
  Bij een seizoen is er ruimte voor drie, en dat overzicht houden we.
- **Alternatieven:** op een telefoon altijd hoogstens twee (een seizoen verliest zijn drie kolommen zonder reden); drie houden met minder ruimte, een kleiner vakje of kleinere letters (met drie cijfers past dat bijna niet, en met 11–0 niet); het aantal onder de uitslag (de kaart wordt veel hoger).
- **Keuzes bij het bouwen:**
  - De pagina geeft `DataTable.Group` met `rowLength` mee hoeveel tekens de langste uitslag en het langste aantal samen zijn.
    CSS rekent daar de breedte van een kolom uit, zonder JavaScript.
    Zelf uit de rijen tellen in het component was het alternatief; dan verandert ook elke andere groep.
  - Het label achter een merkteken staat in een eigen element, zodat het niet breekt en het vakje er bij weinig ruimte boven mag staan.

## Bij twee naast elkaar staat Verlies onder Gelijk

- **Datum:** 30 november 2026
- **Besluit:** staan er twee tabellen naast elkaar, dan staat Winst links en staan Gelijk en Verlies onder elkaar rechts (#1777).
  De volgorde in de code blijft Winst, Gelijk, Verlies.
- **Waarom:** Gelijk is veel korter dan Winst.
  Bij alle seizoenen is de kaart op 390 pixels zo ongeveer 1.500 pixels hoog, tegen ongeveer 1.900 eerder.
- **Alternatieven:** Verlies onder Winst, zoals een gewoon raster doet (ongeveer 2.280 pixels hoog, met een groot leeg vlak onder Gelijk).

## Een geopende tabel past ook in een smalle kaart

- **Datum:** 30 november 2026
- **Besluit:** twee kaarten in een `CardGroup` staan pas naast elkaar als elk minstens 20,5rem breed is, zo breed als op een telefoon van 360 pixels.
  In een `DataTable.More` met alle kolommen en weinig ruimte, geopend of zonder JavaScript, mag een lange score, met een getal vanaf 1.000, na zijn streepje afbreken (#1777).
  Andere cellen breken niet.
- **Waarom:** Per competitie past met alle kolommen niet in een kaart van 208 tot 290 pixels, en ook niet op een telefoon van 320 pixels.
  De breedte van de kaarten is het besluit van #1782, dat hier eerder nodig was.
- **Alternatieven:** de kaart die opengaat over de hele rij laten lopen (de kaart springt dan onder de knop weg); de tabel in zijn eigen vlak laten schuiven (dat vraagt #1782 pas, en #1777 vraagt dat ze past); kleinere letters.
- **Later:** sinds 1 december 2026 schuift een geopende tabel die niet past in haar eigen vlak, zoals _Een tabel die niet past verbergt een kolom en wordt niet krapper_ al zei; zie _Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift_ (#1813).
  De lange score die na zijn streepje afbreekt en de breedte van de kaarten blijven gelden.

## Tussen twee cijferkolommen staat op elke breedte 16 pixels

- **Datum:** 30 november 2026
- **Besluit:** elke cijferkolom houdt op elke breedte `--hf-space-s` aan beide kanten (#1782).
- **Waarom:** twee getallen naast elkaar houd je zo in één oogopslag uit elkaar.
  Het is de basiswaarde van de tabel, dus de uitzonderingen vervallen.
- **Alternatieven:** 8 pixels (lange getallen blijven dicht op elkaar, en op een breed scherm is het minder dan nu); 12 pixels (twee stappen in plaats van één); de krapte op smalle tabellen houden.
- **Gevolg:** meer namen en woorden breken af.
- **Keuzes bij het bouwen:**
  - Alleen de tabellen van `DataTable.Group` en de kolommen met tekens in het beheer houden hun ruimte.
    In de tabel van een strafschoppenserie houden de namen hun ruimte; de kolommen Nr. en Stand krijgen die van een cijferkolom.
    Een test leest elk CSS-bestand en faalt als een regel voor een cel opzij minder dan `--hf-space-s` zet, buiten die uitzonderingen.

## Een tabel die niet past verbergt een kolom en wordt niet krapper

- **Datum:** 30 november 2026
- **Besluit:** past een tabel niet, dan gaat een kolom achter "Toon meer" (#1782).
  Na die knop, of zonder JavaScript, schuift de volle tabel binnen zijn eigen vlak.
- **Waarom:** de bezoeker kiest zelf voor alle kolommen, en de pagina blijft staan.
- **Alternatieven:** minder ruimte of kleinere letters; de volle tabel buiten de kaart laten steken, zoals nu soms gebeurt.
- **Keuzes bij het bouwen:**
  - Elke tabel van `DataTable`, `RecordTable`, `StandingsTable`, `TopScorersTable` en `PlayerFiguresTable` staat in `TableScroll`, behalve de tabellen van een `DataTable.Group`, die passen.
    `InputTable` en `MatchPenaltySeries` niet: de eerste wordt op een smal scherm een lijst van velden, en in de tweede breken de namen af.
    Het vlak is een groep met het bijschrift als naam, en kan de focus krijgen.
    Met JavaScript meet een `ResizeObserver` of er iets te schuiven is; past de tabel, dan vervallen de naam en de focus.
    Een `region` was het alternatief; dan staat elke tabel als oriëntatiepunt in de lijst van de schermlezer.
  - `DataTable.More` verbergt zijn kolommen onder 25rem in plaats van 24rem: de toeschouwers tegen een club kunnen met alle kolommen 387 pixels nodig hebben.
  - Een cel mag met `wraps` bij zijn spaties afbreken, zoals "(Eerste divisie)", en een deel van een rijkop met `hf-data-table-whole` breekt nooit, zoals een seizoen.
- **Later:** sinds 30 november 2026 is "(Eerste divisie)" een voetnoot en is `wraps` vervallen (#1766); zie _Uitleg bij een rij is een voetnoot met een sterretje_.
- **Later:** sinds 1 december 2026 houdt `DataTable` een seizoen in een tekst zelf heel (#1821); zie _Een tabel houdt een seizoen zelf heel_.
- **Later:** sinds 1 december 2026 schuift het vlak om een tabel alleen opzij, nooit omhoog of omlaag (#1843); zie _Het vlak om een tabel schuift alleen opzij_.
- **Later:** sinds 1 december 2026 kan een kolom pas achter "Toon meer" gaan waar het blok nog smaller is dan 25rem (#1851); zie _Een kolom kan pas op een smaller blok achter "Toon meer" gaan_.
- **Later:** sinds 5 december 2026 staat ook de tabel van `MatchPenaltySeries` in `TableScroll` (#1792); zie _Met grote tekst past de pagina van een wedstrijd op een telefoon_.
- **Later:** sinds 13 december 2026 kan een ranglijst die al haar kolommen nodig heeft, plaats en naam in beeld houden terwijl de cijfers schuiven (#2043); zie _Een ranglijst kan plaats en naam vastzetten terwijl de cijfers schuiven_.
- **Later:** op papier verbergt `DataTable.More` geen kolommen (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.
- **Later:** sinds 21 december 2026 kan een tabel met veel kolommen ze op een telefoon in groepen tonen (#2306); zie _Een tabel met veel kolommen toont op een telefoon één groep tegelijk_.
  Een aanvulling op dit besluit, geen omkering.

## Twee kaarten staan pas naast elkaar als elk zo breed is als op een telefoon

- **Datum:** 30 november 2026
- **Besluit:** op de pagina's Cijfers is elke kaart naast een andere minstens 328 pixels breed (#1782).
- **Waarom:** smallere kaarten geven een tabel minder ruimte dan een telefoon.
- **Alternatieven:** twee kaarten houden en meer kolommen verbergen (dat lost niet elke tabel op).
- **Later:** dit is al gebouwd met #1777; zie _Een geopende tabel past ook in een smalle kaart_.

## Uitleg bij een rij is een voetnoot met een sterretje

- **Datum:** 30 november 2026
- **Besluit:** een lang achtervoegsel of een uitleg bij één rij wordt een sterretje met een voetnoot direct onder de legenda (#1766).
- **Waarom:** de tabel blijft smal en je ziet bij welke rij de uitleg hoort.
- **Alternatieven:** alleen een regel onder de legenda die met de naam begint (werkt niet bij een achtervoegsel); het achtervoegsel in de cel houden.
- **Keuzes bij het bouwen:**
  - Een rij of een cel van `DataTable` krijgt `footnote`.
    Het sterretje is verborgen voor een schermlezer, die de tekst bij de rij of de cel hoort.
    Dezelfde tekst is één voetnoot, en een tweede tekst krijgt twee sterretjes.
    Een tabel met tekst en de andere tabellen hebben het niet, want geen pagina vraagt het.
  - De voetnoten staan in dezelfde alinea als de legenda, elk op een eigen regel, dus een schermlezer hoort ze ook als beschrijving van de tabel.
  - Staat de rij met een voetnoot achter de knop "Toon alle seizoenen", dan staat de voetnoot er al: de rij hoort bij de tabel.
- **Later:** sinds 30 november 2026 heeft ook een cel van een tabel met tekst een `footnote`, voor Clubtopscorer per seizoen (#1800).
  Een rij van zo'n tabel heeft het niet, want geen pagina vraagt het.

## Een donut toont rond de ring alleen de waarden

- **Datum:** 30 november 2026
- **Besluit:** een donut met hoogstens 18 plakken zet rond de ring alleen de waarden, grijs en niet vet.
  Met meer plakken is de ring kaal.
  De namen staan in de tabel (#1769).
- **Waarom:** de namen maken de kaart vol op een telefoon en staan al in de tabel.
  De waarden zeggen hoe groot een plak is.
- **Alternatieven:** alle tekst rond de ring weg; alleen op een telefoon weg; de namen houden en de ring kleiner maken.
- **Keuzes bij het bouwen:**
  - De tekening is nu een vierkant, met minder ruimte rond de ring.
    Het gat is daardoor groot genoeg voor een totaal van vier cijfers, ook op een telefoon.
  - De waarden staan minstens 24 graden uit elkaar, en bij veel plakken iets minder dan een gelijk deel van de ring.
  - Naast Doelsaldo heeft de ring met waarden minstens 12rem nodig, en Doelsaldo 5,5rem.
    Past dat niet naast elkaar, zoals op 320 pixels, dan staat Doelsaldo onder de ring.
    Anders lagen 18 waarden over elkaar en brak het doelsaldo over twee regels.
- **Later:** met tekst op 200 procent of met de letterafstand van WCAG 1.4.12 is het gat soms te klein voor een totaal van vier cijfers; sinds 10 december 2026 staat het dan onder de ring, en op een smalle ring vallen de waarden weg (#1794).
  Zie _Op een smalle ring vallen de waarden weg, en een te breed totaal staat onder de ring_; de vierkante tekening en de 24 graden blijven gelden.

## De uitslagen van Op deze dag hebben de kleur van de uitkomst

- **Datum:** 30 november 2026
- **Besluit:** de kaart kleurt elke uitslag zoals de lijsten met wedstrijden en telt in de inleiding winst, gelijkspel en verlies (#1770).
  - **De uitkomst** geeft de site mee (`outcome` van `OnThisDay`), want de uitslag alleen zegt niet wie een strafschoppenserie won, of wie thuis speelde.
  - **Na strafschoppen** staat de stand daarvan onder de uitslag, "(5–4 n.s.)", en een schermlezer hoort "na strafschoppen 5 tegen 4" (`shootOut`).
    Zo zegt niet alleen de kleur wie won.
  - **De inleiding** zijn hele zinnen, met de aantallen tot en met twaalf in woorden.
    Wat niet voorkwam, noemt hij niet.
- **Waarom:** de supporter ziet in een oogopslag hoe de dag ons gezind was.
  De kleur is niet de enige aanwijzing: de uitslag en de clubs staan erbij, en de zin telt ze.
- **Alternatieven:** alleen de zin, zonder kleur.

## Thuis is een huis en uit is een bus

- **Datum:** 30 november 2026
- **Besluit:** een huis en een bus, 8 graden gedraaid, staan in de tabel Thuis en uit, in de tabel met uitslagen tegen een club en in elke keuze Alle, Thuis en Uit (#1773).
  - **Twee tekeningen elk:** in tabellen en legenda's zijn het `home` en `away` van `MatchIcon`, via `tableColumns`; in de keuzes `house` en `bus` van `Icon`, die ook een gevulde tekening hebben voor de gekozen keuze.
  - **Het dak** van het huis blijft ook gevuld een lijn, zodat de overstek zichtbaar blijft.
  - **De lijnen** van `home` en `away` zijn 1,2 dik, zoals die van het veld, behalve de wielen van de bus: 1,8, zodat ze als wielen lezen.
  - **In de rijkoppen** staat het pictogram voor het woord (`icon` van `RecordTable`), en een rij zonder pictogram, zoals Totaal, houdt de plek leeg.
  - **Weinig plek:** past het pictogram in een keuze niet naast het woord, zoals bij letters van 200% op een telefoon, dan staat het erboven.
    Zo blijft het woord binnen zijn keuze; elders staat een pictogram nooit alleen op een regel.
- **Waarom:** je herkent ze meteen, en de smalle koppen geven op een telefoon meer ruimte.
- **Alternatieven:** alleen woorden houden; de pictogrammen ook in filters, formulieren en zinnen.

## Het shirt van Basis is wit met een donkere 11

- **Datum:** 30 november 2026
- **Besluit:** het shirt is effen wit, in donker blauw-100, met een 11 in de donkerste kleur: grijs-900 in licht en blauw-950 in donker (#1773).
  De tokens zijn `--hf-colour-icon-shirt` en `--hf-colour-icon-shirt-number`.
  De 11 is 1,15 dik, iets dunner dan de rand, zodat de twee cijfers uit elkaar blijven.
- **Waarom:** zonder strepen en pompeblêden is het kleine pictogram rustiger, en de donkere 11 is goed te zien: 16,6:1 op het shirt in licht en 15,1:1 in donker.
- **Alternatieven:** een 11 in het grijs van de schoen (2,5:1 in licht en 1,4:1 in donker); een donkerder grijs; in donker een uitgesneden 11 waar de kaart doorheen schijnt.

## Puntengemiddelden houden gewone decimalen

- **Datum:** 30 november 2026
- **Besluit:** een gemiddelde blijft overal in dezelfde maat staan, zoals "1,85".
  We zetten de decimalen niet hoger of kleiner.
- **Waarom:** verhoogde decimalen lezen slechter en maken cijfers onder elkaar moeilijker te vergelijken.
- **Alternatieven:** verhoogde decimalen met een komma; als een prijskaartje, onderstreept en zonder komma; beide samen.

## De pijl op een knop die de inhoud breder maakt wijst opzij

- **Datum:** 30 november 2026
- **Besluit:** op "Toon meer" boven een tabel wijst de pijl naar het begin van de regel, en op "Toon minder" naar het einde (#1805).
  In een taal van rechts naar links wijst hij dus de andere kant op.
  Knoppen die rijen of tekst openklappen houden hun pijl omlaag en omhoog.
- **Waarom:** de tabel wordt breder, niet langer, en een pijl omlaag belooft meer regels.
  De pijl wijst de kant op waarop de tabel groeit, en bij "Toon minder" de kant waarheen hij krimpt.
- **Alternatieven:** bij "Toon meer" naar het einde van de regel, zoals het issue eerst vroeg; de pijl omlaag houden, zoals bij elke andere knop die openklapt; geen pijl op deze knop.
- **Keuzes bij het bouwen:**
  - `Button` heeft de prop `widens`, die `DataTable.More` zet.
    Dezelfde pijl staat een kwartslag gedraaid en draait bij een klik een halve slag, met dezelfde duur en curve.
    `:dir(rtl)` draait hem om.

## Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift

- **Datum:** 1 december 2026
- **Besluit:** de rijkop van een tabel krimpt niet verder dan zijn langste woord (#1813).
  Past de tabel dan niet, dan schuift ze in haar eigen vlak.
- **Waarom:** een naam met een of twee letters per regel is niet te lezen, en schuiven was al de afspraak voor een tabel die niet past.
- **Alternatieven:** minder kolommen tonen na "Toon meer"; kleinere letters in de eerste kolom.
- **Keuzes bij het bouwen:**
  - Het geldt in een `DataTable.More` met alle kolommen: geopend, of zonder JavaScript.
    Een gesloten tabel en een tabel zonder "Toon meer" breken af zoals eerst, zodat ze niet breder worden dan hun kaart.
  - Het geldt ook voor de tabellen met `hf-bar-table` in `DataTable.More`, zoals die van Alle spelers.
  - De rijkop en de kop van de eerste kolom hebben daar `overflow-wrap: break-word` en `hyphens: manual`, en wat erin staat neemt dat over.
  - Een woord dat langer is dan het vlak breekt nog.
    De tekst in de cel is daarvoor hoogstens zo breed als het vlak min de ruimte aan beide kanten (`100cqi`).
    Een extra element om de tekst in elke rijkop was het alternatief; dan verandert de opbouw van elke tabel.
  - Met grote letters op een smalle plek komt de naam van een speler of een land onder zijn vlag als hij er niet naast past.
    Zo krijgt het woord de hele breedte van de cel; de vlag telt dan niet mee.
    De grens is een blok smaller dan 12 keer de lettergrootte, zodat de vlag bij gewone letters naast de naam blijft.
    De vlag altijd onder laten vallen als er geen ruimte is, was het alternatief; dan staat ook bij gewone letters de vlag boven de langste naam.
  - Een vlag heeft daar geen `max-inline-size` in procenten, omdat Safari de kolom anders een vlag te smal maakt.
  - De afbeelding van een kaart (`CardShare`) doet niet mee, omdat een plaatje niet kan schuiven.
    Daar breken de namen af zoals eerst, en staat op de afbeelding wat er eerst ook op stond.
    `data-open` uit de kopie halen was het alternatief; in een smal vlak, zoals Toeschouwers tegen een club, verdwijnen dan kolommen uit het plaatje.
- **Later:** sinds 1 december 2026 geldt dit voor een naam ook zonder knop, en ook buiten "Toon meer" (#1850); zie _Een naam in een tabel breekt ook zonder knop alleen bij een spatie of streepje_.
  Met kolommen achter de knop en op de afbeelding van een kaart breken de namen af zoals eerst.
- **Later:** sinds 14 december 2026 geldt "op de afbeelding van een kaart breken de namen af zoals eerst" alleen voor een kaart zonder uitgeklapte tabel (#1852).
  Zie _De afbeelding van een kaart met een uitgeklapte tabel wordt zo breed als de tabel nodig heeft_.
- **Later:** sinds 16 december 2026 blijven de namen op de afbeelding van elke kaart met een tabel heel (#2167).
  Zie _Op de afbeelding van een kaart breekt geen naam middenin_.

## `DonutChart.WithTables` zet de ring naast de tabellen waar daar plaats voor is

- **Datum:** 1 december 2026
- **Besluit:** `DonutChart.WithTables` zet een donut en de `DataTable.Group` met zijn getallen naast elkaar, en onder elkaar waar dat niet past (#1814).
  - **Wanneer:** de ring en drie tabellen passen naast elkaar op de plek waar ze staan, wat de breedte van het scherm ook is.
    De tabellen vragen de breedte van drie rijen, met de lengte van een rij die de groep al kent (`rowLength`).
  - **De volgorde:** in de broncode staat eerst de ring en dan de tabellen.
  - **Gebruik:** alleen Uitslagen geteld op Resultaten.
    Op Cijfers en op de pagina van een club staat de ring boven de tabellen, zoals eerst.
- **Waarom:** in een brede kolom blijft naast de ring ruimte leeg, en met de tabellen ernaast is de kaart lager.
  De lengte van een rij verschilt per seizoen, dus de tabellen weten zelf wanneer ze passen.
- **Alternatieven:** een vaste breedte van de kaart als grens (houdt geen rekening met lange rijen, zoals bij alle seizoenen); de opmaak in de site (die staat in het designsysteem); de ring altijd boven de tabellen (de kaart blijft dan hoog).
- **Later:** zie _`DonutChart.WithTables` zet ook twee ringen naast hun tabel_ (1 december 2026): ook Doelpunten per kwartier op Doelpunten gebruikt haar.
  Wat hier over één ring en drie tabellen staat, blijft gelden.

## `DonutChart.WithTables` zet ook twee ringen naast hun tabel

- **Datum:** 1 december 2026
- **Besluit:** `DonutChart.WithTables` zet een `DonutChart.Group` met twee ringen naast één tabel, en onder elkaar waar dat niet past (#1815).
  - **De tabel** staat met haar legenda in een `DonutChart.Table`.
  - **Wanneer:** de plek is zo breed als twee kolommen van de groep, de tabel van minstens 10rem en de ruimte ertussen.
    De groep krijgt van wat overblijft twee keer zoveel als de tabel.
  - **De volgorde:** in de broncode staan eerst de ringen en dan de tabel.
  - **Gebruik:** Doelpunten per kwartier op de themapagina Doelpunten.
    Op Cijfers staan de ringen boven de tabel, zoals eerst.
- **Waarom:** naast elkaar is de kaart ongeveer een derde lager: 586 in plaats van 861 pixels op een scherm van 1280 breed, met verzonnen gegevens.
  De tabel is nu het hoogste deel, dus half zo hoog vraagt een kleinere tabel of een andere leesvolgorde.
  Zonder blok eromheen komt de legenda als eigen kolom naast de tabel te staan, en de site heeft geen HTML van zichzelf.
- **Alternatieven:** een eigenschap van `DataTable` die tabel en legenda samenhoudt (verandert elke tabel); de legenda weglaten (dan zegt niets wat de iconen betekenen); de ringen altijd boven de tabel.

## `DataTable.More` zet twee tabellen naast elkaar waar daar plaats voor is

- **Datum:** 1 december 2026
- **Besluit:** met `beside` staan de twee tabellen in een `DataTable.More` naast elkaar vanaf een blok van 34,25rem, en daaronder onder elkaar (#1816).
  - **Naast elkaar** zijn ze even breed, met de middelste stap ertussen, en staat de legenda over de hele breedte onder beide.
  - **De ruimte** in de cellen blijft die van elke tabel, dus de namen van de rijen moeten kort zijn.
  - **De volgorde** blijft die van de broncode, en de ene knop "Toon meer" geldt voor allebei.
  - **Gebruik:** Hoe de wedstrijden verlopen op de themapagina Seizoen.
    Op Cijfers staan de tabellen onder elkaar, zoals eerst.
- **Waarom:** de twee tabellen hebben dezelfde kolommen en horen bij één knop en één legenda.
  De brede kolom is op een breed scherm 558 pixels van binnen.
  Met de rijen "Wij" en "Zij" vraagt de breedste tabel van Seizoen 266 pixels voordat een woord moet breken, gemeten met verzonnen gegevens; cijfers van twee getallen maken haar niet breder.
  Twee even brede kolommen met 16 pixels ertussen vragen dus 548 pixels, en dat is 34,25rem.
  Met de lange namen vroeg ze 298 pixels, en paste het paar niet.
- **Nadeel:** van de breedte waarop Seizoen twee kolommen krijgt tot een scherm van ongeveer 1050 pixels is de brede kolom smaller, en staan de tabellen onder elkaar.
- **Alternatieven:** minder ruimte in de cellen, zoals in `DataTable.Group` (zie _Een tabel die niet past verbergt een kolom en wordt niet krapper_); naast elkaar kolommen achter "Toon meer" verbergen (een brede kaart toont dan minder); `DataTable.Group` (die laat een tabel niet schuiven); `CardColumns` (zet al vanaf 28rem twee kolommen, te smal voor zes kolommen); elke tabel een eigen knop.

## Ook een kolom van een tabel met tekst kan achter "Toon meer"

- **Datum:** 1 december 2026
- **Besluit:** een kolom van `DataTable` met `appearance="text"` kan als `{ more: true, name }` worden gegeven, net als een kolom van een tabel met cijfers (#1819).
  In een `DataTable.More` is ze op een smalle kaart verborgen tot de bezoeker op "Toon meer" drukt.
- **Waarom:** de kaarten per seizoen van Beker en Europa hebben een link in een cel en tekst die moet kunnen afbreken, en dat kan alleen in een tabel met tekst.
  Een tabel die niet past, verbergt een kolom, zoals elke tabel.
- **Alternatieven:** de kolom laten opvouwen onder de rijkop (`fold`; de kaart heeft dan geen "Toon meer"); een link in een cel van een tabel met cijfers (cijfercellen breken niet af, dus "Uitgeschakeld in de achtste finale" maakt de tabel te breed).

## Een tabel houdt een seizoen zelf heel

- **Datum:** 1 december 2026
- **Besluit:** `DataTable` zet elk seizoen, zoals "2025/26", in een tekst van een rijkop of cel op één regel (#1821).
  - Dat geldt ook voor de tweede regel van een rijkop, de woorden erachter en de regel van een opgevouwen kolom.
    De woorden eromheen breken af zoals eerst.
  - Een cel of rijkop met een eigen element, zoals een `Link` die de pagina zelf maakt, zet daar zelf de klasse `hf-data-table-whole` op.
  - Past de tabel dan niet, dan schuift ze in haar eigen vlak.
- **Waarom:** sinds de ruimere cellen (#1782) brak "2025/26" in twee kaarten als "2025/2" en "6".
  In de tabel geldt het voor elke pagina, ook voor een tabel die later komt.
- **Alternatieven:** de klasse per pagina zetten, zoals Seizoen voor seizoen deed (een nieuwe tabel vergeet hem); de hele rijkop op één regel zetten (dan blijven ook "(nu)" en het rugnummer op die regel); de rijkoppen niet meer overal laten afbreken (dan maken lange namen en paden de pagina breder).

## De punt na een legenda hoort bij het laatste item

- **Datum:** 1 december 2026
- **Besluit:** volgt er een zin op een legenda, dan zet `tableLegend(columns, { fullStop: true })` de punt in het laatste item (#1821).
  - Zijn de laatste items verborgen achter "Toon meer", dan staat de punt achter het laatste item dat er nog is.
  - De kaart Per seizoen van een speler gebruikt het.
  - Het tweede argument van `tableLegend` is nu een object met `className` en `fullStop`.
- **Waarom:** de legenda is een eigen blok, zodat haar regels even lang zijn.
  Een punt erachter viel daardoor alleen op de volgende regel.
- **Alternatieven:** een onzichtbaar teken vóór de punt dat niet laat afbreken (dan hangt het van de browser af, en bij verborgen items staat de punt los van het laatste woord); de legenda geen blok meer maken (dan vervallen de even lange regels); de punt weglaten (dan loopt de legenda in de eerste zin over).
- **Later:** sinds 1 december 2026 doen `PlayerFiguresTable` en `TopScorersTable` met doelpunten per wedstrijd dit ook (#1850).
- **Later:** sinds 1 december 2026 staat de punt bij een kolom die pas op een smaller blok achter de knop gaat, achter het laatste item dat er op elke breedte nog is (#1851); zie _Een kolom kan pas op een smaller blok achter "Toon meer" gaan_.
- **Later:** sinds 23 december 2026 eindigt geen legenda meer op een punt; zie _Een legenda eindigt niet op een punt_.

## Het vlak om een tabel schuift alleen opzij

- **Datum:** 1 december 2026
- **Besluit:** het vlak van een tabel (`TableScroll`) schuift nooit omhoog of omlaag (#1843).
  Het heeft `overflow-y: hidden`, en wat erin staat maakt het niet hoger dan de tabel.
- **Waarom:** een vlak dat ook maar 1 pixel omhoog kan schuiven, vangt de veeg die voor de pagina bedoeld is.
  Beide maatregelen samen werken in elke browser en voorkomen dat het terugkomt.
- **Alternatieven:** alleen `overflow-y: hidden` (de pixel blijft, en we kunnen Safari op iOS niet zelf nabootsen); alleen de melding verplaatsen (iets anders kan het later terugbrengen); `touch-action: pan-y` (dan kun je de tabel niet meer opzij vegen); `overscroll-behavior: contain` (houdt de veeg juist in het vlak vast); alleen een schuifvlak maken als de tabel breder is (helpt niet bij een geopende lange tabel, en zonder JavaScript weet de browser dat niet).
- **Keuzes bij het bouwen:**
  - De pixel kwam van de melding na het sorteren (`role="status"`), die onder de tabel stond.
    Ze heeft de klasse `hf-data-table-status` en staat bovenaan in het vlak (`inset-block-start: 0`).
    Ze blijft in het vlak en achter de tabel in de code, dus een schermlezer hoort en vindt haar zoals eerst.
    De melding buiten het vlak zetten was het alternatief; dan verandert de opbouw van elke tabel die sorteert.
    `inset-block-start: 0` voor alles met `hf-visually-hidden` ook: dat raakt elk verborgen element van de site.
  - De CSS schrijft `overflow: auto hidden`, de korte vorm die de lintregels vragen.
  - De verhalen van `DataTable` eisen in een echte browser dat het vlak niet hoger is dan het zelf is en `overflow-y: hidden` heeft.

## Op een smalle kaart staan de jaren van een topscorer onder de naam

- **Datum:** 1 december 2026
- **Besluit:** in `TopScorersTable` met `showYears` vervalt op een plek smaller dan 26rem de kolom Jaren, en staan de jaren onder de naam (#1850).
  Op een bredere plek blijft Jaren een kolom.
- **Waarom:** de naam krijgt zo de ruimte van een hele kolom, en de jaren blijven zichtbaar.
- **Alternatieven:** de jaren achter "Toon meer" (dan zie je ze op een telefoon niet meteen).
- **Keuzes bij het bouwen:**
  - De grens is die waarop de balken van deze tabel al verdwijnen.
    De balken komen niet terug, zodat de naam de ruimte houdt.
  - De jaren staan twee keer in de HTML: in de rijkop en in de kolom.
    Wat niet te zien is, heeft `display: none`.
    Een schermlezer hoort de jaren daardoor één keer, bij de goede speler.

## Een naam in een tabel breekt ook zonder knop alleen bij een spatie of streepje

- **Datum:** 1 december 2026
- **Besluit:** staan alle kolommen van een tabel er, dan breekt een naam in de eerste kolom alleen bij een spatie of een streepje, ook zonder knop (#1850).
  Past de tabel niet, dan schuift ze in haar eigen vlak.
  Een woord dat breder is dan dat vlak, breekt nog.
  - **Een naam** is elke rijkop in `DataTable.More`, met de kop van die kolom, en elke rijkop van een tabel met balk (`hf-bar-table`).
    In een andere tabel is het een rijkop met een link of met de naam van een speler of een land.
  - **Zoals eerst** breken de namen af met kolommen achter de knop, op de afbeelding van een kaart en in de kleine tabellen van `DataTable.Group`.
    Dat geldt ook voor een rijkop met alleen tekst in een tabel zonder "Toon meer".
- **Waarom:** in Safari brak "Europa League" als "Europa Lea-gue" in een brede kaart, en op een telefoon braken achternamen middenin.
  Onderdelen zoals "Doelpuntengemiddelde" zijn geen namen.
  Blijven die heel, dan valt op 320 pixels een kolom van Thuis en uit en van de spelregels uit beeld.
- **Nadeel:** een naam die alleen tekst is in een tabel zonder "Toon meer", breekt op een smal scherm nog middenin.
  Op een breed scherm schuift een tabel die eerst een naam brak, zoals die van de toeschouwers tegen een club.
- **Alternatieven:** elke rijkop heel houden (zie _Waarom_); zachte koppeltekens in lange onderdelen in de site (elke nieuwe lange kop vraagt er dan een); alleen de tabellen met "Toon meer" en de spelerstabellen aanpassen (namen in andere tabellen, zoals bij de cijfers van de fans, breken dan nog).
- **Later:** sinds 6 december 2026 breekt een naam ook daar, waar hij zoals eerst afbreekt, zonder koppelteken; zie _Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst_ (#1960).
  Andere rijkoppen houden hun koppeltekens.
- **Later:** sinds 14 december 2026 breekt een naam op de afbeelding van een kaart met een uitgeklapte tabel niet meer middenin (#1852).
  Zie _De afbeelding van een kaart met een uitgeklapte tabel wordt zo breed als de tabel nodig heeft_.
- **Later:** sinds 16 december 2026 geldt dat voor de afbeelding van elke kaart met een tabel (#2167); zie _Op de afbeelding van een kaart breekt geen naam middenin_.

## `FormChart` krijgt de punten voor winst als eigenschap

- **Datum:** 1 december 2026
- **Besluit:** `FormChart` heeft de eigenschap `pointsPerWin`, 2 of 3, met 3 als standaard (#1833).
  - De balk van een overwinning, de schaal (0, 1 en 2 of 3), de lijn, de zin eronder en de sleutel volgen haar.
  - `pointsOf` en `averagesOf` nemen hetzelfde getal, zodat een tabel naast de grafiek dezelfde punten geeft.
  - `FormTimeline` telt 3: hij staat over meer seizoenen.
- **Waarom:** tot en met 1994/95 gaf een overwinning 2 punten (zie _Een kaart over één seizoen telt de punten zoals dat seizoen ze telde_ in `site.md`).
  Het designsysteem kent geen seizoenen, dus de pagina kiest.
- **Alternatieven:** een eigenschap `season` (dan moet het designsysteem de regel kennen); alleen de schaal aanpassen (de lijn en de sleutel tellen dan nog 3).

## Een kort kerngetal wordt alleen kleiner in een kaart die te smal is

- **Datum:** 1 december 2026
- **Besluit:** een getal in `KeyFigures` staat altijd op één regel, en een getal van vier tekens of minder wordt alleen kleiner waar zijn kaart er te smal voor is (#1832).
  - Het component geeft zo'n getal zijn breedte in em mee (`--hf-key-figure-width`), opgeteld uit de breedte van elk teken in de koppenletter.
    De lettergrootte is de kleinste van het token en de breedte van de kaart gedeeld door dat getal.
    Ze staat in `--hf-key-figure-short-font-size`: een token bij de lettergroottes, dat `key-figures.css` per getal opnieuw zet.
  - Een teken dat niet in de lijst staat, telt als een hele em, zodat het getal ook dan past.
  - Elke kaart is nu een container, niet alleen de kaart met een lang getal.
  - Een getal van vijf tekens of meer houdt zijn eigen regel: het krimpt mee met een vast deel van de breedte van de kaart.
  - Een bezoeker die de letterafstand groter zet (WCAG 1.4.12) ziet een kort getal dat zijn kaart vult tot ongeveer 7 pixels buiten die kaart steken, in de ruimte ernaast.
    De breedte kent die afstand niet, en er valt niets weg.
- **Waarom:** een getal over twee regels leest als twee getallen, en op een breed scherm is er ruimte genoeg.
  "115" is 1,92 em breed en "+240" 2,54 em, en CSS kan de breedte van een tekst niet opvragen.
  Met de breedte erbij blijft een getal dat past zo groot als eerst.
  Op een telefoon van 320 pixels gaat "+240" van 52 naar 37 pixels en "17–6" naar 38.
- **Alternatieven:** kleinere letters op elke breedte (het getal valt dan overal minder op); alleen het afbreken verbieden (een getal kan dan buiten zijn kaart steken); een vast deel van de kaart per aantal tekens, zoals bij lange getallen (dan krimpt "1,48" ook waar het past, omdat het smaller is dan "+240"); meten met JavaScript (de pagina toont het getal dan eerst te groot, en zonder JavaScript werkt het niet).

## Vier kerngetallen staan onder elkaar in een kolom die te smal is voor twee

- **Datum:** 1 december 2026
- **Besluit:** in een kolom smaller dan 14 rem staan vier kerngetallen in `KeyFigures` een per rij, in plaats van twee aan twee (#1832).
  - De grens is de breedte van de lijst zelf, in rem, dus ze volgt de tekstgrootte van de browser.
  - Op een telefoon van 320 pixels is de lijst 18 rem breed, dus bij gewone tekst verandert er niets.
    Met de tekst op 200% is ze 8 tot 12 rem breed, en dan staan de kaarten onder elkaar.
- **Waarom:** twee kaarten naast elkaar hebben bij grote tekst geen ruimte voor hun getal: de binnenruimte neemt dan het grootste deel van de kaart.
  Een kort getal werd daar 12 tot 18 pixels, kleiner dan bij gewone tekst.
  Onder elkaar is het 75 tot 104 pixels, groter dan bij gewone tekst.
  Het volgt de lat van #1786: eerst afbreken, dan onder elkaar zetten, en niets verbergen.
- **Alternatieven:** de getallen kleiner laten worden zonder ondergrens (ze lezen dan niet meer); een ondergrens voor de letters (het getal valt dan buiten zijn kaart); ook twee of drie kerngetallen onder elkaar zetten (die lopen bij grote tekst al door naar een eigen regel).

## `BarChart.Trend` kan een tweede lijn gestippeld tekenen, en `FormChart` het seizoen ervoor

- **Datum:** 1 december 2026
- **Besluit:** `BarChart.Trend` heeft de optie `compare`: een tweede reeks op dezelfde plekken en dezelfde schaal, gestippeld in zand zoals `apart`, onder de lijn en zonder aan `values` te sluiten (#1826).
  De tooltip wijst ook de plekken aan waar alleen deze reeks een waarde heeft, en `labels` geeft de tekst van beide.
  - **`FormChart`** krijgt `previous` (de naam, de uitslagen en de competitie als die anders is) en `season`.
    De stippellijn is hetzelfde gemiddelde, geteld met `pointsPerWin`, de grafiek heeft plekken voor het langste van de twee seizoenen, en de sleutel zegt "Stippellijn 2025/26." of "Stippellijn 1992/93 (Eerste divisie).".
    De tooltip geeft beide gemiddelden met hun seizoen: "2026/27: **1,8**, 2025/26: 1,4".
- **Waarom:** `apart` is een stuk van dezelfde lijn dat aansluit op de plekken ervoor en erna, en dat past niet bij een seizoen dat verder doorloopt of eerder stopt.
  Eén `Trend` houdt één tooltip en één schaal.
  De streepjes verschillen in vorm van de lijn, dus kleur is niet het enige teken (1.4.1), en de zand-kleur is dezelfde die op Historie al staat.
- **Alternatieven:** `apart` voor het hele seizoen ervoor (het sluit aan op de lijn en trekt stukken mee als het seizoen ervoor langer of korter is); een tweede `BarChart.Trend` (twee tooltips die elk één lijn kennen, en de eerdere afwijzing "dubbele schaal en dubbel werk" blijft staan).

## Een cel van `DataTable` kan woorden voor een schermlezer hebben

- **Datum:** 1 december 2026
- **Besluit:** een cel van een tabel met getallen kan de eigenschap `spoken` hebben: de woorden die een schermlezer zegt in plaats van de tekst (#1826).
  De tekst blijft voor het oog en is voor een schermlezer verborgen.
  De cel sorteert nog op zijn `sortValue`.
- **Waarom:** een streepje voor een ronde zonder wedstrijd zegt een schermlezer niets, en een voetnoot per streepje zet een sterretje in elke cel.
- **Alternatieven:** een `footnote` per cel (een sterretje bij elk streepje); een zin onder de tabel alleen (de cel zelf blijft stil).

## Een kolom kan pas op een smaller blok achter "Toon meer" gaan

- **Datum:** 1 december 2026
- **Besluit:** een kolom van `DataTable` kan `more: 'narrow'` of `more: 'narrowest'` hebben, naast `more: true` (#1851).
  `true` gaat achter "Toon meer" onder 25rem, `'narrow'` onder 21rem en `'narrowest'` onder 18rem.
  Een tabel die te breed is, verliest zo een kolom per keer, en niet meer dan nodig.
  - **De legenda** volgt: een item krijgt dezelfde klasse als zijn kolom (`hf-more-narrow`, `hf-more-narrowest`).
    De punt van `tableLegend(…, { fullStop: true })` staat bij elke stap achter het laatste item dat er nog is, in een eigen element per stap (`hf-table-legend-stop-1`, `-2` en `-3`).
    Zonder zulke kolommen blijft het zoals het was, met `hf-table-legend-stop-closed`.
  - **Het type** `MoreColumn` is `boolean | 'narrow' | 'narrowest'`; `TableColumn.more` en `DataTableColumn.more` hebben het.
    `DataTableTextColumn.more`, `RecordTable` en `PlayerFiguresTable` blijven `true` of niets.
  - **Een rij tussen twee periodes** (`gap`) had lege cellen die bleven staan als hun kolom achter de knop ging, en elk telde de ruimte van een kolom mee.
    Ze krijgen nu de klasse van hun kolom, ook bij `more: true`; dat maakte de tabel Per seizoen van een speler met een onderbreking al breder dan nodig.
- **Waarom:** een kaart van een telefoon is 15,9 tot 20,3rem breed, en één grens voor alle kolommen verbergt of te veel of te weinig.
  De kaart Per seizoen van een speler heeft er twee nodig: een doelman past zonder rood op 322 pixels, zonder de minuten op 250 en zonder geel op 214, en een veldspeler zonder de kolommen achter de knop op 276 en zonder minuten op 204 (gemeten op de 343 pagina's met een tabel in de kopie van acceptatie van 25 november).
  De grenzen liggen een stap boven die breedtes, zodat een ander lettertype of een iets langer getal de tabel niet weer laat schuiven.
- **Alternatieven:** kolommen met een eigen breedte (`more: '21rem'`): een container query kan geen waarde van een eigenschap lezen, dus elke breedte vraagt een regel in de CSS; één grens voor alle kolommen (op een telefoon van 360 pixels verliest een veldspeler dan de minuten terwijl ze passen); de tabel op een telefoon laten schuiven (cijfers vallen dan buiten beeld).
- **Nadeel:** een kolom met een stap heeft de knop alleen als de tabel ook een kolom met `more: true` heeft; zonder zo'n kolom is er geen `DataTable.More`, en zou de knop er al staan waar nog niets verborgen is.
- **Later:** kolommen gaan alleen op het scherm achter de knop (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.
- **Later:** sinds 23 december 2026 heeft de legenda geen punt meer, dus de punt per stap vervalt; zie _Een legenda eindigt niet op een punt_.

## `BarChart` kan twee staven naast elkaar op een plek zetten, op één schaal

- **Datum:** 2 december 2026
- **Besluit:** een plek van `BarChart` is een staaf, een paar van twee staven of `null` (#1871).
  De eerste staaf van een paar staat links, de tweede rechts, en ze delen `max`, de lijnen en de grond met de rest van de grafiek.
  - **De vorm:** `bars` neemt `BarChartBar`, `BarChartPair` (een tuple van twee) of `null`.
    Een grafiek zonder paren geeft dezelfde uitvoer als voorheen.
  - **De maten:** een staaf is hoogstens 1,875rem breed, tussen de twee staat 3px en het paar staat in het midden van zijn plek.
    Op een smalle grafiek nemen de staven wat de plek overlaat, met 5px aan elke kant van het paar, en op een brede groeien ze niet verder.
    Op een grafiek van 254 pixels zijn ze 19 pixels breed.
    De waarde boven een staaf is 0,65em, op een brede grafiek 0,7em (10,4 en 11,2 pixels bij een tekst van 16 pixels, en ze groeien mee met de tekst), op één regel en in het midden van de staaf, ook als de waarde breder is dan de staaf.
    Twee waarden van drie cijfers in één paar staan op die breedte 2 pixels van elkaar.
  - **De tekst onder een plek** kan een korte en een lange vorm hebben (`{ long, short }` bij `axis.labelOf` en bij `text` van `axis.labels`).
    De korte, zoals "4+", staat op een smalle grafiek; vanaf 24rem, de breedte van de getallen opzij, staat de lange: "4 of meer".
    Een optioneel getal past op zijn lange tekst.
  - **De sleutel** is `BarChart.Swatch`, een vierkantje in de kleur van een staaf, met de `tone` van die staaf.
    Hij heeft de hoeken en de ruimte van `DonutChart.Swatch`.
  - **De indeling** is `BarChart.WithTable`, met vier kinderen in de volgorde van lezen: de legenda, de `BarChart`, de zin en de tabel.
    Vanaf 40rem staan de legenda en de grafiek links (de grafiek 26rem breed), de tabel rechts ernaast en de zin onder beide; daaronder staan ze onder elkaar.
    Het onderdeel kijkt naar de breedte van de plek waar het staat, niet naar die van het scherm.
- **Waarom:** het uiterlijk is dat van `BarChart`: de grond, het streepje boven elke plek, het stompje bij 0 en de waarden boven de staven.
  Een eigen onderdeel zou dat nog eens bouwen.
  Alleen op één schaal zie je per aantal welke van de twee hoger is.
  De breedte van een staaf volgt de plek en niet het scherm, zoals de rest van de grafiek.
  De kleuren zijn de tonen van `BarChart`, `plain` en `negative`, effen en op 70%: op de kaart haalt groen 3,39:1 in licht en 4,81:1 in donker, en rood 4,22:1 in licht en 4,43:1 in donker.
- **Alternatieven:** een nieuw onderdeel voor gegroepeerde staven; twee losse grafieken op één schaal, waarop per aantal niet te vergelijken is; een eigen schaal per reeks; de indeling met een eigen element per deel (`BarChart.WithTable.Legend` en zo), wat de pagina meer werk geeft voor dezelfde volgorde.
- **Nadeel:** `BarChart.WithTable` leest de plek van zijn kinderen, dus een vijfde kind of een andere volgorde zet het raster in de war.
  Een kop van `DataTable` kan nog geen sleutel hebben; de kaart die dit gebruikt (#1823) lost dat op.
- **Buiten dit besluit:** een patroon naast de kleur (#1875) en de meting van de kleuren in licht en donker (#1874).
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: een verlies neemt in donker 75% van zijn kleur, zodat het ook op de warme kaart 3:1 haalt (3,17:1).

## `BarChart` kan vlakken met namen over de plekken leggen, zoals de periodes van de hoofdtrainers

- **Datum:** 2 december 2026
- **Besluit:** `BarChart` krijgt `slices`: stukken van de plot met een eigen tint en een naam (#1872).
  Het onderdeel weet niets van trainers; de pagina geeft de vlakken, de namen en de rij van elke naam.
  - **De vorm:** een vlak heeft `from` en `to` in plekken vanaf de beginzijde met decimalen (1,25 is een kwart in de tweede plek), een `name`, `apart` voor een vlak dat anders is dan de rest (een interim-trainer) en `places`: waar de naam staat op elke breedtestap, als `{ row, end? }` of `null` voor een naam die wegblijft.
    Een vlak dat buiten de grafiek valt of geen lengte heeft, wordt niet getekend; een vlak dat erover steekt, houdt op bij de rand.
    Zonder vlakken is de uitvoer gelijk aan die van voorheen.
  - **De ligging:** de vlakken staan in de plot, van de grond tot boven de naamzone, en onder alles wat erin staat.
    De lijn van `BarChart.Trend` loopt eroverheen, en een stuk ervan onder de grond blijft buiten de vlakken.
    `dividers` blijft zoals het was.
  - **De tinten:** om en om twee lichte blauwtinten, een vlak `apart` is zand en telt niet mee in het om en om.
    Het zijn drie tokens: `--hf-colour-background-chart-slice`, `-alternate` en `-apart` (licht: blauw 50, blauw 100 en zand 100; donker: blauw 800, een stap richting blauw 600 en zand 700).
    Het ontwerp heeft in donker `#0a3a7e` voor de tweede tint; de menging is `#093b7c`, omdat het kleurenstelsel geen stap op die plek heeft en een nieuwe stap voor één tint te veel is.
    De namen in de koppenkleur halen 8,49:1 of meer op alle drie, en de haarlijn 3,45:1 of meer, in licht en donker.
  - **De haarlijnen:** 1 pixel in de grafische lijnkleur van de kaart (staalblauw), bij elke wisseling van de bovenkant van de naamzone tot de grond, behalve aan het begin van de plot.
    Een vlak van een paar dagen wordt niet breder gemaakt dan het is: op een telefoon is het ongeveer 1 pixel en de haarlijnen laten het zien.
    Geen stippellijnen.
  - **De naamzone:** boven de plot, onderdeel van de grafiek, met de rijen van de breedtestap en 0,875rem ruimte tussen de laatste rij en de plot.
    Een naam begint 3 pixels na het begin van zijn vlak, is niet vet, heeft de koppenkleur en cursief als het vlak `apart` is.
    Een naam heeft een rand in de kleur van de kaart, zodat een haarlijn er niet doorheen loopt.
    Die rand is een `text-shadow` rondom en geen `-webkit-text-stroke`, omdat axe een lijn om de tekst als de kleur van de tekst leest en dan 1,13:1 meldt.
    Een naam met `end` eindigt aan de rechterrand van de plot in plaats van aan zijn vlak te beginnen.
  - **De breedtestappen** (`barChartSliceSteps`, een container query op de grafiek zelf): smal, onder 32rem: vijf rijen en namen van 10,5 pixels, zoals een telefoon van 320 pixels (grafiek van 254 pixels).
    Middel, vanaf 32rem: vijf rijen en namen van 12 pixels, zoals een tablet.
    Breed, vanaf 56rem: vier rijen en namen van 12 pixels, zoals een kaart over een bureaublad.
    De rijen zijn 1rem hoog, en 0,90625rem op de smalle stap; de naamzone is 5 × 0,90625 + 0,875 = 5,41rem, 5 × 1 + 0,875 = 5,875rem en 4 × 1 + 0,875 = 4,875rem.
  - **Het onderdeel meet niets:** de pagina rekent de rijen uit met de echte letterbreedtes, voor de kleinste breedte van elke stap.
    Een naam die in een rij past op de kleinste breedte van zijn stap, past op elke grotere breedte, omdat een naam even breed blijft en de vlakken alleen groeien.
  - **Beeld:** de vlakken en de namen zijn verborgen voor een schermlezer en nemen geen focus.
    De pagina geeft de periodes als tekst.
- **Waarom:** de vlakken hebben de plekken en de schaal van de grafiek nodig, en `BarChart` heeft al lijnen tussen plekken (`dividers`).
  Een band eronder hangt los van de lijn en heeft op een telefoon geen plek voor de namen.
  De gegevens veranderen niet per bezoeker, dus de pagina kan de rijen op de server vastleggen met de echte lettermaten.
  Meten in de browser flikkert en werkt niet zonder JavaScript.
  Twee breedtestappen waren in het ontwerp getekend (telefoon en breed).
  Er is een derde bij gekomen, omdat de rijen voor een stap kloppen op zijn kleinste breedte: met één brede stap vanaf 32rem zou een kaart over een bureaublad moeten rekenen alsof hij 32rem breed was, en de meeste namen vallen dan weg.
- **Alternatieven:** een omhullend onderdeel dat de plekken opnieuw uitrekent; een aparte band onder de grafiek, met of zonder lijst eronder; stippellijnen in plaats van haarlijnen en tinten; de browser de namen laten meten; twee stappen met één grens, op 40rem.
- **Nadeel:** de pagina moet de rijen per stap uitrekenen en meegeven, drie sets in plaats van één.
  Een naam die in geen enkele stap een rij heeft, staat er niet, en de pagina moet dan de tekst erbij geven.
- **Buiten dit besluit:** een tooltip met de trainer van een seizoen, en het uitrekenen van de vlakken uit de periodes (#1825).
- **Later:** sinds 13 december 2026 zijn er zeven breedtestappen in plaats van drie (#2029); zie _De namen van de vlakken in `BarChart` hebben zeven breedtestappen_.
  De vormen `from`, `to`, `apart`, `places` en de tinten blijven.

## `ShowAll` kan alleen op een smal blok verbergen, en `PlayerList` kan drie kolommen hebben

- **Datum:** 2 december 2026
- **Besluit:** `ShowAll` heeft `narrow`, en kent ook een `PlayerList` (#1825).
  Een `PlayerList` heeft `columns={3}`.
  - **`narrow`:** het blok is een container (`hf-show-all`), en de regels na de eerste `shown` zijn alleen verborgen, en de knop is alleen te zien, in een blok van minder dan 32rem.
    In een breder blok staan alle regels er en is er geen knop.
    De regel staat nog steeds in de `style` van het blok, onder `@media (scripting: enabled)`, nu met een `@container` eromheen.
    Zonder `narrow` doet het blok wat het deed.
  - **`PlayerList`:** `ShowAll` verbergt ook `.hf-player-list > li`.
    `columns={3}` zet de lijst vanaf 48rem van de lijst zelf in drie kolommen, waar twee kolommen vanaf 32rem blijft gelden, en een smal blok heeft er één.
- **Waarom:** het lijstje met hoofdtrainers van Seizoen voor seizoen heeft op een telefoon vijf regels en een knop nodig, en op een brede kaart in drie kolommen alle 18.
  Een knop die op een brede kaart niets verbergt, is geen knop.
  Drie kolommen zijn 18 regels in zes rijen, waar twee kolommen er negen hebben.
- **Alternatieven:** twee lijsten, een voor een telefoon en een voor een brede kaart (de tekst staat dan twee keer in de pagina, en een schermlezer hoort hem twee keer); een `DataTable` met een rij per hoofdtrainer (het lijstje is geen tabel, en er is geen kolom om op te sorteren); altijd alle 18 regels tonen (op een telefoon is dat een lange lijst onder een grafiek).
- **Later:** zie _`ShowAll` toont de eerste regels van een tabel of lijst, met een knop voor de rest_ (26 november 2026): wat daar staat, blijft gelden zonder `narrow`.
- **Later:** zie _`ShowAll` kent ook een `List` met lijnen, alleen als direct kind_ (14 december 2026, #2099).
- **Later:** zie _Op papier staan uitklappers en ingekorte lijsten open_ (14 december 2026, #2110): de `style` geldt alleen voor het scherm (`@media screen and (scripting: enabled)`).

## De kop van een kolom van DataTable kan een marker hebben, en zo'n tabel houdt zijn kopjes heel

- **Datum:** 2 december 2026
- **Besluit:** een kolom van `DataTable` kan een `marker` hebben (`DataTableColumn.marker`), zoals een rij die al had.
  - **Wat het doet:** de marker staat voor de woorden van de kop, bijvoorbeeld het vierkantje van `BarChart.Swatch`, zodat de kolommen van de tabel dezelfde sleutel hebben als de staven van de grafiek ernaast (#1823).
  - **Voor een schermlezer:** de marker is een versiering en verborgen voor een schermlezer, dus de kop blijft de `name` zeggen.
  - **De kopjes blijven heel:** een tabel met een marker in een kop krijgt de klasse `hf-data-table-keyed`.
    Zijn eerste kolom breekt dan alleen tussen woorden, zoals een naam, en een tabel die niet past schuift in zijn eigen vlak.
    In het plaatje van een kaart en bij kolommen achter "Toon meer" breekt hij nog steeds overal, zoals elke tabel.
- **Waarom:** het issue vroeg dezelfde vierkantjes in de kopjes Gemaakt en Gekregen als in de legenda, en dat is de kleinste wijziging: de rij had al een `marker`, en de kop gebruikt dezelfde naam.
  Zonder de klasse brak "Doelpunten" op een kaart van 288 pixels in stukjes van drie letters, omdat de kopjes met hun vierkantje samen 309 pixels vragen.
  Een sleutel van een grafiek die in letters uiteenvalt, leest slechter dan een tabel die een klein stuk schuift.
- **Nadeel:** op 320 pixels schuift de tabel van Doelpunten in een wedstrijd een klein stuk.
  Een kleiner vierkantje scheelt ongeveer 8 pixels en lost dat niet op.
- **Alternatieven:** het vierkantje in de naam van de kolom zetten (een schermlezer leest het dan voor); een tabel zonder vierkantjes, met alleen de legenda erboven; de kolomkopjes laten afbreken, zoals elke tabel.
- **Later:** sinds 7 december 2026 heten de kopjes Voor en Tegen (#1998); de marker blijft.

## Een staaf van `BarChart` kan gearceerd zijn, voor een getal dat minder zeker is

- **Datum:** 2 december 2026
- **Besluit:** `BarChartBar` heeft `hatched` (#1895).
  Een gearceerde staaf heeft schuine strepen in de kleur van de staaf, met het vlak van de kaart ertussen, in plaats van een effen vlak.
  - **Het uiterlijk:** de staaf heeft dezelfde hoogte, breedte en kleur als een gewone en een hele rand van 1px in die kleur.
    De strepen lopen onder 45 graden, zijn 2px breed en staan 2px uit elkaar, zodat een staaf van 6 pixels er nog een paar toont.
    De kleur is een deel van de kleur van de toon, op dezelfde sterkte als een gewone staaf: de strepen halen dus op de kaart dezelfde 3:1 als een gewone staaf (groen 3,39:1 in licht en 4,81:1 in donker).
    Er komt geen nieuwe kleur en geen nieuwe token.
  - **Wat het zegt:** het onderdeel weet alleen dat de staaf anders is.
    De pagina zegt in woorden naast de grafiek waarvoor het patroon staat, zoals "een seizoen waarvan de selectie waarschijnlijk niet compleet is".
    De grafiek blijft verborgen voor een schermlezer, dus de pagina geeft de getallen en die uitleg als tekst.
  - **De rest:** de tooltip, het label boven de staaf, `BarChart.Trend`, de staaf met waarde 0 en een staaf in een paar werken als bij een gewone staaf.
    Een grafiek zonder gearceerde staven geeft dezelfde uitvoer als voorheen.
  - **Geforceerde kleuren:** de strepen en de rand zijn `CanvasText` en het vlak ertussen blijft leeg.
- **Waarom:** een grafiek moet zonder kleur te lezen zijn (#1873), en bij 12 van de 37 seizoenen is de selectie waarschijnlijk niet compleet (#1896).
  Een patroon zegt "minder zeker" zonder dat de staaf van kleur verandert, en het werkt voor wie kleuren niet uit elkaar houdt.
  Het vlak tussen de strepen is doorzichtig, zodat het de kaart is waarop de grafiek staat, ook een zachte of warme.
- **Alternatieven:** een lichtere tint van de staaf (kleur alleen is geen goed teken); een gestippelde rand om een leeg vlak (de staaf lijkt dan weg te vallen op een telefoon); een eigenschap op de hele grafiek in plaats van op één staaf (een grafiek wil er een paar hebben, naast gewone staven).
- **Nadeel:** een hulplijn achter de grafiek is te zien tussen de strepen, omdat het vlak doorzichtig is.
- **Buiten dit besluit:** een patroon voor `negative` naast de kleur (#1875), een patroon voor de lijn van `BarChart.Trend` (die heeft zijn eigen gestippelde stuk), en de kaart die het gebruikt (#1896).

## Een staafje van de BarChart kan een tooltip hebben

- **Datum:** 2 december 2026
- **Besluit:** een staafje van de `BarChart` krijgt de optie `tooltip` (#1896).
  Heeft een staafje er een, dan krijgt de grafiek dezelfde aanwijzer als een `BarChart.Trend` met `labels`: een muis of pen toont de tooltip van het dichtstbijzijnde staafje, bovenop dat staafje, en een vinger met een tik.
  Een staafje van een paar heeft geen tooltip.
- **Waarom:** de kaart Herkomst door de jaren heeft een tooltip per seizoen, met het seizoen en het aandeel, en geen lijn.
  De aanwijzer van de lijn (`TrendPointer`) doet al wat nodig is, dus er komt geen nieuw onderdeel bij.
- **Alternatieven:** een `BarChart.Trend` over de staafjes alleen voor de tooltip (dan staat er een lijn die niets toevoegt); geen tooltip (de zin en de tabel geven de getallen al als tekst).

## `TopScorersTable` kan een tweede kolom met cijfers hebben, en heeft dan geen balk en geen vette kolom

- **Datum:** 2 december 2026
- **Besluit:** `TopScorersTable` heeft `secondFigure`: een tweede kolom met cijfers na de eerste, uit `tableColumns`, met het getal `second` van elke rij (#1893).
  De kaart Kaarten op Speeltijd gebruikt hem voor geel en rood.
  - **Geen balk en geen vette kolom:** de pagina zet de plekken in de volgorde van beide samen, zoals de gele en de rode kaarten.
    Geen van de twee kolommen is dan de volgorde, dus geen van de twee is vet en geen heeft een balk.
    Een balk bij Geel zou korter zijn bij een speler die hoger staat.
  - **Kop en legenda:** elke kolom heeft het pictogram en het woord van zijn `TableColumn`, voor een schermlezer in de kop en voor het oog in de legenda onder de tabel.
    Kleur is zo nooit het enige teken.
  - **Een rij:** spelers die een rij delen, hebben in beide kolommen hetzelfde getal.
    De pagina zet spelers met een andere verdeling op dezelfde plek in een eigen rij.
  - Zonder `secondFigure` is de tabel zoals hij was: één vette kolom met balken.
- **Waarom:** het issue vroeg één tabel voor de lijsten, zonder nieuw onderdeel, en een tweede kolom is de kleinste wijziging.
- **Alternatieven:** een nieuw onderdeel voor de kaarten (twee tabellen die hetzelfde doen); `DataTable` met plekken (een andere look dan de lijsten ernaast); de balk bij het totaal houden (het totaal staat niet in de tabel, dus de balk zou een getal tonen dat je niet ziet).
  **Later:** zie _`TopScorersTable` kan een derde kolom met cijfers hebben, en dat is de vette kolom_ (21 december 2026): met `thirdFigure` is de laatste kolom het totaal waarop de plekken staan, en is die vet.
  **Later:** zie _`TopScorersTable` heeft `plain` voor een lijst waarin een lager getal beter is_ (21 december 2026): ook één kolom kan zonder balk en zonder vet.

## Een keuzerondje kan een eigen hulptekst hebben, en dan staan de keuzes onder elkaar

- **Datum:** 3 december 2026
- **Besluit:** een keuze van `RadioGroup` kan een eigen `hint` hebben (#1930).
  - De hint staat onder het label van die keuze, buiten het label, en hoort bij het keuzerondje met `aria-describedby`.
    De naam van het keuzerondje blijft het label.
  - Heeft een keuze een hint, dan staan de keuzes onder elkaar, zodat elke hint bij zijn keuze blijft.
  - Zonder hint per keuze is de groep zoals hij was.
- **Waarom:** Beheer vraagt wat er met een rugnummer is gebeurd, en alleen de keuze "Het nummer was vanaf het begin fout" verandert opgeslagen opstellingen.
  Het aantal hoort bij die keuze, niet bij de hele groep.
- **Alternatieven:** het aantal in de hint van de groep; dan leest een schermlezer het bij beide keuzes.
  Of een eigen groep keuzerondjes in Beheer; dan zijn er twee groepen die hetzelfde doen.

## De rij van de gespeelde score zegt "uitslag" alleen voor een schermlezer

- **Datum:** 4 december 2026
- **Besluit:** in de lijst "Meest voorspelde eindstanden" van `PredictionCrowd` staat het woord "(uitslag)" niet meer zichtbaar achter de gespeelde score (#1946).
  Het staat er nog wel voor een schermlezer (`hf-visually-hidden`), die "1–3 (uitslag), 0" hoort.
  Zichtbaar is de rij gemarkeerd met de band en de vette score.
  De regel met winst, gelijk en verlies houdt "(uitslag)" zichtbaar.
- **Waarom:** de naam van een rij in `BarList` heeft een smalle kolom, en "(uitslag)" ging daar op een tweede regel, op een telefoon en op een bureaublad.
  Daardoor werd de gemarkeerde rij hoger dan de andere.
  De vette score is een teken dat geen kleur is, dus kleur blijft niet het enige teken.
- **Alternatieven:** het woord zichtbaar houden (de rij breekt); een bredere kolom voor de naam (de staven worden korter in elke `BarList`); het woord helemaal weglaten (een schermlezer hoort dan niet welke rij de uitslag is).

## `OutcomeBar` wordt `SplitBar`, een balk in delen die zijn getallen kan tonen

- **Datum:** 4 december 2026
- **Besluit:** `OutcomeBar` is vervangen door het algemene onderdeel `SplitBar`: een lijst van delen, elk met een aantal en een toon (#1880).
  Alles wat `OutcomeBar` gebruikte, gebruikt nu `SplitBar`: `OutcomeLine`, `PredictionCrowd`, de kaart met de uitslagen van een speler en de onderlinge uitslagen in de Voorbeschouwing.
  - **Tonen:** de tonen van een grafiek (`positive`, `neutral` en `negative`, uit `chart.css`) en vier voor hoe een speler speelde: `whole`, `substituted`, `came-on` en `sent-off`.
    Die vier zijn één blauw, het sterkst voor de meeste speeltijd, en het rood van een rode kaart.
    Ze hebben eigen rol-tokens: `--hf-colour-appearance-whole` (blauw 900 in licht, 100 in donker), `-substituted` (700 en 300), `-came-on` (500 en 400) en `-sent-off`, dat `--hf-colour-card-red` is.
    Er is geen nieuwe stap in de reeksen.
  - **Met getallen** (`numbers`): elk deel toont zijn aantal, vet en in de kleine tekst, en heeft de volle kleur van zijn toon.
    Het getal heeft `--hf-colour-text-on-part` (wit in licht, blauw 950 in donker) en haalt 4,5:1 op elk deel; op de mengkleur van 70% haalde wit in licht maar 3,4:1 tot 4,4:1.
    De balk is dan dikker dan de dikke balk: de regel van de kleine tekst en een beetje ruimte erboven en eronder.
    Een deel is minstens zo breed als zijn getal en wat ruimte aan beide kanten, dus de balk geeft de verhouding niet altijd precies weer.
  - **Zonder getallen** is de balk zoals `OutcomeBar` was: de sterkte van de toon (70% of 80%) en geen kleinste breedte.
  - **Legenda:** `SplitBar.Legend` zet onder de balk een vlakje in de volle kleur en een woord voor elk deel dat er is.
    De balk en de legenda zijn versiering en verborgen voor een schermlezer; de pagina zegt de aantallen in een zin.
  - **Geforceerde kleuren:** elk deel wordt `CanvasText`, en het getal `Canvas`.
- **Waarom:** Hoe hij speelde heeft vier delen en eigen kleuren nodig, en een balk met getallen is in één blik te lezen.
  Eén onderdeel houdt de balken van de site gelijk.
  De afwijking van de verhouding is gemeten op de kopie van acceptatie van 25 november 2026: de gemiddelde speler klopt precies, en alleen een lange loopbaan met bijna alleen hele wedstrijden en een paar kleine delen wijkt veel af.
  Het blauw van Ingevallen blijft blauw 500 in licht: blauw 400 haalt maar 2,7:1 op het zachte vlak.
- **Alternatieven:** een eigen onderdeel naast `OutcomeBar`; meer props op `OutcomeBar`; de namen `StackedBar` en `PartsBar`; blauw voor een start en zand voor invallen (zand lijkt op het grijs van gelijk in de kaart erboven); de getallen alleen in de zin.
- **Later:** sinds 23 december 2026 heeft `-sent-off` in donker een eigen waarde, rood 400 (#2470); zie _De rode kaart is in donker donkerrood, en "rood" vervalt_.
- **Later:** in licht zijn de drie blauwen lichter en heeft Ingevallen een donker getal (_De delen van een speler zijn in licht een tint lichter, en Ingevallen heeft een donker getal_, 23 december 2026).

## Namen met een komma ertussen houden de komma bij de naam ervoor, met `JoinedNames`

- **Datum:** 5 december 2026
- **Besluit:** spelers die een plek delen, staan in één regel met een komma tussen de namen, en die komma blijft bij de naam ervoor (#1861).
  `JoinedNames` zet elke naam behalve de laatste met zijn komma in een `span` met `white-space: nowrap`, en de spatie erna buiten die `span`.
  De naam zelf krijgt `white-space: normal` terug, dus een lange naam breekt nog op een spatie.
  `TopScorersTable` en de drie plekken in de site die namen zo aan elkaar zetten, gebruiken het.
- **Waarom:** een naam met een link is een blok in de regel (`inline-block` in `player-name.css`), en de regel kon breken vóór de komma die erop volgde.
  Een regel begon dan met een komma.
- **Alternatieven:** een woordverbinder (U+2060) voor de komma, waarvan niet zeker is dat elke browser hem naast een blok in de regel volgt; de komma in de link zetten, waardoor hij onderstreept wordt en in de naam van de link komt.

## Een rij met tekst in `DataTable` kan haar link een verborgen begin geven

- **Datum:** 5 december 2026
- **Besluit:** een rij van een tabel met tekst heeft de optie `linkPrefix`: verborgen tekst vóór de kop in de link, voor een schermlezer (#1861).
  Clubtopscorer per seizoen geeft "Doelpunten van" mee: een schermlezer hoort "Doelpunten van 2024/25", en op het scherm staat "2024/25".
  De tekst staat in een `span` met `hf-visually-hidden`, met de spatie erin, zoals in `Winner` en `NewsItem`.
- **Waarom:** een link die alleen "2024/25" heet, zegt niet waar hij heen gaat.
  De naam van de link bevat de tekst die je ziet, dus wie met spraak bedient, kan "2024/25" zeggen.
- **Alternatieven:** `aria-label` op de link (vertaalhulpen slaan die over, en het project gebruikt verborgen tekst); de zichtbare kop "Doelpunten 2024/25" (de kolom wordt breder op een telefoon).

## Een cijfer geef je met zeven knoppen van 3 tot 9 en een knop +½

- **Datum:** 5 december 2026
- **Besluit:** de `RatingScale` (#1956) heeft zeven keuzerondjes voor de hele cijfers 3 tot en met 9 en een selectievakje "+½", getekend als een pil met ronde einden.
  Het cijfer is het hele cijfer, plus een half punt als +½ aan staat, dus van 3 tot 9½.
  - Het halve punt is altijd het teken ½, nooit "1/2" of ",5".
    Het selectievakje heet "+½ voor `<naam>`", met " voor `<naam>`" verborgen, zodat de zichtbare tekst in de naam staat.
  - De indeling volgt de breedte van de kaart, met een containerquery in rem: één rij vanaf 24,25rem, twee rijen van vier vanaf 11,75rem, en rijen van twee daaronder.
    Elke knop is minstens `--hf-size-control` hoog en breed, en hoogstens 4rem breed.
  - In geforceerde kleuren krijgen een gekozen cijfer en +½ aan de vulling `Highlight` en de tekst `HighlightText`, naast de dikkere rand.
  - Het gekozen cijfer staat als getal rechts naast de naam, zoals "7", "7½" of "+½".
    Het staat buiten de legenda en heeft `aria-hidden`, want de knoppen zeggen het al.
  - Dat getal tekent CSS met `:has()` uit wat gekozen is, zonder JavaScript.
    Het issue vroeg het getal alleen met JavaScript; met CSS staat het er ook zonder, en blijft het onderdeel zonder clientcode.
  - `ratingGrades` is 3 tot en met 9.
- **Waarom:** een heel cijfer kost nog steeds één tik, de knoppen zijn op een telefoon het grootst (zo'n 60 pixels breed), scrollen kiest nooit per ongeluk een cijfer, en alles werkt zonder JavaScript.
  Cijfers onder de 3 en een 10 komen bijna niet voor.
  Een 10 vraagt een achtste knop en een regel dat 10 + ½ niet mag.
- **Alternatieven:**
  - elf knoppen van 4,5 tot 9,5;
  - een schuifbalk in halve punten of in tienden: die heeft JavaScript nodig voor "nog geen cijfer", verschuift makkelijk bij het scrollen, en tienden zijn op 320 pixels 5 pixels per stap;
  - het cijfer typen: traag op een telefoon, en het vraagt fouten voor "7,35" of "11";
  - dertien knoppen van 3 tot 9 met de halve ertussen: 32 pixels breed op 320;
  - hele cijfers met +¼, +½ en +¾: drie rijen knoppen per speler, en terug naar een heel cijfer vraagt zonder JavaScript een vierde knop;
  - het bereik 3 tot 10, of 1 tot 10 zoals eerst, plus +½: drie rijen op een telefoon;
  - het getal naast de naam met JavaScript, in een clientcomponent.

## Een pictogram blijft bij de letter naast zich, en het woord mag afbreken als het niet op een regel past

- **Datum:** 5 december 2026
- **Besluit:** `attachIcon` zet het pictogram met alleen de letter ernaast in een groep die niet afbreekt (`hf-icon-tail` of `hf-icon-head`) (#1793).
  Het hele woord staat eromheen in een `span` met `overflow-wrap: anywhere` (`hf-icon-word`).
  - Een woord dat op een regel past, blijft heel: de regel breekt ervoor, zoals eerst.
  - Een woord dat langer is dan de regel, zoals "doelpuntenmakers" met tekst op 200 procent op 320 pixels, breekt af.
    Het pictogram blijft bij de laatste letter, binnen de knop of de kaart.
  - Dit geldt voor `Link`, `CardLink`, `Button`, `Pagination` en de keuzes van `SegmentedControl` en `SegmentedLinks`.
    `keep: 'letter'` blijft voor een e-mailadres en een kop met een anker, waar het element zelf zegt hoe het woord breekt.
  - Een `Disclosure` laat een woord van de samenvatting afbreken als het niet op de regel past, zodat de pijl binnen de rand blijft.
- **Waarom:** met de groep om het hele woord maakten "Alle doelpuntenmakers", "Per thuiswedstrijd" en de links op `/bronnen` en `/privacy` een pagina op 320 pixels te breed.
  Het pictogram van de knop met alle hoofdtrainers stond buiten de knop.
  Een breuk vóór het pictogram is er in Chromium en WebKit altijd, ook met `overflow-wrap`.
  Daarom moet de letter in de groep, en kan het hele woord dat niet zijn.
- **Alternatieven:** een woordverbinder (U+2060) tussen het woord en het pictogram; de browser breekt dan toch ervoor als het woord net past en het pictogram niet.
  De groep als `inline-flex`; dan valt de onderstreping van een link weg.
  Het pictogram met CSS achter het woord; elk pictogram is een eigen `svg`.

## Met grote tekst breken legenda's en Op deze dag eerst af, en keuzes die niet naast elkaar passen staan onder elkaar

- **Datum:** 5 december 2026
- **Besluit:** dezelfde regel als in #1791: eerst afbreken, dan onder elkaar, en niets verbergen (#1793).
  - **Legenda:** een item is een inline blok tot de breedte van de regel, zonder `white-space: nowrap`.
    Past het op de regel, dan blijft het heel; anders breekt het tussen zijn woorden.
    Het item is zo breed als zijn woorden (`max-content`), tot de breedte van de legenda, en de legenda is hoogstens zo breed als haar alinea.
    Een breedte die het item zelf zoekt, telt de ruimte achter het item niet mee, en breekt een item dat nog op de regel past.
    Het pictogram en het eerste woord staan in een groep die niet afbreekt (`hf-table-legend-head`).
    Een voetnoot onder de legenda breekt af als een gewone zin.
  - **Op deze dag:** de namen van de clubs breken eerst tussen hun woorden.
    Past de uitslag dan nog niet naast het langste woord, dan staat ze rechts onder de clubs.
    De uitslag breekt nooit af, ook niet met de regel van de strafschoppen.
  - **Keuzes:** `SegmentedControl` en `SegmentedLinks` breken geen woord meer in losse letters.
    Passen de keuzes niet naast elkaar, dan zet `useSegmentedThumb` `data-stacked` op de groep, en staan ze onder elkaar, elk zo breed als de baan.
    De knop schuift dan op en neer; hij krijgt ook een hoogte en een plek in de hoogte.
    Verandert de maat van de groep of van haar plek, dan probeert de groep de keuzes eerst weer naast elkaar.
    Zonder script lopen de keuzes door op zoveel regels als nodig.
    Elke keuze is minstens zo hoog als de baan, 44 of 36 pixels.
- **Waarom:** met tekst op 200 procent maakten "doelpunten (voor–tegen)" en "punten per wedstrijd" `/wedstrijden/europa` en `/wedstrijden/historie` 81 pixels te breed op 320 en 41 op 360.
  Op `/tegenstanders` deed "punten (3 per winst, 1 per gelijkspel)" dat al met alleen de tekstafstand van WCAG 1.4.12: 34 pixels op 320 en 12 op 360, gemeten voor het issue.
  In Op deze dag liepen de namen over de uitslag, en Alle, Thuis en Uit braken met tekst op 150 procent in losse letters.
  Na de wijziging maken deze onderdelen geen pagina breder, gemeten met de tekstgrootte van de browser op 150 en 200 procent en met de tekstafstand, op 320 en 360 pixels, met de verzonnen gegevens.
- **Alternatieven:** de legenda en de tabel samen laten schuiven (de legenda hoort bij de pagina, niet bij de tabel); de uitslag inkorten of de namen afkappen (dan valt er iets weg); keuzes over twee regels laten doorlopen, ook met script (een rij van twee en een van één leest niet als één keuze); een keuzelijst in plaats van de schakelaar op een smalle plek (een tweede bediening voor dezelfde keuze).
- **Later:** zie _De keuzes van SegmentedControl en SegmentedLinks blijven één rij en schuiven zijwaarts_ (21 december 2026): bij **Keuzes** staan de keuzes niet meer onder elkaar en `data-stacked` bestaat niet meer; de rij blijft één regel en schuift.
  De rest van dit besluit blijft.

## Met grote tekst past de pagina van een wedstrijd op een telefoon

- **Datum:** 5 december 2026
- **Besluit:** dezelfde regel als in #1791 en #1793: eerst afbreken, dan onder elkaar, en niets verbergen (#1792).
  Een deel van de getallen onder een balk mag weg als er weinig ruimte is.
  - **Uitslag in `Match`:** de uitslag zelf blijft heel, zoals "2–2".
    "n.v. (2–2)," en "5–4 n.s." zijn elk een deel dat heel blijft, en de regel mag tussen de delen afbreken.
    Zo gaat de toevoeging over verlenging en strafschoppen naar de volgende regel.
    De tekst en wat een schermlezer hoort, blijven gelijk.
    Op deze dag houdt zijn eigen regel: daar breekt de uitslag nooit af.
  - **Wedstrijdkop:** de kop, `MatchPitch`, `MatchPenaltySeries` en `MatchScoreBar` zijn zo breed als hun plek en nooit breder.
    Een woord in de pil dat langer is dan de regel, zoals "Voorbeschouwing", breekt binnen de pil af.
    Een kolom van `DescriptionList` is minstens 8 rem, of de hele breedte waar de lijst smaller is.
  - **Strafschoppenserie:** de teams en de schoten blijven binnen de kaart.
    Alleen de tabel schuift opzij, in een eigen vak (`TableScroll`), zoals andere tabellen.
    Past de tabel, dan is het vak er voor een schermlezer niet.
    Is de kaart smaller dan 15 rem, zoals met grote tekst op een telefoon, dan breekt een naam in de tabel alleen tussen woorden, en schuift de tabel verder.
    Dat is dezelfde regel als _Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift_.
    Bij gewone tekst is de kaart op 320 pixels breder dan 15 rem, en breekt een naam zoals eerst.
  - **Opstelling:** de formatie breekt niet meer bij een streepje.
    Past ze niet naast de naam van de club, dan staat ze eronder.
    Een uitleg in de legenda staat onder zijn teken als hij er niet naast past.
  - **Wedstrijdverloop:** elke markering blijft, maar het getal eronder staat er alleen als er ruimte is.
    De volgorde is: eerst 0 en 90, dan 45, dan de rest.
    Met verlenging is het eerst 0 en 120, dan 60, dan 30 en 90, dan de rest.
    De grenzen staan in rem, dus met grote tekst staan er minder getallen, en geen twee raken elkaar.
    De stand boven een stuk staat er alleen als hij bij de grootte van de tekst in het stuk past.
  - **Schakelaar:** de tekst van `Switch` breekt af, ook in een woord dat langer is dan de regel.
- **Waarom:** met de tekst van de browser op 200 procent maakte "2–2 n.v. (2–2), 5–4 n.s." `/wedstrijden`, de pagina van een seizoen en de pagina van een club 67 pixels te breed op 320 en 27 op 360.
  Op de pagina van een wedstrijd stak de kaart Strafschoppenserie tot 140 pixels uit, de formatie 32, "Voorbeschouwing" 7 en "Ververs automatisch" 6.
  Onder de balk raakten 75 en 90 elkaar van 320 tot 468 pixels.
  Met verlenging raakten 105 en 120 elkaar al bij gewone tekst op een telefoon.
  Na de wijziging maken deze onderdelen geen pagina breder, gemeten met tekst op 200 procent en met de tekstafstand van WCAG 1.4.12, van 320 tot 900 pixels, met de verzonnen gegevens.
  Bij gewone tekst ziet alles eruit zoals eerst, op de getallen onder de balk bij een verlenging na.
- **Alternatieven:** de hele uitslag op één regel houden en de namen eerst laten afbreken (de uitslag is breder dan de kaart); "Voorbeschouwing" afbreken met een koppelteken (niet elke browser doet dat in het Nederlands); de strafschoppenserie als rijen onder elkaar in plaats van een tabel (een tweede vorm van dezelfde tabel); de getallen onder de balk kleiner maken (onleesbaar bij weinig ruimte); de stand boven een smal stuk afkappen, zoals eerst (dan staat er een half getal); de namen in de tabel van de strafschoppenserie overal laten afbreken, zoals eerst (dan staan er een of twee letters op een regel).

## In `RoundResults` staat de uitslag tussen de twee clubs, en wordt een rij een doorlopende regel op een smalle kaart

- **Datum:** 6 december 2026
- **Besluit:** een rij van `RoundResults` heeft de thuisclub rechts uitgelijnd, de vette uitslag in het midden en de uitclub links uitgelijnd (#786).
  Is de kaart van binnen smaller dan 15em, gemeten met een container query op de lijst, dan wordt de rij één doorlopende regel en blijft alleen de uitslag bij elkaar.
  Er zijn geen regels met de dag en geen kleuren voor de uitslag.
  De kaart zet zelf geen `hyphens`: een naam breekt tussen woorden af, en binnen een woord alleen als laatste uitweg.
- **Waarom:** de uitslag in het midden leest als de kop van een wedstrijd, en de projecteigenaar koos die vorm.
  Een doorlopende regel past bij elke breedte en bij tekst op 200%.
  De grens van 15em is de breedte waarbij de langste woorden in een clubnaam nog naast de uitslag passen: twee kolommen van 5,5em, de uitslag en twee tussenruimtes.
  De volgorde gaat al op de dag, en de kleuren voor winst en verlies horen bij onze eigen wedstrijden.
- **Alternatieven:** één regel met de clubs links en de uitslag rechts, zoals een rij van Op deze dag (het kleinst); twee regels per wedstrijd met de doelpunten van elke club, zoals een scorebord (twee keer zo hoog); op een smalle kaart de drie delen onder elkaar in het midden; een regel met de dag boven elke dag (drie regels meer).
- **Later:** sinds 6 december 2026 zet de kaart wel `hyphens: manual` op een rij: een clubnaam krijgt nooit een koppelteken; zie _Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst_ (#1960).

## Een nieuw component voor de uitslagen van een speelronde

- **Datum:** 6 december 2026
- **Besluit:** `RoundResults` toont de wedstrijden van twee andere clubs, met `Card`, `Heading`, `List` en de dichte rijen (#786).
  Een schermlezer hoort per wedstrijd de thuisclub, de uitclub en de uitslag in woorden, zoals "Testdorp FC tegen Proef Boys, uitslag 3 tegen 1".
  De rij die je ziet, is voor een schermlezer verborgen.
- **Waarom:** `Match` heeft altijd sc Heerenveen aan één kant, en `OnThisDay` heeft het warme vlak, het jaar en de kleur van onze uitslag.
  "Tegen" tussen de doelpunten volgt hoe `Match` een uitslag laat voorlezen, en het woord "uitslag" volgt _De rij van de gespeelde score zegt "uitslag" alleen voor een schermlezer_.
- **Alternatieven:** `Match` uitbreiden met een wedstrijd zonder sc Heerenveen (een component met twee rollen); `OnThisDay` hergebruiken (verkeerd vlak en kleuren).
- **Later:** zie _De pagina van een wedstrijd heeft meer lucht, een lichter grijs en kleinere uitslagen_ (23 december 2026, #2476): de rijen staan in de kleine tekst.
- **Later:** `OnThisDay` heeft sinds 23 december 2026 het zachte vlak, niet meer het warme (#2488).

## Bij grote tekst breekt tekst af of komt onder elkaar, en verdwijnt niets

- **Datum:** 30 november 2026
- **Besluit:** past iets niet, dan breekt de tekst eerst af (#1791).
  Is dat niet leesbaar, dan komen de delen onder elkaar.
  We verbergen er geen tekst voor.
  Een tabel mag binnen haar eigen vak opzij schuiven.
  Dat tabellen van Cijfers kolommen verbergen tot "Toon meer" (#1782) blijft zoals het is.
- **Waarom:** wie grote tekst nodig heeft, moet hetzelfde kunnen lezen als iedereen.
- **Alternatieven:** woorden afkappen; delen verbergen op een telefoon; de tekst kleiner houden.

## Met grote tekst breken koppen, de balk Op deze pagina, lange woorden, korte regels en zoekvelden af

- **Datum:** 6 december 2026
- **Besluit:** de regel hierboven, voor wat #1792 en #1793 niet raakten (#1791).
  Een woord dat op de regel past, blijft heel, dus met gewone tekst verandert er niets.
  - **Koppen:** een woord in een kop dat langer is dan de regel, breekt af (`overflow-wrap: anywhere` op `h1` tot `h6`).
    Is het venster smaller dan 20em, dan met een koppelteken (`hyphens: auto`), en alleen in een woord van minstens 6 letters, met minstens 3 aan elke kant.
    Zo gaat een kort woord als "tegen" heel naar de volgende regel, en staat er nooit een losse letter van een woord op een regel.
    Bij gewone tekst is een venster van 320 pixels 20em, dus dit geldt alleen voor een telefoon met grotere tekst.
    Kent de browser de taal niet, dan breekt het woord zonder koppelteken.
    Een kop in een kaart met een knop voor een afbeelding blijft naast die knop.
    De pagina's `offline.html` en `storing.html` volgen dezelfde regel voor hun kop.
  - **Gewone tekst en lijsten:** een woord dat langer is dan zijn regel, breekt af (`overflow-wrap: break-word` op `body`).
    Dat laat de kleinste breedte van een vak met rust, dus een kolom van een tabel blijft zo breed als haar langste woord, en de tabel schuift.
  - **Balk Op deze pagina:** loopt de balk om (vanaf 20em of smaller), dan loopt een link die niet op een regel past over meer regels, eerst tussen de woorden.
    Hij blijft minstens 2,25 rem hoog.
    De rij die opzij schuift, houdt haar links op één regel.
  - **Korte regels:** de periode van `ShortLine` en `ShortStaff` is nooit breder dan de regel.
    Is ze breder, dan staat ze op een eigen regel en breekt ze af, eerst tussen de woorden.
  - **Zoeken:** `Field` en `FilterList` hebben één kolom die nooit breder is dan hun plek (`minmax(0, 1fr)`).
    Een tekstveld wordt dan smaller, en een label of hulptekst breekt af.
    Een naam in een `Chip` breekt af binnen de chip.
- **Waarom:** met de tekst van de browser op 200 procent waren op 320 pixels `/wedstrijden` en de pagina van een seizoen 143 pixels te breed door de link "Play-offs Conference League", de pagina van een club 120 door "Doelpuntenmakers tegen …", `/toegankelijkheid` 105 door zijn kop, de stadions van een club 105 door "10 aug 2019 t/m 2019/20", `/tegenstanders` 58, `/updates` 45, `/wedstrijden/rondom/alle` 33, `/wedstrijden/historie` 19, de zoekpagina tot 38 en de kop "Strafschoppenserie" 140.
  Na de wijziging maken deze onderdelen geen pagina breder, gemeten met de verzonnen gegevens van de toegankelijkheidscontrole, met alle uitklapvakken open.
  Chromium breekt "DOELPUNTENMAKERS" in hoofdletters met een koppelteken af als de pagina Nederlands is.
  Het zet ook een koppelteken in een woord aan het eind van een regel dat op de volgende regel had gepast, zoals "TE-GEN".
  Daarom staan koppeltekens alleen aan onder 20em.
  Daar nemen we het voor lief: met grote tekst op een telefoon kan een kop "TEST-DORP" tonen, ook als "TESTDORP" op de volgende regel had gepast.
  Met een grens van 10 letters brak "UITSLAGEN" (9 letters) in een kaart op de pagina van een club zonder koppelteken af, met de N alleen op een regel.
- **Alternatieven:** overal koppeltekens in koppen (dan verandert ook een kop met gewone tekst); koppeltekens alleen in woorden van 10 letters of meer (dan staat er een losse letter op een regel); nergens koppeltekens, alleen afbreken (een afgebroken woord zonder teken leest slechter); `overflow-wrap: anywhere` op `body` (dan breken ook woorden in een tabel die nu schuift); de links in de balk inkorten of verbergen op een telefoon (dan valt er iets weg); het tekstveld een vaste kleinere breedte geven (te smal met gewone tekst).
- **Later:** sinds 6 december 2026 staat de regel voor koppeltekens niet meer bij de koppen maar op `body`, voor alle tekst; zie _Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst_ (#1960).
  Voor koppen verandert er niets.
- **Later:** sinds 8 december 2026 doet de balk van de subpagina's (`NavigationBar`, zoals de balk van Beheer) hetzelfde als de balk Op deze pagina (#2016).
  Daar maakte "Mijn account" met een voornaam erachter de pagina breder dan een telefoon met grote tekst.

## Drie lichte achtergronden voor de uitkomst van een wedstrijd

- **Datum:** 6 december 2026
- **Besluit:** `--hf-colour-background-outcome-win`, `-draw` en `-loss` zijn de achtergrond van een uitslag in een blokje, met de bestaande tokens van de uitkomst als tekst erop (#1963).
  In licht zijn het green-100, grey-100 en red-100, in donker green-900, blue-800 en red-900.
  De tekst haalt erop 5,35:1 of meer in licht en 6,31:1 of meer in donker.
- **Waarom:** de kleur van de uitkomst alleen op tekst is te stil voor een tabel van 34 uitslagen.
  Een lichte achtergrond laat het patroon zien, en de tekst erop haalt in licht en donker ruim 4,5:1.
- **Alternatieven:** alleen gekleurde tekst, zonder blokje; volle kleuren met witte tekst (te zwaar naast elkaar); de bestaande tokens van een `Tag`.

## Een nieuw component voor onze uitslagen tegen elke club

- **Datum:** 6 december 2026
- **Besluit:** `StandoutResultsTable` toont een ranglijst met onze uitslag thuis en uit tegen elke club, met `PlaceCell`, `TableColumnHead`, `tableLegend` en de look van onze rij uit `StandingsTable` (#1963).
  Een opvallende uitslag krijgt een ring van 2 pixels aan de binnenkant en een rondje met "!", en een schermlezer hoort ", opvallend".
  Welke uitslag opvallend is, beslist de site.
  Is het blok van de tabel van binnen smaller dan 15em, dan loopt een rij over twee regels: de plek en de club, en daaronder de twee uitslagen.
  De delen van de tabel krijgen dan een andere `display`, dus ze dragen hun rol (`table`, `rowgroup`, `row`, `columnheader`, `rowheader` en `cell`) ook in de code, zodat een schermlezer een tabel blijft horen.
  Een naam breekt tussen woorden, en binnen een woord alleen als laatste uitweg.
  Zo doen `RoundResults` en een rijkop met alleen tekst in andere tabellen dat ook (_Een naam in een tabel breekt ook zonder knop alleen bij een spatie of streepje_).
  De tabel staat in `TableScroll`, voor het geval ze toch breder is dan haar plek.
  In geforceerde kleuren krijgt het blokje een rand in `CanvasText`, is de ring een rand van 3 pixels en is het rondje `CanvasText` met het "!" in `Canvas`.
- **Waarom:** `StandingsTable` heeft punten en doelsaldo en geen uitslagen, en een tweede rol zou dat component te ingewikkeld maken.
  De grens van 15em is dezelfde als die van `RoundResults`.
  Sommige browsers laten de tabelbetekenis vallen als een tabel een andere `display` krijgt; bij `InputTable` kon dat, omdat elk veld een eigen label heeft, maar een uitslag zegt zonder zijn kolom niet of hij thuis of uit was.
  Een schaduw en een achtergrond verdwijnen in geforceerde kleuren, een rand niet.
  Met de tekst van de browser op 200 procent maakt de kaart geen pagina breder, gemeten op 320, 360 en 390 pixels, met de verzonnen gegevens.
  Op 390 pixels breekt geen naam binnen een woord.
  Op 320 en 360 pixels gebeurt dat bij een lang woord, zoals "Heerenveen": dat is dan bijna zo breed als de regel.
  Bij gewone tekst passen de vier kolommen op 320 pixels.
- **Alternatieven:** `StandingsTable` uitbreiden met een kolom thuis en uit; op een smalle kaart de vier kolommen houden en de tabel laten schuiven met `TableScroll`; op een smalle kaart de tabelbetekenis laten vallen, zoals `InputTable`; een naam alleen tussen woorden laten breken en de tabel laten schuiven, zoals de strafschoppenserie (dan staan de uitslagen op 320 pixels met tekst op 200 procent buiten beeld, 57 pixels voorbij de kaart).

## Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst

- **Datum:** 6 december 2026
- **Besluit:** één regel in de basislaag laat alle tekst in een venster smaller dan 20em afbreken met een koppelteken, alleen in een woord van minstens 6 letters met minstens 3 aan elke kant (#1960).
  Bij 20em of breder breekt een te lang woord zonder koppelteken af, zoals _Met grote tekst breken koppen, de balk Op deze pagina, lange woorden, korte regels en zoekvelden af_ vastlegt.
  Namen van spelers en clubs, e-mailadressen en URL's krijgen nooit een koppelteken.
  Uitslagen, getallen, seizoenen en tijden breken nooit binnen zichzelf af.
  Een eigen regel in een component blijft alleen waar de basis niet volstaat, met de reden erbij.
- **Waarom:** met grote tekst op een telefoon brak hetzelfde soort woord op drie manieren af, of helemaal niet.
  Een koppelteken leest beter dan een woord dat bij een willekeurige letter breekt.
  Een grens van 10 letters liet "UITSLAGEN" zonder koppelteken afbreken, met de N alleen op een regel.
  Met 6 letters gebeurt dat niet, en koppen en tekst houden één grens.
  Een browser zet ook een koppelteken in een woord dat op de volgende regel had gepast, dus met koppeltekens op elk formaat zou tekst met gewone grootte er anders uitzien.
  Nederlandse lettergrepen breken een buitenlandse naam vaak verkeerd af.
  Een uitslag als "0–" en "0" op twee regels leest als iets anders.
- **Alternatieven:** koppeltekens bij elke tekstgrootte (dan verandert veel tekst die nu goed staat); alleen de basis toevoegen en de eigen regels laten staan (dan blijven de afbrekingen zonder koppelteken); alle eigen regels weghalen (dan kan een rij naast iets anders niet smaller worden en schuift de pagina opzij); de basis en het opruimen in twee pull requests (dan is de site tussendoor niet consequent).
- **Keuzes bij het bouwen:**
  - De regel staat op `body` in `body.css`, en alles erft hem.
    `heading.css` heeft geen eigen koppeltekens meer.
    De pagina's `offline.html` en `storing.html` zetten dezelfde regel nu ook op `body`.
  - Wat geen koppelteken krijgt, zet `hyphens: manual`.
    Een datum of tijd (`time`) doet dat in de basislaag.
    Een `mailto:`-link en een link waarvan de tekst een adres is, doen het in `link.css`.
    `Link` geeft een link waarvan de tekst een adres is zelf de klasse `hf-link-address`; een `mailto:`-link vindt `link.css` aan zijn `href`.
    De namen doen het bij hun component: `PlayerName`, de clubs en de doelpuntenmakers in `Match` en `MatchHeader`, de clubs in `MatchNeighbours`, `MatchPenaltySeries`, `MatchPitch`, `OnThisDay`, `RoundResults`, `ScoreGrid` en `StandoutResultsTable`, de namen in `Winner` en `WinnerList`, en een link of land in een rijkop van `DataTable`.
  - Een `time` breekt ook niet binnen een woord (`overflow-wrap: normal`), zodat "2019/20" en "21:00" heel blijven.
    Uitslagen en seizoenen in tabellen en wedstrijden stonden al op één regel, met `white-space: nowrap`.
  - `overflow-wrap: anywhere` is weg waar de breedte van het vak niet van zijn langste woord afhangt, zoals in een kolom van `minmax(0, 1fr)`.
    Het blijft waar tekst naast iets anders smaller moet kunnen worden dan zijn langste woord, zoals naast een vinkje, een pictogram, een schakelaar of een minuut, of waar een vak zo breed is als zijn tekst, zoals de pil met de uitkomst in `MatchHeader`.
    Een commentaar zegt waarom.
  - Rijkoppen van `DataTable` die geen naam zijn, het veld (`pitch-player.css` en `pitch-sketch.css`) en de open lijst van `Select` houden hun eigen regels, zoals hun beslissingen zeggen.
  - Een adres in lopende tekst dat geen link is, heeft geen eigen element en volgt de basis.
    Chromium breekt zo'n adres op een telefoon met grote tekst met een koppelteken af, zoals "omrop-fryslan".
    Een adres dat de redactie typt, is bijna altijd een link.
- **Later:** zie _Een rij van een tabel om in te vullen kan op één regel staan_ (19 december 2026): de kolomnamen boven zo'n tabel hebben bij elke breedte hun eigen koppeltekens, omdat de basis niet volstaat boven een smalle kolom.

## Het open menu van een keuzelijst met de opmaak van de site toont hoogstens vijf en een halve optie

- **Datum:** 6 december 2026
- **Besluit:** het open menu van een `Select` met `hf-select-styled` toont hoogstens vijf en een halve optie (#1982).
  Bij vijf opties of minder is het zo hoog als zijn opties en scrolt het niet.
  Bij zes of meer staat de zesde half in beeld en scrolt het menu.
  - De grens is `--hf-select-list-size` in `select.css`: vijfenhalf keer de hoogte van een optie, plus de opvulling en de rand van het menu.
    De hoogte van een optie is de hoogte van een veld (`--hf-size-control`, of `--hf-size-control-small` bij de kleine maat), of een regel met zijn opvulling als dat meer is.
    Zo groeit de grens mee met de tekstgrootte; alleen de rand van het menu telt in pixels.
  - Het menu krijgt `block-size: calc-size(max-content, min(size, <de grens>))`, en de `min-block-size` rekent met dezelfde grens.
    Een lang menu dat onder het veld past, opent dus onder.
  - De ruimte naast het veld blijft de bovengrens (`max-block-size: stretch` van de browser).
    Bij grote tekst of op een laag scherm wint die ruimte, en staat de laatste optie niet precies half in beeld.
  - De richting en de breedte blijven zoals ze waren, en er is geen JavaScript.
- **Waarom:** met tientallen seizoenen vulde het menu bijna het hele scherm, en scrolde je de pagina en de lijst allebei.
  Vijf opties zijn makkelijker te overzien dan meer, en een halve optie onderaan laat zien dat de lijst verder gaat.
  Eén grens voor elke lengte is voorspelbaar.
  De regel staat in de opmaak van de `Select`, zodat elke lijst met die opmaak hetzelfde doet.
- **Nadeel:** zonder `calc-size()` valt de regel weg, en is het menu weer zo hoog als de ruimte naast het veld.
  Een optie die over meer regels afbreekt, is hoger dan de andere, en dan valt de halve optie anders uit.
- **Alternatieven:** de hoogte van de ruimte naast het veld, zoals het was (te hoog bij een lange lijst).
  Een vaste grens van ongeveer acht opties, die #668 afwees.
  Zes en een halve optie (de eerste wens; vijf zijn makkelijker te overzien).
  Zes opties nog helemaal tonen en pas vanaf zeven scrollen (de grens is dan geen vast getal).
  JavaScript dat het menu bij weinig ruimte altijd op een halve optie laat eindigen (meer code, en zonder hydratatie werkt het niet).
  De grens alleen voor de seizoenskiezer (een latere lijst met dezelfde opmaak doet dan iets anders).
- **Later:** zie _De grens van vijf en een halve optie werkt ook zonder `calc-size()`, de richting niet_ (7 december 2026).
  De grens geldt nu ook zonder `calc-size()`; de rest blijft gelden.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): de seizoenskiezer toont acht en een halve rij, via `--hf-select-list-rows` in `season-picker.css`; de andere keuzelijsten houden vijf en een halve.

## De grens van vijf en een halve optie werkt ook zonder `calc-size()`, de richting niet

- **Datum:** 7 december 2026
- **Besluit:** de grens van vijf en een halve optie krijgt een regel zonder `calc-size()` (#1985).
  Zo houdt ook een browser met `appearance: base-select` maar zonder `calc-size()` hem, zoals Safari 27.2.
  - Het menu krijgt `max-block-size: min(<de grens>, 100% - <de marges>)`.
    `100%` is de ruimte aan de kant van het menu, het vak van `position-area`, en vervangt `max-block-size: stretch` van de browser.
    In Chrome is het menu even hoog als eerst: 208 pixels, en 414 pixels bij tekst op 200% op 360 pixels breed.
  - Zonder `calc-size()` is een lang menu zo hoogstens vijf en een halve optie hoog en scrolt het.
    Een kort menu is zo hoog als zijn opties.
    Het menu blijft binnen het venster.
  - De regel die een lang menu boven het veld laat openen als er onder te weinig ruimte is, blijft alleen in browsers met `calc-size()`.
- **Waarom:** in Safari 27.2 vulde het menu het hele venster en lag het over het veld.
  Safari kent `appearance: base-select`, maar niet `calc-size()`, en liet beide regels met de grens vallen.
  De grens is wat de bezoeker het eerst ziet, en die moet in elke browser met ons menu gelden.
  Een vervanging voor de richting zonder `calc-size()` maakt een kort menu even hoog als een lang, met lege ruimte onder de opties.
- **Nadeel:** in een browser zonder `calc-size()` opent het menu onder het veld, ook als daar weinig ruimte is.
  Het is dan lager dan vijf en een halve optie en scrolt.
  Geen test draait in een echte browser zonder `calc-size()`: de e2e-test zet de twee regels in Chromium terug op hun beginwaarde, en de projecteigenaar kijkt in Safari op acceptatie.
- **Alternatieven:** de opmaak van de site alleen geven aan een browser die ook `calc-size()` kent, zodat Safari zijn eigen lijst toont (Safari verliest dan het pijltje, het vinkje en de kleuren van de site).
  JavaScript dat de hoogte meet bij het openen (meer code, en zonder hydratatie werkt het niet).
  Ook de richting nabootsen zonder `calc-size()` (een kort menu wordt te hoog).

## Een lijst kan lijnen hebben, en twee korte delen staan ook smal naast elkaar

- **Datum:** 7 december 2026
- **Besluit:** twee nieuwe eigenschappen op bestaande onderdelen, voor de lijsten Thuis en Uit van De nul gehouden (#2002).
  - `List` met `lines` heeft een dunne lijn boven elk item, met de kleine ruimte en zonder opsommingsteken of inspringing.
    De lijn en de ruimte staan in `row-lines.css`, bij de andere dichte rijen.
  - `CardColumns` met `compact` zet twee delen al naast elkaar vanaf 16rem in plaats van 28rem, met de middelste ruimte ertussen.
    De breedte telt in rem, dus bij grote tekst staan de delen weer onder elkaar.
- **Waarom:** de projecteigenaar wil de wedstrijden als rijen met lijnen, zoals in een tabel, en Thuis en Uit naast elkaar, ook in de smalle zijkolom van Spelers (ongeveer 18rem breed) en op een telefoon van 390 pixels.
  Een lijst met lijnen kon alleen met een onderdeel als `ShortFact`, dat de tekst vet zet en geen tweede alinea toelaat.
- **Alternatieven:** een nieuw onderdeel voor de lijsten van De nul gehouden (het issue vraagt er geen); `List` met `columns` (één lijst in twee kolommen, zonder de koppen Thuis en Uit); twee tabellen naast elkaar (een tweede regel onder een link past niet in een cel).

## Een nieuw onderdeel `MatchBars` voor rijen van balkjes met een plaats per wedstrijd

- **Datum:** 7 december 2026
- **Besluit:** een nieuw onderdeel voor rijen van balkjes met een label, één plaats per wedstrijd, met een eigen legenda (#2007).
  Het gebruikt de vier tonen van de `SplitBar` en voegt een gearceerde plaats en een grondlijn toe.
  - **De rijen:** `MatchBars` krijgt het aantal plaatsen (`places`) en de rijen, elk met een label en de plaatsen of een tekst, zoals "geen opstellingen".
    Alle rijen hebben even brede plaatsen en staan onder elkaar; een kortere rij laat de rest leeg.
    Een plaats is gespeeld (een hoogte van 0 tot 1 en een toon), `not-played` of `no-line-up`.
  - **Gespeeld:** een balkje dat op de grond staat, in de volle kleur van zijn toon, met de klassen van `split-bar.css`.
    Een vol balkje is 28 pixels hoog, zo hoog als de `SplitBar` met getallen bij gewone tekst, en blijft zo hoog als de tekst groter wordt.
    Een balkje is altijd minstens 2 pixels hoog, zodat een invaller in de laatste minuten te zien is.
  - **Niet gespeeld:** alleen een grondlijn in de nieuwe rol `--hf-colour-chart-baseline` (blauw 100 in licht, blauw 700 in donker).
    Die lijn is versiering.
  - **Geen opstelling:** de volle hoogte, met schuine lijnen in de nieuwe rol `--hf-colour-chart-hatch` en het vlak van de kaart ertussen.
    Dat is grijs 600 in licht (5,92:1 op het zachte vlak) en staal 500 in donker (3,76:1).
    Er ligt geen tint onder de lijnen: op de tint van de grondlijn haalde staal 500 in donker maar 2,2:1.
  - **Het label boven de rij:** is de rij smaller dan 13 keer de kleine tekst, dan staat het label boven zijn rij.
    Dat gebeurt op een telefoon bij 200% tekst, en niet in de smalste zijkolom bij gewone tekst.
  - **Legenda:** `MatchBars.Legend` toont een vlakje en een woord voor elk deel dat de pagina geeft.
    Het vlakje van Niet gespeeld heeft de kleur van de grondlijn, dat van Geen opstelling de arcering.
  - **Toegankelijkheid:** de rijen en de legenda zijn versiering en verborgen voor een schermlezer; de pagina zegt de aantallen in een zin en een tabel.
    Er is geen tooltip, link, hover, focus of beweging.
  - **Geforceerde kleuren:** de balkjes worden `CanvasText`, de grondlijn en de arcering `GrayText`.
    Een browser laat een verloop in geforceerde kleuren weg.
    Daarom zet de arcering het forceren uit (`forced-color-adjust: none`, in `@supports`) en tekent ze haar lijnen zelf in `GrayText`.
- **Waarom:** de rijen moeten onder elkaar uitlijnen, met even brede plaatsen en zonder as.
  De kaart Hoe hij speelde is de eerste die het gebruikt (#2008).
  Staal 500 ligt het dichtst bij het gedempte blauw van het ontwerp en haalt 3:1 op het zachte vlak; staal 400 haalt meer, maar is lichter dan het ontwerp.
- **Alternatieven:** `BarChart` eenmaal per rij (een as per rij, andere tonen, en de arcering in de kleur van de balk); de tonen en de arcering aan `BarChart` toevoegen (maakt een al groot onderdeel nog groter, voor een ander patroon); een hoogte in rem, die met de tekst meegroeit; de tint van de grondlijn onder de arcering, met een lichter blauw (staal 400) voor de lijnen in donker.
- **Later:** zie _Een wedstrijd zonder opstelling is in `MatchBars` een grijze lijn met een vraagteken_ (8 december 2026).
  De arcering van Geen opstelling is weg, en ook de `forced-color-adjust: none` die erbij hoorde.
  De rol `--hf-colour-chart-hatch` heet nu `--hf-colour-chart-unknown`, met dezelfde kleuren.
  De rijen, de balkjes, Niet gespeeld en het label boven de rij blijven zoals hierboven.
- **Later:** zie _De balkjes van `MatchBars` zijn 22 pixels hoog, met 11 pixels tussen de rijen_ (23 december 2026).
  De pagina zegt de aantallen niet meer in een tabel maar in een verborgen zin per rij.

## Een smalle kolom van `InputTable` is zo breed als het woord van zijn label

- **Datum:** 7 december 2026
- **Besluit:** in een kolom met `width: 'narrow'` tellen de rasters van het veld de breedte van het label mee, en het label krijgt geen afbreekstreepje (#1998).
  De kolom is dan zo breed als het label, zoals "Rugnummer", en nooit smaller dan 4,5 rem.
- **Waarom:** de rasters van `Field` mogen sinds #1791 krimpen tot niets (`minmax(0, 1fr)`), zodat een veld bij grote tekst op een telefoon smal genoeg wordt.
  Daardoor zag `min-content` het label niet meer, bleef de kolom 4,5 rem (72 pixels) en brak "Rugnummer" (89 pixels) midden in het woord.
  Gemeten met de tekst van de browser op 200% staat het label nu op één regel: 178 pixels, op 320 en 360 pixels breed en op een breed scherm.
- **Alternatieven:** het label laten afbreken met een streepje bij grote tekst op een telefoon ("Rugnum-mer"); de kolom breder maken voor alle velden (een minuut heeft dat niet nodig).
- **Later:** zie _Een rij van een tabel om in te vullen kan op één regel staan_ (19 december 2026): op één regel is een smalle kolom 3,75 rem, en breekt een lange kolomnaam met een streepje.

## Een eigen tabel voor reeksen, en een `Disclosure` zonder rand

- **Datum:** 7 december 2026
- **Besluit:** een eigen tabel voor reeksen in het designsysteem, `StreakTable`, en een vorm van `Disclosure` zonder rand, `appearance="plain"` (#2012).
  - **De tabel:** twee kolommen, met het getal voorop en de periode als rijkop (`th scope="row"`).
    Het bijschrift en de koppen van de kolommen zijn er alleen voor een schermlezer.
    Het getal is vet, in de kleur van de koppen en in de maat van een klein getal (`--hf-figure-font-size`).
  - **Wat bij de kop van de rij hoort:** alleen de periode en het label, zoals een `Tag` met de toon `open`.
    De grijze regel en de vrije inhoud staan in een tweede rij van dezelfde reeks, en het getal beslaat beide rijen (`rowspan`).
    Elke reeks is een eigen `tbody`, met de dunne lijn erboven.
    In de toegankelijkheidsboom van Chrome heeft de rijkop alleen de periode en "Loopt nog" als naam, zonder de grijze regel of de knop.
  - **Grote tekst:** een woord dat langer is dan de kolom, breekt als laatste uitweg midden in het woord.
    De kolom van het getal is zo breed als het breedste getal.
    Zo blijven de twee kolommen bij 200% tekst op 320 en 390 pixels naast elkaar staan, zonder dat de tabel schuift.
  - **De `Disclosure` zonder rand:** geen rand en geen ruimte opzij, en de pijl direct achter de tekst.
    De samenvatting heeft de maat van kleine tekst, als een rustige regel onder de tekst waar hij bij hoort.
    Het doel blijft zo hoog als bij de vorm met rand.
- **Waarom:** `DataTable` heeft de rijkop altijd in de eerste kolom en toont altijd de koppen.
  De kaart Zegereeksen (#2013) heeft het getal voorop en geen zichtbare koppen.
  Een optie in `DataTable` voor beide zou een groot component nog ingewikkelder maken voor één kaart.
  Met een tweede rij noemt een schermlezer bij het getal alleen de periode, niet de knop eronder.
- **Alternatieven:** `DataTable` uitbreiden met verborgen koppen en een rijkop in een andere kolom; de periode in de eerste kolom zetten en het getal erachter; een `details` met eigen opmaak op de site; de grijze regel en de knop in de rijkop zelf, verborgen voor de naam met `aria-labelledby` (een `th` krijgt zijn naam van zijn inhoud, en niet elke schermlezer volgt dat); de samenvatting in de maat van gewone tekst.
- **Later:** zie _Een smalle tabel van reeksen houdt geen ruimte aan de buitenkant_ (8 december 2026, #2016): in een smalle tabel gaat de ruimte aan de buitenkant naar de kop, zodat een woord eerst met een koppelteken breekt.

## Een smalle tabel van reeksen houdt geen ruimte aan de buitenkant

- **Datum:** 8 december 2026
- **Besluit:** een `StreakTable` die smaller is dan 10em, zoals met tekst op 200% op een telefoon, houdt aan de buitenkant geen ruimte in de cellen (#2016).
  Het getal begint aan de rand, en de tekst loopt door tot de rand.
  De cel onder de kop houdt haar ruimte voor de focusrand van de knop met de wedstrijden.
  Alleen de regel tekst boven die knop loopt door tot de rand.
  Bij gewone tekst verandert er niets.
- **Waarom:** bij 200% op 320 pixels was de kolom van de kop 135 pixels breed, en braken "Loopt nog", "wedstrijden" en "2026/27" midden in het woord, zonder koppelteken.
  Met de 32 pixels erbij breekt een lang woord met een koppelteken en blijft een seizoen heel.
  Breken midden in een woord blijft de laatste uitweg.
  Zonder ruimte naast de knop viel de rechterkant van de focusrand weg, omdat de tabel in een schuivend vlak staat.
- **Alternatieven:** de grijze regel en de knop onder het getal door laten lopen (de tabel ziet er dan bij elke breedte anders uit); de tabel laten schuiven (in strijd met _Een eigen tabel voor reeksen, en een `Disclosure` zonder rand_).

## De kop van een kaart met een knop voor een afbeelding houdt alleen ruimte naast de knop

- **Datum:** 8 december 2026
- **Besluit:** in een venster smaller dan 20em, een telefoon met grotere tekst, houdt de kop van een kaart met de knop voor een afbeelding alleen ruimte vrij op de regels naast de knop (#2016).
  Een lege float zo hoog als het deel van de knop naast de kop neemt die ruimte in, en de regels eronder hebben de hele breedte.
  Bij 20em en breder houdt elke regel van de kop die ruimte, zoals eerst.
- **Waarom:** bij 200% op 320 pixels was de kop "Zegereeksen" maar 109 pixels breed, op elke regel.
  De laatste letter en het pictogram van het anker passen dan niet achter de laatste lettergreep, en de N stond los op een regel.
- **Alternatieven:** de knop onder de kop zetten (de kaart wordt dan hoger, ook waar de kop kort is); de kop kleiner maken; het pictogram van het anker aan meer letters vastmaken.

## Kaarten naast elkaar kunnen even hoog zijn

- **Datum:** 8 december 2026
- **Besluit:** `CardColumns` heeft de prop `equal`: de kaarten naast elkaar zijn dan even hoog, en de hoogste bepaalt de hoogte van de rij (#2016).
  Met `equal` blijven de kaarten in rijen, ook in een browser met grid lanes.
  Onder elkaar houdt elke kaart zijn eigen hoogte.
  De rij Van de fans op de pagina van een wedstrijd gebruikt het als er drie kaarten zijn.
- **Waarom:** in grid lanes heeft een kaart geen rij om te vullen, dus even hoog en grid lanes gaan niet samen.
  Een prop houdt het standaardgedrag, zonder gaten, voor de andere pagina's.
- **Alternatieven:** een eigen regel in de site; even hoog voor elke `CardColumns`.

## Een rij van een tabel met tekst kan een onderbreking zijn

- **Datum:** 8 december 2026
- **Besluit:** een rij van een `DataTable` met `appearance="text"` kan `gap: true` hebben, zoals een rij van een tabel met getallen (#2016).
  De rij toont een verticaal beletselteken (⋮) en lege cellen, en een schermlezer hoort de woorden van `header`.
  Een lege cel van een kolom die opvouwt of achter de knop staat, gaat met die kolom mee.
  Een tabel met zo'n rij sorteert niet.
- **Waarom:** de tabel Per seizoen van Europa is een tabel met tekst, en moet laten zien waar seizoenen zijn overgeslagen.
- **Alternatieven:** de tabel van Europa omzetten naar een tabel met getallen (die kan geen tekst in een cel tonen); een onderbreking op de site zelf, buiten de tabel.

## De rijen van een InputTable worden nooit breder dan de tabel

- **Datum:** 8 december 2026
- **Besluit:** de rijen van een `InputTable` en de kolom met velden in een rij mogen smaller worden dan de eigen breedte van een veld (`minmax(0, 1fr)`) (#2016).
  Een keuzelijst wordt dan smaller dan haar langste keuze, en de pagina schuift niet opzij.
- **Waarom:** in het formulier van een verslag maakte de lijst Speler de pagina bij tekst op 200% in 360 pixels 411 pixels breed.
  Een `1fr` telt de kleinste breedte van wat erin staat mee, en een keuzelijst is minstens zo breed als haar langste keuze.
- **Alternatieven:** een kleinere minimumbreedte op de keuzelijst zelf (dat hielp niet: de rij rekende nog met de lijst); de lijst van Speler korter maken.

## De minuut in het verloop is een gewoon getal: vet voor sc Heerenveen, grijs voor de tegenstander

- **Datum:** 8 december 2026
- **Besluit:** in `MatchTimeline` staat de minuut als gewoon getal, zonder pil (#2021).
  Die van sc Heerenveen is vet (`--hf-figure-font-weight`) in de kleur van een kop (`--hf-colour-text-heading`), en die van de tegenstander heeft het gewicht van gewone tekst in grijs (`--hf-colour-text-secondary`).
  De minuut staat rechts uitgelijnd in een eigen kolom met een kleinste breedte van 3,25 rem, in tabelcijfers en in de maat van metatekst, op de basislijn van de eerste regel van de gebeurtenis.
  Geen rand, geen vulling en geen regel voor geforceerde kleuren: het verschil in gewicht blijft daar vanzelf.
  Alleen Verloop krijgt dit uiterlijk.
- **Waarom:** de pil maakte elke regel druk naast het pictogram en de stand.
  Het gewicht zegt zonder kleur en zonder rand wiens gebeurtenis het is, zoals in de regel met doelpuntenmakers van `Match`.
  De kolom past op `120+10’`, langer dan de langste minuut in de gegevens (`120+4’`), en wordt breder bij een langere minuut in plaats van af te breken.
  De kleur van een kop haalt op de kaart 15,8:1 in licht en 14,5:1 in donker, het grijs 6,4:1 en 10,7:1.
- **Alternatieven:** de pil houden; een zacht label, een klein lichtblauw vlak met vette tekst voor sc Heerenveen en niets voor de tegenstander; hetzelfde getal voor beide met een smalle balk in de kleur van een knop voor sc Heerenveen; ook de regel met doelpuntenmakers zijn kleuren laten verliezen.

## De site schrijft een minuut overal als 45+2’

- **Datum:** 8 december 2026
- **Besluit:** de site schrijft een minuut als `45+2’`, met de gekrulde apostrof na de blessuretijd, en zonder blessuretijd als `60’` (#2021).
  Dat geldt voor Verloop, `MatchHeader`, de regel met doelpuntenmakers van `Match`, de wissels, het veld met zijn verborgen zin, en de gebeurtenissen van het live verslag in Beheer (`describeMinute`).
  Het geldt ook voor de doelpunten als regel in Beheer (`describeEntryGoals`): bij een wedstrijd met een verslag en bij de wijzigingen die de importer tegenhoudt.
  De importer vergelijkt die regels met wat hij heeft opgeslagen.
  Daarom zet migratie `0125_curly_goal_minutes` de opgeslagen regels van doelpunten om, in `match_changes` en `match_edits`, zodat een oude wijziging niet als nieuwe terugkomt.
  Wat al in het logboek van Beheer staat, verandert niet.
  De Engelse regel van een hele wedstrijd die de importer opslaat (`describeState`), houdt de rechte apostrof: die is Engels en voor het log van de importer.
  De bronnen die de importer leest, houden hun eigen schrijfwijze: dat is invoer.
- **Waarom:** vier schrijfwijzen voor hetzelfde ding zijn onrustig, en `45’+2` leest als twee getallen.
  `45+2’` is de vorm die Verloop en `MatchHeader` al hadden.
- **Alternatieven:** elke plek houdt haar eigen schrijfwijze; overal een rechte apostrof.
- **Later:** 13 december 2026 (#2035): dit geldt ook voor de wedstrijden onder een doelpuntenmaker en voor de momenten op de pagina van een speler, die nog `′` gebruikten.

## Een wedstrijd zonder opstelling is in `MatchBars` een grijze lijn met een vraagteken

- **Datum:** 8 december 2026
- **Besluit:** in `MatchBars` is een wedstrijd zonder opstelling een grijze lijn op de grond, met een klein vraagteken erboven waar de reeks minstens 8 pixels breed is (#2022).
  - **Een reeks:** opeenvolgende plaatsen `no-line-up` zijn één reeks, ook een losse.
    `MatchBars` voegt ze zelf samen tot één element over evenveel kolommen (`grid-column: span n`), zodat de site één plaats per wedstrijd blijft geven.
  - **De lijn:** 2 pixels hoog op de grond, zo hoog als de grondlijn van Niet gespeeld, over de plaatsen en de openingen ertussen.
  - **Het vraagteken:** 11 pixels, vet, midden boven de reeks en 4 pixels van de grond, in de kleur van de lijn.
    Het komt uit de CSS (`content: '?'`), dus zoeken op de pagina vindt het niet en een schermlezer leest het niet voor.
    Elke reeks is een container, en onder 8 pixels breed verdwijnt het vraagteken (`@container (inline-size < 8px)`).
    De maat staat in de nieuwe token `--hf-match-bars-unknown-font-size`, in pixels zoals de balkjes, zodat het vraagteken bij grote tekst zijn maat houdt.
  - **Kleur:** de rol `--hf-colour-chart-hatch` heet voortaan `--hf-colour-chart-unknown`, met dezelfde kleuren: grijs 600 in licht (5,92:1 op het zachte vlak) en staal 500 in donker (3,76:1).
  - **Legenda:** het vlakje van Geen opstelling is een stukje van de lijn met het vraagteken erboven; het groeit met de tekst mee, zoals de andere vlakjes.
  - **Geforceerde kleuren:** de lijn en het vraagteken zijn `GrayText`, zoals de grondlijn van Niet gespeeld.
    Ze verschillen in vorm: doorlopend tegen onderbroken, en het vraagteken waar ruimte is.
- **Waarom:** op een telefoon en in de zijkolom zijn de plaatsen een paar pixels breed, en dan werd de arcering een grijze vlek die meer opviel dan de gespeelde wedstrijden.
  Een lijn op de grond is rustig, en het vraagteken zegt zonder legenda dat we het niet weten.
  Als de site de reeksen zelf samenvoegt, geeft hij geen plaats per wedstrijd meer, en dat maakt de gegevens lastiger.
  Een vraagteken in de tekst van de pagina zou zoeken op de pagina in de war brengen.
  Een maat in em zou met de tekst meegroeien, en de test van de dichtheid staat geen maat in pixels in een onderdeel toe; daarom een token in `typography.css`.
- **Alternatieven:** alleen de grijze lijn, zonder vraagteken (het rustigst, maar je hebt de legenda nodig); de arcering houden, maar 8 pixels hoog (bekend, maar op balkjes van 2 pixels nog steeds een grijze vlek); de arcering over de volle hoogte zoals eerst; de reeksen samenvoegen in `apps/site`; de token alleen een andere beschrijving geven; het vraagteken in em, zodat het met de tekst meegroeit.

## Bij weinig ruimte toont een grafiek minder getallen onder de as

- **Datum:** 30 november 2026
- **Besluit:** raken getallen onder een as elkaar, dan toont de grafiek er minder (#1794).
  De getallen worden niet kleiner en niet schuin gezet.
- **Waarom:** de getallen blijven leesbaar, en de tabel of de tekst bij de grafiek noemt alles.
- **Alternatieven:** kleinere getallen (slecht leesbaar, en het werkt tegen de grotere tekst in); schuine getallen (lastiger te lezen); de grafiek zijwaarts laten schuiven.
- **Keuzes bij het bouwen** (10 december 2026):
  - De server schat de breedte van een tekst uit de tekens, met de breedtes van Atkinson Hyperlegible Next (`chart/text-width.ts`).
    De schatting telt de letterafstand mee die een lezer met WCAG 1.4.12 kan instellen, 0,12 em per teken, want de server weet niet of iemand dat doet.
    Tussen twee getallen blijft dan minstens 6 pixels.
  - Daardoor valt met gewone tekst soms een getal weg dat zonder die letterafstand nog net zou passen.
    Een voorbeeld is "Wanneer hij scoort" op de pagina van een speler: in een smalle kaart staat er om het andere kwartier een getal.
  - `BarChart` kent de breedtes 8, 12, 15, 18, 20, 24, 26, 32, 40 en 48 rem, elk met een container query.
    Rem volgt de tekstgrootte, dus bij tekst op 200 procent telt een grafiek als half zo breed.
    De stappen boven 26 rem zorgen dat een brede grafiek zijn getallen houdt; daar staan nu soms meer jaren dan eerst.
  - De getallen die de grafiek zelf kiest, de eerste en elke tiende, dunnen ook uit.
    Die om de vijf staan er pas vanaf de breedte waarop ze allemaal passen, en niet meer vast vanaf 24 rem.
  - De getallen boven de staven, zoals bij "Doelpunten in een wedstrijd", vallen allemaal tegelijk weg als ze niet naast elkaar passen.
    Om de andere zou de lezer doen denken dat een staaf geen waarde heeft; de tabel noemt ze allemaal.
  - De jaren onder "Resultaten sinds …" op de pagina van een club en de kwartieren onder "Wanneer hij scoort" zijn optioneel geworden.

## Op een smalle ring vallen de waarden weg, en een te breed totaal staat onder de ring

- **Datum:** 10 december 2026
- **Besluit:** `DonutChart` toont de waarden rond de ring pas vanaf de breedte van de ring waarop ze er passen (#1794).
  Die breedte hangt af van de langste waarde: 6,5 rem voor korte, 9,5 rem voor drie cijfers en 16 rem voor vier.
  Is het totaal breder dan het gat, ook na een afbreking na het streepje, dan staat het onder de ring.
  - Het totaal telt de letterafstand van WCAG 1.4.12 mee, zoals de getallen onder een as.
    De waarden rond de ring tellen haar niet mee: met die afstand steken ze iets verder uit, maar blijven ze vrij van de tekst rond de ring.
  - CSS kiest de plek van het totaal met `clamp()` op het verschil tussen de breedte van de tekst en die van het gat, zonder JavaScript.
- **Waarom:** met tekst op 200 procent op een telefoon staken de waarden buiten het venster en liep het totaal over de ring, zoals "128–103" bij Doelsaldo.
  De tabel naast de ring noemt alle waarden.
- **Alternatieven:** de waarden kleiner zetten (tegen de grotere tekst in); de ring groter maken (op een telefoon is er geen ruimte); het totaal kleiner zetten in plaats van eronder.

## De korte wedstrijdregel is een eigen onderdeel, `ShortMatch`, naast `Match`

- **Datum:** 12 december 2026
- **Besluit:** `ShortMatch` toont een gespeelde wedstrijd in één regel, zoals "Excelsior thuis 2–0" of "Ajax uit 4–4", voor een plek waar `Match` te groot is, zoals een cel van een tabel.
  - **Inhoud:** de tegenstander, "thuis" of "uit" en de uitslag.
    De uitslag staat in de volgorde van de clubs, de thuisclub eerst: bij een uitwedstrijd begint hij met de doelpunten van de tegenstander, zoals bij `Match`.
  - **Kleur:** de uitslag is vet en heeft de kleur van de uitkomst voor sc Heerenveen (`--hf-colour-outcome-win`, `-loss` en `-draw`, uit `outcomeOf`), zonder badge.
    Een schermlezer hoort de uitslag als "2 tegen 0" en daarna de uitkomst in woorden: de kleur is nooit het enige teken.
  - **Link:** met `href` is de hele regel de link, zoals bij `Match`: de tegenstander in de kleur van een link, de uitslag in de kleur van de uitkomst.
  - **Alleen gespeeld:** geen onderdeel voor een wedstrijd zonder uitslag; die blijft bij `Match`.
  - **Niet de `ShortMatch` van toen** (aangevuld 13 december 2026, #2035): op 14 november 2026 verviel een onderdeel met dezelfde naam (zie _Overal een `Match`, en `ShortMatch` vervalt_ in `site.md`).
    Dit onderdeel heeft geen datum, kent alleen gespeelde wedstrijden en is bedoeld voor een tabelcel.
    Voor een lijst met wedstrijden blijft `Match` de keuze.
  - **Geen koppelteken:** een clubnaam krijgt `hyphens: manual` (#1960).
- **Waarom:** de uitgeklapte rij van een speler op de kaart Doelpuntenmakers toont de wedstrijden waarin hij scoorde, en dat is een tabelcel met weinig ruimte.
  Dezelfde korte regel past overal waar de volledige wedstrijd te veel is.
- **Alternatieven:** een `Match` met een prop `compact` (de hele wedstrijd heeft dan twee heel verschillende vormen); een badge met de uitslag (zwaarder, en de kleur zou dan achter een vlak staan).
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): onder een doelpuntenmaker staat de `ShortMatch` niet meer in een tabelcel maar in een item van een lijst.

## Een rij van `TopScorersTable` opent met een pijl en toont de wedstrijden van de speler

- **Datum:** 12 december 2026
- **Besluit:** een rij met één speler die `matches` heeft, krijgt een pijl aan het einde.
  De pijl opent een rij eronder met de wedstrijden waarin de speler scoorde: de dag, de korte wedstrijdregel (`ShortMatch`) en de minuten.
  - **Een eigen eigenschap van de rij:** de rij is geen `Disclosure` in een cel, want een `<details>` kan geen tabelrij zijn.
    De pijl is een knop met `aria-expanded` en `aria-controls`, die een verborgen rij onder de rij toont.
  - **Pijl, geen punthaak:** dezelfde pijl als bij `Disclosure` (`arrow-down`, een halve slag gedraaid als de rij open is).
    Aan het einde van een rij, zonder koppen die kunnen sorteren, is hij niet te verwarren met een sorteerpijl.
  - **Zwak:** op een apparaat dat kan zweven staat de pijl op 60 procent, wat nog 3:1 haalt (WCAG 1.4.11).
    Gemeten in Chromium op 13 december 2026 (#2035): 3,34:1 in licht en 3,74:1 in donker.
    Hij is vol bij de aanwijzer op de rij, bij toetsenbordfocus en als de rij open is.
    Een apparaat zonder zweven toont hem altijd vol.
  - **Alleen een rij met één speler:** bij spelers met dezelfde plaats in één rij zou niet duidelijk zijn van wie de wedstrijden zijn.
    Zo'n rij en een rij zonder wedstrijden hebben een lege cel op die plaats, zodat de kolommen onder elkaar blijven.
    Met `showYears` of `showGoalsPerMatch` heeft elke speler een eigen rij, dus dan krijgt ook een speler die een plaats deelt een pijl (aangevuld 13 december 2026, #2035).
  - **Naam van de pijl:** alleen een `aria-label`, geen `title` met dezelfde tekst (#2035).
  - **De kolom van de plaats heeft één breedte** (3 rem) in een tabel met zulke rijen, zodat het getinte blok begint waar de naam begint en de dagen onder de namen staan.
    In een smalle plek (minder dan 26 rem) is er geen ruimte om in te springen en neemt het blok de hele breedte.
  - **Zonder script geen pijl:** de knop komt pas op de client, de rij van de wedstrijden blijft verborgen en de tabel is gewoon de tabel van voorheen.
    `ShowAll` toont zonder script wel alles, maar hier zou de tabel met alle wedstrijden van alle spelers erg lang worden.
    De pagina van de speler heeft de wedstrijden ook (aangevuld 13 december 2026, #2035).
- **Waarom:** wie de doelpuntenmakers bekijkt, wil vaak weten in welke wedstrijden iemand scoorde, zonder naar zijn pagina te gaan.
  Een uitklapbare rij laat de lijst compact en houdt de wedstrijden op een tik afstand.
- **Alternatieven:** een `Disclosure` in de naamcel (de pijl zit dan niet aan het einde van de rij en de tabel breekt); altijd een volle pijl (drukker bij twintig rijen); een link naar de pagina van de speler als enige weg (een extra pagina voor iets kleins); alle rijen standaard open (te lang).
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): onder de pijl staat een lijst met per wedstrijd de datum en de doelpunten op een tweede regel, en de datum staat niet meer onder de namen.
  De pijl, de rij en het getinte blok blijven zoals hier.
- **Later:** zie _Het blok onder een doelpuntenmaker begint ook op een telefoon bij de naam_ (13 december 2026, #2087): het blok neemt niet meer onder 26 rem de hele breedte, maar pas onder 14 rem.
- **Later:** op papier staan de pijl en haar kolom er niet (14 december 2026, #2111).
  Een geopende rij staat er wel; zie _Op papier staan geen knoppen of menu's, en wat je koos, staat er als tekst_.

## Past een waarde niet naast haar term of antwoord, dan staat ze eronder

- **Datum:** 13 december 2026
- **Besluit:** een uitgelijnde `DescriptionList` en de uitslag van `QuizQuestion` houden twee delen naast elkaar tot er geen ruimte is (#1795).
  - In `DescriptionList` staat de waarde onder de term als ze niet op één regel naast die term past, en een woord dat langer is dan de regel breekt af.
    Een lange waarde bij gewone tekst gaat daardoor ook onder de term, in plaats van ernaast over meer regels te lopen.
  - In `QuizQuestion` gaat het percentage onder het antwoord als voor het antwoord minder dan 8 em overblijft.
    "Jouw keuze" gaat als geheel naar de volgende regel, en breekt alleen af waar de regel smaller is.
- **Waarom:** met de tekst van de browser op 200 procent was de pagina "Alles wat we van je bewaren" op 320 pixels 200 pixels te breed door een e-mailadres.
  De uitslag van een Fantest was 23 tot 43 pixels te breed.
  Dit is de regel van #1791 tot en met #1793: eerst afbreken, dan onder elkaar, en niets verbergen.
- **Alternatieven:** de waarde naast de term laten en in elk woord afbreken (een adres staat dan met een paar letters per regel).
  De lijst op een smalle kaart altijd onder elkaar zetten (dan verandert ook de gewone tekst op een telefoon).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.

## Onder een doelpuntenmaker staat een strafschop als "str.", en de wedstrijden vouwen mee met de plek

- **Datum:** 13 december 2026
- **Besluit:** de wedstrijden onder een rij van `TopScorersTable` krijgen de doelpunten als lijst (`minutes`: per doelpunt de minuut als tekst en of het een strafschop was), niet als één tekst (#2035).
  - **Strafschop:** na de minuut staat "str.", als `abbr` voor "Strafschop", zoals in `Match`.
    Een schermlezer hoort ", strafschop".
    Is de minuut onbekend, dan staat er "minuut onbekend str.".
  - **Legenda:** staat er in een geopende rij een strafschop, dan staat onder die wedstrijden "str.: strafschop".
  - **Eén regel:** een minuut en haar "str." staan op dezelfde regel, en de cel breekt alleen af tussen twee doelpunten.
    Van "minuut onbekend" houdt alleen het laatste woord vast aan "str.".
  - **Plek:** het blok met de wedstrijden maakt de tabel niet breder (`container` op het blok, hoogstens zo breed als wat je van de tabel ziet, en `position: sticky`).
    Onder 18 rem staat de dag boven de wedstrijd, en onder 12 rem staan ook de minuten eronder.
    Een schermlezer hoort dag en minuten één keer: de kolom of de regel in de cel van de wedstrijd is verborgen.
- **Waarom:** een strafschop is zo op de hele site te herkennen.
  Met drie kolommen schoof de tabel op een telefoon van 320 pixels zijwaarts zodra een rij openging (279 pixels in een blok van 254).
- **Alternatieven:** de minuten als tekst met "str." erin (dan hoort een schermlezer "str." en ontbreekt de afkorting); "strafschop" voluit in de kolom; de datumkolom altijd weglaten (op een breder scherm staat hij goed); de tabel in het blok omzetten naar blokken met CSS (dan kan een browser de tabel voor een schermlezer verliezen).
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): er zijn geen kolommen meer die meevouwen, en `minutes` heet nu `goals`.
  "minuut onbekend" vervalt, en "str." staat achter de stand (zie _"str." staat onder een doelpuntenmaker achter de stand_).
  De legenda en het blok dat de tabel niet breder maakt, blijven.

## Een ranglijst kan plaats en naam vastzetten terwijl de cijfers schuiven

- **Datum:** 13 december 2026
- **Besluit:** een ranglijst die al haar kolommen nodig heeft, kan met `stickyColumns` van `DataTable` `#` en de rijkop vastzetten en de cijfers laten schuiven (#2043).
  De tabel kiest dat zelf, en zonder die keuze verandert er niets.
  - **Alleen waar ruimte is:** een containervraag op het vlak om de tabel zet pas iets vast als het vlak minstens 14 em breed is.
    Een maat in em groeit mee met de tekst van de browser.
    Op een telefoon van 320 pixels staat er dus wel iets vast, en met de tekst op 200 procent niet.
    Het werkt zonder JavaScript.
  - **De namen krijgen hoogstens 65 procent van het vlak**, met plaats erbij, zodat er altijd cijfers te zien zijn.
    Waar het past, is de kolom van de namen 8 em, zodat "sc Heerenveen" op één regel staat en alleen een lange naam afbreekt.
  - **Een woord van een naam breekt nooit middenin**, ook niet waar niets vaststaat.
    Is het langste woord breder dan die 65 procent, dan wordt de kolom zo breed als dat woord.
    Daarom heeft de kolom geen grootste breedte: een woord dat niet mag breken, zou over de cijfers heen steken.
    Pas bij een woord dat bijna zo breed is als het vlak, zijn de cijfers niet meer te zien; de namen van clubs zijn veel korter.
  - **Alleen waar er iets te schuiven is:** een tabel die past, ziet eruit als elke andere.
    De regels hangen aan de `tabindex` die het vlak alleen dan heeft, en zonder JavaScript altijd.
  - **De vaste cellen blijven onder de balken van de pagina:** het vlak houdt hun `z-index` voor zich (`isolation: isolate`).
  - **De kolom van de plaats heeft een breedte die zonder script bekend is:** `DataTable` geeft het aantal cijfers van de laatste plaats mee.
    Daaraan weet de naam hoe ver van de linkerkant hij moet staan.
  - **De lijnen tussen de rijen zijn dan randen van de cellen** (`border-collapse: separate`).
    Met samengevoegde randen blijft de lijn achter als een vaste cel schuift, onder andere in Safari.
  - **Een kaart geeft haar achtergrond mee** (`--hf-card-background`), zodat de vaste cellen dicht zijn op elk vlak van de kaart.
  - **Een link of knop onder de vaste kolommen** heeft een `scroll-margin`, zodat de browser hem tevoorschijn schuift als hij de focus krijgt (2.4.11).
- **Waarom:** in een ranglijst vergelijk je cijfers, en zonder naam weet je niet van welke club ze zijn.
  Met grote tekst op een telefoon zou een vaste naam bijna het hele vlak innemen.
- **Alternatieven:** de hele tabel laten schuiven, zoals andere brede tabellen; kolommen achter "Toon meer".
  De ruimte meten met JavaScript (werkt niet zonder script) of kijken naar de breedte van het venster (een tabel in een smalle kolom telt dan niet).
  Vaste breedtes voor beide kolommen (een tabel die past ziet er dan anders uit dan andere).
  Een lang woord middenin breken, zoals in andere tabellen (een naam leest dan slechter).
  De lijnen bij samengevoegde randen met een schaduw tekenen (weg in geforceerde kleuren).
- **Later:** de `scroll-margin` werkt alleen als de knop buiten het vlak staat.
  Zie _Een sorteerknop met focus is met zijn focusrand helemaal te zien_ (13 december 2026, #2051).
- **Later:** een tabel die zonder de kleinste breedte van de naam past, schuift sinds 14 december 2026 niet meer.
  Zie _Een tabel met vaste kolommen schuift niet als ze in haar vlak past_ (#2079).
- **Later:** op papier staat niets vast (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.

## De namen van de vlakken in `BarChart` hebben zeven breedtestappen

- **Datum:** 13 december 2026
- **Besluit:** `barChartSliceSteps` heeft zeven stappen, elk genoemd naar de breedte van de grafiek waarop hij begint: `from0`, `from8`, `from12`, `from18`, `from20`, `from32` en `from56` (#2029).
  - **De breedtes** zijn in rem, dus ze volgen de tekstgrootte: met tekst op 200 procent telt een grafiek als half zo breed.
    8, 12, 18, 20 en 32 rem zijn breedtes die de grafiek al had voor zijn getallen (#1794).
  - **Rijen en grootte:** onder 32 rem vijf rijen en namen van 10,5 pixels, vanaf 32 rem namen van 12 pixels, en vanaf 56 rem vier rijen.
    De naamzone wordt dus niet hoger dan voorheen.
  - **De klassen** van een naam volgen de stap: `hf-bar-chart-name-off-<stap>` en `-end-<stap>`, en elke stap in de CSS toont weer wat de stap ervoor wegliet.
  - **`readerLetterSpacing`,** de 0,12 em van WCAG 1.4.12, komt uit het pakket, zodat een pagina de breedte van een naam er ook mee telt.
- **Waarom:** met alleen een stap onder 32 rem rekende de pagina voor een plot van 254 pixels, terwijl die met tekst op 200 procent maar ongeveer 6 rem breed is.
  De twee extra breedtes, 18 en 20 rem, houden op gewone telefoons zoveel mogelijk namen.
- **Alternatieven:** de browser de namen laten meten (flikkert en werkt niet zonder JavaScript); minder stappen (op een telefoon van 360 tot 430 pixels staan er dan minder namen); container queries in em (volgen de tekst van de kaart, niet die van de lezer).
- **Nadeel:** een pagina geeft zeven sets rijen mee in plaats van drie, en de CSS heeft per stap een eigen blok.

## Onder een doelpuntenmaker is de wedstrijd de rijkop, en die ziet eruit als een gewone cel

- **Datum:** 13 december 2026
- **Besluit:** in de wedstrijden onder een rij van `TopScorersTable` is de cel met de wedstrijd de rijkop (`th scope="row"`) (#2049).
  De datum en de minuten blijven `td`, en de kolommen en hun volgorde blijven zoals ze zijn.
  - **Geen verschil voor wie kijkt:** de rijkop is niet halfvet, lijnt uit en breekt af als de cellen ernaast.
    `top-scorers-table.css` neemt terug wat een `th` krijgt, en wat `data-table.css` aan de rijkoppen van een tabel met balk geeft.
- **Waarom:** wie met een schermlezer door de kolom Minuten gaat, hoort zo bij welke wedstrijd een minuut hoort.
  De wedstrijd zegt waar een regel over gaat, en die cel is op elke breedte te zien.
  De kleine tabel hoort rustig te blijven onder de namen.
- **Alternatieven:** de datum als rijkop, maar die kolom verdwijnt in een smal blok; een halfvette rijkop, zoals andere rijkoppen.
- **Later:** zie _De wedstrijden onder een rij kunnen de competitie noemen, en het bijschrift is te kiezen_ (13 december 2026, #2060): met een competitie heeft de tabel onder een rij geen kolom Datum, en zijn de kolomkoppen niet te zien.
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): deze beslissing vervalt, want er is geen kleine tabel en geen rijkop meer.
  Elk item begint met de wedstrijd, dus een schermlezer hoort nog steeds bij welke wedstrijd een minuut hoort.

## Een sorteerknop met focus is met zijn focusrand helemaal te zien

- **Datum:** 13 december 2026
- **Besluit:** krijgt een knop of link met het toetsenbord de focus, dan staat hij met zijn focusrand helemaal naast de vaste kolommen (#2051).
  - **`TableScroll` schuift het vlak zelf.**
    Een browser schuift niet naar een knop die binnen het vlak staat, ook al ligt er een vaste cel overheen.
    Het vlak meet waar de vaste cellen ophouden en schuift tot de knop er met zijn rand naast staat.
  - **Alleen bij focus van het toetsenbord** (`:focus-visible`): bij een druk met de muis zou de knop onder de aanwijzer wegschuiven, en dan gaat de klik verloren.
  - **Alleen in een rij met een vaste cel:** een tabel die past, een tabel zonder `stickyColumns` en de focus in een vaste cel veranderen niets.
  - **Zonder JavaScript** blijven de vaste kolommen werken, en er zijn dan geen sorteerknoppen.
    De `scroll-margin` blijft staan voor een link die buiten het vlak staat.
- **Waarom:** WCAG 2.4.11 vraagt alleen dat de knop niet helemaal verborgen is, maar een half pictogram van 24 pixels herken je niet.
  Gemeten in Chromium en WebKit op 320 en 390 pixels, met en zonder de tekstafstand van 1.4.12, krijgt zo geen sorteerknop de focus terwijl hij deels verborgen is.
- **Alternatieven:** alleen het minimum van 2.4.11; `scroll-padding` op het vlak (CSS kent de breedte van de vaste kolommen niet: bij een proef bleef met de tekstafstand van 1.4.12 2 pixels verborgen, en de tabel sprong terug naar het begin als de focus in de vaste kolom kwam).
- **Later:** het vlak schuift sinds 17 december 2026 ook naar een knop of link die half in beeld staat, in elke tabel, ook zonder vaste kolommen, en een sorteerknop is nooit breder dan het vlak.
  Zie _Een sorteerknop staat met zijn focusrand binnen het vlak van de tabel_ (#2069).

## Een tabel met tekst kan een rustige rijkop hebben, en twee regels met dezelfde rijkop

- **Datum:** 13 december 2026
- **Besluit:** een `DataTable` met `appearance="text"` krijgt twee opties (#2059).
  - `quiet` op de eerste kolom: de rijkoppen zijn klein, niet vet en in de rustige kleur.
    Het blijven rijkoppen.
  - `id` op een regel: twee regels met dezelfde `header` blijven uit elkaar, ook na sorteren.
    Zonder `id` doet de `header` dat, zoals eerst.

  In een regel met een rustige rijkop breekt de naam van een speler in een cel alleen tussen woorden, zoals in een rijkop.
  Past de tabel dan niet, dan schuift ze in haar eigen blok.

- **Waarom:** in de tabel met alle hattricks gaat het om de speler en de wedstrijd, en de datum staat vooraan.
  Twee spelers kunnen in dezelfde wedstrijd een hattrick maken, en dat is gebeurd.
  Die twee regels hebben dezelfde datum.
  Op een telefoon van 320 pixels breed brak een lange naam midden in een woord.
- **Alternatieven:** namen in elke cel van elke tabel met tekst zo laten breken, maar dat verandert tabellen waar niemand om vroeg; de halfvette rijkop van andere tabellen; de speler als rijkop, maar de datum staat in de eerste kolom; de naam van de speler achter de datum zetten, dan staat hij er twee keer; een eigen tabel in de site.

## De wedstrijden onder een rij kunnen de competitie noemen, en het bijschrift is te kiezen

- **Datum:** 13 december 2026
- **Besluit:** `TopScorersTable` krijgt twee opties voor de wedstrijden onder een rij (#2060).
  Zonder de twee verandert er niets.
  - `competition` op een wedstrijd: de competitie staat achter de datum.
    Heeft een speler zo'n wedstrijd, dan staan datum en competitie op elke breedte boven de wedstrijd.
    De kolom Datum valt dan weg, en de kolomkoppen zijn alleen voor schermlezers.
  - `matchesCaption` op een speler: het verborgen bijschrift van de wedstrijden onder die rij.
    Zonder staat er "De wedstrijden waarin <naam> scoorde".
- **Waarom:** in een lijst over alle seizoenen zegt de datum niet in welke competitie de wedstrijd was.
  Een kolom ernaast past niet op een telefoon, en boven de wedstrijd past de competitie altijd.
  "Waarin hij scoorde" klopt niet bij de zeges die iemand besliste.
- **Alternatieven:** een kolom Competitie; de competitie achter de wedstrijd; een eigen component voor de matchwinnaars.
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): de competitie staat achter de datum op de tweede regel, onder de wedstrijd, en `matchesCaption` is de naam van de lijst.
  Zonder `matchesCaption` blijft die naam "De wedstrijden waarin <naam> scoorde".

## Een kolom van een tabel met cijfers kan onder de naam komen te staan

- **Datum:** 13 december 2026
- **Besluit:** een kolom van `DataTable` met cijfers kan als `{ fold: true, name }` worden gegeven (#2075).
  Zo'n kolom heeft een korte tekst, zoals jaren.
  - Waar de tabel minder dan 27,5rem breed is, verdwijnen de kop en de cellen, en staat de tekst onder de rijkop in kleine grijze tekst.
    Daar kun je niet op de kolom sorteren.
  - Waar de tabel ruimte heeft, is het een kolom die links begint en niet afbreekt.
  - Een tabel zonder zo'n kolom verandert niet.
- **Waarom:** de grens van 44rem voor een tabel met tekst is te hoog: in de bredere hoofdkolom van een pagina is de tabel hoogstens ongeveer 43rem.
  Met 27,5rem is de kolom er ook op het smalste scherm met twee kolommen, met een schuifbalk van het venster.
  Bij een smallere tabel schuift hij met vijf kolommen cijfers opzij.
- **Alternatieven:** de grens van 26rem, die de kolom Jaren van de topscorers gebruikt (dan schuift de tabel tussen 26 en 27,5rem in haar vlak); de grens van 44rem; de kolom Jaren in een eigen tabel in de site.

## Op een breed scherm zijn de rondjes op het veld van een wedstrijd 48 pixels

- **Datum:** 13 december 2026
- **Besluit:** in een venster van minstens 52 rem breed en 32 rem hoog is een rondje op `MatchPitch` 3 rem, 48 pixels, rechtop en liggend (#2073).
  Het rugnummer is daar 1 rem.
  In het beheer is het 0,9375rem, omdat de tekst daar kleiner is.
  Bij een drukke formatie (5 spelers in een rij, of 5 rijen) is het rondje daar 2,5 rem en blijft het nummer zoals het was.
  Met 6 of meer spelers in een rij is het rondje ook daar 2 rem, 32 pixels, rechtop en liggend.
  Een veld van hoogstens 18 rem houdt ook in zo'n venster de maten van een smal scherm.
  De grens is die van het venster waarin de pagina twee kolommen heeft, niet de breedte van het veld.
  Namen, merken, de ring, de wissels, `PitchSketch` en een losse `PitchPlayer` veranderen niet.
- **Waarom:** zo heeft het nummer ruimte, en op een breed scherm is die er.
  Op een bureaublad is het veld vaak niet breder dan op een grote telefoon.
  Aan het veld zie je dus niet welk van de twee het is.
  Bij 5 spelers in een rij is er op het smalste veld met twee kolommen weinig ruimte per speler, en daar past 48 pixels met merken niet.
  Dat veld is 334 pixels breed, en bij 6 in een rij heeft een speler er ongeveer 49.
  Een rondje van 40 pixels met aan beide kanten een merk is ongeveer 53 pixels breed, dus merken van buren overlappen.
  Met 32 pixels is dat 45, en dat past.
  Bij 7 in een rij, ongeveer 42 pixels per speler, kunnen merken elkaar ook bij 32 pixels raken, net als op een telefoon.
  In de kopie van acceptatie van 13 december 2026 hebben 26 van de 308 opstellingen 6 of meer spelers in een rij.
  Onder 18 rem steken de grotere rondjes uit het veld, en op de pagina van een wedstrijd is het veld in twee kolommen nooit zo smal.
  Nagekeken in Storybook op vensters van 832 en 1280 pixels, met 4-2-3-1, 5-3-2 en 4-1-2-1-2: geen rondje of merk raakt een ander, ook niet met alle merken bij elke speler.
- **Alternatieven:** 44 pixels; een regel op de breedte van het veld (een container query); bij een drukke formatie 32 pixels houden, of ook 48; 40 pixels ook bij 6 of meer in een rij en de uitzondering noemen.
- **Later:** zie _Met 6 of meer spelers in een rij steken de merken op een smal veld minder uit_ (20 december 2026, #2236): merken van buren raken elkaar niet meer met 7 in een rij op een telefoon van 390 pixels.
- **Later:** zie _Het liggende veld loopt in een kaart tot de randen en toont namen in vakken van 76 pixels_ (23 december 2026): de grotere rondjes gelden alleen nog op het rechtopstaande veld; liggend zijn ze 40 pixels.

## Een rustige rijkop houdt geen ruimte voor zeven tekens

- **Datum:** 13 december 2026
- **Besluit:** in een `DataTable` met tekst houdt een rijkop met `quiet` geen ruimte voor zeven tekens (#2072).
  De kop van die kolom breekt niet midden in zijn woord.
  Nu is dat alleen de datum in de tabel met alle hattricks.
- **Waarom:** die tabel was op een telefoon van 390 pixels 339 pixels breed in een vlak van 324.
  De datum breekt al vóór het jaar, dus de ruimte van een seizoen zoals `2025/26` was niet nodig.
  Zo blijven alle kolommen en het sorteren.
- **Alternatieven:** de wedstrijd onder de datum zetten, dat ook op 320 pixels past maar het sorteren op Wedstrijd daar kost.

## Balken in een tabel met tekst kunnen er alleen op een breed vlak staan

- **Datum:** 13 december 2026
- **Besluit:** een kolom van een `DataTable` met tekst kan `bar: 'wide'` hebben (#2072).
  De balken staan er dan alleen waar de tabel minstens 26 rem breed is.
  Daaronder is de kolom als elke andere: geen balk, en de getallen aan het begin.
  De tabel meet haar eigen vlak, dus er is geen `BarPlace` om haar heen nodig.
  Een cel geeft haar aandeel als `share`, en de tabel zet de balk na het sterretje van een voetnoot.
- **Waarom:** bij de clubtopscorers stonden op 390 pixels met balken 26 van de 37 rijen op meer dan één regel.
  26 rem is de grens die de topscorerstabel met de kolom Jaren ook heeft.
  Met het sterretje vóór de balk beginnen alle balken op één lijn.
  Zonder `BarPlace` blijft de ruimte rond de tabel zoals ze was.
- **Alternatieven:** ook balken op een telefoon; het sterretje achter de balk, met bij de andere rijen dezelfde ruimte leeg.
- **Later:** zie _Een kolom met getallen in een tabel met tekst staat rechts_ (22 december 2026, #2385): onder 26 rem is er nog geen balk, maar de getallen staan ook daar aan het eind.

## Een lang woord in een kop mag bij tekst op 200% met een streepje breken

- **Datum:** 13 december 2026
- **Besluit:** bij tekst op 200% mag een lang woord in een kop met een streepje breken, en we passen de koppen daar niet voor aan (#2072).
- **Waarom:** een woord als "Scheidsrechters" past dan niet op één regel, dus het moet ergens breken.
  Gemeten in Chromium op macOS.
- **Alternatieven:** kleinere koppen bij grote tekst.

## Het veld van een seizoen is een eigen component en ligt nooit

- **Datum:** 13 december 2026
- **Besluit:** `SeasonPitch` tekent onze helft rechtop, met `PitchLines`, `PlayerDisc` en `pitchLayout` van het wedstrijdveld (#2074).
  Het heeft een eigen container, dus het gaat niet liggen op een brede kaart.
  De tabel per plek is `SeasonPitch.Table`.
  Die schuift in haar eigen blok als ze niet past, en breekt een naam alleen tussen de woorden.
- **Waarom:** `MatchPitch` gaat over één wedstrijd, met merken, wissels en een tweede ploeg.
  Op een telefoon met tekst op 200% is de tabel breder dan de kaart, en de pagina mag niet opzij schuiven.
- **Alternatieven:** een stand van `MatchPitch` (nog een reeks uitzonderingen in een groot component); de tabel als `DataTable` in de site (die kent geen groepen van rijen); de kolommen laten afbreken (de koppen en namen breken dan in losse letters).

## Op het veld van een seizoen is het rondje overal 48 pixels, met een kleiner "%"

- **Datum:** 13 december 2026
- **Besluit:** een rondje op `SeasonPitch` is 48 pixels, ook op een telefoon.
  Het getal is 13 pixels en het "%" 0,72 keer zo groot.
  Alleen in een kolom die smaller is, zoals met grotere letters, worden rondje, ring en getal samen kleiner.
  Ook het percentage van de tweede naam wordt dan kleiner in plaats van af te breken.
- **Waarom:** "100%" past niet ruim in 44 of 48 pixels met een "%" op gewone grootte.
  Met vijf spelers in een rij en tekst op 200% is een kolom smaller dan 48 pixels.
  De tabel geeft dezelfde cijfers dan op volle grootte.
- **Alternatieven:** 44 pixels; 48 pixels met een "%" op gewone grootte; 52 pixels.

## `MatchNeighbours` toont de uitslag als `ShortMatch`

- **Datum:** 13 december 2026
- **Besluit:** de uitslag van de vorige en de volgende wedstrijd in `MatchNeighbours` is een `ShortMatch` zonder eigen link: de link om de regel blijft die van `MatchNeighbours` zelf, met de pijl.
  - **Volgorde:** de thuisclub staat eerst, zoals overal waar een uitslag staat.
    Bij een uitwedstrijd begint hij met de doelpunten van de tegenstander: "Testdorp FC uit 3–0" na een 0–3.
    Daarvoor stond hij vanuit ons gezien.
  - **Strafschoppen:** `ShortMatch` krijgt de eigenschappen `penaltiesFor` en `penaltiesAgainst`, allebei of geen.
    De uitkomst en de kleur volgen dan de strafschoppen, zoals bij `Match`.
    De regel toont de stand na de verlenging; een schermlezer hoort ook de strafschoppen ("na strafschoppen 5 tegen 4").
  - **Zonder uitslag:** een wedstrijd zonder uitslag blijft zoals hij was: de datum of een woord, zonder kleur.
  - De klasse `hf-match-neighbours-score` bestaat niet meer.
- **Later:** 14 december 2026: na strafschoppen toont de regel ook de stand daarvan (zie _`ShortMatch` toont na strafschoppen ook de stand van de serie_).
- **Waarom:** de uitslag in een korte regel was een tweede uitvoering van wat `ShortMatch` doet, met een andere volgorde en andere verborgen woorden.
  Eén onderdeel houdt de volgorde en de woorden overal gelijk.
- **Alternatieven:** de uitslag vanuit ons gezien houden (twee volgordes op één site); `MatchNeighbours` bij een shoot-out zijn eigen regel laten (dan blijft de dubbele code).

## Op een te smal veld breken de rijen in regels van twee

- **Datum:** 13 december 2026
- **Besluit:** is het rechtopstaande veld van `MatchPitch` te smal voor de formaties, dan breekt elke rij van drie of meer spelers in regels van hoogstens twee (#2083).
  - Dat geldt voor beide ploegen en voor het halve veld.
    De regels lopen op het scherm van links naar rechts en van boven naar beneden, en een speler die alleen overblijft, staat in het midden.
  - Tussen twee rijen van de formatie is meer ruimte dan tussen twee regels van één rij.
  - In die ruimte staat een korte liggende streep in het midden, een derde van het veld breed, in de kleur van de lijnen van het veld.
    Tussen de twee regels van één rij staat hij niet, en op een veld dat niet breekt ook niet.
    Hij staat ook tussen de doelman en de rij voor hem, en op het halve veld net zo.
    Het is een `li` met `aria-hidden`, dus een schermlezer hoort hem niet.
  - Een rij van twee breekt niet, maar staat in dezelfde twee kolommen als de andere regels.
    Op haar gewone plek raken de merken van de twee spelers elkaar bij tekst op 200%.
  - De grens staat in rem, dus ze volgt de tekstgrootte van de browser: een veld onder 12 rem, of onder 15 rem met vijf of meer spelers in een rij.
    Bij gewone tekst is het veld op 320 pixels 15,75 rem, dus daar verandert niets.
  - Tussen 12 en 13 rem, zoals op 390 pixels met tekst op 150%, steken de merken 0,3 in plaats van 0,4 rem uit, zodat die van twee buren elkaar niet raken.
  - `pitchLayout` geeft elke speler een plek in de regels, en CSS kiest met een container query op de breedte van het veld.
    Er is geen script dat meet, en wat een schermlezer hoort, blijft per ploeg één lijst in de volgorde van de opstelling.
- **Waarom:** de rondjes en merken groeien mee met de tekst, maar het veld wordt juist smaller.
  Met regels van twee groeit alles mee, ligt niets over elkaar en krijgen de namen meer ruimte.
  Met die regels onder elkaar zie je alleen aan de ruimte niet goed waar een rij ophoudt, en daar helpt de streep bij.
  Ook de doelman krijgt er een, want een speler die overblijft, staat net als hij alleen in het midden.
  De streep haalt op het veld minstens 3,6:1 in licht en 6,7:1 in donker.
  Gemeten in Chromium en WebKit op 320, 375 en 390 pixels, met tekst op 150 en 200%.
  De formaties waren 4-3-3, 4-4-2, 4-2-3-1, 3-5-2, 5-3-2, 4-6, 6-3-1, 3-7, 2-7-1 en 4-1-2-1-2.
  Elke speler had alle merken, met korte en met verzonnen lange namen.
  Daar raakt niets elkaar en steekt niets uit het veld.
  Op 390 pixels met tekst op 150% staan 4-3-3 en 4-4-2 in hele rijen.
- **Nadeel:** waar de rijen breken, is het veld ongeveer de helft tot twee derde hoger, en de formatie is minder snel te zien.
  Een formatie met hoogstens drie spelers in een rij breekt bij dezelfde grens als een met vier.
  Een veld van 15 rem of meer breekt niet, ook niet met zes of zeven in een rij, omdat het veld bij gewone tekst niet mag veranderen.
- **Alternatieven:** de rondjes niet laten meegroeien (dan groeit het rugnummer niet, en bij 5 of meer in een rij blijft er overlap); het veld opzij laten schuiven (op een telefoon zie je dan ongeveer de helft, of minder); bij grote tekst een lijst in plaats van het veld (die lijst heeft dan ook alle merken nodig); met een script meten; alleen meer ruimte tussen de rijen, zonder streep; geen streep onder de doelman.

## De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel

- **Datum:** 13 december 2026
- **Besluit:** onder een rij van `TopScorersTable` staan de wedstrijden als `List` met `lines` (#2087).
  Elk item heeft twee regels: de `ShortMatch`, en daaronder in kleine rustige tekst de datum, de competitie als die er is en per doelpunt wat we weten.
  - **Ook op de pagina Matchwinnaars,** want het is hetzelfde onderdeel.
    Een zege toont daar alleen het doelpunt dat haar besliste, zoals voorheen.
  - **Delen:** een middelpunt, dat een schermlezer niet hoort, scheidt de delen van de tweede regel.
    De regel breekt alleen af na een middelpunt; alleen een competitie die breder is dan de regel breekt ook in zichzelf.
  - **Smal:** de ruimte links en rechts in het blok wordt kleiner in een heel smal blok, zodat de datum met tekst op 200 procent heel blijft.
- **Waarom:** met per doelpunt een minuut en een stand passen drie kolommen niet meer op een telefoon, en twee regels per wedstrijd lezen rustiger.
  Elk item begint met de wedstrijd, dus wie met een schermlezer leest, hoort nog steeds bij welke wedstrijd een minuut hoort.
  De kolomkoppen en het lopen door een kolom vervallen.
- **Alternatieven:** een vierde kolom Stand in de tabel; op de pagina Matchwinnaars de tabel houden, met twee vormen om te onderhouden.
- **Later:** zie _Een zege onder de kaart Matchwinnaars staat als wedstrijd, met daaronder datum, speler en minuut_ en _Een matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd_ in `redactie.md` (13 december 2026, #2096): op de pagina Matchwinnaars staat geen stand meer achter de minuut, want die is de uitslag.

## Onder een doelpuntenmaker begint de tweede regel met de datum, zonder dag van de week

- **Datum:** 13 december 2026
- **Besluit:** de datum is het eerste deel van de tweede regel, zonder dag van de week en altijd met het jaartal ("9 aug 2009") (#2087).
  Dat geldt op de kaart van een seizoen en op de pagina Matchwinnaars, ook voor een wedstrijd van dit jaar.
  Andere plekken op de site veranderen niet.
- **Waarom:** aan de datum zie je of een wedstrijd aan het begin of het eind van het seizoen viel en hoeveel tijd ertussen zat.
  De dag van de week voegt daar weinig aan toe.
  Het jaartal blijft ook onder een seizoen: je ziet niet altijd welk seizoen is gekozen, en "24 jun" leest vreemd bij een wedstrijd uit juni 1995.
  Sinds 1990/91 telden we 1.867 keer een speler die in een wedstrijd scoorde: 87% is één doelpunt, 11% twee, en 33 keer drie of meer.
  Met jaartal past de regel op 320 pixels in 98% van de gevallen; anders breekt hij tussen twee delen.
- **Alternatieven:** geen jaartal onder een seizoen (eerst gekozen en dezelfde dag ingetrokken; de regel paste dan op 8 keer na altijd); met dag van de week en jaartal, zoals eerst (past op 320 pixels in 97% van de gevallen); geen datum (dan zie je niet wanneer de wedstrijd was, en niet elke wedstrijd heeft een pagina); de datum op een eigen regel (elk item wordt hoger).

## De stand na een doelpunt staat onder een doelpuntenmaker zoals in het verloop van een wedstrijd

- **Datum:** 13 december 2026
- **Besluit:** na de minuut staat de stand na het doelpunt: de thuisclub eerst, vet, in de kleuren van een uitkomst voor sc Heerenveen, en alleen als hij zeker is (#2087).
  Een schermlezer hoort "Minuut 78, stand 2 tegen 1, voor", "gelijk" of "achter".
  - **Zeker:** elk doelpunt van de wedstrijd heeft een minuut en de doelpunten van beide clubs samen zijn de uitslag.
    Het is de regel van de pagina van een wedstrijd, ook voor de volgorde in dezelfde minuut; beide staan in `apps/site/src/goal-score.ts`.
  - **Zeker zonder minuten:** geen doelpunt van de wedstrijd heeft een minuut, de tegenstander scoorde niet en elk doelpunt is van deze speler.
- **Waarom:** de stand zegt wat een doelpunt opleverde, en met een onzekere volgorde zou hij fout zijn.
- **Alternatieven:** altijd sc Heerenveen eerst (botst met de uitslag erboven); een gewone, niet vette stand (dan valt een gelijke stand weg in de rustige tekst).
- **Later:** zie _De stand na een doelpunt is in een lijst met wedstrijden gewone tekst_ (14 december 2026, #2099).
  De stand is niet meer vet en niet gekleurd; wat hier staat over de zekerheid en de schermlezer blijft gelden.

## Een onbekende minuut laten we onder een doelpuntenmaker weg

- **Datum:** 13 december 2026
- **Besluit:** zonder minuut staat er alleen de stand (#2087).
  Weten we die ook niet, dan staat het doelpunt er niet apart.
  Is van geen enkel doelpunt een minuut of een stand bekend en scoorde de speler vaker dan één keer, dan staat er "2 doelpunten".
- **Waarom:** de stand die het doelpunt opleverde zegt genoeg.
  Weten we die ook niet, dan zegt het item al dat de speler in deze wedstrijd scoorde.
  Op 13 december 2026 hadden 59 van de 1.867 regels geen minuut, waarvan 58 in 2008/09.
- **Alternatieven:** "minuut onbekend", zoals eerst.

## "str." staat onder een doelpuntenmaker achter de stand

- **Datum:** 13 december 2026
- **Besluit:** bij een strafschop staat "str." achter de stand, of achter de minuut als er geen stand is (#2087).
  Zonder beide staat er alleen "str.".
- **Waarom:** op de rest van de site staat "str." achteraan bij een doelpunt, na de naam.
  Hier sluit de stand het doelpunt af.
- **Alternatieven:** meteen na de minuut, zoals eerst in de tabel.

## Het blok onder een doelpuntenmaker begint ook op een telefoon bij de naam

- **Datum:** 13 december 2026
- **Besluit:** het getinte blok met de wedstrijden begint bij de naam van de speler, ook op een telefoon (#2087).
  - Onder 26 rem is de kolom van de plaats 2,25 rem in plaats van 3 rem, met ruimte voor twee cijfers.
  - Onder 14 rem, zoals met tekst op 200 procent, neemt het blok de hele breedte.
- **Waarom:** met een lijst in plaats van drie kolommen is er ook op een telefoon ruimte om in te springen, en zo horen de wedstrijden zichtbaar bij de speler.
  Op 320 pixels is de tabel 254 pixels breed, en het blok dan 218 pixels.
- **Alternatieven:** de hele breedte onder 26 rem, zoals eerst; de kolom ook op een telefoon 3 rem (neemt 12 pixels van de naam en van het blok af); inspringen tot 12 rem (bij 206 pixels werd de tabel dan 2 pixels te breed).

## De lijnen onder een doelpuntenmaker volgen het getinte blok, zonder lijn boven de eerste wedstrijd

- **Datum:** 13 december 2026
- **Besluit:** de lijst onder een doelpuntenmaker heeft alleen lijnen tussen de wedstrijden, niet boven de eerste (#2087).
  De uitzondering staat in `row-lines.css`.
  De lijnen hebben de lijnkleur van het zachte vlak: het blok zet `--hf-card-line` op `--hf-colour-border-surface-soft`, zoals een zachte kaart.
- **Waarom:** de grijze lijn van de witte kaart paste niet bij de blauwe tint, en de bovenste liep langs de rand van het blok.
  Het blok laat al zien waar de lijst begint.
- **Alternatieven:** een lijn boven elke rij, zoals elke andere lijst; de lijnkleur van de kaart houden.

## Een lijst met lijnen in een uitklapper heeft op een smalle telefoon met grote tekst minder ruimte aan de zijkanten

- **Datum:** 14 december 2026
- **Besluit:** staat er een `List` met `lines` in een `Disclosure`, dan is de ruimte links en rechts in een venster smaller dan 20em kleiner (#2096).
  De grens is die van een telefoon met grotere tekst; bij gewone tekst verandert er niets.
  De uitklapper zonder rand (`plain`) had die ruimte al niet.
- **Waarom:** op 320 pixels met tekst op 200 procent was zo'n regel 124 pixels breed, en een datum met haar punt tot 177 pixels.
  De datum brak dan middenin.
  Met minder ruimte is de regel 180 pixels.
  Dit geldt ook voor "Tegen ons" op een spelerspagina.
- **Alternatieven:** de datum laten breken; de rand van de uitklapper weghalen (dan ziet hij er ook bij gewone tekst anders uit); minder ruimte in elke uitklapper; minder ruimte in de kaart.
- **Later:** de kaart Tegen ons heeft sinds 14 december 2026 geen uitklapper meer (#2099); de regel geldt voor de andere uitklappers met zo'n lijst.

## Onder een speler zegt "erin" wanneer die inviel

- **Datum:** 13 december 2026
- **Besluit:** `TopScorersTableMatch` heeft een optioneel veld `cameOn`, met de minuut en de blessuretijd van de wissel (#2098).
  Het staat na de datum als "erin 70’" of "erin 45+2’", en "erin" breekt niet los van zijn minuut.
  Een schermlezer hoort "ingevallen in minuut 70".
  Zonder `cameOn` is de regel zoals hij was.
- **Waarom:** de regel staat in een smalle zijkolom, en "erin" is kort en zegt wat er gebeurde.
  Met een veld schrijft de tabel de minuut op dezelfde manier als die van een doelpunt, ook voor een schermlezer.
- **Alternatieven:** de pagina geeft zelf een tekst mee (dan staat de schrijfwijze van een minuut op twee plekken); "ingevallen 70’" (langer dan de zijkolom aankan naast de datum).

## De stand na een doelpunt is in een lijst met wedstrijden gewone tekst

- **Datum:** 14 december 2026
- **Besluit:** in elke lijst met deze vorm is de stand na een doelpunt gewone tekst van de tweede regel: niet vet en niet in de kleur van winst, gelijk of verlies (#2099).
  De uitslag op de eerste regel houdt zijn kleur, en het verloop op de pagina van een wedstrijd blijft zoals het is.
- **Waarom:** de uitslag erboven is al vet en gekleurd, en op de tweede regel trekt dat te veel aandacht.
- **Alternatieven:** alleen op de kaart Tegen ons (dan ziet dezelfde regel er op twee plekken anders uit).

## Een doelpunt in een lijst met wedstrijden is een `ShortGoal`

- **Datum:** 14 december 2026
- **Besluit:** het designsysteem heeft `ShortGoal`: de minuut met blessuretijd, de stand erna en "str.", met de woorden voor een schermlezer (#2099).
  De tabel met doelpuntenmakers, "Tegen ons" en de wedstrijden onder Matchwinnaars gebruiken hem.
  `hasShortGoal` zegt of er iets over een doelpunt te zeggen is.
  Wanneer een stand zeker is, rekent de site uit (`toldGoals` in `apps/site/src/scorer-matches.ts`).
  De tweede regel zelf blijft van wie hem tekent: de tabel in het designsysteem, de site met `MetaLine`.
- **Waarom:** de regels voor een doelpunt stonden op twee plekken en zouden op een derde komen.
  De tabel is deel van het designsysteem en kan niets uit de site gebruiken, dus het gedeelde deel staat in het designsysteem.
- **Alternatieven:** `TopScorersTable` ook de lijst op de spelerspagina laten tekenen (dan hoort bij een doelpunt een hele tabel); de regels twee keer schrijven; ook de tweede regel in het designsysteem zetten (een groter onderdeel dan dit issue vraagt).

## `ShowAll` kent ook een `List` met lijnen, alleen als direct kind

- **Datum:** 14 december 2026
- **Besluit:** `ShowAll` verbergt ook de regels van een `List` met `lines` na de eerste, als die lijst direct in het blok staat (#2099).
- **Waarom:** de kaart Tegen ons toont vijf wedstrijden en een knop.
  Een `TopScorersTable` heeft zelf zulke lijsten in zijn rijen, en die moeten heel blijven.
- **Alternatieven:** elke lijst met lijnen in het blok (verbergt dan ook wedstrijden in een geopende rij van een tabel); een eigen knop in de kaart (`ShowAll` doet dit al).

## De afbeelding van een kaart met een uitgeklapte tabel wordt zo breed als de tabel nodig heeft

- **Datum:** 1 december 2026
- **Besluit:** heeft de bezoeker op een kaart een tabel uitgeklapt, dan wordt de afbeelding zo breed als die tabel nodig heeft (#1852).
  Woorden, datums en getallen blijven heel: een regel breekt alleen bij een spatie of een streepje.
  Een kaart zonder uitgeklapte tabel geeft dezelfde afbeelding als eerst.
- **Waarom:** wie de tabel uitklapt, wil die kolommen op de afbeelding, en een afbeelding moet zonder de pagina te lezen zijn.
  Een plaatje kan niet schuiven, dus de eerste kolom werd op een telefoon zo smal dat een datum in stukjes brak.
- **Alternatieven:** de extra kolommen niet in de afbeelding zetten (ze toont dan minder dan het scherm); de afbeelding laten zoals ze is tot #723.
- **Keuzes bij het bouwen (14 december 2026):**
  - **Uitgeklapt** is een tabel in een open `Disclosure`, of een tabel waarvoor "Toon meer" aanstaat.
    Een andere tabel telt niet, ook niet als een breed scherm al haar kolommen toont.
  - **De kolommen van het scherm:** in een open uitklapper staan op de afbeelding de kolommen die het scherm toont.
    Op 1280 pixels viel bij Toeschouwers de kolom Competitie weg: het scherm toont haar daar zonder knop, maar de kaart op de afbeelding is smaller.
  - **Ruimte voor de rijkop:** een tabel die breder is dan de kaart, houdt 10em voor de rijkop, zodat een datum als "26 september 2026" op één regel blijft.
    Anders kreeg een datum een woord per regel, omdat zo'n tabel elke kolom zo smal mogelijk maakt.
    Elke rij op één regel was het alternatief: de afbeelding is dan breder, en de letters zijn op een telefoon kleiner.
  - **Verbreden** gebeurt in de kopie van de kaart buiten beeld (`openTables.ts`), in stappen.
    Een bredere kaart kan twee tabellen naast elkaar zetten, en dan is er opnieuw ruimte nodig.
    Het podium eindigt nu een schermbreedte vóór het begin van de pagina, zodat het ook breed nooit in beeld komt.
- **Later:** ook een kaart zonder uitgeklapte tabel kan nu een bredere afbeelding geven: zie _Op de afbeelding van een kaart breekt geen naam middenin_ (16 december 2026).

## `ShortMatch` toont na strafschoppen ook de stand van de serie

- **Datum:** 14 december 2026
- **Besluit:** na strafschoppen staat achter de uitslag van `ShortMatch` de stand van de serie, zoals "(4–5 n.s.)", in de volgorde van de clubs (#2072).
  Zo doet `Match` het ook.
  De stand heeft de kleur van de uitkomst, is niet vet en mag naar de volgende regel.
  Hij is alleen voor de ogen: een schermlezer hoort al "na strafschoppen 4 tegen 5" en de uitkomst.
  Dit geldt overal waar een `ShortMatch` staat, dus ook in `MatchNeighbours`.
- **Waarom:** anders zie je alleen een gelijke stand in groen of rood, en is de kleur het enige teken van wie won (WCAG 1.4.1).
- **Alternatieven:** alleen de kleur, zoals sinds 13 december 2026 (dat faalt WCAG 1.4.1); een woord als "gewonnen" in beeld (dat heeft geen andere uitslag); de stand alleen in de lijsten onder een speler (dan verschilt `MatchNeighbours`).

## Een tabel met vaste kolommen schuift niet als ze in haar vlak past

- **Datum:** 14 december 2026
- **Besluit:** `TableScroll` meet een tabel met `stickyColumns` zonder de regels voor de vaste kolommen (#2079).
  Past ze zo, dan schuift ze niet.
  - **Een kenmerk op het vlak:** tijdens het meten staat `data-measuring` erop.
    Elke regel in `data-table.css` die aan de `tabindex` hangt, slaat zo'n vlak over, en een nieuwe regel doet dat ook.
  - **De `tabindex` blijft tijdens het meten staan**, want zonder laat Chromium de focus los.
  - **De plek komt terug:** na het meten zet `TableScroll` terug hoe ver het vlak opzij stond.
  - **De pagina blijft staan:** tijdens het meten staat `overflow-anchor: none` op de pagina.
    Zonder de regels is de tabel even hoger.
    WebKit volgde dan een regel die omlaag schoof, en liet de pagina op een andere plek achter.
  - **Alleen als het nodig is:** een tabel die al past of geen vaste kolommen heeft, meet `TableScroll` zoals eerst.
- **Waarom:** de server stuurt het vlak altijd als een vlak dat kan schuiven.
  De kleinste breedte van de naam gold dan bij het eerste meten.
  Daardoor bleef een tabel schuiven die zonder die breedte paste.
  Op de breedtes waar ze nu past, staan er wel meer namen op twee regels.
- **Alternatieven:** de kleinste breedte weghalen (bij de Eredivisie op een telefoon staan dan 18 van de 33 clubs op twee regels, tegen nu 4); de kleinste breedte verlagen (de fout verschuift naar andere vensters); de `tabindex` even weghalen (de focus gaat verloren).
- **Later:** bij het afdrukken meet `TableScroll` elke tabel nog een keer, op de ruimte van het vel (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.

## De regels voor grafieken staan in een hoofdstuk van de checklist, en een test meet de tonen

- **Datum:** 2 december 2026
- **Besluit:** `docs/toegankelijkheid.md` heeft een hoofdstuk Grafieken (#1874).
  Een test in `chart-css.test.ts` meet de tonen `positive`, `neutral`, `negative` en `plain` op elk vlak van een kaart, in licht en donker, en faalt onder 3:1.
  - **Laagste waarden:** 3,03:1 in licht (`positive` en `plain` op de sterke kaart) en 3,68:1 in donker (`negative` op de sterke en de warme kaart).
  - **Groen tegen rood:** `positive` en `negative` verschillen onderling ongeveer 1,2:1 in licht en 1,1:1 in donker.
    Dat blijft onder 3:1 tot #1875 er een tweede teken bij zet.
    De test legt dat vast en faalt er niet op.
  - **Geforceerde kleuren:** een deel zonder tekst krijgt een systeemkleur als vulling.
    Een deel met een getal blijft open, met een rand: de browser tekent daar een vlak achter tekst.
    Op het veld heeft de schijf van sc Heerenveen een dikkere rand dan die van de tegenstander, en de boog van de minuten is een masker.
- **Waarom:** de regels stonden verspreid in drie beslissingen, en niemand toetste ze.
  Met `forced-color-adjust` zou een gevulde schijf met een getal kunnen blijven, maar die eigenschap is geen Baseline.
- **Alternatieven:** de regels in de beslissingen laten staan (een review vindt ze daar niet); een test per grafiek (dan meet je dezelfde tonen vele malen).

## Grafieken en kleuren staan op papier zonder dat de lezer iets aanvinkt

- **Datum:** 14 december 2026
- **Besluit:** een afdruk houdt de kleuren van grafieken, balken, het veld, rugnummers, labels, gemarkeerde rijen en de kop van de site (#2109).
  `print.css` zet daarvoor `print-color-adjust: exact` op het wortelelement, binnen `@supports`.
- **Waarom:** met lege grafieken is de afdruk niet wat er op het scherm staat.
- **Nadeel:** dit gaat voor de standaardinstelling van de browser en kost meer inkt.
  Een browser die de eigenschap niet kent, laat de achtergronden nog steeds weg.
- **Alternatieven:** een inktzuinige vormgeving met randen en patronen (raakt elke grafiek, kost veel meer werk en lijkt minder op het scherm).

## Papier is altijd licht

- **Datum:** 14 december 2026
- **Besluit:** een afdruk is licht, ook als de bezoeker met de knop donker koos, en het vel zelf is wit (#2109).
  De keuze blijft bewaard, dus het scherm verandert niet.
- **Waarom:** een donkere afdruk is slecht leesbaar en kost veel inkt.
- **Alternatieven:** de keuze van de knop volgen.

## Op papier staan de blokken in één kolom, ook liggend

- **Datum:** 14 december 2026
- **Besluit:** op papier staan de blokken in één kolom onder elkaar, in de volgorde van een smal scherm (#2109).
  Dat geldt voor elke breedte van het vel, dus ook voor liggend.
- **Waarom:** op A4 staand passen twee kolommen alleen door de pagina te verkleinen, en dan wordt de letter klein.
  Liggend met twee kolommen had Firefox in een proef op het eerste vel alleen de kop van de site.
- **Alternatieven:** de indeling van een breed scherm op 65 tot 75 procent (minder vellen); de regels voor papier alleen op een smal vel (dan begint Firefox liggend niet op het eerste vel).

## We beloven een goede afdruk op A4 staand, en maken zelf geen pdf's

- **Datum:** 14 december 2026
- **Besluit:** we beloven een goede afdruk op A4 staand in de huidige Chrome, Edge, Firefox en Safari (#2109).
  We maken zelf geen pdf's.
- **Waarom:** de browser maakt de pdf uit onze HTML, en die is zo toegankelijk als de browser hem maakt.
- **Nadeel:** een oudere browser kan minder tonen.
- **Alternatieven:** zelf pdf's maken (een dependency en veel werk); ook Letter en liggend beloven.

## De afdrukregels zitten in een eigen laag, bij het component waar ze horen

- **Datum:** 14 december 2026
- **Besluit:** alle nieuwe regels voor papier zitten in de laag `hf.print`, met `@media print` eromheen (#2109).
  De algemene regels staan in `src/print.css`, de regels van een component in het CSS-bestand van dat component.
  De laag staat na `hf.flow` en voor `hf.utilities`.
  Eén uitzondering: de plaats van de teams op het veld staat in `hf.components`, omdat een containerquery ervan moet kunnen winnen.
- **Waarom:** zo regelt het designsysteem het afdrukken en heeft een pagina geen eigen regels nodig.
  Door de laag wint een regel voor papier van de regels voor het scherm, zonder zwaardere selector.
  Een hulpklasse zoals `hf-visually-hidden` blijft het sterkst.
  De oudere regels voor papier in `heading.css`, `top-link.css`, `card-share.css` en `page.css` staan nog in hun eigen laag.
- **Alternatieven:** één groot printbestand (loopt achter op de componenten); de regels in de laag van het component (dan moet elke regel voor papier zwaarder zijn dan de regel voor het scherm).
- **Later:** `TableScroll` meet een tabel voor papier terwijl de pagina nog op het scherm is, en de regel die daarbij hoort, staat daarom in `hf.components` (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.
- **Later:** een blok dat bij geen component hoort en niet op papier mag, krijgt de klasse `hf-screen-only` (14 december 2026, #2111).
  Die regel voor papier staat in `hf.utilities`, in `src/utilities/screen-only.css`; zie _Op papier staan geen knoppen of menu's, en wat je koos, staat er als tekst_.
- **Later:** een regel die alleen op papier mag, krijgt de klasse `hf-print-only` (14 december 2026, #2114).
  Die staat in `hf.utilities`, in `src/utilities/print-only.css`; zie _Elke afdruk eindigt met de naam van de site en het adres van de pagina_ in `site.md`.

## Op papier zijn de pagina, de kaarten en de spelerslijst gewone blokken

- **Datum:** 14 december 2026
- **Besluit:** op papier staan de pagina, de kolommen met kaarten, de groep kaarten en de donut met zijn tabellen als blokken onder elkaar, met een marge in plaats van een `gap` (#2109).
  - De spelerslijst is op papier geen container en heeft twee kolommen.
  - Onder de pagina staat op papier de ruimte van één cel, niet van twee.
  - De ring met de minuten op het veld heeft op papier geen masker: een schijf in de kleur van het vel dekt het midden af.
  - Op een veld met twee teams staat op papier de tegenstander boven en sc Heerenveen onder, ook zonder containerquery.
    Zonder die regel stonden in Firefox de teams omgekeerd, met beide keepers bij de middenlijn.
- **Waarom:** dit volgt uit proeven met Firefox.
  Een grid of flexvak dat niet op de rest van een vel past, schuift in zijn geheel door of loopt over de volgende kaart.
  Een container breekt niet over twee vellen: de spelersoverzichten hadden daardoor tientallen lege vellen.
  Een verloop met een masker tekent Firefox niet.
- **Nadeel:** Firefox past op papier geen containerquery toe.
  Een component toont daar zijn smalste vorm, en een staafdiagram mist zijn getallen en namen.
- **Alternatieven:** alleen de kleuren regelen (in Firefox begint de inhoud dan niet op het eerste vel); `overflow: visible` op alles (Firefox verkleint dan de hele pagina).
- **Later:** sinds 14 december 2026 heeft de spelerslijst op papier geen kolommen meer, maar drie spelers naast elkaar (#2128); zie _Op papier staan spelers met drie naast elkaar_.
- **Later:** zie _Op papier is de ring met de minuten een tekening in SVG_ (14 december 2026, #2127).
  De schijf die het midden afdekt, blijft.
- **Later:** Firefox past een containerquery op papier wel toe, maar deelt de pagina daarna niet opnieuw in (14 december 2026, #2121).
  De grafieken hebben er nu hun getallen en namen; zie _In Firefox hebben grafieken op papier dezelfde getallen en namen als in Chrome_.
- **Later:** op papier van 40 rem of breder ligt in Firefox het veld van een wedstrijd, met de teams naast elkaar, net als in Chrome (14 december 2026, #2138).
  De tegenstander boven en sc Heerenveen onder geldt daar nog op smaller papier.
  Zie _Op papier krijgt Firefox de brede vorm van een wedstrijd vanaf het begin_.
- **Later:** op papier is ook de plek van een tabel met balken een blok, met een marge (14 december 2026, #2113).
  Zie _Op papier zijn lijsten en tabellen met balken geen grid_.
- **Later:** een lange lijst in een container brak in Firefox 162 wel tussen twee rijen (16 december 2026, #2167).
  Dat is gemeten bij #2113, op een proefpagina met 120 rijen (pull request #2140).
  "Een container breekt niet over twee vellen" hierboven geldt dus niet voor elke container.

## Op papier staan uitklappers en ingekorte lijsten open

- **Datum:** 14 december 2026
- **Besluit:** op papier staan uitklappers en ingekorte lijsten open, behalve de wedstrijden per speler onder de tabellen met doelpuntenmakers (#2110).
  Heeft de lezer zo’n rij zelf geopend, dan staat die er wel.
  - `Disclosure` en de volledige `WikipediaCredit` staan open, zonder pijl.
    Dat doet CSS alleen voor papier, met `::details-content` achter `@supports`.
    Op het scherm blijft de uitklapper dicht.
  - `ShowAll` verbergt de latere regels alleen voor het scherm, en heeft op papier geen knop.
- **Waarom:** zonder dit ontbreken de licentie en de namen van de artikelen op de meeste afdrukken.
  De wedstrijden per speler blijven dicht, omdat er op één pagina 97 van kunnen staan.
- **Nadeel:** sommige pagina’s worden een of twee vellen langer.
  Een browser zonder `::details-content` drukt de uitklappers dicht af, met hun pijl.
- **Alternatieven:** afdrukken wat de lezer open had staan; de uitklappers vlak voor het afdrukken met een script openen (meer code, en daarna weer dichtdoen).
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.

## Op papier schuift een tabel niet, en een te brede tabel wordt kleiner

- **Datum:** 14 december 2026
- **Besluit:** op papier wordt niets zijwaarts afgesneden, en een te brede tabel wordt kleiner (#2112).
  - **Niet schuiven:** het vlak om een tabel schuift op papier niet.
    Een tabel die de lezer opzij had geschoven, begint bij de eerste kolom.
  - **Niets vast en niets verborgen:** de regels die kolommen vastzetten of achter "Toon meer" verbergen, staan in `@media screen`.
    Op papier zijn alle kolommen er, zonder de knop.
  - **Kleiner:** `TableScroll` meet bij `beforeprint` elke tabel in een eigen schuifvlak op 558 pixels, de ruimte in een kaart op A4 staand met marges van 1,27 cm.
    De kolommen achter "Toon meer" (`DataTable.More`) tellen daarbij mee.
    Is de tabel dan breder, dan krijgt ze `zoom`, tot niet minder dan 80 procent.
    Een tabel die past, houdt haar maat.
  - **Namen op één regel:** een te brede tabel met vaste kolommen houdt voor de namen 8 em vrij, zoals op een telefoon.
    De eeuwige Eredivisiestand komt daarmee op 83 procent, met de meeste clubs op één regel.
    Tijdens het meten geldt dit door `data-measuring="paper"`, een regel in `hf.components`, want de pagina is dan nog op het scherm.
  - **Sorteren:** de kop van een kolom die sorteert, heeft op papier geen onderstreping.
    Het pijltje van de gesorteerde kolom blijft.
- **Waarom:** op papier kun je niet schuiven en niet op een knop drukken.
  CSS kan niet zien of een tabel te breed is, en Firefox past op papier geen containerquery toe.
- **Nadeel:** het verkleinen werkt niet zonder JavaScript.
  De ruimte is die van A4 staand: met ander papier of andere marges kan een brede tabel net niet passen.
- **Alternatieven:** liggend afdrukken (de lezer moet het zelf kiezen); kolommen weglaten; een vaste `zoom` voor tabellen met veel kolommen (verkleint ook een tabel die past); zonder de 8 em op 88 procent (dan breken veel namen, ook "sc Heerenveen").
- **Later:** sinds 14 december 2026 is de tekst op papier kleiner (#2128).
  `TableScroll` meet op 644 pixels van het scherm, voor 564 op papier, en een ranglijst met vaste kolommen altijd met de ruimte voor de namen.
  De eeuwige stand komt op 95 procent.
  De 8 em voor de namen geldt nu alleen voor een ranglijst met plaatsen, niet voor een andere tabel met vaste kolommen.
  Zie _Op papier is de tekst 87,5 procent van de maat op het scherm_.
- **Later:** Firefox past een containerquery op papier wel toe, maar deelt de pagina daarna niet opnieuw in (14 december 2026, #2121).
  Aan dit besluit verandert niets: CSS kan niet zien of een tabel te breed is.
- **Later:** `TableScroll` meet een tabel terwijl de pagina nog op het scherm is (16 december 2026, #2167).
  Rijen die daar achter de knop van `ShowAll` ("Toon alle") verborgen zijn, tellen daarom niet mee.
  Op papier staan ze er wel, dus een brede naam in zo'n rij kan de tabel te breed maken.

## Op papier staan geen knoppen of menu's, en wat je koos, staat er als tekst

- **Datum:** 14 december 2026
- **Besluit:** een afdruk heeft geen menu's en knoppen, en toont de keuze die je maakte als tekst (#2111).
  - Weg zijn het hoofdmenu en de submenu's, het menu in de footer, "Op deze pagina" en de ronde knoppen in de kop en onderaan.
    Ook weg zijn de links "Vorige" en "Volgende", het formulier op de zoekpagina van de wedstrijden en de pijltjes bij de doelpuntenmakers.
  - Elke knop (`button`) is weg.
    Twee houden hun tekst: een knop in de kop van een kolom bevat de naam van de kolom, en de gekozen optie van een schakelaar zegt wat je koos.
  - De seizoenkiezer is een regel tekst, zoals "Seizoen 2004/05".
  - Van een schakelaar staat alleen de keuze er, achter de naam van de groep: "Welke wedstrijden · Eredivisie".
  - "Pagina 2 van 5" blijft, de gekozen filters van de zoekpagina ook, zonder kruisje.
  - De kaart met het filter op `/nieuws` en `/nieuws/podcasts` is er niet, want de kop noemt de keuze.
    De zoekvelden van het nieuws en de spelers blijven.
  - Bij een live wedstrijd zijn "Ververs nu" en "Ververs automatisch" er niet.
  - De kop krijgt wat ruimte onder het logo, omdat het menu daar weg is.
  - Voor een blok dat bij geen component hoort, is er de klasse `hf-screen-only`.
- **Waarom:** knoppen en menu's doen op papier niets.
  Zonder de keuze weet je niet wat je leest.
- **Alternatieven:** alles afdrukken zoals het op het scherm staat.

## De seizoenkiezer zet voor papier een tweede regel tekst neer

- **Datum:** 14 december 2026
- **Besluit:** `SeasonPicker` zet in het formulier een regel met het gekozen seizoen, die alleen op papier te zien is.
  Op papier zijn de lijst en de knop weg.
  De regel staat in het formulier, zodat er op het scherm geen element naast het formulier bijkomt en de ruimte eromheen gelijk blijft.
  Een keuze waarin het woord van de lijst al staat, zoals "Alle seizoenen", staat er alleen.
- **Waarom:** het label is verborgen met een hulpklasse, en die kan een regel voor papier niet ongedaan maken.
  De lijst zelf tekent elke browser anders, met een eigen kader en pijl.
- **Alternatieven:** de lijst met CSS kaal maken (kan het label niet terughalen en verschilt per browser).

## Een schakelaar schrijft op papier zijn naam en keuze met CSS

- **Datum:** 14 december 2026
- **Besluit:** `SegmentedControl` en `SegmentedLinks` tonen op papier de naam uit `aria-label`, een middenpunt en de gekozen optie.
  Een groep zonder keuze is er niet.
- **Waarom:** de naam staat al in het HTML, dus er hoeft geen tekst bij.
  Een dubbele punt zou twee keer achter elkaar staan bij "Laatste overwinning: waar we wonnen".
- **Alternatieven:** alleen de keuze tonen (dan is "Alles" niet te begrijpen); een extra element in de groep (dan meet de schakelaar zijn opties verkeerd).
- **Later:** de gekozen optie heeft op papier geen overgang (14 december 2026, #2127).
  Uit Safari was ze bijna wit, de tekstkleur van het donkere scherm, terwijl de naam ervoor wel donker was.
  Alleen zij had een overgang van kleur, en we nemen aan dat Safari het begin daarvan afdrukt.
  De regel staat bij de schakelaar en niet voor alle elementen: op de pagina's die we nakeken houdt verder niets op papier een overgang van kleur.
- **Later:** de reden voor het weghalen van de overgang is niet bewezen (16 december 2026, #2167).
  Het bijna wit bleek te komen van het hulpmiddel dat het thema pas na het laden koos.
  Koos het dat vóór het laden, dan drukte de motor van Safari de optie donker af.
  De regel `transition: none` blijft, want ze kan geen kwaad.

## Op papier is de tekst 87,5 procent van de maat op het scherm

- **Datum:** 14 december 2026
- **Besluit:** op papier is de tekst 87,5 procent van de maat op het scherm, zodat de gewone tekst in Chrome 10,5 punt is (#2128).
  - **De maat:** `print.css` zet `font-size: 87.5%` op `:root`.
    Het is een deel van de eigen maat van de lezer, en ruimte in `rem` krimpt mee.
    Het getal staat in het token `--hf-paper-font-size`.
  - **De kolom:** de kolom van de pagina houdt haar breedte.
    Daarvoor is `--hf-content-max-width` op papier 38 rem gedeeld door 0,875.
  - **Tabellen:** `TableScroll` meet op het scherm, met de grote tekst.
    Een kaart heeft op papier 564 pixels, en dat telt op het scherm als 644.
    Een tabel wordt alleen kleiner als ze dan nog te breed is, tot niet minder dan 80 procent van haar maat op papier.
  - **Namen:** een ranglijst met vaste kolommen, dus een tabel met plaatsen, wordt altijd gemeten met 8 em voor de namen, en houdt die op papier.
    Nu is dat alleen de eeuwige Eredivisiestand.
    De eeuwige Eredivisiestand komt daarmee op 95 procent.
    In Chrome en Firefox staat dan één club op twee regels.
- **Waarom:** 10,5 punt leest goed op papier en scheelt vellen.
  In een smallere kolom zou een brede tabel bovenop de kleinere tekst nog evenveel krimpen als eerst.
- **Nadeel:** een kop die met de breedte meegroeit, is op papier ongeveer 89 procent.
  In `rem` is de kolom op papier breder dan op het scherm.
  Chrome en Safari zetten daardoor de vier kerncijfers van de historie naast elkaar.
- **Alternatieven:** de maat van nu (12 punt); 75 procent (9 punt, de kleine tekst komt dan onder 8 punt); alles verkleinen met `zoom`, ook beelden en lijnen; de kolom mee laten krimpen (een wedstrijd kost dan een vel meer); de namen op volle grootte laten afbreken (13 van de 33 clubs op twee regels, ook "sc Heerenveen").

## Op papier staan spelers met drie naast elkaar

- **Datum:** 14 december 2026
- **Besluit:** op papier staan de spelers van `PlayerList` met drie naast elkaar, van links naar rechts en dan op de volgende rij (#2128).
  Elke speler is een inline blok van een derde breed, zonder CSS-kolommen.
  Past een naam er niet in, met grote tekst in de browser, dan breekt ze af (`overflow-wrap: anywhere`).
  Op het scherm verandert niets.
- **Waarom:** het scheelt vellen en werkt in Chrome, Firefox en Safari.
  Safari drukt geen CSS-kolommen af.
  Een inline blok breekt niet, dus de naam en de regel eronder blijven bij elkaar.
- **Alternatieven:** twee kolommen houden; drie kolommen onder elkaar zoals op het scherm (in Safari blijft het dan één kolom, 37 vellen voor het overzicht per land); een grid op de lijst (Firefox verplaatst een grid dat niet past in zijn geheel).

## Op papier staat geen tekening op de achtergrond van een kaart van een spel

- **Datum:** 14 december 2026
- **Besluit:** op papier heeft een kaart van een spel geen watermerk, in elke browser (#2127).
- **Waarom:** Safari drukt een masker (`mask-image`) effen af.
  De tekening werd zo een donker vlak, en de tekst erop was slecht te lezen.
  Ze is versiering en kost inkt.
- **Alternatieven:** alleen in Safari weglaten (dan verschillen de browsers); de tekening op een andere manier maken, zodat ze overal blijft staan (meer werk voor versiering).
- **Later:** zie _Op papier is de tekening van een kaart van een spel onzichtbaar, niet weg_ (14 december 2026, #2135).

## Op papier is de ring met de minuten een tekening in SVG

- **Datum:** 14 december 2026
- **Besluit:** `PlayerDisc` tekent de ring met de minuten ook als twee cirkels in SVG: de baan en de boog (#2127).
  Die tekening is alleen op papier te zien, en daar in elke browser.
  Op het scherm, en op papier met geforceerde kleuren, blijft de ring van CSS.
  De boog begint op zijn plek door de streepjes van de lijn, niet door de tekening te draaien.
- **Waarom:** Safari drukt geen `conic-gradient` af, en daar is de ring op het scherm van gemaakt.
  Een gedraaide tekening zette Firefox na een nieuw vel naast de schijf.
- **Nadeel:** de ring staat twee keer in het HTML.
- **Alternatieven:** de SVG ook op het scherm (dan verandert het scherm, ook met geforceerde kleuren); de SVG alleen in Safari (CSS kent daar geen nette voorwaarde voor).

## In Firefox hebben grafieken op papier dezelfde getallen en namen als in Chrome

- **Datum:** 14 december 2026
- **Besluit:** `BarChart` (en dus `FormChart`), `DonutChart` en `MatchScoreBar` hebben in Firefox op papier dezelfde getallen en namen als in Chrome op A4 staand (#2121).
  De regels staan in `hf.print`, achter `@supports (-moz-appearance: none)`, dus alleen Firefox leest ze.
  - Alle getallen, waarden en minuten staan vanaf het begin in de indeling.
    Een containerquery verbergt daarna met `visibility` wat niet past, op de echte breedte.
  - Wat de indeling verandert, volgt niet de echte breedte maar een kaart van 32rem of breder, zoals een kaart op A4 staand.
    Dat zijn de kolom met getallen aan de zijkant, de lange tekst onder de as en de rijen met namen boven de grafiek.
  - In een grafiek smaller dan 32rem staan de namen boven de grafiek er niet, want ze zouden over elkaar staan.
  - De ruimte om een staaf en de getallen boven twee staven volgen die brede kaart niet.
    Om één staaf houdt Firefox op elke breedte 1 pixel, zoals in een smalle grafiek.
    Met 2 pixels worden de staven van een smalle grafiek met veel plekken streepjes.
    Twee staven op een plek krijgen wel 2 pixels, zoals in een brede grafiek, want minder dan in een smalle maakt geen staaf dunner.
    De getallen daarboven houden de maat van een smalle grafiek, 0,65 em in plaats van 0,7 em.
- **Waarom:** zonder getallen zegt een grafiek niet wat hij telt, en niet elke grafiek heeft er een tabel bij.
  Firefox 162 past een containerquery op papier wel toe, op de echte breedte, maar deelt de pagina daarna niet opnieuw in.
  Een andere kleur of verbergen met `visibility` is te zien, maar wat een query laat verschijnen, ontbreekt.
- **Nadeel:** dit hangt aan hoe Firefox nu afdrukt.
  Playwright drukt niet af in Firefox, dus alleen een controle met de hand ziet of het blijft werken.
  Een staafgrafiek die smaller is dan 32rem krijgt in Firefox toch de kolom aan de zijkant en de lange tekst van een brede.
  Op de pagina's die we bekeken, is op A4 staand elke staafgrafiek breder.
  Op Letter of liggend kan Firefox het anders tonen dan Chrome, en daarvoor beloven we niets.
- **Alternatieven:** een terugval die van elke containerquery verliest, met `:where()` zoals bij het veld (wat standaard verborgen is, moet dan ook in Chrome en Safari zichtbaar worden); herkennen of queries werken met een query die altijd waar is (Firefox past die ook toe); de breedte van A4 aannemen voor alle getallen (dan staan op een smalle ring waarden die Chrome weglaat); alleen de tabellen (niet elke grafiek heeft er een); alleen de waarden tonen en de getallen langs de assen weglaten.

## Op papier is de tekening van een kaart van een spel onzichtbaar, niet weg

- **Datum:** 14 december 2026
- **Besluit:** op papier krijgt het watermerk van een kaart van een spel `visibility: hidden` en niet `display: none` (#2135).
  Er staat nog steeds geen tekening op papier, in geen enkele browser.
- **Waarom:** met `display: none` drukt Firefox een wedstrijd verkeerd af: de kop is leeg en het veld staat rechtop.
  Waarom Firefox zo op die regel reageert, weten we niet precies.
  Wat misgaat, hangt van containerqueries af, en die past Firefox op papier wel toe, maar zonder de pagina opnieuw in te delen.
  De tekening neemt geen ruimte in, dus op papier ziet de kaart er hetzelfde uit.
- **Nadeel:** Playwright drukt niet af in Firefox, dus een test houdt alleen de regel vast en ziet de afdruk niet.
- **Alternatieven:** de tekening in Firefox laten staan (dan verschillen de browsers weer); het vak houden zonder masker en achtergrond (dat hielp niet).
- **Later:** een pagina van een wedstrijd hangt op papier van 40 rem of breder niet meer van deze regel af (14 december 2026, #2138).
  De regel blijft; zie _De regel voor de tekening op een kaart van een spel blijft staan_.

## Op papier krijgt Firefox de brede vorm van een wedstrijd vanaf het begin

- **Datum:** 14 december 2026
- **Besluit:** op papier van 40 rem of breder krijgt Firefox de brede vorm van een wedstrijd vanaf het begin (#2138).
  Het gaat om de kop, het veld, het verloop, de wissels en de vorige en volgende wedstrijd.
  De regels staan in `hf.print`, achter `@supports (-moz-appearance: none)`, dus alleen Firefox leest ze.
- **Waarom:** Firefox past een containerquery op papier wel toe, maar deelt de pagina daarna niet opnieuw in.
  Zonder kaart van een spel drukte Firefox 162 een wedstrijd af zonder namen en uitslag, met een rechtop veld.
  Met de brede vorm vanaf het begin hoeft Firefox niets opnieuw in te delen.
  Een mediaquery telt 40 rem in de tekstgrootte van de lezer, en op papier is de tekst 87,5 procent daarvan.
  Vanaf die grens is de plek voor de wedstrijd ten minste 40 rem breed.
- **Nadeel:** deze regels staan twee keer in de CSS, en een test houdt ze gelijk.
  Playwright drukt niet af in Firefox, dus alleen een controle met de hand ziet of het blijft werken.
  Op smaller papier, zoals A5, verandert er niets.
- **Alternatieven:** een onzichtbaar vakje op elke pagina (herstelt alleen de eerste twee afdrukken van een sessie); `container-type: normal` (dan komt de indeling van een telefoon op papier); de gewone regels en de containerquery omdraaien (dat verbouwt ook het scherm, en dan gaat A5 mis).
- **Later:** het verloop staat niet meer in deze kopie (14 december 2026, #2113).
  Firefox maakt er op papier geen container van, ook niet op smaller papier zoals A5, en zet de helften vanaf 40 rem met floats naast elkaar.
  Zie _In Firefox staan de helften van het verloop op papier met floats naast elkaar_.
- **Later:** 23 december 2026 (#2452): de kop is in Firefox op papier geen container meer, en staat daar op smal papier zoals A5 onder elkaar, terwijl de namen elders vanaf 19 rem links en rechts staan.

## In Firefox is de hoogte van het liggende veld op papier een maat in rem

- **Datum:** 14 december 2026
- **Besluit:** in de regels voor Firefox is de hoogte van het liggende veld een deel van 40 rem, of van 20 rem met één team (#2138).
  Op het scherm en in andere browsers blijft het een deel van de breedte van het veld, in `cqw`.
- **Waarom:** zonder containerquery kent Firefox de breedte van het veld niet, en dan werd het veld ongeveer twee keer te hoog.
  Op dit papier is het veld steeds ongeveer 40 rem breed.
- **Nadeel:** verandert de breedte van de kaart op papier, dan moet deze maat mee.
- **Alternatieven:** een vaste verhouding met `aspect-ratio` (de rijen van het veld rekenen met de hoogte).

## De regel voor de tekening op een kaart van een spel blijft staan

- **Datum:** 14 december 2026
- **Besluit:** de tekening op een kaart van een spel blijft op papier `visibility: hidden` (#2138).
- **Waarom:** een pagina van een wedstrijd heeft de regel niet meer nodig.
  Andere pagina's met zo'n kaart hebben we niet zonder haar geprobeerd.
- **Alternatieven:** terug naar `display: none` (dan moeten we elke pagina met zo'n kaart opnieuw in Firefox nakijken).

## Een vel breekt niet door een rij, grafiek of veld

- **Datum:** 14 december 2026
- **Besluit:** op papier blijven een rij van een tabel, een punt van een lijst, een grafiek, een veld en een klein blok heel (#2113).
  Een kop, de regel eronder en de koprij van een tabel blijven bij wat volgt.
  Dat geldt ook voor de rij tussen een kop en zijn grafiek of veld: een label, de vorm en de namen van de teams.
  Een kaart mag over twee vellen lopen.
  De algemene regels staan in `print.css`, die van een grafiek, een veld of een blok in het CSS-bestand van dat component.
- **Waarom:** in een proef kostte het 27 procent meer vellen om hele kaarten bij elkaar te houden, met halflege vellen.
  Sommige kaarten zijn hoger dan een vel.
- **Alternatieven:** hele kaarten bij elkaar houden.

## In Firefox en Safari mag een kop soms alleen onderaan staan

- **Datum:** 14 december 2026
- **Besluit:** we accepteren dat in Firefox en Safari een kop soms als laatste op een vel staat (#2113).
- **Waarom:** die browsers kennen `break-after` niet, en kunnen een kop niet met CSS bij het volgende blok houden.
- **Alternatieven:** elke kop met zijn eerste blok in een extra element zetten (een wijziging in de opbouw van veel componenten).

## Op papier zijn lijsten en tabellen met balken geen grid

- **Datum:** 14 december 2026
- **Besluit:** op papier zijn een lijst met regels die heel moeten blijven, en de plek van een tabel met balken, gewone blokken (#2113).
  De kop van een wedstrijd is dat ook, zodat de feiten eronder heel blijven.
  Een losse lijst, zoals op Onze bronnen, is het ook.
  De ruimte die `gap` gaf, komt daar van een marge.
  Een korte lijst met feiten naast elkaar blijft een grid en blijft in zijn geheel heel.
- **Waarom:** Safari houdt een kind van een grid of flex niet heel: het snijdt een regel van het verloop of een veld door.
  Chrome en Firefox schoven een tabel met balken in zijn geheel naar het volgende vel, omdat haar plek een grid en een container is.
- **Nadeel:** een nieuwe lijst of een nieuw blok moet dit ook doen, en geen test ziet of het ontbreekt.
  Een rij van een tabel met twee regels tekst snijdt Safari nog steeds door.
  Zeggen de cellen ook dat ze heel blijven, dan staan de cijfers niet meer op één lijn.
- **Alternatieven:** de lijsten ook op het scherm als blok (verandert het scherm); in Safari niets doen.
- **Later:** ook de helften van het verloop en de wissels van twee teams zijn op papier geen grid meer (15 december 2026, #2141).
  Zie _Op papier staan de helften van het verloop en de wissels niet in een grid_.

## Op papier is een rechtop veld met twee teams smaller

- **Datum:** 14 december 2026
- **Besluit:** ligt het veld van een wedstrijd op papier rechtop, met twee teams, dan is het hoogstens 20 rem breed (#2113).
  Op gewoon A4 ligt het veld, en verandert er niets.
- **Waarom:** het rechtop veld is meer dan twee keer zo hoog als breed.
  Over de volle breedte past het niet op een vel, en dan brak het midden in een helft.
  Op 20 rem is het ongeveer 17 cm hoog, en dat past ook op A5.
- **Nadeel:** Firefox rekent op smal papier, zoals A5, de rijen van het veld nog met de breedte van het scherm.
  Daar blijft het veld hoger dan een vel en breekt het in een helft, zoals voor #2113.
- **Alternatieven:** het veld alleen op de middenlijn laten breken (elke helft moet dan een eigen blok zijn, in een andere volgorde dan in de code; dat lukte niet in Safari en Chrome zonder de opbouw te veranderen); de rijen in Firefox op papier een vaste maat in rem geven.

## In Firefox staan de helften van het verloop op papier met floats naast elkaar

- **Datum:** 14 december 2026
- **Besluit:** in Firefox is het verloop van een wedstrijd op papier geen container, en staan de helften met floats naast elkaar (#2113).
  De regels staan achter `@supports (-moz-appearance: none)`, los van de kopie van de containerquery.
- **Waarom:** Firefox houdt op papier een container en een grid met twee kolommen heel.
  Was het verloop hoger dan de rest van het vel, dan schoof het door en bleef een half lege kaart achter.
  Op een liggend vel was het hoger dan een vel: toen stonden de regels over elkaar, met een pictogram over de minuut.
- **Alternatieven:** één kolom op papier (meer vellen); de regels voor alle browsers (Chrome deelt een grid wel).
- **Later:** Chrome en Safari krijgen het verloop op papier nu ook zonder grid, maar met een float en een blok ernaast (15 december 2026, #2141).
  Firefox houdt de eigen vorm met twee floats.
- **Later:** 23 december 2026 (#2452): de floats zijn weg.
  Firefox maakt van het verloop op papier nog steeds geen container, en geeft het vanaf 40 rem papier twee kolommen.

## Op papier staan de helften van het verloop en de wissels niet in een grid

- **Datum:** 14 december 2026
- **Besluit:** op papier zijn de blokken van het verloop van een wedstrijd gewone blokken, en de wissels van een team ook (#2141).
  Is het verloop 40 rem breed of breder, dan zweeft de eerste helft en staat de tweede ernaast in de gewone stroom.
  Verlenging begint daaronder, onder beide helften.
  De wissels van twee teams staan vanaf 22 rem naast elkaar als de cellen van een tabel.
  Een kop en een lijst met een regel per speler staan daarin onder elkaar, met een marge in plaats van `gap`.
  De regels staan in `hf.print` en een `@supports`-regel zorgt dat Firefox ze niet leest: die houdt zijn eigen vorm.
  Onder de legenda van het veld krijgt elke regel 4 pixels ruimte boven en onder, voor de ring om de voorbeeldschijf.
- **Waarom:** Safari houdt een regel niet heel in vakken naast elkaar die kolommen van een grid zijn, ook niet in twee floats.
  Op 8 van de 19 wedstrijdpagina's op acceptatie sneed het vel een regel van het verloop door, op 6 een wissel of een kop en op 2 de ring van de schijf.
  Chrome schoof het grid met twee kolommen in zijn geheel naar het volgende vel en liet de kop Verloop alleen achter, op 2 van de 19.
  Een float met een blok ernaast, en een tabel, houden de regel in Safari wel heel; in 48 afdrukken die een stuk omhoog of omlaag stonden, sneed er geen één door.
- **Nadeel:** op een wedstrijd kost dit soms een vel meer.
  Op acceptatie ging dat om 1 van de 19 pagina's, in Safari, en minder in Chrome.
  Een nieuw blok met regels dat naast een ander staat, moet dit ook doen, en geen test ziet of het ontbreekt.
- **Alternatieven:** alles onder elkaar (kostte in de proef 2 van 6 pagina's een vel meer); alleen de kop Verloop bij het grid houden (Safari sneed dan nog steeds); Firefox dezelfde regels geven (de tabel van de wissels sneed daar nog een keer, terwijl Firefox nu schoon afdrukt).
- **Later:** 23 december 2026 (#2452): voor het verloop is er geen float en geen eigen vorm voor papier meer: het zijn de kolommen van het scherm.
  Safari drukt geen CSS-kolommen af en geeft daar één kolom.
  De regels voor de wissels blijven.

## In Firefox mag de koprij van een tabel alleen onderaan staan

- **Datum:** 14 december 2026
- **Besluit:** we accepteren dat in Firefox de koprij van een tabel soms als laatste op een vel staat, zonder haar eerste rij (#2141).
- **Waarom:** Firefox kent geen `break-after: avoid` en geen `break-before: avoid` voor een koprij en kan haar met CSS niet bij de eerste rij houden.
  Op Speeltijd van de spelers stond de koprij van Alle spelers in 12 van 12 afdrukken onderaan het derde vel, sinds het veld erboven heel blijft.
  Alleen `break-inside: avoid` op de hele tabel hielp, en dan staat de kop van de kaart alleen onderaan en blijft een vel deels leeg.
- **Alternatieven:** de hele tabel bij elkaar houden; elke kop met zijn eerste rij in een extra element zetten (een wijziging in de opbouw van veel componenten).

## `Time` geeft een schermlezer de hele weekdag voor een tijd

- **Datum:** 16 december 2026
- **Besluit:** staat een korte weekdag direct voor een tijd, dan verbergt `Time` haar voor een schermlezer en zet de hele dag erbij met `hf-visually-hidden` (#2170).
  `NewsItem` en `DiscussionItem` schrijven hun tijd met `Time`, en de zinnen in Beheer ook.
  Welke hele dag bij een korte dag hoort, staat alleen in `Time`.
  Bij andere dagen en maanden, met een datum erbij, verandert er niets.
  Wie een regel kopieert, krijgt de dag één keer, zoals op het scherm: `time.css` maakt de verborgen dag met `user-select: none` niet te selecteren.
  Safari heeft daarvoor nog `-webkit-user-select` nodig.
- **Waarom:** de geteste Nederlandse stemmen lezen de afkorting alleen direct voor een tijd niet voluit.
  Een `aria-label` op een `time`-element werkt niet betrouwbaar.
  Een nieuwe plek die `Time` of een van deze componenten gebruikt, krijgt de hele dag zonder eigen oplossing.
  Een browser kopieert geen tekst die je niet kunt selecteren, en een schermlezer leest haar wel.
  Op 16 december 2026 gaf een kopie de dag één keer in Chromium, Firefox 162 en Safari 27.2 op macOS.
  Oudere versies, iOS en Android zijn niet getest.
- **Alternatieven:** de hele dag met `content` in CSS (WCAG noemt tekst met betekenis in `content` een fout, F87); JavaScript dat bij het kopiëren de tekst aanpast (een Client Component voor elke tijd); verborgen tekst bij elke korte dag en maand (raakt veel meer onderdelen); een lange vorm als aparte prop van `NewsItem` en `DiscussionItem` (elke pagina moet die dan zelf meegeven); de site laat de HTML maken (dan staat de oplossing op elke plek opnieuw).
- **Nadeel:** een andere schermlezer kan een afkorting bij een datum wel letterlijk lezen.

## In Firefox en Safari mag ook het label "Per wedstrijd" los van zijn balken staan

- **Datum:** 16 december 2026
- **Besluit:** we accepteren dat op papier in Firefox en Safari het label "Per wedstrijd" los van zijn balken kan komen (#2167).
- **Waarom:** voor een koprij van een tabel accepteren we dat al.
- **Alternatieven:** een element om het label en de balken.

## We zoeken niet verder naar de getallen onder een smalle staafgrafiek en de melding "ResizeObserver loop"

- **Datum:** 16 december 2026
- **Besluit:** we zoeken niet verder naar de getallen onder een smalle staafgrafiek op papier in Firefox, en niet naar de melding "ResizeObserver loop" in Safari (#2167).
- **Waarom:** op de nagekeken pagina's is elke staafgrafiek op A4 staand breed genoeg (pull request #2132).
  Van de melding verwachten we niet dat een bezoeker iets merkt; dat is niet uitgezocht.
- **Alternatieven:** in een volgend issue uitzoeken.

## Op de afbeelding van een kaart breekt geen naam middenin

- **Datum:** 16 december 2026
- **Besluit:** op de afbeelding van een kaart met een tabel blijft elke naam heel, ook als niemand de tabel uitklapte (#2167).
  Past de tabel dan niet, dan wordt de afbeelding breder.
  Welke kolommen erop staan, verandert niet.
  Dit vervangt voor namen dat een kaart zonder uitgeklapte tabel dezelfde afbeelding geeft als eerst (1 december 2026).
- **Waarom:** een gebroken naam leest slecht, en een afbeelding kan niet schuiven.
- **Alternatieven:** een naam laten breken zodat de afbeelding even breed blijft.
- **Nadeel:** op een telefoon zijn de letters van een bredere afbeelding kleiner.

## `WikipediaCredit` heet `SourcesDisclosure`

- **Datum:** 17 december 2026
- **Besluit:** het onderdeel voor de bronvermelding, zijn types, zijn map en zijn klassen krijgen de naam `SourcesDisclosure` (#2182).
  De props en het gedrag blijven gelijk.
- **Waarom:** het onderdeel noemt meer bronnen dan Wikipedia en zegt dicht alleen "Bronnen", dus de oude naam zegt iets wat niet meer klopt.
- **Alternatieven:** `SourceCredit` (zo heet het onderdeel van de site al dat de bronvermelding in een kaart zet); `Sources` (zegt niet dat het een uitklap is); de naam houden (een nieuwe lezer denkt dan dat het alleen over Wikipedia gaat).

## De bank die niet inviel staat als lijst onder de wissels

- **Datum:** 17 december 2026
- **Besluit:** `MatchSubstitutes` krijgt de optionele eigenschap `bench` met de spelers die op de bank zaten en niet inviellen, elk met rugnummer en naam (#855).
  Ze staan in dezelfde kaart onder de wissels van hun team, in een lijst met een eigen label "Op de bank" in kleine tekst en zonder kop.
  Elke regel is het rugnummer en de naam, zoals bij een wissel, en een link naar de pagina van de speler als hij er een heeft.
  Er is geen stip, geen boog en geen minuten, want hij speelde niet.
  De volgorde is die van het rugnummer, laag naar hoog, en een speler zonder nummer staat onderaan in de volgorde van het verslag; de pagina zet ze zo neer (`buildMatchPage`), het onderdeel houdt de volgorde die het krijgt.
  Een schermlezer hoort een lijst "Op de bank `<team>`" met één zin per speler, "Jan Jansen, rugnummer 12", en zonder het woord rugnummer als er geen is; het label en de tekening zijn voor hem verborgen.
  Zonder de eigenschap, of met een lege lijst, is de uitvoer gelijk aan die van eerst: er is geen label en geen zin als "Geen spelers op de bank".
  Heeft een team alleen een bank, dan staat "Geen wissels." erboven en de lijst eronder.
- **Waarom:** het verslag legt de bank al vast, en een speler op de bank hoort bij het verhaal van de wedstrijd.
  Bij de meeste wedstrijden kennen we de bank niet, dus een zin als "Geen spelers op de bank" zou daar onjuist zijn.
  Een stip met een lege ring zou een speler die niet speelde op een wisselaar laten lijken.
- **Alternatieven:** de bank alleen in Beheer houden; een zin als "De bank is niet bekend", die overal zou staan; de stip met een lege ring.
- **Later:** zie _Wie op de bank bleef, staat zonder eigen kopje in de lijst van de wissels_ (23 december 2026): het label "Op de bank" en de aparte lijst zijn weg.

## Een sorteerknop staat met zijn focusrand binnen het vlak van de tabel

- **Datum:** 17 december 2026
- **Besluit:** een sorteerknop met focus staat met zijn focusrand helemaal binnen het vlak van de tabel, bij gewone tekst, bij tekst op 200 procent en met de tekstafstand van 1.4.12 (#2069).
  - **De tekst van de knop breekt af** als hij breder is dan het vlak: bij een spatie als die er is, en anders waar het woord niet meer past.
    De knop is nooit breder dan het vlak, min de ruimte voor hem en zijn focusrand (`max-inline-size` met `cqi`).
    De tekst staat in een eigen `span`, die smaller mag zijn dan zijn langste woord; het pijltje houdt zijn grootte en blijft bij de tekst.
    Waar de knop al kleiner was dan het vlak, verandert niets: geen kolom wordt smaller en geen kop breekt af die op een regel past.
  - **Het vlak schuift naar elke knop of link die met het toetsenbord de focus krijgt** en niet helemaal te zien is, ook zonder vaste kolommen.
    Een browser doet dat niet voor een knop die half in beeld staat: die blijft half in beeld, met zijn focusrand buiten het vlak.
    `TableScroll` rekent met de rand van het vlak als een vaste kolom dat is, en schuift alleen bij het toetsenbord.
  - **De test staat bij de pagina's** (`apps/site/e2e/sort-buttons.spec.ts`), voor de scheidsrechters en alle seizoenen, op 320 en 390 pixels, in drie standen, en niet alleen bij de CSS.
- **Waarom:** een knop breder dan zijn kolom maakte de kolom, en daarmee de tabel, breder dan het vlak.
  Met tekst op 200 procent was "Scheidsrechter" 248 pixels breed in een vlak van 190.
  Een half pictogram van 24 pixels herken je niet, en de focusrand is dan ook weg (zie _Een sorteerknop met focus is met zijn focusrand helemaal te zien_).
  Alleen een browser meet echte tekstgroottes en kolombreedtes, dus de test staat bij de pagina's.
- **Alternatieven:** het vlak laten meeschuiven met de knop (dan schuift een tabel op een telefoon opzij); `scroll-margin` op de knop (een proef met Chromium liet de knop half in beeld, dus dat helpt niet); alleen een test van de CSS (kan niet meten); een meting in de controle van grote tekst (#1795, die alleen naar het zijwaarts schuiven van de pagina kijkt).

## In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw, en alleen de kleuren veranderen

- **Datum:** 17 december 2026
- **Besluit:** in donker is zacht een stap tussen de pagina (blauw-950) en wit (blauw-900), wit blijft blauw-900, sterk blijft blauw-800 en warm wordt blauw-700 (#980).
  - Zacht is een `color-mix()` van blauw-950 en blauw-900, half om half, en geen nieuwe stap in de schaal van blauw.
  - De rand van warm wordt blauw-500 en de donkerder lijn blauw-400.
  - De rand om de lijn van een staafgrafiek wordt blauw-700, de kleur van het warme vlak.
  - Een bezochte kop of titel is in donker grijs-300.
  - Een verlies in een grafiek neemt in donker 75% van zijn kleur (was 70%), want 70% haalt op het warme vlak 2,93:1 en 75% haalt 3,17:1.
    Een winst, een gelijkspel en een telling houden hun sterkte.
  - De knop van de schakelaar krijgt een eigen rolrand, `--hf-colour-border-segmented`: in licht die van een invoerveld, in donker blauw-300 (was blauw-400).
    Op de baan op het warme vlak haalt blauw-400 2,42:1 en blauw-300 3,63:1.
    De rand van een invoerveld blijft blauw-400.
  - De regels van 1 november 2026 over welk vlak een kaart krijgt blijven, en licht verandert niet.
- **Waarom:** met vier verschillende vlakken in donker gelden de regels 1 tot en met 4 daar ook, en hoeft de betekenis niet meer alleen uit de plaats en de kop te komen.
  Eén kleurfamilie houdt de pagina rustig, en "belangrijker is lichter" is te onthouden.
  De stappen tegen de pagina zijn 1,07:1 (zacht), 1,16:1 (wit), 1,47:1 (sterk) en 1,95:1 (warm), en tussen buren minstens 1,08:1.
  Grijs-400 haalt op het warme vlak maar 3,68:1 voor een bezochte kop, grijs-300 haalt 5,60:1, en 6:1 en meer op de andere drie.
  De cijfers per vlak staan in de contrasttabellen van Tokens/Kleur en in `colour.css`.
- **Aangevuld:** de projecteigenaar koos op 17 december 2026 voor deze twee aanpassingen, nadat twee bestaande tests op het warme vlak in donker onder de 3:1 kwamen.
  Geen van beide combinaties staat nu op een pagina; de tests meten elk vlak.
- **Nadeel:** zacht ligt bijna op de pagina (1,07:1), dus zijn rand (blauw-700, 1,82:1 tegen de vulling) draagt die kaart.
  De zachte knop op een warm vlak heeft dezelfde vulling als het vlak; zijn rand (blauw-400, 3,13:1) en zijn tekst laten hem zien.
  Op een zacht vlak is een van de twee strepen van het veld van de opstelling gelijk aan het vlak, en de omlijning van het veld draagt het veld.
- **Gevolg:** wat in donker van blauw-800 of blauw-900 van een kaart afhing, is gemeten en blijft zoals het was: de gemarkeerde rij, de vlakken en het spoor van een staafgrafiek, het spoor en de duim van de schakelaar, het veld van de opstelling en de grondlijn.
  Het hulpmiddel `role()` van de tests leest een `color-mix()` in de donkere waarde van een rol.
- **Alternatieven:** drie vlakken, zacht gelijk aan wit (de vier betekenissen vallen dan in donker op drie).
  De vlakken uit elkaar halen met randen en een rand bovenaan in plaats van met kleur (meer lijnen op elke kaart).
  Staal en zand als tweede kleurfamilie (een tweede tint die op een blauwe pagina valt).
  Ook de regels van 1 november 2026 veranderen (de betekenis van de vlakken klopt, alleen de kleuren zijn het probleem).
  Zacht in de kleur van de pagina, met alleen een rand (de kaart valt dan minder op; de terugval als de gekozen stap te zwak blijkt).
  Een nieuwe stap in de schaal van blauw voor zacht (de schaal krijgt dan een stap die de andere schalen niet hebben; een `color-mix()` is er al voor de strepen van het veld).

## `CheckboxGroup` geeft een keuze een eigen hint

- **Datum:** 17 december 2026
- **Besluit:** een optie van `CheckboxGroup` mag een `hint` hebben: een zin onder het label van die keuze, op één lijn met de tekst van het label (#1855).
  De zin hangt met `aria-describedby` aan het vakje, dus een schermlezer leest hem voor.
  De hint staat buiten het label, zodat hij niet in de naam van het vakje komt.
- **Waarom:** het vakje "Gespeeld op neutraal terrein" in het formulier van een wedstrijd heeft uitleg nodig die bij dat ene vakje hoort.
  `RadioGroup` heeft dit al per keuze, en de groep gebruikt dezelfde opzet.
- **Alternatieven:** een hint op het hele groepje (hoort dan niet bij één keuze, en bij een groep met meer vakjes weet de lezer niet welk); een losse zin onder het vakje in de pagina (niet aan het vakje gekoppeld voor een schermlezer).

## Een citaat van het forum is een eigen component, `ForumQuote`, met de bron in de `footer`

- **Datum:** 18 december 2026
- **Besluit:** `ForumQuote` is een `blockquote` met het adres van het bericht in `cite`.
  De tekst staat tussen enkele aanhalingstekens (‘…’, zoals het issue zegt), en onder de tekst staat in de `footer` de schermnaam als gewone tekst met de link "Naar het bericht".
  Die link heet "Naar het bericht van <schermnaam>" (#2188).
  De tekst is tekst: de component zet geen markup en geen link uit de tekst om.
  Het component laadt niets van het forum.
  Een regeleinde dat de redacteur invoerde, blijft een regeleinde (`white-space: pre-line`), zoals het scherm in Beheer het toont.
  Een lang woord in de tekst of in de schermnaam breekt af.
- **Waarom:** de browser zet een `blockquote` alleen op zijn plek, en een citaat zonder bron mag niet op de site (principe 4).
  De bron hoort bij het citaat, dus de bron zit in het component en geen bezoeker of pagina kan haar vergeten.
- **Alternatieven:** een algemeen `Quote` zonder vaste bron (de pagina zou de bron kunnen vergeten); de schermnaam als link naar het profiel (zie _Bij een citaat staat de schermnaam als gewone tekst, met een link naar het bericht_ in `site.md`).

## Een fout heeft het zichtbare woord "Fout:" als tweede teken

- **Datum:** 19 december 2026
- **Besluit:** elke foutmelding bij een veld of groep begint met het zichtbare woord "Fout:", in de kleur en het gewicht van de melding, ook de losse foutregels in het beheer (#177).
  Het `ErrorSummary` en de teksten van de meldingen blijven zoals ze zijn.
- **Waarom:** het woord was er al voor schermlezers en vraagt geen nieuw beeld.
- **Alternatieven:** een pictogram voor de melding; niets, omdat de melding zelf al tekst is.

## Een uitgezette `Button` is grijs, en zelden uitgezet

- **Datum:** 19 december 2026
- **Besluit:** een `Button` met `disabled` heeft in alle drie de soorten een grijze vulling en gedempte tekst (grey-600 op grey-200 in licht, 4,85:1; grey-400 op grey-800 in donker, 5,10:1), verandert niet onder de muis en heeft niet het handje.
  In geforceerde kleuren is het `GrayText`.
  Zet een knop alleen uit terwijl het formulier wordt verstuurd, of als de reden in zichtbare tekst bij de knop staat.
  De stijl geldt voor elke uitgezette knop, zoals de gewone stijl van een knop, maar niet voor `IconButton` en `RoundButton`.
- **Waarom:** het beheer zet al knoppen uit, en `readonly` bestaat niet voor een knop.
- **Alternatieven:** nooit een knop uitzetten en de knoppen in het beheer veranderen; alleen een regel in de documentatie; een eigen klasse op elke `Button`, die alle tests op de opmaak van een knop had veranderd.

## Het aantal fouten komt niet in de titel van de pagina

- **Datum:** 19 december 2026
- **Besluit:** de titel van de pagina telt de fouten van een formulier niet.
- **Waarom:** bij de meeste formulieren voor bezoekers kan het niet zonder JavaScript, en met JavaScript gaat de focus al naar het foutenoverzicht.
- **Alternatieven:** alleen een regel in de documentatie van `ErrorSummary`; een titel die het formulier zelf zet, na een proef.

## Naast een waarde blijft een woord in de regel van een Disclosure heel

- **Datum:** 19 december 2026
- **Besluit:** heeft een `Disclosure` een waarde, dan staan de woorden van de regel in een eigen `span` met `overflow-wrap: break-word` (#2210).
  De gekozen waarde breekt dan over meer regels, en het woord "Scheidsrechter" blijft heel.
  Die `span` mag hoogstens de regel zijn, min de pijl, de twee tussenruimten en 2em voor de waarde.
  Een woord dat langer is, breekt nog wel.
  Zonder waarde verandert er niets.
- **Waarom:** met `overflow-wrap: anywhere` op de hele regel werd het woord even hard gekrompen als de waarde.
  De grens houdt de pijl binnen de rand bij grote tekst op een telefoon.
- **Alternatieven:** de waarde alle overgebleven ruimte geven zonder `span` (een naam van een paar woorden werd dan een smalle kolom); de waarde op een eigen regel zetten (de pijl verhuist mee, ook als het past).

## Een rij van een tabel om in te vullen kan op één regel staan

- **Datum:** 19 december 2026
- **Besluit:** `InputTable` krijgt een compacte vorm die je per tabel aanzet, met `oneLine` (#2217).
  Zonder die keuze verandert er niets.
  - **De grens:** `short` (een rij met een paar velden) staat vanaf 28 rem op één regel, `long` vanaf 48 rem, naar de breedte van de tabel zelf.
  - **De namen:** de kolomnamen staan één keer boven de rijen, alleen voor het oog (`aria-hidden`).
    Elk veld houdt zijn eigen label met de rij erin, dat op één regel alleen voor een schermlezer is, behalve bij een gedeelde plek.
  - **Gedeelde plek:** een kolom met `shared` heeft geen eigen plek en geen naam erboven; haar veld deelt de plek van de kolom ernaast.
    Zo'n veld houdt ook op één regel zijn zichtbare label (WCAG 3.3.2), dus die rij is hoger dan de andere.
    Zo is er bij "Andere speler" plaats voor het rugnummer en de naam.
    Elk van die velden houdt zijn eigen naam voor een schermlezer, en zijn foutmelding begint met de naam van de kolom.
    Een ander verborgen veld houdt zijn plek, zodat de kolommen onder hun namen blijven.
  - **Fouten:** een fout staat boven haar rij, ook in het blok, en beschrijft het veld met `aria-describedby`.
    `Field` en `RadioGroup` krijgen daarvoor `errorId`, voor een melding die ergens anders staat.
  - **De namen boven de kolommen:** klein, halfvet als een kolomkop van een tabel, en een lange naam boven een smalle kolom, zoals "Blessuretijd", breekt af met een koppelteken.
  - **Smal:** een blok per rij met zichtbare labels en een lijn tussen de rijen, zonder kader.
    Bij `short` staat het nummer naast het eerste veld en staan de knoppen naast de keuze van een paar woorden.
- **Waarom:** de labels bij elke rij maken een lijst van 25 spelers twee tot drie keer zo hoog.
- **Nadeel:** in een smalle kolom worden lange namen op één regel afgebroken met een beletselteken.
  De twee grenzen hebben dezelfde regels in `input-table.css`, omdat een container query geen eigen eigenschap aanneemt; een test houdt ze gelijk.
- **Alternatieven:** de vorm voor elke tabel veranderen (raakt formulieren waar niets mis is); een nieuw onderdeel (twee tabellen om bij te houden); de foutmelding twee keer in de pagina zetten, zichtbaar boven de rij en verborgen bij het veld.
- **Later:** zie _De velden van een gedeelde kolom staan op een tweede regel_.

## `JumpBar` brengt je naar de delen van een lange pagina, en `SideBySide` is weg

- **Datum:** 20 december 2026
- **Besluit:** het ontwerpsysteem krijgt `JumpBar`: een `nav` met een eigen naam en links naar de delen van één pagina, met per deel het aantal fouten (#2218).
  - **Vast in beeld** alleen vanaf 52 rem breed en 32 rem hoog.
    De pagina houdt dan bij het scrollen de hoogte van de balk vrij (`scroll-padding`), en wat na de balk komt krijgt een `scroll-margin`, zodat de balk niets met de focus bedekt (WCAG 2.4.11).
  - **`Form.Row`** zet korte velden naast elkaar zolang ze passen.
  - **`CardColumns` met `wide`** zet twee brede kaarten pas vanaf 60 rem naast elkaar.
  - **`FieldGroup` en `RadioGroup`** nemen een eigen `aria-describedby` aan, voor uitleg die ergens anders staat.
  - **`SideBySide` is verwijderd**: niets gebruikt het nog.
- **Waarom:** het formulier van een verslag is lang, en je wilt naar een deel kunnen en zien waar de fouten zitten.
  De site heeft geen eigen CSS.
- **Alternatieven:** `Page.Shortcuts` gebruiken (die staat buiten `main`, verdwijnt op een breed scherm en telt niets); alleen de lijst met fouten (die staat boven aan de pagina en scrolt weg); de balk op een telefoon ook vast (te veel van het scherm).

## De velden van een gedeelde kolom staan op een tweede regel

- **Datum:** 20 december 2026
- **Besluit:** staat een rij van een `InputTable` met `oneLine` op één regel, dan komen de velden van `shared` kolommen op een tweede regel eronder (#2227).
  De andere velden en de knoppen staan op dezelfde plek als in de andere rijen.
  - **Een korte naam met meer voor een schermlezer:** een kolom kan `spoken` krijgen, woorden na de zichtbare naam, zoals "Nr." met "(rugnummer)".
  - **Smallere kolommen:** `width: 'digits'` is er voor twee cijfers en `width: 'compact'` voor een keuze van één kort woord.
    Andere formulieren veranderen niet.
- **Waarom:** op dezelfde regel bleef voor de naam ongeveer 9 tekens over.
- **Alternatieven:** alle velden op één regel houden.

## Een verhaal van een fan is een eigen component, `StoryQuote`

- **Datum:** 20 december 2026
- **Besluit:** `StoryQuote` is een `blockquote` met de tekst van het verhaal en een `footer` met de herkomst.
  De tekst is tekst: de component zet geen markup en geen link uit de tekst om.
- **Waarom:** `ForumQuote` eist een adres van een bericht en zet de tekst tussen aanhalingstekens.
  Een verhaal van een fan is geen citaat van elders.
- **Alternatieven:** `ForumQuote` met een optionele bron (dan kan een citaat zonder bron op de site, tegen principe 4).
- **Later:** sinds 20 december 2026 mag `source` ontbreken, en dan is er geen `footer`: in Beheer staan schermnaam, wedstrijd en datum boven het verhaal (#2231).

## `StatisticsCard` en `OwnPointsCard` zijn de twee kaarten voor de zijkolom naast een spel

- **Datum:** 21 december 2026
- **Besluit:** `StatisticsCard` ("In cijfers", zacht) toont kerncijfers met een label; de kop is voor het oog verborgen, en elk getal met zijn label leest als één zin (#2269).
  `OwnPointsCard` ("Je punten", sterk) toont je punten dit seizoen groot en de andere cijfers kleiner, en laat kinderen eronder toe.
  Beide kaarten staan in `Patronen`, en de site vult ze met de cijfers van het spel.
- **Waarom:** vier spellen hadden elk een eigen kaart met cijfers.
  Eén component per soort kaart houdt de kaarten gelijk en laat de volgende issues alleen de cijfers kiezen.
- **Alternatieven:** de kaarten in de site houden (dan komt het ontwerp niet in Storybook); één component met een prop voor zacht of sterk (de twee hebben een andere kop en indeling).

## `LogInCard` is één kaart om in te loggen, en de breedte van de knop volgt de kaart

- **Datum:** 21 december 2026
- **Besluit:** `LogInCard` (Patronen) is een Card met het oppervlak `warm` (Sand), de kop "Inloggen", één zin en het formulier, los op een pagina en in een andere kaart.
  Binnen een andere kaart heeft hij minder padding en staat hij verder van wat erboven staat: die ruimte komt uit de flow (`flow.css`), niet uit een marge van het onderdeel.
  De kaart is een container: in een smalle kaart is de knop in `Form.Actions` zo breed als de kaart, en daarna zo breed als zijn tekst.
  Het veld is niet breder dan een adres nodig heeft.
  `Icon` heeft `person-plus`, en `Button` en `Link` kunnen het als `icon` krijgen: bij de knop voor, bij de link achter de tekst.
  `Form` heeft `narrow` voor een formulier met korte antwoorden: de knop erin is zo breed als het formulier waar dat smaller is dan zijn maximum, en anders zo breed als zijn tekst.
- **Waarom:** dezelfde kaart staat in een brede zijkolom en op een telefoon, en het scherm zegt dan niets over de ruimte die de kaart heeft.
  Een container-query doet wat een media-query niet kan.
- **Alternatieven:** twee varianten, los en genest; de breedte van de knop volgt het scherm; een marge op de kaart voor de ruimte erboven (de flow beslist de ruimte, niet het onderdeel).

## `YearCards` zet een archief in kaarten per jaar, en de gemiddelde score is een kolom met een pictogram

- **Datum:** 21 december 2026
- **Besluit:** `YearCards` is een kaart per jaar, naast elkaar (drie kolommen waar plaats is, anders twee, op een telefoon onder elkaar), met het jaar als kop en een kleine tabel met een regel per maand en één cijfer (#2273).
  Het is gebouwd uit `CardColumns`, `Card` en `DataTable`.
  De kolom van het cijfer komt uit `tableColumns` met het nieuwe pictogram `average` (een cirkel met een streep erdoor, Ø) en het woord "gemiddelde score".
  De kop toont alleen het pictogram, en de pagina zet één zin erboven die zegt wat het is.
- **Waarom:** een lijst per jaar met een regel "Gemiddeld 4,1 van 10" onder elke maand herhaalde dezelfde woorden bij elke maand.
  Met een pictogram in de kop blijft elke regel een maand en een getal.
- **Alternatieven:** de kaarten in de site bouwen (dan komt het ontwerp niet in Storybook); het woord "Gem" in de kop (een afkorting zonder pictogram, terwijl de kolommen van `tableColumns` er een hebben); drie kolommen zonder terugval op twee (te smal op een middelbare breedte).

## De duim van een segmented control springt als de ruimte verandert

- **Datum:** 20 december 2026
- **Besluit:** bij een nieuwe keuze schuift de duim, en bij een nieuwe breedte van de plek springt hij (`data-jump`, #2231).
- **Waarom:** na het versmallen schoof de duim van zijn oude plek, stak buiten het scherm en liet de pagina opzij schuiven.
  Dat bleek bij drie opties op 320 pixels.
- **Alternatieven:** `overflow: clip` op de groep (knipt de focusrand van de opties af).

## Een lijst met scheidsrechters die opent is een eigen component

- **Datum:** 20 december 2026
- **Besluit:** `RefereeList` is een lijst met per rij een vlag, `PlayerName` met de jaren, het aantal wedstrijden en een pijl die de wedstrijden opent (#2243).
  - Zonder JavaScript is er geen pijl en staan de wedstrijden open.
    Met JavaScript verbergt CSS ze al voordat React draait (`@media (scripting: enabled)`), zodat de pagina niet verspringt.
  - De vlag is versiering; het land staat als verborgen tekst vóór de naam.
    `PlayerName` geeft de vlag anders een tekstalternatief, zonder komma.
- **Waarom:** de rij van de topscorers is een rij van een tabel en verbergt haar wedstrijden zonder JavaScript.
- **Alternatieven:** `ExpandableScorerRow` hergebruiken; `details` en `summary` (dan opent de hele rij, en de naam van de pijl staat niet vast).

## Een tabel met plaatsen kan sorteren, een tekstkolom blijft heel en kolommen kunnen weg zonder knop

- **Datum:** 20 december 2026
- **Besluit:** drie keuzes in `DataTable`, voor de scheidsrechters in Nederland (#2244).
  Bestaande tabellen veranderen niet.
  - `sortablePlaces` laat een tabel met een plaats in elke rij sorteren.
    De plaats sorteert zelf niet, en na het sorteren staat ze in elke rij, zonder ⋮.
  - Een kolom met `text: true` in een tabel met cijfers begint links, breekt niet af en gaat niet onder de naam.
  - `DataTable.More` met `button={false}` verbergt de kolommen met `more` op een smalle kaart, zonder knop, ook zonder JavaScript.
- **Waarom:** de tabel van de pagina sorteert en houdt de plaats op aantal wedstrijden.
  De kaart op een telefoon toont de jaren en het aantal, en de pagina heeft de rest.
- **Alternatieven:** een eigen tabel in de site; de plaats als gewone kolom (dan verliest een schermlezer "gedeeld"); de knop houden op de kaart.

## Met 6 of meer spelers in een rij steken de merken op een smal veld minder uit

- **Datum:** 20 december 2026
- **Besluit:** op een veld van `MatchPitch` van hoogstens 24 rem met 6 of meer spelers in een rij steken de merken op de hoeken 0,2 rem buiten het rondje, in plaats van 0,4 rem, en iets verder naar boven (0,05 rem) en naar onder (0,15 rem) (#2236).
- **Waarom:** met 7 in een rij is er op een telefoon van 390 pixels ongeveer 41 pixels per speler, en raakten de merken van buren elkaar.
  Door die verschuiving naar boven en onder blijft het rugnummer leesbaar.
  De rondjes, de merken zelf, de namen en de zin voor een schermlezer veranderen niet.
- **Alternatieven:** kleinere merken of rondjes (dan zijn het rugnummer en de pictogrammen slechter te lezen); de rij in twee regels breken (dan is de formatie niet meer te zien).

## `TopScorersTable` kan een derde kolom met cijfers hebben, en dat is de vette kolom

- **Datum:** 21 december 2026
- **Besluit:** `TopScorersTable` heeft `thirdFigure`: een derde kolom met cijfers na de tweede, uit `tableColumns`, met het getal `third` van elke rij (#2289).
  De kaart Betrokken bij doelpunten op Speeltijd gebruikt hem voor het totaal van doelpunten en assists.
  - **Vet, zonder balk:** de plekken staan op het totaal, dus de derde kolom is de vette.
    De eerste en de tweede zijn gewoon, en de tabel heeft geen balk, zoals met `secondFigure`.
    Vet is niet het enige teken: de kop zegt "totaal" voor een schermlezer en de legenda onder de tabel zegt het ook.
  - **Een rij:** spelers die een rij delen hebben in alle drie de kolommen hetzelfde getal.
  - Zonder `thirdFigure` is de tabel zoals hij was.
- **Waarom:** de kaart heeft drie cijfers, en een derde kolom is de kleinste wijziging aan een onderdeel dat al twee kan hebben.
- **Alternatieven:** een lijst `figures` met alle kolommen (verandert elke pagina die `figure` en `secondFigure` gebruikt); een nieuw onderdeel (twee tabellen die hetzelfde doen); alleen het totaal tonen (dan zie je niet hoe het totaal is opgebouwd).

## Het pictogram voor het totaal van doelpunten en assists is de schoen die een bal wegschopt

- **Datum:** 21 december 2026
- **Besluit:** `MatchIcon` heeft het pictogram `goalInvolvement` en `tableColumns` de kolom `goalInvolvement` met het woord `totaal` (#2289).
  - **De tekening:** de schoen van de assists op volle grootte, met een kleine bal rechtsboven boven de neus van de schoen.
    Een uitgesneden ring scheidt de bal van de schoen, zoals bij de pictogrammen met een badge.
    De bal heeft geen naden, alleen zijn rand en zijn vijfhoek, zodat hij op 16 pixels leesbaar blijft.
  - **Kleuren:** dezelfde klassen en tokens als `assists` en `goal`, ook in donker en bij geforceerde kleuren.
  - **Woorden:** het pictogram is versiering, en de kop zegt "totaal".
    Staat het ergens zonder kop, dan heet het "Doelpunten en assists samen".
- **Waarom:** de schoen houdt zijn eigen tekening, dus de kolom Assists en het totaal horen zichtbaar bij elkaar, en een schop die een doelpunt wordt vertelt wat het totaal is.
  Het volgt het patroon van de pictogrammen met een overlay.
- **Alternatieven:** bal en schoen naast elkaar (beide klein, druk op 16 pixels); de hele bal met een schoen in de hoek (op 16 pixels bijna de gewone bal van Doelpunten); een plusteken of een sigma (niet uit de familie van bal en schoen).

## `TopScorersTable` heeft `plain` voor een lijst waarin een lager getal beter is

- **Datum:** 21 december 2026
- **Besluit:** `TopScorersTable` heeft `plain`: één kolom met cijfers zonder balk en zonder vette kolom (#2292).
  De kaart Minuten per doelpunt op Speeltijd gebruikt hem.
  - **Geen balk:** een balk wordt langer bij een groter getal, en bij minuten per doelpunt is een groter getal slechter.
    Een omgekeerde balk is moeilijk uit te leggen, dus de plaats en het getal zeggen alles.
  - **Geen vette kolom:** de kolom is de enige, en zonder balk heeft vet niets om bij te horen.
    De kop en de legenda zeggen "minuten per doelpunt" voor een schermlezer en voor het oog.
  - **De tekst:** de rij toont `text` (het getal met een punt bij duizendtallen); `goals` is het getal zelf, waarop de pagina de plaatsen zet.
  - Zonder `plain` is de tabel zoals hij was.
- **Waarom:** het is de kleinste wijziging aan een onderdeel dat al tabellen zonder balk kent (`secondFigure` en `thirdFigure`), en de eerste lijst waarin de beste bovenaan staat met het laagste getal.
- **Alternatieven:** een omgekeerde balk (de beste de langste balk, maar de lengte betekent dan iets anders dan het getal); een nieuw onderdeel (twee tabellen die hetzelfde doen); `DataTable` met plekken (een andere look dan de lijsten ernaast).
- **Later:** zie _`TopScorersTable` sorteert op doelpunten en minuten per doelpunt_ (23 december 2026): `plain` is weg, want de kaart die hem gebruikte vervalt.

## Het pictogram voor minuten per doelpunt is de klok met een kleine bal erin

- **Datum:** 21 december 2026
- **Besluit:** `MatchIcon` heeft het pictogram `minutesPerGoal` en `tableColumns` de kolom `minutesPerGoal` met het woord `minuten per doelpunt` (#2292).
  - **De tekening:** de klok van `minutes`, met kroon, wijzerplaat en één wijzer, en een kleine bal rechtsonder, door een uitgesneden ring van de klok gescheiden.
    De wijzer staat links en boven, uit de buurt van de bal.
    De bal heeft geen naden, alleen zijn rand en zijn vijfhoek, zodat hij op 16 pixels leesbaar blijft.
  - **Kleuren:** dezelfde klassen en tokens als `minutes` en `goal`, ook in donker en bij geforceerde kleuren.
  - **Woorden:** het pictogram is versiering, en de kop zegt "minuten per doelpunt".
    Staat het ergens zonder kop, dan heet het "Minuten per doelpunt".
- **Waarom:** het getal is een tijd, dus de klok is de hoofdvorm en de bal de kleine toevoeging.
  Het is gebouwd als `goalInvolvement`, dus de pictogrammen van Speeltijd horen zichtbaar bij elkaar.
- **Alternatieven:** de bal als hoofdvorm met een kleine klok (de bal lijkt dan op Doelpunten); een klok boven een streep boven een bal (op 16 pixels onleesbaar); een klok en een bal met een schuine streep (lijkt op een procentteken); `minutes` hergebruiken (`tableColumns` kent één pictogram per kolom).

## Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart

- **Datum:** 21 december 2026
- **Besluit:** een stap die alleen naar een andere pagina gaat, is een link in een balk onderaan de kaart, `Card.Strip` (#2314).
  Een link ziet er nooit uit als een knop, en `Button` krijgt geen `href` (#1992).
  - **De balk:** een volle balk onderaan de kaart, tot aan de randen, met de tint 50 van de kleur als vulling en een lijn van 1 pixel erboven in tint 200.
    Hij is ongeveer 44 pixels hoog: 10 pixels boven en onder een link van 24 pixels.
    Alleen de tekst is de link, niet de balk, in gewoon gewicht en onderstreept, met de pijl direct achter de tekst.
    Twee links staan naast elkaar met 40 pixels ertussen; past de tweede niet, dan staat hij eronder met 6 pixels ertussen.
  - **De plek:** de balk is het laatste kind van de kaart.
    De kaart wordt een kolom waarin het deel boven de balk de ruimte neemt, dus de balk staat onderaan als de kaarten van een rij niet even hoog zijn, zonder marge.
    De kaart heeft geen opvulling onder de balk.
  - **De kleur:** `tone` is `game` (de standaard: de kleur van het spel van de kaart, en blauw buiten een spel), `blue` of `red`.
    De rode balk is voor een link die iets weghaalt.
    In donker volgen de tinten de donkere tokens van elk spel: vulling tint 800, lijn tint 700, tekst tint 200.
    De tokens heten `--hf-colour-strip-background-*`, `--hf-colour-strip-line-*` en `--hf-colour-strip-text-*`, met licht en donker naast elkaar, voor de vijf spellen, `blue` en `red`.
  - **Contrast:** de tekst haalt 4,5:1 op de vulling en de focusring 3:1, voor elke balk, in licht en in donker (`card-strip-css.test.ts`).
  - **Geforceerde kleuren en papier:** de onderstreping en de pijl blijven, de lijn boven de balk blijft een zichtbare lijn en de links hebben de kleur van links van het systeem; op papier heeft de balk geen vulling maar wel zijn lijn.
  - **`CardLink`** kiest zijn pictogram zelf en krijgt `icon="arrow-left"` voor een link terug, die zoals bij `Link` voor de tekst staat.
  - **`GameStatusCard`:** `action` heeft alleen `href` en `label`; het type `button`, het formulier met de GET-knop en `appearance` zijn weg.
    `more` is de tweede link in dezelfde balk.
    Elke kaart van een spel op Fans heeft de balk, welke tag hij ook heeft en ook voor een bezoeker zonder login.
  - **Het watermerk** staat rechtsboven, want de balk zou het dekken, en alleen een witte kaart heeft het nog.
- **Waarom:** een link en een knop zeggen iets anders, voor een schermlezer en voor het toetsenbord, en #1992 houdt ze uit elkaar.
  Een balk onderaan de kaart geeft de link toch een vaste plek en een duidelijke omgeving, en de onderstreping en de pijl maken hem herkenbaar.
  De link is 24 pixels hoog, het minimum van WCAG 2.5.8; een hogere link is de eerste verbetering als een tik naast de tekst mist.
- **Alternatieven:** een `ButtonLink` of een `Button` met `href` (een link die eruitziet als een knop); een link over de hele kaart (twee links in één kaart sluiten dat uit); de GET-knop houden.

## Een sorteerbare tabel kan rijnummers hebben

- **Datum:** 21 december 2026
- **Besluit:** `DataTable` heeft de optie `rowNumbers`: een kolom vóór de rijkoppen met de nummers 1 tot en met n van boven naar beneden (#2306).
  - **De nummers blijven bij het scherm:** de rij die bovenaan staat, heeft altijd 1, ook na het sorteren.
    Rijen met gelijke waarden krijgen elk een eigen nummer, want het is geen plaats in een ranglijst.
  - **De kop:** `#`, met het woord "nummer" voor een schermlezer en de titel "Nummer".
    De kolom sorteert niet en heeft geen item in de legenda.
  - **Naast `position`:** de nieuwe optie vervangt de regel van `position` en `sortablePlaces` niet.
    Een tabel met beide geeft bij het tekenen een fout met de naam van de tabel.
  - **Zonder sorteren:** een tabel die niet sorteert, kan ze ook hebben; de nummers tellen dan de rijen, een gaprij niet meegeteld.
- **Waarom:** de bezoeker wil een lange lijst op elke kolom ordenen en toch weten hoeveel rijen hij al gezien heeft.
- **Alternatieven:** de plaatsen met de rijen laten meereizen (`sortablePlaces`: een "1" ziet er na het sorteren uit als de plaats van de eerste in de ranglijst, en die bestaat hier niet); geen nummers.
- **Later:** de regel in _`DataTable` kan de plaats van een rij in een ranglijst tonen_ dat een tabel die sorteert geen plaats toont, blijft staan voor `position`.

## Een sorteerbare tabel kan in een beginvolgorde staan

- **Datum:** 21 december 2026
- **Besluit:** `DataTable` heeft de optie `defaultSort`, een kolom (de `name`) en een richting, en een kolom kan `startLow` zeggen (#2306).
  - **De server tekent de volgorde:** de rijen staan in die volgorde, met `aria-sort` en de pijl op de kop, en de kolom is het kerngetal van de tabel.
    Het werkt dus zonder JavaScript.
    Gelijke waarden staan op de rijkop, zoals in elke tabel met getallen.
  - **De derde klik:** na de eerste klik op een andere kop en de tweede die omkeert, geeft de derde de beginvolgorde terug en niet "ongesorteerd".
    De beleefde regel zegt dan "De tabel staat weer in de beginvolgorde".
    Een klik op de kop van de beginkolom zelf keert haar om, en de volgende zet haar terug.
  - **De eerste richting:** die van nu, getallen met het grootste eerst, tenzij de kolom `startLow` heeft: zij begint met het kleinste, zoals de minuten per doelpunt.
  - **Fouten:** een `defaultSort` met een kolom die niet bestaat of niet sorteert, of op een tabel met `sortable={false}`, geeft een fout bij het tekenen.
- **Waarom:** een lange lijst heeft een betekenisvolle volgorde, zoals de meeste minuten.
  Een bezoeker die zijn sortering kwijt wil, wil terug naar die volgorde en niet naar een willekeurige.
- **Alternatieven:** de volgorde van `rows` als beginvolgorde met een pijl die de pagina erbij zet (de tabel kent die volgorde dan niet en kan er niet naar terug); de beginvolgorde alleen in de browser instellen (zonder JavaScript staat de tabel dan in een andere volgorde).
- **Later:** de regels in _Elke tabel van `DataTable` die een lijst is, sorteert standaard_ dat de tabel zonder pijl begint en dat de derde klik de volgorde van de pagina teruggeeft, gelden voor een tabel zonder `defaultSort`.

## Een ontbrekend gegeven is een rustig streepje met een verborgen woord

- **Datum:** 21 december 2026
- **Besluit:** een cel van `DataTable` kan `{ missing: 'niet bekend' }` zijn (#2306).
  Ze toont een streepje (`–`, voor het oog) in de kleur van secundaire tekst en bevat een verborgen woord, zoals "niet bekend" of "geen keeper", dat de pagina meegeeft.
  - **Het sorteren:** zo'n cel telt als een lege cel en staat bij elke richting achteraan.
  - **Niet rood:** het is niet het teken van `DataTable.Mark`, dat de redactie in het beheer op ontbrekend werk wijst.
- **Waarom:** de bezoeker ziet een rustig streepje, en een schermlezer hoort wat er ontbreekt: het streepje alleen zegt dat niet.
- **Alternatieven:** hetzelfde rode teken (het zegt een bezoeker dat er iets mis is, terwijl er niets mis is met de tabel); `{ sortValue: null, spoken, text: '–' }` (kan al, maar dan geeft elke pagina het streepje zijn eigen kleur).
- **Later:** het besluit in _Het teken in een `DataTable` zegt dat er iets ontbreekt, en is rood_ blijft staan voor de redactie.

## Een tabel met veel kolommen toont op een telefoon één groep tegelijk

- **Datum:** 21 december 2026
- **Besluit:** `DataTable` heeft de optie `groups`: elke groep heeft een naam en de namen van haar kolommen (#2306).
  - **De rij knoppen:** past de tabel niet in zijn blok, dan staat boven de tabel een `SegmentedControl` met de naam "Kolommen", een knop voor elke groep, met `aria-pressed`.
    De ruimte is die van het blok zelf (een container query, onder 56rem), niet die van het scherm, zoals bij `DataTable.More`.
    Rijnummer en eerste kolom staan er altijd, en een kolom die in geen groep staat ook.
  - **Welke groep:** de tabel opent op de groep met de kolom waarop hij gesorteerd is.
    Staat die kolom in een andere groep dan de getoonde, dan zegt een regel boven de tabel "Gesorteerd op assists, van hoog naar laag".
  - **De legenda:** die onder de tabel toont alleen de kolommen van de getoonde groep, uit de pictogrammen en woorden van de kolommen, en de `legend` van de pagina toont waar alle kolommen er zijn.
    Beide staan in één alinea, zodat de tabel er één beschrijving van heeft.
  - **De beleefde regel:** een groep kiezen meldt "Toont de kolommen van Doelpunten: doelpunten, assists, totaal en minuten per doelpunt." De focus blijft op de knop.
  - **Zonder JavaScript en op papier:** er is geen rij knoppen en geen kolom verborgen.
    De hele tabel staat er, in de beginvolgorde, en schuift zijwaarts in zijn eigen vlak.
  - **Niet bewaard:** de keuze staat niet in het adres en wordt niet onthouden.
  - **Fouten:** een groep met een kolom die niet bestaat of de eerste kolom, of een tabel die niet sorteert, geeft een fout bij het tekenen.
- **Waarom:** vijftien kolommen zijn te veel voor één "Toon meer", en de bezoeker wil weten welke cijfers bij elkaar horen.
- **Alternatieven:** een tweede trede "Toon meer" (de bezoeker kiest niet wat hij ziet); een kolomkiezer met aankruisvakjes (te veel handelingen op een telefoon); zijwaarts scrollen (de naam staat dan buiten beeld).
- **Later:** een aanvulling op _Een tabel die niet past verbergt een kolom en wordt niet krapper_, geen omkering: `DataTable.More` blijft voor tabellen met een paar kolommen te veel.

## Drie kolommen erbij in `tableColumns`, elk met een eigen pictogram

- **Datum:** 21 december 2026
- **Besluit:** `tableColumns` heeft `playingTimeShare` ("aandeel speeltijd"), `wholeMatches` ("volle wedstrijden") en `substituteGoals` ("doelpunten als invaller"), en `MatchIcon` heeft voor elk een pictogram met dezelfde naam (#2307).
  De eigen kolommen van de kaarten Minuten, Negentig minuten en Invallers die scoorden in `ReportFiguresCards.tsx` vervallen: de kaarten gebruiken de gedeelde regels.
  - **Aandeel speeltijd:** de klok van `minutes`, met kroon en ring maar zonder wijzer, en daarin een deel gevuld, van twaalf uur met de klok mee en met ruimte tot de ring.
    Het verschilt van `minutes` door de vulling.
  - **Volle wedstrijden:** een 90 in een ring, met lijnen getekend en niet als tekst, zodat er geen lettertype nodig is.
    De cijfers zijn iets dunner (1,1) dan de ring (1,2).
  - **Doelpunten als invaller:** de bal van `goalsFor` met een groene badge, met een pijl omhoog in plaats van het plusteken.
    Het nieuwe teken `arrowUp` heeft dezelfde dikte als de andere tekens.
    De pijl verschilt op 16 pixels alleen van het plusteken van `goalsFor`; de projecteigenaar koos deze tekening met die kennis.
  - **Kleuren:** alleen de bestaande klassen en tokens, dus ook in donker en bij geforceerde kleuren zoals de andere pictogrammen.
  - **Woorden:** de pictogrammen zijn versiering, en de kop en de legenda zeggen het hele woord.
- **Waarom:** de tabel met alle spelers toont de drie kolommen, en de kaarten hadden ze al als eigen kolom met een leenpictogram (`started`, `minutes`, `goal`).
  Eén lijst houdt woord en pictogram bij elkaar (_Alle tabellen gebruiken één stel afkortingen voor hun kolommen_).
- **Alternatieven:** de eigen kolommen houden en in de tabel herhalen (twee woorden voor één ding); een voortgangsbalk voor het aandeel (geen teken van tijd); een veld met een klokje voor volle wedstrijden (druk op 16 pixels); een pijl met een kleine bal ernaast voor invallers (de projecteigenaar koos de badge).

## `?sorteer=<kolom>` mag in het adres als ingang vanaf een link, en een klik op een kop zet niets in het adres

- **Datum:** 21 december 2026
- **Besluit:** het adres van een pagina met een tabel mag `?sorteer=<kolom>` hebben, als ingang vanaf een link (#2309).
  - **Wat het doet:** de pagina geeft de kolom aan `defaultSort` van de tabel, dus de server tekent die volgorde, met de pijl en `aria-sort`, ook zonder JavaScript.
    De tabel opent op de groep kolommen die de kolom bevat.
  - **Wat het niet doet:** een klik op een kop zet niets in het adres en bewaart niets.
    De derde klik geeft de beginvolgorde terug, en dat is die van het adres.
  - **Onbekend:** een waarde die geen kolom is, een kolom die in dit seizoen ontbreekt en een waarde die twee keer voorkomt, geven de gewone beginvolgorde en geen pagina "niet gevonden".
- **Waarom:** een link vanaf een kaart moet de tabel in de goede volgorde openen, ook zonder JavaScript, en de pagina is dynamisch.
- **Alternatieven:** een anker zoals `#assists` met een script (werkt niet zonder JavaScript); elke klik in het adres zetten (elke klik wordt een verzoek, de tabel hoeft niet te herladen, en meerdere tabellen botsen).

## De keuzes van SegmentedControl en SegmentedLinks blijven één rij en schuiven zijwaarts

- **Datum:** 21 december 2026
- **Besluit:** beide onderdelen houden hun keuzes op één rij en laten die zijwaarts schuiven binnen de baan, op elke breedte; ze stapelen niet meer (#2329).
  - **Rij:** de baan is `overflow-x: auto` zonder scrollbalk, de keuzes breken niet af en krimpen niet (`white-space: nowrap`, `flex: 0 0 auto`).
    `data-stacked`, de meting die het zette en het afbreken zonder script zijn weg.
  - **Gekozen keuze:** `useSegmentedThumb` schuift de gekozen keuze naar het midden van de baan bij het laden (zonder animatie) en bij een nieuwe keuze.
    Een keuze die met het toetsenbord de focus krijgt, schuift zelf in beeld, met `scroll-padding-inline` als ruimte aan de rand.
  - **Baan:** het blok achter de gekozen keuze staat in de baan en schuift dus mee.
  - **Dat er meer is:** een afgesneden keuze aan de rand, zonder verloop of schaduw.
  - **Bewegen:** `scroll-behavior: smooth` alleen bij `prefers-reduced-motion: no-preference`.
  - **Papier:** ongewijzigd; de baan scrolt niet.
- **Waarom:** een rij onder elkaar vult een telefoon, en de lange namen die het stapelen nodig maakten (#1793) schuiven nu zonder de pagina te verbreden.
  Een rij die alleen in een eigen vak schuift, voldoet aan WCAG 1.4.10, en de toetsenbordbediening verandert niet.
- **Alternatieven:** alleen de groepen van de tabel laten schuiven (twee soorten gedrag naast elkaar); alleen `SegmentedControl`; een verloop of schaduw aan de rand (de afgesneden keuze zegt het al); een scrollbalk tonen (die maakt de baan hoger).

## `MatchFigures` toont de cijfers van twee clubs, op een `SplitBar` met een zichtbare 0

- **Datum:** 22 december 2026
- **Besluit:** een nieuw onderdeel `MatchFigures` toont de cijfers van een wedstrijd: boven de rijen de twee clubs met een vlak in hun kleur, en per cijfer het label gecentreerd boven één `SplitBar` met getallen (#2345).
  Een schermlezer krijgt een tabel met het onderschrift "Cijfers van de wedstrijd", het label als rijkop en de naam van elke club als kolomkop; de balken en de clubs erboven zijn versiering (`aria-hidden`).
  Het onderdeel heeft geen kop en geen kaart: de pagina zet het in een `Card`.
  - **`SplitBar` krijgt `showEmpty`:** een deel van 0 blijft dan staan als lege balk met een rand van 1 pixel in de kleur van de toon, met zijn getal erin in de kleur van de tekst.
    Zijn alle delen 0, dan zijn ze even lang.
    Zonder de instelling verandert niets: elk bestaand gebruik ziet er hetzelfde uit.
  - **`SplitBar` krijgt twee tonen,** `ours` en `theirs`, en een `text` per deel: wat het deel toont in plaats van zijn aantal (`62%`, `1,8`).
    sc Heerenveen is altijd blauw en de tegenstander altijd grijs, thuis en uit.
  - **Tokens:** `--hf-colour-club-ours` (blue-700, in donker blue-400) en `--hf-colour-club-theirs` (grey-600, in donker grey-300), met `--hf-colour-text-on-part` voor het getal.
    Het getal haalt 4,5:1 op zijn deel: ours 9,3 licht en 6,1 donker, theirs 6,4 licht en 10,9 donker.
    Het deel haalt 3:1 tegen elke kaart: de laagste waarden zijn ours op de warme kaart in donker (3,1) en theirs op de warme kaart in licht (5,3).
    Het getal van een leeg deel staat in de kleur van de tekst, 8,8:1 of meer op elke kaart.
    Een test in `MatchFigures.test.tsx` meet het.
- **Waarom:** één balk in het designsysteem, en een paar van twee getallen toont met een weggelaten 0 maar één getal.
  De kleur is nooit het enige teken: elk getal staat in zijn deel en een groter getal is niet alleen een langer deel.
- **Alternatieven:** een eigen balk voor de kaart (twee balken die op elkaar lijken); de donkere kleuren van het ontwerp (#c8c3b6) als aparte waarde (de schaal heeft grey-300, die dichtbij ligt en een token is).
- **Later:** zie _In geforceerde kleuren onderscheidt `MatchFigures` de clubs met een zware en een dunne rand_ en _`MatchFigures` houdt clubnamen heel en een label bij zijn balk_ (23 december 2026, #2464).
- **Later:** zie _De pagina van een wedstrijd heeft meer lucht, een lichter grijs en kleinere uitslagen_ (23 december 2026, #2476): `--hf-colour-club-theirs` is in licht de nieuwe tint grey-550 (`#77726a`).
  Wit haalt er 4,77:1 op, en het deel 3,9:1 of meer tegen elke kaart.

## Elke uitslag van een wedstrijd noemt de thuisclub eerst

- **Datum:** 22 december 2026
- **Besluit:** de uitslag van één wedstrijd noemt de thuisclub eerst, op de site en in het beheer, zonder uitzondering (#2373).
  Dat geldt ook voor de rust, de stand na negentig minuten, de strafschoppen en de tussenstand.
  Tellingen over thuis- en uitwedstrijden samen zijn geen uitslag van één wedstrijd: doelpunten voor en tegen, de kaart Uitslagen geteld en het zoekfilter op uitslag houden onze doelpunten voorop.
  De andere plekken die nog onze doelpunten voorop zetten, volgen in #2374 en #2375.
- **Waarom:** twee volgordes op één pagina laten niet zien wie er voor stond.
- **Alternatieven:** altijd sc Heerenveen eerst (botst met de kop); ook de tellingen omdraaien (telt winst en verlies op onder één uitslag).
- **Later:** zie _Eén functie bepaalt de volgorde van een uitslag, en een test houdt dat zo_ (22 december 2026): #2375 heeft de laatste plekken omgezet.

## De zin van de balk Wedstrijdverloop noemt de clubs

- **Datum:** 22 december 2026
- **Besluit:** de verborgen zin van `MatchScoreBar` noemt eerst beide clubs, de thuisclub voorop, en schrijft elke stand met "tegen" (#2373).
  Zoals "Stand per moment, Testdorp FC tegen sc Heerenveen: 0 tegen 0 van minuut 0 tot 47; 1 tegen 0 van minuut 47 tot 90."
  Het onderdeel krijgt daarvoor `home` en `opponent`, met dezelfde namen als `MatchHeader`.
  Een wedstrijd op neutraal terrein volgt `home`, zoals de kop.
- **Waarom:** zonder kop in beeld zegt "1 tegen 0" niet wie er voor staat.
- **Alternatieven:** "de thuisclub eerst" zonder namen (dan moet de luisteraar weten wie thuis speelde).

## Eén functie bepaalt de volgorde van een uitslag, en een test houdt dat zo

- **Datum:** 22 december 2026
- **Besluit:** `homeFirst(home, ours, theirs)` in `@fansite/design-system/score` geeft twee waarden in de volgorde van de clubs, de thuisclub eerst (#2375).
  Componenten, pagina's, het beheer, `packages/db` en `packages/shared` gebruiken die; `@fansite/shared` hangt daarvoor van `@fansite/design-system` af.
  `apps/site/src/score-order.test.ts` faalt als een bronbestand twee cijfers van ons en van hen naast elkaar schrijft zonder die functie.
  De tellingen over thuis- en uitwedstrijden staan met hun reden op een lijst in de test, en de test zegt in zijn commentaar welke schrijfwijzen hij niet ziet.
  De importer valt buiten de test: zijn logs en rapporten staan niet op de site of in het beheer.
- **Waarom:** elke plek koos de volgorde zelf, en daardoor bleef op een paar plekken onze score voorop staan.
- **Alternatieven:** de functie in `@fansite/shared` (het designsysteem krijgt dan een afhankelijkheid met `nodemailer`); een eigen regel van ESLint (meer gereedschap voor hetzelfde).

## Een kolom met getallen in een tabel met tekst staat rechts

- **Datum:** 22 december 2026
- **Besluit:** een kolom van `DataTable` met `appearance="text"` kan `numeric` zijn (#2385).
  De kop en de cellen staan dan aan het eind, op elke breedte, zoals in een tabel met getallen.
  Een kolom met `bar` heeft dat al, ook waar de balken wegvallen.
  Een kolom met een datum, een seizoen, een uitslag, gemengde gegevens of tekens (`mark`) krijgt het niet.
- **Waarom:** zonder dat staan de eenheden van punten, aantallen en gemiddeldes niet onder elkaar.
- **Alternatieven:** de tabel zelf laten raden aan de hand van de cellen (een cel is vaak al opgemaakte tekst, en een lege of nieuwe rij zou de kolom laten verspringen); per pagina CSS.

## Een compacte rij kerngetallen zet er vier naast elkaar vanaf 28 rem

- **Datum:** 23 december 2026
- **Besluit:** `KeyFigures` heeft `compact` (#2434): een getal van 2 rem met alleen het woord eronder, met minder binnenruimte.
  Vier staan op één rij vanaf 28 rem van de rij, en anders twee aan twee; de kolommen staan 1 rem uit elkaar, op één rij 0,75 rem.
  De korte regel per getal (`note`) is daarom niet meer verplicht.
- **Waarom:** boven een tabel zijn de cijfers een samenvatting, en de kolom van een speler is hoogstens 38 rem, zodat `across` (42 rem) er nooit geldt.
- **Alternatieven:** `across` een lagere grens geven (dat verandert de andere pagina's); een eigen component.

## Het label van een tekst van een taalmodel is een eigen component, met een paarse vonk

- **Datum:** 23 december 2026
- **Besluit:** `AiLabel` zet "Gegenereerd door AI" met het teken `spark` direct na een tekst (#2434).
  Het is klein en in de kleur van secundaire tekst.
  Past het niet op de regel, dan gaat het in zijn geheel naar de volgende; alleen als het breder is dan een regel, breekt het.
  De vonk heeft het token `--hf-colour-icon-spark`: `#6d28d9` in licht en `#c4b5fd` in donker.
- **Waarom:** de woorden zijn rustig tekst, en de vonk maakt het label herkenbaar.
- **Alternatieven:** een voetnoot; alleen "AI"; de woorden ook in paars of in een kleurverloop.

## Het liggende veld loopt in een kaart tot de randen en toont namen in vakken van 76 pixels

- **Datum:** 23 december 2026
- **Besluit:** `MatchPitch` past liggend in een kaart van 696 pixels (#2451).
  - In een `Card` loopt het liggende veld op het scherm tot de zijranden van de kaart, zonder zijlijnen en ronde hoeken.
    Op papier blijft het binnen de tekst.
  - Een naam heeft een vak van hoogstens 4,75 rem (76 pixels).
    Met vijf rijen is dat minder, omdat de rijen daar dichter op elkaar staan.
    De keeper staat op 0,056 van de lengte van zijn doellijn en de rijen beslaan 0,389 (rechtop blijft het 0,075 en 0,365).
  - De rondjes zijn liggend 2,5 rem, ook in een breed venster.
  - Staan twee spelers van een team op dezelfde hoogte in rijen die naast elkaar liggen, zoals de middelste aanvallende middenvelder en de spits in 4-2-3-1, en zijn beide namen lang, dan staat een van de twee 1 rem lager.
    Dat is zo tot een veld van 50 rem, waar de rijen te dicht op elkaar staan.
    Lang is: de breedste regels van beide namen tellen samen 19 letters of meer.
    Een naam breekt na een spatie of streepje, en alleen als hij niet in het vak past (ongeveer 11 letters).
  - Staat er één ploeg op het veld, dan staat het halve veld liggend links, met wat onder het veld hoort (de wissels) ernaast.
    Onder dat veld en ernaast staan de uitleg, en daaronder de zin en de lijst van de andere ploeg.
  - `MatchPitch` heeft `heading` voor de kop van de kaart, op de regel van de clubs en formaties.
- **Waarom:** naast de zijkolom van een wedstrijd is er 694 pixels.
  Met het oude naamvak van ongeveer 56 pixels braken namen midden in een woord.
  Het veld houdt zijn verhouding 16 bij 9 (3 bij 2 bij een volle formatie).
- **Alternatieven:** het veld over de volle breedte met de zijkolom eronder; een vaste hoogte van 400 pixels; rondjes van 48 pixels met een hoger veld; de tegenstander rechts op het halve veld; de rijen verder uit elkaar in plaats van een speler lager (de afstand is dan niet genoeg zonder het veld breder te maken); de namen afbreken.
- **Later:** zie _De pagina van een wedstrijd heeft meer lucht, een lichter grijs en kleinere uitslagen_ (23 december 2026, #2476): onder de kop van de kaart staat evenveel wit als erboven.

## Een pagina met iets breeds heeft kolommen van 43,5 en 18,5 rem vanaf 66 rem

- **Datum:** 23 december 2026
- **Besluit:** `Page.Main` krijgt `columns="wide-main"`: een hoofdkolom van 43,5 rem en een zijkolom van 18,5 rem, met 2 rem ertussen (#2453).
  Die staan pas naast elkaar vanaf 66 rem.
  Van 52 tot 66 rem is het één kolom van hoogstens 43,5 rem, links onder het logo.
- **Waarom:** het liggende veld heeft een kaart van 40 rem of meer nodig.
  Met de grens van 52 rem staat het naast een zijkolom rechtop en is het ongeveer 550 pixels breed.
- **Alternatieven:** de bestaande `side` van 38 en 24 rem; eigen CSS in de site.

## Een lijst kan haar items naast elkaar zetten

- **Datum:** 23 december 2026
- **Besluit:** `List` krijgt `across`: hoogstens drie items naast elkaar, elk minstens 12 rem, en onder elkaar op een smal scherm (#2453).
  De verhalen van fans op de pagina van een wedstrijd gebruiken het.
- **Waarom:** over de volle breedte worden de regels van een verhaal anders te lang.
- **Alternatieven:** `List columns`, dat een verhaal over twee kolommen kan breken; kaarten in `CardColumns`, die geen lijst meer zijn.

## De kop van een wedstrijd is laag, met een regel boven de uitslag

- **Datum:** 23 december 2026
- **Besluit:** `MatchHeader` kan met `meta` een kleine, gecentreerde regel boven de clubs tonen, en de feiten zijn optioneel (#2452).
  De kop "Wedstrijdverloop" boven de balk is alleen voor een schermlezer.
  Een kaart met een `MatchHeader` heeft boven en onder de helft van de grote ruimte (12 pixels), en de balk staat er een kleine stap onder.
  De namen staan vanaf 19 rem links en rechts met de uitslag in het midden, dus ook op een telefoon.
  Onder 40 rem staan de doelpuntenmakers onder de namen en de uitslag, elke club op de helft van de breedte.
  Daar heeft elk doelpunt een eigen regel, zonder punt erachter; vanaf 40 rem staan ze naast elkaar met een punt ertussen (#2453).
  De pil staat daar op een eigen regel onder de namen, zodat een lange pil als "Voorbeschouwing" een naam niet breekt.
  Smaller, zoals met grote tekst, staat elke club met zijn doelpunten op een eigen regel.
- **Waarom:** de opstelling komt zo op het eerste scherm.
  Met de uitslag tussen de namen is de kaart op 390 pixels ongeveer 200 pixels hoog in plaats van 263.
  In de smalle kolom van een naam braken hele namen op een telefoon over twee regels.
- **Alternatieven:** alle feiten in de kop houden; op een telefoon de clubs onder elkaar, zoals eerst; alleen achternamen (`MatchHeader` krijgt de naam als één tekst).
- **Later:** zie _De pagina van een wedstrijd heeft meer lucht, een lichter grijs en kleinere uitslagen_ (23 december 2026, #2476): de kaart met de kop heeft boven en onder de gemiddelde ruimte (16 pixels), en de balk staat ook de gemiddelde ruimte eronder.

## Het verloop loopt in twee even hoge kolommen

- **Datum:** 23 december 2026
- **Besluit:** vanaf 40 rem lopen de twee helften van `MatchTimeline` als één lijst door twee CSS-kolommen van ongeveer even hoog (#2452).
  "Verlenging" en "Minuut onbekend" staan er, zoals eerst, over de volle breedte onder.
  De volgorde in de HTML verandert niet.
  Een gebeurtenis breekt niet, en een kop blijft bij wat erop volgt.
  Een blok met hoogstens twee gebeurtenissen blijft heel.
  In een langer blok is de kop een ondeelbaar vak met ruimte eronder, en een negatieve marge trekt de lijst erin.
  Op papier geldt hetzelfde; Safari drukt geen CSS-kolommen af en geeft daar één kolom.
- **Waarom:** de kaart wordt korter, zonder lege plek onder de kortste helft.
  Firefox en Safari negeren `break-after: avoid` op een kop.
- **Alternatieven:** een kolom per helft, met een lege plek onder de kortste; verlenging mee laten lopen in de kolommen; alleen `break-after: avoid` (dan eindigt in Safari en Firefox soms een kolom op een kop); een kop en de eerste regel samen in een vak (dat verandert de HTML).

## De regels van het beheer en het hoofdmenu met Beheer schuiven opzij

- **Datum:** 23 december 2026
- **Besluit:** de regels van het menu van het beheer en het hoofdmenu met "Beheer" schuiven opzij in plaats van door te lopen (#2462).
  Op 20em en smaller lopen ze door op een nieuwe regel.
  Voor wie niet is ingelogd, verandert het hoofdmenu niet.
  - **De rij** is de `ShortcutsRow` van de balken van de openbare site, met dezelfde vervaging.
    Met `current` brengt hij ook een link met `aria-current="true"` in beeld, en opnieuw na een klik binnen de site.
    De balk met subpagina's en "Op deze pagina" krijgen dat niet en werken zoals eerst.
    In een browser zonder scroll-gestuurde animaties is de vaste vervaging van het hoofdmenu niet breder dan de ruimte na de laatste link.
    Die link vervaagt daardoor niet als het menu past of tot het einde is geschoven.
  - **Het hoofdmenu** krijgt `scrolls` op `Navigation`; de site zet hem aan voor wie is ingelogd.
  - **De volgorde in de code:** met `scrolls` komt de balk met subpagina's na alle links van het menu, niet direct na de link van zijn onderdeel.
    Zo volgen het toetsenbord en de schermlezer wat je ziet.
- **Waarom:** op een telefoon kost een tweede regel ruimte, en de balken van de openbare site schuiven al zo.
  Een rij die schuift, kan de balk met subpagina's niet tussen haar links houden: die zou mee schuiven en mee vervagen.
- **Alternatieven:** blijven doorlopen (de regels zijn hoger en "Forum" staat alleen op een tweede regel); ook het menu voor bezoekers laten schuiven (dat past nu en hoeft niet te veranderen); de balk in het onderdeel van zijn link laten en hem met absolute positie buiten de rij zetten (de vervaging raakt hem dan ook, en zijn hoogte moet vooraf bekend zijn).
- **Later:** zie _Onder 30rem staan de links van een schuivend hoofdmenu minstens 1rem uit elkaar_ (23 december 2026, #2464).

## Onder 30rem staan de links van een schuivend hoofdmenu minstens 1rem uit elkaar

- **Datum:** 23 december 2026
- **Besluit:** in een hoofdmenu met `scrolls`, zoals dat met "Beheer", staan de links onder 30rem minstens 1rem uit elkaar (#2464).
  Past de rij, dan zijn ze nog steeds over de breedte verdeeld.
  Het menu zonder `scrolls` houdt 0,5rem, en op 20em en smaller, waar het doorloopt, verandert niets.
- **Waarom:** in een rij die opzij schuift leest 0,5rem slecht, en ruimte besparen hoeft daar niet.
- **Alternatieven:** ook het menu voor bezoekers op 1rem (dan passen de vijf links niet op één regel van 360 pixels).

## In geforceerde kleuren onderscheidt `MatchFigures` de clubs met een zware en een dunne rand

- **Datum:** 23 december 2026
- **Besluit:** in geforceerde kleuren zijn de vlakken en de delen van de balken van beide clubs open, dat van sc Heerenveen met een rand van 3 pixels en dat van de tegenstander met een rand van 1 pixel, ook een deel van 0 (#2464).
  De regels staan in `match-figures.css`, dus andere balken veranderen niet.
- **Waarom:** hetzelfde als bij het veld van de opstelling, en zonder kleur zie je welk deel van welke club is.
- **Alternatieven:** gevuld en open (in een balk met een getal kan een deel niet gevuld zijn).

## `MatchFigures` houdt clubnamen heel en een label bij zijn balk

- **Datum:** 23 december 2026
- **Besluit:** de twee clubnamen staan naast elkaar als beide op één regel passen, en anders elk op een eigen regel, de uitclub rechts (#2464).
  Alleen een naam die ook op een eigen regel niet past, loopt door, zonder koppelteken.
  Op papier blijft een rij met label en balk op één pagina (`break-inside: avoid`).
- **Waarom:** twee kolommen van gelijke breedte braken "sc Heerenveen" in een smalle kaart, en Chromium zette op liggend papier een label over de balk erboven.
- **Alternatieven:** de namen in elke smalle kaart onder elkaar, ook als ze naast elkaar passen; de hele kaart niet laten breken (een kaart die hoger is dan een pagina breekt toch).

## De lijst van een team dat niet op het veld staat, toont doelpunten en kaarten in de vorm van de wissels

- **Datum:** 23 december 2026
- **Besluit:** in de lijst onder het veld (`MatchPitch`) en bij de wissels (`MatchSubstitutes`) staan achter de naam eerst elk doelpunt en dan elke kaart, op volgorde van de klok (#2465).
  Een teken is een punt, het pictogram en de minuut; een benutte strafschop heeft "str." erachter en een rode kaart "rood".
  Een gele en een rode kaart hebben dezelfde vorm, en zonder "rood" is kleur het enige verschil (WCAG 1.4.1).
  De wissels tonen daarmee ook hun kaarten en strafschoppen.
  Beide lijsten tekenen de tekens met `PlayerMarks`.
  In de lijst is alleen de naam de link.
  Een schermlezer hoort per regel de naam, het rugnummer, "aanvoerder" en dan de tekens in woorden.
  Het veld zelf toont zoals eerst alleen de zwaarste kaart.
- **Waarom:** wie scoorde of een kaart kreeg, hoort niet weg te vallen omdat de formatie niet getekend kan worden, en twee lijsten in dezelfde kaart zien er hetzelfde uit.
- **Alternatieven:** één bal met vier minuten erachter (wijkt af van de wissels); de tekens alleen in de nieuwe lijst (dan verschillen de twee lijsten).
- **Later:** sinds 23 december 2026 staat er geen "rood" meer achter een rode kaart (#2470); zie _De rode kaart is in donker donkerrood, en "rood" vervalt_.

## Tussen de onderdelen van de kaart "Opstelling" staat `--hf-space-m`

- **Datum:** 23 december 2026
- **Besluit:** onder het veld en zijn uitleg staat tussen de onderdelen van de kaart (de opmerkingen, de lijst van elk team, de wissels van elk team met de bank) `--hf-space-m` (#2465).
  Tussen een kop en wat erbij hoort, staat `--hf-space-s`.
  Het veld en wat erboven staat, veranderen niet.
- **Waarom:** een kop hoort bij wat eronder staat, en niet bij de naam erboven.
- **Alternatieven:** alleen boven "Wissels" meer ruimte (dan verschillen de onderdelen onderling).

## Een basisspeler in de lijst die eruit ging, heeft de rode pijl onder zijn naam

- **Datum:** 23 december 2026
- **Besluit:** in de lijst onder het veld staat bij een basisspeler die eruit ging op de tweede regel onder zijn naam de rode pijl omlaag en de minuut, zonder het woord "eruit" (#2465).
  Is hij ook aanvoerder, dan staan "aanvoerder" en de pijl op die regel, met een punt ertussen.
  Een schermlezer hoort "eruit in minuut 74" na de doelpunten en de kaarten.
  Het veld zelf blijft "eruit 62’" schrijven.
- **Waarom:** zo houden de doelpunten en kaarten de regel van de naam, zoals bij de wissels.
- **Alternatieven:** achter de naam bij de andere tekens (de regel loopt dan eerder door); het woord "eruit" erbij, zoals op het veld (de pijl zegt het al).
- **Later:** sinds 23 december 2026 staan de rode pijl en de minuut op de regel van de naam, met een punt ervoor (#2468); zie _In de lijst onder het veld staat de rode pijl met de minuut op de regel van de naam_.

## Wie op de bank bleef, staat zonder eigen kopje in de lijst van de wissels

- **Datum:** 23 december 2026
- **Besluit:** onder "Wissels `<team>`" staan in één lijst eerst wie erin kwam en direct daarna wie op de bank bleef, op rugnummer, zonder kopje "Op de bank" (#2465).
  Een schermlezer hoort één lijst, met bij wie niet speelde "niet ingevallen".
- **Waarom:** de ring, de pijl en de minuut zeggen al wie erin kwam, en de kaart heeft zo een onderdeel minder.
- **Alternatieven:** het kopje "Op de bank" houden (een extra onderdeel in een volle kaart).

## In de kaart "Opstelling" staan alle rugnummers gecentreerd in een kolom van 2rem

- **Datum:** 23 december 2026
- **Besluit:** in de lijst onder het veld staan de rugnummers gecentreerd in een kolom van 2rem, zoals op de bank en in de rondjes van de wissels (#2465).
  Alleen in deze kaart; elders blijft het nummer bij de naam van een speler links staan, en een lijst zonder nummers houdt geen kolom.
- **Waarom:** zo staan de nummers van de lijst, de bank en de rondjes op één lijn.
- **Alternatieven:** rechts uitgelijnd (dan staan ze uit de lijn met de nummers in de rondjes).
- **Later:** sinds 23 december 2026 zijn de rugnummers in de lijst onder het veld rechts uitgelijnd (#2468); zie _In de lijst onder het veld staan de rugnummers rechts uitgelijnd_.

## In de lijst onder het veld staan de rugnummers rechts uitgelijnd

- **Datum:** 23 december 2026
- **Besluit:** in de lijst onder het veld staan de rugnummers rechts uitgelijnd, in een kolom van 2rem (#2468).
  Op de bank en in de rondjes van de wissels blijven ze gecentreerd.
- **Waarom:** bij deze lijst staan geen rondjes ernaast om mee uit te lijnen, en zo staan de eenheden onder elkaar.
- **Alternatieven:** gecentreerd houden, zoals op de bank (daar staan de nummers onder de rondjes en blijven ze gecentreerd).

## In de lijst onder het veld staat de rode pijl met de minuut op de regel van de naam

- **Datum:** 23 december 2026
- **Besluit:** bij een basisspeler in de lijst die eruit ging, staan de rode pijl en de minuut achter de doelpunten en de kaarten, met een punt ervoor (#2468).
  Ze gaan samen naar de volgende regel als ze niet passen.
  "aanvoerder" houdt een eigen regel onder de naam.
- **Waarom:** het is een teken zoals de doelpunten en de kaarten, en de rij blijft zo één regel als het past.
- **Alternatieven:** op de tweede regel houden (een extra regel per gewisselde speler).

## De rode kaart is in donker donkerrood, en "rood" vervalt

- **Datum:** 23 december 2026
- **Besluit:** de rode kaart is in het donkere thema donkerrood (rood-700), en het woord "rood" erachter vervalt in beide thema's (#2470).
  In licht, op papier en in een browser zonder `light-dark()` blijft ze rood-600, en het geel verandert niet.
- **Waarom:** rood en geel verschillen dan in licht (3,45:1) en donker (4,86:1) minstens 3:1 in helderheid, dus ook wie de kleuren niet ziet, houdt ze uit elkaar.
- **Alternatieven:** donkerrood in beide thema's (licht voldoet al); een kruis op de rode kaart; het woord houden (een extra woord achter elke rode kaart).

## Het deel "Weggestuurd" van een balk houdt zijn kleuren

- **Datum:** 23 december 2026
- **Besluit:** `--hf-colour-appearance-sent-off` blijft rood-600 in licht en rood-400 in donker, met een eigen waarde in plaats van `--hf-colour-card-red` (#2470).
- **Waarom:** het deel heeft geen rand, en rood-700 haalt op een donker vlak geen 3:1.
- **Alternatieven:** de balk mee donkerder maken (te weinig contrast in donker).

## De pagina van een wedstrijd heeft meer lucht, een lichter grijs en kleinere uitslagen

- **Datum:** 23 december 2026
- **Besluit:** de onderdelen van de pagina van een wedstrijd krijgen wat meer ruimte (#2476).
  - **`MatchPitch`:** in een `Card` staat er tussen de kop en het veld evenveel wit als boven de kop: 24 pixels, en 16 op een scherm smaller dan 40 rem.
    Breken de clubs onder de kop af, dan geldt dat wit onder de clubs.
  - **Uitleg onder het veld:** 16 pixels tussen het veld en de uitleg in plaats van 8, en 8 pixels tussen de regels in plaats van 4.
    Het rondje van het voorbeeld telt zijn ring mee boven en onder.
  - **`MatchHeader`:** een kaart met de kop heeft boven en onder 16 pixels in plaats van 12.
    Onder de regel met de dag en de competitie staan 8 pixels in plaats van 4.
    De balk Wedstrijdverloop staat de gemiddelde ruimte van de stroom eronder, in plaats van de kleine.
  - **`RoundResults`:** de rijen staan in de kleine tekst, met 4 pixels naast de stand in plaats van 12.
    De grens van 15em voor lopende tekst telt nu in die kleine tekst.
  - **Grijs:** `--hf-colour-club-theirs` is in licht de nieuwe tint grey-550 (`#77726a`).
- **Waarom:** de pagina oogt rustiger.
  In ronde 17 breekt op 390 pixels geen rij meer af (was 1 van 8), en op 1280 pixels 2 (was 4).
  Met 8 pixels naast de stand waren dat er 3.
- **Alternatieven:** grey-500 (wit haalt daar 4,21:1); 8 pixels naast de stand; alleen de ruimte naast de stand smaller maken; 24 pixels boven en onder de kop op een breed scherm (twee keer zo veel als nu).

## De delen van een speler zijn in licht een tint lichter, en Ingevallen heeft een donker getal

- **Datum:** 23 december 2026
- **Besluit:** in licht is De hele wedstrijd blauw 700, Gewisseld blauw 500 en Ingevallen de nieuwe stap blauw 450 (`#5287d0`) (#2474).
  Het getal in het deel Ingevallen is blauw 950, met de nieuwe rol `--hf-colour-text-on-came-on`.
  Donker en Weggestuurd veranderen niet.
  - Blauw 450 haalt 3:1 op alle vlakken (3,02:1 op het warme vlak).
    Blauw 950 haalt 4,97:1 op blauw 450, en wit haalt daar geen 4,5:1.
  - Gewisseld en Ingevallen verschillen 1,28:1.
    In de rijen helpen de hoogte en de uitleg, in de balk de volgorde, de getallen en de zin.
- **Waarom:** de kaart oogt rustiger.
- **Alternatieven:** de kleuren houden.

## De balkjes van `MatchBars` zijn 22 pixels hoog, met 11 pixels tussen de rijen

- **Datum:** 23 december 2026
- **Besluit:** een vol balkje is 22 pixels hoog in plaats van 28, en tussen de rijen staat 11 pixels (#2474).
  De hoogte blijft de gespeelde minuten.
- **Waarom:** zo zijn de minuten te zien en blijft de kaart compact.
- **Alternatieven:** gelijke vierkantjes, in één rij of doorlopend (dan vallen de minuten weg).

## `DescriptionList` heeft bredere kolommen voor lange waarden

- **Datum:** 23 december 2026
- **Besluit:** `DescriptionList` krijgt `long`: zonder `stacked` zijn de kolommen dan minstens 12 rem, zodat een smalle kaart er één heeft en de hoofdkolom van een pagina twee (#2475).
- **Waarom:** een dag met een wedstrijd past niet in een kolom van 8 rem, en de kaart Mijlpalen van een speler wil twee kolommen in de brede kolom en één op een telefoon.
- **Alternatieven:** `stacked` (lijnen tussen de paren en altijd één kolom); de standaard van 8 rem (vier smalle kolommen).

## Een legenda eindigt niet op een punt

- **Datum:** 23 december 2026
- **Besluit:** geen legenda eindigt op een punt, nergens op de site.
  - Een zin die erop volgt, begint op een eigen regel en houdt zijn punt.
    De legenda is daarvoor een blok (`.hf-table-legend`), dus een pagina zet de zin er gewoon achter.
  - Letters en andere tekens, zoals "W wedstrijden", "Resultaat:" en de "!" van een opvallende uitslag, zijn items van dezelfde legenda als de pictogrammen (`{ abbreviation, name }`), zonder "·" en zonder punten ertussen.
- **Waarom:** sommige legenda's hadden een punt en andere niet, en de projecteigenaar wil er geen.
  Op een eigen regel lopen de legenda en de zin niet in elkaar over, en een schermlezer hoort een pauze.
- **Alternatieven:** de punt overal (sommige legenda's kregen er dan een zonder zin erachter); de zin achter de legenda zonder punt (dan lopen ze in elkaar over); de letters als losse tekst met "·" naast de pictogrammen houden (een blok zet de pictogrammen dan op een eigen regel achter een los "·").
- **Keuzes bij het bouwen:**
  - De optie `fullStop` van `tableLegend` is weg: haar laatste gebruiker verdween met #2474.
  - De legenda's met letters boven en onder de cijfers van de fans en de tabellen in Beheer zijn ook items van `tableLegend`.
  - Uitleg in hele zinnen houdt haar punt: die van het veld per seizoen, en die onder de grafieken over een selectie die waarschijnlijk niet compleet is.

## De spelers op het veld zijn links, met een streep onder de naam die er altijd is

- **Datum:** 23 december 2026
- **Besluit:** een speler op het veld met een pagina is één link, van ons en van de tegenstander: de schijf met haar tekens en de naam samen (#2480).
  Alleen de naam is onderstreept, altijd, en de streep is dikker onder de muis en met de focus.
  De link heet de zin die een schermlezer per speler hoort, zoals bij de wissels, omdat de tekening voor hem verborgen is.
  Staat onder de schijf een beginletter voor een naamgenoot, dan begint die zin bij een link met "J. de Vries, voornaam Jan", zodat de zichtbare tekst in de naam van de link staat (WCAG 2.5.3).
  Een tegenstander heeft zijn hele naam in één stuk: zijn voornaam is dan wat vóór de getoonde achternaam staat.
  Eindigt de hele naam niet op die achternaam, dan volgt de hele naam.
- **Waarom:** een basisspeler zonder doelpunt of kaart had geen link meer, en je ziet zo welke tegenstander een pagina heeft.
  De regel van 17 november over onderstrepen blijft gelden.
- **Alternatieven:** de streep alleen onder de muis (een telefoon heeft die niet); de lijst met basisspelers weer onder het veld (lang, en elke naam twee keer).

## De naam van een speler op het veld houdt de kleur van de tekst

- **Datum:** 23 december 2026
- **Besluit:** de naam van een link op het veld heeft de kleur van de tekst, niet die van een link.
- **Waarom:** de kleur voor links haalt op het gras niet genoeg contrast.
- **Alternatieven:** de kleur voor links.

## De minuut van een wissel staat niet meer onder de naam op het veld

- **Datum:** 23 december 2026
- **Besluit:** de regel "eruit 61’" onder een naam op het liggende veld vervalt.
  De rode pijl blijft.
- **Waarom:** de pijl zegt het, en de minuut staat bij de wissels en in de zin voor een schermlezer.
- **Alternatieven:** de regel houden.

## Records staan met een groot getal in een `RecordList`

- **Datum:** 23 december 2026
- **Besluit:** een nieuw patroon `RecordList` toont bij elk record de naam, links het getal in de letter van `KeyFigures` met het woord eronder, en rechts één regel per naam.
  Het is een `dl`, met een lijn tussen twee records en geen lijn boven het eerste.
  In een lijst smaller dan 16 rem staat het getal boven de namen, met het woord ernaast.
  Een getal dat een schermlezer anders moet lezen, zoals `1’`, krijgt die woorden mee.
- **Waarom:** de oude lijst met een `DescriptionList` en tekstregels was moeilijk te scannen.
  Het patroon hoort in het designsysteem, omdat het de letter voor koppen gebruikt.
- **Alternatieven:** opmaak in de site; een tegel per record; de naam links en het getal rechts op één regel; `KeyFigures` zelf (dat zijn losse kaarten op een pagina).

## De tekens op het veld zijn overal groter, en de schijven groeien op een middelbreed veld

- **Datum:** 23 december 2026
- **Besluit:** de tekens bij de schijf zijn 1,15 rem in plaats van 1 rem.
  Een rechtop veld dat breder is dan 25 rem heeft grotere schijven, die vloeiend groeien tot 3 rem bij 32,5 rem; de naam en het nummer groeien mee.
  Een vol veld (vijf op een rij of vijf rijen) groeit tot 2,5 rem, en met zes of meer op een rij niet.
  Op een telefoon en op het liggende veld houdt de schijf haar maat.
- **Waarom:** ze zijn dan beter te zien.
  Op het liggende veld staan de spelers te dicht op elkaar om de schijven te laten groeien.
  De maat volgt de breedte van het veld, niet die van het venster, en staat in een geregistreerde eigenschap (`@property`), omdat `cqw` anders de breedte van het vak van de speler zou zijn.
  Een browser zonder `@property` houdt de maten van een telefoon.
  Waar weinig ruimte is, zijn de tekens met een getal iets smaller, zodat ze naast de kaart passen.
- **Alternatieven:** de maten houden; ook op een telefoon grotere schijven; een sprong bij een vaste breedte; de maat van het venster (`vw`).

## `TopScorersTable` sorteert op doelpunten en minuten per doelpunt

- **Datum:** 23 december 2026
- **Besluit:** `TopScorersTable` krijgt `showMinutesPerGoal` en een getal `minutesPerGoal` bij elke speler (#2484).
  Met de optie zijn beide cijferkolommen te sorteren, met de knoppen, pijlen en melding van `DataTable` (`sortRows`, `nextSorting`).
  De tabel begint op doelpunten, en bij minuten per doelpunt komt eerst het laagste getal.
  Een speler zonder cijfer staat altijd onderaan, de plaats is het nummer van de rij en een geopende rij blijft open.
  Zonder script zijn de koppen gewone tekst.
  De sorteerknop en zijn pijl komen uit `data-table.css`, ook voor deze tabel.
- **Waarom:** de rijen die opengaan staan in `TopScorersTable`, en `DataTable` kent die niet.
  Zonder de optie verandert er niets aan de andere lijsten.
- **Alternatieven:** `DataTable` rijen laten openklappen (een veel grotere wijziging aan een gedeeld onderdeel); een nieuw onderdeel (twee keer dezelfde rijen).

## Alleen een grafiek zonder staafjes mag hoger beginnen dan 0

- **Datum:** 23 december 2026
- **Besluit:** `BarChart` krijgt `min`, de waarde op de grond.
  De types staan die alleen toe als elke plek van `bars` `null` is, en het onderdeel negeert hem anders.
  Met een `min` boven 0 staan de getallen aan de zijkant op elke breedte van de grafiek, en niet pas vanaf 24 rem.
  `axis.ts` rekent hun ruimte (2 rem) mee bij de jaartallen onder de grafiek.
- **Waarom:** een staafje dat niet bij 0 begint, liegt over de verhouding.
  Een lijn die weinig beweegt, is vanaf 0 vlak.
  Zonder getallen zou de grond voor 0 worden gelezen.
- **Alternatieven:** `min` voor elke grafiek (staafjes kunnen dan misleiden); een los lijncomponent (veel dubbele code); een gebroken as met een teken (meer ontwerp, en op een smalle kaart nog steeds geen getallen).

## De zinnen van de footer breken onder 40rem af waar ze niet passen

- **Datum:** 23 december 2026
- **Besluit:** de twee regels tekst van de footer krijgen `white-space: nowrap` pas vanaf 40rem (#2493).
- **Waarom:** onder die breedte staat de tekst in de brede kolom en breekt hij alleen af als er geen plaats is.
  Een grens in een media query groeit niet mee met een grotere lettermaat van de pagina, dus de footer werd te breed.
- **Alternatieven:** een container query (vraagt een container om de footer heen); een hogere grens (schuift het probleem op).

## De samenvatting van een uitklapper heeft weinig ruimte opzij bij grote tekst op een smal scherm

- **Datum:** 24 december 2026
- **Besluit:** in een venster smaller dan 20em krijgt de samenvatting van een `Disclosure` met een rand een halve `--hf-space-xs` aan de zijkanten, zoals een lijst met lijnen erin al had (#2498).
- **Waarom:** op 320 pixels met 200% tekst brak "Toon de cijfers" midden in een woord.
  Met gewone tekst is er niets veranderd, want dan is 320 pixels niet smaller dan 20em.
- **Alternatieven:** de pijl op een eigen regel (de uitklapper ziet er dan anders uit); een kortere tekst op de knop (verandert de knop voor iedereen).
