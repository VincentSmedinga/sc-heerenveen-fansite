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
    expect(button).toContain(
      ".hf-button-expands[aria-expanded='true'] .hf-icon-tail > .hf-icon {\n    transform: rotate(180deg);",
    )
  })

  // The arrow points down as it is drawn, so a quarter turn with the clock points left.
  it.each([
    ['.hf-button-widens .hf-icon-tail > .hf-icon', '90deg'],
    [".hf-button-widens[aria-expanded='true'] .hf-icon-tail > .hf-icon", '-90deg'],
    ['.hf-button-widens:dir(rtl) .hf-icon-tail > .hf-icon', '-90deg'],
    [".hf-button-widens:dir(rtl)[aria-expanded='true'] .hf-icon-tail > .hf-icon", '90deg'],
  ])('turns the arrow of a button that widens sideways: %s', (selector, turned) => {
    expect(button).toContain(`${selector} {\n    transform: rotate(${turned});`)
  })

  // Both are as specific, so the later rule wins while the button is open.
  it('has the open rule for sideways after the one that points up, so it wins', () => {
    expect(button.indexOf(".hf-button-widens[aria-expanded='true'] .hf-icon-tail")).toBeGreaterThan(
      button.indexOf(".hf-button-expands[aria-expanded='true'] .hf-icon"),
    )
  })
})
