import { describe, expect, it } from 'vitest'

import { toMail } from './contact-mail'
import {
  type ContactValues,
  isOwnOrigin,
  readValues,
  subjectFromParam,
  subjects,
  toOwnMail,
  toReaderMessage,
  validate,
} from './contact-message'

const valid: ContactValues = {
  bericht: 'Dit artikel staat er zonder toestemming op.',
  'e-mail': 'jan@example.org',
  link: 'https://example.org/artikel',
  naam: 'Jan de Vries',
  onderwerp: 'verwijderen',
}

describe('readValues', () => {
  it('reads the five fields as text, and an empty string for what is missing or is a file', () => {
    const formData = new FormData()
    formData.set('naam', 'Jan')
    formData.set('bericht', 'a\r\nb')
    formData.set('link', new File(['x'], 'x.txt'))

    expect(readValues(formData)).toEqual({ bericht: 'a\nb', 'e-mail': '', link: '', naam: 'Jan', onderwerp: '' })
  })
})

describe('subjectFromParam', () => {
  it('gives the value of each subject of the list', () => {
    for (const { value } of subjects) {
      expect(subjectFromParam(value)).toBe(value)
    }
  })

  it('gives an empty string for a missing, an empty, an unknown or a repeated value', () => {
    expect(subjectFromParam(undefined)).toBe('')
    expect(subjectFromParam('')).toBe('')
    expect(subjectFromParam('Bron')).toBe('')
    expect(subjectFromParam('een-bron-voorstellen')).toBe('')
    expect(subjectFromParam(['bron', 'bron'])).toBe('')
  })
})

describe('validate', () => {
  it('accepts a complete message', () => {
    expect(validate(valid)).toEqual({})
  })

  it('accepts a message with only the required fields', () => {
    expect(validate({ ...valid, link: '', naam: '' })).toEqual({})
  })

  it('asks for the email address, the subject and the message when they are empty, in words that say what to do', () => {
    const errors = validate({ bericht: ' ', 'e-mail': '', link: '', naam: '', onderwerp: '' })

    expect(Object.keys(errors).sort()).toEqual(['bericht', 'e-mail', 'onderwerp'])
    expect(errors['e-mail']).toBe('Vul je e-mailadres in, zodat we je kunnen antwoorden.')
    expect(errors.onderwerp).toBe('Kies een onderwerp uit de lijst.')
    expect(errors.bericht).toBe('Schrijf je bericht.')
  })

  it.each([
    'jan',
    'jan@',
    'jan@example',
    'jan@example.org, piet@example.org',
    'Jan <jan@example.org>',
    'jan @example.org',
    'jan(werk)@example.org',
  ])('refuses %j as an email address, and shows the way it should be written', (address) => {
    expect(validate({ ...valid, 'e-mail': address })['e-mail']).toBe(
      'Dit is geen e-mailadres. Schrijf het zo: naam@voorbeeld.nl.',
    )
  })

  it.each([
    ['naam', 'Jan\nBcc: piet@example.org'],
    ['e-mail', 'jan@example.org\nBcc: piet@example.org'],
    ['onderwerp', 'verwijderen\nBcc: piet@example.org'],
  ] as const)('refuses a new line in %s', (field, value) => {
    expect(validate({ ...valid, [field]: value })[field]).toBeDefined()
  })

  it('refuses a subject that is not in the list', () => {
    expect(validate({ ...valid, onderwerp: 'reclame' }).onderwerp).toBe('Kies een onderwerp uit de lijst.')
  })

  it('accepts every subject of the list', () => {
    for (const { value } of subjects) {
      expect(validate({ ...valid, onderwerp: value })).toEqual({})
    }
  })

  it.each([
    'voorbeeld.nl',
    'www.voorbeeld.nl/bericht?id=1',
    'Voorbeeld.nl/bericht',
    'voorbeeld.nl?id=1',
    'voorbeeld.nl#reacties',
    'voorbeeld.nl/@naam',
    ' voorbeeld.nl ',
    'http://voorbeeld.nl',
    'https://example.org/artikel',
    'HTTPS://example.org',
    'http://localhost',
  ])('accepts %j as a link', (link) => {
    expect(validate({ ...valid, link })).toEqual({})
  })

  it.each([
    'voorbeeld',
    '3.5',
    '3.55',
    'voorbeeld.n',
    'voorbeeld.nl.',
    '.nl',
    'naam@voorbeeld.nl',
    'javascript:alert(1)',
    'mailto:naam@voorbeeld.nl',
    'data:text/html,hallo',
    'ftp://voorbeeld.nl/a',
    'https:voorbeeld.nl',
    'voorbeeld.nl:80',
    '//voorbeeld.nl',
    'http://',
    'https://',
    'voorbeeld.nl/een bericht',
    'https://example.org/a b',
  ])('refuses %j as a link, and shows the way it should be written', (link) => {
    expect(validate({ ...valid, link }).link).toBe('Dit is geen link. Schrijf het zo: https://voorbeeld.nl/bericht.')
  })

  it('counts the 2000 characters of a link with the https:// that we put in front of it', () => {
    const link = `voorbeeld.nl/${'a'.repeat(2000 - 'https://voorbeeld.nl/'.length)}`

    expect(validate({ ...valid, link })).toEqual({})
    expect(validate({ ...valid, link: `${link}a` }).link).toBeDefined()
  })

  it('accepts a message of 2000 characters and refuses one of 2001, and says how long it is', () => {
    expect(validate({ ...valid, bericht: 'a'.repeat(2000) })).toEqual({})
    expect(validate({ ...valid, bericht: 'a'.repeat(2001) }).bericht).toBe(
      'Je bericht is te lang. Het mag hoogstens 2.000 tekens zijn, en nu zijn het er 2.001.',
    )
  })

  it('counts a character with an emoji as one character', () => {
    expect(validate({ ...valid, bericht: '⚽'.repeat(2000) })).toEqual({})
  })

  it('refuses a name of more than 100 characters', () => {
    expect(validate({ ...valid, naam: 'a'.repeat(101) }).naam).toBe('Je naam is te lang. Gebruik hoogstens 100 tekens.')
  })
})

