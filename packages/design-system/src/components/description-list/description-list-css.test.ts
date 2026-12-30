import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'description-list.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('description-list.css', () => {
  it('gives a name as the term of an aligned row the ordinary text colour', () => {
    expect(css).toMatch(
      /\.hf-description-list-aligned dt > \.hf-player-name \{\s*color: var\(--hf-colour-text-default\);/u,
    )
  })
})
