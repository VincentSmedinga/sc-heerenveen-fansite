import { type ComponentPropsWithoutRef, Fragment, type ReactNode } from 'react'

import { formatNumber } from '../../number'
import { Bar, rankingSharesOf, sharesOf } from '../bar/Bar'
import { classNames } from '../classNames'
import { Dot } from '../dot-line/DotLine'
import { List } from '../list/List'
import { MatchIcon } from '../match-icon/MatchIcon'
import { PlaceCell, sharedPlaces } from '../place-cell/PlaceCell'
import { JoinedNames } from '../player-name/JoinedNames'
import { PlayerName } from '../player-name/PlayerName'
import { shownMinute, spokenMinute } from '../short-goal/minute'
import { hasShortGoal, ShortGoal, type ShortGoalFacts } from '../short-goal/ShortGoal'
import { ShortMatch, type ShortMatchShootOut } from '../short-match/ShortMatch'
import { TableColumnHead } from '../table-column-head/TableColumnHead'
import { legendOf, type TableColumn, tableColumns } from '../table-columns'
import { TableScroll } from '../table-scroll/TableScroll'
import { Text } from '../text/Text'
import { Time } from '../time/Time'
import { ExpandableScorerRow } from './ExpandableScorerRow'
import { SortableScorersTable } from './SortableScorersTable'

/** A goal of the player in a match, with what we know of it, as `ShortGoal` writes it. */
export type TopScorersTableGoal = ShortGoalFacts

/**
 * A match the player scored in, as an item of the list under his row when it is opened. After a
 * shoot-out it also has `penaltiesFor` and `penaltiesAgainst` (both or neither), and the result
 * then has the outcome and the colour of the penalties, as in `ShortMatch`.
 */
export type TopScorersTableMatch = ShortMatchShootOut & {
  /**
   * When the player came on as a substitute, as minute on the clock and minutes of added time.
   * It reads as the arrow of coming on with "70’" after the day and the competition, and a
   * screen reader hears "ingevallen in minuut 70". For a match in which the player came on,
   * such as in a list of what they did after coming on or of the wins they decided.
   */
  cameOn?: undefined | { minute: number; stoppageMinutes?: number | undefined }
  /**
   * The competition of the match as it is shown, such as `KNVB Beker`, for a list over several
   * seasons, where the day alone does not say it. It follows the day.
   */
  competition?: string | undefined
  /** The day in a form a machine reads, such as `2026-10-24`. */
  date: string
  /** The day as it is shown, written by the page, such as `24 okt 2009`. */
  dateText: string
  /** Whether the match went to extra time: the line then says "n.v.", as in `ShortMatch`. */
  extraTime?: boolean | undefined
  /** The goals of this player in the match, in the order they were scored. */
  goals: TopScorersTableGoal[]
  /** The goals of the opponent. */
  goalsAgainst: number
  /** The goals of sc Heerenveen. */
  goalsFor: number
  /** Whether sc Heerenveen played at home: the order of the clubs (`neutral` says more). */
  home: boolean
  /** The address of the page of the match, when it has one: the line is then a link. */
  href?: string | undefined
  /** What tells the match from the others, such as its id: the key of the line. */
  id: number | string
  /** Whether the match was played on neutral ground: the line says the stadium. */
  neutral?: boolean | undefined
  /** The club sc Heerenveen played, as plain text. */
  opponent: string
  /** The stadium, by its name on the day. The line only says it on neutral ground. */
  stadium?: null | string | undefined
  /**
   * How many things of this match we know nothing of but that they happened, such as an assist
   * of which we don't know the goal. Each shows after the `goals` as its icon and word, such as
   * "Assist", which a screen reader hears too.
   */
  unplaced?: number | undefined
}

