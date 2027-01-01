import type { TestDatabase } from '@fansite/db/test-database'

import { adminAccessPasses, adminLoginAttempts, adminLoginLinks, adminSessions, adminUsers } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { sessionCookieName, sessionCookieOptions } from '#src/beheer/require-role'
import { hashOf } from '#src/beheer/sessions'

import { logOut } from './actions'
import { logIn, logInWithCode, requestLoginLink } from './inloggen/actions'

const { deferred, jar, sent, set } = vi.hoisted(() => ({
  deferred: [] as (() => Promise<void>)[],
  jar: new Map<string, string>(),
  sent: [] as { code: string; to: string; url: string }[],
  set: vi.fn(),
}))

class Redirect extends Error {
  readonly url: string

  constructor(url: string) {
    super(`redirect to ${url}`)
    this.url = url
  }
}

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
      set: (name: string, value: string, options: unknown) => {
        set(name, value, options)
        jar.set(name, value)
      },
    }),
}))
// The answer waits at least 400 milliseconds (see handleLoginRequest); the tests don't.
vi.mock('node:timers/promises', () => ({ setTimeout: () => Promise.resolve() }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Redirect(url)
  },
}))
vi.mock('next/server', () => ({ after: (task: () => Promise<void>) => deferred.push(task) }))
vi.mock('#src/beheer/login-mail', () => ({
  sendLoginMail: (mail: { code: string; to: string; url: string }) => {
    sent.push(mail)

    return Promise.resolve()
  },
}))
vi.mock('#src/database', () => ({ getDatabase: () => database }))

let database: TestDatabase

beforeAll(async () => {
  vi.stubEnv('SITE_ENV', 'acceptance')
  // The gate has tests of its own below; without it a login sets one cookie.
  vi.stubEnv('ACCESS_GATE', 'off')
  database = await createTestDatabase()
})

afterAll(async () => {
  vi.unstubAllEnvs()
  await database?.drop()
})

beforeEach(async () => {
  jar.clear()
  sent.length = 0
  deferred.length = 0
  set.mockClear()
  await database.db.delete(adminLoginAttempts)
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'jelle@example.org', 'editor', '')
})

/** Calls an action with a form and returns where it redirected to. */
async function redirectOf(action: (formData: FormData) => Promise<void>, fields: Record<string, string>) {
  const formData = new FormData()

  for (const [name, value] of Object.entries(fields)) {
    formData.set(name, value)
  }

  try {
    await action(formData)
  } catch (error) {
    if (error instanceof Redirect) {
      return error.url
    }

    throw error
  }

  return undefined
}

/** The form of the login page when no page asked for the login. */
const requestLink = (formData: FormData) => requestLoginLink(null, formData)

/** The token of the link in the one mail that was sent. */
const linkToken = () => new URL(sent[0]?.url ?? '').searchParams.get('token') ?? ''

describe('requestLoginLink', () => {
  it('leads every address with a good form to the same page, with an account or without', async () => {
    const known = await redirectOf(requestLink, { email: 'jelle@example.org' })
    const unknown = await redirectOf(requestLink, { email: 'niemand@example.org' })

    expect(known).toMatch(/^\/beheer\/inloggen\/verstuurd\?ref=[\w-]{43}$/)
    expect(unknown).toMatch(/^\/beheer\/inloggen\/verstuurd\?ref=[\w-]{43}$/)
  })

  it('mails the link after the answer, to an address with an account only, with the address of the environment', async () => {
    await redirectOf(requestLink, { email: 'niemand@example.org' })
    await redirectOf(requestLink, { email: 'jelle@example.org' })

    expect(sent).toEqual([])

    for (const task of deferred) {
      await task()
    }

    expect(sent).toHaveLength(1)
    expect(sent[0]?.to).toBe('jelle@example.org')
    expect(sent[0]?.url).toMatch(/^https:\/\/acc\.sc\.heerenveen\.org\/beheer\/inloggen\/bevestigen\?token=[\w-]{43}$/)
  })

  it('leads back to the form with a message for something that is no address, or no field at all', async () => {
    expect(await redirectOf(requestLink, { email: 'geen adres' })).toBe('/beheer/inloggen?fout=ongeldig')
    expect(await redirectOf(requestLink, {})).toBe('/beheer/inloggen?fout=ongeldig')
  })

  it('leads back to the form with a message when the rate limit is reached, also for an address without an account', async () => {
    for (const address of ['jelle@example.org', 'niemand@example.org']) {
      for (let attempt = 0; attempt < 5; attempt++) {
        expect(await redirectOf(requestLink, { email: address })).toMatch(/^\/beheer\/inloggen\/verstuurd\?ref=/)
      }

      expect(await redirectOf(requestLink, { email: address })).toBe('/beheer/inloggen?fout=te-veel')
    }
  })

  it('puts no address in the address of the page it leads to', async () => {
    expect(await redirectOf(requestLink, { email: 'jelle@example.org' })).not.toContain('jelle')
    expect(await redirectOf(requestLink, { email: 'geen adres' })).not.toContain('adres')
  })
})

