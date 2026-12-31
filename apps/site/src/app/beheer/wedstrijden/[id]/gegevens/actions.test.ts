import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { readMatchRecord } from '@fansite/db/match-records'
import {
  adminUsers,
  auditLog,
  matchAppearances,
  matchEdits,
  matches,
  matchGoals,
  matchRecords,
  matchShootoutKicks,
  type NewMatch,
  players,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { findRecordScreen, recordBasis } from '#src/beheer/match-records'
import {
  emptyRow,
  previousLineUpButtonValue,
  previousOpponentLineUpButtonValue,
  type RecordFormState,
  type RecordValues,
  type Row,
} from '#src/beheer/record-fields'
import { record as baseRecord, formDataOf, goal, squadOf, substitution } from '#src/beheer/record-fixtures'
import { sessionCookieName } from '#src/beheer/require-role'
import { startSession } from '#src/beheer/sessions'
import { shownHalfTime } from '#src/half-time'

import { submitFinish, submitRecord, submitRemoveRecord } from './actions'

const { jar } = vi.hoisted(() => ({ jar: new Map<string, string>() }))

class Redirect extends Error {
  readonly url: string

  constructor(url: string) {
    super(`redirect to ${url}`)
    this.url = url
  }
}

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined) }),
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Redirect(url)
  },
}))
vi.mock('#src/database', () => ({ getDatabase: () => database }))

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
  jar.clear()
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM match_changes')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  jar.set(sessionCookieName, await startSession(database.db, userId))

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
})

const initial: RecordFormState = { errors: {}, values: baseRecord([]), version: 0, warnings: {} }
const record = (overrides: Parameters<typeof baseRecord>[1] = {}) => baseRecord(squad, overrides)

/**
 * The form shows the score at half-time the match page shows (#2360), so values without one get
 * the score that is shown, as the editor leaves it.
 */
async function asShown(id: unknown, values: RecordValues): Promise<RecordValues> {
  const [match] = await database.db
    .select()
    .from(matches)
    .where(eq(matches.id, id as number))
  const shown =
    match === undefined ? null : shownHalfTime({ match, stored: await readMatchRecord(database.db, match.id) })
  const empty = values.ruststand.wij === '' && values.ruststand.zij === ''

  return shown === null || !empty
    ? values
    : { ...values, ruststand: { wij: String(shown.score.for), zij: String(shown.score.against) } }
}

/** What an action returned, or where it redirected to. */
async function resultOf<T>(action: () => Promise<T>): Promise<T | { redirect: string }> {
  try {
    return await action()
  } catch (error) {
    if (error instanceof Redirect) {
      return { redirect: error.url }
    }

    throw error
  }
}
const submit = async (id: unknown, values: RecordValues, knop = 'opslaan') =>
  resultOf(async () => submitRecord(id as number, undefined, initial, formDataOf(await asShown(id, values), knop)))
const records = () => database.db.select().from(matchRecords)
const recordAddress = (done: string) => `/beheer/wedstrijden/${matchId}/gegevens?gedaan=${done}`

