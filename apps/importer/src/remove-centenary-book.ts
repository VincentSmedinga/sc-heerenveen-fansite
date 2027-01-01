// The command that takes the data of the centenary book out of the database again:
// `pnpm --filter @fansite/importer remove:centenary-book [season]`, and on the host
// `import.mjs --remove-centenary-book [season]`. The step `jubileumboek` (`centenary-book.ts`)
// keeps each match as it was before the book (`match_book_originals`), and this command puts
// that back: the match keeps its id and gets its fields, record, goals and entry of the editors
// again. A match the book added goes, with everything that hangs on it. So do the players and
// persons the book added (`centenary-book-players.ts`), unless something else uses them by
// then. What was added since, such as a story or a grade of a fan, stays. The normal imports
// fill in the rest afterwards. The staff of the list of `import:staff-list` goes too, but
// not the lines of the editors.
//
// Without `--yes` it does the same inside a transaction that it rolls back, so the lines say
// what a real run would do, and nothing is written. The lines name matches, players and values:
// the owner runs it over SSH, and it is in no workflow, whose log would be public.
import type { Match, MatchEdit, MatchGoal, MatchPart } from '@fansite/db/schema'

import { lockNameFor, withLock } from '@fansite/db/lock'
import {
  describeEntryFacts,
  describeEntryGoals,
  describeEntryKickoff,
  describeEntryResult,
  dropHalfTimeThatNoLongerFits,
  encodeGoals,
  encodeMatch,
  goalFieldsOf,
  markedParts,
  type MatchSnapshot,
} from '@fansite/db/match-edits'
import { linkMatchToReferee } from '@fansite/db/referees'
import {
  adminUsers,
  clubHomeGrounds,
  clubNamePeriods,
  clubs,
  clubSquadPlayers,
  coachRatings,
  fantasyPicks,
  groupStandings,
  matchAppearances,
  matchBookOriginals,
  matchCards,
  matchChanges,
  matchCoachRatings,
  matchEdits,
  matches,
  matchGoals,
  matchIncidents,
  matchPenaltyMisses,
  matchPlayerRatings,
  matchPredictionCounts,
  matchQuotes,
  matchRecords,
  matchReports,
  matchShootoutKicks,
  matchSourceAssists,
  matchStatistics,
  matchSubstitutions,
  matchUnrecordedCards,
  opponentNameSearches,
  opponentPersonChoices,
  opponentScorerChoices,
  persons,
  playerRatings,
  players,
  predictions,
  referees,
  squadCompleteness,
  stadiums,
  supporterReminders,
  supporters,
  supporterStories,
} from '@fansite/db/schema'
import { linkMatchToStadium } from '@fansite/db/stadiums'
import { storeCompleteness } from '@fansite/db/store-completeness'
import { and, asc, count, eq, gte, inArray, isNotNull, or } from 'drizzle-orm'

import type { OldSiteDatabase } from './old-site-step.ts'

import { centenaryBookFileName, centenaryBookFolderOf, centenaryBookSeasonsIn } from './centenary-book-file.ts'
import { decodeOriginal, type MatchState, readMatchStates } from './centenary-book-originals.ts'
import { removeAddedPlayers } from './centenary-book-players.ts'
import { centenaryBookSource, parkedRound } from './centenary-book.ts'
import { connect } from './connect.ts'
import { removeListedStaff } from './staff-list.ts'
import { describeError } from './text.ts'

/** What the command says when it gets a wrong argument. */
export const removeCentenaryBookUsage = 'Usage: pnpm --filter @fansite/importer remove:centenary-book [1990/91] [--yes]'

export type RemovalOptions = {
  /** The environment, for `CENTENARY_BOOK_FOLDER`. */
  env?: Record<string, string | undefined>
  /** The season, as `1990/91`. Without it, every season of the book. */
  season?: string | undefined
  /** Where the lines go. */
  write?: (line: string) => void
  /** Really does it. Without it the command only shows what it would do. */
  yes?: boolean
}

/** A match of the book: how it is now, and how it was before (null when the book added it). */
type Chosen = { current: MatchState; keptAt: Date; original: MatchState | null }

/** Thrown to roll back the transaction of a run without `--yes`; it is no fault. */
class LookDone extends Error {}

/** A reason to stop that a person can act on. Nothing is written then. */
export class RemovalStopped extends Error {}

/**
 * How long after it kept a match a run of the book can still have decided a proposal. The step
 * lapses the waiting proposals of a season in the transaction that keeps its matches.
 */
