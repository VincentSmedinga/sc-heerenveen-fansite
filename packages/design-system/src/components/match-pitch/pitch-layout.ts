/**
 * Where the players of a team stand on the pitch, worked out from the formation. The goalkeeper
 * comes first, then the rows of the formation, from the defence to the attack, and the players
 * of a row stand evenly spread, from the left of the team to its right, seen in the direction
 * of its attack: the first player of a row is on the left hand of the team.
 *
 * Each team has a grid of its own on its half of the pitch, upright (a phone) and lying down
 * (from 40 rem). A track of that grid is as high as the pitch gives a row, or as high as the
 * names in it when they need more, so the pitch only grows where a name doesn't fit. When the
 * names fit, the whole pitch is 5 wide by 11 high when upright, and 16 by 9 when it lies down
 * (3 by 2 with a crowded formation). Heights are in `cqw`, hundredths of the width of the
 * pitch. No position of a player is stored: the formation and the order of the players are all
 * there is.
 *
 * On a pitch too narrow for the formations, as on a phone with large text, the upright grid
 * breaks each row into lines of two. Every spot has its place in those lines too; the CSS of
 * the pitch decides by the width which of the two places it uses (#2083).
 */

/** The most numbers a formation has, such as `4-1-2-1-2`, and the players it needs. */
const maxRows = 5
const fieldPlayers = 10
export const lineUpSize = fieldPlayers + 1

/**
 * Distances along the upright pitch, as shares of its length: the disc of the goalkeeper from
 * his own goal line, and from there to the attack. The rows are evenly spread between the two,
 * so no row has less room for the names than another.
 */
const keeperDepth = 0.075
const rowsDepth = 0.365

/** The length of the upright pitch when its names fit, in `cqw`: 11 for every 5 of width. */
const uprightLength = 220

export type PitchSpot = {
  /** Whether the player is in the last row of the formation, nearest the halfway line. */
  attack: boolean
  /**
   * The place on the pitch that lies down, with sc Heerenveen on the left: the rows of the grid
   * the player takes (`grid-row`), and the middle of the column in percent of the half of the
   * team.
   */
  landscape: { row: string; x: number }
  /**
   * The share of the width of the half of the team that the name may use when the pitch lies
   * down: the room between two rows, because the rows stand side by side there.
   */
  landscapeShare: number
  /**
   * The place on an upright pitch too narrow for the formations, where each row of the
   * formation breaks into lines of two, seen on the screen from left to right and from top to
   * bottom: the row of the grid of the team (a line) and the columns it takes of the four
   * (`grid-column`), the middle two for a player alone on his line. `rowEnd` says whether his
   * line is the last of his row and another row of his team stands under it.
   */
  narrow: { column: string; row: number; rowEnd: boolean }
  /**
   * The place on the upright pitch, with sc Heerenveen at the bottom: the row of the grid of
   * the team, and the middle of the player in percent of the width of the pitch.
   */
  portrait: { row: number; x: number }
  /**
   * The share of the width of the upright pitch that the name may use: a little less than the
   * room of the player, so two names in a row never touch.
   */
  share: number
}

export type PitchTeamLayout = {
  /** The tracks of the grid of the team on the pitch that lies down (`grid-template-rows`). */
  landscapeRows: string
  /** The tracks of the grid of the team on the upright pitch (`grid-template-rows`). */
  portraitRows: string
  /** The places of the eleven players, in the order of the line-up. */
  spots: PitchSpot[]
}

/**
 * The rows of a formation, such as `[4, 2, 3, 1]` for `4-2-3-1`, or `null` when the text is
 * not a formation we can draw: two to five numbers of 1 to 9 that add up to ten.
 */
export function parseFormation(formation: null | string | undefined): null | number[] {
  if (formation === null || formation === undefined) {
    return null
  }

  const parts = formation.trim().split('-')

  if (parts.length < 2 || parts.length > maxRows || parts.some((part) => !/^[1-9]$/u.test(part))) {
    return null
  }

  const rows = parts.map(Number)

  return rows.reduce((sum, row) => sum + row, 0) === fieldPlayers ? rows : null
}

/**
 * The part of the width a row of this size is spread over on the upright pitch, with the same
 * room left on both sides. A row of four or more uses more of it, so its names have more room.
 */
const rowSpread = (size: number) => (size >= 5 ? 0.88 : size === 4 ? 0.92 : 0.8)

/** The place of a player along the row, as a share of the width of the upright pitch. */
const rowOffset = (position: number, size: number) => {
  const spread = rowSpread(size)

  return (1 - spread) / 2 + (spread * (position + 0.5)) / size
}

const round = (value: number, decimals: number) => Math.round(value * 10 ** decimals) / 10 ** decimals

const percent = (share: number) => round(share * 100, 1)

/** A share of the length of the upright pitch as a height. */
const along = (share: number) => `${round(share * uprightLength, 2)}cqw`

const greatestDivisor = (a: number, b: number): number => (b === 0 ? a : greatestDivisor(b, a % b))

/** The smallest number of tracks that every row of the formation can share out evenly. */
const commonTracks = (sizes: readonly number[]) =>
  sizes.reduce((tracks, size) => (tracks * size) / greatestDivisor(tracks, size), 1)

