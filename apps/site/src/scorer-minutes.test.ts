import type { PublicMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { scorerMinutesOf } from './scorer-minutes'
import { reportPlayer } from './test-report-figures'

type Goal = PublicMatch['goals'][number]

const goal = (player: string, playerId: null | number, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: null,
  personFamilyNamePrefix: null,
  personGivenName: null,
  personId: null,
  personSlug: null,
  player,
  playerId,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

const matchOf = (competition: PublicMatch['competition'], goals: Goal[]) =>
  ({ competition, goals, goalsAgainst: 0, goalsFor: goals.length, status: 'played' }) as const

const stats = (id: number, goals: number, minutes: number, personSlug: null | string = null) =>
  reportPlayer(id, 'Jan', { goals, minutes, personSlug })

describe('scorerMinutesOf', () => {
  it('gives each scorer the minutes per goal of the reports, also with one goal', () => {
    const matches = [matchOf('Eredivisie', [goal('Proefman', 1), goal('Nepper', 2)])]

    expect(scorerMinutesOf(matches, 'all', [stats(1, 3, 261), stats(2, 1, 90)])).toEqual(
      new Map([
        ['id:1', 87],
        ['id:2', 90],
      ]),
    )
  })

  it('leaves out a scorer without a goal or minutes in the reports, or with an unlinked goal', () => {
    const matches = [matchOf('Eredivisie', [goal('A', 1), goal('B', 2), goal('C', null)])]

    expect(scorerMinutesOf(matches, 'all', [stats(1, 0, 90), stats(2, 1, 0)])).toEqual(new Map())
  })

  it('counts the choice of competition, and no own goals', () => {
    const matches = [
      matchOf('KNVB Beker', [goal('A', 1)]),
      matchOf('Eredivisie', [goal('B', 2), goal('C', 3, { ownGoal: true })]),
    ]

    expect([...scorerMinutesOf(matches, 'league', [stats(1, 1, 90), stats(2, 1, 45), stats(3, 1, 10)])]).toEqual([
      ['id:2', 45],
    ])
  })

  it('adds up the players of one person', () => {
    const matches = [matchOf('Eredivisie', [goal('A', 1, { personId: 7 })])]
    const players = [stats(1, 1, 100, 'a'), stats(11, 1, 200, 'a')]

    expect(scorerMinutesOf(matches, 'all', players)).toEqual(new Map([['person:7', 150]]))
  })
})
