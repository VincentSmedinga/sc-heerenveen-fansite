import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { RecordFigures } from '#src/record-figures'

import Shortcuts from '#src/app/@shortcuts/spelers/doelpunten/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getAllTimeMatches, getMatchData, getMatchSeasons, getPersonBirthDates, getRecordSeasons } from '#src/matches'
import { TopScorers } from '#src/MatchViews'
import { getRecordAddresses } from '#src/record-data'
import { scorerMatchesOf } from '#src/scorer-matches'
import { getSeasonRecordFigures } from '#src/season-record-figures'
import { matchData } from '#src/test-matches'
import { figuresData, noRecords, recordPlayer } from '#src/test-record-figures'
import { withoutIcons } from '#src/without-icons'

import CurrentPlayerGoalsPage, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPersonBirthDates: vi.fn(),
  getRecordSeasons: vi.fn(),
}))
vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn() }))
vi.mock('#src/season-record-figures', () => ({ getSeasonRecordFigures: vi.fn(), seasonHasRecords: vi.fn() }))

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

const renderWithIcons = async (searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(await CurrentPlayerGoalsPage({ searchParams: Promise.resolve(searchParams) }))

const render = async (searchParams: Record<string, string> = {}) => withoutIcons(await renderWithIcons(searchParams))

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
  vi.mocked(getAllTimeMatches).mockReset()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue({ ...matchData, season: '2026/27' })
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getPersonBirthDates).mockResolvedValue(new Map())
  vi.mocked(getRecordSeasons).mockResolvedValue([])
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  // Most tests are of a season without a record: the page has the cards and figures of before.
  vi.mocked(getSeasonRecordFigures).mockReset()
  vi.mocked(getSeasonRecordFigures).mockResolvedValue(noRecords)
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
      'records-van-spelers',
      'strafschopnemers',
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

    it('stands between Doelpuntenmakers and Records, as a soft card with the players, how many wins we can’t follow and a row that opens to the matches', async () => {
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
      expect(html.indexOf('id="matchwinnaars"')).toBeLessThan(html.indexOf('id="records-van-spelers"'))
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
      // The button that opens the row comes with JavaScript; the server sends the closed panel.
      expect(card).toContain('<tr class="hf-top-scorers-panel" hidden=""')
      expect(card).toContain('aria-label="De zeges die Speler B besliste"')
      expect(card).toContain('Minuut 70')
      expect(card).not.toContain('<details')
    })

    it('says in how many wins an own goal of the opponent decided, and that no player of ours was the match winner', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: withGoals([goal('Hij', { minute: 5, ownGoal: true })]),
      })

      const text = textOf(await render())

      expect(text).toContain('Dit seizoen had nog geen zege een matchwinnaar.')
      expect(text).toContain('Bij 1 zege was een eigen doelpunt van de tegenstander beslissend.')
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

  it('names TheStatsAPI in the credit when the records of the season come from it (#2840)', async () => {
    expect(await render()).not.toContain('TheStatsAPI')

    vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...noRecords, fromStatsApi: true })

    expect(await render()).toContain('TheStatsAPI')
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
    expect(html.indexOf('id="doelpuntenmakers"')).toBeLessThan(html.indexOf('id="records-van-spelers"'))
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
    expect(league).toContain('<p class="hf-meta">1 speler heeft gescoord</p>')
    expect(all).toContain('<p class="hf-meta">2 spelers hebben gescoord</p>')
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
    expect(html).not.toContain('id="records-van-spelers"')
    expect(html).not.toContain('id="meerdere-doelpunten"')
    expect(html).not.toContain('id="strafschopnemers"')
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

    expect(metadata.title).toBe('Doelpuntenmakers 2026/27')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/doelpunten')
    expect(metadata.description).toContain('doelpuntenmakers')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })

  it('has no line under the key figures that puts the season next to all seasons (#2485)', async () => {
    expect(await render()).not.toContain('Sinds')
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

describe('the cards Records van spelers, Meerdere doelpunten and Strafschopnemers of a season', () => {
  it('lists under Meerdere doelpunten every time with two goals or more, the most first', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: twoMatches(
        [goal('Speler A'), goal('Speler A'), goal('Speler A'), goal('Speler B'), goal('Speler B')],
        [goal('Speler B'), goal('Speler B'), goal('Speler C'), goal('Speler C')],
      ),
    })

    const card = cardOf(await render(), 'meerdere-doelpunten')

    expect(card).toMatch(/Speler A .* 3 doelpunten .*Speler B .* 2 doelpunten/)
    expect(card.match(/ 2 doelpunten/g)).toHaveLength(3)
  })

  it('has under Meerdere doelpunten the match first and then the day, and nothing above the name (#2722)', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler A')]),
    })

    const card = cardOf(await render(), 'meerdere-doelpunten')

    // The name stands first, without a day above it (`cardOf` makes spaces of the fixed ones).
    expect(card).toMatch(/Meerdere doelpunten Speler A Oud Resultaat .*, · 20 sep 2026/)
  })

  it('opens each penalty taker to the matches with a penalty, without a link to all goals (#2722)', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([
        goal('Speler A', { minute: 12 }),
        goal('Speler A', { minute: 67, penalty: true }),
        goal('Speler B', { minute: 80, penalty: true }),
      ]),
    })

    const html = await render()
    const card = html.slice(html.indexOf('aria-labelledby="strafschopnemers"'))
    const panels = [...card.matchAll(/<tr class="hf-top-scorers-panel"[^>]*>(.*?)<\/div><\/td><\/tr>/gs)]
      .map(([, panel]) => panel!.replaceAll(/<[^>]+>|<!-- -->/g, ''))
      .slice(0, 2)

    // Both on the first place, each on a row of their own.
    expect(panels).toHaveLength(2)
    expect(panels[0]).toContain('67’ 2–0')
    expect(panels[0]).not.toContain('12’')
    expect(panels[0]).not.toContain('str.')
    expect(card).toContain('aria-label="De wedstrijden waarin Speler A een strafschop benutte"')
    expect(html).not.toContain('Alle doelpunten van')
  })

  it('leaves the card out without such a time, and keeps Strafschopnemers', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler B')]),
    })

    const html = await render()

    expect(html).not.toContain('id="meerdere-doelpunten"')
    expect(cardOf(html, 'strafschopnemers')).toContain('Strafschopnemers 0 van de 2')
  })

  it('says how many of the goals were a penalty, with the share, and keeps a zero as a number', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler A', { penalty: true }), goal('Speler B'), goal('Speler C')]),
    })

    const withPenalty = cardOf(await render(), 'strafschopnemers')

    expect(withPenalty).toContain('1 van de 4 doelpunten was een strafschop (25%)')
    expect(withPenalty).toMatch(/De spelers die een strafschop benutten .* 1 Speler A 1 .* 1 van de 4/)
  })

  it('says it in words when the one goal of the season was, or was not, a penalty', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A', { penalty: true })]),
    })

    expect(cardOf(await render(), 'strafschopnemers')).toContain('Ons enige doelpunt was een strafschop')

    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: withGoals([goal('Speler A')]) })

    expect(cardOf(await render(), 'strafschopnemers')).toContain('Ons enige doelpunt was geen strafschop')
  })

  it('has under Records van spelers the fastest goal, no most goals in a match and none in a season', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: twoMatches(
        [goal('Speler A', { minute: 31 }), goal('Speler A', { minute: 60 }), goal('Speler A', { minute: 70 })],
        [goal('Speler B', { minute: 3 })],
      ),
    })

    const card = cardOf(await render(), 'records-van-spelers')

    expect(card).toContain('Snelste doelpunt 3’ minuut 3 Speler B')
    expect(card).not.toContain('Meeste doelpunten in één')
    // The line of a record is the short match, with the result, and the day after it.
    expect(card).toMatch(/Oud Resultaat (thuis|uit) \d+–\d+/)
    expect(card).not.toContain('tegen Oud Resultaat')
  })

  it('has no Records van spelers when a goal without a minute leaves no record', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A', { minute: null }), goal('Speler A', { minute: null })]),
    })

    expect(await render()).not.toContain('id="records-van-spelers"')
  })

  it('has the youngest and the oldest scorer only for players with a full date of birth', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A', { personId: 11 }), goal('Speler B', { personId: 12 })]),
    })

    // Nobody has a date of birth: no age records.
    expect(cardOf(await render(), 'records-van-spelers')).not.toContain('Jongste doelpuntenmaker')

    // Only one has one: he is the youngest and the oldest, as the only one with an age.
    vi.mocked(getPersonBirthDates).mockResolvedValue(new Map([[11, '2000-01-15']]))

    const card = cardOf(await render(), 'records-van-spelers')

    expect(card).toContain('Jongste doelpuntenmaker 26 jaar en 248 dagen Speler A')
    expect(card).toContain('Oudste doelpuntenmaker 26 jaar en 248 dagen Speler A')
  })

  it('links the match of a record to its page when the season has records', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler A')]),
    })
    vi.mocked(getRecordSeasons).mockResolvedValue(['2026/27'])
    vi.mocked(getRecordAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 7', '/wedstrijden/2026-27/2026-09-20-oud-resultaat']]),
    )

    const html = await render()

    expect(html).toContain('href="/wedstrijden/2026-27/2026-09-20-oud-resultaat"')
    expect(getRecordAddresses).toHaveBeenCalledExactlyOnceWith('2026/27')
  })

  it('puts the matches of each scorer under its row, linked when the match has a page', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A', { minute: 12 }), goal('Speler A', { minute: 67, penalty: true })]),
    })
    vi.mocked(getRecordSeasons).mockResolvedValue(['2026/27'])
    vi.mocked(getRecordAddresses).mockResolvedValue(
      new Map([['Eredivisie|Speelronde 7', '/wedstrijden/2026-27/2026-09-20-oud-resultaat']]),
    )

    const html = await render()
    const panel = /<tr class="hf-top-scorers-panel"[^>]*>(.*?)<\/div><\/td><\/tr>/s.exec(html)?.[1] ?? ''

    expect(panel).toContain('De wedstrijden waarin Speler A scoorde')
    expect(panel).toContain('href="/wedstrijden/2026-27/2026-09-20-oud-resultaat"')
    const words = panel.replaceAll(/<[^>]+>|<!-- -->/g, '')

    // What is seen and what is heard stand next to each other in the HTML.
    expect(words).toContain('20 sep 2026, · Doelpunt,  12’ 1–0Minuut 12, stand 1 tegen 0, voor')
    expect(words).toContain('67’ 2–0 str.Minuut 67, stand 2 tegen 0, voor, strafschop')
    expect(panel).toContain('str. strafschop')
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

  it('asks for the pages of the matches of a season without records too, and logs a failure without breaking the cards', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler A')]),
    })

    await render()

    expect(getRecordAddresses).toHaveBeenCalledExactlyOnceWith('2026/27')

    vi.mocked(getRecordAddresses).mockRejectedValue(new Error('connect ECONNREFUSED'))
    vi.mocked(getPersonBirthDates).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('id="records-van-spelers"')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the match records'))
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

    expect(cardOf(all, 'strafschopnemers')).toContain('1 van de 5 doelpunten was een strafschop (20%)')
    expect(cardOf(league, 'strafschopnemers')).toContain('0 van de 4 doelpunten waren strafschoppen (0%)')
    for (const id of ['records-van-spelers', 'strafschopnemers']) {
      expect(cardOf(league, id)).toContain('Van 1 van de 3 wedstrijden kennen we de doelpuntenmakers niet.')
    }
  })

  describe('with match records (#2311)', () => {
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
      recordPlayer(id, `Jan ${family}`, {
        assists,
        goals,
        matches: 10,
        minutes,
        personFamilyName: family,
        personGivenName: 'Jan',
      })
    // 12 goals, 9 of them with an assist: 75%, and 12 of the 14 matches have a record.
    const withAssists: RecordFigures = {
      ...figuresData,
      players: [scorer(1, 'Aal', 6, 0), scorer(2, 'Bok', 3, 3), scorer(3, 'Cel', 3, 6)],
    }
    // 12 goals, 6 with an assist: 50%.
    const fewAssists: RecordFigures = {
      ...figuresData,
      players: [scorer(1, 'Aal', 6, 0), scorer(2, 'Bok', 3, 3), scorer(3, 'Cel', 3, 0)],
    }

    beforeEach(() => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue(figuresData)
      vi.mocked(getRecordSeasons).mockResolvedValue(['2005/06', '2026/27'])
    })

    it('has the players left, in white, and the goals themselves right, in soft, with the substitutes between Strafschoppen and the lines', async () => {
      const html = await render()

      expect(columnsOf(html)).toEqual({
        left: ['doelpuntenmakers', 'assists'],
        right: ['matchwinnaars', 'records-van-spelers', 'strafschopnemers', 'invallers-die-scoorden'],
      })
      expect(getSeasonRecordFigures).toHaveBeenCalledWith('2026/27', 'all')
      for (const id of ['doelpuntenmakers', 'assists']) {
        expect(html).toMatch(new RegExp(`class="hf-card hf-card-shareable" aria-labelledby="${id}"`))
      }
      for (const id of ['matchwinnaars', 'records-van-spelers', 'strafschopnemers', 'invallers-die-scoorden']) {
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
        'aria-label="De matchwinnaars, de records, de strafschopnemers en de invallers die scoorden"',
      )
    })

    it('has the third key figure of the goals with an assist, and says from how many matches', async () => {
      expect(figuresOf(await render())).toEqual([
        '4 van de 8 doelpunten van spelers, in alle competities',
        '3 spelers scoorden, in alle competities',
        '10 doelpunten met een assist, in alle competities, uit 12 van 14 wedstrijden met een opstelling',
        '0 eigen doelpunten, 0 voor ons, 0 tegen ons',
      ])
    })

    it('keeps the penalties as the third key figure when no record has an assist', async () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue({
        ...figuresData,
        players: figuresData.players.map((player) => ({ ...player, assists: 0 })),
      })

      expect(figuresOf(await render())[2]).toMatch(/^\d+ strafschoppen? benut, in alle competities$/)
    })

    it('has Assists and Invallers die scoorden for a season with a record, also when the choice of competition has none', async () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...figuresData, known: 0, players: [] })

      const html = await render({ competitie: 'beker' })

      expect(cardsOf(html)).not.toContain('assists')
      expect(html).toContain('Er is nog geen assist in de wedstrijdgegevens.')
      expect(cardsOf(html)).toContain('invallers-die-scoorden')
      expect(getSeasonRecordFigures).toHaveBeenCalledWith('2026/27', 'cup')
    })

    it('has no card Assists for a season without a list, and says why once at the bottom (#2707)', async () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue(fewAssists)

      const html = await render()
      const sentence = 'Van de 12 doelpunten zonder strafschop kennen we er bij 3 de assist.'

      expect(cardsOf(html)).not.toContain('assists')
      expect(html).toContain('aria-label="De doelpuntenmakers van het seizoen"')
      expect(html.split(sentence)).toHaveLength(2)
      expect(html.indexOf(sentence)).toBeGreaterThan(html.indexOf('style="grid-area:side"'))
      expect(html.indexOf(sentence)).toBeGreaterThan(html.indexOf('aria-labelledby="invallers-die-scoorden"'))
      expect(expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), html)).toBe(5)
    })

    it('has the card Assists for a season with a list, without the sentence at the bottom', async () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue(withAssists)

      const html = await render()

      expect(cardsOf(html)).toContain('assists')
      expect(html).not.toContain('de assist.')
      expect(html).not.toContain('geen assist in de wedstrijdgegevens')
    })

    it('opens each player of Assists to the matches of his assists (#2722)', async () => {
      const [first, ...others] = withAssists.players
      vi.mocked(getSeasonRecordFigures).mockResolvedValue({
        ...withAssists,
        players: [
          {
            ...first!,
            assistMatches: [
              {
                competition: 'Eredivisie',
                goals: [{ assisted: true, minute: 33, ours: true, penalty: false, stoppageMinutes: null }],
                round: 'Speelronde 7',
              },
            ],
            assists: 20,
          },
          ...others,
        ],
      })

      // With the icons, which `render` leaves out.
      const html = await renderWithIcons()
      const card = html.slice(html.indexOf('aria-labelledby="assists"'))
      const panel = /<tr class="hf-top-scorers-panel"[^>]*>(.*?)<\/div><\/td><\/tr>/s.exec(card)?.[1] ?? ''

      expect(panel).toMatch(/aria-label="De wedstrijden waarin [^"]+ een assist gaf"/)
      // The boot of the assist, not the ball of a goal, and "Assist" for a screen reader.
      expect(panel).toContain('hf-match-icon-boot')
      expect(panel).not.toContain('hf-match-icon-ball')
      expect(panel.replaceAll(/<[^>]+>|<!-- -->/g, '')).toMatch(/Assist, .*33’/u)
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
          html.indexOf('</section>', html.indexOf('aria-labelledby="invallers-die-scoorden"')),
        )
      const panels = (html: string) =>
        [...card(html).matchAll(/<tr class="hf-top-scorers-panel"[^>]*>(.*?)<\/div><\/td><\/tr>/gs)].map(
          ([, panel]) => panel!,
        )
      const words = (html: string) => html.replaceAll(/<[^>]+>|<!-- -->/g, ' ').replaceAll(/\s+/g, ' ')

      beforeEach(() => {
        vi.mocked(getSeasonRecordFigures).mockResolvedValue(figures)
        vi.mocked(getRecordAddresses).mockResolvedValue(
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
        // The arrow of coming on stands in the place of the word, and a ball before each goal.
        const [, vosWithIcons] = panels(await renderWithIcons())
        expect(vosWithIcons).toContain('hf-match-icon-arrow-in')
        expect(vosWithIcons!.match(/class="hf-match-icon-ball"/g)).toHaveLength(2)
        expect(words(vos!)).not.toContain('erin ')
        expect(words(vos!)).toContain('ingevallen in minuut 80')
        expect(words(vos!)).toContain('85’')
        expect(words(vos!)).toContain('88’')
      })
    })

    describe('the card Betrokken bij doelpunten (#2289)', () => {
      it('is there after Assists, white, with the goals, the assists and the bold total, when the season has the assists', async () => {
        vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...withAssists, known: 14 })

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
        vi.mocked(getSeasonRecordFigures).mockResolvedValue(fewAssists)

        expect(cardsOf(await render())).not.toContain('betrokken')

        vi.mocked(getSeasonRecordFigures).mockResolvedValue(figuresData)

        expect(cardsOf(await render())).not.toContain('betrokken')
      })

      it('follows the choice of competition and not the other way round: the season decides', async () => {
        // The whole season has the assists, the league alone has none and no goal.
        vi.mocked(getSeasonRecordFigures).mockImplementation((_season, competition) =>
          Promise.resolve(competition === 'all' ? withAssists : { ...withAssists, known: 14, players: [] }),
        )

        const html = await render({ competitie: 'eredivisie' })

        expect(getSeasonRecordFigures).toHaveBeenCalledWith('2026/27', 'all')
        expect(cardText(html, 'betrokken')).toContain('Er is nog geen doelpunt of assist in de wedstrijdgegevens.')
      })

      it('counts the goals of every match when only some matches have a line-up (#2834)', async () => {
        vi.mocked(getSeasonRecordFigures).mockResolvedValue(withAssists)

        const card = cardText(await render(), 'betrokken')

        // Proefman scored 2 goals in a match without a line-up, so we don't know the assists.
        expect(card).toContain('Proefman 2 – niet bekend – niet bekend')
        expect(card).not.toContain('Proefman 2 0')
        expect(card).toContain('Een streepje: van deze speler hebben we geen opstelling')
        expect(card).toContain('Van 2 van de 14 wedstrijden kennen we de assists niet.')
      })

      it('explains no dash when every player has a match with a line-up (#2847)', async () => {
        vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...withAssists, known: 14 })

        const card = cardText(await render(), 'betrokken')

        expect(card).not.toContain('niet bekend')
        expect(card).not.toContain('Een streepje')
      })

      it('is not there for a league choice when the whole season has too few assists', async () => {
        vi.mocked(getSeasonRecordFigures).mockImplementation((_season, competition) =>
          Promise.resolve(competition === 'all' ? fewAssists : withAssists),
        )

        expect(cardsOf(await render({ competitie: 'eredivisie' }))).not.toContain('betrokken')
      })
    })

    describe('the minutes per goal of Doelpuntenmakers (#2484)', () => {
      // Aal scored 3 goals and Cel 1, linked to the players 1 and 3 of the records.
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
        vi.mocked(getSeasonRecordFigures).mockResolvedValue(full)
      })

      const scorersCard = async (searchParams?: Record<string, string>) =>
        cardText(await render(searchParams), 'doelpuntenmakers')

      it('has the column with the figure of every scorer in a record, also with one goal, and a dash without', async () => {
        const card = await scorersCard()

        expect(card).toContain('minuten per doelpunt')
        expect(card).toMatch(/1 Jan Aal 3 87 /)
        expect(card).toMatch(/2 Jan Cel 1 90 /)
        expect(card).toMatch(/gedeeld 2 Jan Dom 1 – niet bekend/)
        expect(card).not.toContain('per wedstrijd')
      })

      it('says which goals and matches the figure counts only when the records miss some', async () => {
        // Dom is in no record, so a goal is missing although every match has a record.
        expect(await scorersCard()).toContain(
          'Minuten per doelpunt telt 4 van de 5 doelpunten, uit 14 van de 14 wedstrijden.',
        )

        vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...full, players: [...players, scorer(4, 'Dom', 1, 0)] })

        expect(await scorersCard()).not.toContain('Minuten per doelpunt telt')
      })

      it('links to all the players on the minutes per goal, with the choice of competition', async () => {
        expect(await render()).toContain('href="/spelers/speeltijd/alle-spelers?sorteer=minuten-per-doelpunt"')
        expect(await render({ competitie: 'eredivisie' })).toContain(
          'href="/spelers/speeltijd/alle-spelers?competitie=eredivisie&amp;sorteer=minuten-per-doelpunt"',
        )
        expect(getSeasonRecordFigures).toHaveBeenCalledWith('2026/27', 'league')
      })

      it('has the goals alone, without line or link, when the records cover less than half', async () => {
        vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...full, known: 6 })

        const html = await render()

        expect(cardText(html, 'doelpuntenmakers')).not.toContain('minuten per doelpunt')
        expect(html).not.toContain('sorteer=minuten-per-doelpunt')

        vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...full, known: 7 })

        expect(await scorersCard()).toContain('minuten per doelpunt')
      })
    })

    it('says on every card of a season that is partly covered from how many matches it comes', async () => {
      const html = await render()

      for (const id of ['assists', 'invallers-die-scoorden']) {
        expect(cardText(html, id)).toContain('Van 2 van de 14 wedstrijden kennen we')
      }
    })

    it('has no line about missing line-ups for a season with a record', async () => {
      expect(await render()).not.toContain('hebben we geen opstellingen')
    })

    it('has the line of a season without a record, with a link to the latest season with line-ups that keeps the choice', async () => {
      vi.mocked(getRecordSeasons).mockResolvedValue(['1990/91', '2005/06'])
      vi.mocked(getSeasonRecordFigures).mockResolvedValue(noRecords)

      const html = await render({ competitie: 'beker' })

      expect(html).toContain('Van 2026/27 hebben we geen opstellingen, dus er staan geen assists en invallers. ')
      expect(html).toContain('<a href="/spelers/speeltijd/2005-06?competitie=beker">Bekijk Speeltijd van 2005/06</a>')
      expect(cardsOf(html)).not.toContain('assists')
      expect(cardsOf(html)).not.toContain('invallers-die-scoorden')
      // The key figures are those of before.
      expect(figuresOf(html)[2]).toMatch(/^\d+ strafschoppen? benut/)
    })

    it('has the line without a link when no season has line-ups, or when the seasons could not be read', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

      vi.mocked(getSeasonRecordFigures).mockResolvedValue(noRecords)
      vi.mocked(getRecordSeasons).mockResolvedValue([])

      const none = await render()

      expect(none).toContain('dus er staan geen assists en invallers.')
      expect(none).not.toContain('Bekijk Speeltijd')

      vi.mocked(getRecordSeasons).mockRejectedValue(new Error('down'))

      const unread = await render()

      expect(unread).toContain('dus er staan geen assists en invallers.')
      expect(unread).not.toContain('Bekijk Speeltijd')
      expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the seasons with records'))
    })

    it('shows the page of before, without the cards and the line, and logs the error, when the records could not be read', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

      vi.mocked(getSeasonRecordFigures).mockRejectedValue(new Error('down'))

      const html = await render()

      expect(html).not.toContain('Er ging iets mis')
      expect(cardsOf(html)).toEqual(['doelpuntenmakers', 'matchwinnaars', 'records-van-spelers', 'strafschopnemers'])
      expect(html).not.toContain('hebben we geen opstellingen')
      expect(figuresOf(html)[2]).toMatch(/^\d+ strafschoppen? benut, in alle competities$/)
      expect(error).toHaveBeenCalledWith(
        expect.stringContaining('Could not read the match records for /spelers/doelpunten'),
      )
    })
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('has a link to each card of the page, in its order', async () => {
    expect(expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), await render())).toBe(4)
  })
})

