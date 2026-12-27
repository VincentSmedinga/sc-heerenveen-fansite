// The cards of our players in matches without a report that counts, from the pages of the
// seasons on the Dutch Wikipedia (`match_unreported_cards`, #2729), for the figures of a season
// (#2730). A match with a report has its cards in `match_cards`, and only those count.

import { cardsCounted } from '@fansite/shared/match-report'
import { and, asc, eq, not } from 'drizzle-orm'

import type { Database } from './client.ts'

import { countsForPlayers } from './counted-reports.ts'
import { type Competition, matches, matchUnreportedCards, persons, type PlayerPosition, players } from './schema.ts'
import { shownPlayerName } from './shown-name.ts'
import { tookPart } from './took-part.ts'

/** The yellow and the red cards, as `cardsCounted` counts them in each match. */
export type CardTotals = { red: number; yellow: number }

/** A player of the season with his cards, named as the figures of the reports name him. */
export type UnreportedCardPlayer = CardTotals & {
  name: string
  personFamilyName: null | string
  personFamilyNamePrefix: null | string
  personGivenName: null | string
  personLine: null | PlayerPosition
  personSlug: null | string
  playerId: number
}

export type UnreportedSeasonCards = {
  players: UnreportedCardPlayer[]
  /** The cards of a name that is in no player of the season: they count for the team only. */
  unattributed: CardTotals
}

/**
 * The cards of the season in matches without a report that counts, in the competitions given
 * (all without them). Undefined when the season has no such card in any competition: then
 * nothing of its figures comes from the pages of the seasons.
 */
export async function readUnreportedCards(
  db: Database,
  season: string,
  competitions?: readonly Competition[],
): Promise<undefined | UnreportedSeasonCards> {
  const rows = await db
    .select({
      competition: matches.competition,
      kind: matchUnreportedCards.kind,
      matchId: matches.id,
      name: matchUnreportedCards.name,
      personId: matchUnreportedCards.personId,
    })
    .from(matchUnreportedCards)
    .innerJoin(matches, eq(matches.id, matchUnreportedCards.matchId))
    .where(
      and(
        eq(matches.season, season),
        eq(matches.status, 'played'),
        not(countsForPlayers()),
        eq(matchUnreportedCards.ours, true),
      ),
    )
    .orderBy(asc(matchUnreportedCards.id))

  if (rows.length === 0) {
    return undefined
  }

  const squad = await db
    .select({
      name: shownPlayerName(),
      personFamilyName: persons.familyName,
      personFamilyNamePrefix: persons.familyNamePrefix,
      personGivenName: persons.givenName,
      personId: persons.id,
      personLine: persons.line,
      personSlug: persons.slug,
      playerId: players.id,
    })
    .from(players)
    .innerJoin(persons, eq(players.personId, persons.id))
    // As on his card page (#2729): one who never took part in the season has none.
    .where(and(eq(players.season, season), tookPart()))
    .orderBy(asc(players.id))
  // Of two rows of one person in a season the first counts.
  const playerOf = new Map(squad.toReversed().map((player) => [player.personId, player]))
  // The kinds of one player in one match, so two yellow cards count as in a report.
  const inMatch = new Map<string, { kinds: (typeof rows)[number]['kind'][]; personId: null | number }>()

  for (const row of rows) {
    if (competitions !== undefined && !competitions.includes(row.competition)) {
      continue
    }

    const key = `${row.matchId}|${row.personId ?? row.name}`
    const found = inMatch.get(key) ?? { kinds: [], personId: row.personId }

    found.kinds.push(row.kind)
    inMatch.set(key, found)
  }

  const byPlayer = new Map<number, UnreportedCardPlayer>()
  const unattributed = { red: 0, yellow: 0 }

  for (const { kinds, personId } of inMatch.values()) {
    const player = personId === null ? undefined : playerOf.get(personId)
    const { red, yellow } = cardsCounted(kinds)
    let target: CardTotals = unattributed

    if (player !== undefined) {
      const { personId: id, ...rest } = player
      const found = byPlayer.get(id) ?? { ...rest, red: 0, yellow: 0 }

      byPlayer.set(id, found)
      target = found
    }

    target.red += red
    target.yellow += yellow
  }

  return { players: [...byPlayer.values()], unattributed }
}
