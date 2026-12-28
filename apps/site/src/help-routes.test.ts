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
    '/',
    '/nieuws',
    '/nieuws/podcasts',
    '/nieuws/zoeken',
    '/redactie',
    '/redactie/een-artikel',
    '/bronnen',
    '/over-ons',
    '/privacy',
    '/toegankelijkheid',
    '/updates',
  ])('has no page for %s', (path) => {
    expect(helpRouteOf(path)).toBeUndefined()
  })

  it.each([
    ['/wedstrijden/beker', 'static'],
    ['/spelers/doelpunten', 'static'],
    ['/wedstrijden/2004-05', 'season'],
    ['/wedstrijden/beker/2004-05', 'season'],
    ['/wedstrijden/europa/2004-05', 'season'],
    ['/spelers/2005-06', 'season'],
    ['/spelers/speeltijd/2004-05/alle-spelers', 'season'],
    ['/wedstrijden/2026-27/2026-11-01-fc-twente', 'match'],
    ['/wedstrijden/2026-27/2026-11-01-fc-twente/tribune', 'match-stories'],
    ['/spelers/jan-de-vries', 'player'],
    ['/spelers/jan-de-vries/de-nul', 'player-list'],
    ['/spelers/jan-de-vries/cijfers', 'player-list'],
    ['/spelers/jan-de-vries/tribune', 'player-stories'],
    ['/tegenstanders/ado-den-haag', 'club'],
    ['/tegenstanders/ado-den-haag/doelpuntenmakers', 'club-scorers'],
    ['/tegenstanders/ado-den-haag/uitslagen', 'club-scores'],
  ])('reads %s as a %s', (path, kind) => {
    expect(helpRouteOf(path)?.kind).toBe(kind)
  })

  // Reads the folders of the app, so a new page of Wedstrijden, Spelers or Tegenstanders
  // doesn't silently lack the line, and no other page gets it.
  it('knows every page of Wedstrijden, Spelers and Tegenstanders, and no other', () => {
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

    const ofSections = routes.filter((path) => /^\/(wedstrijden|spelers|tegenstanders)(\/|$)/.test(path))

    expect(ofSections.length).toBeGreaterThan(30)
    expect(ofSections.filter((path) => helpRouteOf(path) === undefined)).toEqual([])
    expect(routes.filter((path) => !ofSections.includes(path) && helpRouteOf(path) !== undefined)).toEqual([])
  })
})
