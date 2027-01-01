// The command `import:staff-list` (`staff-list.ts`), with made-up people only.
import type { TestDatabase } from '@fansite/db/test-database'

import { seasonStaff, staff, staffFunctions } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { runRemoveCentenaryBook } from './remove-centenary-book.ts'
import { staffListFileName, staffListSchema } from './staff-list-file.ts'
import { removeListedStaff, runStaffList, type StaffListOptions } from './staff-list.ts'

const season = '1995/96'

const functions = [
  { plural: 'assistent-trainers', singular: 'assistent-trainer' },
  { plural: 'verzorgers', singular: 'verzorger' },
]

let database: TestDatabase
let folder: string

beforeAll(async () => {
  database = await createTestDatabase()
  folder = mkdtempSync(path.join(tmpdir(), 'staff-list-'))
})

afterAll(async () => {
  rmSync(folder, { force: true, recursive: true })
  // Undefined when the server wasn't there, which beforeAll has already reported.
  await database?.drop()
})

beforeEach(async () => {
  for (const table of ['season_staff', 'staff_functions', 'staff']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
})

const member = (name: string, title = 'verzorger') => ({ function: title, name })

type Season = { season?: string; staff: ReturnType<typeof member>[] }

/** Writes a list and runs the command on it. */
async function run(seasons: Season[], options: StaffListOptions = {}, listed = functions) {
  const list = {
    functions: listed,
    seasons: seasons.map((one) => ({ season, ...one })),
    version: 1,
  }

  writeFileSync(path.join(folder, staffListFileName), JSON.stringify(list))

  return runCommand(options)
}

async function runCommand(options: StaffListOptions = {}) {
  const lines: string[] = []
  const code = await runStaffList(database.url, {
    env: { STAFF_LIST_FOLDER: folder },
    write: (line) => lines.push(line),
    ...options,
  })

  return { code, text: lines.join('\n') }
}

/** The stored lines as `season function name source removed`, in the order of the functions. */
async function stored() {
  const rows = await database.db
    .select()
    .from(seasonStaff)
    .innerJoin(staffFunctions, eq(staffFunctions.id, seasonStaff.functionId))
    .orderBy(asc(seasonStaff.season), asc(staffFunctions.position), asc(seasonStaff.name))

  return rows.map(
    ({ season_staff: line, staff_functions: title }) =>
      `${line.season} ${title.singular} ${line.name} ${line.source}${line.removed ? ' removed' : ''}`,
  )
}

const storedFunctions = async () =>
  (await database.db.select().from(staffFunctions).orderBy(asc(staffFunctions.position))).map(
    (one) => `${one.position} ${one.singular}/${one.plural} ${one.source}`,
  )

async function addLine(functionId: number, name: string, removed = false) {
  await database.db.insert(seasonStaff).values({ functionId, name, removed, season, source: 'redactie' })
}

async function functionId(singular: string) {
  const [row] = await database.db.select().from(staffFunctions).where(eq(staffFunctions.singular, singular))

  return row!.id
}

const first = [{ staff: [member('Piet Proef'), member('Jan Testman', 'assistent-trainer')] }]

describe('the command', () => {
  it('only says what it would do without --yes', async () => {
    const { code, text } = await run(first)

    expect(code).toBe(0)
    expect(text).toContain('2 to add')
    expect(text).toContain('Nothing was changed')
    expect(await stored()).toEqual([])
    expect(await storedFunctions()).toEqual([])
  })

  it('stores the staff, with the functions in the order of the list', async () => {
    const { text } = await run(first, { yes: true })

    expect(text).toContain(`Staff list ${season}: 2 added`)
    expect(text).not.toContain('Proef')
    expect(await stored()).toEqual([
      `${season} assistent-trainer Jan Testman jubileumboek`,
      `${season} verzorger Piet Proef jubileumboek`,
    ])
    expect(await storedFunctions()).toEqual([
      '1 assistent-trainer/assistent-trainers jubileumboek',
      '2 verzorger/verzorgers jubileumboek',
    ])
  })

  it('names the people with --names only', async () => {
    const { text } = await run(first, { names: true })

    expect(text).toContain('to add: Piet Proef')
  })

  it('gives someone with two functions both', async () => {
    await run([{ staff: [member('Piet Proef'), member('Piet Proef', 'assistent-trainer')] }], { yes: true })

    expect(await stored()).toEqual([
      `${season} assistent-trainer Piet Proef jubileumboek`,
      `${season} verzorger Piet Proef jubileumboek`,
    ])
  })

  it('changes nothing on a second run', async () => {
    await run(first, { yes: true })

    const before = await database.db.select().from(seasonStaff)
    const { text } = await run(first, { yes: true })

    expect(text).toContain('Staff functions: 0 added, 0 changed, 0 removed')
    expect(text).toContain('0 added, 0 renamed, 0 removed, 2 already as listed')
    expect(await database.db.select().from(seasonStaff)).toEqual(before)
  })

  it('renames, removes and adds until the season is as listed, and leaves other seasons', async () => {
    await run([...first, { season: '1996/97', staff: [member('Klaas Keus')] }], { yes: true })

    const { text } = await run([{ staff: [member('PIET Proef'), member('Gerrit Goed')] }], { yes: true })

    expect(text).toContain('1 added, 1 renamed, 1 removed')
    expect(await stored()).toEqual([
      `${season} verzorger Gerrit Goed jubileumboek`,
      `${season} verzorger PIET Proef jubileumboek`,
      '1996/97 verzorger Klaas Keus jubileumboek',
    ])
    // Nobody is assistant any more and the list has the function, so it stays.
    expect(await storedFunctions()).toHaveLength(2)
  })

  it('removes a function of the list that nobody uses and the list no longer has', async () => {
    await run(first, { yes: true })

    await run([{ staff: [member('Piet Proef')] }], { yes: true }, [functions[1]!])

    expect(await storedFunctions()).toEqual(['1 verzorger/verzorgers jubileumboek'])
  })

  it('leaves alone what the editors added, changed or removed', async () => {
    await run(first, { yes: true })

    const carer = await functionId('verzorger')

    // Removed: Piet. Changed: Jan is now Johan. Added: Klaas.
    await database.db
      .update(seasonStaff)
      .set({ removed: true, source: 'redactie' })
      .where(eq(seasonStaff.name, 'Piet Proef'))
    await database.db
      .update(seasonStaff)
      .set({ removed: true, source: 'redactie' })
      .where(eq(seasonStaff.name, 'Jan Testman'))
    await addLine(await functionId('assistent-trainer'), 'Johan Testman')
    await addLine(carer, 'Klaas Keus')

    const { text } = await run(first, { yes: true })

    expect(text).toContain('0 added, 0 renamed, 0 removed')
    expect(text).toContain('2 left as the editors chose')
    expect(await stored()).toEqual([
      `${season} assistent-trainer Jan Testman redactie removed`,
      `${season} assistent-trainer Johan Testman redactie`,
      `${season} verzorger Klaas Keus redactie`,
      `${season} verzorger Piet Proef redactie removed`,
    ])
  })

  it('keeps the words of a function of the editors and puts it after the listed ones', async () => {
    await database.db.insert(staffFunctions).values([
      { plural: 'materiaalmannen', position: 1, singular: 'materiaalman', source: 'redactie' },
      { plural: 'verzorgsters', position: 2, singular: 'verzorger', source: 'redactie' },
    ])

    await run([{ staff: [member('Piet Proef')] }], { yes: true })

    expect(await storedFunctions()).toEqual([
      '1 verzorger/verzorgsters redactie',
      '2 materiaalman/materiaalmannen redactie',
    ])
  })

  it('stores no head coach, and counts them and those it does not know', async () => {
    await database.db.insert(staff).values({
      endDate: '1996-06-30',
      endPrecision: 'day',
      name: 'Henk Hoofd',
      role: 'coach',
      startDate: '1995-07-01',
      startPrecision: 'day',
    })

    const { text } = await run(
      [{ staff: [member('Henk Hoofd', 'Hoofdtrainer'), member('Nico Nieuw', 'hoofdtrainer')] }],
      { yes: true },
    )

    expect(text).toContain('2 head coaches, not stored, 1 of them unknown as head coach')
    expect(await stored()).toEqual([])
    expect(await storedFunctions()).toEqual([])
  })

  it('changes nothing for a list that does not fit the format', async () => {
    await run(first, { yes: true })

    const { code, text } = await run([{ staff: [member('Piet Proef', 'kok')] }], { yes: true })

    expect(code).toBe(1)
    expect(text).toContain('Stopped, nothing was changed. staff-list.json has 1 fault')
    expect(text).not.toContain('Proef')
    expect(await stored()).toHaveLength(2)

    const named = await run([{ staff: [member('Piet Proef', 'kok')] }], { names: true, yes: true })

    expect(named.text).toContain('seasons.0.staff.0.function: is no function of the list')
  })

  it('stops without the folder', async () => {
    const { code, text } = await runCommand({ env: {} })

    expect(code).toBe(1)
    expect(text).toContain('STAFF_LIST_FOLDER is not set')
  })
})

describe('the shape of a list', () => {
  const faults = (seasons: Season[], listed = functions) => {
    const result = staffListSchema.safeParse({
      functions: listed,
      seasons: seasons.map((one) => ({ season, ...one })),
      version: 1,
    })

    return result.success ? [] : result.error.issues.map((issue) => issue.message)
  }

  it('refuses a function, a season or a line twice', () => {
    expect(faults([], [...functions, functions[0]!])).toEqual(['is a function twice'])
    expect(faults([{ staff: [] }, { staff: [] }])).toEqual(['has a season twice'])
    expect(faults([{ staff: [member('Piet Proef'), member('piet proef')] }])).toEqual([
      'has the same name in the same function twice',
    ])
  })
})

describe('removing the lines of the list', () => {
  it('takes them out of one season, and keeps those of the editors', async () => {
    await run([...first, { season: '1996/97', staff: [member('Klaas Keus')] }], { yes: true })
    await addLine(await functionId('assistent-trainer'), 'Johan Testman')

    expect(await removeListedStaff(database.db, season)).toEqual(['Staff of the list: 2 lines removed'])
    expect(await stored()).toEqual([
      `${season} assistent-trainer Johan Testman redactie`,
      '1996/97 verzorger Klaas Keus jubileumboek',
    ])

    await removeListedStaff(database.db, undefined)

    expect(await stored()).toEqual([`${season} assistent-trainer Johan Testman redactie`])
    expect(await storedFunctions()).toEqual(['1 assistent-trainer/assistent-trainers jubileumboek'])
  })
  it('is part of removing the centenary book, which only looks without --yes', async () => {
    await run(first, { yes: true })

    const lines: string[] = []
    const write = (line: string) => lines.push(line)

    expect(await runRemoveCentenaryBook(database.url, { env: {}, write })).toBe(0)
    expect(lines.join('\n')).toContain('Staff of the list: 2 lines removed')
    expect(await stored()).toHaveLength(2)

    expect(await runRemoveCentenaryBook(database.url, { env: {}, write, yes: true })).toBe(0)
    expect(await stored()).toEqual([])
    expect(await storedFunctions()).toEqual([])
  })
})
