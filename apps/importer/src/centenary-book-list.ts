// The list of what the centenary book replaces (`--book-list`): one line for each value of a
// match that the step `jubileumboek` replaced or took away, as a CSV file for each season. It
// compares the match as it was before the book (`match_book_originals`) with what the run
// leaves, so it stays complete on a later run.
import { lineUpSize } from '@fansite/shared/match-record'
import { formatTime } from '@fansite/shared/time'

import type { MatchState } from './centenary-book-originals.ts'

/** What a value that went away gets as its new value. */
export const notInTheBook = 'staat niet in het boek'

export type BookListLine = {
  date: string
  /** Whether an editor had entered the old value. */
  editors: boolean
  field: string
  home: boolean
  newValue: string
  oldValue: string
  opponent: string
}

/** A field of a match in the words of the list, with its values in a state. */
type Field = {
  /** Whether an editor entered the value of this field in the state. */
  entered: (state: MatchState) => boolean
  name: string
  values: (state: MatchState) => Item[]
}

/** The values of one field: the single values, and the events that are paired by `keys`. */
type Item = { keys: string[]; text: string }

const single = (text: null | string): Item[] => (text === null || text === '' ? [] : [{ keys: [''], text }])

/**
 * A score with the home club first, as everywhere, with a dash that no spreadsheet reads as a
 * date.
 */
const score = (home: boolean, ours: null | number, theirs: null | number) => {
  if (ours === null || theirs === null) {
    return null
  }

  return home ? `${ours}–${theirs}` : `${theirs}–${ours}`
}

const editorsMatch = (state: MatchState) => state.match.dataSource === 'redactie'
const marked = (part: 'factsEdited' | 'goalsEdited' | 'kickoffEdited' | 'resultEdited') => (state: MatchState) =>
  editorsMatch(state) || state.edit?.[part] === true
const savedRecord = (state: MatchState) => editorsMatch(state) || (state.record?.savedBy ?? null) !== null

const side = (ours: boolean) => (ours ? '' : ' tegenstander')

/** The name of an appearance of the state, by its id. */
const nameOf = (state: MatchState, id: null | number) =>
  state.appearances.find((one) => one.id === id)?.sourceName ?? '?'

const minuteOf = (minute: null | number, stoppage: null | number) =>
  minute === null ? '' : `${minute}${stoppage === null ? '' : `+${stoppage}`}’`

const join = (...parts: (false | string)[]) => parts.filter((part) => part !== false && part !== '').join(' ')

/** Whether the record counts, so the cards of Wikipedia without a record are gone. */
const counts = (state: MatchState) =>
  state.match.status === 'played' && state.appearances.filter((one) => one.ours && one.starter).length === lineUpSize

/**
 * The cards of a match: those of its record, and when that doesn't count also those of
 * Wikipedia, since the site shows both kinds of figures. A card that is in both is one.
 */
const cardsOf = (state: MatchState) => {
  const recorded = state.cards.map((card) => ({
    ...card,
    name: nameOf(state, card.appearanceId),
    personId: state.appearances.find((one) => one.id === card.appearanceId)?.personId ?? null,
  }))

  if (counts(state)) {
    return recorded
  }

  const unmatched = [...recorded]
  const others = state.unrecordedCards.filter((card) => {
    const same = unmatched.findIndex(
      (one) =>
        one.ours === card.ours &&
        one.kind === card.kind &&
        // The sources may spell a name differently, so the person decides where both know it.
        (one.name === card.name || (card.personId !== null && one.personId === card.personId)),
    )

    if (same !== -1) {
      unmatched.splice(same, 1)
    }

    return same === -1
  })

  return [...recorded, ...others]
}

/**
 * The players of one side, paired by name: a player who moves between the line-up and the
 * bench has one line.
 */
const playersOf = (ours: boolean): Field => ({
  entered: savedRecord,
  name: `speler${side(ours)}`,
  values: (state) =>
    state.appearances
      .filter((one) => one.ours === ours)
      .map((one) => {
        const notes = [
          one.starter ? 'basisspeler' : 'wisselspeler',
          ...(one.shirtNumber === null ? [] : [`nummer ${one.shirtNumber}`]),
          ...(one.captain ? ['aanvoerder'] : []),
        ]

        return { keys: [one.sourceName], text: `${one.sourceName} (${notes.join(', ')})` }
      }),
})

