import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { helpRouteOf, parsePagePath } from './help-routes'

describe('parsePagePath', () => {
  it.each(['/', '/wedstrijden', '/spelers/jan-de-vries', '/wedstrijden/2026-27/2026-11-01-fc-twente'])(
    'keeps %s',
    (path) => {
      expect(parsePagePath(path)).toBe(path)
    },
  )

  it.each([
    'https://example.org/spelers',
    '//example.org',
    '//example.org/spelers',
    '\\\\example.org',
    '/\\example.org',
    'spelers',
    '/spelers?x=1',
    '/spelers#x',
    '/spelers/%2e%2e',
    '/spelers/..',
    '/spelers/',
    '/spelers\n/x',
    '/spelers/x\r\nBcc: a@example.org',
    '/Spelers',
    'javascript:alert(1)',
    `/${'a'.repeat(200)}`,
    '',
  ])('refuses %j', (value) => {
    expect(parsePagePath(value)).toBeUndefined()
  })

  it.each([undefined, null, ['/spelers'], 1])('refuses the value %j that is no text', (value) => {
    expect(parsePagePath(value)).toBeUndefined()
  })
})

describe('helpRouteOf', () => {
  it.each([
    '/beheer',
    '/beheer/wedstrijden',
    '/fans',
    '/fans/fankwis',
    '/contact',
    '/contact/verstuurd',
    '/meehelpen',
    '/meehelpen/verstuurd',
    '/bestaat-niet',
    '/wedstrijden/onzin',
    '/wedstrijden/kies',
    '/spelers/doelpunten/onzin',
    '/spelers/speeltijd/doelpunten',
    '/stats',
    '/updates/feed.xml',
  ])('has no page for %s', (path) => {
    expect(helpRouteOf(path)).toBeUndefined()
  })

  it.each([
    ['/', 'static'],
    ['/wedstrijden/beker', 'static'],
    ['/spelers/doelpunten', 'static'],
    ['/wedstrijden/2004-05', 'season'],
    ['/spelers/2005-06', 'season'],
    ['/spelers/speeltijd/2004-05/alle-spelers', 'season'],
    ['/wedstrijden/2026-27/2026-11-01-fc-twente', 'match'],
    ['/wedstrijden/2026-27/2026-11-01-fc-twente/tribune', 'match-stories'],
    ['/spelers/jan-de-vries', 'player'],
    ['/spelers/jan-de-vries/de-nul', 'player-list'],
    ['/spelers/jan-de-vries/tribune', 'player-stories'],
    ['/tegenstanders/ado-den-haag', 'club'],
    ['/tegenstanders/ado-den-haag/doelpuntenmakers', 'club-scorers'],
    ['/redactie/een-artikel', 'article'],
  ])('reads %s as a %s', (path, kind) => {
    expect(helpRouteOf(path)?.kind).toBe(kind)
  })

  // Reads the folders of the app, so a new public page doesn't silently lack the line.
  it('knows every public page of the app', () => {
    const app = join(import.meta.dirname, 'app')
    const examples: Record<string, string> = {
      '[club]': 'testclub',
      '[seizoen]': '2004-05',
      '[slug]': 'een-artikel',
      '[wedstrijd]': '2004-05-01-testclub',
    }
    // Under /spelers/[seizoen] the lists and the stories are of a player.
    const routes = readdirSync(app, { recursive: true })
      .map(String)
      .filter((file) => /(^|\/)page\.tsx$/.test(file) && !/^(@|beheer|fans|contact|meehelpen)/.test(file))
      .map((file) => file.replace(/\/?page\.tsx$/, ''))
      .map((folder) => (/^spelers\/\[seizoen\]\/./.test(folder) ? folder.replace('[seizoen]', 'jan-de-vries') : folder))
      .map((folder) => `/${folder.replace(/\[[a-z]+\]/g, (part) => examples[part] ?? part)}`)

    expect(routes.length).toBeGreaterThan(30)
    expect(routes.filter((path) => helpRouteOf(path) === undefined)).toEqual([])
  })
})
