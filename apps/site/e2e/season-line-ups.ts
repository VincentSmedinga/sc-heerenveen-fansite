import { connect, type Database } from '@fansite/db/client'
import { withClubs } from '@fansite/db/clubs'
import { readDatabaseEnv } from '@fansite/db/env'
import { matchAppearances, matches, matchGoals, matchReports, players } from '@fansite/db/schema'
import { and, eq, inArray } from 'drizzle-orm'
import path from 'node:path'

// Made-up line-ups for the card "Basisspelers per positie" of Spelers › Speeltijd (#2074): a
// season of its own with six league matches and one cup match, with a report that is klaar. In
// two of the league matches another player is our left winger, so that place has a second name,
// and the cup has too few matches for a pitch. The first three league matches have four goals
// each, nine of the twelve with an assist, which is enough for the card "Betrokken bij
// doelpunten" (#2289): the season has the card, and the made-up season of the other checks,
// with eight goals, has not. No other check uses the season.

export const lineUpSeason = '2009/10'

export const lineUpSeasonSlug = '2009-10'

const opponent = 'Oefenclub Opstelveld'

/** The eleven of 4-2-3-1 in the order of a line-up, as given name and surname. */
const eleven = [
  ['Koen', 'Doelman'],
  ['Lars', 'Linksback'],
  ['Cas', 'Centraal'],
  ['Stan', 'Stopper'],
  ['Ruud', 'Rechtsback'],
  ['Mats', 'Middenveld'],
  ['Bas', 'Balafpakker'],
  ['Wim', 'Vleugel'],
  ['Teun', 'Tussenin'],
  ['Jan', 'Van der Voorbeeldstraat-Proefmans'],
  ['Sam', 'Spits'],
] as const

/** Who is the left winger in the first two league matches. */
const otherWinger = ['Olivier', 'Invaller'] as const

const leftWing = 7

const leagueMatches = 6

/**
 * The goals of each of the first three league matches, by the place of the scorer in the
 * line-up and of the player who gave the assist. Over the three matches Spits has six goals,
 * Balafpakker six assists and Tussenin three goals and three assists, all six together; Van
 * der Voorbeeldstraat-Proefmans has three goals. So the card has a tie at six, ordered by the
 * goals.
 */
const goalsPerMatch: readonly [scorer: number, assist: null | number][] = [
  [11, 7],
  [11, 9],
  [10, 7],
  [9, null],
]

const matchesWithGoals = 3

const fullName = (name: readonly [string, string]) => name.join(' ')

/**
 * `seedSeasonLineUps` on the database of the checks, and returns the function that takes the
 * season out again: only its made-up matches and players, never imported ones.
 */
export async function addSeasonLineUps() {
  const { close, db } = connectToDatabase()

  try {
    await seedSeasonLineUps(db)
  } finally {
    await close()
  }

  return async () => {
    const connection = connectToDatabase()

    try {
      // The reports and their line-ups go with the matches.
      await connection.db.delete(matches).where(and(eq(matches.season, lineUpSeason), eq(matches.opponent, opponent)))
      await connection.db.delete(players).where(
        and(
          eq(players.season, lineUpSeason),
          inArray(
            players.sourceName,
            [...eleven, otherWinger].map((name) => fullName(name)),
          ),
        ),
      )
    } finally {
      await connection.close()
    }
  }
}

/**
 * Puts the matches, the players and the reports in the database, unless the season has a match
 * already (a development database that imported one).
 */
export async function seedSeasonLineUps(db: Database) {
  const [held] = await db.select({ id: matches.id }).from(matches).where(eq(matches.season, lineUpSeason)).limit(1)

  if (held !== undefined) {
    return
  }

  const names = [...eleven, otherWinger]

  await db
    .insert(players)
    .values(names.map((name) => ({ searchTerm: name[1], season: lineUpSeason, sourceName: fullName(name) })))

  const squad = await db.select().from(players).where(eq(players.season, lineUpSeason))
  const idOf = new Map(squad.map((player) => [player.sourceName, player.id]))
  const fixtures = Array.from({ length: leagueMatches + 1 }, (_, index) => {
    const day = new Date(Date.UTC(2009, 7, 1 + index * 7, 16, 45))

    return {
      competition: index < leagueMatches ? ('Eredivisie' as const) : ('KNVB Beker' as const),
      goalsAgainst: 0,
      goalsFor: index < matchesWithGoals ? goalsPerMatch.length : 0,
      home: true,
      kickoffAt: day,
      matchDate: day.toISOString().slice(0, 10),
      opponent,
      round: index < leagueMatches ? `Speelronde ${index + 1}` : 'Tweede ronde',
      season: lineUpSeason,
      status: 'played' as const,
    }
  })

  for (const [index, fixture] of (await withClubs(db, fixtures)).entries()) {
    const [inserted] = await db.insert(matches).values(fixture).$returningId()
    const matchId = inserted!.id

    await db.insert(matchReports).values({
      formationOurs: '4-2-3-1',
      matchId,
      opponentComplete: false,
      source: 'Verzonnen wedstrijdformulier',
      status: 'klaar',
    })
    await db.insert(matchAppearances).values(
      eleven.map((name, place) => {
        const shown = place === leftWing && index < 2 ? otherWinger : name

        return {
          captain: place === 0,
          matchId,
          ours: true,
          place: place + 1,
          playerId: idOf.get(fullName(shown))!,
          sourceName: fullName(shown),
          starter: true,
        }
      }),
    )

    if (index < matchesWithGoals) {
      const placed = new Map(
        (await db.select().from(matchAppearances).where(eq(matchAppearances.matchId, matchId))).map((appearance) => [
          appearance.place,
          appearance,
        ]),
      )

      await db.insert(matchGoals).values(
        goalsPerMatch.map(([scorer, assist], goal) => ({
          appearanceId: placed.get(scorer)!.id,
          assistAppearanceId: assist === null ? null : placed.get(assist)!.id,
          matchId,
          minute: 10 + goal * 20,
          ours: true,
          playerId: placed.get(scorer)!.playerId,
          sourceName: placed.get(scorer)!.sourceName,
        })),
      )
    }
  }
}

function connectToDatabase() {
  try {
    process.loadEnvFile(path.resolve(import.meta.dirname, '../../../.env'))
  } catch {
    // No .env: CI sets DATABASE_URL itself.
  }

  return connect(readDatabaseEnv().DATABASE_URL)
}
