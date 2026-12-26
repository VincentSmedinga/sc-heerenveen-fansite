import { describe, expect, it } from 'vitest'

import { subjectSeasonHref } from './season-subject'

describe('subjectSeasonHref', () => {
  const href = subjectSeasonHref({
    current: '2026/27',
    path: '/spelers/doelpunten',
    seasons: ['2026/27', '2007/08'],
  })

  it('gives the page of a season, and the base address for the current one', () => {
    expect(href('2007/08')).toBe('/spelers/doelpunten/2007-08')
    expect(href('2026/27')).toBe('/spelers/doelpunten')
  })

  it('gives nothing for a season without matches', () => {
    expect(href('1989/90')).toBeUndefined()
  })

  it('keeps the choice of competition', () => {
    const league = subjectSeasonHref({
      competition: 'league',
      current: '2026/27',
      path: '/spelers/speeltijd',
      seasons: ['2007/08'],
    })

    expect(league('2007/08')).toBe('/spelers/speeltijd/2007-08?competitie=eredivisie')
  })
})
