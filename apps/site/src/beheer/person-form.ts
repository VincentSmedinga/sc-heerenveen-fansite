// The form of a person in the admin (issue 1164): the name and the Wikipedia page, the birth
// date and the year of death, the country and the line. A person has no season: a name the
// editors change goes to the person only, and every season and line-up shows it, as the
// decision of 26 November 2026 says (_De naam van een speler hoort alleen bij de persoon_).
// The checks are those of the form of a player (`person-checks.ts`). A change and its row in
// the log are one transaction.
import type { Database } from '@fansite/db/client'

import { recordAction } from '@fansite/db/audit-log'
import { givePersonPage, joinNameParts, setEditorsName, setEditorsPersonFacts } from '@fansite/db/persons'
import {
  hiddenReasonMaxLength,
  personPages,
  persons,
  type PlayerPosition,
  players,
  type PlayerSide,
  type UnavailableField,
} from '@fansite/db/schema'
import { shownPlayerName } from '@fansite/db/shown-name'
import { clearFilledMarks, markUnavailable, readPersonMarks, unmark } from '@fansite/db/unavailable-marks'
import { and, asc, eq, isNull, ne, or } from 'drizzle-orm'

import { parseReason } from './items'
import {
  birthDateText,
  checkBirthDate,
  checkCountry,
  checkDeathYear,
  checkLine,
  checkName,
  checkPage,
  checkSide,
  type EditorsBirthDate,
} from './person-checks'
import {
  type PersonErrors,
  type PersonFieldName,
  personFieldNames,
  type PersonPart,
  type PersonValues,
  type ShirtNumberInput,
} from './person-fields'
import { personLabels } from './person-labels'
import { type MergeOffer, nameValuesOf, refreshCompleteness, refreshPlayerAddresses } from './players'
import { type ShirtNumberEntry, storeShirtNumbers } from './shirt-numbers'

/** The person an editor opens, with his player in each season, the oldest season first. */
export type AdminPerson = {
  /** The gaps marked as not available (issue 1308): the day of the last check by field. */
  marks: Partial<Record<UnavailableField, string>>
  person: typeof persons.$inferSelect
  seasons: { id: number; season: string }[]
}

/** What saving did. `unchanged` writes nothing. */
export type EditPersonOutcome =
  | {
      /** The stored numbers of the seasons that changed since the form was opened. */
      current?: Record<number, string>
      errors: PersonErrors
      merge?: MergeOffer
      status: 'refused'
    }
  | { status: 'changed' | 'missing' | 'unchanged' }

/**
 * What the editor changes, by part: a part that is not on the page is left out, and so is a
 * birth date whose field still shows what was there.
 */
export type PersonEntry = {
  birthDate?: EditorsBirthDate | null
  /** Whether the box Niet beschikbaar of the birth date is checked; none if not on the page. */
  birthUnavailable?: boolean
  country?: null | string
  deathYear?: null | number
  line?: null | PlayerPosition
  name?: Parameters<typeof joinNameParts>[0]
  /** The shirt numbers the editor changed (issue 2401). */
  numbers?: ShirtNumberEntry[]
  page?: null | string
  reason: string | undefined
  side?: null | PlayerSide
  /** Whether the box Niet beschikbaar of the page is checked; none when not on the page. */
  wikipediaUnavailable?: boolean
}

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** The errors of a save that is refused, thrown to roll back the transaction. */
class Refusal extends Error {
  current: Record<number, string> | undefined
  errors: PersonErrors
  merge: MergeOffer | undefined

  constructor(errors: PersonErrors, merge?: MergeOffer, current?: Record<number, string>) {
    super('The person is refused')
    this.current = current
    this.errors = errors
    this.merge = merge
  }
}

/**
 * Changes a person (see `storePersonEdit`) and gives the players the addresses of their pages
 * again, as a new name or birth year changes them. A name can decide whether a scorer is in the
 * list of a season, so the completeness of each season of the person is worked out again
 * (#1675).
 */
export async function editPerson(
  db: Database,
  userId: number,
  id: number,
  entry: PersonEntry,
  now = new Date(),
): Promise<EditPersonOutcome> {
  const outcome = await storePersonEdit(db, userId, id, entry, now)

  if (outcome.status === 'changed') {
    const rows = await db.selectDistinct({ season: players.season }).from(players).where(eq(players.personId, id))

    for (const { season } of rows) {
      await refreshCompleteness(db, season, now)
    }
    await refreshPlayerAddresses(db)
  }

  return outcome
}

