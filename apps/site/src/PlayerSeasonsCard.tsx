import {
  Card,
  CardLink,
  DataTable,
  type DataTableCell,
  Heading,
  legendOf,
  type MoreColumn,
  ShirtNumber,
  type TableColumn,
  tableColumns,
} from '@fansite/design-system'

import type { PlayerSeason } from './player-seasons'

import { type CompetitionChoice, competitionWords } from './competition'
import { playedUnknown } from './player-charts'
import { nextSeason } from './player-page'
import { seasonRanges } from './season-ranges'

/** The figures a column can show, each a field of `PlayerSeason`. */
type FigureId = 'assists' | 'cleanSheets' | 'conceded' | 'goals' | 'minutes' | 'played' | 'red' | 'started' | 'yellow'

/** The columns of a goalkeeper: matches, minutes, clean sheets, goals against and the cards. */
const goalkeeperColumns: readonly FigureId[] = ['played', 'minutes', 'cleanSheets', 'conceded', 'yellow', 'red']

/** The columns of everyone else: matches, minutes, line-ups, goals, assists and the cards. */
const fieldColumns: readonly FigureId[] = ['played', 'minutes', 'started', 'goals', 'assists', 'yellow', 'red']

/**
 * The columns that go behind the button "Toon meer" where the card is narrow, as on a phone
 * (#1624, #1782): the line-ups and the cards, and for a goalkeeper, who has no line-ups here,
 * only the red cards. Where the table still does not fit, the minutes go too, and for a
 * goalkeeper the yellow cards after them (#1851). Each goes only where it must: with the
 * seasons whole, a goalkeeper needs 322 pixels with the minutes and 250 without them, and
 * everyone else 276 and 204. The words are those of `DataTableColumn.more`.
 *
 * With at most `columnsThatFit` columns of figures none of them goes (#2812): they stand next
 * to the season on a phone of 320 pixels, so the button would only hide figures that fit.
 */
const moreColumns = (goalkeeper: boolean): Partial<Record<FigureId, MoreColumn>> =>
  goalkeeper
    ? { minutes: 'narrow', red: true, yellow: 'narrowest' }
    : { minutes: 'narrowest', red: true, started: true, yellow: true }

/** The most columns of figures that stand next to the season on the narrowest phone. */
const columnsThatFit = 4

/** The id of the card, for the heading that names it. */
export const playerSeasonsCardId = 'per-seizoen'

/** What a screen reader reads for the row between two spells, in place of the sign. */
const gapHeader = 'niet bij sc Heerenveen'

/** The line under the table when a season has a dash for the minutes (#1674). */
const minutesNote = 'Minuten tellen alleen in een seizoen met een opstelling bij elke wedstrijd.'

/**
 * The quiet dash of a figure that we do not have, with the words a screen reader reads: a
 * figure we do not have is never a nought.
 */
const dash = { missing: 'niet bekend' } as const

/** The line under the table when a season misses assists (#2609). */
export const partlyAssistsNote = 'Niet van elk doelpunt weten we wie de assist gaf.'

/**
 * A figure of a season as the table knows it. In a season with only part of the line-ups and
 * none with him in it (`playedUnknown`), a nought of anything but his goals is not a fact:
 * we don't know whether he played (issue 2926).
 */
const figureOf = (season: PlayerSeason, id: FigureId) =>
  id !== 'goals' && playedUnknown(season) && season[id] === 0 ? undefined : season[id]

/** What the table shows for a player: the columns, the rows and the sentences under it. */
export type PlayerSeasonsTable = {
  /** The icons and words of the columns, in order. */
  columns: (TableColumn & { id: FigureId })[]
  /** Whether a column adds up every season: the total is then complete. */
  complete: Record<FigureId, boolean>
  /**
   * The seasons, the newest or the oldest first, and with two or more seasons the total. A
   * figure we do not have is a dash.
   */
  rows: {
    cells: DataTableCell[]
    gap?: true
    header: string
    previousShirtNumber?: number
    season?: string
    shirtNumber?: number
  }[]
}

/**
 * The card "Per seizoen" of the page of a player (#1082): a table with a row for each season,
 * the newest first or for a player who has left the oldest (#2831), and with two or more
 * seasons a row Totaal. The season is a link to its page Spelers, with the shirt number under
 * it. The columns follow his line (see `playerSeasonsTable`), and under the table stand the
 * icons with their words and the sentences that say what a dash and the total mean (see
 * `playerSeasonsNotes`).
 */
