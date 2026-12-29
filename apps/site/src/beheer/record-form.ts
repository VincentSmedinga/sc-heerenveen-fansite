import type { Match } from '@fansite/db/schema'
import type {
  CardKind,
  IncidentKind,
  MatchRecord as RecordForRules,
  RecordIssue,
  ShootoutOutcome,
} from '@fansite/shared/match-record'

import { matchForRules } from '@fansite/db/match-records'
import { matchRecordLimits, playerNameMaxLength, shootoutLimits } from '@fansite/db/schema'
import { checkMatchRecord, formationChoices, formationProblem } from '@fansite/shared/match-record'

import {
  cardKindChoices,
  type FieldName,
  formationId,
  formationOwnId,
  goalKindChoices,
  halfTimeId,
  hasNoAssist,
  incidentKindChoices,
  isUntouchedRow,
  listId,
  noAssistChoice,
  otherFormation,
  otherPlayer,
  type RecordErrors,
  type RecordSquadPlayer,
  type RecordValues,
  roleChoices,
  type Row,
  rowFieldId,
  rowFields,
  type RowKind,
  rowNames,
  shootoutOutcomeChoices,
  showsShirtNumber,
  type Side,
  sides,
  squadShirtNumberOf,
  statusChoices,
  unknownAssistChoice,
} from './record-fields'

// Checking the form of a match record. The checks repeat what the database enforces, so an
// editor gets a sentence at the field instead of a failed save, and add the rules of
// `@fansite/shared/match-record` (#828), which say whether a record is right. What the
// database cannot store is a reason to refuse a save, whatever the status; what only the
// rules object to is shown, and a record that is `bezig` may have it (see `blocksSaving`).

/** The answer of the checks. `plan` is empty when the record can not be stored. */
export type CheckedRecord = {
  /** Every error, by the `id` of the field or the list, in the words of the field. */
  errors: RecordErrors
  plan: RecordPlan | undefined
  /** What is not usual but allowed, by the `id` of the list. */
  warnings: Record<string, string[]>
}

/** A player of the record as it will be stored. `squadId` is empty for an opponent. */
export type PlannedPlayer = {
  captain: boolean
  name: string
  ours: boolean
  /** Empty for a player without a shirt number. */
  shirtNumber: null | number
  /** The player in `players` of the season, or `null` for an opponent or a player to add. */
  squadId: null | number
  starter: boolean
}

/** What the checks need to know about the match and its season. */
export type RecordContext = {
  match: RecordMatch
  /**
   * How often a name of the opponent may stand in the record, for the names that may stand
   * more than once (`sharedOpponentNames`). Left out, every name may stand once.
   */
  opponentNames?: ReadonlyMap<string, number>
  squad: readonly RecordSquadPlayer[]
}

/** The match, as far as the checks need it. */
export type RecordMatch = Pick<
  Match,
  | 'afterNinetyAgainst'
  | 'afterNinetyFor'
  | 'extraTime'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'home'
  | 'matchDate'
  | 'opponent'
  | 'penaltiesAgainst'
  | 'penaltiesFor'
  | 'status'
>

/**
 * A record as it will be stored. The events point to a player by his place in `appearances`
 * (counted from 0), and are in the order of the clock.
 */
export type RecordPlan = {
  appearances: PlannedPlayer[]
  cards: (OptionalMoment & { appearance: number; kind: CardKind; ours: boolean })[]
  /** The formation of each team, or none. */
  formations: { opponent: null | string; ours: null | string }
  goals: (OptionalMoment & {
    appearance: null | number
    assist: null | number
    name: string
    /** The editor chose "Geen assist" (#2300). */
    noAssist: boolean
    ours: boolean
    ownGoal: boolean
    penalty: boolean
  })[]
  /** The score at half-time of the regular playing time, or none when it isn't filled in. */
  halfTime: null | { against: number; for: number }
  incidents: (Moment & { appearance: number; kind: IncidentKind; ours: boolean })[]
  opponentComplete: boolean
  /**
   * The kicks of the shoot-out. A kick points to its player like an event, and is empty for an
   * opponent whose side is not complete. The round counts from 1 for each team.
   */
  shootout: { appearance: null | number; ours: boolean; outcome: ShootoutOutcome; round: number }[]
  source: null | string
  /** What the editor asked for. The record is stored `bezig` when it can not be `klaar` yet. */
  status: 'bezig' | 'klaar'
  substitutions: (Moment & { in: number; ours: boolean; out: number })[]
}