describe('toMail', () => {
  it('goes to the editors, with the address of the visitor as the reply address and the subject as the subject', () => {
    expect(toMail(valid, 'acceptance')).toMatchObject({
      replyTo: 'jan@example.org',
      subject: 'Contact: Een bericht laten verwijderen',
      text: [
        'Naam: Jan de Vries',
        'E-mailadres: jan@example.org',
        'Onderwerp: Een bericht laten verwijderen',
        'Link: https://example.org/artikel',
        '',
        'Dit artikel staat er zonder toestemming op.',
        '',
        '--',
        'sc Heerenveen Fansite',
        'https://acc.sc.heerenveen.org',
        '',
      ].join('\n'),
      to: 'fansite@heerenveen.org',
    })
  })

  it('says so when the name and the link are left out, and trims what the visitor typed', () => {
    const { text } = toMail(
      { ...valid, bericht: '  Hallo  ', 'e-mail': ' jan@example.org ', link: '', naam: '' },
      'acceptance',
    )

    expect(text).toContain('Naam: (niet ingevuld)')
    expect(text).toContain('E-mailadres: jan@example.org\n')
    expect(text).toContain('Link: (niet ingevuld)')
    expect(text).toContain('\n\nHallo\n\n--\n')
  })
})

describe('the mail about a message', () => {
  it('escapes what the visitor wrote, and links only to the address and the link', () => {
    const { html } = toMail(
      { ...valid, bericht: 'Regel <b>een</b>\nRegel & twee', link: '', naam: '<script>x</script>' },
      'production',
    )

    expect(html).toContain('&#60;script&#62;x&#60;/script&#62;')
    expect(html).toContain('Regel &#60;b&#62;een&#60;/b&#62;<br>Regel &#38; twee')
    expect(html).not.toContain('<script>')
    expect(html).toContain('href="mailto:jan@example.org"')
  })

  it('has no parameters of its own in the link to an address', () => {
    const { html } = toMail({ ...valid, 'e-mail': 'jan?bcc=x@example.org' }, 'acceptance')

    expect(html).toContain('href="mailto:jan%3Fbcc%3Dx@example.org"')
  })
})

describe('the link that we keep', () => {
  it.each([
    [' voorbeeld.nl/bericht ', 'https://voorbeeld.nl/bericht'],
    ['Voorbeeld.nl/bericht', 'https://Voorbeeld.nl/bericht'],
    ['http://voorbeeld.nl', 'http://voorbeeld.nl'],
    ['HTTPS://Voorbeeld.nl', 'HTTPS://Voorbeeld.nl'],
  ])('turns %j into %j, in the database, the mail and the mail the visitor can send', (link, kept) => {
    expect(toReaderMessage({ ...valid, link }).link).toBe(kept)
    expect(toMail({ ...valid, link }, 'acceptance').text).toContain(`Link: ${kept}\n`)
    expect(toOwnMail({ ...valid, link }).text).toContain(`Link: ${kept}\n`)
  })

  it('is left out when the field is empty', () => {
    expect(toReaderMessage({ ...valid, link: ' ' }).link).toBeNull()
    expect(toOwnMail({ ...valid, link: '' }).text).not.toContain('Link:')
  })
})

describe('isOwnOrigin', () => {
  it('accepts an Origin with the host the request was sent to', () => {
    expect(isOwnOrigin('https://sc.heerenveen.org', 'sc.heerenveen.org')).toBe(true)
    expect(isOwnOrigin('http://localhost:3000', 'localhost:3000')).toBe(true)
  })

  it('refuses another host, another port, a missing Origin and a broken one', () => {
    expect(isOwnOrigin('https://example.org', 'sc.heerenveen.org')).toBe(false)
    expect(isOwnOrigin('http://localhost:3001', 'localhost:3000')).toBe(false)
    expect(isOwnOrigin(null, 'sc.heerenveen.org')).toBe(false)
    expect(isOwnOrigin('https://sc.heerenveen.org', null)).toBe(false)
    expect(isOwnOrigin('null', 'sc.heerenveen.org')).toBe(false)
  })
})
