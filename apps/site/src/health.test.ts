import type { TestDatabase } from '@fansite/db/test-database'

import { sources } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { GET } from './app/gezondheid/route'
import { healthyText, isHealthy } from './health'
import { migrationsFolder } from './instrumentation-node'

vi.mock('./database', () => ({ getDatabase: () => database }))

let database: TestDatabase

const source = (domain: string, name: string) => ({ domain, kind: 'news' as const, name })

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  vi.stubEnv('SITE_ENV', 'acceptance')
  await database.db.delete(sources)
  await database.db.insert(sources).values(source('www.lc.nl', 'Leeuwarder Courant'))

  return () => {
    vi.unstubAllEnvs()
  }
})

describe('the health of acceptance', () => {
  it('is well with the newest migration, a real source and no test source', async () => {
    expect(await isHealthy(database.db, migrationsFolder())).toBe(true)

    const response = await GET()

    expect(response.status).toBe(200)
    expect(await response.text()).toBe(healthyText)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
  })

  it('is not well with a test source, or without the real one', async () => {
    await database.db.insert(sources).values(source('testkrant.test', 'Testkrant'))
    expect(await isHealthy(database.db, migrationsFolder())).toBe(false)

    await database.db.delete(sources)
    expect(await isHealthy(database.db, migrationsFolder())).toBe(false)
    expect((await GET()).status).toBe(503)
  })

  it('is not well when a migration of the build has not run', async () => {
    const [rows] = await database.db.execute(
      sql`SELECT id, hash, created_at FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 1`,
    )
    const last = (rows as unknown as { created_at: number; hash: string; id: number }[])[0]

    await database.db.execute(sql`DELETE FROM __drizzle_migrations WHERE id = ${last?.id}`)

    try {
      expect(await isHealthy(database.db, migrationsFolder())).toBe(false)
    } finally {
      await database.db.execute(
        sql`INSERT INTO __drizzle_migrations (id, hash, created_at) VALUES (${last?.id}, ${last?.hash}, ${last?.created_at})`,
      )
    }
  })

  it.each(['production', 'local'])('is no page on %s', async (siteEnv) => {
    vi.stubEnv('SITE_ENV', siteEnv)

    expect((await GET()).status).toBe(404)
  })
})
