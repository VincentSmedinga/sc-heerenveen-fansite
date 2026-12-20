// The text of a story of a fan (#2230): 1 to 320 characters of plain text in one paragraph.

/** The most characters, the same as the column (`storyMaxLength` of the schema). */
export const storyMaxLength = 320

/**
 * The story as it is stored: every run of white space, line breaks and control characters is
 * one space, the characters that turn the writing direction are gone, and no space stands at
 * the ends.
 */
export function cleanStory(value: string) {
  return value
    .replaceAll(/\p{Bidi_Control}/gu, '')
    .replaceAll(/[\s\p{Cc}]+/gu, ' ')
    .trim()
}

/** What is wrong with a cleaned story, or nothing. It counts as the database does. */
export function storyError(text: string): string | undefined {
  // A text of only invisible characters says nothing.
  if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(text)) {
    return 'Vul je verhaal in.'
  }

  const over = Array.from(text).length - storyMaxLength

  return over > 0 ? `Je verhaal is ${over} ${over === 1 ? 'teken' : 'tekens'} te lang.` : undefined
}