describe('submitRecord', () => {
  it('stores a record that is right as klaar, for the account of the session, and leads to the screen with a notice', async () => {
    expect(await submit(matchId, record())).toEqual({ redirect: recordAddress('klaar') })
    expect(await records()).toMatchObject([{ matchId, savedBy: userId, status: 'klaar' }])
    expect(await database.db.select().from(matchAppearances)).toHaveLength(14)
    expect(await database.db.select().from(matchEdits)).toMatchObject([
      { goalsEdited: true, reason: 'Wedstrijdgegevens' },
    ])
    expect(await database.db.select().from(auditLog)).toMatchObject([{ action: 'match.edit', itemId: matchId, userId }])
  })

  it('stores a changed goal and an added assist for a match of the centenary book, which stays of the book', async () => {
    await database.db.update(matches).set({ dataSource: 'jubileumboek' }).where(eq(matches.id, matchId))
    const goals = [goal({ minuut: '14', speler: 'wij-9' }), goal({ assist: 'wij-9', minuut: '77', speler: 'wij-10' })]

    expect(await submit(matchId, record({ wij: { doelpunt: goals } }))).toEqual({ redirect: recordAddress('klaar') })

    const stored = await database.db.select().from(matchGoals).where(eq(matchGoals.ours, true))

    expect(stored.map((one) => one.minute).toSorted()).toEqual([14, 77])
    expect(stored.filter((one) => one.assistAppearanceId !== null)).toHaveLength(1)
    expect((await database.db.select().from(matches))[0]?.dataSource).toBe('jubileumboek')
  })

  it('stores a record that is bezig even when the rules find something, since a person fills it in over several sessions', async () => {
    const rows = record().wij.speler.slice(0, 10)

    expect(await submit(matchId, { ...record({ wij: { speler: rows } }), status: 'bezig' })).toEqual({
      redirect: recordAddress('opgeslagen'),
    })
    expect(await records()).toMatchObject([{ status: 'bezig' }])
  })

  it.each(['strafschop', 'eigen'])(
    'stores "Geen assist" for the kind %s with a player as assist, as a form without JavaScript sends it (#2842)',
    async (soort) => {
      const scorer = soort === 'eigen' ? { naam: 'Sibbing', speler: '' } : { speler: 'wij-10' }
      const typed = record({
        wij: {
          doelpunt: [
            goal({ minuut: '12', speler: 'wij-9' }),
            goal({ assist: 'wij-9', minuut: '77', soort, ...scorer }),
          ],
        },
      })

      expect(await submit(matchId, typed)).toEqual({ redirect: recordAddress('klaar') })
      expect(await database.db.select().from(matchGoals).where(eq(matchGoals.minute, 77))).toMatchObject([
        { assistAppearanceId: null, noAssist: true },
      ])
    },
  )

  it('keeps a record as bezig when klaar was asked and the rules find something, and says so', async () => {
    const rows = record().wij.speler.slice(0, 10)

    expect(await submit(matchId, record({ wij: { speler: rows } }))).toEqual({
      redirect: recordAddress('nog-niet-klaar'),
    })
    expect(await records()).toMatchObject([{ status: 'bezig' }])
    expect(await database.db.select().from(matchAppearances)).toHaveLength(10)
  })

  it('says klaar did not work every time it is asked for, also when nothing else changed', async () => {
    const rows = record().wij.speler.slice(0, 10)

    await submit(matchId, record({ wij: { speler: rows } }))

    expect(await submit(matchId, record({ wij: { speler: rows } }))).toEqual({
      redirect: recordAddress('nog-niet-klaar'),
    })
    expect(await database.db.select().from(auditLog)).toHaveLength(1)
  })

  it('takes a record that is klaar back to bezig when it is saved again with a mistake', async () => {
    await submit(matchId, record())

    const rows = record().wij.speler.map((row, index) => (index === 1 ? { ...row, rol: 'aanvoerder' } : row))

    expect(await submit(matchId, record({ wij: { speler: rows } }))).toEqual({
      redirect: recordAddress('nog-niet-klaar'),
    })
    expect(await records()).toMatchObject([{ status: 'bezig' }])
  })

  it('takes a record back to bezig when a player goes off who is not on the pitch, as a form without JavaScript sends it', async () => {
    await submit(matchId, record())

    const wissel = [{ ...emptyRow('wissel'), erin: '13', eruit: '12', minuut: '60' }]

    expect(await submit(matchId, record({ wij: { wissel } }))).toEqual({ redirect: recordAddress('nog-niet-klaar') })
    expect(await records()).toMatchObject([{ status: 'bezig' }])
  })

  it('stores the number of the day for a player of the squad, also when the request sends another (#1996)', async () => {
    const rows = record().wij.speler.map((row, index) => (index === 0 ? { ...row, rugnummer: '77' } : row))

    expect(await submit(matchId, record({ wij: { speler: rows } }))).toEqual({ redirect: recordAddress('klaar') })

    const [first] = await database.db.select().from(matchAppearances).where(eq(matchAppearances.playerId, squad[0]!.id))

    expect(first?.shirtNumber).toBe(squad[0]!.shirtNumber)
  })

  it('does not store a record that the database could not hold, and gives the form back with its values and errors', async () => {
    // Andere speler with the number of the first player of the squad.
    const other = { keuze: 'andere', naam: 'Andere Speler', rugnummer: '1' }
    const rows = record().wij.speler.map((row, index) => (index === 1 ? { ...row, ...other } : row))
    const answer = (await submit(matchId, { ...record({ wij: { speler: rows } }), status: 'bezig' })) as RecordFormState

    expect(answer.version).toBe(1)
    expect(answer.errors['speler-wij-2-rugnummer']).toMatch(/Rugnummer 1 staat twee keer/u)
    expect(answer.values.wij.speler[1]?.rugnummer).toBe('1')
    expect(await records()).toHaveLength(0)
  })

  it('says it changed nothing, and writes nothing, when the same record is saved again', async () => {
    await submit(matchId, record())

    expect(await submit(matchId, record())).toEqual({ redirect: recordAddress('ongewijzigd') })
    expect(await database.db.select().from(auditLog)).toHaveLength(1)
  })

  it('refuses a save of a form that was opened before someone else saved, and gives back what was typed', async () => {
    await submit(matchId, record())

    const typed = record({ wij: { doelpunt: [goal({ minuut: '12', speler: 'wij-9' })] } })
    const answer = await resultOf(() => submitRecord(matchId, 'leeg', initial, formDataOf(typed)))

    expect(answer).toMatchObject({
      errors: { gegevens: expect.stringContaining('Sinds jij de gegevens opende') as string },
      values: typed,
    })
    expect(await database.db.select().from(matchGoals)).toHaveLength(3)
  })

  it('saves a form whose record is the one that is stored', async () => {
    await submit(matchId, record())

    const screen = await findRecordScreen(database.db, matchId)
    const formData = formDataOf({ ...record(), bron: 'ander wedstrijdformulier' })

    expect(await resultOf(() => submitRecord(matchId, recordBasis(screen!.record), initial, formData))).toEqual({
      redirect: recordAddress('klaar'),
    })
  })

  it('adds a row with a button, and removes a row, and does not store anything', async () => {
    const added = (await submit(matchId, record(), 'wissel-wij-toevoegen')) as RecordFormState

    expect(added).toMatchObject({ errors: {}, focus: 'wissel-wij-1-minuut', version: 1 })
    expect(added.values.wij.wissel).toEqual([emptyRow('wissel')])

    const removed = (await submit(
      matchId,
      record({ wij: { wissel: [substitution({ erin: '12', eruit: '11', minuut: '60' })] } }),
      'wissel-wij-weghalen-1',
    )) as RecordFormState

    expect(removed.values.wij.wissel).toEqual([])
    expect(removed.focus).toBe('wissel-wij')
    expect(await records()).toHaveLength(0)
  })

  it('moves a player with a button, says where he stands now, and does not store anything', async () => {
    const start = record()
    const names = start.wij.speler.map((row) => row.keuze)
    const moved = (await submit(matchId, start, 'speler-wij-omlaag-1')) as RecordFormState

    expect(moved.values.wij.speler.map((row) => row.keuze)).toEqual([names[1], names[0], ...names.slice(2)])
    expect(moved.moved).toEqual({ side: 'wij', text: 'Speler 1 staat nu op plaats 2.' })
    expect(moved.focus).toBe('speler-wij-omlaag-2-knop')
    expect(await records()).toHaveLength(0)

    // A button for a place that does not exist changes nothing.
    const none = (await submit(matchId, start, 'speler-wij-omhoog-1')) as RecordFormState

    expect(none.values.wij.speler.map((row) => row.keuze)).toEqual(names)
    expect(none.moved).toBeUndefined()
  })

  it('ends on the list with a notice for a match that is gone or was not played', async () => {
    expect(await submit(999_999, record())).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })
    expect(await submit('x', record())).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })

    await database.db.update(matches).set({ goalsAgainst: null, goalsFor: null, status: 'postponed' })

    expect(await submit(matchId, record())).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })
    expect(await records()).toHaveLength(0)
  })

  it('refuses a call without a session, or from an author', async () => {
    jar.clear()
    await expect(submitRecord(matchId, undefined, initial, formDataOf(record()))).rejects.toMatchObject({
      url: '/beheer/inloggen',
    })

    await createAccount(database.db, 'jelle@example.org', 'author', '')

    const [author] = await database.db.select().from(adminUsers).where(eq(adminUsers.email, 'jelle@example.org'))

    jar.set(sessionCookieName, await startSession(database.db, author?.id ?? 0))
    await expect(submitRecord(matchId, undefined, initial, formDataOf(record()))).rejects.toThrow('not found')
    expect(await records()).toHaveLength(0)
  })

  it('leaves the import alone for the goals afterwards, also when the result changes', async () => {
    await database.db.insert(matchGoals).values({ matchId, minute: 12, ours: true, sourceName: 'Oyen' })
    await submit(matchId, record())

    // The result of Wikipedia changes: it is not marked, so it follows. The goals are marked.
    const [edit] = await database.db.select().from(matchEdits)

    expect(edit).toMatchObject({ goalsEdited: true, resultEdited: false })
  })
})

