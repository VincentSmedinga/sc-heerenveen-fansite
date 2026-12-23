// All introductions of players by the round they were written in (#2502), for the page in the
// admin where the owner reads them. It only reads.
import type { Database } from '@fansite/db/client'

import { persons, personSlugs, players } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { publicSlug } from '@fansite/db/took-part'
import { capitaliseName } from '@fansite/shared/player-name'
import { desc, eq, inArray } from 'drizzle-orm'

import { playerIntroductions } from './player-introductions'

export type IntroductionRound = { introductions: ShownIntroduction[]; round: number }

/** A text with whose it is. */
export type ShownIntroduction = {
  /** Whether he is in the squad of the current season. */
  inSquadNow: boolean
  /** The address the file keeps the text under. */
  key: string
  name: string
  /** His address of now; undefined without a person at the address, or without a page. */
  slug: string | undefined
  text: string
}

/** A shown text with the name it is sorted on: family name, then given name. */
type SortedIntroduction = ShownIntroduction & { sortName: string }

const collator = new Intl.Collator('nl')

/**
 * The rounds, the newest first, and in a round the players by family name and then given name.
 * A text may stand under an old address of a player: it gets his name and the address he has
 * now. A text whose address no person has is there too, under that address. One query for all
 * of them.
 */
export async function readIntroductionRounds(
  db: Pick<Database, 'select'>,
  now: Date,
  introductions = playerIntroductions,
): Promise<IntroductionRound[]> {
  const keys = Object.keys(introductions)
  const rows =
    keys.length === 0
      ? []
      : await db
          .select({
            familyName: persons.familyName,
            givenName: persons.givenName,
            inSquad: players.inSquad,
            key: personSlugs.slug,
            name: persons.name,
            season: players.season,
            slug: publicSlug(),
            sourceName: players.sourceName,
          })
          .from(personSlugs)
          .innerJoin(persons, eq(persons.id, personSlugs.personId))
          .leftJoin(players, eq(players.personId, persons.id))
          .where(inArray(personSlugs.slug, keys))
          .orderBy(desc(players.season), desc(players.id))
  const current = seasonOf(now)
  const rounds = new Map<number, SortedIntroduction[]>()

  for (const [key, { round, text }] of Object.entries(introductions)) {
    // The first row is that of his newest season, whose name counts when the person has none.
    const found = rows.filter((row) => row.key === key)
    const person = found[0]
    // Written as on his page.
    const stored = person?.name || person?.sourceName
    const name = stored ? capitaliseName(stored) : key
    const list = rounds.get(round) ?? []

    list.push({
      inSquadNow: found.some((row) => row.season === current && row.inSquad === true),
      key,
      name,
      slug: person?.slug ?? undefined,
      sortName: `${person?.familyName || person?.givenName || name} ${person?.givenName ?? ''}`,
      text,
    })
    rounds.set(round, list)
  }

  return [...rounds]
    .sort(([a], [b]) => b - a)
    .map(([round, list]) => ({
      introductions: list.sort((a, b) => collator.compare(a.sortName, b.sortName)),
      round,
    }))
}
