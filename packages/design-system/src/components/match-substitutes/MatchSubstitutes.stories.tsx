import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { type MatchBenchPlayer, type MatchSubstitute, MatchSubstitutes } from './MatchSubstitutes'

const meta = preview.meta({
  argTypes: {
    bench: {
      description:
        'De spelers die op de bank bleven, met rugnummer en naam, in de volgorde waarin ze staan. Ze volgen in dezelfde lijst op wie erin kwam.',
    },
    benchUnknown: {
      description:
        'Of we niet weten wie op de bank bleef. Dan staat onder de wissels "Wie op de bank bleef, weten we niet."',
    },
    extraTime: { description: 'Of de wedstrijd in verlenging ging. De ringen lopen dan tot 120 minuten.' },
    headingLevel: { description: 'Het niveau van de kop "Wissels <team>" in de opbouw van de pagina.' },
    ours: { description: 'Of het team sc Heerenveen is: het vlak is dan gevuld, bij de tegenstander open.' },
    substitutes: {
      description:
        'De spelers die erin kwamen, met de minuut, voor wie, de minuten die ze speelden, hun doelpunten en hun kaarten.',
    },
    team: { description: 'De naam van het team, in de kop.' },
  },
  component: MatchSubstitutes,
  decorators: [
    (Story) => (
      <Card>
        <Story />
      </Card>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'De wissels van één team: wie erin kwam, met zijn doelpunten en kaarten achter zijn naam, en onder de naam in welke minuut en voor wie.',
          'Elke speler heeft een stip met het rugnummer en een boog die begint bij de minuut van invallen, of bij de rust na een wissel in de rust, zoals op het veld. In dezelfde lijst volgen, als we het weten, de spelers die op de bank bleven, met alleen rugnummer en naam: ze speelden niet. Een team waarvan we de bank niet kennen, zegt niet dat de bank leeg was.',
          'Zet twee teams in `MatchSubstitutes.Group`: ze staan naast elkaar waar daar ruimte voor is, en anders onder elkaar, in de volgorde die je geeft. Zet de thuisclub eerst.',
          'Hij is gebouwd uit `PitchPlayer`, `PlayerDisc`, `MatchIcon`, `PlayerName` en `Heading`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/MatchSubstitutes',
})

const name = (surname: string, givenName?: string) => ({ givenName, surname })

// Made-up players and a made-up club, like the data of the seed.
const ours: MatchSubstitute[] = [
  {
    minute: 62,
    minutesPlayed: 28,
    name: name('Nepper', 'Gerrit'),
    playerOut: name('Idzenga', 'Thijs'),
    shirtNumber: 14,
  },
  {
    goals: [{ minute: 85 }],
    minute: 70,
    minutesPlayed: 20,
    name: name('Maquette', 'Wim'),
    playerOut: name('Voorbeeld', 'Jelle'),
    shirtNumber: 15,
  },
  { minute: 82, minutesPlayed: 8, name: name('Proefveld', 'Ties'), playerOut: name('Schijn', 'Luuk'), shirtNumber: 16 },
]

const benchOurs: MatchBenchPlayer[] = [
  { name: { ...name('Voorbeeld', 'Jelle'), href: '#voorbeeld' }, shirtNumber: 1 },
  { name: name('Schijn', 'Luuk'), shirtNumber: 18 },
  { name: name('Maquette', 'Wim'), shirtNumber: 22 },
]

const benchTheirs: MatchBenchPlayer[] = [
  { name: name('Consectetur', 'Teun'), shirtNumber: 12 },
  { name: name('Sit', 'Dylan'), shirtNumber: 30 },
]

const theirs: MatchSubstitute[] = [
  {
    minute: 55,
    minutesPlayed: 35,
    name: name('Dummy', 'Wim'),
    playerOut: name('Consectetur', 'Teun'),
    shirtNumber: 14,
  },
  { minute: 68, minutesPlayed: 22, name: name('Lorem', 'Yannick'), playerOut: name('Sit', 'Dylan'), shirtNumber: 15 },
]

export const Default = meta.story({
  args: {
    extraTime: false,
    headingLevel: 3,
    ours: true,
    substitutes: ours,
    team: 'sc Heerenveen',
  },
  name: 'Een team met drie wissels',
})

export const WithoutSubstitutes = meta.story({
  args: { headingLevel: 3, ours: false, substitutes: [], team: 'Testdorp FC' },
  name: 'Een team zonder wissels',
})

export const BenchUnknown = meta.story({
  args: { benchUnknown: true, headingLevel: 3, ours: true, substitutes: ours, team: 'sc Heerenveen' },
  name: 'We weten niet wie op de bank bleef',
})

export const WithGoal = meta.story({
  args: {
    headingLevel: 3,
    ours: true,
    substitutes: [
      {
        goals: [{ minute: 74 }, { minute: 88, ownGoal: true }],
        minute: 60,
        minutesPlayed: 30,
        name: name('Maquette', 'Wim'),
        playerOut: name('Voorbeeld', 'Jelle'),
        shirtNumber: 15,
      },
    ],
    team: 'sc Heerenveen',
  },
  name: 'Een wissel met een doelpunt',
})

export const WithoutMinute = meta.story({
  args: {
    headingLevel: 3,
    ours: true,
    substitutes: [
      {
        minute: null,
        minutesPlayed: null,
        name: name('Maquette', 'Wim'),
        playerOut: name('Voorbeeld', 'Jelle'),
        shirtNumber: 15,
      },
    ],
    team: 'sc Heerenveen',
  },
  name: 'Een wissel zonder minuut: geen minuut en geen ring',
})

export const WithoutShirtNumber = meta.story({
  args: {
    headingLevel: 3,
    ours: true,
    substitutes: ours.map((substitute) => ({ ...substitute, shirtNumber: null })),
    team: 'sc Heerenveen',
  },
  name: 'Wissels zonder rugnummer: de schijf blijft leeg',
})

export const AddedTime = meta.story({
  args: {
    headingLevel: 3,
    ours: true,
    substitutes: [
      {
        minute: 45,
        minutesPlayed: 46,
        name: name('Nepper', 'Gerrit'),
        playerOut: name('Idzenga', 'Thijs'),
        shirtNumber: 14,
        stoppageMinutes: 2,
      },
      {
        minute: 90,
        minutesPlayed: 4,
        name: name('Proefveld', 'Ties'),
        playerOut: name('Schijn', 'Luuk'),
        shirtNumber: 16,
        stoppageMinutes: 2,
      },
    ],
    team: 'sc Heerenveen',
  },
  name: 'Een wissel in de blessuretijd',
})

export const WithPages = meta.story({
  args: {
    headingLevel: 3,
    ours: true,
    substitutes: [
      {
        minute: 62,
        minutesPlayed: 28,
        name: { ...name('Nepper', 'Gerrit'), href: '#nepper' },
        playerOut: name('Idzenga', 'Thijs'),
        shirtNumber: 14,
      },
      {
        minute: 75,
        minutesPlayed: 15,
        name: name('Kuipers', 'Sven'),
        playerOut: name('Dijkstra', 'Lars'),
        shirtNumber: 17,
      },
    ],
    team: 'sc Heerenveen',
  },
  name: 'Een wissel met een pagina is een link',
  parameters: {
    docs: {
      description: {
        story:
          'Een wissel met een pagina heeft `href` in zijn naam: de naam is een link. De ander blijft gewone tekst.',
      },
    },
  },
})

export const BothTeams = meta.story({
  args: { headingLevel: 3, ours: true, substitutes: ours, team: 'sc Heerenveen' },
  name: 'De twee teams naast elkaar',
  render: (args) => (
    <MatchSubstitutes.Group>
      <MatchSubstitutes {...args} />
      <MatchSubstitutes {...args} ours={false} substitutes={theirs} team="Testdorp FC" />
    </MatchSubstitutes.Group>
  ),
})

export const OneTeamInGroup = meta.story({
  args: { headingLevel: 3, ours: true, substitutes: ours, team: 'sc Heerenveen' },
  name: 'Eén team in de groep',
  parameters: {
    docs: {
      description: {
        story:
          'Kennen we alleen onze eigen wissels, dan staat er één team in de groep. Dat team krijgt de volle breedte.',
      },
    },
  },
  render: (args) => (
    <MatchSubstitutes.Group>
      <MatchSubstitutes {...args} />
    </MatchSubstitutes.Group>
  ),
})

export const OpponentLightColour = meta.story({
  args: { colour: '#ffd500', headingLevel: 3, ours: false, substitutes: theirs, team: 'Testdorp FC' },
  name: 'Een tegenstander met een lichte clubkleur',
})

export const OpponentDarkColour = meta.story({
  args: { colour: '#111111', headingLevel: 3, ours: false, substitutes: theirs, team: 'Testdorp FC' },
  name: 'Een tegenstander met een donkere clubkleur',
})

export const CardsAndPenalty = meta.story({
  args: {
    headingLevel: 3,
    ours: true,
    substitutes: [
      {
        cards: [
          { kind: 'yellow-card', minute: 71 },
          { kind: 'yellow-red-card', minute: 88 },
        ],
        goals: [{ minute: 75, penalty: true }],
        minute: 60,
        minutesPlayed: 28,
        name: name('Maquette', 'Wim'),
        playerOut: name('Voorbeeld', 'Jelle'),
        shirtNumber: 15,
      },
    ],
    team: 'sc Heerenveen',
  },
  name: 'Een wissel met kaarten en een strafschop',
})

export const GoalWithoutMinute = meta.story({
  args: {
    headingLevel: 3,
    ours: true,
    substitutes: [
      {
        goals: [{ minute: null }],
        minute: 60,
        minutesPlayed: 30,
        name: name('Maquette', 'Wim'),
        playerOut: name('Voorbeeld', 'Jelle'),
        shirtNumber: 15,
      },
    ],
    team: 'sc Heerenveen',
  },
  name: 'Een doelpunt zonder minuut: alleen het pictogram',
})

export const ThreeGoals = meta.story({
  args: {
    headingLevel: 3,
    ours: true,
    substitutes: [
      {
        goals: [{ minute: 61 }, { minute: 84 }, { minute: 90, stoppageMinutes: 3 }],
        minute: 46,
        minutesFrom: 45,
        minutesPlayed: 45,
        name: name('Kuipers', 'Sven'),
        playerOut: name('Dijkstra', 'Lars'),
        shirtNumber: 21,
        stoppageMinutes: 0,
      },
    ],
    team: 'sc Heerenveen',
  },
  name: 'Een invaller met drie doelpunten',
})

export const WithBench = meta.story({
  args: { bench: benchOurs, headingLevel: 3, ours: true, substitutes: ours, team: 'sc Heerenveen' },
  name: 'Wissels met de bank die niet inviel',
  parameters: {
    docs: {
      description: {
        story:
          'De spelers die op de bank bleven, staan in de lijst na de wissels, op rugnummer. Een speler met een pagina is een link, zoals een wissel.',
      },
    },
  },
})

export const OnlyBench = meta.story({
  args: { bench: benchOurs, headingLevel: 3, ours: true, substitutes: [], team: 'sc Heerenveen' },
  name: 'Alleen een bank, geen wissels',
})

export const BenchWithoutShirtNumber = meta.story({
  args: {
    bench: [
      { name: name('Voorbeeld', 'Jelle'), shirtNumber: 1 },
      { name: name('Schijn', 'Luuk'), shirtNumber: null },
      { name: name('Maquette', 'Wim'), shirtNumber: null },
    ],
    headingLevel: 3,
    ours: true,
    substitutes: ours,
    team: 'sc Heerenveen',
  },
  name: 'Een bank zonder rugnummers: die spelers staan onderaan',
})

export const BothTeamsWithBench = meta.story({
  args: { bench: benchOurs, headingLevel: 3, ours: true, substitutes: ours, team: 'sc Heerenveen' },
  name: 'De twee teams naast elkaar, met een bank en de kleur van de tegenstander',
  render: (args) => (
    <MatchSubstitutes.Group>
      <MatchSubstitutes {...args} />
      <MatchSubstitutes
        {...args}
        bench={benchTheirs}
        colour="#ffd500"
        ours={false}
        substitutes={theirs}
        team="Testdorp FC"
      />
    </MatchSubstitutes.Group>
  ),
})

export const Uitblinker = meta.story({
  args: {
    headingLevel: 3,
    ours: true,
    substitutes: ours.map((substitute, index) => (index === 1 ? { ...substitute, uitblinker: true } : substitute)),
    team: 'sc Heerenveen',
  },
  name: 'De uitblinker viel in: teken en woord achter zijn naam',
})
