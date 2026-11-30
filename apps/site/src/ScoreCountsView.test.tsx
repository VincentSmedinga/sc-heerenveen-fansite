import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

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
    expect(html.match(/<span class="hf-data-table-marked">/g)).toHaveLength(3)
    expect(html).toContain('<span class="hf-data-table-marked">11–0</span>')
  })
})
