import { type NextFetchEvent, NextRequest } from 'next/server'
import { type AddressInfo, createServer, type Socket } from 'node:net'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { config, contentSecurityPolicy, isAdminPath, isFansPath, proxy as proxyOf } from './proxy'

/** The proxy's answer to a request for a path of the site. */
const proxy = (path = '/') => proxyOf(new NextRequest(new URL(path, 'http://localhost:3000')))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('proxy', () => {
  it.each(['local', 'acceptance'])('keeps search engines out on %s', (siteEnv) => {
    vi.stubEnv('SITE_ENV', siteEnv)

    expect(proxy().headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
  })

  it('leaves the header off on production', () => {
    vi.stubEnv('SITE_ENV', 'production')

    expect(proxy().headers.get('X-Robots-Tag')).toBeNull()
  })

  it.each(['local', 'acceptance', 'production'])('sends the Content Security Policy on %s', (siteEnv) => {
    vi.stubEnv('SITE_ENV', siteEnv)

    expect(proxy().headers.get('Content-Security-Policy')).toBe(contentSecurityPolicy)
  })

  it('lets a page load from our own server only, with the inline scripts and styles of Next.js and images as data', () => {
    const directives = new Map(
      contentSecurityPolicy.split('; ').map((directive) => {
        const [name, ...sources] = directive.split(' ')

        return [name, sources.join(' ')]
      }),
    )

    expect(Object.fromEntries(directives)).toEqual({
      'base-uri': "'self'",
      'connect-src': "'self'",
      'default-src': "'self'",
      'font-src': "'self'",
      'form-action': "'self'",
      'frame-ancestors': "'none'",
      'frame-src': "'self'",
      'img-src': "'self' data:",
      'script-src': "'self' 'unsafe-inline'",
      'style-src': "'self' 'unsafe-inline'",
    })
  })

  it.each(['local', 'acceptance', 'production'])(
    'keeps every page out of frames and out of the windows of other sites on %s',
    (siteEnv) => {
      vi.stubEnv('SITE_ENV', siteEnv)

      for (const path of [
        '/',
        '/bronnen',
        '/_next/static/chunks/app.js',
        '/bestaat-niet',
        '/feed.xml',
        '/beheer',
        '/beheer/inloggen',
      ]) {
        const { headers } = proxy(path)

        expect(headers.get('X-Frame-Options'), path).toBe('DENY')
        expect(headers.get('Cross-Origin-Opener-Policy'), path).toBe('same-origin')
        expect(headers.get('Content-Security-Policy'), path).toContain("frame-ancestors 'none'")
      }
    },
  )

  it.each(['local', 'acceptance', 'production'])(
    'keeps the admin out of search engines and caches on %s',
    (siteEnv) => {
      vi.stubEnv('SITE_ENV', siteEnv)

      for (const path of [
        '/beheer',
        '/beheer/',
        '/beheer/inloggen',
        '/beheer/inloggen/bevestigen?token=abc',
        '/beheer/ergens/diep',
        '/beheer/artikelen',
        '/beheer/artikelen/12/versies/3',
        '/beheer/artikelen/12/voorbeeld',
      ]) {
        const { headers } = proxy(path)

        expect(headers.get('X-Robots-Tag'), path).toBe('noindex, nofollow')
        expect(headers.get('Cache-Control'), path).toBe('no-store')
        expect(headers.get('Referrer-Policy'), path).toBe('same-origin')
        expect(headers.get('Content-Security-Policy'), path).toBe(contentSecurityPolicy)
      }
    },
  )

  it.each(['/fans', '/fans/', '/fans/aanmelden', '/fans/fankwis', '/fans/fankwis/2003-05'])(
    'keeps %s out of every cache and sends a referrer only to our own pages, and leaves it open to search engines',
    (path) => {
      vi.stubEnv('SITE_ENV', 'production')
      const { headers } = proxy(path)

      expect(headers.get('Cache-Control')).toBe('no-store')
      expect(headers.get('Referrer-Policy')).toBe('same-origin')
      expect(headers.get('X-Robots-Tag')).toBeNull()
    },
  )

  it.each([
    '/fans/herinnering/uitzetten',
    '/fans/mijn-account',
    '/fans/mijn-account/schermnaam',
    '/fans/mijn-account/e-mailadres/verstuurd',
    '/fans/foarsizzing',
    '/fans/utblinker',
  ])('keeps %s out of search engines on production too', (path) => {
    vi.stubEnv('SITE_ENV', 'production')
    const { headers } = proxy(path)

    expect(headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
    expect(headers.get('Cache-Control')).toBe('no-store')
  })

  it('does not treat /fansite as part of Fans', () => {
    vi.stubEnv('SITE_ENV', 'production')
    expect(isFansPath('/fansite')).toBe(false)
    expect(proxy('/fansite').headers.get('Cache-Control')).toBeNull()
  })

  it('leaves the rest of the site on production without those headers', () => {
    vi.stubEnv('SITE_ENV', 'production')

    for (const path of ['/', '/beheerder', '/bronnen', '/over-ons/beheer']) {
      const { headers } = proxy(path)

      expect(headers.get('X-Robots-Tag'), path).toBeNull()
      expect(headers.get('Cache-Control'), path).toBeNull()
      expect(headers.get('Referrer-Policy'), path).toBeNull()
    }
  })

  it('knows the admin by its path, and /beheerder is not under it', () => {
    expect(['/beheer', '/beheer/', '/beheer/x', '/beheerder', '/', '/x/beheer'].map(isAdminPath)).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
    ])
  })

  it('counts a visit in the background and answers like before, also when the database does not answer', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const waitUntil = vi.fn()
    const request = new NextRequest(new URL('/privacy', 'http://localhost:3000'), {
      headers: {
        accept: 'text/html',
        'user-agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0',
        'x-forwarded-for': '203.0.113.7',
      },
    })

    // Nothing listens on port 1, so the connection is refused.
    vi.stubEnv('SITE_ENV', 'production')
    vi.stubEnv('DATABASE_URL', 'mysql://nobody:secret@127.0.0.1:1/fansite')

    const response = proxyOf(request, { waitUntil } as unknown as NextFetchEvent)

    expect(response.headers.get('Content-Security-Policy')).toBe(contentSecurityPolicy)
    expect(waitUntil).toHaveBeenCalledOnce()
    // The counting ends without an error, and the log says what went wrong, without the
    // address of the visitor.
    await expect(waitUntil.mock.calls[0]?.[0]).resolves.toBeUndefined()
    expect(error).toHaveBeenCalledOnce()
    expect(String(error.mock.calls[0]?.[0])).not.toContain('203.0.113.7')
    error.mockRestore()
  })

  it('comes back before the counter is done, while the database does not answer at all', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const waitUntil = vi.fn()
    // A server that accepts the connection and never answers, like a database that is stuck.
    const sockets = new Set<Socket>()
    const server = createServer((socket) => {
      sockets.add(socket)
    })

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))

    const { port } = server.address() as AddressInfo

    vi.stubEnv('SITE_ENV', 'local')
    vi.stubEnv('DATABASE_URL', `mysql://nobody:secret@127.0.0.1:${port}/fansite`)
    vi.stubEnv('DATABASE_CONNECT_TIMEOUT_MS', '300')
    // The log of a failure keeps to one line a minute, and an earlier test has used it.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.now() + 120_000)

    try {
      const response = proxyOf(
        new NextRequest(new URL('/privacy', 'http://localhost:3000'), {
          headers: {
            accept: 'text/html',
            'accept-language': 'nl',
            'user-agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0',
          },
        }),
        { waitUntil } as unknown as NextFetchEvent,
      )
      const pending = Symbol('pending')

      expect(response.headers.get('Content-Security-Policy')).toBe(contentSecurityPolicy)
      expect(waitUntil).toHaveBeenCalledOnce()
      // Some time later, with the database still silent, the counter has not finished.
      await new Promise((resolve) => setTimeout(resolve, 100))
      await expect(Promise.race([waitUntil.mock.calls[0]?.[0], Promise.resolve(pending)])).resolves.toBe(pending)

      // The counter gives up at the time-out for connecting, and the log says why.
      await waitUntil.mock.calls[0]?.[0]
      expect(error).toHaveBeenCalledOnce()
    } finally {
      for (const socket of sockets) {
        socket.destroy()
      }

      server.close()
      vi.useRealTimers()
    }
  })

  it('gives the service worker and the page it keeps the same headers as every page (#1928)', () => {
    vi.stubEnv('SITE_ENV', 'production')

    for (const path of ['/sw.js', '/offline.html']) {
      const { headers } = proxy(path)

      // Without worker-src, script-src 'self' is the rule for the worker, and it allows /sw.js.
      expect(headers.get('Content-Security-Policy'), path).toBe(contentSecurityPolicy)
      expect(contentSecurityPolicy, path).not.toContain('worker-src')
      expect(headers.get('X-Frame-Options'), path).toBe('DENY')
      expect(headers.get('Cross-Origin-Opener-Policy'), path).toBe('same-origin')
    }
  })

  it('runs for every path', () => {
    expect(config.matcher).toBe('/:path*')
  })
})
