# Designsysteem

Huisstijl, tokens en bouwstenen van de sc Heerenveen Fansite, in puur CSS en React.
Storybook is het handboek.

## Starten

Vanuit de hoofdmap van de repository:

```sh
pnpm install
pnpm --filter design-system storybook
```

Storybook draait dan op <http://localhost:6006>, in een gewone checkout.
In een worktree luistert het op een eigen poort, die `pnpm worktree:env` laat zien, zodat twee worktrees er naast elkaar een kunnen starten.
Is die poort bezet, dan stopt het met een melding.
Agents in deze repository lezen de documentatie met `pnpm exec storybook tools docs list` en `docs show`, in deze map en zonder draaiende Storybook (zie _Reading the design system_ in `AGENTS.md`).
Storybook heeft ook een MCP-server, op <http://localhost:6006/mcp>; `.mcp.json` wijst naar die poort, dus alleen een Storybook op de standaardpoort is de server.
De gepubliceerde Storybook heeft er ook een, openbaar en alleen-lezen, op <https://ds.heerenveen.org/mcp/>.
Een agent in een andere repository voegt hem toe met `claude mcp add --transport http ds https://ds.heerenveen.org/mcp/`.
Met `pnpm --filter design-system build-storybook` bouw je een statische versie in `storybook-static/`.

De tests van de componenten draai je met `pnpm --filter design-system test`.
Die draaien in jsdom, zonder browser.

Onder elke story staan de panelen Code en HTML, na Toegankelijkheid, dat als eerste opent.
Code toont de JSX van de story, zonder de themawrapper, en is dezelfde code als "Show code" onder een voorbeeld.
HTML toont de HTML die eruit komt (add-on `@linus_janns/storybook-addon-html`).
Een story die een hulpcomponent uit `src/docs/ExamplePage.tsx` rendert, zou alleen `<ExampleHeader />` laten zien.
Zo'n story krijgt in `parameters.docs.source` een korte `code` met de hand, met de echte namen van de componenten en alleen de props die ertoe doen (`language: 'tsx'`, `type: 'code'`).

Axe op elke story draai je met `pnpm test:stories` (in de hoofdmap, of `pnpm --filter design-system test:stories`).
De Vitest-addon van Storybook opent elke story in Chrome en toetst hem met axe, één keer in licht en één keer in donker.
Het thema volgt uit de omgevingsvariabele `STORYBOOK_THEME`, die `.storybook/preview.tsx` leest; de opdracht zet hem zelf.
Een overtreding laat de opdracht mislukken, met de regel van axe en het element erbij.
Een story waarvan de staat een momentopname is, zoals `PullIndicator` halverwege het trekken, zet de regel uit met `parameters.a11y.config.rules`, met de reden in de story.
Eenmalig heb je Chromium nodig: `pnpm --filter design-system exec playwright install chromium`.
In CI gebruikt de controle het Google Chrome van de runner, zoals de controle van de site.

## Gebruiken

Importeer één bestand voor de stijlen.
Daarin zitten de lettertypes, de tokens, de stijlen voor HTML-elementen, de typestijlen, de stijlen van de componenten en de hulpklassen.

```css
@import url('@fansite/design-system/index.css');
```

De componenten importeer je uit het package zelf.
Het package geeft ze als TypeScript-bronbestanden, zonder eigen bouwstap, zoals `@fansite/shared`.
Een app compileert ze mee; in Next.js zet je `@fansite/design-system` bij `transpilePackages`.

```tsx
import { Body, Page, Root } from '@fansite/design-system'
```

De teksteditor `RichTextEditor` komt niet uit dat bestand maar uit een eigen onderdeel, zodat Tiptap alleen laadt op een pagina die hem gebruikt:

```tsx
import { RichTextEditor } from '@fansite/design-system/rich-text-editor'
```

`Root` maakt het `html`-element met `lang="nl"`.
Zonder `data-theme` volgt de site de systeeminstelling; `data-theme="light"` of `data-theme="dark"` op `Root` kiest een thema.
Wat elk component doet, staat in de hoofdstukken Componenten en Patronen van Storybook.

## Getallen schrijven

`formatNumber` (`@fansite/design-system/number`) schrijft een getal in de Nederlandse notatie: een punt vanaf 1.000, ook met vier cijfers, en een decimale komma.
Met een tweede getal krijgt het precies zoveel decimalen: `formatNumber(1.846, 2)` is "1,85".
`formatPercent` schrijft een deel van een geheel als heel percentage.
Elk aantal dat iemand leest of hoort, gaat door deze functie.
Een jaartal, een seizoen, een datum, een tijd, een minuut, een rugnummer en een id zijn geen aantallen.
Dat geldt ook voor adressen, attributen en waarden in formuliervelden.
De componenten gebruiken de functie zelf voor de getallen die ze tonen.

