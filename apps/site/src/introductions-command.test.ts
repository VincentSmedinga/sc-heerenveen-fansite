// The commands of the introductions, against a database of their own (#2434). The command runs
// in plain Node, the way the script in package.json starts it, so an import it can't load fails
// here.
import type { TestDatabase } from '@fansite/db/test-database'

import { oldSeasonRatings, persons, personSlugs, players, standings } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import type * as FixedFacts from './player-fixed-facts'

import { checkTexts } from './introductions-check-texts'
import { factsHashOf, type FactSheet, readFactSheet, readSheetAndHints } from './player-fact-sheet'
import { readHintedWithoutText } from './player-hints'
import { findPlayerPage } from './player-page'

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

type Printed = { appreciation?: unknown; factsHash: string; sheet: FactSheet }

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

  it('shows the appreciation beside the sheet of a player above the threshold, outside the hash', async () => {
    const before = JSON.parse((await run('facts', 'jan-voorbeeld')).stdout) as Printed

    expect(before).not.toHaveProperty('appreciation')

    const [player] = await database.db.select({ id: players.id }).from(players)
    // A season rating alone makes him the Útblinker of that year.
    await database.db
      .insert(oldSeasonRatings)
      .values({ average: '8.00', name: 'Jan', playerId: player!.id, season: '1999/00' })

    const after = JSON.parse((await run('facts', 'jan-voorbeeld')).stdout) as Printed

    expect(after.appreciation).toMatchObject({ yearWinner: ['1999/00'] })
    expect(after.factsHash).toBe(factsHashOf(after.sheet))
    expect(after.sheet).not.toHaveProperty('appreciation')

    await database.db.delete(oldSeasonRatings)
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

describe('our place on the fact sheet', () => {
  it('comes from the league table of his season', async () => {
    await database.db.insert(standings).values({
      club: 'sc Heerenveen',
      competition: 'Eredivisie',
      drawn: 10,
      goalDifference: 5,
      goalsAgainst: 40,
      goalsFor: 45,
      lost: 10,
      played: 34,
      points: 52,
      position: 7,
      season: '2010/11',
      validOn: '2011-05-15',
      won: 14,
    })

    const sheet = await readFactSheet(database.db, 'jan-voorbeeld')

    expect(sheet?.seasons[0]?.finish).toEqual({ competition: 'Eredivisie', position: 7 })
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

  it('records a text of a player who is not here', async () => {
    await expect(checkTexts(database.db, [], { 'piet-test': entry })).resolves.toMatchObject({
      findings: ['piet-test: is no player here'],
    })
  })
})

describe('the hints of the editors (#2507)', () => {
  // Made-up words and a number that no sheet has.
  const hints = 'Verzonnen bijnaam Kwispel\n\n  droeg nummer 87  '
  const write = (biographyHints: null | string) =>
    database.db.update(persons).set({ biographyHints }).where(eq(persons.slug, 'jan-voorbeeld'))
  const hashNow = async () => {
    const read = await readSheetAndHints(database.db, 'jan-voorbeeld')

    return factsHashOf(read!.sheet, read!.hints)
  }

  afterEach(async () => {
    await write(null)
  })

  it('stand beside the sheet in the command facts, and are no part of it', async () => {
    await write(hints)

    const { stdout } = await run('facts', 'jan-voorbeeld')
    const printed = JSON.parse(stdout) as { factsHash: string; hints: string[]; sheet: FactSheet }

    expect(printed.hints).toEqual(['Verzonnen bijnaam Kwispel', 'droeg nummer 87'])
    expect(JSON.stringify(printed.sheet)).not.toContain('Kwispel')
    // The command runs without the made-up fixed fact, so compare with what it printed.
    expect(printed.factsHash).toBe(factsHashOf(printed.sheet, printed.hints))
  })

  it('change the fingerprint, so check names the player, and allow no number or name', async () => {
    const sheet = await readFactSheet(database.db, 'jan-voorbeeld')
    const text = `Hij heette Kwispel en droeg 87. ${Array.from({ length: 40 }, () => 'woord').join(' ')}`
    const introductions = { 'jan-voorbeeld': { factsHash: factsHashOf(sheet!), round: 1, text } }

    await expect(hashNow()).resolves.toBe(factsHashOf(sheet!))
    await write(hints)

    const { changed, findings } = await checkTexts(database.db, [], introductions)

    expect(changed).toEqual(['jan-voorbeeld'])
    expect(findings.join()).toContain('the number "87"')
    expect(findings.join()).toContain('"Kwispel" is no name')
  })

  it('names the players with hints and without a text', async () => {
    await expect(readHintedWithoutText(database.db, {})).resolves.toEqual([])
    await write(hints)

    await expect(readHintedWithoutText(database.db, {})).resolves.toEqual(['jan-voorbeeld'])
    await expect(
      readHintedWithoutText(database.db, { 'jan-voorbeeld': { factsHash: 'a'.repeat(64), round: 1, text: 'x' } }),
    ).resolves.toEqual([])
    await expect(run('hinted')).resolves.toMatchObject({
      code: 0,
      stdout: 'Players with hints and without a text: jan-voorbeeld.\n',
    })
  })

  it('are not in what the page of a player reads', async () => {
    await write(hints)

    const found = await findPlayerPage('jan-voorbeeld', database.db)

    expect(found.kind).toBe('found')
    expect(JSON.stringify(found)).not.toContain('Kwispel')
  })
})
