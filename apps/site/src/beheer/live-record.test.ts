import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { selectRecordGoals } from '@fansite/db/match-records'
import { readMatchRecord } from '@fansite/db/match-records'
import {
  adminUsers,
  auditLog,
  matchAppearances,
  matchCards,
  matchEdits,
  matches,
  matchGoals,
  matchRecords,
  matchSubstitutions,
  type NewMatch,
  players,
  squadCompleteness,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { createAccount } from './accounts'
import {
  addLiveEvent,
  describeEvent,
  type LiveEventInput,
  liveFieldId,
  liveViewOf,
  removeLiveEvent,
} from './live-record'
import { findRecordScreen, recordBasis, saveRecord } from './match-records'
import { record, squadOf } from './record-fixtures'
import { checkRecordForm } from './record-form'

let database: TestDatabase
let userId: number
let matchId: number
let squad: { id: number; name: string; shirtNumber: null | number }[]

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const played: Omit<NewMatch, 'clubId'> = {
  competition: 'Eredivisie',
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  kickoffAt: new Date('2026-10-31T17:45:00Z'),
  matchDate: '2026-10-31',
  opponent: 'N.E.C.',
  round: 'Speelronde 11',
  season: '2026/27',
  status: 'played',
}

beforeEach(async () => {
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM match_changes')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0

  const [values] = await withClubs(database.db, [played])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()

  matchId = inserted?.id ?? 0
  await database.db.insert(players).values(
    squadOf(1).map((player) => ({
      searchTerm: player.name,
      season: '2026/27',
      shirtNumber: player.shirtNumber,
      sourceName: player.name,
    })),
  )
  squad = (await database.db.select().from(players).orderBy(asc(players.shirtNumber))).map((player) => ({
    id: player.id,
    name: player.sourceName,
    shirtNumber: player.shirtNumber,
  }))

  // A record of a 2-1 win that is right, which the live screen adds to.
  const screen = await findRecordScreen(database.db, matchId)
  const checked = checkRecordForm(record(squad), { match: screen!.match, squad: screen!.squad })

  await saveRecord(database.db, userId, matchId, checked.plan!)
  await database.pool.query('DELETE FROM audit_log')
})

/** The id of the row of the player with this shirt number, of our team or of the opponent. */
async function appearanceOf(shirtNumber: number, ours = true) {
  const rows = await database.db.select().from(matchAppearances).where(eq(matchAppearances.matchId, matchId))

  return String(rows.find((row) => row.ours === ours && row.shirtNumber === shirtNumber)?.id ?? 0)
}

// A goal of ours needs a choice for the assist (#2300): "Onbekend" unless a test says more.
const event = (fields: Partial<LiveEventInput>): LiveEventInput => ({
  assist: 'onbekend',
  extra: '',
  kant: 'wij',
  minuut: '',
  ...fields,
})
const add = (kind: 'doelpunt' | 'kaart' | 'wissel', fields: Partial<LiveEventInput>) =>
  addLiveEvent(database.db, userId, matchId, kind, event(fields))
const log = () => database.db.select().from(auditLog).orderBy(asc(auditLog.id))

describe('addLiveEvent for a goal', () => {
  it('adds the goal to the record without writing the rest again, and logs one line', async () => {
    const before = await database.db.select().from(matchAppearances).orderBy(asc(matchAppearances.id))

    expect(await add('doelpunt', { minuut: '23', speler: await appearanceOf(9) })).toEqual({
      saved: 'Doelpunt opgeslagen: 23e minuut, Speler 9',
      status: 'saved',
    })

    expect(await database.db.select().from(matchAppearances).orderBy(asc(matchAppearances.id))).toEqual(before)
    expect(await selectRecordGoals(database.db).where(eq(matchGoals.minute, 23))).toMatchObject([
      { ours: true, sourceName: 'Speler 9' },
    ])
    expect(await selectRecordGoals(database.db)).toHaveLength(4)
    expect(await log()).toMatchObject([
      { action: 'match.edit', detail: 'Doelpunt 23’ Speler 9', itemId: matchId, userId },
    ])
    expect(await database.db.select().from(matchRecords)).toMatchObject([{ savedBy: userId }])
    expect(await database.db.select().from(matchEdits)).toMatchObject([{ goalsEdited: true }])
  })

  it('adds a goal of the opponent with a typed name, a penalty and added time', async () => {
    expect(
      await add('doelpunt', { extra: '3', kant: 'zij', minuut: '45', naam: 'Sibbing', soort: 'strafschop' }),
    ).toMatchObject({ status: 'saved' })
    expect(await selectRecordGoals(database.db).where(eq(matchGoals.ours, false))).toMatchObject([
      { minute: 40, sourceName: 'Sibbing' },
      { minute: 45, penalty: true, sourceName: 'Sibbing', stoppageMinutes: 3 },
    ])
    expect((await log())[0]?.detail).toBe('Doelpunt 45+3’ Sibbing')
  })

  it('refuses a goal that can not be stored, with an error at the field, and writes nothing', async () => {
    expect(await add('doelpunt', { minuut: '', speler: await appearanceOf(9) })).toMatchObject({
      errors: { [liveFieldId('doelpunt', 'minuut')]: expect.any(String) as string },
      status: 'refused',
    })
    expect(await add('doelpunt', { minuut: '200', speler: await appearanceOf(9) })).toMatchObject({ status: 'refused' })
    expect(await add('doelpunt', { extra: '2', minuut: '30', speler: await appearanceOf(9) })).toMatchObject({
      errors: { [liveFieldId('doelpunt', 'extra')]: expect.any(String) as string },
      status: 'refused',
    })
    expect(await add('doelpunt', { kant: '', minuut: '30' })).toMatchObject({ status: 'refused' })
    expect(await add('doelpunt', { minuut: '30', speler: '999999' })).toMatchObject({
      errors: { [liveFieldId('doelpunt', 'speler')]: expect.any(String) as string },
      status: 'refused',
    })
    expect(await selectRecordGoals(database.db)).toHaveLength(3)
    expect(await log()).toEqual([])
  })

  it('stores a goal that a rule objects to, and takes a klaar record back to bezig', async () => {
    // A goal for sc Heerenveen by a player of the opponent that is not an own goal.
    expect(await add('doelpunt', { minuut: '50', speler: await appearanceOf(9) })).toMatchObject({ status: 'saved' })
    expect((await database.db.select().from(matchRecords))[0]?.status).toBe('bezig')
  })
})

describe('the assist of a goal in the live screen (#2300)', () => {
  const goalAt = async (minute: number) =>
    (await database.db.select().from(matchGoals).where(eq(matchGoals.minute, minute)))[0]

  it('refuses a goal of ours without a choice, with the error at the field', async () => {
    expect(await add('doelpunt', { assist: '', minuut: '23', speler: await appearanceOf(9) })).toEqual({
      errors: {
        [liveFieldId('doelpunt', 'assist')]: expect.stringContaining(
          'kies wie de assist gaf, Geen assist of Onbekend',
        ) as string,
      },
      status: 'refused',
    })
    expect(await goalAt(23)).toBeUndefined()
  })

  it('stores "Geen assist" as no assist and "Onbekend" as neither', async () => {
    const speler = await appearanceOf(9)

    await add('doelpunt', { assist: 'geen', minuut: '23', speler })
    await add('doelpunt', { assist: 'onbekend', minuut: '24', speler })

    expect(await goalAt(23)).toMatchObject({ assistAppearanceId: null, noAssist: true })
    expect(await goalAt(24)).toMatchObject({ assistAppearanceId: null, noAssist: false })
  })

  it('asks no choice for a penalty, an own goal or a goal of the opponent', async () => {
    const speler = await appearanceOf(9)

    for (const [minuut, fields] of [
      ['23', { soort: 'strafschop', speler }],
      ['24', { naam: 'Sibbing', soort: 'eigen' }],
      ['25', { kant: 'zij', naam: 'Sibbing' }],
    ] as const) {
      expect(await add('doelpunt', { assist: '', minuut, ...fields })).toMatchObject({ status: 'saved' })
    }
  })
})

describe('the assist of a penalty and an own goal in the live screen (#2842)', () => {
  it.each(['strafschop', 'eigen'])('stores "Geen assist" for the kind %s, with a player as assist', async (soort) => {
    const scorer: Record<string, string> = soort === 'eigen' ? { naam: 'Sibbing' } : { speler: await appearanceOf(9) }
    const fields = { ...scorer, assist: await appearanceOf(4), minuut: '23', soort }

    expect(await add('doelpunt', fields)).toMatchObject({ status: 'saved' })
    expect(await database.db.select().from(matchGoals).where(eq(matchGoals.minute, 23))).toMatchObject([
      { assistAppearanceId: null, noAssist: true },
    ])
  })
})

describe('addLiveEvent for a card and a substitution', () => {
  it('adds a card and a substitution', async () => {
    expect(await add('kaart', { minuut: '30', soort: 'geel', speler: await appearanceOf(4) })).toEqual({
      saved: 'Kaart opgeslagen: 30e minuut, Speler 4',
      status: 'saved',
    })
    expect(
      await add('wissel', { erin: await appearanceOf(12), eruit: await appearanceOf(9), minuut: '60' }),
    ).toMatchObject({ status: 'saved' })
    expect(await database.db.select().from(matchCards)).toMatchObject([{ kind: 'geel', minute: 30, ours: true }])
    expect(await database.db.select().from(matchSubstitutions)).toMatchObject([{ minute: 60, ours: true }])
    expect((await log()).map((line) => line.detail)).toEqual([
      'Gele kaart 30’ Speler 4',
      'Wissel 60’ Speler 9 eruit, Speler 12 erin',
    ])
  })

  it('refuses a card for a player of the other team and a card without a kind', async () => {
    expect(
      await add('kaart', { kant: 'zij', minuut: '30', soort: 'geel', speler: await appearanceOf(9) }),
    ).toMatchObject({
      errors: { [liveFieldId('kaart', 'speler')]: expect.any(String) as string },
      status: 'refused',
    })
    expect(await add('kaart', { minuut: '30', speler: await appearanceOf(4) })).toMatchObject({
      errors: { [liveFieldId('kaart', 'soort')]: expect.any(String) as string },
      status: 'refused',
    })
    expect(await database.db.select().from(matchCards)).toEqual([])
  })

  it('refuses a substitution that can not be stored: the same player going off twice', async () => {
    const out = await appearanceOf(9)

    expect(await add('wissel', { erin: await appearanceOf(12), eruit: out, minuut: '60' })).toMatchObject({
      status: 'saved',
    })
    expect(await add('wissel', { erin: await appearanceOf(13), eruit: out, minuut: '70' })).toMatchObject({
      errors: { [liveFieldId('wissel', 'eruit')]: expect.any(String) as string },
      status: 'refused',
    })
    expect(await database.db.select().from(matchSubstitutions)).toHaveLength(1)
  })

  it('refuses a substitution of a player who is not on the pitch, at the field Eruit', async () => {
    // Someone from the bench goes off.
    expect(
      await add('wissel', { erin: await appearanceOf(13), eruit: await appearanceOf(12), minuut: '60' }),
    ).toMatchObject({
      errors: { [liveFieldId('wissel', 'eruit')]: expect.any(String) as string },
      status: 'refused',
    })
    expect(await database.db.select().from(matchSubstitutions)).toEqual([])
  })

  it('refuses a substitute who does not sit on the bench, at the field Erin', async () => {
    // A starter comes on; and a player who comes on twice.
    expect(
      await add('wissel', { erin: await appearanceOf(8), eruit: await appearanceOf(9), minuut: '60' }),
    ).toMatchObject({
      errors: { [liveFieldId('wissel', 'erin')]: expect.any(String) as string },
      status: 'refused',
    })
    await add('wissel', { erin: await appearanceOf(12), eruit: await appearanceOf(9), minuut: '60' })
    expect(
      await add('wissel', { erin: await appearanceOf(12), eruit: await appearanceOf(8), minuut: '70' }),
    ).toMatchObject({
      errors: { [liveFieldId('wissel', 'erin')]: expect.any(String) as string },
      status: 'refused',
    })
    expect(await database.db.select().from(matchSubstitutions)).toHaveLength(1)
  })

  it('stores a card for a player who left the pitch, and the record needs a look', async () => {
    await add('wissel', { erin: await appearanceOf(12), eruit: await appearanceOf(9), minuut: '60' })

    expect(await add('kaart', { minuut: '70', soort: 'geel', speler: await appearanceOf(9) })).toMatchObject({
      status: 'saved',
    })
    expect(await database.db.select().from(matchCards)).toHaveLength(1)
  })
})

describe('removeLiveEvent', () => {
  it('works out the completeness of the squad again, as adding a goal does (#1675)', async () => {
    const rated = async () => (await database.db.select().from(squadCompleteness)).map((row) => row.season)
    const forget = () => database.pool.query('DELETE FROM squad_completeness')

    await forget()
    await add('doelpunt', { kant: 'zij', minuut: '88', naam: 'Sibbing' })
    expect(await rated()).toEqual(['2026/27'])

    const [added] = await selectRecordGoals(database.db).where(eq(matchGoals.minute, 88))

    await forget()
    await removeLiveEvent(database.db, userId, matchId, 'doelpunt', added!.id)
    expect(await rated()).toEqual(['2026/27'])
  })

  it('takes an event away, logs a line, and says so when it is gone already', async () => {
    await add('doelpunt', { kant: 'zij', minuut: '88', naam: 'Sibbing' })

    const [added] = await selectRecordGoals(database.db).where(eq(matchGoals.minute, 88))

    expect(await removeLiveEvent(database.db, userId, matchId, 'doelpunt', added!.id)).toEqual({
      removed: 'Doelpunt 88’ Sibbing weggehaald',
      status: 'removed',
    })
    expect(await selectRecordGoals(database.db)).toHaveLength(3)
    expect((await log()).map((line) => line.detail)).toEqual([
      'Doelpunt 88’ Sibbing',
      'Doelpunt 88’ Sibbing weggehaald',
    ])

    expect(await removeLiveEvent(database.db, userId, matchId, 'doelpunt', added!.id)).toEqual({ status: 'gone' })
    expect(await log()).toHaveLength(2)
  })

  it('takes away a card and a substitution, and no event of another match', async () => {
    await add('kaart', { minuut: '30', soort: 'rood', speler: await appearanceOf(4) })
    await add('wissel', { erin: await appearanceOf(12), eruit: await appearanceOf(9), minuut: '60' })

    const [card] = await database.db.select().from(matchCards)
    const [substitution] = await database.db.select().from(matchSubstitutions)

    expect(await removeLiveEvent(database.db, userId, matchId, 'kaart', card!.id)).toMatchObject({ status: 'removed' })
    expect(await removeLiveEvent(database.db, userId, matchId, 'wissel', substitution!.id)).toMatchObject({
      status: 'removed',
    })
    expect(await removeLiveEvent(database.db, userId, matchId + 1, 'wissel', substitution!.id)).toEqual({
      status: 'missing',
    })
    expect(await database.db.select().from(matchCards)).toEqual([])
    expect(await database.db.select().from(matchSubstitutions)).toEqual([])
  })
})

describe('two editors at the same time', () => {
  it('keeps every event when several are added at once, and logs each', async () => {
    const scorer = await appearanceOf(9)
    const minutes = ['10', '20', '30', '40', '50', '60']
    const outcomes = await Promise.all(minutes.map((minuut) => add('doelpunt', { minuut, speler: scorer })))

    expect(outcomes.map((outcome) => outcome.status)).toEqual(minutes.map(() => 'saved'))
    expect(await selectRecordGoals(database.db)).toHaveLength(3 + minutes.length)
    expect(await log()).toHaveLength(minutes.length)
  })

  it('keeps an event that is added while a goal is taken away', async () => {
    await add('doelpunt', { minuut: '5', speler: await appearanceOf(9) })

    const [added] = await selectRecordGoals(database.db).where(eq(matchGoals.minute, 5))
    const [removed, saved] = await Promise.all([
      removeLiveEvent(database.db, userId, matchId, 'doelpunt', added!.id),
      add('kaart', { minuut: '33', soort: 'geel', speler: await appearanceOf(4) }),
    ])

    expect(removed.status).toBe('removed')
    expect(saved.status).toBe('saved')
    expect(await database.db.select().from(matchCards)).toHaveLength(1)
    expect(await selectRecordGoals(database.db).where(eq(matchGoals.minute, 5))).toEqual([])
  })

  it('refuses the save of the full form that was opened before an event was added, and keeps the event', async () => {
    const screen = await findRecordScreen(database.db, matchId)
    const opened = recordBasis(screen!.record)
    const checked = checkRecordForm(record(squad), { match: screen!.match, squad: screen!.squad })

    await add('doelpunt', { minuut: '23', speler: await appearanceOf(9) })

    expect(await saveRecord(database.db, userId, matchId, checked.plan!, new Date(), opened)).toEqual({
      status: 'stale',
    })
    expect(await selectRecordGoals(database.db)).toHaveLength(4)

    const current = recordBasis(await readMatchRecord(database.db, matchId))

    expect(current).not.toBe(opened)
    // With the record it was opened on, the form saves as before and replaces what is there.
    expect(await saveRecord(database.db, userId, matchId, checked.plan!, new Date(), current)).toEqual({
      status: 'saved',
    })
    expect(await selectRecordGoals(database.db)).toHaveLength(3)
  })
})

describe('the overview', () => {
  it('lists the events from the last to the first and the players for the lists', async () => {
    await add('doelpunt', { minuut: '23', speler: await appearanceOf(9) })
    await add('wissel', { erin: await appearanceOf(12), eruit: await appearanceOf(9), minuut: '60' })

    const stored = (await readMatchRecord(database.db, matchId))!
    const goals = await selectRecordGoals(database.db).orderBy(asc(matchGoals.id))
    const view = liveViewOf(stored, goals)

    // What the lists of a substitution follow: the substitutions and cards with their clock.
    expect(view.moves.substitutions).toHaveLength(1)
    expect(view.moves.substitutions[0]).toMatchObject({ at: 60 })
    expect(view.players.filter((player) => player.starter)).toHaveLength(11)

    expect(view.events.map((row) => row.text)).toEqual([
      'Doelpunt 77’ Speler 10',
      'Wissel 60’ Speler 9 eruit, Speler 12 erin',
      'Doelpunt 40’ Sibbing',
      'Doelpunt 23’ Speler 9',
      'Doelpunt 12’ Speler 9',
    ])
    expect(view.score).toEqual({ opponent: 1, ours: 3 })
    expect(view.players.find((player) => player.label === '12 Speler 12')).toMatchObject({
      bench: false,
      onPitch: true,
    })
    expect(view.players.find((player) => player.label === '9 Speler 9')).toMatchObject({ bench: false, onPitch: false })
  })

  it('writes the minute with added time', () => {
    expect(describeEvent('doelpunt', { minute: 90, stoppageMinutes: 4 }, 'Van Aken')).toBe('Doelpunt 90+4’ Van Aken')
    expect(describeEvent('doelpunt', { minute: null, stoppageMinutes: null }, 'Van Aken')).toBe('Doelpunt Van Aken')
  })
})
