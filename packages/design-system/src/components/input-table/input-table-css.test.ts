import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'input-table.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('input-table.css', () => {
  it('makes a narrow column as wide as the word of its label, so "Rugnummer" stays whole (#1998)', () => {
    expect(css).toMatch(/:is\(\.hf-field, \.hf-field-text\) \{\s*grid-template-columns: minmax\(min-content, 1fr\);/u)
    expect(css).toMatch(/\.hf-field-label \{\s*hyphens: manual;/u)
  })
})
