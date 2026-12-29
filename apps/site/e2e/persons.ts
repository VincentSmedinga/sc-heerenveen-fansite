import { connect } from '@fansite/db/client'
import { readDatabaseEnv } from '@fansite/db/env'
import { updatePlayerAddresses } from '@fansite/db/person-slugs'
import {
  matchAppearances,
  matchCards,
  matches,
  matchGoals,
  matchPlayerRatings,
  matchReportedAssists,
  matchReports,
  matchSubstitutions,
  persons,
  personSlugs,
  personSpellings,
  players,
  playerSeasonStats,
} from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { fillLineUp } from '@fansite/db/test-line-ups'
import { and, asc, desc, eq, inArray, isNull, notInArray } from 'drizzle-orm'
import path from 'node:path'

/**
 * Made-up persons who miss a line, a country or both, so the work list of the admin
 * (`/beheer/spelers/kwaliteit/personen/snel`, issue 1053) is checked with rows in both of its
 * lists: a person with one season, one with several, one with a Wikipedia article and one who
 * is in no squad. The seasons are old ones, where no other check looks. It only writes to a
 * database on this computer. The file imports nothing from this folder, because
 * `pnpm --filter site test-data` runs it with Node.
 */
const people = [
  { country: null, line: null, name: 'Verzonnen Spits', page: 'Verzonnen Spits', seasons: ['2003/04'] },
  { country: null, line: null, name: 'Bedachte Back', page: null, seasons: ['2001/02', '2002/03', '2003/04'] },
  { country: 'NL', line: null, name: 'Proef de Keeper', page: null, seasons: ['2002/03'] },
  { country: null, line: 'middenvelder', name: 'Nep van der Middenveld', page: null, seasons: ['2001/02', '2002/03'] },
  { country: null, line: null, name: 'Test Zonder Selectie', page: null, seasons: [] },
  // A goalkeeper and a forward with figures (see playerFigures): complete, so the lists of the
  // admin that look for a missing line or country do not hold them.
  { country: 'NL', line: 'doelman', name: 'Verzonnen Doelman', page: null, seasons: ['2001/02', '2002/03'] },
  // A defender with a clean sheet, whose row `addCleanSheet` puts in.
  { country: 'NL', line: 'verdediger', name: 'Verzonnen Verdediger', page: null, seasons: [] },
  {
    birthDate: '1999-06-15',
    country: 'NL',
    line: 'aanvaller',
    name: 'Verzonnen Aanvaller',
    page: null,
    seasons: ['2001/02', '2002/03'],
  },
] as const

/** The names of the persons, for the test that no letter of a name is lost in an address. */
export const madeUpPersonNames: readonly string[] = people.map(({ name }) => name)

/** Puts the persons and their players in and returns the function that takes them out. */
export async function addPersons() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the persons only write to a database on this computer.')
  }

  const remove = async () => {
    const { close, db } = connect(DATABASE_URL)

    try {
      const names = people.map(({ name }) => name)

      // The reports of his line-ups take their appearances, substitutions and cards with them.
      await db.delete(matchReports).where(eq(matchReports.source, lineupReportSource))
      await db.delete(matchGoals).where(eq(matchGoals.sourceName, forwardGoalName))
      await db.delete(matchAppearances).where(eq(matchAppearances.sourceName, forwardOpponentName))
      await db.delete(players).where(inArray(players.sourceName, names))
      await db.delete(persons).where(inArray(persons.name, names))
    } finally {
      await close()
    }
  }

  // The rows of a run that was stopped halfway go first, so a second run never doubles them.
  await remove()

  const { close, db } = connect(DATABASE_URL)

  try {
    for (const entry of people) {
      const { country, line, name, page, seasons } = entry
      const birthDate = 'birthDate' in entry ? entry.birthDate : undefined

      const [person] = await db
        .insert(persons)
        .values({
          ...(birthDate === undefined
            ? {}
            : { birthDate, birthDatePrecision: 'day' as const, birthDateSource: 'wikidata' as const }),
          country,
          countrySource: country === null ? null : 'manual',
          line,
          lineSource: line === null ? null : 'manual',
          name,
          wikipediaPage: page,
        })
        .$returningId()

      if (person !== undefined && seasons.length > 0) {
        await db.insert(players).values(
          seasons.map((season) => ({
            personId: person.id,
            searchTerm: (name.split(' ').at(-1) ?? name).toLowerCase(),
            season,
            sourceName: name,
          })),
        )
      }
      // An old address of a player of ours, and an address of a person in no squad, as a
      // player of an opponent who was ours once would have (see playerPages).
      if (person !== undefined && name === 'Proef de Keeper') {
        await db.insert(personSlugs).values({ personId: person.id, slug: playerPages.old.slice('/spelers/'.length) })
      }
      if (person !== undefined && name === 'Test Zonder Selectie') {
        await db
          .insert(personSlugs)
          .values({ personId: person.id, slug: playerPages.opponent.slice('/spelers/'.length) })
      }
    }

    await addFigures(db)
    await addGoals(db)
    await addAgainst(db)
    await addLineups(db)
    await addCleanSheet(db)
    await addRatings(db)
    // The site gives the addresses when it starts, before these persons were there.
    await updatePlayerAddresses(db)
  } finally {
    await close()
  }

  return remove
}

