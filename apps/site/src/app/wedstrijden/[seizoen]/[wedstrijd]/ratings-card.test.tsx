import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  fansMatchRatings,
  loadRunningRatings,
  type MatchRatings,
  oldMatchRatings,
  type RatedPlayer,
} from '#src/fans/match-ratings'
import { findRatingWindow, type RatingMatch, type RatingWindow } from '#src/fans/rating'
import { getMatchNeighbours } from '#src/match-neighbours'
import { getLeagueResults, getMatchData } from '#src/matches'
import { getClubNews, getClubPage, getSquadPersonIds, getStadiumPlace } from '#src/opponents'
import { getPreviewMatch, getPublicReport } from '#src/report-data'
import { matchData } from '#src/test-matches'
import { reportedMatch } from '#src/test-reports'
import { withoutIcons } from '#src/without-icons'

import MatchPage from './page'

// The card Uitblinker on the page of an old match (issue 1467) and of a new one (issue 1472).

vi.mock('#src/match-recap-read', () => ({ readMatchRecap: vi.fn() }))
vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/match-ratings', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fansMatchRatings: vi.fn(),
  loadRunningRatings: vi.fn(),
  oldMatchRatings: vi.fn(),
}))
vi.mock('#src/fans/rating', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findRatingWindow: vi.fn(),
}))
vi.mock('#src/fans/prediction-crowd', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  matchCrowd: vi.fn(() => Promise.resolve(undefined)),
  oldMatchCrowd: vi.fn(() => Promise.resolve({ count: 40 })),
}))
vi.mock('#src/match-neighbours', () => ({ getMatchNeighbours: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLeagueResults: vi.fn(),
  getMatchData: vi.fn(),
}))
vi.mock('#src/old-acquaintances', () => ({ getOldAcquaintances: vi.fn() }))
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
  getUnreportedMatch: vi.fn(() => Promise.resolve(undefined)),
}))

let clock = 0

const markup = async () =>
  renderToStaticMarkup(
    await MatchPage({ params: Promise.resolve({ seizoen: '2026-27', wedstrijd: '2026-10-24-testdorp-fc' }) }),
  )

const render = async () => withoutIcons(await markup())

const plain = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const headings = (html: string) => html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)?.map((heading) => plain(heading)) ?? []

const player = (id: number, name: string, average: number, count: number): RatedPlayer => ({
  appearanceId: id,
  average,
  count,
  name,
  playerId: id,
})

const ratings = (overrides: Partial<MatchRatings> = {}): MatchRatings => {
  const brandsma = player(1, 'Tjerk Brandsma', 7.8, 31)
  const others = [player(2, 'Speler 2', 6.4, 29), player(3, 'Speler 3', 8.9, 3)]

  return { players: [brandsma, ...others], supporters: 31, winner: brandsma, ...overrides }
}

