import { type CompetitionChoice, competitionMembers, countsFor, optionsOf } from './competition'
import { type CareerMatch, everyScorer, type PlayerSeasonFacts } from './player-seasons'

/**
 * The lists of a player (#2525): per season, the newest first, the matches in which he did one
 * thing, with what he did in each. The page of his goals is the first of them; the other kinds
 * (#2526) use the same shapes.
 */

/** One goal of his, as the page shows it under its match. */
export type ListedGoal = {
  minute: number | undefined
  penalty: boolean
  stoppage: number | undefined
}

/** A season on a list of a player, with its matches, the newest first. */
export type PlayerListSeason<Event> = {
  /** How many events the season has on this page. */
  count: number
  /** Whether we don't know everything of the season, so its card says so. */
  incomplete: boolean
  matches: { events: Event[]; match: CareerMatch }[]
  season: string
}

/** His goals for us, without own goals, in the seasons of his rows: as Per seizoen counts. */
function hisGoals(facts: PlayerSeasonFacts) {
  const seasons = new Set(facts.players.map((row) => row.season))

  return facts.goals.filter((goal) => seasons.has(goal.season))
}

/** Whether he has a page of goals: at least one goal of his for us that we know of. */
export const hasGoalsPage = (facts: PlayerSeasonFacts) => hisGoals(facts).length > 0

/**
 * The matches of a season with what he did in each, the newest match first: the events of one
 * match stay together, in the order `sort` gives.
 */
export function byMatch<Event>(
  found: readonly { event: Event; match: CareerMatch }[],
  sort: (first: Event, second: Event) => number = () => 0,
): PlayerListSeason<Event>['matches'] {
  const matches = new Map<number, { events: Event[]; match: CareerMatch }>()

  for (const { event, match } of found) {
    const entry = matches.get(match.id) ?? { events: [], match }

    entry.events.push(event)
    matches.set(match.id, entry)
  }

  return [...matches.values()]
    .map((entry) => ({ ...entry, events: entry.events.sort(sort) }))
    .sort(
      (first, second) =>
        second.match.matchDate.localeCompare(first.match.matchDate) || second.match.id - first.match.id,
    )
}

/** The choices of the switch of the page: `all` and the competitions he scored in. */
export function goalCompetitionOptions(facts: PlayerSeasonFacts): CompetitionChoice[] {
  const goals = hisGoals(facts)

  return optionsOf(
    (['league', 'playoffs', 'cup', 'europe'] as const).filter((choice) =>
      goals.some(({ competition }) => countsFor(competition, choice)),
    ),
  )
}

/** The clock order of events with a minute; one without a minute comes last. */
export const byClock = (
  first: { minute: number | undefined; stoppage: number | undefined },
  second: { minute: number | undefined; stoppage: number | undefined },
) => (first.minute ?? Infinity) - (second.minute ?? Infinity) || (first.stoppage ?? 0) - (second.stoppage ?? 0)

/**
 * The seasons of the page of his goals. A season with a goal of his is there, and so is a
 * season in which we don't know the maker of every goal of ours, also without a goal of his. A
 * season we know whole without one is not. With a competition chosen, only the gaps in its
 * matches make a season incomplete.
 */
export function goalSeasonsOf(
  facts: PlayerSeasonFacts,
  choice: CompetitionChoice = 'all',
): PlayerListSeason<ListedGoal>[] {
  const only = competitionMembers(choice)
  const goals = hisGoals(facts).filter(({ competition }) => countsFor(competition, choice))
  const seasons = [...new Set(facts.players.map((row) => row.season))].sort().reverse()

  return seasons.flatMap((season) => {
    const counts = facts.matchCounts.find((row) => row.season === season)
    const incomplete =
      counts !== undefined &&
      !everyScorer(counts) &&
      (only === undefined || (counts.gapCompetitions ?? []).some((competition) => only.includes(competition)))
    const found = goals.filter((goal) => goal.season === season)
    const matches = byMatch(
      found.map(({ match, minute, penalty, stoppage }) => ({
        event: { minute: minute ?? undefined, penalty: penalty === true, stoppage: stoppage ?? undefined },
        match,
      })),
      byClock,
    )

    return found.length === 0 && !incomplete ? [] : [{ count: found.length, incomplete, matches, season }]
  })
}
