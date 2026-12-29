import type { AlertMail } from '@fansite/db/alerts'
import type { TestDatabase } from '@fansite/db/test-database'

import { conflictRows } from '@fansite/db/conflict-rows'
import { decideConflict, sourceDifferenceReasons } from '@fansite/db/match-conflicts'
import { encodeGoals, encodeMatch, type MatchPart } from '@fansite/db/match-edits'
import {
  adminUsers,
  auditLog,
  matchAppearances,
  matchChanges,
  matchEdits,
  matches,
  matchGoals,
  matchImports,
  matchRecords,
  players,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { readFileSync } from 'node:fs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { ReadMatch } from './read-wikipedia.ts'
import type { Handler, TestServer } from './test-server.ts'

import { conflictReason, importEditedMatch } from './edited-matches.ts'
import { runChangesCommand } from './import-changes.ts'
import { runImport } from './import-feeds.ts'
import { importMatches, importPastSeason } from './import-matches.ts'
import { pageTitles, pageUrl } from './read-wikipedia.ts'
import { articleRoutes } from './test-articles.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

// What the import does with a match the editors filled in (issue 272). The pages of Wikipedia
// are served from this computer; the tests never ask the real site.

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')

const wiki = { 'Content-Type': 'text/x-wiki; charset=UTF-8', 'Last-Modified': 'Wed, 21 Oct 2026 14:40:44 GMT' }

const original = {
  cup: fixture('wikipedia-cup.wiki'),
  programme: fixture('wikipedia-programme.wiki'),
  standings: fixture('wikipedia-standings.wiki'),
}

const hours = (count: number) => count * 60 * 60 * 1000

/** Sunday 25 October 2026, after the table was updated for the 10th round. */
const first = new Date('2026-10-25T12:00:00Z')

/** The hour that passes between two runs, and then some. */
const later = (at: Date, count: number) => new Date(at.getTime() + hours(count))

let database: TestDatabase
let adminId: number
const servers: TestServer[] = []

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  for (const table of [
    'audit_log',
    'match_changes',
    'matches',
    'club_names',
    'clubs',
    'players',
    'league_results',
    'standings',
    'wikipedia_pages',
    'match_imports',
    'admin_users',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }

  await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('redactie@example.org', 'editor')")
  adminId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

type Pages = typeof original

/** Serves the pages as Wikipedia does, from `current`, which a test can change between runs. */
async function serve() {
  const current: Pages = { ...original }
  const routes: Record<string, Handler> = { '/robots.txt': reply(200, '', { 'Content-Type': 'text/plain' }) }

  for (const season of ['2026/27']) {
    for (const kind of ['cup', 'playoffs', 'programme', 'standings'] as const) {
      routes[pageUrl('', pageTitles(season)[kind])] = (_request, response) => {
        const text = kind === 'playoffs' ? undefined : current[kind]

        response.writeHead(text === undefined ? 404 : 200, wiki)
        response.end(text ?? 'Niet gevonden')
      }
    }
  }

  const server = await startServer({ ...articleRoutes(Object.values(original)), ...routes })

  servers.push(server)

  return { pages: current, server }
}

const importAt = (server: TestServer, at: Date) =>
  importMatches(database.db, fetcherFor([server]), { clock: () => at, origin: server.origin })

/** Round 1: sc Heerenveen - FC Twente 1-0, with a goal of Oyen in minute 52. */
const roundOne = 'Speelronde 1'

/** Round 11: sc Heerenveen - N.E.C., which Wikipedia does not have a result for yet. */
const roundEleven = 'Speelronde 11'

const row = async (round: string) => (await database.db.select().from(matches).where(eq(matches.round, round)))[0]

const goalsOf = async (round: string) => {
  const found = await row(round)

  return (
    await database.db
      .select()
      .from(matchGoals)
      .where(eq(matchGoals.matchId, found?.id ?? 0))
      .orderBy(asc(matchGoals.id))
  ).map((goal) => [goal.minute, goal.sourceName, goal.ours])
}

const edits = () => database.db.select().from(matchEdits)
const log = () => database.db.select().from(auditLog).orderBy(asc(auditLog.id))
const warningOf = async () => (await database.db.select().from(matchImports))[0]?.lastWarning

/**
 * What an editor does on the form, in the tables: the match gets these values, the goals are
 * replaced when they are given, and `match_edits` marks the parts, with the match as it was.
 */
async function enter(
  round: string,
  values: Partial<typeof matches.$inferInsert>,
  parts: MatchPart[],
  goals?: { minute: number; ours: boolean; player: string }[],
) {
  const before = await row(round)

  if (before === undefined) {
    throw new Error(`no match for ${round}`)
  }

  const beforeGoals = await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, before.id))

  if (Object.keys(values).length > 0) {
    await database.db.update(matches).set(values).where(eq(matches.id, before.id))
  }

  if (goals !== undefined) {
    await database.db.delete(matchGoals).where(eq(matchGoals.matchId, before.id))
    // A scorer who is a player of the season is entered as that player, as the form does.
    const squad = await database.db.select().from(players).where(eq(players.season, before.season))
    const playerOf = (goal: { ours: boolean; player: string }) =>
      goal.ours ? (squad.find((player) => player.sourceName.endsWith(` ${goal.player}`))?.id ?? null) : null

    await database.db.insert(matchGoals).values(
      goals.map(({ player, ...goal }) => ({
        ...goal,
        matchId: before.id,
        playerId: playerOf({ ...goal, player }),
        sourceName: player,
      })),
    )
  }

  await database.db.insert(matchEdits).values({
    beforeGoals: encodeGoals(beforeGoals),
    beforeMatch: encodeMatch(before),
    editedAt: first,
    editedBy: adminId,
    factsEdited: parts.includes('facts'),
    goalsEdited: parts.includes('goals'),
    kickoffEdited: parts.includes('kickoff'),
    matchId: before.id,
    reason: 'Wikipedia is achter',
    resultEdited: parts.includes('result'),
  })
}

/** The result the editors enter for round 11: they won 2-1. */
const wonTwoOne = { goalsAgainst: 1, goalsFor: 2, resultSetAt: first, status: 'played' } as const

const elevenGoals = [
  { minute: 12, ours: true, player: 'Oyen' },
  { minute: 40, ours: false, player: 'Sibbing' },
  { minute: 77, ours: true, player: 'Klaverboer' },
]

/** Round 1 ends 1-1 on Wikipedia instead of 1-0, with the table and the scorers to agree. */
function drawn(pages: Pages, scorer = 'Speler') {
  return {
    ...pages,
    programme: pages.programme
      .replace('|score = 1 – 0', '|score = 1 – 1')
      .replace('{{goal|52}}\n|goals2 =', `{{goal|52}}\n|goals2 = {{goal|88}} [[Test Speler|${scorer}]]`),
    standings: pages.standings
      .replace(
        '|win_HEE=4 |draw_HEE=3 |loss_HEE=3 |gf_HEE=18 |ga_HEE=13',
        '|win_HEE=3 |draw_HEE=4 |loss_HEE=3 |gf_HEE=18 |ga_HEE=14',
      )
      .replace(
        '|win_TWE=6 |draw_TWE=2 |loss_TWE=2 |gf_TWE=19 |ga_TWE=10',
        '|win_TWE=6 |draw_TWE=3 |loss_TWE=1 |gf_TWE=20 |ga_TWE=10',
      ),
  }
}

