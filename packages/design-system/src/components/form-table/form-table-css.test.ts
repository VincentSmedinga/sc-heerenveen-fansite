import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'form-table.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

/** The declarations of the rule that starts with this selector. */
const rule = (selector: string) => {
  const start = css.indexOf(`${selector} {`)

  expect(start).not.toBe(-1)

  return css.slice(start, css.indexOf('}', start))
}

describe('form-table.css', () => {
  it('makes the arrow a full touch target', () => {
    const button = rule('.hf-form-table-toggle-button')

    expect(button).toMatch(/block-size: var\(--hf-size-control\)/u)
    expect(button).toMatch(/inline-size: var\(--hf-size-control\)/u)
  })

  it('gives the cells and the marks the room of other tables (#2974)', () => {
    expect(rule('.hf-form-table :is(th, td)')).not.toMatch(/padding/u)
    expect(rule('.hf-form-table-signs')).toMatch(/gap: var\(--hf-space-s\)/u)
  })

  it('puts the marks under the name in a card without room for their column', () => {
    const narrow = css.slice(css.indexOf('@container hf-form-table (inline-size < 18rem)'))

    expect(rule('.hf-form-table-under')).toMatch(/display: none/u)
    expect(narrow).toMatch(/\.hf-form-table-under \{\s*display: flex/u)
    expect(narrow).toMatch(/\.hf-form-table-beside \{\s*display: none/u)
  })

  it('breaks the name and gives the marks the whole table where the card is narrow for its text (#2978)', () => {
    const start = css.indexOf('@container hf-form-table (inline-size < 12em)')

    expect(start).not.toBe(-1)

    const narrow = css.slice(start)

    expect(narrow).toMatch(/overflow-wrap: anywhere/u)
    expect(narrow).toMatch(/\.hf-form-table-under \{\s*margin-inline-end: calc\(-1 \*/u)
    expect(rule('.hf-form-table-matches')).toMatch(/contain: inline-size/u)
  })

  it('hides the matches before React has run, only where script is on', () => {
    const scripted = css.slice(css.indexOf('@media (scripting: enabled)'))

    expect(scripted).toMatch(/\.hf-form-table-panel:not\(\[data-ready\]\) \{\s*display: none/u)
  })
})
