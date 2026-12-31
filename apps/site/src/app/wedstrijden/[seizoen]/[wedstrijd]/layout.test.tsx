import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { readFjouwerCard } from '#src/FjouwerCrowdCard'
import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchQuotes } from '#src/match-quotes-read'
import { getLeagueResults, getMatchData } from '#src/matches'
import { readNewMatchRatings, readOldMatchRatings } from '#src/MatchRatingsCard'
import { getClubNews, getClubPage, getSquadPersonIds, getStadiumPlace, getStandingsPlaces } from '#src/opponents'
import { readOldPredictionCrowd, readPredictionCrowd } from '#src/PredictionCrowdCard'
import { getPreviewMatch, getPublicRecord } from '#src/record-data'
import { readStories } from '#src/stories-read'
import { matchData } from '#src/test-matches'
import { recordedMatch } from '#src/test-records'
import { withoutIcons } from '#src/without-icons'

import MatchPage from './page'

// The order in the source of the page of a match, which is the order on a phone and of the
// keyboard, the cards that stand in a section with a name (issues 1702 and 1744), and the parts
// that a refresh replaces.

vi.mock('#src/match-report-read', () => ({ readMatchReport: vi.fn() }))
vi.mock('#src/match-quotes-read', () => ({ readMatchQuotes: vi.fn() }))
vi.mock('#src/stories-read', () => ({ readStories: vi.fn() }))
vi.mock('#src/FjouwerCrowdCard', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readFjouwerCard: vi.fn(),
}))
vi.mock('#src/MatchRatingsCard', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readNewMatchRatings: vi.fn(),
  readOldMatchRatings: vi.fn(),
}))
vi.mock('#src/PredictionCrowdCard', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readOldPredictionCrowd: vi.fn(),
  readPredictionCrowd: vi.fn(),
}))
vi.mock('#src/match-neighbours', () => ({ getMatchNeighbours: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditedMatches: vi.fn(async () => false),
  getLeagueResults: vi.fn(),
  getMatchData: vi.fn(),
  // The matches behind the credit.
  getMatchSources: vi.fn(async () => []),
}))
vi.mock('#src/old-acquaintances', () => ({ getOldAcquaintances: vi.fn() }))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getClubNews: vi.fn(),
  getClubPage: vi.fn(),
  getSourcePages: vi.fn(async () => [
    {
      kind: 'standings',
      language: 'nl',
      readAt: new Date('2026-10-25T12:00:00Z'),
      season: '2026/27',
      title: 'Eredivisie 2026/27',
    },
  ]),
  getSquadPersonIds: vi.fn(),
  getSquadSourcePages: vi.fn(async () => []),
  getStadiumPlace: vi.fn(),
  getStandingsPlaces: vi.fn(),
}))
vi.mock('#src/record-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(),
  getPublicRecord: vi.fn(),
  getUnrecordedMatch: vi.fn(() => Promise.resolve(undefined)),
}))

const render = async (wedstrijd: string) =>
  withoutIcons(renderToStaticMarkup(await MatchPage({ params: Promise.resolve({ seizoen: '2026-27', wedstrijd }) })))

const record = () => render('2026-10-24-testdorp-fc')
const preview = () => render('2026-11-21-testdorp-fc')

/**
 * The first element of this tag whose start tag matches `opening`, from its start tag to its
 * end tag, or an empty string.
 */
