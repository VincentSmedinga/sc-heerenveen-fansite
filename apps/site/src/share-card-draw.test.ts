// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { PlayerSeason } from './player-seasons'

import { playerCardElement, playerCardOf } from './player-share-card'
import { drawShareCard } from './share-card-draw'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('a drawn share image', () => {
  it('is a PNG of 1200 by 630 under 600 kB, made without fetching anything from elsewhere', async () => {
    const real = globalThis.fetch
    const outside: string[] = []
    // The drawing code reads its own WebAssembly from a data address; anything else is a
    // request to another server.
    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const address = input instanceof Request ? input.url : String(input)

      if (address.startsWith('data:')) {
        return real(input, init)
      }
      outside.push(address)

      return Promise.reject(new Error('no network'))
    })
    // A made-up name with characters that the font lacks: emoji, Chinese and Greek.
    const card = playerCardOf(
      { line: 'doelman', nameParts: { givenName: 'Þór 😀 中', surname: "O'Brien-Çağlayan Ω ©" }, seasons: [] },
      [{ cleanSheets: 1, conceded: 2, played: 3, season: '2004/05' } as PlayerSeason],
    )
    const png = new DataView(await drawShareCard('test', playerCardElement(card)))

    expect(outside).toEqual([])
    // The PNG signature, then the width and height in the first chunk.
    expect([png.getUint32(0), png.getUint32(4)]).toEqual([0x89504e47, 0x0d0a1a0a])
    expect([png.getUint32(16), png.getUint32(20)]).toEqual([1200, 630])
    expect(png.byteLength).toBeLessThan(600_000)
  })
})
