import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchData, getMatchSeasons, getPersonTraits } from '#src/matches'
import { getSeasonPlayerStats } from '#src/season-player-stats'
import { matchData } from '#src/test-matches'
import { withoutIcons } from '#src/without-icons'

import CurrentPlayerGoalsPage, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPersonTraits: vi.fn(),
}))
vi.mock('#src/season-player-stats', () => ({ getSeasonPlayerStats: vi.fn() }))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

// The season before its first match: only a programme.
const programme: PublicMatch[] = [
  { ...matchData.matches[0]!, goalsAgainst: null, goalsFor: null, matchDate: '2026-10-31', status: 'scheduled' },
]

const played = matchData.matches.find((item) => item.status === 'played')!

const goal = (player: string, options: Partial<PublicMatch['goals'][number]> = {}) => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: null,
  personFamilyNamePrefix: null,
  personGivenName: null,
  personId: null,
  personSlug: null,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

/** One played match with these goals, so every scorer is known. */
const withGoals = (goals: PublicMatch['goals']): PublicMatch[] => [
  {
    ...played,
    goals,
    goalsAgainst: goals.filter((item) => !item.ours).length,
    goalsFor: goals.filter((item) => item.ours).length,
  },
]

const render = async (searchParams: Record<string, string> = {}) =>
  withoutIcons(renderToStaticMarkup(await CurrentPlayerGoalsPage({ searchParams: Promise.resolve(searchParams) })))

/** The key figures as a screen reader reads them: the number, its name and the note. */
const figuresOf = (html: string) =>
  [...html.matchAll(/<li class="hf-card hf-key-figure"[^>]*>(.*?)<\/li>/gs)].map(([, item]) =>
    item!
      .replaceAll(/<[^>]*>/g, ' ')
      .replaceAll(/\s+/g, ' ')
      .replaceAll(' ,', ',')
      .trim(),
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue({ ...matchData, season: '2026/27' })
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getPersonTraits).mockResolvedValue(new Map())
  vi.mocked(getSeasonPlayerStats).mockReset()
  vi.mocked(getSeasonPlayerStats).mockResolvedValue([])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/doelpunten', () => {
  it('has the heading as the only h1, then a card of level 2 for the scorers and one for the lines, and no bar of links', async () => {
    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Doelpunten</h1>'])
    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'doelpuntenmakers',
      'doelpunten-per-linie',
    ])
    expect(html).not.toContain('Op deze pagina')
    expect(html).not.toContain('hf-heading-alias')
    expect(html).not.toContain('doelpunten-per-land')
    expect(getMatchData).toHaveBeenCalledExactlyOnceWith('2026/27')
  })

  it('has the choices beside the heading, with the season chosen and Alle seizoenen first', async () => {
    const html = await render()
    const options = [...html.matchAll(/<option value="([^"]+)"( selected="")?>/g)].map(([, value]) => value)

    expect(html).toContain('aria-label="Seizoen kiezen"')
    expect(options).toEqual(['alle', '2026-27', '2025-26', '2024-25'])
    expect(html).toMatch(/<option value="2026-27" selected="">/)
    expect(html).toMatch(/<form [^>]*action="\/spelers\/doelpunten\/kies"/)
    expect(html).toContain('aria-label="Welke wedstrijden"')
  })

  it('puts the key figures after the choices and before the cards, in the order of a phone', async () => {
    const html = await render()

    expect(html.indexOf('Seizoen kiezen')).toBeLessThan(html.indexOf('aria-label="Kerngetallen"'))
    expect(html.indexOf('aria-label="Kerngetallen"')).toBeLessThan(html.indexOf('id="doelpuntenmakers"'))
    expect(html.indexOf('id="doelpuntenmakers"')).toBeLessThan(html.indexOf('id="doelpunten-per-linie"'))
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-side)')
    expect(html.slice(html.indexOf('style="grid-area:main"'), html.indexOf('style="grid-area:side"'))).toContain(
      'aria-labelledby="doelpuntenmakers"',
    )
  })

  it('has four key figures: the goals of the players, the people who scored, the penalties and the own goals for and against us', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([
        goal('Speler A'),
        goal('Speler A', { penalty: true }),
        goal('Speler B'),
        // The opponent scored in his own goal, and one of ours did.
        goal('Tegenstander', { ownGoal: true }),
        goal('Speler C', { ours: false, ownGoal: true }),
      ]),
    })

    expect(figuresOf(await render())).toEqual([
      '3 doelpunten van spelers, in alle competities',
      '2 spelers scoorden, in alle competities',
      '1 strafschop benut, in alle competities',
      '2 eigen doelpunten, 1 voor ons, 1 tegen ons',
    ])
  })

  it('follows the choice of competition in the key figures and the cards', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [
        ...withGoals([goal('Speler A'), goal('Speler A')]),
        ...withGoals([goal('Speler B')]).map((item) => ({ ...item, competition: 'KNVB Beker' as const })),
      ],
    })

    const all = await render()
    const league = await render({ competitie: 'eredivisie' })

    expect(figuresOf(all)[0]).toBe('3 doelpunten van spelers, in alle competities')
    expect(figuresOf(league)[0]).toBe('2 doelpunten van spelers, in de Eredivisie')
    expect(league).toContain('<p>1 speler heeft gescoord</p>')
    expect(all).toContain('<p>2 spelers hebben gescoord</p>')
  })

  it('says from how many matches the numbers come when we know the scorers of some, and says nothing when we know them all', async () => {
    // The made-up season has four played matches, two of them with their scorers.
    expect(await render()).toContain('Op basis van 2 van de 4 wedstrijden.')

    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: withGoals([goal('Speler A')]) })

    expect(await render()).not.toContain('Op basis van')
  })

  it('has the key figures and the sentence on the card for a season with matches and no goals', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([]).map((item) => ({ ...item, goalsAgainst: 0, goalsFor: 0 })),
    })

    const html = await render()

    expect(figuresOf(html)[0]).toBe('0 doelpunten van spelers, in alle competities')
    expect(html).toContain('We hebben nog geen doelpuntenmakers van dit seizoen. Kijk straks nog eens.')
    expect(html).not.toContain('Op basis van')
  })

  it('has the heading, the choices, the sentence and the ways on before the first match of the season', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: programme, season: '2026/27' })

    const html = await render({ competitie: 'beker' })

    expect(html).toContain('<h1 class="hf-heading-1">Doelpunten</h1>')
    expect(html).toContain('aria-label="Seizoen kiezen"')
    expect(html).toContain('Van 2026/27 is nog geen wedstrijd gespeeld.')
    expect(html).not.toContain('<h2')
    expect(html).not.toContain('Kerngetallen')
    expect(html).toContain('href="/spelers/doelpunten/2025-26?competitie=beker"')
    expect(html).toContain('href="/spelers/doelpunten/alle?competitie=beker"')
    expect(html).toContain('Doelpunten van alle seizoenen')
  })

  it('names the theme and the current season in the title, with its own address as the canonical one', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Doelpunten 2026/27')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/doelpunten')
    expect(metadata.description).toContain('doelpuntenmakers')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })

  it('is the page "niet gevonden" for a choice of competition that is not known', async () => {
    await expect(render({ competitie: 'onzin' })).rejects.toMatchObject({ digest: expect.stringContaining('404') })
  })

  it('shows the error page in the HTML, and logs the reason, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/spelers/doelpunten"')
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('Could not read the matches and the table for /spelers/doelpunten'),
    )
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })
})
