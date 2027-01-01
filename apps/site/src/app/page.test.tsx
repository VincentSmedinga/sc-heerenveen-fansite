import type { PublicDiscussion, PublicEpisode, PublicItem, PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/page'
import { failedPartLine, oneRequest } from '#src/test-request'

import { getNewestArticle } from '../articles'
import { getDiscussions } from '../discussions'
import { loadMonthQuiz } from '../fans/fantest-entry'
import { fjouwerMatch } from '../fans/fjouwer'
import { predictionMatches } from '../fans/prediction'
import { findRatingWindow } from '../fans/rating'
import { getHeadlines } from '../headlines'
import { getMatchData, type MatchData, overviewOf } from '../matches'
import { MatchLines } from '../MatchViews'
import { getLatestEpisodes } from '../podcasts'
import { getLiveRecords, getPreviewAddresses, getRecordAddresses } from '../record-data'
import { matchData } from '../test-matches'
import { expectMonitorKeyword } from '../test-monitor-keyword'
import { heard, seen, timesOf } from '../test-spoken'
import { withoutIcons } from '../without-icons'
import HomePage, { generateMetadata } from './page'

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  cache: (await import('#src/test-request')).requestCache,
}))
// The home page must not read the cookies: the cookie of a supporter would make the page
// personal, so a visitor who is logged in would get another page than one who is not.
vi.mock('next/headers', () => ({
  cookies: () => {
    throw new Error('The homepage must not read the cookies of the visitor')
  },
  headers: () => {
    throw new Error('The homepage must not read the headers of the visitor')
  },
}))
vi.mock('../database', () => ({ getDatabase: () => ({ db: {} }) }))
// Only the queries of the games are replaced: which games are open is the real code.
vi.mock('../fans/fantest-entry', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadMonthQuiz: vi.fn(),
}))
vi.mock('../fans/fjouwer', async (importOriginal) => ({ ...(await importOriginal<object>()), fjouwerMatch: vi.fn() }))
vi.mock('../fans/prediction', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  predictionMatches: vi.fn(),
}))
vi.mock('../fans/rating', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findRatingWindow: vi.fn(),
}))

// Only the query is replaced: the check of the number in the address is the real one.
vi.mock('../headlines', async (importOriginal) => ({ ...(await importOriginal<object>()), getHeadlines: vi.fn() }))
vi.mock('../articles', () => ({ getNewestArticle: vi.fn() }))
vi.mock('../discussions', () => ({ getDiscussions: vi.fn() }))
vi.mock('../podcasts', () => ({ getLatestEpisodes: vi.fn() }))
vi.mock('../record-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLiveRecords: vi.fn(),
  getPreviewAddresses: vi.fn(),
  getRecordAddresses: vi.fn(),
}))
// The query is replaced; the split into the next match and the results is the real one.
vi.mock('../matches', async (importOriginal) => ({ ...(await importOriginal<object>()), getMatchData: vi.fn() }))

const headlines: PublicItem[] = [
  {
    paywalled: false,
    publishedAt: new Date('2026-10-22T08:15:00Z'),
    sourceName: 'Testkrant',
    title: 'Heerenveen houdt Testclub op afstand',
    url: 'https://testkrant.test/heerenveen-testclub',
  },
  {
    paywalled: true,
    publishedAt: new Date('2026-10-21T12:05:00Z'),
    sourceName: 'Voorbeeldkrant, met dank aan de redactie',
    title: 'SC Heerenveen & de “jonge garde”: <b>zo gaat het verder</b>',
    url: 'https://voorbeeldkrant.test/jonge-garde',
  },
  {
    paywalled: false,
    publishedAt: new Date('2026-10-21T09:00:00Z'),
    sourceName: 'Testkrant',
    title: 'Trainer verwacht geen wijzigingen in de basis',
    url: 'https://testkrant.test/basis',
  },
]

// Made up, like the screen names. The moment of now is the afternoon of Friday 23 October 2026
// in the Netherlands.
const now = new Date('2026-10-23T13:40:00Z')

const discussions: PublicDiscussion[] = [
  {
    lastPostedAt: new Date('2026-10-23T11:28:21Z'),
    lastPostedBy: 'Buffon1',
    replyCount: 83,
    title: 'Wie wint er zondag?',
    url: 'https://forum.test/d/41-wie-wint-zondag',
  },
  {
    lastPostedAt: new Date('2026-10-21T19:45:00Z'),
    lastPostedBy: 'Tribunetijger',
    replyCount: 1,
    title: 'Nieuwe spits & <b>gezocht</b>',
    url: 'https://forum.test/d/37-nieuwe-spits-gezocht',
  },
  {
    lastPostedAt: new Date('2026-10-10T08:10:00Z'),
    lastPostedBy: null,
    replyCount: 0,
    title: 'Het stadion in de winter',
    url: 'https://forum.test/d/12-het-stadion-in-de-winter',
  },
]

/** A season without matches, a table or a page that was read: the importer has not run yet. */
const noMatchData: MatchData = {
  announcements: [],
  coaches: [],
  edited: false,
  groupStandings: [],
  matches: [],
  pages: [],
  season: '2026/27',
  standings: [],
}

async function render() {
  return renderToStaticMarkup(await HomePage())
}

/** The card with the discussions of the forum alone. */
async function renderDiscussions() {
  const html = await renderSidebar()
  const start = html.indexOf('<section class="hf-card" aria-labelledby="discussies">')

  return html.slice(start, html.indexOf('</section>', start) + '</section>'.length)
}

/** The start of the section with the cards beside the news, which has the name of its cards. */
const sidebarStart = '<section class="hf-page-section"'

/**
 * The news in the main column alone, without the podcasts under it and the section beside it,
 * closed with the main.
 */
async function renderMain() {
  const html = await render()

  return `${html.slice(0, html.indexOf('<div class="hf-page-cell" style="grid-area:podcasts">'))}</main>`
}

