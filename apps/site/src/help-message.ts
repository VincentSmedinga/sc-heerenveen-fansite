import { formatNumber } from '@fansite/design-system/number'

import type { Mail } from './mail'

import { email } from './contact'
import { isAddress, lengthOf, maxLengths, newLine } from './contact-message'

/** The names of the fields, which are also their `id`: an error links to the field with it. */
export const helpFieldNames = ['bericht', 'e-mail'] as const

export type HelpErrors = Partial<Record<(typeof helpFieldNames)[number], string>>

/** The state of the form after a submit, as that of Contact (see ContactState). */
export type HelpState = { errors: HelpErrors; failure?: 'limit' | 'send'; values: HelpValues }

export type HelpValues = Record<(typeof helpFieldNames)[number], string>

export const emptyHelpState: HelpState = { errors: {}, values: { bericht: '', 'e-mail': '' } }

export function readHelpValues(formData: FormData): HelpValues {
  const text = (name: string) => {
    const value = formData.get(name)

    return typeof value === 'string' ? value : ''
  }

  return { bericht: text('bericht').replaceAll('\r\n', '\n'), 'e-mail': text('e-mail') }
}

/**
 * The mail for the editors. `page` is the page the message is about, with its name (or its
 * address) and its full address, and undefined when it is not known. Values must be valid.
 */
export function toHelpMail(values: HelpValues, page: undefined | { address: string; name: string }): Mail {
  const replyTo = values['e-mail'].trim()

  return {
    ...(replyTo !== '' && { replyTo }),
    // A name from the database can't add a line to the headers.
    subject: page === undefined ? 'Help mee' : `Help mee: ${page.name.replaceAll(new RegExp(newLine, 'g'), ' ')}`,
    text: [
      `Pagina: ${page?.name ?? 'onbekend'}`,
      `Adres: ${page?.address ?? 'onbekend'}`,
      `E-mailadres: ${replyTo === '' ? '(niet ingevuld)' : replyTo}`,
      '',
      values.bericht.trim(),
    ].join('\n'),
    to: email,
  }
}

/** Only the message is required; an address that is filled in has to be one. */
export function validateHelp({ bericht, 'e-mail': mail }: HelpValues): HelpErrors {
  const errors: HelpErrors = {}

  if (bericht.trim() === '') {
    errors.bericht = 'Schrijf wat je weet.'
  } else if (lengthOf(bericht.trim()) > maxLengths.bericht) {
    errors.bericht = `Je bericht is te lang. Het mag hoogstens ${formatNumber(maxLengths.bericht)} tekens zijn, en nu zijn het er ${formatNumber(lengthOf(bericht.trim()))}.`
  }

  if (
    mail.trim() !== '' &&
    (newLine.test(mail) || lengthOf(mail.trim()) > maxLengths['e-mail'] || !isAddress(mail.trim()))
  ) {
    errors['e-mail'] = 'Dit is geen e-mailadres. Schrijf het zo: naam@voorbeeld.nl.'
  }

  return errors
}
