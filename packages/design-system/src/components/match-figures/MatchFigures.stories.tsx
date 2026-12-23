import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { Text } from '../text/Text'
import { MatchFigures, type MatchFiguresProps, type MatchFiguresRow } from './MatchFigures'

const meta = preview.meta({
  argTypes: {
    away: {
      description:
        'De club die uit speelt, rechts, met zijn naam en of het sc Heerenveen is (`ours`) of de tegenstander (`theirs`).',
    },
    home: { description: 'De club die thuis speelt, links, op dezelfde manier.' },
    rows: {
      description:
        'De rijen in de volgorde waarin ze staan, elk met een label en het getal van de thuisclub en van de uitclub. `unit` zegt hoe de getallen staan: `count` (heel), `percent` of `decimal` (één decimaal).',
    },
  },
  component: MatchFigures,
  parameters: {
    docs: {
      description: {
        component: [
          'De cijfers van een wedstrijd van de twee clubs naast elkaar: boven de rijen de twee clubs, elk met een vlak in zijn kleur, en per cijfer één balk in twee delen met het getal van elke club erin. sc Heerenveen is altijd blauw en de tegenstander altijd grijs, ook uit.',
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
        <Text>Over de hele wedstrijd.</Text>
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
        <Text>Over de hele wedstrijd.</Text>
        <MatchFigures {...args} />
      </Card>
    </div>
  ),
})
