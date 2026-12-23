import { describe, expect, it } from 'vitest'

import {
  hasFiveInARow,
  isCrowdedFormation,
  isPackedFormation,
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

/** The players of each track of the upright grid. */
const rowsOf = (spots: readonly PitchSpot[]) =>
  [...new Set(spots.map((spot) => spot.portrait.row))].map((row) => spots.filter((spot) => spot.portrait.row === row))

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

  it('puts the goalkeeper first, then the rows of the formation, each a track further up', () => {
    const spots = spotsOf('4-3-3', true)

    expect(spots).toHaveLength(lineUpSize)
    // sc Heerenveen is at the bottom: the first track is the room under the halfway line, the
    // attack comes next and the goalkeeper last.
    expect(spots.map((spot) => spot.portrait.row)).toEqual([5, 4, 4, 4, 4, 3, 3, 3, 2, 2, 2])
    expect(spots[0]?.portrait.x).toBe(50)
    // The opponent is at the top, with his goalkeeper in the first track after the room.
    expect(spotsOf('4-3-3', false).map((spot) => spot.portrait.row)).toEqual([2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5])
    expect(spots.map((spot) => spot.attack)).toEqual([...Array(8).fill(false), true, true, true])
  })

  it('has the tracks of the upright pitch: room for the discs, and a share of the length for each row', () => {
    expect(pitchLayout('4-3-3', lineUpSize, true)?.portraitRows).toBe(
      'calc(var(--hf-pitch-halfway-room) - var(--hf-pitch-dot) / 2) repeat(3, minmax(26.77cqw, auto)) minmax(calc(16.5cqw + var(--hf-pitch-dot) / 2), auto)',
    )
    expect(pitchLayout('4-4-2', lineUpSize, false)?.portraitRows).toBe(
      'calc(16.5cqw - var(--hf-pitch-dot) / 2) repeat(3, minmax(26.77cqw, auto)) minmax(calc(var(--hf-pitch-halfway-room) + var(--hf-pitch-dot) / 2), auto)',
    )
  })

  it('has half the length of the pitch for each team when its names fit', () => {
    // 11 to 5 for the whole pitch: 220 hundredths of its width, half for each team. The room
    // for half a disc is added to one end and taken from the other.
    const halfwayRoom = 13.2

    ;['4-3-3', '4-2-3-1', '4-1-2-1-2', '3-7'].forEach((formation) => {
      ;[true, false].forEach((ours) => {
        const rows = pitchLayout(formation, lineUpSize, ours)?.portraitRows ?? ''
        const [, count, step] = /repeat\((\d+), minmax\(([\d.]+)cqw, auto\)\)/u.exec(rows) ?? []
        const length = Number(count) * Number(step) + 16.5 + halfwayRoom

        expect(Math.abs(length - 110)).toBeLessThanOrEqual(0.05)
      })
    })
  })

  it('mirrors the opponent across the pitch and on the pitch that lies down', () => {
    const ours = spotsOf('4-4-2', true)
    const theirs = spotsOf('4-4-2', false)

    // The first row of the formation is the players 1 to 4. sc Heerenveen attacks up when
    // upright and to the right when lying down; the opponent the other way, so the left hand of
    // a team is on the left, then at the top for sc Heerenveen.
    expect(ours[1]?.portrait.x).toBeLessThan(ours[4]?.portrait.x ?? 0)
    expect(lyingTracks(ours[1]!).first).toBeLessThan(lyingTracks(ours[4]!).first)
    expect(theirs[1]?.portrait.x).toBeGreaterThan(theirs[4]?.portrait.x ?? 0)
    expect(lyingTracks(theirs[1]!).first).toBeGreaterThan(lyingTracks(theirs[4]!).first)
    // Lying down each team has its own half: ours runs to the right, theirs to the left.
    expect(ours[0]?.landscape.x).toBe(11.2)
    expect(theirs[0]?.landscape.x).toBe(88.8)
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

    expect(spots.slice(1, 5).map((spot) => spot.portrait.x)).toEqual([15.5, 38.5, 61.5, 84.5])
    expect(spots[1]?.share).toBe(21.9)
    expect(spots.slice(5, 8).map((spot) => spot.portrait.x)).toEqual([23.3, 50, 76.7])
  })

  it('gives a row of five or more a little more room to the side', () => {
    // The outer players of the row of five stand further out than those of a row of four.
    expect(spotsOf('3-5-2', true)[4]?.portrait.x).toBeLessThan(spotsOf('4-4-2', true)[1]?.portrait.x ?? 0)
  })

  it('keeps a name that lies down clear of the marks of the next column, also with five rows', () => {
    // The narrowest pitch that lies down, its distance between two columns of five rows, and
    // the half of a disc of 40 pixels with a mark that sticks out 6,4 pixels, in pixels.
    const width = 640
    const columns = (0.389 / 5) * width
    const discWithMark = 20 + 6.4
    const halfName = (((spotsOf('4-1-2-1-2', true)[0]?.landscapeShare ?? 0) / 100) * (width / 2)) / 2

    expect(halfName + discWithMark).toBeLessThanOrEqual(columns)
  })

  /** The players of each line of a pitch that breaks its rows, from the top, left to right. */
  const linesOf = (formation: string, ours: boolean) => {
    const spots = spotsOf(formation, ours)
    const columns = ['1 / span 2', '2 / span 2', '3 / span 2']
    const last = Math.max(...spots.map((spot) => spot.narrow.row))

    return Array.from({ length: last }, (_, line) =>
      spots
        .map((spot, player) => ({ player, spot }))
        .filter(({ spot }) => spot.narrow.row === line + 1)
        .toSorted((a, b) => columns.indexOf(a.spot.narrow.column) - columns.indexOf(b.spot.narrow.column))
        .map(({ player }) => player),
    )
  }

  it('breaks each row into lines of two, from left to right and from top to bottom on screen', () => {
    // The players of a 4-3-3: 0 is the goalkeeper, 1 to 4 defence, 5 to 7 midfield, 8 to 10
    // attack. Ours attacks up, so our attack is at the top and our first player on the left.
    expect(linesOf('4-3-3', true)).toEqual([[8, 9], [10], [5, 6], [7], [1, 2], [3, 4], [0]])
    // Theirs attacks down: its goalkeeper is at the top and its first player on the right.
    expect(linesOf('4-3-3', false)).toEqual([[0], [4, 3], [2, 1], [7, 6], [5], [10, 9], [8]])
  })

  it('puts a player alone on a line in the middle, and a pair in the two halves', () => {
    const columns = spotsOf('4-3-3', true).map((spot) => spot.narrow.column)

    expect(columns[0]).toBe('2 / span 2')
    expect(columns.slice(1, 5)).toEqual(['1 / span 2', '3 / span 2', '1 / span 2', '3 / span 2'])
    expect(columns.slice(8)).toEqual(['1 / span 2', '3 / span 2', '2 / span 2'])
  })

  it('leaves a row of one or two on one line', () => {
    expect(linesOf('4-4-2', true)[0]).toEqual([9, 10])
    expect(linesOf('4-4-2', true).at(-1)).toEqual([0])
  })

  it('keeps more room after the last line of a row, except after the last row of the team', () => {
    const ends = (formation: string, ours: boolean) =>
      [
        ...new Set(
          spotsOf(formation, ours)
            .filter((spot) => spot.narrow.rowEnd)
            .map((spot) => spot.narrow.row),
        ),
      ].toSorted((a, b) => a - b)

    // Ours from the top: the attack in lines 1 and 2, the midfield in 3 and 4, the defence in
    // 5 and 6 and the goalkeeper in 7, which is the last row of the team.
    expect(ends('4-3-3', true)).toEqual([2, 4, 6])
    expect(ends('4-3-3', false)).toEqual([1, 3, 5])
  })

  describe.each(formations)('%s', (formation) => {
    it.each([true, false])('has at most two beside each other where its rows break (%s)', (ours) => {
      const lines = linesOf(formation, ours)

      expect(lines.flat().toSorted((a, b) => a - b)).toEqual([...Array(lineUpSize).keys()])
      lines.forEach((line) => {
        expect(line.length).toBeGreaterThan(0)
        expect(line.length).toBeLessThanOrEqual(2)
      })
    })

    it.each([true, false])('lets the names of one row stand next to each other without touching (%s)', (ours) => {
      rowsOf(spotsOf(formation, ours)).forEach((row) => {
        const boxes = row.map((spot) => ({
          from: spot.portrait.x - spot.share / 2,
          to: spot.portrait.x + spot.share / 2,
        }))

        boxes.forEach((box, index) => {
          expect(box.from).toBeGreaterThanOrEqual(0)
          expect(box.to).toBeLessThanOrEqual(100)
          boxes.slice(index + 1).forEach((other) => {
            expect(share(box, other)).toBe(false)
          })
        })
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

  it('lowers nobody with three rows or fewer, where the columns are far enough apart', () => {
    expect(lowered('3-5-2', ...Array(lineUpSize).keys())).toEqual([])
    expect(lowered('5-3-2', ...Array(lineUpSize).keys())).toEqual([])
    expect(lowered('4-4', 0)).toEqual([])
  })
})
