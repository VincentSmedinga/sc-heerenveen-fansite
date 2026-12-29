import { connect } from '@fansite/db/client'
import { clubs, matches, matchRecords } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { and, asc, desc, eq, gt, isNotNull, isNull, or } from 'drizzle-orm'

import { databaseEnv, loopback } from './articles'
import { earlierSeason } from './earlier-season'

/**
 * The number of the made-up cup match with a record that is klaar, the one with extra time and
 * a shoot-out, for the screen of its record in the admin (#852). Like `cupRecordPath`, it only
 * reads a database on this computer.
 */
export async function cupRecordMatchId() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the matches only read a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)

  try {
    const [row] = await db
      .select({ id: matches.id })
      .from(matches)
      .innerJoin(matchRecords, eq(matchRecords.matchId, matches.id))
      .where(
        and(
          eq(matches.season, seasonOf(new Date())),
          eq(matchRecords.status, 'klaar'),
          eq(matches.competition, 'KNVB Beker'),
        ),
      )
      .orderBy(asc(matches.id))
      .limit(1)

    if (row === undefined) {
      throw new Error('There is no made-up cup match with a record in the database. Did the global setup run?')
    }

    return row.id
  } finally {
    await close()
  }
}

/**
 * The address of the page of the made-up cup match with a record that is klaar: the one with
 * extra time and a shoot-out (#844): the seed puts it in the cup round "Achtste finale".
 * Like `recordPath`, it only reads a database on this computer.
 */
export async function cupRecordPath() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the matches only read a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)

  try {
    const season = seasonOf(new Date())
    const [row] = await db
      .select({ matchDate: matches.matchDate, slug: clubs.slug })
      .from(matches)
      .innerJoin(matchRecords, eq(matchRecords.matchId, matches.id))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(and(eq(matches.season, season), eq(matchRecords.status, 'klaar'), eq(matches.competition, 'KNVB Beker')))
      .orderBy(asc(matches.id))
      .limit(1)

    if (row === undefined) {
      throw new Error('There is no made-up cup match with a record in the database. Did the global setup run?')
    }

    return `/wedstrijden/${season.replace('/', '-')}/${row.matchDate}-${row.slug}`
  } finally {
    await close()
  }
}

/**
 * The number of a made-up match of the current season that has not been played, so it has no
 * result and no goals: the checks fill it in. The pages of the admin have it in their address.
 * Like `articleIdOf`, it only reads a database on this computer.
 */
export async function matchId() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the matches only read a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)

  try {
    const [row] = await db
      .select({ id: matches.id })
      .from(matches)
      .where(and(eq(matches.season, seasonOf(new Date())), eq(matches.status, 'scheduled')))
      .orderBy(asc(matches.id))
      .limit(1)

    if (row === undefined) {
      throw new Error('There is no made-up match to come in the database. Did the global setup run?')
    }

    return row.id
  } finally {
    await close()
  }
}

/**
 * The number of the last played made-up match of the season before this one, which the
 * checks of the match record fill in (the first one has the change that is held back, see
 * held-changes.ts). Like `matchId`, it only reads a database on this computer.
 */
export async function playedMatchId() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the matches only read a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)

  try {
    const [row] = await db
      .select({ id: matches.id })
      .from(matches)
      .where(and(eq(matches.season, earlierSeason()), eq(matches.status, 'played')))
      .orderBy(desc(matches.id))
      .limit(1)

    if (row === undefined) {
      throw new Error('There is no played made-up match in the database. Did the global setup run?')
    }

    return row.id
  } finally {
    await close()
  }
}

/**
 * The address of the page of the made-up match that has not begun and has no record, the
 * Voorbeschouwing (#1316): the last match of the seed that is still to come, since the checks
 * of the admin fill in the first one (see `matchId`). Like `matchId`, it only reads a database
 * on this computer.
 */
export async function previewPath() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the matches only read a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)

  try {
    const season = seasonOf(new Date())
    const [row] = await db
      .select({ matchDate: matches.matchDate, slug: clubs.slug })
      .from(matches)
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .leftJoin(matchRecords, eq(matchRecords.matchId, matches.id))
      .where(
        and(
          eq(matches.season, season),
          eq(matches.status, 'scheduled'),
          isNull(matchRecords.matchId),
          or(isNull(matches.kickoffAt), gt(matches.kickoffAt, new Date())),
        ),
      )
      .orderBy(desc(matches.id))
      .limit(1)

    if (row === undefined) {
      throw new Error('There is no made-up match to come without a record in the database. Did the global setup run?')
    }

    return `/wedstrijden/${season.replace('/', '-')}/${row.matchDate}-${row.slug}`
  } finally {
    await close()
  }
}

/**
 * The number of the made-up match of this season that has the made-up link to a forum thread
 * and two made-up quotes (#2187), for the screen of the quotes in the admin. Like `matchId`, it
 * only reads a database on this computer.
 */
export async function quotedMatchId() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the matches only read a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)

  try {
    const [row] = await db
      .select({ id: matches.id })
      .from(matches)
      .where(and(eq(matches.season, seasonOf(new Date())), isNotNull(matches.forumThread)))
      .orderBy(asc(matches.id))
      .limit(1)

    if (row === undefined) {
      throw new Error('There is no made-up match with quotes in the database. Did the global setup run?')
    }

    return row.id
  } finally {
    await close()
  }
}

/**
 * The address of the page of the made-up match that has a record and the made-up quotes of
 * forum members (#2188): the one that has the made-up link to a forum thread (#2187). Like
 * `recordPath`, it only reads a database on this computer.
 */
export async function quotedRecordPath() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the matches only read a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)

  try {
    const season = seasonOf(new Date())
    const [row] = await db
      .select({ matchDate: matches.matchDate, slug: clubs.slug })
      .from(matches)
      .innerJoin(matchRecords, eq(matchRecords.matchId, matches.id))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(and(eq(matches.season, season), eq(matchRecords.status, 'klaar'), isNotNull(matches.forumThread)))
      .orderBy(asc(matches.id))
      .limit(1)

    if (row === undefined) {
      throw new Error('There is no made-up match with a record and quotes in the database. Did the global setup run?')
    }

    return `/wedstrijden/${season.replace('/', '-')}/${row.matchDate}-${row.slug}`
  } finally {
    await close()
  }
}

/**
 * The address of the page of the made-up match that has a record that is klaar, such as
 * `/wedstrijden/2026-27/2026-10-24-testdorp-fc`: the seed puts the record at the first round of
 * the Eredivisie. Like `matchId`, it only reads a database on this computer.
 */
export async function recordPath() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the matches only read a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)

  try {
    const season = seasonOf(new Date())
    const [row] = await db
      .select({ matchDate: matches.matchDate, slug: clubs.slug })
      .from(matches)
      .innerJoin(matchRecords, eq(matchRecords.matchId, matches.id))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(and(eq(matches.season, season), eq(matchRecords.status, 'klaar')))
      .orderBy(asc(matches.id))
      .limit(1)

    if (row === undefined) {
      throw new Error('There is no made-up match with a record in the database. Did the global setup run?')
    }

    return `/wedstrijden/${season.replace('/', '-')}/${row.matchDate}-${row.slug}`
  } finally {
    await close()
  }
}
