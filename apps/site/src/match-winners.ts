import { type AllTimeMatch, countPlaces, shortListPlaces } from './all-time-players'
import { type CompetitionChoice, countsFor } from './competition'
import { keyOf, type ScorerGoal, scorerLine } from './matches'

/**
 * The players who decided the most wins, for the card Matchwinnaars of the theme page
 * Doelpunten of Spelers, for a season and for all seasons.
 *
 * A win is a played match in which we scored more than the opponent, after ninety minutes or
 * extra time. A match that a shoot-out decided has the same goals on both sides, so it is a
 * draw and not a win. The goal that decided a win is our goal with the number "goals against
 * plus one", when our goals are put in the order of the minute (then the added time, then the
 * order of the report): it is the goal after which we had more goals than the opponent would
 * have at the end. A goal in extra time counts.
 *
 * A win counts only when we can follow it: the goals of ours in the report are as many as the
 * score says, and every one of them has a minute. When the goal that decided it was an own goal
 * of the opponent, there is no player of ours: the win counts in the total and with nobody.
 */

/** One win and the goal that decided it, by a player of ours. */
export type DecidedWin = {
  id: string
  match: {
    competition: string
    date: string
    home: boolean
    opponent: string
    round: string
    season: string
  }
  minute: number
  scorer: ReturnType<typeof scorerLine>
  stoppage: null | number
}

/** What the count needs of a match: the cards of a season and of all seasons both have it. */
export type WinMatch = Pick<
  AllTimeMatch,
  | 'competition'
  | 'goals'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'home'
  | 'matchDate'
  | 'opponent'
  | 'round'
  | 'season'
  | 'status'
>

/**
 * The wins of the matches that count for the choice, how many of them we can follow, in how
 * many an own goal of the opponent decided, the first five places of the players who decided
 * the most (equal numbers share a place, then the surname), and the wins of those players, one
 * line each: by place, the newest first.
 */
export function matchWinnersOf(matches: readonly WinMatch[], choice: CompetitionChoice) {
  const perPlayer = new Map<string, { goal: ScorerGoal; times: number }>()
  const decided: (DecidedWin & { key: string })[] = []
  let wins = 0
  let ownGoals = 0

  for (const match of matches) {
    const { goalsAgainst, goalsFor } = match

    if (
      match.status !== 'played' ||
      goalsAgainst === null ||
      goalsFor === null ||
      goalsFor <= goalsAgainst ||
      !countsFor(match.competition, choice)
    ) {
      continue
    }

    wins += 1

    const goal = ourGoalsInOrder(match)?.[goalsAgainst]

    if (goal === undefined) {
      continue
    }
    if (goal.ownGoal) {
      ownGoals += 1
      continue
    }

    const key = keyOf(goal)

    perPlayer.set(key, { goal, times: (perPlayer.get(key)?.times ?? 0) + 1 })
    decided.push({
      id: key,
      key,
      match: {
        competition: match.competition,
        date: match.matchDate,
        home: match.home,
        opponent: match.opponent,
        round: match.round,
        season: match.season,
      },
      minute: goal.minute ?? 0,
      scorer: scorerLine(goal),
      stoppage: goal.stoppageMinutes,
    })
  }

  const top = countPlaces(perPlayer, shortListPlaces)
  const placeOf = (key: string) => top.findIndex((place) => place.id === key)
  const list = decided
    .filter(({ key }) => placeOf(key) !== -1)
    .toSorted((a, b) => placeOf(a.key) - placeOf(b.key) || b.match.date.localeCompare(a.match.date))
    .map(({ key, ...win }) => {
      void key

      return win
    })

  return { followed: decided.length + ownGoals, list, ownGoals, players: decided.length, top, wins }
}

/**
 * The goals of ours of a match in the order they were scored, or `undefined` when we can't
 * follow them: the report has another number of them than the score, or one has no minute. An
 * own goal of the opponent is a goal of ours (`ours` says who profits).
 */
function ourGoalsInOrder(match: WinMatch): ScorerGoal[] | undefined {
  const ours = match.goals.filter((goal) => goal.ours)

  if (ours.length !== match.goalsFor || ours.some((goal) => goal.minute === null)) {
    return undefined
  }

  // The sort is stable, so goals at the same minute and added time stay in the order of the
  // report.
  return ours.toSorted(
    (a, b) => (a.minute ?? 0) - (b.minute ?? 0) || (a.stoppageMinutes ?? 0) - (b.stoppageMinutes ?? 0),
  )
}
