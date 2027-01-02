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

import type {
  GoalQuarters,
  HowHePlayed,
  HowPerMatch,
  PlayerRecord,
  SeasonBars,
  SeasonBarsKind,
  SeasonBarsRow,
} from './player-charts'
import type { SubjectSeasonLink } from './season-subject'

import { counted, DataLine, missingData, whateverChosen } from './DataLine'
import { missingResultsSentence } from './league-gaps'
import { quarters } from './player-charts'
import { benchKnownFrom } from './player-seasons'
import { quarterHalves } from './quarter-halves'

/** The ids of the cards, for the headings that name them and the bar "Op deze pagina:". */
export const playerChartIds = {
  how: 'basis-of-bank',
  quarters: 'wanneer-hij-scoort',
  record: 'uitslagen',
  seasons: 'grafiek-per-seizoen',
} as const
const ids = playerChartIds

/**
 * The title of the card of the goals per quarter, on the card and in its link: in the past
 * tense for a player who is not in the squad of the running season (#2807). The id is the same
 * for both.
 */
export const goalQuartersTitle = (inSquadNow: boolean) => (inSquadNow ? 'Wanneer hij scoort' : 'Wanneer hij scoorde')

/** The fewest matches that make the bar of the results: the lower limit of a split bar. */
const fewestMatchesForBar = 4

/** The words of a part of the bar in the sentence for a screen reader. */
const barParts = [
  { key: 'whole', label: 'De hele wedstrijd', tone: 'whole' },
  { key: 'substituted', label: 'Gewisseld', tone: 'substituted' },
  { key: 'cameOn', label: 'Ingevallen', tone: 'came-on' },
  { key: 'sentOff', label: 'Weggestuurd', tone: 'sent-off' },
] as const

/**
 * The numbers of the bar for a screen reader: "De hele wedstrijd 36, gewisseld 20, ingevallen
 * 28, op de bank 11." A part of 0 is left out, as the bar and the legend leave it out.
 */
