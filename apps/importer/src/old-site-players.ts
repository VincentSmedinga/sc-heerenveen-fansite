import { mergeEditorsPersonInto, mergePlayerInto } from '@fansite/db/person-merge'
import { persons, personSpellings, playerNameMaxLength, players } from '@fansite/db/schema'
import { and, eq, inArray, isNull } from 'drizzle-orm'

import type { OldSiteMatch, OldSitePlayer } from './old-site-file.ts'
import type { OldSiteDatabase, OldSiteStepReport } from './old-site-step.ts'

import { deriveOldSiteMatches } from './old-site-matches.ts'
import { cleanOldSiteName, oldSiteNameCorrections } from './old-site-names.ts'
import { nameKey, searchTerm } from './read-squad.ts'

/** A code of the old database is `voornaam.achternaam`: lower case, with dots and no spaces. */
const codeShape = /^[a-z][a-z'’-]*(\.[a-z'’-]+)+$/u

/** A player of sc Heerenveen in a match, with the season of the match. */
export type OldSitePlayerRef = {
  /** The code of the old database. */
  code: string
  /** The full name: given name, infix and surname, with single spaces. */
  name: string
  /** True when the code has no row in the old table `speler`: the name comes from the code. */
  nameFromCode: boolean
  /** The surname with its infix, as Wikipedia does (`van Aken`). */
  searchTerm: string
  /** The season of the match, such as `1999/00`. */
  season: string
}

/**
 * The name as the database compares it, and a letter that has no accent to take off (`ø`) as
 * the letter without it, so `Ken Ilso Larsen` finds `Ken Ilsø Larsen` (#1639).
 */
const foldedName = (name: string) =>
  nameKey(name).replace(/[øđł]/gu, (letter) => ({ đ: 'd', ł: 'l', ø: 'o' })[letter] ?? letter)

/** The key of a player in `players`: the season and the name, as the database compares them. */
export const oldSitePlayerKey = (season: string, name: string) => `${season}|${foldedName(name)}`

type PlayerRow = typeof players.$inferSelect

/** The full name of a player of the old table: given name, infix and surname, single spaces. */
export function oldSitePlayerName(player: Pick<OldSitePlayer, 'firstName' | 'infix' | 'lastName'>): string {
  return [player.firstName, player.infix, player.lastName]
    .filter((part): part is string => part !== null && part.trim() !== '')
    .join(' ')
    .replace(/\s+/gu, ' ')
    .trim()
}

/**
 * The rows of `players` of the seasons by `oldSitePlayerKey`. A row is also found under another
 * spelling of the same person in the same season (#1639), the spelling of his person or the one
 * the owner chose: `mergeDoublePlayers` keeps one row for a person, so the steps must find that
 * row and make no second. After those names come the spellings in use of the person
 * (`person_spellings`), which a merge gives the name that went. A spelling that fits more than
 * one row, or a row that has the exact name, is not touched.
 */
export async function oldSitePlayerRows(
  db: Pick<OldSiteDatabase, 'select'>,
  seasons: readonly string[],
): Promise<Map<string, PlayerRow>> {
  const found = new Map<string, PlayerRow>()

  if (seasons.length === 0) {
    return found
  }

  const rows = await db
    .select()
    .from(players)
    .where(inArray(players.season, [...seasons]))
    .orderBy(players.id)

  for (const row of rows) {
    if (!found.has(oldSitePlayerKey(row.season, row.sourceName))) {
      found.set(oldSitePlayerKey(row.season, row.sourceName), row)
    }
  }

  const personIds = [...new Set(rows.flatMap((row) => (row.personId === null ? [] : [row.personId])))]
  const personNames = await namesOfPersons(db, personIds)
  const spellings = await spellingsOfPersons(db, personIds)
  // A key the names know, also one that fits more than one row, is not for a spelling.
  const named = new Set<string>()

  for (const namesOf of [
    (row: PlayerRow) => spellingsOf(row, personNames),
    (row: PlayerRow) => [...((row.personId === null ? undefined : spellings.get(row.personId)) ?? [])],
  ]) {
    const aliases = new Map<string, Set<PlayerRow>>()

    for (const row of rows) {
      for (const spelling of namesOf(row)) {
        const key = oldSitePlayerKey(row.season, spelling)

        if (!found.has(key) && !named.has(key)) {
          aliases.set(key, (aliases.get(key) ?? new Set()).add(row))
        }
      }
    }
    for (const [key, group] of aliases) {
      named.add(key)

      if (group.size === 1) {
        found.set(key, [...group][0]!)
      }
    }
  }

  return found
}

