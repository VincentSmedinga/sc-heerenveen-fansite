import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { SplitBar } from '../split-bar/SplitBar'
import { Text } from '../text/Text'
import { MatchBars, type MatchBarsPlace, type MatchBarsRow } from './MatchBars'

/*
 * A made-up season from a string, a letter per match: H the whole match, G substituted, I
 * came on, W sent off, N not played and X no line-up. The minute of a change comes from its
 * place, so the bars differ in height.
 */
const season = (matches: string): MatchBarsPlace[] =>
  [...matches].map((letter, at) => {
    const minute = 55 + ((at * 13) % 35)

    switch (letter) {
      case 'G':
        return { height: minute / 90, tone: 'substituted' }
      case 'I':
        return { height: (90 - minute) / 90, tone: 'came-on' }
      case 'N':
        return 'not-played'
      case 'W':
        return { height: (minute - 20) / 90, tone: 'sent-off' }
      case 'X':
        return 'no-line-up'
      default:
        return { height: 1, tone: 'whole' }
    }
  })

const career: MatchBarsRow[] = [
  { label: '2002/03', places: season('XXXXXXXXXXXXXXXXXXXXXXXXXIXXXXXXXX') },
  { label: '2003/04', places: season('NNINNIINGNINNHHNIHHGHNNHHHHGHHHGHH') },
  { label: '2004/05', places: season('HHHGHHHHHGHHIHHHHHGHHHHWNNHHHHGHHH') },
  { label: '2005/06', places: season('HHGHHHHNNNNNNNNNIIHGHHHHHGHHHHHHHH') },
  { label: '2006/07', places: season('HHHXXHGHHXHHXXHHHHGXHHHXXXHHIHXXHH') },
  { label: '2007/08', text: 'geen opstellingen' },
  { label: '2026/27', places: season('NNIHNIHHGHNIN') },
]

const meta = preview.meta({
  argTypes: {
    places: {
      description:
        'Hoeveel plaatsen elke rij heeft, zodat de plaatsen van alle rijen even breed zijn en onder elkaar staan. Een kortere rij laat de rest leeg.',
    },
    rows: {
      description:
        'De rijen, elk met een label en de plaatsen of een tekst. Een plaats is gespeeld (een hoogte van 0 tot 1, of `null` als we de minuten niet kennen, en een toon), `not-played` of `no-line-up`.',
    },
  },
  component: MatchBars,
  parameters: {
    docs: {
      description: {
        component: [
          'Rijen van smalle balkjes, een rij per seizoen en een plaats per wedstrijd, zodat je een loopbaan in één blik ziet: wanneer een speler vaste basisspeler was, invaller of er niet bij.',
          'Een balkje staat op de grond, zo hoog als zijn minuten, in de kleur van hoe hij speelde, zoals in de `SplitBar`; een lege plaats is alleen de grondlijn, en wedstrijden zonder opstelling na elkaar zijn samen één grijze lijn met een klein vraagteken erboven, als er ruimte is.',
          'Kies het onder een `SplitBar` met de aantallen, als het verloop over de wedstrijden telt; voor één reeks getallen met een as is er de `BarChart`.',
          'De balkjes en de legenda (`MatchBars.Legend`) zijn versiering: zet de aantallen ook in een zin, die verborgen mag zijn als de `SplitBar` ze toont, en per rij in een verborgen zin voor een schermlezer.',
          'Eén legenda kan voor de `SplitBar` en de rijen samen dienen, met "Op de bank" voor een grijs deel van de balk.',
          'Met een `href` is het label van een rij een link, die je met het toetsenbord bereikt.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/MatchBars',
})

export const Default = meta.story({
  args: { places: 34, rows: career },
  name: 'Een loopbaan, met de bank',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="loopbaan-een" surface="soft">
        <Heading id="loopbaan-een" level={2}>
          Basis of bank
        </Heading>
        <SplitBar
          numbers
          parts={[
            { count: 84, tone: 'whole' },
            { count: 14, tone: 'substituted' },
            { count: 12, tone: 'came-on' },
            { count: 1, tone: 'sent-off' },
            { count: 11, tone: 'theirs' },
          ]}
        />
        <Text className="hf-visually-hidden">
          De hele wedstrijd 84, gewisseld 14, ingevallen 12, weggestuurd 1, op de bank 11.
        </Text>
        <MatchBars.Legend
          parts={[
            { label: 'De hele wedstrijd', place: 'whole' },
            { label: 'Gewisseld', place: 'substituted' },
            { label: 'Ingevallen', place: 'came-on' },
            { label: 'Weggestuurd', place: 'sent-off' },
            { label: 'Op de bank', place: 'bench' },
            { label: 'Niet gespeeld', place: 'not-played' },
            { label: 'Geen opstelling', place: 'no-line-up' },
          ]}
        />
        <MatchBars {...args} />
      </Card>
    </div>
  ),
})

export const MinutesUnknown = meta.story({
  args: {
    places: 4,
    rows: [
      {
        label: '2005/06',
        places: [
          { height: 1, tone: 'whole' },
          { height: null, tone: 'came-on' },
          { height: null, tone: 'sent-off' },
          { height: 0.3, tone: 'substituted' },
        ],
      },
    ],
  },
  name: 'Minuten onbekend: een vraagteken',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="onbekend-een" surface="soft">
        <Heading id="onbekend-een" level={2}>
          Basis of bank
        </Heading>
        <MatchBars.Legend parts={[{ label: 'Minuten onbekend', place: 'unknown' }]} />
        <MatchBars {...args} />
      </Card>
    </div>
  ),
})

export const Linked = meta.story({
  args: {
    places: 34,
    rows: career.map((row) => ({ ...row, href: `#${row.label}`, linkPrefix: 'Speeltijd van' })),
  },
  name: 'Seizoenen als link',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="links-een" surface="soft">
        <Heading id="links-een" level={2}>
          Basis of bank
        </Heading>
        <MatchBars {...args} />
      </Card>
    </div>
  ),
})

export const FewPlaces = meta.story({
  args: {
    places: 12,
    rows: [
      { label: '2003/04', places: season('NIH') },
      { label: '2004/05', places: season('HHGHH') },
      { label: '2006/07', places: season('HXH') },
    ],
  },
  name: 'Weinig plaatsen (Beker)',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="beker-een" surface="soft">
        <Heading id="beker-een" level={2}>
          Wedstrijden in de beker
        </Heading>
        <MatchBars {...args} />
        <MatchBars.Legend
          parts={[
            { label: 'De hele wedstrijd', place: 'whole' },
            { label: 'Gewisseld', place: 'substituted' },
            { label: 'Ingevallen', place: 'came-on' },
            { label: 'Niet gespeeld', place: 'not-played' },
            { label: 'Geen opstelling', place: 'no-line-up' },
          ]}
        />
        <Text>In 7 van zijn 9 wedstrijden in de beker speelde hij de hele wedstrijd.</Text>
      </Card>
    </div>
  ),
})
