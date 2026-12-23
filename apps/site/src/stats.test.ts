import { createServer, type IncomingHttpHeaders, type Server } from 'node:http'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { goatCounterRefuses } from './goatcounter-refusal'
import { bodyLimit, createStatsHandler, goatCounterTimeout, limits, visitorAddress } from './stats'

type Call = { body: { hits: Record<string, unknown>[] }; headers: IncomingHttpHeaders; url: string }

// A fake GoatCounter. It answers 400 to a view that the real one refuses, and `status` to any
// other; with `answers` off it never answers.
let server: Server
let calls: Call[] = []
let status = 202
let answers = true

beforeEach(async () => {
  calls = []
  status = 202
  answers = true
  server = createServer((request, response) => {
    let body = ''
    request.on('data', (chunk) => (body += chunk))
    request.on('end', () => {
      const view = JSON.parse(body)
      calls.push({ body: view, headers: request.headers, url: request.url ?? '' })

      if (answers) {
        response.writeHead(goatCounterRefuses(view) ? 400 : status).end('{}')
      }
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()

  vi.stubEnv('SITE_ENV', 'local')
  vi.stubEnv('GOATCOUNTER_URL', `http://127.0.0.1:${typeof address === 'object' ? address?.port : ''}`)
  vi.stubEnv('GOATCOUNTER_TOKEN', 'made-up-key')
})

afterEach(async () => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  server.closeAllConnections()
  await new Promise((resolve) => server.close(resolve))
})

const view = { path: '/wedstrijden', referrer: 'https://example.org/een', title: 'Wedstrijden', width: 390 }

const headers = {
  'accept-language': 'nl-NL,nl;q=0.9,en;q=0.8',
  host: 'acc.sc.heerenveen.org',
  origin: 'https://acc.sc.heerenveen.org',
  'sec-fetch-site': 'same-origin',
  'user-agent': 'Testbrowser/1.0',
  'x-forwarded-for': '10.0.0.1, 8.8.4.4',
}

function request(body: unknown = view, changed: Record<string, null | string> = {}) {
  const sent = new Headers(headers)

  for (const [name, value] of Object.entries(changed)) {
    if (value === null) {
      sent.delete(name)
    } else {
      sent.set(name, value)
    }
  }

  return new Request('http://127.0.0.1/stats', {
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: sent,
    method: 'POST',
  })
}

const arrived = (count: number) => vi.waitFor(() => expect(calls).toHaveLength(count))

/** Gives a call that shouldn't come the time to come. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 100))

describe('POST /stats', () => {
  it('passes a view on to GoatCounter, with the address and the browser of the visitor, and no language', async () => {
    const response = await createStatsHandler()(request())

    expect(response.status).toBe(204)
    expect(response.body).toBeNull()
    await arrived(1)
    expect(calls[0]?.url).toBe('/api/v0/count')
    expect(calls[0]?.headers.authorization).toBe('Bearer made-up-key')
    expect(calls[0]?.body).toEqual({
      hits: [
        {
          ip: '8.8.4.4',
          path: '/wedstrijden',
          ref: 'https://example.org/een',
          size: '390',
          title: 'Wedstrijden',
          user_agent: 'Testbrowser/1.0',
        },
      ],
    })
    expect(goatCounterRefuses(calls[0]?.body)).toBe(false)
  })

  it('cuts off a browser name that is longer than GoatCounter takes', async () => {
    await createStatsHandler()(request(view, { 'user-agent': 'a'.repeat(600) }))
    await arrived(1)

    expect(calls[0]?.body.hits[0]?.['user_agent']).toBe('a'.repeat(512))
    expect(goatCounterRefuses(calls[0]?.body)).toBe(false)
  })

  it('passes on no title of a search page, which holds what was typed', async () => {
    await createStatsHandler()(request({ ...view, path: '/nieuws/zoeken', title: 'Zoeken: iets' }))
    await arrived(1)

    expect(calls[0]?.body.hits[0]).toMatchObject({ path: '/nieuws/zoeken', title: '' })
  })

  it('does nothing without settings', async () => {
    const { GOATCOUNTER_URL } = process.env
    vi.stubEnv('GOATCOUNTER_URL', '')
    vi.stubEnv('GOATCOUNTER_TOKEN', '')
    const fetched = vi.spyOn(globalThis, 'fetch')

    const response = await createStatsHandler()(request())

    expect(GOATCOUNTER_URL).toBeDefined()
    expect(response.status).toBe(204)
    await settle()
    expect(fetched).not.toHaveBeenCalled()
    expect(calls).toEqual([])
  })

  it.each([
    ['another origin', { origin: 'https://example.org' }],
    ['no origin', { origin: null }],
    ['a request from another site', { 'sec-fetch-site': 'cross-site' }],
  ])('refuses %s', async (_, changed) => {
    const response = await createStatsHandler()(request(view, changed))

    expect(response.status).toBe(403)
    await settle()
    expect(calls).toEqual([])
  })

  it('takes a browser that sends no Sec-Fetch-Site', async () => {
    await createStatsHandler()(request(view, { 'sec-fetch-site': null }))
    await arrived(1)
  })

  it('goes by the host that the server before the app passes on', async () => {
    await createStatsHandler()(request(view, { host: '127.0.0.1:3000', 'x-forwarded-host': 'acc.sc.heerenveen.org' }))
    await arrived(1)
  })

  it.each<Record<string, string>>([{ dnt: '1' }, { 'sec-gpc': '1' }])('passes nothing on with %o', async (changed) => {
    const response = await createStatsHandler()(request(view, changed))

    expect(response.status).toBe(204)
    await settle()
    expect(calls).toEqual([])
  })

  it('refuses a body that is too large', async () => {
    const response = await createStatsHandler()(request('x'.repeat(bodyLimit + 1)))

    expect(response.status).toBe(413)
  })

  it.each([
    ['no JSON', 'geen json'],
    ['no object', '1'],
    ['an extra field', { ...view, account: 'x' }],
    ['a path without a slash', { ...view, path: 'wedstrijden' }],
    ['a path with a query', { ...view, path: '/contact?onderwerp=x' }],
    ['a path with other characters', { ...view, path: '/<script>' }],
    ['a long path', { ...view, path: `/${'a'.repeat(200)}` }],
    ['the admin', { ...view, path: '/beheer/wedstrijden' }],
    ['a personal page of Fans', { ...view, path: '/fans/mijn-account' }],
    ['a long title', { ...view, title: 'a'.repeat(201) }],
    ['a referrer that is no web address', { ...view, referrer: 'javascript:alert(1)' }],
    ['a long referrer', { ...view, referrer: `https://example.org/${'a'.repeat(500)}` }],
    ['a width with a fraction', { ...view, width: 390.5 }],
    ['a width out of range', { ...view, width: 100_000 }],
  ])('refuses %s', async (_, body) => {
    const response = await createStatsHandler()(request(body))

    expect(response.status).toBe(400)
    await settle()
    expect(calls).toEqual([])
  })

  it.each<[string, Record<string, null | string>]>([
    ['no address', { 'x-forwarded-for': null }],
    ['a private address last', { 'x-forwarded-for': '8.8.4.4, 192.168.1.4' }],
    ['no browser name', { 'user-agent': null }],
  ])('passes nothing on with %s', async (_, changed) => {
    const response = await createStatsHandler()(request(view, changed))

    expect(response.status).toBe(204)
    await settle()
    expect(calls).toEqual([])
  })

  it('answers at once when GoatCounter does not, and gives up after the time-out without trying again', async () => {
    answers = false
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const started = Date.now()

    const response = await createStatsHandler()(request())

    expect(response.status).toBe(204)
    expect(Date.now() - started).toBeLessThan(goatCounterTimeout)
    await vi.waitFor(() => expect(logged).toHaveBeenCalledTimes(1), { timeout: goatCounterTimeout + 2000 })
    expect(Date.now() - started).toBeGreaterThanOrEqual(goatCounterTimeout - 100)
    expect(calls).toHaveLength(1)
  }, 10_000)

  it.each([
    [404, 'Could not count a page view: GoatCounter answered 404, check GOATCOUNTER_URL and GOATCOUNTER_TOKEN.'],
    [429, 'Could not count a page view: GoatCounter answered 429.'],
  ])('logs one line with only the status for a %s, once a minute', async (code, line) => {
    status = code
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const handle = createStatsHandler()

    await handle(request())
    await handle(request())
    await arrived(2)
    await settle()

    expect(logged.mock.calls).toEqual([[line]])
  })

  it('passes on at most the limit of one address a minute, and others still pass', async () => {
    const handle = createStatsHandler()

    for (let index = 0; index < limits.perAddress + 5; index += 1) {
      await handle(request())
      // One at a time, so the limit of calls at once stays out of it.
      await vi.waitFor(() => expect(calls.length).toBe(Math.min(index + 1, limits.perAddress)))
    }

    await settle()
    expect(calls).toHaveLength(limits.perAddress)
    await handle(request(view, { 'x-forwarded-for': '9.9.9.9' }))
    await arrived(limits.perAddress + 1)
  }, 30_000)

  it('passes on at most the limit of all addresses together a minute', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 202 }))
    const handle = createStatsHandler()

    for (let index = 0; index < limits.together + 5; index += 1) {
      await handle(request(view, { 'x-forwarded-for': `9.9.${Math.floor(index / 250)}.${index % 250}` }))
      // Lets the call finish, so the limit of calls at once stays out of it.
      await new Promise((resolve) => setImmediate(resolve))
    }

    expect(fetch).toHaveBeenCalledTimes(limits.together)
  })

  it('makes at most the limit of calls at once', async () => {
    answers = false
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const handle = createStatsHandler()

    for (let index = 0; index < limits.atOnce + 5; index += 1) {
      await handle(request())
    }

    await arrived(limits.atOnce)
    await settle()
    expect(calls).toHaveLength(limits.atOnce)
  })
})

describe('the fake GoatCounter', () => {
  const hit = { ip: '8.8.4.4', path: '/', ref: '', size: '390', title: '', user_agent: 'Testbrowser/1.0' }

  it('takes a view as GoatCounter does', () => {
    expect(goatCounterRefuses({ hits: [hit] })).toBe(false)
  })

  it.each([
    ['a width in a list', { size: [390] }],
    ['a width as a number', { size: 390 }],
    ['a long browser name', { user_agent: 'a'.repeat(513) }],
    ['no browser name', { user_agent: '' }],
    ['no address', { ip: '' }],
    ['an unknown field', { account: 'x' }],
  ])('refuses %s', (_, changed) => {
    expect(goatCounterRefuses({ hits: [{ ...hit, ...changed }] })).toBe(true)
  })
})

describe('visitorAddress', () => {
  it.each([
    ['8.8.4.4', '8.8.4.4'],
    ['1.2.3.4, 9.9.9.9', '9.9.9.9'],
    ['2a02:a440::1', '2a02:a440::1'],
    ['::ffff:8.8.4.4', '::ffff:8.8.4.4'],
  ])('takes the last public address of %s', (header, address) => {
    expect(visitorAddress(header)).toBe(address)
  })

  it.each([
    null,
    '',
    'onbekend',
    '127.0.0.1',
    '10.1.2.3',
    '172.20.0.1',
    '192.168.0.1',
    '169.254.1.1',
    '100.64.0.1',
    '::1',
    'fd00::1',
    'fe80::1',
    '::ffff:10.0.0.1',
    '8.8.4.4, 127.0.0.1',
  ])('takes nothing of %s', (header) => {
    expect(visitorAddress(header)).toBeUndefined()
  })
})
