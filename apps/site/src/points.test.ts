import { describe, expect, it } from 'vitest'

import { countsTwoPointSeason, pointsNote, pointsOfSeason, pointsOverSeasons, pointsRule, threePoints } from './points'

const of = (...seasons: string[]) => seasons.map((season) => ({ season }))

describe('the points of a card', () => {
  it('counts two for a win in a season until 1994/95, and says so', () => {
    for (const season of ['1990/91', '1994/95']) {
      expect(pointsOfSeason(season)).toEqual({ perWin: 2 })
      expect(pointsNote(pointsOfSeason(season))).toBe('2 voor winst en 1 voor gelijk')
    }
  })

  it('counts three for a win from 1995/96 on, and a card without a rule says nothing', () => {
    for (const season of ['1995/96', '2026/27']) {
      expect(pointsOfSeason(season)).toEqual({ perWin: 3 })
      expect(pointsNote(pointsOfSeason(season))).toBeUndefined()
    }
    expect(pointsNote(threePoints)).toBeUndefined()
  })

  it('counts three for a win over more seasons, and says so when one of them gave two', () => {
    const count = pointsOverSeasons(of('1994/95', '1995/96', '2026/27'))

    expect(count).toEqual({ includesTwoPointSeasons: true, perWin: 3 })
    expect(pointsNote(count)).toBe('3 voor winst en 1 voor gelijk, ook tot en met 1994/95')
  })

  it('says nothing over seasons that all gave three, or over no matches', () => {
    for (const matches of [of('1995/96', '2026/27'), []]) {
      expect(pointsNote(pointsOverSeasons(matches))).toBeUndefined()
      expect(pointsRule(pointsOverSeasons(matches))).toBe('3 voor winst en 1 voor gelijk')
    }
  })

  it('knows whether a match is of a season with two points for a win', () => {
    expect(countsTwoPointSeason(of('2026/27', '1992/93'))).toBe(true)
    expect(countsTwoPointSeason(of('1995/96'))).toBe(false)
  })
})
