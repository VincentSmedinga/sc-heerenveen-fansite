import {
  BarChart,
  BarList,
  Card,
  CardColumns,
  DataTable,
  Heading,
  Link,
  List,
  MatchBars,
  type MatchBarsLegendPart,
  type MatchBarsRow,
  SplitBar,
  tableColumns,
  tableLegend,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { GoalQuarters, HowHePlayed, HowPerMatch, PlayerRecord, SeasonBars, SeasonBarsKind } from './player-charts'
import type { SubjectSeasonLink } from './season-subject'

import { counted, DataLine, missingData } from './DataLine'
import { quarters } from './player-charts'
import { quarterHalves } from './quarter-halves'

/** The ids of the cards, for the headings that name them and the bar "Op deze pagina:". */
export const playerChartIds = {
  how: 'wedstrijd-voor-wedstrijd',
  quarters: 'wanneer-hij-scoort',
  record: 'uitslagen',
  seasons: 'grafiek-per-seizoen',
} as const
const ids = playerChartIds

/** The fewest matches that make the bar of the results: the lower limit of a split bar. */
const fewestMatchesForBar = 4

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

/** The parts of a season as words, in the order of the `SplitBar`, then Niet gespeeld. */
const rowWords = [
  { place: 'whole', words: 'keer de hele wedstrijd' },
  { place: 'substituted', words: 'keer gewisseld' },
  { place: 'came-on', words: 'keer ingevallen' },
  { place: 'sent-off', words: 'keer weggestuurd' },
  { place: 'not-played', words: 'keer niet gespeeld' },
] as const

/**
 * The card Wedstrijd voor wedstrijd (#1880, #2008, #2474): a bar with the number of each part,
 * a sentence with all the numbers, a row per season with a bar per match, one legend for bar
 * and rows, and the line that says how many of his matches the card counts. The bar, the rows
 * and the legend are decoration; the sentence, and a hidden sentence per row, carry the
 * meaning. Weggestuurd is only in the legend when it happened, and Niet gespeeld and Geen
 * opstelling only when the rows have them. The season of a row links to its Speeltijd (#2649).
 */
export function PlayerHowCard({
  how,
  perMatch,
  seasonLink,
}: {
  how: HowHePlayed
  perMatch?: HowPerMatch | undefined
  seasonLink?: SubjectSeasonLink | undefined
}) {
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
        {/* A word that does not fit, as with large text, breaks between its two parts. */}
        Wed&shy;strijd voor wed&shy;strijd
      </Heading>
      <SplitBar numbers parts={parts} />
      <Text>{howSentence(how)}</Text>
      {perMatch === undefined ? null : (
        <>
          <MatchBars
            places={perMatch.places}
            rows={perMatch.rows.map((row) => {
              const href = seasonLink?.href(row.label)

              return href === undefined ? row : { ...row, href, linkPrefix: seasonLink?.prefix }
            })}
          />
          <List className="hf-visually-hidden">
            {perMatch.rows.map((row) => (
              <List.Item key={row.label}>{rowSentence(row)}</List.Item>
            ))}
          </List>
        </>
      )}
      <MatchBars.Legend parts={legend} />
      <DataLine missing={[missingData(how.counted, how.played, 'de opstelling')]} />
    </Card>
  )
}

/**
 * The card "Wanneer hij scoort": six bars, one per quarter of an hour, and the same numbers in
 * two tables under them, a half each, for everyone who wants the figures and for a screen
 * reader, which doesn't get the bars. On a narrow chart only every second or fourth quarter
 * has its minutes under it, and the tables have them all. A sentence says how many goals
 * have no minute, when there are some.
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
      {/* Two halves side by side; where they don't fit, one under the other. */}
      <CardColumns compact>
        {quarterHalves.map(({ from, half, name }) => (
          <DataTable
            caption={`Zijn doelpunten per kwartier, ${half}`}
            columns={[name, tableColumns.goals]}
            key={name}
            rows={quarters
              .slice(from, from + 3)
              .map((quarter, index) => ({ cells: [goals.counts[from + index] ?? 0], header: quarter }))}
            // A fixed series in its own order, from the first quarter to the last: no sorting.
            sortable={false}
          />
        ))}
      </CardColumns>
      <Text appearance="meta" className="hf-bar-legend">
        {tableLegend([tableColumns.goals])}
      </Text>
      <DataLine missing={[missingData(goals.total - goals.unknown, goals.total, 'de minuut', counted.goals)]} />
    </Card>
  )
}

