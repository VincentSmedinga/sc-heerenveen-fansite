import { textWidth } from '../chart/text-width'

/** A number under the ground of a chart: the place it sits at (from 0) and when it is shown. */
export type AxisLabel = {
  /** Whether a narrow chart shows it too. A chart with room shows all of them. */
  narrow: boolean
  /** The place, counted from 0. */
  slot: number
}

/**
 * The places that get a number under the ground, for the number of places in the chart. The
 * first place and every tenth are on a narrow chart. A wide chart adds every fifth place and
 * the last place, unless the last is less than three places after the one before it, where the
 * two numbers would touch.
 *
 * With `from` above 0 the numbers start at that place and are counted from it: every tenth
 * after it on a narrow chart and every fifth on a wide one. That first number starts at its
 * place and reaches further, so the number one step after it is left out: the tenth on a narrow
 * chart and the fifth on a wide one. The last place has no number of its own then.
 */
export function axisLabels(slots: number, from = 0): AxisLabel[] {
  const labels: AxisLabel[] = []

  if (from > 0) {
    for (let step = 0; from + step < slots; step += 5) {
      if (step !== 5) labels.push({ narrow: step % 10 === 0 && step !== 10, slot: from + step })
    }

    return labels
  }

  for (let number = 1; number <= slots; number += 1) {
    const narrow = number === 1 || number % 10 === 0

    if (narrow || number % 5 === 0) labels.push({ narrow, slot: number - 1 })
  }

  const last = labels.at(-1)

  if (slots > 0 && last && slots - 1 - last.slot >= 3) labels.push({ narrow: false, slot: slots - 1 })

  return labels
}

/**
 * The widths of a chart in rem from which more optional numbers show, narrowest first, each
 * with the room the plot has at least at that width: from 24rem the numbers at the side take a
 * part of the chart, so the plot never has less room at a wider step. The narrowest plot is
 * that of a phone of 320 pixels with text at 200%, and 15rem is just under the chart on a phone
 * of 320 pixels with normal text. `bar-chart.css` has a container query for each width above 0.
 */
const widths = [
  { from: 0, plot: 5.5 },
  { from: 8, plot: 8 },
  { from: 12, plot: 12 },
  { from: 15, plot: 15 },
  { from: 18, plot: 18 },
  { from: 20, plot: 20 },
  { from: 24, plot: 20 },
  { from: 26, plot: 22 },
  { from: 32, plot: 28 },
  { from: 40, plot: 36 },
  { from: 48, plot: 44 },
] as const

/**
 * The room, in rem, that the numbers at the side take from the plot of a chart that shows them
 * under 24rem as well, one with a `min` above 0: their column and the gap next to it. From
 * 24rem every chart has them, and the widths above count them already.
 */
export const sideNumbersRoom = 2

/** The size of the numbers under the ground, in rem: the size of meta text. */
const numberSize = 0.875

/**
 * The room, in rem, between two numbers under the ground: 6 pixels. With less they read as one
 * text, such as "16–30 31–45" with the letter spacing a reader may set.
 */
const numberGap = 0.375

/** A number under the ground, for working out where it has room. */
export type AxisLabelRoom = {
  /** Where the middle of the text sits, in places from the start side, as `at` of the axis. */
  at: number
  /**
   * The first or the last of the optional numbers, which reaches at most `edgeReach` past its
   * stroke towards the end of the plot, and the rest of its width the other way (see
   * `bar-chart.css`).
   */
  edge?: 'first' | 'last'
  /** The number starts at its stroke and is not centred on it, so it reaches twice as far. */
  start?: boolean
  /** The text; a text with a short and a long version counts by its long one. */
  text: string
}

/** The width of a chart in rem from which an optional number shows; 0 is every width. */
export type AxisLabelWidth = (typeof widths)[number]['from']

/** How far, in rem, the first and the last optional number reach at most past their stroke. */
const edgeReach = 1.35 * numberSize

