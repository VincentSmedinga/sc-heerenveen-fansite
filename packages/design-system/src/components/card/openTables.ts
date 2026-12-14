/**
 * The image of a card with a table that the visitor opened, with an uitklapper or "Toon meer".
 * An image can't scroll and has no button, so it shows the columns that the screen shows, keeps
 * every word whole and is as wide as that needs. A card without an opened table is not touched.
 */

/** On the copy of a card with an opened table: card-share.css keeps its words whole. */
export const openCopyClass = 'hf-card-share-copy-open'

/** On a table of that copy that is wider than the card: its row headers get some room. */
export const wideTableClass = 'hf-card-share-wide-table'

/** The columns that may wait behind "Toon meer". */
const moreColumns = '.hf-more-column, .hf-more-narrow, .hf-more-narrowest'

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
 * Widens the stage until no table of a marked copy is cut off. A wider card may put two tables
 * side by side or unfold a column, which needs room again, so it measures after each step. The
 * number of steps is bounded, so a table that never fits can't hang the page.
 */
export function widenStage(stage: HTMLElement) {
  const copy = stage.querySelector<HTMLElement>(`.${openCopyClass}`)

  if (copy === null) {
    return
  }

  const blocks = [...copy.querySelectorAll('.hf-table-scroll')]

  // Such a table gives each column the least it needs, so a date would get a word per line.
  for (const block of blocks.filter((block) => block.scrollWidth > block.clientWidth)) {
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
