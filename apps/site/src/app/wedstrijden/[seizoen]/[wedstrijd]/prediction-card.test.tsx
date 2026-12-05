import { predictionMatches } from '@fansite/db/prediction-matches'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { type MatchCrowd, matchCrowd, oldMatchCrowd } from '#src/fans/prediction-crowd'
import { getMatchNeighbours } from '#src/match-neighbours'
import { getLeagueResults, getMatchData } from '#src/matches'
import { getClubNews, getClubPage, getSquadPersonIds, getStadiumPlace } from '#src/opponents'
import { loadPredictionCrowd, PredictionCrowdCard } from '#src/PredictionCrowdCard'
import { getPreviewMatch, getPublicReport } from '#src/report-data'
import { matchData } from '#src/test-matches'
import { reportedMatch } from '#src/test-reports'
import { withoutIcons } from '#src/without-icons'

import MatchPage from './page'

// The card Prognose on the page of a match (issue 1453), on the report and on the preview.
// While the form of a match is open, the preview has the card without predictions too (issue
// 1906).

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/prediction-crowd', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  matchCrowd: vi.fn(),
  oldMatchCrowd: vi.fn(),
}))
vi.mock('@fansite/db/prediction-matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  predictionMatches: vi.fn(),
}))
vi.mock('#src/match-neighbours', () => ({ getMatchNeighbours: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditorSources: vi.fn(() => Promise.resolve([])),
  getLeagueResults: vi.fn(),
  getMatchData: vi.fn(),
}))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getClubNews: vi.fn(),
  getClubPage: vi.fn(),
  getSquadPersonIds: vi.fn(),
  getStadiumPlace: vi.fn(),
}))
vi.mock('#src/report-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(),
  getPublicReport: vi.fn(),
  getUnknownResultMatch: vi.fn(() => Promise.resolve(undefined)),
}))

// The afternoon of Friday 20 November 2026, the day before the match of the preview.
const now = new Date('2026-11-20T13:40:00Z')
const kickoffAt = new Date('2026-11-21T19:00:00Z')

const render = async (seizoen = '2026-27', wedstrijd = '2026-11-21-testdorp-fc') =>
  withoutIcons(renderToStaticMarkup(await MatchPage({ params: Promise.resolve({ seizoen, wedstrijd }) })))

const plain = (html: string) =>
  withoutIcons(html)
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const headings = (html: string) => html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)?.map((heading) => plain(heading))

const preview = (values = {}) => ({
  clubSlug: 'testdorp-fc',
  match: {
    ...reportedMatch().match,
    attendance: null,
    goalsAgainst: null,
    goalsFor: null,
    home: false,
    kickoffAt,
    matchDate: '2026-11-21',
    referee: null,
    round: 'Speelronde 13',
    stadiumId: 7,
    status: 'scheduled' as const,
    ...values,
  },
})