describe('submitRecord for the kicks of the shoot-out', () => {
  const kick = (fields: Row): Row => ({ ...emptyRow('serie'), ...fields })

  /** A cup tie that ended 2-2 after extra time and 4-3 on penalties, with five rounds. */
  async function cupRecord() {
    await database.db
      .update(matches)
      .set({
        competition: 'KNVB Beker',
        extraTime: true,
        goalsAgainst: 2,
        penaltiesAgainst: 3,
        penaltiesFor: 4,
      })
      .where(eq(matches.id, matchId))

    const values = record({
      zij: { doelpunt: [goal({ minuut: '40', naam: 'Sibbing' }), goal({ minuut: '100', naam: 'Sibbing' })] },
    })

    values.wij.serie = [9, 10, 8, 7, 6].map((speler, index) =>
      kick({ speler: String(speler), uitkomst: index === 2 ? 'naast' : 'raak' }),
    )
    values.zij.serie = ['raak', 'raak', 'naast', 'gestopt', 'raak'].map((uitkomst) => kick({ uitkomst }))

    return values
  }

  it('adds a row to the list with a button, also without JavaScript, and keeps the kicks that were typed', async () => {
    const values = await cupRecord()
    const added = (await submit(matchId, values, 'serie-zij-toevoegen')) as RecordFormState

    expect(added).toMatchObject({ errors: {}, focus: 'serie-zij-6-speler', version: 1 })
    expect(added.values.zij.serie).toHaveLength(6)
    expect(added.values.wij.serie.map((row) => row.uitkomst)).toEqual(['raak', 'raak', 'naast', 'raak', 'raak'])
    expect(await records()).toHaveLength(0)

    const removed = (await submit(matchId, values, 'serie-wij-weghalen-2')) as RecordFormState

    expect(removed.values.wij.serie.map((row) => row.speler)).toEqual(['9', '8', '7', '6'])
    expect(removed.focus).toBe('serie-wij-2-speler')
  })

  it('stores the kicks with the record, and takes them away when the list is empty', async () => {
    const values = await cupRecord()

    expect(await submit(matchId, values)).toEqual({ redirect: recordAddress('klaar') })
    expect(await database.db.select().from(matchShootoutKicks)).toHaveLength(10)

    values.wij.serie = []
    values.zij.serie = []
    // Without the kicks the result of the series stands alone, which is allowed.
    expect(await submit(matchId, values)).toEqual({ redirect: recordAddress('klaar') })
    expect(await database.db.select().from(matchShootoutKicks)).toHaveLength(0)
  })

  it('gives a wrong series back as errors at the list and at the row, and stores nothing when the record can not be stored', async () => {
    const values = await cupRecord()

    values.wij.serie[3] = kick({ speler: '30', uitkomst: 'raak' })

    const unknown = (await submit(matchId, values)) as RecordFormState

    expect(unknown.errors['serie-wij-4-speler']).toMatch(/in de opstelling of op de bank/u)
    expect(await records()).toHaveLength(0)

    values.wij.serie[3] = kick({ speler: '7', uitkomst: 'naast' })

    // Only three of the five went in: the record is stored as bezig, with the error.
    expect(await submit(matchId, values)).toEqual({ redirect: recordAddress('nog-niet-klaar') })
    expect(await records()).toMatchObject([{ status: 'bezig' }])
    expect(await database.db.select().from(matchShootoutKicks)).toHaveLength(10)
  })
})

