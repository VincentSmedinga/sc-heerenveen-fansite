import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'input-table.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('input-table.css', () => {
  it('makes a narrow column as wide as the word of its label, so "Rugnummer" stays whole (#1998)', () => {
    expect(css).toMatch(/:is\(\.hf-field, \.hf-field-text\) \{\s*grid-template-columns: minmax\(min-content, 1fr\);/u)
    expect(css).toMatch(/\.hf-field-label \{\s*hyphens: manual;/u)
  })

  it('lets a row and its fields get narrower than a field, so a long list never widens the page (#2016)', () => {
    expect(css).toMatch(/\.hf-input-table tbody \{[^}]*grid-template-columns: minmax\(0, 1fr\);/u)
    expect(css).toMatch(/grid-template-columns: minmax\(0, 1fr\) auto;/u)
    expect(css).toMatch(/grid-template-columns: 2\.5rem minmax\(0, 1fr\) auto;/u)
  })
})
