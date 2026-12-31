import type { Competition, Match, MatchEdit, NewMatchStatistics } from '@fansite/db/schema'

import { hasListedScore, listedResultFor } from '@fansite/db/listed-results'
import { dropHalfTimeThatNoLongerFits, lockedFields } from '@fansite/db/match-edits'
import { compareClaim, findMatchByDate } from '@fansite/db/match-lookup'
import { linkMatchToReferee, substituteNote } from '@fansite/db/referees'
import { matchEdits, matches, matchLimits, matchStatistics } from '@fansite/db/schema'
import { keepSourceDifferences, readTakenOverParts } from '@fansite/db/source-differences'
import { isNeutralMatch } from '@fansite/db/stadiums'
import { eq } from 'drizzle-orm'

import type { OldSiteDateCorrection } from './old-site-date-corrections.ts'
import type { OldSiteClub, OldSiteMatch } from './old-site-file.ts'
import type { OldSiteContext, OldSiteDatabase, OldSiteStepReport } from './old-site-step.ts'

import { crossTableKey, crossTableSeasons, crossTableSeasonsOf, readCrossTableScores } from './old-site-cross-tables.ts'
import { cupRoundOf } from './old-site-cup-rounds.ts'
import { oldSiteDateCorrections } from './old-site-date-corrections.ts'
import { correctionFor } from './old-site-result-corrections.ts'
import { amsterdamToUtc } from './read-wikipedia.ts'

/** The source marker of the matches this step writes. */
export const oldSiteSource = 'oude-fansite'

/**
 * The competition of a code of the old database (read from the opponents and the dates, see
 * #875). Code 9 is a friendly: those are not in the files and not in the database.
 */
export const oldSiteCompetitions: Readonly<Record<number, Competition>> = {
  1: 'Eredivisie',
  2: 'KNVB Beker',
  3: 'Champions League',
  4: 'Europacup II',
  5: 'Intertoto Cup',
  6: 'UEFA Cup',
  7: 'Eerste divisie',
  8: 'Play-offs UEFA Cup',
}

/** The competitions with a round for each matchday. They have rounds only with 34 matches. */
const leagues: readonly Competition[] = ['Eredivisie', 'Eerste divisie']

/** The matches of a full season of a league. */
const leagueSeasonLength = 34

/**
 * The remarks of the old editors that are facts a visitor can use, with the text that goes in
 * `matches.note`. Every other remark is a working note ("Datum klopt niet", "naar zondag als
 * Uefa Cup", a rescheduling such as "was 14/9", a link, a `*`) and is not copied: `note` is a
 * public column.
 */
const publicNotes: ReadonlyMap<string, string> = new Map([
  ['28 januari afgelast wegens sneeuw', '28 januari afgelast wegens sneeuw'],
  ['begon later door file', 'Begon later door file'],
  ['Debuut in Eredivisie', 'Debuut in Eredivisie'],
  ['kwartfinale', 'Kwartfinale'],
])

/** A match of the files as the database has it, before the club is known. */
export type DerivedOldSiteMatch = {
  /** The club code of the old database, the part of the match code before the dot. */
  clubCode: string
  /** The old fansite marked the score at half-time as not known (#1617), so it stays empty. */
  halfTimeUnknown?: boolean
  /** Things worth a line in the log; the match is still written, unless it is skipped. */
  lines: string[]
  /** The match as it is in the file. */
  match: OldSiteMatch
  /**
   * The old fansite has nothing of this match (#1622): 0-0 at the end and at half-time, no
   * goals, cards, lineup, referee, spectators or statistics, and no remark on the result. Only
   * with a check against Wikipedia is that a match without a result (`result_unknown`).
   */
  noRecord?: boolean
  /** Why the match can't be used, else undefined. */
  skip?: string
  statistics: null | Omit<NewMatchStatistics, 'matchId'>
  /** What goes in the row, or null when the match is skipped. */
  values: null | OldSiteMatchValues
}

/**
 * A name of a referee without the "X. " that the old fansite wrote for a first name it did not
 * know: "X. Lammers" is "Lammers".
 */
const withoutUnknownInitial = (name: string) => name.trim().replace(/^X\.(\s+|$)/u, '')

/**
 * The fields of a match that this step writes, apart from the club and its name. The link to
 * the thread of the forum is the editors' alone (#2187). The linking sets the referee (#2240),
 * and the step `jubileumboek` the sources from before the book.
 */
export type OldSiteMatchValues = Omit<
  Match,
  'clubId' | 'forumThread' | 'id' | 'opponent' | 'previousSources' | 'refereeId'
>

/** What the old database said about the way a match ended, in `wedstrijd_res.opmerking`. */
type ResultNote =
  | { away: number; home: number; kind: 'extra-score' }
  | { away: number; home: number; kind: 'shootout' }
  | { kind: 'extra' }
  | { kind: 'none' }
  | { kind: 'unknown' }

/**
 * The match of a file as rows of the database. Pure: the round needs the whole list, because it
 * counts the matches of a competition in a season in the order of their date. Returns the
 * matches in that order.
 */
