import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'record-table.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('record-table.css', () => {
  it('makes the figures of the total row bold, with the weight of the figures that people look up', () => {
    expect(css).toMatch(/tfoot \{\s*font-weight: var\(--hf-figure-font-weight\)/u)
  })

  it('puts a thin line above the total and a faint fill in the tint of the lines under it', () => {
    expect(css).toMatch(/border-block-start: 1px solid var\(--hf-card-line, var\(--hf-colour-border-default\)\)/u)
    expect(css).toMatch(/background-color: color-mix\(\s*in srgb,\s*var\(--hf-card-line/u)
  })
})
