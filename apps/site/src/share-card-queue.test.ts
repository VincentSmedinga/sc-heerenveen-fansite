// @vitest-environment node
import { createElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  currentPictureCache,
  drawShareCard,
  keptPictureLimit,
  shareCardResponse,
  shortPictureCache,
} from './share-card-draw'

const drawing = vi.hoisted(() => ({ busy: 0, count: 0, fail: false, most: 0 }))

vi.mock('next/og', () => ({
  ImageResponse: class {
    async arrayBuffer() {
      drawing.count += 1
      drawing.busy += 1
      drawing.most = Math.max(drawing.most, drawing.busy)
      await new Promise((resolve) => setTimeout(resolve, 1))
      drawing.busy -= 1
      if (drawing.fail) {
        throw new Error('out of memory')
      }

      return new ArrayBuffer(8)
    }
  },
}))

const card = createElement('div')

beforeEach(() => {
  Object.assign(drawing, { busy: 0, count: 0, fail: false, most: 0 })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('drawing share images', () => {
  it('draws one picture at a time, and the same card only once', async () => {
    await Promise.all(['a', 'b', 'c', 'a'].map((key) => drawShareCard(key, card)))
    await drawShareCard('b', card)

    expect(drawing.most).toBe(1)
    expect(drawing.count).toBe(3)
  })

  it('keeps no more than its limit, and drops the one asked for longest ago', async () => {
    const keys = Array.from({ length: keptPictureLimit + 1 }, (_, index) => `limit ${index}`)

    for (const key of keys) {
      await drawShareCard(key, card)
    }
    drawing.count = 0
    await drawShareCard('limit 1', card)
    await drawShareCard('limit 0', card)

    expect(drawing.count).toBe(1)
  })

  it('keeps the address of now for a year, and any other mark only a short time', async () => {
    const now = await shareCardResponse({ card, current: true, key: 'now' })
    const old = await shareCardResponse({ card, current: false, key: 'now' })

    expect(now.headers.get('cache-control')).toBe(currentPictureCache)
    expect(old.headers.get('cache-control')).toBe(shortPictureCache)
    expect(now.headers.get('content-type')).toBe('image/png')
  })

  it('answers with the shield when drawing fails, logs it, and tries again the next time', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    drawing.fail = true

    const response = await shareCardResponse({ card, current: true, key: 'broken' })

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(shortPictureCache)
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(1000)
    expect(log).toHaveBeenCalledWith('Could not draw the share image broken: out of memory')

    drawing.fail = false
    const again = await shareCardResponse({ card, current: true, key: 'broken' })

    expect((await again.arrayBuffer()).byteLength).toBe(8)
  })
})
