import { type ComponentPropsWithoutRef, Fragment, type ReactNode } from 'react'

import { formatNumber } from '../../number'
import { Bar, sharesOf } from '../bar/Bar'
import { classNames } from '../classNames'
import { List } from '../list/List'
import { type Outcome, outcomeOf } from '../outcome'
import { PlaceCell, sharedPlaces } from '../place-cell/PlaceCell'
import { JoinedNames } from '../player-name/JoinedNames'
import { PlayerName } from '../player-name/PlayerName'
import { ShortMatch } from '../short-match/ShortMatch'
import { TableColumnHead } from '../table-column-head/TableColumnHead'
import { type TableColumn, tableColumns, tableLegend } from '../table-columns'
import { TableScroll } from '../table-scroll/TableScroll'
import { Text } from '../text/Text'
import { Time } from '../time/Time'
import { ExpandableScorerRow } from './ExpandableScorerRow'

/** A goal of the player in a match, with what we know of it. */
export type TopScorersTableGoal = {
  /** The minute on the clock: 45 for "45+2". Left out when we don't know it. */
  minute?: number | undefined
  /** Whether it was a penalty: "str." follows the goal, and a legend says what that is. */
  penalty?: boolean | undefined
  /**
   * The goals of the home club and of the other one after this goal. Leave it out when it is
   * not certain.
   */
  score?: undefined | { away: number; home: number }
  /** The minutes of added time after `minute`: 2 for "45+2". Leave it out in regular time. */
  stoppageMinutes?: number | undefined
}

/** A match the player scored in, as an item of the list under his row when it is opened. */
export type TopScorersTableMatch = {
  /**
   * When the player came on as a substitute, as minute on the clock and minutes of added time.
   * It reads "erin 70’" after the day and the competition, and a screen reader hears
   * "ingevallen in minuut 70". Only for a list of what a player did after coming on.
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
  /** The goals of this player in the match, in the order they were scored. */
  goals: TopScorersTableGoal[]
  /** The goals of the opponent. */
  goalsAgainst: number
  /** The goals of sc Heerenveen. */
  goalsFor: number
  /** Whether sc Heerenveen played at home. */
  home: boolean
  /** The address of the page of the match, when it has one: the line is then a link. */
  href?: string | undefined
  /** What tells the match from the others, such as its id: the key of the line. */
  id: number | string
  /** The club sc Heerenveen played, as plain text. */
  opponent: string
}

export type TopScorersTablePlayer = {
  /** The given name of the player, in the normal weight. Leave it out when it is not known. */
  givenName?: string | undefined
  /**
   * The goals per match of the player as text, such as `0,50`: the page works it out and
   * writes it, because it knows the matches. Only shown with `showGoalsPerMatch`.
   */
  goalsPerMatch?: string | undefined
  /** The page of the player: his name is then a link (see `PlayerName`). */
  href?: string | undefined
  /** What tells the player from the others, such as his id: the first is the key of the row. */
  id: number | string
  /**
   * The matches the player scored in, the newest first or as the page wants them. A row with
   * one player and at least one match gets an arrow at its end that opens them, under the
   * row. A row that players share has none: whose matches would they be? With `showYears` or
   * `showGoalsPerMatch` no row is shared, so then each player of a shared place gets one.
   * Without it, or with an empty list, the row is as it was.
   */
  matches?: TopScorersTableMatch[] | undefined
  /**
   * The name of the list with the matches for a screen reader, such as `De zeges die Wouter
   * Proefman besliste`. Without it, the name says in which matches the player scored.
   */
  matchesCaption?: string | undefined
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
   * row holds that figure. `showGoalsPerMatch` is only for the goals.
   */
  figure?: TableColumn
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
   * Adds the column goals per match, after the goals, with the `goalsPerMatch` of each
   * player. A table with the column has a row for each player, also where players share a
   * place and a row has more than one: the row is split, and the players keep their place and
   * their goals. A table without it is as it was. The page only sets it when it knows the
   * matches of every player in the list (all or nothing).
   */
  showGoalsPerMatch?: boolean | undefined
  /**
   * Adds the column Jaren, the years the player was with the club, between the player and the
   * goals, with the `years` of each player. On a narrow place the years stand under the name
   * instead. Like `showGoalsPerMatch`, it gives every player a row of their own, and the
   * players of a place keep their place and their goals.
   */
  showYears?: boolean | undefined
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
   * share a row have the same number in both columns.
   */
  second?: number | undefined
  /**
   * The figure as the row shows it, when that is not `goals` itself, such as a share of the
   * playing time as `87,5%`. The places and the bar still follow `goals`.
   */
  text?: string | undefined
}

