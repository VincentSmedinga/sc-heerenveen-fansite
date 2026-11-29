// The rules for logging what a host sent. The log of a workflow run is public, and GitHub
// Actions reads it: a line that starts with `::` is a command to the runner, and so is `##[`
// anywhere in a line. What the host answers is not ours, so it goes through here before it is
// printed. redact() takes out the account name of the host and cookies, and logLine() makes
// one line that is no command. The checks of ds.heerenveen.org and of the sources page on
// acceptance use these rules, and so does the daily Lighthouse check.

// Control characters, such as a newline or the start of a colour code, and the two line
// separators of Unicode.
const unprintable = /[\p{Cc}\p{Zl}\p{Zp}]/gu

const ellipsis = '…'

// A cookie header that stands in a text, and a script that reads or sets a cookie. The rest of
// the line goes, up to the next tag.
const cookie = /(set-cookie2?[ \t]*:|^cookie[ \t]*:|document\.cookie\b)[^\n<]*/gim

/** How much of a body the log shows. */
export const excerptLength = 500

/** Returns the status of an answer and the headers that say who answered, as one line. */
export function describeAnswer({ contentType, location, server, status }, user) {
  const text =
    `status ${status}, content-type: ${contentType ?? 'none'}, server: ${server ?? 'none'}` +
    (location === undefined || location === null ? '' : `, redirects to: ${location}`)

  return logLine(redact(text, user))
}

/** Returns an `::error` command that marks the run, with `message` as text only. */
export function errorAnnotation(title, message) {
  return annotation('error', title, message)
}

/** Returns the start of a body, short and redacted, with the length of the whole body. */
export function excerpt(body, user) {
  // Redact first, so that a cut leaves no half of the account name.
  const text = redact(body, user)
  const shown = text.length > excerptLength ? `the first ${excerptLength} of ${body.length} characters` : 'all of it'

  return `Its body (${shown}): "${logLine(text.slice(0, excerptLength))}"`
}

/** Returns `text` as one line that GitHub Actions can't read as a command. */
export function logLine(text) {
  return String(text)
    .replace(unprintable, (character) =>
      character === '\n' ? '\\n' : `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`,
    )
    .replaceAll('::', ':\\u003a')
    .replaceAll('##[', '##\\u005b')
}

/**
 * Returns `text` without cookies and without the account name: every `/home/<name>` becomes
 * `/home/…`, and with the name in `user`, that goes too, wherever it stands.
 */
export function redact(text, user = '') {
  const clean = String(text)
    .replace(/\/home\/[^/\s]+/g, `/home/${ellipsis}`)
    .replace(cookie, `$1 ${ellipsis}`)

  return user === '' ? clean : clean.replaceAll(user, ellipsis)
}

/** Returns text of the host, redacted and cut to `length`, as one line that is no command. */
export function shorten(text, length, user) {
  // Redact first, so that a cut leaves no half of the account name.
  const clean = redact(text, user)

  return logLine(clean.length > length ? `${clean.slice(0, length)}…` : clean)
}

/** Returns a `::warning` command that marks the run, with `message` as text only. */
export function warningAnnotation(title, message) {
  return annotation('warning', title, message)
}

function annotation(kind, title, message) {
  // `%` starts a code in the message of a command, such as %0A for a newline.
  return `::${kind} title=${title}::${logLine(message).replaceAll('%', '%25')}`
}
