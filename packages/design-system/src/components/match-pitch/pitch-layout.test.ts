import { describe, expect, it } from 'vitest'

import {
  hasFiveInARow,
  hasFiveRows,
  isCrowdedFormation,
  isPackedFormation,
  lineBreakOrder,
  lineUpSize,
  loweredSpots,
  parseFormation,
  pitchLayout,
  type PitchSpot,
} from './pitch-layout'

// The formations the form offers, some with more rows, and the fullest rows of the old reports.
const formations = [
  '4-3-3',
  '4-4-2',
  '4-2-3-1',
  '3-5-2',
  '3-4-3',
  '4-1-4-1',
  '4-3-1-2',
  '4-4-1-1',
  '4-5-1',
  '5-3-2',
  '5-4-1',
  '3-4-2-1',
  '4-1-2-1-2',
  '3-1-4-2',
  '6-3-1',
  '2-7-1',
  '3-7',
  '4-6',
]

const spotsOf = (formation: string, ours: boolean) => pitchLayout(formation, lineUpSize, ours)?.spots ?? []

/** The first track and the number of tracks of a spot on the pitch that lies down. */
const lyingTracks = (spot: PitchSpot) => {
  const [, first, span] = /^(\d+) \/ span (\d+)$/u.exec(spot.landscape.row) ?? []

  return { first: Number(first), span: Number(span) }
}

/** Whether two stretches of a line have a part in common. */
const share = (a: { from: number; to: number }, b: { from: number; to: number }) => a.from < b.to && b.from < a.to

/** The players of each line of the formation on the upright pitch. */
const rowsOf = (spots: readonly PitchSpot[]) =>
  [...new Set(spots.map((spot) => spot.portrait.line))].map((line) =>
    spots.filter((spot) => spot.portrait.line === line),
  )

/** The players in the order in which they stand on the screen, per line, from the top. */
const linesOf = (formation: string, ours: boolean) =>
  rowsOf(spotsOf(formation, ours))
    .toSorted((a, b) => a[0]!.portrait.line - b[0]!.portrait.line)
    .map((row) =>
      row
        .toSorted((a, b) => a.portrait.order - b.portrait.order)
        .map((spot) => spotsOf(formation, ours).findIndex((other) => other.portrait.order === spot.portrait.order)),
    )

describe('parseFormation', () => {
  it('reads the rows of a formation', () => {
    expect(parseFormation('4-2-3-1')).toEqual([4, 2, 3, 1])
    expect(parseFormation('4-1-2-1-2')).toEqual([4, 1, 2, 1, 2])
  })

  it.each([null, undefined, '', '4', '4-3', '4-3-3-1', '4-3-3-0', '6-6', '1-1-1-1-1-5', 'a-b', '4 3 3'])(
    'has no rows for %s',
    (formation) => {
      expect(parseFormation(formation)).toBeNull()
    },
  )

  it('says which formations are crowded: five in a row, or five rows', () => {
    expect(isCrowdedFormation([4, 3, 3])).toBe(false)
    expect(isCrowdedFormation([3, 5, 2])).toBe(true)
    expect(isCrowdedFormation([4, 1, 2, 1, 2])).toBe(true)
  })

  it('says which formations have five or more in a row, not the ones with five rows', () => {
    expect(hasFiveInARow([3, 5, 2])).toBe(true)
    expect(hasFiveInARow([6, 3, 1])).toBe(true)
    expect(hasFiveInARow([4, 4, 2])).toBe(false)
    expect(hasFiveInARow([4, 1, 2, 1, 2])).toBe(false)
  })

  it('says which formations are packed: six or more in a row', () => {
    expect(isPackedFormation([3, 5, 2])).toBe(false)
    expect(isPackedFormation([4, 1, 2, 1, 2])).toBe(false)
    expect(isPackedFormation([6, 3, 1])).toBe(true)
    expect(isPackedFormation([2, 7, 1])).toBe(true)
  })
})

