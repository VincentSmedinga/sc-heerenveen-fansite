import { describe, expect, it } from 'vitest'

import { topWithTies } from './top-with-ties'

const countsOf = (...counts: number[]) => topWithTies(counts, (count) => count)

describe('the top of a list with a tie at the edge', () => {
  it('leaves a list of five or fewer whole, also when all of it was counted as often', () => {
    expect(countsOf(1, 1, 1, 1, 1)).toEqual({ shown: [1, 1, 1, 1, 1] })
    expect(countsOf(3, 2)).toEqual({ shown: [3, 2] })
  })

  it('keeps the items that are level with the fifth when they are three together', () => {
    expect(countsOf(9, 8, 7, 6, 5, 5, 5, 4)).toEqual({ shown: [9, 8, 7, 6, 5, 5, 5] })
  })

  it('leaves them out, to be said in words, when they are four together', () => {
    expect(countsOf(9, 8, 7, 6, 5, 5, 5, 5, 4)).toEqual({
      shown: [9, 8, 7, 6],
      tied: { count: 5, items: [5, 5, 5, 5] },
    })
  })

  it('shows nothing above the line when every item is level', () => {
    expect(countsOf(1, 1, 1, 1, 1, 1)).toEqual({ shown: [], tied: { count: 1, items: [1, 1, 1, 1, 1, 1] } })
  })
})