/** The section beside the news alone: the matches, the table, the forum and the games. */
async function renderSidebar() {
  const html = await render()

  return html.slice(html.indexOf(sidebarStart))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.mocked(getHeadlines).mockReset()
  vi.mocked(getNewestArticle).mockReset()
  vi.mocked(getNewestArticle).mockResolvedValue(undefined)
  vi.mocked(getDiscussions).mockReset()
  vi.mocked(getDiscussions).mockResolvedValue([])
  vi.mocked(getLatestEpisodes).mockReset()
  vi.mocked(getLatestEpisodes).mockResolvedValue([])
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue(noMatchData)
  vi.mocked(getPreviewAddresses).mockReset()
  vi.mocked(getPreviewAddresses).mockResolvedValue(new Map())
  vi.mocked(getRecordAddresses).mockReset()
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  vi.mocked(getLiveRecords).mockReset()
  vi.mocked(getLiveRecords).mockResolvedValue(new Set())
  // No game of Fans is open, unless a test says so (see the cards of the open games).
  vi.mocked(predictionMatches).mockReset()
  vi.mocked(predictionMatches).mockResolvedValue({ upcoming: [] })
  vi.mocked(findRatingWindow).mockReset()
  vi.mocked(findRatingWindow).mockResolvedValue({ state: 'none' })
  vi.mocked(fjouwerMatch).mockReset()
  vi.mocked(loadMonthQuiz).mockReset()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the homepage', () => {
  it('does not show a match that is drawn and has two possible opponents, also as the first to come', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      announcements: [
        {
          competition: 'KNVB Beker',
          dateText: '24 oktober 2026',
          home: true,
          kickoffAt: null,
          matchDate: '2026-10-24',
          opponent: "Excelsior '31 of N.E.C.",
          round: 'Achtste finale',
          stadium: null,
        },
      ],
    })

    const html = await render()

    expect(html).toContain('id="uitslag-en-programma"')
    expect(html).not.toContain('Excelsior')
    expect(html).not.toContain('Achtste finale')
  })

  it('has the keyword of the outside monitor in one piece', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    expectMonitorKeyword(renderToString(await HomePage()), 'Laatste nieuws', '/')
  })

  it('has one h1, for screen readers only, and an h2 for the news, the discussions, the matches, the table and the podcasts, and no heading for a day', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await render()

    // The logo in the header shows the name of the site, so the h1 is hidden from the eye, not
    // from a screen reader.
    expect(html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)).toEqual([
      '<h1 class="hf-heading-1 hf-visually-hidden">sc Heerenveen Fansite</h1>',
      '<h2 class="hf-heading-2" id="laatste-nieuws">Laatste nieuws</h2>',
      '<h2 class="hf-heading-2" id="nieuwste-podcasts">Nieuwste podcasts</h2>',
      '<h2 class="hf-heading-2" id="uitslag-en-programma">Wedstrijden</h2>',
      '<h2 class="hf-heading-2" id="stand-kort">Stand</h2>',
      '<h2 class="hf-heading-2" id="discussies">Nieuwste discussies</h2>',
    ])
  })

  it('is the one main of the page, with the h1 and the news in a card', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await render()

    expect(html.match(/<main/g)).toHaveLength(1)
    expect(html).toMatch(
      /^<main class="hf-page-main hf-page-main-grid"[^>]*><div class="hf-page-cell" style="grid-area:news"><h1 class="hf-heading-1 hf-visually-hidden">sc Heerenveen Fansite<\/h1><section class="hf-card" aria-labelledby="laatste-nieuws">.*<\/section><\/div><section class="hf-page-section" style="grid-area:side"/,
    )
  })

  it('puts the h2 and the headlines in the card, which takes its name from the h2', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await renderMain()
    const cards = html.match(/<section.*?<\/section>/g) ?? []

    expect(cards).toHaveLength(1)
    expect(cards[0]).toContain('<h2 class="hf-heading-2" id="laatste-nieuws">Laatste nieuws</h2>')
    expect(cards[0]?.match(/<li>/g)).toHaveLength(3)
    // The h1 is a cell of its own, outside the card.
    expect(cards[0]).not.toContain('<h1')
  })

  it('shows each headline as a link to the item at the source, with the day and the time before it and the source under it', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await render()

    expect(html).toMatch(
      new RegExp(
        '<li><div class="hf-news-item"><div class="hf-news-item-layout"><time class="hf-meta hf-news-item-time" dateTime="2026-10-22T08:15:00.000Z"><span aria-hidden="true">do</span><span class="hf-visually-hidden">donderdag</span> 10:15</time>' +
          '<div class="hf-news-item-body"><a class="hf-headline hf-news-item-headline" href="https://testkrant.test/heerenveen-testclub">Heerenveen houdt Testclub op afstand</a>' +
          '<p class="hf-meta hf-news-item-meta"><span>Testkrant</span><svg [^>]*aria-hidden="true"[^>]*>.*?</svg></p></div></div></div></li>',
      ),
    )
  })

  it('shows the short day and the time in Dutch time, with the full time in the time element', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await render()

    expect(timesOf(html)).toContainEqual({
      dateTime: '2026-10-21T12:05:00.000Z',
      heard: 'woensdag 14:05',
      seen: 'wo 14:05',
    })
    expect(timesOf(html)).toContainEqual({
      dateTime: '2026-10-21T09:00:00.000Z',
      heard: 'woensdag 11:00',
      seen: 'wo 11:00',
    })
  })

  it('shows the weekday and the date, with no time, for an item from before the last seven days, and the weekday and the time for the six days before today', async () => {
    vi.mocked(getHeadlines).mockResolvedValue([
      { ...headlines[0]!, publishedAt: new Date('2026-10-17T07:30:00Z') },
      { ...headlines[1]!, publishedAt: new Date('2026-10-16T12:05:00Z') },
      { ...headlines[2]!, publishedAt: new Date('2026-10-10T21:59:00Z') },
    ])

    const html = await render()

    expect(timesOf(html)).toContainEqual({
      dateTime: '2026-10-17T07:30:00.000Z',
      heard: 'zaterdag 09:30',
      seen: 'za 09:30',
    })
    expect(html).toContain('dateTime="2026-10-16T12:05:00.000Z">vr 16 okt</time>')
    expect(html).toContain('dateTime="2026-10-10T21:59:00.000Z">za 10 okt</time>')
  })

  it('puts "voor abonnees" in text with an item behind the paywall, and with no other item', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await render()

    expect(html.match(/voor abonnees/g)).toHaveLength(1)
    expect(html).toContain('<span>voor abonnees</span>')
    expect(html.indexOf('voor abonnees')).toBeGreaterThan(html.indexOf('jonge garde'))
    expect(html.indexOf('voor abonnees')).toBeLessThan(html.indexOf('Trainer verwacht'))
  })

  it('names the source as the query gives it, and shows the headline as the source published it', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await render()

    expect(html).toContain('<span>Voorbeeldkrant, met dank aan de redactie</span>')
    // Escaped, not parsed: the headline is text, also when a source puts tags in it.
    expect(html).toContain('SC Heerenveen &amp; de “jonge garde”: &lt;b&gt;zo gaat het verder&lt;/b&gt;')
    expect(html).not.toContain('<b>')
  })

  it('opens the links in the same tab', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    expect(await render()).not.toContain('target=')
  })

  it('shows the items in one list, in the order the query gives them, with no heading for a day', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await renderMain()

    expect(html.match(/<ul/g)).toHaveLength(1)
    expect(html).toContain('<ul role="list">')
    expect(html.match(/<li>/g)).toHaveLength(3)
    expect(html).not.toContain('<h3')
    expect(html.indexOf('Heerenveen houdt Testclub')).toBeLessThan(html.indexOf('jonge garde'))
    expect(html.indexOf('jonge garde')).toBeLessThan(html.indexOf('Trainer verwacht'))
  })

  it('shows nothing of a source but the headline, the link, the name, the day and time and the paywall', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await renderMain()

    expect(html).not.toMatch(/<(img|picture|iframe|video|audio|script|image|use)/)
    expect(html).not.toMatch(/(src|srcset|poster)=/)
    // The only svgs are our own icons, hidden from assistive technology: one for each item, for
    // a link to another site, and the arrow of the link to the archive.
    expect(html.match(/<svg /g)).toHaveLength(4)
    expect(html.match(/<svg [^>]*aria-hidden="true"/g)).toHaveLength(4)
    // The only addresses are the links of the items and the link to the archive.
    expect([...html.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)).toEqual([
      'https://testkrant.test/heerenveen-testclub',
      'https://voorbeeldkrant.test/jonge-garde',
      'https://testkrant.test/basis',
      '/nieuws',
    ])
  })

  it('has no text under the news about the sources, nor a link to them, and the old text is gone', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await renderMain()

    expect(html).not.toContain('Welke media we volgen')
    expect(html).not.toContain('Onze bronnen')
    expect(html).not.toContain('href="/bronnen"')
    expect(html).not.toContain('Binnenkort meer')
  })

  it('links to the news archive under the headlines, in the card, and nowhere else', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await renderMain()

    expect(withoutIcons(html)).toMatch(/<\/ul><p><a href="\/nieuws">Al het nieuws<\/a><\/p><\/section><\/div><\/main>$/)
    expect(html.match(/href="\/nieuws"/g)).toHaveLength(1)
  })

  it('draws an arrow to the right behind "Al het nieuws", hidden from screen readers', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await renderMain()
    const link = html.match(/<a href="\/nieuws">.*?<\/a>/)?.[0] ?? ''

    expect(link).toContain('<path d="M2.5 8h11"></path><path d="M9 3.5 13.5 8 9 12.5"></path>')
    expect(link).toContain('aria-hidden="true"')
    expect(link.replace(/<[^>]*>/g, '')).toBe('Al het nieuws')
  })

  it('keeps the link to the archive when there is no news yet, like the card of the podcasts', async () => {
    vi.mocked(getHeadlines).mockResolvedValue([])

    expect(withoutIcons(await renderMain())).toContain(
      '<p>We hebben nog geen nieuws gevonden. Kijk straks nog eens.</p><p><a href="/nieuws">Al het nieuws</a></p></section>',
    )
  })

  it('says how many headlines the card has and how many days they cover, right under the heading', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const html = await renderMain()

    // The oldest of the three is 52 hours and 40 minutes old, so 3 days.
    expect(html).toContain(
      '<h2 class="hf-heading-2" id="laatste-nieuws">Laatste nieuws</h2><p class="hf-meta">3 artikelen over de laatste 3 dagen</p><ul',
    )
  })

  it('has no count line when there is no news yet', async () => {
    vi.mocked(getHeadlines).mockResolvedValue([])

    expect(await renderMain()).not.toContain('over de laatste')
  })

  it('tells visitors there is no news yet, without a heading for a day', async () => {
    vi.mocked(getHeadlines).mockResolvedValue([])

    const html = await renderMain()

    expect(html).toContain('<h2 class="hf-heading-2" id="laatste-nieuws">Laatste nieuws</h2>')
    expect(html).toContain('<p>We hebben nog geen nieuws gevonden. Kijk straks nog eens.</p>')
    expect(html.match(/<section/g)).toHaveLength(1)
    expect(html).not.toContain('<h3')
    expect(html).not.toContain('<ul')
  })

  it('titles the page with the name of the site, describes it and lets search engines in', async () => {
    vi.stubEnv('SITE_ENV', 'acceptance')
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    const metadata = await generateMetadata()

    expect(metadata).toMatchObject({
      alternates: { canonical: 'https://acc.sc.heerenveen.org/' },
      description: 'Alles over sc Heerenveen op één plek: koppen, wedstrijden en spelers, voor fans door fans.',
      openGraph: { title: 'sc Heerenveen Fansite', url: 'https://acc.sc.heerenveen.org/' },
    })
    expect(metadata).not.toHaveProperty('title')
    expect(metadata).not.toHaveProperty('robots')
  })
})

