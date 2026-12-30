import type { AwayStadiumMatch } from '@fansite/db/stadiums'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { awayStadiumsOf } from '#src/away-stadiums'
import { getAllMatches, getAwayStadiumMatches, getEditedMatches, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import Route, { generateMetadata } from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getAwayStadiumMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

/** `count` matches in one stadium, which ended 1–0 for us. */
const in_ = (stadiumId: null | number, count: number, extra: Partial<AwayStadiumMatch> = {}): AwayStadiumMatch[] =>
  Array.from({ length: count }, () => ({
    competition: 'Eredivisie',
    goalsAgainst: 0,
    goalsFor: 1,
    name: stadiumId === null ? null : `Stadion ${stadiumId}`,
    penaltiesAgainst: null,
    penaltiesFor: null,
    place: stadiumId === null ? null : `Plaats ${stadiumId}`,
    season: '2001/02',
    stadiumId,
    ...extra,
  }))

const away = [
  ...in_(1, 3),
  ...in_(2, 1),
  ...in_(3, 2, { competition: 'UEFA Cup', name: 'Stadion 3', season: '2018/19' }),
  ...in_(null, 1),
]

const render = async () => withoutIcons(renderToStaticMarkup(await Route()))

const text = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const backLinkOf = (html: string) =>
  /<div class="hf-page-back"[^>]*><p><a href="([^"]*)"[^>]*>(.*?)<\/a>/.exec(html)?.slice(1) ?? []

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([{ ...themeMatches[1]!, season: '2001/02' }])
  vi.mocked(getAwayStadiumMatches).mockResolvedValue(away)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2001/02'])
  vi.mocked(getSourcePages).mockResolvedValue([])
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/rondom/stadions', () => {
  it('takes the whole width on a medium screen, as a list with a wide table', async () => {
    expect(await render()).toContain('--hf-page-columns:var(--hf-page-columns-wide-list)')
  })

  it('has one heading, the link back to the card and no choice of competition', async () => {
    const html = await render()

    expect(html.match(/<h[1-6]/g)).toEqual(['<h1'])
    expect(html).toContain('<h1 class="hf-heading-1">Stadions sinds 1990/91</h1>')
    expect(backLinkOf(html).map(text)).toEqual(['/wedstrijden/rondom/alle#stadions', 'Rondom'])
    expect(html).not.toContain('hf-page-toolbar')
  })

  it('lists every stadium of every competition, the one with the most matches first, without a link', async () => {
    const html = await render()

    expect(text(html)).toContain('Stadion 1, Plaats 1')
    expect(text(html)).toContain('Stadion 2, Plaats 2')
    expect(text(html)).toContain('Stadion 3, Plaats 3')
    expect(html.indexOf('Stadion 1,')).toBeLessThan(html.indexOf('Stadion 3,'))
    expect(html.indexOf('Stadion 3,')).toBeLessThan(html.indexOf('Stadion 2,'))
    expect(html).not.toContain('<a href="/wedstrijden/zoeken')
    expect(text(html)).toContain('Van 1 van de 7 wedstrijden kennen we het stadion niet.')
  })

  it('has as many rows as the number in the link of the card', async () => {
    const html = await render()
    const rows = html.match(/<tbody>.*<\/tbody>/s)?.[0].match(/<tr/g) ?? []

    expect(rows).toHaveLength(awayStadiumsOf(away, 'all').stadiums)
  })

  it('says so when we know no stadium', async () => {
    vi.mocked(getAwayStadiumMatches).mockResolvedValue(in_(null, 2))

    const html = await render()

    expect(html).toContain('We kennen nog geen stadion van een wedstrijd die niet thuis was.')
    expect(html).not.toContain('<table')
  })

  it('shows the error page in the HTML, and logs the reason, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/rondom/stadions"')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('/wedstrijden/rondom/stadions'))
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description with the source and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Stadions sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/rondom/stadions')
    expect(metadata.description).toContain('Bron: Wikipedia')
  })
})
