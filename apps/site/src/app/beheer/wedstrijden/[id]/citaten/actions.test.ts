import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { adminUsers, auditLog, matches, matchQuotes } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { addQuote } from '#src/beheer/match-quotes'
import { addQuoteFormErrorId, addQuoteSummaryId, emptyQuoteValues, fullQuotesMessage } from '#src/beheer/quote-fields'
import { sessionCookieName } from '#src/beheer/require-role'
import { startSession } from '#src/beheer/sessions'

import { submitAddQuote, submitRemoveQuote, submitThread } from './actions'

const { jar } = vi.hoisted(() => ({ jar: new Map<string, string>() }))

class Redirect extends Error {
  readonly url: string

  constructor(url: string) {
    super(`redirect to ${url}`)
    this.url = url
  }
}

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined) }),
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Redirect(url)
  },
}))
vi.mock('#src/database', () => ({ getDatabase: () => database }))

let database: TestDatabase
let userId: number
let matchId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const thread = 'https://forum.heerenveen.org/discussion/7/verzonnen-draad'
const post = (number: number) => `${thread}/p${number}`

beforeEach(async () => {
  jar.clear()
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM matches')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  jar.set(sessionCookieName, await startSession(database.db, userId))

  const [values] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      home: true,
      kickoffAt: new Date('2026-10-31T17:45:00Z'),
      matchDate: '2026-10-31',
      opponent: 'N.E.C.',
      round: 'Speelronde 11',
      season: '2026/27',
      status: 'scheduled',
    },
  ])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()

  matchId = inserted?.id ?? 0
})

/** What an action returned, or where it redirected to. */
async function resultOf<T>(action: () => Promise<T>): Promise<T | { redirect: string }> {
  try {
    return await action()
  } catch (error) {
    if (error instanceof Redirect) {
      return { redirect: error.url }
    }

    throw error
  }
}

const formOf = (fields: Record<string, string>) => {
  const data = new FormData()

  for (const [name, value] of Object.entries(fields)) {
    data.set(name, value)
  }

  return data
}
const quoteFields = (number = 1) => ({
  bericht: post(number),
  citaat: `Een verzonnen citaat ${number}.`,
  schermnaam: `Verzonnen lid ${number}`,
})
const add = (id: unknown, fields: Record<string, string>) =>
  resultOf(() => submitAddQuote(id as number, { errors: {}, values: emptyQuoteValues }, formOf(fields)))
const remove = (id: unknown, fields: Record<string, string>) =>
  resultOf(() => submitRemoveQuote(id as number, formOf(fields)))
const setThread = (id: unknown, value: string) =>
  resultOf(() => submitThread(id as number, { value: '' }, formOf({ draad: value })))
const quotes = () => database.db.select().from(matchQuotes).orderBy(asc(matchQuotes.id))
const log = () => database.db.select().from(auditLog).orderBy(asc(auditLog.id))
const address = (done: string) => `/beheer/wedstrijden/${matchId}/citaten?gedaan=${done}`

describe('submitAddQuote', () => {
  it('stores a quote for the account of the session, writes it in the log and leads to the screen with a notice', async () => {
    expect(await add(matchId, quoteFields())).toEqual({ redirect: address('toegevoegd') })
    expect(await quotes()).toMatchObject([{ addedBy: userId, matchId, ...{ screenName: 'Verzonnen lid 1' } }])
    expect(await log()).toMatchObject([{ action: 'quote.add', itemId: matchId, userId }])
  })

  it('gives each field that is wrong its own error and the summary the focus, and stores nothing', async () => {
    const result = await add(matchId, { bericht: 'https://example.org/x', citaat: '', schermnaam: '' })

    expect(result).toEqual({
      errors: {
        bericht: expect.stringContaining('moet een link naar het forum zijn'),
        citaat: 'Vul het citaat in.',
        schermnaam: 'Vul de schermnaam van het lid in.',
      },
      focus: addQuoteSummaryId,
      values: { bericht: 'https://example.org/x', citaat: '', schermnaam: '' },
    })
    expect(await quotes()).toEqual([])
    expect(await log()).toEqual([])
  })

  it('refuses a quote of more than 280 characters, and keeps what was typed', async () => {
    const citaat = 'a'.repeat(281)

    expect(await add(matchId, { ...quoteFields(), citaat })).toMatchObject({
      errors: { citaat: expect.stringContaining('280 tekens') },
      values: { citaat },
    })
    expect(await quotes()).toEqual([])
  })

  it('refuses an address outside the forum for the post', async () => {
    for (const bericht of ['http://forum.heerenveen.org/x', 'https://forum.heerenveen.org.example.org/x', 'ftp://x']) {
      expect(await add(matchId, { ...quoteFields(), bericht })).toMatchObject({
        errors: { bericht: expect.any(String) },
      })
    }

    expect(await quotes()).toEqual([])
  })

  it('refuses a fourth quote with an error that belongs to no field, which gets the focus', async () => {
    for (const number of [1, 2, 3]) {
      await add(matchId, quoteFields(number))
    }

    expect(await add(matchId, quoteFields(4))).toEqual({
      errors: { formulier: fullQuotesMessage },
      focus: addQuoteFormErrorId,
      values: { bericht: post(4), citaat: 'Een verzonnen citaat 4.', schermnaam: 'Verzonnen lid 4' },
    })
    expect(await quotes()).toHaveLength(3)
    expect(await log()).toHaveLength(3)
  })

  it('lets only one of two editors who add at the same moment take the last place', async () => {
    await add(matchId, quoteFields(1))
    await add(matchId, quoteFields(2))

    const results = await Promise.all([add(matchId, quoteFields(3)), add(matchId, quoteFields(4))])

    expect(results.filter((result) => 'redirect' in result)).toHaveLength(1)
    expect(results.filter((result) => 'errors' in result)).toHaveLength(1)
    expect(await quotes()).toHaveLength(3)
  })

  it('ends on the list for a match that is gone or a number that is no number', async () => {
    expect(await add(matchId + 1000, quoteFields())).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })
    expect(await add('abc', quoteFields())).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })
    expect(await quotes()).toEqual([])
  })

  it('refuses a call without a session, or from an author', async () => {
    const calls = [
      () => submitAddQuote(matchId, { errors: {}, values: emptyQuoteValues }, formOf(quoteFields())),
      () => submitThread(matchId, { value: '' }, formOf({ draad: thread })),
      () => submitRemoveQuote(matchId, formOf({ 'haal-weg': '1' })),
    ]

    jar.clear()

    for (const call of calls) {
      await expect(call()).rejects.toMatchObject({ url: '/beheer/inloggen' })
    }

    await createAccount(database.db, 'jelle@example.org', 'author', '')

    const [author] = await database.db.select().from(adminUsers).where(eq(adminUsers.email, 'jelle@example.org'))

    jar.set(sessionCookieName, await startSession(database.db, author?.id ?? 0))

    for (const call of calls) {
      await expect(call()).rejects.toThrow('not found')
    }

    expect(await quotes()).toEqual([])
    expect(await log()).toEqual([])
  })

  it('lets the owner in too', async () => {
    await createAccount(database.db, 'eigenaar@example.org', 'owner', '')

    const [owner] = await database.db.select().from(adminUsers).where(eq(adminUsers.email, 'eigenaar@example.org'))

    jar.set(sessionCookieName, await startSession(database.db, owner?.id ?? 0))

    expect(await add(matchId, quoteFields())).toEqual({ redirect: address('toegevoegd') })
  })
})

