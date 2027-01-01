import type { MatchStatus } from '@fansite/db/schema'
import type { StandoutResultsCell, StandoutResultsTableRow } from '@fansite/design-system'

import { normaliseClubName } from '@fansite/db/clubs'
import { homeFirst } from '@fansite/design-system/score'

import { clubKeysOf } from './club-keys'
import { reasonOf } from './errors'
import { type MatchResult, resultOf } from './match-result'
import { getAllMatches, type MatchData } from './matches'
import { getClubLastWins } from './opponents'
import { logFailedPart } from './part-failure'
import { getNameBook } from './season-names'

const oursKey = normaliseClubName('sc Heerenveen')

/** One league match of ours in a season, with the names of the club it was against. */
export type StandoutMatch = {
  goalsAgainst: null | number
  goalsFor: null | number
  home: boolean
  /** The names of the club, normalised (see `clubKeysOf`). */
  keys: ReadonlySet<string>
  status: MatchStatus
}

/**
 * The rows of the card Opvallende uitslagen for the season of `data`, in the order of its
 * standings (in the current season those of now, over the whole season), or undefined when the
 * season has no card (see `standoutRowsOf`). Only the league of the standings counts. When the
 * matches or the clubs can't be read, the page has no card and the error is logged.
 */
export async function getStandoutRows(data: MatchData): Promise<StandoutResultsTableRow[] | undefined> {
  const competition = data.standings[0]?.competition

  if (competition === undefined) {
    return undefined
  }

  try {
    const [all, clubs, book] = await Promise.all([getAllMatches(), getClubLastWins(), getNameBook()])
    // The standings show the name of the list, so the names of a list are names of the club
    // here, whether or not saving the list put them in `club_names`.
    const named = clubs.map((club) => ({ ...club, otherNames: [...club.otherNames, ...book.listNamesOf(club.id)] }))

    return standoutRowsOf(data.standings, standoutMatchesOf(data.season, competition, all, named))
  } catch (error) {
    logFailedPart(`Could not read the matches for the card Opvallende uitslagen: ${reasonOf(error)}`)

    return undefined
  }
}

/** The rule of `isStandout` in the words of the legend of the card (#2546). */
export const standoutLegend = 'opvallend: winst 5+ plekken hoger, verlies 5+ lager, gelijk bij 8+ verschil'

/**
 * Whether a result stands out from the places of the two clubs: a win against a club 5 or more
 * places above us, a loss against a club 5 or more places below us, or a draw against a club 8
 * or more places above or below us. `theirs` and `ours` are the places in the standings, the
 * final ones or those of now.
 */
export function isStandout(result: MatchResult, theirs: number, ours: number): boolean {
  const difference = theirs - ours

  return result === 'win' ? difference <= -5 : result === 'loss' ? difference >= 5 : Math.abs(difference) >= 8
}

/**
 * The league matches of the season of `data` with the names of their clubs: each club has the
 * names of `clubKeysOf`, from its name, its other spellings and the opponent of every match
 * against it. The names of its own list are among its other spellings: saving the list puts
 * them there, and `getStandoutRows` adds them too. The standings show the name that the club
 * had that season (see `nameBookOf`), which is one of these names. A match without a club has
 * only its own opponent.
 */
export function standoutMatchesOf(
  season: string,
  competition: string,
  all: readonly {
    clubName: null | string
    clubSlug: null | string
    competition: string
    goalsAgainst: null | number
    goalsFor: null | number
    home: boolean
    opponent: string
    season: string
    status: MatchStatus
  }[],
  clubs: readonly { name: string; otherNames: readonly string[]; slug: null | string }[],
): StandoutMatch[] {
  const opponents = new Map<string, { opponent: string }[]>()

  for (const match of all) {
    if (match.clubSlug !== null) {
      opponents.set(match.clubSlug, [...(opponents.get(match.clubSlug) ?? []), { opponent: match.opponent }])
    }
  }

  const keysOf = (match: (typeof all)[number]) => {
    const club = clubs.find((candidate) => candidate.slug !== null && candidate.slug === match.clubSlug)

    return match.clubSlug === null
      ? new Set([normaliseClubName(match.opponent)])
      : clubKeysOf({
          club: { name: club?.name ?? match.clubName ?? match.opponent, otherNames: [...(club?.otherNames ?? [])] },
          matches: opponents.get(match.clubSlug) ?? [],
          names: [],
        })
  }

  return all
    .filter((match) => match.season === season && match.competition === competition)
    .map((match) => ({
      goalsAgainst: match.goalsAgainst,
      goalsFor: match.goalsFor,
      home: match.home,
      keys: keysOf(match),
      status: match.status,
    }))
}

/**
 * The rows of the card Opvallende uitslagen: every club of the standings in their order, our
 * own row at our place, and for every other club our match at home and away. A match belongs
 * to the club of a row when the name of the row is one of the names of the club of the match.
 * The card is there only when every other club has exactly one match at home and one away, and
 * every match belongs to exactly one club; otherwise, or without the standings or our own row
 * in them, the result is undefined: no card. A match that is still to come or was called off
 * counts as a match.
 */
export function standoutRowsOf(
  standings: readonly { club: string; position: number }[],
  matches: readonly StandoutMatch[],
): StandoutResultsTableRow[] | undefined {
  const ours = standings.find((row) => normaliseClubName(row.club) === oursKey)

  if (ours === undefined) {
    return undefined
  }

  const claimed = new Set<StandoutMatch>()
  const rows: StandoutResultsTableRow[] = []

  for (const row of standings) {
    if (row === ours) {
      rows.push({ club: row.club, own: true, position: row.position })
      continue
    }

    const key = normaliseClubName(row.club)
    const against = matches.filter((match) => match.keys.has(key))
    const home = against.filter((match) => match.home)
    const away = against.filter((match) => !match.home)

    if (home.length !== 1 || away.length !== 1 || against.some((match) => claimed.has(match))) {
      return undefined
    }

    for (const match of against) {
      claimed.add(match)
    }

    rows.push({
      away: cellOf(away[0]!, row.position, ours.position),
      club: row.club,
      home: cellOf(home[0]!, row.position, ours.position),
      position: row.position,
    })
  }

  return claimed.size === matches.length ? rows : undefined
}

/**
 * The cell of one match: the score as it was played, home club first, with the mark when it
 * stands out; `not-played` for a match that was called off for good, and `to-play` for one that
 * is still to come. A match is never marked without a score.
 */
function cellOf(match: StandoutMatch, theirs: number, ours: number): StandoutResultsCell {
  const { goalsAgainst, goalsFor, home, status } = match

  if (status === 'cancelled') {
    return 'not-played'
  }

  if (status !== 'played' || goalsFor === null || goalsAgainst === null) {
    return 'to-play'
  }

  const standout = isStandout(resultOf({ goalsAgainst, goalsFor }), theirs, ours)
  const [homeGoals, awayGoals] = homeFirst(home, goalsFor, goalsAgainst)

  return standout ? { awayGoals, homeGoals, standout } : { awayGoals, homeGoals }
}
