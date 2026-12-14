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

describe('chip.css on paper', () => {
  const paper = css.slice(css.indexOf('@layer hf.print'))

  it('shows a chosen filter as plain text, without the cross and the pill', () => {
    expect(paper).toMatch(/\.hf-chip-cross \{\s*display: none;\s*\}/u)
    expect(paper).toMatch(
      /\.hf-chip \{\s*background: none;\s*border: 0;\s*color: var\(--hf-colour-text-default\);\s*display: inline;\s*min-block-size: 0;\s*padding-inline: 0;\s*\}/u,
    )
  })

  it("puts the filters one to a line, so two names can't run together", () => {
    expect(paper).toMatch(/\.hf-chip-list \{\s*display: block;\s*\}/u)
  })
})
