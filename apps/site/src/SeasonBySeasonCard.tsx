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
import { seasonBySeasonCard } from './matchShortcuts'
import { matchesPath } from './season-page'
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

/** A place as a table says it: `3`, or `3 (Eerste divisie)` outside the Eredivisie. */
export const placeCell = (position: number, competition: StandingsCompetition): DataTableCell => ({
  sortValue: position,
  // "(Eerste divisie)" may stand on a second line, as a whole.
  text: placeInLeague(position, competition).replace('Eerste divisie', 'Eerste\u00a0divisie'),
  wraps: true,
})

/** A place as a sentence or a table says it: `3`, or `3 (Eerste divisie)`. */
export const placeInLeague = (position: number, competition: StandingsCompetition) =>
  competition === 'Eredivisie' ? String(position) : `${position} (${competition})`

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

/**
 * The card "Seizoen voor seizoen": every season we have matches of, the newest first, with our
 * place in the league we played in, the matches won, drawn and lost, and the goals for and
 * against. On top is our place through the years as a line, with place 1 at the top (hidden
 * from a screen reader, which has the table). The table shows the latest five seasons and a
 * button shows the rest; without JavaScript every season is there. A season is a link to its
 * matches. The season going on is marked "nu". The place is that of the league we played in
 * whatever the choice: the Eredivisie, and for a season in the Eerste divisie the table says
 * so ("3 (Eerste divisie)"), the chart shows it as a dotted stretch of the line under the
 * axis, and a line under the table names those seasons. We know the place from the
 * first season with a table (`places`); a season without one has a dash and "geen stand" for a
 * screen reader, and without any table a line says that we don't know the place yet. The
 * figures follow the choice of
 * competition (`tallies`, see `seasonTalliesOf`). `seasons` are the seasons with matches, the
 * newest first. Without a season there is no card.
 */
export function SeasonBySeasonCard({
  choice,
  competitions,
  current,
  level = 2,
  places,
  seasons,
  tallies,
}: {
  choice: CompetitionChoice
  /** The competitions of the matches of every season, which name the league. */
  competitions: readonly string[]
  current: string
  level?: 2 | 3
  places: readonly FinalPlace[]
  seasons: readonly string[]
  tallies: ReadonlyMap<string, SeasonTally>
}) {
  if (seasons.length === 0) {
    return null
  }

  const first = places.at(0)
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
      href: seasonAddress(matchesPath, season, current),
      ...(place === undefined ? { note: 'geen stand' } : {}),
    }
  }
  const caption = (what: string) =>
    `${what} van sc Heerenveen: de plek in de competitie waarin we speelden, de wedstrijden gewonnen, gelijk en verloren en de doelpunten voor en tegen${choice === 'all' ? '' : `, in ${competitionWords(choice, competitions)}`}`
  const { apart, from, max, ticks, values } = lineOf(places)
  const elsewhere = places.flatMap(({ row, season }) =>
    row === undefined || row.competition === 'Eredivisie' ? [] : [{ competition: row.competition, season }],
  )
  const deductions = places.flatMap(({ row, season }) =>
    row !== undefined && row.pointsDeducted > 0 ? [{ points: row.pointsDeducted, season }] : [],
  )
  const labels = places.map(({ row, season }) =>
    row === undefined
      ? null
      : `${season}: plek ${row.position}${row.competition === 'Eredivisie' ? '' : ` in de ${row.competition}`}, ${row.points} punten`,
  )

  return (
    <Card aria-labelledby={seasonBySeasonCard.id}>
      <Heading anchor id={seasonBySeasonCard.id} level={level}>
        {seasonBySeasonCard.name}
      </Heading>
      {first === undefined ? null : (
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
      )}
      <DataTable.More about={`kolommen van ${seasonBySeasonCard.name}`}>
        <ShowAll moreLabel={`Toon alle ${seasons.length} seizoenen`} shown={shownSeasons} total={seasons.length}>
          <DataTable
            caption={caption('De seizoenen')}
            columns={columns}
            legend={legend}
            rows={seasons.map(rowOf)}
            // The seasons stand in their order, the newest first.
            sortable={false}
          />
        </ShowAll>
      </DataTable.More>
      {deductions.map(({ points, season }) => (
        <Text
          appearance="meta"
          key={season}
        >{`${season}: ${points} ${points === 1 ? 'punt' : 'punten'} afgetrokken`}</Text>
      ))}
      {elsewhere.length === 0 ? null : (
        <Text appearance="meta">
          {`In ${seasonsText(elsewhere.map(({ season }) => season))} speelden we in de ${[...new Set(elsewhere.map(({ competition }) => competition))].join(' en de ')}. In de grafiek zakt de lijn dan gestippeld onder de as.`}
        </Text>
      )}
      {first === undefined ? <Text appearance="meta">De plek kennen we nog niet.</Text> : null}
    </Card>
  )
}
