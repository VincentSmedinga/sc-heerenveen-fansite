// The likely order of our eleven starters in a report of the files of TheStatsAPI (#2175). The
// files say who started but not where each one stood, so the step puts the eleven in the order
// that fits best with where the editors put the same players in the reports they saved. The
// editor then only corrects what is wrong. It is pure: it reads no database, so the tests can
// cover every rule.
import { formationProblem } from '@fansite/shared/match-report'

/** A fixed place for a season, by the name in `players` of a player the editors are sure of. */
export type FixedPlaces = Readonly<Record<string, Place>>

/** What the step knows of one starter of ours. */
export type OrderPlayer = { id: number; name: string; position: Position | undefined }

/**
 * A place on the pitch: `depth` runs from the goal (0) to the attack (1), `side` from the left
 * (0) to the right (1), as the report is read.
 */
export type Place = { depth: number; side: number }

/** The editors' reports of the season, as the places each player stood in. */
export type PlaceMemory = ReadonlyMap<number, readonly Place[]>

/** The line of a player as the files give it: goalkeeper, defender, midfielder or forward. */
export type Position = 'D' | 'F' | 'G' | 'M'

/** The depth of each line of the files, on the scale of the places of a formation. */
const positionDepth: Readonly<Record<Position, number>> = { D: 0.28, F: 1, G: 0, M: 0.6 }

/** What the line of the files counts for next to a place the editors saw. */
const positionWeight = 0.4

/** A place that is sure counts this much more than anything else, and a keeper's too. */
const sure = 100

/**
 * Whoever the editors are sure of for the season of the files: the centre forward who stood at
 * the point of the attack in every match he started in 2025/26.
 */
export const statsApiFixedPlaces: FixedPlaces = {
  'Lasse Nordås': { depth: 1, side: 0.5 },
}

/**
 * Puts our eleven starters on the places of the formation, in one distribution for all of them,
 * so no two get the same place. The best one is the one where the players together stand
 * closest to where the editors put them, and the line of the files counts a little for every
 * player, so it settles a player whose reports differ and places a player no report knows. A
 * player with a fixed place and the keeper count first. Equal scores are settled
 * by the order of the files, so the same input always gives the same order.
 *
 * Returns `order`, the index into `players` of the player for each place of the formation, and
 * `unreported`, the names of the players without a report of the editors. Undefined when the
 * formation is not one of ten field players or there are not eleven players.
 */
export function arrangeStarters(
  players: readonly OrderPlayer[],
  formation: null | string | undefined,
  memory: PlaceMemory,
  fixed: FixedPlaces = statsApiFixedPlaces,
): undefined | { order: number[]; unreported: string[] } {
  const places = placesOfFormation(formation)

  if (places === undefined || players.length !== places.length) {
    return undefined
  }

  const size = players.length
  const known = players.map((player) => memory.get(player.id) ?? [])
  // A keeper is who the files call one, or who the editors only ever put in goal.
  const keeper = players.map(
    (player, index) =>
      player.position === 'G' || (known[index]!.length > 0 && known[index]!.every((one) => one.depth === 0)),
  )
  const anyKeeper = keeper.some(Boolean)
  const score = players.map((player, index) =>
    places.map((place, slot) => {
      const fixedPlace = fixed[player.name]
      let value: number

      if (fixedPlace !== undefined) {
        value = sure * closeness(fixedPlace, place)
      } else if (known[index]!.length > 0) {
        value = known[index]!.reduce((sum, one) => sum + closeness(one, place), 0) / known[index]!.length
      } else {
        value = 0
      }

      // The line of the files counts for everyone, except a player whose place is fixed.
      if (fixedPlace === undefined && player.position !== undefined) {
        value += positionWeight * closeness({ depth: positionDepth[player.position], side: place.side }, place)
      }

      if (slot === 0 && anyKeeper) {
        value += keeper[index]! ? sure : -sure
      }

      // Whole numbers, so that scores which are equal in theory are equal in the sum too.
      return Math.round(value * 1e6)
    }),
  )

  // The best sum over the starters taken in the order of the files, each to a free place. Ties
  // go to the lowest place for the earliest player.
  const full = (1 << size) - 1
  const best = Array.from({ length: size + 1 }, () => new Array<number>(1 << size).fill(Number.NEGATIVE_INFINITY))

  best[size]![full] = 0

  for (let index = size - 1; index >= 0; index -= 1) {
    for (let mask = 0; mask <= full; mask += 1) {
      for (let slot = 0; slot < size; slot += 1) {
        if ((mask >> slot) & 1) {
          continue
        }

        const rest = best[index + 1]![mask | (1 << slot)]!

        if (rest !== Number.NEGATIVE_INFINITY) {
          best[index]![mask] = Math.max(best[index]![mask]!, score[index]![slot]! + rest)
        }
      }
    }
  }

  const order = new Array<number>(size).fill(-1)
  let mask = 0

  for (let index = 0; index < size; index += 1) {
    for (let slot = 0; slot < size; slot += 1) {
      if (
        (mask >> slot) & 1 ||
        best[index + 1]![mask | (1 << slot)] === Number.NEGATIVE_INFINITY ||
        score[index]![slot]! + best[index + 1]![mask | (1 << slot)]! !== best[index]![mask]!
      ) {
        continue
      }

      order[slot] = index
      mask |= 1 << slot

      break
    }
  }

  return {
    order,
    unreported: players.filter((_, index) => known[index]!.length === 0).map((player) => player.name),
  }
}

/**
 * The places of a formation in the order of a report: the keeper, then each row from the back
 * to the front, and each row from the left to the right. Undefined when it is no formation of
 * ten field players.
 */
export function placesOfFormation(formation: null | string | undefined): Place[] | undefined {
  if (formation === null || formation === undefined || formation === '' || formationProblem(formation) !== undefined) {
    return undefined
  }

  const rows = [1, ...formation.split('-').map(Number)]
  const places: Place[] = []

  for (const [row, size] of rows.entries()) {
    for (let index = 0; index < size; index += 1) {
      places.push({ depth: row / (rows.length - 1), side: size === 1 ? 0.5 : index / (size - 1) })
    }
  }

  return places
}

/**
 * Remembers where each player stood: the places of the starters of ours of the reports that an
 * editor saved, each in the order of the report and its formation. A report without a formation
 * of ten field players, or without eleven starters, says nothing about places and is left out.
 */
export function rememberPlaces(
  reports: readonly { formation: null | string; starters: readonly (null | number)[] }[],
): PlaceMemory {
  const memory = new Map<number, Place[]>()

  for (const { formation, starters } of reports) {
    const places = placesOfFormation(formation)

    if (places === undefined || starters.length !== places.length) {
      continue
    }

    for (const [index, playerId] of starters.entries()) {
      if (playerId !== null) {
        memory.set(playerId, [...(memory.get(playerId) ?? []), places[index]!])
      }
    }
  }

  return memory
}

/** How close two places are, 0 to 1: a place in another line counts less the further it is. */
function closeness(a: Place, b: Place): number {
  return Math.max(0, 1 - 3 * Math.abs(a.depth - b.depth)) * (1 - Math.abs(a.side - b.side))
}
