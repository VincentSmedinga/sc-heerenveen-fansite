import type { PublicClubMatch, PublicClubRecord, PublicSeasonWikipediaPage } from '@fansite/db/queries'
import type { DataTableCell } from '@fansite/design-system'
import type { ReactNode } from 'react'

import { competitions } from '@fansite/db/schema'
import {
  Bar,
  BarChart,
  BarPlace,
  Card,
  CardLink,
  countryName,
  DataTable,
  DescriptionList,
  Disclosure,
  FormTimeline,
  Heading,
  List,
  MarkRow,
  Match,
  NewsItem,
  Pagination,
  PlayerName,
  RecordTable,
  sharesOf,
  ShortStaff,
  signedNumber,
  SourcesDisclosure,
  Strong,
  tableColumns,
  tableLegend,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { MatchLinks } from './match-links'

import { type CompetitionChoice, competitionQuery, competitionWords } from './competition'
import { counted, DataLine, missingData, unknownCrowdDash, whateverChosen } from './DataLine'
import { ListLink } from './ListPage'
import { creditName, formatReadAt, formatTableDay, matchMoment, wikipediaUrl } from './match-format'
import { type MatchPage, matchPageKey, pageProps } from './match-pages'
import { shootOutOf } from './match-result'
import { type MatchSource, sourceOf } from './match-sources'
import { competitionNames, countScores, topFiveOf, topScorersOf } from './matches'
import { standingsCardOf } from './matchShortcuts'
import {
  EredivisieOnly,
  imageCredit,
  markOf,
  MatchLegend,
  MatchLine,
  ScoreCountsView,
  squadPageHref,
  TopScorers,
} from './MatchViews'
import { dateTimeOf, formatNewsTime } from './news'
import {
  type ClubAttendance,
  clubAttendanceId,
  type ClubHeadline,
  type ClubNameView,
  type ClubPlace,
  clubPlacesId,
  clubScorersAddress,
  clubScoresAddress,
  type ClubSummary,
  figuresMinimum,
  goalDifference,
  hardestOf,
  hasClubAttendance,
  hasTimeline,
  lastResultsOf,
  type LastWinPlace,
  type Meeting,
  meetingPageCount,
  meetingsOf,
  meetingsOnPage,
  pointsOf,
  type PointsPlace,
  pointsSortValues,
  recordsCountTwoPointSeason,
  ringMinimum,
  type SquadSourcePage,
  type StadiumView,
  startYearOf,
  timelineOf,
  timelineWindow,
  topPointsMinimum,
  topPointsOf,
  type Venue,
  venues,
} from './opponents'
import { countsTwoPointSeason, type PointsCount, stillThreePoints, threePoints } from './points'
import { PointsLine } from './PointsLine'
import { aroundPath, matchesPath } from './season-page'
import { isEnglishPage, squadPageName } from './season-squad'
import { placeCell } from './SeasonBySeasonCard'
import { allSeasonsAddress, seasonAddress } from './seasons'
import { statsApiCreditProps } from './stats-api-credit'
import { SwitchLinks } from './SwitchLinks'
import { VenueSwitch } from './VenueSwitch'

/**
 * What limits the data of the cards of the opponents, in one line at the end of the card: the
 * season from which we have data, so a visitor knows how far back the record goes, the
 * choice of competition when there is one, how many clubs a list has, and what the matches
 * have in common beyond that.
 */
export function BasedOnSince({
  choice,
  clubs,
  competitions,
  condition,
  sentence,
  since,
}: {
  choice: CompetitionChoice
  /** How many clubs the card lists, said before the season. */
  clubs?: number
  /** The competitions of the matches the card counts, which name the league. */
  competitions: readonly string[]
  /** What the matches have in common beyond the choice, such as "tegen clubs met …". */
  condition?: string
  /** A whole sentence that follows the line, after a full stop. */
  sentence?: string | undefined
  since: string
}) {
  return (
    <DataLine
      limits={[
        choice === 'all' ? undefined : `alleen ${competitionWords(choice, competitions)}`,
        clubs === undefined ? undefined : `${formatNumber(clubs)} ${clubs === 1 ? 'club' : 'clubs'}`,
        `sinds ${since}`,
        condition,
      ]}
      missing={[sentence]}
    />
  )
}

/** The figures of the list in the order of its columns, as `tableColumns` sets them. */
const clubFigures = [
  tableColumns.played,
  { ...tableColumns.won, more: true },
  { ...tableColumns.drawn, more: true },
  { ...tableColumns.lost, more: true },
  tableColumns.points,
  tableColumns.goalDifference,
] as const

/**
 * The columns of the list: the club, and a number each, with the word a screen reader says.
 * Every column can be sorted, as in every table.
 */
export const clubColumns = [{ name: 'Club' }, ...clubFigures] as const

/** The legend under the list: the columns of the table, with what the points are. */
const clubLegend = tableLegend(
  clubFigures.map((column) =>
    column === tableColumns.points ? { ...column, note: '3 per winst, 1 per gelijkspel' } : column,
  ),
)

/**
 * The card of the page of a club with every match against it, in one list of `Match` lines,
 * the same line as Programma and Uitslagen use (`MatchLine`). The matches that are still to
 * come stand first, the one furthest away first and the next one last, so the days run from
 * later to earlier down the whole list (Programma has the next one first). The matches that
 * were played follow, the newest first, with the row Laatste wedstrijden above the list when
 * there are five or more (see `lastResultsOf`). The played matches come ten to a page with
 * `Pagination` (see `meetingsPerPage`); the matches to come and the row Laatste wedstrijden are
 * on the first page only. `pageHref` gives the address of a page.
 *
 * A line has the day with its year, so a match of an earlier season can be told from one of
 * this season, the competition and the round, the name as Wikipedia wrote the club in that
 * match (so an earlier name shows), where it was played and, for a match that was played, the
 * result from our side with the scorers, extra time and the shoot-out. A match to come has
 * no result, which is what sets it apart, so there are no subheadings. The legend of the
 * abbreviations is under the list. The list has all the matches, not a selection, only
 * spread over pages, so it has one kind of line (see the decision of 4 November 2026 in
 * `docs/beslissingen/site/`). It is the main content of the page, so it has the white
 * surface.
 */
export function ClubMeetingsCard({
  meetings,
  now,
  page = 1,
  pageHref = () => '',
  pages,
  upcoming,
  venue = 'all',
  venueHrefs,
}: {
  meetings: Meeting[]
  now: Date
  page?: number
  pageHref?: (page: number) => string
  /** The pages of the matches that have one (see `getMatchPages`): the lines link to them. */
  pages?: ReadonlyMap<string, MatchPage> | undefined
  /** The matches to come, the next one first: the card turns them round. */
  upcoming: PublicClubMatch[]
  /** The choice Alle, Thuis or Uit, which `meetings` and `upcoming` already follow. */
  venue?: Venue
  /** The address of each choice; without it the card has no choice. */
  venueHrefs?: Record<Venue, string> | undefined
}) {
  const pageCount = meetingPageCount(meetings)
  const last = page === 1 ? lastResultsOf(meetings) : undefined
  const shown = [...(page === 1 ? upcoming.toReversed() : []), ...meetingsOnPage(meetings, page)]

  return (
    <Card aria-labelledby="wedstrijden">
      <Heading id="wedstrijden" level={2}>
        Wedstrijden
      </Heading>
      {venueHrefs !== undefined && (
        <>
          <SwitchLinks
            label="Waar we speelden"
            options={[
              { href: venueHrefs.all, label: 'Alle', value: 'all' },
              { href: venueHrefs.home, label: 'Thuis', value: 'home' },
              { href: venueHrefs.away, label: 'Uit', value: 'away' },
            ]}
            size="small"
            value={venue}
          />
          {venue !== 'all' && (
            <Text appearance="meta">
              {venue === 'home' ? 'Alleen de thuiswedstrijden' : 'Alleen de uitwedstrijden'}
            </Text>
          )}
        </>
      )}
      {last !== undefined && <MarkRow marks={last.map((result) => markOf[result])} title="Laatste wedstrijden" />}
      <List role="list">
        {shown.map((match) => (
          // A competition and a round come back every season, so the match itself is the key.
          <List.Item key={match.id}>
            <MatchLine {...pageProps(pages?.get(matchPageKey(match)))} match={match} now={now} />
          </List.Item>
        ))}
      </List>
      <MatchLegend matches={shown} />
      {pageCount > 1 && (
        <Pagination
          current={page}
          label="Paginering van de wedstrijden"
          nextHref={page < pageCount ? pageHref(page + 1) : undefined}
          previousHref={page > 1 ? pageHref(page - 1) : undefined}
          total={pageCount}
        />
      )}
    </Card>
  )
}

/**
 * The card of the page Tegenstanders with every club we played, A to Z, each name a link to
 * the page of that club, with the flag of the country of the club before it (a decoration in
 * the link, so the link is named by the club, and the country in words for a screen reader
 * after the link, once) and an empty place of the same width for a club without a
 * country, so the names stay under each other. `address` is the base address of the pages of
 * the clubs; `query` is the part of the address that holds the choice, which every link keeps.
 * The columns are the played, won, drawn and lost matches, the points and the goal difference,
 * with its sign, as "+18". They are icons, which fit a phone, and the legend under the table
 * explains them. The visitor can sort on every column, with JavaScript; the table of the
 * server is A to Z. The goal difference sorts on the number, so the club we did best against
 * is on top. The points sort clubs with the same number in the order of the cards Het
 * makkelijkst and Het moeilijkst (see `pointsSortValues`). The line under the table says how
 * many clubs it has, and with a season that gave two points for a win among them that a win
 * counts three there all the same. A 0 of a club with a match of which we don't know the
 * result is the quiet dash, which sorts last, and the line says how many such results there are
 * and what the dash means. There is no pagination: the list is one page. It is the main content
 * of the page, so it has the white surface.
 */
export function ClubsCard({
  address,
  choice,
  competitions,
  query,
  records,
  since,
}: {
  address: string
  choice: CompetitionChoice
  /** The competitions of the matches the records count, which name the league. */
  competitions: readonly string[]
  query: string
  records: PublicClubRecord[]
  since: string
}) {
  const pointsOrder = pointsSortValues(records)
  const unknown = records.reduce((total, record) => total + record.unknown, 0)
  // A 0 of a club with a match of which we don't know the result may not be a 0.
  const figure = (record: PublicClubRecord, value: number, cell: DataTableCell = value): DataTableCell =>
    value === 0 && record.unknown > 0 ? { missing: 'niet bekend' } : cell
  const rows = records.map((record, index) => ({
    cells: [
      figure(record, record.played),
      figure(record, record.won),
      figure(record, record.drawn),
      figure(record, record.lost),
      // Clubs with the same points sort in the order of the cards.
      figure(record, pointsOf(record), {
        sortValue: pointsOrder[index] ?? 0,
        text: formatNumber(pointsOf(record)),
      }),
      figure(record, goalDifference(record), {
        sortValue: goalDifference(record),
        text: signedNumber(goalDifference(record)),
      }),
    ],
    record,
  }))
  const dashed = rows.some(({ cells }) => cells.some((cell) => typeof cell === 'object' && cell.missing !== undefined))
  const sentences = [
    recordsCountTwoPointSeason(records) ? stillThreePoints : undefined,
    unknown === 0
      ? undefined
      : unknown === 1
        ? 'Van 1 wedstrijd kennen we de uitslag niet. Die telt niet mee.'
        : `Van ${formatNumber(unknown)} wedstrijden kennen we de uitslag niet. Die tellen niet mee.`,
    dashed ? 'Een streepje: dat cijfer kennen we niet.' : undefined,
  ].filter((sentence) => sentence !== undefined)

  return (
    <Card aria-labelledby="alle-tegenstanders">
      <Heading id="alle-tegenstanders" level={2}>
        Alle tegenstanders
      </Heading>
      {records.length === 0 ? (
        <Text>We hebben nog geen uitslagen. Kijk straks nog eens.</Text>
      ) : (
        <>
          <DataTable.More about="kolommen van Alle tegenstanders">
            <DataTable
              caption={`De tegenstanders van sc Heerenveen, van A tot Z, met onze uitslagen tegen elk${choice === 'all' ? '' : ` in ${competitionWords(choice, competitions)}`}`}
              columns={clubColumns}
              legend={clubLegend}
              rows={rows.map(({ cells, record }) => ({
                cells,
                display: (
                  <>
                    <PlayerName
                      country={record.country}
                      givenName={record.name}
                      href={`${address}/${record.slug}${query}`}
                      surname=""
                    />
                    {record.country === null || countryName(record.country) === undefined ? null : (
                      <Text as="span" className="hf-visually-hidden">{`, ${countryName(record.country)}`}</Text>
                    )}
                  </>
                ),
                header: record.name,
              }))}
            />
          </DataTable.More>
          <BasedOnSince
            choice={choice}
            clubs={records.length}
            competitions={competitions}
            sentence={sentences.length === 0 ? undefined : sentences.join(' ')}
            since={since}
          />
        </>
      )}
    </Card>
  )
}

/**
 * The legend of the card: the icons and words of its two columns. The place has no line. Each
 * table makes its own: the server gives an element that two tables share the same ids twice.
 */
const topPointsLegend = () => tableLegend([tableColumns.pointsPerMatch, tableColumns.played])

/** The line under the heading of Het makkelijkst and Het moeilijkst: what the figure is. */
const pointsIntro = 'Gemiddeld aantal punten per wedstrijd'

/**
 * The card "Toeschouwers tegen <club>" of the page of a club: the visitors at our home matches
 * against it, a bar for each match from the first season to the last, with the average and the
 * largest number (with its season) in two sentences, and under them a table in an uitklapper
 * with the number of every match, as on Rondom: a table that repeats a chart is folded away.
 * The chart is hidden from a screen reader, which gets the sentences and the table. With fewer
 * known numbers above zero than `figuresMinimum` there is no chart, average, largest number,
 * table or button for an image: a sentence for each home match with a known number gives its
 * day and number, or says it was without an audience. Only the matches at home count, because
 * an away audience is the other club's, and the card follows the choice between all the matches
 * and the Eredivisie. In the chart an unknown number is an empty place and a match without an
 * audience a stub, and that form has the button for an image. The card is soft, after the
 * places and before Doelpuntenmakers. Without a known number there is no card and no sentence.
 * The line that says what we don't know stays in both forms, and under it a link to the card
 * Toeschouwers of all seasons on Rondom, with the same choice.
 */
export function ClubAttendanceCard({
  attendance,
  choice,
  name,
  source,
}: {
  attendance: ClubAttendance
  choice: CompetitionChoice
  name: string
  /** Where the matches of the figures come from, for the credit under the image. */
  source?: MatchSource | undefined
}) {
  const { average, highest, known, labels, max, slots, ticks } = attendance

  if (!hasClubAttendance(attendance)) {
    return null
  }

  const heading = (
    <Heading anchor id={clubAttendanceId} level={2}>
      {`Toeschouwers tegen ${name}`}
    </Heading>
  )
  const missing = (
    <DataLine
      missing={[
        // A match without an audience has a number, 0: only one without a number is unknown.
        missingData(
          slots.filter(({ attendance: value }) => value !== null).length,
          slots.length,
          'het aantal toeschouwers',
          counted.homeMatches,
        ),
      ]}
    />
  )

  // The visitors of all seasons are on Rondom, which counts the same choice. A club with a
  // known number gives that card one too.
  const allCrowds = (
    <CardLink href={`${allSeasonsAddress(aroundPath)}${competitionQuery(choice)}#toeschouwers`}>
      Naar alle toeschouwers
    </CardLink>
  )

  if (known < figuresMinimum) {
    return (
      <Card aria-labelledby={clubAttendanceId} surface="soft">
        {heading}
        {slots.map(({ attendance: value, match }) =>
          value === null ? null : (
            <Text key={match.id}>
              {value === 0
                ? `Op ${formatTableDay(match.matchDate)} speelden we thuis tegen ${name} zonder publiek.`
                : `Op ${formatTableDay(match.matchDate)} kwamen ${formatNumber(value)} toeschouwers naar onze thuiswedstrijd tegen ${name}.`}
            </Text>
          ),
        )}
        {missing}
        {allCrowds}
      </Card>
    )
  }

  // A match without a number sorts last, whichever way the column is sorted.
  const cell = (value: null | number): DataTableCell =>
    value === null
      ? { missing: 'niet bekend' }
      : { sortValue: value, text: value === 0 ? 'Zonder publiek' : formatNumber(value) }

  const crowdTable = (
    <DataTable
      caption={`Het aantal toeschouwers bij elke thuiswedstrijd van sc Heerenveen tegen ${name}`}
      // The matches sort on their day, not on the words of the row.
      columns={[
        { date: true, name: 'Wedstrijd' },
        ...(choice === 'all' ? [{ more: true, name: 'Competitie' }] : []),
        'Aantal',
      ]}
      rows={slots.map((slot) => ({
        cells: [...(choice === 'all' ? [slot.match.competition] : []), cell(slot.attendance)],
        header: formatTableDay(slot.match.matchDate),
        // The days sort by the date, not by the words of the day.
        sortHeader: slot.match.matchDate,
      }))}
    />
  )

  return (
    <Card aria-labelledby={clubAttendanceId} shareable={imageCredit(true, undefined, source)} surface="soft">
      {heading}
      <BarChart
        axis={{ labels, title: 'Seizoen' }}
        bars={slots.map(({ attendance: value }) => (value === null ? null : { tone: 'plain', value }))}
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
            {`, in het seizoen ${highest.match.season}.`}
          </>
        )}
      </Text>
      <Disclosure summary="Per thuiswedstrijd">
        {/* Only a table of all competitions has a column for the button. */}
        {choice === 'all' ? (
          <DataTable.More about={`kolommen van Toeschouwers tegen ${name}`}>{crowdTable}</DataTable.More>
        ) : (
          crowdTable
        )}
        {slots.some((slot) => slot.attendance === null) && <Text appearance="meta">{unknownCrowdDash}</Text>}
      </Disclosure>
      {missing}
      {allCrowds}
    </Card>
  )
}

