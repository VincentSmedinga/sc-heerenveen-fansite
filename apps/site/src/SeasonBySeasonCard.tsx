import type { StandingsCompetition } from '@fansite/db/schema'
import type { CSSProperties } from 'react'

import {
  BarChart,
  Card,
  DataTable,
  type DataTableCell,
  Heading,
  ShowAll,
  tableColumns,
  tableLegend,
  Text,
} from '@fansite/design-system'

import type { CompetitionChoice } from './competition'
import type { FinalPlace } from './matches'
import type { SeasonTally } from './seasonTally'

import { competitionWords } from './competition'
import { seasonBySeasonCard, seasonsCard } from './matchShortcuts'
import { matchesPath, seasonThemePath } from './season-page'
import { seasonAddress } from './seasons'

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

/** How many of the latest seasons the table shows before the button. */
const shownSeasons = 5

const figureColumns = [
  { ...tableColumns.won, more: true },
  { ...tableColumns.drawn, more: true },
  { ...tableColumns.lost, more: true },
  tableColumns.goals,
] as const
const columns = ['Seizoen', 'Plek', ...figureColumns] as const
const legend = tableLegend([...figureColumns.slice(0, 3), { ...tableColumns.goals, note: 'voor–tegen' }])

/** Our place through the years as a line, with place 1 at the top and a number per season. */
function PlaceChart({ places }: { places: readonly FinalPlace[] }) {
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
 * The table of the seasons, the newest first, with our place in the league we played in, the
 * matches won, drawn and lost, and the goals for and against. The table shows the latest five
 * seasons and a button shows the rest; without JavaScript every season is there. A season is a
 * link to its page at `path`. The season going on is marked "nu".
 */
function SeasonsTable({
  about,
  choice,
  competitions,
  current,
  path,
  places,
  seasons,
  tallies,
}: {
  /** The name of the card, for the button of the columns. */
  about: string
  choice: CompetitionChoice
  competitions: readonly string[]
  current: string
  path: string
  places: readonly FinalPlace[]
  seasons: readonly string[]
  tallies: ReadonlyMap<string, SeasonTally>
}) {
  const placeOf = new Map(places.map((place) => [place.season, place.row]))
  const rowOf = (season: string) => {
    const place = placeOf.get(season)
    const tally = tallies.get(season)

    return {
      cells: [
        place === undefined ? '–' : placeCell(place.position, place.competition),
        ...(tally === undefined
          ? ['–', '–', '–', '–']
          : [tally.won, tally.drawn, tally.lost, `${tally.goalsFor}–${tally.goalsAgainst}`]),
      ],
      display: (
        <>
          <Text as="span" className="hf-data-table-whole">
            {season}
          </Text>
          {season === current ? ' (nu)' : null}
        </>
      ),
      header: season === current ? `${season} (nu)` : season,
      href: seasonAddress(path, season, current),
      ...(place === undefined ? { note: 'geen stand' } : {}),
    }
  }

  return (
    <DataTable.More about={`kolommen van ${about}`}>
      <ShowAll moreLabel={`Toon alle ${seasons.length} seizoenen`} shown={shownSeasons} total={seasons.length}>
        <DataTable
          caption={`De seizoenen van sc Heerenveen: de plek in de competitie waarin we speelden, de wedstrijden gewonnen, gelijk en verloren en de doelpunten voor en tegen${choice === 'all' ? '' : `, in ${competitionWords(choice, competitions)}`}`}
          columns={columns}
          legend={legend}
          rows={seasons.map(rowOf)}
          // The seasons stand in their order, the newest first.
          sortable={false}
        />
      </ShowAll>
    </DataTable.More>
  )
}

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
        ...(places.some(({ row }) => row !== undefined) ? ['De plek is die in de competitie.'] : []),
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
}

/**
 * The card "Seizoen voor seizoen" of the theme page Historie: the chart of our place through
 * the years, across the page, with what it shows under it. It is hidden from a screen reader,
 * which has the table of the card "De seizoenen" (see SeasonsCard). The place is that of the
 * league we played in, whatever the choice of competition. The paragraph says that, where the
 * figures are, the points taken off, and the seasons in the Eerste divisie with the dotted
 * line. Without any table there is no chart, and the card says that we don't know the place
 * yet.
 */