/** A moment in the match. */
type Moment = { minute: number; stoppageMinutes: null | number }

/** A moment that may be unknown: the minute of a goal or a yellow card may be empty. */
type OptionalMoment = { minute: null | number; stoppageMinutes: null | number }

/**
 * The errors of the rules that the database can not store: a record with one of them has no
 * place in the tables, whatever its status. The structural ones come with them (`structural`),
 * since an event that points to nobody can not be read back.
 */
const unstorable = new Set([
  'red-card-without-minute',
  'second-yellow-is-yellow-red',
  'shirt-number-twice',
  'stoppage-without-minute',
  'substitution-in-twice',
  'substitution-out-twice',
])

/** The field of a row that an error of the rules belongs to. The first field is the default. */
const fieldOfCode: Record<string, FieldName> = {
  'assist-by-other-team': 'assist',
  'assist-by-scorer': 'assist',
  'assist-not-on-pitch': 'assist',
  'assist-with-penalty-or-own-goal': 'assist',
  'captain-twice': 'rol',
  'card-after-leaving': 'speler',
  'goal-by-other-team': 'speler',
  'goal-without-player': 'speler',
  'incident-not-on-pitch': 'speler',
  'minute-out-of-range': 'minuut',
  'own-goal-by-own-team': 'speler',
  'red-card-without-minute': 'minuut',
  'scorer-not-on-pitch': 'speler',
  'second-yellow-is-yellow-red': 'soort',
  'shirt-number-out-of-range': 'rugnummer',
  'shirt-number-twice': 'rugnummer',
  'shootout-kick-without-player': 'speler',
  'shootout-player-not-on-pitch': 'speler',
  'shootout-player-other-team': 'speler',
  'shootout-player-twice': 'speler',
  'stoppage-in-the-middle-of-a-half': 'extra',
  'stoppage-out-of-range': 'extra',
  'stoppage-without-minute': 'extra',
  'substitution-in-not-on-bench': 'erin',
  'substitution-in-twice': 'erin',
  'substitution-out-not-on-pitch': 'eruit',
  'substitution-out-twice': 'eruit',
  'substitution-same-player': 'erin',
  'substitution-two-teams': 'erin',
  'yellow-red-needs-one-yellow': 'soort',
}

/** The list of rows that a part of the rules is about. */
const kindOfPart = {
  appearances: 'speler',
  cards: 'kaart',
  goals: 'doelpunt',
  incidents: 'strafschop',
  shootout: 'serie',
  substitutions: 'wissel',
} as const satisfies Record<string, RowKind>

/**
 * Checks what an editor filled in against the match, its squad and the rules. Returns every
 * error and warning, and the record as it will be stored when nothing stops it. Rows that
 * nobody touched are not part of the record: the form makes a line-up of empty rows to fill.
 */