describe('logIn', () => {
  async function mailedToken() {
    await redirectOf(requestLink, { email: 'jelle@example.org' })
    await deferred[0]?.()

    return linkToken()
  }

  it('starts a session with the link, puts only its token in the cookie, and leads to the admin', async () => {
    const token = await mailedToken()

    expect(await redirectOf(() => logIn(token, null), {})).toBe('/beheer')
    expect(set).toHaveBeenCalledExactlyOnceWith(
      sessionCookieName,
      expect.stringMatching(/^[\w-]{43}$/),
      sessionCookieOptions,
    )

    const cookie = jar.get(sessionCookieName) ?? ''
    const [session] = await database.db.select().from(adminSessions)

    expect(session?.tokenHash).toBe(hashOf(cookie))
    expect(cookie).not.toBe(token)
    expect(cookie).not.toContain('jelle')
  })

  it('works once: the same link a second time leads back to the form', async () => {
    const token = await mailedToken()

    expect(await redirectOf(() => logIn(token, null), {})).toBe('/beheer')

    jar.clear()
    set.mockClear()

    expect(await redirectOf(() => logIn(token, null), {})).toBe('/beheer/inloggen?fout=link')
    expect(set).not.toHaveBeenCalled()
    expect(await database.db.select().from(adminSessions)).toHaveLength(1)
  })

  it('does not log in with a token that was never made or no token', async () => {
    expect(await redirectOf(() => logIn('x'.repeat(43), null), {})).toBe('/beheer/inloggen?fout=link')
    expect(await redirectOf(() => logIn('', null), {})).toBe('/beheer/inloggen?fout=link')
    expect(jar.size).toBe(0)
    expect(await database.db.select().from(adminLoginLinks)).toEqual([])
  })
})

describe('logInWithCode', () => {
  /** Asks for a link and returns the reference of the page "verstuurd" and the mailed code. */
  async function mailed() {
    const url = (await redirectOf(requestLink, { email: 'jelle@example.org' })) ?? ''

    await deferred[0]?.()

    return { code: sent[0]?.code ?? '', ref: new URL(url, 'https://x.test').searchParams.get('ref') ?? '' }
  }

  it('starts a session with the code, puts only its token in the cookie with the options of the cookie, and leads to the admin', async () => {
    const { code, ref } = await mailed()

    expect(await redirectOf((formData) => logInWithCode(ref, null, formData), { code })).toBe('/beheer')
    expect(set).toHaveBeenCalledExactlyOnceWith(
      sessionCookieName,
      expect.stringMatching(/^[\w-]{43}$/),
      sessionCookieOptions,
    )
    expect(await database.db.select().from(adminSessions)).toHaveLength(1)
  })

  it('sets a cookie for the 14 days of a session, HttpOnly, Secure, SameSite=Lax and under /beheer only', () => {
    expect(sessionCookieOptions).toEqual({
      httpOnly: true,
      maxAge: 14 * 24 * 60 * 60,
      path: '/beheer',
      sameSite: 'lax',
      secure: true,
    })
  })

  it('leads back to the page with one message for a wrong code, and sets no cookie', async () => {
    const { ref } = await mailed()
    const back = await redirectOf((formData) => logInWithCode(ref, null, formData), { code: '000000' })

    expect(back).toBe(`/beheer/inloggen/verstuurd?fout=code&ref=${ref}`)
    expect(set).not.toHaveBeenCalled()
    expect(await redirectOf((formData) => logInWithCode(ref, null, formData), {})).toBe(back)
  })

  it('works once: the same code a second time leads back', async () => {
    const { code, ref } = await mailed()

    expect(await redirectOf((formData) => logInWithCode(ref, null, formData), { code })).toBe('/beheer')
    expect(await redirectOf((formData) => logInWithCode(ref, null, formData), { code })).toContain('fout=code')
  })

  it('does not log in for the reference of an address without an account', async () => {
    const url = (await redirectOf(requestLink, { email: 'niemand@example.org' })) ?? ''
    const ref = new URL(url, 'https://x.test').searchParams.get('ref') ?? ''

    expect(await redirectOf((formData) => logInWithCode(ref, null, formData), { code: '123456' })).toContain(
      'fout=code',
    )
    expect(set).not.toHaveBeenCalled()
  })
})

