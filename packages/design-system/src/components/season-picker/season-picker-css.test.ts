import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom has no print medium, so the test reads the file's text, without the comments.
const css = readFileSync(join(import.meta.dirname, 'season-picker.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
const paperStart = css.indexOf('@layer hf.print')

describe('season-picker.css', () => {
  it('keeps the line for paper off the screen', () => {
    expect(css.slice(0, paperStart)).toMatch(/\.hf-season-picker-chosen \{\s*display: none;\s*\}/u)
  })

  it('shows the line on paper in place of the form', () => {
    const paper = css.slice(paperStart)

    expect(paper).toMatch(/\.hf-season-picker \{\s*display: none;\s*\}/u)
    expect(paper).toMatch(/\.hf-season-picker-chosen \{\s*display: block;\s*\}/u)
  })
})