/**
 * The names the editors list for a club, in a fold under its heading, for the notes they wrote
 * with a name (when the KNVB approved it, say). It lists every name with its period, as the
 * line "Eerder" says in short, and shows the note under each name. A list without a note has no
 * fold: the line "Eerder" is all there is to say. The notes are plain text, written by us.
 */
export function ClubNamesNotes({ names }: { names: ClubNameView[] }) {
  if (!names.some((name) => name.note !== undefined)) {
    return null
  }

  return (
    <Disclosure summary="Over de namen">
      <List role="list">
        {names.map((name, index) => (
          // A name can come back after another, so the place in the list is part of the key.
          <List.Item key={`${index}-${name.name}`}>
            <ShortStaff name={name.name} note={name.note} period={name.period} />
          </List.Item>
        ))}
      </List>
    </Disclosure>
  )
}

/**
 * The card "De plek van <club> en de onze" of the page of a club: a table with, for every
 * season in which both clubs were in the same table, the place each of us ended in, the newest
 * season first (see `clubPlacesOf`). A season with matches of ours links to its standings on
 * Wedstrijden. A place in the Eerste divisie has a footnote that says so.
 * It is a competition table, so it doesn't follow the switch between all the matches and the
 * Eredivisie, and a line says so. It is figures, so it has the soft surface, in the sidebar
 * under "Uitslagen geteld". Without a season in which both were in the table there is no
 * card.
 */
