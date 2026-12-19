import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, role } from '../../tokens/colourRoles'

// jsdom doesn't apply rules in a cascade layer, so the test reads the file's text, without the
// comments, which mention the rules in words.
const css = readFileSync(join(import.meta.dirname, 'button.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')
const disabled = css.slice(
  css.indexOf(":is(button, input:is([type='button'], [type='reset'], [type='submit'])):disabled"),
  css.indexOf('button.hf-size-small'),
)

describe('a disabled button', () => {
  it('takes its fill and text from roles of its own, with no hand as pointer', () => {
    expect(disabled).toContain('background-color: var(--hf-colour-background-button-disabled);')
    expect(disabled).toContain('color: var(--hf-colour-text-on-button-disabled);')
    expect(disabled).toContain('cursor: default;')
  })

  it('comes after the soft and the danger button, so their hover does not change it', () => {
    expect(
      css.indexOf(":is(button, input:is([type='button'], [type='reset'], [type='submit'])):disabled"),
    ).toBeGreaterThan(css.indexOf('.hf-button-danger {'))
  })

  it('is GrayText in forced colours', () => {
    expect(disabled).toMatch(/@media \(forced-colors: active\) \{[^}]*color: GrayText;/u)
  })

  it.each(['light', 'dark'] as const)('has text that reaches 4.5:1 in %s', (theme) => {
    expect(
      contrast(role('text-on-button-disabled')[theme], role('background-button-disabled')[theme]),
    ).toBeGreaterThanOrEqual(4.5)
  })

  it('has the fallback colours for a browser without light-dark(), the same as the light ones', () => {
    for (const name of ['background-button-disabled', 'text-on-button-disabled']) {
      expect(fallback(name), name).toBe(role(name).light)
    }
  })
})
