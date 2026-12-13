import type { PublicMatch } from '@fansite/db/queries'
import type { TopScorersTableMatch, TopScorersTableMinute } from '@fansite/design-system'

import { type CompetitionChoice, countsFor } from './competition'
import { matchMoment } from './match-format'
import { isPlayedWithScore, keyOf } from './matches'

/*
 * The matches each scorer scored in, for the rows of the card Doelpuntenmakers that open
 * (`TopScorersTable`): per scorer (the id of a row of `topScorersOf`), the played matches with
 * a score in which the player scored for sc Heerenveen, the newest first, with the minutes of
 * the goals.
 *
 * Within a season a competition and a round name one match (the unique index
 * `matches_season_competition_round_unique` of `matches`). The key and the link of a line rest
 * on that, so the matches given here are those of one season.
 */

/** What the lines need of a match of a season. */
export type ScorerMatch = Pick<
  PublicMatch,
  | 'competition'
  | 'dateText'
  | 'goals'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'home'
  | 'kickoffAt'
  | 'matchDate'
  | 'opponent'
  | 'round'
  | 'status'
>

type ScorerGoalOfMatch = ScorerMatch['goals'][number]

/** The minute of a goal with its added time, such as `25’` or `90+2’`. */
export const minuteOf = ({ minute, stoppageMinutes }: Pick<ScorerGoalOfMatch, 'minute' | 'stoppageMinutes'>) =>
  minute === null
    ? undefined
    : `${minute}${stoppageMinutes === null || stoppageMinutes === 0 ? '' : `+${stoppageMinutes}`}’`

/**
 * The matches in which each scorer scored, by the id of the scorer (`keyOf`). An own goal is no
 * goal of the player, and a goal of the opponent is not his. A match that is not played or has
 * no score is left out (`isPlayedWithScore`), so these are the goals `topScorersOf` counts. The
 * address of a match comes from `reportHrefs`, by competition and round, and is left out when
 * the match has no page. The day is written as that of any played match, with its year and
 * without the weekday (`matchMoment`).
 */
export function scorerMatchesOf(
  matches: readonly ScorerMatch[],
  choice: CompetitionChoice,
  reportHrefs: ReadonlyMap<string, string>,
  now: Date,
): Map<string, TopScorersTableMatch[]> {
  const perScorer = new Map<string, TopScorersTableMatch[]>()
  const newestFirst = matches
    .filter((match) => countsFor(match.competition, choice))
    .filter(isPlayedWithScore)
    .toSorted((a, b) => b.matchDate.localeCompare(a.matchDate))

  for (const match of newestFirst) {
    const { goalsAgainst, goalsFor } = match
    const goalsOf = new Map<string, ScorerGoalOfMatch[]>()

    for (const goal of match.goals.filter((candidate) => candidate.ours && !candidate.ownGoal)) {
      goalsOf.set(keyOf(goal), [...(goalsOf.get(keyOf(goal)) ?? []), goal])
    }

    const { dateTime, time } = matchMoment(match, now)
    const href = reportHrefs.get(`${match.competition}|${match.round}`)

    for (const [id, goals] of goalsOf) {
      perScorer.set(id, [
        ...(perScorer.get(id) ?? []),
        {
          date: dateTime,
          dateText: time,
          goalsAgainst,
          goalsFor,
          home: match.home,
          href,
          id: `${match.competition}|${match.round}`,
          minutes: minutesOf(goals),
          opponent: match.opponent,
        },
      ])
    }
  }

  return perScorer
}

/**
 * What the column Minuten says of the goals of one player in one match. A penalty is always
 * there, also without a minute. Another goal without a minute is left out, but when no goal of
 * the player in the match has a minute, "minuut onbekend" stands for those once.
 */
function minutesOf(goals: readonly ScorerGoalOfMatch[]): TopScorersTableMinute[] {
  let unknownSaid = goals.some((goal) => goal.minute !== null)

  return goals.flatMap((goal) => {
    const text = minuteOf(goal)

    if (goal.penalty || text !== undefined) {
      return [{ penalty: goal.penalty, text }]
    }
    if (unknownSaid) {
      return []
    }
    unknownSaid = true

    return [{ penalty: false, text }]
  })
}
