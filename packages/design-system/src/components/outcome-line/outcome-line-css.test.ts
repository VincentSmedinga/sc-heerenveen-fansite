import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8').replace(/\/\*.*?\*\//gs, '')
const css = read('outcome-line.css')

describe('the bar in outcome-line.css', () => {
  it('takes the height of a bar with letters from split-bar.css and sets none of its own', () => {
    expect(css).not.toMatch(/block-size: var\(--hf-size-bar/)
    expect(css).not.toMatch(/(^|\n)\s*\.hf-outcome-line-bar \{/)
  })
})
