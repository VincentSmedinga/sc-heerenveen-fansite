import type { PublicMatch } from '@fansite/db/queries'
import type { ReactElement } from 'react'

import { existsSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getAllMatches, getMatchData, getMatchSeasons, getSeasonFormations } from '#src/matches'
import {
  AttendanceCard,
  CleanSheetsCard,
  ExtremesCard,
  GoalsPerQuarterCard,
  HomeAwayCard,
  MatchFlowCard,
  ScoreCountsCard,
  SeasonCard,
  StreaksCard,
} from '#src/MatchViews'
import { legendsOf } from '#src/test-legend'
import { matchData } from '#src/test-matches'
import { withoutIcons } from '#src/without-icons'

import GoalsRoute from './doelpunten/page'
import ResultsRoute from './resultaten/page'
import AroundRoute from './rondom/page'
import SeasonThemeRoute from './seizoen/[seizoen]/page'
import CurrentSeasonThemeRoute from './seizoen/page'

/**
 * What the cards of a season show on the theme pages that hold them: Seizoen, Resultaten,
 * Doelpunten and Rondom. The pages themselves, with their headings, columns, key figures,
 * choices and titles, have tests of their own next to them.
 */

// The pages of the matches come from the database; a test that needs one gives it.
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn() }))

// Only the query is replaced: the split into the programme and the results is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getSeasonFormations: vi.fn(),
}))

// The afternoon of Friday 23 October 2026 in the Netherlands.
const now = new Date('2026-10-23T13:40:00Z')

/**
 * The four theme pages of the current season one after the other, so every card of a season is
 * in the HTML.
 */
async function render(searchParams: Record<string, string | string[] | undefined> = {}) {
  const query = { searchParams: Promise.resolve(searchParams) }
  const pages = [
    await CurrentSeasonThemeRoute(),
    await ResultsRoute(query),
    await GoalsRoute(query),
    await AroundRoute(query),
  ]

  return withoutIcons(pages.map((page) => renderToStaticMarkup(page)).join(''))
}

/**
 * One card on its own, for what no theme page shows: a card of a season without a played match,
 * where a page has a sentence in place of its cards, and a choice of competition on a card that
 * its page always gives every match.
 */
const cardAlone = (element: ReactElement) => withoutIcons(renderToStaticMarkup(element))

/** The page Seizoen of 2025/26, a season that is over. */
async function renderEarlierSeason() {
  return withoutIcons(renderToStaticMarkup(await SeasonThemeRoute({ params: Promise.resolve({ seizoen: '2025-26' }) })))
}

/** The address `?competitie=eredivisie`: the cards count the Eredivisie alone. */
const eredivisie = { competitie: 'eredivisie' }

/** The part of the HTML under the heading of the card with this id, up to the next heading. */
function section(html: string, id: string) {
  const start = html.indexOf(`<h2 class="hf-heading-2 hf-heading-anchored" id="${id}">`)
  const end = html.indexOf('<h', start + 1)

  return html.slice(start, end === -1 ? undefined : end)
}

/** The whole card of the heading with this id, with its list. */
function wholeCard(html: string, id: string) {
  const start = html.indexOf(`id="${id}"`)

  return html.slice(start, html.indexOf('</section>', start))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([])
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getSeasonFormations).mockReset()
  vi.mocked(getSeasonFormations).mockResolvedValue([])
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27'])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

/** The test data with two more goals, for 8 with a minute: below that it is a sentence. */
const paddedMatches = matchData.matches.map((match, index) =>
  index === matchData.matches.findIndex(({ goals }) => goals.length > 0)
    ? {
        ...match,
        goals: [
          ...match.goals,
          ...[20, 25].map((minute, side) => ({ ...match.goals[0]!, minute, ours: side === 0, stoppageMinutes: null })),
        ],
      }
    : match,
)

