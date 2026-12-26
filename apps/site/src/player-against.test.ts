import { describe, expect, it } from 'vitest'

import { type AgainstMatch, againstNewestFirst } from './player-against'

const match = (id: number, club: string, day: string): AgainstMatch => ({
  club,
  competition: 'Eredivisie',
  day,
  extraTime: false,
  goals: [],
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  id,
  minutes: 90,
  neutral: false,
  round: String(id),
  season: '2001/02',
})

describe('againstNewestFirst', () => {
  it('puts the newest match first, also when he played for more clubs', () => {
    const result = againstNewestFirst([
      match(1, 'Ajax', '2001-10-13'),
      match(2, 'Vitesse', '2003-03-02'),
      match(3, 'Ajax', '2005-04-09'),
      match(4, 'Ajax', '2003-01-01'),
      match(5, 'Vitesse', '2004-05-06'),
    ])

    expect(result?.map(({ id }) => id)).toEqual([3, 5, 2, 4, 1])
  })

  it('orders two matches of the same day by their id', () => {
    const result = againstNewestFirst([match(2, 'Vitesse', '2002-03-02'), match(3, 'Ajax', '2002-03-02')])

    expect(result?.map(({ id }) => id)).toEqual([3, 2])
  })

  it('has no card without matches', () => {
    expect(againstNewestFirst([])).toBeUndefined()
  })
})
