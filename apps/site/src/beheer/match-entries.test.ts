import type { Match } from '@fansite/db/schema'
import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { oldSiteGoalsReason, sourceDifferenceReasons } from '@fansite/db/match-conflicts'
import { clearParts, markedParts } from '@fansite/db/match-edits'
import { removeEntry } from '@fansite/db/match-edits'
import { saveScorerChoice } from '@fansite/db/opponent-choices'
import {
  adminUsers,
  auditLog,
  matchChanges,
  matchEdits,
  matches,
  matchGoals,
  matchReports,
  type NewMatch,
  persons,
  players,
  squadCompleteMarks,
  squadCompleteness,
  stadiumNames,
  stadiums,
  wikipediaPages,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { MatchEntry } from './match-form'

import { createAccount } from './accounts'
import {
  countHeldChanges,
  countWaitingDifferences,
  decideDifference,
  decideHeldChange,
  findHeldChange,
  findMatch,
  listAdminMatches,
  saveEntry,
  undoEntry,
} from './match-entries'
import { validate, valuesOf } from './match-form'
import { readStartWork, readUpNext } from './up-next'

let database: TestDatabase
let userId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM match_changes')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM squad_complete_marks')
  await database.pool.query('DELETE FROM squad_completeness')
  await database.pool.query('DELETE FROM club_home_grounds')
  await database.pool.query('DELETE FROM stadium_names')
  await database.pool.query('DELETE FROM stadiums')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
})

const t0 = new Date('2026-11-01T12:00:00Z')
const t1 = new Date('2026-11-01T13:00:00Z')

const scheduled: Omit<NewMatch, 'clubId'> = {
  competition: 'Eredivisie',
  home: true,
  kickoffAt: new Date('2026-10-31T17:45:00Z'),
  matchDate: '2026-10-31',
  opponent: 'N.E.C.',
  round: 'Speelronde 11',
  season: '2026/27',
  status: 'scheduled',
}

/** A match, or a match with these values. Returns its number. */
async function addMatch(overrides: Partial<Omit<NewMatch, 'clubId'>> = {}) {
  const [values] = await withClubs(database.db, [{ ...scheduled, ...overrides }])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()

  return inserted?.id ?? 0
}

const entry = (overrides: Partial<MatchEntry> = {}): MatchEntry => ({
  facts: { attendance: null, neutral: false, note: null, referee: null, stadium: null },
  goals: [],
  kickoff: { dateText: null, kickoffAt: new Date('2026-10-31T17:45:00Z'), matchDate: '2026-10-31' },
  result: {
    afterNinetyAgainst: null,
    afterNinetyFor: null,
    extraTime: false,
    goalsAgainst: 1,
    goalsFor: 2,
    penaltiesAgainst: null,
    penaltiesFor: null,
    status: 'played',
  },
  ...overrides,
})

const goal = (overrides: Partial<MatchEntry['goals'][number]> = {}): MatchEntry['goals'][number] => ({
  minute: 12,
  ours: true,
  ownGoal: false,
  penalty: false,
  player: 'Oyen',
  playerId: null,
  stoppageMinutes: null,
  wikipediaPage: null,
  ...overrides,
})

const stored = async (id: number) => (await database.db.select().from(matches).where(eq(matches.id, id)))[0]
const goalsOf = (id: number) =>
  database.db.select().from(matchGoals).where(eq(matchGoals.matchId, id)).orderBy(asc(matchGoals.id))
const edit = async (id: number) => (await database.db.select().from(matchEdits).where(eq(matchEdits.matchId, id)))[0]
const log = () => database.db.select().from(auditLog).orderBy(asc(auditLog.id))

describe('saveEntry and the score at half-time', () => {
  const withHalfTime = async () => {
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

    await database.pool.query(
      "UPDATE matches SET half_time_for = 2, half_time_against = 1, half_time_source = 'redactie' WHERE id = ?",
      [id],
    )

    return id
  }

  it('keeps it while the new result still fits', async () => {
    const id = await withHalfTime()

    await saveEntry(database.db, userId, id, entry(), 'Wikipedia is achter', t0)

    expect(await stored(id)).toMatchObject({ halfTimeAgainst: 1, halfTimeFor: 2 })
  })

  it('empties it, and does not fail, when the new result is lower than it', async () => {
    const id = await withHalfTime()
    const lower = entry({ result: { ...entry().result, goalsAgainst: 0, goalsFor: 1 } })

    expect(await saveEntry(database.db, userId, id, lower, 'Eerder fout', t0)).toMatchObject({ status: 'saved' })
    expect(await stored(id)).toMatchObject({ goalsFor: 1, halfTimeAgainst: null, halfTimeFor: null })
  })

  it('empties it when the match is no longer played', async () => {
    const id = await withHalfTime()
    const postponed = entry({
      result: { ...entry().result, goalsAgainst: null, goalsFor: null, status: 'postponed' },
    })

    expect(await saveEntry(database.db, userId, id, postponed, 'Uitgesteld', t0)).toMatchObject({ status: 'saved' })
    expect(await stored(id)).toMatchObject({ halfTimeAgainst: null, halfTimeFor: null, status: 'postponed' })
  })
})