describe('Wikipedia has nothing for the part yet', () => {
  it('keeps the result and the goals of the editors, and says nothing, run after run', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enter(roundEleven, wonTwoOne, ['result', 'goals'], elevenGoals)

    for (const count of [1, 2, 30]) {
      const report = await importAt(server, later(first, count))

      expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, held: 0, removed: 0, updated: 0 } })
      expect(report.kind === 'imported' ? report.warnings : []).toEqual([])
    }

    expect(await row(roundEleven)).toMatchObject({ goalsAgainst: 1, goalsFor: 2, resultSetAt: first, status: 'played' })
    expect(await goalsOf(roundEleven)).toEqual([
      [12, 'Oyen', true],
      [40, 'Sibbing', false],
      [77, 'Klaverboer', true],
    ])
    expect(await edits()).toMatchObject([{ goalsEdited: true, resultEdited: true }])
    expect(await log()).toEqual([])
    expect(await warningOf()).toBeNull()
  })

  it('keeps a kick-off the editors entered while Wikipedia has no time', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enter('Speelronde 22', { dateText: null, kickoffAt: new Date('2027-02-13T19:30:00Z') }, ['kickoff'])
    await importAt(server, later(first, 2))

    expect(await row('Speelronde 22')).toMatchObject({ dateText: null, kickoffAt: new Date('2027-02-13T19:30:00Z') })
    expect(await edits()).toMatchObject([{ kickoffEdited: true }])
    expect(await log()).toEqual([])
  })
})

describe('Wikipedia has the same', () => {
  it('clears the marker of the result, removes the row and says that Wikipedia caught up', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await enter(roundOne, { goalsAgainst: 1, goalsFor: 1, resultSetAt: first }, ['result'])
    Object.assign(pages, drawn(pages))

    const report = await importAt(server, later(first, 2))

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, held: 0, updated: 1 } })
    expect(await edits()).toEqual([])
    expect(await log()).toMatchObject([
      {
        action: 'match.caught-up',
        createdAt: later(first, 2),
        detail: expect.stringContaining('Uitslag: Wikipedia heeft nu hetzelfde'),
        itemId: (await row(roundOne))?.id,
        reason: 'Wikipedia heeft de uitslag van de wedstrijd overgenomen',
        userId: null,
      },
    ])
    // The goals were not the editors', so they follow Wikipedia: the second goal came with it.
    expect(await goalsOf(roundOne)).toEqual([
      [52, 'Oyen', true],
      [88, 'Speler', false],
    ])
  })

  it('sees a goal the editors entered by name as the goal of the page that links a scorer who is no player yet (#1024)', async () => {
    const { pages, server } = await serve()
    const unlinked = (text: string) => text.replaceAll('[[Luca Oyen|Oyen]]', 'Oyen')
    const ofOyen = () => database.db.select().from(players).where(eq(players.sourceName, 'Luca Oyen'))

    // No page names Oyen with a link, so the import makes no player of him.
    pages.programme = unlinked(original.programme)
    pages.cup = unlinked(original.cup)
    await importAt(server, first)
    expect(await ofOyen()).toEqual([])
    await enter(roundOne, {}, ['goals'], [{ minute: 52, ours: true, player: 'Oyen' }])

    // The page of this match links him now. The entry is compared before he becomes a player.
    pages.programme = pages.programme.replace('Oyen {{goal|52}}', '[[Luca Oyen|Oyen]] {{goal|52}}')
    expect(pages.programme).toContain('[[Luca Oyen|Oyen]] {{goal|52}}')

    const report = await importAt(server, later(first, 2))

    expect(report.kind === 'imported' ? report.warnings.filter((line) => line.includes('differs')) : null).toEqual([])
    expect(await edits()).toEqual([])
    expect(await ofOyen()).toEqual([])

    // The entry is gone, so the next import makes him a player and gives him the goal.
    await importAt(server, later(first, 3))

    const [oyen] = await ofOyen()

    expect(oyen).toMatchObject({ source: 'doelpunten', wikipediaPage: 'Luca Oyen' })
    expect(
      (await database.db.select().from(matchGoals).where(eq(matchGoals.wikipediaPage, 'Luca Oyen'))).map(
        (goal) => goal.playerId,
      ),
    ).toEqual([oyen?.id])
  })

  it('makes a scorer with a page a player at once when the editors entered another part of the match (#1024)', async () => {
    const { pages, server } = await serve()
    const unlinked = (text: string) => text.replaceAll('[[Luca Oyen|Oyen]]', 'Oyen')

    pages.programme = unlinked(original.programme)
    pages.cup = unlinked(original.cup)
    await importAt(server, first)
    // The editors entered the stadium, not the goals: those follow the page.
    await enter(roundOne, { stadium: 'Stadion van de redactie' }, ['facts'])
    pages.programme = pages.programme.replace('Oyen {{goal|52}}', '[[Luca Oyen|Oyen]] {{goal|52}}')
    await importAt(server, later(first, 2))

    const [oyen] = await database.db.select().from(players).where(eq(players.sourceName, 'Luca Oyen'))

    expect(oyen).toMatchObject({ source: 'doelpunten', wikipediaPage: 'Luca Oyen' })
    expect(
      (await database.db.select().from(matchGoals).where(eq(matchGoals.wikipediaPage, 'Luca Oyen'))).map(
        (goal) => goal.playerId,
      ),
    ).toEqual([oyen?.id])
    expect(await edits()).toMatchObject([{ factsEdited: true, goalsEdited: false }])
  })

  it('treats the result and the goals apart: the goals caught up, the result still differs', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enter(
      roundOne,
      { goalsAgainst: 0, goalsFor: 2, resultSetAt: first },
      ['result', 'goals'],
      [{ minute: 52, ours: true, player: 'Oyen' }],
    )

    const report = await importAt(server, later(first, 2))

    expect(report.kind === 'imported' ? report.warnings : []).toEqual([
      expect.stringContaining('Wikipedia differs from the entry of the editors in the result'),
    ])
    // The result stays the editors' and is still marked; the goals are Wikipedia's again.
    expect(await row(roundOne)).toMatchObject({ goalsAgainst: 0, goalsFor: 2, resultSetAt: first })
    expect(await edits()).toMatchObject([{ goalsEdited: false, resultEdited: true }])
    expect((await log()).map((line) => line.action)).toEqual(['match.differs', 'match.caught-up'])
    expect((await log())[1]?.detail).toContain('Doelpunten: Wikipedia heeft nu hetzelfde als de invoer: 52’ Oyen')
  })

  it('treats the kick-off as a part of its own', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const same = await row('Speelronde 11')

    // The editors entered the time Wikipedia has: nothing to keep, so the marker goes.
    await enter('Speelronde 11', { kickoffAt: same?.kickoffAt ?? null }, ['kickoff'])
    await importAt(server, later(first, 2))

    expect(await edits()).toEqual([])
    expect(await log()).toMatchObject([{ action: 'match.caught-up', userId: null }])
    expect((await log())[0]?.detail).toContain('Aftrap: Wikipedia heeft nu hetzelfde')
  })
})

