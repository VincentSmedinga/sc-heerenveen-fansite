import { afterEach, describe, expect, it, vi } from 'vitest'

import robots from './robots'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('robots', () => {
  it.each(['local', 'acceptance'])('refuses only the admin on %s, and points to no sitemap', (siteEnv) => {
    vi.stubEnv('SITE_ENV', siteEnv)

    expect(robots()).toEqual({ rules: { disallow: ['/beheer'], userAgent: '*' } })
  })

  it('allows everything on production except the admin and the pages under /fans/ without the Fankwis and Fan ’e tribune, and points to the sitemap', () => {
    vi.stubEnv('SITE_ENV', 'production')

    expect(robots()).toEqual({
      rules: { allow: ['/', '/fans/fankwis', '/fans/fan-e-tribune'], disallow: ['/beheer', '/fans/'], userAgent: '*' },
      sitemap: 'https://sc.heerenveen.org/sitemap.xml',
    })
  })

  it('refuses only the admin on production while NOINDEX is on, and points to no sitemap', () => {
    vi.stubEnv('SITE_ENV', 'production')
    vi.stubEnv('NOINDEX', 'on')

    expect(robots()).toEqual({ rules: { disallow: ['/beheer'], userAgent: '*' } })
  })

  it.each(['local', 'acceptance', 'production'])('refuses /beheer on %s', (siteEnv) => {
    vi.stubEnv('SITE_ENV', siteEnv)

    expect([robots().rules].flat().flatMap((rule) => rule.disallow ?? [])).toContain('/beheer')
  })
})
