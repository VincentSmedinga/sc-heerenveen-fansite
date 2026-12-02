import {
  type BarChartSlice,
  type BarChartSliceName,
  type BarChartSliceStep,
  barChartSliceSteps,
} from '@fansite/design-system'

import type { CoachSlice } from './coachSlices'

import { plotWidths } from './name-plots'
import widths from './name-widths.json'

/**
 * The room between two names in a row, in pixels. Two names are clear of each other when this
 * much is between them. It is also the margin for what the table of letters does not know:
 * the kerning, which only makes a name narrower (see `scripts/measure-name-widths.js`).
 */
export const nameGap = 4

/** The space between the start of a slice and the start of its name, as in bar-chart.css. */
const nameOffset = 3

/** Where a name is in its row, as an interval of pixels from the start of the plot. */
type Placed = { from: number; to: number }

type WidthTable = Readonly<Record<string, number>>

/**
 * The slices for the chart, each with the row of its name on the three steps of the width of
 * the chart. `slots` is the number of places of the chart.
 */
export function nameRowsOf(slices: readonly CoachSlice[], slots: number): BarChartSlice[] {
  const medium = rowsOf(slices, slots, 'medium')
  const narrow = rowsOf(slices, slots, 'narrow')
  const wide = rowsOf(slices, slots, 'wide')

  return slices.map(({ apart, from, name, to }, index) => ({
    apart,
    from,
    name,
    places: { medium: medium[index] ?? null, narrow: narrow[index] ?? null, wide: wide[index] ?? null },
    to,
  }))
}

/**
 * The width of a name in pixels, from the table of the width of each letter
 * (`name-widths.json`, written by `scripts/measure-name-widths.js`). A letter that is not in
 * the table is as wide as the widest letter, so a name with an odd letter is on the safe side.
 */
export function widthOfName(name: string, size: number, italic: boolean) {
  const table: WidthTable = italic ? widths.italic : widths.normal
  const widest = Math.max(...Object.values(table))
  const total = [...name].reduce((sum, letter) => sum + (table[letter] ?? widest), 0)

  return (total / 1000) * size
}

/**
 * The row of each name on one step of the width of the chart, in the order of `slices`: `null`
 * for a name that is left out. The names are placed one by one, each in the first row where it
 * has the room: first the permanent coaches in the order they began, and then the interim
 * coaches, the longest period first. A name that has no room in any row is left out, and so is
 * a slice that does not reach into the chart. A name that would pass the right edge of the plot
 * ends at it instead (`end`).
 */
function rowsOf(slices: readonly CoachSlice[], slots: number, step: BarChartSliceStep) {
  const { rows, sizePx } = barChartSliceSteps[step]
  const plot = plotWidths[step]
  const taken: Placed[][] = Array.from({ length: rows }, () => [])
  const names: (BarChartSliceName | null)[] = slices.map(() => null)
  const order = slices
    .map((slice, index) => ({ index, slice }))
    .filter(({ slice }) => Math.min(slots, slice.to) > Math.max(0, slice.from))
    .toSorted(
      (a, b) =>
        Number(a.slice.apart) - Number(b.slice.apart) ||
        (a.slice.apart ? b.slice.to - b.slice.from - (a.slice.to - a.slice.from) : 0) ||
        a.index - b.index,
    )

  for (const { index, slice } of order) {
    const width = widthOfName(slice.name, sizePx, slice.apart)
    const start = (Math.max(0, slice.from) / slots) * plot + nameOffset
    const end = start + width > plot
    const placed: Placed = end ? { from: plot - width, to: plot } : { from: start, to: start + width }
    const row = taken.findIndex((others) =>
      others.every((other) => placed.to + nameGap <= other.from || other.to + nameGap <= placed.from),
    )

    if (row !== -1) {
      taken[row]?.push(placed)
      names[index] = end ? { end, row } : { row }
    }
  }

  return names
}
