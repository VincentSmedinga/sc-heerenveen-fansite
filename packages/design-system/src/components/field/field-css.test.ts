import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom doesn't lay out a grid, so the test reads the text of the file, without the comments.
const css = readFileSync(join(import.meta.dirname, 'field.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')
const rule = (selector: string) =>
  css.match(new RegExp(String.raw`\n  ${selector.replace('.', String.raw`\.`)} \{([^}]*)`))?.[1] ?? ''

describe('field.css', () => {
  it('has one column that is never wider than its place, so a text field gets narrower with large text (#1791)', () => {
    expect(rule('.hf-field')).toContain('grid-template-columns: minmax(0, 1fr);')
  })

  it('lets the label and the hint break inside that column, instead of making it wider', () => {
    expect(rule('.hf-field-text')).toContain('grid-template-columns: minmax(0, 1fr);')
  })
})
