import type { PublicMatch } from '@fansite/db/queries'
import type { TopScorersTableMatch } from '@fansite/design-system'

import { type CompetitionChoice, countsFor } from './competition'
import { matchMoment } from './match-format'
import { keyOf } from './matches'

/*
 * The matches each scorer scored in, for the rows of the card Doelpuntenmakers that open
 * (`TopScorersTable`): per scorer (the id of a row of `topScorersOf`), the played matches with
 * a score in which the player scored for sc Heerenveen, the newest first, with the minutes of
 * the goals.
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

/** The minute of a goal with its added time, such as `25′` or `90+2′`. */
const minuteOf = ({ minute, stoppageMinutes }: Pick<ScorerGoalOfMatch, 'minute' | 'stoppageMinutes'>) =>
  minute === null
    ? undefined
    : `${minute}${stoppageMinutes === null || stoppageMinutes === 0 ? '' : `+${stoppageMinutes}`}′`

/**
 * The matches in which each scorer scored, by the id of the scorer (`keyOf`). An own goal is no
 * goal of the player, and a goal of the opponent is not his (the same goals as `topScorersOf`).
 * A match without a score is left out, and a match that is not played has no goals. The
 * address of a match comes from `reportHrefs`, by competition and round, and is left out when
 * the match has no page. `now` decides whether the day shows its year.
 */
export function scorerMatchesOf(
  matches: readonly ScorerMatch[],
  choice: CompetitionChoice,
  reportHrefs: ReadonlyMap<string, string>,
  now: Date,
): Map<string, TopScorersTableMatch[]> {
  const perScorer = new Map<string, TopScorersTableMatch[]>()
  const newestFirst = matches
    .filter((match) => match.status === 'played' && countsFor(match.competition, choice))
    .toSorted((a, b) => b.matchDate.localeCompare(a.matchDate))

  for (const match of newestFirst) {
    const { goalsAgainst, goalsFor } = match

    if (goalsAgainst === null || goalsFor === null) {
      continue
    }

    const minutesOf = new Map<string, string[]>()

    for (const goal of match.goals.filter((candidate) => candidate.ours && !candidate.ownGoal)) {
      const minute = minuteOf(goal)

      minutesOf.set(keyOf(goal), [...(minutesOf.get(keyOf(goal)) ?? []), ...(minute === undefined ? [] : [minute])])
    }

    const { dateTime, time } = matchMoment({ ...match, status: 'played' }, now, { withYear: false })
    const href = reportHrefs.get(`${match.competition}|${match.round}`)

    for (const [id, minutes] of minutesOf) {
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
          minutes: minutes.length === 0 ? 'minuut onbekend' : minutes.join(', '),
          opponent: match.opponent,
        },
      ])
    }
  }

  return perScorer
}
