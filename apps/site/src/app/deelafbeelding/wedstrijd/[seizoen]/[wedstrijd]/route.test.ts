// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

import { loadMatchShareCard } from '#src/match-share-image'
import { shareCardResponse } from '#src/share-card-draw'

import { GET } from './route'

vi.mock('#src/match-share-image', () => ({ loadMatchShareCard: vi.fn() }))
vi.mock('#src/share-card-draw', () => ({
  shareCardResponse: vi.fn(() => Promise.resolve(new Response('card'))),
  shieldResponse: vi.fn(() => Promise.resolve(new Response('shield'))),
}))

const get = (query = '') =>
  GET(new Request(`https://example.test/deelafbeelding/wedstrijd/2026-27/x${query}`), {
    params: Promise.resolve({ seizoen: '2026-27', wedstrijd: 'x' }),
  })

afterEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

describe('the address of the share image of a match', () => {
  it('is 404 for a match that does not exist, and draws nothing', async () => {
    vi.mocked(loadMatchShareCard).mockResolvedValue(undefined)

    expect((await get()).status).toBe(404)
    expect(shareCardResponse).not.toHaveBeenCalled()
  })

  it('knows whether the mark is the one of the card of now', async () => {
    vi.mocked(loadMatchShareCard).mockResolvedValue({ alt: '', card: null as never, version: 'abc' })

    await get('?v=abc')
    await get('?v=verzonnen')

    expect(vi.mocked(shareCardResponse).mock.calls.map(([call]) => call.current)).toEqual([true, false])
  })

  it('answers with the shield and a line in the log when the match can not be read', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(loadMatchShareCard).mockRejectedValue(new Error('connect ECONNREFUSED'))

    expect(await (await get()).text()).toBe('shield')
    expect(log).toHaveBeenCalledOnce()
  })
})
