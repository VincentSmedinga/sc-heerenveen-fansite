import type { AwayStadiumMatch } from '@fansite/db/stadiums'

import { describe, expect, it } from 'vitest'

import { awayStadiumsOf, topStadiumCount } from './away-stadiums'

const match = (stadiumId: null | number, goalsFor: number, goalsAgainst: number, extra = {}): AwayStadiumMatch => ({
  competition: 'Eredivisie',
  goalsAgainst,
  goalsFor,
  name: stadiumId === null ? null : `Stadion ${stadiumId}`,
  penaltiesAgainst: null,
  penaltiesFor: null,
  place: stadiumId === null ? null : `Plaats ${stadiumId}`,
  season: '2001/02',
  stadiumId,
  ...extra,
})

const matches = [
  match(1, 2, 1),
  match(1, 1, 1, { season: '2004/05' }),
  match(1, 0, 3, { competition: 'KNVB Beker' }),
  match(2, 1, 0),
  match(2, 1, 0, { competition: 'UEFA Cup' }),
  match(3, 0, 0),
  match(null, 1, 0),
]

describe('awayStadiumsOf', () => {
  it('counts the matches per stadium, the most first, with how they ended', () => {
    const { rows } = awayStadiumsOf(matches, 'all')

    expect(rows.map(({ name, played, position }) => [name, played, position])).toEqual([
      ['Stadion 1', 3, 1],
      ['Stadion 2', 2, 2],
      ['Stadion 3', 1, 3],
    ])
    expect(rows[0]).toMatchObject({ drawn: 1, lost: 1, place: 'Plaats 1', won: 1 })
  })

  it('leaves a match without a stadium out of the rows and counts it as unknown', () => {
    const result = awayStadiumsOf(matches, 'all')

    expect(result.played).toBe(7)
    expect(result.known).toBe(6)
    expect(result.stadiums).toBe(3)
  })

  it('gives a stadium of two clubs one row, with the matches against both together', () => {
    const { rows, stadiums } = awayStadiumsOf([match(5, 1, 0), match(5, 2, 0), match(6, 0, 1)], 'all')

    expect(stadiums).toBe(2)
    expect(rows.map((row) => [row.name, row.played])).toEqual([
      ['Stadion 5', 2],
      ['Stadion 6', 1],
    ])
  })

  it('follows the choice of competition and a season', () => {
    expect(awayStadiumsOf(matches, 'cup').rows.map((row) => row.name)).toEqual(['Stadion 1'])
    expect(awayStadiumsOf(matches, 'league', { season: '2004/05' }).rows.map((row) => row.name)).toEqual(['Stadion 1'])
    expect(awayStadiumsOf(matches, 'league', { season: '1999/00' })).toMatchObject({ known: 0, played: 0, rows: [] })
  })

  it('shares a place between stadiums with as many matches, and sorts them by name', () => {
    const { rows } = awayStadiumsOf([match(9, 1, 0), match(7, 1, 0), match(8, 1, 0), match(8, 1, 0)], 'all')

    expect(rows.map((row) => [row.name, row.position])).toEqual([
      ['Stadion 8', 1],
      ['Stadion 7', 2],
      ['Stadion 9', 2],
    ])
  })

  it('shows the top with every stadium that shares the last place', () => {
    const many = Array.from({ length: 14 }, (_, index) => match(index + 1, 1, 0))
    const top = awayStadiumsOf([...many, match(1, 1, 0)], 'all', { top: topStadiumCount })

    expect(topStadiumCount).toBe(10)
    expect(top.rows).toHaveLength(14)
    expect(top.stadiums).toBe(14)
    expect(awayStadiumsOf([...many, ...many, match(1, 1, 0), match(2, 1, 0)], 'all', { top: 1 }).rows).toHaveLength(2)
  })
})
