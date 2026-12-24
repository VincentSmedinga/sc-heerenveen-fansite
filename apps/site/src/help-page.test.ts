import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const {
  findStoryMatch,
  getArticle,
  getClubPage,
  getMatchSeasons,
  getPreviewMatch,
  getPublicReport,
  getUnknownResultMatch,
  loadList,
  loadPlayerPage,
} = vi.hoisted(() => ({
  findStoryMatch: vi.fn(),
  getArticle: vi.fn(),
  getClubPage: vi.fn(),
  getMatchSeasons: vi.fn(),
  getPreviewMatch: vi.fn(),
  getPublicReport: vi.fn(),
  getUnknownResultMatch: vi.fn(),
  loadList: vi.fn(),
  loadPlayerPage: vi.fn(),
}))

vi.mock('./app/spelers/player-list-page', () => ({ loadList }))
vi.mock('./articles', () => ({ getArticle }))
vi.mock('./fans/stories', () => ({ findStoryMatch }))
vi.mock('./matches', () => ({ getMatchSeasons }))
vi.mock('./opponents', () => ({ getClubPage, hasClubScorers: (matches: unknown[]) => matches.length > 0 }))
vi.mock('./player-page', () => ({ loadPlayerPage }))
vi.mock('./report-data', () => ({ getPreviewMatch, getPublicReport, getUnknownResultMatch }))

const { findHelpPage } = await import('./help-page')

beforeEach(() => {
  vi.resetAllMocks()
  getMatchSeasons.mockResolvedValue(['2026/27', '2004/05'])
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('findHelpPage', () => {
  it('names a player', async () => {
    loadPlayerPage.mockResolvedValue({ kind: 'found', page: { name: 'Jan de Vries' } })

    await expect(findHelpPage('/spelers/jan-de-vries')).resolves.toEqual({
      name: 'Jan de Vries',
      path: '/spelers/jan-de-vries',
    })
  })

  it('names a match with the home club first and the day', async () => {
    getPublicReport.mockResolvedValue({ match: { home: false, matchDate: '2026-11-01', opponent: 'FC Twente' } })

    await expect(findHelpPage('/wedstrijden/2026-27/2026-11-01-fc-twente')).resolves.toMatchObject({
      name: 'FC Twente – sc Heerenveen, 1 november 2026',
    })
  })

  it('names a match that has no report yet', async () => {
    getPreviewMatch.mockResolvedValue({ match: { home: true, matchDate: '2026-12-27', opponent: 'AZ' } })

    await expect(findHelpPage('/wedstrijden/2026-27/2026-12-27-az')).resolves.toMatchObject({
      name: 'sc Heerenveen – AZ, 27 december 2026',
    })
  })

  it('names a club', async () => {
    getClubPage.mockResolvedValue({ club: { name: 'ADO Den Haag' }, matches: [] })

    await expect(findHelpPage('/tegenstanders/ado-den-haag')).resolves.toMatchObject({ name: 'ADO Den Haag' })
    await expect(findHelpPage('/tegenstanders/ado-den-haag/doelpuntenmakers')).resolves.toBeUndefined()
  })

  it('gives no name to any other page', async () => {
    getArticle.mockResolvedValue({})

    await expect(findHelpPage('/wedstrijden/2004-05')).resolves.toEqual({ path: '/wedstrijden/2004-05' })
    await expect(findHelpPage('/redactie/een-artikel')).resolves.toEqual({ path: '/redactie/een-artikel' })
    await expect(findHelpPage('/over-ons')).resolves.toEqual({ path: '/over-ons' })
  })

  it.each([
    '/spelers/niemand',
    '/spelers/niemand/assists',
    '/wedstrijden/1980-81',
    '/wedstrijden/2026-27/2026-11-01-niemand',
    '/wedstrijden/2026-27/2026-11-01-niemand/tribune',
    '/tegenstanders/niemand',
    '/redactie/niemand',
    '/beheer',
    'https://example.org',
  ])('has no page for %s, which is not there', async (path) => {
    loadPlayerPage.mockResolvedValue({ kind: 'unknown' })
    loadList.mockResolvedValue({ kind: 'unknown' })

    await expect(findHelpPage(path)).resolves.toBeUndefined()
  })

  it('has the address alone when the name cannot be read, and logs nothing of it', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    loadPlayerPage.mockResolvedValue({ kind: 'error', reason: 'down' })
    getClubPage.mockRejectedValue(new Error('down'))

    await expect(findHelpPage('/spelers/jan-de-vries')).resolves.toEqual({ path: '/spelers/jan-de-vries' })
    await expect(findHelpPage('/tegenstanders/testclub')).resolves.toEqual({ path: '/tegenstanders/testclub' })
    expect(log.mock.calls.flat().join(' ')).not.toContain('testclub')
  })
})
