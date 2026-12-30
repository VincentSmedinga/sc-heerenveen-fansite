import { describe, expect, it } from 'vitest'

import type { PlayerPage } from './player-page'
import type { PlayerSeasonFacts } from './player-seasons'

import { factsHashOf, factSheetOf } from './player-fact-sheet'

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
  extraTime: false,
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
  matchCounts: [{ played: 3, recorded: 1, season: '2020/21' }],
  minutes: [],
  players: [{ season: '2020/21', shirtNumber: 9 }],
  tables: [],
}

describe('factSheetOf', () => {
  const counts = { played: 1, recorded: 1, season: '2020/21' }

  it.each([
    ['everything', [counts], true, true],
    ['a missing record', [{ ...counts, played: 2 }], false, true],
    ['a goal of ours without a maker', [{ ...counts, unknownScorers: 1 }], true, false],
    ['a match without a known result', [{ ...counts, unknownResults: 1 }], false, false],
    ['a season without a match we know', [], false, false],
  ])('says what is complete: %s', (_name, matchCounts, records, scorers) => {
    const sheet = factSheetOf(page, { ...facts, matchCounts }, [])

    expect([sheet.allRecords, sheet.allScorers]).toEqual([records, scorers])
    for (const figures of [sheet.totals, sheet.seasons[0]!]) {
      expect(figures.goals).toBe(scorers ? 1 : undefined)
      for (const name of ['cleanSheets', 'conceded', 'matches', 'red', 'starts', 'yellow'] as const) {
        expect(figures[name] !== undefined).toBe(records)
      }
      expect(figures).not.toHaveProperty('assists')
    }
  })

  it('leaves a total out when one season lacks it', () => {
    const sheet = factSheetOf(
      page,
      {
        ...facts,
        matchCounts: [counts, { ...counts, recorded: 0, season: '2021/22' }],
        players: [...facts.players, { season: '2021/22', shirtNumber: 9 }],
      },
      [],
    )

    expect(sheet.totals).toEqual({ goals: 1, seasons: 2 })
    expect(sheet.seasons[0]).toHaveProperty('matches', 1)
    expect(sheet.seasons[1]).not.toHaveProperty('matches')
  })

  // The texts are kept with these fingerprints: a sheet without hints (#2507) hashes as the
  // sheet alone. The value changed once, when two of its keys were renamed (#2940).
  it('keeps the fingerprint of a player without hints', () => {
    const before = 'ae2219a12641a5496b1397d3d4f808e656970462b602125b2269a8d748cefebe'

    expect(factsHashOf(factSheetOf(page, facts, []))).toBe(before)
    expect(factsHashOf(factSheetOf(page, facts, []), [])).toBe(before)
  })

  it('takes new and changed hints into the fingerprint', () => {
    const sheet = factSheetOf(page, facts, [])
    const hashes = [[], ['verzonnen feit'], ['ander verzonnen feit']].map((hints) => factsHashOf(sheet, hints))

    expect(new Set(hashes).size).toBe(3)
  })

  it('has the fixed facts of the player, and they change the hash', () => {
    const fixedFacts = { prizes: [{ prize: 'Zilveren Schoen', source: 'archive' as const, year: 2021 }] }
    const sheet = factSheetOf({ ...page, fixedFacts }, facts, [])

    expect(sheet.fixedFacts).toEqual(fixedFacts)
    expect(factsHashOf(sheet)).not.toBe(factsHashOf(factSheetOf(page, facts, [])))
  })

  it('has no figure that still grows for a player of the current squad', () => {
    const seasons = {
      ...facts,
      matchCounts: [counts, { ...counts, season: '2021/22' }],
      players: [...facts.players, { season: '2021/22', shirtNumber: 10 }],
    }
    const sheet = factSheetOf({ ...page, inSquadNow: true }, seasons, [])

    expect(sheet.runningSeason).toBe('2021/22')
    expect(sheet.totals).toEqual({})
    expect(sheet.seasons[0]).toHaveProperty('matches', 1)
    expect(sheet.seasons[1]).toEqual({
      missingRecords: expect.any(Number) as number,
      season: '2021/22',
      shirtNumber: 10,
      source: expect.any(String) as string,
    })
    expect(factSheetOf(page, seasons, []).runningSeason).toBeUndefined()
    expect(factSheetOf(page, seasons, []).totals).toHaveProperty('seasons', 2)
  })

  it('names our place in the league for a season that is over, and for no other', () => {
    const standings = [{ competition: 'Eredivisie', position: 4, season: '2020/21' }]
    const sheetAt = (now: string) => factSheetOf(page, facts, [], standings, new Date(now))

    expect(sheetAt('2021-07-01').seasons[0]?.finish).toEqual({ competition: 'Eredivisie', position: 4 })
    expect(sheetAt('2021-06-30').seasons[0]).not.toHaveProperty('finish')
    expect(factSheetOf(page, facts, [], []).seasons[0]).not.toHaveProperty('finish')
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
    expect(sheet.totals).toEqual({ goals: 1, seasons: 1 })
    expect(sheet.seasons[0]).toMatchObject({ missingRecords: 2, season: '2020/21', shirtNumber: 9 })
    expect(sheet.country).toBe('Nederland')
  })

  it('names the matches against us with his goals', () => {
    const sheet = factSheetOf(page, facts, [
      {
        club: 'Testclub',
        competition: 'Eredivisie',
        day: '2012-04-11',
        extraTime: false,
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
