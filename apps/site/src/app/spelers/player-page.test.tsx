import type { Person } from '@fansite/db/schema'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchSources } from '#src/matches'
import { type AgainstMatch, loadAgainstMatches } from '#src/player-against'
import { loadPlayerPage, periodsOf, type PlayerPage, playerPageOf } from '#src/player-page'
import { loadPlayerPlaces } from '#src/player-places'
import { loadPlayerRatings, type PlayerRatings } from '#src/player-ratings'
import { loadPlayerSeasonFacts, loadPlayerSeasons, type PlayerSeason, playerSeasonsOf } from '#src/player-seasons'
import { getRecordAddresses } from '#src/record-data'
import { readStories } from '#src/stories-read'
import { dots, undots } from '#src/test-dots'
import { failedPartLine, oneRequest } from '#src/test-request'
import { withoutIcons } from '#src/without-icons'

import { playerMetadata, PlayerPageView, playerShortcuts } from './player-page'

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  cache: (await import('#src/test-request')).requestCache,
}))
vi.mock('#src/player-page', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadPlayerPage: vi.fn(),
}))

vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditedMatches: vi.fn(async () => false),
  getMatchSeasons: vi.fn(async () => ['2003/04']),
  // The season of 2003/04 has a match of the archive, which the credit then names.
  getMatchSources: vi.fn(async () => [
    { dataSource: 'oude-fansite', editorEntered: false, previousSources: null, season: '2003/04' },
    { dataSource: 'wikipedia', editorEntered: false, previousSources: null, season: '2007/08' },
  ]),
}))

// The pages of Wikipedia of two seasons of the player, and of one he has no part in.
vi.mock('#src/opponents', async (importOriginal) => {
  const readAt = new Date('2026-11-10T12:00:00Z')
  const seasons = ['2003/04', '2007/08', '2012/13']

  return {
    ...(await importOriginal<object>()),
    getSourcePages: vi.fn(async () =>
      seasons.map((season) => ({
        kind: 'standings',
        language: 'nl',
        readAt,
        season,
        title: `Eredivisie ${season}`,
      })),
    ),
    getSquadSourcePages: vi.fn(async () => seasons.map((season) => ({ readAt, season, title: `Selectie ${season}` }))),
  }
})

vi.mock('#src/player-against', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadAgainstMatches: vi.fn(),
}))

vi.mock('#src/player-seasons', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadPlayerSeasonFacts: vi.fn(),
  loadPlayerSeasons: vi.fn(),
}))

vi.mock('#src/player-ratings', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadPlayerRatings: vi.fn(),
}))

vi.mock('#src/player-places', () => ({ loadPlayerPlaces: vi.fn() }))
vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn() }))
vi.mock('#src/stories-read', () => ({ readStories: vi.fn() }))

// A made-up season of the player.
const madeUpSeason: PlayerSeason = {
  assists: 2,
  cleanSheetMatches: [],
  cleanSheets: undefined,
  conceded: undefined,
  goalMoments: [],
  goals: 5,
  goalsByCompetition: { Eredivisie: 5 },
  lineupMatches: [],
  matchesInSeason: 34,
  minutes: 2500,
  played: 30,
  playedHow: undefined,
  recordedMatches: 34,
  red: 0,
  season: '2003/04',
  shirtNumber: 9,
  source: 'lineups',
  started: 25,
  yellow: 3,
}

// The card per competitie needs two competitions.
const twoCompetitions: PlayerSeason = { ...madeUpSeason, goalsByCompetition: { Eredivisie: 4, 'KNVB Beker': 1 } }

// A made-up player of ours.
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
  seasons: ['2002/03', '2003/04', '2007/08'],
  slug: 'jan-de-vries',
  wikipedia: { language: 'nl', title: 'Jan de Vries (voetballer)' },
}

const render = async (page: Partial<PlayerPage> = {}, searchParams: Record<string, string> = {}) => {
  vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: { ...player, ...page } })

  return withoutIcons(
    renderToStaticMarkup(await PlayerPageView({ searchParams: Promise.resolve(searchParams), slug: 'jan-de-vries' })),
  )
}

/** The digest of the error that `notFound()` and `redirect()` throw, which Next.js answers. */
const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.mocked(loadAgainstMatches).mockResolvedValue([])
  vi.mocked(readStories).mockResolvedValue([])
  vi.mocked(loadPlayerRatings).mockResolvedValue(undefined)
  vi.mocked(loadPlayerSeasons).mockResolvedValue([madeUpSeason])
  vi.mocked(loadPlayerSeasonFacts).mockResolvedValue({
    appearances: [],
    assists: [],
    goals: [],
    matchCounts: [],
    minutes: [],
    players: [],
    tables: [],
  })
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
})

afterEach(() => {
  vi.useRealTimers()
  vi.mocked(loadPlayerPage).mockReset()
  vi.unstubAllEnvs()
})

/** Made-up facts of a player with a goal and a match in the cup and in the Eredivisie. */
const matchOf = (id: number, competition: 'Eredivisie' | 'KNVB Beker') => ({
  competition,
  goalsAgainst: 0,
  goalsFor: 1,
  home: true,
  id,
  matchDate: `2003-10-${10 + id}`,
  neutral: false,
  opponent: 'Testclub',
  round: String(id),
  season: '2003/04',
})
const cupFacts = {
  appearances: [matchOf(1, 'Eredivisie'), matchOf(2, 'KNVB Beker')].map((match) => ({
    cameOn: false,
    goalsAgainst: 0,
    match,
    red: false,
    season: '2003/04',
    starter: true,
    substituted: false,
    yellow: false,
  })),
  assists: [],
  goals: [matchOf(1, 'Eredivisie'), matchOf(2, 'KNVB Beker')].map((match) => ({
    competition: match.competition,
    match,
    minute: 10,
    season: '2003/04',
    stoppage: null,
  })),
  matchCounts: [{ played: 2, recorded: 2, season: '2003/04' }],
  minutes: [],
  players: [{ season: '2003/04', shirtNumber: 9 }],
  tables: [],
}

describe('the credit of the cards of matches without a record (#2730)', () => {
  it('names the page of the season of a card on Wikipedia', async () => {
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue({
      ...cupFacts,
      unrecordedCards: [{ kind: 'geel', match: matchOf(9, 'Eredivisie'), minute: null, stoppage: null }],
    })

    const season = matchOf(9, 'Eredivisie').season
    const [start] = season.split('/')

    expect(await render()).toContain(`Sc_Heerenveen_in_het_seizoen_${start}`)
  })
})

