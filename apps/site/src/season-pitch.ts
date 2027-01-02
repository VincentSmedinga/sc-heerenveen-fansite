import type { LineUpMatch, LineUpPlayer, SeasonLineUps } from '@fansite/db/match-records'
import type { Competition } from '@fansite/db/schema'
import type { PitchPlaceName, PlaceContenders, SeasonPitchPlace, SeasonPitchStarter } from '@fansite/design-system'
import type { ComponentProps } from 'react'

import { parseFormation } from '@fansite/design-system'
import { lineUpSize } from '@fansite/shared/match-record'

import { type CompetitionChoice, competitionChoices, countsFor, leagueLabel } from './competition'
import { pitchNameOf } from './match-page'
import { leadOfNamesake } from './player-name'
import { nameOfPlayer } from './record-view'

// What the card "Basisspelers per positie" of Spelers › Speeltijd shows (#2074): who began a
// match at each place of the formation, counted from the line-ups of one season.

/** With fewer counted matches than this there is no pitch. */
export const fewestMatches = 5

/** A place has competition when nobody began this share of its matches there, or more. */
const settledShare = 0.75

/** A second name shows when he began at least one in this many of the matches. */
const secondNameShare = 5

export type SeasonPitchFigures = {
  /** The line under the heading: the season and the matches it counts. */
  line: string
  /** Absent when too few matches of the chosen competition count. */
  pitch?:
    | undefined
    | {
        /** The places with competition, and the players of the other places. */
        contenders: Pick<ComponentProps<typeof PlaceContenders>, 'places' | 'settled'>
        formation: string
        matches: number
        places: SeasonPitchPlace[]
      }
}

/** A match whose line-up counts, with the formation as the pitch draws it. */
type CountedMatch = LineUpMatch & { formation: string }

/** The match with its formation when its line-up counts, and otherwise nothing. */
function counted(match: LineUpMatch): CountedMatch[] {
  const rows = parseFormation(match.formation)

  // Eleven of ours in the line-up is the rule of `countsForPlayers`.
  return !match.placesUnknown && rows !== null && match.players.length === lineUpSize
    ? [{ ...match, formation: rows.join('-') }]
    : []
}

/**
 * The matches in the formation that was used most. With as many of two, that of the latest
 * match. The matches are in the order they were played.
 */
function inMostUsed(matches: readonly CountedMatch[]): CountedMatch[] {
  const uses = new Map<string, number>()

  for (const match of matches) {
    uses.set(match.formation, (uses.get(match.formation) ?? 0) + 1)
  }

  const most = Math.max(0, ...uses.values())
  const formation = matches.findLast((match) => uses.get(match.formation) === most)?.formation

  return matches.filter((match) => match.formation === formation)
}

const matchWords = (count: number) => (count === 1 ? '1 wedstrijd' : `${count} wedstrijden`)

/** What a text calls each competition after "in", in the order it names them. */
const competitionGroups: readonly (readonly [string, readonly Competition[]])[] = [
  ['de Eredivisie', ['Eredivisie']],
  ['de Eerste divisie', ['Eerste divisie']],
  ['de KNVB Beker', ['KNVB Beker']],
  ['de Johan Cruijff Schaal', ['Johan Cruijff Schaal']],
  ['de Champions League', ['Champions League']],
  ['de Europacup II', ['Europacup II']],
  ['de UEFA Cup', ['UEFA Cup']],
  ['de Europa League', ['Europa League']],
  ['de Intertoto Cup', ['Intertoto Cup']],
  [
    'de play-offs',
    [
      'Play-offs Champions League',
      'Play-offs Conference League',
      'Play-offs Europa League',
      'Play-offs UEFA Cup',
      'Nacompetitie',
    ],
  ],
]

/** A player who began at a place: how often, and the last time he did. */
type Starts = { last: { match: number; player: LineUpPlayer }; starts: number }

/**
 * The names of the places of the ten outfield players of a formation, in the order of its
 * line-up, for the card "Plek op het veld" (#3078). Unlike `placeLabels`, every formation uses
 * the same eleven names, so the places of all formations add up. Undefined for a formation with
 * fewer than three lines, which says too little about where a player stood.
 */
