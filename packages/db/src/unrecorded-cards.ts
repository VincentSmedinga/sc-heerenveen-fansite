// The cards of our players in matches without a record that counts, from the pages of the
// seasons on the Dutch Wikipedia (`match_unrecorded_cards`, #2729), for the figures of a season
// (#2730). A match with a record has its cards in `match_cards`, and only those count.

import { cardsCounted } from '@fansite/shared/match-record'
import { and, asc, eq, not } from 'drizzle-orm'

import type { Database } from './client.ts'

import { countsForPlayers } from './counted-records.ts'
import {
  type Competition,
  matchAppearances,
  matchCards,
  matches,
  matchUnrecordedCards,
  persons,
  type PlayerPosition,
  players,
} from './schema.ts'
import { shownPlayerName } from './shown-name.ts'
import { tookPart } from './took-part.ts'

/** The yellow and the red cards, as `cardsCounted` counts them in each match. */
export type CardTotals = { red: number; yellow: number }

/** A player of the season with his cards, named as the figures of the records name him. */
export type UnrecordedCardPlayer = CardTotals & {
  name: string
  personFamilyName: null | string
  personFamilyNamePrefix: null | string
  personGivenName: null | string
  personLine: null | PlayerPosition
  personSlug: null | string
  playerId: number
}

export type UnrecordedSeasonCards = {
  /** Set when no card comes from the pages of the seasons: all are of incomplete records. */
  fromRecordsOnly?: true
  players: UnrecordedCardPlayer[]
  /** The cards of a name that is in no player of the season: they count for the team only. */
  unattributed: CardTotals
}

/**
 * The cards of the season in matches without a record that counts, in the competitions given
 * (all without them). Undefined when the season has no such card in any competition: then
 * nothing of its figures comes from the pages of the seasons.
 *
 * With `incompleteRecords` the cards of a record that does not count, one without exactly our
 * eleven, are added (#2834). A card that both the record and the page have counts once, also
 * when one of the two does not say whose it is: a match has as many cards as the larger of the
 * two has, of each colour. A player has the larger number of his, and the rest is of no player.
 * The exception: when the record and the page name two different players of ours for one card,
 * both get it.
 */
export async function readUnrecordedCards(
  db: Database,
  season: string,
  competitions?: readonly Competition[],
  { incompleteRecords = false }: { incompleteRecords?: boolean } = {},
): Promise<undefined | UnrecordedSeasonCards> {
  const rows = await db
    .select({
      competition: matches.competition,
      kind: matchUnrecordedCards.kind,
      matchId: matches.id,
      name: matchUnrecordedCards.name,
      personId: matchUnrecordedCards.personId,
    })
    .from(matchUnrecordedCards)
    .innerJoin(matches, eq(matches.id, matchUnrecordedCards.matchId))
    .where(
      and(
        eq(matches.season, season),
        eq(matches.status, 'played'),
        not(countsForPlayers()),
        eq(matchUnrecordedCards.ours, true),
      ),
    )
    .orderBy(asc(matchUnrecordedCards.id))
  const recordRows = incompleteRecords
    ? await db
        .select({
          appearanceId: matchAppearances.id,
          competition: matches.competition,
          kind: matchCards.kind,
          matchId: matches.id,
          personId: players.personId,
        })
        .from(matchCards)
        .innerJoin(matchAppearances, eq(matchAppearances.id, matchCards.appearanceId))
        .innerJoin(matches, eq(matches.id, matchCards.matchId))
        .leftJoin(players, eq(players.id, matchAppearances.playerId))
        .where(
          and(
            eq(matches.season, season),
            eq(matches.status, 'played'),
            not(countsForPlayers()),
            eq(matchAppearances.ours, true),
          ),
        )
        .orderBy(asc(matchCards.id))
    : []

  if (rows.length === 0 && recordRows.length === 0) {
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
  type Kind = (typeof rows)[number]['kind']
  // The kinds of one player in one match, of each source, so two yellow cards count as in a
  // record.
  type Sources = { page: Kind[]; personId: null | number; record: Kind[] }
  const inMatches = new Map<number, Map<string, Sources>>()
  const add = (source: 'page' | 'record', row: (typeof rows)[number]) => {
    if (competitions !== undefined && !competitions.includes(row.competition)) {
      return
    }

    const inMatch = inMatches.get(row.matchId) ?? new Map<string, Sources>()
    const key = String(row.personId ?? row.name)
    const found = inMatch.get(key) ?? { page: [], personId: row.personId, record: [] }

    found[source].push(row.kind)
    inMatch.set(key, found)
    inMatches.set(row.matchId, inMatch)
  }

  rows.forEach((row) => add('page', row))
  // A record names no card: a player without a person is told by the line-up.
  recordRows.forEach(({ appearanceId, ...row }) => add('record', { ...row, name: `appearance ${appearanceId}` }))

  const byPlayer = new Map<number, UnrecordedCardPlayer>()
  const unattributed = { red: 0, yellow: 0 }

  for (const inMatch of inMatches.values()) {
    // The cards of the match by each source, and those that go to a player.
    const onPage = { red: 0, yellow: 0 }
    const inRecord = { red: 0, yellow: 0 }
    const attributed = { red: 0, yellow: 0 }

    for (const { page, personId, record } of inMatch.values()) {
      const player = personId === null ? undefined : playerOf.get(personId)
      const ofPage = cardsCounted(page)
      const ofRecord = cardsCounted(record)

      addCards(onPage, ofPage)
      addCards(inRecord, ofRecord)

      if (player !== undefined) {
        const { personId: id, ...rest } = player
        const found = byPlayer.get(id) ?? { ...rest, red: 0, yellow: 0 }
        const counted = {
          red: Math.max(ofPage.red, ofRecord.red),
          yellow: Math.max(ofPage.yellow, ofRecord.yellow),
        }

        byPlayer.set(id, found)
        addCards(found, counted)
        addCards(attributed, counted)
      }
    }

    addCards(unattributed, {
      red: Math.max(0, Math.max(onPage.red, inRecord.red) - attributed.red),
      yellow: Math.max(0, Math.max(onPage.yellow, inRecord.yellow) - attributed.yellow),
    })
  }

  return {
    ...(rows.length === 0 ? { fromRecordsOnly: true as const } : {}),
    players: [...byPlayer.values()],
    unattributed,
  }
}

function addCards(total: CardTotals, more: CardTotals) {
  total.red += more.red
  total.yellow += more.yellow
}