const spread: NonNullable<MatchCrowd['spread']> = {
  actual: { outcome: 'win', score: '2–1' },
  draws: 13,
  losses: 8,
  other: 4,
  scores: [
    { count: 14, label: '2–1' },
    { count: 6, label: '1–0' },
  ],
  wins: 33,
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.stubEnv('FANS_ACCOUNTS', 'on')
  vi.stubEnv('FANS_PROGNOSE', 'on')
  vi.mocked(getMatchNeighbours).mockResolvedValue({ next: undefined, previous: undefined })
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(getLeagueResults).mockResolvedValue([])
  vi.mocked(getClubPage).mockResolvedValue({ matches: [] } as never)
  vi.mocked(getClubNews).mockResolvedValue([])
  vi.mocked(getSquadPersonIds).mockResolvedValue([])
  vi.mocked(getStadiumPlace).mockResolvedValue('Testdorp')
  vi.mocked(getPublicReport).mockResolvedValue(undefined)
  vi.mocked(getPreviewMatch).mockResolvedValue(preview())
  // The form is open for match 1, the next match, with the kick-off of the preview.
  vi.mocked(predictionMatches).mockResolvedValue({
    next: { id: 1, kickoffAt },
    upcoming: [{ id: 1, kickoffAt }],
  } as never)
  vi.mocked(matchCrowd).mockReset()
  vi.mocked(oldMatchCrowd).mockReset()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe('the card Prognose on the Voorbeschouwing', () => {
  it('says how many predicted and not what, with the link while the form of this match is open', async () => {
    vi.mocked(matchCrowd).mockResolvedValue({ count: 48 })
    vi.mocked(getPreviewMatch).mockResolvedValue(preview({ id: 1 }))

    const html = await render()
    const text = plain(html)

    expect(headings(html)).toContain('Prognose')
    expect(text).toContain('Van de fans')
    expect(text).toContain('48 fans voorspelden deze wedstrijd. Wat ze voorspelden, zie je bij de aftrap.')
    expect(html).toMatch(/<a[^>]*href="\/fans\/prognose#wedstrijd-1"[^>]*>Voorspel ook<\/a>/)
    expect(matchCrowd).toHaveBeenCalledWith(1, false)
    expect(html).not.toContain('hf-split-bar')
  })

  it('links the second and the third match to come to their own card on the page of the game', async () => {
    const later = new Date('2026-11-25T19:00:00Z')

    vi.mocked(predictionMatches).mockResolvedValue({
      next: { id: 1, kickoffAt },
      upcoming: [
        { id: 1, kickoffAt },
        { id: 2, kickoffAt: later },
        { id: 3, kickoffAt: later },
      ],
    } as never)
    vi.mocked(matchCrowd).mockResolvedValue(undefined)

    for (const id of [2, 3]) {
      vi.mocked(getPreviewMatch).mockResolvedValue(preview({ id, kickoffAt: later }))

      expect(await render()).toMatch(
        new RegExp(`<a[^>]*href="/fans/prognose#wedstrijd-${id}"[^>]*>Voorspel als eerste</a>`),
      )
    }
  })

  it('has no link when the form is for another match, a match further away', async () => {
    vi.mocked(matchCrowd).mockResolvedValue({ count: 1 })
    vi.mocked(getPreviewMatch).mockResolvedValue(preview({ id: 2 }))

    const text = plain(await render())

    expect(text).toContain('1 fan voorspelde deze wedstrijd.')
    expect(text).not.toContain('Voorspel ook')
  })

  it('has no card and asks nothing when the game is off', async () => {
    vi.stubEnv('FANS_PROGNOSE', 'off')

    const html = await render()

    expect(headings(html)).not.toContain('Prognose')
    expect(matchCrowd).not.toHaveBeenCalled()
    expect(predictionMatches).not.toHaveBeenCalled()
  })

  it('invites the visitor to be the first while the form of this match is open and nobody predicted', async () => {
    vi.mocked(matchCrowd).mockResolvedValue(undefined)
    vi.mocked(getPreviewMatch).mockResolvedValue(preview({ id: 1 }))

    const html = await render()
    const text = plain(html)

    expect(headings(html)).toContain('Prognose')
    expect(html).toMatch(/<h2[^>]*>.*?Prognose.*?<\/h2>/s)
    expect(text).toContain('Van de fans')
    expect(text).toContain('Nog niemand voorspelde deze wedstrijd.')
    expect(html).toMatch(/<a[^>]*href="\/fans\/prognose#wedstrijd-1"[^>]*>Voorspel als eerste<\/a>/)
    expect(text).not.toContain('Voorspel ook')
    expect(text).not.toContain('Wat ze voorspelden')
  })

  it('has no card for a match nobody predicted when the form is for another match', async () => {
    vi.mocked(matchCrowd).mockResolvedValue(undefined)
    vi.mocked(getPreviewMatch).mockResolvedValue(preview({ id: 2 }))

    expect(headings(await render())).not.toContain('Prognose')
  })

  it('has no card for a match nobody predicted without a known kick-off', async () => {
    vi.mocked(matchCrowd).mockResolvedValue(undefined)
    vi.mocked(getPreviewMatch).mockResolvedValue(preview({ id: 1, kickoffAt: null }))

    expect(headings(await render())).not.toContain('Prognose')
    expect(predictionMatches).not.toHaveBeenCalled()
  })

  it('keeps the page when the figures cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(matchCrowd).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(headings(html)).not.toContain('Prognose')
    expect(headings(html)?.[0]).toBe('Testdorp FC – sc Heerenveen')
  })

  it('has no link once the match has begun, and the figures with the h3 under the h2', async () => {
    vi.setSystemTime(new Date('2026-11-21T19:30:00Z'))
    vi.mocked(matchCrowd).mockResolvedValue({
      count: 54,
      spread: { draws: 13, losses: 8, other: 4, scores: spread.scores, wins: 33 },
    })

    const html = await render()
    const text = plain(html)

    expect(matchCrowd).toHaveBeenCalledWith(expect.any(Number), true)
    expect(text).toContain('Winst 33 · Gelijk 13 · Verlies 8')
    expect(html).toMatch(/<h3[^>]*>Meest voorspelde eindstanden<\/h3>/)
    expect(text).not.toContain('Voorspel ook')
  })
})

