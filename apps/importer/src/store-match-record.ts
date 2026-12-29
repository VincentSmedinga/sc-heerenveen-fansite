// Stores a match record that a step made from another source (#2174, #2203): the players,
// the substitutions, the cards, the missed penalties and the links from the goals. A record
// that says the same as the stored one is left as it is, so a second run changes nothing.
import type { Database } from '@fansite/db/client'
import type { CardKind, IncidentKind } from '@fansite/shared/match-record'

import { type FuzzyNameLink, linkOpponentPersons, type MiddleNameLink } from '@fansite/db/opponent-persons'
import { opponentPersonExceptions } from '@fansite/db/persons'
import {
  clubs,
  matchAppearances,
  matchCards,
  matches,
  matchGoals,
  matchIncidents,
  matchRecords,
  matchSubstitutions,
} from '@fansite/db/schema'
import { nameKey } from '@fansite/shared/player-name'
import { and, asc, eq } from 'drizzle-orm'

/** A goal of `match_goals` with its player and assist, by their place in `appearances`. */
export type RecordLink = { appearance: null | number; assist: null | number; goalId: number }

export type RecordStore = Pick<Database, 'delete' | 'insert' | 'select' | 'update'>

/** A record to store. The events give the place of a player in `appearances`. */
export type StorableRecord = {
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
 * Writes the record when it differs from the stored one: the old record goes, with its players
 * and events, and the new one is made. A player who was there keeps his person (`keptPersons`,
 * #2395). Says what it did, with the players of the opponent who got their person through a
 * name without a middle name (#2204). `exceptions` is for the tests; the import uses the list.
 */
export async function storeRecord(
  db: RecordStore,
  matchId: number,
  source: string,
  record: StorableRecord,
  status: 'bezig' | 'klaar',
  links: readonly RecordLink[],
  exceptions: readonly { club: string; name: string }[] = opponentPersonExceptions,
): Promise<{ fuzzyLinks: FuzzyNameLink[]; middleLinks: MiddleNameLink[]; outcome: 'unchanged' | 'written' }> {
  // A goal at which the editors chose "Geen assist" never gets one from an import (#2300).
  const noAssist = new Set(
    (
      await db
        .select({ id: matchGoals.id })
        .from(matchGoals)
        .where(and(eq(matchGoals.matchId, matchId), eq(matchGoals.noAssist, true)))
    ).map((goal) => goal.id),
  )

  const allowed = links.map((link) => (noAssist.has(link.goalId) ? { ...link, assist: null } : link))

  const header = {
    formationOpponent: record.formationOpponent,
    formationOurs: record.formationOurs,
    opponentComplete: record.opponentComplete,
    status,
  }
  // The place of a player is his order in the record within his team (#1937).
  const counts = { opponent: 0, ours: 0 }
  const appearances = record.appearances.map((one) => ({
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
      record.substitutions.map((one) => [one.in, one.out, one.minute, one.stoppage]),
      record.cards.map((one) => [one.appearance, one.kind, one.minute, one.stoppage]),
      record.incidents.map((one) => [one.appearance, one.kind, one.minute, one.stoppage]),
    ],
    allowed.map((link) => [link.goalId, link.appearance, link.assist]),
  )

  if ((await storedSignature(db, matchId)) === wanted) {
    return { fuzzyLinks: [], middleLinks: [], outcome: 'unchanged' }
  }

  // Read before the old rows go with their record.
  const kept = await keptPersons(db, matchId, appearances, exceptions)

  await db.delete(matchRecords).where(eq(matchRecords.matchId, matchId))
  await db.insert(matchRecords).values({ ...header, matchId, source })

  const ids: number[] = []

  for (const [index, one] of appearances.entries()) {
    const [created] = await db
      .insert(matchAppearances)
      .values({
        captain: one.captain ?? false,
        matchId,
        ours: one.ours,
        personId: kept[index],
        place: one.place,
        playerId: one.playerId,
        shirtNumber: one.shirtNumber,
        sourceName: one.name,
        starter: one.starter,
      })
      .$returningId()

    ids.push(created!.id)
  }

  const base = (appearance: number) => ({ matchId, ours: record.appearances[appearance]!.ours })

  if (record.substitutions.length > 0) {
    await db.insert(matchSubstitutions).values(
      record.substitutions.map((one) => ({
        ...base(one.in),
        appearanceInId: ids[one.in]!,
        appearanceOutId: ids[one.out]!,
        minute: one.minute,
        stoppageMinutes: one.stoppage,
      })),
    )
  }
  if (record.cards.length > 0) {
    await db.insert(matchCards).values(
      record.cards.map((one) => ({
        ...base(one.appearance),
        appearanceId: ids[one.appearance]!,
        kind: one.kind,
        minute: one.minute,
        stoppageMinutes: one.stoppage,
      })),
    )
  }
  if (record.incidents.length > 0) {
    await db.insert(matchIncidents).values(
      record.incidents.map((one) => ({
        ...base(one.appearance),
        appearanceId: ids[one.appearance]!,
        kind: one.kind,
        minute: one.minute,
        stoppageMinutes: one.stoppage,
      })),
    )
  }

  for (const link of allowed) {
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

  const { fuzzyLinks, middleLinks } = await linkOpponentPersons(db, { exceptions, matchId })

  return { fuzzyLinks, middleLinks, outcome: 'written' }
}

/**
 * The person of each player of a new record: that of the stored player with the same name on
 * the same side, so a link stays when a second person gets the name (#2395). Of two players
 * with one name, those with the same shirt number go together first, and the rest in the order
 * of the records. A pair of name and club on `exceptions` keeps none. A choice of an editor
 * still goes first: `linkOpponentPersons` puts it over this.
 */
async function keptPersons(
  db: RecordStore,
  matchId: number,
  appearances: StorableRecord['appearances'],
  exceptions: readonly { club: string; name: string }[],
): Promise<(null | number)[]> {
  const stored = await db
    .select()
    .from(matchAppearances)
    .where(eq(matchAppearances.matchId, matchId))
    .orderBy(asc(matchAppearances.place), asc(matchAppearances.id))
  const [club] = await db
    .select({ name: clubs.name })
    .from(matches)
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .where(eq(matches.id, matchId))
  const excepted = new Set(exceptions.map((one) => `${nameKey(one.club)}|${nameKey(one.name)}`))
  const kept: (null | number)[] = appearances.map(() => null)
  const done = new Set<number>()

  for (const sameShirt of [true, false]) {
    for (const [index, one] of appearances.entries()) {
      if (done.has(index)) {
        continue
      }

      const key = nameKey(one.name)
      const at = stored.findIndex(
        (was) =>
          was.ours === one.ours &&
          nameKey(was.sourceName) === key &&
          (!sameShirt || (one.shirtNumber !== null && was.shirtNumber === one.shirtNumber)),
      )

      if (at === -1) {
        continue
      }

      const [was] = stored.splice(at, 1)

      done.add(index)
      if (one.ours || !excepted.has(`${nameKey(club?.name ?? '')}|${key}`)) {
        kept[index] = was!.personId
      }
    }
  }

  return kept
}

/** A record as text, to tell whether the stored one differs from the one the files give. */
function signature(
  record: { formationOpponent: null | string; formationOurs: null | string; opponentComplete: boolean; status: string },
  appearances: readonly unknown[],
  events: readonly unknown[][],
  links: readonly unknown[],
): string {
  return JSON.stringify([
    record.status,
    record.opponentComplete,
    record.formationOurs,
    record.formationOpponent,
    appearances,
    events.map((list) => list.map((one) => JSON.stringify(one)).toSorted()),
    links,
  ])
}

/** The signature of the record that is stored for a match. */
async function storedSignature(db: RecordStore, matchId: number): Promise<string | undefined> {
  const [record] = await db.select().from(matchRecords).where(eq(matchRecords.matchId, matchId))

  if (record === undefined) {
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
    record,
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