export type TopScorersTablePlayer = {
  /** The given name of the player, in the normal weight. Leave it out when it is not known. */
  givenName?: string | undefined
  /** The page of the player: his name is then a link (see `PlayerName`). */
  href?: string | undefined
  /** What tells the player from the others, such as his id: the first is the key of the row. */
  id: number | string
  /**
   * The matches the player scored in, the newest first or as the page wants them. A row with
   * one player and at least one match gets an arrow at its end that opens them, under the
   * row. A row that players share has none: whose matches would they be? With `showYears` or
   * `showMinutesPerGoal` no row is shared, so then each player of a shared place gets one.
   * Without it, or with an empty list, the row is as it was.
   */
  matches?: TopScorersTableMatch[] | undefined
  /**
   * The name of the list with the matches for a screen reader, such as `De zeges die Wouter
   * Proefman besliste`. Without it, the name says in which matches the player scored.
   */
  matchesCaption?: string | undefined
  /**
   * What the `goals` of each of the `matches` are: `goal` (default) puts the ball before each
   * one and a screen reader hears "Doelpunt", `assist` the boot and "Assist".
   */
  matchesEvent?: 'assist' | 'goal' | undefined
  /**
   * What a match counts when we know nothing of two or more of its `goals`, such as `assists`
   * or `strafschoppen`: the line then says "2 assists". Without it, "2 doelpunten".
   */
  matchesNoun?: string | undefined
  /**
   * The whole minutes the player needed for a goal: the page works it out, because it knows the
   * line-ups. Leave it out when it is not known. Only shown with `showMinutesPerGoal`.
   */
  minutesPerGoal?: number | undefined
  /** The surname of the player, in the stronger weight (see `PlayerName`). */
  surname: string
  /**
   * The years the player was with the club as text, such as `2012–2014`: the page works it out
   * and writes it. Only shown with `showYears`.
   */
  years?: string | undefined
}

export type TopScorersTableProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The text of the table's caption, which names the table and says which season and which
   * competitions it counts, such as `Doelpuntenmakers van sc Heerenveen in het seizoen
   * 2026/27`. Only a screen reader gets it: the caption is not shown.
   */
  caption: string
  /** A top scorers table has no children: everything it shows comes from the props below. */
  children?: never
  /**
   * What the places are for, in the header, the name for a screen reader and the legend.
   * Without it, it is the goals (`tableColumns.goals`). A list of the assists or of the
   * minutes gives `tableColumns.assists` or `tableColumns.minutes`, and then `goals` in each
   * row holds that figure. `showMinutesPerGoal` is only for the goals.
   */
  figure?: TableColumn
  /**
   * Explanations of signs in the table that have no column of their own, such as "Een
   * streepje: …", each on a line under the legend.
   */
  notes?: readonly (false | ReactNode)[] | undefined
  /** The places, from the most goals down. */
  rows: TopScorersTableRow[]
  /**
   * The goals that fill a whole bar. Without it the top scorer of the rows does. A table that
   * holds only a later part of a list, such as the places 11 to 25 under the first ten, gives
   * the goals of the top scorer of the whole list, so its bars are as long as those above.
   */
  scaleTo?: number | undefined
  /**
   * A second column of figures after the first, such as the red cards beside the yellow ones
   * (`tableColumns.red` beside `tableColumns.yellow`), with the `second` of each row. The page
   * then puts the places in order by something neither column shows alone, such as the cards
   * together, so neither column is bold and there is no bar. A table without it is as it was.
   */
  secondFigure?: TableColumn | undefined
  /**
   * Adds the column minutes per goal after the goals, with the `minutesPerGoal` of each player,
   * and makes both columns sort: on the goals, the most first, which is how the table starts,
   * and on the minutes, the fewest first. The place follows the column that sorts: the
   * `position` of the row for the goals, and for the minutes the place among the minutes,
   * equal figures sharing one. Every player has a row of their own, and a player without a
   * figure stands last and has no place among the minutes.
   */
  showMinutesPerGoal?: boolean | undefined
  /**
   * How many rows show while a `ShowAll` around the table is closed. With one, the table has
   * no bars, also when it is open: one bar compares nothing, and bars that only come with the
   * button make the list jump. A table with a `whole` keeps its bars.
   */
  shownRows?: number | undefined
  /**
   * The column of the places, on by default. Give `false` for a list that is no ranking, such
   * as the scorers of a season of which we know too few.
   */
  showPlaces?: boolean | undefined
  /**
   * Adds the column Jaren, the years the player was with the club, between the player and the
   * goals, with the `years` of each player. On a narrow place the years stand under the name
   * instead. Like `showMinutesPerGoal`, it gives every player a row of their own, and the
   * players of a place keep their place and their goals.
   */
  showYears?: boolean | undefined
  /**
   * A third column of figures after the second, with the `third` of each row, such as the total
   * of the goals and the assists (`tableColumns.goalInvolvement`) after both. The page puts the
   * places in order by this column, so it is the bold one, and there is no bar. It needs
   * `secondFigure`. A table without it is as it was.
   */
  thirdFigure?: TableColumn | undefined
  /**
   * The figure that a full bar stands for, such as the most minutes anybody could have played,
   * so a bar is as long as the share of that, and the table has bars whatever its figures are.
   * Without it the top scorer fills the bar, and whether there are bars follows from the
   * figures of the rows. With a `secondFigure` or a `thirdFigure` there are never bars.
   */
  whole?: number | undefined
}

