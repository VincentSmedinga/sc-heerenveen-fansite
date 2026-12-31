// What the form of a match record is made of, with nothing the browser should not load: the
// form is a client component, and it imports this file. The checks are in `record-form.ts`.
//
// A record is two sides, `wij` (sc Heerenveen) and `zij` (the opponent), and each side has six
// lists of rows: the players, the substitutions, the goals, the cards, the missed penalties and
// the kicks of the shoot-out (`serie`, #852).
// A row is a record of text, as an editor typed it. Rows are numbered from 1 within their list
// and side, and the fields of a row are named `<kind>-<side>-<number>-<field>`, such as
// `wissel-wij-2-minuut`. An event points to a player of the record by the number of his row in
// the list of players of the same side (`3`); a goal points to its scorer and assist by the
// side and the number (`wij-3`), since a scorer of an own goal is of the other side.
import { formationChoices, type Squad, squadAt } from '@fansite/shared/match-record'

export const sides = ['wij', 'zij'] as const

export type Side = (typeof sides)[number]

/** The lists of rows of a side, in the order of the form. */
export const rowKinds = ['speler', 'wissel', 'doelpunt', 'kaart', 'strafschop', 'serie'] as const

export type RowKind = (typeof rowKinds)[number]

/** The fields of a row, in the order of the form. */
export const rowFields = {
  doelpunt: ['minuut', 'extra', 'soort', 'speler', 'assist', 'naam'],
  kaart: ['minuut', 'extra', 'soort', 'speler'],
  serie: ['speler', 'uitkomst'],
  speler: ['rugnummer', 'keuze', 'naam', 'rol'],
  strafschop: ['minuut', 'extra', 'soort', 'speler'],
  wissel: ['minuut', 'extra', 'erin', 'eruit'],
} as const satisfies Record<RowKind, readonly string[]>

/** The name of a field of any row. */
export type FieldName = (typeof rowFields)[RowKind][number]

/**
 * What an editor filled in for the formation of a team: the choice in the list (`''` for none,
 * one of `formationChoices`, or `otherFormation`), and the text of a formation of his own,
 * which only counts with that last choice.
 */
export type FormationValue = { eigen: string; keuze: string }

/** The errors by the `id` of the field or the list: `wissel-wij-2-minuut` or `doelpunt-zij`. */
export type RecordErrors = {
  [id: string]: string | undefined
  bron?: string
  gegevens?: string
  status?: string
  tegenstander?: string
}

/** What the form shows after a button or a save that did not work. */
export type RecordFormState = {
  errors: RecordErrors
  /** The `id` of the element that gets the focus, such as the first field of a new row. */
  focus?: string
  /**
   * What a button that moved a player says, as `Speler 3 staat nu op plaats 2`, so a screen
   * reader hears it. The next answer of the server has none.
   */
  moved?: { side: Side; text: string }
  /**
   * Which match the line-up of ours was taken from, as `Opponent, 3 november 2025`, after the
   * button that does that. The next answer of the server has none.
   */
  takenFrom?: string
  /**
   * The same for the line-up of the opponent (#1543): the match it was taken from, as
   * `Opponent, 3 november 2025`.
   */
  takenFromOpponent?: string
  values: RecordValues
  /** Changes with every answer of the server, so the form is made anew and shows the values. */
  version: number
  /**
   * What the rules find unusual, by the `id` of the list (`wissel-wij`). It does not keep a
   * record from being saved.
   */
  warnings: Record<string, string[]>
}

/** A player of ours in the squad of the season, as the form needs him. */
export type RecordSquadPlayer = {
  id: number
  /**
   * Whether he is still in the squad. Left out where it is not known, such as in a test. A
   * pasted number that two players of the season have goes to the one who is (issue 1076).
   */
  inSquad?: boolean
  name: string
  /** The surname the search page looks for (`players.search_term`), such as `van Aken`. */
  searchTerm?: string
  shirtNumber: null | number
  /**
   * The name of the source on his row, which a typed or pasted name may use too. Left out
   * where it is not known, such as in a test.
   */
  sourceName?: string
}

/** What an editor filled in for a record, as text. */
export type RecordValues = {
  bron: string
  /** The formation of each team. */
  formatie: Record<Side, FormationValue>
  /** The score at half-time of each side, or both empty. */
  ruststand: HalfTimeValues
  status: string
  /** `ja` when the side of the opponent is complete too. */
  tegenstander: string
  wij: SideRows
  zij: SideRows
}

