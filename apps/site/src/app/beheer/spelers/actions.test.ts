import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import {
  adminUsers,
  auditLog,
  matchAppearances,
  matches,
  matchGoals,
  matchRecords,
  persons,
  players,
  squadCompleteMarks,
  squadCompleteness,
} from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { emptyPlayerValues, type PlayerFormState, type PlayerValues } from '#src/beheer/player-fields'
import { sessionCookieName } from '#src/beheer/require-role'
import { startSession } from '#src/beheer/sessions'

import {
  submitAddPlayer,
  submitMarkSquad,
  submitMergePersons,
  submitPlayer,
  submitRemovePlayer,
  submitRestorePlayer,
  submitUnmarkSquad,
} from './actions'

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
let authorId: number
let matchId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const season = '2019/20'

beforeEach(async () => {
  jar.clear()
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  await createAccount(database.db, 'jelle@example.org', 'author', '')
  userId = (await database.db.select().from(adminUsers).where(eq(adminUsers.email, 'sanne@example.org')))[0]?.id ?? 0
  authorId = (await database.db.select().from(adminUsers).where(eq(adminUsers.email, 'jelle@example.org')))[0]?.id ?? 0
  jar.set(sessionCookieName, await startSession(database.db, userId))
  await database.db.insert(matches).values(
    await withClubs(database.db, [
      {
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 1,
        home: true,
        kickoffAt: new Date('2019-09-01T12:30:00Z'),
        matchDate: '2019-09-01',
        opponent: 'Oefenstad AZ',
        round: 'Speelronde 5',
        season,
        status: 'played',
      },
    ]),
  )
  matchId = (await database.db.select().from(matches))[0]?.id ?? 0
})

/** A form as the browser sends it. */
function form(values: Partial<PlayerValues> = {}, extra: Record<string, string> = {}) {
  const formData = new FormData()

  for (const [name, value] of Object.entries({
    ...emptyPlayerValues,
    achternaam: 'Amersfoort',
    positie: 'middenvelder',
    rugnummer: '14',
    tussenvoegsel: 'van',
    voornaam: 'Pelle',
    ...values,
    ...extra,
  })) {
    formData.set(name, value)
  }

  return formData
}

/** What an action did: the state it returned, or where it sent the editor. */
async function resultOf(run: () => Promise<unknown>) {
  try {
    return await run()
  } catch (error) {
    if (error instanceof Redirect) {
      return { redirect: error.url }
    }

    throw error
  }
}

const initial: PlayerFormState = { errors: {}, values: emptyPlayerValues }
const add = (formData: FormData, ofSeason: unknown = season, from?: unknown) =>
  resultOf(() => submitAddPlayer(ofSeason as string, from as number | undefined, false, initial, formData))
const edit = (id: unknown, formData: FormData) => resultOf(() => submitPlayer(id as number, initial, formData))
const remove = (id: unknown) => resultOf(() => submitRemovePlayer(id as number))
const restore = (id: unknown) => resultOf(() => submitRestorePlayer(id as number))
const stored = () => database.db.select().from(players).orderBy(asc(players.id))
const log = () => database.db.select().from(auditLog).orderBy(asc(auditLog.id))
const firstId = async () => (await stored())[0]?.id ?? 0

