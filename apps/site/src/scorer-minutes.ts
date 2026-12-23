import type { PlayerReportStats } from '@fansite/db/match-reports'

import { type CompetitionChoice, countsFor } from './competition'
import { keyOf, type ScoredMatch } from './matches'
import { wholeMinutesPerGoal } from './report-figures'

/**
 * The minutes per goal of each scorer of the choice of competition, by the id of the scorer
 * (`keyOf`, the same as `TopScorer.id`), from the match reports (`players`, which already are
 * those of the choice). The goals and the minutes come from the same matches: those with a
 * report that is `klaar`, so the goals here can be fewer than those of the card. A person with
 * more than one player (title) counts the figures of all of them. A scorer without a goal or
 * minutes in the reports, or with a goal that is not linked to a player, has no figure.
 */
export function scorerMinutesOf(
  matches: ScoredMatch[],
  choice: CompetitionChoice,
  players: readonly PlayerReportStats[],
): Map<string, number> {
  const playerIds = new Map<string, Set<number>>()

  for (const match of matches.filter((item) => countsFor(item.competition, choice))) {
    for (const goal of match.goals) {
      if (goal.ours && !goal.ownGoal && goal.playerId !== null) {
        playerIds.set(keyOf(goal), (playerIds.get(keyOf(goal)) ?? new Set()).add(goal.playerId))
      }
    }
  }

  const minutes = new Map<string, number>()

  for (const [key, ids] of playerIds) {
    const slugs = new Set(players.filter((one) => ids.has(one.playerId)).map((one) => one.personSlug))
    const own = players.filter((one) => ids.has(one.playerId) || (one.personSlug !== null && slugs.has(one.personSlug)))
    const figure = wholeMinutesPerGoal({
      goals: own.reduce((total, one) => total + one.goals, 0),
      minutes: own.reduce((total, one) => total + one.minutes, 0),
    })

    if (figure !== undefined) {
      minutes.set(key, figure)
    }
  }

  return minutes
}
