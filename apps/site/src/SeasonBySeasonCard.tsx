import type { PublicStaff } from '@fansite/db/queries'
import type { StandingsCompetition } from '@fansite/db/schema'
import type { CSSProperties } from 'react'

import {
  BarChart,
  Card,
  DataTable,
  type DataTableCell,
  Disclosure,
  Emphasis,
  Heading,
  Link,
  PlayerList,
  ShowAll,
  tableColumns,
  tableLegend,
  Text,
} from '@fansite/design-system'

import type { FinalPlace } from './matches'
import type { SeasonTally } from './seasonTally'

import { periodLineOf, periodOf } from './coachResults'
import { coachSlicesOf } from './coachSlices'
import { type CompetitionChoice, competitionQuery, competitionWords } from './competition'
import { DataLine, whateverChosen } from './DataLine'
import { ListLink } from './ListPage'
import { seasonBySeasonCard, seasonsCard } from './matchShortcuts'
import { nameRowsOf } from './nameRows'
import { splitPersonName } from './player-name'
import { seasonListPath, seasonThemePath } from './season-page'
import { seasonAddress } from './seasons'
import { scoreCell } from './table-values'

/** The Eredivisie has 18 clubs, so the line always spans the whole table: 1 to 18. */
const clubsInTable = 18

/** The places that get a number at the side of the line, from the top. */
const tickPlaces = [1, 5, 10, 15, 18] as const

/**
 * How many places the line goes under the ground at most. At the height of the chart that is
 * within the row of numbers under it, above the word "Seizoen".
 */
const dipPlaces = 3

/** A stretch under the ground that starts in one of these places meets the first number. */
const firstPlaces = 5

/**
 * The line of the chart. The chart grows upwards, and place 1 is the top, so a place is turned
 * into a height: place 1 is the highest (`max`) and place 18 the lowest of the Eredivisie,
 * just above the ground. A season without a row is a gap (`null`). A table with more clubs
 * than 18 stretches the scale.
 * A season in another league than the Eredivisie goes under the ground: it is not read as a
 * place in the Eredivisie, and the line drops through the axis. Those seasons are `apart`, a
 * dotted stretch of the line, as many places under the ground as their place, and at most
 * `dipPlaces`: with a lower place than that, all of them are drawn in proportion. `from` is the
 * first season with a number on the axis: the one after such a stretch at the start of the
 * line, and otherwise the first.
 */
export function lineOf(places: readonly FinalPlace[]) {
  const outside = places.map(({ row }) => (row === undefined || row.competition === 'Eredivisie' ? null : row.position))
  const deepest = Math.max(dipPlaces, ...outside.map((position) => position ?? 0))
  const line = lineOfPositions(places.map(({ row }) => (row?.competition === 'Eredivisie' ? row.position : null)))
  const start = outside.findIndex((position) => position !== null)
  const after = outside.findIndex((position, index) => index > start && position === null)

  return {
    ...line,
    apart: outside.map((position) => (position === null ? null : (-position * dipPlaces) / deepest)),
    from: start < 0 || start >= firstPlaces || after < 0 ? 0 : after,
  }
}

/** Seasons as a sentence says them: `1991/92 en 1992/93`, or `1991/92, 1992/93 en 1993/94`. */
const seasonsText = (seasons: readonly string[]) =>
  seasons.length < 2 ? (seasons[0] ?? '') : `${seasons.slice(0, -1).join(', ')} en ${seasons.at(-1)}`

/**
 * What we miss of the seasons of the table that are over: a sentence for each one whose
 * league table counts more matches than we have a result of in the league (`leagueTallies`).
 * The season going on and a season without a table say nothing.
 */
function missingResultsOf(
  places: readonly FinalPlace[],
  seasons: readonly string[],
  leagueTallies: ReadonlyMap<string, SeasonTally>,
) {
  return places.flatMap(({ now, row, season }) => {
    if (now || row === undefined || !seasons.includes(season)) {
      return []
    }

    const tally = leagueTallies.get(season)
    const unknown = row.played - (tally === undefined ? 0 : tally.won + tally.drawn + tally.lost)

    return unknown > 0
      ? [`Van ${unknown} van de ${row.played} competitiewedstrijden van ${season} kennen we de uitslag niet.`]
      : []
  })
}

/** A place in a table. Outside the Eredivisie a footnote names the league. */
export const placeCell = (position: number, competition: StandingsCompetition): DataTableCell =>
  competition === 'Eredivisie' ? position : { footnote: competition, sortValue: position, text: String(position) }

