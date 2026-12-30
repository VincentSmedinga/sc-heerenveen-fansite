import { describe, expect, it } from 'vitest'

import { compareResults, letterOf, resultOf, type Scored, shootOutOf } from './match-result'

describe('resultOf', () => {
  it('decides by the goals when there was no shoot-out', () => {
    expect(resultOf({ goalsAgainst: 0, goalsFor: 2 })).toBe('win')
    expect(resultOf({ goalsAgainst: 1, goalsFor: 1 })).toBe('draw')
    expect(resultOf({ goalsAgainst: 3, goalsFor: 2, penaltiesAgainst: null, penaltiesFor: null })).toBe('loss')
  })

  it('decides by the shoot-out when there was one: a cup tie knows no draw', () => {
    expect(resultOf({ goalsAgainst: 1, goalsFor: 1, penaltiesAgainst: 3, penaltiesFor: 4 })).toBe('win')
    expect(resultOf({ goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 5, penaltiesFor: 4 })).toBe('loss')
  })

  it('gives the letters of the form', () => {
    expect(letterOf({ goalsAgainst: 0, goalsFor: 1 })).toBe('W')
    expect(letterOf({ goalsAgainst: 0, goalsFor: 0 })).toBe('G')
    expect(letterOf({ goalsAgainst: 1, goalsFor: 1, penaltiesAgainst: 5, penaltiesFor: 4 })).toBe('V')
  })
})

describe('compareResults', () => {
  const score = (goalsFor: number, goalsAgainst: number, shootOut?: [number, number]): Scored => ({
    goalsAgainst,
    goalsFor,
    penaltiesAgainst: shootOut?.[1],
    penaltiesFor: shootOut?.[0],
  })
  const ordered = (...list: Scored[]) =>
    list.toSorted(compareResults).map(({ goalsAgainst, goalsFor }) => `${goalsFor}–${goalsAgainst}`)

  it('decides by the goal difference before the number of goals', () => {
    expect(ordered(score(8, 3), score(6, 0))).toEqual(['6–0', '8–3'])
    expect(ordered(score(0, 6), score(3, 8))).toEqual(['3–8', '0–6'])
  })

  it('puts more goals higher for a win and a draw, and lower for a defeat', () => {
    expect(ordered(score(5, 0), score(8, 3))).toEqual(['8–3', '5–0'])
    expect(ordered(score(1, 1), score(3, 3))).toEqual(['3–3', '1–1'])
    expect(ordered(score(3, 8), score(0, 5))).toEqual(['0–5', '3–8'])
  })

  it('puts a shoot-out that was lost after the level scores, the one with more goals lowest', () => {
    expect(ordered(score(3, 3, [2, 4]), score(0, 0), score(1, 1, [2, 4]), score(2, 2, [4, 2]))).toEqual([
      '2–2',
      '0–0',
      '1–1',
      '3–3',
    ])
  })

  it('leaves two equal results to the caller', () => {
    expect(compareResults(score(3, 8), score(3, 8))).toBe(0)
  })
})

describe('shootOutOf', () => {
  it('gives both scores for a shoot-out and nothing without one', () => {
    expect(shootOutOf({ penaltiesAgainst: 3, penaltiesFor: 4 })).toEqual({ penaltiesAgainst: 3, penaltiesFor: 4 })
    expect(shootOutOf({ penaltiesAgainst: null, penaltiesFor: null })).toEqual({})
  })
})
