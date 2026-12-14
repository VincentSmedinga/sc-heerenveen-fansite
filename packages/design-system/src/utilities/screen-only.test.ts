import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8')
const css = read('screen-only.css').replaceAll(/\/\*.*?\*\//gsu, '')

describe('hf-screen-only', () => {
  it('leaves the element off paper, and only paper: nothing changes on the screen', () => {
    expect(css).toMatch(
      /^\s*@layer hf\.utilities \{\s*@media print \{\s*\.hf-screen-only \{\s*display: none;\s*\}\s*\}\s*\}\s*$/u,
    )
  })

  it('is in the strongest layer, above the rules of the components', () => {
    expect(read('../index.css')).toContain("@import url('./utilities/screen-only.css');")
  })
})
