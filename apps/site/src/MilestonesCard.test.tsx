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

  it('has the milestone as the header of its row, with "sinds 1990/91" in every row', () => {
    const headers = [...card().matchAll(/<th scope="row">(.*?)<\/th>/gs)].map(([, header]) =>
      header?.replaceAll(/<[^>]*>/g, ''),
    )

    expect(headers).toEqual([
      '1.000e Eredivisie-wedstrijd sinds 1990/91',
      '300e overwinning in de Eredivisie sinds 1990/91',
      '500e doelpunt in de Eredivisie sinds 1990/91',
    ])
  })

  it('says the opponent, the score with our goals first, and the day with its year', () => {
    expect(rowsOf(card())[0]).toEqual([
      '1.000e Eredivisie-wedstrijd sinds 1990/91',
      'Testdorp FC 3–1, 1.000e Eredivisie-wedstrijd',
      'za 12 feb 2022',
    ])
    expect(rowsOf(card())[1]?.[1]).toBe('Voorbeeld United 3–1')
  })

  it('links a match with a page of its own and names the milestone in the link', () => {
    const html = card()

    expect(html).toContain('href="/wedstrijden/2021-22/testdorp-fc"')
    expect(html).toContain('<span class="hf-visually-hidden">, 1.000e Eredivisie-wedstrijd</span></a>')
    // The match without a page is text alone.
    expect(html.match(/<td[^>]*><a /g)).toHaveLength(1)
  })

  it('names only the season of a milestone whose match we do not know, and says so', () => {
    expect(rowsOf(card())[2]).toEqual([
      '500e doelpunt in de Eredivisie sinds 1990/91',
      'We kennen de wedstrijd niet',
      'Seizoen 2007/08',
    ])
  })

  it('puts the day behind Toon meer, the match in the column before it', () => {
    const html = card()

    expect([...html.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/g)].map(([, name]) => name)).toEqual([
      'Mijlpaal',
      'Wedstrijd',
      'Wanneer',
    ])
    expect(html).toMatch(/<td><a [^>]*>Testdorp FC.*?<\/td><td class="hf-more-column"><time dateTime="2022-02-12">/s)

    expect(html).toContain('class="hf-data-table-more hf-flow"')
    expect(html.match(/<th class="hf-more-column"[^>]*>(.*?)<\/th>/)?.[1]).toBe('Wanneer')
  })

  it('says which milestone is next and how many are to go, one as well', () => {
    expect(card()).toContain('Volgende: de 500e overwinning, nog 44 te gaan.')
    expect(card({ next: { kind: 'matches', number: 1250, remaining: 1 } })).toContain(
      'Volgende: de 1.250e wedstrijd, nog 1 te gaan.',
    )
  })

  it('has no line about the next milestone without one', () => {
    expect(card({ next: undefined })).not.toContain('Volgende')
  })

  it('says that only the Eredivisie counts and which seasons were in the Eerste divisie, from the data', () => {
    const html = card()

    expect(html).toContain(
      'Alleen de Eredivisie telt, ook bij een andere keuze. In 1991/92 en 1992/93 speelden we in de Eerste divisie.',
    )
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
