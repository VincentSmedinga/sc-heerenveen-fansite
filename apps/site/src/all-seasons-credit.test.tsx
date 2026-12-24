import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { type CreditSeasons, seasonsCredit } from './all-seasons-credit'
import { getSourcePages } from './opponents'

vi.mock('./matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditedMatches: vi.fn(async () => false),
}))

vi.mock('./opponents', async (importOriginal) => {
  const readAt = new Date('2026-11-10T12:00:00Z')
  const seasons = ['2005/06', '2012/13', '2026/27']

  return {
    ...(await importOriginal<object>()),
    getSourcePages: vi.fn(async () =>
      seasons.map((season) => ({
        kind: 'standings',
        language: 'nl',
        readAt,
        season,
        title: `Eredivisie ${season}`,
      })),
    ),
    getSquadSourcePages: vi.fn(async () => seasons.map((season) => ({ readAt, season, title: `Selectie ${season}` }))),
  }
})

afterEach(() => vi.restoreAllMocks())

const render = async (options: Parameters<typeof seasonsCredit>[0]) =>
  renderToStaticMarkup(await seasonsCredit(options))

/** The pages the fold links to, as "Eredivisie 2012/13". */
const pagesOf = (html: string) =>
  [...html.matchAll(/wikipedia\.org\/wiki\/([^"]+)"/g)]
    .map(([, title]) => decodeURIComponent(title!).replaceAll('_', ' '))
    .sort()

const archive = 'sc Heerenveen Fansite'

describe('seasonsCredit', () => {
  it('names the pages of the matches and the squads of every season, and the Fansite', async () => {
    const html = await render({})

    expect(pagesOf(html)).toHaveLength(6)
    expect(html).toContain(archive)
  })

  it.each<[CreditSeasons, string[]]>([
    ['games', ['2026/27']],
    [['2012/13'], ['2012/13']],
  ])('names only the pages of the seasons %j, without the Fansite', async (seasons, expected) => {
    const html = await render({ seasons })

    expect(pagesOf(html)).toEqual(expected.flatMap((season) => [`Eredivisie ${season}`, `Selectie ${season}`]))
    expect(html).not.toContain(archive)
  })

  it('takes the squads apart from the matches, and adds the seasons of `also`', async () => {
    const html = await render({ also: ['2005/06'], seasons: ['2012/13'], squadSeasons: [] })

    expect(pagesOf(html)).toEqual(['Eredivisie 2005/06', 'Eredivisie 2012/13', 'Selectie 2005/06'])
    expect(html).toContain(archive)
  })

  it('is nothing when the pages can not be read, and says so in the log', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getSourcePages).mockRejectedValueOnce(new Error('connect ECONNREFUSED'))

    expect(await seasonsCredit()).toBeNull()
    expect(error).toHaveBeenCalledOnce()
  })
})