describe('Wikipedia has something else', () => {
  it('keeps the entry and writes the difference once, in the log and in the warning, with both values', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await enter(roundOne, { goalsAgainst: 0, goalsFor: 2, resultSetAt: first }, ['result'])

    const second = later(first, 2)
    const report = await importAt(server, second)
    const id = (await row(roundOne))?.id

    expect(report.kind === 'imported' ? report.warnings : []).toEqual([
      'held, Speelronde 1 (Eredivisie): Wikipedia differs from the entry of the editors in the result: ' +
        'ours sc Heerenveen 2–0 FC Twente, Wikipedia sc Heerenveen 1–0 FC Twente',
    ])
    expect(await row(roundOne)).toMatchObject({ goalsAgainst: 0, goalsFor: 2, resultSetAt: first })
    expect(await log()).toMatchObject([
      {
        action: 'match.differs',
        createdAt: second,
        detail: 'Uitslag: onze invoer: sc Heerenveen 2–0 FC Twente; Wikipedia: sc Heerenveen 1–0 FC Twente',
        itemId: id,
        reason: 'Wikipedia wijkt af van de invoer van de redactie (uitslag)',
        userId: null,
      },
    ])
    expect(await warningOf()).toContain('ours sc Heerenveen 2–0 FC Twente, Wikipedia sc Heerenveen 1–0 FC Twente')

    // The same difference at the next runs is not written again.
    for (const count of [3, 4, 50]) {
      const again = await importAt(server, later(first, count))

      expect(again.kind === 'imported' ? again.warnings : []).toEqual([])
    }

    expect(await log()).toHaveLength(1)
    expect(await edits()).toMatchObject([{ resultEdited: true }])

    // A new difference is news again.
    Object.assign(pages, drawn(pages))
    await importAt(server, later(first, 60))

    expect((await log()).map((line) => line.detail)).toEqual([
      expect.stringContaining('Wikipedia: sc Heerenveen 1–0 FC Twente'),
      expect.stringContaining('Wikipedia: sc Heerenveen 1–1 FC Twente'),
    ])
    expect(await row(roundOne)).toMatchObject({ goalsAgainst: 0, goalsFor: 2 })
  })

  it('keeps the goals of the editors when Wikipedia names other scorers, and says so once', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enter(roundOne, {}, ['goals'], [{ minute: 53, ours: true, player: 'Oyen' }])

    const report = await importAt(server, later(first, 2))
    await importAt(server, later(first, 3))

    expect(report.kind === 'imported' ? report.warnings : []).toEqual([
      expect.stringContaining('in the goals: ours 53’ Oyen, Wikipedia 52’ Oyen'),
    ])
    expect(await goalsOf(roundOne)).toEqual([[53, 'Oyen', true]])
    expect(await log()).toMatchObject([{ action: 'match.differs', detail: expect.stringContaining('Doelpunten:') }])
    expect(await log()).toHaveLength(1)
  })

  it('keeps the goals of a match report with the players they point to when the result changes (issue 829)', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)

    const before = await row(roundOne)
    const matchId = before?.id ?? 0

    // The report is saved: it has the player, and the goals of the match are the report's and
    // marked, as the admin does it.
    await database.db.insert(matchRecords).values({ matchId, savedBy: adminId, status: 'klaar' })

    const [appearance] = await database.db
      .insert(matchAppearances)
      .values({ matchId, ours: true, place: 1, shirtNumber: 9, sourceName: 'Oyen', starter: true })
      .$returningId()

    await enter(roundOne, {}, ['goals'], [{ minute: 52, ours: true, player: 'Oyen' }])
    await database.db
      .update(matchGoals)
      .set({ appearanceId: appearance?.id ?? 0 })
      .where(eq(matchGoals.matchId, matchId))

    // Wikipedia now says 1-1 with a second goal: the result is not marked, so it follows.
    Object.assign(pages, drawn(original))
    await importAt(server, later(first, 2))
    await importAt(server, later(first, 3))

    expect(await row(roundOne)).toMatchObject({ goalsAgainst: 1, goalsFor: 1 })
    expect(await goalsOf(roundOne)).toEqual([[52, 'Oyen', true]])
    expect(await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId))).toMatchObject([
      { appearanceId: appearance?.id },
    ])
    expect(await database.db.select().from(matchRecords)).toMatchObject([{ matchId, status: 'klaar' }])
    expect(await edits()).toMatchObject([{ goalsEdited: true, resultEdited: false }])
  })

  it('lets the parts without a marker follow Wikipedia, with no judgement of the change', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await enter(roundOne, { goalsAgainst: 0, goalsFor: 2, resultSetAt: first }, ['result'])
    pages.programme = pages.programme.replace('|attendance = 21.022', '|attendance = 22.000')
    await importAt(server, later(first, 2))

    expect(await row(roundOne)).toMatchObject({ attendance: 22_000, goalsFor: 2 })
  })
})

describe('the facts of a match (issue 969)', () => {
  it('keeps the spectators and the referee of the editors, and keeps the difference once as a change that waits', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enter(roundOne, { attendance: 21_500, referee: 'Bas Nijhuis' }, ['facts'])

    const second = later(first, 2)
    const report = await importAt(server, second)

    expect(await row(roundOne)).toMatchObject({ attendance: 21_500, referee: 'Bas Nijhuis' })
    expect(report.kind === 'imported' ? report.warnings : []).toEqual([
      expect.stringContaining('Wikipedia differs from the entry of the editors in the facts'),
    ])
    expect(await database.db.select().from(matchChanges)).toMatchObject([
      { newValue: expect.stringContaining('toeschouwers 21.022'), part: 'facts', status: 'pending' },
    ])
    expect(await edits()).toMatchObject([{ factsEdited: true }])

    // The same difference at the next runs is not reported again, and the entry stays.
    const again = await importAt(server, later(first, 3))

    expect(again.kind === 'imported' ? again.warnings : []).toEqual([])
    expect(await row(roundOne)).toMatchObject({ attendance: 21_500, referee: 'Bas Nijhuis' })
    expect(await log()).toHaveLength(1)
  })

  it('clears the marker when Wikipedia says the same, and the facts follow Wikipedia from then on', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    // The entry is what Wikipedia says already.
    await enter(roundOne, {}, ['facts'])
    await importAt(server, later(first, 2))

    expect(await edits()).toEqual([])
    expect(await log()).toMatchObject([{ action: 'match.caught-up' }])

    pages.programme = pages.programme.replace('|attendance = 21.022', '|attendance = 22.000')
    await importAt(server, later(first, 3))

    expect(await row(roundOne)).toMatchObject({ attendance: 22_000 })
  })

  it('leaves the facts alone that Wikipedia does not say anything about', async () => {
    const { server } = await serve()

    await importAt(server, first)
    // Wikipedia has no referee and no note, so the entry adds them without a difference.
    await enter(roundOne, { note: 'Begon later door file', referee: 'Bas Nijhuis' }, ['facts'])
    await importAt(server, later(first, 2))

    expect(await row(roundOne)).toMatchObject({ note: 'Begon later door file', referee: 'Bas Nijhuis' })
    expect(await database.db.select().from(matchChanges)).toEqual([])
  })
})

describe('neutral ground (#1855)', () => {
  it('keeps the mark the editors set, also when the rest of the facts is what Wikipedia says', async () => {
    const { server } = await serve()

    await importAt(server, first)
    expect(await row(roundOne)).toMatchObject({ neutral: false })
    await enter(roundOne, { neutral: true }, ['facts'])
    await importAt(server, later(first, 2))
    await importAt(server, later(first, 3))

    expect(await row(roundOne)).toMatchObject({ neutral: true })
    expect(await database.db.select().from(matchChanges)).toEqual([])
  })

  it('keeps the mark the editors cleared on a match the import marked', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await database.db.update(matches).set({ neutral: true }).where(eq(matches.round, roundOne))
    // The editors say it was not neutral, with another referee as the fact they entered.
    await enter(roundOne, { neutral: false, referee: 'Bas Nijhuis' }, ['facts'])
    await importAt(server, later(first, 2))

    expect(await row(roundOne)).toMatchObject({ neutral: false, referee: 'Bas Nijhuis' })
  })

  it('sets the mark right on a match nobody edited', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await database.db.update(matches).set({ neutral: true }).where(eq(matches.round, roundOne))
    await importAt(server, later(first, 2))

    expect(await row(roundOne)).toMatchObject({ neutral: false })
    expect(await database.db.select().from(matchChanges)).toEqual([])
  })
})

