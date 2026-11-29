// The log of a workflow run is read by GitHub Actions: a line that starts with `::` is a
// command to the runner, and so is `##[` anywhere in a line. What the host answers is not ours,
// so it goes through here before it is printed.

// Control characters, such as a newline or the start of a colour code, and the two line
// separators of Unicode.
const unprintable = /[\p{Cc}\p{Zl}\p{Zp}]/gu

/** Returns an `::error` command that marks the run, with `message` as text only. */
export function errorAnnotation(title, message) {
  // `%` starts a code in the message of a command, such as %0A for a newline.
  return `::error title=${title}::${logLine(message).replaceAll('%', '%25')}`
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