export function howSentence(how: HowHePlayed) {
  const parts = [
    ...barParts.map(({ key, label }) => ({ count: how[key], label })),
    { count: how.benched, label: 'Op de bank' },
  ].filter(({ count }) => count > 0)

  return `${parts
    .map(({ count, label }, index) => `${index === 0 ? label : label.toLowerCase()} ${formatNumber(count)}`)
    .join(', ')}.`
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
 * The card Basis of bank (#1880, #2008, #2474, #2689): a bar with the number of each part and,
 * last, the matches he stayed on the bench, one legend for bar and rows right under it, a row
 * per season with a bar per match, and the line that says how many of his matches the card
 * counts. The bar, the legend and the rows are decoration; a hidden sentence under the bar,
 * and one per row, carry the meaning. A word is in the legend only when the bar or the rows
 * have it. The season of a row links to its Speeltijd (#2649). With the bench and matches from
 * before we knew who was on it, a line says since when we know.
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
  const parts = barParts.map(({ key, label, tone }) => ({ count: how[key], label, tone }))
  const places = perMatch?.rows.flatMap((row) => ('places' in row ? row.places : [])) ?? []
  const legend: MatchBarsLegendPart[] = [
    ...parts.filter(({ count }) => count > 0).map(({ label, tone }) => ({ label, place: tone })),
    ...(how.benched > 0 ? [{ label: 'Op de bank', place: 'bench' } as const] : []),
    ...(places.includes('not-played') ? [{ label: 'Niet gespeeld', place: 'not-played' } as const] : []),
    ...(places.some((place) => typeof place === 'object' && place.height === null)
      ? [{ label: 'Minuten onbekend', place: 'unknown' } as const]
      : []),
    ...(places.includes('no-line-up') ? [{ label: 'Geen opstelling', place: 'no-line-up' } as const] : []),
  ]

  return (
    <Card aria-labelledby={ids.how} surface="soft">
      <Heading id={ids.how} level={2}>
        Basis of bank
      </Heading>
      {/* The bench in the grey of `theirs`, which no part of how he played has. */}
      <SplitBar numbers parts={[...parts, { count: how.benched, tone: 'theirs' }]} />
      <Text className="hf-visually-hidden">{howSentence(how)}</Text>
      <MatchBars.Legend parts={legend} />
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
      <DataLine
        missing={[
          how.benched > 0 && how.playedBeforeBench && `Wie op de bank zat, weten we sinds ${benchKnownFrom}.`,
          missingData(how.counted, how.played, 'de opstelling'),
          perMatch?.unknownMinutes !== undefined &&
            `Van ${perMatch.unknownMinutes === 1 ? '1 wedstrijd' : `${perMatch.unknownMinutes} wedstrijden`} kennen we de minuten niet.`,
        ]}
      />
    </Card>
  )
}

/**
 * The card "Wanneer hij scoort", or "scoorde" (see `goalQuartersTitle`): six bars, one per
 * quarter of an hour, and the same numbers in two tables under them, a half each, for everyone
 * who wants the figures and for a screen reader, which doesn't get the bars. On a narrow chart
 * only every second or fourth quarter has its minutes under it, and the tables have them all.
 * A sentence says how many goals have no minute, when there are some.
 */
export function PlayerQuartersCard({
  hasChoice = false,
  inSquadNow = false,
  quarters: goals,
}: {
  /** Whether the page has a choice of competition, which this card does not follow. */
  hasChoice?: boolean
  /** Whether he is in the squad of the running season, which decides the tense of the title. */
  inSquadNow?: boolean
  quarters: GoalQuarters
}) {
  const max = Math.max(1, ...goals.counts)

  return (
    <Card aria-labelledby={ids.quarters} surface="soft">
      <Heading id={ids.quarters} level={2}>
        {goalQuartersTitle(inSquadNow)}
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
            contextRowHeaders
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
      <DataLine
        limits={hasChoice ? whateverChosen('alle competities') : []}
        missing={[missingData(goals.total - goals.unknown, goals.total, 'de minuut', counted.goals)]}
      />
    </Card>
  )
}

/**
 * The card with the results of the matches he was in: a bar in three parts with their numbers,
 * and a sentence with the same numbers. Each part has its letter, W, G or V. The sentence says
 * everything and names the parts in the order of the bar, so the card needs no legend; a colour
 * is never the only sign. With fewer
 * than 4 matches there is no bar, only the sentence (#2608).
 */
export function PlayerRecordCard({
  hasChoice = false,
  record,
}: {
  /** Whether the page has a choice of competition, which this card does not follow. */
  hasChoice?: boolean
  record: PlayerRecord
}) {
  return (
    <Card aria-labelledby={ids.record} surface="soft">
      <Heading id={ids.record} level={2}>
        {record.title}
      </Heading>
      {record.wins + record.draws + record.losses < fewestMatchesForBar ? null : (
        <SplitBar
          numbers
          parts={[
            { count: record.wins, letter: 'W', tone: 'positive' },
            { count: record.draws, letter: 'G', tone: 'neutral' },
            { count: record.losses, letter: 'V', tone: 'negative' },
          ]}
        />
      )}
      <Text>{`${record.wins} gewonnen, ${record.draws} gelijk en ${record.losses} verloren.`}</Text>
      <DataLine
        limits={hasChoice ? whateverChosen('alle competities') : []}
        missing={['Telt de wedstrijden waarvan we de opstelling hebben.']}
      />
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
 * that is. A season with matches behind its number has a track as long as those matches
 * (#2740). For his matches that is the season of the club (#2784), with the matches without a
 * line-up and those still to play apart, a key for those two, the sentence about what we
 * don't know and, per season, the counts of those two parts (#2795): the shades of the parts
 * are not the only sign. The bars are decoration; the numbers are the text of the list.
 */
export function PlayerSeasonBarsCard({
  bars,
  hasChoice = false,
  seasonLink,
}: {
  bars: SeasonBars
  /** Whether the page has a choice of competition, which this card does not follow. */
  hasChoice?: boolean
  seasonLink: SubjectSeasonLink
}) {
  // The rows with a track of the season of the club, which the line about line-ups counts.
  const clubRows = bars.rows.filter(({ noLineUp }) => noLineUp !== undefined)
  const sum = (figure: 'matches' | 'noLineUp' | 'recorded' | 'toPlay') =>
    clubRows.reduce((total, row) => total + (row[figure] ?? 0), 0)
  const legend = [
    ...(sum('noLineUp') > 0 ? [{ label: 'Geen opstelling', part: 'no-line-up' } as const] : []),
    ...(sum('toPlay') > 0 ? [{ label: 'Nog te spelen', part: 'to-play' } as const] : []),
  ]

  return (
    <Card aria-labelledby={ids.seasons} surface="soft">
      <Heading id={ids.seasons} level={2}>
        {bars.title}
      </Heading>
      <BarList
        rows={bars.rows.map(({ matches, noLineUp, season, toPlay, value }) => {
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
                  : {
                      total: {
                        count: matches,
                        spoken:
                          bars.kind === 'played'
                            ? spokenSeason({ matches, noLineUp, toPlay, value })
                            : spokenTotal(bars.kind, value, matches),
                        ...(noLineUp === undefined ? {} : { noLineUp, toPlay }),
                      },
                    }),
                value,
              }
        })}
      />
      <BarList.Legend parts={legend} />
      {bars.rows.some(({ matches }) => matches !== undefined) ? (
        <Text appearance="meta">{`${totalWords[bars.kind]} / gespeelde wedstrijden`}</Text>
      ) : null}
      <DataLine
        limits={hasChoice ? whateverChosen('alle competities') : []}
        missing={[
          missingData(sum('recorded'), sum('matches'), 'de opstelling'),
          partSentence('Geen opstelling', clubRows, withoutLineUp),
          partSentence('Nog te spelen', clubRows, ({ toPlay }) => toPlay),
          ...bars.rows.map(
            ({ missingLeague, season }) =>
              missingLeague && missingResultsSentence(season, missingLeague.unknown, missingLeague.played),
          ),
        ]}
      />
    </Card>
  )
}

/**
 * The counts of a part of the tracks per season, "Geen opstelling: 8 in 1993/94 en 3 in
 * 1994/95.", or nothing when no season has the part.
 */
function partSentence(name: string, rows: SeasonBarsRow[], count: (row: SeasonBarsRow) => number | undefined) {
  const seasons = rows.flatMap((row) => {
    const matches = row.value === undefined ? 0 : (count(row) ?? 0)

    return matches > 0 ? [`${formatNumber(matches)} in ${row.season}`] : []
  })

  return seasons.length === 0 ? undefined : `${name}: ${new Intl.ListFormat('nl').format(seasons)}.`
}

/**
 * What a screen reader reads for "3/36" of his matches: "3 wedstrijden gespeeld van 36, van
 * 8 geen opstelling", and with matches still to come ", nog 18 te spelen".
 */
function spokenSeason({
  matches,
  noLineUp = 0,
  toPlay = 0,
  value,
}: Pick<SeasonBarsRow, 'noLineUp' | 'toPlay'> & { matches: number; value: number }) {
  return [
    `${formatNumber(value)} ${value === 1 ? 'wedstrijd' : 'wedstrijden'} gespeeld van ${formatNumber(matches)}`,
    ...(noLineUp > 0 ? [`van ${formatNumber(noLineUp)} geen opstelling`] : []),
    ...(toPlay > 0 ? [`nog ${formatNumber(toPlay)} te spelen`] : []),
  ].join(', ')
}

/** What a screen reader reads for "16/38": "16 doelpunten in 38 wedstrijden". */
function spokenTotal(kind: SeasonBarsKind, value: number, matches: number) {
  const what = kind === 'cleanSheets' ? 'keer de nul' : value === 1 ? 'doelpunt' : 'doelpunten'

  return `${formatNumber(value)} ${what} in ${formatNumber(matches)} ${matches === 1 ? 'wedstrijd' : 'wedstrijden'}`
}

/**
 * The matches of a season without a line-up that the track of its row shows: a line-up can't
 * be missing of a match he played, as `BarList` has it.
 */
function withoutLineUp({ matches, noLineUp = 0, value = 0 }: SeasonBarsRow) {
  return Math.min(noLineUp, Math.max(matches ?? 0, value) - value)
}