/** The names persons go by, from `persons` and from the rows of `players` with a person. */
async function namesOfPersons(db: Pick<OldSiteDatabase, 'select'>, personIds: readonly number[]) {
  const names = new Map<number, Set<string>>()
  const add = (id: null | number, name: null | string) => {
    if (id !== null && name !== null && name !== '') {
      names.set(id, (names.get(id) ?? new Set()).add(name))
    }
  }

  if (personIds.length > 0) {
    for (const row of await db
      .select({ id: persons.id, name: persons.name })
      .from(persons)
      .where(inArray(persons.id, [...personIds]))) {
      add(row.id, row.name)
    }
    for (const row of await db
      .select({ name: players.sourceName, personId: players.personId })
      .from(players)
      .where(inArray(players.personId, [...personIds]))) {
      add(row.personId, row.name)
    }
  }

  return names
}

/**
 * Every spelling a row of a season goes by: its own name, the spelling the owner chose for it
 * (`oldSiteNameCorrections`) and the names of its person, from `persons` and from his other
 * rows. Pure.
 */
function spellingsOf(row: PlayerRow, personNames: ReadonlyMap<number, ReadonlySet<string>>): string[] {
  const chosen = oldSiteNameCorrections.get(row.sourceName)

  return [
    row.sourceName,
    ...(chosen === undefined ? [] : [chosen]),
    ...(row.personId === null ? [] : [...(personNames.get(row.personId) ?? [])]),
  ]
}

/** The spellings in use of persons, by person (`person_spellings`). */
async function spellingsOfPersons(db: Pick<OldSiteDatabase, 'select'>, personIds: readonly number[]) {
  const spellings = new Map<number, Set<string>>()

  if (personIds.length === 0) {
    return spellings
  }

  for (const row of await db
    .select()
    .from(personSpellings)
    .where(and(inArray(personSpellings.personId, [...personIds]), isNull(personSpellings.removedAt)))) {
    spellings.set(row.personId, (spellings.get(row.personId) ?? new Set()).add(row.name))
  }

  return spellings
}

/**
 * Whether the code of a goal, an assist or a line-up is a player of ours. A code with a space
 * (`X. Alberts`) is the name of a player of the opponent, which the old editors typed in the
 * field for the code, and an empty code means the name is in the field for the name.
 */
export const isOurCode = (code: null | string): code is string =>
  code !== null && code.trim() !== '' && !code.includes(' ')

/**
 * Every player of ours in the matches that can be written, once for each season and name, in
 * the order they first appear. A match that can't be written (an unknown competition) adds
 * none.
 */
export function deriveOldSitePlayers(
  oldMatches: readonly OldSiteMatch[],
  oldPlayers: readonly OldSitePlayer[],
): OldSitePlayerRef[] {
  const byCode = new Map(oldPlayers.map((player) => [player.code, player]))
  const found = new Map<string, OldSitePlayerRef>()

  for (const one of deriveOldSiteMatches(oldMatches)) {
    if (one.values === null) {
      continue
    }

    for (const code of ourCodesOf(one.match)) {
      const ref = resolveOldSiteCode(code, byCode, one.values.season)

      if (ref !== undefined && !found.has(oldSitePlayerKey(ref.season, ref.name))) {
        found.set(oldSitePlayerKey(ref.season, ref.name), ref)
      }
    }
  }

  return [...found.values()]
}

/**
 * The step `spelers`: makes a row in `players` for every player of ours in the matches of the
 * files, for the season of the match, with the source `wedstrijdgegevens` and without a shirt
 * number, a position, a Wikipedia page or a person. A row that exists for that season and name,
 * from any source, is used as it is and never changed. The step `personen` links them later
 * (#967). The one exception is a stale row of this step itself: see `mergeStaleOldSitePlayers`,
 * and a row whose old spelling the database calls the same name as the chosen one (`Radoslav
 * Samardzic` and `Radoslav Samardžić`: the collation ignores accents), which gets the chosen
 * spelling. That row has the source `wedstrijdgegevens`, no page and no person too.
 */