describe('submitRemoveRecord', () => {
  const remove = (id: unknown, reason: string) =>
    resultOf(() => {
      const formData = new FormData()

      formData.set('reden', reason)

      return submitRemoveRecord(id as number, {}, formData)
    })

  it('takes the record away without a reason, and writes none in the log', async () => {
    await submit(matchId, record())

    expect(await remove(matchId, '  ')).toMatchObject({ redirect: expect.any(String) })
    expect(await records()).toEqual([])
    expect((await database.db.select().from(auditLog)).at(-1)).toMatchObject({ action: 'match.undo', reason: null })
  })

  it('leaves the record as it is for a reason of more than 300 characters', async () => {
    await submit(matchId, record())

    expect(await remove(matchId, 'x'.repeat(301))).toEqual({ error: 'Schrijf hoogstens 300 tekens.' })
    expect(await records()).toHaveLength(1)
  })

  it('removes the record with the reason, and leads to the screen with a notice', async () => {
    await submit(matchId, record())

    expect(await remove(matchId, 'Het was een proef')).toEqual({ redirect: recordAddress('weggehaald') })
    expect(await records()).toHaveLength(0)
    expect((await database.db.select().from(auditLog).orderBy(asc(auditLog.id))).at(-1)).toMatchObject({
      action: 'match.undo',
      reason: 'Het was een proef',
      userId,
    })
  })

  it('says there was no record, or no such match', async () => {
    expect(await remove(matchId, 'Weg')).toEqual({ redirect: recordAddress('geen-gegevens') })
    expect(await remove(999_999, 'Weg')).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })
  })
})