describe('a season that is over (import:season)', () => {
  const over = new Date('2027-08-01T12:00:00Z')

  /** Reads the season as `pnpm run import:season 2026/27` does. */
  const importOver = (server: TestServer) =>
    importPastSeason(database.db, fetcherFor([server]), '2026/27', { clock: () => over, origin: server.origin })

  it('keeps the entry while Wikipedia has nothing, and clears it when Wikipedia has the same', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await enter(roundEleven, wonTwoOne, ['result'])
    await enter(roundOne, { goalsAgainst: 1, goalsFor: 1, resultSetAt: first }, ['result'])
    Object.assign(pages, drawn(pages))

    expect(await importOver(server)).toMatchObject({ kind: 'imported' })
    expect(await row(roundEleven)).toMatchObject({ goalsFor: 2, status: 'played' })
    expect((await edits()).map((edit) => edit.resultEdited)).toEqual([true])
    expect(await log()).toMatchObject([{ action: 'match.caught-up', createdAt: over, userId: null }])
  })

  it('writes a difference once here too', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enter(roundOne, { goalsAgainst: 0, goalsFor: 2, resultSetAt: first }, ['result'])
    await importOver(server)
    await importOver(server)

    expect(await log()).toMatchObject([{ action: 'match.differs' }])
    expect(await log()).toHaveLength(1)
  })

  it('never takes Wikipedia over, also for a difference that waited already, until it lapses (#1025)', async () => {
    const { pages, server } = await serve()
    const pending = () => database.db.select().from(matchChanges).orderBy(asc(matchChanges.id))
    const readAt = (at: Date) =>
      importPastSeason(database.db, fetcherFor([server]), '2026/27', { clock: () => at, origin: server.origin })

    // The difference is first seen in the season itself, and waits when the season ends.
    await importAt(server, first)
    await enter(roundOne, { goalsAgainst: 1, goalsFor: 1, resultSetAt: first }, ['result'])
    await importAt(server, later(first, 2))
    expect(await pending()).toMatchObject([{ part: 'result', season: '2026/27', status: 'pending' }])

    // The read of the season that is over, and one ten days later: the entry stays.
    await readAt(over)
    await readAt(later(over, 10 * 24))
    expect(await row(roundOne)).toMatchObject({ goalsAgainst: 1, goalsFor: 1 })
    expect((await edits()).map((edit) => edit.resultEdited)).toEqual([true])
    expect(await pending()).toMatchObject([{ decidedAt: null, resolution: null, status: 'pending', timesSeen: 3 }])
    expect((await log()).map((line) => line.action)).toEqual(['match.differs'])

    // Wikipedia says the same as the entry: the difference lapses, as before.
    Object.assign(pages, drawn(pages))
    await readAt(later(over, 11 * 24))
    expect(await pending()).toMatchObject([{ resolution: 'reverted', status: 'rejected' }])
    expect(await edits()).toEqual([])
  })
})

