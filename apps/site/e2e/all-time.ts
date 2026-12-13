import { connect } from '@fansite/db/client'
import { readDatabaseEnv } from '@fansite/db/env'
import { standings, wikipediaPages } from '@fansite/db/schema'
import { and, eq } from 'drizzle-orm'
import path from 'node:path'

/**
 * A made-up final table of an Eredivisie season with two points for a win, 1994/95, for
 * /wedstrijden/historie/eredivisie and its card on /wedstrijden/historie. With the other
 * made-up tables (see earlier-season.ts and final-places.ts) the page adds up more than one
 * season: one with a points deduction and one with two points for a win, and every club of the
 * made-up Eredivisie, one of them with a long name. Testdorp FC finishes above us here, so that
 * the sum has us between two clubs for the three of the card on Historie (#2062). A database
 * that already has a table for that season (a development database that imported one) keeps it.
 * The checks put the rows in before the first test and take them out after the last one.
 */
const season = '1994/95'
const page = `Eredivisie ${season} (mannenvoetbal)`

/** The clubs from the first place down, with the matches each one won and drew of 34. */
const table: [club: string, won: number, drawn: number][] = [
  ['Voorbeeld United', 24, 6],
  ['Proefstad SV', 22, 7],
  ['Nepstad Rangers', 20, 8],
  ['Testdorp FC', 19, 9],
  ['VV Oefenveen-Proefpolder', 19, 7],
  ['Demo Boys', 18, 8],
  ['sc Heerenveen', 16, 9],
  ['Testclub 1', 14, 9],
  ['Testclub 2', 13, 9],
  ['Testclub 3', 12, 10],
  ['Testclub 4', 11, 10],
  ['Testclub 5', 11, 8],
  ['Testclub 6', 10, 9],
  ['Testclub 7', 9, 9],
  ['Testclub 8', 8, 10],
  ['Testclub 9', 8, 7],
  ['Testclub 10', 6, 9],
  ['Testclub 11', 4, 8],
]

/**
 * The points of many seasons on top of those of this one, so that the sums have four digits, as
 * the real ones do: the card on Historie has to fit them on a phone of 320 pixels (#2062).
 */
const earlierPoints = 1500

/** A club that had points taken off in that season, for the lines under the legend. */
const deduction = { club: 'Demo Boys', points: 3 }

const rows = table.map(([club, won, drawn], index) => {
  const lost = 34 - won - drawn
  const goalsFor = 2 * won + drawn
  const goalsAgainst = 2 * lost + drawn
  const pointsDeducted = club === deduction.club ? deduction.points : 0

  return {
    club,
    drawn,
    goalDifference: goalsFor - goalsAgainst,
    goalsAgainst,
    goalsFor,
    lost,
    played: 34,
    points: earlierPoints + 2 * won + drawn - pointsDeducted,
    pointsDeducted,
    position: index + 1,
    season,
    validOn: '1995-06-01',
    won,
  }
})

/** Puts the table and the page it credits in and returns the function that takes them out. */
export async function addAllTime() {
  const { close, db } = connectToDatabase()
  let added = false

  try {
    const existing = await db.select({ club: standings.club }).from(standings).where(eq(standings.season, season))
    // Rows that a run that was stopped halfway left behind are taken out like our own.
    const madeUp = existing.some((row) => row.club === 'VV Oefenveen-Proefpolder')

    if (existing.length === 0) {
      await db.insert(standings).values(rows)
      await db
        .insert(wikipediaPages)
        .values({ kind: 'standings', readAt: new Date(), season, title: page, version: null })
      added = true
    } else {
      added = madeUp
    }
  } finally {
    await close()
  }

  return async () => {
    if (!added) {
      return
    }

    const connection = connectToDatabase()

    try {
      await connection.db.delete(standings).where(eq(standings.season, season))
      await connection.db
        .delete(wikipediaPages)
        .where(and(eq(wikipediaPages.title, page), eq(wikipediaPages.kind, 'standings')))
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
