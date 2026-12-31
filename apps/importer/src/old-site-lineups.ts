import type { Match, MatchAppearance, MatchCard, MatchGoal, MatchRecord, MatchSubstitution } from '@fansite/db/schema'

import {
  matchAppearances,
  matchCards,
  matchEdits,
  matches,
  matchGoals,
  matchRecords,
  matchSubstitutions,
  oldSiteRecordSource,
} from '@fansite/db/schema'
import { asc, eq, inArray } from 'drizzle-orm'

import type { OldSiteMatch, OldSitePlayer } from './old-site-file.ts'
import type {
  DerivedOldSiteRecord,
  OldSiteGoalWithEvent,
  OldSiteRecordVerdict,
  OldSiteStoredGoal,
} from './old-site-record.ts'
import type { OldSiteDatabase, OldSiteStepReport } from './old-site-step.ts'
import type { OldSiteSubstitutionCorrection } from './old-site-substitution-corrections.ts'

import { deriveOldSiteGoals, orderedOldSiteGoalEvents } from './old-site-goals.ts'
import { deriveOldSiteMatches, matchKey, oldSiteSource } from './old-site-matches.ts'
import { oldSitePlayerIds } from './old-site-players.ts'
import { deriveOldSiteRecord, judgeOldSiteRecord, looseNameKey } from './old-site-record.ts'
import { oldSiteSubstitutionCorrections } from './old-site-substitution-corrections.ts'

/** The key of an appearance within a match, the same as the derived record uses. */
const appearanceKey = (ours: boolean, name: string) => `${ours ? 'ours' : 'theirs'}|${looseNameKey(name)}`

/** What is stored of the record of a match. */
type StoredRecord = {
  appearances: MatchAppearance[]
  cards: MatchCard[]
  record: MatchRecord
  substitutions: MatchSubstitution[]
}

/**
 * The step `opstellingen`: makes the record of every match with the source `oude-fansite` that
 * has a line-up in the files (566 of 671): a row in `match_records` with the source 'Oude
 * fansite', the players of both teams in `match_appearances`, the substitutions, the cards, and
 * the links from the goals and the assists to the players, and the formation of our team when
 * the order of the starters and their lines agree (#899). Needs the matches, the players and
 * the goals of the steps before it. The status is `klaar` when the rules of
 * `@fansite/shared/match-record` find no error and nothing in the line-up is left out or
 * doubtful, else `bezig`; a match without a line-up gets no record. A match whose record the
 * editors saved (`match_records.saved_by`) or whose goals they filled in (`goals_edited`) is
 * left as it is, and so is a match from another source. A second run changes nothing.
 * `corrections` say who went off where the files don't (#1915); a line whose match is not
 * in the files with a line-up is a line in the log.
 */
