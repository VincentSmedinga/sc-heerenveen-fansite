import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { markedParts } from '@fansite/db/match-edits'
import { selectRecordGoals } from '@fansite/db/match-records'
import { readMatchRecord } from '@fansite/db/match-records'
import { saveOpponentChoice, saveScorerChoice } from '@fansite/db/opponent-choices'
import {
  adminUsers,
  auditLog,
  clubSquadPlayers,
  matchAppearances,
  matchCards,
  matchChanges,
  matchEdits,
  matches,
  matchGoals,
  matchIncidents,
  matchRecords,
  matchShootoutKicks,
  matchSubstitutions,
  type NewMatch,
  oldSiteRecordSource,
  persons,
  players,
  playerSeasonStats,
  playerStatDifferences,
  squadCompleteness,
  statsApiRecordSource,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq, inArray } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { shownHalfTime } from '#src/half-time'

import { createAccount } from './accounts'
import { findMatch, listAdminMatches, saveEntry, undoEntry } from './match-entries'
import {
  contextOf,
  countRecordsToCheck,
  findPreviousLineUp,
  findPreviousOpponentLineUp,
  findRecordScreen,
  finishMatch,
  listRecordsToCheck,
  readSquad,
  recordBasis,
  recordReason,
  removeRecord,
  saveRecord,
  shirtNumberOn,
  valuesOfRecord,
} from './match-records'
import {
  applyRecordButton,
  emptyRow,
  emptySide,
  noFormation,
  otherPlayer,
  type RecordSquadPlayer,
  type RecordValues,
  type Row,
  squadChoicesForRow,
} from './record-fields'
import { record as baseRecord, card, goal, squadOf, substitution } from './record-fixtures'
import { checkRecordForm, type RecordPlan } from './record-form'
import { readPastedRecord } from './record-paste'

const noFacts = { attendance: null, neutral: false, note: null, referee: null, stadium: null }

let database: TestDatabase
let userId: number
let matchId: number
let squad: RecordSquadPlayer[]
/** The match the checks see: the league match, or the cup match after `cupRecord`. */
let seen: Parameters<typeof checkRecordForm>[1]['match']

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const t0 = new Date('2026-11-01T12:00:00Z')
const t1 = new Date('2026-11-01T13:00:00Z')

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
  seen = played as never
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM match_changes')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0

  const [values] = await withClubs(database.db, [played])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()

  matchId = inserted?.id ?? 0

  const [person] = await database.db
    .insert(persons)
    .values({ name: 'Speler 9', wikipediaPage: 'Speler 9 (voetballer)' })
    .$returningId()

  await database.db.insert(players).values(
    squadOf(1).map((player) => ({
      personId: player.shirtNumber === 9 ? (person?.id ?? null) : null,
      searchTerm: player.name,
      season: '2026/27',
      shirtNumber: player.shirtNumber,
      sourceName: player.name,
      wikipediaPage: player.shirtNumber === 9 ? 'Speler 9 (voetballer)' : null,
    })),
  )
  squad = (await database.db.select().from(players).orderBy(asc(players.shirtNumber))).map((player) => ({
    id: player.id,
    name: player.sourceName,
    shirtNumber: player.shirtNumber,
  }))
})

/** What Wikipedia says of the goals: the scorers by their surnames, one with a page. */
async function wikipediaGoals() {
  const [nine] = await database.db.select().from(players).where(eq(players.sourceName, 'Speler 9'))

  await database.db.insert(matchGoals).values([
    {
      matchId,
      minute: 12,
      ours: true,
      personId: nine?.personId ?? null,
      playerId: nine?.id ?? null,
      sourceName: 'Speler 9',
      wikipediaPage: 'Speler 9 (voetballer)',
    },
    { matchId, minute: 40, ours: false, sourceName: 'Sibbing' },
    { matchId, minute: 77, ours: true, sourceName: 'Speler 10' },
  ])
}

const checked = (values: RecordValues): RecordPlan => {
  const found = checkRecordForm(values, { match: seen, squad })

  expect(found.errors).toEqual({})

  return found.plan as RecordPlan
}
const record = (overrides: Parameters<typeof baseRecord>[1] = {}) => baseRecord(squad, overrides)
/** Saves the values as typed: an empty score at half-time is a score the editor emptied. */
const saveTyped = async (values: RecordValues, now = t0) =>
  saveRecord(database.db, userId, matchId, checked(values), now)
/**
 * Saves what the form sends: it shows the score the match page shows (#2360), so values without
 * a score at half-time get the score that is shown, as the editor leaves it.
 */
const save = async (values: RecordValues, now = t0) => {
  const [match] = await database.db.select().from(matches).where(eq(matches.id, matchId))
  const shown =
    match === undefined ? null : shownHalfTime({ match, stored: await readMatchRecord(database.db, matchId) })
  const empty = values.ruststand.wij === '' && values.ruststand.zij === ''

  return saveTyped(
    shown === null || !empty
      ? values
      : { ...values, ruststand: { wij: String(shown.score.for), zij: String(shown.score.against) } },
    now,
  )
}
const log = () => database.db.select().from(auditLog).orderBy(asc(auditLog.id))
const playedResult = {
  afterNinetyAgainst: null,
  afterNinetyFor: null,
  extraTime: false,
  goalsAgainst: 1,
  goalsFor: 2,
  penaltiesAgainst: null,
  penaltiesFor: null,
  status: 'played',
} as const
const goalsOf = () => selectRecordGoals(database.db).where(eq(matchGoals.matchId, matchId)).orderBy(asc(matchGoals.id))
const edits = () => database.db.select().from(matchEdits)

/** A kick row with these fields. */
const kick = (fields: Row): Row => ({ ...emptyRow('serie'), ...fields })

/**
 * A 2-2 cup match with extra time that was decided 4-3 on penalties, as the checks see it. The
 * record of a 2-1 win gets a second goal of the opponent in extra time.
 */
const cup = {
  ...played,
  competition: 'KNVB Beker' as const,
  extraTime: true,
  goalsAgainst: 2,
  penaltiesAgainst: 3,
  penaltiesFor: 4,
}

/** The values saved as the plan of the cup match, which the checks accept. */
async function cupRecord(values: RecordValues) {
  await database.db.update(matches).set(cup).where(eq(matches.id, matchId))

  seen = cup as never

  return values
}

/** The record of the cup match with its five rounds: ours by number, the opponent's unknown. */
function series() {
  const base = record({
    zij: { doelpunt: [goal({ minuut: '40', naam: 'Sibbing' }), goal({ minuut: '100', naam: 'Sibbing' })] },
  })

  base.wij.serie = [
    kick({ speler: '9', uitkomst: 'raak' }),
    kick({ speler: '10', uitkomst: 'raak' }),
    kick({ speler: '8', uitkomst: 'naast' }),
    kick({ speler: '7', uitkomst: 'raak' }),
    kick({ speler: '6', uitkomst: 'raak' }),
  ]
  base.zij.serie = ['raak', 'raak', 'naast', 'gestopt', 'raak'].map((uitkomst) => kick({ uitkomst }))

  return base
}

describe('a record after a name is changed (#1697)', () => {
  const lines = async () =>
    (await database.db.select().from(matchAppearances).orderBy(asc(matchAppearances.id))).map((line) => [
      line.sourceName,
      line.personId,
    ])
  const scorers = async () => (await goalsOf()).map((one) => [one.sourceName, one.personId, one.wikipediaPage])

  /** A saved record whose opponent has a linked player, with the persons renamed after it. */
  async function renamed() {
    await wikipediaGoals()
    await save(
      record({ zij: { doelpunt: [goal({ minuut: '40', naam: 'Sibbing' })], speler: [opponent('Sven Sibbing')] } }),
    )

    const [theirs] = await database.db.insert(persons).values({ name: 'Sven Sibbing' }).$returningId()

    await database.db.update(matchAppearances).set({ personId: theirs!.id }).where(eq(matchAppearances.ours, false))
    await database.db.update(persons).set({ name: 'Nieuwe Negen' }).where(eq(persons.name, 'Speler 9'))
    await database.db.update(persons).set({ name: 'Sven Nieuw' }).where(eq(persons.id, theirs!.id))

    const screen = (await findRecordScreen(database.db, matchId, t1))!

    return {
      screen,
      theirs: theirs!.id,
      values: valuesOfRecord(screen.record, screen.goals, screen.squad, screen.match),
    }
  }

  const opponent = (naam: string) => ({ ...emptyRow('speler'), naam, rol: 'basis', rugnummer: '7' })
  const savedAgain = (values: RecordValues, screen: { squad: RecordSquadPlayer[] }) => {
    const found = checkRecordForm(values, { match: seen, squad: screen.squad })

    expect(found.errors).toEqual({})

    return saveRecord(database.db, userId, matchId, found.plan!, t1)
  }

  it('shows the names of the persons in the form, and saving it as it is changes nothing', async () => {
    const { screen, values } = await renamed()

    expect(values.zij.speler[0]?.naam).toBe('Sven Nieuw')
    expect(screen.squad.map((player) => player.name)).toContain('Nieuwe Negen')
    expect(screen.record?.appearances.map((line) => line.name)).toContain('Nieuwe Negen')

    const before = [await lines(), await scorers()]

    expect(await savedAgain(values, screen)).toEqual({ status: 'unchanged' })
    expect([await lines(), await scorers()]).toEqual(before)
  })

  it.each([
    ['TheStatsAPI', { formationOurs: null, source: statsApiRecordSource }],
    ['the archive', { formationOurs: '4-3-3', source: oldSiteRecordSource }],
  ])('confirms the places of a record of %s with a save that changes nothing (#2201)', async (_, unchecked) => {
    await save(record())
    await database.db.update(matchRecords).set({ ...unchecked, savedBy: null })

    const screen = (await findRecordScreen(database.db, matchId, t1))!
    const values = valuesOfRecord(screen.record, screen.goals, screen.squad, screen.match)
    const plan = checkRecordForm(values, contextOf(screen)).plan!

    expect(await saveRecord(database.db, userId, matchId, plan, t1)).toEqual({ status: 'saved' })
    expect((await readMatchRecord(database.db, matchId))?.record).toMatchObject({ ...unchecked, savedBy: userId })
    expect(await saveRecord(database.db, userId, matchId, plan, t1)).toEqual({ status: 'unchanged' })
  })

  it('saves two players of the opponent whose persons have one name, as they are', async () => {
    await save(
      record({
        zij: {
          doelpunt: [goal({ minuut: '40', naam: 'Sibbing' })],
          speler: [opponent('J. Jansen'), { ...opponent('Jan Jansen'), rugnummer: '8' }],
        },
      }),
    )

    for (const sourceName of ['J. Jansen', 'Jan Jansen']) {
      const [added] = await database.db.insert(persons).values({ name: 'Jan Jansen' }).$returningId()

      await database.db
        .update(matchAppearances)
        .set({ personId: added!.id })
        .where(eq(matchAppearances.sourceName, sourceName))
    }

    const screen = (await findRecordScreen(database.db, matchId, t1))!
    const values = valuesOfRecord(screen.record, screen.goals, screen.squad, screen.match)

    expect(values.zij.speler.map((row) => row.naam)).toEqual(['Jan Jansen', 'Jan Jansen'])
    expect(checkRecordForm(values, contextOf(screen)).errors).toEqual({})

    const plan = checkRecordForm(values, contextOf(screen)).plan!

    expect(await saveRecord(database.db, userId, matchId, plan, t1)).toEqual({ status: 'unchanged' })
    // A third line with that name is one too many.
    const third = { ...values, zij: { ...values.zij, speler: [...values.zij.speler, opponent('Jan Jansen')] } }

    expect(Object.values(checkRecordForm(third, contextOf(screen)).errors).join(' ')).toContain(
      'staat al in de gegevens',
    )
  })

  it('keeps a chosen person through a save, and a choice leaves who saved the record alone (#2356)', async () => {
    const { screen, theirs, values } = await renamed()
    const [chosen] = await database.db.insert(persons).values({ name: 'Iemand Anders' }).$returningId()
    const recordRow = async () => (await readMatchRecord(database.db, matchId))?.record
    const before = await recordRow()

    await saveOpponentChoice(database.db, {
      clubId: screen.match.clubId,
      name: 'Sven Sibbing',
      personId: chosen!.id,
      userId: null,
    })

    expect(await recordRow()).toEqual(before)
    expect(await lines()).toContainEqual(['Sven Sibbing', chosen!.id])

    // The form that was open before the choice shows the name of before: it is refused.
    expect(theirs).not.toBe(chosen!.id)
    expect(await saveRecord(database.db, userId, matchId, checked(values), t1, recordBasis(screen.record))).toEqual({
      status: 'stale',
    })

    // A form opened after it shows the chosen person, and saving keeps the source and person.
    const fresh = (await findRecordScreen(database.db, matchId, t1))!
    const now = valuesOfRecord(fresh.record, fresh.goals, fresh.squad, fresh.match)

    expect(now.zij.speler[0]?.naam).toBe('Iemand Anders')
    expect(await savedAgain({ ...now, bron: 'een ander formulier' }, fresh)).toEqual({ status: 'saved' })
    expect(await lines()).toContainEqual(['Sven Sibbing', chosen!.id])
  })

  it('keeps the names of the sources and the persons when something else changes', async () => {
    const { screen, theirs, values } = await renamed()
    const before = [await lines(), await scorers()]

    expect(await savedAgain({ ...values, bron: 'een ander formulier' }, screen)).toEqual({ status: 'saved' })
    expect([await lines(), await scorers()]).toEqual(before)
    expect(await lines()).toContainEqual(['Sven Sibbing', theirs])
    expect(await lines()).toContainEqual(['Speler 9', null])
  })
})

