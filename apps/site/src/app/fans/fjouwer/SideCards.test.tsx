import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { FourPoints } from '#src/fans/fjouwer-points'

import { LastRound } from './SideCards'

const item: FourPoints = {
  match: {
    clubSlug: 'testclub',
    competition: 'Eredivisie',
    dateText: null,
    extraTime: false,
    goalsAgainst: 0,
    goalsFor: 1,
    home: false,
    id: 1,
    kickoffAt: new Date('2026-11-21T19:00:00Z'),
    matchDate: '2026-11-21',
    neutral: false,
    opponent: 'Testclub',
    penaltiesAgainst: null,
    penaltiesFor: null,
    round: 'Speelronde 14',
    season: '2026/27',
    stadium: null,
    status: 'played',
  },
  names: ['Testspeler'],
  ready: true,
  rows: [],
  total: 0,
}

describe('the card Vorige ronde of Fjouwer (#2830)', () => {
  it('has the short match alone, with no line under it', () => {
    const html = renderToStaticMarkup(<LastRound earlier={false} item={item} />)

    expect(html).toContain('class="hf-short-match"')
    expect(html).toContain('Testclub uit')
    expect(html).toContain('href="/wedstrijden/2026-27/2026-11-21-testclub"')
    expect(html).toContain('>, wedstrijd, 21 nov 2026<')
    expect(html).not.toContain('Speelronde 14')
  })
})
