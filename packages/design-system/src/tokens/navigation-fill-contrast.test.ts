import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { type Channels, contrast, mixOn, role, scale } from './colourRoles'

/*
 * A link in the navigation has a fill when it is pressed and when it has the focus, the same
 * quiet step on every level. This test reads each fill from colour.css and measures it on the
 * bar it lies on.
 */
const colour = readFileSync(join(import.meta.dirname, 'colour.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

/** `color-mix(in srgb, var(a) n%, var(b) or transparent)`, on the bar. */
const paint = (value: string, bar: string): Channels => {
  const [, top = '', share = '', under = ''] =
    value.match(/color-mix\(\s*in srgb,\s*var\(--hf-colour-([a-z0-9-]+)\) (\d+)%,\s*([^)]*\)|transparent)\s*\)/) ?? []
  const below = under === 'transparent' ? bar : scale(under.replace(/^var\(--hf-colour-|\)$/g, ''))

  expect(top, value).not.toBe('')

  return mixOn(scale(top), below, Number(share) / 100)
}

/** The light and the dark value of a fill, which may be one value for both. */
const fill = (name: string) => {
  const body = colour.match(new RegExp(`--hf-colour-background-${name}: ([^;]*);`))?.[1] ?? ''
  const inner = body.match(/^light-dark\((.*)\)$/s)?.[1]
  // The two values are each a color-mix(), so the second one starts at the last one.
  const at = inner?.lastIndexOf('color-mix(') ?? 0

  return inner ? { dark: inner.slice(at), light: inner.slice(0, at) } : { dark: body, light: body }
}

type Level = {
  bar: string
  fill: string
  /** The red line of the current page that lies on the fill. */
  line?: string
  ring: 'focus' | 'focus-on-header'
  /** The role of the text of a link, in each theme. */
  text: string
}

const levels: Level[] = [
  { bar: 'header', fill: 'header-pressed', line: 'accent-on-header', ring: 'focus-on-header', text: 'text-on-header' },
  { bar: 'submenu', fill: 'submenu-pressed', ring: 'focus-on-header', text: 'text-on-header' },
  { bar: 'surface-strong', fill: 'submenu-light-pressed', ring: 'focus', text: 'text-link' },
  { bar: 'shortcuts', fill: 'shortcuts-pressed', line: 'accent-shortcuts', ring: 'focus', text: 'text-shortcuts-link' },
  { bar: 'footer', fill: 'footer-pressed', ring: 'focus', text: 'text-link' },
]

// A role that is one scale colour in both themes, or a light-dark() of two.
const themed = (name: string, theme: 'dark' | 'light') => {
  // The block for browsers without light-dark() repeats a role of two as one value.
  const same = colour.match(new RegExp(`--hf-colour-${name}: var\\(--hf-colour-([a-z0-9-]+)\\);`))?.[1]

  return colour.includes(`--hf-colour-${name}: light-dark(`) ? role(name)[theme] : scale(same ?? '')
}

describe.each(levels)('the fill of a link on $bar', ({ bar, fill: name, line, ring, text }) => {
  it.each(['light', 'dark'] as const)('is a quiet step that keeps the text, the ring and the line in %s', (theme) => {
    const under = role(`background-${bar}`)[theme]
    const painted = paint(fill(name)[theme], under)

    expect(contrast(painted, under)).toBeGreaterThanOrEqual(1.25)
    expect(contrast(painted, under)).toBeLessThanOrEqual(1.35)
    expect(contrast(themed(text, theme), painted)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(themed(ring, theme), painted)).toBeGreaterThanOrEqual(3)
    expect(contrast(themed(ring, theme), under)).toBeGreaterThanOrEqual(3)
    if (line) expect(contrast(themed(line, theme), painted)).toBeGreaterThanOrEqual(3)
  })
})

// The footer has stripes of its own over its background, and the see-through fill lies on them.
describe('the fill of a link in the footer, over the stripes', () => {
  it.each(['light', 'dark'] as const)('stays a step off the stripe in %s', (theme) => {
    const value = colour.match(/--hf-colour-background-stripe-footer: light-dark\(([^;]*)\);/)?.[1] ?? ''
    const at = value.lastIndexOf('color-mix(')
    const stripe = paint(theme === 'light' ? value.slice(0, at) : value.slice(at), role('background-footer')[theme])
    const hex = `#${stripe.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')}`
    const painted = paint(fill('footer-pressed')[theme], hex)

    expect(contrast(painted, hex)).toBeGreaterThanOrEqual(1.25)
    expect(contrast(painted, hex)).toBeLessThanOrEqual(1.35)
    expect(contrast(themed('text-link', theme), painted)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(themed('focus', theme), painted)).toBeGreaterThanOrEqual(3)
  })
})
