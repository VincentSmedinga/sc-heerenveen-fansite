import { describe, expect, it } from 'vitest'

import type { CareerMatch, PlayerSeason } from './player-seasons'

import { playerAsideOf } from './player-aside'

const matchOf = (id: number, season: string, extra: Partial<CareerMatch> = {}): CareerMatch => ({
  clubSlug: 'testdorp-fc',
  competition: 'Eredivisie',
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  id,
  matchDate: `${season.slice(0, 4)}-10-${String(10 + id).padStart(2, '0')}`,
  neutral: false,
  opponent: 'Testdorp FC',
  round: String(id),
  season,
  ...extra,
})

const seasonOf = (season: string, extra: Partial<PlayerSeason> = {}): PlayerSeason => ({
  assists: undefined,
  cleanSheets: undefined,
  conceded: undefined,
  goalMoments: [],
  goals: 0,
  goalsByCompetition: {},
  lineupMatches: [],
  matchesInSeason: 34,
  minutes: 2500,
  played: undefined,
  playedHow: undefined,
  red: undefined,
  reportedMatches: 34,
  season,
  shirtNumber: undefined,
  source: 'lineups',
  started: undefined,
  yellow: undefined,
  ...extra,
})

const goalIn = (match: CareerMatch, minute = 10) => ({ match, minute, stoppage: undefined })

const nothing = { assistGivers: [] }