/** What the goals per match are, under the table of a card that has the column. */
const goalsPerMatchSentence =
  'Doelpunten per wedstrijd: de doelpunten gedeeld door de wedstrijden die de speler speelde, ook als invaller, volgens de selectie op Wikipedia.'

/** The matches of a row that opens: only a row with one player, who scored in at least one. */
const matchesOfRow = (row: TopScorersTableRow) =>
  row.players.length === 1 && row.players[0].matches?.length ? row.players[0].matches : undefined

/** What a screen reader hears about the score after a goal, from sc Heerenveen's side. */
const leadWords: Record<Outcome, string> = { draw: 'gelijk', loss: 'achter', win: 'voor' }

/** A minute on the clock as a screen reader hears it: `minuut 45 plus 2`. */
const spokenMinute = (minute: number, stoppageMinutes: number) =>
  `minuut ${minute}${stoppageMinutes > 0 ? ` plus ${stoppageMinutes}` : ''}`

/** A minute on the clock as it is shown: `45+2’`. */
const shownMinute = (minute: number, stoppageMinutes: number) =>
  `${minute}${stoppageMinutes > 0 ? `+${stoppageMinutes}` : ''}’`

/** When the player came on, such as `erin 70’`; a screen reader hears it in words. */
const CameOn = ({ minute, stoppageMinutes = 0 }: NonNullable<TopScorersTableMatch['cameOn']>) => (
  <>
    <span aria-hidden="true">erin {shownMinute(minute, stoppageMinutes)}</span>
    <span className="hf-visually-hidden">ingevallen in {spokenMinute(minute, stoppageMinutes)}</span>
  </>
)

/** Whether there is anything to say about a goal on its own. */
const isToldApart = ({ minute, penalty = false, score }: TopScorersTableGoal) =>
  minute !== undefined || score !== undefined || penalty

/**
 * One goal as the list says it, such as `78’ 2–1 str.`: the minute, the score after it and
 * "str." for a penalty, each only when known. The score is bold and has the colour of what it
 * means for sc Heerenveen, so the eye reads the clubs in the order of the result above it. A
 * screen reader hears it in words instead: "Minuut 78, stand 2 tegen 1, voor".
 */
const Goal = ({ goal, home }: { goal: TopScorersTableGoal; home: boolean }) => {
  const { minute, penalty = false, score, stoppageMinutes = 0 } = goal
  const outcome = score && outcomeOf(home ? score.home : score.away, home ? score.away : score.home)
  const spoken = [
    minute === undefined ? undefined : spokenMinute(minute, stoppageMinutes),
    score && outcome && `stand ${score.home} tegen ${score.away}, ${leadWords[outcome]}`,
    penalty ? 'strafschop' : undefined,
  ]
    .filter((words) => words !== undefined)
    .join(', ')

  return (
    <>
      <span aria-hidden="true">
        {minute === undefined ? null : shownMinute(minute, stoppageMinutes)}
        {minute !== undefined && score !== undefined ? ' ' : null}
        {score === undefined ? null : (
          <span className={`hf-top-scorers-score hf-top-scorers-score-${outcome}`}>
            {score.home}–{score.away}
          </span>
        )}
        {penalty ? (
          <>
            {minute === undefined && score === undefined ? null : ' '}
            <abbr title="Strafschop">str.</abbr>
          </>
        ) : null}
      </span>
      <span className="hf-visually-hidden">{spoken.charAt(0).toUpperCase() + spoken.slice(1)}</span>
    </>
  )
}

