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

  it('starts the block of the matches where the name starts', () => {
    expect(rule('.hf-top-scorers-matches')).toMatch(/margin-inline-start: var\(--hf-top-scorers-place, 0\)/u)
  })

  it('keeps each part of the second line in one piece, and lets the competition and the rest wrap', () => {
    expect(rule('.hf-top-scorers-part')).toMatch(/white-space: nowrap/u)
    expect(rule('.hf-top-scorers-start')).toMatch(/white-space: nowrap/u)
    expect(css).toMatch(
      /\.hf-top-scorers-competition,\s*\.hf-top-scorers-moment,\s*\.hf-top-scorers-moment \.hf-short-goal \{\s*white-space: normal;/u,
    )
    expect(rule('.hf-top-scorers-matches')).toMatch(/white-space: normal/u)
    expect(rule('.hf-top-scorers-matches')).toMatch(/overflow-wrap: break-word/u)
  })

  it('gives the score after a goal no colour of an outcome and no weight of its own (#2099)', () => {
    expect(css).not.toContain('--hf-colour-outcome')
    expect(css).not.toContain('--hf-figure-font-weight')
  })

  it('keeps the block of the matches inside what is seen of the table, and never widens it', () => {
    expect(rule('.hf-top-scorers-matches')).toMatch(/container-type: inline-size/u)
    expect(rule('.hf-top-scorers-matches')).toMatch(/max-inline-size: calc\(100cqi/u)
    expect(rule('.hf-top-scorers-matches')).toMatch(/box-sizing: border-box/u)
    expect(rule('.hf-top-scorers-matches')).toMatch(/position: sticky/u)
  })

  it('drops the bar in a narrow place, and keeps the block behind a narrower column of places', () => {
    const narrow = css.slice(
      css.indexOf('@container hf-bar-place (inline-size < 26rem)'),
      css.indexOf('@container hf-bar-place (inline-size < 14rem)'),
    )

    expect(narrow).toMatch(/\.hf-top-scorers-expandable \.hf-bar \{\s*display: none/u)
    expect(narrow).toMatch(/--hf-top-scorers-place: 2\.25rem/u)
    expect(narrow).not.toMatch(/margin-inline-start/u)
  })

  it('gives the block the whole width only where there is very little room', () => {
    const tiny = css.slice(css.indexOf('@container hf-bar-place (inline-size < 14rem)'))

    expect(tiny).toMatch(/inline-size: auto/u)
    expect(tiny).toMatch(/\.hf-top-scorers-matches \{\s*margin-inline-start: 0;\s*max-inline-size: 100cqi/u)
  })

  it('gives the block in a soft card the colour and the lines of a white card (#2722)', () => {
    const soft = rule('.hf-card-soft .hf-top-scorers-matches')

    expect(soft).toMatch(/background-color: var\(--hf-colour-background-surface\);/u)
    expect(soft).toMatch(/--hf-card-line: var\(--hf-colour-border-surface\);/u)
    expect(soft).toMatch(/--hf-card-background: var\(--hf-colour-background-surface\);/u)
  })

  it('gives the lines between the matches the colour of the lines on the tint of the block', () => {
    expect(rule('.hf-top-scorers-matches')).toMatch(/--hf-card-line: var\(--hf-colour-border-surface-soft\)/u)
  })
})

describe('top-scorers-table.css on paper', () => {
  const paper = css.slice(css.indexOf('@layer hf.print'))

  it('has no column of arrows, neither its head nor its cells', () => {
    expect(paper).toMatch(/\n {4}\.hf-top-scorers-toggle \{\s*display: none;\s*\}/u)
  })
})