export function deriveOldSiteMatches(oldMatches: readonly OldSiteMatch[]): DerivedOldSiteMatch[] {
  const adjusted = oldMatches.map((match) => adjustToWikipedia(match))
  const sorted = [...adjusted].sort(
    (a, b) => a.read.dateTime.localeCompare(b.read.dateTime) || a.read.code.localeCompare(b.read.code),
  )
  const sizes = new Map<string, number>()
  const numbers = new Map<string, number>()

  for (const { read } of sorted) {
    const group = `${read.season}/${read.competition}`

    sizes.set(group, (sizes.get(group) ?? 0) + 1)
  }

  return sorted.map(({ original, read, round }) => {
    const group = `${read.season}/${read.competition}`
    const number = (numbers.get(group) ?? 0) + 1

    numbers.set(group, number)

    // The match of the file stays as it is, so the other steps find it by its own code.
    return { ...deriveOne(read, number, sizes.get(group) ?? 0, round), match: original }
  })
}

/** `9091` is `1990/91`, `0001` is `2000/01`. */
export function oldSiteSeason(code: string): string {
  const start = Number(code.slice(0, 2))

  return `${start >= 90 ? 1900 + start : 2000 + start}/${code.slice(2)}`
}

/** Reads the remark of a result: `n.v.`, `X-Y n.v.`, `X-Y n.s.`, `*` or nothing. */
export function readResultNote(note: null | string): ResultNote {
  const text = (note ?? '').trim()

  if (text === '' || text === '*') {
    return { kind: 'none' }
  }
  if (text === 'n.v.') {
    return { kind: 'extra' }
  }

  const score = /^(\d+)-(\d+) (n\.v\.|n\.s\.)$/.exec(text)

  if (score === null) {
    return { kind: 'unknown' }
  }

  return { away: Number(score[2]), home: Number(score[1]), kind: score[3] === 'n.v.' ? 'extra-score' : 'shootout' }
}

/**
 * The match of a file as it is read: the name of its round and, where Wikipedia has the side
 * or the score differently, those (#1866). The cup matches of 1990/91 to 2006/07 have a line
 * in `oldSiteCupRounds`. `original` is the match of the file, and `read` the one the step
 * derives its row from.
 */
function adjustToWikipedia(original: OldSiteMatch): { original: OldSiteMatch; read: OldSiteMatch; round?: string } {
  const [clubCode = '', side = ''] = original.code.split('.')
  const competition = oldSiteCompetitions[original.competition]
  const home = side.endsWith('thuis') ? true : side.endsWith('uit') ? false : undefined
  const [date = ''] = original.dateTime.split(' ')
  const season = oldSiteSeason(original.season)
  let read = original
  let round: string | undefined

  if (competition === undefined || home === undefined) {
    return { original, read }
  }

  if (competition === 'KNVB Beker') {
    const line = cupRoundOf({ clubCode, date, home, season })

    round = line?.round
    if (line?.correction !== undefined) {
      const { result } = original

      read = {
        ...read,
        code: `${clubCode}.beker${line.correction.home ? 'thuis' : 'uit'}`,
        result: line.correction.swapResult
          ? {
              ...result,
              awayFullTime: result.homeFullTime,
              awayHalfTime: result.homeHalfTime,
              homeFullTime: result.awayFullTime,
              homeHalfTime: result.awayHalfTime,
            }
          : result,
      }
    }
  }

  return { original, read, ...(round === undefined ? {} : { round }) }
}

/** Asks for the cross tables of the seasons that have a match with nothing recorded. */
async function askWikipedia(
  db: Pick<OldSiteDatabase, 'select'>,
  candidates: readonly DerivedOldSiteMatch[],
  crossTables: OldSiteContext['crossTables'],
) {
  const seasons = crossTableSeasonsOf({ matches: candidates.map((one) => one.match) })

  return crossTables === undefined || seasons.length === 0
    ? undefined
    : readCrossTableScores(db, await crossTables(seasons))
}

