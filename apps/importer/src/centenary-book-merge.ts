// What a match of the centenary book becomes (`centenary-book.ts`): the book decides what it
// gives, and the rest stays. Pure functions, without a database.
//
// What the book doesn't give comes from the match as it is now. It comes back from the match as
// it was before the book (`match_book_originals`) only when it did not fit the match as it was
// stored, such as the assist of a player whom a correction of the file puts back. A value that
// is missing while it did fit was taken out by an editor, so it stays out.
import type { MatchRecord as RecordToCheck } from '@fansite/shared/match-record'

import {
  centenaryBookRecordSource,
  type Match,
  type MatchCard,
  type MatchIncident,
  type MatchPenaltyMiss,
  type MatchRecordStatus,
  type MatchShootoutKick,
  type MatchUnrecordedCard,
} from '@fansite/db/schema'
import { checkMatchRecord } from '@fansite/shared/match-record'

import type { MatchState } from './centenary-book-originals.ts'
import type { CentenaryBookRecord } from './centenary-book.ts'

import { isSameName } from './edited-matches.ts'

/** A player of a record. The events point to him with his index in `appearances`. */
export type Appearance = {
  captain: boolean
  name: string
  ours: boolean
  personId: null | number
  place: number
  playerId: null | number
  shirtNumber: null | number
  starter: boolean
}

/** A record with its goals, without any id of the database. */
export type BookRecord = {
  appearances: Appearance[]
  cards: {
    appearance: number
    kind: MatchCard['kind']
    minute: null | number
    ours: boolean
    stoppage: null | number
  }[]
  formationOpponent: null | string
  formationOurs: null | string
  goals: Goal[]
  incidents: {
    appearance: number
    kind: MatchIncident['kind']
    minute: number
    ours: boolean
    stoppage: null | number
  }[]
  opponentComplete: boolean
  /** Null without a record, so a match without one never equals a wanted record. */
  record: null | {
    savedBy: null | number
    source: null | string
    status: MatchRecordStatus
  }
  shootout: { appearance: null | number; ours: boolean; outcome: MatchShootoutKick['outcome']; round: number }[]
  substitutions: { in: number; minute: null | number; ours: boolean; out: number; stoppage: null | number }[]
}

export type Goal = {
  appearance: null | number
  assist: null | number
  minute: null | number
  noAssist: boolean
  ours: boolean
  ownGoal: boolean
  penalty: boolean
  personId: null | number
  player: string
  playerId: null | number
  stoppage: null | number
  wikipediaPage: null | string
}

/** The goals and the record of a stored match, in the order they are written. */
export function storedRecord(state: MatchState): BookRecord {
  const rows = state.appearances.toSorted((a, b) => Number(b.ours) - Number(a.ours) || a.place - b.place || a.id - b.id)
  const index = new Map(rows.map((row, at) => [row.id, at]))
  const at = (id: number) => index.get(id) ?? -1
  const atOrNull = (id: null | number) => (id === null ? null : (index.get(id) ?? null))

  return {
    appearances: rows.map((row) => ({
      captain: row.captain,
      name: row.sourceName,
      ours: row.ours,
      personId: row.personId,
      place: row.place,
      playerId: row.playerId,
      shirtNumber: row.shirtNumber,
      starter: row.starter,
    })),
    cards: state.cards.map((card) => ({
      appearance: at(card.appearanceId),
      kind: card.kind,
      minute: card.minute,
      ours: card.ours,
      stoppage: card.stoppageMinutes,
    })),
    formationOpponent: state.record?.formationOpponent ?? null,
    formationOurs: state.record?.formationOurs ?? null,
    goals: state.goals.map((goal) => ({
      appearance: atOrNull(goal.appearanceId),
      assist: atOrNull(goal.assistAppearanceId),
      minute: goal.minute,
      noAssist: goal.noAssist,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      personId: goal.personId,
      player: goal.sourceName,
      playerId: goal.playerId,
      stoppage: goal.stoppageMinutes,
      wikipediaPage: goal.wikipediaPage,
    })),
    incidents: state.incidents.map((one) => ({
      appearance: at(one.appearanceId),
      kind: one.kind,
      minute: one.minute,
      ours: one.ours,
      stoppage: one.stoppageMinutes,
    })),
    opponentComplete: state.record?.opponentComplete ?? false,
    record:
      state.record === null
        ? null
        : { savedBy: state.record.savedBy, source: state.record.source, status: state.record.status },
    shootout: state.shootoutKicks.map((kick) => ({
      appearance: atOrNull(kick.appearanceId),
      ours: kick.ours,
      outcome: kick.outcome,
      round: kick.round,
    })),
    substitutions: state.substitutions.map((one) => ({
      in: at(one.appearanceInId),
      minute: one.minute,
      ours: one.ours,
      out: at(one.appearanceOutId),
      stoppage: one.stoppageMinutes,
    })),
  }
}