describe('saveRecord', () => {
  it('stores the score at half-time with the match, changes it alone, and takes it away when it is emptied', async () => {
    const withHalfTime = (wij: string, zij: string) => ({ ...record(), ruststand: { wij, zij } })
    const halfTime = async () => {
      const [row] = await database.db.select().from(matches).where(eq(matches.id, matchId))

      return [row?.halfTimeFor, row?.halfTimeAgainst, row?.halfTimeSource]
    }

    expect(await saveTyped(withHalfTime('1', '0'))).toEqual({ status: 'saved' })
    expect(await halfTime()).toEqual([1, 0, 'redactie'])
    expect(await saveTyped(withHalfTime('1', '0'))).toEqual({ status: 'unchanged' })

    // Only the score at half-time differs: the rest of the record is the same.
    expect(await saveTyped(withHalfTime('2', '1'))).toEqual({ status: 'saved' })
    expect(await halfTime()).toEqual([2, 1, 'redactie'])
    expect((await log()).at(-1)?.detail).toContain('ruststand 2-1')

    // Away, the log names the score of the home club first (#2375).
    await database.db.update(matches).set({ home: false }).where(eq(matches.id, matchId))
    expect(await saveTyped(withHalfTime('2', '0'))).toEqual({ status: 'saved' })
    expect((await log()).at(-1)?.detail).toContain('ruststand 0-2')
    await database.db.update(matches).set({ home: true }).where(eq(matches.id, matchId))
    expect(await saveTyped(withHalfTime('2', '1'))).toEqual({ status: 'saved' })

    // Emptied: the editors' score goes, and the goals of this record (all with a minute and as
    // many as the result) give the score again, with their own source (#2360).
    expect(await saveTyped(withHalfTime('', ''))).toEqual({ status: 'saved' })
    expect(await halfTime()).toEqual([1, 1, 'doelpunten'])
  })

  it('keeps the stored score and its source when the score that was shown is saved as it was, and makes a changed one the editors (#2360)', async () => {
    const halfTime = async () => {
      const [row] = await database.db.select().from(matches).where(eq(matches.id, matchId))

      return [row?.halfTimeFor, row?.halfTimeAgainst, row?.halfTimeSource]
    }

    await save(record())
    expect(await halfTime()).toEqual([1, 1, 'doelpunten'])

    // The form shows 1-1 from the goals; saving it as it is changes nothing.
    expect(await save(record(), t1)).toEqual({ status: 'unchanged' })
    expect(await save({ ...record(), status: 'bezig' }, t1)).toEqual({ status: 'saved' })
    expect(await halfTime()).toEqual([1, 1, 'doelpunten'])

    // The old fansite's score stays too, when it is saved as the form showed it.
    await database.db
      .update(matches)
      .set({ halfTimeAgainst: 0, halfTimeFor: 0, halfTimeSource: 'oude-fansite' })
      .where(eq(matches.id, matchId))
    expect(await save({ ...record(), status: 'klaar' }, t1)).toEqual({ status: 'saved' })
    expect(await halfTime()).toEqual([0, 0, 'oude-fansite'])

    // Another score becomes the editors', and the goals no longer touch it.
    expect(await saveTyped({ ...record(), ruststand: { wij: '1', zij: '0' } }, t1)).toEqual({ status: 'saved' })
    expect(await halfTime()).toEqual([1, 0, 'redactie'])
  })

  it('stores the record, its players and events, and the goals with the players they point to, in one go', async () => {
    await wikipediaGoals()

    const values = record({
      wij: {
        kaart: [card({ minuut: '30', speler: '3' })],
        strafschop: [{ ...emptyRow('strafschop'), minuut: '50', speler: '9' }],
        wissel: [substitution({ erin: '12', eruit: '11', minuut: '60' })],
      },
    })

    expect(await save(values)).toEqual({ status: 'saved' })
    expect((await database.db.select().from(matchRecords))[0]).toMatchObject({
      matchId,
      opponentComplete: false,
      savedAt: t0,
      savedBy: userId,
      source: 'wedstrijdformulier',
      status: 'klaar',
    })

    const appearances = await database.db.select().from(matchAppearances).orderBy(asc(matchAppearances.id))

    expect(appearances).toHaveLength(14)
    expect(appearances[0]).toMatchObject({
      captain: true,
      ours: true,
      playerId: squad[0]?.id,
      shirtNumber: 1,
      sourceName: 'Speler 1',
      starter: true,
    })
    expect(appearances[11]).toMatchObject({ starter: false })

    const [substitutionRow] = await database.db.select().from(matchSubstitutions)
    const [cardRow] = await database.db.select().from(matchCards)
    const [incidentRow] = await database.db.select().from(matchIncidents)

    expect(substitutionRow).toMatchObject({
      appearanceInId: appearances[11]?.id,
      appearanceOutId: appearances[10]?.id,
      minute: 60,
      ours: true,
    })
    expect(cardRow).toMatchObject({ appearanceId: appearances[2]?.id, kind: 'geel', minute: 30 })
    expect(incidentRow).toMatchObject({ appearanceId: appearances[8]?.id, kind: 'strafschop-gemist', minute: 50 })

    const goals = await goalsOf()

    expect(
      goals.map((row) => [row.minute, row.sourceName, row.appearanceId, row.assistAppearanceId, row.playerId]),
    ).toEqual([
      [12, 'Speler 9', appearances[8]?.id, null, squad[8]?.id],
      [40, 'Sibbing', null, null, null],
      [77, 'Speler 10', appearances[9]?.id, appearances[8]?.id, squad[9]?.id],
    ])
    // The goal that Wikipedia had keeps the page and the person of its scorer.
    expect(goals[0]).toMatchObject({ wikipediaPage: 'Speler 9 (voetballer)' })
    expect(goals[0]?.personId).not.toBeNull()
  })

  it('marks the goals as the editors with the fixed reason, keeps the goals as they were, and logs it once', async () => {
    await wikipediaGoals()
    await save(record())

    const [edit] = await edits()

    expect(edit).toMatchObject({
      editedAt: t0,
      editedBy: userId,
      goalsEdited: true,
      kickoffEdited: false,
      reason: recordReason,
      resultEdited: false,
    })
    expect(JSON.parse(edit?.beforeGoals ?? '[]')).toHaveLength(3)
    expect(markedParts(edit!)).toEqual(['goals'])
    expect(await log()).toMatchObject([
      {
        action: 'match.edit',
        detail: 'Wedstrijdgegevens (klaar), 14 spelers, 0 wissels, 3 doelpunten, 0 kaarten, 0 strafschoppen',
        itemId: matchId,
        reason: 'Wedstrijdgegevens',
        userId,
      },
    ])
  })

  it('leaves an entry of the kick-off or the result as it is, and adds the marker of the goals to it', async () => {
    await saveEntry(
      database.db,
      userId,
      matchId,
      {
        facts: noFacts,
        goals: [],
        kickoff: { dateText: null, kickoffAt: new Date('2026-10-31T18:00:00Z'), matchDate: '2026-10-31' },
        result: playedResult,
      },
      'Aftrap is anders',
      t0,
    )
    await save(record(), t1)

    const [edit] = await edits()

    expect(markedParts(edit!)).toEqual(['kickoff', 'goals'])
    expect(edit?.reason).toBe(recordReason)
  })

  it('writes nothing when nothing changed, and when the status changes only the record changes', async () => {
    await wikipediaGoals()
    await save(record())

    expect(await save(record(), t1)).toEqual({ status: 'unchanged' })
    expect(await log()).toHaveLength(1)
    expect((await database.db.select().from(matchRecords))[0]?.savedAt).toEqual(t0)

    expect(await save({ ...record(), status: 'bezig' }, t1)).toEqual({ status: 'saved' })
    expect((await database.db.select().from(matchRecords))[0]).toMatchObject({ savedAt: t1, status: 'bezig' })
    expect(await log()).toHaveLength(2)
    expect(await database.db.select().from(matchAppearances)).toHaveLength(14)
  })

  it('replaces the old players and events when the record changes, and the goals follow', async () => {
    await save(record({ wij: { wissel: [substitution({ erin: '12', eruit: '11', minuut: '60' })] } }))
    await save(record({ wij: { kaart: [card({ minuut: '30', speler: '3' })] } }), t1)

    expect(await database.db.select().from(matchSubstitutions)).toHaveLength(0)
    expect(await database.db.select().from(matchCards)).toHaveLength(1)
    expect(await database.db.select().from(matchAppearances)).toHaveLength(14)
    expect((await goalsOf()).every((row) => row.appearanceId !== null || row.sourceName === 'Sibbing')).toBe(true)
  })

  it('gives a player of the opponent his person when the record is saved, and keeps it when the record is saved again (#1544)', async () => {
    const [person] = await database.db.insert(persons).values({ name: 'Rik Tegenstander' }).$returningId()
    const withOpponent = (extra: string) =>
      record({
        zij: {
          doelpunt: [goal({ minuut: '40', naam: 'Sibbing' })],
          speler: [{ ...emptyRow('speler'), naam: 'Rik Tegenstander', rol: extra }],
        },
      })

    await save(withOpponent('basis'))

    const personOf = async () =>
      (
        await database.db.select().from(matchAppearances).where(eq(matchAppearances.sourceName, 'Rik Tegenstander'))
      ).map((row) => row.personId)

    expect(await personOf()).toEqual([person?.id])

    await save(withOpponent('bank'), t1)

    expect(await personOf()).toEqual([person?.id])
  })

  it('gives a player of the opponent the person of the squad of the club, also when two persons carry his name (#1542)', async () => {
    const [wanted] = await database.db.insert(persons).values({ name: 'Rik Tegenstander' }).$returningId()

    await database.db.insert(persons).values({ name: 'Rik Tegenstander' })

    const [match] = await database.db.select({ clubId: matches.clubId }).from(matches).where(eq(matches.id, matchId))

    await database.db.insert(clubSquadPlayers).values({
      clubId: match?.clubId ?? 0,
      personId: wanted?.id ?? null,
      readAt: new Date('2026-11-20T10:00:00Z'),
      sourceName: 'Rik Tegenstander',
    })
    await save(
      record({
        zij: {
          doelpunt: [goal({ minuut: '40', naam: 'Sibbing' })],
          speler: [{ ...emptyRow('speler'), naam: 'Rik Tegenstander', rol: 'basis' }],
        },
      }),
    )

    expect(
      (
        await database.db.select().from(matchAppearances).where(eq(matchAppearances.sourceName, 'Rik Tegenstander'))
      ).map((row) => row.personId),
    ).toEqual([wanted?.id])
  })

  it('saves the kicks of the shoot-out with the record, in rounds for each team, and sees a changed kick as a change', async () => {
    const cup = await cupRecord(series())

    expect(await save(cup)).toEqual({ status: 'saved' })
    expect(await save(cup, t1)).toEqual({ status: 'unchanged' })

    const appearances = await database.db.select().from(matchAppearances).orderBy(asc(matchAppearances.id))
    const kicks = await database.db
      .select()
      .from(matchShootoutKicks)
      .orderBy(asc(matchShootoutKicks.round), asc(matchShootoutKicks.id))
    const numberOf = (id: null | number) => appearances.find((row) => row.id === id)?.shirtNumber ?? null

    expect(kicks.map((kick) => [kick.round, kick.ours, numberOf(kick.appearanceId), kick.outcome])).toEqual([
      [1, true, 9, 'raak'],
      [1, false, null, 'raak'],
      [2, true, 10, 'raak'],
      [2, false, null, 'raak'],
      [3, true, 8, 'naast'],
      [3, false, null, 'naast'],
      [4, true, 7, 'raak'],
      [4, false, null, 'gestopt'],
      [5, true, 6, 'raak'],
      [5, false, null, 'raak'],
    ])

    // A kick that changes is a change of the record: the last goes wide and the third scores.
    const other = series()

    other.wij.serie[2] = kick({ speler: '8', uitkomst: 'raak' })
    other.wij.serie[4] = kick({ speler: '6', uitkomst: 'naast' })
    expect(await save(await cupRecord(other), t1)).toEqual({ status: 'saved' })
    expect(
      await database.db.select().from(matchShootoutKicks).where(eq(matchShootoutKicks.outcome, 'naast')),
    ).toHaveLength(2)
    expect((await log()).at(-1)?.detail).toContain('10 schoten in de serie')
  })

  it('stores a player without a shirt number as empty, gives him back empty, and saving it again changes nothing', async () => {
    const values = record()

    values.zij.speler = [
      ...values.zij.speler,
      { ...emptyRow('speler'), naam: 'Zonder Een', rol: 'bank' },
      { ...emptyRow('speler'), naam: 'Zonder Twee', rol: 'bank' },
    ]
    values.wij.speler = [...values.wij.speler, { ...emptyRow('speler'), keuze: 'andere', naam: 'Gast', rol: 'bank' }]
    expect(await save(values)).toEqual({ status: 'saved' })

    const stored = await readMatchRecord(database.db, matchId)
    const without = stored!.appearances.filter((one) => one.shirtNumber === null)

    expect(without.map((one) => one.sourceName)).toEqual(['Gast', 'Zonder Een', 'Zonder Twee'])
    expect((await database.db.select().from(players).where(eq(players.sourceName, 'Gast')))[0]?.shirtNumber).toBeNull()

    const again = valuesOfRecord(stored, await goalsOf(), squad)

    expect(again.zij.speler.slice(-2).map((row) => row.rugnummer)).toEqual(['', ''])
    expect(await save(again, t1)).toEqual({ status: 'unchanged' })
  })

  it('keeps the order of the players that an editor moved, for the form and for the pitch', async () => {
    const values = record()

    expect(await save(values)).toEqual({ status: 'saved' })

    const first = valuesOfRecord(await readMatchRecord(database.db, matchId), await goalsOf(), squad)
    const before = first.wij.speler.map((row) => row.keuze)
    const moved = applyRecordButton(first, { direction: 'down', kind: 'move', number: 1, row: 'speler', side: 'wij' })

    expect(await save(moved.values, t1)).toEqual({ status: 'saved' })

    const stored = await readMatchRecord(database.db, matchId)
    const again = valuesOfRecord(stored, await goalsOf(), squad)

    expect(again.wij.speler.map((row) => row.keuze)).toEqual([before[1], before[0], ...before.slice(2)])
    // The order of the rows is the order of the players: the pitch reads it as it is.
    expect(stored!.appearances.filter((one) => one.ours).map((one) => one.sourceName)).toEqual(
      again.wij.speler.map((row) => squad.find((player) => String(player.id) === row.keuze)?.name),
    )
  })

  it('writes the order of the form as places, and reads the form in the order of the places (#1937)', async () => {
    expect(await save(record())).toEqual({ status: 'saved' })

    const rows = () => database.db.select().from(matchAppearances).orderBy(asc(matchAppearances.id))
    const saved = await rows()

    expect(saved.filter((one) => one.ours).map((one) => one.place)).toEqual(
      saved.filter((one) => one.ours).map((_one, index) => index + 1),
    )
    expect(saved.filter((one) => !one.ours).map((one) => one.place)).toEqual(
      saved.filter((one) => !one.ours).map((_one, index) => index + 1),
    )

    // The first two players swap places, but not ids: the form follows the places.
    const [first, second] = saved

    await database.db.update(matchAppearances).set({ place: 2 }).where(eq(matchAppearances.id, first!.id))
    await database.db.update(matchAppearances).set({ place: 1 }).where(eq(matchAppearances.id, second!.id))

    const values = valuesOfRecord(await readMatchRecord(database.db, matchId), await goalsOf(), squad)

    expect(values.wij.speler.slice(0, 2).map((row) => row.keuze)).toEqual([
      String(second!.playerId),
      String(first!.playerId),
    ])

    // The stored order is already that of the form, so saving it as it is changes nothing.
    expect(await save(values, t1)).toEqual({ status: 'unchanged' })
  })

  it('gives the kicks back to the form as they were saved, so saving it again changes nothing', async () => {
    await save(await cupRecord(series()))

    const stored = await readMatchRecord(database.db, matchId)
    const values = valuesOfRecord(stored, await goalsOf(), squad)

    expect(values.wij.serie.map((row) => [row.speler, row.uitkomst])).toEqual([
      ['9', 'raak'],
      ['10', 'raak'],
      ['8', 'naast'],
      ['7', 'raak'],
      ['6', 'raak'],
    ])
    expect(values.zij.serie.map((row) => [row.speler, row.uitkomst])).toEqual([
      ['', 'raak'],
      ['', 'raak'],
      ['', 'naast'],
      ['', 'gestopt'],
      ['', 'raak'],
    ])
    expect(await save(values, t1)).toEqual({ status: 'unchanged' })
  })

  it('takes the kicks away when the list is empty, and with the record', async () => {
    await save(await cupRecord(series()))

    const empty = series()

    empty.wij.serie = []
    empty.zij.serie = []
    expect(await save(await cupRecord(empty), t1)).toEqual({ status: 'saved' })
    expect(await database.db.select().from(matchShootoutKicks)).toHaveLength(0)

    await save(await cupRecord(series()), t1)
    expect(await database.db.select().from(matchShootoutKicks)).toHaveLength(10)
    await removeRecord(database.db, userId, matchId, 'Proef', t1)
    expect(await database.db.select().from(matchShootoutKicks)).toHaveLength(0)
  })

  it('adds a player who is not in the squad to the squad with the source verslag, once, and takes the row with his name if there is one', async () => {
    const rows = record().wij.speler.map((row) => ({ ...row }))

    rows[13] = { ...emptyRow('speler'), keuze: otherPlayer, naam: 'Nieuwe Speler', rol: 'bank', rugnummer: '40' }
    await save(record({ wij: { speler: rows } }))

    const added = (await database.db.select().from(players)).filter((player) => player.source === 'wedstrijdgegevens')

    expect(added).toMatchObject([
      { searchTerm: 'Speler', season: '2026/27', shirtNumber: 40, sourceName: 'Nieuwe Speler' },
    ])
    expect(await save(record({ wij: { speler: rows } }), t1)).toEqual({ status: 'unchanged' })

    // The same name again, typed as another player, is the same row.
    rows[13] = { ...rows[13]!, naam: 'Speler 14', rugnummer: '14' }
    await save(record({ wij: { speler: rows } }), t1)
    expect(
      (await database.db.select().from(players)).filter((player) => player.source === 'wedstrijdgegevens'),
    ).toHaveLength(1)
  })

  it('lets a change of Wikipedia that waited for the goals go, and writes nothing for a match that is called off', async () => {
    await database.db.insert(matchChanges).values({
      changed: 'doelpunten',
      class: 'suspicious',
      competition: 'Eredivisie',
      firstSeenAt: t0,
      lastSeenAt: t0,
      matchId,
      newValue: 'x',
      oldValue: 'y',
      part: 'goals',
      reason: 'wijkt af van de invoer van de redactie',
      round: 'Speelronde 11',
      season: '2026/27',
      status: 'pending',
    })
    await save(record(), t1)

    expect((await database.db.select().from(matchChanges))[0]).toMatchObject({
      resolution: 'replaced',
      status: 'rejected',
    })

    const [other] = await withClubs(database.db, [
      {
        ...played,
        goalsAgainst: null,
        goalsFor: null,
        matchDate: '2026-11-07',
        round: 'Speelronde 12',
        status: 'postponed',
      },
    ])
    const [scheduled] = await database.db.insert(matches).values(other!).$returningId()

    expect(await saveRecord(database.db, userId, scheduled?.id ?? 0, checked(record()))).toEqual({
      status: 'not-played',
    })
    expect(await saveRecord(database.db, userId, 999_999, checked(record()))).toEqual({ status: 'missing' })
  })
})