`homeFirst` (`@fansite/design-system/score`) geeft onze waarde en die van de tegenstander in de volgorde van de clubs, de thuisclub eerst.
Schrijf een uitslag nooit zonder die functie: `apps/site/src/score-order.test.ts` faalt dan.

## Afspraken

- **Puur CSS:** custom properties, cascade layers en geneste regels.
  Geen Sass, CSS-in-JS of Tailwind.
- **Container query of media query:** een regel over de ruimte van het component zelf is een container query, met een naam; een regel over het scherm of de pagina (de pagina met zijn kolommen, de balk, de navigatie) is een media query.
  De twee kolommen van de pagina beginnen bij een breedte van minstens 52 rem én een hoogte van minstens 32 rem.
  De afspraak staat in _Een regel over de ruimte van het component is een container query_ in `docs/beslissingen/designsysteem/`.
- **Voorvoegsel `hf-`** (Heerenveen Fansite) voor klassen en custom properties: `.hf-heading-3`, `--hf-colour-text-default`.
- **Lagen:** `hf.tokens`, `hf.base`, `hf.typography`, `hf.components`, `hf.flow`, `hf.print`, `hf.utilities`.
  Een hulpklasse zit in `hf.utilities`, de sterkste laag, zodat een component of typestijl haar niet ongedaan maakt.
  Voor een blok dat bij geen component hoort en niet op papier mag, is er `hf-screen-only`, alleen op het scherm (`src/utilities/screen-only.css`).
  Voor een knop of keuze die pas werkt als het script draait, is er `hf-awaits-script` (`src/utilities/awaits-script.css`): met script houdt ze haar plaats vanaf het begin, zonder dat je haar ziet, en de pagina haalt de klasse weg als ze werkt.
  Voor een regel die alleen op papier mag, zoals het adres van de pagina, is er `hf-print-only` (`src/utilities/print-only.css`).
  De stroom, de verticale ruimte tussen de kinderen van een kaart of een cel, zit in `hf.flow`: ze wint van een component en verliest van een hulpklasse.
  Nieuwe regels voor papier zitten in `hf.print`, met `@media print` eromheen: algemene regels in `print.css`, die van een component in het CSS-bestand van dat component.
  Uitzonderingen zijn de twee hulpklassen hierboven en de plaats van de teams in `match-pitch.css`.
  Die laatste staat in `hf.components`, omdat een containerquery ervan moet kunnen winnen.
  Enkele oudere regels voor papier staan nog in de laag van hun component.
  CSS buiten een laag wint altijd.
  Het CSS-bestand van een component mag regels in meer dan één laag hebben: `heading/heading.css` heeft een basislaag en een typografielaag.
  De volgorde van de lagen staat in `src/layers.css`, dat `src/index.css` als eerste importeert.
  De volgorde van de overige imports in `src/index.css` is de volgorde van de regels binnen een laag.
  Op papier is de tekst 87,5 procent van de maat op het scherm (`print.css`), en de kolom van de pagina houdt haar breedte.
- **Box-model:** een regel die padding of een rand zet op een element met een maat, zet ook `box-sizing: border-box`.
  Er is geen globale regel op `*`.
- **Verticale ruimte:** een onderdeel zet geen marge en geen `padding-block` naar buiten.
  De container bepaalt de ruimte tussen zijn kinderen: `Card`, `Page.Cell`, `Page.Intro`, `Article`, de inhoud van `Disclosure`, een `Form` met velden en elk element met `hf-flow`, met de regels in `src/utilities/flow.css` en in het hoofdstuk Ruimte van Storybook.
  Een uitzondering voor één exemplaar krijgt een hulpklasse `hf-space-end-0`, `-xs`, `-s`, `-m` of `-l` (`src/utilities/space-end.css`).
  Een nieuw groot blok, zoals een tabel of een grafiek, komt in de lijst in `flow.css`.
  De ruimte tussen de eigen delen van een onderdeel komt van `gap`.
  stylelint weigert `margin`, `margin-block`, `margin-block-start` en `margin-block-end` met een andere waarde dan `0` buiten die twee bestanden; een marge die moet blijven, zoals een negatieve marge voor een focusrand, krijgt een `stylelint-disable-next-line` met de reden.
  `padding-block` is alleen de binnenruimte van een vlak met een zichtbare rand of achtergrond, of van iets om aan te klikken: een kaart, een melding, een tabelcel, een knop, een veld, de kop en de voet van de pagina.
  Het maakt nooit ruimte naar een buur; stylelint ziet dat niet, dus de reviewer kijkt het na.
- **Logische eigenschappen:** `margin-inline-start` in plaats van `margin-left`.
  Stylelint controleert dit.