beforeEach(() => {
  // The page reads the window and the count of a match at most once a minute: each test has a
  // minute of its own.
  vi.useFakeTimers({ now: Date.now() + (clock += 120_000), toFake: ['Date'] })
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchNeighbours).mockResolvedValue({ next: undefined, previous: undefined })
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(getLeagueResults).mockResolvedValue([])
  vi.mocked(getClubPage).mockResolvedValue({ matches: [] } as never)
  vi.mocked(getClubNews).mockResolvedValue([])
  vi.mocked(getSquadPersonIds).mockResolvedValue([])
  vi.mocked(getStadiumPlace).mockResolvedValue('Testdorp')
  vi.mocked(getPreviewMatch).mockResolvedValue(undefined)
  vi.mocked(getPublicReport).mockImplementation((season, slug) => {
    const reported = reportedMatch()

    return Promise.resolve(
      season === '2026/27' && slug === '2026-10-24-testdorp-fc'
        ? { ...reported, match: { ...reported.match, dataSource: 'oude-fansite' as const } }
        : undefined,
    )
  })
  vi.mocked(oldMatchRatings).mockReset()
  vi.mocked(oldMatchRatings).mockResolvedValue(ratings())
  vi.mocked(fansMatchRatings).mockReset()
  vi.mocked(fansMatchRatings).mockResolvedValue(undefined)
  vi.mocked(loadRunningRatings).mockReset()
  vi.mocked(loadRunningRatings).mockResolvedValue([])
  vi.mocked(findRatingWindow).mockReset()
  vi.mocked(findRatingWindow).mockResolvedValue({ state: 'none' })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

const coachTable = (html: string) =>
  html.match(/<table[\s\S]*?<\/table>/g)?.find((found) => found.includes('Robin Veldman')) ?? ''

describe('the head coach in the card Útblinker (issue 1479)', () => {
  const withCoach = (count: number) => ratings({ coach: { average: 6.4, count, name: 'Robin Veldman' } })

  it('is the last row of an old match, as the total row, with the same columns and no mark', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(withCoach(27))

    const html = await render()
    const table = coachTable(html)
    const row = table.slice(table.indexOf('Robin Veldman'))

    expect(table).toContain('Robin Veldman (trainer)')
    expect(table.indexOf('Speler 3')).toBeLessThan(table.indexOf('Robin Veldman'))
    expect(table.lastIndexOf('<tr')).toBe(table.lastIndexOf('<tr', table.indexOf('Robin Veldman')))
    expect(table).toContain('hf-data-table-total')
    expect(plain(row)).toContain('6,4')
    expect(plain(row)).toContain('27')
    expect(table.match(/>Uitblinker</g)).toHaveLength(1)
    expect(html.match(/hf-winner-average/g)).toHaveLength(1)
    expect(plain(html)).toContain('Cijfers van bezoekers van de Fansite, 2001 tot 2007.')
  })

  it('has the mark and "Uitblinker" at his row when he wins, and no player has either (#2682)', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue({
      ...withCoach(27),
      winner: { average: 9.4, count: 27, name: 'Robin Veldman (trainer)', trainer: true },
    })

    const html = await render()
    const table = coachTable(html)

    expect(plain(html)).toContain('Robin Veldman (trainer)')
    expect(html).toMatch(/hf-winner-name">Robin Veldman \(trainer\)</)
    expect(table).toContain('hf-data-table-total')
    expect(table.match(/>Uitblinker</g)).toHaveLength(1)
    expect(table.indexOf('>Uitblinker<')).toBeGreaterThan(table.indexOf('Robin Veldman'))
    // The mark stands before the word, in the row of the trainer (issue 2913).
    const marked = coachTable(await markup())
    expect(marked).toMatch(/Robin Veldman \(trainer\)[\s\S]*hf-winner-mark-small[\s\S]*?<\/svg>Uitblinker</)
    expect(marked.match(/hf-winner-mark-small/g)).toHaveLength(1)
  })

  it('has the same threshold as the players: under five ratings it says "nog te weinig cijfers"', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(withCoach(4))

    const row = coachTable(await render())

    expect(plain(row.slice(row.indexOf('Robin Veldman')))).toContain('nog te weinig cijfers')
    expect(row.slice(row.indexOf('Robin Veldman'))).not.toContain('6,4')
  })

  it('has no row for a match without ratings for the coach', async () => {
    expect(coachTable(await render())).toBe('')
    expect(plain(await render())).not.toContain('(trainer)')
  })

  it('is in the table of a new match whose window closed', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())
    vi.mocked(fansMatchRatings).mockResolvedValue(withCoach(31))

    expect(plain(coachTable(await render()))).toContain('Robin Veldman (trainer) 6,4 31')
  })

  it('stays out of the table of a new match with fewer than five supporters, which has only the number', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())
    vi.mocked(fansMatchRatings).mockResolvedValue({
      coach: { average: 9, count: 3, name: 'Robin Veldman' },
      players: [player(3, 'Speler 3', 8.9, 3)],
      supporters: 3,
    })

    expect(plain(await render())).not.toContain('Robin Veldman')
  })
})