describe('the goals of a record that is klaar against the squad table of Wikipedia', () => {
  /** The table of Wikipedia says number 9 scored two goals and number 10 one. */
  async function tableOfWikipedia() {
    const nine = squad.find((player) => player.shirtNumber === 9)!
    const ten = squad.find((player) => player.shirtNumber === 10)!

    await database.db.insert(playerSeasonStats).values([
      { appearances: 5, assists: 0, competition: 'Eredivisie', goals: 2, playerId: nine.id, season: '2026/27' },
      { appearances: 5, assists: 0, competition: 'Eredivisie', goals: 1, playerId: ten.id, season: '2026/27' },
    ])

    return nine.id
  }

  const kept = () => database.db.select().from(playerStatDifferences)

  it('keeps a player whose goals differ for the editors, once, when the record is saved as klaar (#974)', async () => {
    const nine = await tableOfWikipedia()

    await save(record())

    // The record has one goal for number 9, where the table has two; number 10 agrees.
    expect(await kept()).toMatchObject([
      {
        comparedWith: 'records',
        competition: 'Eredivisie',
        firstSeenAt: t0,
        otherGoals: 1,
        playerId: nine,
        season: '2026/27',
        status: 'pending',
        tableGoals: 2,
      },
    ])
    expect((await log()).filter((line) => line.action.startsWith('player.'))).toEqual([])

    // Saving the record again finds the same difference and keeps nothing more.
    await save({ ...record(), bron: 'Een andere bron' }, t1)
    expect(await kept()).toMatchObject([{ firstSeenAt: t0, status: 'pending' }])
  })

  it('keeps nothing for a record that is bezig', async () => {
    await tableOfWikipedia()
    await save({ ...record(), status: 'bezig' })

    expect(await kept()).toEqual([])
  })
})

