import type { TestDatabase } from '@fansite/db/test-database'

import { auditLog, matches, matchRecaps, matchReports } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { OldSiteData, OldSiteMatch, OldSiteRecapOfSeason } from './old-site-file.ts'

import { importOldSiteClubs, oldSiteClubIds } from './old-site-clubs.ts'
import { importOldSiteMatches } from './old-site-matches.ts'
import { importOldSiteRecaps } from './old-site-recaps.ts'

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

const oldClubs = [
  { code: 'nec', country: 'NL', name: 'NEC' },
  { code: 'ajax', country: 'NL', name: 'Ajax' },
]

const oldMatch = (code: string, dateTime: string, round: number): OldSiteMatch => ({
  attendance: null,
  code,
  competition: 1,
  dateTime,
  events: [],
  lineup: [],
  note: null,
  referee: null,
  result: { awayFullTime: 0, awayHalfTime: 0, homeFullTime: 1, homeHalfTime: 0, note: null },
  round,
  season: '0102',
  statistics: { awayCorners: 0, awayFouls: 0, awayOffside: 0, homeCorners: 0, homeFouls: 0, homeOffside: 0 },
})

const recap = (matchCode: string, parts: Partial<OldSiteRecapOfSeason>): OldSiteRecapOfSeason => ({
  matchCode,
  season: '0102',
  ...parts,
})

const first = recap('nec.thuis', {
  conclusion: 'Een verzonnen slot.',
  firstHalf: 'Een verzonnen eerste helft.\n\nMet een tweede alinea.',
  summary: 'Een verzonnen samenvatting.',
})
const second = recap('ajax.uit', { summary: 'Nog een verzinsel.' })

function dataOf(recaps: OldSiteRecapOfSeason[]): OldSiteData {
  return {
    clubs: oldClubs,
    coachRatings: [],
    fantest: [],
    matches: [oldMatch('nec.thuis', '2001-09-01 20:00:00', 1), oldMatch('ajax.uit', '2001-09-15 20:00:00', 2)],
    players: [],
    predictions: [],
    ratings: [],
    recaps,
    seasonRatings: [],
  }
}

beforeEach(async () => {
  for (const table of ['match_edits', 'match_statistics', 'matches', 'club_names', 'clubs']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
  const data = dataOf([])

  await importOldSiteClubs(database.db, data.clubs)
  await importOldSiteMatches(database.db, data.matches, data.clubs, await oldSiteClubIds(database.db, data.clubs))
})

const run = (recaps: OldSiteRecapOfSeason[]) => importOldSiteRecaps(database.db, dataOf(recaps))

const stored = () => database.db.select().from(matchRecaps).orderBy(asc(matchRecaps.matchId))

const matchOn = async (date: string) =>
  (await database.db.select().from(matches).where(eq(matches.matchDate, date)))[0]!

describe('the step recaps', () => {
  it('writes each part of a recap onto its match, and a part that is not there as empty', async () => {
    const result = await run([first, second])

    expect(result).toMatchObject({ changed: 0, created: 2, skipped: 0, unchanged: 0 })
    expect(await stored()).toEqual([
      {
        conclusion: first.conclusion,
        firstHalf: first.firstHalf,
        hiddenAt: null,
        matchId: (await matchOn('2001-09-01')).id,
        reactions: null,
        secondHalf: null,
        summary: first.summary,
      },
      expect.objectContaining({ matchId: (await matchOn('2001-09-15')).id, summary: second.summary }),
    ])
  })

  it('changes nothing in a second run', async () => {
    await run([first, second])

    const before = await stored()

    expect(await run([first, second])).toMatchObject({ changed: 0, created: 0, unchanged: 2 })
    expect(await stored()).toEqual(before)
  })

  it('changes a text that differs and keeps the hidden mark', async () => {
    await run([first])

    const hiddenAt = new Date('2026-12-29T10:00:00Z')

    await database.db.update(matchRecaps).set({ hiddenAt })

    const result = await run([{ ...first, firstHalf: 'Verbeterd.' }])

    expect(result).toMatchObject({ changed: 1, unchanged: 0 })
    expect(await stored()).toMatchObject([{ firstHalf: 'Verbeterd.', hiddenAt }])
  })

  it('removes a recap that the files no longer have, and writes no line in the log of the admin', async () => {
    await run([first, second])

    const result = await run([second])

    expect(result).toMatchObject({ changed: 1, unchanged: 1 })
    expect(await stored()).toMatchObject([{ summary: second.summary }])
    expect(await database.db.select().from(auditLog)).toEqual([])
  })

  it('reports a recap without a match and goes on', async () => {
    const result = await run([recap('weg.thuis', { summary: 'Zoek.' }), first])

    expect(result).toMatchObject({ created: 1, skipped: 1 })
    expect(result.lines).toEqual(['skipped the recap of 2001/02 weg.thuis: there is no match for it in the database'])
  })

  it('writes the recap onto a match of another source on the same day', async () => {
    const match = await matchOn('2001-09-01')

    await database.db
      .update(matches)
      .set({ dataSource: 'wikipedia', round: 'Speelronde 9' })
      .where(eq(matches.id, match.id))

    expect(await run([first])).toMatchObject({ created: 1, skipped: 0 })
    expect(await stored()).toMatchObject([{ matchId: match.id }])
  })

  it('takes the match of the same round when there is none within a day', async () => {
    const match = await matchOn('2001-09-01')

    await database.db.update(matches).set({ matchDate: '2001-09-05' }).where(eq(matches.id, match.id))

    expect(await run([first])).toMatchObject({ created: 1, skipped: 0 })
    expect(await stored()).toMatchObject([{ matchId: match.id }])
  })

  it('gives a match one recap and reports a second one for it', async () => {
    const data = dataOf([first, recap('nec.uit', { summary: 'Een tweede verzinsel.' })])

    data.matches.push(oldMatch('nec.uit', '2001-09-02 20:00:00', 3))

    const result = await importOldSiteRecaps(database.db, data)

    expect(result).toMatchObject({ created: 1, skipped: 1 })
    expect(result.lines).toEqual([
      'skipped the recap of 2001/02 nec.uit: its match has the recap of another match of the files',
    ])
    expect(await stored()).toMatchObject([{ summary: first.summary }])
  })

  it('leaves the match report with the line-up as it is', async () => {
    const match = await matchOn('2001-09-01')

    await database.db.insert(matchReports).values({ matchId: match.id, status: 'klaar' })

    const before = await database.db.select().from(matchReports)

    await run([first])
    await run([])

    expect(await database.db.select().from(matchReports)).toEqual(before)
  })
})