const bookRunMilliseconds = 10 * 60 * 1000

/** The fields of each part of a match that the editors can mark, as the match stores them. */
const partFields: Record<Exclude<MatchPart, 'goals'>, readonly (keyof Match)[]> = {
  facts: ['attendance', 'neutral', 'note', 'referee', 'refereeId', 'stadium', 'stadiumId'],
  kickoff: ['dateText', 'kickoffAt', 'matchDate'],
  result: [
    'afterNinetyAgainst',
    'afterNinetyFor',
    'extraTime',
    'goalsAgainst',
    'goalsFor',
    'penaltiesAgainst',
    'penaltiesFor',
    'resultSetAt',
    'status',
  ],
}

/** The same parts as `before_match` keeps them. */
const snapshotFields: Record<Exclude<MatchPart, 'goals'>, readonly (keyof MatchSnapshot)[]> = {
  facts: ['attendance', 'neutral', 'note', 'referee', 'stadium', 'stadiumId'],
  kickoff: ['dateText', 'kickoffAt', 'matchDate'],
  result: partFields.result as readonly (keyof MatchSnapshot)[],
}

/** What hangs on a match and goes with it, with the words for one and for more. */
const hanging = [
  { more: 'stories of fans', one: 'story of a fan', table: supporterStories },
  { more: 'quotes', one: 'quote', table: matchQuotes },
  { more: 'written reports', one: 'written report', table: matchReports },
  { more: 'predictions', one: 'prediction', table: predictions },
  { more: 'picks in the fantasy game', one: 'pick in the fantasy game', table: fantasyPicks },
  { more: 'reminders of fans', one: 'reminder of a fan', table: supporterReminders },
  { more: 'grades of a coach by fans', one: 'grade of a coach by a fan', table: coachRatings },
  { more: 'average grades of players', one: 'average grade of a player', table: matchPlayerRatings },
  { more: 'average grades of a coach', one: 'average grade of a coach', table: matchCoachRatings },
  { more: 'counts of predictions', one: 'count of predictions', table: matchPredictionCounts },
  { more: 'rows of statistics', one: 'row of statistics', table: matchStatistics },
  { more: 'missed penalties', one: 'missed penalty', table: matchPenaltyMisses },
  { more: 'cards without a line-up', one: 'card without a line-up', table: matchUnrecordedCards },
  { more: 'assists of a source', one: 'assist of a source', table: matchSourceAssists },
  {
    more: 'choices of the editors for a scorer',
    one: 'choice of the editors for a scorer',
    table: opponentScorerChoices,
  },
] as const

/**
 * Takes the book out of the matches of these seasons, through a transaction of the caller. It
 * throws before it writes when it can't do all of it, and returns the lines that say what it
 * did, or none when the seasons have no match of the book.
 */
export async function removeCentenaryBook(db: OldSiteDatabase, seasons: readonly string[]): Promise<string[]> {
  if (seasons.length === 0) {
    return []
  }

  // The rows are locked before anything else is read, so a fan who writes a story at one of
  // them, or an editor who saves one, waits for this transaction.
  const rows = await db
    .select()
    .from(matches)
    .where(inArray(matches.season, [...seasons]))
    .orderBy(asc(matches.season), asc(matches.matchDate), asc(matches.id))
    .for('update')
  const keptRows =
    rows.length === 0
      ? []
      : await db
          .select()
          .from(matchBookOriginals)
          .where(
            inArray(
              matchBookOriginals.matchId,
              rows.map((row) => row.id),
            ),
          )
  const kept = new Map(keptRows.map((row) => [row.matchId, row]))
  const found = rows.filter((row) => kept.has(row.id) || row.dataSource === centenaryBookSource)

  if (found.length === 0) {
    return []
  }

  const unknown = found.filter((row) => !kept.has(row.id))

  if (unknown.length > 0) {
    throw new RemovalStopped(
      `${unknown.length} matches of the book have no kept row, so nothing says what was there before: ${unknown.map((row) => labelOf(row)).join('; ')}.`,
    )
  }

  const states = await readMatchStates(
    db,
    found.map((row) => row.id),
  )
  const chosen: Chosen[] = found.map((row) => {
    const { original, savedAt } = kept.get(row.id)!

    return {
      current: states.get(row.id)!,
      keptAt: savedAt,
      original: decodeOriginal(original).state,
    }
  })
  const back = chosen.filter((one) => one.original !== null)
  const gone = chosen.filter((one) => one.original === null)

  checkRounds(rows, chosen)

  const lines: string[] = []
  const bookSeasons = [...new Set(found.map((row) => row.season))].toSorted()

  for (const season of bookSeasons) {
    const of = (list: readonly Chosen[]) => list.filter((one) => one.current.match.season === season).length

    lines.push(`${season}: ${of(back)} matches go back to how they were, ${of(gone)} matches go away`)
  }

  for (const one of gone) {
    lines.push(...(await removeMatch(db, one)))
  }

  // The rounds of the matches that move are taken away first, so that no match has to wait for
  // the round of another (`matches_season_competition_round_unique`).
  for (const { current, original } of back) {
    if (current.match.round !== original!.match.round) {
      await db
        .update(matches)
        .set({ round: parkedRound(current.match.id) })
        .where(eq(matches.id, current.match.id))
    }
  }
  for (const one of back) {
    lines.push(...(await returnMatch(db, one)))
  }

  await db.delete(matchBookOriginals).where(
    inArray(
      matchBookOriginals.matchId,
      found.map((row) => row.id),
    ),
  )
  const addedPlayers = found.flatMap((row) =>
    decodeOriginal(kept.get(row.id)!.original).players.map((player) => ({ ...player, season: row.season })),
  )

  lines.push(
    ...(await removeAddedPlayers(db, addedPlayers)),
    ...(await removeSearches(db, chosen)),
    ...(await removeReferees(db, chosen)),
    ...(await removeClubs(db, chosen)),
  )
  await recountSquads(db, bookSeasons)

  return lines
}

