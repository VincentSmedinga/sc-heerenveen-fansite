import type { TestDatabase } from '@fansite/db/test-database'

import { adminUsers, auditLog, seasonStaff, staffFunctions } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { emptyStaffValues, type StaffFormState, type StaffValues } from '#src/beheer/staff-fields'

import { submitAddStaff, submitChangeStaff, submitRemoveStaff } from './actions'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

let database: TestDatabase
let userId: number
let coachId: number

const current = seasonOf(new Date())
const previous: StaffFormState = { errors: {}, values: emptyStaffValues }

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  requireRole.mockReset()
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM season_staff')
  await database.pool.query('DELETE FROM staff_functions')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId })
  const [{ insertId }] = await database.db
    .insert(staffFunctions)
    .values({ plural: 'Keeperstrainers', position: 1, singular: 'Keeperstrainer', source: 'jubileumboek' })

  coachId = insertId
})

function form(values: Partial<StaffValues>) {
  const data = new FormData()

  for (const [name, value] of Object.entries({ ...emptyStaffValues, ...values })) {
    data.set(name, value)
  }

  return data
}

const add = (values: Partial<StaffValues>, season = current) => submitAddStaff(season, previous, form(values))

const rows = () => database.db.select().from(seasonStaff).orderBy(asc(seasonStaff.id))

const log = () => database.db.select().from(auditLog).orderBy(asc(auditLog.id))

/** A line as the command `import:staff-list` stores it. */
async function listed(name: string, season = current) {
  const [{ insertId }] = await database.db
    .insert(seasonStaff)
    .values({ functionId: coachId, name, season, source: 'jubileumboek' })

  return insertId
}

describe('adding a member of the staff', () => {
  it('stores a line of the editors, ends on the season and logs it', async () => {
    await expect(add({ functie: String(coachId), naam: '  Piet   Proef ' })).rejects.toThrow('gedaan=toegevoegd')

    const [row] = await rows()

    expect(row).toMatchObject({ name: 'Piet Proef', removed: false, season: current, source: 'redactie' })
    expect(await log()).toMatchObject([
      { action: 'staff.add', detail: `Toegevoegd: Piet Proef, Keeperstrainer, ${current}`, itemId: row!.id, userId },
    ])
  })

  it('makes a new function at the end of the order', async () => {
    await expect(
      add({ enkelvoud: 'Materiaalman', functie: 'nieuw', meervoud: 'Materiaalmannen', naam: 'Kees Proef' }),
    ).rejects.toThrow('gedaan=toegevoegd')

    expect(await database.db.select().from(staffFunctions).orderBy(asc(staffFunctions.position))).toMatchObject([
      { singular: 'Keeperstrainer' },
      { plural: 'Materiaalmannen', position: 2, singular: 'Materiaalman', source: 'redactie' },
    ])
  })

  it('gives each field that is wrong its own error', async () => {
    expect((await add({ enkelvoud: 'Verzorger' })).errors).toMatchObject({
      enkelvoud: expect.stringContaining('Alleen voor een nieuwe functie'),
      functie: 'Kies een functie.',
      naam: 'Vul een naam in.',
    })
    expect((await add({ functie: 'nieuw', naam: 'x'.repeat(200) })).errors).toMatchObject({
      enkelvoud: expect.stringContaining('enkelvoud'),
      meervoud: expect.stringContaining('meervoud'),
      naam: expect.stringContaining('Hoogstens'),
    })
    expect(
      (await add({ enkelvoud: 'Hoofdtrainer', functie: 'nieuw', meervoud: 'Hoofdtrainers', naam: 'Jan' })).errors,
    ).toMatchObject({ enkelvoud: expect.stringContaining('hoofdtrainers') })
    expect(
      (await add({ enkelvoud: 'keeperstrainer', functie: 'nieuw', meervoud: 'Keeperstrainers', naam: 'Jan' })).errors,
    ).toMatchObject({ enkelvoud: expect.stringContaining('bestaat al') })
    expect(await rows()).toEqual([])
    expect(await log()).toEqual([])
  })

  it('refuses the same name twice in one function and season, and says why', async () => {
    await listed('Piet Proef')

    expect((await add({ functie: String(coachId), naam: 'piet proef' })).errors).toEqual({
      naam: `piet proef staat in ${current} al bij de functie Keeperstrainer.`,
    })
    expect(await rows()).toHaveLength(1)
  })

  it('brings back a person who was removed', async () => {
    const id = await listed('Piet Proef')

    await expect(submitRemoveStaff(id)).rejects.toThrow('gedaan=weggehaald')
    await expect(add({ functie: String(coachId), naam: 'Piet Proef' })).rejects.toThrow('gedaan=toegevoegd')

    expect(await rows()).toMatchObject([{ id, removed: false, source: 'redactie' }])
  })

  it('refuses a season we do not know', async () => {
    await expect(add({ functie: String(coachId), naam: 'Jan' }, '1801/02')).rejects.toThrow('fout=seizoen')
    expect(await rows()).toEqual([])
  })
})

