import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('player-figures.css', () => {
  it('keeps a name whole: the columns behind a button do not break it anywhere', () => {
    expect(read('../data-table/data-table.css').replaceAll(/\s+/gu, ' ')).toContain(
      '.hf-bar-table:not(.hf-player-figures *, .hf-top-scorers *) :is(tbody th, thead th:first-child) {',
    )
  })
})