describe('the formations of a record', () => {
  const withFormations = (ours: { eigen?: string; keuze: string }, theirs = { eigen: '', keuze: '' }) => ({
    ...record(),
    formatie: { wij: { eigen: '', ...ours }, zij: theirs },
  })

  it('stores a formation from the list and one of his own, and gives them back in the form', async () => {
    await wikipediaGoals()
    await save(withFormations({ keuze: '4-3-3' }, { eigen: '4-1-2-1-2', keuze: 'anders' }))

    expect((await database.db.select().from(matchRecords))[0]).toMatchObject({
      formationOpponent: '4-1-2-1-2',
      formationOurs: '4-3-3',
    })

    const screen = (await findRecordScreen(database.db, matchId))!
    const again = valuesOfRecord(screen.record, screen.goals, screen.squad)

    // The one of the list is that choice, and the one of his own comes back in Anders with its
    // text.
    expect(again.formatie).toEqual({
      wij: { eigen: '', keuze: '4-3-3' },
      zij: { eigen: '4-1-2-1-2', keuze: 'anders' },
    })
    expect(await save(again, t1)).toEqual({ status: 'unchanged' })
  })

  it('stores no formation as empty, and a record may be saved without', async () => {
    await save(record())

    expect((await database.db.select().from(matchRecords))[0]).toMatchObject({
      formationOpponent: null,
      formationOurs: null,
    })

    const screen = (await findRecordScreen(database.db, matchId))!

    expect(valuesOfRecord(screen.record, screen.goals, screen.squad).formatie).toEqual({
      wij: { eigen: '', keuze: '' },
      zij: { eigen: '', keuze: '' },
    })
  })

  it('lets the editors choose both formations of a record the import made, and then the record is theirs', async () => {
    await wikipediaGoals()
    await save(record())
    // As the import of the old fansite leaves it: a derived formation for our team, no editor.
    await database.db.update(matchRecords).set({ formationOurs: '4-4-2', savedBy: null, source: oldSiteRecordSource })

    const screen = (await findRecordScreen(database.db, matchId))!
    const form = valuesOfRecord(screen.record, screen.goals, screen.squad)

    expect(form.formatie.wij).toEqual({ eigen: '', keuze: '4-4-2' })
    expect(
      await save({ ...form, formatie: { wij: { eigen: '', keuze: '4-3-3' }, zij: { eigen: '', keuze: '4-4-2' } } }, t1),
    ).toEqual({ status: 'saved' })

    const [row] = await database.db.select().from(matchRecords)

    expect(row).toMatchObject({
      formationOpponent: '4-4-2',
      formationOurs: '4-3-3',
      savedBy: userId,
      source: oldSiteRecordSource,
    })
    // The import leaves a record with an editor as it is, and the page no longer calls the
    // formation derived (see `matchPageDataOf`).
  })

  it('sees a change of the formation as a change of the record, and takes a formation away again', async () => {
    await wikipediaGoals()
    await save(withFormations({ keuze: '4-3-3' }))

    expect(await save(withFormations({ keuze: '4-4-2' }), t1)).toEqual({ status: 'saved' })
    expect((await database.db.select().from(matchRecords))[0]).toMatchObject({ formationOurs: '4-4-2', savedAt: t1 })
    expect(await save(record(), t1)).toEqual({ status: 'saved' })
    expect((await database.db.select().from(matchRecords))[0]?.formationOurs).toBeNull()
  })
})

describe('the assist of a goal in the record (#2300)', () => {
  const recordWith = (assist: string) =>
    record({
      wij: {
        doelpunt: [
          goal({ assist, minuut: '12', speler: 'wij-9' }),
          goal({ assist: 'wij-9', minuut: '77', speler: 'wij-10' }),
        ],
      },
    })
  const formOf = async () => {
    const screen = (await findRecordScreen(database.db, matchId))!

    return valuesOfRecord(screen.record, screen.goals, screen.squad, screen.match)
  }

  it.each(['geen', 'onbekend'])(
    'gives the choice %s back after a save, and saving again changes nothing',
    async (assist) => {
      expect(await save(recordWith(assist))).toEqual({ status: 'saved' })

      const values = await formOf()

      expect(values.wij.doelpunt.map((row) => row.assist)).toEqual([assist, 'wij-9'])
      expect(await save(values, t1)).toEqual({ status: 'unchanged' })
    },
  )

  it('stores "Geen assist" and sees a change of the choice as a change', async () => {
    await save(recordWith('onbekend'))

    expect(await save(recordWith('geen'), t1)).toEqual({ status: 'saved' })
    expect((await goalsOf()).map((row) => row.noAssist)).toEqual([true, false, false])
  })

  it('keeps "Geen assist" when a player moves and when a row of the players goes', async () => {
    await save(recordWith('geen'))

    const moved = applyRecordButton(await formOf(), {
      direction: 'down',
      kind: 'move',
      number: 1,
      row: 'speler',
      side: 'wij',
    })
    const removed = applyRecordButton(moved.values, { kind: 'remove', number: 14, row: 'speler', side: 'wij' })

    expect(removed.values.wij.doelpunt[0]?.assist).toBe('geen')
    expect(await save(removed.values, t1)).toEqual({ status: 'saved' })
    expect((await goalsOf())[0]?.noAssist).toBe(true)
  })

  it('opens a stored penalty without the mark on "Geen assist", and the next save marks it (#2842)', async () => {
    await save(recordWith('onbekend'))
    await database.db.update(matchGoals).set({ assistAppearanceId: null, noAssist: false, penalty: true })

    const values = await formOf()

    expect(values.wij.doelpunt.map((row) => row.assist)).toEqual(['geen', 'geen'])
    expect(await save(values, t1)).toEqual({ status: 'saved' })
    expect((await goalsOf()).map((row) => [row.penalty, row.noAssist])).toContainEqual([true, true])
    expect((await goalsOf()).filter((row) => row.penalty && !row.noAssist)).toEqual([])
  })

  it('opens a stored goal without an assist and without the mark on "Onbekend"', async () => {
    await wikipediaGoals()

    expect((await formOf()).wij.doelpunt.map((row) => row.assist)).toEqual(['onbekend', 'onbekend'])
  })
})

describe('a red card and a substitution without a minute', () => {
  it('saves them in a record that is klaar, and opens them again without a minute', async () => {
    const values = record({
      wij: {
        kaart: [card({ minuut: '', soort: 'rood', speler: '3' })],
        wissel: [substitution({ erin: '12', eruit: '11', minuut: '' })],
      },
    })

    expect(await save({ ...values, status: 'klaar' })).toEqual({ status: 'saved' })

    const screen = (await findRecordScreen(database.db, matchId))!
    const again = valuesOfRecord(screen.record, screen.goals, screen.squad, screen.match)

    expect((await readMatchRecord(database.db, matchId))?.record.status).toBe('klaar')
    expect(again.wij.kaart).toMatchObject([{ minuut: '', soort: 'rood' }])
    expect(again.wij.wissel).toEqual([{ erin: '12', eruit: '11', extra: '', minuut: '' }])
    expect(checkRecordForm(again, contextOf(screen)).errors).toEqual({})
  })
})

