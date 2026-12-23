import type { Database } from '@fansite/db/client'
import type { ReportedPlayerName } from '@fansite/db/match-reports'
import type { MatchPlayerName } from '@fansite/design-system'

import { persons, players } from '@fansite/db/schema'
import { shownSearchTerm } from '@fansite/db/shown-name'
import { publicSlug } from '@fansite/db/took-part'
import { eq, inArray } from 'drizzle-orm'

import { nameOfPlayer } from '#src/report-view'

/**
 * The parts of the names of some players, by the id of their row in `players`, as `PlayerName`
 * shows them: the surname in the stronger weight, with the page of the player where he has one.
 * A player of whom we know no parts is one name in the normal weight: nothing is guessed. The
 * other persons with the same surname are not looked up, so no initial tells two of them apart:
 * a page that needs it takes the names of a report (`ReportedPlayerName`).
 */
export async function readPlayerNames(
  db: Pick<Database, 'select'>,
  names: ReadonlyMap<number, string>,
): Promise<ReadonlyMap<number, MatchPlayerName>> {
  if (names.size === 0) {
    return new Map()
  }

  const rows = await db
    .select({
      familyName: persons.familyName,
      familyNamePrefix: persons.familyNamePrefix,
      givenName: persons.givenName,
      id: players.id,
      searchTerm: shownSearchTerm(),
      slug: publicSlug(),
    })
    .from(players)
    .leftJoin(persons, eq(persons.id, players.personId))
    .where(inArray(players.id, [...names.keys()]))
  const known = new Map<number, ReportedPlayerName>(
    rows.map((row) => [
      row.id,
      {
        familyName: row.familyName,
        familyNamePrefix: row.familyNamePrefix,
        givenName: row.givenName,
        namesakes: [],
        searchTerm: row.searchTerm,
        seasons: [],
        slug: row.slug,
      },
    ]),
  )

  return new Map([...names].map(([id, name]) => [id, nameOfPlayer(name, known.get(id))]))
}
