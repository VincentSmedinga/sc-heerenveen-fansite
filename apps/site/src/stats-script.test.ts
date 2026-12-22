// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { uncountedPaths } from './stats-paths'

// public/stats.js is a classic script, so it runs here as the text it is.
const script = readFileSync(path.join(import.meta.dirname, '../public/stats.js'), 'utf8')
const run = () => new Function(script)()

const beacon = vi.fn<(url: string, data: string) => boolean>(() => true)
const sent = () => beacon.mock.calls.map(([url, data]) => ({ url, view: JSON.parse(data) }))

const set = (target: object, name: string, value: unknown) =>
  Object.defineProperty(target, name, { configurable: true, value })

beforeEach(() => {
  beacon.mockClear()
  set(navigator, 'sendBeacon', beacon)
  set(screen, 'width', 390)
  document.title = 'Wedstrijden'
  history.replaceState(null, '', '/wedstrijden?seizoen=2024-25#standen')
})

afterEach(() => {
  set(navigator, 'doNotTrack', null)
  set(window, 'doNotTrack', null)
  set(navigator, 'globalPrivacyControl', false)
  set(document, 'referrer', '')
  set(document, 'prerendering', false)
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('public/stats.js', () => {
  it('has the same list of pages that are never counted as the server', () => {
    const list = /const uncounted = \[([^\]]*)\]/.exec(script)?.[1] ?? ''

    expect([...list.matchAll(/'([^']*)'/g)].map(([, path]) => path)).toEqual([...uncountedPaths])
  })

  it('sends the path without the query, the title, the referrer and the width of the screen, and no more', () => {
    set(document, 'referrer', 'https://example.org/zoek?q=heerenveen#top')

    run()

    expect(sent()).toEqual([
      {
        url: '/stats',
        view: { path: '/wedstrijden', referrer: 'https://example.org/zoek', title: 'Wedstrijden', width: 390 },
      },
    ])
  })

  it.each(['/nieuws/zoeken', '/spelers/zoeken', '/wedstrijden/zoeken'])(
    'sends no title on %s, where the title holds what was typed',
    (path) => {
      history.replaceState(null, '', `${path}?q=iets`)
      document.title = 'Zoeken: iets'

      run()

      expect(sent()[0]?.view).toMatchObject({ path, title: '' })
    },
  )

  it('cuts a long title', () => {
    document.title = 'a'.repeat(300)

    run()

    expect(sent()[0]?.view.title).toHaveLength(200)
  })

  it.each([
    ['nothing', ''],
    ['an app', 'android-app://example.org'],
    ['a page of ours that is never counted', `${location.origin}/fans/inloggen/bevestigen?code=x`],
  ])('sends no referrer for %s', (_, referrer) => {
    set(document, 'referrer', referrer)

    run()

    expect(sent()[0]?.view.referrer).toBe('')
  })

  it.each([
    ['Do Not Track of the navigator', navigator, 'doNotTrack', '1'],
    ['Do Not Track of the window', window, 'doNotTrack', '1'],
    ['Global Privacy Control', navigator, 'globalPrivacyControl', true],
  ])('sends nothing with %s', (_, target, name, value) => {
    set(target, name, value)

    run()

    expect(beacon).not.toHaveBeenCalled()
  })

  it.each([...uncountedPaths, ...uncountedPaths.map((path) => `${path}/iets`)])('sends nothing on %s', (path) => {
    history.replaceState(null, '', path)

    run()

    expect(beacon).not.toHaveBeenCalled()
  })

  it.each(['/fans', '/fans/foarsizzing', '/fans/mijn-accounts', '/beheerder'])('counts %s', (path) => {
    history.replaceState(null, '', path)

    run()

    expect(sent()[0]?.view.path).toBe(path)
  })

  it('sends nothing on the error page and on "niet gevonden", which carry a mark', () => {
    document.body.innerHTML = '<span data-uncounted hidden></span>'

    run()

    expect(beacon).not.toHaveBeenCalled()
  })

  it('sends nothing when the browser says the request failed', () => {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ responseStatus: 404 } as unknown as PerformanceEntry])

    run()

    expect(beacon).not.toHaveBeenCalled()
  })

  it('waits for a page that is loaded in advance until the visitor opens it, and counts it once', () => {
    set(document, 'prerendering', true)

    run()

    expect(beacon).not.toHaveBeenCalled()
    set(document, 'prerendering', false)
    document.dispatchEvent(new Event('prerenderingchange'))
    document.dispatchEvent(new Event('prerenderingchange'))

    expect(beacon).toHaveBeenCalledTimes(1)
  })

  it('names no other domain', () => {
    expect(script).not.toMatch(/https?:\/\//)
  })
})
