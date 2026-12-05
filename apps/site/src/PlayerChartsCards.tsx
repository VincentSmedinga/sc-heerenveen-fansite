import { BarChart, BarList, Card, Heading, Link, SplitBar, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { GoalQuarters, HowHePlayed, PlayerRecord, SeasonBars } from './player-charts'

import { counted, DataLine, missingData } from './DataLine'
import { quarters } from './player-charts'

/** The ids of the cards, for the headings that name them and the bar "Op deze pagina:". */
export const playerChartIds = {
  how: 'hoe-hij-speelde',
  quarters: 'wanneer-hij-scoort',
  record: 'uitslagen',
  seasons: 'grafiek-per-seizoen',
} as const
const ids = playerChartIds

/**
 * "In 74 van zijn 100 wedstrijden speelde hij de hele wedstrijd. 18 keer werd hij gewisseld en
 * 8 keer viel hij in.", with "2 keer werd hij weggestuurd" at the end when he was sent off. A
 * part of 0 is left out, as the bar and the legend leave it out: one part left has no "en", and
 * with none left the sentence is the first one alone.
 */
export function howSentence({ cameOn, counted, sentOff, substituted, whole }: HowHePlayed) {
  const times = [
    ...(substituted > 0 ? [`${formatNumber(substituted)} keer werd hij gewisseld`] : []),
    ...(cameOn > 0 ? [`${formatNumber(cameOn)} keer viel hij in`] : []),
    ...(sentOff > 0 ? [`${formatNumber(sentOff)} keer werd hij weggestuurd`] : []),
  ]
  const first = `In ${formatNumber(whole)} van zijn ${formatNumber(counted)} wedstrijden speelde hij de hele wedstrijd.`

  if (times.length === 0) {
    return first
  }

  const rest = times.length === 1 ? times[0] : `${times.slice(0, -1).join(', ')} en ${times.at(-1)}`

  return `${first} ${rest}.`
}

/**
 * The card Hoe hij speelde (#1880): a bar with the number of each part, its legend, a sentence
 * with all the numbers and the line that says how many of his matches the card counts. The bar
 * and the legend are decoration; the sentence carries the meaning. Weggestuurd is only there
 * when it happened.
 */
export function PlayerHowCard({ how }: { how: HowHePlayed }) {
  const parts = [
    { count: how.whole, label: 'De hele wedstrijd', tone: 'whole' },
    { count: how.substituted, label: 'Gewisseld', tone: 'substituted' },
    { count: how.cameOn, label: 'Ingevallen', tone: 'came-on' },
    { count: how.sentOff, label: 'Weggestuurd', tone: 'sent-off' },
  ] as const

  return (
    <Card aria-labelledby={ids.how} surface="soft">
      <Heading id={ids.how} level={2}>
        Hoe hij speelde
      </Heading>
      <SplitBar numbers parts={parts} />
      <SplitBar.Legend parts={parts} />
      <Text>{howSentence(how)}</Text>
      <DataLine missing={[missingData(how.counted, how.played, 'de opstelling')]} />
    </Card>
  )
}

/**
 * The card "Wanneer hij scoort": six bars, one per quarter of an hour, and the same numbers as
 * a sentence for a screen reader and for anyone who wants the figure. A sentence says how many
 * goals have no minute, when there are some.
 */
export function PlayerQuartersCard({ quarters: goals }: { quarters: GoalQuarters }) {
  const max = Math.max(1, ...goals.counts)

  return (
    <Card aria-labelledby={ids.quarters} surface="soft">
      <Heading id={ids.quarters} level={2}>
        Wanneer hij scoort
      </Heading>
      <Text appearance="meta">Doelpunten per kwartier.</Text>
      <BarChart
        axis={{ labels: quarters.map((text, index) => ({ at: index + 0.5, text: joined(text) })) }}
        bars={goals.counts.map((value) => ({ label: String(value), tone: 'plain', value }))}
        max={max}
      />
      <Text className="hf-visually-hidden">
        {quarters.map((quarter, index) => `${joined(quarter)}:\u00A0${goals.counts[index]}`).join(' · ')}
      </Text>
      <DataLine missing={[missingData(goals.total - goals.unknown, goals.total, 'de minuut', counted.goals)]} />
    </Card>
  )
}

/**
 * The card with the results of the matches he was in: a bar in three parts with their numbers,
 * and a sentence with the same numbers. The sentence says everything and names the parts in the
 * order of the bar, so the card needs no legend; a colour is never the only sign.
 */
export function PlayerRecordCard({ record }: { record: PlayerRecord }) {
  return (
    <Card aria-labelledby={ids.record} surface="soft">
      <Heading id={ids.record} level={2}>
        {record.title}
      </Heading>
      <SplitBar
        numbers
        parts={[
          { count: record.wins, tone: 'positive' },
          { count: record.draws, tone: 'neutral' },
          { count: record.losses, tone: 'negative' },
        ]}
      />
      <Text>{`${record.wins} gewonnen, ${record.draws} gelijk en ${record.losses} verloren.`}</Text>
      <Text appearance="meta">Telt de wedstrijden waarvan we de opstelling hebben.</Text>
    </Card>
  )
}

/** A range that does not break after its dash: a narrow phone would put "90" alone. */
const joined = (range: string) => range.replace('–', '–\u2060')

/**
 * The card with a bar per season (#1085): the oldest season on top, the number beside the bar,
 * and the season as a link to its page Spelers. The heading says what the bars count. The bars
 * are decoration; the numbers are the text of the list.
 */
export function PlayerSeasonBarsCard({
  address,
  bars,
}: {
  /** The address of the page Spelers of a season. */
  address: (season: string) => string
  bars: SeasonBars
}) {
  return (
    <Card aria-labelledby={ids.seasons} surface="soft">
      <Heading id={ids.seasons} level={2}>
        {bars.title}
      </Heading>
      <BarList
        rows={bars.rows.map(({ season, value }) => ({ label: <Link href={address(season)}>{season}</Link>, value }))}
      />
    </Card>
  )
}