export function ClubPlacesCard({
  current,
  name,
  places,
  seasons,
}: {
  /** The current season, whose standings are at the address without a season. */
  current: string
  name: string
  places: readonly ClubPlace[]
  /** The seasons with matches of ours, which have a page to link to. */
  seasons: readonly string[]
}) {
  if (places.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={clubPlacesId} surface="soft">
      <Heading anchor id={clubPlacesId} level={2}>
        {`De plek van ${name} en de onze`}
      </Heading>
      <DataTable
        caption={`De plek in de competitie waarin ${name} en sc Heerenveen eindigden, per seizoen`}
        columns={[{ date: true, name: 'Seizoen' }, 'Onze plek', 'Hun plek']}
        rows={places.map(({ competition, ours, season, theirs }) => {
          const { id, name: card } = standingsCardOf(season === current)

          return {
            cells: [placeCell(ours, competition), placeCell(theirs, competition)],
            header: season,
            ...(seasons.includes(season)
              ? { href: `${seasonAddress(matchesPath, season, current)}#${id}`, linkPrefix: `${card} van` }
              : {}),
          }
        })}
      />
      {places.every(({ competition }) => competition === 'Eredivisie') ? (
        <EredivisieOnly />
      ) : (
        <DataLine
          limits={whateverChosen('alleen de competitie')}
          missing={['De plekken zijn die in de Eredivisie, tenzij de voetnoot iets anders zegt.']}
        />
      )}
    </Card>
  )
}