describe('the cards of the theme pages of a season', () => {
  describe('the order of the parts of a card', () => {
    // The parts of a card stand in a fixed order: the heading, the explanation, the content,
    // the legend, the count with the sentences that go with it, the link, and the credit.
    /** Fails when a part is missing, or stands before the one in front of it. */
    function expectInOrder(card: string, parts: string[]) {
      const places = parts.map((part) => card.indexOf(part))

      expect(places.filter((place) => place === -1).length, `missing from the card: ${parts.join(' | ')}`).toBe(0)
      expect(places, parts.join(' | ')).toEqual([...places].sort((a, b) => a - b))
    }

    it('links the streaks of the current season to all its matches', async () => {
      expect(section(await render(), 'reeksen')).toContain('href="/wedstrijden"')
    })

    it('has the explanation of the streaks under the heading and above the table', async () => {
      expectInOrder(section(await render(), 'reeksen'), ['</h2>', 'Aantal wedstrijden achter elkaar', '<table'])
    })

    it('has the legend of a table under it, and the count last', async () => {
      const html = await render(eredivisie)

      expectInOrder(section(html, 'hoe-de-wedstrijden-verlopen'), [
        '</h2>',
        '<table',
        'class="hf-table-legend"',
        'Na een voorsprong',
        'Telt de gespeelde wedstrijden met een uitslag in de Eredivisie.',
      ])
    })

    it('has the key of the chart of the season under the chart, with the table of the same numbers after it', async () => {
      expectInOrder(section(await render(), 'verloop-van-het-seizoen'), [
        '</h2>',
        'hf-form-chart',
        'hf-form-chart-key',
        '<table',
      ])
    })

    it('has the count under the content on the cards that count', async () => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: paddedMatches })

      const html = await render()

      expectInOrder(section(html, 'thuis-en-uit'), ['</h2>', '<table'])
      expectInOrder(section(html, 'doelpunten-per-kwartier'), ['</h2>', '<table'])
      expectInOrder(section(html, 'records'), ['</h2>', '<dl', 'het vroegste en laatste doelpunt niet.'])
    })

    it('has the sentence about extra time right after the count', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: paddedMatches.map((match) => (match.goals.length > 0 ? { ...match, extraTime: true } : match)),
      })

      expectInOrder(section(await render(), 'doelpunten-per-kwartier'), [
        '</h2>',
        '<table',
        'Doelpunten in de verlenging',
      ])
    })
  })

  it('has no order or style attribute but the width of a key figure, the length of a bar and the place of a label or a bar of a chart, the height of a chart and the gap between the keys of its legend, so the order on a phone is the order in the source', async () => {
    expect(await render()).not.toMatch(
      / style="(?!grid-area:[a-z-]+"|--hf-page-areas-narrow:[^"]*"|--hf-key-figure-width:[\d.]+"|--hf-bar-share:[\d.]+""|--hf-data-table-group-row:\d+"|--hf-split-bar-count:\d+"|--hf-bar-chart-(?:slots|at|share|across):[\d.]+(?:;--hf-bar-chart-at:[\d.]+)?"|--hf-bar-chart-height:[\d.]+rem;--hf-bar-chart-slots:\d+"|margin-inline-start:1rem")|order:/,
    )
  })

  it('names each card by its heading, so a link with a hash has a target', async () => {
    const html = await render()

    for (const id of ['verloop-van-het-seizoen', 'reeksen', 'thuis-en-uit', 'toeschouwers', 'records']) {
      expect(html).toMatch(new RegExp(`<section class="hf-card[ a-z-]*" aria-labelledby="${id}">`))
    }
  })

  it('lets the visitor make an image of each of the eleven cards', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: paddedMatches })

    const html = await render()
    const shareable = [...html.matchAll(/<section class="[^"]*hf-card-shareable[^"]*" aria-labelledby="([^"]+)"/g)].map(
      ([, id]) => id,
    )

    expect(shareable).toEqual([
      'verloop-van-het-seizoen',
      'reeksen',
      'uitslagen-geteld',
      'hoe-de-wedstrijden-verlopen',
      'speelmoment',
      'thuis-en-uit',
      'records',
      'doelpunten-per-kwartier',
      'doelpunten-in-een-wedstrijd',
      'de-nul-gehouden',
      'toeschouwers',
    ])
    expect(html.match(/data-hf-card-share(?!-skip)/g)).toHaveLength(11)
  })

  it('has no button for an image on a card that has no facts yet', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [], standings: [] })

    expect(await render()).not.toContain('hf-card-shareable')
  })

  it('keeps the images as they were, without a season on them', async () => {
    expect(await render()).not.toContain('Seizoen 2026/27 ·')
  })

  describe('the clean sheets', () => {
    // Played matches that don't have a clean sheet are the rounds 7 and 9. The cup tie of the
    // test data (away) and the round 8 (at home) are the two with a clean sheet.
    const manyMatches = (cleanSheets: number): PublicMatch[] =>
      Array.from({ length: cleanSheets }, (_, index) => ({
        ...matchData.matches[1]!,
        goals: [],
        goalsAgainst: 0,
        home: index % 2 === 0,
        matchDate: `2026-09-${String(index + 1).padStart(2, '0')}`,
        opponent: `Proefclub ${index + 1}`,
        round: `Speelronde ${100 + index}`,
      }))

    /** The text of some HTML, as a screen reader and a copy have it. */
    const plain = (html: string) => html.replaceAll(/<[^>]*>/g, '').replaceAll('\u2060', '')

    it('shows the count, and under it every clean sheet in one list', async () => {
      const sheets = wholeCard(await render(), 'de-nul-gehouden')

      expect(sheets).toContain('<p>2 keer de nul gehouden in 4 wedstrijden</p>')
      expect(sheets.match(/<ul/g)).toHaveLength(1)
      expect(sheets.match(/<li/g)).toHaveLength(2)
      // The home club and its goals come first: our 1–0 away is "SV Proefdorp uit 0–1".
      expect(plain(sheets)).toContain('Testdorp FC thuis 2–0, 2 tegen 0, gewonnenEredivisie · Speelronde 8')
      expect(plain(sheets)).toContain('SV Proefdorp uit 0–1, 0 tegen 1, gewonnenKNVB Beker · Tweede ronde')
      expect(sheets).not.toContain('hf-match')
      expect(sheets).not.toContain('okt')
      expect(sheets).not.toContain('Stadion Proeflaan')
      expect(sheets).not.toContain('Oud Resultaat')
      expect(sheets).not.toContain('Voorbeeld United')
    })

    it('names the competition and the round, also under one competition', async () => {
      const league = wholeCard(await render(eredivisie), 'de-nul-gehouden')

      expect(plain(league)).toContain('Eredivisie · Speelronde 8')
      expect(league).not.toContain('KNVB Beker')
    })

    it('counts a 0–0 and a match that went to extra time, and not a match that is postponed or still to come', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [
          ...matchData.matches,
          { ...matchData.matches[1]!, extraTime: true, goalsFor: 0, opponent: 'Nul Nul FC', round: 'Derde ronde' },
        ],
      })

      const sheets = wholeCard(await render(), 'de-nul-gehouden')

      expect(sheets).toContain('3 keer de nul gehouden in 5 wedstrijden')
      expect(plain(sheets)).toContain('Nul Nul FC thuis 0–0, 0 tegen 0, na verlenging, gelijkgespeeld\u00a0n.v.')
      expect(plain(sheets)).toContain('n.v. na verlenging')
      expect(sheets).not.toContain('Demo Boys')
      expect(sheets).not.toContain('Proefstad SV')
    })

    it('shows all the clean sheets of the season, newest first, without a button, a link to the search or anchors', async () => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: manyMatches(21) })

      const sheets = wholeCard(await render({ nul: '15' }), 'de-nul-gehouden')

      expect(sheets).toContain('21 keer de nul gehouden in 21 wedstrijden')
      expect(sheets.match(/<li/g)).toHaveLength(21)
      expect(sheets.indexOf('Proefclub 21')).toBeLessThan(sheets.indexOf('Proefclub 19'))
      expect(sheets.indexOf('Proefclub 20')).toBeLessThan(sheets.indexOf('Proefclub 18'))
      expect(sheets).not.toContain('<button')
      expect(sheets).not.toContain('<form')
      expect(sheets).not.toContain('Laad')
      expect(sheets).not.toContain('/wedstrijden/zoeken')
      expect(sheets).not.toMatch(/id="nul-\d/)
    })

    it('says so when no match is played yet', () => {
      const unplayed = matchData.matches.filter((match) => match.status !== 'played')
      const sheets = section(cardAlone(<CleanSheetsCard competition="all" matches={unplayed} />), 'de-nul-gehouden')

      expect(sheets).toContain('We hebben nog geen gespeelde wedstrijden van dit seizoen.')
      expect(sheets).not.toContain('<ul')
    })

    it('says so when no clean sheet is kept yet', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.filter((match) => match.goalsAgainst !== 0),
      })

      const sheets = section(await render(), 'de-nul-gehouden')

      expect(sheets).toContain('Nog niet de nul gehouden dit seizoen.')
      expect(sheets).not.toContain('<ul')
    })

    it('says without "nog" that a season that is over had no clean sheet', () => {
      const conceded = matchData.matches.filter((match) => match.goalsAgainst !== 0)
      const sheets = section(
        cardAlone(<CleanSheetsCard competition="all" matches={conceded} season="1991/92" />),
        'de-nul-gehouden',
      )

      expect(sheets).toContain('In 1991/92 hebben we de nul niet gehouden.')
      expect(sheets).not.toMatch(/nog/i)
    })

    it('is gone, with no card, when the database can not be read', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      vi.mocked(getMatchData).mockRejectedValue(new Error('down'))

      expect(await render()).not.toContain('nul-gehouden')
    })
  })

  describe('the season', () => {
    // The test data has three played matches of the Eredivisie (rounds 7, 8 and 9: a win, a win
    // and a draw) and a played cup tie, which doesn't count.
    const league = (round: string, matchDate: string, goalsFor: number, goalsAgainst: number): PublicMatch => ({
      ...matchData.matches[0]!,
      goals: [],
      goalsAgainst,
      goalsFor,
      matchDate,
      round,
    })
    /** The result and the points of each row of the table per round. */
    const results = (card: string) =>
      [...card.matchAll(/<tr><th scope="row">\d+<\/th><td[^>]*>([^<]*)<\/td><td[^>]*>(\d+)<\/td>/g)].map(
        ([, result, points]) => [result, points],
      )

    it('shows the chart, with the form and the key, and one table with the numbers of the chart', async () => {
      const card = section(await render(), 'verloop-van-het-seizoen')

      expect(card).toContain('hf-form-chart')
      expect(card).toContain('<b>W</b> winst (3 punten), <b>G</b> gelijk (1), <b>V</b> verlies (0).')
      expect(card.match(/<table/g)).toHaveLength(1)
      expect(card.indexOf('hf-form-chart')).toBeLessThan(card.indexOf('<table'))
      expect(card).toContain('Uitslagen van sc Heerenveen dit seizoen per speelronde, met de punten')
      expect(results(card)).toEqual([
        ['Winst', '3'],
        ['Winst', '3'],
        ['Gelijk', '1'],
      ])
      expect(card).not.toContain('Totaal')
    })

    it('leaves out the cup tie, in the chart and in the table', async () => {
      const card = section(await render(), 'verloop-van-het-seizoen')

      expect(results(card)).toHaveLength(3)
      expect(card).not.toContain('KNVB Beker')
    })

    it('counts the results in the order they were played, with the line once there are five', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [
          league('Speelronde 1', '2026-08-01', 0, 2),
          league('Speelronde 2', '2026-08-08', 1, 1),
          league('Speelronde 3', '2026-08-15', 1, 0),
          league('Speelronde 4', '2026-08-22', 3, 0),
          league('Speelronde 5', '2026-08-29', 0, 0),
          league('Speelronde 6', '2026-09-05', 2, 4),
        ],
      })

      const card = section(await render(), 'verloop-van-het-seizoen')

      expect(results(card).map(([result]) => result)).toEqual([
        'Verlies',
        'Gelijk',
        'Winst',
        'Winst',
        'Gelijk',
        'Verlies',
      ])
      expect(card).toContain('over 5 wedstrijden')
    })

    describe('the table per round', () => {
      const six = () =>
        vi.mocked(getMatchData).mockResolvedValue({
          ...matchData,
          matches: [
            league('Speelronde 1', '2026-08-01', 0, 2),
            league('Speelronde 2', '2026-08-08', 1, 1),
            league('Speelronde 3', '2026-08-15', 1, 0),
            league('Speelronde 4', '2026-08-22', 3, 0),
            league('Speelronde 5', '2026-08-29', 0, 0),
            league('Speelronde 6', '2026-09-05', 2, 4),
          ],
        })

      /** The rows of the fold: round, result, points and average. */
      const roundRows = (card: string) =>
        [
          ...(card.match(/<details.*<\/details>/s)?.[0] ?? '').matchAll(
            /<tr><th scope="row">([^<]*)<\/th><td[^>]*>([^<]*)<\/td><td[^>]*>([^<]*)<\/td><td[^>]*>([^<]*)<\/td><\/tr>/g,
          ),
        ].map(([, ...cells]) => cells)

      it('is a closed fold under the chart, with a row for every round played', async () => {
        six()

        const card = section(await render(), 'verloop-van-het-seizoen')

        expect(card).toMatch(/<details class="hf-disclosure"><summary>Per speelronde/)
        expect(card).not.toMatch(/<details[^>]* open/)
        expect(card.indexOf('hf-form-chart')).toBeLessThan(card.indexOf('<details'))
        expect(roundRows(card)).toHaveLength(6)
      })

      it('gives the result, the points and the average over the last five, which is what the tooltip says', async () => {
        six()

        const card = section(await render(), 'verloop-van-het-seizoen')

        expect(roundRows(card)).toEqual([
          ['1', 'Verlies', '0', '0,0'],
          ['2', 'Gelijk', '1', '0,5'],
          ['3', 'Winst', '3', '1,3'],
          ['4', 'Winst', '3', '1,8'],
          ['5', 'Gelijk', '1', '1,6'],
          ['6', 'Verlies', '0', '1,6'],
        ])
      })

      it('names its columns and says what the average is', async () => {
        six()

        const card = section(await render(), 'verloop-van-het-seizoen')

        expect(card).toContain(
          'Uitslagen van sc Heerenveen dit seizoen per speelronde, met de punten en het gemiddelde',
        )
        for (const column of ['Ronde', 'Uitslag']) {
          expect(card).toContain(`>${column}</`)
        }
        // The points are an icon, with the whole word for a screen reader.
        expect(card).toContain('<span class="hf-visually-hidden">punten</span>')
        // The average is shortened to fit a phone, with the whole word for a screen reader.
        expect(card).toContain('<span aria-hidden="true">Gem</span><span class="hf-visually-hidden">Gemiddelde</span>')
        expect(card).toContain('Gem is het gemiddelde aantal punten per wedstrijd over de laatste 5 wedstrijden')
      })

      it('has no fold, and no table, when no match is played', async () => {
        vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [] })

        expect(section(await render(), 'verloop-van-het-seizoen')).not.toContain('<details')
      })
    })

    it('draws the line from the first match, over the matches there are while there are fewer than five', async () => {
      const card = section(await render(), 'verloop-van-het-seizoen')

      expect(card).toContain('over 3 wedstrijden: nu 2,3.')
      expect(card).not.toContain('De lijn begint na')
    })

    it('hides the chart from a screen reader and leaves the numbers to the table', async () => {
      const card = section(await render(), 'verloop-van-het-seizoen')

      expect(card).toContain('aria-hidden="true"')
      // The table and the fold are for a screen reader: only the chart is hidden.
      expect(card).not.toMatch(/<(?:table|details|summary)[^>]*aria-hidden/)
    })

    it('says so in a sentence, with no chart or table, when no match of the Eredivisie is played', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.filter((match) => match.competition !== 'Eredivisie' || match.status !== 'played'),
      })

      const card = section(await render(), 'verloop-van-het-seizoen')

      expect(card).toContain('We hebben nog geen uitslagen van dit seizoen.')
      expect(card).not.toContain('hf-form-chart')
      expect(card).not.toContain('<table')
    })

    it('says so in a sentence for a season without matches', () => {
      expect(section(cardAlone(<SeasonCard matches={[]} surface="warm" />), 'verloop-van-het-seizoen')).toContain(
        'We hebben nog geen uitslagen van dit seizoen.',
      )
    })

    it('is gone, with no card, when the database can not be read', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      vi.mocked(getMatchData).mockRejectedValue(new Error('down'))

      expect(await render()).not.toContain('verloop-van-het-seizoen')
    })
  })

  describe('the streaks', () => {
    // Six matches of the Eredivisie, won, won, drawn, won, won, drawn, and a played cup tie
    // that would change every streak, which doesn't count.
    const league = (round: number, goalsFor: number, goalsAgainst: number): PublicMatch => ({
      ...matchData.matches[0]!,
      goals: [],
      goalsAgainst,
      goalsFor,
      home: round % 2 === 1,
      matchDate: `2026-08-${String(round * 4).padStart(2, '0')}`,
      opponent: `Club ${round}`,
      round: `Speelronde ${round}`,
    })
    const cup: PublicMatch = { ...matchData.matches[3]!, goalsAgainst: 5, goalsFor: 0 }
    const season = [
      league(1, 2, 0),
      league(2, 1, 0),
      league(3, 1, 1),
      league(4, 3, 0),
      league(5, 2, 1),
      league(6, 0, 0),
    ]
    const withSeason = (matches: PublicMatch[]) =>
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [...matches, cup] })
    const rows = (card: string) =>
      [...card.matchAll(/<tr><th scope="row">([^<]*)<\/th><td[^>]*>(\d+)<\/td><td[^>]*>(\d+)<\/td><\/tr>/g)].map(
        ([, name, now, longest]) => [name, now, longest],
      )

    /** The streaks of the matches that `getMatchData` answers, for the league alone. */
    const leagueStreaks = async () =>
      section(
        cardAlone(<StreaksCard competition="league" matches={(await getMatchData('2026/27')).matches} now={now} />),
        'reeksen',
      )

    it('shows a table with a row for each of the six streaks, as it stands now and the longest', async () => {
      withSeason(season)

      const card = await leagueStreaks()

      expect(card).toContain('De reeksen van sc Heerenveen in de Eredivisie dit seizoen')
      expect([...card.matchAll(/<th [^>]*scope="col"[^>]*>([^<]*)<\/th>/g)].map(([, name]) => name)).toEqual([
        'Reeks',
        'Nu',
        'Langste',
      ])
      expect(rows(card)).toEqual([
        ['Ongeslagen', '6', '6'],
        ['Gewonnen', '0', '2'],
        ['Zonder winst', '1', '1'],
        ['Verloren', '0', '0'],
        ['Gescoord', '0', '5'],
        ['De nul gehouden', '1', '2'],
      ])
    })

    it('does not count the cup tie, in the streaks or in the lines', async () => {
      withSeason(season)

      const card = await leagueStreaks()

      expect(card).not.toContain('SV Proefdorp')
      expect(card).not.toContain('KNVB Beker')
    })

    it('shows the latest five matches, the oldest first, as letters and as lines with the opponent and the score', async () => {
      withSeason(season)

      const card = await leagueStreaks()
      const lines = [...card.matchAll(/<div class="hf-match">(.*?)<\/div>/g)].map(([, line]) => line ?? '')

      expect(card.match(/hf-mark-row-mark hf-chart-tone-(\w+)">(\w)</g)).toEqual([
        'hf-mark-row-mark hf-chart-tone-positive">W<',
        'hf-mark-row-mark hf-chart-tone-neutral">G<',
        'hf-mark-row-mark hf-chart-tone-positive">W<',
        'hf-mark-row-mark hf-chart-tone-positive">W<',
        'hf-mark-row-mark hf-chart-tone-neutral">G<',
      ])
      expect(card).toContain('Laatste wedstrijden: winst, gelijk, winst, winst, gelijk')
      expect(lines).toHaveLength(5)
      expect(lines.map((line) => line.match(/Club \d/)?.[0])).toEqual([
        'Club 2',
        'Club 3',
        'Club 4',
        'Club 5',
        'Club 6',
      ])
      // Club 2 won 1–0 for us, away, so the home club and its goal come first: 0–1.
      expect(lines[0]).toMatch(/Club 2<\/span>.*0–1.*0 tegen 1.*sc Heerenveen/)
      expect(lines[4]).toContain('0 tegen 0')
    })

    it('puts the signs in words for a screen reader and hides only the letters', async () => {
      withSeason(season)

      const card = await leagueStreaks()

      expect(card).toContain('<span aria-hidden="true" class="hf-mark-row-marks">')
      expect(card.match(/<table[^>]*>.*<\/table>/s)?.[0]).not.toContain('aria-hidden')
    })

    it('says on how many matches it is based, and the same with one match', async () => {
      withSeason(season)

      expect(await leagueStreaks()).not.toContain(' kennen we ')

      withSeason(season.slice(0, 1))

      const card = await leagueStreaks()

      expect(card).not.toContain(' kennen we ')
      expect(card).not.toContain('alle 1')
    })

    it('shows the matches there are when fewer than five are played', async () => {
      const card = await leagueStreaks()

      expect(card.match(/<div class="hf-match"/g)).toHaveLength(3)
      expect(card).not.toContain(' kennen we ')
    })

    it('shows one line, one letter and the table for one played match', async () => {
      withSeason([league(1, 0, 1)])

      const card = await leagueStreaks()

      expect(card.match(/<div class="hf-match"/g)).toHaveLength(1)
      expect(card.match(/class="hf-mark-row-mark /g)).toHaveLength(1)
      expect(rows(card)).toContainEqual(['Verloren', '1', '1'])
    })

    it('says so in a sentence, with no table or lines, when no match of the Eredivisie is played', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.filter((match) => match.competition !== 'Eredivisie' || match.status !== 'played'),
      })

      const card = await leagueStreaks()

      expect(card).toContain('We hebben nog geen uitslagen van dit seizoen.')
      expect(card).not.toContain('<table')
      expect(card).not.toContain('hf-short-line')
      expect(card).not.toContain(' kennen we ')
      expect(card).not.toContain('hf-card-shareable')
    })

    it('says so in a sentence for a season without matches', () => {
      expect(section(cardAlone(<StreaksCard competition="league" matches={[]} now={now} />), 'reeksen')).toContain(
        'We hebben nog geen uitslagen van dit seizoen.',
      )
    })
  })

  describe('home and away', () => {
    // The test data has three played matches of the Eredivisie: two at home (3-1 and 2-0) and
    // one away (2-2), and a played cup tie away, which doesn't count.
    const rows = (card: string) =>
      [...card.matchAll(/<tr><th scope="row">([^<]*)<\/th><td[^>]*>([^<]*)<\/td><td[^>]*>([^<]*)<\/td><\/tr>/g)].map(
        ([, header, home, away]) => [header, home, away],
      )

    it('shows a table with the columns home and away, no total, a caption for a screen reader and no chart', async () => {
      const card = section(await render(eredivisie), 'thuis-en-uit')

      expect(card.match(/<table/g)).toHaveLength(1)
      expect(card).toContain(
        '<caption class="hf-visually-hidden">De uitslagen van sc Heerenveen thuis en uit dit seizoen</caption>',
      )
      // Each column has an icon for the eye (left out of this markup), its word for a screen
      // reader and in the title, and the legend under the table says the same words.
      expect(
        [
          ...card.matchAll(
            /<th class="hf-numeric" scope="col"><span title="([^"]+)"><span class="hf-visually-hidden">([^<]+)<\/span><\/span><\/th>/g,
          ),
        ].map(([, title, name]) => [title, name]),
      ).toEqual([
        ['Thuis', 'thuis'],
        ['Uit', 'uit'],
      ])
      expect(legendsOf(card)).toEqual(['thuis, uit'])
      expect(card).not.toContain('Totaal')
      expect(card).not.toContain('hf-form-chart')
    })

    it('counts the played matches of the Eredivisie, with a comma and two digits for an average', async () => {
      expect(rows(section(await render(eredivisie), 'thuis-en-uit'))).toEqual([
        ['Gespeeld', '2', '1'],
        ['Gewonnen', '2', '0'],
        ['Gelijk', '0', '1'],
        ['Verloren', '0', '0'],
        ['Punten', '6', '1'],
        ['Puntengemiddelde', '3,00', '1,00'],
        ['Doelpunten voor', '5', '2'],
        ['Doelpunten tegen', '1', '2'],
        ['Doelpuntengemiddelde', '2,50', '2,00'],
        ['De nul gehouden', '1', '0'],
      ])
    })

    it('has home and away that add up to the total of the table of the season', async () => {
      const html = await render(eredivisie)
      const points = [
        ...section(html, 'verloop-van-het-seizoen').matchAll(
          /<tr><th scope="row">\d+<\/th><td[^>]*>[^<]*<\/td><td[^>]*>(\d+)<\/td>/g,
        ),
      ].map(([, value]) => Number(value))
      const split = rows(section(html, 'thuis-en-uit'))
      const sum = (name: string) => {
        const [, home, away] = split.find(([header]) => header === name) ?? []

        return String(Number(home) + Number(away))
      }

      expect(sum('Gespeeld')).toBe(String(points.length))
      expect(sum('Punten')).toBe(String(points.reduce((total, value) => total + value, 0)))
    })

    /** `count` matches won 2-0 at home or lost 0-2 away, so away has no win. */
    const side = (count: number, home: boolean) =>
      Array.from({ length: count }, (_, index) => ({
        ...matchData.matches.find((match) => match.status === 'played' && match.competition === 'Eredivisie')!,
        goalsAgainst: home ? 0 : 2,
        goalsFor: home ? 2 : 0,
        home,
        matchDate: `2025-0${index + 1}-${home ? '10' : '20'}`,
        neutral: false,
        round: `Speelronde ${index * 2 + (home ? 1 : 2)}`,
      }))
    const cardOfSides = (atHome: number, away: number) =>
      section(
        cardAlone(
          <HomeAwayCard competition="all" matches={[...side(atHome, true), ...side(away, false)]} surface="soft" />,
        ),
        'thuis-en-uit',
      )

    it('has a bar for each figure from 4 played matches on both sides, and the table with 3 on one', () => {
      expect(cardOfSides(4, 4)).toContain('hf-match-figures')
      expect(cardOfSides(4, 4)).not.toContain('hf-data-table')

      for (const [atHome, away] of [
        [3, 4],
        [4, 3],
      ] as const) {
        expect(cardOfSides(atHome, away)).not.toContain('hf-split-bar')
        expect(cardOfSides(atHome, away)).toContain('hf-data-table')
      }
    })

    it('counts in the bars what the table for a screen reader says, a 0 as an empty part', () => {
      const card = cardOfSides(4, 5)
      const bars = [
        ...card.matchAll(/<span class="hf-match-figures-label">([^<]+)<\/span><div[^>]*>(.*?)<\/div>/g),
      ].map(([, label, parts]) => [label, ...[...parts!.matchAll(/>([^<]*)<\/span>/g)].map(([, text]) => text)])

      expect(bars).toEqual([
        ['Gespeeld', '4', '5'],
        ['Gewonnen', '4', '0'],
        ['Gelijk', '0', '0'],
        ['Verloren', '0', '5'],
        ['Punten', '12', '0'],
        ['Puntengemiddelde', '3,00', '0,00'],
        ['Doelpunten voor', '8', '0'],
        ['Doelpunten tegen', '0', '10'],
        ['Doelpuntengemiddelde', '2,00', '0,00'],
        ['De nul gehouden', '4', '0'],
      ])
      expect(card).toContain('hf-split-bar-part-empty')
      expect(
        [...card.matchAll(/<tr><th scope="row">([^<]*)<\/th><td>([^<]*)<\/td><td>([^<]*)<\/td><\/tr>/g)].map(
          ([, label, atHome, away]) => [label, atHome, away],
        ),
      ).toEqual(bars)
      expect(card).toContain('<caption>De uitslagen van sc Heerenveen thuis en uit dit seizoen</caption>')
    })

    it('says on how many matches it is based on', async () => {
      expect(section(await render(eredivisie), 'thuis-en-uit')).not.toContain(' kennen we ')
    })

    it('shows a dash for an average and a 0 for a count on a side with no match yet, and says one match in the singular', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.filter((match) => match.round === 'Speelronde 7'),
      })

      const card = section(await render(eredivisie), 'thuis-en-uit')

      expect(rows(card)).toEqual([
        ['Gespeeld', '1', '0'],
        ['Gewonnen', '1', '0'],
        ['Gelijk', '0', '0'],
        ['Verloren', '0', '0'],
        ['Punten', '3', '0'],
        ['Puntengemiddelde', '3,00', '–'],
        ['Doelpunten voor', '3', '0'],
        ['Doelpunten tegen', '1', '0'],
        ['Doelpuntengemiddelde', '3,00', '–'],
        ['De nul gehouden', '0', '0'],
      ])
      expect(card).not.toContain(' kennen we ')
    })

    it('says under the table that a match on neutral ground counts for neither, and only then (#1855)', () => {
      const sentence = 'Een wedstrijd op neutraal terrein telt bij geen van beide.'
      const played = matchData.matches.filter((match) => match.status === 'played')
      const final = { ...played[0]!, neutral: true }
      const withFinal = section(
        cardAlone(<HomeAwayCard competition="all" matches={[...played, final]} surface="default" />),
        'thuis-en-uit',
      )
      const without = section(
        cardAlone(<HomeAwayCard competition="all" matches={played} surface="default" />),
        'thuis-en-uit',
      )

      expect(withFinal).toContain(sentence)
      expect(without).not.toContain(sentence)
    })

    it('says so in a sentence, with no table, when no match is played', () => {
      const html = section(
        cardAlone(<HomeAwayCard competition="league" matches={[]} surface="default" />),
        'thuis-en-uit',
      )

      expect(html).toContain('We hebben nog geen uitslagen van dit seizoen.')
      expect(html).not.toContain('<table')
      expect(html).not.toContain(' kennen we ')
    })

    it('is gone, with no card, when the database can not be read', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      vi.mocked(getMatchData).mockRejectedValue(new Error('down'))

      expect(await render(eredivisie)).not.toContain('thuis-en-uit')
    })
  })

  describe('the goals per quarter', () => {
    // The test data has two played matches with goals: round 8 (34' and 45+1' ours) and round 9
    // (12' theirs, 40' and 63' ours, 90+3' theirs). The other two have a score and no goals.
    const first = matchData.matches.find((match) => match.goals.length > 0)!
    const goalMatches = paddedMatches.filter((match) => match.goals.length > 0)
    /** A goal in the first quarter, ours or theirs. */
    const goal = (ours: boolean, minute = 10) => ({ ...first.goals[0]!, minute, ours, stoppageMinutes: null })
    const goalsOf = (goals: ReturnType<typeof goal>[]) =>
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [{ ...goalMatches[0]!, goals }] })
    const quarterCard = async () => section(await render(), 'doelpunten-per-kwartier')
    const many = (count: number, ours: boolean, minute?: number) =>
      Array.from({ length: count }, () => goal(ours, minute))

    beforeEach(() => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: paddedMatches })
    })

    it('has a key, a chart with two bars on each quarter and the numbers above them, and two tables', async () => {
      const card = await quarterCard()

      expect(card.match(/hf-bar-chart-slot-pair/g)).toHaveLength(6)
      expect(card.match(/class="hf-bar-chart-bar-label">/g)).toHaveLength(12)
      expect(card).toContain('hf-bar-chart-tight')
      expect(card.match(/<table/g)).toHaveLength(2)
      expect(card.indexOf('>tegen</p>')).toBeLessThan(card.indexOf('class="hf-bar-chart '))
      expect(card.indexOf('class="hf-bar-chart ')).toBeLessThan(card.indexOf('<table'))
    })

    it('hides the chart and its key from a screen reader and leaves the numbers to the tables', async () => {
      const card = await quarterCard()

      expect(card).toMatch(/<p aria-hidden="true"><span[^>]*hf-bar-chart-swatch[^>]*><\/span>voor/)
      expect(card).toMatch(/<div[^>]* aria-hidden="true" class="hf-bar-chart /)
      expect(card.match(/<table[^>]*>.*<\/table>/s)?.[0]).toContain('voor')
    })

    it('heads the columns with the words voor and tegen and a square that is decoration', async () => {
      const card = await quarterCard()

      for (const [tone, word] of [
        ['positive', 'voor'],
        ['negative', 'tegen'],
      ]) {
        expect(
          card.match(
            new RegExp(
              `<th[^>]*scope="col"[^>]*><span aria-hidden="true" class="hf-bar-chart-swatch hf-chart-tone-${tone}"></span>${word}</th>`,
              'g',
            ),
          ),
        ).toHaveLength(2)
      }
    })

    it('says so when the last quarter alone has the most goals for and against', async () => {
      goalsOf([...many(4, true, 80), ...many(3, false, 80), goal(true), goal(false)])

      expect(await quarterCard()).toContain(
        '<p>Het laatste kwartier levert de meeste doelpunten op: 4 voor en 3 tegen.</p>',
      )
    })

    it('says so when only our goals are the most in the last quarter', async () => {
      goalsOf([...many(4, true, 80), goal(true), ...many(3, false)])

      expect(await quarterCard()).toContain('<p>We scoorden het vaakst in het laatste kwartier: 4 van de 5.</p>')
    })

    it('says so when only the goals against are the most in the last quarter', async () => {
      goalsOf([...many(4, false, 80), goal(false), ...many(3, true)])

      expect(await quarterCard()).toContain(
        '<p>We kregen de meeste tegendoelpunten in het laatste kwartier: 4 van de 5.</p>',
      )
    })

    it('says nothing when the last quarter is not the most, also when it shares the highest', async () => {
      goalsOf([...many(2, true, 80), ...many(2, true), ...many(2, false, 80), ...many(2, false)])

      expect(await quarterCard()).not.toContain('laatste kwartier')
    })

    it.each([
      [7, 4, 3],
      [1, 1, 0],
    ])('is one sentence with %i goals, with no chart, table or button', async (total, scored, conceded) => {
      goalsOf([...many(scored, true), ...many(conceded, false)])

      const card = await quarterCard()

      expect(card).toContain(
        `<p>Van ${total} ${total === 1 ? 'doelpunt' : 'doelpunten'} kennen we de minuut: ${scored} voor en ${conceded} tegen.</p>`,
      )
      expect(card).not.toContain('hf-bar-chart')
      expect(card).not.toContain('<table')
      expect(card).not.toContain('Na de 80e minuut')
      expect(await render()).toContain(
        '<section class="hf-card hf-card-strong" aria-labelledby="doelpunten-per-kwartier">',
      )
    })

    it('has the chart from 8 goals', async () => {
      goalsOf([...many(5, true), ...many(3, false)])

      expect(await quarterCard()).toContain('hf-bar-chart')
    })

    it('has the goals for and against per quarter in the table, the six quarters in order', async () => {
      const table = section(await render(), 'doelpunten-per-kwartier').match(/<table.*<\/table>/s)?.[0] ?? ''

      expect(table.match(/<table/g)).toHaveLength(2)
      expect(table).toContain('>Eerste helft</th>')
      expect(table).toContain('>Tweede helft</th>')
      const rows = [
        ...table.matchAll(/<tr><th scope="row">([^<]*)<\/th><td[^>]*>(\d+)<\/td><td[^>]*>(\d+)<\/td><\/tr>/g),
      ]

      expect(rows.map(([, quarter, scored, conceded]) => [quarter, scored, conceded])).toEqual([
        ['1–15', '0', '1'],
        ['16–30', '1', '1'],
        ['31–45', '3', '0'],
        ['46–60', '0', '0'],
        ['61–75', '1', '0'],
        ['76–90', '0', '1'],
      ])
    })

    it('gives the table a caption for a screen reader', async () => {
      const card = section(await render(), 'doelpunten-per-kwartier')

      for (const half of [
        'de eerste helft, van minuut 1 tot en met 45',
        'de tweede helft, van minuut 46 tot en met 90',
      ]) {
        expect(card).toContain(
          `<caption class="hf-visually-hidden">Doelpunten van sc Heerenveen en van de tegenstanders per kwartier, ${half}</caption>`,
        )
      }
    })

    it('says how many of the played matches the count is based on', async () => {
      expect(section(await render(), 'doelpunten-per-kwartier')).toContain(
        'Van 2 van de 4 wedstrijden kennen we de minuten van de doelpunten niet.',
      )
    })

    it('says that extra time is left out when a match in the count went to extra time', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: paddedMatches.map((match) => (match.goals.length > 0 ? { ...match, extraTime: true } : match)),
      })

      expect(section(await render(), 'doelpunten-per-kwartier')).toContain(
        'Doelpunten in de verlenging tellen niet mee in de grafiek en de tabellen, wel in de zinnen erboven.</p>',
      )
    })

    it('has two sentences under the tables with the late goals and the goals in stoppage time, for and against', async () => {
      const card = section(await render(), 'doelpunten-per-kwartier')

      expect(card).toContain('<p>Na de 80e minuut: 0 voor, 1 tegen. In blessuretijd: 1 voor, 1 tegen.</p>')
      expect(card.indexOf('</table>')).toBeLessThan(card.indexOf('Na de 80e minuut'))
      expect(card.indexOf('In blessuretijd')).toBeLessThan(card.indexOf('kennen we'))
    })

    it('follows the switch: the cup goals count for all the matches and not for the Eredivisie', async () => {
      const cup = {
        ...goalMatches[0]!,
        competition: 'KNVB Beker' as const,
        goals: [{ ...goalMatches[0]!.goals[0]!, minute: 88, ours: true, stoppageMinutes: 2 }],
        round: 'Eerste ronde',
      }

      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [...paddedMatches, cup] })

      expect(section(await render(), 'doelpunten-per-kwartier')).toContain(
        'Na de 80e minuut: 1 voor, 1 tegen. In blessuretijd: 2 voor, 1 tegen.',
      )
      expect(section(await render(eredivisie), 'doelpunten-per-kwartier')).toContain(
        'Na de 80e minuut: 0 voor, 1 tegen. In blessuretijd: 1 voor, 1 tegen.',
      )
    })

    it('says 0, and not a blank, when there is no goal late or in stoppage time', async () => {
      goalsOf(many(8, true))

      expect(section(await render(), 'doelpunten-per-kwartier')).toContain(
        'Na de 80e minuut: 0 voor, 0 tegen. In blessuretijd: 0 voor, 0 tegen.',
      )
    })

    it('leaves the sentence about extra time out when no match in the count had it', async () => {
      expect(section(await render(), 'doelpunten-per-kwartier')).not.toContain('verlenging')
    })

    it('leaves the sentence out when only a match that is not in the count went to extra time', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: paddedMatches.map((match) => (match.goals.length === 0 ? { ...match, extraTime: true } : match)),
      })

      expect(section(await render(), 'doelpunten-per-kwartier')).not.toContain('verlenging')
    })

    it('says all the matches when every played match has its goals, and one match in the singular', async () => {
      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: goalMatches })

      expect(section(await render(), 'doelpunten-per-kwartier')).not.toContain(' kennen we ')

      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [{ ...goalMatches[0]!, goals: many(8, true) }],
      })

      expect(section(await render(), 'doelpunten-per-kwartier')).not.toContain(' kennen we ')
    })

    it('says so in a sentence, with no chart or table, when there is no goal with a minute', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.map((match) => ({ ...match, goals: [] })),
      })

      const card = section(await render(), 'doelpunten-per-kwartier')

      expect(card).toContain('We hebben nog geen doelpunten met een minuut van dit seizoen. Kijk straks nog eens.')
      expect(card).not.toContain('hf-bar-chart')
      expect(card).not.toContain('<table')
    })

    it('says so in a sentence for a season without matches', () => {
      const html = cardAlone(<GoalsPerQuarterCard competition="all" matches={[]} />)

      expect(section(html, 'doelpunten-per-kwartier')).toContain('We hebben nog geen doelpunten met een minuut')
      // The strong surface is there without a chart too.
      expect(html).toContain('<section class="hf-card hf-card-strong" aria-labelledby="doelpunten-per-kwartier">')
    })

    it('has the strong surface with the charts too', async () => {
      expect(await render()).toContain(
        '<section class="hf-card hf-card-strong hf-card-shareable" aria-labelledby="doelpunten-per-kwartier">',
      )
    })

    it('is gone, with no card, when the database can not be read', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      vi.mocked(getMatchData).mockRejectedValue(new Error('down'))

      expect(await render()).not.toContain('doelpunten-per-kwartier')
    })
  })

  describe('how the matches go', () => {
    // The test data has three played matches in the Eredivisie, two with goals: round 8 (2-0,
    // ours at 34' and 45+1') and round 9 (2-2, theirs at 12', ours at 40' and 63', theirs at
    // 90+3'). The choice is the Eredivisie, so the cup tie does not count. So we scored first
    // once and they once; at half-time we are ahead once and level once; we led in round 9 and
    // did not win it.
    const tableRows = (table: string) =>
      [...table.matchAll(/<tr><th scope="row">([^<]*)<\/th>((?:<td[^>]*>\d+<\/td>)+)<\/tr>/g)].map(
        ([, header, cells]) => [header, ...[...(cells ?? '').matchAll(/>(\d+)</g)].map(([, cell]) => cell)],
      )
    const tables = async () =>
      section(await render(eredivisie), 'hoe-de-wedstrijden-verlopen').match(/<table.*?<\/table>/gs) ?? []

    it('has two tables and no chart', async () => {
      const card = section(await render(eredivisie), 'hoe-de-wedstrijden-verlopen')

      expect(card.match(/<table/g)).toHaveLength(2)
      expect(card).not.toContain('hf-form-chart')
    })

    it('has the results after the first goal in the first table, with the columns in order', async () => {
      const [first] = await tables()

      expect(first).toContain('<caption class="hf-visually-hidden">Wat er gebeurt na het eerste doelpunt</caption>')
      expect([...(first ?? '').matchAll(/<th[^>]*scope="col">(.*?)<\/th>/g)].map(([, name]) => name)).toEqual([
        'Eerste doelpunt',
        '<span title="Gespeeld"><span class="hf-visually-hidden">gespeeld</span></span>',
        '<span title="Winst"><span class="hf-visually-hidden">winst</span></span>',
        '<span title="Gelijk"><span class="hf-visually-hidden">gelijk</span></span>',
        '<span title="Verlies"><span class="hf-visually-hidden">verlies</span></span>',
        '<span title="Punten"><span class="hf-visually-hidden">punten</span></span>',
      ])
      expect(tableRows(first ?? '')).toEqual([
        ['Wij', '1', '1', '0', '0', '3'],
        ['Zij', '1', '0', '1', '0', '1'],
      ])
    })

    it('has the results after the score at half-time in the second table, with a zero for a row without matches', async () => {
      const [, second] = await tables()

      expect(second).toContain('<caption class="hf-visually-hidden">Wat er gebeurt na de stand bij rust</caption>')
      expect(tableRows(second ?? '')).toEqual([
        ['Voor', '1', '1', '0', '0', '3'],
        ['Gelijk', '1', '0', '1', '0', '1'],
        ['Achter', '0', '0', '0', '0', '0'],
      ])
    })

    it('explains the abbreviations of the columns in a line under the tables and the sentences', async () => {
      const card = section(await render(eredivisie), 'hoe-de-wedstrijden-verlopen')

      expect(legendsOf(card)).toEqual(['gespeeld, winst, gelijk, verlies, punten'])
      expect(card.lastIndexOf('</table>')).toBeLessThan(card.indexOf('class="hf-table-legend"'))
      expect(card.indexOf('class="hf-table-legend"')).toBeLessThan(card.indexOf('Na een voorsprong'))
    })

    it('says in how many matches we won after trailing and did not win after leading', async () => {
      const card = section(await render(eredivisie), 'hoe-de-wedstrijden-verlopen')

      // The two sentences stand in one paragraph.
      expect(card).toContain(
        '<p>Na een achterstand wonnen we nog geen wedstrijd. Na een voorsprong haalden we in 1 wedstrijd geen winst.</p>',
      )
    })

    it('says the number of matches in the plural, and when we never lost a lead', async () => {
      const goal = (minute: number, ours: boolean) => ({
        minute,
        ours,
        ownGoal: false,
        penalty: false,
        personFamilyName: null,
        personFamilyNamePrefix: null,
        personGivenName: null,
        personId: null,
        personSlug: null,
        player: 'Proefman',
        playerId: null,
        playerPage: null,
        stoppageMinutes: null,
      })
      const base = matchData.matches.find((match) => match.goals.length > 0) as PublicMatch
      const comeback = {
        ...base,
        goals: [goal(10, false), goal(30, true), goal(60, true)],
        goalsAgainst: 1,
        goalsFor: 2,
      }

      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [comeback, comeback, comeback] })

      const card = section(await render(eredivisie), 'hoe-de-wedstrijden-verlopen')

      expect(card).toContain(
        '<p>Na een achterstand wonnen we 3 wedstrijden. Na een voorsprong lieten we nog geen winst liggen.</p>',
      )
    })

    it('says how many of the played league matches it is based on, and the cup does not count', async () => {
      expect(section(await render(eredivisie), 'hoe-de-wedstrijden-verlopen')).toContain(
        'Van 1 van de 3 wedstrijden kennen we de doelpunten niet.',
      )
    })

    it('shows one match as one row with numbers in each table, and says it in the singular', async () => {
      const first = matchData.matches.find((match) => match.goals.length > 0)

      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: first === undefined ? [] : [first] })

      const [firstGoal, halfTime] = await tables()

      expect(tableRows(firstGoal ?? '')).toEqual([
        ['Wij', '1', '1', '0', '0', '3'],
        ['Zij', '0', '0', '0', '0', '0'],
      ])
      expect(tableRows(halfTime ?? '')).toEqual([
        ['Voor', '1', '1', '0', '0', '3'],
        ['Gelijk', '0', '0', '0', '0', '0'],
        ['Achter', '0', '0', '0', '0', '0'],
      ])
      expect(section(await render(eredivisie), 'hoe-de-wedstrijden-verlopen')).not.toContain(' kennen we ')
    })

    it('says that the first goal is unknown for a match where both clubs scored in the same minute', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.map((match) =>
          match.goals.length === 4
            ? { ...match, goals: match.goals.map((goal) => ({ ...goal, minute: 12, stoppageMinutes: null })) }
            : match,
        ),
      })

      const card = section(await render(eredivisie), 'hoe-de-wedstrijden-verlopen')

      expect(card).toMatch(
        /uitslag in de Eredivisie\.<\/p><p class="hf-meta">Van \d+ van de \d+ wedstrijden kennen we de doelpunten niet\. Van 1 wedstrijd kennen we het eerste doelpunt niet\./,
      )
      expect(tableRows((await tables())[0] ?? '')).toEqual([
        ['Wij', '1', '1', '0', '0', '3'],
        ['Zij', '0', '0', '0', '0', '0'],
      ])
    })

    it('leaves the sentence about the first goal out when every first goal is known', async () => {
      expect(section(await render(eredivisie), 'hoe-de-wedstrijden-verlopen')).not.toContain('niet te zien wie')
    })

    it('says so in a sentence, with no table, when there is no match with goals', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.map((match) => ({ ...match, goals: [] })),
      })

      const card = section(await render(eredivisie), 'hoe-de-wedstrijden-verlopen')

      expect(card).toContain('We hebben nog geen doelpunten met een minuut van dit seizoen. Kijk straks nog eens.')
      expect(card).not.toContain('<table')
      expect(card).not.toContain(' kennen we ')
    })

    it('counts the cup tie too with all matches, and says which matches it counts', async () => {
      const card = section(await render(), 'hoe-de-wedstrijden-verlopen')

      expect(card).toContain('Telt de gespeelde wedstrijden met een uitslag in alle competities.')
      expect(card).toContain('Van 2 van de 4 wedstrijden kennen we de doelpunten niet.')
    })

    it('has no points with the cup tie counted, which gives none', async () => {
      const card = section(await render(), 'hoe-de-wedstrijden-verlopen')

      expect(legendsOf(card)).toEqual(['gespeeld, winst, gelijk, verlies'])
      expect(card).not.toContain('title="Punten"')
    })

    it('does not say "dit seizoen" over all seasons without a goal with a minute', () => {
      const html = cardAlone(<MatchFlowCard matches={[]} since="1990/91" surface="soft" />)

      expect(html).toContain('We hebben nog geen doelpunten met een minuut.')
    })

    it('says so in a sentence for a season without matches, and has no button for an image', () => {
      const html = section(cardAlone(<MatchFlowCard matches={[]} surface="soft" />), 'hoe-de-wedstrijden-verlopen')

      expect(html).toContain('We hebben nog geen doelpunten met een minuut')
      expect(html).not.toContain('hf-card-shareable')
    })

    it('is gone, with no card, when the database can not be read', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      vi.mocked(getMatchData).mockRejectedValue(new Error('down'))

      expect(await render(eredivisie)).not.toContain('hoe-de-wedstrijden-verlopen')
    })
  })

  describe('the extremes', () => {
    // The test data has three played matches of the Eredivisie: round 7 (3–1, no goals known),
    // round 8 (2–0, at home against Testdorp FC, goals in 34' and 45+1') and round 9 (2–2 away
    // against Voorbeeld United, our goals in 40' and 63'). The cup tie doesn't count.
    const lines = (card: string) =>
      [...card.matchAll(/<dt class="hf-meta">(.*?)<\/dd>/gs)].map(([, line]) =>
        (line ?? '')
          .replaceAll(/<[^>]*>/g, ' ')
          .replaceAll(/\s+/g, ' ')
          .trim(),
      )

    it('is a card with a description list, each name a term and each match its description and, for a goal, the minute and the player with it', async () => {
      const card = section(await render(eredivisie), 'records')

      expect(card.match(/<dl /g)).toHaveLength(1)
      expect(card.match(/<div class="hf-match"/g)).toHaveLength(4)
      expect(lines(card)).toEqual([
        expect.stringMatching(/^Grootste zege .*sc Heerenveen 2–0 2 tegen 0 Testdorp FC Speelronde 8 /),
        expect.stringMatching(/^Meeste doelpunten .*Voorbeeld United 2–2 2 tegen 2 sc Heerenveen Speelronde 9 /),
        expect.stringMatching(
          /^Vroegste doelpunt .*sc Heerenveen 2–0 2 tegen 0 Testdorp FC minuut 34 · Proefman Speelronde 8 /,
        ),
        expect.stringMatching(
          /^Laatste doelpunt .*Voorbeeld United 2–2 2 tegen 2 sc Heerenveen minuut 63 · Kopie Speelronde 9 /,
        ),
      ])
    })

    it('says only the name of a line in its term, with the match right after it', async () => {
      const card = section(await render(eredivisie), 'records')
      const terms = [...card.matchAll(/<dt class="hf-meta">(.*?)<\/dt>/g)].map(([, term]) => term)

      expect(terms).toEqual(['Grootste zege', 'Meeste doelpunten', 'Vroegste doelpunt', 'Laatste doelpunt'])
      expect(card.match(/<\/dt><dd><div class="hf-match"><p class="hf-match-clubs">/g)).toHaveLength(4)
    })

    it('puts the minute and the player of a goal as a small line under the clubs, before the round and the day', async () => {
      const card = section(await render(eredivisie), 'records')

      expect(card).toMatch(
        /<dt class="hf-meta">Vroegste doelpunt<\/dt><dd><div class="hf-match"><p class="hf-match-clubs">(?:(?!<\/p>).)*<\/p><div class="hf-meta hf-match-extra-lines">minuut 34 <span aria-hidden="true">·<\/span> Proefman<\/div><p class="hf-meta hf-match-when">/,
      )
    })

    it('leaves out a line without a match, such as the biggest loss in a season without a loss, and does not say so', async () => {
      const card = section(await render(eredivisie), 'records')

      expect(card).not.toContain('Grootste nederlaag')
      expect(card).not.toMatch(/geen/i)
    })

    it('shows the biggest loss and the stoppage time of a goal when there are some', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.map((match) =>
          match.round === 'Speelronde 7'
            ? {
                ...match,
                goals: [
                  {
                    minute: 90,
                    ours: true,
                    ownGoal: true,
                    penalty: false,
                    personFamilyName: null,
                    personFamilyNamePrefix: null,
                    personGivenName: null,
                    personId: null,
                    personSlug: null,
                    player: 'Teststraat',
                    playerId: null,
                    playerPage: null,
                    stoppageMinutes: 4,
                  },
                ],
                goalsAgainst: 5,
                goalsFor: 1,
              }
            : match,
        ),
      })

      const card = section(await render(eredivisie), 'records')

      expect(lines(card)).toEqual([
        expect.stringMatching(/^Grootste zege .*Testdorp FC/),
        expect.stringMatching(/^Grootste nederlaag .*sc Heerenveen 1–5 1 tegen 5 Oud Resultaat /),
        expect.stringMatching(/^Meeste doelpunten .*Oud Resultaat/),
        expect.stringMatching(/^Vroegste doelpunt .*minuut 34 · Proefman /),
        expect.stringMatching(/^Laatste doelpunt .*Oud Resultaat.* minuut 90\+4 · Teststraat \(eigen doelpunt\) /),
      ])
    })

    it('says what it is based on: every played match for the score, and the matches with goals for the two goals', async () => {
      const card = section(await render(eredivisie), 'records')

      expect(card).toContain(
        '<p class="hf-meta">Van 1 van de 3 wedstrijden kennen we het vroegste en laatste doelpunt niet.</p>',
      )
    })

    it('says one line when every played match has its goals, and one match in the singular', async () => {
      const withGoals = matchData.matches.filter((match) => match.goals.length > 0)

      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: withGoals })

      const all = section(await render(eredivisie), 'records')

      expect(all).not.toContain(' kennen we ')
      expect(all).not.toContain('Het vroegste en het laatste doelpunt')

      vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: withGoals.slice(0, 1) })

      const one = section(await render(eredivisie), 'records')

      expect(one).not.toContain(' kennen we ')
      expect(lines(one)).toHaveLength(4)
      expect(lines(one).join(' ')).not.toContain('nederlaag')
    })

    it('keeps the three lines of the score and leaves out the two goals when no match has its goals', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.map((match) => ({ ...match, goals: [] })),
      })

      const card = section(await render(eredivisie), 'records')

      expect(lines(card)).toEqual([
        expect.stringContaining('Grootste zege'),
        expect.stringContaining('Meeste doelpunten'),
      ])
      expect(card).not.toContain('Het vroegste en het laatste doelpunt')
      expect(card).not.toContain(' kennen we ')
    })

    it('says so in a sentence, with no list, when there is no played match of the Eredivisie', async () => {
      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: matchData.matches.filter((match) => match.competition === 'KNVB Beker' || match.status !== 'played'),
      })

      const card = section(await render(eredivisie), 'records')

      expect(card).toContain('We hebben nog geen uitslagen van dit seizoen in de Eredivisie.')
      expect(card).not.toContain('<ul')
      expect(card).not.toContain(' kennen we ')
      expect(card).not.toContain('hf-card-shareable')
    })

    it('says so in a sentence for a season without matches', () => {
      expect(section(cardAlone(<ExtremesCard competition="league" matches={[]} now={now} />), 'records')).toContain(
        'We hebben nog geen uitslagen van dit seizoen in de Eredivisie.',
      )
    })

    it('is gone, with no card, when the database can not be read', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      vi.mocked(getMatchData).mockRejectedValue(new Error('down'))

      expect(await render(eredivisie)).not.toContain('hoe-de-wedstrijden-verlopen')
      expect(await render(eredivisie)).not.toContain('records')
    })
  })

  describe('the card Uitslagen geteld', () => {
    const card = async () => section(await render(), 'uitslagen-geteld')

    const rowsOf = (table: string) =>
      [...table.matchAll(/<tr><th scope="row">(.*?)<\/th><td class="hf-numeric">([^<]*)<\/td><\/tr>/g)].map(
        ([, header, count]) => [header?.replaceAll(/<[^>]*>/g, ''), count],
      )
    const captionsOf = (html: string) =>
      [...html.matchAll(/<caption class="hf-visually-hidden">([^<]*)<\/caption>/g)].map(([, caption]) => caption)

    it('counts the played matches of the list Uitslagen in three tables, with the outcome in words', async () => {
      const html = await card()
      const tables = [...html.matchAll(/<table.*?<\/table>/g)].map(([table]) => table)

      expect(captionsOf(html)).toEqual(['Winst, 3 keer', 'Gelijk, 1 keer'])
      // Without a link to the search the outcome follows the score.
      expect(rowsOf(tables[0]!)).toEqual([
        ['3–1, winst', '1×'],
        ['2–0, winst', '1×'],
        ['1–0, winst', '1×'],
      ])
      expect(rowsOf(tables[1]!)).toEqual([['2–2, gelijk', '1×']])
    })

    it('has a bar of the matches won, drawn and lost, hidden from a screen reader, which gets the sentence', async () => {
      const html = await card()
      expect(html).toMatch(/<div aria-hidden="true" class="hf-split-bar hf-split-bar-numbers">/)
      expect(html).toMatch(/<div aria-hidden="true" class="hf-split-bar-legend">/)
      expect(html).toContain('<p class="hf-visually-hidden">3 gewonnen, 1 gelijk en 0 verloren.</p>')
      expect(html).not.toContain('Doelpunten')
      expect(html).not.toContain('Competitie')
    })

    it('keeps the place of an outcome that did not happen empty, and has the line with the matches', async () => {
      const html = await card()

      expect(html).toContain('Onze doelpunten eerst, de vaakste uitslag bovenaan.')
      expect(html).toMatch(
        /<div class="hf-data-table-group hf-data-table-group-fit" style="--hf-data-table-group-row:\d+">/,
      )
      // No match of the test data is lost: an empty element stands in the place of Verlies.
      expect(html).toContain('<div></div></div>')
      expect(html).toContain('>4 wedstrijden.</p>')
    })

    it('puts the scores that happened most often on top, and the three tables in the order Winst, Gelijk, Verlies', async () => {
      const played = matchData.matches.filter((match) => match.status === 'played')
      const loss: PublicMatch = { ...played[0]!, goalsAgainst: 3, goalsFor: 0, round: 'Speelronde 6' }
      const again: PublicMatch = { ...played[0]!, goalsAgainst: 0, goalsFor: 1, round: 'Speelronde 7' }

      vi.mocked(getMatchData).mockResolvedValue({
        ...matchData,
        matches: [...matchData.matches, loss, again, again],
      })

      const html = await card()
      const tables = [...html.matchAll(/<table.*?<\/table>/g)].map(([table]) => table)

      expect(captionsOf(html)).toEqual(['Winst, 5 keer', 'Gelijk, 1 keer', 'Verlies, 1 keer'])
      expect(rowsOf(tables[0]!)[0]).toEqual(['1–0, winst', '3×'])
      expect(html).toContain('0–3<span class="hf-visually-hidden">, verlies</span>')
    })

    it('says that there are no results yet, without a chart, when no match is played', () => {
      const html = section(
        cardAlone(<ScoreCountsCard competition="all" matches={[]} surface="default" />),
        'uitslagen-geteld',
      )

      expect(html).toContain('We hebben nog geen uitslagen van dit seizoen.')
      expect(html).not.toContain('hf-split-bar')
      expect(html).not.toContain('<table')
      expect(html).not.toContain('hf-card-shareable')
    })
  })

  it('puts the credit in a card without a border or background to see, and links to no history', async () => {
    const html = await render()

    expect(html).toMatch(/<div class="hf-card hf-card-transparent"><details class="hf-meta hf-sources-disclosure"/)
    expect(html).not.toContain('action=history')
    expect(html).not.toContain('geschiedenis')
  })

  it('has no link to another site except in the credit, and loads nothing from another domain', async () => {
    const html = await render()
    const outside = html.replace(/<details class="hf-meta hf-sources-disclosure".*?<\/details>/gs, '')

    expect(outside).not.toMatch(/https?:\/\//u)
    expect(html).not.toMatch(/<(?:img|script|iframe|link)\b/u)
  })
})