describe('saveEntry', () => {
  it('stores the result and the goals in the tables, marks the parts and keeps the match as it was', async () => {
    const id = await addMatch()
    const goals = [goal({ minute: 12 }), goal({ minute: 40, ours: false, player: 'Sibbing' }), goal({ minute: 77 })]

    expect(await saveEntry(database.db, userId, id, entry({ goals }), 'Wikipedia is achter', t0)).toEqual({
      parts: ['result', 'goals'],
      status: 'saved',
    })
    expect(await stored(id)).toMatchObject({ goalsAgainst: 1, goalsFor: 2, resultSetAt: t0, status: 'played' })
    expect((await goalsOf(id)).map((row) => [row.minute, row.sourceName, row.ours])).toEqual([
      [12, 'Oyen', true],
      [40, 'Sibbing', false],
      [77, 'Oyen', true],
    ])

    const marker = await edit(id)

    expect(marker).toMatchObject({
      editedAt: t0,
      editedBy: userId,
      goalsEdited: true,
      kickoffEdited: false,
      reason: 'Wikipedia is achter',
      resultEdited: true,
    })
    expect(JSON.parse(marker?.beforeMatch ?? '')).toMatchObject({
      goalsFor: null,
      resultSetAt: null,
      status: 'scheduled',
    })
    expect(JSON.parse(marker?.beforeGoals ?? '')).toEqual([])
  })

  it('links the match to the referee the editor enters, and back again when the entry goes', async () => {
    const id = await addMatch()
    const withReferee = entry({
      facts: { attendance: null, neutral: false, note: null, referee: 'Proef Persoon', stadium: null },
    })

    await saveEntry(database.db, userId, id, withReferee, 'Wikipedia is achter', t0)

    expect((await stored(id))?.refereeId).toEqual(expect.any(Number))

    await removeEntry(database.db, (await edit(id))!)

    expect(await stored(id)).toMatchObject({ referee: null, refereeId: null })
  })

  it('writes match.edit in the log with who, why and the values before and after, and nothing else', async () => {
    const id = await addMatch()

    await saveEntry(database.db, userId, id, entry(), 'Wikipedia is achter', t0)

    expect(await log()).toEqual([
      {
        action: 'match.edit',
        createdAt: t0,
        detail: 'Uitslag: gepland → sc Heerenveen 2–1 N.E.C.',
        id: expect.any(Number),
        itemId: id,
        reason: 'Wikipedia is achter',
        userId,
      },
    ])
  })

  it('marks the kick-off as a part of its own', async () => {
    const id = await addMatch()

    expect(
      await saveEntry(
        database.db,
        userId,
        id,
        entry({
          kickoff: { dateText: null, kickoffAt: new Date('2026-10-31T18:00:00Z'), matchDate: '2026-10-31' },
          result: { ...entry().result, goalsAgainst: null, goalsFor: null, status: 'scheduled' },
        }),
        'De tijd is veranderd',
        t0,
      ),
    ).toEqual({ parts: ['kickoff'], status: 'saved' })
    expect(markedParts((await edit(id))!)).toEqual(['kickoff'])
    expect(await stored(id)).toMatchObject({ kickoffAt: new Date('2026-10-31T18:00:00Z'), resultSetAt: null })
  })

  describe('a goal that the import stored', () => {
    /** A played match with two goals as the import keeps them, with links and short names. */
    async function importedMatch() {
      const id = await addMatch({ goalsAgainst: 1, goalsFor: 1, status: 'played' })
      const [{ id: playerId }] = await database.db
        .insert(players)
        .values({
          position: 'aanvaller',
          searchTerm: 'oyen',
          season: '2026/27',
          sourceName: 'Luca Oyen',
          wikipediaPage: 'Luca Oyen',
        })
        .$returningId()
        .then((rows) => rows as [{ id: number }])

      const [{ id: personId }] = await database.db
        .insert(persons)
        .values({ wikipediaPage: 'Luca Oyen' })
        .$returningId()
        .then((rows) => rows as [{ id: number }])

      await database.db.insert(matchGoals).values([
        { matchId: id, minute: 12, ours: true, personId, playerId, sourceName: 'Oyen', wikipediaPage: 'Luca Oyen' },
        { matchId: id, minute: 40, ours: false, sourceName: 'Sibbing', wikipediaPage: 'Sven Sibbing' },
      ])

      // What the form gives back for those goals: the name of the player table, and no link
      // for a player of the opponent.
      const asEntered = [
        goal({ minute: 12, player: 'Luca Oyen', playerId, wikipediaPage: 'Luca Oyen' }),
        goal({ minute: 40, ours: false, player: 'Sibbing' }),
      ]

      return { asEntered, id, personId, playerId }
    }

    const sameResult = { ...entry().result, goalsAgainst: 1, goalsFor: 1 }

    it('is no change when the form gives back the same goals without the links', async () => {
      const { asEntered, id } = await importedMatch()

      expect(
        await saveEntry(
          database.db,
          userId,
          id,
          entry({
            goals: asEntered,
            kickoff: { dateText: null, kickoffAt: new Date('2026-10-31T18:00:00Z'), matchDate: '2026-10-31' },
            result: sameResult,
          }),
          'Alleen de aftrap',
          t0,
        ),
      ).toEqual({ parts: ['kickoff'], status: 'saved' })
      expect(markedParts((await edit(id))!)).toEqual(['kickoff'])
      expect(await goalsOf(id)).toMatchObject([
        { sourceName: 'Oyen', wikipediaPage: 'Luca Oyen' },
        { sourceName: 'Sibbing', wikipediaPage: 'Sven Sibbing' },
      ])
      expect((await log())[0]?.detail).not.toContain('Doelpunten')
    })

    it('keeps the link and the name of the goals that did not change when one goal does', async () => {
      const { asEntered, id } = await importedMatch()

      await saveEntry(
        database.db,
        userId,
        id,
        entry({ goals: [asEntered[0]!, goal({ minute: 41, ours: false, player: 'Sibbing' })], result: sameResult }),
        'Een minuut later',
        t0,
      )

      expect(markedParts((await edit(id))!)).toEqual(['goals'])
      expect((await goalsOf(id)).map((row) => [row.minute, row.sourceName, row.ours])).toEqual([
        [12, 'Oyen', true],
        [41, 'Sibbing', false],
      ])
      expect(
        (await database.db.select().from(matchGoals).orderBy(asc(matchGoals.id))).map((row) => row.wikipediaPage),
      ).toEqual(['Luca Oyen', 'Sven Sibbing'])
    })

    it('keeps "Geen assist" of a goal when the entry changes its minute (#2300)', async () => {
      const { asEntered, id } = await importedMatch()
      await database.db.update(matchGoals).set({ noAssist: true }).where(eq(matchGoals.sourceName, 'Oyen'))

      await saveEntry(
        database.db,
        userId,
        id,
        entry({ goals: [{ ...asEntered[0]!, minute: 13 }, asEntered[1]!], result: sameResult }),
        'Een minuut later',
        t0,
      )

      expect(await goalsOf(id)).toMatchObject([
        { minute: 13, noAssist: true, sourceName: 'Oyen' },
        { noAssist: false, sourceName: 'Sibbing' },
      ])
    })

    it('marks a penalty and an own goal "Geen assist", new or stored (#2842)', async () => {
      const { asEntered, id } = await importedMatch()

      await saveEntry(
        database.db,
        userId,
        id,
        entry({
          goals: [
            { ...asEntered[0]!, penalty: true },
            goal({ minute: 41, ours: false, ownGoal: true, player: 'Nieuw' }),
          ],
          result: sameResult,
        }),
        'Een strafschop en een eigen doelpunt',
        t0,
      )

      expect(await goalsOf(id)).toMatchObject([
        { assistAppearanceId: null, noAssist: true, penalty: true },
        { assistAppearanceId: null, noAssist: true, ownGoal: true },
      ])
    })

    it('drops the mark when a penalty becomes a normal goal (#2842)', async () => {
      const { asEntered, id } = await importedMatch()
      await database.db
        .update(matchGoals)
        .set({ noAssist: true, penalty: true })
        .where(eq(matchGoals.sourceName, 'Oyen'))

      await saveEntry(
        database.db,
        userId,
        id,
        entry({ goals: asEntered, result: sameResult }),
        'Toch geen strafschop',
        t0,
      )

      expect(await goalsOf(id)).toMatchObject([{ noAssist: false, penalty: false }, { noAssist: false }])
    })

    /** The match of `importedMatch`, with a person at the goal of the opponent. */
    async function importedMatchWithScorer() {
      const match = await importedMatch()
      const [{ id: theirs }] = await database.db
        .insert(persons)
        .values({ wikipediaPage: 'Sven Sibbing' })
        .$returningId()
        .then((rows) => rows as [{ id: number }])
      await database.db.update(matchGoals).set({ personId: theirs }).where(eq(matchGoals.sourceName, 'Sibbing'))

      return { ...match, theirs }
    }

    const theirGoal = async (id: number) => (await goalsOf(id)).find((row) => !row.ours)

    it.each([
      ['minute', { minute: 41 }],
      ['added time', { stoppageMinutes: 2 }],
      ['penalty', { penalty: true }],
    ])('keeps the link, person and name of a goal when its %s changes', async (_, change) => {
      const { asEntered, id, theirs } = await importedMatchWithScorer()

      await saveEntry(
        database.db,
        userId,
        id,
        entry({
          goals: [asEntered[0]!, goal({ minute: 40, ours: false, player: 'sibbing', ...change })],
          result: sameResult,
        }),
        'Anders',
        t0,
      )

      expect(await theirGoal(id)).toMatchObject({
        ...change,
        personId: theirs,
        sourceName: 'Sibbing',
        wikipediaPage: 'Sven Sibbing',
      })
    })

    it.each([
      ['scorer', { player: 'Jansen' }],
      ['team', { ours: true }],
      ['own goal', { ownGoal: true }],
    ])('drops the link and the person of a goal when its %s changes', async (_, change) => {
      const { asEntered, id } = await importedMatchWithScorer()

      await saveEntry(
        database.db,
        userId,
        id,
        entry({
          goals: [asEntered[0]!, goal({ minute: 40, ours: false, player: 'Sibbing', ...change })],
          result: sameResult,
        }),
        'Een ander doelpunt',
        t0,
      )

      expect((await goalsOf(id)).find((row) => row.minute === 40)).toMatchObject({
        personId: null,
        wikipediaPage: null,
      })
    })

    it('gives an unchanged goal its own data first, with two goals of one scorer', async () => {
      const { asEntered, id, theirs } = await importedMatchWithScorer()
      await database.db
        .insert(matchGoals)
        .values({ matchId: id, minute: 70, ours: false, sourceName: 'Sibbing', wikipediaPage: 'Sibbing (2)' })

      await saveEntry(
        database.db,
        userId,
        id,
        entry({
          // The changed goal comes first, and could take the data of the goal of minute 70.
          goals: [
            asEntered[0]!,
            goal({ minute: 71, ours: false, player: 'Sibbing' }),
            goal({ minute: 40, ours: false, player: 'Sibbing' }),
          ],
          result: { ...sameResult, goalsAgainst: 2 },
        }),
        'Later gescoord',
        t0,
      )

      expect((await goalsOf(id)).map((row) => [row.minute, row.personId, row.wikipediaPage])).toEqual([
        [12, expect.any(Number), 'Luca Oyen'],
        [71, null, 'Sibbing (2)'],
        [40, theirs, 'Sven Sibbing'],
      ])
    })

    it('keeps the person of a goal that did not change, and puts it back with an undo', async () => {
      const { asEntered, id, personId } = await importedMatch()

      await saveEntry(
        database.db,
        userId,
        id,
        entry({ goals: [asEntered[0]!, goal({ minute: 41, ours: false, player: 'Sibbing' })], result: sameResult }),
        'Een minuut later',
        t0,
      )

      expect((await goalsOf(id)).map((row) => row.personId)).toEqual([personId, null])

      await undoEntry(database.db, userId, id, 'Terug', t1)

      expect((await goalsOf(id)).map((row) => row.personId)).toEqual([personId, null])
    })
  })

  it('sees no change in a kick-off that has seconds the form can not show', async () => {
    const id = await addMatch({ kickoffAt: new Date('2026-10-31T17:45:30Z') })

    expect(
      await saveEntry(
        database.db,
        userId,
        id,
        entry({ result: { ...entry().result, goalsAgainst: 1, goalsFor: 2 } }),
        'Alleen de uitslag',
        t0,
      ),
    ).toEqual({ parts: ['result'], status: 'saved' })
    expect((await stored(id))?.kickoffAt).toEqual(new Date('2026-10-31T17:45:30Z'))
  })

  it('stores and logs nothing for a save that changes nothing', async () => {
    const id = await addMatch()

    expect(
      await saveEntry(
        database.db,
        userId,
        id,
        entry({ result: { ...entry().result, goalsAgainst: null, goalsFor: null, status: 'scheduled' } }),
        'Niets',
        t0,
      ),
    ).toEqual({ status: 'unchanged' })
    expect(await edit(id)).toBeUndefined()
    expect(await log()).toEqual([])
  })

  it('keeps the match as it was before the first entry through a second one, and moves the other fields along', async () => {
    const id = await addMatch()

    await saveEntry(database.db, userId, id, entry(), 'Eerst', t0)
    await saveEntry(
      database.db,
      userId,
      id,
      entry({ goals: [goal(), goal({ minute: 50, ours: false, player: 'Sibbing' }), goal({ minute: 80 })] }),
      'Daarna de doelpunten',
      t1,
    )

    const marker = await edit(id)

    expect(marker).toMatchObject({
      editedAt: t1,
      goalsEdited: true,
      reason: 'Daarna de doelpunten',
      resultEdited: true,
    })
    expect(JSON.parse(marker?.beforeMatch ?? '')).toMatchObject({ status: 'scheduled' })
    expect((await stored(id))?.resultSetAt).toEqual(t0)
    expect((await log()).map((line) => line.reason)).toEqual(['Eerst', 'Daarna de doelpunten'])
  })

  it('takes a part that comes back after Wikipedia took it over as Wikipedia has it, when the entry is taken away', async () => {
    const id = await addMatch()
    const goals = [goal(), goal({ minute: 50, ours: false }), goal({ minute: 80 })]

    await saveEntry(database.db, userId, id, entry({ goals }), 'Eerst', t0)
    // Wikipedia took over the result, and the importer cleared its marker: 3-1 is Wikipedia's.
    await database.db.update(matches).set({ goalsAgainst: 1, goalsFor: 3 }).where(eq(matches.id, id))
    await clearParts(database.db, (await edit(id))!, ['result'])
    await saveEntry(
      database.db,
      userId,
      id,
      entry({ goals, result: { ...entry().result, goalsAgainst: 1, goalsFor: 4 } }),
      'Wikipedia heeft het mis',
      t1,
    )

    expect(await stored(id)).toMatchObject({ goalsFor: 4 })
    expect(await undoEntry(database.db, userId, id, 'Toch niet', t1)).toBe('done')
    expect(await stored(id)).toMatchObject({ goalsAgainst: 1, goalsFor: 3, status: 'played' })
    // The goals were never taken over: they go back to what they were before the first entry.
    expect(await goalsOf(id)).toEqual([])
  })

  it('forgets what Wikipedia was reported to say about a part that is entered again', async () => {
    const id = await addMatch()

    await saveEntry(database.db, userId, id, entry(), 'Eerst', t0)
    await database.db
      .update(matchEdits)
      .set({ reportedGoals: 'x', reportedResult: 'sc Heerenveen 1-1 N.E.C.' })
      .where(eq(matchEdits.matchId, id))
    await saveEntry(
      database.db,
      userId,
      id,
      entry({ result: { ...entry().result, goalsAgainst: 1, goalsFor: 3 } }),
      'Nog een doelpunt',
      t1,
    )

    expect(await edit(id)).toMatchObject({ reportedGoals: 'x', reportedResult: null })
  })

  it('lets a change of Wikipedia that waited for the match go, since the entry replaces it', async () => {
    const id = await addMatch()

    await database.db.insert(matchChanges).values({
      changed: 'result',
      class: 'suspicious',
      competition: 'Eredivisie',
      firstSeenAt: t0,
      lastSeenAt: t0,
      matchId: id,
      oldValue: 'a',
      reason: 'x',
      round: 'Speelronde 11',
      season: '2026/27',
      status: 'pending',
    })
    await saveEntry(database.db, userId, id, entry(), 'Wij weten het beter', t1)

    expect((await database.db.select().from(matchChanges))[0]).toMatchObject({
      decidedAt: t1,
      resolution: 'replaced',
      status: 'rejected',
    })
  })

  it('takes a played match back to a match without a result, and clears the spectators of a match not played', async () => {
    const id = await addMatch({ attendance: 20_000, goalsAgainst: 0, goalsFor: 1, status: 'played' })

    await saveEntry(
      database.db,
      userId,
      id,
      entry({ result: { ...entry().result, goalsAgainst: null, goalsFor: null, status: 'postponed' } }),
      'Uitgesteld',
      t0,
    )

    expect(await stored(id)).toMatchObject({ attendance: null, goalsFor: null, resultSetAt: null, status: 'postponed' })
  })

  it('keeps a cancelled match without a result, and clears the spectators', async () => {
    const id = await addMatch({ attendance: 20_000, goalsAgainst: 0, goalsFor: 1, status: 'played' })

    await saveEntry(
      database.db,
      userId,
      id,
      entry({ result: { ...entry().result, goalsAgainst: null, goalsFor: null, status: 'cancelled' } }),
      'Geannuleerd',
      t0,
    )

    expect(await stored(id)).toMatchObject({ attendance: null, goalsFor: null, resultSetAt: null, status: 'cancelled' })
  })

  it('says a match is missing, and writes nothing', async () => {
    expect(await saveEntry(database.db, userId, 99_999, entry(), 'Wie weet', t0)).toEqual({ status: 'missing' })
    expect(await log()).toEqual([])
  })

  it('writes nothing to the log when the save fails', async () => {
    const id = await addMatch()

    await expect(
      saveEntry(database.db, userId, id, entry({ goals: [goal({ player: 'x'.repeat(200) })] }), 'Te lang', t0),
    ).rejects.toBeDefined()
    expect(await log()).toEqual([])
    expect(await edit(id)).toBeUndefined()
    expect(await stored(id)).toMatchObject({ goalsFor: null, status: 'scheduled' })
  })
})

