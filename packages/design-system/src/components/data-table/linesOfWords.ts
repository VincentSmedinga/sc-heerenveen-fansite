/**
 * For the stories: the number of lines each word of an element is on. A word ends at a space or
 * after a hyphen, so a word on more than one line is broken in the middle. Words that only a
 * screen reader gets, and words that don't show, are left out.
 */
export const linesOfWords = (element: Element) => {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const words: { lines: number; word: string }[] = []

  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (node.parentElement?.closest('.hf-visually-hidden') !== null) {
      continue
    }

    for (const match of (node.textContent ?? '').matchAll(/[^\s-]+-?/gu)) {
      const range = document.createRange()
      range.setStart(node, match.index)
      range.setEnd(node, match.index + match[0].length)
      const tops = [...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top))

      if (tops.length > 0) {
        words.push({ lines: new Set(tops).size, word: match[0] })
      }
    }
  }

  return words
}

/** The words of the elements that are broken in the middle. */
export const brokenWords = (elements: Iterable<Element>) =>
  [...elements].flatMap((element) => linesOfWords(element).filter(({ lines }) => lines > 1))
