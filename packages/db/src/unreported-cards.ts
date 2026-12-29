// The cards of our players in matches without a report that counts, from the pages of the
// seasons on the Dutch Wikipedia (`match_unreported_cards`, #2729), for the figures of a season
// (#2730). A match with a report has its cards in `match_cards`, and only those count.

import { cardsCounted } from '@fansite/shared/match-report'
import { and, asc, eq, not } from 'drizzle-orm'

import type { Database } from './client.ts'

import { countsForPlayers } from './counted-reports.ts'
import {
  type Competition,
  matchAppearances,
  matchCards,
  matches,
  matchUnreportedCards,
  persons,
  type PlayerPosition,
  players,
} from './schema.ts'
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
  /** Set when no card comes from the pages of the seasons: all are of incomplete reports. */
  fromReportsOnly?: true
  players: UnreportedCardPlayer[]
  /** The cards of a name that is in no player of the season: they count for the team only. */
  unattributed: CardTotals
}

/**
 * The cards of the season in matches without a report that counts, in the competitions given
 * (all without them). Undefined when the season has no such card in any competition: then
 * nothing of its figures comes from the pages of the seasons.
 *
 * With `incompleteReports` the cards of a report that does not count, one without exactly our
 * eleven, are added (#2834). A card that both the report and the page have counts once, also
 * when one of the two does not say whose it is: a match has as many cards as the larger of the
 * two has, of each colour. A player has the larger number of his, and the rest is of no player.
 * The exception: when the report and the page name two different players of ours for one card,
 * both get it.
 */
export async function readUnreportedCards(
  db: Database,
  season: string,
  competitions?: readonly Competition[],
  { incompleteReports = false }: { incompleteReports?: boolean } = {},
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
  const reportRows = incompleteReports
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

  if (rows.length === 0 && reportRows.length === 0) {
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
  // report.
  type Sources = { page: Kind[]; personId: null | number; report: Kind[] }
  const inMatches = new Map<number, Map<string, Sources>>()
  const add = (source: 'page' | 'report', row: (typeof rows)[number]) => {
    if (competitions !== undefined && !competitions.includes(row.competition)) {
      return
    }

    const inMatch = inMatches.get(row.matchId) ?? new Map<string, Sources>()
    const key = String(row.personId ?? row.name)
    const found = inMatch.get(key) ?? { page: [], personId: row.personId, report: [] }

    found[source].push(row.kind)
    inMatch.set(key, found)
    inMatches.set(row.matchId, inMatch)
  }

  rows.forEach((row) => add('page', row))
  // A report names no card: a player without a person is told by the line-up.
  reportRows.forEach(({ appearanceId, ...row }) => add('report', { ...row, name: `appearance ${appearanceId}` }))

  const byPlayer = new Map<number, UnreportedCardPlayer>()
  const unattributed = { red: 0, yellow: 0 }

  for (const inMatch of inMatches.values()) {
    // The cards of the match by each source, and those that go to a player.
    const onPage = { red: 0, yellow: 0 }
    const inReport = { red: 0, yellow: 0 }
    const attributed = { red: 0, yellow: 0 }

    for (const { page, personId, report } of inMatch.values()) {
      const player = personId === null ? undefined : playerOf.get(personId)
      const ofPage = cardsCounted(page)
      const ofReport = cardsCounted(report)

      addCards(onPage, ofPage)
      addCards(inReport, ofReport)

      if (player !== undefined) {
        const { personId: id, ...rest } = player
        const found = byPlayer.get(id) ?? { ...rest, red: 0, yellow: 0 }
        const counted = {
          red: Math.max(ofPage.red, ofReport.red),
          yellow: Math.max(ofPage.yellow, ofReport.yellow),
        }

        byPlayer.set(id, found)
        addCards(found, counted)
        addCards(attributed, counted)
      }
    }

    addCards(unattributed, {
      red: Math.max(0, Math.max(onPage.red, inReport.red) - attributed.red),
      yellow: Math.max(0, Math.max(onPage.yellow, inReport.yellow) - attributed.yellow),
    })
  }

  return {
    ...(rows.length === 0 ? { fromReportsOnly: true as const } : {}),
    players: [...byPlayer.values()],
    unattributed,
  }
}

function addCards(total: CardTotals, more: CardTotals) {
  total.red += more.red
  total.yellow += more.yellow
}
