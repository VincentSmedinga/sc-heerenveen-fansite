import {
  BarChart,
  BarList,
  Card,
  DataTable,
  Disclosure,
  Heading,
  Link,
  MatchBars,
  type MatchBarsLegendPart,
  SplitBar,
  Strong,
  tableColumns,
  tableLegend,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { GoalQuarters, HowHePlayed, HowPerMatch, PlayerRecord, SeasonBars } from './player-charts'
import type { PlayedHow } from './player-seasons'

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
 * The columns of the table In cijfers per seizoen, in the order of the `SplitBar`. Gewisseld
 * and Ingevallen are those of `tableColumns`, with their icons; De hele wedstrijd and
 * Weggestuurd have no column there, so they are letters.
 */
const howColumns = [
  { abbreviation: 'H', name: 'de hele wedstrijd' },
  tableColumns.substitutedOff,
  tableColumns.substituted,
  { abbreviation: 'Wg', name: 'weggestuurd' },
] as const

/**
 * The legend under the table: the icon and the word of the columns of `tableColumns`, then the
 * letters and their words.
 */
const howLegend = (
  <>
    {tableLegend([tableColumns.substitutedOff, tableColumns.substituted], { fullStop: true })} H: de hele wedstrijd ·
    Wg: weggestuurd.
  </>
)

/** The footnote of a season of which only some matches have a line-up. */
export const someLineupsFootnote = 'Telt alleen de wedstrijden met een opstelling.'

/**
 * The card Hoe hij speelde (#1880, #2008): a bar with the number of each part, a row per season
 * with a bar per match under the label "Per wedstrijd", one legend for both, a sentence with
 * all the numbers, the line that says how many of his matches the card counts, and a closed
 * block with the parts per season in a table. The bar, the rows and the legend are decoration;
 * the sentence and the table carry the meaning. Weggestuurd is only in the legend when it
 * happened, and Niet gespeeld and Geen opstelling only when the rows have them.
 */
export function PlayerHowCard({ how, perMatch }: { how: HowHePlayed; perMatch?: HowPerMatch | undefined }) {
  const parts = [
    { count: how.whole, label: 'De hele wedstrijd', tone: 'whole' },
    { count: how.substituted, label: 'Gewisseld', tone: 'substituted' },
    { count: how.cameOn, label: 'Ingevallen', tone: 'came-on' },
    { count: how.sentOff, label: 'Weggestuurd', tone: 'sent-off' },
  ] as const
  const places = perMatch?.rows.flatMap((row) => ('places' in row ? row.places : [])) ?? []
  const legend: MatchBarsLegendPart[] = [
    ...parts.filter(({ count }) => count > 0).map(({ label, tone }) => ({ label, place: tone })),
    ...(places.includes('not-played') ? [{ label: 'Niet gespeeld', place: 'not-played' } as const] : []),
    ...(places.includes('no-line-up') ? [{ label: 'Geen opstelling', place: 'no-line-up' } as const] : []),
  ]

  return (
    <Card aria-labelledby={ids.how} surface="soft">
      <Heading id={ids.how} level={2}>
        Hoe hij speelde
      </Heading>
      <SplitBar numbers parts={parts} />
      {perMatch === undefined ? null : (
        <>
          <Text appearance="meta" aria-hidden="true">
            <Strong>Per wedstrijd</Strong>
          </Text>
          <MatchBars places={perMatch.places} rows={perMatch.rows} />
        </>
      )}
      <MatchBars.Legend parts={legend} />
      <Text>{howSentence(how)}</Text>
      <DataLine missing={[missingData(how.counted, how.played, 'de opstelling')]} />
      {perMatch === undefined ? null : <HowPerSeasonTable how={how} seasons={perMatch.seasons} />}
    </Card>
  )
}

/**
 * The card "Wanneer hij scoort": six bars, one per quarter of an hour, and the same numbers in
 * a table under them, for everyone who wants the figures and for a screen reader, which doesn't
 * get the bars. On a narrow chart only every second or fourth quarter has its minutes under it,
 * and the table has them all. A sentence says how many goals have no minute, when there are
 * some.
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
        axis={{ labels: quarters.map((text, index) => ({ at: index + 0.5, optional: true, text: joined(text) })) }}
        bars={goals.counts.map((value) => ({ label: String(value), tone: 'plain', value }))}
        max={max}
      />
      <DataTable
        caption="Zijn doelpunten per kwartier van de wedstrijd"
        columns={['Kwartier', tableColumns.goals]}
        legend={tableLegend([tableColumns.goals])}
        rows={quarters.map((quarter, index) => ({ cells: [goals.counts[index] ?? 0], header: quarter }))}
        // A fixed series in its own order, from the first quarter to the last: no sorting.
        sortable={false}
      />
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

/**
 * The closed block In cijfers per seizoen: the parts of each season with line-ups, the oldest
 * first as in the rows, and their total, which is the `SplitBar`. A season of which only some
 * matches have a line-up gets a footnote that says it counts only those.
 */
function HowPerSeasonTable({ how, seasons }: { how: HowHePlayed; seasons: HowPerMatch['seasons'] }) {
  const cells = ({ cameOn, sentOff, substituted, whole }: PlayedHow) => [whole, substituted, cameOn, sentOff]

  return (
    <Disclosure summary="In cijfers per seizoen">
      <DataTable
        caption="Hoe hij speelde per seizoen, het oudste seizoen eerst, met het totaal onderaan"
        columns={['Seizoen', ...howColumns]}
        legend={howLegend}
        rows={[
          ...seasons.map(({ how: part, season, someLineups }) => ({
            cells: cells(part),
            header: season,
            ...(someLineups ? { footnote: someLineupsFootnote } : {}),
          })),
          { cells: cells(how), header: 'Totaal', total: true },
        ]}
        // The seasons stand in the order of the rows above, with the total at the bottom.
        sortable={false}
      />
    </Disclosure>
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
