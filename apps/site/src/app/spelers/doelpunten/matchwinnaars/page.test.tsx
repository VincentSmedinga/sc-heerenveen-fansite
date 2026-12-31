import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'

import { wikipediaSource } from '#src/match-sources'
import {
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
  getRecordSeasons,
} from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getRecordAddresses } from '#src/record-data'
import { matchSeasons, sourcePages } from '#src/test-opponents'
import { withoutIcons } from '#src/without-icons'

import Route, { generateMetadata } from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
  getMatchSource: vi.fn(),
  getPersonSeasons: vi.fn(),
  getRecordSeasons: vi.fn(),
}))
vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn() }))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

type Goal = AllTimeMatch['goals'][number]

const personOf = (familyName: string) => [...familyName].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)

const goal = (familyName: string, minute: number, options: Partial<Goal> = {}): Goal => ({
  minute,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: familyName,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId: personOf(familyName),
  personSlug: null,
  player: familyName,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

/** A win by one goal to nil unless the goals or the options say otherwise. */
const match = (date: string, goals: Goal[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  extraTime: false,
  goals,
  goalsAgainst: 0,
  goalsFor: goals.length,
  home: true,
  matchDate: date,
  neutral: false,
  opponent: 'FC Proef',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 1',
  season: '1998/99',
  stadium: null,
  status: 'played',
  ...options,
})

const matches: AllTimeMatch[] = [
  // Proefman decided three wins, in three competitions, the newest away with a penalty.
  match('1998-10-03', [goal('Proefman', 20)], { opponent: 'Nepstad SV' }),
  match('2005-04-22', [goal('Proefman', 90, { penalty: true, stoppageMinutes: 2 })], {
    competition: 'KNVB Beker',
    home: false,
    opponent: 'Testdorp FC',
    round: 'Kwartfinale',
    season: '2004/05',
  }),
  match('2002-09-18', [goal('Proefman', 33)], { competition: 'UEFA Cup', opponent: 'Proef United', season: '2002/03' }),
  // Bakker and Zandstra decided one each, so they share the second place.
  match('2000-10-07', [goal('Zandstra', 5)], { season: '2000/01' }),
  match('2001-10-07', [goal('Bakker', 6)], { season: '2001/02' }),
  // A draw decides nothing, and a win whose scorer we don't know counts for nobody.
  match('2001-11-07', [goal('Acker', 7)], { goalsAgainst: 1, season: '2001/02' }),
  match('2003-11-07', [], { goalsFor: 1, season: '2003/04' }),
]

const render = async (searchParams: Record<string, string | string[] | undefined> = {}) =>
  withoutIcons(renderToStaticMarkup(await Route({ searchParams: Promise.resolve(searchParams) })))

const text = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

/** The names of the players, in the order of their rows. */
const playersOf = (html: string) => [...html.matchAll(/<th scope="row">(.*?)<\/th>/g)].map(([, name]) => text(name!))

const explanation = 'De matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd.'

/**
 * The items of the lists under the rows as the eye reads them: the match, and under it the day,
 * the competition and the minute of the goal that decided it, without what only a screen reader
 * gets.
 */
const winsOf = (html: string) =>
  [...html.matchAll(/<li>(<span class="hf-short-match">.*?)<\/li>/g)].map(([, item]) =>
    text(item!.replaceAll(/<span class="hf-visually-hidden">[^<]*<\/span>|<!-- -->/g, '')).replaceAll('\u00a0', ' '),
  )

const backLinkOf = (html: string) =>
  /<div class="hf-page-back"[^>]*><p><a href="([^"]*)"[^>]*>(.*?)<\/a>/.exec(html)?.slice(1) ?? []

