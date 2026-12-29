import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { FourPoints, MatchStanding, PointsMatch } from '#src/fans/fjouwer-points'

import { pointsText } from '#src/fans/fjouwer-form'
import { dots } from '#src/test-dots'

import { EarlierMatchesCard, LastMatchCard, RulesCard, scoringRows, scoringSummary } from './PointsCards'

// Read with the morning of Monday 23 November 2026 (Dutch time) as now.
const now = new Date('2026-11-23T10:00:00Z')

const match = (id: number, more: Partial<PointsMatch> = {}): PointsMatch => ({
  clubSlug: 'fc-groningen',
  competition: 'Eredivisie',
  dateText: null,
  extraTime: false,
  goalsAgainst: 1,
  goalsFor: 2,
  home: false,
  id,
  kickoffAt: new Date('2026-11-21T19:00:00Z'),
  matchDate: '2026-11-21',
  neutral: false,
  opponent: 'FC Groningen',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 14',
  season: '2026/27',
  stadium: 'Teststadion',
  status: 'played',
  ...more,
})

const points = (total: number) => ({ lines: [], total })

const finished = (id: number, total = 40, more: Partial<PointsMatch> = {}): FourPoints => ({
  match: match(id, more),
  names: ['Andries Noppert', 'Mees Hilgers', 'Dirk Proper', 'Dylan Vente'],
  ready: true,
  rows: [
    { counted: true, name: 'Andries Noppert', points: points(5), summary: '90 min, tegengoal' },
    { counted: true, name: 'Mees Hilgers', points: points(-3), summary: '30 min, rood' },
    {
      counted: false,
      name: 'Dirk Proper',
      points: points(0),
      summary: 'Telde niet mee: al 10 keer gekozen',
    },
    { counted: true, name: 'Dylan Vente', points: points(22), summary: '90 min, 2 goals, geel' },
  ],
  total,
})