/** What an editor typed in one row, by the name of the field. A field left out is empty. */
export type Row = Partial<Record<FieldName, string>>

export type SideRows = Record<RowKind, Row[]>

/** A day as the editors read it in a sentence, `3 november 2025`. */
export function dayInWords(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('nl-NL', { dateStyle: 'long', timeZone: 'UTC' })
}

/** The choices of a field, as the form words them and the database has them. */
export const roleChoices = [
  { label: 'Basis', value: 'basis' },
  { label: 'Aanvoerder', value: 'aanvoerder' },
  { label: 'Bank', value: 'bank' },
] as const

export const goalKindChoices = [
  { label: 'Gewoon', value: 'gewoon' },
  { label: 'Strafschop', value: 'strafschop' },
  { label: 'Eigen doelpunt', value: 'eigen' },
] as const

/** The choice "Geen assist" of the field Assist, next to the players (#2300). */
export const noAssistChoice = 'geen'

/** Whether a goal of this kind can have no assist (#2842): a penalty or an own goal. */
export const hasNoAssist = (soort: string | undefined) => soort === 'strafschop' || soort === 'eigen'

/**
 * The values with "Geen assist" at every penalty and own goal, whatever Assist held (#2842):
 * what a form posts, the browser kept and the database has, all become the same.
 */
export function withoutImpossibleAssists(values: RecordValues): RecordValues {
  const side = (rows: SideRows): SideRows => ({
    ...rows,
    doelpunt: rows.doelpunt.map((goal) => (hasNoAssist(goal.soort) ? { ...goal, assist: noAssistChoice } : goal)),
  })

  return { ...values, wij: side(values.wij), zij: side(values.zij) }
}

/** The choice "Onbekend" of the field Assist: we don't know who gave it (#2300). */
export const unknownAssistChoice = 'onbekend'

/** The choices of Assist besides "Kies…" and the players. */
export const assistChoices = [
  { label: 'Geen assist', value: noAssistChoice },
  { label: 'Onbekend', value: unknownAssistChoice },
] as const

export const cardKindChoices = [
  { label: 'Geel', value: 'geel' },
  { label: 'Geel-rood', value: 'geel-rood' },
  { label: 'Rood', value: 'rood' },
] as const

export const incidentKindChoices = [
  { label: 'Gemist', value: 'strafschop-gemist' },
  { label: 'Gestopt door de keeper', value: 'strafschop-gestopt' },
] as const

/** What came of a kick in the shoot-out. */
export const shootoutOutcomeChoices = [
  { label: 'Raak', value: 'raak' },
  { label: 'Naast', value: 'naast' },
  { label: 'Gestopt', value: 'gestopt' },
] as const

export const statusChoices = [
  { label: 'Bezig', value: 'bezig' },
  { label: 'Klaar', value: 'klaar' },
] as const

/** The keuze of a player of ours that is not in the squad: the name and the number follow. */
export const otherPlayer = 'andere'

/** The choice for a formation that is not in the list: the text field holds it. */
export const otherFormation = 'anders'

/**
 * The `id` of the list of the formation of a side, and of the field for a formation of his own.
 */
export const formationId = (side: Side) => `formatie-${side}`
export const formationOwnId = (side: Side) => `formatie-${side}-eigen`

/** The `id` of the field for the score at half-time of a side. */
export const halfTimeId = (side: Side) => `ruststand-${side}`

/** The score at half-time as the editors typed it, by side: both empty when it isn't known. */
export type HalfTimeValues = Record<Side, string>

/** The values of the form for the score at half-time stored with a match. */
export function halfTimeValuesOf(match: undefined | { halfTimeAgainst: null | number; halfTimeFor: null | number }) {
  return {
    wij: match?.halfTimeFor === null || match?.halfTimeFor === undefined ? '' : String(match.halfTimeFor),
    zij: match?.halfTimeAgainst === null || match?.halfTimeAgainst === undefined ? '' : String(match.halfTimeAgainst),
  } satisfies HalfTimeValues
}

/** A formation that was not filled in. */
export const noFormation = (): FormationValue => ({ eigen: '', keuze: '' })

/** The way a row of the players moves: `up` to an earlier place, `down` to a later one. */
export type MoveDirection = 'down' | 'up'