/**
 * Runs the command under the lock of the import, in one transaction. Returns the exit code: 0
 * when it is done, when there is nothing to do and after a look, and 1 when it stopped.
 */
export async function runRemoveCentenaryBook(
  databaseUrl: string,
  { env = process.env, season, write = console.log, yes = false }: RemovalOptions = {},
): Promise<number> {
  if (season !== undefined && !/^\d{4}\/\d{2}$/u.test(season)) {
    write(`'${season}' is no season. ${removeCentenaryBookUsage}`)

    return 1
  }

  const { close, db, pool } = connect(databaseUrl)
  let lines: string[] = []
  let nothing = false

  try {
    const run = await withLock(pool, lockNameFor(databaseUrl, 'import'), 0, async () => {
      // Outside the transaction: a plain read in it would fix what it sees before the matches
      // are locked, so what an editor or a fan saved in between would be lost.
      const stored = await db
        .selectDistinct({ season: matches.season })
        .from(matches)
        .leftJoin(matchBookOriginals, eq(matchBookOriginals.matchId, matches.id))
        .where(or(eq(matches.dataSource, centenaryBookSource), gte(matchBookOriginals.matchId, 0)))

      await db.transaction(async (transaction) => {
        const fileLines = await checkFiles(env, season, yes)
        const seasons = season === undefined ? stored.map((row) => row.season).toSorted() : [season]
        const done = [
          ...(await removeCentenaryBook(transaction, seasons)),
          ...(await removeListedStaff(transaction, season)),
        ]

        nothing = done.length === 0
        lines = [...fileLines, ...done]
        if (!yes) {
          throw new LookDone()
        }
      })
    })

    if (!run.ran) {
      write('An import is still running on this database, so this command does nothing. Try again in a few minutes.')

      return 1
    }
  } catch (error) {
    if (!(error instanceof LookDone)) {
      write(`Stopped, nothing was changed. ${error instanceof RemovalStopped ? error.message : describeError(error)}`)

      return 1
    }
  } finally {
    await close()
  }

  for (const line of lines) {
    write(line)
  }
  write(
    nothing
      ? 'There is no match of the centenary book to remove, so nothing changes.'
      : yes
        ? 'Done. Now run the import of the old site, and then the import of the season.'
        : 'This was only a look: nothing was changed. Run it again with --yes to do it.',
  )

  return 0
}

/**
 * Stops a real run while the file of a chosen season is in the folder of the book: the next
 * import would put everything back. A look gets a line about it instead.
 */
async function checkFiles(
  env: Record<string, string | undefined>,
  season: string | undefined,
  yes: boolean,
): Promise<string[]> {
  const folder = centenaryBookFolderOf(env)

  if (folder === undefined) {
    return ['CENTENARY_BOOK_FOLDER is not set, so check yourself that no file of the book is left for the next import']
  }

  const present = (await centenaryBookSeasonsIn(folder)).filter((one) => season === undefined || one === season)

  if (present.length === 0) {
    return []
  }

  const text = `Still in the folder of the book: ${present.map((one) => centenaryBookFileName(one)).join(', ')}. The next import would put everything back, so remove that first.`

  if (yes) {
    throw new RemovalStopped(text)
  }

  return [text]
}

