// @vitest-environment node
import type { RecordedMatch, ScheduledMatch } from '@fansite/db/match-records'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { loadMatchShareCard, matchShareImage } from './match-share-image'
import { getPreviewMatch, getPublicRecord, getResultGoals, getUnrecordedMatch } from './record-data'

vi.mock('./metadata', () => ({ urlOf: (path: string) => `https://example.test${path}` }))
vi.mock('./record-data', () => ({
  getPreviewMatch: vi.fn(),
  getPublicRecord: vi.fn(),
  getResultGoals: vi.fn(() => Promise.resolve([])),
  getUnrecordedMatch: vi.fn(),
}))

// Made-up matches.
const match = (over: Partial<ScheduledMatch['match']> = {}) =>
  ({
    competition: 'Eredivisie',
    dateText: null,
    extraTime: false,
    goalsAgainst: null,
    goalsFor: null,
    home: false,
    id: 1,
    kickoffAt: new Date('2027-01-09T19:00:00Z'),
    matchDate: '2027-01-09',
    opponent: 'Voorbeeld United',
    penaltiesAgainst: null,
    penaltiesFor: null,
    round: 'Speelronde 18',
    stadium: 'Proefstadion',
    status: 'scheduled',
    ...over,
  }) as ScheduledMatch['match']

const found = (over: Partial<ScheduledMatch['match']> = {}) => ({ clubSlug: 'voorbeeld-united', match: match(over) })

const load = () => loadMatchShareCard('2026-27', '2027-01-09-voorbeeld-united')

afterEach(() => {
  vi.resetAllMocks()
  vi.restoreAllMocks()
})

