import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { CupSeason, EuropeSeason } from './cup-europe-seasons'
import type { AllMatch } from './matches'

import { CupBySeasonCard, EuropeBySeasonCard } from './CupEuropeSeasonCards'
import { matchPageKey } from './match-pages'
import { earlierResults } from './test-results'
import { withoutIcons } from './without-icons'

const [, , cupDefeat] = earlierResults as [AllMatch, AllMatch, AllMatch]

const lastMatch = (season: string, own: Partial<AllMatch> = {}): AllMatch => ({ ...cupDefeat, season, ...own })

const cupSeasons: CupSeason[] = [
  {
    last: lastMatch('2008/09', {
      goalsAgainst: 2,
      goalsFor: 2,
      opponent: 'Testdorp FC',
      penaltiesAgainst: 4,
      penaltiesFor: 5,
      round: 'Finale',
    }),
    progress: { kind: 'text', text: 'Gewonnen' },
    season: '2008/09',
  },
  { last: undefined, progress: { kind: 'text', text: 'Nog bezig' }, season: '2026/27' },
  {
    // The line of Wikipedia ends with an asterisk.
    last: lastMatch('1992/93', { goalsAgainst: 6, goalsFor: 2, opponent: 'Voorbeeld United *', round: 'Finale' }),
    progress: { kind: 'text', text: 'Verloren in de finale' },
    season: '1992/93',
  },
]

const matchPages = new Map([
  [matchPageKey(cupSeasons[0]!.last!), { href: '/wedstrijden/2008-09/finale', live: false, preview: false }],
])

const cupCard = (without: string[] = ['2007/08', '2010/11']) =>
  withoutIcons(
    renderToStaticMarkup(
      <CupBySeasonCard current="2026/27" matchPages={matchPages} seasons={cupSeasons} without={without} />,
    ),
  )

const europeSeasons: EuropeSeason[] = [
  { progress: { kind: 'text', text: 'Groepsfase' }, season: '2008/09', tournaments: ['Intertoto Cup', 'UEFA Cup'] },
  { progress: { kind: 'unnamed' }, season: '2000/01', tournaments: ['Champions League'] },
]

const europeCard = () =>
  withoutIcons(renderToStaticMarkup(<EuropeBySeasonCard current="2026/27" seasons={europeSeasons} />))