/** Stops when a match that stays holds the round a match goes back to. */
function checkRounds(rows: readonly Match[], chosen: readonly Chosen[]): void {
  // A match of the book moves or goes, so it holds no round.
  const moving = new Set(chosen.map((one) => one.current.match.id))

  for (const { original } of chosen) {
    if (original === null) {
      continue
    }

    const target = original.match
    const holder = rows.find(
      (row) =>
        !moving.has(row.id) &&
        row.season === target.season &&
        row.competition === target.competition &&
        row.round === target.round,
    )

    if (holder !== undefined) {
      throw new RemovalStopped(
        `Match ${target.id} goes back to ${target.round} of ${target.competition} ${target.season}, but match ${holder.id} of ${holder.dataSource} holds that round.`,
      )
    }
  }
}

/** A match in a line: its season, day, opponent and number. */
const labelOf = (row: Match) =>
  `${row.season} ${row.matchDate} ${row.opponent} (${row.home ? 'home' : 'away'}, match ${row.id})`

const gradesText = (total: number) => `${total} ${total === 1 ? 'grade' : 'grades'} of players by fans`

/** Whether an editor saved the record of this match after the book first changed it. */
const savedSince = ({ current, keptAt }: Chosen) =>
  current.record !== null && current.record.savedBy !== null && current.record.savedAt > keptAt

/** The ids among these that a table still has. */
async function existing(
  db: Pick<OldSiteDatabase, 'select'>,
  table:
    | typeof adminUsers
    | typeof clubs
    | typeof persons
    | typeof players
    | typeof referees
    | typeof stadiums
    | typeof supporters,
  ids: readonly (null | number)[],
): Promise<Set<null | number>> {
  const wanted = [...new Set(ids.filter((id) => id !== null))]

  if (wanted.length === 0) {
    return new Set()
  }

  const found = await db.select({ id: table.id }).from(table).where(inArray(table.id, wanted))

  return new Set(found.map((row) => row.id))
}

/** Takes away a match the book added, after naming what goes with it. */
async function removeMatch(db: OldSiteDatabase, one: Chosen): Promise<string[]> {
  const { current } = one
  const row = current.match
  const parts: string[] = []

  for (const { more, one: single, table } of hanging) {
    const [found] = await db.select({ total: count() }).from(table).where(eq(table.matchId, row.id))

    if (found !== undefined && found.total > 0) {
      parts.push(`${found.total} ${found.total === 1 ? single : more}`)
    }
  }

  const [proposals] = await db.select({ total: count() }).from(matchChanges).where(eq(matchChanges.matchId, row.id))

  if (current.ratings.length > 0) {
    parts.push(gradesText(current.ratings.length))
  }
  if (row.forumThread !== null) {
    parts.push('the link to the forum')
  }
  if (current.edit !== null) {
    parts.push(`what the editors entered (${valuesOf(row, current.goals, markedParts(current.edit)).join('; ')})`)
  }
  if (savedSince(one)) {
    parts.push('a record the editors saved')
  }
  if (proposals !== undefined && proposals.total > 0) {
    parts.push(`${proposals.total} ${proposals.total === 1 ? 'proposal' : 'proposals'}`)
    // The key of a proposal is emptied when its match goes, so it would stay behind.
    await db.delete(matchChanges).where(eq(matchChanges.matchId, row.id))
  }
  await db.delete(matches).where(eq(matches.id, row.id))

  return [`${labelOf(row)}: goes away${parts.length === 0 ? '' : `, with ${parts.join(', ')}`}`]
}

/**
 * Puts back the cards of Wikipedia that an import of the season took away once the record of
 * the book counted. Cards that are there are of a later import, and stay.
 */
async function restoreUnrecordedCards(db: OldSiteDatabase, one: Chosen): Promise<void> {
  // A match kept before the cards were has none in its row.
  const cards = one.original!.unrecordedCards ?? []

  if (cards.length === 0 || one.current.unrecordedCards.length > 0) {
    return
  }

  const personIds = await existing(
    db,
    persons,
    cards.map((card) => card.personId),
  )

  for (const card of cards.map(withoutId)) {
    await db
      .insert(matchUnrecordedCards)
      .values({ ...card, personId: personIds.has(card.personId) ? card.personId : null })
  }
}

/**
 * Puts a match back to how it was before the book. A part the editors hold now keeps its
 * values, and so does what was added elsewhere since.
 */
