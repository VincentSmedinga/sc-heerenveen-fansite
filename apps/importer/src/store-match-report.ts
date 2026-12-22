// Stores a match report that a step made from another source (#2174, #2203): the players,
// the substitutions, the cards, the missed penalties and the links from the goals. A report
// that says the same as the stored one is left as it is, so a second run changes nothing.
import type { Database } from '@fansite/db/client'
import type { CardKind, IncidentKind } from '@fansite/shared/match-report'

import { type FuzzyNameLink, linkOpponentPersons, type MiddleNameLink } from '@fansite/db/opponent-persons'
import {
  matchAppearances,
  matchCards,
  matchGoals,
  matchIncidents,
  matchReports,
  matchSubstitutions,
} from '@fansite/db/schema'
import { and, asc, eq } from 'drizzle-orm'

/** A goal of `match_goals` with its player and assist, by their place in `appearances`. */
export type ReportLink = { appearance: null | number; assist: null | number; goalId: number }

export type ReportStore = Pick<Database, 'delete' | 'insert' | 'select' | 'update'>

/** A report to store. The events give the place of a player in `appearances`. */
export type StorableReport = {
  appearances: readonly {
    captain?: boolean
    name: string
    ours: boolean
    playerId: null | number
    shirtNumber: null | number
    starter: boolean
  }[]
  cards: readonly { appearance: number; kind: CardKind; minute: null | number; stoppage: null | number }[]
  formationOpponent: null | string
  formationOurs: null | string
  incidents: readonly { appearance: number; kind: IncidentKind; minute: number; stoppage: null | number }[]
  opponentComplete: boolean
  substitutions: readonly { in: number; minute: number; out: number; stoppage: null | number }[]
}

/**
 * Writes the report when it differs from the stored one: the old report goes, with its players
 * and events, and the new one is made. Says what it did, with the players of the opponent who
 * got their person through a name without a middle name (#2204).
 */
export async function storeReport(
  db: ReportStore,
  matchId: number,
  source: string,
  report: StorableReport,
  status: 'bezig' | 'klaar',
  links: readonly ReportLink[],
): Promise<{ fuzzyLinks: FuzzyNameLink[]; middleLinks: MiddleNameLink[]; outcome: 'unchanged' | 'written' }> {
  const header = {
    formationOpponent: report.formationOpponent,
    formationOurs: report.formationOurs,
    opponentComplete: report.opponentComplete,
    status,
  }
  // The place of a player is his order in the report within his team (#1937).
  const counts = { opponent: 0, ours: 0 }
  const appearances = report.appearances.map((one) => ({
    ...one,
    place: one.ours ? ++counts.ours : ++counts.opponent,
  }))
  const wanted = signature(
    header,
    appearances.map((one) => [
      one.ours,
      one.place,
      one.playerId,
      one.name,
      one.shirtNumber,
      one.starter,
      one.captain ?? false,
    ]),
    [
      report.substitutions.map((one) => [one.in, one.out, one.minute, one.stoppage]),
      report.cards.map((one) => [one.appearance, one.kind, one.minute, one.stoppage]),
      report.incidents.map((one) => [one.appearance, one.kind, one.minute, one.stoppage]),
    ],
    links.map((link) => [link.goalId, link.appearance, link.assist]),
  )

  if ((await storedSignature(db, matchId)) === wanted) {
    return { fuzzyLinks: [], middleLinks: [], outcome: 'unchanged' }
  }

  await db.delete(matchReports).where(eq(matchReports.matchId, matchId))
  await db.insert(matchReports).values({ ...header, matchId, source })

  const ids: number[] = []

  for (const one of appearances) {
    const [created] = await db
      .insert(matchAppearances)
      .values({
        captain: one.captain ?? false,
        matchId,
        ours: one.ours,
        place: one.place,
        playerId: one.playerId,
        shirtNumber: one.shirtNumber,
        sourceName: one.name,
        starter: one.starter,
      })
      .$returningId()

    ids.push(created!.id)
  }

  const base = (appearance: number) => ({ matchId, ours: report.appearances[appearance]!.ours })

  if (report.substitutions.length > 0) {
    await db.insert(matchSubstitutions).values(
      report.substitutions.map((one) => ({
        ...base(one.in),
        appearanceInId: ids[one.in]!,
        appearanceOutId: ids[one.out]!,
        minute: one.minute,
        stoppageMinutes: one.stoppage,
      })),
    )
  }
  if (report.cards.length > 0) {
    await db.insert(matchCards).values(
      report.cards.map((one) => ({
        ...base(one.appearance),
        appearanceId: ids[one.appearance]!,
        kind: one.kind,
        minute: one.minute,
        stoppageMinutes: one.stoppage,
      })),
    )
  }
  if (report.incidents.length > 0) {
    await db.insert(matchIncidents).values(
      report.incidents.map((one) => ({
        ...base(one.appearance),
        appearanceId: ids[one.appearance]!,
        kind: one.kind,
        minute: one.minute,
        stoppageMinutes: one.stoppage,
      })),
    )
  }

  for (const link of links) {
    if (link.appearance !== null || link.assist !== null) {
      await db
        .update(matchGoals)
        .set({
          appearanceId: link.appearance === null ? null : ids[link.appearance]!,
          assistAppearanceId: link.assist === null ? null : ids[link.assist]!,
        })
        .where(and(eq(matchGoals.id, link.goalId), eq(matchGoals.matchId, matchId)))
    }
  }

  const { fuzzyLinks, middleLinks } = await linkOpponentPersons(db, { matchId })

  return { fuzzyLinks, middleLinks, outcome: 'written' }
}

