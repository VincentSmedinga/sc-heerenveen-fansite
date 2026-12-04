import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { cupSeasonsOf, europeSeasonsOf, seasonsWithoutCup } from './cup-europe-seasons'
import { earlierResults } from './test-results'

const [, , cupDefeat] = earlierResults as [AllMatch, AllMatch, AllMatch]

const cup = (season: string, matchDate: string, round: string, own: Partial<AllMatch> = {}): AllMatch => ({
  ...cupDefeat,
  goalsAgainst: 0,
  goalsFor: 1,
  matchDate,
  round,
  season,
  ...own,
})

const lost = { goalsAgainst: 3, goalsFor: 1 }

describe('cupSeasonsOf', () => {
  const matches = [
    cup('2008/09', '2009-05-17', 'Finale', { goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 4, penaltiesFor: 5 }),
    cup('1992/93', '1993-05-20', 'Finale', lost),
    cup('1997/98', '1998-05-14', 'Verliezersfinale', { goalsAgainst: 1, goalsFor: 3 }),
    cup('1997/98', '1998-05-07', 'Halve finale', lost),
    cup('1990/91', '1990-10-14', 'Wedstrijd 1', lost),
    cup('1996/97', '1997-05-08', 'Finale', lost),
    cup('2011/12', '2012-03-21', 'Halve finale', lost),
    cup('2011/12', '2012-01-31', 'Kwartfinale'),
    cup('2026/27', '2026-10-28', 'Eerste ronde'),
    cup('2026/27', '2026-12-02', 'Tweede ronde', { goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
    { ...cup('2007/08', '2007-09-01', 'Eerste ronde'), competition: 'UEFA Cup' as const },
  ]
  const seasons = cupSeasonsOf(matches, '2026/27')

  it('has a row for each season with a cup match, the newest first, and none without one', () => {
    expect(seasons.map(({ season }) => season)).toEqual([
      '2026/27',
      '2011/12',
      '2008/09',
      '1997/98',
      '1996/97',
      '1992/93',
      '1990/91',
    ])
  })

  it('says a won cup, a lost final, an elimination, the Verliezersfinale and a cup still going', () => {
    expect(Object.fromEntries(seasons.map(({ progress, season }) => [season, progress]))).toEqual({
      // A round that is only a number tells nothing, and the footnote is for European matches.
      '1990/91': { kind: 'unknown' },
      '1992/93': { kind: 'text', text: 'Verloren in de finale' },
      '1996/97': { kind: 'text', text: 'Verloren in de finale' },
      '1997/98': { kind: 'text', text: 'Uitgeschakeld in de halve finale' },
      '2008/09': { kind: 'text', text: 'Gewonnen' },
      '2011/12': { kind: 'text', text: 'Uitgeschakeld in de halve finale' },
      '2026/27': { kind: 'text', text: 'Nog bezig' },
    })
  })

  it('has the round we went out in alone, Finale for a lost final and Halve finale for the Verliezersfinale', () => {
    expect(Object.fromEntries(seasons.map(({ outIn, season }) => [season, outIn]))).toEqual({
      '1990/91': undefined,
      '1992/93': 'Finale',
      '1996/97': 'Finale',
      '1997/98': 'Halve finale',
      '2008/09': undefined,
      '2011/12': 'Halve finale',
      '2026/27': undefined,
    })
  })

  it('has the match that put us out: the last one, and the semi-final before the Verliezersfinale', () => {
    expect(Object.fromEntries(seasons.map(({ outBy, season }) => [season, outBy?.matchDate]))).toEqual({
      '1990/91': undefined,
      '1992/93': '1993-05-20',
      '1996/97': '1997-05-08',
      '1997/98': '1998-05-07',
      '2008/09': undefined,
      '2011/12': '2012-03-21',
      '2026/27': undefined,
    })
  })

  it('has the last match that has been played, not the one to come', () => {
    expect(seasons.map(({ last }) => last?.matchDate)).toEqual([
      '2026-10-28',
      '2012-03-21',
      '2009-05-17',
      '1998-05-14',
      '1997-05-08',
      '1993-05-20',
      '1990-10-14',
    ])
  })

  it('has no last match before the first one is played', () => {
    const [season] = cupSeasonsOf(
      [cup('2026/27', '2026-10-28', 'Eerste ronde', { goalsAgainst: null, goalsFor: null, status: 'scheduled' })],
      '2026/27',
    )

    expect(season).toMatchObject({ last: undefined, progress: { kind: 'text', text: 'Nog bezig' } })
  })

  it('says it does not know, without naming the round as the reason, when a named round tells nothing', () => {
    // A season that is over, with a won match as its last one: we miss what came after it.
    expect(cupSeasonsOf([cup('2016/17', '2016-10-26', 'Tweede ronde')], '2026/27')[0]?.progress).toEqual({
      kind: 'unknown',
    })
  })

  it('counts a cancelled match for nothing', () => {
    expect(cupSeasonsOf([cup('2020/21', '2021-01-01', 'Finale', { status: 'cancelled' })], '2026/27')).toEqual([])
  })
})

describe('europeSeasonsOf', () => {
  const european = (
    season: string,
    matchDate: string,
    competition: AllMatch['competition'],
    round: string,
  ): AllMatch => ({ ...cupDefeat, competition, matchDate, round, season })

  const seasons = europeSeasonsOf([
    european('2009/10', '2009-09-17', 'UEFA Cup', 'Groepsfase, wedstrijd 1/4'),
    european('2009/10', '2009-08-20', 'Intertoto Cup', 'Play-offronde, wedstrijd 1/2'),
    european('2009/10', '2009-12-17', 'UEFA Cup', 'Groepsfase, wedstrijd 3/4'),
    european('2012/13', '2012-08-30', 'Europa League', 'Play-offronde, wedstrijd 2/2'),
    european('2000/01', '2000-11-07', 'Champions League', 'Wedstrijd 6'),
    european('2014/15', '2014-05-01', 'Play-offs Europa League', 'Finale, wedstrijd 2/2'),
    european('2015/16', '2015-08-01', 'Johan Cruijff Schaal', 'Finale'),
  ])

  it('has our European seasons alone, the newest first: no play-offs and no Johan Cruijff Schaal', () => {
    expect(seasons.map(({ season }) => season)).toEqual(['2012/13', '2009/10', '2000/01'])
  })

  it('names two tournaments of a season in the order we played them, each once', () => {
    expect(seasons[1]?.tournaments).toEqual(['Intertoto Cup', 'UEFA Cup'])
  })

  it('says the round of the last match without the part after the comma', () => {
    expect(seasons[0]?.progress).toEqual({ kind: 'text', text: 'Play-offronde' })
    expect(seasons[1]?.progress).toEqual({ kind: 'text', text: 'Groepsfase' })
  })

  it('says a round without a name is not named', () => {
    expect(seasons[2]?.progress).toEqual({ kind: 'unnamed' })
  })
})

describe('seasonsWithoutCup', () => {
  const played = cupSeasonsOf([cup('2008/09', '2009-05-17', 'Finale')], '2026/27')

  it('names the seasons without a cup match, the oldest first, but not the current one', () => {
    expect(seasonsWithoutCup(['2026/27', '2010/11', '2008/09', '2007/08'], played, '2026/27')).toEqual([
      '2007/08',
      '2010/11',
    ])
  })
})
