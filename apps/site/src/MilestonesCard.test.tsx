import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'
import type { Milestone } from './milestones'

import { matchPageKey } from './match-pages'
import { MilestonesCard } from './MilestonesCard'
import { earlierResults } from './test-results'
import { withoutIcons } from './without-icons'

const [base] = earlierResults as [AllMatch]

const matchOf = (own: Partial<AllMatch> = {}): AllMatch => ({
  ...base,
  competition: 'Eredivisie',
  goalsAgainst: 1,
  goalsFor: 3,
  matchDate: '2022-02-12',
  opponent: 'Testdorp FC',
  season: '2021/22',
  status: 'played',
  ...own,
})

const thousandth = matchOf()

const rows: Milestone[] = [
  { kind: 'matches', match: thousandth, number: 1000, season: '2021/22' },
  // The line of Wikipedia ends with an asterisk.
  {
    kind: 'wins',
    match: matchOf({ matchDate: '2014-03-01', opponent: 'Voorbeeld United *', season: '2013/14' }),
    number: 300,
    season: '2013/14',
  },
  { kind: 'goals', match: undefined, number: 500, season: '2007/08' },
]

const matchPages = new Map([
  [matchPageKey(thousandth), { href: '/wedstrijden/2021-22/testdorp-fc', live: false, preview: false }],
])

const card = (own: Partial<Parameters<typeof MilestonesCard>[0]> = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      <MilestonesCard
        firstDivision={['1991/92', '1992/93']}
        matches={[thousandth]}
        matchPages={matchPages}
        next={{ kind: 'wins', number: 500, remaining: 44 }}
        now={new Date('2026-12-02T12:00:00Z')}
        rows={rows}
        since="1990/91"
        {...own}
      />,
    ),
  )

/** The text of each cell of each row of the table, as the eye and a screen reader get it. */
const rowsOf = (html: string) =>
  [...(html.match(/<tbody>(.*?)<\/tbody>/s)?.[1] ?? '').matchAll(/<tr>(.*?)<\/tr>/gs)].map(([, row]) =>
    [...(row ?? '').matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map(([, cell]) => cell?.replaceAll(/<[^>]*>/g, '')),
  )

describe('the card Mijlpalen', () => {
  it('has the heading of level 2 with its anchor, a caption and a table that is not sortable', () => {
    const html = card()

    expect(html).toMatch(/<h2[^>]* id="mijlpalen"/)
    expect(html).toContain(
      '<caption class="hf-visually-hidden">De mijlpalen van sc Heerenveen in de Eredivisie sinds 1990/91',
    )
    expect(html).not.toContain('aria-sort')
  })

  it('has the number and what it counts as the header of its row, without the Eredivisie and the season (#1998)', () => {
    const headers = [...card().matchAll(/<th scope="row">(.*?)<\/th>/gs)].map(([, header]) =>
      header?.replaceAll(/<[^>]*>/g, ''),
    )

    expect(headers).toEqual(['1.000e wedstrijd', '300e zege', '500e doelpunt'])
  })

  it('says the opponent, the score of a match at home, and the day with its year under it', () => {
    expect(rowsOf(card())[0]).toEqual([
      '1.000e wedstrijd',
      'Testdorp FC thuis 3–1, 3 tegen 1, gewonnen, 1.000e Eredivisie-wedstrijd12 feb 2022',
    ])
    expect(rowsOf(card())[1]?.[1]).toMatch(/^Voorbeeld United thuis 3–1/)
    expect(card()).toContain(
      '<span class="hf-meta hf-data-table-secondary"><time dateTime="2022-02-12">12 feb 2022</time></span>',
    )
  })

  it('puts the home club first for an away match, and names the stadium on neutral ground', () => {
    const cell = (own: Partial<AllMatch>) =>
      rowsOf(card({ rows: [{ kind: 'wins', match: matchOf(own), number: 300, season: '2021/22' }] }))[0]?.[1]

    expect(cell({ home: false, neutral: false })).toMatch(/^Testdorp FC uit 1–3/)
    expect(cell({ home: false, neutral: true, stadium: 'Teststadion' })).toMatch(/^Testdorp FC \(Teststadion\) 1–3/)
  })

  it('links a match with a page of its own and names the milestone in the link', () => {
    const html = card()

    expect(html).toContain('href="/wedstrijden/2021-22/testdorp-fc"')
    expect(html).toContain('<span class="hf-visually-hidden">, 1.000e Eredivisie-wedstrijd</span></a>')
    // The match without a page is text alone.
    expect(html.match(/<a class="hf-short-match-link"/g)).toHaveLength(1)
  })

  it('names only the season of a milestone whose match we do not know, and says so', () => {
    expect(rowsOf(card())[2]).toEqual(['500e doelpunt', 'We kennen de wedstrijd nietSeizoen 2007/08'])
  })

  it('links the season of an unknown match to its matches, and leaves a season without one as text', () => {
    const rows: Milestone[] = [{ kind: 'goals', match: undefined, number: 500, season: '2021/22' }]

    expect(card({ matches: [matchOf({ season: '2021/22' })], rows })).toContain(
      'Seizoen <a href="/wedstrijden/2021-22#uitslagen"><span class="hf-visually-hidden">Wedstrijden van </span>2021/22</a>',
    )
    expect(card({ matches: [], rows })).not.toContain('<a href="/wedstrijden')
  })

  it('has two columns and no button Toon meer: the day is in the cell of the match', () => {
    const html = card()

    expect([...html.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/g)].map(([, name]) => name)).toEqual([
      'Mijlpaal',
      'Wedstrijd',
    ])
    expect(html).not.toContain('hf-data-table-more')
    expect(html).not.toContain('hf-more-column')
  })

  it('says which milestone is next and how many are to go, one as well', () => {
    expect(card()).toContain('Volgende: de 500e zege, nog 44 te gaan.')
    expect(card({ next: { kind: 'matches', number: 1250, remaining: 1 } })).toContain(
      'Volgende: de 1.250e wedstrijd, nog 1 te gaan.',
    )
  })

  it('has no line about the next milestone without one', () => {
    expect(card({ next: undefined })).not.toContain('Volgende')
  })

  it('says once that only the Eredivisie since its first season counts, and which seasons were in the Eerste divisie', () => {
    const html = card()

    expect(html).toContain(
      'Alleen de Eredivisie sinds 1990/91, ook bij een andere keuze. In 1991/92 en 1992/93 speelden we in de Eerste divisie.',
    )
    // The caption for a screen reader says it too, and no row does.
    expect(html.match(/<t[hd][^>]*>[^<]*sinds/g)).toBeNull()
    expect(card({ firstDivision: ['1991/92'] })).toContain('In 1991/92 speelden we in de Eerste divisie.')
    expect(card({ firstDivision: [] })).not.toContain('Eerste divisie')
  })

  it('has a button for the image, which holds the rows and the lines under them', () => {
    expect(card()).toContain('hf-card-shareable')
  })

  it('has no card without a row', () => {
    expect(
      renderToStaticMarkup(
        <MilestonesCard
          firstDivision={[]}
          matches={[]}
          matchPages={new Map()}
          next={undefined}
          now={new Date()}
          rows={[]}
          since="1990/91"
        />,
      ),
    ).toBe('')
  })
})