export async function importOldSitePlayers(
  db: OldSiteDatabase,
  oldMatches: readonly OldSiteMatch[],
  oldPlayers: readonly OldSitePlayer[],
): Promise<OldSiteStepReport> {
  const report: OldSiteStepReport = { changed: 0, created: 0, lines: [], skipped: 0, unchanged: 0 }
  const wanted = deriveOldSitePlayers(oldMatches, oldPlayers)
  const seasons = [...new Set(wanted.map((player) => player.season))]
  const stored = await oldSitePlayerRows(db, seasons)
  const fresh: (typeof players.$inferInsert)[] = []

  for (const player of wanted) {
    if (player.name.length > playerNameMaxLength || player.searchTerm.length > playerNameMaxLength) {
      report.skipped += 1
      report.lines.push(`skipped ${player.code} (${player.season}): the name is longer than ${playerNameMaxLength}`)
      continue
    }
    if (player.nameFromCode) {
      report.lines.push(
        `${player.code} (${player.season}) has no row in the old table speler, so its name '${player.name}' comes from the code`,
      )
    }

    const row = stored.get(oldSitePlayerKey(player.season, player.name))

    if (row !== undefined) {
      // A row under another spelling is the same player: it is not added again (#1639).
      if (
        row.sourceName !== player.name &&
        oldSiteNameCorrections.get(row.sourceName) === player.name &&
        row.source === 'wedstrijdgegevens' &&
        row.wikipediaPage === null &&
        row.personId === null
      ) {
        await db
          .update(players)
          .set({ searchTerm: player.searchTerm, sourceName: player.name })
          .where(eq(players.id, row.id))
        report.changed += 1
        report.lines.push(`${row.sourceName} (${row.season}) is now ${player.name}`)
      } else {
        report.unchanged += 1
      }
      continue
    }
    fresh.push({
      searchTerm: player.searchTerm,
      season: player.season,
      source: 'wedstrijdgegevens',
      sourceName: player.name,
    })
  }

  for (let start = 0; start < fresh.length; start += 200) {
    await db.insert(players).values(fresh.slice(start, start + 200))
  }
  report.created = fresh.length
  report.changed += await mergeStaleOldSitePlayers(db, seasons, report.lines)

  return report
}

/** The ids of the players of the seasons, by season and name (`oldSitePlayerKey`). */
export async function oldSitePlayerIds(
  db: Pick<OldSiteDatabase, 'select'>,
  seasons: readonly string[],
): Promise<Map<string, number>> {
  return new Map([...(await oldSitePlayerRows(db, seasons))].map(([key, row]) => [key, row.id]))
}

/**
 * The players of ours in a match: the scorers (also of an own goal), the codes of the assists
 * and the line-up. An assist is a name or a code and only a code is sure to be ours, so a name
 * is left to the step with the line-ups (#879). Cards are left out: every carded player is in
 * the line-up, and the coach is not a player.
 */
export function ourCodesOf(match: OldSiteMatch): string[] {
  const codes = new Set<string>()

  for (const event of match.events) {
    if (event.event === 1 && isOurCode(event.playerCode)) {
      codes.add(event.playerCode)
    }
    if (event.event === 1 && event.assist !== null && isOurCode(event.assist) && codeShape.test(event.assist)) {
      codes.add(event.assist)
    }
  }
  for (const entry of match.lineup) {
    if (isOurCode(entry.playerCode)) {
      codes.add(entry.playerCode)
    }
  }

  return [...codes]
}

/**
 * The player of ours that a code stands for: the row of the old table `speler`, or else a name
 * made from a code in the shape `voornaam.achternaam` (`ivan.tzvekov` is `Ivan Tzvekov`). The
 * name is the spelling the owner chose (`oldSiteNameCorrections`), so a player who is in
 * `players` already from another source is found, not added again. Else undefined: the code is
 * not a player (a coach such as `foppe.dehaan` is, but is never asked).
 */
