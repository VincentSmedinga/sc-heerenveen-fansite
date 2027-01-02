/*
 * Metadata for the token docs: Dutch names, intended use and the pairs whose contrast we check.
 * The values themselves are read from the CSS at runtime, so the docs can't drift from the
 * tokens.
 */

export const scaleSteps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

export type ScaleName =
  | 'blue'
  | 'game-gold'
  | 'game-green'
  | 'game-purple'
  | 'game-red'
  | 'game-teal'
  | 'green'
  | 'grey'
  | 'red'
  | 'sand'
  | 'steel'
  | 'strip-blue'
  | 'strip-red'
  | 'yellow'

/**
 * The scales: a colour in one strength (vivid, muted or neutral), numbered from light to dark.
 * A scale without steps has all eleven; any other scale lists the steps it has: a partial one,
 * or grey with its step 550 between the eleven.
 */
export const scales: { description: string; label: string; name: ScaleName; steps?: readonly number[] }[] = [
  { description: 'Helder blauw, tint 255°: van sterk vlak tot nachtblauw.', label: 'Blauw', name: 'blue' },
  { description: 'Helder rood, tint 27°, spaarzaam: datums en accenten.', label: 'Rood', name: 'red' },
  {
    description:
      'Helder groen, tint 150°, even licht als rood met hetzelfde nummer: voor de uitkomst van een wedstrijd.',
    label: 'Groen',
    name: 'green',
  },
  {
    description:
      'Gedempt blauw, tint 255° met 0,030 tot 0,075 chroma, even licht als grijs met hetzelfde nummer. Voor markeringen en de randen van blauwe vlakken.',
    label: 'Staal',
    name: 'steel',
    steps: [200, 300, 400, 500, 600],
  },
  {
    description:
      'Gedempt zand, tint 85° met 0,030 en 0,042 chroma. Voor het warme vlak en zijn rand en lijnen in licht, en voor de links in de footer.',
    label: 'Zand',
    name: 'sand',
    steps: [100, 300, 400, 500, 700],
  },
  {
    description:
      'Helder geel: voor de gele kaart bij een wedstrijd, het label voor wat nog te doen is en de gouden stralen van een uitblinker.',
    label: 'Geel',
    name: 'yellow',
    steps: [100, 200, 300, 400, 600, 800, 900],
  },
  {
    description: 'De kleur van de Foarsizzing op de kaarten van het spel: watermerk en koppen.',
    label: 'Spelrood',
    name: 'game-red',
    steps: [50, 200, 700, 800],
  },
  {
    description: 'De kleur van de Útblinker op de kaarten van het spel: watermerk en koppen.',
    label: 'Spelpaars',
    name: 'game-purple',
    steps: [50, 200, 700, 800],
  },
  {
    description: 'De kleur van Fjouwer op de kaarten van het spel: watermerk en koppen.',
    label: 'Spelgroen',
    name: 'game-green',
    steps: [50, 200, 700, 800],
  },
  {
    description: 'De kleur van de Fankwis op de kaarten van het spel: watermerk en koppen.',
    label: 'Spelgoud',
    name: 'game-gold',
    steps: [50, 200, 700, 800],
  },
  {
    description: 'De kleur van Fan ’e tribune op de kaarten van die pagina: watermerk en koppen.',
    label: 'Spelblauwgroen',
    name: 'game-teal',
    steps: [50, 200, 700, 800],
  },
  {
    description:
      'De lijn boven de blauwe balk onderaan een kaart (Card.Strip). De vulling is het blauw van de zachte kaart. Op een zachte kaart heeft de balk de vulling en de rand van het sterk vlak.',
    label: 'Balkblauw',
    name: 'strip-blue',
    steps: [200],
  },
  {
    description: 'De rode balk onderaan een kaart voor een link die iets weghaalt: vulling, lijn en tekst.',
    label: 'Balkrood',
    name: 'strip-red',
    steps: [50, 200, 700],
  },
  {
    description: 'Neutraal zand, tint 85° met hooguit 0,017 chroma: warm en nooit helemaal neutraal.',
    label: 'Grijs',
    name: 'grey',
    steps: [50, 100, 200, 300, 400, 500, 550, 600, 700, 800, 900, 950],
  },
]

export const scaleLabels: Record<ScaleName, string> = {
  blue: 'blauw',
  'game-gold': 'spelgoud',
  'game-green': 'spelgroen',
  'game-purple': 'spelpaars',
  'game-red': 'spelrood',
  'game-teal': 'spelblauwgroen',
  green: 'groen',
  grey: 'grijs',
  red: 'rood',
  sand: 'zand',
  steel: 'staal',
  'strip-blue': 'balkblauw',
  'strip-red': 'balkrood',
  yellow: 'geel',
}

export type SemanticToken = {
  name: string
  use: string
}

export type Theme = 'dark' | 'light'

