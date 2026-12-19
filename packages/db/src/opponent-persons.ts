import { and, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm'

import type { Database } from './client.ts'

import { createPersonBook, opponentPersonExceptions } from './persons.ts'
import {
  clubs,
  clubSquadPlayers,
  matchAppearances,
  matchEdits,
  matches,
  matchGoals,
  matchPenaltyMisses,
  opponentNameSearches,
  personPages,
  persons,
} from './schema.ts'
import { shownClubPlayerName } from './shown-name.ts'

/** A link of a name without a middle name (#2204), for the log, so it can be checked. */
export type MiddleNameLink = { club: string; name: string; person: string }

/**
 * What `linkOpponentGoals` did: goals that got a person, and goals whose page names nobody,
 * and the same for the missed penalties of Wikipedia (`missedLinked`, `missedUnknown`, #408).
 */
export type OpponentGoalCounts = { linked: number; missedLinked: number; missedUnknown: number; unknown: number }

/** A name to look for, with each club and season of the rows that no rule can link. */
export type OpponentName = {
  name: string
  pairs: { clubId: number; clubWikidataId: string; rowIds: number[]; season: string }[]
}

/**
 * How the opponents' players of a run got a person, or did not: through a goal of the same
 * match, through the squad of the club (#1542), through the name, through a name that differs
 * in a middle name only (`middle`, #2204), `nobody` when the name fits no person, `several`
 * when it fits two or more, and `excepted` when the list of namesakes stopped it.
 */
export type OpponentPersonCounts = {
  excepted: number
  goal: number
  middle: number
  name: number
  nobody: number
  several: number
  squad: number
}

/** The counts of a run, with the links that were made through a middle name. */
export type OpponentPersonResult = OpponentPersonCounts & { middleLinks: MiddleNameLink[] }

/** What came of one row: the person it gets and the rule that found him, or why none. */
type Judged = {
  outcome: keyof OpponentPersonCounts
  /** The name of the person, only for the rule of the middle name, which the log names. */
  person?: string
  personId: null | number
  row: OpponentRow
}

/** A person with a name, in the words of `nameKey`. */
type NamedPerson = { id: number; name: string; prefix: string; words: string[] }

/** A row of the opponent without a person, with what the rules and the search need. */
type OpponentRow = {
  club: string
  clubId: number
  clubWikidataId: null | string
  id: number
  name: string
  season: string
}

/**
 * Finds the person of an article that fits a player of an opponent (#1678), or makes them: the
 * person with the Q-number, else the person of the article, else a new person with both.
 * `asked` are the titles that led to the article, which `person_pages` remembers for the
 * person. `aliases` are the titles the owner said are one person. A person with a title of the
 * English Wikipedia is not the person of a Dutch article of that title, so that gives null.
 */
export async function findOrAddOpponentPerson(
  db: Pick<Database, 'insert' | 'select' | 'update'>,
  {
    aliases = new Map(),
    article,
    asked,
    wikidataId,
    wikipediaPageId,
  }: {
    aliases?: ReadonlyMap<string, string>
    article: string
    asked: readonly string[]
    wikidataId: string
    wikipediaPageId: number
  },
): Promise<null | { created: boolean; id: number }> {
  const [byItem] = await db.select({ id: persons.id }).from(persons).where(eq(persons.wikidataId, wikidataId))
  const listed = aliases.get(article) ?? article
  let id = byItem?.id
  let created = false

  if (id === undefined) {
    const [holder] = await db
      .select({ english: persons.englishTitle })
      .from(persons)
      .where(eq(persons.wikipediaPage, listed))

    if (holder?.english === true) {
      return null
    }

    const book = await createPersonBook(db, { aliases, redirects: new Map([[listed, listed]]) })
    const resolved = await book.resolve(article)

    if (resolved === null) {
      return null
    }

    id = resolved
    created = book.counts.people > 0

    if (created) {
      await db.update(persons).set({ wikidataId, wikipediaPageId }).where(eq(persons.id, id))
    }
  }

  for (const page of new Set([...asked, article])) {
    // A title that belongs to a person already stays theirs.
    await db
      .insert(personPages)
      .values({ page, personId: id })
      .onDuplicateKeyUpdate({ set: { page: sql`${personPages.page}` } })
  }

  return { created, id }
}

/** Gives this person to the rows of the opponent that have none; other rows keep theirs. */
export async function giveRowsPerson(db: Pick<Database, 'update'>, rowIds: number[], personId: number) {
  let given = 0

  for (const part of chunks(rowIds)) {
    // `person_id is null` again: a row that got a person meanwhile keeps it.
    const [result] = await db
      .update(matchAppearances)
      .set({ personId })
      .where(
        and(inArray(matchAppearances.id, part), isNull(matchAppearances.personId), eq(matchAppearances.ours, false)),
      )

    given += result.affectedRows
  }

  return given
}

/**
 * Gives a goal of an opponent its person through the Wikipedia page of the scorer (#918). The
 * goal has a `wikipedia_page` and no `person_id`, and the person is the one `person_pages`
 * knows for that title, else the one whose article it is. It never changes a goal that has a
 * person, a goal of a match whose goals the editors changed (`goals_edited`) or an own goal,
 * and it makes no person: a title nobody knows stays as it is, and so does a title of the
 * English Wikipedia (`english_title`), which is not the article of that name on the Dutch one.
 * A goal is stored before its person is: the person follows a later step, so this runs after
 * the steps that make persons, and a second run finds nothing left to link.
 *
 * The missed penalties of Wikipedia (`match_penalty_misses`, #408) get their person the same
 * way and in the same step, with the same rules. A miss is of either club, since no other step
 * gives one of ours his person.
 */
export async function linkOpponentGoals(db: Pick<Database, 'select' | 'update'>): Promise<OpponentGoalCounts> {
  const counts: OpponentGoalCounts = { linked: 0, missedLinked: 0, missedUnknown: 0, unknown: 0 }
  const goals = await db
    .select({ id: matchGoals.id, page: matchGoals.wikipediaPage })
    .from(matchGoals)
    .leftJoin(matchEdits, and(eq(matchEdits.matchId, matchGoals.matchId), eq(matchEdits.goalsEdited, true)))
    .where(
      and(
        eq(matchGoals.ours, false),
        eq(matchGoals.ownGoal, false),
        isNull(matchGoals.personId),
        isNotNull(matchGoals.wikipediaPage),
        isNull(matchEdits.matchId),
      ),
    )
  const misses = await db
    .select({ id: matchPenaltyMisses.id, page: matchPenaltyMisses.wikipediaPage })
    .from(matchPenaltyMisses)
    .leftJoin(matchEdits, and(eq(matchEdits.matchId, matchPenaltyMisses.matchId), eq(matchEdits.goalsEdited, true)))
    .where(
      and(isNull(matchPenaltyMisses.personId), isNotNull(matchPenaltyMisses.wikipediaPage), isNull(matchEdits.matchId)),
    )

  if (goals.length === 0 && misses.length === 0) {
    return counts
  }

  const pages = [...new Set([...goals, ...misses].flatMap((row) => (row.page === null ? [] : [row.page])))]
  const personOf = new Map<string, number>()
  // The article of a person of the English Wikipedia is no Dutch article of that title.
  const english = new Set<string>()

  for (const part of chunks(pages)) {
    for (const row of await db
      .select({ english: persons.englishTitle, page: persons.wikipediaPage, personId: persons.id })
      .from(persons)
      .where(inArray(persons.wikipediaPage, part))) {
      if (row.page === null) {
        continue
      }
      if (row.english) {
        english.add(row.page)
      } else {
        personOf.set(row.page, row.personId)
      }
    }
    for (const row of await db
      .select({ page: personPages.page, personId: personPages.personId })
      .from(personPages)
      .where(inArray(personPages.page, part))) {
      // A title that belongs to a person through `person_pages` goes first, as in the book.
      if (!english.has(row.page)) {
        personOf.set(row.page, row.personId)
      }
    }
  }

  const found = new Map<number, number[]>()
  const foundMisses = new Map<number, number[]>()

  for (const [rows, into, unknown] of [
    [goals, found, 'unknown'],
    [misses, foundMisses, 'missedUnknown'],
  ] as const) {
    for (const row of rows) {
      const personId = row.page === null ? undefined : personOf.get(row.page)

      if (personId === undefined) {
        counts[unknown] += 1
      } else {
        into.set(personId, [...(into.get(personId) ?? []), row.id])
      }
    }
  }

  for (const [personId, ids] of found) {
    for (const part of chunks(ids)) {
      // `person_id is null` again: a goal that got a person meanwhile keeps it.
      const [result] = await db
        .update(matchGoals)
        .set({ personId })
        .where(and(inArray(matchGoals.id, part), isNull(matchGoals.personId)))

      counts.linked += result.affectedRows
    }
  }
  for (const [personId, ids] of foundMisses) {
    for (const part of chunks(ids)) {
      const [result] = await db
        .update(matchPenaltyMisses)
        .set({ personId })
        .where(and(inArray(matchPenaltyMisses.id, part), isNull(matchPenaltyMisses.personId)))

      counts.missedLinked += result.affectedRows
    }
  }

  return counts
}

/**
 * Gives the players of the opponent in the match reports their person (#1544), and never
 * changes a row that has one. `matchId` limits the run to one match: the save of a report
 * does that, the import runs without it. A row gets its person in this order:
 *
 * 0. the name is exactly the name of a player with a person in the squad of the club (#1541),
 *    capitals and accents aside: that person, also when more persons carry the name, since
 *    the squad says which one the club has. A name that fits two such players of the squad
 *    with different persons goes on to the rules below;
 * 1. a goal of the same match points to the row (`appearance_id`) and has a `person_id`: that
 *    person, since the page of the goal says who he is;
 * 2. the name of the row is exactly the `name` of one person, capitals and accents aside;
 * 3. when the name is nobody's exactly: it differs from the `name` of one person in middle
 *    names only (#2204, see `differsInMiddleName`);
 * 4. otherwise the row stays empty: the name fits nobody, or two or more persons, or the pair
 *    of name and club is in `opponentPersonExceptions`.
 *
 * A row of ours is never touched: he has his person through `player_id`. `exceptions` is for
 * the tests; the import uses the list.
 */
export async function linkOpponentPersons(
  db: Pick<Database, 'select' | 'update'>,
  {
    exceptions = opponentPersonExceptions,
    matchId,
  }: { exceptions?: readonly { club: string; name: string }[]; matchId?: number } = {},
): Promise<OpponentPersonResult> {
  const counts: OpponentPersonCounts = {
    excepted: 0,
    goal: 0,
    middle: 0,
    name: 0,
    nobody: 0,
    several: 0,
    squad: 0,
  }
  const found = new Map<number, number[]>()
  // One line in the log per name, club and person, however many rows carry the name.
  const links = new Map<string, MiddleNameLink>()

  for (const { outcome, person, personId, row } of await judgeRows(db, exceptions, matchId)) {
    counts[outcome] += 1

    if (person !== undefined) {
      links.set(`${row.clubId}|${row.name}|${personId}`, { club: row.club, name: row.name, person })
    }

    if (personId !== null) {
      found.set(personId, [...(found.get(personId) ?? []), row.id])
    }
  }

  for (const [personId, ids] of found) {
    await giveRowsPerson(db, ids, personId)
  }

  return { ...counts, middleLinks: [...links.values()] }
}

/**
 * The names the importer looks for on Wikipedia (#1678): those of rows of the opponent that no
 * rule of `linkOpponentPersons` can link (the name fits nobody, or more than one person),
 * without the pairs on the list of namesakes, and only for clubs with a Q-number. A name is
 * due when one of its pairs of club and season was never searched, or last searched at or
 * before `searchedBefore`; it then comes with all its pairs. The names with the most rows go
 * first, at most `limit`. `notSearched` counts all names with a pair never searched.
 */
export async function opponentNamesToSearch(
  db: Pick<Database, 'select'>,
  {
    exceptions = opponentPersonExceptions,
    limit,
    searchedBefore,
  }: { exceptions?: readonly { club: string; name: string }[]; limit: number; searchedBefore: Date },
): Promise<{ names: OpponentName[]; notSearched: number }> {
  const searched = new Map<string, Date>()

  for (const search of await db.select().from(opponentNameSearches)) {
    searched.set(searchKey(search.name, search.clubId, search.season), search.searchedAt)
  }

  const byName = new Map<string, Map<string, OpponentName['pairs'][number]>>()

  for (const { outcome, row } of await judgeRows(db, exceptions)) {
    const name = row.name.replace(/\s+/g, ' ').trim()

    if ((outcome !== 'nobody' && outcome !== 'several') || row.clubWikidataId === null || name === '') {
      continue
    }

    const pairs = byName.get(name) ?? new Map<string, OpponentName['pairs'][number]>()
    const key = searchKey(name, row.clubId, row.season)
    const pair = pairs.get(key) ?? {
      clubId: row.clubId,
      clubWikidataId: row.clubWikidataId,
      rowIds: [],
      season: row.season,
    }

    pair.rowIds.push(row.id)
    pairs.set(key, pair)
    byName.set(name, pairs)
  }

  const due: (OpponentName & { rows: number })[] = []
  let notSearched = 0

  for (const [name, pairs] of byName) {
    const dates = [...pairs.keys()].map((key) => searched.get(key))

    if (dates.includes(undefined)) {
      notSearched += 1
    }

    if (dates.some((date) => date === undefined || date <= searchedBefore)) {
      const list = [...pairs.values()]

      due.push({ name, pairs: list, rows: list.reduce((sum, pair) => sum + pair.rowIds.length, 0) })
    }
  }

  return {
    names: due
      .sort((a, b) => b.rows - a.rows || a.name.localeCompare(b.name, 'nl'))
      .slice(0, limit)
      .map(({ name, pairs }) => ({ name, pairs })),
    notSearched,
  }
}

/** Remembers that these clubs and seasons of a name were searched at `searchedAt` (#1678). */
export async function rememberOpponentSearch(
  db: Pick<Database, 'insert'>,
  name: string,
  pairs: readonly { clubId: number; season: string }[],
  searchedAt: Date,
): Promise<void> {
  await db
    .insert(opponentNameSearches)
    .values(pairs.map(({ clubId, season }) => ({ clubId, name, searchedAt, season })))
    .onDuplicateKeyUpdate({ set: { searchedAt } })
}

function chunks<T>(items: T[], size = 1000): T[][] {
  const parts: T[][] = []

  for (let start = 0; start < items.length; start += size) {
    parts.push(items.slice(start, start + size))
  }

  return parts
}

/**
 * Whether the name of a row and that of a person differ in middle names only (#2204): both have
 * two words or more, one has more than the other, the first and the last word are equal, the
 * words of the short name are all in the long one in the same order, and the prefix of the
 * person (`van den`), when there is one, is in both.
 */
function differsInMiddleName(row: string[], person: NamedPerson): boolean {
  const [short, long] = row.length < person.words.length ? [row, person.words] : [person.words, row]

  if (short.length < 2 || short.length === long.length || endsKey(short) !== endsKey(long)) {
    return false
  }

  let next = 0

  for (const word of long) {
    if (word === short[next]) {
      next += 1
    }
  }

  const prefix = person.prefix === '' ? '' : ` ${person.prefix} `

  return next === short.length && [short, long].every((words) => ` ${words.join(' ')} `.includes(prefix))
}

/** The first and the last word of a name. */
function endsKey(words: string[]): string {
  return `${words[0]} ${words.at(-1)}`
}

/** What the rules of `linkOpponentPersons` make of each row without a person. */
async function judgeRows(
  db: Pick<Database, 'select'>,
  exceptions: readonly { club: string; name: string }[],
  matchId?: number,
): Promise<Judged[]> {
  const rows = await db
    .select({
      club: clubs.name,
      clubId: clubs.id,
      clubWikidataId: clubs.wikidataId,
      id: matchAppearances.id,
      name: matchAppearances.sourceName,
      season: matches.season,
    })
    .from(matchAppearances)
    .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .where(
      and(
        eq(matchAppearances.ours, false),
        isNull(matchAppearances.personId),
        matchId === undefined ? undefined : eq(matchAppearances.matchId, matchId),
      ),
    )

  if (rows.length === 0) {
    return []
  }

  const byGoal = new Map<number, number>()

  for (const ids of chunks(rows.map((row) => row.id))) {
    const goals = await db
      .select({ appearanceId: matchGoals.appearanceId, personId: matchGoals.personId })
      .from(matchGoals)
      .where(and(inArray(matchGoals.appearanceId, ids), isNotNull(matchGoals.personId)))

    for (const goal of goals) {
      // Two goals of one player name the same person, or the page of the first one wins.
      if (goal.appearanceId !== null && goal.personId !== null && !byGoal.has(goal.appearanceId)) {
        byGoal.set(goal.appearanceId, goal.personId)
      }
    }
  }

  const byName = new Map<string, number[]>()
  // The persons by first and last word, for the rule of the middle name.
  const byEnds = new Map<string, NamedPerson[]>()

  for (const person of await db
    .select({ id: persons.id, name: persons.name, prefix: persons.familyNamePrefix })
    .from(persons)
    .where(isNotNull(persons.name))) {
    const name = person.name ?? ''
    const key = nameKey(name)
    const words = key.split(' ')
    const ends = endsKey(words)

    byName.set(key, [...(byName.get(key) ?? []), person.id])
    byEnds.set(ends, [
      ...(byEnds.get(ends) ?? []),
      { id: person.id, name, prefix: nameKey(person.prefix ?? ''), words },
    ])
  }

  // The squads of the clubs in the rows: the key of a name gives its person, or `null` when the
  // squad has two players of that name with different persons.
  const bySquad = new Map<number, Map<string, null | number>>()

  for (const part of chunks([...new Set(rows.map((row) => row.clubId))])) {
    for (const player of await db
      .select({
        clubId: clubSquadPlayers.clubId,
        name: clubSquadPlayers.sourceName,
        personId: clubSquadPlayers.personId,
        shownName: shownClubPlayerName(),
      })
      .from(clubSquadPlayers)
      .where(and(inArray(clubSquadPlayers.clubId, part), isNotNull(clubSquadPlayers.personId)))) {
      const names = bySquad.get(player.clubId) ?? new Map<string, null | number>()
      // A row is found by the name of the source and by the name of the person (#1697).
      for (const key of new Set([nameKey(player.name), nameKey(player.shownName)])) {
        const before = names.get(key)

        names.set(key, before === undefined || before === player.personId ? player.personId : null)
      }
      bySquad.set(player.clubId, names)
    }
  }

  const excepted = new Set(exceptions.map((one) => `${nameKey(one.club)}|${nameKey(one.name)}`))

  return rows.map((row) => {
    const viaGoal = byGoal.get(row.id)
    const viaSquad = bySquad.get(row.clubId)?.get(nameKey(row.name)) ?? null

    if (viaSquad !== null) {
      return { outcome: 'squad', personId: viaSquad, row }
    }
    if (viaGoal !== undefined) {
      return { outcome: 'goal', personId: viaGoal, row }
    }
    if (excepted.has(`${nameKey(row.club)}|${nameKey(row.name)}`)) {
      return { outcome: 'excepted', personId: null, row }
    }

    const candidates = byName.get(nameKey(row.name)) ?? []
    const [only] = candidates

    if (candidates.length > 0) {
      return candidates.length === 1 && only !== undefined
        ? { outcome: 'name', personId: only, row }
        : { outcome: 'several', personId: null, row }
    }

    const words = nameKey(row.name).split(' ')
    const near = (byEnds.get(endsKey(words)) ?? []).filter((person) => differsInMiddleName(words, person))
    const [one] = near

    return near.length === 1 && one !== undefined
      ? { outcome: 'middle', person: one.name, personId: one.id, row }
      : { outcome: near.length === 0 ? 'nobody' : 'several', personId: null, row }
  })
}

/** A name without capitals, accents and extra spaces: `Éric  van Dijk` is `eric van dijk`. */
function nameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('nl')
    .replace(/\s+/g, ' ')
    .trim()
}

/** The key of a name, club and season in `opponent_name_searches`. */
function searchKey(name: string, clubId: number, season: string): string {
  return `${clubId}|${season}|${name}`
}
