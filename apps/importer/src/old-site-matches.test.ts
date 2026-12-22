import type { TestDatabase } from '@fansite/db/test-database'

import { sourceDifferenceReasons } from '@fansite/db/match-conflicts'
import {
  adminUsers,
  clubs,
  matchAppearances,
  matchCards,
  matchChanges,
  matchEdits,
  matches,
  matchGoals,
  matchReports,
  matchStatistics,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq, sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { FetchedCrossTable } from './old-site-cross-tables.ts'
import type { OldSiteMatch } from './old-site-file.ts'
import type { OldSiteContext } from './old-site-step.ts'

import { importOldSiteClubs, oldSiteClubIds } from './old-site-clubs.ts'
import { oldSiteDateCorrections } from './old-site-date-corrections.ts'
import { readOldSiteData } from './old-site-file.ts'
import {
  deriveOldSiteMatches,
  importOldSiteMatches,
  oldSiteCompetitions,
  oldSiteSeason,
  readResultNote,
} from './old-site-matches.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

const zeroStatistics = {
  awayCorners: 0,
  awayFouls: 0,
  awayOffside: 0,
  homeCorners: 0,
  homeFouls: 0,
  homeOffside: 0,
}

/** A match of the files: a league match at home that sc Heerenveen won 2-1. */
function oldMatch(overrides: Partial<OldSiteMatch> = {}): OldSiteMatch {
  return {
    attendance: null,
    code: 'nec.thuis',
    competition: 1,
    dateTime: '2001-09-01 20:00:00',
    events: [],
    lineup: [],
    note: null,
    referee: null,
    result: { awayFullTime: 1, awayHalfTime: 0, homeFullTime: 2, homeHalfTime: 1, note: null },
    round: 1,
    season: '0102',
    statistics: { ...zeroStatistics },
    ...overrides,
  }
}

const goal = (minute: number, ours: boolean, kind: null | string = null) => ({
  assist: null,
  event: 1 as const,
  kind,
  minute,
  playerCode: ours ? 'jan.janssen' : null,
  playerName: ours ? null : 'Piet Pietersen',
})

/** The values of one match of the real files, by season and code. */
async function realMatch(season: string, code: string) {
  const { matches: all } = await readOldSiteData()
  const found = all.find((match) => match.season === season && match.code === code)

  if (found === undefined) {
    throw new Error(`${season} ${code} is not in the files`)
  }

  const [derived] = deriveOldSiteMatches([found])

  return derived!.values!
}

describe('the season and the remark of the result', () => {
  it('turns the code of the old database into a season', () => {
    expect(oldSiteSeason('9091')).toBe('1990/91')
    expect(oldSiteSeason('9900')).toBe('1999/00')
    expect(oldSiteSeason('0001')).toBe('2000/01')
    expect(oldSiteSeason('0607')).toBe('2006/07')
  })

  it('reads the remarks of the old editors that say how a match ended', () => {
    expect(readResultNote(null)).toEqual({ kind: 'none' })
    expect(readResultNote('*')).toEqual({ kind: 'none' })
    expect(readResultNote('n.v.')).toEqual({ kind: 'extra' })
    expect(readResultNote('3-2 n.v.')).toEqual({ away: 2, home: 3, kind: 'extra-score' })
    expect(readResultNote('5-3 n.s.')).toEqual({ away: 3, home: 5, kind: 'shootout' })
    expect(readResultNote('doorgegaan')).toEqual({ kind: 'unknown' })
  })
})

describe('the round', () => {
  const league = (count: number, overrides: Partial<OldSiteMatch> = {}) =>
    Array.from({ length: count }, (_, index) =>
      oldMatch({
        code: `club${index}.thuis`,
        dateTime: `2001-09-${String(index + 1).padStart(2, '0')} 20:00:00`,
        round: 1 + Math.floor(index / 2),
        ...overrides,
      }),
    )

  it('numbers a league season of 34 matches in the order of the date, whatever the old numbers are', () => {
    // The old numbers repeat (2000/01 has the rounds 7 to 10 twice), so they must not be used.
    const season = league(34).map((match, index) => ({ ...match, round: index < 8 ? 7 + (index % 4) : index }))
    const rounds = deriveOldSiteMatches(season.toReversed()).map((one) => one.values?.round)

    expect(rounds).toEqual(Array.from({ length: 34 }, (_, index) => `Speelronde ${index + 1}`))
  })

  it('does not copy a gap in the old numbers (1992/93 misses round 3)', () => {
    const season = league(34).map((match, index) => ({ ...match, round: index < 2 ? index + 1 : index + 2 }))
    const rounds = deriveOldSiteMatches(season).map((one) => one.values?.round)

    expect(rounds[2]).toBe('Speelronde 3')
    expect(new Set(rounds).size).toBe(34)
  })

  it('numbers a cup and every season that is not full as a match, even when the old number is zero', () => {
    const cup = league(3, { competition: 2, round: 0 })
    const short = league(4, { competition: 7, round: 0, season: '9192' }).map((match) => ({
      ...match,
      dateTime: match.dateTime.replace('2001', '1991'),
    }))
    const rounds = deriveOldSiteMatches([...cup, ...short]).map(
      (one) => `${one.values?.competition} ${one.values?.round}`,
    )

    expect(rounds).toEqual([
      'Eerste divisie Wedstrijd 1',
      'Eerste divisie Wedstrijd 2',
      'Eerste divisie Wedstrijd 3',
      'Eerste divisie Wedstrijd 4',
      'KNVB Beker Wedstrijd 1',
      'KNVB Beker Wedstrijd 2',
      'KNVB Beker Wedstrijd 3',
    ])
  })

  it('counts a season of its own for each competition', () => {
    const rounds = deriveOldSiteMatches([
      oldMatch({ code: 'a.thuis', competition: 2, dateTime: '2001-09-01 20:00:00' }),
      oldMatch({ code: 'b.thuis', competition: 6, dateTime: '2001-09-02 20:00:00' }),
      oldMatch({ code: 'c.thuis', competition: 2, dateTime: '2001-09-03 20:00:00' }),
    ]).map((one) => `${one.values?.competition} ${one.values?.round}`)

    expect(rounds).toEqual(['KNVB Beker Wedstrijd 1', 'UEFA Cup Wedstrijd 1', 'KNVB Beker Wedstrijd 2'])
  })
})

describe('neutral ground (#1855)', () => {
  it('marks the cup final of 1992/93, which the list of cup rounds names Finale, and no other cup match', () => {
    const final = oldMatch({
      code: 'ajax.bekeruit',
      competition: 2,
      dateTime: '1993-05-20 20:00:00',
      season: '9293',
    })
    const earlier = { ...final, code: 'ajax.bekeruit', dateTime: '1993-02-03 20:00:00' }
    const [first, second] = deriveOldSiteMatches([earlier, final]).map((one) => [
      one.values?.round,
      one.values?.neutral,
    ])

    expect(first).toEqual(['Wedstrijd 1', false])
    expect(second).toEqual(['Finale', true])
  })

  it('does not mark a league match', () => {
    expect(deriveOldSiteMatches([oldMatch()]).map((one) => one.values?.neutral)).toEqual([false])
  })
})

describe('home and away', () => {
  it.each([
    ['nec.thuis', true],
    ['nec.bekerthuis', true],
    ['nec.playoffthuis', true],
    ['nec.uit', false],
    ['nec.bekeruit', false],
    ['nec.playoffuit', false],
  ])('reads %s as home %s', (code, home) => {
    expect(deriveOldSiteMatches([oldMatch({ code })])[0]?.values?.home).toBe(home)
  })

  it('gives the score from the side of sc Heerenveen', () => {
    const [home] = deriveOldSiteMatches([oldMatch()])
    const [away] = deriveOldSiteMatches([oldMatch({ code: 'nec.uit' })])

    expect(home?.values).toMatchObject({ goalsAgainst: 1, goalsFor: 2 })
    expect(away?.values).toMatchObject({ goalsAgainst: 2, goalsFor: 1 })
  })

  it('skips a match whose code says nothing about home or away, and a competition it does not know', () => {
    const [odd, friendly] = deriveOldSiteMatches([
      oldMatch({ code: 'nec.neutraal' }),
      oldMatch({ competition: 9, dateTime: '2001-09-02 20:00:00' }),
    ])

    expect(odd?.skip).toContain('does not say whether')
    expect(friendly?.skip).toContain('competition code 9')
  })
})

describe('extra time and penalties', () => {
  it('reads the eight matches with a remark as the decision says', async () => {
    // Fortuna Sittard (away) and PSV: `n.v.`, the goal minutes give the score after 90 minutes.
    expect(await realMatch('9293', 'fortunasittard.bekeruit')).toMatchObject({
      afterNinetyAgainst: 0,
      afterNinetyFor: 0,
      extraTime: true,
      goalsAgainst: 0,
      goalsFor: 1,
    })
    expect(await realMatch('9293', 'psv.bekerthuis')).toMatchObject({
      afterNinetyAgainst: 1,
      afterNinetyFor: 1,
      extraTime: true,
      goalsAgainst: 1,
      goalsFor: 2,
    })
    // Cambuur and NAC 1994/95: the last goal of sc Heerenveen falls in minute 96 and 91.
    expect(await realMatch('9495', 'cambuurleeuwarden.bekerthuis')).toMatchObject({
      afterNinetyAgainst: 2,
      afterNinetyFor: 2,
      extraTime: true,
      goalsAgainst: 2,
      goalsFor: 3,
    })
    expect(await realMatch('9495', 'nac.bekerthuis')).toMatchObject({
      afterNinetyAgainst: 2,
      afterNinetyFor: 2,
      extraTime: true,
      goalsAgainst: 2,
      goalsFor: 3,
    })
    // `1-0 n.v.` away at Cambuur: 0-0 after 90 minutes, Cambuur scored in extra time.
    expect(await realMatch('9596', 'cambuurleeuwarden.bekeruit')).toMatchObject({
      afterNinetyAgainst: 0,
      afterNinetyFor: 0,
      extraTime: true,
      goalsAgainst: 1,
      goalsFor: 0,
    })
    // `3-2 n.v.` at home against TOP Oss: 2-2 after 90 minutes.
    expect(await realMatch('9697', 'toposs.bekerthuis')).toMatchObject({
      afterNinetyAgainst: 2,
      afterNinetyFor: 2,
      extraTime: true,
      goalsAgainst: 2,
      goalsFor: 3,
    })
    // `4-2 n.v.` away at Varteks: 2-1 for Varteks after 90 minutes, 4-2 after extra time.
    expect(await realMatch('9899', 'nkvarteksvarazdin.uit')).toMatchObject({
      afterNinetyAgainst: 2,
      afterNinetyFor: 1,
      extraTime: true,
      goalsAgainst: 4,
      goalsFor: 2,
    })
    // `5-3 n.s.` at home against Willem II: level after extra time, and the shoot-out.
    expect(await realMatch('0102', 'willemii.bekerthuis')).toMatchObject({
      afterNinetyAgainst: null,
      afterNinetyFor: null,
      extraTime: true,
      goalsAgainst: 0,
      goalsFor: 0,
      penaltiesAgainst: 3,
      penaltiesFor: 5,
    })
  })

  it('gives a match without a remark no extra time and no score after 90 minutes', async () => {
    expect(await realMatch('0001', 'fcutrecht.uit')).toMatchObject({
      afterNinetyAgainst: null,
      afterNinetyFor: null,
      extraTime: false,
      penaltiesAgainst: null,
      penaltiesFor: null,
    })
  })

  it('leaves the score after 90 minutes empty when the goals do not prove it', () => {
    const cup = { competition: 2, result: { ...oldMatch().result, note: 'n.v.' } }
    const [missing, unknownMinute, own] = deriveOldSiteMatches([
      oldMatch({ ...cup, code: 'a.thuis', events: [goal(10, true)] }),
      oldMatch({
        ...cup,
        code: 'b.thuis',
        dateTime: '2001-09-02 20:00:00',
        events: [goal(0, true), goal(100, true), goal(50, false)],
      }),
      oldMatch({
        ...cup,
        code: 'c.thuis',
        dateTime: '2001-09-03 20:00:00',
        events: [goal(10, true), goal(100, true, 'eigen doelpunt'), goal(50, false)],
      }),
    ])

    for (const one of [missing, unknownMinute, own]) {
      expect(one?.values).toMatchObject({ afterNinetyAgainst: null, afterNinetyFor: null, extraTime: true })
    }
  })

  it('does not give a league match extra time, and says so', () => {
    const [one] = deriveOldSiteMatches([oldMatch({ result: { ...oldMatch().result, note: 'n.v.' } })])

    expect(one?.values?.extraTime).toBe(false)
    expect(one?.lines.join('\n')).toContain('a league match has no extra time')
  })

  it('does not take a score after extra time that is lower than the score after 90 minutes', () => {
    const [one] = deriveOldSiteMatches([
      oldMatch({ competition: 2, result: { ...oldMatch().result, note: '1-0 n.v.' } }),
    ])

    expect(one?.values).toMatchObject({ extraTime: false, goalsAgainst: 1, goalsFor: 2 })
    expect(one?.lines).toHaveLength(1)
  })

  it('does not take a shoot-out of a match that was not level', () => {
    const [one] = deriveOldSiteMatches([
      oldMatch({ competition: 2, result: { ...oldMatch().result, note: '5-3 n.s.' } }),
    ])

    expect(one?.values).toMatchObject({ extraTime: false, penaltiesFor: null })
  })
})

describe('the score at half-time', () => {
  it('gives the score at half-time from the side of sc Heerenveen', () => {
    const [home] = deriveOldSiteMatches([oldMatch()])
    const [away] = deriveOldSiteMatches([oldMatch({ code: 'nec.uit' })])

    expect(home?.values).toMatchObject({ halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'oude-fansite' })
    expect(away?.values).toMatchObject({ halfTimeAgainst: 1, halfTimeFor: 0 })
  })

  it('keeps 0-0 at half-time, which is a score and not an unknown', () => {
    const [zero] = deriveOldSiteMatches([
      oldMatch({ result: { awayFullTime: 1, awayHalfTime: 0, homeFullTime: 2, homeHalfTime: 0, note: null } }),
    ])

    expect(zero?.values).toMatchObject({ halfTimeAgainst: 0, halfTimeFor: 0 })
  })

  it('leaves the score at half-time empty for a `*` in 1990/91, which the old fansite filled with 0-0', () => {
    const [unknown] = deriveOldSiteMatches([
      oldMatch({
        result: { awayFullTime: 1, awayHalfTime: 0, homeFullTime: 2, homeHalfTime: 0, note: '*' },
        season: '9091',
      }),
    ])

    expect(unknown?.values).toMatchObject({
      goalsFor: 2,
      halfTimeAgainst: null,
      halfTimeFor: null,
      halfTimeSource: null,
    })
    expect(unknown?.halfTimeUnknown).toBe(true)
  })

  it('keeps 0-0 at half-time when a match with a `*` ended 0-0, and reads a `*` of other seasons as before', () => {
    const [goalless] = deriveOldSiteMatches([
      oldMatch({
        result: { awayFullTime: 0, awayHalfTime: 0, homeFullTime: 0, homeHalfTime: 0, note: '*' },
        season: '9091',
      }),
    ])
    const [later] = deriveOldSiteMatches([
      oldMatch({
        result: { awayFullTime: 1, awayHalfTime: 0, homeFullTime: 2, homeHalfTime: 0, note: '*' },
        season: '9192',
      }),
    ])

    expect(goalless?.values).toMatchObject({ halfTimeAgainst: 0, halfTimeFor: 0, halfTimeSource: 'oude-fansite' })
    expect(later?.values).toMatchObject({ halfTimeAgainst: 0, halfTimeFor: 0 })
  })

  it('does not take a score above the final score, says so, and keeps the match', () => {
    const [odd] = deriveOldSiteMatches([
      oldMatch({ result: { awayFullTime: 1, awayHalfTime: 0, homeFullTime: 2, homeHalfTime: 3, note: null } }),
    ])

    expect(odd?.values).toMatchObject({ goalsFor: 2, halfTimeAgainst: null, halfTimeFor: null })
    expect(odd?.lines.join('\n')).toContain('half-time 3-0 is higher than the score of the regular playing time 2-1')
  })

  it('counts against the score after 90 minutes when there was extra time', () => {
    const extra = (homeHalfTime: number) =>
      deriveOldSiteMatches([
        oldMatch({
          competition: 2,
          events: [goal(10, true), goal(80, false), goal(100, true)],
          result: { awayFullTime: 1, awayHalfTime: 0, homeFullTime: 2, homeHalfTime, note: 'n.v.' },
        }),
      ])[0]

    expect(extra(1)?.values).toMatchObject({ afterNinetyFor: 1, halfTimeFor: 1 })
    expect(extra(2)?.values).toMatchObject({ halfTimeFor: null })
  })
})

describe('the kick-off', () => {
  const at = (dateTime: string) => deriveOldSiteMatches([oldMatch({ dateTime })])[0]!.values!

  it('is Amsterdam time, also around the change to summer time (25 March 2001)', () => {
    expect(at('2001-03-24 20:00:00').kickoffAt?.toISOString()).toBe('2001-03-24T19:00:00.000Z')
    expect(at('2001-03-25 20:00:00').kickoffAt?.toISOString()).toBe('2001-03-25T18:00:00.000Z')
  })

  it('is Amsterdam time, also around the change to winter time (28 October 2001)', () => {
    expect(at('2001-10-27 20:00:00').kickoffAt?.toISOString()).toBe('2001-10-27T18:00:00.000Z')
    expect(at('2001-10-28 20:00:00').kickoffAt?.toISOString()).toBe('2001-10-28T19:00:00.000Z')
  })

  it('keeps the local day as the date of the match, also late in the evening', () => {
    expect(at('2001-03-24 23:30:00')).toMatchObject({ dateText: null, matchDate: '2001-03-24' })
  })

  it('is empty for 00:00: the match has a date and no time', () => {
    expect(at('1991-11-08 00:00:00')).toMatchObject({ dateText: null, kickoffAt: null, matchDate: '1991-11-08' })
  })
})

describe('referee, attendance, remark and statistics', () => {
  it('takes the referee and the attendance, and reads empty and 0 as unknown', () => {
    const [known, unknown] = deriveOldSiteMatches([
      oldMatch({ attendance: 13_500, referee: 'Jan Wegereef' }),
      oldMatch({ attendance: 0, dateTime: '2001-09-02 20:00:00', referee: '  ' }),
    ])

    expect(known?.values).toMatchObject({ attendance: 13_500, referee: 'Jan Wegereef' })
    expect(unknown?.values).toMatchObject({ attendance: null, referee: null })
  })

  it('leaves out the "X. " that stands for a first name the old fansite did not know', () => {
    const referee = (name: string) => deriveOldSiteMatches([oldMatch({ referee: name })])[0]!.values!.referee

    expect(referee('X. Proefman')).toBe('Proefman')
    expect(referee('  X.  van Proef ')).toBe('van Proef')
    expect(referee('X.')).toBeNull()
    // Only the "X." in front of the name stands for an unknown first name.
    expect(referee('A. X. Proefman')).toBe('A. X. Proefman')
    expect(referee('Xander Proefman')).toBe('Xander Proefman')
  })

  it('leaves out a referee or an attendance that the database does not take, and says so', () => {
    const [one] = deriveOldSiteMatches([oldMatch({ attendance: 150_001, referee: 'x'.repeat(101) })])

    expect(one?.values).toMatchObject({ attendance: null, referee: null })
    expect(one?.lines).toHaveLength(2)
  })

  it('keeps only the remarks that are a fact for a visitor', () => {
    const note = (text: null | string) => deriveOldSiteMatches([oldMatch({ note: text })])[0]!.values!.note

    expect(note('Debuut in Eredivisie')).toBe('Debuut in Eredivisie')
    expect(note('kwartfinale')).toBe('Kwartfinale')
    expect(note('begon later door file')).toBe('Begon later door file')
    expect(note('28 januari afgelast wegens sneeuw')).toBe('28 januari afgelast wegens sneeuw')
    for (const dropped of [
      'Datum klopt niet',
      'naar zondag als Uefa Cup',
      'was 14/9',
      '*',
      'Play-off',
      'http://members.tripod.com/~rodajc/',
      'olympia.fortunecity.com/lipinsky/524/',
      'constructor',
      'toString',
      null,
    ]) {
      expect(note(dropped)).toBeNull()
    }
  })

  it('gives the statistics from the side of sc Heerenveen, and none when all six are 0', () => {
    const statistics = { ...zeroStatistics, awayCorners: 3, awayFouls: 12, homeCorners: 7, homeOffside: 2 }
    const [home, away, none] = deriveOldSiteMatches([
      oldMatch({ statistics }),
      oldMatch({ code: 'nec.uit', dateTime: '2001-09-02 20:00:00', statistics }),
      oldMatch({ code: 'x.uit', dateTime: '2001-09-03 20:00:00' }),
    ])

    expect(home?.statistics).toEqual({
      cornersAgainst: 3,
      cornersFor: 7,
      foulsAgainst: 12,
      foulsFor: 0,
      offsidesAgainst: 0,
      offsidesFor: 2,
      source: 'Oude fansite',
    })
    expect(away?.statistics).toEqual({
      cornersAgainst: 7,
      cornersFor: 3,
      foulsAgainst: 0,
      foulsFor: 12,
      offsidesAgainst: 2,
      offsidesFor: 0,
      source: 'Oude fansite',
    })
    expect(none?.statistics).toBeNull()
  })
})

describe('the step matches', () => {
  const oldClubs = [
    { code: 'nec', country: 'NL', name: 'NEC' },
    { code: 'ajax', country: 'NL', name: 'Ajax' },
  ]
  let adminId = 0

  beforeEach(async () => {
    for (const table of ['match_changes', 'match_edits', 'match_statistics', 'matches', 'clubs', 'admin_users']) {
      await database.pool.query(`DELETE FROM ${table}`)
    }
    await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('redactie@example.org', 'editor')")
    adminId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  })

  /** Runs the step on a list of matches with the clubs of `oldClubs`. */
  async function run(list: OldSiteMatch[]) {
    await importOldSiteClubs(database.db, oldClubs)

    return importOldSiteMatches(database.db, list, oldClubs, await oldSiteClubIds(database.db, oldClubs))
  }

  const rows = () => database.db.select().from(matches).orderBy(asc(matches.matchDate))

  it('links the referee, and keeps the note of a substitute when it runs again', async () => {
    const list = [oldMatch({ referee: "Proef Persoon (Sch) (37' Piet Maquette)" })]

    await run(list)

    const [first] = await rows()

    expect(first).toMatchObject({
      note: 'In minuut 37 verving Piet Maquette de scheidsrechter.',
      refereeId: expect.any(Number),
    })

    const again = await run(list)

    expect(again).toMatchObject({ changed: 0, unchanged: 1 })
    expect((await rows())[0]).toEqual(first)

    await run([oldMatch({ referee: 'Jan Voorbeeld' })])

    expect((await rows())[0]?.refereeId).not.toBe(first?.refereeId)
  })

  it('makes the rows of a played match with its club, its source and its statistics', async () => {
    const report = await run([
      oldMatch({
        attendance: 13_500,
        referee: 'Jan Wegereef',
        statistics: { ...zeroStatistics, awayFouls: 9, homeCorners: 5 },
      }),
      oldMatch({ code: 'ajax.uit', dateTime: '2001-09-02 00:00:00' }),
    ])
    const [first, second] = await rows()
    const [nec] = await database.db.select().from(clubs).where(eq(clubs.name, 'NEC'))

    expect(report).toMatchObject({ changed: 0, created: 2, skipped: 0, unchanged: 0 })
    expect(first).toMatchObject({
      attendance: 13_500,
      clubId: nec?.id,
      competition: 'Eredivisie',
      dataSource: 'oude-fansite',
      goalsAgainst: 1,
      goalsFor: 2,
      home: true,
      opponent: 'NEC',
      referee: 'Jan Wegereef',
      round: 'Wedstrijd 1',
      season: '2001/02',
      stadium: null,
      status: 'played',
    })
    expect(first?.kickoffAt?.toISOString()).toBe('2001-09-01T18:00:00.000Z')
    expect(second).toMatchObject({ home: false, kickoffAt: null, matchDate: '2001-09-02', opponent: 'Ajax' })
    // The numbers of TheStatsAPI stay empty: the old fansite did not have them (#2344).
    expect(await database.db.select().from(matchStatistics)).toEqual([
      {
        bigChancesAgainst: null,
        bigChancesFor: null,
        cornersAgainst: 0,
        cornersFor: 5,
        expectedGoalsAgainst: null,
        expectedGoalsFor: null,
        foulsAgainst: 9,
        foulsFor: 0,
        matchId: first?.id,
        offsidesAgainst: 0,
        offsidesFor: 0,
        possessionAgainst: null,
        possessionFor: null,
        shotsAgainst: null,
        shotsFor: null,
        shotsOnTargetAgainst: null,
        shotsOnTargetFor: null,
        source: 'Oude fansite',
      },
    ])
  })

  it('changes nothing in a second run, and leaves the ids as they are', async () => {
    const list = [
      oldMatch({ statistics: { ...zeroStatistics, homeCorners: 5 } }),
      oldMatch({
        code: 'ajax.bekeruit',
        competition: 2,
        dateTime: '2001-09-02 20:00:00',
        result: { ...oldMatch().result, note: '5-3 n.s.' },
      }),
    ]

    await run(list)

    const before = { rows: await rows(), statistics: await database.db.select().from(matchStatistics) }
    const report = await run(list)

    expect(report).toMatchObject({ changed: 0, created: 0, skipped: 0, unchanged: 2 })
    expect({ rows: await rows(), statistics: await database.db.select().from(matchStatistics) }).toEqual(before)
  })

  it('updates a row of its own source when the file says something else', async () => {
    await run([oldMatch({ statistics: { ...zeroStatistics, homeCorners: 5 } })])

    const report = await run([oldMatch({ referee: 'Jan Wegereef', statistics: { ...zeroStatistics, homeCorners: 6 } })])

    expect(report).toMatchObject({ changed: 1, created: 0, unchanged: 0 })
    expect(report.lines.join('\n')).toContain('referee, statistics updated')
    expect((await rows())[0]?.referee).toBe('Jan Wegereef')
    expect((await database.db.select().from(matchStatistics))[0]?.cornersFor).toBe(6)
  })

  it('leaves a row of TheStatsAPI as it is (#2344)', async () => {
    await run([oldMatch({ statistics: { ...zeroStatistics, homeCorners: 5 } })])
    await database.pool.query("UPDATE match_statistics SET source = 'TheStatsAPI', corners_for = 8, shots_for = 12")

    const report = await run([oldMatch({ statistics: { ...zeroStatistics, homeCorners: 6 } })])

    expect(report).toMatchObject({ changed: 0, created: 0, unchanged: 1 })
    expect((await database.db.select().from(matchStatistics))[0]).toMatchObject({
      cornersFor: 8,
      shotsFor: 12,
      source: 'TheStatsAPI',
    })
  })

  it('takes the "X. " out of the name an older run stored, once', async () => {
    const list = [oldMatch({ referee: 'X. Proefman' })]

    await run(list)
    // An older run stored the name as the file has it.
    await database.pool.query("UPDATE matches SET referee = 'X. Proefman'")

    const report = await run(list)

    expect(report).toMatchObject({ changed: 1, created: 0, unchanged: 0 })
    expect(report.lines.join('\n')).toContain('referee updated')
    expect(await rows()).toMatchObject([{ referee: 'Proefman' }])
    expect(await run(list)).toMatchObject({ changed: 0, unchanged: 1 })
  })

  /** A match of Wikipedia against NEC on a date, under a round of its own. */
  async function wikipediaMatch(values: Partial<typeof matches.$inferInsert> = {}) {
    await run([])
    await importOldSiteClubs(database.db, oldClubs)

    const [club] = await database.db.select().from(clubs).limit(1)

    await database.db.insert(matches).values({
      clubId: club!.id,
      competition: 'Eredivisie',
      dataSource: 'wikipedia',
      goalsAgainst: 1,
      goalsFor: 2,
      home: true,
      kickoffAt: new Date('2001-09-01T18:00:00Z'),
      matchDate: '2001-09-01',
      opponent: 'N.E.C.',
      round: 'Eerste ronde',
      season: '2001/02',
      status: 'played',
      ...values,
    })
  }

  it('makes no second row for a match that Wikipedia has under another round, and fills what is empty', async () => {
    await wikipediaMatch({ referee: null })

    const report = await run([oldMatch({ referee: 'Piet Fluit' })])

    expect(report).toMatchObject({ changed: 1, created: 0, skipped: 0 })
    expect(await rows()).toMatchObject([{ dataSource: 'wikipedia', referee: 'Piet Fluit', round: 'Eerste ronde' }])
  })

  it('makes the row with the score at half-time, and leaves what the editors filled in as it is', async () => {
    await run([oldMatch()])
    expect(await rows()).toMatchObject([{ halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'oude-fansite' }])

    // An editor corrects it; a new run of the same file doesn't undo that.
    await database.pool.query(
      "UPDATE matches SET half_time_for = 2, half_time_against = 1, half_time_source = 'redactie'",
    )

    const report = await run([oldMatch()])

    expect(report).toMatchObject({ changed: 0, unchanged: 1 })
    expect(await rows()).toMatchObject([{ halfTimeAgainst: 1, halfTimeFor: 2, halfTimeSource: 'redactie' }])
  })

  it('empties a score at half-time that the old fansite did not know, once, and leaves what the editors filled in', async () => {
    const known = oldMatch({ season: '9091' })
    const unknown = { ...known, result: { ...known.result, homeHalfTime: 0, note: '*' } }
    const other = oldMatch({ code: 'ajax.thuis', dateTime: '2001-09-02 20:00:00', season: '9091' })
    const otherUnknown = { ...other, result: { ...other.result, homeHalfTime: 0, note: '*' } }

    // An older import took the 0-0 as a fact.
    await run([known, other])
    await database.pool.query("UPDATE matches SET half_time_for = 0, half_time_against = 0 WHERE opponent <> 'Ajax'")
    await database.pool.query(
      "UPDATE matches SET half_time_for = 2, half_time_against = 1, half_time_source = 'redactie' WHERE opponent = 'Ajax'",
    )

    const report = await run([unknown, otherUnknown])

    expect(report.lines.join('\n')).toContain('1 scores at half-time are emptied')
    expect(await rows()).toMatchObject([
      { halfTimeAgainst: null, halfTimeFor: null, halfTimeSource: null },
      { halfTimeAgainst: 1, halfTimeFor: 2, halfTimeSource: 'redactie' },
    ])
    expect(await run([unknown, otherUnknown])).toMatchObject({ changed: 0, unchanged: 2 })
  })

  it('fills an empty score at half-time of its own row, which an older run left empty', async () => {
    await run([oldMatch()])
    await database.pool.query(
      'UPDATE matches SET half_time_for = NULL, half_time_against = NULL, half_time_source = NULL',
    )
    await run([oldMatch()])

    expect(await rows()).toMatchObject([{ halfTimeAgainst: 0, halfTimeFor: 1 }])
  })

  it('fills an empty score at half-time of a match of another source, and never changes one that is filled', async () => {
    await wikipediaMatch()
    await run([oldMatch()])
    expect(await rows()).toMatchObject([{ dataSource: 'wikipedia', halfTimeAgainst: 0, halfTimeFor: 1 }])

    await database.pool.query(
      "UPDATE matches SET half_time_for = 2, half_time_against = 1, half_time_source = 'redactie'",
    )

    const report = await run([oldMatch()])

    expect(await rows()).toMatchObject([{ halfTimeAgainst: 1, halfTimeFor: 2 }])
    // A different score at half-time is not a change that waits for the editors.
    expect(report.lines.join('\n')).not.toContain('differs')
    expect(await database.db.select().from(matchChanges)).toHaveLength(0)
  })

  it('leaves the score at half-time out of a match of another source whose result is lower, and says so', async () => {
    // Wikipedia has 1-0; the old fansite has 2-1 at half-time, which does not fit that.
    await wikipediaMatch({ goalsAgainst: 0, goalsFor: 1 })

    const report = await run([
      oldMatch({ result: { awayFullTime: 1, awayHalfTime: 0, homeFullTime: 2, homeHalfTime: 2, note: null } }),
    ])

    expect(await rows()).toMatchObject([{ goalsFor: 1, halfTimeAgainst: null, halfTimeFor: null }])
    expect(report.lines.join('\n')).toContain('higher than the result that match')
  })

  it('leaves the score at half-time out of its own row whose result the editors keep, and does not fail', async () => {
    await run([
      oldMatch({ result: { awayFullTime: 1, awayHalfTime: 0, homeFullTime: 2, homeHalfTime: 0, note: null } }),
    ])
    await database.pool.query(
      'UPDATE matches SET goals_for = 1, goals_against = 0, half_time_for = NULL, half_time_against = NULL, half_time_source = NULL',
    )
    await database.pool.query(
      "INSERT INTO match_edits (match_id, before_goals, before_match, edited_at, edited_by, result_edited, reason) SELECT id, '[]', '{}', NOW(), ?, 1, 'Anders' FROM matches",
      [adminId],
    )

    const report = await run([
      oldMatch({ result: { awayFullTime: 1, awayHalfTime: 0, homeFullTime: 2, homeHalfTime: 2, note: null } }),
    ])

    expect(await rows()).toMatchObject([{ goalsFor: 1, halfTimeFor: null }])
    expect(report.lines.join('\n')).toContain('higher than the result of the row')
  })

  it('keeps a field that differs from the other source as a change that waits, once, and leaves the match', async () => {
    await wikipediaMatch({ goalsFor: 3 })

    const report = await run([oldMatch()])

    expect(report.lines.join('\n')).toMatch(
      /2001\/02 nec\.thuis: the result differs from match \d+ of wikipedia, kept as a change that waits for the editors/,
    )
    expect(report.lines.join('\n')).not.toContain('match difference:')
    expect(await rows()).toMatchObject([{ goalsFor: 3 }])
    expect(await database.db.select().from(matchChanges)).toMatchObject([
      {
        newValue: 'sc Heerenveen 2–1 N.E.C.',
        oldValue: 'sc Heerenveen 3–1 N.E.C.',
        part: 'result',
        reason: sourceDifferenceReasons['oude-fansite'],
        status: 'pending',
      },
    ])

    // The next run sees the same difference and says nothing new.
    const again = await run([oldMatch()])

    expect(again.lines.join('\n')).not.toContain('kept as a change')
    expect(await database.db.select().from(matchChanges)).toMatchObject([{ status: 'pending', timesSeen: 2 }])

    // The difference is gone when the files say what the match has.
    await run([oldMatch({ result: { ...oldMatch().result, homeFullTime: 3 } })])
    expect(await database.db.select().from(matchChanges)).toMatchObject([
      { resolution: 'reverted', status: 'rejected' },
    ])
  })

  it('leaves a part of its own match alone once the editors took another source over', async () => {
    await run([oldMatch()])

    const [own] = await rows()

    // Wikipedia said 3-1, and an editor took that over.
    await database.db.update(matches).set({ goalsFor: 3 }).where(eq(matches.id, own!.id))
    await database.db.insert(matchChanges).values({
      changed: 'uitslag',
      class: 'suspicious',
      competition: own!.competition,
      decidedAt: new Date(),
      firstSeenAt: new Date(),
      lastSeenAt: new Date(),
      matchId: own!.id,
      newValue: 'sc Heerenveen 3–1 N.E.C.',
      oldValue: 'sc Heerenveen 2–1 N.E.C.',
      part: 'result',
      reason: sourceDifferenceReasons.wikipedia,
      resolution: 'person',
      round: own!.round,
      season: own!.season,
      status: 'accepted',
    })

    await database.db.update(matches).set({ home: false }).where(eq(matches.id, own!.id))

    expect(await run([oldMatch({ referee: 'Piet Fluit' })])).toMatchObject({ changed: 1 })
    // The result stays as the editors decided, with who played at home; the rest still follows
    // the files.
    expect(await rows()).toMatchObject([{ goalsFor: 3, home: false, referee: 'Piet Fluit' }])
  })

  it('finds a match that moved by a day, and makes a new row for one that moved further', async () => {
    await wikipediaMatch({ matchDate: '2001-09-02' })

    expect(await run([oldMatch()])).toMatchObject({ created: 0 })
    expect(await rows()).toHaveLength(1)

    await database.pool.query('DELETE FROM matches')
    await wikipediaMatch({ matchDate: '2001-10-10' })

    expect(await run([oldMatch()])).toMatchObject({ created: 1 })
    expect(await rows()).toHaveLength(2)
  })

  it('leaves the facts the editors entered as they are, also for a match found by its date', async () => {
    await run([oldMatch({ attendance: 4000, referee: 'Piet Fluit' })])

    const [own] = await rows()

    await database.db.update(matches).set({ attendance: 4500, referee: 'Bas Nijhuis' }).where(eq(matches.id, own!.id))
    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: JSON.stringify({ attendance: 4000, referee: 'Piet Fluit' }),
      editedAt: new Date('2026-11-09T10:00:00Z'),
      editedBy: adminId,
      factsEdited: true,
      matchId: own!.id,
      reason: 'Beter bekend',
    })

    await run([oldMatch({ attendance: 4000, referee: 'Piet Fluit' })])
    expect((await rows())[0]).toMatchObject({ attendance: 4500, referee: 'Bas Nijhuis' })

    // A match of another source on the same day: the flagged facts are not filled or compared.
    await database.pool.query("UPDATE matches SET data_source = 'wikipedia', round = 'Eerste ronde'")

    const report = await run([oldMatch({ attendance: 4000, referee: 'Piet Fluit' })])

    expect(report.lines.join('\n')).not.toContain('match difference')
    expect((await rows())[0]).toMatchObject({ attendance: 4500, referee: 'Bas Nijhuis' })
  })

  it('never changes a match the editors added: on its key, or found by its day', async () => {
    await wikipediaMatch({
      dataSource: 'redactie',
      referee: null,
      round: 'Wedstrijd 1',
      sourceLine: 'Krant, 1 sep 2001',
    })

    // Under the same key: the step skips it.
    const sameKey = await run([oldMatch({ referee: 'Piet Fluit' })])

    expect(sameKey).toMatchObject({ created: 0, skipped: 1 })

    // Under another round, on the same day: the step finds it, and fills nothing.
    await database.pool.query("UPDATE matches SET round = 'Finale'")

    const found = await run([oldMatch({ referee: 'Piet Fluit', result: { ...oldMatch().result, homeFullTime: 3 } })])

    expect(found).toMatchObject({ changed: 0, created: 0 })
    expect(found.lines.join('\n')).toContain('the result differs from match')
    expect(await database.db.select().from(matchChanges)).toMatchObject([{ part: 'result', status: 'pending' }])
    expect(await rows()).toMatchObject([{ dataSource: 'redactie', referee: null, round: 'Finale' }])
  })

  it('keeps two matches against the same club within a day, and says so', async () => {
    await wikipediaMatch({ matchDate: '2001-09-02', round: 'Eerste ronde' })
    await database.db.insert(matches).values({
      ...(await rows())[0]!,
      id: undefined,
      matchDate: '2001-09-01',
      round: 'Replay',
    })

    const report = await run([oldMatch()])

    expect(report).toMatchObject({ created: 1 })
    expect(report.lines.join('\n')).toContain('2 matches against the same club within a day')
    expect(await rows()).toHaveLength(3)
  })

  it('leaves the kick-off and the result that the editors filled in as they are', async () => {
    await run([oldMatch()])

    const [stored] = await rows()
    const edited = new Date('2001-09-01T17:00:00Z')

    await database.db
      .update(matches)
      .set({ goalsAgainst: 3, goalsFor: 3, kickoffAt: edited })
      .where(eq(matches.id, stored!.id))
    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date(),
      editedBy: adminId,
      kickoffEdited: true,
      matchId: stored!.id,
      reason: 'De redactie wist het beter',
      resultEdited: true,
    })

    const report = await run([oldMatch({ referee: 'Jan Wegereef' })])
    const [after] = await rows()

    expect(report).toMatchObject({ changed: 1 })
    expect(after).toMatchObject({ goalsAgainst: 3, goalsFor: 3, referee: 'Jan Wegereef' })
    expect(after?.kickoffAt?.getTime()).toBe(edited.getTime())
  })

  it('follows the file again for the part the editors did not fill in', async () => {
    await run([oldMatch()])

    const [stored] = await rows()

    await database.db.update(matches).set({ goalsFor: 3 }).where(eq(matches.id, stored!.id))
    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date(),
      editedBy: adminId,
      kickoffEdited: true,
      matchId: stored!.id,
      reason: 'De redactie wist het beter',
    })
    await run([oldMatch()])

    expect((await rows())[0]?.goalsFor).toBe(2)
  })

  it('never removes a row: a match that left the files is reported', async () => {
    await run([oldMatch(), oldMatch({ code: 'ajax.thuis', dateTime: '2001-09-02 20:00:00' })])

    const report = await run([oldMatch()])

    expect(await rows()).toHaveLength(2)
    expect(
      await database.db
        .select()
        .from(matches)
        .where(sql`1 = 1`),
    ).toHaveLength(2)
    expect(report.lines.join('\n')).toContain('is no longer in the files, left as it is')
  })

  it('skips a match whose club is not in the database', async () => {
    const report = await importOldSiteMatches(database.db, [oldMatch()], oldClubs, new Map())

    expect(report).toMatchObject({ created: 0, skipped: 1 })
    expect(report.lines.join('\n')).toContain("its club 'nec' is not in the database")
  })

  it('counts the remarks it does not copy in one line', async () => {
    const report = await run([
      oldMatch({ note: 'Datum klopt niet' }),
      oldMatch({ code: 'ajax.thuis', dateTime: '2001-09-02 20:00:00', note: 'Debuut in Eredivisie' }),
    ])

    expect(report.lines).toEqual(['1 remarks of the old editors are not copied to the note: they are working notes'])
    expect((await rows()).map((row) => row.note)).toEqual([null, 'Debuut in Eredivisie'])
  })
})

