import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CleanSheetLists } from './CleanSheetLists'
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
  renderToStaticMarkup(<CleanSheetLists id="de-nul-gehouden" reportAddresses={addresses} sheets={list} />)

/** The text of some HTML, as a screen reader and a copy have it. */
const plain = (html: string) => html.replaceAll(/<[^>]*>/g, '').replaceAll('\u2060', '')

/** The part of the HTML from the heading with this id to the end of its list or sentence. */
const partOf = (html: string, id: string) => {
  const from = html.indexOf(`id="${id}"`)

  return html.slice(from, html.indexOf('</div>', from))
}

describe('the lists of De nul gehouden', () => {
  it('have the headings Thuis and Uit, in that order, one level under the card', () => {
    const html = render(sheets)

    expect([...html.matchAll(/<h3 class="hf-heading-3" id="([^"]+)">([^<]+)<\/h3>/g)].map((m) => m.slice(1))).toEqual([
      ['de-nul-gehouden-thuis', 'Thuis'],
      ['de-nul-gehouden-uit', 'Uit'],
    ])
    expect(html).not.toContain('hf-heading-anchor')
  })

  it('stand side by side also in a narrow card', () => {
    expect(render(sheets)).toMatch(/^<div class="hf-card-columns hf-card-columns-compact">/)
  })

  it('hang each list, with lines, on its heading and put every clean sheet on its side, newest first', () => {
    const html = render(sheets)
    const home = partOf(html, 'de-nul-gehouden-thuis')
    const away = partOf(html, 'de-nul-gehouden-uit')

    expect(home).toContain('<ul class="hf-list-lines" aria-labelledby="de-nul-gehouden-thuis" role="list">')
    expect(away).toContain('aria-labelledby="de-nul-gehouden-uit"')
    expect(home.match(/<li/g)).toHaveLength(2)
    expect(home.indexOf('Ajax')).toBeLessThan(home.indexOf('Go Ahead Eagles'))
    expect(away.match(/<li/g)).toHaveLength(1)
    expect(away).toContain('NEC')
  })

  it('write the opponent and the score with the home club first, and the competition and round under it', () => {
    const html = render(sheets)

    expect(plain(partOf(html, 'de-nul-gehouden-thuis'))).toContain(
      'thuis tegen Ajax 2–0, 2 tegen 0Eredivisie · Speelronde 9',
    )
    expect(plain(partOf(html, 'de-nul-gehouden-uit'))).toContain(
      'uit tegen NEC 0–2, 0 tegen 2Eredivisie · Speelronde 8',
    )
    expect(html).toContain('<p class="hf-meta">Eredivisie <span aria-hidden="true">·</span> Speelronde 9</p>')
    expect(html).not.toContain('sc Heerenveen')
    expect(html).not.toMatch(/okt|sep/)
  })

  it('put a match on neutral ground in neither list, and never call it home or away (#1855)', () => {
    const html = render([
      ...sheets,
      sheet({ competition: 'KNVB Beker', home: true, matchDate: '2026-05-01', neutral: true, opponent: 'Finalist' }),
    ])

    expect(html).not.toContain('Finalist')
    expect(partOf(html, 'de-nul-gehouden-thuis').match(/<li/g)).toHaveLength(2)
    expect(partOf(html, 'de-nul-gehouden-uit').match(/<li/g)).toHaveLength(1)
  })

  it('make a line a link only when its match has a page, with the side first in the name of the link', () => {
    const html = render(sheets, new Map([['Eredivisie|Speelronde 9', '/wedstrijden/2026-27/2026-10-18-ajax']]))

    expect(html).toContain(
      '<a href="/wedstrijden/2026-27/2026-10-18-ajax"><span class="hf-visually-hidden">thuis tegen </span>Ajax ' +
        '<span aria-hidden="true">2–\u20600</span><span class="hf-visually-hidden">, 2 tegen 0</span>' +
        '<span class="hf-visually-hidden">, verslag</span></a>',
    )
    expect(html.match(/<a /g)).toHaveLength(1)
  })

  it('never break a score in a narrow column: a word joiner follows each visible dash', () => {
    const shootOut = render([
      sheet({ competition: 'KNVB Beker', extraTime: true, goalsFor: 0, penaltiesAgainst: 2, penaltiesFor: 4 }),
    ])

    expect(render(sheets)).toContain('<span aria-hidden="true">2–\u20600</span>')
    expect(shootOut).toContain('0–\u20600 (4–\u20602\u00a0n.s.)')
  })

  it('say "Geen." under a side without a clean sheet', () => {
    const html = render(sheets.filter((match) => match.home))

    expect(partOf(html, 'de-nul-gehouden-uit')).toContain('<p>Geen.</p>')
    expect(partOf(html, 'de-nul-gehouden-uit')).not.toContain('<ul')
  })

  it('write extra time and a shoot-out as a match does, with the full words for a screen reader and under the lists', () => {
    const cup = { competition: 'KNVB Beker' as const, round: 'Tweede ronde' }
    const extra = render([sheet({ ...cup, extraTime: true, goalsFor: 1, home: true })])
    const shootOut = render([
      sheet({ ...cup, extraTime: true, goalsFor: 0, home: false, penaltiesAgainst: 2, penaltiesFor: 4 }),
    ])
    const both = render([
      sheet({
        ...cup,
        afterNinetyAgainst: 0,
        afterNinetyFor: 0,
        extraTime: true,
        goalsFor: 0,
        home: true,
        penaltiesAgainst: 3,
        penaltiesFor: 5,
      }),
    ])

    expect(plain(extra)).toContain('1–0 n.v., 1 tegen 0, na verlenging')
    expect(plain(extra)).toContain('n.v. na verlenging')
    expect(plain(extra)).not.toContain('n.s.')
    expect(plain(shootOut)).toContain('0–0 (2–4\u00a0n.s.), 0 tegen 0, na strafschoppen 2 tegen 4')
    expect(plain(shootOut)).toContain('n.s. na strafschoppen')
    expect(plain(shootOut)).not.toContain('n.v.')
    expect(plain(both)).toContain('0–0 n.v.\u00a0(0–0), 5–3\u00a0n.s.')
    expect(plain(both)).toContain('na verlenging; na 90 minuten 0 tegen 0; na strafschoppen 5 tegen 3')
    expect(plain(both)).toContain('n.v. na verlenging, n.s. na strafschoppen')
    expect(plain(render(sheets))).not.toMatch(/n\.v\.|n\.s\./)
  })
})