const fields: readonly Field[] = [
  { entered: marked('kickoffEdited'), name: 'datum', values: (state) => single(state.match.matchDate) },
  {
    entered: marked('kickoffEdited'),
    name: 'aftraptijd',
    values: ({ match }) => single(match.kickoffAt === null ? match.dateText : formatTime(match.kickoffAt)),
  },
  {
    entered: marked('resultEdited'),
    name: 'uitslag',
    values: ({ match }) => single(score(match.home, match.goalsFor, match.goalsAgainst)),
  },
  {
    entered: marked('resultEdited'),
    name: 'verlenging',
    values: ({ match }) => {
      const afterNinety = score(match.home, match.afterNinetyFor, match.afterNinetyAgainst)

      if (match.status !== 'played') {
        return []
      }

      return single(match.extraTime ? `ja${afterNinety === null ? '' : ` (na 90 minuten ${afterNinety})`}` : 'nee')
    },
  },
  {
    entered: marked('resultEdited'),
    name: 'strafschoppen',
    values: ({ match }) => single(score(match.home, match.penaltiesFor, match.penaltiesAgainst)),
  },
  {
    entered: (state) => editorsMatch(state) || state.match.halfTimeSource === 'redactie',
    name: 'ruststand',
    values: ({ match }) => single(score(match.home, match.halfTimeFor, match.halfTimeAgainst)),
  },
  { entered: marked('factsEdited'), name: 'scheidsrechter', values: ({ match }) => single(match.referee) },
  {
    entered: marked('factsEdited'),
    name: 'toeschouwers',
    values: ({ match }) => single(match.attendance === null ? null : String(match.attendance)),
  },
  {
    entered: savedRecord,
    name: 'formatie',
    values: ({ record }) => single(record?.formationOurs ?? null),
  },
  {
    entered: savedRecord,
    name: 'formatie tegenstander',
    values: ({ record }) => single(record?.formationOpponent ?? null),
  },
  playersOf(true),
  playersOf(false),
  {
    entered: savedRecord,
    name: 'wissel',
    values: (state) =>
      state.substitutions.map((one) => {
        const [comesOn, goesOff] = [nameOf(state, one.appearanceInId), nameOf(state, one.appearanceOutId)]

        return {
          keys: [`${one.ours}|${comesOn}|${goesOff}`, `${one.ours}|${goesOff}`, `${one.ours}|${comesOn}`],
          text: join(
            `${comesOn} voor ${goesOff}`,
            minuteOf(one.minute, one.stoppageMinutes),
            !one.ours && '(tegenstander)',
          ),
        }
      }),
  },
  {
    entered: (state) => marked('goalsEdited')(state) || savedRecord(state),
    name: 'doelpunt',
    values: (state) =>
      state.goals.map((goal) => {
        const assist = goal.assistAppearanceId === null ? null : nameOf(state, goal.assistAppearanceId)
        const notes = [
          !goal.ours && 'tegenstander',
          goal.ownGoal && 'eigen doelpunt',
          goal.penalty && 'strafschop',
          assist !== null && `assist ${assist}`,
          goal.noAssist && 'geen assist',
        ].filter((note) => note !== false)

        return {
          keys: [
            `${goal.ours}|${goal.sourceName}|${goal.minute}`,
            `${goal.ours}|${goal.sourceName}`,
            `${goal.ours}|${goal.minute ?? `none ${goal.sourceName}`}`,
          ],
          text: join(
            goal.sourceName,
            minuteOf(goal.minute, goal.stoppageMinutes),
            notes.length > 0 && `(${notes.join(', ')})`,
          ),
        }
      }),
  },
  {
    entered: savedRecord,
    name: 'kaart',
    values: (state) =>
      cardsOf(state).map((card) => ({
        keys: [`${card.ours}|${card.name}|${card.kind}`, `${card.ours}|${card.name}`],
        text: join(card.name, card.kind, minuteOf(card.minute, card.stoppageMinutes), !card.ours && '(tegenstander)'),
      })),
  },
  {
    entered: savedRecord,
    name: 'gemiste strafschop',
    values: (state) =>
      state.incidents.map((one) => {
        const name = nameOf(state, one.appearanceId)

        return {
          keys: [`${one.ours}|${name}|${one.kind}|${one.minute}`],
          text: join(
            name,
            minuteOf(one.minute, one.stoppageMinutes),
            one.kind === 'strafschop-gestopt' && '(gestopt)',
            !one.ours && '(tegenstander)',
          ),
        }
      }),
  },
  {
    entered: savedRecord,
    name: 'strafschoppenserie',
    values: (state) =>
      state.shootoutKicks.map((kick) => ({
        keys: [`${kick.ours}|${kick.round}`],
        text: join(
          `ronde ${kick.round}:`,
          kick.appearanceId === null ? 'onbekend' : nameOf(state, kick.appearanceId),
          kick.outcome,
          !kick.ours && '(tegenstander)',
        ),
      })),
  },
]

