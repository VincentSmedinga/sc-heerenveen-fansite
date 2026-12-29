import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, role, scale } from '../../tokens/colourRoles'
import { pompebledPath, pompebledRotation } from '../logo/Pompebled'
import { Winner } from './Winner'
import { winnerMarks } from './winnerMarkPaths'

describe('Winner', () => {
  it('shows the label, the name and the line, in that order', () => {
    const { container } = render(
      <Winner average="7,8" label="Uitblinker vorige wedstrijd" line="Thuis tegen Testclub, 3–1" name="Testspeler A" />,
    )

    expect(container.querySelector('.hf-winner-text')?.textContent).toBe(
      'Uitblinker vorige wedstrijdTestspeler AThuis tegen Testclub, 3–1',
    )
  })

  it('has the average as text, with "gemiddeld cijfer" for a screen reader', () => {
    const { container } = render(<Winner average="7,8" label="Útblinker" name="Testspeler A" />)
    const badge = container.querySelector('.hf-winner-badge')

    expect(badge?.textContent).toBe('Gemiddeld cijfer 7,8')
    expect(badge?.querySelector('.hf-visually-hidden')?.textContent).toBe('Gemiddeld cijfer ')
  })

  it.each(['default', 'compact'] as const)('has the large mark under the average in the %s look', (appearance) => {
    const { container } = render(<Winner appearance={appearance} average="7,8" label="Útblinker" name="Testspeler A" />)
    const mark = container.querySelector('.hf-winner-badge svg')

    expect(mark?.getAttribute('class')).toBe('hf-winner-mark hf-winner-mark-large')
    expect(mark?.getAttribute('aria-hidden')).toBe('true')
    expect(mark?.getAttribute('viewBox')).toBe(winnerMarks.large.viewBox)
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('leaves the line out when there is none or it is empty', () => {
    const { container, rerender } = render(<Winner average="7,8" label="Útblinker" name="Testspeler A" />)

    expect(container.querySelector('.hf-winner-line')).toBeNull()
    rerender(<Winner average="7,8" label="Útblinker" line="" name="Testspeler A" />)
    expect(container.querySelector('.hf-winner-line')).toBeNull()
  })

  it('shows the label above the name in the default look', () => {
    const { container } = render(<Winner average="7,8" label="Uitblinker van de wedstrijd" name="Testspeler A" />)

    expect(container.querySelector('.hf-winner-label')?.textContent).toBe('Uitblinker van de wedstrijd')
  })

  it('has a label only for a screen reader in the compact look', () => {
    const { container } = render(
      <Winner appearance="compact" average="7,8" label="Uitblinker van de wedstrijd" name="Testspeler A" />,
    )

    expect(container.querySelector('.hf-winner-compact')).not.toBeNull()
    expect(container.querySelector('.hf-winner-label')).toBeNull()
    expect(container.querySelector('.hf-winner-text .hf-visually-hidden')?.textContent).toBe(
      'Uitblinker van de wedstrijd',
    )
  })

  it('is gold only when asked, with the same content', () => {
    const { container, rerender } = render(<Winner average="7,8" label="Útblinker" name="Testspeler A" />)
    const plain = container.innerHTML

    expect(container.querySelector('.hf-winner-gold')).toBeNull()
    rerender(<Winner average="7,8" gold label="Útblinker" name="Testspeler A" />)
    expect(container.querySelector('.hf-winner-gold')).not.toBeNull()
    expect(container.innerHTML.replace(' hf-winner-gold', '')).toBe(plain)
  })

  it('passes other props to the outer element', () => {
    const { container } = render(
      <Winner average="7,8" className="extra" data-extra="1" label="Útblinker" name="Testspeler A" />,
    )
    const outer = container.firstElementChild as HTMLElement

    expect(outer.className).toContain('hf-winner')
    expect(outer.className).toContain('extra')
    expect(outer.getAttribute('data-extra')).toBe('1')
  })
})

const css = readFileSync(join(import.meta.dirname, 'winner.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

const tokens = readFileSync(join(import.meta.dirname, '../../tokens/colour.css'), 'utf8')

describe('Winner.Mark', () => {
  const leafOf = (svg: Element) => svg.querySelector('g')

  it('is the small mark by default: the tilted leaf of the crest with eleven dots, hidden', () => {
    const { container } = render(<Winner.Mark />)
    const mark = container.querySelector('svg')!

    expect(mark.getAttribute('class')).toBe('hf-winner-mark hf-winner-mark-small')
    expect(mark.getAttribute('aria-hidden')).toBe('true')
    expect(mark.getAttribute('focusable')).toBe('false')
    expect(leafOf(mark)?.getAttribute('transform')).toBe(`rotate(${pompebledRotation})`)
    expect([...leafOf(mark)!.querySelectorAll('path')].map((path) => path.getAttribute('d'))).toEqual([
      pompebledPath,
      pompebledPath,
    ])
    expect(mark.querySelector('.hf-winner-mark-beams')?.getAttribute('d')?.match(/M/g)).toHaveLength(11)
    expect(container.textContent).toBe('')
  })

  it('has twelve beams in the large form, long and short in turn', () => {
    const { container } = render(<Winner.Mark appearance="large" />)
    const beams = container.querySelector('.hf-winner-mark-beams')!.getAttribute('d')!
    const lengths = [...beams.matchAll(/M([-\d.]+),([-\d.]+)L([-\d.]+),([-\d.]+)/g)].map(([, x1, y1, x2, y2]) =>
      Math.hypot(Number(x2) - Number(x1), Number(y2) - Number(y1)),
    )

    expect(lengths).toHaveLength(12)
    lengths.forEach((length, index) => expect(length).toBeCloseTo(index % 2 === 0 ? 4.4 : 1.2, 1))
  })
})

describe('the look of a Winner', () => {
  it('takes its colours from colour roles, never from a scale', () => {
    expect(css).not.toMatch(/var\(--hf-colour-(?:blue|grey|red|steel|sand)-/)
  })

  it('puts the text under the mark where the box is narrow, by the width of the box', () => {
    expect(css).toContain('container-type: inline-size;')
    expect(css).toMatch(/@container hf-winner \(inline-size < /)
  })

  it('has a mark of 6rem with the grade in the size of a level 2 heading', () => {
    expect(css).toContain('--hf-winner-badge-size: 6rem;')
    expect(css).toMatch(/\.hf-winner-average \{[^}]*font-size: var\(--hf-heading-2-font-size\);/)
  })

  it('has a mark of 4.5rem beside the text in the compact look, with the grade in the figure size', () => {
    expect(css).toMatch(/\.hf-winner-compact \{\s*\.hf-winner-body \{[^}]*flex-direction: row;/)
    expect(css).toMatch(/\.hf-winner-compact \{[\s\S]*?--hf-winner-badge-size: 4\.5rem;/)
    expect(css).toMatch(/\.hf-winner-compact \{[\s\S]*?font-size: var\(--hf-figure-font-size\);/)
  })

  it('has a small mark of 1.25rem, never under 1rem', () => {
    expect(css).toMatch(/\.hf-winner-mark \{\s*block-size: 1\.25rem;\s*flex: none;\s*inline-size: 1\.25rem;/)
  })

  it('draws a red leaf with a white rim and blue beams, the leaf the same in both themes', () => {
    expect(css).toMatch(/\.hf-winner-mark-leaf \{\s*fill: var\(--hf-colour-background-badge\);/)
    expect(css).toMatch(/\.hf-winner-mark-rim \{[^}]*stroke: var\(--hf-colour-text-on-badge\);/)
    expect(css).toMatch(
      /\.hf-winner-mark-beams \{[^}]*stroke: var\(--hf-winner-beam-colour, var\(--hf-colour-badge-beam\)\);/,
    )
    expect(tokens).toContain('--hf-colour-background-badge: var(--hf-colour-red-600);')
    expect(tokens).toContain('--hf-colour-text-on-badge: var(--hf-colour-white);')
    expect(role('badge-beam')).toEqual({ dark: scale('blue-300'), light: scale('blue-700') })
  })

  it('draws gold beams for a gold Winner, a brighter yellow in dark, and leaves the rest', () => {
    expect(css).toMatch(/\.hf-winner-gold \{\s*--hf-winner-beam-colour: var\(--hf-colour-badge-beam-gold\);\s*\}/)
    expect(role('badge-beam-gold')).toEqual({ dark: scale('yellow-400'), light: scale('yellow-600') })
    expect(fallback('badge-beam-gold')).toBe(scale('yellow-600'))
    // Forced colours set the stroke itself, so gold looks like blue there.
    expect(css.slice(css.indexOf('@media (forced-colors: active)'))).not.toContain('gold')
  })

  it('draws an outline of the large leaf and a solid small one in forced colours', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))

    expect(forced).toMatch(/\.hf-winner-mark-beams \{\s*stroke: CanvasText;/)
    expect(forced).toMatch(/\.hf-winner-mark-large \{[\s\S]*?\.hf-winner-mark-leaf \{\s*fill: none;/)
    expect(forced).toMatch(/\.hf-winner-mark-small \{[\s\S]*?\.hf-winner-mark-leaf \{\s*fill: CanvasText;/)
  })

  it('has a grade that reaches 4.5:1 on the leaf', () => {
    expect(contrast(scale('white'), scale('red-600'))).toBeGreaterThanOrEqual(4.5)
  })

  describe.each(['badge-beam', 'badge-beam-gold'])('%s', (colour) => {
    it.each(['surface', 'surface-strong', 'surface-soft', 'surface-warm', 'zebra', 'pitch'])(
      'reaches 3:1 on the %s background, in light and in dark',
      (surface) => {
        const beam = role(colour)
        const background = role(`background-${surface}`)

        expect(contrast(beam.light, background.light)).toBeGreaterThanOrEqual(3)
        expect(contrast(beam.dark, background.dark)).toBeGreaterThanOrEqual(3)
      },
    )
  })

  it('has a leaf that reaches 3:1 on the light surfaces, and a rim that does where the leaf does not', () => {
    for (const surface of ['surface', 'surface-strong', 'surface-soft', 'surface-warm', 'zebra', 'pitch']) {
      const background = role(`background-${surface}`)

      expect(contrast(scale('red-600'), background.light), surface).toBeGreaterThanOrEqual(3)
      expect(contrast(scale('white'), background.dark), surface).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(['light', 'dark'] as const)('has text that reaches 4.5:1 on the surfaces in %s', (theme) => {
    for (const surface of ['surface', 'surface-soft', 'surface-strong']) {
      for (const text of ['text-accent', 'text-heading', 'text-secondary']) {
        expect(contrast(role(text)[theme], role(`background-${surface}`)[theme])).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
