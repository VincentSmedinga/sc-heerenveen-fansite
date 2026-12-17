import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MatchNeighbours } from './MatchNeighbours'

describe('MatchNeighbours', () => {
  it('links to both matches, the arrow in front of the previous and behind the next, with hidden words for a screen reader', () => {
    const { container } = render(
      <MatchNeighbours
        next={{ club: 'Voorbeeld United', goalsAgainst: 1, goalsFor: 1, home: false, href: '/b' }}
        previous={{ club: 'Testdorp FC', goalsAgainst: 1, goalsFor: 2, home: true, href: '/a' }}
      />,
    )
    const links = container.querySelectorAll('a')

    expect(links).toHaveLength(2)
    expect(links[0]?.getAttribute('href')).toBe('/a')
    expect(links[0]?.textContent).toBe('Vorige wedstrijd: Testdorp FC thuis 2–1, 2 tegen 1, gewonnen')
    expect(links[0]?.textContent).not.toContain('(')
    expect(links[0]?.querySelector('.hf-visually-hidden')?.textContent).toBe('Vorige wedstrijd: ')
    expect(links[0]?.firstElementChild?.className).toBe('hf-icon-head')
    expect(links[1]?.getAttribute('href')).toBe('/b')
    expect(links[1]?.textContent).toBe('Volgende wedstrijd: Voorbeeld United uit 1–1, 1 tegen 1, gelijkgespeeld')
    expect(links[1]?.lastElementChild?.className).toBe('hf-icon-tail')
  })

  it('colours the result by the outcome for sc Heerenveen, with the home club first, and hides the words from the eye', () => {
    const { container } = render(
      <MatchNeighbours previous={{ club: 'Testdorp FC', goalsAgainst: 3, goalsFor: 0, home: false, href: '/a' }} />,
    )

    // We lost 0–3 away: the home club, Testdorp FC, comes first.
    expect(container.querySelector('.hf-short-match-result.hf-short-match-loss')?.textContent).toBe(
      '3–0, 3 tegen 0, verloren',
    )
    expect(container.querySelector('.hf-short-match-result [aria-hidden="true"]')?.textContent).toBe('3–0')
    expect(container.querySelectorAll('.hf-visually-hidden')[1]?.textContent).toBe(', 3 tegen 0, verloren')
  })

  it('says neutraal on a match on neutral ground, and a screen reader hears op neutraal terrein (#1855)', () => {
    const { container } = render(
      <MatchNeighbours
        next={{ club: 'Testdorp FC', home: true, href: '/b', neutral: true, state: 'zo 1 nov' }}
        previous={{ club: 'FC Twente', goalsAgainst: 0, goalsFor: 1, home: true, href: '/a', neutral: true }}
      />,
    )
    const links = container.querySelectorAll('a')

    // The eye reads "neutraal"; a screen reader reads "op neutraal terrein" instead.
    expect([...links[0]!.querySelectorAll('[aria-hidden="true"]')].map((item) => item.textContent)).toContain(
      'neutraal',
    )
    expect(links[0]?.textContent).toContain('FC Twente neutraalop neutraal terrein 1–0')
    expect(links[1]?.textContent).toBe('Volgende wedstrijd: Testdorp FC op neutraal terrein zo 1 nov')
    expect(container.textContent).not.toMatch(/thuis|\buit\b/u)
  })

  it('follows the shoot-out when there was one', () => {
    const { container } = render(
      <MatchNeighbours
        previous={{
          club: 'Testdorp FC',
          goalsAgainst: 1,
          goalsFor: 1,
          home: true,
          href: '/a',
          penaltiesAgainst: 5,
          penaltiesFor: 4,
        }}
      />,
    )

    expect(container.querySelector('.hf-short-match-loss')).not.toBeNull()
    expect(container.querySelectorAll('.hf-visually-hidden')[1]?.textContent).toBe(
      ', 1 tegen 1, na strafschoppen 4 tegen 5, verloren',
    )
  })

  it('shows the day, a word or nothing coloured for a match without a result', () => {
    const { container } = render(
      <MatchNeighbours
        next={{ club: 'Voorbeeld United', home: false, href: '/b', state: 'zo 1 nov', stateDateTime: '2026-11-01' }}
        previous={{ club: 'Testdorp FC', home: true, href: '/a', state: 'Uitgesteld' }}
      />,
    )

    expect(container.querySelector('time')?.getAttribute('datetime')).toBe('2026-11-01')
    expect(container.textContent).toBe(
      'Vorige wedstrijd: Testdorp FC thuis UitgesteldVolgende wedstrijd: Voorbeeld United uit zo 1 nov',
    )
    expect(container.querySelector('.hf-short-match')).toBeNull()
  })

  it('shows a match without a page as text with the same build, and leaves a missing side out', () => {
    const { container } = render(
      <MatchNeighbours next={{ club: 'Testdorp FC', goalsAgainst: 0, goalsFor: 0, home: true }} />,
    )

    expect(container.querySelector('a')).toBeNull()
    expect(container.querySelectorAll('li')).toHaveLength(1)
    expect(container.querySelector('li')?.getAttribute('data-side')).toBe('next')
    expect(container.textContent).toBe('Volgende wedstrijd: Testdorp FC thuis 0–0, 0 tegen 0, gelijkgespeeld')
  })

  it('is a transparent card with a named navigation', () => {
    const { container } = render(<MatchNeighbours previous={{ club: 'A', goalsAgainst: 0, goalsFor: 1, home: true }} />)

    expect(container.querySelector('nav')?.getAttribute('aria-label')).toBe('Vorige en volgende wedstrijd')
    expect(container.querySelector('.hf-card')).not.toBeNull()
  })
})
