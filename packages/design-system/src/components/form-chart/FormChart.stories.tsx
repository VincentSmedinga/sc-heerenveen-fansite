import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card, type CardSurface } from '../card/Card'
import { DataTable } from '../data-table/DataTable'
import { Heading } from '../heading/Heading'
import { type FormResult, pointsOf, type PointsPerWin } from './form'
import { FormChart } from './FormChart'

const meta = preview.meta({
  argTypes: {
    matches: { description: 'Het aantal wedstrijden van het seizoen.' },
    pointsPerWin: {
      control: 'inline-radio',
      description: 'De punten voor winst: 3, of 2 voor een seizoen tot en met 1994/95.',
      options: [2, 3],
    },
    results: {
      description: 'De gespeelde wedstrijden, de oudste eerst: `W` (winst), `G` (gelijk) of `V` (verlies).',
    },
    window: { description: 'Het hoogste aantal wedstrijden waarover de lijn het gemiddelde neemt.' },
  },
  component: FormChart,
  parameters: {
    docs: {
      description: {
        component: [
          'De vormgrafiek laat een seizoen zien als staafjes: één per wedstrijd, hoog voor een winst, lager voor een gelijkspel en een klein blokje voor een verlies, met een vloeiende lijn erdoorheen die laat zien hoe het gaat. Boven de grafiek staat de vorm als letters, het oudste links, en wedstrijden die nog gespeeld moeten worden, hebben een lege plek. Een seizoen waarin winst 2 punten gaf, krijgt `pointsPerWin={2}`.',
          'De grafiek zelf is verborgen voor een schermlezer: de vorm in woorden en de uitleg van de letters zijn tekst, en de pagina zet dezelfde cijfers in een `DataTable` ernaast.',
          'Het onderdeel zet `MarkRow`, `BarChart` en `BarChart.Trend` samen en voegt het voetbal toe: de letters, de punten en het gemiddelde.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/FormChart',
})

/** A made-up season of 34 matches, from the first round to the last. */
const seasonResults = [...'WWGVWGGWVWWGWVGWWWGVWGWVWWGGWWVWGW'] as FormResult[]

const surfaceNames = {
  default: 'wit',
  soft: 'zacht',
  strong: 'sterk',
  transparent: 'doorzichtig',
  warm: 'warm',
} as const

const caption = 'Uitslagen van sc Heerenveen dit seizoen, met de punten'

const SeasonCard = ({
  pointsPerWin = 3,
  results,
  surface = 'default',
}: {
  pointsPerWin?: PointsPerWin
  results: readonly FormResult[]
  surface?: CardSurface
}) => {
  const count = (result: FormResult) => results.filter((item) => item === result).length
  const points = (result: FormResult) => pointsOf(result, pointsPerWin)

  return (
    <div style={{ maxInlineSize: '36rem' }}>
      <Card aria-labelledby={`seizoen-kop-${surface}`} surface={surface}>
        <Heading id={`seizoen-kop-${surface}`} level={2}>
          {surface === 'default' ? 'Verloop van het seizoen' : `Verloop van het seizoen, ${surfaceNames[surface]} vlak`}
        </Heading>
        <FormChart pointsPerWin={pointsPerWin} results={results} />
        <DataTable
          caption={caption}
          columns={['Uitslag', 'Wedstrijden', 'Punten']}
          rows={[
            { cells: [count('W'), count('W') * points('W')], header: 'Winst' },
            { cells: [count('G'), count('G') * points('G')], header: 'Gelijk' },
            { cells: [count('V'), 0], header: 'Verlies' },
            {
              cells: [results.length, results.reduce((sum, result) => sum + points(result), 0)],
              header: 'Totaal',
            },
          ]}
        />
      </Card>
    </div>
  )
}

export const Season = meta.story({
  args: { results: seasonResults },
  name: 'Een heel seizoen, met de tabel erbij',
  render: (args) => <SeasonCard pointsPerWin={args.pointsPerWin ?? 3} results={args.results} />,
})

export const TwoPoints = meta.story({
  args: { pointsPerWin: 2, results: seasonResults },
  name: 'Een seizoen met twee punten voor winst',
  render: (args) => <SeasonCard pointsPerWin={args.pointsPerWin ?? 3} results={args.results} />,
})

export const InProgress = meta.story({
  args: { results: seasonResults.slice(0, 12) },
  name: 'Een seizoen onderweg, de rest van de plekken is leeg',
  render: (args) => <SeasonCard pointsPerWin={args.pointsPerWin ?? 3} results={args.results} />,
})

export const AfterThree = meta.story({
  args: { results: seasonResults.slice(0, 3) },
  name: 'Na drie wedstrijden, de lijn begint bij de eerste wedstrijd',
  render: (args) => <SeasonCard pointsPerWin={args.pointsPerWin ?? 3} results={args.results} />,
})

export const Nothing = meta.story({
  args: { results: [] },
  name: 'Nog niets gespeeld',
  render: (args) => <SeasonCard pointsPerWin={args.pointsPerWin ?? 3} results={args.results} />,
})

const surfaces = () => (
  <div style={{ display: 'grid', gap: '1.5rem' }}>
    {(['default', 'soft', 'warm'] as const).map((surface) => (
      <SeasonCard key={surface} results={seasonResults} surface={surface} />
    ))}
  </div>
)

export const Surfaces = meta.story({
  name: 'Op het witte, het zachte en het warme vlak',
  render: surfaces,
})
