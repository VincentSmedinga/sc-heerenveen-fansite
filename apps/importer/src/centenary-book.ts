// The step `jubileumboek` of `import:old-site`: writes the matches of the files of the
// centenary book (`centenary-book-file.ts`) into the database, after the steps of the archive.
// For the seasons it has a file of, the book wins over the archive and Wikipedia, and the
// editors win over the book. A match of the book gets the source `jubileumboek`. The steps of
// the archive and the import of Wikipedia leave its facts, its record and its goals alone;
// what the archive has beside them, such as ratings and written reports, stays with it
// (`oldSiteMatchIds`). Like every step it writes only what differs, so a second run changes
// nothing. The log of the import on the host is public, so a line gives counts, and names a
// match or a player only with `--book-details`.
import type { CardKind, MatchRecord as RecordToCheck } from '@fansite/shared/match-record'

import { createClubBook } from '@fansite/db/clubs'
import { dropHalfTimeThatNoLongerFits } from '@fansite/db/match-edits'
import { linkMatchToReferee } from '@fansite/db/referees'
import {
  centenaryBookRecordSource,
  type Competition,
  type Match,
  matchAppearances,
  matchCards,
  matchEdits,
  matches,
  matchGoals,
  matchRecords,
  matchSubstitutions,
  players,
} from '@fansite/db/schema'
import { readTakenOverParts } from '@fansite/db/source-differences'
import { isNeutralMatch } from '@fansite/db/stadiums'
import { checkMatchRecord, formationProblem } from '@fansite/shared/match-record'
import { asc, eq, inArray } from 'drizzle-orm'

import type { CentenaryBookMatch, CentenaryBookSeason } from './centenary-book-file.ts'
import type { OldSiteClub, OldSiteMatch } from './old-site-file.ts'
import type { OldSiteDatabase, OldSiteStepReport } from './old-site-step.ts'

import { CentenaryBookError, formationOf, scoredByUs, startersOf } from './centenary-book-file.ts'
import { bookListFileName, type BookListLine, compareWithOriginals, formatBookList } from './centenary-book-list.ts'
import { keepAddedMatch, keepOriginals, readMatchStates, readOriginals } from './centenary-book-originals.ts'
import { clubFullNames } from './club-names.ts'
import { clubFinder, oldSiteClubIds } from './old-site-clubs.ts'
import { deriveOldSiteMatches, matchKey, oldSiteSource } from './old-site-matches.ts'
import { turnLines } from './old-site-record.ts'

/** The source marker of the matches this step writes (`matches.data_source`). */
export const centenaryBookSource = 'jubileumboek'

/**
 * The competitions with a round for each matchday. Their round follows from the date, and is
 * `Speelronde` only with 34 matches.
 */
const leagues: ReadonlySet<string> = new Set<Competition>(['Eerste divisie', 'Eredivisie'])

/** The matches of a full season of a league. */
const leagueSeasonLength = 34

/** The text of a stored round that has moved out of the way while the others take its place. */
const parkedRound = (id: number) => `Verplaatst ${id}`

/** The record of a match of the book as it is stored, without ids. */
export type CentenaryBookRecord = {
  /**
   * Our players. `place` is the place in the line-up, from 1: the goalkeeper, then each line
   * from left to right, as the site reads it, and then the substitutes.
   */
  appearances: { name: string; place: number; playerId: number; starter: boolean }[]
  cards: { kind: CardKind; player: string }[]
  formation: null | string
  goals: {
    minute: null | number
    ours: boolean
    ownGoal: boolean
    penalty: boolean
    personId: null | number
    player: string
    playerId: null | number
    /** The scorer in `appearances`, when he is ours and in it. */
    scorer: null | string
  }[]
  /** What was left out, each as a line for the log; the record is then `bezig`. */
  leftOut: string[]
  status: 'bezig' | 'klaar'
  substitutions: { in: string; minute: number; out: string }[]
}

/** A match of the book with its label for the log. */
type BookMatch = { label: string; match: CentenaryBookMatch; season: string }

/** A match of the book with the row it belongs to, if any, and the round it gets. */
type PlannedMatch = BookMatch & { round: string; row: Match | undefined }

/** What a line for the log is about, with the line that only counts them. */
const noteSummaries = {
  bezig: (count: number) => `${count} records are bezig: a card or a substitution is left out, or a rule does not hold`,
  dateChanged: (count: number) => `${count} dates change`,
  editorsMatch: (count: number) => `${count} matches the editors added stay as they are`,
  editorsPart: (count: number) => `${count} matches keep a part the editors entered`,
  editorsRecord: (count: number) => `${count} matches keep the record or the goals of the editors`,
  newClub: (count: number) => `${count} new clubs for the centenary book`,
  resultDiffers: (count: number) => `${count} results of the editors differ from the book, their goals may not add up`,
  roundKept: (count: number) => `${count} matches keep their round, the file writes it differently`,
} as const

/** A line for the log that names a match, a club or a player, with what it is about. */
type Note = { kind: keyof typeof noteSummaries; text: string }

/** A player of ours as `players` has him in the season. */
type PlayerRow = { id: number; personId: null | number }

