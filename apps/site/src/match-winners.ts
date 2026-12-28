import type { TopScorersTableRow } from '@fansite/design-system'

import { type AllTimeMatch, countPlaces, countRows, matchKey, personOfKey, yearsAtClub } from './all-time-players'
import { type CompetitionChoice, countsFor } from './competition'
import { byClock, goalsAddUp, isScoreCertain } from './goal-score'
import { formatShortDay } from './match-format'
import { keyOf, type ScorerGoal, scorerLine } from './matches'
import { cutTopPlaces } from './top-places'

/**
 * The players who decided the most wins, for the card Matchwinnaars of the theme page
 * Doelpunten of Spelers, for a season and for all seasons, and for the list page of all of them
 * (`/spelers/doelpunten/matchwinnaars`).
 *
 * A win is a played match in which we scored more than the opponent, after ninety minutes or
 * extra time. A match that a shoot-out decided has the same goals on both sides, so it is a
 * draw and not a win. Only a win by exactly one goal can have a match winner: the player who
 * scored the last goal of the match while the score was level. So our goal has to be the last
 * of all goals, put in the order of the minute (then the added time, then the order of the
 * report). A goal in extra time counts.
 *
 * Such a win counts only when we can follow it: the goals of both clubs in the report add up to
 * the result, and in a result other than 1–0 every goal has a minute. When the decisive goal
 * was an own goal of the opponent, there is no player of ours.
 */

/** One win and the goal that decided it, by a player of ours. */
export type DecidedWin = {
  /** When the scorer came on, when we know the line-up and they did not start. */
  cameOn?: ScorerGoal['cameOn']
  id: string
  match: {
    competition: string
    date: string
    extraTime: boolean
    goalsAgainst: number
    goalsFor: number
    home: boolean
    neutral: boolean
    opponent: string
    round: string
    season: string
    stadium?: null | string
  }
  /** The minute of the goal, or `null` when we don't know it, which only a 1–0 can be. */
  minute: null | number
  penalty: boolean
  scorer: ReturnType<typeof scorerLine>
  stoppage: null | number
}

/** What the count needs of a match: the cards of a season and of all seasons both have it. */
export type WinMatch = Pick<
  AllTimeMatch,
  | 'competition'
  | 'extraTime'
  | 'goals'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'home'
  | 'matchDate'
  | 'neutral'
  | 'opponent'
  | 'round'
  | 'season'
  | 'stadium'
  | 'status'
>

/**
 * The rows of a table of match winners, a row for each of the given ones, with the wins under
 * it, the newest first. The list page gives every player who decided a win, each with the
 * years with the club (`seasonsOfPerson`, as the list of all scorers has them). The card of a
 * season gives its shared first five and no years. A win has the day with its year and
 * without the weekday, the competition, the match, with a link when it has a page
 * (`reportHrefs`, by season, competition and round), and the goal that decided it: its minute,
 * when we know it. A player who came on also has the minute of that (`cameOn`).
 */
export function matchWinnerRowsOf(
  { all, winsOf }: Pick<ReturnType<typeof matchWinnersOf>, 'all' | 'winsOf'>,
  seasonsOfPerson: ReadonlyMap<number, readonly string[]>,
  reportHrefs: ReadonlyMap<string, string>,
): TopScorersTableRow[] {
  const matchOf = ({ cameOn, match, minute, penalty, stoppage }: DecidedWin) => {
    const { competition, date, extraTime, goalsAgainst, goalsFor, home, neutral, opponent, round, season, stadium } =
      match
    const id = matchKey(season, competition, round)

    return {
      ...(cameOn === undefined
        ? {}
        : {
            cameOn: {
              minute: cameOn.minute,
              ...(cameOn.stoppageMinutes === null ? {} : { stoppageMinutes: cameOn.stoppageMinutes }),
            },
          }),
      competition,
      date,
      dateText: formatShortDay(date),
      extraTime,
      goals: [
        {
          penalty,
          ...(minute === null ? {} : { minute }),
          ...(stoppage === null ? {} : { stoppageMinutes: stoppage }),
        },
      ],
      goalsAgainst,
      goalsFor,
      home,
      href: reportHrefs.get(id),
      id,
      neutral,
      opponent,
      stadium,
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
 * The wins of the matches that count for the choice (`wins`), how many of them are by one goal
 * (`close`) and how many of those we can follow (`followed`), in how many of those an own goal
 * of the opponent decided, and the places of the players who decided a win (equal numbers
 * share a place, then the surname): every place, and the top five. `winsOf` has the wins of
 * every player by the id of a place, each the newest first.
 */
export function matchWinnersOf(matches: readonly WinMatch[], choice: CompetitionChoice) {
  const perPlayer = new Map<string, { goal: ScorerGoal; times: number }>()
  const decided: DecidedWin[] = []
  let wins = 0
  let close = 0
  let followed = 0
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

    if (goalsFor - goalsAgainst !== 1) {
      continue
    }

    close += 1

    const inOrder = goalsInOrder(match)

    if (inOrder === undefined) {
      continue
    }

    followed += 1

    // We won by one goal, so our goal fell at a level score when nobody scored after it.
    const goal = inOrder.at(-1)!

    if (!goal.ours) {
      continue
    }
    if (goal.ownGoal) {
      ownGoals += 1
      continue
    }

    const key = keyOf(goal)

    perPlayer.set(key, { goal, times: (perPlayer.get(key)?.times ?? 0) + 1 })
    decided.push({
      ...(goal.cameOn === undefined ? {} : { cameOn: goal.cameOn }),
      id: key,
      match: {
        competition: match.competition,
        date: match.matchDate,
        extraTime: match.extraTime,
        goalsAgainst,
        goalsFor,
        home: match.home,
        neutral: match.neutral,
        opponent: match.opponent,
        round: match.round,
        season: match.season,
        stadium: match.stadium,
      },
      minute: goal.minute,
      penalty: goal.penalty,
      scorer: scorerLine(goal),
      stoppage: goal.stoppageMinutes,
    })
  }

  const all = countPlaces(perPlayer, Number.POSITIVE_INFINITY)
  const top = cutTopPlaces(all, (place) => place.position)
  const newestFirst = decided.toSorted((a, b) => b.match.date.localeCompare(a.match.date))
  const winsOf = new Map<string, DecidedWin[]>(all.map((place) => [place.id, []]))

  for (const win of newestFirst) {
    winsOf.get(win.id)?.push(win)
  }

  return { all, close, followed, ownGoals, top, wins, winsOf }
}

/**
 * The goals of both clubs of a win by one goal in the order they were scored, or `undefined`
 * when we can't follow them: they don't add up to the result, or one has no minute. In a 1–0
 * there is only one goal, so it needs no minute.
 */
function goalsInOrder(match: WinMatch): ScorerGoal[] | undefined {
  const followable = isScoreCertain(match.goals, match) || (match.goals.length === 1 && goalsAddUp(match.goals, match))

  // The sort is stable, so goals at the same minute and added time stay in the order of the
  // report.
  return followable ? match.goals.toSorted(byClock) : undefined
}
