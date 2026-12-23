import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { PredictionMatch } from '#src/fans/prediction'

import { readFantestCard, readFjouwerCard, readPrognoseCard } from './read-game-cards'

const mocks = vi.hoisted(() => ({
  findEntry: vi.fn(),
  findPrediction: vi.fn(),
  fjouwerNames: vi.fn(),
  fjouwerRanking: vi.fn(),
  fjouwerSeasons: vi.fn(),
  fjouwerSquad: vi.fn(),
  fjouwerState: vi.fn(),
  loadMonthQuiz: vi.fn(),
  matchRanking: vi.fn(),
  predictionRanking: vi.fn(),
  rankedMatches: vi.fn(),
  readOpenGame: vi.fn(),
  supporterFours: vi.fn(),
}))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/open-games', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readOpenGame: mocks.readOpenGame,
}))
vi.mock('#src/fans/prediction', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findPrediction: mocks.findPrediction,
}))
vi.mock('#src/fans/prediction-ranking', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  matchRanking: mocks.matchRanking,
  rankedMatches: mocks.rankedMatches,
  seasonRanking: mocks.predictionRanking,
}))
vi.mock('#src/fans/fjouwer-ranking', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  rankedSeasons: mocks.fjouwerSeasons,
  seasonRanking: mocks.fjouwerRanking,
}))
vi.mock('#src/fans/fjouwer', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fjouwerNames: mocks.fjouwerNames,
  fjouwerSquad: mocks.fjouwerSquad,
  fjouwerState: mocks.fjouwerState,
}))
vi.mock('#src/fans/fjouwer-points', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  supporterFours: mocks.supporterFours,
}))
vi.mock('#src/fans/fantest-entry', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findEntry: mocks.findEntry,
  loadMonthQuiz: mocks.loadMonthQuiz,
}))

// Friday 20 November 2026, noon in the Netherlands.
const now = new Date('2026-11-20T11:00:00Z')
const supporter = { createdAt: new Date('2026-09-01T00:00:00Z'), disabledAt: null, id: 5 }
const blocked = { ...supporter, disabledAt: new Date('2026-11-01T00:00:00Z') }
const match: PredictionMatch = {
  clubSlug: 'fc-twente',
  competition: 'Eredivisie',
  dateText: null,
  home: true,
  id: 9,
  kickoffAt: new Date('2026-11-21T15:45:00Z'),
  matchDate: '2026-11-21',
  opponent: 'FC Twente',
  round: 'Speelronde 14',
  season: '2026/27',
  status: 'scheduled',
}

// Four fans: the third and fourth share the third place.
const ranked = [
  [1, 'Tjalle99', 212, 1],
  [5, 'Pompebled', 198, 2],
  [7, 'Blauwwit', 190, 3],
  [8, 'Sjoerd', 190, 3],
] as const
const predictionRows = ranked.map(([supporterId, screenName, total, place]) => ({
  average: 1,
  count: 1,
  place,
  screenName,
  supporterId,
  total,
}))
const fourRows = ranked.map(([supporterId, screenName, total, place]) => ({
  matches: 1,
  place,
  screenName,
  supporterId,
  total,
}))

beforeEach(() => {
  mocks.readOpenGame.mockImplementation((game: string) => Promise.resolve({ closesAt: match.kickoffAt, game, match }))
  mocks.rankedMatches.mockResolvedValue([{ id: 8 }])
  mocks.matchRanking.mockResolvedValue({
    counted: 4,
    matchCount: 1,
    rows: predictionRows.map((row) => ({ ...row, total: 25 })),
  })
  mocks.predictionRanking.mockResolvedValue({ counted: 4, matchCount: 1, rows: predictionRows })
  mocks.fjouwerSeasons.mockResolvedValue(['2026/27'])
  mocks.fjouwerRanking.mockResolvedValue({ hidden: new Map(), matchCount: 1, rows: fourRows })
  mocks.fjouwerSquad.mockResolvedValue(
    ['Jansen', 'Veerman', 'Dijkstra', 'Hansen'].map((name, index) => ({ id: index + 1, name })),
  )
  mocks.fjouwerState.mockResolvedValue({ four: [], inherited: false, notCounting: [], saved: false })
  mocks.fjouwerNames.mockResolvedValue(
    new Map(['Jansen', 'Veerman', 'Dijkstra', 'Hansen', 'Vertrokken'].map((name, index) => [index + 1, name])),
  )
  mocks.supporterFours.mockResolvedValue([])
  mocks.loadMonthQuiz.mockResolvedValue({ id: 3, month: 11, questions: Array.from({ length: 10 }), year: 2026 })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.resetAllMocks()
})

