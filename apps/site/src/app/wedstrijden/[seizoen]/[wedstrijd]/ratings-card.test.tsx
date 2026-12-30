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
import { getPreviewMatch, getPublicRecord } from '#src/record-data'
import { matchData } from '#src/test-matches'
import { recordedMatch } from '#src/test-records'
import { withoutIcons } from '#src/without-icons'

import MatchPage from './page'

// The card Uitblinker on the page of an old match (issue 1467) and of a new one (issue 1472).

vi.mock('#src/match-report-read', () => ({ readMatchReport: vi.fn() }))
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
vi.mock('#src/record-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(),
  getPublicRecord: vi.fn(),
  getUnrecordedMatch: vi.fn(() => Promise.resolve(undefined)),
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
  vi.mocked(getPublicRecord).mockImplementation((season, slug) => {
    const recorded = recordedMatch()

    return Promise.resolve(
      season === '2026/27' && slug === '2026-10-24-testdorp-fc'
        ? { ...recorded, match: { ...recorded.match, dataSource: 'oude-fansite' as const } }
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

/** The list of the card under the mark: each pair as the text of one row. */
const listOf = (html: string) =>
  html.match(
    /<dl class="hf-description-list hf-description-list-stacked hf-description-list-aligned[\s\S]*?<\/dl>/,
  )?.[0] ?? ''

const rowsOf = (html: string) =>
  [...listOf(html).matchAll(/<div>(<dt[\s\S]*?<\/dd>)<\/div>/g)].map((match) => plain(match[1]!))

const buttonOf = (html: string) =>
  plain(html.match(/<button[^>]*aria-expanded="false"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? '')

/** The number of rows that stay while the list is closed, from the rule that hides the rest. */
const shownOf = (html: string) => {
  const found = /hf-description-list > div:nth-child\(n \+ (\d+)\)/.exec(html)?.[1]

  return found === undefined ? (/:not\(style, \.hf-show-all-note/.test(html) ? 0 : undefined) : Number(found) - 1
}

describe('the head coach in the card Útblinker (issues 1479 and 2925)', () => {
  const withCoach = (count: number, average = 6.4) => ratings({ coach: { average, count, name: 'Robin Veldman' } })

  it('stands in the ranking among the players, in a row like theirs, with "(trainer)"', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(withCoach(27, 6.9))

    const html = await render()

    expect(rowsOf(html)).toEqual([
      'Robin Veldman (trainer) gemiddeld 6,9',
      'Speler 2 gemiddeld 6,4',
      'Speler 3 nog te weinig cijfers',
    ])
    expect(html).not.toContain('hf-data-table')
    expect(html.match(/hf-winner-average/g)).toHaveLength(1)
    expect(plain(html)).toContain('Cijfers van bezoekers van de Fansite, 2001 tot 2007.')
  })

  it('has a bold surname in the list, like a player, with "(trainer)" behind it', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(withCoach(27))

    expect(listOf(await render())).toContain(
      '<span class="hf-player-name-given">Robin</span> <span class="hf-player-name-surname">Veldman</span> <span class="hf-player-name-suffix">(trainer)</span></span>',
    )
  })

  it('comes after a player with the same average and as many ratings', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(withCoach(29, 6.4))

    expect(rowsOf(await render()).slice(0, 2)).toEqual([
      'Speler 2 gemiddeld 6,4',
      'Robin Veldman (trainer) gemiddeld 6,4',
    ])
  })

  it('is not in the list again when he is the Uitblinker (#2682)', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue({
      ...withCoach(27, 9.4),
      winner: { average: 9.4, count: 27, name: 'Robin Veldman (trainer)', trainer: true },
    })

    const html = await render()

    expect(html).toMatch(/hf-winner-name">Robin Veldman \(trainer\)</)
    expect(listOf(html)).not.toContain('Veldman')
    expect(rowsOf(html)[0]).toBe('Tjerk Brandsma gemiddeld 7,8')
    expect(buttonOf(html)).toBe('Toon alle cijfers')
  })

  it('has the same threshold as the players: under five ratings he stands at the bottom', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(withCoach(4, 9.9))

    expect(rowsOf(await render()).at(-1)).toBe('Robin Veldman (trainer) nog te weinig cijfers')
  })

  it('has no row for a match without ratings for the coach', async () => {
    const html = await render()

    expect(plain(html)).not.toContain('(trainer)')
    expect(buttonOf(html)).toBe('Toon alle cijfers')
  })

  it('stays out of the card of a new match with fewer than five supporters, which has only the number', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue(recordedMatch())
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

  it('has no table: the others are a list of names and averages, without the Uitblinker', async () => {
    const html = await render()

    expect(html).not.toContain('<table')
    expect(rowsOf(html)).toEqual(['Speler 2 gemiddeld 6,4', 'Speler 3 nog te weinig cijfers'])
    expect(listOf(html)).not.toContain('Brandsma')
    expect(plain(html)).not.toContain('Gem gemiddeld cijfer')
  })

  it('has no mark when nobody has five ratings, only the sentence', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue({ players: [player(3, 'Speler 3', 8.9, 3)], supporters: 3 })

    const html = await render()

    expect(html).not.toContain('hf-winner')
    expect(headings(html)).toContain('Útblinker')
    expect(plain(html)).toContain('Geen speler kreeg genoeg cijfers voor een gemiddelde.')
    expect(plain(html)).not.toContain('nog te weinig cijfers')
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
    vi.mocked(getPublicRecord).mockResolvedValue(recordedMatch())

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
    vi.mocked(getPublicRecord).mockResolvedValue(recordedMatch())
  })

  const matchId = recordedMatch().match.id

  it('shows, once the window closed, the mark, the list and the number of supporters, without a source line', async () => {
    vi.mocked(fansMatchRatings).mockResolvedValue(ratings())

    const html = await render()
    const text = plain(html)

    expect(headings(html)).toContain('Útblinker')
    expect(text).toContain('Van de fans')
    expect(text).toContain('Uitblinker van de wedstrijd')
    expect(html).toMatch(/hf-winner-average">7,8</)
    expect(rowsOf(html)).toEqual(['Speler 2 gemiddeld 6,4', 'Speler 3 nog te weinig cijfers'])
    expect(text).toContain('31 fans gaven cijfers.')
    expect(text).not.toContain('Cijfers van bezoekers van de Fansite')
    expect(oldMatchRatings).not.toHaveBeenCalled()
  })

  it('has only the number when fewer than five supporters rated', async () => {
    vi.mocked(fansMatchRatings).mockResolvedValue({ players: [player(3, 'Speler 3', 8.9, 3)], supporters: 3 })

    const html = await render()

    expect(plain(html)).toContain('3 fans gaven cijfers.')
    expect(html).not.toContain('hf-winner')
    expect(listOf(html)).toBe('')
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

  it('has no card while the window is open for another match, or the record is not finished', async () => {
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

describe('the short card Útblinker on the page of a match (issues 2891 and 2925)', () => {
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

  it('has the compact mark, the next two with their average first, and a button for the others', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue(more())

    const html = await render()

    expect(html).toContain('hf-winner-compact')
    expect(html).not.toContain('hf-winner-label')
    expect(rowsOf(html)).toEqual(['Speler 2 gemiddeld 7,9', 'Speler 3 gemiddeld 7,6', 'Ruben ten Hove gemiddeld 7,4'])
    expect(shownOf(html)).toBe(2)
    // The number counts every player, also the ones that stand.
    expect(buttonOf(html)).toBe('Toon alle cijfers')
    expect(html).not.toContain('hf-disclosure')
    expect(html.indexOf('</dl>')).toBeLessThan(html.indexOf('Cijfers van bezoekers van de Fansite'))
  })

  it('shows the trainer among the next two when his average is that high', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue({ ...more(), coach: { average: 8, count: 27, name: 'Robin Veldman' } })

    const html = await render()

    expect(rowsOf(html).slice(0, 2)).toEqual(['Robin Veldman (trainer) gemiddeld 8,0', 'Speler 2 gemiddeld 7,9'])
    expect(buttonOf(html)).toBe('Toon alle cijfers')
  })

  it('has no button when no row is left beyond those shown', async () => {
    const brandsma = player(1, 'Tjerk Brandsma', 8.4, 31)
    vi.mocked(oldMatchRatings).mockResolvedValue(
      ratings({ players: [brandsma, player(2, 'Speler 2', 7.9, 30)], winner: brandsma }),
    )

    const html = await render()

    expect(html).toContain('hf-winner-compact')
    expect(rowsOf(html)).toEqual(['Speler 2 gemiddeld 7,9'])
    expect(html).not.toContain('aria-expanded="false"')
  })

  it('says in one sentence that nobody got enough ratings, without a list and a button', async () => {
    vi.mocked(oldMatchRatings).mockResolvedValue({
      players: [player(2, 'Speler 2', 9.1, 4), player(3, 'Speler 3', 8.9, 3)],
      supporters: 4,
    })

    const html = await render()

    expect(plain(html)).toContain('Geen speler kreeg genoeg cijfers voor een gemiddelde.')
    expect(plain(html)).not.toContain('nog te weinig cijfers')
    expect(rowsOf(html)).toEqual([])
    expect(buttonOf(html)).toBe('')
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
    // The mark behind his name only: it has its word there, so no explanation (#2928).
    expect(found.marks).toBe(1)
    expect(found.legend).not.toContain('Uitblinker')
  })

  it('marks the player of a new match once the window closed', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue(recordedMatch())
    vi.mocked(fansMatchRatings).mockResolvedValue(ratings())

    expect((await lineUp()).marked).toHaveLength(1)
  })

  const without: [string, () => void][] = [
    [
      'while the window is open',
      () => {
        vi.mocked(getPublicRecord).mockResolvedValue(recordedMatch())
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
