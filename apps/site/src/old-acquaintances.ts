// The card "Oude bekenden" of the Voorbeschouwing (#2586): who in the squad of the opponent
// was with us before. The names and the seasons are those of the page of the player
// (`playerPageOf`), and the goals are those of that page too (`completeGoalsOf`).
import type { listOldAcquaintanceRows } from '@fansite/db/old-acquaintances'
import type { PlayerListItem } from '@fansite/design-system'

import { listOldAcquaintanceRows as readRows } from '@fansite/db/old-acquaintances'
import { seasonOf } from '@fansite/db/season'

import { cacheForKey } from './cache'
import { getDatabase } from './database'
import { playerAddress } from './player-address'
import { compareByName, nameOrderOf } from './player-name'
import { playerPageOf } from './player-page'
import { completeGoalsOf, loadPlayerSeasonFacts } from './player-seasons'
import { yearsOf } from './players-overview'

/** A squad of a club that was read longer ago than this is too old to show. */
const trustedDays = 28

export type OldAcquaintances = {
  /** The article of the club the squad was read from, and when, for the credit. */
  article: { readAt: Date; title: string }
  players: PlayerListItem[]
  /** Every season the card names, for the credit. */
  seasons: string[]
}

type Row = Awaited<ReturnType<typeof listOldAcquaintanceRows>>[number]

/**
 * The card from the rows of `listOldAcquaintanceRows`: who was with us last stands first, and
 * with the same last season by surname. `goalsOf` gives the goals of a person for us, or
 * undefined when we may miss one. Nothing without a player, or with a squad that is too old.
 */
export function oldAcquaintancesOf(
  rows: readonly Row[],
  goalsOf: (personId: number) => number | undefined,
  now: Date,
): OldAcquaintances | undefined {
  const article = rows[0]?.clubPage
  const readAt = new Date(Math.max(...rows.map((row) => row.readAt.getTime())))

  if (!article || now.getTime() - readAt.getTime() > trustedDays * 24 * 60 * 60 * 1000) {
    return undefined
  }

  const byPerson = new Map<number, Row[]>()

  for (const row of rows) {
    byPerson.set(row.person.id, [...(byPerson.get(row.person.id) ?? []), row])
  }

  const found = [...byPerson.values()].map((own) => {
    const person = own[0]!.person
    const page = playerPageOf(person, own, undefined, now)
    const goals = goalsOf(person.id)
    const years = yearsOf(page.seasons, '')

    return {
      item: {
        facts: goals ? `${years} · ${goals} ${goals === 1 ? 'doelpunt' : 'doelpunten'}` : years,
        href: person.slug === null ? undefined : playerAddress(person.slug),
        key: String(person.id),
        rest: page.nameParts.givenName,
        surname: page.nameParts.surname,
      },
      last: page.seasons.at(-1) ?? '',
      order: nameOrderOf(
        {
          personFamilyName: person.familyName,
          personFamilyNamePrefix: person.familyNamePrefix,
          personGivenName: person.givenName,
        },
        page.name,
      ),
      seasons: page.seasons,
    }
  })

  return {
    article: { readAt, title: article },
    players: found
      .toSorted((a, b) => b.last.localeCompare(a.last) || compareByName(a.order, b.order))
      .map(({ item }) => item),
    seasons: [...new Set(found.flatMap(({ seasons }) => seasons))],
  }
}

/** The rows of a club, kept for a few minutes: who is in our squad can change. */
const keptRows = cacheForKey(5 * 60 * 1000, async (clubSlug) =>
  readRows(getDatabase().db, clubSlug, seasonOf(new Date())),
)

/** The card "Oude bekenden" of a match against a club, or undefined when there is none. */
export async function getOldAcquaintances(clubSlug: string, now = new Date()): Promise<OldAcquaintances | undefined> {
  const rows = await keptRows(clubSlug)
  const goals = new Map(
    await Promise.all(
      [...new Set(rows.map((row) => row.person.id))].map(
        async (personId) => [personId, completeGoalsOf(await loadPlayerSeasonFacts(personId))] as const,
      ),
    ),
  )

  return oldAcquaintancesOf(rows, (personId) => goals.get(personId), now)
}
