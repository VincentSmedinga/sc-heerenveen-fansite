import { afterEach, describe, expect, it, vi } from 'vitest'

const shared = globalThis as { fansiteDatabase?: { close: () => Promise<void> } }

// Making a pool opens no connection, so this needs no database.
afterEach(async () => {
  await shared.fansiteDatabase?.close()
  delete shared.fansiteDatabase
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('getDatabase', () => {
  it('gives two loaded copies of the module the same pool', async () => {
    vi.stubEnv('DATABASE_URL', 'mysql://root@127.0.0.1:3306/fansite')
    vi.stubEnv('SITE_ENV', 'local')

    const first = await import('./database')
    vi.resetModules()
    const second = await import('./database')

    expect(second.getDatabase).not.toBe(first.getDatabase)
    expect(second.getDatabase().pool).toBe(first.getDatabase().pool)
  })

  it('lets the pool write what was slow to the log of the app', async () => {
    const connect = vi.fn(() => ({ close: () => Promise.resolve() }))
    vi.doMock('@fansite/db/client', () => ({ connect }))
    vi.stubEnv('DATABASE_URL', 'mysql://root@127.0.0.1:3306/fansite')
    vi.stubEnv('SITE_ENV', 'local')

    const { getDatabase } = await import('./database')
    const { writeSlowLog } = await import('@fansite/shared/slow-log')
    getDatabase()
    vi.doUnmock('@fansite/db/client')

    expect(connect).toHaveBeenCalledWith('mysql://root@127.0.0.1:3306/fansite', expect.anything(), writeSlowLog)
  })
})