describe('submitAddPlayer', () => {
  it('adds the player with a new person, writes the log, and ends on the list of the season', async () => {
    expect(await add(form())).toEqual({ redirect: '/beheer/spelers?seizoen=2019-20&gedaan=toegevoegd' })

    expect(await stored()).toMatchObject([
      { position: 'middenvelder', season, shirtNumber: 14, source: 'redactie', sourceName: 'Pelle van Amersfoort' },
    ])
    expect(await database.db.select().from(persons)).toMatchObject([{ nameSource: 'redactie', wikipediaPage: null }])
    expect(await log()).toMatchObject([{ action: 'player.add', itemId: await firstId(), userId }])
  })

  it('ends on the form of the match the editor came from, with a notice', async () => {
    expect(await add(form(), season, matchId)).toEqual({
      redirect: `/beheer/wedstrijden/${matchId}?gedaan=speler-toegevoegd`,
    })
    expect(await stored()).toMatchObject([{ season, sourceName: 'Pelle van Amersfoort' }])
  })

  it('ends on the part Doelpunten of the match when the editor came from there (#1162)', async () => {
    expect(await resultOf(() => submitAddPlayer(season, matchId, true, initial, form()))).toEqual({
      redirect: `/beheer/wedstrijden/${matchId}/doelpunten?gedaan=speler-toegevoegd`,
    })
  })

  it('ends on the list for a match of another season, a match that is gone and something that is no number', async () => {
    const [{ insertId: other }] = await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Eredivisie',
          goalsAgainst: 0,
          goalsFor: 1,
          home: true,
          kickoffAt: new Date('2018-09-01T12:30:00Z'),
          matchDate: '2018-09-01',
          opponent: 'Oefenstad AZ',
          round: 'Speelronde 4',
          season: '2018/19',
          status: 'played',
        },
      ]),
    )
    const onList = { redirect: '/beheer/spelers?seizoen=2019-20&gedaan=toegevoegd' }

    expect(await add(form(), season, other)).toEqual(onList)
    expect(await add(form({ achternaam: 'Twee' }), season, 999_999)).toEqual(onList)
    expect(await add(form({ achternaam: 'Drie' }), season, '//example.org')).toEqual(onList)
  })

  it('adds the player with a person from the list', async () => {
    const [{ insertId }] = await database.db
      .insert(persons)
      .values({ familyName: 'Oyen', givenName: 'Luca', name: 'Luca Oyen', wikipediaPage: 'Luca Oyen' })

    expect(
      await add(form({ achternaam: '', persoon: String(insertId), tussenvoegsel: '', voornaam: '' })),
    ).toMatchObject({ redirect: expect.stringContaining('gedaan=toegevoegd') })
    expect(await stored()).toMatchObject([{ personId: insertId, sourceName: 'Luca Oyen', wikipediaPage: 'Luca Oyen' }])
    expect(await database.db.select().from(persons)).toHaveLength(1)
  })

  it('takes the account from the session and never from the form', async () => {
    await add(form({}, { userId: String(authorId) }))

    expect(await log()).toMatchObject([{ userId }])
  })

  it('returns the form with the errors at their fields and the values, and stores nothing', async () => {
    expect(await add(form({ achternaam: '', rugnummer: '100' }))).toEqual({
      errors: {
        achternaam: 'Vul de achternaam in. Heeft de speler één naam, zoals Dinho? Vul die dan hier in.',
        rugnummer: 'Vul een getal van 1 tot en met 99 in, of laat het veld leeg.',
      },
      values: {
        ...emptyPlayerValues,
        positie: 'middenvelder',
        rugnummer: '100',
        tussenvoegsel: 'van',
        voornaam: 'Pelle',
      },
    })
    expect(await stored()).toEqual([])
    expect(await log()).toEqual([])
  })

  it('refuses the same name and the same Wikipedia page in the season, each with its sentence', async () => {
    await add(form({ wikipedia: 'Pelle van Amersfoort' }))

    expect(await add(form())).toMatchObject({
      errors: { achternaam: expect.stringContaining('heeft al een speler met de naam Pelle van Amersfoort') },
    })
    expect(await add(form({ voornaam: 'P.', wikipedia: 'Pelle van Amersfoort' }))).toMatchObject({
      errors: { wikipedia: expect.stringContaining('Deze persoon staat al in het seizoen 2019/20') },
    })
    expect(await stored()).toHaveLength(1)
    expect(await database.db.select().from(persons)).toHaveLength(1)
  })

  it('ends on the list with a notice for a season we do not have, and stores nothing', async () => {
    expect(await add(form(), '1901/02')).toEqual({ redirect: '/beheer/spelers?fout=seizoen' })
    expect(await add(form(), 42)).toEqual({ redirect: '/beheer/spelers?fout=seizoen' })
    expect(await stored()).toEqual([])
  })

  it('is for the editor: an author is told the page does not exist, and nothing is stored', async () => {
    jar.set(sessionCookieName, await startSession(database.db, authorId))

    await expect(add(form())).rejects.toThrow('not found')
    expect(await stored()).toEqual([])
  })

  it('sends somebody without a session to the login page, and stores nothing', async () => {
    jar.clear()

    expect(await add(form())).toEqual({ redirect: '/beheer/inloggen' })
    expect(await stored()).toEqual([])
  })
})

