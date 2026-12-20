import { connect } from '@fansite/db/client'
import { readDatabaseEnv } from '@fansite/db/env'
import { referees } from '@fansite/db/schema'
import { asc } from 'drizzle-orm'
import path from 'node:path'

/**
 * The numbers of two of the made-up referees, for the pages of the referees in Beheer (#2242).
 * It only reads a database on this computer.
 */
export async function refereePair() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the referees only read a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)

  try {
    const [first, second] = await db.select({ id: referees.id }).from(referees).orderBy(asc(referees.id)).limit(2)

    if (first === undefined || second === undefined) {
      throw new Error('There are no two made-up referees in the database. Did the global setup run?')
    }

    return { other: second.id, referee: first.id }
  } finally {
    await close()
  }
}

const loopback = new Set(['127.0.0.1', '::1', '[::1]', 'localhost'])

/**
 * The DATABASE_URL of the environment or the .env in the root, like the server of the check
 * uses.
 */
function databaseEnv() {
  try {
    process.loadEnvFile(path.resolve(import.meta.dirname, '../../../.env'))
  } catch {
    // No .env: CI sets DATABASE_URL itself.
  }

  return readDatabaseEnv()
}