/**
 * A made-up person for the check of the spellings (issue 2667), with a function that takes away
 * the spellings the check adds.
 */
export async function spellingPerson() {
  const { db, pool } = connect(databaseEnv().DATABASE_URL)
  const [person] = await db.select({ id: persons.id }).from(persons).where(eq(persons.name, 'Verzonnen Spits'))

  if (person === undefined) {
    throw new Error('The made-up persons are not in the database.')
  }

  return {
    id: person.id,
    remove: async () => {
      await db.delete(personSpellings).where(eq(personSpellings.personId, person.id))
      await pool.end()
    },
  }
}

/**
 * The table of Wikipedia for 2002/03 for the goalkeeper and the forward, so their pages have a
 * table Per seizoen with figures (#1082). It adds no match, and so no season to the pickers of
 * the site; 2001/02 has nothing, so it is a row of dashes. The lines of the match reports are
 * tested with a database in `player-seasons-database.test.ts`.
 */
async function addFigures(db: ReturnType<typeof connect>['db']) {
  const stats = [
    { appearances: 30, assists: 0, goals: 0, name: 'Verzonnen Doelman' },
    { appearances: 28, assists: 5, goals: 11, name: 'Verzonnen Aanvaller' },
  ]

  for (const { name, ...figures } of stats) {
    const [row] = await db
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.sourceName, name), eq(players.season, '2002/03')))

    if (row === undefined) {
      throw new Error(`There is no made-up player ${name} in 2002/03.`)
    }

    await db
      .insert(playerSeasonStats)
      .values({ ...figures, competition: 'Eredivisie', playerId: row.id, season: '2002/03' })
  }
}

/** The name the made-up goals of the forward carry, so they can be taken out again. */
const forwardGoalName = 'Verzonnen Aanvaller (doelpunt)'

/**
 * A report of one played match of last season without a goal against, with the defender from
 * start to end, so he has the page of clean sheets (#2526). Nothing is added when no such match
 * is free, as in a development database without the made-up season.
 */
async function addCleanSheet(db: ReturnType<typeof connect>['db']) {
  const now = new Date()
  // The season of `earlierSeason()` in earlier-season.ts, which this file does not import.
  const season = seasonOf(new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), now.getUTCDate())))
  const [person] = await db.select({ id: persons.id }).from(persons).where(eq(persons.name, 'Verzonnen Verdediger'))
  const [match] = await db
    .select({ id: matches.id })
    .from(matches)
    .leftJoin(matchReports, eq(matchReports.matchId, matches.id))
    .where(
      and(
        eq(matches.season, season),
        eq(matches.status, 'played'),
        eq(matches.goalsAgainst, 0),
        isNull(matchReports.matchId),
      ),
    )
    .orderBy(asc(matches.id))
    .limit(1)

  if (person === undefined || match === undefined) {
    return
  }

  const [player] = await db
    .insert(players)
    .values({ personId: person.id, searchTerm: 'verdediger', season, sourceName: 'Verzonnen Verdediger' })
    .$returningId()

  await db.insert(matchReports).values({ matchId: match.id, source: lineupReportSource, status: 'klaar' })
  await db.insert(matchAppearances).values({
    matchId: match.id,
    ours: true,
    personId: person.id,
    place: 1,
    playerId: player?.id,
    shirtNumber: 3,
    sourceName: 'Verzonnen Verdediger',
    starter: true,
  })
  await fillLineUp(db, match.id)
}

/**
 * Goals of the forward in the matches of the season before the current one (the made-up season
 * of `earlier-season.ts`, which is in before the persons), so the side column of his page
 * (#1086) has its cards to check: two goals against one club and one against another, and one
 * goal against us. Nothing is added when that season has no matches, as in a development
 * database without the made-up season.
 */
