import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { JumpBar } from './JumpBar'

describe('JumpBar', () => {
  it('is a navigation with a name, with a link to each part in order', () => {
    render(
      <JumpBar
        items={[
          { href: '#gegevens', label: 'Gegevens' },
          { href: '#kaarten', label: 'Kaarten' },
        ]}
        label="Onderdelen"
      />,
    )

    const nav = screen.getByRole('navigation', { name: 'Onderdelen' })

    expect([...nav.querySelectorAll('a')].map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Gegevens', '#gegevens'],
      ['Kaarten', '#kaarten'],
    ])
  })

  it('says in the name of a link how many errors the part has', () => {
    render(
      <JumpBar
        items={[
          { errors: 1, href: '#a', label: 'Opstellingen' },
          { errors: 2, href: '#b', label: 'Doelpunten' },
          { errors: 0, href: '#c', label: 'Kaarten' },
        ]}
        label="Onderdelen"
      />,
    )

    expect(screen.getByRole('link', { name: 'Opstellingen (1 fout)' })).toBeDefined()
    expect(screen.getByRole('link', { name: 'Doelpunten (2 fouten)' })).toBeDefined()
    expect(screen.getByRole('link', { name: 'Kaarten' })).toBeDefined()
  })
})

describe('jump-bar.css', () => {
  const css = readFileSync(join(import.meta.dirname, 'jump-bar.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')
  const [before, sticky] = css.split('@media (width >= 52rem) and (height >= 32rem)')

  it('sticks only on a window that is wide and high enough', () => {
    expect(before).not.toContain('position: sticky')
    expect(sticky).toMatch(/\.hf-jump-bar \{[^}]*position: sticky;/)
  })

  it('keeps the focus and the target of a link clear of the sticky bar (WCAG 2.4.11)', () => {
    expect(sticky).toMatch(
      /:root:has\(\.hf-jump-bar\) \{\s*scroll-padding-block-start:[^;]*--hf-page-header-stuck[^;]*\+ 5rem\s*\);/,
    )
    expect(sticky).toMatch(/\.hf-jump-bar ~ \* :is\([^)]*\) \{\s*scroll-margin-block-start:/)
  })
})
