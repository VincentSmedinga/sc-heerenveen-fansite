import type { ReactNode } from 'react'

import {
  Card,
  type CardGame,
  CardLink,
  DataTable,
  type DataTableProps,
  type DataTableRow,
  Heading,
  Match,
  OwnPointsCard,
  StatisticsCard,
  type StatisticsFigure,
  tableColumns,
  tableLegend,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { matchMoment } from '#src/match-format'
import { recordAddress } from '#src/record-data'

// The cards that more than one game of Fans shows (issue 1660). Each game gives its own words,
// columns and links.

/** What the line of a match in a card of a game needs. */
export type GameMatch = {
  clubSlug: string
  competition: string
  dateText: null | string
  extraTime?: boolean
  goalsAgainst?: null | number
  goalsFor?: null | number
  home: boolean
  kickoffAt: Date | null
  matchDate: string
  opponent: string
  round: string
  season: string
}

/** A row of a ranking, as far as the table needs it. */
export type StandRow = {
  place: number
  screenName: string
  /** `null` for an account that was closed. */
  supporterId: null | number
  total: number
}

const youNote = 'Jij'

/** What "In cijfers" counts for a game: this season, and the archive of the Fansite. */
export type GameFigures = {
  /** The archive of the Fansite. Without it the card has no archive figure. */
  archive?: { count: number; label: string }
  /**
   * This season. Without it the card has no figure of the season. `labelOne` is the label for
   * a count of one.
   */
  season?: { count: number; label: string; labelOne: string }
}

/**
 * The card "In cijfers" beside a game without a login: the figure of the season and the one of
 * the archive, as far as the game has them, always as they are and with no threshold (#2269).
 * `extra` are figures that are neither, such as the word "Nieuw" for a game without an archive.
 */
export function GameStatisticsCard({
  extra = [],
  figures,
  game,
  ...name
}: {
  extra?: readonly StatisticsFigure[]
  figures: GameFigures
  game: CardGame
  /** For a page with a card for each game: the heading that says which game it is of. */
  heading?: string
  id?: string
}) {
  const list: StatisticsFigure[] = [
    ...(figures.season === undefined
      ? []
      : [
          {
            figure: formatNumber(figures.season.count),
            label: figures.season.count === 1 ? figures.season.labelOne : figures.season.label,
          },
        ]),
    ...(figures.archive === undefined
      ? []
      : [{ figure: formatNumber(figures.archive.count), label: figures.archive.label }]),
    ...extra,
  ]

  return <StatisticsCard figures={list} game={game} {...name} />
}

/**
 * The card "Vorige ronde" beside a game (#2269): what the last round brought. A game gives the
 * match or the quiz and the figures as children, and the link to more.
 */
export function LastRoundCard({
  children,
  game,
  id = 'vorige-ronde',
}: {
  children: ReactNode
  game: CardGame
  id?: string
}) {
  return (
    <Card aria-labelledby={id} game={game} surface="soft">
      <Heading id={id} level={2}>
        Vorige ronde
      </Heading>
      {children}
    </Card>
  )
}

/**
 * The match of a card, in the look of the lists: the day and the competition small above. With
 * `played` it shows the result and links to the record, and without it the match to come.
 */
export function MatchLine({
  match,
  now,
  played = false,
  tag,
}: {
  match: GameMatch
  now: Date
  played?: boolean
  /** A label at the end of the line with the competition and the round. */
  tag?: ReactNode
}) {
  const shared = {
    competition: match.competition,
    home: match.home,
    opponent: match.opponent,
    round: match.round,
    ...(tag === undefined ? {} : { tag }),
  }

  return played ? (
    <Match
      {...shared}
      {...matchMoment({ ...match, status: 'played' }, now)}
      {...(match.extraTime === undefined ? {} : { extraTime: match.extraTime })}
      goalsAgainst={match.goalsAgainst ?? 0}
      goalsFor={match.goalsFor ?? 0}
      recordHref={recordAddress(match.season, match.matchDate, match.clubSlug)}
      status="played"
    />
  ) : (
    <Match {...shared} {...matchMoment({ ...match, status: 'scheduled' }, now)} status="scheduled" />
  )
}

/** The card for the time that there is no match to play for: one line. */
export function NoMatchCard({
  children,
  game,
  heading,
  id,
}: {
  children: ReactNode
  game: CardGame
  heading: string
  id: string
}) {
  return (
    <Card aria-labelledby={id} game={game}>
      <Heading id={id} level={2}>
        {heading}
      </Heading>
      <Text>{children}</Text>
    </Card>
  )
}

/**
 * The rows to show of a ranking: the first `limit`, and under them, set apart, the row `own` of
 * the supporter when it is not among them, with the real place. `figures` gives the cells of a
 * row, in the order of the columns.
 */
export function rankingRows<Row extends StandRow>({
  figures,
  limit,
  own,
  rows,
  supporterId,
}: {
  figures: (row: Row) => (number | string)[]
  limit: number
  own: Row | undefined
  rows: readonly Row[]
  supporterId: number | undefined
}): DataTableRow[] {
  const shown = rows.slice(0, limit)
  const below = own !== undefined && !shown.includes(own)
  const tableRow = (row: Row): DataTableRow => ({
    cells: figures(row),
    header: row.screenName,
    position: row.place,
    ...(row.supporterId === supporterId ? { aside: youNote, highlight: true } : {}),
  })

  return [
    ...shown.map(tableRow),
    ...(below ? [{ cells: figures(own).map(() => ''), gap: true, header: 'andere fans' }, tableRow(own)] : []),
  ]
}

/**
 * The card "Spelregels" beside a game: a short explanation, the table of the points where the
 * game has one, and the link to the whole rules (#2269). The same card for every game. A game
 * without a page of rules has no link.
 */
export function RulesCard({ children, game, href }: { children: ReactNode; game: CardGame; href?: string }) {
  return (
    <Card aria-labelledby="spelregels-kop" game={game} surface="soft">
      <Heading id="spelregels-kop" level={2}>
        Spelregels
      </Heading>
      {children}
      {href === undefined ? null : <CardLink href={href}>Alle spelregels</CardLink>}
    </Card>
  )
}

/** The card "Je punten" beside a game: the points of the season and, with one, the place. */
export function SeasonPointsCard({
  children,
  game,
  place,
  points,
}: {
  children?: ReactNode
  game: CardGame
  place?: string | undefined
  points: number
}) {
  return (
    <OwnPointsCard
      figures={[
        { figure: formatNumber(points), label: 'dit seizoen' },
        ...(place === undefined ? [] : [{ figure: place, label: 'in de stand' }]),
      ]}
      game={game}
    >
      {children}
    </OwnPointsCard>
  )
}

/** The legend of the column "Ronde" in the card "Stand". */
const roundLegend = tableLegend([
  { abbreviation: 'Ronde:', name: 'de punten van de vorige ronde' },
  tableColumns.points,
])

/**
 * The card "Stand" in the narrow column of the page of a game: the top five of the season with
 * the points of the last round (`+xx`) and the total, or one line when there is no row to
 * show, and the link to the whole ranking. The rows give the cells `[round, total]`, or only
 * `[total]` for a game that has no round yet.
 */
export function StandCard({
  game,
  href,
  rows,
  season,
  withRound = true,
}: {
  game: CardGame
  href: string
  rows: readonly DataTableRow[]
  season: string
  withRound?: boolean
}) {
  return (
    <Card aria-labelledby="stand-kop" game={game} surface="soft">
      <Heading id="stand-kop" level={2}>
        Stand
      </Heading>
      {rows.length === 0 ? (
        <Text>Nog geen stand dit seizoen.</Text>
      ) : (
        <DataTable
          caption={`Stand ${season}`}
          columns={[
            'Fan',
            ...(withRound ? [{ abbreviation: 'Ronde', name: 'punten van de vorige ronde' }] : []),
            { ...tableColumns.points, key: true },
          ]}
          {...(withRound ? { legend: roundLegend } : {})}
          rows={rows}
          sortable={false}
        />
      )}
      <CardLink href={href}>Hele stand</CardLink>
    </Card>
  )
}

/** The cell of the column "Ronde": the points of the last round with a plus, or a dash. */
export const roundText = (points: number | undefined) => (points === undefined ? '–' : `+${formatNumber(points)}`)

/** The table of a whole ranking: "Fan", the columns of the game, and under it its link. */
export function StandTable({
  caption,
  children,
  columns,
  legend,
  rows,
}: {
  caption: string
  /** What stands under the table, such as the link to the rules. */
  children: ReactNode
  columns: DataTableProps['columns']
  legend: ReactNode
  rows: readonly DataTableRow[]
}) {
  return (
    <>
      <DataTable caption={caption} columns={['Fan', ...columns]} legend={legend} rows={rows} sortable={false} />
      {children}
    </>
  )
}