describe('the facts of a match', () => {
  const facts = {
    attendance: 21_022,
    neutral: false,
    note: 'Begon later door file',
    referee: 'Bas Nijhuis',
    stadium: 'Abe Lenstra',
  }

  it('stores them, marks them as a part of their own and writes one line in the log', async () => {
    const id = await addMatch()

    expect(await saveEntry(database.db, userId, id, entry({ facts }), 'Uit het archief', t0)).toEqual({
      parts: ['result', 'facts'],
      status: 'saved',
    })
    expect(await stored(id)).toMatchObject(facts)
    expect(await edit(id)).toMatchObject({ factsEdited: true, resultEdited: true })
    expect(await log()).toHaveLength(1)
    expect((await log())[0]?.detail).toContain('Gegevens: toeschouwers geen, scheidsrechter geen')
    expect((await log())[0]?.detail).toContain('→ toeschouwers 21.022, scheidsrechter Bas Nijhuis')

    // The same facts again are no change.
    expect(await saveEntry(database.db, userId, id, entry({ facts }), 'Nog eens', t1)).toEqual({ status: 'unchanged' })
    expect(await log()).toHaveLength(1)
  })

  it('marks the facts alone when only they change', async () => {
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

    expect(await saveEntry(database.db, userId, id, entry({ facts }), 'Uit het archief', t0)).toEqual({
      parts: ['facts'],
      status: 'saved',
    })
    expect(await edit(id)).toMatchObject({ factsEdited: true, goalsEdited: false, resultEdited: false })
  })

  it('puts the four fields back as they were when the entry is taken away', async () => {
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, referee: 'Piet Fluit', status: 'played' })
    const before = await stored(id)

    await saveEntry(database.db, userId, id, entry({ facts }), 'Uit het archief', t0)

    expect(await undoEntry(database.db, userId, id, 'Vergissing', t1)).toBe('done')
    // The match was never linked; taking the entry away links it to the referee of its text.
    expect(await stored(id)).toEqual({ ...before, refereeId: expect.any(Number) })
    expect(await edit(id)).toBeUndefined()
    expect((await log())[1]?.detail).toBe('Teruggezet: gegevens')
  })

  it('lets a change of Wikipedia for the facts go when they are entered again', async () => {
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

    await saveEntry(database.db, userId, id, entry({ facts }), 'Eerst', t0)
    await database.db.insert(matchChanges).values({
      changed: 'gegevens',
      class: 'suspicious',
      competition: 'Eredivisie',
      firstSeenAt: t0,
      lastSeenAt: t0,
      matchId: id,
      newValue: 'toeschouwers 20.000',
      oldValue: 'x',
      part: 'facts',
      reason: 'wijkt af van de invoer van de redactie',
      round: 'Speelronde 11',
      season: '2026/27',
      status: 'pending',
    })
    await saveEntry(database.db, userId, id, entry({ facts: { ...facts, attendance: 22_000 } }), 'Opnieuw', t1)

    expect(await database.db.select().from(matchChanges)).toMatchObject([
      { resolution: 'replaced', status: 'rejected' },
    ])
  })
})

