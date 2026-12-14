import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom has no print medium, so the test reads the file's text, without the comments.
const css = readFileSync(join(import.meta.dirname, 'button.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

/** Whether the selector of the rule for paper, taken from the file, picks this element. */
const hidden = (html: string) => {
  const paper = css.slice(css.indexOf('@layer hf.print'))
  const selector = /@media print \{\s*([^{}]+?) \{\s*display: none;/u.exec(paper)?.[1] ?? ''
  const host = document.createElement('div')
  host.innerHTML = html

  return host.querySelector('#it')!.matches(selector)
}

describe('button.css on paper', () => {
  it('has no button: not a Button, an IconButton or another one', () => {
    expect(hidden('<form><button id="it" type="submit">Toon</button></form>')).toBe(true)
    expect(hidden('<button class="hf-button-soft hf-icon-button" id="it" type="button"></button>')).toBe(true)
  })

  it('keeps the button in the head of a column, which holds its name', () => {
    expect(
      hidden('<table><thead><tr><th><button id="it" type="button">Seizoen</button></th></tr></thead></table>'),
    ).toBe(false)
  })
})