describe('the headlines of the homepage', () => {
  beforeEach(() => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)
  })

  it('asks for the headlines once, whatever the address says: older news is for the archive', async () => {
    await render()

    expect(getHeadlines).toHaveBeenCalledExactlyOnceWith()
  })

  it('has no button, no form and no number for more headlines', async () => {
    const html = await render()

    expect(html).not.toContain('<button')
    expect(html).not.toContain('<form')
    expect(html).not.toContain('Laad')
    expect(html).not.toContain('name="nieuws"')
    expect(html).not.toContain('<script')
  })

  it('has the homepage itself as canonical address, and lets search engines in', async () => {
    vi.stubEnv('SITE_ENV', 'acceptance')

    const metadata = await generateMetadata()

    expect(metadata).toMatchObject({
      alternates: { canonical: 'https://acc.sc.heerenveen.org/' },
      openGraph: { url: 'https://acc.sc.heerenveen.org/' },
    })
    expect(metadata).not.toHaveProperty('robots')
  })
})

const episodes: PublicEpisode[] = [
  {
    durationSeconds: 2944,
    episodeNumber: 16,
    publishedAt: new Date('2026-10-22T10:00:00Z'),
    seasonNumber: 9,
    sourceDomain: 'podcast.test',
    sourceName: 'Testpodcast',
    title: 'Aflevering 12 & <b>de winterstop</b>',
    url: 'https://testpodcast.test/e/12',
  },
  {
    durationSeconds: 4320,
    episodeNumber: null,
    publishedAt: new Date('2026-10-16T10:00:00Z'),
    seasonNumber: null,
    sourceDomain: 'podcast.test',
    sourceName: 'Proefpodcast',
    title: 'Aflevering 11',
    url: 'https://proefpodcast.test/e/11',
  },
  {
    durationSeconds: null,
    episodeNumber: null,
    publishedAt: new Date('2026-10-15T13:40:00Z'),
    seasonNumber: null,
    sourceDomain: 'podcast.test',
    sourceName: 'Testpodcast',
    title: 'Aflevering 1',
    url: 'https://testpodcast.test/e/1',
  },
]

/** The block of podcasts alone, under the news in the main column. */
async function renderEpisodes() {
  const html = await render()
  const start = html.indexOf('<section class="hf-card" aria-labelledby="nieuwste-podcasts">')

  return html.slice(start, html.indexOf('</section>', start) + '</section>'.length)
}

