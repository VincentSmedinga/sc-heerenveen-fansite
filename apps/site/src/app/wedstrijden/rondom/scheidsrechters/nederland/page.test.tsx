import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import { getAllMatches, getEditedMatches, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { textSortName } from '#src/player-name'
import { themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import Route, { generateMetadata } from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

/** `count` wins in the league under one referee. */
const under = (referee: null | string, count: number, options: Partial<AllMatch> = {}): AllMatch[] =>
  Array.from({ length: count }, (_, index) => ({
    ...themeMatches[1]!,
    competition: 'Eredivisie',
    goalsAgainst: 0,
    goalsFor: 1,
    matchDate: `2001-09-${String(index + 1).padStart(2, '0')}`,
    referee,
    refereeCountry: null,
    refereeFamilyName: referee === null ? null : textSortName(referee),
    refereeGivenName: null,
    season: '2001/02',
    status: 'played',
    ...options,
  }))

const matches: AllMatch[] = [
  ...under('Aad Zwart', 3),
  ...under('Bea Bos', 1),
  ...under(null, 1),
  ...under('Cor Dam', 2, { competition: 'KNVB Beker', matchDate: '2018-09-01', season: '2018/19' }),
  ...under('Europa Fluit', 1, { competition: 'UEFA Cup' }),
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
  vi.mocked(getAllMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2001/02'])
  vi.mocked(getSourcePages).mockResolvedValue([])
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/rondom/scheidsrechters/nederland', () => {
  it('takes the whole width on a medium screen, as a list with a wide table', async () => {
    expect(await render()).toContain('--hf-page-columns:var(--hf-page-columns-wide-list)')
  })

  it('has one heading, the link back to the card and no choice of competition', async () => {
    const html = await render()

    expect(html.match(/<h[1-6]/g)).toEqual(['<h1'])
    expect(html).toContain('<h1 class="hf-heading-1">Scheidsrechters in Nederland sinds 1990/91</h1>')
    expect(backLinkOf(html).map(text)).toEqual(['/wedstrijden/rondom/alle#scheidsrechters-in-nederland', 'Rondom'])
    expect(html).not.toContain('hf-page-toolbar')
  })

  it('lists every referee of a match in the Netherlands, without a minimum, and no European one', async () => {
    const html = await render()

    expect(text(html)).toContain('Aad Zwart')
    expect(text(html)).toContain('Bea Bos')
    expect(text(html)).toContain('Cor Dam')
    expect(text(html)).not.toContain('Europa Fluit')
    expect(html.indexOf('>Aad Zwart<')).toBeLessThan(html.indexOf('>Cor Dam<'))
    expect(html.indexOf('>Cor Dam<')).toBeLessThan(html.indexOf('>Bea Bos<'))
    expect(text(html)).toContain('Van 1 van de 7 wedstrijden kennen we de scheidsrechter niet.')
  })

  it('says so when we know no referee', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(under(null, 2))

    const html = await render()

    expect(html).toContain('We kennen nog geen scheidsrechter van een wedstrijd in Nederland.')
    expect(html).not.toContain('<table')
  })

  it('shows the error page in the HTML, and logs the reason, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/rondom/scheidsrechters/nederland"')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('/wedstrijden/rondom/scheidsrechters/nederland'))
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description with the source and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Scheidsrechters in Nederland sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe(
      'https://sc.heerenveen.org/wedstrijden/rondom/scheidsrechters/nederland',
    )
    expect(metadata.description).toContain('Bron: Wikipedia')
  })
})