export type TopScorersTableRow = {
  /**
   * The goals of each player in the row (or the figure that the table says it is for): players
   * who share a row have the same number.
   */
  goals: number
  /**
   * The players of the row, in the order they are shown. A row has one player, or more when
   * players with the same goals share it, such as in a short list.
   */
  players: [TopScorersTablePlayer, ...TopScorersTablePlayer[]]
  /** The place in the list, from 1. Players with the same goals have the same place. */
  position: number
  /**
   * The figure of the second column (`secondFigure`) of each player in the row: players who
   * share a row have the same number in both columns. Leave it out when it is not known: the
   * cell then has a quiet dash, which a screen reader reads as `niet bekend`.
   */
  second?: number | undefined
  /**
   * The figure as the row shows it, when that is not `goals` itself, such as a share of the
   * playing time as `87,5%`. The places and the bar still follow `goals`.
   */
  text?: string | undefined
  /**
   * The figure of the third column (`thirdFigure`), the same for players who share the row.
   * Leave it out when it is not known, as with `second`; the dash is then not bold.
   */
  third?: number | undefined
}

/** The cell of the second or third column: a quiet dash when the figure is not known. */
const extraCell = (value: number | undefined, key = false) =>
  value === undefined ? (
    <td className="hf-numeric hf-top-scorers-unknown">
      <span aria-hidden="true">–</span>
      <span className="hf-visually-hidden">niet bekend</span>
    </td>
  ) : (
    <td className={classNames('hf-numeric', key && 'hf-key')}>{formatNumber(value)}</td>
  )

/** The matches of a row that opens: only a row with one player, who scored in at least one. */
const matchesOfRow = (row: TopScorersTableRow) =>
  row.players.length === 1 && row.players[0].matches?.length ? row.players[0].matches : undefined

/** The icon and the spoken word of what a line of a match tells of the player. */
const events = {
  assist: { icon: 'assists', word: 'Assist' },
  goal: { icon: 'goal', word: 'Doelpunt' },
} as const

/** When the player came on, with the arrow of coming on; a screen reader hears it in words. */
const CameOn = ({ minute, stoppageMinutes = 0 }: NonNullable<TopScorersTableMatch['cameOn']>) => (
  <>
    <span aria-hidden="true">
      <MatchIcon name="in" /> {shownMinute(minute, stoppageMinutes)}
    </span>
    <span className="hf-visually-hidden">ingevallen in {spokenMinute(minute, stoppageMinutes)}</span>
  </>
)

/**
 * The second line of a match: the day, the competition and when the player came on if there
 * are any, and then the goals of the player, with a middle dot between them that a screen
 * reader doesn't get. Before each goal or assist stands its icon, and a screen reader hears
 * the word for it. A line breaks between two parts, without a dot there. The day and the
 * arrow with its minute stay whole. A goal may also break between its minute, score and
 * "str.", but the icon stays with the first of them, so nothing runs past a narrow line with
 * large text. When nothing is known about any of two or more goals, it says how many there
 * were, with `noun`, with one icon before the number and no word of its own.
 */
