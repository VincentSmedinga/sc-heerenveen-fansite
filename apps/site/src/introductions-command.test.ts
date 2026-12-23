// The commands of the introductions, against a database of their own (#2434). The command runs
// in plain Node, the way the script in package.json starts it, so an import it can't load fails
// here.
import type { TestDatabase } from '@fansite/db/test-database'

import { persons, personSlugs, players } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import type * as FixedFacts from './player-fixed-facts'

import { checkTexts } from './introductions-check-texts'
import { factsHashOf, readFactSheet } from './player-fact-sheet'

let database: TestDatabase

vi.mock('./database', () => ({ getDatabase: () => ({ db: database.db }) }))
// A made-up fact of the made-up player, in place of the file.
vi.mock('./player-fixed-facts', async (importOriginal) => ({
  ...(await importOriginal<typeof FixedFacts>()),
  playerFixedFacts: { 'jan-voorbeeld': { prizes: [{ prize: 'Zilveren Schoen', source: 'archive', year: 2011 }] } },
}))

beforeAll(async () => {
  database = await createTestDatabase()

  const [{ insertId: personId }] = await database.db
    .insert(persons)
    .values({ familyName: 'Voorbeeld', givenName: 'Jan', name: 'Jan Voorbeeld', slug: 'jan-voorbeeld' })

  await database.db.insert(personSlugs).values({ personId, slug: 'jan-voorbeeld' })
  await database.db.insert(players).values({ personId, searchTerm: 'Voorbeeld', season: '2010/11', sourceName: 'Jan' })
})

afterAll(async () => {
  await database?.drop()
})

async function run(...args: string[]) {
  try {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['--import', './scripts/register-ts.js', 'src/introductions-command.ts', ...args],
      { cwd: join(import.meta.dirname, '..'), env: { ...process.env, DATABASE_URL: database.url } },
    )

    return { code: 0, stdout }
  } catch (error) {
    const { code, stdout } = error as { code: number; stdout: string }

    return { code, stdout }
  }
}

describe('the introductions command', () => {
  it('prints the fact sheet of a player with its hash', async () => {
    const { code, stdout } = await run('facts', 'jan-voorbeeld')
    const printed = JSON.parse(stdout) as { factsHash: string; sheet: { name: string } }

    expect(code).toBe(0)
    expect(printed.sheet.name).toBe('Jan Voorbeeld')
    expect(printed.factsHash).toMatch(/^[0-9a-f]{64}$/u)
  })

  it('fails on a player without a text', async () => {
    const { code, stdout } = await run('check', 'jan-voorbeeld')

    expect(code).toBe(1)
    expect(stdout).toContain('jan-voorbeeld: has no text in the file')
  })
})

describe('the fact sheet from the database', () => {
  it('has the fixed facts of the player, through his page', async () => {
    const sheet = await readFactSheet(database.db, 'jan-voorbeeld')

    expect(sheet?.fixedFacts?.prizes).toEqual([{ prize: 'Zilveren Schoen', source: 'archive', year: 2011 }])
  })
})

describe('checkTexts', () => {
  const text = Array.from({ length: 40 }, () => 'woord').join(' ')
  const entry = { factsHash: 'a'.repeat(64), round: 1, text }

  it('names a player whose fact sheet changed since the text was written', async () => {
    const sheet = await readFactSheet(database.db, 'jan-voorbeeld')
    const current = { ...entry, factsHash: factsHashOf(sheet!) }

    await expect(checkTexts(database.db, [], { 'jan-voorbeeld': current })).resolves.toMatchObject({ changed: [] })
    await expect(checkTexts(database.db, [], { 'jan-voorbeeld': entry })).resolves.toMatchObject({
      changed: ['jan-voorbeeld'],
    })
  })

  it('reports a text of a player who is not here', async () => {
    await expect(checkTexts(database.db, [], { 'piet-test': entry })).resolves.toMatchObject({
      findings: ['piet-test: is no player here'],
    })
  })
})