describe('changing and removing a member of the staff', () => {
  const change = (id: number, values: Partial<StaffValues>) => submitChangeStaff(id, previous, form(values))

  it('leaves the old name behind as removed, so the command does not put it back', async () => {
    const id = await listed('Piet Prooef')

    await expect(change(id, { functie: String(coachId), naam: 'Piet Proef' })).rejects.toThrow('gedaan=opgeslagen')

    expect(await rows()).toMatchObject([
      { id, name: 'Piet Prooef', removed: true, source: 'redactie' },
      { name: 'Piet Proef', removed: false, source: 'redactie' },
    ])
    expect(await log()).toMatchObject([
      {
        action: 'staff.edit',
        detail: `Gewijzigd: Piet Prooef, Keeperstrainer → Piet Proef, Keeperstrainer, ${current}`,
      },
    ])
  })

  it('changes the function, and leaves the old one behind as removed', async () => {
    const id = await listed('Piet Proef')
    const [{ insertId: functionId }] = await database.db
      .insert(staffFunctions)
      .values({ plural: 'Verzorgers', position: 2, singular: 'Verzorger', source: 'redactie' })

    await expect(change(id, { functie: String(functionId), naam: 'Piet Proef' })).rejects.toThrow('gedaan=opgeslagen')

    expect(await rows()).toMatchObject([
      { functionId: coachId, id, removed: true },
      { functionId, name: 'Piet Proef', removed: false, source: 'redactie' },
    ])
    expect(await log()).toMatchObject([
      { action: 'staff.edit', detail: `Gewijzigd: Piet Proef, Keeperstrainer → Piet Proef, Verzorger, ${current}` },
    ])
  })

  it('changes only the capitals in the line itself', async () => {
    const id = await listed('piet proef')

    await expect(change(id, { functie: String(coachId), naam: 'Piet Proef' })).rejects.toThrow('gedaan=opgeslagen')

    expect(await rows()).toMatchObject([{ id, name: 'Piet Proef', removed: false, source: 'redactie' }])
  })

  it('does nothing for a save that changes nothing', async () => {
    const id = await listed('Piet Proef')

    await expect(change(id, { functie: String(coachId), naam: 'Piet Proef' })).rejects.toThrow('gedaan=ongewijzigd')

    expect(await rows()).toMatchObject([{ source: 'jubileumboek' }])
    expect(await log()).toEqual([])
  })

  it('refuses the name of another member of the same function, and keeps both', async () => {
    await listed('Piet Proef')
    const id = await listed('Kees Proef')

    expect((await change(id, { functie: String(coachId), naam: 'Piet Proef' })).errors).toHaveProperty('naam')
    expect(await rows()).toMatchObject([
      { name: 'Piet Proef', removed: false },
      { name: 'Kees Proef', removed: false },
    ])
  })

  it('removes a member by keeping the line, and logs it', async () => {
    const id = await listed('Piet Proef')

    await expect(submitRemoveStaff(id)).rejects.toThrow('gedaan=weggehaald')

    expect(await rows()).toMatchObject([{ id, removed: true, source: 'redactie' }])
    expect(await log()).toMatchObject([
      { action: 'staff.remove', detail: `Weggehaald: Piet Proef, Keeperstrainer, ${current}`, itemId: id, userId },
    ])
  })

  it('says so for a member who is gone', async () => {
    await expect(submitRemoveStaff(999)).rejects.toThrow('fout=weg')
    await expect(change(999, { functie: String(coachId), naam: 'Jan' })).rejects.toThrow('fout=weg')
  })
})