describe('pitchLayout', () => {
  it('gives no layout when the formation does not fit the players', () => {
    expect(pitchLayout(null, lineUpSize, true)).toBeNull()
    expect(pitchLayout('4-4-3', lineUpSize, true)).toBeNull()
    expect(pitchLayout('4-4-2', 10, true)).toBeNull()
    expect(pitchLayout('4-4-2', 12, true)).toBeNull()
  })

  it('puts the goalkeeper first, and each line of the formation on a line of the screen', () => {
    const spots = spotsOf('4-3-3', true)

    expect(spots).toHaveLength(lineUpSize)
    // sc Heerenveen is at the bottom: the attack on top and the goalkeeper last. Players: 0 is
    // the goalkeeper, 1 to 4 defence, 5 to 7 midfield, 8 to 10 attack, ours from left to right.
    expect(linesOf('4-3-3', true)).toEqual([[8, 9, 10], [5, 6, 7], [1, 2, 3, 4], [0]])
    // The opponent is at the top, mirrored: his first player is on the right of the screen.
    expect(linesOf('4-3-3', false)).toEqual([[0], [4, 3, 2, 1], [7, 6, 5], [10, 9, 8]])
  })

  it('orders the players from left to right and from top to bottom, with room for the breaks', () => {
    const spots = spotsOf('4-3-3', true)
    const orders = spots.map((spot) => spot.portrait.order)

    expect(new Set(orders).size).toBe(lineUpSize)
    // The break after a line comes after its players and before those of the next line.
    for (const line of [0, 1, 2]) {
      const here = spots.filter((spot) => spot.portrait.line === line).map((spot) => spot.portrait.order)
      const next = spots.filter((spot) => spot.portrait.line === line + 1).map((spot) => spot.portrait.order)

      expect(lineBreakOrder(line)).toBeGreaterThan(Math.max(...here))
      expect(lineBreakOrder(line)).toBeLessThan(Math.min(...next))
    }
  })

  it('gives each line the height it has when its names fit', () => {
    const rooms = (formation: string, ours: boolean) =>
      linesOf(formation, ours).map(([first]) => spotsOf(formation, ours)[first!]!.portrait.room)
    const step = 'calc(26.77cqw - 0.25rem)'

    expect(rooms('4-3-3', true)).toEqual([step, step, step, 'calc(16.5cqw + var(--hf-pitch-dot) / 2)'])
    expect(rooms('4-4-2', false)).toEqual([
      step,
      step,
      step,
      'calc(var(--hf-pitch-halfway-room) + var(--hf-pitch-dot) / 2 - var(--hf-pitch-attack-overlap, 0px))',
    ])
  })

  it('has half the length of the pitch for each team when its names fit', () => {
    // 11 to 5 for the whole pitch: 220 hundredths of its width, half for each team. The room
    // for half a disc is added to one end and taken from the other.
    const halfwayRoom = 13.2

    ;['4-3-3', '4-2-3-1', '4-1-2-1-2', '3-7'].forEach((formation) => {
      ;[true, false].forEach((ours) => {
        const lines = linesOf(formation, ours)
        const room = spotsOf(formation, ours)[lines[0]![0]!]!.portrait.room
        const step = Number(/calc\(([\d.]+)cqw/u.exec(room)?.[1])

        expect(Math.abs(step * (lines.length - 1) + 16.5 + halfwayRoom - 110)).toBeLessThanOrEqual(0.05)
      })
    })
  })

  it('mirrors the opponent across the pitch and on the pitch that lies down', () => {
    const ours = spotsOf('4-4-2', true)
    const theirs = spotsOf('4-4-2', false)

    // The first row of the formation is the players 1 to 4. sc Heerenveen attacks up when
    // upright and to the right when lying down; the opponent the other way, so the left hand of
    // a team is on the left, then at the top for sc Heerenveen.
    expect(ours[1]?.portrait.order).toBeLessThan(ours[4]?.portrait.order ?? 0)
    expect(lyingTracks(ours[1]!).first).toBeLessThan(lyingTracks(ours[4]!).first)
    expect(theirs[1]?.portrait.order).toBeGreaterThan(theirs[4]?.portrait.order ?? 0)
    expect(lyingTracks(theirs[1]!).first).toBeGreaterThan(lyingTracks(theirs[4]!).first)
    // Lying down each team has its own half: ours runs to the right, theirs to the left.
    expect(ours[0]?.landscape.x).toBe(13.6)
    expect(theirs[0]?.landscape.x).toBe(86.4)
  })

  it('shares out the lying tracks so that every row of the formation fits them evenly', () => {
    const layout = pitchLayout('4-3-3', lineUpSize, true)!

    expect(layout.landscapeRows).toBe(
      'calc(var(--hf-pitch-landscape-height) * 0.1) repeat(12, minmax(calc(var(--hf-pitch-landscape-height) * 0.06667), auto)) calc(var(--hf-pitch-landscape-height) * 0.1)',
    )
    expect(layout.spots.slice(1, 5).map((spot) => spot.landscape.row)).toEqual([
      '2 / span 3',
      '5 / span 3',
      '8 / span 3',
      '11 / span 3',
    ])
    // A row of five or more uses more of the height of the pitch.
    expect(pitchLayout('3-5-2', lineUpSize, true)?.landscapeRows).toContain(
      'calc(var(--hf-pitch-landscape-height) * 0.06) repeat(',
    )
  })

  it('spreads a row of four wider than a row of three, and gives its names more room', () => {
    const spots = spotsOf('4-3-3', true)

    // The widest slot: with it on every player of a line, the line has this spread.
    expect(spots[1]?.share).toBe(23)
    expect(spots[5]?.share).toBe(26.7)
    expect(spotsOf('3-5-2', true)[4]?.share).toBe(17.6)
  })

  it('keeps a name that lies down clear of the marks of the next column, also with five rows', () => {
    // The narrowest pitch that lies down, its distance between two columns of five rows, and
    // the half of a disc of 40 pixels with a mark that sticks out 6,4 pixels, in pixels.
    const width = 640
    const columns = (0.377 / 5) * width
    const discWithMark = 20 + 6.4
    const halfName = (((spotsOf('4-1-2-1-2', true)[0]?.landscapeShare ?? 0) / 100) * (width / 2)) / 2

    expect(halfName + discWithMark).toBeLessThanOrEqual(columns)
  })

  describe.each(formations)('%s', (formation) => {
    it.each([true, false])('lets the slots of one line stand next to each other on the pitch (%s)', (ours) => {
      rowsOf(spotsOf(formation, ours)).forEach((row) => {
        expect(row.reduce((sum, spot) => sum + spot.share, 0)).toBeLessThanOrEqual(100)
      })
    })

    it.each([true, false])('keeps every disc and name on its half of the pitch that lies down (%s)', (ours) => {
      const spots = spotsOf(formation, ours)
      // A disc of 40 pixels on the half of a pitch of 694 pixels, in percent of the half.
      const disc = (40 / 347) * 100
      const boxes = spots.map((spot) => {
        const { first, span } = lyingTracks(spot)

        return {
          across: { from: spot.landscape.x - disc / 2, to: spot.landscape.x + disc / 2 },
          down: { from: first, to: first + span },
          name: { from: spot.landscape.x - spot.landscapeShare / 2, to: spot.landscape.x + spot.landscapeShare / 2 },
        }
      })

      expect(boxes).toHaveLength(lineUpSize)
      boxes.forEach((box, index) => {
        // Inside the half of the team. A percentage is rounded to a tenth.
        expect(box.name.from).toBeGreaterThanOrEqual(-0.1)
        expect(box.name.to).toBeLessThanOrEqual(100.1)
        boxes.slice(index + 1).forEach((other) => {
          expect(share(box.across, other.across) && share(box.down, other.down)).toBe(false)
        })
      })
    })
  })
})

describe('loweredSpots', () => {
  /** The names of a line-up with a long name for each of the players given, short elsewhere. */
  const names = (...long: number[]): string[] =>
    Array.from({ length: lineUpSize }, (_, index) => (long.includes(index) ? 'Voorbeeldstra' : 'Bos'))
  const lowered = (formation: string, ...long: number[]) => [...loweredSpots(formation, names(...long))]

  it('lowers the lone striker behind a long name at the same height', () => {
    // 4-2-3-1: the middle attacking midfielder is player 8 and the striker player 10.
    expect(lowered('4-2-3-1', 8, 10)).toEqual([10])
    expect(lowered('4-4-1-1', 9, 10)).toEqual([10])
  })

  it('leaves both where one name is short, or the two are at another height', () => {
    expect(lowered('4-2-3-1', 8)).toEqual([])
    expect(lowered('4-2-3-1', 10)).toEqual([])
    expect(lowered('4-2-3-1', 7, 10)).toEqual([])
  })

  it('measures the widest line of a long name, which breaks between words', () => {
    const list = names()
    list[8] = 'van der Meulen'
    list[10] = 'de Vries'

    expect([...loweredSpots('4-2-3-1', list)]).toEqual([])
  })

  it('counts a short name of more words whole, as it stays on one line', () => {
    const list = names(8)
    list[10] = 'van de Ven'

    expect([...loweredSpots('4-2-3-1', list)]).toEqual([10])
  })

  it('lowers the goalkeeper behind a middle defender, who has others above and below him', () => {
    expect(lowered('3-4-2-1', 0, 2)).toEqual([0])
  })

  it('lowers from fewer letters with five rows, where the columns are closest', () => {
    const list = names()
    // Two midfielders at the same height in neighbouring rows of two: 16 letters together.
    list[4] = 'Kasprzak'
    list[6] = 'Bergkamp'

    expect([...loweredSpots('3-2-2-2-1', list)]).toEqual([6])
    expect([...loweredSpots('4-2-2-2', list)]).toEqual([])
  })

  it('lowers nobody with three rows or fewer, where the columns are far enough apart', () => {
    expect(lowered('3-5-2', ...Array(lineUpSize).keys())).toEqual([])
    expect(lowered('5-3-2', ...Array(lineUpSize).keys())).toEqual([])
    expect(lowered('4-4', 0)).toEqual([])
  })
})

describe('hasFiveRows', () => {
  it('is true only for a formation with five rows of outfield players', () => {
    expect(hasFiveRows('4-1-2-1-2')).toBe(true)
    expect(hasFiveRows('4-2-3-1')).toBe(false)
    expect(hasFiveRows(null)).toBe(false)
  })
})