describe('the card Basis of bank (#1880, #2474)', () => {
  // Four matches in the Eredivisie and two in the cup: six in all, four in the Eredivisie.
  const competitions = ['Eredivisie', 'Eredivisie', 'Eredivisie', 'Eredivisie', 'KNVB Beker', 'KNVB Beker'] as const
  const facts = {
    ...cupFacts,
    appearances: competitions.map((competition, index) => ({
      ...cupFacts.appearances[0]!,
      cameOn: index === 1,
      match: matchOf(index + 1, competition),
      starter: index !== 1,
      substituted: index === 2,
    })),
    matchCounts: [{ played: 6, recorded: 6, season: '2003/04' }],
  }

  beforeEach(() => {
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(facts)
    vi.mocked(loadPlayerSeasons).mockResolvedValue(playerSeasonsOf(facts))
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })
  })

  it('stands last in the main column, with the results on top of the side column, as the bar Op deze pagina does', async () => {
    const html = await render()
    const bar = withoutIcons(
      renderToStaticMarkup(await playerShortcuts({ searchParams: Promise.resolve({}), slug: 'jan-de-vries' })),
    )

    expect(html).toMatch(/<h2[^>]*id="basis-of-bank"[^>]*>Basis of bank<\/h2>/)
    // Last in the main column, so before the side column, which starts with the results.
    const card = html.indexOf('>Basis of bank</h2>')
    const side = html.search(/aria-label="Meer cijfers[^"]* over deze speler"/)

    expect(html.indexOf('>Loopbaan</h2>')).toBeLessThan(card)
    expect(card).toBeLessThan(side)
    expect(html.slice(side).match(/<h2[^>]*id="([^"]+)"/)?.[1]).toBe('uitslagen')
    expect(html).toContain('De hele wedstrijd 4, gewisseld 1, ingevallen 1.')
    const links = [...bar.matchAll(/href="#([^"]+)"/g)].map(([, id]) => id)

    expect(links.indexOf('basis-of-bank')).toBeGreaterThan(links.indexOf('loopbaan'))
    expect(links.indexOf('uitslagen')).toBe(links.indexOf('basis-of-bank') + 1)
  })

  it('follows the choice of competition, and is not there with fewer than 5 matches', async () => {
    const html = await render({}, { competitie: 'eredivisie' })
    const bar = withoutIcons(
      renderToStaticMarkup(
        await playerShortcuts({ searchParams: Promise.resolve({ competitie: 'eredivisie' }), slug: 'jan-de-vries' }),
      ),
    )

    expect(html).not.toContain('Basis of bank')
    expect(bar).not.toContain('Basis of bank')
  })

  it('links the season of its rows to Speeltijd of that season, with the choice (#2649)', async () => {
    // A fifth match in the Eredivisie, so the card is there with that choice too.
    const matches = [1, 2, 3, 4, 5].map((id) => matchOf(id, 'Eredivisie'))
    const league = {
      ...facts,
      appearances: matches.map((match) => ({ ...cupFacts.appearances[0]!, match })),
      clubMatches: matches.map((match) => ({ ...match, counted: true, extraTime: false })),
      matchCounts: [{ played: 5, recorded: 5, season: '2003/04' }],
    }

    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue({ ...league, goals: cupFacts.goals })
    vi.mocked(loadPlayerSeasons).mockResolvedValue(playerSeasonsOf(league))

    const html = await render({}, { competitie: 'eredivisie' })
    const card = html.slice(html.indexOf('aria-labelledby="basis-of-bank"'))

    expect(card.slice(0, card.indexOf('</section>'))).toContain(
      '<a href="/spelers/speeltijd/2003-04?competitie=eredivisie"><span class="hf-visually-hidden">Speeltijd van </span>2003/04</a>',
    )
  })
})

describe('the switch of the table Per seizoen', () => {
  it('is there for a player who played or scored outside the Eredivisie, and then only the table follows it', async () => {
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(cupFacts)

    const all = await render()
    const league = await render({}, { competitie: 'eredivisie' })

    expect(all).toContain('Welke wedstrijden')
    expect(all).not.toContain('alleen de Eredivisie')
    expect(league).toContain('per seizoen bij sc Heerenveen, alleen de Eredivisie, het oudste')
    expect(league).toMatch(/<h2[^>]*id="per-seizoen"[^>]*>.*?Per seizoe.*?<\/h2>/)
  })

  it('stands beside the heading from 52rem and after it in the source, and is the small size', async () => {
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(cupFacts)

    const html = await render()
    const wide = /--hf-page-areas-wide:(.*?);--hf-page-columns/.exec(html)?.[1] ?? ''

    expect(wide).toContain('&quot;head toolbar&quot;')
    expect(wide).not.toMatch(/&quot;toolbar toolbar&quot;/)
    expect(html.indexOf('hf-heading-1')).toBeLessThan(html.indexOf('hf-page-toolbar'))
    expect(html).toMatch(
      /<div class="hf-page-toolbar"[^>]*><div aria-label="Welke wedstrijden" class="[^"]*hf-size-small/,
    )
  })

  it('makes the cards that don’t follow it say so, and only with a choice to make (#2705)', async () => {
    const words = 'ook bij een andere keuze'

    expect(await render()).not.toContain(words)

    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(cupFacts)
    vi.mocked(loadPlayerSeasons).mockResolvedValue([twoCompetitions])

    const html = await render({}, { competitie: 'eredivisie' })
    const cards = html.split('<section').filter((card) => card.includes(words))

    for (const heading of ['Mijlpalen', 'Loopbaan bij sc Heerenveen', 'Doelpunten per competitie']) {
      expect(cards.some((card) => card.includes(`${heading}<`))).toBe(true)
    }

    // The table follows the choice, so it says nothing of the kind.
    expect(cards.some((card) => card.includes('id="per-seizoen"'))).toBe(false)
  })

  it('is left out when nothing was played outside the Eredivisie, and the choice still works', async () => {
    const html = await render({}, { competitie: 'eredivisie' })

    // The heading and the text under it stay as wide as the cards.
    expect(html).toContain('&quot;head .&quot;')

    expect(html).not.toContain('Welke wedstrijden')
    expect(html).toContain('Per seizoen')
  })

  it('is the page "niet gevonden" for a value that is not known', async () => {
    const digest = await render({}, { competitie: 'onzin' }).then(
      () => undefined,
      (error: unknown) => (error as { digest?: string }).digest,
    )

    expect(digest).toContain('404')
  })
})