/** `lineOf` for places as plain numbers: `null` is a gap. The card per round uses it too. */
export function lineOfPositions(positions: readonly (null | number)[]) {
  const max = Math.max(clubsInTable, ...positions.map((position) => position ?? 0))

  return {
    max,
    ticks: tickPlaces.filter((place) => place <= max).map((place) => max + 1 - place),
    values: positions.map((position) => (position === null ? null : max + 1 - position)),
  }
}

/** The label of a season on the axis: `10/11` for `2010/11`. */
const shortSeason = (season: string) => season.slice(2)

/** How many of the latest seasons the card shows; the list page has them all. */
const shownSeasons = 5

const figureColumns = [
  { ...tableColumns.won, more: 'narrower' },
  { ...tableColumns.drawn, more: 'narrower' },
  { ...tableColumns.lost, more: 'narrower' },
  tableColumns.goals,
] as const
const columns = ['Seizoen', 'Plek', ...figureColumns] as const
/** The columns of the list page: every one of the card, none behind a button. */
const listColumns = [
  // A season sorts from the oldest to the newest, and a screen reader hears it that way.
  { date: true, name: 'Seizoen' },
  'Plek',
  tableColumns.won,
  tableColumns.drawn,
  tableColumns.lost,
  tableColumns.goals,
] as const
const goalsLegend = { ...tableColumns.goals, note: 'voor–tegen' }
const legend = tableLegend([...figureColumns.slice(0, 3), goalsLegend])
/** The same legend without columns behind a button. */
const listLegend = tableLegend([tableColumns.won, tableColumns.drawn, tableColumns.lost, goalsLegend])

/**
 * The text of the chart for a screen reader, which hides the chart: the head coaches with their
 * period, the newest first, behind a fold that is closed when the page loads. On a phone it
 * shows five and a button the rest. It is also where a name that the chart leaves out is found.
 */
function CoachPeriods({ coaches }: { coaches: readonly PublicStaff[] }) {
  const newest = coaches.toReversed()
  const players = newest.map((coach, index) => {
    const { givenName, surname } = splitPersonName(coach.name)

    return {
      facts: periodLineOf({ interim: coach.interim, period: periodOf(coach) }),
      key: `${index}-${coach.name}`,
      rest: givenName,
      surname,
    }
  })

  return (
    <Disclosure summary={`De ${coaches.length} hoofdtrainers met hun periode`}>
      <ShowAll
        moreLabel={`Toon alle ${coaches.length} hoofdtrainers`}
        narrow
        shown={shownCoaches}
        total={coaches.length}
      >
        <PlayerList columns={3} order="given-first" players={players} />
      </ShowAll>
    </Disclosure>
  )
}

/**
 * Our place through the years as a line, with place 1 at the top and a number per season. The
 * periods of the head coaches slice the chart, with their names in rows above the line.
 */
function PlaceChart({
  coaches,
  now,
  places,
}: {
  coaches: readonly PublicStaff[]
  now: Date
  places: readonly FinalPlace[]
}) {
  const { apart, from, max, ticks, values } = lineOf(places)
  const labels = places.map(({ row, season }) =>
    row === undefined
      ? null
      : `${season}: plek ${row.position}${row.competition === 'Eredivisie' ? '' : ` in de ${row.competition}`}, ${row.points} punten`,
  )

  return (
    <BarChart
      axis={{ from, labelOf: (slot) => shortSeason(places[slot]?.season ?? ''), title: 'Seizoen' }}
      bars={places.map(() => null)}
      max={max}
      slices={slicesOf(coaches, places, now)}
      // A line through 18 places needs more height than a chart of bars.
      style={{ '--hf-bar-chart-height': '7.5rem' } as CSSProperties}
      ticks={ticks}
      tickText={(height) => String(max + 1 - height)}
    >
      <BarChart.Trend apart={apart} labels={labels} values={values} />
    </BarChart>
  )
}

/**
 * The head coaches as the slices of the chart, each with the row of its name on each step
 * of the width of the chart. Without a coach there are none, and the chart is a plain line.
 */
function slicesOf(coaches: readonly PublicStaff[], places: readonly FinalPlace[], now: Date) {
  const first = places[0]

  return first === undefined || coaches.length === 0
    ? []
    : nameRowsOf(coachSlicesOf(coaches, first.season, now), places.length)
}