async function returnMatch(db: OldSiteDatabase, one: Chosen): Promise<string[]> {
  const { current, keptAt } = one
  const original = one.original!
  const id = current.match.id
  const label = labelOf(current.match)
  const lines: string[] = []
  const saved = savedSince(one)
  const marked = current.edit === null ? [] : markedParts(current.edit)
  // Saving a record marks its goals, and they go back with the record.
  const held = marked.filter((part) => !(saved && part === 'goals'))
  const next: Match = { ...original.match, forumThread: current.match.forumThread, id }

  for (const part of held) {
    if (part !== 'goals') {
      for (const field of partFields[part]) {
        Object.assign(next, { [field]: current.match[field] })
      }
    }
  }
  // Only a played match has spectators (`matches_attendance_in_range_when_played`).
  if (next.status !== 'played') {
    next.attendance = null
  }
  Object.assign(next, dropHalfTimeThatNoLongerFits(next, next))
  // The editors may give a day without a time, which a match of Wikipedia can only have with
  // the day as text (`matches_time_or_text`).
  if (next.dataSource === 'wikipedia' && next.kickoffAt === null && next.dateText === null) {
    next.dateText = describeEntryKickoff(next)
  }

  const clubIds = await existing(db, clubs, [next.clubId])

  if (!clubIds.has(next.clubId)) {
    next.clubId = current.match.clubId
    next.opponent = current.match.opponent
    lines.push(`${label}: its club of before the book is gone, so it keeps the one it has`)
  }

  const refereeGone = next.refereeId !== null && !(await existing(db, referees, [next.refereeId])).has(next.refereeId)
  const stadiumGone = next.stadiumId !== null && !(await existing(db, stadiums, [next.stadiumId])).has(next.stadiumId)

  if (refereeGone) {
    next.refereeId = null
  }
  if (stadiumGone) {
    next.stadiumId = null
  }

  // Deleting the record takes its players, events, grades and the links of the goals with it.
  await db.delete(matchGoals).where(eq(matchGoals.matchId, id))
  await db.delete(matchShootoutKicks).where(eq(matchShootoutKicks.matchId, id))
  await db.delete(matchRecords).where(eq(matchRecords.matchId, id))
  await db.delete(matchAppearances).where(eq(matchAppearances.matchId, id))
  await db.delete(matchEdits).where(eq(matchEdits.matchId, id))
  await db.update(matches).set(next).where(eq(matches.id, id))
  if (refereeGone) {
    await linkMatchToReferee(db, id, next)
  }
  if (stadiumGone) {
    await linkMatchToStadium(db, id)
  }

  const goals = held.includes('goals') ? current.goals : original.goals

  lines.push(...(await restoreRecord(db, one, goals)))
  await restoreUnrecordedCards(db, one)
  await restoreEntry(db, one, next, held)

  if (saved) {
    lines.push(
      `${label}: an editor saved the record after the import; it goes back to the one of before the book, with its goals`,
    )
  }
  if (held.length > 0) {
    lines.push(
      `${label}: the editors entered this, so it stays; check that it is not from the book: ${valuesOf(next, goals, held).join('; ')}`,
    )
  }
  lines.push(...(await reopenProposals(db, label, id, keptAt, current)))

  return lines
}

/** Each of these parts with its values, as the admin writes them. */
function valuesOf(match: Match, goals: readonly MatchGoal[], parts: readonly MatchPart[]): string[] {
  return parts.map((part) => {
    if (part === 'goals') {
      return `goals: ${describeEntryGoals(goals.map((goal) => goalFieldsOf(goal)))}`
    }
    if (part === 'kickoff') {
      return `kick-off: ${describeEntryKickoff(match)}`
    }
    if (part === 'result') {
      return `result: ${describeEntryResult(match)}`
    }

    return `facts: ${describeEntryFacts(match)}`
  })
}

/** A row to insert again: the database gives it a new number. */
function withoutId<Row extends { id: number }>(row: Row): Omit<Row, 'id'> {
  const copy: { id?: number } = { ...row }

  delete copy.id

  return copy as Omit<Row, 'id'>
}

/** A player as two states of a match know them: the side and the name. */
const sameAppearance = (a: MatchState['appearances'][number], b: MatchState['appearances'][number]) =>
  a.ours === b.ours && (a.sourceName === b.sourceName || (a.playerId !== null && a.playerId === b.playerId))