/** What a button of the form asks for. */
export type RecordButton =
  | { direction: MoveDirection; kind: 'move'; number: number; row: RowKind; side: Side }
  | { kind: 'add'; row: RowKind; side: Side }
  | { kind: 'previous' }
  | { kind: 'previous-opponent' }
  | { kind: 'remove'; number: number; row: RowKind; side: Side }
  | { kind: 'save' }

/** The value of the button that takes over the line-up of the previous match. */
export const previousLineUpButtonValue = 'opstelling-vorige'

/** The value of the button that takes over the line-up of the opponent, of the last meeting. */
export const previousOpponentLineUpButtonValue = 'opstelling-vorige-tegenstander'

/** The `id` of the button that adds a row to a list. */
export function addButtonValue(kind: RowKind, side: Side) {
  return `${kind}-${side}-toevoegen`
}

/** The number of places in the line-up: a player from the twelfth row on is on the bench. */
export const lineUpSize = 11

/** The role a new row of the players has: from row 12 on (`index` 11) it is the bench. */
export function defaultRole(index = 0) {
  return index >= lineUpSize ? 'bank' : 'basis'
}

/**
 * A row as a new one has it. A new player is in the line-up, or on the bench from row 12 on
 * (the `index` of the row, from 0), and a new goal is a normal goal.
 */
export function emptyRow(kind: RowKind, index = 0): Row {
  const row: Row = Object.fromEntries(rowFields[kind].map((field) => [field, ''] as const))

  if (kind === 'speler') {
    row.rol = defaultRole(index)
  } else if (kind === 'doelpunt') {
    row.soort = 'gewoon'
  } else if (kind === 'kaart') {
    row.soort = 'geel'
  } else if (kind === 'strafschop') {
    row.soort = 'strafschop-gemist'
  }

  return row
}

/** The rows of a side with nothing in them. */
export function emptySide(): SideRows {
  return { doelpunt: [], kaart: [], serie: [], speler: [], strafschop: [], wissel: [] }
}

/**
 * The form values of a formation that is stored: one of the list shows as that choice, and any
 * other shows as "Anders" with the text, so a formation of his own comes back where it was
 * typed. No formation is the empty choice.
 */
export function formationValueOf(stored: null | string): FormationValue {
  if (stored === null || stored === '') {
    return noFormation()
  }

  return (formationChoices as readonly string[]).includes(stored)
    ? { eigen: '', keuze: stored }
    : { eigen: stored, keuze: otherFormation }
}

/**
 * Whether the line-up of a side is still empty (ours unless `side` says the opponent): no row
 * with anything in it, and no formation. Only then the button for the previous match is there,
 * so it never writes over anything.
 */
export function isEmptyLineUp(values: RecordValues, side: Side = 'wij'): boolean {
  const formation = values.formatie[side]

  return (
    formation.keuze === '' &&
    formation.eigen === '' &&
    values[side].speler.every((row, index) => isUntouchedRow('speler', row, index))
  )
}

/** Whether nothing was filled in for a row: every field is as a new row has it. */
export function isUntouchedRow(kind: RowKind, row: Row, index = 0): boolean {
  const empty = emptyRow(kind, index)

  return (rowFields[kind] as readonly FieldName[]).every((field) => (row[field] ?? '') === empty[field])
}

/** The `id` of the heading of a list, which also names the error of the list as a whole. */
export function listId(kind: RowKind, side: Side) {
  return `${kind}-${side}`
}

/** The `id` of the button that moves a row, which gets the focus after the move. */
export function moveButtonId(kind: RowKind, side: Side, number: number, direction: MoveDirection) {
  return `${moveButtonValue(kind, side, number, direction)}-knop`
}

/** The value of the button that moves a row up or down. */
export function moveButtonValue(kind: RowKind, side: Side, number: number, direction: MoveDirection) {
  return `${kind}-${side}-${direction === 'up' ? 'omhoog' : 'omlaag'}-${number}`
}

/** The value of the button that removes a row. */
export function removeButtonValue(kind: RowKind, side: Side, number: number) {
  return `${kind}-${side}-weghalen-${number}`
}

/** The `id` and the `name` of a field of a row. Rows are numbered from 1. */
export function rowFieldId(kind: RowKind, side: Side, number: number, field: FieldName) {
  return `${kind}-${side}-${number}-${field}`
}

