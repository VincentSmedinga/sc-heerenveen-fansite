import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { CompetitionChoice } from './competition'
import type { CompetitionTally } from './competitionTally'

import { CompetitionTallyCard } from './CompetitionTallyCard'
import { legendsOf } from './test-legend'
import { withoutIcons } from './without-icons'

const tallies: CompetitionTally[] = [
  {
    drawn: 301,
    goalsAgainst: 1500,
    goalsFor: 1600,
    label: 'Eredivisie',
    lost: 389,
    played: 1126,
    value: 'eredivisie',
    won: 436,
  },
  { drawn: 5, goalsAgainst: 20, goalsFor: 25, label: 'Play-offs', lost: 6, played: 26, value: 'play-offs', won: 15 },
  {
    drawn: 4,
    goalsAgainst: 40,
    goalsFor: 38,
    label: 'UEFA Cup',
    lost: 13,
    played: 31,
    value: 'uefa-cup',
    won: 14,
  },
]

const render = (rows = tallies, choice: CompetitionChoice = 'all') =>
  withoutIcons(
    renderToStaticMarkup(
      <CompetitionTallyCard choice={choice} competitions={['Eredivisie']} since="1990/91" tallies={rows} />,
    ),
  )

describe('CompetitionTallyCard', () => {
  it('has no card without a match', () => {
    expect(render([])).toBe('')
  })

  it('is a white card named by its heading, with a row for each competition and the same columns as Seizoenen in cijfers', () => {
    const html = render()

    expect(html).toContain('aria-labelledby="per-competitie"')
    expect(html).toContain('id="per-competitie"')
    expect(html).toContain('<section class="hf-card" aria-labelledby="per-competitie">')
    expect(html).toContain('1.126')
    expect(html).toContain('1.600–1.500')
    expect(legendsOf(html)).toEqual(['gespeeld, winst, gelijk, verlies, doelpunten (voor–tegen)'])
    expect(html).toContain('<caption')
  })

  it('says under the table what it counts: the choice of the switch and since when', () => {
    expect(render()).toMatch(/<\/div><p class="hf-meta hf-text-remark">Sinds 1990\/91<\/p><\/section>$/)
    expect(render(tallies, 'cup')).toMatch(
      /<p class="hf-meta hf-text-remark">Alleen de KNVB Beker en de Johan Cruijff Schaal, sinds 1990\/91<\/p><\/section>$/,
    )
    expect(render(tallies, 'europe')).toContain('<p class="hf-meta hf-text-remark">Alleen Europa, sinds 1990/91</p>')
    expect(render()).not.toContain('Alle wedstrijden')
  })

  it('names the choice in the caption of the table, and nothing for all competitions', () => {
    expect(render(tallies, 'europe')).toContain('de doelpunten voor en tegen, in Europa</caption>')
    expect(render()).toContain('de doelpunten voor en tegen</caption>')
  })

  it('lets won, drawn and lost wait behind the button of DataTable.More where the card is narrow', () => {
    const html = render()
    const headers = [...html.matchAll(/<th[^>]*class="[^"]*hf-more-column[^"]*"[^>]*>(.*?)<\/th>/g)]

    expect(html).toContain('hf-data-table-more')
    expect(headers.map(([, content]) => content?.replaceAll(/<[^>]*>/g, ''))).toEqual(['winst', 'gelijk', 'verlies'])
  })

  it('links each row to the search of matches with that competition chosen', () => {
    const html = render()

    expect(html).toContain('href="/wedstrijden/zoeken?competitie=eredivisie"')
    expect(html).toContain('href="/wedstrijden/zoeken?competitie=uefa-cup"')
    expect(html).not.toContain('competitie=europa')
  })

  it('says in a footnote what the play-offs are, and a screen reader hears it at the row', () => {
    const html = render()
    const footnote = 'Wedstrijden tegen Nederlandse clubs om een plek in Europa of in de Eredivisie.'

    expect(html).toContain(
      `</a><span aria-hidden="true">*</span><span class="hf-visually-hidden">, ${footnote}</span></th>`,
    )
    expect(html).toContain(`<span class="hf-table-footnote"><span aria-hidden="true">*</span> ${footnote}</span></p>`)
    expect(html).not.toContain('De play-offs zijn')
  })

  it('has no footnote without the row of the play-offs', () => {
    const html = render(tallies.filter(({ value }) => value !== 'play-offs'))

    expect(html).not.toContain('hf-table-footnote')
    expect(html).not.toContain('Wedstrijden tegen Nederlandse clubs')
  })
})
