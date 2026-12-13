/**
 * The slices of a `BarChart`: stretches of the plot with a tint and a name, such as the periods
 * of the head coaches. The chart measures no text, so the page says in which row each name
 * stands, for each of the steps of the width of the chart.
 */

/**
 * The steps of the width of the chart, each named after the width it starts at. The name zone
 * above the plot has the rows of its step, and the names have the size of their step. The
 * widths are those of the chart itself (a container query in bar-chart.css, with the same
 * widths) and not those of the screen. They are in rem, so they follow the text size of the
 * reader: with text at 200% a chart counts as half as wide.
 *
 * - `from0` to `from20`: a chart of less than 32rem, such as a phone. Five rows, names of
 *   10.5px. The narrowest is a phone of 320 pixels with text at 200%, about 6rem wide.
 * - `from32`: from 32rem, such as a tablet. Five rows, names of 12px.
 * - `from56`: from 56rem, a card across a desktop. Four rows, names of 12px.
 *
 * A name that fits in a row on a chart of the smallest width of its step fits at every width
 * of it, because a name is as wide as it is and the slices only grow, so work out the rows for
 * that width.
 */
export const barChartSliceSteps = {
  from0: { fromRem: 0, rows: 5, sizePx: 10.5 },
  from8: { fromRem: 8, rows: 5, sizePx: 10.5 },
  from12: { fromRem: 12, rows: 5, sizePx: 10.5 },
  from18: { fromRem: 18, rows: 5, sizePx: 10.5 },
  from20: { fromRem: 20, rows: 5, sizePx: 10.5 },
  from32: { fromRem: 32, rows: 5, sizePx: 12 },
  from56: { fromRem: 56, rows: 4, sizePx: 12 },
} as const

/** One stretch of the plot: from where to where, its name, and where the name stands. */
export type BarChartSlice = {
  /**
   * A slice that is of another kind than the others, such as an interim coach: it has a tint of
   * its own (sand) and its name is in italics, so it is not told by its colour alone. It does
   * not count for the change between the two blue tints of the others.
   */
  apart?: boolean
  /**
   * Where the slice begins, in places from the start side, with decimals: 1.25 is a quarter
   * into the second place. Before the start of the chart it begins at the start.
   */
  from: number
  /** The name of the slice, a short text such as a surname. */
  name: string
  /** Where the name stands on each step of the width of the chart; `null` leaves it out. */
  places: Readonly<Record<BarChartSliceStep, BarChartSliceName | null>>
  /** Where the slice ends, in places from the start side; it stops at the end of the chart. */
  to: number
}

/** Where a name stands on a chart of one step: its row, counted from 0 at the top. */
export type BarChartSliceName = {
  /**
   * The name ends at the right edge of the chart, instead of starting at the start of its
   * slice: for a name that would pass the edge.
   */
  end?: boolean
  /** The row, from 0 at the top of the name zone. A row the step lacks leaves the name out. */
  row: number
}

export type BarChartSliceStep = keyof typeof barChartSliceSteps

/** A slice as the chart draws it: its place in percent of the plot, and its tint. */
export type DrawnSlice = {
  /** Where it begins, in percent of the width of the plot. */
  from: number
  /** The index in the list the page gave, which the name of the slice is found by. */
  index: number
  /** The tint of a slice that is not apart: 0 or 1, in turn. */
  tint: 0 | 1
  /** Where it ends, in percent of the width of the plot. */
  to: number
}

const percentOf = (place: number, slots: number) => Math.round((place / slots) * 10000) / 100

/**
 * The slices that are drawn, in the order given: each with its place in percent of the plot
 * and its tint. A slice that does not reach into the chart, or has no length, is left out. The
 * tints change from one slice to the next, and a slice apart does not count.
 */
export function drawnSlices(slices: readonly BarChartSlice[], slots: number): DrawnSlice[] {
  let permanent = 0

  return slices.flatMap((slice, index) => {
    const from = Math.max(0, slice.from)
    const to = Math.min(slots, slice.to)

    if (slots <= 0 || !(to > from)) {
      return []
    }

    const tint = (slice.apart === true ? 0 : permanent++ % 2) as 0 | 1

    return [{ from: percentOf(from, slots), index, tint, to: percentOf(to, slots) }]
  })
}

/** Whether a name stands in a row its step has room for. */
export const isRowOf = (step: BarChartSliceStep, name: BarChartSliceName | null): name is BarChartSliceName =>
  name !== null && Number.isInteger(name.row) && name.row >= 0 && name.row < barChartSliceSteps[step].rows
