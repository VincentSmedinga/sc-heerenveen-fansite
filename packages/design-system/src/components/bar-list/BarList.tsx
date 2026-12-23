import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'

import { formatNumber } from '../../number'
import { sharesOf } from '../bar/Bar'
import { classNames } from '../classNames'

export type BarListProps = Omit<ComponentPropsWithoutRef<'ul'>, 'children'> & {
  /** The rows, the first on top: a bar is as long as the share of its number in the largest. */
  rows: readonly BarListRow[]
  /** What follows each number in the text of a row, such as `%`; the bars stay as long. */
  unit?: string
  /** Room for a name in words, such as a country, instead of a season. */
  wide?: boolean
}

/** One row of a bar list: what it is about, as a name or a link, and its number. */
export type BarListRow = {
  /** Marks the row with a band. The mark is only for the eye, so say it in the label too. */
  highlight?: boolean
  /** The name of the row, such as a season. A link is fine: the bar is not part of it. */
  label: ReactNode
  /**
   * The number as the row shows it, when that is not `value` itself, such as a share of a
   * whole as `87,5%`. The bar still follows `value`, and `unit` is not added.
   */
  text?: string | undefined
  /**
   * The number that `value` is a part of, such as the matches behind the goals: the row then
   * shows `16 / 38`, the total in the weight of running text. The page says under the list what
   * the two numbers are. `spoken` is what a screen reader reads in place of both.
   */
  total?: undefined | { count: number; spoken: string }
  /** The number the bar is as long as, and the number the row shows as text. */
  value: number
  /** The row is only there on a wide screen, so a narrow one gets a shorter list. */
  wideOnly?: boolean
}

/** The text of the number of a row: its own `text`, or the number and the unit. */
const shownValue = ({ text, value }: Pick<BarListRow, 'text' | 'value'>, unit: string) =>
  text ?? `${formatNumber(value)}${unit}`

/**
 * A list of lying bars, one row per name: the name, the bar and the number after it. The name
 * and the number are the text of the list, and the bar is decoration that a screen reader
 * skips (`aria-hidden`), so a reader gets "2003/04, 19". The bars are as long as their share of
 * the largest number, from the same start, so the rows can be compared. bar-list.css gives the
 * look. The number column is as wide as the longest number, with room for two digits at least.
 */
export const BarList = ({ className, rows, unit = '', wide = false, ...props }: BarListProps) => {
  const shares = sharesOf(rows.map(({ value }) => value))
  // The number column is as wide as the longest number, so four digits (minutes) don't spill.
  const digits = Math.max(0, ...rows.map((row) => shownValue(row, unit).length))
  // With a total, the numbers and the totals each have a width of their own, so both stand
  // straight under each other.
  const totalDigits = Math.max(0, ...rows.map(({ total }) => (total ? formatNumber(total.count).length : 0)))

  return (
    <ul
      {...props}
      className={classNames(
        'hf-bar-list',
        wide && 'hf-bar-list-wide',
        totalDigits > 0 && 'hf-bar-list-totals',
        className,
      )}
      role="list"
      style={
        {
          '--hf-bar-list-digits': digits,
          ...(totalDigits > 0 ? { '--hf-bar-list-total-digits': totalDigits } : {}),
          ...props.style,
        } as CSSProperties
      }
    >
      {rows.map(({ highlight, label, text, total, value, wideOnly }, index) => (
        <li
          className={classNames(
            'hf-bar-list-row',
            highlight && 'hf-bar-list-highlight',
            wideOnly && 'hf-bar-list-wide-only',
          )}
          key={index}
        >
          <span className="hf-bar-list-label">{label}</span>
          <span aria-hidden="true" className="hf-bar-list-track">
            <span
              className="hf-bar-list-fill hf-chart-tone-plain"
              style={{ '--hf-bar-list-share': shares?.[index] ?? 0 } as CSSProperties}
            />
          </span>
          <span className="hf-bar-list-value">
            {totalDigits === 0 ? (
              shownValue({ text, value }, unit)
            ) : (
              <>
                <span aria-hidden={total ? true : undefined} className="hf-bar-list-number">
                  {shownValue({ text, value }, unit)}
                </span>
                <span aria-hidden="true" className="hf-bar-list-total">
                  {total ? `/\u00a0${formatNumber(total.count)}` : ''}
                </span>
                {total ? <span className="hf-visually-hidden">{total.spoken}</span> : null}
              </>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}
