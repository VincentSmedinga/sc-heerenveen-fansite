import { email } from './contact'

/**
 * The longest address a mail link gets. Windows hands a link to Outlook as an address of at
 * most 2,083 characters, so this stays below that.
 */
export const maxMailtoLength = 2000

/**
 * A link that opens a mail to the editors with its subject and text already filled in. A text
 * too long for such a link is left out, so only the subject is filled in.
 */
export function mailtoHref({ subject, text }: { subject: string; text: string }) {
  const withSubject = `mailto:${email}?subject=${encodeURIComponent(subject)}`
  // A line break in a mail link is a carriage return and a line feed (RFC 6068).
  const full = `${withSubject}&body=${encodeURIComponent(text.replaceAll('\n', '\r\n'))}`

  return full.length > maxMailtoLength ? withSubject : full
}
