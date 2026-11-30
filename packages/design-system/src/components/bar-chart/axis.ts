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
