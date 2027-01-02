import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { Text } from '../text/Text'
import { SplitBar } from './SplitBar'

const meta = preview.meta({
  argTypes: {
    numbers: { description: 'Of elk deel zijn getal toont. De balk is dan dikker, in de volle kleur van elke toon.' },
    parts: {
      description:
        'De delen in de volgorde van de balk, elk met een aantal en een toon, en eventueel een letter en een tekst die het deel toont in plaats van zijn aantal. Een deel van 0 valt weg.',
    },
    showEmpty: {
      description:
        'Houdt een deel van 0 in de balk, als lege balk met een rand in de kleur van de toon en zijn getal erin. Zijn alle delen 0, dan zijn ze even lang. Alleen met getallen.',
    },
  },
  component: SplitBar,
  parameters: {
    docs: {
      description: {
        component: [
          'Een balk in delen naast elkaar, elk zo lang als zijn aantal: de uitslagen van een speler of tegen een club, in de kleuren van winst, gelijk en verlies, of hoe een speler zijn wedstrijden speelde, in één blauw van de meeste naar de minste speeltijd en rood voor weggestuurd.',
          'Kies de balk met getallen als de lezer de aantallen in één blik moet zien; elk deel is dan minstens zo breed als zijn getal, dus de verhouding klopt niet altijd precies.',
          'Voor de twee clubs van een wedstrijd zijn er de tonen `ours` (sc Heerenveen, blauw) en `theirs` (de tegenstander, grijs), met `showEmpty` zodat een 0 zichtbaar blijft.',
          'Onze wedstrijden thuis, op neutraal terrein en uit zijn `ours` (blauw), `neutral` (grijs) en `away` (zand).',
          'Geef de delen van een balk met winst, gelijk en verlies een letter (`W`, `G`, `V`; bij doelpunten `V` en `T`), zodat ze ook zonder kleur uit elkaar te houden zijn. De legenda heeft dan dezelfde letters.',
          'Zonder getallen en letters is de balk een rustige versiering naast tekst die de aantallen al noemt.',
          'De balk en de legenda (`SplitBar.Legend`) zijn versiering en een kleur is nooit het enige teken: zet de aantallen ook in een zin bij de balk.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/SplitBar',
})

export const Default = meta.story({
  args: {
    numbers: true,
    parts: [
      { count: 52, label: 'gewonnen', letter: 'W', tone: 'positive' },
      { count: 23, label: 'gelijk', letter: 'G', tone: 'neutral' },
      { count: 25, label: 'verloren', letter: 'V', tone: 'negative' },
    ],
  },
  name: 'Uitslagen, met getallen',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="uitslag-een" surface="soft">
        <Heading id="uitslag-een" level={2}>
          Uitslagen met hem in het veld
        </Heading>
        <SplitBar {...args} />
        <SplitBar.Legend parts={args.parts as Parameters<typeof SplitBar.Legend>[0]['parts']} />
        <Text>52 gewonnen, 23 gelijk en 25 verloren.</Text>
      </Card>
    </div>
  ),
})

const played = [
  { count: 71, label: 'De hele wedstrijd', tone: 'whole' },
  { count: 18, label: 'Gewisseld', tone: 'substituted' },
  { count: 9, label: 'Ingevallen', tone: 'came-on' },
  { count: 2, label: 'Weggestuurd', tone: 'sent-off' },
  { count: 11, label: 'Op de bank', tone: 'theirs' },
] as const

export const HowHePlayed = meta.story({
  args: { numbers: true, parts: played },
  name: 'Basis of bank, met legenda',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="speelde-een" surface="soft">
        <Heading id="speelde-een" level={2}>
          Basis of bank
        </Heading>
        <SplitBar {...args} />
        <SplitBar.Legend parts={played} />
        <Text className="hf-visually-hidden">
          De hele wedstrijd 71, gewisseld 18, ingevallen 9, weggestuurd 2, op de bank 11.
        </Text>
      </Card>
    </div>
  ),
})

export const LettersOnly = meta.story({
  args: {
    numbers: false,
    parts: [
      { count: 114, letter: 'W', tone: 'positive' },
      { count: 61, letter: 'G', tone: 'neutral' },
      { count: 82, letter: 'V', tone: 'negative' },
    ],
  },
  name: 'Met alleen letters',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="voorspeld-een">
        <Heading id="voorspeld-een" level={2}>
          Wat de fans voorspelden
        </Heading>
        <SplitBar {...args} />
        <Text>Winst 114 · Gelijk 61 · Verlies 82</Text>
      </Card>
    </div>
  ),
})

export const WithoutNumbers = meta.story({
  args: {
    numbers: false,
    parts: [
      { count: 31, tone: 'ours' },
      { count: 19, tone: 'theirs' },
    ],
  },
  name: 'Zonder getallen',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="ruimte-een">
        <Heading id="ruimte-een" level={2}>
          Ruimte
        </Heading>
        <SplitBar {...args} />
        <Text>31 van 50 gigabyte in gebruik.</Text>
      </Card>
    </div>
  ),
})

export const WithEmptyPart = meta.story({
  args: {
    numbers: true,
    parts: [
      { count: 4, tone: 'ours' },
      { count: 0, tone: 'theirs' },
    ],
    showEmpty: true,
  },
  name: 'Met een deel van 0',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="leeg-een" surface="soft">
        <Heading id="leeg-een" level={2}>
          Hoekschoppen
        </Heading>
        <SplitBar {...args} />
        <Text>sc Heerenveen 4, Testdorp FC 0.</Text>
      </Card>
    </div>
  ),
})
