import { connect } from '@fansite/db/client'
import { withClubs } from '@fansite/db/clubs'
import { readDatabaseEnv } from '@fansite/db/env'
import { linkMatchesToReferees } from '@fansite/db/referees'
import { matches, matchGoals } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { and, eq, inArray } from 'drizzle-orm'
import path from 'node:path'

/**
 * Four made-up home matches against Testdorp FC in the Eredivisie, two, three, four and six
 * years before this season, a draw, a loss, a win and a loss, and an away win five years
 * before. With the one of this season and the one of the season before (see earlier-season.ts)
 * Testdorp FC has seven played matches, so its page has the row Laatste wedstrijden. Voorbeeld
 * United has four and FC Maquette two, so their pages have no row. The match away gives the
 * page of Testdorp FC the choice Alle, Thuis and Uit (see opponents.spec.ts): the other clubs
 * only have matches at home, so they have none. Each has no stadium, so the card Stadion stays
 * away. The matches at home have a number of visitors, an unknown one and one without an
 * audience, so the chart of the card Toeschouwers tegen Testdorp FC has a bar, an empty place
 * and a stub next to the one of the seed. The card has its chart from four known numbers above
 * zero. With their referees and those of the seed, the page
 * /wedstrijden/rondom/scheidsrechters/nederland has made-up referees with several matches.
 *
 * The matches in which we scored have scorers, made-up players of their own. With the scorers
 * of the seed (the same match in this season and in the season before, see earlier-season.ts)
 * many players scored against Testdorp FC, and the one with a single goal comes after the
 * fifth place. So the card Doelpuntenmakers tegen Testdorp FC shows the top 5, with the link
 * to /tegenstanders/testdorp-fc/doelpuntenmakers (#727).
 */
const meetings = [
  {
    attendance: 19500,
    goalsAgainst: 2,
    goalsFor: 2,
    home: true,
    referee: 'Karin Proefstad',
    scorers: ['Proefveld', 'Proefveld'],
    yearsAgo: 2,
  },
  { attendance: null, goalsAgainst: 1, goalsFor: 0, home: true, referee: 'Pieter Maquette', scorers: [], yearsAgo: 3 },
  {
    attendance: 0,
    goalsAgainst: 0,
    goalsFor: 3,
    home: true,
    referee: 'Karin Proefstad',
    scorers: ['Oefenburg', 'Oefenburg', 'Sjabloonstra'],
    yearsAgo: 4,
  },
  {
    attendance: null,
    goalsAgainst: 1,
    goalsFor: 2,
    home: false,
    referee: 'Pieter Maquette',
    scorers: ['Maquetteveld', 'Maquetteveld'],
    yearsAgo: 5,
  },
  {
    attendance: 17250,
    goalsAgainst: 2,
    goalsFor: 1,
    home: true,
    referee: 'Pieter Maquette',
    scorers: ['Maquetteveld'],
    yearsAgo: 6,
  },
] as const

const day = (yearsAgo: number) => {
  const now = new Date()

  return new Date(Date.UTC(now.getUTCFullYear() - yearsAgo, now.getUTCMonth(), now.getUTCDate(), 18, 45))
}

const seasons = meetings.map(({ yearsAgo }) => seasonOf(day(yearsAgo)))

/**
 * Puts these matches in the database, in the seasons that hold no match yet (a development
 * database that imported one keeps it), and returns the function that takes them out again:
 * only a match that is exactly one of these, so never an imported one.
 */
export async function addOlderMeetings() {
  const { close, db } = connectToDatabase()

  try {
    const held = new Set(
      (await db.select({ season: matches.season }).from(matches).where(inArray(matches.season, seasons))).map(
        ({ season }) => season,
      ),
    )
    for (const { attendance, goalsAgainst, goalsFor, home, referee, scorers, yearsAgo } of meetings) {
      if (held.has(seasonOf(day(yearsAgo)))) {
        continue
      }

      const [inserted] = await db.insert(matches).values(
        await withClubs(db, [
          {
            ...madeUp,
            attendance,
            goalsAgainst,
            goalsFor,
            home,
            kickoffAt: day(yearsAgo),
            matchDate: day(yearsAgo).toISOString().slice(0, 10),
            referee,
            season: seasonOf(day(yearsAgo)),
          },
        ]),
      )

      if (scorers.length > 0) {
        await db.insert(matchGoals).values(
          scorers.map((sourceName, index) => ({
            matchId: inserted.insertId,
            minute: 20 * (index + 1),
            ours: true,
            sourceName,
          })),
        )
      }
    }

    // The site reads the referee from his own record (#2241).
    await linkMatchesToReferees(db)
  } finally {
    await close()
  }

  return async () => {
    const connection = connectToDatabase()

    try {
      await connection.db
        .delete(matches)
        .where(
          and(
            inArray(matches.season, seasons),
            eq(matches.competition, madeUp.competition),
            eq(matches.opponent, madeUp.opponent),
            eq(matches.round, madeUp.round),
          ),
        )
    } finally {
      await connection.close()
    }
  }
}

const madeUp = {
  competition: 'Eredivisie',
  opponent: 'Testdorp FC',
  round: 'Speelronde 1',
  status: 'played',
} as const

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
