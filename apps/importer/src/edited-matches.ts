// What the import does with a match the editors filled in (`match_edits`, see issue 272). The
// entry is in `matches` and `match_goals`, and the import judges each part of it on its own,
// the kick-off, the result, the goals and the facts (the spectators, the referee, the stadium
// and the note), because Wikipedia usually has the result long
// before the goals:
//
// - Wikipedia has nothing for the part yet: the entry stays, and nothing is said.
// - Wikipedia has the same: the marker of the part is cleared and the log says that Wikipedia
//   caught up. The part follows Wikipedia from then on.
// - Wikipedia only writes a name of a scorer or the referee shorter or fuller (`isSameName`):
//   there is nothing to decide. The entry and its marker stay, nothing is said, and a change
//   that waited lapses.
// - Wikipedia has something else: the entry stays, and the difference goes in the log and in
//   the warning of the import, once, with both values. The difference is also kept as a change
//   that waits in `match_changes` (once, per part), and the editors are mailed about it
//   (`mailConflicts`). A person decides in the admin or with `pnpm run import:changes`; when
//   nobody does and Wikipedia says the same for seven days, the importer takes Wikipedia over
//   and mails again, in the season that is on only (`hasStood`). When Wikipedia puts the value
//   of the editors back, the change lapses.
//
// The parts without a marker follow Wikipedia as for any match, without the judgement of
// `classify-change.ts`.
//
// The goals of a match with a report (a row in `match_reports`, bezig or klaar) are the
// report's, with or without a marker (issue 1077): a report links each goal to the line-up and
// to an assist, and Wikipedia has neither. So the import never writes them:
//
// - Wikipedia has the same goals: nothing happens. The marker stays and no `match.caught-up` is
//   written. A change that waited lapses.
// - Wikipedia has other goals: the difference waits as a change, with the line in the log and
//   the mail, and it is never taken over after seven days. Only a person decides, and only to
//   keep the report (`decideConflict` refuses the other way); the editors change the report.
import type { Database } from '@fansite/db/client'
import type { Match, MatchEdit, MatchGoal } from '@fansite/db/schema'

import { recordAction } from '@fansite/db/audit-log'
import {
  type Comparison,
  decideConflict,
  encodePartProposal,
  quietReasons,
  resultReadings,
} from '@fansite/db/match-conflicts'
import {
  clearParts,
  describeEntryFacts,
  describeEntryGoals,
  describeEntryKickoff,
  describeEntryResult,
  type FactsFields,
  type GoalFields,
  goalFieldsOf,
  type GoalSnapshot,
  type KickoffFields,
  markedParts,
  type MatchPart,
  type ResultFields,
} from '@fansite/db/match-edits'
import { matchChanges, matchEdits, matches, matchQuotes, matchReports, supporterStories } from '@fansite/db/schema'
import { and, eq, inArray, isNotNull, notInArray } from 'drizzle-orm'

import type { LinkedGoal } from './match-changes.ts'
import type { ReadMatch } from './read-wikipedia.ts'

import { decide, hasStood, noteSeen } from './match-changes.ts'
import { familyNamePrefixes, fold } from './person-name.ts'

/** What Wikipedia says about a part, compared with the entry of the editors. */
export type Verdict = 'different' | 'nothing' | 'same'

/** Why a difference is kept as a change that waits. */
export const conflictReason = 'wijkt af van de invoer van de redactie'

const partNames: Record<MatchPart, { dutch: string; english: string }> = {
  facts: { dutch: 'gegevens', english: 'facts' },
  goals: { dutch: 'doelpunten', english: 'goals' },
  kickoff: { dutch: 'aftrap', english: 'kick-off' },
  result: { dutch: 'uitslag', english: 'result' },
}

/** Words of a family name that no initial fits, besides `familyNamePrefixes`. */
const otherPrefixes = new Set(["'s", "'t", 'aan', 'bij', 'het', 'in', 'op', 'uit'])

/** A word of a name, as `isSameName` compares it. */
type Word = { initial: boolean; key: string; prefix: boolean }

/**
 * Handles one match with an entry or a report: judges its four parts, writes what the log and
 * the warning need and clears the markers of the parts Wikipedia caught up with. The caller
 * makes the match the entry where a marker stays and Wikipedia where there is none
 * (`mergeEntry`). It returns the parts that stay the entry's, and the warnings for the import.
 * With `hasReport` the goals are judged and kept whatever the marker says, and `edit` may be
 * missing.
 */
