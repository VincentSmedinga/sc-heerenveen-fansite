import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CleanSheetList } from './CleanSheetList'
import { matchData } from './test-matches'

/** A played clean sheet, made from the first made-up match. */
const sheet = (overrides: Partial<PublicMatch>): PublicMatch => ({
  ...matchData.matches[0]!,
  goalsAgainst: 0,
  goalsFor: 2,
  status: 'played',
  ...overrides,
})

// Newest first, as `cleanSheetsOf` gives them.
const sheets = [
  sheet({ competition: 'Eredivisie', home: true, matchDate: '2026-10-18', opponent: 'Ajax', round: 'Speelronde 9' }),
  sheet({ competition: 'Eredivisie', home: false, matchDate: '2026-10-04', opponent: 'NEC', round: 'Speelronde 8' }),
  sheet({
    competition: 'Eredivisie',
    goalsFor: 1,
    home: true,
    matchDate: '2026-09-20',
    opponent: 'Go Ahead Eagles',
    round: 'Speelronde 6',
  }),
]

const render = (list: PublicMatch[], addresses?: ReadonlyMap<string, string>) =>
  renderToStaticMarkup(<CleanSheetList id="de-nul-gehouden" reportAddresses={addresses} sheets={list} />)

/** The text of some HTML, as a screen reader and a copy have it. */
const plain = (html: string) => html.replaceAll(/<[^>]*>/g, '').replaceAll('\u2060', '')

/** The text of each item of the list, in order. */
const itemsOf = (html: string) => [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(([, item]) => plain(item ?? ''))

describe('the list of De nul gehouden', () => {
  it('is one list with lines, named by the heading of the card, without headings of its own', () => {
    const html = render(sheets)

    expect(html).toMatch(/^<ul class="hf-list-lines" aria-labelledby="de-nul-gehouden" role="list">/)
    expect(html.match(/<ul/g)).toHaveLength(1)
    expect(html).not.toContain('<h3')
  })

  it('has every clean sheet in the order given, newest first, each as a ShortMatch', () => {
    expect(itemsOf(render(sheets))).toEqual([
      'Ajax thuis 2–0, 2 tegen 0, gewonnenEredivisie · Speelronde 9',
      'NEC uit 0–2, 0 tegen 2, gewonnenEredivisie · Speelronde 8',
      'Go Ahead Eagles thuis 1–0, 1 tegen 0, gewonnenEredivisie · Speelronde 6',
    ])
    expect(render(sheets)).toContain('<p class="hf-meta">Eredivisie <span aria-hidden="true">·</span> Speelronde 9</p>')
    expect(render(sheets)).toContain('class="hf-short-match"')
    expect(render(sheets)).not.toContain('sc Heerenveen')
  })

  it('names the stadium of a match on neutral ground (#2799)', () => {
    const html = render([
      sheet({
        competition: 'KNVB Beker',
        home: true,
        matchDate: '2026-05-01',
        neutral: true,
        opponent: 'Finalist',
        stadium: 'Teststadion',
      }),
    ])

    expect(itemsOf(html)[0]).toContain('Finalist (Teststadion) 2–0')
  })

  it('make a line a link only when its match has a page, ending in "verslag"', () => {
    const html = render(sheets, new Map([['Eredivisie|Speelronde 9', '/wedstrijden/2026-27/2026-10-18-ajax']]))
    const [link] = html.match(/<a [^>]*>.*?<\/a>/) ?? []

    expect(link).toContain('href="/wedstrijden/2026-27/2026-10-18-ajax"')
    expect(plain(link ?? '')).toBe('Ajax thuis 2–0, 2 tegen 0, gewonnen, verslag')
    expect(html.match(/<a /g)).toHaveLength(1)
    expect(render(sheets)).not.toContain('verslag')
  })

  it('ends the link to a match without a report in "wedstrijd" (#2744)', () => {
    const key = 'Eredivisie|Speelronde 9'
    const addresses = Object.assign(new Map([[key, '/wedstrijden/2026-27/2026-10-18-ajax']]), {
      withoutReport: new Set([key]),
    })
    const [link] = render(sheets, addresses).match(/<a [^>]*>.*?<\/a>/) ?? []

    expect(plain(link ?? '')).toBe('Ajax thuis 2–0, 2 tegen 0, gewonnen, wedstrijd')
  })

  it('says what happened after extra time and a shoot-out, with the full words under the list', () => {
    const cup = { competition: 'KNVB Beker' as const, round: 'Tweede ronde' }
    const extra = render([sheet({ ...cup, extraTime: true, goalsFor: 1, home: true })])
    const shootOut = render([
      sheet({ ...cup, extraTime: true, goalsFor: 0, home: false, penaltiesAgainst: 2, penaltiesFor: 4 }),
    ])

    expect(plain(extra)).toContain('1–0, 1 tegen 0, na verlenging, gewonnen\u00a0n.v.')
    expect(plain(extra)).toContain('n.v. na verlenging')
    expect(plain(extra)).not.toContain('n.s.')
    expect(plain(shootOut)).toContain('na strafschoppen 2 tegen 4, gewonnen (2–4\u00a0n.s.)')
    expect(plain(shootOut)).toContain('n.s. na strafschoppen')
    expect(plain(shootOut)).not.toContain('n.v.')
    expect(plain(render(sheets))).not.toMatch(/n\.v\.|n\.s\./)
  })
})