/** The fields of a match that the book sets, by the part of `match_edits` they belong to. */
const kickoffFields = ['dateText', 'kickoffAt', 'matchDate'] as const
const resultFields = [
  'afterNinetyAgainst',
  'afterNinetyFor',
  'extraTime',
  'goalsAgainst',
  'goalsFor',
  'penaltiesAgainst',
  'penaltiesFor',
  'status',
] as const
const factFields = ['attendance', 'neutral', 'referee'] as const
const otherFields = ['clubId', 'competition', 'dataSource', 'home', 'opponent', 'round'] as const

/**
 * The rows the centenary book took over, by the key of the match in the files of the archive
 * (`matchKey`). They are found on season, competition, club and home or away, since the book
 * can change their date and round.
 */
export async function bookMatchIds(
  db: Pick<OldSiteDatabase, 'select'>,
  oldMatches: readonly OldSiteMatch[],
  oldClubs: readonly OldSiteClub[],
): Promise<Map<string, number>> {
  const ids = new Map<string, number>()
  const rows = await db.select().from(matches).where(eq(matches.dataSource, centenaryBookSource))

  if (rows.length === 0) {
    return ids
  }

  const clubIds = await oldSiteClubIds(db, oldClubs)
  const byClub = new Map(rows.map((row) => [rowKey(row), row.id]))

  for (const one of deriveOldSiteMatches(oldMatches)) {
    const clubId = clubIds.get(one.clubCode)

    if (one.values === null || clubId === undefined) {
      continue
    }

    const id = byClub.get(rowKey({ ...one.values, clubId }))

    if (id !== undefined) {
      ids.set(matchKey(one.values), id)
    }
  }

  return ids
}

/**
 * The record of a match of the book: our players (the starters, then the substitutes), the
 * substitutions, the cards and the goals, and what the rules of a record make of it. The book
 * lists each line from right to left and the site reads it from left to right, so each line is
 * turned round (`place`), as that of the archive is. A substitution without a minute
 * and a red or yellow-red card are left out, since the database needs their minute, and so is a
 * card of a player who didn't play; the record is then `bezig`. The side of the opponent is not
 * in it: the book doesn't have it.
 */
export function deriveCentenaryBookRecord(
  match: CentenaryBookMatch,
  playerOf: (name: string) => PlayerRow,
): CentenaryBookRecord {
  const leftOut: string[] = []
  const names = [...startersOf(match), ...match.substitutions.map((one) => one.in)]
  const appearances = names.map((name, index) => ({
    name,
    place: index + 1,
    playerId: playerOf(name).id,
    starter: index < startersOf(match).length,
  }))

  turnLines(
    appearances.filter((one) => one.starter),
    [match.lineup.defenders, match.lineup.midfielders, match.lineup.forwards].map((line) => line.length),
  )

  const played = new Set(names)
  const substitutions = match.substitutions.flatMap((one) => {
    if (one.minute === null) {
      leftOut.push(`the substitution of ${one.in} for ${one.out} has no minute, so it is left out`)

      return []
    }

    return [{ in: one.in, minute: one.minute, out: one.out }]
  })
  const cards = match.cards.flatMap((card) => {
    if (card.kind !== 'geel') {
      leftOut.push(`the ${card.kind} card for ${card.player} has no minute, so it is left out`)

      return []
    }
    if (!played.has(card.player)) {
      leftOut.push(`the ${card.kind} card for ${card.player} is left out: he did not play`)

      return []
    }

    return [{ kind: card.kind, player: card.player }]
  })
  const goals = match.goals.map((goal) => {
    const ours = scoredByUs(goal)
    const player = ours ? playerOf(goal.player) : undefined

    return {
      minute: goal.minute,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      personId: player?.personId ?? null,
      player: goal.player,
      playerId: player?.id ?? null,
      scorer: ours && played.has(goal.player) ? goal.player : null,
    }
  })
  const formation = formationOf(match)
  const place = new Map(names.map((name, index) => [name, index]))
  const toCheck: RecordToCheck = {
    appearances: appearances.map((one, id) => ({
      captain: false,
      id,
      name: one.name,
      ours: true,
      shirtNumber: null,
      starter: one.starter,
    })),
    cards: cards.map((card) => ({
      appearanceId: place.get(card.player) ?? -1,
      kind: card.kind,
      minute: null,
      stoppageMinutes: null,
    })),
    formations: { opponent: null, ours: formation },
    goals: goals.map((goal) => ({
      appearanceId: goal.scorer === null ? null : (place.get(goal.scorer) ?? null),
      assistId: null,
      minute: goal.minute,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      stoppageMinutes: null,
    })),
    incidents: [],
    opponentComplete: false,
    status: 'klaar',
    substitutions: substitutions.map((one) => ({
      inId: place.get(one.in) ?? -1,
      minute: one.minute,
      outId: place.get(one.out) ?? -1,
      stoppageMinutes: null,
    })),
  }
  const { errors } = checkMatchRecord(toCheck, {
    extraTime: match.result.extraTime,
    goalsAgainst: match.result.against,
    goalsFor: match.result.for,
    home: match.home,
    penaltiesAgainst: match.result.penalties?.against ?? null,
    penaltiesFor: match.result.penalties?.for ?? null,
    status: 'played',
  })

  leftOut.push(...errors.map((issue) => `rule ${issue.code}: ${issue.message}`))

  return {
    appearances,
    cards,
    formation: formation === '' || formationProblem(formation) !== undefined ? null : formation,
    goals,
    leftOut,
    status: leftOut.length === 0 ? 'klaar' : 'bezig',
    substitutions,
  }
}

