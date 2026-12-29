import { formatNumber } from '@fansite/design-system/number'

// What differs between an entry of the editors and Wikipedia, as rows of a table (#2851): one
// row for each difference, so nobody has to compare two full lines. The mail shows them; the
// page of a match in the admin can show the same (#2854).
import type { ComparedFacts, ComparedGoal } from './match-conflicts.ts'
import type { MatchChange } from './schema.ts'

import { decodePartProposal, partLabels } from './match-conflicts.ts'
import { describeEntryFacts, describeEntryGoals } from './match-edits.ts'

/** The heads of the columns of the table. */
export const conflictColumns = ['Verschil', 'Onze invoer', 'Wikipedia'] as const

/** What differs, the value of the entry and the value of Wikipedia. */
export type ConflictRow = [what: string, entry: string, wikipedia: string]

/**
 * The rows of a difference, and for goals and facts that are split the full lines of both
 * sides. A difference that can't be split, such as one from before #2851, is one row with both
 * full values and no full lines, and so is a result or a kick-off.
 */
export function conflictRows(change: Pick<MatchChange, 'newValue' | 'oldValue' | 'part' | 'proposal'>): {
  lines?: { entry: string; wikipedia: string }
  rows: ConflictRow[]
} {
  const { part } = change
  const label = part === null ? '' : capital(partLabels[part])
  const whole: ConflictRow[] = [[label, change.oldValue, change.newValue ?? 'niets']]

  if (part !== 'goals' && part !== 'facts') {
    return { rows: whole }
  }

  const compare = decodePartProposal(change.proposal)
  const found = compare?.part === 'goals' || compare?.part === 'facts' ? compare.compare : undefined

  // The one row holds the full values, so lines under it would say them again (#2868).
  if (found === undefined || found.part !== part) {
    return { rows: whole }
  }

  const rows = found.part === 'goals' ? goalRows(found.entry, found.wikipedia) : factRows(found.entry, found.wikipedia)
  const describe = (side: 'entry' | 'wikipedia') =>
    found.part === 'goals' ? describeEntryGoals(found[side]) : describeEntryFacts(found[side])

  // Two players who are written the same would give a row that shows no difference.
  if (rows.length === 0 || rows.some(([, ours, theirs]) => ours === theirs)) {
    return { rows: whole }
  }

  return { lines: { entry: describe('entry'), wikipedia: describe('wikipedia') }, rows }
}

const facts = [
  ['attendance', 'Toeschouwers'],
  ['referee', 'Scheidsrechter'],
  ['stadium', 'Stadion'],
  ['note', 'Opmerking'],
] as const

/** A row for each fact that differs. A fact that Wikipedia doesn't name is no difference. */
function factRows(entry: ComparedFacts, wikipedia: ComparedFacts): ConflictRow[] {
  const show = (value: null | number | string) =>
    value === null ? 'geen' : typeof value === 'number' ? formatNumber(value) : value

  return facts.flatMap(([key, label]): ConflictRow[] =>
    wikipedia[key] === null || wikipedia[key] === entry[key] ? [] : [[label, show(entry[key]), show(wikipedia[key])]],
  )
}

const sameMinute = (one: ComparedGoal, other: ComparedGoal) =>
  one.minute === other.minute && one.stoppageMinutes === other.stoppageMinutes

/** The same player by number, or else by name, as the importer judges the goals. */
const samePlayer = (one: ComparedGoal, other: ComparedGoal) =>
  one.playerId !== null && other.playerId !== null
    ? one.playerId === other.playerId
    : one.player.toLocaleLowerCase('nl') === other.player.toLocaleLowerCase('nl')

function capital(text: string): string {
  return `${text.slice(0, 1).toLocaleUpperCase('nl')}${text.slice(1)}`
}

/** What of two goals differs, in the words of the first column. */
function differences(one: ComparedGoal, other: ComparedGoal): string[] {
  return [
    sameMinute(one, other) ? undefined : 'minuut',
    samePlayer(one, other) ? undefined : 'doelpuntenmaker',
    one.penalty === other.penalty && one.ownGoal === other.ownGoal ? undefined : 'soort',
    one.ours === other.ours ? undefined : 'ploeg',
  ].filter((what) => what !== undefined)
}

/**
 * The rows of the goals. Equal goals drop out. The others pair up, the most alike first: a
 * shared player counts for more than a shared minute, and a shared minute for more than the
 * same club. Two goals with no player and no minute in common are one goal only when both sides
 * have as many goals. A goal left over is missing on the other side. The rows follow the
 * minute.
 */
function goalRows(entry: ComparedGoal[], wikipedia: ComparedGoal[]): ConflictRow[] {
  const ours = new Set(entry)
  const theirs = new Set(wikipedia)

  for (const one of ours) {
    const equal = [...theirs].find((other) => differences(one, other).length === 0)

    if (equal !== undefined) {
      ours.delete(one)
      theirs.delete(equal)
    }
  }

  const score = (one: ComparedGoal, other: ComparedGoal) =>
    (samePlayer(one, other) ? 4 : 0) + (sameMinute(one, other) ? 2 : 0) + (one.ours === other.ours ? 1 : 0)
  const least = entry.length === wikipedia.length ? 0 : 2
  const candidates = [...ours]
    .flatMap((one) => [...theirs].map((other) => ({ one, other, score: score(one, other) })))
    .filter((candidate) => candidate.score >= least)
    .toSorted((a, b) => b.score - a.score)
  const found: { at: ComparedGoal; row: ConflictRow }[] = []
  const show = (goal: ComparedGoal) => describeEntryGoals([goal])

  for (const { one, other } of candidates) {
    if (ours.has(one) && theirs.has(other)) {
      ours.delete(one)
      theirs.delete(other)
      found.push({ at: one, row: [capital(differences(one, other).join(', ')), show(one), show(other)] })
    }
  }

  found.push(
    ...[...ours].map((goal) => ({ at: goal, row: ['Ontbrekend doelpunt', show(goal), 'geen'] as ConflictRow })),
    ...[...theirs].map((goal) => ({ at: goal, row: ['Ontbrekend doelpunt', 'geen', show(goal)] as ConflictRow })),
  )

  const moment = (goal: ComparedGoal) => (goal.minute ?? 999) * 100 + (goal.stoppageMinutes ?? 0)

  return found.toSorted((a, b) => moment(a.at) - moment(b.at)).map(({ row }) => row)
}
