import type { PublicMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { textSortName } from './player-name'
import { dutchRefereesOf, refereeCountOf, surnameOf } from './referees'

const match = (referee: null | string, goalsFor: number, goalsAgainst: number, extra = {}) =>
  ({
    competition: 'Eredivisie',
    goalsAgainst,
    goalsFor,
    penaltiesAgainst: null,
    penaltiesFor: null,
    referee,
    refereeCountry: null,
    refereeFamilyName: referee === null ? null : textSortName(referee),
    refereeGivenName: null,
    season: '2001/02',
    status: 'played',
    ...extra,
  }) as unknown as PublicMatch & { season: string }

const times = (count: number, referee: string, extra = {}) =>
  Array.from({ length: count }, () => match(referee, 1, 0, extra))

const matches = [
  match('Bas Nijhuis', 2, 1),
  match('Bas Nijhuis', 1, 1, { season: '2004/05' }),
  match('Danny Makkelie', 0, 1),
  match('Danny Makkelie', 3, 0),
  match('Pol van Boekel', 1, 0),
  match(null, 1, 0),
  match('Bas Nijhuis', 4, 0, { status: 'scheduled' }),
  match('Ruud Bossen', 2, 0, { competition: 'KNVB Beker' }),
  match('Kevin Blom', 2, 0, { competition: 'Nacompetitie' }),
  match('Stuart Attwell', 2, 0, { competition: 'UEFA Cup' }),
]

describe('dutchRefereesOf', () => {
  it('counts the matches under each referee, the most matches first, then the family name', () => {
    expect(dutchRefereesOf(matches, 'all').rows.map(({ name, played, position }) => [position, name, played])).toEqual([
      [1, 'Danny Makkelie', 2],
      [1, 'Bas Nijhuis', 2],
      [3, 'Kevin Blom', 1],
      [3, 'Pol van Boekel', 1],
      [3, 'Ruud Bossen', 1],
    ])
  })

  it('counts wins, draws and losses, the years and no European match', () => {
    const compared = dutchRefereesOf(matches, 'all')

    expect(compared.rows[1]).toMatchObject({ drawn: 1, lost: 0, won: 1, years: '2001–2005' })
    expect(compared).toMatchObject({ known: 7, played: 8, referees: 5 })
  })

  it('counts the matches of the choice, and nothing for Europe', () => {
    expect(dutchRefereesOf(matches, 'cup').rows.map(({ name }) => name)).toEqual(['Ruud Bossen'])
    expect(dutchRefereesOf(matches, 'playoffs').rows.map(({ name }) => name)).toEqual(['Kevin Blom'])
    expect(dutchRefereesOf(matches, 'europe')).toEqual({ known: 0, played: 0, referees: 0, rows: [] })
  })

  it('keeps the first 20 places, with every referee who shares the last one', () => {
    const many = Array.from({ length: 19 }, (_, index) => times(3, `Fluit ${index + 10}`)).flat()
    const shared = [...times(2, 'Gedeeld Aa'), ...times(2, 'Gedeeld Bb'), ...times(1, 'Te Weinig')]
    const top = dutchRefereesOf([...many, ...shared], 'all', { top: 20 })

    expect(top.rows).toHaveLength(21)
    expect(top.rows.slice(-2).map(({ position }) => position)).toEqual([20, 20])
    expect(top.referees).toBe(22)
    expect(dutchRefereesOf(many, 'all', { top: 20 }).rows).toHaveLength(19)
  })

  it('takes the surname after the given name, and the whole name without one', () => {
    expect(surnameOf('Pol van Boekel', 'Pol')).toBe('van Boekel')
    expect(surnameOf('Pol van Boekel', null)).toBe('Pol van Boekel')
  })
})

describe('refereeCountOf', () => {
  it('counts the referees of every competition of the choice', () => {
    expect(refereeCountOf(matches, 'all')).toEqual({ known: 8, referees: 6 })
    expect(refereeCountOf(matches, 'europe')).toEqual({ known: 1, referees: 1 })
  })
})
