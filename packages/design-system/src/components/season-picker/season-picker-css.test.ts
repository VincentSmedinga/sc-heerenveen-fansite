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

  it('shows the line on paper in place of the list and the button', () => {
    const paper = css.slice(paperStart)

    expect(paper).toMatch(/\.hf-season-picker-row \{\s*display: none;\s*\}/u)
    expect(paper).toMatch(/\.hf-season-picker-chosen \{\s*display: block;\s*margin: 0;\s*\}/u)
  })

  it('is a block on paper, so the line stands at its start', () => {
    expect(css.slice(paperStart)).toMatch(/\.hf-season-picker \{\s*display: block;\s*\}/u)
  })

  it('opens a list of eight and a half seasons, where other lists show five and a half', () => {
    expect(css.slice(0, paperStart)).toMatch(
      /\.hf-season-picker-field \{[^}]*> select \{[^}]*--hf-select-list-rows: 8\.5;/su,
    )
  })

  it('takes the button and the sight of the label away from the first paint where script is on (#2627)', () => {
    const scripted = css.slice(css.indexOf('@media screen and (scripting: enabled)'), paperStart)

    expect(scripted).toMatch(/\.hf-season-picker-row > button \{\s*display: none;\s*\}/u)
    expect(scripted).toMatch(
      /\.hf-season-picker-field > label \{[^}]*clip-path: inset\(50%\);[^}]*position: absolute;/u,
    )
  })
})
