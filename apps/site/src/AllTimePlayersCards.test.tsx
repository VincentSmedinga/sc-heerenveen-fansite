// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { ClubTopScorerSeason, PlayerRecords } from './all-time-players'

import { ClubTopScorersCard, ClubTopScorersTable, PlayerRecordsCard } from './AllTimePlayersCards'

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

    expect(screen.getByText('De clubtopscorer van de laatste 5 seizoenen')).toBeTruthy()
    expect(rows()).toEqual(['2004/05', '2003/04', '2002/03', '2001/02', '2000/01'])
    expect(document.querySelector('[aria-sort]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Seizoen' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Toon alle/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Alle 7 seizoenen' }).getAttribute('href')).toBe(
      '/spelers/selecties/clubtopscorers',
    )
  })

  it('has no link to the list page when it shows every season', () => {
    render(<ClubTopScorersCard {...props} seasons={seasons.slice(0, 5)} />)

    expect(screen.getByText('De clubtopscorer van 5 seizoenen')).toBeTruthy()
    expect(rows()).toHaveLength(5)
    expect(screen.queryByRole('link', { name: /^Alle/ })).toBeNull()
  })

  it('has the singular for one season', () => {
    render(<ClubTopScorersCard {...props} seasons={seasons.slice(0, 1)} />)

    expect(screen.getByText('De clubtopscorer van 1 seizoen')).toBeTruthy()
  })

  it('has for each season the bar of the list page, on the scale of all seasons', () => {
    // The most goals, 9, are of a season the card shows; 40 in a season it does not show.
    const longest = [...seasons, season('1997/98', 40, 'Iets')]

    const shares = () =>
      Object.fromEntries(
        screen.getAllByRole('rowheader').map((header) => {
          const bar = header.parentElement!.querySelector<HTMLElement>('.hf-bar')!

          return [within(header).getByRole('link').textContent, bar.style.getPropertyValue('--hf-bar-share')]
        }),
      )

    render(<ClubTopScorersCard {...props} seasons={longest} />)
    const onCard = shares()

    cleanup()
    render(<ClubTopScorersTable {...props} seasons={longest} />)
    const onPage = shares()

    expect(onCard['Doelpunten van 2003/04']).toBe('22.5')
    expect(onPage).toMatchObject(onCard)
    expect(onPage['Doelpunten van 1997/98']).toBe('100')
  })

  it('aligns the goals to the end, their header too', () => {
    render(<ClubTopScorersCard {...props} seasons={seasons} />)

    const [, , goals] = screen.getAllByRole('columnheader')

    expect(goals!.className).toBe('hf-numeric hf-data-table-bar-wide')
    expect(screen.getAllByRole('rowheader')[0]!.parentElement!.lastElementChild!.className).toBe(
      'hf-numeric hf-data-table-bar-wide',
    )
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
    // The bar stays with its number: 9 goals is the longest one.
    expect(document.querySelector<HTMLElement>('tbody .hf-bar')!.style.getPropertyValue('--hf-bar-share')).toBe('100')
  })
})

describe('PlayerRecordsCard', () => {
  afterEach(cleanup)

  it('makes the name of a holder with a page a link, and only that one (#2801)', () => {
    const entry = (surname: string, href?: string) => ({
      id: surname,
      scorer: { givenName: 'Pier', href, player: surname, surname },
      season: '2004/05',
    })
    const records: PlayerRecords = {
      fastest: { entries: [entry('Dijk', '/spelers/pier-dijk'), entry('Berg')], value: 1 },
    }

    render(<PlayerRecordsCard competition="all" matches={[]} recordHrefs={new Map()} records={records} />)

    expect(screen.getByRole('link', { name: /Dijk/ }).getAttribute('href')).toBe('/spelers/pier-dijk')
    expect(screen.queryByRole('link', { name: /Berg/ })).toBeNull()
  })
})
