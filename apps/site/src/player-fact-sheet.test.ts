import { describe, expect, it } from 'vitest'

import type { PlayerPage } from './player-page'
import type { PlayerSeasonFacts } from './player-seasons'

import { factSheetOf } from './player-fact-sheet'

const page: PlayerPage = {
  age: 37,
  birthPlace: 'Testdorp',
  birthYear: '1989',
  bornLongAgo: false,
  country: 'NL',
  deathYear: undefined,
  edited: false,
  line: 'aanvaller',
  name: 'Piet de Proef',
  nameParts: { givenName: 'Piet', surname: 'de Proef' },
  personId: 1,
  readAt: undefined,
  seasons: ['2020/21'],
  slug: 'piet-de-proef',
  wikipedia: undefined,
}

const match = {
  competition: 'Eredivisie' as const,
  goalsAgainst: 1,
  goalsFor: 3,
  home: false,
  id: 7,
  matchDate: '2021-01-17',
  neutral: false,
  opponent: 'Testclub',
  round: 'Speelronde 17',
  season: '2020/21',
}

const facts: PlayerSeasonFacts = {
  appearances: [
    {
      cameOn: true,
      goalsAgainst: 1,
      match,
      red: false,
      season: '2020/21',
      starter: false,
      substituted: false,
      yellow: false,
    },
  ],
  assists: [{ competition: 'Eredivisie', matchId: 7, season: '2020/21' }],
  goals: [{ competition: 'Eredivisie', match, minute: 90, season: '2020/21', stoppage: 2 }],
  matchCounts: [{ lineups: 0, played: 3, reported: 1, season: '2020/21' }],
  minutes: [],
  players: [{ season: '2020/21', shirtNumber: 9 }],
  tables: [],
}

describe('factSheetOf', () => {
  it.each([
    ['every report', [{ lineups: 0, played: 1, reported: 1, season: '2020/21' }], true],
    ['a missing report', [{ lineups: 0, played: 2, reported: 1, season: '2020/21' }], false],
    ['a season without a match we know', [], false],
  ])('says whether we have every report: %s', (_name, matchCounts, expected) => {
    expect(factSheetOf(page, { ...facts, matchCounts }, []).allReports).toBe(expected)
  })

  it('counts as the page does, with the home club first', () => {
    const sheet = factSheetOf(page, facts, [])

    expect(sheet.matches).toEqual([
      {
        assists: 1,
        away: 'sc Heerenveen',
        competition: 'Eredivisie',
        date: '2021-01-17',
        goals: ['90+2'],
        home: 'Testclub',
        round: 'Speelronde 17',
        score: '1–3',
        start: 'invaller',
      },
    ])
    expect(sheet.totals).toMatchObject({ assists: 1, goals: 1, matches: 1, seasons: 1, starts: 0 })
    expect(sheet.seasons[0]).toMatchObject({ missingReports: 2, season: '2020/21', shirtNumber: 9 })
    expect(sheet.allReports).toBe(false)
    expect(sheet.country).toBe('Nederland')
  })

  it('names the matches against us with his goals', () => {
    const sheet = factSheetOf(page, facts, [
      {
        club: 'Testclub',
        competition: 'Eredivisie',
        day: '2012-04-11',
        goals: [{ minute: 45, stoppageMinutes: 2 }],
        goalsAgainst: 5,
        goalsFor: 0,
        home: true,
        id: 3,
        neutral: false,
        round: 'Speelronde 29',
        season: '2011/12',
      },
    ])

    expect(sheet.against).toMatchObject([{ away: 'Testclub', goals: ['45+2'], home: 'sc Heerenveen', score: '0–5' }])
  })

  it('has no age and no full date of birth', () => {
    const sheet = factSheetOf(page, facts, [])

    expect(sheet.birthYear).toBe(1989)
    expect(JSON.stringify(sheet)).not.toMatch(/"age"|37|1989-/u)
  })
})