describe('submitFinish', () => {
  /** The match becomes one that is being played, with a record that is bezig. */
  async function beginMatch() {
    await database.db
      .update(matches)
      .set({ goalsAgainst: null, goalsFor: null, resultSetAt: null, status: 'scheduled' })
      .where(eq(matches.id, matchId))
    await database.db.insert(matchRecords).values({ matchId, opponentComplete: false, status: 'bezig' })
  }

  const finish = (id: number | string, fields: Record<string, string>) => {
    const formData = new FormData()

    for (const [name, value] of Object.entries(fields)) {
      formData.set(name, value)
    }

    return submitFinish(id as number, {}, formData).catch((error: unknown) => {
      if (error instanceof Redirect) {
        return { redirect: error.url }
      }

      throw error
    })
  }
  const scores = { 'uitslag-wij': '2', 'uitslag-zij': '1' }

  it('gives the match its result, logs it, and ends on the record with a notice', async () => {
    await beginMatch()

    expect(await finish(matchId, scores)).toEqual({
      redirect: `/beheer/wedstrijden/${matchId}/gegevens?gedaan=afgelopen`,
    })
    expect((await database.db.select().from(matches))[0]).toMatchObject({
      goalsAgainst: 1,
      goalsFor: 2,
      status: 'played',
    })
    expect((await database.db.select().from(auditLog)).at(-1)).toMatchObject({
      action: 'match.edit',
      detail: 'Uitslag: sc Heerenveen 2–1 N.E.C.',
      reason: 'Wedstrijd afgelopen',
      userId,
    })
    expect((await database.db.select().from(matchRecords))[0]).toMatchObject({ status: 'bezig' })
  })

  it('takes the numbers the editor changed', async () => {
    await beginMatch()
    await finish(matchId, { 'uitslag-wij': '4', 'uitslag-zij': '0' })

    expect((await database.db.select().from(matches))[0]).toMatchObject({ goalsAgainst: 0, goalsFor: 4 })
  })

  it.each([
    [{ 'uitslag-wij': '', 'uitslag-zij': '1' }, ['uitslag-wij']],
    [{ 'uitslag-wij': '2', 'uitslag-zij': 'x' }, ['uitslag-zij']],
    [{ 'uitslag-wij': '-1', 'uitslag-zij': '100' }, ['uitslag-wij', 'uitslag-zij']],
    [{ 'uitslag-wij': '1,5', 'uitslag-zij': '1' }, ['uitslag-wij']],
  ])(
    'says at each score that is not a whole number from 0 to 99, and writes nothing: %j',
    async (fields, fieldsWithError) => {
      await beginMatch()

      const answer = await finish(matchId, fields)

      expect(Object.keys((answer as { errors: object }).errors)).toEqual(fieldsWithError)
      // What was typed comes back, so the form can show it again.
      expect((answer as { values: object }).values).toEqual(fields)
      expect((answer as { errors: Record<string, string> }).errors[fieldsWithError[0]!]).toBe(
        'Vul een aantal doelpunten in, een heel getal van 0 tot 99.',
      )
      expect((await database.db.select().from(matches))[0]).toMatchObject({ goalsFor: null, status: 'scheduled' })
    },
  )

  it('says the match was already over when the import was first, and changes nothing', async () => {
    await beginMatch()
    await database.db
      .update(matches)
      .set({ goalsAgainst: 1, goalsFor: 3, status: 'played' })
      .where(eq(matches.id, matchId))

    expect(await finish(matchId, scores)).toEqual({
      redirect: `/beheer/wedstrijden/${matchId}/gegevens?gedaan=al-afgelopen`,
    })
    expect((await database.db.select().from(matches))[0]).toMatchObject({ goalsFor: 3 })
  })

  it('ends on the list for a match that is gone, and refuses a call without a session', async () => {
    expect(await finish(999_999, scores)).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })
    expect(await finish('x', scores)).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })

    jar.clear()
    expect(await finish(matchId, scores)).toEqual({ redirect: '/beheer/inloggen' })
  })
})

