import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { scoreSizes } from './score-bar'

const css = readFileSync(join(import.meta.dirname, 'match-score-bar.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('match-score-bar.css', () => {
  it('colours the pieces with the tokens of an outcome, in a calm part', () => {
    expect(css).toMatch(
      /color-mix\(\s*in srgb,\s*var\(--hf-match-score-bar-colour\) var\(--hf-match-score-bar-strength, 80%\),\s*transparent\s*\)/u,
    )
    expect(css).toMatch(/\.hf-match-score-bar-win \{\s*--hf-match-score-bar-colour: var\(--hf-colour-outcome-win\)/u)
    expect(css).toMatch(
      /\.hf-match-score-bar-draw \{\s*--hf-match-score-bar-colour: var\(--hf-colour-outcome-draw-fill\)/u,
    )
    expect(css).toMatch(/\.hf-match-score-bar-loss \{\s*--hf-match-score-bar-colour: var\(--hf-colour-outcome-loss\)/u)
  })

  it('gives the pieces of a draw the strength of the theme, so all of their grey in light', () => {
    expect(css).toMatch(/--hf-match-score-bar-strength: var\(--hf-chart-draw-strength, 100%\);/u)
  })

  it('parts the pieces with room and no border, so every corner keeps the radius of a bar', () => {
    const piece = /\.hf-match-score-bar-piece \{[^}]*?\}/u.exec(css)?.[0]

    expect(piece).toMatch(/inset-inline: calc\(var\(--hf-score-start\) \+ 2px\) calc\(100% - var\(--hf-score-end\)\);/u)
    expect(piece).toMatch(/border-radius: var\(--hf-radius-bar\);/u)
    expect(css).toMatch(/&:first-child \{\s*inset-inline-start: var\(--hf-score-start\);/u)
    expect(css).not.toMatch(/border-inline-start: 2px|background-clip/u)
  })

  it('keeps the pieces visible in forced colours with a system colour', () => {
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.hf-match-score-bar-piece \{\s*background-color: CanvasText/u,
    )
  })

  it('colours a square of the legend as its pieces, and has no legend in forced colours', () => {
    expect(css).toMatch(
      /\.hf-match-score-bar-swatch \{\s*background-color: color-mix\(\s*in srgb,\s*var\(--hf-match-score-bar-colour\) var\(--hf-match-score-bar-strength, 80%\),\s*transparent\s*\)/u,
    )
    expect(css).toMatch(/\.hf-match-score-bar-legend \{\s*display: none;/u)
  })

  it('has nothing that scrolls sideways, and no minimum width', () => {
    expect(css).not.toMatch(/overflow-x|scroll|min-inline-size|min-width/u)
  })
})

/** The queries on the width of a score: the width and the selectors with their declaration. */
const scoreQueries = (part: string) =>
  [
    ...part.matchAll(
      /@container hf-match-score-bar-score \(inline-size < ([\d.]+)rem\) \{\s*([^{}]+?) \{\s*([^{}]+?);\s*\}/gu,
    ),
  ].map(([, rem, selector, declaration]) => ({
    declaration,
    rem,
    selector: selector!.replaceAll(/\s+/gu, ' '),
  }))

describe('match-score-bar.css and score-bar.ts', () => {
  it('hides each size of score below its own limit, and a roomy one below its wider limit', () => {
    const limits = scoreQueries(css.slice(0, css.indexOf('@layer hf.print'))).map(({ rem, selector }) => [
      Number(rem),
      selector.includes('score-roomy'),
    ])

    expect(limits).toEqual(
      Object.values(scoreSizes).flatMap(({ limit, roomyLimit }) => [
        [limit, false],
        [roomyLimit, true],
      ]),
    )
  })
})

describe('match-score-bar.css on paper in Firefox', () => {
  const start = css.indexOf('@layer hf.print')
  const screen = css.slice(0, start)
  const paper = css.slice(start)

  /** The queries on the row of the marks that change a minute: sign, width and selector. */
  const queries = (part: string) =>
    [
      ...part.matchAll(
        /@container hf-match-score-bar-ticks \(inline-size (>=|<) ([\d.]+)rem\) \{\s*([^{}]+?) \{\s*([^{}]+?);\s*\}/gu,
      ),
    ].map(([, sign, rem, selector, declaration]) => ({ declaration, rem, selector, sign }))

  it('is for Firefox alone, with every minute in the layout from the start', () => {
    expect(paper).toMatch(
      /^@layer hf\.print \{\s*@media print \{\s*@supports \(-moz-appearance: none\) \{\s*\.hf-match-score-bar-score \.hf-match-score-bar-score-text,\s*\.hf-match-score-bar-tick \.hf-match-score-bar-minute \{\s*display: inline;/u,
    )
  })

  it('hides a score on the same widths as the screen, by not painting it', () => {
    const onScreen = scoreQueries(screen)

    expect(onScreen.map(({ rem }) => rem)).toEqual(['1.6', '1.8', '2.15', '2.35', '2.7', '2.9'])
    expect(scoreQueries(paper)).toEqual(onScreen.map((query) => ({ ...query, declaration: 'visibility: hidden' })))
  })

  it('hides a minute on the same widths as the screen, by not painting it', () => {
    const onScreen = queries(screen)

    expect(onScreen).toHaveLength(5)
    // The screen shows from a width, or leaves out below one: on paper both hide below it.
    expect(queries(paper)).toEqual(
      onScreen.map(({ rem, selector }) => ({ declaration: 'visibility: hidden', rem, selector, sign: '<' })),
    )
  })
})
