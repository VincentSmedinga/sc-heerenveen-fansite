import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, mixOn, role, scale } from './colourRoles'

const colour = readFileSync(join(import.meta.dirname, 'colour.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

// The page and the four surfaces of a card, from the darkest to the lightest, in dark.
const steps = ['page', 'surface-soft', 'surface', 'surface-strong', 'surface-warm'] as const
const surfaces = ['surface', 'surface-strong', 'surface-soft', 'surface-warm'] as const

const dark = (name: string) => role(`background-${name}`).dark

describe('the four surfaces of a card in dark', () => {
  it('make soft a mix of blue-950 and blue-900, half and half, and no new step of the scale', () => {
    expect(colour).toMatch(
      /--hf-colour-background-surface-soft: light-dark\(\s*var\(--hf-colour-blue-50\),\s*color-mix\(in srgb, var\(--hf-colour-blue-950\) 50%, var\(--hf-colour-blue-900\)\)\s*\);/u,
    )
    expect(role('background-surface-soft').light).toBe(scale('blue-50'))
  })

  it('take the other surfaces from the scale: white blue-900, strong blue-800, warm blue-700', () => {
    expect(role('background-surface').dark).toBe(scale('blue-900'))
    expect(role('background-surface-strong').dark).toBe(scale('blue-800'))
    expect(role('background-surface-warm').dark).toBe(scale('blue-700'))
    expect(role('background-page').dark).toBe(scale('blue-950'))
  })

  it.each(steps.slice(1).map((name, index) => [steps[index] ?? 'page', name] as const))(
    'make %s darker than %s by at least 1,05:1, so no two surfaces are the same again',
    (before, after) => {
      expect(contrast(dark(after), dark(before))).toBeGreaterThanOrEqual(1.05)
      // Lighter, not only different: the more a card matters, the lighter it is.
      expect(contrast(dark(after), scale('white'))).toBeLessThan(contrast(dark(before), scale('white')))
    },
  )

  it('keeps the steps as they were measured, against the page and between neighbours', () => {
    expect(steps.slice(1).map((name) => contrast(dark(name), dark('page')).toFixed(2))).toEqual([
      '1.07',
      '1.16',
      '1.47',
      '1.95',
    ])
  })

  it('does not change a surface, a border or a line in light', () => {
    expect(role('background-surface').light).toBe(scale('white'))
    expect(role('background-surface-strong').light).toBe(scale('blue-100'))
    expect(role('background-surface-warm').light).toBe(scale('sand-100'))
    expect(role('border-surface-warm').light).toBe(scale('sand-300'))
    expect(role('line-darker-surface-warm').light).toBe(scale('sand-400'))
    expect(role('text-link-visited').light).toBe(scale('grey-600'))
    expect(role('chart-line-edge').light).toBe(scale('white'))
  })
})

describe('the visited link in dark', () => {
  it('is grey-300, a step lighter than before, because grey-400 only reaches 3,68:1 on the warm surface', () => {
    expect(role('text-link-visited').dark).toBe(scale('grey-300'))
  })

  it.each(surfaces)('reaches 4,5:1 on the surface %s', (name) => {
    expect(contrast(role('text-link-visited').dark, dark(name))).toBeGreaterThanOrEqual(4.5)
  })

  it('reaches 4,5:1 on the page too', () => {
    expect(contrast(role('text-link-visited').dark, dark('page'))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('the edge round the line of a bar chart in dark', () => {
  it('is the colour of the warm surface, the lightest one a chart sits on', () => {
    expect(role('chart-line-edge').dark).toBe(role('background-surface-warm').dark)
  })

  // The bars of a draw: the colour of a draw at 80% over the surface.
  it.each(surfaces)('reaches 3:1 against the bars of a draw on the surface %s', (name) => {
    const bar = mixOn(role('outcome-draw-fill').dark, dark(name), 0.8)

    expect(contrast(role('chart-line-edge').dark, bar)).toBeGreaterThanOrEqual(3)
  })
})

describe('the soft button on a warm card in dark', () => {
  it('has the colour of the surface as its fill, so its border reaches 3:1 and carries the button', () => {
    expect(role('background-button-soft').dark).toBe(role('background-surface-warm').dark)
    expect(contrast(role('border-button-soft').dark, dark('surface-warm'))).toBeGreaterThanOrEqual(3)
  })
})
