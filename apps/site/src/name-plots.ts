import type { BarChartSliceStep } from '@fansite/design-system'

/**
 * How wide the plot of the chart is at the smallest width of each step of the chart, in
 * pixels: the part of the chart without the column of numbers at the side. A name that fits
 * in a row at this width fits at every width of its step, because the slices only grow.
 *
 * - `narrow`: a phone of 320 pixels, where the chart is 254 pixels wide on Historie and has no
 *   numbers at the side (they come from 24rem).
 * - `medium`: a chart of 32rem, 512 pixels, less the column of numbers at the side (28 pixels
 *   with the gap after it).
 * - `wide`: a chart of 56rem, 896 pixels, likewise.
 *
 * `e2e/coach-slices.spec.ts` measures the plot in the browser at these widths, so a change of
 * the layout that moves them fails there.
 */
export const plotWidths: Readonly<Record<BarChartSliceStep, number>> = {
  medium: 484,
  narrow: 254,
  wide: 868,
}
