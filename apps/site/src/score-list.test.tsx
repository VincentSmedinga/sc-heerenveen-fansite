import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { hasScoreList, isLongScoreList, type ScoreCount } from './matches'
import { ScoreCountsView } from './MatchViews'

// When the card Uitslagen geteld is cut and leads to a page with every score (#2615). The
// scores are made up.

/** `rows` wins, each a score of its own, played `count` times. */
const wins = (rows: number, count: (index: number) => number = () => 1): ScoreCount[] =>
  Array.from({ length: rows }, (_, index) => ({
    count: count(index),
    goalsAgainst: 0,
    goalsFor: index + 1,
    outcome: 'win',
  }))

const card = (counts: ScoreCount[], club?: string) =>
  renderToStaticMarkup(
    <ScoreCountsView
      counts={counts}
      empty="Geen."
      list={{ ...(club === undefined ? {} : { club }), competition: 'league', path: '/uitslagen' }}
    />,
  )

/** The words of the HTML: the arrow of a link splits its last word into elements. */
const textOf = (html: string) => html.replace(/<[^>]+>/g, '')

describe('a long Uitslagen geteld', () => {
  it('starts above 12 rows in one table', () => {
    expect(isLongScoreList(wins(12))).toBe(false)
    expect(isLongScoreList(wins(13))).toBe(true)
    expect(card(wins(12))).not.toContain('href="/uitslagen')
    expect(card(wins(13))).toContain('href="/uitslagen?competitie=eredivisie"')
  })

  it('shows five scores, says the larger tie in words and links to all of them', () => {
    const html = card(wins(13, (index) => (index < 1 ? 3 : 1)))

    expect(html.match(/<th scope="row">/g)).toHaveLength(1)
    expect(html).toContain('<td colSpan="2">en 12 andere uitslagen, elk 1×</td>')
    expect(textOf(html)).toContain('Alle 13 uitslagen')
    expect(textOf(card(wins(13), 'Testclub'))).toContain('Alle 13 uitslagen tegen Testclub')
  })

  it('has no "en … andere" when nothing stands above the line', () => {
    expect(card(wins(13))).toContain('<td colSpan="2">13 uitslagen, elk 1×</td>')
  })

  it('keeps a tie of three on the edge and says one of four in words', () => {
    // Four scores above the edge, then `level` scores played twice, and the rest once.
    const counts = (level: number) => wins(13, (index) => (index < 4 ? 9 : index < 4 + level ? 2 : 1))

    expect(card(counts(3)).match(/<th scope="row">/g)).toHaveLength(7)
    expect(card(counts(3))).not.toContain('hf-data-table-others')
    expect(card(counts(4)).match(/<th scope="row">/g)).toHaveLength(4)
    expect(card(counts(4))).toContain('en 4 andere uitslagen, elk 2×')
  })

  it('counts a level score that a shoot-out decided once in the number of the link', () => {
    const counts: ScoreCount[] = [...wins(13), { count: 1, goalsAgainst: 0, goalsFor: 1, outcome: 'loss' }]

    expect(textOf(card(counts))).toContain('Alle 13 uitslagen')
  })

  it('is left whole without a page to lead to, as on a season', () => {
    const html = renderToStaticMarkup(<ScoreCountsView counts={wins(13)} empty="Geen." />)

    expect(html.match(/<th scope="row">/g)).toHaveLength(13)
  })
})

describe('which matches have a page with every score', () => {
  const match = (goalsFor: null | number, status = 'played') => ({ goalsAgainst: 0, goalsFor, status })

  it('are those whose card is long, counting the played matches with a score', () => {
    const played = Array.from({ length: 13 }, (_, index) => match(index + 1))

    expect(hasScoreList(played)).toBe(true)
    expect(hasScoreList([...played.slice(0, 12), match(13, 'scheduled'), match(null)])).toBe(false)
  })
})
