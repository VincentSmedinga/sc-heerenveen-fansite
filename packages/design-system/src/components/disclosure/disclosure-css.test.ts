import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'disclosure.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('disclosure.css', () => {
  it('gives a list with lines less room at its sides on a phone with larger text, not in the plain look', () => {
    expect(css).toMatch(
      /@media \(width < 20em\) \{\s*\.hf-disclosure:not\(\.hf-disclosure-plain\) > \.hf-disclosure-content:has\(> \.hf-list-lines\) \{\s*padding-inline: calc\(var\(--hf-space-xs\) \/ 2\);/u,
    )
  })
})