/**
 * The card "Uitslagen geteld" of the page of a club: the card of the page Wedstrijden
 * (`ScoreCountsView`) for the meetings the rest of the page counts, so the figures are those of
 * the row Totaal of `ClubSummaryCard` for either choice. Unlike Wedstrijden it has a second
 * bar with the goals we scored and conceded in those meetings, and under the tables, with two
 * competitions or more, a table of the competitions they were played in, which follows the
 * switch. It is under the summary, in the sidebar, and nothing with fewer than
 * `figuresMinimum` played matches.
 */
export function ClubScoreCountsCard({
  competition = 'all',
  meetings,
  name,
  search,
  slug,
}: {
  competition?: CompetitionChoice
  meetings: readonly Meeting[]
  /** The name and the slug of the club, for the link to the page with every score. */
  name: string
  /** The links to the matches behind each score, in the search, for this club. */
  search?: MatchLinks | undefined
  slug: string
}) {
  if (meetings.length < figuresMinimum) {
    return null
  }

  const perCompetition = competitionCounts(meetings)

  return (
    <ScoreCountsView
      counts={countScores(meetings)}
      empty=""
      goals={{
        against: meetings.reduce((sum, meeting) => sum + meeting.goalsAgainst, 0),
        for: meetings.reduce((sum, meeting) => sum + meeting.goalsFor, 0),
      }}
      list={{ club: name, competition, path: clubScoresAddress(slug) }}
      search={search}
      source={sourceOf(meetings)}
      surface="soft"
    >
      {perCompetition.length > 1 ? (
        <DataTable
          caption="De competities van deze wedstrijden en hoeveel wedstrijden er in elke werden gespeeld"
          columns={['Competitie', tableColumns.played]}
          legend={tableLegend([tableColumns.played])}
          rows={perCompetition.map(({ competition, count }) => ({ cells: [count], header: competition }))}
        />
      ) : null}
    </ScoreCountsView>
  )
}

/**
 * The card of the page of a club with our record against it: a table in the form of the
 * standings, with a row for the matches at home and away and the total under them, and a column
 * for the matches played, won, drawn and lost, the points (with the choice Eredivisie only, the
 * cup gives none) and the goal difference. Under it stand the biggest win and the biggest loss
 * against this club. It has the button for an image, with the name of the club in the heading,
 * so the image says who it is about. It is figures and records that belong to the main content,
 * so it has the soft surface, in the sidebar. The points count 3 for a win in every season;
 * `points` says whether one of the meetings is of a season that gave two, and then a line under
 * the table says so.
 *
 * With fewer than `figuresMinimum` matches a table of one or two rows says nothing: the card
 * has one sentence with the record and the goals instead, and the line of what it rests on,
 * without records, button Toon meer or button for an image.
 */
