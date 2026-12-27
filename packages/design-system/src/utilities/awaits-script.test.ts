import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8')
const css = read('awaits-script.css').replaceAll(/\/\*.*?\*\//gsu, '')

describe('hf-awaits-script', () => {
  it('is not there without script, and keeps its place unseen where script is on', () => {
    expect(css).toMatch(/\.hf-awaits-script \{\s*display: none;\s*\}/u)
    expect(css).toMatch(
      /@media screen and \(scripting: enabled\) \{\s*\.hf-awaits-script \{\s*display: revert-layer;\s*visibility: hidden;/u,
    )
  })

  it('is in the strongest layer, above the rules of the components', () => {
    expect(read('../index.css')).toContain("@import url('./utilities/awaits-script.css');")
  })
})