export const semanticTokenGroups: { label: string; tokens: SemanticToken[] }[] = [
  {
    label: 'Achtergronden',
    tokens: [
      { name: '--hf-colour-background-page', use: 'Pagina' },
      { name: '--hf-colour-background-surface', use: 'Vlak: kaarten en invoervelden' },
      {
        name: '--hf-colour-background-surface-strong',
        use: 'Sterk vlak, ook code en de blauwe balk op een zachte kaart',
      },
      {
        name: '--hf-colour-background-surface-soft',
        use: 'Zacht vlak; in donker een menging van blauw 950 en blauw 900, het donkerste vlak',
      },
      { name: '--hf-colour-background-surface-warm', use: 'Warm vlak; in donker blauw 700, het lichtste vlak' },
      { name: '--hf-colour-watermark-prognose', use: 'Watermerk van een kaart van Foarsizzing' },
      { name: '--hf-colour-watermark-uitblinker', use: 'Watermerk van een kaart van Útblinker' },
      { name: '--hf-colour-watermark-fjouwer', use: 'Watermerk van een kaart van Fjouwer' },
      { name: '--hf-colour-watermark-fantest', use: 'Watermerk van een kaart van Fankwis' },
      { name: '--hf-colour-watermark-tribune', use: 'Watermerk van een kaart van Fan ’e tribune' },
      {
        name: '--hf-colour-strip-background-prognose',
        use: 'Balk onderaan een kaart: vulling; er is er een per spel, en `-blue` en `-red`',
      },
      {
        name: '--hf-colour-strip-line-prognose',
        use: 'Balk onderaan een kaart: de lijn erboven; per spel, `-blue` en `-red`',
      },
      { name: '--hf-colour-strip-text-prognose', use: 'Balk onderaan een kaart: de link; per spel, `-blue` en `-red`' },
      { name: '--hf-colour-background-header', use: 'Header' },
      { name: '--hf-colour-background-footer', use: 'Footer' },
      {
        name: '--hf-colour-background-shortcuts',
        use: 'De balk Op deze pagina onder de header; in licht het warme vlak, in donker blauw-900',
      },
      {
        name: '--hf-colour-background-shortcuts-pressed',
        use: 'Vulling van een link in de balk Op deze pagina, als je hem indrukt en met de focus',
      },
      {
        name: '--hf-colour-background-submenu',
        use: 'De balk met subpagina’s onder het menu; een tint van de header: in licht blauw-800, in donker blauw-700',
      },
      {
        name: '--hf-colour-background-header-acceptance',
        use: 'Header en hoofdmenu van de testomgeving',
      },
      {
        name: '--hf-colour-background-submenu-acceptance',
        use: 'De balk met subpagina’s op de testomgeving',
      },
      {
        name: '--hf-colour-background-header-black',
        use: 'Header en hoofdmenu van het zwarte thema',
      },
      {
        name: '--hf-colour-background-submenu-black',
        use: 'De balk met subpagina’s in het zwarte thema',
      },
      {
        name: '--hf-colour-background-submenu-pressed',
        use: 'Vulling van een link in de balk met subpagina’s, als je hem indrukt en met de focus',
      },
      {
        name: '--hf-colour-background-submenu-light-pressed',
        use: 'Vulling van een link in de lichte balk van het beheer, als je hem indrukt en met de focus',
      },
      {
        name: '--hf-colour-background-header-pressed',
        use: 'Vulling van een link in het hoofdmenu, als je hem indrukt en met de focus',
      },
      {
        name: '--hf-colour-background-footer-pressed',
        use: 'Vulling van een link in het menu in de footer, als je hem indrukt en met de focus',
      },
      { name: '--hf-colour-background-band', use: 'Wedstrijdband' },
      { name: '--hf-colour-background-button', use: 'Knoppen, vinkjes en keuzerondjes' },
      { name: '--hf-colour-background-button-hover', use: 'Knop onder de muis' },
      { name: '--hf-colour-background-button-soft', use: 'Zachte knop' },
      { name: '--hf-colour-background-button-soft-hover', use: 'Zachte knop onder de muis' },
      { name: '--hf-colour-background-button-danger', use: 'Gevaarlijke knop, voor wat je weghaalt' },
      { name: '--hf-colour-background-button-danger-hover', use: 'Gevaarlijke knop onder de muis' },
      { name: '--hf-colour-background-button-disabled', use: 'Uitgezette knop' },
      { name: '--hf-colour-background-badge', use: 'Blad van het teken van de uitblinker (Winner)' },
      { name: '--hf-colour-badge-beam', use: 'Stralen en stippen om dat blad' },
      { name: '--hf-colour-badge-beam-gold', use: 'Gouden stralen van de Útblinker van de útblinkers (Winner)' },
      {
        name: '--hf-colour-background-track',
        use: 'Baan van de schakelaar, een doorzichtige tint die de kleur van het vlak overneemt',
      },
      { name: '--hf-colour-background-thumb', use: 'Knop onder de gekozen keuze van de schakelaar' },
      { name: '--hf-colour-background-hover', use: 'Rij onder de muis' },
      { name: '--hf-colour-background-zebra', use: 'Zebrarijen in tabellen' },
      { name: '--hf-colour-background-bar-track', use: 'Baan achter een balk in een diagram' },
      {
        name: '--hf-colour-background-bar-unknown',
        use: 'Deel van een baan zonder opstelling, en de rand van wat nog te spelen is',
      },
      { name: '--hf-colour-background-highlight', use: 'Gemarkeerde rij, zoals sc Heerenveen in de stand' },
      { name: '--hf-colour-background-stripe', use: 'Strepen van de Friese vlag boven de footer' },
      { name: '--hf-colour-background-stripe-footer', use: 'Strepen van de Friese vlag over de footer' },
    ],
  },
  {
    label: 'Tekst',
    tokens: [
      { name: '--hf-colour-text-default', use: 'Lopende tekst' },
      { name: '--hf-colour-text-heading', use: 'Koppen' },
      { name: '--hf-colour-text-heading-prognose', use: 'Koppen op een kaart van Foarsizzing' },
      { name: '--hf-colour-text-heading-uitblinker', use: 'Koppen op een kaart van Útblinker' },
      { name: '--hf-colour-text-heading-fjouwer', use: 'Koppen op een kaart van Fjouwer' },
      { name: '--hf-colour-text-heading-fantest', use: 'Koppen op een kaart van Fankwis' },
      { name: '--hf-colour-text-heading-tribune', use: 'Koppen op een kaart van Fan ’e tribune' },
      { name: '--hf-colour-text-secondary', use: 'Secundaire tekst: bron, tijd, bijschrift' },
      { name: '--hf-colour-text-link', use: 'Links' },
      { name: '--hf-colour-text-link-hover', use: 'Link onder de muis' },
      {
        name: '--hf-colour-text-link-visited',
        use: 'De kop van een nieuwsbericht en de titel van een discussie, als je ze hebt geopend',
      },
      { name: '--hf-colour-text-accent', use: 'Accent en datums' },
      { name: '--hf-colour-text-correct', use: 'Een goed antwoord in een quizvraag' },
      { name: '--hf-colour-text-missing', use: 'De melding dat gegevens nog niet beschikbaar zijn' },
      { name: '--hf-colour-text-positive', use: 'Het deel van een voorspelling dat punten opleverde' },
      { name: '--hf-colour-text-negative', use: 'Het deel van een voorspelling dat niets opleverde' },
      { name: '--hf-colour-text-highlight', use: 'Tekst in een gemarkeerde rij' },
      { name: '--hf-colour-text-on-header', use: 'Tekst in de header' },
      { name: '--hf-colour-text-on-header-secondary', use: 'Menu en bijtekst in de header' },
      { name: '--hf-colour-text-shortcuts-label', use: 'Het label van de balk Op deze pagina' },
      { name: '--hf-colour-text-shortcuts-link', use: 'Link in de balk Op deze pagina' },
      { name: '--hf-colour-text-shortcuts-link-hover', use: 'Link in de balk Op deze pagina, onder de muis' },
      { name: '--hf-colour-text-submenu-link-hover', use: 'Link in de balk met subpagina’s, onder de muis' },
      { name: '--hf-colour-text-on-band', use: 'Tekst op de wedstrijdband' },
      { name: '--hf-colour-text-on-badge', use: 'Cijfer en rand op het blad van de uitblinker (Winner)' },
      { name: '--hf-colour-text-on-button', use: 'Tekst op knoppen' },
      { name: '--hf-colour-text-on-button-disabled', use: 'Tekst op een uitgezette knop' },
      { name: '--hf-colour-text-on-button-soft', use: 'Tekst op de zachte knop' },
    ],
  },
  {
    label: 'Uitkomst van een wedstrijd',
    tokens: [
      { name: '--hf-colour-outcome-win', use: 'Uitslag van een gewonnen wedstrijd van sc Heerenveen' },
      { name: '--hf-colour-outcome-loss', use: 'Uitslag van een verloren wedstrijd van sc Heerenveen' },
      { name: '--hf-colour-outcome-draw', use: 'Uitslag van een gelijkspel, ook in de beker zonder strafschoppen' },
      { name: '--hf-colour-outcome-draw-fill', use: 'Staaf of deel van een balk van een gelijkspel' },
      {
        name: '--hf-colour-venue-away',
        use: 'Deel van een balk met onze uitwedstrijden, naast thuis en neutraal terrein',
      },
      {
        name: '--hf-colour-background-outcome-win',
        use: 'Blokje achter een gewonnen uitslag, met de kleur van de uitkomst als tekst erop',
      },
      {
        name: '--hf-colour-background-outcome-loss',
        use: 'Blokje achter een verloren uitslag, met de kleur van de uitkomst als tekst erop',
      },
      {
        name: '--hf-colour-background-outcome-draw',
        use: 'Blokje achter een gelijkspel, met de kleur van de uitkomst als tekst erop',
      },
    ],
  },
  {
    label: 'Hoe een speler speelde',
    tokens: [
      { name: '--hf-colour-share-first', use: 'Rondje op het kleine veld: de plek met de meeste keren' },
      { name: '--hf-colour-share-second', use: 'Rondje op het kleine veld: de tweede plek' },
      { name: '--hf-colour-share-other', use: 'Rondje op het kleine veld: de andere plekken' },
      { name: '--hf-colour-appearance-whole', use: 'Deel van een balk: hij speelde de hele wedstrijd' },
      { name: '--hf-colour-appearance-substituted', use: 'Deel van een balk: hij werd gewisseld' },
      { name: '--hf-colour-appearance-came-on', use: 'Deel van een balk: hij viel in' },
      {
        name: '--hf-colour-appearance-sent-off',
        use: 'Deel van een balk: hij werd weggestuurd, in rood',
      },
      { name: '--hf-colour-text-on-share', use: 'Percentage in een rondje op het kleine veld' },
      { name: '--hf-colour-text-on-part', use: 'Getal in een deel van een balk met getallen' },
      { name: '--hf-colour-chart-baseline', use: 'Grondlijn onder een wedstrijd die hij niet speelde' },
      { name: '--hf-colour-chart-unknown', use: 'Lijn en vraagteken van een wedstrijd zonder opstelling' },
    ],
  },
  {
    label: 'Kaarten bij een wedstrijd',
    tokens: [
      { name: '--hf-colour-card-yellow', use: 'Vulling van de gele kaart in de pictogrammen van een wedstrijd' },
      { name: '--hf-colour-card-red', use: 'Vulling van de rode kaart in de pictogrammen van een wedstrijd' },
    ],
  },
  {
    label: 'Pictogrammen van de kolommen',
    tokens: [
      {
        name: '--hf-colour-icon-shirt',
        use: 'Vulling van het shirt (basis), in donker iets zachter dan wit, alleen daarvoor',
      },
      {
        name: '--hf-colour-icon-shirt-number',
        use: 'De 11 op het shirt (basis), in de donkerste kleur, alleen daarvoor',
      },
      {
        name: '--hf-colour-icon-boot',
        use: 'Vulling van de voetbalschoen (assists) in de pictogrammen van de kolommen, alleen daarvoor',
      },
    ],
  },
  {
    label: 'Veld bij een wedstrijd',
    tokens: [
      { name: '--hf-colour-background-pitch', use: 'Grasmat van het veld met de opstelling van een wedstrijd' },
      { name: '--hf-colour-background-pitch-stripe', use: 'Tweede kleur van de strepen in de grasmat' },
    ],
  },
  {
    label: 'Markeringen',
    tokens: [
      {
        name: '--hf-colour-marker-text',
        use: 'Nummers van lijsten en de positie in een stand; later ook stap- en paginanummers',
      },
      {
        name: '--hf-colour-marker-graphic',
        use: 'Opsommingstekens, de lijn bij een citaat en de stippellijn onder een afkorting; het pictogram van de knop om een kaart als afbeelding op te slaan, in rust; later ook scheidingstekens, kleine pictogrammen en balkjes in grafiekjes',
      },
    ],
  },
  {
    label: 'Randen en lijnen',
    tokens: [
      { name: '--hf-colour-border-surface', use: 'Rand van een vlak, zoals een kaart' },
      { name: '--hf-colour-border-surface-strong', use: 'Sterke rand, ook van codeblokken' },
      { name: '--hf-colour-border-surface-soft', use: 'Zachte rand' },
      { name: '--hf-colour-border-surface-warm', use: 'Warme rand' },
      {
        name: '--hf-colour-line-darker-surface',
        use: 'Een stap donkerder dan de rand van het vlak: omlijsting van een uitklapblok of mededeling in die kaart',
      },
      {
        name: '--hf-colour-line-darker-surface-strong',
        use: 'Een stap donkerder dan de rand van het sterk vlak: omlijsting van een uitklapblok of mededeling in die kaart',
      },
      {
        name: '--hf-colour-line-darker-surface-soft',
        use: 'Een stap donkerder dan de rand van het zacht vlak: omlijsting van een uitklapblok of mededeling in die kaart',
      },
      {
        name: '--hf-colour-line-darker-surface-warm',
        use: 'Een stap donkerder dan de rand van het warm vlak: omlijsting van een uitklapblok of mededeling in die kaart',
      },
      {
        name: '--hf-colour-line-graphic-surface',
        use: 'As of pijl in een kaart met het vlak: haalt 3:1 tegen dat vlak',
      },
      {
        name: '--hf-colour-line-graphic-surface-strong',
        use: 'As of pijl in een kaart met het sterk vlak: haalt 3:1 tegen dat vlak',
      },
      {
        name: '--hf-colour-line-graphic-surface-soft',
        use: 'As of pijl in een kaart met het zacht vlak: haalt 3:1 tegen dat vlak',
      },
      {
        name: '--hf-colour-line-graphic-surface-warm',
        use: 'As of pijl in een kaart met het warm vlak: haalt 3:1 tegen dat vlak',
      },
      { name: '--hf-colour-border-shortcuts', use: 'Lijn onder de balk Op deze pagina' },
      { name: '--hf-colour-border-group', use: 'Lijn boven de kop van een groep kaarten' },
      {
        name: '--hf-colour-border-default',
        use: 'Lijn tussen rijen en scheidingslijn buiten een kaart; in een kaart volgt ze de rand van die kaart',
      },
      { name: '--hf-colour-chart-line', use: 'Lijn door een staafdiagram: donker in licht, licht in donker' },
      {
        name: '--hf-colour-chart-line-edge',
        use: 'Rand om die lijn, die haar losmaakt van de staafjes: wit in licht, de kleur van het warme vlak in donker',
      },
      {
        name: '--hf-colour-background-chart-slice',
        use: 'Vlak van een staafdiagram, zoals de periode van een hoofdtrainer: de ene lichte tint',
      },
      {
        name: '--hf-colour-background-chart-slice-alternate',
        use: 'Het volgende vlak van een staafdiagram: de andere tint, zodat twee vlakken naast elkaar te scheiden zijn',
      },
      {
        name: '--hf-colour-background-chart-slice-apart',
        use: 'Vlak dat apart staat, zoals een interim-trainer: zand',
      },
      { name: '--hf-colour-border-input', use: 'Rand van invoervelden' },
      {
        name: '--hf-colour-border-segmented',
        use: 'Rand van de knop van de schakelaar; in donker lichter dan een invoerveld',
      },
      { name: '--hf-colour-border-button-soft', use: 'Rand van de zachte knop' },
      { name: '--hf-colour-border-highlight', use: 'Rand van een label met nadruk' },
      { name: '--hf-colour-shadow-thumb', use: 'Lichte schaduw onder de knop van de schakelaar' },
      { name: '--hf-colour-focus', use: 'Focusrand' },
      { name: '--hf-colour-focus-on-header', use: 'Focusrand in de header' },
      { name: '--hf-colour-focus-on-band', use: 'Focusrand op de wedstrijdband' },
      { name: '--hf-colour-accent-on-header', use: 'Streep onder de huidige pagina in het menu van de header' },
      { name: '--hf-colour-accent-shortcuts', use: 'Streep onder de huidige plek in de balk Op deze pagina' },
      { name: '--hf-colour-border-on-header', use: 'Lijn boven het menu in de header' },
      {
        name: '--hf-colour-border-on-header-strong',
        use: 'Rand van de themaknop in de header, onder de muis en bij focus',
      },
      {
        name: '--hf-colour-background-on-header-hover',
        use: 'Vulling van de themaknop in de header, onder de muis en bij focus',
      },
      { name: '--hf-colour-icon-on-header-quiet', use: 'Pictogram van de themaknop in de header, in rust' },
      {
        name: '--hf-colour-icon-on-header-acceptance-quiet',
        use: 'Pictogram van de ronde knoppen in de header van de testomgeving, in rust',
      },
      {
        name: '--hf-colour-background-on-header-acceptance-hover',
        use: 'Vulling van de ronde knoppen in de header van de testomgeving, onder de muis en bij focus',
      },
      {
        name: '--hf-colour-border-on-header-acceptance-strong',
        use: 'Rand van de ronde knoppen in de header van de testomgeving, onder de muis en bij focus',
      },
      {
        name: '--hf-colour-icon-on-header-black-quiet',
        use: 'Pictogram van de ronde knoppen in de header van het zwarte thema, in rust',
      },
      {
        name: '--hf-colour-background-on-header-black-hover',
        use: 'Vulling van de ronde knoppen in de header van het zwarte thema, onder de muis en bij focus',
      },
      {
        name: '--hf-colour-border-on-header-black-strong',
        use: 'Rand van de ronde knoppen in de header van het zwarte thema, onder de muis en bij focus',
      },
    ],
  },
]

