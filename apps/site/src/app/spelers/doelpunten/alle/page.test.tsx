import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'

import {
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonBirthDates,
  getPersonSeasons,
  getPersonTraits,
  getReportSeasons,
} from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getReportAddresses } from '#src/report-data'
import { getSeasonReportFigures } from '#src/season-report-figures'
import { matchSeasons, sourcePages } from '#src/test-opponents'
import { withoutIcons } from '#src/without-icons'

import AllSeasonsPlayerGoalsPage, { generateMetadata } from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
  getMatchSource: vi.fn(),
  getPersonBirthDates: vi.fn(),
  getPersonSeasons: vi.fn(),
  getPersonTraits: vi.fn(),
  getReportSeasons: vi.fn(),
}))
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn() }))
vi.mock('#src/season-report-figures', () => ({ getSeasonReportFigures: vi.fn(), seasonHasReports: vi.fn() }))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

type Goal = AllTimeMatch['goals'][number]

const goal = (player: string, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: player,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId: [...player].reduce((sum, letter) => sum + letter.charCodeAt(0), 0),
  personSlug: null,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

const match = (season: string, goals: Goal[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  extraTime: false,
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
  home: true,
  matchDate: `${season.slice(0, 4)}-09-12`,
  neutral: false,
  opponent: 'FC Proef',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 1',
  season,
  status: 'played',
  ...options,
})

/** Twelve scorers with 12 down to 1 goals, so there are places beyond the first ten. */
const manyScorers = Array.from({ length: 12 }, (_, round) =>
  match(
    '1998/99',
    Array.from({ length: 12 - round }, (_, index) => goal(`Speler${String.fromCharCode(65 + index)}`)),
    { matchDate: `1998-09-${String(round + 1).padStart(2, '0')}`, round: `Speelronde ${round + 20}` },
  ),
)

const matches: AllTimeMatch[] = [
  ...manyScorers,
  match('2003/04', [goal('Drie'), goal('Drie'), goal('Drie', { penalty: true }), goal('Eigen', { ownGoal: true })]),
  // A match with a score and no scorers: we don't know them.
  match('2000/01', [], { goalsFor: 2 }),
  match('2001/02', [goal('Beker')], { competition: 'KNVB Beker' }),
]

const render = async (searchParams: Record<string, string | string[] | undefined> = {}) =>
  withoutIcons(renderToStaticMarkup(await AllSeasonsPlayerGoalsPage({ searchParams: Promise.resolve(searchParams) })))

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

/** The digest of the error that `notFound()` throws, which Next.js answers. */
const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllTimeMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getMatchSource).mockResolvedValue('wikipedia')
  vi.mocked(getPersonBirthDates).mockResolvedValue(new Map())
  vi.mocked(getPersonSeasons).mockResolvedValue(new Map())
  vi.mocked(getReportSeasons).mockResolvedValue([])
  vi.mocked(getReportAddresses).mockResolvedValue(new Map())
  vi.mocked(getPersonTraits).mockResolvedValue(new Map())
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page with all seasons, /spelers/doelpunten/alle', () => {
  it('has the heading Doelpunten and a picker that has Alle seizoenen first and chosen', async () => {
    const html = await render()
    const options = [...html.matchAll(/<option value="([^"]+)"( selected="")?>/g)].map(([, value, selected]) => [
      value,
      selected !== undefined,
    ])

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Doelpunten</h1>'])
    expect(options[0]).toEqual(['alle', true])
    expect(html).toMatch(/<form [^>]*action="\/spelers\/doelpunten\/kies"/)
  })

  it('has the cards Doelpuntenmakers and Records van spelers in the main column and Meerdere doelpunten and Strafschopnemers in the side column, and none without a goal to show', async () => {
    const html = await render()

    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'doelpuntenmakers',
      'matchwinnaars',
      'records-van-spelers',
      'meerdere-doelpunten',
      'strafschopnemers',
    ])
    expect(html.indexOf('id="records-van-spelers"')).toBeLessThan(html.indexOf('style="grid-area:side"'))
    expect(html.indexOf('id="meerdere-doelpunten"')).toBeGreaterThan(html.indexOf('style="grid-area:side"'))
    expect(html).not.toContain('topscorers-sinds-1990-91')
    expect(html).not.toContain('hf-heading-alias')
    expect(html).toContain('<th class="hf-top-scorers-years-column" scope="col">Jaren</th>')
    expect(html).toContain('De top 10 van 14 spelers die scoorden sinds 1998/99')
    expect(html).not.toContain('per-linie')
    expect(html).not.toContain('Op deze pagina')
  })

  it('reads no match reports and has none of the cards or lines that come from them, and keeps its own columns (#2311)', async () => {
    const html = await render()

    expect(getSeasonReportFigures).not.toHaveBeenCalled()
    expect(html).not.toMatch(/aria-labelledby="(?:assists|betrokken|minuten-per-doelpunt|invallers-die-scoorden)"/)
    expect(html).not.toContain('hebben we geen opstellingen')
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-side)')
    expect(html).toContain('benut')
  })

  it('ends the card Doelpuntenmakers with a link to the page of all scorers, with their number and the choice', async () => {
    const card = (html: string) => {
      const start = html.indexOf('aria-labelledby="doelpuntenmakers"')

      return html.slice(start, html.indexOf('aria-labelledby="matchwinnaars"'))
    }
    const link = (html: string) => /<a href="([^"]*)"[^>]*>(Alle .*?)<\/a>/.exec(card(html))
    const linkText = (html: string) => link(html)?.[2]?.replaceAll(/<[^>]*>/g, '')
    const all = await render()

    expect(link(all)?.[1]).toBe('/spelers/doelpunten/doelpuntenmakers')
    expect(linkText(all)).toBe('Alle 14 doelpuntenmakers')
    // The last line of the card, which the image of the card leaves out.
    expect(card(all)).toMatch(
      /<div data-hf-card-share-skip="" class="hf-contents"><p><a [^>]*>(?:(?!<\/a>).)*<\/a><\/p><\/div><\/section>/,
    )
    // The card shows the first ten places, the tenth shared by two, and not the 14 players.
    expect(card(all)).not.toContain('Toon')
    expect(card(all).match(/<tr>/g)).toHaveLength(1 + 11)

    const league = await render({ competitie: 'eredivisie' })

    expect(link(league)?.[1]).toBe('/spelers/doelpunten/doelpuntenmakers?competitie=eredivisie')
  })

  it('ends the card Matchwinnaars with a link to the page of every match winner, and has no block of matches', async () => {
    const card = (html: string) => {
      const start = html.indexOf('aria-labelledby="matchwinnaars"')

      return html.slice(start, html.indexOf('aria-labelledby="records-van-spelers"'))
    }
    const link = (html: string) => /<a href="([^"]*matchwinnaars[^"#]*)"[^>]*>(.*?)<\/a>/.exec(card(html))
    const all = await render()

    expect(link(all)?.[1]).toBe('/spelers/doelpunten/matchwinnaars')
    expect(link(all)?.[2]?.replaceAll(/<[^>]*>/g, '')).toMatch(/^Alle \d+ matchwinnaars$/)
    expect(card(all)).toMatch(
      /<div data-hf-card-share-skip="" class="hf-contents"><p><a [^>]*>(?:(?!<\/a>).)*<\/a><\/p><\/div><\/section>/,
    )
    expect(card(all)).not.toContain('<details')
    expect(card(all)).not.toContain('Toon de wedstrijden')

    const cup = await render({ competitie: 'beker' })

    expect(link(cup)?.[1]).toBe('/spelers/doelpunten/matchwinnaars?competitie=beker')
    expect(link(cup)?.[2]?.replaceAll(/<[^>]*>/g, '')).toBe('De matchwinnaar')
  })

  it('has no link under Doelpuntenmakers when the card shows every scorer', async () => {
    const cup = await render({ competitie: 'beker' })

    expect(cardOf(cup, 'doelpuntenmakers')).toContain('1 speler heeft gescoord sinds 1998/99')
    expect(cup).not.toContain('/spelers/doelpunten/doelpuntenmakers')
  })

  it('has under Records the most goals in a season with its season, and none in a match, and the fastest goal without the goals that have no minute', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      match('1998/99', [goal('Een', { minute: null }), goal('Een', { minute: null })]),
      match('2003/04', [goal('Drie', { minute: 7 }), goal('Drie'), goal('Drie')], { matchDate: '2003-09-12' }),
    ])

    const card = cardOf(await render(), 'records-van-spelers')

    expect(card).toContain('Meeste doelpunten in één seizoen 3 doelpunten Pier Drie seizoen 2003/04')
    expect(card).not.toContain('Meeste doelpunten in één wedstrijd')
    expect(card).toContain('Snelste doelpunt 7’ minuut 7 Pier Drie')
    // Nobody has a date of birth.
    expect(card).not.toContain('Jongste doelpuntenmaker')
  })

  it('has the card Doelpunten per land and no Per linie in the side column when we know the line and the country', async () => {
    vi.mocked(getPersonTraits).mockResolvedValue(
      new Map(
        matches.flatMap((item) => item.goals).map((item) => [item.personId!, { country: 'NL', line: 'aanvaller' }]),
      ),
    )

    const html = await render()

    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'doelpuntenmakers',
      'matchwinnaars',
      'records-van-spelers',
      'meerdere-doelpunten',
      'strafschopnemers',
      'doelpunten-per-land',
    ])
    expect(html.indexOf('id="doelpuntenmakers"')).toBeLessThan(html.indexOf('style="grid-area:side"'))
    expect(html.indexOf('id="doelpunten-per-land"')).toBeGreaterThan(html.indexOf('style="grid-area:side"'))
  })

  it('has Meerdere doelpunten of all seasons with every player and match and a link to the whole list', async () => {
    const html = await render()
    const card = cardOf(html, 'meerdere-doelpunten')

    expect(card).toContain('Pier Drie')
    expect(card).toContain('3 doelpunten')
    expect(card).toContain('12 sep 2003')
    expect(card).toMatch(/De keer met meerdere doelpunten|Alle \d+ keer meerdere doelpunten/)
    expect(html).toContain('href="/spelers/doelpunten/meerdere-doelpunten"')
  })

  it('keeps the choice of competition on the link to the list', async () => {
    const html = await render({ competitie: 'eredivisie' })

    expect(html).toContain('href="/spelers/doelpunten/meerdere-doelpunten?competitie=eredivisie"')
  })

  it('has Strafschopnemers with the sentence of the share and the players with the most penalties above the number of matches it counts', async () => {
    const card = cardOf(await render(), 'strafschopnemers')

    expect(card).toContain('1 van de 82 doelpunten was een strafschop (1%)')
    // The first five places stand above the sentence.
    expect(card.indexOf('Pier Drie')).toBeLessThan(card.indexOf('1 van de 82 doelpunten'))
    expect(card).toContain('Pier Drie')
    expect(card).toContain('Van 1 van de 15 wedstrijden kennen we de doelpunten niet.')
  })

  it('follows the choice of competition in the cards', async () => {
    const cup = await render({ competitie: 'beker' })

    // The one goal of the cup is not a penalty, and nobody scored twice.
    expect(cardOf(cup, 'strafschopnemers')).toContain('Ons enige doelpunt was geen strafschop')
    expect(cup).not.toContain('id="meerdere-doelpunten"')
  })

  it('has the youngest and the oldest scorer when the date of birth is known, and links the match of a record to its page', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      match('1998/99', [goal('Een'), goal('Twee')], { matchDate: '1998-09-12' }),
    ])
    vi.mocked(getPersonBirthDates).mockResolvedValue(new Map([[goal('Een').personId!, '1980-03-01']]))
    vi.mocked(getMatchSeasons).mockResolvedValue([...matchSeasons, '1998/99'])
    vi.mocked(getReportAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 1', '/wedstrijden/1998-99/1998-09-12-fc-proef']]),
    )

    const html = await render()
    const card = cardOf(html, 'records-van-spelers')

    expect(card).toContain('Jongste doelpuntenmaker 18 jaar en 195 dagen Pier Een')
    expect(card).toContain('Oudste doelpuntenmaker 18 jaar en 195 dagen Pier Een')
    expect(html).toContain('href="/wedstrijden/1998-99/1998-09-12-fc-proef"')
    expect(getReportAddresses).toHaveBeenCalledExactlyOnceWith('1998/99')
  })

  it('has the key figures count every match since the first season, and says from how many matches they come', async () => {
    const html = await render()

    // The 12 matches of 1998/99 have 78 goals, 2003/04 has 3 and the cup 1. The own goal of the
    // opponent is nobody's goal.
    expect(keyFiguresOf(html)).toEqual([
      '82 van de 84 doelpunten van spelers, in alle competities sinds 1998/99',
      '14 spelers scoorden, in alle competities sinds 1998/99',
      '1 strafschop benut, in alle competities sinds 1998/99',
      '1 eigen doelpunt, 1 voor ons, 0 tegen ons',
    ])
    expect(html).toContain('Op basis van 14 van de 15 wedstrijden.')
  })

  it('follows the choice of competition in the key figures and the card', async () => {
    const html = await render({ competitie: 'beker' })

    expect(keyFiguresOf(html)[0]).toBe('1 doelpunt van spelers, in de Beker sinds 1998/99')
    expect(html).toContain('<p>1 speler heeft gescoord sinds 1998/99</p>')
    expect(html).toContain('href="/spelers/doelpunten/alle?competitie=eredivisie"')
  })

  it('has under the key figures a line that says where they start and links to the season going on, with the same choice', async () => {
    const html = await render()
    const line = (page: string) => /<p[^>]*>(Sinds .*?)<\/p>/.exec(page)?.[1] ?? ''
    const hrefOf = (page: string) => /<a href="([^"]+)"/.exec(line(page))?.[1]

    expect(line(html).replaceAll(/<[^>]*>/g, '')).toBe(
      'Sinds 2022/23, het eerste seizoen waarvan we wedstrijden hebben. Naar 2026/27',
    )
    expect(hrefOf(html)).toBe('/spelers/doelpunten')
    expect(hrefOf(await render({ competitie: 'beker' }))).toBe('/spelers/doelpunten?competitie=beker')
    expect(html.indexOf('Op basis van')).toBeLessThan(html.indexOf('Sinds 2022/23'))
    expect(html.indexOf('Sinds 2022/23')).toBeLessThan(html.indexOf('id="doelpuntenmakers"'))
  })

  it('says that we have no results without a played match', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen uitslagen.')
    expect(html).not.toContain('<h2')
    expect(html).not.toContain('Kerngetallen')
  })

  it('has the key figures and a sentence in place of the card when matches are played and nobody scored', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([match('2003/04', [])])

    const html = await render()

    expect(keyFiguresOf(html)[0]).toBe('0 doelpunten van spelers, in alle competities sinds 2003/04')
    expect(html).toContain('We hebben nog geen doelpuntenmakers. Kijk straks nog eens.')
    expect(html).not.toContain('<h2')
    expect(html).not.toContain('id="strafschopnemers"')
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
    expect(html).toContain('href="/spelers/doelpunten/alle"')
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('Could not read the matches for /spelers/doelpunten/alle'),
    )
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Doelpuntenmakers sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/doelpunten/alle')
    expect(metadata.description).toContain('doelpuntenmakers')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })
})

describe('the matches without known scorers, on Doelpunten of Spelers', () => {
  it('are said under Doelpunten per land', async () => {
    const scorer = matches[0]!.goals[0]!.personId!
    vi.mocked(getPersonTraits).mockResolvedValue(new Map([[scorer, { country: 'NL', line: null }]]))

    expect(cardOf(await render(), 'doelpunten-per-land')).toContain(
      'Van 1 van de 15 wedstrijden kennen we de doelpuntenmakers niet.',
    )
  })
})
