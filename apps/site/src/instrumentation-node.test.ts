import { readPoolEnv } from '@fansite/db/env'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { migrationsFolder, prepareDatabaseOnStart } from './instrumentation-node'

const prepareDatabase = vi.hoisted(() => vi.fn())

vi.mock('@fansite/db/prepare', () => ({ prepareDatabase }))

const DATABASE_URL = 'mysql://gebruiker:geheim@localhost:3306/fansite'
const pool = readPoolEnv({})

beforeEach(() => {
  prepareDatabase.mockResolvedValue(undefined)
  vi.spyOn(console, 'log').mockImplementation(() => undefined)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
  vi.restoreAllMocks()
  prepareDatabase.mockReset()
})

describe('migrationsFolder', () => {
  it('finds the migrations from the folder of the site, where the server runs', () => {
    expect(existsSync(path.join(migrationsFolder(), 'meta/_journal.json'))).toBe(true)
  })
})

describe('prepareDatabaseOnStart', () => {
  it.each(['acceptance', 'production', 'local'] as const)(
    'hands the environment to the seed on %s',
    async (siteEnv) => {
      await prepareDatabaseOnStart({ ...pool, DATABASE_URL, SITE_ENV: siteEnv })

      expect(prepareDatabase).toHaveBeenCalledExactlyOnceWith({
        addresses: true,
        migrationsFolder: migrationsFolder(),
        pool: {
          acquireTimeoutMs: 10_000,
          connectionLimit: 2,
          connectTimeoutMs: 3000,
          idleTimeoutMs: 30_000,
          queueLimit: 1000,
        },
        seed: siteEnv,
        url: DATABASE_URL,
      })
    },
  )

  it('logs a failure and goes on, so the site keeps running', async () => {
    const cause = new Error('connect ECONNREFUSED 127.0.0.1:3306')
    prepareDatabase.mockRejectedValue(new Error('Failed query: select 1\nparams: geheim', { cause }))

    await expect(prepareDatabaseOnStart({ ...pool, DATABASE_URL, SITE_ENV: 'acceptance' })).resolves.toBeUndefined()

    const [message] = vi.mocked(console.error).mock.calls[0] ?? []

    expect(message).toContain('Could not bring the database up to date')
    expect(message).toContain('Failed query: select 1 (connect ECONNREFUSED 127.0.0.1:3306)')
    expect(message).not.toContain('geheim')
  })

  it('says it is done when the database is up to date, and that the real sources are in', async () => {
    await prepareDatabaseOnStart({ ...pool, DATABASE_URL, SITE_ENV: 'production' })

    expect(console.log).toHaveBeenCalledWith('The database is up to date, with the real sources from the seed.')
    expect(console.error).not.toHaveBeenCalled()
  })

  it('says only that the database is up to date on local, where nothing is seeded', async () => {
    await prepareDatabaseOnStart({ ...pool, DATABASE_URL, SITE_ENV: 'local' })

    expect(console.log).toHaveBeenCalledWith('The database is up to date.')
  })
})
