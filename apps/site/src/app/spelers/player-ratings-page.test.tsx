import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { loadPlayerPage, type PlayerPage } from '#src/player-page'
import { type PlayerRatingList, readPlayerRatingList } from '#src/player-ratings'
import { loadPlayerSeasonFacts } from '#src/player-seasons'
import { getRecordAddresses } from '#src/record-data'
import { dots } from '#src/test-dots'
import { withoutIcons } from '#src/without-icons'

import { readMatchAddresses } from './player-page'
import { loadRatingList, PlayerRatingsPageView } from './player-ratings-page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/player-page', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadPlayerPage: vi.fn(),
}))
vi.mock('#src/player-ratings', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readPlayerRatingList: vi.fn(),
}))
vi.mock('#src/player-seasons', () => ({ loadPlayerSeasonFacts: vi.fn() }))
vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn() }))
vi.mock('./player-page', () => ({
  readMatchAddresses: vi.fn(async () => new Map()),
  readPlayerCredit: vi.fn(async () => null),
  readSeasonsWithPage: vi.fn(async () => []),
}))

// Every player and match is made up.
const player = { inSquadNow: true, name: 'Jan de Vries', personId: 1, slug: 'jan-de-vries' } as PlayerPage

const match = (id: number, competition: 'Eredivisie' | 'KNVB Beker', season: string, matchDate: string) => ({
  competition,
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  id,
  matchDate,
  neutral: false,
  opponent: 'Testclub',
  round: `Speelronde ${id}`,
  season,
})

const graded = (average: string, winner: boolean, ...args: Parameters<typeof match>) => ({
  average,
  match: match(...args),
  winner,
})

const list: PlayerRatingList = {
  oldSource: true,
  seasons: [
    {
      matches: [
        graded('8,1', true, 3, 'Eredivisie', '2003/04', '2003-10-01'),
        graded('6,4', false, 2, 'KNVB Beker', '2003/04', '2003-09-01'),
        graded('7,0', false, 1, 'Eredivisie', '2003/04', '2003-08-01'),
      ],
      // The fourth match has too few ratings to be shown, and counts in the average.
      ratings: [
        { average: 8.1, competition: 'Eredivisie', ratingCount: 10 },
        { average: 6.4, competition: 'KNVB Beker', ratingCount: 10 },
        { average: 7, competition: 'Eredivisie', ratingCount: 16 },
        { average: 3, competition: 'Eredivisie', ratingCount: 4 },
      ],
      season: '2003/04',
    },
  ],
}

const render = async (query: Record<string, string> = {}) =>
  withoutIcons(
    renderToStaticMarkup(await PlayerRatingsPageView({ searchParams: Promise.resolve(query), slug: 'jan-de-vries' })),
  )

beforeEach(() => {
  vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page: player })
  vi.mocked(readPlayerRatingList).mockResolvedValue(list)
  vi.mocked(loadPlayerSeasonFacts).mockRejectedValue(new Error('not needed'))
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