function deriveOne(match: OldSiteMatch, number: number, groupSize: number, round?: string): DerivedOldSiteMatch {
  const [clubCode = '', side = ''] = match.code.split('.')
  const lines: string[] = []
  const label = `${oldSiteSeason(match.season)} ${match.code}`
  const competition = oldSiteCompetitions[match.competition]
  const home = side.endsWith('thuis') ? true : side.endsWith('uit') ? false : undefined
  const league = competition !== undefined && leagues.includes(competition) && groupSize === leagueSeasonLength
  const [date = '', time = ''] = match.dateTime.split(' ')
  const unknownTime = time === '00:00:00'
  const [year = 0, month = 0, day = 0] = date.split('-').map(Number)
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  const empty = {
    clubCode,
    lines,
    match,
    statistics: null,
  }

  if (competition === undefined || home === undefined) {
    return {
      ...empty,
      skip:
        competition === undefined
          ? `skipped ${label}: competition code ${match.competition} is not known`
          : `skipped ${label}: ${match.code} does not say whether sc Heerenveen played at home`,
      values: null,
    }
  }

  const { result } = match
  const ours = (homeValue: number, awayValue: number) => (home ? homeValue : awayValue)
  const theirs = (homeValue: number, awayValue: number) => (home ? awayValue : homeValue)
  let goalsFor = ours(result.homeFullTime, result.awayFullTime)
  let goalsAgainst = theirs(result.homeFullTime, result.awayFullTime)
  let extraTime = false
  let afterNinety: null | { against: number; for: number } = null
  let penalties: null | { against: number; for: number } = null
  const ending = readResultNote(result.note)
  const canHaveExtraTime = !leagues.includes(competition)

  if (ending.kind === 'unknown') {
    lines.push(`${label}: the remark of the result '${result.note}' is not understood, so it is left out`)
  } else if (ending.kind !== 'none' && !canHaveExtraTime) {
    lines.push(`${label}: the remark of the result '${result.note}' is left out, a league match has no extra time`)
  } else if (ending.kind === 'extra') {
    extraTime = true
    afterNinety = ninetyMinutes(match, goalsFor, goalsAgainst)
  } else if (ending.kind === 'extra-score') {
    const finalFor = ours(ending.home, ending.away)
    const finalAgainst = theirs(ending.home, ending.away)

    if (finalFor < goalsFor || finalAgainst < goalsAgainst) {
      lines.push(`${label}: the score '${result.note}' is lower than the score after 90 minutes, so it is left out`)
    } else {
      extraTime = true
      afterNinety = { against: goalsAgainst, for: goalsFor }
      goalsFor = finalFor
      goalsAgainst = finalAgainst
    }
  } else if (ending.kind === 'shootout') {
    if (goalsFor === goalsAgainst) {
      extraTime = true
      penalties = { against: theirs(ending.home, ending.away), for: ours(ending.home, ending.away) }
    } else {
      lines.push(`${label}: the shoot-out '${result.note}' is left out, the score was not level`)
    }
  }

  // The score at half-time (#1445) is the one of the regular playing time, so it can't exceed
  // the score after 90 minutes, or the final score when there was no extra time.
  let halfTime: null | { against: number; for: number } = {
    against: theirs(result.homeHalfTime, result.awayHalfTime),
    for: ours(result.homeHalfTime, result.awayHalfTime),
  }
  const regularFor = afterNinety?.for ?? goalsFor
  const regularAgainst = afterNinety?.against ?? goalsAgainst

  // The old fansite stored 0-0 where it did not know the score at half-time, and marked those
  // matches of 1990/91 with a `*` (#1617). A goalless result leaves no other score possible.
  const halfTimeUnknown =
    match.season === '9091' && (result.note ?? '').trim() === '*' && (goalsFor > 0 || goalsAgainst > 0)

  if (halfTimeUnknown) {
    halfTime = null
  } else if (halfTime.for > regularFor || halfTime.against > regularAgainst) {
    lines.push(
      `${label}: the score at half-time ${halfTime.for}-${halfTime.against} is higher than the score of the regular playing time ${regularFor}-${regularAgainst}, so it is left out`,
    )
    halfTime = null
  }

  const stats = match.statistics
  const hasStatistics = Object.values(stats).some((value) => value > 0)
  const refereeName = withoutUnknownInitial(match.referee ?? '')
  let referee = refereeName === '' ? null : refereeName
  let attendance = match.attendance === null || match.attendance === 0 ? null : match.attendance

  if (referee !== null && referee.length > matchLimits.referee) {
    lines.push(`${label}: the referee is longer than ${matchLimits.referee} characters, so it is left out`)
    referee = null
  }
  if (attendance !== null && attendance > matchLimits.attendance) {
    lines.push(`${label}: ${attendance} spectators is more than ${matchLimits.attendance}, so it is left out`)
    attendance = null
  }

  const noRecord =
    result.homeFullTime === 0 &&
    result.awayFullTime === 0 &&
    result.homeHalfTime === 0 &&
    result.awayHalfTime === 0 &&
    match.events.length === 0 &&
    match.lineup.length === 0 &&
    (match.referee ?? '').trim() === '' &&
    (match.attendance ?? 0) === 0 &&
    !hasStatistics &&
    ending.kind === 'none'
  const roundName = round ?? (league ? `Speelronde ${number}` : `Wedstrijd ${number}`)

  return {
    ...empty,
    halfTimeUnknown,
    noRecord,
    statistics: hasStatistics
      ? {
          cornersAgainst: theirs(stats.homeCorners, stats.awayCorners),
          cornersFor: ours(stats.homeCorners, stats.awayCorners),
          foulsAgainst: theirs(stats.homeFouls, stats.awayFouls),
          foulsFor: ours(stats.homeFouls, stats.awayFouls),
          offsidesAgainst: theirs(stats.homeOffside, stats.awayOffside),
          offsidesFor: ours(stats.homeOffside, stats.awayOffside),
          source: 'Oude fansite' as const,
        }
      : null,
    values: {
      afterNinetyAgainst: afterNinety?.against ?? null,
      afterNinetyFor: afterNinety?.for ?? null,
      attendance,
      competition,
      dataSource: oldSiteSource,
      dateText: null,
      extraTime,
      goalsAgainst,
      goalsFor,
      halfTimeAgainst: halfTime?.against ?? null,
      halfTimeFor: halfTime?.for ?? null,
      halfTimeSource: halfTime === null ? null : 'oude-fansite',
      home,
      kickoffAt: unknownTime ? null : amsterdamToUtc({ day, month, year }, { hours, minutes }),
      matchDate: date,
      neutral: isNeutralMatch({ competition, round: roundName }),
      // The sentence of a substitute in the referee comes here too, or a later run would
      // empty the note that the linking wrote (#2240).
      note: (match.note === null ? undefined : publicNotes.get(match.note.trim())) ?? substituteNote(referee),
      penaltiesAgainst: penalties?.against ?? null,
      penaltiesFor: penalties?.for ?? null,
      referee,
      resultSetAt: null,
      round: roundName,
      season: oldSiteSeason(match.season),
      sourceLine: null,
      stadium: null,
      stadiumId: null,
      status: 'played',
    },
  }
}

