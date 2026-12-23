// The names of sources that are linked to a profile and are no name or spelling of it yet
// (#2399): what the screen that links offers to keep, and the list under Kwaliteit. The rules
// for a valid spelling are those of `@fansite/db/person-spellings`.
import type { Database } from '@fansite/db/client'

import { isOpponentScorer } from '@fansite/db/opponent-choices'
import { readSpellings, refuseSpelling } from '@fansite/db/person-spellings'
import { clubs, matchAppearances, matches, matchGoals, persons } from '@fansite/db/schema'
import { nameKey } from '@fansite/shared/player-name'
import { eq, isNotNull } from 'drizzle-orm'

import { ourClub } from '#src/match-page'

import { groupBy, type PersonDetails, readPersonDetails } from './person-details'

/** A name of a source that is linked to a profile, and no name or spelling of it. */
export type SpellingCandidate = {
  /** The clubs whose players or goals have the name, by name. */
  clubs: string[]
  details: PersonDetails
  /** The name as a source has it. */
  name: string
  others: boolean
  personId: number
  /** The name of the profile, with its number when another profile has the same name. */
  personLabel: string
  personName: string
}

/** A spelling that the screen that links offers to keep for a profile. */
export type SpellingOffer = {
  /** Whether another profile goes by the name too, so the import links neither. */
  others: boolean
  personId: number
}

type Db = Pick<Database, 'select' | 'selectDistinct'>

/**
 * Every combination of a name of a source and a profile it is linked to that is no name or
 * spelling of that profile yet, once, over all line-ups and goals. By the name of the profile.
 * In a fixed number of queries.
 */
export async function readSpellingCandidates(db: Db): Promise<SpellingCandidate[]> {
  const [known, appearances, goals] = await Promise.all([
    readNames(db),
    db
      .selectDistinct({
        club: clubs.name,
        name: matchAppearances.sourceName,
        ours: matchAppearances.ours,
        personId: matchAppearances.personId,
      })
      .from(matchAppearances)
      .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(isNotNull(matchAppearances.personId)),
    db
      .selectDistinct({
        club: clubs.name,
        name: matchGoals.sourceName,
        opponent: isOpponentScorer()!.mapWith(Boolean),
        personId: matchGoals.personId,
      })
      .from(matchGoals)
      .innerJoin(matches, eq(matches.id, matchGoals.matchId))
      .innerJoin(clubs, eq(clubs.id, matches.clubId))
      .where(isNotNull(matchGoals.personId)),
  ])
  const rows = [
    ...appearances.map((row) => ({ ...row, club: row.ours ? ourClub : row.club })),
    ...goals.map((row) => ({ ...row, club: row.opponent ? row.club : ourClub })),
  ]
  const groups = [...groupBy(rows, (row) => `${row.personId}|${nameKey(row.name)}`).values()].flatMap((group) => {
    // The same spelling for each load, whichever row comes first.
    const name = group.map((row) => row.name).toSorted((a, b) => a.localeCompare(b, 'nl'))[0]!
    const personId = group[0]!.personId!
    const personName = known.names.get(personId)
    const offer = personName === undefined ? undefined : known.offer(name, personId, personName)

    return offer === undefined
      ? []
      : [
          {
            ...offer,
            clubs: [...new Set(group.map((row) => row.club))].toSorted(byText),
            name,
            personLabel: known.label(personId, personName!),
            personName: personName!,
          },
        ]
  })
  const details = await readPersonDetails(db, [...new Set(groups.map((group) => group.personId))])

  return groups
    .map((group) => ({ ...group, details: details.get(group.personId)! }))
    .toSorted((a, b) => byText(a.personName, b.personName) || a.personId - b.personId || byText(a.name, b.name))
}

/** The persons for whom the screen that links offers to keep this name of a source. */
export async function readSpellingOffers(
  db: Pick<Database, 'select'>,
  name: string,
  found: readonly { id: number; name: string }[],
): Promise<SpellingOffer[]> {
  const known = await readNames(db)

  return found.flatMap((person) => known.offer(name, person.id, person.name) ?? [])
}

function byText(a: string, b: string) {
  return a.localeCompare(b, 'nl')
}

/** Who goes by each name and spelling in use, and whether a name can be kept for a person. */
async function readNames(db: Pick<Database, 'select'>) {
  const [spellings, named] = await Promise.all([
    readSpellings(db),
    db.select({ id: persons.id, name: persons.name }).from(persons).where(isNotNull(persons.name)),
  ])
  const byName = groupBy(named, (person) => nameKey(person.name ?? ''))

  return {
    /** The name of a person, with the number where another has the same. */
    label: (id: number, name: string) => (byName.get(nameKey(name))!.length > 1 ? `${name} (profiel ${id})` : name),
    names: new Map(named.map((person) => [person.id, person.name ?? ''])),
    /** Nothing when the name cannot be kept, or the person has it already. */
    offer(name: string, personId: number, personName: string): SpellingOffer | undefined {
      const key = nameKey(name)
      const spelled = spellings.current.get(key)

      if (spelled?.has(personId) === true || refuseSpelling(name.trim().replace(/\s+/gu, ' '), personName) !== null) {
        return undefined
      }

      const fits = [...(byName.get(key) ?? []).map((person) => person.id), ...(spelled ?? [])]

      return { others: fits.some((id) => id !== personId), personId }
    },
  }
}