describe('submitPlayer', () => {
  beforeEach(async () => {
    await add(form())
    await database.pool.query('DELETE FROM audit_log')
  })

  it('changes the player, writes the log, and ends on his form with a notice', async () => {
    const id = await firstId()

    expect(await edit(id, form({ positie: 'aanvaller', rugnummer: '9' }))).toEqual({
      redirect: `/beheer/spelers/${id}?gedaan=opgeslagen`,
    })
    expect(await stored()).toMatchObject([{ position: 'aanvaller', shirtNumber: 9 }])
    expect(await log()).toMatchObject([{ action: 'player.edit', itemId: id, userId }])
  })

  it('says so when nothing changed, and writes nothing', async () => {
    const id = await firstId()

    expect(await edit(id, form())).toEqual({ redirect: `/beheer/spelers/${id}?gedaan=ongewijzigd` })
    expect(await log()).toEqual([])
  })

  it('returns the form with the error at its field, and keeps the player', async () => {
    expect(await edit(await firstId(), form({ rugnummer: 'tien' }))).toMatchObject({
      errors: { rugnummer: expect.any(String) },
      values: { rugnummer: 'tien' },
    })
    expect(await stored()).toMatchObject([{ shirtNumber: 14 }])
  })

  it('asks for the day when the number of a player in a saved line-up changes, and fills in the old number (#1076)', async () => {
    const id = await firstId()

    await database.db.insert(matchRecords).values({ matchId, status: 'klaar' })
    await database.db.insert(matchAppearances).values({
      matchId,
      ours: true,
      place: 1,
      playerId: id,
      shirtNumber: 14,
      sourceName: 'Pelle van Amersfoort',
      starter: true,
    })

    // First the editor says what happened to the number (#1930), with the count of line-ups.
    expect(await edit(id, form({ rugnummer: '9' }))).toMatchObject({
      errors: { rugnummerwissel: expect.stringContaining('Kies wat er met het rugnummer is gebeurd') as string },
      lineUps: { count: 1, season: '2019/20' },
    })
    expect(await edit(id, form({ rugnummer: '9', rugnummerwissel: 'tijdens' }))).toMatchObject({
      errors: { rugnummervanaf: expect.stringContaining('Vul in vanaf welke dag') as string },
      values: { rugnummer: '9', rugnummervanaf: '', vorigrugnummer: '14' },
    })
    expect(await stored()).toMatchObject([{ previousShirtNumber: null, shirtNumber: 14 }])
    // A number that was wrong from the start has no previous number. The choice stays on the
    // form.
    expect(await edit(id, form({ rugnummer: '9', rugnummerwissel: 'fout', vorigrugnummer: '14' }))).toMatchObject({
      errors: { rugnummerwissel: expect.stringContaining('Maak Vorig rugnummer') as string },
      lineUps: { count: 1, season: '2019/20' },
      values: { rugnummerwissel: 'fout' },
    })
    // With the day, the number changes and the old one is kept.
    expect(await edit(id, form({ rugnummer: '9', rugnummervanaf: '2019-10-01', vorigrugnummer: '14' }))).toEqual({
      redirect: `/beheer/spelers/${id}?gedaan=opgeslagen`,
    })
    expect(await stored()).toMatchObject([{ previousShirtNumber: 14, shirtNumber: 9, shirtNumberFrom: '2019-10-01' }])
  })

  it('ends on the list with a notice for a player that does not exist', async () => {
    expect(await edit((await firstId()) + 100, form())).toEqual({ redirect: '/beheer/spelers?fout=weg' })
    expect(await edit('abc', form())).toEqual({ redirect: '/beheer/spelers?fout=weg' })
  })

  it('is for the editor, and sends somebody without a session to the login page', async () => {
    const id = await firstId()

    jar.set(sessionCookieName, await startSession(database.db, authorId))
    await expect(edit(id, form({ rugnummer: '9' }))).rejects.toThrow('not found')

    jar.clear()
    expect(await edit(id, form({ rugnummer: '9' }))).toEqual({ redirect: '/beheer/inloggen' })
    expect(await stored()).toMatchObject([{ shirtNumber: 14 }])
  })
})

