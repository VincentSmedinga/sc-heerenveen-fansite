import type { pageAreas } from '#src/page-areas'

/**
 * The areas of a page of Mijn account that changes one thing: a link back, then a single cell
 * in the first column, so its card is no wider than the wide column of the other pages, and the
 * second column stays empty. On a phone the cell has the whole width.
 */
export const oneColumnAreas: ReturnType<typeof pageAreas> = { narrow: ['back', 'main'], wide: ['back back', 'main .'] }
