import { describe, expect, it } from 'vitest'

import { parsePage, parseReturn, returnPathOf, withReturn } from './login-return'

describe('parsePage', () => {
  it.each([
    ['/', '/'],
    ['/spelers', '/spelers'],
    ['/wedstrijden?seizoen=2003-04', '/wedstrijden?seizoen=2003-04'],
    ['/beheer/accounts', '/beheer/accounts'],
    ['/spelers/jan#statistieken', '/spelers/jan'],
    ['/met spatie', '/met%20spatie'],
  ])('takes %s for a page of our own', (value, page) => {
    expect(parsePage(value)).toBe(page)
  })

  it.each([
    'https://elders.test/',
    '//elders.test',
    '/\\elders.test',
    '/\t/elders.test',
    '/\n/elders.test',
    '/%2e%2e//elders.test',
    '/..//elders.test',
    'spelers',
    'javascript:alert(1)',
    '/toegang',
    '/toegang/aanvragen',
    '/beheer/inloggen',
    '/beheer/inloggen/bevestigen?token=x',
    `/${'a'.repeat(1000)}`,
    '',
    12,
    undefined,
    ['/spelers'],
  ])('refuses %s', (value) => {
    expect(parsePage(value)).toBeUndefined()
  })
})

describe('the way back after logging in', () => {
  it('goes to the mail by its number, to a page by its path, and else to the admin', () => {
    expect(returnPathOf('12')).toBe('/beheer/berichten/mail/12')
    expect(returnPathOf('/spelers')).toBe('/spelers')
    expect(returnPathOf('//elders.test')).toBe('/beheer')
    expect(returnPathOf(undefined)).toBe('/beheer')
    expect(parseReturn(12)).toBe(12)
  })

  it('keeps the number and the path in the address of a login page', () => {
    expect(withReturn('/beheer/inloggen', 12)).toBe('/beheer/inloggen?twijfel=12')
    expect(withReturn('/x?ref=a', '/wedstrijden?seizoen=2003-04')).toBe(
      '/x?ref=a&terug=%2Fwedstrijden%3Fseizoen%3D2003-04',
    )
    expect(withReturn('/beheer/inloggen', '//elders.test')).toBe('/beheer/inloggen')
  })
})
