import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { loadPlayerPage, type PlayerPage } from '#src/player-page'
import { loadPlayerSeasonFacts, type PlayerSeasonFacts } from '#src/player-seasons'
import { getReportAddresses } from '#src/report-data'
import { withoutIcons } from '#src/without-icons'

import { leftOutNote, playerGoalsMetadata, PlayerGoalsPageView, unknownScorersNote } from './player-goals-page'

vi.mock('#src/player-page', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadPlayerPage: vi.fn(),
}))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditedMatches: vi.fn(async () => false),
}))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSourcePages: vi.fn(async () => []),
  getSquadSourcePages: vi.fn(async () => []),
}))
vi.mock('#src/player-seasons', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadPlayerSeasonFacts: vi.fn(),
}))
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn(), getReportSeasons: vi.fn(async () => ['2003/04']) }))

const player: PlayerPage = {
  age: 52,
  birthPlace: 'Emmen',
  birthYear: '1974',
  bornLongAgo: false,
  country: 'NL',
  deathYear: undefined,
  edited: false,
  line: 'aanvaller',
  name: 'Jan de Vries',
  nameParts: { givenName: 'Jan', surname: 'de Vries' },
  personId: 7,
  readAt: new Date('2026-11-10T12:05:00Z'),
  seasons: ['2002/03', '2003/04'],
  slug: 'jan-de-vries',
  wikipedia: { language: 'nl', title: 'Jan de Vries (voetballer)' },
}

const matchOf = (id: number, competition: 'Eredivisie' | 'KNVB Beker') => ({
  competition,
  goalsAgainst: 0,
  goalsFor: 2,
  home: true,
  id,
  matchDate: `2003-10-${10 + id}`,
  neutral: false,
  opponent: `Testclub ${id}`,
  round: `Speelronde ${id}`,
  season: '2003/04',
})

const facts: PlayerSeasonFacts = {
  appearances: [],
  assists: [],
  goals: [
    { competition: 'Eredivisie', match: matchOf(1, 'Eredivisie'), minute: 12, season: '2003/04', stoppage: null },
    {
      competition: 'KNVB Beker',
      match: matchOf(2, 'KNVB Beker'),
      minute: null,
      penalty: true,
      season: '2003/04',
      stoppage: null,
    },
  ],
  matchCounts: [
    { lineups: 0, played: 34, reported: 0, season: '2003/04' },
    { gapCompetitions: ['Eredivisie'], lineups: 0, played: 34, reported: 0, season: '2002/03', unknownScorers: 3 },
  ],
  minutes: [],
  players: [
    { season: '2003/04', shirtNumber: 9 },
    { season: '2002/03', shirtNumber: 9 },
  ],
  tables: [],
}

const render = async (searchParams: Record<string, string> = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      await PlayerGoalsPageView({ searchParams: Promise.resolve(searchParams), slug: 'jan-de-vries' }),
    ),
  )

const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })
  vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(facts)
  vi.mocked(getReportAddresses).mockResolvedValue(new Map([['Eredivisie|Speelronde 1', '/wedstrijden/2003-04/x']]))
  vi.stubEnv('SITE_ENV', 'production')
})

afterEach(() => {
  vi.mocked(loadPlayerPage).mockReset()
  vi.unstubAllEnvs()
})

describe('the page of the goals of a player', () => {
  it('shows a card per season, the matches with their minutes, and what we do not know', async () => {
    const html = await render()

    expect(html).toContain('Doelpunten van ')
    expect(html).toContain('Doelpunten 2')
    expect(html.indexOf('2003/04</h2>')).toBeLessThan(html.indexOf('2002/03</h2>'))
    expect(html).toContain('2 doelpunten')
    expect(html).toContain('niet bekend')
    // 2002/03 has no goal of his and misses a maker: "niet bekend" and the sentence.
    expect(html.slice(html.indexOf('2002/03</h2>'))).toContain(unknownScorersNote)
    expect(html).toContain('minuut 12')
    // Only the first word is bound to the ball, so the rest of the line can wrap.
    expect(html).toContain('minuut</span> onbekend strafschop')
    expect(html).toContain('href="/wedstrijden/2003-04/x"')
    expect(html).toContain('Testclub 2')
    expect(html).toContain(leftOutNote)
    expect(html).toContain('KNVB Beker')
  })

  it('says under the matches of a season that a maker is missing, and not for a complete one', async () => {
    /** The card of 2003/04, with two goals of his: it ends where that of 2002/03 starts. */
    const cardOf2003 = (html: string) => html.slice(html.indexOf('2003/04</h2>'), html.indexOf('2002/03</h2>'))

    expect(cardOf2003(await render())).toContain('Testclub 1')
    expect(cardOf2003(await render())).not.toContain(unknownScorersNote)

    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue({
      ...facts,
      matchCounts: facts.matchCounts.map((counts) => ({
        ...counts,
        gapCompetitions: ['Eredivisie'],
        unknownScorers: 1,
      })),
    })
    const card = cardOf2003(await render())

    expect(card.indexOf(unknownScorersNote)).toBeGreaterThan(card.indexOf('Testclub 1'))
  })

  it('follows the choice of competition, and counts an unknown choice as everything', async () => {
    const cup = await render({ competitie: 'beker' })

    expect(cup).toContain('1 doelpunt<')
    expect(cup).not.toContain('Testclub 1')
    expect(cup).not.toContain('2002/03</h2>')
    expect(await render({ competitie: 'onzin' })).toContain('2 doelpunten')
  })

  it('is not found for a player without a goal, and an old address leads to the new one', async () => {
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue({ ...facts, goals: [] })
    expect(await digestOf(render())).toContain('404')

    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'moved', slug: 'jan-de-vries-1974' })
    const moved = await digestOf(render({ competitie: 'beker' }))

    expect(moved).toContain('/spelers/jan-de-vries-1974/doelpunten?competitie=beker')
    expect(moved).toContain('308')
  })

  it('shows the error page when the goals cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(loadPlayerSeasonFacts).mockRejectedValue(new Error('connect ECONNREFUSED'))

    expect(await render()).not.toContain('Doelpunten van')
  })

  it('has its own title, description and canonical address without the choice', async () => {
    expect(await playerGoalsMetadata('jan-de-vries')).toMatchObject({
      alternates: { canonical: 'https://sc.heerenveen.org/spelers/jan-de-vries/doelpunten' },
      description: 'De doelpunten van Jan de Vries voor sc Heerenveen, per seizoen en per wedstrijd.',
      title: expect.stringContaining('Doelpunten van Jan de Vries – Spelers'),
    })
  })
})