export function PlayerSeasonsCard({
  address,
  competition = 'all',
  competitions,
  goalkeeper,
  links = [],
  name,
  oldestFirst = false,
  seasons,
}: {
  /** The address of the page Spelers of a season, such as `/spelers/2025-26`. */
  address: (season: string) => string
  /** The matches the table counts (#1103): all, or those of the league, the cup or Europe. */
  competition?: CompetitionChoice
  /** The competitions he played or scored in, which name the league. */
  competitions: readonly string[]
  goalkeeper: boolean
  /** The list pages he has (#2525, #2526): the strip at the foot links to each. */
  links?: readonly { href: string; label: string }[]
  name: string
  /** Whether he has left, so the oldest season stands first (#2831). */
  oldestFirst?: boolean
  /** His seasons, the newest first. */
  seasons: readonly PlayerSeason[]
}) {
  const table = playerSeasonsTable(seasons, goalkeeper, competition !== 'all', oldestFirst)
  const hasTotal = table.rows.some((row) => row.season === undefined && row.gap !== true)

  if (seasons.length === 0 || table.columns.length === 0) {
    return null
  }

  // A table with no column behind the button gets no button: it would have nothing to show. The
  // columns that go only on a narrower card count for nothing here: such a table is narrow.
  const hasMore = table.columns.some(({ more }) => more === true)
  const dataTable = (
    <DataTable
      caption={`De cijfers van ${name} per seizoen bij sc Heerenveen, ${competition === 'all' ? '' : `alleen ${competitionWords(competition, competitions)}, `}${oldestFirst ? 'het oudste' : 'het nieuwste'} seizoen eerst${hasTotal ? ', met het totaal onderaan' : ''}`}
      columns={[
        'Seizoen',
        ...table.columns.map(({ icon, more, name: word }) => ({
          icon,
          ...(more === undefined ? {} : { more }),
          name: word,
        })),
      ]}
      contextRowHeaders
      legend={legendOf(
        table.columns,
        legendLines(
          playerSeasonsNotes(
            // The notes that list single seasons name them in the order of the rows.
            oldestFirst ? seasons.toReversed() : seasons,
            table,
            goalkeeper,
            competition !== 'all',
          ),
        ),
      )}
      rows={table.rows.map((row) => ({
        cells: row.cells,
        ...(row.gap === true ? { gap: true } : {}),
        header: row.header,
        ...(row.season === undefined ? (row.gap === true ? {} : { total: true }) : { href: address(row.season) }),
        ...(row.shirtNumber === undefined
          ? {}
          : { aside: <ShirtNumber number={row.shirtNumber} previous={row.previousShirtNumber} /> }),
      }))}
      // The total stays at the bottom and a gap where it is, so the table does not sort.
      sortable={false}
    />
  )

  return (
    <Card aria-labelledby={playerSeasonsCardId}>
      <Heading anchor id={playerSeasonsCardId} level={2}>
        Per seizoen
      </Heading>
      {hasMore ? <DataTable.More about="kolommen van Per seizoen">{dataTable}</DataTable.More> : dataTable}
      {links.length === 0 ? null : (
        <Card.Strip tone="blue">
          {links.map((link) => (
            <CardLink href={link.href} key={link.href}>
              {link.label}
            </CardLink>
          ))}
        </Card.Strip>
      )}
    </Card>
  )
}

/** The notes in the lines of the legend: the dash on its own line, the others after it. */
const legendLines = (notes: readonly string[]) => {
  const isDash = (note: string) => note.startsWith('Een streepje:')

  return [...notes.filter(isDash), notes.filter((note) => !isDash(note)).join(' ')]
}

/**
 * The lines under the legend: what a dash means, one short line for each kind of gap in the
 * line-ups (some, none, the table of Wikipedia) with the seasons as ranges, and that the total
 * counts only the seasons with a figure.
 */