/** The score of a squad is counted from the matches, so it is counted again where stored. */
async function recountSquads(db: OldSiteDatabase, seasons: readonly string[]): Promise<void> {
  const stored = await db
    .select({ season: squadCompleteness.season })
    .from(squadCompleteness)
    .where(inArray(squadCompleteness.season, [...seasons]))

  for (const { season } of stored) {
    await storeCompleteness(db, season, undefined, new Date())
  }
}

/** Takes away the clubs of the matches of the book that nothing refers to any more. */
async function removeClubs(db: OldSiteDatabase, chosen: readonly Chosen[]): Promise<string[]> {
  const candidates = [...new Set(chosen.map((one) => one.current.match.clubId))]
  // The book gives a club no article, so a club with one was there before it.
  const withPage = await db
    .select({ id: clubs.id })
    .from(clubs)
    .where(and(inArray(clubs.id, candidates), isNotNull(clubs.wikipediaPage)))
  const used = new Set<null | number>(withPage.map((row) => row.id))

  // The editors can have given a club names or grounds, so a club with one of these stays.
  for (const table of [
    matches,
    groupStandings,
    opponentPersonChoices,
    clubHomeGrounds,
    clubNamePeriods,
    clubSquadPlayers,
  ]) {
    for (const row of await db.select({ clubId: table.clubId }).from(table).where(inArray(table.clubId, candidates))) {
      used.add(row.clubId)
    }
  }

  const unused = candidates.filter((id) => !used.has(id))

  if (unused.length === 0) {
    return []
  }

  const names = await db
    .select({ name: clubs.name })
    .from(clubs)
    .where(inArray(clubs.id, unused))
    .orderBy(asc(clubs.name))

  await db.delete(clubs).where(inArray(clubs.id, unused))

  return [`${unused.length} clubs that nothing refers to any more go away: ${names.map((row) => row.name).join(', ')}`]
}

/** Takes away the referees of the matches of the book that no match has any more. */
async function removeReferees(db: OldSiteDatabase, chosen: readonly Chosen[]): Promise<string[]> {
  const candidates = [
    ...new Set(chosen.flatMap(({ current }) => (current.match.refereeId === null ? [] : [current.match.refereeId]))),
  ]

  if (candidates.length === 0) {
    return []
  }

  const used = new Set(
    (await db.select({ id: matches.refereeId }).from(matches).where(inArray(matches.refereeId, candidates))).map(
      (row) => row.id,
    ),
  )
  const unused = candidates.filter((id) => !used.has(id))

  if (unused.length === 0) {
    return []
  }

  const names = await db
    .select()
    .from(referees)
    .where(inArray(referees.id, unused))
    .orderBy(asc(referees.familyName), asc(referees.id))

  await db.delete(referees).where(inArray(referees.id, unused))

  return [
    `${unused.length} referees that no match has any more go away: ${names
      .map((row) => [row.givenName, row.familyNamePrefix, row.familyName].filter((part) => part !== null).join(' '))
      .join(', ')}`,
  ]
}

/** The searches for names of opponents that were made since the book came. */
async function removeSearches(db: OldSiteDatabase, chosen: readonly Chosen[]): Promise<string[]> {
  let total = 0

  for (const season of new Set(chosen.map((one) => one.current.match.season))) {
    const first = new Date(
      Math.min(...chosen.filter((one) => one.current.match.season === season).map((one) => one.keptAt.getTime())),
    )
    const where = and(eq(opponentNameSearches.season, season), gte(opponentNameSearches.searchedAt, first))
    const [found] = await db.select({ total: count() }).from(opponentNameSearches).where(where)

    if (found !== undefined && found.total > 0) {
      await db.delete(opponentNameSearches).where(where)
      total += found.total
    }
  }

  return total === 0 ? [] : [`${total} saved searches for names of opponents go away`]
}

/**
 * The step `jubileumboek` lapses a waiting proposal of a match it takes over. Those go back to
 * waiting. Other code writes the same when an editor enters something, so only a proposal
 * decided in the run that kept the match counts, and not at the moment of an editor's work.
 */
