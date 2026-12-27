import { connect } from '@fansite/db/client'
import { withClubs } from '@fansite/db/clubs'
import { readDatabaseEnv } from '@fansite/db/env'
import { matches, matchGoals } from '@fansite/db/schema'
import { and, eq, inArray } from 'drizzle-orm'
import path from 'node:path'

/**
 * Made-up matches with hattricks, for /spelers/doelpunten/meerdere-doelpunten and the card that
 * leads there: two in one match of the league, one of them of four goals, and the only one of
 * the cup. The play-offs have none, so the page has a choice with nothing to show. The seasons
 * are old ones, where no other check looks, and the clubs are clubs that no other check counts.
 * The checks put the rows in before the first test and take them out after the last one. The
 * file imports nothing from this folder, because `pnpm --filter site test-data` runs it with
 * Node.
 */
const madeUp = [
  {
    competition: 'Eredivisie',
    goalsAgainst: 1,
    goalsFor: 8,
    home: true,
    kickoffAt: new Date('1997-09-13T17:30:00Z'),
    matchDate: '1997-09-13',
    opponent: 'Testclub 1',
    round: 'Speelronde 5',
    scorers: [
      ['Piet Proefman', 4],
      ['Tom Testman', 3],
      ['Nico Nepman', 1],
    ],
    season: '1997/98',
  },
  {
    competition: 'KNVB Beker',
    goalsAgainst: 2,
    goalsFor: 4,
    home: false,
    kickoffAt: new Date('1999-10-27T17:30:00Z'),
    matchDate: '1999-10-27',
    opponent: 'Testclub 2',
    round: 'Tweede ronde',
    scorers: [
      ['Kees van Voorbeeld', 3],
      ['Piet Proefman', 1],
    ],
    season: '1999/00',
  },
] as const

const seasons = madeUp.map(({ season }) => season)

/**
 * Puts the matches and their goals in the database, in the seasons that hold no match yet (a
 * development database that imported one keeps it), and returns the function that takes them
 * out again: only the matches against these clubs in these seasons, so never an imported one.
 * Their goals go with them.
 */
export async function addHattricks() {
  const { close, db } = connectToDatabase()

  const remove = async (connection: ReturnType<typeof connectToDatabase>['db']) => {
    for (const { competition, opponent, round, season } of madeUp) {
      await connection
        .delete(matches)
        .where(
          and(
            eq(matches.season, season),
            eq(matches.competition, competition),
            eq(matches.opponent, opponent),
            eq(matches.round, round),
          ),
        )
    }
  }

  try {
    // The rows of a run that was stopped halfway go first, so a second run never doubles them.
    await remove(db)

    const held = new Set(
      (await db.select({ season: matches.season }).from(matches).where(inArray(matches.season, seasons))).map(
        ({ season }) => season,
      ),
    )

    for (const { scorers, ...match } of madeUp.filter(({ season }) => !held.has(season))) {
      const [row] = await db
        .insert(matches)
        .values(await withClubs(db, [{ ...match, status: 'played' as const }]))
        .$returningId()

      if (row !== undefined) {
        let minute = 0

        await db.insert(matchGoals).values(
          scorers.flatMap(([sourceName, goals]) =>
            Array.from({ length: goals }, () => {
              minute += 7

              return { matchId: row.id, minute, ours: true, sourceName }
            }),
          ),
        )
      }
    }
  } finally {
    await close()
  }

  return async () => {
    const connection = connectToDatabase()

    try {
      await remove(connection.db)
    } finally {
      await connection.close()
    }
  }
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
