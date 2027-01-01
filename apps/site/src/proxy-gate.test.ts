import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as access from './beheer/access'

import { gateHeader, hasAccess } from './beheer/access'
import { proxy } from './proxy'

vi.mock('./beheer/access', async (original) => ({
  ...(await original<typeof access>()),
  hasAccess: vi.fn(),
}))
vi.mock('./database', () => ({ getDatabase: () => ({ db: {} }) }))

const origin = 'https://acc.sc.heerenveen.org'

/** The proxy's answer to a request, with a cookie of a pass when `token` is given. */
function ask(path: string, { headers = {}, token }: { headers?: Record<string, string>; token?: string } = {}) {
  return proxy(
    new NextRequest(new URL(path, origin), {
      headers: { ...headers, ...(token === undefined ? {} : { cookie: `toegang=${token}` }) },
    }),
  )
}

/** Where the proxy sends the request instead, when it does. */
const rewrittenTo = (response: Response) => {
  const address = response.headers.get('x-middleware-rewrite')

  return address === null ? null : new URL(address)
}

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'acceptance')
  vi.stubEnv('ACCESS_GATE', '')
  vi.mocked(hasAccess).mockReset().mockResolvedValue(false)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('the gate of acceptance', () => {
  it.each(['/', '/spelers', '/beheer', '/beheer/accounts', '/sitemap.xml', '/updates/feed.xml', '/share-image.png'])(
    'shows %s without a pass as the page of the gate, with status 403, noindex and no-store',
    async (path) => {
      const response = await ask(path)

      expect(response.status).toBe(403)
      expect(rewrittenTo(response)?.pathname).toBe('/toegang')
      expect(rewrittenTo(response)?.searchParams.get('terug')).toBe(path)
      expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
      expect(response.headers.get('Cache-Control')).toBe('no-store')
      expect(response.headers.get(`x-middleware-request-${gateHeader}`)).toBe('1')
    },
  )

  it.each(['POST', 'PUT', 'DELETE'])('answers %s without a pass itself, so nothing of Next.js runs', async (method) => {
    const response = await proxy(
      new NextRequest(new URL('/fans/inloggen', origin), { headers: { 'Next-Action': 'abc' }, method }),
    )

    expect(response.status).toBe(403)
    expect(rewrittenTo(response)).toBeNull()
    expect(response.headers.get('x-middleware-next')).toBeNull()
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(await response.text()).toBe('Alleen voor de redactie.')
  })

  it('keeps the query of the page for after the login, and the query of the gate for the gate', async () => {
    expect(rewrittenTo(await ask('/wedstrijden?seizoen=2003-04'))?.searchParams.get('terug')).toBe(
      '/wedstrijden?seizoen=2003-04',
    )
    expect(rewrittenTo(await ask('/toegang?fout=ongeldig&terug=%2Fspelers'))?.search).toBe(
      '?fout=ongeldig&terug=%2Fspelers',
    )
  })

  it.each([
    '/beheer/inloggen',
    '/beheer/inloggen/bevestigen?token=x',
    '/beheer/inloggen/verstuurd?ref=x',
    '/toegang/aanvragen',
    '/gezondheid',
    '/robots.txt',
    '/_next/static/chunks/app.js',
    '/theme.js',
    '/icon.svg',
    '/favicon.ico',
    '/manifest.webmanifest',
  ])('leaves %s open', async (path) => {
    const response = await ask(path)

    expect(response.status).toBe(200)
    expect(rewrittenTo(response)).toBeNull()
    expect(hasAccess).not.toHaveBeenCalled()
  })

  it.each(['/beheer/inloggen-anders', '/gezondheid/meer', '/_next/image', '/_next/staticx'])(
    'keeps %s closed',
    async (path) => {
      expect((await ask(path)).status).toBe(403)
    },
  )

  it('lets a browser with a valid pass through, and asks the database about its token', async () => {
    vi.mocked(hasAccess).mockResolvedValue(true)

    const response = await ask('/spelers', { token: 'abc' })

    expect(response.status).toBe(200)
    expect(rewrittenTo(response)).toBeNull()
    expect(hasAccess).toHaveBeenCalledWith({}, 'abc')
  })

  it('keeps out a browser with a token that does not work, and when the database gives no answer', async () => {
    expect((await ask('/spelers', { token: 'abc' })).status).toBe(403)

    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(hasAccess).mockRejectedValue(new Error('down'))

    expect((await ask('/spelers', { token: 'abc' })).status).toBe(403)
  })

  it('takes away the header of the gate that a visitor sends', async () => {
    const response = await ask('/beheer/inloggen', { headers: { [gateHeader]: '1' } })

    expect(response.headers.get('x-middleware-override-headers')).not.toBeNull()
    expect(response.headers.get(`x-middleware-request-${gateHeader}`)).toBeNull()
  })

  it.each([
    ['production', ''],
    ['production', 'on'],
    ['local', ''],
    ['local', 'on'],
    ['acceptance', 'off'],
  ])('is not there on %s with ACCESS_GATE "%s"', async (siteEnv, gate) => {
    vi.stubEnv('SITE_ENV', siteEnv)
    vi.stubEnv('ACCESS_GATE', gate)

    for (const path of ['/', '/spelers', '/beheer', '/sitemap.xml']) {
      const response = await ask(path, { token: 'abc' })

      expect(response.status, path).toBe(200)
      expect(rewrittenTo(response), path).toBeNull()
    }

    expect(hasAccess).not.toHaveBeenCalled()
  })
})