describe('submitRemovePlayer', () => {
  beforeEach(async () => {
    await add(form())
    await database.pool.query('DELETE FROM audit_log')
  })

  it('takes the player out of the squad, writes the log, and ends on the list of his season', async () => {
    const id = await firstId()

    expect(await remove(id)).toEqual({ redirect: '/beheer/spelers?seizoen=2019-20&gedaan=weggehaald' })
    expect(await stored()).toMatchObject([{ inSquad: false, leftSquadAt: expect.any(Date) }])
    expect(await log()).toMatchObject([{ action: 'player.remove', itemId: id, userId }])
    expect(await remove(id)).toEqual({ redirect: `/beheer/spelers/${id}?gedaan=was-al-weg` })
  })

  it('keeps a player with a goal, and ends on his form, which says why', async () => {
    const id = await firstId()

    await database.db
      .insert(matchGoals)
      .values({ matchId, minute: 12, ours: true, playerId: id, sourceName: 'Van Amersfoort' })

    expect(await remove(id)).toEqual({ redirect: `/beheer/spelers/${id}?gedaan=blijft` })
    expect(await stored()).toMatchObject([{ inSquad: true }])
    expect(await log()).toEqual([])
  })

  it('ends on the list with a notice for a player that does not exist', async () => {
    expect(await remove((await firstId()) + 100)).toEqual({ redirect: '/beheer/spelers?fout=weg' })
    expect(await remove('abc')).toEqual({ redirect: '/beheer/spelers?fout=weg' })
  })

  it('is for the editor, and sends somebody without a session to the login page', async () => {
    const id = await firstId()

    jar.set(sessionCookieName, await startSession(database.db, authorId))
    await expect(remove(id)).rejects.toThrow('not found')

    jar.clear()
    expect(await remove(id)).toEqual({ redirect: '/beheer/inloggen' })
    expect(await stored()).toMatchObject([{ inSquad: true }])
  })
})

describe('submitRestorePlayer', () => {
  beforeEach(async () => {
    await add(form())
    await remove(await firstId())
    await database.pool.query('DELETE FROM audit_log')
  })

  it('puts the player back in the squad, writes the log, and ends on his form', async () => {
    const id = await firstId()

    expect(await restore(id)).toEqual({ redirect: `/beheer/spelers/${id}?gedaan=teruggezet` })
    expect(await stored()).toMatchObject([{ inSquad: true, leftSquadAt: null }])
    expect(await log()).toMatchObject([{ action: 'player.edit', itemId: id, userId }])
    expect(await restore(id)).toEqual({ redirect: `/beheer/spelers/${id}?gedaan=al-terug` })
    expect(await log()).toHaveLength(1)
  })

  it('ends on the list with a notice for a player that does not exist', async () => {
    expect(await restore((await firstId()) + 100)).toEqual({ redirect: '/beheer/spelers?fout=weg' })
    expect(await restore('abc')).toEqual({ redirect: '/beheer/spelers?fout=weg' })
  })

  it('is for the editor, and sends somebody without a session to the login page', async () => {
    const id = await firstId()

    jar.set(sessionCookieName, await startSession(database.db, authorId))
    await expect(restore(id)).rejects.toThrow('not found')

    jar.clear()
    expect(await restore(id)).toEqual({ redirect: '/beheer/inloggen' })
    expect(await stored()).toMatchObject([{ inSquad: false }])
  })
})

