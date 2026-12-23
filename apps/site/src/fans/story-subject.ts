import type { Database } from '@fansite/db/client'

import { withSeasonNames } from '@fansite/db/club-name-periods'
import { clubs, type Match, matches, persons, players } from '@fansite/db/schema'
import { tookPart } from '@fansite/db/took-part'
import { capitaliseName, isNamePrefix } from '@fansite/shared/player-name'
import { and, desc, eq, inArray, type SQL } from 'drizzle-orm'

import { playerAddress } from '../player-address'
import { seasonSlug } from '../seasons'
import { playerStoryPath, storyPath } from './stories-form'

// What a story of a fan is about (Fan ’e tribune): a match (#2230) or a player of ours (#2233),
// with the addresses of its public page and of the form.

/**
 * What a story is about, as the database keeps it: the number of the match or of the person.
 */
export type StoryAbout = { matchId: number; personId?: never } | { matchId?: never; personId: number }

export type StorySubject =
  /** A match, with the address of its page and of the form. */
  | { formPath: string; kind: 'match'; match: Match; publicPath: string }
  /**
   * A player, with the number of the person, his name, the form and his page, which is absent
   * when `/spelers/<name>` does not exist (issue 2420).
   */
  | { formPath: string; kind: 'player'; name: string; personId: number; publicPath: string | undefined }

/**
 * What the stories of the rows are about, one for each row, in the same order. A row has the
 * number of a match or of a person, never both.
 */
export async function readStorySubjects(
  db: Database,
  rows: readonly { matchId: null | number; personId: null | number }[],
): Promise<StorySubject[]> {
  const [matchSubjects, playerSubjects] = await Promise.all([
    readMatches(db, unique(rows.map((row) => row.matchId))),
    readPlayers(db, unique(rows.map((row) => row.personId))),
  ])

  return rows.map(({ matchId, personId }) => {
    const subject = matchId === null ? playerSubjects.get(personId ?? 0) : matchSubjects.get(matchId)

    if (subject === undefined) {
      // The foreign keys and the check of the table keep this from happening.
      throw new Error(`A story has no match and no person (${matchId}, ${personId})`)
    }

    return subject
  })
}

/** The matches by their number, with the name of the opponent as it was in that season. */
async function readMatches(db: Database, ids: number[]) {
  const subjects = new Map<number, StorySubject>()

  if (ids.length === 0) {
    return subjects
  }

  const rows = await db
    .select({ clubSlug: clubs.slug, match: matches })
    .from(matches)
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .where(inArray(matches.id, ids))
  // The name of the opponent as it was in that season, like the page of the match.
  const named = await withSeasonNames(
    db,
    rows.map((row) => ({ ...row.match, clubSlug: row.clubSlug })),
  )

  rows.forEach(({ clubSlug, match }, index) => {
    const slug = `${match.matchDate}-${clubSlug}`

    subjects.set(match.id, {
      formPath: storyPath(seasonSlug(match.season), slug),
      kind: 'match',
      match: { ...match, opponent: named[index]?.opponent ?? match.opponent },
      publicPath: `/wedstrijden/${seasonSlug(match.season)}/${slug}`,
    })
  })

  return subjects
}

/**
 * The persons by their number. The name is that of the person, or without one that of his
 * newest row in `players`, as on his page. A person without a page has a name too: of a season
 * he did not take part in, of the parts of his name, or else of his slug.
 */
async function readPlayers(db: Database, ids: number[]) {
  const subjects = new Map<number, StorySubject>()

  if (ids.length === 0) {
    return subjects
  }

  const found = await db.select().from(persons).where(inArray(persons.id, ids))
  const readRows = (only?: SQL) =>
    db
      .select({ name: players.sourceName, personId: players.personId })
      .from(players)
      .where(and(inArray(players.personId, ids), only))
      .orderBy(desc(players.season), players.id)
  // A player has a page when he took part in a season, see `findPlayerBySlug`.
  const [taken, all] = await Promise.all([readRows(tookPart()), readRows()])

  for (const person of found) {
    const { id } = person
    const own = taken.find((row) => row.personId === id)
    // Every person with a story had a page, and a slug stays.
    const slug = person.slug ?? ''

    subjects.set(id, {
      formPath: playerStoryPath(slug),
      kind: 'player',
      name: capitaliseName(
        person.name || (own ?? all.find((row) => row.personId === id))?.name || nameWithoutRow(person),
      ),
      personId: id,
      publicPath: own === undefined ? undefined : playerAddress(slug),
    })
  }

  return subjects
}

/** The parts of the name of a person, or else the words of his slug. */
const nameWithoutRow = (person: typeof persons.$inferSelect) =>
  [person.givenName, person.familyNamePrefix, person.familyName].filter(Boolean).join(' ') ||
  (person.slug ?? '')
    .replace(/-\d+$/, '')
    .split('-')
    .map((word) => (isNamePrefix(word) ? word : capitaliseName(word)))
    .join(' ')

const unique = (ids: readonly (null | number)[]) => [...new Set(ids.filter((id) => id !== null))]