/** What a match of the book had before, and what a run found and left. */
export type ListedMatch = {
  /** The match as the run leaves it. */
  after: MatchState
  /** The match as this run found it, when the book had it already. */
  before: MatchState | undefined
  /** The match as it was before the book, or null for one the book added. */
  original: MatchState | null
}

/**
 * The lines of the list for these matches, and how many values the book replaced and how many
 * empty ones it filled. A value an editor changed after an earlier import, and that this run
 * sets back, has a line too.
 */
export function compareWithOriginals(listed: readonly ListedMatch[]): {
  filled: number
  lines: BookListLine[]
  replaced: number
} {
  const lines: BookListLine[] = []
  let filled = 0

  for (const { after, before, original } of listed) {
    const { match } = after

    for (const field of fields) {
      const compare = (old: MatchState) => {
        const editors = field.entered(old)
        const result = pair(field.values(old), field.values(after))
        const changes = result.pairs
          .filter(([oldValue, newValue]) => oldValue !== newValue)
          .map(([oldValue, newValue = notInTheBook]) => ({ editors, newValue, oldValue }))

        return { changes, filled: result.filled }
      }
      const fromOriginal = original === null ? { changes: [], filled: 0 } : compare(original)
      // What the run found counts only where an editor entered it.
      const fromBefore = before === undefined ? [] : compare(before).changes.filter((change) => change.editors)
      // A change that both comparisons find is one line. Two equal values of one comparison,
      // such as two goals of one player without a minute, are two.
      const unmatched = [...fromOriginal.changes]
      const setBack = fromBefore.filter((change) => {
        const found = unmatched.findIndex(
          (other) => other.oldValue === change.oldValue && other.newValue === change.newValue,
        )

        if (found !== -1) {
          unmatched.splice(found, 1)
        }

        return found === -1
      })

      filled += fromOriginal.filled
      lines.push(
        ...[...fromOriginal.changes, ...setBack].map((change) => ({
          ...change,
          date: match.matchDate,
          field: field.name,
          home: match.home,
          opponent: match.opponent,
        })),
      )
    }
  }

  return { filled, lines, replaced: lines.length }
}

/** A value as a cell of a CSV file. One a spreadsheet would read as a formula becomes text. */
function cell(value: string): string {
  const text = /^[=+\-@\t\r]/u.test(value) ? `'${value}` : value

  return /[";\r\n]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/**
 * Pairs the old values with the new ones, first on the first key, then on the next. Returns
 * each old value with the new one it became (undefined when it is gone), and how many new
 * values have no old one.
 */
function pair(old: readonly Item[], next: readonly Item[]): { filled: number; pairs: [string, string | undefined][] } {
  const became = new Map<Item, Item>()
  const taken = new Set<Item>()
  const levels = Math.max(0, ...old.map((item) => item.keys.length))

  // The same value first, so a value that stayed is never paired with another one.
  for (let level = -1; level < levels; level += 1) {
    const keyOf = (item: Item) => (level < 0 ? item.text : item.keys[level])

    for (const item of old) {
      if (became.has(item)) {
        continue
      }

      const found = next.find((other) => !taken.has(other) && keyOf(other) === keyOf(item) && keyOf(item) !== undefined)

      if (found !== undefined) {
        became.set(item, found)
        taken.add(found)
      }
    }
  }

  return { filled: next.length - taken.size, pairs: old.map((item) => [item.text, became.get(item)?.text]) }
}

const header = [
  'Seizoen',
  'Datum',
  'Tegenstander',
  'Thuis of uit',
  'Veld',
  'Oude waarde',
  'Nieuwe waarde',
  'Ingevuld door de redactie',
]

/** The name of the list of a season: `wijzigingen-1993-94.csv` for `1993/94`. */
export const bookListFileName = (season: string) => `wijzigingen-${season.replace('/', '-')}.csv`

/**
 * The list of a season as a CSV file with semicolons, the lines in the order of the matches.
 */
export function formatBookList(season: string, lines: readonly BookListLine[]): string {
  const order = new Map(fields.map((field, index) => [field.name, index]))
  const sorted = lines.toSorted(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.opponent.localeCompare(b.opponent) ||
      Number(b.home) - Number(a.home) ||
      (order.get(a.field) ?? 0) - (order.get(b.field) ?? 0) ||
      a.oldValue.localeCompare(b.oldValue) ||
      a.newValue.localeCompare(b.newValue),
  )
  const rows = sorted.map((line) => [
    season,
    line.date,
    line.opponent,
    line.home ? 'thuis' : 'uit',
    line.field,
    line.oldValue,
    line.newValue,
    line.editors ? 'ja' : 'nee',
  ])

  return `${[header, ...rows].map((row) => row.map(cell).join(';')).join('\n')}\n`
}
