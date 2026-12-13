import { describe, expect, it } from 'vitest'

import { byClock, goalsAddUp, isScoreCertain, scoresAfter } from './goal-score'

const at = (minute: null | number, ours: boolean, stoppageMinutes: null | number = null) => ({
  minute,
  ours,
  stoppageMinutes,
})

describe('byClock', () => {
  it('puts added time before the next half and a goal without a minute last, else keeps the order', () => {
    const goals = [at(null, true), at(46, true), at(45, false, 2), at(12, true), at(12, false), at(null, false)]

    expect(goals.toSorted(byClock)).toEqual([goals[3], goals[4], goals[2], goals[1], goals[0], goals[5]])
  })
})

describe('isScoreCertain', () => {
  const goals = [at(1, true), at(2, false), at(3, true)]

  it('needs a minute for every goal and goals of both clubs that add up to the result', () => {
    expect(isScoreCertain(goals, { goalsAgainst: 1, goalsFor: 2 })).toBe(true)
    expect(isScoreCertain([...goals, at(null, true)], { goalsAgainst: 1, goalsFor: 3 })).toBe(false)
    expect(goalsAddUp(goals, { goalsAgainst: 0, goalsFor: 2 })).toBe(false)
    expect(goalsAddUp(goals, { goalsAgainst: 1, goalsFor: null })).toBe(false)
  })
})

describe('scoresAfter', () => {
  it('counts the goals in order, the home club first', () => {
    const goals = [at(1, true), at(2, false), at(3, true)]

    expect(scoresAfter(goals, true)).toEqual([
      { away: 0, home: 1 },
      { away: 1, home: 1 },
      { away: 1, home: 2 },
    ])
    expect(scoresAfter(goals, false)).toEqual([
      { away: 1, home: 0 },
      { away: 1, home: 1 },
      { away: 2, home: 1 },
    ])
  })
})
