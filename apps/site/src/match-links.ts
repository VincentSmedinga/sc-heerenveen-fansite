import type { SearchableMatch } from '@fansite/db/match-search'

import type { CompetitionChoice } from './competition'

import { type MatchResult, resultOf } from './match-result'
import {
  type CompetitionValue,
  europeValues,
  type Filters,
  findMatches,
  matchCount,
  penaltyChoices,
  penaltyValueOf,
  searchHref,
} from './match-search'
import { nothing } from './match-search-start'

/**
 * The links of the theme pages to the matches behind a figure, in the search of matches. One
 * helper builds every address and counts the matches with the search's own code
 * (`findMatches`), so the number in a link is the number the search shows for the same
 * filters. A link that would find no match is left out, and a figure the search has no filter
 * for gets no link.
 */

/**
 * What a page counts: one season (every season when left out) and a competition choice, and on
 * the page of a club the matches against that `club` (its slug) alone.
 */
export type LinkScope = { club?: string | undefined; competition: CompetitionChoice; season?: string | undefined }

/** A link to the search, with the number of matches it finds. */
export type MatchLink = { count: number; href: string }

/** The links a card with figures can have, for the scope of its page. */
export type MatchLinks = {
  /** The matches without a goal against. */
  cleanSheets: () => MatchLink | undefined
  /** The matches under a referee, by the name the site shows. */
  referee: (name: string) => MatchLink | undefined
  /**
   * The matches that ended with exactly this score, our goals first, and that we won, drew or
   * lost as `outcome` says.
   */
  score: (ours: number, theirs: number, outcome: MatchResult) => MatchLink | undefined
  /** The matches at home or away. */
  venue: (venue: 'thuis' | 'uit') => MatchLink | undefined
}

/**
 * The competitions of the search for a choice of the page. The league is the Eredivisie and the
 * Eerste divisie, as `countsFor` has it, and `all` is no filter at all.
 */
const competitionsOf = (choice: CompetitionChoice): CompetitionValue[] =>
  choice === 'all'
    ? []
    : choice === 'league'
      ? ['eredivisie', 'eerste-divisie']
      : choice === 'playoffs'
        ? ['play-offs']
        : choice === 'cup'
          ? ['knvb-beker', 'johan-cruijff-schaal']
          : [...europeValues]

/** The filters of the scope of a page, with the choices of one figure added. */
export const filtersOf = ({ club, competition, season }: LinkScope, choices: Partial<Filters> = {}): Filters => ({
  ...nothing,
  club,
  competitions: competitionsOf(competition),
  from: season,
  to: season,
  ...choices,
})

/** The link for a figure, or nothing when the search would find no match. */
export function matchLink(
  all: readonly SearchableMatch[],
  scope: LinkScope,
  choices: Partial<Filters>,
): MatchLink | undefined {
  const filters = filtersOf(scope, choices)
  const count = findMatches(all, filters, undefined).length

  return count === 0 ? undefined : { count, href: searchHref(filters) }
}

/** The links of the cards of a page, which counts `all` within `scope`. */
export function matchLinksOf(all: readonly SearchableMatch[], scope: LinkScope): MatchLinks {
  return {
    cleanSheets: () => matchLink(all, scope, { theirs: 0 }),
    referee: (name) => matchLink(all, scope, { referee: name }),
    score: (ours, theirs, outcome) => scoreLink(all, scope, ours, theirs, outcome),
    venue: (venue) => matchLink(all, scope, { venues: [venue] }),
  }
}

/**
 * The link to the matches with this score and outcome. A shoot-out can give one score two
 * outcomes. Then the search asks for the shoot-outs that went this way, and for the matches
 * without one when they did too, so it finds the matches the card counts.
 */
function scoreLink(
  all: readonly SearchableMatch[],
  scope: LinkScope,
  ours: number,
  theirs: number,
  outcome: MatchResult,
): MatchLink | undefined {
  const withScore = findMatches(all, filtersOf(scope, { ours, theirs }), undefined)
  const counted = withScore.filter((match) => resultOf(match) === outcome)

  if (counted.length === 0) {
    return undefined
  }

  const values = new Set(counted.map(penaltyValueOf))
  const penalties =
    counted.length === withScore.length
      ? []
      : penaltyChoices.map(({ value }) => value).filter((value) => values.has(value))

  return matchLink(all, scope, { ours, penalties, theirs })
}

/**
 * The words of a link in a row of a table, after what the row shows: `Toon de 111 wedstrijden
 * met 0–0`, or `Toon de wedstrijd …` for one.
 */
export const showWords = ({ count }: MatchLink, what: string) =>
  `Toon ${count === 1 ? 'de wedstrijd' : `de ${matchCount(count)}`} ${what}`
