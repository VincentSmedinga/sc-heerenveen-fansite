# Toegankelijkheid

De site voldoet aan WCAG 2.2, niveau AA.
Automatische controles met axe vangen veel, maar niet alles.
Deze checklist dekt wat een mens of de reviewer zelf nakijkt, bij elke pull request die iets zichtbaars verandert.
De nummers tussen haakjes zijn de succescriteria van WCAG.

## Waar je controleert

Er is geen preview per pull request, want de gedeelde hosting heeft daar geen ruimte voor.
Controleer daarom op de gerenderde pagina, in licht en donker:

- **In Storybook:** lokaal met `pnpm --filter design-system storybook`, of in de statische build van `pnpm --filter design-system build-storybook`.
  CI maakt die build ook bij elke pull request; hij staat als artifact `storybook` bij de run van de workflow Storybook.
  De themaknop wisselt tussen licht en donker.
- **Op de site:** lokaal met `pnpm --filter site dev`.
  Zet `SITE_ENV=local` in de `.env` in de root.
  Met `data-theme="light"` of `data-theme="dark"` op het `html`-element kies je een thema.

## Wat CI controleert, en wat niet

- **De pagina's:** CI start de gebouwde site en toetst elke pagina uit de lijst in `apps/site/e2e/pages.spec.ts` met axe, in Chromium, in licht en donker.
  axe toetst op WCAG 2.0, 2.1 en 2.2, niveau A en AA, en op de best practices van axe.
  Elke schending laat de controle falen.
  Per pagina controleert de test ook precies één `h1`, `lang="nl"`, geen verzoek naar een ander domein en geen horizontale scrollbalk in een venster van 320 pixels breed.
  Van een openbare pagina meet hij die scrollbalk ook met grote tekst: eerst met de tekstgrootte van de browser op 200% (32 pixels), en los daarvan met de tekstafstand van WCAG 1.4.12.
  De melding noemt de pagina, de instelling en hoeveel pixels ze te breed is.
  Het beheer meet hij zo niet.
  Of tekst over elkaar loopt of wegvalt, ziet de controle niet: daar let een mens op.
  De homepage toetst hij met verzonnen koppen en een verzonnen artikel, die de test zelf in de database zet en daarna weghaalt.
  Lokaal draai je dit met `pnpm test:a11y`; wat eerst moet draaien, staat in de [README van de site](../apps/site/README.md).
  CI slaat deze controle over bij een pull request die alleen documentatie, het gereedschap voor agents, de importer of de MCP-server van het designsysteem wijzigt (zie _De controles_ in de [bijdragegids](../CONTRIBUTING.md)).
  Een wijziging in de site, het designsysteem, de database of de gedeelde code draait hem altijd.
  Een push naar `main` draait hem alleen niet als de pull request dezelfde code al toetste (zie _De controles_ in de bijdragegids).
- **De stories:** CI draait `pnpm test:stories`: de Vitest-addon van Storybook opent elke story in Chrome en toetst hem met axe, één keer in licht en één keer in donker.
  Elke schending laat de controle falen.
  Een story waarvan de staat een momentopname is, zoals een label dat half vervaagd is, zet één regel uit, met de reden in de story.
  Lokaal draai je dit met `pnpm test:stories`; wat eerst moet draaien, staat in de [README van het designsysteem](../packages/design-system/README.md).
  CI slaat deze controle over bij een pull request die het designsysteem, het lockfile, `pnpm-workspace.yaml` en de workflow niet raakt.
  In Storybook toont het paneel Toegankelijkheid voor elk verhaal wat axe vindt.
- **Tab op de pagina’s:** CI drukt op elke openbare pagina uit dezelfde lijst op Tab, in licht.
  Elke link en knop moet zo te bereiken zijn en dan een focusrand op zichzelf hebben (`apps/site/e2e/check-focus.ts`).
  Het beheer doet hier niet mee, en de link naar boven ook niet: die verschijnt pas na scrollen en heeft een eigen test.
  De test logt niet in: wat alleen een ingelogde fan ziet, toetst hij niet.
- **Wat axe niet ziet:** hover, focus en bezocht, de volgorde van het toetsenbord, schermlezers, alt-teksten, zoom tot 400% en regels voor een hele pagina.
  Daarom blijven de controle van de pagina's en de checklist van de reviewer.
