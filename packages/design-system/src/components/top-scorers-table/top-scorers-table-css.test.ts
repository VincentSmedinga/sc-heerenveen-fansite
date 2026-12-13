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

  it('keeps the day in one piece, and each minute with its "str.", and lets the rest wrap', () => {
    expect(rule(':is(th, td).hf-top-scorers-match-day')).toMatch(/white-space: nowrap/u)
    expect(rule('.hf-top-scorers-minute')).toMatch(/white-space: nowrap/u)
    expect(rule(':is(th, td).hf-top-scorers-match-minutes')).not.toMatch(/nowrap/u)
    expect(rule(':is(td, tbody th)')).toMatch(/white-space: normal/u)
  })

  it('lets the row header of a match look and wrap as a cell, also where the block is narrow', () => {
    const header = rule('tbody th.hf-top-scorers-match-line')
    const narrow = css.slice(css.indexOf('@container hf-top-scorers-matches (inline-size < 12rem)'))

    // A th is semibold (base/table.css), and the row headers of a bar table break a long word
    // and are no wider than their place (data-table.css).
    expect(header).toMatch(/font-weight: inherit/u)
    expect(header).toMatch(/hyphens: inherit/u)
    expect(header).toMatch(/max-inline-size: none/u)
    expect(header).toMatch(/overflow-wrap: inherit/u)
    expect(narrow).toMatch(/:is\(td, tbody th\.hf-top-scorers-match-line\) \{\s*overflow-wrap: anywhere/u)
  })

  it('keeps the block of the matches inside what is seen of the table, and never widens it', () => {
    expect(rule('.hf-top-scorers-matches')).toMatch(/container: hf-top-scorers-matches \/ inline-size/u)
    expect(rule('.hf-top-scorers-matches')).toMatch(/max-inline-size: calc\(100cqi/u)
    expect(rule('.hf-top-scorers-matches')).toMatch(/position: sticky/u)
  })

  it('folds the day, and in a narrower block the minutes, into the cell of the match', () => {
    const day = css.slice(css.indexOf('@container hf-top-scorers-matches (inline-size < 18rem)'))
    const minutes = css.slice(css.indexOf('@container hf-top-scorers-matches (inline-size < 12rem)'))

    expect(rule('.hf-top-scorers-folded-day,\n  .hf-top-scorers-folded-minutes')).toMatch(/display: none/u)
    expect(day).toMatch(/\.hf-top-scorers-match-day \{\s*display: none/u)
    expect(day).toMatch(/\.hf-top-scorers-folded-day \{\s*display: block/u)
    expect(minutes).toMatch(/\.hf-top-scorers-match-minutes \{\s*display: none/u)
    expect(minutes).toMatch(/\.hf-top-scorers-folded-minutes \{\s*display: block/u)
  })

  it('drops the bar and the fixed place in a narrow place, so the table fits next to the arrow', () => {
    const narrow = css.slice(css.indexOf('@container hf-bar-place'))

    expect(narrow).toMatch(/\.hf-top-scorers-expandable \.hf-bar \{\s*display: none/u)
    expect(narrow).toMatch(/inline-size: auto/u)
  })
})
