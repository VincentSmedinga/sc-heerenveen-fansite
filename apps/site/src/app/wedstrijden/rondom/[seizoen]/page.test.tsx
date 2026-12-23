import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/rondom/[seizoen]/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getAllMatches, getAwayStadiumMatches, getMatchData, getMatchSeasons, getSeasonFormations } from '#src/matches'
import { matchData } from '#src/test-matches'
import { bareMatches, themeFormations, themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import SeasonAroundPage, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getAwayStadiumMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getSeasonFormations: vi.fn(),
}))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

const earlier = { ...matchData, matches: themeMatches, season: '2025/26' }

type SearchParams = Record<string, string | string[] | undefined>

const page = (seizoen: string, searchParams: SearchParams = {}) =>
  SeasonAroundPage({ params: Promise.resolve({ seizoen }), searchParams: Promise.resolve(searchParams) })

const render = async (searchParams?: SearchParams, seizoen = '2025-26') =>
  withoutIcons(renderToStaticMarkup(await page(seizoen, searchParams)))

/** The digest of the error that `notFound()` and `redirect()` throw, which Next.js answers. */
const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

const headingsOf = (html: string) =>
  [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(([, level, id]) => `${level} ${id ?? ''}`)

const keyFiguresOf = (html: string) =>
  [...(html.match(/<ul aria-label="Kerngetallen".*?<\/ul>/s)?.[0] ?? '').matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(
    ([, item]) => item?.replaceAll(/<[^>]*>/g, ''),
  )

const sectionsOf = (html: string) => [
  ...html.matchAll(/<section class="hf-page-section" style="[^"]+" aria-label="([^"]+)">/g),
]

/** The card of a heading: from its id to the end of its section. */
const cardOf = (html: string, id: string) => {
  const from = html.indexOf(`id="${id}"`)

  return html.slice(from, html.indexOf('</section>', from))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([])
  vi.mocked(getAwayStadiumMatches).mockResolvedValue([])
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue(earlier)
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '1992/93'])
  vi.mocked(getSeasonFormations).mockReset()
  vi.mocked(getSeasonFormations).mockResolvedValue(themeFormations)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/rondom/2025-26', () => {
  it('has Scheidsrechters in Europa under the referees in a season with a European match', async () => {
    const european = {
      ...earlier.matches[0]!,
      competition: 'UEFA Cup' as const,
      referee: 'Test Fluiter',
      refereeCountry: 'AT',
      refereeFamilyName: 'Fluiter',
      refereeGivenName: 'Test',
    }
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: [...earlier.matches, european] })

    const html = await render()

    expect(headingsOf(html)).toContain('2 scheidsrechters-in-europa')
    expect(html).toContain('Oostenrijk, ')
    expect(html).not.toContain('scheidsrechters/europa')
  })

  it('has the theme as its only h1, then the three cards as h2, in the order of a phone, and no groups', async () => {
    const html = await render()

    expect(headingsOf(html)).toEqual(['1 ', '2 toeschouwers', '2 scheidsrechters-in-nederland', '2 formaties'])
    expect(html).toContain('<h1 class="hf-heading-1">Rondom</h1>')
    expect(html).not.toContain('hf-card-group')
    expect(html).not.toContain('Op deze pagina')
    expect(html).not.toContain('Op deze dag')
  })

  it('has two columns of the same width, each a section with a name', async () => {
    const html = await render()
    const sections = sectionsOf(html)

    expect(sections.map(([, label]) => label)).toEqual(['De toeschouwers', 'De scheidsrechters en de formaties'])
    expect(html.indexOf('id="toeschouwers"')).toBeLessThan(sections[1]!.index)
    expect(html.indexOf('id="scheidsrechters-in-nederland"')).toBeGreaterThan(sections[1]!.index)
    expect(html.indexOf('aria-label="Kerngetallen"')).toBeLessThan(sections[0]!.index)
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-equal)')
  })

  it('has the crowds and the number of referees as its key figures', async () => {
    expect(keyFiguresOf(await render())).toEqual([
      '2 scheidsrechters, in alle competities',
      '22.500 toeschouwers, gemiddeld thuis in alle competities',
      '25.000 het meest thuis, tegen Voorbeeld United, in alle competities',
    ])
  })

  it('has the key figures and every card follow the choice of competition', async () => {
    const html = await render({ competitie: 'eredivisie' })

    expect(keyFiguresOf(html)).toEqual([
      '2 scheidsrechters, in de Eredivisie',
      '20.000 toeschouwers, gemiddeld thuis in de Eredivisie',
      '20.000 het meest thuis, tegen Vorig Seizoen FC, in de Eredivisie',
    ])
    expect(cardOf(html, 'toeschouwers')).not.toContain('Voorbeeld United')
    expect(cardOf(html, 'formaties')).toContain('4-3-3')

    const cup = await render({ competitie: 'beker' })

    expect(keyFiguresOf(cup)).toContain('1 scheidsrechter, in de Beker')
    // No formation in the cup, so the card is left out, and the name of its column with it.
    expect(headingsOf(cup)).toEqual(['1 ', '2 toeschouwers', '2 scheidsrechters-in-nederland'])
    expect(sectionsOf(cup).map(([, label]) => label)).toEqual(['De toeschouwers', 'De scheidsrechters'])
  })

  it('has Stadions in the second column with every stadium of the season, and sorts', async () => {
    const away = (number: number, season: string) => ({
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 1,
      name: `Stadion ${number}`,
      penaltiesAgainst: null,
      penaltiesFor: null,
      place: `Plaats ${number}`,
      season,
      stadiumId: number,
    })

    vi.mocked(getAwayStadiumMatches).mockResolvedValue([
      away(1, '2025/26'),
      away(2, '2025/26'),
      away(2, '2025/26'),
      away(3, '2024/25'),
    ])

    const html = await render()
    const card = cardOf(html, 'stadions')

    expect(headingsOf(html)).toContain('2 stadions')
    expect(sectionsOf(html).map(([, label]) => label)).toEqual([
      'De toeschouwers',
      'De scheidsrechters, de stadions en de formaties',
    ])
    expect(card).toContain('Stadion 1, Plaats 1')
    expect(card).toContain('Stadion 2, Plaats 2')
    expect(card).not.toContain('Stadion 3,')
    expect(card).toContain('hf-data-table-sortable')
    expect(card).not.toContain('Alle ')
  })

  it('names the second column after the formations when there is no referee', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...earlier,
      matches: themeMatches.map((match) => ({ ...match, referee: null, refereeFamilyName: null })),
    })

    const html = await render()

    expect(headingsOf(html)).toEqual(['1 ', '2 toeschouwers', '2 formaties'])
    expect(sectionsOf(html).map(([, label]) => label)).toEqual(['De toeschouwers', 'De formaties'])
  })

  it('keeps its cards for a choice without any data in a season that has some', async () => {
    // The cup has no number of visitors, no referee and no formation; the league has them.
    vi.mocked(getMatchData).mockResolvedValue({
      ...earlier,
      matches: themeMatches.map((match) =>
        match.competition === 'KNVB Beker'
          ? { ...match, attendance: null, referee: null, refereeFamilyName: null }
          : match,
      ),
    })

    const html = await render({ competitie: 'beker' })

    expect(headingsOf(html)).toEqual(['1 ', '2 toeschouwers'])
    expect(cardOf(html, 'toeschouwers')).toContain('Van 2025/26 hebben we geen toeschouwersaantallen.')
    expect(html).not.toContain('hebben we geen toeschouwers, scheidsrechters of formaties')
    expect(keyFiguresOf(html)).toEqual([])
  })

  it('has Toeschouwers with its table behind "Per thuiswedstrijd", and the white and soft cards', async () => {
    const html = await render()

    expect(cardOf(html, 'toeschouwers')).toContain('Per thuiswedstrijd')
    expect(html).toContain('<section class="hf-card hf-card-shareable" aria-labelledby="toeschouwers">')
    expect(html).toContain('<section class="hf-card" aria-labelledby="scheidsrechters-in-nederland">')
    expect(html).toContain('<section class="hf-card hf-card-soft" aria-labelledby="formaties">')
  })

  it('leaves out a key figure it has no data for', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...earlier,
      matches: themeMatches.map((match) => ({ ...match, attendance: null })),
    })

    expect(keyFiguresOf(await render())).toEqual(['2 scheidsrechters, in alle competities'])
  })

  it('has no second column without a referee and without a formation', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...earlier,
      matches: themeMatches.map((match) => ({ ...match, referee: null, refereeFamilyName: null })),
    })
    vi.mocked(getSeasonFormations).mockResolvedValue([])

    const html = await render()

    expect(sectionsOf(html).map(([, label]) => label)).toEqual(['De toeschouwers'])
    expect(headingsOf(html)).toEqual(['1 ', '2 toeschouwers'])
    expect(keyFiguresOf(html)).toHaveLength(2)
  })

  it.each([
    ['a number of visitors', { attendance: 1000 }],
    ['a match without an audience', { attendance: 0 }],
    ['a referee', { referee: 'Jan Voorbeeld' }],
  ])('has cards when the season has no more than %s', async (_, known) => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...earlier,
      matches: bareMatches.map((match, index) => (index === 0 ? { ...match, ...known } : match)),
    })
    vi.mocked(getSeasonFormations).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('id="toeschouwers"')
    expect(html).not.toContain('hebben we geen toeschouwers, scheidsrechters of formaties')
  })

  it('has cards when the season has no more than a formation', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: bareMatches })

    expect(await render()).toContain('id="formaties"')
  })

  it('says what it misses of a season without any data, with the way to all seasons', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: bareMatches, season: '1992/93' })
    vi.mocked(getSeasonFormations).mockResolvedValue([])

    const html = await render({ competitie: 'beker' }, '1992-93')

    expect(headingsOf(html)).toEqual(['1 '])
    expect(html).toContain('Van 1992/93 hebben we geen toeschouwers, scheidsrechters of formaties.')
    expect(html).toContain('href="/wedstrijden/rondom/alle?competitie=beker"')
    expect(html).toContain('Rondom van alle seizoenen')
    expect(html).toContain('aria-label="Seizoen kiezen"')
    expect(html).toContain('aria-label="Welke wedstrijden"')
    expect(keyFiguresOf(html)).toEqual([])
  })

  it('says the same of a season that is over without a played match', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: [] })
    vi.mocked(getSeasonFormations).mockResolvedValue([])

    expect(await render()).toContain('Van 2025/26 hebben we geen toeschouwers, scheidsrechters of formaties.')
  })

  it('shows the page without Formaties when the formations cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getSeasonFormations).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(headingsOf(html)).toEqual(['1 ', '2 toeschouwers', '2 scheidsrechters-in-nederland'])
    expect(error).toHaveBeenCalledWith('Could not read the formations for /wedstrijden/rondom: down')
  })

  it('has the choices beside the heading: the season, with "Alle seizoenen" first, and the switch', async () => {
    const html = await render()

    expect(html).toMatch(
      /<h1 class="hf-heading-1">Rondom<\/h1><\/div><div class="hf-page-toolbar"[^>]*><form [^>]*aria-label="Seizoen kiezen"/,
    )
    expect(html).toContain('action="/wedstrijden/rondom/kies"')
    expect(html).toMatch(/<option value="alle">Alle seizoenen<\/option><option value="2026-27">/)
    expect(html).toContain('href="/wedstrijden/rondom/2025-26?competitie=beker"')
  })

  it.each(['2025-27', '2025/26', 'seizoen', '2025-26x', '2010-11', '2027-28'])(
    'is "niet gevonden" for %s, without asking for data',
    async (seizoen) => {
      expect(await digestOf(page(seizoen))).toContain('404')
      expect(getMatchData).not.toHaveBeenCalled()
    },
  )

  it.each([{ competitie: 'onzin' }, { competitie: ['beker', 'beker'] }])(
    'is "niet gevonden" for the choice %o',
    async (searchParams) => {
      expect(await digestOf(page('2025-26', searchParams))).toContain('404')
    },
  )

  it('sends the current season to /wedstrijden/rondom, which is its address', async () => {
    const digest = await digestOf(page('2026-27'))

    expect(digest).toContain('NEXT_REDIRECT')
    expect(digest).toContain('/wedstrijden/rondom;')
  })

  it('shows the error page, in the HTML, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/rondom/2025-26"')
    expect(error).toHaveBeenCalledOnce()
  })

  it('names the theme and the season in the title, and has the address of the season as the canonical one', async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ seizoen: '2025-26' }) })

    expect(metadata.title).toBe('Rondom 2025/26')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/rondom/2025-26')
    expect(metadata.description).toContain('in 2025/26')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })
})

