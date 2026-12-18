import type { QuoteErrors, QuoteValues } from './quote-fields'

import { forumPrefix, quoteLimits } from './quote-fields'

// The checks of what an editor fills in for the quotes of forum members. The address is input
// from outside, so it is checked here on the server and never taken as it comes.

/** The number of characters as the database counts them: a character outside the BMP is one. */
const lengthOf = (text: string) => [...text].length

/** What a quote is made of once it is checked and tidied. */
export type CheckedQuote = { screenName: string; text: string; url: string }

/**
 * An address of the forum: `https://forum.heerenveen.org/` and a path. It is rejected when it
 * is longer than a column holds, has a space or another invisible character, or is not an
 * address of the forum once it is read, such as one that only starts like it. Returns the
 * address, or why not.
 */
export function checkForumAddress(value: string, what: string): { address: string } | { error: string } {
  if (lengthOf(value) > quoteLimits.url) {
    return {
      error: `${what} mag hoogstens ${quoteLimits.url} tekens zijn. Neem de link zonder de staart die erachter hangt.`,
    }
  }

  const wrong = { error: `${what} moet een link naar het forum zijn: hij begint met ${forumPrefix}` }

  if (!value.startsWith(forumPrefix) || /\s|\\/u.test(value) || hasHiddenCharacter(value)) {
    return wrong
  }

  try {
    const url = new URL(value)

    return url.protocol === 'https:' &&
      url.hostname === 'forum.heerenveen.org' &&
      url.port === '' &&
      url.username === '' &&
      url.password === ''
      ? { address: value }
      : wrong
  } catch {
    return wrong
  }
}

/**
 * Checks the three fields of a quote. Each field that is wrong gets its own error, with how to
 * put it right. The text keeps its words and its line breaks as they are, and loses only the
 * space around it.
 */
export function checkQuote(values: QuoteValues): { errors: QuoteErrors } | { quote: CheckedQuote } {
  const errors: QuoteErrors = {}
  const text = values.citaat.replaceAll('\r\n', '\n').replaceAll('\r', '\n').trim()
  const screenName = values.schermnaam.trim()
  const address = values.bericht.trim()
  let url = ''

  if (text === '') {
    errors.citaat = 'Vul het citaat in.'
  } else if (lengthOf(text) > quoteLimits.text) {
    errors.citaat = `Het citaat is ${lengthOf(text)} tekens. Maak het ${lengthOf(text) - quoteLimits.text} tekens korter: het mag hoogstens ${quoteLimits.text} tekens zijn. Laat je een stuk weg, zet dan […] op die plek.`
  } else if (hasHiddenCharacter(text, '\n\u200D')) {
    errors.citaat = 'Het citaat heeft een teken dat niet te zien is. Haal het weg en plak de tekst opnieuw.'
  }

  if (screenName === '') {
    errors.schermnaam = 'Vul de schermnaam van het lid in.'
  } else if (lengthOf(screenName) > quoteLimits.screenName || hasHiddenCharacter(screenName)) {
    errors.schermnaam = `De schermnaam van het lid mag hoogstens ${quoteLimits.screenName} tekens zijn en geen teken hebben dat niet te zien is.`
  }

  if (address === '') {
    errors.bericht = `Vul de link naar het bericht in. Hij begint met ${forumPrefix}`
  } else {
    const checked = checkForumAddress(address, 'De link naar het bericht')

    if ('error' in checked) {
      errors.bericht = checked.error
    } else {
      url = checked.address
    }
  }

  return Object.keys(errors).length > 0 ? { errors } : { quote: { screenName, text, url } }
}

/** The link to the thread of a match: empty takes it away (`null`), else a forum address. */
export function checkThread(raw: unknown): { error: string } | { thread: null | string } {
  const value = typeof raw === 'string' ? raw.trim() : ''

  if (value === '') {
    return { thread: null }
  }

  const checked = checkForumAddress(value, 'De link naar de draad')

  return 'error' in checked ? checked : { thread: checked.address }
}

/** What an editor typed for a quote, as the form sends it. */
export function readQuoteValues(formData: FormData): QuoteValues {
  const read = (name: string) => {
    const value = formData.get(name)

    return typeof value === 'string' ? value : ''
  }

  return { bericht: read('bericht'), citaat: read('citaat'), schermnaam: read('schermnaam') }
}

/**
 * Whether the text has a character that is not text: a control character, or an invisible one
 * that changes the direction or hides a character. `allowed` lists the ones that are fine here,
 * such as the line break and the joiner of emoji in a quote.
 */
function hasHiddenCharacter(text: string, allowed = '') {
  return [...text].some((character) => !allowed.includes(character) && /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(character))
}