const MatchMeta = ({
  event,
  match,
  noun,
}: {
  event: keyof typeof events
  match: TopScorersTableMatch
  noun: string
}) => {
  const { cameOn, competition, date, dateText, goals, home, unplaced = 0 } = match
  const { icon, word } = events[event]
  const toldApart = goals.filter(hasShortGoal)
  // Without a minute or a score a penalty says only "str.", so the number of goals comes first.
  const countOnly = goals.length > 1 && goals.every((goal) => goal.minute === undefined && goal.score === undefined)
  const moment = 'hf-top-scorers-moment'
  const parts: { className?: string; content: ReactNode }[] = [
    { content: <Time dateTime={date}>{dateText}</Time> },
    ...(competition === undefined ? [] : [{ className: 'hf-top-scorers-competition', content: competition }]),
    ...(cameOn === undefined ? [] : [{ content: <CameOn {...cameOn} /> }]),
    ...(countOnly
      ? [
          {
            className: moment,
            content: (
              <>
                <span className="hf-top-scorers-start">
                  <MatchIcon name={icon} /> {formatNumber(goals.length)}
                </span>{' '}
                {noun}
              </>
            ),
          },
        ]
      : []),
    ...toldApart.map((goal) => ({
      className: moment,
      content: countOnly ? (
        // Only "str.": the number of goals before it has the icon and the word.
        <ShortGoal {...goal} home={home} />
      ) : (
        <>
          <span className="hf-visually-hidden">{`${word}, `}</span>
          <ShortGoal {...goal} home={home} lead={<MatchIcon name={icon} />} />
        </>
      ),
    })),
    ...Array.from({ length: unplaced }, () => ({
      className: moment,
      content: (
        <span className="hf-top-scorers-start">
          <MatchIcon name={icon} /> {word}
        </span>
      ),
    })),
  ]

  return (
    <Text appearance="meta">
      {parts.map(({ className, content }, index) => (
        <Fragment key={index}>
          {index > 0 ? <Dot /> : null}
          <span className={classNames('hf-top-scorers-part', className)}>
            {content}
            {index < parts.length - 1 ? <span className="hf-visually-hidden">,</span> : null}
          </span>
        </Fragment>
      ))}
    </Text>
  )
}

/**
 * The matches a player scored in, in the row under his: a list with lines, the newest first or
 * as the page wants them. Each item has two lines: the match as a `ShortMatch`, and under it
 * the day, when the player came on if the page gives that, and what we know of his goals. With
 * a penalty among the goals a legend under the list says what "str." is.
 */
const ScorerMatches = ({
  event,
  label,
  matches,
  noun,
}: {
  event: keyof typeof events
  label: string
  matches: TopScorersTableMatch[]
  noun: string
}) => (
  <div className="hf-top-scorers-matches">
    <List aria-label={label} lines role="list">
      {matches.map((match) => (
        <List.Item key={match.id}>
          <ShortMatch
            extraTime={match.extraTime}
            goalsAgainst={match.goalsAgainst}
            goalsFor={match.goalsFor}
            home={match.home}
            href={match.href}
            neutral={match.neutral}
            opponent={match.opponent}
            stadium={match.stadium}
            {...(match.penaltiesFor === undefined || match.penaltiesAgainst === undefined
              ? {}
              : { penaltiesAgainst: match.penaltiesAgainst, penaltiesFor: match.penaltiesFor })}
          />
          <MatchMeta event={event} match={match} noun={noun} />
        </List.Item>
      ))}
    </List>
    {matches.some((match) => match.goals.some((goal) => goal.penalty)) ? (
      <p className="hf-meta hf-top-scorers-penalty-legend">str. strafschop</p>
    ) : null}
  </div>
)

/** What a row that opens needs: the name of its button and the list under it. */
const openingOf = (player: TopScorersTablePlayer, matches: TopScorersTableMatch[]) => {
  const name = [player.givenName, player.surname].filter(Boolean).join(' ')

  return {
    label: `Wedstrijden van ${name}`,
    panel: (
      <ScorerMatches
        event={player.matchesEvent ?? 'goal'}
        label={player.matchesCaption ?? `De wedstrijden waarin ${name} scoorde`}
        matches={matches}
        noun={player.matchesNoun ?? 'doelpunten'}
      />
    ),
  }
}

/** The rows with one player each: a shared row is split, and each player keeps the place. */
const onePlayerPerRow = (rows: TopScorersTableRow[]): TopScorersTableRow[] =>
  rows.flatMap((row) => row.players.map((player) => ({ ...row, players: [player] as [TopScorersTablePlayer] })))