describe('the podcast episodes on the homepage', () => {
  beforeEach(() => {
    vi.mocked(getHeadlines).mockResolvedValue([])
  })

  it('puts the block in the main column under the news, named by its h2, with the link to all podcasts under the list', async () => {
    vi.mocked(getLatestEpisodes).mockResolvedValue(episodes)

    const html = await render()

    expect(html).toContain(
      '</section></div><div class="hf-page-cell" style="grid-area:podcasts"><section class="hf-card" aria-labelledby="nieuwste-podcasts">',
    )
    expect(html.indexOf('laatste-nieuws')).toBeLessThan(html.indexOf('nieuwste-podcasts'))
    expect(html.indexOf('nieuwste-podcasts')).toBeLessThan(html.indexOf(sidebarStart))
    expect(await renderEpisodes()).toMatch(
      /^<section class="hf-card" aria-labelledby="nieuwste-podcasts"><h2 class="hf-heading-2" id="nieuwste-podcasts">Nieuwste podcasts<\/h2><ul role="list">.*<\/ul><p><a href="\/nieuws\/podcasts">Alle <span class="hf-icon-word">podcast<span class="hf-icon-tail">s<svg [^>]*class="hf-icon"[^>]*>.*?<\/svg><\/span><\/span><\/a><\/p><\/section>$/,
    )
  })

  it('draws an arrow to the right behind "Alle podcasts", hidden from screen readers, and no icon for the external link', async () => {
    const html = await renderEpisodes()
    const link = html.match(/<a href="\/nieuws\/podcasts">.*?<\/a>/)?.[0] ?? ''

    expect(link).toContain('<path d="M2.5 8h11"></path><path d="M9 3.5 13.5 8 9 12.5"></path>')
    expect(link).toContain('aria-hidden="true"')
    expect(link.replace(/<[^>]*>/g, '')).toBe('Alle podcasts')
  })

  it('names YouTube at an episode that we read from YouTube, and at no other', async () => {
    vi.mocked(getLatestEpisodes).mockResolvedValue([
      { ...episodes[0]!, sourceDomain: 'www.youtube.com' },
      ...episodes.slice(1),
    ])

    expect((await renderEpisodes()).match(/<span>YouTube<\/span>/g)).toHaveLength(1)
  })

  it('shows each episode as a link to its page at the maker, with the name of the podcast', async () => {
    vi.mocked(getLatestEpisodes).mockResolvedValue(episodes)

    const html = await renderEpisodes()

    expect(html.match(/<li>/g)).toHaveLength(3)
    expect(html).toContain('href="https://testpodcast.test/e/12"')
    expect(html).toContain('Testpodcast')
    expect(html).toContain('Proefpodcast')
  })

  it('shows a weekday and the time for this week, and the weekday and the date before that', async () => {
    vi.mocked(getLatestEpisodes).mockResolvedValue(episodes)

    const html = await renderEpisodes()

    expect(seen(html)).toContain('do 12:00')
    expect(heard(html)).toContain('donderdag 12:00')
    expect(html).toContain('vr 16 okt')
    expect(html).toContain('do 15 okt')
  })

  it('shows the season, the number and the duration of an episode after the name, for what the feed gave', async () => {
    vi.mocked(getLatestEpisodes).mockResolvedValue(episodes)

    const html = await renderEpisodes()

    expect(html).toContain('<span>seizoen 9, aflevering 16</span>')
    expect(html).toContain('<span>49 min</span>')
    expect(html).toContain('<span>1 uur 12 min</span>')
    expect(html.match(/aflevering \d+/g)).toHaveLength(1)
    expect(html.match(/ min<|uur<\/span>/g)).toHaveLength(2)
  })

  it('shows a title as text, escaped', async () => {
    vi.mocked(getLatestEpisodes).mockResolvedValue(episodes)

    const html = await renderEpisodes()

    expect(html).toContain('Aflevering 12 &amp; &lt;b&gt;de winterstop&lt;/b&gt;')
    expect(html).not.toContain('<b>de winterstop')
  })

  it('shows nothing of an episode but the title, the link, the name and the time', async () => {
    vi.mocked(getLatestEpisodes).mockResolvedValue(episodes)

    const html = await renderEpisodes()

    expect(html).not.toMatch(/<img|<audio|<iframe|\.mp3/)
  })

  it('says there are no episodes in the last 8 days, with the link to all podcasts under it', async () => {
    const html = await renderEpisodes()

    expect(withoutIcons(html)).toContain(
      '<p>We hebben de laatste 8 dagen geen podcastafleveringen gevonden.</p><p><a href="/nieuws/podcasts">Alle podcasts</a></p>',
    )
  })

  it('shows only the episodes of the last 8 days: 7 days and exactly 8 days are in, 8 days and a minute and 9 days are out', async () => {
    const at = (title: string, ago: number) => ({
      durationSeconds: null,
      episodeNumber: null,
      publishedAt: new Date(now.getTime() - ago),
      seasonNumber: null,
      sourceDomain: 'podcast.test',
      sourceName: 'Testpodcast',
      title,
      url: `https://testpodcast.test/e/${title}`,
    })
    const day = 24 * 60 * 60 * 1000

    vi.mocked(getLatestEpisodes).mockResolvedValue([
      at('zeven', 7 * day),
      at('acht', 8 * day),
      at('acht-en-een-minuut', 8 * day + 60 * 1000),
      at('negen', 9 * day),
    ])

    const html = await renderEpisodes()

    expect(html.match(/<li>/g)).toHaveLength(2)
    expect(html).toContain('e/zeven')
    expect(html).toContain('e/acht"')
    expect(html).not.toContain('acht-en-een-minuut')
    expect(html).not.toContain('e/negen')
  })

  it('says there are none in the last 8 days when every episode is older, with the link under it', async () => {
    vi.mocked(getLatestEpisodes).mockResolvedValue([{ ...episodes[0]!, publishedAt: new Date('2026-10-10T10:00:00Z') }])

    const html = await renderEpisodes()

    expect(html).not.toContain('<li>')
    expect(withoutIcons(html)).toContain('<p>We hebben de laatste 8 dagen geen podcastafleveringen gevonden.</p>')
    expect(html).toContain('href="/nieuws/podcasts"')
  })

  it('shows the error page when only the episodes can not be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getHeadlines).mockResolvedValue(headlines)
    vi.mocked(getLatestEpisodes).mockRejectedValue(new Error('Failed query'))

    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Er ging iets mis</h1>'])
    expect(html).not.toContain('Nieuwste podcasts')
  })
})

describe('the discussions in the sidebar of the homepage', () => {
  beforeEach(() => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)
    vi.mocked(getDiscussions).mockResolvedValue(discussions)
  })

  it('puts the block in the sidebar beside the news, named by its h2', async () => {
    const html = await render()

    expect(html).not.toContain('<aside')
    expect(html.match(/<section class="hf-page-section"/g)).toHaveLength(1)
    expect(html.indexOf('laatste-nieuws')).toBeLessThan(html.indexOf(sidebarStart))
    expect(withoutIcons(await renderSidebar())).toMatch(
      /^<section class="hf-page-section" style="grid-area:side" aria-label="De wedstrijden, de stand en het forum"><section class="hf-card hf-card-soft" aria-labelledby="uitslag-en-programma">.*<\/section><section class="hf-card hf-card-soft" aria-labelledby="stand-kort">.*<\/section><section class="hf-card" aria-labelledby="discussies"><h2 class="hf-heading-2" id="discussies">Nieuwste discussies<\/h2><ul role="list">.*<\/ul><p><a href="https:\/\/forum.heerenveen.org">Naar het forum <span class="hf-visually-hidden">\(externe site\)<\/span><\/a><\/p><\/section><\/section><\/main>$/,
    )
  })

  it('shows each discussion as a link to the forum with the replies, the last poster and the time', async () => {
    const html = await renderDiscussions()

    expect(html.match(/<li>/g)).toHaveLength(3)
    expect(html).toContain(
      '<a class="hf-headline hf-discussion-item-title" href="https://forum.test/d/41-wie-wint-zondag">Wie wint er zondag?</a>',
    )
    expect(html).toContain('<span>83 reacties</span>')
    expect(html).toContain(
      '<span>laatst Buffon1</span> <span aria-hidden="true">·</span> <time dateTime="2026-10-23T11:28:21.000Z">13:28</time>',
    )
  })

  it('shows today as the time alone, the days before as the weekday and the time, and older ones as the weekday and the date', async () => {
    const html = await renderDiscussions()

    expect(html).toContain('<time dateTime="2026-10-23T11:28:21.000Z">13:28</time>')
    expect(timesOf(html)).toContainEqual({
      dateTime: '2026-10-21T19:45:00.000Z',
      heard: 'woensdag 21:45',
      seen: 'wo 21:45',
    })
    expect(html).toContain('<time dateTime="2026-10-10T08:10:00.000Z">za 10 okt</time>')
  })

  it('writes "1 reactie" and "0 reacties", and only the time when the last poster is not known', async () => {
    const html = await renderDiscussions()

    expect(html).toContain('<span>1 reactie</span>')
    expect(html).toContain('<span>0 reacties</span>')
    expect(html).toContain('<span>laatst</span> <time dateTime="2026-10-10T08:10:00.000Z">')
  })

  it('shows a title as text, escaped, and the addresses as our database has them', async () => {
    const html = await renderDiscussions()

    expect(html).toContain('Nieuwe spits &amp; &lt;b&gt;gezocht&lt;/b&gt;')
    expect(html).not.toContain('<b>')
    expect([...html.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)).toEqual([
      'https://forum.test/d/41-wie-wint-zondag',
      'https://forum.test/d/37-nieuwe-spits-gezocht',
      'https://forum.test/d/12-het-stadion-in-de-winter',
      'https://forum.heerenveen.org',
    ])
    expect(html).not.toContain('target=')
  })

  it('draws the icon for a link to another site behind "Naar het forum", hidden from screen readers', async () => {
    const html = await renderDiscussions()
    const link = html.match(/<a href="https:\/\/forum\.heerenveen\.org">.*?<\/a>/)?.[0] ?? ''

    expect(link).toMatch(
      /^<a href="[^"]*">Naar het <span class="hf-icon-word">foru<span class="hf-icon-tail">m<svg aria-hidden="true" class="hf-icon"/,
    )
    expect(link).toContain('<path d="M9.5 2.5h4v4"></path>')
    expect(link.replace(/<[^>]*>/g, '')).toBe('Naar het forum (externe site)')
    expect(html.match(/<svg /g)).toHaveLength(1)
  })

  it('loads nothing from the forum: no image, avatar, frame or script, and only links', async () => {
    const html = withoutIcons(await renderDiscussions())

    expect(html).not.toMatch(/<(img|picture|iframe|video|audio|script|image|use|svg|link|source)/)
    expect(html).not.toMatch(/(src|srcset|poster)=/)
  })

  it('shows the screen name as text, with no link', async () => {
    const html = await renderDiscussions()

    expect(html).not.toMatch(/<a [^>]*>[^<]*(Buffon1|Tribunetijger)/)
    expect(html.match(/<a /g)).toHaveLength(discussions.length + 1)
  })

  it('says there are no discussions yet, with the link to the forum under it', async () => {
    vi.mocked(getDiscussions).mockResolvedValue([])

    const html = withoutIcons(await renderDiscussions())

    expect(html).toContain('<h2 class="hf-heading-2" id="discussies">Nieuwste discussies</h2>')
    expect(html).toContain('<p>We hebben nog geen discussies van het forum.</p>')
    expect(html).not.toContain('<ul')
    expect(html.indexOf('nog geen discussies')).toBeLessThan(html.indexOf('Naar het forum'))
    expect(html).toContain(
      '<a href="https://forum.heerenveen.org">Naar het forum <span class="hf-visually-hidden">(externe site)</span></a>',
    )
  })

  it('shows the discussions when there is no news', async () => {
    vi.mocked(getHeadlines).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen nieuws gevonden.')
    expect(html).toContain('Wie wint er zondag?')
  })
})