const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllTimeMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getMatchSource).mockResolvedValue(wikipediaSource)
  vi.mocked(getPersonSeasons).mockResolvedValue(new Map([[personOf('Proefman'), ['1998/99', '2004/05']]]))
  vi.mocked(getRecordSeasons).mockResolvedValue([])
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/doelpunten/matchwinnaars', () => {
  it('has the heading as its only heading, the line with the explanation and the number of players, and a link back to the card', async () => {
    const html = await render()

    expect(html.match(/<h[1-6]/g)).toEqual(['<h1'])
    expect(html).toContain('<h1 class="hf-heading-1">Matchwinnaars sinds 1990/91</h1>')
    expect(text(html)).toContain(`${explanation} 3 spelers deden dat.`)
    expect(backLinkOf(html).map(text)).toEqual(['/spelers/doelpunten/alle#matchwinnaars', 'Doelpunten'])
  })

  it('has a row for every player, with the years, and a shared place once', async () => {
    const html = await render()

    expect(playersOf(html)).toEqual(['Pier Proefman 1998–2005', 'Pier Bakker –', 'Pier Zandstra –'])
    expect(html).toContain('<th class="hf-top-scorers-years-column" scope="col">Jaren</th>')
    expect(html).toContain('zeges beslist')
    expect(html).toContain('gedeeld 2')
    expect(html).toContain(
      '<caption class="hf-visually-hidden">De spelers die zeges van sc Heerenveen beslisten sinds 1998/99, in alle competities, met de jaren bij de club</caption>',
    )
  })

  it('has every win under its player, the newest first, with the match, the day, the competition and the goal', async () => {
    const html = await render()

    expect(winsOf(html).slice(0, 3)).toEqual([
      'Testdorp FC uit 0–1 22 apr 2005 · KNVB Beker · 90+2’ str.',
      'Proef United thuis 1–0 18 sep 2002 · UEFA Cup · 33’',
      'Nepstad SV thuis 1–0 3 okt 1998 · Eredivisie · 20’',
    ])
    expect(winsOf(html)).toHaveLength(5)
    expect(html).toContain('aria-label="De zeges die Pier Proefman besliste"')
    expect(html).toContain('str. strafschop')
    // The server sends every row, closed, and no button.
    expect([...html.matchAll(/<tr class="hf-top-scorers-panel" hidden=""/g)]).toHaveLength(3)
    expect(html).not.toContain('<button')
  })

  it('links a match with a page, and a player with a page', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      match('2005-04-22', [goal('Proefman', 10, { personSlug: 'pier-proefman' })], { season: '2004/05' }),
    ])
    vi.mocked(getMatchSeasons).mockResolvedValue([...matchSeasons, '2004/05'])
    vi.mocked(getRecordAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 1', '/wedstrijden/2004-05/2005-04-22-fc-proef']]),
    )

    const html = await render()

    expect(html).toContain('href="/spelers/pier-proefman"')
    expect(html).toContain('href="/wedstrijden/2004-05/2005-04-22-fc-proef"')
    expect(text(html)).toContain('1 speler deed dat.')
  })

  it('says under the table how many wins we can’t follow, and how many an own goal of the opponent decided', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      ...matches,
      match('2004-11-07', [goal('Eigen', 8, { ownGoal: true })], { season: '2004/05' }),
    ])

    const html = await render()

    expect(text(html)).toContain(
      'Van 1 van de 7 zeges met één doelpunt verschil weten we niet of er een matchwinnaar was.',
    )
    expect(text(html)).toContain('Bij 1 zege was een eigen doelpunt van de tegenstander beslissend.')
  })

  it('counts the chosen competition, with the choice on the way back', async () => {
    const cup = await render({ competitie: 'beker' })

    expect(playersOf(cup)).toEqual(['Pier Proefman 1998–2005'])
    expect(winsOf(cup)).toHaveLength(1)
    expect(text(cup)).toContain('1 speler deed dat.')
    expect(backLinkOf(cup)[0]).toBe('/spelers/doelpunten/alle?competitie=beker#matchwinnaars')
    expect(cup).toContain('hf-page-toolbar')
  })

  it.each([
    // A cup match that was drawn: the choice is there, a win in it is not.
    ['no win was by one goal', { goalsAgainst: 1 }, 'Geen zege had een matchwinnaar.'],
    [
      'we cannot follow a win by one goal',
      { goalsAgainst: 1, goalsFor: 2 },
      'Van geen enkele zege kennen we de matchwinnaar.',
    ],
  ])('keeps the link back, the switch and the explanation and says so when %s', async (_, options, sentence) => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      ...matches.filter((item) => item.competition !== 'KNVB Beker'),
      match('2006-01-07', [goal('Proefman', 1)], { competition: 'KNVB Beker', ...options }),
    ])

    const html = await render({ competitie: 'beker' })

    // Only a win we cannot follow gets a line under the sentence.
    expect(html).toContain(`<div class="hf-card"><p>${sentence}</p>`)
    expect(html).not.toContain('<table')
    expect(html).not.toContain('deden dat')
    expect(text(html)).toContain(explanation)
    expect(backLinkOf(html)[0]).toBe('/spelers/doelpunten/alle?competitie=beker#matchwinnaars')
  })

  it('still says that an own goal of the opponent decided, when no player of ours decided a win', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      ...matches.filter((item) => item.competition !== 'KNVB Beker'),
      match('2006-01-07', [goal('Eigen', 8, { ownGoal: true })], { competition: 'KNVB Beker' }),
    ])

    const html = await render({ competitie: 'beker' })

    expect(text(html)).toContain('Geen zege had een matchwinnaar.')
    expect(text(html)).toContain('Bij 1 zege was een eigen doelpunt van de tegenstander beslissend.')
    expect(html).not.toContain('<table')
  })

  it('says that we have no results without a played match, and has no switch', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen uitslagen.')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('hf-page-toolbar')
  })

  it('credits the source under the card', async () => {
    const html = await render()

    expect(html.lastIndexOf('</table>')).toBeLessThan(html.indexOf('Wikipedia'))
  })

  it('is "niet gevonden" for a choice of competition that is not known, or given twice', async () => {
    expect(await digestOf(render({ competitie: 'onzin' }))).toContain('404')
    expect(await digestOf(render({ competitie: ['beker', 'beker'] }))).toContain('404')
  })

  it('shows the error page in the HTML, and logs the reason, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllTimeMatches).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/spelers/doelpunten/matchwinnaars"')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('/spelers/doelpunten/matchwinnaars'))
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description with the source and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Matchwinnaars sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/doelpunten/matchwinnaars')
    expect(metadata.description).toContain('Bron: Wikipedia')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })
})
