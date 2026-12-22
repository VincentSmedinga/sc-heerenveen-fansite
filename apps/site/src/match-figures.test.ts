import { describe, expect, it } from 'vitest'

import { figuresOf, type MatchStatisticsNumbers } from './match-figures'

const none = {
  bigChancesAgainst: null,
  bigChancesFor: null,
  cornersAgainst: null,
  cornersFor: null,
  expectedGoalsAgainst: null,
  expectedGoalsFor: null,
  foulsAgainst: null,
  foulsFor: null,
  offsidesAgainst: null,
  offsidesFor: null,
  possessionAgainst: null,
  possessionFor: null,
  shotsAgainst: null,
  shotsFor: null,
  shotsOnTargetAgainst: null,
  shotsOnTargetFor: null,
} as const

// Made-up numbers, from the side of sc Heerenveen.
const statsApi: MatchStatisticsNumbers = {
  bigChancesAgainst: 1,
  bigChancesFor: 4,
  cornersAgainst: 3,
  cornersFor: 8,
  expectedGoalsAgainst: '0.64',
  expectedGoalsFor: '1.83',
  foulsAgainst: 11,
  foulsFor: 9,
  offsidesAgainst: 2,
  offsidesFor: 1,
  possessionAgainst: 38,
  possessionFor: 62,
  shotsAgainst: 7,
  shotsFor: 15,
  shotsOnTargetAgainst: 2,
  shotsOnTargetFor: 6,
  source: 'TheStatsAPI',
}

const old = { ...none, source: 'Oude fansite' } as const

const labelsOf = (rows: ReturnType<typeof figuresOf>) => rows.map((row) => row.label)

describe('figuresOf', () => {
  it('has the rows in the order of the card, with the unit of xG and possession', () => {
    const rows = figuresOf(statsApi, true)

    expect(labelsOf(rows)).toEqual([
      'Verwachte doelpunten (xG)',
      'Balbezit',
      'Schoten',
      'Schoten op doel',
      'Grote kansen',
      'Hoekschoppen',
      'Overtredingen',
      'Buitenspel',
    ])
    expect(rows.map((row) => row.unit)).toEqual([
      'decimal',
      'percent',
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ])
  })

  it('puts the numbers of sc Heerenveen on the left at home and on the right away', () => {
    expect(figuresOf(statsApi, true)[1]).toEqual({ away: 38, home: 62, label: 'Balbezit', unit: 'percent' })
    expect(figuresOf(statsApi, false)[1]).toEqual({ away: 62, home: 38, label: 'Balbezit', unit: 'percent' })
    expect(figuresOf(statsApi, false)[2]).toEqual({ away: 15, home: 7, label: 'Schoten' })
  })

  it('rounds xG to one decimal', () => {
    expect(figuresOf(statsApi, true)[0]).toMatchObject({ away: 0.6, home: 1.8 })
    expect(figuresOf({ ...statsApi, expectedGoalsAgainst: '0.05', expectedGoalsFor: '2.25' }, true)[0]).toMatchObject({
      away: 0.1,
      home: 2.3,
    })
  })

  it('leaves out a figure of which a number is empty, and keeps the others', () => {
    const rows = figuresOf(
      { ...statsApi, bigChancesFor: null, expectedGoalsAgainst: null, expectedGoalsFor: null, offsidesAgainst: null },
      true,
    )

    expect(labelsOf(rows)).toEqual(['Balbezit', 'Schoten', 'Schoten op doel', 'Hoekschoppen', 'Overtredingen'])
  })

  it('has no rows when no number is known', () => {
    expect(figuresOf({ ...none, source: 'TheStatsAPI' }, true)).toEqual([])
  })

  it('keeps a 0 of TheStatsAPI, also 0–0', () => {
    const rows = figuresOf({ ...statsApi, bigChancesAgainst: 0, bigChancesFor: 0, offsidesFor: 0 }, true)

    expect(rows.find((row) => row.label === 'Grote kansen')).toEqual({ away: 0, home: 0, label: 'Grote kansen' })
    expect(rows.find((row) => row.label === 'Buitenspel')).toEqual({ away: 2, home: 0, label: 'Buitenspel' })
  })

  it('has only corners, fouls and offsides for a row of the old fansite', () => {
    const row = {
      ...old,
      cornersAgainst: 2,
      cornersFor: 5,
      foulsAgainst: 10,
      foulsFor: 12,
      offsidesAgainst: 1,
      offsidesFor: 3,
    }

    expect(figuresOf({ ...row, possessionAgainst: 40, possessionFor: 60 }, false)).toEqual([
      { away: 5, home: 2, label: 'Hoekschoppen' },
      { away: 12, home: 10, label: 'Overtredingen' },
      { away: 3, home: 1, label: 'Buitenspel' },
    ])
  })

  it('leaves out a figure of 0–0 of the old fansite, which meant "not known" there', () => {
    const row = {
      ...old,
      cornersAgainst: 2,
      cornersFor: 5,
      foulsAgainst: 0,
      foulsFor: 0,
      offsidesAgainst: 0,
      offsidesFor: 1,
    }

    expect(labelsOf(figuresOf(row, true))).toEqual(['Hoekschoppen', 'Buitenspel'])
  })

  it('shows no card for a row of the old fansite with only 0–0', () => {
    const zeros = {
      ...old,
      cornersAgainst: 0,
      cornersFor: 0,
      foulsAgainst: 0,
      foulsFor: 0,
      offsidesAgainst: 0,
      offsidesFor: 0,
    }

    expect(figuresOf(zeros, true)).toEqual([])
  })
})
