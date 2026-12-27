import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'

import { formatNumber } from '../../number'
import { rankingSharesOf, sharesOf } from '../bar/Bar'
import { classNames } from '../classNames'

export type BarListProps = Omit<ComponentPropsWithoutRef<'ul'>, 'children'> & {
  /**
   * The list is a ranking of players: without a `whole` it then has bars only when the numbers
   * really differ (a largest number of 6 or more and a last row of at most three quarters of
   * it). Without bars the name takes the room and the numbers stand at the end. With a `whole`
   * a ranking always has bars, because a bar then says how large a part of it a number is.
   */
  ranking?: boolean
  /**
   * The rows, the first on top. A bar is as long as the share of its number in the largest, or
   * in the whole that `whole` or a `total` gives.
   */
  rows: readonly BarListRow[]
  /** What follows each number in the text of a row, such as `%`; the bars stay as long. */
  unit?: string
  /**
   * The number that a full bar stands for, such as `100` when each number is a percentage of
   * the same group. Without it the largest number fills the bar. A list whose rows have a
   * `total` needs none.
   */
  whole?: number
  /** Room for a name in words, such as a country, instead of a season. */
  wide?: boolean
}

/** One row of a bar list: what it is about, as a name or a link, and its number. */
export type BarListRow = BarListNumber & {
  /** Marks the row with a band. The mark is only for the eye, so say it in the label too. */
  highlight?: boolean
  /** The name of the row, such as a season. A link is fine: the bar is not part of it. */
  label: ReactNode
  /** The row is only there on a wide screen, so a narrow one gets a shorter list. */
  wideOnly?: boolean
}

/** The number of a row, or that we do not know it. */
type BarListNumber =
  | {
      /**
       * The number is not known: the row shows a quiet dash and no bar, and a screen reader
       * reads this word, such as `niet bekend`. A row without a number is never a nought.
       */
      missing: string
      text?: never
      total?: never
      value?: never
    }
  | {
      missing?: never
      /**
       * The number as the row shows it, when that is not `value` itself, such as a share of a
       * whole as `87,5%`. The bar still follows `value`, and `unit` is not added.
       */
      text?: string | undefined
      /**
       * The number that `value` is a part of, such as the matches behind the goals: the row
       * then shows `16/38`, the total in the weight of running text, and its track is as long
       * as the total against the largest total of the list. The page says under the list what
       * the two numbers are. `spoken` is what a screen reader reads in place of both.
       *
       * With `noLineUp` or `toPlay` the track has parts, such as a season of matches: `count`
       * is then what has been played, of which `noLineUp` are matches without a line-up (a
       * darker grey), and `toPlay` matches still to come follow it (an outline). The track is
       * as long as `count` and `toPlay` together. Give the numbers even when they are 0, so
       * that every track of the list looks the same in forced colours. `BarList.Legend`
       * names the two parts.
       */
      total?: undefined | { count: number; noLineUp?: number | undefined; spoken: string; toPlay?: number | undefined }
      /** The number the fill is as long as, and the number the row shows as text. */
      value: number
    }

/** A number of a row as text: its own `text`, or the number and the unit. */
const numberText = (value: number, text: string | undefined, unit: string) => text ?? `${formatNumber(value)}${unit}`

/** The parts of a track, from left to right, as long as their count: the fill comes first. */
const trackParts = (value: number, { count, noLineUp = 0, toPlay = 0 }: NonNullable<BarListRow['total']>) => {
  const played = Math.max(count, value)
  // A line-up can't be missing of a match he played.
  const unknown = Math.min(noLineUp, played - value)

  return [
    { count: value, part: 'fill' },
    { count: played - unknown - value, part: 'known' },
    { count: unknown, part: 'unknown' },
    { count: toPlay, part: 'to-play' },
  ].filter((part) => part.count > 0)
}

/** Whether a track has parts: its row says how many matches lack a line-up or are to come. */
const hasParts = (total: BarListRow['total']): total is NonNullable<BarListRow['total']> =>
  total !== undefined && (total.noLineUp !== undefined || total.toPlay !== undefined)

/**
 * A list of lying bars, one row per name: the name, the bar and the number after it. The name
 * and the number are the text of the list, and the bar is decoration that a screen reader skips
 * (`aria-hidden`), so a reader gets "2003/04, 19". The bars are as long as their share of the
 * largest number, from the same start, so the rows can be compared. Where a number is a part of
 * a whole, the track is as long as that whole and the fill as long as the number, both on the
 * scale of the largest whole: a row without a `total` in such a list has a fill and no track. A
 * row whose number is not known (`missing`) has a dash and no bar. A `ranking` without a
 * `whole` whose numbers hardly differ has no bars at all. bar-list.css gives the look. The
 * number column is as wide as the longest number, with room for two digits at least.
 */
