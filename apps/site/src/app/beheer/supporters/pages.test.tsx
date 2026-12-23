import type { TestDatabase } from '@fansite/db/test-database'

import {
  adminUsers,
  auditLog,
  persons,
  supporterBlockedAddresses,
  supporters,
  supporterStories,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { blockedAddressHash } from '#src/fans/blocked-addresses'
import { screenNameKey } from '#src/fans/screen-name'

import SupporterPage from './[id]/page'
import { blockAccount, renameAccount, unblockAccount } from './actions'
import { forgetAddress } from './adressen/actions'
import AllowAddressPage, { metadata as addressMetadata } from './adressen/page'
import SupportersPage, { metadata } from './page'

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
const ids = { editor: 0, owner: 0 }
let rotzak = 0

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  requireRole.mockReset()
  await database.pool.query('DELETE FROM audit_log')
  await database.db.delete(supporterBlockedAddresses)
  await database.db.delete(supporters)
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'redacteur@example.test', 'editor', 'Ruben')
  await createAccount(database.db, 'eigenaar@example.test', 'owner', 'Eva')

  const accounts = await database.db.select().from(adminUsers)

  ids.editor = accounts.find(({ role }) => role === 'editor')?.id ?? 0
  ids.owner = accounts.find(({ role }) => role === 'owner')?.id ?? 0

  const [inserted] = await database.db.insert(supporters).values({
    createdAt: new Date('2026-11-20T10:00:00Z'),
    email: 'rotzak@example.test',
    screenName: '<b>Rotzak</b>',
    screenNameKey: 'rotzak',
  })

  rotzak = inserted.insertId
  as('editor')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

function as(role: keyof typeof ids) {
  requireRole.mockResolvedValue({ email: '', firstName: '', role, userId: ids[role] })
}

