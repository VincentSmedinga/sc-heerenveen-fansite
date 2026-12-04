import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

import { replaceVersion, versionIn, versionOf } from './sw-version'

// The worker in public, its version that switches it off, and the page it keeps.
const root = new URL('../../../', import.meta.url)
const read = (file: string) => readFileSync(new URL(file, root), 'utf8')
const worker = read('apps/site/public/sw.js')
const workerOff = read('apps/site/src/sw-off.js')
const offlinePage = read('apps/site/public/offline.html')

type FakeEvent = {
  preloadResponse?: Promise<Response | undefined>
  request?: Request
  respondWith?: (answer: Promise<Response>) => void
  waitUntil?: (promise: Promise<unknown>) => void
}
type Listener = (event: FakeEvent) => void

/**
 * Runs the code of a worker in a scope of its own, with a cache storage, a registration and a
 * fetch that the test controls, and gives what it did.
 */
function start(code: string, { cacheNames = [] as string[], fetch = vi.fn<typeof globalThis.fetch>() } = {}) {
  const listeners = new Map<string, Listener>()
  const stored = new Map<string, Map<string, Response>>(cacheNames.map((name) => [name, new Map()]))
  const caches = {
    delete: vi.fn((name: string) => Promise.resolve(stored.delete(name))),
    keys: vi.fn(() => Promise.resolve([...stored.keys()])),
    match: vi.fn((url: string, { cacheName }: { cacheName: string }) =>
      Promise.resolve(stored.get(cacheName)?.get(url)?.clone()),
    ),
    open: vi.fn((name: string) => {
      const cache = stored.get(name) ?? new Map<string, Response>()

      stored.set(name, cache)

      return Promise.resolve({
        add: vi.fn(async (request: Request) => {
          cache.set(new URL(request.url).pathname, await fetch(request))
        }),
      })
    }),
  }
  const registration = { navigationPreload: { enable: vi.fn(() => Promise.resolve()) }, unregister: vi.fn() }
  const self = {
    addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
    registration,
    skipWaiting: vi.fn(() => Promise.resolve()),
  }

  // A Request in the worker has an absolute address: the origin of the site.
  class WorkerRequest extends Request {
    constructor(input: string, init?: RequestInit) {
      super(new URL(input, 'https://acc.sc.heerenveen.org'), init)
    }
  }

  runInNewContext(code, { caches, fetch, Request: WorkerRequest, Response, self })

  /** Sends an event and waits for what the worker does with it. */
  async function send(type: string, event: FakeEvent = {}) {
    const waits: Promise<unknown>[] = []
    let answer: Promise<Response> | undefined

    listeners.get(type)?.({
      ...event,
      respondWith: (promise) => {
        answer = promise
      },
      waitUntil: (promise) => {
        waits.push(promise)
      },
    })
    await Promise.all(waits)

    return answer
  }

  return { caches, fetch, registration, self, send, stored }
}

/** A request of the browser with this mode. Node makes no Request with the mode `navigate`. */
const requestOf = (address: string, mode: RequestMode) =>
  ({ method: 'GET', mode, url: new URL(address, 'https://acc.sc.heerenveen.org').href }) as Request

/** Opening a page, as the browser asks the worker. */
const navigation = (preloadResponse: Promise<Response | undefined>) => ({
  preloadResponse,
  request: requestOf('/nieuws', 'navigate'),
})

/** A worker that has installed and activated, with the page in its cache. */
async function installed() {
  const fetch = vi.fn<typeof globalThis.fetch>(() => Promise.resolve(new Response(offlinePage)))
  const sw = start(worker, { cacheNames: ['offline-000000000000', 'iets-anders'], fetch })

  await sw.send('install')
  await sw.send('activate')
  fetch.mockClear()

  return sw
}

