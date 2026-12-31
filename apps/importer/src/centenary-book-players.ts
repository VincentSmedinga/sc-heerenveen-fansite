// Who the players of ours in the files of the centenary book are, for the step `jubileumboek`
// (`centenary-book.ts`). A name that is in `players` of the season is that row. A name that
// isn't gets a row when one person we know has exactly that name, or when `newPlayers` of the
// file has it: only that list makes a new person, so a misread letter never becomes a second
// player with his own page. Every other name refuses the files before anything is written, with
// the closest names we know as a suggestion, never as a link. Another spelling of a person
// (`person_spellings`) makes a name known too: it is never new, and it is suggested. The rows
// and persons the book added are kept with its matches (`centenary-book-originals.ts`), so
// `remove:centenary-book` takes out exactly those. A new person gets the address of his page as
// every person does (`updatePlayerAddresses`).
import type { MySqlTable } from 'drizzle-orm/mysql-core'

import { readSpelledPersons } from '@fansite/db/person-spellings'
import {
  clubSquadPlayers,
  fantasyPicks,
  matchAppearances,
  matchBookOriginals,
  matchGoals,
  matchPenaltyMisses,
  matchPlayerRatings,
  matchSourceAssists,
  matchUnrecordedCards,
  oldSeasonRatings,
  opponentPersonChoices,
  opponentScorerChoices,
  type Person,
  persons,
  personSpellings,
  type Player,
  playerFieldDifferences,
  type PlayerPosition,
  players,
  playerSeasonStats,
  playerStatDifferences,
  supporterStories,
} from '@fansite/db/schema'
import { nameKey } from '@fansite/shared/player-name'
import { and, asc, count, eq, inArray, isNull, or, type SQL } from 'drizzle-orm'

import type { CentenaryBookMatch, CentenaryBookSeason } from './centenary-book-file.ts'
import type { OldSiteDatabase } from './old-site-step.ts'

import { CentenaryBookError, ourNamesOf } from './centenary-book-file.ts'
import { type AddedPlayer, keepAddedPlayers, readAddedPlayers } from './centenary-book-originals.ts'
import { fitsColumns, fold, manualNames, personNameOf } from './person-name.ts'
import { personNames } from './person-names.ts'
import { searchTerm } from './read-squad.ts'

/** The source in `players` of a row the book adds: a player from the data of the matches. */
const addedSource = 'wedstrijdgegevens'

/** The most names a suggestion gives. */
const mostSuggestions = 3

export type BookPlayers = {
  additions: Addition[]
  /** Lines for the log about names, filled in by the plan. */
  notes: { kind: 'addedPlayer' | 'newPlayer' | 'otherName'; text: string }[]
  /** By season and name. `addBookPlayers` fills in the rows it adds. */
  playersOf: Map<string, Map<string, PlayerRow>>
}

/** A player of ours as `players` has him in the season. */
export type PlayerRow = { id: number; personId: null | number }

/** A row the book is going to add to `players`. */
type Addition = {
  country: null | string
  name: string
  /** A person we have, or one that is made first. */
  person: NewPerson | { id: number; madeByBook: boolean }
  position: null | PlayerPosition
  season: string
  wikipediaPage: null | string
}

/**
 * A row that is planned: the next match of the season finds the name, and gets the row later.
 */
const planned: PlayerRow = { id: 0, personId: null }

/** A person the files make: one for a name, also when two seasons have him. */
type NewPerson = { id: null | number; name: string }

/** What is wrong with a name, with the line that counts the names with that fault. */
const faults = {
  known: (total: number) => `${total} names in newPlayers are known already`,
  long: (total: number) => `${total} names in newPlayers are too long for a person`,
  twice: (total: number) => `${total} names fit more than one person`,
  unknown: (total: number) => `${total} players of the centenary book are not in players of their season`,
} as const

type Fault = { kind: keyof typeof faults; text: string }

const same = (a: string, b: string) => a.normalize('NFC') === b.normalize('NFC')

