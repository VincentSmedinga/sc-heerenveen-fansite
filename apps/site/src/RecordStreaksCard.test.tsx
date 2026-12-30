import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { AllMatch, LeagueMatch, WinStreak } from './matches'

import { matchPageKey } from './match-pages'
import { RecordStreaksCard, seasonsOf } from './RecordStreaksCard'
import { earlierResults } from './test-results'
import { withoutIcons } from './without-icons'

const [base] = earlierResults as [AllMatch]

const win = (own: Partial<AllMatch>): AllMatch & LeagueMatch => ({
  ...base,
  competition: 'Eredivisie',
  home: true,
  status: 'played',
  ...own,
  goalsAgainst: own.goalsAgainst ?? 0,
  goalsFor: own.goalsFor ?? 2,
})

const first = win({ matchDate: '2026-09-19', opponent: 'Testdorp FC', round: 'Speelronde 6', season: '2026/27' })

// A series that still runs, with a cup tie in it, and an older one over two seasons.
const streaks: WinStreak[] = [
  {
    matches: [
      first,
      win({
        competition: 'KNVB Beker',
        goalsAgainst: 1,
        goalsFor: 4,
        home: false,
        matchDate: '2026-09-30',
        opponent: 'Voorbeeld United *',
        round: 'Eerste ronde',
        season: '2026/27',
      }),
      win({ matchDate: '2026-10-03', opponent: 'Demo Boys', round: 'Speelronde 8', season: '2026/27' }),
    ],
    running: true,
  },
  {
    matches: [
      win({ matchDate: '2003-05-11', opponent: 'Oud Resultaat', round: 'Speelronde 34', season: '2002/03' }),
      win({ matchDate: '2003-08-16', opponent: 'Proefstad', round: 'Speelronde 1', season: '2003/04' }),
    ],
    running: false,
  },
]

const matchPages = new Map([
  [matchPageKey(first), { href: '/wedstrijden/2026-27/testdorp-fc', live: false, preview: false }],
])

const card = (own: Partial<Parameters<typeof RecordStreaksCard>[0]> = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      <RecordStreaksCard
        choice="all"
        matches={streaks.flatMap(({ matches }) => matches)}
        matchPages={matchPages}
        now={new Date('2026-12-07T12:00:00Z')}
        since="1990/91"
        streaks={streaks}
        unbeaten={undefined}
        winless={undefined}
        {...own}
      />,
    ),
  )

const textOf = (html: string) => html.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')