describe('the bar "Op deze pagina:" of another season', () => {
  it('follows the cards of the season', async () => {
    const bar = await Shortcuts({ params: Promise.resolve({ seizoen: '2025-26' }), searchParams: Promise.resolve({}) })

    expect(expectShortcuts(bar, await render())).toBe(3)
  })

  it('counts the cards of the chosen competition', async () => {
    const bar = await Shortcuts({
      params: Promise.resolve({ seizoen: '2025-26' }),
      searchParams: Promise.resolve({ competitie: 'beker' }),
    })

    expect(expectShortcuts(bar, await render({ competitie: 'beker' }))).toBe(2)
  })

  it('has the bar with five cards, and not for a competition with fewer', async () => {
    const european = {
      ...earlier.matches[0]!,
      competition: 'UEFA Cup' as const,
      referee: 'Test Fluiter',
      refereeCountry: 'AT',
      refereeFamilyName: 'Fluiter',
      refereeGivenName: 'Test',
    }
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: [...earlier.matches, european] })
    vi.mocked(getAwayStadiumMatches).mockResolvedValue([
      { ...earlier.matches[0]!, competition: 'Eredivisie', name: 'Teststadion', place: 'Testdorp', stadiumId: 1 },
    ] as never)
    const bar = (searchParams: Record<string, string>) =>
      Shortcuts({ params: Promise.resolve({ seizoen: '2025-26' }), searchParams: Promise.resolve(searchParams) })

    expect(expectShortcuts(await bar({}), await render())).toBe(5)
    expect(expectShortcuts(await bar({ competitie: 'eredivisie' }), await render({ competitie: 'eredivisie' }))).toBe(4)
  })
})