export function checkRecordForm(values: RecordValues, context: RecordContext): CheckedRecord {
  const errors: RecordErrors = {}
  const opponent = 'de tegenstander'
  const where = (kind: RowKind, side: Side, number: number) =>
    `${rowNames[kind]} ${number} van ${side === 'wij' ? 'sc Heerenveen' : opponent}`
  const fail = (id: string, message: string) => {
    errors[id] = errors[id] === undefined ? message : `${errors[id]} ${message}`
  }
  const failRow = (kind: RowKind, side: Side, number: number, field: FieldName, message: string) =>
    fail(rowFieldId(kind, side, number, field), `${where(kind, side, number)}: ${message}`)
  let parseFailed = false
  const parseFail = (...args: Parameters<typeof failRow>) => {
    parseFailed = true
    failRow(...args)
  }

  const status = statusChoices.find((choice) => choice.value === values.status)?.value

  if (status === undefined) {
    parseFailed = true
    fail('status', 'Kies of de gegevens bezig of klaar zijn.')
  }
  if (values.tegenstander !== 'ja' && values.tegenstander !== 'nee') {
    parseFailed = true
    fail('tegenstander', 'Kies of de tegenstander ook af is.')
  }
  if (values.bron.length > matchRecordLimits.source) {
    parseFailed = true
    fail('bron', `Schrijf hoogstens ${matchRecordLimits.source} tekens.`)
  }

  // The score at half-time: both numbers or none, and never above the score at the end of the
  // regular playing time.
  let halfTime: RecordPlan['halfTime'] = null

  if (sides.some((side) => values.ruststand[side] !== '')) {
    const { match } = context
    const end =
      match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null
        ? {
            against: match.afterNinetyAgainst ?? match.goalsAgainst,
            for: match.afterNinetyFor ?? match.goalsFor,
            words: match.afterNinetyFor === null ? 'de eindstand' : 'de stand na 90 minuten',
          }
        : undefined
    const numbers: Record<Side, number> = { wij: 0, zij: 0 }

    for (const side of sides) {
      const typed = values.ruststand[side]
      const team = side === 'wij' ? 'sc Heerenveen' : opponent

      if (typed === '') {
        parseFailed = true
        fail(halfTimeId(side), `Vul ook de ruststand van ${team} in, of laat beide velden leeg.`)
      } else if (!/^\d{1,2}$/u.test(typed)) {
        parseFailed = true
        fail(halfTimeId(side), `Ruststand van ${team}: schrijf een heel getal, zoals 1.`)
      } else if (end === undefined) {
        parseFailed = true
        fail(halfTimeId(side), 'De ruststand kan pas worden ingevuld als de wedstrijd is gespeeld.')
      } else {
        numbers[side] = Number(typed)

        if (numbers[side] > (side === 'wij' ? end.for : end.against)) {
          parseFailed = true
          fail(
            halfTimeId(side),
            `Ruststand van ${team}: hoger dan ${end.words} (${side === 'wij' ? end.for : end.against}).`,
          )
        }
      }
    }

    if (!parseFailed) {
      halfTime = { against: numbers.zij, for: numbers.wij }
    }
  }

  // The formation of each team: a choice from the list, or one of his own that the rule judges.
  const formations: RecordPlan['formations'] = { opponent: null, ours: null }

  for (const side of sides) {
    const { eigen, keuze } = values.formatie[side]
    const team = side === 'wij' ? 'sc Heerenveen' : opponent
    const own = side === 'wij' ? 'ours' : 'opponent'

    if (keuze === otherFormation) {
      const problem = eigen === '' ? 'Schrijf de formatie, zoals 4-3-3.' : formationProblem(eigen)

      if (problem === undefined) {
        formations[own] = eigen
      } else {
        parseFailed = true
        fail(formationOwnId(side), `Formatie van ${team}: ${problem}`)
      }
    } else if ((formationChoices as readonly string[]).includes(keuze)) {
      // The text of a formation of his own only counts with the choice Anders.
      formations[own] = keuze
    } else if (keuze !== '') {
      parseFailed = true
      fail(formationId(side), `Formatie van ${team}: Kies een formatie uit de lijst, Anders, of niets.`)
    }
  }

  // The players first: the events point to them by the number of the row.
  const players: PlannedPlayer[] = []
  const origins = { appearances: [] as [Side, number][] }
  const placeOf = new Map<string, number>()
  const squadIds = new Map<string, string>()
  const opponentSeen = new Map<string, number>()

  for (const side of sides) {
    values[side].speler.forEach((row, index) => {
      const number = index + 1

      if (isUntouchedRow('speler', row, index)) {
        return
      }

      const chosen = side === 'wij' ? context.squad.find((player) => String(player.id) === row.keuze) : undefined
      let given = chosen?.name ?? ''
      let failed = false

      if (side === 'wij' && chosen === undefined && row.keuze !== otherPlayer) {
        parseFail('speler', side, number, 'keuze', 'kies een speler uit de selectie of Andere speler.')
        failed = true
      } else if (chosen === undefined) {
        given = row.naam ?? ''

        if (given === '') {
          parseFail('speler', side, number, 'naam', 'schrijf de naam van de speler.')
          failed = true
        }
      }
      if (given.length > playerNameMaxLength) {
        parseFail('speler', side, number, 'naam', `schrijf hoogstens ${playerNameMaxLength} tekens.`)
        failed = true
      }

      // A player of ours is one row in `players`: the squad's, or one with the same name.
      const sameName =
        side === 'wij' && chosen === undefined
          ? context.squad.find((player) =>
              [player.name, player.sourceName].some(
                (name) => name?.toLocaleLowerCase('nl') === given.toLocaleLowerCase('nl'),
              ),
            )
          : undefined
      const known = chosen ?? sameName
      // A player chosen from the squad with a number on the day of the match always gets that
      // number: his row has no field, and a number sent anyway does not count (issue 1996).
      // Anybody else may leave the field empty: one with the name of a player of the squad then
      // has the number of the squad, and anybody else has none.
      const fixed = squadShirtNumberOf(row, side, context.squad)
      let shirtNumber: null | number = fixed ?? known?.shirtNumber ?? null
      const typedText = fixed === null ? (row.rugnummer ?? '').trim() : ''

      if (typedText !== '') {
        const typed = /^\d{1,2}$/u.test(typedText) ? Number(typedText) : undefined

        if (typed === undefined || typed < 1 || typed > 99) {
          parseFail(
            'speler',
            side,
            number,
            'rugnummer',
            'laat het rugnummer leeg, of schrijf een heel getal van 1 tot 99.',
          )
          failed = true
        } else {
          shirtNumber = typed
        }
      }

      const role = roleChoices.find((choice) => choice.value === row.rol)?.value

      if (role === undefined) {
        parseFail('speler', side, number, 'rol', 'kies basis, basis en aanvoerder of bank.')
        failed = true
      }

      if (failed || role === undefined) {
        return
      }

      // A player is in the record once, in the line-up or on the bench: one of ours by his row
      // in the squad or else by his name, one of the opponent by his name.
      const lower = given.toLocaleLowerCase('nl')
      // A stored record can hold two players of the opponent whose persons have one name.
      const earlier = side === 'zij' ? (opponentSeen.get(lower) ?? 0) : 0

      if (side === 'zij') {
        opponentSeen.set(lower, earlier + 1)
      }

      const copy = earlier < (context.opponentNames?.get(lower) ?? 1) ? earlier : 0
      const key =
        side === 'wij'
          ? known === undefined
            ? `naam:${given.toLocaleLowerCase('nl')}`
            : `id:${known.id}`
          : `zij:${lower}:${copy}`

      const first = squadIds.get(key)

      if (first !== undefined) {
        parseFail(
          'speler',
          side,
          number,
          chosen === undefined ? 'naam' : 'keuze',
          `${given} staat al in de gegevens, bij ${first}.`,
        )

        return
      }

      squadIds.set(key, `${rowNames.speler} ${number}`)

      placeOf.set(`${side}-${number}`, players.length)
      origins.appearances.push([side, number])
      players.push({
        captain: role === 'aanvoerder',
        name: given,
        ours: side === 'wij',
        shirtNumber,
        squadId: known?.id ?? null,
        starter: role !== 'bank',
      })
    })
  }

  const plan: RecordPlan = {
    appearances: players,
    cards: [],
    formations,
    goals: [],
    halfTime,
    incidents: [],
    opponentComplete: values.tegenstander === 'ja',
    shootout: [],
    source: values.bron === '' ? null : values.bron,
    status: status ?? 'bezig',
    substitutions: [],
  }
  const origin = {
    cards: [] as [Side, number][],
    goals: [] as [Side, number][],
    incidents: [] as [Side, number][],
    shootout: [] as [Side, number][],
    substitutions: [] as [Side, number][],
  }

  /** The place of the player an event points to: `3`, or `wij-3` for a goal. */
  const point = (
    kind: RowKind,
    side: Side,
    number: number,
    field: FieldName,
    value: string,
    of: Side,
    required: boolean,
  ) => {
    if (value === '') {
      if (required) {
        parseFail(kind, side, number, field, 'kies een speler uit de lijst.')
      }

      return undefined
    }

    const place = placeOf.get(`${of}-${/^\d{1,3}$/u.test(value) ? value : value.replace(/^(?:wij|zij)-/u, '')}`)

    if (place === undefined) {
      parseFail(kind, side, number, field, 'kies een speler die in de opstelling of op de bank staat.')
    }

    return place
  }

  /**
   * The minute and the added time of an event, as the database allows them. A minute may be
   * left empty when `optional` says so, and is then `null`: the rules judge a card that needs
   * it.
   */
  function moment(kind: RowKind, side: Side, number: number, row: Row, optional: true): OptionalMoment | undefined
  function moment(kind: RowKind, side: Side, number: number, row: Row, optional?: false): Moment | undefined
  function moment(kind: RowKind, side: Side, number: number, row: Row, optional = false) {
    const empty = optional && (row.minuut ?? '') === ''
    const minute = empty ? null : /^\d{1,3}$/u.test(row.minuut ?? '') ? Number(row.minuut) : undefined
    const stoppage = row.extra === '' ? null : /^\d{1,2}$/u.test(row.extra ?? '') ? Number(row.extra) : undefined
    let valid = true

    if (minute !== null && (minute === undefined || minute < 1 || minute > matchRecordLimits.lastMinute)) {
      parseFail(kind, side, number, 'minuut', `vul de minuut in, van 1 tot ${matchRecordLimits.lastMinute}.`)
      valid = false
    }
    if (
      stoppage === undefined ||
      stoppage === 0 ||
      (stoppage !== null && stoppage > matchRecordLimits.stoppageMinutes)
    ) {
      parseFail(
        kind,
        side,
        number,
        'extra',
        `vul de blessuretijd in, van 1 tot ${matchRecordLimits.stoppageMinutes} minuten, of laat het leeg.`,
      )
      valid = false
    } else if (stoppage !== null && minute !== undefined && minute !== null && ![45, 90, 105, 120].includes(minute)) {
      parseFail(
        kind,
        side,
        number,
        'extra',
        'blessuretijd hoort bij het einde van een helft, na minuut 45, 90, 105 of 120.',
      )
      valid = false
    }

    return valid && minute !== undefined && stoppage !== undefined ? { minute, stoppageMinutes: stoppage } : undefined
  }

  for (const side of sides) {
    const ours = side === 'wij'

    values[side].wissel.forEach((row, index) => {
      const number = index + 1

      if (isUntouchedRow('wissel', row)) {
        return
      }

      const into = point('wissel', side, number, 'erin', row.erin ?? '', side, true)
      const out = point('wissel', side, number, 'eruit', row.eruit ?? '', side, true)
      const time = moment('wissel', side, number, row)

      if (out !== undefined && into !== undefined && time !== undefined) {
        origin.substitutions.push([side, number])
        plan.substitutions.push({ ...time, in: into, ours, out })
      }
    })

    values[side].kaart.forEach((row, index) => {
      const number = index + 1

      if (isUntouchedRow('kaart', row)) {
        return
      }

      const kind = cardKindChoices.find((choice) => choice.value === row.soort)?.value
      const player = point('kaart', side, number, 'speler', row.speler ?? '', side, true)
      const time = moment('kaart', side, number, row, true)

      if (kind === undefined) {
        parseFail('kaart', side, number, 'soort', 'kies geel, geel-rood of rood.')
      } else if (player !== undefined && plan.cards.some((card) => card.appearance === player && card.kind === kind)) {
        parseFail('kaart', side, number, 'soort', `${players[player]?.name ?? 'Deze speler'} heeft deze kaart al.`)
      } else if (player !== undefined && time !== undefined) {
        origin.cards.push([side, number])
        plan.cards.push({ ...time, appearance: player, kind, ours })
      }
    })

    values[side].strafschop.forEach((row, index) => {
      const number = index + 1

      if (isUntouchedRow('strafschop', row)) {
        return
      }

      const kind = incidentKindChoices.find((choice) => choice.value === row.soort)?.value
      const player = point('strafschop', side, number, 'speler', row.speler ?? '', side, true)
      const time = moment('strafschop', side, number, row)

      if (kind === undefined) {
        parseFail('strafschop', side, number, 'soort', 'kies gemist of gestopt.')
      } else if (player !== undefined && time !== undefined) {
        origin.incidents.push([side, number])
        plan.incidents.push({ ...time, appearance: player, kind, ours })
      }
    })

    // The round follows from the order of the rows of a team. A kicker may be left empty: the
    // rules say whether his side needs him.
    let round = 0

    values[side].serie.forEach((row, index) => {
      const number = index + 1

      if (isUntouchedRow('serie', row)) {
        return
      }

      const outcome = shootoutOutcomeChoices.find((choice) => choice.value === row.uitkomst)?.value
      const player = point('serie', side, number, 'speler', row.speler ?? '', side, false)

      round += 1

      if (outcome === undefined) {
        parseFail('serie', side, number, 'uitkomst', 'kies raak, naast of gestopt.')
      } else if (round > shootoutLimits.lastRound) {
        parseFail(
          'serie',
          side,
          number,
          'speler',
          `een serie heeft hoogstens ${shootoutLimits.lastRound} schoten per team.`,
        )
      } else if ((row.speler ?? '') === '' || player !== undefined) {
        origin.shootout.push([side, number])
        plan.shootout.push({ appearance: player ?? null, ours, outcome, round })
      }
    })

    values[side].doelpunt.forEach((row, index) => {
      const number = index + 1

      if (isUntouchedRow('doelpunt', row)) {
        return
      }

      const kind = goalKindChoices.find((choice) => choice.value === row.soort)?.value
      const scorerSide = (row.speler ?? '').startsWith('zij-') ? 'zij' : 'wij'
      // "Geen assist" and "Onbekend" point to no player (#2300). A penalty and an own goal
      // have no assist, whatever was sent with them (#2842).
      const chosen = hasNoAssist(kind) ? noAssistChoice : (row.assist ?? '')
      const noAssist = chosen === noAssistChoice
      const assistRef = noAssist || chosen === unknownAssistChoice ? '' : chosen
      const assistSide = assistRef.startsWith('zij-') ? 'zij' : 'wij'
      const scorer = point('doelpunt', side, number, 'speler', row.speler ?? '', scorerSide, false)
      const assist = point('doelpunt', side, number, 'assist', assistRef, assistSide, false)
      const time = moment('doelpunt', side, number, row, true)
      const name = scorer === undefined ? (row.naam ?? '') : (players[scorer]?.name ?? '')

      if (kind === undefined) {
        parseFail('doelpunt', side, number, 'soort', 'kies gewoon, strafschop of eigen doelpunt.')
      }
      // Only a goal of ours asks for it.
      if (ours && kind === 'gewoon' && chosen === '') {
        parseFail('doelpunt', side, number, 'assist', 'kies wie de assist gaf, Geen assist of Onbekend.')
      }
      if (name === '' && (row.speler ?? '') === '') {
        parseFail(
          'doelpunt',
          side,
          number,
          'speler',
          'kies de speler die scoorde, of schrijf zijn naam bij Andere naam.',
        )
      } else if (name.length > playerNameMaxLength) {
        parseFail('doelpunt', side, number, 'naam', `schrijf hoogstens ${playerNameMaxLength} tekens.`)
      }
      if (kind !== undefined && time !== undefined && !parseFailed) {
        origin.goals.push([side, number])
        plan.goals.push({
          ...time,
          appearance: scorer ?? null,
          assist: assist ?? null,
          name,
          noAssist,
          ours,
          ownGoal: kind === 'eigen',
          penalty: kind === 'strafschop',
        })
      }
    })
  }

  if (parseFailed) {
    return { errors, plan: undefined, warnings: {} }
  }

  // The events in the order of the clock, and for the same moment as they were typed. The
  // origins follow, since the rules name an event by its place in the list.
  const sorted = <T extends OptionalMoment>(events: T[], places: [Side, number][]) => {
    const order = events
      .map((_event, index) => index)
      .toSorted((a, b) => clock(events[a]!) - clock(events[b]!) || a - b)

    return { events: order.map((index) => events[index]!), places: order.map((index) => places[index]!) }
  }
  const subs = sorted(plan.substitutions, origin.substitutions)
  const cards = sorted(plan.cards, origin.cards)
  const incidents = sorted(plan.incidents, origin.incidents)
  const goals = sorted(plan.goals, origin.goals)

  plan.substitutions = subs.events
  plan.cards = cards.events
  plan.incidents = incidents.events
  plan.goals = goals.events

  const record: RecordForRules = {
    appearances: players.map((player, index) => ({
      captain: player.captain,
      id: index + 1,
      name: player.name,
      ours: player.ours,
      shirtNumber: player.shirtNumber,
      starter: player.starter,
    })),
    cards: plan.cards.map((card) => ({
      appearanceId: card.appearance + 1,
      kind: card.kind,
      minute: card.minute,
      stoppageMinutes: card.stoppageMinutes,
    })),
    goals: plan.goals.map((goal) => ({
      appearanceId: goal.appearance === null ? null : goal.appearance + 1,
      assistId: goal.assist === null ? null : goal.assist + 1,
      minute: goal.minute,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      stoppageMinutes: goal.stoppageMinutes,
    })),
    incidents: plan.incidents.map((incident) => ({
      appearanceId: incident.appearance + 1,
      kind: incident.kind,
      minute: incident.minute,
      stoppageMinutes: incident.stoppageMinutes,
    })),
    opponentComplete: plan.opponentComplete,
    shootout: plan.shootout.map((kick) => ({
      appearanceId: kick.appearance === null ? null : kick.appearance + 1,
      ours: kick.ours,
      outcome: kick.outcome,
      round: kick.round,
    })),
    status: plan.status,
    substitutions: plan.substitutions.map((substitution) => ({
      inId: substitution.in + 1,
      minute: substitution.minute,
      outId: substitution.out + 1,
      stoppageMinutes: substitution.stoppageMinutes,
    })),
  }
  const checked = checkMatchRecord(record, matchForRules(context.match))
  const placesOf = {
    appearances: origins.appearances,
    cards: cards.places,
    goals: goals.places,
    incidents: incidents.places,
    shootout: origin.shootout,
    substitutions: subs.places,
  }
  let blocked = false

  for (const issue of checked.errors) {
    if (issue.structural || unstorable.has(issue.code)) {
      blocked = true
    }

    const [id, message] = placeIssue(issue, placesOf, where)
    // The row of a player of the squad with a number has no field Nr. (issue 1996): a
    // number twice is told at his list Speler, where the number shows.
    const row = /^speler-wij-(\d+)-rugnummer$/u.exec(id)
    const shown = row === null || showsShirtNumber(values.wij.speler[Number(row[1]) - 1] ?? {}, 'wij', context.squad)

    fail(shown ? id : rowFieldId('speler', 'wij', Number(row[1]), 'keuze'), message)
  }

  const warnings: Record<string, string[]> = {}

  for (const issue of checked.warnings) {
    const [id, message] = placeIssue(issue, placesOf, where, true)

    warnings[id] = [...(warnings[id] ?? []), message]
  }

  return { errors, plan: blocked ? undefined : plan, warnings }
}