/** Makes the new persons and the new rows of `players`, and returns them by season. */
export async function addBookPlayers(
  db: Pick<OldSiteDatabase, 'insert'>,
  plan: BookPlayers,
): Promise<Map<string, AddedPlayer[]>> {
  const added = new Map<string, AddedPlayer[]>()

  for (const { country, name, person, position, season, wikipediaPage } of plan.additions) {
    if (person.id === null) {
      const parts = personNameOf(name, null, manualNames(personNames))
      const [{ insertId }] = await db.insert(persons).values({
        familyName: parts.familyName,
        familyNamePrefix: parts.familyNamePrefix,
        givenName: parts.givenName,
        name: parts.name,
        nameSource: parts.source,
      })

      person.id = insertId
    }

    const personId = person.id
    const values = { country, personId, position, wikipediaPage }
    const [{ insertId }] = await db
      .insert(players)
      .values({ ...values, searchTerm: searchTerm(name), season, source: addedSource, sourceName: name })

    plan.playersOf.get(season)!.set(name, { id: insertId, personId })
    added.set(season, [
      ...(added.get(season) ?? []),
      { ...values, madePerson: 'madeByBook' in person ? person.madeByBook : true, name, playerId: insertId },
    ])
  }

  return added
}

/**
 * Who each player of ours in these seasons is. It only reads. It throws when a name can't be
 * matched, with all such names at once, so the files can be put right in one go.
 */
export async function planBookPlayers(
  db: Pick<OldSiteDatabase, 'select'>,
  seasons: readonly CentenaryBookSeason[],
): Promise<BookPlayers> {
  const plan: BookPlayers = { additions: [], notes: [], playersOf: new Map() }
  const people = await db
    .select({ id: persons.id, name: persons.name, wikipediaPage: persons.wikipediaPage })
    .from(persons)
    .orderBy(asc(persons.id))
  const own = await bookOwn(db)
  const spelled = await readSpelledPersons(db)
  const spelledIds = (name: string) => [...(spelled.get(nameKey(name)) ?? [])]
  const created = new Map<string, NewPerson>()
  // By season and name, so a name is counted once for each season.
  const found = new Map<string, Fault>()

  for (const { matches: bookMatches, newPlayers = [], season } of seasons) {
    const rows = await db.select().from(players).where(eq(players.season, season)).orderBy(asc(players.id))
    const squad = new Map<string, PlayerRow>(
      rows.map((row) => [row.sourceName, { id: row.id, personId: row.personId }]),
    )
    const listed = new Map(newPlayers.map((one) => [one.name, one]))
    const pages = new Set(rows.map((row) => row.wikipediaPage))
    const fault = (kind: Fault['kind'], name: string, text: string) => found.set(`${season}|${name}`, { kind, text })

    plan.playersOf.set(season, squad)

    // A name of the list must be new, or be what the book added itself in an earlier run.
    for (const name of listed.keys()) {
      const inSquad = rows.filter((row) => fold(row.sourceName) === fold(name))
      const known = people.filter((one) => one.name !== null && fold(one.name) === fold(name))

      const others = [...known.map((one) => one.id), ...spelledIds(name)]

      if (inSquad.some((row) => !own.rows.has(row.id)) || others.some((id) => !own.persons.has(id))) {
        fault('known', name, `${name} (${season}) is in newPlayers, but we know the name: take it off the list`)
      }
    }

    for (const match of bookMatches) {
      for (const name of ourNamesOf(match)) {
        if (squad.has(name) || found.has(`${season}|${name}`)) {
          continue
        }

        const entry = listed.get(name)
        const addition = {
          country: entry?.country ?? null,
          name,
          position: entry?.position ?? null,
          season,
          wikipediaPage: null,
        }
        const fits = people.filter((one) => one.name !== null && same(one.name, name))
        const pending = created.get(name)
        const where = `${name} (${season}, first ${match.date} ${match.competition} ${match.opponent})`

        // Everyone the name can be: by the name itself or by another spelling of a person.
        const candidates = new Set([...fits.map((one) => one.id), ...spelledIds(name)])

        if (candidates.size + (pending === undefined ? 0 : 1) > 1) {
          fault('twice', name, `${where}: more than one person has this name, so add the right one to the squad`)
          continue
        }

        const person = fits[0]

        // A spelling says who it may be, and never links.
        if (person === undefined && candidates.size > 0) {
          const meant = [...candidates].map((id) => {
            const row = rows.find((one) => one.personId === id)

            return row === undefined ? people.find((one) => one.id === id)!.name! : `${row.sourceName} (in the squad)`
          })

          fault('unknown', name, `${where}: perhaps ${meant.join(' or ')}`)
          continue
        }

        const ofPerson = person === undefined ? undefined : rows.find((row) => row.personId === person.id)

        if (ofPerson !== undefined) {
          squad.set(name, { id: ofPerson.id, personId: ofPerson.personId })
          plan.notes.push({ kind: 'otherName', text: `${name} (${season}) is ${ofPerson.sourceName} of the squad` })
          continue
        }

        // A row under another spelling would make the name twice in one season.
        const taken = rows.some((row) => fold(row.sourceName) === fold(name))

        if (!taken && person !== undefined) {
          plan.additions.push({
            ...addition,
            person: { id: person.id, madeByBook: own.persons.has(person.id) },
            wikipediaPage: pages.has(person.wikipediaPage) ? null : person.wikipediaPage,
          })
          plan.notes.push({ kind: 'addedPlayer', text: `${name} (${season}) is added to the squad: we know him` })
          squad.set(name, planned)
        } else if (!taken && pending !== undefined) {
          plan.additions.push({ ...addition, person: pending })
          plan.notes.push({ kind: 'addedPlayer', text: `${name} (${season}) is added to the squad: we know him` })
          squad.set(name, planned)
        } else if (!taken && entry !== undefined) {
          if (!fitsColumns(personNameOf(name, null, manualNames(personNames)))) {
            fault('long', name, `${where}: the name does not fit the columns of a person`)
            continue
          }

          const made = { id: null, name }

          created.set(name, made)
          plan.additions.push({ ...addition, person: made })
          plan.notes.push({ kind: 'newPlayer', text: `${name} (${season}) is a new player` })
          squad.set(name, planned)
        } else {
          const close = suggestions(
            name,
            rows.map((row) => row.sourceName),
            people.flatMap((one) => (one.name === null ? [] : [one.name])),
          )

          fault('unknown', name, close.length === 0 ? where : `${where}: perhaps ${close.join(' or ')}`)
        }
      }
    }
  }

  if (found.size > 0) {
    const all = [...found.values()]
    const counts = Object.entries(faults).flatMap(([kind, line]) => {
      const total = all.filter((one) => one.kind === kind).length

      return total === 0 ? [] : [line(total)]
    })
    const what = `${counts.join(', ')}, so nothing was written`

    throw new CentenaryBookError(`${what}.`, `${what}: ${all.map((one) => one.text).join('; ')}`)
  }

  return plan
}

