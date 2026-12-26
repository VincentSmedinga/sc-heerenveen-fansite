import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { AllSeasonsExtremesCard } from './AllSeasonsCards'
import { ExtremesCard } from './MatchViews'
import { withoutIcons } from './without-icons'

const match = (status: PublicMatch['status'], goals: null | number): AllMatch =>
  ({
    competition: 'Eredivisie',
    extraTime: false,
    goals: [],
    goalsAgainst: goals === null ? null : 0,
    goalsFor: goals,
    home: true,
    matchDate: '2007-09-01',
    neutral: false,
    opponent: 'Testclub',
    penaltiesAgainst: null,
    penaltiesFor: null,
    round: 'Speelronde 1',
    season: '2007/08',
    status,
  }) as unknown as AllMatch

const now = new Date('2026-12-01T12:00:00Z')

const both = (matches: AllMatch[]) => [
  withoutIcons(
    renderToStaticMarkup(<AllSeasonsExtremesCard competition="all" matches={matches} now={now} since="1990/91" />),
  ),
  withoutIcons(renderToStaticMarkup(<ExtremesCard competition="all" matches={matches} now={now} season="2007/08" />)),
]

describe('the two cards Uitschieters', () => {
  it('put the details of a match under the clubs and say how many results we do not know', () => {
    for (const html of both([match('played', 2), match('result_unknown', null)])) {
      expect(html.indexOf('hf-match-clubs')).toBeLessThan(html.indexOf('hf-match-when'))
      expect(html).toContain('Van 1 van de 2 wedstrijden kennen we de uitslag niet.')
    }
  })

  it('say nothing of results we know', () => {
    for (const html of both([match('played', 2)])) {
      expect(html).not.toContain('de uitslag niet')
    }
  })

  it('say the same without a result, with all seasons or the season, and the competitions', () => {
    const [all, season] = both([])

    expect(all).toContain('We hebben geen uitslagen van alle seizoenen in alle competities.')
    expect(season).toContain('We hebben geen uitslagen van 2007/08 in alle competities.')
  })
})