/**
 * The step `jubileumboek`: writes every match of the files of the book. It finds the row of a
 * match on the season, the competition, the club and home or away, in the cup and in Europe
 * too, never on the date or the round: those are what a source may write differently. The row
 * keeps its id; a match without a row becomes a new one.
 *
 * Before it writes anything it refuses the files when a player of ours is not in `players` of
 * his season, when a match fits two rows or only a row on the other side (home or away), when
 * we have a match in a competition of a file that the file lacks, or when a new match would
 * take a round that another match keeps.
 *
 * A row of the editors (`redactie`) stays as it is, and so does a part of a match with a mark
 * in `match_edits` or one they took over from another source, and a record they saved
 * (`match_records.saved_by`). A club that is not in the database is made. `seasons` is
 * undefined when `CENTENARY_BOOK_FOLDER` is not set. The lines of the report count, and name
 * each match with `details`.
 *
 * Before it changes a match for the first time it keeps the match as it was
 * (`centenary-book-originals.ts`), and the report says how many values the book replaces and
 * how many empty ones it fills. With `list` the report also has a file for each season with a
 * line for each replaced value (`centenary-book-list.ts`), for the caller to write.
 */
export async function importCentenaryBook(
  db: Pick<OldSiteDatabase, 'delete' | 'insert' | 'select' | 'update'>,
  seasons: readonly CentenaryBookSeason[] | undefined,
  { details = false, list = false }: { details?: boolean; list?: boolean } = {},
): Promise<OldSiteStepReport> {
  const report: OldSiteStepReport = { changed: 0, created: 0, lines: [], skipped: 0, unchanged: 0 }

  if (seasons === undefined || seasons.length === 0) {
    report.lines.push(
      seasons === undefined
        ? 'CENTENARY_BOOK_FOLDER is not set, so nothing to do'
        : 'no files in CENTENARY_BOOK_FOLDER, so nothing to do',
    )

    return report
  }

  const notes: Note[] = []
  const playersOf = await bookPlayers(db, seasons)
  const find = await clubFinder(db)
  const known = new Map<string, number>()

  for (const name of opponentsOf(seasons)) {
    const found = find([name])

    if (found !== undefined) {
      known.set(name, found.id)
    }
  }

  // Every season is planned before the first write, so a fault leaves everything as it was.
  const plans: PlannedMatch[][] = []

  for (const season of seasons) {
    const rows = await db.select().from(matches).where(eq(matches.season, season.season)).orderBy(asc(matches.id))

    plans.push(planSeason(season, rows, known, notes))
  }

  const clubIds = await bookClubIds(db, seasons, known, notes)
  const values = { filled: 0, replaced: 0 }
  const files: { content: string; name: string }[] = []

  for (const [index, season] of seasons.entries()) {
    const bookPlayersOfSeason = playersOf.get(season.season) ?? new Map<string, PlayerRow>()
    const playerOf = (name: string) => bookPlayersOfSeason.get(name) ?? { id: 0, personId: null }
    const found = await importSeason(db, plans[index] ?? [], clubIds, playerOf, report, notes)

    values.filled += found.filled
    values.replaced += found.replaced
    if (list) {
      files.push({ content: formatBookList(season.season, found.lines), name: bookListFileName(season.season) })
    }
  }

  report.lines.push(
    ...linesOf(notes, details),
    `${values.replaced} values are replaced and ${values.filled} empty ones are filled, compared with before the book`,
  )
  if (list) {
    report.files = files
  }

  return report
}

/**
 * The rows the steps of the archive attach their ratings and predictions to, by the key of the
 * match in the files (`matchKey`): the rows of the old fansite, and those of `bookMatchIds`.
 */
export async function oldSiteMatchIds(
  db: Pick<OldSiteDatabase, 'select'>,
  oldMatches: readonly OldSiteMatch[],
  oldClubs: readonly OldSiteClub[],
): Promise<Map<string, number>> {
  const ids = new Map<string, number>()

  for (const row of await db.select().from(matches).where(eq(matches.dataSource, oldSiteSource))) {
    ids.set(matchKey(row), row.id)
  }

  return new Map([...ids, ...(await bookMatchIds(db, oldMatches, oldClubs))])
}

/**
 * The matches of the archive that the book has in the database, left out of the files for the
 * steps of the archive that write facts, records and goals, and for the check report, with one
 * line for the log, or none when there are none, and the seasons of those matches. It only
 * reads. It stops when the book has only part of the matches of the archive in a competition
 * in a season. A match of the archive is the book's when a row with the source `jubileumboek`
 * has its season, competition, club and home or away.
 */