/** The person with this number and the seasons he played in, or undefined. */
export async function findAdminPerson(db: Pick<Database, 'select'>, id: number): Promise<AdminPerson | undefined> {
  const [person] = await db.select().from(persons).where(eq(persons.id, id))

  if (person === undefined) {
    return undefined
  }

  const seasons = await db
    .select({ id: players.id, season: players.season })
    .from(players)
    .where(eq(players.personId, id))
    .orderBy(asc(players.season))

  return { marks: await readPersonMarks(db, id), person, seasons }
}

/** The name of a person as the page and the log show it. */
export function personNameOf(person: Pick<AdminPerson['person'], 'id' | 'name' | 'wikipediaPage'>): string {
  return person.name ?? person.wikipediaPage ?? `Persoon ${person.id}`
}

/**
 * The values the form opens with. A person without a name in parts gets his name split as well
 * as it can be, as on the form of a player: the editor reads it before saving.
 */
export function personValuesOf({
  marks = {},
  person,
}: Partial<Pick<AdminPerson, 'marks'>> & Pick<AdminPerson, 'person'>): PersonValues {
  return {
    ...nameValuesOf({ name: personNameOf(person).replace(/\s*\([^)]*\)$/u, '') }, person),
    geboren: birthDateText(person.birthDate, person.birthDatePrecision),
    'geboren-niet-beschikbaar': marks.geboren === undefined ? '' : '1',
    kant: person.side ?? '',
    land: person.country ?? '',
    linie: person.line ?? '',
    overleden: person.deathDate === null ? '' : person.deathDate.slice(0, 4),
    reden: '',
    wikipedia: person.wikipediaPage ?? '',
    'wikipedia-niet-beschikbaar': marks.wikipedia === undefined ? '' : '1',
  }
}

/** What the request holds, as text. */
export function readPersonValues(formData: FormData): PersonValues {
  const text = (name: string) => {
    const value = formData.get(name)

    return typeof value === 'string' ? value.trim().replaceAll(/\s+/gu, ' ') : ''
  }
  const rugnummers: Record<number, ShirtNumberInput> = {}

  for (const name of formData.keys()) {
    const id = /^rugnummer-([1-9]\d{0,9})$/u.exec(name)?.[1]

    if (id !== undefined) {
      rugnummers[Number(id)] = { value: text(name), was: text(`${name}-was`) }
    }
  }

  const fields = Object.fromEntries(personFieldNames.map((name) => [name, text(name)])) as Record<
    PersonFieldName,
    string
  >

  return { ...fields, rugnummers }
}

/**
 * Checks the fields of one part, or of every part for the whole form, and the reason. A birth
 * date whose field shows what was there (`storedBirthDate`) is left as it is, so a month that
 * only Wikidata gives stays a month.
 */
export function validatePerson(
  values: PersonValues,
  part: PersonPart | undefined,
  storedBirthDate: string,
  now = new Date(),
): { entry: PersonEntry; errors?: undefined } | { entry?: undefined; errors: PersonErrors } {
  const errors: PersonErrors = {}
  const shows = (shown: PersonPart) => part === undefined || part === shown
  const reason = parseReason(values.reden)
  const entry: Omit<PersonEntry, 'reason'> = {}

  if (shows('naam')) {
    entry.name = checkName(values, errors)
    entry.page = checkPage(values.wikipedia, errors)
    entry.wikipediaUnavailable = values['wikipedia-niet-beschikbaar'] === '1'
  }
  if (shows('leven')) {
    const birthDate = values.geboren === storedBirthDate ? undefined : checkBirthDate(values.geboren, errors, now)
    const deathYear = checkDeathYear(values.overleden, errors, now)
    const birthYear = values.geboren === '' ? undefined : /\d{4}/u.exec(values.geboren)?.[0]

    if (
      errors.geboren === undefined &&
      deathYear !== null &&
      birthYear !== undefined &&
      Number(birthYear) > deathYear
    ) {
      errors.geboren = 'De geboortedatum ligt na het jaar van overlijden. Pas een van de twee aan.'
    }
    if (birthDate !== undefined) {
      entry.birthDate = birthDate
    }

    entry.deathYear = deathYear
    entry.birthUnavailable = values['geboren-niet-beschikbaar'] === '1'
  }
  if (shows('land')) {
    entry.country = checkCountry(values.land, errors)
  }
  if (shows('linie')) {
    entry.line = checkLine(values.linie, errors)
    entry.side = checkSide(values.kant, errors)
  }
  if (shows('rugnummers')) {
    // Only a field the editor changed counts, so what was not touched stays as it is.
    entry.numbers = []

    for (const [id, { value, was }] of Object.entries(values.rugnummers ?? {})) {
      if (value === was) {
        continue
      }
      if (value !== '' && !/^[1-9]\d?$/u.test(value)) {
        errors[`rugnummer-${Number(id)}`] = 'Vul een getal van 1 tot en met 99 in, of laat het veld leeg.'
        continue
      }

      entry.numbers.push({ number: value === '' ? null : Number(value), playerId: Number(id), was })
    }
  }
  if ('error' in reason) {
    errors.reden = `Schrijf hoogstens ${hiddenReasonMaxLength} tekens.`
  }

  return Object.keys(errors).length > 0 || 'error' in reason
    ? { errors }
    : { entry: { ...entry, reason: reason.reason } }
}