/** How a row is called, as the name of the list is: `Wissel 2`. */
export const rowNames: Record<RowKind, string> = {
  doelpunt: 'Doelpunt',
  kaart: 'Kaart',
  serie: 'Schot',
  speler: 'Speler',
  strafschop: 'Strafschop',
  wissel: 'Wissel',
}

/**
 * The values after a button: a row is added, or removed. Removing a player also clears every
 * place that pointed to him and moves the numbers of the players after him, so no event
 * suddenly points to somebody else. Returns the `id` of the element that gets the focus.
 */
export function applyRecordButton(
  values: RecordValues,
  button: Exclude<RecordButton, { kind: 'previous' } | { kind: 'previous-opponent' } | { kind: 'save' }>,
): { focus: string; moved?: { side: Side; text: string }; values: RecordValues } {
  const next: RecordValues = { ...values, wij: { ...values.wij }, zij: { ...values.zij } }
  const { row, side } = button

  if (button.kind === 'move') {
    return moveRow(values, button)
  }

  if (button.kind === 'add') {
    next[side][row] = [...values[side][row], emptyRow(row, values[side][row].length)]

    return { focus: rowFieldId(row, side, next[side][row].length, firstFieldOf(row, side)), values: next }
  }

  next[side][row] = values[side][row].filter((_row, index) => index + 1 !== button.number)

  if (row === 'speler') {
    // A row nobody touched takes the role of its new place.
    next[side][row] = next[side][row].map((other, index) => {
      const before = index >= button.number - 1 ? index + 1 : index

      return isUntouchedRow('speler', other, before) ? { ...other, rol: defaultRole(index) } : other
    })
  }

  if (row === 'speler') {
    const moved = (value: string) => {
      const number = Number(value)

      return value === '' || !Number.isInteger(number)
        ? value
        : number === button.number
          ? ''
          : number > button.number
            ? String(number - 1)
            : value
    }
    const movedSide = (value: string) => {
      const [of = '', number = ''] = value.split('-')

      return of === side ? (moved(number) === '' ? '' : `${of}-${moved(number)}`) : value
    }

    for (const kind of ['wissel', 'kaart', 'strafschop', 'serie'] as const) {
      next[side][kind] = next[side][kind].map((other) =>
        Object.fromEntries(
          Object.entries(other).map(([field, value]) => [
            field,
            field === 'eruit' || field === 'erin' || field === 'speler' ? moved(value) : value,
          ]),
        ),
      )
    }

    for (const of of sides) {
      next[of].doelpunt = next[of].doelpunt.map((goal) => ({
        ...goal,
        assist: movedSide(goal.assist ?? ''),
        speler: movedSide(goal.speler ?? ''),
      }))
    }
  }

  const left = next[side][row].length

  return {
    // The focus goes to the row that took the place of the removed one, or else to the heading
    // of the list: the button that was pressed is gone.
    focus: left >= button.number ? rowFieldId(row, side, button.number, firstFieldOf(row, side)) : listId(row, side),
    values: next,
  }
}

/**
 * The places of ours that hold a player who is chosen in another place too, after `chosen` was
 * picked: the other place gives him up, so a player is in the record once and no place is left
 * with a player who is also somewhere else. The numbers are those of the rows, from 1.
 */
export function clearTakenPlayers(values: RecordValues, chosen: number): number[] {
  const keuze = values.wij.speler[chosen - 1]?.keuze ?? ''

  return keuze === '' || keuze === otherPlayer
    ? []
    : values.wij.speler.flatMap((row, index) => (index + 1 !== chosen && row.keuze === keuze ? [index + 1] : []))
}

/** The number of goals a side has in the record, for the headings. */
export function goalsOf(values: RecordValues, side: Side) {
  return values[side].doelpunt.filter((goal) => !isUntouchedRow('doelpunt', goal)).length
}

/**
 * The players of a side as the choices of a list: the value is the number of his row, the text
 * is his number and name. Rows without a name are left out. The list is in the order of the
 * shirt numbers, then the names, and the players without a number come last, by name: only the
 * order changes, never the value. With `bench` only the players on the bench are in the list,
 * which is where a substitute comes from.
 */
