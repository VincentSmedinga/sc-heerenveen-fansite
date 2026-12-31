import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getSourcePages } from '#src/opponents'
import { loadPlayerPage, type PlayerPage } from '#src/player-page'
import { loadPlayerSeasonFacts, type PlayerSeasonFacts } from '#src/player-seasons'
import { getRecordAddresses } from '#src/record-data'
import { withoutIcons } from '#src/without-icons'

import { leftOutNote, playerGoalsMetadata, PlayerGoalsPageView, unknownScorersNote } from './player-goals-page'
import { playerListMetadata, PlayerListPageView, unknownAssistsNote, unknownCardsNote } from './player-list-page'

vi.mock('#src/player-page', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadPlayerPage: vi.fn(),
}))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditedMatches: vi.fn(async () => false),
  getMatchSeasons: vi.fn(async () => ['2003/04', '2002/03']),
  // Matches of the seasons of the player, for the credit.
  getMatchSources: vi.fn(async () => [
    { dataSource: 'oude-fansite', editorEntered: false, previousSources: null, season: '2002/03' },
    { dataSource: 'oude-fansite', editorEntered: false, previousSources: null, season: '2003/04' },
  ]),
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
vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn(), getRecordSeasons: vi.fn(async () => ['2003/04']) }))

const player: PlayerPage = {
  age: 52,
  birthPlace: 'Emmen',
  birthYear: '1974',
  bornLongAgo: false,
  country: 'NL',
  deathYear: undefined,
  edited: false,
  inSquadNow: true,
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
    { played: 34, recorded: 0, season: '2003/04' },
    { gapCompetitions: ['Eredivisie'], played: 34, recorded: 0, season: '2002/03', unknownScorers: 3 },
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
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map([['Eredivisie|Speelronde 1', '/wedstrijden/2003-04/x']]))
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
    expect(html.indexOf('2003/04</a></h2>')).toBeLessThan(html.indexOf('2002/03</a></h2>'))
    expect(html).toContain('2 doelpunten')
    expect(html).toContain('niet bekend')
    // 2002/03 has no goal of his and misses a maker: "niet bekend" and the sentence.
    expect(html.slice(html.indexOf('2002/03</a></h2>'))).toContain(unknownScorersNote)
    expect(html).toContain('minuut 12')
    // Only the first word is bound to the ball, so the rest of the line can wrap.
    expect(html).toContain('minuut</span> onbekend strafschop')
    expect(html).toContain('href="/wedstrijden/2003-04/x"')
    expect(html).toContain('Testclub 2')
    expect(html).toContain(leftOutNote)
    expect(html).toContain('KNVB Beker')
  })

  it.each([
    [{}, '/spelers/jan-de-vries#per-seizoen'],
    [{ competitie: 'beker' }, '/spelers/jan-de-vries?competitie=beker#per-seizoen'],
  ])('links back above the list to the card Per seizoen, with the choice %o', async (searchParams, address) => {
    expect(await render(searchParams)).toContain(`href="${address}"`)
  })

  it('links the season heading to Doelpunten of that season, with the choice (#2649)', async () => {
    const html = await render({ competitie: 'eredivisie' })

    expect(html).toContain('href="/spelers/doelpunten/2003-04?competitie=eredivisie"')
  })

  it('says under the matches of a season that a maker is missing, and not for a complete one', async () => {
    /** The card of 2003/04, with two goals of his: it ends where that of 2002/03 starts. */
    const cardOf2003 = (html: string) => html.slice(html.indexOf('2003/04</a></h2>'), html.indexOf('2002/03</a></h2>'))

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
    expect(cup).not.toContain('2002/03</a></h2>')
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

describe('the other lists of a player (#2526)', () => {
  const keeper: PlayerPage = { ...player, line: 'doelman' }
  const match = matchOf(1, 'Eredivisie')
  const withLists: PlayerSeasonFacts = {
    ...facts,
    appearances: [
      {
        cameOn: false,
        cards: [{ kind: 'geel-rood', minute: 80, stoppage: null }],
        goalsAgainst: 0,
        match,
        red: false,
        season: '2003/04',
        starter: true,
        substituted: false,
        yellow: true,
      },
    ],
    assists: [{ competition: 'Eredivisie', match, matchId: 1, minute: 33, season: '2003/04', stoppage: null }],
  }

  beforeEach(() => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: keeper })
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(withLists)
  })

  const renderList = async (kind: 'assists' | 'cards' | 'cleanSheets') =>
    renderToStaticMarkup(await PlayerListPageView({ kind, searchParams: Promise.resolve({}), slug: 'jan-de-vries' }))

  it.each([
    ['assists', 'doelpunten', 'Doelpunten van'],
    ['cards', 'speeltijd', 'Speeltijd van'],
    ['cleanSheets', 'speeltijd', 'Speeltijd van'],
  ] as const)('links the season heading of the list of %s to %s (#2649)', async (kind, page, prefix) => {
    const html = withoutIcons(await renderList(kind))

    expect(html).toContain(
      `<a href="/spelers/${page}/2003-04"><span class="hf-visually-hidden">${prefix} </span>2003/04</a>`,
    )
  })

  it('shows an assist of which we do not know the goal as "Assist", without a minute (#2840)', async () => {
    const unplaced = {
      competition: 'Eredivisie' as const,
      match,
      matchId: 1,
      minute: null,
      season: '2003/04',
      stoppage: null,
      unplaced: true as const,
    }

    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue({ ...withLists, assists: [unplaced, unplaced] })

    const html = await renderList('assists')

    expect(withoutIcons(html)).toContain('Assists 2')
    expect(html.match(/> Assist</gu)).toHaveLength(2)
    expect(html).not.toContain('aria-label="Assist"')
    expect(html).not.toContain('minuut')
  })

  it('has the four lists in the switch, each with its count', async () => {
    const html = withoutIcons(await renderList('assists'))

    expect(html).toContain('Doelpunten 2')
    expect(html).toContain('Assists 1')
    // The one line of a yellow and a red card counts for two.
    expect(html).toContain('Kaarten 2')
    expect(html).toContain('De nul 1')
    expect(html).toContain('href="/spelers/jan-de-vries/de-nul"')
    expect(html).not.toContain(leftOutNote)
  })

  it('shows the assist, the card and the clean sheet with their names and sentences', async () => {
    const assists = await renderList('assists')
    const cards = await renderList('cards')
    const sheets = await renderList('cleanSheets')

    expect(assists).toContain('Assists van ')
    expect(assists).toContain('aria-label="Assist"')
    expect(assists).toContain('minuut 33')
    expect(assists).toContain(unknownAssistsNote)
    expect(cards).toContain('Kaarten van ')
    expect(cards).toContain('aria-label="Gele en rode kaart"')
    expect(cards).toContain('2 kaarten<')
    // The season without a record has no card of his, and says what we miss.
    expect(cards).toContain(unknownCardsNote)
    expect(sheets).toContain('Keer de nul van ')
    expect(sheets).toContain('1 keer<')
    expect(sheets).not.toContain('minuut')
  })

  it.each([
    ['2010/11', 'https://nl.wikipedia.org/wiki/Sc_Heerenveen_in_het_seizoen_2010/11_(mannen)'],
    ['2009/10', 'https://en.wikipedia.org/wiki/2009%E2%80%9310_SC_Heerenveen_season'],
  ])(
    'shows the cards of the season page of %s, without a link to a match and with that page credited (#2729, #2731)',
    async (season, address) => {
      vi.mocked(loadPlayerSeasonFacts).mockResolvedValue({
        ...facts,
        matchCounts: [{ played: 34, recorded: 0, season }],
        players: [{ season, shirtNumber: 9 }],
        unrecordedCards: [{ kind: 'geel', match: { ...matchOf(3, 'Eredivisie'), season }, minute: 25, stoppage: null }],
      })

      const raw = await renderList('cards')
      const html = withoutIcons(raw)

      expect(raw).toContain('aria-label="Gele kaart"')
      expect(html).toContain('1 kaart<')
      expect(html).toContain(unknownCardsNote)
      expect(html).toContain('Testclub 3')
      expect(html).not.toContain('href="/wedstrijden/')
      expect(html).toContain(`href="${address}"`)
      expect(html).toContain('CC BY-SA')
    },
  )

  it('keeps the name and the reading time of a card page that is listed with the seasons', async () => {
    const season = '2009/10'

    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: { ...keeper, seasons: [season] } })
    vi.mocked(getSourcePages).mockResolvedValueOnce([
      {
        kind: 'matches',
        language: 'en',
        readAt: new Date('2026-11-20T09:00:00Z'),
        season,
        title: '2009–10 SC Heerenveen season',
      },
    ])
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue({
      ...facts,
      matchCounts: [{ played: 34, recorded: 0, season }],
      players: [{ season, shirtNumber: 9 }],
      unrecordedCards: [{ kind: 'geel', match: { ...matchOf(3, 'Eredivisie'), season }, minute: 25, stoppage: null }],
    })

    const html = withoutIcons(await renderList('cards'))

    expect(html).toContain('>sc Heerenveen in het seizoen 2009/10 (Engelse Wikipedia)</a>')
    expect(html).toContain('dateTime="2026-11-20T09:00:00.000Z"')
    expect(html.match(/2009%E2%80%9310_SC_Heerenveen_season/g)).toHaveLength(1)
  })

  it('has no clean sheets for a forward, and no page without a case', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })
    expect(await digestOf(renderList('cleanSheets'))).toContain('404')
    expect(withoutIcons(await renderList('cards'))).not.toContain('De nul')

    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(facts)
    expect(await digestOf(renderList('assists'))).toContain('404')
  })

  it('has its own title and canonical address', async () => {
    expect(await playerListMetadata('cards', 'jan-de-vries')).toMatchObject({
      alternates: { canonical: 'https://sc.heerenveen.org/spelers/jan-de-vries/kaarten' },
      title: expect.stringContaining('Kaarten van Jan de Vries – Spelers'),
    })
  })
})