describe('the page of a player', () => {
  it('has the table Per seizoen under the seasons, and leaves it out when the seasons cannot be read', async () => {
    expect(await render()).toMatch(
      /<h2[^>]*id="per-seizoen"[^>]*>.*?Per seizoe.*?<\/h2><div[^>]*>(?:<button[^>]*>.*?<\/button>)?<div class="hf-table-container hf-table-scroll"[^>]*><table/,
    )
    expect(loadPlayerSeasons).toHaveBeenCalledWith(7)

    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(loadPlayerSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).not.toContain('Per seizoen')
    expect(html).not.toContain('Loopbaan')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('connect ECONNREFUSED'))
    error.mockRestore()
  })

  it('has a link back to Spelers above his name, no breadcrumb, and his name as the heading, in parts', async () => {
    const html = await render()

    expect(html).not.toContain('Kruimelpad')
    expect(html).toMatch(/<div class="hf-page-back" style="grid-area:back"><p><a href="\/spelers">Spelers<\/a>.*?<h1/s)
    expect(html).not.toContain('hf-page-title')
    expect(html).toContain(
      '<h1 class="hf-heading-1 hf-space-end-s"><span class="hf-player-name"><span class="hf-player-name-given">Jan</span> <span class="hf-player-name-surname">de Vries</span></span></h1>',
    )
  })

  it('opens with the key figures of his line, before the table Per seizoen', async () => {
    const html = await render()

    expect(html).toMatch(
      /aria-label="Kerngetallen".*?5<\/span> <span class="hf-key-figure-label">doelpunten.*?Per seizoen/s,
    )
    expect(html).toContain('<p class="hf-meta">In 2003/04.</p>')
  })

  it('has no row of figures and no line under it without a sure figure (#2911)', async () => {
    vi.mocked(loadPlayerSeasons).mockResolvedValue([
      { ...madeUpSeason, assists: 0, goals: 0, played: 0, recordsPartly: true, scorersPartly: true },
    ])
    const html = await render()

    expect(html).not.toContain('Kerngetallen')
    expect(html).not.toContain('<p class="hf-meta">In 2003/04.</p>')
    expect(html).toContain('Per seizoen')
  })

  const introduction = {
    factsHash: 'a'.repeat(64),
    round: 1,
    text: 'Jan de Vries won op 11 oktober 2003 met 1–0 van Testclub.',
  }

  it('keeps a large space above the introduction without a line of facts', async () => {
    const html = await render({
      birthPlace: undefined,
      birthYear: undefined,
      country: undefined,
      deathYear: undefined,
      introduction,
      line: undefined,
    })

    expect(html).toContain('<h1 class="hf-heading-1 hf-space-end-l">')
  })

  it('has the introduction under his facts, with the label of AI and a score that does not break', async () => {
    const html = await render({ introduction })

    expect(html).toContain(dots('<p class="hf-space-end-l">Aanvaller · '))
    expect(html).toContain(
      '</p><p>Jan de Vries won op 11 oktober 2003 met 1–0 van Testclub. <span class="hf-meta hf-ai-label">',
    )
    expect(html).toContain('Gegenereerd door AI</span></p></div><div class="hf-page-cell" style="grid-area:figures">')
    // `withoutIcons` takes the word joiners out, so look at the markup as it is for them.
    const raw = renderToStaticMarkup(await PlayerPageView({ searchParams: Promise.resolve({}), slug: 'jan-de-vries' }))

    expect(raw).toContain('met 1\u2060–\u20600 van')
  })

  const fixedFacts = {
    article: 'Jan de Vries (Nederlands)',
    other: [{ note: 'Was aanvoerder', source: 'Wikipedia' as const }],
  }
  const articleHref = 'href="https://nl.wikipedia.org/wiki/Jan_de_Vries_(Nederlands)"'

  it('credits the Dutch article when his text rests on a fact of Wikipedia', async () => {
    expect(await render({ fixedFacts, introduction })).toContain(articleHref)
    expect(await render({ fixedFacts })).not.toContain(articleHref)
    expect(
      await render({ fixedFacts: { ...fixedFacts, other: [{ note: 'x', source: 'archive' }] }, introduction }),
    ).not.toContain(articleHref)
  })

  it('names that article once, and tells two of one name apart', async () => {
    const same = await render({ fixedFacts: { ...fixedFacts, article: 'Jan de Vries (voetballer)' }, introduction })

    expect(same.split('href="https://nl.wikipedia.org/wiki/Jan_de_Vries_(voetballer)"')).toHaveLength(2)

    const english = await render({
      fixedFacts: { ...fixedFacts, article: 'Jan de Vries (voetballer)' },
      introduction,
      wikipedia: { language: 'en', title: 'Jan de Vries (voetballer)' },
    })

    expect(english).toContain('>Jan de Vries (voetballer) (Nederlandse Wikipedia)<')
  })

  it('has nothing between his facts and the figures without an introduction', async () => {
    const html = await render()

    expect(html).not.toContain('hf-ai-label')
    expect(html).toContain('52 jaar</p></div><div class="hf-page-cell" style="grid-area:figures">')
  })

  it('has no row of key figures when the seasons could not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(loadPlayerSeasons).mockRejectedValueOnce(new Error('connect ECONNREFUSED'))
    const html = await render()

    expect(html).not.toContain('Kerngetallen')
    error.mockRestore()
  })

  it('has one line with the line, the flag as decoration with the country in words, and the place, year and age', async () => {
    const html = await render()
    const line = /<p>(Aanvaller · .*?)<\/p>/s.exec(undots(html))?.[1] ?? ''

    expect(line).toMatch(
      /^Aanvaller · <span class="hf-country-name"><img alt="" class="hf-flag" [^>]*src="data:[^"]*"[^>]*\/>Nederland<\/span> · Emmen, 1974 · 52 jaar$/s,
    )
  })

  it('shows the years of a player who has died, and a screen reader hears the words and not the dash', async () => {
    const html = await render({ age: undefined, birthPlace: 'Herten', birthYear: '1950', deathYear: '2020' })

    expect(html).toContain('<span aria-hidden="true">Herten, 1950–2020</span>')
    expect(html).toContain('<span class="hf-visually-hidden">Herten, geboren in 1950, overleden in 2020</span>')
    expect(html).not.toMatch(/jaar<\/p>|in memoriam/iu)
  })

  it('shows only the year of death of a player without a year of birth, with the place as "geboren in"', async () => {
    const died = { age: undefined, birthYear: undefined, deathYear: '2020' }

    expect(await render({ ...died, birthPlace: undefined, country: undefined, line: undefined })).toContain(
      '<p>Overleden in 2020</p>',
    )
    expect(await render({ ...died, birthPlace: 'Herten', country: undefined, line: undefined })).toContain(
      '<p>Geboren in Herten, overleden in 2020</p>',
    )
    // The line under the name has no dash, no age and no place next to the year of death.
    const html = await render({ ...died, birthPlace: 'Herten' })
    const line = /<p>(Aanvaller · .*?)<\/p>/s.exec(undots(html))?.[1] ?? ''

    expect(line).toMatch(/ · geboren in Herten, overleden in 2020$/u)
    expect(line).not.toMatch(/–|jaar/u)
  })

  it('says only "geboren in" for a player born over a hundred years ago without a death', async () => {
    const html = await render({ age: undefined, birthYear: '1920', bornLongAgo: true })

    expect(html).toContain('geboren in 1920')
    expect(html).not.toContain('Emmen, 1920')
  })

  it('leaves out what we do not know, with its separator', async () => {
    expect(await render({ birthPlace: undefined, country: undefined, line: undefined })).toContain(
      dots('<p>1974 · 52 jaar</p>'),
    )
    expect(await render({ age: undefined, country: undefined, line: undefined })).toContain('<p>Emmen, 1974</p>')
    expect(await render({ birthYear: undefined, country: undefined, line: undefined })).toContain('<p>Emmen</p>')
    expect(undots(await render({ birthPlace: undefined, birthYear: undefined }))).toMatch(
      /<p>Aanvaller · <span class="hf-country-name">.*?Nederland<\/span><\/p>/s,
    )
    // The legend of the table is a line of its own, so the table is left out here.
    vi.mocked(loadPlayerSeasons).mockResolvedValue([])
    expect(
      await render({ birthPlace: undefined, birthYear: undefined, country: undefined, line: undefined }),
    ).not.toContain('</h1><p>')
  })

  it('has the career under the table, with the periods, a gap and a moment that links to its match', async () => {
    const match = {
      competition: 'Eredivisie',
      goalsAgainst: 1,
      goalsFor: 3,
      home: true,
      id: 11,
      matchDate: '2004-04-10',
      neutral: false,
      opponent: 'Testclub',
      round: '30',
      season: '2003/04',
    } as const

    vi.mocked(loadPlayerSeasons).mockResolvedValue([
      { ...madeUpSeason, season: '2007/08', shirtNumber: undefined },
      {
        ...madeUpSeason,
        goalMoments: [
          {
            match: { ...match, id: 10, matchDate: '2003-09-01', round: '29', season: '2002/03' },
            minute: 3,
            stoppage: undefined,
          },
        ],
        season: '2002/03',
      },
      {
        ...madeUpSeason,
        goalMoments: [
          { match, minute: 25, stoppage: undefined },
          { match, minute: 30, stoppage: undefined },
          { match, minute: 32, stoppage: undefined },
        ],
        lineupMatches: [],
      },
    ])
    vi.mocked(getRecordAddresses).mockResolvedValue(
      new Map([['Eredivisie|30', '/wedstrijden/2003-04/2004-04-10-testclub']]),
    )

    const html = await render()

    expect(html).toMatch(
      /<h2[^>]*id="per-seizoen"[^>]*>.*?Per seizoe.*?<\/h2><div[^>]*>(?:<button[^>]*>.*?<\/button>)?<div class="hf-table-container hf-table-scroll"[^>]*><table.*<h2[^>]*>Loopbaan bij sc Heerenveen<\/h2>/u,
    )
    expect(html).toContain('Van alle 3 seizoenen hebben we de opstellingen.')
    expect(html).toContain('2004/05 tot en met 2006/07: niet in de selectie')
    expect(html).toContain(
      '<a class="hf-short-match-link" href="/wedstrijden/2003-04/2004-04-10-testclub">Testclub thuis ',
    )
    expect(html).toContain(dots('10 april 2004 · hattrick: 25’, 30’ en 32’'))
    expect(html).not.toContain('Bij sc Heerenveen van')
  })

  it('shows a moment without a page as plain text with the score', async () => {
    const match = {
      competition: 'Eredivisie',
      goalsAgainst: 2,
      goalsFor: 1,
      home: false,
      id: 12,
      matchDate: '2004-04-10',
      neutral: false,
      opponent: 'Testclub',
      round: '31',
      season: '2003/04',
    } as const

    vi.mocked(loadPlayerSeasons).mockResolvedValue([
      { ...madeUpSeason, goalMoments: [{ match, minute: undefined, stoppage: undefined }] },
    ])
    vi.mocked(getRecordAddresses).mockResolvedValue(new Map())

    const html = await render()

    expect(html).toContain('<span class="hf-short-match">Testclub uit ')
    expect(html).not.toContain('href="/wedstrijden')
    expect(html).toContain(dots('10 april 2004 · eerste doelpunt'))
  })

  it.each([
    ['outside the squad', false, 'Wanneer hij scoorde'],
    ['in the squad', true, 'Wanneer hij scoort'],
  ])('gives the card of the quarters the tense of a player %s', async (_, inSquadNow, title) => {
    const match = {
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 8,
      home: true,
      id: 13,
      matchDate: '2003-10-11',
      neutral: false,
      opponent: 'Testclub',
      round: '1',
      season: '2003/04',
    } as const

    vi.mocked(loadPlayerSeasons).mockResolvedValue([
      {
        ...madeUpSeason,
        goalMoments: [10, 20, 30, 40, 50, 60, 70, 80].map((minute) => ({ match, minute, stoppage: undefined })),
      },
    ])

    const html = await render({ inSquadNow })

    expect(html).toMatch(new RegExp(`<h2[^>]*id="wanneer-hij-scoort"[^>]*>${title}</h2>`))
  })

  it('has the side column beside the main column, with the credit at the bottom of it and not in the main column', async () => {
    vi.mocked(loadPlayerSeasons).mockResolvedValue([twoCompetitions])

    const html = await render()
    const main = html.slice(html.indexOf('<main'), html.indexOf('style="grid-area:side"'))
    const aside = html.slice(html.indexOf('style="grid-area:side"'), html.indexOf('</main>'))

    expect(aside).toContain('aria-label="Meer cijfers en stukjes over deze speler"')
    expect(main).not.toContain('Bronnen')
    expect(aside).toContain('Bronnen')
    expect(aside).toContain('>Doelpunten per competitie<')
  })

  it('has the charts in the side column as soft cards, before the competitions and the credit, and not in the main column', async () => {
    vi.mocked(loadPlayerSeasons).mockResolvedValue([twoCompetitions])

    const html = await render()
    const main = html.slice(html.indexOf('<main'), html.indexOf('style="grid-area:side"'))
    const aside = html.slice(html.indexOf('style="grid-area:side"'), html.indexOf('</main>'))
    const soft = (id: string) => `hf-card-soft" aria-labelledby="${id}"`
    const places = ['grafiek-per-seizoen', 'per-competitie'].map((id) => {
      expect(aside).toContain(soft(id))
      expect(main).not.toContain(`aria-labelledby="${id}"`)

      return aside.indexOf(`aria-labelledby="${id}"`)
    })

    expect(places).toEqual([...places].sort((a, b) => a - b))
    expect(aside.indexOf('aria-labelledby="grafiek-per-seizoen"')).toBeLessThan(aside.indexOf('Bronnen'))
  })

  it.each([
    ['aanvaller', '/spelers/doelpunten/2003-04', 'Doelpunten van'],
    ['verdediger', '/spelers/speeltijd/2003-04', 'Speeltijd van'],
  ] as const)('links the bars of a season of a %s to the page about them (#2649)', async (line, href, prefix) => {
    const html = await render({ line })
    const card = html.slice(html.indexOf('aria-labelledby="grafiek-per-seizoen"'))

    expect(card.slice(0, card.indexOf('</section>'))).toContain(
      `<a href="${href}"><span class="hf-visually-hidden">${prefix} </span>2003/04</a>`,
    )
  })

  it('leaves the cards of the side column out when what they read fails, and keeps the credit', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(loadPlayerSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))
    vi.mocked(loadPlayerSeasonFacts).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).not.toContain('Doelpunten per competitie')
    expect(html).toContain('Bronnen')
    error.mockRestore()
  })

  it('ends with the full credit of Wikipedia with his article, and the archive for a season up to 2006/07', async () => {
    const html = await render()

    expect(html).toContain('Oudere wedstrijden komen van de sc Heerenveen Fansite.')
    expect(html).toContain('href="https://nl.wikipedia.org/wiki/Jan_de_Vries_(voetballer)"')
    expect(html).toContain('Onze spelersgegevens zijn ook CC BY-SA 4.0.')
    expect(await render({ seasons: ['2007/08'] })).not.toContain('archief')
  })

  it('names the centenary book for a player of a season with a match of it, and no other source of it', async () => {
    vi.mocked(getMatchSources).mockResolvedValueOnce([
      { dataSource: 'jubileumboek', editorEntered: false, previousSources: null, season: '2003/04' },
    ])

    const html = await render()

    expect(html).toContain('vanuit het jubileumboek 100 jaar vv &amp; sc Heerenveen (2020).')
    expect(html).not.toContain('Oudere wedstrijden komen van')
  })

  it('names the pages of the matches and of the squads of the seasons on the page', async () => {
    const html = await render()

    for (const title of ['Eredivisie_2003/04', 'Selectie_2003/04', 'Eredivisie_2007/08', 'Selectie_2007/08']) {
      expect(html).toContain(title)
    }
    expect(html).not.toContain('2012/13')
  })

  it('has no credit for a player without an article or a page of his seasons', async () => {
    expect(await render({ seasons: ['2025/26'], wikipedia: undefined })).not.toContain('Bronnen')
    const unread = await render({ readAt: undefined, seasons: ['2025/26'] })

    expect(unread).toContain('href="https://nl.wikipedia.org/wiki/Jan_de_Vries_(voetballer)"')
    expect(unread).toContain('Onze spelersgegevens zijn ook CC BY-SA 4.0.')
    expect(unread).not.toContain('Laatst gelezen')
  })

  it('has no photo and no request to another domain', async () => {
    const html = await render()

    expect([...html.matchAll(/<img [^>]*src="([^"]*)"/g)].every(([, src]) => src?.startsWith('data:'))).toBe(true)
    expect(html).not.toMatch(/<(?:script|iframe|link)[^>]+(?:src|href)="https?:/)
  })

  it('leads an old address to the address of now, for good', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'moved', slug: 'johannes-de-vries' })

    const digest = await digestOf(PlayerPageView({ searchParams: Promise.resolve({}), slug: 'jan-de-vries' }))

    expect(digest).toContain('/spelers/johannes-de-vries;308')
  })

  it('is "niet gevonden" for nobody, or a player of an opponent', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'unknown' })

    expect(await digestOf(PlayerPageView({ searchParams: Promise.resolve({}), slug: 'niemand' }))).toContain('404')
  })

  it('shows the error page when the database cannot be read', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'error', reason: 'connect ECONNREFUSED' })

    expect(
      renderToStaticMarkup(await PlayerPageView({ searchParams: Promise.resolve({}), slug: 'jan-de-vries' })),
    ).toContain('href="/spelers/jan-de-vries"')
  })

  it('has a title and a description without the date of birth, also for sharing', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })

    const metadata = await playerMetadata('jan-de-vries')
    const description =
      'Jan de Vries, Nederlandse aanvaller uit Emmen. Drie seizoenen bij sc Heerenveen, van 2002 tot 2004 en in 2007/08.'

    expect(metadata.title).toBe('Jan de Vries – Spelers')
    expect(metadata.description).toBe(description)
    expect(metadata.openGraph?.description).toBe(description)
    expect(metadata.description).not.toContain('1974')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/jan-de-vries')
  })

  it('shares his own picture, with everything on it in the alt text', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })

    const { openGraph } = await playerMetadata('jan-de-vries')

    expect(openGraph?.images).toEqual([
      {
        alt: expect.stringMatching(/^Jan de Vries, aanvaller, .* sc\.heerenveen\.org$/) as string,
        height: 630,
        url: expect.stringMatching(
          /^https:\/\/sc\.heerenveen\.org\/deelafbeelding\/speler\/jan-de-vries\?v=[0-9a-f]{16}$/,
        ) as string,
        width: 1200,
      },
    ])
  })

  it('keeps the shield and the other tags when his picture can not be made', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })
    vi.mocked(loadPlayerSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const metadata = await playerMetadata('jan-de-vries')

    expect(metadata.title).toBe('Jan de Vries – Spelers')
    expect(metadata.openGraph?.images).toMatchObject([{ url: 'https://sc.heerenveen.org/share-image.png' }])
    log.mockRestore()
  })

  it('names his goals in the description only when we have every scorer', async () => {
    const counts = { played: 1, recorded: 0, season: '2002/03' }
    const facts = {
      appearances: [],
      assists: [],
      goals: [
        {
          competition: 'Eredivisie' as const,
          match: matchOf(1, 'Eredivisie'),
          minute: 3,
          season: '2002/03',
          stoppage: null,
        },
      ],
      matchCounts: [counts],
      minutes: [],
      players: [{ season: '2002/03', shirtNumber: 9 }],
      tables: [],
    }
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(facts)

    expect((await playerMetadata('jan-de-vries')).description).toContain('Hij maakte er één doelpunt.')

    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue({ ...facts, matchCounts: [{ ...counts, unknownScorers: 1 }] })

    expect((await playerMetadata('jan-de-vries')).description).not.toContain('doelpunt')
  })

  it('leaves the goals out of the description when they cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })
    vi.mocked(loadPlayerSeasonFacts).mockRejectedValue(new Error('connect ECONNREFUSED'))

    expect((await playerMetadata('jan-de-vries')).description).not.toContain('doelpunt')
  })
})

