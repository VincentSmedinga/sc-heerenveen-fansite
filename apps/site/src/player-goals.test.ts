import { describe, expect, it } from 'vitest'

import type { ScoredMatch } from './matches'

import { basedOnSentence, playerGoalsOf } from './player-goals'

type Goal = ScoredMatch['goals'][number]

const goal = (person: number, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: `Speler${person}`,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId: person,
  personSlug: null,
  player: `Speler${person}`,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

const match = (goals: Goal[], options: Partial<ScoredMatch> = {}): ScoredMatch => ({
  competition: 'Eredivisie',
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
  status: 'played',
  ...options,
})

describe('playerGoalsOf', () => {
  it('counts the goals of our players, the people who scored, the penalties and the two kinds of own goals', () => {
    const matches = [
      match([goal(1), goal(1, { penalty: true }), goal(2)]),
      // The opponent scored in his own goal (ours), and a player of ours did (theirs).
      match([goal(0, { ownGoal: true }), goal(3, { ours: false, ownGoal: true }), goal(3, { ours: false })]),
    ]

    expect(playerGoalsOf(matches, 'all')).toEqual({
      allGoals: 3,
      goals: 3,
      known: 2,
      ownGoalsAgainst: 1,
      ownGoalsFor: 1,
      penalties: 1,
      played: 2,
      scorers: 2,
    })
  })

  it('counts only the matches of the choice of competition', () => {
    const matches = [match([goal(1)]), match([goal(2), goal(2)], { competition: 'KNVB Beker' })]

    expect(playerGoalsOf(matches, 'cup')).toMatchObject({ goals: 2, played: 1, scorers: 1 })
    expect(playerGoalsOf(matches, 'league')).toMatchObject({ goals: 1, played: 1, scorers: 1 })
    expect(playerGoalsOf(matches, 'all')).toMatchObject({ goals: 3, played: 2, scorers: 2 })
  })

  it('knows fewer matches than were played when a match has a score and no scorers', () => {
    const matches = [match([goal(1)]), match([], { goalsFor: 2 }), match([], { goalsFor: 0 })]

    expect(playerGoalsOf(matches, 'all')).toMatchObject({ goals: 1, known: 2, played: 3 })
  })

  it('counts a match that is not played for nothing', () => {
    expect(
      playerGoalsOf([match([], { goalsAgainst: null, goalsFor: null, status: 'scheduled' })], 'all'),
    ).toMatchObject({
      played: 0,
    })
  })
})

describe('basedOnSentence', () => {
  it('says from how many matches the numbers come, when it is some of them', () => {
    expect(basedOnSentence({ known: 7, played: 34 })).toBe('Op basis van 7 van de 34 wedstrijden.')
    expect(basedOnSentence({ known: 1_265, played: 1_385 })).toBe('Op basis van 1.265 van de 1.385 wedstrijden.')
    expect(basedOnSentence({ known: 0, played: 1 })).toBe('Op basis van 0 van de 1 wedstrijd.')
  })

  it('says nothing when we know all of them, or when there is no match', () => {
    expect(basedOnSentence({ known: 34, played: 34 })).toBeUndefined()
    expect(basedOnSentence({ known: 0, played: 0 })).toBeUndefined()
  })
})
