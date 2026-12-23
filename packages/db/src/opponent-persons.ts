import { nameKey } from '@fansite/shared/player-name'
import { and, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm'

import type { Database } from './client.ts'

import { type Born, impossibleAge } from './impossible-ages.ts'
import {
  applyOpponentChoices,
  choiceKey,
  findChosenRows,
  findChosenScorerGoals,
  findRowsWithName,
  isOpponentScorer,
  readOpponentChoices,
} from './opponent-choices.ts'
import { readSpellings } from './person-spellings.ts'
import { createPersonBook, isEditorsSurname, opponentPersonExceptions } from './persons.ts'
import {
  clubs,
  clubSquadPlayers,
  matchAppearances,
  matchEdits,
  matches,
  matchGoals,
  matchPenaltyMisses,
  opponentNameSearches,
  opponentPersonChoices,
  opponentScorerChoices,
  personPages,
  persons,
} from './schema.ts'
import { shownClubPlayerName } from './shown-name.ts'

/**
 * A link made by a rule that goes beyond the whole name (#2355), for the log: the same name at
 * the same club (`club`), the start of a longer name (`start`) or one letter of difference
 * (`letter`).
 */
export type FuzzyNameLink = { club: string; name: string; person: string; rule: 'club' | 'letter' | 'start' }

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
 * match, through the squad of the club (#1542), through the name, through the same name at the
 * same club (`club`), through a name that differs in a middle name only (`middle`, #2204),
 * through the start of a longer name (`start`) or one letter of difference (`letter`, #2355),
 * `nobody` when the name fits no person, `several` when it fits two or more, `excepted` when
 * the list of namesakes stopped it, and `age` when the one person a name rule found has an age
 * that cannot be on the day of the match (#2396).
 */
export type OpponentPersonCounts = {
  age: number
  club: number
  excepted: number
  goal: number
  letter: number
  middle: number
  name: number
  nobody: number
  several: number
  squad: number
  start: number
}

/** The counts of a run, with the links that were made through a middle name or a fuzzy rule. */
export type OpponentPersonResult = OpponentPersonCounts & {
  fuzzyLinks: FuzzyNameLink[]
  middleLinks: MiddleNameLink[]
}

/** What came of one row: the person it gets and the rule that found him, or why none. */
type Judged = {
  outcome: keyof OpponentPersonCounts
  /** The name of the person, only for the rules that the log names (not `name` or `squad`). */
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
  matchDate: string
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
 * A goal of a row with a choice of an editor (#2356), or with a choice for its match and
 * scorer (#2392), is left to `applyOpponentChoices`, which a run over everything calls first.
 * With `appearanceIds` only the goals of those rows are looked at, or with `goalIds` those
 * goals, own goals too. Both also look in a match whose goals the editors changed, and at no
 * missed penalties: `removeOpponentChoice` and `removeScorerChoice` give the goals back.
 *
 * The missed penalties of Wikipedia (`match_penalty_misses`, #408) get their person the same
 * way and in the same step, with the same rules. A miss is of either club, since no other step
 * gives one of ours his person.
 */
export async function linkOpponentGoals(
  db: Pick<Database, 'select' | 'update'>,
  { appearanceIds, goalIds }: { appearanceIds?: number[]; goalIds?: number[] } = {},
): Promise<OpponentGoalCounts> {
  const everything = appearanceIds === undefined && goalIds === undefined

  if (everything) {
    await applyOpponentChoices(db)
  }

  const counts: OpponentGoalCounts = { linked: 0, missedLinked: 0, missedUnknown: 0, unknown: 0 }
  const chosen = new Set((await findChosenRows(db, await readOpponentChoices(db))).map((row) => row.id))
  const chosenGoals = new Set((await findChosenScorerGoals(db)).map((goal) => goal.id))
  const withPage = await db
    .select({ appearanceId: matchGoals.appearanceId, id: matchGoals.id, page: matchGoals.wikipediaPage })
    .from(matchGoals)
    .leftJoin(matchEdits, and(eq(matchEdits.matchId, matchGoals.matchId), eq(matchEdits.goalsEdited, true)))
    .where(
      and(
        goalIds === undefined ? and(eq(matchGoals.ours, false), eq(matchGoals.ownGoal, false)) : isOpponentScorer(),
        isNull(matchGoals.personId),
        isNotNull(matchGoals.wikipediaPage),
        everything ? isNull(matchEdits.matchId) : undefined,
        appearanceIds === undefined ? undefined : inArray(matchGoals.appearanceId, appearanceIds),
        goalIds === undefined ? undefined : inArray(matchGoals.id, goalIds),
      ),
    )
  const goals = withPage.filter(
    (goal) => !chosenGoals.has(goal.id) && (goal.appearanceId === null || !chosen.has(goal.appearanceId)),
  )
  const misses = await db
    .select({ id: matchPenaltyMisses.id, page: matchPenaltyMisses.wikipediaPage })
    .from(matchPenaltyMisses)
    .leftJoin(matchEdits, and(eq(matchEdits.matchId, matchPenaltyMisses.matchId), eq(matchEdits.goalsEdited, true)))
    .where(
      and(
        isNull(matchPenaltyMisses.personId),
        isNotNull(matchPenaltyMisses.wikipediaPage),
        isNull(matchEdits.matchId),
        everything ? undefined : sql`false`,
      ),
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
 * changes a row that has one, except for a choice of an editor. `matchId` limits the run to
 * one match: the save of a report does that, the import runs without it.
 *
 * A choice of an editor for the club and name goes before every rule (#2356): first
 * `applyOpponentChoices` gives those rows their person, or none, and no rule looks at them.
 * Another row gets its person in this order:
 *
 * 0. the name is exactly the name of a player with a person in the squad of the club (#1541),
 *    in the words of `nameKey` (capitals, accents and punctuation aside): that person, also
 *    when more persons carry the name, since the squad says which one the club has. A name that
 *    fits two such players of the squad with different persons goes on to the rules below;
 * 1. a goal of the same match points to the row (`appearance_id`) and has a `person_id`: that
 *    person, since the page of the goal says who he is;
 * 2. the name of the row is exactly the `name` of one person or one of their spellings
 *    (`person_spellings`, #2398), in the words of `nameKey`; two persons make it `several`,
 *    and the row stays empty. The spellings count in rule 0 too, and in no other rule. A
 *    profile of the editors with only a family name (`isEditorsSurname`) links on a spelling of
 *    two words or more, never on its own name or on one word;
 * 3. when the name is nobody's exactly: another row of the same club, of any season and source,
 *    has the same name and a person, and all such rows share one person (#2355);
 * 4. it differs from the `name` of one person in middle names only (#2204, see
 *    `differsInMiddleName`);
 * 5. its words, two or more, are the first words of the longer name of one person, who is known
 *    at the club (#2355);
 * 6. it differs in one letter (one more, one less or another) from the name of one person, who
 *    is known at the club (#2355);
 * 7. otherwise the row stays empty: the name fits nobody, or two or more persons, or the pair
 *    of name and club is in `opponentPersonExceptions`.
 *
 * Rules 2 to 6 link on name. Their one person must be able to play on the day of the match
 * (`impossibleAge`), else the row stays empty; the age never chooses between two persons.
 * Rules 0 and 1 are left alone.
 *
 * A person is known at a club when, in any season, he is in its squad (`club_squad_players`),
 * has a row as a player of the opponent in a match against us, scored for the club or scored an
 * own goal against it in such a match, or missed a penalty for it. Rules 5 and 6 also want one
 * candidate in all persons, known or not: a second person that fits makes it `several`.
 * The links of rules 3 to 6 and of the middle name come back for the log.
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
    age: 0,
    club: 0,
    excepted: 0,
    goal: 0,
    letter: 0,
    middle: 0,
    name: 0,
    nobody: 0,
    several: 0,
    squad: 0,
    start: 0,
  }
  await applyOpponentChoices(db, matchId === undefined ? {} : { matchId })

  const found = new Map<number, number[]>()
  // One line in the log per name, club and person, however many rows carry the name.
  const links = new Map<string, MiddleNameLink>()
  const fuzzy = new Map<string, FuzzyNameLink>()

  for (const { outcome, person, personId, row } of await judgeRows(db, exceptions, matchId)) {
    counts[outcome] += 1

    if (person !== undefined) {
      if (outcome === 'middle') {
        links.set(`${row.clubId}|${row.name}|${personId}`, { club: row.club, name: row.name, person })
      } else if (outcome === 'club' || outcome === 'letter' || outcome === 'start') {
        fuzzy.set(`${row.clubId}|${row.name}|${personId}`, { club: row.club, name: row.name, person, rule: outcome })
      }
    }

    if (personId !== null) {
      found.set(personId, [...(found.get(personId) ?? []), row.id])
    }
  }

  for (const [personId, ids] of found) {
    await giveRowsPerson(db, ids, personId)
  }

  return { ...counts, fuzzyLinks: [...fuzzy.values()], middleLinks: [...links.values()] }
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

/**
 * Takes the choice of the editors for a name at a club away (#2356), so the rules decide
 * again: the rows of the opponent with that name lose their person, and their goals the person
 * that was chosen. Then the goals get theirs from the page of the scorer and the rows from the
 * rules. The search on Wikipedia looks for the name again. Returns whether there was a choice.
 * Use the transaction of the step.
 */
export async function removeOpponentChoice(
  db: Pick<Database, 'delete' | 'select' | 'update'>,
  { clubId, name }: { clubId: number; name: string },
): Promise<boolean> {
  const choice = (await readOpponentChoices(db)).get(choiceKey(clubId, name))

  if (choice === undefined) {
    return false
  }

  await db
    .delete(opponentPersonChoices)
    .where(and(eq(opponentPersonChoices.clubId, clubId), eq(opponentPersonChoices.nameKey, choice.nameKey)))

  const searches = (await db.select().from(opponentNameSearches).where(eq(opponentNameSearches.clubId, clubId))).filter(
    (search) => choiceKey(clubId, search.name) === choiceKey(clubId, name),
  )

  for (const search of searches) {
    await db
      .delete(opponentNameSearches)
      .where(and(eq(opponentNameSearches.clubId, clubId), eq(opponentNameSearches.name, search.name)))
  }

  const rows = await findRowsWithName(db, clubId, name)
  const ids = rows.map((row) => row.id)

  if (ids.length === 0) {
    return true
  }

  await db.update(matchAppearances).set({ personId: null }).where(inArray(matchAppearances.id, ids))

  if (choice.personId !== null) {
    await db
      .update(matchGoals)
      .set({ personId: null })
      .where(and(inArray(matchGoals.appearanceId, ids), eq(matchGoals.personId, choice.personId)))
  }

  await linkOpponentGoals(db, { appearanceIds: ids })

  for (const matchId of new Set(rows.map((row) => row.matchId))) {
    await linkOpponentPersons(db, { matchId })
  }

  return true
}

/**
 * Takes the choice for the scorer with this name in this match away (#2392): the goals get the
 * person of the page of their scorer back, or else what a later import chooses, and so do the
 * rows of a line-up they point to. Returns whether there was a choice. Use the transaction of
 * the step.
 */
export async function removeScorerChoice(
  db: Pick<Database, 'delete' | 'select' | 'update'>,
  { matchId, name }: { matchId: number; name: string },
): Promise<boolean> {
  const goals = (await findChosenScorerGoals(db, matchId)).filter((goal) => nameKey(goal.name) === nameKey(name))
  const [deleted] = await db
    .delete(opponentScorerChoices)
    .where(and(eq(opponentScorerChoices.matchId, matchId), eq(opponentScorerChoices.nameKey, nameKey(name))))

  if (goals.length > 0) {
    const goalIds = goals.map((goal) => goal.id)
    const rowIds = goals.flatMap((goal) => (goal.appearanceId === null ? [] : [goal.appearanceId]))

    await db.update(matchGoals).set({ personId: null }).where(inArray(matchGoals.id, goalIds))

    if (rowIds.length > 0) {
      await db
        .update(matchAppearances)
        .set({ personId: null })
        .where(and(inArray(matchAppearances.id, rowIds), eq(matchAppearances.ours, false)))
    }

    await linkOpponentGoals(db, { goalIds })
    await linkOpponentPersons(db, { matchId })
  }

  return deleted.affectedRows > 0
}

/** Adds a value to the set under a key. */
function addTo<Key, Value>(map: Map<Key, Set<Value>>, key: Key, value: Value) {
  const set = map.get(key) ?? new Set<Value>()

  set.add(value)
  map.set(key, set)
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
      matchDate: matches.matchDate,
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

  // A row with a choice of an editor is not for the rules, nor for the search (#2356), and
  // neither is a row that a goal with a choice points to (#2392).
  const choices = await readOpponentChoices(db)
  const scorers = new Set((await findChosenScorerGoals(db, matchId)).map((goal) => goal.appearanceId))
  const open = rows.filter((row) => !choices.has(choiceKey(row.clubId, row.name)) && !scorers.has(row.id))

  if (open.length === 0) {
    return []
  }

  const byGoal = new Map<number, number>()

  for (const ids of chunks(open.map((row) => row.id))) {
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
  // The persons by first word, for the rule of the start of a name.
  const byFirst = new Map<string, NamedPerson[]>()
  // The persons by their key with one letter left out, or with one letter replaced, for the
  // rule of one letter of difference.
  const byDeletion = new Map<string, Set<number>>()
  const byBlank = new Map<string, Set<number>>()
  const nameOf = new Map<number, string>()
  // The profiles that the name alone never links (#2397).
  const surnames = new Set<number>()
  const born = new Map<number, Born>()

  for (const person of await db
    .select({
      birthDate: persons.birthDate,
      birthDatePrecision: persons.birthDatePrecision,
      givenName: persons.givenName,
      id: persons.id,
      name: persons.name,
      nameSource: persons.nameSource,
      prefix: persons.familyNamePrefix,
      wikipediaPage: persons.wikipediaPage,
    })
    .from(persons)) {
    born.set(person.id, person)

    if (person.name === null) {
      continue
    }

    const name = person.name
    const key = nameKey(name)
    const words = key.split(' ')
    const ends = endsKey(words)
    const named = { id: person.id, name, prefix: nameKey(person.prefix ?? ''), words }

    nameOf.set(person.id, name)
    if (isEditorsSurname(person)) {
      surnames.add(person.id)
    }
    byName.set(key, [...(byName.get(key) ?? []), person.id])
    byEnds.set(ends, [...(byEnds.get(ends) ?? []), named])
    byFirst.set(words[0] ?? '', [...(byFirst.get(words[0] ?? '') ?? []), named])

    for (const variant of oneLetterLess(key)) {
      addTo(byDeletion, variant, person.id)
    }
    for (const variant of oneLetterBlank(key)) {
      addTo(byBlank, variant, person.id)
    }
  }

  // A spelling counts as the name of its person (#2398), for the whole name only: the rules
  // for an almost equal name look at names.
  const spellings = (await readSpellings(db)).current
  const spelledOf = new Map<number, string[]>()

  for (const [key, ids] of spellings) {
    for (const id of ids) {
      spelledOf.set(id, [...(spelledOf.get(id) ?? []), key])
    }
  }

  // The squads of the clubs in the rows: the key of a name gives its person, or `null` when the
  // squad has two players of that name with different persons.
  const bySquad = new Map<number, Map<string, null | number>>()
  // The persons a club is known by (the squad, a row of the opponent, a goal, a missed
  // penalty), and the persons of its other rows by name, whatever the season and the source.
  const knownAt = new Map<number, Set<number>>()
  const sameName = new Map<number, Map<string, Set<number>>>()
  const know = (clubId: number, personId: number) => addTo(knownAt, clubId, personId)

  for (const part of chunks([...new Set(open.map((row) => row.clubId))])) {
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
      // A row is found by the name of the source, by the name of the person (#1697) and by
      // his spellings (#2398).
      const spelled = spelledOf.get(player.personId ?? 0) ?? []

      for (const key of new Set([nameKey(player.name), nameKey(player.shownName), ...spelled])) {
        const before = names.get(key)

        names.set(key, before === undefined || before === player.personId ? player.personId : null)
      }
      bySquad.set(player.clubId, names)
      know(player.clubId, player.personId ?? 0)
    }

    for (const row of await db
      .select({ clubId: matches.clubId, name: matchAppearances.sourceName, personId: matchAppearances.personId })
      .from(matchAppearances)
      .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
      .where(
        and(inArray(matches.clubId, part), eq(matchAppearances.ours, false), isNotNull(matchAppearances.personId)),
      )) {
      const names = sameName.get(row.clubId) ?? new Map<string, Set<number>>()

      addTo(names, nameKey(row.name), row.personId ?? 0)
      sameName.set(row.clubId, names)
      know(row.clubId, row.personId ?? 0)
    }

    // A goal for the club, or an own goal of one of its players, which counts for us.
    for (const goal of await db
      .select({ clubId: matches.clubId, personId: matchGoals.personId })
      .from(matchGoals)
      .innerJoin(matches, eq(matches.id, matchGoals.matchId))
      .where(
        and(
          inArray(matches.clubId, part),
          isNotNull(matchGoals.personId),
          or(
            and(eq(matchGoals.ours, false), eq(matchGoals.ownGoal, false)),
            and(eq(matchGoals.ours, true), eq(matchGoals.ownGoal, true)),
          ),
        ),
      )) {
      know(goal.clubId, goal.personId ?? 0)
    }

    for (const miss of await db
      .select({ clubId: matches.clubId, personId: matchPenaltyMisses.personId })
      .from(matchPenaltyMisses)
      .innerJoin(matches, eq(matches.id, matchPenaltyMisses.matchId))
      .where(
        and(inArray(matches.clubId, part), eq(matchPenaltyMisses.ours, false), isNotNull(matchPenaltyMisses.personId)),
      )) {
      know(miss.clubId, miss.personId ?? 0)
    }
  }

  const excepted = new Set(exceptions.map((one) => `${nameKey(one.club)}|${nameKey(one.name)}`))

  const judge = (row: (typeof open)[number]): Judged => {
    const key = nameKey(row.name)
    const viaGoal = byGoal.get(row.id)
    const viaSquad = bySquad.get(row.clubId)?.get(key) ?? null

    if (viaSquad !== null) {
      return { outcome: 'squad', personId: viaSquad, row }
    }
    if (viaGoal !== undefined) {
      return { outcome: 'goal', personId: viaGoal, row }
    }
    if (excepted.has(`${nameKey(row.club)}|${key}`)) {
      return { outcome: 'excepted', personId: null, row }
    }

    const candidates = [...new Set([...(byName.get(key) ?? []), ...(spellings.get(key) ?? [])])]
    const [only] = candidates

    if (candidates.length > 1) {
      return { outcome: 'several', personId: null, row }
    }
    // A spelling of two words or more that the editors gave a profile with only a family name
    // does link (#2398): one word is no full name either.
    const spelled =
      only !== undefined &&
      key.includes(' ') &&
      spellings.get(key)?.has(only) === true &&
      key !== nameKey(nameOf.get(only) ?? '')

    if (only !== undefined && (!surnames.has(only) || spelled)) {
      return { outcome: 'name', personId: only, row }
    }

    const known = knownAt.get(row.clubId) ?? new Set<number>()
    const others = [...(sameName.get(row.clubId)?.get(key) ?? [])]
    const [other] = others

    if (others.length > 1) {
      return { outcome: 'several', personId: null, row }
    }
    if (other !== undefined) {
      return { outcome: 'club', person: nameOf.get(other) ?? '', personId: other, row }
    }

    const words = key.split(' ')
    const near = (byEnds.get(endsKey(words)) ?? []).filter((person) => differsInMiddleName(words, person))
    const [one] = near

    if (near.length > 0) {
      return one !== undefined && near.length === 1
        ? { outcome: 'middle', person: one.name, personId: one.id, row }
        : { outcome: 'several', personId: null, row }
    }

    // The start of a longer name: two words or more, so a single surname never links.
    const starts =
      words.length < 2
        ? []
        : (byFirst.get(words[0] ?? '') ?? []).filter(
            (person) => person.words.length > words.length && words.every((word, at) => person.words[at] === word),
          )
    const [start] = starts

    if (starts.length > 1) {
      return { outcome: 'several', personId: null, row }
    }
    if (start !== undefined && known.has(start.id)) {
      return { outcome: 'start', person: start.name, personId: start.id, row }
    }

    // His name is that of a profile with only a family name (#2397): no other spelling either,
    // or the rule of one letter would find that same profile.
    if (only !== undefined) {
      return { outcome: 'nobody', personId: null, row }
    }

    // One letter more, one letter less or another letter; two letters swapped are two.
    const letters = new Set<number>()

    for (const variant of oneLetterLess(key)) {
      for (const id of byName.get(variant) ?? []) {
        letters.add(id)
      }
    }
    for (const id of byDeletion.get(key) ?? []) {
      letters.add(id)
    }
    for (const variant of oneLetterBlank(key)) {
      for (const id of byBlank.get(variant) ?? []) {
        letters.add(id)
      }
    }

    const [letter] = [...letters]

    if (letters.size > 1) {
      return { outcome: 'several', personId: null, row }
    }

    return letter !== undefined && known.has(letter)
      ? { outcome: 'letter', person: nameOf.get(letter) ?? '', personId: letter, row }
      : { outcome: 'nobody', personId: null, row }
  }

  return open.map((row) => {
    const judged = judge(row)
    const person = judged.personId === null ? undefined : born.get(judged.personId)

    // The squad and the goal say who he is; the other rules went by the name.
    return judged.outcome !== 'squad' &&
      judged.outcome !== 'goal' &&
      person !== undefined &&
      impossibleAge(person, row.matchDate) !== undefined
      ? { outcome: 'age', personId: null, row }
      : judged
  })
}

/** The key with each one of its letters replaced by a mark that is no part of a name. */
function oneLetterBlank(key: string): string[] {
  return Array.from({ length: key.length }, (_, at) => `${key.slice(0, at)}\0${key.slice(at + 1)}`)
}

/** The key with each one of its letters left out. */
function oneLetterLess(key: string): string[] {
  return Array.from({ length: key.length }, (_, at) => key.slice(0, at) + key.slice(at + 1))
}

/** The key of a name, club and season in `opponent_name_searches`. */
function searchKey(name: string, clubId: number, season: string): string {
  return `${clubId}|${season}|${name}`
}
