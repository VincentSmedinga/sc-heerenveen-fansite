// The players of a season in the admin (issue 1020): the list of a season, the player an
// editor opens, and the three changes: adding a player, changing one and taking one out of the
// squad. A player has a person under him, found or made by the functions of the database
// package (`persons.ts`), so the same person in another season stays one person. The checks
// repeat what the database enforces, so an editor gets a sentence at the field. A change and
// its row in the log are one transaction.
import type { Database } from '@fansite/db/client'

import { recordAction } from '@fansite/db/audit-log'
import { updatePlayerAddresses } from '@fansite/db/person-slugs'
import { readSpellingsByPerson } from '@fansite/db/person-spellings'
import {
  type EditorsName,
  findOrAddEditorsPerson,
  givePersonPage,
  joinNameParts,
  setEditorsName,
  setEditorsPersonFacts,
} from '@fansite/db/persons'
import { listMatchSeasons } from '@fansite/db/queries'
import {
  matchAppearances,
  matches,
  matchGoals,
  type Person,
  personPages,
  persons,
  type Player,
  type PlayerField,
  playerNameMaxLength,
  type PlayerPosition,
  playerPositions,
  players,
  playerSeasonStats,
} from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import {
  type NamedPlayer,
  readNamedPlayers,
  shownAppearanceName,
  shownPlayerName,
  shownSearchTerm,
} from '@fansite/db/shown-name'
import { storeCompleteness } from '@fansite/db/store-completeness'
import { splitStoredName } from '@fansite/shared/player-name'
import { and, asc, count, eq, getTableColumns, gt, inArray, isNull, max, min, ne, or, sql } from 'drizzle-orm'

import { adminFailure } from './failure'
import { checkCountry, checkDeathYear, checkLine, checkName, checkPage } from './person-checks'
import { detailParts, readPersonDetails } from './person-details'
import { personLabels } from './person-labels'
import {
  emptyPlayerValues,
  type LineUpsWithOldNumber,
  newPersonChoice,
  type PlayerErrors,
  type PlayerFieldName,
  type PlayerValues,
  type ShirtNumberChange,
  shirtNumberChangeChoices,
} from './player-fields'

/** What adding did: the player is there, or the form is refused with the errors. */
export type AddPlayerOutcome = { errors: PlayerErrors; status: 'refused' } | { id: number; status: 'added' }

/** The player an editor opens: the row, his person, and what holds him in the squad. */
export type AdminPlayer = {
  /** How many appearances in our records and rows of the squad table with a match or a goal. */
  appearances: number
  /** How many goals in the matches point at him. */
  goals: number
  person:
    | Pick<
        Person,
        | 'country'
        | 'deathDate'
        | 'familyName'
        | 'familyNamePrefix'
        | 'givenName'
        | 'id'
        | 'line'
        | 'name'
        | 'wikipediaPage'
      >
    | undefined
  /** The row, with the name we show for it (`name`, the name of the person). */
  player: NamedPlayer
}

/** A player as the list of a season shows him. */
export type AdminPlayerRow = Pick<Player, 'id' | 'inSquad' | 'position' | 'shirtNumber' | 'source'> & {
  name: string
  /** The line of his person, shown when the season has no position. Null for none. */
  personLine: null | PlayerPosition
}

/**
 * What changing did. `unchanged` is a save that changes nothing, which writes no row. A save
 * that is refused because the page belongs to another person names the two (`merge`), so the
 * form can lead to the page that merges them (issue 977). A save that is refused because the
 * old number is in saved line-ups says how many (`lineUps`), so the form asks what happened to
 * the number (issue 1930).
 */
export type EditPlayerOutcome =
  | {
      errors: PlayerErrors
      lineUps?: LineUpsWithOldNumber
      merge?: MergeOffer
      status: 'refused'
      values?: Partial<PlayerValues>
    }
  | { status: 'changed' | 'missing' | 'unchanged' }

/** The two persons a refused save says may be one: that of the player and that of the page. */
export type MergeOffer = { label: string; personId: number; withId: number }

/** A person to choose from, with what tells two persons of one name apart. */
export type PersonChoice = {
  id: number
  label: string
  /**
   * The number he had in the season before the one he is added to, when no player who is still
   * in the squad of that season has it: the form of a new player starts with it (issue 1076).
   */
  suggestion?: { number: number; season: string }
}

/** What an editor entered, understood and in the shape of the tables. */
export type PlayerEntry = {
  /**
   * The country of the person, as a code of two letters. Null for none: the form that changes a
   * player then takes the country away, and the form that adds one leaves the person as he is.
   */
  country: null | string
  /**
   * The year of death of the person (#1147). Null for none, as for `country`: the form that
   * changes a player then takes the year away, and the form that adds one leaves it as it is.
   */
  deathYear: null | number
  /** The line of the person. Null as for `country`. */
  line: null | PlayerPosition
  /** The name in parts. Null when the editor chose a person we know, who has his own. */
  name: EditorsName | null
  /** The title of the article. Null for none. */
  page: null | string
  /** The person the editor chose from the list. Null for a new one, and in the edit form. */
  personId: null | number
  position: null | PlayerPosition
  /** The number he wore before it changed in the season, with `shirtNumberFrom`. Null: none. */
  previousShirtNumber: null | number
  shirtNumber: null | number
  /**
   * What happened to the number, for a player in a saved line-up with his old number (issue
   * 1930): `tijdens`, it changed in the season, or `fout`, it was wrong from the start. Null
   * when the editor did not choose, and in the form that adds a player.
   */
  shirtNumberChange: null | ShirtNumberChange
  /** The day from which `shirtNumber` counts, as `2026-10-15`. Null for none. */
  shirtNumberFrom: null | string
}

/**
 * What taking a player out of the squad did. `in-use` is a player with goals or appearances,
 * who belongs to the season; `unchanged` is one who was out already.
 */
export type RemovePlayerOutcome = 'done' | 'in-use' | 'missing' | 'unchanged'

/** How many persons the list to choose from holds at most. */
export const mostPersonChoices = 25

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** The errors of a player that is refused, thrown to roll back the transaction. */
class Refusal extends Error {
  errors: PlayerErrors
  /** The saved line-ups with the old number, for which the form asks what happened to it. */
  lineUps: LineUpsWithOldNumber | undefined
  merge: MergeOffer | undefined
  /** Values the form shows when it comes back, such as the old number a save asks a day for. */
  values: Partial<PlayerValues> | undefined

