import { describe, expect, it } from 'vitest'

import type { CareerMatch, PlayerSeasonFacts, SeasonAppearance } from './player-seasons'

import { milestoneMatchText, playerMilestonesOf, shortDayText } from './player-milestones'

const current = '2026/27'

const match = (id: number, season: string, matchDate: string, change: Partial<CareerMatch> = {}): CareerMatch => ({
  competition: 'Eredivisie',
  goalsAgainst: 0,
  goalsFor: 1,
  home: true,
  id,
  matchDate,
  neutral: false,
  opponent: 'Vitesse',
  round: '1',
  season,
  ...change,
})

const counts = (season: string, change: Partial<PlayerSeasonFacts['matchCounts'][number]> = {}) => ({
  lineups: 34,
  played: 34,
  reported: 34,
  season,
  ...change,
})

const debut = match(1, '1998/99', '1998-08-22')
const firstStart = match(2, '1998/99', '1998-11-14')
const goalMatch = match(3, '1998/99', '1999-03-06')
const last = match(4, '1999/00', '2000-05-28')

const goal = (found: CareerMatch) => ({
  competition: found.competition,
  match: found,
  minute: 10,
  season: found.season,
  stoppage: null,
})

const appearance = (found: CareerMatch, change: Partial<SeasonAppearance> = {}): SeasonAppearance => ({
  cameOn: false,
  goalsAgainst: 0,
  match: found,
  red: false,
  season: found.season,
  starter: true,
  substituted: false,
  yellow: false,
  ...change,
})

const onPitch = (found: CareerMatch, starter: boolean) => ({ match: found, season: found.season, starter })

const facts = (change: Partial<PlayerSeasonFacts> = {}): PlayerSeasonFacts => ({
  appearances: [],
  assists: [],
  everyMatch: [onPitch(last, true), onPitch(firstStart, true), onPitch(debut, false), onPitch(goalMatch, true)],
  goals: [goal(goalMatch)],
  matchCounts: [counts('1998/99'), counts('1999/00')],
  minutes: [],
  players: [
    { season: '1999/00', shirtNumber: null },
    { season: '1998/99', shirtNumber: null },
  ],
  tables: [],
  ...change,
})

const termsOf = (found: ReturnType<typeof playerMilestonesOf>) => found?.rows.map((row) => row.term)