- **Kleur:** gebruik semantische tokens, zoals `--hf-colour-text-secondary`, nooit de primitieven (`--hf-colour-grey-600`) in componenten.
  Alleen het schild van het logo houdt vaste kleuren: een beeldmerk verandert niet met het thema.
- **Typografie:** een typestijl is een klasse en staat los van het HTML-niveau.
  Kapitalen komen uit CSS.
- **Componenten:** een React-component per HTML-element of onderdeel, met getypeerde props en de klassen met `hf-`.
  Kan een component meer dan één element zijn, dan kiest een `as`-prop uit een vaste lijst die de typen afdwingen.
  Een onderdeel dat bij één oudercomponent hoort, is een eigenschap van die ouder, ook als het element buiten die ouder wel geldig is: `List.Item` voor het `li` in een `List`, `Page.Back`, `Page.Header`, `Page.Shortcuts`, `Page.Announcement`, `Page.Body`, `Page.Main`, `Page.Cell`, `Page.Section`, `Page.Toolbar`, `Page.Title`, `Page.Footer`, `Page.TopLink` en `Page.Invitation` voor de delen van een `Page`.
  Een link op een eigen regel onderaan een kaart is een `CardLink`, geen `Link`: hij kiest zijn pictogram zelf (een pijltje, een vergrootglas naar een zoekpagina, of het pictogram voor een externe link) en `apps/site/src/card-links.test.ts` laat een kale `Link` daar falen.
  Een component zonder hooks of toestand blijft een servercomponent.
  Elk component heeft in zijn map een eigen CSS-bestand (`heading/heading.css`), stories, een pagina in Storybook en tests met Vitest en Testing Library.
- **Taal:** code en commentaar in Brits Engels (`colour`, `initialise`); alles wat bezoekers en lezers van Storybook zien in het Nederlands.

De keuzes en hun redenen staan in [`docs/beslissingen/designsysteem/`](../../docs/beslissingen/designsysteem/).

## Papier

Een nieuw component moet ook op papier werken.
Verberg niets achter een klik: wat op het scherm dicht is, staat op papier open.
Druk geen bediening af, zoals knoppen en menu's.
Zet de regels voor papier in het CSS-bestand van het component, in `hf.print` met `@media print` eromheen.
Houd een grafiek, een veld en een klein blok heel met `break-inside: avoid`.
Safari doet dat niet bij een kind van een grid of flex: maak de lijst op papier `display: block`.
Kijk de afdruk in Firefox en Safari met de hand na: die doen op papier dingen anders dan Chrome, en de tests zien dat niet.

## De grafieken

`BarChart`, `BarChart.Trend` en `MarkRow` weten niets van voetbal.
`FormChart` zet ze samen voor een seizoen, een staafje per speelronde, en `FormTimeline` voor uitslagen over de jaren, met een vaste as van jaren en gaten waar niets is gespeeld.
`FormTimeline` krijgt per plek een uitslag of niets en de teksten; de woorden van de sleutel komen uit `tableColumns`, zoals bij `FormChart`.
`BarChart` heeft daarvoor labels onder de plekken die de pagina kiest (`axis.labels`).
Een label met `optional`, zoals een jaar, valt weg waar de grafiek te smal is voor alle.
Elk getal of elke naam onder de as heeft een streepje erboven, bij de plek waar het bij hoort.
Een plek kan twee staven hebben (`bars` neemt een paar), zoals de doelpunten voor en tegen, op één schaal; `BarChart.Swatch` is de sleutel en `BarChart.WithTable` zet de grafiek en zijn tabel naast elkaar waar de kaart ruimte heeft.
`BarChart.ByWidth` toont een smalle of een brede versie van een grafiek, op de breedte van de plek, zoals zeven of dertien dagen.
Een `BarChart.Trend` met `labels` krijgt een `Tooltip` die de aanwijzer volgt; `Tooltip` weet niets van grafieken en is ook elders te gebruiken.
Een label mag een stukje opmaak zijn, zoals een `Strong` om het antwoord.
De grafiek zelf blijft verborgen voor een schermlezer, dus de pagina zet dezelfde getallen als tekst ernaast.

## Een pagina in Storybook

De pagina van een component is kort: een titel, een alinea, het voorbeeld met controls en de stories die nodig zijn.
Wat de code en [`docs/beslissingen/designsysteem/`](../../docs/beslissingen/designsysteem/) al zeggen, staat er niet nog eens.

- **Tekst:** één alinea over waarom het component er is en wanneer je het kiest.
  Geen regels over marges, maten of afstanden, en geen waarden in rem, pixels of breakpoints: die horen in de code.
  Een regel voor het gebruik die een bezoeker of schrijver nodig heeft, mag er staan als één zin.
