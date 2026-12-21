import type { MatchProps, PredictionOutcome, PredictionOutcomeBlock } from '@fansite/design-system'
import type { PartPoints } from '@fansite/shared/prediction-points'

import { matchMoment } from '#src/match-format'
import { reportAddress } from '#src/report-data'

import type { PredictionState, ScoredMatch, ScoredPrediction } from './prediction-results'

import { clubsOf } from './prediction'

// The words of the points of the game Foarsizzing (issue 1449): how well each part did, and the
// match of a row of a list.

/**
 * How well a part did, in the four words of the page: the score exactly right, the outcome
 * right (also when one number was right as well), one of the two numbers right, or nothing.
 */
export function outcomeOf(part: PartPoints): PredictionOutcome {
  if (part.exact) {
    return 'exact'
  }

  return part.outcome ? 'outcome' : part.goals === undefined ? 'none' : 'goals'
}

/** A score as it is written on the line: "2–1". */
export const scoreText = (score: { away: number; home: number }) => `${score.home}–${score.away}`

const dayFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC', weekday: 'short' })

/**
 * A block of the page "Je voorspellingen": the match with its two parts, Rust and Eind. A
 * match whose parts have no points yet has no block: the points come with the result.
 */
export function outcomeBlockOf(item: ScoredPrediction): PredictionOutcomeBlock | undefined {
  const { guess, match, points, result } = item

  if (match.state !== 'played' || points.halfTime === undefined || points.fullTime === undefined) {
    return undefined
  }

  const clubs = clubsOf(match)
  const parts = [
    { label: 'Rust', part: points.halfTime, played: result.halfTime, predicted: guess.halfTime },
    { label: 'Eind', part: points.fullTime, played: result.fullTime, predicted: guess.fullTime },
  ] as const

  return {
    date: dayFormat.format(new Date(`${match.matchDate}T12:00:00Z`)).replace('.', ''),
    match: `${clubs.home} – ${clubs.away}`,
    parts: parts.flatMap(({ label, part, played, predicted }) =>
      played === undefined
        ? []
        : [
            {
              guess: scoreText(predicted),
              label,
              outcome: outcomeOf(part),
              points: part.points,
              result: scoreText(played),
            },
          ],
    ),
    total: points.total,
  }
}

/**
 * The match of a row of a list, as the `Match` takes it: played with its result and the link to
 * the report, called off or postponed, still to be played, or being played, which says "Bezig".
 * The list shows the day alone, also for a match that has not begun.
 */
export function rowMatchOf(match: Omit<ScoredMatch, 'state'>, state: PredictionState, now: Date): MatchProps {
  const { goalsAgainst, goalsFor } = match
  const base = { competition: match.competition, home: match.home, opponent: match.opponent, round: match.round }

  if (state === 'cancelled' || state === 'postponed') {
    return { ...base, status: state }
  }
  if (state === 'result_unknown') {
    return { ...base, ...matchMoment({ ...match, status: state }, now), status: state }
  }

  const moment = matchMoment({ ...match, status: state === 'played' ? 'played' : 'scheduled' }, now, {
    withoutTime: true,
  })

  return state === 'played' && goalsFor !== null && goalsAgainst !== null
    ? {
        ...base,
        ...moment,
        goalsAgainst,
        goalsFor,
        reportHref: reportAddress(match.season, match.matchDate, match.clubSlug),
        status: 'played',
      }
    : { ...base, ...moment, ...(state === 'live' ? { note: 'Bezig' } : {}), status: 'scheduled' }
}
