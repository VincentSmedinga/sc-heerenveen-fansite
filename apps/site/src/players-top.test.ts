import { describe, expect, it } from 'vitest'

import { cleanSheetsSentence, crowdedLabel, firstPlaces, isCrowded } from './players-top'

const place = (position: number, count: number) => ({
  goals: 4 - position,
  players: Array.from({ length: count }, (_, index) => ({ givenName: 'A', id: `${position}-${index}`, surname: 'B' })),
  position,
})

describe('firstPlaces', () => {
  it('keeps three places, whatever number of players a place has', () => {
    const places = [place(1, 1), place(2, 2), place(4, 5), place(9, 1)] as never

    expect(firstPlaces(places)).toHaveLength(3)
  })
})

describe('a crowded place', () => {
  it('starts at three players, and is named by their number', () => {
    expect(isCrowded(place(1, 2) as never)).toBe(false)
    expect(isCrowded(place(1, 3) as never)).toBe(true)
    expect(crowdedLabel(place(1, 4) as never)).toBe('4 spelers')
  })
})

describe('cleanSheetsSentence', () => {
  it('names the number of times and the matches played, and not the last time', () => {
    expect(cleanSheetsSentence({ played: 39, sheets: 9 })).toEqual({
      count: '9 keer',
      rest: 'de nul gehouden in 39 wedstrijden',
    })
    expect(cleanSheetsSentence({ played: 1, sheets: 1 })).toEqual({
      count: '1 keer',
      rest: 'de nul gehouden in 1 wedstrijd',
    })
  })

  it('says "Nog niet" without a clean sheet this season', () => {
    expect(cleanSheetsSentence({ played: 3, sheets: 0 })).toEqual({
      rest: 'Nog niet de nul gehouden dit seizoen.',
    })
  })

  it('says without "nog" that a season that is over had no clean sheet', () => {
    expect(cleanSheetsSentence({ played: 3, sheets: 0 }, '1991/92')).toEqual({
      rest: 'In 1991/92 hebben we de nul niet gehouden.',
    })
  })
})
