import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'top-scorers-table.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

/** The declarations of the rule that starts with this selector. */
const rule = (selector: string) => {
  const start = css.indexOf(`${selector} {`)

  expect(start).not.toBe(-1)

  return css.slice(start, css.indexOf('}', start))
}

describe('top-scorers-table.css', () => {
  it('makes the arrow a full touch target', () => {
    expect(rule('.hf-top-scorers-toggle-button')).toMatch(/block-size: var\(--hf-size-control\)/u)
    expect(rule('.hf-top-scorers-toggle-button')).toMatch(/inline-size: var\(--hf-size-control\)/u)
  })

  it('quiets the arrow only where a pointer can hover, and never below 3:1 (opacity 0.6)', () => {
    const hover = css.slice(css.indexOf('@media (hover: hover)'))

    expect(hover).toMatch(/\.hf-top-scorers-toggle-button \{\s*opacity: 0\.6/u)
    expect(hover).toMatch(/:focus-visible/u)
    expect(hover).toMatch(/\[aria-expanded='true'\]/u)
    // Outside that media query the arrow has no opacity of its own.
    expect(css.slice(0, css.indexOf('@media (hover: hover)'))).not.toMatch(/opacity/u)
  })

  it('starts the block of the matches where the name starts, and takes the width in a narrow place', () => {
    expect(rule('.hf-top-scorers-matches')).toMatch(/margin-inline-start: var\(--hf-top-scorers-place, 0\)/u)
    expect(css).toMatch(/@container hf-bar-place \(inline-size < 26rem\)/u)
  })

  it('keeps the day and the minutes in one piece, and lets the match wrap', () => {
    expect(rule(':is(th, td).hf-top-scorers-match-day,\n    :is(th, td).hf-top-scorers-match-minutes')).toMatch(
      /white-space: nowrap/u,
    )
    expect(rule('td')).toMatch(/white-space: normal/u)
    expect(rule(':is(th, td).hf-top-scorers-match-line')).toMatch(/inline-size: 100%/u)
  })

  it('drops the bar and the fixed place in a narrow place, so the table fits next to the arrow', () => {
    const narrow = css.slice(css.indexOf('@container hf-bar-place'))

    expect(narrow).toMatch(/\.hf-top-scorers-expandable \.hf-bar \{\s*display: none/u)
    expect(narrow).toMatch(/inline-size: auto/u)
  })
})
