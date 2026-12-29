import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'season-pitch.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('season-pitch.css', () => {
  it('leaves less room beside the cells of the table on a phone, so it fits at 320 pixels (#2863)', () => {
    expect(css).toMatch(/@media \(width < 30rem\) \{\s*:is\(th, td\) \{\s*padding-inline: var\(--hf-space-xs\);/u)
  })
})