describe('submitRemoveQuote', () => {
  it('takes the quote of the button away, writes it in the log with its text and its screen name, and leads to the screen with a notice', async () => {
    await add(matchId, quoteFields(1))
    await add(matchId, quoteFields(2))

    const [first] = await quotes()

    expect(await remove(matchId, { 'haal-weg': String(first!.id) })).toEqual({ redirect: address('weggehaald') })
    expect(await quotes()).toMatchObject([{ screenName: 'Verzonnen lid 2' }])
    expect((await log()).at(-1)).toMatchObject({
      action: 'quote.remove',
      detail: expect.stringContaining('Verzonnen lid 1: "Een verzonnen citaat 1."'),
      itemId: matchId,
      userId,
    })
  })

  it('says so when the quote is gone already, belongs to another match or is no number, and changes nothing', async () => {
    await add(matchId, quoteFields(1))

    const [first] = await quotes()

    expect(await remove(matchId + 1, { 'haal-weg': String(first!.id) })).toEqual({
      redirect: `/beheer/wedstrijden/${matchId + 1}/citaten?gedaan=al-weg`,
    })
    expect(await remove(matchId, { 'haal-weg': String(first!.id + 1000) })).toEqual({ redirect: address('al-weg') })
    expect(await remove(matchId, { 'haal-weg': 'abc' })).toEqual({ redirect: address('al-weg') })
    expect(await remove(matchId, {})).toEqual({ redirect: address('al-weg') })
    expect(await quotes()).toHaveLength(1)
    expect(await log()).toHaveLength(1)
  })

  it('ends on the list for a match number that is no number', async () => {
    expect(await remove('abc', { 'haal-weg': '1' })).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })
  })
})

describe('submitThread', () => {
  it('stores the link, changes it and empties it, each time with a notice and a line in the log', async () => {
    expect(await setThread(matchId, thread)).toEqual({ redirect: address('draad-opgeslagen') })
    expect(await setThread(matchId, `${thread}-2`)).toEqual({ redirect: address('draad-opgeslagen') })
    expect(await setThread(matchId, '  ')).toEqual({ redirect: address('draad-gewist') })
    expect(await database.db.select().from(matches)).toMatchObject([{ forumThread: null }])
    expect((await log()).map((line) => line.action)).toEqual([
      'forum-thread.set',
      'forum-thread.set',
      'forum-thread.set',
    ])
  })

  it('says nothing changed for the same link, and writes nothing', async () => {
    await setThread(matchId, thread)

    expect(await setThread(matchId, thread)).toEqual({ redirect: address('draad-ongewijzigd') })
    expect(await log()).toHaveLength(1)
  })

  it('refuses an address outside the forum with an error at the field, and keeps what was typed', async () => {
    await setThread(matchId, thread)

    expect(await setThread(matchId, 'https://example.org/draad')).toEqual({
      error: 'De link naar de draad moet een link naar het forum zijn: hij begint met https://forum.heerenveen.org/',
      value: 'https://example.org/draad',
    })
    expect(await database.db.select().from(matches)).toMatchObject([{ forumThread: thread }])
    expect(await log()).toHaveLength(1)
  })

  it('ends on the list for a match that is gone', async () => {
    expect(await setThread(matchId + 1000, thread)).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })
    expect(await setThread('abc', thread)).toEqual({ redirect: '/beheer/wedstrijden?fout=weg' })
  })
})

describe('the quotes of a match', () => {
  it('go with the match when it is removed', async () => {
    await addQuote(database.db, userId, matchId, { screenName: 'Lid', text: 'Tekst', url: post(1) })
    await database.pool.query('DELETE FROM matches')

    expect(await quotes()).toEqual([])
  })
})
