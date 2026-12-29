import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { Time } from '../time/Time'
import { MatchHeader, type MatchHeaderProps } from './MatchHeader'

const meta = preview.meta({
  argTypes: {
    goalsAgainst: { description: 'De doelpunten van de tegenstander, ook bij een uitwedstrijd.' },
    goalsFor: { description: 'De doelpunten van sc Heerenveen.' },
    home: { description: 'Of sc Heerenveen thuis speelt. De thuisclub staat vooraan.' },
    meta: { description: 'De regel boven de uitslag met de dag, de competitie en de ronde.' },
    opponentHref: {
      description: 'De pagina van de club. De naam van de tegenstander is dan een link; die van sc Heerenveen niet.',
    },
    phase: {
      description:
        '`live` voor een wedstrijd die wordt gespeeld, `upcoming` voor een wedstrijd die nog niet begonnen is. Laat het weg voor een wedstrijd die is gespeeld.',
    },
    scorersAgainst: { description: 'De doelpuntenmakers van de tegenstander, onder zijn naam.' },
    scorersFor: { description: 'De doelpuntenmakers van sc Heerenveen, onder onze naam.' },
  },
  component: MatchHeader,
  decorators: [
    (Story) => (
      <Card aria-labelledby="kop-van-de-wedstrijd">
        <Heading className="hf-visually-hidden" id="kop-van-de-wedstrijd" level={1}>
          sc Heerenveen – Testdorp FC
        </Heading>
        <Story />
      </Card>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'De kop van de pagina van een wedstrijd: de twee clubs met de uitslag, de uitkomst in een pil en onder elke club zijn doelpuntenmakers.',
          'Met `meta` staat boven de uitslag een kleine regel met de dag, de competitie en de ronde. De lijst met feiten is optioneel.',
          'Heeft de tegenstander een eigen pagina, geef dan `opponentHref`: zijn naam is dan een link daarheen.',
          'Kies hem alleen voor de pagina van één wedstrijd; een regel in een lijst is een `Match`. Na een verlenging of strafschoppen staat dat in woorden onder de uitslag, een wedstrijd die nog wordt gespeeld zegt "Live" (`phase`), en een wedstrijd die nog niet begon heeft streepjes in plaats van een stand.',
          'De uitslag heeft de kleur van de uitkomst voor sc Heerenveen, en het woord in de pil is het teken: een schermlezer hoort "6 tegen 0". De `h1` van de pagina hoort er niet bij.',
          'De ruststand is een feit en geen tweede uitslag: hij staat als "Ruststand" in de lijst met feiten, met de thuisclub vooraan, en ontbreekt als niemand hem kent.',
          'Hij is gebouwd uit `DescriptionList` voor de feiten en de uitkomst die ook `Match` gebruikt.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/MatchHeader',
})

// Made-up club, players, stadium and referee, like the data of the seed.
const facts: MatchHeaderProps['facts'] = [
  { label: 'Competitie', value: 'Eredivisie' },
  { label: 'Ronde', value: 'Speelronde 12' },
  { label: 'Datum', value: <Time dateTime="2026-11-14">za 14 nov 2026</Time> },
  { label: 'Stadion', value: 'Stadion Proeflaan' },
  { label: 'Toeschouwers', value: '21.022' },
  { label: 'Scheidsrechter', value: 'Pieter Maquette' },
]

// A match that isn't over yet has its kick-off instead of the day of a match that was played.
const factsWithKickoff: MatchHeaderProps['facts'] = facts.map((fact) =>
  fact.label === 'Datum'
    ? { label: 'Datum', value: <Time dateTime="2026-11-14T17:45:00Z">za 14 nov 18:45</Time> }
    : fact,
)

export const Default = meta.story({
  args: {
    facts,
    goalsAgainst: 1,
    goalsFor: 3,
    home: true,
    opponent: 'Testdorp FC',
    scorersAgainst: [{ minute: 80, player: 'Daan Dummydijk' }],
    scorersFor: [
      { minute: 12, player: 'Hidde Hoekstra' },
      { minute: 58, penalty: true, player: 'Wiebe Wiersma' },
      { minute: 90, player: 'Maximiliaan van der Voorbeeldstraat-Proefmans', stoppageMinutes: 2 },
    ],
  },
  name: 'Een wedstrijd van 90 minuten',
})

// The opponent has a page of its own, so its name is a link.
export const OpponentWithPage = meta.story({
  args: {
    ...Default.input.args,
    opponentHref: '/tegenstanders/testdorp-fc',
  },
  name: 'De tegenstander met een eigen pagina',
})

// What the head looks like without facts: the line above the result says the day and the
// competition.
export const WithLine = meta.story({
  args: {
    goalsAgainst: 0,
    goalsFor: 3,
    home: true,
    meta: (
      <>
        <Time dateTime="2026-12-12">za 12 dec 2026</Time> · Eredivisie, speelronde 16
      </>
    ),
    opponent: 'Testdorp FC',
    scorersFor: [
      { minute: 56, player: 'Hidde Hoekstra' },
      { minute: 77, player: 'Wiebe Wiersma' },
      { minute: 88, penalty: true, player: 'Daan Dummydijk' },
    ],
  },
  name: 'Met de regel en zonder feiten',
})

// A match that is still to be played has the time of the kick-off in the line.
export const WithLineBeforeKickoff = meta.story({
  args: {
    goalsAgainst: 0,
    goalsFor: 0,
    home: true,
    meta: (
      <>
        <Time dateTime="2027-01-09T20:00:00Z">za 9 jan 2027</Time> · Eredivisie, speelronde 18 · 21:00
      </>
    ),
    opponent: 'Testdorp FC',
    phase: 'upcoming',
  },
  name: 'Een wedstrijd die nog komt, zonder feiten',
})

// The score at half-time is a fact like the stadium, not a second score: written home first,
// and left out when nobody knows it (as in the story above).
export const WithHalfTimeScore = meta.story({
  args: {
    ...Default.input.args,
    facts: [...facts.slice(0, 3), { label: 'Ruststand', value: '2–0' }, ...facts.slice(3)],
  },
  name: 'Met de ruststand',
})

const scorersWithPages = {
  facts,
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  opponent: 'Testdorp FC',
  scorersAgainst: [{ minute: 80, player: 'Daan Dummydijk' }],
  scorersFor: [
    { href: '#hoekstra', minute: 12, player: 'Hidde Hoekstra' },
    { href: '#wiersma', minute: 58, penalty: true, player: 'Wiebe Wiersma' },
  ],
}

export const ScorersWithPages = meta.story({
  args: scorersWithPages,
  name: 'Doelpuntenmakers met een pagina zijn een link',
  parameters: {
    docs: {
      description: {
        story:
          'Een speler met een pagina heeft `href`, ook een speler van de tegenstander: zijn naam is een link, de minuut en het merkje staan erbuiten. Wie geen pagina heeft, blijft gewone tekst.',
      },
    },
  },
})

export const AfterExtraTime = meta.story({
  args: {
    afterNinetyAgainst: 1,
    afterNinetyFor: 1,
    extraTime: true,
    facts: [
      { label: 'Competitie', value: 'KNVB Beker' },
      { label: 'Ronde', value: 'Achtste finale' },
      { label: 'Stadion', value: 'Stadion Proeflaan' },
    ],
    goalsAgainst: 1,
    goalsFor: 2,
    home: true,
    opponent: 'Oefenstad FC',
    scorersAgainst: [{ minute: 33, player: 'Otto Oefenhoek' }],
    scorersFor: [
      { minute: 60, player: 'Hidde Hoekstra' },
      { minute: 105, player: 'Douwe van Demo' },
    ],
  },
  name: 'Na verlenging',
})

export const AfterPenalties = meta.story({
  args: {
    afterNinetyAgainst: 1,
    afterNinetyFor: 1,
    extraTime: true,
    facts: [
      { label: 'Competitie', value: 'KNVB Beker' },
      { label: 'Ronde', value: 'Halve finale' },
      { label: 'Stadion', value: 'Stadion Proeflaan' },
    ],
    goalsAgainst: 1,
    goalsFor: 1,
    home: true,
    opponent: 'Oefenstad FC',
    penaltiesAgainst: 4,
    penaltiesFor: 5,
    scorersAgainst: [{ minute: 33, player: 'Otto Oefenhoek' }],
    scorersFor: [{ minute: 76, player: 'Hidde Hoekstra' }],
  },
  name: 'Na strafschoppen',
})

export const OwnGoalAway = meta.story({
  args: {
    facts: [
      { label: 'Competitie', value: 'Eredivisie' },
      { label: 'Ronde', value: 'Speelronde 2' },
    ],
    goalsAgainst: 2,
    goalsFor: 0,
    home: false,
    opponent: 'Voorbeeld United',
    scorersAgainst: [
      { minute: 24, player: 'Daan Dummydijk' },
      { minute: 39, ownGoal: true, player: 'Demostad' },
    ],
  },
  name: 'Uit, met een eigen doelpunt',
})

export const ScorerWithoutMinute = meta.story({
  args: {
    facts: [
      { label: 'Competitie', value: 'Eredivisie' },
      { label: 'Ronde', value: 'Speelronde 12' },
    ],
    goalsAgainst: 1,
    goalsFor: 2,
    home: true,
    opponent: 'Voorbeeld United',
    scorersAgainst: [{ minute: null, player: 'Daan Dummydijk' }],
    scorersFor: [
      { minute: 12, player: 'Douwe van Demo' },
      { minute: null, player: 'Monster' },
    ],
  },
  name: 'Een doelpunt zonder minuut: de naam staat zonder minuut',
})

export const Live = meta.story({
  args: {
    facts: factsWithKickoff,
    goalsAgainst: 0,
    goalsFor: 1,
    home: true,
    opponent: 'Testdorp FC',
    phase: 'live',
    scorersFor: [{ minute: 23, player: 'Hidde Hoekstra' }],
  },
  name: 'Live: de stand tot nu toe, met "Live" in de pil',
})

export const NotStarted = meta.story({
  args: {
    facts: factsWithKickoff,
    goalsAgainst: 0,
    goalsFor: 0,
    home: true,
    opponent: 'Testdorp FC',
    phase: 'upcoming',
  },
  name: 'Nog niet begonnen: streepjes en de aftrap bij de feiten',
})

export const Preview = meta.story({
  args: {
    facts: factsWithKickoff,
    goalsAgainst: 0,
    goalsFor: 0,
    home: false,
    opponent: 'Testdorp FC',
    phase: 'upcoming',
    pill: 'Voorbeschouwing',
  },
  name: 'Voorbeschouwing: dezelfde streepjes, met "Voorbeschouwing" in de pil',
})

export const PreviewWithReferee = meta.story({
  args: {
    facts: [
      { label: 'Competitie', value: 'Eredivisie' },
      { label: 'Ronde', value: 'Speelronde 13' },
      { label: 'Datum', value: <Time dateTime="2026-11-21T19:00:00Z">za 21 nov 20:00</Time> },
      { label: 'Stadion', value: 'Stadion Proeflaan' },
      { label: 'Scheidsrechter', value: 'Pieter Maquette' },
    ],
    goalsAgainst: 0,
    goalsFor: 0,
    home: false,
    opponent: 'Testdorp FC',
    phase: 'upcoming',
    pill: 'Voorbeschouwing',
  },
  name: 'Voorbeschouwing met de scheidsrechter na het stadion',
})

export const PreviewNarrow = meta.story({
  args: Preview.input.args,
  name: 'Voorbeschouwing op een smalle plek',
  parameters: {
    docs: {
      description: {
        story:
          'Zoals bij grote letters op een telefoon: de kop blijft binnen de kaart, en een woord dat langer is dan de regel, zoals "Voorbeschouwing", breekt binnen de pil af.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expectInside(canvasElement.querySelector('[data-room]') ?? canvasElement)
  },
  render: (args) => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <MatchHeader {...args} />
    </div>
  ),
})
