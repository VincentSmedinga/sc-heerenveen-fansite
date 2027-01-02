import type { PublicMatch } from '@fansite/db/queries'
import type { BarChartPair } from '@fansite/design-system'
import type { CSSProperties } from 'react'

import { BarChart, Card, DataTable, Heading, Strong, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { CompetitionChoice } from './competition'

import { goalPlaces, goalsInAMatchOf, goalsScaleOf } from './goals-in-a-match'
import { cardImage, scopeOf } from './MatchViews'

/** The numbers under the chart: 0 to 3, and the fifth place with a short and a long text. */
const axisLabels = [
  ...[0, 1, 2, 3].map((goals) => ({ at: goals + 0.5, text: String(goals) })),
  { at: 4.5, text: { long: '4 of meer', short: '4+' } },
]

const rowHeaders = Array.from({ length: goalPlaces }, (_, index) =>
  index === goalPlaces - 1 ? '4 of meer' : String(index),
)

/** The chart is taller than the default, so that bars of 100 matches and more differ. */
const height = { '--hf-bar-chart-height': '9rem' } as CSSProperties

/**
 * The card of the theme page Doelpunten with the matches by the goals in them: in how many
 * matches sc Heerenveen scored 0, 1, 2, 3 and 4 or more goals (Voor) and in how many it
 * conceded that many (Tegen), as a chart with two bars on each place on one scale, with
 * the same numbers in a table (see `BarChart.WithTable`, which puts it beside the chart from
 * 40rem and otherwise under the sentence). The sentence under the chart says in how many
 * matches we didn't score and in how many we kept a clean sheet; the second is the number of
 * the card De nul gehouden. The chart is hidden from a screen reader and the table is its
 * text. Without a played match with a score there is no card.
 */
export function GoalsInAMatchCard({
  competition,
  matches,
  season,
  since,
  surface = 'default',
}: {
  competition: CompetitionChoice
  matches: PublicMatch[]
  season?: string | undefined
  since?: string | undefined
  surface?: 'default' | 'soft'
}) {
  const { clean, conceded, played, scored } = goalsInAMatchOf(matches, competition)
  const { max, ticks } = goalsScaleOf(Math.max(...scored, ...conceded))
  const pairs = scored.map((value, index): BarChartPair => [
    { label: formatNumber(value), letter: 'V', tone: 'plain', value },
    { label: formatNumber(conceded[index] ?? 0), letter: 'T', tone: 'negative', value: conceded[index] ?? 0 },
  ])

  if (played === 0) {
    return null
  }

  return (
    <Card
      aria-labelledby="doelpunten-in-een-wedstrijd"
      shareable={cardImage(played > 0, scopeOf(season, since))}
      surface={surface}
    >
      <Heading anchor id="doelpunten-in-een-wedstrijd" level={2}>
        Doelpunten in een wedstrijd
      </Heading>
      <BarChart.WithTable>
        <BarChart
          axis={{ labels: axisLabels, title: 'Aantal doelpunten' }}
          bars={pairs}
          max={max}
          style={height}
          ticks={ticks}
        />
        <Text className="hf-bar-chart-keys">
          <BarChart.Swatch letter="V" tone="plain">
            Voor
          </BarChart.Swatch>
          <BarChart.Swatch letter="T" tone="negative">
            Tegen
          </BarChart.Swatch>
        </Text>
        <GoalsInAMatchSentence clean={clean} none={scored[0] ?? 0} />
        <DataTable
          caption="Aantal wedstrijden met 0, 1, 2, 3 of 4 en meer doelpunten voor en tegen"
          columns={[
            // A soft hyphen: with large text the header breaks as "Doel-punten" (#2981).
            'Doel\u00adpunten',
            { marker: <BarChart.Swatch letter="V" tone="plain" />, name: 'Voor' },
            { marker: <BarChart.Swatch letter="T" tone="negative" />, name: 'Tegen' },
          ]}
          contextRowHeaders
          rows={rowHeaders.map((header, index) => ({
            cells: [scored[index] ?? 0, conceded[index] ?? 0],
            header,
          }))}
          // The places stand in the order of the numbers, so the table does not sort.
          sortable={false}
        />
      </BarChart.WithTable>
    </Card>
  )
}

/**
 * The sentence under the chart: in how many matches we didn't score and in how many we kept a
 * clean sheet. A count of 0 says that it never happened, and 1 is singular.
 */
function GoalsInAMatchSentence({ clean, none }: { clean: number; none: number }) {
  return (
    <Text>
      {none === 0 ? (
        'We scoorden in elke wedstrijd. '
      ) : (
        <>
          {'In '}
          <Strong>{formatNumber(none)}</Strong>
          {` ${none === 1 ? 'wedstrijd' : 'wedstrijden'} scoorden we niet. `}
        </>
      )}
      {clean === 0 ? (
        'We hielden niet één keer de nul.'
      ) : (
        <>
          {'In '}
          <Strong>{formatNumber(clean)}</Strong>
          {` ${clean === 1 ? 'wedstrijd' : 'wedstrijden'} hielden we de nul.`}
        </>
      )}
    </Text>
  )
}
