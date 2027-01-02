import type { TestDatabase } from '@fansite/db/test-database'

import { adminUsers, auditLog } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { parseLastDay, parseMessage, proposedLastDay, switchBlackThemeOn } from '#src/beheer/black-theme'
import { readBlackTheme } from '#src/black-theme'

import { submitOff, submitTheme } from './actions'
import ThemePage from './page'

const { requireRole, revalidatePath } = vi.hoisted(() => ({ requireRole: vi.fn(), revalidatePath: vi.fn() }))

// FocusOnLoad shows nothing, so this stand-in says which element it gives the focus.
vi.mock('#src/FocusOnLoad', () => ({ FocusOnLoad: ({ id }: { id: string }) => <span data-focus={id} /> }))
vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/cache', () => ({ revalidatePath }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

let database: TestDatabase
let owner = 0

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM black_theme')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'eigenaar@example.invalid', 'owner', 'Eva')
  ;[{ id: owner } = { id: 0 }] = await database.db.select({ id: adminUsers.id }).from(adminUsers)
  requireRole.mockReset()
  requireRole.mockResolvedValue({ role: 'owner', userId: owner })
  revalidatePath.mockReset()
})

const form = (day: string, text = '') => {
  const data = new FormData()
  data.set('dag', day)
  data.set('tekst', text)

  return data
}

const log = async () =>
  (await database.db.select().from(auditLog)).map(({ action, detail, itemId, userId }) => ({
    action,
    detail,
    itemId,
    userId,
  }))

const page = async () => renderToStaticMarkup(await ThemePage({ searchParams: Promise.resolve({}) }))

describe('the last day of the form', () => {
  const now = new Date('2027-01-02T10:00:00Z')

  it('is filled in a week from today', () => {
    expect(proposedLastDay(now)).toBe('2027-01-09')
  })

  it('may be today or later', () => {
    expect(parseLastDay('2027-01-02', now)).toEqual({ lastDay: '2027-01-02' })
    expect(parseLastDay('2027-01-01', now)).toEqual({ error: 'Kies vandaag of een latere dag.' })
  })

  it.each(['', '2027-02-30', 'morgen', undefined])('refuses %s', (value) => {
    expect(parseLastDay(value, now)).toEqual({ error: 'Vul de laatste dag in.' })
  })
})

describe('Site › Thema', () => {
  it('asks for the owner on the page and on both actions', async () => {
    await page()
    await expect(submitTheme({}, form('2999-01-01'))).rejects.toThrow('redirect')
    await expect(submitOff()).rejects.toThrow('redirect')

    expect(requireRole.mock.calls).toEqual([['owner'], ['owner'], ['owner']])
  })

  it('gives the notice after a save the focus', async () => {
    const html = renderToStaticMarkup(await ThemePage({ searchParams: Promise.resolve({ keer: '1', melding: 'aan' }) }))

    expect(html).toContain('id="melding-1"')
    expect(html).toContain('<span data-focus="melding-1"></span>')
  })

  it('says the theme is off and offers to switch it on', async () => {
    const html = await page()

    expect(html).toContain('Het zwarte thema staat uit.')
    expect(html).toContain('Aanzetten')
    expect(html).not.toContain('Uitzetten')
  })

  it('switches the theme on, logs who did and until when, and draws every page anew', async () => {
    await expect(submitTheme({}, form('2999-01-01'))).rejects.toThrow('redirect to /beheer/thema?melding=aan')

    expect((await readBlackTheme(database.db))?.lastDay).toBe('2999-01-01')
    expect(await log()).toEqual([
      { action: 'theme.black-on', detail: 'tot en met 2999-01-01', itemId: 1, userId: owner },
    ])
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout')

    const html = await page()

    expect(html).toContain('Het zwarte thema staat aan, tot en met dinsdag 1 januari 2999.')
    expect(html).toContain('Opslaan')
    expect(html).toContain('Uitzetten')
  })

  it('goes to another address for every save, so the notice gets the focus again', async () => {
    const now = vi.spyOn(Date, 'now')

    now.mockReturnValue(1)
    await expect(submitTheme({}, form('2999-01-01'))).rejects.toThrow('redirect to /beheer/thema?melding=aan&keer=1')
    now.mockReturnValue(2)
    await expect(submitTheme({}, form('2999-01-01'))).rejects.toThrow('redirect to /beheer/thema?melding=aan&keer=2')

    now.mockRestore()
  })

  it('gives the theme another last day', async () => {
    await switchBlackThemeOn(database.db, owner, '2999-01-01', '')
    await expect(submitTheme({}, form('2999-02-01'))).rejects.toThrow('redirect')

    expect((await readBlackTheme(database.db))?.lastDay).toBe('2999-02-01')
  })

  it('returns an error at the field and changes nothing for a day that has passed', async () => {
    expect(await submitTheme({}, form('2000-01-01', 'Blijft staan.'))).toEqual({
      errors: { lastDay: 'Kies vandaag of een latere dag.' },
      lastDay: '2000-01-01',
      message: 'Blijft staan.',
    })
    expect(await readBlackTheme(database.db)).toBeUndefined()
    expect(await log()).toEqual([])
  })

  it('saves the text under the menu and fills it in again', async () => {
    await expect(submitTheme({}, form('2999-01-01', '  Eerste regel.\r\nTweede <regel>. '))).rejects.toThrow('redirect')

    expect((await readBlackTheme(database.db))?.message).toBe('Eerste regel. Tweede <regel>.')
    expect(await page()).toContain('Eerste regel. Tweede &lt;regel&gt;.</textarea>')

    await expect(submitTheme({}, form('2999-01-01'))).rejects.toThrow('redirect')

    expect((await readBlackTheme(database.db))?.message).toBe('')
  })

  it('returns an error at the text when it is too long and changes nothing', async () => {
    const long = 'a'.repeat(301)

    expect(await submitTheme({}, form('2999-01-01', long))).toEqual({
      errors: { message: 'Maak de tekst korter: hoogstens 300 tekens.' },
      lastDay: '2999-01-01',
      message: long,
    })
    expect(await readBlackTheme(database.db)).toBeUndefined()
    expect(await log()).toEqual([])
  })

  it('counts the characters of the text as the database does', async () => {
    const full = '⚽'.repeat(299) + '💙'

    expect(parseMessage(full)).toEqual({ message: full })

    await expect(submitTheme({}, form('2999-01-01', full))).rejects.toThrow('redirect')

    expect((await readBlackTheme(database.db))?.message).toBe(full)
  })

  it('switches the theme off and logs it once', async () => {
    await switchBlackThemeOn(database.db, owner, '2999-01-01', '')
    await expect(submitOff()).rejects.toThrow('redirect to /beheer/thema?melding=uit')
    await expect(submitOff()).rejects.toThrow('redirect')

    expect(await readBlackTheme(database.db)).toBeUndefined()
    expect((await log()).map(({ action }) => action)).toEqual(['theme.black-on', 'theme.black-off'])
  })
})