describe('the card Fan ’e tribune (#2233)', () => {
  it('stands on the page of a player with the stories of that person', async () => {
    const html = await render()

    expect(readStories).toHaveBeenCalledWith({ personId: 7 })
    expect(html).toContain('Nog geen stukjes bij deze speler.')
    expect(html).toContain('href="/fans/fan-e-tribune/spelers/jan-de-vries"')
  })

  it('is left out when the stories cannot be read, and the page stays', async () => {
    vi.mocked(readStories).mockResolvedValue(undefined)

    const html = await render()

    expect(html).not.toContain('Fan ’e tribune')
    expect(html).toContain('aria-label="Meer cijfers over deze speler"')
    expect(html).toContain('<h1')
  })
})

describe('periodsOf', () => {
  it('makes one period of seasons that follow each other, also across the turn of the century', () => {
    expect(periodsOf(['2007/08', '1999/00', '2000/01', '2002/03', '2003/04'])).toEqual([
      { first: '1999/00', last: '2000/01' },
      { first: '2002/03', last: '2003/04' },
      { first: '2007/08', last: '2007/08' },
    ])
  })
})

describe('playerPageOf', () => {
  // A made-up person, with the columns a row of `persons` has.
  const person = {
    birthDate: '1974-05-06',
    birthDatePrecision: 'day',
    country: 'NL',
    familyName: 'Vries',
    familyNamePrefix: 'de',
    givenName: 'Jan',
    id: 7,
    line: 'aanvaller',
    lineSource: 'wikidata',
    name: 'Jan de Vries',
    nameSource: 'wikipedia',
    slug: 'jan-de-vries',
    wikidataReadAt: null,
    wikipediaPage: null,
  } as unknown as Person

  it('keeps the year of birth and never the whole date', () => {
    const page = playerPageOf(person, [{ season: '2004/05', sourceName: 'Jan de Vries' }], 'Emmen')

    expect(page.birthYear).toBe('1974')
    expect(JSON.stringify(page)).not.toContain('1974-05-06')
  })

  it('works out the age from the whole date, on the day of the birthday and the day before', () => {
    // In May the current season is 2025/26.
    const rows = [{ inSquad: true, season: '2025/26', sourceName: 'Jan de Vries' }]

    expect(playerPageOf(person, rows, 'Emmen', new Date('2026-05-05T10:00:00Z')).age).toBe(51)
    expect(playerPageOf(person, rows, 'Emmen', new Date('2026-05-06T10:00:00Z')).age).toBe(52)
    // Just after midnight in the Netherlands it is already the next day.
    expect(playerPageOf(person, rows, 'Emmen', new Date('2026-05-05T22:30:00Z')).age).toBe(52)
  })

  it('gives an age only to a player in the squad of the current season who has not left', () => {
    const today = new Date('2026-11-11T10:00:00Z')
    const row = (season: string, inSquad: boolean) => ({ inSquad, season, sourceName: 'Jan de Vries' })

    expect(playerPageOf(person, [row('2026/27', true), row('2003/04', false)], 'Emmen', today).age).toBe(52)
    // A player who left during the season, and one of an earlier season, keep their place and
    // year of birth, but have no age. A recent reading of Wikidata does not change that.
    const read = { ...person, wikidataReadAt: today }

    for (const rows of [[row('2026/27', false)], [row('2025/26', true)]]) {
      const former = playerPageOf(read, rows, 'Emmen', today)

      expect(former.age).toBeUndefined()
      expect(former.birthYear).toBe('1974')
      expect(former.birthPlace).toBe('Emmen')
    }
    // The season turns over on 1 July: before it the squad of 2025/26 is the current one.
    expect(playerPageOf(person, [row('2025/26', true)], 'Emmen', new Date('2026-06-20T10:00:00Z')).age).toBe(52)
  })

  it('has no age without the whole date, only the year or the month', () => {
    const rows = [{ inSquad: true, season: '2026/27', sourceName: 'Jan de Vries' }]

    expect(playerPageOf({ ...person, birthDatePrecision: 'year' }, rows, 'Emmen').age).toBeUndefined()
    expect(playerPageOf({ ...person, birthDatePrecision: 'month' }, rows, 'Emmen').age).toBeUndefined()
    expect(playerPageOf({ ...person, birthDate: null, birthDatePrecision: null }, rows, 'Emmen').age).toBeUndefined()
    expect(playerPageOf({ ...person, birthDatePrecision: 'year' }, rows, 'Emmen').birthYear).toBe('1974')
  })

  it('takes the name of his newest row while the person has none', () => {
    const page = playerPageOf(
      { ...person, familyName: null, familyNamePrefix: null, givenName: null, name: null },
      [
        { season: '2005/06', sourceName: 'Jan Vries' },
        { season: '2004/05', sourceName: 'J. de Vries' },
      ],
      undefined,
    )

    expect(page.name).toBe('Jan Vries')
    expect(page.seasons).toEqual(['2004/05', '2005/06'])
  })
})

