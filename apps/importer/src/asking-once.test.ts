import { describe, expect, it, vi } from 'vitest'

import type { FetchOutcome } from './fetcher.ts'

import { askingOnce } from './asking-once.ts'

const url = 'https://nl.wikipedia.org/wiki/Testclub?action=raw'
const came: FetchOutcome = {
  body: new Uint8Array(),
  contentType: null,
  etag: null,
  kind: 'fetched',
  lastModified: null,
  url,
}
const failed: FetchOutcome = { kind: 'error', message: 'No answer', reason: 'network', url }

describe('askingOnce', () => {
  it('asks for a page that came once, and gives it again', async () => {
    const fetch = vi.fn(async () => came)
    const fetcher = askingOnce({ fetch })

    await expect(fetcher.fetch(url)).resolves.toBe(came)
    await expect(fetcher.fetch(new URL(url))).resolves.toBe(came)
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('asks again for a page that did not come', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(failed).mockResolvedValue(came)
    const fetcher = askingOnce({ fetch })

    await expect(fetcher.fetch(url)).resolves.toBe(failed)
    await expect(fetcher.fetch(url)).resolves.toBe(came)
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('passes on a request with a previous version every time', async () => {
    const fetch = vi.fn(async () => came)
    const fetcher = askingOnce({ fetch })

    await fetcher.fetch(url)
    await fetcher.fetch(url, { etag: '"1"' })
    await fetcher.fetch(url, { etag: '"1"' })
    expect(fetch).toHaveBeenCalledTimes(3)
  })
})
