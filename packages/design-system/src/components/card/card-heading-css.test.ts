import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom applies no rules in a cascade layer or a media query, so the test reads the text.
const css = readFileSync(join(import.meta.dirname, 'card.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

describe('the heading of a card with a button for an image', () => {
  const rule = css.slice(css.indexOf('.hf-card-shareable > :first-child:is(h1, h2, h3, h4, h5, h6) {'))

  it('leaves room for the button on every line', () => {
    expect(rule).toMatch(/^[^{]*\{\s*padding-inline-end: calc\(var\(--hf-space-xl\) \+ var\(--hf-space-s\)\);/)
  })

  it('puts a heading under the button on a phone with text of 200% (#2667)', () => {
    expect(rule).toMatch(
      /@media \(width < 12em\) \{\s*margin-inline-end: calc\(-1 \* var\(--hf-space-s\)\);\s*padding-block-start: calc\(var\(--hf-space-xl\) \+ var\(--hf-space-xs\)\);\s*&::before \{\s*content: none;/,
    )
  })

  it('leaves that room only beside the button on a phone with large text (#2016)', () => {
    expect(rule).toMatch(
      /@media \(width < 20em\) \{\s*padding-inline-end: 0;\s*&::before \{\s*block-size: 2\.25rem;\s*content: '';\s*float: inline-end;\s*inline-size: calc\(var\(--hf-space-xl\) \+ var\(--hf-space-s\)\);/,
    )
  })
})
