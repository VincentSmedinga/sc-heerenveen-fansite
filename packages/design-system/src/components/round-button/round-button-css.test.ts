import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom has no print medium, so the test reads the file's text, without the comments.
const css = readFileSync(join(import.meta.dirname, 'round-button.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('round-button.css on paper', () => {
  const paper = css.slice(css.indexOf('@layer hf.print'))

  it('has no round button, so no account button, theme button or link to the top', () => {
    expect(paper).toMatch(/\.hf-round-button \{\s*display: none;\s*\}/u)
  })
})
