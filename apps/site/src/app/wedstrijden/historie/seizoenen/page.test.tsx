import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch, FinalPlace } from '#src/matches'

import { getAllMatches, getEditedMatches, getFinalPlaces, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { matchData } from '#src/test-matches'
import { earlierResults } from '#src/test-results'
import { withoutIcons } from '#src/without-icons'

import AllSeasonsListPage, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getFinalPlaces: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

const matches: AllMatch[] = [
  ...earlierResults,
  {
    ...(matchData.matches[0] as PublicMatch),
    clubName: null,
    clubSlug: null,
    opponentCountry: null,
    season: '2026/27',
  },
]

const places: FinalPlace[] = [
  {
    now: true,
    row: {
      competition: 'Eredivisie',
      goalDifference: 1,
      played: 34,
      points: 40,
      pointsDeducted: 0,
      position: 6,
    },
    season: '2026/27',
  },
]

const render = async (searchParams: Record<string, string | string[]> = {}) =>
  withoutIcons(renderToStaticMarkup(await AllSeasonsListPage({ searchParams: Promise.resolve(searchParams) })))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getFinalPlaces).mockResolvedValue(places)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26'])
  vi.mocked(getSourcePages).mockResolvedValue([
    { kind: 'results', language: 'nl', readAt: new Date('2026-10-23T10:00:00Z'), season: '2026/27', title: 'x' },
  ] as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/historie/seizoenen', () => {
  it('has a link back to the card, one heading, a line and every season, without a card heading', async () => {
    const html = await render()

    expect(html).toContain('href="/wedstrijden/historie#seizoenen-in-cijfers"')
    expect(html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)).toEqual([
      '<h1 class="hf-heading-1">Seizoenen in cijfers sinds 1990/91</h1>',
    ])
    expect(html).toContain('2 seizoenen, het nieuwste bovenaan. Een seizoen linkt naar zijn pagina Verloop.')
    expect(html.match(/<th scope="row">/g)).toHaveLength(2)
    expect(html).toContain('href="/wedstrijden/verloop/2025-26"')
    expect(html).toContain('hf-sources-disclosure')
  })

  it('says one season as one season', async () => {
    vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27'])

    expect(await render()).toContain('1 seizoen, het nieuwste bovenaan.')
  })

  it('keeps the choice of competition in the switch and in the link back', async () => {
    const html = await render({ competitie: 'beker' })

    expect(html).toContain('href="/wedstrijden/historie?competitie=beker#seizoenen-in-cijfers"')
    expect(html).toContain('href="/wedstrijden/historie/seizoenen?competitie=eredivisie"')
    expect(html).toContain('doelpunten voor en tegen, in de KNVB Beker')
  })

  it('has a sentence in place of the table without a single result', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen uitslagen.')
    expect(html).not.toContain('<table')
  })

  it('shows the table without the places and logs it when they can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getFinalPlaces).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('<table')
    expect(html).toContain(', geen stand')
    expect(error).toHaveBeenCalledWith(
      'Could not read our place in the seasons for /wedstrijden/historie/seizoenen: down',
    )
  })

  it.each([{ competitie: 'onzin' }, { competitie: ['beker', 'beker'] }])(
    'is "niet gevonden" for the choice %o',
    async (searchParams) => {
      await expect(render(searchParams)).rejects.toMatchObject({ digest: expect.stringContaining('404') })
    },
  )

  it('shows the error page when the database cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/historie/seizoenen"')
  })

  it('has a title and a description of its own, which names the source', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Seizoenen in cijfers sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/historie/seizoenen')
    expect(metadata.description).toContain('Bron: Wikipedia')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })
})
