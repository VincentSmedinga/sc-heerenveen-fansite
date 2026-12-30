import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ClubScoresRoute, { generateMetadata } from './page'

// The page with every score against a club (#2615). The matches are made up.

const { loadClub, readSearchableMatches } = vi.hoisted(() => ({
  loadClub: vi.fn(),
  readSearchableMatches: vi.fn(),
}))

vi.mock('#src/app/tegenstanders/opponents-pages', () => ({ failedMetadata: () => ({}), loadClub }))
vi.mock('#src/theme-data', async (importOriginal) => ({ ...(await importOriginal<object>()), readSearchableMatches }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
}))

/** `rows` wins with a score of their own, in the given competition. */
const wins = (rows: number, competition = 'Eredivisie') =>
  Array.from({ length: rows }, (_, index) => ({
    competition,
    dataSource: 'wikipedia',
    goalsAgainst: 0,
    goalsFor: index + 1,
    season: '2025/26',
    status: 'played',
  }))

const clubWith = (matches: object[]) =>
  loadClub.mockResolvedValue({
    edited: false,
    kind: 'club',
    page: { club: { name: 'Testclub' }, matches },
    pages: [],
  })

const render = async (competitie?: string) =>
  renderToStaticMarkup(
    await ClubScoresRoute({
      params: Promise.resolve({ club: 'testclub' }),
      searchParams: Promise.resolve(competitie === undefined ? {} : { competitie }),
    }),
  )

beforeEach(() => {
  vi.unstubAllEnvs()
  readSearchableMatches.mockResolvedValue([])
})

describe('the page with every score against a club', () => {
  it('has every score in one card, with the heading, the way back and the number of matches', async () => {
    clubWith(wins(13))

    const html = await render()

    expect(html).toContain('Uitslagen tegen Testclub</h1>')
    expect(html).toContain('href="/tegenstanders/testclub#uitslagen-geteld"')
    // The arrow of the link keeps its first word together in elements of its own.
    expect(html.replace(/<[^>]+>/g, '')).toContain('Terug naar sc Heerenveen tegen Testclub')
    expect(html.match(/<th scope="row">/g)).toHaveLength(13)
    expect(html).toContain('>13 wedstrijden. Onze doelpunten eerst, de vaakste uitslag bovenaan.</p>')
    expect(html).not.toContain('data-hf-card-share')
  })

  it('counts the chosen competition, names it and takes it back to the card', async () => {
    clubWith([...wins(13), ...wins(2, 'KNVB Beker')])

    const html = await render('eredivisie')

    expect(html).toContain('>13 wedstrijden, in de Eredivisie. Onze doelpunten eerst, de vaakste uitslag bovenaan.</p>')
    expect(html).toContain('href="/tegenstanders/testclub?competitie=eredivisie#uitslagen-geteld"')
  })

  it('links each score to the search, for this club and the chosen competition', async () => {
    const won = { clubSlug: 'testclub', competition: 'Eredivisie', goalsAgainst: 0, goalsFor: 1 }
    clubWith(wins(13))
    readSearchableMatches.mockResolvedValue([
      won,
      { ...won, competition: 'KNVB Beker' },
      { ...won, clubSlug: 'sparta' },
    ])

    const all = await render()
    const league = await render('eredivisie')

    expect(readSearchableMatches).toHaveBeenCalledWith('/tegenstanders/testclub/uitslagen')
    expect(all).toMatch(/href="\/wedstrijden\/zoeken\?tegen=testclub&amp;[^"]*"/)
    expect(all).toContain(', toon de 2 wedstrijden met 1–0, winst')
    expect(league).toMatch(/href="\/wedstrijden\/zoeken\?[^"]*competitie=eredivisie/)
    expect(league).toContain(', toon de wedstrijd met 1–0, winst')
  })

  it('says of a chosen competition that we don’t know the result (issue 2667)', async () => {
    const [cupTie] = wins(1, 'KNVB Beker')
    clubWith([...wins(13), { ...cupTie, goalsAgainst: null, goalsFor: null, status: 'result_unknown' }])

    expect(await render('beker')).toContain(
      'In de KNVB Beker en de Johan Cruijff Schaal speelden we tegen deze club, maar we kennen de uitslag niet.',
    )
  })

  it('is not there for a club whose card is whole', async () => {
    clubWith(wins(12))

    await expect(render()).rejects.toThrow('not found')
    expect(await generateMetadata({ params: Promise.resolve({ club: 'testclub' }) })).toEqual({})
  })

  it('is not there for an unknown club or choice', async () => {
    loadClub.mockResolvedValue({ kind: 'unknown' })
    await expect(render()).rejects.toThrow('not found')

    clubWith(wins(13))
    await expect(render('onzin')).rejects.toThrow('not found')
  })

  it('has a title of its own', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    clubWith(wins(13))

    expect(await generateMetadata({ params: Promise.resolve({ club: 'testclub' }) })).toMatchObject({
      title: expect.stringContaining('Uitslagen tegen Testclub'),
    })
  })
})
