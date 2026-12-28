import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'season-neighbours.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('season-neighbours.css', () => {
  it('puts the three links next to each other from 30 rem and under each other below it', () => {
    expect(css).toMatch(/\.hf-season-neighbours-list \{\s*display: grid/u)
    expect(css).toMatch(
      /@container hf-season-neighbours \(min-width: 30rem\) \{\s*grid-template-columns: minmax\(0, 1fr\) auto minmax\(0, 1fr\)/u,
    )
  })

  it.each([
    ['previous', 1],
    ['all', 2],
    ['next', 3],
  ])('keeps "%s" in its own column, also without the others', (side, column) => {
    expect(css).toMatch(
      new RegExp(`\\[data-side='${side}'\\] \\{\\s*@container[^{]*\\{\\s*grid-column: ${column};`, 'u'),
    )
  })

  it('keeps room for a finger between the links', () => {
    expect(css).toMatch(/gap: var\(--hf-space-m\) var\(--hf-space-l\);/u)
  })
})
