import { describe, expect, it } from 'vitest'

import type { ComparedGoal, Comparison } from './match-conflicts.ts'

import { conflictRows } from './conflict-rows.ts'

const goal = (minute: number, player: string, over: Partial<ComparedGoal> = {}): ComparedGoal => ({
  minute,
  ours: true,
  ownGoal: false,
  penalty: false,
  player,
  playerId: null,
  stoppageMinutes: null,
  ...over,
})

function rows(compare: Comparison) {
  return conflictRows({
    newValue: 'oud Wikipedia',
    oldValue: 'onze invoer',
    part: compare.part,
    proposal: JSON.stringify({ attendance: null, compare, goals: [], part: compare.part, referee: null }),
  })
}

const goals = (entry: ComparedGoal[], wikipedia: ComparedGoal[]) => rows({ entry, part: 'goals', wikipedia }).rows

describe('the rows of a difference in the goals', () => {
  it('leaves out equal goals and names the minute, also the stoppage time', () => {
    expect(
      goals(
        [goal(63, 'Tom Jansen'), goal(75, 'Sem de Vries'), goal(90, 'Piet Bakker', { stoppageMinutes: 2 })],
        [goal(63, 'Tom Jansen'), goal(71, 'Sem de Vries'), goal(90, 'Piet Bakker', { stoppageMinutes: 3 })],
      ),
    ).toEqual([
      ['Minuut', '75’ Sem de Vries', '71’ Sem de Vries'],
      ['Minuut', '90+2’ Piet Bakker', '90+3’ Piet Bakker'],
    ])
  })

  it('names the scorer, the kind and the club, also together', () => {
    expect(goals([goal(71, 'Tom Jansen')], [goal(71, 'Sem de Vries')])).toEqual([
      ['Doelpuntenmaker', '71’ Tom Jansen', '71’ Sem de Vries'],
    ])
    expect(goals([goal(71, 'Tom Jansen', { penalty: true })], [goal(71, 'Tom Jansen')])).toEqual([
      ['Soort', '71’ Tom Jansen (strafschop)', '71’ Tom Jansen'],
    ])
    expect(goals([goal(71, 'Tom Jansen', { ours: false })], [goal(73, 'Tom Jansen', { ownGoal: true })])).toEqual([
      ['Minuut, soort, ploeg', '71’ Tom Jansen (tegenstander)', '73’ Tom Jansen (eigen doelpunt)'],
    ])
  })

  it('says "geen" for a goal on one side only', () => {
    expect(
      goals([goal(63, 'Tom Jansen'), goal(90, 'Tom Jansen', { stoppageMinutes: 9 })], [goal(63, 'Tom Jansen')]),
    ).toEqual([['Ontbrekend doelpunt', '90+9’ Tom Jansen', 'geen']])
    expect(goals([], [goal(5, 'Sem de Vries')])).toEqual([['Ontbrekend doelpunt', 'geen', '5’ Sem de Vries']])
  })

  it('pairs two goals with nothing in common only when both sides have as many', () => {
    expect(goals([goal(10, 'Tom Jansen')], [goal(20, 'Sem de Vries')])).toEqual([
      ['Minuut, doelpuntenmaker', '10’ Tom Jansen', '20’ Sem de Vries'],
    ])
    expect(goals([goal(10, 'Tom Jansen'), goal(30, 'Piet Bakker')], [goal(20, 'Sem de Vries')])).toEqual([
      ['Ontbrekend doelpunt', '10’ Tom Jansen', 'geen'],
      ['Ontbrekend doelpunt', 'geen', '20’ Sem de Vries'],
      ['Ontbrekend doelpunt', '30’ Piet Bakker', 'geen'],
    ])
  })

  it('is the two full values when two players are written the same', () => {
    expect(goals([goal(5, 'Jansen', { playerId: 1 })], [goal(5, 'Jansen', { playerId: 2 })])).toEqual([
      ['Doelpunten', 'onze invoer', 'oud Wikipedia'],
    ])
  })

  it('gives the full lines of both sides', () => {
    expect(rows({ entry: [goal(1, 'A')], part: 'goals', wikipedia: [goal(2, 'A')] }).lines).toEqual({
      entry: '1’ A',
      wikipedia: '2’ A',
    })
  })
})

describe('the rows of a difference in the facts', () => {
  it('has a row for each fact that differs, and none for one Wikipedia does not name', () => {
    const { lines, rows: found } = rows({
      entry: { attendance: 18000, note: 'Onze opmerking', referee: 'B. Nijhuis', stadium: 'Abe Lenstra' },
      part: 'facts',
      wikipedia: { attendance: 10000, note: null, referee: 'B. Nijhuis', stadium: 'De Kuip' },
    })

    expect(found).toEqual([
      ['Toeschouwers', '18.000', '10.000'],
      ['Stadion', 'Abe Lenstra', 'De Kuip'],
    ])
    expect(lines?.wikipedia).toBe('toeschouwers 10.000, scheidsrechter B. Nijhuis, stadion De Kuip, opmerking geen')
  })
})

describe('the rows of a difference that is not split', () => {
  it.each(['result', 'kickoff'] as const)('is one row for the %s, without full lines', (part) => {
    expect(conflictRows({ newValue: null, oldValue: 'sc Heerenveen 2–1 N.E.C.', part, proposal: null })).toEqual({
      rows: [[part === 'result' ? 'Uitslag' : 'Aftrap', 'sc Heerenveen 2–1 N.E.C.', 'niets']],
    })
  })

  it('is one row for goals or facts that waited from before', () => {
    expect(
      conflictRows({ newValue: 'b', oldValue: 'a', part: 'goals', proposal: '{"part":"goals","goals":[]}' }),
    ).toEqual({ lines: { entry: 'a', wikipedia: 'b' }, rows: [['Doelpunten', 'a', 'b']] })
  })
})
