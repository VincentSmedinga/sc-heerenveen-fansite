import { describe, expect, it } from 'vitest'

import type { DerivedStatsApiReport, StatsApiGoal, StoredGoal } from './thestatsapi-report.ts'

import { linkStatsApiGoals } from './thestatsapi-report.ts'

// Every name here is made up: the data of TheStatsAPI is never in the repository.

/** A report with these scorers: each goal of the files is by the player of the same place. */
function reportOf(scorers: { fileName: string; ours?: boolean }[], goals: Partial<StatsApiGoal>[]) {
  return {
    appearances: scorers.map((scorer) => ({
      fileName: scorer.fileName,
      name: scorer.fileName,
      ours: scorer.ours ?? false,
      playerId: null,
    })),
    assists: scorers.map(() => 0),
    goals: goals.map((goal, index) => ({
      appearance: index,
      minute: 30,
      ours: false,
      ownGoal: false,
      stoppage: null,
      ...goal,
    })),
  } as unknown as DerivedStatsApiReport
}

const goalOf = (values: Partial<StoredGoal> = {}): StoredGoal => ({
  id: 1,
  minute: 30,
  name: 'Bes Gost',
  ours: false,
  ownGoal: false,
  penalty: false,
  personName: 'Bes Gost',
  playerId: null,
  stoppageMinutes: null,
  ...values,
})

describe('the third round of linkStatsApiGoals: the first name in the same minute (#2355)', () => {
  const one = () => reportOf([{ fileName: 'Bes Gast' }], [{}])

  it('links a goal of the opponent whose surname the files write differently', () => {
    expect(linkStatsApiGoals(one(), [goalOf()])).toEqual([
      { appearance: 0, assist: null, byFirstName: true, goalId: 1 },
    ])
  })

  it('links a goal in the added time of the same half', () => {
    const report = reportOf([{ fileName: 'Bes Gast' }], [{ minute: 45, stoppage: 2 }])

    expect(linkStatsApiGoals(report, [goalOf({ minute: 45, stoppageMinutes: 2 })])[0]!.appearance).toBe(0)
    expect(linkStatsApiGoals(report, [goalOf({ minute: 45, stoppageMinutes: 1 })])[0]!.appearance).toBeNull()
  })

  it('does not link another first name, or another minute', () => {
    expect(linkStatsApiGoals(one(), [goalOf({ personName: 'Cas Gost' })])[0]!.appearance).toBeNull()
    expect(linkStatsApiGoals(one(), [goalOf({ minute: 31 })])[0]!.appearance).toBeNull()
    expect(
      linkStatsApiGoals(reportOf([{ fileName: 'Bes Gast' }], [{ minute: 36 }]), [goalOf()])[0]!.appearance,
    ).toBeNull()
  })

  it('does not link when two goals of the files fit', () => {
    const report = reportOf([{ fileName: 'Bes Gast' }, { fileName: 'Bes Gest' }], [{}, {}])

    expect(linkStatsApiGoals(report, [goalOf()])[0]!.appearance).toBeNull()
  })

  it('does not link a goal of ours, an own goal or a goal without a person', () => {
    const ours = reportOf([{ fileName: 'Bes Gast', ours: true }], [{ ours: true }])
    const own = reportOf([{ fileName: 'Bes Gast' }], [{ ownGoal: true }])

    expect(linkStatsApiGoals(ours, [goalOf({ ours: true })])[0]!.appearance).toBeNull()
    expect(linkStatsApiGoals(own, [goalOf({ ownGoal: true })])[0]!.appearance).toBeNull()
    expect(linkStatsApiGoals(one(), [goalOf({ personName: null })])[0]!.appearance).toBeNull()
  })

  it('does not take a goal of the files that another goal already uses', () => {
    const links = linkStatsApiGoals(one(), [goalOf({ id: 1, name: 'Bes Gast' }), goalOf({ id: 2 })])

    expect(links.map((link) => [link.appearance, link.byFirstName])).toEqual([
      [0, false],
      [null, false],
    ])
  })
})