describe('neutral ground (#1855)', () => {
  it('sets and clears the mark, says so in the log and keeps the facts line for other changes', async () => {
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

    // Only the mark changes: one line about it, and no line of facts that did not change.
    expect(
      await saveEntry(database.db, userId, id, entry({ facts: { ...entry().facts, neutral: true } }), '', t0),
    ).toEqual({ parts: ['facts'], status: 'saved' })
    expect(await stored(id)).toMatchObject({ neutral: true })
    expect(await edit(id)).toMatchObject({ factsEdited: true })
    expect((await log())[0]?.detail).toBe('Neutraal terrein aan')

    // With another fact it comes next to the facts line.
    await saveEntry(
      database.db,
      userId,
      id,
      entry({ facts: { ...entry().facts, attendance: 8000, neutral: false } }),
      '',
      t1,
    )
    expect(await stored(id)).toMatchObject({ attendance: 8000, neutral: false })
    expect((await log())[1]?.detail).toContain('Gegevens: toeschouwers geen')
    expect((await log())[1]?.detail).toContain('Neutraal terrein uit')
  })

  it('puts the mark back as the import had it when the entry is taken away', async () => {
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, neutral: true, status: 'played' })

    await saveEntry(database.db, userId, id, entry({ facts: { ...entry().facts, neutral: false } }), '', t0)
    expect(await stored(id)).toMatchObject({ neutral: false })

    expect(await undoEntry(database.db, userId, id, 'Vergissing', t1)).toBe('done')
    expect(await stored(id)).toMatchObject({ neutral: true })
  })
})

