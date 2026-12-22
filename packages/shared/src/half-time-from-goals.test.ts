import { describe, expect, it } from 'vitest'

import type { HalfTimeGoal, HalfTimeMatch } from './half-time-from-goals.ts'

import { halfTimeFromGoals } from './half-time-from-goals.ts'

const played = (goalsFor: number, goalsAgainst: number, extra: Partial<HalfTimeMatch> = {}): HalfTimeMatch => ({
  afterNinetyAgainst: null,
  afterNinetyFor: null,
  extraTime: false,
  goalsAgainst,
  goalsFor,
  status: 'played',
  ...extra,
})

const goal = (minute: null | number, ours = true, stoppageMinutes: null | number = null): HalfTimeGoal => ({
  minute,
  ours,
  stoppageMinutes,
})

describe('halfTimeFromGoals', () => {
  it('gives 0-0 for a match that ended 0-0 without goals', () => {
    expect(halfTimeFromGoals(played(0, 0), [])).toEqual({ against: 0, for: 0 })
  })

  it('gives nothing for a result without goals', () => {
    expect(halfTimeFromGoals(played(2, 1), [])).toBeNull()
  })

  it('counts the goals up to minute 45 for the right side', () => {
    const goals = [goal(12), goal(30, false), goal(70), goal(88, false)]

    expect(halfTimeFromGoals(played(2, 2), goals)).toEqual({ against: 1, for: 1 })
  })

  it('gives nothing for a goal without a minute', () => {
    expect(halfTimeFromGoals(played(1, 0), [goal(null)])).toBeNull()
  })

  it('gives nothing when there are fewer or more goals than the result says', () => {
    expect(halfTimeFromGoals(played(2, 0), [goal(10)])).toBeNull()
    expect(halfTimeFromGoals(played(1, 0), [goal(10), goal(20, false)])).toBeNull()
    expect(halfTimeFromGoals(played(1, 0), [goal(10), goal(20)])).toBeNull()
  })

  it('gives nothing for a match that is not played or has no result', () => {
    expect(halfTimeFromGoals({ ...played(0, 0), status: 'scheduled' }, [])).toBeNull()
    expect(halfTimeFromGoals({ ...played(0, 0), goalsFor: null }, [])).toBeNull()
  })

  it('puts 45+2 in the first half and minute 45 without added time too', () => {
    expect(halfTimeFromGoals(played(1, 1), [goal(45, true, 2), goal(45, false)])).toEqual({ against: 1, for: 1 })
  })

  it('gives nothing for minute 46 or 47 without added time', () => {
    expect(halfTimeFromGoals(played(1, 0), [goal(46)])).toBeNull()
    expect(halfTimeFromGoals(played(1, 0), [goal(47)])).toBeNull()
  })

  it('puts minute 46 with added time and minute 48 in the second half', () => {
    expect(halfTimeFromGoals(played(1, 1), [goal(46, true, 1), goal(48, false)])).toEqual({ against: 0, for: 0 })
  })

  it('counts an own goal for the side that benefits, as ours says', () => {
    // Our opponent scores into his own net: ours is true.
    expect(halfTimeFromGoals(played(1, 1), [goal(10, true), goal(20, false)])).toEqual({ against: 1, for: 1 })
  })

  it('counts a penalty like any goal', () => {
    expect(halfTimeFromGoals(played(1, 0), [goal(40)])).toEqual({ against: 0, for: 1 })
  })

  it('checks the goals against the score after 90 minutes with extra time', () => {
    const match = played(2, 1, { afterNinetyAgainst: 1, afterNinetyFor: 1, extraTime: true })

    expect(halfTimeFromGoals(match, [goal(10), goal(60, false), goal(105)])).toEqual({ against: 0, for: 1 })
    expect(halfTimeFromGoals(match, [goal(10), goal(60, false), goal(90, true, 3)])).toBeNull()
  })

  it('gives nothing for extra time without the score after 90 minutes', () => {
    expect(halfTimeFromGoals(played(1, 0, { extraTime: true }), [goal(100)])).toBeNull()
  })

  it('ignores a goal after minute 90 in extra time', () => {
    const match = played(1, 0, { afterNinetyAgainst: 0, afterNinetyFor: 0, extraTime: true })

    expect(halfTimeFromGoals(match, [goal(110)])).toEqual({ against: 0, for: 0 })
  })
})