describe('the choice between all the matches and the Eredivisie on the cards of a season', () => {
  // The test data has a played cup tie, 1-0 away at SV Proefdorp, beside three played matches
  // of the Eredivisie.
  const switchOf = (html: string) => /<div [^>]*aria-label="Welke wedstrijden"[^>]*>.*?<\/div>/.exec(html)?.[0]
  const withoutCup = () =>
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.filter((match) => match.competition === 'Eredivisie'),
    })
  /** The digest of the error that `notFound()` throws, which Next.js answers with a 404. */
  const digestOf = (promise: Promise<unknown>) =>
    promise.then(
      () => undefined,
      (error: unknown) => (error as { digest?: string }).digest,
    )

  it('has no switch in a season without a played cup tie, nor for one that is still to come', async () => {
    withoutCup()

    expect(switchOf(await render())).toBeUndefined()

    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.map((match) =>
        match.competition === 'Eredivisie'
          ? match
          : { ...match, goalsAgainst: null, goalsFor: null, status: 'scheduled' },
      ),
    })

    expect(switchOf(await render())).toBeUndefined()
  })

  it('counts all the matches without a parameter: the cup tie is in the streaks, home and away, and the extremes', async () => {
    const html = await render()

    expect(section(html, 'reeksen')).toContain('SV Proefdorp')
    expect(section(html, 'reeksen')).toContain(
      'De reeksen van sc Heerenveen in de Eredivisie en de KNVB Beker dit seizoen',
    )
    expect(section(html, 'thuis-en-uit')).not.toContain(' kennen we ')
    expect(wholeCard(html, 'de-nul-gehouden')).toContain('SV Proefdorp')
  })

  it('counts the Eredivisie alone with ?competitie=eredivisie: no cup tie in the cards that follow the switch', async () => {
    const html = await render(eredivisie)

    expect(section(html, 'thuis-en-uit')).not.toContain(' kennen we ')
    expect(section(html, 'de-nul-gehouden')).not.toContain('SV Proefdorp')
    expect(section(html, 'de-nul-gehouden')).toContain('1 keer de nul gehouden in 3 wedstrijden')
  })

  it('counts a season without a cup tie the same for both choices, in every card', async () => {
    withoutCup()

    const all = await render()
    const league = await render(eredivisie)
    // The card alone, without what stands under it on its page.
    const only = (html: string, id: string) => section(html, id).split('</section>')[0]

    // Only the links carry the choice, which is the same page. Three cards say more under Alle
    // wedstrijden and are left out: the visitors table has a column for the competition, and
    // Records and De nul gehouden name the competition of a match.
    for (const id of [
      'verloop-van-het-seizoen',
      'reeksen',
      'uitslagen-geteld',
      'thuis-en-uit',
      'doelpunten-per-kwartier',
      'strafschoppen',
    ]) {
      expect(only(all, id), id).toBe(only(league, id)?.replaceAll('?competitie=eredivisie', ''))
    }
  })

  it('says Alleen de Eredivisie on the cards that ignore the switch, and not on the cards that follow it', async () => {
    const html = await render()

    for (const id of [
      'reeksen',
      'thuis-en-uit',
      'toeschouwers',
      'uitslagen-geteld',
      'de-nul-gehouden',
      'doelpunten-per-kwartier',
      'records',
    ]) {
      expect(section(html, id), id).not.toContain('Alleen de Eredivisie')
      // The name in a line of a match is a part of that line, not the mark of the card.
      expect(section(html, id), id).not.toMatch(/(?<!hf-match-part")>Eredivisie<\/span>/)
    }
  })

  it('counts the card Uitslagen geteld by the choice: the cup tie only with all the matches', async () => {
    const all = section(await render(), 'uitslagen-geteld')
    const league = section(await render(eredivisie), 'uitslagen-geteld')

    expect(all).not.toContain(' kennen we ')
    expect(league).not.toContain(' kennen we ')
  })

  it('shows the points of home and away only when every counted match is a league match', async () => {
    const names = (html: string) =>
      [...section(html, 'thuis-en-uit').matchAll(/<th scope="row">([^<]*)<\/th>/g)].map(([, name]) => name)

    expect(names(await render())).not.toContain('Punten')
    expect(names(await render())).not.toContain('Puntengemiddelde')
    expect(names(await render(eredivisie))).toEqual(expect.arrayContaining(['Punten', 'Puntengemiddelde']))

    withoutCup()

    expect(names(await render())).toEqual(expect.arrayContaining(['Punten', 'Puntengemiddelde']))
  })

  it('keeps the other rows of home and away for all the matches, with the cup tie in the figures', async () => {
    const rows = [
      ...section(await render(), 'thuis-en-uit').matchAll(
        /<th scope="row">([^<]*)<\/th><td[^>]*>([^<]*)<\/td><td[^>]*>([^<]*)<\/td><\/tr>/g,
      ),
    ].map(([, name, home, away]) => [name, home, away])

    expect(rows).toEqual([
      ['Gespeeld', '2', '2'],
      ['Gewonnen', '2', '1'],
      ['Gelijk', '0', '1'],
      ['Verloren', '0', '0'],
      ['Doelpunten voor', '5', '3'],
      ['Doelpunten tegen', '1', '2'],
      ['Doelpuntengemiddelde', '2,50', '1,50'],
      ['De nul gehouden', '1', '1'],
    ])
  })

  it('gives the page "niet gevonden" for a value that is not eredivisie, one that is empty and one that is given twice', async () => {
    for (const competitie of [
      'Eredivisie',
      'alle',
      'Beker',
      'Europa',
      '',
      ['eredivisie', 'eredivisie'],
      ['eredivisie'],
    ]) {
      expect(await digestOf(render({ competitie })), JSON.stringify(competitie)).toContain('404')
    }
  })

  it('keeps the choice in the season picker', async () => {
    vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26'])

    const league = await render(eredivisie)
    const all = await render()
    const hidden = (html: string) => [...html.matchAll(/<input [^>]*type="hidden"[^>]*>/g)].map(([input]) => input)

    // The pickers of Resultaten, Doelpunten and Rondom; De nul gehouden has no button any more.
    expect(hidden(league)).toHaveLength(3)
    expect(hidden(league).join('')).toMatch(/name="competitie"/)
    expect(hidden(league).join('')).toMatch(/value="eredivisie"/)
    expect(wholeCard(league, 'de-nul-gehouden')).not.toContain('<input')
    expect(league).toMatch(/<form [^>]*aria-label="Seizoen kiezen"[^>]*>(<input [^>]*name="competitie"[^>]*>)/)
    expect(hidden(all)).toHaveLength(0)
  })

  it('reads the same data for both choices and keeps nothing between them: the choice only filters', async () => {
    // Frozen: a choice that changed the cached data would throw, not change the other choice.
    const freeze = <T extends object>(value: T): T => {
      for (const inner of Object.values(value)) {
        if (typeof inner === 'object' && inner !== null) {
          freeze(inner)
        }
      }

      return Object.freeze(value)
    }

    vi.mocked(getMatchData).mockResolvedValue(freeze(structuredClone(matchData)))

    const first = await render()

    await render(eredivisie)

    expect(await render()).toBe(first)
    expect(new Set(vi.mocked(getMatchData).mock.calls.map(([season]) => season))).toEqual(new Set(['2026/27']))
  })
})

