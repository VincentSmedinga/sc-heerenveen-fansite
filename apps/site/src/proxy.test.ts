import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { config, contentSecurityPolicy, isAdminPath, isFansPath, proxy as proxyOf } from './proxy'

/** The proxy's answer to a request for a path of the site. */
const proxy = (path = '/') => proxyOf(new NextRequest(new URL(path, 'http://localhost:3000')))

// The gate of acceptance is off here; proxy-gate.test.ts tests it.
beforeEach(() => {
  vi.stubEnv('ACCESS_GATE', 'off')
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('proxy', () => {
  it.each(['local', 'acceptance'])('keeps search engines out on %s', async (siteEnv) => {
    vi.stubEnv('SITE_ENV', siteEnv)

    expect((await proxy()).headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
  })

  it('leaves the header off on production', async () => {
    vi.stubEnv('SITE_ENV', 'production')

    expect((await proxy()).headers.get('X-Robots-Tag')).toBeNull()
  })

  it('keeps search engines out of every answer on production while NOINDEX is on', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    vi.stubEnv('NOINDEX', 'on')

    for (const path of ['/', '/sitemap.xml', '/feed.xml', '/_next/static/chunks/app.js', '/fans/fankwis', '/beheer']) {
      expect((await proxy(path)).headers.get('X-Robots-Tag'), path).toBe('noindex, nofollow')
    }
  })

  it.each(['local', 'acceptance', 'production'])('sends the Content Security Policy on %s', async (siteEnv) => {
    vi.stubEnv('SITE_ENV', siteEnv)

    expect((await proxy()).headers.get('Content-Security-Policy')).toBe(contentSecurityPolicy)
  })

  it('lets a page load from our own server only, with the inline scripts and styles of Next.js and images as data', async () => {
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
    async (siteEnv) => {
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
        const { headers } = await proxy(path)

        expect(headers.get('X-Frame-Options'), path).toBe('DENY')
        expect(headers.get('Cross-Origin-Opener-Policy'), path).toBe('same-origin')
        expect(headers.get('Content-Security-Policy'), path).toContain("frame-ancestors 'none'")
      }
    },
  )

  it.each(['local', 'acceptance', 'production'])(
    'keeps the admin out of search engines and caches on %s',
    async (siteEnv) => {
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
        const { headers } = await proxy(path)

        expect(headers.get('X-Robots-Tag'), path).toBe('noindex, nofollow')
        expect(headers.get('Cache-Control'), path).toBe('no-store')
        expect(headers.get('Referrer-Policy'), path).toBe('same-origin')
        expect(headers.get('Content-Security-Policy'), path).toBe(contentSecurityPolicy)
      }
    },
  )

  it.each(['/fans', '/fans/', '/fans/aanmelden', '/fans/fankwis', '/fans/fankwis/2003-05'])(
    'keeps %s out of every cache and sends a referrer only to our own pages, and leaves it open to search engines',
    async (path) => {
      vi.stubEnv('SITE_ENV', 'production')
      const { headers } = await proxy(path)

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
  ])('keeps %s out of search engines on production too', async (path) => {
    vi.stubEnv('SITE_ENV', 'production')
    const { headers } = await proxy(path)

    expect(headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
    expect(headers.get('Cache-Control')).toBe('no-store')
  })

  it('does not treat /fansite as part of Fans', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    expect(isFansPath('/fansite')).toBe(false)
    expect((await proxy('/fansite')).headers.get('Cache-Control')).toBeNull()
  })

  it('leaves the rest of the site on production without those headers', async () => {
    vi.stubEnv('SITE_ENV', 'production')

    for (const path of ['/', '/beheerder', '/bronnen', '/over-ons/beheer']) {
      const { headers } = await proxy(path)

      expect(headers.get('X-Robots-Tag'), path).toBeNull()
      expect(headers.get('Cache-Control'), path).toBeNull()
      expect(headers.get('Referrer-Policy'), path).toBeNull()
    }
  })

  it('knows the admin by its path, and /beheerder is not under it', async () => {
    expect(['/beheer', '/beheer/', '/beheer/x', '/beheerder', '/', '/x/beheer'].map(isAdminPath)).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
    ])
  })

  it('gives the service worker and the page it keeps the same headers as every page (#1928)', async () => {
    vi.stubEnv('SITE_ENV', 'production')

    for (const path of ['/sw.js', '/offline.html']) {
      const { headers } = await proxy(path)

      // Without worker-src, script-src 'self' is the rule for the worker, and it allows /sw.js.
      expect(headers.get('Content-Security-Policy'), path).toBe(contentSecurityPolicy)
      expect(contentSecurityPolicy, path).not.toContain('worker-src')
      expect(headers.get('X-Frame-Options'), path).toBe('DENY')
      expect(headers.get('Cross-Origin-Opener-Policy'), path).toBe('same-origin')
    }
  })

  it('runs for every path', async () => {
    expect(config.matcher).toBe('/:path*')
  })
})