describe('the page with every rating of a player (#2647)', () => {
  it('has each season with its matches, the grade and the mark, and leads back to the card', async () => {
    const html = await render()
    const text = html.replace(/<[^>]+>/g, '')

    expect(html).toContain('>Cijfers van de fans voor Jan de Vries</h1>')
    expect(html).toContain('href="/spelers/jan-de-vries#cijfers-van-supporters"')
    expect(html).toMatch(/<h2[^>]*>2003\/04<\/h2>/)
    expect(text.indexOf('Cijfer 8,1')).toBeLessThan(text.indexOf('Cijfer 6,4'))
    expect(html.match(/<span class="hf-meta hf-winner-word">(<svg.*?<\/svg>)? uitblinker<\/span>/g)).toHaveLength(1)
    expect(html).not.toContain('>Uitblinker<')
    expect(html).toContain('Cijfers van bezoekers van de Fansite, 2001 tot 2007.')
    expect(html).not.toContain('Speelronde')
  })

  it('puts the average of every rating of the season and the number of matches by the heading', async () => {
    // (8,1 × 10 + 6,4 × 10 + 7 × 16 + 3 × 4) / 40 = 6,725
    const html = await render()

    expect(html).toContain(dots('6,7 gemiddeld · 3 wedstrijden'))
    expect(html).toContain('Het gemiddelde telt elk cijfer.')
  })

  it('has under a match its date, and the competition only after another than the league', async () => {
    const text = (await render()).replace(/<[^>]+>/g, '|')

    // The date of the match of the Uitblinker has the mark behind it, after a dot (#2928).
    expect(text).toContain('|1 okt 2003 |·| | uitblinker|')
    expect(text).toContain('|Beker |·| 1 sep 2003|')
    expect(text).not.toContain('Eredivisie |·|')
  })

  it('ends the name of the link of a match on its date', async () => {
    vi.mocked(readMatchAddresses).mockResolvedValue(
      new Map([['2003/04', new Map([['Eredivisie|Speelronde 3', '/wedstrijden/een']])]]),
    )

    const link = /<a[^>]*href="\/wedstrijden\/een"[^>]*>(.*?)<\/a>/.exec(await render())?.[1]

    expect(link?.replace(/<[^>]+>/g, '')).toMatch(/, gewonnen, 1 okt 2003$/)

    // The day under the linked match is hidden from a screen reader (#2747), and under a match
    // without a page it is not.
    const html = await render()

    expect(html).toContain('<span aria-hidden="true">1 okt 2003</span>')
    expect(html).not.toContain('<span aria-hidden="true">1 sep 2003</span>')
  })

  it('counts only the matches of the chosen competition, with no average under three', async () => {
    const html = await render({ competitie: 'beker' })
    const text = html.replace(/<[^>]+>/g, '')

    expect(text).toContain('Cijfer 6,4')
    expect(text).not.toContain('Cijfer 8,1')
    expect(html).toContain('>1 wedstrijd<')
    expect(html).not.toContain('gemiddeld ·')
    expect(html).not.toContain('Beker · ')
    // The way back keeps the choice, as on the page with the goals (issue 2667).
    expect(html).toContain('href="/spelers/jan-de-vries?competitie=beker#cijfers-van-supporters"')
  })

  it('has no page for a player whose card does not link to it', async () => {
    vi.mocked(readPlayerRatingList).mockResolvedValue(undefined)

    await expect(loadRatingList('jan-de-vries')).resolves.toEqual({ kind: 'unknown' })
  })

  it('says that reading failed', async () => {
    vi.mocked(readPlayerRatingList).mockRejectedValue(new Error('connect ECONNREFUSED'))

    await expect(loadRatingList('jan-de-vries')).resolves.toMatchObject({ kind: 'error' })
  })
})

describe('the order of the ratings (#2831)', () => {
  const older = {
    matches: [graded('5,5', false, 9, 'Eredivisie', '2002/03', '2002-08-01')],
    ratings: [{ average: 5.5, competition: 'Eredivisie' as const, ratingCount: 10 }],
    season: '2002/03',
  }
  const textOf = async (page: PlayerPage) => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'found', page })
    vi.mocked(readPlayerRatingList).mockResolvedValue({ ...list, seasons: [...list.seasons, older] })

    return (await render()).replace(/<[^>]+>/g, '')
  }

  it('has the newest season and match first for a player in the squad of now', async () => {
    const text = await textOf(player)

    expect(text.indexOf('2003/04')).toBeLessThan(text.indexOf('2002/03'))
    expect(text.indexOf('Cijfer 8,1')).toBeLessThan(text.indexOf('Cijfer 6,4'))
  })

  it('has the oldest season and match first for a player who has left, and says so', async () => {
    const left = { ...player, inSquadNow: false }
    const text = await textOf(left)

    expect(text.indexOf('2002/03')).toBeLessThan(text.indexOf('2003/04'))
    expect(text.indexOf('Cijfer 6,4')).toBeLessThan(text.indexOf('Cijfer 8,1'))
    expect(await render()).toContain(
      'aria-label="De wedstrijden met cijfers van Jan de Vries in 2003/04, de oudste eerst"',
    )
  })
})