describe('a season of which we know too few scorers (#2610)', () => {
  const unknown = { ...played, goals: [], goalsAgainst: 0, goalsFor: 8 }
  const cardOf = (html: string) =>
    /<section[^>]*aria-labelledby="doelpuntenmakers">.*?<\/section>/s.exec(html)?.[0] ?? ''

  const season = (known: number) => {
    const scorers = Array.from({ length: known }, () => goal('Speler A'))

    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [...withGoals(scorers), { ...unknown, goalsFor: 10 - known }],
      season: '2026/27',
    })
  }

  it('lists the known scorers without places, with the sentence in place of the count', async () => {
    season(6)

    const html = await render()

    expect(cardOf(html)).toContain('We kennen de maker van 6 van de 10 doelpunten.')
    expect(cardOf(html)).toContain('Speler')
    expect(cardOf(html)).not.toContain('>plaats<')
    expect(cardOf(html)).not.toContain('gescoord')
    expect(figuresOf(html)[0]).toMatch(/^6 van de 10 doelpunten van spelers/)
  })

  it('keeps the places at exactly 70%, and the key figure still says out of how many', async () => {
    season(7)

    const html = await render()

    expect(cardOf(html)).toContain('>plaats<')
    expect(cardOf(html)).toContain('1 speler heeft gescoord')
    expect(figuresOf(html)[0]).toMatch(/^7 van de 10 doelpunten van spelers/)
  })

  it('has the plain number for a season with every scorer', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: withGoals([goal('Speler A'), goal('Speler B')]),
      season: '2026/27',
    })

    expect(figuresOf(await render())[0]).toMatch(/^2 doelpunten van spelers/)
  })
})