export async function importEditedMatch(
  db: Pick<Database, 'delete' | 'insert' | 'select' | 'update'>,
  {
    before,
    edit,
    hasReport,
    storedGoals,
    wikipedia,
    wikipediaGoals,
  }: {
    before: Match
    edit: MatchEdit | undefined
    hasReport: boolean
    storedGoals: MatchGoal[]
    wikipedia: ReadMatch
    wikipediaGoals: LinkedGoal[]
  },
  now: Date,
): Promise<{ keep: MatchPart[]; warnings: string[] }> {
  const warnings: string[] = []
  const goalsOfWikipedia: GoalFields[] = wikipediaGoals.map((goal) => ({ ...goal }))
  const judged: Partial<Record<MatchPart, { entry: string; verdict: Verdict; wikipedia: string }>> = {}

  if (edit?.kickoffEdited) {
    judged.kickoff = {
      entry: describeEntryKickoff(before),
      verdict: judgeKickoff(before, wikipedia),
      wikipedia: describeEntryKickoff(wikipedia),
    }
  }
  if (edit?.resultEdited) {
    judged.result = {
      entry: describeEntryResult(before),
      verdict: judgeResult(before, wikipedia),
      wikipedia: describeEntryResult({ ...wikipedia, opponent: before.opponent }),
    }
  }
  if (edit?.factsEdited) {
    judged.facts = {
      entry: describeEntryFacts(before),
      verdict: judgeFacts(before, wikipedia),
      wikipedia: describeEntryFacts(wikipedia),
    }
  }
  if (edit?.goalsEdited || hasReport) {
    const stored = storedGoals.map(goalFieldsOf)
    const verdict = judgeGoals(stored, goalsOfWikipedia)

    judged.goals = {
      entry: describeEntryGoals(stored),
      // The goals of a report never follow Wikipedia, so the same goals are no news either.
      verdict: hasReport && verdict === 'same' ? 'nothing' : verdict,
      wikipedia: describeEntryGoals(goalsOfWikipedia),
    }
  }

  const caughtUp: MatchPart[] = []
  const takenOver: MatchPart[] = []
  const reported: Partial<Record<MatchPart, null | string>> = {}
  const waiting = new Map(
    (
      await db
        .select()
        .from(matchChanges)
        .where(
          and(
            eq(matchChanges.matchId, before.id),
            eq(matchChanges.status, 'pending'),
            isNotNull(matchChanges.part),
            // A difference between two sources has its own rules: only a person decides it.
            notInArray(matchChanges.reason, [...quietReasons]),
          ),
        )
    ).map((change) => [change.part as MatchPart, change]),
  )

  for (const part of ['kickoff', 'result', 'goals', 'facts'] as const) {
    const found = judged[part]

    if (found === undefined) {
      continue
    }

    const previous =
      edit === undefined
        ? null
        : {
            facts: edit.reportedFacts,
            goals: edit.reportedGoals,
            kickoff: edit.reportedKickoff,
            result: edit.reportedResult,
          }[part]
    // The goals of a report are never taken over by the import.
    const ofReport = part === 'goals' && hasReport
    const pending = waiting.get(part)

    if (found.verdict === 'same') {
      caughtUp.push(part)
      await recordAction(
        db,
        {
          action: 'match.caught-up',
          detail: clean(
            `${capital(partNames[part].dutch)}: Wikipedia heeft nu hetzelfde als de invoer: ${found.wikipedia}${pending === undefined ? '' : '. De afwijking is vervallen.'}`,
          ),
          itemId: before.id,
          reason: `Wikipedia heeft de ${partNames[part].dutch} van de wedstrijd overgenomen`,
          userId: null,
        },
        now,
      )
      if (pending !== undefined) {
        await decide(db, pending, 'rejected', 'reverted', now)
      }
    } else if (found.verdict === 'different') {
      const proposal = encodePartProposal(
        part,
        { goals: snapshotsOf(wikipediaGoals), match: wikipedia },
        part === 'goals'
          ? compareGoals(storedGoals.map(goalFieldsOf), goalsOfWikipedia)
          : part === 'facts'
            ? compareFacts(before, wikipedia)
            : undefined,
      )

      const reading = pending && resultReadings(pending).find(({ newValue }) => newValue === found.wikipedia)

      if (pending !== undefined && reading !== undefined) {
        // The difference that waits is still on the page: see it again, and take Wikipedia over
        // when it has stood for seven days in the season that is on and nobody decided. The
        // texts are written again, so a row from before #2375 names the home club first.
        await db
          .update(matchChanges)
          .set({ newValue: found.wikipedia, oldValue: reading.oldValue, proposal })
          .where(eq(matchChanges.id, pending.id))
        await noteSeen(db, pending, now)

        if (
          !ofReport &&
          hasStood(pending, now) &&
          (await decideConflict(
            db,
            pending.id,
            {
              kind: 'take-over',
              reason: 'Niemand besliste in zeven dagen, dus de import nam Wikipedia over',
              resolution: 'stood',
              userId: null,
            },
            now,
          )) === 'done'
        ) {
          takenOver.push(part)
        } else if (part === 'result' && edit !== undefined && previous !== found.wikipedia) {
          // What was reported follows the row, or a rejection would not be recognised.
          reported.result = found.wikipedia
        }

        continue
      }
      if (pending !== undefined) {
        await decide(db, pending, 'rejected', 'replaced', now)
      }
      // Without a row in `match_edits` nothing remembers what was reported, so the changes do.
      const said =
        edit === undefined
          ? await hasDecided(db, before.id, part, found.wikipedia)
          : previous === found.wikipedia || (await saidBefore(db, before.id, part, previous, found.wikipedia))

      if (!said) {
        reported[part] = found.wikipedia
        await recordAction(
          db,
          {
            action: 'match.differs',
            detail: clean(
              `${capital(partNames[part].dutch)}: onze invoer: ${found.entry}; Wikipedia: ${found.wikipedia}`,
            ),
            itemId: before.id,
            reason: `Wikipedia wijkt af van de invoer van de redactie (${partNames[part].dutch})`,
            userId: null,
          },
          now,
        )
        warnings.push(
          `held, ${before.round} (${before.competition}): Wikipedia differs from the entry of the editors in the ${partNames[part].english}: ours ${found.entry}, Wikipedia ${found.wikipedia}`,
        )
        await keepDifference(db, before, part, found, proposal, now)
      } else if (!(await hasDecided(db, before.id, part, found.wikipedia))) {
        // Reported before there were changes for it: keep it now, without saying it again.
        await keepDifference(db, before, part, found, proposal, now)
      }
    } else {
      if (previous !== null) {
        // Wikipedia took its different value back, so the next difference is news again.
        reported[part] = null
      }
      if (pending !== undefined) {
        await decide(db, pending, 'rejected', 'reverted', now)
      }
    }
  }

  // The reported values are written before the markers go, because clearing the last marker
  // removes the row.
  if (edit !== undefined && Object.keys(reported).length > 0) {
    await db
      .update(matchEdits)
      .set({
        ...('facts' in reported ? { reportedFacts: reported.facts } : {}),
        ...('goals' in reported ? { reportedGoals: reported.goals } : {}),
        ...('kickoff' in reported ? { reportedKickoff: reported.kickoff } : {}),
        ...('result' in reported ? { reportedResult: reported.result } : {}),
      })
      .where(eq(matchEdits.matchId, before.id))
  }
  if (caughtUp.length > 0) {
    // Taking a part over cleared its marker already, so read the row as it is now.
    const [current] = await db.select().from(matchEdits).where(eq(matchEdits.matchId, before.id))

    if (current !== undefined) {
      await clearParts(db, current, caughtUp)
    }
  }

  const marked = edit === undefined ? [] : markedParts(edit)
  const kept: MatchPart[] = hasReport && !marked.includes('goals') ? [...marked, 'goals'] : marked

  return { keep: kept.filter((part) => !caughtUp.includes(part) && !takenOver.includes(part)), warnings }
}

