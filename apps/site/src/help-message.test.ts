import { describe, expect, it } from 'vitest'

import { toHelpMail } from './help-mail'
import { readHelpValues, validateHelp } from './help-message'

const valid = { bericht: 'Hij speelde ook voor Testclub.', 'e-mail': 'jan@example.org', naam: 'Jan Jansen' }

describe('readHelpValues', () => {
  it('reads the fields as text, and an empty string for what is missing', () => {
    const formData = new FormData()
    formData.set('bericht', 'a\r\nb')

    expect(readHelpValues(formData)).toEqual({ bericht: 'a\nb', 'e-mail': '', naam: '' })
  })
})

describe('validateHelp', () => {
  it('asks only for the message', () => {
    expect(validateHelp(valid)).toEqual({})
    expect(validateHelp({ ...valid, 'e-mail': '', naam: '' })).toEqual({})
    expect(validateHelp({ bericht: ' ', 'e-mail': '', naam: '' })).toEqual({ bericht: 'Schrijf wat je weet.' })
  })

  it.each([
    'jan',
    'jan@example',
    'Jan <jan@example.org>',
    'jan(werk)@example.org',
    'jan@example.org\nBcc: a@example.org',
  ])('refuses %j as an email address', (mail) => {
    expect(validateHelp({ ...valid, 'e-mail': mail })['e-mail']).toBe(
      'Dit is geen e-mailadres. Schrijf het zo: naam@voorbeeld.nl.',
    )
  })

  it('takes a name of one line of 100 characters at most', () => {
    expect(validateHelp({ ...valid, naam: 'a'.repeat(100) })).toEqual({})
    expect(validateHelp({ ...valid, naam: 'a'.repeat(101) }).naam).toBe(
      'Je naam is te lang. Gebruik hoogstens 100 tekens.',
    )
    expect(validateHelp({ ...valid, naam: 'Jan\nBcc: x' }).naam).toBe('Schrijf je naam op één regel.')
  })

  it('accepts 2000 characters and refuses 2001', () => {
    expect(validateHelp({ ...valid, bericht: 'a'.repeat(2000) })).toEqual({})
    expect(validateHelp({ ...valid, bericht: 'a'.repeat(2001) }).bericht).toBe(
      'Je bericht is te lang. Het mag hoogstens 2.000 tekens zijn, en nu zijn het er 2.001.',
    )
  })
})

describe('toHelpMail', () => {
  const page = { address: 'https://acc.sc.heerenveen.org/spelers/jan-de-vries', name: 'Jan de Vries' }

  it('goes to the editors with the page, its full address, the message and the reply address', () => {
    expect(toHelpMail(valid, page, 'acceptance')).toMatchObject({
      replyTo: 'jan@example.org',
      subject: 'Help mee: Jan de Vries',
      text: [
        'Pagina: Jan de Vries',
        `Adres: ${page.address}`,
        'Naam: Jan Jansen',
        'E-mailadres: jan@example.org',
        '',
        'Hij speelde ook voor Testclub.',
        '',
        '--',
        'sc Heerenveen Fansite',
        'https://acc.sc.heerenveen.org',
        '',
      ].join('\n'),
      to: 'fansite@heerenveen.org',
    })
  })

  it('escapes the name of the page, the name and the message of the visitor', () => {
    const { html } = toHelpMail(
      { ...valid, bericht: '<img src=x>', naam: 'Jan & <Piet>' },
      { ...page, name: '<b>Jan</b>' },
      'acceptance',
    )

    expect(html).toContain('&#60;img src=x&#62;')
    expect(html).toContain('Jan &#38; &#60;Piet&#62;')
    expect(html).toContain('&#60;b&#62;Jan&#60;/b&#62;')
    expect(html).not.toContain('<img src=x>')
  })

  it('has no reply address without an email address, and no page when none is known', () => {
    const mail = toHelpMail({ ...valid, 'e-mail': '', naam: '' }, undefined, 'acceptance')

    expect(mail).not.toHaveProperty('replyTo')
    expect(mail.subject).toBe('Help mee')
    expect(mail.text).toContain('Pagina: onbekend')
    expect(mail.text).toContain('Naam: (niet ingevuld)')
    expect(mail.text).toContain('E-mailadres: (niet ingevuld)')
  })

  it('keeps the subject on one line', () => {
    expect(toHelpMail(valid, { ...page, name: 'Jan\r\nBcc: x' }, 'acceptance').subject).toBe('Help mee: Jan  Bcc: x')
  })
})