/**
 * Keeps each added player with a match that has a kept row: the first that names him, or else
 * another of the season. A match that was the book's already without one gets none. It throws
 * when the season has no match with a row, so the run writes nothing.
 */
export async function recordAddedPlayers(
  db: Pick<OldSiteDatabase, 'select' | 'update'>,
  bookMatches: readonly CentenaryBookMatch[],
  matchIds: ReadonlyMap<CentenaryBookMatch, number>,
  added: readonly AddedPlayer[],
): Promise<void> {
  const byMatch = new Map<number, AddedPlayer[]>()
  const inOrder = bookMatches.toSorted((a, b) => a.date.localeCompare(b.date))

  if (added.length === 0) {
    return
  }

  const ids = inOrder.map((match) => matchIds.get(match)!)
  const kept = await db
    .select({ matchId: matchBookOriginals.matchId })
    .from(matchBookOriginals)
    .where(inArray(matchBookOriginals.matchId, ids))
  const withRow = new Set(kept.map((row) => row.matchId))

  for (const player of added) {
    const naming = inOrder.filter((match) => ourNamesOf(match).includes(player.name))
    const matchId = [...naming, ...inOrder].map((match) => matchIds.get(match)!).find((id) => withRow.has(id))

    if (matchId === undefined) {
      const what = 'No match of a season has a kept row for a player to add, so nothing was written'
      const fix = 'add the player to the squad of the season first'

      throw new CentenaryBookError(`${what}: ${fix}.`, `${what}: ${player.name}: ${fix}.`)
    }

    byMatch.set(matchId, [...(byMatch.get(matchId) ?? []), player])
  }

  for (const [matchId, list] of byMatch) {
    await keepAddedPlayers(db, matchId, list)
  }
}