export async function withoutCentenaryBookMatches(
  db: Pick<OldSiteDatabase, 'select'>,
  oldMatches: readonly OldSiteMatch[],
  oldClubs: readonly OldSiteClub[],
): Promise<{ line: null | string; matches: OldSiteMatch[]; seasons: string[] }> {
  const found = await db
    .select()
    .from(matches)
    .where(inArray(matches.dataSource, [centenaryBookSource, 'redactie']))
  const groupOf = (row: Pick<Match, 'competition' | 'season'>) => `${row.season} ${row.competition}`
  const ofTheBook = new Set(found.filter((row) => row.dataSource === centenaryBookSource).map(groupOf))
  // The book leaves a match the editors added as it is, so in a competition that the book has,
  // such a row counts as the book's: the archive doesn't number or write it either.
  const rows = found.filter((row) => ofTheBook.has(groupOf(row)))

  if (rows.length === 0) {
    return { line: null, matches: [...oldMatches], seasons: [] }
  }

  const clubIds = await oldSiteClubIds(db, oldClubs)
  const keys = new Set(rows.map((row) => rowKey(row)))
  const left: OldSiteMatch[] = []
  const seasons = new Set<string>()
  // Per season and competition: how many matches the archive has, and how many are the book's.
  const groups = new Map<string, { book: number; total: number }>()

  for (const one of deriveOldSiteMatches(oldMatches)) {
    const clubId = clubIds.get(one.clubCode)

    if (one.values === null) {
      left.push(one.match)
      continue
    }

    const name = `${one.values.season} ${one.values.competition}`
    const group = groups.get(name) ?? { book: 0, total: 0 }

    groups.set(name, group)
    group.total += 1
    if (clubId !== undefined && keys.has(rowKey({ ...one.values, clubId }))) {
      group.book += 1
      seasons.add(one.values.season)
    } else {
      left.push(one.match)
    }
  }

  // The archive numbers the rounds by counting the matches of a competition in a season, so
  // leaving out part of one would give the rest other rounds than they have in the database.
  for (const [group, { book, total }] of groups) {
    if (book > 0 && book < total) {
      throw new Error(
        `The centenary book has ${book} of the ${total} matches of the archive in ${group}, so the steps of the archive would number the rest anew. Make the book hold all of them, or none.`,
      )
    }
  }

  const count = oldMatches.length - left.length
  const sorted = [...seasons].toSorted()

  return {
    line:
      count === 0
        ? null
        : `${count} matches of ${sorted.join(', ')} are left as they are: they come from the centenary book`,
    matches: left,
    seasons: sorted,
  }
}

/**
 * The players of each season of the files by name. Throws when a player of ours is not in
 * `players` of his season, with all of them at once, so they can be added in Beheer in one go.
 */
async function bookPlayers(
  db: Pick<OldSiteDatabase, 'select'>,
  seasons: readonly CentenaryBookSeason[],
): Promise<Map<string, Map<string, PlayerRow>>> {
  const playersOf = new Map<string, Map<string, PlayerRow>>()
  // By season and name, so a player is counted once for each season he lacks.
  const unknown = new Map<string, string>()

  for (const { matches: bookMatches, season } of seasons) {
    const rows = await db
      .select({ id: players.id, name: players.sourceName, personId: players.personId })
      .from(players)
      .where(eq(players.season, season))
    const known = new Map(rows.map((row) => [row.name, { id: row.id, personId: row.personId }]))

    playersOf.set(season, known)

    for (const match of bookMatches) {
      for (const name of ourNamesOf(match)) {
        if (!known.has(name) && !unknown.has(`${season}|${name}`)) {
          unknown.set(
            `${season}|${name}`,
            `${name} (${season}, first ${match.date} ${match.competition} ${match.opponent})`,
          )
        }
      }
    }
  }
  if (unknown.size > 0) {
    const what = `${unknown.size} players of the centenary book are not in players of their season, so nothing was written`

    throw new CentenaryBookError(`${what}.`, `${what}: ${[...unknown.values()].join(', ')}`)
  }

  return playersOf
}

const opponentsOf = (seasons: readonly CentenaryBookSeason[]) =>
  new Set(seasons.flatMap((season) => season.matches.map((match) => match.opponent)))

/** The club of every opponent of the book, made when the database doesn't have it. */
async function bookClubIds(
  db: Pick<OldSiteDatabase, 'insert' | 'select' | 'update'>,
  seasons: readonly CentenaryBookSeason[],
  known: ReadonlyMap<string, number>,
  notes: Note[],
): Promise<Map<string, number>> {
  const ids = new Map(known)
  let find = await clubFinder(db)
  const book = await createClubBook(db, { fullNames: clubFullNames })

  for (const name of opponentsOf(seasons)) {
    if (ids.has(name)) {
      continue
    }

    const found = find([name])

    if (found !== undefined) {
      ids.set(name, found.id)
      continue
    }

    const { id } = await book.resolve({ name, page: null })

    ids.set(name, id)
    notes.push({ kind: 'newClub', text: `new club '${name}' for the centenary book` })
    find = await clubFinder(db)
  }

  return ids
}

/** The values the book gives a match, apart from what the editors keep. */
function bookValues(
  one: PlannedMatch,
  clubId: number,
): Pick<
  Match,
  | 'season'
  | (typeof factFields)[number]
  | (typeof kickoffFields)[number]
  | (typeof otherFields)[number]
  | (typeof resultFields)[number]