export function pitchPlaceNamesOf(formation: string): PitchPlaceName[] | undefined {
  const rows = parseFormation(formation)

  if (rows === null || rows.length < 3) {
    return undefined
  }

  const midfield = rows.slice(1, -1)
  const several = midfield.length > 1

  return [
    ...withWings(rows[0]!, 4, 'Linksback', 'Centrale verdediger', 'Rechtsback'),
    ...midfield.flatMap((size, line) => {
      if (several && line === 0 && size <= 2) {
        return sameName(size, 'Verdedigende middenvelder')
      }

      if (several && line === midfield.length - 1) {
        return withWings(size, 3, 'Linksbuiten', 'Aanvallende middenvelder', 'Rechtsbuiten')
      }

      return withWings(size, 3, 'Linker middenvelder', 'Centrale middenvelder', 'Rechter middenvelder')
    }),
    ...withWings(rows.at(-1)!, 3, 'Linksbuiten', 'Spits', 'Rechtsbuiten'),
  ]
}

/**
 * The names of the places of a formation in the order of its line-up: the goalkeeper, and each
 * row from the defence to the attack, from left to right.
 */
export function placeLabels(formation: string): string[] {
  if (formation === '4-2-3-1' || formation === '4-3-3') {
    const defence = ['Linksback', 'Centrale verdediger links', 'Centrale verdediger rechts', 'Rechtsback']

    return [
      'Doelman',
      ...defence,
      ...(formation === '4-3-3'
        ? [
            'Linker middenvelder',
            'Centrale middenvelder',
            'Rechter middenvelder',
            'Linksbuiten',
            'Spits',
            'Rechtsbuiten',
          ]
        : [
            'Verdedigende middenvelder links',
            'Verdedigende middenvelder rechts',
            'Linksbuiten',
            'Aanvallende middenvelder',
            'Rechtsbuiten',
            'Spits',
          ]),
    ]
  }

  const rows = parseFormation(formation) ?? []
  const midfieldLines = rows.length - 2
  const lineName = (line: number) => {
    if (line === 0) {
      return 'Verdediger'
    }

    if (line === rows.length - 1) {
      return 'Aanvaller'
    }

    if (midfieldLines > 1 && line === 1) {
      return 'Verdedigende middenvelder'
    }

    return midfieldLines > 1 && line === midfieldLines ? 'Aanvallende middenvelder' : 'Middenvelder'
  }

  return [
    'Doelman',
    ...rows.flatMap((size, line) =>
      Array.from({ length: size }, (_, at) =>
        size === 1 ? lineName(line) : `${lineName(line)} ${at + 1} van ${size}`,
      ),
    ),
  ]
}

const sameName = (size: number, name: PitchPlaceName) => Array.from({ length: size }, () => name)

/**
 * What the card shows for a season and a choice of competition, or undefined when the season
 * has no card: fewer than five matches count over all competitions.
 */
export function seasonPitchFigures(
  { matches, names }: SeasonLineUps,
  season: string,
  choice: CompetitionChoice,
): SeasonPitchFigures | undefined {
  if (inMostUsed(matches.flatMap(counted)).length < fewestMatches) {
    return undefined
  }

  const played = matches.filter((match) => countsFor(match.competition, choice))
  const usable = played.flatMap(counted)
  const shown = inMostUsed(usable)
  const chosen =
    choice === 'all'
      ? undefined
      : choice === 'league'
        ? leagueLabel(matches.map((match) => match.competition))
        : competitionChoices.find((option) => option.choice === choice)!.label
  const line = lineOf(season, chosen, played.length, usable.length, shown)

  if (shown.length < fewestMatches) {
    return { line }
  }

  const formation = shown[0]!.formation
  // One player has one row in `players` of a season; one without a row is told by his name.
  const keyOf = (player: LineUpPlayer) =>
    player.playerId === null ? `name ${player.name}` : `player ${player.playerId}`
  const starter = ({ last, starts }: Starts): SeasonPitchStarter => {
    const known = names.get(last.player.id)
    const name = nameOfPlayer(last.player.name, known)

    return {
      name,
      ...pitchNameOf({ lead: leadOfNamesake(known), name }),
      percentage: Math.round((starts / shown.length) * 100),
      starts,
    }
  }
  const places = placeLabels(formation).map((label, place) => ({
    label,
    starters: startersAt(shown, place, keyOf),
  }))

  return {
    line,
    pitch: {
      contenders: contendersOf(places, shown.length, starter),
      formation,
      matches: shown.length,
      places: places.map(({ label, starters: [first, second] }) => ({
        first: starter(first!),
        label,
        second: second !== undefined && second.starts * secondNameShare >= shown.length ? starter(second) : undefined,
      })),
    },
  }
}

