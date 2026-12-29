// What the mails about the two forms share. Server only: the frame of a mail stays out of the
// browser.

/** A value of a form in the table of a mail; a field that was left empty says so. */
export const field = (label: string, value: string, href?: string) =>
  value === '' ? { label, value: '(niet ingevuld)' } : { href, label, value }