describe('the card Útblinker on the page of an old match', () => {
  it('shows the mark with the average, the name and the count, and the source line', async () => {
    const html = await render()
    const text = plain(html)

    expect(headings(html)).toContain('Útblinker')
    expect(text).toContain('Van de fans')
    expect(text).toContain('Uitblinker van de wedstrijd')
    expect(text).toContain('Gemiddelde van 31 cijfers')
    expect(html).toMatch(/hf-winner-average">7,8</)
    expect(text).toContain('Cijfers van bezoekers van de Fansite, 2001 tot 2007.')
  })

  it('has a real table with a caption, header cells and the columns Speler, Gem and Cijfers', async () => {
    const html = await render()
    const table = html.match(/<table[\s\S]*?<\/table>/g)?.find((found) => found.includes('Gem')) ?? ''

    expect(table).toContain('<caption')
    expect(table).toContain('Cijfers van de fans per speler')
    expect(table).toMatch(/<th[^>]*scope="col"/)
    expect(plain(table)).toContain('Speler')
    expect(plain(table)).toContain('Cijfers')
    expect(table.indexOf('Tjerk')).toBeLessThan(table.indexOf('Speler 2'))
  })

  it('marks the Útblinker in words in his row, and only his', async () => {
    const html = await render()
    const table = html.match(/<table[\s\S]*?<\/table>/g)?.find((found) => found.includes('Brandsma')) ?? ''

    expect(table.match(/>Uitblinker</g)).toHaveLength(1)
    expect(table.indexOf('>Uitblinker<')).toBeLessThan(table.indexOf('Speler 2'))
    // The mark stands before the word, at the Uitblinker only (issue 2913).
    const marked = (await markup()).match(/<table[\s\S]*?<\/table>/)?.[0] ?? ''
    expect(marked).toMatch(/hf-winner-mark-small[\s\S]*?<\/svg>Uitblinker</)
    expect(marked.match(/hf-winner-mark-small/g)).toHaveLength(1)
  })

  it('says "nog te weinig cijfers" for a player under five ratings, without an average', async () => {
    const table = (await render()).match(/<table[\s\S]*?<\/table>/g)?.find((found) => found.includes('Speler 3')) ?? ''
    const row = table.slice(table.indexOf('Speler 3'))

    expect(plain(row)).toContain('nog te weinig cijfers')
    expect(plain(row)).not.toContain('8,9')
  })

  it('has no mark when nobody has five ratings, only the table', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue({ players: [player(3, 'Speler 3', 8.9, 3)], supporters: 3 })

    const html = await render()

    expect(html).not.toContain('hf-winner')
    expect(headings(html)).toContain('Útblinker')
    expect(plain(html)).toContain('nog te weinig cijfers')
  })

  it('has no card for a match without ratings', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(undefined)

    expect(headings(await render())).not.toContain('Útblinker')
  })

  it('leaves the card out and keeps the page when the reading fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(oldMatchRatings).mockRejectedValue(new Error('database down'))

    const html = await render()

    expect(headings(html)).not.toContain('Útblinker')
    expect(headings(html)).toContain('Opstelling')
  })

  it('stands before the card Foarsizzing, above the line-ups', async () => {
    const found = headings(await render())

    expect(found.indexOf('Útblinker')).toBeGreaterThanOrEqual(0)
    expect(found.indexOf('Foarsizzing')).toBeLessThan(found.indexOf('Opstelling'))
    expect(found.indexOf('Útblinker')).toBeLessThan(found.indexOf('Foarsizzing'))
    expect(found.filter((heading) => heading === 'Útblinker')).toHaveLength(1)
  })

  it('is not on the page of a match of today, which has no old ratings', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())

    expect(headings(await render())).not.toContain('Útblinker')
    expect(oldMatchRatings).not.toHaveBeenCalled()
  })
})

const newMatchOf = (id: number): RatingMatch => ({
  clubSlug: 'testdorp-fc',
  competition: 'Eredivisie',
  dateText: null,
  extraTime: false,
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  id,
  kickoffAt: new Date('2026-10-24T18:45:00Z'),
  matchDate: '2026-10-24',
  opponent: 'Testdorp FC',
  round: 'Speelronde 1',
  season: '2026/27',
  status: 'played',
})