describe('the card Cijfers van de fans on the page of a player', () => {
  // Made-up ratings: a season with matches, an old season with a season rating only, a match.
  const match: PlayerRatings['last'][number] = {
    average: '7,8',
    competition: 'Eredivisie',
    day: '2003-10-13',
    id: 3,
    match: { goalsAgainst: 1, goalsFor: 3, home: true, opponent: 'Oefenstad' },
    round: '3',
    season: '2003/04',
    winner: true,
  }
  const ratings: PlayerRatings = {
    best: [match],
    last: [match],
    oldSource: true,
    seasonOnly: true,
    seasons: [
      { average: '7,2', count: 241, matches: 9, season: '2003/04' },
      { average: '6,8', count: undefined, matches: undefined, season: '2000/01' },
    ],
    total: 9,
  }

  it('stands between the seasons and the career, with a link to the match, the mark and the source line', async () => {
    vi.mocked(loadPlayerRatings).mockResolvedValue(ratings)
    vi.mocked(getRecordAddresses).mockResolvedValue(
      new Map([['Eredivisie|3', '/wedstrijden/2003-04/2003-10-13-oefenstad']]),
    )

    const html = await render()

    expect(html).toMatch(/<h2[^>]*>Cijfers van de fans<\/h2>/)
    expect(html.indexOf('>Per seizoen<')).toBeLessThan(html.indexOf('>Cijfers van de fans<'))
    expect(html.indexOf('>Cijfers van de fans<')).toBeLessThan(html.indexOf('>Loopbaan bij sc Heerenveen<'))
    expect(html).toContain('hf-card-game-uitblinker')
    expect(html).toContain('href="/wedstrijden/2003-04/2003-10-13-oefenstad"')
    expect(html).toMatch(/<span class="hf-meta hf-winner-word">(<svg.*?<\/svg>)? uitblinker<\/span>/)
    expect(html).toContain('Cijfers van bezoekers van de Fansite, 2001 tot 2007.')
    expect(html).toContain('Een seizoen staat er vanaf 3 wedstrijden.')
    expect(html).toContain('Wedstrijden met cijfers')
    expect(html).toContain('href="/spelers/jan-de-vries/cijfers"')
    expect(withoutIcons(html).replaceAll(/<\/?span[^>]*>/g, '')).toContain('Alle 9 wedstrijden met cijfers')
  })

  it('lists the best matches of a former player, and the last ones of a player in the squad (#2728)', async () => {
    const of = (opponent: string) => [{ ...match, match: { ...match.match, opponent } }]

    vi.mocked(loadPlayerRatings).mockResolvedValue({ ...ratings, best: of('Beste FC'), last: of('Laatste FC') })

    const former = await render()
    const current = await render({ inSquadNow: true })

    expect(former).toContain('>Beste wedstrijden</h3>')
    expect(former).not.toContain('Laatste wedstrijden')
    expect(current).toContain('>Laatste wedstrijden</h3>')
    expect(current).not.toContain('Beste wedstrijden')
    expect(former).toContain('Beste FC')
    expect(former).not.toContain('Laatste FC')
    expect(current).toContain('Laatste FC')
    expect(current).not.toContain('Beste FC')
  })

  it('is in the bar Op deze pagina between Per seizoen and Loopbaan', async () => {
    vi.mocked(loadPlayerRatings).mockResolvedValue(ratings)
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })

    const bar = withoutIcons(
      renderToStaticMarkup(await playerShortcuts({ searchParams: Promise.resolve({}), slug: 'jan-de-vries' })),
    )

    expect(bar).toContain('href="#cijfers-van-supporters"')
    expect(bar.indexOf('Per seizoen')).toBeLessThan(bar.indexOf('Cijfers van de fans'))
    expect(bar.indexOf('Cijfers van de fans')).toBeLessThan(bar.indexOf('Loopbaan'))
  })

  it('is not on the page, and not in the bar, for a player without ratings', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })

    const html = await render()
    const bar = withoutIcons(
      renderToStaticMarkup(await playerShortcuts({ searchParams: Promise.resolve({}), slug: 'jan-de-vries' })),
    )

    expect(html).not.toContain('Cijfers van de fans')
    expect(bar).not.toContain('Cijfers van de fans')
    expect(html).toContain('Per seizoen')
  })

  it('leaves the card out and logs it when the ratings cannot be read, and the page goes on', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(loadPlayerRatings).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).not.toContain('Cijfers van de fans')
    expect(html).toContain('Per seizoen')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('connect ECONNREFUSED'))
    error.mockRestore()
  })
})