/** What a pair must reach: AAA for body text, AA for other text, 3:1 for controls and focus. */
export type Requirement = 'AA' | 'AAA' | 'decoratief' | 'grafisch'

export const requirementMinimum: Record<Requirement, number> = { AA: 4.5, AAA: 7, decoratief: 0, grafisch: 3 }

export const requirementLabel: Record<Requirement, string> = {
  AA: 'AA, 4,5:1',
  AAA: 'AAA, 7:1',
  decoratief: 'geen eis',
  grafisch: 'AA, 3:1',
}

/**
 * A background that isn't opaque, such as a stripe, is measured on `under`, the surface below.
 */
export type Pair = { background: string; foreground: string; label: string; requirement: Requirement; under?: string }

const pair = (
  foreground: string,
  background: string,
  label: string,
  requirement: Requirement,
  under?: string,
): Pair => ({
  background: `--hf-colour-background-${background}`,
  foreground: `--hf-colour-${foreground}`,
  label,
  requirement,
  ...(under && { under: `--hf-colour-background-${under}` }),
})

/** The number in a part of a bar with numbers (`SplitBar`): the part is its background. */
const onPart = (part: string, label: string): Pair => ({
  background: `--hf-colour-${part}`,
  foreground: '--hf-colour-text-on-part',
  label: `Getal in een deel van een balk (${label})`,
  requirement: 'AA',
})

