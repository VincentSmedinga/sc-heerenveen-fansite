import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'match.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

/** The declarations of the rule that starts with this selector. */
const rule = (selector: string) => {
  const start = css.indexOf(`${selector} {`)

  expect(start).not.toBe(-1)

  return css.slice(start, css.indexOf('}', start))
}

describe('match.css', () => {
  it('breaks a name with a hyphen only with large text on a narrow screen (#2823)', () => {
    expect(css).toMatch(
      /@media screen and \(width < 20em\) \{\s*\.hf-match-clubs,\s*\.hf-match-goals \{\s*hyphens: auto;/u,
    )
  })

  it('makes the minute of a goal of sc Heerenveen green and bold, so colour is not the only sign', () => {
    expect(rule('.hf-match-goal-ours')).toMatch(/color: var\(--hf-colour-outcome-win\)/u)
    expect(rule('.hf-match-goal-ours')).toMatch(/font-weight: var\(--hf-figure-font-weight\)/u)
  })

  it('makes the minute of a goal of the opponent red and not bold', () => {
    expect(rule('.hf-match-goal-theirs')).toMatch(/color: var\(--hf-colour-outcome-loss\)/u)
    expect(rule('.hf-match-goal-theirs')).not.toMatch(/font-weight/u)
  })

  it('gives "Gegevens nog niet beschikbaar" the token for missing data, and not the weight of "Uitgesteld"', () => {
    expect(rule('.hf-match-missing')).toMatch(/color: var\(--hf-colour-text-missing\)/u)
    expect(rule('.hf-match-missing')).not.toMatch(/outcome|font-weight/u)
  })

  it('gives the link of a match the colour of a link, underlined at rest and thicker on hover and focus', () => {
    expect(rule('.hf-match-link')).toMatch(/color: var\(--hf-colour-text-link\)/u)
    expect(rule('.hf-match-link')).toMatch(/text-decoration-line: underline/u)
    expect(rule('.hf-match-link')).toMatch(/text-decoration-thickness: var\(--hf-link-underline-thickness\)/u)
    expect(rule('.hf-match-link')).toMatch(/text-underline-offset: var\(--hf-link-underline-offset\)/u)
    expect(css).toMatch(
      /\.hf-match-link \{[^}]*&:hover,\s*&:focus-visible \{[^}]*color: var\(--hf-colour-text-link-hover\);\s*text-decoration-thickness: var\(--hf-link-underline-thickness-hover\)/u,
    )
  })

  it('gives the score no padding and our own club the weight of a name, in the line with the clubs only', () => {
    expect(rule('.hf-match-score')).not.toMatch(/padding/u)
    expect(rule('.hf-match-clubs .hf-match-own')).toMatch(/font-weight: var\(--hf-name-font-weight\)/u)
  })

  it('keeps each part of the result on one line, and lets a line break between the parts', () => {
    expect(rule('.hf-match-score')).not.toMatch(/white-space/u)
    expect(rule('.hf-match-score-part')).toMatch(/white-space: nowrap/u)
  })

  it('has no line of its own for the link any more', () => {
    expect(css).not.toMatch(/hf-match-record|hf-match-live/u)
  })

  it('does not take the colour away in forced colours: the weight stays whatever the browser does', () => {
    expect(css).not.toMatch(/forced-color-adjust/u)
  })
})
