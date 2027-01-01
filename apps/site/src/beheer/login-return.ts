import { doubtfulMailPath } from '@fansite/db/doubtful-mail'

import { parseItemId } from './items'

// Where the login of the admin goes back to: the page of a mail about doubtful items (issue
// 2091), by its number, or on acceptance the page somebody began on (#302). The server makes
// the address of the page from the number, and takes an address only when it is a path of our
// own site, so the login can never send anybody to another site.

/** The name of the number in the address of the login pages: `?twijfel=12`. */
export const returnParameter = 'twijfel'

/** The name of the path in the address of the login pages: `?terug=%2Fspelers`. */
export const pageParameter = 'terug'

// Only to read a path against; nothing is ever asked from it.
const base = 'https://own.invalid'

// A backslash, which a browser reads as a slash, or a control character.
// eslint-disable-next-line no-control-regex
const unsafeCharacters = /[\\\u0000-\u001f\u007f]/

/**
 * A path of our own site with its query, or `undefined`: for another site, for anything a
 * browser could read as another site (`//`, a backslash, a control character), and for the
 * pages of the login and the gate themselves, which would lead round in a circle.
 */
export function parsePage(value: unknown) {
  if (typeof value !== 'string' || value.length > 1000 || !value.startsWith('/') || unsafeCharacters.test(value)) {
    return undefined
  }

  const url = new URL(value, base)

  if (
    url.origin !== base ||
    url.pathname.startsWith('//') ||
    /^\/(toegang|beheer\/inloggen)(\/|$)/.test(url.pathname)
  ) {
    return undefined
  }

  return `${url.pathname}${url.search}`
}

/** The number of a mail or a path of our own site, from the address or a form. */
export function parseReturn(value: unknown) {
  return typeof value === 'string' && value.startsWith('/') ? parsePage(value) : parseItemId(value)
}

/** Where somebody goes after logging in: the page of the mail or the path, else the admin. */
export function returnPathOf(value: unknown) {
  const back = parseReturn(value)

  if (back === undefined) {
    return '/beheer'
  }

  return typeof back === 'number' ? doubtfulMailPath(back) : back
}

/** An address of a login page that keeps where to go back to, when `value` says so. */
export function withReturn(address: string, value: unknown) {
  const back = parseReturn(value)

  if (back === undefined) {
    return address
  }

  const name = typeof back === 'number' ? returnParameter : pageParameter

  return `${address}${address.includes('?') ? '&' : '?'}${name}=${encodeURIComponent(back)}`
}