describe('the side column of a player', () => {
  it('has nothing at all for a player we know nothing of', () => {
    expect(playerAsideOf([], nothing, false)).toEqual({
      assistGiver: undefined,
      competitions: undefined,
      europe: undefined,
      opponents: { all: [], left: [], shown: [] },
    })
    expect(playerAsideOf([seasonOf('2003/04')], {}, false).competitions).toBeUndefined()
  })

  it('adds up the goals by competition over the seasons, the most first, without a nought', () => {
    const aside = playerAsideOf(
      [
        seasonOf('2004/05', { goalsByCompetition: { Eredivisie: 4, 'KNVB Beker': 1 } }),
        seasonOf('2003/04', { goalsByCompetition: { Eredivisie: 9, 'Europa League': 3 } }),
      ],
      nothing,
      false,
    )

    expect(aside.competitions).toEqual({
      rows: [
        { competition: 'Eredivisie', count: 13, matches: 0 },
        { competition: 'Europa League', count: 3, matches: 0 },
        { competition: 'KNVB Beker', count: 1, matches: 0 },
      ],
      title: 'Doelpunten per competitie',
    })
  })

  it('puts the matches of each competition beside the goals, from the line-ups (#2016)', () => {
    const aside = playerAsideOf(
      [
        seasonOf('2004/05', {
          goalsByCompetition: { Eredivisie: 2, 'KNVB Beker': 1 },
          lineupMatches: [
            matchOf(1, '2004/05'),
            matchOf(2, '2004/05'),
            matchOf(3, '2004/05', { competition: 'UEFA Cup' }),
          ],
        }),
        seasonOf('2003/04', {
          goalsByCompetition: { Eredivisie: 1 },
          lineupMatches: [matchOf(4, '2003/04'), matchOf(5, '2003/04', { competition: 'KNVB Beker' })],
        }),
      ],
      nothing,
      false,
    )

    expect(aside.competitions).toEqual({
      rows: [
        { competition: 'Eredivisie', count: 3, matches: 3 },
        { competition: 'KNVB Beker', count: 1, matches: 1 },
      ],
      title: 'Doelpunten per competitie',
    })
  })

  it('names the seasons without every line-up, as ranges', () => {
    const aside = playerAsideOf(
      [
        seasonOf('2005/06', { goalsByCompetition: { Eredivisie: 1, 'KNVB Beker': 1 }, source: 'wikipedia' }),
        seasonOf('2004/05', { goalsByCompetition: { Eredivisie: 1 }, lineupMatches: [matchOf(1, '2004/05')] }),
        seasonOf('2003/04', { goalsByCompetition: { Eredivisie: 1 }, source: 'some-lineups' }),
        seasonOf('2002/03', { goalsByCompetition: { Eredivisie: 1 }, source: 'none' }),
      ],
      nothing,
      false,
    )

    expect(aside.competitions?.missing).toBe('2002/03 t/m 2003/04, 2005/06')
  })

  it('says nothing of missing line-ups when no competition has a match we know', () => {
    const aside = playerAsideOf(
      [seasonOf('2005/06', { goalsByCompetition: { Eredivisie: 2, 'KNVB Beker': 1 }, source: 'wikipedia' })],
      nothing,
      false,
    )

    expect(aside.competitions).toEqual({
      rows: [
        { competition: 'Eredivisie', count: 2, matches: 0 },
        { competition: 'KNVB Beker', count: 1, matches: 0 },
      ],
      title: 'Doelpunten per competitie',
    })
  })

  it('has no card with one competition, for goals and for the matches of a goalkeeper (#2608)', () => {
    const seasons = [
      seasonOf('2003/04', { goalsByCompetition: { Eredivisie: 3 }, lineupMatches: [matchOf(1, '2003/04')] }),
    ]

    expect(playerAsideOf(seasons, nothing, false).competitions).toBeUndefined()
    expect(playerAsideOf(seasons, nothing, true).competitions).toBeUndefined()
  })

  it('counts the matches by competition for a goalkeeper, from the line-ups', () => {
    const aside = playerAsideOf(
      [
        seasonOf('2003/04', {
          lineupMatches: [
            matchOf(1, '2003/04'),
            matchOf(2, '2003/04'),
            matchOf(3, '2003/04', { competition: 'KNVB Beker' }),
          ],
        }),
      ],
      nothing,
      true,
    )

    expect(aside.competitions).toEqual({
      rows: [
        { competition: 'Eredivisie', count: 2 },
        { competition: 'KNVB Beker', count: 1 },
      ],
      title: 'Wedstrijden per competitie',
    })
  })

  it('has the clubs he scored against at least twice, the most first, at most four', () => {
    const club = (slug: string, name: string, goals: number, season: string) =>
      Array.from({ length: goals }, (_, index) =>
        goalIn(matchOf(index + slug.length, season, { clubSlug: slug, opponent: name })),
      )
    const aside = playerAsideOf(
      [
        seasonOf('2004/05', {
          goalMoments: [
            ...club('aa', 'AA', 2, '2004/05'),
            ...club('bbb', 'BBB', 5, '2004/05'),
            ...club('c', 'C', 1, '2004/05'),
            ...club('dddd', 'DDDD', 3, '2004/05'),
            ...club('eeeee', 'EEEEE', 2, '2004/05'),
            ...club('ffffff', 'FFFFFF', 2, '2004/05'),
          ],
        }),
      ],
      nothing,
      false,
    )

    expect(aside.opponents.shown.map(({ goals, name }) => [name, goals])).toEqual([
      ['BBB', 5],
      ['DDDD', 3],
      ['AA', 2],
      ['EEEEE', 2],
      ['FFFFFF', 2],
    ])
    expect(
      playerAsideOf([seasonOf('2004/05', { goalMoments: [goalIn(matchOf(1, '2004/05'))] })], nothing, false).opponents,
    ).toEqual({ all: [], left: [], shown: [] })
  })

  it('names who gave him the most assists, with at least two, and nobody when two tie', () => {
    const giver = (name: string, slug: null | string = null) => ({ name, slug })

    expect(
      playerAsideOf([], { assistGivers: [giver('Ad', 'ad'), giver('Bo'), giver('Ad', 'ad')] }, false).assistGiver,
    ).toEqual({ assists: 2, name: 'Ad', slug: 'ad' })
    expect(playerAsideOf([], { assistGivers: [giver('Ad', 'ad'), giver('Bo')] }, false).assistGiver).toBeUndefined()
    expect(
      playerAsideOf([], { assistGivers: [giver('Ad', 'ad'), giver('Ad', 'ad'), giver('Bo'), giver('Bo')] }, false)
        .assistGiver,
    ).toBeUndefined()
  })

  it('counts the matches in Europe and those in the Champions League, and says when not every line-up is there', () => {
    const lineupMatches = [
      matchOf(1, '2003/04', { competition: 'UEFA Cup' }),
      matchOf(2, '2003/04', { competition: 'Champions League' }),
      matchOf(3, '2003/04'),
    ]

    expect(playerAsideOf([seasonOf('2003/04', { lineupMatches })], nothing, false).europe).toEqual({
      championsLeague: 1,
      matches: 2,
      partial: false,
    })
    expect(
      playerAsideOf([seasonOf('2003/04', { lineupMatches, source: 'some-lineups' })], nothing, false).europe?.partial,
    ).toBe(true)
    expect(
      playerAsideOf([seasonOf('2003/04', { lineupMatches: [matchOf(3, '2003/04')] })], nothing, false).europe,
    ).toBeUndefined()
  })

  it('does not count the play-offs for European football as matches in Europe (#1282)', () => {
    const lineupMatches = [
      matchOf(1, '2007/08', { competition: 'Play-offs Champions League' }),
      matchOf(2, '2007/08', { competition: 'Play-offs UEFA Cup' }),
    ]

    expect(playerAsideOf([seasonOf('2007/08', { lineupMatches })], nothing, false).europe).toBeUndefined()
  })
})
