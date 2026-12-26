import { type Competition, competitions, europeanCompetitions } from '@fansite/db/schema'

import type { CareerGoal, CareerMatch, PlayerSeason, PlayerSeasonFacts } from './player-seasons'

import { seasonRanges } from './season-ranges'
import { cutTopPlaces, type TopCut } from './top-places'

/** A goal of his, with the match it was scored in. */
export type AsideGoal = CareerGoal

/** The club scored against most: the name as the newest match writes it, and its page. */
export type AsideOpponent = { goals: number; name: string; slug: string }

/** What the side column of the page of a player (#1086) shows, each part when we know it. */
export type PlayerAside = {
  /** Who gave him the most assists, with at least two. */
  assistGiver: undefined | { assists: number; name: string; slug: null | string }
  /**
   * The competitions with the goals (or, for a goalkeeper, the matches), when there are two or
   * more, the most first. Beside
   * the goals stand the matches from the line-ups (#2016), and `missing` names the seasons of
   * which we lack line-ups, as ranges.
   */
  competitions:
    | undefined
    | {
        missing?: string
        rows: readonly { competition: Competition; count: number; matches?: number }[]
        title: string
      }
  /** The matches in Europe, from the line-ups, and how many of them in the Champions League. */
  europe: undefined | { championsLeague: number; matches: number; partial: boolean }
  /**
   * The clubs he scored against at least twice, the most first (`all`), with those of the first
   * four places, cut as every top list (see `cutTopPlaces`), so a group on the edge that is too
   * large is `left` out of them.
   */
  opponents: TopCut<AsideOpponent> & { all: AsideOpponent[] }
}

const championsLeague: readonly Competition[] = ['Champions League']

/** How many places "Vaakst raak tegen" has, and how many goals a club needs to be in it. */
const opponentPlaces = 4
const minimumRepeats = 2

const byDay = (first: AsideGoal, second: AsideGoal) =>
  first.match.matchDate.localeCompare(second.match.matchDate) ||
  first.match.id - second.match.id ||
  (first.minute ?? 0) - (second.minute ?? 0)

/**
 * The side column of the page of a player, from his seasons and what was read with them. A part
 * we know nothing of is `undefined` (or empty) so the page leaves its card out.
 */
export function playerAsideOf(
  seasons: readonly PlayerSeason[],
  facts: Pick<PlayerSeasonFacts, 'assistGivers'>,
  goalkeeper: boolean,
): PlayerAside {
  const goals = seasons.flatMap((season) => season.goalMoments).sort(byDay)
  const matches = seasons.flatMap((season) => season.lineupMatches)
  const european = matches.filter((match) => europeanCompetitions.includes(match.competition))

  return {
    assistGiver: assistGiverOf(facts.assistGivers ?? []),
    competitions: competitionsOf(seasons, matches, goalkeeper),
    europe:
      european.length === 0
        ? undefined
        : {
            championsLeague: european.filter((match) => championsLeague.includes(match.competition)).length,
            matches: european.length,
            partial: seasons.some((season) => season.source !== 'lineups'),
          },
    opponents: opponentsOf(goals),
  }
}

/** Who gave him the most assists. With two on top of the list, none: we cannot say who. */
function assistGiverOf(givers: NonNullable<PlayerSeasonFacts['assistGivers']>): PlayerAside['assistGiver'] {
  const counts = new Map<string, { assists: number; name: string; slug: null | string }>()

  for (const { name, slug } of givers) {
    const key = slug ?? name

    counts.set(key, { assists: (counts.get(key)?.assists ?? 0) + 1, name, slug })
  }

  const [first, second] = [...counts.values()].sort((a, b) => b.assists - a.assists)

  return first === undefined || first.assists < minimumRepeats || first.assists === second?.assists ? undefined : first
}

/**
 * The goals of each competition (matches for a goalkeeper), the most first, none empty, or
 * nothing when there is only one competition. Beside
 * the goals stand the matches he played in that competition, from the line-ups we have (#2016).
 */
function competitionsOf(
  seasons: readonly PlayerSeason[],
  matches: readonly CareerMatch[],
  goalkeeper: boolean,
): PlayerAside['competitions'] {
  const counts = new Map<Competition, number>()
  const played = new Map<Competition, number>()

  for (const { competition } of matches) {
    played.set(competition, (played.get(competition) ?? 0) + 1)
  }

  if (goalkeeper) {
    for (const [competition, count] of played) {
      counts.set(competition, count)
    }
  } else {
    for (const season of seasons) {
      for (const [competition, count] of Object.entries(season.goalsByCompetition) as [Competition, number][]) {
        counts.set(competition, (counts.get(competition) ?? 0) + count)
      }
    }
  }

  const rows = competitions
    .flatMap((competition) => {
      const count = counts.get(competition) ?? 0

      return count > 0 ? [{ competition, count, ...(goalkeeper ? {} : { matches: played.get(competition) ?? 0 }) }] : []
    })
    .sort((first, second) => second.count - first.count)

  // One competition would only repeat the total (#2608).
  if (rows.length < 2) {
    return undefined
  }
  if (goalkeeper) {
    return { rows, title: 'Wedstrijden per competitie' }
  }

  // Only a season with a line-up of every match counts all his matches. With no match known in
  // any row there is no line of matches, so nothing to say about them.
  const missing = rows.some(({ matches }) => (matches ?? 0) > 0)
    ? seasons.filter((season) => season.source !== 'lineups').map((season) => season.season)
    : []

  return {
    ...(missing.length === 0 ? {} : { missing: seasonRanges(missing) }),
    rows,
    title: 'Doelpunten per competitie',
  }
}

/** The clubs he scored against at least twice, the most first, and the top four (#2611). */
function opponentsOf(goals: readonly AsideGoal[]): PlayerAside['opponents'] {
  const clubs = new Map<string, AsideOpponent>()

  // The goals run oldest first, so the name that stays is the one of the newest match.
  for (const { match } of goals) {
    if (match.clubSlug === undefined) {
      continue
    }

    clubs.set(match.clubSlug, {
      goals: (clubs.get(match.clubSlug)?.goals ?? 0) + 1,
      name: match.opponent,
      slug: match.clubSlug,
    })
  }

  const ranked = [...clubs.values()]
    .filter((club) => club.goals >= minimumRepeats)
    .sort((first, second) => second.goals - first.goals || first.name.localeCompare(second.name, 'nl'))

  const top = cutTopPlaces(ranked, (club) => ranked.findIndex((other) => other.goals === club.goals) + 1, {
    places: opponentPlaces,
  })

  return { ...top, all: ranked }
}
