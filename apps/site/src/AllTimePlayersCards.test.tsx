// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { ClubTopScorerSeason } from './all-time-players'

import { ClubTopScorersCard, ClubTopScorersTable } from './AllTimePlayersCards'

const scorer = (surname: string) => ({
  givenName: 'Pier',
  goals: 0,
  id: surname,
  player: surname,
  position: 1,
  surname,
})

const season = (name: string, goals: number, ...surnames: [string, ...string[]]): ClubTopScorerSeason => {
  const [first, ...rest] = surnames

  return { goals, incomplete: false, players: [scorer(first), ...rest.map(scorer)], season: name }
}

// Seven seasons, the newest first. The row of 2003/04 has two players: it stands where its
// first player, Berg, stands, and not where the second, Aal, would.
const seasons = [
  season('2004/05', 5, 'Dijk'),
  season('2003/04', 9, 'Berg', 'Aal'),
  season('2002/03', 7, 'Cool'),
  season('2001/02', 3, 'Evers'),
  season('2000/01', 4, 'Faber'),
  season('1999/00', 6, 'Gerritsen'),
  season('1998/99', 8, 'Hof'),
]

const props = { competition: 'all', current: '2026/27', matches: [], path: '/spelers/doelpunten' } as const

/** The seasons of the rows of the table, from the first down. */
const rows = () =>
  screen
    .getAllByRole('rowheader')
    .map((header) => within(header).getByRole('link').textContent.replace('Doelpunten van ', ''))

afterEach(cleanup)

describe('ClubTopScorersCard', () => {
  it('shows the five newest seasons, does not sort, and links to the list page with all of them', () => {
    render(<ClubTopScorersCard {...props} seasons={seasons} />)

    expect(rows()).toEqual(['2004/05', '2003/04', '2002/03', '2001/02', '2000/01'])
    expect(document.querySelector('[aria-sort]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Seizoen' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Toon alle/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Alle 7 seizoenen' }).getAttribute('href')).toBe(
      '/spelers/historie/clubtopscorers',
    )
  })

  it('has no link to the list page when it shows every season', () => {
    render(<ClubTopScorersCard {...props} seasons={seasons.slice(0, 5)} />)

    expect(rows()).toHaveLength(5)
    expect(screen.queryByRole('link', { name: /^Alle/ })).toBeNull()
  })
})

describe('ClubTopScorersTable', () => {
  it('sorts on the season, the player and the goals, a shared place on the family name of the first', () => {
    render(<ClubTopScorersTable {...props} seasons={seasons} />)

    fireEvent.click(screen.getByRole('button', { name: 'Seizoen' }))
    expect(rows()[0]).toBe('1998/99')

    fireEvent.click(screen.getByRole('button', { name: 'Speler' }))
    expect(rows()).toEqual(['2003/04', '2002/03', '2004/05', '2001/02', '2000/01', '1999/00', '1998/99'])

    fireEvent.click(screen.getByRole('button', { name: 'doelpunten' }))
    expect(rows().slice(0, 3)).toEqual(['2003/04', '1998/99', '2002/03'])
  })
})
