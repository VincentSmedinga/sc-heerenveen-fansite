import type { AssistMatch, SubstituteMatch } from '@fansite/db/match-records'
import type { PublicMatch } from '@fansite/db/queries'
import type { TopScorersTableGoal, TopScorersTableMatch } from '@fansite/design-system'

import { type CompetitionChoice, countsFor } from './competition'
import { byClock, goalsAddUp, isScoreCertain, scoresAfter } from './goal-score'
import { formatShortDay } from './match-format'
import { shootOutOf } from './match-result'
import { isPlayedWithScore, keyOf } from './matches'

/*
 * The matches under a row of a list of scorers that opens (`TopScorersTable`): the played
 * matches with a score in which the player scored for sc Heerenveen, the newest first, with per
 * goal the minute and, when it is certain, the score after it. The card Doelpuntenmakers has
 * them per scorer (the id of a row of `topScorersOf`), the card Invallers die scoorden per
 * substitute, with when the player came on (#2098), the card Strafschopnemers per penalty taker
 * and the card Assists per player, with the goals he gave the assist for (#2722).
 *
 * Within a season a competition and a round name one match (the unique index
 * `matches_season_competition_round_unique` of `matches`). The key and the link of a line rest
 * on that, so the matches given here are those of one season.
 */

/** What the lines need of a match of a season. */
export type ScorerMatch = Pick<
  PublicMatch,
  | 'competition'
  | 'extraTime'
  | 'goals'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'home'
  | 'matchDate'
  | 'neutral'
  | 'opponent'
  | 'penaltiesAgainst'
  | 'penaltiesFor'
  | 'round'
  | 'stadium'
  | 'status'
>

type ScorerGoalOfMatch = ScorerMatch['goals'][number]

/** What a goal needs for its line: the clock, who gets it and whether it was a penalty. */
type ToldGoal = Pick<ScorerGoalOfMatch, 'minute' | 'ours' | 'penalty' | 'stoppageMinutes'>

/** What the record of a player adds to the line of a match. */
type ToldMatch = Pick<TopScorersTableMatch, 'cameOn' | 'goals' | 'unplaced'>

/**
 * The matches in which a player gave an assist, the newest first, with the goals of those
 * assists as `substituteMatchesOf` gives the goals of a substitute. `assistMatches` are those
 * of the record figures, so the assists add up to the number on the card. Who scored is not
 * said, and an assist of which we don't know the goal (`unplaced`) has no goal at all.
 */
export function assistMatchesOf(
  assistMatches: readonly AssistMatch[],
  matches: readonly ScorerMatch[],
  recordHrefs: ReadonlyMap<string, string>,
): TopScorersTableMatch[] {
  return recordMatchesOf(assistMatches, matches, recordHrefs, (match, record) => {
    const inOrder = record.goals.toSorted(byClock)

    return {
      goals: toldGoals(
        match,
        inOrder,
        inOrder.filter((goal) => goal.assisted),
      ),
      ...(record.unplaced === undefined ? {} : { unplaced: record.unplaced }),
    }
  })
}

/**
 * The matches in which each scorer scored, by the id of the scorer (`keyOf`). An own goal is no
 * goal of the player, and a goal of the opponent is not his. A match that is not played or has
 * no score is left out (`isPlayedWithScore`), so these are the goals `topScorersOf` counts. The
 * address of a match comes from `recordHrefs`, by competition and round, and is left out when
 * the match has no page.
 *
 * The day has no weekday and always its year, also under a season that the page names.
 *
 * With `penaltiesOnly` it is only the penalties, for the card Strafschopnemers: each goal then
 * has no "str.", since the list is of penalties only.
 */
export function scorerMatchesOf(
  matches: readonly ScorerMatch[],
  choice: CompetitionChoice,
  recordHrefs: ReadonlyMap<string, string>,
  { penaltiesOnly = false }: { penaltiesOnly?: boolean } = {},
): Map<string, TopScorersTableMatch[]> {
  const perScorer = new Map<string, TopScorersTableMatch[]>()
  const newestFirst = matches
    .filter((match) => countsFor(match.competition, choice))
    .filter(isPlayedWithScore)
    .toSorted((a, b) => b.matchDate.localeCompare(a.matchDate))

  for (const match of newestFirst) {
    const { goalsAgainst, goalsFor } = match
    const inOrder = match.goals.toSorted(byClock)
    const goalsOf = new Map<string, ScorerGoalOfMatch[]>()

    const theirs = inOrder.filter(
      (candidate) => candidate.ours && !candidate.ownGoal && (!penaltiesOnly || candidate.penalty),
    )

    for (const goal of theirs) {
      goalsOf.set(keyOf(goal), [...(goalsOf.get(keyOf(goal)) ?? []), goal])
    }

    const href = recordHrefs.get(`${match.competition}|${match.round}`)

    for (const [id, goals] of goalsOf) {
      perScorer.set(id, [
        ...(perScorer.get(id) ?? []),
        {
          date: match.matchDate,
          dateText: formatShortDay(match.matchDate),
          extraTime: match.extraTime,
          goals: penaltiesOnly
            ? toldGoals(match, inOrder, goals).map((goal) => ({ ...goal, penalty: false }))
            : toldGoals(match, inOrder, goals),
          goalsAgainst,
          goalsFor,
          home: match.home,
          href,
          id: `${match.competition}|${match.round}`,
          neutral: match.neutral,
          opponent: match.opponent,
          stadium: match.stadium,
          ...shootOutOf(match),
        },
      ])
    }
  }

  return perScorer
}