  constructor(
    errors: PlayerErrors,
    merge?: MergeOffer,
    values?: Partial<PlayerValues>,
    lineUps?: LineUpsWithOldNumber,
  ) {
    super('The player is refused')
    this.errors = errors
    this.lineUps = lineUps
    this.merge = merge
    this.values = values
  }
}

/** A day as the editors read it: `3 december 2026`. */
const longDayFormat = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  year: 'numeric',
})

/**
 * The numbers that two or more players who are still in the squad have, by number, with the
 * names. A player who left, and a previous number, do not count (issue 1076). Saving is not
 * refused for it: an editor changes two players one after the other.
 */
export function doubleShirtNumbers(
  rows: readonly Pick<AdminPlayerRow, 'inSquad' | 'name' | 'shirtNumber'>[],
): { names: string[]; number: number }[] {
  const byNumber = new Map<number, string[]>()

  for (const row of rows) {
    if (row.inSquad && row.shirtNumber !== null) {
      byNumber.set(row.shirtNumber, [...(byNumber.get(row.shirtNumber) ?? []), row.name])
    }
  }

  return [...byNumber]
    .filter(([, names]) => names.length > 1)
    .map(([number, names]) => ({ names, number }))
    .sort((a, b) => a.number - b.number)
}

/** The player with this number, with his person and what holds him in the squad. */
export async function findAdminPlayer(db: Pick<Database, 'select'>, id: number): Promise<AdminPlayer | undefined> {
  const [player] = await readNamedPlayers(db, eq(players.id, id))

  if (player === undefined) {
    return undefined
  }

  const [person, usage] = await Promise.all([
    player.personId === null ? undefined : findPerson(db, player.personId),
    usageOf(db, id),
  ])

  return { ...usage, person, player }
}

/** The players of a season, in the order of the page Spelers: the number, then the name. */
export async function listAdminPlayers(db: Pick<Database, 'select'>, season: string): Promise<AdminPlayerRow[]> {
  return db
    .select({
      id: players.id,
      inSquad: players.inSquad,
      name: shownPlayerName(),
      personLine: persons.line,
      position: players.position,
      shirtNumber: players.shirtNumber,
      source: players.source,
    })
    .from(players)
    .leftJoin(persons, eq(players.personId, persons.id))
    .where(eq(players.season, season))
    .orderBy(
      asc(sql`${players.shirtNumber} is null`),
      asc(players.shirtNumber),
      asc(shownSearchTerm()),
      asc(shownPlayerName()),
    )
}

/**
 * The seasons a player can be added to, the newest first: the current one, and every earlier
 * season with a match. A season exists as soon as it has a match.
 */
export async function listPlayerSeasons(db: Database, now = new Date()): Promise<string[]> {
  const current = seasonOf(now)

  return [current, ...(await listMatchSeasons(db)).filter((known) => known < current)].sort().reverse()
}

/**
 * The name in the three fields of the form: that of the person, or the name of the row split.
 * The words of the surname that start with a small letter (`van der`) are the prefix.
 */
