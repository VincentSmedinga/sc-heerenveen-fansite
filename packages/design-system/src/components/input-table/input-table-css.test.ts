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

  it('has the same rules for a short and a long row on one line, from its own width', () => {
    const block = (size: string) =>
      css.split(`@container hf-input-table (inline-size >= ${size}) {`)[1]?.split('\n  }\n')[0] ?? ''

    expect(block('28rem')).toContain('.hf-input-table-one-line-short')
    expect(block('48rem').replaceAll('one-line-long', 'one-line-short')).toBe(block('28rem'))
  })

  it('gives a hyphen only to the names above the columns', () => {
    const hyphenated = [...css.matchAll(/([^{}]+)\{[^{}]*hyphens: auto[^{}]*\}/gu)].map((rule) => rule[1]?.trim() ?? '')

    expect(hyphenated).toEqual([
      '.hf-input-table-one-line-short .hf-input-table-names',
      '.hf-input-table-one-line-long .hf-input-table-names',
    ])
  })

  it('gives the fields of shared columns a second line, which is gone when none is shown (#2227)', () => {
    expect(css).toMatch(/\.hf-input-table-shared-line \{\s*display: contents;/u)
    expect(css).toMatch(/\.hf-input-table-shared-line \{[^}]*flex: 0 0 100%;[^}]*order: 1;/u)
    expect(css).toMatch(/\.hf-input-table-shared-line:not\(:has\(> :not\(\[hidden\]\)\)\) \{\s*display: none;/u)
  })

  it('keeps the label of a field of a shared column in view', () => {
    const hiding = [...css.matchAll(/([^{}]+)\{[^{}]*clip-path[^{}]*\}/gu)].map((rule) => rule[1]?.trim() ?? '')

    expect(hiding).toHaveLength(2)
    expect(hiding.every((selector) => selector.includes(':not(.hf-input-table-shared)'))).toBe(true)
  })
})