describe('the card Prognose on the page of a match with a report', () => {
  const played = () => reportedMatch()
  const crowd: MatchCrowd = {
    after: { average: '1,9–0,8', exact: 14, outcome: 38 },
    count: 54,
    spread,
  }

  beforeEach(() => {
    vi.mocked(getPublicReport).mockImplementation((season, slug) =>
      Promise.resolve(season === '2026/27' && slug === '2026-10-24-testdorp-fc' ? played() : undefined),
    )
    vi.mocked(matchCrowd).mockResolvedValue(crowd)
  })

  it('shows the figures after the match, the outcome marked in words and the link to the ranking', async () => {
    const html = await render('2026-27', '2026-10-24-testdorp-fc')
    const text = plain(html)

    expect(text).toContain('1,9–0,8 gemiddeld voorspeld')
    expect(text).toContain('14 precies goed , 26 procent')
    expect(text).toContain('38 goede uitslag , 70 procent')
    expect(text).toContain('Winst 33 (uitslag) · Gelijk 13 · Verlies 8')
    expect(text).toContain('2–1 (uitslag)')
    expect(text).toContain('anders')
    expect(html).toMatch(/<a[^>]*href="\/fans\/prognose\/stand\?wedstrijd=\d+"[^>]*>Stand Prognose<\/a>/)
    expect(headings(html)).toContain('Prognose')
  })

  it('stands before the line-ups, and has the h2 under the h1', async () => {
    const found = headings(await render('2026-27', '2026-10-24-testdorp-fc')) ?? []

    expect(found.indexOf('Prognose')).toBeGreaterThanOrEqual(0)
    expect(found.indexOf('Prognose')).toBeLessThan(found.indexOf('Opstelling'))
    expect(found.filter((heading) => heading === 'Prognose')).toHaveLength(1)
  })

  it('shows only the count under five predictions, without the link to the ranking', async () => {
    vi.mocked(matchCrowd).mockResolvedValue({ count: 4 })

    const html = await render('2026-27', '2026-10-24-testdorp-fc')

    expect(plain(html)).toContain('4 fans voorspelden deze wedstrijd.')
    expect(html).not.toContain('Stand Prognose')
    expect(html).not.toContain('hf-split-bar')
  })

  it('invites to be the first on the report of a match to come, while its form is open', async () => {
    const reported = played()

    vi.mocked(getPublicReport).mockImplementation((season, slug) =>
      Promise.resolve(
        season === '2026/27' && slug === '2026-10-24-testdorp-fc'
          ? {
              ...reported,
              match: {
                ...reported.match,
                goalsAgainst: null,
                goalsFor: null,
                id: 1,
                kickoffAt,
                status: 'scheduled' as const,
              },
            }
          : undefined,
      ),
    )
    vi.mocked(matchCrowd).mockResolvedValue(undefined)

    const html = await render('2026-27', '2026-10-24-testdorp-fc')

    expect(headings(html)).toContain('Prognose')
    expect(plain(html)).toContain('Nog niemand voorspelde deze wedstrijd.')
    expect(html).toMatch(/<a[^>]*href="\/fans\/prognose#wedstrijd-1"[^>]*>Voorspel als eerste<\/a>/)
  })

  it('has no card when the game is off', async () => {
    vi.stubEnv('FANS_PROGNOSE', 'off')

    expect(headings(await render('2026-27', '2026-10-24-testdorp-fc'))).not.toContain('Prognose')
    expect(matchCrowd).not.toHaveBeenCalled()
  })
})