/** How many head coaches the fold shows on a phone before the button. */
const shownCoaches = 5

/**
 * A place in the order a sorted table puts them in: the places in the Eredivisie, then those of
 * another league, however high, so a first place there is not above a place in the Eredivisie.
 */
const placeSortValue = (position: number, competition: StandingsCompetition) =>
  competition === 'Eredivisie' ? position : outsideEredivisie + position

/** More than the clubs of any league, so it sorts behind every place in the Eredivisie. */
const outsideEredivisie = 1000

/** Why a cell of the table of the seasons has a dash, in the words a screen reader hears. */
const notKnown = 'niet bekend'
const notPlayed = 'niet gespeeld'
const notPlayedYet = 'nog niet gespeeld'
const dash = (missing: string): DataTableCell => ({ missing })

/**
 * A row per season, in the order of `seasons`: our place in the league we played in, the
 * matches won, drawn and lost, and the goals for and against, which sort on the goal
 * difference. A season is a link to its page Verloop, the season going on marked "nu".
 */
function seasonRows({
  choice,
  current,
  leagueTallies,
  places,
  seasons,
  tallies,
  unknownResults,
}: {
  choice: CompetitionChoice
  current: string
  leagueTallies: ReadonlyMap<string, SeasonTally>
  places: readonly FinalPlace[]
  seasons: readonly string[]
  tallies: ReadonlyMap<string, SeasonTally>
  unknownResults: ReadonlyMap<string, number>
}) {
  const placeOf = new Map(places.map((place) => [place.season, place.row]))

  // With the league among the choice, a table with matches says that we played.
  const league = choice === 'all' || choice === 'league'

  // The seasons with fewer league results than the table counts matches.
  const gaps = new Set(seasons.filter((season) => missingResultsOf(places, [season], leagueTallies).length > 0))

  return seasons.map((season) => {
    const place = placeOf.get(season)
    const tally = tallies.get(season)
    const unknown =
      unknownResults.has(season) || (league && (gaps.has(season) || (tally === undefined && (place?.played ?? 0) > 0)))
    const without = unknown ? notKnown : season === current ? notPlayedYet : notPlayed
    // A 0 of a season with a result we don't know may not be a 0.
    const figure = (value: number): DataTableCell => (value === 0 && unknown ? dash(notKnown) : value)

    return {
      cells: [
        place === undefined
          ? dash(notKnown)
          : place.competition === 'Eredivisie'
            ? place.position
            : {
                footnote: place.competition,
                sortValue: placeSortValue(place.position, place.competition),
                text: String(place.position),
              },
        ...(tally === undefined
          ? [dash(without), dash(without), dash(without), dash(without)]
          : [
              figure(tally.won),
              figure(tally.drawn),
              figure(tally.lost),
              scoreCell(tally.goalsFor, tally.goalsAgainst),
            ]),
      ],
      header: season === current ? `${season} (nu)` : season,
      href: seasonAddress(seasonThemePath, season, current),
      ...(place === undefined ? { note: 'geen stand' } : {}),
    }
  })
}

/** What a screen reader hears as the name of the table of the seasons. */
const seasonsCaption = (choice: CompetitionChoice, competitions: readonly string[]) =>
  `De seizoenen van sc Heerenveen: de plek in de competitie waarin we speelden, de wedstrijden gewonnen, gelijk en verloren en de doelpunten voor en tegen${choice === 'all' ? '' : `, in ${competitionWords(choice, competitions)}`}`

/**
 * For every choice but the league: which competitions the figures count and, when we know a
 * place, that the place is that in the league. The league counts the same matches as the place,
 * so it needs no sentence about them.
 */
const countedSentences = (choice: CompetitionChoice, competitions: readonly string[], places: readonly FinalPlace[]) =>
  choice === 'league'
    ? []
    : [
        `Winst, gelijk, verlies en doelpunten zijn van ${competitionWords(choice, competitions)}.`,
        ...(places.some(({ row }) => row !== undefined)
          ? ['De plek is die in de competitie, ook bij een andere keuze.']
          : []),
      ]

/** The points taken off in a season, as a sentence each. */
const deductionSentences = (places: readonly FinalPlace[]) =>
  places.flatMap(({ row, season }) =>
    row !== undefined && row.pointsDeducted > 0
      ? [`${season}: ${row.pointsDeducted} ${row.pointsDeducted === 1 ? 'punt' : 'punten'} afgetrokken.`]
      : [],
  )

