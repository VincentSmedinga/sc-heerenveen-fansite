import { listRecordedMatches, listScheduledMatches, listUnrecordedMatches } from '@fansite/db/match-records'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchSeasons } from './matches'
import {
  getAllRecordAddresses,
  getLiveRecords,
  getMatchPages,
  getPreviewAddresses,
  getPreviewMatch,
  getPreviewMatches,
  getPublicRecord,
  getPublicRecords,
  getRecordAddresses,
  isCompleteRecord,
  parseRecordSlug,
  recordAddress,
} from './record-data'
import { recordedMatch } from './test-records'

vi.mock('@fansite/db/match-records', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  listRecordedMatches: vi.fn(),
  listScheduledMatches: vi.fn(),
  listUnrecordedMatches: vi.fn(() => Promise.resolve([])),
}))
vi.mock('./database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('./matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMatchSeasons: vi.fn(),
}))

// The afternoon of Friday 30 October 2026 in the Netherlands.
const now = new Date('2026-10-30T13:40:00Z')

// The records are kept for a while, so every test begins two hours later than the one before it
// and the cache of the one before is over.
let tests = 0

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(now.getTime() + ++tests * 2 * 60 * 60 * 1000))
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2025/26', '2026/27'])
  vi.mocked(listUnrecordedMatches).mockReset()
  vi.mocked(listUnrecordedMatches).mockResolvedValue([])
  vi.mocked(listScheduledMatches).mockReset()
  vi.mocked(listScheduledMatches).mockResolvedValue([])
  vi.mocked(listRecordedMatches).mockReset()
  vi.mocked(listRecordedMatches).mockImplementation((_db, season) =>
    Promise.resolve(season === '2026/27' ? [recordedMatch()] : []),
  )
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the address of a match', () => {
  it('has the season, the day and the slug of the opponent, also in the current season', () => {
    expect(recordAddress('2026/27', '2026-10-24', 'testdorp-fc')).toBe('/wedstrijden/2026-27/2026-10-24-testdorp-fc')
  })

  it('reads the day and the club back from the last part of the address', () => {
    expect(parseRecordSlug('2026-10-24-testdorp-fc')).toEqual({ clubSlug: 'testdorp-fc', matchDate: '2026-10-24' })
    expect(parseRecordSlug('2026-11-01-fc-twente')).toEqual({ clubSlug: 'fc-twente', matchDate: '2026-11-01' })
  })

  it.each([
    '',
    'testdorp-fc',
    '2026-10-24',
    '2026-10-24-',
    '2026-02-30-testdorp-fc',
    '2026-13-01-testdorp-fc',
    '2026-10-24-Testdorp-FC',
    '2026-10-24-testdorp--fc',
    '2026-10-24-testdorp fc',
    '26-10-24-testdorp-fc',
  ])('does not read %j as an address of a match', (slug) => {
    expect(parseRecordSlug(slug)).toBeUndefined()
  })
})

describe('isCompleteRecord', () => {
  it('is true for a record that is klaar and follows the rules', () => {
    expect(isCompleteRecord(recordedMatch())).toBe(true)
  })

  it('is false for a record that is bezig', () => {
    const recorded = recordedMatch()

    recorded.stored.record.status = 'bezig'

    expect(isCompleteRecord(recorded)).toBe(false)
  })

  it('is false for a record that does not follow the rules any more, such as goals that no longer add up', () => {
    const recorded = recordedMatch()

    recorded.match.goalsFor = 3

    expect(isCompleteRecord(recorded)).toBe(false)
  })
})

