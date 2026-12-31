import { expect } from 'vitest'

/**
 * UptimeRobot watches these pages from outside, for a word that must be in the HTML in one
 * piece (docs/productie.md, "De controle van buitenaf instellen"). Render the page with
 * `renderToString`, which splits text as the server does.
 */
export function expectMonitorKeyword(html: string, keyword: string, path: string) {
  expect(
    html,
    `UptimeRobot looks for "${keyword}" in the HTML of ${path}: change the keyword in UptimeRobot and in docs/productie.md too`,
  ).toContain(keyword)
}
