import type { TopScorersTableRow } from '@fansite/design-system'

import {
  type AllTimeMatch,
  countPlaces,
  countRows,
  matchKey,
  personOfKey,
  shortListPlaces,
  yearsAtClub,
} from './all-time-players'
import { type CompetitionChoice, countsFor } from './competition'
import { byClock, isScoreCertain, scoresAfter } from './goal-score'
import { formatListDay } from './match-format'
import { keyOf, type ScorerGoal, scorerLine } from './matches'

/**
 * The players who decided the most wins, for the card Matchwinnaars of the theme page
 * Doelpunten of Spelers, for a season and for all seasons, and for the list page of all of them
 * (`/spelers/doelpunten/matchwinnaars`).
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
    goalsAgainst: number
    goalsFor: number
    home: boolean
    opponent: string
    round: string
    season: string
  }
  minute: number
  penalty: boolean
  /** The score after the goal, the home club first, only when it is certain. */
  score: undefined | { away: number; home: number }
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
 * The rows of the table of the list page: every player who decided a win, a row each with the
 * years with the club (`seasonsOfPerson`, as the list of all scorers has them), and under it
 * the wins, the newest first. A win has the day with its year and without the weekday, the
 * competition, the match, with a link when it has a page (`reportHrefs`, by season, competition
 * and round), and the goal that decided it: its minute and, when it is certain, the score after
 * it.
 */
export function matchWinnerRowsOf(
  { all, winsOf }: Pick<ReturnType<typeof matchWinnersOf>, 'all' | 'winsOf'>,
  seasonsOfPerson: ReadonlyMap<number, readonly string[]>,
  reportHrefs: ReadonlyMap<string, string>,
): TopScorersTableRow[] {
  const matchOf = ({ match, minute, penalty, score, stoppage }: DecidedWin) => {
    const { competition, date, goalsAgainst, goalsFor, home, opponent, round, season } = match
    const id = matchKey(season, competition, round)

    return {
      competition,
      date,
      dateText: formatListDay(date, { withYear: true }),
      goals: [
        {
          minute,
          penalty,
          ...(score === undefined ? {} : { score }),
          ...(stoppage === null ? {} : { stoppageMinutes: stoppage }),
        },
      ],
      goalsAgainst,
      goalsFor,
      home,
      href: reportHrefs.get(id),
      id,
      opponent,
    }
  }

  const playerOf = (player: ReturnType<typeof countRows>[number]['players'][number]) => {
    const person = personOfKey(player.id)

    return {
      ...player,
      matches: (winsOf.get(player.id) ?? []).map(matchOf),
      matchesCaption: `De zeges die ${player.player} besliste`,
      years: yearsAtClub(person === undefined ? undefined : seasonsOfPerson.get(person)),
    }
  }

  return countRows(all).map(({ goals, players: [first, ...others], position }) => ({
    goals,
    players: [playerOf(first), ...others.map(playerOf)],
    position,
  }))
}

/**
 * The wins of the matches that count for the choice, how many of them we can follow, in how
 * many an own goal of the opponent decided, and the places of the players who decided them
 * (equal numbers share a place, then the surname): every place, and the first five with the
 * wins of those players, one line each, by place and the newest first. `winsOf` has the wins
 * of every player, the newest first, by the id of a place.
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
    // The score after a goal counts the goals of both clubs, so the opponent needs a minute for
    // each of theirs too (`isScoreCertain`).
    const inOrder = match.goals.toSorted(byClock)
    const score = isScoreCertain(inOrder, match) ? scoresAfter(inOrder, match.home)[inOrder.indexOf(goal)] : undefined

    decided.push({
      id: key,
      key,
      match: {
        competition: match.competition,
        date: match.matchDate,
        goalsAgainst,
        goalsFor,
        home: match.home,
        opponent: match.opponent,
        round: match.round,
        season: match.season,
      },
      minute: goal.minute ?? 0,
      penalty: goal.penalty,
      score,
      scorer: scorerLine(goal),
      stoppage: goal.stoppageMinutes,
    })
  }

  const all = countPlaces(perPlayer, Number.POSITIVE_INFINITY)
  const top = all.filter((place) => place.position <= shortListPlaces)
  const winsOf = new Map<string, DecidedWin[]>(all.map((place) => [place.id, []]))

  for (const { key, ...win } of decided.toSorted((a, b) => b.match.date.localeCompare(a.match.date))) {
    winsOf.get(key)?.push(win)
  }

  const list = top.flatMap((place) => winsOf.get(place.id) ?? [])

  return { all, followed: decided.length + ownGoals, list, ownGoals, players: decided.length, top, wins, winsOf }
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
  return ours.toSorted(byClock)
}
