import { render, screen } from '@testing-library/react'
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