async function reopenProposals(
  db: OldSiteDatabase,
  label: string,
  matchId: number,
  keptAt: Date,
  current: MatchState,
): Promise<string[]> {
  const rows = await db.select().from(matchChanges).where(eq(matchChanges.matchId, matchId))
  // The step itself writes the moment of saving of a record that no editor saved.
  const editorSaved = current.record?.savedBy === null ? undefined : current.record?.savedAt
  const editorMoments = [current.edit?.editedAt, editorSaved].filter((moment) => moment !== undefined)
  const lapsed = rows.filter(
    (row) =>
      row.status === 'rejected' && row.resolution === 'replaced' && row.decidedAt !== null && row.decidedAt >= keptAt,
  )
  const ofTheBook = lapsed.filter(
    (row) =>
      row.decidedAt!.getTime() - keptAt.getTime() <= bookRunMilliseconds &&
      !editorMoments.some((moment) => Math.abs(moment.getTime() - row.decidedAt!.getTime()) < 1000),
  )
  const lines: string[] = []

  if (ofTheBook.length > 0) {
    await db
      .update(matchChanges)
      .set({ decidedAt: null, resolution: null, status: 'pending' })
      .where(
        inArray(
          matchChanges.id,
          ofTheBook.map((row) => row.id),
        ),
      )
    lines.push(`${label}: ${ofTheBook.length} proposals that the book put aside wait for the editors again`)
  }
  for (const row of lapsed.filter((one) => !ofTheBook.includes(one))) {
    lines.push(
      `${label}: proposal ${row.id} lapsed after the import and it is unclear whether the book did that, so it stays lapsed`,
    )
  }

  return lines
}

/**
 * The entry of the editors: the one of before the book, together with what they marked since.
 * What "Invoer weghalen" would put back never comes from the book: a part that was marked
 * before keeps its value of then, and a part that is new gets the value of before the book.
 */
async function restoreEntry(db: OldSiteDatabase, one: Chosen, next: Match, held: readonly MatchPart[]): Promise<void> {
  const original = one.original!
  const earlier = original.edit
  const since = held.length === 0 ? null : one.current.edit

  if (since === null) {
    if (earlier !== null) {
      await db.insert(matchEdits).values(earlier)
    }

    return
  }

  const marked = new Set<MatchPart>([...(earlier === null ? [] : markedParts(earlier)), ...held])
  const before = JSON.parse(encodeMatch(original.match)) as Record<string, unknown>

  if (earlier !== null) {
    const snapshot = JSON.parse(earlier.beforeMatch) as Record<string, unknown>

    for (const part of markedParts(earlier)) {
      if (part !== 'goals') {
        for (const field of snapshotFields[part]) {
          before[field] = snapshot[field]
        }
      }
    }
  }

  const isNew = (part: MatchPart) => held.includes(part)
  const reported = (
    part: MatchPart,
    column: 'reportedFacts' | 'reportedGoals' | 'reportedKickoff' | 'reportedResult',
  ) => (isNew(part) ? since[column] : (earlier?.[column] ?? null))
  const entry: MatchEdit = {
    beforeGoals:
      earlier !== null && markedParts(earlier).includes('goals') ? earlier.beforeGoals : encodeGoals(original.goals),
    beforeMatch: JSON.stringify(before),
    editedAt: since.editedAt,
    editedBy: since.editedBy,
    factsEdited: marked.has('facts'),
    goalsEdited: marked.has('goals'),
    kickoffEdited: marked.has('kickoff'),
    matchId: next.id,
    reason: since.reason ?? earlier?.reason ?? null,
    reportedFacts: reported('facts', 'reportedFacts'),
    reportedGoals: reported('goals', 'reportedGoals'),
    reportedKickoff: reported('kickoff', 'reportedKickoff'),
    reportedResult: reported('result', 'reportedResult'),
    resultEdited: marked.has('result'),
  }

  await db.insert(matchEdits).values(entry)
}

/**
 * Writes the record of before the book again, with these goals and the grades of fans. The
 * rows get new numbers, so every link to a player is made again. A grade given since moves to
 * the same player.
 */