describe('the record as the form reads it', () => {
  it('gives the stored record back as the form it was saved from, so saving it again changes nothing', async () => {
    await wikipediaGoals()

    const values = record({
      wij: {
        kaart: [card({ minuut: '30', speler: '3' })],
        wissel: [substitution({ erin: '12', eruit: '11', extra: '2', minuut: '45' })],
      },
      zij: {
        speler: [{ ...emptyRow('speler'), naam: 'Sibbing', rugnummer: '7' }],
      },
    })

    await save(values)

    const screen = (await findRecordScreen(database.db, matchId))!
    const again = valuesOfRecord(screen.record, screen.goals, screen.squad, screen.match)

    expect(again.wij.wissel).toEqual([{ erin: '12', eruit: '11', extra: '2', minuut: '45' }])
    expect(again.zij.speler).toEqual([{ keuze: '', naam: 'Sibbing', rol: 'basis', rugnummer: '7' }])
    // Wikipedia named the scorers; the record points to them now.
    expect(again.wij.doelpunt.map((row) => row.speler)).toEqual(['wij-9', 'wij-10'])
    expect(checkRecordForm(again, contextOf(screen)).errors).toEqual({})
    expect(await saveRecord(database.db, userId, matchId, checkRecordForm(again, contextOf(screen)).plan!)).toEqual({
      status: 'unchanged',
    })
  })

  it('leaves the number empty for a player of the squad with a number, as the form sends it, and keeps the others (#1996)', async () => {
    // The first player of the squad has no number on the day, so his row has the field.
    const first = squad[0]!.id

    await database.db.update(players).set({ shirtNumber: null }).where(eq(players.id, first))
    squad = squad.map((player) => (player.id === first ? { ...player, shirtNumber: null } : player))

    const rows = record().wij.speler.map((row, index) => (index === 0 ? { ...row, rugnummer: '77' } : row))
    const values = record({
      wij: { speler: rows },
      zij: { speler: [{ ...emptyRow('speler'), naam: 'Sibbing', rol: 'basis', rugnummer: '5' }] },
    })

    await save(values)

    const screen = (await findRecordScreen(database.db, matchId))!
    const again = valuesOfRecord(screen.record, screen.goals, screen.squad)

    expect(again.wij.speler.map((row) => row.rugnummer)).toEqual(['77', ...Array.from({ length: 13 }, () => '')])
    expect(again.zij.speler.map((row) => row.rugnummer)).toEqual(['5'])
  })

  it('keeps a goal and a yellow card without a minute empty, and saving the form again changes nothing', async () => {
    await wikipediaGoals()

    await save(
      record({
        wij: {
          doelpunt: [goal({ minuut: '', speler: 'wij-9' }), goal({ assist: 'wij-9', minuut: '77', speler: 'wij-10' })],
          kaart: [card({ minuut: '', speler: '3' })],
        },
      }),
    )

    const screen = (await findRecordScreen(database.db, matchId))!
    const again = valuesOfRecord(screen.record, screen.goals, screen.squad)

    expect(again.wij.kaart.map((row) => row.minuut)).toEqual([''])
    expect(again.wij.doelpunt.map((row) => row.minuut)).toEqual(['77', ''])
    expect((await database.db.select().from(matchCards))[0]).toMatchObject({ minute: null, stoppageMinutes: null })
    expect(await saveRecord(database.db, userId, matchId, checkRecordForm(again, contextOf(screen)).plan!)).toEqual({
      status: 'unchanged',
    })
  })

  it('reads the players of a record in the order of the form, which the pitch of the page of the match needs', async () => {
    const whole = record().wij.speler
    // The line-up is the order the pitch draws: the goalkeeper first, then the rows of the
    // formation. Here it is the opposite of the order of the shirt numbers, bench after.
    const reversed = [...whole.slice(0, 11).toReversed(), ...whole.slice(11)]

    await save(record({ wij: { speler: reversed } }))

    const readOurs = async () =>
      (await readMatchRecord(database.db, matchId))!.appearances
        .filter((player) => player.ours)
        .map((player) => player.shirtNumber)
    const first = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 12, 13, 14]

    expect(await readOurs()).toEqual(first)

    // A new save puts the players in the new order, also when the old rows are replaced.
    await save(record({ wij: { speler: [...reversed.slice(1, 11), reversed[0]!, ...reversed.slice(11)] } }), t1)

    expect(await readOurs()).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 11, 12, 13, 14])

    // The form gets the same order back.
    const screen = (await findRecordScreen(database.db, matchId))!
    const numberOf = (row: Row) => screen.squad.find((player) => String(player.id) === row.keuze)?.shirtNumber

    expect(valuesOfRecord(screen.record, screen.goals, screen.squad).wij.speler.map(numberOf)).toEqual([
      10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 11, 12, 13, 14,
    ])
  })

  it('starts a match without a record with eleven empty players and the goals of Wikipedia by name', async () => {
    await wikipediaGoals()

    const screen = (await findRecordScreen(database.db, matchId))!
    const values = valuesOfRecord(screen.record, screen.goals, screen.squad)

    expect(values.wij.speler).toHaveLength(11)
    expect(values.wij.doelpunt.map((row) => row.naam)).toEqual(['Speler 9', 'Speler 10'])
    expect(values.zij.doelpunt.map((row) => row.naam)).toEqual(['Sibbing'])
    expect(values.status).toBe('bezig')
  })

  it('has a screen only for a match that was played or is being played', async () => {
    const [values] = await withClubs(database.db, [
      {
        ...played,
        goalsAgainst: null,
        goalsFor: null,
        matchDate: '2026-11-07',
        round: 'Speelronde 12',
        status: 'postponed',
      },
    ])
    const [postponed] = await database.db.insert(matches).values(values!).$returningId()

    expect(await findRecordScreen(database.db, postponed?.id ?? 0)).toBeUndefined()
    expect(await findRecordScreen(database.db, 999_999)).toBeUndefined()
  })
})

describe('a match that is still being played', () => {
  /** The record of the match as an editor saves it while it is played: bezig. */
  const bezig = (): RecordValues => ({ ...record(), status: 'bezig' })
  const day = new Date('2026-10-31T19:00:00Z')
  const live: Omit<NewMatch, 'clubId'> = {
    ...played,
    goalsAgainst: null,
    goalsFor: null,
    status: 'scheduled',
  }

  /** Turns the match of the test into one that is being played, as the checks see it. */
  async function beginMatch(overrides: Partial<typeof live> = {}) {
    await database.db
      .update(matches)
      .set({ ...live, ...overrides })
      .where(eq(matches.id, matchId))

    seen = { ...live, ...overrides } as never
  }

  it('has a screen from its day, and not before', async () => {
    await beginMatch()

    expect((await findRecordScreen(database.db, matchId, day))?.match.status).toBe('scheduled')
    // The day begins at midnight in the Netherlands: 23:00 in UTC, the clocks being back.
    expect(await findRecordScreen(database.db, matchId, new Date('2026-10-30T22:59:00Z'))).toBeUndefined()
    expect(await findRecordScreen(database.db, matchId, new Date('2026-10-30T23:00:00Z'))).toBeDefined()
  })

  it('saves a record that is bezig, keeps the goals out of the match, and gives no result to the match', async () => {
    await beginMatch()

    const plan = checked(bezig())

    expect(await saveRecord(database.db, userId, matchId, plan, t0)).toEqual({ status: 'saved' })
    expect((await goalsOf()).length).toBe(3)
    expect((await edits())[0]).toMatchObject({ goalsEdited: true, resultEdited: false })
    expect((await database.db.select().from(matches).where(eq(matches.id, matchId)))[0]).toMatchObject({
      goalsAgainst: null,
      goalsFor: null,
      resultSetAt: null,
      status: 'scheduled',
    })
    expect((await readMatchRecord(database.db, matchId))?.record.status).toBe('bezig')
  })

  it('does not let a record be klaar before the match is over', async () => {
    await beginMatch()

    const found = checkRecordForm(record(), { match: seen, squad })

    expect(Object.values(found.errors).join(' ')).toContain('De wedstrijd is nog niet afgelopen')
    expect(found.plan?.status).toBe('klaar')
  })

  it('is not "to check" in the list, and has a status for the list', async () => {
    await beginMatch()
    await save(bezig())

    expect((await listAdminMatches(database.db, '2026/27', day)).rows[0]).toMatchObject({
      goalsFor: null,
      live: true,
      recordable: true,
      recordStatus: 'bezig',
      recordToCheck: false,
    })
    // Before the kick-off the record is there, but the match is not live.
    expect((await listAdminMatches(database.db, '2026/27', new Date('2026-10-31T10:00:00Z'))).rows[0]).toMatchObject({
      live: false,
      recordable: true,
    })
  })

  describe('finishMatch', () => {
    it('gives the match the result as an entry of the editors, logs it, and leaves the record bezig', async () => {
      await beginMatch()
      await save(bezig())

      expect(await finishMatch(database.db, userId, matchId, { goalsAgainst: 1, goalsFor: 2 }, t1)).toBe('done')

      expect((await database.db.select().from(matches).where(eq(matches.id, matchId)))[0]).toMatchObject({
        goalsAgainst: 1,
        goalsFor: 2,
        resultSetAt: t1,
        status: 'played',
      })
      expect((await edits())[0]).toMatchObject({ goalsEdited: true, reason: 'Wedstrijd afgelopen', resultEdited: true })
      expect(markedParts((await edits())[0]!)).toEqual(['result', 'goals'])
      expect((await readMatchRecord(database.db, matchId))?.record.status).toBe('bezig')
      expect((await goalsOf()).length).toBe(3)
      expect((await log()).at(-1)).toMatchObject({
        action: 'match.edit',
        detail: 'Uitslag: sc Heerenveen 2–1 N.E.C.',
        itemId: matchId,
        reason: 'Wedstrijd afgelopen',
        userId,
      })
    })

    it('takes the result the editor changed, and then the usual rules apply: the goals must add up', async () => {
      await beginMatch()
      await save(bezig())
      await finishMatch(database.db, userId, matchId, { goalsAgainst: 1, goalsFor: 3 }, t1)

      const screen = await findRecordScreen(database.db, matchId)
      const found = checkRecordForm(valuesOfRecord(screen?.record, screen?.goals ?? [], squad), contextOf(screen!))

      expect(found.errors).not.toEqual({})
      expect(Object.values(found.errors).join(' ')).toContain('De doelpunten geven 2–1 en de uitslag is 3–1')
    })

    it('lets a change of Wikipedia that waited for the result go, and keeps a mark of the result once', async () => {
      await beginMatch()
      await save(bezig())
      await database.db.insert(matchChanges).values({
        changed: 'uitslag',
        class: 'suspicious',
        competition: 'Eredivisie',
        firstSeenAt: t0,
        lastSeenAt: t0,
        matchId,
        newValue: 'x',
        oldValue: 'y',
        part: 'result',
        reason: 'wijkt af van de invoer van de redactie',
        round: 'Speelronde 11',
        season: '2026/27',
        status: 'pending',
      })

      await finishMatch(database.db, userId, matchId, { goalsAgainst: 1, goalsFor: 2 }, t1)

      expect((await database.db.select().from(matchChanges))[0]).toMatchObject({
        resolution: 'replaced',
        status: 'rejected',
      })
      expect(await edits()).toHaveLength(1)
    })

    it('writes nothing when the import was first, or the match has no record, or there is no such match', async () => {
      await beginMatch()
      await save(bezig())
      // The import took the result over before the editor used the button.
      await database.db
        .update(matches)
        .set({ goalsAgainst: 1, goalsFor: 2, status: 'played' })
        .where(eq(matches.id, matchId))

      const before = (await log()).length

      expect(await finishMatch(database.db, userId, matchId, { goalsAgainst: 5, goalsFor: 5 }, t1)).toBe('not-live')
      expect((await database.db.select().from(matches).where(eq(matches.id, matchId)))[0]).toMatchObject({
        goalsAgainst: 1,
        goalsFor: 2,
      })
      expect(await finishMatch(database.db, userId, 999_999, { goalsAgainst: 0, goalsFor: 0 }, t1)).toBe('missing')
      expect((await log()).length).toBe(before)

      await database.db.delete(matchRecords)
      await database.db.update(matches).set(live).where(eq(matches.id, matchId))
      expect(await finishMatch(database.db, userId, matchId, { goalsAgainst: 0, goalsFor: 0 }, t1)).toBe('not-live')
    })

    it('undoes with the entry of the match: back to a match that is not played, with its goals', async () => {
      await beginMatch()
      await save(bezig())
      await finishMatch(database.db, userId, matchId, { goalsAgainst: 1, goalsFor: 2 }, t1)

      expect(await undoEntry(database.db, userId, matchId, 'Per ongeluk', t1)).toBe('done')
      expect((await database.db.select().from(matches).where(eq(matches.id, matchId)))[0]).toMatchObject({
        goalsAgainst: null,
        goalsFor: null,
        status: 'scheduled',
      })
    })
  })
})