/**
 * Whether two names are the same (issue 2158), without capitals and accents: they are equal, or
 * the shorter one is the end of the longer one in whole words, such as "Berg" for "Kees van der
 * Berg". An initial with a period fits a given name that begins with its letter, also the first
 * of two, never a word such as "van" or the last word of a name.
 */
export function isSameName(one: string, other: string): boolean {
  const [short, long] = [wordsOf(one), wordsOf(other)].toSorted((a, b) => a.length - b.length) as [Word[], Word[]]
  const fits = (initial: Word, word: Word) => initial.initial && !word.prefix && word.key.startsWith(initial.key)
  let at = long.length

  // From the last word to the first, so the family names are compared first.
  return short.length === 0
    ? long.length === 0
    : short.toReversed().every((word, fromEnd) => {
        // "T." and "'t" have the same letter, but are not the same word.
        const equal = (against: Word) =>
          word.key === against.key && !(word.initial && against.prefix) && !(against.initial && word.prefix)
        const same = (against: Word) => equal(against) || (fromEnd > 0 && (fits(word, against) || fits(against, word)))

        at -= 1
        // An initial passes over the other given names of the longer name.
        while (fromEnd > 0 && word.initial && at > 0 && !same(long[at]!) && !long[at]!.prefix) {
          at -= 1
        }

        return at >= 0 && same(long[at]!)
      })
}

