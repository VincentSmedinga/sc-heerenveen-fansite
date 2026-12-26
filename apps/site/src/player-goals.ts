import { formatNumber } from '@fansite/design-system/number'

import { type CompetitionChoice, countsFor } from './competition'
import { type ScoredMatch, scorerGoalsOf, scorersCoverage, topScorersOf } from './matches'

/**
 * What the key figures of the theme page Doelpunten of Spelers count (see
 * `playerGoalsKeyFigures`): the goals of the players of sc Heerenveen in the matches of one
 * choice of competition, from every season or from one.
 */
export type PlayerGoals = {
  /** The goals our players scored, with or without a known scorer (see `scorerGoalsOf`). */
  allGoals: number
  /** The goals of our players, a penalty included, without the own goals of the opponent. */
  goals: number
  /** How many played matches have their scorers, of the `played` ones. */
  known: number
  /** The own goals of players of ours, which are goals for the opponent. */
  ownGoalsAgainst: number
  /** The own goals of players of the opponent, which are goals for us. */
  ownGoalsFor: number
  /** The goals of our players that came from a penalty. */
  penalties: number
  /** The played matches of the choice. */
  played: number
  /** How many people scored at least one of `goals`, as the card Doelpuntenmakers counts. */
  scorers: number
}

/**
 * The line under the key figures of the theme page Doelpunten of Spelers when we know the
 * scorers of only some of the played matches: "Op basis van 7 van de 34 wedstrijden." Without
 * a match, or when we know them all, there is nothing to say.
 */
export function basedOnSentence({ known, played }: Pick<PlayerGoals, 'known' | 'played'>) {
  return played === 0 || known >= played
    ? undefined
    : `Op basis van ${formatNumber(known)} van de ${formatNumber(played)} ${played === 1 ? 'wedstrijd' : 'wedstrijden'}.`
}

/**
 * Counts the goals of the matches of the choice. A goal counts for a person as `topScorersOf`
 * counts it, so `scorers` is the length of the list on the card Doelpuntenmakers, and `goals`
 * the sum of its goals. A match whose scorers we don't know has no goals here, and `known` of
 * `played` says how many matches it is (see `scorersCoverage`).
 */
export function playerGoalsOf(matches: readonly ScoredMatch[], choice: CompetitionChoice): PlayerGoals {
  const counted = matches.filter((match) => countsFor(match.competition, choice))
  const goals = counted.flatMap((match) => match.goals)
  const scorers = topScorersOf([...matches], choice)
  const { known, played } = scorersCoverage([...matches], choice)

  return {
    allGoals: scorerGoalsOf(matches, choice).total,
    goals: scorers.reduce((sum, scorer) => sum + scorer.goals, 0),
    known,
    ownGoalsAgainst: goals.filter((goal) => !goal.ours && goal.ownGoal).length,
    ownGoalsFor: goals.filter((goal) => goal.ours && goal.ownGoal).length,
    penalties: goals.filter((goal) => goal.ours && !goal.ownGoal && goal.penalty).length,
    played,
    scorers: scorers.length,
  }
}
