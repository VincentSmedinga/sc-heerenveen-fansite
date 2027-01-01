import type { TestDatabase } from '@fansite/db/test-database'

import { seasonStaff, staff, staffFunctions } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { createTestDatabase } from '@fansite/db/test-database'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import MemberPage from './[id]/page'
import StaffPage from './page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

let database: TestDatabase
let memberId: number
let goneId: number

const current = seasonOf(new Date())

beforeAll(async () => {
  database = await createTestDatabase()
  await database.pool.query('DELETE FROM staff')
  await database.db
    .insert(staff)
    .values({ name: 'Theo Trainer', role: 'coach', startDate: `${current.slice(0, 4)}-07-01`, startPrecision: 'day' })
  const [{ insertId: functionId }] = await database.db
    .insert(staffFunctions)
    .values({ plural: 'Verzorgers', position: 1, singular: 'Verzorger', source: 'redactie' })
  const line = { functionId, season: current, source: 'redactie' as const }

  ;[{ insertId: memberId }] = await database.db.insert(seasonStaff).values({ ...line, name: 'Piet Proef' })
  await database.db.insert(seasonStaff).values({ ...line, name: 'Anna Proef' })
  ;[{ insertId: goneId }] = await database.db.insert(seasonStaff).values({ ...line, name: 'Weg Proef', removed: true })
})

afterAll(async () => {
  await database?.drop()
})

const render = async (query: Record<string, string> = {}) =>
  renderToStaticMarkup(await StaffPage({ searchParams: Promise.resolve(query) }))

describe('the page with the staff of a season', () => {
  it('shows the head coach to read, and the members by function with named buttons', async () => {
    const html = await render()

    expect(html).toContain('Theo Trainer')
    expect(html).toContain('Verzorgers')
    expect(html.indexOf('Anna Proef')).toBeLessThan(html.indexOf('Piet Proef'))
    expect(html).not.toContain('Weg Proef')
    expect(html).toContain('aria-label="Wijzigen: Piet Proef, Verzorger"')
    expect(html).toContain('aria-label="Ja, haal weg: Piet Proef, Verzorger"')
    expect(html).not.toContain('aria-label="Wijzigen: Theo Trainer')
  })

  it('has the form for a season without staff', async () => {
    const html = await render({ seizoen: 'onbekend' })

    expect(html).toContain(`Staflid toevoegen aan ${current}`)
  })

  it('gives the notice of the last action the focus', async () => {
    const html = await render({ gedaan: 'weggehaald', lid: '3' })

    expect(html).toContain('id="gedaan"')
    expect(html).toContain('tabindex="-1"')
    expect(html).toContain('Het staflid is weggehaald.')
    expect(await render({ gedaan: '__proto__' })).not.toContain('id="gedaan"')
  })

  it('has a form to change a member, and none for a removed one', async () => {
    const page = (id: number) => MemberPage({ params: Promise.resolve({ id: String(id) }) })
    const html = renderToStaticMarkup(await page(memberId))

    expect(html).toContain('value="Piet Proef"')
    await expect(page(goneId)).rejects.toThrow('not found')
  })
})
