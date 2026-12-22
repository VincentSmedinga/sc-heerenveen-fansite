/**
 * A name as a page shows it when it stands in front: with a capital, as in Dutch (`Van
 * Bergen`, `Da Silva`). Use it for a surname with no given name or initial before it, and for
 * a whole name, which then starts with its given name or with that surname. A name that starts
 * with an apostrophe (`’t Hart`) stays as it is. This is the one place with the rule (#1714);
 * the stored name never changes.
 */
export const capitaliseName = (name: string): string => `${name.charAt(0).toLocaleUpperCase('nl')}${name.slice(1)}`

/** A player's name in the two parts `PlayerName` shows: the given name and the surname. */
export type NameParts = {
  /** The given name; absent for a player with one name. */
  givenName?: string | undefined
  /** The surname, in the stronger weight. Empty when the name cannot be split. */
  surname: string
}

/** The words that start a surname after the first word, as in `Jan Willem van Hanegem`. */
const surnamePrefixes = new Set(["'t", '’t', 'da', 'de', 'den', 'der', 'di', 'het', 'te', 'ten', 'ter', 'van', 'von'])

/** Whether the word is a prefix of a surname, such as `van` or `de`. */
export const isNamePrefix = (word: string): boolean => surnamePrefixes.has(word.toLowerCase())

/**
 * The key of a name, to tell whether two spellings are one name (#2355): lower case, no
 * accents, every run of other characters (a dash, a full stop, an apostrophe, spaces) one
 * space, and the Icelandic letters as the files of TheStatsAPI write them without them: Þ is
 * `th` and ð is `d`. `Jan-Piet de Vries jr.` is `jan piet de vries jr`. The rules that link
 * the opponents' players and the goals of the files use this one function, so their two keys
 * never drift apart.
 */
export function nameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('nl')
    .replaceAll('þ', 'th')
    .replaceAll('ð', 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/**
 * A name as text in a given name and a surname, as it is stored, without a capital. The first
 * word is the given name and the rest the surname. When a word after the first is a prefix
 * (`van`, `de`, ...), the surname starts there, so a second given name stays with the first:
 * `Jan Willem van Hanegem` is `Jan Willem` and `van Hanegem`. A name that starts with a prefix,
 * or of one word, is all surname. Nothing else is guessed.
 */
export function splitStoredName(name: string): NameParts {
  const words = name.trim().split(/\s+/)
  const [first = ''] = words

  if (words.length < 2 || isNamePrefix(first)) {
    return { surname: words.join(' ') }
  }

  const start = words.findIndex((word, index) => index > 0 && isNamePrefix(word))
  const at = start === -1 ? 1 : start

  return { givenName: words.slice(0, at).join(' '), surname: words.slice(at).join(' ') }
}
