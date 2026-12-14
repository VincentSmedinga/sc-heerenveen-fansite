import { doubtfulMailPath } from '@fansite/db/doubtful-mail'

/** The address of the page of a mail, with what the last action left to say. */
export function mailPagePath(mailId: number, extra: Record<string, number | string> = {}) {
  const parameters = new URLSearchParams(Object.entries(extra).map(([name, value]) => [name, String(value)]))
  const query = parameters.toString()

  return query === '' ? doubtfulMailPath(mailId) : `${doubtfulMailPath(mailId)}?${query}`
}