describe('submitMergePersons', () => {
  const merge = (otherId: unknown, keptId: unknown, playerId?: unknown) =>
    resultOf(() => submitMergePersons(otherId as number, keptId as number, playerId as number | undefined))

  /** A made-up player with two persons: one of an earlier season, one of this season. */
  async function twoPersons() {
    const [{ insertId: old }] = await database.db.insert(persons).values({ name: 'Oude Naam' })
    const [{ insertId: renamed }] = await database.db
      .insert(persons)
      .values({ name: 'Nieuwe Naam', wikipediaPage: 'Nieuwe Naam' })
    const [{ insertId: first }] = await database.db
      .insert(players)
      .values({ personId: old, searchTerm: 'Naam', season: '2018/19', sourceName: 'Oude Naam' })
    const [{ insertId: later }] = await database.db
      .insert(players)
      .values({ personId: renamed, searchTerm: 'Naam', season, sourceName: 'Nieuwe Naam' })

    return { first, later, old, renamed }
  }

  it('merges the two persons, writes the log and goes back to the player with a notice', async () => {
    const { first, old, renamed } = await twoPersons()

    expect(await merge(old, renamed, first)).toEqual({ redirect: `/beheer/spelers/${first}?gedaan=samengevoegd` })
    expect(await database.db.select().from(persons)).toMatchObject([{ id: renamed }])
    expect(await database.db.select().from(players).orderBy(asc(players.id))).toMatchObject([
      { id: first, personId: renamed },
      { personId: renamed },
    ])
    expect(await database.db.select().from(auditLog)).toMatchObject([
      { action: 'person.merge', itemId: renamed, userId },
    ])
  })

  it('goes to the row that stays when the row the editor came from went into it', async () => {
    const { later, old, renamed } = await twoPersons()
    const [{ insertId: double }] = await database.db
      .insert(players)
      .values({ personId: old, searchTerm: 'Naam', season, source: 'doelpunten', sourceName: 'Oude Naam' })

    expect(await merge(old, renamed, double)).toEqual({ redirect: `/beheer/spelers/${later}?gedaan=samengevoegd` })
    expect(await database.db.select().from(players).where(eq(players.id, double))).toEqual([])
  })

  it('goes to the list without a player to go back to', async () => {
    const { old, renamed } = await twoPersons()

    expect(await merge(old, renamed)).toEqual({ redirect: '/beheer/spelers?gedaan=samengevoegd' })
  })

  it('changes nothing for one person twice or a person who is gone, and says so on the page of the merge', async () => {
    const { first, old, renamed } = await twoPersons()

    expect(await merge(old, old, first)).toEqual({
      redirect: `/beheer/spelers/samenvoegen?met=${old}&persoon=${old}&speler=${first}`,
    })
    expect(await merge(999_999, renamed)).toEqual({
      redirect: `/beheer/spelers/samenvoegen?met=${renamed}&persoon=999999`,
    })
    expect(await merge('onzin', renamed)).toEqual({ redirect: '/beheer/spelers?fout=weg' })
    expect(await database.db.select().from(persons)).toHaveLength(2)
    expect(await database.db.select().from(auditLog)).toEqual([])
  })

  it('is not for an author', async () => {
    const { old, renamed } = await twoPersons()

    jar.set(sessionCookieName, await startSession(database.db, authorId))

    await expect(merge(old, renamed)).rejects.toThrow('not found')
    expect(await database.db.select().from(persons)).toHaveLength(2)
  })
})

