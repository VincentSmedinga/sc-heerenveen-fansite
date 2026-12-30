import type { ComponentPropsWithoutRef } from 'react'

import type { MarkRowMark } from '../mark-row/MarkRow'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import { List } from '../list/List'
import { TableColumnHead } from '../table-column-head/TableColumnHead'
import { legendOf, tableColumns } from '../table-columns'
import { TableScroll } from '../table-scroll/TableScroll'
import { Time } from '../time/Time'
import { FormTableRow } from './FormTableRow'

export type FormTableClub = {
  /** The name of the club, in the header of its row. */
  club: string
  /** The goals against in these matches. */
  goalsAgainst: number
  /** The goals the club scored in these matches. */
  goalsFor: number
  /** The matches, the oldest first: their marks stand in the row, in the same order. */
  matches: FormTableMatch[]
  /** The points of these matches. */
  points: number
}

/** A league match of a club, as a line of the list that opens under its row. */
export type FormTableMatch = {
  awayClub: string
  /** The goals of the club that played away. */
  awayGoals: number
  /** The day in a form a machine reads, such as `2026-10-24`. */
  date: string
  /** The day as it is shown, written by the page, such as `24 okt 2026`. */
  dateText: string
  homeClub: string
  /** The goals of the club that played at home. */
  homeGoals: number
  /**
   * The address of the page of the match, when it has one: the clubs and the result are then
   * a link.
   */
  href?: string | undefined
  /** What tells the match from the others: the key of the line. */
  id: number | string
  /** How the match ended for the club of the row. */
  mark: MarkRowMark
}

export type FormTableProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The text of the table's caption, which names the table. Only a screen reader gets it: the
   * caption is not shown.
   */
  caption: string
  /** A form table has no children: everything it shows comes from the props below. */
  children?: never
  /** The clubs, a row each, in this order. The table does not sort. */
  clubs: FormTableClub[]
}

const goalsColumn = { ...tableColumns.goals, note: 'voor–tegen' }

/** The marks as signs in a row, for the eye only. */
const Marks = ({ className, matches }: { className: string; matches: FormTableMatch[] }) => (
  <span aria-hidden="true" className={classNames('hf-form-table-signs', className)}>
    {matches.map(({ id, mark }) => (
      <b className={`hf-mark-row-mark hf-chart-tone-${mark.tone}`} key={id}>
        {mark.mark}
      </b>
    ))}
  </span>
)

/** The matches of a club, under its row: the day, the clubs with the result, and the mark. */
const FormMatches = ({ label, matches }: { label: string; matches: FormTableMatch[] }) => (
  <div className="hf-form-table-matches">
    <List aria-label={label} lines role="list">
      {matches.map(({ awayClub, awayGoals, date, dateText, homeClub, homeGoals, href, id, mark }) => {
        const line = (
          <>
            {homeClub}{' '}
            <span className="hf-form-table-score">
              <span aria-hidden="true">{`${homeGoals}–${awayGoals}`}</span>
              <span className="hf-visually-hidden">{`, ${homeGoals} tegen ${awayGoals},`}</span>
            </span>{' '}
            {awayClub}
          </>
        )

        return (
          <List.Item className="hf-form-table-match" key={id}>
            <span className="hf-meta hf-form-table-day">
              <Time dateTime={date}>{dateText}</Time>
              <span className="hf-visually-hidden">,</span>
            </span>{' '}
            <span className="hf-form-table-clubs">{href === undefined ? line : <a href={href}>{line}</a>}</span>{' '}
            <span className="hf-form-table-outcome">
              <b aria-hidden="true" className={`hf-mark-row-mark hf-chart-tone-${mark.tone}`}>
                {mark.mark}
              </b>
              <span className="hf-visually-hidden">{`, ${mark.label}`}</span>
            </span>
          </List.Item>
        )
      })}
    </List>
  </div>
)

/**
 * The form of a few clubs: a real `table` with a row for each club, the marks of its latest
 * matches, the points and the goals for and against. An arrow at the end of a row opens the
 * matches in a row under it, each club on its own, both closed at first. Without JavaScript
 * there is no arrow and the matches are shown. Where the card has no room for the column of the
 * marks, as on a phone, they stand under the name of the club. A screen reader gets the marks
 * in words once, in their own column, at every width.
 */
export const FormTable = ({ caption, className, clubs, ...props }: FormTableProps) => (
  <div {...props} className={classNames('hf-form-table', className)}>
    <TableScroll className="hf-form-table-block" label={caption}>
      <table>
        <caption className="hf-visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Club</th>
            <th className="hf-form-table-marks" scope="col">
              <span className="hf-visually-hidden">vorm</span>
            </th>
            <th className="hf-numeric" scope="col">
              <TableColumnHead icon={tableColumns.points.icon} name={tableColumns.points.name} />
            </th>
            <th className="hf-numeric" scope="col">
              <TableColumnHead icon={goalsColumn.icon} name={goalsColumn.name} />
            </th>
            <th className="hf-form-table-toggle" scope="col">
              <span className="hf-visually-hidden">wedstrijden</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {clubs.map(({ club, goalsAgainst, goalsFor, matches, points }) => (
            <FormTableRow
              cells={
                <>
                  <th scope="row">
                    {club}
                    <Marks className="hf-form-table-under" matches={matches} />
                  </th>
                  <td className="hf-form-table-marks">
                    <Marks className="hf-form-table-beside" matches={matches} />
                    <span className="hf-visually-hidden">{matches.map(({ mark }) => mark.label).join(', ')}</span>
                  </td>
                  <td className="hf-numeric hf-key">{formatNumber(points)}</td>
                  <td className="hf-numeric">{`${formatNumber(goalsFor)}–${formatNumber(goalsAgainst)}`}</td>
                </>
              }
              key={club}
              label={`Wedstrijden van ${club}`}
              panel={<FormMatches label={`Wedstrijden van ${club}`} matches={matches} />}
            />
          ))}
        </tbody>
      </table>
    </TableScroll>
    <p className="hf-meta hf-bar-legend">{legendOf([tableColumns.points, goalsColumn])}</p>
  </div>
)