/** Whether a score at half-time fits the result a row will have (see `matches_half_time_*`). */
function fitsResult(
  claim: Pick<Match, 'halfTimeAgainst' | 'halfTimeFor'>,
  row: Pick<Match, 'afterNinetyAgainst' | 'afterNinetyFor' | 'goalsAgainst' | 'goalsFor' | 'status'>,
) {
  return Object.keys(dropHalfTimeThatNoLongerFits(claim, row)).length === 0
}

/** Whether a match of a league has a cross table on Wikipedia to check a 0-0 against (#976). */
function inCrossTables(values: Pick<OldSiteMatchValues, 'competition' | 'season'>): boolean {
  return (
    leagues.includes(values.competition) &&
    values.season >= crossTableSeasons.first &&
    values.season <= crossTableSeasons.last
  )
}

/**
 * Whether a stored match of the old fansite has the result of the correction list (#1637): the
 * cross table has another score for it, so `isFilledFromWikipedia` does not know it, but it is
 * the result of the programme of the season and must stay.
 */
function isCorrectedResult(row: Match | undefined, opponent: string): boolean {
  const correction = row === undefined ? undefined : correctionFor(row, opponent)

  return (
    row !== undefined &&
    correction !== undefined &&
    row.dataSource === oldSiteSource &&
    row.status === 'played' &&
    row.goalsFor === correction.to.for &&
    row.goalsAgainst === correction.to.against
  )
}

/** Whether a stored match of the old fansite has the result Wikipedia filled in (#1621). */
function isFilledFromWikipedia(row: Match | undefined, score: { against: number; for: number }): boolean {
  return (
    row !== undefined &&
    row.dataSource === oldSiteSource &&
    row.status === 'played' &&
    row.goalsFor === score.for &&
    row.goalsAgainst === score.against
  )
}

/** Whether a stored match of the old fansite has the result of the list of results (#2725). */
function isListedResult(row: Match | undefined): boolean {
  const line = row === undefined ? undefined : listedResultFor(row)

  return (
    row !== undefined &&
    line !== undefined &&
    row.dataSource === oldSiteSource &&
    row.status === 'played' &&
    hasListedScore(row, line)
  )
}

/**
 * The score after 90 minutes when the goals of the match prove it: the list has as many goals
 * for each side as the final score, each with a minute, and none is an own goal (the file does
 * not say for whom those count). Else undefined, and the score after 90 minutes stays empty.
 */
function ninetyMinutes(
  match: OldSiteMatch,
  goalsFor: number,
  goalsAgainst: number,
): null | { against: number; for: number } {
  const goals = match.events.filter((event) => event.event === 1)
  const ours = goals.filter((goal) => goal.playerCode !== null)
  const theirs = goals.filter((goal) => goal.playerCode === null)

  if (
    goals.some((goal) => goal.minute === 0 || goal.kind === 'eigen doelpunt') ||
    ours.length !== goalsFor ||
    theirs.length !== goalsAgainst
  ) {
    return null
  }

  return {
    against: theirs.filter((goal) => goal.minute <= 90).length,
    for: ours.filter((goal) => goal.minute <= 90).length,
  }
}

/** The row of a match nothing is known of: no score, no half-time, no spectators (#1622). */
function withoutResult<Values extends OldSiteMatchValues>(values: Values): Values {
  return {
    ...values,
    afterNinetyAgainst: null,
    afterNinetyFor: null,
    attendance: null,
    extraTime: false,
    goalsAgainst: null,
    goalsFor: null,
    halfTimeAgainst: null,
    halfTimeFor: null,
    halfTimeSource: null,
    penaltiesAgainst: null,
    penaltiesFor: null,
    status: 'result_unknown',
  }
}

/** The key that makes a match unique in `matches`. */
export const matchKey = (match: Pick<Match, 'competition' | 'round' | 'season'>) =>
  `${match.season}|${match.competition}|${match.round}`

/** What the step knows of a match in the database. */
type StoredMatch = Match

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
const factFields = ['attendance', 'neutral', 'note', 'referee'] as const
const otherFields = ['clubId', 'home', 'opponent', 'round'] as const

