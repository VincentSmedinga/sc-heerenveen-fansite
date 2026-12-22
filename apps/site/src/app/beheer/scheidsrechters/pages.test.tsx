import type { TestDatabase } from '@fansite/db/test-database'

import { adminUsers, referees, refereeSpellings } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as refereesModule from '#src/beheer/referees'

import { createAccount } from '#src/beheer/accounts'

import RefereePage from './[id]/page'
import { submitMergeReferees, submitReferee } from './actions'
import ListPage from './page'
import MergePage from './samenvoegen/page'

const { failing, requireRole } = vi.hoisted(() => ({ failing: { on: false }, requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('#src/beheer/referees', async (importOriginal) => {
  const original = await importOriginal<typeof refereesModule>()
  const fail = () => Promise.reject(new Error('the database is gone'))

  return {
    ...original,
    mergeReferees: (...args: Parameters<typeof original.mergeReferees>) =>
      failing.on ? fail() : original.mergeReferees(...args),
    saveReferee: (...args: Parameters<typeof original.saveReferee>) =>
      failing.on ? fail() : original.saveReferee(...args),
  }
})
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

let database: TestDatabase
let jan: number
let karin: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  requireRole.mockReset()
  failing.on = false
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM referees')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  const userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0

  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId })

  const add = async (familyName: string, givenName: string, country: null | string) => {
    const [row] = await database.db.insert(referees).values({ country, familyName, givenName }).$returningId()

    await database.db.insert(refereeSpellings).values({ refereeId: row!.id, spelling: `${givenName} ${familyName}` })

    return row!.id
  }

  jan = await add('Voorbeeld', 'Jan', 'NL')
  karin = await add('Proefstad', 'Karin', null)
})

const list = async (searchParams: Record<string, string>) =>
  renderToStaticMarkup(await ListPage({ searchParams: Promise.resolve(searchParams) }))
const refereePage = async (id: string, searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await RefereePage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(searchParams) }),
  )
const mergePage = async (searchParams: Record<string, string>) =>
  renderToStaticMarkup(await MergePage({ searchParams: Promise.resolve(searchParams) }))
const form = (values: Record<string, string>) => {
  const data = new FormData()

  for (const [name, value] of Object.entries(values)) {
    data.set(name, value)
  }

  return data
}
const empty = { errors: {}, values: { achternaam: '', land: '', tussenvoegsel: '', voornaam: '' } }

describe('the list of the referees', () => {
  it('lists them by family name, with the country in words, only for an owner or an editor', async () => {
    const html = await list({})

    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(html.indexOf('Karin Proefstad')).toBeLessThan(html.indexOf('Jan Voorbeeld'))
    expect(html).toContain('Onbekend')
    expect(html).toContain('Nederland')
    expect(html).toContain(`href="/beheer/scheidsrechters/${jan}"`)
  })

  it('aligns the number of matches to the end', async () => {
    const html = await list({})

    expect(html).toMatch(/<th class="hf-numeric"[^>]*>(?:(?!<\/th>).)*Wedstrijden/)
    expect(html).toContain('<td class="hf-numeric">0</td>')
  })

  it('shows those without a country, and searches', async () => {
    const without = await list({ tonen: 'zonder-land' })

    expect(without).toContain('Karin Proefstad')
    expect(without).not.toContain('Jan Voorbeeld')
    expect(await list({ q: 'voorb' })).not.toContain('Karin Proefstad')
    expect(await list({ q: 'niemand' })).toContain('Geen scheidsrechter gevonden met “niemand”.')
  })
})

describe('the page of a referee', () => {
  it('has the form, the spellings and the merge, with the name in the buttons', async () => {
    const html = await refereePage(String(jan))

    expect(html).toContain('aria-label="Opslaan: Jan Voorbeeld"')
    expect(html).toContain('Bekijk wat samenvoegen met Jan Voorbeeld doet')
    expect(html).toContain('<option value="NL" selected="">')
    await expect(refereePage('999999')).rejects.toThrow('not found')
  })

  it('saves and says so, and puts a wrong field and a taken name at the field', async () => {
    const good = { achternaam: 'Voorbeeld', land: 'DE', tussenvoegsel: '', voornaam: 'Jan' }

    await expect(submitReferee(jan, empty, form(good))).rejects.toThrow(
      `redirect to /beheer/scheidsrechters/${jan}?gedaan=opgeslagen`,
    )
    await expect(submitReferee(999_999, empty, form(good))).rejects.toThrow('?fout=weg')
    expect((await submitReferee(jan, empty, form({ ...good, achternaam: '' }))).errors.achternaam).toBeDefined()
    expect((await submitReferee(karin, empty, form({ ...good, land: '' }))).errors.achternaam).toContain(
      'Jan Voorbeeld',
    )
    failing.on = true
    expect((await submitReferee(jan, empty, form(good))).failure).toContain('niet opgeslagen')
  })
})

describe('the actions of the referees', () => {
  it('need an owner or an editor, and change nothing without one', async () => {
    const good = { achternaam: 'Voorbeeld', land: 'DE', tussenvoegsel: '', voornaam: 'Jan' }
    const before = await database.db.select().from(referees)

    requireRole.mockReset()
    requireRole.mockRejectedValue(new Error('not found'))
    await expect(submitReferee(jan, empty, form(good))).rejects.toThrow('not found')
    await expect(submitMergeReferees(karin, jan)).rejects.toThrow('not found')

    expect(requireRole.mock.calls).toEqual([
      ['owner', 'editor'],
      ['owner', 'editor'],
    ])
    expect(await database.db.select().from(referees)).toEqual(before)
  })
})

describe('the page that merges two referees', () => {
  it('keeps the first, or the other when chosen, and says why it can not', async () => {
    const html = await mergePage({ met: String(karin), scheidsrechter: String(jan) })

    expect(html).toContain('Voeg Karin Proefstad samen met Jan Voorbeeld')
    expect(await mergePage({ blijft: String(karin), met: String(karin), scheidsrechter: String(jan) })).toContain(
      'Voeg Jan Voorbeeld samen met Karin Proefstad',
    )
    expect(await mergePage({ met: String(jan), scheidsrechter: String(jan) })).toContain('twee keer dezelfde')
    expect(await mergePage({})).toContain('bestaat niet meer')
  })

  it('merges and ends on the one that stays, or says that it did not', async () => {
    failing.on = true
    expect((await submitMergeReferees(karin, jan)).failure).toContain('niet samengevoegd')
    failing.on = false
    await expect(submitMergeReferees(karin, jan)).rejects.toThrow(
      `redirect to /beheer/scheidsrechters/${jan}?gedaan=samengevoegd`,
    )
    await expect(submitMergeReferees(karin, jan)).rejects.toThrow('/beheer/scheidsrechters/samenvoegen')
  })
})
