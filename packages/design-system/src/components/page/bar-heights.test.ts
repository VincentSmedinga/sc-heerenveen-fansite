import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// The bars at the top of a page are high in steps of 4 pixels, with their lines counted in
// (#2962). jsdom lays nothing out, so this adds up the sizes in the CSS, at the default text
// size of 16px.
const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8').replace(/\/\*.*?\*\//gs, '')
const space = read('../../tokens/space.css')
const layout = read('../../tokens/layout.css')
const typography = read('../../tokens/typography.css')
const page = read('page.css')
const shortcuts = read('shortcuts.css')
const navigation = read('../navigation/navigation.css')

const px = (rem: string | undefined) => Number(rem) * 16
const step = (name: string) => px(space.match(new RegExp(`--hf-space-${name}: ([\\d.]+)rem;`))?.[1])
// The declarations of the first rule with exactly this selector.
const rule = (css: string, selector: string) =>
  css.match(new RegExp(`(?:^|[{}])\\s*${selector.replaceAll('.', '\\.')} \\{([^{}]*)`))?.[1] ?? ''
const linkHeight = (css: string, selector: string, property = 'block-size') =>
  px(rule(css, selector).match(new RegExp(`(?:^|\\s)${property}: ([\\d.]+)rem;`))?.[1])
// The room above and below the links of a row that scrolls.
const [, above, sides] = rule(shortcuts, '.hf-page-shortcuts-list').match(/padding: (\d+)px (\d+)px;/) ?? []

describe('the header on a wide screen', () => {
  const wordmark = px(typography.match(/--hf-wordmark-font-size: clamp\([^)]*, ([\d.]+)rem\);/)?.[1])
  const [, times, parts] =
    layout.match(/--hf-logo-mark-size: calc\(var\(--hf-wordmark-font-size\) \* (\d+) \/ (\d+)\);/) ?? []
  const shield = (wordmark * Number(times)) / Number(parts)

  it('has a shield of 56px', () => {
    expect(shield).toBe(56)
  })

  it('is 76px high at the top of a page: 16px above the shield and 4px below it', () => {
    expect(page).toContain('padding-block: max(var(--hf-space-m), env(safe-area-inset-top, 0px)) var(--hf-space-xs);')
    expect(step('m') + shield + step('xs')).toBe(76)
  })
})

describe('the main menu', () => {
  const band = rule(navigation, '.hf-navigation-header')

  it('is 60px high with one row of links, with the line above them inside', () => {
    const line = Number(navigation.match(/border-block-start: (\d+)px solid var\(--hf-colour-border-on-header\);/)?.[1])

    expect(navigation).toContain('margin-block-end: calc(var(--hf-space-s) - 1px);')
    expect(band).toContain('padding-block-end: var(--hf-navigation-space-end);')
    expect(band).toContain('--hf-navigation-space-end: var(--hf-space-s);')
    expect(line + (step('s') - 1) + linkHeight(navigation, '.hf-navigation-link', 'min-block-size') + step('s')).toBe(
      60,
    )
  })
})

describe('the bar with the sub-pages, also on its own as in the admin', () => {
  it('is 48px high: 6px above and below a link of 36px', () => {
    expect(sides).toBe('5')
    expect(Number(above) + linkHeight(navigation, '.hf-navigation-sublink') + Number(above)).toBe(48)
    // No rule of the bar changes the room above or below.
    expect(rule(navigation, '.hf-page-shortcuts-list.hf-navigation-bar-list')).not.toMatch(
      /padding(-block)?(-start|-end)?:/,
    )
    expect(rule(navigation, '.hf-navigation-bar')).not.toMatch(/(?:^|\s)(?:padding|border)[\w-]*:/)
  })
})

describe('the bar "Op deze pagina"', () => {
  const link = linkHeight(shortcuts, '.hf-page-shortcuts-link')
  const below = Number(
    rule(shortcuts, '.hf-page-shortcuts .hf-page-shortcuts-list').match(/padding-block-end: (\d+)px;/)?.[1],
  )
  const line = Number(rule(shortcuts, '.hf-page-shortcuts').match(/border-block-end: (\d+)px solid/)?.[1])

  it('is 48px high, with the line under it inside', () => {
    expect(Number(above) + link + below + line).toBe(48)
  })

  it('keeps that height free above a heading that a link brings into view', () => {
    const [, rem, extra] = shortcuts.match(/--hf-shortcuts-height: calc\(([\d.]+)rem \+ (\d+)px\);/) ?? []

    expect(px(rem) + Number(extra)).toBe(48)
  })
})
