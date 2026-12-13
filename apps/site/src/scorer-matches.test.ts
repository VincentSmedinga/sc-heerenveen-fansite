import type { PublicMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { topScorersOf } from './matches'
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
        dateText: '8 aug 2026',
        goalsAgainst: 0,
        goalsFor: 2,
        home: false,
        href: undefined,
        id: 'Eredivisie|Speelronde 2',
        minutes: [{ penalty: false, text: '90+3’' }],
        opponent: 'Voorbeeld Boys',
      },
      {
        date: '2026-08-01',
        dateText: '1 aug 2026',
        goalsAgainst: 0,
        goalsFor: 2,
        home: true,
        href: undefined,
        id: 'Eredivisie|Speelronde 1',
        minutes: [
          { penalty: false, text: '12’' },
          { penalty: false, text: '67’' },
        ],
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

  const minutesFor = (goals: Goal[]) =>
    scorerMatchesOf([match('Speelronde 1', '2026-08-01', goals)], 'all', noLinks, now).get('name:Proefman')?.[0]
      ?.minutes

  it('says the minute is unknown when a goal has none, once for all goals without one', () => {
    expect(minutesFor([goal('Proefman', { minute: null }), goal('Proefman', { minute: null })])).toEqual([
      { penalty: false },
    ])
    expect(minutesFor([goal('Proefman', { minute: 12 }), goal('Proefman', { minute: null })])).toEqual([
      { penalty: false, text: '12’' },
    ])
  })

  it('marks a penalty, with and without a minute, also when another goal has a minute', () => {
    expect(minutesFor([goal('Proefman', { minute: 12 }), goal('Proefman', { minute: 67, penalty: true })])).toEqual([
      { penalty: false, text: '12’' },
      { penalty: true, text: '67’' },
    ])
    expect(minutesFor([goal('Proefman', { minute: 12 }), goal('Proefman', { minute: null, penalty: true })])).toEqual([
      { penalty: false, text: '12’' },
      { penalty: true },
    ])
    expect(minutesFor([goal('Proefman', { minute: null }), goal('Proefman', { minute: null, penalty: true })])).toEqual(
      [{ penalty: false }, { penalty: true }],
    )
  })

  it('keeps each scorer of a match apart, with their goals in the order of the match', () => {
    const goals = [
      goal('Proefman', { minute: 8 }),
      goal('Nepper', { minute: 30 }),
      goal('Proefman', { minute: 80, penalty: true }),
    ]
    const result = scorerMatchesOf([match('Speelronde 1', '2026-08-01', goals)], 'all', noLinks, now)

    expect([...result.keys()]).toEqual(['name:Proefman', 'name:Nepper'])
    expect(result.get('name:Proefman')?.[0]?.minutes).toEqual([
      { penalty: false, text: '8’' },
      { penalty: true, text: '80’' },
    ])
    expect(result.get('name:Nepper')?.[0]?.minutes).toEqual([{ penalty: false, text: '30’' }])
  })

  it('keeps two matches on one day apart, in the order they came in', () => {
    const matches = [
      match('Halve finale', '2026-08-01', [goal('Proefman')], { competition: 'KNVB Beker' }),
      match('Speelronde 1', '2026-08-01', [goal('Proefman')]),
    ]

    expect(
      scorerMatchesOf(matches, 'all', noLinks, now)
        .get('name:Proefman')
        ?.map((line) => line.id),
    ).toEqual(['KNVB Beker|Halve finale', 'Eredivisie|Speelronde 1'])
  })

  it('counts the same goals as the row: none of a match without a score, and none of a shoot-out', () => {
    const matches = [
      match('Speelronde 1', '2026-08-01', [goal('Proefman')]),
      match('Speelronde 2', '2026-08-08', [goal('Proefman')], { goalsAgainst: null, goalsFor: null }),
      // A shoot-out decided this one: its kicks are not goals of the match, only the 1–1 is.
      {
        ...match('Finale', '2026-08-15', [goal('Proefman'), goal('Tegenman', { ours: false })], {
          competition: 'KNVB Beker',
        }),
        penaltiesAgainst: 2,
        penaltiesFor: 4,
      },
    ]
    const lines = scorerMatchesOf(matches, 'all', noLinks, now).get('name:Proefman')

    expect(lines?.map((line) => line.id)).toEqual(['KNVB Beker|Finale', 'Eredivisie|Speelronde 1'])
    expect(topScorersOf(matches)).toMatchObject([{ goals: 2, player: 'Proefman' }])
  })

  it('shows the day of a played match with its year, also in another year than now', () => {
    const result = scorerMatchesOf([match('Speelronde 1', '2025-08-02', [goal('Proefman')])], 'all', noLinks, now)

    expect(result.get('name:Proefman')?.[0]?.dateText).toBe('2 aug 2025')
  })
})
