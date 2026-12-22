import type { Database } from '@fansite/db/client'

import { matches, matchPredictionCounts, predictions, supporters } from '@fansite/db/schema'
import { homeFirst } from '@fansite/design-system/score'
import { and, eq } from 'drizzle-orm'

import { cacheForKey } from '#src/cache'
import { getDatabase } from '#src/database'

import { countsInPrognose, crowdMinimum } from './prediction-results'

// What supporters predicted for one match, as figures for a group and never for a person
// (issue 1453): the card Foarsizzing on the page of a match. The distribution comes only from
// the kick-off, so before it the reading holds the count and nothing else, and what was
// predicted is not in the memory of the server either.

/** Under this number of predictions of a score the card puts it under "anders". */
export const scoreMinimum = 3

/** The score of a prediction, home first, as it is shown: `2–1`. */
export type CrowdScore = { count: number; label: string }

/** The figures of one match for the card, from what the supporters predicted. */
export type MatchCrowd = {
  /** After the match: what the card says about the result. */
  after?: {
    /** The average full-time score, home first, such as `1,9–0,8`. */
    average: string
    /** How many had the full-time score exactly right. */
    exact: number
    /** How many had the outcome right. */
    outcome: number
  }
  /** How many supporters predicted. Blocked accounts are not counted. */
  count: number
  /** From the kick-off, and only with `crowdMinimum` predictions or more. */
  spread?: {
    /** The outcome and the score that were played, once the match is over. */
    actual?: { outcome: 'draw' | 'loss' | 'win'; score: string }
    draws: number
    losses: number
    /** The scores that were predicted less often, together, without the played score. */
    other: number
    /**
     * The scores predicted `scoreMinimum` times or more, the most predicted first. Once the
     * match is over, the score that was played is always one of them: when it was predicted
     * less often, it comes last, with its count (also 0) taken out of `other` (issue 1946).
     */
    scores: CrowdScore[]
    wins: number
  }
}

const oneMinute = 60 * 1000

const scoreText = (home: number, away: number) => `${home}–${away}`

/**
 * The predictions that count for the figures of a match, by the rule of the game
 * (`countsInPrognose` in prediction-results.ts): a blocked account is left out and a closed
 * account counts as an anonymous number. The rankings and the figures of "Zo deed iedereen het"
 * use the same rule.
 */
export async function countedPredictions(db: Database, matchId: number) {
  const rows = await db
    .select({
      disabledAt: supporters.disabledAt,
      fullTimeAway: predictions.fullTimeAway,
      fullTimeHome: predictions.fullTimeHome,
      known: supporters.id,
    })
    .from(predictions)
    .leftJoin(supporters, eq(supporters.id, predictions.supporterId))
    .where(eq(predictions.matchId, matchId))

  return rows.filter((row) => countsInPrognose(row.known === null ? null : { disabledAt: row.disabledAt }))
}

const sign = (home: number, away: number) => Math.sign(home - away)

/** The columns of a match that say whether and how it was played. */
const resultColumns = {
  afterNinetyAgainst: matches.afterNinetyAgainst,
  afterNinetyFor: matches.afterNinetyFor,
  goalsAgainst: matches.goalsAgainst,
  goalsFor: matches.goalsFor,
  home: matches.home,
  status: matches.status,
}

type ResultColumns = Pick<typeof matches.$inferSelect, keyof typeof resultColumns>

/**
 * The full-time score of a match, home first, once it is played: the score after 90 minutes
 * plus added time, as in the game (see `resultOf` in prediction-results.ts), else the goals.
 */
function playedScore(match: ResultColumns) {
  const goalsFor = match.afterNinetyFor ?? match.goalsFor
  const goalsAgainst = match.afterNinetyAgainst ?? match.goalsAgainst

  if (match.status !== 'played' || goalsFor === null || goalsAgainst === null) {
    return undefined
  }

  const [home, away] = homeFirst(match.home, goalsFor, goalsAgainst)

  return { away, home }
}

const outcomes = ['loss', 'draw', 'win'] as const

/** The outcome for sc Heerenveen and the score as it is written, of a played score. */
const actualOf = (result: { away: number; home: number }, home: boolean) => ({
  outcome: outcomes[(home ? sign(result.home, result.away) : sign(result.away, result.home)) + 1] ?? 'draw',
  score: scoreText(result.home, result.away),
})

/**
 * The figures of one match. `reveal` is whether the kick-off has been: without it the reading
 * has the count alone. A match without a prediction has no figures (`undefined`).
 */
