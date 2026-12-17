import { statsApiReportSource } from '@fansite/db/schema'
import { describe, expect, it } from 'vitest'

import { hasStatsApiReport, statsApiCreditProps } from './stats-api-credit'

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
      otherSource: 'Opstellingen, wissels en kaarten komen deels van TheStatsAPI.',
    })
    expect(statsApiCreditProps(true, 'selectiegegevens').data).toBe('selectiegegevens, uitslagen en doelpunten')
  })

  it('leaves the page as it was without such a report', () => {
    expect(statsApiCreditProps(false)).toEqual({})
  })
})