- **Een mens, straks:** na de ronde hieronder loopt de projecteigenaar met VoiceOver in Safari vier taken door (#25).
  Tot dat gebeurd is, zijn schermlezers en de volgorde van de focus niet door een mens nagekeken.
- **De ronde van 1 januari 2027 (#25):** een agent liep de openbare pagina’s na, ook die van een ingelogde fan, op een eigen build met verzonnen gegevens.
  Gemeten zijn: Tab en de focusrand, contrast bij hover en focus in licht en donker, inzoomen tot 200%, tekst op 200%, de tekstafstand van WCAG 1.4.12, minder beweging, koppen, namen van links, en formulieren leeg en fout verstuurd.
  Of een kopstructuur of de naam van een link iets zegt, is zwak te beoordelen: dat is voor de ronde met VoiceOver.
- **Bekende problemen die zijn blijven staan:**
  - Op `/fans/foarsizzing` en enkele andere pagina’s breken clubnamen en woorden bij 320 pixels met tekst op 200% middenin.
    Er valt niets weg.
- **De verklaring** op `/toegankelijkheid` belooft alleen wat is nagekeken.
  Bij elke ronde van een mens en bij elk gevonden of opgelost probleem werkt de maker van die wijziging de verklaring bij, in dezelfde pull request.

axe vindt onder meer: afbeeldingen zonder alt-tekst, velden zonder label, links en knoppen zonder naam, een pagina zonder `lang`, te weinig contrast bij tekst op een effen achtergrond, en ongeldige ARIA.

axe vindt niet of de volgorde van de focus logisch is, of de focus zichtbaar blijft, of een alt-tekst of linktekst iets zegt, of de koppen de inhoud volgen, of een foutmelding helpt, of het contrast klopt bij hover, focus en op een afbeelding, en of de pagina werkt bij 400% zoom of met minder beweging.
Daarvoor is de checklist hieronder.

## Checklist

### Toetsenbord en zichtbare focus

- [ ] Alles wat met de muis kan, kan ook met het toetsenbord: Tab, Shift+Tab, Enter, spatie, de pijltjes in een keuzelijst en Escape om iets te sluiten (2.1.1).
- [ ] De focus volgt de leesvolgorde en blijft nergens hangen (2.1.2, 2.4.3).
- [ ] Je ziet steeds waar de focus is: de focusrand van het designsysteem, niet weggehaald met `outline: none` (2.4.7).
      Hij haalt 3:1 tegen de achtergrond (1.4.11).
- [ ] Een vaste header of een melding bedekt het element met focus niet helemaal (2.4.11).
- [ ] Je kunt herhaalde blokken zoals het menu overslaan, met een link naar de inhoud of met landmarks: `header`, `nav`, `main` en `footer`, en voor wat naast de hoofdinhoud staat een `section` met een naam (een `region`, geen `aside`) (2.4.1).

Zo test je het: leg de muis weg en loop de pagina door met Tab.

### Kopstructuur

- [ ] Eén `h1` per pagina, die zegt waar de pagina over gaat.
- [ ] Geen overgeslagen niveaus: na een `h2` komt een `h2` of een `h3`, geen `h4` (1.3.1).
- [ ] Het niveau volgt de inhoud, niet het uiterlijk.
      Een kaarttitel kan een `h2` zijn die eruitziet als kop 3.
- [ ] Elke kop beschrijft wat eronder staat (2.4.6).
- [ ] Een kop met een anker is een link naar zichzelf, en de naam van die link is de tekst van de kop (2.4.4, 4.1.2).
      Het pictogram is verborgen voor een schermlezer en komt niet in de naam.
- [ ] Het pictogram staat altijd op een aanraakscherm en verschijnt met een muis bij hover en bij focus van het toetsenbord (1.4.13).
      Het haalt 3:1 in licht en donker, in elke toestand (1.4.11).
- [ ] Het doel van de link heeft een markering die ook in forced colours zichtbaar is, en staat niet tegen de rand van het scherm.
- [ ] Het anker is een Nederlands `id` dat de pagina kiest, en een oud anker blijft werken (zie `anchors.ts` van de site).

Zo test je het: bekijk de lijst met koppen in de toegankelijkheidsboom van je browser, of met de rotor van je schermlezer.

### Namen van links en knoppen

- [ ] Een link zegt waar hij heen gaat, ook los van de zin eromheen: geen "lees meer" of "klik hier" zonder meer (2.4.4).
      Bij een nieuwsbericht is de kop de link.
- [ ] Een knop zegt wat hij doet.
      Een knop met alleen een pictogram heeft een naam voor schermlezers, zoals `aria-label="Menu openen"`, en het pictogram zelf heeft `aria-hidden="true"` (4.1.2).
- [ ] De zichtbare tekst staat ook in die naam: een knop met "Zoeken" heet voor een schermlezer niet "Verstuur" (2.5.3).
- [ ] Een link gaat naar een andere plek, een knop doet iets op de pagina.
- [ ] Wat je kunt aanklikken, is minstens 24 bij 24 pixels, of heeft genoeg ruimte eromheen (2.5.8).
      Velden en knoppen van het designsysteem zijn 44 pixels hoog.
      Met `size="small"` zijn ze 36 pixels hoog, voor een secundair bedieningselement naast de inhoud, zoals een kiezer of een schakelaar in een zijkolom of een werkbalk.
      Dat mag, want 36 pixels haalt de 24 bij 24 pixels van 2.5.8 ruim, en de kleine maat houdt dezelfde zichtbare focus en hetzelfde toetsenbord.
      Formulieren, de hoofdhandeling op een telefoon en wat alleen staat houden de standaardmaat; Storybook zegt het in het hoofdstuk Maten van knoppen en velden.
      Het compacte thema (`hf-density-compact`, in het beheer) maakt ze 36 pixels hoog, en 32 pixels in de kleine maat: dat haalt 2.5.8 ook ruim.

Zo test je het: tab door de pagina met een schermlezer aan, of bekijk de naam van elk element in de toegankelijkheidsboom.

### Formulieren en foutmeldingen

- [ ] Elk veld heeft een zichtbaar label, gekoppeld met `for` en `id`.
      Een placeholder is geen label (3.3.2).
- [ ] Velden voor persoonsgegevens hebben `autocomplete`, zoals `name` en `email` (1.3.5).
- [ ] Een fout staat in tekst bij het veld, zegt wat er mis is en hoe het wel moet, en is aan het veld gekoppeld met `aria-describedby`.
      Een rode rand alleen is niet genoeg (3.3.1, 3.3.3).
- [ ] Niemand hoeft iets twee keer in te vullen (3.3.7).
      Inloggen vraagt geen puzzel, en plakken en wachtwoordmanagers werken (3.3.8).
- [ ] Een keuze die de pagina direct ververst, zoals de seizoenskiezer, wisselt de context.
      Een tekst bij de keuzelijst zegt het vooraf, en een schermlezer leest hem voor met `aria-describedby` (3.2.2).
      Met het toetsenbord kies je met de pijltjes zonder dat de pagina bij elke toets verspringt: een keuze met een toets wacht op Enter.
- [ ] Een schakelaar die met JavaScript in de pagina wisselt, zoals Welke stand, laat de focus op de link waarop je klikte.
      Een regel met `role="status"` die er al voor de klik is, zegt na de wissel wat er gekozen is, zoals "Laatste 5 gekozen" (4.1.3, 2.4.3).
      Terwijl de inhoud laadt, staat `aria-busy="true"` op de groep.
      De keuze wisselt alleen na een klik of Enter, dus niets verspringt zonder dat je het vraagt (3.2.2).
      Zonder JavaScript en bij een klik met Ctrl, Cmd, Shift of Alt blijft het een gewone link.

Zo test je het: verstuur het formulier leeg en met foute waarden, met alleen het toetsenbord.

### Tabellen

- [ ] Een tabel is een echte `table` met een bijschrift, kolomkoppen en rijkoppen met `scope`.
      Een kop met een pictogram heeft het hele woord voor een schermlezer, en een regel onder de tabel zet het pictogram en het woord bij elkaar (1.3.1).
      Het pictogram is `aria-hidden`.
      De pictogrammen en woorden komen uit één lijst, `tableColumns` in het designsysteem, en elke kolom heeft een eigen pictogram en een eigen woord, behalve `goalsFor`, dat "doelpunten" zegt zoals `goals` en nooit in een tabel met `goals` staat.
      Een sorteerknop heet naar het woord, "gespeeld" of "gelijk", zodat spraakbesturing "klik gespeeld" kan zeggen (2.5.3).
      De randen en vullingen van een pictogram halen minstens 3:1 tegen het vlak (1.4.11), en kleur herhaalt altijd een vorm (1.4.1).
      In geforceerde kleuren zijn de vullingen `CanvasText` of `Canvas`.
- [ ] Elke tabel die een lijst is, kan sorteren, en een tabel gaat er alleen uit met een reden: een ranglijst, een lijst in twee tabellen, een tabel met een totaalrij of een gaprij, of een vaste reeks.
      Een tabel die niet sorteert, stuurt alleen het kleine script van het schuivende vlak mee (`TableScroll`).
- [ ] Een tabel die kan sorteren, werkt ook zonder JavaScript: de server stuurt de hele tabel in de volgorde van de pagina, met koppen van gewone tekst en zonder knoppen die niets doen.
      Met JavaScript wordt de kop van een sorteerbare kolom een knop (4.1.2).
- [ ] De gesorteerde kop heeft `aria-sort="ascending"` of `"descending"`, en de andere sorteerbare koppen `"none"`.
      De tabel begint ongesorteerd, met `"none"` op elke kop en zonder pijl.
      Een derde klik op dezelfde kop zet hem terug in de volgorde van de pagina, met `"none"` op elke kop.
      Een kolom waarvan een cel geen waarde heeft om op te sorteren, zoals een koppeling, heeft geen knop.
      Een pijl laat het zien, want kleur is niet het enige teken (1.4.1).
      De pijl haalt 3:1 (1.4.11) en de kop 4,5:1 (1.4.3), in licht en donker.
- [ ] Na een klik zegt een beleefde regel (`role="status"`, niet te zien) wat er gebeurde, zoals "Gesorteerd op Gespeeld, van hoog naar laag" (4.1.3).
      Na de derde klik zegt hij "Niet meer gesorteerd, in de volgorde van de pagina".
      De regio is er al voor de klik, en de focus blijft op de knop (2.4.3).
- [ ] Een knop die de rest van een tabel of lijst toont (`ShowAll`) is een `button` met `aria-expanded` en houdt de focus; er is geen aparte melding (4.1.2, 2.4.3).
      Een verborgen regel is ook weg voor een schermlezer en het toetsenbord, zodat de focus niet op een link erin komt.
      Na "Toon minder" is de knop met de focus in beeld (2.4.11).
      Zonder JavaScript staan alle regels er en is er geen knop.
- [ ] De knop in de kop is minstens 24 bij 24 pixels (2.5.8), en de tabel past op 320 pixels zonder zijwaarts scrollen, voor "Toon meer" (1.4.10).
      Een tabel die niet past met hele woorden, krijgt pictogrammen, en verbergt zo nodig een kolom achter "Toon meer".
- [ ] Past een volle tabel niet, na "Toon meer", zonder JavaScript of met grote tekst, dan schuift ze opzij in haar eigen vlak en schuift de pagina niet.
      Het vlak heeft het bijschrift als naam, schuift met de pijltoetsen en neemt alleen de focus als er iets te schuiven is (2.1.1, 2.4.7).

Zo test je het: tab naar een kop, druk Enter en spatie, en kijk of de volgorde en de pijl veranderen, de focus blijft en de schermlezer de regel voorleest.
Druk een derde keer en kijk of de tabel in de volgorde van de pagina terug is.
Zet JavaScript uit en kijk of de tabel er in de volgorde van de server staat, zonder knoppen.

### Contrast in licht en donker

- [ ] Tekst haalt minstens 4,5:1, grote tekst 3:1 (1.4.3).
      Bij ons haalt lopende tekst 7:1.
- [ ] Randen van velden, focusranden, pictogrammen en grafiekjes halen 3:1 (1.4.11).
- [ ] Dat geldt in beide thema's, en ook bij hover, focus en bezocht.
- [ ] Kleur is nooit het enige signaal: een fout heeft ook tekst, een link in de inhoud is onderstreept, ook als hij niet in een zin staat, en krijgt onder de muis en met de focus een dikkere lijn (1.4.1).

Zo test je het: Tokens/Kleur in Storybook toont het contrast van elk paar in beide thema's.
Gebruik de semantische tokens; een paar dat daar niet staat, meet je na met de contrastmeter in de ontwikkelhulpmiddelen van je browser.
Op de donkerblauwe header en wedstrijdband gelden eigen tokens voor de focusrand, die daar ook 3:1 halen.

### Grafieken

Een grafiek is een onderdeel dat getallen of een verloop tekent, zoals staven, een taartdiagram, een lijn van uitslagen of een veld met spelers.
Waarom deze regels er zijn, staat in [de beslissingen over het designsysteem](beslissingen/designsysteem/): _De tooltip is voor de aanwijzer en aanraking, de grafiek blijft verborgen voor een schermlezer_, _Grafiekassen volgen een eigen waarde van 3:1_ en _Een gebeurtenis in een wedstrijd heeft een vorm én een woord, nooit alleen een kleur_.

- [ ] Kleur is nooit het enige verschil (1.4.1).
      Twee delen die alleen in kleur verschillen, hebben een tweede teken, zoals een vorm, een patroon, een letter of een tekst bij het deel.
      Een legenda van alleen gekleurde vakjes is niet genoeg.
      Een groen, grijs of rood deel heeft zijn letter op of onder het deel zelf, zoals W, G en V; een woord ernaast is niet genoeg.
      Een sleutel, legenda of kop van een tabel heeft dezelfde letter, in een vierkant in de volle kleur.
      De tekst bij zo'n balk heeft de kleur van zijn uitslag, met altijd een letter of een woord erbij.
      Eén uitzondering: de balk Wedstrijdverloop.
      Zijn stukken hebben geen letter, en zijn gekleurde standen geen letter of woord erbij.
      De doelpuntenmakers met hun minuut staan op dezelfde pagina.
- [ ] Elk gevuld deel haalt 3:1 tegen het vlak waarop het ligt, in licht en donker en op elke soort kaart (1.4.11).
      Voor de tonen `positive`, `neutral`, `negative` en `plain` meet `components/chart/chart-css.test.ts` dat.
      Een deel met een andere kleur krijgt een meting in de test van zijn onderdeel.
      Een spoor achter een balk hoeft geen 3:1 te halen als de cijfers als tekst bij de balk staan.
      Het gevulde deel hoeft dan ook geen 3:1 tegen het spoor te halen.
      Het gevulde deel haalt wel 3:1 tegen de kaart.
      Eén uitzondering: de delen van een spoor mogen alleen in grijstint of met een rand onder 3:1 verschillen, als hun aantal per regel als zichtbare tekst bij de grafiek staat.
      Dat geldt voor "geen opstelling" en "nog te spelen" bij "Wedstrijden per seizoen" (#2795):
  - "geen opstelling" verschilt op het scherm alleen in grijstint van niet gespeeld (1,3:1 in licht, 1,6:1 in donker);
  - het vlak en de rand halen 1,8:1 in licht en 2,1:1 in donker tegen de kaart;
  - de aantallen staan per seizoen onder de kaart, de schermlezer noemt ze per regel en de legenda noemt de delen.
- [ ] Een deel dat tegen een ander deel aan ligt, is daarvan gescheiden door een rand in de kleur van het vlak, of haalt 3:1 tegen zijn buur (1.4.11).
      Het spoor achter een balk hierboven valt hier niet onder.
- [ ] De cijfers staan als zichtbare tekst bij de grafiek, in een tabel, een lijst of een zin (1.1.1).
      Alleen verborgen tekst is niet genoeg: ook wie kijkt, heeft de cijfers nodig.
      Eén uitzondering: de rijen per seizoen van de kaart "Basis of bank" op de pagina van een speler.
      Daar staan de totalen als zichtbare cijfers in de balk erboven, en de cijfers per seizoen alleen in verborgen tekst.
      Een andere grafiek krijgt zo'n uitzondering alleen als de projecteigenaar die kiest en ze hier staat.
- [ ] De tekening zelf is verborgen voor een schermlezer, en wat ze zegt, staat in tekst die hij wel leest (1.1.1).
      Niets staat alleen in een tooltip of verschijnt alleen bij hover (1.4.13).
- [ ] Met geforceerde kleuren houdt elk deel zijn betekenis (1.4.1).
      De browser vervangt daar achtergrondkleuren, laat schaduwen en verlopen weg en tekent een vlak achter tekst.
      Gebruik systeemkleuren zoals `CanvasText`, en houd een deel met tekst erin open, met een rand.
      Kan een verschil daar niet, dan staat de reden in de CSS.
- [ ] Elke grafiek heeft een verhaal in Storybook, dat je met de themaknop in licht en in donker bekijkt.

Zo test je het: open het verhaal in licht en in donker.
Zet in de ontwikkelhulpmiddelen van Chrome, onder Rendering, eerst `forced-colors: active` aan en daarna bij _Emulate vision deficiencies_ de keuze Achromatopsia.
Kijk of je elk deel nog uit elkaar houdt, en of de cijfers leesbaar zijn.
`pnpm test:stories` meet het contrast van de tekening niet.

### Inzoomen tot 400%

- [ ] Bij 400% zoom, in een venster van 1280 pixels breed, past alles zonder horizontaal te scrollen.
      Alleen een tabel, zoals de stand, mag opzij scrollen (1.4.10).
- [ ] Er valt geen tekst weg, niets komt over elkaar, en alles blijft bruikbaar (1.4.4).
- [ ] Zet de tekstgrootte van de browser op 200% (32 pixels) in een venster van 320 pixels breed: er valt niets weg, niets komt over elkaar en de pagina schuift niet opzij (1.4.4).
      Een tabel mag binnen haar eigen vak opzij schuiven.
- [ ] Hetzelfde geldt op 320 pixels met de tekstafstand van WCAG 1.4.12: regelafstand 1,5, letterafstand 0,12 em, woordafstand 0,16 em en 2 em onder een alinea.
      De twee instellingen hoeven niet tegelijk.

Zo test je het: zoom in de browser tot 400%, of zet de responsieve weergave in de ontwikkelhulpmiddelen op 320 pixels breed.
Voor grote tekst en tekstafstand open je de pagina, of een verhaal in Storybook los via "Open canvas in new tab", en zet je de responsieve weergave op 320 pixels breed.
Let vooral op tekst die over elkaar loopt of wegvalt, want dat ziet CI niet.

- **Tekst op 200%:** zet de tekstgrootte in de instellingen van de browser, in Chrome op `chrome://settings/fonts` de lettergrootte op 32.
  `font-size` op het `html`-element is niet genoeg: dan bewegen grenzen in `rem` en `em` niet mee.
  Zet de grootte daarna terug, want ze geldt voor elke site.
- **Tekstafstand:** plak dit in de console.
  Herlaad de pagina om het weg te halen.

```js
const spacing = new CSSStyleSheet()
spacing.replaceSync(
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-block-end: 2em !important; }',
)
document.adoptedStyleSheets = [...document.adoptedStyleSheets, spacing]
```

### Minder beweging

- [ ] Met minder beweging aan (`prefers-reduced-motion: reduce`) staan animaties en vloeiend scrollen uit.
      Elke overgang van het designsysteem haalt zijn duur uit de tokens van `tokens/motion.css`, en die zijn dan 0 s.
      De test `tokens/motion-css.test.ts` in het designsysteem faalt als een overgang of animatie een eigen tijd heeft.
      Vloeiend scrollen heeft zijn eigen regel in `root.css`.
      Zie het hoofdstuk Beweging in Storybook.
- [ ] Niets beweegt, scrolt of ververst langer dan vijf seconden vanzelf zonder dat je het kunt pauzeren (2.2.2).
      De langste overgang is de medium duur, en niets herhaalt zich.
- [ ] Niets knippert vaker dan drie keer per seconde (2.3.1).
- [ ] Beweging die niet nodig is, kan worden uitgezet (2.3.3): `prefers-reduced-motion: reduce` doet dat voor elke overgang uit de taal.
- [ ] Het contrast blijft 3:1 voor het pictogram en 4,5:1 voor tekst halverwege een overgang, waar dat kan.
      Waar een overgang dat even niet haalt, staat het erbij: de stralen van de zon in de themaknop worden doorzichtig terwijl ze oplossen.

Zo test je het: zet minder beweging aan in je besturingssysteem, of boots het na in de ontwikkelhulpmiddelen van je browser.

### De taal van de pagina

- [ ] Het `html`-element heeft `lang="nl"` (3.1.1).
- [ ] Een zin of passage in een andere taal krijgt een eigen `lang`, zoals `fy` voor een Friese zin of `en` voor een Engelse kop.
      Namen en losse woorden niet (3.1.2).
- [ ] Staat een korte weekdag direct voor een tijd, zoals "wo 14:05", dan krijgt een schermlezer de hele dag, "woensdag 14:05", en de dag maar één keer.
      Een Nederlandse stem leest de afkorting daar niet als een dag.
      Schrijf zo'n tijd met `Time` uit het designsysteem, als één tekst: die verbergt de korte vorm voor de schermlezer en zet er de hele dag bij met `hf-visually-hidden`.
      Een `aria-label` op een `time`-element of op gewone tekst werkt niet betrouwbaar.
      Met een datum erbij, zoals "za 21 nov 20:00", is dat niet nodig.

Zo test je het: zoek in de HTML naar `lang`, en luister of je schermlezer van uitspraak wisselt.

### Afbeeldingen

- [ ] Een foto of afbeelding met inhoud heeft een alt-tekst die zegt wat erop staat.
      Een versiering heeft `alt=""` (1.1.1).
      axe ziet of er een alt-tekst is, niet of hij klopt.

### De toegankelijkheidsverklaring

- [ ] Verandert de pull request wat we over de toegankelijkheid weten of beloven, zoals een gevonden of opgelost probleem of een ronde van een mens (#25)?
      Dan staat de bijgewerkte tekst en datum van `/toegankelijkheid` in dezelfde pull request.
- [ ] De verklaring belooft niet meer dan is nagekeken.

## In de review

De reviewer noemt bij toegankelijkheid per onderwerp wat er is gecontroleerd, en hoe: het verhaal of de pagina, de opdracht en de uitkomst.
Raakt een onderwerp de wijziging niet, dan staat er "niet van toepassing", met de reden.
Wat alleen een mens kan beoordelen, zoals het gedrag met een schermlezer, staat er als open punt voor de projecteigenaar.

## Patronen in Storybook

Het designsysteem lost veel van deze punten al op.
Gebruik wat er is, in plaats van het opnieuw te bouwen (#19):

- [Tokens/Kleur](https://ds.heerenveen.org/?path=/docs/tokens-kleur--documentatie): elk kleurpaar met zijn contrast, in licht en donker.
- [HTML-elementen/Koppen](https://ds.heerenveen.org/?path=/docs/html-elementen-koppen--documentatie): de stijl van een kop staat los van het niveau.
- [HTML-elementen/Links](https://ds.heerenveen.org/?path=/docs/html-elementen-links--documentatie): onderstreepte links, met hover, focus en bezocht.
- [HTML-elementen/Formulier](https://ds.heerenveen.org/?path=/docs/html-elementen-formulier--documentatie): labels, velden en knoppen van 44 pixels hoog (en 36 pixels in de kleine maat), en randen van 3:1.
- [Componenten/Pagina/Page](https://ds.heerenveen.org/?path=/docs/componenten-pagina-page--documentatie): de componenten voor de paginaopbouw, met de landmarks `header`, `nav`, `main` en `footer`, secties met een naam (`Page.Section`) voor wat naast de hoofdinhoud staat, een navigatie met een naam en een kop met een niveau los van zijn stijl.
- [Hulpklassen/Alleen voor schermlezers](https://ds.heerenveen.org/?path=/docs/hulpklassen-alleen-voor-schermlezers--documentatie): de klasse `hf-visually-hidden`, voor tekst die je niet ziet maar die een schermlezer wel voorleest.

De patronen volgen met de pagina's die ze nodig hebben.