export function playerChoices(
  values: RecordValues,
  side: Side,
  squad: readonly RecordSquadPlayer[],
  prefix = false,
  bench = false,
): { label: string; value: string }[] {
  return values[side].speler
    .flatMap((row, index) => {
      const player = playerOf(row, side, squad)

      return player === undefined || (bench && row.rol !== 'bank')
        ? []
        : [{ index, label: playerLabel(player), name: player.name, number: player.shirtNumber }]
    })
    .toSorted(
      (a, b) =>
        (a.number ?? Infinity) - (b.number ?? Infinity) || a.name.localeCompare(b.name, 'nl') || a.index - b.index,
    )
    .map(({ index, label }) => ({ label, value: prefix ? `${side}-${index + 1}` : String(index + 1) }))
}

/** The text of a player in a list: `9 Naam`, or the name alone when he has no number. */
export function playerLabel(player: { name: string; shirtNumber: null | number }) {
  return player.shirtNumber === null ? player.name : `${player.shirtNumber} ${player.name}`
}

/**
 * A player of the record as a choice in a list: the number and the name, as the table of the
 * squad has them. `undefined` for a row that has no name yet.
 */
export function playerOf(
  row: Row,
  side: Side,
  squad: readonly RecordSquadPlayer[],
): undefined | { name: string; shirtNumber: null | number } {
  const chosen = side === 'wij' ? squad.find((player) => String(player.id) === row.keuze) : undefined
  const name = chosen === undefined ? (row.naam ?? '') : chosen.name
  const typed = /^\d{1,2}$/u.test(row.rugnummer ?? '') ? Number(row.rugnummer) : null

  return name === '' ? undefined : { name, shirtNumber: squadShirtNumberOf(row, side, squad) ?? typed }
}

/** The rows of the players of a side on the pitch when substitution `index` takes place. */
export function playersOnPitch(values: RecordValues, side: Side, index: number): Set<string> {
  return squadOnRows(values, side, index).onPitch
}

/** Which button of the form was pressed: save, or add or remove a row. */
export function readRecordButton(formData: FormData): RecordButton {
  const knop = formData.get('knop')

  if (typeof knop !== 'string') {
    return { kind: 'save' }
  }

  if (knop === previousLineUpButtonValue) {
    return { kind: 'previous' }
  }

  if (knop === previousOpponentLineUpButtonValue) {
    return { kind: 'previous-opponent' }
  }

  const moving = /^speler-(wij|zij)-(omhoog|omlaag)-(\d{1,3})$/u.exec(knop)

  if (moving !== null) {
    return {
      direction: moving[2] === 'omhoog' ? 'up' : 'down',
      kind: 'move',
      number: Number(moving[3]),
      row: 'speler',
      side: moving[1] as Side,
    }
  }

  const found = /^(speler|wissel|doelpunt|kaart|strafschop|serie)-(wij|zij)-(toevoegen|weghalen-(\d{1,3}))$/u.exec(knop)

  if (found === null) {
    return { kind: 'save' }
  }

  const row = found[1] as RowKind
  const side = found[2] as Side

  return found[3] === 'toevoegen' ? { kind: 'add', row, side } : { kind: 'remove', number: Number(found[4]), row, side }
}

/** What the request holds, as text. A field left out is an empty string. */
export function readRecordValues(formData: FormData): RecordValues {
  const text = (name: string) => {
    const value = formData.get(name)

    return typeof value === 'string' ? value.trim() : ''
  }
  const read = (side: Side): SideRows => {
    const rows = emptySide()

    for (const kind of rowKinds) {
      const numbers = new Set<number>()
      const prefix = new RegExp(`^${kind}-${side}-(\\d{1,3})-`, 'u')

      for (const name of formData.keys()) {
        const found = prefix.exec(name)

        if (found !== null) {
          numbers.add(Number(found[1]))
        }
      }

      rows[kind] = [...numbers]
        .toSorted((a, b) => a - b)
        .map((number) => {
          const row: Row = Object.fromEntries(
            rowFields[kind].map((field) => [field, text(rowFieldId(kind, side, number, field))]),
          )

          // The name is only asked for when the player is not in the squad.
          return kind === 'speler' && side === 'wij' && row.keuze !== otherPlayer ? { ...row, naam: '' } : row
        })
    }

    return rows
  }

  return withoutImpossibleAssists({
    bron: text('bron'),
    formatie: {
      wij: { eigen: text(formationOwnId('wij')), keuze: text(formationId('wij')) },
      zij: { eigen: text(formationOwnId('zij')), keuze: text(formationId('zij')) },
    },
    ruststand: { wij: text(halfTimeId('wij')), zij: text(halfTimeId('zij')) },
    status: text('status'),
    tegenstander: text('tegenstander'),
    wij: read('wij'),
    zij: read('zij'),
  })
}