// The links in the mail about doubtful items pass the number of that mail through the login.
describe('the way back to a mail after logging in', () => {
  async function askedFrom(returnTo: unknown) {
    const url =
      (await redirectOf((formData) => requestLoginLink(returnTo, formData), { email: 'jelle@example.org' })) ?? ''

    await deferred[0]?.()

    return { code: sent[0]?.code ?? '', link: new URL(sent[0]?.url ?? ''), page: new URL(url, 'https://x.test') }
  }

  it('puts the number on the page that follows and in the mailed link, and nothing else', async () => {
    const { link, page } = await askedFrom(12)

    expect(page.searchParams.get('twijfel')).toBe('12')
    expect(link.pathname).toBe('/beheer/inloggen/bevestigen')
    expect([...link.searchParams.keys()].toSorted()).toEqual(['token', 'twijfel'])
    expect(link.searchParams.get('twijfel')).toBe('12')
  })

  it('leads to the page of that mail with the link and with the code', async () => {
    const { code, page } = await askedFrom(12)
    const ref = page.searchParams.get('ref') ?? ''

    expect(await redirectOf((formData) => logInWithCode(ref, '12', formData), { code })).toBe(
      '/beheer/berichten/mail/12',
    )

    deferred.length = 0
    sent.length = 0
    jar.clear()
    await askedFrom(12)

    expect(await redirectOf(() => logIn(linkToken(), '12'), {})).toBe('/beheer/berichten/mail/12')
  })

  it.each(['https://elders.test/', '//elders.test', '12/../../accounts', '12?x=1', '0', '-1', '1.5', '1e3'])(
    'takes %s for no number and leads to the admin',
    async (returnTo) => {
      const { link, page } = await askedFrom(returnTo)

      expect(page.searchParams.has('twijfel')).toBe(false)
      expect(link.searchParams.has('twijfel')).toBe(false)
      expect(await redirectOf(() => logIn(linkToken(), returnTo), {})).toBe('/beheer')
    },
  )

  it('goes back to a path of our own site, as the gate of acceptance asks', async () => {
    const { link, page } = await askedFrom('/spelers')

    expect(page.searchParams.get('terug')).toBe('/spelers')
    expect(link.searchParams.get('terug')).toBe('/spelers')
    expect(await redirectOf(() => logIn(linkToken(), '/spelers'), {})).toBe('/spelers')
  })

  it('keeps the number on the way back to a form after a mistake', async () => {
    expect(await redirectOf((formData) => requestLoginLink(12, formData), { email: 'geen adres' })).toBe(
      '/beheer/inloggen?fout=ongeldig&twijfel=12',
    )
    expect(await redirectOf(() => logIn('', '12'), {})).toBe('/beheer/inloggen?fout=link&twijfel=12')
  })
})

describe('logOut', () => {
  it('deletes the session on the server and clears the cookie, so the old token is worth nothing', async () => {
    await redirectOf(requestLink, { email: 'jelle@example.org' })
    await deferred[0]?.()
    await redirectOf(() => logIn(linkToken(), null), {})

    const token = jar.get(sessionCookieName) ?? ''

    expect(await database.db.select().from(adminSessions)).toHaveLength(1)

    expect(await redirectOf(() => logOut(), {})).toBe('/beheer/inloggen?uitgelogd=1')
    expect(await database.db.select().from(adminSessions)).toEqual([])
    expect(set).toHaveBeenLastCalledWith(sessionCookieName, '', { ...sessionCookieOptions, maxAge: 0 })

    jar.set(sessionCookieName, token)
    await expect(logOut()).rejects.toMatchObject({ url: '/beheer/inloggen' })
  })
})

describe('with the gate of acceptance', () => {
  beforeEach(() => {
    vi.stubEnv('ACCESS_GATE', 'on')

    return () => {
      vi.stubEnv('ACCESS_GATE', 'off')
    }
  })

  async function asked(returnTo: unknown) {
    await redirectOf((formData) => requestLoginLink(returnTo, formData), { email: 'jelle@example.org' })
    await deferred[0]?.()
  }

  const passes = () => database.db.select().from(adminAccessPasses)
  const passCookie = { httpOnly: true, maxAge: 180 * 24 * 60 * 60, path: '/', sameSite: 'lax', secure: true }

  it('gives a pass for the whole site with the link, beside the session, and goes back to the page', async () => {
    await asked('/spelers')

    expect(await redirectOf(() => logIn(linkToken(), '/spelers'), {})).toBe('/spelers')

    const pass = jar.get('toegang') ?? ''

    expect(set).toHaveBeenCalledWith('toegang', expect.stringMatching(/^[\w-]{43}$/), passCookie)
    expect(pass).not.toBe(jar.get(sessionCookieName))
    expect((await passes())[0]?.tokenHash).toBe(hashOf(pass))
  })

  it('gives a pass with the code too, in place of the one the browser had', async () => {
    await asked(null)
    const first = sent[0]?.code ?? ''
    const url = await redirectOf(requestLink, { email: 'jelle@example.org' })
    await deferred.at(-1)?.()
    const ref = new URL(url ?? '', 'https://x.test').searchParams.get('ref') ?? ''

    await redirectOf(() => logIn(linkToken(), null), {})
    await redirectOf((formData) => logInWithCode(ref, null, formData), { code: sent.at(-1)?.code ?? first })

    expect(await passes()).toHaveLength(1)
  })

  it('ends the pass and the session with logging out', async () => {
    await asked(null)
    await redirectOf(() => logIn(linkToken(), null), {})
    await redirectOf(() => logOut(), {})

    expect(await passes()).toEqual([])
    expect(await database.db.select().from(adminSessions)).toEqual([])
    expect(set).toHaveBeenLastCalledWith('toegang', '', { ...passCookie, maxAge: 0 })
  })
})
