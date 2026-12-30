import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { MatchFigures, type MatchFiguresProps, type MatchFiguresRow } from './MatchFigures'

const meta = preview.meta({
  argTypes: {
    away: {
      description:
        'De club die uit speelt, rechts, met zijn naam en of het sc Heerenveen is (`ours`) of de tegenstander (`theirs`).',
    },
    caption: { description: 'Het bijschrift van de tabel voor een schermlezer: welke cijfers erin staan.' },
    home: { description: 'De club die thuis speelt, links, op dezelfde manier.' },
    neutral: {
      description:
        'Een kant in het midden, zoals onze wedstrijden op neutraal terrein. Elke balk heeft dan drie delen en elke rij een getal `neutral`.',
    },
    rows: {
      description:
        'De rijen in de volgorde waarin ze staan, elk met een label en het getal van elke kant; zonder getal staat er een streepje. `unit` zegt hoe de getallen staan: `count` (heel), `percent`, `decimal` (één decimaal) of `average` (twee decimalen).',
    },
  },
  component: MatchFigures,
  parameters: {
    docs: {
      description: {
        component: [
          'Cijfers van twee kanten naast elkaar, zoals de twee clubs van een wedstrijd of onze wedstrijden thuis en uit: boven de rijen de twee namen, elk met een vlak in zijn kleur, en per cijfer één balk in delen met het getal van elke kant erin. Bij een wedstrijd is sc Heerenveen altijd blauw en de tegenstander altijd grijs, ook uit; bij thuis en uit is thuis blauw en uit zand, met neutraal terrein grijs ertussen als derde kant met een eigen naam.',
          'De getallen staan in hun deel, dus kleur is nooit het enige teken. Een deel van 0 blijft zichtbaar als lege balk met een rand. De balken zijn versiering: een schermlezer krijgt een tabel met de cijfers.',
          'Zet het in een `Card` onder een eigen kop.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/MatchFigures',
})

// Made-up clubs and numbers.
const home: MatchFiguresProps['home'] = { name: 'sc Heerenveen', tone: 'ours' }
const away: MatchFiguresProps['away'] = { name: 'Testdorp FC', tone: 'theirs' }

const expectedGoals: MatchFiguresRow = { away: 0.6, home: 1.8, label: 'Verwachte doelpunten (xG)', unit: 'decimal' }
const rows: MatchFiguresRow[] = [
  expectedGoals,
  { away: 38, home: 62, label: 'Balbezit', unit: 'percent' },
  { away: 7, home: 15, label: 'Schoten' },
  { away: 2, home: 6, label: 'Schoten op doel' },
  { away: 0, home: 3, label: 'Grote kansen' },
  { away: 3, home: 8, label: 'Hoekschoppen' },
  { away: 11, home: 9, label: 'Overtredingen' },
  { away: 2, home: 1, label: 'Buitenspel' },
]

export const Default = meta.story({
  args: { away, home, rows },
  name: 'Alle cijfers',
  render: (args) => (
    <div style={{ maxInlineSize: '26rem' }}>
      <Card aria-labelledby="cijfers-een">
        <Heading id="cijfers-een" level={2}>
          Cijfers
        </Heading>
        <MatchFigures {...args} />
      </Card>
    </div>
  ),
})

export const WithoutExpectedGoals = meta.story({
  args: { away, home, rows: rows.slice(1) },
  name: 'Zonder xG',
  render: Default.input.render,
})

export const WithZero = meta.story({
  args: {
    away,
    home,
    rows: [
      { away: 0, home: 3, label: 'Grote kansen' },
      { away: 0, home: 0, label: 'Buitenspel' },
      { away: 4, home: 0, label: 'Hoekschoppen' },
    ],
  },
  name: 'Met een 0',
  render: Default.input.render,
})

export const Away = meta.story({
  args: {
    away: { name: 'sc Heerenveen', tone: 'ours' },
    home: { name: 'Testdorp FC', tone: 'theirs' },
    rows,
  },
  name: 'Uitwedstrijd',
  render: Default.input.render,
})

export const HomeAndAway = meta.story({
  args: {
    away: { name: 'Uit', tone: 'away' },
    caption: 'De uitslagen thuis en uit van Testdorp FC',
    home: { name: 'Thuis', tone: 'ours' },
    rows: [
      { away: 17, home: 17, label: 'Gespeeld' },
      { away: 6, home: 11, label: 'Gewonnen' },
      { away: 3, home: 4, label: 'Gelijk' },
      { away: 8, home: 2, label: 'Verloren' },
      { away: 1.24, home: 2.18, label: 'Puntengemiddelde', unit: 'average' },
      { away: 0, home: 5, label: 'De nul gehouden' },
    ],
  },
  name: 'Thuis en uit',
  render: Default.input.render,
})

export const NeutralGround = meta.story({
  args: {
    away: { name: 'Uit', tone: 'away' },
    caption: 'De uitslagen thuis, op neutraal terrein en uit van Testdorp FC',
    home: { name: 'Thuis', tone: 'ours' },
    neutral: { name: 'Neutraal', tone: 'neutral' },
    rows: [
      { away: 342, home: 342, label: 'Gespeeld', neutral: 1 },
      { away: 96, home: 188, label: 'Gewonnen', neutral: 0 },
      { away: 1.11, home: 1.86, label: 'Puntengemiddelde', neutral: 0, unit: 'average' },
      { away: undefined, home: 2.4, label: 'Doelpuntengemiddelde', neutral: 2, unit: 'average' },
    ],
  },
  name: 'Thuis, neutraal en uit',
  render: Default.input.render,
})

export const LongName = meta.story({
  args: {
    away,
    home: { name: 'Koninklijke Testdorpse Voetbalvereniging Combinatie', tone: 'theirs' },
    rows: rows.slice(1, 4),
  },
  name: 'Smalle kaart met een lange clubnaam',
  render: (args) => (
    <div style={{ maxInlineSize: '18rem' }}>
      <Card aria-labelledby="cijfers-smal">
        <Heading id="cijfers-smal" level={2}>
          Cijfers
        </Heading>
        <MatchFigures {...args} />
      </Card>
    </div>
  ),
})