const sorted = (_key: string, value: unknown) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).toSorted(([a], [b]) => a.localeCompare(b)))
    : value

/** Whether two records are the same, so nothing needs to be written. */
export const isSameRecord = (one: BookRecord, other: BookRecord) =>
  JSON.stringify(one, sorted) === JSON.stringify(other, sorted)

/** The one player of a side with this name, or with this row of `players`. */
function find(
  record: BookRecord | undefined,
  ours: boolean,
  name: string,
  playerId: null | number = null,
): number | undefined {
  if (record === undefined) {
    return undefined
  }

  const side = record.appearances.flatMap((one, index) => (one.ours === ours ? [{ index, one }] : []))
  const tries = [
    side.filter(({ one }) => playerId !== null && one.playerId === playerId),
    side.filter(({ one }) => one.name === name),
    side.filter(({ one }) => isSameName(one.name, name)),
  ]

  return tries.find((found) => found.length === 1)?.[0]?.index
}

/** The player at this index of one record, looked up in another one. */
function sameIn(
  record: BookRecord | undefined,
  from: BookRecord | undefined,
  index: null | number | undefined,
): number | undefined {
  const one = index === null || index === undefined ? undefined : from?.appearances[index]

  return one && find(record, one.ours, one.name, one.playerId)
}

/** A player who sat on the bench and did not come on. */
const unused = (record: BookRecord, index: number) =>
  !record.appearances[index]!.starter && !record.substitutions.some((one) => one.in === index)

type GoalKey = Pick<Goal, 'minute' | 'ours' | 'ownGoal' | 'player'>

type HalfTime = Pick<Match, 'halfTimeAgainst' | 'halfTimeFor' | 'halfTimeSource'>

type Sources = {
  /** The match as this run found it; undefined for a match the run adds. */
  current: MatchState | undefined
  /** The match as it was before the book; null for one the book added. */
  original: MatchState | null
}

/**
 * The fields of a match that the book gives (`values`), with what it doesn't give of them: an
 * empty value of the book never clears ours, the kick-off stays while the date does, and the
 * note, the stadium and the neutral ground are not the book's. `goals` are the merged ones.
 */
