import { describe, expect, it } from 'vitest'

import { amountOf, cutTopPlaces, restSentence } from './top-places'

/** Places of a ranking from the figures, the highest first: equal figures share a place. */
const cut = (figures: number[], places?: number) =>
  cutTopPlaces(figures, (figure) => figures.indexOf(figure) + 1, places === undefined ? {} : { places })

describe('cutTopPlaces', () => {
  it('keeps a group of three on the edge, with more than five names', () => {
    expect(cut([9, 8, 7, 6, 5, 5, 5, 4])).toEqual({ left: [], shown: [9, 8, 7, 6, 5, 5, 5] })
  })

  it('leaves a group of four on the edge out', () => {
    expect(cut([9, 8, 7, 6, 5, 5, 5, 5])).toEqual({ left: [5, 5, 5, 5], shown: [9, 8, 7, 6] })
  })

  it('keeps a group of four that does not take the list over five', () => {
    expect(cut([9, 5, 5, 5, 5, 4])).toEqual({ left: [], shown: [9, 5, 5, 5, 5] })
  })

  it('shows nothing when the first group is larger than five', () => {
    expect(cut([1, 1, 1, 1, 1, 1])).toEqual({ left: [1, 1, 1, 1, 1, 1], shown: [] })
  })

  it('has as many places as it is asked for', () => {
    expect(cut([5, 5, 5, 4, 4, 4, 4, 4], 4)).toEqual({ left: [4, 4, 4, 4, 4], shown: [5, 5, 5] })
  })

  it('counts an item with more names as that many', () => {
    const rows = [
      { names: 2, position: 1 },
      { names: 4, position: 3 },
    ]

    expect(cutTopPlaces(rows, (row) => row.position, { namesOf: (row) => row.names }).left).toEqual([rows[1]])
  })
})

describe('restSentence', () => {
  it('says one in words and more in figures', () => {
    expect(restSentence({ after: true, amount: amountOf(1, 'doelpunt', 'doelpunten'), count: 8 })).toBe(
      'en 8 spelers met één doelpunt',
    )
    expect(restSentence({ after: true, amount: amountOf(4, 'doelpunt', 'doelpunten'), count: 5, noun: 'clubs' })).toBe(
      'en 5 clubs met 4 doelpunten',
    )
  })

  it('has no "en" when nothing stands above it', () => {
    expect(restSentence({ after: false, amount: 'één kaart', count: 12 })).toBe('12 spelers met één kaart')
  })
})