describe('the card with the newest article of the editors', () => {
  const article = {
    intro: 'Wij zijn de redactie van de Fansite & <b>dit</b> is wie we zijn.',
    publishedAt: new Date('2026-10-25T08:00:00Z'),
    slug: 'dit-zijn-wij',
    title: 'Dit zijn wij <i>allemaal</i>',
  }

  beforeEach(() => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)
  })

  it('puts the card at the top of the main column, above the news, after the h1', async () => {
    vi.mocked(getNewestArticle).mockResolvedValue(article)

    const html = await renderMain()

    expect(html).toMatch(
      /^<main class="hf-page-main hf-page-main-grid"[^>]*><div class="hf-page-cell" style="grid-area:article"><h1 [^>]*>sc Heerenveen Fansite<\/h1><section class="hf-card hf-card-warm hf-article-card" aria-labelledby="[^"]+">.*?<\/section><\/div><div class="hf-page-cell" style="grid-area:news"><section class="hf-card" aria-labelledby="laatste-nieuws">/,
    )
    expect(html.indexOf('Van de redactie')).toBeLessThan(html.indexOf('Laatste nieuws'))
  })

  it('has the h2 "Van de redactie" and the title as an h3 with a link to the page of the article', async () => {
    vi.mocked(getNewestArticle).mockResolvedValue(article)

    const html = withoutIcons(await renderMain())

    expect(html).toMatch(/<h2 class="hf-heading-2" id="[^"]+">Van de redactie<\/h2>/)
    expect(html).toContain(
      '<h3 class="hf-heading-3 hf-article-card-title hf-space-end-xs"><a href="/redactie/dit-zijn-wij">Dit zijn wij &lt;i&gt;allemaal&lt;/i&gt;</a></h3>',
    )
  })

  it('shows the date, the intro and the link "Lees verder", as text', async () => {
    vi.mocked(getNewestArticle).mockResolvedValue(article)

    const html = withoutIcons(await renderMain())

    expect(html).toContain('<time dateTime="2026-10-25">25 oktober 2026</time>')
    expect(html).toContain('Wij zijn de redactie van de Fansite &amp; &lt;b&gt;dit&lt;/b&gt; is wie we zijn.')
    expect(html).toContain(
      '<a aria-label="Lees verder over Dit zijn wij &lt;i&gt;allemaal&lt;/i&gt;" href="/redactie/dit-zijn-wij">Lees verder</a>',
    )
  })

  it('leaves the card out when there is no published article', async () => {
    vi.mocked(getNewestArticle).mockResolvedValue(undefined)

    const html = await render()

    expect(html).not.toContain('Van de redactie')
    expect(html).not.toContain('/redactie/')
  })

  it('does not count in the headlines: the news is asked for and shown as before', async () => {
    vi.mocked(getNewestArticle).mockResolvedValue(article)

    const html = await render()

    expect(getHeadlines).toHaveBeenCalledExactlyOnceWith()
    expect(html.match(/class="hf-news-item"/g)).toHaveLength(headlines.length)
  })

  it('shows the news without the card, and logs why, when only the article can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getNewestArticle).mockRejectedValue(new Error('Failed query: select 1', { cause: new Error('boom') }))

    const html = await render()

    expect(html).toContain('Laatste nieuws')
    expect(html).not.toContain('Van de redactie')
    expect(error).toHaveBeenCalledExactlyOnceWith(
      'Could not read the newest article for the homepage: Failed query: select 1 (boom)',
    )
  })
})

describe('the homepage when the database can not be read', () => {
  const failure = new Error('Failed query: select 1\nparams: geheim', {
    cause: new Error('connect ECONNREFUSED 127.0.0.1:3306'),
  })

  beforeEach(() => {
    vi.mocked(getHeadlines).mockRejectedValue(failure)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  it('shows the error page in the HTML, with a way back to the homepage', async () => {
    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Er ging iets mis</h1>'])
    expect(html).toContain('<a href="/">Probeer het opnieuw</a>')
    expect(html).not.toContain('Laatste nieuws')
    expect(html).not.toContain('We hebben nog geen nieuws gevonden')
  })

  it('titles the page Er ging iets mis and keeps it out of the search engines', async () => {
    expect(await generateMetadata()).toEqual({
      robots: { index: false },
      title: { absolute: 'Er ging iets mis' },
    })
  })

  it('shows the error page when only the discussions can not be read', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)
    vi.mocked(getDiscussions).mockRejectedValue(failure)

    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Er ging iets mis</h1>'])
    expect(html).not.toContain('Nieuwste discussies')
    expect(await generateMetadata()).toEqual({
      robots: { index: false },
      title: { absolute: 'Er ging iets mis' },
    })
  })

  it('writes the reason to the log, without the values of the query', async () => {
    await render()

    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      'Could not read the headlines, discussions and episodes for the homepage: Failed query: select 1 (connect ECONNREFUSED 127.0.0.1:3306)',
    )
  })
})

/** The card with the matches alone. */
async function renderMatchesCard() {
  const html = await renderSidebar()
  const start = html.indexOf('<section class="hf-card hf-card-soft" aria-labelledby="uitslag-en-programma">')

  return html.slice(start, html.indexOf('<section class="hf-card hf-card-soft" aria-labelledby="stand-kort">'))
}

/** The card with the table alone, the last of the sidebar. */
async function renderStandingsCard() {
  const html = await renderSidebar()

  return html.slice(html.indexOf('<section class="hf-card hf-card-soft" aria-labelledby="stand-kort">'))
}

