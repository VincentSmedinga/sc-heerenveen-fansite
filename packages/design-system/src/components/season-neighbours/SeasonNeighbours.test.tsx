import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SeasonNeighbours } from './SeasonNeighbours'

const previous = { href: '#vorig', season: '2004/05', stage: 'Achtste finale' }
const next = { href: '#volgend', season: '2006/07', stage: 'Tweede ronde' }

describe('SeasonNeighbours', () => {
  it('links to the previous season, all seasons and the next, in that order', () => {
    const { container } = render(<SeasonNeighbours allHref="#alle" next={next} previous={previous} />)
    const links = [...container.querySelectorAll('a')]

    expect(links.map((link) => link.getAttribute('href'))).toEqual(['#vorig', '#alle', '#volgend'])
    expect(links.map((link) => link.textContent)).toEqual([
      'Vorig seizoen: 2004/05\u00a0· Achtste finale',
      'Alle seizoenen',
      'Volgend seizoen: 2006/07\u00a0· Tweede ronde',
    ])
    expect(links[0]?.querySelector('.hf-visually-hidden')?.textContent).toBe('Vorig seizoen: ')
    expect(links[0]?.firstElementChild?.className).toBe('hf-icon-head')
    expect(links[1]?.querySelector('.hf-icon-head svg')).not.toBeNull()
    expect(links[2]?.lastElementChild?.className).toContain('hf-icon')
  })

  it('leaves a missing side out and keeps the way to all seasons', () => {
    const { container, rerender } = render(<SeasonNeighbours allHref="#alle" next={next} />)

    expect([...container.querySelectorAll('li')].map((item) => item.getAttribute('data-side'))).toEqual(['all', 'next'])

    rerender(<SeasonNeighbours allHref="#alle" previous={previous} />)

    expect([...container.querySelectorAll('li')].map((item) => item.getAttribute('data-side'))).toEqual([
      'previous',
      'all',
    ])
  })

  it('shows only the season when we do not know how far we got', () => {
    const { container } = render(<SeasonNeighbours allHref="#alle" previous={{ href: '#a', season: '1990/91' }} />)

    expect(container.querySelector('a')?.textContent).toBe('Vorig seizoen: 1990/91')
  })

  it('is a transparent card with a named navigation', () => {
    const { container } = render(<SeasonNeighbours allHref="#alle" />)

    expect(container.querySelector('nav')?.getAttribute('aria-label')).toBe('Vorig en volgend seizoen')
    expect(container.querySelector('.hf-card')).not.toBeNull()
  })
})