describe('a difference becomes a change that waits (issue 577)', () => {
  const days = (count: number) => count * 24 * hours(1)
  const changes = () => database.db.select().from(matchChanges).orderBy(asc(matchChanges.id))

  /** Round 1 as the editors have it: 2-0, Oyen in minute 53. Wikipedia: 1-0 and minute 52. */
  async function enterRoundOne() {
    await enter(
      roundOne,
      { goalsAgainst: 0, goalsFor: 2, resultSetAt: first },
      ['result', 'goals'],
      [{ minute: 53, ours: true, player: 'Oyen' }],
    )
  }

  it('keeps each part that differs once, with both values and what Wikipedia proposes', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enterRoundOne()

    for (const count of [2, 3, 50]) {
      await importAt(server, later(first, count))
    }

    const id = (await row(roundOne))?.id

    expect(await changes()).toMatchObject([
      {
        changed: 'uitslag',
        class: 'suspicious',
        matchId: id,
        newValue: 'sc Heerenveen 1–0 FC Twente',
        oldValue: 'sc Heerenveen 2–0 FC Twente',
        part: 'result',
        reason: 'wijkt af van de invoer van de redactie',
        status: 'pending',
        timesSeen: 3,
      },
      { changed: 'doelpunten', part: 'goals', status: 'pending', timesSeen: 3 },
    ])
    expect(JSON.parse((await changes())[0]?.proposal ?? '{}')).toMatchObject({ goalsFor: 1, part: 'result' })
    expect(JSON.parse((await changes())[1]?.proposal ?? '{}')).toMatchObject({
      goals: [{ minute: 52, player: 'Oyen' }],
      part: 'goals',
    })
    expect(await row(roundOne)).toMatchObject({ goalsFor: 2 })
    expect(await goalsOf(roundOne)).toEqual([[53, 'Oyen', true]])
  })

  it('records a difference that the log and the warning knew from before, without saying it again', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enterRoundOne()
    await database.db
      .update(matchEdits)
      .set({ reportedResult: 'sc Heerenveen 1–0 FC Twente' })
      .where(eq(matchEdits.matchId, (await row(roundOne))?.id ?? 0))

    const report = await importAt(server, later(first, 2))

    expect(report.kind === 'imported' ? report.warnings.join('') : '').not.toContain('in the result')
    expect(await changes()).toMatchObject([{ part: 'result', status: 'pending' }, { part: 'goals' }])
    expect(await log()).toHaveLength(1)
  })

  it('takes Wikipedia over for the part after seven days, and says so in the log', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enterRoundOne()
    await importAt(server, later(first, 2))

    const seen = later(first, 2).getTime()

    await importAt(server, new Date(seen + days(7) - hours(1)))
    expect(await row(roundOne)).toMatchObject({ goalsFor: 2 })

    const stood = new Date(seen + days(7))

    await importAt(server, stood)

    expect(await row(roundOne)).toMatchObject({ goalsAgainst: 0, goalsFor: 1 })
    expect(await goalsOf(roundOne)).toEqual([[52, 'Oyen', true]])
    expect(await edits()).toEqual([])
    expect(await changes()).toMatchObject([
      { decidedAt: stood, resolution: 'stood', status: 'accepted' },
      { resolution: 'stood', status: 'accepted' },
    ])
    expect((await log()).filter((line) => line.action === 'match.take-over')).toMatchObject([
      {
        createdAt: stood,
        detail: expect.stringContaining('Uitslag: onze invoer'),
        reason: expect.stringContaining('zeven dagen'),
        userId: null,
      },
      { detail: expect.stringContaining('Doelpunten: onze invoer'), userId: null },
    ])
  })

  it('never takes a difference between two sources over, however long it stands (#974)', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enterRoundOne()
    await importAt(server, later(first, 2))
    // The same rows, as a difference between two sources: only a person decides those.
    await database.db.update(matchChanges).set({ reason: sourceDifferenceReasons.wikipedia })

    await importAt(server, new Date(later(first, 2).getTime() + days(8)))

    expect(await row(roundOne)).toMatchObject({ goalsFor: 2 })
    expect(await changes()).toMatchObject([{ status: 'pending' }, { status: 'pending' }])
  })

  it('keeps a part the editors took over from another source, next to their entry (#974)', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enterRoundOne()

    const before = await row(roundOne)

    // An editor took the stadium of the old fansite over for the same match.
    await database.db.update(matches).set({ stadium: 'Elders' }).where(eq(matches.id, before!.id))
    await database.db.insert(matchChanges).values({
      changed: 'gegevens',
      class: 'suspicious',
      competition: before!.competition,
      decidedAt: first,
      firstSeenAt: first,
      lastSeenAt: first,
      matchId: before!.id,
      newValue: 'de oude fansite',
      oldValue: 'Wikipedia',
      part: 'facts',
      reason: sourceDifferenceReasons['oude-fansite'],
      resolution: 'person',
      round: before!.round,
      season: before!.season,
      status: 'accepted',
    })

    await importAt(server, later(first, 2))

    expect(await row(roundOne)).toMatchObject({ goalsFor: 2, stadium: 'Elders' })
  })

  it('does not take over a value that Wikipedia changed again, but keeps the new one', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await enterRoundOne()
    await importAt(server, later(first, 2))
    Object.assign(pages, drawn(pages))
    await importAt(server, new Date(later(first, 2).getTime() + days(7)))

    expect(await row(roundOne)).toMatchObject({ goalsFor: 2 })
    expect(await changes()).toMatchObject([
      { newValue: 'sc Heerenveen 1–0 FC Twente', resolution: 'replaced', status: 'rejected' },
      { newValue: '52’ Oyen', resolution: 'replaced', status: 'rejected' },
      { newValue: 'sc Heerenveen 1–1 FC Twente', status: 'pending' },
      { status: 'pending' },
    ])
  })

  it('lets the change lapse when Wikipedia puts the value of the editors back', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await enter(roundOne, { goalsAgainst: 1, goalsFor: 1, resultSetAt: first }, ['result'])
    await importAt(server, later(first, 2))
    expect(await changes()).toMatchObject([{ status: 'pending' }])

    Object.assign(pages, drawn(pages))
    await importAt(server, later(first, 3))

    expect(await changes()).toMatchObject([{ resolution: 'reverted', status: 'rejected' }])
    expect(await edits()).toEqual([])
    expect((await log()).map((line) => line.action)).toEqual(['match.differs', 'match.caught-up'])
    expect((await log())[1]?.detail).toContain('De afwijking is vervallen')
  })

  it('does not ask again after an editor decided to keep the entry', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enterRoundOne()
    await importAt(server, later(first, 2))
    await database.db.transaction(async (transaction) => {
      const [change] = await transaction.select().from(matchChanges).where(eq(matchChanges.part, 'result'))

      expect(
        await decideConflict(
          transaction,
          change?.id ?? 0,
          { kind: 'keep', reason: 'Wij hebben het goed', resolution: 'person', userId: adminId },
          later(first, 3),
        ),
      ).toBe('done')
    })
    await importAt(server, later(first, 4))
    await importAt(server, new Date(later(first, 2).getTime() + days(8)))

    expect(await row(roundOne)).toMatchObject({ goalsFor: 2 })
    expect(await changes()).toMatchObject([{ resolution: 'person', status: 'rejected' }, { part: 'goals' }])
    expect((await log()).filter((line) => line.action === 'match.keep')).toMatchObject([
      { reason: 'Wij hebben het goed', userId: adminId },
    ])
  })

  it.each(['command', 'admin'] as const)(
    'gives the same outcome when the %s takes Wikipedia over for the result',
    async (route) => {
      const { server } = await serve()

      await importAt(server, first)
      await enterRoundOne()
      await importAt(server, later(first, 2))

      const [result] = await database.db.select().from(matchChanges).where(eq(matchChanges.part, 'result'))
      const decidedAt = later(first, 3)

      if (route === 'command') {
        const clock = () => decidedAt

        expect(await runChangesCommand(database.url, ['accept', String(result?.id)], { clock, write: () => {} })).toBe(
          0,
        )
      } else {
        await database.db.transaction((transaction) =>
          decideConflict(
            transaction,
            result?.id ?? 0,
            { kind: 'take-over', reason: 'Wikipedia heeft gelijk', resolution: 'person', userId: adminId },
            decidedAt,
          ),
        )
      }

      // The result is Wikipedia's, the goals are still the editors', and the change is decided.
      expect(await row(roundOne)).toMatchObject({
        goalsAgainst: 0,
        goalsFor: 1,
        resultSetAt: decidedAt,
        status: 'played',
      })
      expect(await goalsOf(roundOne)).toEqual([[53, 'Oyen', true]])
      expect(await edits()).toMatchObject([{ goalsEdited: true, resultEdited: false }])
      expect((await changes()).map((change) => [change.part, change.status, change.resolution])).toEqual([
        ['result', 'accepted', 'person'],
        ['goals', 'pending', null],
      ])
      expect((await log()).filter((line) => line.action === 'match.take-over')).toMatchObject([
        {
          createdAt: decidedAt,
          detail: expect.stringContaining('Uitslag: onze invoer'),
          userId: route === 'admin' ? adminId : null,
        },
      ])
    },
  )

  it('keeps the entry and says so when the command rejects a difference', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enterRoundOne()
    await importAt(server, later(first, 2))

    expect(
      await runChangesCommand(database.url, ['reject', 'all'], { clock: () => later(first, 3), write: () => {} }),
    ).toBe(0)
    expect(await row(roundOne)).toMatchObject({ goalsFor: 2 })
    expect(await edits()).toMatchObject([{ goalsEdited: true, resultEdited: true }])
    expect(await changes()).toMatchObject([{ resolution: 'person', status: 'rejected' }, { status: 'rejected' }])
    expect((await log()).filter((line) => line.action === 'match.keep')).toHaveLength(2)
  })

  describe('the mail to the editors', () => {
    const env = {
      MAIL_FROM: 'fansite@example.org',
      SITE_ENV: 'acceptance',
      SMTP_HOST: 'mail.example.org',
      SMTP_PASSWORD: 'geheim',
      SMTP_PORT: '465',
      SMTP_USER: 'fansite@example.org',
    }

    /** One run of the whole import, as cron starts it, with a mailer that sends nothing. */
    async function runAt(server: TestServer, at: Date, send: (mail: AlertMail) => Promise<void>) {
      const lines: string[] = []
      const code = await runImport(database.url, {
        alerts: { env, send },
        clock: () => at,
        makeFetcher: (robots) => fetcherFor([server], { robots }),
        wikipediaOrigin: server.origin,
        write: (line) => lines.push(line),
      })

      return { code, lines }
    }

    it('mails once for each difference, not at the next run, and the import goes on when a mail fails', async () => {
      const { server } = await serve()
      const mails: AlertMail[] = []
      const collect = (mail: AlertMail) => Promise.resolve(void mails.push(mail))
      const fail = () => Promise.reject(new Error('De server is weg'))

      await runAt(server, first, collect)
      await enterRoundOne()

      const broken = await runAt(server, later(first, 2), fail)

      expect(broken.code).toBe(0)
      expect(broken.lines.filter((line) => line.startsWith('Conflict mail:'))).toHaveLength(2)
      expect(await changes()).toMatchObject([{ mailedAt: null }, { mailedAt: null }])

      // The next run tries again and gets through; the run after that has nothing left to mail.
      await runAt(server, later(first, 3), collect)
      await runAt(server, later(first, 4), collect)

      expect(mails.map((mail) => mail.to)).toEqual(['redactie@example.org', 'redactie@example.org'])
      expect(mails.map((mail) => mail.subject.split(':')[0])).toEqual([
        '[acceptatie] Wikipedia wijkt af van onze invoer',
        '[acceptatie] Wikipedia wijkt af van onze invoer',
      ])
      expect(mails[0]?.text).toContain('Wikipedia: sc Heerenveen 1–0 FC Twente')
    })

    it('mails again when the import takes Wikipedia over after seven days', async () => {
      const { server } = await serve()
      const mails: AlertMail[] = []
      const collect = (mail: AlertMail) => Promise.resolve(void mails.push(mail))

      await runAt(server, first, collect)
      await enterRoundOne()
      await runAt(server, later(first, 2), collect)
      await runAt(server, new Date(later(first, 2).getTime() + days(7)), collect)

      expect(mails.map((mail) => mail.subject.split(':')[0])).toEqual([
        '[acceptatie] Wikipedia wijkt af van onze invoer',
        '[acceptatie] Wikipedia wijkt af van onze invoer',
        '[acceptatie] De import nam Wikipedia over',
        '[acceptatie] De import nam Wikipedia over',
      ])
    })
  })
})

