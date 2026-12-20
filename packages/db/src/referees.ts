// A referee as a thing of its own (#2240). A match keeps the text of its source in `referee`
// and points with `referee_id` to the referee that text means. Every write that can change the
// text links the match again, and a step after the migrations links the matches that were
// already there.
import { capitaliseName, isNamePrefix, splitStoredName } from '@fansite/shared/player-name'
import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm'

import type { Database } from './client.ts'

import { matches, referees, refereeSpellings } from './schema.ts'

/**
 * The columns a list of matches selects for the referee of a match, with a left join of
 * `referees` on `matches.referee_id`. `withRefereeName` makes the name of them.
 */
export const refereeNameColumns = {
  refereeCountry: referees.country,
  refereeFamilyName: referees.familyName,
  refereeFamilyNamePrefix: referees.familyNamePrefix,
  refereeGivenName: referees.givenName,
}

/** What a text of a source says about a referee. */
export type ParsedReferee = {
  /** The country from an abbreviation in brackets, or null. */
  country: null | string
  /** The name without brackets; empty when the text holds no name. */
  name: string
  /** Who took over, when the text says so in brackets. */
  substitute: null | { minute: string; name: string }
}

type RefereeNameColumns = {
  refereeCountry: null | string
  refereeFamilyName: null | string
  refereeFamilyNamePrefix: null | string
  refereeGivenName: null | string
}

/**
 * The row with `referee`, the name of the referee as the site shows it, in place of its parts
 * (#2241). `refereeFamilyName` stays, without the prefix, to put names in order, and
 * `refereeGivenName` is the part of `referee` that is the given name, so a page can write the
 * surname after it in another weight (#2243). `refereeCountry` is the code of their country.
 * All are null for a match without a referee, whatever text its source has.
 */
export function withRefereeName<T extends RefereeNameColumns>({
  refereeFamilyName,
  refereeFamilyNamePrefix,
  refereeGivenName,
  ...row
}: T) {
  const given = refereeGivenName?.trim() ?? ''
  const name = [given, refereeFamilyNamePrefix, refereeFamilyName]
    .map((part) => part?.trim() ?? '')
    .filter((part) => part !== '')
    .join(' ')
  const referee = name === '' ? null : capitaliseName(name)

  return {
    ...row,
    referee,
    refereeFamilyName,
    refereeGivenName: referee === null || given === '' ? null : referee.slice(0, given.length),
  }
}

/**
 * The abbreviations in brackets the sources use, as the codes of `@fansite/shared/countries`.
 * `SeM` (Serbia and Montenegro) is a country that is gone, so it says nothing.
 */
const countryAbbreviations: Readonly<Record<string, null | string>> = {
  Bel: 'BE',
  Cyp: 'CY',
  Den: 'DK',
  Dui: 'DE',
  Eng: 'GB-ENG',
  Fra: 'FR',
  Gri: 'GR',
  Hon: 'HU',
  Ier: 'IE',
  IJs: 'IS',
  Isr: 'IL',
  Ita: 'IT',
  Mac: 'MK',
  Noo: 'NO',
  Oos: 'AT',
  Pol: 'PL',
  Por: 'PT',
  Rus: 'RU',
  Sch: 'GB-SCT',
  SeM: null,
  Spa: 'ES',
  Swk: 'SK',
  Tsj: 'CZ',
  Zwe: 'SE',
}

/** The spellings that mean a fuller name. Nothing else is joined by itself. */
const fullNames: Readonly<Record<string, string>> = {
  Jol: 'Dick Jol',
  Koopman: 'Rien Koopman',
  'Ronald Wiedemeijer': 'Reinold Wiedemeijer',
  Temmink: 'René Temmink',
  Wiedemeijer: 'Reinold Wiedemeijer',
}

/**
 * The countries of European referees whose source gives none: the first thirteen from Wikidata
 * (CC0), the others looked up per name (see the pull request of #2240). It counts only when the
 * referee is made, so a later correction stays.
 */
const knownCountries: Readonly<Record<string, string>> = {
  'Aleksei Nikolaev': 'RU',
  'Alon Yefet': 'IL',
  'Costas Kapitanis': 'CY',
  'Cristian Balaj': 'RO',
  'Dejan Delevic': 'RS',
  'Eduardo Iturralde González': 'ES',
  'Felix Zwayer': 'DE',
  Ferreira: 'PT',
  'Fredy Fautrel': 'FR',
  'Gerald Lehner': 'AT',
  'Helmut Fleischer': 'DE',
  Jara: 'CZ',
  'Jonas Eriksson': 'SE',
  'Jorge Sousa': 'PT',
  'Julian Rodriguez Santiago': 'ES',
  'Novo Panić': 'BA',
  'Oleh Oriekhov': 'UA',
  'Pavel Královec': 'CZ',
  'Richard Havrilla': 'SK',
  'Robert Schörgenhofer': 'AT',
  'Stanislav Todorov': 'BG',
  'Willie Collum': 'GB-SCT',
}

type Writer = Pick<Database, 'delete' | 'insert' | 'select' | 'update'>

/**
 * Links every match that has a text and no referee. It can run again. The texts with a country
 * come first, so that a referee who is written with and without one gets it, and then those
 * with accents, so that the referee gets his name with them. Returns how many it linked.
 */
export async function linkMatchesToReferees(db: Database): Promise<number> {
  const waiting = await db
    .select({ id: matches.id, referee: matches.referee })
    .from(matches)
    .where(and(isNotNull(matches.referee), isNull(matches.refereeId)))
    .orderBy(matches.matchDate, matches.id)
  const rank = (text: string) =>
    (parseReferee(text).country === null ? 0 : 2) + (/\p{M}/u.test(text.normalize('NFD')) ? 1 : 0)
  let linked = 0

  for (const match of waiting.toSorted((a, b) => rank(b.referee!) - rank(a.referee!))) {
    if ((await linkMatchToReferee(db, match.id)) !== null) {
      linked += 1
    }
  }

  return linked
}