- **Stories:** het voorbeeld met controls, en een story per variant die er anders uitziet, niet per prop.
  Licht en donker komt van de themaknop, niet van een tweede story per component.
  Alleen een component dat zelf van thema verandert, zoals op een donker vlak, krijgt een eigen donkere story.
- **Hover, focus en bezocht:** die zitten niet in de stories van elk component.
  De stories voor links en formulieren tonen ze één keer; de reviewer controleert de rest op de pagina's van de site.
  Een smal en een breed scherm tonen we met de werkbalk van Storybook, niet met aparte stories.
- **Controls:** een component krijgt controls zodra meer dan één prop de uitkomst verandert.
  De typen met `(typeof lijst)[number]` laten we staan; de weergave lossen we op in `ControlsDocsPage`, zodat de MCP-server de typen blijft lezen uit de code.
- **Pagina:** `ControlsDocsPage` is de standaard voor een component.
  De gedeelde `DocsPage` is voor hoofdstukken zonder voorbeeld, zoals Huisstijl en Redactie.
- **Tokens:** de tabellen met kleuren en contrast blijven, want de contrasttabel is het bewijs voor [`docs/toegankelijkheid.md`](../../docs/toegankelijkheid.md).
  De waarden in rem en pixels staan niet in de tekst eromheen.
- **Reviewer:** elk visueel component heeft een story, en de reviewer kijkt naar de pagina's van de site in licht en donker.
- **Indeling:** een component is één element of een algemeen onderdeel dat op elke site past, en een patroon zet componenten samen voor één soort inhoud van deze site.
  De titel van een story is `Componenten/<Subgroep>/<Naam>` of `Patronen/<Naam>`, met de subgroep Pagina, Tekst, Formulier, Navigatie of Weergave.
  `storySorts` in `.storybook/main.ts` zet de groepen vast en sorteert binnen een groep op alfabet, zodat een nieuw component geen instelling aanraakt.

## Alleen Baseline 'widely available'

We gebruiken alleen functies die [Baseline](https://web.dev/baseline) 'widely available' zijn: ze werken al minstens dertig maanden in alle grote browsers.
Stylelint bewaakt dat in alle CSS.
ESLint bewaakt het in de TypeScript voor de browser: het designsysteem en de site, behalve de bestanden die alleen op de server of tijdens de bouw draaien (die staan in `eslint.config.js`).
`pnpm lint` faalt op een functie die nog niet zover is.

Een verbetering die nog niet zover is, zet je binnen `@supports`.
Een browser zonder de functie krijgt dan de standaardopmaak:

```css
@supports (accent-color: auto) {
  input:is([type='checkbox'], [type='radio']) {
    accent-color: var(--hf-colour-background-button);
  }
}
```

Voor een selector schrijf je `@supports selector(::marker)`.
Wordt de functie 'widely available', dan meldt Stylelint het `@supports`-blok als overbodig, en haal je het weg.
Dat gebeurt na een nieuwe versie van de regel, want die brengt de gegevens mee.
In JavaScript is er geen `@supports`: een functie die nog niet zover is, gebruiken we niet.

Een tijdelijke uitzondering is een `stylelint-disable` om een functie die bijna 'widely available' is en niet in `@supports` past.
Zo stond `light-dark()` in `src/tokens/colour.css` er tot 30 november 2026 omheen.
In JavaScript is dat een `eslint-disable-next-line`, zoals bij `willReadFrequently` in `src/docs/contrast.ts`.
Zet de reden erbij, en de datum waarop de functie 'widely available' wordt.
Een uitzondering die niet meer nodig is, meldt Stylelint als fout (`reportNeedlessDisables`), en ESLint doet dat voor een `eslint-disable`.
Zo blijft een uitzondering niet hangen.

`baseline.test.js` in de hoofdmap laat beide linters draaien op een functie die nog niet zover is, en kijkt of ze die vangen.

## Mappen

| Map              | Inhoud                                                                           |
| ---------------- | -------------------------------------------------------------------------------- |
| `src/tokens`     | Kleur- en typografietokens, met hun verhalen en documentatie                     |
| `src/base`       | Stijlen voor elementen zonder component, en alle verhalen van HTML-elementen     |
| `src/components` | De componenten, elk met stories, tests en CSS                                    |
| `src/utilities`  | Hulpklassen die één ding doen, zoals `hf-visually-hidden`, met stories en tests  |
| `src/assets`     | Logo's als SVG                                                                   |
| `src/docs`       | Huisstijl, Redactie, Gegevens tonen en hulpcomponenten voor de documentatie      |
| `.storybook`     | Instellingen van Storybook: themaknop, documentatie en toegankelijkheidscontrole |
