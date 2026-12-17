import { describe, expect, it } from 'vitest'

import {
  arrangeStarters,
  type OrderPlayer,
  type Place,
  placesOfFormation,
  type Position,
  rememberPlaces,
} from './thestatsapi-order.ts'

// Every player here is made up.

const noFixed = {}

/** Eleven players with the ids 1 to 11, in the order given, and no line from the files. */
const players = (ids: readonly number[], position?: (id: number) => Position | undefined): OrderPlayer[] =>
  ids.map((id) => ({ id, name: `Speler ${id}`, position: position?.(id) }))

/** The ids in the order the arrangement gives them. */
const orderOf = (list: readonly OrderPlayer[], result: ReturnType<typeof arrangeStarters>) =>
  result?.order.map((index) => list[index]!.id)

// The made-up club: 1 keeps goal, 2 to 5 defend from left to right, 6 and 7 are midfielders,
// 8 plays behind the striker, 9 and 11 play on the wings, 10 is the striker. In a 4-3-3 the
// midfield is 6, 8, 7.
const in433 = [1, 2, 3, 4, 5, 6, 8, 7, 9, 10, 11]
const in4231 = [1, 2, 3, 4, 5, 6, 7, 9, 8, 11, 10]

describe('placesOfFormation', () => {
  it('lists the keeper first, then each row from the back to the front and from left to right', () => {
    const places = placesOfFormation('4-3-3')!

    expect(places).toHaveLength(11)
    expect(places[0]).toEqual({ depth: 0, side: 0.5 })
    expect(places.slice(1, 5).map((place) => place.side)).toEqual([0, 1 / 3, 2 / 3, 1])
    expect(places[5]!.depth).toBeLessThan(places[8]!.depth)
    expect(places[10]).toEqual({ depth: 1, side: 1 })
    expect(places[9]).toEqual({ depth: 1, side: 0.5 })
  })

  it('has no places for something that is not a formation of ten field players', () => {
    expect(placesOfFormation(null)).toBeUndefined()
    expect(placesOfFormation('')).toBeUndefined()
    expect(placesOfFormation('4-4-4')).toBeUndefined()
  })
})