/**
 * The second line of a match: the day, the competition and when the player came on if there
 * are any, and then the goals of the player, with a middle dot between them that a screen
 * reader doesn't get. A line only breaks after a dot: the day stays whole, so does "erin" with
 * its minute, and so does a goal with its minute, score and "str.". When nothing is known
 * about any of two or more goals, it says how many there were.
 */
const MatchMeta = ({ match }: { match: TopScorersTableMatch }) => {
  const { cameOn, competition, date, dateText, goals, home } = match
  const toldApart = goals.filter(isToldApart)
  // Without a minute or a score a penalty says only "str.", so the number of goals comes first.
  const countOnly = goals.length > 1 && goals.every((goal) => goal.minute === undefined && goal.score === undefined)
  const parts: { className?: string; content: ReactNode }[] = [
    { content: <Time dateTime={date}>{dateText}</Time> },
    ...(competition === undefined ? [] : [{ className: 'hf-top-scorers-competition', content: competition }]),
    ...(cameOn === undefined ? [] : [{ content: <CameOn {...cameOn} /> }]),
    ...(countOnly ? [{ content: `${formatNumber(goals.length)} doelpunten` }] : []),
    ...toldApart.map((goal) => ({ content: <Goal goal={goal} home={home} /> })),
  ]

  return (
    <Text appearance="meta">
      {parts.map(({ className, content }, index) => (
        <Fragment key={index}>
          <span className={classNames('hf-top-scorers-part', className)}>
            {content}
            {index < parts.length - 1 ? (
              <>
                <span aria-hidden="true">{'\u00a0·'}</span>
                <span className="hf-visually-hidden">,</span>
              </>
            ) : null}
          </span>{' '}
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
const ScorerMatches = ({ label, matches }: { label: string; matches: TopScorersTableMatch[] }) => (
  <div className="hf-top-scorers-matches">
    <List aria-label={label} lines role="list">
      {matches.map((match) => (
        <List.Item key={match.id}>
          <ShortMatch
            goalsAgainst={match.goalsAgainst}
            goalsFor={match.goalsFor}
            home={match.home}
            href={match.href}
            opponent={match.opponent}
          />
          <MatchMeta match={match} />
        </List.Item>
      ))}
    </List>
    {matches.some((match) => match.goals.some((goal) => goal.penalty)) ? (
      <p className="hf-meta hf-top-scorers-penalty-legend">str.: strafschop</p>
    ) : null}
  </div>
)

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
 * each player of the row, and have a bar next to them that is as long as the share of the top
 * scorer's goals.
 * The bar is the one of the standings: decoration that a screen reader skips, which goes when
 * the place of the table is too narrow. The header of the goals is an icon, so the
 * word stands under the table as well, because a title on an icon only shows under a mouse.
 * bar.css gives the look.
 *
 * With `showGoalsPerMatch` there is a column of the goals per match after the goals, for a
 * screen reader "doelpunten per wedstrijd", and the legend under the table has it too, with a
 * sentence that says what it is. Every player then has a row of their own.
 *
 * With `showYears` there is a column Jaren between the player and the goals, with the years the
 * player was with the club. Where the place of the table is narrow, as on a phone, the column
 * goes and the years stand under the name, in the row header; a screen reader gets them once.
 * Every player then has a row of their own, as with `showGoalsPerMatch`.
 *
 * With `figure` the list is of something else, such as the assists or the minutes: the places
 * and the bar are the same, and the header and the legend have its icon and word.
 *
 * With `secondFigure` there is a second column of figures after the first, such as the yellow
 * and the red cards, each with its icon in the header and its word for a screen reader and in
 * the legend. The places follow what the page counts, so the table has no bar and no bold
 * column.
 */
export const TopScorersTable = ({
  caption,
  className,
  figure = tableColumns.goals,
  rows: placedRows,
  scaleTo,
  secondFigure,
  showGoalsPerMatch = false,
  showYears = false,
  ...props
}: TopScorersTableProps) => {
  const rows = showGoalsPerMatch || showYears ? onePlayerPerRow(placedRows) : placedRows
  const shares =
    secondFigure !== undefined
      ? null
      : scaleTo === undefined
        ? sharesOf(rows.map((row) => row.goals))
        : (sharesOf([scaleTo, ...rows.map((row) => row.goals)])?.slice(1) ?? null)
  const shared = sharedPlaces(rows.map((row) => row.position))
  const figures = secondFigure === undefined ? [figure] : [figure, secondFigure]
  const matchesOf = rows.map(matchesOfRow)
  const expandable = matchesOf.some((matches) => matches !== undefined)
  const columns = 3 + Number(showYears) + Number(secondFigure !== undefined) + Number(showGoalsPerMatch) + 1

  return (
    <div
      {...props}
      className={classNames(
        'hf-top-scorers hf-bar-place',
        showYears && 'hf-top-scorers-years',
        expandable && 'hf-top-scorers-expandable',
        className,
      )}
    >
      <TableScroll className="hf-table-block" label={caption}>
        <table className="hf-top-scorers-table hf-bar-table">
          <caption className="hf-visually-hidden">{caption}</caption>
          <thead>
            <tr>
              <th className="hf-numeric" scope="col">
                <abbr title="Plaats">
                  <span aria-hidden="true">#</span>
                  <span className="hf-visually-hidden">plaats</span>
                </abbr>
              </th>
              <th scope="col">Speler</th>
              {showYears ? (
                <th className="hf-top-scorers-years-column" scope="col">
                  Jaren
                </th>
              ) : null}
              <th className={classNames('hf-numeric', shares !== null && 'hf-bar-head')} scope="col">
                <TableColumnHead icon={figure.icon} name={figure.name} />
              </th>
              {secondFigure === undefined ? null : (
                <th className="hf-numeric" scope="col">
                  <TableColumnHead icon={secondFigure.icon} name={secondFigure.name} />
                </th>
              )}
              {showGoalsPerMatch ? (
                <th className="hf-numeric" scope="col">
                  <TableColumnHead icon={tableColumns.goalsPerMatch.icon} name={tableColumns.goalsPerMatch.name} />
                </th>
              ) : null}
              {expandable ? (
                <th className="hf-top-scorers-toggle" scope="col">
                  <span className="hf-visually-hidden">Wedstrijden</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const cells = (
                <>
                  <PlaceCell position={row.position} shared={shared[index]!} />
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
                  <td className={classNames('hf-numeric', secondFigure === undefined && 'hf-key')}>
                    {row.text ?? formatNumber(row.goals)}
                    {shares !== null ? <Bar share={shares[index]!} /> : null}
                  </td>
                  {secondFigure === undefined ? null : <td className="hf-numeric">{formatNumber(row.second ?? 0)}</td>}
                  {showGoalsPerMatch ? <td className="hf-numeric">{row.players[0].goalsPerMatch}</td> : null}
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
              const name = [player.givenName, player.surname].filter(Boolean).join(' ')

              return (
                <ExpandableScorerRow
                  cells={cells}
                  colSpan={columns}
                  key={player.id}
                  label={`Wedstrijden van ${name}`}
                  panel={
                    <ScorerMatches
                      label={player.matchesCaption ?? `De wedstrijden waarin ${name} scoorde`}
                      matches={matches}
                    />
                  }
                />
              )
            })}
          </tbody>
        </table>
      </TableScroll>
      <p className="hf-meta hf-bar-legend">
        {showGoalsPerMatch ? (
          <>
            {tableLegend([...figures, tableColumns.goalsPerMatch], { fullStop: true })} {goalsPerMatchSentence}
          </>
        ) : (
          tableLegend(figures)
        )}
      </p>
    </div>
  )
}