> {
  const { match } = one
  const { result } = match
  const afterNinety = result.extraTime ? ninetyMinutes(match) : null

  return {
    afterNinetyAgainst: afterNinety?.against ?? null,
    afterNinetyFor: afterNinety?.for ?? null,
    attendance: match.attendance,
    clubId,
    competition: match.competition,
    dataSource: centenaryBookSource,
    dateText: null,
    extraTime: result.extraTime,
    goalsAgainst: result.against,
    goalsFor: result.for,
    home: match.home,
    kickoffAt: null,
    matchDate: match.date,
    neutral: isNeutralMatch({ competition: match.competition, round: one.round }),
    opponent: match.opponent,
    penaltiesAgainst: result.penalties?.against ?? null,
    penaltiesFor: result.penalties?.for ?? null,
    referee: match.referee,
    round: one.round,
    season: one.season,
    status: 'played',
  }
}

/** Writes the matches of one season of the book, as `planSeason` planned them. */
async function importSeason(
  db: Pick<OldSiteDatabase, 'delete' | 'insert' | 'select' | 'update'>,
  plan: readonly PlannedMatch[],
  clubIds: ReadonlyMap<string, number>,
  playerOf: (name: string) => PlayerRow,
  report: OldSiteStepReport,
  notes: Note[],
): Promise<{ filled: number; lines: BookListLine[]; replaced: number }> {
  // A match of the editors stays as it is, its round too.
  const mine = plan.filter((one) => one.row !== undefined && one.row.dataSource !== 'redactie')
  const ids = mine.map((one) => one.row!.id)
  // Read before the first write, also before the rounds move.
  const before = await readMatchStates(db, ids)
  // The matches of this season that the book holds, for the list.
  const held = [...ids]

  await keepOriginals(db, before, centenaryBookSource)

  // The rounds of the rows that move are taken away first, so that no row has to wait for the
  // round of another (`matches_season_competition_round_unique`).
  for (const { round, row } of mine) {
    if (row!.round !== round) {
      await db
        .update(matches)
        .set({ round: parkedRound(row!.id) })
        .where(eq(matches.id, row!.id))
      row!.round = parkedRound(row!.id)
    }
  }

  const takenOver = await readTakenOverParts(db, ids)
  const edits = new Map(
    ids.length === 0
      ? []
      : (await db.select().from(matchEdits).where(inArray(matchEdits.matchId, ids))).map((row) => [row.matchId, row]),
  )
  const savedRecords = new Set(
    ids.length === 0
      ? []
      : (await db.select().from(matchRecords).where(inArray(matchRecords.matchId, ids)))
          .filter((row) => row.savedBy !== null)
          .map((row) => row.matchId),
  )

  for (const one of plan) {
    const { row } = one
    const clubId = clubIds.get(one.match.opponent) ?? 0
    const values = bookValues(one, clubId)

    if (row?.dataSource === 'redactie') {
      report.skipped += 1
      notes.push({
        kind: 'editorsMatch',
        text: `skipped ${one.label}: the editors added this match (match ${row.id}), so it stays`,
      })
      continue
    }

    let matchId: number
    let stored: Pick<Match, 'extraTime' | 'goalsAgainst' | 'goalsFor' | 'penaltiesAgainst' | 'penaltiesFor' | 'status'>
    let created = false
    let touched = false

    if (row === undefined) {
      const [{ insertId }] = await db.insert(matches).values({ ...values, resultSetAt: null })

      await linkMatchToReferee(db, insertId)
      await keepAddedMatch(db, insertId)
      held.push(insertId)
      matchId = insertId
      stored = values
      created = true
    } else {
      const edit = edits.get(row.id)
      const held = takenOver.get(row.id)
      const fields = [
        ...otherFields,
        ...(edit?.kickoffEdited === true || held?.has('kickoff') === true ? [] : kickoffFields),
        ...(edit?.resultEdited === true || held?.has('result') === true ? [] : resultFields),
        ...(edit?.factsEdited === true || held?.has('facts') === true ? [] : factFields),
      ] as const
      const change: Partial<Match> = {}

      for (const field of fields) {
        if (!sameValue(row[field], values[field])) {
          Object.assign(change, { [field]: values[field] })
        }
      }

      const next = { ...row, ...change }

      // The score at half-time follows from the minutes of the goals: one of the archive goes,
      // and one of the editors stays while it fits the result.
      if (row.halfTimeFor !== null && row.halfTimeSource === 'oude-fansite') {
        Object.assign(change, { halfTimeAgainst: null, halfTimeFor: null, halfTimeSource: null })
      } else {
        Object.assign(change, dropHalfTimeThatNoLongerFits(row, next))
      }

      const set = new Set<string>(fields)
      const kept = [
        ...(set.has('matchDate') ? [] : ['the kick-off']),
        ...(set.has('goalsFor') ? [] : ['the result']),
        ...(set.has('referee') ? [] : ['the referee and the spectators']),
      ]

      if (kept.length > 0) {
        notes.push({
          kind: 'editorsPart',
          text: `${one.label}: stays as the editors entered it: ${kept.join(', ')}`,
        })
      }
      if (change.matchDate !== undefined) {
        notes.push({
          kind: 'dateChanged',
          text: `${one.label}: the date changes from ${row.matchDate} to ${change.matchDate}`,
        })
      }
      if (Object.keys(change).length > 0) {
        await db.update(matches).set(change).where(eq(matches.id, row.id))
        await linkMatchToReferee(db, row.id, row)
        touched = true
      }

      matchId = row.id
      stored = next
    }

    if (savedRecords.has(matchId) || edits.get(matchId)?.goalsEdited === true) {
      notes.push({
        kind: 'editorsRecord',
        text: `${one.label}: the editors saved a record or filled in the goals, so they stay`,
      })
    } else {
      const wanted = deriveCentenaryBookRecord(one.match, playerOf)

      if (wanted.status === 'bezig') {
        notes.push({ kind: 'bezig', text: `${one.label}: the record is bezig: ${wanted.leftOut.join('; ')}` })
      }
      if (stored.goalsFor !== values.goalsFor || stored.goalsAgainst !== values.goalsAgainst) {
        notes.push({
          kind: 'resultDiffers',
          text: `${one.label}: the result of the editors differs from the book, the goals may not add up`,
        })
      }
      touched = (await storeRecord(db, matchId, wanted)) || touched
    }

    report[created ? 'created' : touched ? 'changed' : 'unchanged'] += 1
  }

  const originals = await readOriginals(db, held)
  const after = await readMatchStates(db, held)

  return compareWithOriginals(
    held.flatMap((id) => {
      // Null for a match the book added: it has no value from before the book.
      const original = originals.get(id) ?? null
      const state = after.get(id)
      // A match that was the book's before this run: an editor may have changed it since.
      const found = before.get(id)

      return state
        ? [{ after: state, before: found?.match.dataSource === centenaryBookSource ? found : undefined, original }]
        : []
    }),
  )
}

