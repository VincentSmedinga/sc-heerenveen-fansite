import { cache } from 'react'

/** One answer per request: did the reading of a part of this page fail? */
const requestFailures = cache(() => ({ any: false }))

/**
 * Logs the failed reading of a part of a public page, a card, a list, figures or links, and
 * remembers it for the rest of the request, so the page says so (`FailedPartNotice`, #2449).
 * Use it wherever a page goes on without what it could not read. A failure that ends in the
 * error page, or in an answer that is not a page, is only logged. Call it before the page is
 * rendered: the notice can't know of a reading that a component starts later.
 */
export function logFailedPart(message: string) {
  requestFailures().any = true
  console.error(message)
}

/** Whether a part of the page of this request could not be read. */
export const hasFailedPart = () => requestFailures().any