describe('the card Toeschouwers', () => {
  const home = (round: number, attendance: null | number, extra: Partial<PublicMatch> = {}): PublicMatch => ({
    ...matchData.matches[0]!,
    attendance,
    competition: 'Eredivisie',
    goals: [],
    home: true,
    matchDate: `2026-08-${String(round).padStart(2, '0')}`,
    opponent: `Proefclub ${round}`,
    round: `Speelronde ${round}`,
    status: 'played',
    ...extra,
  })
  const withMatches = (...list: PublicMatch[]) =>
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: list })
  const toeschouwers = async (searchParams = {}) => section(await render(searchParams), 'toeschouwers')

  it('has a bar for each home match, the average and the largest number in two sentences, and a table', async () => {
    withMatches(home(1, 20000), home(2, 26022), home(3, 0), home(4, null), home(5, 26022))

    const html = await toeschouwers()

    expect(html.match(/class="hf-bar-chart-slot"/g)).toHaveLength(5)
    expect(html).toContain(
      '<p>Gemiddeld <strong>24.015</strong> toeschouwers per thuiswedstrijd. Het meest: <strong>26.022</strong>, tegen Proefclub 2 op 2 augustus 2026.</p>',
    )
    // A match without an audience has a number, 0, so only one of the five is unknown.
    expect(html).toContain('Van 1 van de 5 thuiswedstrijden kennen we het aantal toeschouwers niet.')
    expect(html).toContain('>Zonder publiek<')
    expect(html).toContain('>niet bekend<')
    expect(html).toContain('>26.022<')
    expect(html).toContain('aria-hidden="true" class="hf-bar-chart"')
  })

  it('has the table in a closed fold under the chart, and the average, the largest number and the credit outside it', async () => {
    withMatches(home(1, 20000), home(2, 26022))

    const html = await toeschouwers()
    const fold = html.indexOf('<details class="hf-disclosure"><summary>Per thuiswedstrijd')

    expect(fold).toBeGreaterThan(html.indexOf('hf-bar-chart'))
    expect(html).not.toMatch(/<details[^>]* open/)
    expect(html.indexOf('<table')).toBeGreaterThan(fold)
    expect(html.indexOf('<table')).toBeLessThan(html.indexOf('</details>'))
    expect(html.indexOf('Gemiddeld')).toBeLessThan(fold)
    expect(html.indexOf('Het meest')).toBeLessThan(fold)
    expect(html).not.toContain(' kennen we ')
  })

  it('writes at most three numbers at the side in Dutch, in equal steps up to the top of the scale', async () => {
    withMatches(home(1, 20001))

    const html = await toeschouwers()
    const numbers = [...html.matchAll(/class="hf-bar-chart-scale-number"[^>]*>([^<]*)</g)].map((found) => found[1])

    expect(numbers).toEqual(['10.000', '20.000', '30.000'])
  })

  it('leaves out an away match and a cancelled one, and keeps a home match still to be played as an empty place', async () => {
    withMatches(
      home(1, 20000),
      home(2, 30000, { home: false }),
      home(3, null, { status: 'cancelled' }),
      home(4, null, { status: 'scheduled' }),
    )

    const html = await toeschouwers()

    expect(html.match(/class="hf-bar-chart-slot"/g)).toHaveLength(2)
    expect(html).toContain('>Nog niet gespeeld<')
    expect(html).not.toContain('Proefclub 2')
    expect(html).not.toContain('Proefclub 3')
  })

  it('counts the cup only on Alle wedstrijden, which is also the only one with the column Competitie', async () => {
    withMatches(home(1, 20000), home(2, 25000, { competition: 'KNVB Beker' }))

    const all = await toeschouwers()
    const league = await toeschouwers(eredivisie)

    expect(all.match(/class="hf-bar-chart-slot"/g)).toHaveLength(2)
    expect(all).toContain('>Competitie<')
    expect(league.match(/class="hf-bar-chart-slot"/g)).toHaveLength(1)
    expect(league).not.toContain('>Competitie<')
  })

  it('has bars in the green of a count, not in the grey of a draw', () => {
    const card = section(cardAlone(<AttendanceCard competition="all" matches={[home(1, 20000)]} />), 'toeschouwers')

    expect(card).toContain('hf-chart-tone-plain')
    expect(card).not.toContain('hf-chart-tone-neutral')
  })

  it('says so in a sentence, and has no chart, without a number, with only zeroes, or without a home match', () => {
    const of = (...matches: PublicMatch[]) =>
      section(cardAlone(<AttendanceCard competition="all" matches={matches} />), 'toeschouwers')

    expect(of(home(1, null))).toContain('We hebben van dit seizoen nog geen toeschouwersaantallen.')
    expect(of(home(1, 0), home(2, null))).toContain(
      'Alle thuiswedstrijden waarvan we het aantal kennen, waren zonder publiek.',
    )

    const over = section(
      cardAlone(<AttendanceCard competition="all" matches={[home(1, null)]} season="1991/92" />),
      'toeschouwers',
    )

    expect(over).toContain('Van 1991/92 hebben we geen toeschouwersaantallen.')
    expect(over).not.toMatch(/nog/i)

    const none = of(home(1, 5000, { home: false }))

    expect(none).toContain('We hebben nog geen thuiswedstrijden van dit seizoen.')

    const noneOver = section(
      cardAlone(<AttendanceCard competition="all" matches={[home(1, 5000, { home: false })]} season="2024/25" />),
      'toeschouwers',
    )

    expect(noneOver).toContain('Van 2024/25 hebben we geen thuiswedstrijden.')
    expect(noneOver).not.toMatch(/nog/i)
    expect(none).not.toMatch(/hf-bar-chart|<table/)
  })

  it('credits Wikipedia and has no request to another site or script', async () => {
    withMatches(home(1, 20000))

    const html = await toeschouwers()

    expect(html).toContain('Bronnen')
    expect(html).not.toContain('schatting')
    expect(html).toContain('data-hf-card-share')
    expect(html).not.toMatch(/<script|<img/)
  })
})

