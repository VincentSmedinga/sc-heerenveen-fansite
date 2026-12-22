import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { NewMatch } from './schema.ts'
import type { TestDatabase } from './test-database.ts'

import { withClubs } from './clubs.ts'
import {
  decideConflict,
  decodePartProposal,
  describeConflict,
  encodePartProposal,
  oldSiteGoalsReason,
  resultReadings,
  takenOverAt,
} from './match-conflicts.ts'
import { encodeGoals, encodeMatch } from './match-edits.ts'
import { linkMatchToReferee } from './referees.ts'
import { adminUsers, auditLog, matchChanges, matchEdits, matches, matchGoals, referees, stadiums } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

let database: TestDatabase
let adminId: number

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
  await database.pool.query('DELETE FROM admin_users')
  await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('redactie@example.org', 'editor')")
  adminId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
})

const now = new Date('2026-11-02T10:00:00Z')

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

/** The match as Wikipedia has it: played, 3-1. */
const wikipedia = {
  afterNinetyAgainst: null,
  afterNinetyFor: null,
  attendance: null,
  dateText: null,
  extraTime: false,
  goalsAgainst: 1,
  goalsFor: 3,
  kickoffAt: scheduled.kickoffAt ?? null,
  matchDate: '2026-10-31',
  note: null,
  penaltiesAgainst: null,
  penaltiesFor: null,
  referee: null,
  stadium: null,
  status: 'played',
} as const

/**
 * A match the editors filled in as 2-1 with a goal of ours, with a waiting difference for each
 * of the result and the goals: Wikipedia says 3-1 and a goal of ours in another minute.
 */
async function difference() {
  const [values] = await withClubs(database.db, [scheduled])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()
  const id = inserted?.id ?? 0
  const [before] = await database.db.select().from(matches).where(eq(matches.id, id))

  await database.db
    .update(matches)
    .set({ goalsAgainst: 1, goalsFor: 2, resultSetAt: now, status: 'played' })
    .where(eq(matches.id, id))
  await database.db
    .insert(matchGoals)
    .values({ matchId: id, minute: 12, ours: true, ownGoal: false, penalty: false, sourceName: 'Oyen' })
  await database.db.insert(matchEdits).values({
    beforeGoals: encodeGoals([]),
    beforeMatch: encodeMatch(before!),
    editedAt: now,
    editedBy: adminId,
    goalsEdited: true,
    matchId: id,
    reason: 'Wikipedia is achter',
    resultEdited: true,
  })

  const base = {
    class: 'suspicious',
    competition: 'Eredivisie',
    firstSeenAt: now,
    lastSeenAt: now,
    matchId: id,
    reason: 'wijkt af van de invoer van de redactie',
    round: 'Speelronde 11',
    season: '2026/27',
    status: 'pending',
  } as const

  await database.db.insert(matchChanges).values([
    {
      ...base,
      changed: 'uitslag',
      newValue: 'sc Heerenveen 3–1 N.E.C.',
      oldValue: 'sc Heerenveen 2–1 N.E.C.',
      part: 'result',
      proposal: encodePartProposal('result', {
        goals: [],
        match: wikipedia,
      }),
    },
    {
      ...base,
      changed: 'doelpunten',
      newValue: '13’ Oyen',
      oldValue: '12’ Oyen',
      part: 'goals',
      proposal: encodePartProposal('goals', {
        goals: [
          {
            minute: 13,
            ours: true,
            ownGoal: false,
            penalty: false,
            player: 'Oyen',
            playerId: null,
            wikipediaPage: null,
          },
        ],
        match: wikipedia,
      }),
    },
  ])

  return id
}

const changeOf = async (part: 'facts' | 'goals' | 'result') =>
  (await database.db.select().from(matchChanges).where(eq(matchChanges.part, part)))[0]!

const takeOver = () =>
  ({ kind: 'take-over', reason: 'Wikipedia heeft gelijk', resolution: 'person', userId: adminId }) as const

