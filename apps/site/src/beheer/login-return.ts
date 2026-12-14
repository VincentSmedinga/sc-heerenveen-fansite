import { doubtfulMailPath } from '@fansite/db/doubtful-mail'

import { parseItemId } from './items'

// Where the login of the admin goes back to (issue 2091): only the page of a mail about
// doubtful items, and only by its number. The number travels in the address, the server makes
// the address of the page, so the login can never send anybody to another site or page.

/** The name of the number in the address of the login pages: `?twijfel=12`. */
export const returnParameter = 'twijfel'

/** The number of a mail from the address or a form: a whole number from 1, or `undefined`. */
export function parseReturn(value: unknown) {
  return parseItemId(value)
}

/** Where somebody goes after logging in: the page of the mail, else the start of the admin. */
export function returnPathOf(value: unknown) {
  const mail = parseReturn(value)

  return mail === undefined ? '/beheer' : doubtfulMailPath(mail)
}

/** An address of a login page that keeps the number of the mail, when `value` is one. */
export function withReturn(address: string, value: unknown) {
  const mail = parseReturn(value)

  if (mail === undefined) {
    return address
  }

  return `${address}${address.includes('?') ? '&' : '?'}${returnParameter}=${mail}`
}