// The names are made up.
describe('a name that is only shorter (issue 2158)', () => {
  const full = 'Kees van der Berg'
  const changes = () => database.db.select().from(matchChanges).orderBy(asc(matchChanges.id))

  /** Round 1 on Wikipedia: 1-1, with only the family name of the scorer and the referee. */
  function shortNames(pages: Pages) {
    const page = drawn(pages, 'Van der Berg')

    return {
      ...page,
      programme: page.programme.replace('|attendance = 21.022\n|referee =', '$& Van der Berg'),
    }
  }

  /** The editors wrote the full names of the scorer and the referee of round 1. */
  const enterFullNames = ({ minute = 88, referee = full } = {}) =>
    enter(
      roundOne,
      { referee },
      ['facts', 'goals'],
      [
        { minute: 52, ours: true, player: 'Oyen' },
        { minute, ours: false, player: full },
      ],
    )

  it.each([false, true])('keeps the entry and tells and mails nobody (report: %s)', async (report) => {
    const { pages, server } = await serve()
    const mails: AlertMail[] = []
    const lines: string[] = []
    const run = (at: Date) =>
      runImport(database.url, {
        alerts: {
          env: {
            MAIL_FROM: 'fansite@example.org',
            SITE_ENV: 'acceptance',
            SMTP_HOST: 'mail.example.org',
            SMTP_PASSWORD: 'geheim',
            SMTP_PORT: '465',
            SMTP_USER: 'fansite@example.org',
          },
          send: (mail) => Promise.resolve(void mails.push(mail)),
        },
        clock: () => at,
        makeFetcher: (robots) => fetcherFor([server], { robots }),
        wikipediaOrigin: server.origin,
        write: (line) => lines.push(line),
      })

    Object.assign(pages, shortNames(pages))
    await run(first)

    if (report) {
      await database.db
        .insert(matchRecords)
        .values({ matchId: (await row(roundOne))?.id ?? 0, savedBy: adminId, status: 'klaar' })
    }

    await enterFullNames()

    // Also after the seven days that a difference waits before the import takes it over.
    for (const count of [2, 3, 2 + 7 * 24, 30 * 24]) {
      await run(later(first, count))
    }

    expect(await goalsOf(roundOne)).toEqual([
      [52, 'Oyen', true],
      [88, full, false],
    ])
    expect(await row(roundOne)).toMatchObject({ referee: full })
    expect(await edits()).toMatchObject([{ factsEdited: true, goalsEdited: true }])
    expect(await changes()).toEqual([])
    expect(await log()).toEqual([])
    expect(await warningOf()).toBeNull()
    expect(lines.filter((line) => line.includes('differs'))).toEqual([])
    expect(mails).toEqual([])
  })

  it('lets a difference about names only lapse that waited already', async () => {
    const { pages, server } = await serve()

    Object.assign(pages, shortNames(pages))
    await importAt(server, first)
    await enterFullNames()

    const match = (await row(roundOne))!

    // What the import kept of these names before it compared them this way.
    await database.db
      .update(matchEdits)
      .set({ reportedFacts: 'scheidsrechter Van der Berg', reportedGoals: '88’ Van der Berg' })
    await database.db.insert(matchChanges).values(
      (['goals', 'facts'] as const).map((part) => ({
        changed: part === 'goals' ? 'doelpunten' : 'gegevens',
        class: 'suspicious' as const,
        competition: match.competition,
        firstSeenAt: first,
        lastSeenAt: first,
        matchId: match.id,
        newValue: 'Van der Berg',
        oldValue: full,
        part,
        proposal: '{}',
        reason: conflictReason,
        round: match.round,
        season: match.season,
        status: 'pending' as const,
      })),
    )

    const report = await importAt(server, later(first, 2))

    expect(report.kind === 'imported' ? report.warnings : []).toEqual([])
    expect(await changes()).toMatchObject([
      { part: 'goals', resolution: 'reverted', status: 'rejected' },
      { part: 'facts', resolution: 'reverted', status: 'rejected' },
    ])
    expect(await edits()).toMatchObject([
      { factsEdited: true, goalsEdited: true, reportedFacts: null, reportedGoals: null },
    ])
    expect(await log()).toEqual([])
  })

  it('leaves a short name that fits two scorers as Wikipedia writes it', async () => {
    const { pages, server } = await serve()

    Object.assign(pages, shortNames(pages))
    await importAt(server, first)
    await enter(
      roundOne,
      {},
      ['goals'],
      [
        { minute: 52, ours: true, player: 'Oyen' },
        { minute: 10, ours: false, player: full },
        { minute: 20, ours: false, player: 'Piet van der Berg' },
      ],
    )
    await importAt(server, later(first, 2))

    const [change] = await changes()

    expect(conflictRows(change!).lines?.wikipedia).toContain('88’ Van der Berg (tegenstander)')
  })

  it('still reports a real difference next to the shorter names', async () => {
    const { pages, server } = await serve()

    Object.assign(pages, shortNames(pages))
    await importAt(server, first)
    await enterFullNames({ minute: 89, referee: 'Piet de Vries' })

    const report = await importAt(server, later(first, 2))

    expect(report.kind === 'imported' ? report.warnings : []).toEqual([
      expect.stringContaining('in the goals:'),
      expect.stringContaining('in the facts:'),
    ])
    expect(await changes()).toMatchObject([
      { part: 'goals', status: 'pending' },
      { part: 'facts', status: 'pending' },
    ])
    // The table of what differs (#2851) writes the shorter name of Wikipedia as the entry does.
    const [goalsChange] = await changes()

    expect(conflictRows(goalsChange!).rows).toEqual([
      ['Minuut', `89’ ${full} (tegenstander)`, `88’ ${full} (tegenstander)`],
    ])
    expect((await log()).map((line) => line.action)).toEqual(['match.differs', 'match.differs'])
  })
})