describe('the list', () => {
  it('has the status of the record, and "to check" for a record that was klaar and no longer fits the result', async () => {
    await wikipediaGoals()
    await save(record())

    const now = new Date('2026-11-02T12:00:00Z')

    expect((await listAdminMatches(database.db, '2026/27', now)).rows[0]).toMatchObject({
      recordStatus: 'klaar',
      recordToCheck: false,
    })

    // Wikipedia puts another score on the page: the record stays, and the list says check.
    await database.db.update(matches).set({ goalsFor: 3 }).where(eq(matches.id, matchId))

    expect((await listAdminMatches(database.db, '2026/27', now)).rows[0]).toMatchObject({
      recordStatus: 'klaar',
      recordToCheck: true,
    })
    expect([...(await listRecordsToCheck(database.db, [{ id: matchId, recordStatus: 'klaar' }]))]).toEqual([matchId])
    expect((await database.db.select().from(matchRecords))[0]?.status).toBe('klaar')
    // The start page counts it (#1077), and not a record nobody saved, as the old fansite's.
    expect(await countRecordsToCheck(database.db)).toEqual({ seasons: ['2026/27'], total: 1 })
    await database.db.update(matchRecords).set({ savedBy: null })
    expect(await countRecordsToCheck(database.db)).toEqual({ seasons: [], total: 0 })
    await database.db.update(matchRecords).set({ savedBy: userId })

    // A record that is bezig is never "to check".
    await database.db.update(matchRecords).set({ status: 'bezig' })

    expect([...(await listRecordsToCheck(database.db, [{ id: matchId, recordStatus: 'bezig' }]))]).toEqual([])
    expect(await countRecordsToCheck(database.db)).toEqual({ seasons: [], total: 0 })
  })

  it('counts a record whose goal lost its link to the line-up, as after an import that replaced it (#1077)', async () => {
    await wikipediaGoals()
    await save(record())

    expect(await countRecordsToCheck(database.db)).toEqual({ seasons: [], total: 0 })

    await database.db.update(matchGoals).set({ appearanceId: null, assistAppearanceId: null })

    expect(await countRecordsToCheck(database.db)).toEqual({ seasons: ['2026/27'], total: 1 })
  })

  it('has no record for a match without one', async () => {
    expect((await listAdminMatches(database.db, '2026/27', t0)).rows[0]).toMatchObject({
      recordStatus: null,
      recordToCheck: false,
    })
  })
})

describe('the completeness of the squad after a change of a record (#1675)', () => {
  const rated = async () => (await database.db.select().from(squadCompleteness)).map((row) => row.season)
  const forget = () => database.pool.query('DELETE FROM squad_completeness')

  it('is worked out again when a record is saved', async () => {
    await forget()
    await save(record())

    expect(await rated()).toEqual(['2026/27'])
  })

  it('is worked out again when a record is removed and the goals come back', async () => {
    await wikipediaGoals()
    await save(record())
    await forget()
    await removeRecord(database.db, userId, matchId, 'Het was een proef', t1)

    expect(await rated()).toEqual(['2026/27'])
  })
})

describe('removeRecord', () => {
  it('removes the rows of the record, puts the goals back as they were, and logs the reason', async () => {
    await wikipediaGoals()
    await save(record({ wij: { wissel: [substitution({ erin: '12', eruit: '11', minuut: '60' })] } }))

    await database.db.insert(matchShootoutKicks).values({ matchId, ours: false, outcome: 'raak', round: 1 })

    expect(await removeRecord(database.db, userId, matchId, 'Het was een proef', t1)).toBe('done')
    expect(await database.db.select().from(matchRecords)).toHaveLength(0)
    expect(await database.db.select().from(matchShootoutKicks)).toHaveLength(0)
    expect(await database.db.select().from(matchAppearances)).toHaveLength(0)
    expect(await database.db.select().from(matchSubstitutions)).toHaveLength(0)
    expect(await edits()).toHaveLength(0)
    expect((await goalsOf()).map((row) => [row.sourceName, row.appearanceId, row.assistAppearanceId])).toEqual([
      ['Speler 9', null, null],
      ['Sibbing', null, null],
      ['Speler 10', null, null],
    ])
    expect((await log()).at(-1)).toMatchObject({
      action: 'match.undo',
      detail: 'Wedstrijdgegevens weggehaald; doelpunten teruggezet',
      itemId: matchId,
      reason: 'Het was een proef',
      userId,
    })
  })

  it('says there was nothing to remove, or no such match, and leaves goals that Wikipedia took over', async () => {
    expect(await removeRecord(database.db, userId, matchId, 'Niets', t1)).toBe('none')
    expect(await removeRecord(database.db, userId, 999_999, 'Niets', t1)).toBe('missing')
    expect(await log()).toHaveLength(0)

    await wikipediaGoals()
    await save(record())
    // Wikipedia has the same goals now: the import cleared the marker and follows the page.
    await database.db.delete(matchEdits)
    await removeRecord(database.db, userId, matchId, 'Weg', t1)

    expect((await goalsOf()).map((row) => row.sourceName)).toEqual(['Speler 9', 'Sibbing', 'Speler 10'])
    expect((await log()).at(-1)?.detail).toBe('Wedstrijdgegevens weggehaald')
  })
})

describe('a chosen person for a scorer of the opponent without a line-up (#2392)', () => {
  const sibbing = async () => (await goalsOf()).find((one) => one.sourceName === 'Sibbing')
  const choose = async () => {
    const [chosen] = await database.db.insert(persons).values({ name: 'Iemand Anders' }).$returningId()

    await saveScorerChoice(database.db, { matchId, name: 'Sibbing', personId: chosen!.id, userId: null })

    return chosen!.id
  }

  it('keeps the person when the editor changes the minute of the goal', async () => {
    await save(record())
    const personId = await choose()
    const screen = (await findRecordScreen(database.db, matchId, t1))!
    const values = valuesOfRecord(screen.record, screen.goals, screen.squad, screen.match)
    const moved = {
      ...values,
      zij: { ...values.zij, doelpunt: values.zij.doelpunt.map((row) => ({ ...row, minuut: '41' })) },
    }

    expect(await save(moved, t1)).toEqual({ status: 'saved' })
    expect(await sibbing()).toMatchObject({ minute: 41, personId })
  })

  it('refuses a form that was open before the choice', async () => {
    await save(record())
    const basis = recordBasis(await readMatchRecord(database.db, matchId))

    await choose()

    expect(await saveRecord(database.db, userId, matchId, checked(record()), t1, basis)).toEqual({ status: 'stale' })
  })

  it('keeps the person when the record is removed and the goals of before come back', async () => {
    await wikipediaGoals()
    await save(record())
    const personId = await choose()

    expect(await removeRecord(database.db, userId, matchId, 'Het was een proef', t1)).toBe('done')
    expect(await sibbing()).toMatchObject({ personId })
  })

  it('counts again for goals the editor did not edit, after the choice of a row of the record', async () => {
    await save(
      record({
        zij: {
          doelpunt: [goal({ minuut: '40', speler: 'zij-1' })],
          speler: [{ ...emptyRow('speler'), naam: 'Sibbing', rol: 'basis', rugnummer: '7' }],
        },
      }),
    )
    const personId = await choose()
    const [ofRow] = await database.db.insert(persons).values({ name: 'Van De Regel' }).$returningId()
    const clubId = (await findRecordScreen(database.db, matchId, t1))!.match.clubId

    await saveOpponentChoice(database.db, { clubId, name: 'Sibbing', personId: ofRow!.id, userId: null })
    // The choice of the row goes before the choice for the scorer.
    expect(await sibbing()).toMatchObject({ personId: ofRow!.id })

    // Wikipedia has the same goals now: the import cleared the marker.
    await database.db.delete(matchEdits)

    expect(await removeRecord(database.db, userId, matchId, 'Weg', t1)).toBe('done')
    expect(await sibbing()).toMatchObject({ personId })
  })
})

describe('the match with a record', () => {
  it('knows it has a record, for the form of the match', async () => {
    expect((await findMatch(database.db, matchId))?.hasRecord).toBe(false)
    await save(record())
    expect((await findMatch(database.db, matchId))?.hasRecord).toBe(true)
  })

  it('keeps the goals and their marker when the entry of the match is taken away', async () => {
    await wikipediaGoals()
    await saveEntry(
      database.db,
      userId,
      matchId,
      {
        facts: noFacts,
        goals: [],
        kickoff: { dateText: null, kickoffAt: new Date('2026-10-31T18:00:00Z'), matchDate: '2026-10-31' },
        result: playedResult,
      },
      'Aftrap is anders',
      t0,
    )
    await save(record(), t1)

    expect(await undoEntry(database.db, userId, matchId, 'Terug', t1)).toBe('done')
    expect(markedParts((await edits())[0]!)).toEqual(['goals'])
    expect((await database.db.select().from(matches))[0]?.kickoffAt).toEqual(new Date('2026-10-31T17:45:00Z'))
    expect((await goalsOf()).every((row) => row.appearanceId !== null || row.sourceName === 'Sibbing')).toBe(true)

    // Nothing else is left to take away: the goals belong to the record.
    expect(await undoEntry(database.db, userId, matchId, 'Nog een keer', t1)).toBe('none')
  })
})