/**
 * The card with the results of the matches he was in: a bar in three parts with their numbers,
 * and a sentence with the same numbers. The sentence says everything and names the parts in the
 * order of the bar, so the card needs no legend; a colour is never the only sign. With fewer
 * than 4 matches there is no bar, only the sentence (#2608).
 */
export function PlayerRecordCard({ record }: { record: PlayerRecord }) {
  return (
    <Card aria-labelledby={ids.record} surface="soft">
      <Heading id={ids.record} level={2}>
        {record.title}
      </Heading>
      {record.wins + record.draws + record.losses < fewestMatchesForBar ? null : (
        <SplitBar
          numbers
          parts={[
            { count: record.wins, tone: 'positive' },
            { count: record.draws, tone: 'neutral' },
            { count: record.losses, tone: 'negative' },
          ]}
        />
      )}
      <Text>{`${record.wins} gewonnen, ${record.draws} gelijk en ${record.losses} verloren.`}</Text>
      <Text appearance="meta">Telt de wedstrijden waarvan we de opstelling hebben.</Text>
    </Card>
  )
}

/**
 * The hidden sentence of a row, with the same numbers as its bars: "2004/05: 20 keer de hele
 * wedstrijd, 10 keer gewisseld, 6 keer ingevallen, 8 keer niet gespeeld." A part of 0 is left
 * out, and matches without a line-up come last: "van 3 wedstrijden geen opstelling".
 */
export function rowSentence(row: MatchBarsRow) {
  if (!('places' in row)) {
    return `${row.label}: ${row.text}.`
  }

  const kinds = row.places.map((place) => (typeof place === 'string' ? place : place.tone))
  const count = (kind: (typeof kinds)[number]) => kinds.filter((each) => each === kind).length
  const unknown = count('no-line-up')
  const parts = [
    ...rowWords.flatMap(({ place, words }) => (count(place) > 0 ? [`${formatNumber(count(place))} ${words}`] : [])),
    ...(unknown > 0
      ? [`van ${formatNumber(unknown)} ${unknown === 1 ? 'wedstrijd' : 'wedstrijden'} geen opstelling`]
      : []),
  ]

  return `${row.label}: ${parts.join(', ')}.`
}

/** A range that does not break after its dash: a narrow phone would put "90" alone. */
const joined = (range: string) => range.replace('–', '–\u2060')

/** What the number in bold counts, in the line under the bars. */
const totalWords: Record<SeasonBarsKind, string> = {
  cleanSheets: 'De nul',
  goals: 'Doelpunten',
  played: 'Wedstrijden',
}

/**
 * The card with a bar per season (#1085): the oldest season on top, the number beside the bar,
 * and the season as a link to its page about what the bars count (#2649). The heading says what
 * that is. The bars are decoration; the numbers are the text of the list.
 */
export function PlayerSeasonBarsCard({ bars, seasonLink }: { bars: SeasonBars; seasonLink: SubjectSeasonLink }) {
  return (
    <Card aria-labelledby={ids.seasons} surface="soft">
      <Heading id={ids.seasons} level={2}>
        {bars.title}
      </Heading>
      <BarList
        rows={bars.rows.map(({ matches, season, value }) => {
          const href = seasonLink.href(season)
          const label =
            href === undefined ? (
              season
            ) : (
              <Link href={href}>
                <Text as="span" className="hf-visually-hidden">{`${seasonLink.prefix} `}</Text>
                {season}
              </Link>
            )

          return value === undefined
            ? { label, missing: 'niet bekend' }
            : {
                label,
                ...(matches === undefined
                  ? {}
                  : { total: { count: matches, spoken: spokenTotal(bars.kind, value, matches) } }),
                value,
              }
        })}
      />
      {bars.rows.some(({ matches }) => matches !== undefined) ? (
        <Text appearance="meta">{`${totalWords[bars.kind]} / gespeelde wedstrijden`}</Text>
      ) : null}
    </Card>
  )
}

/** What a screen reader reads for "16 / 38": "16 doelpunten in 38 wedstrijden". */
function spokenTotal(kind: SeasonBarsKind, value: number, matches: number) {
  const what = kind === 'cleanSheets' ? 'keer de nul' : value === 1 ? 'doelpunt' : 'doelpunten'

  return `${formatNumber(value)} ${what} in ${formatNumber(matches)} ${matches === 1 ? 'wedstrijd' : 'wedstrijden'}`
}