const elementOf = (html: string, tag: 'div' | 'section', opening: string) => {
  const start = html.search(new RegExp(`<${tag}[^>]*${opening}`, 'u'))

  if (start === -1) {
    return ''
  }

  let depth = 0

  for (const found of html.slice(start).matchAll(new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gu'))) {
    depth += found[1] === '/' ? -1 : 1

    if (depth === 0) {
      return html.slice(start, start + found.index + found[0].length)
    }
  }

  return ''
}

/** The `section` with this name, or an empty string. */
const sectionOf = (html: string, name: string) => elementOf(html, 'section', `aria-label="${name}"`)

/** The cell of the grid in this area, or an empty string. */
const cellOf = (html: string, area: string) => elementOf(html, 'div', `style="grid-area:${area}"`)

/** The areas of the cells and sections of the grid, in the order of the source. */
const sourceAreas = (html: string) => [...html.matchAll(/style="grid-area:(\w+)"/gu)].map((area) => area[1])

/** The rows of the grid of the page for a narrow or a wide screen. */
const rowsOf = (html: string, screen: 'narrow' | 'wide') =>
  (new RegExp(`--hf-page-areas-${screen}:(.*?);--`, 'u').exec(html)?.[1] ?? '')
    .split('&quot;')
    .filter((row) => row.trim() !== '')

/** The headings of level 2, in the order of the source. */
const headings = (html: string) =>
  [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/gu)].map((heading) =>
    heading[1]!
      .replaceAll(/<[^>]*>/g, ' ')
      .replaceAll(/\s+/g, ' ')
      .trim(),
  )

/** Whether every part is there, in this order. */
const expectInOrder = (html: string, parts: readonly string[]) => {
  const places = parts.map((part) => html.indexOf(part))

  expect(places).not.toContain(-1)
  expect(places).toEqual(places.toSorted((a, b) => a - b))
}

const fansName = 'Van de fans'
const sideName = 'Details, onderling, stand, vorm en Foarsizzing'

const prediction = { crowd: { count: 48 }, formOpen: false, reveal: true }
const ratings = { players: [], supporters: 31 }
const fjouwer = { count: 12 }

const scheduled = (values = {}) => ({
  clubSlug: 'testdorp-fc',
  match: {
    ...recordedMatch().match,
    goalsAgainst: null,
    goalsFor: null,
    home: false,
    kickoffAt: new Date('2026-11-21T19:00:00Z'),
    matchDate: '2026-11-21',
    status: 'scheduled' as const,
    ...values,
  },
})

/** An earlier away match against Testdorp FC with a goal of ours: Onderling and schutters. */
const earlier = {
  ...recordedMatch().match,
  competition: 'Eredivisie',
  goals: [{ minute: 5, ours: true, ownGoal: false, penalty: false, personId: null, player: 'Piet Proefman' }],
  goalsAgainst: 0,
  goalsFor: 1,
  home: false,
  matchDate: '2025-02-01',
  opponent: 'Testdorp FC',
  season: '2024/25',
  status: 'played' as const,
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-20T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchNeighbours).mockResolvedValue({
    next: { club: 'Voorbeeld United', home: false, state: 'zo 1 nov', stateDateTime: '2026-11-01' },
    previous: undefined,
  })
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(getLeagueResults).mockResolvedValue([
    {
      awayClub: 'Testdorp FC',
      awayGoals: 0,
      homeClub: 'Voorbeeld United',
      homeGoals: 2,
      playedOn: '2026-10-04',
      round: 1,
    },
  ])
  vi.mocked(getClubPage).mockResolvedValue({
    club: { name: 'Testdorp FC', otherNames: [] },
    matches: [earlier],
    names: [],
  } as never)
  vi.mocked(getClubNews).mockResolvedValue([
    {
      paywalled: false,
      publishedAt: new Date('2026-11-19T08:00:00Z'),
      sourceName: 'Proefkrant',
      title: 'Kop over Testdorp',
      url: 'https://proefkrant.test/1',
    },
  ])
  vi.mocked(getSquadPersonIds).mockResolvedValue([])
  vi.mocked(getStadiumPlace).mockResolvedValue('Testdorp')
  vi.mocked(getStandingsPlaces).mockReset()
  vi.mocked(getPreviewMatch).mockResolvedValue(scheduled())
  vi.mocked(getPublicRecord).mockImplementation((_season, slug) =>
    Promise.resolve(slug === '2026-10-24-testdorp-fc' ? recordedMatch() : undefined),
  )
  vi.mocked(readNewMatchRatings).mockResolvedValue({ ratings, state: 'closed' })
  vi.mocked(readOldMatchRatings).mockResolvedValue(ratings)
  vi.mocked(readPredictionCrowd).mockResolvedValue(prediction)
  vi.mocked(readOldPredictionCrowd).mockResolvedValue({ count: 48 })
  vi.mocked(readFjouwerCard).mockResolvedValue(fjouwer)
  vi.mocked(readStories).mockReset().mockResolvedValue(undefined)
  vi.mocked(readMatchQuotes).mockReset().mockResolvedValue(undefined)
})