describe('the version of the worker', () => {
  it('is made from offline.html now: run `pnpm --filter site error-pages` and commit it', () => {
    expect(versionIn(worker)).toBe(versionOf(offlinePage))
  })

  it('changes when offline.html changes', () => {
    expect(versionOf(offlinePage.replace('Je bent offline', 'Geen verbinding'))).not.toBe(versionOf(offlinePage))
  })

  it('is replaced in the code of the worker, and nothing else is', () => {
    const replaced = replaceVersion(worker, 'offline-0123456789ab')

    expect(versionIn(replaced)).toBe('offline-0123456789ab')
    expect(replaced.replace('offline-0123456789ab', versionIn(worker))).toBe(worker)
  })

  it('fails when the worker has no line with a version, instead of leaving it as it was', () => {
    expect(() => replaceVersion('const name = 1', 'offline-0123456789ab')).toThrow(/const version/)
  })
})

describe('public/sw.js', () => {
  it('keeps /offline.html when it installs, fresh from the server, in a cache with its version', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(() => Promise.resolve(new Response(offlinePage)))
    const sw = start(worker, { fetch })

    await sw.send('install')

    expect(fetch).toHaveBeenCalledOnce()
    const request = fetch.mock.calls[0]?.[0] as Request
    expect(request.url).toBe('https://acc.sc.heerenveen.org/offline.html')
    expect(request.cache).toBe('reload')
    expect([...sw.stored.keys()]).toEqual([versionIn(worker)])
    expect([...(sw.stored.get(versionIn(worker))?.keys() ?? [])]).toEqual(['/offline.html'])
    expect(sw.self.skipWaiting).toHaveBeenCalledOnce()
  })

  it('throws away every other cache when it activates, and turns on navigation preload', async () => {
    const sw = await installed()

    expect([...sw.stored.keys()]).toEqual([versionIn(worker)])
    expect(sw.registration.navigationPreload.enable).toHaveBeenCalledOnce()
  })

  it('passes the answer of the preload on as it is, and asks the server nothing more', async () => {
    const sw = await installed()
    const page = new Response('<h1>Nieuws</h1>', { status: 200 })

    expect(await sw.send('fetch', navigation(Promise.resolve(page)))).toBe(page)
    expect(sw.fetch).not.toHaveBeenCalled()
  })

  it('passes an error of the server on as it is, so a visitor sees the error page of the host', async () => {
    const sw = await installed()
    const failure = new Response('storing', { status: 503 })

    expect(await sw.send('fetch', navigation(Promise.resolve(failure)))).toBe(failure)
  })

  it('asks the server itself when there is no preload, and passes that answer on', async () => {
    const sw = await installed()
    const page = new Response('<h1>Nieuws</h1>')

    sw.fetch.mockResolvedValueOnce(page)

    expect(await sw.send('fetch', navigation(Promise.resolve(undefined)))).toBe(page)
    expect(sw.fetch).toHaveBeenCalledOnce()
  })

  it('shows /offline.html when there is no answer at all', async () => {
    const sw = await installed()
    const answer = await sw.send('fetch', navigation(Promise.reject(new TypeError('Failed to fetch'))))

    expect(answer?.status).toBe(200)
    expect(await answer?.text()).toBe(offlinePage)
  })

  it('leaves every request that does not open a page to the browser, and keeps nothing of it', async () => {
    const sw = await installed()

    for (const [address, mode] of [
      ['/_next/static/chunks/app.js', 'no-cors'],
      ['/icon.svg', 'no-cors'],
      ['/nieuws', 'cors'],
      ['/api/zoeken', 'same-origin'],
    ] as const) {
      expect(await sw.send('fetch', { request: requestOf(address, mode) }), address).toBeUndefined()
    }

    expect(sw.fetch).not.toHaveBeenCalled()
    expect([...(sw.stored.get(versionIn(worker))?.keys() ?? [])]).toEqual(['/offline.html'])
  })
})

describe('src/sw-off.js, the version that switches the worker off', () => {
  it('takes over at once, empties every cache of the site and unregisters itself', async () => {
    const sw = start(workerOff, { cacheNames: [versionIn(worker), 'offline-000000000000'] })

    await sw.send('install')
    await sw.send('activate')

    expect(sw.self.skipWaiting).toHaveBeenCalledOnce()
    expect([...sw.stored.keys()]).toEqual([])
    expect(sw.registration.unregister).toHaveBeenCalledOnce()
  })

  it('answers no request, so every page comes from the server', async () => {
    const sw = start(workerOff)

    expect(await sw.send('fetch', navigation(Promise.resolve(new Response())))).toBeUndefined()
  })
})