describe('getPublicRecord', () => {
  it('finds the match of an address in a season that has matches', async () => {
    const found = await getPublicRecord('2026/27', '2026-10-24-testdorp-fc')

    expect(found?.match.id).toBe(7)
  })

  it('finds nothing for another day, another club, another season or a season without matches', async () => {
    expect(await getPublicRecord('2026/27', '2026-10-25-testdorp-fc')).toBeUndefined()
    expect(await getPublicRecord('2026/27', '2026-10-24-andere-club')).toBeUndefined()
    expect(await getPublicRecord('2025/26', '2026-10-24-testdorp-fc')).toBeUndefined()
    expect(await getPublicRecord('2099/00', '2026-10-24-testdorp-fc')).toBeUndefined()
  })

  it('finds the page of a record that is bezig or no longer follows the rules, and no page for a match without a record', async () => {
    const bezig = recordedMatch()
    const broken = { ...recordedMatch(), clubSlug: 'andere-club' }

    bezig.stored.record.status = 'bezig'
    broken.match.goalsAgainst = 5
    vi.mocked(listRecordedMatches).mockResolvedValue([bezig, broken])

    expect((await getPublicRecord('2026/27', '2026-10-24-testdorp-fc'))?.stored.record.status).toBe('bezig')
    expect(await getPublicRecord('2026/27', '2026-10-24-andere-club')).toBeDefined()
    expect(await getPublicRecord('2026/27', '2026-10-24-zonder-gegevens')).toBeUndefined()
  })

  it('lists no page of a record that is not complete in the sitemap, since search engines do not index it', async () => {
    const bezig = recordedMatch()
    const broken = { ...recordedMatch(), clubSlug: 'andere-club' }

    bezig.stored.record.status = 'bezig'
    broken.match.goalsAgainst = 5
    vi.mocked(listRecordedMatches).mockResolvedValue([bezig, broken])

    expect(await getAllRecordAddresses()).toEqual([])
  })

  it('does not ask the database for something that is not an address of a match', async () => {
    expect(await getPublicRecord('2026/27', 'onzin')).toBeUndefined()
    expect(listRecordedMatches).not.toHaveBeenCalled()
  })
})

describe('the addresses of the pages', () => {
  it('gives the address of a match by its competition and round, for the links in the results', async () => {
    expect(await getRecordAddresses('2026/27')).toEqual(
      new Map([['Eredivisie|Speelronde 1', '/wedstrijden/2026-27/2026-10-24-testdorp-fc']]),
    )
  })

  it('links to the page of a record that is bezig too, by the same address', async () => {
    const bezig = recordedMatch()

    bezig.stored.record.status = 'bezig'
    vi.mocked(listRecordedMatches).mockResolvedValue([bezig])

    expect(await getRecordAddresses('2026/27')).toEqual(
      new Map([['Eredivisie|Speelronde 1', '/wedstrijden/2026-27/2026-10-24-testdorp-fc']]),
    )
  })

  it('links a match without a result to its page too, and leaves it out of the sitemap (#1622)', async () => {
    vi.mocked(listUnrecordedMatches).mockResolvedValueOnce([
      {
        clubSlug: 'testdorp-fc',
        match: { ...recordedMatch().match, round: 'Speelronde 2', status: 'result_unknown' },
      },
    ])

    expect((await getRecordAddresses('2026/27')).get('Eredivisie|Speelronde 2')).toBe(
      '/wedstrijden/2026-27/2026-10-24-testdorp-fc',
    )
    expect(await getAllRecordAddresses()).toEqual(['/wedstrijden/2026-27/2026-10-24-testdorp-fc'])
  })

  it('marks a played match without a record, and lists it for the sitemap, but not one without a result', async () => {
    const played = { ...recordedMatch().match, matchDate: '2026-09-12', round: 'Speelronde 3' }
    const unknown = { ...played, matchDate: '2026-09-19', round: 'Speelronde 4', status: 'result_unknown' as const }

    vi.mocked(listUnrecordedMatches).mockImplementation((_db, season) =>
      Promise.resolve(
        season === '2026/27'
          ? [
              { clubSlug: 'testdorp-fc', match: played },
              { clubSlug: 'testdorp-fc', match: unknown },
            ]
          : [],
      ),
    )

    const addresses = await getRecordAddresses('2026/27')

    expect(addresses.get('Eredivisie|Speelronde 3')).toBe('/wedstrijden/2026-27/2026-09-12-testdorp-fc')
    expect(await getAllRecordAddresses()).toEqual([
      '/wedstrijden/2026-27/2026-10-24-testdorp-fc',
      '/wedstrijden/2026-27/2026-09-12-testdorp-fc',
    ])
    expect(
      (await getMatchPages([{ competition: 'Eredivisie', round: 'Speelronde 3', season: '2026/27' }])).get(
        '2026/27|Eredivisie|Speelronde 3',
      ),
    ).toMatchObject({ href: '/wedstrijden/2026-27/2026-09-12-testdorp-fc' })
  })

  it('gives all the addresses of all the seasons, for the sitemap', async () => {
    expect(await getAllRecordAddresses()).toEqual(['/wedstrijden/2026-27/2026-10-24-testdorp-fc'])
  })
})

describe('the pages of the matches of a list over seasons', () => {
  const match = { competition: 'Eredivisie', round: 'Speelronde 1' }

  it('leaves out the links of a season that can not be read, logs it and keeps the others', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(listScheduledMatches).mockResolvedValue([])
    vi.mocked(listRecordedMatches).mockImplementation((_db, season) =>
      season === '2025/26' ? Promise.reject(new Error('no database')) : Promise.resolve([recordedMatch()]),
    )

    const pages = await getMatchPages([
      { ...match, season: '2025/26' },
      { ...match, season: '2026/27' },
    ])

    expect([...pages.keys()]).toEqual(['2026/27|Eredivisie|Speelronde 1'])
    expect(error).toHaveBeenCalledWith(expect.stringContaining('2025/26: no database'))
    error.mockRestore()
  })
})