describe('the card of the Foarsizzing', () => {
  it('asks a supporter who has not predicted for a prediction, with the match and when it closes', async () => {
    const card = await readPrognoseCard(supporter, now)

    expect(card).toMatchObject({
      action: { href: '/fans/foarsizzing', label: 'Voorspel' },
      game: 'prognose',
      lines: [],
      note: 'Kan tot zaterdag 16:45.',
      tag: { text: 'Nog te doen', tone: 'todo' },
      title: 'sc Heerenveen – FC Twente',
    })
  })

  it('shows the points of the last round and the place in the ranking of the season, and no table', async () => {
    const card = await readPrognoseCard(supporter, now)

    expect(card?.lastRound).toEqual({ place: '2e in de stand', points: '+25' })
    expect(card).not.toHaveProperty('ranking')
    expect(mocks.matchRanking).toHaveBeenCalledWith(8)
  })

  it('shows no last round for a supporter without a row in it, or when no match has a ranking yet', async () => {
    expect((await readPrognoseCard({ ...supporter, id: 99 }, now))?.lastRound).toBeUndefined()

    mocks.rankedMatches.mockResolvedValue([])

    expect((await readPrognoseCard(supporter, now))?.lastRound).toBeUndefined()
  })

  it('shows the prediction and the link to change it once there is one', async () => {
    mocks.findPrediction.mockResolvedValue({
      fullTimeAway: '1',
      fullTimeHome: '2',
      halftimeAway: '0',
      halftimeHome: '1',
    })

    const card = await readPrognoseCard(supporter, now)

    expect(card?.lines).toEqual(['Jouw voorspelling: rust 1–0, eind 2–1.'])
    expect(card?.action).toMatchObject({ label: 'Wijzig je voorspelling' })
    expect(card?.tag.tone).toBe('open')
    // The tag says when it closes already.
    expect(card).not.toHaveProperty('note')
  })

  it('gives a blocked account nothing of its own', async () => {
    const card = await readPrognoseCard(blocked, now)

    expect(card?.action.label).toBe('Naar Foarsizzing')
    expect(card?.tag.tone).toBe('open')
    expect(card?.lastRound).toBeUndefined()
    expect(mocks.findPrediction).not.toHaveBeenCalled()
  })

  it('is closed without an open match, and has no match or note', async () => {
    mocks.readOpenGame.mockResolvedValue(undefined)

    const card = await readPrognoseCard(supporter, now)

    expect(card).toMatchObject({
      action: { label: 'Naar Foarsizzing' },
      lines: ['Er is nu geen wedstrijd die je kunt voorspellen.'],
      tag: { text: 'Gesloten', tone: 'closed' },
    })
    expect(card).not.toHaveProperty('title')
    expect(card).not.toHaveProperty('note')
  })
})

