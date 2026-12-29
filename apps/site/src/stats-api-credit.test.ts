import { statsApiReportSource } from '@fansite/db/schema'
import { describe, expect, it } from 'vitest'

import { hasStatsApiReport, statsApiCreditProps, statsApiMatchCreditProps } from './stats-api-credit'

describe('hasStatsApiReport', () => {
  it('is true when one of the sources is TheStatsAPI', () => {
    expect(hasStatsApiReport([null, 'Oude fansite', statsApiReportSource])).toBe(true)
  })

  it('is false for other sources, no source and no report', () => {
    expect(hasStatsApiReport([null, 'Oude fansite', 'Redactie'])).toBe(false)
    expect(hasStatsApiReport([])).toBe(false)
  })
})

describe('statsApiCreditProps', () => {
  it('narrows the licence and names the second source', () => {
    expect(statsApiCreditProps(true)).toEqual({
      data: 'uitslagen en doelpunten',
      otherSource: 'Opstellingen, wissels, kaarten en assists komen deels van TheStatsAPI.',
    })
    expect(statsApiCreditProps(true, 'selectiegegevens').data).toBe('selectiegegevens, uitslagen en doelpunten')
  })

  it('leaves the page as it was without such a report', () => {
    expect(statsApiCreditProps(false)).toEqual({})
  })
})

describe('statsApiMatchCreditProps', () => {
  it('names the figures alone, and narrows the licence', () => {
    expect(statsApiMatchCreditProps({ figures: true, report: false })).toEqual({
      data: 'uitslagen en doelpunten',
      otherSource: 'De cijfers van de wedstrijd komen van TheStatsAPI.',
    })
  })

  it('names the report alone, as it did before the figures', () => {
    expect(statsApiMatchCreditProps({ figures: false, report: true })).toEqual({
      data: 'uitslagen en doelpunten',
      otherSource: 'Opstellingen, wissels en kaarten komen van TheStatsAPI.',
    })
  })

  it('names both in one sentence', () => {
    expect(statsApiMatchCreditProps({ figures: true, report: true })).toEqual({
      data: 'uitslagen en doelpunten',
      otherSource: 'Opstellingen, wissels, kaarten en de cijfers van de wedstrijd komen van TheStatsAPI.',
    })
  })

  it('leaves the page as it was with neither', () => {
    expect(statsApiMatchCreditProps({ figures: false, report: false })).toEqual({})
  })
})