describe('the card Tegen ons (#1545)', () => {
  const against = (id: number, season: string, day: string): AgainstMatch => ({
    club: 'Oefenstad',
    competition: 'Eredivisie',
    day,
    extraTime: false,
    goals: [{ minute: 5, penalty: false }],
    goalsAgainst: 1,
    goalsFor: 3,
    home: true,
    id,
    minutes: 90,
    neutral: false,
    round: String(id),
    season,
  })

  it('stands after the career, with a link to the match, and is in the bar Op deze pagina', async () => {
    vi.mocked(loadAgainstMatches).mockResolvedValue([against(1, '2000/01', '2000-10-13')])
    vi.mocked(getRecordAddresses).mockResolvedValue(
      new Map([['Eredivisie|1', '/wedstrijden/2000-01/2000-10-13-oefenstad']]),
    )
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })

    const html = await render()
    const bar = withoutIcons(
      renderToStaticMarkup(await playerShortcuts({ searchParams: Promise.resolve({}), slug: 'jan-de-vries' })),
    )

    expect(html).toMatch(/<h2[^>]*>Tegen ons<\/h2>/)
    expect(html.indexOf('>Loopbaan bij sc Heerenveen<')).toBeLessThan(html.indexOf('>Tegen ons<'))
    expect(html).toContain('href="/wedstrijden/2000-01/2000-10-13-oefenstad"')
    expect(html).toContain('Voor hij hier kwam, scoorde hij één keer tegen ons.')
    expect(html).toContain('De wedstrijden van Jan de Vries tegen sc Heerenveen, de nieuwste eerst')
    expect(html).not.toContain('Per wedstrijd')
    expect(html.match(/<h2[^>]*>Tegen ons<\/h2>/g)).toHaveLength(1)
    expect(bar).toContain('href="#tegen-ons"')
  })

  it('is not on the page, and not in the bar, for a player who never played against us', async () => {
    const html = await render()
    const bar = withoutIcons(
      renderToStaticMarkup(await playerShortcuts({ searchParams: Promise.resolve({}), slug: 'jan-de-vries' })),
    )

    expect(html).not.toContain('Tegen ons')
    expect(bar).not.toContain('Tegen ons')
  })

  it('leaves the card out and logs it when the matches cannot be read, and the page goes on', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(loadAgainstMatches).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).not.toContain('Tegen ons')
    expect(html).toContain('Per seizoen')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('connect ECONNREFUSED'))
    error.mockRestore()
  })
})