export function mergeBookFields<Values extends Partial<Match> & Pick<Match, 'matchDate' | 'opponent'>>(
  values: Values,
  goals: readonly Goal[],
  { current, original }: Sources,
): Partial<Match> & Values {
  const stored = current?.match
  const kept = original?.match
  const merged: Partial<Match> & Values = { ...values }
  const score = { against: values.goalsAgainst ?? 0, for: values.goalsFor ?? 0 }

  if (stored) {
    merged.neutral = stored.neutral
    if (values.attendance === null) {
      merged.attendance = stored.attendance
    }
    if (values.referee === null || (stored.referee !== null && isSameName(stored.referee, values.referee ?? ''))) {
      merged.referee = stored.referee
    }
    if (isSameName(stored.opponent, values.opponent)) {
      merged.opponent = stored.opponent
    }

    // The kick-off belongs to its date: it comes back when a correction puts that date back.
    const kickoff = [stored, kept].find((match) => match?.matchDate === values.matchDate)

    merged.kickoffAt = kickoff?.kickoffAt ?? null
    merged.dateText = kickoff?.dateText ?? null
  }

  if (values.extraTime) {
    const fits = (match: Match | undefined) =>
      match !== undefined &&
      match.afterNinetyFor !== null &&
      match.afterNinetyFor <= score.for &&
      match.afterNinetyAgainst !== null &&
      match.afterNinetyAgainst <= score.against

    if (goals.every((goal) => goal.minute !== null)) {
      const regular = goals.filter((goal) => goal.minute! <= 90)

      merged.afterNinetyFor = regular.filter((goal) => goal.ours).length
      merged.afterNinetyAgainst = regular.filter((goal) => !goal.ours).length
    } else {
      const match = stored?.extraTime === true ? stored : kept
      const found = fits(match) ? match : undefined

      merged.afterNinetyFor = found?.afterNinetyFor ?? null
      merged.afterNinetyAgainst = found?.afterNinetyAgainst ?? null
    }
    if (values.penaltiesFor === null && score.for === score.against) {
      const shootout = (match: Match | undefined) => match?.extraTime === true && match.goalsFor === match.goalsAgainst
      const found = shootout(stored) ? stored : shootout(kept) ? kept : undefined

      merged.penaltiesFor = found?.penaltiesFor ?? null
      merged.penaltiesAgainst = found?.penaltiesAgainst ?? null
    }
  }

  return merged
}

/**
 * The record and goals a match of the book gets: our side, the substitutions, the cards and the
 * goals as the book has them (`book`, `deriveCentenaryBookRecord`), with what the book doesn't
 * give of them, and everything else of the match. `first` says that the match was not the
 * book's before this run.
 */
