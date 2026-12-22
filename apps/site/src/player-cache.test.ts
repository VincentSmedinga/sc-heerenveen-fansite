import { describe, expect, it, vi } from 'vitest'

import { forgettingPlayerPages, playerCache } from './player-cache'

describe('forgettingPlayerPages', () => {
  it('forgets the kept readings after a write, also after one that fails', async () => {
    const load = vi.fn(() => Promise.resolve('speler'))
    const get = playerCache(load)

    await get('1')
    await forgettingPlayerPages(() => Promise.resolve())
    await get('1')

    expect(load).toHaveBeenCalledTimes(2)

    await expect(forgettingPlayerPages(() => Promise.reject(new Error('half saved')))).rejects.toThrow('half saved')
    await get('1')

    expect(load).toHaveBeenCalledTimes(3)
  })
})
