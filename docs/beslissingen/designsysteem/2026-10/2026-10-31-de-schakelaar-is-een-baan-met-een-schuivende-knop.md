# De schakelaar is een baan met een schuivende knop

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
- **Later:** sinds 30 november 2026 is er geen uitzondering voor `light-dark()` meer, ook niet in `colour.css`, want het is 'widely available' (zie _Functies die nog niet zover zijn: `@supports`, of een tijdelijke uitzondering_ in `werkruimte/`).
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: de rand van de knop is een rol van zichzelf, `--hf-colour-border-segmented`, in licht gelijk aan de rand van een invoerveld en in donker blauw-300.
