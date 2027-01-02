import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, mixOn, role } from '../../tokens/colourRoles'
import { barChartSliceSteps } from './slices'

const css = readFileSync(join(import.meta.dirname, 'bar-chart.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

/** The declarations of the first rule with this selector. */
function declarationsOf(selector: string) {
  const start = css.indexOf(`${selector} {`)

  return start === -1 ? '' : css.slice(start, css.indexOf('}', start))
}

/** The container queries that have rules for the names, with their width and their rules. */
function* namesBlocks() {
  for (const match of css.matchAll(/@container hf-bar-chart \(inline-size >= ([\d.]+)rem\) \{([\s\S]*?\n {2})\}/gu)) {
    if (match[2]!.includes('.hf-bar-chart-name')) {
      yield { body: match[2]!, rem: Number(match[1]) }
    }
  }
}

describe('bar-chart.css', () => {
  it('colours the bars with a part of the colour of their tone, from the tokens and not the scales', () => {
    expect(declarationsOf('.hf-bar-chart-bar')).toMatch(
      /background-color: color-mix\(in srgb, var\(--hf-chart-colour\) var\(--hf-chart-strength\), transparent\)/u,
    )
    expect(css).not.toMatch(/--hf-colour-(?:blue|red|green|grey|steel|sand)-\d/u)
    expect(css).not.toMatch(/#[\da-f]{3,8}\b|rgb\(|hsl\(/iu)
  })

  it('makes a bar as high as its share, a stub of 0.25rem, and rounds only the end', () => {
    expect(declarationsOf('.hf-bar-chart-bar')).toMatch(/block-size: calc\(var\(--hf-bar-chart-share\) \* 1%\)/u)
    expect(declarationsOf('.hf-bar-chart-bar')).toMatch(/border-start-end-radius: var\(--hf-radius-bar\)/u)
    expect(declarationsOf('.hf-bar-chart-bar')).toMatch(/border-start-start-radius: var\(--hf-radius-bar\)/u)
    expect(declarationsOf('.hf-bar-chart-bar')).not.toMatch(/border-end-/u)
    expect(declarationsOf('.hf-bar-chart-stub')).toMatch(/block-size: 0\.25rem/u)
  })

  it('hatches a bar with stripes of the colour of the bar and the face of the card between them, in a whole edge', () => {
    const hatched = declarationsOf('.hf-bar-chart-bar-hatched')

    // The same colour as a plain bar, so the stripes reach the same 3:1 on the card.
    expect(hatched).toMatch(
      /--hf-bar-chart-hatch: color-mix\(in srgb, var\(--hf-chart-colour\) var\(--hf-chart-strength\), transparent\)/u,
    )
    expect(hatched).toMatch(/background-color: transparent/u)
    expect(hatched).toMatch(
      /background-image: repeating-linear-gradient\(\s*45deg,\s*var\(--hf-bar-chart-hatch\) 0 2px,\s*transparent 2px 4px\s*\)/u,
    )
    expect(hatched).toMatch(/border: 1px solid var\(--hf-bar-chart-hatch\)/u)
    // It keeps the height of a plain bar: the edge is inside it, and the height is not set.
    expect(hatched).toMatch(/box-sizing: border-box/u)
    expect(hatched).not.toMatch(/block-size|inline-size|height|width/u)
  })

  it('shows the stripes and the edge of a hatched bar in a system colour in forced colours', () => {
    expect(css).toMatch(
      /@media \(forced-colors: active\)[\s\S]*\.hf-bar-chart-bar-hatched \{\s*--hf-bar-chart-hatch: CanvasText;\s*background-color: transparent/u,
    )
  })

  it('gives every place its room as padding and not as a gap, so the middle of place i is (i + 0.5) / places', () => {
    expect(declarationsOf('.hf-bar-chart-bars')).toMatch(
      /grid-template-columns: repeat\(var\(--hf-bar-chart-slots\), minmax\(0, 1fr\)\)/u,
    )
    expect(declarationsOf('.hf-bar-chart-bars')).not.toMatch(/\bgap\b/u)
    expect(declarationsOf('.hf-bar-chart-slot')).toMatch(/padding-inline: 1px/u)
  })

  it('draws the ground in the graphic line of the card and the guides in its line, as outside a card', () => {
    expect(declarationsOf('.hf-bar-chart-plot')).toMatch(
      /border-block-end: [\d.]+rem solid var\(--hf-card-line-graphic, var\(--hf-colour-marker-graphic\)\)/u,
    )
    expect(declarationsOf('.hf-bar-chart-guide')).toMatch(/var\(--hf-card-line, var\(--hf-colour-border-default\)\)/u)
  })

  it('draws a divider as a dashed line in the graphic line colour, which has 3:1 in light and dark', () => {
    expect(declarationsOf('.hf-bar-chart-divider')).toMatch(
      /border-inline-start: 2px dashed var\(--hf-card-line-graphic, var\(--hf-colour-marker-graphic\)\)/u,
    )
  })

  it('keeps the stroke of the line at 2 pixels and its edge at 5, whatever the stretch of the drawing', () => {
    expect(declarationsOf('.hf-bar-chart')).toMatch(/--hf-bar-chart-line: 2px/u)
    expect(declarationsOf('.hf-bar-chart')).toMatch(/--hf-bar-chart-edge: 5px/u)
    expect(declarationsOf('.hf-bar-chart-trend-line,\n  .hf-bar-chart-trend-edge')).toMatch(
      /vector-effect: non-scaling-stroke/u,
    )
    expect(declarationsOf('.hf-bar-chart-trend-line')).toMatch(/stroke: var\(--hf-colour-chart-line\)/u)
    expect(css).toMatch(/\.hf-bar-chart-trend-edge \{\s*stroke: var\(--hf-colour-chart-line-edge\)/u)
  })

  it('draws the stretch that is apart dotted, in its own colour', () => {
    expect(declarationsOf('.hf-bar-chart-trend-apart')).toMatch(/stroke: var\(--hf-colour-chart-line-apart\)/u)
    expect(declarationsOf('.hf-bar-chart-trend-apart')).toMatch(/stroke-dasharray: 0\.1 6/u)
  })

  it('puts a dot of 10 pixels with a ring of 2 on the end of the line, in the colours of the line and the edge', () => {
    expect(declarationsOf('.hf-bar-chart-trend-dot')).toMatch(/background-color: var\(--hf-colour-chart-line\)/u)
    expect(declarationsOf('.hf-bar-chart-trend-dot')).toMatch(/border: 2px solid var\(--hf-colour-chart-line-edge\)/u)
    expect(declarationsOf('.hf-bar-chart-trend-dot')).toMatch(/inline-size: 0\.625rem/u)
  })

  it('follows the width of the place it sits in, with a container query and not the width of the screen', () => {
    expect(declarationsOf('.hf-bar-chart')).toMatch(/container-type: inline-size/u)
    expect(css).toMatch(/@container hf-bar-chart \(inline-size >= [\d.]+rem\)/u)
    expect(css).not.toMatch(/@media \((?:min|max)-width/u)
  })

  it('is 4rem high, with the numbers at the side only when there is room', () => {
    expect(declarationsOf('.hf-bar-chart')).toMatch(/--hf-bar-chart-height: 4rem/u)
    expect(declarationsOf('.hf-bar-chart-scale')).toMatch(/display: none/u)
    expect(css).not.toMatch(/--hf-bar-chart-height: 6rem|4\.5rem/u)
    expect(css).toMatch(/@container[^{]*\{[\s\S]*\.hf-bar-chart-scale \{[^}]*display: grid/u)
    expect(css).toMatch(/@container[^{]*\{[\s\S]*\.hf-bar-chart-number-from-24,[^{]*\{[^}]*display: block/u)
  })

  it('makes the column of the numbers at the side as wide as the widest, and at least 1.25rem', () => {
    expect(css).toMatch(/grid-template-columns: minmax\(1\.25rem, max-content\) minmax\(0, 1fr\)/u)
    // The numbers share one cell and keep their own width, so the column can take it.
    const number = css.slice(css.lastIndexOf('.hf-bar-chart-scale-number {'))

    expect(number.slice(0, number.indexOf('}'))).toMatch(/grid-area: 1 \/ 1;[\s\S]*position: relative;/u)
    expect(number.slice(0, number.indexOf('}'))).toMatch(/white-space: nowrap;/u)
  })

  it('hides an optional number until the chart has the width its class names', () => {
    for (const width of [12, 18, 24, 26]) {
      expect(css).toMatch(new RegExp(`\\.hf-bar-chart-number-from-${width}[,\\s][^{}]*\\{\\s*display: none`, 'u'))
      expect(css).toMatch(
        new RegExp(
          `@container hf-bar-chart \\(inline-size >= ${width}rem\\) \\{[\\s\\S]*?\\.hf-bar-chart-number-from-${width}[^{}]*\\{\\s*display: block`,
          'u',
        ),
      )
    }
  })

  it('keeps the first and last optional number near their end of the plot, with the stroke in place', () => {
    // Each reaches 1.35em past its stroke at most, and the stroke moves back by as much.
    expect(declarationsOf('.hf-bar-chart-number-first')).toMatch(/transform: translateX\(max\(-50%, -1\.35em\)\)/u)
    expect(declarationsOf('.hf-bar-chart-number-first::before')).toMatch(/inset-inline-start: min\(50%, 1\.35em\)/u)
    expect(declarationsOf('.hf-bar-chart-number-last')).toMatch(/transform: translateX\(min\(-50%, 1\.35em - 100%\)\)/u)
    expect(declarationsOf('.hf-bar-chart-number-last::before')).toMatch(
      /inset-inline-start: max\(50%, 100% - 1\.35em\)/u,
    )
  })

  it('puts a stroke above every number, in the colour of its text, so it is as visible in light and dark', () => {
    const stroke = declarationsOf('.hf-bar-chart-number::before')

    expect(stroke).toMatch(/content: ''/u)
    expect(stroke).toMatch(/background-color: currentcolor/u)
    expect(stroke).toMatch(/block-size: 0\.25rem/u)
    expect(stroke).toMatch(/inline-size: 1px/u)
    expect(stroke).toMatch(/inset-inline-start: 50%/u)
  })

  it('keeps the stroke above the text, in room the row of numbers has for it', () => {
    expect(declarationsOf('.hf-bar-chart-numbers')).toMatch(/block-size: 1\.5rem/u)
    expect(declarationsOf('.hf-bar-chart-number')).toMatch(/padding-block-start: var\(--hf-space-xs\)/u)
  })

  it('starts the first number after a stretch under the ground at its stroke', () => {
    expect(declarationsOf('.hf-bar-chart-number-start')).toMatch(/transform: none/u)
    expect(declarationsOf('.hf-bar-chart-number-start::before')).toMatch(/inset-inline-start: 0/u)
  })

  it('takes the layer for the pointer as far under the ground as the line goes', () => {
    expect(declarationsOf('.hf-bar-chart-pointer')).toMatch(
      /inset-block-end: calc\(var\(--hf-bar-chart-under, 0\) \* -1%\)/u,
    )
  })

  it('puts the layer for the pointer above the row of numbers, within the chart', () => {
    // The row of numbers comes later in the page, so without this it covers the layer where the
    // line goes under the ground.
    expect(declarationsOf('.hf-bar-chart-pointer')).toMatch(/z-index: 1;/u)
    expect(declarationsOf('.hf-bar-chart-frame')).toMatch(/isolation: isolate;/u)
  })

  it('shows the strokes in a system colour in forced colours, where a background colour is replaced', () => {
    expect(css).toMatch(
      /@media \(forced-colors: active\)[\s\S]*\.hf-bar-chart-number::before \{\s*background-color: CanvasText/u,
    )
  })

  it('shows the bars and the line in a system colour in forced colours, and the edge in the colour of the page', () => {
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.hf-bar-chart-bar,\s*\.hf-bar-chart-swatch \{\s*background-color: CanvasText/u,
    )
    expect(css).toMatch(/\.hf-bar-chart-trend-line \{\s*stroke: CanvasText/u)
    expect(css).toMatch(/\.hf-bar-chart-trend-edge \{\s*stroke: Canvas/u)
  })

  it('puts a pair of bars side by side in the middle of its place, 2px apart, each at most 1.875rem wide', () => {
    const pair = declarationsOf('.hf-bar-chart-slot-pair')

    expect(pair).toMatch(/column-gap: 2px/u)
    expect(pair).toMatch(/grid-template-columns: repeat\(2, minmax\(0, 1\.875rem\)\)/u)
    expect(pair).toMatch(/justify-content: center/u)
    expect(pair).toMatch(/padding-inline: 5px/u)
    expect(declarationsOf('.hf-bar-chart-bar-second')).toMatch(/grid-column: 2/u)
  })

  it('writes the value above a bar of a pair in 0.65em of the text round it, centred on the bar and on one line', () => {
    const label = declarationsOf('.hf-bar-chart-slot-pair .hf-bar-chart-bar-label')

    expect(label).toMatch(/font-size: 0\.65em/u)
    expect(label).toMatch(/inset-inline: -0\.5rem/u)
    expect(label).toMatch(/white-space: nowrap/u)
  })

  it('shows the long text of a place from the width at which the numbers at the side show, and the short before', () => {
    expect(css).toMatch(/\.hf-bar-chart-text-long,[^{}]*\{\s*display: none/u)
    expect(css).toMatch(
      /@container hf-bar-chart \(inline-size >= 24rem\) \{[\s\S]*?\.hf-bar-chart-text-short \{\s*display: none[\s\S]*?\.hf-bar-chart-text-long \{\s*display: inline/u,
    )
  })

  it('colours the swatch as a bar, from the tone and not the scales', () => {
    expect(declarationsOf('.hf-bar-chart-swatch')).toMatch(
      /background-color: color-mix\(in srgb, var\(--hf-chart-colour\) var\(--hf-chart-strength\), transparent\)/u,
    )
  })

  it('puts the table beside the chart, and the sentence under both, where the place has room for them', () => {
    expect(declarationsOf('.hf-bar-chart-with-table')).toMatch(/container-type: inline-size/u)
    // The grid is inside the container, which a container query cannot style.
    expect(declarationsOf('.hf-bar-chart-with-table-body')).toMatch(/display: grid/u)
    expect(css).toMatch(
      /@container hf-bar-chart-with-table \(inline-size >= 40rem\) \{\s*\.hf-bar-chart-with-table-body \{[\s\S]*?grid-template-columns: minmax\(0, 26rem\) minmax\(0, 1fr\)/u,
    )
    expect(css).toMatch(/> :nth-child\(3\) \{\s*grid-column: 1 \/ -1;\s*grid-row: 3/u)
    expect(css).toMatch(/> :nth-child\(4\) \{\s*grid-column: 2;\s*grid-row: 1 \/ span 2/u)
  })

  it('tints the slices from the tokens, two blues in turn and sand for a slice apart', () => {
    expect(declarationsOf('.hf-bar-chart-slice')).toMatch(
      /background-color: var\(--hf-colour-background-chart-slice\)/u,
    )
    expect(declarationsOf('.hf-bar-chart-slice-odd')).toMatch(
      /background-color: var\(--hf-colour-background-chart-slice-alternate\)/u,
    )
    expect(declarationsOf('.hf-bar-chart-slice-apart')).toMatch(
      /background-color: var\(--hf-colour-background-chart-slice-apart\)/u,
    )
  })

  it('draws the slices from the name zone to the ground, with a hairline of 1px at the start of all but the first', () => {
    expect(declarationsOf('.hf-bar-chart-slices')).toMatch(/inset-block: calc\(var\(--hf-bar-chart-zone\) \* -1\) 0/u)
    expect(declarationsOf('.hf-bar-chart-slice')).toMatch(/inset-block: 0/u)
    expect(declarationsOf('.hf-bar-chart-slice')).not.toMatch(/min-inline-size/u)

    const hairline = declarationsOf('.hf-bar-chart-slice:not(.hf-bar-chart-slice-first)::before')

    expect(hairline).toMatch(/inline-size: 1px/u)
    expect(hairline).toMatch(/background-color: var\(--hf-card-line-graphic, var\(--hf-colour-marker-graphic\)\)/u)
    expect(css).not.toMatch(/dashed[^;]*slice|slice[^}]*dashed/u)
  })

  it('writes a name in the regular weight, in the heading colour, with an edge of the colour of the card', () => {
    const name = declarationsOf('.hf-bar-chart-name')

    expect(name).toMatch(/font-weight: var\(--hf-body-font-weight\)/u)
    expect(name).toMatch(/color: var\(--hf-colour-text-heading\)/u)
    expect(name).toMatch(/--hf-bar-chart-edge-colour: var\(--hf-colour-chart-line-edge\)/u)
    expect(name).toMatch(/text-shadow: var\(--hf-bar-chart-name-edge\)/u)
    // A stroke round the text is read by a contrast check as the colour of the text.
    expect(name).not.toMatch(/text-stroke/u)
    expect(name).toMatch(/white-space: nowrap/u)
    expect(declarationsOf('.hf-bar-chart-name-apart')).toMatch(/font-style: italic/u)
  })

  it('gives the name zone the rows and the name size of the steps of barChartSliceSteps, at the widths of the steps', () => {
    const [first, ...others] = Object.values(barChartSliceSteps)
    // The size is in em of the text of the card, 16px.
    const em = (px: number) => `${Math.round((px / 16) * 10000) / 10000}em`

    // The default is the narrowest step.
    expect(css).toMatch(
      new RegExp(
        `\\.hf-bar-chart-frame \\{\\s*--hf-bar-chart-name-pitch: [^;]*;\\s*--hf-bar-chart-name-rows: ${first!.rows};`,
        'u',
      ),
    )
    expect(declarationsOf('.hf-bar-chart-name')).toContain(`font-size: ${em(first!.sizePx)}`)

    const blocks = [...namesBlocks()]
    let { rows, sizePx } = first! as { rows: number; sizePx: number }

    expect(blocks.map(({ rem }) => rem)).toEqual(others.map(({ fromRem }) => fromRem))

    for (const [index, step] of others.entries()) {
      // What the rules for the names at this width set, or else what the width before had.
      const { body } = blocks[index]!
      const size = body.match(/font-size: ([\d.]+)em/u)?.[1]

      sizePx = size === undefined ? sizePx : Number(size) * 16
      rows = Number(body.match(/--hf-bar-chart-name-rows: (\d+)/u)?.[1] ?? rows)
      expect([step.fromRem, rows, sizePx]).toEqual([step.fromRem, step.rows, step.sizePx])
    }
  })

  it('has room for the name zone above the plot, rows high, with 0.875rem between the last row and the plot', () => {
    expect(css).toMatch(
      /--hf-bar-chart-zone: calc\(var\(--hf-bar-chart-name-rows\) \* var\(--hf-bar-chart-name-pitch\) \+ 0\.875rem\)/u,
    )
    expect(declarationsOf('.hf-bar-chart-sliced .hf-bar-chart-frame')).toMatch(
      /padding-block-start: var\(--hf-bar-chart-zone\)/u,
    )
  })

  it('takes the row of the step, and leaves a name out or ends it at the edge in the step where the page says so', () => {
    const steps = Object.keys(barChartSliceSteps)

    expect(declarationsOf('.hf-bar-chart-name')).toMatch(/--hf-bar-chart-row: var\(--hf-bar-chart-row-from0\)/u)
    expect(declarationsOf('.hf-bar-chart-name-off-from0')).toMatch(/display: none/u)
    expect(declarationsOf('.hf-bar-chart-name-end-from0')).toMatch(/inset-inline: auto 0/u)

    const blocks = [...namesBlocks()]

    expect(blocks.map(({ rem }) => `from${rem}`)).toEqual(steps.slice(1))

    for (const [index, { body }] of blocks.entries()) {
      const step = steps[index + 1]!
      const before = steps[index]!

      expect(body).toMatch(new RegExp(`--hf-bar-chart-row: var\\(--hf-bar-chart-row-${step}\\)`, 'u'))
      // It shows again what the step before left out, and leaves out its own names.
      expect(body).toMatch(new RegExp(`\\.hf-bar-chart-name-off-${before} \\{\\s*display: block`, 'u'))
      expect(body).toMatch(new RegExp(`\\.hf-bar-chart-name-off-${step} \\{\\s*display: none`, 'u'))
      expect(body).toMatch(new RegExp(`\\.hf-bar-chart-name-end-${step} \\{\\s*inset-inline: auto 0`, 'u'))
    }
  })

  it('shows the slices and the names in system colours in forced colours', () => {
    expect(css).toMatch(/@media \(forced-colors: active\)[\s\S]*\.hf-bar-chart-slice \{\s*background-color: Canvas/u)
    expect(css).toMatch(/\.hf-bar-chart-slice::before \{\s*background-color: GrayText/u)
    expect(css).toMatch(/\.hf-bar-chart-name \{\s*color: CanvasText/u)
  })

  it('has no animation, no transition and no hover or focus rule, so nothing moves and nothing is clicked', () => {
    expect(css).not.toMatch(/animation|transition|@keyframes|:hover|:focus/u)
  })
})

/** A query on the width of the chart, with its sign, its width and its rules. */
const widthQuery = /\n( *)@container hf-bar-chart \(inline-size (>=|<) ([\d.]+)rem\) \{([\s\S]*?)\n\1\}/gu

describe('bar-chart.css on paper in Firefox', () => {
  const start = css.indexOf('@layer hf.print')
  const screen = css.slice(0, start)
  const paper = css.slice(start)

  /** The bodies of the queries on the width of the chart, with their sign and width. */
  const queries = (part: string) =>
    [...part.matchAll(widthQuery)].map(([, , sign, rem, body]) => ({ body: body!, rem: Number(rem), sign: sign! }))

  /** The selectors and declarations of the rules in a part that hold no other rule. */
  const rules = (part: string) =>
    [...part.matchAll(/([^{};]+)\{([^{}]*)\}/gu)].flatMap((match) =>
      match[1]!.split(',').map((selector) => ({
        declarations: match[2]!.split(';').flatMap((declaration) => declaration.trim() || []),
        selector: selector.trim().replaceAll(/\s+/gu, ' '),
      })),
    )

  const paperRules = rules(paper.replaceAll(/@container[^{]+\{[\s\S]*?\n {6}\}/gu, ''))
  const onPaper = (selector: string) => paperRules.filter((rule) => rule.selector === selector)

  /** A number or a text above a bar that a query of the screen shows from a width. */
  const shownFrom = queries(screen).flatMap(({ body, rem }) =>
    rules(body)
      .filter((rule) => /(?:number|labels)-from-\d/u.test(rule.selector))
      .map((rule) => ({ rem, selector: rule.selector })),
  )

  it('is for Firefox alone, so the paper of the other browsers stays as their queries make it', () => {
    expect(paper).toMatch(/^@layer hf\.print \{\s*@media print \{\s*@supports \(-moz-appearance: none\) \{/u)
    expect(paper.match(/@supports/gu)).toHaveLength(1)
  })

  it('has every number and text above a bar in the layout from the start', () => {
    expect(shownFrom.length).toBeGreaterThan(0)

    for (const { selector } of shownFrom) {
      expect(onPaper(selector).flatMap((rule) => rule.declarations)).toContain('display: block')
    }
  })

  it('hides each of them below the width from which the screen shows it, and only by not painting it', () => {
    const hidden = queries(paper)

    expect(hidden.map(({ sign }) => sign)).not.toContain('>=')

    for (const { rem, selector } of shownFrom) {
      const inQuery = hidden
        .filter((query) => query.rem === rem)
        .flatMap((query) => rules(query.body))
        .filter((rule) => rule.selector === selector)

      expect(inQuery.flatMap((rule) => rule.declarations)).toEqual(['visibility: hidden'])
    }
  })

  it('does not paint the names of the slices on a chart too narrow for their rows', () => {
    const names = queries(paper).filter((query) =>
      rules(query.body).some((rule) => rule.selector === '.hf-bar-chart-name'),
    )

    expect(names.map(({ rem, sign }) => `${sign} ${rem}rem`)).toEqual(['< 32rem'])
  })

  it('takes the rest of the layout from a chart of 32rem, which a card on A4 upright is', () => {
    const wide = queries(screen)
      .filter(({ rem, sign }) => sign === '>=' && rem >= 24 && rem <= 32)
      .flatMap(({ body }) => rules(body))
      // The names of the slices have a test of their own, as each step undoes the one before.
      // The room round a bar has a test of its own, and the text above a pair stays narrow.
      .filter((rule) => !/(?:number|labels)-from-\d|bar-chart-(?:name-|slot)/u.test(rule.selector))

    expect(wide.length).toBeGreaterThan(0)

    for (const { declarations, selector } of wide) {
      expect(onPaper(selector).flatMap((rule) => rule.declarations)).toEqual(expect.arrayContaining(declarations))
    }

    // Else the rule for the frame takes the room of the names away from a chart with slices.
    expect(onPaper('.hf-bar-chart-sliced .hf-bar-chart-frame').flatMap((rule) => rule.declarations)).toEqual([
      'padding-block-start: var(--hf-bar-chart-zone)',
    ])
  })

  it('gives two bars of one place the same room on paper as on screen', () => {
    expect(onPaper('.hf-bar-chart-slot-pair')).toEqual([])
  })

  it('gives the names of the slices the rows of the step of 32rem', () => {
    const declarationsOnPaper = (selector: string) => onPaper(selector).flatMap((rule) => rule.declarations)

    expect(declarationsOnPaper('.hf-bar-chart-name')).toContain('--hf-bar-chart-row: var(--hf-bar-chart-row-from32)')

    const narrower = Object.values(barChartSliceSteps).filter(({ fromRem }) => fromRem < 32)

    for (const { fromRem } of narrower) {
      expect(declarationsOnPaper(`.hf-bar-chart-name-off-from${fromRem}`)).toEqual(['display: block'])
    }

    expect(declarationsOnPaper('.hf-bar-chart-name-off-from32')).toEqual(['display: none'])
    expect(declarationsOnPaper('.hf-bar-chart-name-end-from32')).toEqual(['inset-inline: auto 0'])
  })
})

describe('the bars for and against on the strong surface', () => {
  // The card Doelpunten per kwartier is strong. The strength of each tone is that of chart.css:
  // 70%, and 75% for a loss in dark.
  it.each([
    ['light', 'outcome-win', 0.7],
    ['light', 'outcome-loss', 0.7],
    ['dark', 'outcome-win', 0.7],
    ['dark', 'outcome-loss', 0.75],
  ] as const)('reach 3:1 in %s with %s', (theme, token, strength) => {
    const background = role('background-surface-strong')[theme]

    expect(contrast(mixOn(role(token)[theme], background, strength), background)).toBeGreaterThanOrEqual(3)
  })
})

describe('a chart of pairs', () => {
  it('has a ground line per place of 2px in the colour of the text, with no gap at the outer ends', () => {
    const line = declarationsOf('.hf-bar-chart-paired .hf-bar-chart-slot-pair::after')

    expect(line).toMatch(/border-block-start: 2px solid var\(--hf-colour-text-default\)/u)
    expect(line).toMatch(/inset-inline: 3px/u)
    expect(declarationsOf('.hf-bar-chart-paired .hf-bar-chart-slot-pair:first-child::after')).toMatch(
      /inset-inline-start: 0/u,
    )
    expect(declarationsOf('.hf-bar-chart-paired .hf-bar-chart-slot-pair:last-child::after')).toMatch(
      /inset-inline-end: 0/u,
    )
    expect(declarationsOf('.hf-bar-chart-paired .hf-bar-chart-plot')).toMatch(/border-block-end: 0/u)
  })

  it('has no stroke above the numbers of its places', () => {
    expect(declarationsOf('.hf-bar-chart-paired .hf-bar-chart-number::before')).toMatch(/content: none/u)
  })

  it('shows the letter under a bar at every width, in the weight of figures', () => {
    const letter = declarationsOf('.hf-bar-chart-bar-letter')

    expect(letter).toMatch(/font-weight: var\(--hf-figure-font-weight\)/u)
    expect(css).not.toMatch(/\.hf-bar-chart-bar-letter[^{}]*\{[^}]*(?:display: none|visibility)/u)
  })
})

describe('the numbers above tight pairs', () => {
  // Three digits next to each other on a phone of 320 pixels, with wider letter spacing
  // (WCAG 1.4.12), only fit in this size.
  it('are smaller on a narrow chart', () => {
    expect(css).toMatch(
      /@container hf-bar-chart \(inline-size < 17rem\)\s*\{\s*\.hf-bar-chart-tight \.hf-bar-chart-slot-pair \.hf-bar-chart-bar-label,\s*\.hf-bar-chart-tight \.hf-bar-chart-slot-pair \.hf-bar-chart-bar-letter\s*\{\s*font-size: 0\.575em;/u,
    )
  })
})