async function restoreRecord(db: OldSiteDatabase, one: Chosen, goals: readonly MatchGoal[]): Promise<string[]> {
  const { current } = one
  const original = one.original!
  const label = labelOf(current.match)
  const lines: string[] = []
  const everyone = [...original.appearances, ...current.appearances]
  const playerIds = await existing(db, players, [
    ...everyone.map((row) => row.playerId),
    ...goals.map((goal) => goal.playerId),
  ])
  const personIds = await existing(db, persons, [
    ...everyone.map((row) => row.personId),
    ...goals.map((goal) => goal.personId),
  ])
  const personOfPlayer = new Map(
    playerIds.size === 0
      ? []
      : (
          await db
            .select({ id: players.id, personId: players.personId })
            .from(players)
            .where(inArray(players.id, [...playerIds] as number[]))
        ).map((row) => [row.id, row.personId]),
  )
  const linksOf = <Row extends { personId: null | number; playerId: null | number }>(row: Row) => {
    const playerId = playerIds.has(row.playerId) ? row.playerId : null
    const personId = personIds.has(row.personId)
      ? row.personId
      : row.personId === null || playerId === null
        ? null
        : (personOfPlayer.get(playerId) ?? null)

    if ((row.playerId !== null && playerId === null) || (row.personId !== null && personId === null)) {
      lines.push(`${label}: a player or person of before the book is gone, so a name has no link`)
    }

    return { personId, playerId }
  }

  if (original.record !== null) {
    const admins = await existing(db, adminUsers, [original.record.savedBy])

    await db.insert(matchRecords).values({
      ...original.record,
      savedBy: admins.has(original.record.savedBy) ? original.record.savedBy : null,
    })
  }

  const ids = new Map<number, number>()
  const restored: MatchState['appearances'] = []

  for (const row of original.appearances) {
    const { id: oldId, ...values } = row
    const [{ insertId }] = await db.insert(matchAppearances).values({ ...values, ...linksOf(row) })

    ids.set(oldId, insertId)
    restored.push({ ...row, id: insertId })
  }

  // The new number of an appearance of the stored match, or of one before the book.
  const mapped = (appearanceId: null | number): null | number => {
    if (appearanceId === null) {
      return null
    }

    const now = current.appearances.find((row) => row.id === appearanceId)

    return now === undefined
      ? (ids.get(appearanceId) ?? null)
      : (restored.find((row) => sameAppearance(row, now))?.id ?? null)
  }
  const fromBefore = (appearanceId: number) => ids.get(appearanceId)!

  for (const row of original.substitutions.map(withoutId)) {
    await db.insert(matchSubstitutions).values({
      ...row,
      appearanceInId: fromBefore(row.appearanceInId),
      appearanceOutId: fromBefore(row.appearanceOutId),
    })
  }
  for (const row of original.cards.map(withoutId)) {
    await db.insert(matchCards).values({ ...row, appearanceId: fromBefore(row.appearanceId) })
  }
  for (const row of original.incidents.map(withoutId)) {
    await db.insert(matchIncidents).values({ ...row, appearanceId: fromBefore(row.appearanceId) })
  }
  for (const row of original.shootoutKicks.map(withoutId)) {
    await db.insert(matchShootoutKicks).values({
      ...row,
      appearanceId: row.appearanceId === null ? null : fromBefore(row.appearanceId),
    })
  }
  for (const row of goals.map(withoutId)) {
    await db.insert(matchGoals).values({
      ...row,
      ...linksOf(row),
      appearanceId: mapped(row.appearanceId),
      assistAppearanceId: mapped(row.assistAppearanceId),
    })
  }

  // A player who is in the match now: their grades are the ones that are there now. A player
  // the book left out has them in the kept match only.
  const supporterIds = await existing(db, supporters, [
    ...original.ratings.map((rating) => rating.supporterId),
    ...current.ratings.map((rating) => rating.supporterId),
  ])
  // A grade of before the book comes back, unless the same fan has one for that player now.
  // The grade of a closed account has lost its fan, so its moment and number stand for it.
  const isThere = (rating: MatchState['ratings'][number]) => {
    const before = original.appearances.find((row) => row.id === rating.appearanceId)!

    return current.ratings.some((now) => {
      const player = current.appearances.find((row) => row.id === now.appearanceId)!

      return (
        sameAppearance(player, before) &&
        ((rating.supporterId !== null && now.supporterId === rating.supporterId) ||
          (now.supporterId === null &&
            now.grade === rating.grade &&
            now.createdAt.getTime() === rating.createdAt.getTime()))
      )
    })
  }
  const ratings = [
    ...current.ratings.map((rating) => ({ appearanceId: mapped(rating.appearanceId), rating })),
    ...original.ratings
      .filter((rating) => !isThere(rating))
      .map((rating) => ({ appearanceId: fromBefore(rating.appearanceId), rating })),
  ]
  let lost = 0

  for (const { appearanceId, rating } of ratings) {
    if (appearanceId === null) {
      lost += 1
      continue
    }

    const values = withoutId(rating)

    await db.insert(playerRatings).values({
      ...values,
      appearanceId,
      // A closed account: its grade stays without a fan, as `closeAccount` leaves it.
      supporterId: supporterIds.has(values.supporterId) ? values.supporterId : null,
    })
  }
  if (lost > 0) {
    lines.push(
      `${label}: ${gradesText(lost)} ${lost === 1 ? 'goes' : 'go'} away: the player was not in the match before the book`,
    )
  }

  return lines
}
