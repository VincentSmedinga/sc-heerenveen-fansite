import { formatNumber } from '@fansite/design-system/number'

import { isAddress, lengthOf, maxLengths, newLine } from './contact-message'

/** The names of the fields, which are also their `id`: an error links to the field with it. */
export const helpFieldNames = ['bericht', 'naam', 'e-mail'] as const

export type HelpErrors = Partial<Record<(typeof helpFieldNames)[number], string>>

/** The state of the form after a submit, as that of Contact (see ContactState). */
export type HelpState = { errors: HelpErrors; failure?: 'limit' | 'send'; values: HelpValues }

export type HelpValues = Record<(typeof helpFieldNames)[number], string>

export const emptyHelpState: HelpState = { errors: {}, values: { bericht: '', 'e-mail': '', naam: '' } }

/** The subject of the mail about a message. A name from the database can't add a line to it. */
export function helpSubject(page: undefined | { name: string }) {
  return page === undefined ? 'Help mee' : `Help mee: ${page.name.replaceAll(new RegExp(newLine, 'g'), ' ')}`
}

export function readHelpValues(formData: FormData): HelpValues {
  const text = (name: string) => {
    const value = formData.get(name)

    return typeof value === 'string' ? value : ''
  }

  return { bericht: text('bericht').replaceAll('\r\n', '\n'), 'e-mail': text('e-mail'), naam: text('naam') }
}

/** What the database keeps of a message. Values must be valid. */
export function toHelpReaderMessage(values: HelpValues, page: undefined | { name?: string; path: string }) {
  return {
    email: values['e-mail'].trim() || null,
    form: 'help' as const,
    message: values.bericht.trim(),
    name: values.naam.trim() || null,
    pageName: page?.name?.slice(0, 255) ?? null,
    pagePath: page?.path ?? null,
  }
}

/**
 * The mail the visitor can send from their own program when the form could not, as that of
 * Contact (see toOwnMail): the same subject, and their message with the page.
 */
export function toOwnHelpMail(values: HelpValues, page: undefined | { address: string; name: string }) {
  return {
    subject: helpSubject(page),
    text: [
      ...(page === undefined ? [] : [`Pagina: ${page.name}`, `Adres: ${page.address}`, '']),
      values.bericht.trim(),
    ].join('\n'),
  }
}

/** Only the message is required; a name is one short line, and an address has to be one. */
export function validateHelp({ bericht, 'e-mail': mail, naam }: HelpValues): HelpErrors {
  const errors: HelpErrors = {}

  if (bericht.trim() === '') {
    errors.bericht = 'Schrijf wat je weet.'
  } else if (lengthOf(bericht.trim()) > maxLengths.bericht) {
    errors.bericht = `Je bericht is te lang. Het mag hoogstens ${formatNumber(maxLengths.bericht)} tekens zijn, en nu zijn het er ${formatNumber(lengthOf(bericht.trim()))}.`
  }

  if (newLine.test(naam)) {
    errors.naam = 'Schrijf je naam op één regel.'
  } else if (lengthOf(naam.trim()) > maxLengths.naam) {
    errors.naam = `Je naam is te lang. Gebruik hoogstens ${maxLengths.naam} tekens.`
  }

  if (
    mail.trim() !== '' &&
    (newLine.test(mail) || lengthOf(mail.trim()) > maxLengths['e-mail'] || !isAddress(mail.trim()))
  ) {
    errors['e-mail'] = 'Dit is geen e-mailadres. Schrijf het zo: naam@voorbeeld.nl.'
  }

  return errors
}