/**
 * Whether the facts of the entry are what Wikipedia says. Wikipedia says nothing about a fact
 * it lacks, so only a fact it has can differ from the entry. A referee whose name is written
 * another way, such as shorter (`isSameName`), is no difference, but not the same either: the
 * entry stays. The same goes for the mark neutral ground (#1855): the import sets it by a rule,
 * so an entry with another value is never a difference to decide, but it is not caught up with
 * either, or the import would take the editors' mark away.
 */
export function judgeFacts(entry: FactsFields, wikipedia: FactsFields): Verdict {
  const keys = ['attendance', 'note', 'referee', 'stadium'] as const

  if (keys.every((key) => entry[key] === wikipedia[key]) && (entry.neutral ?? false) === (wikipedia.neutral ?? false)) {
    return 'same'
  }

  const sameReferee =
    entry.referee !== null && wikipedia.referee !== null && isSameName(entry.referee, wikipedia.referee)
  const differs = keys.some(
    (key) => wikipedia[key] !== null && wikipedia[key] !== entry[key] && !(key === 'referee' && sameReferee),
  )

  return differs ? 'different' : 'nothing'
}

/**
 * Whether the goals of the entry are the goals Wikipedia names, or Wikipedia names none yet.
 * The order of two goals in the same minute does not matter. A goal of one of our players is
 * the same when it has the same player, every other goal when it has the same name in any case.
 * Goals that differ only in how a name is written, such as shorter (`isSameName`), are no news:
 * 'nothing', so the entry stays.
 */
export function judgeGoals(entry: GoalFields[], wikipedia: GoalFields[]): Verdict {
  const momentOf = (goal: GoalFields) =>
    [goal.ours ? 1 : 0, goal.minute, goal.stoppageMinutes ?? '', goal.ownGoal ? 1 : 0, goal.penalty ? 1 : 0].join('|')
  const keyOf = (goal: GoalFields) =>
    `${momentOf(goal)}|${goal.playerId === null ? `n:${goal.player.toLocaleLowerCase('nl')}` : `p:${goal.playerId}`}`
  const sorted = (goals: GoalFields[]) => goals.map(keyOf).toSorted()

  if (JSON.stringify(sorted(entry)) === JSON.stringify(sorted(wikipedia))) {
    return 'same'
  }

  const fits = (one: GoalFields, other: GoalFields) =>
    momentOf(one) === momentOf(other) &&
    (one.playerId !== null && other.playerId !== null
      ? one.playerId === other.playerId
      : isSameName(one.player, other.player))

  return wikipedia.length === 0 || pairsOff(entry, wikipedia, fits) ? 'nothing' : 'different'
}

/** Whether the kick-off of the entry is what Wikipedia says, or Wikipedia has no time yet. */
export function judgeKickoff(entry: KickoffFields, wikipedia: KickoffFields): Verdict {
  if (
    entry.kickoffAt?.getTime() === wikipedia.kickoffAt?.getTime() &&
    entry.dateText === wikipedia.dateText &&
    entry.matchDate === wikipedia.matchDate
  ) {
    return 'same'
  }

  return wikipedia.kickoffAt === null && entry.kickoffAt !== null ? 'nothing' : 'different'
}

/** Whether the result of the entry is what Wikipedia says, or Wikipedia has no result yet. */
export function judgeResult(entry: ResultFields, wikipedia: ResultFields): Verdict {
  if (
    entry.status === wikipedia.status &&
    entry.goalsFor === wikipedia.goalsFor &&
    entry.goalsAgainst === wikipedia.goalsAgainst &&
    entry.extraTime === wikipedia.extraTime &&
    entry.penaltiesFor === wikipedia.penaltiesFor &&
    entry.penaltiesAgainst === wikipedia.penaltiesAgainst &&
    entry.afterNinetyFor === wikipedia.afterNinetyFor &&
    entry.afterNinetyAgainst === wikipedia.afterNinetyAgainst
  ) {
    return 'same'
  }

  return wikipedia.status === 'scheduled' ? 'nothing' : 'different'
}