describe('findPreviousLineUp', () => {
  /** A match of another date, with an opponent that tells which one it is. */
  async function addMatch(more: Partial<Omit<NewMatch, 'clubId'>> & { matchDate: string }) {
    const base = {
      ...played,
      goalsAgainst: 0,
      goalsFor: 0,
      kickoffAt: new Date(`${more.matchDate}T15:00:00Z`),
      round: `Speelronde ${more.opponent}`,
      ...more,
    }
    const [values] = await withClubs(database.db, [base])
    const [inserted] = await database.db.insert(matches).values(values!).$returningId()

    return { id: inserted?.id ?? 0, row: base }
  }

  /** A line-up of ours with made-up names, typed as players who are not in the squad. */
  const named = (prefix: string): Row[] =>
    Array.from({ length: 13 }, (_nothing, index) => ({
      ...emptyRow('speler', index),
      keuze: otherPlayer,
      naam: `${prefix} ${index + 1}`,
      rol: index === 0 ? 'aanvoerder' : index < 11 ? 'basis' : 'bank',
      rugnummer: String(index + 1),
    }))

  /** Saves a record with this line-up for a match, as the form would. */
  async function lineUp(match: Awaited<ReturnType<typeof addMatch>>, speler: Row[], formation = '4-3-3') {
    const values: RecordValues = {
      bron: '',
      formatie: { wij: { eigen: '', keuze: formation }, zij: noFormation() },
      ruststand: { wij: '', zij: '' },
      status: 'bezig',
      tegenstander: 'nee',
      wij: { ...emptySide(), speler },
      zij: emptySide(),
    }
    const found = checkRecordForm(values, {
      match: { ...match.row, extraTime: false, penaltiesAgainst: null, penaltiesFor: null } as never,
      squad,
    })

    expect(found.plan).toBeDefined()
    await saveRecord(database.db, userId, match.id, found.plan as RecordPlan, t0)
  }

  const here = () => ({ id: matchId, kickoffAt: played.kickoffAt ?? null, matchDate: played.matchDate })

  it('takes the most recent earlier match with a line-up, over seasons, and skips one without', async () => {
    const earlier = await addMatch({ matchDate: '2026-08-01', opponent: 'Eerste Tegenstander', season: '2026/27' })
    const lastSeason = await addMatch({ matchDate: '2025-09-14', opponent: 'Oude Tegenstander', season: '2025/26' })
    const withoutRecord = await addMatch({ matchDate: '2026-10-10', opponent: 'Zonder Gegevens', season: '2026/27' })
    const afterwards = await addMatch({ matchDate: '2026-11-20', opponent: 'Latere Tegenstander', season: '2026/27' })

    await lineUp(lastSeason, named('Vorig'))
    await lineUp(afterwards, named('Later'))

    const found = await findPreviousLineUp(database.db, here(), squad)

    expect(withoutRecord.id).toBeGreaterThan(0)
    expect(found?.label).toBe('Oude Tegenstander, 14 september 2025')
    expect(found?.formatie).toEqual({ eigen: '', keuze: '4-3-3' })
    expect(found?.speler).toHaveLength(13)

    await lineUp(earlier, named('Eerder'), '4-4-2')

    expect((await findPreviousLineUp(database.db, here(), squad))?.label).toBe('Eerste Tegenstander, 1 augustus 2026')
    expect((await findPreviousLineUp(database.db, here(), squad))?.formatie.keuze).toBe('4-4-2')
  })

  describe('the numbers of the day of this match (#1122)', () => {
    /** Our players as the form has them: chosen from the squad, with the number they wore. */
    const ownRows = (wore: (player: RecordSquadPlayer) => string): Row[] =>
      squad.slice(0, 13).map((player, index) => ({
        ...emptyRow('speler', index),
        keuze: String(player.id),
        rol: index === 0 ? 'aanvoerder' : index < 11 ? 'basis' : 'bank',
        rugnummer: wore(player),
      }))
    const numberOf = (rows: Row[] | undefined, name: string) =>
      rows?.find((row) => row.keuze === String(squad.find((player) => player.name === name)?.id))?.rugnummer

    /** The previous match: Speler 9 wore 29 in it, and the others their numbers. */
    async function previousWithOldNumber() {
      const previous = await addMatch({ matchDate: '2026-08-01', opponent: 'Eerste Tegenstander', season: '2026/27' })

      await lineUp(
        previous,
        ownRows((player) => (player.name === 'Speler 9' ? '29' : String(player.shirtNumber))),
      )
      await database.db.update(players).set({ shirtNumber: 9 }).where(eq(players.sourceName, 'Speler 9'))
    }

    it('gives a player the number of the squad on the day of this match, not the one of the previous match', async () => {
      await previousWithOldNumber()
      // Speler 9 has had number 9 since 1 October, and this match is on 31 October.
      await database.pool.query(
        "UPDATE players SET previous_shirt_number = 29, shirt_number_from = '2026-10-01' WHERE name = 'Speler 9'",
      )

      const found = await findPreviousLineUp(database.db, here(), await readSquad(database.db, '2026/27', '2026-10-31'))

      expect(numberOf(found?.speler, 'Speler 9')).toBe('9')
      expect(numberOf(found?.speler, 'Speler 1')).toBe('1')
    })

    it('keeps the old number for a match before the day from which the new one counts', async () => {
      await previousWithOldNumber()
      // The new number counts from 1 December: on 31 October he still wears 29.
      await database.pool.query(
        "UPDATE players SET previous_shirt_number = 29, shirt_number_from = '2026-12-01' WHERE name = 'Speler 9'",
      )

      const found = await findPreviousLineUp(database.db, here(), await readSquad(database.db, '2026/27', '2026-10-31'))

      expect(numberOf(found?.speler, 'Speler 9')).toBe('29')
    })

    it('keeps the number of the previous match for a player the squad gives no number', async () => {
      const previous = await addMatch({ matchDate: '2026-08-01', opponent: 'Eerste Tegenstander', season: '2026/27' })

      await lineUp(previous, [...ownRows((player) => String(player.shirtNumber)).slice(0, 12), named('Gast')[12]!])
      await database.pool.query("UPDATE players SET shirt_number = NULL WHERE name = 'Speler 2'")

      const found = await findPreviousLineUp(database.db, here(), await readSquad(database.db, '2026/27', '2026-10-31'))

      expect(numberOf(found?.speler, 'Speler 2')).toBe('2')
      // The player the record added to the squad has his number from it.
      expect(found?.speler.at(-1)?.rugnummer).toBe('13')
    })
  })

  it('has nothing for the first match, and for a match where only later ones have a line-up', async () => {
    const afterwards = await addMatch({ matchDate: '2026-11-20', opponent: 'Latere Tegenstander', season: '2026/27' })

    await lineUp(afterwards, named('Later'))

    expect(await findPreviousLineUp(database.db, here(), squad)).toBeUndefined()
  })

  it('does not take a match of the same day unless its kick-off is earlier', async () => {
    const sameDay = await addMatch({
      kickoffAt: new Date('2026-10-31T12:00:00Z'),
      matchDate: '2026-10-31',
      opponent: 'Eerder Die Dag',
      season: '2026/27',
    })
    const later = await addMatch({
      kickoffAt: new Date('2026-10-31T20:00:00Z'),
      matchDate: '2026-10-31',
      opponent: 'Later Die Dag',
      season: '2026/27',
    })

    await lineUp(sameDay, named('Vroeg'))
    await lineUp(later, named('Laat'))

    expect((await findPreviousLineUp(database.db, here(), squad))?.label).toBe('Eerder Die Dag, 31 oktober 2026')
  })

  it('gives a player who is not in the squad back as Andere speler, with his name and number and his role', async () => {
    const previous = await addMatch({ matchDate: '2026-09-01', opponent: 'Eerste Tegenstander', season: '2026/27' })

    await lineUp(previous, named('Gast'))

    const found = await findPreviousLineUp(database.db, here(), squad)

    expect(found?.speler[0]).toEqual({
      keuze: otherPlayer,
      naam: 'Gast 1',
      rol: 'aanvoerder',
      rugnummer: '1',
    })
    expect(found?.speler.map((row) => row.rol)).toEqual(['aanvoerder', ...Array(10).fill('basis'), 'bank', 'bank'])
  })

  it('gives a player of the squad back as a choice from the squad, and takes nothing but the line-up', async () => {
    const previous = await addMatch({ matchDate: '2026-09-01', opponent: 'Eerste Tegenstander', season: '2026/27' })
    const rows = squad.slice(0, 11).map((player, index) => ({
      ...emptyRow('speler', index),
      keuze: String(player.id),
      rol: index === 0 ? 'aanvoerder' : 'basis',
    }))

    await lineUp(previous, rows)

    const found = await findPreviousLineUp(database.db, here(), squad)

    expect(found?.speler.map((row) => row.keuze)).toEqual(squad.slice(0, 11).map((player) => String(player.id)))
    expect(found?.speler.every((row) => row.naam === '')).toBe(true)
    expect(Object.keys(found ?? {}).toSorted()).toEqual(['formatie', 'label', 'speler'])
  })

  it('leaves the row of a player who left the squad since empty, with his role and without a number (#1997)', async () => {
    const previous = await addMatch({ matchDate: '2026-09-01', opponent: 'Eerste Tegenstander', season: '2026/27' })
    const rows = squad.slice(0, 13).map((player, index) => ({
      ...emptyRow('speler', index),
      keuze: String(player.id),
      rol: index === 0 ? 'aanvoerder' : index < 11 ? 'basis' : 'bank',
      rugnummer: String(player.shirtNumber),
    }))

    await lineUp(previous, rows)
    await database.db
      .update(players)
      .set({ inSquad: false })
      .where(inArray(players.sourceName, ['Speler 1', 'Speler 5', 'Speler 12']))

    const found = await findPreviousLineUp(database.db, here(), await readSquad(database.db, '2026/27', '2026-10-31'))

    expect(found?.speler).toHaveLength(13)
    expect(found?.speler[0]).toEqual({ ...emptyRow('speler', 0), rol: 'aanvoerder' })
    expect(found?.speler[4]).toEqual({ ...emptyRow('speler', 4), rol: 'basis' })
    expect(found?.speler[11]).toEqual({ ...emptyRow('speler', 11), rol: 'bank' })
    expect(found?.speler[1]).toMatchObject({ keuze: String(squad[1]?.id), rugnummer: '2' })
  })
})

