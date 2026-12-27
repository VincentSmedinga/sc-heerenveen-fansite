import { describe, expect, it } from 'vitest'

import type { AllMatch, FinalPlace } from './matches'

import { leagueGapsOf } from './league-gaps'

const place = (season: string, played: number, now = false): FinalPlace => ({
  now,
  row: { competition: 'Eerste divisie', goalDifference: 0, played, points: 0, pointsDeducted: 0, position: 1 },
  season,
})

const win = (season: string) =>
  ({ competition: 'Eerste divisie', goalsAgainst: 0, goalsFor: 1, season, status: 'played' }) as AllMatch

const places = [place('1991/92', 38), place('1992/93', 1), place('1993/94', 34, true)]
const matches = [win('1991/92'), win('1992/93')]
const sentence = 'Van 37 van de 38 competitiewedstrijden van 1991/92 kennen we de uitslag niet.'

describe('leagueGapsOf', () => {
  it('says each season over of which the table counts more matches than we have', () => {
    expect(leagueGapsOf(places, matches, 'all')).toEqual({ seasons: ['1991/92'], sentences: [sentence] })
    expect(leagueGapsOf(places, matches, 'league', '1991/92').sentences).toEqual([sentence])
    expect(leagueGapsOf(places, matches, 'all', '1992/93').sentences).toEqual([])
  })

  it('says nothing when we have every result', () => {
    expect(leagueGapsOf([place('1992/93', 1)], matches, 'all').sentences).toEqual([])
  })

  it('says nothing for the cup or Europe, nor when the matches could not be read', () => {
    expect(leagueGapsOf(places, matches, 'cup').sentences).toEqual([])
    expect(leagueGapsOf(places, matches, 'europe').sentences).toEqual([])
    expect(leagueGapsOf(places, [], 'all').sentences).toEqual([])
  })
})
