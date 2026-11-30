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
 * part of the chart. The narrowest plot is that of a phone with text at 200%. `bar-chart.css`
 * has a container query for each width above 0.
 */
const widths = [
  { from: 0, plot: 5.5 },
  { from: 12, plot: 12 },
  { from: 18, plot: 18 },
  { from: 24, plot: 20 },
  { from: 26, plot: 22 },
] as const

/** The width, in rem, of one character of a number under the ground, such as a digit. */
const characterWidth = 0.55

/** The room, in rem, between two numbers under the ground: over 8 pixels. */
const numberGap = 0.6

/** The width of a chart in rem from which an optional number shows; 0 is every width. */
export type AxisLabelWidth = (typeof widths)[number]['from']

/**
 * For numbers under the ground that may be left out: from which width of the chart each one
 * shows, or `null` for one that has no room at any width. A chart shows all of them if they
 * fit side by side, and if not every second, fourth or eighth and so on, counted from the
 * first, so the first always shows. A number that shows on a narrow chart shows on every
 * wider one too.
 */
export function axisLabelWidths(
  labels: readonly { at: number; text: string }[],
  slots: number,
): (AxisLabelWidth | null)[] {
  /** Whether every `stride`th number has room in a plot of this width in rem. */
  const fits = (stride: number, plot: number) =>
    labels
      .filter((_, index) => index % stride === 0)
      .every((label, index, kept) => {
        const next = kept[index + 1]

        return (
          !next ||
          ((next.at - label.at) / slots) * plot >=
            ((label.text.length + next.text.length) / 2) * characterWidth + numberGap
        )
      })
  // The stride at each width. It is a power of two, so a wider chart keeps every number that a
  // narrower one shows.
  const strides = widths.map(({ from, plot }) => {
    let stride = 1

    while (!fits(stride, plot)) stride *= 2

    return { from, stride }
  })

  return labels.map((_, index) => strides.find(({ stride }) => index % stride === 0)?.from ?? null)
}
