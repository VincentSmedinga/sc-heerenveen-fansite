import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  getAllTimeMatches,
  getMatchData,
  getMatchSeasons,
  getPersonBirthDates,
  getPersonTraits,
  getReportSeasons,
} from '#src/matches'
import { getReportAddresses } from '#src/report-data'
import { getSeasonReportFigures } from '#src/season-report-figures'
import { getSeasonSquad } from '#src/season-squad'
import { getSquadChanges } from '#src/squad-changes'
import { getSquadSummary } from '#src/squad-summary'
import { matchData } from '#src/test-matches'
import { figuresData, noReports, reportPlayer } from '#src/test-report-figures'
import { squadData } from '#src/test-squad'
import { withoutIcons } from '#src/without-icons'

import { PlayerGoalsPage } from './doelpunten/goals-page'
import { PlayersPage } from './players-page'
import { PlayerPlayingTimePage } from './speeltijd/playing-time-page'

// Only the queries are replaced: the three pages and their counting are the real ones, so the
// card Meer van and the cards on the pages of the themes can be read next to each other.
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
vi.mock('#src/season-squad', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSeasonSquad: vi.fn(),
}))
vi.mock('#src/squad-summary', () => ({ getSquadSummary: vi.fn() }))
vi.mock('#src/squad-changes', () => ({ getSquadChanges: vi.fn() }))
vi.mock('#src/fans/season-uitblinker', () => ({ readSeasonUitblinker: vi.fn() }))
vi.mock('#src/fans/season-ratings', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ratingFigures: vi.fn(),
}))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

const text = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .replaceAll(' ,', ',')
    .trim()

/** The text of a card, from its heading to the next card, without the markup. */
const cardText = (html: string, id: string) => {
  const start = html.indexOf(`aria-labelledby="${id}"`)
  const next = html.indexOf('aria-labelledby=', start + 1)

  return text(html.slice(start, next === -1 ? undefined : next))
}

const renderPlayers = async (season: string) => withoutIcons(renderToStaticMarkup(await PlayersPage({ season })))
const renderGoals = async (season: string) =>
  withoutIcons(renderToStaticMarkup(await PlayerGoalsPage({ searchParams: Promise.resolve({}), season })))
const renderTime = async (season: string) =>
  withoutIcons(renderToStaticMarkup(await PlayerPlayingTimePage({ searchParams: Promise.resolve({}), season })))

// One match of 2025/26 has a report: a season with a part of the reports, as the real 2025/26.
const partial = {
  ...figuresData,
  known: 1,
  players: [
    reportPlayer(3, 'Jan Bank', { minutes: 90, personFamilyName: 'Bank', personGivenName: 'Jan', starts: 1 }),
    reportPlayer(4, 'Kees Reserve', { personFamilyName: 'Reserve', personGivenName: 'Kees' }),
  ],
}