/**
 * The matches in which a player scored after coming on, the newest first. `substituteMatches`
 * are those of the record figures of the player (`readPlayerRecordStats`), so the goals add up
 * to the number on the card; `matches` are the matches of the season, which give the day, the
 * opponent and the score. The score after a goal follows the same rule as under a top scorer.
 */
export function substituteMatchesOf(
  substituteMatches: readonly SubstituteMatch[],
  matches: readonly ScorerMatch[],
  recordHrefs: ReadonlyMap<string, string>,
): TopScorersTableMatch[] {
  return recordMatchesOf(substituteMatches, matches, recordHrefs, (match, record) => {
    const inOrder = record.goals.toSorted(byClock)
    const { cameOn } = record

    return {
      // Without a minute there is nothing to say about when he came on.
      ...(cameOn === null || cameOn.minute === null
        ? {}
        : {
            cameOn: {
              minute: cameOn.minute,
              ...(cameOn.stoppageMinutes === null ? {} : { stoppageMinutes: cameOn.stoppageMinutes }),
            },
          }),
      goals: toldGoals(
        match,
        inOrder,
        inOrder.filter((goal) => goal.scored),
      ),
    }
  })
}

/**
 * The goals of one player in one match, with what we know of each. The score after a goal
 * needs the rule of the page of a match (`isScoreCertain`, over the goals of both clubs). One
 * case is certain without minutes: no goal of the match has one, the opponent scored none and
 * every goal is this player's, so each of them made it one more.
 */
export function toldGoals<Goal extends ToldGoal>(
  match: Pick<ScorerMatch, 'goalsAgainst' | 'goalsFor' | 'home'>,
  inOrder: readonly Goal[],
  own: readonly Goal[],
): TopScorersTableGoal[] {
  const onlyOwnWithoutMinutes =
    goalsAddUp(inOrder, match) && inOrder.length === own.length && own.every((goal) => goal.minute === null)
  const scores = onlyOwnWithoutMinutes || isScoreCertain(inOrder, match) ? scoresAfter(inOrder, match.home) : undefined

  return inOrder.flatMap((goal, index) => {
    if (!own.includes(goal)) {
      return []
    }

    const { minute, penalty, stoppageMinutes } = goal
    const score = scores?.[index]

    return [
      {
        ...(minute === null ? {} : { minute }),
        ...(stoppageMinutes === null ? {} : { stoppageMinutes }),
        penalty,
        ...(score === undefined ? {} : { score }),
      },
    ]
  })
}

/** The lines of the matches of a player that the records name, the newest first. */
function recordMatchesOf<MatchData extends Pick<AssistMatch, 'competition' | 'round'>>(
  records: readonly MatchData[],
  matches: readonly ScorerMatch[],
  recordHrefs: ReadonlyMap<string, string>,
  told: (match: ScorerMatch & { goalsAgainst: number; goalsFor: number }, record: MatchData) => ToldMatch,
): TopScorersTableMatch[] {
  const perKey = new Map(records.map((record) => [`${record.competition}|${record.round}`, record]))

  return matches
    .filter(isPlayedWithScore)
    .toSorted((a, b) => b.matchDate.localeCompare(a.matchDate))
    .flatMap((match) => {
      const key = `${match.competition}|${match.round}`
      const record = perKey.get(key)

      return record === undefined
        ? []
        : [
            {
              ...told(match, record),
              date: match.matchDate,
              dateText: formatShortDay(match.matchDate),
              extraTime: match.extraTime,
              goalsAgainst: match.goalsAgainst,
              goalsFor: match.goalsFor,
              home: match.home,
              href: recordHrefs.get(key),
              id: key,
              neutral: match.neutral,
              opponent: match.opponent,
              stadium: match.stadium,
              ...shootOutOf(match),
            },
          ]
    })
}
