/**
 * The image of a card with a table. An image can't scroll, so a name in it stays whole
 * (data-table.css) and the image is as wide as that needs. For a table that the visitor opened,
 * with an uitklapper or "Toon meer", the image also shows the columns that the screen shows and
 * keeps every word whole.
 */

/** On the copy of a card with an opened table: card-share.css keeps its words whole. */
export const openCopyClass = 'hf-card-share-copy-open'

/** On a table wider than the card: in an opened one its row headers get some room. */
export const wideTableClass = 'hf-card-share-wide-table'

/** The columns that may wait behind "Toon meer". */
const moreColumns = '.hf-more-column, .hf-more-narrow, .hf-more-narrowest'

/** What a wider card would change besides: a folding column and the full stop of a legend. */
const otherColumnParts = '.hf-data-table-fold-column, .hf-data-table-folded, [class*="hf-table-legend-stop"]'

/** The card may stand in a fold of its own, which doesn't count. */
const within = (card: Element, element: Element | null) => element !== null && card.contains(element)

/** A table that the visitor sees because they opened something. */
const isOpened = (card: Element, table: Element) =>
  !within(card, table.closest('details:not([open])')) &&
  (within(card, table.closest('details[open]')) || within(card, table.closest('.hf-data-table-more[data-open]')))

/**
 * Marks the copy of a card with an opened table. Call it while the copy still has every part of
 * the card. The image is narrower than a wide screen, so it could put columns behind "Toon
 * meer" that the screen shows without it. In an opened uitklapper they stay.
 */
export function keepOpenTables(card: Element, copy: Element) {
  if (![...card.querySelectorAll('table')].some((table) => isOpened(card, table))) {
    return
  }

  copy.classList.add(openCopyClass)

  const blocks = copy.querySelectorAll('.hf-data-table-more')

  card.querySelectorAll('.hf-data-table-more').forEach((block, index) => {
    const allShow = [...block.querySelectorAll(moreColumns)].every((cell) => getComputedStyle(cell).display !== 'none')

    if (within(card, block.closest('details[open]')) && allShow) {
      blocks[index]?.setAttribute('data-open', '')
    }
  })
}

/**
 * Widens the stage until no table of the copy is cut off. A wider card may put two tables side
 * by side, and with an opened table unfold a column, which needs room again, so it measures
 * after each step. The number of steps is bounded, so a table that never fits can't hang the
 * page.
 */
export function widenStage(stage: HTMLElement) {
  const copy = stage.querySelector<HTMLElement>('.hf-card-share-copy')

  if (copy === null) {
    return
  }

  const blocks = [...copy.querySelectorAll('.hf-table-scroll')]
  const wide = blocks.filter((block) => block.scrollWidth > block.clientWidth)

  if (wide.length > 0 && !copy.classList.contains(openCopyClass)) {
    keepColumns(copy)
  }

  // Such a table gives each column the least it needs, so a date would get a word per line.
  for (const block of wide) {
    block.querySelector('table')?.classList.add(wideTableClass)
  }

  for (let step = 0; step < 20; step++) {
    const short = Math.max(0, ...blocks.map((block) => block.scrollWidth - block.clientWidth))

    if (short === 0) {
      return
    }

    stage.style.inlineSize = `${stage.offsetWidth + short}px`
    copy.style.inlineSize = `${copy.offsetWidth + short}px`
  }
}

/**
 * A card without an opened table keeps the columns it has: in a wider block those that wait
 * behind "Toon meer" would show, a folded column would unfold and the full stop of the legend
 * would move.
 */
function keepColumns(copy: HTMLElement) {
  for (const part of copy.querySelectorAll<HTMLElement>(`${moreColumns}, ${otherColumnParts}`)) {
    part.style.display = getComputedStyle(part).display
  }
}
