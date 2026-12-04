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
      description: 'De delen in de volgorde van de balk, elk met een aantal en een toon. Een deel van 0 valt weg.',
    },
  },
  component: SplitBar,
  parameters: {
    docs: {
      description: {
        component: [
          'Een balk in delen naast elkaar, elk zo lang als zijn aantal: de uitslagen van een speler of tegen een club, in de kleuren van winst, gelijk en verlies, of hoe een speler zijn wedstrijden speelde, in één blauw van de meeste naar de minste speeltijd en het rood van een rode kaart voor weggestuurd.',
          'Kies de balk met getallen als de lezer de aantallen in één blik moet zien; elk deel is dan minstens zo breed als zijn getal, dus de verhouding klopt niet altijd precies.',
          'Zonder getallen is de balk een rustige versiering naast tekst die de aantallen al noemt.',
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
      { count: 52, tone: 'positive' },
      { count: 23, tone: 'neutral' },
      { count: 25, tone: 'negative' },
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
] as const

export const HowHePlayed = meta.story({
  args: { numbers: true, parts: played },
  name: 'Hoe hij speelde, met legenda',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="speelde-een" surface="soft">
        <Heading id="speelde-een" level={2}>
          Hoe hij speelde
        </Heading>
        <SplitBar {...args} />
        <SplitBar.Legend parts={played} />
        <Text>
          In 71 van zijn 100 wedstrijden speelde hij de hele wedstrijd. 18 keer werd hij gewisseld, 9 keer viel hij in
          en 2 keer werd hij weggestuurd.
        </Text>
      </Card>
    </div>
  ),
})

export const WithoutNumbers = meta.story({
  args: {
    numbers: false,
    parts: [
      { count: 114, tone: 'positive' },
      { count: 61, tone: 'neutral' },
      { count: 82, tone: 'negative' },
    ],
  },
  name: 'Zonder getallen',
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