describe('a player who left the squad (#1997)', () => {
  const leave = (name: string) =>
    database.db.update(players).set({ inSquad: false }).where(eq(players.sourceName, name))

  it('stays the chosen player of his row in a saved record, which saves as it is', async () => {
    await save(record())
    await leave('Speler 2')

    const screen = await findRecordScreen(database.db, matchId)
    const values = valuesOfRecord(screen?.record, screen?.goals ?? [], screen?.squad ?? [], screen?.match)
    const two = String(squad[1]?.id)

    expect(values.wij.speler[1]).toMatchObject({ keuze: two, naam: '' })
    expect(squadChoicesForRow(values, 1, screen?.squad ?? []).map((player) => String(player.id))).toContain(two)
    expect(await save(values, t1)).toEqual({ status: 'unchanged' })
  })

  it('is linked to his own row when the editor types his name as Andere speler', async () => {
    const [gone] = await database.db
      .insert(players)
      .values({ inSquad: false, searchTerm: 'Speler', season: '2026/27', shirtNumber: 15, sourceName: 'Speler 15' })
      .$returningId()
    const rows = record().wij.speler.map((row) => ({ ...row }))

    rows[13] = { ...emptyRow('speler'), keuze: otherPlayer, naam: 'Speler 15', rol: 'bank', rugnummer: '' }
    expect(await save(record({ wij: { speler: rows } }))).toEqual({ status: 'saved' })

    const all = await database.db.select().from(players)
    const appearance = (await database.db.select().from(matchAppearances)).find((one) => one.sourceName === 'Speler 15')

    expect(all.filter((player) => player.source === 'wedstrijdgegevens')).toEqual([])
    expect(all.filter((player) => player.sourceName === 'Speler 15')).toHaveLength(1)
    expect(appearance?.playerId).toBe(gone?.id)
  })
})

describe('findPreviousOpponentLineUp (#1543)', () => {
  // The clubs stay between tests, and so would a squad another test gave one.
  beforeEach(() => database.pool.query('DELETE FROM club_squad_players'))

  /** A match against the club of the match of the tests, on another day, with a record. */
  async function meeting(
    more: Partial<Omit<NewMatch, 'clubId'>> & { matchDate: string; season: string },
    zij: Row[] | undefined,
    formation = '4-4-2',
  ) {
    const [values] = await withClubs(database.db, [
      {
        ...played,
        goalsAgainst: 0,
        goalsFor: 0,
        kickoffAt: new Date(`${more.matchDate}T15:00:00Z`),
        round: `Speelronde ${more.matchDate}`,
        ...more,
      },
    ])
    const [inserted] = await database.db.insert(matches).values(values!).$returningId()
    const id = inserted?.id ?? 0
    const recorded: RecordValues = {
      bron: '',
      formatie: { wij: noFormation(), zij: { eigen: '', keuze: formation } },
      ruststand: { wij: '', zij: '' },
      status: 'bezig',
      tegenstander: 'nee',
      wij: emptySide(),
      zij: { ...emptySide(), speler: zij ?? [] },
    }
    const found = checkRecordForm(recorded, {
      match: { ...values!, extraTime: false, penaltiesAgainst: null, penaltiesFor: null } as never,
      squad,
    })

    expect(found.plan).toBeDefined()
    await saveRecord(database.db, userId, id, found.plan as RecordPlan, t0)
  }

  const rows = (prefix: string): Row[] =>
    Array.from({ length: 13 }, (_nothing, index) => ({
      ...emptyRow('speler', index),
      naam: `${prefix} ${index + 1}`,
      rol: index === 0 ? 'aanvoerder' : index < 11 ? 'basis' : 'bank',
      rugnummer: String(index + 1),
    }))
  const current = async () => {
    const [row] = await database.db.select().from(matches).where(eq(matches.id, matchId))

    return row!
  }

  it('takes the names, numbers, roles and formation of the latest meeting with a line-up, in any competition', async () => {
    await meeting({ competition: 'KNVB Beker', matchDate: '2026-09-01', season: '2026/27' }, rows('Vroeger'))
    await meeting({ matchDate: '2026-10-01', round: 'Zonder', season: '2026/27' }, undefined)
    await meeting({ matchDate: '2026-12-01', round: 'Later', season: '2026/27' }, rows('Later'))

    const found = await findPreviousOpponentLineUp(database.db, await current())

    expect(found?.label).toBe('N.E.C., 1 september 2026')
    expect(found?.formatie).toEqual({ eigen: '', keuze: '4-4-2' })
    expect(found?.speler).toHaveLength(13)
    expect(found?.speler[0]).toEqual({ keuze: '', naam: 'Vroeger 1', rol: 'aanvoerder', rugnummer: '1' })
    expect(found?.speler[12]).toMatchObject({ naam: 'Vroeger 13', rol: 'bank' })
  })

  it('has nothing without an earlier meeting, and none from a match against another club', async () => {
    expect(await findPreviousOpponentLineUp(database.db, await current())).toBeUndefined()

    await meeting({ matchDate: '2026-09-01', opponent: 'Andere Club', season: '2026/27' }, rows('Anders'))

    expect(await findPreviousOpponentLineUp(database.db, await current())).toBeUndefined()
  })

  it('counts a meeting of two seasons ago and not one of three', async () => {
    await meeting({ matchDate: '2024-09-01', season: '2024/25' }, rows('Oud'))

    expect((await findPreviousOpponentLineUp(database.db, await current()))?.label).toBe('N.E.C., 1 september 2024')

    await database.db.delete(matches).where(eq(matches.matchDate, '2024-09-01'))
    await meeting({ matchDate: '2023-09-01', season: '2023/24' }, rows('Te oud'))

    expect(await findPreviousOpponentLineUp(database.db, await current())).toBeUndefined()
  })

  it('leaves the place empty, with its role, of a player who is not in the known squad any more', async () => {
    await meeting({ matchDate: '2026-09-01', season: '2026/27' }, rows('Speler'))

    const { clubId } = await current()

    await database.db
      .insert(clubSquadPlayers)
      .values(
        [1, 2, 3, 12].map((number) => ({ clubId: clubId ?? 0, readAt: new Date(t0), sourceName: `speler  ${number}` })),
      )

    const found = await findPreviousOpponentLineUp(database.db, await current())

    expect(found?.speler).toHaveLength(13)
    expect(found?.speler[0]).toMatchObject({ naam: 'Speler 1', rol: 'aanvoerder' })
    expect(found?.speler[3]).toEqual({ ...emptyRow('speler', 3), rol: 'basis' })
    expect(found?.speler[11]).toMatchObject({ naam: 'Speler 12', rol: 'bank' })
    expect(found?.speler[12]).toEqual({ ...emptyRow('speler', 12), rol: 'bank' })
  })
})

describe('the number a player wore on the day of a match (#1076)', () => {
  /** Speler 9 wore 29 until 14 November, and 9 from then on. */
  const changeNumber = () =>
    database.pool.query(
      "UPDATE players SET previous_shirt_number = 29, shirt_number_from = '2026-11-14' WHERE name = 'Speler 9'",
    )
  const numberOfNine = (rows: readonly { name: string; shirtNumber: null | number }[]) =>
    rows.find((row) => row.name === 'Speler 9')?.shirtNumber

  it('works out the number from the day: the previous one before it, the current one on and after it', () => {
    const player = { previousShirtNumber: 29, shirtNumber: 9, shirtNumberFrom: '2026-11-14' }

    expect(shirtNumberOn('2026-11-13', player)).toBe(29)
    expect(shirtNumberOn('2026-11-14', player)).toBe(9)
    expect(shirtNumberOn('2026-12-01', player)).toBe(9)
    expect(shirtNumberOn(undefined, player)).toBe(9)
    expect(shirtNumberOn('2026-01-01', { previousShirtNumber: null, shirtNumber: 9, shirtNumberFrom: null })).toBe(9)
  })

  it('gives the squad the previous number for a match before the day, in the order of the numbers', async () => {
    await changeNumber()

    const before = await readSquad(database.db, '2026/27', '2026-10-31')
    const after = await readSquad(database.db, '2026/27', '2026-11-14')

    expect(numberOfNine(before)).toBe(29)
    expect(before.at(-1)?.name).toBe('Speler 9')
    expect(numberOfNine(after)).toBe(9)
    expect(numberOfNine(await readSquad(database.db, '2026/27'))).toBe(9)
  })

  it('shows the screen of a match before the day with the previous number, and saves the record with it', async () => {
    await changeNumber()

    const screen = (await findRecordScreen(database.db, matchId))!

    expect(numberOfNine(screen.squad)).toBe(29)

    const found = checkRecordForm(baseRecord(screen.squad, {}), { match: seen, squad: screen.squad })

    expect(found.errors).toEqual({})
    await saveRecord(database.db, userId, matchId, found.plan as RecordPlan, t0)

    const stored = await database.db.select().from(matchAppearances).where(eq(matchAppearances.sourceName, 'Speler 9'))

    expect(stored.map((row) => row.shirtNumber)).toEqual([29])
    // The record keeps its numbers when the number of the squad changes again.
    await database.pool.query("UPDATE players SET shirt_number = 5 WHERE name = 'Speler 9'")
    expect(
      (await database.db.select().from(matchAppearances).where(eq(matchAppearances.sourceName, 'Speler 9'))).map(
        (row) => row.shirtNumber,
      ),
    ).toEqual([29])
  })

  it('finds the player in a pasted line-up on his previous number before the day, and not on his current one', async () => {
    await changeNumber()

    const idOfNine = (await database.db.select().from(players).where(eq(players.sourceName, 'Speler 9')))[0]?.id
    const before = await readSquad(database.db, '2026/27', '2026-10-31')
    const after = await readSquad(database.db, '2026/27', '2026-11-14')

    // Before the day he is number 29: the old number finds him, and number 9 finds nobody.
    expect(readPastedRecord('Opstelling\n29', before).values.wij.speler[0]).toMatchObject({ keuze: String(idOfNine) })
    expect(readPastedRecord('Opstelling\n9', before).values.wij.speler[0]).toMatchObject({ keuze: '' })
    // From the day on, it is the other way round.
    expect(readPastedRecord('Opstelling\n9', after).values.wij.speler[0]).toMatchObject({ keuze: String(idOfNine) })
    expect(readPastedRecord('Opstelling\n29', after).values.wij.speler[0]).toMatchObject({ keuze: '' })
  })

  it('leaves the squad as it is for a player without a previous number', async () => {
    const rows = await readSquad(database.db, '2026/27', '2026-10-31')

    expect(rows.map((row) => row.shirtNumber)).toEqual(Array.from({ length: 14 }, (_nothing, index) => index + 1))
  })
})
