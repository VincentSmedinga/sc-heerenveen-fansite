import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom doesn't apply rules in a cascade layer, so the test reads the files' text, without the
// comments, which mention the rules in words.
const read = (...path: string[]) =>
  readFileSync(join(import.meta.dirname, ...path), 'utf8').replace(/\/\*.*?\*\//gs, '')
const button = read('button.css')
const disclosure = read('..', 'disclosure', 'disclosure.css')
const turn = 'transition: transform var(--hf-motion-duration-short) var(--hf-motion-ease-change);'

describe('the arrow of a button that opens something', () => {
  it('turns in the time and the curve of the arrow of Disclosure, which are 0s with reduced motion', () => {
    expect(disclosure).toContain(turn)
    expect(button).toContain(`.hf-button-expands .hf-icon {\n    ${turn}`)
  })

  it('points the other way while the button is open', () => {
    expect(button).toMatch(/\.hf-button-expands\[aria-expanded='true'\] \.hf-icon \{\s*transform: rotate\(180deg\);/u)
  })
})
