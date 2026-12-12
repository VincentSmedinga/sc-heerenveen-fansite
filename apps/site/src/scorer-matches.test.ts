import type { PublicMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { type ScorerMatch, scorerMatchesOf } from './scorer-matches'

type Goal = PublicMatch['goals'][number]

const goal = (player: string, options: Partial<Goal> = {}): Goal => ({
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
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

const match = (round: string, matchDate: string, goals: Goal[], options: Partial<ScorerMatch> = {}): ScorerMatch => ({
  competition: 'Eredivisie',
  dateText: null,
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
  home: true,
  kickoffAt: new Date(`${matchDate}T14:30:00Z`),
  matchDate,
  opponent: 'Testclub',
  round,
  status: 'played',
  ...options,
})

const now = new Date('2026-12-12T12:00:00Z')
const noLinks = new Map<string, string>()

describe('scorerMatchesOf', () => {
  it('lists the matches of a scorer, the newest first, with the minutes of his goals', () => {
    const matches = [
      match('Speelronde 1', '2026-08-01', [goal('Proefman', { minute: 12 }), goal('Proefman', { minute: 67 })]),
      match('Speelronde 2', '2026-08-08', [goal('Proefman', { minute: 90, stoppageMinutes: 3 }), goal('Nepper')], {
        home: false,
        opponent: 'Voorbeeld Boys',
      }),
    ]
    const result = scorerMatchesOf(matches, 'all', noLinks, now)

    expect(result.get('name:Proefman')).toEqual([
      {
        date: '2026-08-08',
        dateText: 'za 8 aug',
        goalsAgainst: 0,
        goalsFor: 2,
        home: false,
        href: undefined,
        id: 'Eredivisie|Speelronde 2',
        minutes: '90+3′',
        opponent: 'Voorbeeld Boys',
      },
      {
        date: '2026-08-01',
        dateText: 'za 1 aug',
        goalsAgainst: 0,
        goalsFor: 2,
        home: true,
        href: undefined,
        id: 'Eredivisie|Speelronde 1',
        minutes: '12′, 67′',
        opponent: 'Testclub',
      },
    ])
    expect(result.get('name:Nepper')).toHaveLength(1)
  })

  it('links a match that has a page, by competition and round', () => {
    const hrefs = new Map([['Eredivisie|Speelronde 1', '/wedstrijden/2026-27/2026-08-01-testclub']])
    const result = scorerMatchesOf([match('Speelronde 1', '2026-08-01', [goal('Proefman')])], 'all', hrefs, now)

    expect(result.get('name:Proefman')?.[0]?.href).toBe('/wedstrijden/2026-27/2026-08-01-testclub')
  })

  it('leaves out own goals, goals of the opponent, matches not played and other competitions', () => {
    const matches = [
      match('Speelronde 1', '2026-08-01', [goal('Teststraat', { ownGoal: true }), goal('Proefman', { ours: false })]),
      match('Speelronde 2', '2026-08-08', [goal('Proefman')], { status: 'postponed' }),
      match('Eerste ronde', '2026-08-15', [goal('Proefman')], { competition: 'KNVB Beker' }),
    ]
    const result = scorerMatchesOf(matches, 'league', noLinks, now)

    expect(result.size).toBe(0)
  })

  it('says the minute is unknown when a goal has none', () => {
    const result = scorerMatchesOf(
      [match('Speelronde 1', '2026-08-01', [goal('Proefman', { minute: null })])],
      'all',
      noLinks,
      now,
    )

    expect(result.get('name:Proefman')?.[0]?.minutes).toBe('minuut onbekend')
  })

  it('shows the year of a day that is not in the current year', () => {
    const result = scorerMatchesOf([match('Speelronde 1', '2025-08-02', [goal('Proefman')])], 'all', noLinks, now)

    expect(result.get('name:Proefman')?.[0]?.dateText).toBe('za 2 aug 2025')
  })
})