const list = async (searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(await SupportersPage({ searchParams: Promise.resolve(searchParams) }))
const one = async (id = rotzak, searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await SupporterPage({ params: Promise.resolve({ id: String(id) }), searchParams: Promise.resolve(searchParams) }),
  )
const formWith = (values: Record<string, string>) => {
  const data = new FormData()

  for (const [name, value] of Object.entries(values)) {
    data.set(name, value)
  }

  return data
}

describe('the screen of the supporters', () => {
  it('asks for the owner or an editor, and tells search engines to stay away', async () => {
    requireRole.mockRejectedValue(new Error('not found'))

    await expect(list()).rejects.toThrow('not found')
    await expect(one()).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })

  it('lists the accounts as text, without an address, for the owner too', async () => {
    as('owner')

    const html = await list()

    expect(html).toContain('&lt;b&gt;Rotzak&lt;/b&gt;')
    expect(html).not.toContain('<b>Rotzak')
    expect(html).not.toContain('example.test')
    expect(html).toContain('href="/beheer/supporters/' + rotzak + '"')
    expect(html).toContain('Aangemaakt op 20 november 2026')
  })

  it('finds an account by a part of its name, and says when nothing matches', async () => {
    expect(await list({ zoek: 'ROTZ' })).toContain('Rotzak')
    expect(await list({ zoek: 'zzz' })).toContain('Geen enkele schermnaam bevat dit.')
  })

  it('links the owner, and no editor, to the page that lets a blocked address in', async () => {
    const editor = await list()

    expect(editor).not.toContain('Andere lijsten')
    expect(editor).not.toContain('/beheer/supporters/adressen')
    expect(editor).not.toContain('E-mailadres')

    as('owner')

    const owner = await list()

    expect(owner).toContain('Andere lijsten')
    expect(owner).toContain('href="/beheer/supporters/adressen">Een geblokkeerd adres weer toelaten</a>')
    expect(owner).toContain('Alleen voor de eigenaar')
    expect(owner).not.toContain('Laat dit adres weer aanmelden')
    // On a phone the card comes first, so it is also first in the source.
    expect(owner.indexOf('Andere lijsten')).toBeLessThan(owner.indexOf('Zoek op schermnaam'))
  })

  it('has the form of the address page for the owner only, hidden from search engines', async () => {
    requireRole.mockImplementation(async (...roles: string[]) => {
      if (!roles.includes('editor')) {
        throw new Error('not found')
      }
    })
    await expect(AllowAddressPage()).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenCalledWith('owner')

    requireRole.mockReset()
    as('owner')

    const html = renderToStaticMarkup(await AllowAddressPage())

    expect(html).toContain('Laat dit adres weer aanmelden')
    expect(html).toContain('href="/beheer/supporters"')
    expect(addressMetadata.robots).toEqual({ follow: false, index: false })
  })
})

describe('the page of one account', () => {
  it('never holds the address for an editor, and has it for the owner', async () => {
    expect(await one()).not.toContain('rotzak@example.test')
    expect(await one()).not.toContain('E-mailadres')

    as('owner')

    expect(await one()).toContain('rotzak@example.test')
  })

  it('has buttons that say which account they belong to', async () => {
    const html = await one()

    expect(html).toContain('Pas de naam van &lt;b&gt;Rotzak&lt;/b&gt; aan')
    expect(html).toContain('Blokkeer &lt;b&gt;Rotzak&lt;/b&gt;')
    expect(html).toContain('>Ongepaste schermnaam<')
    expect(html).toContain('>Doet zich voor als een ander<')
    expect(html).toContain('>Misbruik van een spel<')
    expect(html).toMatch(/>Anders</)
    expect(html).not.toContain('Hef de blokkade')
  })

  it('has the facts and the stories first, and the name and the block beside them', async () => {
    const [person] = await database.db.insert(persons).values({ name: 'Jan Verzonnen', slug: 'jan-verzonnen' })

    await database.db.insert(supporterStories).values({
      personId: person.insertId,
      submittedAt: new Date('2026-11-22T10:00:00Z'),
      supporterId: rotzak,
      text: 'Een verzonnen verhaal.',
    })

    const html = await one()
    const at = (part: string) => html.indexOf(part)
    const side = at('aria-label="Naast de gegevens"')

    expect(side).toBeGreaterThan(at('id="gegevens-kop"'))
    expect(side).toBeGreaterThan(at('id="tribune-kop"'))
    expect(at('id="naam-kop"')).toBeGreaterThan(side)
    expect(at('id="blokkade-kop"')).toBeGreaterThan(at('id="naam-kop"'))
  })

  it('offers to lift the block of a blocked account, and says why it is blocked', async () => {
    await database.db
      .update(supporters)
      .set({ disabledAt: new Date('2026-11-21T09:00:00Z'), disabledReason: 'misbruik van een spel' })

    const html = await one()

    expect(html).toContain('Hef de blokkade van &lt;b&gt;Rotzak&lt;/b&gt; op')
    expect(html).toContain('sinds 21 november 2026: misbruik van een spel')
    expect(html).not.toContain('Blokkeer &lt;b&gt;')
  })

  it('answers not found for an account that is not there or a number that is not one', async () => {
    await expect(one(rotzak + 100)).rejects.toThrow('not found')
    await expect(one('abc' as never)).rejects.toThrow('not found')
  })
})

describe('the actions', () => {
  it('rename: shows the error of the field, or ends on the page of the account', async () => {
    expect(await renameAccount(rotzak, { value: '' }, formWith({ schermnaam: 'Redactie' }))).toEqual({
      error: 'Die naam lijkt op de club, de site of de redactie. Kies een andere.',
      value: 'Redactie',
    })
    await expect(renameAccount(rotzak, { value: '' }, formWith({ schermnaam: 'Vriendelijk' }))).rejects.toThrow(
      `redirect to /beheer/supporters/${rotzak}?gedaan=naam`,
    )
    await expect(renameAccount(rotzak + 100, { value: '' }, formWith({ schermnaam: 'Vriendelijk' }))).rejects.toThrow(
      'redirect to /beheer/supporters?fout=weg',
    )
    expect((await database.db.select().from(supporters))[0]?.screenNameKey).toBe(screenNameKey('Vriendelijk'))
  })

  it('block: needs a reason, and for "anders" an explanation, and writes a line', async () => {
    const empty = { errors: {}, values: { reden: '', toelichting: '' } }

    expect(await blockAccount(rotzak, empty, formWith({}))).toMatchObject({ errors: { reden: 'Kies een reden.' } })
    expect(await blockAccount(rotzak, empty, formWith({ reden: 'anders' }))).toMatchObject({
      errors: { toelichting: expect.any(String) as string },
    })
    await expect(blockAccount(rotzak, empty, formWith({ reden: 'misbruik' }))).rejects.toThrow(
      `redirect to /beheer/supporters/${rotzak}?gedaan=geblokkeerd`,
    )
    expect((await database.db.select().from(supporters))[0]?.disabledReason).toBe('misbruik van een spel')
    expect((await database.db.select().from(auditLog)).map(({ action, userId }) => ({ action, userId }))).toEqual([
      { action: 'supporter.block', userId: ids.editor },
    ])
  })

  it('unblock: lifts the block', async () => {
    await database.db.update(supporters).set({ disabledAt: new Date(), disabledReason: 'x' })
    await expect(unblockAccount(rotzak)).rejects.toThrow(`gedaan=vrijgegeven`)
    expect((await database.db.select().from(supporters).where(eq(supporters.id, rotzak)))[0]?.disabledAt).toBeNull()
  })

  it('refuse every action for a role that may not', async () => {
    requireRole.mockRejectedValue(new Error('not found'))

    await expect(unblockAccount(rotzak)).rejects.toThrow('not found')
    await expect(forgetAddress({ value: '' }, formWith({ adres: 'x@example.test' }))).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenLastCalledWith('owner')
  })

  it('forget the address: only the owner, with a line without the address', async () => {
    as('owner')
    await database.db
      .insert(supporterBlockedAddresses)
      .values({ addressHash: blockedAddressHash('rotzak@example.test'), blockedAt: new Date() })

    expect(await forgetAddress({ value: '' }, formWith({ adres: 'geen adres' }))).toMatchObject({
      error: expect.any(String) as string,
    })
    expect(await forgetAddress({ value: '' }, formWith({ adres: 'rotzak@example.test' }))).toEqual({
      done: 'removed',
      value: '',
    })
    expect(await forgetAddress({ value: '' }, formWith({ adres: 'rotzak@example.test' }))).toEqual({
      done: 'none',
      value: '',
    })
    expect(JSON.stringify(await database.db.select().from(auditLog))).not.toContain('example.test')
  })
})

describe('a number of accounts from 1.000 (#1760)', () => {
  it('has a point between the thousands', async () => {
    await database.db.insert(supporters).values(
      Array.from({ length: 1000 }, (_, index) => ({
        createdAt: new Date('2026-11-20T10:00:00Z'),
        email: `proef${index}@example.test`,
        screenName: `Proef ${index}`,
        screenNameKey: `proef${index}`,
      })),
    )

    expect((await list()).replaceAll('<!-- -->', '')).toContain('1.001 accounts.')
  })
})
