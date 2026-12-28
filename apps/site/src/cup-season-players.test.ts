import type { PlayerReportStats } from '@fansite/db/match-reports'

import { describe, expect, it } from 'vitest'

import { cupPlayersWithoutLineUps } from './cup-season-players'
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

describe('cupPlayersWithoutLineUps', () => {
  it('puts the most goals first, gives a scorer his cards and adds a player with a card alone', () => {
    const { cards, rows } = cupPlayersWithoutLineUps(
      [match as never],
      [carded('Piet Pieters', 0, 1), carded('Klaas Klaassen', 1, 0), carded('Niemand', 0, 0)],
    )

    expect(cards).toBe(true)
    expect(rows.map(({ givenName, goals, red, surname, yellow }) => [givenName, surname, goals, yellow, red])).toEqual([
      ['Jan', 'Jansen', 2, 0, 0],
      ['Piet', 'Pieters', 1, 1, 0],
      ['Klaas Klaassen', '', 0, 0, 1],
    ])
  })

  it('has no columns for cards when nobody has one, and no rows without a scorer or a card', () => {
    expect(cupPlayersWithoutLineUps([match as never], []).cards).toBe(false)
    expect(cupPlayersWithoutLineUps([{ ...match, goals: [] } as never], []).rows).toEqual([])
  })
})
