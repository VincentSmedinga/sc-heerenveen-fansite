import type { PublicClubMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { matchPageKey } from './match-pages'
import { PreviewHeadToHeadCard } from './MatchPreviewViews'
import { headToHeadOf } from './preview-head-to-head'

const meeting = {
  competition: 'Eredivisie',
  goalsAgainst: 2,
  goalsFor: 1,
  home: false,
  matchDate: '2025-03-09',
  neutral: false,
  opponent: 'Testclub',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 26',
  season: '2024/25',
  stadium: 'Teststadion',
  status: 'played',
} as unknown as PublicClubMatch

const render = (pages?: Parameters<typeof PreviewHeadToHeadCard>[0]['pages']) =>
  renderToStaticMarkup(
    <PreviewHeadToHeadCard
      headToHead={headToHeadOf([meeting], false)}
      home={false}
      name="Testclub"
      pages={pages}
      place="Testdorp"
      slug="testclub"
    />,
  )

describe('the last matches of the card Onderling (#2830)', () => {
  it('are short matches with the day under them, and no competition, round or stadium', () => {
    const html = render()

    expect(html).toContain('class="hf-short-match"')
    expect(html).toContain('Testclub uit')
    expect(html).toContain('>2–1<')
    expect(html).toContain('9 mrt 2025')
    expect(html).toContain('hf-list-lines')
    expect(html).not.toContain('Speelronde 26')
    expect(html).not.toContain('Eredivisie')
    expect(html).not.toContain('Teststadion')
  })

  it('link to the page of a match with a name that says the day', () => {
    const key = matchPageKey(meeting)
    const html = render(new Map([[key, { href: '/wedstrijd', live: false, preview: false }]]))

    expect(html).toContain('href="/wedstrijd"')
    expect(html).toContain('>, verslag, 9 mrt 2025<')
  })
})
