import { connect } from '@fansite/db/client'
import { clubs, matchAppearances, matches, matchRecords, matchStatistics } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { and, asc, eq, isNull } from 'drizzle-orm'

import { databaseEnv, loopback } from './articles'

// A made-up record that is still being filled in (`bezig`), for the checks of the page of a
// match with the notice "We vullen de gegevens van deze wedstrijd nog aan" (#857). The seed has
// only records that are klaar, and a record that is bezig changes what other pages show (a link
// to the page), so the checks put one in before the first test and take it out after the last
// one. It sits at a played match of the current season that has no record, with three players
// of ours and nothing else: what the page shows when little is known. It also gets a row of
// statistics from the old fansite, with 0–0 for the offsides, which the card Cijfers leaves out
// (#2345): the card with only corners and fouls.

const source = 'Verzonnen wedstrijdformulier, nog niet af'

/**
 * Puts the record that is bezig at a played match without a record, and returns the function
 * that takes it out again. It does nothing when every played match has a record already.
 */
export async function addIncompleteRecord() {
  const { close, db } = connectToLocalDatabase()
  let matchId: number | undefined

  try {
    const row = await matchWithoutRecord(db)

    if (row !== undefined) {
      matchId = row.id
      await db.insert(matchRecords).values({ matchId, opponentComplete: false, source, status: 'bezig' })
      await db.insert(matchStatistics).values({
        cornersAgainst: 2,
        cornersFor: 5,
        foulsAgainst: 10,
        foulsFor: 12,
        matchId,
        offsidesAgainst: 0,
        offsidesFor: 0,
        source: 'Oude fansite',
      })
      await db.insert(matchAppearances).values(
        [
          { shirtNumber: 1, sourceName: 'Verzonnen Keeper' },
          { shirtNumber: 4, sourceName: 'Verzonnen Verdediger' },
          { shirtNumber: 9, sourceName: 'Verzonnen Spits' },
        ].map((player) => ({ ...player, captain: false, matchId: row.id, ours: true, place: 1, starter: true })),
      )
    }
  } finally {
    await close()
  }

  return async () => {
    const connection = connectToLocalDatabase()

    try {
      if (matchId !== undefined) {
        // The players go with the record.
        await connection.db.delete(matchRecords).where(eq(matchRecords.matchId, matchId))
        await connection.db.delete(matchStatistics).where(eq(matchStatistics.matchId, matchId))
      }
    } finally {
      await connection.close()
    }
  }
}

/**
 * The address of the page of the match with the record that is bezig, such as
 * `/wedstrijden/2026-27/2026-09-15-oefenstad-fc`. Like `recordPath`, it only reads a database
 * on this computer.
 */
export async function incompleteRecordPath() {
  const { close, db } = connectToLocalDatabase()

  try {
    const season = seasonOf(new Date())
    const [row] = await db
      .select({ matchDate: matches.matchDate, slug: clubs.slug })
      .from(matches)
      .innerJoin(matchRecords, eq(matchRecords.matchId, matches.id))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(and(eq(matches.season, season), eq(matchRecords.status, 'bezig'), eq(matchRecords.source, source)))
      .orderBy(asc(matches.id))
      .limit(1)

    if (row === undefined) {
      throw new Error('There is no made-up record that is bezig in the database. Did the global setup run?')
    }

    return `/wedstrijden/${season.replace('/', '-')}/${row.matchDate}-${row.slug}`
  } finally {
    await close()
  }
}

function connectToLocalDatabase() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the matches only write to a database on this computer.')
  }

  return connect(DATABASE_URL)
}

/** The played match of the current season that has no record, the first one. */
async function matchWithoutRecord(db: ReturnType<typeof connect>['db']) {
  const [row] = await db
    .select({ id: matches.id, matchDate: matches.matchDate, slug: clubs.slug })
    .from(matches)
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .leftJoin(matchRecords, eq(matchRecords.matchId, matches.id))
    .where(and(eq(matches.season, seasonOf(new Date())), eq(matches.status, 'played'), isNull(matchRecords.matchId)))
    .orderBy(asc(matches.id))
    .limit(1)

  return row
}