/** Keeps a part of the match as the entry has it, on top of what Wikipedia says. */
export function mergeEntry(before: Match, wikipedia: ReadMatch, keep: MatchPart[]): ReadMatch {
  const merged: ReadMatch = {
    ...wikipedia,
    ...(keep.includes('kickoff')
      ? { dateText: before.dateText, kickoffAt: before.kickoffAt, matchDate: before.matchDate }
      : {}),
    ...(keep.includes('result')
      ? {
          afterNinetyAgainst: before.afterNinetyAgainst,
          afterNinetyFor: before.afterNinetyFor,
          extraTime: before.extraTime,
          goalsAgainst: before.goalsAgainst,
          goalsFor: before.goalsFor,
          penaltiesAgainst: before.penaltiesAgainst,
          penaltiesFor: before.penaltiesFor,
          status: before.status,
        }
      : {}),
    ...(keep.includes('facts')
      ? {
          attendance: before.attendance,
          neutral: before.neutral,
          note: before.note,
          referee: before.referee,
          stadium: before.stadium,
        }
      : {}),
  }

  // Only a played match has a number of spectators, whatever the entry says about the status.
  return merged.status === 'played' ? merged : { ...merged, attendance: null }
}

/** The rows of `match_edits` of the matches of this season, by the number of the match. */
export async function readEdits(db: Pick<Database, 'select'>, season: string): Promise<Map<number, MatchEdit>> {
  const ids = (await db.select({ id: matches.id }).from(matches).where(eq(matches.season, season))).map((row) => row.id)

  if (ids.length === 0) {
    return new Map()
  }

  return new Map(
    (await db.select().from(matchEdits).where(inArray(matchEdits.matchId, ids))).map((edit) => [edit.matchId, edit]),
  )
}

/**
 * The matches of this season that an editor gave a link to the thread of the forum or a quote
 * of a forum member (#2187), and those with a story of a fan (#2230). The import never removes
 * such a match, because the quotes and the stories go with it.
 */
export async function readQuoted(db: Pick<Database, 'select'>, season: string): Promise<Set<number>> {
  const withQuotes = await db
    .select({ id: matchQuotes.matchId })
    .from(matchQuotes)
    .innerJoin(matches, eq(matchQuotes.matchId, matches.id))
    .where(eq(matches.season, season))
  const withStories = await db
    .select({ id: matches.id })
    .from(supporterStories)
    .innerJoin(matches, eq(supporterStories.matchId, matches.id))
    .where(eq(matches.season, season))
  const withThread = await db
    .select({ id: matches.id })
    .from(matches)
    .where(and(eq(matches.season, season), isNotNull(matches.forumThread)))

  return new Set([...withQuotes, ...withStories, ...withThread].map((row) => row.id))
}

/** The matches of this season that have a report, bezig or klaar. */
export async function readReported(db: Pick<Database, 'select'>, season: string): Promise<Set<number>> {
  const rows = await db
    .select({ id: matchReports.matchId })
    .from(matchReports)
    .innerJoin(matches, eq(matchReports.matchId, matches.id))
    .where(eq(matches.season, season))

  return new Set(rows.map((row) => row.id))
}

function capital(text: string): string {
  return `${text.slice(0, 1).toLocaleUpperCase('nl')}${text.slice(1)}`
}

/** A text for the log: no control characters, one line. */
function clean(text: string): string {
  return text.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').trim()
}

/**
 * The facts of both sides for the table of what differs, with the referee as the entry has it.
 */
function compareFacts(entry: FactsFields, wikipedia: FactsFields): Comparison {
  const pick = ({ attendance, note, referee, stadium }: FactsFields) => ({ attendance, note, referee, stadium })
  const sameReferee =
    entry.referee !== null && wikipedia.referee !== null && isSameName(entry.referee, wikipedia.referee)

  return {
    entry: pick(entry),
    part: 'facts',
    wikipedia: { ...pick(wikipedia), ...(sameReferee ? { referee: entry.referee } : {}) },
  }
}

/**
 * The goals of both sides for the table of what differs (#2851). A scorer of Wikipedia who is
 * the same player as one of the entry is written as the entry writes it. A short name that fits
 * two scorers of the entry stays as Wikipedia writes it, unless the minute tells them apart.
 */