describe('the matches behind what a season has on a list page (#2754)', () => {
  const tableOf = (appearances: number) => ({
    ...facts,
    tables: [{ appearances, assists: 0, goals: 0, season: '2003/04' }],
  })

  it.each([
    [21, '2 doelpunten in 21 wedstrijden<'],
    // Both numbers may be the same.
    [2, '2 doelpunten in 2 wedstrijden<'],
    [1, '2 doelpunten in 1 wedstrijd<'],
    // A number that says nothing is left out.
    [0, '2 doelpunten<'],
  ])('says the %i matches he played, as "Per seizoen" counts them', async (appearances, expected) => {
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(tableOf(appearances))

    const html = await render()

    expect(html).toContain(expected)
    // 2002/03 has nothing known, and stays "niet bekend".
    expect(html).toContain('>niet bekend<')
  })

  it('says it on the other lists too', async () => {
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(tableOf(21))

    const html = withoutIcons(
      renderToStaticMarkup(
        await PlayerListPageView({ kind: 'goals', searchParams: Promise.resolve({}), slug: 'jan-de-vries' }),
      ),
    )

    expect(html).toContain('2 doelpunten in 21 wedstrijden<')
  })

  it('counts within the chosen competition, and says only what the season has where that is not known', async () => {
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(tableOf(21))

    // The table of Wikipedia does not split the matches by competition.
    expect(await render({ competitie: 'beker' })).toContain('1 doelpunt<')
  })
})