describe('the addresses of the matches (#2406)', () => {
  it('are read one season at a time, also for two visits at once', async () => {
    let busy = 0
    let most = 0

    vi.mocked(loadPlayerSeasons).mockResolvedValue(
      ['2002/03', '2003/04', '2007/08'].map((season, index) => ({
        ...madeUpSeason,
        goalMoments: [
          { match: { ...matchOf(index + 1, 'Eredivisie'), season }, minute: undefined, stoppage: undefined },
        ],
        season,
      })),
    )
    vi.mocked(getRecordAddresses).mockReset()
    vi.mocked(getRecordAddresses).mockImplementation(async () => {
      most = Math.max(most, ++busy)
      await new Promise((resolve) => setTimeout(resolve, 1))
      busy -= 1

      return new Map()
    })

    await Promise.all([render(), render()])

    expect(vi.mocked(getRecordAddresses).mock.calls.length).toBeGreaterThan(2)
    expect(most).toBe(1)
  })
})

describe('the card Mijlpalen (#2475)', () => {
  const match = matchOf(1, 'Eredivisie')
  const facts = {
    ...cupFacts,
    appearances: [
      {
        cameOn: false,
        goalsAgainst: 0,
        match,
        red: false,
        season: '2003/04',
        starter: true,
        substituted: false,
        yellow: false,
      },
    ],
  }
  const bar = async () =>
    withoutIcons(
      renderToStaticMarkup(await playerShortcuts({ searchParams: Promise.resolve({}), slug: 'jan-de-vries' })),
    )

  beforeEach(() => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })
    vi.mocked(loadPlayerSeasons).mockResolvedValue([
      { ...madeUpSeason, goalMoments: [{ match, minute: 10, stoppage: undefined }], lineupMatches: [match] },
    ])
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(facts)
    vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  })

  it('stands after Per seizoen, as in the bar Op deze pagina, and Loopbaan does not repeat it', async () => {
    const html = await render()
    const card = html.indexOf('>Mijlpalen</h2>')

    expect(html.indexOf('>Per seizoen</h2>')).toBeLessThan(card)
    expect(card).toBeLessThan(html.indexOf('>Loopbaan bij sc Heerenveen</h2>'))
    expect(html).toContain('Debuut, meteen in de basis')
    expect(html).not.toContain('· eerste wedstrijd')
    expect(html).not.toContain('· eerste doelpunt')
    expect(await bar()).toContain('href="#mijlpalen"')
  })

  it('is not there, nor in the bar, without a certain row', async () => {
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue({ ...facts, appearances: [], goals: [] })

    expect(await render()).not.toContain('>Mijlpalen<')
    expect(await bar()).not.toContain('#mijlpalen')
  })
})

