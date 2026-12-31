// What the centenary book decides and what stays (`centenary-book-merge.ts`), on made-up
// matches: everything of a stored match that the book doesn't give, over runs of the step.
import type { TestDatabase } from '@fansite/db/test-database'

import {
  adminUsers,
  clubs,
  matchAppearances,
  matchCards,
  matchChanges,
  matchEdits,
  matches,
  matchGoals,
  matchIncidents,
  matchPenaltyMisses,
  matchQuotes,
  matchRecords,
  matchReports,
  matchShootoutKicks,
  matchSubstitutions,
  matchUnrecordedCards,
  type NewMatch,
  oldSiteRecordSource,
  persons,
  playerRatings,
  players,
  supporters,
  supporterStories,
  wikipediaRecordSource,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { CentenaryBookMatch } from './centenary-book-file.ts'

import { notInTheBook } from './centenary-book-list.ts'
import { readMatchStates } from './centenary-book-originals.ts'
import { importCentenaryBook } from './centenary-book.ts'
import { madeUpMatch, madeUpPlayers } from './test-centenary-book.ts'

let database: TestDatabase
let adminId = 0
let clubId = 0

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  for (const table of ['match_changes', 'match_edits', 'matches', 'players', 'persons', 'clubs', 'referees']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
  await database.pool.query('DELETE FROM admin_users')
  await database.pool.query('DELETE FROM supporters')
  await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('redactie@example.org', 'editor')")
  adminId = (await database.db.select().from(adminUsers))[0]!.id
  await database.db.insert(clubs).values({ name: 'Hoofdstad FC', slug: 'hoofdstad-fc' })
  clubId = (await database.db.select().from(clubs))[0]!.id
  await database.db.insert(players).values(
    madeUpPlayers.map((name) => ({
      searchTerm: name,
      season: '1990/91',
      source: 'statistieken' as const,
      sourceName: name,
    })),
  )
})

const goal = (player: string, minute: null | number, more: Partial<CentenaryBookMatch['goals'][number]> = {}) => ({
  minute,
  ours: true,
  ownGoal: false,
  penalty: false,
  player,
  ...more,
})

/**
 * The match as the book has it: it gives no minute for the goal against us and no
 * spectators.
 */
const bookMatch = (changes: Partial<CentenaryBookMatch> = {}) =>
  madeUpMatch({
    attendance: null,
    cards: [
      { kind: 'geel', player: 'Bauke Back' },
      { kind: 'rood', player: 'Cor Centrum' },
    ],
    goals: [goal('Klaas Punt', 12), goal('Gast Scorer', null, { ours: false }), goal('Meindert Wissel', 90)],
    result: { against: 1, extraTime: false, for: 2, penalties: null },
    substitutions: [{ in: 'Meindert Wissel', minute: null, out: 'Lolke Vleugel' }],
    ...changes,
  })

const run = (match: CentenaryBookMatch, options: { list?: boolean } = {}) =>
  importCentenaryBook(database.db, [{ matches: [match], season: '1990/91', version: 1 }], options)

type Stored = { match?: Partial<NewMatch>; record?: { savedBy?: boolean; source?: string } }