const figuresOf: Record<string, typeof figuresData> = {
  '2024/25': noReports,
  '2025/26': partial,
  '2026/27': figuresData,
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllTimeMatches).mockResolvedValue([])
  vi.mocked(getMatchData).mockImplementation((season) => Promise.resolve({ ...matchData, season: season ?? '2026/27' }))
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getPersonBirthDates).mockResolvedValue(new Map())
  vi.mocked(getPersonTraits).mockResolvedValue(new Map())
  vi.mocked(getReportSeasons).mockResolvedValue(['2025/26', '2026/27'])
  vi.mocked(getReportAddresses).mockResolvedValue(new Map())
  vi.mocked(getSeasonReportFigures).mockImplementation((season) => Promise.resolve(figuresOf[season] ?? noReports))
  vi.mocked(getSeasonSquad).mockResolvedValue(squadData)
  vi.mocked(getSquadSummary).mockResolvedValue(undefined)
  vi.mocked(getSquadChanges).mockResolvedValue(undefined)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the facts of the card Meer van agree with the cards on the pages of the themes', () => {
  it('agree in the current season, with the reports of 12 of its 14 matches', async () => {
    const more = cardText(await renderPlayers('2026/27'), 'meer-van-het-seizoen')
    const goals = await renderGoals('2026/27')
    const time = await renderTime('2026/27')

    // Doelpunten: we know the scorers of 4 of the 8 goals, so both cards say that (#2610).
    expect(more).toContain('Doelpunten We kennen de maker van 4 van de 8 doelpunten.')
    expect(cardText(goals, 'doelpuntenmakers')).toContain('We kennen de maker van 4 van de 8 doelpunten.')
    expect(cardText(goals, 'doelpuntenmakers')).toContain('Speler doelpunten Wedstrijden Proefman 2 ')
    // Speeltijd: the first place of Minuten; the card shows his share of the minutes (#1998).
    expect(more).toContain('Speeltijd De meeste minuten: Luca Oyen, 930.')
    expect(cardText(time, 'minuten')).toContain('plaats Speler aandeel speeltijd 1 Luca Oyen 86,1% ')
    // The card says what the pages say they lack.
    expect(more).toContain('Van 2 van de 14 wedstrijden kennen we de minuten niet.')
    expect(cardText(time, 'minuten')).toContain('Van 2 van de 14 wedstrijden kennen we de minuten niet.')
  })

  it('name the same top scorer in a season of which we know every scorer', async () => {
    // Without the matches whose scorers we don't know, we know every goal.
    const matches = matchData.matches.filter((match) => match.goalsFor === 0 || match.goals.length > 0)

    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches, season: '2026/27' })

    const more = cardText(await renderPlayers('2026/27'), 'meer-van-het-seizoen')
    const goals = await renderGoals('2026/27')

    expect(more).toContain('Doelpunten 3 spelers scoorden, Proefman 2 keer.')
    expect(text(goals)).toContain('3 spelers scoorden, in alle competities')
    expect(cardText(goals, 'doelpuntenmakers')).toContain(
      'plaats Speler doelpunten minuten per doelpunt Wedstrijden 1 Proefman 2 ',
    )
  })

  it('leave the minutes out of the card in a season of which we have one report of the 14 matches', async () => {
    const html = await renderPlayers('2025/26')
    const more = cardText(html, 'meer-van-het-seizoen')
    const goals = await renderGoals('2025/26')
    const time = await renderTime('2025/26')

    expect(more).toContain('Meer van 2025/26')
    expect(more).toContain('Doelpunten We kennen de maker van 4 van de 8 doelpunten.')
    expect(cardText(goals, 'doelpuntenmakers')).toContain('Speler doelpunten Wedstrijden Proefman 2 ')
    // One report of 14 says nothing about the season, so Meer van and the short cards have no
    // fact from it. The theme page still has the minutes, with what it misses.
    expect(more).not.toContain('Speeltijd')
    expect(html).not.toContain('kort-minuten')
    expect(html).not.toContain('kort-assists')
    expect(cardText(time, 'minuten')).toContain('plaats Speler aandeel speeltijd 1 Jan Bank 8,3% ')
    expect(cardText(time, 'minuten')).toContain('Van 13 van de 14 wedstrijden kennen we de minuten niet.')
  })

  it('agree on the minutes in a season of which half of the matches have a report', async () => {
    vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...partial, known: 7 })

    const html = await renderPlayers('2025/26')
    const more = cardText(html, 'meer-van-het-seizoen')

    expect(more).toContain('Speeltijd De meeste minuten: Jan Bank, 90.')
    expect(more).toContain('Van 7 van de 14 wedstrijden kennen we de minuten niet.')
    expect(html).toContain('kort-minuten')
    expect(cardText(await renderTime('2025/26'), 'minuten')).toContain(
      'plaats Speler aandeel speeltijd 1 Jan Bank 8,3% ',
    )
  })

  it('leave Speeltijd out of the card in a season without a report, as the page of the theme has no cards then', async () => {
    const html = await renderPlayers('2024/25')
    const more = cardText(html, 'meer-van-het-seizoen')
    const time = await renderTime('2024/25')

    expect(more).toContain('Meer van 2024/25')
    expect(more).toContain('Doelpunten We kennen de maker van 4 van de 8 doelpunten.')
    expect(more).not.toContain('Speeltijd')
    expect(html).not.toContain('Naar Speeltijd')
    expect(time).toContain('Van 2024/25 hebben we geen opstellingen of minuten.')
    expect(time).not.toContain('aria-labelledby="minuten"')
  })
})