/** The seasons in another league than the Eredivisie, and what the line does then. */
function elsewhereSentences(places: readonly FinalPlace[]) {
  const elsewhere = places.flatMap(({ row, season }) =>
    row === undefined || row.competition === 'Eredivisie' ? [] : [{ competition: row.competition, season }],
  )

  return elsewhere.length === 0
    ? []
    : [
        `In ${seasonsText(elsewhere.map(({ season }) => season))} speelden we in de ${[...new Set(elsewhere.map(({ competition }) => competition))].join(' en de ')}.`,
        'In de grafiek zakt de lijn dan gestippeld onder de as.',
      ]
}

/** The sentences at the end of a card, which stand in one paragraph. */
const Closing = ({ sentences }: { sentences: readonly string[] }) =>
  sentences.length === 0 ? null : <Text appearance="meta">{sentences.join(' ')}</Text>

/** A sentence for each season with matches of which we don't know the result. */
const unknownSentences = (
  seasons: readonly string[],
  unknownResults: ReadonlyMap<string, number>,
  said: readonly string[],
) =>
  seasons.flatMap((season) => {
    const unknown = unknownResults.get(season)

    return unknown === undefined || said.some((sentence) => sentence.includes(` van ${season} `))
      ? []
      : [`Van ${unknown} ${unknown === 1 ? 'wedstrijd' : 'wedstrijden'} van ${season} kennen we de uitslag niet.`]
  })

type SeasonsProps = {
  choice: CompetitionChoice
  /** The competitions of the matches of every season, which name the league. */
  competitions: readonly string[]
  current: string
  /** The tallies of the league, whatever the choice. */
  leagueTallies: ReadonlyMap<string, SeasonTally>
  places: readonly FinalPlace[]
  seasons: readonly string[]
  tallies: ReadonlyMap<string, SeasonTally>
  /** The results of the choice we don't know, per season (see `unknownResultsOf`). */
  unknownResults: ReadonlyMap<string, number>
}

/**
 * The card "Onze plek per seizoen" of the theme page Historie: the chart of our place through
 * the years, across the page, with what it shows under it. It is hidden from a screen reader,
 * which has the figures of all seasons in the table of the list page Seizoenen in cijfers (see
 * SeasonsList): the paragraph links there, so the chart has a full text alternative (1.1.1).
 * The place is that of the league we played in, whatever the choice of competition; the link
 * keeps the choice. The paragraph says that, where the figures are, the points taken off, and
 * the seasons in the Eerste divisie with the dotted line. The periods of the head coaches slice
 * the chart, with their names in it, and under the chart a sentence says what the slices are
 * and a closed fold (`CoachPeriods`) has every period in words. Without a coach with a period
 * the chart is the line alone and there is no fold. Without any table there is no chart, and
 * the card says that we don't know the place yet.
 */
export function PlaceBySeasonCard({
  choice,
  coaches,
  now,
  places,
}: {
  /** The choice of competition of the page, which the link to the list page keeps. */
  choice: CompetitionChoice
  /** The head coaches, in the order they began; none when they could not be read. */
  coaches: readonly PublicStaff[]
  now: Date
  places: readonly FinalPlace[]
}) {
  const known = places.length > 0
  const sliced = known && coaches.length > 0

  return (
    <Card aria-labelledby={seasonBySeasonCard.id}>
      <Heading anchor id={seasonBySeasonCard.id} level={2}>
        {seasonBySeasonCard.name}
      </Heading>
      {known ? <PlaceChart coaches={coaches} now={now} places={places} /> : null}
      {sliced ? (
        <>
          <Text appearance="meta">
            De vlakken zijn de hoofdtrainers. <Emphasis>Cursief</Emphasis> is interim.
          </Text>
          <CoachPeriods coaches={coaches} />
        </>
      ) : null}
      {known ? (
        // The text on either side of the link is one string each, so the server writes no
        // comments between the sentences.
        <Text appearance="meta">
          {'De cijfers van alle seizoenen staan in '}
          {/* Hidden words tell this link apart from the heading of the card it leads to. */}
          <Link href={`${seasonListPath}${competitionQuery(choice)}`}>
            {seasonsCard.name}
            <Text as="span" className="hf-visually-hidden">
              {' sinds 1990/91'}
            </Text>
          </Link>
          {['.', ...deductionSentences(places), ...elsewhereSentences(places)].join(' ')}
        </Text>
      ) : (
        <Text appearance="meta">De plek kennen we nog niet.</Text>
      )}
      {known ? <DataLine limits={whateverChosen('alleen de competitie')} /> : null}
    </Card>
  )
}