async function addGoals(db: ReturnType<typeof connect>['db']) {
  const now = new Date()
  // The season of `earlierSeason()` in earlier-season.ts, which this file does not import.
  const season = seasonOf(new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), now.getUTCDate())))
  const played = await db
    .select({ clubId: matches.clubId, competition: matches.competition, id: matches.id })
    .from(matches)
    .where(and(eq(matches.season, season), eq(matches.status, 'played')))
    .orderBy(asc(matches.clubId), asc(matches.id))
  const [person] = await db.select({ id: persons.id }).from(persons).where(eq(persons.name, 'Verzonnen Aanvaller'))
  // The first club with two played matches, and two other matches against other clubs.
  const twice = played.find((match) => played.filter((other) => other.clubId === match.clubId).length >= 2)
  const [first, second] = played.filter((match) => match.clubId === twice?.clubId)
  const rest = played.filter((match) => match.clubId !== twice?.clubId)
  const [other, last] = [rest.find((match) => match.clubId !== rest.at(-1)?.clubId), rest.at(-1)]

  if (
    person === undefined ||
    first === undefined ||
    second === undefined ||
    other === undefined ||
    last === undefined
  ) {
    return
  }

  await db
    .insert(players)
    .values({ personId: person.id, searchTerm: 'aanvaller', season, sourceName: 'Verzonnen Aanvaller' })

  const goal = (matchId: number, minute: number, ours: boolean) => ({
    matchId,
    minute,
    ours,
    personId: person.id,
    sourceName: forwardGoalName,
  })

  await db.insert(matchGoals).values([
    goal(first.id, 12, true),
    goal(second.id, 34, true),
    goal(other.id, 77, true),
    goal(last.id, 5, false),
    // More goals in other matches, so the charts of the page (#1085) have enough to draw.
    ...rest
      .filter((match) => match.id !== other.id && match.id !== last.id)
      .slice(0, 4)
      .map((match, index) => goal(match.id, [8, 52, 61, 88][index] ?? 45, true)),
  ])
}

/** The name of the made-up row of the forward as a player of the opponent. */
const forwardOpponentName = 'Verzonnen Aanvaller (tegenstander)'

/**
 * A row of the opponent with the person of the forward in up to six matches of this season that
 * have a finished report, so his page has the card Tegen ons (#1545) to check, with its list of
 * matches. Nothing is added when no such match exists, as in a development database without
 * made-up reports.
 */
async function addAgainst(db: ReturnType<typeof connect>['db']) {
  const reports = await db
    .select({ matchId: matches.id })
    .from(matches)
    .innerJoin(matchReports, eq(matchReports.matchId, matches.id))
    .where(and(eq(matches.season, seasonOf(new Date())), eq(matchReports.status, 'klaar')))
    .orderBy(asc(matches.id))
    .limit(6)
  const [person] = await db.select({ id: persons.id }).from(persons).where(eq(persons.name, 'Verzonnen Aanvaller'))

  if (reports.length === 0 || person === undefined) {
    return
  }

  await db.insert(matchAppearances).values(
    reports.map(({ matchId }) => ({
      matchId,
      ours: false,
      personId: person.id,
      place: 1,
      shirtNumber: 99,
      sourceName: forwardOpponentName,
      starter: true,
    })),
  )
}

/**
 * Ratings of fans for the forward in six matches of the season before the current one, one more
 * than his card lists, so he has the page with all of them (#2647). Nothing is added when there
 * are fewer such matches, as in a development database without the made-up season.
 */
async function addRatings(db: ReturnType<typeof connect>['db']) {
  const now = new Date()
  // The season of `earlierSeason()` in earlier-season.ts, which this file does not import.
  const season = seasonOf(new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), now.getUTCDate())))
  const [player] = await db
    .select({ id: players.id })
    .from(players)
    .innerJoin(persons, eq(persons.id, players.personId))
    .where(and(eq(persons.name, 'Verzonnen Aanvaller'), eq(players.season, season)))
  const played = await db
    .select({ id: matches.id })
    .from(matches)
    .where(and(eq(matches.season, season), eq(matches.status, 'played')))
    .orderBy(asc(matches.id))
    .limit(6)

  if (player === undefined || played.length < 6) {
    return
  }

  await db.insert(matchPlayerRatings).values(
    played.map(({ id }) => ({
      average: '7.40',
      matchId: id,
      playerId: player.id,
      ratingCount: 6,
      source: 'fans' as const,
      spread: '1.00',
    })),
  )
}

/** The source of the made-up reports with the forward in our line-up, to remove them. */
const lineupReportSource = 'Verzonnen opstellingen van de aanvaller'

/**
 * Reports with the forward in our line-up, in five played matches of the season before the
 * current one that have no report, so his page has the card Basis of bank
 * (#1880) with every part: two whole matches, one substituted, one came on and one sent off.
 * The last played match of that season stays without a report: the checks of the match report
 * fill it in (`playedMatchId` in matches.ts).
 * A report holds only him and the player he changed places with, which is not a line-up of
 * eleven, so the pages of those matches show no pitch. Nothing is added when there are fewer
 * than five such matches, as in a development database without the made-up season.
 */
