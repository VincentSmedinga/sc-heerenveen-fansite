import type { BarChartSliceStep } from '@fansite/design-system'

/**
 * How wide the plot of the chart is at the smallest width of each step of the chart, in pixels
 * at the normal text size of 16 pixels, so 16 of them are 1rem: the part of the chart without
 * the column of numbers at the side. A name that fits in a row at this width fits at every
 * width of its step, because the slices only grow. Names, steps and gaps are in rem and em, so
 * what fits here also fits with a larger text size.
 *
 * - `from0`: a phone of 320 pixels with the text size at 200%, where the chart is 190 pixels
 *   wide on Historie, which is 95 at the normal size.
 * - `from8` to `from20`: a chart of that many rem. It has no numbers at the side; they come
 *   from 24rem, where the plot is still wider than 20rem.
 * - `from32`: a chart of 32rem, 512 pixels, less the column of numbers at the side (28 pixels
 *   with the gap after it).
 * - `from56`: a chart of 56rem, 896 pixels, likewise.
 *
 * `e2e/coach-slices.spec.ts` measures the plot in the browser at these widths, so a change of
 * the layout that moves them fails there.
 */
export const plotWidths: Readonly<Record<BarChartSliceStep, number>> = {
  from0: 95,
  from8: 128,
  from12: 192,
  from18: 288,
  from20: 320,
  from32: 484,
  from56: 868,
}