const story = { id: 1, screenName: 'Proeftribune', submittedAt: new Date('2026-10-25T10:00:00Z'), text: 'Verzonnen.' }

const quotes = {
  quotes: [{ screenName: 'Proeftribune', text: 'Verzonnen.', url: 'https://forum.heerenveen.org/discussion/1/x/p1' }],
  thread: null,
}

/** The match of the record while it is being played. */
function playing() {
  const recorded = recordedMatch()

  Object.assign(recorded.match, { goalsAgainst: null, goalsFor: null, status: 'scheduled' })
  Object.assign(recorded.match, { kickoffAt: new Date('2026-11-20T12:30:00Z'), matchDate: '2026-11-20' })
  recorded.stored.record.status = 'bezig'

  return recorded
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

/** The match of the record after a shoot-out of which we know the kicks, with the notice. */
function withShootOut() {
  const recorded = recordedMatch()

  Object.assign(recorded.match, { penaltiesAgainst: 3, penaltiesFor: 4 })
  recorded.stored.record.status = 'bezig'
  recorded.stored.shootout = [{ appearanceId: 9, id: 1, matchId: 7, ours: true, outcome: 'raak', round: 1 }]

  return recorded
}

describe('the order of the page of a match', () => {
  it('has the link back, the result, the cards of the fans, the line-up, the course, the shoot-out, the facts, the round, the previous and next match and the credit', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue(withShootOut())

    const html = await record()

    expectInOrder(html, [
      'href="/wedstrijden"',
      'We vullen de gegevens van deze wedstrijd nog aan',
      '<h1',
      'id="uitblinker-supporters"',
      'id="prognose-supporters"',
      'id="fjouwer-supporters"',
      'id="opstelling"',
      'id="verloop"',
      'Strafschoppenserie',
      'id="details"',
      'hf-round-results',
      'aria-label="Vorige en volgende wedstrijd"',
      'Bron: het wedstrijdformulier.',
      'hf-sources-disclosure',
    ])
    expect(sourceAreas(html)).toEqual(['head', 'fans', 'main', 'side', 'neighbours', 'source'])
  })

  it('names the same areas for a narrow screen, and puts the cards of the fans on top of the narrow column on a wide one', async () => {
    const html = await record()

    expect(rowsOf(html, 'narrow')).toEqual(sourceAreas(html))
    expect(rowsOf(html, 'wide')).toEqual(['head head', 'main fans', 'main side', 'neighbours neighbours', 'source .'])
    // The row under the cards of the fans takes the height of a tall line-up, so no gap opens.
    expect(html).toContain('--hf-page-rows-wide:auto auto 1fr auto auto')
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-wide-main)')
  })

  it('has the line-up, the course and the shoot-out in one column, and the facts and the round in the other', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue(withShootOut())

    const html = await record()

    expectInOrder(cellOf(html, 'main'), ['id="opstelling"', 'id="verloop"', 'Strafschoppenserie'])
    expectInOrder(cellOf(html, 'side'), ['id="details"', 'hf-round-results'])
    expect(cellOf(html, 'main')).not.toContain('id="details"')
    expect(cellOf(html, 'source')).toContain('Bron: het wedstrijdformulier.')
    expect(cellOf(html, 'source')).toContain('hf-sources-disclosure')
  })

  it('keeps the width of the line-up and its column without a narrow column', async () => {
    const recorded = recordedMatch()

    Object.assign(recorded.match, { attendance: null, competition: 'KNVB Beker', referee: null, stadium: null })
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await record()

    expect(cellOf(html, 'side')).toBe('')
    expect(rowsOf(html, 'wide')).toEqual(['head head', 'main fans', 'neighbours neighbours', 'source .'])
  })
})

