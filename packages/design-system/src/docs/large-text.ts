import { expect } from 'storybook/test'

/**
 * The room a card leaves on a phone of 320 pixels with the text of the browser at 200 per cent:
 * 190 of the 320 pixels, about 6 rem at that size. A story in a box this wide shows how a
 * component looks with large text on a phone (#1792).
 */
export const largeTextRoom = '6rem'

/** The boxes of an element, or of the lines of a text. */
const boxesOf = (node: Node) => {
  if (node instanceof Element) {
    return [node.getBoundingClientRect()]
  }

  const range = document.createRange()

  range.selectNodeContents(node)

  return [...range.getClientRects()]
}

/**
 * Checks that nothing in the box sticks out of it at the side: no element and no line of text.
 * Inside a block that scrolls on its own, such as the one round a table, and in text that only
 * a screen reader hears, it may. So may what `except` names, such as a heading.
 */
export async function expectInside(box: Element, except?: string) {
  await document.fonts.ready

  const edge = box.getBoundingClientRect().right + 0.5
  const skip = ['.hf-visually-hidden', except].filter((selector) => selector !== undefined).join(', ')
  const outside: string[] = []
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)

  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const element = node instanceof Element ? node : node.parentElement

    if (element === null || element.closest(skip) !== null || element.parentElement?.closest('.hf-table-scroll')) {
      continue
    }

    if (boxesOf(node).some((rect) => rect.width > 0 && rect.right > edge)) {
      outside.push(
        node instanceof Element ? `<${node.tagName.toLowerCase()} class="${node.className}">` : `"${node.textContent}"`,
      )
    }
  }

  await expect(outside).toEqual([])
}
