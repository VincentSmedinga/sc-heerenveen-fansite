import type { ComponentPropsWithoutRef } from 'react'

import { formatNumber } from '../../number'
import { Bar, sharesOf } from '../bar/Bar'
import { classNames } from '../classNames'
import { PlaceCell, sharedPlaces } from '../place-cell/PlaceCell'
import { JoinedNames } from '../player-name/JoinedNames'
import { PlayerName } from '../player-name/PlayerName'
import { TableColumnHead } from '../table-column-head/TableColumnHead'
import { type TableColumn, tableColumns, tableLegend } from '../table-columns'
import { TableScroll } from '../table-scroll/TableScroll'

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

  return (
    <div
      {...props}
      className={classNames('hf-top-scorers hf-bar-place', showYears && 'hf-top-scorers-years', className)}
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
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.players[0].id}>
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
              </tr>
            ))}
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
