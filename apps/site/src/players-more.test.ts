import type { PublicMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { foreignPlayersOf, minutesFactOf, originFactOf, scorersFactOf } from './players-more'
import { matchData } from './test-matches'
import { reportPlayer } from './test-report-figures'
import { figuresData, noReports } from './test-report-figures'
import { squadData } from './test-squad'

const played = matchData.matches.find((item) => item.status === 'played')!

const goal = (player: string, personId: number): PublicMatch['goals'][number] => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: player,
  personFamilyNamePrefix: null,
  personGivenName: null,
  personId,
  personSlug: null,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
})

/** One played match with one goal for each scorer given, so every scorer is known. */
const withScorers = (...scorers: [string, number][]): PublicMatch[] => [
  {
    ...played,
    goals: scorers.map(([player, personId]) => goal(player, personId)),
    goalsAgainst: 0,
    goalsFor: scorers.length,
  },
]

const namesOf = (place: { players: { surname?: string | undefined }[] }) => place.players.map(({ surname }) => surname)

describe('the fact about the scorers', () => {
  it('counts the players who scored and names the first place, as the card Doelpuntenmakers has it', () => {
    const fact = scorersFactOf(withScorers(['Dijkstra', 1], ['Dijkstra', 1], ['Bouma', 2]))

    expect(fact).toMatchObject({ goals: 2, missing: undefined, scorers: 2 })
    expect(namesOf(fact!.place)).toEqual(['Dijkstra'])
  })

  it('names every player who shares the first place', () => {
    const fact = scorersFactOf(
      withScorers(['Dijkstra', 1], ['Bouma', 2], ['Bouma', 2], ['Dijkstra', 1], ['Hoekstra', 3]),
    )

    expect(fact).toMatchObject({ goals: 2, scorers: 3 })
    expect(namesOf(fact!.place)).toEqual(['Bouma', 'Dijkstra'])
  })

  it('counts every match of the season, the cup too, and says from how many of them we know the scorers', () => {
    const [league] = withScorers(['Dijkstra', 1])
    const cup = {
      ...league!,
      competition: 'KNVB Beker' as const,
      goals: [goal('Bouma', 2), goal('Bouma', 2)],
      goalsFor: 2,
    }
    const unknown = { ...league!, goals: [], goalsFor: 1 }
    const fact = scorersFactOf([league!, cup, unknown])

    expect(fact).toMatchObject({
      goals: 2,
      missing: 'Van 1 van de 3 wedstrijden kennen we de doelpuntenmakers niet.',
      scorers: 2,
    })
    expect(namesOf(fact!.place)).toEqual(['Bouma'])
  })

  it('is no fact for a season without a goal of ours, and not for a goal of the opponent', () => {
    expect(scorersFactOf([])).toBeUndefined()
    expect(scorersFactOf(withScorers())).toBeUndefined()

    const [match] = withScorers(['Dijkstra', 1])

    expect(scorersFactOf([{ ...match!, goals: [{ ...goal('Dijkstra', 1), ours: false }] }])).toBeUndefined()
  })
})

describe('the fact about the minutes', () => {
  it('names the player with the most minutes, with the minutes, and says from how many matches we know them', () => {
    const fact = minutesFactOf(figuresData)

    expect(fact).toMatchObject({
      minutes: 930,
      missing: 'Van 2 van de 14 wedstrijden kennen we de minuten niet.',
    })
    expect(namesOf(fact!.place)).toEqual(['Oyen'])
  })

  it('names every player who shares the first place', () => {
    const fact = minutesFactOf({
      ...figuresData,
      players: [
        reportPlayer(1, 'Luca Oyen', { minutes: 900, personFamilyName: 'Oyen', personGivenName: 'Luca' }),
        reportPlayer(2, 'Sander Vos', { minutes: 900, personFamilyName: 'Vos', personGivenName: 'Sander' }),
        reportPlayer(3, 'Jan Bank', { minutes: 90, personFamilyName: 'Bank', personGivenName: 'Jan' }),
      ],
    })

    expect(fact?.minutes).toBe(900)
    expect(namesOf(fact!.place)).toEqual(['Oyen', 'Vos'])
  })

  it('says nothing about a missing match when every played match has its report', () => {
    expect(minutesFactOf({ ...figuresData, known: 14 })?.missing).toBeUndefined()
  })

  it('is a fact from half of the played matches, and none from fewer', () => {
    expect(minutesFactOf({ ...figuresData, known: 7 })?.minutes).toBe(930)
    expect(minutesFactOf({ ...figuresData, known: 6 })).toBeUndefined()
  })

  it('is no fact for a season without a match report, with no minutes, or without the figures', () => {
    expect(minutesFactOf(noReports)).toBeUndefined()
    expect(minutesFactOf({ ...figuresData, players: [reportPlayer(1, 'Luca Oyen')] })).toBeUndefined()
    expect(minutesFactOf(undefined)).toBeUndefined()
  })
})

describe('the fact about the origin of the squad', () => {
  const squad = (level: 'bijna' | 'compleet' | 'deels' | 'onbekend' | 'weinig') => ({
    ...squadData,
    completeness: { bestSource: 'selectie' as const, level, markedComplete: false, playerCount: 5 },
  })

  it('counts the players with a country other than the Netherlands, and leaves a player without a country out of both numbers', () => {
    // The made-up squad has two Dutch players, one from Kazakhstan, one Swede and one nobody.
    expect(originFactOf(squad('compleet'))).toEqual({ foreign: 2, known: 4 })
  })

  it('has a fact for a squad that is nearly complete, and none for a squad that probably is not', () => {
    expect(originFactOf(squad('bijna'))).toEqual({ foreign: 2, known: 4 })

    for (const level of ['deels', 'weinig', 'onbekend'] as const) {
      expect(originFactOf(squad(level))).toBeUndefined()
    }
  })

  it('has none for a season without a row of completeness, or when nobody has a country', () => {
    expect(originFactOf({ ...squadData, completeness: undefined })).toBeUndefined()
    expect(
      originFactOf({ ...squadData, players: squadData.players.map((player) => ({ ...player, country: null })) }),
    ).toBeUndefined()
  })

  it('counts a squad of only Dutch players as no foreign player, and one of only foreign players as all', () => {
    expect(foreignPlayersOf([{ country: 'NL' }, { country: 'NL' }])).toEqual({ foreign: 0, known: 2 })
    expect(foreignPlayersOf([{ country: 'DK' }, { country: 'GB-WLS' }])).toEqual({ foreign: 2, known: 2 })
    expect(foreignPlayersOf([])).toEqual({ foreign: 0, known: 0 })
  })
})

describe('scorersFactOf of a season with few known scorers (#2610)', () => {
  it('says of how many goals we know the maker, with no second line of what is missing', () => {
    const fact = scorersFactOf([{ ...played, goals: [goal('Dijkstra', 1)], goalsFor: 10 }])

    expect(fact).toMatchObject({ missing: undefined, partly: 'We kennen de maker van 1 van de 10 doelpunten.' })
  })
})