/** The lines for the log: each note with `details`, and else the count of each kind. */
function linesOf(notes: readonly Note[], details: boolean): string[] {
  if (details) {
    return notes.map((note) => note.text)
  }

  return Object.entries(noteSummaries).flatMap(([kind, summary]) => {
    const count = notes.filter((note) => note.kind === kind).length

    return count === 0 ? [] : [summary(count)]
  })
}

/** The score after 90 minutes, from the minutes of the goals, or null when one has none. */
function ninetyMinutes(match: CentenaryBookMatch): null | { against: number; for: number } {
  if (match.goals.some((goal) => goal.minute === null)) {
    return null
  }

  const regular = match.goals.filter((goal) => (goal.minute ?? 0) <= 90)

  return { against: regular.filter((goal) => !goal.ours).length, for: regular.filter((goal) => goal.ours).length }
}

/**
 * The names of our players a match uses: the line-up, the substitutions, the cards and our
 * scorers.
 */
function ourNamesOf(match: CentenaryBookMatch): string[] {
  return [
    ...startersOf(match),
    ...match.substitutions.flatMap((one) => [one.in, one.out]),
    ...match.cards.map((card) => card.player),
    ...match.goals.filter((goal) => scoredByUs(goal)).map((goal) => goal.player),
  ]
}

/**
 * The round of each match. A match that came from Wikipedia or the editors keeps its round, and
 * so does one the book wrote before. A league match of the archive and a new one get the number
 * of their date, as the archive counts them, or the lowest number that is free. A new match
 * outside the leagues gets the round of the file.
 */
function planRounds(book: readonly BookMatch[], pairs: ReadonlyMap<BookMatch, Match>, notes: Note[]): PlannedMatch[] {
  const byDate = book.toSorted((a, b) => a.match.date.localeCompare(b.match.date))
  const sizes = new Map<Competition, number>()

  for (const { match } of book) {
    sizes.set(match.competition, (sizes.get(match.competition) ?? 0) + 1)
  }

  const keeps = (one: BookMatch) => {
    const row = pairs.get(one)

    return row !== undefined && (row.dataSource !== oldSiteSource || !leagues.has(one.match.competition))
  }
  // The rounds that are spoken for, as `competition|round`: those of the matches that keep
  // theirs.
  const taken = new Set(
    book.filter((one) => keeps(one)).map((one) => `${one.match.competition}|${pairs.get(one)!.round}`),
  )
  const rounds = new Map<BookMatch, string>()
  const numbers = new Map<Competition, number>()
  const waiting: { one: BookMatch; prefix: string }[] = []

  for (const one of byDate) {
    const { competition, round } = one.match
    const row = pairs.get(one)
    const number = (numbers.get(competition) ?? 0) + 1

    numbers.set(competition, number)

    if (keeps(one)) {
      rounds.set(one, row!.round)
      if (round !== null && round !== row!.round) {
        notes.push({
          kind: 'roundKept',
          text: `${one.label}: keeps its round '${row!.round}', the file has '${round}'`,
        })
      }
      continue
    }

    const full = sizes.get(competition) === leagueSeasonLength
    const wanted = round ?? `${full ? 'Speelronde' : 'Wedstrijd'} ${number}`
    const key = `${competition}|${wanted}`

    if (!taken.has(key)) {
      taken.add(key)
      rounds.set(one, wanted)
    } else if (round === null) {
      waiting.push({ one, prefix: full ? 'Speelronde' : 'Wedstrijd' })
    } else {
      throw new CentenaryBookError(
        'Two matches of the centenary book would get the same round.',
        `${one.label}: its round '${wanted}' is that of another match`,
      )
    }
  }

  for (const { one, prefix } of waiting) {
    let number = 1

    while (taken.has(`${one.match.competition}|${prefix} ${number}`)) {
      number += 1
    }
    taken.add(`${one.match.competition}|${prefix} ${number}`)
    rounds.set(one, `${prefix} ${number}`)
  }

  // A row the file doesn't claim is in a competition the file doesn't have, so its round can't
  // collide with one of the book.
  return byDate.map((one) => ({ ...one, round: rounds.get(one)!, row: pairs.get(one) }))
}