describe('the old addresses of Cijfers', () => {
  // /statistieken, /statistieken/<seizoen> and /statistieken/kies have no route any more, so
  // they are "niet gevonden", and there is no redirect: the site is not public yet (#768).
  it.each(['page.tsx', '[seizoen]', 'kies'])('has no route %s under /statistieken', (route) => {
    expect(existsSync(new URL(`../statistieken/${route}`, import.meta.url))).toBe(false)
  })

  // The same for Cijfers, whose cards are on the theme pages now (#1817).
  it.each(['page.tsx', '[seizoen]', 'alle', 'kies'])('has no route %s of Cijfers below Wedstrijden', (route) => {
    expect(existsSync(new URL(`./cijfers/${route}`, import.meta.url))).toBe(false)
  })
})

describe('the streaks of a season that is over', () => {
  // An earlier season: its one match is played, in 2025.
  const earlier = {
    ...matchData,
    matches: [{ ...matchData.matches[0]!, matchDate: '2025-09-20', opponent: 'Vorig Seizoen FC' }],
    season: '2025/26',
    standings: matchData.standings.slice(0, 2),
  }
  const streaks = async () => section(await renderEarlierSeason(), 'reeksen').split('</section>')[0] ?? ''
  const columns = (card: string) =>
    [...card.matchAll(/<th [^>]*scope="col"[^>]*>([^<]*)<\/th>/g)].map(([, name]) => name)

  beforeEach(() => {
    vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26'])
    vi.mocked(getMatchData).mockResolvedValue(earlier)
  })

  it('has the columns Reeks and Langste, and no column Nu, with the six streaks as rows', async () => {
    const card = await streaks()

    expect(columns(card)).toEqual(['Reeks', 'Langste'])
    expect(card.match(/<th scope="row">/g)).toHaveLength(6)
    expect(card.match(/<td[^>]*>\d+<\/td>/g)).toHaveLength(6)
  })

  it('has no latest five matches: no row of marks and no list of matches', async () => {
    const card = await streaks()

    expect(card).not.toContain('Laatste wedstrijden')
    expect(card).not.toContain('hf-mark-row')
    expect(card).not.toContain('<ul')
    expect(card).not.toContain('Vorig Seizoen FC')
    expect(card).not.toContain(' kennen we ')
  })

  it('names the season in the caption and not "this season"', async () => {
    const card = await streaks()

    expect(card).toContain('De reeksen van sc Heerenveen in de Eredivisie in 2025/26')
    expect(card).not.toContain('dit seizoen')
  })
})