describe('decideConflict', () => {
  it('takes the result over, clears its marker and keeps the rest of the entry', async () => {
    const id = await difference()
    const change = await changeOf('result')

    expect(await decideConflict(database.db, change.id, takeOver(), now)).toBe('done')

    expect((await database.db.select().from(matches).where(eq(matches.id, id)))[0]).toMatchObject({
      goalsAgainst: 1,
      goalsFor: 3,
      resultSetAt: now,
      status: 'played',
    })
    expect(await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, id))).toMatchObject([
      { minute: 12 },
    ])
    expect(await database.db.select().from(matchEdits)).toMatchObject([{ goalsEdited: true, resultEdited: false }])
    expect(await changeOf('result')).toMatchObject({ decidedAt: now, resolution: 'person', status: 'accepted' })
    expect(await changeOf('goals')).toMatchObject({ status: 'pending' })
    expect(await database.db.select().from(auditLog)).toMatchObject([
      {
        action: 'match.take-over',
        createdAt: now,
        detail: 'Uitslag: onze invoer: sc Heerenveen 2–1 N.E.C.; Wikipedia: sc Heerenveen 3–1 N.E.C.',
        itemId: id,
        reason: 'Wikipedia heeft gelijk',
        userId: adminId,
      },
    ])
  })

  it('links the match to the referee of the facts that are taken over (#2240)', async () => {
    const id = await difference()

    await database.db.update(matches).set({ referee: 'Jan Voorbeeld' }).where(eq(matches.id, id))
    await linkMatchToReferee(database.db, id)

    const before = (await database.db.select().from(matches).where(eq(matches.id, id)))[0]!

    await database.db.update(matchEdits).set({ factsEdited: true }).where(eq(matchEdits.matchId, id))
    await database.db
      .update(matchChanges)
      .set({
        changed: 'gegevens',
        part: 'facts',
        proposal: encodePartProposal('facts', { goals: [], match: { ...wikipedia, referee: 'Piet Maquette' } }),
      })
      .where(eq(matchChanges.id, (await changeOf('result')).id))

    expect(await decideConflict(database.db, (await changeOf('facts')).id, takeOver(), now)).toBe('done')

    const after = (await database.db.select().from(matches).where(eq(matches.id, id)))[0]!

    expect(after.referee).toBe('Piet Maquette')
    expect(after.refereeId).not.toBe(before.refereeId)
    expect(await database.db.select().from(referees).where(eq(referees.id, after.refereeId!))).toMatchObject([
      { familyName: 'Maquette' },
    ])
  })

  it('keeps the stadium of a match without a stadium text when a part is taken over', async () => {
    const id = await difference()
    const [{ insertId: stadiumId }] = await database.db.insert(stadiums).values({})

    await database.db.update(matches).set({ stadiumId }).where(eq(matches.id, id))
    await decideConflict(database.db, (await changeOf('result')).id, takeOver(), now)

    expect((await database.db.select().from(matches).where(eq(matches.id, id)))[0]?.stadiumId).toBe(stadiumId)
  })

  it('empties a score at half-time that does not fit the result Wikipedia gives', async () => {
    const id = await difference()
    const change = await changeOf('result')

    await database.pool.query(
      "UPDATE matches SET half_time_for = 2, half_time_against = 0, half_time_source = 'redactie' WHERE id = ?",
      [id],
    )
    await database.db
      .update(matchChanges)
      .set({ proposal: encodePartProposal('result', { goals: [], match: { ...wikipedia, goalsFor: 1 } }) })
      .where(eq(matchChanges.id, change.id))

    expect(await decideConflict(database.db, change.id, takeOver(), now)).toBe('done')
    expect((await database.db.select().from(matches).where(eq(matches.id, id)))[0]).toMatchObject({
      goalsFor: 1,
      halfTimeAgainst: null,
      halfTimeFor: null,
      halfTimeSource: null,
    })
  })

  it('takes the goals over and removes the row of the entry when no part is left', async () => {
    const id = await difference()

    await decideConflict(database.db, (await changeOf('result')).id, takeOver(), now)
    await decideConflict(database.db, (await changeOf('goals')).id, takeOver(), now)

    expect(await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, id))).toMatchObject([
      { minute: 13 },
    ])
    expect(await database.db.select().from(matchEdits)).toEqual([])
  })

  it('keeps the entry and writes it down', async () => {
    const id = await difference()
    const change = await changeOf('goals')

    expect(
      await decideConflict(
        database.db,
        change.id,
        { ...takeOver(), kind: 'keep', reason: 'Wij hebben het gezien' },
        now,
      ),
    ).toBe('done')

    expect(await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, id))).toMatchObject([
      { minute: 12 },
    ])
    expect(await database.db.select().from(matchEdits)).toMatchObject([{ goalsEdited: true, resultEdited: true }])
    expect(await changeOf('goals')).toMatchObject({ resolution: 'person', status: 'rejected' })
    expect(await database.db.select().from(auditLog)).toMatchObject([
      { action: 'match.keep', itemId: id, reason: 'Wij hebben het gezien', userId: adminId },
    ])
  })

  it('decides a difference once, and leaves a match that is gone alone', async () => {
    const id = await difference()
    const change = await changeOf('result')

    expect(await decideConflict(database.db, change.id, takeOver(), now)).toBe('done')
    expect(await decideConflict(database.db, change.id, { ...takeOver(), kind: 'keep' }, now)).toBe('not-waiting')
    expect(await decideConflict(database.db, 99_999, takeOver(), now)).toBe('not-waiting')
    expect(await database.db.select().from(auditLog)).toHaveLength(1)

    await database.db.delete(matches).where(eq(matches.id, id))

    expect(await decideConflict(database.db, (await changeOf('goals')).id, takeOver(), now)).toBe('gone')
  })

  it('does not take over a change that has no proposal', async () => {
    await difference()

    const change = await changeOf('result')

    await database.db.update(matchChanges).set({ proposal: 'geen json' }).where(eq(matchChanges.id, change.id))

    expect(await decideConflict(database.db, change.id, takeOver(), now)).toBe('no-proposal')
    expect(await changeOf('result')).toMatchObject({ status: 'pending' })
    expect(await database.db.select().from(auditLog)).toEqual([])
  })
})