describe('the cards of the fans on the page of a match', () => {
  /** The number of rows of cards in the section, and whether each is one row. */
  const rows = (html: string) => html.match(/class="hf-card-columns hf-cards hf-card-columns-row"/gu)?.length ?? 0

  it('are one section "Van de fans" with Útblinker, Foarsizzing and Fjouwer in one row', async () => {
    const html = await record()
    const section = sectionOf(html, fansName)

    expect(headings(section)).toEqual([
      expect.stringContaining('Útblinker'),
      expect.stringContaining('Foarsizzing'),
      expect.stringContaining('Fjouwer'),
    ])
    expect(rows(section)).toBe(1)
    expect(section).not.toContain('hf-sources-disclosure')
    expect(html).not.toContain('Van de fans en de bron')
    expect(html.match(/<section[^>]*aria-label=/gu)).toHaveLength(1)
  })

  it('has Fan ’e tribune with stories and the quotes under that row, in that order', async () => {
    vi.mocked(readStories).mockResolvedValue([story])
    vi.mocked(readMatchQuotes).mockResolvedValue(quotes)

    const html = await record()
    const section = sectionOf(html, fansName)

    expectInOrder(section, ['id="fjouwer-supporters"', 'id="tribune"', 'id="citaten"'])
    expect(cellOf(html, 'main')).not.toContain('id="citaten"')
    expect(cellOf(html, 'side')).not.toContain('id="tribune"')
  })

  it('has an empty Fan ’e tribune too when there is another card of the fans', async () => {
    vi.mocked(readStories).mockResolvedValue([])

    expect(sectionOf(await record(), fansName)).toContain('id="tribune"')
  })

  it('has no row of short cards for stories alone', async () => {
    vi.mocked(readNewMatchRatings).mockResolvedValue(undefined)
    vi.mocked(readPredictionCrowd).mockResolvedValue(undefined)
    vi.mocked(readFjouwerCard).mockResolvedValue(undefined)
    vi.mocked(readStories).mockResolvedValue([story])

    const section = sectionOf(await record(), fansName)

    expect(section).toContain('id="tribune"')
    expect(rows(section)).toBe(0)
  })

  it('leaves an empty Fan ’e tribune without another card of the fans right before Details', async () => {
    vi.mocked(readNewMatchRatings).mockResolvedValue(undefined)
    vi.mocked(readPredictionCrowd).mockResolvedValue(undefined)
    vi.mocked(readFjouwerCard).mockResolvedValue(undefined)
    vi.mocked(readStories).mockResolvedValue([])

    const html = await record()

    expect(html).not.toContain(fansName)
    expectInOrder(cellOf(html, 'side'), ['id="tribune"', 'id="details"'])
    expectInOrder(html, ['id="verloop"', 'id="tribune"', 'id="details"'])
  })

  it('has no section and no area without cards', async () => {
    vi.mocked(readNewMatchRatings).mockResolvedValue(undefined)
    vi.mocked(readPredictionCrowd).mockResolvedValue(undefined)
    vi.mocked(readFjouwerCard).mockResolvedValue(undefined)

    const html = await record()

    expect(html).not.toContain(fansName)
    expect(html).not.toMatch(/<section[^>]*aria-label=/u)
    expect(sourceAreas(html)).toEqual(['head', 'main', 'side', 'neighbours', 'source'])
    expect(rowsOf(html, 'narrow')).toEqual(sourceAreas(html))
    expect(rowsOf(html, 'wide')).toEqual(['head head', 'main side', 'neighbours neighbours', 'source .'])
  })

  it('stand under the line-up and the course while the match is being played', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue(playing())

    const html = await record()

    expect(sourceAreas(html)).toEqual(['head', 'main', 'fans', 'side', 'neighbours', 'source'])
    expect(rowsOf(html, 'narrow')).toEqual(sourceAreas(html))
    expect(rowsOf(html, 'wide')).toEqual(['head head', 'main fans', 'main side', 'neighbours neighbours', 'source .'])
    expectInOrder(html, ['id="opstelling"', 'id="verloop"', 'id="uitblinker-supporters"', 'id="details"'])
  })
})