/**
 * Which row each match of a season belongs to, and the round it gets. It only reads what it is
 * given, and throws when the season can't be written as a whole.
 */
function planSeason(
  season: CentenaryBookSeason,
  rows: readonly Match[],
  clubIds: ReadonlyMap<string, number>,
  notes: Note[],
): PlannedMatch[] {
  const book: BookMatch[] = season.matches.map((match) => ({
    label: `${season.season} ${match.date} ${match.competition} ${match.opponent}`,
    match,
    season: season.season,
  }))
  const pairs = new Map<BookMatch, Match>()
  const claimed = new Set<number>()
  // Two matches of one competition against one club on the same side would both be new rows
  // that no later run can tell apart.
  const sides = new Set<string>()

  for (const one of book) {
    const side = `${one.match.competition}|${clubIds.get(one.match.opponent) ?? one.match.opponent}|${one.match.home}`

    if (sides.has(side)) {
      throw new CentenaryBookError(
        'The file has two matches of one competition against one club on the same side, so the step could never tell them apart.',
        `${one.label}: the file has two ${one.match.home ? 'home' : 'away'} matches of this competition against this club`,
      )
    }
    sides.add(side)
  }

  for (const one of book) {
    const clubId = clubIds.get(one.match.opponent)
    const found = rows.filter(
      (row) => row.competition === one.match.competition && row.clubId === clubId && row.home === one.match.home,
    )

    if (found.length > 1) {
      throw new CentenaryBookError(
        `${found.length} matches in the database fit one match of the centenary book, so the step can't choose.`,
        `${one.label}: ${found.length} matches in the database fit (${found.map((row) => row.id).join(', ')}), so the step can't choose`,
      )
    }
    if (found[0] !== undefined) {
      if (claimed.has(found[0].id)) {
        throw new CentenaryBookError(
          'One match in the database fits two matches of the centenary book.',
          `${one.label}: match ${found[0].id} fits two matches of the book`,
        )
      }
      pairs.set(one, found[0])
      claimed.add(found[0].id)
    }
  }

  // A match without a row on its side, while the club has one on the other side that no match
  // of the file claims: the file or the database has home and away wrong.
  for (const one of book) {
    if (pairs.has(one)) {
      continue
    }

    const clubId = clubIds.get(one.match.opponent)
    const other = rows.find(
      (row) =>
        row.competition === one.match.competition &&
        row.clubId === clubId &&
        row.home !== one.match.home &&
        !claimed.has(row.id),
    )

    if (other !== undefined) {
      throw new CentenaryBookError(
        'A match of the centenary book is in the database only on the other side, home or away.',
        `${one.label}: ${one.match.home ? 'a home' : 'an away'} match in the file, but match ${other.id} is ${other.home ? 'at home' : 'away'}`,
      )
    }
  }

  const competitionsOfFile = new Set(season.matches.map((match) => match.competition))
  const missing = rows.filter((row) => competitionsOfFile.has(row.competition) && !claimed.has(row.id))

  if (missing.length > 0) {
    const what = `The file of ${season.season} lacks ${missing.length} of the matches we have in its competitions, so nothing was written`

    throw new CentenaryBookError(
      `${what}.`,
      `${what}: ${missing.map((row) => `${row.matchDate} ${row.competition} ${row.opponent} (match ${row.id})`).join(', ')}`,
    )
  }

  return planRounds(book, pairs, notes)
}

/** The key that makes a match of the book: the season, the competition, the club and side. */
function rowKey(row: Pick<Match, 'clubId' | 'competition' | 'home' | 'season'>): string {
  return `${row.season}|${row.competition}|${row.clubId}|${row.home}`
}

const sameValue = (a: unknown, b: unknown) =>
  a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b

