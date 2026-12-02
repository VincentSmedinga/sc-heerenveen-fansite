import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch, SquadPerson } from '#src/all-time-players'

import {
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
  getPersonTraits,
  getSquadLevels,
  getSquadPeople,
} from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { matchSeasons, sourcePages } from '#src/test-opponents'
import { withoutIcons } from '#src/without-icons'

import PlayersHistoryPage, { generateMetadata } from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
  getMatchSource: vi.fn(),
  getPersonSeasons: vi.fn(),
  getPersonTraits: vi.fn(),
  getSquadLevels: vi.fn(),
  getSquadPeople: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

type Goal = AllTimeMatch['goals'][number]

const goal = (personId: number, familyName: string, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: familyName,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId,
  personSlug: null,
  player: familyName,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

const match = (season: string, goals: Goal[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  goals,
  goalsAgainst: 0,
  goalsFor: goals.length,
  home: true,
  matchDate: `${season.slice(0, 4)}-09-12`,
  opponent: 'FC Proef',
  round: 'Speelronde 1',
  season,
  status: 'played',
  ...options,
})

// Een scores in 1998/99 in the league, Twee in 2003/04 in the cup, and in the current season
// Een again. The cup goals count too: the page counts every competition.
const matches: AllTimeMatch[] = [
  match('1998/99', [goal(1, 'Een'), goal(1, 'Een')]),
  match('2003/04', [goal(2, 'Twee')], { competition: 'KNVB Beker' }),
  match('2026/27', [goal(1, 'Een')]),
]

const person = (personId: number, givenName: string, familyName: string): SquadPerson & { personId: number } => ({
  familyName,
  familyNamePrefix: null,
  givenName,
  personId,
  slug: null,
})

// Een stayed in 1998/99, 2003/04 (after leaving) and 2026/27, Twee for two seasons in a row,
// Drie for one. Somebody who was never in a squad has a country and is not counted.
const personSeasons = new Map([
  [1, ['1998/99', '2003/04', '2026/27']],
  [2, ['2003/04', '2004/05']],
  [3, ['2004/05']],
])
const squadPeople = new Map([
  [1, person(1, 'Pier', 'Een')],
  [2, person(2, 'Pier', 'Twee')],
  [3, person(3, 'Pier', 'Drie')],
])
const traits = new Map([
  [1, { country: 'NL', line: null }],
  [2, { country: 'NL', line: null }],
  [3, { country: 'DK', line: null }],
  [9, { country: 'BR', line: null }],
])
// The squad of 2003/04 is probably not complete.
const levels = new Map([
  ['1998/99', 'bijna'],
  ['2003/04', 'deels'],
  ['2004/05', 'compleet'],
  ['2026/27', 'compleet'],
] as const)

const render = async () => withoutIcons(renderToStaticMarkup(await PlayersHistoryPage()))

/** The text of a card, from its heading to the next card, without the markup. */
const cardOf = (html: string, id: string) => {
  const start = html.indexOf(`aria-labelledby="${id}"`)
  const next = html.indexOf('aria-labelledby=', start + 1)

  return html
    .slice(start, next === -1 ? undefined : next)
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
}

const keyFiguresOf = (html: string) =>
  [...html.matchAll(/<li class="hf-card hf-key-figure"[^>]*>(.*?)<\/li>/gs)].map(([, item]) =>
    item!
      .replaceAll(/<[^>]*>/g, ' ')
      .replaceAll(/\s+/g, ' ')
      .replaceAll(' ,', ',')
      .trim(),
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllTimeMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getMatchSource).mockResolvedValue('wikipedia')
  vi.mocked(getPersonSeasons).mockResolvedValue(personSeasons)
  vi.mocked(getPersonTraits).mockResolvedValue(traits)
  vi.mocked(getSquadLevels).mockResolvedValue(levels)
  vi.mocked(getSquadPeople).mockResolvedValue(squadPeople)
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('Historie of the players, /spelers/historie', () => {
  it('has the heading Historie as its only heading of level 1, and no choice and no bar to jump to a card', async () => {
    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Historie</h1>'])
    // No season picker, no switch between the competitions, no link that keeps a competition.
    expect(html).not.toContain('<form')
    expect(html).not.toContain('<select')
    expect(html).not.toContain('Welke wedstrijden')
    expect(html).not.toContain('competitie=')
    expect(html).not.toContain('Op deze pagina')
  })

  it('has the four key figures, over all seasons', async () => {
    expect(keyFiguresOf(await render())).toEqual([
      '3 spelers sinds 1998/99, in de selectie van een seizoen',
      '4 seizoenen, met een selectie',
      '2 landen, waar de spelers vandaan komen',
      '3 seizoenen: de langste tijd bij de club, van één speler',
    ])
  })

  it('counts the seasons of the longest stay, not a stretch of seasons in a row', async () => {
    vi.mocked(getPersonSeasons).mockResolvedValue(new Map([[1, ['1998/99', '2003/04', '2026/27']]]))

    expect(keyFiguresOf(await render())[3]).toBe('3 seizoenen: de langste tijd bij de club, van één speler')
  })

  it('leaves out the countries, and Herkomst door de jaren says so, when we know the country of nobody', async () => {
    vi.mocked(getPersonTraits).mockResolvedValue(new Map())

    const html = await render()

    expect(cardOf(html, 'herkomst-door-de-jaren')).toContain(
      'Herkomst door de jaren We kennen het land van de spelers van de selectie nog niet.',
    )
    expect(html).not.toContain('hf-bar-chart')
    expect(keyFiguresOf(html)).toEqual([
      '3 spelers sinds 1998/99, in de selectie van een seizoen',
      '4 seizoenen, met een selectie',
      '3 seizoenen: de langste tijd bij de club, van één speler',
    ])
  })

  it('has Herkomst door de jaren across, Clubtopscorer per seizoen in the first column and Meeste seizoenen in de selectie, soft, in the second', async () => {
    const html = await render()

    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'herkomst-door-de-jaren',
      'clubtopscorer-per-seizoen',
      'meeste-seizoenen-in-de-selectie',
    ])
    expect(html).toContain('aria-label="De clubtopscorer van elk seizoen"')
    expect(html).toContain('aria-label="De spelers met de meeste seizoenen"')
    expect(html.indexOf('id="clubtopscorer-per-seizoen"')).toBeLessThan(html.indexOf('style="grid-area:side"'))
    expect(html.indexOf('id="meeste-seizoenen-in-de-selectie"')).toBeGreaterThan(html.indexOf('style="grid-area:side"'))
    // Two columns as wide as each other.
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-equal)')
    // Only Meeste seizoenen in de selectie is soft.
    expect(html.match(/hf-card-soft/g)).toHaveLength(1)
    expect(html.indexOf('hf-card-soft')).toBeGreaterThan(html.indexOf('style="grid-area:side"'))
  })

  it('says that Clubtopscorer per seizoen counts every match, in the line of data under the table and not under the heading', async () => {
    const card = cardOf(await render(), 'clubtopscorer-per-seizoen')

    expect(card).toContain('In alle wedstrijden')
    expect(card.indexOf('In alle wedstrijden')).toBeGreaterThan(card.indexOf('Pier Een'))
    expect(card.indexOf('De clubtopscorer van 3 seizoenen')).toBeLessThan(card.indexOf('Seizoen'))
    // The cup goal of Twee counts, so a season that only the cup has is a row.
    expect(card).toContain('Pier Twee')
  })

  it('links each row of Clubtopscorer per seizoen to Doelpunten of its season, without a choice of competition', async () => {
    const html = await render()

    expect(html).toContain('href="/spelers/doelpunten/1998-99"')
    expect(html).toContain('href="/spelers/doelpunten/2003-04"')
    // The current season is the page of Doelpunten itself.
    expect(html).toContain('href="/spelers/doelpunten"')
    expect(html).not.toMatch(/\/cijfers/)
    expect(html).not.toMatch(/href="\/spelers\/doelpunten[^"]*\?/)
  })

  it('has the card Meeste seizoenen in de selectie with the line that says what it counts', async () => {
    const card = cardOf(await render(), 'meeste-seizoenen-in-de-selectie')

    expect(card).toContain('Pier Een')
    expect(card).toContain('Een speler die wegging en terugkwam, telt elk seizoen één keer.')
  })

  it('has Herkomst door de jaren across the page, white, with a bar per season and its numbers as text', async () => {
    const html = await render()
    const card = cardOf(html, 'herkomst-door-de-jaren')

    expect(html).toContain(
      '<div class="hf-page-cell" style="grid-area:full"><section class="hf-card" aria-labelledby="herkomst-door-de-jaren">',
    )
    expect(html.indexOf('id="herkomst-door-de-jaren"')).toBeLessThan(html.indexOf('style="grid-area:main"'))
    // The sentence above the chart: the first season, and the highest share of a complete
    // squad.
    expect(card).toContain(
      'Het aandeel buitenlandse spelers in de selectie, per seizoen. In 1998/99 was geen van de 1 speler buitenlands, in 2004/05 1 van de 2.',
    )
    expect(card.indexOf('In 1998/99')).toBeLessThan(card.indexOf('Gearceerd'))
    // A bar for each of the four seasons with a squad, the one of 2003/04 hatched.
    const chart = html.slice(html.indexOf('class="hf-bar-chart'), html.indexOf('Gearceerd'))

    expect(chart.match(/class="hf-bar-chart-slot"/g)).toHaveLength(4)
    expect(chart.match(/hf-bar-chart-bar-hatched/g)).toHaveLength(1)
    expect(card).toContain('Gearceerd: een seizoen waarvan de selectie waarschijnlijk niet compleet is. 1 van de 4.')
    // Every season in the table behind the fold, the newest first, with a footnote at 2003/04.
    expect(card).toContain('Toon de cijfers per seizoen')
    expect(card).toMatch(/2026\/27 1 0 0% .*2004\/05 2 1 50% .*2003\/04 .*2 0 0% .*1998\/99 1 0 0%/)
    expect(card).toContain('De selectie is waarschijnlijk niet compleet.')
    // We know the country of every player, so there is no line of data.
    expect(card).not.toContain('kennen we het land niet')
  })

  it("says in the line of data of how many players we don't know the country, and counts them in neither number", async () => {
    vi.mocked(getPersonTraits).mockResolvedValue(new Map([[3, { country: 'DK', line: null }]]))

    const card = cardOf(await render(), 'herkomst-door-de-jaren')

    expect(card).toContain('Van 2 van de 3 spelers kennen we het land niet.')
    expect(card).toMatch(/2004\/05 1 1 100%/)
  })

  it('has the credit of the sources under the cards', async () => {
    const html = await render()

    expect(html.indexOf('hf-wikipedia-credit')).toBeGreaterThan(html.indexOf('id="meeste-seizoenen-in-de-selectie"'))
  })

  it('leaves out Clubtopscorer per seizoen when no scorer is known, and keeps the squad card and the figures', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    const html = await render()

    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'herkomst-door-de-jaren',
      'meeste-seizoenen-in-de-selectie',
    ])
    expect(keyFiguresOf(html)).toHaveLength(4)
  })

  it('shows the heading and one sentence, and no figures and no card, without a player', async () => {
    vi.mocked(getPersonSeasons).mockResolvedValue(new Map())

    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Historie</h1>'])
    expect(html).toContain('We hebben nog geen spelers.')
    expect(keyFiguresOf(html)).toEqual([])
    expect(html).not.toContain('<h2')
  })

  it('shows the error page in the HTML, and logs the reason, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllTimeMatches).mockRejectedValue(new Error('geen verbinding'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/spelers/historie"')
    expect(error).toHaveBeenCalledWith('Could not read the players for /spelers/historie: geen verbinding')
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Historie sinds 1990/91')
    expect(metadata.description).toContain('sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/historie')
  })
})