/** Twelve made-up clubs for a made-up cross table: sc Heerenveen, NEC, Ajax and fillers. */
const tableClubs = ['sc Heerenveen', 'NEC', 'Ajax', ...Array.from({ length: 9 }, (_, index) => `Club ${index + 1}`)]

/** A made-up page with a cross table, every home club wins 1 – 0 except where `cells` says. */
function crossTablePage(cells: Record<string, string> = {}) {
  return [
    '== Uitslagen ==',
    '{| class="wikitable"',
    '|-',
    '! Thuis / Uit',
    ...tableClubs.map((club) => `! [[${club}|C]]`),
    ...tableClubs.flatMap((home) => [
      '|-',
      `|[[${home}]]||${tableClubs
        .map((away) => cells[`${home}-${away}`] ?? (home === away ? ' ' : '1 – 0'))
        .join('||')}`,
    ]),
    '|}',
    '',
    '== Topscorers ==',
  ].join('\n')
}

/** The pages Wikipedia would give for the seasons asked for, or why there are none. */
const wikipedia =
  (cells: Record<string, string>, failure?: string): NonNullable<OldSiteContext['crossTables']> =>
  async (seasons) =>
    seasons.map((season): FetchedCrossTable =>
      failure === undefined
        ? { ...season, kind: 'page', text: crossTablePage(cells) }
        : { ...season, kind: 'none', reason: failure },
    )

