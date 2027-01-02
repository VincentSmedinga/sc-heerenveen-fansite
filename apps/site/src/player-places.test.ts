import type { PlayerStart } from '@fansite/db/match-records'

import { describe, expect, it } from 'vitest'

import { playerPlacesOf } from './player-places'

/** In 4-3-3 the index 8 of the line-up is the left winger and 5 the left midfielder. */
const start = (at: number, values: Partial<PlayerStart> = {}): PlayerStart => ({
  at,
  formation: '4-3-3',
  placesUnknown: false,
  starters: 11,
  ...values,
})

const times = (count: number, at: number, values: Partial<PlayerStart> = {}) =>
  Array.from({ length: count }, () => start(at, values))

describe('playerPlacesOf', () => {
  it('counts each place, the most first, with whole percentages', () => {
    expect(playerPlacesOf([...times(14, 5), ...times(28, 8), ...times(6, 6)])).toEqual({
      places: [
        { name: 'Linksbuiten', percentage: 58, starts: 28 },
        { name: 'Linker middenvelder', percentage: 29, starts: 14 },
        { name: 'Centrale middenvelder', percentage: 13, starts: 6 },
      ],
      starts: 48,
    })
  })

  it('adds up the same place of different formations', () => {
    const places = playerPlacesOf([...times(3, 8), ...times(2, 7, { formation: '4-2-3-1' })])?.places

    expect(places).toEqual([{ name: 'Linksbuiten', percentage: 100, starts: 5 }])
  })

  it.each([
    ['a record of TheStatsAPI the editors did not save', { placesUnknown: true }],
    ['a record without eleven starters of ours', { starters: 10 }],
    ['a record without a formation', { formation: null }],
    ['a formation with two lines', { formation: '4-6' }],
    ['a start in goal', { at: 0 }],
  ])('does not count %s', (_, values) => {
    expect(playerPlacesOf([...times(5, 8), ...times(5, 10, values)])?.starts).toBe(5)
  })

  it('has no card with fewer than five counted starts', () => {
    expect(playerPlacesOf(times(4, 8))).toBeUndefined()
    expect(playerPlacesOf(times(5, 8))).toBeDefined()
  })

  it('leaves out a place with less than 10%, and keeps one with exactly 10%', () => {
    const found = playerPlacesOf([...times(17, 8), ...times(2, 5), ...times(1, 6)])

    expect(found?.places.map(({ name }) => name)).toEqual(['Linksbuiten', 'Linker middenvelder'])
    expect(found?.starts).toBe(20)
  })

  it('orders places with as many starts as the pitch does, from the attack', () => {
    const found = playerPlacesOf([...times(3, 1), ...times(3, 9)])

    expect(found?.places.map(({ name }) => name)).toEqual(['Spits', 'Linksback'])
  })
})