describe('the stadium an editor chooses', () => {
  const facts = { attendance: null, neutral: false, note: null, referee: null, stadium: 'Neutraal Veld' }

  async function makeStadium(name: string) {
    const [{ insertId }] = await database.db.insert(stadiums).values({})

    await database.db.insert(stadiumNames).values({ name, position: 0, stadiumId: insertId })

    return insertId
  }

  it('links the match to it, marks the facts, names it in the log, and keeps it when nothing changes', async () => {
    const final = await makeStadium('De Kuip')
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

    expect(
      await saveEntry(database.db, userId, id, entry({ facts: { ...facts, stadiumId: final } }), 'Finale', t0),
    ).toEqual({ parts: ['facts'], status: 'saved' })
    expect(await stored(id)).toMatchObject({ stadium: 'Neutraal Veld', stadiumId: final })
    expect(await edit(id)).toMatchObject({ factsEdited: true })
    expect((await log())[0]?.detail).toContain('→ toeschouwers geen, scheidsrechter geen, stadion Neutraal Veld')
    expect((await log())[0]?.detail).toContain('gekoppeld stadion De Kuip')
    expect(
      await saveEntry(database.db, userId, id, entry({ facts: { ...facts, stadiumId: final } }), 'Nog eens', t1),
    ).toEqual({ status: 'unchanged' })
  })

  it('changes only the stadium when only the stadium changes, and then leaves the text as it is', async () => {
    const first = await makeStadium('De Kuip')
    const second = await makeStadium('Amsterdam ArenA')
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, stadium: 'De Kuip', status: 'played' })

    await saveEntry(
      database.db,
      userId,
      id,
      entry({ facts: { ...facts, stadium: 'De Kuip', stadiumId: first } }),
      '',
      t0,
    )
    await saveEntry(
      database.db,
      userId,
      id,
      entry({ facts: { ...facts, stadium: 'De Kuip', stadiumId: second } }),
      '',
      t1,
    )

    expect(await stored(id)).toMatchObject({ stadium: 'De Kuip', stadiumId: second })
  })

  it('follows the text when no stadium is chosen, and puts the link back when the entry is taken away', async () => {
    await makeStadium('Oefenstadion')

    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

    await saveEntry(
      database.db,
      userId,
      id,
      entry({ facts: { ...facts, stadium: 'Oefenstadion', stadiumId: null } }),
      'Uit het archief',
      t0,
    )
    expect((await stored(id))?.stadiumId).not.toBeNull()

    const chosen = await makeStadium('De Kuip')

    await saveEntry(
      database.db,
      userId,
      id,
      entry({ facts: { ...facts, stadium: 'Oefenstadion', stadiumId: chosen } }),
      '',
      t1,
    )
    expect((await stored(id))?.stadiumId).toBe(chosen)
    expect(await undoEntry(database.db, userId, id, 'Vergissing', t1)).toBe('done')
    expect(await stored(id)).toMatchObject({ stadium: null, stadiumId: null })
  })

  it('counts clearing a chosen stadium as a change, and puts the link back from the text', async () => {
    const chosen = await makeStadium('De Kuip')
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

    await saveEntry(database.db, userId, id, entry({ facts: { ...facts, stadiumId: chosen } }), '', t0)

    expect(await saveEntry(database.db, userId, id, entry({ facts: { ...facts, stadiumId: null } }), '', t1)).toEqual({
      parts: ['facts'],
      status: 'saved',
    })
    expect((await stored(id))?.stadiumId).toBeNull()
  })

  it('keeps a link the import made as no choice when other facts change, so it follows the text later', async () => {
    const first = await makeStadium('Oefenstadion')
    const second = await makeStadium('Tweede Veld')
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, stadium: 'Oefenstadion', status: 'played' })
    const text = { ...facts, stadium: 'Oefenstadion', stadiumId: null }

    await database.db.update(matches).set({ stadiumId: first }).where(eq(matches.id, id))
    // Only the spectators change; the form gives no choice, because the link follows the text.
    await saveEntry(database.db, userId, id, entry({ facts: { ...text, attendance: 500 } }), '', t0)
    expect((await findMatch(database.db, id))?.stadiumBesideText).toBe(false)
    await saveEntry(
      database.db,
      userId,
      id,
      entry({ facts: { ...text, attendance: 500, stadium: 'Tweede Veld' } }),
      '',
      t1,
    )
    expect((await stored(id))?.stadiumId).toBe(second)
  })

  // Saves the form of the match as it shows, with only the fields given changed.
  async function saveForm(id: number, changes: Partial<ReturnType<typeof valuesOf>['velden']>, at = t0) {
    const found = (await findMatch(database.db, id))!
    const values = valuesOf(found.match, found.goals, found.stadiumBesideText)
    const checked = validate(
      { ...values, doelpunten: [], velden: { ...values.velden, ...changes } },
      {
        competition: found.match.competition,
        dataSource: found.match.dataSource,
        home: found.match.home,
        opponent: found.match.opponent,
        squad: found.squad,
        stadiumIds: found.stadiums.map((stadium) => stadium.id),
      },
    )

    expect(checked.errors).toBeUndefined()

    return saveEntry(database.db, userId, id, { ...checked.entry!, goals: [] }, '', at)
  }

  // A match with a linked stadium that its text does not give: without a text, or with one
  // that no stadium has.
  async function addLinkedMatch(stadium: null | string) {
    const stadiumId = await makeStadium('De Kuip')
    const id = await addMatch({ goalsAgainst: 0, goalsFor: 0, referee: 'Piet Fluit', stadium, status: 'played' })

    await database.db.update(matches).set({ stadiumId }).where(eq(matches.id, id))

    return { id, stadiumId }
  }

  it.each([null, 'Onbekend Veld'])(
    'changes nothing but the note when only the note changes, with the text %s',
    async (text) => {
      const { id, stadiumId } = await addLinkedMatch(text)
      const before = await stored(id)

      expect(before?.stadiumId).toBe(stadiumId)
      expect(await saveForm(id, { opmerking: 'Eerste' })).toEqual({ parts: ['facts'], status: 'saved' })
      expect(await stored(id)).toEqual({ ...before, note: 'Eerste' })
      expect(await saveForm(id, { opmerking: 'Tweede' }, t1)).toEqual({ parts: ['facts'], status: 'saved' })
      expect(await stored(id)).toEqual({ ...before, note: 'Tweede' })
    },
  )

  it.each([
    ['result', { 'uitslag-wij': '2' }],
    ['kickoff', { 'aftrap-tijd': '20:00' }],
  ] as const)('keeps the stadium when only the %s changes', async (part, changes) => {
    for (const text of [null, 'Onbekend Veld']) {
      const { id, stadiumId } = await addLinkedMatch(text)

      expect(await saveForm(id, changes)).toEqual({ parts: [part], status: 'saved' })
      expect((await stored(id))?.stadiumId).toBe(stadiumId)
      // Taking the entry away keeps it too.
      expect(await undoEntry(database.db, userId, id, 'Vergissing', t1)).toBe('done')
      expect((await stored(id))?.stadiumId).toBe(stadiumId)
      await database.db.delete(matches).where(eq(matches.id, id))
      await database.db.delete(stadiumNames)
      await database.db.delete(stadiums)
    }
  })

  it('empties the stadium when "Uit de tekst" is chosen for a match without a text', async () => {
    const { id } = await addLinkedMatch(null)

    expect(await saveForm(id, { 'stadion-id': '' })).toEqual({ parts: ['facts'], status: 'saved' })
    expect((await stored(id))?.stadiumId).toBeNull()
  })

  it('shows a link that follows the text as no choice, and another stadium as the choice', () => {
    const match = { ...({} as Match), kickoffAt: null, stadiumId: 7 }

    expect(valuesOf(match, []).velden['stadion-id']).toBe('')
    expect(valuesOf(match, [], true).velden['stadion-id']).toBe('7')
  })

  it('is offered to the form with the name and the place of each stadium', async () => {
    const stadium = await makeStadium('De Kuip')

    await database.db.update(stadiums).set({ place: 'Rotterdam' }).where(eq(stadiums.id, stadium))

    const id = await addMatch()

    expect((await findMatch(database.db, id))?.stadiums).toEqual([{ id: stadium, label: 'De Kuip (Rotterdam)' }])
  })
})