describe('the card of Fjouwer', () => {
  it('has a button and a line that asks for a four for a supporter without one', async () => {
    const card = await readFjouwerCard(supporter, now)

    expect(card).toMatchObject({
      action: { href: '/fans/fjouwer', label: 'Kies je vier' },
      lines: ['Kies de vier spelers die voor jou punten halen.'],
      tag: { tone: 'todo' },
    })
  })

  it('names the four, with the points and the place of the last match with points', async () => {
    mocks.fjouwerState.mockResolvedValue({ four: [1, 2, 3, 4], inherited: false, notCounting: [], saved: true })
    mocks.supporterFours.mockResolvedValue([
      { match: { id: 8 }, ready: false },
      { match: { id: 7 }, ready: true, total: 40 },
    ])

    const card = await readFjouwerCard(supporter, now)

    expect(card?.lines).toEqual(['Jouw vier: Jansen, Veerman, Dijkstra, Hansen.'])
    expect(card?.lastRound).toEqual({ place: '2e in de stand', points: '+40' })
    expect(card?.action).toMatchObject({ label: 'Wijzig je vier' })
    expect(card?.tag).toEqual({ text: 'Open tot zaterdag 16:45', tone: 'open' })
  })

  it('writes a negative number of points with a real minus sign, and no plus', async () => {
    mocks.supporterFours.mockResolvedValue([{ match: { id: 7 }, ready: true, total: -3 }])

    expect((await readFjouwerCard(supporter, now))?.lastRound?.points).toBe('−3')
  })

  it('leaves the place out for a supporter who is not in the ranking', async () => {
    mocks.supporterFours.mockResolvedValue([{ match: { id: 7 }, ready: true, total: 4 }])

    expect((await readFjouwerCard({ ...supporter, id: 99 }, now))?.lastRound).toEqual({ points: '+4' })
  })

  it('asks for a new choice when a player of an inherited four does not count', async () => {
    mocks.fjouwerState.mockResolvedValue({ four: [1, 2, 3, 4], inherited: true, notCounting: [2], saved: false })

    const card = await readFjouwerCard(supporter, now)

    expect(card?.lines).toContain('Veerman telt niet mee.')
    expect(card?.action.label).toBe('Kies je vier')
  })

  it('names a player who is in the four twice after a merge once (#2430)', async () => {
    mocks.fjouwerState.mockResolvedValue({ four: [1, 5, 2, 5], inherited: false, notCounting: [], saved: true })

    const card = await readFjouwerCard(supporter, now)

    expect(card?.lines).toEqual(['Jouw vier: Jansen, Vertrokken, Veerman.', 'Vertrokken telt niet mee.'])
  })

  it('names all four and asks for a new choice when a player left the squad', async () => {
    mocks.fjouwerState.mockResolvedValue({ four: [1, 2, 3, 5], inherited: false, notCounting: [], saved: true })

    const card = await readFjouwerCard(supporter, now)

    expect(card?.lines).toEqual(['Jouw vier: Jansen, Veerman, Dijkstra, Vertrokken.', 'Vertrokken telt niet mee.'])
    expect(card?.tag.tone).toBe('todo')
  })

  it('has no button while the squad of the season is not known', async () => {
    mocks.fjouwerSquad.mockResolvedValue([])

    const card = await readFjouwerCard(supporter, now)

    expect(card?.action).toEqual({ href: '/fans/fjouwer', label: 'Naar Fjouwer' })
    expect(card?.tag.tone).toBe('open')
  })

  it('is closed without a match to choose for, and keeps the points of the last round', async () => {
    mocks.readOpenGame.mockResolvedValue(undefined)
    mocks.supporterFours.mockResolvedValue([{ match: { id: 7 }, ready: true, total: 1 }])

    const card = await readFjouwerCard(supporter, now)

    expect(card).toMatchObject({
      action: { label: 'Naar Fjouwer' },
      lastRound: { points: '+1' },
      lines: ['Er is nu geen wedstrijd om je vier voor te kiezen.'],
      tag: { text: 'Gesloten' },
    })
    expect(mocks.fjouwerState).not.toHaveBeenCalled()
  })

  it('gives a blocked account nothing of its own', async () => {
    const card = await readFjouwerCard(blocked, now)

    expect(card?.action.label).toBe('Naar Fjouwer')
    expect(mocks.fjouwerState).not.toHaveBeenCalled()
    expect(mocks.supporterFours).not.toHaveBeenCalled()
  })
})

describe('the card of the Fankwis', () => {
  it('has a button for a supporter who has not taken part, and says what the quiz is', async () => {
    const card = await readFantestCard(supporter, now)

    expect(card).toMatchObject({
      action: { href: '/fans/fankwis', label: 'Doe de Fankwis' },
      lines: ['De Fankwis van november: 10 vragen.'],
      tag: { text: 'Nog te doen', tone: 'todo' },
    })
    expect(card).not.toHaveProperty('lastRound')
  })

  it('shows the score of a supporter who took part, and is "Klaar"', async () => {
    mocks.findEntry.mockResolvedValue({ score: 7 })

    const card = await readFantestCard(supporter, now)

    expect(card?.lines).toEqual(['De Fankwis van november: 10 vragen.', 'Je score deze maand: 7 van 10.'])
    expect(card?.action).toMatchObject({ label: 'Naar Fankwis' })
    expect(card?.tag).toEqual({ text: 'Klaar', tone: 'neutral' })
  })

  it('says that the quizzes of old can be played when none is open', async () => {
    mocks.loadMonthQuiz.mockResolvedValue(undefined)

    const card = await readFantestCard(supporter, now)

    expect(card).toMatchObject({
      action: { href: '/fans/fankwis', label: 'Naar Fankwis' },
      lines: ['Er is nu geen Fankwis. De quizzen van toen kun je naspelen.'],
      tag: { text: 'Gesloten' },
    })
  })

  it('gives a blocked account nothing of its own', async () => {
    const card = await readFantestCard(blocked, now)

    expect(card?.action.label).toBe('Naar Fankwis')
    expect(mocks.findEntry).not.toHaveBeenCalled()
  })
})

describe('a game that can not be read', () => {
  it.each([
    ['Foarsizzing', readPrognoseCard],
    ['Fjouwer', readFjouwerCard],
  ])('leaves out the card of %s and logs', async (game, read) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    mocks.readOpenGame.mockRejectedValue(new Error('Failed query'))

    expect(await read(supporter, now)).toBeUndefined()
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(game))
  })

  it('leaves out the card of the Fankwis and logs', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    mocks.loadMonthQuiz.mockRejectedValue(new Error('Failed query'))

    expect(await readFantestCard(supporter, now)).toBeUndefined()
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('Fankwis'))
  })
})