/** The text of each cell of each row of the table, as the eye and a screen reader get it. */
const rowsOf = (html: string) =>
  [...(html.match(/<tbody>(.*?)<\/tbody>/s)?.[1] ?? '').matchAll(/<tr>(.*?)<\/tr>/gs)].map(([, row]) =>
    [...(row ?? '').matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map(([, cell]) => cell?.replaceAll(/<[^>]*>/g, '')),
  )

const rowLinksOf = (html: string) =>
  [...html.matchAll(/<th scope="row"><a [^>]*href="([^"]+)"/g)].map(([, href]) => href)

const footnote = 'Van de Europese wedstrijden tot en met 2006/07 kennen we de ronde niet.'

describe('the card De beker per seizoen', () => {
  it('has the heading of level 2 with its anchor, and a caption that says what it counts', () => {
    const html = cupCard()

    expect(html).toMatch(/<h2[^>]* id="de-beker-per-seizoen"/)
    expect(html).toContain('De seizoenen van sc Heerenveen in de KNVB Beker')
  })

  it('links each season to its page Seizoen, the current one to the address without a season', () => {
    expect(rowLinksOf(cupCard())).toEqual([
      '/wedstrijden/seizoen/2008-09',
      '/wedstrijden/seizoen',
      '/wedstrijden/seizoen/1992-93',
    ])
  })

  it('says per season how far we got and the last match, our goals first, with the shoot-out', () => {
    const rows = rowsOf(cupCard())

    expect(rows[0]).toEqual(['2008/09', 'Gewonnen', 'Testdorp FC 2–2, 5–4 na strafschoppen, KNVB Beker 2008/09'])
    expect(rows[1]).toEqual(['2026/27', 'Nog bezig', '–nog niet gespeeld'])
  })

  it('keeps each score in one piece, so a narrow table does not break it after the dash', () => {
    // A season stays whole too; the scores are the parts with a dash.
    const scores = [...cupCard().matchAll(/<span class="[^"]*hf-data-table-whole[^"]*">([^<]*–[^<]*)<\/span>/g)]

    expect(scores.map(([, score]) => score)).toEqual(['2–2', '5–4', '2–6'])
  })

  it('links a last match with a page of its own, and names the season in the link', () => {
    const html = cupCard()

    expect(html).toContain('href="/wedstrijden/2008-09/finale"')
    expect(html).toContain('<span class="hf-visually-hidden">, KNVB Beker 2008/09</span></a>')
    // The match without a page is text alone.
    expect(html.match(/<td[^>]*><a /g)).toHaveLength(1)
  })

  it('says how far the old seasons got, in words, with no footnote about a round without a name', () => {
    const html = cupCard()

    expect(rowsOf(html)[2]).toEqual(['1992/93', 'Verloren in de finale', 'Voorbeeld United 2–6'])
    expect(html).not.toContain(footnote)
    expect(html).not.toMatch(/Wedstrijd \d/)
  })

  it('says the result is unknown for a last match without one', () => {
    const html = renderToStaticMarkup(
      <CupBySeasonCard
        current="2026/27"
        matchPages={new Map()}
        seasons={[
          {
            last: lastMatch('2016/17', { goalsAgainst: null, goalsFor: null, status: 'result_unknown' }),
            progress: { kind: 'unknown' },
            season: '2016/17',
          },
        ]}
        without={[]}
      />,
    )

    expect(rowsOf(html)[0]).toEqual(['2016/17', '–onbekend', 'Voorbeeld United, uitslag onbekend'])
    expect(html).not.toContain(footnote)
  })

  it('puts the last match behind Toon meer', () => {
    const html = cupCard()

    expect(html).toContain('class="hf-data-table-more hf-flow"')
    expect(html.match(/<th class="hf-more-column"[^>]*>(.*?)<\/th>/)?.[1]).toBe('Laatste wedstrijd')
  })

  it('names the seasons without a cup match under the table, and says nothing when there is none', () => {
    expect(cupCard()).toContain('Van 2007/08 en 2010/11 hebben we geen bekerwedstrijden.')
    expect(cupCard([])).not.toContain('geen bekerwedstrijden')
  })

  it('is left out without a cup match', () => {
    expect(
      renderToStaticMarkup(<CupBySeasonCard current="2026/27" matchPages={new Map()} seasons={[]} without={[]} />),
    ).toBe('')
  })
})

describe('the card Europa per seizoen', () => {
  it('has the heading of level 2 with its anchor, and a link to Seizoen per season', () => {
    const html = europeCard()

    expect(html).toMatch(/<h2[^>]* id="europa-per-seizoen"/)
    expect(rowLinksOf(html)).toEqual(['/wedstrijden/seizoen/2008-09', '/wedstrijden/seizoen/2000-01'])
  })

  it('says the tournaments and how far we got, with the footnote for a round without a name', () => {
    const html = europeCard()

    expect(rowsOf(html)).toEqual([
      ['2008/09', 'Intertoto Cup, UEFA Cup', 'Groepsfase'],
      ['2000/01', 'Champions League', `–*, ${footnote}`],
    ])
    expect(html).toContain(`<span aria-hidden="true">*</span> ${footnote}`)
  })

  it('puts the tournament behind Toon meer', () => {
    expect(europeCard().match(/<th class="hf-more-column"[^>]*>(.*?)<\/th>/)?.[1]).toBe('Toernooi')
  })

  it('is left out without a European match', () => {
    expect(renderToStaticMarkup(<EuropeBySeasonCard current="2026/27" seasons={[]} />)).toBe('')
  })
})
