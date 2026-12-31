import type { ComponentPropsWithoutRef } from 'react'

import type { MarkRowMark } from '../mark-row/MarkRow'

import { classNames } from '../classNames'
import { List } from '../list/List'
import { ShortMatch } from '../short-match/ShortMatch'
import { TableScroll } from '../table-scroll/TableScroll'
import { Time } from '../time/Time'
import { FormTableRow } from './FormTableRow'

export type FormTableClub = {
  /** The name of the club, in the header of its row. */
  club: string
  /** The matches, the oldest first: their marks stand in the row, in the same order. */
  matches: FormTableMatch[]
}

/** A league match of a club, as a `ShortMatch` in the list that opens under its row. */
export type FormTableMatch = {
  /** The day in a form a machine reads, such as `2026-10-24`. */
  date: string
  /** The day as it is shown, written by the page, such as `24 okt 2026`. */
  dateText: string
  /** The goals of the opponent. */
  goalsAgainst: number
  /** The goals of the club of the row. */
  goalsFor: number
  /** Whether the club of the row played at home. */
  home: boolean
  /** The address of the page of the match, when it has one: the line is then a link. */
  href?: string | undefined
  /** What tells the match from the others: the key of the line. */
  id: number | string
  /** How the match ended for the club of the row, as its mark in the row. */
  mark: MarkRowMark
  /** The club the club of the row played. */
  opponent: string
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

/**
 * The matches of a club, under its row: a short line each, told for that club, with the day
 * after it. The day is outside the link and goes to the next line where it does not fit. The
 * name of a link ends on the day, so two like results are not called the same; a screen reader
 * then does not hear the day a second time.
 */
const FormMatches = ({ label, matches }: { label: string; matches: FormTableMatch[] }) => (
  <div className="hf-form-table-matches">
    <List aria-label={label} lines role="list">
      {matches.map(({ date, dateText, goalsAgainst, goalsFor, home, href, id, opponent }) => (
        <List.Item key={id}>
          <ShortMatch
            goalsAgainst={goalsAgainst}
            goalsFor={goalsFor}
            home={home}
            href={href}
            linkContext={href === undefined ? undefined : dateText}
            opponent={opponent}
          />{' '}
          <Time
            aria-hidden={href === undefined ? undefined : true}
            className="hf-meta hf-form-table-day"
            dateTime={date}
          >
            {dateText}
          </Time>
        </List.Item>
      ))}
    </List>
  </div>
)

/**
 * The form of a few clubs: a real `table` with a row for each club, the marks of its latest
 * matches. An arrow at the end of a row opens the matches in a row under it, each club on its
 * own, both closed at first. Without JavaScript there is no arrow and the matches are shown.
 * Where the card has no room for the column of the marks, they stand under the name of the
 * club, and with large text in a narrow card over the whole table. A screen reader gets the
 * marks in words once, in their own column, at every width.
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
            <th className="hf-form-table-toggle" scope="col">
              <span className="hf-visually-hidden">wedstrijden</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {clubs.map(({ club, matches }) => (
            <FormTableRow
              cells={
                <>
                  <th scope="row">
                    <span className="hf-form-table-name">{club}</span>
                    <Marks className="hf-form-table-under" matches={matches} />
                  </th>
                  <td className="hf-form-table-marks">
                    <Marks className="hf-form-table-beside" matches={matches} />
                    <span className="hf-visually-hidden">{matches.map(({ mark }) => mark.label).join(', ')}</span>
                  </td>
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
  </div>
)
