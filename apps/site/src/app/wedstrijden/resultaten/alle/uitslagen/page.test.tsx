import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import AllScoresPage from './page'

// The page with every score of all seasons (#2615). The matches are made up.

const { loadAllSeasons, readSearchableMatches } = vi.hoisted(() => ({
  loadAllSeasons: vi.fn(),
  readSearchableMatches: vi.fn(async () => []),
}))

vi.mock('#src/theme-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadAllSeasons,
  readSearchableMatches,
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
}))

const match = (goalsFor: number, competition = 'Eredivisie') => ({
  competition,
  dataSource: 'wikipedia',
  goalsAgainst: 0,
  goalsFor,
  season: '2025/26',
  status: 'played',
})

const render = async (competitie?: string) =>
  renderToStaticMarkup(
    await AllScoresPage({ searchParams: Promise.resolve(competitie === undefined ? {} : { competitie }) }),
  )

describe('the page with every score of all seasons', () => {
  it('has every score, the way back to the card and the chosen competition in words', async () => {
    loadAllSeasons.mockResolvedValue({
      edited: false,
      kind: 'ready',
      matches: [...Array.from({ length: 13 }, (_, index) => match(index + 1)), match(1, 'KNVB Beker')],
      pages: [],
      seasons: ['2025/26'],
    })

    const all = await render()
    const league = await render('eredivisie')

    expect(all).toContain('Alle uitslagen sinds 1990/91</h1>')
    expect(all).toContain('href="/wedstrijden/resultaten/alle#uitslagen-geteld"')
    expect(all.match(/<th scope="row">/g)).toHaveLength(13)
    expect(all).toContain('>14 wedstrijden.</p>')
    expect(league).toContain('>13 wedstrijden, in de Eredivisie.</p>')
    expect(league).toContain('href="/wedstrijden/resultaten/alle?competitie=eredivisie#uitslagen-geteld"')
  })

  it('is not there for an unknown choice', async () => {
    await expect(render('onzin')).rejects.toThrow('not found')
  })
})