export async function importOldSiteLineups(
  db: Pick<OldSiteDatabase, 'delete' | 'insert' | 'select' | 'update'>,
  oldMatches: readonly OldSiteMatch[],
  oldPlayers: readonly OldSitePlayer[],
  corrections: readonly OldSiteSubstitutionCorrection[] = oldSiteSubstitutionCorrections,
): Promise<OldSiteStepReport> {
  const report: OldSiteStepReport = { changed: 0, created: 0, lines: [], skipped: 0, unchanged: 0 }
  const byCode = new Map(oldPlayers.map((player) => [player.code, player]))
  const derived = deriveOldSiteMatches(oldMatches)
  const seasons = [...new Set(derived.flatMap((one) => (one.values === null ? [] : [one.values.season])))]
  const playerIds = await oldSitePlayerIds(db, seasons)
  const stored = new Map<string, Match>()
  const editors = new Set<number>()
  const records = new Map<number, MatchRecord>()
  const goalsOf = new Map<number, MatchGoal[]>()

  for (const row of await db.select().from(matches).where(eq(matches.dataSource, oldSiteSource))) {
    stored.set(matchKey(row), row)
  }

  const ids = [...stored.values()].map((row) => row.id)

  if (ids.length > 0) {
    for (const row of await db.select().from(matchEdits).where(eq(matchEdits.goalsEdited, true))) {
      editors.add(row.matchId)
    }
    for (const row of await db.select().from(matchRecords).where(inArray(matchRecords.matchId, ids))) {
      records.set(row.matchId, row)

      if (row.savedBy !== null) {
        editors.add(row.matchId)
      }
    }
    for (const row of await db.select().from(matchGoals).orderBy(asc(matchGoals.id))) {
      goalsOf.set(row.matchId, [...(goalsOf.get(row.matchId) ?? []), row])
    }
  }

  const counts = { bezig: 0, klaar: 0 }

  for (const line of corrections) {
    if (!oldMatches.some((one) => one.season === line.season && one.code === line.matchCode && one.lineup.length > 0)) {
      report.lines.push(
        `the correction '${line.playerIn}' on for '${line.playerOut}' does not fit: ${line.season} ${line.matchCode} is not a match with a line-up in the files`,
      )
    }
  }

  for (const one of derived) {
    const { match, values } = one

    if (values === null || match.lineup.length === 0) {
      continue
    }

    const label = `${values.season} ${match.code}`
    const before = stored.get(matchKey(values))

    if (before === undefined) {
      report.skipped += 1
      report.lines.push(`skipped the record of ${label}: it is not in the database as a match of the old fansite`)
      continue
    }
    if (editors.has(before.id)) {
      report.skipped += 1
      report.lines.push(
        `skipped the record of ${label}: the editors saved a record or filled in the goals, so it stays`,
      )
      continue
    }

    const storedGoals = goalsOf.get(before.id) ?? []
    const { aligned, verdict, wanted } = judgeStoredOldSiteMatch(
      match,
      values.season,
      before,
      storedGoals,
      byCode,
      playerIds,
      corrections,
    )

    counts[verdict.status] += 1

    for (const note of wanted.notes) {
      report.lines.push(`${label}: ${note.text}`)
    }
    if (verdict.status === 'bezig') {
      const reasons = [
        ...wanted.anomalies.map((anomaly) => anomaly.text),
        ...[...new Set(verdict.check.errors.map((issue) => issue.code))].map((code) => `rule ${code}`),
      ]

      report.lines.push(`${label}: the record is bezig: ${reasons.join('; ')}`)
    }

    const result = await storeRecord(db, before.id, wanted, verdict.status, playerIds, records.get(before.id), {
      aligned,
      storedGoals,
    })

    report[result] += 1
  }

  report.lines.unshift(`${counts.klaar + counts.bezig} records: ${counts.klaar} klaar, ${counts.bezig} bezig`)

  return report
}

/**
 * The record of a match of the files and what the rules make of it, given the match and its
 * goals as the database has them and the players of the season. The step `opstellingen` stores
 * the result, and the check report (#880) reads the same result, so they can't drift apart.
 * `aligned` says whether the stored goals are the goals of the files, the only case in which
 * the record links to them. `corrections` say who went off where the files don't (#1915).
 */
export function judgeStoredOldSiteMatch(
  match: OldSiteMatch,
  season: string,
  stored: Pick<
    Match,
    'extraTime' | 'goalsAgainst' | 'goalsFor' | 'home' | 'penaltiesAgainst' | 'penaltiesFor' | 'status'
  >,
  storedGoals: readonly OldSiteStoredGoal[],
  byCode: ReadonlyMap<string, OldSitePlayer>,
  playerIds: ReadonlyMap<string, number>,
  corrections: readonly OldSiteSubstitutionCorrection[] = oldSiteSubstitutionCorrections,
): { aligned: boolean; verdict: OldSiteRecordVerdict; wanted: DerivedOldSiteRecord } {
  const { goals, state } = deriveOldSiteGoals(
    match,
    { against: stored.goalsAgainst ?? 0, for: stored.goalsFor ?? 0 },
    byCode,
  )
  const events = orderedOldSiteGoalEvents(match)
  // The stored goals are the goals of the step before this one: they link to the record only
  // when they are the goals of the files.
  const aligned = state === 'adds-up' && storedGoals.length === goals.length && events.length === goals.length
  const pairs: OldSiteGoalWithEvent[] = aligned
    ? goals.flatMap((goal, index) => (events[index] === undefined ? [] : [{ event: events[index], goal }]))
    : []
  const wanted = deriveOldSiteRecord(match, {
    corrections,
    extraTime: stored.extraTime,
    goals: pairs,
    hasPlayerRow: (key) => playerIds.has(key),
    oldPlayers: byCode,
    season,
  })
  const verdict = judgeOldSiteRecord(
    wanted,
    {
      extraTime: stored.extraTime,
      goalsAgainst: stored.goalsAgainst,
      goalsFor: stored.goalsFor,
      home: stored.home,
      penaltiesAgainst: stored.penaltiesAgainst,
      penaltiesFor: stored.penaltiesFor,
      status: stored.status,
    },
    storedGoals,
    aligned ? wanted.goalLinks : [],
  )

  return { aligned, verdict, wanted }
}

