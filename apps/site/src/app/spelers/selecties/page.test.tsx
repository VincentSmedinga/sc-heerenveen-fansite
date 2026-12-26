import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch, SquadPerson } from '#src/all-time-players'

import {
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonBirthDates,
  getPersonSeasons,
  getPersonSeasonSources,
  getPersonTraits,
  getSquadCompleteness,
  getSquadPeople,
} from '#src/matches'
import { getSourcePages, getSquadSourcePages } from '#src/opponents'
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
  getPersonBirthDates: vi.fn(),
  getPersonSeasons: vi.fn(),
  getPersonSeasonSources: vi.fn(),
  getPersonTraits: vi.fn(),
  getSquadCompleteness: vi.fn(),
  getSquadPeople: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn(), getSquadSourcePages: vi.fn() }))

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
  extraTime: false,
  goals,
  goalsAgainst: 0,
  goalsFor: goals.length,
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
/** The rows with a source that the cards read, for these seasons of each person. */
const sourcesOf = (seasons: ReadonlyMap<number, readonly string[]>) =>
  [...seasons].flatMap(([personId, list]) => list.map((season) => ({ personId, season, source: 'selectie' as const })))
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
const completeness = new Map(
  (
    [
      ['1998/99', 'bijna'],
      ['2003/04', 'deels'],
      ['2004/05', 'compleet'],
      ['2026/27', 'compleet'],
    ] as const
  ).map(([season, level]) => [season, { bestSource: 'selectie' as const, level, markedComplete: false }]),
)
// Made-up full birth dates of Een and Twee. Of Drie we know only a year, so he has none here.
const births = new Map([
  [1, '1975-09-01'],
  [2, '1985-03-01'],
])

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
  vi.mocked(getPersonBirthDates).mockResolvedValue(births)
  vi.mocked(getPersonSeasons).mockResolvedValue(personSeasons)
  vi.mocked(getPersonSeasonSources).mockResolvedValue(sourcesOf(personSeasons))
  vi.mocked(getPersonTraits).mockResolvedValue(traits)
  vi.mocked(getSquadCompleteness).mockResolvedValue(completeness)
  vi.mocked(getSquadPeople).mockResolvedValue(squadPeople)
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
  vi.mocked(getSquadSourcePages).mockResolvedValue([
    { readAt: new Date('2026-10-25T12:00:00Z'), season: '2026/27', title: 'Sc Heerenveen in het seizoen 2026/27' },
  ])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('Selecties, /spelers/selecties', () => {
  it('has the heading Selecties as its only heading of level 1, and no choice and no bar to jump to a card', async () => {
    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Selecties</h1>'])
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
    expect(html.slice(0, html.indexOf('aria-labelledby="clubtopscorer-per-seizoen"'))).not.toContain('hf-bar-chart')
    expect(keyFiguresOf(html)).toEqual([
      '3 spelers sinds 1998/99, in de selectie van een seizoen',
      '4 seizoenen, met een selectie',
      '3 seizoenen: de langste tijd bij de club, van één speler',
    ])
  })

  it('has Herkomst door de jaren across, Clubtopscorer per seizoen in the first column, and Leeftijd van de selectie above Meeste seizoenen in de selectie, soft, in the second', async () => {
    const html = await render()

    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'herkomst-door-de-jaren',
      'clubtopscorer-per-seizoen',
      'leeftijd-van-de-selectie',
      'meeste-seizoenen-in-de-selectie',
    ])
    expect(html).toContain('aria-label="De clubtopscorer van de laatste seizoenen"')
    expect(html).toContain('aria-label="De leeftijd van de selectie en de spelers met de meeste seizoenen"')
    expect(html.indexOf('id="clubtopscorer-per-seizoen"')).toBeLessThan(html.indexOf('style="grid-area:side"'))
    expect(html.indexOf('id="leeftijd-van-de-selectie"')).toBeGreaterThan(html.indexOf('style="grid-area:side"'))
    expect(html.indexOf('id="meeste-seizoenen-in-de-selectie"')).toBeGreaterThan(
      html.indexOf('id="leeftijd-van-de-selectie"'),
    )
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

  it('says of how many seasons Clubtopscorer per seizoen shows the top scorer when there are more', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue(
      ['1998/99', '1999/00', '2000/01', '2001/02', '2002/03', '2003/04'].map((season) =>
        match(season, [goal(1, 'Een')]),
      ),
    )

    const card = cardOf(await render(), 'clubtopscorer-per-seizoen')

    expect(card).toContain('De clubtopscorer van de laatste 5 seizoenen')
    expect(card).toContain('Alle 6 seizoenen')
    expect(card).not.toContain('Doelpunten van 1998/99')
  })

  it('links each row of Clubtopscorer per seizoen to Doelpunten of its season, without a choice of competition', async () => {
    const html = await render()

    expect(html).toContain('href="/spelers/doelpunten/1998-99"')
    // A screen reader hears where the link goes, and the screen shows the season.
    expect(html).toContain(
      '<span class="hf-visually-hidden">Doelpunten van </span><span class="hf-data-table-whole">1998/99</span></a>',
    )
    expect(cardOf(html, 'clubtopscorer-per-seizoen')).toContain('Doelpunten van 1998/99 Pier Een 2')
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

  it('links the seasons of Herkomst door de jaren to Spelers, only those with matches (#2649)', async () => {
    vi.mocked(getMatchSeasons).mockResolvedValue(['2004/05'])
    const html = await render()
    const card = html.slice(html.indexOf('aria-labelledby="herkomst-door-de-jaren"'))
    const table = card.slice(card.indexOf('<tbody'), card.indexOf('</tbody>'))

    expect([...table.matchAll(/<a [^>]*href="([^"]*)"/g)].map(([, href]) => href)).toEqual(['/spelers/2004-05'])
    expect(table).toContain('<span class="hf-visually-hidden">Spelers van </span>')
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
      'Het aandeel buitenlandse spelers in de selectie, per seizoen. In 1998/99 was de enige speler met een bekend land niet buitenlands, in 2004/05 1 van de 2.',
    )
    expect(card.indexOf('In 1998/99')).toBeLessThan(card.indexOf('Gearceerd'))
    // A bar for each of the four seasons with a squad, the one of 2003/04 hatched.
    const chart = html.slice(html.indexOf('class="hf-bar-chart'), html.indexOf('Gearceerd'))

    expect(chart.match(/class="hf-bar-chart-slot"/g)).toHaveLength(4)
    expect(chart.match(/hf-bar-chart-bar-hatched/g)).toHaveLength(1)
    expect(card).toContain('Gearceerd: een seizoen waarvan de selectie waarschijnlijk niet compleet is. 1 van de 4.')
    // Every season in the table behind the fold, the newest first, with a footnote at 2003/04.
    expect(card).toContain('Per seizoen')
    expect(card).toMatch(/2026\/27 1 0 0% .*2004\/05 2 1 50% .*2003\/04 .*2 0 0% .*1998\/99 1 0 0%/)
    expect(card).toContain('De selectie is waarschijnlijk niet compleet.')
    // On narrow screens the players go behind Toon meer, and on the narrowest the foreign
    // players too, so the table fits.
    expect(html).toMatch(/<th class="[^"]*hf-more-narrow"[^>]*>Spelers<\/th>/)
    expect(html).toMatch(/<th class="[^"]*hf-more-narrowest"[^>]*>Buitenlands<\/th>/)
    // We know the country of every player, so there is no line of data.
    expect(card).not.toContain('kennen we het land niet')
  })

  it("says in the line of data of how many players we don't know the country, and counts them in neither number", async () => {
    vi.mocked(getPersonTraits).mockResolvedValue(new Map([[3, { country: 'DK', line: null }]]))

    const card = cardOf(await render(), 'herkomst-door-de-jaren')

    expect(card).toContain('Van 2 van de 3 spelers kennen we het land niet.')
    expect(card).toMatch(/2004\/05 1 1 100%/)
  })

  it('has Leeftijd van de selectie, white, with a line through the average age on 1 September and its numbers as text', async () => {
    // Vier and Vijf, made up, are in the squads of 1998/99 and 2004/05, so those two have the
    // three birth dates that give an age. 2003/04 and 2026/27 have fewer, and a dash.
    vi.mocked(getPersonSeasonSources).mockResolvedValue(
      sourcesOf(new Map([...personSeasons, [4, ['1998/99', '2004/05']], [5, ['1998/99', '2004/05']]])),
    )
    vi.mocked(getPersonBirthDates).mockResolvedValue(new Map([...births, [4, '1975-09-01'], [5, '1975-09-01']]))

    const html = await render()
    const card = cardOf(html, 'leeftijd-van-de-selectie')

    expect(html).toContain('<section class="hf-card" aria-labelledby="leeftijd-van-de-selectie">')
    // The sentence above the chart: the first season, and the youngest complete squad.
    expect(card).toContain(
      'Leeftijd van de selectie De gemiddelde leeftijd op 1 september, per seizoen. 23,0 jaar in 1998/99.',
    )
    // A chart without bars, on a scale from just under the lowest age to just above the
    // highest. The line itself is a picture,
    // which `withoutIcons` takes out: see SquadAgeCard.test.tsx.
    const start = html.indexOf('class="hf-bar-chart', html.indexOf('id="leeftijd-van-de-selectie"'))
    const chart = html.slice(start, html.indexOf('Gestippeld', start))

    expect(chart).not.toMatch(/hf-bar-chart-bar[ "]/)
    expect([...chart.matchAll(/hf-bar-chart-scale-number[^>]*>(\d+)</g)].map(([, tick]) => tick)).toEqual([
      '22',
      '23',
      '24',
      '25',
      '26',
    ])
    expect(card).toContain('Gestippeld: een seizoen waarvan de selectie waarschijnlijk niet compleet is. 1 van de 4.')
    // Every season in the table behind the fold, the newest first, with a footnote at 2003/04:
    // the players of the squad and the average age.
    expect(card).toContain('Per seizoen')
    expect(card).toMatch(/2026\/27 1 – .*2004\/05 4 25,8 .*2003\/04 .*2 – .*1998\/99 3 23,0/)
    expect(card).toContain('De selectie is waarschijnlijk niet compleet.')
    // Of Drie we don't know the full birth date.
    expect(card).toContain('Van 1 van de 5 spelers kennen we de volledige geboortedatum niet.')
    // No name and no birth date, also not in a tooltip.
    expect(card).not.toContain('Pier')
    expect(card).not.toMatch(/1975|1985|09-01|03-01/)
  })

  it('shows the heading of Leeftijd van de selectie and one sentence when we know no birth date', async () => {
    vi.mocked(getPersonBirthDates).mockResolvedValue(new Map())

    const html = await render()
    const card = cardOf(html, 'leeftijd-van-de-selectie')

    expect(card).toContain(
      'Leeftijd van de selectie We kennen de geboortedatum van de spelers van de selectie nog niet.',
    )
    expect(card).not.toContain('Per seizoen')
  })

  it('has the credit of the sources under the cards', async () => {
    const html = await render()

    expect(html.indexOf('hf-sources-disclosure')).toBeGreaterThan(html.indexOf('id="meeste-seizoenen-in-de-selectie"'))
    // The squads count too, so their articles are credited next to those of the matches.
    expect(html.match(/class="hf-meta hf-sources-disclosure"/gu)).toHaveLength(1)
    expect(html).toContain('https://nl.wikipedia.org/wiki/Sc_Heerenveen_in_het_seizoen_2026/27')
  })

  it('leaves out Clubtopscorer per seizoen when no scorer is known, and keeps the squad card and the figures', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    const html = await render()

    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'herkomst-door-de-jaren',
      'meeste-seizoenen-in-de-selectie',
      'leeftijd-van-de-selectie',
    ])
    expect(html).toContain('aria-label="De leeftijd van de selectie"')
    expect(keyFiguresOf(html)).toHaveLength(4)
  })

  it('shows the heading and one sentence, and no figures and no card, without a player', async () => {
    vi.mocked(getPersonSeasons).mockResolvedValue(new Map())

    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Selecties</h1>'])
    expect(html).toContain('We hebben nog geen spelers.')
    expect(keyFiguresOf(html)).toEqual([])
    expect(html).not.toContain('<h2')
  })

  it('shows the error page in the HTML, and logs the reason, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllTimeMatches).mockRejectedValue(new Error('geen verbinding'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/spelers/selecties"')
    expect(error).toHaveBeenCalledWith('Could not read the players for /spelers/selecties: geen verbinding')
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('has a title of its own, a description and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Selecties sinds 1990/91')
    expect(metadata.description).toBe(
      'Hoe de selectie veranderde: herkomst, leeftijd, topscorers en trouwe spelers. Bron: Wikipedia en het archief van de Fansite.',
    )
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/selecties')
  })
})