describe('the matches that are live', () => {
  /** A match that is still being played from `kickoffAt`, with a record that is bezig. */
  function scheduled(kickoffAt: Date | null, matchDate = '2026-10-30') {
    const recorded = recordedMatch()

    recorded.match.goalsAgainst = null
    recorded.match.goalsFor = null
    recorded.match.kickoffAt = kickoffAt
    recorded.match.matchDate = matchDate
    recorded.match.status = 'scheduled'
    recorded.stored.record.status = 'bezig'

    return recorded
  }

  it('has the match from its kick-off, by competition and round, as the addresses have them', async () => {
    vi.mocked(listRecordedMatches).mockResolvedValue([scheduled(new Date('2026-10-30T12:00:00Z'))])

    expect(await getLiveRecords('2026/27', new Date('2026-10-30T13:40:00Z'))).toEqual(
      new Set(['Eredivisie|Speelronde 1']),
    )
    expect(await getLiveRecords('2026/27', new Date('2026-10-30T11:59:00Z'))).toEqual(new Set())
  })

  it('has a match without a kick-off on its day in Dutch time', async () => {
    vi.mocked(listRecordedMatches).mockResolvedValue([scheduled(null)])

    expect(await getLiveRecords('2026/27', new Date('2026-10-30T13:40:00Z'))).toEqual(
      new Set(['Eredivisie|Speelronde 1']),
    )
    expect(await getLiveRecords('2026/27', new Date('2026-10-29T21:00:00Z'))).toEqual(new Set())
  })

  it('never has a match that was played', async () => {
    expect(await getLiveRecords('2026/27', new Date('2026-10-30T13:40:00Z'))).toEqual(new Set())
  })

  it('is on the page and in the addresses, but not in the sitemap', async () => {
    const live = scheduled(new Date('2026-10-30T12:00:00Z'), '2026-10-24')

    vi.mocked(listRecordedMatches).mockResolvedValue([live])

    expect((await getRecordAddresses('2026/27')).size).toBe(1)
    expect(await getPublicRecord('2026/27', '2026-10-24-testdorp-fc')).toBeDefined()
    expect(isCompleteRecord(live)).toBe(false)
    expect(await getAllRecordAddresses()).toEqual([])
  })
})

describe('how long the records are kept', () => {
  /** A match of today that is live from its kick-off, or one that was played. */
  function match(live: boolean) {
    const recorded = recordedMatch()

    recorded.match.status = live ? 'scheduled' : 'played'
    recorded.match.kickoffAt = new Date(Date.now() - 30 * 60 * 1000)
    recorded.match.matchDate = new Date(Date.now()).toISOString().slice(0, 10)

    return recorded
  }

  it('keeps a season with a live match for 15 seconds, and a goal shows within 20', async () => {
    vi.mocked(listRecordedMatches).mockResolvedValue([match(true)])
    await getPublicRecords('2026/27')
    // The first read fills both caches: the one of five minutes and the one of 15 seconds.
    expect(listRecordedMatches).toHaveBeenCalledTimes(2)

    vi.setSystemTime(Date.now() + 10 * 1000)
    await getPublicRecords('2026/27')
    expect(listRecordedMatches).toHaveBeenCalledTimes(2)

    vi.setSystemTime(Date.now() + 10 * 1000)
    await getPublicRecords('2026/27')
    expect(listRecordedMatches).toHaveBeenCalledTimes(3)
  })

  it('keeps a season without a live match for five minutes', async () => {
    vi.mocked(listRecordedMatches).mockResolvedValue([match(false)])

    for (const seconds of [0, 60, 120, 240]) {
      vi.setSystemTime(now.getTime() + tests * 2 * 60 * 60 * 1000 + seconds * 1000)
      await getPublicRecords('2026/27')
    }

    expect(listRecordedMatches).toHaveBeenCalledTimes(1)
  })
})

