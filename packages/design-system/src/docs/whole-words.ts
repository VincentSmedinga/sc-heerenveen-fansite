import { expect } from 'storybook/test'

/**
 * Checks that no word in the elements of `selector` breaks over two lines: a hyphen or a space
 * may end a line, the middle of a word may not.
 */
export async function expectWholeWords(box: Element, selector: string) {
  await document.fonts.ready

  const broken: string[] = []

  for (const element of box.querySelectorAll(selector)) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)

    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      for (const match of node.textContent!.matchAll(/[^\s-]+-?/g)) {
        const range = document.createRange()

        range.setStart(node, match.index)
        range.setEnd(node, match.index + match[0].length)

        if (new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1) {
          broken.push(match[0])
        }
      }
    }
  }

  await expect(broken).toEqual([])
}
