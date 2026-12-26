import type { Database } from '@fansite/db/client'

import { connect } from '@fansite/db/client'
import { withClubs } from '@fansite/db/clubs'
import { readDatabaseEnv } from '@fansite/db/env'
import { matches } from '@fansite/db/schema'
import { eq } from 'drizzle-orm'
import path from 'node:path'

/** The club these matches are against. No other made-up match is. */
const opponent = 'Reeksdorp FC'

/**
 * Made-up matches of the KNVB Beker against Reeksdorp FC with 13 different scores, one of them
 * twice: more than the card Uitslagen geteld shows of one outcome, so the card of this club and
 * that of all seasons are cut and lead to a page with every score (#2615). The smoke test uses
 * them too.
 */
const scores = [
  [1, 0],
  [1, 0],
  [2, 0],
  [3, 0],
  [4, 0],
  [2, 1],
  [3, 1],
  [4, 1],
  [5, 1],
  [3, 2],
  [4, 2],
  [5, 2],
  [4, 3],
  [5, 3],
] as const

/** Puts the matches in and returns the function that takes them out again. */
export async function addLongScoreList() {
  const { close, db } = connectToDatabase()

  try {
    // The matches of a run that was stopped halfway go first.
    await db.delete(matches).where(eq(matches.opponent, opponent))
    await seedLongScoreList(db)
  } finally {
    await close()
  }

  return async () => {
    const connection = connectToDatabase()

    try {
      await connection.db.delete(matches).where(eq(matches.opponent, opponent))
    } finally {
      await connection.close()
    }
  }
}

export async function seedLongScoreList(db: Database) {
  await db.insert(matches).values(
    await withClubs(
      db,
      scores.map(([goalsFor, goalsAgainst], index) => ({
        competition: 'KNVB Beker' as const,
        goalsAgainst,
        goalsFor,
        home: true,
        kickoffAt: new Date(Date.UTC(1994, 8, index + 1, 18, 45)),
        matchDate: `1994-09-${String(index + 1).padStart(2, '0')}`,
        opponent,
        // A season has one match of a competition in a round.
        round: `Wedstrijd ${index + 1}`,
        season: '1994/95',
        status: 'played' as const,
      })),
    ),
  )
}

/**
 * Connects with the DATABASE_URL of the environment or the .env in the root, like the server of
 * the check does.
 */
function connectToDatabase() {
  try {
    process.loadEnvFile(path.resolve(import.meta.dirname, '../../../.env'))
  } catch {
    // No .env: CI sets DATABASE_URL itself.
  }

  return connect(readDatabaseEnv().DATABASE_URL)
}