/**
 * The roles a row of the players can choose. A team has one captain: once another row of the
 * side has "Aanvoerder", that choice is left out for this row. The row that has it
 * keeps it, and is given it back to the others when he gives it up.
 */
export function roleChoicesForRow(values: RecordValues, side: Side, index: number) {
  const taken = values[side].speler.some((row, other) => other !== index && row.rol === 'aanvoerder')

  return roleChoices.filter((role) => !(taken && role.value === 'aanvoerder'))
}

/**
 * Whether a row has the field Nr. for the shirt number. Every row of the opponent has it, and
 * a row of ours only with Andere speler or with a player of the squad who has no number on the
 * day of the match. A player of the squad with a number gets that number, which the list
 * Speler already shows, and a row without a player has nothing to number yet (issue 1996).
 */
export function showsShirtNumber(row: Row, side: Side, squad: readonly RecordSquadPlayer[]): boolean {
  if (side === 'zij' || row.keuze === otherPlayer) {
    return true
  }

  const chosen = squad.find((player) => String(player.id) === row.keuze)

  return chosen !== undefined && chosen.shirtNumber === null
}

/** The sides in words. */
export function sideName(side: Side, opponent: string) {
  return side === 'wij' ? 'sc Heerenveen' : opponent
}

/**
 * The players of the squad that a row of ours can choose. A player is in the record once, in
 * the line-up or on the bench: a place on the bench takes the players of the squad who are not
 * in the line-up and not on the bench already, and a place in the line-up takes those who are
 * not in the line-up already, so a player of the bench can be chosen for the line-up (see
 * `clearTakenPlayers`, which then empties his place on the bench). A player who left the squad
 * (`inSquad` off) is not offered: for an older match the editor types his name under Andere
 * speler, which links to his row (issue 1997). The player the row has now stays in the list,
 * also when he left.
 */
export function squadChoicesForRow(
  values: RecordValues,
  index: number,
  squad: readonly RecordSquadPlayer[],
): RecordSquadPlayer[] {
  const rows = values.wij.speler
  const own = rows[index]
  const onBench = own?.rol === 'bank'
  const taken = new Set(
    rows.flatMap((row, other) =>
      other === index || row.keuze === undefined || row.keuze === '' || (!onBench && row.rol === 'bank')
        ? []
        : [row.keuze],
    ),
  )

  return squad.filter((player) =>
    String(player.id) === own?.keuze ? true : player.inSquad !== false && !taken.has(String(player.id)),
  )
}

/**
 * The rows of the players of a side that are on the pitch and on the bench when substitution
 * `index` (from 0) takes place. It is the rule of the server, `squadAt` in
 * `@fansite/shared/match-record`, on the rows of the form: the line-up (Basis and Basis en
 * aanvoerder) is on the pitch and the role Bank is on the bench, substitutions and red or
 * yellow-red cards move them. A row without a minute comes after the others, and a card without
 * a minute leaves nobody off. A substitution that is not there yet (`index` beyond the rows)
 * counts everything entered.
 */
export function squadOnRows(values: RecordValues, side: Side, index: number) {
  const rows = values[side]
  const own = rows.wissel[index]
  const place = (row: Row) => ((row.speler ?? '') === '' ? undefined : row.speler)
  // A substitution without a minute is checked without the cards, as `checkMatchRecord` does.
  const untimed = own !== undefined && !Number.isFinite(clockOfRow(own))
  const squad: Squad<string> = {
    bench: rows.speler.flatMap((row, at) => (row.rol === 'bank' ? [String(at + 1)] : [])),
    cards: (untimed ? [] : rows.kaart).flatMap((row) =>
      (row.soort === 'rood' || row.soort === 'geel-rood') &&
      Number.isFinite(clockOfRow(row)) &&
      place(row) !== undefined
        ? [{ at: clockOfRow(row), player: row.speler ?? '' }]
        : [],
    ),
    starters: rows.speler.flatMap((row, at) =>
      row.rol === 'basis' || row.rol === 'aanvoerder' ? [String(at + 1)] : [],
    ),
    substitutions: rows.wissel.map((row) => ({
      at: clockOfRow(row),
      in: (row.erin ?? '') === '' ? undefined : row.erin,
      out: (row.eruit ?? '') === '' ? undefined : row.eruit,
    })),
  }

  return squadAt(squad, { at: own === undefined ? Infinity : clockOfRow(own), index })
}

