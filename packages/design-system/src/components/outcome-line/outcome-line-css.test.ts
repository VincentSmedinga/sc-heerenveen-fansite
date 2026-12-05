import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8').replace(/\/\*.*?\*\//gs, '')
const css = read('outcome-line.css')

describe('the bar in outcome-line.css', () => {
  it('is thin, with a selector that beats the thick bar of split-bar.css, which comes later in the same layer', () => {
    // One class each would let `.hf-split-bar` win, because index.css imports it later.
    expect(read('../split-bar/split-bar.css')).toMatch(/\.hf-split-bar \{\s*block-size: var\(--hf-size-bar-thick\);/)
    expect(css).toMatch(/\.hf-outcome-line > \.hf-outcome-line-bar \{\s*block-size: var\(--hf-size-bar-thin\);/)
    expect(css).not.toMatch(/(^|\n)\s*\.hf-outcome-line-bar \{/)
  })
})