describe('the proposal of a part', () => {
  it('goes through JSON and back, for each part', () => {
    for (const part of ['kickoff', 'result', 'goals'] as const) {
      expect(decodePartProposal(encodePartProposal(part, { goals: [], match: wikipedia }))).toMatchObject({ part })
    }

    expect(decodePartProposal(null)).toBeUndefined()
    expect(decodePartProposal('{"part":"result"}')).toBeUndefined()
    expect(decodePartProposal('niet json')).toBeUndefined()
  })
})

describe('the line for the log', () => {
  const values = { newValue: '10’ Jan Janssen', oldValue: 'geen doelpunten', part: 'goals' as const }

  it('names the entry and Wikipedia for a difference', () => {
    expect(describeConflict({ ...values, reason: 'wijkt af van de invoer van de redactie' })).toBe(
      'Doelpunten: onze invoer: geen doelpunten; Wikipedia: 10’ Jan Janssen',
    )
  })

  it('names the database and the files for the kept goals of the old fansite', () => {
    expect(describeConflict({ ...values, reason: oldSiteGoalsReason })).toBe(
      'Doelpunten van de sc Heerenveen Fansite: in de database: geen doelpunten; in de bestanden: 10’ Jan Janssen',
    )
  })
})

describe('the moment the importer takes a change over (issue 1025)', () => {
  const seen = (firstSeenAt: string, season = '2026/27') => ({ firstSeenAt: new Date(firstSeenAt), season })

  it('is seven days after the change was first seen, in the season that is on', () => {
    const at = new Date('2026-11-09T10:00:00Z')

    expect(takenOverAt(seen('2026-11-02T10:00:00Z'), new Date('2026-11-03T10:00:00Z'))).toEqual(at)
    expect(takenOverAt(seen('2026-11-02T10:00:00Z'), new Date('2026-12-01T10:00:00Z'))).toEqual(at)
    // The last moment of the season, 30 June.
    expect(takenOverAt(seen('2027-06-23T23:59:59Z'), new Date('2027-06-24T10:00:00Z'))).toEqual(
      new Date('2027-06-30T23:59:59Z'),
    )
  })

  it('is never in a season that is over, which starts on 1 July', () => {
    expect(takenOverAt(seen('2026-11-02T10:00:00Z', '2025/26'), new Date('2026-11-03T10:00:00Z'))).toBeUndefined()
    expect(takenOverAt(seen('2026-11-02T10:00:00Z', '1999/00'), new Date('2026-11-03T10:00:00Z'))).toBeUndefined()
    // It waited in the season, and the season ended.
    expect(takenOverAt(seen('2027-06-01T10:00:00Z'), new Date('2027-07-01T00:00:00Z'))).toBeUndefined()
    // The seven days end on 1 July, so they end in the next season.
    expect(takenOverAt(seen('2027-06-24T00:00:00Z'), new Date('2027-06-25T10:00:00Z'))).toBeUndefined()
  })
})

describe('resultReadings', () => {
  const proposal = (penaltiesFor: null | number, penaltiesAgainst: null | number) =>
    JSON.stringify({
      afterNinetyAgainst: null,
      afterNinetyFor: null,
      extraTime: true,
      goalsAgainst: 1,
      goalsFor: 1,
      part: 'result',
      penaltiesAgainst,
      penaltiesFor,
      status: 'played',
    })
  const away = (shootOut: string) => `N.E.C. 1–1 sc Heerenveen (strafschoppen ${shootOut})`
  const row = (oldValue: string, newValue: string, text: string) =>
    ({ newValue, oldValue, part: 'result', proposal: text }) as const

  it('turns a row of an away match that has our figures first, and only that one', () => {
    expect(resultReadings(row(away('2–4'), away('5–3'), proposal(5, 3)))).toEqual([
      { newValue: away('3–5'), oldValue: away('4–2') },
    ])
    expect(resultReadings(row(away('4–2'), away('3–5'), proposal(5, 3)))).toEqual([
      { newValue: away('3–5'), oldValue: away('4–2') },
    ])
  })

  it('turns the away line of a match that the second source puts at home', () => {
    const old = away('4–2')
    const home = 'sc Heerenveen 1–1 N.E.C. (strafschoppen 4–2)'

    expect(resultReadings(row(old, home, proposal(4, 2)))).toEqual([
      { newValue: home, oldValue: old },
      { newValue: home, oldValue: away('2–4') },
    ])
  })

  it('gives both readings when the proposal cannot tell, and one for a home match', () => {
    expect(resultReadings(row(away('4–2'), 'N.E.C. 2–1 sc Heerenveen', proposal(null, null)))).toEqual([
      { newValue: 'N.E.C. 2–1 sc Heerenveen', oldValue: away('4–2') },
      { newValue: 'N.E.C. 2–1 sc Heerenveen', oldValue: away('2–4') },
    ])

    const home = 'sc Heerenveen 1–1 N.E.C. (strafschoppen 4–2)'

    expect(resultReadings(row(home, home, proposal(4, 2)))).toEqual([{ newValue: home, oldValue: home }])
  })
})