const openWindow = (matchId: number): RatingWindow => ({
  closesAt: new Date('2026-11-26T19:00:00Z'),
  coach: null,
  match: newMatchOf(matchId),
  players: [],
  startsAt: new Date('2026-10-24T18:45:00Z'),
  state: 'open',
})

describe('the card Útblinker on the page of a new match', () => {
  beforeEach(() => {
    vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())
  })

  const matchId = reportedMatch().match.id

  it('shows, once the window closed, the mark, the table and the number of supporters, without a source line', async () => {
    vi.mocked(fansMatchRatings).mockResolvedValue(ratings())

    const html = await render()
    const text = plain(html)

    expect(headings(html)).toContain('Útblinker')
    expect(text).toContain('Van de fans')
    expect(text).toContain('Uitblinker van de wedstrijd')
    expect(html).toMatch(/hf-winner-average">7,8</)
    expect(html).toContain('Cijfers van de fans per speler')
    expect(text).toContain('Gem gemiddeld cijfer')
    expect(text).toContain('31 fans gaven cijfers.')
    expect(text).not.toContain('Cijfers van bezoekers van de Fansite')
    expect(oldMatchRatings).not.toHaveBeenCalled()
  })

  it('has the short form: the compact mark and the table behind "Alle cijfers" (issue 2891)', async () => {
    vi.mocked(fansMatchRatings).mockResolvedValue(ratings())

    const html = await render()
    const fold = html.match(/<details class="hf-disclosure"[\s\S]*?<\/details>/)?.[0] ?? ''

    expect(html).toContain('hf-winner-compact')
    expect(plain(fold)).toContain('Alle cijfers van de fans per speler')
    expect(fold).toContain('<table')
    expect(html.match(/<table/g)).toHaveLength(fold.match(/<table/g)?.length ?? 0)
  })

  it('says "nog te weinig cijfers" for a player with fewer than five ratings', async () => {
    vi.mocked(fansMatchRatings).mockResolvedValue(ratings())

    const table = (await render()).match(/<table[\s\S]*?<\/table>/g)?.find((found) => found.includes('Speler 3')) ?? ''

    expect(plain(table.slice(table.indexOf('Speler 3')))).toContain('nog te weinig cijfers')
  })

  it('has only the number when fewer than five supporters rated', async () => {
    vi.mocked(fansMatchRatings).mockResolvedValue({ players: [player(3, 'Speler 3', 8.9, 3)], supporters: 3 })

    const html = await render()

    expect(plain(html)).toContain('3 fans gaven cijfers.')
    expect(html).not.toContain('hf-winner')
    expect(html).not.toContain('Cijfers van de fans per speler')
  })

  it('shows the count, the moment of the result and the way in while the window is open, and no averages', async () => {
    vi.mocked(findRatingWindow).mockResolvedValue(openWindow(matchId))
    vi.mocked(loadRunningRatings).mockResolvedValue([player(1, 'Zeldzame Naam', 8, 31)])

    const html = await render()

    expect(plain(html)).toContain(
      '31 fans gaven al cijfers. De uitslag staat hier vanaf donderdag 26 november om 20:00.',
    )
    expect(html).toMatch(/<a[^>]*href="\/fans\/utblinker"[^>]*>Geef je cijfers<\/a>/)
    expect(html).not.toContain('hf-winner')
    expect(html).not.toContain('Zeldzame Naam')
    expect(html).not.toContain('<table')
  })

  it('has no card while the window is open and nobody rated yet', async () => {
    vi.mocked(findRatingWindow).mockResolvedValue(openWindow(matchId))

    expect(headings(await render())).not.toContain('Útblinker')
  })

  it('has no card while the window is open for another match, or the report is not finished', async () => {
    vi.mocked(findRatingWindow).mockResolvedValue(openWindow(matchId + 1))
    vi.mocked(loadRunningRatings).mockResolvedValue([player(1, 'Tjerk Brandsma', 8, 31)])

    expect(headings(await render())).not.toContain('Útblinker')
  })

  it('has no card for a match without ratings', async () => {
    expect(headings(await render())).not.toContain('Útblinker')
  })

  it('leaves the card out and keeps the page when the reading fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(fansMatchRatings).mockRejectedValue(new Error('database down'))

    const html = await render()

    expect(headings(html)).not.toContain('Útblinker')
    expect(headings(html)).toContain('Opstelling')
  })

  it('stands above the line-ups, in the row of the cards of the fans', async () => {
    vi.mocked(fansMatchRatings).mockResolvedValue(ratings())

    const found = headings(await render())

    expect(found.indexOf('Útblinker')).toBeGreaterThanOrEqual(0)
    expect(found.indexOf('Útblinker')).toBeLessThan(found.indexOf('Opstelling'))
    expect(found.filter((heading) => heading === 'Útblinker')).toHaveLength(1)
  })

  it('has no grade of a person: the card is built from averages and counts only', async () => {
    vi.mocked(fansMatchRatings).mockResolvedValue(ratings())

    // The match page asks for the averages of a match and nothing that names a supporter.
    await render()

    expect(fansMatchRatings).toHaveBeenCalledWith(matchId)
    expect(loadRunningRatings).not.toHaveBeenCalled()
  })
})

