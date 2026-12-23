import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'
import type { ReportFigures } from '#src/report-figures'

import {
  getAllTimeMatches,
  getMatchData,
  getMatchSeasons,
  getPersonBirthDates,
  getPersonTraits,
  getReportSeasons,
} from '#src/matches'
import { TopScorers } from '#src/MatchViews'
import { getReportAddresses } from '#src/report-data'
import { scorerMatchesOf } from '#src/scorer-matches'
import { getSeasonReportFigures } from '#src/season-report-figures'
import { matchData } from '#src/test-matches'
import { figuresData, noReports, reportPlayer } from '#src/test-report-figures'
import { withoutIcons } from '#src/without-icons'

import CurrentPlayerGoalsPage, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPersonBirthDates: vi.fn(),
  getPersonTraits: vi.fn(),
  getReportSeasons: vi.fn(),
}))
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn() }))
vi.mock('#src/season-report-figures', () => ({ getSeasonReportFigures: vi.fn(), seasonHasReports: vi.fn() }))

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

/** The line "Sinds …" under the key figures: its text and the address of its link. */
const sinceOf = (html: string) => {
  const line = /<p[^>]*>(Sinds .*?)<\/p>/.exec(html)?.[1]

  return { href: /<a href="([^"]+)"/.exec(line ?? '')?.[1], text: (line ?? '').replaceAll(/<[^>]*>/g, '') }
}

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

type AllTimeGoal = AllTimeMatch['goals'][number]