describe('the card Reeksen', () => {
  it('has the heading of level 2 with its anchor, the share button and a caption with the choice', () => {
    const html = card()

    expect(html).toMatch(/<h2[^>]* id="reeksen"/)
    expect(html).toContain('<section class="hf-card hf-card-shareable" aria-labelledby="reeksen">')
    expect(html).toContain(
      '<caption class="hf-visually-hidden">De langste reeksen zeges van sc Heerenveen sinds 1990/91, alle wedstrijden</caption>',
    )
    expect(card({ choice: 'europe' })).toContain('sinds 1990/91, Europa</caption>')
  })

  it('has a row per series in the order given: the number, the days, the label, the seasons and the button', () => {
    const text = textOf(card())

    expect(text).toContain(
      '3 19 sep 2026 tot 3 okt 2026 , Loopt nog Seizoen 2026/27. De 3 wedstrijden van 19 sep 2026 tot 3 okt 2026',
    )
    expect(text).toContain(
      '2 11 mei 2003 tot 16 aug 2003 Seizoenen 2002/03 en 2003/04. De 2 wedstrijden van 11 mei 2003 tot 16 aug 2003',
    )
    expect(text.indexOf('19 sep 2026 tot')).toBeLessThan(text.indexOf('11 mei 2003 tot'))
    expect(card().match(/Loopt nog/g)).toHaveLength(1)
  })

  it('has the matches behind a plain button that is closed, the dates for a screen reader only', () => {
    const html = card()

    expect(html.match(/<details class="hf-disclosure hf-disclosure-plain">/g)).toHaveLength(2)
    expect(html).not.toContain('<details open')
    expect(html).toContain('De 3 wedstrijden<span class="hf-visually-hidden"> van 19 sep 2026 tot 3 okt 2026</span>')
  })

  it('lists the wins the oldest first, with the score, the day, the competition with the round, and home or away', () => {
    const text = textOf(card())

    expect(text).toContain('Testdorp FC thuis 2–0 , 2 tegen 0, gewonnen 19 sep 2026 · Eredivisie, speelronde 6')
    // The asterisk of Wikipedia is gone, and the cup tie is away.
    expect(text).toContain('Voorbeeld United uit 1–4 , 1 tegen 4, gewonnen 30 sep 2026 · KNVB Beker, eerste ronde')
    expect(text.indexOf('Testdorp FC')).toBeLessThan(text.indexOf('Demo Boys'))
  })

  it('says n.v. after a win in extra time, with the legend', () => {
    const extraTime = win({ extraTime: true, goalsAgainst: 1, goalsFor: 2, matchDate: '2026-10-28', season: '2026/27' })
    const html = card({ streaks: [{ matches: [first, extraTime], running: false }] })

    expect(html).toContain('<abbr title="Na verlenging">n.v.</abbr>')
    expect(html).toContain(
      '<p class="hf-meta hf-bar-legend"><span class="hf-table-legend"><span class="hf-table-legend-item">n.v. na verlenging</span></span></p><p class="hf-meta hf-text-remark">',
    )
    expect(card()).not.toContain('n.v.')
  })

  it('writes a win after a shoot-out with the penalties, the words for a screen reader and a legend', () => {
    const shootOut = win({
      competition: 'KNVB Beker',
      goalsAgainst: 1,
      goalsFor: 1,
      matchDate: '2026-10-28',
      opponent: 'Oefenstad FC',
      penaltiesAgainst: 3,
      penaltiesFor: 4,
      round: 'Achtste finale',
      season: '2026/27',
    })
    const html = card({ streaks: [{ matches: [first, shootOut], running: false }] })

    expect(textOf(html)).toContain(
      'Oefenstad FC thuis 1–1 , 1 tegen 1, na strafschoppen 4 tegen 3, gewonnen (4–3 n.s. ) 28 okt 2026',
    )
    expect(html).toContain(
      '<p class="hf-meta hf-bar-legend"><span class="hf-table-legend"><span class="hf-table-legend-item">n.s. na strafschoppen</span></span></p><p class="hf-meta hf-text-remark">',
    )
    // Without a shoot-out in the card there is no legend.
    expect(card()).not.toContain('n.s.')
  })

  it('puts the home club first after an away shoot-out too, for the eye and a screen reader', () => {
    const shootOut = win({
      competition: 'KNVB Beker',
      goalsAgainst: 1,
      goalsFor: 1,
      home: false,
      matchDate: '2026-10-28',
      opponent: 'Oefenstad FC',
      penaltiesAgainst: 3,
      penaltiesFor: 4,
      round: 'Achtste finale',
      season: '2026/27',
    })
    const text = textOf(card({ streaks: [{ matches: [first, shootOut], running: false }] }))

    expect(text).toContain(
      'Oefenstad FC uit 1–1 , 1 tegen 1, na strafschoppen 3 tegen 4, gewonnen (3–4 n.s. ) 28 okt 2026',
    )
  })

  it('links a win with a page of its own, and has the others as text', () => {
    const html = card()

    expect(html).toContain('<a class="hf-short-match-link" href="/wedstrijden/2026-27/testdorp-fc"')
    expect(html.match(/href="\/wedstrijden/g)).toHaveLength(1)
  })

  it('says under the table which matches count, and that a shoot-out counts except in the league', () => {
    const line = (choice: Parameters<typeof RecordStreaksCard>[0]['choice']) =>
      card({ choice }).match(/<p class="hf-meta hf-text-remark">([^<]*)<\/p><\/section>/)?.[1]

    expect(line('all')).toBe('Alle wedstrijden tellen, ook de beker en Europa. Een zege na strafschoppen telt mee.')
    expect(line('league')).toBe('Alleen de competitie telt.')
    expect(line('playoffs')).toBe('Alleen de play-offs tellen. Een zege na strafschoppen telt mee.')
    expect(line('cup')).toBe('Alleen de beker telt. Een zege na strafschoppen telt mee.')
    expect(line('europe')).toBe('Alleen Europa telt. Een zege na strafschoppen telt mee.')
  })

  const unbeaten = { length: 21, seasons: { from: '1999/00', to: '2000/01' } }
  const winless = { length: 1, seasons: { from: '2002/03', to: '2002/03' } }

  it('has the longest runs without a loss and without a win first, each season a link to its Uitschieters', () => {
    const html = card({ unbeaten, winless })
    const text = textOf(html)

    expect(html).toContain(
      '<span class="hf-description-list-figure-number">21</span> <span class="hf-meta">wedstrijden</span>',
    )
    expect(text).toContain('Langste reeks zonder nederlaag 21 wedstrijden Uitschieters van 1999/00')
    expect(text).toContain('Langste reeks zonder zege 1 wedstrijd Uitschieters van 2002/03')
    expect(html).toContain('href="/wedstrijden/verloop/1999-00#uitschieters"')
    expect(html).toContain('href="/wedstrijden/verloop/2000-01#uitschieters"')
    expect(html.indexOf('Langste reeks zonder zege')).toBeLessThan(html.indexOf('<table'))
  })

  it('labels the series of wins as the runs are labelled, before the table (#2754)', () => {
    const html = card({ unbeaten, winless })

    expect(html).toMatch(/<dt[^>]*>Langste reeksen zeges<\/dt><dd><div class="hf-streak-table">/)
  })

  it('has the two runs alone without two wins in a row', () => {
    const html = card({ streaks: [], unbeaten, winless })

    expect(html).toContain('Langste reeks zonder nederlaag')
    expect(html).toContain('Langste reeks zonder zege')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('Langste reeksen zeges')
    expect(html).not.toContain('<p class="hf-meta">')
  })

  it('is not there without any series', () => {
    expect(card({ streaks: [] })).toBe('')
  })
})

describe('seasonsOf', () => {
  it('names one season, two after each other with "en", and the first and last of more with "tot"', () => {
    expect(seasonsOf('2026/27', '2026/27')).toBe('Seizoen 2026/27.')
    expect(seasonsOf('2002/03', '2003/04')).toBe('Seizoenen 2002/03 en 2003/04.')
    expect(seasonsOf('1999/00', '2000/01')).toBe('Seizoenen 1999/00 en 2000/01.')
    expect(seasonsOf('1997/98', '2000/01')).toBe('Seizoenen 1997/98 tot 2000/01.')
  })
})
