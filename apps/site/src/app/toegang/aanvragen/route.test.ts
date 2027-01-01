import type { TestDatabase } from '@fansite/db/test-database'

import { adminLoginAttempts, adminUsers } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'

import { POST } from './route'

const { deferred, sent } = vi.hoisted(() => ({
  deferred: [] as (() => Promise<void>)[],
  sent: [] as { code: string; to: string; url: string }[],
}))

vi.mock('node:timers/promises', () => ({ setTimeout: () => Promise.resolve() }))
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
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  vi.stubEnv('SITE_ENV', 'acceptance')
  vi.stubEnv('ACCESS_GATE', '')
  sent.length = 0
  deferred.length = 0
  await database.db.delete(adminLoginAttempts)
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'jelle@example.org', 'editor', '')

  return () => {
    vi.unstubAllEnvs()
  }
})

function post(fields: Record<string, string>, headers: Record<string, string> = {}) {
  return POST(
    new Request('http://localhost/toegang/aanvragen', {
      body: new URLSearchParams(fields),
      headers: { host: 'acc.sc.heerenveen.org', origin: 'https://acc.sc.heerenveen.org', ...headers },
      method: 'POST',
    }),
  )
}

describe('the form of the gate', () => {
  it('leads every address to the page "verstuurd", with the page to come back to', async () => {
    for (const email of ['jelle@example.org', 'niemand@example.org']) {
      const response = await post({ email, terug: '/spelers' })

      expect(response.status).toBe(303)
      expect(response.headers.get('Location')).toMatch(
        /^\/beheer\/inloggen\/verstuurd\?ref=[\w-]{43}&terug=%2Fspelers$/,
      )
    }

    for (const task of deferred) {
      await task()
    }

    expect(sent).toHaveLength(1)
    expect(new URL(sent[0]?.url ?? '').searchParams.get('terug')).toBe('/spelers')
  })

  it('comes back to the homepage for another site', async () => {
    const response = await post({ email: 'jelle@example.org', terug: 'https://elders.test/' })

    expect(response.headers.get('Location')).toContain('terug=%2F')
    expect(response.headers.get('Location')).not.toContain('elders')
  })

  it('leads back to the page of the gate for something that is no address, and at the limit', async () => {
    expect((await post({ email: 'geen adres', terug: '/spelers' })).headers.get('Location')).toBe(
      '/toegang?fout=ongeldig&terug=%2Fspelers',
    )

    for (let attempt = 0; attempt < 5; attempt++) {
      await post({ email: 'jelle@example.org' })
    }

    expect((await post({ email: 'jelle@example.org' })).headers.get('Location')).toBe('/toegang?fout=te-veel&terug=%2F')
  })

  it('takes no form of another site', async () => {
    for (const origin of ['https://elders.test', 'null']) {
      expect((await post({ email: 'jelle@example.org' }, { origin })).status).toBe(403)
    }

    expect(deferred).toEqual([])
  })

  it.each([
    ['production', ''],
    ['local', 'on'],
    ['acceptance', 'off'],
  ])('is not there on %s with ACCESS_GATE "%s"', async (siteEnv, gate) => {
    vi.stubEnv('SITE_ENV', siteEnv)
    vi.stubEnv('ACCESS_GATE', gate)

    expect((await post({ email: 'jelle@example.org' })).status).toBe(404)
    expect(deferred).toEqual([])
  })
})
