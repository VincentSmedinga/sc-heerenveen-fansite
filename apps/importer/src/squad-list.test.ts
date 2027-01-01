// The command `import:squad-list` (`squad-list.ts`), with made-up players only.
import type { TestDatabase } from '@fansite/db/test-database'

import { addPersonSpelling } from '@fansite/db/person-spellings'
import {
  adminUsers,
  auditLog,
  clubs,
  matches,
  matchGoals,
  persons,
  players,
  squadCompleteness,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { squadListFileName, squadListSchema } from './squad-list-file.ts'
import { runSquadList, type SquadListOptions } from './squad-list.ts'

const season = '1995/96'
const now = new Date('2027-01-02T12:00:00Z')

let database: TestDatabase
let editor: number
let folder: string

beforeAll(async () => {
  database = await createTestDatabase()
  folder = mkdtempSync(path.join(tmpdir(), 'squad-list-'))
  const [row] = await database.db
    .insert(adminUsers)
    .values({ email: 'redactie@example.org', role: 'editor' })
    .$returningId()
  editor = row!.id
})

afterAll(async () => {
  rmSync(folder, { force: true, recursive: true })
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  for (const table of [
    'audit_log',
    'match_goals',
    'matches',
    'players',
    'squad_completeness',
    'person_slugs',
    'person_spellings',
    'persons',
  ]) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
})

async function addPerson(name: string) {
  const parts = name.split(' ')
  const [row] = await database.db
    .insert(persons)
    .values({ familyName: parts.at(-1)!, givenName: parts[0]!, name, nameSource: 'manual' })
    .$returningId()

  return row!.id
}

async function addPlayer(name: string, { inSquad = true, of = season, personId = null as null | number } = {}) {
  const [row] = await database.db
    .insert(players)
    .values({
      inSquad,
      leftSquadAt: inSquad ? null : now,
      personId,
      searchTerm: name,
      season: of,
      source: 'selectie',
      sourceName: name,
    })
    .$returningId()

  return row!.id
}

const readPlayers = () => database.db.select().from(players).orderBy(asc(players.season), asc(players.sourceName))
const readLog = () => database.db.select().from(auditLog).orderBy(asc(auditLog.id))

type Entry = { add?: object[]; remove?: string[]; season?: string }

async function run(entries: Entry | Entry[], options: SquadListOptions = {}) {
  const seasons = [entries].flat().map((entry) => ({ season, ...entry }))

  writeFileSync(path.join(folder, squadListFileName), JSON.stringify({ seasons, version: 1 }))

  return runAgain(options)
}

async function runAgain(options: SquadListOptions = {}) {
  const lines: string[] = []
  const code = await runSquadList(database.url, {
    clock: () => now,
    env: { SQUAD_LIST_FOLDER: folder },
    write: (line) => lines.push(line),
    ...options,
  })

  return { code, lines, text: lines.join('\n') }
}

describe('import:squad-list', () => {
  it('only says what it would do without --yes', async () => {
    await addPlayer('Jan Testman')
    await addPerson('Piet Proef')
    const before = await readPlayers()

    const { code, text } = await run({
      add: [{ name: 'Piet Proef' }, { name: 'Klaas Nieuw', new: true }],
      remove: ['Jan Testman'],
    })

    expect(code).toBe(0)
    expect(text).toContain('2 to add, 1 of them with a new person, 0 to put back, 1 to take out')
    expect(text).toContain('Nothing was changed')
    expect(await readPlayers()).toEqual(before)
    expect(await database.db.select().from(persons)).toHaveLength(1)
    expect(await readLog()).toEqual([])
  })

  it('adds a player we know and a new one, as players of the editors', async () => {
    const known = await addPerson('Piet Proef')

    const { code } = await run(
      { add: [{ name: 'piet proef' }, { country: 'NL', name: 'Klaas van Nieuw', new: true, position: 'doelman' }] },
      { yes: true },
    )

    expect(code).toBe(0)
    const rows = await readPlayers()

    expect(rows.map((row) => [row.sourceName, row.source, row.inSquad])).toEqual([
      ['Klaas van Nieuw', 'redactie', true],
      ['Piet Proef', 'redactie', true],
    ])
    expect(rows[1]!.personId).toBe(known)
    expect(rows[0]).toMatchObject({ country: 'NL', position: 'doelman', searchTerm: 'van Nieuw' })
    const [made] = await database.db.select().from(persons).where(eq(persons.id, rows[0]!.personId!))

    expect(made).toMatchObject({ country: 'NL', familyNamePrefix: 'van', line: 'doelman', name: 'Klaas van Nieuw' })
    expect((await readLog()).map((line) => [line.action, line.userId])).toEqual([
      ['player.add', null],
      ['player.add', null],
    ])
    expect(await database.db.select().from(squadCompleteness)).toMatchObject([{ playerCount: 2, season }])
  })

  it('makes one person for a new name in two seasons', async () => {
    const add = [{ name: 'Klaas Nieuw', new: true }]

    await run([{ add }, { add, season: '1996/97' }], { yes: true })

    const rows = await readPlayers()

    expect(rows).toHaveLength(2)
    expect(rows[0]!.personId).toBe(rows[1]!.personId)
    expect(await database.db.select().from(persons)).toHaveLength(1)
  })

  it('uses a person we know for a name marked new, and says so', async () => {
    const known = await addPerson('Piet Proef')

    const { text } = await run({ add: [{ name: 'Piet Proef', new: true }] }, { yes: true })

    expect(text).toContain('1 marked new but known already')
    expect((await readPlayers())[0]!.personId).toBe(known)
    expect(await database.db.select().from(persons)).toHaveLength(1)
  })

  it('finds a person by another spelling, also for a name marked new', async () => {
    const id = await addPerson('Piet Proef')

    await addPersonSpelling(database.db, { id, name: 'Piet Proef' }, 'Pieter de Proef')

    const { text } = await run({ add: [{ name: 'Pieter de Proef', new: true }] }, { yes: true })

    expect(text).toContain('1 marked new but known already')
    expect((await readPlayers()).map((row) => [row.sourceName, row.personId])).toEqual([['Piet Proef', id]])
    expect(await database.db.select().from(persons)).toHaveLength(1)
  })

  it('refuses a name that fits two players of the season', async () => {
    await addPlayer('Jan Testman')
    await addPlayer('J. Testman', { personId: await addPerson('Jan Testman') })

    const { code, text } = await run({ remove: ['Jan Testman'] }, { names: true, yes: true })

    expect(code).toBe(1)
    expect(text).toContain('fits more than one player of the season')
    expect((await readPlayers()).map((row) => row.inSquad)).toEqual([true, true])
  })

  it('refuses to put back a name that fits two players of the season', async () => {
    await addPlayer('Jan Testman', { inSquad: false })
    await addPlayer('J. Testman', { inSquad: false, personId: await addPerson('Jan Testman') })

    const { code, text } = await run({ add: [{ name: 'Jan Testman' }] }, { names: true, yes: true })

    expect(code).toBe(1)
    expect(text).toContain('fits more than one player of the season')
    expect((await readPlayers()).map((row) => row.inSquad)).toEqual([false, false])
  })

  it('refuses to add a player with the name of another player of the season', async () => {
    const id = await addPerson('Piet Proef')

    await addPersonSpelling(database.db, { id, name: 'Piet Proef' }, 'Pieter de Proef')
    await addPlayer('Piet Proef')

    const { code, text } = await run({ add: [{ name: 'Pieter de Proef' }] }, { names: true, yes: true })

    expect(code).toBe(1)
    expect(text).toContain('would get the name or the page of another player of the season')
    expect(await readPlayers()).toHaveLength(1)
  })

  it('puts back who was out, as a player of the editors', async () => {
    await addPlayer('Jan Testman', { inSquad: false })

    const { text } = await run({ add: [{ name: 'Jan Testman' }] }, { yes: true })

    expect(text).toContain('1 back in the squad')
    expect((await readPlayers())[0]).toMatchObject({ inSquad: true, leftSquadAt: null, source: 'redactie' })
  })

  it('takes a player out, but not one who played or scored', async () => {
    await addPlayer('Jan Testman')
    const scorer = await addPlayer('Gerrit Goal')
    const [club] = await database.db.insert(clubs).values({ name: 'FC Test', slug: 'fc-test' }).$returningId()
    const [match] = await database.db
      .insert(matches)
      .values({
        clubId: club!.id,
        competition: 'Eredivisie',
        dateText: 'x',
        goalsAgainst: 0,
        goalsFor: 1,
        home: true,
        matchDate: '1995-09-01',
        opponent: 'FC Test',
        round: '1',
        season,
        status: 'played',
      })
      .$returningId()

    await database.db
      .insert(matchGoals)
      .values({ matchId: match!.id, minute: 10, ours: true, playerId: scorer, sourceName: 'Gerrit Goal' })

    const { text } = await run({ remove: ['Jan Testman', 'Gerrit Goal'] }, { yes: true })

    expect(text).toContain('1 taken out, 1 stay because they played or scored')
    expect((await readPlayers()).map((row) => [row.sourceName, row.inSquad, row.leftSquadAt])).toEqual([
      ['Gerrit Goal', true, null],
      ['Jan Testman', false, now],
    ])
    expect((await readPlayers()).map((row) => row.removedByEditors)).toEqual([false, true])
    expect((await readLog()).map((line) => line.action)).toEqual(['player.remove'])
    await database.pool.query('DELETE FROM match_goals')
    await database.pool.query('DELETE FROM matches')
    await database.pool.query('DELETE FROM clubs')
  })

  it('leaves alone who the editors took out, put back or added', async () => {
    const out = await addPlayer('Jan Testman', { inSquad: false })
    const back = await addPlayer('Piet Proef')
    const added = await addPlayer('Klaas Keus')

    await database.db.insert(auditLog).values([
      { action: 'player.remove', createdAt: now, itemId: out, userId: editor },
      {
        action: 'player.edit',
        createdAt: now,
        detail: `Weer in de selectie gezet: Piet Proef, ${season}`,
        itemId: back,
        userId: editor,
      },
      { action: 'player.add', createdAt: now, itemId: added, userId: editor },
    ])

    const { text } = await run({ add: [{ name: 'Jan Testman' }], remove: ['Piet Proef', 'Klaas Keus'] }, { yes: true })

    expect(text).toContain('3 left as the editors chose')
    expect((await readPlayers()).map((row) => [row.sourceName, row.inSquad])).toEqual([
      ['Jan Testman', false],
      ['Klaas Keus', true],
      ['Piet Proef', true],
    ])
  })

  it('leaves out who a merge left out for the editors, and puts back who the list took out', async () => {
    const merged = await addPlayer('Jan Testman', { inSquad: false })

    await database.db.update(players).set({ removedByEditors: true }).where(eq(players.id, merged))
    await addPlayer('Piet Proef')
    await run({ remove: ['Piet Proef'] }, { yes: true })

    const { text } = await run({ add: [{ name: 'Jan Testman' }, { name: 'Piet Proef' }] }, { yes: true })

    expect(text).toContain('1 back in the squad, 0 taken out')
    expect(text).toContain('1 left as the editors chose')
    expect((await readPlayers()).map((row) => [row.sourceName, row.inSquad, row.removedByEditors])).toEqual([
      ['Jan Testman', false, true],
      ['Piet Proef', true, false],
    ])
  })

  it('does not take another change of the editors for a choice about the squad', async () => {
    const id = await addPlayer('Jan Testman')

    await database.db
      .insert(auditLog)
      .values({ action: 'player.edit', createdAt: now, detail: 'Aangepast: Jan Testman', itemId: id, userId: editor })
    await run({ remove: ['Jan Testman'] }, { yes: true })

    expect((await readPlayers())[0]!.inSquad).toBe(false)
  })

  it('changes nothing when a name does not fit, and says which it may be', async () => {
    await addPlayer('Jan Testman')
    await addPerson('Piet Proef')
    await addPerson('Piet Proef')
    const list = { add: [{ name: 'Piet Proef' }, { name: 'Onbekend Persoon' }], remove: ['Jan Testmann'] }
    const before = await readPlayers()

    const quiet = await run(list, { yes: true })

    expect(quiet.code).toBe(1)
    expect(quiet.text).toContain('3 names do not fit')
    expect(quiet.text).not.toMatch(/Testman|Proef|Persoon/)

    const named = await runAgain({ names: true, yes: true })

    expect(named.text).toContain(`Jan Testmann (${season}) is not a player of the season; do you mean Jan Testman?`)
    expect(named.text).toContain(`Piet Proef (${season}) fits more than one person we know`)
    expect(named.text).toContain(`Onbekend Persoon (${season}) is nobody we know, and not marked new`)
    expect(await readPlayers()).toEqual(before)
  })

  it('refuses a player that the list names twice', async () => {
    await addPlayer('Jan Testman')

    const { code } = await run({ add: [{ name: 'Jan Testman' }], remove: ['jan testman'] }, { yes: true })

    expect(code).toBe(1)
    expect((await readPlayers())[0]!.inSquad).toBe(true)
  })

  it('changes nothing on a second run', async () => {
    await addPlayer('Jan Testman')
    await addPlayer('Gerrit Terug', { inSquad: false })
    await run(
      { add: [{ name: 'Klaas Nieuw', new: true }, { name: 'Gerrit Terug' }], remove: ['Jan Testman'] },
      { yes: true },
    )
    const state = async () => [
      await readPlayers(),
      await database.db.select().from(persons),
      await readLog(),
      await database.db.select().from(squadCompleteness),
    ]
    const before = await state()

    const { code, text } = await runAgain({ yes: true })

    expect(code).toBe(0)
    expect(text).toContain('0 added, 0 of them with a new person, 0 back in the squad, 0 taken out')
    expect(text).toContain('3 already as listed')
    expect(await state()).toEqual(before)
  })

  it('gives only counts, and the names with --names', async () => {
    await addPlayer('Jan Testman')
    const quiet = await run({ add: [{ name: 'Klaas Nieuw', new: true }], remove: ['Jan Testman'] })

    expect(quiet.text).not.toMatch(/Testman|Nieuw/)

    const named = await runAgain({ names: true })

    expect(named.text).toContain(`Squad list ${season}: to add: Klaas Nieuw`)
    expect(named.text).toContain(`Squad list ${season}: to take out: Jan Testman`)
  })

  it('quotes nothing of a broken file without --names', async () => {
    writeFileSync(path.join(folder, squadListFileName), '{ "seasons": [ Jan Testman')

    const { code, text } = await runAgain()

    expect(code).toBe(1)
    expect(text).toContain('is not valid JSON')
    expect(text).not.toContain('Testman')
  })

  it('stops without a folder for the list', async () => {
    const { code, text } = await runAgain({ env: {} })

    expect(code).toBe(1)
    expect(text).toContain('SQUAD_LIST_FOLDER is not set')
  })

  it('refuses a folder in public_html', async () => {
    const { code, text } = await runAgain({ env: { SQUAD_LIST_FOLDER: '/home/test/public_html/list' } })

    expect(code).toBe(1)
    expect(text).toContain('must be outside public_html')
  })
})

describe('squadListSchema', () => {
  const parse = (seasons: unknown) => squadListSchema.safeParse({ seasons, version: 1 }).success

  it('refuses a field it does not know, a wrong season and a season twice', () => {
    expect(parse([{ season }])).toBe(true)
    expect(parse([{ note: 'x', season }])).toBe(false)
    expect(parse([{ season: '1995/97' }])).toBe(false)
    expect(parse([{ season }, { season }])).toBe(false)
    expect(parse([{ add: [{ name: 'Jan Testman', position: 'doelman' }], season }])).toBe(false)
  })
})
