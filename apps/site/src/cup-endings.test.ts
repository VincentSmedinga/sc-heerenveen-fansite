import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { cupEndingsOf } from './cup-endings'
import { earlierResults } from './test-results'

const [league, , cupDefeat] = earlierResults as [AllMatch, AllMatch, AllMatch]

/** A played cup match, a win in 90 minutes unless `own` says otherwise. */
const cup = (own: Partial<AllMatch> = {}): AllMatch => ({
  ...cupDefeat,
  extraTime: false,
  goalsAgainst: 0,
  goalsFor: 2,
  penaltiesAgainst: null,
  penaltiesFor: null,
  status: 'played',
  ...own,
})

/** Each row as its label and the matches played, won, drawn and lost. */
const rowsOf = (matches: AllMatch[]) =>
  cupEndingsOf(matches).map(({ drawn, label, lost, played, won }) => `${label} ${played} ${won} ${drawn} ${lost}`)

describe('cupEndingsOf', () => {
  it('counts each way a cup match ended, with the wins, draws and losses of each', () => {
    expect(
      rowsOf([
        cup(),
        cup({ goalsAgainst: 3, goalsFor: 1 }),
        cup({ extraTime: true, goalsAgainst: 1, goalsFor: 2 }),
        cup({ extraTime: true, goalsAgainst: 3, goalsFor: 2 }),
        cup({ extraTime: true, goalsAgainst: 1, goalsFor: 1, penaltiesAgainst: 3, penaltiesFor: 4 }),
      ]),
    ).toEqual(['In 90 minuten 2 1 0 1', 'Na verlenging 2 1 0 1', 'Na strafschoppen 1 1 0 0'])
  })

  it('counts a shoot-out we won as a win and one we lost as a loss, never as a draw', () => {
    expect(
      rowsOf([
        cup({ extraTime: true, goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 4, penaltiesFor: 5 }),
        cup({ extraTime: true, goalsAgainst: 0, goalsFor: 0, penaltiesAgainst: 7, penaltiesFor: 6 }),
      ])[2],
    ).toBe('Na strafschoppen 2 1 0 1')
  })

  it('counts a shoot-out without extra time after a shoot-out', () => {
    expect(rowsOf([cup({ goalsAgainst: 1, goalsFor: 1, penaltiesAgainst: 2, penaltiesFor: 4 })])[2]).toBe(
      'Na strafschoppen 1 1 0 0',
    )
  })

  it('counts a draw in the group stage in 90 minutes', () => {
    expect(rowsOf([cup({ goalsAgainst: 1, goalsFor: 1, round: 'Groepsfase', season: '1995/96' })])[0]).toBe(
      'In 90 minuten 1 0 1 0',
    )
  })

  it('keeps every row, in its order, also with 0', () => {
    expect(rowsOf([cup()])).toEqual(['In 90 minuten 1 1 0 0', 'Na verlenging 0 0 0 0', 'Na strafschoppen 0 0 0 0'])
  })

  it('counts the current season, and no match called off, without a score or outside the cup', () => {
    expect(
      rowsOf([
        cup({ season: '2026/27' }),
        cup({ goalsAgainst: null, goalsFor: null, status: 'cancelled' }),
        cup({ goalsAgainst: null, goalsFor: null, status: 'result_unknown' }),
        cup({ goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
        cup({ goalsAgainst: null, goalsFor: null, status: 'postponed' }),
        { ...league, extraTime: true },
        cup({ competition: 'Johan Cruijff Schaal', extraTime: true, penaltiesAgainst: 2, penaltiesFor: 4 }),
      ]),
    ).toEqual(['In 90 minuten 1 1 0 0', 'Na verlenging 0 0 0 0', 'Na strafschoppen 0 0 0 0'])
  })

  it('has three rows of 0 without a cup match', () => {
    expect(rowsOf([league])).toEqual(['In 90 minuten 0 0 0 0', 'Na verlenging 0 0 0 0', 'Na strafschoppen 0 0 0 0'])
  })
})