describe('a match of which the old fansite recorded nothing (#1622)', () => {
  const oldClubs = [
    { code: 'nec', country: 'NL', name: 'NEC' },
    { code: 'ajax', country: 'NL', name: 'Ajax' },
  ]
  const nothing = { awayFullTime: 0, awayHalfTime: 0, homeFullTime: 0, homeHalfTime: 0, note: null }
  const empty = (overrides: Partial<OldSiteMatch> = {}) => oldMatch({ result: nothing, ...overrides })
  const cup = { code: 'nec.bekerthuis', competition: 2 }
  let adminId = 0

  beforeEach(async () => {
    for (const table of ['match_changes', 'match_edits', 'match_statistics', 'matches', 'clubs', 'admin_users']) {
      await database.pool.query(`DELETE FROM ${table}`)
    }
    await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('redactie@example.org', 'editor')")
    adminId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  })

  async function run(list: OldSiteMatch[], crossTables?: OldSiteContext['crossTables']) {
    await importOldSiteClubs(database.db, oldClubs)

    return importOldSiteMatches(
      database.db,
      list,
      oldClubs,
      await oldSiteClubIds(database.db, oldClubs),
      new Date(),
      crossTables,
    )
  }

  const rows = () => database.db.select().from(matches).orderBy(asc(matches.matchDate))

  it('gives a match without a league table no result, with its day and its club', async () => {
    const report = await run([empty(cup)])
    const [row] = await rows()

    expect(row).toMatchObject({
      attendance: null,
      goalsAgainst: null,
      goalsFor: null,
      halfTimeAgainst: null,
      halfTimeFor: null,
      halfTimeSource: null,
      matchDate: '2001-09-01',
      opponent: 'NEC',
      status: 'result_unknown',
    })
    expect(report.lines).toContain(
      '2001/02: 1 matches without a result (result_unknown), 0 goalless matches kept because Wikipedia confirms the 0-0',
    )
  })

  it('gives a league match no result when Wikipedia says another score, or has none', async () => {
    await run(
      [empty(), empty({ code: 'ajax.thuis', dateTime: '2001-09-08 20:00:00' })],
      // The cell of sc Heerenveen at home against Ajax is empty: Wikipedia has nothing for it.
      wikipedia({ 'sc Heerenveen-Ajax': ' ', 'sc Heerenveen-NEC': '2 – 1' }),
    )

    expect((await rows()).map((row) => [row.opponent, row.status, row.goalsFor])).toEqual([
      ['NEC', 'result_unknown', null],
      ['Ajax', 'result_unknown', null],
    ])
  })

  it('keeps a 0-0 that Wikipedia confirms, and says so in the report', async () => {
    const report = await run([empty()], wikipedia({ 'sc Heerenveen-NEC': '0 – 0' }))
    const [row] = await rows()

    expect(row).toMatchObject({ goalsAgainst: 0, goalsFor: 0, halfTimeFor: 0, status: 'played' })
    expect(report.lines).toContain(
      '2001/02: 0 matches without a result (result_unknown), 1 goalless matches kept because Wikipedia confirms the 0-0',
    )
  })

  it('does not empty a result that Wikipedia filled in (#1621), and does when it says another score', async () => {
    const cells = { 'sc Heerenveen-NEC': '2 – 1' }

    await run([empty()], wikipedia(cells))
    await database.db.update(matches).set({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

    const second = await run([empty()], wikipedia(cells))

    expect((await rows())[0]).toMatchObject({ goalsAgainst: 1, goalsFor: 2, status: 'played' })
    expect(second.unchanged).toBe(1)

    // The table says another score: the result is not Wikipedia's, so the rule empties it.
    await run([empty()], wikipedia({ 'sc Heerenveen-NEC': '3 – 3' }))
    expect((await rows())[0]).toMatchObject({ goalsFor: null, status: 'result_unknown' })
  })

  it('does not empty the corrected result of the list (#1637), though the cross table has another score', async () => {
    const play = () =>
      empty({ code: 'ajax.thuis', competition: 1, dateTime: '2006-10-28 18:30:00', round: 9, season: '0607' })
    // The cell is the play-off result; the programme has 0-2 (`oldSiteResultCorrections`).
    const cells = { 'sc Heerenveen-Ajax': '1 – 0' }

    await run([play()], wikipedia(cells))
    expect((await rows())[0]).toMatchObject({ goalsFor: null, status: 'result_unknown' })

    await database.db.update(matches).set({ goalsAgainst: 2, goalsFor: 0, status: 'played' })

    const second = await run([play()], wikipedia(cells))

    expect((await rows())[0]).toMatchObject({ goalsAgainst: 2, goalsFor: 0, status: 'played' })
    expect(second.unchanged).toBe(1)

    // Any other result is not the correction's and not the cross table's, so it is emptied.
    await database.db.update(matches).set({ goalsAgainst: 3, goalsFor: 3, status: 'played' })
    await run([play()], wikipedia(cells))
    expect((await rows())[0]).toMatchObject({ goalsFor: null, status: 'result_unknown' })
  })

  it('changes the date of a match with a result that stays, also within the round (#1639)', async () => {
    const play = (dateTime: string) => empty({ code: 'ajax.thuis', competition: 1, dateTime, round: 9, season: '0607' })
    const cells = { 'sc Heerenveen-Ajax': '1 – 0' }

    await run([play('2006-10-28 18:30:00')], wikipedia(cells))
    await database.db.update(matches).set({ goalsAgainst: 0, goalsFor: 1, status: 'played' })

    const first = await run([play('2006-10-27 18:30:00')], wikipedia(cells))
    const second = await run([play('2006-10-27 18:30:00')], wikipedia(cells))
    const [stored] = await rows()

    expect(stored).toMatchObject({ goalsAgainst: 0, goalsFor: 1, status: 'played' })
    expect(stored?.matchDate).toBe('2006-10-27')
    expect(first).toMatchObject({ changed: 1, unchanged: 0 })
    expect(first.lines.join('\n')).toContain('the date changes from 2006-10-28 to 2006-10-27')
    expect(second).toMatchObject({ changed: 0, unchanged: 1 })
  })

  it('leaves the kick-off of a match with a result that stays when the editors changed it (#1639)', async () => {
    const play = (dateTime: string) => empty({ code: 'ajax.thuis', competition: 1, dateTime, round: 9, season: '0607' })
    const cells = { 'sc Heerenveen-Ajax': '1 – 0' }

    await run([play('2006-10-28 18:30:00')], wikipedia(cells))

    const [stored] = await rows()

    await database.db
      .update(matches)
      .set({ goalsAgainst: 0, goalsFor: 1, status: 'played' })
      .where(eq(matches.id, stored!.id))
    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date(),
      editedBy: adminId,
      kickoffEdited: true,
      matchId: stored!.id,
      reason: 'De redactie wist het beter',
    })
    await run([play('2006-10-27 18:30:00')], wikipedia(cells))

    expect((await rows())[0]?.matchDate).toBe('2006-10-28')
  })

  it('keeps the 0-0 where Wikipedia could not be read, because a real 0-0 must not go', async () => {
    const list = [empty(), empty({ code: 'ajax.thuis', dateTime: '2001-09-08 20:00:00' })]
    const failed = await run(list, wikipedia({}, 'de pagina bestaat niet'))
    const missing = await run(list)

    expect((await rows()).map((row) => row.status)).toEqual(['played', 'played'])
    expect(failed.lines.join('\n')).toContain('left as they are, because Wikipedia could not be read')
    expect(missing.lines.join('\n')).toContain('left as they are, because Wikipedia could not be read')
  })

  it('keeps a 0-0 with anything recorded', async () => {
    const recorded = [
      empty({ attendance: 12_000 }),
      empty({ referee: 'Jan Wegereef' }),
      empty({ lineup: [{ minuteIn: 0, minuteOut: 90, order: 1, playerCode: 'jan.janssen', playerName: null }] }),
      empty({
        events: [{ assist: null, event: 2, kind: null, minute: 30, playerCode: 'jan.janssen', playerName: null }],
      }),
      empty({ result: { ...nothing, note: 'n.v.' } }),
      empty({ statistics: { ...zeroStatistics, homeFouls: 3 } }),
      empty({ result: { ...nothing, homeFullTime: 1 } }),
    ].map((one, index) => ({
      ...one,
      code: `${index % 2 === 0 ? 'nec' : 'ajax'}.bekerthuis`,
      competition: 2,
      dateTime: `2001-09-0${index + 1} 20:00:00`,
    }))

    await run(recorded)

    expect((await rows()).map((row) => row.status)).toEqual(Array.from({ length: 7 }, () => 'played'))
  })

  it('empties a stored match once, and a second run changes nothing', async () => {
    await run([empty()], wikipedia({ 'sc Heerenveen-NEC': '0 – 0' }))
    expect((await rows())[0]).toMatchObject({ halfTimeFor: 0, halfTimeSource: 'oude-fansite', status: 'played' })

    const first = await run([empty()], wikipedia({ 'sc Heerenveen-NEC': '1 – 0' }))
    const second = await run([empty()], wikipedia({ 'sc Heerenveen-NEC': '1 – 0' }))

    expect((await rows())[0]).toMatchObject({
      goalsAgainst: null,
      goalsFor: null,
      halfTimeAgainst: null,
      halfTimeFor: null,
      halfTimeSource: null,
      status: 'result_unknown',
    })
    expect(first).toMatchObject({ changed: 1, created: 0 })
    expect(second).toMatchObject({ changed: 0, created: 0, unchanged: 1 })
  })

  it('becomes played again when the file has a result', async () => {
    await run([empty(cup)])
    await run([oldMatch(cup)])

    expect((await rows())[0]).toMatchObject({ goalsFor: 2, status: 'played' })
  })

  it('never empties what the editors entered', async () => {
    await run([oldMatch(cup)])

    const [stored] = await rows()

    // A result of the editors stays, whatever the file says.
    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date(),
      editedBy: adminId,
      matchId: stored!.id,
      reason: 'Beter bekend',
      resultEdited: true,
    })
    await run([empty(cup)])
    expect((await rows())[0]).toMatchObject({ goalsFor: 2, status: 'played' })

    // So do spectators and a score at half-time of the editors.
    await database.db.delete(matchEdits)
    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date(),
      editedBy: adminId,
      factsEdited: true,
      matchId: stored!.id,
      reason: 'Beter bekend',
    })
    await database.db
      .update(matches)
      .set({ attendance: 9000, halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'redactie' })
      .where(eq(matches.id, stored!.id))
    await run([empty(cup)])
    expect((await rows())[0]).toMatchObject({ attendance: 9000, halfTimeFor: 1, status: 'played' })
  })
})