/**
 * Gives a person without a page the page, and his players in the seasons that have none. A
 * person who has a page keeps it, and a page of another person is refused with the two to
 * merge.
 */
async function givePage(transaction: Transaction, person: AdminPerson['person'], page: null | string) {
  if (person.wikipediaPage !== null) {
    throw new Refusal({
      wikipedia:
        page === null
          ? `Deze persoon heeft een Wikipedia-pagina: ${person.wikipediaPage}. De import herkent een persoon aan die pagina, daarom blijft ze zoals ze is. Zet de pagina terug zoals ze was om de rest te bewaren.`
          : `Deze persoon heeft al een Wikipedia-pagina: ${person.wikipediaPage}. De import herkent een persoon aan die pagina, daarom blijft ze zoals ze is. Zet de pagina terug zoals ze was om de rest te bewaren.`,
    })
  }
  if (page === null) {
    return
  }

  const [remembered] = await transaction
    .select({ personId: personPages.personId })
    .from(personPages)
    .where(eq(personPages.page, page))
  const [titled] = await transaction
    .select({ personId: persons.id })
    .from(persons)
    .where(eq(persons.wikipediaPage, page))
  const owner = remembered?.personId ?? titled?.personId

  if (owner !== undefined && owner !== person.id) {
    const [other] = await transaction
      .select({ id: persons.id, name: persons.name, wikipediaPage: persons.wikipediaPage })
      .from(persons)
      .where(eq(persons.id, owner))
    const [own, theirs] = personLabels(person, other ?? { id: owner, name: null, wikipediaPage: null })

    throw new Refusal(
      {
        wikipedia: `Deze pagina hoort bij een andere persoon: ${theirs}. Is dat dezelfde persoon? Voeg de twee dan samen met de link onder dit veld.`,
      },
      { label: `Voeg ${own} samen met ${theirs}`, personId: person.id, withId: owner },
    )
  }

  const [taken] = await transaction
    .select({ name: shownPlayerName(), season: players.season })
    .from(players)
    .where(and(eq(players.wikipediaPage, page), or(isNull(players.personId), ne(players.personId, person.id))))

  if (taken !== undefined) {
    throw new Refusal({
      wikipedia: `Het seizoen ${taken.season} heeft al een speler met deze Wikipedia-pagina: ${taken.name}. Pas die speler aan.`,
    })
  }

  await givePersonPage(transaction, person.id, page)

  const rows = await transaction
    .select({ editorsFields: players.editorsFields, id: players.id })
    .from(players)
    .where(and(eq(players.personId, person.id), isNull(players.wikipediaPage)))

  for (const row of rows) {
    await transaction
      .update(players)
      .set({ editorsFields: [...new Set([...row.editorsFields, 'wikipedia_page' as const])], wikipediaPage: page })
      .where(eq(players.id, row.id))
  }
}

/**
 * Puts the marks as the boxes say (issue 1308), after the facts of the save are written. A mark
 * on a field that has a value goes first. Then a checked box marks a field that is still empty,
 * and an unchecked box takes the mark away. A box that is not on the page (`undefined`) leaves
 * its mark as it is. Returns whether a mark changed.
 */
async function storeMarks(
  transaction: Transaction,
  userId: number,
  person: AdminPerson['person'],
  entry: PersonEntry,
  now: Date,
): Promise<boolean> {
  let changed = (await clearFilledMarks(transaction, person.id, userId, now)).length > 0
  const [stored] = await transaction
    .select({ birthDate: persons.birthDate, wikipediaPage: persons.wikipediaPage })
    .from(persons)
    .where(eq(persons.id, person.id))
  const wanted = [
    ['wikipedia', entry.wikipediaUnavailable, stored?.wikipediaPage === null || stored?.wikipediaPage === undefined],
    ['geboren', entry.birthUnavailable, stored?.birthDate === null || stored?.birthDate === undefined],
  ] as const

  for (const [field, checked, empty] of wanted) {
    if (checked === undefined) {
      continue
    }

    const done =
      checked && empty
        ? await markUnavailable(transaction, userId, person.id, field, now)
        : checked
          ? false
          : await unmark(transaction, userId, person.id, field, now)

    changed ||= done
  }

  return changed
}