describe('the Voorbeschouwing of a match until there is result data', () => {
  /** A match that is still scheduled, kicking off in `hours` hours, with its club slug. */
  const scheduled = (hours: null | number, values: { round?: string } = {}) => {
    const { match } = { match: recordedMatch().match }
    const kickoffAt = hours === null ? null : new Date(Date.now() + hours * 60 * 60 * 1000)
    const matchDate = (kickoffAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000)).toISOString().slice(0, 10)

    return {
      clubSlug: 'testdorp-fc',
      match: {
        ...match,
        goalsAgainst: null,
        goalsFor: null,
        kickoffAt,
        matchDate,
        status: 'scheduled' as const,
        ...values,
      },
    }
  }

  beforeEach(() => {
    vi.mocked(listScheduledMatches).mockReset()
  })

  it('keeps the page of a match after its kick-off, until there is result data', async () => {
    const begun = scheduled(-1, { round: 'Speelronde 1' })
    const coming = scheduled(30, { round: 'Speelronde 2' })

    vi.mocked(listScheduledMatches).mockResolvedValue([begun, coming])

    expect((await getPreviewMatches('2026/27')).map(({ match }) => match.round)).toEqual([
      'Speelronde 1',
      'Speelronde 2',
    ])
  })

  it('has the page, its address and the link of Programma for a match that kicked off hours ago', async () => {
    const begun = scheduled(-5, { round: 'Speelronde 3' })
    const slug = recordAddress('2026/27', begun.match.matchDate, 'testdorp-fc').split('/').pop()!

    vi.mocked(listScheduledMatches).mockResolvedValue([begun])

    expect((await getPreviewMatch('2026/27', slug))?.match.id).toBe(begun.match.id)
    expect((await getPreviewAddresses('2026/27')).get(`${begun.match.competition}|Speelronde 3`)).toBe(
      recordAddress('2026/27', begun.match.matchDate, 'testdorp-fc'),
    )
  })

  it('has a match without a kick-off and a day in the past', async () => {
    const withoutKickoff = scheduled(null)
    const pastDay = { ...withoutKickoff, match: { ...withoutKickoff.match, matchDate: '2026-01-01' } }

    vi.mocked(listScheduledMatches).mockResolvedValue([pastDay])

    expect(await getPreviewMatches('2026/27')).toHaveLength(1)
  })

  it('finds the match of an address, and nothing for another day, club or season, or a bad address', async () => {
    const coming = scheduled(30)

    vi.mocked(listScheduledMatches).mockResolvedValue([coming])

    const slug = recordAddress('2026/27', coming.match.matchDate, 'testdorp-fc').split('/').pop()!

    expect((await getPreviewMatch('2026/27', slug))?.match.id).toBe(coming.match.id)
    expect(await getPreviewMatch('2026/27', `${coming.match.matchDate}-ander-fc`)).toBeUndefined()
    expect(await getPreviewMatch('2026/27', '1999-01-01-testdorp-fc')).toBeUndefined()
    expect(await getPreviewMatch('2024/25', slug)).toBeUndefined()
    expect(await getPreviewMatch('2026/27', 'onzin')).toBeUndefined()
  })

  it('gives the address of a match by its competition and round, like the addresses of records', async () => {
    const coming = scheduled(30, { round: 'Speelronde 13' })

    vi.mocked(listScheduledMatches).mockResolvedValue([coming])

    expect(await getPreviewAddresses('2026/27')).toEqual(
      new Map([['Eredivisie|Speelronde 13', recordAddress('2026/27', coming.match.matchDate, 'testdorp-fc')]]),
    )
  })

  it('gives a line over seasons the page of a match, by season, competition and round', async () => {
    const coming = scheduled(30, { round: 'Speelronde 13' })
    const recorded = recordedMatch()

    vi.mocked(listScheduledMatches).mockImplementation((_db, season) =>
      Promise.resolve(season === '2026/27' ? [coming] : []),
    )

    const pages = await getMatchPages([
      { competition: 'Eredivisie', round: 'Speelronde 13', season: '2026/27' },
      { competition: recorded.match.competition, round: recorded.match.round, season: '2026/27' },
      { competition: 'Eredivisie', round: 'Speelronde 13', season: '2025/26' },
    ])

    expect(pages.get('2026/27|Eredivisie|Speelronde 13')).toEqual({
      href: recordAddress('2026/27', coming.match.matchDate, 'testdorp-fc'),
      live: false,
      preview: true,
    })
    expect(pages.get(`2026/27|${recorded.match.competition}|${recorded.match.round}`)).toMatchObject({
      preview: false,
    })
    expect(pages.has('2025/26|Eredivisie|Speelronde 13')).toBe(false)
  })

  it('is not in the sitemap, before or after the kick-off', async () => {
    vi.mocked(listScheduledMatches).mockResolvedValue([scheduled(30)])

    expect(await getAllRecordAddresses()).not.toContain(expect.stringContaining('/wedstrijden/'))
  })
})
