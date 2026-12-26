import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

import { classNames } from '../classNames'

/**
 * The shares for the bars of a ranking of players, or `null` when the ranking has no bars:
 * bars only say something when the largest number is at least 6 and the last one shown is at
 * most three quarters of it. `values` are the numbers of the rows shown on loading; `largest`
 * is the top of the whole list when they are only a later part of it. One row has nothing to
 * compare with, so no bars, unless `largest` says what a whole bar stands for. This is the one
 * place of the rule.
 */
export function rankingSharesOf(values: number[], largest = 0): null | number[] {
  const top = Math.max(largest, ...values)

  const lone = values.length < 2 && largest === 0

  return lone || top < 6 || Math.min(...values) > top * 0.75 ? null : sharesOf([top, ...values])!.slice(1)
}

/**
 * The values as a share of the largest, in percent from 0 to 100, so a bar from zero shows the
 * real proportion. Nobody has a value above zero: no share, so the table has no bars.
 */
export function sharesOf(values: number[]): null | number[] {
  const largest = Math.max(0, ...values)

  return largest === 0
    ? null
    : values.map((value) => Math.round(Math.min(100, Math.max(0, (value / largest) * 100)) * 100) / 100)
}

/**
 * The bar next to a number in a table cell, as long as its share of the largest number. It is
 * decoration: it has no role, name or text and is hidden from a screen reader, which reads the
 * numbers only. bar.css gives the look, and hides it when the place is too narrow.
 */
export const Bar = ({ share }: { share: number }) => (
  <span
    aria-hidden="true"
    className="hf-bar hf-chart-tone-plain"
    style={{ '--hf-bar-share': share } as CSSProperties}
  />
)

/**
 * The place of a table with bars that is not one of the tables of the design system, such as
 * a `DataTable` with text whose cells hold a `Bar`. The bars query the width of this place,
 * so they go where the place is too narrow for them.
 */
export const BarPlace = ({ className, ...props }: ComponentPropsWithoutRef<'div'>) => (
  <div {...props} className={classNames('hf-bar-place', className)} />
)