/**
 * Changes what the editor filled in of a person. A new name goes to the person only, with the
 * source `redactie`, so every season and line-up shows it; the rows keep the name of their
 * source (#1697). A page goes to a person without one, as on the form of a player; a page
 * of another person is refused with the two persons to merge, and a person who has a page keeps
 * it. The boxes Niet beschikbaar (issue 1308) mark a gap that is still empty after the save, or
 * take the mark away, each with a row of its own in the log; a mark on a field that has a value
 * now goes too. The birth date, the year of death, the country and the line get the source
 * `manual`, and
 * an empty one takes the value and its source away (`setEditorsPersonFacts`). Writes
 * `person.edit` with what changed, without the birth date itself, and the reason, and nothing
 * for a save that changes nothing.
 */
async function storePersonEdit(
  db: Database,
  userId: number,
  id: number,
  entry: PersonEntry,
  now: Date,
): Promise<EditPersonOutcome> {
  try {
    return await db.transaction(async (transaction) => {
      const [person] = await transaction.select().from(persons).where(eq(persons.id, id)).for('update')

      if (person === undefined) {
        return { status: 'missing' } as const
      }

      const shown = personNameOf(person)
      const changes: string[] = []

      if (entry.name !== undefined) {
        const before = personValuesOf({ person })
        const renamed =
          (entry.name.givenName ?? '') !== before.voornaam ||
          (entry.name.familyNamePrefix ?? '') !== before.tussenvoegsel ||
          entry.name.familyName !== before.achternaam

        if (renamed) {
          // Only the person: every row shows his name, and keeps that of its source (#1697).
          await setEditorsName(transaction, person.id, entry.name)
          changes.push(`naam: ${shown} → ${joinNameParts(entry.name)}`)
        }
      }
      if (entry.page !== undefined && entry.page !== person.wikipediaPage) {
        await givePage(transaction, person, entry.page)
        changes.push(`Wikipedia: geen → ${entry.page}`)
      }

      const yearOfDeath = person.deathDate === null ? null : Number(person.deathDate.slice(0, 4))
      const facts = {
        ...(entry.birthDate === undefined ||
        (entry.birthDate?.date === person.birthDate && entry.birthDate?.precision === person.birthDatePrecision)
          ? {}
          : { birthDate: entry.birthDate }),
        ...(entry.deathYear === undefined || entry.deathYear === yearOfDeath ? {} : { deathYear: entry.deathYear }),
        ...(entry.country === undefined || entry.country === person.country ? {} : { country: entry.country }),
        ...(entry.line === undefined || entry.line === person.line ? {} : { line: entry.line }),
        ...(entry.side === undefined || entry.side === person.side ? {} : { side: entry.side }),
      }

      // A birth date is a personal datum, so the log says what happened and not the dates.
      if (facts.birthDate !== undefined) {
        changes.push(
          facts.birthDate === null
            ? 'geboortedatum weggehaald'
            : person.birthDate === null
              ? 'geboortedatum ingevuld'
              : 'geboortedatum aangepast',
        )
      }
      if (facts.deathYear !== undefined) {
        changes.push(`jaar van overlijden: ${yearOfDeath ?? 'geen'} → ${facts.deathYear ?? 'geen'}`)
      }
      if (facts.country !== undefined) {
        changes.push(`land: ${person.country ?? 'geen'} → ${facts.country ?? 'geen'}`)
      }
      if (facts.line !== undefined) {
        changes.push(`linie: ${person.line ?? 'geen'} → ${facts.line ?? 'geen'}`)
      }
      if (facts.side !== undefined) {
        changes.push(`kant: ${person.side ?? 'geen'} → ${facts.side ?? 'geen'}`)
      }

      if (changes.length > 0) {
        await setEditorsPersonFacts(transaction, person.id, facts)
      }

      const marksChanged = await storeMarks(transaction, userId, person, entry, now)
      const numbers = await storeShirtNumbers(transaction, {
        entries: entry.numbers ?? [],
        name: shown,
        now,
        personId: person.id,
        reason: entry.reason,
        userId,
      })

      if (Object.keys(numbers.errors).length > 0) {
        throw new Refusal(numbers.errors, undefined, numbers.current)
      }
      if (changes.length === 0) {
        return { status: marksChanged || numbers.changed > 0 ? 'changed' : 'unchanged' } as const
      }

      await recordAction(
        transaction,
        {
          action: 'person.edit',
          detail: `Aangepast: ${shown}. ${changes.join('; ')}.${entry.reason === undefined ? '' : ` Reden: ${entry.reason}`}`,
          itemId: person.id,
          userId,
        },
        now,
      )

      return { status: 'changed' } as const
    })
  } catch (error) {
    if (error instanceof Refusal) {
      return {
        errors: error.errors,
        status: 'refused',
        ...(error.current === undefined ? {} : { current: error.current }),
        ...(error.merge === undefined ? {} : { merge: error.merge }),
      }
    }

    throw error
  }
}