describe('the short card Útblinker on the page of a match (issue 2891)', () => {
  const more = () => {
    const brandsma = player(1, 'Tjerk Brandsma', 8.4, 31)

    return ratings({
      players: [
        brandsma,
        player(2, 'Speler 2', 7.9, 30),
        player(3, 'Speler 3', 7.6, 30),
        player(4, 'Speler 4', 7.4, 29),
      ],
      winner: brandsma,
    })
  }
  const nextTwo = (html: string) =>
    html.match(/<dl class="hf-description-list hf-description-list-stacked[\s\S]*?<\/dl>/)?.[0] ?? ''
  const fold = (html: string) => html.match(/<details class="hf-disclosure"[\s\S]*?<\/details>/)?.[0] ?? ''

  it('has the compact mark, the next two players with their average, and the table behind "Alle cijfers"', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(more())

    const html = await render()

    expect(html).toContain('hf-winner-compact')
    expect(html).not.toContain('hf-winner-label')
    expect(plain(nextTwo(html))).toBe('Speler 2 gemiddeld 7,9 Speler 3 gemiddeld 7,6')
    expect(plain(fold(html))).toContain('Alle cijfers van de fans per speler')
    expect(fold(html)).toContain('<table')
    expect(plain(fold(html))).toContain('Ruben ten Hove 7,4 29')
    expect(html.indexOf('</details>')).toBeLessThan(html.indexOf('Cijfers van bezoekers van de Fansite'))
  })

  it('has the trainer at the mark when he wins, and the two best players after him', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue({
      ...more(),
      coach: { average: 9.4, count: 27, name: 'Robin Veldman' },
      winner: { average: 9.4, count: 27, name: 'Robin Veldman (trainer)', trainer: true },
    })

    const html = await render()

    expect(html).toMatch(/hf-winner-name">Robin Veldman \(trainer\)</)
    expect(plain(nextTwo(html))).toBe('Tjerk Brandsma gemiddeld 8,4 Speler 2 gemiddeld 7,9')
  })

  it('has no disclosure when the table has no row beyond those above', async () => {
    const brandsma = player(1, 'Tjerk Brandsma', 8.4, 31)
    vi.mocked(oldMatchRatings).mockResolvedValue(
      ratings({ players: [brandsma, player(2, 'Speler 2', 7.9, 30)], winner: brandsma }),
    )

    const html = await render()

    expect(html).toContain('hf-winner-compact')
    expect(fold(html)).toBe('')
  })

  it('says that nobody has enough ratings, with the table behind the disclosure', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue({ players: [player(3, 'Speler 3', 8.9, 3)], supporters: 3 })

    const html = await render()

    expect(plain(html)).toContain('Nog geen speler heeft genoeg cijfers voor een gemiddelde.')
    expect(fold(html)).toContain('<table')
  })

  it('has a form under each other for a narrow card, with every figure in words (issue 2900)', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(ratings({ coach: { average: 6.4, count: 1, name: 'Robin Veldman' } }))

    const list = fold(await render()).match(/<ul[^>]*hf-data-table-stack-list[\s\S]*?<\/ul>/)?.[0] ?? ''

    expect(list).toContain('aria-label="Cijfers van de fans per speler"')
    expect(list.match(/<li/g)).toHaveLength(4)
    expect(list).toContain('<span>gemiddeld 7,8</span><span>31 cijfers</span>')
    expect(list).toContain('<span>nog te weinig cijfers</span><span>3 cijfers</span>')
    expect(list).toContain('<span>nog te weinig cijfers</span><span>1 cijfer</span>')
    expect(plain(list)).toContain('Robin Veldman (trainer)')
  })
})