/**
 * The tracks of the upright grid of a team, from the top. Ours starts at the halfway line: the
 * room up to the discs of the attack, a track for each row of the formation from the attack
 * down, and the track of the goalkeeper. Theirs starts at their goal line: the room up to the
 * disc of the goalkeeper, a track for him and each row but the attack, and the track of the
 * attack, which ends at the halfway line. A track starts where its discs do, so the room for
 * the disc comes from the property of the pitch.
 */
const uprightTracks = (rows: number, ours: boolean) => {
  const halfDisc = 'var(--hf-pitch-dot) / 2'
  const step = along(rowsDepth / rows)
  const row = `repeat(${rows}, minmax(${step}, auto))`
  const goal = along(keeperDepth)
  const halfway = 'var(--hf-pitch-halfway-room)'

  return ours
    ? `calc(${halfway} - ${halfDisc}) ${row} minmax(calc(${goal} + ${halfDisc}), auto)`
    : `calc(${goal} - ${halfDisc}) ${row} minmax(calc(${halfway} + ${halfDisc}), auto)`
}

/**
 * The tracks of the lying grid of a team: the same room above and below, and between them
 * tracks that every row of the formation shares out evenly. A row of five or more uses more of
 * the height of the pitch.
 */
const lyingTracks = (rows: readonly number[], tracks: number) => {
  const spread = Math.max(...rows) >= 5 ? 0.88 : 0.8
  const height = (share: number) => `calc(var(--hf-pitch-landscape-height) * ${round(share, 5)})`
  const room = height((1 - spread) / 2)

  return `${room} repeat(${tracks}, minmax(${height(spread / tracks)}, auto)) ${room}`
}

/**
 * Whether a formation has five or more players in a row: it breaks into lines of two on a
 * wider pitch than a formation with four.
 */
export const hasFiveInARow = (rows: readonly number[]) => Math.max(...rows) >= 5

/** Whether a formation is crowded: five players in a row, or five rows. */
export const isCrowdedFormation = (rows: readonly number[]) => rows.length >= maxRows || Math.max(...rows) >= 5

/**
 * Whether a formation has six or more players in a row: a crowded one with so little room
 * beside a player that the discs stay small on a wide screen too.
 */
export const isPackedFormation = (rows: readonly number[]) => Math.max(...rows) >= 6

/**
 * The layout of a team on the pitch: the tracks of its two grids and the spot of each player,
 * in the order of the line-up (the goalkeeper, then the rows of the formation). `null` when
 * the formation can't be drawn or the team has not eleven players in the line-up; the pitch
 * then leaves the team out. The layout of a team is the same on the whole pitch and on a pitch
 * of only its half.
 */
export function pitchLayout(
  formation: null | string | undefined,
  playerCount: number,
  ours: boolean,
): null | PitchTeamLayout {
  const rows = parseFormation(formation)

  if (rows === null || playerCount !== lineUpSize) {
    return null
  }

  const lines = [1, ...rows]
  const tracks = commonTracks(lines)
  // The room between two rows, as a share of the length of the pitch.
  const rowGap = rowsDepth / rows.length
  // The attacks of the two teams are closer to each other than 0.13 of the length, so a name
  // that lies down is never wider than that, also with only two rows.
  const widest = 1 - 2 * (keeperDepth + rowsDepth)
  // With five rows the columns stand so close that a name keeps more clear of the marks beside
  // the discs of the next column.
  const lyingShare = rows.length >= maxRows ? 0.85 : 0.95
  const spots: PitchSpot[] = []
  // The rows from the top of the screen: ours attacks up, so its goalkeeper is at the bottom.
  const fromTopOfScreen = ours ? [...lines.keys()].reverse() : [...lines.keys()]
  // The first line of each row where the rows break into lines of two.
  const firstLine: number[] = []
  let line = 1

  for (const index of fromTopOfScreen) {
    firstLine[index] = line
    line += Math.ceil(lines[index]! / 2)
  }

  lines.forEach((size, index) => {
    // The distance from the own goal line, as a share of the half of the team.
    const depth = (keeperDepth + index * rowGap) * 2
    const span = tracks / size

    for (let position = 0; position < size; position++) {
      const across = rowOffset(position, size)
      // Lying down, our left hand is at the top and theirs at the bottom. Upright, it is on the
      // left of the screen for us and on the right for them: the same number counts from there.
      const fromTop = ours ? position : size - 1 - position
      const alone = fromTop === size - 1 && size % 2 === 1
      const pair = Math.floor(fromTop / 2)

      spots.push({
        attack: index === rows.length,
        // The first track is the room above the players, so the players start at line 2.
        landscape: { row: `${2 + fromTop * span} / span ${span}`, x: percent(ours ? depth : 1 - depth) },
        landscapeShare: percent(Math.min(rowGap, widest) * lyingShare * 2),
        narrow: {
          column: alone ? '2 / span 2' : fromTop % 2 === 0 ? '1 / span 2' : '3 / span 2',
          row: firstLine[index]! + pair,
          rowEnd: pair === Math.ceil(size / 2) - 1 && index !== fromTopOfScreen.at(-1),
        },
        portrait: {
          row: ours ? rows.length + 2 - index : index + 2,
          x: percent(ours ? across : 1 - across),
        },
        share: percent((rowSpread(size) / size) * 0.95),
      })
    }
  })

  return { landscapeRows: lyingTracks(rows, tracks), portraitRows: uprightTracks(rows.length, ours), spots }
}