describe('the matches and the table in the sidebar of the homepage', () => {
  beforeEach(() => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)
    vi.mocked(getDiscussions).mockResolvedValue(discussions)
    vi.mocked(getMatchData).mockResolvedValue(matchData)
  })

  it('always asks for the current season, whatever season the visitor looked at on the matches page', async () => {
    await render()

    expect(getMatchData).toHaveBeenCalledOnce()
    // No season in the call: getMatchData then gives the current one.
    expect(vi.mocked(getMatchData).mock.calls[0]).toEqual([])
  })

  it('puts the two cards at the top of the sidebar, above the discussions, and after the news', async () => {
    const html = await render()

    expect(html.indexOf('laatste-nieuws')).toBeLessThan(html.indexOf('uitslag-en-programma'))
    expect(html.indexOf('uitslag-en-programma')).toBeLessThan(html.indexOf('stand-kort'))
    expect(html.indexOf('stand-kort')).toBeLessThan(html.indexOf('discussies'))
    expect(html.indexOf('nieuwste-podcasts')).toBeLessThan(html.indexOf('uitslag-en-programma'))
    expect(html).not.toContain('<aside')
    expect(html.match(/<section class="hf-page-section"/g)).toHaveLength(1)
    expect(html.lastIndexOf('<section')).toBe(html.indexOf('<section class="hf-card" aria-labelledby="discussies">'))
  })

  it('shows the previous and the next match in one list of two, the previous first, with no h3', async () => {
    const html = await renderMatchesCard()

    expect(html.match(/<h3/g)).toBeNull()
    expect(html.match(/<ul/g)).toHaveLength(1)
    expect(html.match(/class="hf-match"/g)).toHaveLength(2)
    expect(html.indexOf('Tweede ronde')).toBeLessThan(html.indexOf('Speelronde 10'))
    expect(html).not.toContain('Speelronde 9')
    // The played match has the competition, the round and the day in its first line.
    expect(html).toMatch(
      /hf-match-when"><span class="hf-match-part">KNVB Beker<\/span> <span aria-hidden="true">·<\/span> <span class="hf-match-part">Tweede ronde<\/span> <span aria-hidden="true">·<\/span> <span class="hf-match-part"><time[^>]*>20 okt 2026<\/time>/,
    )
    expect(html).not.toMatch(/<span>(?:Thuis|Uit)<\/span>/)
    expect(html).not.toContain('Uitgesteld')
    expect(html).toContain('20 okt 2026')
    expect(html).toContain('wo 28 okt 19:45')
  })

  it('shows a match of the play-offs as the previous match, with its competition and round', async () => {
    const [first, second, third, cup, ...rest] = matchData.matches

    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [
        first!,
        second!,
        third!,
        {
          ...cup!,
          competition: 'Play-offs Conference League',
          opponent: 'FC Voorbeeld',
          round: 'Halve finale',
        },
        ...rest,
      ],
    })

    const html = await renderMatchesCard()

    expect(html).toContain(
      'Play-offs Conference League</span> <span aria-hidden="true">·</span> <span class="hf-match-part">Halve finale',
    )
    expect(html.indexOf('Halve finale')).toBeLessThan(html.indexOf('Speelronde 10'))
    expect(html).not.toContain('KNVB Beker')
  })

  describe('a match that has begun and has no result', () => {
    // The Tweede ronde of the cup, played on 20 October, is taken as a match with no result.
    const withoutResult = () => {
      const [first, second, third, cup, ...rest] = matchData.matches

      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [
          first!,
          second!,
          third!,
          { ...cup!, goals: [], goalsAgainst: null, goalsFor: null, status: 'scheduled' },
          ...rest,
        ],
      })
    }

    it('is the previous match, with the sentence, and the next match is still the next one', async () => {
      withoutResult()
      const html = await renderMatchesCard()

      expect(html.match(/class="hf-match"/g)).toHaveLength(2)
      expect(html.indexOf('Tweede ronde')).toBeLessThan(html.indexOf('Speelronde 10'))
      expect(html).toContain('Gegevens nog niet beschikbaar')
      expect(html).toContain('di 20 okt 20:45')
      expect(html).toContain('wo 28 okt 19:45')
      expect(html.match(/Gegevens nog niet beschikbaar/g)).toHaveLength(1)
    })

    it('has the sentence as a line of its own and not in a result', async () => {
      withoutResult()
      const html = await renderMatchesCard()

      expect(html).toMatch(/<p class="hf-meta hf-match-missing">Gegevens nog niet beschikbaar<\/p>/u)
      expect(html).not.toContain('hf-match-win')
      expect(html).not.toContain('hf-match-loss')
    })

    it('shows only the time while the match is less than two hours old', async () => {
      withoutResult()
      vi.setSystemTime(new Date('2026-10-20T19:30:00Z'))
      const html = await renderMatchesCard()

      expect(html).toContain('Tweede ronde')
      expect(html).not.toContain('Gegevens nog niet beschikbaar')
    })

    it('shows the result and no sentence once the result is in', async () => {
      vi.mocked(getMatchData).mockResolvedValue(matchData)
      const html = await renderMatchesCard()

      expect(html).not.toContain('Gegevens nog niet beschikbaar')
    })
  })

  it('shows only the next match when nothing is played yet', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.filter((match) => match.status === 'scheduled'),
    })

    const html = await renderMatchesCard()

    expect(html.match(/class="hf-match"/g)).toHaveLength(1)
    expect(html).toContain('Speelronde 10')
  })

  it('shows only the previous match when none is left to play, such as at the end of the season', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.filter((match) => match.status === 'played'),
    })

    const html = await renderMatchesCard()

    expect(html.match(/class="hf-match"/g)).toHaveLength(1)
    expect(html).toContain('Tweede ronde')
  })

  it('links the matches card to /wedstrijden with a name of its own, and the table to the table on that page', async () => {
    const matches = withoutIcons(await renderMatchesCard())
    const standings = withoutIcons(await renderStandingsCard())

    expect(matches).toContain('<p><a href="/wedstrijden">Alle wedstrijden</a></p>')
    expect(standings).toContain('<p><a href="/wedstrijden#stand">De volledige stand</a></p>')
  })

  it('shows three clubs of the table, sc Heerenveen in the middle, with the real positions and its row marked', async () => {
    const html = await renderStandingsCard()

    expect(html).toContain('<caption class="hf-visually-hidden">Stand op 18 oktober 2026</caption>')
    expect(html.match(/<th scope="row">[^<]*/g)).toEqual([
      '<th scope="row">Demo Boys',
      '<th scope="row">sc Heerenveen',
      '<th scope="row">Testdorp FC',
    ])
    expect(html.match(/<td class="hf-numeric hf-rank">\d/g)).toEqual([
      '<td class="hf-numeric hf-rank">1',
      '<td class="hf-numeric hf-rank">2',
      '<td class="hf-numeric hf-rank">3',
    ])
    expect(html.match(/<th class="hf-numeric" scope="col">/g)).toHaveLength(3)
    expect(html).not.toContain('role="region"')
    expect(html.match(/class="hf-highlight hf-standings-table-own"/g)).toHaveLength(1)
    expect(withoutIcons(html)).toContain('<span title="Punten"><span class="hf-visually-hidden">punten</span></span>')
    expect(html).not.toContain('hf-bar-legend')
  })

  it('has the columns position, played and points in the table, in the headers and in the row of sc Heerenveen', async () => {
    const html = await renderStandingsCard()
    const head = html.slice(html.indexOf('<thead>'), html.indexOf('</thead>'))
    const ours = html.slice(
      html.indexOf('hf-standings-table-own'),
      html.indexOf('</tr>', html.indexOf('hf-standings-table-own')),
    )

    expect([...head.matchAll(/<span class="hf-visually-hidden">([^<]*)<\/span>/g)].map((match) => match[1])).toEqual([
      'positie',
      'gespeeld',
      'punten',
    ])
    expect([...ours.matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map((match) => match[1])).toEqual(['2', '2', '6'])
    expect(html).not.toContain('class="hf-bar ')
  })

  it('shows only three clubs of a longer table, with sc Heerenveen in the middle', async () => {
    const [first, ours, other] = matchData.standings

    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      standings: [first!, other!, ours!, ...['Vier', 'Vijf', 'Zes'].map((club) => ({ ...other!, club }))].map(
        (row, index) => ({ ...row, position: index + 1 }),
      ),
    })

    const html = await renderStandingsCard()

    expect(html.match(/<th scope="row">[^<]*/g)).toEqual([
      '<th scope="row">Testdorp FC',
      '<th scope="row">sc Heerenveen',
      '<th scope="row">Vier',
    ])
  })

  it('keeps the parts of a card in the fixed order: the heading, the content, the link and the credit', async () => {
    const matches = withoutIcons(await renderMatchesCard())
    const standings = withoutIcons(await renderStandingsCard())

    for (const [card, link, credit] of [
      [matches, 'Alle wedstrijden', undefined],
      [standings, 'De volledige stand', 'hf-sources-disclosure'],
    ] as const) {
      const places = ['</h2>', card.includes('<table') ? '</table>' : '</ul>', link, credit]
        .filter((part) => part !== undefined)
        .map((part) => card.indexOf(part))

      expect(places.every((place) => place > -1)).toBe(true)
      expect(places).toEqual([...places].sort((a, b) => a - b))
    }
  })

  it('has the credit for the two cards under the table alone, and nothing more: the full credit is on /wedstrijden', async () => {
    const matches = await renderMatchesCard()
    const standings = await renderStandingsCard()

    expect(matches).not.toContain('hf-sources-disclosure')
    expect(standings).toContain('<p class="hf-meta hf-sources-disclosure">Wedstrijden en stand: Wikipedia</p>')
    expect(standings).not.toContain('CC BY-SA')
    expect(standings).not.toContain('wikipedia.org')
  })

  it('shows the credit with a programme and no table', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, standings: [] })

    expect(await renderStandingsCard()).toContain('Wedstrijden en stand: Wikipedia')
  })

  it('leaves the referee out of the line of the previous match, as Uitslagen on the page does', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.map((match) => ({ ...match, referee: 'Pieter Maquette' })),
    })

    const html = await renderMatchesCard()

    expect(html.slice(0, html.indexOf('Speelronde 10'))).not.toContain('Pieter Maquette')
  })

  it('ends the line of the next match with the referee too, when Wikipedia names him before the match', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.map((match) =>
        match.status === 'scheduled' ? { ...match, referee: 'Pieter Maquette' } : match,
      ),
    })

    const html = await renderMatchesCard()
    const next = html.slice(html.indexOf('Proefstad SV'))

    expect(html.match(/Pieter Maquette/g)).toHaveLength(1)
    expect(next).toContain('<span class="hf-match-part">Pieter Maquette</span>')
  })

  it('makes the line of the next match the link to its Voorbeschouwing, and the previous match has none', async () => {
    vi.mocked(getPreviewAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 10', '/wedstrijden/2026-27/2026-10-28-proefstad-sv']]),
    )

    const html = await renderMatchesCard()
    const next = html.slice(html.indexOf('hf-match-link') - 20)

    expect(next).toContain('href="/wedstrijden/2026-27/2026-10-28-proefstad-sv"')
    expect(next).toContain('<span>Proefstad SV</span><span class="hf-visually-hidden">, voorbeschouwing</span></a>')
    expect(html.match(/, voorbeschouwing</g)).toHaveLength(1)
    expect(html).not.toMatch(/>Voorbeschouwing</)
  })

  it('has no link when the addresses can not be read, and logs why', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getPreviewAddresses).mockRejectedValue(new Error('Failed query: select 1'))

    const html = await renderMatchesCard()

    expect(html).toContain('Proefstad SV')
    expect(html).not.toContain('Voorbeschouwing')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the pages of the matches'))
  })

  it('makes the line of the previous match the link to its page, like the page Wedstrijden does', async () => {
    vi.mocked(getRecordAddresses).mockResolvedValue(
      new Map([['KNVB Beker|Tweede ronde', '/wedstrijden/2026-27/2026-10-20-bekerstad']]),
    )

    const html = await renderMatchesCard()
    const previous = html.slice(0, html.indexOf('Speelronde 10'))

    expect(previous).toContain('href="/wedstrijden/2026-27/2026-10-20-bekerstad"')
    expect(html.match(/hf-match-link/g)).toHaveLength(1)
  })

  it('draws a match with the same lines as the page Wedstrijden: the top of Programma and of Uitslagen', async () => {
    const { next, previous } = overviewOf(matchData.matches, now)
    const addresses = new Map([[`${previous!.competition}|${previous!.round}`, '/wedstrijden/2026-27/x']])
    const draw = (matches: PublicMatch[], withCompetition: boolean) =>
      renderToStaticMarkup(
        <MatchLines matches={matches} now={now} recordAddresses={addresses} withCompetition={withCompetition} />,
      )

    vi.mocked(getRecordAddresses).mockResolvedValue(addresses)

    const html = await renderMatchesCard()

    // The homepage keeps the competition on the line, the page has it in the heading.
    expect(html).toContain(
      draw([previous!], true)
        .replace(/^<ul[^>]*>|<\/ul>$/g, '')
        .replace(/<\/?li>/g, ''),
    )
    expect(html).toContain(
      draw([next!], true)
        .replace(/^<ul[^>]*>|<\/ul>$/g, '')
        .replace(/<\/?li>/g, ''),
    )
  })

  it('names a live match "live verslag" for a screen reader, as the page does', async () => {
    const [first, second, third, cup, ...rest] = matchData.matches
    const key = `${cup!.competition}|${cup!.round}`

    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [
        first!,
        second!,
        third!,
        { ...cup!, goals: [], goalsAgainst: null, goalsFor: null, status: 'scheduled' },
        ...rest,
      ],
    })
    vi.mocked(getRecordAddresses).mockResolvedValue(new Map([[key, '/wedstrijden/2026-27/x']]))
    vi.mocked(getLiveRecords).mockResolvedValue(new Set([key]))

    expect(await renderMatchesCard()).toContain('live verslag')
  })

  it('shows the card with plain lines, and logs why, when the addresses of the pages can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getRecordAddresses).mockRejectedValue(new Error('Failed query: select 1'))

    const html = await renderMatchesCard()

    expect(html).toContain('Proefstad SV')
    expect(html).not.toContain('hf-match-link')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the pages of the matches'))
  })

  it('has nothing under the clubs of the next match but the lines the page Programma has', async () => {
    const html = await renderMatchesCard()

    expect(html).not.toContain('Vorige keer')
    expect(html).not.toContain('Vorm ')
  })

  it('says in a sentence for visitors that there is no programme or table yet, with no credit', async () => {
    vi.mocked(getMatchData).mockResolvedValue(noMatchData)

    const matches = await renderMatchesCard()
    const standings = await renderStandingsCard()

    expect(matches).toContain('<p>We hebben het programma nog niet gevonden. Kijk straks nog eens.</p>')
    expect(standings).toContain('<p>We hebben de stand nog niet gevonden. Kijk straks nog eens.</p>')
    expect(matches).not.toContain('Bron: Wikipedia')
    expect(standings).not.toContain('Bron: Wikipedia')
  })

  it('shows the rest of the homepage, and logs why, when only the matches can not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.stubEnv('SITE_ENV', 'production')
    vi.mocked(getMatchData).mockRejectedValue(new Error('Failed query: select 1', { cause: new Error('boom') }))

    const html = await render()

    expect(html).toContain('Laatste nieuws')
    expect(html).toContain('Nieuwste discussies')
    expect(html).not.toContain('uitslag-en-programma')
    expect(html).not.toContain('stand-kort')
    expect(error).toHaveBeenCalledExactlyOnceWith(
      'Could not read the matches and the table for the homepage: Failed query: select 1 (boom)',
    )
    expect(await generateMetadata()).not.toHaveProperty('robots')
  })

  it('asks the matches for the homepage only once, and not again for the title', async () => {
    await render()

    expect(getMatchData).toHaveBeenCalledTimes(1)
  })

  it('loads nothing from another domain: no image, script or frame', async () => {
    const html = (await renderMatchesCard()) + (await renderStandingsCard())

    expect(html).not.toMatch(/<(?:img|script|iframe|link)\b/u)
  })
})