describe('rememberPlaces', () => {
  it('leaves out a report without a formation or without eleven starters', () => {
    const memory = rememberPlaces([
      { formation: null, starters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
      { formation: '4-3-3', starters: [1, 2, 3] },
    ])

    expect(memory.size).toBe(0)
  })

  it('does not count a starter who is not in the squad', () => {
    const memory = rememberPlaces([{ formation: '4-3-3', starters: [1, null, 3, 4, 5, 6, 7, 8, 9, 10, 11] }])

    expect(memory.has(1)).toBe(true)
    expect(memory.size).toBe(10)
  })
})

describe('arrangeStarters', () => {
  const season = rememberPlaces([
    { formation: '4-3-3', starters: in433 },
    { formation: '4-3-3', starters: in433 },
    { formation: '4-2-3-1', starters: in4231 },
  ])

  it('puts every player on a place of his own, also two who usually stand in the same one', () => {
    // 9 and 12 both stand on the left wing in every report; one of them has to give way.
    const memory = rememberPlaces([
      { formation: '4-3-3', starters: in433 },
      { formation: '4-3-3', starters: [1, 2, 3, 4, 5, 6, 8, 7, 12, 10, 11] },
    ])
    const list = players([1, 2, 3, 4, 5, 6, 8, 7, 9, 12, 11])
    const result = arrangeStarters(list, '4-3-3', memory, noFixed)

    expect(new Set(result!.order).size).toBe(11)
    expect(orderOf(list, result)!.slice(0, 8)).toEqual([1, 2, 3, 4, 5, 6, 8, 7])
    // 9 keeps the wing, and 12, who stood there in one report, takes the place that is left.
    expect(orderOf(list, result)![8]).toBe(9)
    expect(orderOf(list, result)![9]).toBe(12)
    expect(orderOf(list, result)![10]).toBe(11)
  })

  it('learns from reports in another formation', () => {
    // The files give the starters in an order that says nothing, and only 4-2-3-1 is known.
    const memory = rememberPlaces([
      { formation: '4-2-3-1', starters: in4231 },
      { formation: '4-2-3-1', starters: in4231 },
    ])
    const scrambled = [10, 11, 9, 8, 7, 6, 5, 4, 3, 2, 1]
    const list = players(scrambled)
    const result = arrangeStarters(list, '4-3-3', memory, noFixed)

    const ordered = orderOf(list, result)!

    expect(ordered.slice(0, 5)).toEqual([1, 2, 3, 4, 5])
    // The striker stays in the point of the attack: the places in between are a close call.
    expect(ordered[9]).toBe(10)
    expect(new Set(ordered.slice(5))).toEqual(new Set([6, 7, 8, 9, 10, 11]))
  })

  it('puts a player no report knows in the line that the files give him', () => {
    // 13 is new and a forward: he takes the place of the striker the reports have no one for.
    const list = players([1, 2, 3, 4, 5, 6, 8, 7, 9, 13, 11], (id) => (id === 13 ? 'F' : undefined))
    const result = arrangeStarters(list, '4-3-3', season, noFixed)

    expect(orderOf(list, result)![9]).toBe(13)
    expect(result!.unreported).toEqual(['Speler 13'])
  })

  it('lets the line of the files settle a player whose reports differ', () => {
    // 20 and 21 each stood on the left of the midfield once and on the left wing once.
    const swap = (first: number, second: number) => in433.map((id) => (id === 6 ? first : id === 9 ? second : id))
    const memory = rememberPlaces([
      { formation: '4-3-3', starters: swap(20, 21) },
      { formation: '4-3-3', starters: swap(21, 20) },
    ])
    const list = players([20, 21, 1, 2, 3, 4, 5, 8, 7, 10, 11], (id) => (id === 20 ? 'F' : id === 21 ? 'M' : undefined))
    const ordered = orderOf(list, arrangeStarters(list, '4-3-3', memory, noFixed))!

    // Without the line the first of the two in the file would take the midfield.
    expect([ordered[5], ordered[8]]).toEqual([21, 20])
  })

  it('puts a new midfielder in the midfield and a new defender in the defence', () => {
    const list = players([1, 2, 3, 4, 14, 6, 8, 13, 9, 10, 11], (id) => (id === 13 ? 'M' : id === 14 ? 'D' : undefined))
    const ordered = orderOf(list, arrangeStarters(list, '4-3-3', season, noFixed))!

    expect(ordered.slice(1, 5)).toContain(14)
    expect(ordered.slice(5, 8)).toContain(13)
  })

  it('gives a player on the list of fixed places that place', () => {
    const list = players([1, 2, 3, 4, 5, 6, 8, 7, 10, 9, 11])
    // Without the list, 10 and 9 would swap back to where the reports have them.
    const free = orderOf(list, arrangeStarters(list, '4-3-3', season, noFixed))!
    const fixed = arrangeStarters(list, '4-3-3', season, { 'Speler 9': { depth: 1, side: 0.5 } })

    expect(free[9]).toBe(10)
    expect(orderOf(list, fixed)![9]).toBe(9)
  })

  it('keeps the keeper on the place of the keeper, also when no report knows him', () => {
    const list = players([20, 2, 3, 4, 5, 6, 8, 7, 9, 10, 11], (id) => (id === 20 ? 'G' : undefined))
    const ordered = orderOf(list, arrangeStarters(list, '4-3-3', season, noFixed))!

    expect(ordered[0]).toBe(20)
  })

  it('keeps a keeper of the reports in goal, even when the files do not say he is one', () => {
    const list = players([2, 3, 4, 5, 6, 8, 7, 9, 10, 11, 1])

    expect(orderOf(list, arrangeStarters(list, '4-3-3', season, noFixed))![0]).toBe(1)
  })

  it('gives the same order for the same input, and settles a tie by the order of the files', () => {
    const none = rememberPlaces([])
    const list = players([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    const first = arrangeStarters(list, '4-3-3', none, noFixed)
    const second = arrangeStarters(list, '4-3-3', none, noFixed)

    expect(second).toEqual(first)
    // Nothing is known: everyone keeps his place of the file.
    expect(first!.order).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(first!.unreported).toHaveLength(11)
  })

  it('gives nothing for a formation that is not usable, or a number of players other than eleven', () => {
    expect(arrangeStarters(players([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), null, season, noFixed)).toBeUndefined()
    expect(arrangeStarters(players([1, 2, 3]), '4-3-3', season, noFixed)).toBeUndefined()
  })

  it('predicts each report of a made-up season from the others, with at least three of four starters right', () => {
    const all: { formation: string; starters: number[] }[] = [
      { formation: '4-3-3', starters: in433 },
      { formation: '4-3-3', starters: [1, 2, 3, 4, 5, 6, 8, 12, 9, 10, 11] },
      { formation: '4-3-3', starters: [1, 2, 3, 4, 13, 6, 8, 7, 9, 10, 11] },
      { formation: '4-2-3-1', starters: in4231 },
      { formation: '4-2-3-1', starters: in4231 },
      { formation: '4-2-3-1', starters: [1, 2, 3, 4, 5, 6, 12, 9, 8, 11, 10] },
      { formation: '4-3-3', starters: in433 },
    ]
    const position = (id: number): Position =>
      id === 1 ? 'G' : id <= 5 || id === 13 ? 'D' : id <= 8 || id === 12 ? 'M' : 'F'
    let right = 0
    let total = 0

    for (const [left, report] of all.entries()) {
      const memory = rememberPlaces(all.filter((_, index) => index !== left))
      // The files give the starters in an order that tells nothing: sorted by id.
      const list = players(
        report.starters.toSorted((a, b) => a - b),
        position,
      )
      const ordered = orderOf(list, arrangeStarters(list, report.formation, memory, noFixed))!

      right += ordered.filter((id, index) => id === report.starters[index]).length
      total += 11
    }

    expect(right / total).toBeGreaterThanOrEqual(0.75)
  })
})

describe('the closeness of places', () => {
  it('is stored as places of a formation, so a place of 4-2-3-1 is on the same scale as 4-3-3', () => {
    const places = (placesOfFormation('4-2-3-1') as Place[]).map((place) => place.depth)

    expect(Math.min(...places)).toBe(0)
    expect(Math.max(...places)).toBe(1)
  })
})
