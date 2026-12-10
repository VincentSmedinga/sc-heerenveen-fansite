import type { BarChartAxisLabel, BarChartBar } from '../bar-chart/BarChart'

import { type FormResult, pointsOf, toneOf } from '../form-chart/form'

/** The bars of the chart: a bar for each result, as high as its points, nothing for a gap. */
export const barsOf = (results: readonly (FormResult | null)[]): (BarChartBar | null)[] =>
  results.map((result) => (result === null ? null : { tone: toneOf(result), value: pointsOf(result) }))

/** A year as its last two digits: 1990 is `90`, 2000 is `00` and 2005 is `05`. */
export const shortYear = (year: number) => String(year % 100).padStart(2, '0')

/**
 * The labels under the places: one under the first year and one every `every` years after it,
 * in the middle under the places of that year. A label shows the year as `shortYear` does. A
 * year after the last place has no label. Each is `optional`, so a narrow chart shows fewer.
 */
export function yearLabels(places: number, firstYear: number, perYear: number, every: number): BarChartAxisLabel[] {
  const years = Math.ceil(places / perYear)
  const labels: BarChartAxisLabel[] = []

  for (let index = 0; index < years; index += every) {
    labels.push({ at: (index + 0.5) * perYear, optional: true, text: shortYear(firstYear + index) })
  }

  return labels
}