/**
 * Takes away the rows and persons the book added, after its matches are gone or back. A row or
 * person that something else uses by now stays, and a line says why.
 */
export async function removeAddedPlayers(
  db: Pick<OldSiteDatabase, 'delete' | 'select'>,
  added: readonly (AddedPlayer & { season: string })[],
): Promise<string[]> {
  const lines: string[] = []
  let gone = 0

  for (const one of added) {
    const [row] = await db.select().from(players).where(eq(players.id, one.playerId))

    if (row === undefined) {
      continue
    }

    const why = [...changedSince(row, one), ...(await usesOfPlayer(db, row.id))]

    if (why.length > 0) {
      lines.push(`${one.name} (${one.season}) stays in the squad: ${why.join(', ')}`)
      continue
    }

    await db.delete(players).where(eq(players.id, row.id))
    gone += 1
  }

  const made = new Map(added.filter((one) => one.madePerson).map((one) => [one.personId, one.name]))
  let people = 0

  for (const [personId, name] of made) {
    const [person] = await db.select().from(persons).where(eq(persons.id, personId))

    if (person === undefined) {
      continue
    }

    const why = [...enteredAbout(person), ...(await usesOfPerson(db, personId))]

    if (why.length > 0) {
      lines.push(`The person ${name} stays: ${why.join(', ')}`)
      continue
    }

    await db.delete(persons).where(eq(persons.id, personId))
    people += 1
  }

  if (gone > 0) {
    lines.push(`${gone} players the book added go away, with ${people} persons it made`)
  }

  return lines
}

/**
 * The closest names we know to a name that fits none: first the same letters without accents
 * and capitals, then a shortened first name with the same family name, then one or two letters
 * off. The squad of the season goes before the other persons.
 */
export function suggestions(name: string, squad: readonly string[], people: readonly string[]): string[] {
  const wanted = fold(name)
  const [first, ...family] = name.split(' ')
  const distanceOf = (other: string) => {
    if (fold(other) === wanted) {
      return 0
    }

    const [otherFirst, ...otherFamily] = other.split(' ')
    const [a, b] = [fold(first ?? ''), fold(otherFirst ?? '')]

    if (
      family.length > 0 &&
      fold(family.join(' ')) === fold(otherFamily.join(' ')) &&
      a !== '' &&
      b !== '' &&
      (a.startsWith(b) || b.startsWith(a))
    ) {
      return 1
    }

    const edits = editDistance(wanted, fold(other))

    return edits <= 2 ? 1 + edits : Infinity
  }
  const ranked = [...new Set([...squad, ...people])]
    .map((other) => ({ distance: distanceOf(other), other }))
    .filter((one) => one.distance !== Infinity)
  const best = Math.min(...ranked.map((one) => one.distance))

  return ranked
    .filter((one) => one.distance === best)
    .slice(0, mostSuggestions)
    .map((one) => `${one.other}${squad.includes(one.other) ? ' (in the squad)' : ''}`)
}

/** The rows and persons the book added in an earlier run. */
async function bookOwn(db: Pick<OldSiteDatabase, 'select'>) {
  const added = await readAddedPlayers(db)
  const rows = new Set(added.map((one) => one.playerId))
  const madeRows = added.filter((one) => one.madePerson)
  const own = new Set(madeRows.map((one) => one.personId))

  // A later import may have merged the person the book made into that of an article: the person
  // of the row is then the same player.
  if (madeRows.length > 0) {
    const found = await db
      .select({ personId: players.personId })
      .from(players)
      .where(
        inArray(
          players.id,
          madeRows.map((one) => one.playerId),
        ),
      )

    for (const { personId } of found) {
      if (personId !== null) {
        own.add(personId)
      }
    }
  }

  return { persons: own, rows }
}

