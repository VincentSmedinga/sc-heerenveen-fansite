import { connect } from '@fansite/db/client'
import { withClubs } from '@fansite/db/clubs'
import { readDatabaseEnv } from '@fansite/db/env'
import { matches, matchGoals } from '@fansite/db/schema'
import { and, eq, inArray } from 'drizzle-orm'
import path from 'node:path'

/**
 * Made-up goals of made-up players in five older seasons, so the made-up data has a club top
 * scorer in more than five seasons: the card Clubtopscorer per seizoen then links to
 * /spelers/historie/clubtopscorers, which has every one. 1992/93, 1996/97 and 2004/05 use a
 * match of the seed, and 1995/96 and 1998/99 bring a match of their own, in seasons that
 * hattricks.ts leaves alone. None is a match against Testdorp FC: the page of that club counts
 * its scorers, and more of them would turn its card into a top 5. 1998/99 and 2004/05 have two
 * players who share the first place, and 1992/93 has a footnote, because its cup match has no
 * scorers. A match that already has goals (a development database that imported one) keeps
 * them.
 */
const scorers = [
  { competition: 'Eerste divisie', names: ['Jan Proefman', 'Jan Proefman', 'Piet Oefenstra'], season: '1992/93' },
  {
    competition: 'Eerste divisie',
    matchDate: '1995-11-18',
    names: ['Jan Proefman', 'Jan Proefman', 'Piet Oefenstra'],
    season: '1995/96',
  },
  { competition: 'KNVB Beker', names: ['Sjoerd Voorbeeld'], season: '1996/97' },
  {
    competition: 'Eerste divisie',
    matchDate: '1998-11-14',
    names: ['Piet Oefenstra', 'Sjoerd Voorbeeld'],
    season: '1998/99',
  },
  { competition: 'UEFA Cup', names: ['Jan Proefman', 'Piet Oefenstra'], season: '2004/05' },
] as const

const names = [...new Set(scorers.flatMap((match) => match.names))]

/** The matches this file brings, told apart from every other match by their round. */
const ownMatch = { dataSource: 'oude-fansite', opponent: 'Oudstad FC', round: 'Wedstrijd 99' } as const

/** Puts the goals in and returns the function that takes them out again. */
export async function addClubScorers() {
  const { close, db } = connectToDatabase()

  try {
    // The goals of a run that was stopped halfway go first.
    await db.delete(matchGoals).where(inArray(matchGoals.sourceName, names))

    for (const scorer of scorers) {
      const { competition, names: ours, season } = scorer
      let [match] = await db
        .select({ id: matches.id })
        .from(matches)
        .where(and(eq(matches.season, season), eq(matches.competition, competition)))
        .limit(1)

      if (match === undefined && 'matchDate' in scorer) {
        const [inserted] = await db.insert(matches).values(
          await withClubs(db, [
            {
              ...ownMatch,
              competition,
              goalsAgainst: 0,
              goalsFor: ours.length,
              home: false,
              matchDate: scorer.matchDate,
              season,
              status: 'played' as const,
            },
          ]),
        )
        match = { id: inserted.insertId }
      }

      if (match === undefined) {
        continue
      }

      const [goal] = await db
        .select({ id: matchGoals.id })
        .from(matchGoals)
        .where(eq(matchGoals.matchId, match.id))
        .limit(1)

      if (goal !== undefined) {
        continue
      }

      await db
        .insert(matchGoals)
        .values(
          ours.map((sourceName, index) => ({ matchId: match.id, minute: 10 * (index + 1), ours: true, sourceName })),
        )
    }
  } finally {
    await close()
  }

  return async () => {
    const connection = connectToDatabase()

    try {
      await connection.db.delete(matchGoals).where(inArray(matchGoals.sourceName, names))
      await connection.db
        .delete(matches)
        .where(and(eq(matches.opponent, ownMatch.opponent), eq(matches.round, ownMatch.round)))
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