/**
 * The shirt number of a player of ours chosen from the squad, the one of the day of the match
 * (`shirtNumberOn`), or `null` when the row has no such player or he has no number on that day.
 * A record always gives him that number: a number typed or sent for him does not count (issue
 * 1996).
 */
export function squadShirtNumberOf(row: Row, side: Side, squad: readonly RecordSquadPlayer[]): null | number {
  return side === 'wij' ? (squad.find((player) => String(player.id) === row.keuze)?.shirtNumber ?? null) : null
}

/** The place on the clock of a row: minute and added time, or `Infinity` with no minute. */
function clockOfRow(row: Row) {
  const minute = /^\d{1,3}$/u.test(row.minuut ?? '') ? Number(row.minuut) : Infinity
  const extra = /^\d{1,2}$/u.test(row.extra ?? '') ? Number(row.extra) : 0

  return minute + extra / 100
}

/**
 * The field that gets the focus when a row is added or takes the place of a removed one: the
 * first field of the row, and for a row of our players the list Speler, which every row of
 * ours has. Its field Nr. is only there for some players (`showsShirtNumber`).
 */
function firstFieldOf(row: RowKind, side: Side): FieldName {
  return row === 'speler' && side === 'wij' ? 'keuze' : rowFields[row][0]
}

/**
 * The values after a player moved one place up or down. The two players swap places, and
 * everything that pointed to one of them points to him at his new place: a substitution, a
 * card, a goal or a kick. A player nobody touched takes the role of his new place, as it is
 * after a removal. The focus goes to the button that moved him, so the editor can go on, or to
 * the other one when he can't go that way any more.
 */
function moveRow(
  values: RecordValues,
  button: Extract<RecordButton, { kind: 'move' }>,
): { focus: string; moved?: { side: Side; text: string }; values: RecordValues } {
  const { direction, number, row, side } = button
  const to = direction === 'up' ? number - 1 : number + 1
  const rows = values[side][row]

  // A button that arrives for a row that isn't there, or can't go that way, changes nothing.
  if (row !== 'speler' || to < 1 || to > rows.length || number < 1 || number > rows.length) {
    return { focus: listId(row, side), values }
  }

  const next: RecordValues = { ...values, wij: { ...values.wij }, zij: { ...values.zij } }
  const swapped = [...rows]

  swapped[number - 1] = rows[to - 1] as Row
  swapped[to - 1] = rows[number - 1] as Row
  next[side].speler = swapped.map((other, index) => {
    const before = index === number - 1 ? to - 1 : index === to - 1 ? number - 1 : index

    return before !== index && isUntouchedRow('speler', other, before) ? { ...other, rol: defaultRole(index) } : other
  })

  const swap = (value: string) => {
    const found = Number(value)

    return value === '' || !Number.isInteger(found)
      ? value
      : found === number
        ? String(to)
        : found === to
          ? String(number)
          : value
  }
  const swapSide = (value: string) => {
    const [of = '', place = ''] = value.split('-')

    return of === side ? `${of}-${swap(place)}` : value
  }

  for (const kind of ['wissel', 'kaart', 'strafschop', 'serie'] as const) {
    next[side][kind] = next[side][kind].map((other) =>
      Object.fromEntries(
        Object.entries(other).map(([field, value]) => [
          field,
          field === 'eruit' || field === 'erin' || field === 'speler' ? swap(value) : value,
        ]),
      ),
    )
  }

  for (const of of sides) {
    next[of].doelpunt = next[of].doelpunt.map((goal) => ({
      ...goal,
      assist: swapSide(goal.assist ?? ''),
      speler: swapSide(goal.speler ?? ''),
    }))
  }

  const stays = direction === 'up' ? to > 1 : to < swapped.length
  const toward = stays ? direction : direction === 'up' ? 'down' : 'up'

  return {
    focus: moveButtonId('speler', side, to, toward),
    moved: { side, text: `${rowNames.speler} ${number} staat nu op plaats ${to}.` },
    values: next,
  }
}