/**
 * The places where nobody began 75% or more of the matches, each with everyone who began there,
 * and of every other place the player who began there most often.
 */
function contendersOf(
  places: readonly { label: string; starters: readonly Starts[] }[],
  matches: number,
  starter: (starts: Starts) => SeasonPitchStarter,
) {
  const isSettled = ({ starters }: { starters: readonly Starts[] }) => starters[0]!.starts >= matches * settledShare

  return {
    places: places
      .filter((place) => !isSettled(place))
      .map(({ label, starters }) => ({ label, players: starters.map(starter) })),
    settled: places.filter(isSettled).map(({ starters }) => starter(starters[0]!)),
  }
}

/**
 * The line under the heading. `played` are all the played matches of the choice, `usable` those
 * with a line-up that counts, and `matches` those of `usable` in the formation of the pitch.
 */
function lineOf(
  season: string,
  chosen: string | undefined,
  played: number,
  usable: number,
  matches: readonly CountedMatch[],
): string {
  const about = chosen === undefined ? season : `${season}, ${chosen}`
  const count = matches.length

  if (count < usable) {
    const which = count === 1 ? matchWords(count) : `de ${matchWords(count)}`

    return `${about}: ${which} in ${matches[0]!.formation}, van de ${played} gespeelde.`
  }

  if (count < played) {
    return `${about}: ${matchWords(count)} met een opstelling, van de ${played} gespeelde.`
  }

  if (chosen !== undefined) {
    return `${about}: ${matchWords(count)}.`
  }

  const split = perCompetition(matches)

  return split.startsWith('in ')
    ? `${about}: ${matchWords(count)} ${split}.`
    : `${about}: ${matchWords(count)}, ${split}.`
}

/** `16 in de Eredivisie en 2 in de KNVB Beker`, or for one competition `in de Eredivisie`. */
function perCompetition(matches: readonly CountedMatch[]): string {
  const groups = competitionGroups
    .map(([name, among]) => ({ count: matches.filter((match) => among.includes(match.competition)).length, name }))
    .filter(({ count }) => count > 0)

  if (groups.length === 1) {
    return `in ${groups[0]!.name}`
  }

  const parts = groups.map(({ count, name }) => `${count} in ${name}`)

  return `${parts.slice(0, -1).join(', ')} en ${parts.at(-1)}`
}

/**
 * Who began at this place, the one who did so most often first; with as often, the one who did
 * so most recently.
 */
function startersAt(
  matches: readonly CountedMatch[],
  place: number,
  keyOf: (player: LineUpPlayer) => string,
): Starts[] {
  const found = new Map<string, Starts>()

  for (const [match, { players }] of matches.entries()) {
    const player = players[place]!
    const key = keyOf(player)

    found.set(key, { last: { match, player }, starts: (found.get(key)?.starts ?? 0) + 1 })
  }

  return [...found.values()].toSorted((a, b) => b.starts - a.starts || b.last.match - a.last.match)
}

/**
 * The names of a line from left to right: `middle` for every player, and from `wingsFrom`
 * players `left` and `right` for the outer two. A line of one or two in front of midfield is
 * all `middle` too.
 */
function withWings(
  size: number,
  wingsFrom: number,
  left: PitchPlaceName,
  middle: PitchPlaceName,
  right: PitchPlaceName,
) {
  return size < wingsFrom ? sameName(size, middle) : [left, ...sameName(size - 2, middle), right]
}