describe('a match that is being played (issue 906)', () => {
  /** The day after round 11 (31 October): before it Wikipedia has no result for the match. */
  const afterMatch = new Date('2026-11-01T12:00:00Z')

  /** Round 11 on Wikipedia once the match is over: 2-1 with the three goals of the editors. */
  function overWithTheSameGoals(pages: Pages, ours = 2, theirs = 1, oyenAt = 12) {
    const score = `${ours} – ${theirs}`
    const oursGoals = [
      `[[Luca Oyen|Oyen]] {{goal|${oyenAt}}}`,
      '[[Bernt Klaverboer|Klaverboer]] {{goal|77}}',
      '[[Luca Oyen|Oyen]] {{goal|85}}',
    ]
      .slice(0, ours)
      .join('<br />')

    return {
      ...pages,
      programme: pages.programme.replace(
        /\|score =\s+–\s*\n\|team2 = \[\[N\.E\.C\.\]\]\n\|goals1 =\s*\n\|goals2 =\s*\n/u,
        `|score = ${score}\n|team2 = [[N.E.C.]]\n|goals1 = ${oursGoals}\n|goals2 = {{goal|40}} [[Test Speler|Sibbing]]\n`,
      ),
      // The table has the result too, or the import does not believe the matches.
      standings: pages.standings
        .replace(
          '|win_HEE=4 |draw_HEE=3 |loss_HEE=3 |gf_HEE=18 |ga_HEE=13',
          `|win_HEE=5 |draw_HEE=3 |loss_HEE=3 |gf_HEE=${18 + ours} |ga_HEE=${13 + theirs}`,
        )
        .replace(
          '|win_NEC=2 |draw_NEC=5 |loss_NEC=3 |gf_NEC=17 |ga_NEC=18',
          `|win_NEC=2 |draw_NEC=5 |loss_NEC=4 |gf_NEC=${17 + theirs} |ga_NEC=${18 + ours}`,
        ),
    }
  }

  /**
   * The editors fill in a report while the match is played, as the admin does: the match stays
   * `scheduled` without a result, the report is bezig and the goals are marked as the editors'.
   */
  async function playLive() {
    await enter(roundEleven, {}, ['goals'], elevenGoals)

    const matchId = (await row(roundEleven))?.id ?? 0

    await database.db.insert(matchRecords).values({ matchId, savedBy: adminId, status: 'bezig' })
  }

  /** The editor uses the button "Wedstrijd afgelopen": the result is entered and marked. */
  async function pressTheButton(result: { goalsAgainst: number; goalsFor: number }) {
    const matchId = (await row(roundEleven))?.id ?? 0

    await database.db
      .update(matches)
      .set({ ...result, resultSetAt: first, status: 'played' })
      .where(eq(matches.id, matchId))
    await database.db.update(matchEdits).set({ resultEdited: true }).where(eq(matchEdits.matchId, matchId))
  }

  it('keeps the match without a result and the goals of the report while Wikipedia has nothing, run after run', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await playLive()

    for (const count of [1, 2, 30]) {
      const report = await importAt(server, later(first, count))

      expect(report.kind === 'imported' ? report.warnings : []).toEqual([])
    }

    expect(await row(roundEleven)).toMatchObject({ goalsAgainst: null, goalsFor: null, status: 'scheduled' })
    expect(await goalsOf(roundEleven)).toHaveLength(3)
    expect(await edits()).toMatchObject([{ goalsEdited: true, resultEdited: false }])
    expect(await log()).toEqual([])
  })

  it("stops being live when the import is first: the result follows Wikipedia, and the goals stay the report's (#1077)", async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await playLive()
    Object.assign(pages, overWithTheSameGoals(pages))
    await importAt(server, afterMatch)

    expect(await row(roundEleven)).toMatchObject({ goalsAgainst: 1, goalsFor: 2, status: 'played' })
    expect(await edits()).toMatchObject([{ goalsEdited: true, resultEdited: false }])
    expect(await log()).toEqual([])
    expect(await database.db.select().from(matchRecords)).toMatchObject([{ status: 'bezig' }])
  })

  it('follows the existing handling when the import is first and the goals differ from the report', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await playLive()
    // The same result, but Oyen scored in minute 14 and not 12.
    Object.assign(pages, overWithTheSameGoals(pages, 2, 1, 14))

    const report = await importAt(server, afterMatch)

    expect(await row(roundEleven)).toMatchObject({ goalsAgainst: 1, goalsFor: 2, status: 'played' })
    // The goals stay the editors', and the difference is said once, with the change that waits.
    expect(await goalsOf(roundEleven)).toHaveLength(3)
    expect(await edits()).toMatchObject([{ goalsEdited: true }])
    expect(report.kind === 'imported' ? report.warnings : []).toEqual([
      expect.stringContaining('Wikipedia differs from the entry of the editors in the goals'),
    ])
    expect((await log()).filter((line) => line.action === 'match.differs')).toHaveLength(1)
  })

  it('stops being live when the button is first, and Wikipedia with the same result catches up', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await playLive()
    await pressTheButton({ goalsAgainst: 1, goalsFor: 2 })

    const report = await importAt(server, afterMatch)

    expect(report.kind === 'imported' ? report.warnings : []).toEqual([])
    expect(await row(roundEleven)).toMatchObject({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

    Object.assign(pages, overWithTheSameGoals(pages))
    await importAt(server, later(afterMatch, 2))

    expect(await row(roundEleven)).toMatchObject({ goalsAgainst: 1, goalsFor: 2, status: 'played' })
    // The result caught up; the goals are the report's and keep their marker (#1077).
    expect(await edits()).toMatchObject([{ goalsEdited: true, resultEdited: false }])
    expect((await log()).map((line) => line.action)).toEqual(['match.caught-up'])
  })

  it('keeps the result of the button and says so once when Wikipedia has another result later', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)
    await playLive()
    await pressTheButton({ goalsAgainst: 1, goalsFor: 2 })
    Object.assign(pages, overWithTheSameGoals(pages, 3, 1))

    const report = await importAt(server, afterMatch)

    expect(await row(roundEleven)).toMatchObject({ goalsAgainst: 1, goalsFor: 2, status: 'played' })
    expect(report.kind === 'imported' ? report.warnings : []).toContainEqual(
      expect.stringContaining('Wikipedia differs from the entry of the editors in the result'),
    )
    expect((await log()).filter((line) => line.action === 'match.differs').map((line) => line.detail)).toEqual(
      expect.arrayContaining([expect.stringContaining('Uitslag')]),
    )
    expect(await edits()).toMatchObject([{ resultEdited: true }])
  })
})

describe('a match with a report (issue 1077)', () => {
  const days = (count: number) => count * 24 * hours(1)
  const changes = () => database.db.select().from(matchChanges).orderBy(asc(matchChanges.id))

  /**
   * Round 1 gets a report as the admin saves it: the goal of Oyen points to his place in the
   * line-up and has an assist. With `marked` the goals are marked as the editors'; without it
   * the marker is gone, as after an import that cleared it. Wikipedia has the goal in minute
   * 52.
   */
  async function saveRecord({ marked, minute = 52 }: { marked: boolean; minute?: number }) {
    const matchId = (await row(roundOne))?.id ?? 0

    await database.db.insert(matchRecords).values({ matchId, savedBy: adminId, status: 'klaar' })

    const [scorer, passer] = await database.db
      .insert(matchAppearances)
      .values([
        { matchId, ours: true, place: 1, shirtNumber: 9, sourceName: 'Oyen', starter: true },
        { matchId, ours: true, place: 2, shirtNumber: 7, sourceName: 'Klaverboer', starter: true },
      ])
      .$returningId()

    if (marked) {
      await enter(roundOne, {}, ['goals'], [{ minute, ours: true, player: 'Oyen' }])
    }

    await database.db
      .update(matchGoals)
      .set({ appearanceId: scorer?.id ?? 0, assistAppearanceId: passer?.id ?? 0, minute })
      .where(eq(matchGoals.matchId, matchId))

    return { links: { appearanceId: scorer?.id, assistAppearanceId: passer?.id }, matchId }
  }

  const storedGoals = (matchId: number) => database.db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId))

  it('keeps the link to the line-up, the assist and the marker when Wikipedia has the same goal', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const { links, matchId } = await saveRecord({ marked: true })

    await importAt(server, later(first, 2))
    await importAt(server, later(first, 3))

    expect(await storedGoals(matchId)).toMatchObject([{ ...links, minute: 52, sourceName: 'Oyen' }])
    expect(await edits()).toMatchObject([{ goalsEdited: true, matchId }])
    expect(await log()).toEqual([])
    expect(await changes()).toEqual([])
  })

  it('keeps the link and the assist of a report whose marker is gone', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const { links, matchId } = await saveRecord({ marked: false })

    // The same goals with a link are not the goals of Wikipedia, which would be written again.
    await importAt(server, later(first, 2))
    await importAt(server, later(first, 3))

    expect(await storedGoals(matchId)).toMatchObject([{ ...links, minute: 52 }])
    expect(await log()).toEqual([])
    expect(await changes()).toEqual([])
  })

  it('keeps a difference as a change that waits, once, also without a marker', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const { links, matchId } = await saveRecord({ marked: false, minute: 53 })
    const report = await importAt(server, later(first, 2))

    await importAt(server, later(first, 3))

    expect(report.kind === 'imported' ? report.warnings : []).toEqual([
      expect.stringContaining('in the goals: ours 53’ Oyen, Wikipedia 52’ Oyen'),
    ])
    expect(await storedGoals(matchId)).toMatchObject([{ ...links, minute: 53 }])
    expect(await changes()).toMatchObject([{ matchId, part: 'goals', status: 'pending', timesSeen: 2 }])
    expect((await log()).map((line) => line.action)).toEqual(['match.differs'])

    // An editor keeps the report, and the import does not ask again.
    await database.db.transaction(async (transaction) => {
      const [change] = await transaction.select().from(matchChanges)

      await decideConflict(
        transaction,
        change?.id ?? 0,
        { kind: 'keep', reason: 'Het verslag klopt', resolution: 'person', userId: adminId },
        later(first, 4),
      )
    })
    await importAt(server, later(first, 5))

    expect(await changes()).toMatchObject([{ resolution: 'person', status: 'rejected' }])
    expect((await log()).map((line) => line.action)).toEqual(['match.differs', 'match.keep'])
    expect(await storedGoals(matchId)).toMatchObject([{ ...links, minute: 53 }])
  })

  it.each([true, false])('never takes a difference over after seven days (marker: %s)', async (marked) => {
    const { server } = await serve()

    await importAt(server, first)

    const { links, matchId } = await saveRecord({ marked, minute: 53 })

    await importAt(server, later(first, 2))
    await importAt(server, new Date(later(first, 2).getTime() + days(7)))
    await importAt(server, new Date(later(first, 2).getTime() + days(30)))

    expect(await storedGoals(matchId)).toMatchObject([{ ...links, minute: 53 }])
    expect(await changes()).toMatchObject([{ part: 'goals', status: 'pending' }])
    expect(await edits()).toMatchObject(marked ? [{ goalsEdited: true }] : [])
    expect((await log()).filter((line) => line.action === 'match.take-over')).toEqual([])
  })

  it("mails that the goals are the report's and are never taken over", async () => {
    const { server } = await serve()
    const mails: AlertMail[] = []
    const run = (at: Date) =>
      runImport(database.url, {
        alerts: {
          env: {
            MAIL_FROM: 'fansite@example.org',
            SITE_ENV: 'acceptance',
            SMTP_HOST: 'mail.example.org',
            SMTP_PASSWORD: 'geheim',
            SMTP_PORT: '465',
            SMTP_USER: 'fansite@example.org',
          },
          send: (mail) => Promise.resolve(void mails.push(mail)),
        },
        clock: () => at,
        makeFetcher: (robots) => fetcherFor([server], { robots }),
        wikipediaOrigin: server.origin,
        write: () => {},
      })

    await run(first)
    await saveRecord({ marked: true, minute: 53 })
    await run(later(first, 2))

    expect(mails).toHaveLength(1)
    expect(mails[0]?.text).toContain('De doelpunten zijn van de wedstrijdgegevens')
    expect(mails[0]?.text).not.toContain('Beslist niemand')
  })

  it('lets a change that waits lapse when Wikipedia gets the goals of the report', async () => {
    const { pages, server } = await serve()

    await importAt(server, first)

    const { links, matchId } = await saveRecord({ marked: true, minute: 53 })

    await importAt(server, later(first, 2))
    pages.programme = pages.programme.replace('{{goal|52}}', '{{goal|53}}')
    await importAt(server, later(first, 3))

    expect(await changes()).toMatchObject([{ resolution: 'reverted', status: 'rejected' }])
    expect(await storedGoals(matchId)).toMatchObject([{ ...links, minute: 53 }])
    expect(await edits()).toMatchObject([{ goalsEdited: true }])
    expect((await log()).map((line) => line.action)).toEqual(['match.differs'])
  })

  it.each(['command', 'admin'] as const)(
    'refuses to take Wikipedia over for the goals when the %s asks, and keeping the report still works',
    async (route) => {
      const { server } = await serve()

      await importAt(server, first)

      const { links, matchId } = await saveRecord({ marked: true, minute: 53 })

      await importAt(server, later(first, 2))

      const [change] = await changes()
      const decide = (kind: 'keep' | 'take-over') =>
        database.db.transaction((transaction) =>
          decideConflict(
            transaction,
            change?.id ?? 0,
            { kind, reason: 'Beslist', resolution: 'person', userId: adminId },
            later(first, 3),
          ),
        )

      if (route === 'command') {
        const lines: string[] = []

        expect(
          await runChangesCommand(database.url, ['accept', String(change?.id)], {
            clock: () => later(first, 3),
            write: (line) => lines.push(line),
          }),
        ).toBe(1)
        expect(lines.join('\n')).toContain('the match has a report')
      } else {
        expect(await decide('take-over')).toBe('report')
      }

      expect(await storedGoals(matchId)).toMatchObject([{ ...links, minute: 53 }])
      expect(await changes()).toMatchObject([{ status: 'pending' }])
      expect(await edits()).toMatchObject([{ goalsEdited: true }])
      expect(await decide('keep')).toBe('done')
      expect(await changes()).toMatchObject([{ resolution: 'person', status: 'rejected' }])
    },
  )
})

