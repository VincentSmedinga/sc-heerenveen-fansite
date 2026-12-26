import type { ComponentPropsWithoutRef } from 'react'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import { PlaceCell } from '../place-cell/PlaceCell'
import { PlayerName } from '../player-name/PlayerName'
import { TableColumnHead } from '../table-column-head/TableColumnHead'
import { tableColumns, tableLegend } from '../table-columns'
import { TableScroll } from '../table-scroll/TableScroll'

export type PlayerFiguresRow = {
  /**
   * The assists: the goals he gave. Leave it out when it is not known: the cell then has a
   * quiet dash, which a screen reader reads as `niet bekend`.
   */
  assists?: number | undefined
  /** The given name of the player, in the normal weight. Leave it out when it is not known. */
  givenName?: string | undefined
  /** The goals he scored, without own goals. */
  goals: number
  /** The page of the player: his name is then a link (see `PlayerName`). */
  href?: string | undefined
  /** What tells the player from the others, such as his id: it is the key of the row. */
  id: number | string
  /** The minutes he played. */
  minutes: number
  /** The matches with a red or a yellow-red card. */
  red: number
  /** The times he was in the line-up. */
  started: number
  /** The times he came on. */
  substituted: number
  /** The times he went off for another player. A red card is not a substitution. */
  substitutedOff: number
  /** The surname of the player, in the stronger weight (see `PlayerName`). */
  surname: string
  /** The matches with a yellow card, also one that turned red later. */
  yellow: number
}

export type PlayerFiguresTableProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The text of the table's caption, which names the table and says which season and which
   * competitions it counts, such as `Alle spelers die speelden voor sc Heerenveen in het
   * seizoen 2026/27`. Only a screen reader gets it: the caption is not shown.
   */
  caption: string
  /** A table of the figures of the players has no children: everything comes from the props. */
  children?: never
  /** The players, in the order they are shown: the page orders them, and the numbers follow. */
  rows: PlayerFiguresRow[]
}

/** The columns of the figures, in the order they are shown. */
const columns = [
  { column: tableColumns.minutes, id: 'minutes' },
  { column: { ...tableColumns.started, more: true }, id: 'started' },
  { column: { ...tableColumns.substitutedOff, more: true }, id: 'substitutedOff' },
  { column: { ...tableColumns.substituted, more: true }, id: 'substituted' },
  { column: tableColumns.goals, id: 'goals' },
  { column: tableColumns.assists, id: 'assists' },
  { column: { ...tableColumns.yellow, more: true }, id: 'yellow' },
  { column: { ...tableColumns.red, more: true }, id: 'red' },
] as const

/**
 * The figures of every player of the match reports: a real `table` with a caption that is not
 * shown, column headers with `scope` and a row header for each player, whose name is a
 * `PlayerName`. The first column numbers the rows, 1 for the top one, in the order they are
 * given, in a `PlaceCell`: players with as many minutes get a number each. The columns are
 * the minutes, the line-ups, the times he went off, the times he came on, the goals, the
 * assists and the yellow and red cards, each with the icon of `tableColumns` in the header,
 * which a screen reader reads as the whole word. The matches he
 * played are not a column: they are the line-ups and the times he came on together. The
 * minutes come first and are bold, because the page orders the list by them: they are the key
 * figure of the table. Under the table stand the icons with their words, and that two yellow
 * cards in one match count as one yellow and one red card.
 * The table has no bars: it is for looking a player up. Put it in `DataTable.More`: where it
 * has little room, the line-ups, the substitutions and the cards then wait behind the button.
 * The sentence about the two yellow cards stands on a line of its own under the legend.
 * player-figures.css gives the look.
 */
export const PlayerFiguresTable = ({ caption, className, rows, ...props }: PlayerFiguresTableProps) => (
  <div {...props} className={classNames('hf-player-figures hf-bar-place', className)}>
    <TableScroll className="hf-table-block" label={caption}>
      <table className="hf-bar-table">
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
            {columns.map(({ column, id }) => (
              <th className={classNames('hf-numeric', 'more' in column && 'hf-more-column')} key={id} scope="col">
                <TableColumnHead icon={column.icon} name={column.name} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id}>
              <PlaceCell position={index + 1} />
              <th scope="row">
                <PlayerName givenName={row.givenName} href={row.href} surname={row.surname} />
              </th>
              {columns.map(({ column, id }) => (
                <td
                  className={classNames(
                    'hf-numeric',
                    id === 'minutes' && 'hf-key',
                    'more' in column && 'hf-more-column',
                    row[id] === undefined && 'hf-player-figures-missing',
                  )}
                  key={id}
                >
                  {row[id] === undefined ? (
                    <>
                      <span aria-hidden="true">–</span>
                      <span className="hf-visually-hidden">niet bekend</span>
                    </>
                  ) : (
                    formatNumber(row[id])
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
    <p className="hf-meta hf-bar-legend">
      {tableLegend(columns.map(({ column }) => column))}
      Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart.
    </p>
  </div>
)