describe('a choice for a scorer of an opponent (#2392)', () => {
  const scorers = async (id: number) => (await goalsOf(id)).map((row) => row.personId)

  it('stays through a save of the form and an undo, and goes with another name', async () => {
    const id = await addMatch()
    const [person] = await database.db.insert(persons).values({ name: 'Jan Sibbing' }).$returningId()
    const theirs = (minute: number, player = 'Sibbing') => goal({ minute, ours: false, player })
    const save = (goals: MatchEntry['goals']) => saveEntry(database.db, userId, id, entry({ goals }), 'Proef', t0)

    await save([theirs(40)])
    await saveScorerChoice(database.db, { matchId: id, name: 'Sibbing', personId: person!.id, userId })

    await save([theirs(41), theirs(80)])
    expect(await scorers(id)).toEqual([person!.id, person!.id])

    await save([theirs(41, 'Janssen'), theirs(80)])
    expect(await scorers(id)).toEqual([null, person!.id])

    await undoEntry(database.db, userId, id, 'Terug', t1)
    expect(await scorers(id)).toEqual([])

    // The goals come back, from the form or from an import, with the choice.
    await save([theirs(40)])
    expect(await scorers(id)).toEqual([person!.id])
  })
})

describe('undoEntry', () => {
  it('puts the match and the goals back, removes the row and writes match.undo with the reason', async () => {
    const id = await addMatch()
    const before = await stored(id)

    await saveEntry(
      database.db,
      userId,
      id,
      entry({ goals: [goal(), goal({ minute: 50, ours: false }), goal({ minute: 80 })] }),
      'Eerst',
      t0,
    )

    expect(await undoEntry(database.db, userId, id, 'Het was een vergissing', t1)).toBe('done')
    expect(await stored(id)).toEqual(before)
    expect(await goalsOf(id)).toEqual([])
    expect(await edit(id)).toBeUndefined()
    expect((await log())[1]).toMatchObject({
      action: 'match.undo',
      createdAt: t1,
      detail: 'Teruggezet: uitslag, doelpunten',
      itemId: id,
      reason: 'Het was een vergissing',
      userId,
    })
  })

  it('says there is no entry, or no match, and writes nothing', async () => {
    const id = await addMatch()

    expect(await undoEntry(database.db, userId, id, 'Waarom', t1)).toBe('none')
    expect(await undoEntry(database.db, userId, 99_999, 'Waarom', t1)).toBe('missing')
    expect(await log()).toEqual([])
  })
})

describe('readStartWork', () => {
  it('names the step of the card and counts the other matches of the current season that lack work', async () => {
    // Played and complete: a half-time score, the attendance and a report that is done.
    const complete = await addMatch({
      attendance: 26_100,
      goalsAgainst: 0,
      goalsFor: 1,
      halfTimeAgainst: 0,
      halfTimeFor: 0,
      halfTimeSource: 'redactie',
      kickoffAt: new Date('2026-08-09T14:45:00Z'),
      matchDate: '2026-08-09',
      round: 'Speelronde 1',
      status: 'played',
    })

    await database.db.insert(matchReports).values({ matchId: complete, status: 'klaar' })
    // Played, without a half-time score, the attendance or a report: one match, counted once.
    await addMatch({
      goalsAgainst: 1,
      goalsFor: 1,
      kickoffAt: new Date('2026-08-16T14:45:00Z'),
      matchDate: '2026-08-16',
      round: 'Speelronde 2',
      status: 'played',
    })
    // Without a result two hours after the kick-off.
    await addMatch({ kickoffAt: new Date('2026-10-31T17:45:00Z'), round: 'Speelronde 11' })
    await addMatch({ kickoffAt: new Date('2026-11-01T09:00:00Z'), matchDate: '2026-11-01', round: 'Speelronde 12' })
    // Being played at noon, with a report and the goals so far; in the future; another season.
    const live = await addMatch({
      home: false,
      kickoffAt: new Date('2026-11-01T11:00:00Z'),
      matchDate: '2026-11-01',
      opponent: 'PEC Zwolle',
      round: 'Speelronde 13',
    })

    await database.db.insert(matchReports).values({ matchId: live, status: 'bezig' })
    await database.db.insert(matchGoals).values([
      { matchId: live, minute: 12, ours: false, sourceName: 'Thy' },
      { matchId: live, minute: 30, ours: true, sourceName: 'Van Persie' },
      { matchId: live, minute: 41, ours: false, sourceName: 'Thy' },
    ])
    await addMatch({ kickoffAt: new Date('2026-12-05T17:45:00Z'), matchDate: '2026-12-05', round: 'Speelronde 15' })
    await addMatch({ season: '2025/26' })

    // The match being played is up; it lacks nothing yet, so the three others are counted.
    expect(await readStartWork(database.db, t0)).toEqual({
      others: 3,
      step: { href: `/beheer/wedstrijden/${live}/verslag/live`, label: 'Bijhouden: PEC Zwolle - sc Heerenveen' },
    })
    // The card shows the score of the screen Bijhouden, in the order of the match.
    const { rows } = await listAdminMatches(database.db, '2026/27', t0)

    expect((await readUpNext(database.db, rows, t0))?.state).toBe('Live · stand 2 - 1 uit de gegevens')

    // Two hours on it lacks its result: it is the step, and not one of the others.
    expect(await readStartWork(database.db, new Date('2026-11-01T15:00:00Z'))).toEqual({
      others: 3,
      step: { href: `/beheer/wedstrijden/${live}/uitslag`, label: 'Uitslag invullen: PEC Zwolle - sc Heerenveen' },
    })
  })
})