describe('an opponent stored with the asterisk of a footnote (#1853)', () => {
  const withAsterisk = { opponent: 'FC Twente *' }

  it('takes the name without the asterisk over in the match that is there, and makes no second match', async () => {
    const { server } = await serve()

    await importAt(server, first)

    const before = await row(roundOne)

    await database.db.update(matches).set(withAsterisk).where(eq(matches.id, before!.id))

    const report = await importAt(server, later(first, 2))

    expect(report).toMatchObject({ kind: 'imported', matches: { added: 0, held: 0, updated: 1 } })
    expect(await database.db.select().from(matches).where(eq(matches.round, roundOne))).toMatchObject([
      { clubId: before!.clubId, id: before!.id, opponent: 'FC Twente' },
    ])
    expect(await database.db.select().from(matchChanges)).toEqual([])
  })

  it('does the same for a match the editors changed, which keeps their change', async () => {
    const { server } = await serve()

    await importAt(server, first)
    await enter(roundOne, { ...withAsterisk, stadium: 'Sportpark Test' }, ['facts'])
    await importAt(server, later(first, 2))

    expect(await database.db.select().from(matches).where(eq(matches.round, roundOne))).toMatchObject([
      { opponent: 'FC Twente', stadium: 'Sportpark Test' },
    ])
    expect(await edits()).toMatchObject([{ factsEdited: true }])
  })
})

describe('a difference stored with our shoot-out first, of an away match (#2375)', () => {
  // We won the shoot-out 4–3, Wikipedia says 5–3.
  const now = 'N.E.C. 1–1 sc Heerenveen (na verlenging, strafschoppen 3–5)'
  const then = 'N.E.C. 1–1 sc Heerenveen (na verlenging, strafschoppen 5–3)'
  const entryThen = 'N.E.C. 1–1 sc Heerenveen (na verlenging, strafschoppen 4–3)'

  /** Round 1 as an away match the editors entered, and one run over the page of Wikipedia. */
  async function judge(at: Date) {
    const match = (await row(roundOne))!
    const [edit] = await edits()
    const wikipedia = { ...match, penaltiesFor: 5 } as unknown as ReadMatch

    return importEditedMatch(
      database.db,
      { before: match, edit, hasRecord: false, storedGoals: [], wikipedia, wikipediaGoals: [] },
      at,
    )
  }

  /** The difference of one run, rewritten as a run before #2375 stored it. */
  async function keptBefore() {
    const { server } = await serve()

    await importAt(server, first)
    await enter(
      roundOne,
      {
        competition: 'KNVB Beker',
        extraTime: true,
        goalsAgainst: 1,
        goalsFor: 1,
        home: false,
        opponent: 'N.E.C.',
        penaltiesAgainst: 3,
        penaltiesFor: 4,
      },
      ['result'],
    )
    await judge(later(first, 1))
    expect(await database.db.select().from(matchChanges)).toMatchObject([{ newValue: now }])
    await database.db.update(matchChanges).set({ newValue: then, oldValue: entryThen })
    await database.db.update(matchEdits).set({ reportedResult: then })
  }

  it('sees a waiting one again instead of doubling it, in the order of today', async () => {
    await keptBefore()

    expect((await judge(later(first, 2))).warnings).toEqual([])
    expect(await database.db.select().from(matchChanges)).toMatchObject([
      { newValue: now, oldValue: 'N.E.C. 1–1 sc Heerenveen (na verlenging, strafschoppen 3–4)', status: 'pending' },
    ])
    expect(await log()).toHaveLength(1)
  })

  it('does not bring one back that was seen again and then rejected', async () => {
    await keptBefore()
    await judge(later(first, 2))
    expect(await edits()).toMatchObject([{ reportedResult: now }])

    const [change] = await database.db.select().from(matchChanges)

    await decideConflict(database.db, change!.id, { kind: 'keep', resolution: 'person', userId: adminId }, first)

    const lines = (await log()).length

    expect((await judge(later(first, 3))).warnings).toEqual([])
    expect(await database.db.select().from(matchChanges)).toMatchObject([{ newValue: now, status: 'rejected' }])
    expect(await log()).toHaveLength(lines)
  })

  it('does not bring a rejected one back, and says nothing', async () => {
    await keptBefore()

    const [change] = await database.db.select().from(matchChanges)

    await decideConflict(database.db, change!.id, { kind: 'keep', resolution: 'person', userId: adminId }, first)

    const lines = (await log()).length

    expect((await judge(later(first, 2))).warnings).toEqual([])
    expect(await database.db.select().from(matchChanges)).toMatchObject([{ newValue: then, status: 'rejected' }])
    expect(await log()).toHaveLength(lines)
  })
})
