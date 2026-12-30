import type { PublicStandingsRow } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { PlaceInRound } from '#src/matches'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/verloop/[seizoen]/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getMatchData, getMatchSeasons, getPlacePerRound } from '#src/matches'
import { getRecordAddresses } from '#src/record-data'
import { matchData } from '#src/test-matches'
import { earlierResults } from '#src/test-results'
import { withoutIcons } from '#src/without-icons'

import OtherSeasonThemePage, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPlacePerRound: vi.fn(),
}))

vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn() }))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

// Our row of the table counts all 34 matches of the league, of which the made-up season has the
// results of two.
const ours: PublicStandingsRow = {
  ...matchData.standings[0]!,
  club: 'sc Heerenveen',
  competition: 'Eredivisie',
  drawn: 9,
  lost: 11,
  played: 34,
  points: 51,
  pointsDeducted: 0,
  position: 8,
  won: 14,
}

const earlier = { ...matchData, matches: earlierResults, season: '2025/26', standings: [ours] }

const places: PlaceInRound[] = Array.from({ length: 34 }, (_, index) => ({
  points: index + 1,
  position: 8,
  round: index + 1,
}))

const page = (seizoen: string) => OtherSeasonThemePage({ params: Promise.resolve({ seizoen }) })

const render = async (seizoen = '2025-26') => withoutIcons(renderToStaticMarkup(await page(seizoen)))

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

/** The card of a heading: from its id to the end of its section. */
const cardOf = (html: string, id: string) => {
  const from = html.indexOf(`id="${id}"`)

  return html.slice(from, html.indexOf('</section>', from))
}

beforeEach(() => {
  vi.mocked(getRecordAddresses).mockReset()
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue(earlier)
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getPlacePerRound).mockReset()
  vi.mocked(getPlacePerRound).mockResolvedValue(places)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/verloop/2025-26', () => {
  it('has the theme as its only h1, then the four cards as h2, in the order of a phone', async () => {
    const html = await render()

    expect(headingsOf(html)).toEqual(['1 ', '2 vorm', '2 verloop-op-de-ranglijst', '2 reeksen', '2 uitschieters'])
    expect(html).toContain('<h1 class="hf-heading-1">Verloop</h1>')
    expect(html).not.toContain('hf-card-group')
    expect(html).not.toContain('Op deze pagina')
    expect(getPlacePerRound).toHaveBeenCalledExactlyOnceWith('2025/26')
  })

  it('has two cards in the wide column and two in the side column, each a section with a name', async () => {
    const html = await render()
    const sections = [...html.matchAll(/<section class="hf-page-section" style="[^"]+" aria-label="([^"]+)">/g)]

    expect(sections.map(([, label]) => label)).toEqual([
      'Het seizoen in de competitie',
      'De reeksen en de uitschieters van het seizoen',
    ])
    expect(html.indexOf('id="verloop-op-de-ranglijst"')).toBeLessThan(sections[1]!.index)
    expect(html.indexOf('id="reeksen"')).toBeGreaterThan(sections[1]!.index)
    expect(html.indexOf('aria-label="Kerngetallen"')).toBeLessThan(sections[0]!.index)
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-side)')
  })

  it('has Uitschieters under Reeksen, which says that it counts all matches', async () => {
    const card = cardOf(await render(), 'uitschieters')

    for (const name of ['Grootste zege', 'Grootste nederlaag', 'Meeste doelpunten']) {
      expect(card).toContain(name)
    }

    expect(card).toContain('Alle wedstrijden')
  })

  it('has the place, the points and the matches of the league as its key figures', async () => {
    expect(keyFiguresOf(await render())).toEqual([
      '8e plek in de Eredivisie, in de eindstand',
      '51 punten, in de Eredivisie',
      '34 wedstrijden in de Eredivisie, gespeeld in 2025/26',
    ])
  })

  it('has the season picker as its one choice, without "Alle seizoenen" and without a switch', async () => {
    const html = await render()
    const options = [...html.matchAll(/<option value="([^"]+)"( selected="")?>([^<]+)<\/option>/g)].map(
      ([, value, selected, label]) => [value, label, selected !== undefined],
    )

    expect(html).toMatch(
      /<h1 class="hf-heading-1">Verloop<\/h1><\/div><div class="hf-page-toolbar"[^>]*><form [^>]*aria-label="Seizoen kiezen"/,
    )
    expect(html).toContain('action="/wedstrijden/verloop/kies"')
    expect(options).toEqual([
      ['2026-27', '2026/27', false],
      ['2025-26', '2025/26', true],
      ['2024-25', '2024/25', false],
    ])
    expect(html).not.toContain('Welke wedstrijden')
    expect(html).not.toContain('name="competitie"')
  })

  it('says on the last line of each card what it counts', async () => {
    const html = await render()

    for (const id of ['vorm', 'verloop-op-de-ranglijst']) {
      expect(cardOf(html, id), id).toMatch(/<p class="hf-meta hf-text-remark">Alleen de Eredivisie<\/p>$/)
    }

    // The link to Records comes after what the card counts.
    expect(cardOf(html, 'reeksen')).toMatch(
      /<p class="hf-meta hf-text-remark">Alle wedstrijden van het seizoen<\/p><p><a /,
    )
  })

  it('counts every match in Reeksen, also the one of the cup', async () => {
    expect(cardOf(await render(), 'reeksen')).toContain('in de Eredivisie en de KNVB Beker in 2025/26')
  })

  it('has the cards of the wide column white and Reeksen soft', async () => {
    const html = await render()

    expect(html).toContain('<section class="hf-card hf-card-shareable" aria-labelledby="vorm">')
    expect(html).toContain('<section class="hf-card" aria-labelledby="verloop-op-de-ranglijst">')
    expect(html).not.toMatch(/hf-card-soft[^>]*aria-labelledby="verloop/)
    expect(html).toContain('<section class="hf-card hf-card-soft hf-card-shareable" aria-labelledby="reeksen">')
  })

  it('has no card Verloop op de ranglijst for a season without the results of all clubs', async () => {
    vi.mocked(getPlacePerRound).mockResolvedValue(undefined)

    const html = await render()

    expect(html).not.toContain('verloop-op-de-ranglijst')
    expect(html).toContain('id="vorm"')
  })

  it('logs and leaves that card out when the results can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getPlacePerRound).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).not.toContain('verloop-op-de-ranglijst')
    expect(html).toContain('id="vorm"')
    expect(error).toHaveBeenCalledWith('Could not read the league results for /wedstrijden/verloop: down')
  })

  it('credits Wikipedia', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...earlier,
      pages: [{ ...matchData.pages[0]!, readAt: new Date('2026-10-23T10:00:00Z') }],
    })

    expect(await render()).toContain('hf-sources-disclosure')
  })

  it('says that we have no results of a season without a played match', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...earlier, matches: [] })

    const html = await render()

    expect(headingsOf(html)).toEqual(['1 '])
    expect(html).toContain('Van 2025/26 hebben we geen uitslagen.')
    expect(html).toContain('aria-label="Seizoen kiezen"')
    expect(html).not.toContain('/wedstrijden/verloop/alle')
    expect(keyFiguresOf(html)).toEqual([])
  })

  it.each(['2025-27', '2025/26', 'seizoen', 'alle', '2010-11', '2027-28'])(
    'is "niet gevonden" for %s, without asking for data',
    async (seizoen) => {
      expect(await digestOf(page(seizoen))).toContain('404')
      expect(getMatchData).not.toHaveBeenCalled()
    },
  )

  it('sends the current season to /wedstrijden/verloop, which is its address', async () => {
    const digest = await digestOf(page('2026-27'))

    expect(digest).toContain('NEXT_REDIRECT')
    expect(digest).toContain('/wedstrijden/verloop;')
    expect(digest).not.toContain('308')
  })

  it('shows the error page, in the HTML, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/verloop/2025-26"')
    expect(error).toHaveBeenCalledOnce()
  })
})

