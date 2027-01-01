import type { PublicMatch, PublicMatchAnnouncement, PublicStandingsRow, PublicWikipediaPage } from '@fansite/db/queries'
import type { BarChartPair, DataTableCell, FormResult, MarkRowMark, TopScorersTableMatch } from '@fansite/design-system'

import { isAtHome, isAway } from '@fansite/db/venue'
import {
  averagesOf,
  BarChart,
  Card,
  CardLink,
  DataTable,
  DescriptionList,
  Disclosure,
  formatAverage,
  FormChart,
  type GameLinkItem,
  GameLinks,
  Heading,
  legendOf,
  List,
  Match,
  MatchFigures,
  pointsOf,
  SignLegend,
  SourcesDisclosure,
  SplitBar,
  type SplitBarPart,
  StandingsTable,
  Strong,
  tableColumns,
  tableLegend,
  Text,
  TopScorersTable,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { type CSSProperties, type ReactNode } from 'react'

import type { MatchLinks } from './match-links'
import type { FlowRow, HomeAwayTally, MatchData } from './matches'
import type { RecordAddresses } from './record-data'

import { creditSourceProps, type OtherSource } from './centenary-book-credit'
import { CleanSheetList } from './CleanSheetList'
import { type CompetitionChoice, competitionWords, countsFor } from './competition'
import { type Counted, counted, DataLine, missingData, unknownCrowdDash } from './DataLine'
import { type LeagueGaps, noLeagueGaps } from './league-gaps'
import { ListLink } from './ListPage'
import { creditName, formatReadAt, formatTableDay, matchMoment, wikipediaUrl } from './match-format'
import { type MatchSource, type SourcedMatch, sourceOf, wikipediaSource } from './match-sources'
import {
  attendanceOf,
  cleanSheetsOf,
  competitionNames,
  type ExtremeGoal,
  extremesOf,
  goalsPerQuarter,
  hasBegun,
  hasTimedGoals,
  homeAwayOf,
  isLongScoreList,
  lacksResult,
  lateGoalsOf,
  leagueOf,
  leagueResultsOf,
  matchFlowOf,
  overviewOf,
  partlyKnownScorers,
  quarterLabels,
  type ScoreCount,
  scoreCountsOf,
  type ScoredMatch,
  type ScorerPlace,
  scorersByPlace,
  scorersCoverage,
  standingsAround,
  standingsLag,
  streaksOf,
  topFiveOf,
  type TopScorer,
  topScorersOf,
} from './matches'
import { MatchSearchLink, rowLinkText } from './MatchSearchLink'
import { extremesCard, recordStreaksCard, scoreCountsCard, scorersCard } from './matchShortcuts'
import { MatchWithDay } from './MatchWithDay'
import { cleanSheetsSentence, noCleanSheetSentence } from './players-top'
import { type PointsCount, pointsSentence, threePoints } from './points'
import { quarterHalves } from './quarter-halves'
import { minutesPerGoalSentence, type RecordFigures } from './record-figures'
import { AllPlayersLink } from './RecordFiguresCards'
import { scorerMinutesOf } from './scorer-minutes'
import { comparisonSentence, type SeasonComparison } from './season-comparison'
import { recordsPath } from './season-page'
import { isEnglishPage, squadPageName } from './season-squad'
import { signs } from './signs'
import { statsApiCreditProps } from './stats-api-credit'
import { figureCell } from './table-values'
import { amountOf, restSentence, topFivePlaces } from './top-places'
import { topWithTies } from './top-with-ties'
import { WholeWords } from './WholeWords'

/** The places of the chart of a season: the matches of the Eredivisie. */
const leagueMatches = 34

/**
 * The sentence of a card that has nothing to show of the minutes. Without a goal with a
 * minute it says that: a season that is over (`season`) gets no new goals, so only the
 * current one asks to look again. When some goals have a minute (`timed`, see
 * `hasTimedGoals`) and the card still counts only some matches, that would not be true, so
 * it says of how many of the `played` matches we don't know the minutes.
 */
const noTimedGoals = ({
  known,
  played,
  season,
  since,
  timed,
}: {
  known: number
  played: number
  season: string | undefined
  /** The first season of a card of all seasons. */
  since?: string | undefined
  timed: boolean
}) =>
  (timed ? missingData(known, played, 'de minuten van de doelpunten') : undefined) ??
  (season !== undefined
    ? `Van ${season} kennen we geen doelpunten met een minuut.`
    : since !== undefined
      ? 'We hebben nog geen doelpunten met een minuut.'
      : 'We hebben nog geen doelpunten met een minuut van dit seizoen. Kijk straks nog eens.')

/**
 * The short credit of a small card for the source of its matches: Wikipedia, or Wikipedia and
 * the old fansite. `lead` is what stands before the name instead of `Bron:`. It is nothing for
 * matches that are all ours: our own data needs no credit.
 */
export function CompactCredit({ lead, source }: { lead?: string; source: MatchSource }) {
  const leadProps = lead === undefined ? {} : { lead }

  return source.wikipedia ? <SourcesDisclosure archive={source.archive} compact {...leadProps} /> : null
}

/**
 * What the button for an image of a card with figures puts under the image: the credit of
 * where the facts come from, as the cards of the homepage give it: Wikipedia, and the old
 * fansite next to it (`matches` are the matches the card counts; without them it is
 * Wikipedia). A card that counts only matches of the old fansite has no credit: that is our
 * own data. It is a function, so a card that has no facts yet has
 * no button. A card of a season that is over also gets the season (`2025/26`), which goes under
 * the image and into the name of the file. A card of all seasons gets `{ since }`, the first
 * season it counts (`1990/91`), which says "Sinds 1990/91" there.
 */
export const imageCredit = (
  hasFacts: boolean,
  scope?: string | { since: string },
  matches: MatchSource | readonly SourcedMatch[] = wikipediaSource,
) => {
  const source = 'wikipedia' in matches ? matches : sourceOf(matches)
  const credit = source.wikipedia ? <CompactCredit lead="Gegevens van" source={source} /> : undefined

  return hasFacts
    ? typeof scope === 'object'
      ? { since: scope.since, source: credit }
      : { season: scope, source: credit }
    : undefined
}

/**
 * What a card says about the time it counts: the season it is about when it is over, "dit
 * seizoen" for the current one, and "sinds 1990/91" when it counts all seasons (`since`).
 */
export const whenOf = (season?: string, since?: string) =>
  since === undefined ? (season === undefined ? 'dit seizoen' : `in ${season}`) : `sinds ${since}`

/**
 * The sentence of a card without a result. A season that is over (`season`) gets no more of
 * them, so the sentence names it; the current one says that we have none yet. `of` narrows
 * what is missing of a season that is over, such as " van de competitie".
 */
export const noResultsSentence = (season?: string, of = '') =>
  season === undefined
    ? 'We hebben nog geen uitslagen van dit seizoen.'
    : `Van ${season} hebben we geen uitslagen${of}.`

/** The scope of the image of a card: all seasons since `since`, or the season. */
export const scopeOf = (season?: string, since?: string) => (since === undefined ? season : { since })

/**
 * The line at the end of a card with figures when its figures count only some of the played
 * matches (`known` of the `played` ones): a sentence that says what we don't know (`what`),
 * with any other limit of the card (`limits`) before it in the same line. When it counts them
 * all, the data are complete and it says nothing.
 */
export function BasedOn({
  known,
  limits,
  missing = [],
  noun,
  played,
  what,
}: {
  known: number
  /** Other limits of the card, such as "Alleen de Eredivisie". */
  limits?: readonly (false | string | undefined)[]
  /** More sentences about what we don't know. */
  missing?: readonly (false | string | undefined)[]
  /** What the card counts: matches, or only the home matches. */
  noun?: Counted
  played: number
  /** What we don't know of the other matches, such as "de doelpunten". */
  what: string
}) {
  return <DataLine limits={limits ?? []} missing={[missingData(known, played, what, noun), ...missing]} />
}

/** The two parts of `cleanSheetsSentence` as one line of text. */
const sentenceOf = ({ count, rest }: { count?: string; rest: string }) =>
  count === undefined ? rest : `${count} ${rest}`

/** How many of the clean sheets ended 0–0, as a sentence. */
const goallessSentence = (count: number) =>
  count === 0
    ? 'Geen daarvan eindigde in 0–0.'
    : `${formatNumber(count)} daarvan ${count === 1 ? 'eindigde' : 'eindigden'} in 0–0.`

/**
 * The card of a theme page with the matches in which sc Heerenveen kept a clean sheet. For a
 * season it says how many there are in how many matches, and under that one list with all of
 * them, newest first (`CleanSheetList`, which the small card on Spelers shows too). Over all
 * seasons (`since`) there is no list: two sentences say how many there are,
 * and how many of those ended 0–0, with the link to the search under them.
 */
export function CleanSheetsCard({
  competition,
  matches,
  recordAddresses,
  search,
  season,
  since,
}: {
  competition: CompetitionChoice
  matches: PublicMatch[]
  /** The addresses of the pages of the matches of the season, by `<competition>|<round>`. */
  recordAddresses?: RecordAddresses | undefined
  /** The links to the matches behind the figure, in the search of matches. */
  search?: MatchLinks | undefined
  season?: string | undefined
  /** The first season of a card that counts all seasons, which has no list. */
  since?: string | undefined
}) {
  const { matches: sheets, played } = cleanSheetsOf(matches, competition)

  return (
    <Card
      aria-labelledby="de-nul-gehouden"
      shareable={imageCredit(played > 0, scopeOf(season, since), matches)}
      surface="soft"
    >
      <Heading aliases={['nul-gehouden']} anchor id="de-nul-gehouden" level={2}>
        De nul gehouden
      </Heading>
      {played === 0 ? (
        <Text>
          {season === undefined
            ? 'We hebben nog geen gespeelde wedstrijden van dit seizoen.'
            : `Van ${season} hebben we geen gespeelde wedstrijden.`}
        </Text>
      ) : sheets.length === 0 ? (
        <Text>
          {since === undefined ? noCleanSheetSentence(season) : `Nog niet de nul gehouden ${whenOf(season, since)}.`}
        </Text>
      ) : since !== undefined ? (
        <>
          {/* A few of some hundreds of matches say little: the search shows them all. */}
          <Text>
            {`${formatNumber(sheets.length)} keer de nul gehouden in ${formatNumber(played)} ${played === 1 ? 'wedstrijd' : 'wedstrijden'}. `}
            {goallessSentence(sheets.filter((match) => match.goalsFor === 0).length)}
          </Text>
          <MatchSearchLink link={search?.cleanSheets()} what="waarin we de nul hielden" />
        </>
      ) : (
        <>
          <Text>{sentenceOf(cleanSheetsSentence({ played, sheets: sheets.length }))}</Text>
          <CleanSheetList id="de-nul-gehouden" recordAddresses={recordAddresses} sheets={sheets} />
        </>
      )}
    </Card>
  )
}

/**
 * What both cards Uitschieters say without a result: of which season, or of all seasons, and in
 * which competitions. The season going on (`dit seizoen`) may still get one.
 */
export const noRecordsSentence = (
  matches: readonly { competition: string }[],
  choice: CompetitionChoice,
  scope: string,
) =>
  `We hebben ${scope === 'dit seizoen' ? 'nog ' : ''}geen uitslagen van ${scope} in ${competitionWords(
    choice,
    matches.map((match) => match.competition),
  )}.`

/**
 * The sentence of both cards Uitschieters about the matches of which we don't know the result.
 * The league seasons of `gaps` have a sentence of their own, before this one.
 */
export const missingResults = (
  matches: readonly (Pick<PublicMatch, 'competition' | 'status'> & { season?: string })[],
  choice: CompetitionChoice,
  played: number,
  { gaps = noLeagueGaps, season }: { gaps?: LeagueGaps; season?: string | undefined } = {},
) => {
  // A league match of a season with a sentence of its own is not counted here a second time.
  const unknown = matches.filter(
    (match) =>
      match.status === 'result_unknown' &&
      countsFor(match.competition, choice) &&
      !(countsFor(match.competition, 'league') && gaps.seasons.includes(match.season ?? season ?? '')),
  ).length

  return missingData(played, played + unknown, 'de uitslag')
}

/**
 * The card Uitschieters of a season, on the theme page Verloop, with the extremes of the
 * matches that are counted: the biggest win and loss, the match with the most goals, and our
 * earliest and our last goal. Each is a part of a `DescriptionList`: its name, then the short
 * line of the match with its day. The match with the most goals has its goals as a figure
 * above that line, and a goal its minute, with the player above the match.
 * A line without a match is left out, and the card doesn't say so. The first three lines count
 * every played match and the two goals the matches whose goals are known; under the list a line
 * says what we miss: results we don't know, and the matches without known goals. Without a
 * played match it is a sentence (`noRecordsSentence`) and no list. Its heading and anchor are
 * those of the card of all seasons (`AllSeasonsExtremesCard`). On Verloop, which counts every
 * match of the season, a line says so. With a played match the card ends with a link to that
 * card on Records.
 */
export function ExtremesCard({
  competition,
  gaps = noLeagueGaps,
  matches,
  recordAddresses,
  season,
}: {
  competition: CompetitionChoice
  /** The league results the table has and we don't (see `leagueGapsOf`). */
  gaps?: LeagueGaps | undefined
  matches: PublicMatch[]
  /** The pages of the season's matches, by `<competition>|<round>`: the lines link to them. */
  recordAddresses?: RecordAddresses | undefined
  season?: string | undefined
}) {
  const { biggestLoss, biggestWin, earliestGoal, known, latestGoal, mostGoals, played } = extremesOf(
    matches,
    competition,
  )
  const lines = [
    { match: biggestWin, name: 'Grootste zege' },
    { match: biggestLoss, name: 'Grootste nederlaag' },
    { match: mostGoals, name: 'Meeste doelpunten' },
    { goal: earliestGoal, match: earliestGoal?.match, name: 'Vroegste doelpunt' },
    { goal: latestGoal, match: latestGoal?.match, name: 'Laatste doelpunt' },
  ]
  const shown = lines.flatMap(({ goal, match, name }) => (match === undefined ? [] : [{ goal, match, name }]))

  return (
    <Card aria-labelledby={extremesCard.id} shareable={imageCredit(played > 0, season, matches)} surface="soft">
      <Heading anchor id={extremesCard.id} level={2}>
        {extremesCard.name}
      </Heading>
      {played === 0 ? (
        <Text>{noRecordsSentence(matches, competition, season === undefined ? 'dit seizoen' : season)}</Text>
      ) : (
        <>
          <DescriptionList stacked>
            {shown.map(({ goal, match, name }) => {
              const page = recordAddresses?.get(`${match.competition}|${match.round}`)
              const line = <MatchWithDay href={page} match={match} />

              if (goal !== undefined) {
                return <DescriptionList.Record {...goalRecord(goal, line)} key={name} term={name} />
              }

              // The result says how big a win or loss was, so only the goals are a figure.
              return name === 'Meeste doelpunten' ? (
                <DescriptionList.Record
                  {...goalsFigure(match)}
                  holders={[{ key: match.matchDate, name: line }]}
                  key={name}
                  term={name}
                />
              ) : (
                <DescriptionList.Item key={name} term={name}>
                  <Text>{line}</Text>
                </DescriptionList.Item>
              )
            })}
          </DescriptionList>
          <DataLine
            limits={competition === 'all' ? ['alle wedstrijden'] : []}
            missing={[
              ...gaps.sentences,
              missingResults(matches, competition, played, { gaps, season }),
              known > 0 && missingData(known, played, 'het vroegste en laatste doelpunt'),
            ]}
          />
          <CardLink href={`${recordsPath}#${extremesCard.id}`}>Naar de records van alle seizoenen</CardLink>
        </>
      )}
    </Card>
  )
}

/** Below this many goals with a minute, a spread over six quarters says nothing. */
const quarterChartMinimum = 8

/** The chart of the quarters is taller than the default, so that bars of one goal differ. */
const quarterChartHeight = { '--hf-bar-chart-height': '9rem' } as CSSProperties

/**
 * The card of a theme page with the goals of sc Heerenveen and of its opponents per quarter of
 * an hour: a bar chart with two bars on each quarter, for and against, on one scale, with the
 * number above each bar, a key above it and a sentence on the last quarter (see
 * `lastQuarterSentence`). Under them are the same numbers in two tables, a half each, side by
 * side where they fit, which is what a screen reader gets, because the chart and its key are
 * hidden from it. Under the tables two lines say the goals after the 80th minute and in
 * stoppage time, for and against (see `lateGoalsOf`), which count in the same matches and
 * follow the switch. They are plain text and say 0 when there is none. The last line says of
 * how many matches we don't know the minutes, because a match without known goals has none,
 * and, when a match went to extra time, that extra time is left out.
 *
 * Without a goal with a minute it is a sentence for visitors (see `noTimedGoals`), and below
 * `quarterChartMinimum` goals a sentence with how many there are; neither has a chart, a table
 * or a button for an image.
 */
export function GoalsPerQuarterCard({
  competition,
  matches,
  season,
  since,
}: {
  competition: CompetitionChoice
  matches: PublicMatch[]
  season?: string | undefined
  since?: string | undefined
}) {
  const { conceded, extraTime, known, played, scored } = goalsPerQuarter(matches, competition)
  const { late, stoppage } = lateGoalsOf(matches, competition)
  const goalsFor = scored.reduce((sum, count) => sum + count, 0)
  const goalsAgainst = conceded.reduce((sum, count) => sum + count, 0)
  const goals = goalsFor + goalsAgainst
  const charted = goals >= quarterChartMinimum
  const sentence = lastQuarterSentence(scored, conceded)
  const swatches = {
    conceded: <BarChart.Swatch tone="negative" />,
    scored: <BarChart.Swatch tone="positive" />,
  }

  return (
    <Card
      aria-labelledby="doelpunten-per-kwartier"
      shareable={imageCredit(charted, scopeOf(season, since), matches)}
      surface="strong"
    >
      <Heading anchor id="doelpunten-per-kwartier" level={2}>
        Doelpunten per kwartier
      </Heading>
      {goals === 0 ? (
        <Text>{noTimedGoals({ known, played, season, timed: hasTimedGoals(matches, competition) })}</Text>
      ) : !charted ? (
        <Text>
          {`Van ${formatNumber(goals)} ${goals === 1 ? 'doelpunt' : 'doelpunten'} kennen we de minuut: `}
          {`${formatNumber(goalsFor)} voor en ${formatNumber(goalsAgainst)} tegen.`}
        </Text>
      ) : (
        <>
          <Text aria-hidden="true">
            {swatches.scored}
            voor
            <BarChart.Swatch style={{ marginInlineStart: '1rem' }} tone="negative" />
            tegen
          </Text>
          <BarChart
            axis={{ labels: quarterLabels.map((text, index) => ({ at: index + 0.5, text })) }}
            bars={scored.map((value, index): BarChartPair => [
              { label: formatNumber(value), tone: 'positive', value },
              { label: formatNumber(conceded[index] ?? 0), tone: 'negative', value: conceded[index] ?? 0 },
            ])}
            max={Math.max(...scored, ...conceded)}
            style={quarterChartHeight}
            tight
          />
          {sentence === undefined ? null : <Text>{sentence}</Text>}
          {/* Two halves side by side; where they don't fit, one under the other. */}
          <DataTable.Group pair>
            {quarterHalves.map(({ from, half, name }) => (
              <DataTable
                caption={`Doelpunten van sc Heerenveen en van de tegenstanders per kwartier, ${half}`}
                columns={[
                  name,
                  { marker: swatches.scored, name: 'voor' },
                  { marker: swatches.conceded, name: 'tegen' },
                ]}
                contextRowHeaders
                key={name}
                rows={quarterLabels.slice(from, from + 3).map((label, index) => ({
                  cells: [scored[from + index] ?? 0, conceded[from + index] ?? 0],
                  header: label,
                }))}
                // A series in its own order, from the first quarter to the last: no sorting.
                sortable={false}
              />
            ))}
          </DataTable.Group>
          <Text>
            {`Na de 80e minuut: ${formatNumber(late.scored)} voor, ${formatNumber(late.conceded)} tegen. `}
            {`In blessuretijd: ${formatNumber(stoppage.scored)} voor, ${formatNumber(stoppage.conceded)} tegen.`}
          </Text>
          <BasedOn
            known={known}
            missing={[
              extraTime &&
                'Doelpunten in de verlenging tellen niet mee in de grafiek en de tabellen, wel in de zinnen erboven.',
            ]}
            played={played}
            what="de minuten van de doelpunten"
          />
        </>
      )}
    </Card>
  )
}

/**
 * The sentence on the last quarter, when it alone has the most goals: for and against, only
 * ours, or only against us. Nothing otherwise, and a shared highest quarter is not the most.
 */
function lastQuarterSentence(scored: number[], conceded: number[]) {
  const last = scored.length - 1
  const most = (counts: number[]) => counts.every((count, index) => index === last || count < (counts[last] ?? 0))
  const lastOf = (counts: number[]) => formatNumber(counts[last] ?? 0)
  const totalOf = (counts: number[]) => formatNumber(counts.reduce((sum, count) => sum + count, 0))
  const ours = most(scored)
  const theirs = most(conceded)

  if (ours && theirs) {
    return `Het laatste kwartier levert de meeste doelpunten op: ${lastOf(scored)} voor en ${lastOf(conceded)} tegen.`
  }

  if (ours) return `We scoorden het vaakst in het laatste kwartier: ${lastOf(scored)} van de ${totalOf(scored)}.`

  if (theirs) {
    return `We kregen de meeste tegendoelpunten in het laatste kwartier: ${lastOf(conceded)} van de ${totalOf(conceded)}.`
  }

  return undefined
}

/** The cells of a row of the tables of the card on how the matches go. */
const flowCells = (row: FlowRow, withPoints: boolean) => [
  row.matches,
  row.won,
  row.drawn,
  row.lost,
  ...(withPoints ? [row.points] : []),
]

/**
 * The columns are icons, because five columns with whole words are wider than a phone
 * and than the sidebar of a small desktop. The legend under the two sentences explains them,
 * with the same icons and words as every other table (`tableColumns`).
 */
export const flowColumns = [
  tableColumns.played,
  tableColumns.won,
  tableColumns.drawn,
  tableColumns.lost,
  tableColumns.points,
] as const

/**
 * The last line of a card that counts the Eredivisie alone, whatever the switch between all
 * the matches and the Eredivisie, because it rests on a table or on rounds of that league: our
 * place per round, and cards of the page of a club.
 */
export function EredivisieOnly() {
  return <DataLine limits={['alleen de Eredivisie']} />
}

/** A number with a comma and two decimals, as in 1,83, or a dash when there is no match. */
export const perMatch = (value: number | undefined) => (value === undefined ? '–' : formatNumber(value, 2))

/**
 * The card of a theme page with the visitors at the home matches of the season: a bar
 * for each home match, in the order of the days, and under it two sentences with the average
 * and the largest number, and a table with every match. The chart is hidden from a screen
 * reader, which gets the sentences and the table. A match still to be played is an empty
 * place, so the chart shows the whole season. A match with an unknown number is an empty place
 * too, and one without an audience a stub.
 */
export function AttendanceCard({
  competition,
  matches,
  season,
}: {
  competition: CompetitionChoice
  matches: PublicMatch[]
  season?: string | undefined
}) {
  const { average, highest, known, max, slots, ticks } = attendanceOf(matches, competition)
  const withNumbers = slots.some((slot) => slot.attendance !== null)
  const played = slots.filter((slot) => slot.match.status === 'played').length
  // A match without an audience has a number, 0, so only a match without one is unknown.
  const numbered = slots.filter((slot) => slot.match.status === 'played' && slot.attendance !== null).length
  const heading = (
    <Heading anchor id="toeschouwers" level={2}>
      Toeschouwers
    </Heading>
  )
  const card = (children: ReactNode, shareable = false) => (
    <Card aria-labelledby="toeschouwers" shareable={imageCredit(shareable, season, matches)}>
      {heading}
      {children}
    </Card>
  )

  if (slots.length === 0) {
    return card(
      <Text>
        {season === undefined
          ? 'We hebben nog geen thuiswedstrijden van dit seizoen.'
          : `Van ${season} hebben we geen thuiswedstrijden.`}
      </Text>,
    )
  }

  if (known === 0) {
    return card(
      <Text>
        {withNumbers
          ? 'Alle thuiswedstrijden waarvan we het aantal kennen, waren zonder publiek.'
          : season === undefined
            ? 'We hebben van dit seizoen nog geen toeschouwersaantallen.'
            : `Van ${season} hebben we geen toeschouwersaantallen.`}
      </Text>,
    )
  }

  // A season that is over has no matches left to play.
  const notPlayed = season === undefined ? 'Nog niet gespeeld' : 'Niet gespeeld'
  // A match without a number sorts last, whichever way the column is sorted.
  const unknownSlot = ({ attendance, match }: (typeof slots)[number]) =>
    match.status === 'result_unknown' || (match.status === 'played' && attendance === null)
  const cell = (slot: (typeof slots)[number]): DataTableCell => {
    const { attendance, match } = slot

    return unknownSlot(slot)
      ? { missing: 'niet bekend' }
      : match.status !== 'played' || attendance === null
        ? { sortValue: null, text: notPlayed, wraps: true }
        : attendance === 0
          ? { sortValue: 0, text: 'Zonder publiek', wraps: true }
          : { sortValue: attendance, text: formatNumber(attendance) }
  }

  const crowdTable = (
    <DataTable
      caption={`Het aantal toeschouwers bij elke thuiswedstrijd van sc Heerenveen ${whenOf(season)}`}
      // The matches sort on their day, not on the words of the row.
      columns={[
        // A soft hyphen: with large text on a phone the header breaks as "Wed-strijd" (#2981).
        { date: true, name: 'Wed\u00adstrijd' },
        ...(competition === 'all' ? [{ more: true, name: 'Competitie' }] : []),
        'Aantal',
      ]}
      contextRowHeaders
      legend={legendOf([], [slots.some(unknownSlot) && unknownCrowdDash])}
      rows={slots.map((slot) => {
        const header = `${formatTableDay(slot.match.matchDate)}, ${slot.match.opponent}`

        return {
          cells: [...(competition === 'all' ? [slot.match.competition] : []), cell(slot)],
          // A month and the name of a club stay whole: a table that is then too wide scrolls
          // in its own block (#3037).
          display: <WholeWords>{header}</WholeWords>,
          header,
          // The days sort by the date, not by the words of the day.
          sortHeader: slot.match.matchDate,
        }
      })}
    />
  )

  return card(
    <>
      <BarChart
        axis={{ title: 'Thuiswedstrijd' }}
        bars={slots.map(({ attendance }) => (attendance === null ? null : { tone: 'plain', value: attendance }))}
        max={max}
        ticks={ticks}
        tickText={formatNumber}
      />
      <Text>
        {'Gemiddeld '}
        <Strong>{formatNumber(average ?? 0)}</Strong>
        {' toeschouwers per thuiswedstrijd.'}
        {highest && (
          <>
            {' Het meest: '}
            <Strong>{formatNumber(highest.attendance ?? 0)}</Strong>
            {`, tegen ${highest.match.opponent} op ${formatTableDay(highest.match.matchDate)}.`}
          </>
        )}
      </Text>
      <Disclosure summary="Per thuiswedstrijd">
        {/* Only a table of all competitions has a column for the button. */}
        {competition === 'all' ? (
          <DataTable.More about="kolommen van Toeschouwers">{crowdTable}</DataTable.More>
        ) : (
          crowdTable
        )}
      </Disclosure>
      <BasedOn known={numbered} noun={counted.homeMatches} played={played} what="het aantal toeschouwers" />
    </>,
    true,
  )
}

/**
 * Why a side of the card Thuis en uit without a match has a dash: we don't know the result of
 * what we played there, or we played nothing there, "yet" only in the season going on.
 */
function emptySideDash(
  matches: PublicMatch[],
  choice: CompetitionChoice,
  [home, away]: readonly [number, number],
  current: boolean,
) {
  const unknown = matches.some(
    (match) =>
      match.status === 'result_unknown' &&
      countsFor(match.competition, choice) &&
      ((home === 0 && isAtHome(match)) || (away === 0 && isAway(match))),
  )

  return unknown
    ? 'Een streepje: daar kennen we van geen wedstrijd de uitslag.'
    : `Een streepje: daar hebben we ${current ? 'nog ' : ''}geen wedstrijd gespeeld.`
}

/** The columns of the card Thuis en uit: an icon in the header and the word in the legend. */
const venueColumns = [tableColumns.home, tableColumns.away] as const

/**
 * The card of a theme page with how sc Heerenveen does at home and away, with a figure for the
 * matches, the points and the goals. With `barMinimum` played matches or more on both sides it
 * is a bar for each figure, home in blue and away in sand, as the figures of a match
 * (`MatchFigures`), with the table behind it for a screen reader. With a match on neutral
 * ground it is always bars, with a grey part for neutral ground between home and away. With
 * fewer matches and none there it is a table with a column for home and one for away. The
 * numbers come from the score of the played matches that are counted. The figures with the
 * points are only there when every one of them is a match of the Eredivisie, because the cup
 * gives no points. A side without a match has a dash where a number is divided, with a line
 * that says why, and a 0 where it is counted. Without a result it is a sentence for visitors.
 * `points` is how the card counts them: with two for a win in the season, or three over more
 * seasons with such a season among them, a line under the figures says so.
 */
export function HomeAwayCard({
  competition,
  gaps = noLeagueGaps,
  matches,
  points = threePoints,
  search,
  season,
  since,
  surface,
}: {
  competition: CompetitionChoice
  /** The league results the table has and we don't (see `leagueGapsOf`). */
  gaps?: LeagueGaps | undefined
  matches: PublicMatch[]
  points?: PointsCount
  /** The links to the matches behind the figures, in the search of matches. */
  search?: MatchLinks | undefined
  season?: string | undefined
  since?: string | undefined
  /** Soft in a column beside the main content. */
  surface: 'default' | 'soft'
}) {
  const { away, home, leagueOnly, neutral, total } = homeAwayOf(matches, competition, points.perWin)
  const figure = (label: string, value: (side: HomeAwayTally) => number | undefined, unit?: 'average') => ({
    label,
    unit,
    value,
  })
  // A fixed series of figures in an order that tells a story: the bars and the table share it.
  const figures = [
    figure('Gespeeld', (side) => side.played),
    figure('Gewonnen', (side) => side.won),
    figure('Gelijk', (side) => side.drawn),
    figure('Verloren', (side) => side.lost),
    // The cup gives no points, so these rows need a league match for every match.
    ...(leagueOnly
      ? [figure('Punten', (side) => side.points), figure('Puntengemiddelde', (side) => side.pointsPerMatch, 'average')]
      : []),
    figure('Doelpunten voor', (side) => side.goalsFor),
    figure('Doelpunten tegen', (side) => side.goalsAgainst),
    figure('Doelpuntengemiddelde', (side) => side.goalsPerMatch, 'average'),
    figure('De nul gehouden', (side) => side.cleanSheets),
  ]
  // With a few matches on a side the figures say too little to draw: then a table. A match on
  // neutral ground is a third side, which only the bars have (#2966).
  const onNeutral = neutral.played > 0
  const bars = onNeutral || (home.played >= barMinimum && away.played >= barMinimum)
  const caption = `De uitslagen van sc Heerenveen thuis${onNeutral ? ', op neutraal terrein' : ''} en uit ${whenOf(season, since)}`
  // Why a side without a match has a dash, under the table or the bars.
  const dashNote =
    [home, away].some((side) => side.played === 0) &&
    emptySideDash(matches, competition, [home.played, away.played], season === undefined && since === undefined)

  return (
    <Card
      aria-labelledby="thuis-en-uit"
      shareable={imageCredit(total.played > 0, scopeOf(season, since), matches)}
      surface={surface}
    >
      <Heading anchor id="thuis-en-uit" level={2}>
        Thuis en uit
      </Heading>
      {total.played === 0 ? (
        <Text>{noResultsSentence(season)}</Text>
      ) : (
        <>
          {bars ? (
            <>
              <MatchFigures
                away={{ name: 'Uit', tone: 'away' }}
                caption={caption}
                home={{ name: 'Thuis', tone: 'ours' }}
                neutral={onNeutral ? { name: 'Neutraal', tone: 'neutral' } : undefined}
                rows={figures.map(({ label, unit, value }) => ({
                  away: value(away),
                  home: value(home),
                  label,
                  ...(onNeutral ? { neutral: value(neutral) } : {}),
                  ...(unit === undefined ? {} : { unit }),
                }))}
              />
              <SignLegend notes={[dashNote]} />
            </>
          ) : (
            <DataTable
              caption={caption}
              columns={['Onderdeel', ...venueColumns]}
              legend={legendOf(venueColumns, [dashNote])}
              rows={figures.map(({ label, unit, value }) => ({
                cells: [home, away].map((side) => (unit === 'average' ? perMatch(value(side)) : (value(side) ?? 0))),
                header: label,
              }))}
              sortable={false}
            />
          )}
          <DataLine missing={[leagueOnly && pointsSentence(points), ...gaps.sentences]} />
          {/* Over all seasons the search behind these would find hundreds of matches. */}
          {since === undefined && (
            <>
              <MatchSearchLink link={search?.venue('thuis')} what="thuis" />
              <MatchSearchLink link={search?.venue('uit')} what="uit" />
            </>
          )}
        </>
      )}
    </Card>
  )
}

/**
 * The block of the homepage with the previous and the next match in one list, and a link to the
 * page with them all. The lines are the top ones of Uitslagen and Programma on that page, drawn
 * by the same `MatchLines`. Without matches it says so in a sentence for visitors.
 */
export function MatchesCard({
  data,
  liveRecords,
  now,
  previewAddresses,
  recordAddresses,
}: {
  data: MatchData
  /** The matches that are live (see `MatchLines`). */
  liveRecords?: ReadonlySet<string> | undefined
  now: Date
  /** The addresses of the Voorbeschouwing of the matches still scheduled (see `MatchLines`). */
  previewAddresses?: ReadonlyMap<string, string> | undefined
  /** The addresses of the pages of the matches that have one (see `MatchLines`). */
  recordAddresses?: RecordAddresses | undefined
}) {
  const { next, previous } = overviewOf(data.matches, now)
  const shown = [previous, next].filter((match) => match !== undefined)

  return (
    <Card aria-labelledby="uitslag-en-programma" surface="soft">
      <Heading id="uitslag-en-programma" level={2}>
        Wedstrijden
      </Heading>
      {shown.length === 0 ? (
        <Text>We hebben het programma nog niet gevonden. Kijk straks nog eens.</Text>
      ) : (
        <MatchLines
          liveRecords={liveRecords}
          matches={shown}
          now={now}
          previewAddresses={previewAddresses}
          recordAddresses={recordAddresses}
        />
      )}
      <CardLink href="/wedstrijden">Alle wedstrijden</CardLink>
    </Card>
  )
}

/**
 * The card of the theme page Resultaten on how the matches of the choice go: what happens after
 * the first goal and after the score at half-time, each as a table of results and points, and
 * under them in how many matches sc Heerenveen won after trailing and did not win after
 * leading. Under those, sentences say of how many matches we don't know the goals, and of how
 * many the first goal, because both clubs scored in the same minute. It counts the matches of
 * the competition chosen, of one season or, with `since`, of all seasons, and says which under
 * the tables; `points` is how it counts them (see `HomeAwayCard`). The points are only there
 * when every counted match is a match of the league.
 *
 * When we know the minutes of the goals of under half of the matches of the choice (#2712), the
 * card is one sentence and the line naming the competition, without tables: figures over a few
 * matches say nothing about a season. Exactly half keeps the tables.
 *
 * The two tables stand next to each other where the card is wide enough (see DataTable.More,
 * without its button: every column fits on a phone),
 * and the rows of the first one are Wij and Zij: its header, Eerste doelpunt, says the rest,
 * and the short names leave room for both tables. `points` is how the season counted them,
 * which a line under the tables says for a season that gave two points for a win.
 */
export function MatchFlowCard({
  competition = 'all',
  matches,
  points = threePoints,
  season,
  since,
  surface,
}: {
  competition?: CompetitionChoice
  matches: PublicMatch[]
  points?: PointsCount
  season?: string | undefined
  since?: string | undefined
  /** White in a wide column. */
  surface: 'default' | 'soft'
}) {
  const { atHalfTime, firstGoal, known, leagueOnly, notWonAfterLead, played, unknownFirstGoal, wonAfterTrailing } =
    matchFlowOf(matches, points.perWin, competition)
  // A cup tie gives no points, so they only stand where every counted match is of the league.
  const columns = leagueOnly ? flowColumns : flowColumns.filter((column) => column !== tableColumns.points)
  const counts = competitionWords(
    competition,
    matches.map((match) => match.competition),
  )
  // A season that is over names itself where a sentence says that something did not happen,
  // once: the sentence after one that named it does not repeat it.
  const noWinAfterTrailing =
    season === undefined
      ? 'Na een achterstand wonnen we nog geen wedstrijd. '
      : `In ${season} wonnen we na een achterstand geen wedstrijd. `
  const noneDroppedAfterLead =
    season === undefined
      ? 'Na een voorsprong lieten we nog geen winst liggen.'
      : `Na een voorsprong lieten we ${wonAfterTrailing === 0 ? '' : `in ${season} `}geen winst liggen.`

  // Also without a single known match, when there are no matches at all.
  const tooFew = known === 0 || known * 2 < played

  return (
    <Card
      aria-labelledby="hoe-de-wedstrijden-verlopen"
      shareable={imageCredit(!tooFew, scopeOf(season, since), matches)}
      surface={surface}
    >
      <Heading anchor id="hoe-de-wedstrijden-verlopen" level={2}>
        Hoe de wedstrijden verlopen
      </Heading>
      {tooFew ? (
        <Text>
          {known === 0
            ? noTimedGoals({ known, played, season, since, timed: hasTimedGoals(matches, competition) })
            : `Van maar ${formatNumber(known)} van de ${formatNumber(played)} wedstrijden kennen we de minuten van de doelpunten.`}
        </Text>
      ) : (
        <>
          {/* Every column always shows, so no button: only the two tables side by side. */}
          <DataTable.More beside button={false}>
            <DataTable
              caption="Wat er gebeurt na het eerste doelpunt"
              // A soft hyphen: the header may break as "doel-punt", only to fit (#2981).
              columns={['Eerste doel\u00adpunt', ...columns]}
              rows={[
                { cells: flowCells(firstGoal.ours, leagueOnly), header: 'Wij' },
                { cells: flowCells(firstGoal.opponent, leagueOnly), header: 'Zij' },
              ]}
              // Two rows in their own order: no sorting.
              sortable={false}
            />
            <DataTable
              caption="Wat er gebeurt na de stand bij rust"
              columns={['Stand bij rust', ...columns]}
              legend={tableLegend(columns)}
              rows={[
                { cells: flowCells(atHalfTime.ahead, leagueOnly), header: 'Voor' },
                { cells: flowCells(atHalfTime.level, leagueOnly), header: 'Gelijk' },
                { cells: flowCells(atHalfTime.behind, leagueOnly), header: 'Achter' },
              ]}
              // Three rows in their own order, from ahead to behind: no sorting.
              sortable={false}
            />
          </DataTable.More>
          <Text>
            {wonAfterTrailing === 0
              ? noWinAfterTrailing
              : `Na een achterstand wonnen we ${wonAfterTrailing === 1 ? '1 wedstrijd' : `${formatNumber(wonAfterTrailing)} wedstrijden`}. `}
            {notWonAfterLead === 0
              ? noneDroppedAfterLead
              : `Na een voorsprong haalden we in ${notWonAfterLead === 1 ? '1 wedstrijd' : `${formatNumber(notWonAfterLead)} wedstrijden`} geen winst.`}
          </Text>
        </>
      )}
      <DataLine
        missing={[
          `Telt de gespeelde wedstrijden met een uitslag in ${counts}.`,
          !tooFew && leagueOnly && pointsSentence(points),
          !tooFew && missingData(known, played, 'de minuten van de doelpunten'),
          !tooFew &&
            unknownFirstGoal > 0 &&
            `Van ${unknownFirstGoal === 1 ? '1 wedstrijd' : `${formatNumber(unknownFirstGoal)} wedstrijden`} kennen we het eerste doelpunt niet.`,
        ]}
      />
    </Card>
  )
}

/**
 * The legend under a list of `MatchLine`s: the full words of the abbreviations in use, and
 * nothing when there are none. A title only shows under a mouse, so the words are text.
 */
export function MatchLegend({ matches }: { matches: readonly MatchLineMatch[] }) {
  const shootOut = matches.some(hasShootOut)
  // A shoot-out is written without "n.v.", unless the score after 90 minutes follows it.
  const extraTime = matches.some((match) => match.extraTime && (!hasShootOut(match) || hasAfterNinety(match)))
  const goals = matches.flatMap((match) => match.goals)
  const items = [
    extraTime && signs.extraTime,
    shootOut && signs.shootOut,
    goals.some((goal) => goal.ownGoal) && signs.ownGoal,
    goals.some((goal) => goal.penalty) && signs.penalty,
  ].filter((item) => item !== false)

  return <SignLegend items={items} />
}

/**
 * A list of matches, each as a line with its own day or time: the one function that draws a
 * match on the homepage and on the page Wedstrijden. A line names its competition, unless
 * `withCompetition` is false, for a list under a heading that names it already. A match that
 * has not begun (Programma) has the stadium, the spectators and the referee under the clubs,
 * and one that has (Uitslagen) has not, unless it was played on neutral ground. The legend
 * under the list holds only the abbreviations of these matches.
 */
export function MatchLines({
  announcements = [],
  gameLinks,
  liveRecords,
  matches,
  now,
  previewAddresses,
  recordAddresses,
  withCompetition = true,
}: {
  /**
   * The matches that are drawn and have no opponent yet (#1980, see `announcementsAhead`).
   * Each is a line between the matches, by its date, with no link.
   */
  announcements?: readonly PublicMatchAnnouncement[]
  /**
   * The links to the games of Fans that are open, by `<competition>|<round>` (see
   * `openGameLinks`): they stand under the line of their match.
   */
  gameLinks?: ReadonlyMap<string, readonly GameLinkItem[]> | undefined
  /**
   * The matches that are live, by `<competition>|<round>` (see `getLiveRecords`): the link of
   * their line is named "live verslag" for a screen reader.
   */
  liveRecords?: ReadonlySet<string> | undefined
  matches: PublicMatch[]
  now: Date
  /**
   * The addresses of the Voorbeschouwing of the matches that are still scheduled, by
   * `<competition>|<round>` (see `getPreviewAddresses`). The line of a match in it is the link
   * to the Voorbeschouwing, unless the match has a record: its page is then the record's.
   */
  previewAddresses?: ReadonlyMap<string, string> | undefined
  /**
   * The addresses of the pages of the matches that have one, by `<competition>|<round>` (see
   * `getRecordAddresses`). The line with the clubs of a match in it is the link to its page;
   * the others are plain text.
   */
  recordAddresses?: RecordAddresses | undefined
  withCompetition?: boolean
}) {
  const lines = matches.map((match) => {
    const key = `${match.competition}|${match.round}`
    const recordHref = recordAddresses?.get(key)
    const previewHref = recordHref === undefined ? previewAddresses?.get(key) : undefined
    const withDetails = !hasBegun(match, now)

    return {
      matchDate: match.matchDate,
      node: (
        <List.Item key={`${match.competition}-${match.round}`}>
          <MatchLine
            attendance={withDetails ? match.attendance : undefined}
            live={liveRecords?.has(key) === true}
            match={match}
            now={now}
            preview={previewHref !== undefined}
            recordHref={recordHref ?? previewHref}
            referee={withDetails ? match.referee : undefined}
            withCompetition={withCompetition}
            withStadium={withDetails}
          />
          <GameLinks items={gameLinks?.get(key) ?? []} />
        </List.Item>
      ),
    }
  })
  // Each announcement goes before the first match of a later day. The matches keep the order
  // they came in, and the announcements are only for Programma, which runs from early to late.
  for (const announced of announcements) {
    const later = lines.findIndex((line) => line.matchDate > announced.matchDate)

    lines.splice(later === -1 ? lines.length : later, 0, {
      matchDate: announced.matchDate,
      node: (
        <List.Item key={`aankondiging-${announced.competition}-${announced.round}`}>
          <Match
            {...matchMoment({ ...announced, status: 'scheduled' }, now)}
            competition={withCompetition ? announced.competition : undefined}
            home={announced.home}
            opponent={announced.opponent}
            round={announced.round}
            stadium={announced.stadium}
            status="scheduled"
          />
        </List.Item>
      ),
    })
  }

  return (
    <>
      <List role="list">{lines.map((line) => line.node)}</List>
      <MatchLegend matches={matches} />
    </>
  )
}

/** The words of the totals table, which the table per round uses too. */
const outcomeWord: Record<FormResult, string> = { G: 'Gelijk', V: 'Verlies', W: 'Winst' }

/**
 * The card of a theme page with the season in the league as a chart of bars, one for each
 * match played. The chart is hidden from a screen reader, which gets the same numbers in the
 * table per round, in a fold: the result, the points and the average of each round, which are
 * the numbers the tooltip of the line gives. The cup ties don't count. Without a result it is a
 * sentence for visitors and no chart. `points` is how the season counted them: the chart, its
 * key and the table follow it. With a `comparison`, only of a season that is over, the season
 * before is the dotted line of the chart, and its numbers are text too: a sentence with the
 * points after the same number of matches, and a column of the table.
 */
export function SeasonCard({
  comparison,
  matches,
  points = threePoints,
  season,
  surface,
}: {
  /** The season before, held against this one (see `seasonComparisonOf`). */
  comparison?: SeasonComparison | undefined
  matches: PublicMatch[]
  points?: PointsCount
  season?: string | undefined
  /** White in a wide column. */
  surface: 'default' | 'warm'
}) {
  const results = leagueResultsOf(matches)
  const league = leagueOf(matches)
  // The chart has a place for each match of the league, also one still to be played, and never
  // fewer than the 34 of the Eredivisie. A cancelled match is never played.
  const places = Math.max(
    leagueMatches,
    matches.filter((match) => countsFor(match.competition, 'league') && match.status !== 'cancelled').length,
  )
  // The same function as the line of the chart, so the table and the tooltip agree.
  const { perWin } = points
  const averages = averagesOf(results, undefined, perWin)
  // The season before is counted with the points of this season, as its dotted line is.
  const before = comparison === undefined ? [] : averagesOf(comparison.previousResults, undefined, perWin)
  const rounds = Math.max(results.length, comparison?.previousResults.length ?? 0)
  // The short headers of the averages, which the legend under the table says in full.
  const averageColumns = [
    { abbreviation: 'Gem', name: 'Gemiddelde' },
    ...(comparison === undefined
      ? []
      : [
          // On a phone of 320 pixels the season before waits behind "Toon meer" (#2981).
          {
            abbreviation: comparison.previous.slice(2),
            more: 'tiny' as const,
            name: `Gemiddelde in ${comparison.previous}`,
          },
        ]),
  ]
  // The points follow from the result, so on a phone they are the first to wait (#2981).
  const pointsColumn = { ...tableColumns.points, more: 'narrowest' as const }
  // A round that one of the two seasons has no match for.
  const none = noMatch('geen wedstrijd')

  return (
    <Card aria-labelledby="vorm" shareable={imageCredit(results.length > 0, season, matches)} surface={surface}>
      <Heading anchor id="vorm" level={2}>
        Vorm
      </Heading>
      {results.length === 0 ? (
        <Text>{noResultsSentence(season, ' van de competitie')}</Text>
      ) : (
        <>
          <FormChart
            matches={places}
            pointsPerWin={perWin}
            previous={
              comparison === undefined
                ? undefined
                : { league: comparison.league, name: comparison.previous, results: comparison.previousResults }
            }
            results={results}
            season={comparison?.season}
          />
          {comparison !== undefined && <Text>{comparisonSentence(results, comparison, perWin)}</Text>}
          <Disclosure summary="Per speelronde">
            <DataTable.More about="kolommen van Per speelronde" bleed>
              <DataTable
                caption={`Uitslagen van sc Heerenveen ${whenOf(season)} per speelronde, met de punten en het gemiddelde aantal punten per wedstrijd over de laatste 5 wedstrijden${comparison === undefined ? '' : `, en dat gemiddelde in ${comparison.previous}`}`}
                columns={['Ronde', 'Uitslag', pointsColumn, ...averageColumns]}
                contextRowHeaders
                legend={legendOf(
                  [
                    pointsColumn,
                    // In small letters, as the words of every legend are.
                    ...averageColumns.map((column) => ({ ...column, name: column.name.toLowerCase() })),
                  ],
                  [
                    `Gem is het gemiddelde aantal punten per wedstrijd over de laatste 5 wedstrijden, zoals de lijn.${
                      comparison === undefined
                        ? ''
                        : ` ${comparison.previous.slice(2)} is hetzelfde gemiddelde in ${comparison.previous}, zoals de stippellijn.`
                    }`,
                    comparison !== undefined &&
                      rounds > Math.min(results.length, comparison.previousResults.length) &&
                      'Een streepje betekent dat er in die ronde geen wedstrijd was.',
                  ],
                )}
                rows={Array.from({ length: rounds }, (_, index) => {
                  const result = results[index]
                  const earlier = before[index]
                  const average = averages[index]

                  return {
                    cells: [
                      result === undefined ? none : outcomeWord[result],
                      result === undefined ? none : pointsOf(result, perWin),
                      average === undefined ? none : figureCell(average, formatAverage(average)),
                      ...(comparison === undefined
                        ? []
                        : [earlier === undefined ? none : figureCell(earlier, formatAverage(earlier))]),
                    ],
                    header: String(index + 1),
                  }
                })}
              />
            </DataTable.More>
          </Disclosure>
        </>
      )}
      <DataLine
        limits={[
          comparison?.league === undefined
            ? `alleen de ${league}`
            : `alleen de competitie: de ${league}, in ${comparison.previous} de ${comparison.league}`,
        ]}
        missing={[
          results.length > 0 &&
            comparison?.includesTwoPointSeasons === true &&
            pointsSentence({ includesTwoPointSeasons: true, perWin }),
        ]}
      />
    </Card>
  )
}

/** The cell of a round a season has no match for: a dash, and the reason it is spoken. */
const noMatch = (spoken: string): DataTableCell => ({ sortValue: null, spoken, text: '–' })

/** The letter, the word a screen reader says and the tone of a result, for a `MarkRow`. */
export const markOf: Record<FormResult, MarkRowMark> = {
  G: { label: 'gelijk', mark: 'G', tone: 'neutral' },
  V: { label: 'verlies', mark: 'V', tone: 'negative' },
  W: { label: 'winst', mark: 'W', tone: 'positive' },
}

const outcomeWords = { draw: 'gelijk', loss: 'verlies', win: 'winst' } as const

/** The three tables of the card, in the order of the chart: a table for each outcome. */
const outcomes = [
  { heading: 'Winst', outcome: 'win' },
  { heading: 'Gelijk', outcome: 'draw' },
  { heading: 'Verlies', outcome: 'loss' },
] as const

/**
 * The caption of the table over the latest five matches, which only a screen reader gets: what
 * it is, and the day of the last result in our data, which can be before the day of the table.
 */
export function lastFiveCaption(lastResultOn: string) {
  return `Stand over de laatste vijf wedstrijden op ${formatTableDay(lastResultOn)}`
}

/**
 * The card of the page Wedstrijden with how often each score was played, from the side of sc
 * Heerenveen: a bar with the matches won, drawn and lost, and a table for each of the three
 * with its scores, the most frequent first. The `matches` are the results the page lists, and
 * only the played ones with a score count. Without one it is a sentence. The page of a club
 * shows the same card (see `ScoreCountsView`).
 */
export function ScoreCountsCard({
  competition = 'all',
  listPath,
  matches,
  search,
  season,
  since,
  surface,
}: {
  competition?: CompetitionChoice
  /** The page with every score, for the card of all seasons. */
  listPath?: string | undefined
  matches: PublicMatch[]
  /** The links to the matches behind each score, in the search of matches. */
  search?: MatchLinks | undefined
  season?: string | undefined
  since?: string | undefined
  surface: 'default' | 'soft'
}) {
  const counts = scoreCountsOf(matches, competition)

  return (
    <ScoreCountsView
      anchored
      counts={counts}
      empty={noResultsSentence(season)}
      list={listPath === undefined ? undefined : { competition, path: listPath }}
      search={search}
      season={season}
      since={since}
      source={sourceOf(matches)}
      surface={surface}
    />
  )
}

/** The goals of the matches of a card in words. */
const goalsSentence = (goals: { against: number; for: number }) =>
  `Doelpunten: ${formatNumber(goals.for)} voor, ${formatNumber(goals.against)} tegen.`

/** How many matches the scores in `counts` come to. */
export const playedOfCounts = (counts: ScoreCount[]) => counts.reduce((sum, count) => sum + count.count, 0)

/** From this many matches on, a bar says more than the sentence in words. */
const barMinimum = 4

/** How we did in the matches of a card in words: "12 gewonnen, 4 gelijk en 3 verloren." */
const resultsSentence = (won: number, drawn: number, lost: number) =>
  `${formatNumber(won)} gewonnen, ${formatNumber(drawn)} gelijk en ${formatNumber(lost)} verloren.`

/**
 * A bar with numbers and its legend, with the `sentence` that says the same for a screen
 * reader: the bar and the legend are hidden from it.
 */
const ScoreBar = ({ parts, sentence }: { parts: (SplitBarPart & { label: string })[]; sentence: string }) => (
  <>
    <SplitBar numbers parts={parts} />
    <SplitBar.Legend parts={parts} />
    <Text className="hf-visually-hidden">{sentence}</Text>
  </>
)

/**
 * The characters of the longest score and of the longest count of a score, together: how long
 * a row of the tables of Uitslagen geteld can be, such as "11–0" and "138×".
 */
export const scoreRowLength = (counts: ScoreCount[]) =>
  Math.max(...counts.map(({ goalsAgainst, goalsFor }) => `${goalsFor}–${goalsAgainst}`.length)) +
  Math.max(...counts.map(({ count }) => `${formatNumber(count)}×`.length))

/**
 * What the card Uitslagen geteld and the page with all its scores show of the `counts`: a line
 * with the number of matches and how to read the scores, then a bar with the matches won,
 * drawn and lost (a sentence with fewer than `barMinimum`), and a table for each of the
 * three, side by side, the most frequent score first. The place of an outcome without a
 * score stays empty. With `cut` each table shows its most frequent scores and says the rest
 * in words (see `topWithTies`). The page of a club gives the `goals` of the same matches, which
 * get a second bar. `words` name the competition in the first line, and `children` stand under
 * the tables.
 */
export function ScoreCountsBody({
  children,
  counts,
  cut = false,
  goals,
  search,
  words,
}: {
  children?: ReactNode
  counts: ScoreCount[]
  cut?: boolean | undefined
  goals?: undefined | { against: number; for: number }
  /** The links to the matches behind each score: its row header becomes a link. */
  search?: MatchLinks | undefined
  words?: string | undefined
}) {
  const played = playedOfCounts(counts)
  const byOutcome = outcomes.map((column) => {
    // A stable sort: scores that were played as often keep the order of `countScores`.
    const rows = counts.filter((count) => count.outcome === column.outcome).sort((a, b) => b.count - a.count)

    return { ...column, rows, total: playedOfCounts(rows) }
  })
  const [won, drawn, lost] = byOutcome.map(({ total }) => total) as [number, number, number]
  const matchesLine = played === 1 ? '1 wedstrijd' : `${formatNumber(played)} wedstrijden`

  return (
    <>
      <Text appearance="meta">
        {`${matchesLine}${words === undefined ? '' : `, in ${words}`}. Onze doelpunten eerst, de vaakste uitslag bovenaan.`}
      </Text>
      {played < barMinimum ? (
        <Text>{resultsSentence(won, drawn, lost)}</Text>
      ) : (
        <ScoreBar
          parts={[
            { count: won, label: 'gewonnen', tone: 'positive' },
            { count: drawn, label: 'gelijk', tone: 'neutral' },
            { count: lost, label: 'verloren', tone: 'negative' },
          ]}
          sentence={resultsSentence(won, drawn, lost)}
        />
      )}
      {goals === undefined ? null : (
        <>
          <Heading level={3}>Doelpunten</Heading>
          <ScoreBar
            parts={[
              { count: goals.for, label: 'voor', tone: 'positive' },
              { count: goals.against, label: 'tegen', tone: 'negative' },
            ]}
            sentence={goalsSentence(goals)}
          />
        </>
      )}
      <DataTable.Group rowLength={scoreRowLength(counts)}>
        {byOutcome.map(({ heading, outcome, rows, total }) => {
          if (rows.length === 0) {
            return <DataTable.EmptyPlace key={outcome} />
          }

          const { shown, tied } = cut ? topWithTies(rows, ({ count }) => count) : { shown: rows, tied: undefined }

          return (
            <DataTable
              caption={`${heading}, ${formatNumber(total)} keer`}
              // The counts, such as "2×", say what they are, so their header is only for a
              // screen reader (#2721).
              columns={[heading, { hidden: true, name: 'keer' }]}
              key={outcome}
              others={
                tied === undefined
                  ? undefined
                  : `${shown.length === 0 ? '' : 'en '}${formatNumber(tied.items.length)} ${shown.length === 0 ? '' : 'andere '}uitslagen, elk ${formatNumber(tied.count)}×`
              }
              rows={shown.map((count) => {
                const label = `${count.goalsFor}–${count.goalsAgainst}`
                const link = search?.score(count.goalsFor, count.goalsAgainst, outcome)
                // A level score that is a win or a loss was decided by a shoot-out.
                const words =
                  outcome !== 'draw' && count.goalsFor === count.goalsAgainst
                    ? `${outcomeWords[outcome]} na strafschoppen`
                    : outcomeWords[outcome]

                return {
                  cells: [`${formatNumber(count.count)}×`],
                  header: label,
                  // The outcome belongs to the name of the link, and without one it
                  // follows the score for a screen reader.
                  ...(link === undefined
                    ? { note: words }
                    : {
                        display: rowLinkText(label, link, `met ${label}, ${words}`),
                        href: link.href,
                      }),
                }
              })}
              // The outcomes are one list in three tables, so none of them sorts.
              sortable={false}
            />
          )
        })}
      </DataTable.Group>
      {children}
    </>
  )
}

/**
 * The card "Uitslagen geteld" for the `counts` it is given, which the page of the matches and
 * the page of a club share (see `ScoreCountsBody` for what it shows). `empty` is the sentence
 * for no played match. A card with a `list` cuts its long tables and ends with a link to the
 * page with all of them; the card of one season has none, so it is always whole. The page of a
 * club gives `children`, which stand under the tables. The heading is an anchor (`anchored`)
 * where the page links to it, as Wedstrijden does; the anchors of a page are a promise, see
 * `src/anchors.ts`.
 */
export function ScoreCountsView({
  anchored = false,
  children,
  counts,
  empty,
  goals,
  list,
  search,
  season,
  since,
  source,
  surface = 'default',
}: {
  anchored?: boolean
  children?: ReactNode
  counts: ScoreCount[]
  empty: string
  goals?: undefined | { against: number; for: number }
  /** The page with every score, where a long card leads (see `isLongScoreList`). */
  list?: undefined | { club?: string; competition: CompetitionChoice; path: string }
  /** The links to the matches behind each score: its row header becomes a link. */
  search?: MatchLinks | undefined
  season?: string | undefined
  /** The first season of a card that counts all seasons, for the image. */
  since?: string | undefined
  /** Where the matches the counts are made from come from, for the credit under the image. */
  source?: MatchSource | undefined
  surface?: 'default' | 'soft' | undefined
}) {
  const played = playedOfCounts(counts)
  // Each score once: a level one that a shoot-out decided is in two tables.
  const scores = new Set(counts.map(({ goalsAgainst, goalsFor }) => `${goalsFor} for, ${goalsAgainst} against`)).size
  const cut = list !== undefined && isLongScoreList(counts)

  return (
    <Card
      aria-labelledby={scoreCountsCard.id}
      shareable={imageCredit(played > 0, scopeOf(season, since), source)}
      surface={surface}
    >
      {anchored ? (
        <Heading anchor id={scoreCountsCard.id} level={2}>
          {scoreCountsCard.name}
        </Heading>
      ) : (
        <Heading id={scoreCountsCard.id} level={2}>
          {scoreCountsCard.name}
        </Heading>
      )}
      {played === 0 ? (
        <Text>{empty}</Text>
      ) : (
        <>
          <ScoreCountsBody counts={counts} cut={cut} goals={goals} search={search}>
            {children}
          </ScoreCountsBody>
          {cut ? (
            <ListLink competition={list.competition} path={list.path}>
              {list.club === undefined
                ? `Alle ${formatNumber(scores)} uitslagen`
                : `Alle ${formatNumber(scores)} uitslagen tegen ${list.club}`}
            </ListLink>
          ) : null}
        </>
      )}
    </Card>
  )
}

/** The address of a Wikipedia page of a squad, on the Dutch or the English Wikipedia. */
export const squadPageHref = (title: string) =>
  `https://${isEnglishPage(title) ? 'en' : 'nl'}.wikipedia.org/wiki/${encodeURI(title.replaceAll(' ', '_'))}`

/**
 * The full credit for the page of the matches: the pages of Wikipedia the importer read, and
 * the last time it read them, in a card without a border or background to see, so its text
 * lines up with the text in the cards above. It is nothing when the importer has read none,
 * which can't be so with data that came from the importer.
 */
export function SourceCredit({
  data,
  edited,
  extraPages = [],
  fromStatsApi = false,
  otherSource,
  pages,
  season,
  source = wikipediaSource,
  squad,
}: {
  /** What of the page is under the licence, when it is not all of the match data. */
  data?: string | undefined
  edited: boolean
  /**
   * Pages of Wikipedia that data was typed in from by hand (#2725), so no reading time goes
   * with them.
   */
  extraPages?: { href: string; name: string }[]
  /**
   * Whether the page adds up figures from a record of TheStatsAPI (see `hasStatsApiRecord`).
   * The credit then names it, and the licence is for the results and goals alone.
   */
  fromStatsApi?: boolean
  /** A sentence about a second source for the fold, such as the one of a single match. */
  otherSource?: OtherSource
  pages: PublicWikipediaPage[]
  season: string
  /**
   * Where the matches on the page come from (see `sourceOf`). The pages of Wikipedia are also
   * the source of the table, so with them the credit names Wikipedia, and the archive of the
   * old fansite next to it when some matches come from it. Without a page of Wikipedia it is
   * the archive alone.
   */
  source?: MatchSource
  /**
   * The pages the squad of the season was read from, for the page Spelers, and whether a player
   * comes from Wikidata, which the credit then names with its licence (CC0). A page of the
   * squad of another season, such as the one it is compared with, says its `season`.
   */
  squad?: undefined | { pages: { readAt: Date; season?: string; title: string }[]; wikidata: boolean }
}) {
  const squadPages = (squad?.pages ?? []).map((page) => ({ ...page, season: page.season ?? season }))
  const dutchPagesOf = (of: string) =>
    squadPages.filter((page) => page.season === of && !isEnglishPage(page.title)).length
  const credited = [
    ...pages.map((page) => ({
      href: wikipediaUrl(page.title, page.language),
      name: creditName(page, season),
      readAt: page.readAt,
    })),
    ...squadPages.map((page) => ({
      href: squadPageHref(page.title),
      name: squadPageName(page.title, page.season, dutchPagesOf(page.season)),
      readAt: page.readAt,
    })),
  ]
  const [first, ...rest] = [
    ...credited,
    ...extraPages.filter((page) => !credited.some((one) => one.href === page.href)),
  ]

  if (first === undefined) {
    return null
  }

  // Pages typed in by hand have no reading time, so without others the fold says none.
  const lastRead =
    credited.length === 0 ? undefined : new Date(Math.max(...credited.map((page) => page.readAt.getTime())))
  const reading: { readAt: string; readAtDateTime: string } | { readAt?: never; readAtDateTime?: never } =
    lastRead === undefined ? {} : { readAt: formatReadAt(lastRead), readAtDateTime: lastRead.toISOString() }

  const secondSources = creditSourceProps(
    source.book,
    statsApiCreditProps(fromStatsApi, squadPages.length > 0 ? 'selectiegegevens' : undefined),
    otherSource,
  )

  return (
    <Card as="div" surface="transparent">
      <SourcesDisclosure
        {...(squadPages.length > 0 ? { data: 'gegevens' } : {})}
        {...(data === undefined ? {} : { data })}
        {...secondSources}
        archive={source.archive}
        edited={edited}
        pages={[first, ...rest]}
        {...reading}
        wikidata={squad?.wikidata === true}
      />
    </Card>
  )
}

/**
 * The line under the table of the current season when it may be behind (see `standingsLag`):
 * the matches of the season say whether a result is missing. It has the red of "Gegevens nog
 * niet beschikbaar" at a match. It is a temporary state, so the card's image leaves it out.
 * The sentence is here for both cards Stand.
 */
export function StandingsBehind({ matches, now }: { matches: PublicMatch[]; now: Date }) {
  return standingsLag(matches, now) ? (
    <Text appearance="meta" className="hf-text-missing" data-hf-card-share-skip="">
      Gegevens nog niet bijgewerkt
    </Text>
  ) : null
}

/**
 * The caption of the table, which only a screen reader gets: what it is, and the day it holds
 * for. `name` is what the card calls the table: `Eindstand` for a season that is over.
 */
export function standingsCaption(rows: PublicStandingsRow[], name = 'Stand') {
  const [first] = rows

  return first === undefined ? name : `${name} op ${formatTableDay(first.validOn)}`
}

/**
 * The block of the homepage with three clubs of the league table in its short form, with sc
 * Heerenveen in the middle if possible, and a link to the full table on the matches page.
 */
export function StandingsCard({ data, now }: { data: MatchData; now: Date }) {
  return (
    <Card aria-labelledby="stand-kort" surface="soft">
      <Heading id="stand-kort" level={2}>
        Stand
      </Heading>
      {data.standings.length === 0 ? (
        <Text>We hebben de stand nog niet gevonden. Kijk straks nog eens.</Text>
      ) : (
        <StandingsTable
          caption={standingsCaption(data.standings)}
          columns="compact"
          rows={standingsAround(data.standings)}
        />
      )}
      {data.standings.length > 0 && <StandingsBehind matches={data.matches} now={now} />}
      <CardLink href="/wedstrijden#stand">De volledige stand</CardLink>
      {(data.standings.length > 0 || data.matches.length > 0) && (
        <SourcesDisclosure compact lead="Wedstrijden en stand:" />
      )}
    </Card>
  )
}

/**
 * The card of a theme page with the streaks of sc Heerenveen in the matches that are
 * counted: a table with the six streaks, as they stand now and the longest of the season. The
 * streaks come from the score of every played match that is counted (see `streaksOf`).
 * Without a played match it is a sentence for visitors and no table.
 *
 * A season that is over (it has a `season`) has no column for how the streaks stand now: the
 * streak it ended with doesn't change any more and says little. Its texts name the season, not
 * "this season".
 *
 * With `saysEveryMatch`, a line under the table says that the card counts every match of the
 * season, as on the theme page Verloop, where the other cards count the league. It only goes
 * with the choice `all`. With a played match the card ends with a link to the card Reeksen on
 * Records.
 */
export function StreaksCard({
  competition,
  matches,
  saysEveryMatch = false,
  season,
}: {
  competition: CompetitionChoice
  matches: PublicMatch[]
  saysEveryMatch?: boolean
  season?: string | undefined
}) {
  const { played, streaks } = streaksOf(matches, competition)
  const over = season !== undefined
  const when = over ? `in ${season}` : 'dit seizoen'

  return (
    <Card aria-labelledby="reeksen" shareable={imageCredit(played > 0, season, matches)} surface="soft">
      <Heading anchor id="reeksen" level={2}>
        Reeksen
      </Heading>
      {played === 0 ? (
        <Text>{over ? `We hebben geen uitslagen ${when}.` : `We hebben nog geen uitslagen van ${when}.`}</Text>
      ) : (
        <>
          <Text appearance="meta">Aantal wedstrijden achter elkaar</Text>
          <DataTable
            caption={`De reeksen van sc Heerenveen in ${competitionNames(matches, competition)} ${when}`}
            columns={over ? ['Reeks', 'Langste'] : ['Reeks', 'Nu', 'Langste']}
            rows={streaks.map(({ current, label, longest }) => ({
              cells: over ? [longest] : [current, longest],
              header: label,
            }))}
          />
          {saysEveryMatch && <DataLine limits={['alle wedstrijden van het seizoen']} />}
          <CardLink href={`${recordsPath}#${recordStreaksCard.id}`}>Naar de reeksen door de jaren</CardLink>
        </>
      )}
    </Card>
  )
}

/**
 * The goal scorers of this season: a line under the heading for how many players scored, as on
 * the card of the clean sheets, then a table with a bar (its caption is for a screen reader
 * only), and a line when not every played match has its scorers, so nobody takes an incomplete
 * list for a complete one. Without a goal it is a sentence for visitors and no table.
 *
 * It is everybody who scored, as on the page Spelers. With `topOnly` it is the short form: the
 * top five (see topFiveOf), and the line says "De top 5 van 17 spelers die scoorden". The line
 * only says "top 5" when the list was cut: if nobody is left out, it counts the players, as
 * the full list does. A group on the edge that is too large is a sentence after the table, and
 * when that is the first group, the sentence is all there is.
 *
 * The page of a club has the short form, for the matches against that club (see
 * `ClubTopScorersCard`), but its texts are about a club and not
 * about a season: `scope` ends the caption ("van sc Heerenveen tegen FC Twente, in de
 * Eredivisie") and `empty` is the sentence for no goal. A season gets `season` and no `scope`,
 * a club the other way round, so the caption never says "undefined".
 */
export function TopScorers({
  competition,
  empty = 'We hebben nog geen doelpuntenmakers van dit seizoen. Kijk straks nog eens.',
  matches,
  minutes,
  note,
  partly,
  scope,
  scorerMatches,
  season,
  topOnly = false,
}: {
  competition: CompetitionChoice
  empty?: string
  matches: ScoredMatch[]
  /**
   * The minutes per goal of the scorers, by their id (see `scorerMinutesOf`), for the column
   * with that figure, which also makes the table sort. Without it the table has the goals only.
   */
  minutes?: ReadonlyMap<string, number> | undefined
  /** What the card says about its figures, after what we don't know, in the line of data. */
  note?: string | undefined
  /**
   * The sentence of a season whose scorers we know too few of (see `partlyKnownScorers`):
   * the table then has no places, and the sentence stands for the count and the line of data.
   */
  partly?: string | undefined
  /**
   * The matches each scorer scored in, by the id of the scorer (see `scorerMatchesOf`).
   * A row of a player who has some opens to show them; without this, no row opens.
   */
  scorerMatches?: ReadonlyMap<string, TopScorersTableMatch[]> | undefined
  /** The top five only, cut as every top five (see `topFiveOf`). */
  topOnly?: boolean
} & ({ scope: string; season?: undefined } | { scope?: undefined; season: string })) {
  const scorers = topScorersOf(matches, competition)
  const { left, shown } = topOnly ? topFiveOf(scorers) : { left: [], shown: scorers }
  const cut = shown.length < scorers.length
  const { known, played } = scorersCoverage(matches, competition)

  if (scorers.length === 0) {
    return <Text>{empty}</Text>
  }

  const rest =
    left[0] === undefined
      ? null
      : restSentence({
          after: shown.length > 0,
          amount: amountOf(left[0].goals, 'doelpunt', 'doelpunten'),
          count: left.length,
        })
  const count =
    partly ??
    (cut
      ? `De top ${topFivePlaces} van ${scorers.length} spelers die scoorden`
      : scorers.length === 1
        ? '1 speler heeft gescoord'
        : `${scorers.length} spelers hebben gescoord`)

  return (
    <>
      {/* Without a name to show there is no list, so no line that introduces one. */}
      {shown.length === 0 ? null : (
        <>
          <Text appearance="meta">{count}</Text>
          {/* The minutes per goal wait behind the button on the narrowest phone (#2976). */}
          <DataTable.More about={`kolommen van ${scorersCard.name}`}>
            <TopScorersTable
              caption={`${cut ? `De top ${topFivePlaces} van de doelpuntenmakers` : 'Doelpuntenmakers'} ${scope ?? `van sc Heerenveen in het seizoen ${season}, in ${competitionNames(matches, competition)}`}`}
              rows={
                topOnly
                  ? scorersByPlace(shown)
                  : shown.map((scorer) =>
                      onePlayerPlace(scorer, minutes?.get(scorer.id), scorerMatches?.get(scorer.id)),
                    )
              }
              showMinutesPerGoal={minutes !== undefined && !topOnly}
              showPlaces={partly === undefined}
            />
          </DataTable.More>
        </>
      )}
      {rest === null ? null : <Text>{rest}</Text>}
      {partly === undefined ? <DataLine missing={[missingData(known, played, 'de doelpuntenmakers'), note]} /> : null}
    </>
  )
}

/** A row of the table for one player, as on the page Spelers, which has a row per player. */
export const onePlayerPlace = (
  scorer: TopScorer,
  minutesPerGoal?: number,
  matches?: TopScorersTableMatch[],
): ScorerPlace => ({
  goals: scorer.goals,
  players: [
    {
      ...scorer,
      ...(minutesPerGoal === undefined ? {} : { minutesPerGoal }),
      ...(matches === undefined ? {} : { matches }),
    },
  ],
  position: scorer.position,
})

/**
 * What a line of a match needs, which a match of a season has and so has a match against a
 * club: the number of spectators and the referee are the only fields that a line leaves out,
 * and a list with detail passes them as props.
 */
export type MatchLineMatch = Omit<
  PublicMatch,
  'attendance' | 'referee' | 'refereeCountry' | 'refereeFamilyName' | 'refereeGivenName'
>

/** The goals of both clubs in a match, as the figure of a record with its word. */
export function goalsFigure({ goalsAgainst, goalsFor }: Pick<PublicMatch, 'goalsAgainst' | 'goalsFor'>) {
  const goals = (goalsFor ?? 0) + (goalsAgainst ?? 0)

  return { figure: formatNumber(goals), word: goals === 1 ? 'doelpunt' : 'doelpunten' }
}

/**
 * A match as the design system shows it (`Match`), with the time in Dutch time. This is the one
 * line for a list of matches: Programma, Uitslagen and the matches against a club all use it,
 * so a match looks the same wherever it stands. A played match has its day and year, without
 * the weekday (see `matchMoment`).
 */
export function MatchLine({
  attendance,
  extra,
  live = false,
  match,
  now,
  preview = false,
  recordHref,
  referee,
  withCompetition = true,
  withStadium = false,
}: {
  /** The number of spectators, for the line under the clubs; only a played match shows it. */
  attendance?: null | number | undefined
  /** Small lines under the clubs, such as the previous meeting. */
  extra?: ReactNode
  /**
   * Whether the match is being played and has a page with its record: the line has no result,
   * and the name of the link says "live verslag". It needs `recordHref`.
   */
  live?: boolean
  match: MatchLineMatch
  now: Date
  /**
   * Whether the page at `recordHref` is the Voorbeschouwing of a match that is still scheduled:
   * link then says so. It needs `recordHref`.
   */
  preview?: boolean
  /** The address of the page of the match, when it has one: the line then links to it. */
  recordHref?: string | undefined
  /** The referee, for the line under the clubs, after the stadium; detail lists pass it. */
  referee?: null | string | undefined
  withCompetition?: boolean
  /**
   * Whether the line under the clubs names the stadium, when it is known. A played match on
   * neutral ground names it either way (#2823).
   */
  withStadium?: boolean
}) {
  const common = {
    competition: withCompetition ? match.competition : undefined,
    extra,
    home: match.home,
    note: match.note,
    opponent: match.opponent,
    referee,
    round: match.round,
    // On neutral ground the stadium says where, also once the match is played (#2823).
    stadium: withStadium || (match.neutral && match.status === 'played') ? match.stadium : undefined,
  }

  if (match.status === 'postponed' || match.status === 'cancelled') {
    return <Match {...common} status={match.status} />
  }
  if (match.status === 'result_unknown') {
    return (
      <Match
        {...common}
        {...matchMoment(match, now)}
        {...(recordHref === undefined ? {} : { recordHref })}
        status="result_unknown"
      />
    )
  }
  if (match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null) {
    const result = {
      ...common,
      attendance,
      ...matchMoment(match, now),
      extraTime: match.extraTime,
      goals: match.goals,
      goalsAgainst: match.goalsAgainst,
      goalsFor: match.goalsFor,
      ...(recordHref === undefined ? {} : { recordHref }),
      status: 'played',
    } as const

    const afterNinety =
      match.afterNinetyFor !== null && match.afterNinetyAgainst !== null
        ? { afterNinetyAgainst: match.afterNinetyAgainst, afterNinetyFor: match.afterNinetyFor }
        : {}

    return match.penaltiesFor !== null && match.penaltiesAgainst !== null ? (
      <Match {...result} {...afterNinety} penaltiesAgainst={match.penaltiesAgainst} penaltiesFor={match.penaltiesFor} />
    ) : (
      <Match {...result} {...afterNinety} />
    )
  }

  // A match that has begun and has no result keeps its time, and says after two hours that the
  // result isn't known yet. A match that is live links to its page instead: the stand is there.
  return (
    <Match
      {...common}
      {...matchMoment(match, now)}
      {...(recordHref === undefined ? {} : { live, preview, recordHref })}
      resultMissing={lacksResult(match, now)}
      status="scheduled"
    />
  )
}

/**
 * The card Doelpuntenmakers of the figures of the players, with the whole list. The card is
 * soft unless the page gives it another surface: on the theme page Doelpunten of Spelers it is
 * white, in the main column.
 */
export function TopScorersCard({
  competition,
  figures,
  matches,
  scorerMatches,
  season,
  seasonOnImage,
  surface,
}: {
  competition: CompetitionChoice
  /**
   * The figures of the match records, when they cover enough of the matches of the choice
   * (`recordsCoverSeason`): the card then has the minutes per goal.
   */
  figures?: RecordFigures | undefined
  matches: PublicMatch[]
  /** The matches each scorer scored in, for the rows that open (see `TopScorers`). */
  scorerMatches?: ReadonlyMap<string, TopScorersTableMatch[]> | undefined
  season: string
  seasonOnImage?: string | undefined
  surface: 'default' | 'soft'
}) {
  const scorers = topScorersOf(matches, competition)
  // `matches` are those of the whole season, which the judgement is over (#2610). Under the
  // limit there is no column that compares the players.
  const partly = partlyKnownScorers(matches, competition)
  const minutes =
    figures === undefined || partly !== undefined ? undefined : scorerMinutesOf(matches, competition, figures.players)
  const allGoals = scorers.reduce((total, scorer) => total + scorer.goals, 0)
  const sentence = figures === undefined ? undefined : minutesPerGoalSentence(figures, allGoals)

  return (
    <Card
      aria-labelledby={scorersCard.id}
      shareable={imageCredit(scorers.length > 0, seasonOnImage, matches)}
      surface={surface}
    >
      <Heading anchor id={scorersCard.id} level={2}>
        Doelpuntenmakers
      </Heading>
      <TopScorers
        competition={competition}
        // Only a season that is over has its name on the image, and it gets no more goals.
        {...(seasonOnImage === undefined ? {} : { empty: `Van ${seasonOnImage} kennen we geen doelpuntenmakers.` })}
        matches={matches}
        minutes={minutes}
        note={minutes !== undefined && scorers.length > 0 ? sentence : undefined}
        partly={partly}
        scorerMatches={scorerMatches}
        season={season}
      />
      {minutes !== undefined && scorers.length > 0 && (
        <>
          <AllPlayersLink competition={competition} figure="minutesPerGoal" season={season} />
        </>
      )}
    </Card>
  )
}

/**
 * The record of a goal: its minute with stoppage time as the figure, which a screen reader
 * hears as "minuut 3", and the player as the holder above the line of the match.
 */
function goalRecord({ goal }: ExtremeGoal, line: ReactNode) {
  const minute = goal.stoppageMinutes === null ? `${goal.minute}` : `${goal.minute}+${goal.stoppageMinutes}`
  const name = `${goal.player}${goal.ownGoal ? ' (eigen doelpunt)' : ''}`

  return {
    figure: `${minute}’`,
    figureSpoken: `minuut ${minute}`,
    holders: [{ detail: line, key: name, name }],
  }
}

/** Whether the score after 90 minutes of a match is known, which has both scores. */
function hasAfterNinety(match: MatchLineMatch): boolean {
  return match.afterNinetyFor !== null && match.afterNinetyAgainst !== null
}

/** Whether a played match was decided in a shoot-out, which has both scores. */
function hasShootOut(match: MatchLineMatch): boolean {
  return match.penaltiesFor !== null && match.penaltiesAgainst !== null
}