describe('the parts of a live page of a match that a refresh replaces', () => {
  /** The start tag of an element. */
  const startTag = (element: string) => element.slice(0, element.indexOf('>') + 1)

  /** The page of the record while the match is being played. */
  const liveRecord = () => {
    vi.mocked(getPublicRecord).mockResolvedValue(playing())

    return record()
  }

  it('are the result, the line-up and the course, also before a shoot-out', async () => {
    vi.mocked(getLeagueResults).mockResolvedValue([])

    const html = await liveRecord()
    const lineup = elementOf(html, 'div', 'data-live-region="lineup"')
    const course = elementOf(html, 'div', 'data-live-region="course"')

    expect([...html.matchAll(/data-live-region="(\w+)"/gu)].map((region) => region[1])).toEqual([
      'header',
      'lineup',
      'course',
    ])
    expect(startTag(lineup)).toContain('data-live-region="lineup"')
    expect(lineup).toContain('id="opstelling"')
    expect(startTag(course)).toContain('data-live-region="course"')
    expect(course).toContain('id="verloop"')
    // The line that a screen reader hears stays outside the cells that are replaced, and so do
    // the cards of the fans.
    expect(`${lineup}${course}`).not.toContain('role="status"')
    expect(`${lineup}${course}`).not.toContain('data-live-state')
    expect(sectionOf(html, fansName)).not.toContain('data-live-region')
  })

  it('are flows of their own, and the cards beside them are in neither', async () => {
    const html = await liveRecord()
    const part = elementOf(html, 'div', 'data-live-region="course"')

    expect(startTag(part)).toContain('class="hf-page-cell"')
    expect(part).toContain('id="verloop"')
    expect(cellOf(html, 'main')).toContain(part)
    expect(part).not.toContain('hf-round-results')
    expect(cellOf(html, 'side')).toContain('hf-round-results')
    expect(cellOf(html, 'side')).not.toContain('data-live-region')
  })

  it('are, in the head, the notice and the result in a flow of their own, between the link back and the control', async () => {
    const head = cellOf(await liveRecord(), 'head')
    const part = elementOf(head, 'div', 'data-live-region="header"')

    // The wrapper has no box, so only a flow of its own spaces the two cards. The hidden line
    // is its last child, so the result keeps the space to the control under it.
    expect(startTag(part)).toContain('class="hf-contents hf-flow"')
    expectInOrder(part, ['We vullen de gegevens van deze wedstrijd nog aan', '<h1', 'data-live-state'])
    expect(part).toMatch(/<\/section><span[^>]*data-live-state[^>]*><\/span><\/div>$/u)

    const [before = '', after = ''] = head.split(part)

    expect(before).toContain('href="/wedstrijden"')
    expect(after).toContain('Ververs nu')
    expect(after).toContain('role="status"')
    expect(`${before}${after}`).not.toContain('data-live-state')
    expect(`${before}${after}`).not.toContain('We vullen de gegevens van deze wedstrijd nog aan')
  })

  it('are there on the page of a match that was played too, which has no refresh', async () => {
    const html = await record()

    expect([...html.matchAll(/data-live-region="(\w+)"/gu)].map((region) => region[1])).toEqual([
      'header',
      'lineup',
      'course',
    ])
    expect(html).toContain('data-live="false"')
    expect(html).not.toContain('Ververs nu')
    expect(html).not.toContain('bijgewerkt om')
    expect(html).not.toContain('role="status"')
  })

  it('leave the result as the last child of the head on a page that is not live', async () => {
    const head = cellOf(await record(), 'head')
    const part = elementOf(head, 'div', 'data-live-region="header"')

    // A hidden line after the result would add a margin to the space between the cells.
    expectInOrder(head, ['href="/wedstrijden"', 'data-live-state', part])
    expect(part).not.toContain('data-live-state')
    expect(part).toMatch(/<\/section><\/div>$/u)
    expect(head.endsWith(`${part}</div>`)).toBe(true)
  })
})

