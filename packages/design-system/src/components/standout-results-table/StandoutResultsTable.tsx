import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { type Outcome, outcomeOf } from '../outcome'
import { PlaceCell, sharedPlaces } from '../place-cell/PlaceCell'
import { TableColumnHead } from '../table-column-head/TableColumnHead'
import { tableColumns, tableLegend } from '../table-columns'
import { TableScroll } from '../table-scroll/TableScroll'

/**
 * A match of sc Heerenveen against the club of a row: the score as it was played, with the
 * goals of the home club first, or a match without a score. `to-play` is still to come and
 * `not-played` will never be played, such as a match of a season that stopped early.
 */
export type StandoutResultsCell =
  | 'not-played'
  | 'to-play'
  | {
      awayGoals: number
      homeGoals: number
      /**
       * The result stands out from the places of the two clubs. The page decides that, not the
       * table: the table only shows the mark.
       */
      standout?: boolean
    }

export type StandoutResultsTableProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The text of the caption, which names the league and the season. Only a screen reader gets
   * it: the caption is not shown.
   */
  caption: string
  /** The table has no children: everything it shows comes from the props. */
  children?: never
  /** Every club of the standings, our own included, in the order of the standings. */
  rows: StandoutResultsTableRow[]
  /**
   * The words of the legend after the mark "!": by default "opvallende uitslag". Say here what
   * makes a result stand out, when the reader should know the rule.
   */
  standoutName?: string
}

export type StandoutResultsTableRow = {
  /** Our match away at the club of the row. Our own row has none. */
  away?: StandoutResultsCell
  /** The club, as the standings write it. */
  club: string
  /** Our match at home against the club of the row. Our own row has none. */
  home?: StandoutResultsCell
  /** The row of sc Heerenveen itself, which looks like our row in the standings. */
  own?: boolean
  /** The place in the standings, from 1, as the standings show it. */
  position: number
}

const outcomeWord: Record<Outcome, string> = {
  draw: tableColumns.drawn.name,
  loss: tableColumns.lost.name,
  win: tableColumns.won.name,
}

const legendColumns = [tableColumns.home, tableColumns.away]

/** The block of one result, or a dash for a match without a score. */
const Result = ({ cell, side }: { cell: StandoutResultsCell; side: 'away' | 'home' }) => {
  if (typeof cell === 'string') {
    return (
      <>
        <span aria-hidden="true" className="hf-standout-results-none">
          –
        </span>
        <span className="hf-visually-hidden">{cell === 'to-play' ? 'nog te spelen' : 'niet gespeeld'}</span>
      </>
    )
  }

  const { awayGoals, homeGoals, standout = false } = cell
  const outcome = side === 'home' ? outcomeOf(homeGoals, awayGoals) : outcomeOf(awayGoals, homeGoals)

  return (
    <span
      className={classNames(
        'hf-standout-results-score',
        `hf-standout-results-${outcome}`,
        standout && 'hf-standout-results-standout',
      )}
    >
      {`${homeGoals}–${awayGoals}`}
      <span className="hf-visually-hidden">{`, ${outcomeWord[outcome]}${standout ? ', opvallend' : ''}`}</span>
      {standout ? (
        <span aria-hidden="true" className="hf-standout-results-mark">
          !
        </span>
      ) : null}
    </span>
  )
}

/**
 * Our results against every other club of a league, in the order of the standings: the place,
 * the club and our score at home and away, each in a block in the light colour of its
 * outcome. A result that stands out gets a ring and a round mark with "!", which a screen
 * reader hears as ", opvallend" after the word of the outcome. Our own row stands at our place
 * and looks like our row in `StandingsTable`, with its result cells empty. The table has no
 * sorting buttons: it is a ranking.
 *
 * The block of the table is the container of its own width. In a narrow block a row runs
 * over two lines: the place and the club, and under them the two results. In one that is very
 * narrow for its text, the place stands above the name, and no word of a name breaks. The
 * table elements then get another `display`, so the table and its parts carry their roles
 * explicitly: a screen reader keeps hearing a table with the same cells. A table that is still
 * wider than its room, with a word of a club longer than the line, scrolls in its own block.
 */
export const StandoutResultsTable = ({
  caption,
  className,
  rows,
  standoutName = 'opvallende uitslag',
  ...props
}: StandoutResultsTableProps) => {
  const shared = sharedPlaces(rows.map((row) => row.position))

  return (
    <div {...props} className={classNames('hf-standout-results', className)}>
      <TableScroll className="hf-table-block" label={caption}>
        <table className="hf-standout-results-table" role="table">
          <caption className="hf-visually-hidden">{caption}</caption>
          <thead role="rowgroup">
            <tr role="row">
              <th className="hf-numeric hf-standout-results-place" role="columnheader" scope="col">
                <abbr title="Positie">
                  <span aria-hidden="true">#</span>
                  <span className="hf-visually-hidden">positie</span>
                </abbr>
              </th>
              <th className="hf-standout-results-club" role="columnheader" scope="col">
                Club
              </th>
              <th className="hf-standout-results-home" role="columnheader" scope="col">
                <TableColumnHead icon={tableColumns.home.icon} name={tableColumns.home.name} />
              </th>
              <th className="hf-standout-results-away" role="columnheader" scope="col">
                <TableColumnHead icon={tableColumns.away.icon} name={tableColumns.away.name} />
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.map((row, index) => (
              <tr
                className={row.own ? 'hf-highlight hf-standings-table-own hf-standout-results-own' : undefined}
                key={`${row.position}|${row.club}`}
                role="row"
              >
                <PlaceCell
                  className="hf-standout-results-place"
                  position={row.position}
                  role="cell"
                  shared={shared[index]!}
                />
                <th className="hf-standout-results-club" role="rowheader" scope="row">
                  {row.club}
                  {row.own ? <span className="hf-visually-hidden"> (onze club)</span> : null}
                </th>
                <td className="hf-standout-results-home" role="cell">
                  {row.own || row.home === undefined ? null : <Result cell={row.home} side="home" />}
                </td>
                <td className="hf-standout-results-away" role="cell">
                  {row.own || row.away === undefined ? null : <Result cell={row.away} side="away" />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="hf-meta hf-standout-results-legend">
        {tableLegend([
          ...legendColumns,
          {
            abbreviation: (
              <span aria-hidden="true" className="hf-standout-results-legend-mark">
                !
              </span>
            ),
            name: standoutName,
          },
        ])}
      </p>
    </div>
  )
}
