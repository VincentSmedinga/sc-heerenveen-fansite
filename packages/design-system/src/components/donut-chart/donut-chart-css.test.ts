import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, mixOn, role } from '../../tokens/colourRoles'
import { strengthsOf } from './DonutChart'

const css = readFileSync(join(import.meta.dirname, 'donut-chart.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
const typography = readFileSync(join(import.meta.dirname, '../../tokens/typography.css'), 'utf8').replaceAll(
  /\/\*.*?\*\//gsu,
  '',
)

/** The declarations of the first rule with this selector. */
function declarationsOf(selector: string) {
  const start = css.indexOf(`${selector} {`)

  return start === -1 ? '' : css.slice(start, css.indexOf('}', start))
}

describe('donut-chart.css', () => {
  it('colours the slices with the outcome tokens, never the scales', () => {
    expect(css).toMatch(/--hf-donut-colour: var\(--hf-colour-outcome-win\)/u)
    expect(css).toMatch(/--hf-donut-colour: var\(--hf-colour-outcome-loss\)/u)
    expect(css).toMatch(/--hf-donut-colour: var\(--hf-colour-outcome-draw-fill\)/u)
    expect(css).not.toMatch(/--hf-colour-(?:blue|red|green|grey|steel|sand)-\d/u)
  })

  it('makes a slice a part of the colour, with a light outline round it and not the colour of the surface', () => {
    expect(declarationsOf('.hf-donut-chart-slice')).toMatch(
      /fill: color-mix\(\s*in srgb,\s*var\(--hf-colour-text-default\) var\(--hf-donut-deepen, 0%\),\s*color-mix\(in srgb, var\(--hf-donut-colour\) max\(var\(--hf-donut-strength\), var\(--hf-donut-floor, 0%\)\), transparent\)\s*\)/u,
    )
    expect(declarationsOf('.hf-donut-chart-slice')).toMatch(/stroke: var\(--hf-colour-border-chart-slice\)/u)
    expect(declarationsOf('.hf-donut-chart-slice')).not.toMatch(/--hf-colour-background-/u)
  })

  it('gives each tone of a slice its colour, and the swatch of a table the colour of the slice', () => {
    expect(declarationsOf('.hf-donut-chart-slice-positive')).toMatch(/--hf-colour-outcome-win/u)
    expect(declarationsOf('.hf-donut-chart-slice-neutral')).toMatch(/--hf-colour-outcome-draw/u)
    expect(declarationsOf('.hf-donut-chart-slice-negative')).toMatch(/--hf-colour-outcome-loss/u)
    expect(declarationsOf('.hf-donut-chart-swatch')).toMatch(
      /background-color: color-mix\(\s*in srgb,\s*var\(--hf-colour-text-default\) var\(--hf-donut-deepen, 0%\),\s*color-mix\(in srgb, var\(--hf-donut-colour\) max\(var\(--hf-donut-strength\), var\(--hf-donut-floor, 0%\)\), transparent\)\s*\)/u,
    )
  })

  it('gives a slice of a draw all of its grey in light, and keeps the steps between them in dark', () => {
    expect(declarationsOf('.hf-donut-chart-slice-neutral')).toMatch(
      /--hf-donut-floor: var\(--hf-chart-draw-strength, 100%\)/u,
    )
  })

  it('makes a small chart narrower than the other, with a smaller text in the hole', () => {
    expect(declarationsOf('.hf-donut-chart-small')).toMatch(
      /max-inline-size: calc\(var\(--hf-donut-small-size, 7\) \* 1rem\)/u,
    )
    // The title and the values take size, colour and weight from the Meta style.
    expect(declarationsOf('.hf-donut-chart-small .hf-donut-chart-title')).not.toMatch(/color|font-size|font-weight/u)
    expect(declarationsOf('.hf-donut-chart-small .hf-donut-chart-total')).toMatch(
      /font-size: var\(--hf-body-font-size\);\s*font-weight: var\(--hf-name-font-weight\)/u,
    )
  })

  it('puts each chart of a pair in the middle of a column as wide as the chart, so the columns relate as the charts', () => {
    // The widths are written once, as properties of the group, for the rings and the columns.
    const group = declarationsOf('.hf-donut-chart-group')
    const widths = {
      bare: /--hf-donut-bare-size: (\d+);/u.exec(group)?.[1],
      small: /--hf-donut-small-size: (\d+);/u.exec(group)?.[1],
    }

    expect(widths).toEqual({ bare: '12', small: '7' })
    expect(declarationsOf('.hf-donut-chart-bare')).toMatch(
      /max-inline-size: calc\(var\(--hf-donut-bare-size, 12\) \* 1rem\)/u,
    )

    // A small chart is also bare, so its width has to come later in the file to win.
    expect(css.indexOf('.hf-donut-chart-small {')).toBeGreaterThan(css.indexOf('.hf-donut-chart-bare {'))

    const pair = declarationsOf('.hf-donut-chart-group:has(.hf-donut-chart-small)')

    // The first column is its share of the width without the gap, the second takes the rest.
    expect(pair).toMatch(
      /grid-template-columns:\s*minmax\(\s*0,\s*calc\(\s*\(100% - var\(--hf-space-m\)\) \* var\(--hf-donut-bare-size\) \/\s*\(var\(--hf-donut-bare-size\) \+ var\(--hf-donut-small-size\)\)\s*\)\s*\)\s*minmax\(0, 1fr\)/u,
    )
    // Not a fixed size for one column: that leaves the small chart no room beside it.
    expect(pair).not.toMatch(/\d+rem/u)
    // Each chart takes the margins on both sides, so it is in the middle of its column.
    expect(declarationsOf('.hf-donut-chart')).toMatch(/margin-inline: auto/u)
  })

  it('puts the small chart beside a ring with values only where both have the width they need', () => {
    expect(css).toMatch(
      /:has\(> \.hf-donut-chart:not\(\.hf-donut-chart-bare\)\) \{\s*display: flex;\s*flex-wrap: wrap;\s*> \.hf-donut-chart \{\s*flex: 15 1 12rem;\s*\}\s*> \.hf-donut-chart-small \{\s*flex: 7 1 5\.5rem;\s*\}/u,
    )
  })

  it('has no animation or transition, so nothing moves', () => {
    expect(css).not.toMatch(/animation|transition|@keyframes/u)
  })

  it('gives the slices one colour with an outline in forced colours, and keeps the track and lines visible', () => {
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.hf-donut-chart-slice \{\s*fill: CanvasText;\s*stroke: Canvas/u,
    )
  })

  it('puts the charts side by side only as far as they fit, by the width of their place and not the screen', () => {
    expect(declarationsOf('.hf-donut-chart-group')).toMatch(
      /grid-template-columns: repeat\(auto-fit, minmax\(min\(\d+rem, 100%\), 1fr\)\)/u,
    )
    expect(css).not.toMatch(/@media \((?:min|max)-width/u)
  })

  it('hides the values of a narrow ring and shows them from the width their class names', () => {
    expect(css).toMatch(
      /\.hf-donut-chart-values-none \{\s*\.hf-donut-chart-label,\s*\.hf-donut-chart-leader \{\s*display: none/u,
    )

    for (const [name, width] of [
      ['short', '6.5'],
      ['medium', '9.5'],
      ['long', '16'],
    ] as const) {
      expect(css).toMatch(
        new RegExp(
          `@container \\(inline-size >= ${width.replace('.', '\\.')}rem\\) \\{\\s*\\.hf-donut-chart-values-${name} \\{[^@]*display: revert`,
          'u',
        ),
      )
    }
  })

  it('puts the total in the hole, or under the ring where the hole is too narrow for it', () => {
    const total = declarationsOf('.hf-donut-chart-total')

    expect(total).toMatch(
      /--hf-donut-total-over: calc\(\(var\(--hf-donut-total-across\) - var\(--hf-donut-hole\)\) \* 1000\)/u,
    )
    expect(total).toMatch(/translate: 0 clamp\(-50%, -50% \+ var\(--hf-donut-total-over\), 0%\)/u)
    expect(total).not.toMatch(/position: absolute/u)
  })

  it('sizes the texts in rem, so they follow the size of the text of the page and not the size of the drawing', () => {
    expect(declarationsOf('.hf-donut-chart-total')).toMatch(/font-size: var\(--hf-figure-large-font-size\)/u)
    expect(typography).toMatch(/--hf-figure-large-font-size: [\d.]+rem;/u)
  })

  it('keeps a group side by side in two equal columns at every width', () => {
    expect(declarationsOf('.hf-donut-chart-group-side-by-side')).toMatch(
      /grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/u,
    )
  })

  it('sizes the ring of a scaled group by its own scale and puts the titles and the centres on one line', () => {
    expect(declarationsOf('.hf-donut-chart-group-scaled > .hf-donut-chart')).toMatch(
      /grid-row: span 2;\s*grid-template-rows: subgrid/u,
    )
    expect(declarationsOf('.hf-donut-chart-group-scaled > .hf-donut-chart > .hf-donut-chart-title')).toMatch(
      /grid-row: 1/u,
    )

    const plot = declarationsOf('.hf-donut-chart-group-scaled > .hf-donut-chart > .hf-donut-chart-plot')

    expect(plot).toMatch(/grid-row: 2/u)
    expect(plot).toMatch(/inline-size: calc\(var\(--hf-donut-scale, 1\) \* 100%\)/u)
    expect(plot).toMatch(/place-self: center/u)
    // The columns are those of any group: the scale changes the ring, not the column.
    expect(css).not.toMatch(/\.hf-donut-chart-group-scaled \{[^}]*grid-template-columns/u)
  })

  it('puts a chart beside its tables while both fit, the tables asking the width of three rows', () => {
    const wrapper = declarationsOf('.hf-donut-chart-with-tables')

    expect(wrapper).toMatch(/display: flex;\s*flex-wrap: wrap;/u)
    expect(css).toMatch(/> \.hf-donut-chart \{\s*flex: 1 1 12rem;/u)
    expect(css).toMatch(/> \.hf-donut-chart-bare \{\s*flex-basis: 9rem;/u)
    // A column of the group of tables is as wide as a row (see data-table.css). The tables
    // beside a ring have a marker, so the donut adds room for it to the sum.
    expect(css).toMatch(
      /flex: 999 1 calc\(\(var\(--hf-data-table-group-row, 8\) \* 1ch \+ 2\.125rem\) \* 3 \+ 2 \* var\(--hf-space-m\)\);/u,
    )
  })

  it('puts a group of two rings beside one table in a block, the group asking the width of two columns', () => {
    // Two columns of the grid of a group, of 10rem each, and the gap between them.
    expect(declarationsOf('.hf-donut-chart-group')).toMatch(/minmax\(min\(10rem, 100%\), 1fr\)/u)
    expect(css).toMatch(
      /> \.hf-donut-chart-group \{\s*flex: 2 1 calc\(20rem \+ var\(--hf-space-m\)\);\s*min-inline-size: 0;/u,
    )
    expect(css).toMatch(/> \.hf-donut-chart-table \{\s*flex: 1 1 10rem;\s*min-inline-size: 0;/u)
  })
})

describe('donut-chart.css on paper', () => {
  const paper = css.slice(css.indexOf('@layer hf.print'))

  it('puts the total in the cell of its ring, without container units', () => {
    expect(paper).toMatch(/\.hf-donut-chart-plot > \* \{\s*grid-area: 1 \/ 1;\s*\}/u)
    expect(paper).toMatch(
      /\.hf-donut-chart \.hf-donut-chart-total \{\s*align-self: center;\s*margin-block-start: 0;\s*max-inline-size: 100%;\s*translate: none;\s*\}/u,
    )
    expect(paper).not.toContain('cqi')
  })

  it('makes a donut with tables a block, so the next card stays under it', () => {
    expect(paper).toMatch(/\.hf-donut-chart-with-tables \{\s*display: block;/u)
  })
})

describe('donut-chart.css on paper in Firefox', () => {
  const start = css.indexOf('@layer hf.print')
  const screen = css.slice(0, start)
  const paper = css.slice(css.indexOf('@supports (-moz-appearance: none)'))
  const widths = [...screen.matchAll(/@container \(inline-size >= ([\d.]+)rem\) \{\s*\.hf-donut-chart-values-(\w+)/gu)]

  it('has the values of a ring in the layout from the start', () => {
    expect(paper).toMatch(
      /^@supports \(-moz-appearance: none\) \{\s*\.hf-donut-chart-values-short,\s*\.hf-donut-chart-values-medium,\s*\.hf-donut-chart-values-long \{\s*\.hf-donut-chart-label,\s*\.hf-donut-chart-leader \{\s*display: revert;/u,
    )
  })

  it('hides them on a ring below the width from which the screen shows them, by not painting them', () => {
    expect(widths.map((match) => match[2])).toEqual(['short', 'medium', 'long'])

    for (const [, width, name] of widths) {
      expect(paper).toMatch(
        new RegExp(
          `@container \\(inline-size < ${width!.replace('.', '\\.')}rem\\) \\{\\s*\\.hf-donut-chart-values-${name} \\{\\s*\\.hf-donut-chart-label,\\s*\\.hf-donut-chart-leader \\{\\s*visibility: hidden;`,
          'u',
        ),
      )
    }
  })
})

describe('the donut chart and what stands with it on the strong surface', () => {
  // The card Doelpunten per kwartier is strong: two rings, its text and links, and the button
  // for an image.
  it.each(['light', 'dark'] as const)('keeps its contrast in %s', (theme) => {
    const background = role('background-surface-strong')[theme]

    for (const tone of ['positive', 'negative'] as const) {
      const weakest = strengthsOf([tone, tone])[0]!.strength / 100
      const fill = mixOn(role(tone === 'positive' ? 'outcome-win' : 'outcome-loss')[theme], background, weakest)

      expect(contrast(fill, background), `the weakest ${tone} slice`).toBeGreaterThanOrEqual(3)
    }

    for (const text of ['text-default', 'text-heading', 'text-secondary', 'text-link', 'text-link-visited']) {
      expect(contrast(role(text)[theme], background), text).toBeGreaterThanOrEqual(4.5)
    }

    expect(contrast(role('marker-graphic')[theme], background), 'the image button').toBeGreaterThanOrEqual(3)
  })
})