describe('listAdminMatches and findMatch', () => {
  it('keeps the order of the season, labels the entries and says what each match lacks', async () => {
    const played = await addMatch({
      goalsAgainst: 0,
      goalsFor: 1,
      kickoffAt: new Date('2026-08-09T14:45:00Z'),
      matchDate: '2026-08-09',
      round: 'Speelronde 1',
      status: 'played',
    })
    const noResult = await addMatch({ kickoffAt: new Date('2026-10-31T17:45:00Z'), round: 'Speelronde 11' })
    const future = await addMatch({
      kickoffAt: new Date('2026-12-05T17:45:00Z'),
      matchDate: '2026-12-05',
      round: 'Speelronde 15',
    })
    const soon = await addMatch({
      kickoffAt: new Date('2026-11-01T09:00:00Z'),
      matchDate: '2026-11-01',
      round: 'Speelronde 12',
    })

    await saveEntry(database.db, userId, noResult, entry(), 'Wikipedia is achter', t0)

    const { rows } = await listAdminMatches(database.db, '2026/27', new Date('2026-11-01T12:00:00Z'))

    expect(rows.map((row) => [row.id, row.lacksResult, row.edited, row.lacks])).toEqual([
      [played, false, [], ['gegevens', 'ruststand', 'toeschouwers']],
      [noResult, false, ['result'], ['gegevens', 'ruststand', 'toeschouwers']],
      [soon, true, [], ['uitslag', 'gegevens']],
      [future, false, [], []],
    ])
  })

  it('works out the score at half-time from the goals at once, and stops listing it as missing (#2360)', async () => {
    const id = await addMatch()

    await saveEntry(
      database.db,
      userId,
      id,
      entry({ goals: [goal({ minute: 12 }), goal({ minute: 50, ours: false }), goal({ minute: 80 })] }),
      'Doelpunten',
      t0,
    )

    expect(await stored(id)).toMatchObject({ halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'doelpunten' })

    const { rows } = await listAdminMatches(database.db, '2026/27', new Date('2026-11-01T12:00:00Z'))

    expect(rows.find((row) => row.id === id)?.lacks).toEqual(['gegevens', 'toeschouwers'])

    // A goal without a minute: the score is not certain any more, and it goes.
    await saveEntry(database.db, userId, id, entry({ goals: [goal({ minute: null }), goal({ minute: 80 })] }), 'x', t0)
    expect(await stored(id)).toMatchObject({ halfTimeAgainst: null, halfTimeFor: null, halfTimeSource: null })
  })

  it('finds a match with its goals, its marker with the email of the editor, and the squad of its season', async () => {
    const id = await addMatch()

    await database.db.insert(players).values([
      { position: 'aanvaller', searchTerm: 'klaverboer', season: '2026/27', sourceName: 'Bernt Klaverboer' },
      { position: 'aanvaller', searchTerm: 'oyen', season: '2026/27', sourceName: 'Luca Oyen' },
      { position: 'aanvaller', searchTerm: 'vorig', season: '2025/26', sourceName: 'Vorig Jaar' },
    ])
    await saveEntry(
      database.db,
      userId,
      id,
      entry({ goals: [goal(), goal({ minute: 50, ours: false }), goal({ minute: 80 })] }),
      'Eerst',
      t0,
    )

    const found = await findMatch(database.db, id)

    expect(found?.match).toMatchObject({ id, round: 'Speelronde 11' })
    expect(found?.goals).toHaveLength(3)
    expect(found?.edit).toMatchObject({ editedByName: 'sanne@example.org', resultEdited: true })
    expect(found?.squad.map((player) => player.name)).toEqual(['Bernt Klaverboer', 'Luca Oyen'])
    expect(await findMatch(database.db, 99_999)).toBeUndefined()
  })
})

describe('countWaitingDifferences', () => {
  /** A difference of a match, waiting for a decision unless the values say otherwise. */
  async function addDifference(matchId: null | number, overrides: Partial<typeof matchChanges.$inferInsert> = {}) {
    await database.db.insert(matchChanges).values({
      changed: 'uitslag',
      class: 'suspicious',
      competition: 'Eredivisie',
      firstSeenAt: t0,
      lastSeenAt: t0,
      matchId,
      oldValue: 'a',
      part: 'result',
      reason: 'x',
      round: 'Speelronde 11',
      season: '2026/27',
      status: 'pending',
      ...overrides,
    })
  }

  const none = { seasons: [], total: 0 }
  const nothingWaits = { fansite: none, wikipedia: none }

  it('counts nothing, and names no season, when no difference waits', async () => {
    expect(await countWaitingDifferences(database.db)).toEqual(nothingWaits)
  })

  it('counts the differences in all seasons and names the seasons, the newest first', async () => {
    const now = await addMatch()
    const before = await addMatch({ season: '2024/25' })
    const older = await addMatch({ season: '2023/24' })

    await addDifference(before, { season: '2024/25' })
    await addDifference(older, { season: '2023/24' })
    await addDifference(now, { part: 'goals' })
    await addDifference(now)

    expect(await countWaitingDifferences(database.db)).toEqual({
      fansite: none,
      wikipedia: { seasons: ['2026/27', '2024/25', '2023/24'], total: 4 },
    })
  })

  it('counts the differences from the archive of the Fansite apart (#2868)', async () => {
    const now = await addMatch()
    const before = await addMatch({ season: '2024/25' })

    await addDifference(now, { part: 'goals', reason: oldSiteGoalsReason })
    await addDifference(now, { reason: sourceDifferenceReasons['oude-fansite'] })
    await addDifference(before, { reason: sourceDifferenceReasons.wikipedia, season: '2024/25' })

    expect(await countWaitingDifferences(database.db)).toEqual({
      fansite: { seasons: ['2026/27'], total: 2 },
      wikipedia: { seasons: ['2024/25'], total: 1 },
    })
  })

  it('leaves out what does not wait for a decision: a decided difference, a change of Wikipedia and a deleted match', async () => {
    const id = await addMatch()

    await addDifference(id, { status: 'rejected' })
    await addDifference(id, { part: null })
    await addDifference(null)

    expect(await countWaitingDifferences(database.db)).toEqual(nothingWaits)
  })
})