describe('the narrow column of the Voorbeschouwing', () => {
  // Only here: without the tables the played matches above have no card Onderling.
  beforeEach(() => {
    vi.mocked(getStandingsPlaces).mockReset().mockResolvedValue([])
  })

  it('is one section with Onderling, Stand, Vorm, Onze schutters and Foarsizzing, before Nieuws and the credit', async () => {
    const html = await preview()
    const section = sectionOf(html, sideName)

    // The results of the round are there from the kick-off on, not in the Voorbeschouwing.
    expect(html).not.toContain('hf-round-results')
    expect(headings(section)).toEqual([
      'Details',
      'Onderling',
      'Stand',
      'Vorm',
      expect.stringContaining('Onze schutters'),
      expect.stringContaining('Foarsizzing'),
    ])
    expect(section).not.toContain('hf-sources-disclosure')
    expectInOrder(html, ['<h1', `aria-label="${sideName}"`, 'Nieuws over Testdorp FC', 'aria-label="De bron"'])
    expect(sectionOf(html, 'De bron')).toContain('hf-sources-disclosure')
  })

  it('holds what there is when cards are missing', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled({ competition: 'KNVB Beker' }))
    vi.mocked(getClubPage).mockResolvedValue({
      club: { name: 'Testdorp FC', otherNames: [] },
      matches: [],
      names: [],
    } as never)

    expect(headings(sectionOf(await preview(), sideName))).toEqual([
      'Details',
      'Onderling',
      'Vorm',
      expect.stringContaining('Foarsizzing'),
    ])
  })

  it('does not name the facts when it has none', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled({ referee: null, stadium: null }))

    const html = await preview()

    expect(html).not.toContain('id="details"')
    expect(headings(sectionOf(html, 'Onderling, stand, vorm en Foarsizzing'))).not.toContain('Details')
  })

  it('has no section and no area for it without cards for the narrow column', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled({ competition: 'KNVB Beker', referee: null, stadium: null }))
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [] })
    vi.mocked(getLeagueResults).mockResolvedValue([])
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(getStandingsPlaces).mockRejectedValue(new Error('boem'))
    vi.mocked(getClubPage).mockResolvedValue({
      club: { name: 'Testdorp FC', otherNames: [] },
      matches: [],
      names: [],
    } as never)
    vi.mocked(readPredictionCrowd).mockResolvedValue(undefined)

    const html = await preview()

    expect(html).not.toContain(sideName)
    expect(html).not.toContain('grid-area:side')
    expect(html).not.toContain('&quot;side&quot;')
    expect(html).toContain('Nieuws over Testdorp FC')
  })

  it('has no card Onderling and no cell for Nieuws without the club', async () => {
    vi.mocked(getClubPage).mockResolvedValue(undefined)

    const html = await preview()

    expect(html).not.toContain('id="onderling"')
    expect(html).not.toContain('news')
    expectInOrder(html, ['aria-label="Details, stand, vorm en Foarsizzing"', 'aria-label="De bron"'])
  })
})