export function PlaceBySeasonCard({ places }: { places: readonly FinalPlace[] }) {
  const known = places.length > 0

  return (
    <Card aria-labelledby={seasonBySeasonCard.id}>
      <Heading anchor id={seasonBySeasonCard.id} level={2}>
        {seasonBySeasonCard.name}
      </Heading>
      {known ? <PlaceChart places={places} /> : null}
      <Closing
        sentences={
          known
            ? [
                'Onze plek per seizoen in de competitie waarin we speelden.',
                `De cijfers staan in ${seasonsCard.name}.`,
                ...deductionSentences(places),
                ...elsewhereSentences(places),
              ]
            : ['De plek kennen we nog niet.']
        }
      />
    </Card>
  )
}

/**
 * The card "Seizoen voor seizoen" of Cijfers: every season we have matches of, the newest
 * first. On top is our place through the years as a line, with place 1 at the top (hidden from
 * a screen reader, which has the table, see SeasonsTable). A season is a link to its matches.
 * The place is that of the league we played in whatever the choice: the Eredivisie, and for a
 * season in the Eerste divisie the table has a footnote that says so ("3*"), and the chart
 * shows it as a dotted stretch of the line under the axis. We know the place from the first
 * season with a table (`places`); a season without one has a dash and "geen stand" for a screen
 * reader. The figures follow the choice of competition (`tallies`, see `seasonTalliesOf`).
 * `seasons` are the seasons with matches, the newest first. Without a season there is no card.
 *
 * The paragraph at the end says, in this order: for every choice but the league, which
 * competitions the figures count and, when we know a place, that the place is that in the
 * league; the points taken off; the seasons in the Eerste divisie and the dotted line; and,
 * for the choices all and league, the league results we miss of a season that is over (see
 * `missingResultsOf`, with `leagueTallies`, the tallies of the league). Without any table it
 * says that we don't know the place yet.
 */
export function SeasonBySeasonCard({
  choice,
  competitions,
  current,
  leagueTallies,
  level = 2,
  places,
  seasons,
  tallies,
}: SeasonsProps & { level?: 2 | 3 }) {
  if (seasons.length === 0) {
    return null
  }

  const first = places.at(0)

  return (
    <Card aria-labelledby={seasonBySeasonCard.id}>
      <Heading anchor id={seasonBySeasonCard.id} level={level}>
        {seasonBySeasonCard.name}
      </Heading>
      {first === undefined ? null : <PlaceChart places={places} />}
      <SeasonsTable
        about={seasonBySeasonCard.name}
        choice={choice}
        competitions={competitions}
        current={current}
        path={matchesPath}
        places={places}
        seasons={seasons}
        tallies={tallies}
      />
      <Closing
        sentences={[
          ...countedSentences(choice, competitions, places),
          ...deductionSentences(places),
          ...elsewhereSentences(places),
          ...(choice === 'all' || choice === 'league' ? missingResultsOf(places, seasons, leagueTallies) : []),
          ...(first === undefined ? ['De plek kennen we nog niet.'] : []),
        ]}
      />
    </Card>
  )
}

/**
 * The card "De seizoenen" of the theme page Historie: the table of every season we have
 * matches of (see SeasonsTable), where each season is a link to its page Seizoen. The figures
 * follow the choice of competition and the place does not. The paragraph at the end says, in
 * this order: where a season links to; for every choice but the league, which competitions the
 * figures count and that the place is that in the league; and, for the choices all and league,
 * the league results we miss of a season that is over. Without a season there is no card.
 */
export function SeasonsCard({ choice, competitions, current, leagueTallies, places, seasons, tallies }: SeasonsProps) {
  if (seasons.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={seasonsCard.id}>
      <Heading anchor id={seasonsCard.id} level={2}>
        {seasonsCard.name}
      </Heading>
      <SeasonsTable
        about={seasonsCard.name}
        choice={choice}
        competitions={competitions}
        current={current}
        path={seasonThemePath}
        places={places}
        seasons={seasons}
        tallies={tallies}
      />
      <Closing
        sentences={[
          'Een seizoen linkt naar zijn pagina Seizoen.',
          ...countedSentences(choice, competitions, places),
          ...(choice === 'all' || choice === 'league' ? missingResultsOf(places, seasons, leagueTallies) : []),
        ]}
      />
    </Card>
  )
}