export function mergeBookRecord(
  book: CentenaryBookRecord,
  { current, original }: Sources,
  {
    first,
    misses,
    unrecorded,
  }: { first: boolean; misses: readonly MatchPenaltyMiss[]; unrecorded: readonly MatchUnrecordedCard[] },
): BookRecord {
  const now = current && storedRecord(current)
  const old = original ? storedRecord(original) : undefined
  const appearances: Appearance[] = []
  const add = (one: Appearance) => appearances.push(one) - 1

  // Our players of the book, with our spelling, numbers and captain.
  const taken = new Set<number>()
  let captain = false

  for (const one of book.appearances.toSorted((a, b) => a.place - b.place)) {
    const inNow = find(now, true, one.name, one.playerId)
    const inOld = find(old, true, one.name, one.playerId)
    const stored = inNow === undefined ? undefined : now!.appearances[inNow]
    const kept = inOld === undefined ? undefined : old!.appearances[inOld]
    const heldByOther = (test: (other: Appearance) => boolean) =>
      now?.appearances.some((other, index) => other.ours && index !== inNow && test(other)) ?? false

    let shirtNumber = stored?.shirtNumber ?? null

    if (shirtNumber === null && kept && kept.shirtNumber !== null) {
      // It did not fit when the player was not in the match or another one wore it.
      const fitted = stored !== undefined && !heldByOther((other) => other.shirtNumber === kept.shirtNumber)

      shirtNumber = fitted ? null : kept.shirtNumber
    }
    if (shirtNumber !== null && taken.has(shirtNumber)) {
      shirtNumber = null
    }
    if (shirtNumber !== null) {
      taken.add(shirtNumber)
    }

    let isCaptain = stored?.captain ?? false

    if (!isCaptain && kept?.captain) {
      isCaptain = stored === undefined || heldByOther((other) => other.captain)
    }
    isCaptain &&= !captain
    captain ||= isCaptain

    add({
      captain: isCaptain,
      name: stored?.name ?? kept?.name ?? one.name,
      ours: true,
      personId: stored?.personId ?? null,
      place: one.place,
      playerId: one.playerId,
      shirtNumber,
      starter: one.starter,
    })
  }

  const bookNames = new Map(book.appearances.toSorted((a, b) => a.place - b.place).map((one, at) => [one.name, at]))
  const record: BookRecord = {
    appearances,
    cards: [],
    formationOpponent: now?.formationOpponent ?? null,
    formationOurs: book.formation,
    goals: [],
    incidents: [],
    opponentComplete: now?.opponentComplete ?? false,
    record: {
      savedBy: first ? null : (now?.record?.savedBy ?? null),
      source: centenaryBookRecordSource,
      status: 'klaar',
    },
    shootout: [],
    substitutions: [],
  }

  // Our unused substitutes stay: the book names only who played.
  let place = appearances.length
  const addUnused = (state: BookRecord, index: number) => {
    const one = state.appearances[index]!

    if (one.ours && unused(state, index) && find(record, true, one.name, one.playerId) === undefined) {
      const free = one.shirtNumber === null || !taken.has(one.shirtNumber)

      place += 1
      add({
        ...one,
        captain: one.captain && !captain,
        place,
        shirtNumber: free ? one.shirtNumber : null,
      })
      captain ||= one.captain
      if (free && one.shirtNumber !== null) {
        taken.add(one.shirtNumber)
      }
    }
  }

  now?.appearances.forEach((_, index) => addUnused(now, index))
  old?.appearances.forEach((one, index) => {
    const inNow = find(now, one.ours, one.name, one.playerId)

    // Only one who played in the stored match did not fit there as an unused substitute.
    if (inNow !== undefined && !unused(now!, inNow)) {
      addUnused(old, index)
    }
  })

  // The opponent's line-up is not in the book.
  for (const one of now?.appearances ?? []) {
    if (!one.ours) {
      add(one)
    }
  }

  const bookPlayer = (name: string) => bookNames.get(name) ?? -1

  record.substitutions = book.substitutions.map((one) => {
    const [inId, outId] = [bookPlayer(one.in), bookPlayer(one.out)]
    const sameOf = (state: BookRecord | undefined) =>
      state?.substitutions.find(
        (other) => other.ours && sameIn(record, state, other.in) === inId && sameIn(record, state, other.out) === outId,
      )
    const kept = sameOf(now) ?? sameOf(old)
    const minute = one.minute ?? kept?.minute ?? null

    return {
      in: inId,
      minute,
      ours: true,
      out: outId,
      stoppage: kept && kept.minute === minute ? kept.stoppage : null,
    }
  })
  record.substitutions.push(
    ...(now?.substitutions ?? [])
      .filter((one) => !one.ours)
      .map((one) => ({ ...one, in: sameIn(record, now, one.in)!, out: sameIn(record, now, one.out)! })),
  )

  record.cards = book.cards.map((card) => {
    const player = bookPlayer(card.player)
    const sameOf = (state: BookRecord | undefined) =>
      state?.cards.find(
        (other) => other.ours && other.kind === card.kind && sameIn(record, state, other.appearance) === player,
      )
    const stored = sameOf(now)
    let found: undefined | { minute: null | number; stoppage: null | number } = stored ?? sameOf(old)

    // The page of the season knows a minute of a card of a match that had no line-up.
    if ((first || stored === undefined) && (found?.minute ?? null) === null) {
      const named = unrecorded.find(
        (other) =>
          other.ours && other.kind === card.kind && other.minute !== null && isSameName(other.name, card.player),
      )

      found = named ? { minute: named.minute, stoppage: named.stoppageMinutes } : found
    }

    return {
      appearance: player,
      kind: card.kind,
      minute: found?.minute ?? null,
      ours: true,
      stoppage: found?.stoppage ?? null,
    }
  })
  record.cards.push(
    ...(now?.cards ?? [])
      .filter((one) => !one.ours)
      .map((one) => ({ ...one, appearance: sameIn(record, now, one.appearance)! })),
  )

  // Missed penalties and kicks of a shoot-out stay, as far as their player is in the match.
  const kept = <Item extends { appearance: null | number }>(
    list: (state: BookRecord) => Item[],
    key: (item: Item) => string,
  ): Item[] => {
    const found = new Map<string, Item>()
    const keep = (state: BookRecord, item: Item) => {
      const appearance = item.appearance === null ? null : sameIn(record, state, item.appearance)

      if (appearance !== undefined && !found.has(key(item))) {
        found.set(key(item), { ...item, appearance } as Item)
      }
    }

    for (const item of now ? list(now) : []) {
      keep(now!, item)
    }
    for (const item of old ? list(old) : []) {
      const fitted = item.appearance === null || sameIn(now, old, item.appearance) !== undefined

      if (!fitted) {
        keep(old!, item)
      }
    }

    return [...found.values()]
  }

  record.incidents = kept(
    (state) => state.incidents,
    (one) => `${one.ours}|${one.kind}|${one.minute}|${one.stoppage}`,
  )
  record.shootout = kept(
    (state) => state.shootout,
    (one) => `${one.ours}|${one.round}`,
  )

  // Our missed penalties of a match that had no record are beside it (`match_penalty_misses`),
  // where the site no longer counts them once the match has our line-up.
  for (const miss of misses) {
    const player = miss.ours && miss.minute !== null ? find(record, true, miss.name) : undefined
    const fitted = !first && find(now, true, miss.name) !== undefined

    if (player === undefined || fitted || record.incidents.some((one) => one.ours && one.minute === miss.minute)) {
      continue
    }
    record.incidents.push({
      appearance: player,
      kind: miss.reason === 'gepakt' ? 'strafschop-gestopt' : 'strafschop-gemist',
      minute: miss.minute!,
      ours: true,
      stoppage: miss.stoppageMinutes,
    })
  }

  record.goals = mergeGoals(book, record, now, old, bookNames)

  return record
}