export function nameValuesOf(
  player: { name: string },
  person: Pick<Person, 'familyName' | 'familyNamePrefix' | 'givenName'> | undefined,
): Pick<PlayerValues, 'achternaam' | 'tussenvoegsel' | 'voornaam'> {
  if (person !== undefined && person.familyName !== null) {
    return {
      achternaam: person.familyName,
      tussenvoegsel: person.familyNamePrefix ?? '',
      voornaam: person.givenName ?? '',
    }
  }

  const { givenName = '', surname } = splitStoredName(player.name)
  const words = (surname === '' ? player.name : surname).split(' ')
  const prefix = words.slice(0, -1).findIndex((word) => !/^['’]?\p{Ll}/u.test(word))
  const prefixWords = prefix === -1 ? words.length - 1 : prefix

  return {
    achternaam: words.slice(prefixWords).join(' '),
    tussenvoegsel: words.slice(0, prefixWords).join(' '),
    voornaam: surname === '' ? '' : givenName,
  }
}

/**
 * The values the form of a player opens with. The name in parts is the name of his person, and
 * for a player without one, or whose person has no name yet, the name of the row split as well
 * as it can be: the editor reads it before saving.
 */
export function playerValuesOf({ person, player }: Pick<AdminPlayer, 'person' | 'player'>): PlayerValues {
  return {
    ...emptyPlayerValues,
    ...nameValuesOf(player, person),
    land: person?.country ?? '',
    linie: person?.line ?? '',
    overleden: person?.deathDate === undefined || person.deathDate === null ? '' : person.deathDate.slice(0, 4),
    positie: player.position ?? '',
    rugnummer: player.shirtNumber === null ? '' : String(player.shirtNumber),
    rugnummervanaf: player.shirtNumberFrom ?? '',
    vorigrugnummer: player.previousShirtNumber === null ? '' : String(player.previousShirtNumber),
    wikipedia: player.wikipediaPage ?? '',
  }
}

/** What the request holds, as text. */
export function readPlayerValues(formData: FormData): PlayerValues {
  return Object.fromEntries(
    Object.keys(emptyPlayerValues).map((name) => {
      const value = formData.get(name)

      // A form without the list of persons, such as the one that changes a player, has no
      // choice.
      return [
        name,
        typeof value === 'string' ? value.trim().replaceAll(/\s+/gu, ' ') : emptyPlayerValues[name as PlayerFieldName],
      ]
    }),
  ) as PlayerValues
}

/**
 * The persons that fit the search, which is a part of the name, of the title of the article or
 * of a name a source wrote on a row of his (in a squad, a line-up or a goal, such as an old
 * spelling): capitals and accents make no difference, and the words may be anywhere in the name
 * and title, or all in one name of a source. A result shows the name of the person. At most
 * `mostPersonChoices`, by name. Each says in which seasons the person is a player and, when it
 * differs from the name, the title of the article, so two persons of one name can be told
 * apart. An empty search finds nobody. With `forSeason`, the season a player is added to, each
 * person who had a number in the season before gets it as a `suggestion`, unless a player who
 * is still in the squad of `forSeason` has that number (issue 1076).
 */
export async function searchPersons(
  db: Pick<Database, 'select' | 'selectDistinct'>,
  search: string,
  forSeason?: string,
): Promise<PersonChoice[]> {
  const words = plain(search).split(' ').filter(Boolean)

  if (words.length === 0) {
    return []
  }

  const all = await db.select({ id: persons.id, name: persons.name, page: persons.wikipediaPage }).from(persons)
  const written = await sourceNamesByPerson(db)
  const spellings = await readSpellingsByPerson(db)
  const matches = (text: string) => words.every((word) => plain(text).includes(word))
  const found = all
    .map((person) => ({ ...person, shown: person.name ?? person.page ?? '' }))
    .filter((person) =>
      [
        `${person.name ?? ''} ${person.page ?? ''}`,
        ...(written.get(person.id) ?? []),
        ...(spellings.get(person.id) ?? []),
      ].some(matches),
    )
    .sort((a, b) => a.shown.localeCompare(b.shown, 'nl') || a.id - b.id)
    .slice(0, mostPersonChoices)

  if (found.length === 0) {
    return []
  }

  const seasons = await db
    .select({ first: min(players.season), last: max(players.season), personId: players.personId })
    .from(players)
    .where(
      inArray(
        players.personId,
        found.map((person) => person.id),
      ),
    )
    .groupBy(players.personId)
  const seasonsOf = new Map(seasons.map((row) => [row.personId, row]))
  const told = await readPersonDetails(
    db,
    found.map((person) => person.id),
  )
  const suggestions = forSeason === undefined ? new Map() : await suggestionsFor(db, found, forSeason)

  return found.map((person) => {
    const played = seasonsOf.get(person.id)
    const details = [
      played === undefined || played.first === null
        ? 'nog in geen seizoen'
        : played.first === played.last
          ? played.first
          : `${played.first} tot en met ${played.last}`,
      // What tells him apart from a namesake (#2397); the seasons are named above.
      ...detailParts(told.get(person.id)!, { withoutSeasons: true }),
      person.page === null
        ? 'geen Wikipedia-pagina'
        : person.page === person.shown
          ? undefined
          : `Wikipedia: ${person.page}`,
    ].filter((detail) => detail !== undefined)

    // A person the search found by a spelling says which one (#2398).
    const spelling = matches(`${person.name ?? ''} ${person.page ?? ''}`)
      ? undefined
      : spellings.get(person.id)?.find(matches)

    if (spelling !== undefined) {
      details.push(`ook gespeld als ${spelling}`)
    }

    const suggestion = suggestions.get(person.id)

    return {
      id: person.id,
      label: `${person.shown} (${details.join(', ')})`,
      ...(suggestion === undefined ? {} : { suggestion }),
    }
  })
}

/**
 * Checks what an editor filled in. Returns the errors by `id`, or, when there are none, the
 * entry as the tables hold it. `mode` is the form: the one that adds has the list of persons,
 * and with a person chosen from it the fields of a new person stay empty.
 */
export function validatePlayer(
  values: PlayerValues,
  mode: 'add' | 'edit',
  now = new Date(),
): { entry: PlayerEntry; errors?: undefined } | { entry?: undefined; errors: PlayerErrors } {
  const errors: PlayerErrors = {}
  const chosen = mode === 'add' && values.persoon !== newPersonChoice && values.persoon !== ''
  const personId = chosen && /^[1-9]\d{0,9}$/u.test(values.persoon) ? Number(values.persoon) : null
  let page: null | string = null
  let name: EditorsName | null = null

  if (chosen) {
    if (personId === null) {
      errors.persoon = 'Kies een persoon uit de lijst, of een nieuwe persoon.'
    }

    for (const field of ['voornaam', 'tussenvoegsel', 'achternaam', 'wikipedia'] as const) {
      if (values[field] !== '') {
        errors[field] = 'Je koos een persoon die we al kennen. Laat dit veld leeg, of kies een nieuwe persoon.'
      }
    }
  } else {
    name = checkName(values, errors)
    page = checkPage(values.wikipedia, errors)
  }

  let shirtNumber: null | number = null

  if (values.rugnummer !== '') {
    if (/^[1-9]\d?$/u.test(values.rugnummer)) {
      shirtNumber = Number(values.rugnummer)
    } else {
      errors.rugnummer = 'Vul een getal van 1 tot en met 99 in, of laat het veld leeg.'
    }
  }

  let previousShirtNumber: null | number = null

  if (values.vorigrugnummer !== '') {
    if (!/^[1-9]\d?$/u.test(values.vorigrugnummer)) {
      errors.vorigrugnummer = 'Vul een getal van 1 tot en met 99 in, of laat het veld leeg.'
    } else if (Number(values.vorigrugnummer) === shirtNumber) {
      errors.vorigrugnummer = 'Het vorige rugnummer is gelijk aan het rugnummer. Vul het nummer in dat hij eerst droeg.'
    } else {
      previousShirtNumber = Number(values.vorigrugnummer)
    }
  }

  let shirtNumberFrom: null | string = null

  if (values.rugnummervanaf !== '') {
    if (isDay(values.rugnummervanaf)) {
      shirtNumberFrom = values.rugnummervanaf
    } else {
      errors.rugnummervanaf = 'Vul een datum in, zoals 2026-10-15, of laat het veld leeg.'
    }
  }

  const shirtNumberChange =
    shirtNumberChangeChoices.find((choice) => choice.value === values.rugnummerwissel)?.value ?? null

  if (values.rugnummerwissel !== '' && shirtNumberChange === null) {
    errors.rugnummerwissel = 'Kies wat er met het rugnummer is gebeurd.'
  } else if (shirtNumberChange === 'fout' && (values.vorigrugnummer !== '' || values.rugnummervanaf !== '')) {
    // A number that was wrong from the start did not change on a day.
    errors.rugnummerwissel =
      'Een nummer dat vanaf het begin fout was, heeft geen vorig rugnummer. Maak Vorig rugnummer en Nieuw nummer vanaf leeg, of kies dat het nummer tijdens het seizoen veranderde.'
  }

  // The two belong together: one without the other says nothing.
  if (values.vorigrugnummer !== '' && values.rugnummervanaf === '') {
    errors.rugnummervanaf = 'Vul in vanaf welke dag het rugnummer geldt, of maak het vorige rugnummer leeg.'
  } else if (values.vorigrugnummer === '' && values.rugnummervanaf !== '' && errors.rugnummervanaf === undefined) {
    errors.vorigrugnummer = 'Vul het rugnummer in dat hij eerst droeg, of maak de datum leeg.'
  }

  const position = playerPositions.find((choice) => choice === values.positie) ?? null

  if (values.positie !== '' && position === null) {
    errors.positie = 'Kies een positie uit de lijst.'
  }

  // The line and the country of the person, for a person we know and for a new one alike, and
  // the year of death the editors know better than Wikidata (#1147).
  const line = checkLine(values.linie, errors)
  const country = checkCountry(values.land, errors)
  const deathYear = checkDeathYear(values.overleden, errors, now)

  if (Object.keys(errors).length > 0) {
    return { errors }
  }

  return {
    entry: {
      country,
      deathYear,
      line,
      name,
      page,
      personId,
      position,
      previousShirtNumber,
      shirtNumber,
      shirtNumberChange: mode === 'edit' ? shirtNumberChange : null,
      shirtNumberFrom,
    },
  }
}

/** The sentence for a person, a name or a title that the season already has. */
function alreadyThere(
  same: Pick<NamedPlayer, 'name' | 'personId' | 'wikipediaPage'>,
  wanted: { name: string; page: null | string; personId: null | number },
  season: string,
) {
  if (same.personId !== null && same.personId === wanted.personId) {
    return `Deze persoon staat al in het seizoen ${season}, als ${same.name}. Pas die speler aan.`
  }
  if (same.wikipediaPage !== null && same.wikipediaPage === wanted.page) {
    return `Het seizoen ${season} heeft al een speler met deze Wikipedia-pagina: ${same.name}. Pas die speler aan.`
  }

  // The name of the source on that row may differ from the name we show for it.
  const now = same.name.toLocaleLowerCase('nl') === wanted.name.toLocaleLowerCase('nl') ? '' : `, nu ${same.name}`

  return `Het seizoen ${season} heeft al een speler met de naam ${wanted.name}${now}. Pas die speler aan, of geef deze een andere naam.`
}

/**
 * Gives the saved line-ups of the season in which the player has his old number the new one,
 * for a number that was wrong from the start (issue 1930), and returns how many it changed. A
 * line-up with another number stays: that number was filled in for that match. It refuses the
 * save, without the choice, when the editor did not say what happened to the number; for a
 * number that changed in the season, which asks for the day as before (issue 1076); for no new
 * number; and when another row of ours has the new number in one of those matches, which it
 * names, so the editor corrects that one first.
 */
async function correctLineUps(
  transaction: Transaction,
  {
    entry,
    lineUps,
    old,
    player,
  }: { entry: PlayerEntry; lineUps: LineUpsWithOldNumber; old: number; player: NamedPlayer },
): Promise<number> {
  if (entry.shirtNumberChange === null) {
    throw new Refusal(
      {
        rugnummerwissel: `${player.name} staat met rugnummer ${old} in ${lineUpCount(lineUps.count)} van ${lineUps.season}. Kies wat er met het rugnummer is gebeurd.`,
      },
      undefined,
      undefined,
      lineUps,
    )
  }
  if (entry.shirtNumberChange === 'tijdens') {
    throw new Refusal(
      {
        rugnummervanaf: `${player.name} staat met rugnummer ${old} in een opgeslagen opstelling. Vul in vanaf welke dag het nieuwe rugnummer geldt, zodat die wedstrijden het oude nummer houden.`,
      },
      undefined,
      { vorigrugnummer: String(old) },
      lineUps,
    )
  }
  if (entry.shirtNumber === null) {
    throw new Refusal(
      { rugnummer: 'Vul het rugnummer in dat hij vanaf het begin droeg.' },
      undefined,
      undefined,
      lineUps,
    )
  }

  const held = and(eq(matchAppearances.playerId, player.id), eq(matchAppearances.shirtNumber, old))
  const clashes = await transaction
    .select({ matchDate: matches.matchDate, name: shownAppearanceName(), opponent: matches.opponent })
    .from(matchAppearances)
    .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
    .where(
      and(
        inArray(
          matchAppearances.matchId,
          transaction.select({ id: matchAppearances.matchId }).from(matchAppearances).where(held),
        ),
        eq(matchAppearances.ours, true),
        eq(matchAppearances.shirtNumber, entry.shirtNumber),
        or(isNull(matchAppearances.playerId), ne(matchAppearances.playerId, player.id)),
      ),
    )
    .orderBy(asc(matches.matchDate))

  if (clashes.length > 0) {
    const named = clashes.map(
      (clash) =>
        `${longDayFormat.format(new Date(`${clash.matchDate}T12:00:00Z`))} tegen ${clash.opponent} (${clash.name})`,
    )

    throw new Refusal(
      {
        rugnummerwissel: `Rugnummer ${entry.shirtNumber} staat al bij een andere speler in ${clashes.length === 1 ? 'deze wedstrijd' : 'deze wedstrijden'}: ${named.join('; ')}. Verbeter eerst het nummer van die speler in de wedstrijdgegevens. Er is niets opgeslagen.`,
      },
      undefined,
      undefined,
      lineUps,
    )
  }

  const [result] = await transaction.update(matchAppearances).set({ shirtNumber: entry.shirtNumber }).where(held)

  return result.affectedRows
}

async function findPerson(db: Pick<Database, 'select'>, id: number) {
  const [person] = await db
    .select({
      country: persons.country,
      deathDate: persons.deathDate,
      familyName: persons.familyName,
      familyNamePrefix: persons.familyNamePrefix,
      givenName: persons.givenName,
      id: persons.id,
      line: persons.line,
      name: persons.name,
      wikipediaPage: persons.wikipediaPage,
    })
    .from(persons)
    .where(eq(persons.id, id))

  return person
}

/** A calendar day as `2026-10-15`, one that exists. */
function isDay(text: string) {
  const found = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(text)

  if (found === null || Number(found[1]) < 1900) {
    return false
  }

  const moment = new Date(`${text}T00:00:00Z`)

  return !Number.isNaN(moment.getTime()) && moment.toISOString().startsWith(text)
}

/** "1 opgeslagen opstelling" or "11 opgeslagen opstellingen". */
function lineUpCount(n: number) {
  return `${n} opgeslagen ${n === 1 ? 'opstelling' : 'opstellingen'}`
}

/**
 * The saved line-ups of the season of the player in which he has `number`, as the form counts
 * them: undefined for none. The line-ups of a player are those of his row, which is one season.
 */
async function lineUpsWithNumber(
  db: Pick<Database, 'select'>,
  player: Pick<Player, 'id' | 'season'>,
  number: number,
): Promise<LineUpsWithOldNumber | undefined> {
  const [held] = await db
    .select({ n: count() })
    .from(matchAppearances)
    .where(and(eq(matchAppearances.playerId, player.id), eq(matchAppearances.shirtNumber, number)))
  const n = held?.n ?? 0

  return n === 0 ? undefined : { count: n, season: player.season }
}

/**
 * The person a player has after the editor gave him a title he did not have. A title that
 * belongs to his person, or to nobody while his person has none, is fine; a player without a
 * person gets the person of the title.
 */
async function personOfNewPage(
  transaction: Transaction,
  { entry, person }: { entry: PlayerEntry & { name: EditorsName; page: string }; person: AdminPlayer['person'] },
): Promise<number> {
  if (person === undefined) {
    return (await findOrAddEditorsPerson(transaction, { name: entry.name, page: entry.page })).id
  }

  const [remembered] = await transaction
    .select({ personId: personPages.personId })
    .from(personPages)
    .where(eq(personPages.page, entry.page))
  const [titled] = await transaction
    .select({ personId: persons.id })
    .from(persons)
    .where(eq(persons.wikipediaPage, entry.page))
  const owner = remembered?.personId ?? titled?.personId

  if (owner === person.id) {
    return person.id
  }
  if (owner !== undefined) {
    const other = await findPerson(transaction, owner)
    const [own, theirs] = personLabels(person, other ?? { id: owner, name: null, wikipediaPage: null })

    throw new Refusal(
      {
        wikipedia: `Deze pagina hoort bij een andere persoon: ${theirs}. Is dat dezelfde persoon? Voeg de twee dan samen met de link onder dit veld.`,
      },
      { label: `Voeg ${own} samen met ${theirs}`, personId: person.id, withId: owner },
    )
  }
  if (person.wikipediaPage !== null) {
    throw new Refusal({
      wikipedia: `Deze persoon heeft al een Wikipedia-pagina: ${person.wikipediaPage}. De import herkent een persoon aan die pagina, daarom blijft ze zoals ze is. Zet de pagina terug zoals ze was om de rest te bewaren.`,
    })
  }

  await givePersonPage(transaction, person.id, entry.page)

  return person.id
}

/** The row of a player with the name we show, locked until the transaction ends. */
function readForUpdate(transaction: Transaction, id: number): Promise<NamedPlayer[]> {
  return transaction
    .select({ ...getTableColumns(players), name: shownPlayerName() })
    .from(players)
    .where(eq(players.id, id))
    .for('update')
}

/** The season before a season: `2026/27` is preceded by `2025/26`. */
function seasonBefore(season: string) {
  const year = Number(season.slice(0, 4)) - 1

  return `${year}/${String(year + 1).slice(2)}`
}

/** The names the sources wrote on the rows of each person: squads, line-ups and goals. */
async function sourceNamesByPerson(db: Pick<Database, 'select' | 'selectDistinct'>): Promise<Map<number, string[]>> {
  const rows = await Promise.all([
    db.select({ name: players.sourceName, personId: players.personId }).from(players),
    db
      .selectDistinct({
        name: matchAppearances.sourceName,
        personId: sql<null | number>`coalesce(${players.personId}, ${matchAppearances.personId})`,
      })
      .from(matchAppearances)
      .leftJoin(players, eq(players.id, matchAppearances.playerId)),
    db
      .selectDistinct({
        name: matchGoals.sourceName,
        personId: sql<null | number>`coalesce(${matchGoals.personId}, ${players.personId})`,
      })
      .from(matchGoals)
      .leftJoin(players, eq(players.id, matchGoals.playerId)),
  ])
  const names = new Map<number, string[]>()

  for (const { name, personId } of rows.flat()) {
    if (personId !== null) {
      names.set(Number(personId), [...(names.get(Number(personId)) ?? []), name])
    }
  }

  return names
}

/**
 * Adds a player to the squad of a season, with the source `redactie`. The person is the one
 * the editor chose, or the person of the title, or a new one (`findOrAddEditorsPerson`). A
 * person, a name or a title the season already has is refused. Writes `player.add`, so there is
 * no player without a row and no row without a player. Every field the editor filled
 * in is the editors' from then on (`players.editors_fields`, issue 1022): the importer
 * leaves them alone and fills in the rest. A line or a country the editor chose goes to the
 * person, with the source `manual` (#1051); an empty one leaves the person as he is, because
 * the form does not show what a person we know has.
 */
async function storePlayer(
  db: Database,
  userId: number,
  season: string,
  entry: PlayerEntry,
  now = new Date(),
): Promise<AddPlayerOutcome> {
  try {
    return await db.transaction(async (transaction) => {
      // Where an error about the person goes: the list, or the field that named him.
      const personField = entry.personId === null ? (entry.page === null ? 'achternaam' : 'wikipedia') : 'persoon'
      let personId = entry.personId
      let created = false

      if (personId === null) {
        if (entry.name === null) {
          throw new Refusal({ achternaam: 'Vul de achternaam in.' })
        }

        ;({ created, id: personId } = await findOrAddEditorsPerson(transaction, { name: entry.name, page: entry.page }))
      }

      const [person] = await transaction.select().from(persons).where(eq(persons.id, personId))

      if (person === undefined) {
        throw new Refusal({ persoon: 'Deze persoon bestaat niet meer. Zoek hem opnieuw, of maak een nieuwe persoon.' })
      }

      const name = playerNameOf(person)

      if (name === '' || [...name].length > playerNameMaxLength) {
        throw new Refusal({
          [personField]: `De naam van deze persoon past niet: hoogstens ${playerNameMaxLength} tekens.`,
        })
      }

      const page = person.wikipediaPage
      const [same] = await transaction
        .select({ name: shownPlayerName(), personId: players.personId, wikipediaPage: players.wikipediaPage })
        .from(players)
        .where(
          and(
            eq(players.season, season),
            or(
              eq(players.personId, personId),
              eq(players.sourceName, name),
              eq(shownPlayerName(), name),
              page === null ? undefined : eq(players.wikipediaPage, page),
            ),
          ),
        )

      if (same !== undefined) {
        throw new Refusal({
          [same.personId === personId || entry.personId !== null
            ? personField
            : same.wikipediaPage !== null && same.wikipediaPage === page
              ? 'wikipedia'
              : 'achternaam']: alreadyThere(same, { name, page, personId }, season),
        })
      }

      const [{ insertId }] = await transaction.insert(players).values({
        editorsFields: [
          ...(entry.shirtNumber === null ? [] : (['shirt_number'] as const)),
          ...(entry.position === null ? [] : (['position'] as const)),
          ...(page === null ? [] : (['wikipedia_page'] as const)),
        ],
        personId,
        position: entry.position,
        previousShirtNumber: entry.previousShirtNumber,
        searchTerm: searchTermOf(person, name),
        season,
        shirtNumber: entry.shirtNumber,
        shirtNumberFrom: entry.shirtNumberFrom,
        source: 'redactie',
        sourceName: name,
        wikipediaPage: page,
      })

      const facts = {
        ...(entry.country === null || entry.country === person.country ? {} : { country: entry.country }),
        ...(entry.line === null || entry.line === person.line ? {} : { line: entry.line }),
        ...(entry.deathYear === null || entry.deathYear === yearOf(person.deathDate)
          ? {}
          : { deathYear: entry.deathYear }),
      }

      await setEditorsPersonFacts(transaction, personId, facts)

      const personChanges = [
        facts.line === undefined ? undefined : `linie van de persoon: ${person.line ?? 'geen'} → ${facts.line}`,
        facts.country === undefined ? undefined : `land van de persoon: ${person.country ?? 'geen'} → ${facts.country}`,
        facts.deathYear === undefined
          ? undefined
          : `jaar van overlijden van de persoon: ${yearOf(person.deathDate) ?? 'geen'} → ${facts.deathYear}`,
      ]
        .filter((change) => change !== undefined)
        .map((change) => `, ${change}`)
        .join('')

      await recordAction(
        transaction,
        {
          action: 'player.add',
          detail: `Toegevoegd: ${name}, ${season}, rugnummer: ${entry.shirtNumber ?? 'geen'}${entry.previousShirtNumber === null ? '' : `, vorig rugnummer: ${entry.previousShirtNumber} tot ${entry.shirtNumberFrom}`}, positie: ${entry.position ?? 'onbekend'}, Wikipedia: ${page ?? 'geen'}, persoon ${personId}${created ? ' (nieuw)' : ''}${personChanges}`,
          itemId: insertId,
          userId,
        },
        now,
      )

      return { id: insertId, status: 'added' } as const
    })
  } catch (error) {
    // A refused player rolls the transaction back, so a person made on the way is not kept.
    if (error instanceof Refusal) {
      return { errors: error.errors, status: 'refused' }
    }

    throw error
  }
}

/**
 * Changes a player: the name, the shirt number, the line and the title. A name the editor
 * changed goes to the person only, with the source `redactie`, so it changes in every season
 * and every line-up; the rows keep the name of their source (#1697). A player without a person
 * gets one for it. A new title gives a person without one his title, and gives a player
 * without a person the person of the title; a title that belongs to another person is refused,
 * and the outcome names the two persons, because joining them is done on a page of its own
 * (issue 977). The goals of a player who gets a person get it too. Writes `player.edit` with
 * what changed, and nothing for a save that changes nothing. Each field that changed is the
 * editors' from then on (`players.editors_fields`, issue 1022), so the importer leaves it
 * alone. A line or a country that differs from what his person has goes to the person (#1051):
 * a value with the source `manual`, and an empty one takes it away, so the importer fills it
 * in again. That is so only for the person the form showed: a player without a person, or one
 * who gets another person in this save, keeps what that person has.
 */
async function storePlayerEdit(
  db: Database,
  userId: number,
  id: number,
  entry: PlayerEntry,
  now = new Date(),
): Promise<EditPlayerOutcome> {
  try {
    return await db.transaction(async (transaction) => {
      const [player] = await readForUpdate(transaction, id)

      if (player === undefined) {
        return { status: 'missing' } as const
      }
      if (entry.name === null) {
        throw new Refusal({ achternaam: 'Vul de achternaam in.' })
      }

      const person = player.personId === null ? undefined : await findPerson(transaction, player.personId)
      const name = joinNameParts(entry.name)
      const before = nameValuesOf(player, person)
      const renamed =
        (entry.name.givenName ?? '') !== before.voornaam ||
        (entry.name.familyNamePrefix ?? '') !== before.tussenvoegsel ||
        entry.name.familyName !== before.achternaam
      let personId = player.personId

      if (entry.page !== null && entry.page !== player.wikipediaPage) {
        personId = await personOfNewPage(transaction, {
          entry: { ...entry, name: entry.name, page: entry.page },
          person,
        })
      }

      // A player without a person who gets another name gets a person, who holds the name. With
      // a page that a person has already, he is that person, so this comes before the check on
      // the season.
      if (renamed && personId === null) {
        personId = (await findOrAddEditorsPerson(transaction, { name: entry.name, page: entry.page })).id
      }

      // A name is no reason to refuse: it is the person's, and the rows keep their own.
      const taken = [
        entry.page === null ? undefined : eq(players.wikipediaPage, entry.page),
        personId === null || personId === player.personId ? undefined : eq(players.personId, personId),
      ].filter((condition) => condition !== undefined)
      const [same] =
        taken.length === 0
          ? []
          : await transaction
              .select({ name: shownPlayerName(), personId: players.personId, wikipediaPage: players.wikipediaPage })
              .from(players)
              .where(and(eq(players.season, player.season), ne(players.id, id), or(...taken)))

      if (same !== undefined) {
        throw new Refusal({ wikipedia: alreadyThere(same, { name, page: entry.page, personId }, player.season) })
      }

      // A number that changes for a player who is in a saved line-up with his old number. The
      // editor chooses what happened (issue 1930): it changed in the season, and the old number
      // is kept with the day the new one counts from, which is asked for; or it was wrong from
      // the start, and those line-ups get the new number too.
      let corrected = 0

      if (
        entry.shirtNumber !== player.shirtNumber &&
        player.shirtNumber !== null &&
        entry.previousShirtNumber === null &&
        entry.shirtNumberFrom === null
      ) {
        const lineUps = await lineUpsWithNumber(transaction, player, player.shirtNumber)

        if (lineUps !== undefined) {
          corrected = await correctLineUps(transaction, { entry, lineUps, old: player.shirtNumber, player })
        }
      }

      // The line and the country of the person the form showed, where they differ.
      const shown = person !== undefined && personId === person.id ? person : undefined
      const facts =
        shown === undefined
          ? {}
          : {
              ...(entry.country === shown.country ? {} : { country: entry.country }),
              ...(entry.line === shown.line ? {} : { line: entry.line }),
              ...(entry.deathYear === yearOf(shown.deathDate) ? {} : { deathYear: entry.deathYear }),
            }

      const edited: PlayerField[] = [
        ...(entry.shirtNumber === player.shirtNumber ? [] : (['shirt_number'] as const)),
        ...(entry.position === player.position ? [] : (['position'] as const)),
        ...(entry.page === player.wikipediaPage ? [] : (['wikipedia_page'] as const)),
      ]
      const changes = [
        renamed && name !== player.name ? `naam: ${player.name} → ${name}` : undefined,
        entry.shirtNumber === player.shirtNumber
          ? undefined
          : `rugnummer: ${player.shirtNumber ?? 'geen'} → ${entry.shirtNumber ?? 'geen'}${corrected === 0 ? '' : `, verbeterd in ${corrected} ${corrected === 1 ? 'opstelling' : 'opstellingen'}`}`,
        entry.previousShirtNumber === player.previousShirtNumber && entry.shirtNumberFrom === player.shirtNumberFrom
          ? undefined
          : `vorig rugnummer: ${player.previousShirtNumber ?? 'geen'} tot ${player.shirtNumberFrom ?? 'geen'} → ${entry.previousShirtNumber ?? 'geen'} tot ${entry.shirtNumberFrom ?? 'geen'}`,
        entry.position === player.position
          ? undefined
          : `positie: ${player.position ?? 'onbekend'} → ${entry.position ?? 'onbekend'}`,
        entry.page === player.wikipediaPage
          ? undefined
          : `Wikipedia: ${player.wikipediaPage ?? 'geen'} → ${entry.page ?? 'geen'}`,
        personId === player.personId ? undefined : `persoon: ${player.personId ?? 'geen'} → ${personId ?? 'geen'}`,
        // The parts can change while the whole name stays, such as a prefix that moves.
        renamed && person !== undefined && name === player.name ? 'naam in delen van de persoon' : undefined,
        facts.line === undefined
          ? undefined
          : `linie van de persoon: ${shown?.line ?? 'geen'} → ${facts.line ?? 'geen'}`,
        facts.country === undefined
          ? undefined
          : `land van de persoon: ${shown?.country ?? 'geen'} → ${facts.country ?? 'geen'}`,
        facts.deathYear === undefined
          ? undefined
          : `jaar van overlijden van de persoon: ${yearOf(shown?.deathDate) ?? 'geen'} → ${facts.deathYear ?? 'geen'}`,
      ].filter((change) => change !== undefined)

      if (changes.length === 0) {
        return { status: 'unchanged' } as const
      }
      if (renamed && personId !== null) {
        await setEditorsName(transaction, personId, entry.name)
      }
      if (shown !== undefined) {
        await setEditorsPersonFacts(transaction, shown.id, facts)
      }

      await transaction
        .update(players)
        .set({
          editorsFields: [...new Set([...player.editorsFields, ...edited])],
          personId,
          position: entry.position,
          previousShirtNumber: entry.previousShirtNumber,
          shirtNumber: entry.shirtNumber,
          shirtNumberFrom: entry.shirtNumberFrom,
          wikipediaPage: entry.page,
        })
        .where(eq(players.id, id))

      if (personId !== null && player.personId === null) {
        await transaction
          .update(matchGoals)
          .set({ personId })
          .where(and(eq(matchGoals.playerId, id), isNull(matchGoals.personId)))
      }

      await recordAction(
        transaction,
        {
          action: 'player.edit',
          detail: `Aangepast: ${player.name}, ${player.season}. ${changes.join('; ')}`,
          itemId: id,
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
        ...(error.lineUps === undefined ? {} : { lineUps: error.lineUps }),
        ...(error.merge === undefined ? {} : { merge: error.merge }),
        ...(error.values === undefined ? {} : { values: error.values }),
      }
    }

    throw error
  }
}

/**
 * Takes a player out of the squad of his season: `in_squad` goes off, with the moment, and
 * `removed_by_editors` on, so no import puts him back (issue 3041). The row stays, as it does
 * when the importer finds a player gone. A player with a goal or an
 * appearance belongs to the season and stays in. Writes `player.remove`.
 */
async function storePlayerRemoval(
  db: Database,
  userId: number,
  id: number,
  now = new Date(),
): Promise<RemovePlayerOutcome> {
  return db.transaction(async (transaction) => {
    const [player] = await readForUpdate(transaction, id)

    if (player === undefined) {
      return 'missing'
    }
    if (!player.inSquad) {
      return 'unchanged'
    }

    const { appearances, goals } = await usageOf(transaction, id)

    if (appearances > 0 || goals > 0) {
      return 'in-use'
    }

    await transaction
      .update(players)
      .set({ inSquad: false, leftSquadAt: now, removedByEditors: true })
      .where(eq(players.id, id))
    await recordAction(
      transaction,
      {
        action: 'player.remove',
        detail: `Uit de selectie gehaald: ${player.name}, ${player.season}`,
        itemId: id,
        userId,
      },
      now,
    )

    return 'done'
  })
}

/**
 * The number each person had in the season before `season`, when nobody still in the squad of
 * `season` has it.
 */
async function suggestionsFor(
  db: Pick<Database, 'select'>,
  found: readonly { id: number }[],
  season: string,
): Promise<Map<number, { number: number; season: string }>> {
  const before = seasonBefore(season)
  const [earlier, taken] = await Promise.all([
    db
      .select({ number: players.shirtNumber, personId: players.personId })
      .from(players)
      .where(
        and(
          eq(players.season, before),
          inArray(
            players.personId,
            found.map((person) => person.id),
          ),
        ),
      ),
    db
      .select({ number: players.shirtNumber })
      .from(players)
      .where(and(eq(players.season, season), eq(players.inSquad, true))),
  ])
  const used = new Set(taken.map((row) => row.number))
  const suggested = new Map<number, { number: number; season: string }>()

  for (const row of earlier) {
    if (row.personId !== null && row.number !== null && !used.has(row.number)) {
      suggested.set(row.personId, { number: row.number, season: before })
    }
  }

  return suggested
}

/** The year of a date as `2020-01-01`, or null for none. */
function yearOf(date: null | string | undefined): null | number {
  return date === undefined || date === null ? null : Number(date.slice(0, 4))
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll(/[\s‐-―-]+/gu, ' ')
    .trim()

/** Adds a player (see `storePlayer`) and works out the completeness of the season again. */
export async function addPlayer(
  db: Database,
  userId: number,
  season: string,
  entry: PlayerEntry,
  now = new Date(),
): Promise<AddPlayerOutcome> {
  const outcome = await storePlayer(db, userId, season, entry, now)

  if (outcome.status === 'added') {
    await refreshCompleteness(db, season, now)
    await refreshPlayerAddresses(db)
  }

  return outcome
}

/** Changes a player (see `storePlayerEdit`) and rates the season again. */
export async function editPlayer(
  db: Database,
  userId: number,
  id: number,
  entry: PlayerEntry,
  now = new Date(),
): Promise<EditPlayerOutcome> {
  const outcome = await storePlayerEdit(db, userId, id, entry, now)

  if (outcome.status === 'changed') {
    const [player] = await db.select({ season: players.season }).from(players).where(eq(players.id, id))

    if (player !== undefined) {
      await refreshCompleteness(db, player.season, now)
    }
    await refreshPlayerAddresses(db)
  }

  return outcome
}

/**
 * The saved line-ups that hold the number the player has now, for a form that comes back with
 * an error while the editor chose what happened to the number: the choice stays on the form.
 */
export async function findLineUpsWithOldNumber(
  db: Pick<Database, 'select'>,
  id: number,
): Promise<LineUpsWithOldNumber | undefined> {
  const [player] = await db
    .select({ id: players.id, season: players.season, shirtNumber: players.shirtNumber })
    .from(players)
    .where(eq(players.id, id))

  return player === undefined || player.shirtNumber === null
    ? undefined
    : lineUpsWithNumber(db, player, player.shirtNumber)
}

/**
 * Works out the chance that the list of a season is the whole squad again, after its players
 * changed (#1040), also when two rows of a season became one (issue 977). The change of the
 * player stays when this fails: it logs a warning, and the
 * next import of that season works the row out again.
 */
export async function refreshCompleteness(db: Database, season: string, now: Date): Promise<void> {
  try {
    await storeCompleteness(db, season, undefined, now)
  } catch (error) {
    console.warn(adminFailure(`work out the completeness of ${season} after a change of a player`, error))
  }
}

/**
 * Gives the players the addresses of their pages after the editors added, changed or merged one
 * (#1079): a new player gets a page and a new name a new address. The change of the player
 * stays when this fails: it logs a warning, and the next import does it.
 */
export async function refreshPlayerAddresses(db: Database): Promise<void> {
  try {
    await updatePlayerAddresses(db)
  } catch (error) {
    console.warn(adminFailure('update the addresses of the players after a change of a player', error))
  }
}

/** Takes a player out of the squad (see `storePlayerRemoval`) and rates the season again. */
export async function removePlayer(
  db: Database,
  userId: number,
  id: number,
  now = new Date(),
): Promise<RemovePlayerOutcome> {
  const outcome = await storePlayerRemoval(db, userId, id, now)

  if (outcome === 'done') {
    const [player] = await db.select({ season: players.season }).from(players).where(eq(players.id, id))

    if (player !== undefined) {
      await refreshCompleteness(db, player.season, now)
    }
  }

  return outcome
}

/**
 * Puts a player who is out of the squad of his season back in it (issue 2412). The log has no
 * action of its own for it, which would ask for a migration: it is a change of a player.
 */
export async function restorePlayer(
  db: Database,
  userId: number,
  id: number,
  now = new Date(),
): Promise<'done' | 'missing' | 'unchanged'> {
  const outcome = await db.transaction(async (transaction) => {
    const [player] = await readForUpdate(transaction, id)

    if (player === undefined) {
      return 'missing' as const
    }
    if (player.inSquad) {
      return 'unchanged' as const
    }

    await transaction
      .update(players)
      .set({ inSquad: true, leftSquadAt: null, removedByEditors: false })
      .where(eq(players.id, id))
    await recordAction(
      transaction,
      {
        action: 'player.edit',
        detail: `Weer in de selectie gezet: ${player.name}, ${player.season}`,
        itemId: id,
        userId,
      },
      now,
    )

    return 'done' as const
  })

  if (outcome === 'done') {
    const [player] = await db.select({ season: players.season }).from(players).where(eq(players.id, id))

    if (player !== undefined) {
      await refreshCompleteness(db, player.season, now)
    }
  }

  return outcome
}

/**
 * The surname the search page looks for (`van Aken`): the prefix and the family name, or for a
 * person without a name in parts the name without its first word, as the importer works it
 * out.
 */
export function searchTermOf(name: Pick<Person, 'familyName' | 'familyNamePrefix'>, whole: string) {
  if (name.familyName !== null) {
    return [name.familyNamePrefix, name.familyName].filter(Boolean).join(' ')
  }

  const words = whole.split(' ').filter(Boolean)

  return words.length < 2 ? words.join(' ') : words.slice(1).join(' ')
}

/**
 * The name of the row of a player of this person: the name of the person, or, while the
 * importer has not read his article, its title without the addition between brackets.
 */
function playerNameOf(person: Pick<Person, 'name' | 'wikipediaPage'>) {
  return person.name ?? (person.wikipediaPage ?? '').replace(/\s*\([^)]*\)$/u, '')
}

/** What holds a player in the squad: his goals, and where he played. */
async function usageOf(db: Pick<Database, 'select'>, id: number) {
  const [[goals], [played], [counted]] = await Promise.all([
    db.select({ n: count() }).from(matchGoals).where(eq(matchGoals.playerId, id)),
    db.select({ n: count() }).from(matchAppearances).where(eq(matchAppearances.playerId, id)),
    db
      .select({ n: count() })
      .from(playerSeasonStats)
      .where(
        and(
          eq(playerSeasonStats.playerId, id),
          or(gt(playerSeasonStats.appearances, 0), gt(playerSeasonStats.goals, 0)),
        ),
      ),
  ])

  return { appearances: (played?.n ?? 0) + (counted?.n ?? 0), goals: goals?.n ?? 0 }
}