describe('the card Formaties', () => {
  const formation = (
    name: string,
    goalsFor: number,
    goalsAgainst: number,
    competition: 'Eredivisie' | 'KNVB Beker' = 'Eredivisie',
  ) => ({
    competition,
    formation: name,
    goalsAgainst,
    goalsFor,
    penaltiesAgainst: null,
    penaltiesFor: null,
  })
  const formaties = async (searchParams = {}) => section(await render(searchParams), 'formaties')

  it('is not on the page of a season without a finished report with a formation', async () => {
    expect(await render()).not.toContain('Formaties')
  })

  it('is the last card of Rondom, a level 2 heading, when the season has formations', async () => {
    vi.mocked(getSeasonFormations).mockResolvedValue([formation('4-3-3', 2, 0), formation('4-3-3', 0, 1)])

    const html = await render()
    const headings = [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(([, level, id]) => `${level} ${id}`)

    expect(headings.slice(-2)).toEqual(['2 toeschouwers', '2 formaties'])
    expect(html).toContain('<h2 class="hf-heading-2 hf-heading-anchored" id="formaties">')
    expect(html).toContain('>1–0–1<')
    expect(html).toContain('Van 2 van de 4 wedstrijden kennen we de formatie niet.')
  })

  it('follows the choice of competition, and is left out when the choice has no formation', async () => {
    vi.mocked(getSeasonFormations).mockResolvedValue([
      formation('4-3-3', 2, 0),
      formation('4-2-3-1', 0, 1, 'KNVB Beker'),
    ])

    expect(await formaties(eredivisie)).toContain('>4-3-3<')
    expect(await formaties(eredivisie)).not.toContain('>4-2-3-1<')
    expect(await render({ competitie: 'beker' })).toContain('>4-2-3-1<')
    vi.mocked(getSeasonFormations).mockResolvedValue([formation('4-3-3', 2, 0)])
    expect(await render({ competitie: 'beker' })).not.toContain('id="formaties"')
  })

  it('leaves the card out, and the rest of the page in, when the formations can not be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getSeasonFormations).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).not.toContain('Formaties')
    expect(html).toContain('Toeschouwers')
  })
})

