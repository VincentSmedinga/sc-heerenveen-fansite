import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'short-match.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

/** The declarations of the rule that starts with this selector. */
const rule = (selector: string) => {
  const start = css.indexOf(`${selector} {`)

  expect(start).not.toBe(-1)

  return css.slice(start, css.indexOf('}', start))
}

describe('short-match.css', () => {
  it('gives each outcome the colour token of the outcome, as the result of a Match does', () => {
    expect(rule('.hf-short-match-win')).toMatch(/color: var\(--hf-colour-outcome-win\)/u)
    expect(rule('.hf-short-match-loss')).toMatch(/color: var\(--hf-colour-outcome-loss\)/u)
    expect(rule('.hf-short-match-draw')).toMatch(/color: var\(--hf-colour-outcome-draw\)/u)
  })

  it('never gives a club name a hyphen (#1960)', () => {
    expect(rule('.hf-short-match')).toMatch(/hyphens: manual/u)
  })

  it('makes the result bold and keeps it in one piece, so colour is not the only sign', () => {
    expect(rule('.hf-short-match-result')).toMatch(/font-weight: var\(--hf-figure-font-weight\)/u)
    expect(rule('.hf-short-match-result')).toMatch(/white-space: nowrap/u)
  })

  it('gives the link the colour of a link, underlined at rest and thicker on hover and focus', () => {
    expect(rule('.hf-short-match-link')).toMatch(/color: var\(--hf-colour-text-link\)/u)
    expect(rule('.hf-short-match-link')).toMatch(/text-decoration-line: underline/u)
    expect(css).toMatch(
      /\.hf-short-match-link \{[^}]*&:hover,\s*&:focus-visible \{[^}]*text-decoration-thickness: var\(--hf-link-underline-thickness-hover\)/u,
    )
  })
})