const waiting = (id: number): FourPoints => ({
  match: match(id, { goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
  names: ['Andries Noppert', 'Mees Hilgers', 'Dirk Proper', 'Dylan Vente'],
  ready: false,
  rows: [],
  total: undefined,
})

const standing: MatchStanding = { counted: 87, places: new Map([[5, { place: 2, points: 40 }]]) }

const render = (item: FourPoints, more: Partial<{ standing: MatchStanding }> = {}) =>
  renderToStaticMarkup(<LastMatchCard item={item} standing={standing} supporterId={5} {...more} />)

describe('the card with the points of the last match', () => {
  it('has the heading, the match with its score, the key figures and the table of the four', () => {
    const html = render(finished(7))

    expect(html).toMatch(/<h2[^>]*>Je punten bij deze wedstrijd<\/h2>/)
    expect(html).toContain('FC Groningen')
    expect(html).toContain('>40<')
    expect(html).toContain('2e')
    expect(html).toContain('van 87 bij deze wedstrijd')
    expect(html).toContain('Jouw vier')
    expect(html).toContain('<th')
    expect(html).toContain('scope="col"')
    expect(html).toContain('Wat er gebeurde')
    expect(html).toContain('90 min, 2 goals, geel')
    expect(html).toMatch(/<tr class="hf-data-table-total">.*?Totaal/)
    // The points are numbers, so the header and the cells stand at the end.
    expect(html.match(/<(th|td) class="hf-numeric"/g)).toHaveLength(6)
  })

  it('names the match short, with the day, the competition and the round under it (#2830)', () => {
    const html = render(finished(7))

    expect(html).toContain('class="hf-short-match"')
    expect(html).not.toContain('hf-match-clubs')
    expect(html).toContain('href="/wedstrijden/2026-27/2026-11-21-fc-groningen"')
    // The home club first: we played away, so their goal comes first.
    expect(html).toContain('>1–2<')
    expect(html).toContain('>, wedstrijd, 21 nov 2026<')
    expect(html).toMatch(/aria-hidden="true" dateTime="2026-11-21">21 nov 2026</)
    expect(html).toContain('Eredivisie')
    expect(html).toContain('Speelronde 14')
  })

  it('says the shoot-out and the stadium of neutral ground (#2830)', () => {
    const html = render(finished(7, 40, { extraTime: true, neutral: true, penaltiesAgainst: 3, penaltiesFor: 4 }))

    expect(html).toContain('FC Groningen (Teststadion)')
    expect(html).toContain('title="Na strafschoppen"')
  })

  it('links to the match as a page without a report while the report is not finished', () => {
    const html = render({ ...waiting(7), match: match(7) })

    expect(html).toContain('>, wedstrijd, 21 nov 2026<')
  })

  it('writes a negative number with a real minus sign, and says why a player did not count', () => {
    const html = render(finished(7))

    expect(html).toContain('−3')
    expect(html).not.toContain('>-3<')
    expect(html).toContain('Telde niet mee: al 10 keer gekozen')
  })

  it('has the legend of the points column and the line about the report', () => {
    const html = render(finished(7))

    expect(html).toContain('hf-table-legend')
    expect(html).toContain('punten')
    expect(html).toContain('Uit de wedstrijdgegevens van de redactie. Een correctie daarin corrigeert je punten.')
  })

  it('has the watermark of the game, like every card of a game', () => {
    expect(render(finished(7))).toContain('hf-card-game-fjouwer')
  })

  it('shows only the names and a sentence while the report is not finished', () => {
    const html = render(waiting(7))

    // The two sentences stand in one paragraph.
    expect(html).toContain(
      '<p>Jouw vier: Andries Noppert, Mees Hilgers, Dirk Proper, Dylan Vente. De punten staan er als de wedstrijdgegevens af zijn.</p>',
    )
    expect(html).not.toContain('<table')
    expect(html).not.toContain('hf-key-figures')
  })

  it('has no place when the supporter has none', () => {
    const html = render(finished(7), { standing: { counted: 87, places: new Map() } })

    expect(html).toContain('hf-key-figures')
    expect(html).not.toContain('van 87')
  })
})

describe('the card Eerdere wedstrijden', () => {
  const many = (count: number) =>
    Array.from({ length: count }, (_, index) =>
      finished(10 + index, 10 + index, { matchDate: `2026-11-${String(20 - index).padStart(2, '0')}` }),
    )

  it('says so in one sentence without an earlier match with a finished report', () => {
    for (const items of [[], [waiting(1)]]) {
      const html = renderToStaticMarkup(<EarlierMatchesCard items={items} now={now} />)

      expect(html).toMatch(/<h2[^>]*>Eerdere wedstrijden<\/h2>/)
      expect(html).toContain('Je hebt nog geen eerdere wedstrijd met een vier waarvan de wedstrijdgegevens af zijn.')
      expect(html).not.toContain('<ul')
    }
  })

  it('shows a row for each match with the clubs, the score, the points of each player and the total', () => {
    const html = renderToStaticMarkup(<EarlierMatchesCard items={many(2)} now={now} />)

    expect(html).toMatch(/<h2[^>]*>Eerdere wedstrijden<\/h2>/)
    expect(html).toContain('FC Groningen')
    expect(html).toContain('1–2')
    expect(html).toContain(dots('Andries Noppert 5 · Mees Hilgers −3 · Dirk Proper 0 · Dylan Vente 22'))
    expect(html).toContain('>10<')
    expect(html).toContain('>11<')
  })

  it('has one list with every match and no button to show more', () => {
    const html = renderToStaticMarkup(<EarlierMatchesCard items={many(8)} now={now} />)

    expect(html.match(/<ul/g)).toHaveLength(1)
    expect(html.split('<li class="hf-prediction-list-item"').length - 1).toBe(8)
    expect(html).not.toContain('<button')
    expect(html).not.toContain('nth-child')
  })
})

describe('the card Spelregels', () => {
  it('has the short rules and the scoring from the numbers that the sum uses, with real minus signs', () => {
    const html = renderToStaticMarkup(<RulesCard />)

    expect(html).toMatch(/<h2[^>]*>Spelregels<\/h2>/)
    expect(scoringRows).toHaveLength(10)
    expect(scoringSummary.map((row) => row.points)).toEqual(['2 of 5', '10 tot 15', '8', '8', '−3 tot −8'])
    expect(html).toContain('Doelpunt')
    expect(html).toContain('2 of 5')
    expect(html).toContain('10 tot 15')
    expect(html).toContain('−3 tot −8')
    expect(html).toContain('hoogstens twee per linie')
    expect(html).toContain('Elke speler kun je tien keer per seizoen kiezen')
    expect(html).toContain('De punten komen uit de wedstrijdgegevens van de redactie.')
  })

  it('links to the rules of Fjouwer with the name Alle spelregels', () => {
    const html = renderToStaticMarkup(<RulesCard />)

    expect(html).toMatch(/href="\/fans\/fjouwer\/spelregels">Alle <span[^>]*>spelregel<span[^>]*>s/)
  })

  it('writes a real minus sign', () => {
    expect(pointsText(-5)).toBe('−5')
    expect(pointsText(0)).toBe('0')
    expect(pointsText(12)).toBe('12')
  })
})
