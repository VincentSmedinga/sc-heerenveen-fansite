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
  it('makes the arrow narrow, at least 24 pixels wide, and as high as a control', () => {
    const button = rule('.hf-form-table-toggle-button')

    expect(button).toMatch(/block-size: var\(--hf-size-control\)/u)
    expect(button).toMatch(/inline-size: 1\.75rem/u)
    // Without this the button keeps the least width of a control, and the name has less room.
    expect(button).toMatch(/min-inline-size: 1\.75rem/u)
  })

  it('puts the marks under the name in a narrow place only', () => {
    const narrow = css.slice(css.indexOf('@container hf-form-table (inline-size < 17rem)'))

    expect(rule('.hf-form-table-under')).toMatch(/display: none/u)
    expect(narrow).toMatch(/\.hf-form-table-under \{\s*display: flex/u)
    expect(narrow).toMatch(/\.hf-form-table-beside \{\s*display: none/u)
  })

  it('hides the matches before React has run, only where script is on', () => {
    const scripted = css.slice(css.indexOf('@media (scripting: enabled)'))

    expect(scripted).toMatch(/\.hf-form-table-panel:not\(\[data-ready\]\) \{\s*display: none/u)
  })
})
