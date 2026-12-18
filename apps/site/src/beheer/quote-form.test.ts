import { matchQuoteLimits, matchQuotesMostPerMatch } from '@fansite/db/schema'
import { describe, expect, it } from 'vitest'

import { forumPrefix, mostQuotes, quoteLimits } from './quote-fields'
import { checkForumAddress, checkQuote, checkThread, readQuoteValues } from './quote-form'

const address = 'https://forum.heerenveen.org/discussion/12/verzonnen-draad/p3'
const good = { bericht: address, citaat: 'Een verzonnen citaat.', schermnaam: 'Verzonnen lid' }

describe('the limits', () => {
  it('are the ones of the columns and of the schema', () => {
    expect(quoteLimits).toEqual(matchQuoteLimits)
    expect(mostQuotes).toBe(matchQuotesMostPerMatch)
    expect(forumPrefix).toBe('https://forum.heerenveen.org/')
  })
})

describe('checkQuote', () => {
  it('accepts a quote and takes the space around the fields away', () => {
    expect(
      checkQuote({
        bericht: `  ${address}\n`,
        citaat: '  Eerste regel\r\nTweede regel  ',
        schermnaam: ' Verzonnen lid ',
      }),
    ).toEqual({ quote: { screenName: 'Verzonnen lid', text: 'Eerste regel\nTweede regel', url: address } })
  })

  it('keeps the words as they are: a […] stays, and so does an emoji with a joiner', () => {
    expect(checkQuote({ ...good, citaat: 'Wat een goal […] 👨‍👩‍👧' })).toMatchObject({
      quote: { text: 'Wat een goal […] 👨‍👩‍👧' },
    })
  })

  it('gives each empty field its own error', () => {
    expect(checkQuote({ bericht: ' ', citaat: '', schermnaam: '\t' })).toEqual({
      errors: {
        bericht: 'Vul de link naar het bericht in. Hij begint met https://forum.heerenveen.org/',
        citaat: 'Vul het citaat in.',
        schermnaam: 'Vul de schermnaam van het lid in.',
      },
    })
  })

  it('accepts 280 characters and refuses 281, counting an emoji as one', () => {
    expect(checkQuote({ ...good, citaat: '😀'.repeat(280) })).toHaveProperty('quote')

    const result = checkQuote({ ...good, citaat: 'a'.repeat(281) })

    expect(result).toEqual({
      errors: {
        citaat: expect.stringContaining('Maak het 1 tekens korter: het mag hoogstens 280 tekens zijn'),
      },
    })
  })

  it('refuses a screen name of more than 100 characters, and one with a hidden character', () => {
    expect(checkQuote({ ...good, schermnaam: 'a'.repeat(100) })).toHaveProperty('quote')
    expect(checkQuote({ ...good, schermnaam: 'a'.repeat(101) })).toHaveProperty('errors.schermnaam')
    expect(checkQuote({ ...good, schermnaam: 'Lid‮gnirts' })).toHaveProperty('errors.schermnaam')
  })

  it('refuses a quote with a control character or a character that turns the text around', () => {
    expect(checkQuote({ ...good, citaat: 'Een\u0000citaat' })).toHaveProperty('errors.citaat')
    expect(checkQuote({ ...good, citaat: 'Een‮citaat' })).toHaveProperty('errors.citaat')
  })

  it('names the field that is wrong and no other', () => {
    expect(checkQuote({ ...good, bericht: 'https://example.org/discussion/1' })).toEqual({
      errors: {
        bericht:
          'De link naar het bericht moet een link naar het forum zijn: hij begint met https://forum.heerenveen.org/',
      },
    })
  })
})

describe('checkForumAddress', () => {
  it.each([
    'https://forum.heerenveen.org/',
    'https://forum.heerenveen.org/discussion/1/een-draad',
    'https://forum.heerenveen.org/discussion/1/een-draad?page=2#Comment_9',
  ])('accepts %s', (value) => {
    expect(checkForumAddress(value, 'De link')).toEqual({ address: value })
  })

  it.each([
    ['another site', 'https://example.org/discussion/1'],
    ['plain http', 'http://forum.heerenveen.org/discussion/1'],
    ['no path', 'https://forum.heerenveen.org'],
    ['a host that starts like the forum', 'https://forum.heerenveen.org.example.org/discussion/1'],
    ['an address with an account in it', 'https://forum.heerenveen.org@example.org/discussion/1'],
    ['a backslash that the browser reads as a slash', 'https://forum.heerenveen.org/\\@example.org'],
    ['a space', 'https://forum.heerenveen.org/discussion 1'],
    ['a line break', 'https://forum.heerenveen.org/discussion/1\nhttps://example.org'],
    ['a script', 'javascript:alert(1)//https://forum.heerenveen.org/'],
    ['another port', 'https://forum.heerenveen.org:8443/discussion/1'],
    ['a hidden character', 'https://forum.heerenveen.org/discussion/​1'],
  ])('refuses %s', (_name, value) => {
    expect(checkForumAddress(value, 'De link')).toHaveProperty('error')
  })

  it('refuses an address that is longer than the column', () => {
    const long = `${forumPrefix}${'a'.repeat(300)}`

    expect(checkForumAddress(long, 'De link')).toEqual({ error: expect.stringContaining('hoogstens 300 tekens') })
    expect(checkForumAddress(`${forumPrefix}${'a'.repeat(300 - forumPrefix.length)}`, 'De link')).toHaveProperty(
      'address',
    )
  })
})

describe('checkThread', () => {
  it('takes an empty field as no link, and an address of the forum as it is', () => {
    expect(checkThread('')).toEqual({ thread: null })
    expect(checkThread('  ')).toEqual({ thread: null })
    expect(checkThread(undefined)).toEqual({ thread: null })
    expect(checkThread(` ${address} `)).toEqual({ thread: address })
  })

  it('refuses an address outside the forum, and names the field', () => {
    expect(checkThread('https://example.org/')).toEqual({
      error: 'De link naar de draad moet een link naar het forum zijn: hij begint met https://forum.heerenveen.org/',
    })
  })
})

describe('readQuoteValues', () => {
  it('reads the three fields, and an empty text for what is not text', () => {
    const data = new FormData()

    data.set('citaat', 'Tekst')
    data.set('schermnaam', new File(['x'], 'x.txt'))

    expect(readQuoteValues(data)).toEqual({ bericht: '', citaat: 'Tekst', schermnaam: '' })
  })
})
