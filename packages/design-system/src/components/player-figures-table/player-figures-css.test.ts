import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('player-figures.css', () => {
  it('keeps a name whole: the columns behind a button do not break it anywhere', () => {
    expect(read('../data-table/data-table.css').replaceAll(/\s+/gu, ' ')).toContain(
      '.hf-bar-table:not(.hf-player-figures *) :is(tbody th, thead th:first-child) {',
    )
  })

  it('makes the cells tighter on a narrow block, so a long surname fits a phone', () => {
    const css = read('player-figures.css').replaceAll(/\s+/gu, ' ')

    expect(css).toMatch(
      /@container hf-table \(inline-size < 20rem\) \{[^{}]*\.hf-player-figures \.hf-bar-table :is\(th, td\) \{ padding-inline: var\(--hf-space-xs\);/u,
    )
    expect(css).toMatch(
      /@container hf-table \(inline-size < 17rem\) \{[^{}]*\.hf-player-figures \.hf-bar-table :is\(th, td\) \{ padding-inline: 2px;/u,
    )
  })
})
