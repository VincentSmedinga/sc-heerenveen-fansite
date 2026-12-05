import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom doesn't break lines, so the test reads the text of the file, without the comments.
const css = readFileSync(join(import.meta.dirname, 'chip.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

describe('chip.css', () => {
  it('breaks a name that is longer than the line inside the chip, so the list does not make the page wider (#1791)', () => {
    expect(css).toMatch(/\.hf-chip \{[^}]*overflow-wrap: anywhere;/)
  })

  it('keeps the cross its own size beside the name', () => {
    expect(css).toMatch(/\.hf-chip-cross \{[^}]*flex: none;/)
  })
})