/** The record and goals of a match as `signatureOf` writes them, to compare. */
async function readRecord(db: Pick<OldSiteDatabase, 'select'>, matchId: number): Promise<unknown> {
  const [row] = await db.select().from(matchRecords).where(eq(matchRecords.matchId, matchId))
  const appearances = await db
    .select()
    .from(matchAppearances)
    .where(eq(matchAppearances.matchId, matchId))
    .orderBy(asc(matchAppearances.place), asc(matchAppearances.id))
  const nameOf = new Map(appearances.map((one) => [one.id, one.sourceName]))
  const substitutions = await db
    .select()
    .from(matchSubstitutions)
    .where(eq(matchSubstitutions.matchId, matchId))
    .orderBy(asc(matchSubstitutions.id))
  const cards = await db.select().from(matchCards).where(eq(matchCards.matchId, matchId)).orderBy(asc(matchCards.id))
  const goals = await db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId)).orderBy(asc(matchGoals.id))

  return {
    appearances: appearances.map((one) =>
      one.ours && one.shirtNumber === null && !one.captain
        ? { name: one.sourceName, place: one.place, playerId: one.playerId, starter: one.starter }
        : { other: one.id },
    ),
    cards: cards.map((card) =>
      card.minute === null && card.stoppageMinutes === null
        ? { kind: card.kind, player: nameOf.get(card.appearanceId) }
        : { other: card.id },
    ),
    goals: goals.map((goal) =>
      goal.stoppageMinutes === null && goal.assistAppearanceId === null && !goal.noAssist
        ? {
            minute: goal.minute,
            ours: goal.ours,
            ownGoal: goal.ownGoal,
            penalty: goal.penalty,
            // The person of an opponent is not the book's: an editor can choose him.
            personId: scoredByUs(goal) ? goal.personId : null,
            player: goal.sourceName,
            playerId: goal.playerId,
            scorer: goal.appearanceId === null ? null : (nameOf.get(goal.appearanceId) ?? 'unknown'),
          }
        : { other: goal.id },
    ),
    record:
      row === undefined
        ? null
        : {
            formation: row.formationOurs,
            other: row.formationOpponent !== null || row.opponentComplete || row.savedBy !== null,
            source: row.source,
            status: row.status,
          },
    substitutions: substitutions.map((one) =>
      one.stoppageMinutes === null
        ? { in: nameOf.get(one.appearanceInId), minute: one.minute, out: nameOf.get(one.appearanceOutId) }
        : { other: one.id },
    ),
  }
}

/** The record of the book in the shape `readRecord` gives: the players by their place. */
function signatureOf(wanted: CentenaryBookRecord): unknown {
  return {
    appearances: wanted.appearances
      .toSorted((a, b) => a.place - b.place)
      .map((one) => ({ name: one.name, place: one.place, playerId: one.playerId, starter: one.starter })),
    cards: wanted.cards.map((card) => ({ kind: card.kind, player: card.player })),
    goals: wanted.goals.map((goal) => ({
      minute: goal.minute,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      personId: goal.personId,
      player: goal.player,
      playerId: goal.playerId,
      scorer: goal.scorer,
    })),
    record: { formation: wanted.formation, other: false, source: centenaryBookRecordSource, status: wanted.status },
    substitutions: wanted.substitutions.map((one) => ({ in: one.in, minute: one.minute, out: one.out })),
  }
}

/**
 * Makes the stored record and goals of a match those of the book. When anything differs, the
 * record and the goals are replaced as a whole. Returns whether it wrote.
 */
async function storeRecord(
  db: Pick<OldSiteDatabase, 'delete' | 'insert' | 'select' | 'update'>,
  matchId: number,
  wanted: CentenaryBookRecord,
): Promise<boolean> {
  if (JSON.stringify(await readRecord(db, matchId)) === JSON.stringify(signatureOf(wanted))) {
    return false
  }

  // The players, substitutions and cards go with the record, and the goals lose their links.
  await db.delete(matchRecords).where(eq(matchRecords.matchId, matchId))
  await db.delete(matchGoals).where(eq(matchGoals.matchId, matchId))
  await db.insert(matchRecords).values({
    formationOurs: wanted.formation,
    matchId,
    opponentComplete: false,
    source: centenaryBookRecordSource,
    status: wanted.status,
  })
  await db.insert(matchAppearances).values(
    wanted.appearances.map((one) => ({
      captain: false,
      matchId,
      ours: true,
      place: one.place,
      playerId: one.playerId,
      shirtNumber: null,
      sourceName: one.name,
      starter: one.starter,
    })),
  )

  const idOf = new Map(
    (await db.select().from(matchAppearances).where(eq(matchAppearances.matchId, matchId))).map((row) => [
      row.sourceName,
      row.id,
    ]),
  )
  const id = (name: string) => idOf.get(name) ?? 0

  if (wanted.substitutions.length > 0) {
    await db.insert(matchSubstitutions).values(
      wanted.substitutions.map((one) => ({
        appearanceInId: id(one.in),
        appearanceOutId: id(one.out),
        matchId,
        minute: one.minute,
        ours: true,
        stoppageMinutes: null,
      })),
    )
  }
  if (wanted.cards.length > 0) {
    await db.insert(matchCards).values(
      wanted.cards.map((card) => ({
        appearanceId: id(card.player),
        kind: card.kind,
        matchId,
        minute: null,
        ours: true,
        stoppageMinutes: null,
      })),
    )
  }
  for (const goal of wanted.goals) {
    await db.insert(matchGoals).values({
      appearanceId: goal.scorer === null ? null : id(goal.scorer),
      matchId,
      minute: goal.minute,
      ours: goal.ours,
      ownGoal: goal.ownGoal,
      penalty: goal.penalty,
      personId: goal.personId,
      playerId: goal.playerId,
      sourceName: goal.player,
      stoppageMinutes: null,
    })
  }

  return true
}