/**
 * Sets the referee of a match from its text: call it after a write that can change the text. A
 * text without a name empties the link, and an unknown name makes a referee. A substitute in
 * brackets goes into an empty note; give `before`, the text before the write, so a note someone
 * emptied stays empty while the text is the same. Returns the referee.
 */
export async function linkMatchToReferee(
  db: Writer,
  matchId: number,
  before?: { referee: null | string },
): Promise<null | number> {
  const [match] = await db
    .select({ note: matches.note, referee: matches.referee, refereeId: matches.refereeId })
    .from(matches)
    .where(eq(matches.id, matchId))

  if (match === undefined) {
    return null
  }

  const parsed = match.referee === null ? null : parseReferee(match.referee)
  const refereeId = parsed === null || parsed.name === '' ? null : await findOrMakeReferee(db, parsed)
  const note =
    before?.referee !== match.referee && (match.note ?? '').trim() === '' ? substituteNote(match.referee) : null

  if (refereeId !== match.refereeId || note !== null) {
    await db
      .update(matches)
      .set({ refereeId, ...(note === null ? {} : { note }) })
      .where(eq(matches.id, matchId))
  }

  return refereeId
}

/**
 * The step after the migrations. It does nothing in a database that has not had the migration
 * of the referees yet, which a test of an older migration relies on.
 */
export async function migrateReferees(db: Database): Promise<void> {
  const [exists] = await db.execute(
    sql`select 1 from information_schema.tables where table_schema = database() and table_name = 'referees'`,
  )

  if ((exists as unknown as unknown[]).length > 0) {
    await linkMatchesToReferees(db)
  }
}

/**
 * The name, the country and the substitute in a text such as `Stuart Dougal (Sch)` or
 * `René Temmink (37' Richard Liesveld)`. Brackets we don't know stay part of the name.
 */
export function parseReferee(text: string): ParsedReferee {
  const parsed: ParsedReferee = { country: null, name: text.replace(/\s+/gu, ' ').trim(), substitute: null }

  for (;;) {
    const bracket = /^(.*?)\s*\(([^()]*)\)$/u.exec(parsed.name)

    if (bracket === null) {
      return parsed
    }

    const [, rest = '', inside = ''] = bracket
    const substitute = /^(\d+(?:\+\d+)?)\s*['’′]\s*(\S.*)$/u.exec(inside.trim())

    if (substitute !== null) {
      parsed.substitute = { minute: substitute[1]!, name: substitute[2]!.trim() }
    } else if (Object.hasOwn(countryAbbreviations, inside.trim())) {
      parsed.country ??= countryAbbreviations[inside.trim()] ?? null
    } else {
      return parsed
    }
    parsed.name = rest.trim()
  }
}

/** A name as the columns of `referees`, split the way the site splits a name as text. */
export function splitRefereeName(name: string): {
  familyName: string
  familyNamePrefix: null | string
  givenName: null | string
} {
  const { givenName, surname } = splitStoredName(name)
  const words = surname.split(' ')
  const first = words.findIndex((word) => !isNamePrefix(word))
  // A surname of prefixes only keeps its last word as the family name.
  const at = first === -1 ? words.length - 1 : first

  return {
    familyName: words.slice(at).join(' '),
    familyNamePrefix: at === 0 ? null : words.slice(0, at).join(' '),
    givenName: givenName ?? null,
  }
}

/** The note of a match whose referee was replaced, or null when the text says nothing of it. */
export function substituteNote(referee: null | string): null | string {
  const substitute = referee === null ? null : parseReferee(referee).substitute

  return substitute === null ? null : `In minuut ${substitute.minute} verving ${substitute.name} de scheidsrechter.`
}

/** Keeps the spelling for this referee, unless it is already someone's. */
async function addSpelling(db: Writer, spelling: string, refereeId: number): Promise<void> {
  await db
    .insert(refereeSpellings)
    .values({ refereeId, spelling })
    .onDuplicateKeyUpdate({ set: { spelling: sql`${refereeSpellings.spelling}` } })
}

/** The entry of a list above, not what every object has, such as `constructor`. */
const entryOf = (list: Readonly<Record<string, string>>, name: string): string | undefined =>
  Object.hasOwn(list, name) ? list[name] : undefined

/** The referee a text means, made when no spelling of it is known yet. */
async function findOrMakeReferee(db: Writer, { country, name }: ParsedReferee): Promise<number> {
  const fullName = entryOf(fullNames, name) ?? name
  let id = (await refereeOfSpelling(db, name)) ?? (await refereeOfSpelling(db, fullName))

  if (id === undefined) {
    const [{ insertId }] = await db
      .insert(referees)
      .values({ ...splitRefereeName(fullName), country: country ?? entryOf(knownCountries, fullName) ?? null })

    await addSpelling(db, fullName, insertId)
    id = (await refereeOfSpelling(db, fullName, true)) ?? insertId

    // Another process made this referee in the meantime.
    if (id !== insertId) {
      await db.delete(referees).where(eq(referees.id, insertId))
    }
  }
  await addSpelling(db, fullName, id)
  await addSpelling(db, name, id)

  return id
}

/** The referee a spelling points to. `latest` also sees what another process just wrote. */
async function refereeOfSpelling(db: Writer, spelling: string, latest = false): Promise<number | undefined> {
  const query = db
    .select({ id: refereeSpellings.refereeId })
    .from(refereeSpellings)
    .where(eq(refereeSpellings.spelling, spelling))
  const [found] = await (latest ? query.for('update') : query)

  return found?.id
}
