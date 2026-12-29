import type { PlayerRecordStats } from '@fansite/db/match-records'

import { describe, expect, it } from 'vitest'

import type { RecordFigures } from './record-figures'

import { partlyLineUpSentences, playersWithoutLineUps, withEveryGoal } from './season-players'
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
  }) as PlayerRecordStats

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

describe('withEveryGoal', () => {
  const scored = (player: string, playerId: number) => ({ ...goal(player, 5), playerId })
  const record = { goals: 1, matches: 1, name: 'Jan Jansen', personSlug: null, playerId: 7 } as PlayerRecordStats
  const figures = { known: 1, played: 2, players: [record] } as RecordFigures
  const matches = [
    { ...match, goals: [scored('Jan Jansen', 7), scored('Jan Jansen', 7)], goalsFor: 2 },
    { ...match, goals: [scored('Piet Pieters', 8)], goalsFor: 1 },
    { ...match, goals: [], goalsFor: 2 },
  ] as never

  it('counts the goals of every match, keeps the goals of the records and adds a scorer without one', () => {
    const counted = withEveryGoal(figures, matches, 'all')

    expect([...counted.everyGoal!]).toEqual([
      [7, 2],
      [8, 1],
    ])
    expect(counted.players.map(({ goals, matches: played, playerId }) => [playerId, goals, played])).toEqual([
      [7, 1, 1],
      [8, 0, 0],
    ])
    expect(figures.players).toHaveLength(1)
  })

  it.each([
    ['every match', 2],
    ['no match', 0],
  ])('leaves the figures as they are when %s has a line-up', (_case, known) => {
    const same = { ...figures, known }

    expect(withEveryGoal(same, matches, 'all')).toBe(same)
  })

  it('says what counts which matches, and of how many matches we miss the scorers', () => {
    expect(partlyLineUpSentences(figures, matches, 'all')).toEqual([
      'Doelpunten en kaarten tellen ook de wedstrijden zonder opstelling. De andere cijfers komen uit 1 van de 2 wedstrijden, die met een opstelling.',
      'Van 1 van de 3 wedstrijden kennen we de doelpuntenmakers niet.',
    ])
  })
})