/** What another import or an editor filled in about a row the book added. */
function changedSince(row: Player, added: AddedPlayer): string[] {
  const changed =
    row.source !== addedSource ||
    row.personId !== added.personId ||
    row.position !== added.position ||
    row.country !== added.country ||
    row.wikipediaPage !== added.wikipediaPage ||
    row.shirtNumber !== null ||
    !row.inSquad ||
    row.editorsFields.length > 0

  return changed ? ['another import or an editor has changed the row'] : []
}

/** The number of letters to add, remove or change to get from one text to the other. */
function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)

  for (let i = 1; i <= a.length; i++) {
    const current = [i]

    for (let j = 1; j <= b.length; j++) {
      current.push(Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)))
    }
    previous = current
  }

  return previous[b.length]!
}

/** What the editors or another import know about a person the book made. */
function enteredAbout(person: Person): string[] {
  const entered =
    person.nameSource === 'redactie' ||
    person.lineSource === 'manual' ||
    person.countrySource === 'manual' ||
    [
      person.wikipediaPage,
      person.wikidataId,
      person.birthDate,
      person.deathDate,
      person.side,
      person.biographyHints,
    ].some((value) => value !== null)

  return entered ? ['more is known about him now'] : []
}

/** The words for the tables that still point at something. */
async function usesOf(
  db: Pick<OldSiteDatabase, 'select'>,
  list: readonly { table: MySqlTable; what: string; where: SQL | undefined }[],
): Promise<string[]> {
  const found: string[] = []

  for (const { table, what, where } of list) {
    const [row] = await db.select({ total: count() }).from(table).where(where)

    if (row !== undefined && row.total > 0) {
      found.push(what)
    }
  }

  return found
}

const usesOfPlayer = (db: Pick<OldSiteDatabase, 'select'>, id: number) =>
  usesOf(db, [
    { table: matchAppearances, what: 'he is in a line-up', where: eq(matchAppearances.playerId, id) },
    { table: matchGoals, what: 'a goal is his', where: eq(matchGoals.playerId, id) },
    { table: matchSourceAssists, what: 'a source gives him an assist', where: eq(matchSourceAssists.playerId, id) },
    { table: playerSeasonStats, what: 'he has figures of the season', where: eq(playerSeasonStats.playerId, id) },
    {
      table: playerStatDifferences,
      what: 'a difference in his figures waits',
      where: eq(playerStatDifferences.playerId, id),
    },
    {
      table: playerFieldDifferences,
      what: 'a difference in his data waits',
      where: eq(playerFieldDifferences.playerId, id),
    },
    { table: oldSeasonRatings, what: 'he has a grade of the season', where: eq(oldSeasonRatings.playerId, id) },
    { table: matchPlayerRatings, what: 'he has an average grade', where: eq(matchPlayerRatings.playerId, id) },
    {
      table: fantasyPicks,
      what: 'a fan has him in the game',
      where: or(
        eq(fantasyPicks.player1Id, id),
        eq(fantasyPicks.player2Id, id),
        eq(fantasyPicks.player3Id, id),
        eq(fantasyPicks.player4Id, id),
      ),
    },
  ])

const usesOfPerson = (db: Pick<OldSiteDatabase, 'select'>, id: number) =>
  usesOf(db, [
    { table: players, what: 'he is in a squad', where: eq(players.personId, id) },
    { table: matchAppearances, what: 'he is in a line-up', where: eq(matchAppearances.personId, id) },
    { table: matchGoals, what: 'a goal is his', where: eq(matchGoals.personId, id) },
    { table: matchPenaltyMisses, what: 'he missed a penalty', where: eq(matchPenaltyMisses.personId, id) },
    { table: matchUnrecordedCards, what: 'he has a card', where: eq(matchUnrecordedCards.personId, id) },
    { table: clubSquadPlayers, what: 'he is in the squad of a club', where: eq(clubSquadPlayers.personId, id) },
    { table: supporterStories, what: 'a fan wrote a story about him', where: eq(supporterStories.personId, id) },
    { table: opponentPersonChoices, what: 'the editors chose him', where: eq(opponentPersonChoices.personId, id) },
    { table: opponentScorerChoices, what: 'the editors chose him', where: eq(opponentScorerChoices.personId, id) },
    {
      table: personSpellings,
      what: 'he has another spelling',
      where: and(eq(personSpellings.personId, id), isNull(personSpellings.removedAt)),
    },
  ])