describe('submitMarkSquad and submitUnmarkSquad (#1675)', () => {
  const mark = (of: unknown = season) => resultOf(() => submitMarkSquad(of as string))
  const unmark = (of: unknown = season) => resultOf(() => submitUnmarkSquad(of as string))
  const marks = () => database.db.select().from(squadCompleteMarks)
  const outcome = async () => (await database.db.select().from(squadCompleteness))[0]

  beforeEach(async () => {
    await database.pool.query('DELETE FROM squad_complete_marks')
    await database.pool.query('DELETE FROM squad_completeness')
    await add(form())
    await database.pool.query('DELETE FROM audit_log')
  })

  it('marks the season, works it out again, writes the log and ends on the list with a notice', async () => {
    expect(await mark()).toEqual({ redirect: '/beheer/spelers?seizoen=2019-20&gedaan=compleet' })

    expect(await marks()).toMatchObject([{ markedBy: userId, season }])
    expect(await outcome()).toMatchObject({ level: 'compleet', probability: 95 })
    expect(await log()).toMatchObject([
      { action: 'squad.mark-complete', detail: 'Selectie 2019/20 gemarkeerd als compleet', itemId: 2019, userId },
    ])
  })

  it('keeps the mark when a player is added, changed or taken out afterwards', async () => {
    await mark()
    await add(form({ achternaam: 'Anders', rugnummer: '15', voornaam: 'Iemand' }))
    const id = (await stored()).at(-1)?.id ?? 0
    await remove(id)

    // Who is out of the squad and did not play is not with the season (#3040).
    expect(await marks()).toHaveLength(1)
    expect(await outcome()).toMatchObject({ level: 'compleet', playerCount: 1 })
  })

  it('takes the mark back, gives the old outcome and writes the log', async () => {
    const before = await outcome()
    await mark()

    expect(await unmark()).toEqual({ redirect: '/beheer/spelers?seizoen=2019-20&gedaan=ingetrokken' })

    expect(await marks()).toEqual([])
    expect(await outcome()).toMatchObject({ level: before?.level, probability: before?.probability })
    expect((await log()).map((row) => row.action)).toEqual(['squad.mark-complete', 'squad.unmark-complete'])
  })

  it('changes nothing the second time', async () => {
    await mark()

    expect(await mark()).toEqual({ redirect: '/beheer/spelers?seizoen=2019-20&gedaan=was-al-compleet' })
    await unmark()
    expect(await unmark()).toEqual({ redirect: '/beheer/spelers?seizoen=2019-20&gedaan=was-al-ingetrokken' })
    expect(await log()).toHaveLength(2)
  })

  it.each([
    ['the running season', seasonOf(new Date())],
    ['a later season', '2099/00'],
    ['a season without players', '2018/19'],
    ['something that is no season', "2019/20' OR 1"],
    ['no text', 2019],
  ])('refuses %s', async (_name, refused) => {
    // The season without players has a match, so the admin knows it.
    await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Eredivisie',
          dateText: 'Ergens in september',
          home: true,
          matchDate: '2018-09-01',
          opponent: 'Oefenstad AZ',
          round: 'Speelronde 1',
          season: '2018/19',
          status: 'scheduled',
        },
      ]),
    )
    await database.db.insert(players).values({ searchTerm: 'Nu', season: seasonOf(new Date()), sourceName: 'Nu' })

    expect(await mark(refused)).toEqual({ redirect: '/beheer/spelers?fout=markeren' })
    expect(await marks()).toEqual([])
    expect(await log()).toEqual([])
  })

  it('is not for an author', async () => {
    await database.db.update(adminUsers).set({ role: 'author' }).where(eq(adminUsers.id, userId))

    await expect(submitMarkSquad(season)).rejects.toThrow('not found')
    await expect(submitUnmarkSquad(season)).rejects.toThrow('not found')
    expect(await marks()).toEqual([])
  })

  it('says that it failed, and leaves no mark and no line in the log', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await database.pool.query('RENAME TABLE squad_completeness TO squad_completeness_gone')

    try {
      expect(await submitMarkSquad(season)).toEqual({
        error: 'De selectie is niet gemarkeerd. Er is niets veranderd. Probeer het nog eens.',
      })
      expect(await marks()).toEqual([])
      expect(await log()).toEqual([])
    } finally {
      await database.pool.query('RENAME TABLE squad_completeness_gone TO squad_completeness')
      vi.restoreAllMocks()
    }
  })
})
