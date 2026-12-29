// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

import { loadPlayerPage, type PlayerPage } from '#src/player-page'
import { loadPlayerShareCard } from '#src/player-share-image'
import { shareCardResponse } from '#src/share-card-draw'

import { GET } from './route'

vi.mock('#src/player-page', () => ({ loadPlayerPage: vi.fn() }))
vi.mock('#src/player-share-image', () => ({
  loadPlayerShareCard: vi.fn(),
  playerShareImagePath: (slug: string) => `/deelafbeelding/speler/${slug}`,
}))
vi.mock('#src/share-card-draw', () => ({
  shareCardResponse: vi.fn(() => Promise.resolve(new Response('card'))),
  shieldResponse: vi.fn(() => Promise.resolve(new Response('shield'))),
}))

const get = (slug: string, query = '') =>
  GET(new Request(`https://example.test/deelafbeelding/speler/${slug}${query}`), {
    params: Promise.resolve({ slug }),
  })

const found = { kind: 'found' as const, page: { slug: 'jan-de-vries' } as PlayerPage }

afterEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

describe('the address of the share image of a player', () => {
  it('is 404 for nobody, and draws nothing', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'unknown' })

    expect((await get('niemand')).status).toBe(404)
    expect(shareCardResponse).not.toHaveBeenCalled()
  })

  it('leads an older slug to the one of now', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'moved', slug: 'johannes-de-vries' })

    const response = await get('jan-de-vries', '?v=abc')

    expect(response.status).toBe(308)
    expect(response.headers.get('location')).toBe('/deelafbeelding/speler/johannes-de-vries?v=abc')
  })

  it('knows whether the mark is the one of the card of now', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue(found)
    vi.mocked(loadPlayerShareCard).mockResolvedValue({ alt: '', card: null as never, version: 'abc' })

    await get('jan-de-vries', '?v=abc')
    await get('jan-de-vries', '?v=verzonnen')

    expect(vi.mocked(shareCardResponse).mock.calls.map(([call]) => call.current)).toEqual([true, false])
  })

  it('answers with the shield and a line in the log when the data can not be read', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(loadPlayerPage).mockResolvedValue(found)
    vi.mocked(loadPlayerShareCard).mockRejectedValue(new Error('connect ECONNREFUSED'))

    expect(await (await get('jan-de-vries')).text()).toBe('shield')

    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'error', reason: 'connect ECONNREFUSED' })

    expect(await (await get('jan-de-vries')).text()).toBe('shield')
    expect(log).toHaveBeenCalledTimes(2)
  })
})
