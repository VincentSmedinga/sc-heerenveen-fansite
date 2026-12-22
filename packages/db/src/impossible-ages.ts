// An age at which nobody plays (#2396): the rules of the import that link on name make no such
// link, and Beheer lists the links that already are so.
import { and, eq, isNotNull, sql } from 'drizzle-orm'

import type { Database } from './client.ts'

import { choiceKey, findChosenRows, findChosenScorerGoals, readOpponentChoices } from './opponent-choices.ts'
import { type BirthDatePrecision, matchAppearances, matches, matchGoals, persons, players } from './schema.ts'

/** The ages in years between which someone can play, both included. */
export const youngestAge = 15
export const oldestAge = 40

/** A birth date as `persons` keeps it: the first day of the year or month when that is all. */
export type Born = { birthDate: null | string; birthDatePrecision: BirthDatePrecision | null }

/** A link to a person at an age that cannot be: in a line-up, or on a goal. */
export type ImpossibleAge = {
  /** In years, on the day of the match: the most favourable when the birth date is inexact. */
  age: number
  birthDate: string
  birthDatePrecision: BirthDatePrecision | null
  home: boolean
  matchDate: string
  matchId: number
  name: string
  opponent: string
  personId: number
  /**
   * Where the editor puts it right: for a player of the opponent the row of the line-up, or
   * the goal of a scorer in no line-up; for one of ours the player in that season, or `null`
   * when the season has no player for the person.
   */
  target: { goalId: number; side: 'goal' } | { playerId: null | number; side: 'ours' } | { rowId: number; side: 'row' }
}

/**
 * The age on a day when it cannot be, and `undefined` when it can or the birth date is not
 * known. With only a year or a month of birth, the day that is most favourable counts.
 */
export function impossibleAge({ birthDate, birthDatePrecision }: Born, day: string): number | undefined {
  if (birthDate === null) {
    return undefined
  }

  const last =
    birthDatePrecision === 'year'
      ? `${birthDate.slice(0, 4)}-12-31`
      : birthDatePrecision === 'month'
        ? `${birthDate.slice(0, 7)}-31`
        : birthDate
  const oldest = yearsBetween(birthDate, day)
  const youngest = yearsBetween(last, day)

  if (oldest < youngestAge) {
    return oldest
  }

  return youngest > oldestAge ? youngest : undefined
}

/**
 * The line-ups and goals, of both sides, whose person has an age that cannot be on the day of
 * the match, one for each person and match, the newest match first. A link that an editor
 * chose is not in it (#2356, #2392). Only reads.
 */
export async function listImpossibleAges(db: Pick<Database, 'select'>): Promise<ImpossibleAge[]> {
  const columns = {
    birthDate: persons.birthDate,
    birthDatePrecision: persons.birthDatePrecision,
    clubId: matches.clubId,
    home: matches.home,
    matchDate: matches.matchDate,
    matchId: matches.id,
    name: persons.name,
    opponent: matches.opponent,
    personId: persons.id,
    season: matches.season,
  }
  // Only a first guess, which lets every impossible age through: `impossibleAge` decides.
  const outside = sql`timestampdiff(year, ${persons.birthDate}, ${matches.matchDate}) not between ${youngestAge} and ${oldestAge}`

  const appearances = await db
    .select({
      ...columns,
      id: matchAppearances.id,
      ours: matchAppearances.ours,
      playerId: matchAppearances.playerId,
      sourceName: matchAppearances.sourceName,
    })
    .from(matchAppearances)
    .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
    .leftJoin(players, eq(players.id, matchAppearances.playerId))
    .innerJoin(persons, eq(persons.id, sql`coalesce(${matchAppearances.personId}, ${players.personId})`))
    .where(and(isNotNull(persons.birthDate), outside))
  const goals = await db
    .select({
      ...columns,
      appearanceId: matchGoals.appearanceId,
      id: matchGoals.id,
      ours: matchGoals.ours,
      ownGoal: matchGoals.ownGoal,
      playerId: matchGoals.playerId,
      sourceName: matchGoals.sourceName,
    })
    .from(matchGoals)
    .innerJoin(matches, eq(matches.id, matchGoals.matchId))
    .leftJoin(players, eq(players.id, matchGoals.playerId))
    .innerJoin(persons, eq(persons.id, sql`coalesce(${matchGoals.personId}, ${players.personId})`))
    .where(and(isNotNull(persons.birthDate), outside))

  const choices = await readOpponentChoices(db)
  const chosenRows = new Map((await findChosenRows(db, choices)).map((row) => [row.id, row.choice.personId]))
  const chosenGoals = new Set<number>()
  const chosenByGoal = new Set<number>()

  for (const goal of await findChosenScorerGoals(db)) {
    chosenGoals.add(goal.id)

    if (goal.appearanceId !== null) {
      chosenByGoal.add(goal.appearanceId)
    }
  }

  // Our players by season and person, for a row or goal that names only the person.
  const ourPlayers = new Map<string, number>()

  for (const player of await db
    .select({ id: players.id, personId: players.personId, season: players.season })
    .from(players)
    .where(isNotNull(players.personId))) {
    ourPlayers.set(`${player.season}|${player.personId}`, player.id)
  }

  const found = new Map<string, ImpossibleAge>()
  const add = (row: (typeof appearances)[number] | (typeof goals)[number], target: ImpossibleAge['target']) => {
    const age = impossibleAge(row, row.matchDate)
    const key = `${row.matchId}|${row.personId}`

    // A line-up goes before a goal, so the link leads to the row of the player.
    if (age === undefined || row.birthDate === null || found.has(key)) {
      return
    }

    found.set(key, {
      age,
      birthDate: row.birthDate,
      birthDatePrecision: row.birthDatePrecision,
      home: row.home,
      matchDate: row.matchDate,
      matchId: row.matchId,
      name: row.name || row.sourceName,
      opponent: row.opponent,
      personId: row.personId,
      target,
    })
  }
  const ourTarget = (row: { personId: number; playerId: null | number; season: string }): ImpossibleAge['target'] => ({
    playerId: row.playerId ?? ourPlayers.get(`${row.season}|${row.personId}`) ?? null,
    side: 'ours',
  })

  for (const row of appearances) {
    if (row.ours) {
      add(row, ourTarget(row))
      continue
    }

    const chosen = choices.has(choiceKey(row.clubId, row.sourceName)) && chosenRows.get(row.id) === row.personId

    if (!chosen && !chosenByGoal.has(row.id)) {
      add(row, { rowId: row.id, side: 'row' })
    }
  }
  for (const row of goals) {
    // The scorer of an own goal is of the other side than the goal counts for.
    if (row.ours !== row.ownGoal) {
      add(row, ourTarget(row))
    } else if (!chosenGoals.has(row.id) && (row.appearanceId === null || !chosenRows.has(row.appearanceId))) {
      add(row, row.appearanceId === null ? { goalId: row.id, side: 'goal' } : { rowId: row.appearanceId, side: 'row' })
    }
  }

  return [...found.values()].sort(
    (a, b) => b.matchDate.localeCompare(a.matchDate) || a.name.localeCompare(b.name, 'nl'),
  )
}

/** The whole years from one day (`2008-05-01`) to another. */
function yearsBetween(born: string, day: string): number {
  return Number(day.slice(0, 4)) - Number(born.slice(0, 4)) - (day.slice(5) < born.slice(5) ? 1 : 0)
}
