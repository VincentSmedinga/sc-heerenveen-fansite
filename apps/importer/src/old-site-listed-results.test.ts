import type { TestDatabase } from '@fansite/db/test-database'

import { listedResults } from '@fansite/db/listed-results'
import { adminUsers, matchEdits, matches, matchGoals, players } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { and, asc, eq, inArray } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { importOldSiteClubs, oldSiteClubIds } from './old-site-clubs.ts'
import { type OldSiteData, oldSiteDataFolder, readOldSiteData } from './old-site-file.ts'
import { importOldSiteGoals } from './old-site-goals.ts'
import { importListedResults } from './old-site-listed-results.ts'
import { importOldSiteMatches, oldSiteSeason } from './old-site-matches.ts'
import { importOldSitePlayers } from './old-site-players.ts'

// The real files, with only the seasons of the listed results: the players of those seasons
// come from all their matches.
let database: TestDatabase
let data: OldSiteData

beforeAll(async () => {
  database = await createTestDatabase()

  const all = await readOldSiteData(oldSiteDataFolder)
  const seasons = new Set(listedResults.map((line) => line.season))

  data = { ...all, matches: all.matches.filter((match) => seasons.has(oldSiteSeason(match.season))) }
  await runImport()
}, 120_000)

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

/** The steps of the import of the old site that bear on the listed results, in their order. */
async function runImport() {
  await importOldSiteClubs(database.db, data.clubs)
  const matchRecord = await importOldSiteMatches(
    database.db,
    data.matches,
    data.clubs,
    await oldSiteClubIds(database.db, data.clubs),
  )
  await importOldSitePlayers(database.db, data.matches, data.players)
  await importOldSiteGoals(database.db, data.matches, data.players)

  return { listed: await importListedResults(database.db, data.matches), matches: matchRecord }
}

const stored = async () =>
  database.db
    .select()
    .from(matches)
    .where(
      inArray(
        matches.matchDate,
        listedResults.map((line) => line.date),
      ),
    )
    .orderBy(asc(matches.matchDate))

const goalsOf = async (date: string) =>
  database.db
    .select({
      minute: matchGoals.minute,
      name: matchGoals.sourceName,
      ours: matchGoals.ours,
      player: players.sourceName,
      season: players.season,
      stoppage: matchGoals.stoppageMinutes,
    })
    .from(matchGoals)
    .innerJoin(matches, eq(matches.id, matchGoals.matchId))
    .leftJoin(players, eq(players.id, matchGoals.playerId))
    .where(eq(matches.matchDate, date))
    .orderBy(asc(matchGoals.id))

const results = async () =>
  (await stored()).map((match) => [match.matchDate, match.status, match.goalsFor, match.goalsAgainst])

const expected = [
  ['1996-06-22', 'played', 0, 0],
  ['1997-07-05', 'played', 0, 0],
  ['2006-10-19', 'played', 0, 0],
  ['2006-11-02', 'played', 0, 2],
  ['2006-11-23', 'played', 1, 2],
  ['2006-12-14', 'played', 1, 0],
]

describe('the list of results (#2725)', () => {
  it('gives an empty database the six results and their goals, linked to the player of the season', async () => {
    expect(await results()).toEqual(expected)
    expect(await goalsOf('2006-11-23')).toEqual([
      { minute: 21, name: 'Danijel Pranjić', ours: true, player: 'Danijel Pranjic', season: '2006/07', stoppage: null },
      { minute: 23, name: 'Budan', ours: false, player: null, season: null, stoppage: null },
      { minute: 73, name: 'Budan', ours: false, player: null, season: null, stoppage: null },
    ])
    expect(await goalsOf('2006-12-14')).toEqual([
      { minute: 90, name: 'Afonso Alves', ours: true, player: 'Afonso Alves', season: '2006/07', stoppage: 2 },
    ])
    expect((await goalsOf('2006-11-02')).map((goal) => [goal.name, goal.minute])).toEqual([
      ['Lekić', 45],
      ['Lekić', 60],
    ])
  })

  it('changes nothing on a second run, and the step of the matches leaves the results', async () => {
    const goalsBefore = await database.db.select().from(matchGoals).orderBy(asc(matchGoals.id))
    const report = await runImport()

    expect(report.listed).toMatchObject({ changed: 0, skipped: 0, unchanged: 6 })
    expect(report.matches.lines.join('\n')).not.toMatch(/result_unknown|goalsFor|status/u)
    expect(await results()).toEqual(expected)
    expect(await database.db.select().from(matchGoals).orderBy(asc(matchGoals.id))).toEqual(goalsBefore)
  })

  it('leaves a result and goals the editors filled in', async () => {
    const [odense] = await database.db.select().from(matches).where(eq(matches.matchDate, '2006-11-02'))
    const [lens] = await database.db.select().from(matches).where(eq(matches.matchDate, '2006-12-14'))

    await database.db.update(matches).set({ goalsAgainst: 3 }).where(eq(matches.id, odense!.id))
    const [admin] = await database.db.insert(adminUsers).values({ email: 'redactie@example.org', role: 'editor' })
    const edited = {
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date('2026-12-01T10:00:00Z'),
      editedBy: admin.insertId,
      reason: 'Nagekeken',
    }

    await database.db.insert(matchEdits).values({ ...edited, matchId: odense!.id, resultEdited: true })
    await database.db.insert(matchEdits).values({ ...edited, goalsEdited: true, matchId: lens!.id })
    await database.db.delete(matchGoals).where(and(eq(matchGoals.matchId, lens!.id)))

    const report = await runImport()

    expect(report.listed).toMatchObject({ changed: 0, skipped: 1, unchanged: 5 })
    expect((await results())[3]).toEqual(['2006-11-02', 'played', 0, 3])
    expect(await goalsOf('2006-12-14')).toEqual([])
  })
})