describe('a date that changes (#1631)', () => {
  const oldClubs = [
    { code: 'nec', country: 'NL', name: 'NEC' },
    { code: 'ajax', country: 'NL', name: 'Ajax' },
  ]
  const correction = {
    clubCode: 'nec',
    competition: 'Eredivisie' as const,
    from: '2001-09-01',
    home: true,
    season: '2001/02',
    source: 'Nederlandse Wikipedia',
    to: '2002-01-15',
  }

  beforeEach(async () => {
    for (const table of ['match_changes', 'match_edits', 'match_statistics', 'matches', 'clubs', 'admin_users']) {
      await database.pool.query(`DELETE FROM ${table}`)
    }
  })

  async function run(list: OldSiteMatch[], corrections = [correction]) {
    await importOldSiteClubs(database.db, oldClubs)

    return importOldSiteMatches(
      database.db,
      list,
      oldClubs,
      await oldSiteClubIds(database.db, oldClubs),
      new Date(),
      undefined,
      corrections,
    )
  }

  /** Three matches by date: NEC at home (the date is wrong), Ajax, NEC away. */
  const file = (necDate: string, extra: OldSiteMatch[] = []) => [
    oldMatch({ code: 'nec.thuis', dateTime: `${necDate} 20:00:00` }),
    oldMatch({ code: 'ajax.thuis', dateTime: '2001-10-01 20:00:00' }),
    oldMatch({ code: 'nec.uit', dateTime: '2001-11-01 20:00:00' }),
    ...extra,
  ]

  /** What hangs on each stored match, by its opponent, home or away, and round. */
  async function children() {
    const rows = await database.db.select().from(matches).orderBy(asc(matches.id))
    const result: Record<string, { cards: number; goals: number; lineup: number; reports: number }> = {}

    for (const row of rows) {
      const count = async (
        table: typeof matchAppearances | typeof matchCards | typeof matchGoals | typeof matchReports,
      ) => (await database.db.select().from(table).where(eq(table.matchId, row.id))).length

      result[`${row.opponent} ${row.home ? 'thuis' : 'uit'}`] = {
        cards: await count(matchCards),
        goals: await count(matchGoals),
        lineup: await count(matchAppearances),
        reports: await count(matchReports),
      }
    }

    return result
  }

  /** A report, line-up, goal and card for each stored match, as many goals as the id says. */
  async function fillIn() {
    for (const row of await database.db.select().from(matches).orderBy(asc(matches.id))) {
      await database.db.insert(matchReports).values({ matchId: row.id, status: 'klaar' })
      await database.db
        .insert(matchAppearances)
        .values({ matchId: row.id, ours: true, place: 1, sourceName: `Speler ${row.id}`, starter: true })

      const [appearance] = await database.db.select().from(matchAppearances).where(eq(matchAppearances.matchId, row.id))

      for (let goals = 0; goals < row.id % 3; goals++) {
        await database.db
          .insert(matchGoals)
          .values({ matchId: row.id, minute: 10 + goals, ours: true, sourceName: 'Speler' })
      }
      await database.db
        .insert(matchCards)
        .values({ appearanceId: appearance!.id, kind: 'geel', matchId: row.id, ours: true })
    }
  }

  const byOpponent = async () =>
    Object.fromEntries(
      (await database.db.select().from(matches).orderBy(asc(matches.id))).map((row) => [
        `${row.opponent} ${row.home ? 'thuis' : 'uit'}`,
        { date: row.matchDate, id: row.id, round: row.round },
      ]),
    )

  it('keeps the report, line-up, goals and cards with their own match when a date moves the rounds', async () => {
    await run(file('2001-09-01'))
    await fillIn()

    const before = await byOpponent()
    const beforeChildren = await children()

    expect(before['NEC thuis']?.round).toBe('Wedstrijd 1')

    const report = await run(file('2002-01-15'))
    const after = await byOpponent()

    // The same rows, with the rounds the date gives: NEC at home is the last now.
    expect(after['NEC thuis']).toEqual({ date: '2002-01-15', id: before['NEC thuis']?.id, round: 'Wedstrijd 3' })
    expect(after['Ajax thuis']).toEqual({ date: '2001-10-01', id: before['Ajax thuis']?.id, round: 'Wedstrijd 1' })
    expect(after['NEC uit']).toEqual({ date: '2001-11-01', id: before['NEC uit']?.id, round: 'Wedstrijd 2' })
    expect(await children()).toEqual(beforeChildren)
    expect(report).toMatchObject({ changed: 3, created: 0, skipped: 0, unchanged: 0 })
    expect(report.lines.join('\n')).toContain('1 by the list of date corrections')
    expect(report.lines.join('\n')).toContain('the date changes from 2001-09-01 to 2002-01-15')
    expect(report.lines.join('\n')).toContain('3 rounds changed')
    expect(await database.db.select().from(matches)).toHaveLength(3)
  })

  it('changes nothing in a second run', async () => {
    await run(file('2001-09-01'))
    await run(file('2002-01-15'))

    const before = await database.db.select().from(matches).orderBy(asc(matches.id))
    const report = await run(file('2002-01-15'))

    expect(report).toMatchObject({ changed: 0, created: 0, skipped: 0, unchanged: 3 })
    expect(report.lines.join('\n')).toContain('3 matches paired by date, 0 by the list of date corrections')
    expect(await database.db.select().from(matches).orderBy(asc(matches.id))).toEqual(before)
  })

  it('keeps the children where a round shifts and no date changes', async () => {
    await run(file('2001-09-01'))
    await fillIn()

    const before = await byOpponent()
    const beforeChildren = await children()
    // A match earlier than all the others: every round after it is one higher.
    const report = await run(file('2001-09-01', [oldMatch({ code: 'ajax.uit', dateTime: '2001-08-01 20:00:00' })]))
    const after = await byOpponent()

    expect(after['NEC thuis']).toMatchObject({ id: before['NEC thuis']?.id, round: 'Wedstrijd 2' })
    expect(after['NEC uit']).toMatchObject({ id: before['NEC uit']?.id, round: 'Wedstrijd 4' })
    expect(await children()).toMatchObject(beforeChildren)
    expect(report).toMatchObject({ created: 1 })
    expect(report.lines.join('\n')).toContain('3 matches paired by date')
  })

  it('says so when a correction finds no stored match, and falls back on the round', async () => {
    await run(file('2001-09-01'))
    await fillIn()

    const beforeChildren = await children()
    const report = await run(file('2002-01-15'), [{ ...correction, from: '2001-09-02' }])

    expect(report.lines.join('\n')).toContain(
      'error: the date correction of 2001/02 nec (2001-09-02 to 2002-01-15) finds 0 stored matches',
    )
    // Matches that need the round of one that stays are left alone: no row is lost or doubled.
    expect(report.skipped).toBeGreaterThan(0)
    expect(await database.db.select().from(matches)).toHaveLength(3)
    expect(await children()).toEqual(beforeChildren)
  })

  it('leaves two matches against one club on one day to the round', async () => {
    const twice = [
      oldMatch({ code: 'nec.thuis', dateTime: '2001-09-01 15:00:00' }),
      oldMatch({
        code: 'nec.thuis',
        dateTime: '2001-09-01 20:00:00',
        result: { ...oldMatch().result, homeFullTime: 4 },
      }),
    ]

    await run(twice, [])
    await fillIn()

    const before = await byOpponent()
    const report = await run(twice, [])

    expect(report).toMatchObject({ changed: 0, created: 0, unchanged: 2 })
    expect(report.lines.join('\n')).toContain('2 by round')
    expect(before).toBeDefined()
    expect(await database.db.select().from(matches)).toHaveLength(2)
  })

  it('leaves a match the editors added, and what they entered, as it is while the rounds move', async () => {
    await run(file('2001-09-01'))

    const [own] = await database.db.select().from(matches).where(eq(matches.opponent, 'Ajax'))
    const [club] = await database.db.select().from(clubs).limit(1)

    await database.db.insert(matches).values({
      clubId: club!.id,
      competition: 'Eredivisie',
      dataSource: 'redactie',
      home: true,
      matchDate: '2001-12-01',
      opponent: 'NEC',
      round: 'Eerste ronde',
      season: '2001/02',
      sourceLine: 'Krant, 1 dec 2001',
      status: 'scheduled',
    })
    await database.db.update(matches).set({ referee: 'Bas Nijhuis' }).where(eq(matches.id, own!.id))
    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: JSON.stringify({ referee: null }),
      editedAt: new Date('2026-11-09T10:00:00Z'),
      editedBy: (await database.db.insert(adminUsers).values({ email: 'redactie@example.org', role: 'editor' }))[0]
        .insertId,
      factsEdited: true,
      matchId: own!.id,
      reason: 'Beter bekend',
    })

    await run(file('2002-01-15'))

    expect(await database.db.select().from(matches).where(eq(matches.id, own!.id))).toMatchObject([
      { referee: 'Bas Nijhuis', round: 'Wedstrijd 1' },
    ])
    expect(await database.db.select().from(matches).where(eq(matches.dataSource, 'redactie'))).toMatchObject([
      { matchDate: '2001-12-01', round: 'Eerste ronde' },
    ])
    expect(await database.db.select().from(matchEdits)).toHaveLength(1)
  })

  it('has a correction that is used by the files: its new date is in them', async () => {
    const { matches: all } = await readOldSiteData()

    for (const line of oldSiteDateCorrections) {
      expect(
        all.filter(
          (match) =>
            oldSiteSeason(match.season) === line.season &&
            match.code.startsWith(`${line.clubCode}.`) &&
            match.code.endsWith(line.home ? 'thuis' : 'uit') &&
            oldSiteCompetitions[match.competition] === line.competition &&
            match.dateTime.startsWith(line.to),
        ),
        `${line.season} ${line.clubCode} ${line.to}`,
      ).toHaveLength(1)
      expect(line.from).not.toBe(line.to)
    }
  })
})