describe('the card Scheidsrechters', () => {
  const played = matchData.matches.filter((match) => match.status === 'played')
  const withReferees = (names: (null | string)[]) =>
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: matchData.matches.map((match) => {
        const index = played.indexOf(match)

        return index === -1 ? match : { ...match, referee: names[index] ?? null }
      }),
    })

  it('is not on the page of a season where we know no referee', async () => {
    const html = await render()

    expect(html).not.toContain('Scheidsrechters in Nederland')
  })

  it('is a level 2 heading on Rondom, after Toeschouwers, with a row for each referee', async () => {
    withReferees(['Jan Voorbeeld', 'Jan Voorbeeld', 'Karin Proefstad'])

    const html = await render()
    const headings = [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(([, level, id]) => `${level} ${id}`)

    expect(headings.slice(-2)).toEqual(['2 toeschouwers', '2 scheidsrechters-in-nederland'])
    expect(section(html, 'scheidsrechters-in-nederland')).toContain('>Jan Voorbeeld<')
    expect(section(html, 'scheidsrechters-in-nederland')).toContain('>Karin Proefstad<')
    // A season shows everyone, without the minimum of all seasons.
    expect(section(html, 'scheidsrechters-in-nederland')).not.toContain('minstens 5 wedstrijden')
  })

  it('says how many of the played matches it counts', async () => {
    withReferees(['Jan Voorbeeld'])

    expect(section(await render(), 'scheidsrechters-in-nederland')).toContain(
      `Van ${played.length - 1} van de ${played.length} wedstrijden kennen we de scheidsrechter niet.`,
    )
  })
})

describe('the card Strafschoppen of a season', () => {
  it('stays with "Geen strafschoppen" when no goal of the season came from a penalty (#1215)', async () => {
    const html = await render()

    expect(section(html, 'strafschoppen')).toContain('Geen strafschoppen')
    expect(section(html, 'strafschoppen')).toContain(
      'Een gemiste strafschop kennen we alleen als Wikipedia of een verslag hem noemt.',
    )
  })
})
