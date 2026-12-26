import { describe, expect, it } from 'vitest'

import { toOwnMail } from './contact-message'
import { toOwnHelpMail } from './help-message'
import { mailtoHref, maxMailtoLength } from './mailto'

const bericht = 'Voorzet & kopbal, #9 zei "raak".\nTweede regel'
const contact = { bericht, 'e-mail': 'tjalle@example.org', link: '', naam: 'Tjalle', onderwerp: 'fout' }
const help = { bericht, 'e-mail': 'tjalle@example.org', naam: 'Tjalle' }

const partsOf = (href: string) => {
  const { pathname, searchParams } = new URL(href)

  return { body: searchParams.get('body'), subject: searchParams.get('subject'), to: pathname }
}

describe('the mail a visitor sends when the form could not', () => {
  it('has the subject of the form and the message, without the name and the address', () => {
    const href = mailtoHref(toOwnMail(contact))

    expect(partsOf(href)).toEqual({
      body: 'Voorzet & kopbal, #9 zei "raak".\r\nTweede regel',
      subject: 'Contact: Een fout in een bericht',
      to: 'fansite@heerenveen.org',
    })
    expect(href).toContain('%26%20kopbal%2C%20%239%20zei%20%22raak%22.%0D%0ATweede')
    expect(href).not.toContain('Tjalle')
    expect(href).not.toContain('tjalle')
  })

  it('has the link of Contact above the message', () => {
    expect(partsOf(mailtoHref(toOwnMail({ ...contact, link: ' https://voorbeeld.nl/a?b=1&c=2 ' }))).body).toBe(
      'Link: https://voorbeeld.nl/a?b=1&c=2\r\n\r\nVoorzet & kopbal, #9 zei "raak".\r\nTweede regel',
    )
  })

  it('has the page of Help mee in the subject and above the message', () => {
    const page = { address: 'https://sc.heerenveen.org/spelers/a', name: 'Speler A' }

    expect(partsOf(mailtoHref(toOwnHelpMail(help, page)))).toEqual({
      body: 'Pagina: Speler A\r\nAdres: https://sc.heerenveen.org/spelers/a\r\n\r\nVoorzet & kopbal, #9 zei "raak".\r\nTweede regel',
      subject: 'Help mee: Speler A',
      to: 'fansite@heerenveen.org',
    })
    expect(partsOf(mailtoHref(toOwnHelpMail(help, undefined))).subject).toBe('Help mee')
    expect(mailtoHref(toOwnHelpMail(help, undefined))).not.toContain('tjalle')
  })

  it('keeps only the subject when the message makes the link too long', () => {
    const start = mailtoHref({ subject: 'S', text: '' }).length
    const fits = 'a'.repeat(maxMailtoLength - start)

    expect(mailtoHref({ subject: 'S', text: fits })).toHaveLength(maxMailtoLength)
    expect(mailtoHref({ subject: 'S', text: `${fits}a` })).toBe('mailto:fansite@heerenveen.org?subject=S')
  })
})
