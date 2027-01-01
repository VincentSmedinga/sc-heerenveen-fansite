import type { Database } from '@fansite/db/client'

import { sources } from '@fansite/db/schema'
import { inArray, sql } from 'drizzle-orm'
import { readFileSync } from 'node:fs'
import path from 'node:path'

// Whether acceptance is in order, for /gezondheid (#302), which the check after a deploy reads
// with scripts/check-sources.js. That script looks for the text below.

export const healthyText = 'De site en de database zijn in orde.'

/** One real source that the site puts in itself, and one test source that it takes out. */
const realDomain = 'www.lc.nl'
const testDomain = 'testkrant.test'

/**
 * Whether the database has the newest migration of the build, holds a real source and holds no
 * test source. Drizzle keeps the time from the journal with every migration it ran.
 */
export async function isHealthy(db: Database, migrationsFolder: string) {
  const journal = JSON.parse(readFileSync(path.join(migrationsFolder, 'meta/_journal.json'), 'utf8')) as {
    entries: { when: number }[]
  }
  const newest = journal.entries.at(-1)?.when
  const [rows] = await db.execute(sql`SELECT MAX(created_at) AS newest FROM __drizzle_migrations`)
  const ran = Number((rows as unknown as { newest: null | number | string }[])[0]?.newest)

  if (newest === undefined || !(ran >= newest)) {
    return false
  }

  const found = await db
    .select({ domain: sources.domain })
    .from(sources)
    .where(inArray(sources.domain, [realDomain, testDomain]))

  return found.length === 1 && found[0]?.domain === realDomain
}