export function ClubSummaryCard({
  choice,
  competitions,
  name,
  now,
  pages,
  points = threePoints,
  since,
  source,
  summary,
}: {
  choice: CompetitionChoice
  /** The competitions of the meetings the summary counts, which name the league. */
  competitions: readonly string[]
  name: string
  now: Date
  /** The pages of the matches that have one (see `getMatchPages`): the records link to them. */
  pages?: ReadonlyMap<string, MatchPage> | undefined
  points?: PointsCount
  since: string
  /** Where the matches of the summary come from, for the credit under the image. */
  source?: MatchSource | undefined
  summary: ClubSummary
}) {
  // Only the Eredivisie gives points, so the choice with the cup has no column for them.
  const row = (name: string, tally: ClubSummary['total']) => ({
    ...tally,
    goalDifference: goalDifference(tally),
    name,
    ...(choice === 'league' ? { points: pointsOf(tally) } : {}),
  })
  const lines = [
    { match: summary.biggestWin, name: 'Grootste zege' },
    { match: summary.biggestLoss, name: 'Grootste nederlaag' },
  ].flatMap(({ match, name: label }) => (match === undefined ? [] : [{ label, match }]))

  const { drawn, goalsAgainst, goalsFor, lost, played, won } = summary.total

  if (played < figuresMinimum) {
    return (
      <Card aria-labelledby="onze-uitslagen" surface="soft">
        <Heading id="onze-uitslagen" level={2}>
          {`Onze uitslagen tegen ${name}`}
        </Heading>
        <Text>
          {`We speelden ${formatNumber(played)} keer tegen ${name}: ${formatNumber(won)} gewonnen, ${formatNumber(drawn)} gelijk en ${formatNumber(lost)} verloren. Doelpunten: ${formatNumber(goalsFor)} voor en ${formatNumber(goalsAgainst)} tegen.`}
        </Text>
        <BasedOnSince choice={choice} competitions={competitions} since={since} />
      </Card>
    )
  }

  return (
    <Card aria-labelledby="onze-uitslagen" shareable={imageCredit(true, undefined, source)} surface="soft">
      <Heading id="onze-uitslagen" level={2}>
        {`Onze uitslagen tegen ${name}`}
      </Heading>
      <DataTable.More about={`kolommen van Onze uitslagen tegen ${name}`}>
        <RecordTable
          caption={`De uitslagen van sc Heerenveen tegen ${name}${choice === 'all' ? '' : ` in ${competitionWords(choice, competitions)}`}, thuis, uit en in totaal`}
          rows={[row('Thuis', summary.home), row('Uit', summary.away)]}
          total={row('Totaal', summary.total)}
        />
      </DataTable.More>
      {summary.neutral > 0 && <Text appearance="meta">Een wedstrijd op neutraal terrein telt bij geen van beide.</Text>}
      {choice === 'league' && <PointsLine points={points} />}
      {lines.length > 0 && (
        <DescriptionList stacked>
          {lines.map(({ label, match }) => (
            <DescriptionList.Item key={label} term={label}>
              <MeetingLine choice={choice} match={match} now={now} page={pages?.get(matchPageKey(match))} />
            </DescriptionList.Item>
          ))}
        </DescriptionList>
      )}
      <BasedOnSince choice={choice} competitions={competitions} since={since} />
    </Card>
  )
}

/**
 * The card "Resultaten sinds <jaar>" of the page of a club: how we did against it, season after
 * season, as bars for a win, a draw and a loss with a line through the average of the points
 * over at most eight matches (see `FormTimeline`). With fewer than `ringMinimum` matches in
 * the Eredivisie it has the bars and no line. It has two places for each season from the
 * first season we have matches of, for any club, up to now, so the axis is the same for every
 * club.
 * A season we didn't meet this club in the Eredivisie, a match still to come and a season we
 * have no matches of are an empty place. It counts the Eredivisie whatever the visitor chose,
 * and says so. A win counts 3 points in every season; when one of the meetings is of a season
 * that gave two, a sentence after the key says so. The card has no other text than the key,
 * that sentence and the line on the Eredivisie, because the page lists every match under
 * Wedstrijden. It is the same kind of figure as the card with the record, on a surface of its
 * own between the soft ones above and below it, and it has no button for an image. A club we
 * played fewer than `timelineMinimum` times in the Eredivisie has no card, and no sentence
 * that says why.
 */
export function ClubTimelineCard({
  matches,
  now,
  since,
}: {
  matches: readonly PublicClubMatch[]
  now: Date
  since: string
}) {
  const firstYear = startYearOf(since)

  if (!hasTimeline(matches) || !Number.isFinite(firstYear)) {
    return null
  }

  const early = countsTwoPointSeason(
    meetingsOf(matches, 'league').filter((meeting) => startYearOf(meeting.season) >= firstYear),
  )

  return (
    <Card aria-labelledby="resultaten-sinds">
      <Heading anchor id="resultaten-sinds" level={2}>
        {`Resultaten sinds ${firstYear}`}
      </Heading>
      <FormTimeline
        firstYear={firstYear}
        line={meetingsOf(matches, 'league').length >= ringMinimum}
        results={timelineOf(matches, now, firstYear)}
        {...(early ? { scope: stillThreePoints } : {})}
        title="Seizoen"
        window={timelineWindow}
      />
      <EredivisieOnly />
    </Card>
  )
}

/**
 * The card "Doelpuntenmakers tegen <club>" of the page of a club: the top 5 of the players of
 * sc Heerenveen who scored against it, from the same count and the same table as the card of
 * the page Wedstrijden (`TopScorers`), with texts about the club and not about a season. The
 * page only has it from `clubScorersMinimum` matches (`hasClubScorers`), counted over all
 * competitions; the list is of the matches the choice counts, so with the Eredivisie alone it
 * can be shorter, or empty, and then a sentence says so. It is under "Uitslagen geteld",
 * soft, with the button for an image, which has the name of the club in the heading. When the
 * top 5 leaves players out, the card ends with a link to the page that has them all
 * (`clubScorersAddress`, #727), which keeps the choice and is left out of the image.
 */