/** The percentage in a circle of `PlacePitch`: the circle is its background. */
const onShare = (rank: string, label: string): Pair => ({
  background: `--hf-colour-share-${rank}`,
  foreground: '--hf-colour-text-on-share',
  label: `Percentage in een rondje (${label})`,
  requirement: 'AA',
})

/** A circle of the small pitch on a stripe of the grass. */
const onGrass = (rank: string, grass: string, label: string): Pair => ({
  background: `--hf-colour-background-${grass}`,
  foreground: `--hf-colour-share-${rank}`,
  label,
  requirement: 'grafisch',
})

export const pairGroups: { description: string; label: string; pairs: Pair[]; text: boolean }[] = [
  {
    description: 'Lopende tekst moet AAA halen.',
    label: 'Lopende tekst',
    pairs: [
      pair('text-default', 'page', 'Tekst op de pagina', 'AAA'),
      pair('text-default', 'surface', 'Tekst op een vlak', 'AAA'),
      pair('text-default', 'surface-strong', 'Tekst op een sterk vlak', 'AAA'),
      pair('text-default', 'surface-soft', 'Tekst op een zacht vlak', 'AAA'),
      pair('text-default', 'surface-warm', 'Tekst op een warm vlak', 'AAA'),
      pair('text-default', 'zebra', 'Tekst in een zebrarij', 'AAA'),
      pair('text-default', 'hover', 'Tekst in een rij onder de muis', 'AAA'),
      pair('text-highlight', 'highlight', 'Tekst in een gemarkeerde rij', 'AAA'),
      pair('text-default', 'stripe', 'Tekst op de strepen boven de footer', 'AAA', 'page'),
    ],
    text: true,
  },
  {
    description: 'Alle andere tekst moet AA halen.',
    label: 'Overige tekst',
    pairs: [
      pair('text-heading', 'page', 'Kop op de pagina', 'AA'),
      pair('text-heading', 'surface', 'Kop op een vlak', 'AA'),
      pair('text-heading', 'surface-strong', 'Kop op een sterk vlak', 'AA'),
      pair('text-heading', 'surface-soft', 'Kop op een zacht vlak', 'AA'),
      pair('text-heading', 'surface-warm', 'Kop op een warm vlak', 'AA'),
      pair('text-heading', 'stripe', 'Kop op de strepen boven de footer', 'AA', 'page'),
      pair('text-secondary', 'page', 'Secundaire tekst op de pagina', 'AA'),
      pair('text-secondary', 'surface', 'Secundaire tekst op een vlak', 'AA'),
      pair('text-secondary', 'surface-strong', 'Secundaire tekst op een sterk vlak', 'AA'),
      pair('text-secondary', 'surface-soft', 'Secundaire tekst op een zacht vlak', 'AA'),
      pair('text-secondary', 'surface-warm', 'Secundaire tekst op een warm vlak', 'AA'),
      pair('text-secondary', 'zebra', 'Secundaire tekst in een zebrarij', 'AA'),
      pair('text-secondary', 'stripe', 'Secundaire tekst op de strepen boven de footer', 'AA', 'page'),
      pair('text-link', 'page', 'Link op de pagina', 'AA'),
      pair('text-link', 'surface', 'Link op een vlak', 'AA'),
      pair('text-link', 'surface-strong', 'Link op een sterk vlak', 'AA'),
      pair('text-link', 'surface-soft', 'Link op een zacht vlak', 'AA'),
      pair('text-link', 'surface-warm', 'Link op een warm vlak', 'AA'),
      pair('text-link', 'stripe', 'Link op de strepen boven de footer', 'AA', 'page'),
      pair('text-link-hover', 'surface', 'Link onder de muis op een vlak', 'AA'),
      pair('text-link-hover', 'surface-strong', 'Link onder de muis op een sterk vlak', 'AA'),
      pair('text-link-hover', 'surface-soft', 'Link onder de muis op een zacht vlak', 'AA'),
      pair('text-link-hover', 'surface-warm', 'Link onder de muis op een warm vlak', 'AA'),
      pair('text-link-hover', 'stripe', 'Link onder de muis op de strepen boven de footer', 'AA', 'page'),
      pair('text-link-visited', 'surface', 'Bezochte kop of titel op een vlak', 'AA'),
      pair('text-link-visited', 'surface-strong', 'Bezochte kop of titel op een sterk vlak', 'AA'),
      pair('text-link-visited', 'surface-soft', 'Bezochte kop of titel op een zacht vlak', 'AA'),
      pair('text-link-visited', 'surface-warm', 'Bezochte kop of titel op een warm vlak', 'AA'),
      pair('text-link-visited', 'stripe', 'Bezochte kop of titel op de strepen boven de footer', 'AA', 'page'),
      pair('text-accent', 'page', 'Accent of datum op de pagina', 'AA'),
      pair('text-accent', 'surface', 'Accent of datum op een vlak', 'AA'),
      pair('text-accent', 'surface-strong', 'Accent of datum op een sterk vlak', 'AA'),
      pair('text-accent', 'surface-soft', 'Accent of datum op een zacht vlak', 'AA'),
      pair('text-accent', 'surface-warm', 'Accent of datum op een warm vlak', 'AA'),
      pair('text-accent', 'stripe', 'Accent of datum op de strepen boven de footer', 'AA', 'page'),
      pair('text-correct', 'surface', 'Goed antwoord op een vlak', 'AA'),
      pair('text-correct', 'surface-strong', 'Goed antwoord op een sterk vlak', 'AA'),
      pair('text-correct', 'surface-soft', 'Goed antwoord op een zacht vlak', 'AA'),
      pair('text-correct', 'surface-warm', 'Goed antwoord op een warm vlak', 'AA'),
      pair('text-missing', 'page', 'Melding over ontbrekende gegevens op de pagina', 'AA'),
      pair('text-missing', 'surface', 'Melding over ontbrekende gegevens op een vlak', 'AA'),
      pair('text-missing', 'surface-strong', 'Melding over ontbrekende gegevens op een sterk vlak', 'AA'),
      pair('text-missing', 'surface-soft', 'Melding over ontbrekende gegevens op een zacht vlak', 'AA'),
      pair('text-missing', 'surface-warm', 'Melding over ontbrekende gegevens op een warm vlak', 'AA'),
      pair('text-positive', 'surface', 'Goed deel van een voorspelling op een vlak', 'AA'),
      pair('text-positive', 'surface-strong', 'Goed deel van een voorspelling op een sterk vlak', 'AA'),
      pair('text-positive', 'surface-soft', 'Goed deel van een voorspelling op een zacht vlak', 'AA'),
      pair('text-positive', 'surface-warm', 'Goed deel van een voorspelling op een warm vlak', 'AA'),
      pair('text-negative', 'surface', 'Fout deel van een voorspelling op een vlak', 'AA'),
      pair('text-negative', 'surface-strong', 'Fout deel van een voorspelling op een sterk vlak', 'AA'),
      pair('text-negative', 'surface-soft', 'Fout deel van een voorspelling op een zacht vlak', 'AA'),
      pair('text-negative', 'surface-warm', 'Fout deel van een voorspelling op een warm vlak', 'AA'),
      pair('outcome-win', 'surface', 'Gewonnen uitslag op een vlak', 'AA'),
      pair('outcome-win', 'page', 'Gewonnen uitslag op de pagina', 'AA'),
      pair('outcome-win', 'surface-strong', 'Gewonnen uitslag op een sterk vlak', 'AA'),
      pair('outcome-win', 'surface-soft', 'Gewonnen uitslag op een zacht vlak', 'AA'),
      pair('outcome-win', 'surface-warm', 'Gewonnen uitslag op een warm vlak', 'AA'),
      pair('outcome-loss', 'surface', 'Verloren uitslag op een vlak', 'AA'),
      pair('outcome-loss', 'page', 'Verloren uitslag op de pagina', 'AA'),
      pair('outcome-loss', 'surface-strong', 'Verloren uitslag op een sterk vlak', 'AA'),
      pair('outcome-loss', 'surface-soft', 'Verloren uitslag op een zacht vlak', 'AA'),
      pair('outcome-loss', 'surface-warm', 'Verloren uitslag op een warm vlak', 'AA'),
      pair('outcome-draw', 'surface', 'Uitslag van een gelijkspel op een vlak', 'AA'),
      pair('outcome-draw', 'page', 'Uitslag van een gelijkspel op de pagina', 'AA'),
      pair('outcome-draw', 'surface-strong', 'Uitslag van een gelijkspel op een sterk vlak', 'AA'),
      pair('outcome-draw', 'surface-soft', 'Uitslag van een gelijkspel op een zacht vlak', 'AA'),
      pair('outcome-draw', 'surface-warm', 'Uitslag van een gelijkspel op een warm vlak', 'AA'),
      pair('outcome-win', 'outcome-win', 'Gewonnen uitslag in zijn blokje', 'AA'),
      pair('outcome-draw', 'outcome-draw', 'Uitslag van een gelijkspel in zijn blokje', 'AA'),
      pair('outcome-loss', 'outcome-loss', 'Verloren uitslag in zijn blokje', 'AA'),
      pair('marker-text', 'page', 'Nummer of positie op de pagina', 'AA'),
      pair('marker-text', 'surface', 'Nummer of positie op een vlak', 'AA'),
      pair('marker-text', 'surface-strong', 'Nummer of positie op een sterk vlak', 'AA'),
      pair('marker-text', 'surface-soft', 'Nummer of positie op een zacht vlak', 'AA'),
      pair('marker-text', 'surface-warm', 'Nummer of positie op een warm vlak', 'AA'),
      pair('marker-text', 'zebra', 'Positie in een zebrarij', 'AA'),
      pair('marker-text', 'stripe', 'Nummer of positie op de strepen boven de footer', 'AA', 'page'),
      pair('text-on-header', 'header', 'Tekst in de header', 'AA'),
      pair('text-on-header-secondary', 'header', 'Menu in de header', 'AA'),
      pair('text-on-header', 'header-acceptance', 'Tekst in de header van de testomgeving', 'AA'),
      pair('text-on-header-secondary', 'header-acceptance', 'Menu in de header van de testomgeving', 'AA'),
      pair('text-on-header', 'submenu-acceptance', 'Link in de balk met subpagina’s van de testomgeving', 'AA'),
      pair('text-on-header', 'header-black', 'Tekst in de header van het zwarte thema', 'AA'),
      pair('text-on-header-secondary', 'header-black', 'Menu in de header van het zwarte thema', 'AA'),
      pair('text-on-header', 'submenu-black', 'Link in de balk met subpagina’s van het zwarte thema', 'AA'),
      pair('text-shortcuts-label', 'shortcuts', 'Label van de balk Op deze pagina', 'AA'),
      pair('text-shortcuts-link', 'shortcuts', 'Link in de balk Op deze pagina', 'AA'),
      pair('text-shortcuts-link-hover', 'shortcuts', 'Link in de balk onder de muis', 'AA'),
      pair('text-shortcuts-link', 'shortcuts-pressed', 'Link in de balk, ingedrukt of met de focus', 'AA'),
      pair('text-shortcuts-link-hover', 'shortcuts-pressed', 'Link in de balk, ingedrukt en onder de muis', 'AA'),
      pair('text-on-header', 'submenu', 'Link in de balk met subpagina’s', 'AA'),
      pair('text-submenu-link-hover', 'submenu', 'Link in de balk met subpagina’s, onder de muis', 'AA'),
      pair(
        'text-on-header',
        'submenu-pressed',
        'Link in de balk met subpagina’s, ingedrukt of met de focus',
        'AA',
        'submenu',
      ),
      pair('text-on-header', 'header-pressed', 'Link in het hoofdmenu, ingedrukt of met de focus', 'AA', 'header'),
      pair('text-link', 'submenu-light-pressed', 'Link in de lichte balk, ingedrukt of met de focus', 'AA'),
      pair('text-link', 'footer-pressed', 'Link in de footer, ingedrukt of met de focus', 'AA', 'footer'),
      pair('text-link-hover', 'footer-pressed', 'Link in de footer, ingedrukt en onder de muis', 'AA', 'footer'),
      pair(
        'text-submenu-link-hover',
        'submenu-pressed',
        'Link in de balk met subpagina’s, ingedrukt en onder de muis',
        'AA',
        'submenu',
      ),
      pair('text-secondary', 'footer', 'Tekst in de footer', 'AA'),
      pair('text-link', 'footer', 'Link in de footer', 'AA'),
      pair('text-link-hover', 'footer', 'Link onder de muis in de footer', 'AA'),
      pair('text-secondary', 'stripe-footer', 'Tekst in de footer, op de strepen', 'AA', 'footer'),
      pair('text-link', 'stripe-footer', 'Link in de footer, op de strepen', 'AA', 'footer'),
      pair('text-link-hover', 'stripe-footer', 'Link onder de muis in de footer, op de strepen', 'AA', 'footer'),
      pair('text-on-band', 'band', 'Tekst op de wedstrijdband', 'AA'),
      pair('text-on-badge', 'badge', 'Cijfer op het blad van de uitblinker', 'AA'),
      pair('text-on-button', 'button', 'Tekst op een knop', 'AA'),
      pair('text-on-button', 'button-hover', 'Tekst op een knop onder de muis', 'AA'),
      pair('text-on-button', 'button-danger', 'Tekst op een gevaarlijke knop', 'AA'),
      pair('text-on-button', 'button-danger-hover', 'Tekst op een gevaarlijke knop onder de muis', 'AA'),
      pair('text-on-button-disabled', 'button-disabled', 'Tekst op een uitgezette knop', 'AA'),
      pair('text-on-button-soft', 'button-soft', 'Tekst op een zachte knop', 'AA'),
      pair('text-on-button-soft', 'button-soft-hover', 'Tekst op een zachte knop onder de muis', 'AA'),
      onPart('outcome-win', 'gewonnen'),
      onPart('outcome-draw-fill', 'gelijk'),
      onPart('outcome-loss', 'verloren'),
      onShare('first', 'de plek met de meeste keren'),
      onShare('second', 'de tweede plek'),
      onShare('other', 'een andere plek'),
      onPart('appearance-whole', 'De hele wedstrijd'),
      onPart('appearance-substituted', 'Gewisseld'),
      onPart('appearance-came-on', 'Ingevallen'),
      onPart('appearance-sent-off', 'Weggestuurd'),
      onPart('venue-away', 'Uit'),
      pair('text-default', 'thumb', 'Gekozen keuze van de schakelaar, op de knop', 'AA'),
      pair('text-secondary', 'track', 'Andere keuzes van de schakelaar, op de baan op de pagina', 'AA', 'page'),
      pair('text-secondary', 'track', 'Andere keuzes van de schakelaar, op de baan op een vlak', 'AA', 'surface'),
      pair(
        'text-secondary',
        'track',
        'Andere keuzes van de schakelaar, op de baan op een sterk vlak',
        'AA',
        'surface-strong',
      ),
      pair(
        'text-secondary',
        'track',
        'Andere keuzes van de schakelaar, op de baan op een zacht vlak',
        'AA',
        'surface-soft',
      ),
      pair(
        'text-secondary',
        'track',
        'Andere keuzes van de schakelaar, op de baan op een warm vlak',
        'AA',
        'surface-warm',
      ),
    ],
    text: true,
  },
  {
    description:
      'Wat nodig is om een bedieningselement, de focus of een markering te zien, moet 3:1 halen tegen wat eromheen ligt.',
    label: 'Focus, invoervelden en markeringen',
    pairs: [
      pair('focus', 'page', 'Focusrand op de pagina', 'grafisch'),
      pair('focus', 'surface', 'Focusrand op een vlak', 'grafisch'),
      pair('focus', 'surface-strong', 'Focusrand op een sterk vlak', 'grafisch'),
      pair('focus', 'surface-soft', 'Focusrand op een zacht vlak', 'grafisch'),
      pair('focus', 'surface-warm', 'Focusrand op een warm vlak', 'grafisch'),
      pair('focus', 'stripe', 'Focusrand op de strepen boven de footer', 'grafisch', 'page'),
      pair('focus-on-header', 'header', 'Focusrand in de header', 'grafisch'),
      pair('focus-on-header', 'header-acceptance', 'Focusrand in de header van de testomgeving', 'grafisch'),
      pair(
        'focus-on-header',
        'submenu-acceptance',
        'Focusrand in de balk met subpagina’s van de testomgeving',
        'grafisch',
      ),
      pair('focus-on-header', 'header-black', 'Focusrand in de header van het zwarte thema', 'grafisch'),
      pair('focus-on-header', 'submenu-black', 'Focusrand in de balk met subpagina’s van het zwarte thema', 'grafisch'),
      pair('focus', 'shortcuts', 'Focusrand in de balk Op deze pagina', 'grafisch'),
      pair('focus', 'shortcuts-pressed', 'Focusrand tegen de vulling in de balk Op deze pagina', 'grafisch'),
      pair('focus-on-header', 'submenu', 'Focusrand in de balk met subpagina’s', 'grafisch'),
      pair('focus-on-header', 'submenu-pressed', 'Focusrand tegen de vulling in die balk', 'grafisch', 'submenu'),
      pair('focus-on-header', 'header-pressed', 'Focusrand tegen de vulling in het hoofdmenu', 'grafisch', 'header'),
      pair('focus', 'submenu-light-pressed', 'Focusrand tegen de vulling in de lichte balk', 'grafisch'),
      pair('focus', 'footer-pressed', 'Focusrand om de vulling in de footer', 'grafisch', 'footer'),
      pair('accent-on-header', 'header-pressed', 'Streep onder de knop Meer op de vulling', 'grafisch', 'header'),
      pair('badge-beam', 'surface', 'Stralen en stippen van het teken van de uitblinker op een vlak', 'grafisch'),
      pair(
        'badge-beam',
        'surface-strong',
        'Stralen en stippen van het teken van de uitblinker op een sterk vlak',
        'grafisch',
      ),
      pair(
        'badge-beam',
        'surface-soft',
        'Stralen en stippen van het teken van de uitblinker op een zacht vlak',
        'grafisch',
      ),
      pair(
        'badge-beam',
        'surface-warm',
        'Stralen en stippen van het teken van de uitblinker op een warm vlak',
        'grafisch',
      ),
      pair('badge-beam', 'zebra', 'Stralen en stippen van het teken van de uitblinker in een zebrarij', 'grafisch'),
      pair('badge-beam', 'pitch', 'Stralen en stippen van het teken van de uitblinker op het veld', 'grafisch'),
      pair(
        'badge-beam',
        'pitch-stripe',
        'Stralen en stippen van het teken van de uitblinker op een streep van het veld',
        'grafisch',
      ),
      pair('badge-beam-gold', 'surface', 'Gouden stralen van de Útblinker van de útblinkers op een vlak', 'grafisch'),
      pair(
        'badge-beam-gold',
        'surface-strong',
        'Gouden stralen van de Útblinker van de útblinkers op een sterk vlak',
        'grafisch',
      ),
      pair(
        'badge-beam-gold',
        'surface-soft',
        'Gouden stralen van de Útblinker van de útblinkers op een zacht vlak',
        'grafisch',
      ),
      pair(
        'badge-beam-gold',
        'surface-warm',
        'Gouden stralen van de Útblinker van de útblinkers op een warm vlak',
        'grafisch',
      ),
      pair('badge-beam-gold', 'zebra', 'Gouden stralen van de Útblinker van de útblinkers in een zebrarij', 'grafisch'),
      pair('badge-beam-gold', 'pitch', 'Gouden stralen van de Útblinker van de útblinkers op het veld', 'grafisch'),
      pair('text-on-badge', 'badge', 'Witte rand om het blad van de uitblinker', 'grafisch'),
      pair('focus', 'footer', 'Focusrand in de footer', 'grafisch'),
      pair('focus', 'stripe-footer', 'Focusrand in de footer, op de strepen', 'grafisch', 'footer'),
      pair('focus-on-band', 'band', 'Focusrand op de wedstrijdband', 'grafisch'),
      pair('accent-on-header', 'header', 'Streep onder de huidige pagina in de header', 'grafisch'),
      pair('accent-on-header', 'submenu', 'Streep onder de huidige pagina in de balk met subpagina’s', 'grafisch'),
      pair('accent-shortcuts', 'shortcuts', 'Streep onder de huidige plek in de balk Op deze pagina', 'grafisch'),
      pair('accent-shortcuts', 'shortcuts-pressed', 'Streep onder de huidige plek op de vulling', 'grafisch'),
      pair('icon-on-header-quiet', 'header', 'Pictogram van de themaknop in de header, in rust', 'grafisch'),
      pair('accent-on-header', 'header-acceptance', 'Streep onder de huidige pagina op de testomgeving', 'grafisch'),
      pair(
        'accent-on-header',
        'submenu-acceptance',
        'Streep in de balk met subpagina’s van de testomgeving',
        'grafisch',
      ),
      pair(
        'icon-on-header-acceptance-quiet',
        'header-acceptance',
        'Pictogram van de ronde knoppen op de testomgeving, in rust',
        'grafisch',
      ),
      pair('accent-on-header', 'header-black', 'Streep onder de huidige pagina in het zwarte thema', 'grafisch'),
      pair('accent-on-header', 'submenu-black', 'Streep in de balk met subpagina’s van het zwarte thema', 'grafisch'),
      pair(
        'icon-on-header-black-quiet',
        'header-black',
        'Pictogram van de ronde knoppen in het zwarte thema, in rust',
        'grafisch',
      ),
      pair('border-input', 'surface', 'Rand van een invoerveld op een vlak', 'grafisch'),
      pair(
        'border-segmented',
        'track',
        'Rand van de knop van de schakelaar, op de baan op de pagina',
        'grafisch',
        'page',
      ),
      pair(
        'border-segmented',
        'track',
        'Rand van de knop van de schakelaar, op de baan op een vlak',
        'grafisch',
        'surface',
      ),
      pair(
        'border-segmented',
        'track',
        'Rand van de knop van de schakelaar, op de baan op een sterk vlak',
        'grafisch',
        'surface-strong',
      ),
      pair(
        'border-segmented',
        'track',
        'Rand van de knop van de schakelaar, op de baan op een zacht vlak',
        'grafisch',
        'surface-soft',
      ),
      pair(
        'border-segmented',
        'track',
        'Rand van de knop van de schakelaar, op de baan op een warm vlak',
        'grafisch',
        'surface-warm',
      ),
      pair('border-segmented', 'thumb', 'Rand van de knop van de schakelaar tegen de knop zelf', 'grafisch'),
      pair('border-button-soft', 'surface', 'Rand van een zachte knop op een vlak', 'grafisch'),
      pair('border-button-soft', 'surface-strong', 'Rand van een zachte knop op een sterk vlak', 'grafisch'),
      pair('border-button-soft', 'surface-soft', 'Rand van een zachte knop op een zacht vlak', 'grafisch'),
      pair('border-button-soft', 'surface-warm', 'Rand van een zachte knop op een warm vlak', 'grafisch'),
      pair('border-input', 'page', 'Rand van een invoerveld op de pagina', 'grafisch'),
      pair('border-input', 'surface-strong', 'Rand van een invoerveld op een sterk vlak', 'grafisch'),
      pair('border-input', 'surface-soft', 'Rand van een invoerveld op een zacht vlak', 'grafisch'),
      pair('border-input', 'surface-warm', 'Rand van een invoerveld op een warm vlak', 'grafisch'),
      pair('border-highlight', 'highlight', 'Rand van een label met nadruk, tegen zijn vulling', 'grafisch'),
      pair('border-highlight', 'surface', 'Rand van een label met nadruk op een vlak', 'grafisch'),
      pair('border-highlight', 'surface-strong', 'Rand van een label met nadruk op een sterk vlak', 'grafisch'),
      pair('border-highlight', 'surface-soft', 'Rand van een label met nadruk op een zacht vlak', 'grafisch'),
      pair('border-highlight', 'surface-warm', 'Rand van een label met nadruk op een warm vlak', 'grafisch'),
      pair('background-button', 'page', 'Gevulde knop op de pagina', 'grafisch'),
      pair('background-button', 'surface', 'Gevulde knop op een vlak', 'grafisch'),
      pair('background-button-hover', 'page', 'Gevulde knop onder de muis op de pagina', 'grafisch'),
      pair('background-button-hover', 'surface', 'Gevulde knop onder de muis op een vlak', 'grafisch'),
      pair('background-button-danger', 'page', 'Gevaarlijke knop op de pagina', 'grafisch'),
      pair('background-button-danger', 'surface', 'Gevaarlijke knop op een vlak', 'grafisch'),
      pair('background-button-danger-hover', 'page', 'Gevaarlijke knop onder de muis op de pagina', 'grafisch'),
      pair('background-button-danger-hover', 'surface', 'Gevaarlijke knop onder de muis op een vlak', 'grafisch'),
      pair('marker-graphic', 'page', 'Opsommingsteken of lijn op de pagina', 'grafisch'),
      pair('marker-graphic', 'surface', 'Opsommingsteken of lijn op een vlak', 'grafisch'),
      pair('marker-graphic', 'surface-strong', 'Opsommingsteken of lijn op een sterk vlak', 'grafisch'),
      pair('marker-graphic', 'surface-soft', 'Opsommingsteken of lijn op een zacht vlak', 'grafisch'),
      pair('marker-graphic', 'surface-warm', 'Opsommingsteken of lijn op een warm vlak', 'grafisch'),
      pair('line-graphic-surface', 'surface', 'As of pijl in een kaart met het vlak', 'grafisch'),
      pair('line-graphic-surface-strong', 'surface-strong', 'As of pijl in een kaart met het sterk vlak', 'grafisch'),
      pair('line-graphic-surface-soft', 'surface-soft', 'As of pijl in een kaart met het zacht vlak', 'grafisch'),
      pair('line-graphic-surface-warm', 'surface-warm', 'As of pijl in een kaart met het warm vlak', 'grafisch'),
      pair('chart-line', 'surface', 'Lijn door een staafdiagram op een vlak', 'grafisch'),
      pair('chart-line', 'surface-soft', 'Lijn door een staafdiagram op een zacht vlak', 'grafisch'),
      pair('chart-line', 'surface-warm', 'Lijn door een staafdiagram op een warm vlak', 'grafisch'),
      pair('outcome-draw-fill', 'surface', 'Staaf of deel van een gelijkspel op een vlak', 'grafisch'),
      pair('outcome-draw-fill', 'surface-soft', 'Staaf of deel van een gelijkspel op een zacht vlak', 'grafisch'),
      pair('outcome-draw-fill', 'surface-strong', 'Staaf of deel van een gelijkspel op een sterk vlak', 'grafisch'),
      pair('outcome-draw-fill', 'surface-warm', 'Staaf of deel van een gelijkspel op een warm vlak', 'grafisch'),
      onGrass('first', 'pitch', 'Rondje van de eerste plek op het gras'),
      onGrass('first', 'pitch-stripe', 'Rondje van de eerste plek op een streep in het gras'),
      onGrass('second', 'pitch', 'Rondje van de tweede plek op het gras'),
      onGrass('second', 'pitch-stripe', 'Rondje van de tweede plek op een streep in het gras'),
      onGrass('other', 'pitch', 'Rondje van een andere plek op het gras'),
      onGrass('other', 'pitch-stripe', 'Rondje van een andere plek op een streep in het gras'),
      pair('appearance-whole', 'surface', 'Deel van een balk (De hele wedstrijd) op een vlak', 'grafisch'),
      pair('appearance-whole', 'surface-strong', 'Deel van een balk (De hele wedstrijd) op een sterk vlak', 'grafisch'),
      pair('appearance-whole', 'surface-soft', 'Deel van een balk (De hele wedstrijd) op een zacht vlak', 'grafisch'),
      pair('appearance-whole', 'surface-warm', 'Deel van een balk (De hele wedstrijd) op een warm vlak', 'grafisch'),
      pair('appearance-substituted', 'surface', 'Deel van een balk (Gewisseld) op een vlak', 'grafisch'),
      pair('appearance-substituted', 'surface-strong', 'Deel van een balk (Gewisseld) op een sterk vlak', 'grafisch'),
      pair('appearance-substituted', 'surface-soft', 'Deel van een balk (Gewisseld) op een zacht vlak', 'grafisch'),
      pair('appearance-substituted', 'surface-warm', 'Deel van een balk (Gewisseld) op een warm vlak', 'grafisch'),
      pair('appearance-came-on', 'surface', 'Deel van een balk (Ingevallen) op een vlak', 'grafisch'),
      pair('appearance-came-on', 'surface-strong', 'Deel van een balk (Ingevallen) op een sterk vlak', 'grafisch'),
      pair('appearance-came-on', 'surface-soft', 'Deel van een balk (Ingevallen) op een zacht vlak', 'grafisch'),
      pair('appearance-came-on', 'surface-warm', 'Deel van een balk (Ingevallen) op een warm vlak', 'grafisch'),
      pair('appearance-sent-off', 'surface', 'Deel van een balk (Weggestuurd) op een vlak', 'grafisch'),
      pair('appearance-sent-off', 'surface-strong', 'Deel van een balk (Weggestuurd) op een sterk vlak', 'grafisch'),
      pair('appearance-sent-off', 'surface-soft', 'Deel van een balk (Weggestuurd) op een zacht vlak', 'grafisch'),
      pair('appearance-sent-off', 'surface-warm', 'Deel van een balk (Weggestuurd) op een warm vlak', 'grafisch'),
      pair('venue-away', 'surface', 'Deel van een balk (Uit) op een vlak', 'grafisch'),
      pair('venue-away', 'surface-strong', 'Deel van een balk (Uit) op een sterk vlak', 'grafisch'),
      pair('venue-away', 'surface-soft', 'Deel van een balk (Uit) op een zacht vlak', 'grafisch'),
      pair('venue-away', 'surface-warm', 'Deel van een balk (Uit) op een warm vlak', 'grafisch'),
      pair(
        'chart-unknown',
        'surface-soft',
        'Lijn en vraagteken van een wedstrijd zonder opstelling op een zacht vlak',
        'grafisch',
      ),
    ],
    text: false,
  },
  {
    description: 'Randen van vlakken en lijnen tussen rijen zijn versiering; daarvoor geldt geen eis.',
    label: 'Randen',
    pairs: [
      pair('border-surface', 'surface', 'Rand op een vlak', 'decoratief'),
      pair('border-surface', 'page', 'Rand van een vlak op de pagina', 'decoratief'),
      pair('border-surface-strong', 'surface-strong', 'Sterke rand op een sterk vlak', 'decoratief'),
      pair('border-surface-soft', 'surface-soft', 'Zachte rand op een zacht vlak', 'decoratief'),
      pair('border-surface-warm', 'surface-warm', 'Warme rand op een warm vlak', 'decoratief'),
      pair('line-darker-surface', 'surface', 'Donkerder lijn op het vlak', 'decoratief'),
      pair('line-darker-surface-strong', 'surface-strong', 'Donkerder lijn op het sterk vlak', 'decoratief'),
      pair('line-darker-surface-soft', 'surface-soft', 'Donkerder lijn op het zacht vlak', 'decoratief'),
      pair('line-darker-surface-warm', 'surface-warm', 'Donkerder lijn op het warm vlak', 'decoratief'),
      pair('border-shortcuts', 'shortcuts', 'Lijn onder de balk Op deze pagina', 'decoratief'),
      // The fill of a pressed or focused link against its bar: a quiet step of 1,25 to 1,35:1.
      pair('background-header', 'header-pressed', 'Vulling in het hoofdmenu tegen de header', 'decoratief', 'header'),
      pair('background-submenu', 'submenu-pressed', 'Vulling tegen de balk met subpagina’s', 'decoratief', 'submenu'),
      pair('background-surface-strong', 'submenu-light-pressed', 'Vulling tegen de lichte balk', 'decoratief'),
      pair('background-shortcuts', 'shortcuts-pressed', 'Vulling tegen de balk Op deze pagina', 'decoratief'),
      pair('background-footer', 'footer-pressed', 'Vulling tegen de footer', 'decoratief', 'footer'),
      pair('border-group', 'page', 'Lijn boven de kop van een groep kaarten', 'decoratief'),
      pair('border-default', 'surface', 'Lijn op een vlak', 'decoratief'),
      pair('border-default', 'page', 'Lijn op de pagina', 'decoratief'),
      pair('chart-baseline', 'surface-soft', 'Grondlijn onder een wedstrijd die hij niet speelde', 'decoratief'),
    ],
    text: false,
  },
]
