import type { PlayerStart } from '@fansite/db/match-records'
import type { PitchPlaceName, PlacePitchPlace } from '@fansite/design-system'

import { readPlayerStarts } from '@fansite/db/match-records'
import { pitchPlaceNames } from '@fansite/design-system'
import { lineUpSize } from '@fansite/shared/match-record'
import { cache } from 'react'

import { getDatabase } from './database'
import { playerCache } from './player-cache'
import { pitchPlaceNamesOf } from './season-pitch'

// What the card "Plek op het veld" of the page of a player shows (#3078): where he began,
// from the formation and the order of each line-up. Nothing of it is stored.

/** With fewer counted starts than this there is no card. */
export const fewestStarts = 5

/** A place with a smaller share than this is left out, unless nowhere has more. */
const smallestShare = 10

export type PlayerPlaces = {
  /** The places of the card, the most starts first. */
  places: PlacePitchPlace[]
  /** The counted starts, which the percentages are of. */
  starts: number
}

/**
 * The places where a player began, or undefined with fewer than five counted starts. A start
 * counts when the record has eleven starters of ours and a formation of three lines or more,
 * its order says where they stood, and he did not stand in goal.
 */
export function playerPlacesOf(starts: readonly PlayerStart[]): PlayerPlaces | undefined {
  const counts = new Map<PitchPlaceName, number>()
  let total = 0

  for (const { at, formation, placesUnknown, starters } of starts) {
    if (placesUnknown || starters !== lineUpSize || at < 1 || formation === null) {
      continue
    }

    const name = pitchPlaceNamesOf(formation)?.[at - 1]

    if (name !== undefined) {
      counts.set(name, (counts.get(name) ?? 0) + 1)
      total += 1
    }
  }

  if (total < fewestStarts) {
    return undefined
  }

  const most = Math.max(...counts.values())
  const places = [...counts]
    .map(([name, count]) => ({ name, percentage: Math.round((count / total) * 100), starts: count }))
    .filter((place) => place.percentage >= smallestShare || place.starts === most)
    // With as many starts, the order of the pitch, from the attack to the defence.
    .sort((a, b) => b.starts - a.starts || pitchPlaceNames.indexOf(a.name) - pitchPlaceNames.indexOf(b.name))

  return { places, starts: total }
}

const keptStarts = playerCache((personId) => readPlayerStarts(getDatabase().db, Number(personId)))

/**
 * The places of a person, kept in memory for a while (`player-cache.ts`). `cache` lets the page
 * and its bar share one reading per request. It throws when the database fails.
 */
export const loadPlayerPlaces = cache(async (personId: number) => playerPlacesOf(await keptStarts(String(personId))))