/** The players, substitutions and cards stored for a match. */
async function readStored(db: Pick<OldSiteDatabase, 'select'>, matchId: number): Promise<Omit<StoredRecord, 'record'>> {
  return {
    appearances: await db.select().from(matchAppearances).where(eq(matchAppearances.matchId, matchId)),
    cards: await db.select().from(matchCards).where(eq(matchCards.matchId, matchId)),
    substitutions: await db.select().from(matchSubstitutions).where(eq(matchSubstitutions.matchId, matchId)),
  }
}

/**
 * Makes the stored record of a match as the derived one, changing only what differs. Returns
 * what happened to the record: `created`, `changed` or `unchanged`.
 */
async function storeRecord(
  db: Pick<OldSiteDatabase, 'delete' | 'insert' | 'select' | 'update'>,
  matchId: number,
  wanted: DerivedOldSiteRecord,
  status: 'bezig' | 'klaar',
  playerIds: ReadonlyMap<string, number>,
  existing: MatchRecord | undefined,
  { aligned, storedGoals }: { aligned: boolean; storedGoals: readonly MatchGoal[] },
): Promise<'changed' | 'created' | 'unchanged'> {
  let touched = false

  if (existing === undefined) {
    await db.insert(matchRecords).values({
      formationOurs: wanted.formationOurs,
      matchId,
      opponentComplete: wanted.opponentComplete,
      source: oldSiteRecordSource,
      status,
    })
    touched = true
  } else if (
    existing.status !== status ||
    existing.opponentComplete !== wanted.opponentComplete ||
    existing.source !== oldSiteRecordSource ||
    existing.formationOurs !== wanted.formationOurs ||
    existing.formationOpponent !== null
  ) {
    await db
      .update(matchRecords)
      .set({
        formationOpponent: null,
        formationOurs: wanted.formationOurs,
        opponentComplete: wanted.opponentComplete,
        source: oldSiteRecordSource,
        status,
      })
      .where(eq(matchRecords.matchId, matchId))
    touched = true
  }

  const current = await readStored(db, matchId)

  // The players, changed in place. A player of ours is matched by his row in `players` first,
  // so a row whose stored name was spelled another way keeps its id and its events (#1937);
  // the rest, and the opponent, by team and name.
  // Two names of the files can be one player after a merge, and a match has one appearance of a
  // player: the second stays without one, as `mergePlayerInto` leaves it.
  const taken = new Set<number>()
  const wantedRows = wanted.appearances.map((one) => {
    const found = one.playerKey === null ? undefined : playerIds.get(one.playerKey)
    const playerId = found === undefined || taken.has(found) ? null : found

    if (playerId !== null) {
      taken.add(playerId)
    }

    return {
      key: appearanceKey(one.ours, one.name),
      row: {
        captain: false,
        matchId,
        ours: one.ours,
        place: one.place,
        playerId,
        shirtNumber: null,
        sourceName: one.name,
        starter: one.starter,
      },
    }
  })
  const ids = new Map<string, number>()
  const have = new Map(current.appearances.map((row) => [row.id, row]))
  const fresh: (typeof matchAppearances.$inferInsert)[] = []
  const matched = new Map<number, (typeof current.appearances)[number]>()
  const take = (place: number, was: (typeof current.appearances)[number] | undefined) => {
    if (was !== undefined) {
      matched.set(place, was)
      have.delete(was.id)
    }
  }

  for (const [place, { row }] of wantedRows.entries()) {
    if (row.ours && row.playerId !== null) {
      take(
        place,
        [...have.values()].find((was) => was.ours && was.playerId === row.playerId),
      )
    }
  }
  for (const [place, { key }] of wantedRows.entries()) {
    if (!matched.has(place)) {
      take(
        place,
        [...have.values()].find((was) => appearanceKey(was.ours, was.sourceName) === key),
      )
    }
  }

  // What is left goes first, so a row that takes over a player never meets his old row.
  const gone = [...have.values()].map((row) => row.id)

  if (gone.length > 0) {
    await db.delete(matchAppearances).where(inArray(matchAppearances.id, gone))
    touched = true
  }

  for (const [place, { key, row }] of wantedRows.entries()) {
    const was = matched.get(place)

    if (was === undefined) {
      fresh.push(row)
      continue
    }

    ids.set(key, was.id)

    if (
      was.sourceName !== row.sourceName ||
      was.place !== row.place ||
      was.playerId !== row.playerId ||
      was.starter !== row.starter ||
      was.captain ||
      was.shirtNumber !== null
    ) {
      await db
        .update(matchAppearances)
        .set({
          captain: false,
          place: row.place,
          playerId: row.playerId,
          shirtNumber: null,
          sourceName: row.sourceName,
          starter: row.starter,
        })
        .where(eq(matchAppearances.id, was.id))
      touched = true
    }
  }

  if (fresh.length > 0) {
    await db.insert(matchAppearances).values(fresh)
    touched = true

    for (const row of await db.select().from(matchAppearances).where(eq(matchAppearances.matchId, matchId))) {
      ids.set(appearanceKey(row.ours, row.sourceName), row.id)
    }
  }

  const idOf = (place: number) => {
    const one = wanted.appearances[place]

    return one === undefined ? undefined : ids.get(appearanceKey(one.ours, one.name))
  }

  // The substitutions and the cards have nothing that points to them, so a difference replaces
  // them as a whole. A deleted player took his own with him, so they are read again.
  const reread = gone.length > 0 || fresh.length > 0 ? await readStored(db, matchId) : current
  const substitutions = wanted.substitutions.flatMap((sub) => {
    const out = idOf(sub.out)
    const into = idOf(sub.in)

    return out === undefined || into === undefined
      ? []
      : [
          {
            appearanceInId: into,
            appearanceOutId: out,
            matchId,
            minute: sub.minute,
            ours: sub.ours,
            stoppageMinutes: null,
          },
        ]
  })
  const cards = wanted.cards.flatMap((card) => {
    const appearanceId = idOf(card.appearance)
    const one = wanted.appearances[card.appearance]

    return appearanceId === undefined || one === undefined
      ? []
      : [{ appearanceId, kind: card.kind, matchId, minute: card.minute, ours: one.ours, stoppageMinutes: null }]
  })
  const subSignature = (row: { appearanceInId: number; appearanceOutId: number; minute: null | number }) =>
    `${row.appearanceOutId}>${row.appearanceInId}@${row.minute ?? ''}`
  const cardSignature = (row: { appearanceId: number; kind: string; minute: null | number }) =>
    `${row.appearanceId}:${row.kind}@${row.minute ?? ''}`

  if (reread.substitutions.map(subSignature).toSorted().join() !== substitutions.map(subSignature).toSorted().join()) {
    await db.delete(matchSubstitutions).where(eq(matchSubstitutions.matchId, matchId))

    if (substitutions.length > 0) {
      await db.insert(matchSubstitutions).values(substitutions)
    }
    touched = true
  }
  if (reread.cards.map(cardSignature).toSorted().join() !== cards.map(cardSignature).toSorted().join()) {
    await db.delete(matchCards).where(eq(matchCards.matchId, matchId))

    if (cards.length > 0) {
      await db.insert(matchCards).values(cards)
    }
    touched = true
  }

  // The goals and the assists point to the players.
  for (const [index, goal] of storedGoals.entries()) {
    const link = aligned ? wanted.goalLinks[index] : undefined
    const appearanceId =
      link?.appearance === undefined || link.appearance === null ? null : (idOf(link.appearance) ?? null)
    // A goal at which the editors chose "Geen assist" never gets one from an import (#2300).
    const assist = goal.noAssist ? null : (link?.assist ?? null)
    const assistAppearanceId = assist === null ? null : (idOf(assist) ?? null)

    if (goal.appearanceId !== appearanceId || goal.assistAppearanceId !== assistAppearanceId) {
      await db.update(matchGoals).set({ appearanceId, assistAppearanceId }).where(eq(matchGoals.id, goal.id))
      touched = true
    }
  }

  if (existing === undefined) {
    return 'created'
  }

  return touched ? 'changed' : 'unchanged'
}