describe('the files of the old fansite', () => {
  it('makes 671 matches in the right competitions, and a second run changes nothing', async () => {
    for (const table of ['match_edits', 'match_statistics', 'matches', 'clubs']) {
      await database.pool.query(`DELETE FROM ${table}`)
    }

    const data = await readOldSiteData()

    await importOldSiteClubs(database.db, data.clubs)

    const ids = await oldSiteClubIds(database.db, data.clubs)
    const first = await importOldSiteMatches(database.db, data.matches, data.clubs, ids)
    const before = await database.db.select().from(matches).orderBy(asc(matches.id))
    const second = await importOldSiteMatches(database.db, data.matches, data.clubs, ids)
    const perCompetition = new Map<string, number>()

    for (const row of before) {
      perCompetition.set(row.competition, (perCompetition.get(row.competition) ?? 0) + 1)
    }

    expect(first).toMatchObject({ changed: 0, created: 671, skipped: 0, unchanged: 0 })
    expect(second).toMatchObject({ changed: 0, created: 0, skipped: 0, unchanged: 671 })
    expect(await database.db.select().from(matches).orderBy(asc(matches.id))).toEqual(before)
    expect(Object.fromEntries(perCompetition)).toEqual({
      'Champions League': 6,
      'Eerste divisie': 38,
      Eredivisie: 510,
      'Europacup II': 4,
      'Intertoto Cup': 28,
      'KNVB Beker': 58,
      'Play-offs UEFA Cup': 4,
      'UEFA Cup': 23,
    })
    expect(before.every((row) => row.dataSource === 'oude-fansite')).toBe(true)
    expect(before.every((row) => (row.referee === null) === (row.refereeId === null))).toBe(true)
    // Without Wikipedia only a match outside the leagues is known to have no result (#1622).
    expect(
      before
        .filter((row) => row.status === 'result_unknown')
        .every((row) => !['Eerste divisie', 'Eredivisie'].includes(row.competition)),
    ).toBe(true)
    expect(before.every((row) => row.status === 'played' || row.status === 'result_unknown')).toBe(true)
    expect(before.filter((row) => row.kickoffAt === null)).toHaveLength(12)
    expect(before.filter((row) => row.round.startsWith('Speelronde'))).toHaveLength(15 * 34 + 34)
    expect(before.filter((row) => row.extraTime)).toHaveLength(8)
    expect(before.filter((row) => row.penaltiesFor !== null)).toHaveLength(1)
    // Only the remarks that are a fact, and no link.
    expect(new Set(before.map((row) => row.note))).toEqual(
      new Set([
        '28 januari afgelast wegens sneeuw',
        'Begon later door file',
        'Debuut in Eredivisie',
        // The three matches with a substitute in the text of the referee (#2240).
        'In minuut 37 verving Richard Liesveld de scheidsrechter.',
        'In minuut 49 verving Michel Winter de scheidsrechter.',
        'In minuut 59 verving Jack van Hulten de scheidsrechter.',
        'Kwartfinale',
        null,
      ]),
    )
    expect(await database.db.select().from(matchStatistics)).toHaveLength(359)
  })
})