/** A played match of any season with these scorers, one goal each, for the line "Sinds …". */
const allTimeMatch = (season: string, scorers: string[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  goals: scorers.map((player): AllTimeGoal => ({
    minute: 10,
    ours: true,
    ownGoal: false,
    penalty: false,
    personFamilyName: player,
    personFamilyNamePrefix: null,
    personGivenName: null,
    personId: [...player].reduce((sum, letter) => sum + letter.charCodeAt(0), 0),
    personSlug: null,
    player,
    playerId: null,
    playerPage: null,
    stoppageMinutes: null,
  })),
  goalsAgainst: 0,
  goalsFor: scorers.length,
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

// Every season since 2024/25: three goals of two players in the league and one in the cup.
const allTimeMatches = [
  allTimeMatch('2024/25', ['Speler A', 'Speler A', 'Speler B']),
  allTimeMatch('2025/26', ['Speler C'], { competition: 'KNVB Beker' }),
]

beforeEach(() => {
  vi.mocked(getAllTimeMatches).mockReset()
  vi.mocked(getAllTimeMatches).mockResolvedValue(allTimeMatches)
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue({ ...matchData, season: '2026/27' })
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getPersonTraits).mockResolvedValue(new Map())
  vi.mocked(getPersonBirthDates).mockResolvedValue(new Map())
  vi.mocked(getReportSeasons).mockResolvedValue([])
  vi.mocked(getReportAddresses).mockResolvedValue(new Map())
  // Most tests are of a season without a report: the page has the cards and figures of before.
  vi.mocked(getSeasonReportFigures).mockReset()
  vi.mocked(getSeasonReportFigures).mockResolvedValue(noReports)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/doelpunten', () => {
  it('has the heading as the only h1, then a card of level 2 for each part, in the order of the design, and no bar of links', async () => {
    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Doelpunten</h1>'])
    expect([...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'doelpuntenmakers',
      'matchwinnaars',
      'records',
      'hattricks',
      'strafschoppen',
      'doelpunten-per-linie',
    ])
    expect(html).not.toContain('Op deze pagina')
    expect(html).not.toContain('hf-heading-alias')
    expect(html).not.toContain('doelpunten-per-land')
    expect(getMatchData).toHaveBeenCalledExactlyOnceWith('2026/27')
  })

  describe('the card Matchwinnaars', () => {
    const cardOf = (html: string) =>
      /<section[^>]*aria-labelledby="matchwinnaars">.*?<\/section>/s.exec(html)?.[0] ?? ''
    const textOf = (html: string) =>
      cardOf(html)
        .replaceAll(/<[^>]*>/g, ' ')
        .replaceAll(/\s+/g, ' ')
        .trim()

    it('stands between Doelpuntenmakers and Records, as a soft card with the players, how many wins we can’t follow and a closed block with the matches', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        // 2–1 by the last goal of the match; and a 2–1 with a goal that has no minute.
        matches: [
          ...withGoals([
            goal('Speler A', { minute: 20 }),
            goal('Tegen', { minute: 40, ours: false }),
            goal('Speler B', { minute: 70 }),
          ]),
          ...withGoals([
            goal('Speler C', { minute: null }),
            goal('Tegen', { minute: 40, ours: false }),
            goal('Speler D', { minute: 80 }),
          ]),
        ],
      })

      const html = await render()
      const card = cardOf(html)

      expect(html.indexOf('id="doelpuntenmakers"')).toBeLessThan(html.indexOf('id="matchwinnaars"'))
      expect(html.indexOf('id="matchwinnaars"')).toBeLessThan(html.indexOf('id="records"'))
      expect(card).toMatch(/^<section class="hf-card hf-card-soft hf-card-shareable"/)
      expect(card).toMatch(/<h2[^>]*id="matchwinnaars"/)
      expect(card).toContain('zeges beslist')
      expect(
        [...card.matchAll(/<th scope="row">(.*?)<\/th>/g)].map(([, name]) => name!.replaceAll(/<[^>]*>/g, '')),
      ).toEqual(['Speler B'])
      expect(textOf(html)).toContain(
        'De matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd.',
      )
      expect(textOf(html)).toContain(
        'Van 1 van de 2 zeges met één doelpunt verschil weten we niet of er een matchwinnaar was.',
      )
      expect(card).toMatch(/<details(?![^>]*\bopen\b)[^>]*><summary>Toon de wedstrijden<\/summary>/)
      expect(card).toContain('Minuut 70')
    })

    it('says in how many wins an own goal of the opponent decided, and that no player of ours was the match winner', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: withGoals([goal('Hij', { minute: 5, ownGoal: true })]),
      })

      const text = textOf(await render())

      expect(text).toContain('Dit seizoen had nog geen zege een matchwinnaar.')
      expect(text).toContain('Bij 1 zege was een eigen doelpunt van de tegenstander beslissend.')
      expect(text).not.toContain('Toon de wedstrijden')
    })

    it('counts the wins of the choice of competition only', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [
          ...withGoals([goal('Speler A')]),
          ...withGoals([goal('Speler B')]).map((item) => ({ ...item, competition: 'KNVB Beker' as const })),
        ],
      })

      expect(textOf(await render())).toMatch(/Speler A.*Speler B|Speler B.*Speler A/)
      expect(textOf(await render({ competitie: 'eredivisie' }))).toMatch(/Speler A/)
      expect(textOf(await render({ competitie: 'eredivisie' }))).not.toMatch(/Speler B/)
    })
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
    expect(html.indexOf('id="doelpuntenmakers"')).toBeLessThan(html.indexOf('id="records"'))
    expect(html.indexOf('id="hattricks"')).toBeLessThan(html.indexOf('id="strafschoppen"'))
    expect(html.indexOf('id="strafschoppen"')).toBeLessThan(html.indexOf('id="doelpunten-per-linie"'))
    // The two columns are as wide as each other (#2311).
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-equal)')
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
    // Nothing to say about records, hattricks or penalties without a goal.
    expect(html).not.toContain('id="records"')
    expect(html).not.toContain('id="hattricks"')
    expect(html).not.toContain('id="strafschoppen"')
    // A season without a win has no card Matchwinnaars.
    expect(html).not.toContain('id="matchwinnaars"')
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

  it('has under the key figures the line "Sinds …", with the goals of every season and a link to all seasons that keeps the choice', async () => {
    const all = sinceOf(await render())
    const league = sinceOf(await render({ competitie: 'eredivisie' }))

    expect(all).toEqual({
      href: '/spelers/doelpunten/alle',
      text: 'Sinds 2024/25: 4 doelpunten van 3 spelers. Toon alle seizoenen',
    })
    expect(league).toEqual({
      href: '/spelers/doelpunten/alle?competitie=eredivisie',
      text: 'Sinds 2024/25: 3 doelpunten van 2 spelers. Toon alle seizoenen',
    })
  })

  it('puts the line "Sinds …" after the key figures and the sentence of the matches it rests on', async () => {
    const html = await render()

    expect(html.indexOf('aria-label="Kerngetallen"')).toBeLessThan(html.indexOf('Op basis van'))
    expect(html.indexOf('Op basis van')).toBeLessThan(html.indexOf('Sinds 2024/25'))
    expect(html.indexOf('Sinds 2024/25')).toBeLessThan(html.indexOf('id="doelpuntenmakers"'))
  })

  it('says "1 doelpunt van 1 speler" in the line "Sinds …" for one goal', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([allTimeMatch('2024/25', ['Speler A'])])

    expect(sinceOf(await render()).text).toBe('Sinds 2024/25: 1 doelpunt van 1 speler. Toon alle seizoenen')
  })

  it('has no line "Sinds …" without a goal in any season, or when the goals of all seasons can not be read, and logs it', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    expect(await render()).not.toContain('Sinds')

    vi.mocked(getAllTimeMatches).mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'))

    const html = await render()

    expect(html).not.toContain('Sinds')
    expect(html).toContain('id="doelpuntenmakers"')
    expect(error).toHaveBeenCalledWith(
      'Could not read the goals of all seasons for /spelers/doelpunten: connect ECONNREFUSED 127.0.0.1:3306',
    )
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

/** Two matches of the season: a player can have a hattrick in one and a double in the other. */
const twoMatches = (first: PublicMatch['goals'], second: PublicMatch['goals']): PublicMatch[] => [
  ...withGoals(first),
  ...withGoals(second).map((item) => ({ ...item, matchDate: '2026-10-04', round: 'Speelronde 9' })),
]

describe('the cards Records, Hattricks and Strafschoppen of a season', () => {
  it('names under Hattricks the players with a hattrick, and under Dubbelslagen those with two goals in a match, with 2× for the second time', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: twoMatches(
        [goal('Speler A'), goal('Speler A'), goal('Speler A'), goal('Speler B'), goal('Speler B')],
        [goal('Speler B'), goal('Speler B'), goal('Speler C'), goal('Speler C')],
      ),
    })

    const card = cardOf(await render(), 'hattricks')

    expect(card).toContain('Hattricks Speler A')
    expect(card).toContain('Dubbelslagen Speler B 2×, Speler C')
    expect(card).not.toContain('Nog geen')
  })

  it('does not put a player with a hattrick among the doubles of that match, but does for another match', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: twoMatches([goal('Speler A'), goal('Speler A'), goal('Speler A')], [goal('Speler A'), goal('Speler A')]),
    })

    const card = cardOf(await render(), 'hattricks')

    expect(card).toContain('Hattricks Speler A')
    expect(card).toContain('Dubbelslagen Speler A')
  })

  it('says "Nog geen" for a season without hattricks and doubles', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler B')]),
    })

    expect(cardOf(await render(), 'hattricks')).toContain('Hattricks Nog geen Dubbelslagen Nog geen')
  })

  it('says how many of the goals were a penalty, with the share, and keeps a zero as a number', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler A', { penalty: true }), goal('Speler B'), goal('Speler C')]),
    })

    const withPenalty = cardOf(await render(), 'strafschoppen')

    expect(withPenalty).toContain('1 van de 4 doelpunten was een strafschop (25%)')
    // A season has no list of the players who took them.
    expect(withPenalty).not.toContain('Benut')

    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler B')]),
    })

    expect(cardOf(await render(), 'strafschoppen')).toContain('0 van de 2 doelpunten was een strafschop (0%)')
  })

  it('says it in words when the one goal of the season was, or was not, a penalty', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A', { penalty: true })]),
    })

    expect(cardOf(await render(), 'strafschoppen')).toContain('Ons enige doelpunt was een strafschop')

    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: withGoals([goal('Speler A')]) })

    expect(cardOf(await render(), 'strafschoppen')).toContain('Ons enige doelpunt was geen strafschop')
  })

  it('has under Records the most goals in a match and the fastest goal, and no most goals in a season', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: twoMatches(
        [goal('Speler A', { minute: 31 }), goal('Speler A', { minute: 60 }), goal('Speler A', { minute: 70 })],
        [goal('Speler B', { minute: 3 })],
      ),
    })

    const card = cardOf(await render(), 'records')

    expect(card).toContain('Meeste doelpunten in één wedstrijd 3 doelpunten Speler A')
    expect(card).toContain('Snelste doelpunt 3’ minuut 3 Speler B')
    expect(card).not.toContain('Meeste doelpunten in één seizoen')
    // The line of a record names the opponent and the day, and no score.
    expect(card).toContain('tegen Oud Resultaat, ')
    expect(card).not.toContain('3–0')
  })

  it('leaves a goal without a minute out of the fastest goal, and still counts it as a goal', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A', { minute: null }), goal('Speler A', { minute: null })]),
    })

    const card = cardOf(await render(), 'records')

    expect(card).toContain('Meeste doelpunten in één wedstrijd 2 doelpunten')
    expect(card).not.toContain('Snelste doelpunt')
  })

  it('has the youngest and the oldest scorer only for players with a full date of birth', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A', { personId: 11 }), goal('Speler B', { personId: 12 })]),
    })

    // Nobody has a date of birth: no age records.
    expect(cardOf(await render(), 'records')).not.toContain('Jongste doelpuntenmaker')

    // Only one has one: he is the youngest and the oldest, as the only one with an age.
    vi.mocked(getPersonBirthDates).mockResolvedValue(new Map([[11, '2000-01-15']]))

    const card = cardOf(await render(), 'records')

    expect(card).toContain('Jongste doelpuntenmaker 26 jaar en 248 dagen Speler A')
    expect(card).toContain('Oudste doelpuntenmaker 26 jaar en 248 dagen Speler A')
  })

  it('links the match of a record to its page when the season has reports', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler A')]),
    })
    vi.mocked(getReportSeasons).mockResolvedValue(['2026/27'])
    vi.mocked(getReportAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 7', '/wedstrijden/2026-27/2026-09-20-oud-resultaat']]),
    )

    const html = await render()

    expect(html).toContain('href="/wedstrijden/2026-27/2026-09-20-oud-resultaat"')
    expect(getReportAddresses).toHaveBeenCalledExactlyOnceWith('2026/27')
  })

  it('puts the matches of each scorer under its row, linked when the match has a page', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A', { minute: 12 }), goal('Speler A', { minute: 67, penalty: true })]),
    })
    vi.mocked(getReportSeasons).mockResolvedValue(['2026/27'])
    vi.mocked(getReportAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 7', '/wedstrijden/2026-27/2026-09-20-oud-resultaat']]),
    )

    const html = await render()
    const panel = /<tr class="hf-top-scorers-panel"[^>]*>(.*?)<\/div><\/td><\/tr>/s.exec(html)?.[1] ?? ''

    expect(panel).toContain('De wedstrijden waarin Speler A scoorde')
    expect(panel).toContain('href="/wedstrijden/2026-27/2026-09-20-oud-resultaat"')
    const words = panel.replaceAll(/<[^>]+>|<!-- -->/g, '')

    // What is seen and what is heard stand next to each other in the HTML.
    expect(words).toContain('20 sep 2026\u00a0·, 12’ 1–0Minuut 12, stand 1 tegen 0, voor')
    expect(words).toContain('67’ 2–0 str.Minuut 67, stand 2 tegen 0, voor, strafschop')
    expect(panel).toContain('str.: strafschop')
    // Without a script the panel stays closed and the row has no button.
    expect(html).toContain('<tr class="hf-top-scorers-panel" hidden')
    expect(html).not.toContain('aria-controls')
  })

  it('gives the row of a scorer without matches no arrow and no row under it', () => {
    const html = renderToStaticMarkup(
      <TopScorers
        competition="all"
        matches={withGoals([goal('Speler A'), goal('Speler B')])}
        scorerMatches={scorerMatchesOf(withGoals([goal('Speler A')]), 'all', new Map())}
        season="2026/27"
      />,
    )

    expect(html.match(/<tr class="hf-top-scorers-panel"/g)).toHaveLength(1)
    expect(html).toContain('De wedstrijden waarin Speler A scoorde')
    expect(html).not.toContain('De wedstrijden waarin Speler B scoorde')
  })

  it('shows the matches of a scorer as plain text when the season has no pages for them', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A')]),
    })

    const panel = /<tr class="hf-top-scorers-panel"[^>]*>(.*?)<\/div><\/td><\/tr>/s.exec(await render())?.[1] ?? ''

    expect(panel).toContain('De wedstrijden waarin Speler A scoorde')
    expect(panel).not.toContain('<a ')
  })

  it('does not ask for the pages of the matches when the season has no reports, and logs a failure without breaking the cards', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler A')]),
    })

    await render()

    expect(getReportAddresses).not.toHaveBeenCalled()

    vi.mocked(getReportSeasons).mockResolvedValue(['2026/27'])
    vi.mocked(getReportAddresses).mockRejectedValue(new Error('connect ECONNREFUSED'))
    vi.mocked(getPersonBirthDates).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('id="records"')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the match reports'))
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the birth dates of the players'))
  })

  it('follows the choice of competition and says under each card from how many matches the goals come', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [
        ...twoMatches([goal('Speler A'), goal('Speler A'), goal('Speler A')], [goal('Speler B')]),
        ...withGoals([goal('Speler C', { penalty: true })]).map((item) => ({
          ...item,
          competition: 'KNVB Beker' as const,
          matchDate: '2026-10-11',
          round: 'Tweede ronde',
        })),
        // A played match with a score and no goals: we don't know its scorers.
        { ...played, goals: [], goalsAgainst: 0, goalsFor: 1, matchDate: '2026-10-18', round: 'Speelronde 10' },
      ],
    })

    const all = await render()
    const league = await render({ competitie: 'eredivisie' })

    expect(cardOf(all, 'strafschoppen')).toContain('1 van de 5 doelpunten was een strafschop (20%)')
    expect(cardOf(league, 'strafschoppen')).toContain('0 van de 4 doelpunten was een strafschop (0%)')
    for (const id of ['records', 'hattricks', 'strafschoppen']) {
      expect(cardOf(league, id)).toContain('Van 1 van de 3 wedstrijden kennen we de doelpunten niet.')
    }
  })

  describe('with match reports (#2311)', () => {
    /** The ids of the headings of level 2, which are the cards, in the order of the page. */
    const cardsOf = (html: string) => [...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)
    const columnsOf = (html: string) => ({
      left: cardsOf(html.slice(html.indexOf('style="grid-area:main"'), html.indexOf('style="grid-area:side"'))),
      right: cardsOf(html.slice(html.indexOf('style="grid-area:side"'), html.indexOf('</main>'))),
    })
    const cardText = (html: string, id: string) => {
      const start = html.indexOf(`aria-labelledby="${id}"`)
      const next = html.indexOf('aria-labelledby=', start + 1)

      return html
        .slice(start, next === -1 ? undefined : next)
        .replaceAll(/<[^>]*>/g, ' ')
        .replaceAll(/\s+/g, ' ')
        .trim()
    }
    const scorer = (id: number, family: string, goals: number, assists: number, minutes = 900) =>
      reportPlayer(id, `Jan ${family}`, {
        assists,
        goals,
        matches: 10,
        minutes,
        personFamilyName: family,
        personGivenName: 'Jan',
      })
    // 12 goals, 9 of them with an assist: 75%, and 12 of the 14 matches have a report.
    const withAssists: ReportFigures = {
      ...figuresData,
      players: [scorer(1, 'Aal', 6, 0), scorer(2, 'Bok', 3, 3), scorer(3, 'Cel', 3, 6)],
    }
    // 12 goals, 6 with an assist: 50%.
    const fewAssists: ReportFigures = {
      ...figuresData,
      players: [scorer(1, 'Aal', 6, 0), scorer(2, 'Bok', 3, 3), scorer(3, 'Cel', 3, 0)],
    }

    beforeEach(() => {
      vi.mocked(getSeasonReportFigures).mockResolvedValue(figuresData)
      vi.mocked(getReportSeasons).mockResolvedValue(['2005/06', '2026/27'])
    })

    it('has the players left, in white, and the goals themselves right, in soft, with the substitutes between Strafschoppen and the lines', async () => {
      const html = await render()

      expect(columnsOf(html)).toEqual({
        left: ['doelpuntenmakers', 'assists'],
        right: [
          'matchwinnaars',
          'records',
          'hattricks',
          'strafschoppen',
          'invallers-die-scoorden',
          'doelpunten-per-linie',
        ],
      })
      expect(getSeasonReportFigures).toHaveBeenCalledWith('2026/27', 'all')
      for (const id of ['doelpuntenmakers', 'assists']) {
        expect(html).toMatch(new RegExp(`class="hf-card hf-card-shareable" aria-labelledby="${id}"`))
      }
      for (const id of ['matchwinnaars', 'records', 'hattricks', 'strafschoppen', 'invallers-die-scoorden']) {
        expect(html).toMatch(new RegExp(`class="hf-card hf-card-soft[^"]*" aria-labelledby="${id}"`))
      }
      // Each moved card keeps its link to the table of all the players, and its picture button.
      expect(cardText(html, 'assists')).toContain('Alle spelers op assists')
      expect(html).toContain('href="/spelers/speeltijd/alle-spelers?sorteer=assists"')
      expect(html).toMatch(/aria-labelledby="assists"/)
      expect(html).toContain('hf-card-shareable')
    })

    it('names what is in the columns in their labels', async () => {
      const html = await render()

      expect(html).toContain('aria-label="De doelpuntenmakers en de assists van het seizoen"')
      expect(html).toContain(
        'aria-label="De matchwinnaars, de records, de hattricks, de strafschoppen, de invallers die scoorden en de doelpunten per linie"',
      )
    })

    it('has the third key figure of the goals with an assist, and says from how many matches', async () => {
      expect(figuresOf(await render())).toEqual([
        '4 doelpunten van spelers, in alle competities',
        '3 spelers scoorden, in alle competities',
        '10 doelpunten met een assist, in alle competities, uit 12 van 14 wedstrijden met een verslag',
        '0 eigen doelpunten, 0 voor ons, 0 tegen ons',
      ])
    })

    it('keeps the penalties as the third key figure when no report has an assist', async () => {
      vi.mocked(getSeasonReportFigures).mockResolvedValue({
        ...figuresData,
        players: figuresData.players.map((player) => ({ ...player, assists: 0 })),
      })

      expect(figuresOf(await render())[2]).toMatch(/^\d+ strafschoppen? benut, in alle competities$/)
    })

    it('has Assists and Invallers die scoorden for a season with a report, also when the choice of competition has none', async () => {
      vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...figuresData, known: 0, players: [] })

      const html = await render({ competitie: 'beker' })

      expect(cardText(html, 'assists')).toContain('Er is nog geen assist in de verslagen.')
      expect(cardsOf(html)).toContain('invallers-die-scoorden')
      expect(getSeasonReportFigures).toHaveBeenCalledWith('2026/27', 'cup')
    })

    describe('the card Invallers die scoorden', () => {
      const scored = (minute: number) => ({ minute, ours: true, penalty: false, scored: true, stoppageMinutes: null })
      const inMatch = (round: string, cameOn: number, ...minutes: number[]) => ({
        cameOn: { minute: cameOn, stoppageMinutes: null },
        competition: 'Eredivisie' as const,
        goals: minutes.map(scored),
        round,
      })
      // Bank and Vos each scored twice after coming on: they share the first place.
      const figures = {
        ...figuresData,
        players: figuresData.players.map((player) =>
          player.name === 'Jan Bank'
            ? { ...player, substituteMatches: [inMatch('Speelronde 7', 46, 60), inMatch('Speelronde 8', 70, 78)] }
            : player.name === 'Sander Vos'
              ? { ...player, substituteGoals: 2, substituteMatches: [inMatch('Speelronde 7', 80, 85, 88)] }
              : player,
        ),
      }
      const card = (html: string) =>
        html.slice(
          html.indexOf('aria-labelledby="invallers-die-scoorden"'),
          html.indexOf('aria-labelledby="doelpunten-per-linie"'),
        )
      const panels = (html: string) =>
        [...card(html).matchAll(/<tr class="hf-top-scorers-panel"[^>]*>(.*?)<\/div><\/td><\/tr>/gs)].map(
          ([, panel]) => panel!,
        )
      const words = (html: string) => html.replaceAll(/<[^>]+>|<!-- -->/g, ' ').replaceAll(/\s+/g, ' ')

      beforeEach(() => {
        vi.mocked(getSeasonReportFigures).mockResolvedValue(figures)
        vi.mocked(getReportAddresses).mockResolvedValue(
          new Map([['Eredivisie|Speelronde 7', '/wedstrijden/2026-27/2026-09-20-oud-resultaat']]),
        )
      })

      it('counts the goals of the substitutes under the heading', async () => {
        expect(cardText(await render(), 'invallers-die-scoorden')).toContain(
          'Invallers maakten 4 van de 21 doelpunten.',
        )
      })

      it('gives every player a row of their own on a shared place, without an arrow before JavaScript runs', async () => {
        const html = card(await render())
        const rows = [...html.matchAll(/<th scope="row">(.*?)<\/th>/gs)].map(([, name]) => words(name!).trim())

        expect(rows).toEqual(['Jan Bank', 'Sander Vos'])
        expect(html).toContain('gedeeld 1')
        expect(html).not.toContain('<button')
        expect(panels(await render())).toHaveLength(2)
      })

      it('lists under a player only the matches in which the player scored after coming on, the newest first', async () => {
        const [bank, vos] = panels(await render())

        expect(bank).toContain('aria-label="De wedstrijden waarin Jan Bank als invaller scoorde"')
        expect(bank).toContain('role="list"')
        expect(words(bank!)).toMatch(/Testdorp FC.*Oud Resultaat/u)
        expect(words(vos!)).not.toContain('Testdorp FC')
        expect(bank).toContain('href="/wedstrijden/2026-27/2026-09-20-oud-resultaat"')
      })

      it('says when the player came on, and each goal of the player', async () => {
        const [, vos] = panels(await render())

        expect(words(vos!)).toContain('20 sep 2026')
        expect(words(vos!)).toContain('erin 80’')
        expect(words(vos!)).toContain('ingevallen in minuut 80')
        expect(words(vos!)).toContain('85’')
        expect(words(vos!)).toContain('88’')
      })
    })

    describe('the card Betrokken bij doelpunten (#2289)', () => {
      it('is there after Assists, white, with the goals, the assists and the bold total, when the season has the assists', async () => {
        vi.mocked(getSeasonReportFigures).mockResolvedValue(withAssists)

        const html = await render()
        const card = cardText(html, 'betrokken')

        expect(columnsOf(html).left).toEqual(['doelpuntenmakers', 'assists', 'betrokken'])
        expect(html).toMatch(/class="hf-card hf-card-shareable" aria-labelledby="betrokken"/)
        expect(card).toContain('Betrokken bij doelpunten')
        expect(card).toContain('3 spelers waren bij een doelpunt betrokken')
        expect(card).toContain('Een doelpunt telt voor wie scoorde en een assist voor wie hem gaf')
        expect(html).toMatch(/aria-labelledby="betrokken"[^]*?>doelpunten<[^]*?>assists<[^]*?>doelpunten en assists</)
        // Cel has 9 in all, then Bok and Aal with 6 each, Aal first with the most goals.
        expect(card.indexOf('Cel')).toBeLessThan(card.indexOf('Aal'))
        expect(card.indexOf('Aal')).toBeLessThan(card.indexOf('Bok'))
      })

      it('is not there when the season has too few assists, nor in the made-up season, which has only eight goals', async () => {
        vi.mocked(getSeasonReportFigures).mockResolvedValue(fewAssists)

        expect(cardsOf(await render())).not.toContain('betrokken')

        vi.mocked(getSeasonReportFigures).mockResolvedValue(figuresData)

        expect(cardsOf(await render())).not.toContain('betrokken')
      })

      it('follows the choice of competition and not the other way round: the season decides', async () => {
        // The whole season has the assists, the league alone has none and no goal.
        vi.mocked(getSeasonReportFigures).mockImplementation((_season, competition) =>
          Promise.resolve(competition === 'all' ? withAssists : { ...withAssists, players: [] }),
        )

        const html = await render({ competitie: 'eredivisie' })

        expect(getSeasonReportFigures).toHaveBeenCalledWith('2026/27', 'all')
        expect(cardText(html, 'betrokken')).toContain('Er is nog geen doelpunt of assist in de verslagen.')
      })

      it('is not there for a league choice when the whole season has too few assists', async () => {
        vi.mocked(getSeasonReportFigures).mockImplementation((_season, competition) =>
          Promise.resolve(competition === 'all' ? fewAssists : withAssists),
        )

        expect(cardsOf(await render({ competitie: 'eredivisie' }))).not.toContain('betrokken')
      })
    })

    describe('the minutes per goal of Doelpuntenmakers (#2484)', () => {
      // Aal scored 3 goals and Cel 1, linked to the players 1 and 3 of the reports.
      const players = [scorer(1, 'Aal', 3, 0, 260), scorer(3, 'Cel', 1, 0, 90)]
      const goals = [
        goal('Jan Aal', { playerId: 1 }),
        goal('Jan Aal', { playerId: 1 }),
        goal('Jan Aal', { playerId: 1 }),
        goal('Jan Cel', { playerId: 3 }),
        goal('Jan Dom', { playerId: 4 }),
      ]
      const full = { ...figuresData, goalsFor: 5, known: 14, played: 14, players }

      beforeEach(() => {
        vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: withGoals(goals) })
        vi.mocked(getSeasonReportFigures).mockResolvedValue(full)
      })

      const scorersCard = async (searchParams?: Record<string, string>) =>
        cardText(await render(searchParams), 'doelpuntenmakers')

      it('has the column with the figure of every scorer in a report, also with one goal, and a dash without', async () => {
        const card = await scorersCard()

        expect(card).toContain('minuten per doelpunt')
        expect(card).toMatch(/1 Jan Aal 3 87 /)
        expect(card).toMatch(/2 Jan Cel 1 90 /)
        expect(card).toMatch(/3 Jan Dom 1 – niet bekend/)
        expect(card).not.toContain('per wedstrijd')
      })

      it('says which goals and matches the figure counts only when the reports miss some', async () => {
        // Dom is in no report, so a goal is missing although every match has a report.
        expect(await scorersCard()).toContain(
          'Minuten per doelpunt telt 4 van de 5 doelpunten, uit 14 van de 14 wedstrijden.',
        )

        vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...full, players: [...players, scorer(4, 'Dom', 1, 0)] })

        expect(await scorersCard()).not.toContain('Minuten per doelpunt telt')
      })

      it('links to all the players on the minutes per goal, with the choice of competition', async () => {
        expect(await render()).toContain('href="/spelers/speeltijd/alle-spelers?sorteer=minuten-per-doelpunt"')
        expect(await render({ competitie: 'eredivisie' })).toContain(
          'href="/spelers/speeltijd/alle-spelers?competitie=eredivisie&amp;sorteer=minuten-per-doelpunt"',
        )
        expect(getSeasonReportFigures).toHaveBeenCalledWith('2026/27', 'league')
      })

      it('has the goals alone, without line or link, when the reports cover less than half', async () => {
        vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...full, known: 6 })

        const html = await render()

        expect(cardText(html, 'doelpuntenmakers')).not.toContain('minuten per doelpunt')
        expect(html).not.toContain('sorteer=minuten-per-doelpunt')

        vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...full, known: 7 })

        expect(await scorersCard()).toContain('minuten per doelpunt')
      })
    })

    it('says on every card of a season that is partly covered from how many matches it comes', async () => {
      const html = await render()

      for (const id of ['assists', 'invallers-die-scoorden']) {
        expect(cardText(html, id)).toContain('Van 2 van de 14 wedstrijden kennen we')
      }
    })

    it('has no line about missing line-ups for a season with a report', async () => {
      expect(await render()).not.toContain('hebben we geen opstellingen')
    })

    it('has the line of a season without a report, with a link to the latest season with line-ups that keeps the choice', async () => {
      vi.mocked(getReportSeasons).mockResolvedValue(['1990/91', '2005/06'])
      vi.mocked(getSeasonReportFigures).mockResolvedValue(noReports)

      const html = await render({ competitie: 'beker' })

      expect(html).toContain('Van 2026/27 hebben we geen opstellingen, dus er staan geen assists en invallers. ')
      expect(html).toContain('<a href="/spelers/speeltijd/2005-06?competitie=beker">Bekijk Speeltijd van 2005/06</a>')
      expect(cardsOf(html)).not.toContain('assists')
      expect(cardsOf(html)).not.toContain('invallers-die-scoorden')
      // The line comes after the line "Sinds …" and the key figures are those of before.
      expect(html.indexOf('Sinds ')).toBeLessThan(html.indexOf('hebben we geen opstellingen'))
      expect(figuresOf(html)[2]).toMatch(/^\d+ strafschoppen? benut/)
    })

    it('has the line without a link when no season has line-ups, or when the seasons could not be read', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

      vi.mocked(getSeasonReportFigures).mockResolvedValue(noReports)
      vi.mocked(getReportSeasons).mockResolvedValue([])

      const none = await render()

      expect(none).toContain('dus er staan geen assists en invallers.')
      expect(none).not.toContain('Bekijk Speeltijd')

      vi.mocked(getReportSeasons).mockRejectedValue(new Error('down'))

      const unread = await render()

      expect(unread).toContain('dus er staan geen assists en invallers.')
      expect(unread).not.toContain('Bekijk Speeltijd')
      expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the seasons with reports'))
    })

    it('shows the page of before, without the cards and the line, and logs the error, when the reports could not be read', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

      vi.mocked(getSeasonReportFigures).mockRejectedValue(new Error('down'))

      const html = await render()

      expect(html).not.toContain('Er ging iets mis')
      expect(cardsOf(html)).toEqual([
        'doelpuntenmakers',
        'matchwinnaars',
        'records',
        'hattricks',
        'strafschoppen',
        'doelpunten-per-linie',
      ])
      expect(html).not.toContain('hebben we geen opstellingen')
      expect(figuresOf(html)[2]).toMatch(/^\d+ strafschoppen? benut, in alle competities$/)
      expect(error).toHaveBeenCalledWith(
        expect.stringContaining('Could not read the match reports for /spelers/doelpunten'),
      )
    })
  })
})
