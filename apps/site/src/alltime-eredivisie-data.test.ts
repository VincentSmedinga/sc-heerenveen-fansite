import { listAllWikipediaPages, listClubSpellings, listStandingsFigures } from '@fansite/db/queries'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getAllTimeEredivisie } from './alltime-eredivisie-data'

vi.mock('@fansite/db/queries', () => ({
  listAllWikipediaPages: vi.fn(),
  listClubSpellings: vi.fn(),
  listStandingsFigures: vi.fn(),
}))
vi.mock('./database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('./season-names', () => ({ readNameBook: () => Promise.resolve({ nameOn: (name: string) => name }) }))

const row = (season: string, competition: 'Eerste divisie' | 'Eredivisie' = 'Eredivisie') => ({
  club: 'sc Heerenveen',
  competition,
  drawn: 9,
  goalsAgainst: 40,
  goalsFor: 60,
  lost: 9,
  played: 34,
  points: 57,
  pointsDeducted: 0,
  season,
  won: 16,
})

const page = (season: string, kind: 'programme' | 'standings', title: string) => ({
  kind,
  language: 'nl',
  readAt: new Date('2026-12-01T10:00:00Z'),
  season,
  title,
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-13T12:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('getAllTimeEredivisie', () => {
  it('credits the pages of the standings of the counted seasons, and no other page', async () => {
    vi.mocked(listStandingsFigures).mockResolvedValue([
      row('1999/00', 'Eerste divisie'),
      row('2025/26'),
      row('2026/27'),
    ])
    vi.mocked(listClubSpellings).mockResolvedValue([])
    vi.mocked(listAllWikipediaPages).mockResolvedValue([
      page('2026/27', 'standings', 'The season going on'),
      page('2025/26', 'standings', 'The standings that count'),
      page('2025/26', 'programme', 'The programme of that season'),
      page('1999/00', 'standings', 'The Eerste divisie'),
    ])

    const { pages, seasons } = await getAllTimeEredivisie()

    expect(seasons).toEqual(['2025/26'])
    expect(pages.map(({ title }) => title)).toEqual(['The standings that count'])
  })
})
