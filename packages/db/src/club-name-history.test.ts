import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { ClubNameHistory } from './club-name-history.ts'
import type { TestDatabase } from './test-database.ts'

import { clubNameHistory, fillClubNamePeriods, migrateClubNamePeriods } from './club-name-history.ts'
import { listClubNamePeriods, nameOnDay, removeClubNamePeriods, replaceClubNamePeriods } from './club-name-periods.ts'
import { adminUsers, auditLog, clubNamePeriods, clubNames, clubs } from './schema.ts'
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
  await database.pool.query('DELETE FROM club_name_periods')
  await database.pool.query('DELETE FROM club_names')
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM clubs')
  await database.pool.query('DELETE FROM admin_users')
  await database.pool.query("INSERT INTO admin_users (email, role) VALUES ('redactie@example.org', 'editor')")
  adminId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
})

// Every club here is made up, with a table of its own, except in the last block.
const history: readonly ClubNameHistory[] = [
  {
    names: [
      { name: 'FC Oefenstad' },
      { name: 'Oefenstad Boys', startDay: '2008-03-01' },
      { name: 'PEC Oefenstad', startSeason: '2012/13' },
      { name: 'FC Oefenstad', startSeason: '2016/17' },
    ],
    slug: 'pec-oefenstad',
  },
  { names: [{ name: 'Sport Voorbeeld' }, { name: 'SV Voorbeeld', startSeason: '1999/00' }], slug: 'sv-voorbeeld' },
]

async function addClub(name: string, slug: string, spellings: string[] = []) {
  const [inserted] = await database.db.insert(clubs).values({ name, slug }).$returningId()

  if (spellings.length > 0) {
    await database.db.insert(clubNames).values(spellings.map((spelling) => ({ clubId: inserted!.id, name: spelling })))
  }

  return inserted!.id
}

const lines: string[] = []
const options = { history, write: (line: string) => lines.push(line) }

async function snapshot() {
  return {
    audit: await database.db.select().from(auditLog),
    clubs: await database.db.select().from(clubs),
    names: await database.db.select().from(clubNames),
    periods: await database.db.select().from(clubNamePeriods),
  }
}

describe('fillClubNamePeriods', () => {
  beforeEach(() => {
    lines.length = 0
  })

  it('gives a club its list in order, and puts the names the club does not have in club_names', async () => {
    const id = await addClub('PEC Oefenstad', 'pec-oefenstad', ['Oefenstad'])

    expect(await fillClubNamePeriods(database.db, options)).toEqual({ conflicts: [], filled: ['pec-oefenstad'] })
    expect(await listClubNamePeriods(database.db, id)).toEqual([
      { name: 'FC Oefenstad', note: null, startDay: null, startSeason: null },
      { name: 'Oefenstad Boys', note: null, startDay: '2008-03-01', startSeason: null },
      { name: 'PEC Oefenstad', note: null, startDay: null, startSeason: '2012/13' },
      { name: 'FC Oefenstad', note: null, startDay: null, startSeason: '2016/17' },
    ])
    expect(
      (await database.db.select().from(clubNames).where(eq(clubNames.clubId, id))).map((row) => row.name).sort(),
    ).toEqual(['FC Oefenstad', 'Oefenstad', 'Oefenstad Boys'])
    expect(lines).toEqual([])
  })

  it('writes nothing in the log, since no editor did it', async () => {
    await addClub('PEC Oefenstad', 'pec-oefenstad')
    await fillClubNamePeriods(database.db, options)

    expect(await database.db.select().from(auditLog)).toEqual([])
  })

  it('writes nothing the second time', async () => {
    await addClub('PEC Oefenstad', 'pec-oefenstad')
    await addClub('SV Voorbeeld', 'sv-voorbeeld')
    await fillClubNamePeriods(database.db, options)

    const before = await snapshot()

    expect(await fillClubNamePeriods(database.db, options)).toEqual({ conflicts: [], filled: [] })
    expect(await snapshot()).toEqual(before)
  })

  it('leaves a club that is not on the site alone, and fills the others', async () => {
    await addClub('SV Voorbeeld', 'sv-voorbeeld')

    expect(await fillClubNamePeriods(database.db, options)).toEqual({ conflicts: [], filled: ['sv-voorbeeld'] })
    expect(await database.db.select().from(clubNamePeriods)).toHaveLength(2)
  })

  it('leaves the list of an editor alone, and the names it did not add', async () => {
    const id = await addClub('PEC Oefenstad', 'pec-oefenstad')

    await replaceClubNamePeriods(database.db, adminId, id, [
      { name: 'Eigen Naam', note: null, startDay: null, startSeason: null },
    ])

    const before = await snapshot()

    expect(await fillClubNamePeriods(database.db, options)).toEqual({ conflicts: [], filled: [] })
    expect(await snapshot()).toEqual(before)
  })

  it('does not bring back a list that an editor took away', async () => {
    const id = await addClub('PEC Oefenstad', 'pec-oefenstad')

    await replaceClubNamePeriods(database.db, adminId, id, [
      { name: 'Eigen Naam', note: null, startDay: null, startSeason: null },
    ])
    await removeClubNamePeriods(database.db, adminId, id)

    expect(await fillClubNamePeriods(database.db, options)).toEqual({ conflicts: [], filled: [] })
    expect(await database.db.select().from(clubNamePeriods)).toEqual([])
  })

  it('does not fill a club of which an editor saved an empty list', async () => {
    const id = await addClub('PEC Oefenstad', 'pec-oefenstad')

    await replaceClubNamePeriods(database.db, adminId, id, [])

    expect(await fillClubNamePeriods(database.db, options)).toEqual({ conflicts: [], filled: [] })
    expect(await database.db.select().from(clubNamePeriods)).toEqual([])
  })

  it('skips the whole club when a name belongs to another club, and says so in one line', async () => {
    await addClub('PEC Oefenstad', 'pec-oefenstad')
    await addClub('Boys United', 'boys-united', ['Oefenstad Boys'])

    expect(await fillClubNamePeriods(database.db, options)).toEqual({
      conflicts: [{ club: 'pec-oefenstad', name: 'Oefenstad Boys', owner: 'Boys United' }],
      filled: [],
    })
    expect(await database.db.select().from(clubNamePeriods)).toEqual([])
    expect(await database.db.select().from(clubNames)).toHaveLength(1)
    expect(lines).toEqual(['The names of pec-oefenstad were not filled: "Oefenstad Boys" belongs to Boys United.'])
  })

  it('finds a name of another club without a difference in capitals, accents or punctuation', async () => {
    await addClub('SV Voorbeeld', 'sv-voorbeeld')
    await addClub('Sport-Voorbeeld', 'sport-voorbeeld')

    const result = await fillClubNamePeriods(database.db, options)

    expect(result.filled).toEqual([])
    expect(result.conflicts.map((conflict) => conflict.owner)).toEqual(['Sport-Voorbeeld'])
  })

  it('changes no name, slug or address, and adds or merges no club', async () => {
    await addClub('PEC Oefenstad', 'pec-oefenstad')
    await addClub('SV Voorbeeld', 'sv-voorbeeld')

    const before = await database.db.select().from(clubs)

    await fillClubNamePeriods(database.db, options)

    expect(await database.db.select().from(clubs)).toEqual(before)
  })

  it('runs after the migrations with the table of the site', async () => {
    await addClub('PEC Zwolle', 'pec-zwolle', ['FC Zwolle'])
    await migrateClubNamePeriods(database.db, { write: (line) => lines.push(line) })

    expect((await database.db.select().from(clubNamePeriods)).map((row) => row.name)).toEqual([
      'FC Zwolle',
      'PEC Zwolle',
    ])
    expect(lines).toEqual([])
  })
})

