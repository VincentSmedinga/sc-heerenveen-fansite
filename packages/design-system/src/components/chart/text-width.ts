/*
 * How wide the text of a chart is, worked out from the text itself: the charts measure no text
 * in the browser, so they pick what fits from this. The widths are those of Atkinson
 * Hyperlegible Next, the font of the text, with tabular digits, as the numbers of a chart have,
 * in em: the same in the regular and the bold weight to two decimals, and the widest of them
 * where not.
 */

/** The width of a character in em, for the characters of numbers. */
const characterWidths: Readonly<Record<string, number>> = {
  ' ': 0.32,
  ' ': 0.32,
  // A word joiner, which keeps a text such as `1–⁠15` on one line, has no width.
  '⁠': 0,
  '–': 0.51,
  '%': 0.97,
  '+': 0.61,
  ',': 0.28,
  '-': 0.4,
  '.': 0.28,
  '/': 0.44,
  ...Object.fromEntries([...'0123456789'].map((digit) => [digit, 0.64])),
}

/** The width of any other character, such as a letter: as wide as a digit. */
const otherWidth = 0.64

/**
 * The letter spacing in em that a reader may set (WCAG 1.4.12, Text spacing): a chart counts it
 * in, so its text also has room with it. With the spacing of the page a text has that room to
 * spare.
 */
export const readerLetterSpacing = 0.12

/**
 * The width of a text in em, with the letter spacing a reader may set (`readerLetterSpacing`)
 * after each character that has a width, or with another spacing.
 */
export function textWidth(text: string, letterSpacing = readerLetterSpacing): number {
  return [...text].reduce((sum, character) => {
    const width = characterWidths[character] ?? otherWidth

    return sum + (width > 0 ? width + letterSpacing : 0)
  }, 0)
}