/**
 * The top scorers: a real `table` with a caption that is not shown, column headers with `scope`
 * and a row header for each row, whose names are `PlayerName`s: the given name in the normal
 * weight and the surname in the stronger one. A row with more than one player has all the names
 * in its one row header, with a comma and a space between them; the header wraps at a space,
 * also inside a name, or at a hyphen, and only a word wider than the table breaks in the middle
 * (see data-table.css). The goals are bold, because the list is ordered by them, belong to
 * each player of the row. They have a bar next to them that is as long as the share of the top
 * scorer's goals, but only when the numbers really differ (`rankingSharesOf` in bar/Bar.tsx:
 * a top of 6 or more and a last row of at most three quarters of it); otherwise the column is
 * the numbers alone. With a `whole` the bar is the share of that whole, and it is always
 * there, also with one row.
 * The bar is the one of the standings: decoration that a screen reader skips, which goes when
 * the place of the table is too narrow. The header of the goals is an icon, so the
 * word stands under the table as well, because a title on an icon only shows under a mouse.
 * bar.css gives the look.
 *
 * With `showMinutesPerGoal` there is a column of the minutes per goal after the goals, and both
 * columns sort (`SortableScorersTable`); the place then follows the column that sorts.
 * In a `DataTable.More` those minutes wait behind the button on the narrowest phone.
 *
 * With `showYears` there is a column Jaren between the player and the goals, with the years the
 * player was with the club. Where the place of the table is narrow, as on a phone, the column
 * goes and the years stand under the name, in the row header; a screen reader gets them once.
 * Every player then has a row of their own, as with `showMinutesPerGoal`.
 *
 * With `showPlaces={false}` there is no column of the places: the list is no ranking.
 *
 * With `figure` the list is of something else, such as the assists or the minutes: the places
 * and the bar are the same, and the header and the legend have its icon and word.
 *
 * With `secondFigure` there is a second column of figures after the first, such as the yellow
 * and the red cards, each with its icon in the header and its word for a screen reader and in
 * the legend. The places follow what the page counts, so the table has no bar and no bold
 * column. With `thirdFigure` there is a third one, the total the places follow, which is the
 * bold column.
 */
