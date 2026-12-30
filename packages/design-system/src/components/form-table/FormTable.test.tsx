import { fireEvent, screen, within } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { FormTable, type FormTableClub } from './FormTable'

const win = { label: 'winst', mark: 'W', tone: 'positive' } as const
const loss = { label: 'verlies', mark: 'V', tone: 'negative' } as const
const match = {
  date: '2026-10-24',
  dateText: '24 okt 2026',
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  id: 1,
  mark: win,
  opponent: 'Testclub',
}

const clubs: FormTableClub[] = [
  {
    club: 'Voorbeeld United',
    goalsAgainst: 4,
    goalsFor: 3,
    matches: [
      { ...match, href: '/wedstrijden/een' },
      { ...match, goalsAgainst: 3, goalsFor: 0, home: false, id: 2, mark: loss },
    ],
    points: 3,
  },
  {
    club: 'Testclub',
    goalsAgainst: 2,
    goalsFor: 1,
    matches: [{ ...match, goalsAgainst: 2, goalsFor: 1, id: 3, mark: loss, opponent: 'Voorbeeld United' }],
    points: 0,
  },
]

const table = () => <FormTable caption="De vorm" clubs={clubs} />

const button = (club: string) => screen.getByRole('button', { name: `Wedstrijden van ${club}` })

describe('FormTable', () => {
  it('is a table with a caption, column headers and the club as the header of its row', () => {
    render(table())

    expect(screen.getByRole('table', { name: 'De vorm' })).toBeTruthy()
    expect(screen.getAllByRole('columnheader').map((head) => head.textContent)).toEqual([
      'Club',
      'vorm',
      'punten',
      'doelpunten',
      'wedstrijden',
    ])
    const row = screen.getByRole('row', { name: /^Voorbeeld United winst, verlies 3 3–4/u })

    expect(within(row).getByRole('rowheader').textContent).toContain('Voorbeeld United')
  })

  it('has a legend that says what the goals are', () => {
    render(table())

    expect(document.querySelector('.hf-bar-legend')?.textContent).toContain('doelpunten (voor–tegen)')
  })

  it('opens the matches of each club on its own, both closed at first', () => {
    render(table())
    const ours = button('Voorbeeld United')
    const theirs = button('Testclub')
    const panel = (toggle: HTMLElement) => document.getElementById(toggle.getAttribute('aria-controls')!)!

    expect(ours.getAttribute('aria-expanded')).toBe('false')
    expect(panel(ours).hidden).toBe(true)
    expect(panel(theirs).hidden).toBe(true)

    fireEvent.click(ours)

    expect(ours.getAttribute('aria-expanded')).toBe('true')
    expect(panel(ours).hidden).toBe(false)
    expect(panel(theirs).hidden).toBe(true)
    // The row under the arrow is the next one.
    expect(panel(ours).previousElementSibling).toBe(ours.closest('tr'))

    fireEvent.click(ours)

    expect(panel(ours).hidden).toBe(true)
  })

  it('shows each match as a Match told for the club of the row, and links only with a page', () => {
    render(table())
    fireEvent.click(button('Voorbeeld United'))
    const [first, second] = within(screen.getByRole('list', { name: 'Wedstrijden van Voorbeeld United' })).getAllByRole(
      'listitem',
    )

    expect(first?.textContent).toContain('24 okt 2026')
    expect(first?.textContent).toContain('Voorbeeld United 2–12 tegen 1, winst Testclub')
    expect(second?.textContent).toContain('Testclub 3–03 tegen 0, verlies Voorbeeld United')
    // The colour of the result is that of the club of the row, and no mark stands beside it.
    expect(first?.querySelector('.hf-match-score')?.classList).toContain('hf-match-win')
    expect(second?.querySelector('.hf-match-score')?.classList).toContain('hf-match-loss')
    expect(second?.querySelector('.hf-mark-row-mark')).toBeNull()
    expect(within(first!).getByRole('link').getAttribute('href')).toBe('/wedstrijden/een')
    expect(within(second!).queryByRole('link')).toBeNull()
  })

  it('has no arrow and shows the matches as the server sends it, without JavaScript', () => {
    const html = renderToStaticMarkup(table())

    expect(html).not.toContain('<button')
    expect(html).not.toContain('hidden=""')
    expect(html).toContain('Voorbeeld United')
  })
})