export function playerSeasonsNotes(
  seasons: readonly PlayerSeason[],
  table: PlayerSeasonsTable,
  goalkeeper: boolean,
  league = false,
): string[] {
  const notes: string[] = []
  const shown = table.columns.map(({ id }) => id)
  // Under the Eredivisie a season of the Wikipedia table has dashes, for the reason below.
  const dashed = seasons.filter(
    (season) =>
      !(league && season.source === 'wikipedia') &&
      shown.some((id) => id !== 'minutes' && figureOf(season, id) === undefined),
  )

  if (goalkeeper) {
    notes.push('De nul en tegendoelpunten tellen alleen de wedstrijden die hij van begin tot eind speelde.')
  }
  if (dashed.length > 0) {
    // A season of Wikipedia can have line-ups of some matches: then it is that figure we miss.
    notes.push(
      dashed.some((season) => season.recordedMatches > 0)
        ? 'Een streepje: dat cijfer hebben we niet van dat seizoen.'
        : 'Een streepje: van dat seizoen hebben we geen opstellingen.',
    )
  }
  if (
    shown.includes('minutes') &&
    // A season whose minutes nobody knows has its own line below.
    seasons.some((season) => season.minutes === undefined && season.unknownMinutes === undefined)
  ) {
    notes.push(minutesNote)
  }
  const unknownMinutes = seasons.reduce((total, season) => total + (season.unknownMinutes ?? 0), 0)

  if (shown.includes('minutes') && unknownMinutes > 0) {
    const matches = unknownMinutes === 1 ? '1 wedstrijd' : `${unknownMinutes} wedstrijden`

    notes.push(`Van ${matches} kennen we de minuten niet. Die tellen niet mee.`)
  }
  // One short line for each kind of gap, with the seasons as ranges.
  const some = seasons.filter((season) => season.source === 'some-lineups')

  if (some.length > 0) {
    const counted = ({ matchesInSeason, recordedMatches }: PlayerSeason) => `${recordedMatches} van ${matchesInSeason}`

    notes.push(`Opstellingen: ${some.map((season) => `${season.season} (${counted(season)})`).join(', ')}.`)
  }
  const seasonsFrom = (source: PlayerSeason['source']) => seasons.filter((season) => season.source === source)
  const lines = [
    ['Alleen de doelpunten', seasonsFrom('none').filter((season) => !season.cardsPartly)],
    ['Alleen de doelpunten en kaarten', seasonsFrom('none').filter((season) => season.cardsPartly)],
    [league ? 'Geen cijfers per competitie' : 'Cijfers van Wikipedia', seasonsFrom('wikipedia')],
  ] as const

  for (const [words, found] of lines) {
    if (found.length > 0) {
      notes.push(`${words}: ${seasonRanges(found.map(({ season }) => season))}.`)
    }
  }
  const hasTotal = table.rows.some((row) => row.season === undefined && row.gap !== true)

  if (hasTotal && shown.some((id) => !table.complete[id])) {
    notes.push('Het totaal telt alleen de seizoenen met een cijfer.')
  }
  if (shown.includes('assists') && seasons.some((season) => season.assistsPartly)) {
    notes.push(partlyAssistsNote)
  }
  const carded = seasons.filter((season) => season.cardsPartly)

  if ((shown.includes('yellow') || shown.includes('red')) && carded.length > 0) {
    notes.push(`Niet van elke wedstrijd kennen we de kaarten: ${seasonRanges(carded.map(({ season }) => season))}.`)
  }

  return notes
}

/**
 * The columns by the line of the player, without the column that has no figure in any season,
 * and a row for each season, the newest first unless `oldestFirst`, and a row Totaal when two
 * or more seasons count (#2608). Under a chosen competition (`chosen`) a season in which we
 * know he neither played nor scored in it does not count. The total adds up the seasons that
 * have a figure; `complete` says for each column whether that is every season. The column of
 * the minutes stands with the others, also when no season has them, and its total is then a
 * dash.
 */
export function playerSeasonsTable(
  seasons: readonly PlayerSeason[],
  goalkeeper: boolean,
  chosen = false,
  oldestFirst = false,
): PlayerSeasonsTable {
  const wanted = goalkeeper ? goalkeeperColumns : fieldColumns
  const known = (id: FigureId) => seasons.some((season) => season[id] !== undefined)
  const others = wanted.some((id) => id !== 'minutes' && known(id))
  const ids = wanted.filter((id) => known(id) || (id === 'minutes' && others))
  const more = ids.length > columnsThatFit ? moreColumns(goalkeeper) : {}
  const totals = (id: FigureId): DataTableCell => {
    const total = seasons.reduce((sum, season) => sum + (season[id] ?? 0), 0)
    // A total of nought is no fact either when we don't know it of some season.
    if (total === 0 && seasons.some((season) => season[id] === 0 && figureOf(season, id) === undefined)) {
      return dash
    }
    // No assist known, and we may miss one in some season: the total is not a nought either.
    const unsure =
      id === 'assists' && total === 0 && seasons.some((season) => season.assists === undefined || season.assistsPartly)

    return known(id) && !unsure ? total : dash
  }
  const cellOf = (season: PlayerSeason, id: FigureId): DataTableCell =>
    id === 'assists' && season.assists === 0 && season.assistsPartly ? dash : (figureOf(season, id) ?? dash)

  const counting = chosen
    ? seasons.filter((season) => playedUnknown(season) || !(season.played === 0 && !season.goals))
    : seasons

  // The row of a gap stands between its two seasons, so it holds in either order.
  const rows = seasons.flatMap((season, index) => {
    const older = seasons[index + 1]
    const row = {
      cells: ids.map((id) => cellOf(season, id)),
      header: season.season,
      season: season.season,
      ...(season.shirtNumber === undefined ? {} : { shirtNumber: season.shirtNumber }),
      ...(season.previousShirtNumber === undefined ? {} : { previousShirtNumber: season.previousShirtNumber }),
    }

    // A season that does not follow the one before it (they come newest first): he was away.
    return older !== undefined && nextSeason(older.season) !== season.season
      ? [row, { cells: [], gap: true as const, header: gapHeader }]
      : [row]
  })

  return {
    columns: ids.map((id) => ({ ...tableColumns[id], id, ...(more[id] === undefined ? {} : { more: more[id] }) })),
    complete: Object.fromEntries(
      wanted.map((id) => [id, seasons.every((season) => figureOf(season, id) !== undefined)]),
    ) as Record<FigureId, boolean>,
    rows: [
      ...(oldestFirst ? rows.toReversed() : rows),
      ...(counting.length < 2 ? [] : [{ cells: ids.map((id) => totals(id)), header: 'Totaal' }]),
    ],
  }
}