describe('the order of the seasons and matches (#2831)', () => {
  const orderOf = async (page: PlayerPage) => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page })

    return render()
  }

  it('has the newest season and match first for a player in the squad of now', async () => {
    const html = await orderOf(player)

    expect(html.indexOf('2003/04</a></h2>')).toBeLessThan(html.indexOf('2002/03</a></h2>'))
    expect(html.indexOf('Testclub 2')).toBeLessThan(html.indexOf('Testclub 1'))
    expect(html).toContain('aria-label="De doelpunten van Jan de Vries in 2003/04, de nieuwste eerst"')
  })

  it('has the oldest season and match first for a player who has left, whatever the competition', async () => {
    const left = { ...player, inSquadNow: false }
    const html = await orderOf(left)

    expect(html.indexOf('2002/03</a></h2>')).toBeLessThan(html.indexOf('2003/04</a></h2>'))
    expect(html.indexOf('Testclub 1')).toBeLessThan(html.indexOf('Testclub 2'))
    expect(html).toContain('aria-label="De doelpunten van Jan de Vries in 2003/04, de oudste eerst"')

    const league = await render({ competitie: 'eredivisie' })

    expect(league.indexOf('2002/03</a></h2>')).toBeLessThan(league.indexOf('2003/04</a></h2>'))
  })
})
