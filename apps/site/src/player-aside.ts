import { type Competition, competitions, europeanCompetitions, type PlayerPosition } from '@fansite/db/schema'

import type { CareerGoal, CareerMatch, PlayerSeason, PlayerSeasonFacts } from './player-seasons'

import { keepsCleanSheets } from './player-lists'
import { seasonRanges } from './season-ranges'
import { cutTopPlaces, type TopCut } from './top-places'

/** A goal of his, with the match it was scored in. */
export type AsideGoal = CareerGoal

/**
 * A club of the card about the opponents: how often he scored against it, or kept a clean
 * sheet against it, the name as the newest match writes it, and its page.
 */
export type AsideOpponent = { count: number; name: string; slug: string }

/** What the side column of the page of a player (#1086) shows, each part when we know it. */
export type PlayerAside = {
  /** Who gave him the most assists, with at least two. */
  assistGiver: undefined | { assists: number; name: string; slug: null | string }
  /**
   * The competitions with the goals or the clean sheets (`counts`), when there are two or
   * more, the most first. Beside each number stand the matches from the line-ups (#2016), and
   * `missing` names the seasons of which we lack line-ups, as ranges.
   */
  competitions:
    | undefined
    | {
        missing?: string
        rows: readonly { competition: Competition; count: number; matches: number }[]
      }
  /**
   * What the cards about the competitions and the opponents count: the clean sheets for a
   * goalkeeper and a defender (#2796, see `keepsCleanSheets`), else his goals.
   */
  counts: 'cleanSheets' | 'goals'
  /** The matches in Europe, from the line-ups, and how many of them in the Champions League. */
  europe: undefined | { championsLeague: number; matches: number; partial: boolean }
  /**
   * The clubs he scored against (or kept a clean sheet against) at least twice, the most first
   * (`all`), with those of the first four places, cut as every top list (see `cutTopPlaces`),
   * so a group on the edge that is too large is `left` out of them. `missing` is only there for
   * the clean sheets.
   */
  opponents: TopCut<AsideOpponent> & { all: AsideOpponent[]; missing?: string }
}

const championsLeague: readonly Competition[] = ['Champions League']

/**
 * How many places "Vaakst raak tegen" and "Vaakst de nul tegen" have, and how often a club
 * has to count to be in them.
 */
const opponentPlaces = 4
const minimumRepeats = 2

const byMatchDay = (first: CareerMatch, second: CareerMatch) =>
  first.matchDate.localeCompare(second.matchDate) || first.id - second.id

const byDay = (first: AsideGoal, second: AsideGoal) =>
  first.match.matchDate.localeCompare(second.match.matchDate) ||
  first.match.id - second.match.id ||
  (first.minute ?? 0) - (second.minute ?? 0)

/**
 * The seasons of which we lack line-ups, as ranges, or undefined when we have all of them: only
 * a season with a line-up of every match counts all his matches.
 */
export function missingSeasonsOf(seasons: readonly PlayerSeason[]) {
  const incomplete = seasons.filter((season) => season.source !== 'lineups').map((season) => season.season)

  return incomplete.length === 0 ? undefined : seasonRanges(incomplete)
}

/**
 * The side column of the page of a player, from his seasons and what was read with them. A part
 * we know nothing of is `undefined` (or empty) so the page leaves its card out.
 */
export function playerAsideOf(
  seasons: readonly PlayerSeason[],
  facts: Pick<PlayerSeasonFacts, 'assistGivers'>,
  line: PlayerPosition | undefined,
): PlayerAside {
  const counts = keepsCleanSheets(line) ? 'cleanSheets' : 'goals'
  const goals = seasons.flatMap((season) => season.goalMoments).sort(byDay)
  const matches = seasons.flatMap((season) => season.lineupMatches)
  const european = matches.filter((match) => europeanCompetitions.includes(match.competition))
  const sheets = seasons.flatMap((season) => season.cleanSheetMatches).sort(byMatchDay)
  const counted = counts === 'cleanSheets' ? sheets : goals.map(({ match }) => match)
  const missing = missingSeasonsOf(seasons)

  return {
    assistGiver: assistGiverOf(facts.assistGivers ?? []),
    competitions: competitionsOf(
      counts === 'cleanSheets' ? matchesByCompetition(sheets) : goalsByCompetition(seasons),
      matches,
      missing,
    ),
    counts,
    europe:
      european.length === 0
        ? undefined
        : {
            championsLeague: european.filter((match) => championsLeague.includes(match.competition)).length,
            matches: european.length,
            partial: seasons.some((season) => season.source !== 'lineups'),
          },
    opponents: {
      ...opponentsOf(counted),
      ...(counts === 'cleanSheets' && missing !== undefined ? { missing } : {}),
    },
  }
}

/** A number of each competition, added up. */
function addUp(numbers: Iterable<readonly [Competition, number]>) {
  const totals = new Map<Competition, number>()

  for (const [competition, number] of numbers) {
    totals.set(competition, (totals.get(competition) ?? 0) + number)
  }

  return totals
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

const matchesByCompetition = (matches: readonly CareerMatch[]) =>
  addUp(matches.map(({ competition }) => [competition, 1] as const))

const goalsByCompetition = (seasons: readonly PlayerSeason[]) =>
  addUp(seasons.flatMap((season) => Object.entries(season.goalsByCompetition) as [Competition, number][]))

/**
 * His goals or clean sheets of each competition (`counts`), the most first, none empty, or
 * nothing when there is only one competition. Beside each number stand the matches he played
 * in that competition, from the line-ups we have (#2016).
 */
function competitionsOf(
  counts: ReadonlyMap<Competition, number>,
  matches: readonly CareerMatch[],
  missing: string | undefined,
): PlayerAside['competitions'] {
  const played = matchesByCompetition(matches)
  const rows = competitions
    .flatMap((competition) => {
      const count = counts.get(competition) ?? 0

      return count > 0 ? [{ competition, count, matches: played.get(competition) ?? 0 }] : []
    })
    .sort((first, second) => second.count - first.count)

  // One competition would only repeat the total (#2608).
  if (rows.length < 2) {
    return undefined
  }

  // With no match known in any row there is no line of matches, so nothing to say about them.
  return {
    ...(missing === undefined || rows.every((row) => row.matches === 0) ? {} : { missing }),
    rows,
  }
}

/**
 * The clubs he scored or kept a clean sheet against at least twice (`counted` has a match for
 * each goal or clean sheet, the oldest first), the most first, and the top four (#2611).
 */
function opponentsOf(counted: readonly CareerMatch[]): PlayerAside['opponents'] {
  const clubs = new Map<string, AsideOpponent>()

  // The matches run oldest first, so the name that stays is the one of the newest match.
  for (const match of counted) {
    if (match.clubSlug === undefined) {
      continue
    }

    clubs.set(match.clubSlug, {
      count: (clubs.get(match.clubSlug)?.count ?? 0) + 1,
      name: match.opponent,
      slug: match.clubSlug,
    })
  }

  const ranked = [...clubs.values()]
    .filter((club) => club.count >= minimumRepeats)
    .sort((first, second) => second.count - first.count || first.name.localeCompare(second.name, 'nl'))

  const top = cutTopPlaces(ranked, (club) => ranked.findIndex((other) => other.count === club.count) + 1, {
    places: opponentPlaces,
  })

  return { ...top, all: ranked }
}
