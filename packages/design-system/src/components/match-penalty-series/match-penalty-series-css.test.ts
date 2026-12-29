import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'match-penalty-series.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('match-penalty-series.css', () => {
  it('writes the total in the font of the text', () => {
    expect(css).toMatch(/\.hf-match-penalty-total \{[^}]*font-family: var\(--hf-font-family-text\)/su)
  })

  it('lets the kicks wrap and leaves scrolling to TableScroll', () => {
    expect(css).toMatch(/\.hf-match-penalty-kicks \{[^}]*flex-wrap: wrap/su)
    expect(css).not.toMatch(/overflow-x|scroll|min-inline-size|min-width/u)
  })

  it('keeps the words of a cell whole at every width, so the table scrolls instead', () => {
    expect(css).toMatch(/\.hf-match-penalty-table \{\s*td,\s*th \{\s*overflow-wrap: break-word;/u)
    expect(css).toMatch(/\.hf-match-penalty-table \{\s*td,\s*th \{[^}]*\* \{\s*overflow-wrap: inherit;/u)
    // `anywhere` would let a column get narrower than its longest word.
    expect(css).not.toContain('anywhere')
  })

  it('lets the total go under a name that needs the whole line, at the end of the line', () => {
    expect(css).toMatch(/\.hf-match-penalty-team \{[^}]*display: flex;\s*flex-wrap: wrap/su)
    expect(css).toMatch(/\.hf-match-penalty-name \{[^}]*flex: 1 1 0/su)
    // Never wider than the card, so a word that fits nowhere breaks.
    expect(css).toMatch(/\.hf-match-penalty-name \{[^}]*max-inline-size: 100%/su)
    expect(css).toMatch(/\.hf-match-penalty-total \{[^}]*margin-inline-start: auto/su)
    expect(css).toMatch(/\.hf-match-penalty-kicks \{[^}]*flex-basis: 100%/su)
  })

  it('keeps the box of a kick in forced colours', () => {
    expect(css).toMatch(/forced-colors: active[\s\S]*\.hf-match-penalty-kick \{\s*border-color: CanvasText;/u)
  })

  it('gives the number of a round, which is only context, the weight of the other cells (#2859)', () => {
    expect(css).toMatch(/th\[scope='row'\] \{\s*font-weight: var\(--hf-body-font-weight\);/u)
  })

  it('leaves an open space before the deciding rounds', () => {
    expect(css).toMatch(/\.hf-match-penalty-deciding \{\s*margin-inline-start: var\(--hf-space-s\)/u)
  })
})