describe('the table of the site', () => {
  it('has one list for each club, in the order of the rules of the table', () => {
    const slugs = clubNameHistory.map((club) => club.slug)

    expect(new Set(slugs).size).toBe(slugs.length)
    expect(slugs).toHaveLength(14)

    for (const club of clubNameHistory) {
      const [first, ...others] = club.names

      expect(first?.startDay ?? first?.startSeason, club.slug).toBeUndefined()
      expect(others.length, club.slug).toBeGreaterThan(0)

      for (const [index, entry] of others.entries()) {
        expect(
          [entry.startDay, entry.startSeason].filter((start) => start !== undefined),
          club.slug,
        ).toHaveLength(1)
        expect(entry.startSeason ?? '2000/01', club.slug).toMatch(/^\d{4}\/\d{2}$/)
        expect(entry.startDay ?? '2000-01-01', club.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/)

        const start = (entry: (typeof club.names)[number]) =>
          entry.startDay ?? `${entry.startSeason?.slice(0, 4) ?? ''}-07-01`
        const previous = club.names[index]!

        if (previous !== first) {
          expect(start(entry) > start(previous), `${club.slug} ${entry.name}`).toBe(true)
        }
      }
    }
  })

  it('fills every club of the table in a database of made-up clubs, without a conflict', async () => {
    for (const club of clubNameHistory) {
      await addClub(club.names.at(-1)!.name, club.slug)
    }

    const lines: string[] = []
    const result = await fillClubNamePeriods(database.db, { write: (line) => lines.push(line) })

    expect(lines).toEqual([])
    expect(result.filled).toHaveLength(14)
  })

  it('gives the name of the day: FC Den Haag in 1990/91 and ADO Den Haag from 1992 to 1994', async () => {
    const id = await addClub('ADO Den Haag', 'ado-den-haag')

    await fillClubNamePeriods(database.db)

    const list = await listClubNamePeriods(database.db, id)

    expect(nameOnDay(list, '1990-10-28')).toBe('FC Den Haag')
    expect(nameOnDay(list, '1993-03-01')).toBe('ADO Den Haag')
    expect(nameOnDay(list, '1995-03-01')).toBe('FC Den Haag')
    expect(nameOnDay(list, '1996-06-30')).toBe('FC Den Haag')
    expect(nameOnDay(list, '1996-07-01')).toBe('ADO Den Haag')
  })

  it('gives RBC its new name on 1 January 2000, in the middle of a season', async () => {
    const id = await addClub('RBC Roosendaal', 'rbc-roosendaal')

    await fillClubNamePeriods(database.db)

    const list = await listClubNamePeriods(database.db, id)

    expect(nameOnDay(list, '1999-12-31')).toBe('RBC')
    expect(nameOnDay(list, '2000-01-01')).toBe('RBC Roosendaal')
  })
})