/**
 * The score at half-time: a stored one stays while it agrees with the goals, and goes when it
 * no longer does. With a goal without a minute it only has to fit the result.
 */
export function mergeHalfTime(goals: readonly Goal[], { current, original }: Sources): HalfTime {
  const fits = (half: Match, list: readonly Pick<Goal, 'minute' | 'ours'>[]) => {
    const all = (ours: boolean) => list.filter((goal) => goal.ours === ours).length
    const first = (ours: boolean) => list.filter((goal) => goal.ours === ours && goal.minute! <= 45).length

    return list.every((goal) => goal.minute !== null)
      ? half.halfTimeFor === first(true) && half.halfTimeAgainst === first(false)
      : half.halfTimeFor! <= all(true) && half.halfTimeAgainst! <= all(false)
  }
  const of = (match: Match | undefined) => (match && match.halfTimeFor !== null ? match : undefined)
  const stored = of(current?.match)
  const kept = of(original?.match)
  let found = stored && fits(stored, goals) ? stored : undefined

  if (!found && !stored && kept && current && !fits(kept, current.goals) && fits(kept, goals)) {
    found = kept
  }

  return {
    halfTimeAgainst: found?.halfTimeAgainst ?? null,
    halfTimeFor: found?.halfTimeFor ?? null,
    halfTimeSource: found?.halfTimeSource ?? null,
  }
}