describe('submitRecord with the button for the line-up of the previous match', () => {
  /** A match a week before, with the record of the fixture, so it has a line-up of ours. */
  async function previousMatch() {
    const [values] = await withClubs(database.db, [
      {
        ...played,
        kickoffAt: new Date('2026-10-24T17:45:00Z'),
        matchDate: '2026-10-24',
        opponent: 'Vorige Tegenstander',
        round: 'Speelronde 10',
      },
    ])
    const [inserted] = await database.db.insert(matches).values(values!).$returningId()
    const id = inserted?.id ?? 0

    expect(await submit(id, record())).toEqual({ redirect: `/beheer/wedstrijden/${id}/gegevens?gedaan=klaar` })

    return id
  }

  /** The form with an empty line-up of ours, as a page opens it for a new record. */
  const empty = (): RecordValues => {
    const values = record({ wij: { speler: Array.from({ length: 11 }, () => emptyRow('speler')) } })

    return { ...values, formatie: { ...values.formatie, wij: { eigen: '', keuze: '' } } }
  }
  const press = (values: RecordValues) => submit(matchId, values, previousLineUpButtonValue) as Promise<RecordFormState>

  it('fills the formation and the rows of ours from the previous match, and says from which match', async () => {
    await previousMatch()

    const answer = await press(empty())

    expect(answer.takenFrom).toBe('Vorige Tegenstander, 24 oktober 2026')
    expect(answer.focus).toBe('speler-wij')
    expect(answer.errors).toEqual({})
    // The players and roles of the previous match, with the number the stored row has.
    expect(answer.values.wij.speler.map(({ keuze, rol }) => ({ keuze, rol }))).toEqual(
      record().wij.speler.map(({ keuze, rol }) => ({ keuze, rol })),
    )
    expect(answer.values.wij.speler.map((row) => row.rugnummer)).toEqual(
      Array.from({ length: 14 }, (_nothing, index) => String(index + 1)),
    )
    expect(answer.version).toBe(1)
    expect(await database.db.select().from(matchRecords).where(eq(matchRecords.matchId, matchId))).toHaveLength(0)
  })

  it('takes nothing but the line-up: the substitutions, goals, cards and the other side stay as typed', async () => {
    await previousMatch()

    const typed = {
      ...empty(),
      bron: 'Wedstrijdformulier',
      wij: { ...empty().wij, wissel: [substitution({ erin: '12', eruit: '11', minuut: '60' })] },
    }
    const answer = await press(typed)

    expect(answer.values.bron).toBe('Wedstrijdformulier')
    expect(answer.values.wij.wissel).toEqual(typed.wij.wissel)
    expect(answer.values.wij.doelpunt).toEqual(typed.wij.doelpunt)
    expect(answer.values.zij).toEqual(typed.zij)
  })

  it('writes over nothing: with a row filled in, or a formation, the form comes back as it was', async () => {
    await previousMatch()

    const typed = empty()
    const rows = typed.wij.speler.map((row, index) => (index === 0 ? { ...row, rugnummer: '5' } : row))
    const withRow = await press({ ...typed, wij: { ...typed.wij, speler: rows } })

    expect(withRow.takenFrom).toBeUndefined()
    expect(withRow.values.wij.speler).toEqual(rows)

    const withFormation = await press({ ...typed, formatie: { ...typed.formatie, wij: { eigen: '', keuze: '4-3-3' } } })

    expect(withFormation.takenFrom).toBeUndefined()
    expect(withFormation.values.formatie.wij.keuze).toBe('4-3-3')
  })

  it('does nothing when there is no earlier match with a line-up', async () => {
    const answer = await press(empty())

    expect(answer.takenFrom).toBeUndefined()
    expect(answer.values.wij.speler).toEqual(empty().wij.speler)
  })
})