export function resolveOldSiteCode(
  code: string,
  byCode: ReadonlyMap<string, OldSitePlayer>,
  season: string,
): OldSitePlayerRef | undefined {
  const known = byCode.get(code)

  if (known !== undefined) {
    const name = oldSitePlayerName(known)
    const chosen = cleanOldSiteName(name)
    const surname = [known.infix, known.lastName].filter((part) => part !== null && part !== '').join(' ')

    return {
      code,
      name: chosen,
      nameFromCode: false,
      // A name the owner corrected has the surname of the chosen spelling (`El Khattabi`). When
      // it still ends in the surname of the old table, accents aside, that part of it is the
      // surname (`Schippers` of `Jan Harm Schippers`, `Samardžić`), not all but the first word.
      searchTerm:
        chosen === name
          ? surname
          : surname !== '' && nameKey(chosen).endsWith(` ${nameKey(surname)}`)
            ? chosen.normalize('NFC').slice(-surname.normalize('NFC').length)
            : searchTerm(chosen),
      season,
    }
  }
  if (!codeShape.test(code)) {
    return undefined
  }

  const name = cleanOldSiteName(
    code
      .split('.')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' '),
  )

  return { code, name, nameFromCode: true, searchTerm: searchTerm(name), season }
}

/**
 * Merges a stale row into the row of the same player. An earlier run made a row with the name
 * `Ger Schaap` (before the owner chose a spelling), and the squad of Wikipedia has `Gerrie
 * Schaap`, so a season showed him twice; the same for a spelling that is another spelling of
 * the person of the other row (#1639). A row is stale when it is of the same season, has the
 * source `wedstrijdgegevens` and no page, and its name is a spelling of exactly one other row
 * of the season (its name, or a name of its person). Whatever points to it (goals, appearances,
 * numbers of the season) is pointed to the other row, and the stale row is removed
 * (`mergePlayerInto`). When it has a person the editors did not make and who has no article,
 * that person is merged into the person of the other row (`mergeEditorsPersonInto`). Other
 * sources and a row with a page are never touched. Returns the number of rows merged: a second
 * run finds none.
 */
async function mergeStaleOldSitePlayers(db: OldSiteDatabase, seasons: readonly string[], lines: string[]) {
  if (seasons.length === 0) {
    return 0
  }

  const rows = await db.select().from(players).where(inArray(players.season, seasons))
  const personNames = await namesOfPersons(
    db,
    rows.flatMap((row) => (row.personId === null ? [] : [row.personId])),
  )
  let merged = 0

  for (const stale of rows) {
    if (stale.source !== 'wedstrijdgegevens' || stale.wikipediaPage !== null) {
      continue
    }

    const own = new Set(
      [stale.sourceName, oldSiteNameCorrections.get(stale.sourceName) ?? stale.sourceName].map(foldedName),
    )
    const targets = rows.filter(
      (row) =>
        row.season === stale.season &&
        row.id !== stale.id &&
        (row.source !== 'wedstrijdgegevens' || row.id < stale.id) &&
        [row.sourceName, ...(row.personId === null ? [] : [...(personNames.get(row.personId) ?? [])])].some((name) =>
          own.has(foldedName(name)),
        ),
    )
    const target = targets.length === 1 ? targets[0] : undefined

    if (target === undefined || (stale.personId !== null && target.personId === null)) {
      continue
    }

    const done = await db.transaction(async (tx) => {
      if (stale.personId !== null && stale.personId !== target.personId) {
        const [person] = await tx.select().from(persons).where(eq(persons.id, stale.personId))

        if (person === undefined || person.wikipediaPage !== null || person.nameSource === 'redactie') {
          return false
        }
        await mergeEditorsPersonInto(tx, stale.personId, target.personId!)
      }

      const [left] = await tx.select().from(players).where(eq(players.id, stale.id))

      if (left !== undefined) {
        await mergePlayerInto(tx, stale.id, target.id)
      }

      return true
    })

    if (done) {
      merged += 1
      lines.push(`${stale.sourceName} (${stale.season}) is merged into ${target.sourceName}`)
    }
  }

  return merged
}