/** A stored match with everything the book doesn't give. Returns its id. */
async function storedMatch({ match = {}, record = {} }: Stored = {}): Promise<number> {
  const [{ insertId: id }] = await database.db.insert(matches).values({
    attendance: 999,
    clubId,
    competition: 'Eredivisie',
    dataSource: 'oude-fansite',
    goalsAgainst: 1,
    goalsFor: 2,
    halfTimeAgainst: 1,
    halfTimeFor: 1,
    halfTimeSource: 'oude-fansite',
    home: true,
    kickoffAt: new Date('1990-09-04T12:30:00Z'),
    matchDate: '1990-09-04',
    note: 'Het regende',
    opponent: 'Hoofdstad FC',
    referee: 'J. de Fluiter',
    round: 'Wedstrijd 1',
    season: '1990/91',
    stadium: 'Sportpark Verzonnen',
    status: 'played',
    ...match,
  })

  await database.db.insert(matchRecords).values({
    formationOpponent: '4-4-2',
    formationOurs: '4-3-3',
    matchId: id,
    savedBy: record.savedBy ? adminId : null,
    source: record.source ?? oldSiteRecordSource,
    status: 'bezig',
  })

  const playerIds = new Map((await database.db.select().from(players)).map((row) => [row.sourceName, row.id]))
  const add = async (ours: boolean, name: string, place: number, more = {}) => {
    const [{ insertId }] = await database.db.insert(matchAppearances).values({
      matchId: id,
      ours,
      place,
      playerId: ours ? playerIds.get(name)! : null,
      sourceName: name,
      starter: true,
      ...more,
    })

    return insertId
  }
  const ids = new Map<string, number>()

  for (const [index, name] of madeUpPlayers.slice(0, 11).entries()) {
    ids.set(name, await add(true, name, index + 1, { captain: index === 0, shirtNumber: index + 1 }))
  }
  ids.set('Meindert Wissel', await add(true, 'Meindert Wissel', 12, { shirtNumber: 14, starter: false }))
  ids.set('Nanne Reserve', await add(true, 'Nanne Reserve', 13, { shirtNumber: 16, starter: false }))
  ids.set('Gast Veld', await add(false, 'Gast Veld', 1, { shirtNumber: 1 }))
  ids.set('Gast Invaller', await add(false, 'Gast Invaller', 2, { starter: false }))

  const of = (name: string) => ids.get(name)!

  await database.db.insert(matchSubstitutions).values([
    {
      appearanceInId: of('Meindert Wissel'),
      appearanceOutId: of('Lolke Vleugel'),
      matchId: id,
      minute: 61,
      ours: true,
    },
    { appearanceInId: of('Gast Invaller'), appearanceOutId: of('Gast Veld'), matchId: id, minute: 70, ours: false },
  ])
  await database.db.insert(matchCards).values([
    { appearanceId: of('Bauke Back'), kind: 'geel', matchId: id, minute: 30, ours: true },
    { appearanceId: of('Gast Veld'), kind: 'geel', matchId: id, minute: 20, ours: false },
  ])
  await database.db.insert(matchIncidents).values([
    { appearanceId: of('Klaas Punt'), kind: 'strafschop-gemist', matchId: id, minute: 50, ours: true },
    { appearanceId: of('Gast Veld'), kind: 'strafschop-gestopt', matchId: id, minute: 55, ours: false },
  ])

  const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Gast Scorer' })

  await database.db.insert(matchGoals).values([
    {
      appearanceId: of('Klaas Punt'),
      assistAppearanceId: of('Jan Spits'),
      matchId: id,
      minute: 12,
      ours: true,
      sourceName: 'Klaas Punt',
    },
    { matchId: id, minute: 40, ours: false, personId, sourceName: 'Gast Scorer', wikipediaPage: 'Gast Scorer' },
    {
      appearanceId: of('Meindert Wissel'),
      matchId: id,
      minute: 90,
      noAssist: true,
      ours: true,
      sourceName: 'Meindert Wissel',
      stoppageMinutes: 4,
    },
  ])

  return id
}

const state = async (id: number) => (await readMatchStates(database.db, [id])).get(id)!

/** The record of a match by name, so a test can read it. */
async function recordOf(id: number) {
  const found = await state(id)
  const name = (appearance: null | number) => found.appearances.find((one) => one.id === appearance)?.sourceName ?? null

  return {
    appearances: found.appearances
      .toSorted((a, b) => Number(b.ours) - Number(a.ours) || a.place - b.place)
      .map((one) => [one.sourceName, one.shirtNumber, one.captain]),
    cards: found.cards.map((card) => [name(card.appearanceId), card.kind, card.minute]),
    goals: found.goals.map((one) => [
      one.sourceName,
      one.minute,
      one.stoppageMinutes,
      name(one.assistAppearanceId),
      one.noAssist,
    ]),
    incidents: found.incidents.map((one) => [name(one.appearanceId), one.minute]),
    substitutions: found.substitutions.map((one) => [name(one.appearanceInId), name(one.appearanceOutId), one.minute]),
  }
}

