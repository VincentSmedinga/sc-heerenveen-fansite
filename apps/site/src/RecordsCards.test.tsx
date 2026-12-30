import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { AllSeasonsExtremesCard, AttendanceRecordsCard } from './AllSeasonsCards'
import { ExtremesCard, HomeAwayCard } from './MatchViews'
import { MatchWithDay } from './MatchWithDay'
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

const both = (matches: AllMatch[]) => [
  withoutIcons(renderToStaticMarkup(<AllSeasonsExtremesCard competition="all" matches={matches} since="1990/91" />)),
  withoutIcons(renderToStaticMarkup(<ExtremesCard competition="all" matches={matches} season="2007/08" />)),
]

describe('the two cards Uitschieters', () => {
  it('show the short line of a match with its day and say how many results we do not know', () => {
    for (const html of both([match('played', 2), match('result_unknown', null)])) {
      expect(html).toContain('<span class="hf-short-match">Testclub thuis ')
      expect(html).toContain('</span> <time dateTime="2007-09-01" style="white-space:nowrap">1 sep 2007</time>')
      expect(html).not.toContain('Eredivisie')
      expect(html).not.toContain('Speelronde')
      expect(html).toContain('Van 1 van de 2 wedstrijden kennen we de uitslag niet.')
    }
  })

  it('end the name of a link on the day of the match, and say the day once', () => {
    const html = renderToStaticMarkup(<MatchWithDay href="/wedstrijden/2007-08/een" match={match('played', 2)} />)

    expect(html).toContain('<span class="hf-visually-hidden">, 1 sep 2007</span></a>')
    expect(html).toContain('<time aria-hidden="true" dateTime="2007-09-01"')
  })

  it('give the goals of the match with the most goals as a figure, and a win none', () => {
    for (const html of both([match('played', 2)])) {
      expect(html).toContain('<dt class="hf-meta">Grootste zege</dt><dd><p>')
      expect(html).toContain(
        '<span class="hf-description-list-figure-number">2</span> <span class="hf-meta">doelpunten</span>',
      )
      expect(html.match(/hf-description-list-figure-number/g)).toHaveLength(1)
    }
  })

  it('say where a match on neutral ground was, after extra time or decided by penalties', () => {
    const special = { ...match('played', 2), extraTime: true, neutral: true, stadium: 'Teststadion' }
    const shootOut = { ...match('played', 1), goalsAgainst: 1, penaltiesAgainst: 3, penaltiesFor: 4 }

    for (const html of both([special])) {
      expect(html).toContain('(Teststadion) ')
      expect(html).toContain(', na verlenging')
    }

    for (const html of both([shootOut])) {
      expect(html).toContain('na strafschoppen 4 tegen 3')
    }
  })

  it('give the number of shoot-outs as a figure with how often we won under it, with all seasons', () => {
    const shootOut = { ...match('played', 1), goalsAgainst: 1, penaltiesAgainst: 3, penaltiesFor: 4 }
    const [all] = both([shootOut])

    expect(all).toContain(
      '<dt class="hf-meta">Beslist met strafschoppen</dt><dd><div class="hf-description-list-figure"><span class="hf-description-list-figure-number">1</span> <span class="hf-meta">keer</span></div><ul class="hf-description-list-holders" role="list"><li><div>1 gewonnen</div></li></ul>',
    )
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

describe('a league season with results the table has and we do not', () => {
  const gaps = {
    seasons: ['2007/08'],
    sentences: ['Van 33 van de 34 competitiewedstrijden van 2007/08 kennen we de uitslag niet.'],
  }
  const matches = [match('played', 2), match('result_unknown', null)]

  it('has its own sentence under both cards Uitschieters, and no match is counted twice', () => {
    const cards = [
      <AllSeasonsExtremesCard competition="all" gaps={gaps} key="all" matches={matches} since="1990/91" />,
      <ExtremesCard competition="all" gaps={gaps} key="season" matches={matches} season="2007/08" />,
    ]

    for (const card of cards) {
      const html = renderToStaticMarkup(card)

      expect(html).toContain(gaps.sentences[0])
      expect(html).not.toContain('Van 1 van de 2 wedstrijden kennen we de uitslag niet.')
    }
  })

  it('stands under Thuis en uit too', () => {
    const card = (withGaps: boolean) =>
      renderToStaticMarkup(
        <HomeAwayCard
          competition="all"
          gaps={withGaps ? gaps : undefined}
          matches={matches}
          season="2007/08"
          surface="default"
        />,
      )

    expect(card(true)).toContain(gaps.sentences[0])
    expect(card(false)).not.toContain('competitiewedstrijden')
  })
})

describe('the sentence over the chart of the card Toeschouwers (#2950)', () => {
  it('stands before the chart and outside it, so a screen reader reads it', () => {
    const matches = [{ ...match('played', 2), attendance: 12_000 } as AllMatch]
    const html = renderToStaticMarkup(
      <AttendanceRecordsCard competition="all" current="2026/27" matches={matches} since="1990/91" />,
    )
    const sentence = html.indexOf('Gemiddeld aantal toeschouwers per thuiswedstrijd, per seizoen.')

    expect(sentence).toBeGreaterThan(-1)
    expect(sentence).toBeLessThan(html.indexOf('class="hf-bar-chart'))
  })
})