export async function loadMatchCrowd(db: Database, matchId: number, reveal: boolean): Promise<MatchCrowd | undefined> {
  const [rows, [match]] = await Promise.all([
    countedPredictions(db, matchId),
    db.select(resultColumns).from(matches).where(eq(matches.id, matchId)),
  ])
  const count = rows.length

  if (count === 0 || match === undefined) {
    return undefined
  }

  if (!reveal || count < crowdMinimum) {
    return { count }
  }

  const { home } = match
  // Win and loss are always about sc Heerenveen, whichever side it plays.
  const ours = (row: { fullTimeAway: number; fullTimeHome: number }) =>
    home ? sign(row.fullTimeHome, row.fullTimeAway) : sign(row.fullTimeAway, row.fullTimeHome)
  const tally = new Map<string, number>()

  for (const row of rows) {
    const label = scoreText(row.fullTimeHome, row.fullTimeAway)

    tally.set(label, (tally.get(label) ?? 0) + 1)
  }

  const result = playedScore(match)
  const actual = result === undefined ? undefined : actualOf(result, home)
  const figures: MatchCrowd = {
    count,
    spread: {
      ...(actual === undefined ? {} : { actual }),
      draws: rows.filter((row) => ours(row) === 0).length,
      losses: rows.filter((row) => ours(row) < 0).length,
      ...scoreRows(tally, actual?.score),
      wins: rows.filter((row) => ours(row) > 0).length,
    },
  }

  if (result !== undefined) {
    const average = (key: 'fullTimeAway' | 'fullTimeHome') =>
      (rows.reduce((sum, row) => sum + row[key], 0) / count).toFixed(1).replace('.', ',')

    figures.after = {
      average: `${average('fullTimeHome')}–${average('fullTimeAway')}`,
      exact: rows.filter((row) => row.fullTimeHome === result.home && row.fullTimeAway === result.away).length,
      outcome: rows.filter((row) => sign(row.fullTimeHome, row.fullTimeAway) === sign(result.home, result.away)).length,
    }
  }

  return figures
}

/**
 * The figures of an old match (issue 1457): what visitors of the old fansite predicted, from
 * the counts that the import keeps. The match is long over, so the figures are the ones from
 * the kick-off, with the score that was played marked (issue 1946), but without what a
 * prediction scored. A match without counts has no figures (`undefined`); under `crowdMinimum`
 * predictions there is the count alone.
 */
export async function loadOldMatchCrowd(db: Database, matchId: number): Promise<MatchCrowd | undefined> {
  const [rows, [match]] = await Promise.all([
    db
      .select({
        away: matchPredictionCounts.away,
        count: matchPredictionCounts.predictionCount,
        home: matchPredictionCounts.home,
      })
      .from(matchPredictionCounts)
      .where(
        and(
          eq(matchPredictionCounts.matchId, matchId),
          eq(matchPredictionCounts.source, 'oude-fansite'),
          eq(matchPredictionCounts.kind, 'full_time'),
        ),
      ),
    db.select(resultColumns).from(matches).where(eq(matches.id, matchId)),
  ])
  const count = rows.reduce((sum, row) => sum + row.count, 0)

  if (count === 0 || match === undefined) {
    return undefined
  }
  if (count < crowdMinimum) {
    return { count }
  }

  // Win and loss are always about sc Heerenveen, whichever side it plays.
  const ours = (row: { away: number; home: number }) =>
    match.home ? sign(row.home, row.away) : sign(row.away, row.home)
  const total = (keep: (row: { away: number; home: number }) => boolean) =>
    rows.filter(keep).reduce((sum, row) => sum + row.count, 0)
  const tally = new Map(rows.map((row) => [scoreText(row.home, row.away), row.count]))
  const result = playedScore(match)
  const actual = result === undefined ? undefined : actualOf(result, match.home)

  return {
    count,
    spread: {
      ...(actual === undefined ? {} : { actual }),
      draws: total((row) => ours(row) === 0),
      losses: total((row) => ours(row) < 0),
      ...scoreRows(tally, actual?.score),
      wins: total((row) => ours(row) > 0),
    },
  }
}

/**
 * The rows of the most predicted scores and the rest under "anders", from how often each score
 * was predicted. The score that was played always has a row (issue 1946): when it was predicted
 * less than `scoreMinimum` times, its row comes last, and its count goes out of `other`, so the
 * rows still add up to the count.
 */
function scoreRows(tally: ReadonlyMap<string, number>, actual: string | undefined) {
  const scores = [...tally]
    .filter(([, times]) => times >= scoreMinimum)
    .map(([label, times]) => ({ count: times, label }))
    .toSorted((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'nl'))
  let other = [...tally].filter(([, times]) => times < scoreMinimum).reduce((sum, [, times]) => sum + times, 0)

  if (actual !== undefined && !scores.some((score) => score.label === actual)) {
    const times = tally.get(actual) ?? 0

    scores.push({ count: times, label: actual })
    other -= times
  }

  return { other, scores }
}

/** How the card shows a share of the supporters: `26 procent`. */
export const shareText = (count: number, total: number) => `${Math.round((count / total) * 100)} procent`

const getMatchCrowd = cacheForKey(oneMinute, (key) => {
  const [id, reveal] = key.split(':')

  return loadMatchCrowd(getDatabase().db, Number(id), reveal === 'ja')
})

const getOldMatchCrowd = cacheForKey(oneMinute, (key) => loadOldMatchCrowd(getDatabase().db, Number(key)))

/** The figures of an old match, read once a minute for each match, like `matchCrowd`. */
export const oldMatchCrowd = (matchId: number) => getOldMatchCrowd(String(matchId))

/**
 * The figures of one match, read once a minute for each match and for each state (before and
 * from the kick-off), so the page of a match is the same for every visitor and asks the
 * database little. The caller asks only for matches that have a page, so the keys are matches
 * that exist.
 */
export const matchCrowd = (matchId: number, reveal: boolean) => getMatchCrowd(`${matchId}:${reveal ? 'ja' : 'nee'}`)