async function addLineups(db: ReturnType<typeof connect>['db']) {
  const now = new Date()
  // The season of `earlierSeason()` in earlier-season.ts, which this file does not import.
  const season = seasonOf(new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), now.getUTCDate())))
  const [person] = await db.select({ id: persons.id }).from(persons).where(eq(persons.name, 'Verzonnen Aanvaller'))
  const [player] =
    person === undefined
      ? []
      : await db
          .select({ id: players.id })
          .from(players)
          .where(and(eq(players.personId, person.id), eq(players.season, season)))
  // The match in which he scored against us: he can't be in our line-up there.
  const against = db
    .select({ id: matchGoals.matchId })
    .from(matchGoals)
    .where(and(eq(matchGoals.sourceName, forwardGoalName), eq(matchGoals.ours, false)))
  const [last] = await db
    .select({ id: matches.id })
    .from(matches)
    .where(and(eq(matches.season, season), eq(matches.status, 'played')))
    .orderBy(desc(matches.id))
    .limit(1)
  const free = await db
    .select({ id: matches.id })
    .from(matches)
    .leftJoin(matchReports, eq(matchReports.matchId, matches.id))
    .where(
      and(
        eq(matches.season, season),
        eq(matches.status, 'played'),
        isNull(matchReports.matchId),
        notInArray(matches.id, against),
        notInArray(matches.id, [last?.id ?? 0]),
      ),
    )
    .orderBy(asc(matches.id))
    .limit(5)

  if (person === undefined || player === undefined || free.length < 5) {
    return
  }

  const ways = ['whole', 'whole', 'substituted', 'came-on', 'sent-off'] as const

  for (const [index, { id: matchId }] of free.entries()) {
    const way = ways[index]

    await db.insert(matchReports).values({ matchId, source: lineupReportSource, status: 'klaar' })

    const [forward] = await db
      .insert(matchAppearances)
      .values({
        matchId,
        ours: true,
        personId: person.id,
        place: 1,
        playerId: player.id,
        shirtNumber: 9,
        sourceName: 'Verzonnen Aanvaller',
        starter: way !== 'came-on',
      })
      .$returningId()

    if (forward === undefined) {
      continue
    }
    // His assist and his yellow card, for the pages with his lists (#2526).
    if (index === 0) {
      await db.insert(matchCards).values({ appearanceId: forward.id, kind: 'geel', matchId, minute: 25, ours: true })
      await db
        .insert(matchGoals)
        .values({ assistAppearanceId: forward.id, matchId, minute: 30, ours: true, sourceName: forwardGoalName })
    }
    // An assist of which we don't know the goal (#2840): a line without a minute in his list.
    if (index === 1) {
      await db.insert(matchGoals).values({ matchId, minute: 40, ours: true, sourceName: 'Verzonnen Wissel' })
      await db.insert(matchReportedAssists).values({ assists: 1, matchId, playerId: player.id })
    }
    if (way === 'sent-off') {
      await db.insert(matchCards).values({ appearanceId: forward.id, kind: 'rood', matchId, minute: 70, ours: true })
    }
    if (way === 'substituted' || way === 'came-on') {
      const [other] = await db
        .insert(matchAppearances)
        .values({
          matchId,
          ours: true,
          place: 2,
          shirtNumber: 14,
          sourceName: 'Verzonnen Wissel',
          starter: way === 'came-on',
        })
        .$returningId()

      if (other !== undefined) {
        await db.insert(matchSubstitutions).values({
          appearanceInId: way === 'substituted' ? other.id : forward.id,
          appearanceOutId: way === 'substituted' ? forward.id : other.id,
          matchId,
          minute: 60,
          ours: true,
        })
      }
    }
    // Last, so the starter the forward came on for is one of the eleven.
    await fillLineUp(db, matchId)
  }
}

/**
 * The pages of the made-up players (#1079): the page of a player of ours, an old address of
 * his, and the address of a person in no squad of ours, which is "niet gevonden".
 */
export const playerPages = {
  defender: '/spelers/verzonnen-verdediger',
  forward: '/spelers/verzonnen-aanvaller',
  goalkeeper: '/spelers/verzonnen-doelman',
  old: '/spelers/proef-keeper',
  opponent: '/spelers/test-zonder-selectie',
  player: '/spelers/proef-de-keeper',
}

/**
 * The numbers of two of the made-up persons, for the page that merges two persons (issue 977):
 * one with a Wikipedia article and one without, who both have a row in 2003/04.
 */
export async function mergePair() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the persons only read a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)

  try {
    const idOf = async (name: string) => {
      const [row] = await db.select({ id: persons.id }).from(persons).where(eq(persons.name, name))

      if (row === undefined) {
        throw new Error(`There is no made-up person ${name} in the database. Did the global setup run?`)
      }

      return row.id
    }

    return { other: await idOf('Verzonnen Spits'), person: await idOf('Bedachte Back') }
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
