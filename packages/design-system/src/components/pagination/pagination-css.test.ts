import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom doesn't apply container queries, so the test reads the file, without the comments.
const file = readFileSync(join(import.meta.dirname, 'pagination.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
// The rules for the screen: the ones for paper come last, and are tested at the end.
const css = file.slice(0, file.indexOf('@layer hf.print'))

describe('pagination.css', () => {
  it('makes the nav the container of its own width, by a name', () => {
    expect(css).toMatch(/\.hf-pagination \{\s*container: hf-pagination \/ inline-size;\s*\}/u)
  })

  it('puts the text on top at 24rem of the pagination itself, and never by the width of the window', () => {
    expect(css).not.toMatch(/@media/u)
    expect(css).toMatch(
      /@container hf-pagination \(inline-size <= 24rem\) \{\s*\.hf-pagination-row \{\s*grid-template-columns: 1fr 1fr;/u,
    )
  })
})

describe('pagination.css on paper', () => {
  const paper = file.slice(css.length)

  it('keeps "Pagina 2 van 9" and drops the links to the other pages', () => {
    expect(paper).toMatch(/\.hf-pagination-link \{\s*display: none;\s*\}/u)
    expect(paper).not.toContain('hf-pagination-status')
  })
})