describe('the order of the overviews over seasons (#2831)', () => {
  beforeEach(() => {
    vi.mocked(loadPlayerSeasons).mockResolvedValue([
      { ...madeUpSeason, season: '2007/08' },
      { ...madeUpSeason, season: '2003/04' },
    ])
  })

  /** The table Per seizoen and the career, each on its own. */
  const overviewsOf = async (page: Partial<PlayerPage>) => {
    const html = await render(page)
    const career = html.indexOf('Loopbaan bij sc Heerenveen</h2>')

    return [html.slice(html.indexOf('id="per-seizoen"'), career), html.slice(career)] as const
  }

  it('has the newest first in the table and the career of a player in the squad of now', async () => {
    const [table, career] = await overviewsOf({ inSquadNow: true })

    expect(table).toContain('het nieuwste seizoen eerst')
    expect(table.indexOf('2007/08')).toBeLessThan(table.indexOf('2003/04'))
    expect(career.indexOf('2007–2008')).toBeLessThan(career.indexOf('2003–2004'))
  })

  it('has the oldest first in the table and the career of a player who has left', async () => {
    const [table, career] = await overviewsOf({})

    expect(table).toContain('het oudste seizoen eerst')
    expect(table.indexOf('2003/04')).toBeLessThan(table.indexOf('2007/08'))
    expect(career.indexOf('2003–2004')).toBeLessThan(career.indexOf('niet in de selectie'))
    expect(career.indexOf('niet in de selectie')).toBeLessThan(career.indexOf('2007–2008'))
  })
})

describe('the line about a part of the page of a player that can not be read (#2449)', () => {
  it('is not there when everything is read', async () => {
    expect(await oneRequest(() => render())).not.toContain('Een deel van deze pagina')
  })

  it('stands once under the name, before the first card, however many parts fail', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(loadAgainstMatches).mockRejectedValue(new Error('connect ECONNREFUSED'))
    vi.mocked(loadPlayerRatings).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await oneRequest(() => render())

    expect(html.split(failedPartLine)).toHaveLength(2)
    expect(html.indexOf('</h1>')).toBeLessThan(html.indexOf(failedPartLine))
    expect(html.indexOf(failedPartLine)).toBeLessThan(html.indexOf('<h2'))
    vi.restoreAllMocks()
  })
})

describe('the card Plek op het veld of a player (#3078)', () => {
  const places = { places: [{ name: 'Spits' as const, percentage: 100, starts: 6 }], starts: 6 }
  const shortcuts = async () =>
    renderToStaticMarkup(await playerShortcuts({ searchParams: Promise.resolve({}), slug: 'jan-de-vries' }))

  beforeEach(() => {
    vi.mocked(loadPlayerPlaces).mockReset()
    vi.mocked(loadPlayerPlaces).mockResolvedValue(places)
  })

  it('stands on top of the side column, with a link in the bar', async () => {
    const html = await render()
    const aside = html.slice(html.indexOf('aria-label="Meer cijfers'))

    expect(aside.indexOf('>Plek op het veld<')).toBeGreaterThan(0)
    expect(aside.indexOf('<h2')).toBe(aside.lastIndexOf('<h2', aside.indexOf('>Plek op het veld<')))
    expect(await shortcuts()).toContain('href="#plek-op-het-veld"')
    expect(vi.mocked(loadPlayerPlaces)).toHaveBeenCalledWith(7)
  })

  it('is not there for a goalkeeper, whose starts are not read', async () => {
    expect(await render({ line: 'doelman' })).not.toContain('Plek op het veld')
    expect(vi.mocked(loadPlayerPlaces)).not.toHaveBeenCalled()
  })

  it('is left out, with its link, when he has too few starts or the reading fails', async () => {
    vi.mocked(loadPlayerPlaces).mockResolvedValue(undefined)

    expect(await render()).not.toContain('Plek op het veld')

    vi.mocked(loadPlayerPlaces).mockRejectedValue(new Error('connect ECONNREFUSED'))

    expect(await render()).not.toContain('Plek op het veld')
    expect(await shortcuts()).not.toContain('plek-op-het-veld')
  })
})