/**
 * How far a number reaches past its stroke towards the end side, and towards the start side.
 */
const reachOf = (label: AxisLabelRoom) => {
  const width = textWidth(label.text) * numberSize
  const half = width / 2

  if (label.start) return { end: width, start: 0 }
  if (label.edge === 'first') return { end: width - Math.min(half, edgeReach), start: Math.min(half, edgeReach) }
  if (label.edge === 'last') return { end: Math.min(half, edgeReach), start: width - Math.min(half, edgeReach) }

  return { end: half, start: half }
}

/** The room of the plot at a width, less what the numbers at the side take under 24rem. */
const roomOf = (from: number, plot: number, taken: number) => (from < 24 ? plot - taken : plot)

/** Whether every number of the list has room next to the next one, in a plot of this width. */
const allFit = (labels: readonly AxisLabelRoom[], slots: number, plot: number) =>
  labels.every((label, index) => {
    const next = labels[index + 1]

    return !next || ((next.at - label.at) / slots) * plot >= reachOf(label).end + reachOf(next).start + numberGap
  })

/**
 * The narrowest width of the chart, from `atLeast` up, at which all of these numbers have room
 * side by side, or `null` when they have not at any width.
 */
export function axisLabelsFitFrom(
  labels: readonly AxisLabelRoom[],
  slots: number,
  atLeast: AxisLabelWidth = 0,
  taken = 0,
): AxisLabelWidth | null {
  return (
    widths.find(({ from, plot }) => from >= atLeast && allFit(labels, slots, roomOf(from, plot, taken)))?.from ?? null
  )
}

/**
 * For numbers under the ground that may be left out: from which width of the chart each one
 * shows, or `null` for one that has no room at any width. A chart shows all of them if they
 * fit side by side, and if not every second, fourth or eighth and so on, counted from the
 * first, so the first always shows. A number that shows on a narrow chart shows on every
 * wider one too. The width of a text counts the letter spacing a reader may set.
 */
export function axisLabelWidths(labels: readonly AxisLabelRoom[], slots: number, taken = 0): (AxisLabelWidth | null)[] {
  // The stride at each width. It is a power of two, so a wider chart keeps every number that a
  // narrower one shows.
  const strides = widths.map(({ from, plot }) => {
    let stride = 1

    while (
      !allFit(
        labels.filter((_, index) => index % stride === 0),
        slots,
        roomOf(from, plot, taken),
      )
    )
      stride *= 2

    return { from, stride }
  })

  return labels.map((_, index) => strides.find(({ stride }) => index % stride === 0)?.from ?? null)
}

/** The room, in rem, between the texts above two bars: 2 pixels. */
const barLabelGap = 0.125

/**
 * The size of the text above a bar in rem: the text of the chart, and a little smaller above
 * a bar of a pair (0.7em at most, see `bar-chart.css`).
 */
const barLabelSizes = { pair: 0.7, single: 1 } as const

/**
 * The narrowest width of the chart at which the texts above the bars have room side by side, or
 * `null` when they have not at any width. A text sits in the middle of its bar, so it needs the
 * distance from one bar to the next. A bar of a pair is at most 1.875rem wide, with 3 pixels
 * between the two and 5 pixels at each side of the place, so two texts of a pair are never
 * further apart than 1.875rem and 3 pixels.
 */
export function barLabelsFitFrom(
  labels: readonly string[],
  slots: number,
  kind: keyof typeof barLabelSizes,
): AxisLabelWidth | null {
  const widest = Math.max(0, ...labels.map((label) => textWidth(label) * barLabelSizes[kind])) + barLabelGap
  const pixel = 1 / 16

  if (kind === 'pair' && widest > 1.875 + 3 * pixel) return null

  // The width of a place at which the texts are that far apart.
  const place = kind === 'pair' ? 2 * (widest - 3 * pixel) + 13 * pixel : widest

  return widths.find(({ plot }) => plot / Math.max(1, slots) >= place)?.from ?? null
}