/** A report as text, to tell whether the stored one differs from the one the files give. */
function signature(
  report: { formationOpponent: null | string; formationOurs: null | string; opponentComplete: boolean; status: string },
  appearances: readonly unknown[],
  events: readonly unknown[][],
  links: readonly unknown[],
): string {
  return JSON.stringify([
    report.status,
    report.opponentComplete,
    report.formationOurs,
    report.formationOpponent,
    appearances,
    events.map((list) => list.map((one) => JSON.stringify(one)).toSorted()),
    links,
  ])
}

/** The signature of the report that is stored for a match. */
async function storedSignature(db: ReportStore, matchId: number): Promise<string | undefined> {
  const [report] = await db.select().from(matchReports).where(eq(matchReports.matchId, matchId))

  if (report === undefined) {
    return undefined
  }

  const appearances = await db
    .select()
    .from(matchAppearances)
    .where(eq(matchAppearances.matchId, matchId))
    .orderBy(asc(matchAppearances.id))
  const place = new Map(appearances.map((one, index) => [one.id, index]))
  const substitutions = await db.select().from(matchSubstitutions).where(eq(matchSubstitutions.matchId, matchId))
  const cards = await db.select().from(matchCards).where(eq(matchCards.matchId, matchId))
  const incidents = await db.select().from(matchIncidents).where(eq(matchIncidents.matchId, matchId))
  const goals = await db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId)).orderBy(asc(matchGoals.id))
  const placeOf = (id: null | number) => (id === null ? null : (place.get(id) ?? null))

  return signature(
    report,
    appearances.map((one) => [
      one.ours,
      one.place,
      one.playerId,
      one.sourceName,
      one.shirtNumber,
      one.starter,
      one.captain,
    ]),
    [
      substitutions.map((one) => [
        place.get(one.appearanceInId),
        place.get(one.appearanceOutId),
        one.minute,
        one.stoppageMinutes,
      ]),
      cards.map((one) => [place.get(one.appearanceId), one.kind, one.minute, one.stoppageMinutes]),
      incidents.map((one) => [place.get(one.appearanceId), one.kind, one.minute, one.stoppageMinutes]),
    ],
    goals.map((goal) => [goal.id, placeOf(goal.appearanceId), placeOf(goal.assistAppearanceId)]),
  )
}
