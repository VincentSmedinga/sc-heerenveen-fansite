import type { PlayerRecordStats } from '@fansite/db/match-records'
import type { listSeasonRoster } from '@fansite/db/queries'

import { type CompetitionChoice, competitionWords } from './competition'
import { playerHref } from './player-address'
import { compareByName, nameOrderOf, type NameParts } from './player-name'
import { listedPlayers, nameOf, type RecordFigures } from './record-figures'
import { shownPlayers, type SquadSources } from './season-squad'

// Who did not play, for the sentence under the tables with the figures of a whole squad
// (#2606): those tables have no rows of zeros, so the players without a match stand below.

/** A row of `players` of the season, with whether we know a goal of the player. */
export type RosterPlayer = Awaited<ReturnType<typeof listSeasonRoster>>[number]

/** The rows of a season and how sure we are of its squad (see `findSquadCompleteness`). */
export type SeasonRoster = {
  completeness: (SquadSources & { level: string }) | undefined
  players: RosterPlayer[]
}

/** The sentence: what it starts with and the players, in the order of the family name. */
export type WithoutMatches = {
  players: (NameParts & { href?: string; key: string })[]
  start: string
}

/** A player of the season, from the squad or from the records. */
type Candidate = Pick<
  PlayerRecordStats,
  'name' | 'personFamilyName' | 'personFamilyNamePrefix' | 'personGivenName' | 'personSlug'
> & { id: number; keeper: boolean }

/** What tells a player: the row of `players`, and the person when there is one. */
const keysOf = ({ id, personSlug }: { id: number; personSlug: null | string }) =>
  personSlug === null ? [`#${id}`] : [`#${id}`, personSlug]

/**
 * The players of the season without a match in the competitions of the choice: the squad as the
 * card Selectie counts it (none when we don't know the squad) and everybody else in a record
 * that counts, in any competition. Somebody of whom we know a match, a goal or a card in the
 * choice is left out, also a goal in a match without a line-up. `figures` are those of the
 * choice and `season` those of the whole season. It is undefined when nobody is left, and
 * without a line-up in the choice. With a line-up of every played match the sentence says they
 * played no match, otherwise that we don't know their matches.
 */
export function playersWithoutMatches({
  competition,
  competitions,
  current,
  figures,
  keepersOnly = false,
  roster,
  season,
}: {
  competition: CompetitionChoice
  /** The competitions of the matches of the season, which name the league. */
  competitions: readonly string[]
  /** Whether the season is the running one: then they have no match yet. */
  current: boolean
  figures: Pick<RecordFigures, 'everyGoal' | 'known' | 'played' | 'players' | 'unrecorded'>
  /** Only the goalkeepers, for the card Doelmannen. */
  keepersOnly?: boolean
  roster: SeasonRoster
  season: Pick<RecordFigures, 'players'>
}): undefined | WithoutMatches {
  if (figures.known === 0) {
    return undefined
  }

  const { completeness } = roster
  const squad =
    completeness === undefined || completeness.level === 'onbekend'
      ? []
      : shownPlayers(
          roster.players.filter((player) => player.tookPart),
          completeness,
        )
  const candidates: Candidate[] = [
    ...squad.map((player) => ({ ...player, keeper: player.position === 'doelman' })),
    ...season.players.map((player) => ({ ...player, id: player.playerId, keeper: player.personLine === 'doelman' })),
  ]
  const slugOf = new Map(roster.players.map((player) => [player.id, player.personSlug]))
  const seen = new Set([
    // A player with a card of a match without a record did play.
    // So did one with a goal or a card in a match without a line-up (#2834).
    ...[
      ...listedPlayers(figures.players, figures.everyGoal),
      ...figures.players.filter((player) => figures.unrecorded?.carded.has(player.playerId) === true),
    ].flatMap((player) =>
      keysOf({ id: player.playerId, personSlug: player.personSlug ?? slugOf.get(player.playerId) ?? null }),
    ),
    ...roster.players.filter((player) => player.scored).flatMap(keysOf),
  ])
  const keepers = new Set(candidates.filter((player) => player.keeper).flatMap(keysOf))
  const listed: Candidate[] = []

  for (const candidate of candidates) {
    const keys = keysOf(candidate)

    if (keys.some((key) => seen.has(key)) || (keepersOnly && !keys.some((key) => keepers.has(key)))) {
      continue
    }

    keys.forEach((key) => seen.add(key))
    listed.push(candidate)
  }

  if (listed.length === 0) {
    return undefined
  }

  const where = competition === 'all' ? '' : ` in ${competitionWords(competition, competitions)}`
  const yet = current ? 'nog ' : ''
  const start =
    figures.known === figures.played
      ? `${current ? 'Nog geen' : 'Geen'} wedstrijden${where}:`
      : `Van deze spelers kennen we ${yet}geen wedstrijden${where}:`

  return {
    players: listed
      .toSorted(
        (a, b) => compareByName(nameOrderOf(a, a.name), nameOrderOf(b, b.name)) || a.name.localeCompare(b.name, 'nl'),
      )
      .map((player) => {
        const href = playerHref(player.personSlug)

        return { ...nameOf(player), ...(href === undefined ? {} : { href }), key: keysOf(player)[0]! }
      }),
    start,
  }
}