export const BarList = ({
  className,
  ranking = false,
  rows,
  unit = '',
  whole,
  wide = false,
  ...props
}: BarListProps) => {
  const values = rows.map(({ value }) => value ?? 0)
  // With a total on a row, each track is as long as the whole of its row. A number above its
  // total, such as more goals than matches, makes the track as long as the number.
  const parted = rows.some(({ total }) => total !== undefined)
  const wholes = rows.map(({ total, value = 0 }) => (total ? Math.max(total.count, value) + (total.toPlay ?? 0) : 0))
  const largest = whole ?? (parted ? Math.max(...values, ...wholes) : undefined)
  // A known whole keeps the bars of a ranking, however close its numbers are.
  const plain = ranking && whole === undefined && rankingSharesOf(values) === null
  const scaled = (numbers: number[]) =>
    largest === undefined ? sharesOf(numbers) : (sharesOf([largest, ...numbers])?.slice(1) ?? null)
  const shares = scaled(values)
  const tracks = parted ? scaled(wholes) : null
  // The number column is as wide as the longest number, so four digits (minutes) don't spill.
  const digits = Math.max(
    0,
    ...rows.map((row) => (row.missing === undefined ? numberText(row.value, row.text, unit) : '–').length),
  )
  // With a total, the numbers and the totals each have a width of their own, so both stand
  // straight under each other.
  const totalDigits = Math.max(0, ...rows.map(({ total }) => (total ? formatNumber(total.count).length : 0)))

  return (
    <ul
      {...props}
      className={classNames(
        'hf-bar-list',
        wide && 'hf-bar-list-wide',
        plain && 'hf-bar-list-plain',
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
      {rows.map(({ highlight, label, missing, text, total, value, wideOnly }, index) => (
        <li
          className={classNames(
            'hf-bar-list-row',
            highlight && 'hf-bar-list-highlight',
            wideOnly && 'hf-bar-list-wide-only',
          )}
          key={index}
        >
          <span className="hf-bar-list-label">{label}</span>
          {plain ? null : missing === undefined ? (
            <span aria-hidden="true" className={classNames('hf-bar-list-track', parted && 'hf-bar-list-parts')}>
              {tracks?.[index] ? (
                <span
                  className={classNames('hf-bar-list-whole', hasParts(total) && 'hf-bar-list-segments')}
                  style={{ '--hf-bar-list-whole': tracks[index] } as CSSProperties}
                >
                  {hasParts(total)
                    ? trackParts(value ?? 0, total).map(({ count, part }) => (
                        <span
                          className={classNames(`hf-bar-list-${part}`, part === 'fill' && 'hf-chart-tone-plain')}
                          key={part}
                          style={{ flexGrow: count }}
                        />
                      ))
                    : null}
                </span>
              ) : null}
              {/* A track with parts has its fill as the first of them. */}
              {hasParts(total) ? null : (
                <span
                  className="hf-bar-list-fill hf-chart-tone-plain"
                  style={{ '--hf-bar-list-share': shares?.[index] ?? 0 } as CSSProperties}
                />
              )}
            </span>
          ) : (
            // Holds the place of the bar, so the dash stands under the numbers of the others.
            <span aria-hidden="true" className="hf-bar-list-no-track" />
          )}
          <span className={classNames('hf-bar-list-value', missing !== undefined && 'hf-bar-list-missing')}>
            {missing !== undefined ? (
              <>
                <span aria-hidden="true" className={totalDigits > 0 ? 'hf-bar-list-number' : undefined}>
                  –
                </span>
                {totalDigits > 0 ? <span aria-hidden="true" className="hf-bar-list-total" /> : null}
                <span className="hf-visually-hidden">{missing}</span>
              </>
            ) : totalDigits === 0 ? (
              numberText(value, text, unit)
            ) : (
              <>
                <span aria-hidden={total ? true : undefined} className="hf-bar-list-number">
                  {numberText(value, text, unit)}
                </span>
                <span aria-hidden="true" className="hf-bar-list-total">
                  {total ? `/${formatNumber(total.count)}` : ''}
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

/** A part of a track that the legend names. */
export type BarListLegendPart = { label: string; part: 'no-line-up' | 'to-play' }

export type BarListLegendProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The parts, in the order of the legend. Give only the parts the list has. */
  parts: readonly BarListLegendPart[]
}

/**
 * The key of the parts of a track: a small swatch and a word for each part the list has. It
 * shows nothing without a part, and it is decoration (`aria-hidden`), like the bars: what a
 * screen reader reads of each row says the same.
 */
const Legend = ({ className, parts, ...props }: BarListLegendProps) =>
  parts.length === 0 ? null : (
    <div {...props} aria-hidden="true" className={classNames('hf-bar-list-legend', className)}>
      {parts.map(({ label, part }) => (
        <span className="hf-bar-list-legend-item" key={part}>
          <span
            className={classNames(
              'hf-bar-list-swatch',
              part === 'no-line-up' ? 'hf-bar-list-unknown' : 'hf-bar-list-to-play',
            )}
          />
          {label}
        </span>
      ))}
    </div>
  )

// The name in React's developer tools and in the code examples in Storybook.
Legend.displayName = 'BarList.Legend'

BarList.Legend = Legend