/** The order of the parts of the form on the page. */
export const cardOrder = ['speler', 'doelpunt', 'wissel', 'kaart', 'strafschop', 'serie'] as const satisfies RowKind[]

/** The order of the fields and lists on the page, for the list of errors. */
export function errorOrder(values: RecordValues, home = true): string[] {
  return [
    'gegevens',
    'bron',
    'status',
    // The fields of the score at half-time are in the order of the match, home first.
    ...(home ? sides : [...sides].reverse()).map(halfTimeId),
    'tegenstander',
    // Then the cards of the page: a part for both teams, ours first, then the next part.
    ...cardOrder.flatMap((kind) =>
      sides.flatMap((side) => [
        ...(kind === 'speler' ? [formationId(side), formationOwnId(side)] : []),
        listId(kind, side),
        ...values[side][kind].flatMap((_row, index) =>
          rowFields[kind].map((field) => rowFieldId(kind, side, index + 1, field)),
        ),
      ]),
    ),
  ]
}

/** The clock of a moment, so added time comes before the next half: 45+2 is before 46. */
function clock(moment: OptionalMoment) {
  // An event without a minute comes after the others.
  return moment.minute === null ? Infinity : moment.minute + (moment.stoppageMinutes ?? 0) / 100
}

/**
 * Where an issue of the rules belongs in the form, with its sentence: the field of the row it
 * is about, or else the list. A sentence about a row says which row.
 */
function placeIssue(
  issue: RecordIssue,
  places: Record<keyof typeof kindOfPart, [Side, number][]>,
  where: (kind: RowKind, side: Side, number: number) => string,
  asList = false,
): [string, string] {
  if (issue.place.part === 'record') {
    return ['gegevens', issue.message]
  }

  const kind = kindOfPart[issue.place.part]
  const found = issue.place.index === undefined ? undefined : places[issue.place.part][issue.place.index]

  if (found === undefined) {
    // A sentence about the whole series is for the list of our team, unless it is about the
    // other team alone.
    const side =
      issue.message.includes('sc Heerenveen') || kind === 'doelpunt' || issue.code === 'shootout-without-score'
        ? 'wij'
        : 'zij'

    return [listId(kind, side), issue.message]
  }

  const [side, number] = found
  const field =
    kind === 'speler' && issue.code === 'player-twice'
      ? side === 'wij'
        ? 'keuze'
        : 'naam'
      : (fieldOfCode[issue.code] ?? rowFields[kind][0])

  // A warning has no field to stand at: the form shows it with the list.
  return [
    asList ? listId(kind, side) : rowFieldId(kind, side, number, field),
    `${where(kind, side, number)}: ${issue.message}`,
  ]
}