export function ClubTopScorersCard({
  choice,
  matches,
  name,
  slug,
}: {
  choice: CompetitionChoice
  matches: readonly PublicClubMatch[]
  name: string
  /** The slug of the club, for the address of the page with every scorer. */
  slug: string
}) {
  const counted = meetingsOf(matches, choice)
  const scorers = topScorersOf(counted, choice)

  return (
    <Card
      aria-labelledby="doelpuntenmakers"
      shareable={imageCredit(topScorersOf(counted, 'all').length > 0, undefined, counted)}
      surface="soft"
    >
      <Heading id="doelpuntenmakers" level={2}>
        {`Doelpuntenmakers tegen ${name}`}
      </Heading>
      <TopScorers
        competition={choice}
        empty="We hebben geen doelpuntenmakers van deze wedstrijden."
        matches={counted}
        scope={`van sc Heerenveen tegen ${name}, in ${competitionNames(counted, choice)}`}
        topOnly
      />
      {topFiveOf(scorers).shown.length < scorers.length ? (
        <ListLink competition={choice} path={clubScorersAddress(slug)}>
          {`Alle ${formatNumber(scorers.length)} spelers die tegen ${name} scoorden`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/**
 * The competitions of `meetings` and how many matches each has, the most matches first and, for
 * the same number, in the order of `competitions` (the order of the site).
 */
export function competitionCounts(meetings: readonly Meeting[]) {
  return competitions
    .map((competition) => ({
      competition,
      count: meetings.filter((meeting) => meeting.competition === competition).length,
    }))
    .filter(({ count }) => count > 0)
    .toSorted((a, b) => b.count - a.count)
}

/**
 * The credit of Wikipedia for a page that counts across seasons: a link to each page of each
 * season in `seasons`, to the page of each squad in `squad` and to the `article` of a player,
 * each address once, with the moment the importer last read any of them, in a card without a
 * border or background, so its text lines up with the cards above. It is nothing when the
 * importer has read none of them.
 */
export function OpponentsCredit({
  articles = [],
  data,
  edited,
  fromStatsApi = false,
  pages,
  seasons,
  source = 'wikipedia',
  squad,
  wikidata = false,
}: {
  /** The articles of a player, which stand in front of the pages of the seasons. */
  articles?: readonly { href: string; name: string; readAt: Date | undefined }[]
  /** What of the page is under the licence, when it is not all of the match data. */
  data?: string | undefined
  edited: boolean
  /**
   *  Whether the page adds up figures from a report of TheStatsAPI, as `SourceCredit` has it.
   */
  fromStatsApi?: boolean
  pages: PublicSeasonWikipediaPage[]
  seasons: readonly string[]
  /** Where the matches on the page come from (see `sourceOf`), as `SourceCredit` has it. */
  source?: MatchSource
  /** The pages of the squads and the seasons of the squads the page counts. */
  squad?: undefined | { pages: readonly SquadSourcePage[]; seasons: readonly string[] }
  /** Whether a player on the page comes from Wikidata, which the fold then names. */
  wikidata?: boolean
}) {
  const squadPages = squad === undefined ? [] : squad.pages.filter((page) => squad.seasons.includes(page.season))
  const dutchPagesOf = (season: string) =>
    squadPages.filter((page) => page.season === season && !isEnglishPage(page.title)).length
  const listed = [
    ...articles,
    ...pages
      .filter((page) => seasons.includes(page.season))
      .map((page) => ({
        href: wikipediaUrl(page.title, page.language),
        name: creditName(page, page.season),
        readAt: page.readAt,
      })),
    ...squadPages.map((page) => ({
      href: squadPageHref(page.title),
      name: squadPageName(page.title, page.season, dutchPagesOf(page.season)),
      readAt: page.readAt,
    })),
  ]
  // A page can be a page of the matches and of the squad at once: it is credited once.
  const credited = listed.filter((page, index) => listed.findIndex((other) => other.href === page.href) === index)
  const [first, ...rest] = credited

  if (first === undefined) {
    return null
  }

  const read = credited.flatMap(({ readAt }) => (readAt === undefined ? [] : [readAt.getTime()]))
  const readAt = read.length === 0 ? undefined : new Date(Math.max(...read))
  const squadData = squadPages.length > 0 ? 'gegevens' : undefined

  return (
    <Card as="div" surface="transparent">
      <SourcesDisclosure
        {...(squadData === undefined ? {} : { data: squadData })}
        {...(data === undefined ? {} : { data })}
        {...statsApiCreditProps(fromStatsApi, squadPages.length > 0 ? 'selectiegegevens' : undefined)}
        archive={source !== 'wikipedia'}
        edited={edited}
        pages={[first, ...rest]}
        {...(readAt === undefined ? {} : { readAt: formatReadAt(readAt), readAtDateTime: readAt.toISOString() })}
        wikidata={wikidata}
      />
    </Card>
  )
}

/** The id of the card "Nieuws over <club>", for the bar "Op deze pagina". */
export const clubNewsId = 'nieuws'

/**
 * The card "Nieuws over <club>" of the page of a club: the newest headlines that name it, as
 * `NewsItem` shows them everywhere: the headline as the link, the source and the time, with no
 * intro and no photo, and a paywall shown. It is a list of links from others, so it has the
 * soft surface and no button for an image. It ends with a link to the search of the news on
 * the name of the club, as the card of the preview of a match does: an older name of the club
 * is not found by it. It is in the sidebar, after the cards with figures. Without a headline
 * there is no card and no sentence.
 */
export function ClubNewsCard({
  headlines,
  name,
  now,
}: {
  headlines: readonly ClubHeadline[]
  name: string
  now: Date
}) {
  if (headlines.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={clubNewsId} surface="soft">
      <Heading anchor id={clubNewsId} level={2}>
        {`Nieuws over ${name}`}
      </Heading>
      <List role="list">
        {headlines.map((item, index) => (
          <List.Item key={index}>
            <NewsItem
              dateTime={dateTimeOf(item.publishedAt)}
              headline={item.title}
              href={item.url}
              paywalled={item.paywalled}
              source={item.sourceName}
              time={formatNewsTime(item.publishedAt, now)}
            />
          </List.Item>
        ))}
      </List>
      <CardLink href={`/nieuws/zoeken?q=${encodeURIComponent(name)}`}>{`Meer nieuws over ${name}`}</CardLink>
    </Card>
  )
}

/** What a venue adds to a sentence about the matches: nothing for all of them, else where. */
const venueWords = { all: '', away: ', uit', home: ', thuis' } as const

/** The matches a venue counts, for the line "Gebaseerd op": `gespeelde uitwedstrijden`. */
const venueMatches = {
  all: 'gespeelde wedstrijden',
  away: 'gespeelde uitwedstrijden',
  home: 'gespeelde thuiswedstrijden',
} as const

/**
 * The card Laatste zege under Het moeilijkst, on the soft surface, with a choice of
 * Alle, Thuis or Uit (`VenueSwitch`), of which `places` has the clubs for each. Alle is what
 * the card showed before; Thuis and Uit count only the last win at home or away, each in its
 * own order (see `LastWinPanel`). The card does not follow the switch of the page, which is why
 * the line says the Eredivisie, but its links keep the choice (`address` and `query`). Without
 * `places` there is no card.
 */
export function LastWinCard({
  address,
  places,
  query,
}: {
  address: string
  places: Record<Venue, LastWinPlace[]> | undefined
  query: string
}) {
  if (places === undefined) {
    return null
  }

  return (
    <Card aria-labelledby="laatste-zege" surface="soft">
      <Heading id="laatste-zege" level={2}>
        Laatste zege
      </Heading>
      <VenueSwitch
        label="Laatste zege: waar we wonnen"
        panels={
          Object.fromEntries(
            venues.map((venue) => [
              venue,
              <LastWinPanel address={address} key={venue} places={places[venue]} query={query} venue={venue} />,
            ]),
          ) as Record<Venue, ReactNode>
        }
      />
    </Card>
  )
}

/**
 * The cards Het makkelijkst and Het moeilijkst of the page Tegenstanders, on the soft surface
 * in the sidebar: the five clubs against which sc Heerenveen took the most points per match
 * (see `topPointsOf`), and the five against which it took the fewest (see `hardestOf`). `low`
 * is Het moeilijkst, which runs from low to high; the two are the same card with another
 * heading, anchor and order. A line under the heading says what the figure is, and a choice of
 * Alle, Thuis or Uit (`VenueSwitch`) picks the records of `records`. The card counts the same
 * matches as the list of all the opponents, so it follows the switch of the page, and its
 * links keep the choice (`address` and `query`, as in `ClubsCard`). The table has the place,
 * the club as a link, the average with two decimals and the number of matches, and it cannot
 * be sorted: its order is the point. The caption says they are our points, so the card is not
 * read as the average of the opponent. The line under the table says which clubs count, and
 * the sentence after it how many. With fewer than five that count, the table has those; with
 * none there is a sentence instead. The card ends with a link to the card Alle tegenstanders.
 */
export function RankingCard({
  address,
  choice,
  competitions,
  low = false,
  query,
  records,
  since,
}: {
  address: string
  choice: CompetitionChoice
  /** The competitions of the matches the records count, which name the league. */
  competitions: readonly string[]
  /** True for the card Het moeilijkst, which runs from low to high. */
  low?: boolean
  query: string
  records: Record<Venue, PublicClubRecord[]>
  since: string
}) {
  const name = low ? 'Het moeilijkst' : 'Het makkelijkst'
  const id = low ? 'het-moeilijkst' : 'het-makkelijkst'

  return (
    <Card aria-labelledby={id} surface="soft">
      <Heading id={id} level={2}>
        {name}
      </Heading>
      <Text>{pointsIntro}</Text>
      <VenueSwitch
        label={`${name}: waar we speelden`}
        panels={rankingPanels(low ? hardestOf : topPointsOf, records, {
          address,
          choice,
          competitions,
          low,
          query,
          since,
        })}
      />
      <CardLink href={`${address}${query}#alle-tegenstanders`}>Naar alle tegenstanders</CardLink>
    </Card>
  )
}

/**
 * The card of the page of a club with the names of its stadium, on the strong surface, like the
 * head coaches. With one name there is the name alone; with more, each name has its period (see
 * `stadiumPeriods` and `ownListPeriods`). A name can have a note under it, which the editors
 * wrote: it says why, for instance, a club played elsewhere for a while. The names of the
 * matches come from Wikipedia, and the credit at the foot of the page says so, so the card has
 * no line of its own. The anchor is the same for "Stadion" and "Stadions". A club without a
 * name has no card.
 */
export function StadiumsCard({ stadiums }: { stadiums: StadiumView[] }) {
  if (stadiums.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby="stadion" surface="strong">
      <Heading anchor id="stadion" level={2}>
        {stadiums.length === 1 ? 'Stadion' : 'Stadions'}
      </Heading>
      <List role="list">
        {stadiums.map((stadium, index) => (
          // The name can come back after another, so the place in the list is part of the key.
          <List.Item key={`${index}-${stadium.name}`}>
            {/* A ShortStaff is a line with the period next to a name, as this is. */}
            <ShortStaff name={stadium.name} note={stadium.note} period={stadium.period} />
          </List.Item>
        ))}
      </List>
    </Card>
  )
}

/**
 * What the card Laatste zege shows for one choice of Alle, Thuis or Uit: the line that
 * says which matches count, and the table of the clubs of the Eredivisie, the one we have not
 * beaten for the longest time (in that choice) first (see `lastWinsOf`). The table has the club
 * as a link and the calendar days since our last win, aligned to the end, with a `Bar` after
 * the days, as long as the days are of the longest wait of this choice. The bar is decoration:
 * a screen reader reads the days. A club we never beat says so in place of the days, and has
 * no bar. The line and the caption name the choice, so a screen reader knows what the table
 * shows.
 */
function LastWinPanel({
  address,
  places,
  query,
  venue,
}: {
  address: string
  places: LastWinPlace[]
  query: string
  venue: Venue
}) {
  const shares = sharesOf(places.map((place) => place.days ?? 0))
  const only = { all: ', thuis en uit samen', away: ', alleen de uitwedstrijden', home: ', alleen de thuiswedstrijden' }

  return (
    <>
      <Text>{`Alleen wedstrijden in de Eredivisie tellen${only[venue]}.`}</Text>
      <BarPlace>
        <DataTable
          appearance="text"
          caption={`De clubs in de Eredivisie, van de langste tijd sinds onze laatste zege tegen hen tot de kortste${only[venue]}`}
          columns={['Club', { bar: true, name: 'Dagen geleden' }]}
          rows={places.map((place, index) => ({
            // A club we never beat has no number, so it stands last in either direction.
            cells:
              place.days === null
                ? [{ content: 'Nog nooit gewonnen', sortValue: null }]
                : [
                    {
                      content: (
                        <>
                          {formatNumber(place.days)}
                          {shares === null ? null : <Bar share={shares[index] ?? 0} />}
                        </>
                      ),
                      sortValue: place.days,
                    },
                  ],
            header: place.name,
            ...(place.slug === null ? {} : { href: `${address}/${place.slug}${query}` }),
          }))}
        />
      </BarPlace>
    </>
  )
}

/**
 * One played match against the club, for the cards that pick matches out. The competition is
 * on the line only when the choice is all competitions: under one competition it repeats.
 */
function MeetingLine({
  choice,
  match,
  now,
  page,
}: {
  choice: CompetitionChoice
  match: Meeting
  now: Date
  page: MatchPage | undefined
}) {
  return (
    <Match
      competition={choice === 'all' ? match.competition : undefined}
      {...matchMoment(match, now)}
      goalsAgainst={match.goalsAgainst}
      goalsFor={match.goalsFor}
      {...shootOutOf(match)}
      home={match.home}
      opponent={match.opponent}
      reportHref={page?.href}
      round={match.round}
      status="played"
      withoutReport={page?.withoutReport === true}
    />
  )
}

/**
 * What a ranking card shows for one venue: a sentence when no club counts, else the table
 * with at most five places, the legend and the line that says which clubs count and how many.
 * The order is the answer, and the caption says which way it runs, so the table does not sort.
 * `low` is the card Het moeilijkst, which runs from low to high; the caption names the venue
 * and the choice of competition.
 */
function RankingPanel({
  address,
  choice,
  clubs,
  competitions,
  includesTwoPointSeasons,
  low,
  places,
  query,
  since,
  venue,
}: {
  address: string
  choice: CompetitionChoice
  /** How many clubs have the minimum of matches, also those without a place in the table. */
  clubs: number
  /** The competitions of the matches the places count, which name the league. */
  competitions: readonly string[]
  /** Whether a counted match is of a season that gave two points for a win. */
  includesTwoPointSeasons: boolean
  /** True for the card Het moeilijkst, which runs from low to high. */
  low: boolean
  places: PointsPlace[]
  query: string
  since: string
  venue: Venue
}) {
  if (places.length === 0) {
    return <Text>{`Nog geen club met minstens ${topPointsMinimum[choice]} ${venueMatches[venue]}.`}</Text>
  }

  const caption = (what: string) =>
    `${what}${venueWords[venue]}${choice === 'all' ? '' : `, in ${competitionWords(choice, competitions)}`}`
  const lead = low
    ? 'waartegen sc Heerenveen gemiddeld de minste punten per wedstrijd haalt, van laag naar hoog'
    : 'waartegen sc Heerenveen gemiddeld de meeste punten per wedstrijd haalt, van hoog naar laag'

  return (
    <>
      <DataTable
        caption={caption(`${places.length === 1 ? 'De club' : `De eerste ${places.length} clubs`} ${lead}`)}
        columns={['Club', { ...tableColumns.pointsPerMatch, key: true }, tableColumns.played]}
        legend={topPointsLegend()}
        rows={places.map((place) => ({
          cells: [formatNumber(place.points / place.played, 2), place.played],
          header: place.name,
          href: `${address}/${place.slug}${query}`,
          position: place.place,
        }))}
        sortable={false}
      />
      <PointsLine points={{ includesTwoPointSeasons, perWin: 3 }} />
      <BasedOnSince
        choice={choice}
        competitions={competitions}
        condition={`tegen clubs met minstens ${topPointsMinimum[choice]} ${venueMatches[venue]}`}
        sentence={`Daaraan ${clubs === 1 ? 'voldoet' : 'voldoen'} ${formatNumber(clubs)} ${clubs === 1 ? 'tegenstander' : 'tegenstanders'}.`}
        since={since}
      />
    </>
  )
}

/** The panels of a ranking card, one for each venue, from the records of each. */
function rankingPanels(
  rank: (
    records: readonly PublicClubRecord[],
    choice: CompetitionChoice,
  ) => { clubs: number; includesTwoPointSeasons: boolean; places: PointsPlace[] },
  records: Record<Venue, PublicClubRecord[]>,
  rest: Omit<Parameters<typeof RankingPanel>[0], 'clubs' | 'includesTwoPointSeasons' | 'places' | 'venue'>,
) {
  return Object.fromEntries(
    venues.map((venue) => {
      const { clubs, includesTwoPointSeasons, places } = rank(records[venue], rest.choice)

      return [
        venue,
        <RankingPanel
          {...rest}
          clubs={clubs}
          includesTwoPointSeasons={includesTwoPointSeasons}
          key={venue}
          places={places}
          venue={venue}
        />,
      ]
    }),
  ) as Record<Venue, ReactNode>
}
