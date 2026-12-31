import { cleanup, render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { PlaceContenders, type PlaceContest } from './PlaceContenders'

afterEach(cleanup)

const places: PlaceContest[] = [
  {
    label: 'Rechtsback',
    players: [
      { lead: 'T.', name: { givenName: 'Test', href: '/spelers/test-demo', surname: 'Demo' }, starts: 9 },
      { name: { givenName: 'Sam', surname: 'Proef' }, starts: 5 },
      { name: { givenName: 'Jan', surname: 'Model' }, starts: 2 },
      { name: { givenName: 'Wim', surname: 'Schets' }, starts: 1 },
    ],
  },
]

describe('PlaceContenders', () => {
  it('has a level 3 heading and a list with the surnames and counts for each place', () => {
    render(<PlaceContenders places={places} settled={[]} />)

    expect(screen.getByRole('heading', { level: 3, name: 'Rechtsback' })).toBeTruthy()
    expect(
      within(screen.getByRole('list'))
        .getAllByRole('listitem')
        .map((item) => item.textContent.trim()),
    ).toEqual(['T. Demo 9', 'Proef 5', 'Model 2', 'Schets 1'])
    expect(screen.getByRole('link', { name: 'T. Demo' }).getAttribute('href')).toBe('/spelers/test-demo')
    expect(screen.queryByRole('link', { name: 'Proef' })).toBeNull()
    expect(screen.queryByText('Vast op hun plek')).toBeNull()
  })

  it('draws a bar that is hidden from a screen reader, with a number in every part', () => {
    const { container } = render(<PlaceContenders places={places} settled={[]} />)
    const bar = container.querySelector('.hf-split-bar')!
    const parts = [...bar.children]

    expect(bar.getAttribute('aria-hidden')).toBe('true')
    expect(parts.map((part) => part.textContent)).toEqual(['9', '5', '2', '1'])
    expect(parts.map((part) => part.className.match(/tone-([a-z-]+)/u)![1])).toEqual([
      'substituted',
      'came-on',
      'theirs',
      'theirs',
    ])
  })

  it('lists the settled players without counts under their own heading', () => {
    render(<PlaceContenders places={places} settled={[{ name: { surname: 'Kopie' } }]} />)

    const settled = screen.getByRole('heading', { name: 'Vast op hun plek' }).parentElement!

    expect(within(settled).getByRole('listitem').textContent).toBe('Kopie')
  })

  it('draws nothing without a place with competition', () => {
    const { container } = render(<PlaceContenders places={[]} settled={[{ name: { surname: 'Kopie' } }]} />)

    expect(container.childElementCount).toBe(0)
  })
})

describe('place-contenders.css', () => {
  const css = readFileSync(join(import.meta.dirname, 'place-contenders.css'), 'utf8')

  it('writes the heading of a place in the regular weight and the colour of the text', () => {
    expect(css).toMatch(/\.hf-place-contenders-heading \{[^}]*color: var\(--hf-colour-text-default\);/u)
    expect(css).toMatch(/\.hf-place-contenders-heading \{[^}]*font-weight: var\(--hf-body-font-weight\);/u)
  })

  it('breaks a name inside a word only when it is wider than the line', () => {
    expect(css).toMatch(/\.hf-dot-part \{\s*overflow-wrap: break-word;/u)
  })
})
