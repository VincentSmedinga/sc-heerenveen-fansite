import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom doesn't apply rules in a cascade layer or break lines, so the test reads the text of
// the file, without the comments.
const css = readFileSync(join(import.meta.dirname, 'body.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

describe('body.css', () => {
  it('breaks a word that is longer than its line, so running text and lists do not make the page wider (#1791)', () => {
    expect(css).toMatch(/body \{[^}]*overflow-wrap: break-word;/)
  })

  it('leaves the narrowest width of a box alone, so a column of a table keeps its longest word whole', () => {
    expect(css).not.toContain('anywhere')
    expect(css).not.toContain('hyphens')
  })
})