describe('the Uitblinker in the line-up (issue 2914)', () => {
  /**
   * What the card Opstelling has of the mark: the sentences of the players who have it, how
   * often it is drawn, and whether the explanation names it. The card ends where the card of
   * the course of the match begins.
   */
  const lineUp = async () => {
    const html = await markup()
    const card = html.slice(html.indexOf('id="opstelling"'), html.indexOf('id="verloop"'))
    const legend = card.match(/<ul aria-label="Uitleg van de merken"[\s\S]*?<\/ul>/)?.[0] ?? ''
    const items = card.split('<li').filter((item) => item.includes('hf-visually-hidden'))

    return {
      legend: plain(legend),
      marked: items
        .filter((item) => item.split('</li>')[0]!.includes('hf-winner-mark'))
        .map((item) => plain(item.match(/<span class="hf-visually-hidden">([\s\S]*?)<\/span>/)?.[1] ?? '')),
      marks: card.match(/<svg[^>]*hf-winner-mark-small/g)?.length ?? 0,
    }
  }
  const winnerOf = (id: number, name: string) => {
    const winner = player(id, name, 8.1, 31)

    return ratings({ players: [winner, player(2, 'Speler 2', 6.4, 29)], winner })
  }

  it('marks the player of the card on the pitch of an old match, and explains the mark', async () => {
    const found = await lineUp()

    expect(found.marked).toEqual([expect.stringContaining('Tjerk Brandsma, rugnummer 1, uitblinker')])
    expect(found.legend).toContain('Uitblinker')
  })

  it('marks him on the pitch when he was substituted later', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(winnerOf(10, 'Thijs Idzenga'))

    expect((await lineUp()).marked).toEqual([expect.stringMatching(/^Thijs Idzenga, .*uitblinker, .*eruit 60/)])
  })

  it('marks him among the substitutes when he came on', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(winnerOf(12, 'Gerrit Nepper'))

    const found = await lineUp()

    expect(found.marked).toEqual([expect.stringMatching(/^Gerrit Nepper, rugnummer 12, uitblinker, .*erin in/)])
    // The mark before his name and the one of the explanation.
    expect(found.marks).toBe(2)
    expect(found.legend).toContain('Uitblinker')
  })

  it('marks the player of a new match once the window closed', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())
    vi.mocked(fansMatchRatings).mockResolvedValue(ratings())

    expect((await lineUp()).marked).toHaveLength(1)
  })

  const without: [string, () => void][] = [
    [
      'while the window is open',
      () => {
        vi.mocked(getPublicReport).mockResolvedValue(reportedMatch())
        vi.mocked(findRatingWindow).mockResolvedValue(openWindow(7))
        vi.mocked(loadRunningRatings).mockResolvedValue([{ count: 4 } as never])
      },
    ],
    [
      'when nobody has enough ratings',
      () => vi.mocked(oldMatchRatings).mockResolvedValue(ratings({ winner: undefined as never })),
    ],
    [
      'when the head coach is the Uitblinker',
      () =>
        vi
          .mocked(oldMatchRatings)
          .mockResolvedValue(
            ratings({ winner: { average: 9, count: 27, name: 'Robin Veldman (trainer)', trainer: true } }),
          ),
    ],
    ['when the ratings can not be read', () => vi.mocked(oldMatchRatings).mockRejectedValue(new Error('broken'))],
  ]

  it.each(without)('has no mark and no entry %s', async (_case, arrange) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    arrange()

    const found = await lineUp()

    expect(found.marks).toBe(0)
    expect(found.legend).not.toContain('Uitblinker')
  })
})
