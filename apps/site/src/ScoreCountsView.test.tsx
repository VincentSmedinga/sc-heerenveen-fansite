import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { MatchLinks } from './match-links'

import { ScoreCountsView, scoreRowLength } from './MatchViews'

// The tables of Uitslagen geteld keep every score on one line (#1777). The counts are made up.

const counts = [
  { count: 138, goalsAgainst: 1, goalsFor: 1, outcome: 'draw' },
  { count: 1, goalsAgainst: 0, goalsFor: 11, outcome: 'win' },
  { count: 74, goalsAgainst: 1, goalsFor: 0, outcome: 'loss' },
] as const

describe('the length of a row of Uitslagen geteld', () => {
  it('is that of the longest score and the longest count together', () => {
    expect(scoreRowLength([...counts])).toBe('11–0'.length + '138×'.length)
    expect(scoreRowLength([{ count: 5, goalsAgainst: 1, goalsFor: 2, outcome: 'win' }])).toBe(5)
    expect(scoreRowLength([{ count: 1200, goalsAgainst: 1, goalsFor: 2, outcome: 'win' }])).toBe(
      '2–1'.length + '1.200×'.length,
    )
  })

  it('goes to the group of the tables, and every score stands in an element of its own', () => {
    const html = renderToStaticMarkup(<ScoreCountsView counts={[...counts]} empty="Geen." />)

    expect(html).toContain('style="--hf-data-table-group-row:8"')
    expect(html).toContain('<th scope="row">11–0<span class="hf-visually-hidden">, winst</span></th>')
  })
})

describe('the form of Uitslagen geteld', () => {
  const card = (list: Parameters<typeof ScoreCountsView>[0]['counts']) =>
    renderToStaticMarkup(<ScoreCountsView counts={list} empty="Geen." />)
  const win = { count: 1, goalsAgainst: 0, goalsFor: 1, outcome: 'win' } as const
  const loss = { count: 1, goalsAgainst: 1, goalsFor: 0, outcome: 'loss' } as const

  it('says the record in a sentence instead of the bar with one match, and keeps the tables', () => {
    const html = card([win])

    expect(html).toContain('<p>1 gewonnen, 0 gelijk en 0 verloren.</p>')
    expect(html).not.toContain('hf-split-bar')
    expect(html).toContain('<table')
    expect(html).toContain('<p class="hf-meta">1 wedstrijd. Onze doelpunten eerst, de vaakste uitslag bovenaan.</p>')
  })

  it('has the bar from four matches, without a part or a legend for a draw that did not happen', () => {
    const html = card([
      { ...win, count: 2 },
      { ...loss, count: 2 },
    ])

    expect(html).toContain('hf-split-bar')
    expect(html).toContain('2 gewonnen, 0 gelijk en 2 verloren.')
    expect(html).not.toContain('</span>gelijk</span>')
    // The place of Gelijk stays empty, between Winst and Verlies.
    expect(html).toMatch(/<\/table><\/div><div><\/div><div/)
  })

  it('names a link with the outcome', () => {
    const search = { score: () => ({ count: 2, href: '/x' }) } as unknown as MatchLinks
    const html = renderToStaticMarkup(
      <ScoreCountsView counts={[{ ...win, count: 2, goalsFor: 4 }]} empty="Geen." search={search} />,
    )

    expect(html).toContain('4–0<span class="hf-visually-hidden">, toon de 2 wedstrijden met 4–0, winst</span></a>')
  })
})
