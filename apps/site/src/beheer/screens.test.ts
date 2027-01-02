import { adminRoles, editorRoles } from '@fansite/db/schema'
import { describe, expect, it } from 'vitest'

import { allRoles, currentScreen, isLoginPage, menuFor, screens, workRoles } from './screens'

describe('the screens of the admin', () => {
  it('knows the roles of the schema', () => {
    expect(allRoles).toEqual(adminRoles)
    expect(workRoles).toEqual(editorRoles)
  })

  const labels = (items: { label: string }[] = []) => items.map(({ label }) => label)

  it('has five groups and no start, with the pages of the current group below', () => {
    const owner = menuFor('owner', '/beheer/stadions', 'Eva')

    expect(labels(owner.first)).toEqual(['Voetbal', 'Redactie', 'Fans', 'Site', 'Account'])
    expect(owner.second?.label).toBe('Voetbal')
    expect(labels(owner.second?.items)).toEqual([
      'Wedstrijden',
      'Spelers',
      'Clubs',
      'Stadions',
      'Scheidsrechters',
      'Gegevens',
    ])
    expect(owner.first.map(({ current }) => current)).toEqual(['section', false, false, false, false])
    expect(owner.second?.items.map(({ current }) => current)).toEqual([false, false, false, true, false, false])
  })

  it('opens the first page of a group, and names Mijn account by the first name', () => {
    const owner = menuFor('owner', '/beheer/mijn-account', 'Eva')

    expect(owner.first.map(({ href }) => href)).toEqual([
      '/beheer/wedstrijden',
      '/beheer/artikelen',
      '/beheer/tribune',
      '/beheer/stand',
      '/beheer/mijn-account',
    ])
    expect(labels(owner.second?.items)).toEqual(['Mijn account (Eva)', 'Accounts'])
    expect(labels(menuFor('owner', '/beheer/accounts', '').second?.items)).toEqual(['Mijn account', 'Accounts'])
  })

  it('has the pages of Redactie and Fans', () => {
    expect(labels(menuFor('editor', '/beheer/berichten', '').second?.items)).toEqual([
      'Artikelen',
      'Berichten',
      'Lezerspost',
    ])

    for (const role of ['owner', 'editor'] as const) {
      expect(labels(menuFor(role, '/beheer/supporters', '').second?.items)).toEqual([
        'Fan ’e tribune',
        'Fankwis',
        'Fanaccounts',
      ])
    }
  })

  it('marks Fans on the pages of the Fankwis, and Fans still opens Fan ’e tribune', () => {
    const editor = menuFor('editor', '/beheer/fantest/4', '')

    expect(editor.second?.label).toBe('Fans')
    expect(editor.first.find(({ label }) => label === 'Fans')).toEqual({
      current: 'section',
      href: '/beheer/tribune',
      label: 'Fans',
    })
  })

  it('has no current item and no second row on the start, and no second row for a group with one page', () => {
    const start = menuFor('owner', '/beheer', 'Eva')

    expect(start.second).toBeUndefined()
    expect(start.first.map(({ current }) => current)).toEqual([false, false, false, false, false])

    const editor = menuFor('editor', '/beheer/mijn-account', 'Eva')

    expect(editor.second).toBeUndefined()
    // The group's link is the page itself then.
    expect(editor.first.at(-1)).toEqual({ current: true, href: '/beheer/mijn-account', label: 'Account' })
  })

  it('gives an author one row with his own screens and no groups', () => {
    const author = menuFor('author', '/beheer/fantest/4', 'Jan')

    expect(author.second).toBeUndefined()
    expect(labels(author.first)).toEqual(['Artikelen', 'Fankwis', 'Mijn account (Jan)'])
    expect(author.first.map(({ current }) => current)).toEqual([false, true, false])
  })

  it('shows Gegevens to the owner and an editor, and not to an author (issue 3061)', () => {
    for (const role of ['owner', 'editor'] as const) {
      expect(labels(menuFor(role, '/beheer/gegevens', '').second?.items)).toContain('Gegevens')
    }

    const author = menuFor('author', '/beheer/gegevens', '')

    expect(labels([...author.first, ...(author.second?.items ?? [])])).not.toContain('Gegevens')
  })

  it('shows an editor no accounts anywhere', () => {
    for (const { href } of screens) {
      const menu = menuFor('editor', href, '')

      expect([...menu.first, ...(menu.second?.items ?? [])].map((item) => item.href)).not.toContain('/beheer/accounts')
    }
  })

  it('has a screen for every role that may open it', () => {
    expect(screens.filter((screen) => !screen.roles.includes('owner'))).toEqual([])
    expect(screens.filter((screen) => screen.roles.includes('author')).map(({ label }) => label)).toEqual([
      'Artikelen',
      'Fankwis',
      'Mijn account',
    ])
  })

  it('has every address once, below /beheer', () => {
    expect(new Set(screens.map(({ href }) => href)).size).toBe(screens.length)
    expect(screens.every(({ href }) => href.startsWith('/beheer/'))).toBe(true)
  })

  it.each([
    ['/beheer/berichten', '/beheer/berichten'],
    ['/beheer/artikelen/nieuw', '/beheer/artikelen'],
    ['/beheer/artikelen/12/versies/3', '/beheer/artikelen'],
    ['/beheer/wedstrijden/2025-26', '/beheer/wedstrijden'],
    ['/beheer/gegevens', '/beheer/gegevens'],
    ['/beheer/wedstrijden/kwaliteit/2005-06', '/beheer/gegevens'],
    ['/beheer/wedstrijden/kwaliteit/formaties', '/beheer/gegevens'],
    ['/beheer/spelers/kwaliteit/personen', '/beheer/gegevens'],
    ['/beheer/spelers/kwaliteit/niet-beschikbaar', '/beheer/gegevens'],
    ['/beheer/clubs/kwaliteit', '/beheer/gegevens'],
    ['/beheer/clubs/samenvoegen', '/beheer/clubs'],
    ['/beheer/supporters/adressen', '/beheer/supporters'],
    ['/beheer/stadions/kwaliteit', '/beheer/gegevens'],
    ['/beheer/personen/12', '/beheer/spelers'],
    ['/beheer/clubs/sv-proefdorp', '/beheer/clubs'],
    ['/beheer/fantest/4/voorbeeld', '/beheer/fantest'],
    ['/beheer/supporters/4', '/beheer/supporters'],
    ['/beheer/accounts/4', '/beheer/accounts'],
    ['/beheer/mijn-account', '/beheer/mijn-account'],
  ])('puts %s under %s', (pathname, href) => {
    expect(currentScreen(pathname)).toBe(href)
  })

  it('has no current screen for a path that is none, and does not take a name that only starts alike', () => {
    // The start is the item Beheer of the main menu (issue 3083), not a screen of this menu.
    expect(currentScreen('/beheer')).toBeUndefined()
    expect(currentScreen('/beheer/onbekend')).toBeUndefined()
    expect(currentScreen('/beheer/berichtenlijst')).toBeUndefined()
    expect(currentScreen('/over-ons')).toBeUndefined()
    expect(currentScreen('/beheer/personenlijst')).toBeUndefined()
  })

  it('knows the login pages, and no other page', () => {
    expect(isLoginPage('/beheer/inloggen')).toBe(true)
    expect(isLoginPage('/beheer/inloggen/bevestigen')).toBe(true)
    expect(isLoginPage('/beheer/inloggenx')).toBe(false)
    expect(isLoginPage('/beheer')).toBe(false)
  })

  it('shows the group Site, with Stand, Bezoek and Thema, to the owner only (issues 3063, 3066 and 3081)', () => {
    const owner = menuFor('owner', '/beheer/stand', 'Eva')

    expect(labels(owner.first)).toContain('Site')
    expect(owner.first.find(({ label }) => label === 'Site')).toEqual({
      current: 'section',
      href: '/beheer/stand',
      label: 'Site',
    })
    expect(labels(owner.second?.items)).toEqual(['Stand', 'Bezoek', 'Thema'])

    for (const role of ['editor', 'author'] as const) {
      const { first, second } = menuFor(role, '/beheer', '')

      expect([...first, ...(second?.items ?? [])].map(({ href }) => href)).not.toContain('/beheer/stand')
      expect([...first, ...(second?.items ?? [])].map(({ href }) => href)).not.toContain('/beheer/bezoek')
      expect([...first, ...(second?.items ?? [])].map(({ href }) => href)).not.toContain('/beheer/thema')
      expect(labels(first)).not.toContain('Site')
    }
  })
})