function compareGoals(entry: GoalFields[], wikipedia: GoalFields[]): Comparison {
  const trimmed = (goal: GoalFields): GoalFields => ({
    minute: goal.minute,
    ours: goal.ours,
    ownGoal: goal.ownGoal,
    penalty: goal.penalty,
    player: goal.player,
    playerId: goal.playerId,
    stoppageMinutes: goal.stoppageMinutes,
  })
  const same = (one: GoalFields, other: GoalFields) =>
    one.playerId !== null && other.playerId !== null
      ? one.playerId === other.playerId
      : isSameName(one.player, other.player)

  return {
    entry: entry.map(trimmed),
    part: 'goals',
    wikipedia: wikipedia.map((goal) => {
      const fitting = entry.filter((one) => same(one, goal))
      const atMinute = fitting.filter((one) => one.minute === goal.minute)
      const names = new Set((atMinute.length > 0 ? atMinute : fitting).map((one) => one.player))
      const [player] = names

      return names.size === 1 && player !== undefined ? { ...trimmed(goal), player } : trimmed(goal)
    }),
  }
}

/** Whether a change for this part and this value of Wikipedia exists, decided or not. */
async function hasDecided(db: Pick<Database, 'select'>, matchId: number, part: MatchPart, wikipedia: string) {
  const rows = await changesOf(db, matchId, part)

  return rows.some((row) => resultReadings(row).some(({ newValue }) => newValue === wikipedia))
}

/** The changes of one part of a match, decided or not. */
const changesOf = (db: Pick<Database, 'select'>, matchId: number, part: MatchPart) =>
  db
    .select()
    .from(matchChanges)
    .where(and(eq(matchChanges.matchId, matchId), eq(matchChanges.part, part)))

/** Whether a word, in lower case, is a word before a family name, such as "van" or "'t". */
function isPrefix(word: string): boolean {
  return familyNamePrefixes.has(word) || otherPrefixes.has(word)
}

/** Keeps a difference as a change that waits, for the editors to decide. */
async function keepDifference(
  db: Pick<Database, 'insert'>,
  match: Match,
  part: MatchPart,
  found: { entry: string; wikipedia: string },
  proposal: string,
  now: Date,
) {
  await db.insert(matchChanges).values({
    changed: partNames[part].dutch,
    class: 'suspicious',
    competition: match.competition,
    firstSeenAt: now,
    lastSeenAt: now,
    matchId: match.id,
    newValue: found.wikipedia,
    oldValue: found.entry,
    part,
    proposal,
    reason: conflictReason,
    round: match.round,
    season: match.season,
    status: 'pending',
  })
}

/**
 * Whether each item of one list fits exactly one item of the other, and none is left over. A
 * short name can fit two goals, so an earlier pair moves to another item when that helps.
 */
function pairsOff<Item>(one: Item[], other: Item[], fits: (a: Item, b: Item) => boolean): boolean {
  const takenBy = new Map<number, number>()
  const place = (index: number, tried: Set<number>): boolean =>
    other.some((item, at) => {
      if (tried.has(at) || !fits(one[index]!, item)) {
        return false
      }
      tried.add(at)

      const holder = takenBy.get(at)

      if (holder !== undefined && !place(holder, tried)) {
        return false
      }
      takenBy.set(at, index)

      return true
    })

  return one.length === other.length && one.every((_, index) => place(index, new Set()))
}

/**
 * Whether what was reported before, as `match_edits` keeps it, is this value of Wikipedia in
 * the order of before #2375. The change kept for that report tells which order it is in.
 */
async function saidBefore(
  db: Pick<Database, 'select'>,
  matchId: number,
  part: MatchPart,
  previous: null | string | undefined,
  wikipedia: string,
) {
  if (part !== 'result' || typeof previous !== 'string') {
    return false
  }

  const rows = await changesOf(db, matchId, part)

  return rows.some(
    (row) => row.newValue === previous && resultReadings(row).some(({ newValue }) => newValue === wikipedia),
  )
}

/** The goals of Wikipedia as `match_goals` keeps them. */
function snapshotsOf(goals: LinkedGoal[]): GoalSnapshot[] {
  return goals.map(({ playerPage, ...goal }) => ({ ...goal, wikipediaPage: playerPage }))
}

/** The words of a name. A period ends a word, so "K.J." is two initials. */
function wordsOf(name: string): Word[] {
  return (name.match(/[^\s.]+\.?/gu) ?? [])
    .map((word) => ({
      initial: word.endsWith('.') && fold(word).length === 1,
      key: fold(word),
      prefix: isPrefix(word.toLowerCase().replaceAll('’', "'")),
    }))
    .filter((word) => word.key !== '')
}
