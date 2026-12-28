import type { PlayerReportStats } from '@fansite/db/match-reports'
import type { PublicMatch } from '@fansite/db/queries'
import type { PlayerGoalsRow } from '@fansite/design-system'

import { formatNumber } from '@fansite/design-system/number'

import type { CompetitionChoice } from './competition'

import { missingData } from './DataLine'
import { keyOf as goalKeyOf, type ScorerGoal, scorersCoverage, sortedScorersOf, topScorersOf } from './matches'
import {
  cardsOf,
  cardsPartly,
  hrefOf,
  nameOf,
  type ReportFigures,
  sortNameOf,
  unknownCardsNote,
} from './report-figures'

export type SeasonPlayerRow = PlayerGoalsRow & {
  red: number
  /** What a table sorts the name on: the family name without its prefix. */
  sortName: string
  yellow: number
}

/**
 * The players of a season of which we have no line-ups in the competitions of the choice:
 * whoever scored, by the goals of the matches, and whoever got a card (`players`, from the
 * figures of that choice, see `withUnreportedCards`), the most goals first. `cards` says
 * whether any of them has a card, without which the table has no columns for them.
 */
export function playersWithoutLineUps(
  matches: PublicMatch[],
  players: readonly PlayerReportStats[],
  competition: CompetitionChoice,
): { cards: boolean; rows: SeasonPlayerRow[] } {
  const carded = new Map(
    players
      .filter((stats) => stats.redCards + stats.yellowCards > 0)
      .toSorted((a, b) => sortNameOf(a).localeCompare(sortNameOf(b), 'nl'))
      .map((stats) => [keyOf({ ...nameOf(stats), ...hrefOf(stats) }), stats]),
  )
  const scorers = sortedScorersOf(matches, competition).map((scorer): SeasonPlayerRow => {
    const key = keyOf(scorer)
    const found = carded.get(key)

    carded.delete(key)

    return {
      givenName: scorer.givenName,
      goals: scorer.goals,
      href: scorer.href,
      id: scorer.id,
      sortName: scorer.sortName,
      surname: scorer.surname,
      ...(found === undefined ? { red: 0, yellow: 0 } : cardsOf(found)),
    }
  })
  const others = [...carded.values()].map((stats): SeasonPlayerRow => ({
    goals: 0,
    id: stats.playerId,
    sortName: sortNameOf(stats),
    ...cardsOf(stats),
    ...nameOf(stats),
    ...hrefOf(stats),
  }))
  const rows = [...scorers, ...others]

  return { cards: rows.some(({ red, yellow }) => red + yellow > 0), rows }
}

/** Whether the choice has a line-up of some of its played matches and not of all (#2834). */
export const lineUpsPartly = ({ known, played }: Pick<ReportFigures, 'known' | 'played'>) => known > 0 && known < played

/**
 * The sentences under a table that counts the goals and cards of every match and the other
 * figures of the matches with a line-up (#2834): what counts what, and what we don't know.
 */
export function partlyLineUpSentences(
  figures: Pick<ReportFigures, 'known' | 'played' | 'unreported'>,
  matches: PublicMatch[],
  competition: CompetitionChoice,
): string[] {
  const coverage = scorersCoverage(matches, competition)

  return [
    `Doelpunten en kaarten tellen ook de wedstrijden zonder opstelling. De andere cijfers komen uit ${formatNumber(figures.known)} van de ${formatNumber(figures.played)} wedstrijden, die met een opstelling.`,
    missingData(coverage.known, coverage.played, 'de doelpuntenmakers'),
    cardsPartly(figures) ? unknownCardsNote : undefined,
  ].filter((sentence) => sentence !== undefined)
}

/**
 * The figures with the goals of every match of the choice (`everyGoal`, #2834), counted as the
 * pages Doelpunten count them (`topScorersOf`), when the choice has line-ups of only some of
 * its matches; otherwise the figures as they are. A scorer without a report gets an entry
 * without a match, a goal of the reports or a minute, so no figure of the reports changes.
 */
export function withEveryGoal(
  figures: ReportFigures,
  matches: PublicMatch[],
  competition: CompetitionChoice,
): ReportFigures {
  if (!lineUpsPartly(figures)) {
    return figures
  }

  // The goals by the key that `topScorersOf` puts a row under.
  const goalsByKey = new Map<string, ScorerGoal>()
  const playersByKey = new Map<string, Set<number>>()

  for (const goal of matches.flatMap((match) => match.goals).filter((goal) => goal.ours && !goal.ownGoal)) {
    const key = goalKeyOf(goal)

    goalsByKey.set(key, goal)

    if (goal.playerId !== null) {
      playersByKey.set(key, (playersByKey.get(key) ?? new Set()).add(goal.playerId))
    }
  }

  const players = [...figures.players]
  const everyGoal = new Map<number, number>()

  for (const [index, scorer] of topScorersOf(matches, competition).entries()) {
    const ids = playersByKey.get(scorer.id)
    let found =
      players.find((stats) => ids?.has(stats.playerId)) ??
      players.find((stats) => scorer.href !== undefined && hrefOf(stats).href === scorer.href)

    if (found === undefined) {
      const goal = goalsByKey.get(scorer.id)!

      // Below zero is no `playerId`, for a goal without one.
      found = scorerWithoutReport(goal, goal.playerId ?? -1 - index)
      players.push(found)
    }

    everyGoal.set(found.playerId, (everyGoal.get(found.playerId) ?? 0) + scorer.goals)
  }

  return { ...figures, everyGoal, players }
}

const scorerWithoutReport = (goal: ScorerGoal, playerId: number): PlayerReportStats => ({
  assistMatches: [],
  assists: 0,
  cleanSheets: 0,
  goals: 0,
  goalsWithoutAssist: 0,
  matches: 0,
  minutes: 0,
  name: goal.player,
  penalties: 0,
  personFamilyName: goal.personFamilyName,
  personFamilyNamePrefix: goal.personFamilyNamePrefix,
  personGivenName: goal.personGivenName,
  personLine: null,
  personSlug: goal.personSlug,
  playerId,
  redCards: 0,
  starts: 0,
  substitutedOff: 0,
  substituteGoals: 0,
  substituteMatches: [],
  substitutions: 0,
  wholeMatches: 0,
  yellowCards: 0,
})

/** What tells that a scorer and a player with a card are one: the page, or else the name. */
const keyOf = ({ givenName, href, surname }: Pick<PlayerGoalsRow, 'givenName' | 'href' | 'surname'>) =>
  href ?? `${givenName ?? ''} ${surname}`.trim()
