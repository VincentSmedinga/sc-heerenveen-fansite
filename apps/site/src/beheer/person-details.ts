// What tells a person apart from a namesake (#2397): the birth date, the clubs he played for
// against us with the seasons, and his seasons at sc Heerenveen. A person with none of these
// has the matches he stands in. Every screen on which an editor chooses a person shows this.
import type { Database } from '@fansite/db/client'

import { describeEntryKickoff } from '@fansite/db/match-edits'
import { isOpponentScorer } from '@fansite/db/opponent-choices'
import { clubs, matchAppearances, matches, matchGoals, type Person, persons, players } from '@fansite/db/schema'
import { and, asc, eq, inArray } from 'drizzle-orm'

/** The most matches that stand in for what we do not know. */
const mostMatches = 5

export type PersonDetails = {
  birthDate: null | string
  /** The clubs he played for against us, by name, each with its seasons. */
  clubs: { name: string; seasons: string[] }[]
  /** His matches, in words, when nothing else is known: the first few. */
  matches: string[]
  /** How many matches there are besides those in `matches`. */
  moreMatches: number
  /** His seasons at sc Heerenveen. */
  seasons: string[]
}

/** The birth date in words, as exact as we know it, or null for none. */
export function birthDateInWords({
  birthDate,
  birthDatePrecision,
}: Pick<Person, 'birthDate' | 'birthDatePrecision'>): null | string {
  if (birthDate === null) {
    return null
  }

  const options: Intl.DateTimeFormatOptions =
    birthDatePrecision === 'year'
      ? { year: 'numeric' }
      : birthDatePrecision === 'month'
        ? { month: 'long', year: 'numeric' }
        : { day: 'numeric', month: 'long', year: 'numeric' }

  return new Intl.DateTimeFormat('nl-NL', { ...options, timeZone: 'UTC' }).format(new Date(`${birthDate}T00:00:00Z`))
}

/** The clubs against us with their seasons: "Ajax (2001/02, 2002/03), PSV (2004/05)". */
export function clubsInWords(found: PersonDetails['clubs']): string {
  return found.map(({ name, seasons }) => `${name} (${seasons.join(', ')})`).join(', ')
}

/** The details of a person in sentences, or that nothing is known. */
export function describeDetails(details: PersonDetails): string {
  const parts = detailParts(details)

  return parts.length === 0
    ? 'Verder weten we niets van dit profiel.'
    : // "sc Heerenveen" keeps its small letter at the start of a sentence.
      parts.map((part) => `${part.startsWith('sc ') ? part : part[0]!.toUpperCase() + part.slice(1)}.`).join(' ')
}

/**
 * The details of a person as parts of a line, without capitals or full stops. The seasons at
 * sc Heerenveen are left out with `withoutSeasons`, for a line that names them already.
 */
export function detailParts(details: PersonDetails, { withoutSeasons = false } = {}): string[] {
  const inMatches = matchesInWords(details)

  return [
    details.birthDate === null ? undefined : `geboren ${details.birthDate}`,
    details.clubs.length === 0 ? undefined : `tegen ons voor ${clubsInWords(details.clubs)}`,
    withoutSeasons || details.seasons.length === 0 ? undefined : `bij sc Heerenveen in ${details.seasons.join(', ')}`,
    inMatches === '' ? undefined : `in de wedstrijden ${inMatches}`,
  ].filter((part) => part !== undefined)
}

/** The rows by a key, in the order in which each key comes first. */
export function groupBy<Row, Key>(rows: readonly Row[], keyOf: (row: Row) => Key): Map<Key, Row[]> {
  const groups = new Map<Key, Row[]>()

  for (const row of rows) {
    const key = keyOf(row)
    const group = groups.get(key)

    if (group === undefined) {
      groups.set(key, [row])
    } else {
      group.push(row)
    }
  }

  return groups
}

/** The matches that stand in for what we do not know, or nothing. */
export function matchesInWords({ matches: listed, moreMatches }: PersonDetails): string {
  return [...listed, ...(moreMatches === 0 ? [] : [`en nog ${moreMatches}`])].join('; ')
}

/** The names to choose between, with the number of the profile where two have the same name. */
export function profileLabels(profiles: readonly { id: number; name: string }[]): string[] {
  const times = groupBy(profiles, ({ name }) => name)

  return profiles.map(({ id, name }) => (times.get(name)!.length > 1 ? `${name} (profiel ${id})` : name))
}

/** The details of each of these persons, read in a fixed number of queries. */
export async function readPersonDetails(
  db: Pick<Database, 'select' | 'selectDistinct'>,
  ids: readonly number[],
): Promise<Map<number, PersonDetails>> {
  if (ids.length === 0) {
    return new Map()
  }

  const wanted = [...ids]
  const match = {
    awayOrHome: matches.home,
    club: clubs.name,
    dateText: matches.dateText,
    kickoffAt: matches.kickoffAt,
    matchDate: matches.matchDate,
    matchId: matches.id,
    season: matches.season,
  }
  const [born, appearances, goals, squads] = await Promise.all([
    db
      .select({ birthDate: persons.birthDate, birthDatePrecision: persons.birthDatePrecision, id: persons.id })
      .from(persons)
      .where(inArray(persons.id, wanted)),
    db
      .select({ ...match, ours: matchAppearances.ours, personId: matchAppearances.personId })
      .from(matchAppearances)
      .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(inArray(matchAppearances.personId, wanted)),
    db
      .select({ ...match, opponentScorer: isOpponentScorer()!.mapWith(Boolean), personId: matchGoals.personId })
      .from(matchGoals)
      .innerJoin(matches, eq(matches.id, matchGoals.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(and(inArray(matchGoals.personId, wanted))),
    db
      .selectDistinct({ personId: players.personId, season: players.season })
      .from(players)
      .where(inArray(players.personId, wanted))
      .orderBy(asc(players.season)),
  ])
  const rows = [
    ...appearances.map(({ ours, ...row }) => ({ ...row, againstUs: !ours })),
    ...goals.map(({ opponentScorer, ...row }) => ({ ...row, againstUs: opponentScorer })),
  ]
  const byPerson = groupBy(rows, (row) => row.personId)

  return new Map(
    born.map((person) => {
      const mine = byPerson.get(person.id) ?? []
      const against = groupBy(
        mine.filter((row) => row.againstUs),
        (row) => row.club,
      )
      const seasons = squads.filter((row) => row.personId === person.id).map((row) => row.season)
      const birthDate = birthDateInWords(person)
      const inMatches =
        birthDate === null && against.size === 0 && seasons.length === 0
          ? [...new Map(mine.map((row) => [row.matchId, row])).values()].toSorted(
              (a, b) => a.matchDate.localeCompare(b.matchDate) || a.matchId - b.matchId,
            )
          : []

      return [
        person.id,
        {
          birthDate,
          clubs: [...against]
            .map(([name, found]) => ({ name, seasons: [...new Set(found.map((row) => row.season))].toSorted() }))
            .toSorted((a, b) => a.name.localeCompare(b.name, 'nl')),
          matches: inMatches
            .slice(0, mostMatches)
            .map(
              (row) =>
                `${row.awayOrHome ? `sc Heerenveen - ${row.club}` : `${row.club} - sc Heerenveen`} (${describeEntryKickoff(row)})`,
            ),
          moreMatches: Math.max(0, inMatches.length - mostMatches),
          seasons,
        },
      ]
    }),
  )
}