const sameValue = (a: unknown, b: unknown) =>
  a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b

/** How a stored row was paired with a match of the files. */
type Pairing = { how: 'correction' | 'date' | 'round'; row: StoredMatch }

/** The text of a stored round that has moved out of the way while the others take its place. */
const parkedRound = (id: number) => `Verplaatst ${id}`

/**
 * The step `matches`: makes a row in `matches` for every match in the files, and a row in
 * `match_statistics` where there are numbers. It finds a match first by club and date
 * (`findMatchByDate`): one from another source only gets its empty fields filled, and a field
 * that differs is a line in the log. Its own rows it finds by club and date, then through the
 * list of date corrections, and only then by the round (#1631), so a changed date moves rounds
 * without moving records. Else it touches only rows with the source
 * `oude-fansite`, leaves the parts the editors filled in as they are (`match_edits`) and
 * never removes a row. Needs the clubs of the step before it (`clubIds`, by club code).
 */
export async function importOldSiteMatches(
  db: Pick<OldSiteDatabase, 'delete' | 'insert' | 'select' | 'update'>,
  oldMatches: readonly OldSiteMatch[],
  oldClubs: readonly OldSiteClub[],
  clubIds: ReadonlyMap<string, number>,
  now = new Date(),
  crossTables?: OldSiteContext['crossTables'],
  corrections: readonly OldSiteDateCorrection[] = oldSiteDateCorrections,
): Promise<OldSiteStepReport> {
  const report: OldSiteStepReport = { changed: 0, created: 0, lines: [], skipped: 0, unchanged: 0 }
  const names = new Map(oldClubs.map((club) => [club.code, club.name]))
  const stored = new Map<string, StoredMatch>()
  const edits = new Map<number, MatchEdit>()
  const statistics = new Map<number, typeof matchStatistics.$inferSelect>()

  for (const row of await db.select().from(matches)) {
    stored.set(matchKey(row), row)
  }
  for (const row of await db.select().from(matchEdits)) {
    edits.set(row.matchId, row)
  }
  for (const row of await db.select().from(matchStatistics)) {
    statistics.set(row.matchId, row)
  }

  // The parts the editors took over from another source (#974) stay as they decided.
  const takenOver = await readTakenOverParts(
    db,
    [...stored.values()].filter((row) => row.dataSource === oldSiteSource).map((row) => row.id),
  )

  const derived = deriveOldSiteMatches(oldMatches)
  const claimed = new Set<number>()
  const { blocked, pairs } = pairStoredMatches(derived, [...stored.values()], clubIds, report.lines, corrections)
  const pairedBy = { correction: 0, date: 0, round: 0 }
  let roundsChanged = 0

  // The rounds of the rows that move are taken away first, so that no row has to wait for the
  // round of another (`matches_season_competition_round_unique`). A run that stops here pairs
  // the same rows by their date the next time.
  for (const [one, { how, row }] of pairs) {
    if (how !== 'round' && one.values !== null && row.round !== one.values.round) {
      await db
        .update(matches)
        .set({ round: parkedRound(row.id) })
        .where(eq(matches.id, row.id))
    }
  }
  let remarks = 0
  let clearedHalfTimes = 0
  const withoutResultBySeason = new Map<string, number>()
  const goallessBySeason = new Map<string, number>()
  const unchecked: string[] = []

  // A match with nothing recorded is a goalless 0-0 only when Wikipedia says so. The league
  // tables are asked for, once, and only for the seasons that have such a match (#1622).
  const wikipedia = await askWikipedia(
    db,
    derived.filter((one) => one.noRecord === true && one.values !== null && inCrossTables(one.values)),
    crossTables,
  )

  for (const one of derived) {
    const { match } = one
    const label = `${oldSiteSeason(match.season)} ${match.code}`

    if (match.note !== null && match.note.trim() !== '' && one.values?.note === null) {
      remarks += 1
    }
    if (one.skip !== undefined || one.values === null) {
      report.skipped += 1
      report.lines.push(one.skip ?? `skipped ${label}`)
      continue
    }

    if (blocked.has(one)) {
      report.skipped += 1
      report.lines.push(`skipped ${label}: its round is held by a match that does not move`)
      continue
    }

    const clubId = clubIds.get(one.clubCode)
    const opponent = names.get(one.clubCode)

    if (clubId === undefined || opponent === undefined || opponent.length > matchLimits.opponent) {
      report.skipped += 1
      report.lines.push(`skipped ${label}: its club '${one.clubCode}' is not in the database`)
      continue
    }

    let values: OldSiteMatchValues & { clubId: number; opponent: string } = { ...one.values, clubId, opponent }

    if (one.noRecord === true) {
      const checked = inCrossTables(values)
      const readable = wikipedia?.readable.has(`${values.season}|${values.competition}`) === true
      const score = checked ? wikipedia?.scores.get(crossTableKey(values)) : undefined

      if (checked && !readable) {
        // Without the table nothing is certain: a real 0-0 must not go, so the row stays.
        unchecked.push(label)
      } else if (score?.for === 0 && score.against === 0) {
        goallessBySeason.set(values.season, (goallessBySeason.get(values.season) ?? 0) + 1)
      } else if (
        (score !== undefined && isFilledFromWikipedia(pairs.get(one)?.row, score)) ||
        isCorrectedResult(pairs.get(one)?.row, opponent) ||
        isListedResult(pairs.get(one)?.row)
      ) {
        // The result is Wikipedia's (#1621), the corrected one (#1637) or one of the list of
        // results (#2725): the old fansite has nothing, so it is not emptied.
        const own = pairs.get(one)

        if (own !== undefined) {
          claimed.add(own.row.id)
          pairedBy[own.how] += 1
          // The date follows the file within the round too (#1639); an edited kick-off stays.
          const keepsKickoff =
            edits.get(own.row.id)?.kickoffEdited === true || takenOver.get(own.row.id)?.has('kickoff') === true
          const change: Partial<Match> = {}

          if (own.row.round !== values.round) {
            roundsChanged += 1
            change.round = values.round
            // The mark follows the round, unless the editors hold the facts.
            if (
              own.row.neutral !== values.neutral &&
              edits.get(own.row.id)?.factsEdited !== true &&
              takenOver.get(own.row.id)?.has('facts') !== true
            ) {
              change.neutral = values.neutral
            }
          }
          if (!keepsKickoff) {
            for (const field of kickoffFields) {
              if (!sameValue(own.row[field], values[field])) {
                Object.assign(change, { [field]: values[field] })
              }
            }
          }
          if (change.matchDate !== undefined) {
            report.lines.push(`${label}: the date changes from ${own.row.matchDate} to ${values.matchDate}`)
          }
          if (Object.keys(change).length > 0) {
            await db.update(matches).set(change).where(eq(matches.id, own.row.id))
            report.changed += 1
            continue
          }
        }
        report.unchanged += 1
        continue
      } else {
        values = withoutResult(values)
        withoutResultBySeason.set(values.season, (withoutResultBySeason.get(values.season) ?? 0) + 1)
      }
    }

    const paired = pairs.get(one)
    const before = paired?.row
    const key = matchKey(values)

    if (paired !== undefined) {
      claimed.add(paired.row.id)
      pairedBy[paired.how] += 1
    }
    report.lines.push(...one.lines)

    if (before === undefined) {
      // The same match may be there already from another source under another round.
      const lookup = await findMatchByDate(db, {
        clubId,
        competition: values.competition,
        date: values.matchDate,
        season: values.season,
      })

      if (lookup.kind === 'ambiguous' && lookup.matches.some((row) => row.dataSource !== oldSiteSource)) {
        report.lines.push(
          `${label}: ${lookup.matches.length} matches against the same club within a day, so it is not matched to one of them`,
        )
      }
      if (lookup.kind === 'found' && lookup.match.dataSource !== oldSiteSource) {
        // The old fansite has nothing of this match, so there is nothing to compare or fill.
        if (values.status === 'result_unknown') {
          report.unchanged += 1
          continue
        }

        const compared = compareClaim(lookup.match, values, lockedFields(edits.get(lookup.match.id)))

        // A difference waits for the editors as a change, once (#974). The match keeps the
        // value of its own source until they decide.
        // A match the editors added is theirs: it is compared and never filled.
        const fill: Partial<Match> = lookup.match.dataSource === 'redactie' ? {} : { ...compared.fill }

        // The score at half-time only fills an empty place: what the editors filled in, or
        // another source gave, wins, and a difference is not a change for the editors.
        if (
          lookup.match.dataSource !== 'redactie' &&
          lookup.match.halfTimeFor === null &&
          values.halfTimeFor !== null &&
          values.halfTimeAgainst !== null
        ) {
          if (fitsResult(values, { ...lookup.match, ...fill })) {
            fill.halfTimeAgainst = values.halfTimeAgainst
            fill.halfTimeFor = values.halfTimeFor
            fill.halfTimeSource = 'oude-fansite'
          } else {
            report.lines.push(
              `${label}: the score at half-time is higher than the result that match ${lookup.match.id} keeps, so it is left out`,
            )
          }
        }

        const kept = await keepSourceDifferences(
          db,
          lookup.match,
          values,
          { differences: compared.differences, fill },
          oldSiteSource,
          now,
        )

        report.lines.push(
          ...kept.map(
            (part) =>
              `${label}: the ${part} differs from match ${lookup.match.id} of ${lookup.match.dataSource}, kept as a change that waits for the editors`,
          ),
        )

        if (Object.keys(fill).length > 0) {
          await db.update(matches).set(fill).where(eq(matches.id, lookup.match.id))
          await linkMatchToReferee(db, lookup.match.id, lookup.match)
          report.changed += 1
        } else {
          report.unchanged += 1
        }

        continue
      }

      const [{ insertId }] = await db.insert(matches).values(values)

      await linkMatchToReferee(db, insertId)

      if (one.statistics !== null) {
        await db.insert(matchStatistics).values({ ...one.statistics, matchId: insertId })
      }
      report.created += 1
      continue
    }
    if (before.dataSource !== oldSiteSource) {
      report.skipped += 1
      report.lines.push(`skipped ${label}: there is a match from ${before.dataSource} under the same key (${key})`)
      continue
    }

    const edit = edits.get(before.id)
    const held = takenOver.get(before.id)
    const fields = [
      ...(edit?.kickoffEdited === true || held?.has('kickoff') === true ? [] : kickoffFields),
      ...(edit?.resultEdited === true || held?.has('result') === true ? [] : resultFields),
      ...(edit?.factsEdited === true || held?.has('facts') === true ? [] : factFields),
      // Who played at home goes with the result.
      ...(held?.has('result') === true ? otherFields.filter((field) => field !== 'home') : otherFields),
    ] as const
    const change: Partial<Match> = {}

    for (const field of fields) {
      if (!sameValue(before[field], values[field])) {
        Object.assign(change, { [field]: values[field] })
      }
    }
    if (change.round !== undefined) {
      roundsChanged += 1
    }
    if (change.matchDate !== undefined) {
      report.lines.push(`${label}: the date changes from ${before.matchDate} to ${values.matchDate}`)
    }

    // The score at half-time only fills an empty place: the editors may have filled it in.
    if (before.halfTimeFor === null && values.halfTimeFor !== null) {
      // The result of this row may stay as it is (the editors took it over), so it is the
      // result that stays that the score at half-time has to fit.
      if (fitsResult(values, { ...before, ...change })) {
        Object.assign(change, {
          halfTimeAgainst: values.halfTimeAgainst,
          halfTimeFor: values.halfTimeFor,
          halfTimeSource: 'oude-fansite',
        })
      } else {
        report.lines.push(`${label}: the score at half-time is higher than the result of the row, so it is left out`)
      }
    }

    // A score at half-time that the old fansite never knew is emptied again, but only when the
    // file itself was its source: what the editors filled in stays (#1617). The same goes for
    // the half-time of a match without a result (#1622), which must go with the score.
    // Spectators or a score at half-time that the editors filled in are a record: such a row is
    // not emptied.
    const keptByEditors =
      (change.attendance === undefined ? before.attendance : change.attendance) !== null ||
      (before.halfTimeFor !== null && before.halfTimeSource !== 'oude-fansite')

    if (change.status === 'result_unknown' && keptByEditors) {
      for (const field of resultFields) {
        delete change[field]
      }
      report.lines.push(`${label}: has spectators or a score at half-time from the editors, so it is not emptied`)
    }

    const halfTimeFromFile = before.halfTimeSource === 'oude-fansite' && before.halfTimeFor !== null

    if (halfTimeFromFile && (one.halfTimeUnknown === true || change.status === 'result_unknown')) {
      Object.assign(change, { halfTimeAgainst: null, halfTimeFor: null, halfTimeSource: null })
      clearedHalfTimes += 1
    }

    const oldStatistics = statistics.get(before.id)
    // A row of another source (TheStatsAPI, #2344) stays as it is.
    const statisticsDiffer =
      one.statistics !== null &&
      oldStatistics?.source !== 'TheStatsAPI' &&
      (oldStatistics === undefined ||
        (Object.keys(one.statistics) as (keyof typeof one.statistics)[]).some(
          (field) => oldStatistics[field] !== one.statistics?.[field],
        ))

    if (Object.keys(change).length === 0 && !statisticsDiffer) {
      report.unchanged += 1
      continue
    }
    if (Object.keys(change).length > 0) {
      await db.update(matches).set(change).where(eq(matches.id, before.id))
      await linkMatchToReferee(db, before.id, before)
    }
    if (statisticsDiffer && one.statistics !== null) {
      await db
        .insert(matchStatistics)
        .values({ ...one.statistics, matchId: before.id })
        .onDuplicateKeyUpdate({ set: one.statistics })
    }
    report.changed += 1
    report.lines.push(
      `${label}: ${[...Object.keys(change), ...(statisticsDiffer ? ['statistics'] : [])].join(', ')} updated`,
    )
  }

  for (const row of stored.values()) {
    if (row.dataSource === oldSiteSource && !claimed.has(row.id)) {
      report.lines.push(`${row.season} ${row.round} (${row.competition}) is no longer in the files, left as it is`)
    }
  }
  if (pairedBy.correction + pairedBy.date + pairedBy.round > 0) {
    report.lines.push(
      `${pairedBy.date} matches paired by date, ${pairedBy.correction} by the list of date corrections, ${pairedBy.round} by round; ${roundsChanged} rounds changed`,
    )
  }
  if (clearedHalfTimes > 0) {
    report.lines.push(`${clearedHalfTimes} scores at half-time are emptied: the old fansite did not know them`)
  }
  for (const season of [...new Set([...withoutResultBySeason.keys(), ...goallessBySeason.keys()])].toSorted()) {
    report.lines.push(
      `${season}: ${withoutResultBySeason.get(season) ?? 0} matches without a result (result_unknown), ${goallessBySeason.get(season) ?? 0} goalless matches kept because Wikipedia confirms the 0-0`,
    )
  }
  if (unchecked.length > 0) {
    report.lines.push(
      `${unchecked.length} matches with nothing recorded are left as they are, because Wikipedia could not be read for them: ${unchecked.join(', ')}`,
    )
  }
  if (remarks > 0) {
    report.lines.push(`${remarks} remarks of the old editors are not copied to the note: they are working notes`)
  }

  return report
}