describe('the title, description and canonical address of Verloop of a season', () => {
  const metadataOf = (seizoen: string) => generateMetadata({ params: Promise.resolve({ seizoen }) })

  it('names the theme and the season in the title, and has the address of the season as the canonical one', async () => {
    const metadata = await metadataOf('2025-26')

    expect(metadata.title).toBe('Verloop 2025/26')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/verloop/2025-26')
    expect(metadata.openGraph?.url).toBe('https://sc.heerenveen.org/wedstrijden/verloop/2025-26')
    expect(metadata.description).toBe(
      'Het verloop van het seizoen 2025/26: de plek, de punten, de reeksen en de uitschieters. Bron: de Nederlandse Wikipedia.',
    )
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })

  it('is noindex on the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('down'))

    expect(await metadataOf('2025-26')).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })
})

describe('the bar "Op deze pagina:" of another season', () => {
  it('follows the cards of the season', async () => {
    const bar = await Shortcuts({ params: Promise.resolve({ seizoen: '2025-26' }) })

    expect(expectShortcuts(bar, await render())).toBe(4)
  })
})

describe('the card Uitschieters of a season and the pages of the matches', () => {
  const href = '/wedstrijden/2025-26/een-wedstrijd'
  const linked = () => earlierResults.map((match) => [`${match.competition}|${match.round}`, href] as const)

  it('links every match that has a page, by its competition and round, of the season of the page', async () => {
    vi.mocked(getRecordAddresses).mockResolvedValue(new Map(linked()))
    const card = cardOf(await render(), 'uitschieters')

    expect(vi.mocked(getRecordAddresses)).toHaveBeenCalledWith('2025/26')
    expect(card.match(/<a class="hf-short-match-link"/g)).toHaveLength(
      card.match(/<span class="hf-short-match"/g)!.length,
    )
  })

  it('leaves a match without a page plain text', async () => {
    const card = cardOf(await render(), 'uitschieters')

    expect(card).toContain('hf-short-match')
    expect(card).not.toContain('hf-short-match-link')
  })

  it('is there without links when the pages can not be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getRecordAddresses).mockRejectedValue(new Error('no database'))
    const card = cardOf(await render(), 'uitschieters')

    expect(card).toContain('hf-short-match')
    expect(card).not.toContain('hf-short-match-link')
  })
})