describe('playerMilestonesOf', () => {
  it('names the debut, the first start, the first goal and the last match', () => {
    const found = playerMilestonesOf(facts(), 'aanvaller', current, false)

    expect(found?.rows).toEqual([
      { match: debut, term: 'Debuut' },
      { match: firstStart, term: 'Basisdebuut' },
      { match: goalMatch, term: 'Eerste doelpunt' },
      { match: last, term: 'Laatste wedstrijd' },
    ])
    expect(found?.note).toBeUndefined()
    expect([...(found?.shown ?? [])]).toEqual(['first-match', 'first-goal', 'last-match'])
  })

  it('makes one row of a debut in the line-up', () => {
    const found = playerMilestonesOf(facts({ everyMatch: [onPitch(debut, true)] }), 'aanvaller', current, false)

    expect(termsOf(found)).toEqual(['Debuut, meteen in de basis', 'Eerste doelpunt', 'Laatste wedstrijd'])
  })

  it('has no last match for a player in the squad of now, but has one for who left during the season', () => {
    const withCurrent = facts({ players: [...facts().players, { season: current, shirtNumber: 9 }] })

    expect(termsOf(playerMilestonesOf(withCurrent, 'aanvaller', current, true))).toEqual([
      'Debuut',
      'Basisdebuut',
      'Eerste doelpunt',
    ])
    expect(termsOf(playerMilestonesOf(withCurrent, 'aanvaller', current, false))).toContain('Laatste wedstrijd')
  })

  it.each([
    ['Nooit in de basis', false],
    ['Nog niet in de basis', true],
  ])('says %s of a player who never started', (text, playsNow) => {
    const found = playerMilestonesOf(facts({ everyMatch: [onPitch(debut, false)] }), 'aanvaller', current, playsNow)

    expect(found?.rows).toContainEqual({ term: 'Basisdebuut', text })
  })

  it('leaves out what an earlier season without every line-up leaves open, and says why', () => {
    const found = playerMilestonesOf(
      facts({ matchCounts: [counts('1998/99', { lineups: 33 }), counts('1999/00')] }),
      'aanvaller',
      current,
      false,
    )

    expect(termsOf(found)).toEqual(['Eerste doelpunt', 'Laatste wedstrijd'])
    expect(found?.note).toBe('Zijn debuut en basisdebuut weten we niet: van 1998/99 hebben we niet alle opstellingen.')
    expect([...(found?.shown ?? [])]).toEqual(['first-goal', 'last-match'])
  })

  it('leaves out the last match when a later season misses a line-up', () => {
    const found = playerMilestonesOf(
      facts({
        matchCounts: [counts('1998/99'), counts('1999/00'), counts('2000/01', { lineups: 0 })],
        players: [...facts().players, { season: '2000/01', shirtNumber: null }],
      }),
      'aanvaller',
      current,
      false,
    )

    expect(termsOf(found)).not.toContain('Laatste wedstrijd')
    expect(found?.note).toBe('Zijn laatste wedstrijd weten we niet: van 2000/01 hebben we niet alle opstellingen.')
  })

  it('does not name more than three seasons', () => {
    const early = ['1994/95', '1995/96', '1996/97', '1997/98']
    const found = playerMilestonesOf(
      facts({
        matchCounts: [...facts().matchCounts, ...early.map((season) => counts(season, { lineups: 1 }))],
        players: [...facts().players, ...early.map((season) => ({ season, shirtNumber: null }))],
      }),
      'aanvaller',
      current,
      false,
    )

    expect(found?.note).toContain('van een deel van zijn seizoenen hebben we niet alle opstellingen.')
  })

  it('counts a season without any match as missing, but not the season that starts', () => {
    const withSeason = (season: string) =>
      playerMilestonesOf(
        facts({ players: [...facts().players, { season, shirtNumber: null }] }),
        'aanvaller',
        current,
        false,
      )

    expect(termsOf(withSeason('1997/98'))).not.toContain('Debuut')
    expect(termsOf(withSeason(current))).toContain('Debuut')
  })

  it('leaves the first goal out without a line when a scorer is unknown', () => {
    const found = playerMilestonesOf(
      facts({ matchCounts: [counts('1998/99', { unknownScorers: 1 }), counts('1999/00')] }),
      'aanvaller',
      current,
      false,
    )

    expect(termsOf(found)).toEqual(['Debuut', 'Basisdebuut', 'Laatste wedstrijd'])
    expect(found?.note).toBeUndefined()
  })

  it.each(['doelman', 'verdediger'] as const)('names the first clean sheet of a %s', (line) => {
    const found = playerMilestonesOf(
      facts({
        appearances: [
          appearance(debut, { substituted: true }),
          appearance(firstStart, { goalsAgainst: 1 }),
          appearance(goalMatch),
          appearance(last),
        ],
      }),
      line,
      current,
      false,
    )

    expect(found?.rows).toContainEqual({ match: goalMatch, term: 'Eerste keer de nul' })
    expect(termsOf(found)).not.toContain('Eerste doelpunt')
    expect(found?.shown.has('first-goal')).toBe(false)
  })

  it('leaves the clean sheet out and names the missing reports', () => {
    const found = playerMilestonesOf(
      facts({
        appearances: [appearance(goalMatch)],
        matchCounts: [counts('1998/99', { reported: 30 }), counts('1999/00')],
      }),
      'doelman',
      current,
      false,
    )

    expect(termsOf(found)).not.toContain('Eerste keer de nul')
    expect(found?.note).toBe('Zijn eerste keer de nul weten we niet: van 1998/99 hebben we niet alle verslagen.')
  })

  it('has no card without a row, even with something to explain', () => {
    expect(
      playerMilestonesOf(
        facts({ goals: [], matchCounts: [counts('1998/99', { lineups: 1 }), counts('1999/00', { lineups: 1 })] }),
        'aanvaller',
        current,
        false,
      ),
    ).toBeUndefined()
  })
})

describe('the value of a milestone', () => {
  it('has a short month', () => {
    expect(shortDayText('1999-03-06')).toBe('6 mrt 1999')
  })

  it.each([
    [{}, 'Vitesse thuis 1\u2060–\u20600'],
    [{ home: false }, 'Vitesse uit 0\u2060–\u20601'],
    [{ home: false, neutral: true }, 'Vitesse neutraal 0\u2060–\u20601'],
  ])('has the home club first (%o)', (change, text) => {
    expect(milestoneMatchText(match(1, '1998/99', '1998-08-22', change))).toBe(text)
  })
})