/**
 * Pairs the matches of the files with the rows of the old fansite in the database (#1631). The
 * round is derived from the date, so a date that changes renumbers rounds: a row is found first
 * by season, competition, club, home or away and date, then through the list of date
 * corrections, and only then by the round. A row pairs with one match only: when the files have
 * two matches on one day against the same club, or the database has two rows, they fall back
 * on the round.
 */
function pairStoredMatches(
  derived: readonly DerivedOldSiteMatch[],
  stored: readonly StoredMatch[],
  clubIds: ReadonlyMap<string, number>,
  lines: string[],
  corrections: readonly OldSiteDateCorrection[],
): { blocked: Set<DerivedOldSiteMatch>; pairs: Map<DerivedOldSiteMatch, Pairing> } {
  const pairs = new Map<DerivedOldSiteMatch, Pairing>()
  const claimed = new Set<number>()
  const own = stored.filter((row) => row.dataSource === oldSiteSource)
  const identity = (
    values: { competition: string; home: boolean; matchDate: string; season: string },
    clubId?: number,
  ) => `${values.season}|${values.competition}|${clubId}|${values.home}|${values.matchDate}`
  const inFile = new Map<string, number>()
  const inDatabase = new Map<string, StoredMatch[]>()

  for (const one of derived) {
    const clubId = clubIds.get(one.clubCode)

    if (one.values !== null && clubId !== undefined) {
      const key = identity(one.values, clubId)

      inFile.set(key, (inFile.get(key) ?? 0) + 1)
    }
  }
  for (const row of own) {
    const key = identity(row, row.clubId)

    inDatabase.set(key, [...(inDatabase.get(key) ?? []), row])
  }

  const pair = (one: DerivedOldSiteMatch, row: StoredMatch, how: Pairing['how']) => {
    pairs.set(one, { how, row })
    claimed.add(row.id)
  }

  for (const one of derived) {
    const clubId = clubIds.get(one.clubCode)

    if (one.values === null || clubId === undefined) {
      continue
    }

    const key = identity(one.values, clubId)
    const found = inDatabase.get(key) ?? []

    if (inFile.get(key) === 1 && found.length === 1 && found[0] !== undefined) {
      pair(one, found[0], 'date')
    }
  }

  for (const correction of corrections) {
    const one = derived.find(
      (candidate) =>
        candidate.clubCode === correction.clubCode &&
        candidate.values?.competition === correction.competition &&
        candidate.values.home === correction.home &&
        candidate.values.matchDate === correction.to &&
        candidate.values.season === correction.season,
    )
    const clubId = clubIds.get(correction.clubCode)

    if (one?.values === undefined || one.values === null || clubId === undefined || pairs.has(one)) {
      continue
    }

    const found = inDatabase.get(identity({ ...correction, matchDate: correction.from }, clubId)) ?? []
    const row = found.length === 1 ? found[0] : undefined

    if (row !== undefined && !claimed.has(row.id)) {
      pair(one, row, 'correction')
    } else if (own.some((candidate) => candidate.season === correction.season)) {
      lines.push(
        `error: the date correction of ${correction.season} ${correction.clubCode} (${correction.from} to ${correction.to}) finds ${found.length} stored matches, so it is left out`,
      )
    }
  }

  const byRound = new Map(stored.map((row) => [matchKey(row), row]))

  for (const one of derived) {
    const row = one.values === null ? undefined : byRound.get(matchKey(one.values))

    if (row !== undefined && !pairs.has(one) && !claimed.has(row.id)) {
      pair(one, row, 'round')
    }
  }

  // A row can only take a round that no row outside the moving pairs holds. A match that can't
  // is left alone and said so, instead of failing on the unique key: the others may be blocked
  // by it in turn, so this goes on until nothing changes.
  const blocked = new Set<DerivedOldSiteMatch>()
  let again = true

  while (again) {
    again = false

    const moving = new Set(
      [...pairs.entries()]
        .filter(([one, { how, row }]) => how !== 'round' && row.round !== one.values?.round)
        .map(([, { row }]) => row.id),
    )

    for (const one of derived) {
      const key = one.values === null ? undefined : matchKey(one.values)
      const holder = key === undefined ? undefined : byRound.get(key)
      const own = pairs.get(one)

      if (
        key === undefined ||
        blocked.has(one) ||
        holder === undefined ||
        holder.id === own?.row.id ||
        moving.has(holder.id)
      ) {
        continue
      }
      // The holder stays: a row of another source, or one that no match of the files takes
      // takes over.
      blocked.add(one)
      if (own !== undefined) {
        pairs.delete(one)
        claimed.delete(own.row.id)
        again = true
      }
      lines.push(
        `error: ${key} is held by match ${holder.id} of ${holder.dataSource} and does not move, so the match is left alone`,
      )
    }
  }

  return { blocked, pairs }
}