describe('the card Prognose on the page of an old match (issue 1457)', () => {
  const old = () => {
    const reported = reportedMatch()

    return { ...reported, match: { ...reported.match, dataSource: 'oude-fansite' as const } }
  }
  // The old match was played 1–3 and few predicted it: its row comes last, marked (issue 1946).
  const crowd: MatchCrowd = {
    count: 212,
    spread: {
      actual: { outcome: 'loss', score: '1–3' },
      draws: 13,
      losses: 8,
      other: 3,
      scores: [...spread.scores, { count: 1, label: '1–3' }],
      wins: 33,
    },
  }

  beforeEach(() => {
    vi.mocked(getPublicReport).mockImplementation((season, slug) =>
      Promise.resolve(season === '2026/27' && slug === '2026-10-24-testdorp-fc' ? old() : undefined),
    )
    vi.mocked(oldMatchCrowd).mockResolvedValue(crowd)
  })

  it('shows what supporters predicted then, with the count, the bar, the scores and the source line', async () => {
    const html = await render('2026-27', '2026-10-24-testdorp-fc')
    const text = plain(html)

    expect(headings(html)).toContain('Wat fans toen voorspelden')
    expect(text).toContain('212 fans voorspelden deze wedstrijd.')
    expect(text).toContain('Winst 33 · Gelijk 13 · Verlies 8 (uitslag)')
    expect(text).toContain('Meest voorspelde eindstanden')
    expect(text).toContain('2–1 14 1–0 6 1–3 (uitslag) 1 anders 3')
    expect(text).not.toContain('De eindstand was')
    expect(text).toContain('Voorspellingen van bezoekers van de Fansite, 2001 tot 2007.')
    // No points, no average, no ranking and no link to predict: the match is long over.
    expect(text).not.toContain('gemiddeld voorspeld')
    expect(html).not.toContain('Stand Prognose')
    expect(html).not.toContain('Voorspel ook')
    // The new game is not asked for an old match.
    expect(matchCrowd).not.toHaveBeenCalled()
  })

  it('stands before the line-ups, once', async () => {
    const found = headings(await render('2026-27', '2026-10-24-testdorp-fc')) ?? []

    expect(found.indexOf('Prognose')).toBeGreaterThanOrEqual(0)
    expect(found.indexOf('Prognose')).toBeLessThan(found.indexOf('Opstelling'))
    expect(found.filter((heading) => heading === 'Prognose')).toHaveLength(1)
  })

  it('shows only the count under five predictions', async () => {
    vi.mocked(oldMatchCrowd).mockResolvedValue({ count: 4 })

    const html = await render('2026-27', '2026-10-24-testdorp-fc')

    expect(plain(html)).toContain('4 fans voorspelden deze wedstrijd.')
    expect(html).not.toContain('hf-split-bar')
  })

  it('has no card for an old match without counts', async () => {
    vi.mocked(oldMatchCrowd).mockResolvedValue(undefined)

    expect(headings(await render('2026-27', '2026-10-24-testdorp-fc'))).not.toContain('Prognose')
  })

  it('has no card, and asks for no counts, when the game is off', async () => {
    vi.stubEnv('FANS_PROGNOSE', 'off')

    expect(headings(await render('2026-27', '2026-10-24-testdorp-fc'))).not.toContain('Prognose')
    expect(oldMatchCrowd).not.toHaveBeenCalled()
  })
})