describe('the line under the table in the sidebar of the homepage', () => {
  const lacking = (kickoff: string): PublicMatch => ({
    ...matchData.matches[3]!,
    goals: [],
    goalsAgainst: null,
    goalsFor: null,
    kickoffAt: new Date(kickoff),
    matchDate: kickoff.slice(0, 10),
    round: 'Derde ronde',
    status: 'scheduled',
  })
  const withMatch = (added: PublicMatch) =>
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [...matchData.matches, added] })

  beforeEach(() => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)
    vi.mocked(getDiscussions).mockResolvedValue(discussions)
  })

  it('says the data is not up to date, in the meta style, when a match has no result two hours after its kick-off', async () => {
    withMatch(lacking('2026-10-22T18:45:00Z'))
    const html = await renderStandingsCard()

    expect(html.match(/Gegevens nog niet bijgewerkt/g)).toHaveLength(1)
    expect(html).toContain(
      '<p class="hf-meta hf-text-missing" data-hf-card-share-skip="">Gegevens nog niet bijgewerkt</p>',
    )
  })

  it('puts the line straight under the table and above the link to the full table', async () => {
    withMatch(lacking('2026-10-22T18:45:00Z'))
    const html = withoutIcons(await renderStandingsCard())
    const places = ['</table>', 'Gegevens nog niet bijgewerkt', 'De volledige stand'].map((part) => html.indexOf(part))

    expect(places.every((place) => place >= 0)).toBe(true)
    expect(places).toEqual([...places].sort((a, b) => a - b))
  })

  it('says nothing within the two hours of the kick-off, or when every result is there', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.filter((match) => match.status === 'played'),
    })
    expect(await renderStandingsCard()).not.toContain('Gegevens nog niet bijgewerkt')

    withMatch(lacking('2026-10-23T12:00:00Z'))
    expect(await renderStandingsCard()).not.toContain('Gegevens nog niet bijgewerkt')
  })

  it('does not put the line in the card with the matches, which has its own sentence per match', async () => {
    withMatch(lacking('2026-10-22T18:45:00Z'))

    expect(await renderMatchesCard()).not.toContain('Gegevens nog niet bijgewerkt')
  })

  it('has no line in a card without a table, whatever the matches say', async () => {
    withMatch(lacking('2026-10-22T18:45:00Z'))
    vi.mocked(getMatchData).mockResolvedValue({
      ...(await getMatchData()),
      standings: [],
    })

    expect(await renderStandingsCard()).not.toContain('Gegevens nog niet bijgewerkt')
  })
})