describe('the changes of Wikipedia that are held back', () => {
  /** A change of Wikipedia that waits for a decision, unless the values say otherwise. */
  async function addHeld(matchId: null | number, overrides: Partial<typeof matchChanges.$inferInsert> = {}) {
    const [inserted] = await database.db
      .insert(matchChanges)
      .values({
        changed: 'goals',
        class: 'suspicious',
        competition: 'Eredivisie',
        firstSeenAt: t0,
        lastSeenAt: t1,
        matchId,
        newValue: 'b',
        oldValue: 'a',
        reason: 'the season is over, and its matches do not change',
        round: 'Speelronde 11',
        season: '2026/27',
        status: 'pending',
        timesSeen: 3,
        ...overrides,
      })
      .$returningId()

    return inserted?.id ?? 0
  }

  it('works out the completeness of the squad again when Wikipedia is taken over (#1675)', async () => {
    const rated = async () => (await database.db.select().from(squadCompleteness)).map((row) => row.season)
    const forget = () => database.pool.query('DELETE FROM squad_completeness')

    await database.db.insert(players).values({ searchTerm: 'Oyen', season: '2026/27', sourceName: 'Oyen' })

    // A held change that takes the match away, and then a difference about the goals.
    const held = await addHeld(await addMatch(), { newValue: null })

    await decideHeldChange(database.db, userId, held, 'take-over', 'Klopt', t1)
    expect(await rated()).toEqual(['2026/27'])

    await forget()

    const difference = await addHeld(await addMatch(), {
      part: 'goals',
      proposal: JSON.stringify({ goals: [], part: 'goals' }),
    })

    expect(await decideDifference(database.db, userId, difference, 'take-over', 'Klopt', t1)).toBe('done')
    expect(await rated()).toEqual(['2026/27'])
  })

  it('counts nothing, and names no season, when no change is held back', async () => {
    expect(await countHeldChanges(database.db)).toEqual({ seasons: [], total: 0 })
  })

  it('counts the held changes in all seasons and names the seasons, the newest first', async () => {
    const now = await addMatch()
    const before = await addMatch({ round: 'Achtste finale', season: '2013/14' })

    await addHeld(before, { round: 'Achtste finale', season: '2013/14' })
    await addHeld(now)
    await addHeld(now, { newValue: null })

    expect(await countHeldChanges(database.db)).toEqual({ seasons: ['2026/27', '2013/14'], total: 3 })
  })

  it('leaves out what is not a held change: a decided one, a difference with an entry and a deleted match', async () => {
    const id = await addMatch()

    await addHeld(id, { status: 'accepted' })
    await addHeld(id, { part: 'result' })
    await addHeld(null)

    expect(await countHeldChanges(database.db)).toEqual({ seasons: [], total: 0 })
    // The other kind still counts its own.
    expect((await countWaitingDifferences(database.db)).wikipedia).toEqual({ seasons: ['2026/27'], total: 1 })
  })

  it('tells the list which matches have a held change, and the form of the match its changes and pages', async () => {
    const held = await addMatch()
    const quiet = await addMatch({ opponent: 'Ajax', round: 'Speelronde 12' })
    const id = await addHeld(held)

    await addHeld(held, { status: 'rejected' })
    await database.db.insert(wikipediaPages).values([
      { kind: 'programme', readAt: t1, season: '2026/27', title: 'Eredivisie 2026/27' },
      { kind: 'cup', readAt: t1, season: '2026/27', title: 'KNVB Beker 2026/27' },
    ])

    const { rows } = await listAdminMatches(database.db, '2026/27', t1)
    const found = await findMatch(database.db, held)

    expect(rows.find((row) => row.id === held)).toMatchObject({ differs: 0, held: 1 })
    expect(rows.find((row) => row.id === quiet)).toMatchObject({ held: 0 })
    expect(found?.held).toMatchObject([{ id, matchId: held, part: null, timesSeen: 3 }])
    expect(found?.pages.map((page) => page.title)).toEqual(['Eredivisie 2026/27', 'KNVB Beker 2026/27'])
    expect((await findMatch(database.db, quiet))?.held).toEqual([])
  })

  it('finds a held change that waits, and nothing else', async () => {
    const matchId = await addMatch()
    const id = await addHeld(matchId)
    const decided = await addHeld(matchId, { status: 'rejected' })
    const difference = await addHeld(matchId, { part: 'result' })

    expect(await findHeldChange(database.db, id)).toMatchObject({ id, matchId, part: null })
    expect(await findHeldChange(database.db, decided)).toBeUndefined()
    expect(await findHeldChange(database.db, difference)).toBeUndefined()
    expect(await findHeldChange(database.db, 99_999)).toBeUndefined()
  })

  it('decides a held change in one transaction with its line in the log', async () => {
    const matchId = await addMatch()
    const id = await addHeld(matchId, { newValue: null })

    expect(await decideHeldChange(database.db, userId, id, 'keep', 'Het blijft staan', t1)).toBe('done')
    expect(await decideHeldChange(database.db, userId, id, 'take-over', 'Te laat', t1)).toBe('not-waiting')
    expect(await database.db.select().from(matches)).toHaveLength(1)
    expect(await database.db.select().from(auditLog)).toMatchObject([
      { action: 'match.keep', itemId: matchId, reason: 'Het blijft staan', userId },
    ])
  })
})

describe('the squad of a marked season after a change of the goals (#1675)', () => {
  const level = async () => (await database.db.select().from(squadCompleteness))[0]?.level

  it('drops below complete in the same save for a scorer who is not in the list, and comes back with an undo', async () => {
    const id = await addMatch({ season: '2019/20' })
    await database.db.insert(players).values({ searchTerm: 'Oyen', season: '2019/20', sourceName: 'Oyen' })
    await database.db.insert(squadCompleteMarks).values({ markedAt: t0, season: '2019/20' })

    await saveEntry(database.db, userId, id, entry({ goals: [goal({ player: 'Niet Erbij' })] }), undefined, t0)
    expect(await level()).not.toBe('compleet')

    await undoEntry(database.db, userId, id, undefined, t1)
    expect(await level()).toBe('compleet')
  })
})