describe('loadPredictionCrowd', () => {
  const open = { id: 1, kickoffAt }

  it('gives a count of 0 for an open match nobody predicted', async () => {
    vi.mocked(matchCrowd).mockResolvedValue(undefined)

    expect(await loadPredictionCrowd(open, now)).toEqual({ crowd: { count: 0 }, formOpen: true, reveal: false })
    expect(matchCrowd).toHaveBeenCalledWith(1, false)
  })

  it('gives the count for an open match with one prediction, and with many', async () => {
    vi.mocked(matchCrowd).mockResolvedValue({ count: 1 })

    expect(await loadPredictionCrowd(open, now)).toEqual({ crowd: { count: 1 }, formOpen: true, reveal: false })

    vi.mocked(matchCrowd).mockResolvedValue({ count: 1234 })

    expect(await loadPredictionCrowd(open, now)).toEqual({ crowd: { count: 1234 }, formOpen: true, reveal: false })
  })

  it('gives nothing for a closed match nobody predicted: another match, no kick-off or after it', async () => {
    vi.mocked(matchCrowd).mockResolvedValue(undefined)

    expect(await loadPredictionCrowd({ id: 2, kickoffAt }, now)).toBeUndefined()
    expect(await loadPredictionCrowd({ id: 1, kickoffAt: null }, now)).toBeUndefined()
    expect(await loadPredictionCrowd(open, new Date('2026-11-21T19:30:00Z'))).toBeUndefined()
  })

  it('keeps the count of a closed match that was predicted, without the form', async () => {
    vi.mocked(matchCrowd).mockResolvedValue({ count: 3 })

    expect(await loadPredictionCrowd({ id: 2, kickoffAt }, now)).toEqual({
      crowd: { count: 3 },
      formOpen: false,
      reveal: false,
    })
  })

  it('gives nothing and asks nothing when the game is off', async () => {
    vi.stubEnv('FANS_PROGNOSE', 'off')

    expect(await loadPredictionCrowd(open, now)).toBeUndefined()
    expect(matchCrowd).not.toHaveBeenCalled()
    expect(predictionMatches).not.toHaveBeenCalled()
  })
})

describe('PredictionCrowdCard', () => {
  const card = (count: number, formOpen = true) =>
    renderToStaticMarkup(
      <PredictionCrowdCard data={{ crowd: { count }, formOpen, reveal: false }} matchId={1} played={false} />,
    )

  it('invites to be the first without predictions', () => {
    const html = card(0)

    expect(plain(html)).toContain('Prognose Van de fans Nog niemand voorspelde deze wedstrijd. Voorspel als eerste')
    expect(html).toMatch(/<h2[^>]*id="prognose-supporters"/)
  })

  it('says the count with predictions, and "Voorspel ook"', () => {
    expect(plain(card(1))).toContain('1 fan voorspelde deze wedstrijd. Wat ze voorspelden, zie je bij de aftrap.')
    expect(plain(card(1))).toContain('Voorspel ook')
    expect(plain(card(2))).toContain('2 fans voorspelden deze wedstrijd.')
  })

  it('has no link while the form is not open', () => {
    expect(card(3, false)).not.toContain('<a')
  })

  it('marks the score that was played in its own row with 0, before anders, without a line about it', () => {
    const html = renderToStaticMarkup(
      <PredictionCrowdCard
        data={{
          crowd: {
            count: 22,
            spread: {
              ...spread,
              actual: { outcome: 'loss', score: '1–3' },
              scores: [...spread.scores, { count: 0, label: '1–3' }],
            },
          },
          formOpen: false,
          reveal: true,
        }}
        matchId={1}
        played
      />,
    )
    const text = plain(html)

    expect(text).toContain('22 fans voorspelden deze wedstrijd. Winst')
    expect(text).not.toContain('De eindstand was')
    expect(text).toContain('2–1 14 1–0 6 1–3 (uitslag) 0 anders 4')
    // Bold and marked; "(uitslag)" is there for a screen reader only.
    expect(html).toMatch(
      /hf-bar-list-highlight[^>]*><span[^>]*><strong>1–3<\/strong><span class="hf-visually-hidden"> \(uitslag\)<\/span>/,
    )
  })

  it('has no row anders when the score that was played took all of it', () => {
    const text = plain(
      renderToStaticMarkup(
        <PredictionCrowdCard
          data={{
            crowd: {
              count: 22,
              spread: {
                ...spread,
                actual: { outcome: 'loss', score: '1–3' },
                other: 0,
                scores: [...spread.scores, { count: 2, label: '1–3' }],
              },
            },
            formOpen: false,
            reveal: true,
          }}
          matchId={1}
          played
        />,
      ),
    )

    expect(text).toContain('1–3 (uitslag) 2')
    expect(text).not.toContain('anders')
  })
})
