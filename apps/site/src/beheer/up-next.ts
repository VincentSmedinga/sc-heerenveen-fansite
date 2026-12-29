import type { Database } from '@fansite/db/client'

import { matchGoals } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { homeFirst } from '@fansite/design-system/score'
import { formatTime } from '@fansite/shared/time'
import { eq } from 'drizzle-orm'

import { livePath, matchPartPath, reportPath } from '#src/app/beheer/wedstrijden/paths'

import type { MatchLack } from './match-lacks'

import { hasBegun } from '../matches'
import { type AdminMatchRow, listAdminMatches } from './match-entries'
import { workLacks } from './match-lacks'
import { clubsOf } from './match-line'

// The card Aan de beurt above the list of the matches, and the first line of Te doen on the
// start page of the admin (issue 1992): the one match that is up now, and the one step for it.
// Both ask `upNextOf`, which reads what a match lacks from `lacksOf` (in `lacks`), so the card,
// the group Te doen and the start page never say something else about the same match.

/** The score of a match being played, from the goals in its report. */
export type LiveScore = { opponent: number; ours: number }

/**
 * What the card shows. A card with an `action` is at work: `state` is its line with the result
 * or the state, `todo` what the match still lacks in words, and `next` the match after it. A
 * card without one is calm: it names the next match, under `heading`.
 */
export type UpNext<Row extends UpNextRow = UpNextRow> = {
  action: undefined | UpNextAction
  heading: 'Aan de beurt' | 'Alles is bij' | 'Volgende wedstrijd'
  match: Row
  next: Row | undefined
  state: string | undefined
  todo: string[]
}

/** The one step of the card: the words of its link and where it goes. */
export type UpNextAction = { href: string; label: string }

/** The facts of a match of the list that the card needs. */
export type UpNextRow = Pick<
  AdminMatchRow,
  | 'competition'
  | 'dateText'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'home'
  | 'id'
  | 'kickoffAt'
  | 'lacks'
  | 'lacksResult'
  | 'live'
  | 'matchDate'
  | 'opponent'
  | 'reportStatus'
  | 'reportToCheck'
  | 'round'
  | 'status'
>

/**
 * What lacks counts for the card, in the order of `matchLacks`. What waits for a decision is
 * not for this card.
 */
const cardLacks: ReadonlySet<MatchLack> = new Set([
  'gegevens',
  'gegevens-nakijken',
  'ruststand',
  'toeschouwers',
  'uitslag',
])

const dutchDay = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Europe/Amsterdam',
  year: 'numeric',
})

/** The goals in the order of the match, as the heading puts the clubs: the home club first. */
export const scoreSides = (match: Pick<UpNextRow, 'home'>, ours: number, opponent: number): [number, number] =>
  homeFirst(match.home, ours, opponent)

/** A score in the order of the match: `2 - 1`. */
const scoreOf = (match: Pick<UpNextRow, 'home'>, ours: number, opponent: number) =>
  scoreSides(match, ours, opponent).join(' - ')

/**
 * What the start page of the admin tells about the matches of the current season: the step of
 * the card, and how many other matches lack a result, a report, a half-time score or the
 * attendance (`workLacks`). The match of a card with a step is not one of the others.
 */
export async function readStartWork(db: Database, now: Date): Promise<{ others: number; step?: UpNextAction }> {
  const { rows } = await listAdminMatches(db, seasonOf(now), now)
  const upNext = await readUpNext(db, rows, now)
  const step =
    upNext?.action === undefined
      ? undefined
      : { href: upNext.action.href, label: `${upNext.action.label}: ${clubsOf(upNext.match)}` }
  const others = rows.filter(
    (row) => (step === undefined || row.id !== upNext?.match.id) && row.lacks.some((lack) => workLacks.has(lack)),
  ).length

  return step === undefined ? { others } : { others, step }
}

/**
 * The card of the rows of the current season, with the score of a match being played read from
 * its goals when it has a report (as the screen Bijhouden shows it). An older season has none.
 */
export async function readUpNext<Row extends UpNextRow>(
  db: Pick<Database, 'select'>,
  rows: readonly Row[],
  now: Date,
): Promise<undefined | UpNext<Row>> {
  const live = rows.findLast((row) => row.live)

  if (live === undefined || live.reportStatus === null) {
    return upNextOf(rows, now)
  }

  const goals = await db.select({ ours: matchGoals.ours }).from(matchGoals).where(eq(matchGoals.matchId, live.id))

  return upNextOf(rows, now, {
    opponent: goals.filter((goal) => !goal.ours).length,
    ours: goals.filter((goal) => goal.ours).length,
  })
}