describe('the cards of the open games on the homepage', () => {
  const match = {
    clubSlug: 'fc-twente',
    competition: 'Eredivisie' as const,
    dateText: null,
    home: true,
    id: 1,
    kickoffAt: new Date('2026-10-24T14:45:00Z'),
    matchDate: '2026-10-24',
    opponent: 'FC Twente',
    round: '10',
    season: '2026/27',
    status: 'scheduled' as const,
  }

  beforeEach(() => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)
    vi.mocked(getMatchData).mockResolvedValue(matchData)
    vi.mocked(predictionMatches).mockReset()
    vi.mocked(predictionMatches).mockResolvedValue({ next: match, upcoming: [match] })
    vi.mocked(fjouwerMatch).mockReset()
    vi.mocked(fjouwerMatch).mockResolvedValue(match)
    vi.mocked(findRatingWindow).mockReset()
    vi.mocked(findRatingWindow).mockResolvedValue({
      closesAt: new Date('2026-10-24T14:45:00Z'),
      coach: null,
      match: { ...match, extraTime: false, goalsAgainst: 0, goalsFor: 1, status: 'played' },
      players: [],
      startsAt: new Date('2026-10-18T12:30:00Z'),
      state: 'open',
    })
    vi.mocked(loadMonthQuiz).mockReset()
    vi.mocked(loadMonthQuiz).mockResolvedValue({
      id: 1,
      intro: '',
      month: 10,
      questions: [],
      version: 'a',
      year: 2026,
    })
  })

  it('shows a card for each game under the forum, in order, without reading the visitor', async () => {
    const html = withoutIcons(await renderSidebar())
    const cards = html.slice(html.indexOf('<div class="hf-open-game-cards hf-cards">'))

    expect(html.indexOf('discussies')).toBeLessThan(html.indexOf('hf-open-game-cards'))
    expect([...cards.matchAll(/<h2 [^>]*>(.*?)<\/h2>/g)].map(([, name]) => name)).toEqual([
      'Foarsizzing',
      'Útblinker',
      'Fjouwer',
      'Fankwis',
    ])
    expect(cards).toContain('aria-label="Voorspel de uitslag van sc Heerenveen – FC Twente"')
    expect(cards).toContain('aria-label="Doe de test van oktober"')
    expect(html).toContain('aria-label="De wedstrijden, de stand, het forum en de spellen"')
    expect(html).not.toContain('fans-heading')
  })

  it('leaves the podcasts above the matches, which gives a phone the order of the code', async () => {
    const html = await render()
    const places = ['laatste-nieuws', 'nieuwste-podcasts', 'uitslag-en-programma', 'stand-kort', 'discussies']
      .map((id) => html.indexOf(id))
      .concat(html.indexOf('hf-open-game-cards'))

    expect(places).toEqual([...places].sort((a, b) => a - b))
  })

  it('leaves out a game that can not be read and keeps the others', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(findRatingWindow).mockRejectedValue(new Error('Failed query'))

    const html = await renderSidebar()

    expect(html).toContain('hf-card-game-prognose')
    expect(html).not.toContain('hf-card-game-uitblinker')
    expect(log).toHaveBeenCalledOnce()
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('is not on the homepage, with five cards or more', async () => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)

    expect((await render()).match(/<h2 /g)?.length).toBeGreaterThanOrEqual(5)
    expect(Shortcuts()).toBeNull()
  })
})

describe('the line about a part of the homepage that can not be read (#2449)', () => {
  beforeEach(() => {
    vi.mocked(getHeadlines).mockResolvedValue(headlines)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  it('is not there when everything is read', async () => {
    expect(await oneRequest(render)).not.toContain('Een deel van deze pagina')
    expect(console.error).not.toHaveBeenCalled()
  })

  it('stands once under the heading, before the first card, and goes when the reading works again', async () => {
    vi.mocked(getMatchData).mockRejectedValue(new Error('connect ECONNREFUSED'))
    vi.mocked(getNewestArticle).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await oneRequest(render)

    expect(html.split(failedPartLine)).toHaveLength(2)
    expect(html).toContain(`</h1>${failedPartLine}<section`)
    expect(console.error).toHaveBeenCalledTimes(2)

    vi.mocked(getMatchData).mockResolvedValue(noMatchData)
    vi.mocked(getNewestArticle).mockResolvedValue(undefined)

    expect(await oneRequest(render)).not.toContain('Een deel van deze pagina')
  })
})