/**
 * The card "Seizoenen in cijfers" of the theme page Historie: the table of the latest five
 * seasons we have matches of, the newest first, and a link to the list page that has them all.
 * Each season is a link to its page Verloop. The figures follow the choice of competition and
 * the place does not. The paragraph under the table says, in this order: where a season links
 * to; for every choice but the league, which competitions the figures count and that the place
 * is that in the league; and, for the choices all and league, the league results we miss of a
 * season that is over and in the table. Without a season there is no card.
 */
export function SeasonsCard(props: SeasonsProps) {
  const { choice, competitions, current, leagueTallies, places, seasons, tallies, unknownResults } = props
  if (seasons.length === 0) {
    return null
  }

  const shown = seasons.slice(0, shownSeasons)
  const rows = seasonRows({ choice, current, leagueTallies, places, seasons: shown, tallies, unknownResults })

  return (
    <Card aria-labelledby={seasonsCard.id}>
      <Heading anchor id={seasonsCard.id} level={2}>
        {seasonsCard.name}
      </Heading>
      <DataTable.More about={`kolommen van ${seasonsCard.name}`}>
        <DataTable
          caption={seasonsCaption(choice, competitions)}
          columns={columns}
          legend={legend}
          rows={rows}
          // The latest five in their order: sorting them would say which is the best of five.
          sortable={false}
        />
      </DataTable.More>
      <Closing
        sentences={[
          'Een seizoen linkt naar zijn pagina Verloop.',
          ...tableSentences(choice, competitions, places, shown, leagueTallies, unknownResults, rows),
        ]}
      />
      {seasons.length > shownSeasons ? (
        <ListLink competition={choice} path={seasonListPath}>{`Alle ${seasons.length} seizoenen`}</ListLink>
      ) : null}
    </Card>
  )
}

/**
 * The table of the list page Seizoenen in cijfers (#2057): every season with all its columns,
 * sortable, the season kept in view while the figures scroll sideways, and what the card says
 * under its table about every season. Without script it is in the order of `seasons`.
 */
export function SeasonsList(props: SeasonsProps) {
  const { choice, competitions, current, leagueTallies, places, seasons, tallies, unknownResults } = props
  const rows = seasonRows({ choice, current, leagueTallies, places, seasons, tallies, unknownResults })

  return (
    <>
      <DataTable
        caption={seasonsCaption(choice, competitions)}
        columns={listColumns}
        legend={listLegend}
        rows={rows}
        stickyColumns
      />
      <Closing sentences={tableSentences(choice, competitions, places, seasons, leagueTallies, unknownResults, rows)} />
    </>
  )
}

/** What the dashes in the table mean, by the words a screen reader hears for them. */
function dashSentences(rows: ReturnType<typeof seasonRows>) {
  const words = new Set(
    rows.flatMap(({ cells }) =>
      cells.flatMap((cell) => (typeof cell === 'object' && cell.missing !== undefined ? [cell.missing] : [])),
    ),
  )
  const meanings = [
    ...(words.has(notKnown) ? ['dat cijfer kennen we niet'] : []),
    ...(words.has(notPlayed) ? ['we speelden dat seizoen niet in deze competitie'] : []),
    ...(words.has(notPlayedYet) ? ['we speelden dit seizoen nog niet in deze competitie'] : []),
  ]

  return meanings.length === 0 ? [] : [`Een streepje: ${meanings.join(', of ')}.`]
}

/**
 * What a table of seasons says under it: for every choice but the league what it counts, for
 * the choices all and league, the league results we miss of the seasons it shows, the other
 * results we don't know, and what its dashes mean.
 */
function tableSentences(
  choice: CompetitionChoice,
  competitions: readonly string[],
  places: readonly FinalPlace[],
  seasons: readonly string[],
  leagueTallies: ReadonlyMap<string, SeasonTally>,
  unknownResults: ReadonlyMap<string, number>,
  rows: ReturnType<typeof seasonRows>,
) {
  const league = choice === 'all' || choice === 'league' ? missingResultsOf(places, seasons, leagueTallies) : []

  return [
    ...countedSentences(
      choice,
      competitions,
      places.filter(({ season }) => seasons.includes(season)),
    ),
    ...league,
    ...unknownSentences(seasons, unknownResults, league),
    ...dashSentences(rows),
  ]
}
