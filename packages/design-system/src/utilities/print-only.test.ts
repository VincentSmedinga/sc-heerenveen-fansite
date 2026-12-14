import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8')
const css = read('print-only.css').replaceAll(/\/\*.*?\*\//gsu, '')

describe('hf-print-only', () => {
  it('takes the element off everything but paper, also for a screen reader', () => {
    expect(css).toMatch(
      /^\s*@layer hf\.utilities \{\s*@media not print \{\s*\.hf-print-only \{\s*display: none;\s*\}\s*\}\s*\}\s*$/u,
    )
  })

  it('is in the strongest layer, above the rules of the components', () => {
    expect(read('../index.css')).toContain("@import url('./utilities/print-only.css');")
  })
})
