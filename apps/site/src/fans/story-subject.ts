import type { Database } from '@fansite/db/client'

import { withSeasonNames } from '@fansite/db/club-name-periods'
import { clubs, type Match, matches, persons, players } from '@fansite/db/schema'
import { publicSlug, tookPart } from '@fansite/db/took-part'
import { capitaliseName } from '@fansite/shared/player-name'
import { and, desc, eq, inArray } from 'drizzle-orm'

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
  /** A player, with the number of the person, his name, his page and the form. */
  | { formPath: string; kind: 'player'; name: string; personId: number; publicPath: string }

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
 * newest row in `players`, as on his page.
 */
async function readPlayers(db: Database, ids: number[]) {
  const subjects = new Map<number, StorySubject>()

  if (ids.length === 0) {
    return subjects
  }

  const found = await db
    .select({ id: persons.id, name: persons.name, slug: publicSlug() })
    .from(persons)
    .where(inArray(persons.id, ids))
  const rows = await db
    .select({ name: players.sourceName, personId: players.personId })
    .from(players)
    .where(and(inArray(players.personId, ids), tookPart()))
    .orderBy(desc(players.season), players.id)

  for (const { id, name, slug } of found) {
    subjects.set(id, {
      // Every person with a story had a page, so a slug.
      formPath: playerStoryPath(slug ?? ''),
      kind: 'player',
      name: capitaliseName(name || (rows.find((row) => row.personId === id)?.name ?? '')),
      personId: id,
      publicPath: playerAddress(slug ?? ''),
    })
  }

  return subjects
}

const unique = (ids: readonly (null | number)[]) => [...new Set(ids.filter((id) => id !== null))]