/**
 * The match that is up at `now` in the rows of the current season (in the order of the
 * season, as `listAdminMatches` gives them), and its one step. In this order:
 *
 * 1. a match being played (`live`): "Bijhouden", with the score from its report if it has one;
 * 2. the match of today (in Dutch time) before its kick-off: "Opstelling klaarzetten";
 * 3. the latest match that is over, when it lacks a result, a report, a half-time score or the
 *    attendance, or its report is not right any more: the step for the first of them;
 * 4. otherwise a calm card with the next match, "Alles is bij" when nothing of the season is in
 *    Te doen and "Volgende wedstrijd" when something is.
 *
 * Two matches on one day go by their kick-off: the first that has not begun, the last that is
 * over. Without a next match, a calm card has nothing to say: undefined.
 */
export function upNextOf<Row extends UpNextRow>(
  rows: readonly Row[],
  now: Date,
  score?: LiveScore,
): undefined | UpNext<Row> {
  const coming = rows.filter((row) => row.status === 'scheduled' && !hasBegun(row, now))
  const after = (match: Row) => coming.find((row) => row.id !== match.id)
  const at = (match: Row, action: UpNextAction, state: string, todo: string[] = []): UpNext<Row> => ({
    action,
    heading: 'Aan de beurt',
    match,
    next: after(match),
    state,
    todo,
  })
  const live = rows.findLast((row) => row.live)

  if (live !== undefined) {
    const state =
      score === undefined ? 'Live' : `Live · stand ${scoreOf(live, score.ours, score.opponent)} uit de gegevens`

    return at(live, { href: livePath(live.id), label: 'Bijhouden' }, state)
  }

  const today = dutchDay.format(now)
  const matchDay = coming.find((row) => row.matchDate === today)

  if (matchDay !== undefined) {
    const state = matchDay.kickoffAt === null ? 'Aftrap vandaag' : `Aftrap vandaag om ${formatTime(matchDay.kickoffAt)}`

    return at(matchDay, { href: reportPath(matchDay.id), label: 'Opstelling klaarzetten' }, state)
  }

  const over = rows.findLast((row) => row.status === 'played' || row.lacksResult)
  const lacks = over?.lacks.filter((lack) => cardLacks.has(lack)) ?? []

  if (over !== undefined && lacks.length > 0) {
    const scored = over.status === 'played' && over.goalsFor !== null && over.goalsAgainst !== null
    const result = scored ? `Uitslag ${scoreOf(over, over.goalsFor ?? 0, over.goalsAgainst ?? 0)}` : 'Uitslag ontbreekt'
    const done = scored && over.reportStatus === 'klaar' && !over.reportToCheck

    return at(
      over,
      actionOf(lacks[0] as MatchLack, over),
      done ? `${result} · Gegevens klaar` : result,
      lacks.map((lack) => lackWordOf(lack, over)),
    )
  }

  const next = coming[0]

  if (next === undefined) {
    return undefined
  }

  return {
    action: undefined,
    heading: rows.some((row) => row.lacks.length > 0) ? 'Volgende wedstrijd' : 'Alles is bij',
    match: next,
    next: undefined,
    state: undefined,
    todo: [],
  }
}

/** The step for the first lack of a match that is over. */
function actionOf(lack: MatchLack, match: UpNextRow): UpNextAction {
  switch (lack) {
    case 'gegevens': {
      return {
        href: reportPath(match.id),
        label: match.reportStatus === null ? 'Gegevens invullen' : 'Gegevens afmaken',
      }
    }
    case 'ruststand': {
      // The half-time score is in the report.
      return { href: reportPath(match.id), label: 'Ruststand invullen' }
    }
    case 'toeschouwers': {
      return { href: matchPartPath(match.id, 'gegevens'), label: 'Toeschouwers invullen' }
    }
    case 'uitslag': {
      return { href: matchPartPath(match.id, 'uitslag'), label: 'Uitslag invullen' }
    }
    default: {
      return { href: reportPath(match.id), label: 'Gegevens nakijken' }
    }
  }
}

/** What a lack is called in the sentence "Nog te doen: …". */
function lackWordOf(lack: MatchLack, match: UpNextRow) {
  if (lack === 'gegevens') {
    return match.reportStatus === null ? 'gegevens (nog niet begonnen)' : 'gegevens (niet af)'
  }

  return lack === 'gegevens-nakijken' ? 'gegevens nakijken' : lack
}
