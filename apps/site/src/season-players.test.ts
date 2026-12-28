import type { PlayerReportStats } from '@fansite/db/match-reports'

import { describe, expect, it } from 'vitest'

import { playersWithoutLineUps } from './season-players'
import { earlierResults } from './test-results'

const cup = earlierResults[2]!

const goal = (player: string, minute: number) => ({
  assistAppearanceId: null,
  minute,
  ours: true,
  ownGoal: false,
  penalty: false,
  personId: null,
  player,
  playerFamilyName: null,
  playerGivenName: null,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
})

const carded = (name: string, redCards: number, yellowCards: number) =>
  ({
    name,
    personFamilyName: null,
    personGivenName: null,
    personSlug: null,
    playerId: 7,
    redCards,
    yellowCards,
  }) as PlayerReportStats

const match = { ...cup, goals: [goal('Jan Jansen', 5), goal('Piet Pieters', 8), goal('Jan Jansen', 9)], goalsFor: 3 }

describe('playersWithoutLineUps', () => {
  it('puts the most goals first, gives a scorer his cards and adds a player with a card alone', () => {
    const { cards, rows } = playersWithoutLineUps(
      [match as never],
      [carded('Piet Pieters', 0, 1), carded('Klaas Klaassen', 1, 0), carded('Niemand', 0, 0)],
      'cup',
    )

    expect(cards).toBe(true)
    expect(rows.map(({ givenName, goals, red, surname, yellow }) => [givenName, surname, goals, yellow, red])).toEqual([
      ['Jan', 'Jansen', 2, 0, 0],
      ['Piet', 'Pieters', 1, 1, 0],
      ['Klaas Klaassen', '', 0, 0, 1],
    ])
  })

  it('gives each row what its name is sorted on, without the prefix', () => {
    // A given name of two words stays out of it when we know the family name.
    const tomasson = {
      ...goal('Jon Dahl Tomasson', 7),
      personFamilyName: 'Tomasson',
      personFamilyNamePrefix: null,
      personGivenName: 'Jon Dahl',
    }
    const dutch = { ...match, goals: [goal('Joost van Aken', 5), tomasson] }
    const { rows } = playersWithoutLineUps([dutch as never], [carded('Klaas de Boer', 0, 1)], 'all')

    expect(rows.map(({ sortName }) => sortName)).toEqual(['Aken', 'Tomasson', 'Klaas de Boer'])
  })

  it('counts the goals of the competition that is asked for alone', () => {
    const european = { ...match, competition: 'UEFA Cup' }

    expect(playersWithoutLineUps([european as never], [], 'cup').rows).toEqual([])
    expect(playersWithoutLineUps([european as never], [], 'europe').rows).toHaveLength(2)
  })

  it('has no columns for cards when nobody has one, and no rows without a scorer or a card', () => {
    expect(playersWithoutLineUps([match as never], [], 'cup').cards).toBe(false)
    expect(playersWithoutLineUps([{ ...match, goals: [] } as never], [], 'cup').rows).toEqual([])
  })
})