/** What the rules of a record find wrong with the merged record, each as a line for the log. */
export function recordProblems(record: BookRecord, match: Parameters<typeof checkMatchRecord>[1]): string[] {
  const toCheck: RecordToCheck = {
    appearances: record.appearances.map((one, id) => ({ ...one, id })),
    cards: record.cards.map((card) => ({
      appearanceId: card.appearance,
      kind: card.kind,
      minute: card.minute,
      stoppageMinutes: card.stoppage,
    })),
    formations: { opponent: record.formationOpponent, ours: record.formationOurs },
    goals: record.goals.map((goal) => ({
      appearanceId: goal.appearance,
      assistId: goal.assist,
      minute: goal.minute,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      stoppageMinutes: goal.stoppage,
    })),
    incidents: record.incidents.map((one) => ({
      appearanceId: one.appearance,
      kind: one.kind,
      minute: one.minute,
      stoppageMinutes: one.stoppage,
    })),
    opponentComplete: record.opponentComplete,
    shootout: record.shootout.map((kick) => ({
      appearanceId: kick.appearance,
      ours: kick.ours,
      outcome: kick.outcome,
      round: kick.round,
    })),
    status: 'klaar',
    substitutions: record.substitutions.map((one) => ({
      inId: one.in,
      minute: one.minute,
      outId: one.out,
      stoppageMinutes: one.stoppage,
    })),
  }

  return checkMatchRecord(toCheck, match).errors.map((issue) => `rule ${issue.code}: ${issue.message}`)
}

function mergeGoals(
  book: CentenaryBookRecord,
  record: BookRecord,
  now: BookRecord | undefined,
  old: BookRecord | undefined,
  bookNames: ReadonlyMap<string, number>,
): Goal[] {
  const inNow = pairGoals(book.goals, now?.goals)
  const inOld = pairGoals(book.goals, old?.goals)
  const played = (state: BookRecord, index: number) => !unused(state, index)

  return book.goals.map((goal, index) => {
    const stored = inNow[index]
    const kept = inOld[index]
    const before = stored ?? kept
    const minute = goal.minute ?? before?.minute ?? null
    const sameMinute = [stored, kept].find((other) => other !== undefined && other.minute === minute)
    const scoredByUs = goal.ours !== goal.ownGoal

    let appearance: null | number = goal.scorer === null ? null : (bookNames.get(goal.scorer) ?? null)

    if (!scoredByUs) {
      // The scorer of the opponent is in their line-up, which the book doesn't have.
      const source = stored ? now! : old!

      appearance = sameIn(record, source, before?.appearance) ?? null
    }

    // The assist of the stored goal, or the kept one when it did not fit the stored match.
    const assistOf = (from: BookRecord | undefined, one: Goal | undefined) => {
      const found = one && sameIn(record, from, one.assist)

      return found !== undefined && found !== appearance && played(record, found) && !goal.penalty && !goal.ownGoal
        ? found
        : null
    }
    const keptAssistInNow = sameIn(now, old, kept?.assist)
    // It did not fit the stored match when the goal or the player who gave it was not in it.
    const fitted = stored !== undefined && keptAssistInNow !== undefined && played(now!, keptAssistInNow)
    const assist =
      (stored !== undefined && stored.assist !== null) || fitted ? assistOf(now, stored) : assistOf(old, kept)

    return {
      appearance,
      assist,
      minute,
      noAssist: assist === null && (before?.noAssist ?? false),
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      personId: goal.personId ?? before?.personId ?? null,
      player: before?.player ?? goal.player,
      playerId: goal.playerId,
      stoppage: sameMinute?.stoppage ?? null,
      wikipediaPage: before?.wikipediaPage ?? null,
    }
  })
}

/** Pairs each goal of the book with a stored goal of the same scorer, the same minute first. */
function pairGoals(book: readonly GoalKey[], stored: readonly Goal[] = []): (Goal | undefined)[] {
  const pairs: (Goal | undefined)[] = book.map(() => undefined)
  const taken = new Set<Goal>()

  for (const sameMinute of [true, false]) {
    for (const [index, goal] of book.entries()) {
      pairs[index] ??= stored.find((other) => {
        const fits =
          !taken.has(other) &&
          other.ours === goal.ours &&
          other.ownGoal === goal.ownGoal &&
          isSameName(other.player, goal.player) &&
          (!sameMinute || other.minute === goal.minute)

        if (fits) {
          taken.add(other)
        }

        return fits
      })
    }
  }

  return pairs
}