describe('the card of the match of an address', () => {
  it('has the kick-off and the stadium of a match to come', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(found())

    expect((await load())?.alt).toBe(
      'Voorbeeld United tegen sc Heerenveen. Eredivisie, zaterdag 9 januari 2027, 20:00, Proefstadion. sc.heerenveen.org',
    )
  })

  it('has the whole weekend while the kick-off is unknown', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(
      found({ dateText: '9-10 januari 2027', kickoffAt: null, stadium: null }),
    )

    expect((await load())?.alt).toContain('Eredivisie, weekend 9–10 januari 2027. sc.heerenveen.org')
  })

  it('shows a match that is being played as one to come, without a stand', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue({ clubSlug: 'voorbeeld-united', match: match() } as RecordedMatch)

    expect((await load())?.alt).toContain('Voorbeeld United tegen sc Heerenveen.')
  })

  it('has the result and the scorers of a match without a record', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue(undefined)
    vi.mocked(getUnrecordedMatch).mockResolvedValue(found({ goalsAgainst: 1, goalsFor: 2, status: 'played' }))
    vi.mocked(getResultGoals).mockResolvedValue([
      {
        familyName: 'Proefman',
        familyNamePrefix: null,
        givenName: 'Wouter',
        minute: 8,
        ours: true,
        ownGoal: false,
        penalty: false,
        slug: 'wouter-proefman',
        sourceName: 'Wouter Proefman',
        stoppageMinutes: null,
      },
    ])

    expect((await load())?.alt).toBe(
      "Voorbeeld United 1–2 sc Heerenveen. Eredivisie, zaterdag 9 januari 2027. Doelpunten sc Heerenveen: Proefman 8'. sc.heerenveen.org",
    )
  })

  it('names a scorer of two goals once, and tells namesakes apart', async () => {
    const goal = (sourceName: string, minute: number) => ({
      familyName: null,
      familyNamePrefix: null,
      givenName: null,
      minute,
      ours: false,
      ownGoal: false,
      penalty: false,
      slug: null,
      sourceName,
      stoppageMinutes: null,
    })
    vi.mocked(getUnrecordedMatch).mockResolvedValue(found({ goalsAgainst: 3, goalsFor: 0, status: 'played' }))
    vi.mocked(getResultGoals).mockResolvedValue([
      goal('Piet Proefman', 8),
      goal('Piet Proefman', 20),
      goal('Kees Proefman', 30),
    ])

    expect((await load())?.alt).toContain("Voorbeeld United: P. Proefman 8' en 20', K. Proefman 30'.")
  })

  it('takes the surname of a player of ours from a record', async () => {
    const player = { captain: false, id: 1, name: 'Wouter Proefman', ours: true, shirtNumber: 9, starter: true }
    const scored = {
      appearanceId: 1,
      assistAppearanceId: null,
      id: 1,
      minute: 8,
      name: '',
      ours: true,
      ownGoal: false,
      penalty: false,
      stoppageMinutes: null,
    }
    vi.mocked(getPublicRecord).mockResolvedValue({
      clubSlug: 'voorbeeld-united',
      match: match({ goalsAgainst: 0, goalsFor: 1, status: 'played' }),
      names: new Map([
        [
          1,
          {
            familyName: 'Proefman',
            familyNamePrefix: null,
            givenName: 'Wouter',
            namesakes: [],
            searchTerm: null,
            seasons: [],
            slug: 'wouter-proefman',
          },
        ],
      ]),
      opponentColour: null,
      opponentPersons: new Map(),
      scorerSlugs: new Map(),
      stored: {
        appearances: [player],
        cards: [],
        goals: [scored],
        incidents: [],
        record: { formationOpponent: null, formationOurs: null, opponentComplete: false },
        shootout: [],
        substitutions: [],
      },
    } as unknown as RecordedMatch)

    expect((await load())?.alt).toContain("Doelpunten sc Heerenveen: Proefman 8'.")
  })

  it('names a scorer of two goals once, and tells namesakes apart', async () => {
    const goal = (sourceName: string, minute: number) => ({
      familyName: null,
      familyNamePrefix: null,
      givenName: null,
      minute,
      ours: false,
      ownGoal: false,
      penalty: false,
      slug: null,
      sourceName,
      stoppageMinutes: null,
    })
    vi.mocked(getUnrecordedMatch).mockResolvedValue(found({ goalsAgainst: 3, goalsFor: 0, status: 'played' }))
    vi.mocked(getResultGoals).mockResolvedValue([
      goal('Piet Proefman', 8),
      goal('Piet Proefman', 20),
      goal('Kees Proefman', 30),
    ])

    expect((await load())?.alt).toContain("Voorbeeld United: P. Proefman 8' en 20', K. Proefman 30'.")
  })

  it('takes the surname of a player of ours from a record', async () => {
    const player = { captain: false, id: 1, name: 'Wouter Proefman', ours: true, shirtNumber: 9, starter: true }
    const scored = {
      appearanceId: 1,
      assistAppearanceId: null,
      id: 1,
      minute: 8,
      name: '',
      ours: true,
      ownGoal: false,
      penalty: false,
      stoppageMinutes: null,
    }
    const known = {
      familyName: 'Proefman',
      familyNamePrefix: null,
      givenName: 'Wouter',
      namesakes: [],
      searchTerm: null,
      seasons: [],
      slug: 'wouter-proefman',
    }
    vi.mocked(getPublicRecord).mockResolvedValue({
      clubSlug: 'voorbeeld-united',
      match: match({ goalsAgainst: 0, goalsFor: 1, status: 'played' }),
      names: new Map([[1, known]]),
      opponentColour: null,
      opponentPersons: new Map(),
      scorerSlugs: new Map(),
      stored: {
        appearances: [player],
        cards: [],
        goals: [scored],
        incidents: [],
        record: { formationOpponent: null, formationOurs: null, opponentComplete: false },
        shootout: [],
        substitutions: [],
      },
    } as unknown as RecordedMatch)

    expect((await load())?.alt).toContain("Doelpunten sc Heerenveen: Proefman 8'.")
  })

  it('has the clubs alone when the result is unknown', async () => {
    vi.mocked(getUnrecordedMatch).mockResolvedValue(found({ status: 'result_unknown' }))

    expect((await load())?.alt).toBe(
      'Voorbeeld United tegen sc Heerenveen. Eredivisie, zaterdag 9 januari 2027. sc.heerenveen.org',
    )
  })

  it('has no card for an address without a page, and none when it can not be read', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue(undefined)
    vi.mocked(getUnrecordedMatch).mockResolvedValue(undefined)
    vi.mocked(getPreviewMatch).mockResolvedValue(undefined)

    expect(await load()).toBeUndefined()
    expect(await loadMatchShareCard('geen-seizoen', 'niets')).toBeUndefined()

    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getPublicRecord).mockRejectedValue(new Error('connect ECONNREFUSED'))

    expect(await matchShareImage('2026-27', '2027-01-09-voorbeeld-united')).toBeUndefined()
    expect(log).toHaveBeenCalledOnce()
  })

  it('gives the picture an address with the mark of the card', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(found())
    const image = await matchShareImage('2026-27', '2027-01-09-voorbeeld-united')
    const loaded = await load()

    expect(image).toMatchObject({ alt: loaded?.alt, height: 630, width: 1200 })
    expect(image?.url).toContain(`/deelafbeelding/wedstrijd/2026-27/2027-01-09-voorbeeld-united?v=${loaded?.version}`)
  })
})