/** Everything of a match that a run could write. */
const everything = async (id: number) => ({
  changes: await database.db.select().from(matchChanges).orderBy(asc(matchChanges.id)),
  state: await state(id),
})

describe('what the centenary book decides', () => {
  it.each([
    ['of the archive', { match: {} }],
    ['of Wikipedia', { match: { dataSource: 'wikipedia' as const }, record: { source: wikipediaRecordSource } }],
    [
      'of the editors',
      { match: { dataSource: 'redactie' as const, sourceLine: 'Verzonnen krant' }, record: { savedBy: true } },
    ],
  ])('decides what the book gives of a match %s, and keeps the rest', async (_name, stored: Stored) => {
    const id = await storedMatch(stored)

    expect(await run(bookMatch())).toMatchObject({ changed: 1, created: 0, skipped: 0 })
    expect((await state(id)).match).toMatchObject({
      // The book has no spectators, so ours stay, and our spelling of the referee.
      attendance: 999,
      dataSource: 'jubileumboek',
      halfTimeFor: 1,
      kickoffAt: new Date('1990-09-04T12:30:00Z'),
      note: 'Het regende',
      referee: 'J. de Fluiter',
      stadium: 'Sportpark Verzonnen',
    })

    const record = await recordOf(id)

    expect(record.appearances).toEqual([
      ['Ane Keeper', 1, true],
      ...record.appearances.slice(1, 11),
      ['Meindert Wissel', 14, false],
      ['Nanne Reserve', 16, false],
      ['Gast Veld', 1, false],
      ['Gast Invaller', null, false],
    ])
    expect(record.substitutions).toEqual([
      ['Meindert Wissel', 'Lolke Vleugel', 61],
      ['Gast Invaller', 'Gast Veld', 70],
    ])
    expect(record.cards).toEqual([
      ['Bauke Back', 'geel', 30],
      ['Cor Centrum', 'rood', null],
      ['Gast Veld', 'geel', 20],
    ])
    expect(record.incidents).toEqual([
      ['Klaas Punt', 50],
      ['Gast Veld', 55],
    ])
    expect(record.goals).toEqual([
      ['Klaas Punt', 12, null, 'Jan Spits', false],
      ['Gast Scorer', 40, null, null, false],
      // The book says 90, ours says 90+4.
      ['Meindert Wissel', 90, 4, null, true],
    ])

    const found = await state(id)

    expect(found.goals[1]).toMatchObject({ personId: expect.any(Number), wikipediaPage: 'Gast Scorer' })
    expect(found.record).toMatchObject({
      formationOpponent: '4-4-2',
      formationOurs: '4-4-2',
      savedBy: null,
    })
  })

  it('has no line for the added time that stays', async () => {
    await storedMatch()

    const report = await run(bookMatch(), { list: true })

    expect(report.files![0]!.content).not.toContain('Meindert Wissel 90')
  })

  it('changes nothing in a second run', async () => {
    const id = await storedMatch()

    await run(bookMatch())

    const before = await everything(id)

    expect(await run(bookMatch())).toMatchObject({ changed: 0, unchanged: 1 })
    expect(await everything(id)).toEqual(before)
  })

  it('decides the date, the result and the referee, and drops what no longer fits them', async () => {
    const id = await storedMatch()

    await run(
      bookMatch({
        date: '1990-09-05',
        goals: [goal('Klaas Punt', 70)],
        referee: 'Ander Fluit',
        result: { against: 0, extraTime: false, for: 1, penalties: null },
      }),
    )

    expect((await state(id)).match).toMatchObject({
      goalsAgainst: 0,
      goalsFor: 1,
      // The half-time score of 1-1 doesn't agree with the goals any more.
      halfTimeFor: null,
      kickoffAt: null,
      matchDate: '1990-09-05',
      referee: 'Ander Fluit',
    })
  })

  it('gives back the kick-off when a correction of the file puts the date back', async () => {
    const id = await storedMatch()

    await run(bookMatch({ date: '1990-09-05' }))
    await run(bookMatch())

    expect((await state(id)).match.kickoffAt).toEqual(new Date('1990-09-04T12:30:00Z'))
  })

  it('takes out what no longer fits, and gives it back after a correction', async () => {
    const id = await storedMatch()
    const without = bookMatch()

    without.lineup.midfielders = without.lineup.midfielders.map((name) =>
      name === 'Jan Spits' ? 'Nanne Reserve' : name,
    )

    const first = await run(without, { list: true })

    expect((await recordOf(id)).goals[0]).toEqual(['Klaas Punt', 12, null, null, false])
    expect(first.files![0]!.content).toContain(';Klaas Punt 12’ (assist Jan Spits);Klaas Punt 12’;')

    await run(bookMatch())

    const record = await recordOf(id)

    expect(record.goals[0]).toEqual(['Klaas Punt', 12, null, 'Jan Spits', false])
    expect(record.appearances).toContainEqual(['Jan Spits', 9, false])
    expect(record.appearances).toContainEqual(['Nanne Reserve', 16, false])
  })

  it('leaves empty what an editor emptied since, also when the file changes elsewhere', async () => {
    const id = await storedMatch()

    await run(bookMatch())
    await database.db.update(matchGoals).set({ assistAppearanceId: null }).where(eq(matchGoals.matchId, id))
    await database.db
      .update(matchAppearances)
      .set({ shirtNumber: null })
      .where(eq(matchAppearances.sourceName, 'Bauke Back'))

    await run(bookMatch())
    await run(bookMatch({ goals: [goal('Klaas Punt', 13), ...bookMatch().goals.slice(1)] }))

    const record = await recordOf(id)

    expect(record.goals[0]).toEqual(['Klaas Punt', 13, null, null, false])
    expect(record.appearances).toContainEqual(['Bauke Back', null, false])
  })

  it('takes back a missed penalty of a player whom a correction puts back', async () => {
    const id = await storedMatch()
    const without = bookMatch({ goals: [goal('Jan Spits', 12), ...bookMatch().goals.slice(1)] })

    without.lineup.forwards = ['Nanne Reserve', 'Lolke Vleugel']
    await run(without)
    expect((await recordOf(id)).incidents).toEqual([['Gast Veld', 55]])

    await run(bookMatch())

    expect((await recordOf(id)).incidents).toContainEqual(['Klaas Punt', 50])
  })

  it('keeps a kick of a shoot-out', async () => {
    const id = await storedMatch({ match: { competition: 'KNVB Beker', round: 'Finale' } })
    const [keeper] = await database.db.select().from(matchAppearances).where(eq(matchAppearances.matchId, id))

    await database.db
      .insert(matchShootoutKicks)
      .values({ appearanceId: keeper!.id, matchId: id, ours: true, outcome: 'raak', round: 1 })
    await run(
      bookMatch({
        competition: 'KNVB Beker',
        goals: [],
        result: { against: 0, extraTime: true, for: 0, penalties: { against: 0, for: 1 } },
        round: 'Finale',
      }),
    )

    expect((await state(id)).shootoutKicks).toMatchObject([{ ours: true, outcome: 'raak', round: 1 }])
  })

  it('replaces what the editors entered where the book has a value, and says so', async () => {
    const id = await storedMatch()

    await database.db.insert(matchEdits).values({
      beforeGoals: '[]',
      beforeMatch: '{}',
      editedAt: new Date('2026-01-01T10:00:00Z'),
      editedBy: adminId,
      factsEdited: true,
      goalsEdited: true,
      kickoffEdited: true,
      matchId: id,
      resultEdited: true,
    })

    const report = await run(
      bookMatch({
        date: '1990-09-05',
        goals: [goal('Jan Spits', 10)],
        referee: 'Ander Fluit',
        result: { against: 0, extraTime: false, for: 1, penalties: null },
      }),
      { list: true },
    )
    const { content } = report.files![0]!
    const found = await state(id)

    expect(found.edit).toBeNull()
    expect(found.match).toMatchObject({ note: 'Het regende', stadium: 'Sportpark Verzonnen' })
    expect(content).toContain(';datum;1990-09-04;1990-09-05;ja')
    expect(content).toContain(';uitslag;2–1;1–0;ja')
    expect(content).toContain(';scheidsrechter;J. de Fluiter;Ander Fluit;ja')
    expect(content).toContain(`;doelpunt;Gast Scorer 40’ (tegenstander);${notInTheBook};ja`)
  })

  it('keeps a mark made since while something of the editors stays in that part', async () => {
    const id = await storedMatch()

    await run(bookMatch())

    const mark = async (before: Record<string, unknown>, part: 'factsEdited' | 'resultEdited') => {
      await database.db.delete(matchEdits)
      await database.db.insert(matchEdits).values({
        beforeGoals: '[]',
        beforeMatch: JSON.stringify(before),
        editedAt: new Date('2026-01-01T10:00:00Z'),
        editedBy: adminId,
        matchId: id,
        [part]: true,
      })
    }

    // The note stays, so the mark of the facts does too.
    await mark({ note: null, referee: 'Iemand' }, 'factsEdited')
    await database.db.update(matches).set({ referee: 'Eigen Invoer' }).where(eq(matches.id, id))
    await run(bookMatch())
    expect((await state(id)).edit).toMatchObject({ factsEdited: true })

    // The book replaces everything the editors entered of the result.
    await mark({ goalsFor: 2 }, 'resultEdited')
    await database.db.update(matches).set({ goalsFor: 5 }).where(eq(matches.id, id))
    await run(bookMatch())
    expect((await state(id)).edit).toBeNull()
  })

  it('sets back what an editor changed of the book, and keeps the assist they added', async () => {
    const id = await storedMatch()

    await run(bookMatch())
    // What a save in Beheer writes: another referee and minute, and an assist on a goal that
    // had none.
    const [assistant] = await database.db
      .select()
      .from(matchAppearances)
      .where(eq(matchAppearances.sourceName, 'Bauke Back'))

    await database.db.update(matches).set({ referee: 'Eigen Invoer' }).where(eq(matches.id, id))
    await database.db
      .update(matchGoals)
      .set({ assistAppearanceId: assistant!.id, minute: 89, noAssist: false })
      .where(eq(matchGoals.sourceName, 'Meindert Wissel'))
    await database.db.update(matchRecords).set({ savedBy: adminId }).where(eq(matchRecords.matchId, id))

    await run(bookMatch({ referee: 'J. de Fluiter' }))

    expect((await state(id)).match.referee).toBe('J. de Fluiter')
    expect((await recordOf(id)).goals).toContainEqual(['Meindert Wissel', 90, 4, 'Bauke Back', false])
  })

  it('keeps who saved a record since the first import', async () => {
    const id = await storedMatch()

    await run(bookMatch())
    await database.db
      .update(matchRecords)
      .set({ savedAt: new Date('2026-02-02T10:00:00Z'), savedBy: adminId })
      .where(eq(matchRecords.matchId, id))
    await run(bookMatch({ goals: [goal('Klaas Punt', 14), ...bookMatch().goals.slice(1)] }))

    expect((await state(id)).record).toMatchObject({ savedAt: new Date('2026-02-02T10:00:00Z'), savedBy: adminId })
  })

  it('lets a proposal that waits lapse, without deleting it', async () => {
    const id = await storedMatch({ match: { dataSource: 'wikipedia' } })

    await database.db.insert(matchChanges).values({
      changed: 'referee',
      class: 'improvement',
      competition: 'Eredivisie',
      firstSeenAt: new Date(),
      lastSeenAt: new Date(),
      matchId: id,
      oldValue: 'a',
      reason: 'verzonnen',
      round: 'Wedstrijd 1',
      season: '1990/91',
      status: 'pending',
    })
    await run(bookMatch())

    expect(await database.db.select().from(matchChanges)).toMatchObject([
      { decidedAt: expect.any(Date), resolution: 'replaced', status: 'rejected' },
    ])
  })

  it('takes a minute and a missed penalty from beside a match without a line-up, and leaves the rows', async () => {
    const id = await storedMatch()

    await database.db.delete(matchRecords)

    const now = new Date()

    await database.db.insert(matchUnrecordedCards).values({
      createdAt: now,
      kind: 'rood',
      matchId: id,
      minute: 77,
      name: 'Cor Centrum',
      ours: true,
    })
    await database.db.insert(matchPenaltyMisses).values({
      createdAt: now,
      matchId: id,
      minute: 33,
      name: 'Spits',
      ours: true,
      reason: 'gepakt',
    })
    await run(bookMatch())

    const record = await recordOf(id)

    expect(record.cards).toContainEqual(['Cor Centrum', 'rood', 77])
    expect((await state(id)).incidents).toMatchObject([{ kind: 'strafschop-gestopt', minute: 33 }])
    expect(await database.db.select().from(matchUnrecordedCards)).toHaveLength(1)
    expect(await database.db.select().from(matchPenaltyMisses)).toHaveLength(1)
  })

  it('moves the fan grades of a player to his new row', async () => {
    const id = await storedMatch()
    const before = (await state(id)).appearances.find((one) => one.sourceName === 'Klaas Punt')!

    await database.db.insert(playerRatings).values({ appearanceId: before.id, grade: 7.5 })
    await run(bookMatch())

    const found = await state(id)

    expect(found.ratings).toMatchObject([
      { appearanceId: found.appearances.find((one) => one.sourceName === 'Klaas Punt')!.id, grade: 7.5 },
    ])
  })

  it('keeps the neutral ground, the forum link, a quote, a story and a written report', async () => {
    const id = await storedMatch({ match: { forumThread: 'https://forum.example.org/1', neutral: true } })
    const now = new Date('2026-01-01T10:00:00Z')

    await database.db
      .insert(matchQuotes)
      .values({ addedAt: now, matchId: id, screenName: 'Verzonnen', text: 'Mooi', url: 'https://forum.example.org/2' })
    await database.db.insert(matchReports).values({ matchId: id, summary: 'Een verzonnen verslag' })

    const [{ insertId: supporterId }] = await database.db
      .insert(supporters)
      .values({ email: 'fan@example.org', screenName: 'Verzonnen', screenNameKey: 'verzonnen' })

    await database.db
      .insert(supporterStories)
      .values({ matchId: id, submittedAt: now, supporterId, text: 'Een verzonnen verhaal' })

    const beside = async () => [
      await database.db.select().from(matchQuotes),
      await database.db.select().from(matchReports),
      await database.db.select().from(supporterStories),
    ]
    const before = await beside()

    await run(bookMatch())

    expect((await state(id)).match).toMatchObject({ forumThread: 'https://forum.example.org/1', neutral: true })
    expect(await beside()).toEqual(before)
  })

  it('keeps the minute of a first yellow card beside a yellow-red one', async () => {
    const id = await storedMatch()

    await run(bookMatch({ cards: [{ kind: 'geel-rood', player: 'Bauke Back' }] }))

    expect((await recordOf(id)).cards.filter(([name]) => name === 'Bauke Back')).toEqual([
      ['Bauke Back', 'geel', 30],
      ['Bauke Back', 'geel-rood', null],
    ])
  })

  it('leaves a number and the band where an editor moved them', async () => {
    const id = await storedMatch()

    await run(bookMatch())

    const set = (name: string, values: { captain?: boolean; shirtNumber?: null | number }) =>
      database.db.update(matchAppearances).set(values).where(eq(matchAppearances.sourceName, name))

    await set('Ane Keeper', { captain: false, shirtNumber: null })
    await set('Bauke Back', { captain: true, shirtNumber: 1 })

    expect(await run(bookMatch())).toMatchObject({ changed: 0, unchanged: 1 })
    const { appearances } = await recordOf(id)

    expect(appearances).toContainEqual(['Ane Keeper', null, false])
    expect(appearances).toContainEqual(['Bauke Back', 1, true])
  })

  it('tells two opponents with the same name apart', async () => {
    const id = await storedMatch()

    await database.db
      .update(matchAppearances)
      .set({ sourceName: 'Gast Veld' })
      .where(eq(matchAppearances.sourceName, 'Gast Invaller'))

    await run(bookMatch())

    const found = await state(id)
    const [starter, substitute] = found.appearances.filter((one) => !one.ours).toSorted((a, b) => a.place - b.place)

    expect(found.substitutions.find((one) => !one.ours)).toMatchObject({
      appearanceInId: substitute!.id,
      appearanceOutId: starter!.id,
    })
    expect(found.cards.find((one) => !one.ours)).toMatchObject({ appearanceId: starter!.id })
    expect(await run(bookMatch())).toMatchObject({ changed: 0 })
  })

  it('takes out an assist and a missed penalty of a player who was off the pitch', async () => {
    const id = await storedMatch()
    const changed = bookMatch({ goals: [goal('Klaas Punt', 70), ...bookMatch().goals.slice(1)] })
    const without = bookMatch({ substitutions: [{ in: 'Meindert Wissel', minute: 40, out: 'Jan Spits' }] })

    await run({ ...changed, substitutions: without.substitutions })
    expect((await recordOf(id)).goals[0]).toEqual(['Klaas Punt', 70, null, null, false])

    await run(bookMatch({ substitutions: [{ in: 'Meindert Wissel', minute: null, out: 'Klaas Punt' }] }))
    expect((await recordOf(id)).incidents).toContainEqual(['Klaas Punt', 50])

    await run(
      bookMatch({
        goals: [goal('Jan Spits', 12), ...bookMatch().goals.slice(1)],
        substitutions: [{ in: 'Meindert Wissel', minute: 45, out: 'Klaas Punt' }],
      }),
    )
    expect((await recordOf(id)).incidents).toEqual([['Gast Veld', 55]])
  })

  it('gives back the assist of a goal that the file wrongly had as a penalty', async () => {
    const id = await storedMatch()

    await run(bookMatch({ goals: [goal('Klaas Punt', 12, { penalty: true }), ...bookMatch().goals.slice(1)] }))
    expect((await recordOf(id)).goals[0]).toEqual(['Klaas Punt', 12, null, null, false])

    await run(bookMatch())

    expect((await recordOf(id)).goals[0]).toEqual(['Klaas Punt', 12, null, 'Jan Spits', false])
  })

  it('gives back the added time of a substitution after a corrected minute', async () => {
    const id = await storedMatch()

    await database.db
      .update(matchSubstitutions)
      .set({ minute: 90, stoppageMinutes: 2 })
      .where(eq(matchSubstitutions.ours, true))

    const at = (minute: number) =>
      bookMatch({ substitutions: [{ in: 'Meindert Wissel', minute, out: 'Lolke Vleugel' }] })

    await run(at(80))
    await run(at(90))

    expect((await state(id)).substitutions.find((one) => one.ours)).toMatchObject({ minute: 90, stoppageMinutes: 2 })
  })

  it('gives back the fan grades of a player whom a correction puts back', async () => {
    const id = await storedMatch()
    const before = (await state(id)).appearances.find((one) => one.sourceName === 'Jan Spits')!
    const without = bookMatch()

    without.lineup.midfielders = without.lineup.midfielders.map((name) =>
      name === 'Jan Spits' ? 'Nanne Reserve' : name,
    )
    await database.db.insert(playerRatings).values({ appearanceId: before.id, grade: 6 })
    await run(without)
    expect((await state(id)).ratings).toEqual([])

    await run(bookMatch())

    expect((await state(id)).ratings).toMatchObject([{ grade: 6 }])
  })

  it('keeps the assist of a goal whose scorer we spell another way', async () => {
    const id = await storedMatch()
    const scorer = (await database.db.select().from(players)).find((row) => row.sourceName === 'Klaas Punt')!

    await database.db
      .update(matchGoals)
      .set({ playerId: scorer.id, sourceName: 'Klaasje P.' })
      .where(eq(matchGoals.sourceName, 'Klaas Punt'))
    await run(bookMatch())

    expect((await recordOf(id)).goals[0]).toEqual(['Klaasje P.', 12, null, 'Jan Spits', false])
  })

  it('leaves out a missed penalty from beside the match that an editor took out', async () => {
    const id = await storedMatch()

    await database.db.delete(matchRecords)
    await database.db
      .insert(matchPenaltyMisses)
      .values({ createdAt: new Date(), matchId: id, minute: 33, name: 'Spits', ours: true, reason: 'gepakt' })
    await run(bookMatch())
    expect((await state(id)).incidents).toHaveLength(1)

    await database.db.delete(matchIncidents).where(eq(matchIncidents.matchId, id))

    expect(await run(bookMatch())).toMatchObject({ changed: 0 })
    expect((await state(id)).incidents).toEqual([])
  })

  it('gives a stored shirt number to one player only, when a second name fits it too', async () => {
    const id = await storedMatch()

    await database.db
      .insert(players)
      .values({ searchTerm: 'K. Punt', season: '1990/91', source: 'statistieken', sourceName: 'K. Punt' })
    await run(
      bookMatch({
        lineup: { ...madeUpMatch().lineup, forwards: ['Klaas Punt', 'K. Punt'] },
        substitutions: [],
      }),
    )

    const numbers = (await recordOf(id)).appearances
      .filter(([name]) => name === 'Klaas Punt' || name === 'K. Punt')
      .map(([, shirtNumber]) => shirtNumber)

    expect(numbers).toEqual([10, null])
  })

  it.each([
    ['the same minute and surname', 'Piet Veld', 40, 'Gast Veld'],
    ['another minute', 'Piet Veld', 41, null],
    ['another surname', 'Piet Weide', 40, null],
  ])(
    'links a goal of the opponent under another name to their player only with %s',
    async (_, name, minute, scorer) => {
      const id = await storedMatch()
      const veld = (await state(id)).appearances.find((one) => one.sourceName === 'Gast Veld')!

      await database.db
        .update(matchGoals)
        .set({ appearanceId: veld.id, sourceName: 'Gast Veld' })
        .where(eq(matchGoals.sourceName, 'Gast Scorer'))

      await run(
        bookMatch({
          goals: [goal('Klaas Punt', 12), goal(name, minute, { ours: false }), goal('Meindert Wissel', 90)],
        }),
      )

      const found = await state(id)
      const against = found.goals.find((one) => !one.ours)!

      expect(found.appearances.find((one) => one.id === against.appearanceId)?.sourceName ?? null).toBe(scorer)
      expect(against.sourceName).toBe(scorer ?? name)
    },
  )

  it.each([
    ['their player with this name', 'Gast Veld', 'Gast Invaller', 'Gast Veld'],
    ['nobody when no player has this name', 'Piet Veld', 'Gast Invaller', null],
    ['nobody when two players share this name', 'Gast Veld', 'Gast Veld', null],
  ])('links a goal against us that the book adds to %s', async (_, name, substitute, scorer) => {
    const id = await storedMatch()

    await database.db.delete(matchGoals).where(eq(matchGoals.ours, false))
    await database.db
      .update(matchAppearances)
      .set({ sourceName: substitute })
      .where(eq(matchAppearances.sourceName, 'Gast Invaller'))

    await run(
      bookMatch({ goals: [goal('Klaas Punt', 12), goal(name, 40, { ours: false }), goal('Meindert Wissel', 90)] }),
    )

    const found = await state(id)
    const against = found.goals.find((one) => !one.ours)!

    expect(found.appearances.find((one) => one.id === against.appearanceId)?.sourceName ?? null).toBe(scorer)
    expect(
      await run(
        bookMatch({ goals: [goal('Klaas Punt', 12), goal(name, 40, { ours: false }), goal('Meindert Wissel', 90)] }),
      ),
    ).toMatchObject({ changed: 0 })
  })
})
