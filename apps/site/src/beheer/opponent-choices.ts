// An editor gives a player of an opponent their person (#2356), also a scorer who is in no
// line-up of theirs (#2392). The rows of the line-up, the goals, the choices and what they do
// to other matches are in `@fansite/db/opponent-choices` and
// `@fansite/db/opponent-persons`; this file reads what the screen shows and writes a choice
// in one transaction.
import type { Database } from '@fansite/db/client'
import type { EditorsName } from '@fansite/db/persons'

import { recordAction } from '@fansite/db/audit-log'
import {
  choiceKey,
  findChosenScorerGoals,
  findRowsWithName,
  isOpponentScorer,
  readOpponentChoices,
  saveOpponentChoice,
  saveScorerChoice,
} from '@fansite/db/opponent-choices'
import { removeOpponentChoice, removeScorerChoice } from '@fansite/db/opponent-persons'
import { readSpellingsByPerson } from '@fansite/db/person-spellings'
import { findOrAddEditorsPerson, joinNameParts, setEditorsPersonFacts } from '@fansite/db/persons'
import { matchAppearances, matches, matchGoals, persons } from '@fansite/db/schema'
import { nameKey } from '@fansite/shared/player-name'
import { and, asc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm'

import { findNamesakes, type Namesake } from './namesakes'
import { type EditorsBirthDate } from './person-checks'
import { type PersonDetails, readPersonDetails } from './person-details'
import { addSpellingIn } from './person-spellings'

/** The most persons a search lists: a longer list asks for a longer name. */
export const searchLimit = 10

/** What the screen sends for "nobody we know". */
export const nobodyValue = 'geen'

/** How a choice ended: `done-spelling` when the name was kept as a spelling too. */
export type ChoiceOutcome = 'done' | 'done-spelling' | 'missing'

/** Whom a choice is for: a row of the line-up, or a scorer who is in none. */
export type ChoiceTarget = { goalId: number; rowId?: undefined } | { goalId?: undefined; rowId: number }

/** A person as a result of the search, with what tells namesakes apart. */
export type FoundPerson = {
  details: PersonDetails
  id: number
  name: string
  /** The spelling the search found the person by, when not by the name (#2398). */
  spelling?: string | undefined
}

/** The new profile an editor fills in while linking (#2397). */
export type NewProfile = {
  birthDate: EditorsBirthDate | null
  /** The profiles with the same name that the editor said this is not. */
  confirmed: readonly number[]
  name: EditorsName
}

/** A player as the list shows them: a row of the line-up, or a scorer who is in none. */
export type OpponentPlayerView = {
  /** Whether an editor chose what they have. */
  chosen: boolean
  /** The number of the row of the line-up, or of the first goal of a scorer. */
  id: number
  /** The name as the line-up or the goal has it. */
  name: string
  /** Whether the editor chose "nobody we know", which is more than having no person. */
  nobody: boolean
  personId: null | number
  personName: null | string
}

export type OpponentScorerView = OpponentPlayerView & {
  /** Every goal of this scorer: an address with any of them opens the chooser (#2396). */
  goalIds: number[]
  goals: { minute: null | number; ownGoal: boolean; stoppageMinutes: null | number }[]
}

export type OpponentScreen = {
  match: typeof matches.$inferSelect
  rows: OpponentPlayerView[]
  /** The scorers of the opponent whose goals hang on no row of the line-up (#2392). */
  scorers: OpponentScorerView[]
}

/**
 * Makes a profile and gives it to the player, in one transaction (#2397). When profiles with
 * the name exist that are not in `confirmed`, it makes nothing and returns them. So saving the
 * same form twice never makes two. The match is locked first, so two saves at once wait for
 * each other.
 */
export async function chooseNewProfile(
  db: Pick<Database, 'transaction'>,
  userId: number,
  { matchId, profile, target }: { matchId: number; profile: NewProfile; target: ChoiceTarget },
  now = new Date(),
): Promise<'done' | 'missing' | { namesakes: Namesake[] }> {
  return db.transaction(async (tx) => {
    await tx.select({ id: matches.id }).from(matches).where(eq(matches.id, matchId)).for('update')

    const row = target.rowId === undefined ? undefined : await findRow(tx, matchId, target.rowId)
    const goal = target.goalId === undefined ? undefined : await findScorer(tx, matchId, target.goalId)

    if (row === undefined && goal === undefined) {
      return 'missing'
    }

    const namesakes = await findNamesakes(tx, joinNameParts(profile.name))

    if (namesakes.some(({ id }) => !profile.confirmed.includes(id))) {
      return { namesakes }
    }

    const { id: personId } = await findOrAddEditorsPerson(tx, { name: profile.name, page: null })

    if (profile.birthDate !== null) {
      await setEditorsPersonFacts(tx, personId, { birthDate: profile.birthDate })
    }
    await recordAction(
      tx,
      { action: 'person.edit', detail: `Nieuw profiel gemaakt bij wedstrijd ${matchId}`, itemId: personId, userId },
      now,
    )

    if (row !== undefined) {
      await saveOpponentChoice(tx, { clubId: row.clubId, name: row.name, personId, userId }, now)
    } else if (goal !== undefined) {
      await saveScorerChoice(tx, { matchId, name: goal.name, personId, userId }, now)
    }

    return 'done'
  })
}

/**
 * Keeps the choice of an editor for the row of the opponent: `personId` is `null` for nobody
 * we know. `missing` when the row is not one of the opponent in this match, or the person is
 * gone.
 */
export async function chooseOpponentPerson(
  db: Pick<Database, 'transaction'>,
  userId: number,
  {
    keepSpelling = false,
    matchId,
    personId,
    rowId,
  }: { keepSpelling?: boolean; matchId: number; personId: null | number; rowId: number },
  now = new Date(),
): Promise<ChoiceOutcome> {
  return db.transaction(async (tx) => {
    const row = await findRow(tx, matchId, rowId)

    if (row === undefined) {
      return 'missing'
    }
    const person = personId === null ? null : await findPerson(tx, personId)

    if (person === undefined) {
      return 'missing'
    }

    await saveOpponentChoice(tx, { clubId: row.clubId, name: row.name, personId, userId }, now)

    return keepSpelling && person !== null && (await addSpellingIn(tx, userId, person, row.name, now)) === 'done'
      ? 'done-spelling'
      : 'done'
  })
}

/**
 * Keeps the choice of an editor for a scorer of the opponent who is in no line-up (#2392), for
 * the goals with their name in this match: `personId` is `null` for nobody we know. `missing`
 * when the goal is not such a goal of this match, or the person is gone.
 */
export async function chooseScorerPerson(
  db: Pick<Database, 'transaction'>,
  userId: number,
  {
    goalId,
    keepSpelling = false,
    matchId,
    personId,
  }: { goalId: number; keepSpelling?: boolean; matchId: number; personId: null | number },
  now = new Date(),
): Promise<ChoiceOutcome> {
  return db.transaction(async (tx) => {
    const goal = await findScorer(tx, matchId, goalId)

    if (goal === undefined) {
      return 'missing'
    }
    const person = personId === null ? null : await findPerson(tx, personId)

    if (person === undefined) {
      return 'missing'
    }

    await saveScorerChoice(tx, { matchId, name: goal.name, personId, userId }, now)

    return keepSpelling && person !== null && (await addSpellingIn(tx, userId, person, goal.name, now)) === 'done'
      ? 'done-spelling'
      : 'done'
  })
}

/** The other matches of the club in which a player of the opponent has this name. */
export async function findOtherMatches(
  db: Pick<Database, 'select'>,
  match: { clubId: number; id: number },
  name: string,
) {
  const ids = [
    ...new Set(
      (await findRowsWithName(db, match.clubId, name)).map((row) => row.matchId).filter((id) => id !== match.id),
    ),
  ]

  return ids.length === 0
    ? []
    : db.select().from(matches).where(inArray(matches.id, ids)).orderBy(asc(matches.matchDate), asc(matches.id))
}

/** Whether the screen has anything to show: a line-up or a scorer of the opponent. */
export function hasOpponentPlayers(screen: OpponentScreen | undefined): boolean {
  return screen !== undefined && screen.rows.length + screen.scorers.length > 0
}

/**
 * Lets the import choose again for the row: the choice for its club and name goes, and the
 * choice for the scorer of the goals that point to it (#2392).
 */
export async function letImportChoose(
  db: Pick<Database, 'transaction'>,
  { matchId, rowId }: { matchId: number; rowId: number },
): Promise<'done' | 'missing'> {
  return db.transaction(async (tx) => {
    const row = await findRow(tx, matchId, rowId)

    if (row === undefined) {
      return 'missing'
    }

    for (const goal of await findChosenScorerGoals(tx, matchId)) {
      if (goal.appearanceId === rowId) {
        await removeScorerChoice(tx, { matchId, name: goal.name })
      }
    }

    await removeOpponentChoice(tx, row)

    return 'done'
  })
}

/**
 * Lets the import choose again for the scorer: the choice for their name in this match goes.
 */
export async function letImportChooseScorer(
  db: Pick<Database, 'transaction'>,
  { goalId, matchId }: { goalId: number; matchId: number },
): Promise<'done' | 'missing'> {
  return db.transaction(async (tx) => {
    const goal = await findScorer(tx, matchId, goalId)

    if (goal === undefined) {
      return 'missing'
    }

    await removeScorerChoice(tx, { matchId, name: goal.name })

    return 'done'
  })
}

/**
 * The match, its opponent's players in line-up order and the scorers of theirs who are in no
 * line-up, or nothing for a match that is not there.
 */
export async function readOpponentScreen(
  db: Pick<Database, 'select'>,
  matchId: number,
): Promise<OpponentScreen | undefined> {
  const [found] = await db.select({ match: matches }).from(matches).where(eq(matches.id, matchId))

  if (found === undefined) {
    return undefined
  }

  const rows = await db
    .select({
      id: matchAppearances.id,
      name: matchAppearances.sourceName,
      personId: matchAppearances.personId,
      personName: persons.name,
    })
    .from(matchAppearances)
    .leftJoin(persons, eq(persons.id, matchAppearances.personId))
    .where(and(eq(matchAppearances.matchId, matchId), eq(matchAppearances.ours, false)))
    .orderBy(asc(matchAppearances.place), asc(matchAppearances.id))
  const choices = await readOpponentChoices(db)
  const chosenGoals = await findChosenScorerGoals(db, matchId)

  return {
    match: found.match,
    rows: rows.map((row) => {
      // A choice for club and name goes before one for the scorer of a goal (#2392).
      const choice =
        choices.get(choiceKey(found.match.clubId, row.name)) ?? chosenGoals.find((goal) => goal.appearanceId === row.id)

      return { ...row, chosen: choice !== undefined, nobody: choice?.personId === null }
    }),
    scorers: await readScorers(db, matchId, chosenGoals),
  }
}

/**
 * The persons whose name or spelling holds the search, capitals, accents and punctuation
 * aside, by name,
 * with how many there are in all. `include` is a person who is listed first whether or not the
 * search finds them: the one that is chosen now.
 */
export async function searchPersons(
  db: Pick<Database, 'select' | 'selectDistinct'>,
  search: string,
  include?: null | number,
): Promise<{ persons: FoundPerson[]; total: number }> {
  const key = nameKey(search)
  const all = await db.select({ id: persons.id, name: persons.name }).from(persons).where(isNotNull(persons.name))
  const spellings = await readSpellingsByPerson(db)
  const spellingOf = (id: number) => spellings.get(id)?.find((spelling) => nameKey(spelling).includes(key))
  const matching =
    key === ''
      ? []
      : all
          .filter((person) => nameKey(person.name ?? '').includes(key) || spellingOf(person.id) !== undefined)
          .toSorted((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'nl') || a.id - b.id)
  const first = all.filter((person) => person.id === include)
  const shown = [...first, ...matching.filter((person) => person.id !== include).slice(0, searchLimit)]
  const ids = shown.map((person) => person.id)

  if (ids.length === 0) {
    return { persons: [], total: matching.length }
  }

  const details = await readPersonDetails(db, ids)

  return {
    persons: shown.map((person) => ({
      details: details.get(person.id)!,
      id: person.id,
      name: person.name ?? '',
      // Found by a spelling and not by the name (#2398).
      ...(key === '' || nameKey(person.name ?? '').includes(key) || spellingOf(person.id) === undefined
        ? {}
        : { spelling: spellingOf(person.id) }),
    })),
    total: matching.length,
  }
}

async function findPerson(db: Pick<Database, 'select'>, personId: number) {
  const [person] = await db.select().from(persons).where(eq(persons.id, personId))

  return person
}

/** The name and club of a row of the opponent in a match. */
async function findRow(db: Pick<Database, 'select'>, matchId: number, rowId: number) {
  const [row] = await db
    .select({ clubId: matches.clubId, name: matchAppearances.sourceName })
    .from(matchAppearances)
    .innerJoin(matches, eq(matches.id, matchAppearances.matchId))
    .where(and(eq(matchAppearances.id, rowId), eq(matchAppearances.matchId, matchId), eq(matchAppearances.ours, false)))

  return row
}

/** The name of a scorer of the opponent whose goal hangs on no row, by the number of a goal. */
async function findScorer(db: Pick<Database, 'select'>, matchId: number, goalId: number) {
  const [goal] = await db
    .select({ name: matchGoals.sourceName })
    .from(matchGoals)
    .where(and(eq(matchGoals.id, goalId), inScorerCard(matchId)))

  return goal
}

/** The goals of the card with scorers: of the opponent, and on no row of a line-up. */
function inScorerCard(matchId: number) {
  return and(eq(matchGoals.matchId, matchId), isNull(matchGoals.appearanceId), isOpponentScorer())
}

/**
 * Each name once, with its goals, in the order of its first goal. A name counts as linked only
 * when all its goals have one and the same person.
 */
async function readScorers(
  db: Pick<Database, 'select'>,
  matchId: number,
  chosenGoals: readonly { id: number; personId: null | number }[],
): Promise<OpponentScorerView[]> {
  const goals = await db
    .select({
      id: matchGoals.id,
      minute: matchGoals.minute,
      name: matchGoals.sourceName,
      ownGoal: matchGoals.ownGoal,
      personId: matchGoals.personId,
      personName: persons.name,
      stoppageMinutes: matchGoals.stoppageMinutes,
    })
    .from(matchGoals)
    .leftJoin(persons, eq(persons.id, matchGoals.personId))
    .where(inScorerCard(matchId))
    .orderBy(
      asc(sql`${matchGoals.minute} is null`),
      asc(matchGoals.minute),
      asc(sql`coalesce(${matchGoals.stoppageMinutes}, 0)`),
      asc(matchGoals.id),
    )
  const byName = new Map<string, typeof goals>()

  for (const goal of goals) {
    byName.set(nameKey(goal.name), [...(byName.get(nameKey(goal.name)) ?? []), goal])
  }

  return [...byName.values()].map((group) => {
    const first = group[0]!
    const choice = chosenGoals.find((goal) => group.some(({ id }) => id === goal.id))
    const one = group.every((goal) => goal.personId === first.personId)

    return {
      chosen: choice !== undefined,
      goalIds: group.map(({ id }) => id),
      goals: group.map(({ minute, ownGoal, stoppageMinutes }) => ({ minute, ownGoal, stoppageMinutes })),
      id: first.id,
      name: first.name,
      nobody: choice?.personId === null,
      personId: one ? first.personId : null,
      personName: one ? first.personName : null,
    }
  })
}