export const TopScorersTable = ({
  caption,
  className,
  figure = tableColumns.goals,
  notes,
  rows: placedRows,
  scaleTo,
  secondFigure,
  showMinutesPerGoal = false,
  shownRows,
  showPlaces = true,
  showYears = false,
  thirdFigure,
  whole,
  ...props
}: TopScorersTableProps) => {
  // In a `DataTable.More` the minutes per goal wait behind the button on the narrowest phone
  // (#2976).
  const minutesColumn: TableColumn = { ...tableColumns.minutesPerGoal, more: 'narrowest' }
  const rows = showMinutesPerGoal || showYears ? onePlayerPerRow(placedRows) : placedRows
  const figuresOfRows = rows.map((row) => row.goals)
  const shares =
    secondFigure !== undefined || thirdFigure !== undefined
      ? null
      : whole !== undefined
        ? (sharesOf([whole, ...figuresOfRows])?.slice(1) ?? null)
        : shownRows === 1
          ? null
          : rankingSharesOf(figuresOfRows, scaleTo)
  const shared = sharedPlaces(rows.map((row) => row.position))
  const figures = [
    figure,
    ...(secondFigure === undefined ? [] : [secondFigure]),
    ...(thirdFigure === undefined ? [] : [thirdFigure]),
  ]
  const matchesOf = rows.map(matchesOfRow)
  const expandable = matchesOf.some((matches) => matches !== undefined)
  const columns =
    2 +
    Number(showPlaces) +
    Number(showYears) +
    Number(secondFigure !== undefined) +
    Number(thirdFigure !== undefined) +
    Number(showMinutesPerGoal) +
    1

  const headStart = (
    <>
      {showPlaces ? (
        <th className="hf-numeric" scope="col">
          <abbr title="Plaats">
            <span aria-hidden="true">#</span>
            <span className="hf-visually-hidden">plaats</span>
          </abbr>
        </th>
      ) : null}
      <th scope="col">Speler</th>
      {showYears ? (
        <th className="hf-top-scorers-years-column" scope="col">
          Jaren
        </th>
      ) : null}
    </>
  )
  const toggleHead = (
    <th className="hf-top-scorers-toggle" scope="col">
      <span className="hf-visually-hidden">Wedstrijden</span>
    </th>
  )
  const nameCells = (row: TopScorersTableRow) => (
    <>
      <th scope="row">
        <JoinedNames
          names={row.players.map((player) => ({
            key: player.id,
            name: <PlayerName givenName={player.givenName} href={player.href} surname={player.surname} />,
          }))}
        />
        {showYears && row.players[0].years ? (
          <>
            {' '}
            <span className="hf-meta hf-top-scorers-folded-years">{row.players[0].years}</span>
          </>
        ) : null}
      </th>
      {showYears ? <td className="hf-top-scorers-years-column">{row.players[0].years}</td> : null}
    </>
  )

  return (
    <div
      {...props}
      className={classNames(
        'hf-top-scorers hf-bar-place',
        showYears && 'hf-top-scorers-years',
        expandable && 'hf-top-scorers-expandable',
        showMinutesPerGoal && 'hf-top-scorers-per-goal',
        !showPlaces && 'hf-top-scorers-no-places',
        className,
      )}
    >
      <TableScroll className="hf-table-block" label={caption}>
        {showMinutesPerGoal ? (
          <SortableScorersTable
            caption={caption}
            columns={[figure, minutesColumn]}
            expandable={expandable}
            headEnd={expandable ? toggleHead : null}
            headStart={headStart}
            players={rows.map((row, index) => {
              const player = row.players[0]
              const matches = matchesOf[index]

              return {
                goals: row.goals,
                goalsCell: (
                  <>
                    {row.text ?? formatNumber(row.goals)}
                    {shares !== null ? <Bar share={shares[index]!} /> : null}
                  </>
                ),
                id: player.id,
                minutesPerGoal: player.minutesPerGoal ?? null,
                name: nameCells(row),
                position: row.position,
                ...(matches === undefined ? {} : openingOf(player, matches)),
              }
            })}
            span={columns}
          />
        ) : (
          <table className="hf-top-scorers-table hf-bar-table">
            <caption className="hf-visually-hidden">{caption}</caption>
            <thead>
              <tr>
                {headStart}
                <th className={classNames('hf-numeric', shares !== null && 'hf-bar-head')} scope="col">
                  <TableColumnHead icon={figure.icon} name={figure.name} />
                </th>
                {secondFigure === undefined ? null : (
                  <th className="hf-numeric" scope="col">
                    <TableColumnHead icon={secondFigure.icon} name={secondFigure.name} />
                  </th>
                )}
                {thirdFigure === undefined ? null : (
                  <th className="hf-numeric" scope="col">
                    <TableColumnHead icon={thirdFigure.icon} name={thirdFigure.name} />
                  </th>
                )}
                {expandable ? toggleHead : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const cells = (
                  <>
                    {showPlaces ? <PlaceCell position={row.position} shared={shared[index]!} /> : null}
                    {nameCells(row)}
                    <td
                      className={classNames(
                        'hf-numeric',
                        secondFigure === undefined && thirdFigure === undefined && 'hf-key',
                      )}
                    >
                      {row.text ?? formatNumber(row.goals)}
                      {shares !== null ? <Bar share={shares[index]!} /> : null}
                    </td>
                    {secondFigure === undefined ? null : extraCell(row.second)}
                    {thirdFigure === undefined ? null : extraCell(row.third, true)}
                  </>
                )
                const matches = matchesOf[index]

                if (matches === undefined) {
                  return (
                    <tr key={row.players[0].id}>
                      {cells}
                      {expandable ? <td className="hf-top-scorers-toggle" /> : null}
                    </tr>
                  )
                }

                const player = row.players[0]

                return (
                  <ExpandableScorerRow
                    cells={cells}
                    colSpan={columns}
                    key={player.id}
                    {...openingOf(player, matches)}
                  />
                )
              })}
            </tbody>
          </table>
        )}
      </TableScroll>
      <p className="hf-meta hf-bar-legend">
        {legendOf(showMinutesPerGoal ? [...figures, minutesColumn] : figures, notes)}
      </p>
    </div>
  )
}