describe('submitRecord with the button for the line-up of the opponent of the previous meeting (#1543)', () => {
  /** A match a week before against the same club, with a record that has opponent players. */
  async function previousMeeting() {
    const [values] = await withClubs(database.db, [
      { ...played, kickoffAt: new Date('2026-10-24T17:45:00Z'), matchDate: '2026-10-24', round: 'Speelronde 10' },
    ])
    const [inserted] = await database.db.insert(matches).values(values!).$returningId()
    const id = inserted?.id ?? 0
    const base = record({
      zij: {
        speler: Array.from({ length: 12 }, (_nothing, index) => ({
          ...emptyRow('speler', index),
          naam: `Gast ${index + 1}`,
          rol: index === 0 ? 'aanvoerder' : index < 11 ? 'basis' : 'bank',
          rugnummer: String(index + 1),
        })),
      },
    })
    const typed = { ...base, formatie: { ...base.formatie, zij: { eigen: '', keuze: '4-2-3-1' } } }

    expect(await submit(id, typed)).toEqual({ redirect: `/beheer/wedstrijden/${id}/gegevens?gedaan=klaar` })
  }

  const empty = (): RecordValues => {
    const values = record()

    return {
      ...values,
      formatie: { ...values.formatie, zij: { eigen: '', keuze: '' } },
      zij: { ...values.zij, speler: [] },
    }
  }
  const press = (values: RecordValues) =>
    submit(matchId, values, previousOpponentLineUpButtonValue) as Promise<RecordFormState>

  it('fills the formation and the rows of the opponent, says from which meeting, and writes nothing', async () => {
    await previousMeeting()

    const answer = await press(empty())

    expect(answer.takenFromOpponent).toBe('N.E.C., 24 oktober 2026')
    expect(answer.takenFrom).toBeUndefined()
    expect(answer.focus).toBe('speler-zij')
    expect(answer.values.formatie.zij.keuze).toBe('4-2-3-1')
    expect(answer.values.zij.speler.map((row) => row.naam)).toEqual(
      Array.from({ length: 12 }, (_nothing, index) => `Gast ${index + 1}`),
    )
    expect(answer.values.zij.speler[0]?.rol).toBe('aanvoerder')
    expect(answer.values.zij.speler[11]?.rol).toBe('bank')
    // Our side and the rest stay as typed.
    expect(answer.values.wij).toEqual(empty().wij)
    expect(answer.version).toBe(1)
    expect(await database.db.select().from(matchRecords).where(eq(matchRecords.matchId, matchId))).toHaveLength(0)
  })

  it('writes over nothing: with a player or a formation of the opponent the form comes back as it was', async () => {
    await previousMeeting()

    const typed = empty()
    const withPlayer = await press({
      ...typed,
      zij: { ...typed.zij, speler: [{ ...emptyRow('speler'), naam: 'Eigen' }] },
    })

    expect(withPlayer.takenFromOpponent).toBeUndefined()
    expect(withPlayer.values.zij.speler[0]?.naam).toBe('Eigen')

    const withFormation = await press({ ...typed, formatie: { ...typed.formatie, zij: { eigen: '', keuze: '4-3-3' } } })

    expect(withFormation.takenFromOpponent).toBeUndefined()
    expect(withFormation.values.formatie.zij.keuze).toBe('4-3-3')
  })

  it('does nothing without an earlier meeting', async () => {
    const answer = await press(empty())

    expect(answer.takenFromOpponent).toBeUndefined()
    expect(answer.values.zij.speler).toEqual([])
  })
})
