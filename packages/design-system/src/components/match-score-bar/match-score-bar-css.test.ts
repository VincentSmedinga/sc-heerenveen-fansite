import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { scoreSizes } from './score-bar'

const css = readFileSync(join(import.meta.dirname, 'match-score-bar.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('match-score-bar.css', () => {
  it('colours the pieces in the full colour of an outcome, with their letter in the colour for a part', () => {
    const piece = /\.hf-match-score-bar-piece \{[^}]*?\}/u.exec(css)?.[0]

    expect(piece).toMatch(/background-color: var\(--hf-match-score-bar-colour\);/u)
    expect(piece).toMatch(/color: var\(--hf-colour-text-on-part\);/u)
    expect(piece).toMatch(/font-weight: var\(--hf-figure-font-weight\);/u)
    expect(css).toMatch(/\.hf-match-score-bar-win \{\s*--hf-match-score-bar-colour: var\(--hf-colour-outcome-win\)/u)
    expect(css).toMatch(
      /\.hf-match-score-bar-draw \{\s*--hf-match-score-bar-colour: var\(--hf-colour-outcome-draw-fill\);\s*--hf-match-score-bar-text: var\(--hf-colour-outcome-draw\)/u,
    )
    expect(css).toMatch(/\.hf-match-score-bar-loss \{\s*--hf-match-score-bar-colour: var\(--hf-colour-outcome-loss\)/u)
  })

  it('writes the scores and the words of the legend in the colour of their outcome', () => {
    expect(css).toMatch(/\.hf-match-score-bar-score \{\s*color: var\(--hf-match-score-bar-text\)/u)
    expect(css).toMatch(/\.hf-table-legend-item \{\s*color: var\(--hf-match-score-bar-text\)/u)
  })

  it('leaves out the letter of a piece that is too narrow for it', () => {
    expect(css).toMatch(
      /@container hf-match-score-bar-piece \(inline-size < 1rem\) \{\s*\.hf-match-score-bar-letter \{\s*visibility: hidden/u,
    )
  })

  it('parts the pieces with room and no border, so every corner keeps the radius of a bar', () => {
    const piece = /\.hf-match-score-bar-piece \{[^}]*?\}/u.exec(css)?.[0]

    expect(piece).toMatch(/inset-inline: calc\(var\(--hf-score-start\) \+ 2px\) calc\(100% - var\(--hf-score-end\)\);/u)
    expect(piece).toMatch(/border-radius: var\(--hf-radius-bar\);/u)
    expect(css).toMatch(/&:first-child \{\s*inset-inline-start: var\(--hf-score-start\);/u)
    expect(css).not.toMatch(/border-inline-start: 2px|background-clip/u)
  })

  it('draws the pieces and squares open in forced colours, with their letters and a legend', () => {
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.hf-match-score-bar-piece,\s*\.hf-match-score-bar-swatch \{\s*background-color: Canvas;\s*border: 2px solid CanvasText;\s*color: CanvasText/u,
    )
    expect(css).not.toMatch(/\.hf-match-score-bar-legend \{\s*display: none/u)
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
      /^@layer hf\.print \{\s*@media print \{\s*@supports \(-moz-appearance: none\) \{\s*\.hf-match-score-bar-score \.hf-match-score-bar-score-text,\s*\.hf-match-score-bar-piece \.hf-match-score-bar-letter,\s*\.hf-match-score-bar-tick \.hf-match-score-bar-minute \{\s*display: inline;/u,
    )
  })

  it('hides a score on the same widths as the screen, by not painting it', () => {
    const onScreen = scoreQueries(screen)

    expect(onScreen.map(({ rem }) => rem)).toEqual(['1.6', '1.8', '2.15', '2.35', '2.7', '2.9'])
    expect(scoreQueries(paper)).toEqual(onScreen.map((query) => ({ ...query, declaration: 'visibility: hidden' })))
  })

  it('leaves out a letter on a piece too narrow for it, on the screen and on paper', () => {
    const narrow = (declaration: string) =>
      new RegExp(
        `@container hf-match-score-bar-piece \\(inline-size < 1rem\\) \\{\\s*\\.hf-match-score-bar-letter \\{\\s*${declaration};`,
        'u',
      )

    expect(screen).toMatch(narrow('display: none'))
    expect(paper).toMatch(narrow('visibility: hidden'))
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
